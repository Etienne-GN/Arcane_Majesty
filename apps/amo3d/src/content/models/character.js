// A character built in code: a joint hierarchy of simple meshes, animated in code — idle, walk,
// sprint, hop, cast, strike. The body is a bare skin rig; clothing and gear are independent parts
// (content/models/parts) mounted on its sockets. Both hands accept any handheld item.
import { addAnkles, legAt, liftAt, strideLen, shortAt } from './stride.js';
import * as THREE from 'three';
import { bakeRig } from '../../engine/batch.js';
import { buildWeapon } from './weapons.js';
import { ATTACKS, attackFor, attackDir, TWO_HANDED, lungePose, SPEAR_GAP } from './strikes.js';
import { DEFAULT_LOOK, normalizeLook, BODY_PRESETS, RACES, handSpec } from './look.js';
import { partDef, COVERING_HEADGEAR, OPEN_HATS } from './parts/index.js';
import { measures } from './parts/hatKit.js';
import { V2_MODELS, V2_HEADS, V2_OWN_EARS } from './v2/index.js';
import { wearPersonHead } from './v2/personHead.js';
import { buildBaseSteps, LAYERS, mergeShells, garmentsKept } from './v2/base.js';
import { wardrobeOutfit, RIGID_SLOTS, collarOf } from './v2/wardrobe.js';
import { collarMesh } from './v2/collar.js';
import { shapeInPlace } from './v2/props.js';
import { createCloth, createChain } from './cloth.js';

// The pieces a character is dressed in (2026-12-02, SCULPTOR_EVERYTHING_PLAN step 5): each hair style, beard, the elven ears
// and every Forge part is shaped in the Sculptor in a layer of its own (hair_<style>, beard_<style>, ears_elven,
// piece_<slot>_<id>), replayed onto its meshes in place before the rig is baked. The Sculptor builds a character with the
// piece on and takes its meshes as they stand (setPieceCapture) instead of shaping them.
let pieceCapture = null;
export function setPieceCapture(fn) { pieceCapture = fn; }
const newMeshes = (holder, fn) => { const was = new Set(); holder.traverse(o => { if (o.isMesh) was.add(o); }); fn(); const out = []; holder.traverse(o => { if (o.isMesh && !was.has(o)) out.push(o); }); return out; };

const mat = (color, opts = {}) =>
    new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...opts });

const mesh = (geo, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    return m;
};

// A curved coat panel: part of an open cylinder, pivoting at its top edge.
function coatPanel(thetaStart, thetaLength, len, material) {
    const joint = new THREE.Group();
    const geo = new THREE.CylinderGeometry(0.205, 0.31, len, 8, 5, true, thetaStart, thetaLength);
    geo.translate(0, -len / 2, 0);
    const m = new THREE.Mesh(geo, material);
    joint.add(m);
    return { joint, geo, base: geo.attributes.position.array.slice() };
}

const darker = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

function ripple(panel, k, time, amp) {
    const pos = panel.geo.attributes.position.array, b = panel.base;
    for (let i = 0; i < pos.length; i += 3) {
        const depth = -b[i + 1] / 0.8;
        const w = Math.sin(time * (4 + 5 * amp) + b[i] * 9 + depth * 4) * 0.035 * depth * k;
        pos[i] = b[i] * (1 + w); pos[i + 2] = b[i + 2] * (1 + w);
    }
    panel.geo.attributes.position.needsUpdate = true;
    panel.geo.computeVertexNormals();
}

// the top of a v2 body's left shoulder (its deltoid: the highest point on the upper arm's bone), in the spine's frame
function v2Shoulder(mesh) {
    const p = mesh.geometry.attributes.position, si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight, spine = mesh.skeleton.bones[1], up = mesh.skeleton.bones[3];
    let best = null; const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { if (si.getX(i) !== 3 || sw.getX(i) < 0.5 || p.getX(i) <= 0) continue; if (!best || p.getY(i) > best.y) best = v.set(p.getX(i), p.getY(i), p.getZ(i)).clone(); }
    if (!best) return { x: 0.25, y: 0.52 };
    mesh.parent.updateMatrixWorld(true); const q = spine.worldToLocal(mesh.parent.localToWorld(best.clone()));
    return { x: q.x, y: q.y, up };
}
// the middle of a body's fists, in each forearm's frame (2026-12-27, the user: "hand anchor points need fine tuning"): where
// a handle passes through the hand, measured on the hand as it is modelled, whatever the body type — read from the bind pose
function v2Fists(mesh, fores) {
    const g = mesh.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, out = {}, v = new THREE.Vector3(), M = new THREE.Matrix4();
    for (const h of ['R', 'L']) {
        const b = mesh.skeleton.bones.indexOf(fores[h]); if (b < 0) return null;
        M.multiplyMatrices(mesh.skeleton.boneInverses[b], mesh.bindMatrix); const pts = []; let lo = 9;
        for (let i = 0; i < p.count; i++) { let w = 0; for (let q = 0; q < 4; q++) if (si.getComponent(i, q) === b) w += sw.getComponent(i, q); if (w < 0.9) continue; v.fromBufferAttribute(p, i).applyMatrix4(M); if (v.y < -0.2) { pts.push([v.x, v.y, v.z]); lo = Math.min(lo, v.y); } }
        const F = pts.filter(q => q[1] < lo + 0.1 && q[1] > lo + 0.012); if (F.length < 6) return null;
        const mid = k => (Math.min(...F.map(q => q[k])) + Math.max(...F.map(q => q[k]))) / 2;
        out[h] = [mid(0), lo + 0.056, mid(2)];
    }
    return out;
}
// the skull of a v2 body, in the head joint's frame (0.66 Raiment: the headgear fitted to it): the top, the width, the depth
// and the middle of the cranium (above the brows — not the nose or the jaw)
function v2Skull(mesh, head) {
    const g = mesh.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, hb = mesh.skeleton.bones.indexOf(head);
    if (hb < 0) return null;
    mesh.updateMatrixWorld(true); head.updateMatrixWorld(true);
    const v = new THREE.Vector3(), pts = [];
    for (let i = 0; i < p.count; i++) { let w = 0; for (let q = 0; q < 4; q++) if (si.getComponent(i, q) === hb) w += sw.getComponent(i, q); if (w < 0.6) continue; pts.push(head.worldToLocal(mesh.localToWorld(v.fromBufferAttribute(p, i).clone()))); }
    if (pts.length < 20) return null;
    const top = Math.max(...pts.map(q => q.y)), up = pts.filter(q => q.y > top - 0.09);
    const box = new THREE.Box3().setFromPoints(up);
    return { top, w: box.max.x - box.min.x, z: (box.max.z + box.min.z) / 2 };
}
// a throw (a stone, a flask…): the hand back behind the head, the other arm pointing; the shoulder whips round, a step in
const THROW_KEYS = [
    [0, { ux: -0.2, uz: -0.15, fx: -0.3, bx: -0.2, bz: -0.15, bf: -0.3, sy: 0, sx: 0, st: 0 }],
    [0.35, { ux: -2.7, uz: -0.45, fx: -1.7, bx: -1.45, bz: -0.1, bf: -0.15, sy: -0.55, sx: -0.12, st: 0.2 }],
    [0.5, { ux: -1.35, uz: 0.1, fx: -0.1, bx: -0.6, bz: -0.35, bf: -0.9, sy: 0.5, sx: 0.22, st: 0.8 }],
    [0.7, { ux: -0.6, uz: 0.45, fx: -0.3, bx: -0.4, bz: -0.3, bf: -1.0, sy: 0.6, sx: 0.25, st: 0.7 }],
    [1, { ux: -0.2, uz: -0.15, fx: -0.3, bx: -0.2, bz: -0.15, bf: -0.3, sy: 0, sx: 0, st: 0 }]];

const bodyMeshes = root => { const o = []; root.traverse(m => { if (m.isSkinnedMesh) o.push(m); }); return o; };
export function createCharacter(lookIn) { const it = createCharacterSteps(lookIn); let r; while (!(r = it.next()).done); return r.value; }
// The same in steps (2026-12-10, perf): a v2 body built over a few frames (v2/base.js buildBaseSteps) — a town's people,
// a place's soldiers (engine/region.js runs them within its build steps)
export function* createCharacterSteps(lookIn = DEFAULT_LOOK) {
    const L = normalizeLook(lookIn);
    const bodyDef = L.body;
    const P = BODY_PRESETS[bodyDef.preset] ?? BODY_PRESETS.adult_male;
    const eye = new THREE.Color(L.face.eyes);
    const M = {
        skin: (() => { const R = RACES[bodyDef.race] ?? RACES.human, m = mat(bodyDef.wolf ? (R.fur ?? '#6a5e54') : bodyDef.skin); if (R.glow) { m.emissive = new THREE.Color(R.glow.color); m.emissiveIntensity = R.glow.k; } return m; })(),   // a race's inner light
        hair: mat(L.hair.color),
        stubble: mat(L.facialHair.color),
        ear: null,   // (the elven ears: the skin's own material, set below — kept on a v2 head)
        eye: new THREE.MeshStandardMaterial({ color: eye, emissive: eye.clone().multiplyScalar(0.7), emissiveIntensity: 0.6 }),
        brow: mat(darker(L.hair.color, 0.75)),
        gold: mat('#d4a84a', { metalness: 0.7, roughness: 0.35 }),
        steel: mat('#9aa0a8', { metalness: 0.75, roughness: 0.35 }),
        wood: mat(0x6b4a2b),
        crystal: new THREE.MeshStandardMaterial({
            color: 0x7ff5e6, emissive: 0x3ce0d0, emissiveIntensity: 2.2, flatShading: true, roughness: 0.2,
        }),
    };
    M.ear = M.skin.clone();
    const elvenEars = [];
    const pieces = [];   // { key: its layer, meshes } — shaped (or captured) just before the rig is baked

    // The joints the body hangs on (2026-12-16, 0.66: the classic body and its pieces are gone — the v2 body is the only one,
    // skinned to these). Local forward is +z; the character's left is +x.
    const root = new THREE.Group();
    root.userData.dynamic = true;   // a character moves: never merged into the scenery (the open world's static batching)
    const body = new THREE.Group();
    root.add(body);
    const joint = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    const hips = joint(body, 0, 0.95, 0);
    const legs = {};
    for (const [side, x] of [['L', 0.1], ['R', -0.1]]) { const thigh = joint(hips, x, -0.02, 0); legs[side] = { thigh, shin: joint(thigh, 0, -0.45, 0) }; }
    const spine = joint(hips, 0, 0.06, 0);
    const head = joint(spine, 0, 0.6, 0);
    const covered = COVERING_HEADGEAR.has(L.parts.headgear?.id);
    if (!bodyDef.wolf && !V2_OWN_EARS.has(lookIn?.v2) && !(L.face.sculpt && !lookIn?.v2) && (RACES[bodyDef.race] ?? RACES.human).ears === 'elven') for (const s of [1, -1]) {   // long pointed ears, swept back and up, from the v2 head's own ear
        const ear = mesh(new THREE.ConeGeometry(0.026, 0.13, 5), M.ear, s * 0.088, 0.135, -0.03);
        ear.rotation.set(-0.5, 0, s * -1.05); head.add(ear); elvenEars.push(ear);
    }
    if (elvenEars.length) pieces.push({ key: 'ears_elven', meshes: elvenEars });
    const arms = {};
    for (const [side, x] of [['L', 0.25], ['R', -0.25]]) { const upper = joint(spine, x, 0.5, 0); arms[side] = { upper, fore: joint(upper, 0, -0.31, 0) }; }

    // Body presets: proportions, not just a uniform scale.
    const H = bodyDef.height * P.height, W = bodyDef.width * P.width;
    for (const side of ['L', 'R']) {
        arms[side].upper.position.x = (side === 'L' ? 1 : -1) * 0.25 * P.shoulders;
        arms[side].upper.scale.y = P.limb;
        legs[side].thigh.position.x = (side === 'L' ? 1 : -1) * 0.1 * P.hips;
        legs[side].thigh.scale.y = P.limb;
    }
    head.scale.setScalar(P.head);
    body.scale.set(W, H, W);

    // ---- the body ----
    const hooks = [], lates = [], clothSpecs = [];
    const ctx = {
        look: bodyDef.wolf ? { ...L, body: { ...L.body, shape: /female/.test(bodyDef.preset) ? 'female_werewolf' : 'male_werewolf' } } : L,   /* (the wolf form: the werewolf body type — 2026-12-09) */ preset: P, mats: M, mat, mesh, darker, root, body, hips, spine, head, arms, legs,
        torsoPrimary: L.parts.torso?.colors?.primary ?? '#a3141f',
        add: (parent, geo, material, x = 0, y = 0, z = 0) => { const m = mesh(geo, material, x, y, z); parent.add(m); return m; },
        makePanel: coatPanel,
        ripple,
        onUpdate: fn => hooks.push(fn),
        onLate: fn => lates.push(fn),   /* (after the last pose: cloth on the legs) */
        cloth: spec => clothSpecs.push(spec),   /* (a cape: hung as cloth, cloth.js — made once the body is known, below) */
    };
    // A model of its own (a look's v2 key: Eldrin, Seraphina…), else the base body of its sex and age with its clothes
    // translated (v2/wardrobe.js); the wolf form is the werewolf body type of its sex (2026-12-09). Its rigid pieces (hat,
    // shoulders, belt…) are built on the same joints below. Under a covering hat the head is bald: the hat covers it.
    // (0.66) Worn items on a character with a model of its own (Eldrin): pieces laid on top (a hat that leaves the head
    // showing, rings, amulet, belt, back, cape, quiver) go on that model; a garment or a covering hat puts the base body on
    // instead, dressed by the wardrobe (his own coat then the longcoat in his colours), so whatever he wears shows.
    const WEAR = lookIn?.wear ?? {}, worn = s => WEAR[s]?.id && WEAR[s].id !== 'none' && WEAR[s].id !== 'bare';
    const OWN = typeof lookIn?.v2 === 'string' && Object.hasOwn(V2_MODELS, lookIn.v2) && !['torso', 'legs', 'feet', 'arms'].some(worn) && !covered ? V2_MODELS[lookIn.v2] : null;   // (own keys only: a look from the network can't reach the prototype)
    const F2 = /female/.test(bodyDef.preset);
    const HEAD = !OWN && !bodyDef.wolf && !F2 && typeof lookIn?.v2 === 'string' && Object.hasOwn(V2_HEADS, lookIn.v2) ? V2_HEADS[lookIn.v2] : null;   // (2026-12-27: his own head on the dressed body)
    const base = { sex: F2 ? 'female' : 'male', skin: bodyDef.skin, hair: L.hair.color, bald: covered, outfit: wardrobeOutfit(L, F2) };
    const keepMats = new Set([M.gold, M.steel, M.wood, M.crystal, M.ear]);   // (the pieces' materials: shown beside the v2 body)
    if (HEAD) { base.skin = HEAD.skin; base.bald = true; }
    const PERSON = !OWN && !HEAD && !bodyDef.wolf && !lookIn?.v2 && !!L.face.sculpt;   // (2026-12-27: everyone's own sculpted head, by their traits — v2/personHead.js)
    if (PERSON) base.bald = true;
    let v2 = OWN ? OWN(ctx) : yield* buildBaseSteps(HEAD ? { ...ctx, look: HEAD.look(ctx.look) } : PERSON ? { ...ctx, look: { ...ctx.look, facialHair: { style: 'none' }, hair: { ...ctx.look.hair, style: 'bald' } } } : ctx, base);
    if (HEAD) v2 = HEAD.wear(ctx, v2, covered, OPEN_HATS.has(L.parts.headgear?.id));
    if (PERSON) { yield 'head'; v2 = wearPersonHead(ctx, v2, { covered, peek: OPEN_HATS.has(L.parts.headgear?.id) }); }
    if (typeof v2?.update === 'function') hooks.push(v2.update);
    // (0.66 Armoury) an Epic piece shimmers, a Legendary or a Unique glows: its own materials lit in the rarity's colour,
    // breathing slowly (one hook for all, the materials only — no light, no extra draw)
    const GLOW = { epic: ['#b06ae8', 0.12, 0.1], legendary: ['#f0a830', 0.22, 0.14], unique: ['#ffd860', 0.3, 0.16] }, glowing = [];
    const glowPiece = (meshes, rarity) => {
        const [c, base, amp] = GLOW[rarity] ?? []; if (!c) return;
        const mats = new Set(meshes.filter(o => o.isMesh && o.material?.emissive && !o.material.emissive.getHex()).map(o => o.material));   /* (a stone keeps its own light) */
        if (!mats.size) return;
        const first = !glowing.length;
        for (const m of mats) { m.emissive.set(c); m.emissiveIntensity = base; glowing.push([m, base, amp]); }
        if (first) hooks.push(({ t }) => { const k = 0.5 + 0.5 * Math.sin(t * 2.2); for (const [m, b, a] of glowing) m.emissiveIntensity = b + a * k; });
    };
    let skull0; const skullOf = () => (skull0 === undefined ? skull0 = v2?.mesh ? v2.skull ?? v2Skull(v2.mesh, head) : null : skull0);
    { let F = null; const fit = () => F ??= measures(bodyMeshes(root), head, spine, skullOf()); ctx.headR = (y, a) => fit().headR(y, a); ctx.drape = (x, z) => fit().drape(x, z); }   /* (hats and mantles are laid on this very head and these shoulders: parts/hatKit.js) */
    for (const [sd, A] of Object.entries(arms)) void sd, A.upper.userData.limb = A.fore.userData.limb = true;
    if (v2?.mesh) {   // its collar (or a hood let down), one mesh with the body; then where the neck stands, for what is hung on it
        const O = spine.worldToLocal(root.localToWorld(new THREE.Vector3())), nk = v2.neck ?? { y: 0.565 - O.y, at: () => ({ rx: 0.066, rz: 0.072, z: 0.012 - O.z }) };
        const cw = [['neck', L.parts.neck], ['cape', L.parts.cape]].map(([sl, e]) => { const d = e?.id && e.id !== 'none' && (!OWN || worn(sl)) ? partDef(sl, e.id) : null; return d?.cowl ? { kind: 'cowl', col: e.colors?.primary ?? d.colors.primary } : null; }).find(Boolean);
        const c = cw ?? (OWN ? null : collarOf(L)), own = L.parts.neck?.id, m = c && !(own === 'gorget' || (own === 'scarf' && c.kind !== 'cowl')) ? collarMesh({ root, spine, head }, v2.mesh, nk, c, L.parts.headgear?.id) : null;
        if (m && !garmentsKept()) mergeShells(v2.mesh, [m]);
        let F = null; const fit = () => F ??= measures(bodyMeshes(root).filter(o => o === v2.mesh || o.userData.garment), head, spine, null);
        ctx.girth = (y, a) => fit().girth(y, a);
        ctx.neckAt = (a, out = 0.02) => { const r = nk.at(0), t = a * Math.PI / 180, x = Math.sin(t) * (r.rx + out) + O.x, z = r.z + Math.cos(t) * (r.rz + out) + O.z, y = nk.y + O.y; return [x, Math.min(y, Math.max(y - 0.05, ctx.drape(x, z))), z]; };
    } else { ctx.girth = () => 0.19; ctx.neckAt = (a, out = 0.02) => [Math.sin(a * Math.PI / 180) * (0.07 + out), 0.56, Math.cos(a * Math.PI / 180) * (0.07 + out)]; }
    for (const slot of RIGID_SLOTS) {
        if (OWN && !worn(slot)) continue;   /* (its own clothes are its own: only what it wears on top) */
        const entry = L.parts[slot];
        if (!entry?.id || entry.id === 'none') continue;
        const def = partDef(slot, entry.id); if (!def) continue;
        const colors = { ...(def.colors ?? {}), ...(entry.colors ?? {}) };
        const before = new Set(spine.children), headBefore = new Set(head.children);
        let res = null;
        const sides = /_l$/.test(slot) ? ['L'] : /_r$/.test(slot) ? ['R'] : null;   /* (0.66: a piece on one side; null: the part's own) */
        const memo = new Map();
        const made = newMeshes(root, () => { res = def.build({ ...ctx, colors, slot, entry, sides, mat: (c, o) => { const k = `${c}|${JSON.stringify(o ?? {})}`; let m = memo.get(k); if (!m) { m = ctx.mat(c, o); memo.set(k, m); keepMats.add(m); } return m; } }); });   /* (one material per colour within a piece: its meshes merge — bakeRig) */
        pieces.push({ key: `piece_${slot}_${entry.id}`, meshes: made });
        if (slot === 'headgear' && v2?.mesh) {   // (0.66) made for the old skull (top 0.26 above the joint, 0.22 wide, centred): moved and scaled onto this head's
            const sk = skullOf();
            if (sk) { const k = sk.w / 0.22; for (const o of head.children) if (!headBefore.has(o)) {   /* (groups too: the wizard hat's crown, 2026-12-16) */ o.position.set(o.position.x * k, sk.top + (o.position.y - 0.26) * k, sk.z + o.position.z * k); o.scale.multiplyScalar(k); } }
        }
        if (res?.update) hooks.push(res.update);
        if (entry.glow) glowPiece(made, entry.glow);
        if (/^shoulder/.test(slot) && v2?.mesh) {   // (2026-11-26: seated on this body's own shoulders — the classic spot is a fixed 0.25 m out, 0.52 up)
            const sh = v2Shoulder(v2.mesh);
            for (const o of spine.children) if (!before.has(o) && !o.userData.laid) {
                if (Math.abs(o.position.x) > 0.1) { o.position.x += Math.sign(o.position.x) * (sh.x - 0.25); o.position.y += sh.y - 0.03 - 0.52; o.scale.multiplyScalar(F2 ? 0.88 : 1); }   // (pauldrons: on the deltoid; smaller on a woman's shoulders)
                else { o.position.y += sh.y + 0.04 - 0.55; if (o.geometry?.type === 'TorusGeometry') o.scale.x = 0.92 * (sh.x / 0.25); }   // (a mantle: round the neck, on the trapezius, no wider than the shoulders)
            }
        }
    }

    // ---- weapon mounts: each hand has a grip and a forearm mount ----
    let fists = null; const fistAt = h => { fists ??= (v2?.mesh?.isSkinnedMesh && v2Fists(v2.mesh, { R: arms.R.fore, L: arms.L.fore })) || {}; return fists[h] ?? [0, -0.31, 0]; };
    const mainMount = new THREE.Group();
    const offMount = new THREE.Group();
    arms.R.fore.add(mainMount);
    arms.L.fore.add(offMount);
    let cane = null, caneW = 0, carryW = 0, caneH = null;   /* a staff in the main hand: walked with (canePose) */
    let crystal = null, tip = null, offTip = null, mainType = 'fists', offType = null;

    root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    for (const pc of pieces) if (pc.meshes.length) {
        if (pieceCapture) { pieceCapture(pc.key, root, pc.meshes); continue; }
        const kept = pc.meshes.map(o => keepMats.has(o.material));   // (a v2 body shows the classic pieces whose material it keeps: a rebuilt piece's new one too)
        shapeInPlace(pc.key, root, pc.meshes);
        pc.meshes.forEach((o, i) => { if (kept[i]) keepMats.add(o.material); });
    }
    bakeRig(root);
    const feet = pieceCapture || bodyDef.wolf ? null : addAnkles(root, legs);
    let skirted = !!OWN && !v2?.late; root.traverse(o => { if (o.isSkinnedMesh && o.userData.garment === 'skirt') skirted = true; });   /* (in a robe or a long skirt the knees stay low at a sprint: quicker steps instead) */
    root.traverse(o => { if (o.isMesh && !o.userData.v2) o.visible = keepMats.has(o.material); });   // (only the body and its pieces show)
    let cloths = null;   /* (made at the first frame: the capsules and pins below are declared later in this function) */

    // main / off: { type, accent } (amo weapon type + the item's colour), false for an empty main
    // hand, or null for an empty off hand. Shields can go in either hand.
    const SHEATHE_AFTER = 5, SHEATHE_GREAT = 10, READY_GREAT = 4, PUT_S = 1.1, PUT_IN = 0.78, DRAW_S = 0.16;   /* (the flourish and the blade home, s; the moment it goes in; a draw-cut's reach for the hilt) */
    const EDGED = new Set(['sword', 'greatsword', 'claymore', 'dagger', 'axe', 'battleaxe']);   // turned in the hand so they cut edge-first
    // An axe has one edge (its blade is modelled on +x): turn it so that edge faces ahead, away from the wielder.
    const edgeTurn = type => (type === 'axe' || type === 'battleaxe' ? -Math.PI / 2 : Math.PI / 2);
    const sheath = { R: null, L: null };
    // (2026-12-13, the user's sword sheets: a belt scabbard, or a back scabbard bought) on the back, the hilt over the
    // right shoulder, the scabbard slanting down to the left hip
    let scabbardAt = 'belt', lastWeapons = null;
    const GREAT = { greatsword: 1.45, claymore: 1.6, battleaxe: 1.45 };   /* (the battle axe: on a back harness, the head over the right shoulder — the user's sheet, 08) */
    const HEADED = new Set(['axe', 'mace']);   /* (a great blade's scabbard, ×; always worn on the back — the user's two-handed sheet, 02 / 08) */
    function buildScabbard(h, type = 'sword') {
        const holder = new THREE.Group();
        if (type === 'battleaxe') {   /* (the battle-axe sheet, 08) a harness strap across the back; the haft hung from it, the head up over the right shoulder */
            holder.position.set(0.02, 0.05, -0.19); holder.rotation.set(0, 0, 0.5);
            const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 0.015), new THREE.MeshStandardMaterial({ color: 0x3a2214, flatShading: true, roughness: 0.8 }));
            strap.position.set(0, 0.25, 0.01); strap.rotation.z = -1.0; holder.add(strap);
            spine.add(holder); return holder;
        }
        if (HEADED.has(type)) {   /* (the axe sheet, 01 / 08) a loop on the belt at the hand's own hip, the head hanging down by the thigh */
            const s2 = h === 'R' ? -1 : 1;
            holder.position.set((0.21 + (v2?.hipOut ?? 0)) * s2, 0.04, 0.02); holder.rotation.set(Math.PI - 0.1, 0, 0.12 * s2);
            const loop = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 4, 8), M.gold); loop.rotation.x = Math.PI / 2; holder.add(loop);
            hips.add(holder); return holder;
        }
        const sx = h === 'R' ? 1 : -1;   // a right-hand sword hangs on the left hip
        const big = GREAT[type] ?? (type === 'dagger' ? 0.42 : 1), back = ((scabbardAt === 'back' && type === 'sword') || big > 1) && h === 'R';
        if (back) { holder.position.set(-0.15 - 0.1 * (big - 1), 0.47 + 0.45 * (big - 1), -0.18); holder.rotation.set(Math.PI, 0, -0.5 - 0.2 * (big - 1)); }   /* (a great blade: higher and flatter, the point at the thigh) */
        else if (type === 'dagger') { holder.position.set(0.15 * sx, 0.06, 0.13); holder.rotation.set(Math.PI - 0.2, 0, -0.45 * sx); }   /* (the dagger sheets, 02 / 08) a small sheath at the front of the belt, drawn across the body */
        else { holder.position.set((0.2 + (v2?.hipOut ?? 0)) * sx, 0.03, -0.03); holder.rotation.set(Math.PI + 0.55, 0, -0.18 * sx); }   /* (hipOut: outside a full-skirted coat) */   // pointing down and back
        const leather = new THREE.MeshStandardMaterial({ color: 0x3a2214, flatShading: true, roughness: 0.8 });
        const sc = new THREE.Mesh(new THREE.BoxGeometry(0.075 * big, 0.82 * big, 0.03), leather);
        sc.position.y = 0.12 + 0.4 * big; holder.add(sc);
        const chape = new THREE.Mesh(new THREE.ConeGeometry(0.04 * big, 0.08, 4), M.gold); chape.position.y = 0.15 + 0.82 * big; chape.scale.z = 0.4; holder.add(chape);
        const throat = new THREE.Mesh(new THREE.BoxGeometry(0.085 * big, 0.04, 0.04), M.gold); throat.position.y = 0.12; holder.add(throat);
        (back ? spine : hips).add(holder);
        return holder;
    }
    // (the user's bow sheet, 2026-12-13) the bow: its string drawn back to the hand with an arrow nocked (03), loosed (04);
    // a quiver of arrows on the back (02, drawn over the left shoulder); the bow slung across the back out of a fight (08)
    let bowRig = null, quiverMesh = null;
    // (2026-12-16, the user: capes "flat and going through the bodies … they should act like the whip") the body as
    // capsules for the cloth to lie on: each joint's own points measured once (the v2 body, its garments' shells with it),
    // a torso section a rounded box (two capsules side by side), a limb one capsule down its bone
    function bodyCapsules() {
        const m = v2?.mesh, out = [];
        if (!m?.skeleton) {   /* (no measured body: a plain figure's) */
            for (const [bone, y0, y1, r, ox] of [[spine, 0.05, 0.5, 0.11, 0.07], [hips, -0.15, 0.1, 0.12, 0.06]]) for (const s of [-1, 1]) out.push({ bone, a: new THREE.Vector3(s * ox, y0, 0), b: new THREE.Vector3(s * ox, y1, 0), r });
            for (const L of [legs.L, legs.R]) { out.push({ bone: L.thigh, a: new THREE.Vector3(), b: new THREE.Vector3(0, -0.42, 0), r: 0.085 }); out.push({ bone: L.shin, a: new THREE.Vector3(), b: new THREE.Vector3(0, -0.4, 0), r: 0.06 }); }
            return out;
        }
        const g = m.geometry, P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, B = [...m.skeleton.bones];
        m.updateMatrixWorld(true); root.updateMatrixWorld(true);
        const pts = B.map(() => []), v = new THREE.Vector3();
        for (let i = 0; i < P.count; i++) { let bi = -1, bw = 0; for (let q = 0; q < 4; q++) { const w = sw.getComponent(i, q); if (w > bw) { bw = w; bi = si.getComponent(i, q); } } if (bw < 0.5 || !pts[bi]) continue; pts[bi].push(B[bi].worldToLocal(m.localToWorld(v.fromBufferAttribute(P, i).clone()))); }
        const box = (bi, y0, y1) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, n = 0; for (const q of pts[bi]) if (q.y >= y0 && q.y <= y1) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); n++; } return n > 4 ? { xc: (x0 + x1) / 2, zc: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2 } : null; };
        const span = bi => { let y0 = 1e9, y1 = -1e9; for (const q of pts[bi]) { y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } return [y0, y1]; };
        const section = (bi, y0, y1, k = 1) => { const b = box(bi, y0, y1); if (!b) return; const r = b.hd * k + 0.012, ox = Math.max(0, b.hw - r); for (const s of [-1, 1]) out.push({ bone: B[bi], a: new THREE.Vector3(b.xc + s * ox, y0, b.zc), b: new THREE.Vector3(b.xc + s * ox, y1, b.zc), r }); };
        { const [y0, y1] = span(1), h = (y1 - y0); for (let i = 0; i < 3; i++) section(1, y0 + h * i / 3, y0 + h * (i + 1) / 3 * 0.92); }   /* (the torso in three: the waist, the chest, the shoulders — not the neck) */
        { const [y0, y1] = span(0), h = y1 - y0; section(0, y0 + h * 0.35, y1); }   /* (the hips and the seat) */
        { const sk = []; root.traverse(o => { if (o.isSkinnedMesh && o.userData.garment === 'skirt') sk.push(o); });   /* (a skirt, a robe's or a mail hem: a mesh of its own — sections of it on the hips, as it hangs at rest) */
          for (const o of sk) { const G = o.geometry.attributes.position, hp = []; o.updateMatrixWorld(true); for (let i = 0; i < G.count; i++) hp.push(hips.worldToLocal(o.localToWorld(v.fromBufferAttribute(G, i).clone()))); let y0 = 1e9, y1 = -1e9; for (const q of hp) { y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
              const bi = pts.length; pts.push(hp); B[bi] = hips; const h = y1 - y0; for (let i = 0; i < 3; i++) section(bi, y0 + h * i / 3, y0 + h * (i + 1) / 3, 1.02); } }
        for (const bi of [7, 8, 9, 10, 3, 5]) {   /* (thighs, shins, upper arms: one capsule down the bone, the points' mean distance from it) */
            if (!pts[bi]?.length) continue; const [y0, y1] = span(bi); let s = 0, n = 0; for (const q of pts[bi]) { s += Math.hypot(q.x, q.z); n++; }
            out.push({ bone: B[bi], a: new THREE.Vector3(0, Math.min(-0.02, y1), 0), b: new THREE.Vector3(0, y0 + 0.04, 0), r: s / n * 1.08 + 0.01 });
        }
        return out;
    }
    let CAPS = null, clothT = 0; const capsW = [];
    const _rootInv = new THREE.Matrix4(), _toRoot = new THREE.Matrix4();   /* (set once a frame before the cloth: the matrices already current — no world updates, no inverses per point) */
    let capsT = -1;
    const capsNow = () => { if (capsT === clothT) return capsW; capsT = clothT; CAPS ??= bodyCapsules(); while (capsW.length < CAPS.length) capsW.push({ a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0 }); CAPS.forEach((c, i) => { const w = capsW[i]; _toRoot.multiplyMatrices(_rootInv, c.bone.matrixWorld); w.a.copy(c.a).applyMatrix4(_toRoot); w.b.copy(c.b).applyMatrix4(_toRoot); w.r = c.r; }); return capsW; };
    // the cape's top row: across the shoulders, on the back of the upper torso (as measured), a little out from it
    function makeCloth(spec) {
        let pin = null;
        const pinsLocal = () => {
            const top = CAPS ?? (CAPS = bodyCapsules()), sp = top.filter(c => c.bone === spine), hi = sp.length ? sp.reduce((a, c) => Math.max(a, c.b.y), -1e9) : 0.5;
            const up = sp.filter(c => c.b.y >= hi - 1e-6), r = up[0]?.r ?? 0.11, zc = up[0]?.a.z ?? 0, ox = up.length ? Math.abs(up[0].a.x) : 0.07, hw = (ox + r) * (spec.width ?? 0.85);
            return Array.from({ length: spec.cols }, (_, c) => { const x = (c / (spec.cols - 1) * 2 - 1) * hw, e = Math.max(0, Math.abs(x) - ox); return new THREE.Vector3(x, hi + (spec.dy ?? -0.02), zc - Math.sqrt(Math.max(0, r * r - e * e)) - (spec.off ?? 0.02)); });
        };
        const sim = createCloth(root, { ...spec, pins(out) { pin ??= pinsLocal(); _toRoot.multiplyMatrices(_rootInv, spine.matrixWorld); for (let i = 0; i < out.length; i++) out[i].copy(pin[i]).applyMatrix4(_toRoot); } }, capsNow);
        sim.mesh.userData.v2 = sim.mesh.userData.keep = true;
        return sim;
    }
    // (2026-12-13, the user's whip and flail sheets) a rope hung from a weapon: a whip's lash, a flail's chain and ball —
    // points in the character's own space falling under gravity, lying on the ground, held to their length; a whip's
    // blow throws the lash out straight ahead (05: the crack)
    const ropes = { R: null, L: null }, _rv = new THREE.Vector3(), _rd = new THREE.Vector3();
    function makeRope(spec) {
        const m = new THREE.MeshStandardMaterial({ color: spec.color, flatShading: true, roughness: spec.metal ? 0.45 : 0.8, metalness: spec.metal ? 0.6 : 0 });
        const segs = [];
        for (let i = 0; i < spec.n; i++) { const r = spec.r0 + (spec.r1 - spec.r0) * (i / Math.max(1, spec.n - 1)); const g = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, spec.metal ? 4 : 5), m); g.castShadow = true; root.add(g); segs.push(g); }
        if (spec.ball) root.add(spec.ball);
        return { spec, segs, p: Array.from({ length: spec.n + 1 }, () => new THREE.Vector3()), q: Array.from({ length: spec.n + 1 }, () => new THREE.Vector3()), init: false };
    }
    function dropRope(R) { if (!R) return; for (const g of R.segs) { g.removeFromParent(); g.geometry.dispose(); } R.spec.ball?.removeFromParent(); }
    function stepRope(R, dt, crack) {
        const { spec, p, q } = R, n = spec.n;
        spec.anchor.getWorldPosition(_rv); root.worldToLocal(_rv);
        if (!R.init) { for (let i = 0; i <= n; i++) { const dy = Math.min(i * spec.seg, _rv.y - 0.015); p[i].set(_rv.x, _rv.y - dy, _rv.z + (i * spec.seg - dy)); q[i].copy(p[i]); } R.init = true; }   /* (hanging, the rest of it laid ahead on the ground) */
        const h = Math.min(dt, 1 / 30), gy = -9.8 * h * h;
        for (let i = 1; i <= n; i++) {
            _rd.subVectors(p[i], q[i]).multiplyScalar(0.985); q[i].copy(p[i]); p[i].add(_rd); p[i].y += gy;
            if (crack > 0) { p[i].z += crack * 9 * (i / n) * h; p[i].y += crack * 2.5 * (i / n) * h; }
            if (p[i].y < 0.015) { p[i].y = 0.015; q[i].y = 0.015; q[i].x += (p[i].x - q[i].x) * 0.5; q[i].z += (p[i].z - q[i].z) * 0.5; }   /* (on the ground: it drags) */
        }
        for (let it = 0; it < 6; it++) {
            p[0].copy(_rv);
            for (let i = 0; i < n; i++) {
                _rd.subVectors(p[i + 1], p[i]); const L = _rd.length() || 1e-6, d = (L - spec.seg) / L;
                if (i === 0) p[1].addScaledVector(_rd, -d); else { p[i].addScaledVector(_rd, d * 0.5); p[i + 1].addScaledVector(_rd, -d * 0.5); }
            }
        }
        for (let i = 0; i < n; i++) setSeg(R.segs[i], p[i], p[i + 1]);
        if (spec.ball) spec.ball.position.copy(p[n]);
    }
    const _bv = new THREE.Vector3(), _bw = new THREE.Vector3(), _UP = new THREE.Vector3(0, 1, 0);
    function makeBowRig(str, g) {
        const par = str.parent, half = 0.68, z = str.position.z;
        str.visible = false;
        const seg = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 1, 3), str.material); par.add(m); return m; };
        const arrow = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.74, 4), new THREE.MeshStandardMaterial({ color: 0x8a6a42, flatShading: true }));
        shaft.position.y = 0.37; arrow.add(shaft);
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.05, 4), M.gold); head.position.y = 0.76; arrow.add(head);
        const fl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.003), new THREE.MeshStandardMaterial({ color: 0xd8d0c0, flatShading: true })); fl.position.y = 0.06; arrow.add(fl);
        arrow.visible = false; par.add(arrow);
        return { g, par, s1: seg(), s2: seg(), arrow, top: new THREE.Vector3(0, half, z), bot: new THREE.Vector3(0, -half, z), rest: new THREE.Vector3(0, 0, z), grip: new THREE.Vector3(0, 0, 0.03) };
    }
    const setSeg = (m, a, b) => { m.position.copy(a).add(b).multiplyScalar(0.5); _bw.copy(b).sub(a); m.scale.set(1, Math.max(1e-3, _bw.length()), 1); m.quaternion.setFromUnitVectors(_UP, _bw.normalize()); };
    function bowString(pull, nocked) {
        const R = bowRig; if (!R) return;
        if (pull > 0.01 && R.g.parent !== sheath.R?.holder) { root.updateMatrixWorld(true); offMount.getWorldPosition(_bv); R.par.worldToLocal(_bv); _bv.lerpVectors(R.rest, _bv, pull); } else _bv.copy(R.rest);
        setSeg(R.s1, R.top, _bv); setSeg(R.s2, _bv, R.bot);
        R.arrow.visible = nocked && pull > 0.05;
        if (R.arrow.visible) { R.arrow.position.copy(_bv); _bw.copy(R.grip).sub(_bv).normalize(); R.arrow.quaternion.setFromUnitVectors(_UP, _bw); }
    }
    function buildQuiver() {
        const q = new THREE.Group();
        const leather = new THREE.MeshStandardMaterial({ color: 0x5a3620, flatShading: true, roughness: 0.85 });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.5, 7), leather); q.add(body);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.035, 7), M.gold); rim.position.y = 0.25; q.add(rim);
        const fm = new THREE.MeshStandardMaterial({ color: 0xd8d0c0, flatShading: true });
        for (const [x, z] of [[0.02, 0.01], [-0.02, 0.015], [0, -0.02], [0.025, -0.015]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.1, 0.004), fm); f.position.set(x, 0.32, z); f.rotation.y = x * 20; q.add(f); }
        q.position.set(0.12, 0.28, -0.17); q.rotation.set(-0.12, 0, -0.42);   /* (over the left shoulder: the drawing hand's side) */
        spine.add(q);
        return q;
    }
    function buildSling() {   /* (the bow across the back, the upper limb over the right shoulder) */
        const holder = new THREE.Group();
        holder.position.set(0, 0.22, -0.19); holder.rotation.set(0, 0, 0.62);
        spine.add(holder);
        return holder;
    }
    /* each weapon held as its own layer says (2026-12-13, the user: "change the grip per weapon — the axe is not held ok"):
       "@hold" — { at: [x, y, z] metres, rot: [x, y, z] radians } — the weapon moved and turned in the hand (not in its sheath);
       the weapon wrapped in a group of its own, the hold on the weapon inside it */
    const holdOf = type => { const H = LAYERS[`weapon_${type}`]?.['@hold']; const ok = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite); return H && typeof H === 'object' ? { at: ok(H.at) ? H.at : [0, 0, 0], rot: ok(H.rot) ? H.rot : [0, 0, 0] } : { at: [0, 0, 0], rot: [0, 0, 0] }; };
    function wrapHold(g, type) {
        const w = new THREE.Group(), P0 = g.position.clone(), Q0 = g.quaternion.clone(); w.add(g);
        w.userData.hold = { inner: g, P0, Q0, type, set(on) { const H = on ? holdOf(type) : { at: [0, 0, 0], rot: [0, 0, 0] }; g.position.copy(P0).add(new THREE.Vector3(...H.at)); g.quaternion.setFromEuler(new THREE.Euler(...H.rot)).multiply(Q0); } };
        w.userData.hold.set(true); return w;
    }
    function setSheathed(h, on) {
        const sh = sheath[h]; if (!sh || sh.on === on) return;
        sh.on = on; sh.group.userData.hold?.set(!on);   /* (its hold in the hand only) */
        if (on) { sh.holder.add(sh.group); sh.group.position.set(0, 0.04, 0); if (sh.onRot) sh.group.rotation.copy(sh.onRot); else sh.group.rotation.set(0, Math.PI / 2, 0); }
        else { (h === 'R' ? mainMount : offMount).add(sh.group); sh.group.position.set(0, 0, 0); sh.group.rotation.copy(sh.home); }
    }
    // (0.66 Armoury) a Legendary or a Unique weapon glows in the hand as worn pieces do (its materials copied: never a shared one lit)
    let wGlow = [];
    const glowWeapon = (grp, rarity) => {
        const [c, base, amp] = GLOW[rarity] ?? []; if (!c) return;
        const seen = new Map();
        grp.traverse(o => { if (!o.isMesh || !o.material?.emissive || o.material.emissive.getHex()) return; if (!seen.has(o.material)) { const m = o.material.clone(); m.emissive.set(c); seen.set(o.material, m); wGlow.push([m, base, amp]); } o.material = seen.get(o.material); });
    };
    hooks.push(({ t }) => { if (!wGlow.length) return; const k = 0.5 + 0.5 * Math.sin(t * 2.2); for (const [m, b, a] of wGlow) m.emissiveIntensity = b + a * k; });
    function setWeapons(main, off) {
        lastWeapons = [main, off]; wGlow = []; bowRig = null; quiverMesh?.removeFromParent(); quiverMesh = null;
        dropRope(ropes.R); dropRope(ropes.L); ropes.R = ropes.L = null;
        for (const h of ['R', 'L']) if (sheath[h]) { sheath[h].group.removeFromParent(); sheath[h].holder.removeFromParent(); sheath[h] = null; }
        mainMount.clear();
        offMount.clear();
        // Each hand: grip mount for weapons, forearm mount for shields.
        const mount = (grp, type, isMain) => {
            if (type === 'shield') {
                grp.position.set(0.06, -0.2, 0.05);
                grp.rotation.set(0, 0, 0);
            } else {
                grp.position.fromArray(fistAt(isMain ? 'R' : 'L')); const gd = v2?.grip?.[isMain ? 'R' : 'L']; if (gd) grp.position.x += gd[0], grp.position.y += gd[1], grp.position.z += gd[2];   /* (the body's grips as sculpted: base.js "@fist") */
                grp.rotation.set(isMain ? (type === 'bow' || type === 'crossbow' ? 0.1 : 0.75) : 0, 0, 0);
            }
        };
        cane = null; if (!main) { crystal = null; tip = null; mainType = 'fists'; mount(mainMount, 'fists', true); }
        else {
            const type = main?.type ?? 'staff';
            const model = main?.model ?? (type === 'staff' && /^eldrin/.test(L.v2 ?? '') ? 'eldrin' : null);   /* (his own staff) */
            const m = v2?.weapon?.(type) ?? buildWeapon(type, { accent: main?.accent, model, crystalMat: type === 'staff' && (!model || model === type || model === 'eldrin') ? M.crystal : null });   /* (I6: its model; a Unique's crystal its own) */
            const bare = m.group, wg = wrapHold(bare, type);   /* (a weapon object is not changed: it may be shared) */
            mainMount.add(wg); cane = type === 'staff' ? { g: wg, foot: model === 'eldrin' ? -0.79 : -0.675 } : null; if (main.glow) glowWeapon(wg, main.glow);
            crystal = m.crystal; tip = m.tip; mainType = type;
            mount(mainMount, type, true);
            if (EDGED.has(type)) wg.rotation.y = edgeTurn(type);   // the edge leads the cut, not the flat
            if (m.rope) ropes.R = makeRope(m.rope);
            if (type === 'bow') { let str = null; wg.traverse(o => { if (o.name === 'bowString') str = o; }); if (str) bowRig = makeBowRig(str, bare); if ((L.parts.quiver?.id ?? 'none') === 'none') quiverMesh = buildQuiver();   /* (a quiver worn: that one) */
                sheath.R = { holder: buildSling(), group: wg, home: wg.rotation.clone(), on: false, last: -99, onRot: new THREE.Euler(0, 0, 0) }; }
            if (type === 'sword' || type === 'dagger' || HEADED.has(type) || GREAT[type]) { sheath.R = { holder: buildScabbard('R', type), group: wg, home: wg.rotation.clone(), on: false, last: -99, onRot: type === 'battleaxe' ? new THREE.Euler(0, 0, 0) : null }; }   /* (the battle axe's head flat against the back) */
        }
        offType = off?.type ?? null; offTip = null;
        if (off) {
            const o = buildWeapon(off.type, { accent: off.accent, model: off.model, crystalMat: off.type === 'staff' && (!off.model || off.model === off.type) ? M.crystal : null }); const og = wrapHold(o.group, off.type);
            if (o.rope) ropes.L = makeRope(o.rope);
            offMount.add(og); if (off.glow) glowWeapon(og, off.glow);
            mount(offMount, off.type, false);
            if (off.type !== 'shield') og.rotation.x = 0.75;
            offTip = o.tip ?? null;
            if (EDGED.has(off.type)) og.rotation.y = (og.rotation.y || 0) + edgeTurn(off.type);
            if (off.type === 'sword' || off.type === 'dagger' || HEADED.has(off.type)) { sheath.L = { holder: buildScabbard('L', off.type), group: og, home: og.rotation.clone(), on: false, last: -99 }; }
        } else mount(offMount, 'fists', false);
        for (const g of [mainMount, offMount]) g.traverse(o => { if (o.isMesh) o.castShadow = true; });
        for (const h of ['R', 'L']) if (sheath[h]) setSheathed(h, true);   // a sword starts in its scabbard
    }
    setWeapons(handSpec(L.parts.right) ?? false, handSpec(L.parts.left));
    function setScabbard(where) { if (where === scabbardAt) return; scabbardAt = where; if (lastWeapons) setWeapons(...lastWeapons); }

    let phase = 0, amp = 0, run = 0, air = 0, t = 0, swimW = 0, swimMove = 0, diveW = 0, stroke = 0, fallW = 0, climbW = 0, climbY = 0, climbHid = false;
    let lastYaw = null, turn = 0, lastSpeed = 0, accel = 0, idleT = 0, lookW = 0, lookY = 0, limpW = 0, stanceW = 0, shoulderW = 0, bowPull = 0, bowNock = false, fightT = -99, readyW = 0, fidget = null;   /* (0.64: turns, starts and stops, idling, looking) */
    const hipsY0 = hips.position.y;
    let go = 0, jog = 0, short = 0.6, plantW = 0, stepU = 0;   /* (moving at all, at a run, a slow walk's shorter steps, the feet on the ground, where the step is) */
    const _leg = {};
    const GUARD_MOUNT = 2.75;   // a blade at rest: pointing ahead and a little down
    const calm = new THREE.Color(0x3ce0d0), blaze = new THREE.Color(0xff7a20);

    // ---- the attacks (strikes.js): a blow's keyed poses, eased from one to the next, over the guard it starts from ----
    const POSE_KEYS = ['ux', 'uz', 'fx', 'm', 'sy', 'hy', 'sx', 'cr', 'st', 'hd', 'bx', 'bz', 'bf'];
    const pose0 = {}, poseK = {};
    function playAttack(id, k, h, lunge = 0) {
        const atk = ATTACKS[id]; if (!atk) return;
        const Hh = h, Bh = h === 'R' ? 'L' : 'R', A = arms[Hh], B = arms[Bh], sz = h === 'R' ? 1 : -1;
        Object.assign(pose0, { ux: A.upper.rotation.x, uz: A.upper.rotation.z * sz, fx: A.fore.rotation.x, m: h === 'R' ? mainMount.rotation.x : offMount.rotation.x + 0.75,
            sy: 0, hy: 0, sx: 0, cr: 0, st: 0, hd: 0, bx: B.upper.rotation.x, bz: B.upper.rotation.z * -sz, bf: B.fore.rotation.x });
        const keys = atk.keys;
        let a = [0, pose0], b = [1, pose0];
        for (const key of keys) { if (key[0] <= k) a = key; else { b = key; break; } }
        const span = b[0] - a[0], f = span > 0 ? Math.min(1, Math.max(0, (k - a[0]) / span)) : 1, e = f * f * (3 - 2 * f);
        for (const q of POSE_KEYS) { const va = a[1][q] ?? pose0[q], vb = b[1][q] ?? pose0[q]; poseK[q] = va + (vb - va) * e; }
        const p = poseK;
        A.upper.rotation.x = p.ux; A.upper.rotation.z = sz * p.uz; A.fore.rotation.x = p.fx;
        if (h === 'R') mainMount.rotation.x = p.m; else offMount.rotation.x = p.m - 0.75;
        B.upper.rotation.x = p.bx; B.upper.rotation.z = -sz * p.bz; B.fore.rotation.x = p.bf;
        spine.rotation.y -= sz * p.sy; hips.rotation.y -= sz * p.hy; head.rotation.y += sz * (p.sy + p.hy) * 0.8;   /* (the eyes stay on the foe) */
        spine.rotation.x += p.sx; head.rotation.x += p.hd - p.sx * 0.5;
        if (p.cr) { body.position.y -= 0.13 * p.cr; for (const L of [legs.L, legs.R]) { L.thigh.rotation.x -= 0.45 * p.cr; L.shin.rotation.x += 0.85 * p.cr; } }
        if (!id.startsWith('fist')) { const wd = 0.2 * Math.min(1, (p.cr ?? 0) + 0.35); legs.L.thigh.rotation.z += wd; legs.R.thigh.rotation.z -= wd; legs.L.shin.rotation.z -= wd * 0.5; legs.R.shin.rotation.z += wd * 0.5; }   /* (the sword sheets: feet set wide for a blow's weight) */
        if (p.st) { legs[Bh].thigh.rotation.x -= 0.6 * p.st; legs[Bh].shin.rotation.x += 0.3 * Math.abs(p.st); legs[Hh].thigh.rotation.x += 0.35 * p.st; legs[Hh].shin.rotation.x += 0.25 * Math.abs(p.st); body.position.y -= 0.04 * Math.abs(p.st); }
        const w = lunge * lungePose(k);   /* (a step forward: the front knee bent deep, the back leg stretched behind, the body low and leaning in) */
        if (w) { legs[Bh].thigh.rotation.x -= 0.3 * w; legs[Bh].shin.rotation.x += 0.35 * w; legs[Hh].thigh.rotation.x += 0.3 * w; legs[Hh].shin.rotation.x += 0.05 * w; body.position.y -= 0.05 * w; spine.rotation.x += 0.15 * w; head.rotation.x -= 0.1 * w; }
    }
    // (the user's bow sheet, 03) the string hand: dd 0 at the bow, 1 at the cheek — the elbow out and back at shoulder
    // height, the forearm folded in to the jaw (past 1: loosed, flying back past the ear); w its weight
    let drawWish = null;
    // (the bow sheet, 03) an archer stands side-on to the mark: hips and chest turned (less while walking), the bow arm
    // out from the turned shoulder still pointing at the mark, the head turned back to look along the arrow
    function sideOn(A, sz, e) {
        const hp = 0.55 * (1 - 0.6 * amp), T = hp + 0.45;
        hips.rotation.y += sz * hp * e; spine.rotation.y += sz * 0.45 * e;
        A.upper.rotation.z = -sz * (T - 0.1) * e; head.rotation.y = -sz * 0.9 * T * e;
    }
    const DRAW_POLE = new THREE.Vector3(0.55, -0.3, -0.8).normalize(), _dq = new THREE.Quaternion(), _dq2 = new THREE.Quaternion(), _dh = new THREE.Vector3();
    function drawArm(B, sz, dd, w) { drawWish = { B, sz, dd, w }; }
    function solveDraw() {
        const { B, sz, dd, w } = drawWish; drawWish = null;
        if (w < 0.01) return;
        root.updateMatrixWorld(true);
        mainMount.getWorldPosition(_dh);   /* (the bow hand: the nock begins there) */
        head.localToWorld(_bv.set(0.06 * sz + 0.05 * Math.max(0, dd - 1) * sz, 0.07, 0.07 - 0.12 * Math.max(0, dd - 1)));   /* (the jaw, the drawing side; past 1, back past the ear) */
        _dh.lerp(_bv, Math.min(1, dd) * 0.97 + 0.03);
        if (dd > 1) _dh.copy(_bv);
        _dq.copy(B.upper.quaternion); _dq2.copy(B.fore.quaternion);
        solveArm(B, _dh, DRAW_POLE);
        B.upper.quaternion.copy(_dq.slerp(B.upper.quaternion, w)); B.fore.quaternion.copy(_dq2.slerp(B.fore.quaternion, w));   /* (slerpQuaternions(a, this) would copy a over its own target first) */
    }
    // the arm solver: the hand (the arm's mount) put on a point of the weapon held in the other — a two-handed grip
    const TWO_Y = 0.3;   /* (a spear: SPEAR_GAP < 0, the left hand ahead of the right, toward the point) */
    const STANCE = { greatsword: 1, claymore: 1, battleaxe: 1, spear: 0.75 };
    const GRIP_GAP = { greatsword: 0.11, claymore: 0.12, battleaxe: 0.3, spear: SPEAR_GAP, halberd: 0.5, bo: 0.55 };
    const STYLE_CUT = { cleave: 'right', sweep: 'left', sidelong: 'right' };
    const GRIP_MOVES = new Set(['parry', 'riposte', 'guard', 'cleave', 'sweep', 'overhead', 'sidelong', 'chop', 'spinhigh']);
    const _gv = new THREE.Vector3(), _gh = new THREE.Vector3(), _gq = new THREE.Quaternion(), _ge = new THREE.Vector3(), _gp = new THREE.Vector3();
    const GRIP_POLE = new THREE.Vector3(0.7, -0.6, -0.35).normalize();   // the elbow out, down and back — never up across the chest
    function gripWith(Ar, mount, gap) {
        root.updateMatrixWorld(true);
        _gv.set(0, -gap, 0); mount.localToWorld(_gv);
        solveArm(Ar, _gv, GRIP_POLE);
    }
    const _st = new THREE.Vector3(), _sa = new THREE.Vector3();
    function solveArm(Ar, target, pole) {   /* (once, then again for what the hand is off the arm's plane) */
        _st.copy(target); reachArm(Ar, _st, pole);
        Ar.upper.updateMatrixWorld(true); (Ar === arms.R ? mainMount : offMount).getWorldPosition(_sa); _sa.subVectors(_st, _sa);
        if (_sa.lengthSq() > 1e-5 && _sa.lengthSq() < 0.01) reachArm(Ar, _sa.add(_st), pole);
    }
    function reachArm(Ar, target, pole) {   /* (target: a world point for the hand — moved; pole: where the elbow points, in the shoulder's frame) */
        _gv.copy(target); Ar.upper.parent.worldToLocal(_gv); _gv.sub(Ar.upper.position);
        const hp = (Ar === arms.R ? mainMount : offMount).position, ls = Ar.upper.scale.y, L1 = -Ar.fore.position.y * ls, L2 = Math.hypot(hp.y, hp.z) * ls, off = Math.atan2(hp.z, -hp.y);   /* (off: the fist's middle is a little off the forearm's line) */
        const d = Math.min(L1 + L2 - 1e-3, Math.max(0.06, _gv.length()));
        const bend = Math.PI - Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2))));
        Ar.fore.rotation.set(-bend + off, 0, 0);
        _gh.set(0, -L1 - L2 * Math.cos(bend), L2 * Math.sin(bend)).normalize();
        Ar.upper.quaternion.setFromUnitVectors(_gh, _gv.normalize());
        // (2026-12-13) the arm turned about the shoulder-to-hand line so the elbow points to the pole
        _ge.set(0, -L1, 0).applyQuaternion(Ar.upper.quaternion); _ge.addScaledVector(_gv, -_gv.dot(_ge));
        _gp.copy(pole).addScaledVector(_gv, -_gv.dot(pole));
        if (_ge.lengthSq() > 1e-6 && _gp.lengthSq() > 1e-6) { const ang = Math.atan2(_gv.dot(_gh.crossVectors(_ge, _gp)), _ge.dot(_gp)); Ar.upper.quaternion.premultiply(_gq.setFromAxisAngle(_gv, ang)); }
    }
    // speed in m/s, sprinting bool, hopK 0..1 progress (null when grounded), castK 0..1 (null when not casting)
    function update(dt, { speed, sprinting, hopK, attack = null, look = null, hurtK = null, hurtSide = 0, limp = 0, castK = null, strikeK = null, thrust = false, incant = false, strikeHand = 'R', castHand = 'R', blockK = null, move = null, strikeCombo = 1, rollK = null, seated = false, swim = null, fallV = 0, landing = null, plunge = false, putK = null, climb = null, talk = null }) {
        t += dt;
        const ease = k => 1 - Math.exp(-dt * k);
        amp += (Math.min(1, speed / 4) - amp) * ease(10);
        run += ((sprinting && speed > 0 ? 1 : 0) - run) * ease(6);
        air += ((hopK != null ? 1 : 0) - air) * ease(18);
        // (2026-12-27, the basic animations reviewed) the step fits the ground: how far a leg reaches grows with the speed, and
        // the pace follows from it (the ground covered in a cycle = two steps, plus the flight of a run) — no sliding feet.
        go += ((speed > 0.05 ? 1 : 0) - go) * ease(10);
        jog += (Math.min(1, Math.max(0, (speed - 2.3) / 1.4)) - jog) * ease(6);
        if (speed > 0.05) short += (shortAt(speed) - short) * ease(8);
        phase += dt * speed * Math.PI * 2 / strideLen(speed, jog, skirted ? 0 : run);

        const s = Math.sin(phase), c = Math.cos(phase);
        const g = 1 - air; // ground weight

        // Legs: positive x swings a hanging limb backward; the knee bends on the forward swing.
        const uL = phase / (Math.PI * 2) + 0.25; stepU = uL;   /* (stride.js: 0 as the left foot lands) */
        for (const [k, u, tA, kA] of [['L', uL, -1.0, 1.5], ['R', uL + 0.5, -0.35, 0.8]]) {
            const q = legAt(u, jog, skirted ? 0 : run, short, _leg);
            legs[k].thigh.rotation.x = g * go * q.thigh + air * tA; legs[k].shin.rotation.x = g * go * q.knee + air * kA;
            if (feet) feet[k].rotation.x = g * go * Math.max(-0.55, Math.min(0.75, q.pitch - q.thigh - q.knee)) + air * 0.35;
        }
        // In the saddle: thighs forward and apart round the horse, shins hanging bent at the stirrups.
        for (const [k, sd] of [['L', 1], ['R', -1]]) { legs[k].thigh.rotation.z = seated ? sd * 0.42 : 0; legs[k].shin.rotation.z = 0; if (seated) { legs[k].thigh.rotation.x = -1.3; legs[k].shin.rotation.x = 1.35; } }

        // Arms counter-swing, both of them, wider at a run; an arm holding something swings less (2026-12-07, the user: the
        // right arm hardly moved at a run — a fixed small swing for the staff, even with empty hands).
        const breathe = Math.sin(t * 2.1) * (1 - amp);
        const fr = Math.cos((uL - 0.9) * Math.PI * 2), SW = (0.4 + 0.2 * jog + 0.32 * run) * amp, rArmed = mainType !== 'fists', lArmed = !!offType && offType !== 'fists';   /* (fr: 1 the left leg ahead, the left arm back) */
        const bend = 0.2 + 0.2 * amp + 0.95 * jog + 0.15 * run, shut = 0.05 * amp + 0.2 * jog + 0.12 * run, set = 0.1 * jog;   /* (at a run the elbows bent square, closing as the arm comes forward, driven back past the ribs) */
        arms.L.upper.rotation.x = g * (fr * SW + set) * (lArmed ? 0.6 : 1) + air * -1.2 + breathe * 0.03;
        arms.R.upper.rotation.x = g * (-fr * SW + set) * (rArmed ? 0.6 : 1) + air * -0.5 + breathe * 0.02;
        arms.L.upper.rotation.z = 0.12 + (v2?.armOut ?? 0) + air * 0.5;   /* (armOut: clear of what hangs on the hips) */
        arms.R.upper.rotation.z = -0.12 - (v2?.armOut ?? 0) - air * 0.3;
        arms.L.fore.rotation.x = -(bend - shut * fr);
        arms.R.fore.rotation.x = rArmed ? -(0.75 + 0.2 * run) : -(bend + shut * fr);   /* (holding: the forearm up; empty: as the left) */
        for (const Ar of [arms.L, arms.R]) { Ar.upper.rotation.y = 0; Ar.fore.rotation.y = 0; Ar.fore.rotation.z = 0; }
        if (jog > 0.01) { if (!lArmed) arms.L.upper.rotation.y = -0.3 * jog * g; if (!rArmed) arms.R.upper.rotation.y = 0.3 * jog * g; }   /* (a runner's hands come in toward the middle) */   /* (the grip solver twists them: back to plain each frame) */
        // (2026-12-13, the user: "holding a weapon two hands should be a bit centered, not all the way to the position of a
        // single arm weapon") a two-hander at rest: the right hand drawn in before the belly, the weapon across the body,
        // the left hand meeting it there (gripWith below) — swinging less as you walk
        if (TWO_HANDED.has(mainType) && !offType) {
            arms.R.upper.rotation.x = -0.32 + g * s * SW * 0.25 + air * -0.5;
            arms.R.upper.rotation.z = 0.45 - air * 0.3;
            arms.R.upper.rotation.y = TWO_Y;   /* (turned in: the forearm, and the blade, point ahead, not out to the side) */
            arms.R.fore.rotation.x = -1.05 - 0.1 * run;
        }

        body.position.y = g * (Math.abs(c) * 0.06 - 0.03) * amp - air * 0.06;
        spine.rotation.x = 0.05 * amp + 0.1 * jog + 0.2 * run + air * 0.15 + breathe * 0.015 + P.stoop;
        spine.rotation.y = g * -fr * 0.08 * amp;
        head.rotation.x = -spine.rotation.x * (0.6 + 0.2 * jog);
        head.rotation.y = 0;

        // (0.64 A1) The step's weight: the pelvis turns against the shoulders and drops on the side of the swinging leg. A
        // lean into a change of speed (forward setting off, back stopping) and into a turn (from how fast the facing turns).
        const yaw = root.rotation.y, iv = 1 / Math.max(dt, 1e-3);
        if (lastYaw === null) lastYaw = yaw;
        const dYaw = Math.atan2(Math.sin(yaw - lastYaw), Math.cos(yaw - lastYaw)); lastYaw = yaw;
        turn += (Math.max(-4, Math.min(4, dYaw * iv)) - turn) * ease(8);
        accel += (Math.max(-12, Math.min(12, (speed - lastSpeed) * iv)) - accel) * ease(6); lastSpeed = speed;
        hips.rotation.y = g * -s * 0.035 * amp;   /* (was 0.09 and 0.045: the user, 2026-12-17 — "from below he swings right and left while walking") */
        hips.rotation.z = g * c * 0.012 * amp;
        spine.rotation.y += g * -fr * (0.08 + 0.1 * jog) * amp; head.rotation.y -= spine.rotation.y * 0.8 * jog;   /* (the shoulders turn with the arms, the eyes stay ahead) */
        spine.rotation.x += g * Math.max(-0.1, Math.min(0.14, accel * 0.018));
        body.rotation.z = Math.max(-0.16, Math.min(0.16, -turn * 0.06 * amp));
        // (0.64 A5) A limp, badly hurt: the step on one leg short and sagging, the body hunched over it.
        limpW += (limp - limpW) * ease(3);
        if (limpW > 0.01) { const w = limpW * amp * g; legs.R.thigh.rotation.x *= 1 - 0.45 * limpW; body.position.y -= w * 0.05 * Math.max(0, -s); spine.rotation.x += 0.1 * limpW; spine.rotation.z = w * 0.06 * Math.max(0, -s); } else spine.rotation.z = 0;
        // (0.64 A3) A jump in three beats: a crouch to spring (the first moment), the knees tucked at the top, the legs
        // reaching down for the ground and the arms out for balance on the way down.
        if (hopK != null) {
            const k = Math.min(1, hopK), tuck = Math.sin(Math.min(1, k / 0.7) * Math.PI), down = Math.max(0, (k - 0.55) / 0.45);
            if (k < 0.08) body.position.y -= 0.1 * (1 - k / 0.08);
            for (const [L, f] of [[legs.L, 1], [legs.R, 0.6]]) { L.thigh.rotation.x += air * (-0.45 * tuck + 0.7 * down) * f; L.shin.rotation.x += air * (0.5 * tuck - 0.9 * down) * f; }
            arms.L.upper.rotation.z += air * 0.35 * down; arms.R.upper.rotation.z -= air * 0.35 * down;
        }
        // (0.64 A2) Standing still: the weight shifts slowly from foot to foot (that knee straight, the other eased), and after
        // a while a fidget now and then — a look round, the shoulders rolled, a glance down at the hand.
        const busy = castK != null || strikeK != null || !!move || rollK != null || seated || !!swim || blockK != null || hurtK != null;
        const still = busy ? 0 : (1 - amp) * g;
        idleT = still > 0.9 ? idleT + dt : 0;
        const shift = Math.sin(t * 0.45) * still;
        hips.position.x = shift * 0.022; hips.position.y = hipsY0 - Math.abs(shift) * 0.012;
        hips.rotation.z += shift * 0.035; spine.rotation.z -= shift * 0.03;
        legs.L.shin.rotation.x += Math.max(0, -shift) * 0.16; legs.R.shin.rotation.x += Math.max(0, shift) * 0.16;
        legs.L.thigh.rotation.x -= Math.max(0, -shift) * 0.07; legs.R.thigh.rotation.x -= Math.max(0, shift) * 0.07;
        fidget = null;
        if (idleT > 6) {
            const cyc = (idleT - 6) % 9, which = Math.floor((idleT - 6) / 9) % 3, f = cyc < 3 ? Math.sin(cyc / 3 * Math.PI) : 0;
            fidget = { which, f, cyc };
            if (which === 0) { head.rotation.y += Math.sin(cyc / 3 * Math.PI * 2) * 0.75 * f; spine.rotation.y += Math.sin(cyc / 3 * Math.PI * 2) * 0.12 * f; }   /* a look round */
            else if (which === 1) { for (const [A, sd] of [[arms.L, 1], [arms.R, -1]]) A.upper.rotation.z += sd * 0.12 * f; spine.rotation.x -= 0.1 * f; head.rotation.x -= 0.15 * f; }   /* the shoulders rolled back */
            else { head.rotation.x += 0.4 * f; head.rotation.y -= 0.35 * f; arms.R.upper.rotation.x -= 0.4 * f; arms.R.fore.rotation.x -= 0.5 * f; }   /* a glance down at the hand */
        }
        // (2026-12-13, the user: "2-hand swords are heavy, spreading legs is important for weight") a great blade held at
        // rest: the feet set wide, the left one ahead, knees bent, the hips low and turned, the shoulders back toward the front.
        // A spear (the same day, "the way it's held doesn't work") in a ready guard: the same stance, a little less deep.
        // (the user's wand sheet, 2026-12-13: 03 "ready stance") a wand after a fight: a few seconds on guard, feet apart
        if (castK != null || strikeK != null || move) fightT = t;
        const great = !!GREAT[mainType] && !offType;
        const wandR = mainType === 'wand' || ((mainType === 'sword' || mainType === 'dagger' || HEADED.has(mainType) || great) && !sheath.R?.on && sheath.R?.put == null);
        readyW += ((wandR && !busy && t - fightT < (great ? READY_GREAT : 5) ? (1 - amp) * g : 0) - readyW) * ease(5);
        /* (the two-handed sheet: 03 the heavy stance only on guard after a fight; out of it, 01 the blade on the shoulder) */
        const heavy = !offType && !sheath.R?.on ? (STANCE[mainType] ?? 0) * (great ? readyW : 1) : 0;
        shoulderW += ((great && !sheath.R?.on && sheath.R?.put == null && !busy && hopK == null && t - fightT >= READY_GREAT ? 1 : 0) - shoulderW) * ease(5);
        stanceW += ((!busy ? Math.max(heavy, (mainType === 'sword' || mainType === 'dagger' || HEADED.has(mainType) ? 0.75 : 0.6) * readyW) * (1 - amp) * g : 0) - stanceW) * ease(6);
        if (stanceW > 0.01) {
            const w = stanceW;
            legs.L.thigh.rotation.z += 0.26 * w; legs.R.thigh.rotation.z -= 0.26 * w;
            legs.L.shin.rotation.z -= 0.14 * w; legs.R.shin.rotation.z += 0.14 * w;
            legs.L.thigh.rotation.x -= 0.35 * w; legs.L.shin.rotation.x += 0.55 * w;
            legs.R.thigh.rotation.x += 0.2 * w; legs.R.shin.rotation.x += 0.2 * w;
            hips.position.y -= 0.055 * w; hips.rotation.y -= 0.35 * w;
            spine.rotation.y += 0.25 * w; spine.rotation.x += 0.08 * w; head.rotation.y += 0.1 * w;
        }
        // The head turns toward someone near (look: a world point), the shoulders a little with it.
        lookW += ((look && !busy ? 1 : 0) - lookW) * ease(4);
        if (look) { const ly = Math.atan2(look.x - root.position.x, look.z - root.position.z) - yaw; lookY = Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(ly), Math.cos(ly)))); }
        if (lookW > 0.01) { head.rotation.y += lookY * 0.7 * lookW; spine.rotation.y += lookY * 0.2 * lookW; }
        // (0.64 A5) A flinch: struck, the body jerks away from the blow (hurtSide: +1 from the left, -1 from the right, 0
        // ahead), the head snapping back, the arms coming up.
        if (hurtK != null && hurtK < 1) {
            const w = Math.sin(Math.min(1, hurtK) * Math.PI) * (1 - hurtK * 0.3);
            spine.rotation.x -= 0.28 * w * (1 - Math.abs(hurtSide) * 0.5); spine.rotation.z += -hurtSide * 0.22 * w; spine.rotation.y += hurtSide * 0.18 * w;
            head.rotation.x -= 0.25 * w;
            for (const A of [arms.L, arms.R]) { A.upper.rotation.x -= 0.45 * w; A.fore.rotation.x -= 0.5 * w; }
            body.position.y -= 0.05 * w;
        }

        for (const fn of hooks) fn({ t, dt, amp, run, air, legs, arms, spine, head });

        // A weapon carried in the left hand is held like the right one (forearm up), not swinging free.
        const offArmed = !!offType && offType !== 'shield' && offType !== 'fists';
        if (offArmed) arms.L.fore.rotation.x = -0.75;
        const mainShield = mainType === 'shield';
        mainMount.rotation.y = mainMount.rotation.z = 0;   /* (canePose turns it) */
        mainMount.rotation.x = mainShield ? 0 : mainType === 'bow' || mainType === 'crossbow' ? 0.1 : 0.75;
        offMount.rotation.x = 0;
        /* (the user's shield sheet) 06 sprinting behind the shield, held up before you; 07 in a jump, held before the body angled down */
        if (offType === 'shield' && blockK == null && !swim && !seated) {
            const w = Math.max(run * amp * g, air * 0.8);
            if (w > 0.01) {
                const L = arms.L;
                L.upper.rotation.x += (-0.8 - L.upper.rotation.x) * w; L.upper.rotation.z += (-0.25 - L.upper.rotation.z) * w; L.fore.rotation.x += (-1.0 - L.fore.rotation.x) * w;
                offMount.rotation.x = (1.75 - 0.5 * air) * w;
            }
        }
        // Which arm does the work: the casting / striking hand (A), the other (B); sz mirrors left and right.
        // Blades (swords, daggers, axes, maces) rest in a low guard: arm a little forward, blade angled ahead and down.
        const BLADE = new Set(['sword', 'greatsword', 'claymore', 'dagger', 'axe', 'mace']);   // polearms (spear, halberd) stand upright instead
        const setMount = (h, a) => { if (h === 'R') mainMount.rotation.x = a; else offMount.rotation.x = a - 0.75; };
        // How each kind is carried at rest (k = how much of the walking arm-swing stays; x / z the arm, fore the
        // elbow, mount the wrist): swords in a low guard; a dagger in a reverse grip, blade down from the fist; axes
        // and maces hanging at the side, head down by the knee; (daggers: a ready forward grip since 2026-11-26) a bow upright beside the leg; a crossbow pointing down
        // and ahead. The slash starts from and returns to this.
        const REST = {
            sword: { k: 0.5, x: -0.3, z: -0.22, fore: -0.6, mount: GUARD_MOUNT }, greatsword: { k: 0.25, x: -0.35, z: 0.25, fore: -0.7, mount: 1.9 },
            claymore: { k: 0.25, x: -0.35, z: 0.25, fore: -0.7, mount: 1.9 }, battleaxe: { k: 0.25, x: -0.35, z: 0.25, fore: -0.7, mount: 1.9 },
            wand: { k: 0.5, x: -0.1, z: -0.15, fore: -0.5, mount: 2.9 },   /* (the sheet's 01: low at the side, the tip ahead and down) */
            spear: { k: 0.2, x: 0.05, z: -0.1, fore: -1.5, mount: 2.8 },   /* (a ready guard: the right hand back at the hip, the point ahead and a little up) */
            dagger: { k: 0.55, x: -0.2, z: -0.22, fore: -0.95, mount: GUARD_MOUNT + 0.4 },   // (2026-11-26: a ready forward grip — forearms raised, arms a little out, the blades ahead and down, as Seraphina Rebel's sheet; the reverse grip, blade hanging from the fist, "looked so dumb")
            axe: { k: 0.7, x: 0.0, z: -0.2, fore: -0.38, mount: 2.9 }, mace: { k: 0.7, x: 0.0, z: -0.2, fore: -0.38, mount: 2.9 },   /* (the axe sheet, 01) relaxed at the side, the head down */
            whip: { k: 0.5, x: -0.1, z: -0.2, fore: -0.6, mount: 2.5 }, flail: { k: 0.6, x: -0.15, z: -0.22, fore: -0.75, mount: 2.0 },   /* (the whip and flail sheets, 01: the handle held low, the lash trailing / the ball hanging) */
            bow: { k: 0.6, x: -0.08, z: -0.3, fore: -0.42, mount: 1.0 }, crossbow: { k: 0.5, x: -0.1, z: -0.15, fore: -0.45, mount: 2.45 },
        };
        const restOf = type => REST[type] ?? REST.sword;
        const guard = (h, type) => {
            const A = arms[h], sz = h === 'R' ? 1 : -1, r = restOf(type);
            A.upper.rotation.x = A.upper.rotation.x * r.k + r.x;
            A.upper.rotation.z = sz * r.z;
            A.fore.rotation.x = r.fore;
            setMount(h, r.mount);
        };
        // Swords: a swing draws (at once — the first blow a draw-cut from the scabbard); five seconds without one, back in
        // the scabbard: in the right hand with a flourish first (the user's sword sheet, 04 + 08), a twirl, then the
        // blade guided home (across to the left hip, or over the right shoulder into a back scabbard).
        const dualB = BLADE.has(mainType) && BLADE.has(offType);   /* (the dual-sword sheet: 02 both drawn at once, 08 both put away together) */
        const staffPair = (mainType === 'staff') !== (offType === 'staff') && BLADE.has(mainType === 'staff' ? offType : mainType);   /* (the sword-and-staff sheet: the staff casts, the blade drawn beside it) */
        const busyArm = castK != null || blockK != null || !!swim || seated || rollK != null || hopK != null;
        for (const h of ['R', 'L']) {
            const sh = sheath[h]; if (!sh) continue;
            if (putK != null && h === 'R') { sh.put = t - putK * PUT_S; sh.last = t - SHEATHE_AFTER - 1; setSheathed('R', putK >= PUT_IN); continue; }   /* (the Sculptor: the flourish scrubbed) */
            if ((strikeK != null && strikeHand === h) || (move && ((move.hand ?? 'R') === h || move.id === 'cross')) || (move && blockK == null && h === 'R' && move.id !== 'wall') || (plunge && h === 'R') || (castK != null && staffPair) || (dualB && (strikeK != null || move || plunge))) { sh.last = t; sh.put = null; if (sh.on) sh.drawT = t; setSheathed(h, false); }   // a skill's move draws too
            else if (dualB && h === 'L') { if (sheath.R?.on && !sh.on) setSheathed('L', true); }   /* (the left blade goes home with the right) */
            else if (!sh.on && t - sh.last > (GREAT[mainType] && h === 'R' ? SHEATHE_GREAT : SHEATHE_AFTER)) {
                if (h === 'L' || busyArm) { setSheathed(h, true); sh.put = null; }
                else { sh.put ??= t; if (t - sh.put >= PUT_IN * PUT_S) setSheathed(h, true); }
            } else if (sh.on && sh.put != null && t - sh.put >= PUT_S) sh.put = null;
        }
        if ((BLADE.has(mainType) || REST[mainType]) && !sheath.R?.on) guard('R', mainType);
        if ((BLADE.has(offType) || REST[offType]) && !sheath.L?.on) guard('L', offType);
        // The one-handed sword (the user's sheets): on guard after a fight (03) — the blade low at the right hip angled up
        // and back, the free hand open before you; put away with a flourish (04: the blade twirled round the wrist) and
        // guided home (08: across to the left hip, or over the right shoulder).
        const mixR = (o, k, v, w) => { o[k] += (v - o[k]) * w; };
        const HILT = (scabbardAt === 'back' && mainType === 'sword') || GREAT[mainType] || mainType === 'bow' ? { x: -2.7, z: -0.35, f: -1.7, m: 1.4 }
            : HEADED.has(mainType) ? { x: 0.15, z: -0.12, f: -0.35, m: 2.9, belt: true } : { x: -0.35, z: 0.62, f: -1.5, m: 4.0, belt: true };
        if (mainType === 'sword' || mainType === 'dagger' || HEADED.has(mainType)) {
            const A = arms.R, B = arms.L, dg = mainType === 'dagger', hd = HEADED.has(mainType);
            if (readyW > 0.01 && !sheath.R?.on) {
                const w = readyW;
                if (dg) {   /* (the dagger sheet, 03) a low crouched stalk, the blade held close before the chest, the free hand out ahead */
                    mixR(A.upper.rotation, 'x', -0.45, w); mixR(A.upper.rotation, 'z', -0.1, w); mixR(A.fore.rotation, 'x', -1.45, w); mixR(mainMount.rotation, 'x', GUARD_MOUNT + 0.1, w);
                    body.position.y -= 0.09 * w; for (const Lg of [legs.L, legs.R]) { Lg.thigh.rotation.x -= 0.4 * w; Lg.shin.rotation.x += 0.75 * w; } spine.rotation.x += 0.22 * w; head.rotation.x -= 0.15 * w;
                } else if (hd) {   /* (the axe sheet, 03) the axe raised, the head up by the head, the weight balanced */
                    mixR(A.upper.rotation, 'x', -0.5, w); mixR(A.upper.rotation, 'z', -0.4, w); mixR(A.fore.rotation, 'x', -1.55, w); mixR(mainMount.rotation, 'x', 3.0, w);
                } else { mixR(A.upper.rotation, 'x', -0.35, w); mixR(A.upper.rotation, 'z', -0.35, w); mixR(A.fore.rotation, 'x', -0.85, w); mixR(mainMount.rotation, 'x', 1.7, w); }
                if (!offType) { mixR(B.upper.rotation, 'x', -0.45, w); mixR(B.upper.rotation, 'z', 0.3, w); mixR(B.fore.rotation, 'x', -0.7, w); }
                else if (dualB && hd && !sheath.L?.on) { mixR(B.upper.rotation, 'x', -0.5, w); mixR(B.upper.rotation, 'z', 0.4, w); mixR(B.fore.rotation, 'x', -1.55, w); mixR(offMount.rotation, 'x', 3.0 - 0.75, w); }   /* (the dual-axe sheet, 03) both axes raised */
                else if (dualB && !sheath.L?.on) { mixR(B.upper.rotation, 'x', 0.15, w); mixR(B.upper.rotation, 'z', 0.5, w); mixR(B.fore.rotation, 'x', -0.9, w); mixR(offMount.rotation, 'x', 1.7 - 0.75, w); }   /* (03) the left blade out and back, angled up */
                else if (offType === 'staff') { mixR(B.upper.rotation, 'x', -0.5, w); mixR(B.upper.rotation, 'z', 0.35, w); mixR(B.fore.rotation, 'x', -0.6, w); mixR(offMount.rotation, 'x', 0.55, w); }   /* (the sword-and-staff sheet, 02) the staff angled ahead, its head forward */
            }
            const put = sheath.R?.put;
            if (put != null) {
                const u = Math.min(1, (t - put) / PUT_S), sm = (a, b) => { const x = Math.min(1, Math.max(0, (u - a) / (b - a))); return x * x * (3 - 2 * x); };
                const tw = hd ? 0 : Math.sin(Math.min(1, u / 0.42) * Math.PI), spin = sm(0.04, 0.4), home = hd ? Math.sin(Math.min(1, u / 0.95) * Math.PI) : Math.sin(Math.min(1, Math.max(0, (u - 0.38) / 0.62)) * Math.PI);   /* (an axe: no twirl, straight home — the sheet's 08) */
                mixR(A.upper.rotation, 'x', -0.9, tw); mixR(A.upper.rotation, 'z', -0.25, tw); mixR(A.fore.rotation, 'x', -1.2, tw);
                if (u < 0.42 && !hd) { mainMount.rotation.x += Math.PI * 2 * spin; A.fore.rotation.y = Math.sin(spin * Math.PI * 2) * 0.35 * tw; }
                mixR(A.upper.rotation, 'x', HILT.x, home); mixR(A.upper.rotation, 'z', HILT.z, home); mixR(A.fore.rotation, 'x', HILT.f, home);
                if (dualB && HILT.belt) { mixR(B.upper.rotation, 'x', HILT.x, home); mixR(B.upper.rotation, 'z', -HILT.z, home); mixR(B.fore.rotation, 'x', HILT.f, home); }   /* (08) the left blade guided home to the right hip at the same time */
                if (u >= 0.42 && !sheath.R.on) mixR(mainMount.rotation, 'x', HILT.m, home);
                head.rotation.x += 0.15 * home * (HILT.belt ? 1 : -1);
            }
        }
        // (the two-handed sheet, 01) out of a fight the great blade rests on the right shoulder, one hand on the grip; (08)
        // stowed over the shoulder into the back scabbard, no twirl
        if (GREAT[mainType] || mainType === 'bow') {
            const A = arms.R, w = shoulderW;
            if (w > 0.01) { mixR(A.upper.rotation, 'x', -0.55, w); mixR(A.upper.rotation, 'z', 0.2, w); A.upper.rotation.y *= 1 - w; mixR(A.fore.rotation, 'x', -1.95, w); mixR(mainMount.rotation, 'x', 1.35, w); }
            const put = sheath.R?.put;
            if (put != null) {
                const u = Math.min(1, (t - put) / PUT_S), home = Math.sin(Math.min(1, u / 0.95) * Math.PI);
                mixR(A.upper.rotation, 'x', HILT.x, home); mixR(A.upper.rotation, 'z', HILT.z, home); mixR(A.fore.rotation, 'x', HILT.f, home);
                if (!sheath.R.on) mixR(mainMount.rotation, 'x', HILT.m, home);
                head.rotation.x -= 0.12 * home;
            }
        }
        // The wand (the user's sheet): on guard after a fight — the wand angled up, the free hand open, low and forward;
        // standing a while, now and then a twirl (a circle traced with the tip) or the wand lifted before the eyes.
        if (mainType === 'wand') {
            const A = arms.R, B = arms.L, mix = (o, k, v, w) => { o[k] += (v - o[k]) * w; };
            if (readyW > 0.01) {
                const w = readyW;
                mix(A.upper.rotation, 'x', -0.55, w); mix(A.upper.rotation, 'z', -0.2, w); mix(A.fore.rotation, 'x', -0.85, w); mix(mainMount.rotation, 'x', 2.15, w);
                if (!offType) { mix(B.upper.rotation, 'x', -0.5, w); mix(B.upper.rotation, 'z', 0.35, w); mix(B.fore.rotation, 'x', -0.6, w); }
            }
            if (fidget && fidget.which === 1) {   /* a twirl */
                const f = fidget.f, a = fidget.cyc / 3 * Math.PI * 4;
                A.upper.rotation.x -= 0.35 * f; A.fore.rotation.x -= 0.6 * f; A.fore.rotation.y = Math.sin(a) * 0.5 * f; mainMount.rotation.x += (Math.cos(a) * 0.5 - 0.4) * f;
            } else if (fidget && fidget.which === 2) {   /* the wand lifted before the eyes, looked at */
                const f = fidget.f;
                A.upper.rotation.x -= 0.2 * f; A.fore.rotation.x -= 1.2 * f; mainMount.rotation.x -= 0.9 * f; head.rotation.x -= 0.25 * f; head.rotation.y -= 0.1 * f;
            }
        }
        if (blockK != null) {   // the shield up: the arm across the body, the shield in front of the chest
            const h = mainShield ? 'R' : 'L', A = arms[h], sz = h === 'R' ? 1 : -1;
            /* (the user's shield sheet, 03) crouched behind it: the forearm across before the chest, the shield's face to the foe,
               the shield shoulder turned ahead, the knees bent and the feet wide; the other hand drawn back ready */
            const b = blockK, Bo = arms[h === 'R' ? 'L' : 'R'];
            A.upper.rotation.x = -0.95 * b; A.upper.rotation.z = sz * 0.35 * b; A.fore.rotation.x = -1.1 * b;
            (h === 'R' ? mainMount : offMount).rotation.x = 1.9 * b;   /* (the shield stood upright on the arm, its face to the foe — held by its grip, not lying along the forearm) */
            Bo.upper.rotation.x += (-0.25 - Bo.upper.rotation.x) * b; Bo.upper.rotation.z += (sz * 0.3 - Bo.upper.rotation.z) * b; Bo.fore.rotation.x += (-1.1 - Bo.fore.rotation.x) * b;
            spine.rotation.y += sz * 0.3 * b; head.rotation.y -= sz * 0.25 * b; spine.rotation.x += 0.1 * b;
            body.position.y -= 0.07 * b; for (const Lg of [legs.L, legs.R]) { Lg.thigh.rotation.x -= 0.3 * b; Lg.shin.rotation.x += 0.55 * b; }
            legs.L.thigh.rotation.z += 0.18 * b; legs.R.thigh.rotation.z -= 0.18 * b;
        }
        const side = h => ({ A: arms[h], B: arms[h === 'R' ? 'L' : 'R'], sz: h === 'R' ? 1 : -1, mount: h === 'R' ? mainMount : offMount, fore0: h === 'R' || offArmed ? -0.75 : arms.L.fore.rotation.x });

        // Cast: the staff arm thrusts forward, the body leans in, the crystal flares orange.
        let blazeK = castK != null ? Math.sin(Math.min(1, castK) * Math.PI) : 0;
        if (castK != null && incant) {
            // The incantation: both hands lift the staff high, the head tips back to the sky, the staff sways as
            // the words go on; then it comes down and points, and the spell is loosed.
            const { A, B, sz, mount: m, fore0 } = side(castHand);
            const k = Math.min(1, castK), sm = (a, b) => { const x = Math.min(1, Math.max(0, (k - a) / (b - a))); return x * x * (3 - 2 * x); };
            const up = sm(0, 0.2) * (1 - sm(0.7, 0.8)), fwd = sm(0.7, 0.8) * (1 - sm(0.86, 1)), rest = 1 - up - fwd;
            const sway = Math.sin(t * 6) * 0.07 * up;
            A.upper.rotation.x = A.upper.rotation.x * rest - 2.75 * up - 1.55 * fwd;
            B.upper.rotation.x = B.upper.rotation.x * rest - 2.65 * up - 1.1 * fwd;
            A.upper.rotation.z = sz * (-0.12 + 0.32 * up) + sway;
            B.upper.rotation.z = sz * (0.12 - 0.32 * up) + sway;
            A.fore.rotation.x = fore0 * (1 - up) - 0.3 * up - 0.1 * fwd;
            B.fore.rotation.x = B.fore.rotation.x * (1 - up) - 0.35 * up;
            spine.rotation.x += -0.22 * up + 0.2 * fwd;
            head.rotation.x += -0.6 * up;
            m.rotation.x += 2.4 * up + 0.7 * fwd;   // the staff stands up to the sky, then points
            blazeK = Math.min(1, k * 1.4);
        } else if (castK != null && (castHand === 'R' ? mainType : offType) === 'wand') {
            // (the user's wand sheet, 06–08) wound up — the wand raised high behind, the body low and wide, the free arm out —
            // then thrust at the target, the arm straight along the wand, a step in and the weight forward; back to rest
            const { A, B, sz, mount: m } = side(castHand), Fh = castHand === 'R' ? 'L' : 'R', Bk = castHand;
            const k = Math.min(1, castK), sm = (a0, b0) => { const x = Math.min(1, Math.max(0, (k - a0) / (b0 - a0))); return x * x * (3 - 2 * x); };
            const draw = sm(0, 0.3) * (1 - sm(0.3, 0.42)), push = sm(0.3, 0.42) * (1 - sm(0.72, 1)), w = Math.max(draw, push);
            const mix = (o, key, v, ww) => { o[key] += (v - o[key]) * ww; };
            mix(A.upper.rotation, 'x', -2.4, draw); mix(A.upper.rotation, 'z', -sz * 0.45, draw); mix(A.fore.rotation, 'x', -1.3, draw);
            mix(B.upper.rotation, 'x', 0.25, draw); mix(B.upper.rotation, 'z', sz * 0.45, draw); mix(B.fore.rotation, 'x', -0.5, draw);
            mix(A.upper.rotation, 'x', -1.55, push); mix(A.upper.rotation, 'z', sz * 0.05, push); mix(A.fore.rotation, 'x', -0.05, push);
            mix(B.upper.rotation, 'x', 0.45, push); mix(B.upper.rotation, 'z', sz * 0.25, push); mix(B.fore.rotation, 'x', -0.3, push);
            mix(m.rotation, 'x', castHand === 'R' ? 3.05 : 2.3, w);
            spine.rotation.x += -0.08 * draw + 0.18 * push; spine.rotation.y += sz * (0.3 * draw - 0.3 * push); hips.rotation.y += sz * (0.15 * draw - 0.15 * push);
            for (const [Lk, sd] of [['L', 1], ['R', -1]]) { legs[Lk].thigh.rotation.z += sd * 0.2 * draw; legs[Lk].thigh.rotation.x -= 0.35 * draw; legs[Lk].shin.rotation.x += 0.6 * draw; }
            legs[Fh].thigh.rotation.x -= 0.55 * push; legs[Fh].shin.rotation.x += 0.35 * push; legs[Bk].thigh.rotation.x += 0.35 * push; legs[Bk].shin.rotation.x += 0.2 * push;
            body.position.y -= 0.07 * draw + 0.05 * push;
        } else if (castK != null && staffPair) {
            /* (the user's sword-and-staff sheet) the staff casts, whichever hand asked: 03 raised high, channelling, the blade
               on guard low; 07 then both thrust at the target together, a step in */
            const Sh = mainType === 'staff' ? 'R' : 'L', Wh = Sh === 'R' ? 'L' : 'R', S = arms[Sh], W = arms[Wh], ss = Sh === 'R' ? 1 : -1, ws = -ss;
            const k = Math.min(1, castK), sm = (a0, b0) => { const x = Math.min(1, Math.max(0, (k - a0) / (b0 - a0))); return x * x * (3 - 2 * x); };
            const draw = sm(0, 0.3) * (1 - sm(0.38, 0.5)), push = sm(0.38, 0.5) * (1 - sm(0.75, 1)), w = Math.max(draw, push);
            const mix = (o, key, v, ww) => { o[key] += (v - o[key]) * ww; };
            const sM = Sh === 'R' ? mainMount : offMount, wM = Wh === 'R' ? mainMount : offMount, raw = (h, v) => (h === 'R' ? v : v - 0.75);
            mix(S.upper.rotation, 'x', -2.6, draw); mix(S.upper.rotation, 'z', -ss * 0.3, draw); mix(S.fore.rotation, 'x', -0.25, draw); mix(sM.rotation, 'x', raw(Sh, 2.85), draw);
            mix(W.upper.rotation, 'x', -0.2, draw); mix(W.upper.rotation, 'z', -ws * 0.3, draw); mix(W.fore.rotation, 'x', -0.5, draw); mix(wM.rotation, 'x', raw(Wh, 2.9), draw);
            mix(S.upper.rotation, 'x', -1.5, push); mix(S.upper.rotation, 'z', -ss * 0.05, push); mix(S.fore.rotation, 'x', -0.1, push); mix(sM.rotation, 'x', raw(Sh, 3.15), push);
            mix(W.upper.rotation, 'x', -1.35, push); mix(W.upper.rotation, 'z', ws * 0.1, push); mix(W.fore.rotation, 'x', -0.15, push); mix(wM.rotation, 'x', raw(Wh, 3.0), push);
            head.rotation.x += -0.25 * draw; spine.rotation.x += -0.1 * draw + 0.18 * push;
            for (const [Lk, sd] of [['L', 1], ['R', -1]]) { legs[Lk].thigh.rotation.z += sd * 0.2 * w; legs[Lk].thigh.rotation.x -= 0.3 * draw; legs[Lk].shin.rotation.x += 0.5 * draw; }
            legs.L.thigh.rotation.x -= 0.55 * push; legs.L.shin.rotation.x += 0.35 * push; legs.R.thigh.rotation.x += 0.35 * push; legs.R.shin.rotation.x += 0.2 * push;
            body.position.y -= 0.06 * w;
            blazeK = Math.max(blazeK, draw);
        } else if (castK != null) {
            const { A, B, sz, fore0 } = side(castHand);
            /* (0.64, the sheet: the free hand did nothing) drawn in to the shoulder, then both hands pushed out at the
               target — the casting hand's arm straight, the free palm beside it — and back */
            const k = Math.min(1, castK), sm = (a0, b0) => { const x = Math.min(1, Math.max(0, (k - a0) / (b0 - a0))); return x * x * (3 - 2 * x); };
            const draw = sm(0, 0.3) * (1 - sm(0.3, 0.45)), push = sm(0.3, 0.45) * (1 - sm(0.7, 1)), w = Math.max(draw, push);
            A.upper.rotation.x = A.upper.rotation.x * (1 - w) - 0.45 * draw - 1.5 * push;
            A.upper.rotation.z = sz * (-0.12 - 0.15 * w);
            A.fore.rotation.x = fore0 * (1 - w) - 0.95 * draw - 0.1 * push;
            B.upper.rotation.x = B.upper.rotation.x * (1 - w) - 0.5 * draw - 1.3 * push;
            B.upper.rotation.z = sz * 0.08 * push;
            B.fore.rotation.x = B.fore.rotation.x * (1 - w) - 1.2 * draw - 0.35 * push;
            spine.rotation.x += -0.05 * draw + 0.14 * push;
            spine.rotation.y += sz * (0.2 * draw - 0.25 * push);
        }
        // Strike (0.64): the basic blow is an attack from the library (strikes.js) — the weapon's first or second, or the
        // one asked for (attack); a skill's move 'atk:<id>' plays one too.
        const atkMove = !!move?.id?.startsWith('atk:');
        if (strikeK != null) playAttack(attack ?? attackFor(strikeHand === 'R' ? mainType : offType, strikeCombo), Math.min(1, strikeK), strikeHand);
        else if (atkMove) playAttack(move.id.slice(4), Math.min(1, move.k), move.hand ?? 'R', move.lunge ?? 0);
        // (the user's sword sheet, 02) the first blow out of the scabbard starts with the hand on the hilt — a draw-cut
        const dt0 = sheath.R?.drawT;
        if (dt0 != null && t - dt0 < DRAW_S) {
            const w = 1 - (t - dt0) / DRAW_S, A = arms.R;
            mixR(A.upper.rotation, 'x', HILT.x, w); mixR(A.upper.rotation, 'z', HILT.z, w); mixR(A.fore.rotation, 'x', HILT.f, w);
            if (BLADE.has(mainType) && BLADE.has(offType) && HILT.belt) { const B = arms.L; mixR(B.upper.rotation, 'x', HILT.x, w); mixR(B.upper.rotation, 'z', -HILT.z, w); mixR(B.fore.rotation, 'x', HILT.f, w); }   /* (the dual sheet, 02) both drawn across at once */
        }
        // (07) a jump attack: the blade raised point-down over the head as you rise, driven down into the ground as you land
        if (plunge && hopK != null && mainType !== 'fists') {
            const k = Math.min(1, hopK), sm = (a, b) => { const x = Math.min(1, Math.max(0, (k - a) / (b - a))); return x * x * (3 - 2 * x); };
            const up = sm(0, 0.3), dn = sm(0.55, 0.9), A = arms.R, B = arms.L, two = TWO_HANDED.has(mainType) && !offType;
            const ux = -0.1 - 1.8 * up + 1.4 * dn, fx = -0.1 - 0.8 * up + 0.7 * dn;   /* (up: the hand high at the side, the blade hanging clear of the head) */
            A.upper.rotation.x = ux; A.upper.rotation.z = -0.15 - 0.45 * up + 0.4 * dn; A.fore.rotation.x = fx;
            mainMount.rotation.x = 3.1 - (ux + fx);   /* (the blade kept pointing down through the whole plunge) */
            if (!two) { B.upper.rotation.x = -0.6 * up; B.upper.rotation.z = 0.25 + 0.5 * up; B.fore.rotation.x = -0.4; }
            spine.rotation.x += 0.25 * dn - 0.1 * up;
        }
        // A style skill's own move (move = { id, k 0..1, hand }): each pose winds up, lands its moment, and comes back.
        if (move && !atkMove) {
            const { A, B, sz, mount: m } = side(move.hand ?? 'R'), k = Math.min(1, move.k);
            const sm = (a, b) => { const x = Math.min(1, Math.max(0, (k - a) / (b - a))); return x * x * (3 - 2 * x); };
            const hold = (a, b) => sm(0, a) * (1 - sm(b, 1));   // up by a, held, down from b
            const crouch = v => { body.position.y -= 0.1 * v; for (const L of [legs.L, legs.R]) { L.thigh.rotation.x -= 0.45 * v; L.shin.rotation.x += 0.85 * v; } spine.rotation.x += 0.12 * v; };
            const wmount = (h, a) => setMount(h, a);
            const id = move.id, H = move.hand ?? 'R', Bh = H === 'R' ? 'L' : 'R';
            /* (0.64, the sheets: the weapon stood upright through these flat cuts) the horizontal style blows play the
               attack library's own cut for the weapon held (strikes.js — the blade flat along the swing) */
            const libCut = STYLE_CUT[id] ? attackDir(H === 'R' ? mainType : offType ?? mainType, STYLE_CUT[id]) : null;
            if (libCut && ATTACKS[libCut] && !libCut.startsWith('fist')) playAttack(libCut, Math.min(1, move.k), H);   /* (a tool or bare hands: the move's own keys) */
            else if (id === 'parry') {   // the blade swept up across the face, flat, to catch the blow
                const v = hold(0.15, 0.85);
                A.upper.rotation.x += (-1.75 - A.upper.rotation.x) * v; A.upper.rotation.z += (sz * 0.55 - A.upper.rotation.z) * v;
                A.fore.rotation.x += (-1.25 - A.fore.rotation.x) * v; wmount(H, 2.75 + (2.0 - 2.75) * v);
                spine.rotation.y += sz * -0.2 * v; crouch(0.3 * v);
            } else if (id === 'riposte' || id === 'stab') {   // a coil back, then a lunge: the point driven in (a backstab low and upward)
                const back = sm(0, 0.3) * (1 - sm(0.32, 0.45)), go = sm(0.32, 0.45) * (1 - sm(0.7, 1)), low = id === 'stab';
                A.upper.rotation.x += (0.5 - A.upper.rotation.x) * back + ((low ? -1.0 : -1.5) - A.upper.rotation.x) * go;
                A.upper.rotation.z = sz * (-0.25 * back - 0.08 * go);
                A.fore.rotation.x += (-1.6 - A.fore.rotation.x) * back + ((low ? -0.6 : -0.1) - A.fore.rotation.x) * go;
                wmount(H, 2.75 + 0.35 * back + ((low ? 2.9 : 2.7) - 2.75) * go);   // the point ahead, level (a spear or a sword alike)
                spine.rotation.y += sz * (0.45 * back - 0.3 * go); spine.rotation.x += 0.25 * go - 0.08 * back;
                legs[Bh].thigh.rotation.x -= 0.7 * go; legs[Bh].shin.rotation.x += 0.4 * go; legs[H].thigh.rotation.x += 0.35 * go;
                if (low) crouch(0.5 * go + 0.3 * back);
            } else if (id === 'guard') {   // Steady Advance: knees bent, blade forward, the shoulder behind it
                const v = hold(0.2, 0.8);
                crouch(0.45 * v); A.upper.rotation.x += (-0.95 - A.upper.rotation.x) * v; A.fore.rotation.x += (-0.9 - A.fore.rotation.x) * v;
                wmount(H, 2.75 + (2.0 - 2.75) * v); B.upper.rotation.x += (-0.7 - B.upper.rotation.x) * v; B.fore.rotation.x += (-1.2 - B.fore.rotation.x) * v;
                spine.rotation.y += sz * 0.3 * v;
            } else if (id === 'cleave' || id === 'sweep') {   // both hands: the blade far back to one side, then one great flat sweep across
                const wind = sm(0, 0.35), cut = sm(0.37, 0.58), back = sm(0.7, 1);
                const lerp = (a, b, c, d) => a + (b - a) * wind + (c - b) * cut + (d - c) * back;
                for (const [Ar, zs] of [[A, sz], [B, -sz]]) { Ar.upper.rotation.x = lerp(Ar.upper.rotation.x, -1.45, -1.35, Ar.upper.rotation.x); Ar.fore.rotation.x = lerp(Ar.fore.rotation.x, -0.9, -0.3, Ar.fore.rotation.x); }
                A.upper.rotation.z = sz * lerp(-0.2, -1.2, 1.0, -0.2); B.upper.rotation.z = -sz * lerp(0.1, -0.2, 0.9, 0.1);
                wmount(H, lerp(2.75, 2.5, 2.5, 2.75));   // the blade flat
                spine.rotation.y += sz * lerp(0, 1.1, -1.15, 0); head.rotation.y = -spine.rotation.y * 0.4; crouch(0.35 * (wind + cut) * (1 - back));
            } else if (id === 'overhead') {   // both hands high over the head, then down in one crushing blow, knees giving with it
                const wind = sm(0, 0.38), cut = sm(0.4, 0.55), back = sm(0.72, 1);
                const lerp = (a, b, c, d) => a + (b - a) * wind + (c - b) * cut + (d - c) * back;
                for (const Ar of [A, B]) { const x0 = Ar.upper.rotation.x, f0 = Ar.fore.rotation.x; Ar.upper.rotation.x = lerp(x0, -3.0, -0.9, x0); Ar.fore.rotation.x = lerp(f0, -0.5, -0.2, f0); }
                A.upper.rotation.z = sz * lerp(-0.2, 0.25, 0.3, -0.2); B.upper.rotation.z = -sz * lerp(0.12, 0.3, 0.35, 0.12);
                wmount(H, lerp(1.15, 2.0, 2.6, 1.15));   /* (0.64 A4: the head lands low ahead — on the ore, the log — not at the waist) */
                spine.rotation.x += lerp(0, -0.3, 0.45, 0); head.rotation.x += lerp(0, -0.2, 0.25, 0); crouch(cut * (1 - back) * 0.7);
            } else if (id === 'sidelong') {   // a flat blow at head height, from far out to the side
                const wind = sm(0, 0.3), cut = sm(0.32, 0.5), back = sm(0.65, 1);
                const lerp = (a, b, c, d) => a + (b - a) * wind + (c - b) * cut + (d - c) * back;
                const x0 = A.upper.rotation.x; A.upper.rotation.x = lerp(x0, -1.6, -1.55, x0); A.upper.rotation.z = sz * lerp(-0.2, -1.5, 0.9, -0.2);
                A.fore.rotation.x = lerp(A.fore.rotation.x, -1.4, -0.1, A.fore.rotation.x); wmount(H, lerp(1.15, 1.7, 1.8, 1.15));
                spine.rotation.y += sz * lerp(0, 0.8, -0.8, 0);
            } else if (id === 'chop') {   // diagonal: from high over the shoulder down across to the far hip
                const wind = sm(0, 0.3), cut = sm(0.32, 0.5), back = sm(0.65, 1);
                const lerp = (a, b, c, d) => a + (b - a) * wind + (c - b) * cut + (d - c) * back;
                const x0 = A.upper.rotation.x; A.upper.rotation.x = lerp(x0, -2.9, -0.7, x0); A.upper.rotation.z = sz * lerp(-0.2, -0.7, 0.75, -0.2);
                A.fore.rotation.x = lerp(A.fore.rotation.x, -1.5, -0.2, A.fore.rotation.x); wmount(H, lerp(1.15, 1.9, 2.2, 1.15));
                spine.rotation.y += sz * lerp(0, 0.4, -0.6, 0); spine.rotation.x += lerp(0, -0.1, 0.35, 0);
            } else if (id === 'haymaker') {   // the fist far back, the body wound away, then a great hook across
                const wind = sm(0, 0.4), cut = sm(0.42, 0.58), back = sm(0.72, 1);
                const lerp = (a, b, c, d) => a + (b - a) * wind + (c - b) * cut + (d - c) * back;
                const x0 = A.upper.rotation.x; A.upper.rotation.x = lerp(x0, 0.5, -1.55, x0); A.upper.rotation.z = sz * lerp(-0.12, -0.9, 0.7, -0.12);
                A.fore.rotation.x = lerp(A.fore.rotation.x, -1.7, -0.5, A.fore.rotation.x);
                B.upper.rotation.x += (-1.2 - B.upper.rotation.x) * (wind * (1 - back)); B.fore.rotation.x += (-1.8 - B.fore.rotation.x) * (wind * (1 - back));   // the other fist guards the chin
                spine.rotation.y += sz * lerp(0, 0.75, -0.75, 0); spine.rotation.x += lerp(0, -0.05, 0.25, 0);
                legs[H].thigh.rotation.x += 0.3 * cut * (1 - back); legs[Bh].thigh.rotation.x -= 0.5 * cut * (1 - back);
            } else if (id === 'grab') {   // both hands out to seize it, then heaved up and over to the side
                const reach = sm(0, 0.3), lift = sm(0.35, 0.6), back = sm(0.75, 1);
                for (const [Ar, zs] of [[A, sz], [B, -sz]]) {
                    const x0 = Ar.upper.rotation.x;
                    Ar.upper.rotation.x = x0 + (-1.45 - x0) * reach + (-2.6 + 1.45) * lift + (x0 + 2.6) * back;
                    Ar.upper.rotation.z = zs * (-0.1 + 0.25 * reach - 0.15 * lift) ; Ar.fore.rotation.x = -0.3 - 0.6 * lift * (1 - back);
                }
                spine.rotation.x += 0.3 * reach * (1 - lift) - 0.35 * lift * (1 - back); spine.rotation.y += sz * 1.0 * lift * (1 - back); crouch(0.5 * reach * (1 - lift));
            } else if (id === 'headbutt') {   // reared back — then the brow driven forward
                const rear = sm(0, 0.35) * (1 - sm(0.38, 0.5)), snap = sm(0.38, 0.5) * (1 - sm(0.65, 1));
                spine.rotation.x += -0.4 * rear + 0.6 * snap; head.rotation.x += -0.3 * rear + 0.45 * snap;
                for (const Ar of [A, B]) { Ar.upper.rotation.x += (0.35 - Ar.upper.rotation.x) * snap + (-0.8 - Ar.upper.rotation.x) * rear; Ar.fore.rotation.x += (-1.6 - Ar.fore.rotation.x) * rear; }
                legs[Bh].thigh.rotation.x -= 0.5 * snap;
            } else if (id === 'roar') {   // Rage, Rampage, Frenzy: arms flung wide, chest up, the head thrown back
                const v = hold(0.25, 0.75), shake = Math.sin(t * 40) * 0.05 * v;
                for (const [Ar, zs] of [[A, sz], [B, -sz]]) { Ar.upper.rotation.x += (-0.55 - Ar.upper.rotation.x) * v; Ar.upper.rotation.z += (zs * -1.25 - Ar.upper.rotation.z) * v + shake; Ar.fore.rotation.x += (-1.1 - Ar.fore.rotation.x) * v; }
                spine.rotation.x += -0.32 * v; head.rotation.x += -0.5 * v + shake; crouch(0.25 * v);
            } else if (id === 'wall') {   // Shield Wall, Perfect Block: braced low behind the shield
                const v = hold(0.15, 0.85), Sh = mainType === 'shield' ? 'R' : 'L', S = arms[Sh], ss = Sh === 'R' ? 1 : -1;
                S.upper.rotation.x = -1.4 * v + S.upper.rotation.x * (1 - v); S.upper.rotation.z = ss * 0.5 * v; S.fore.rotation.x = -1.15 * v + S.fore.rotation.x * (1 - v);
                crouch(0.6 * v); spine.rotation.x += 0.1 * v;
            } else if (id === 'twirl') {   // Deflect Arrows: the staff whirled overhead
                const v = hold(0.15, 0.85);
                A.upper.rotation.x += (-2.6 - A.upper.rotation.x) * v; A.upper.rotation.z = sz * -0.2 * v; A.fore.rotation.x += (-0.4 - A.fore.rotation.x) * v;
                m.rotation.y = v > 0.02 ? t * 22 : 0; wmount(H, 1.57 * v + 0.75 * (1 - v));
            } else if (id === 'channel') {   // Channel: both hands on the staff before you, head bowed
                const v = hold(0.2, 0.8);
                for (const Ar of [A, B]) { Ar.upper.rotation.x += (-0.85 - Ar.upper.rotation.x) * v; Ar.fore.rotation.x += (-0.9 - Ar.fore.rotation.x) * v; }
                A.upper.rotation.z = sz * 0.3 * v; B.upper.rotation.z = -sz * 0.3 * v; head.rotation.x += 0.4 * v; wmount(H, 0.75 + (1.75 - 0.75) * v);   /* (0.64, the sheet: it pointed back past the hip) the staff upright before you */
            } else if (id === 'raise') {   // Overload, Echo, Steady Aim's cousin: the staff or wand thrust high to the sky
                const v = hold(0.2, 0.8);
                A.upper.rotation.x += (-2.9 - A.upper.rotation.x) * v; A.fore.rotation.x += (-0.15 - A.fore.rotation.x) * v; A.upper.rotation.z = sz * 0.1 * v;
                wmount(H, 0.75 + (3.05 - 0.75) * v);   /* (0.64, the sheet: it hung upside down) the head of the staff to the sky */
                head.rotation.x += -0.45 * v; spine.rotation.x += -0.15 * v;
            } else if (id === 'flourish') {   // Echo: the wand traces a circle
                const v = hold(0.1, 0.9), a = k * Math.PI * 4;
                A.upper.rotation.x += (-1.3 + Math.sin(a) * 0.35 - A.upper.rotation.x) * v; A.upper.rotation.z += (sz * (-0.2 + Math.cos(a) * 0.35) - A.upper.rotation.z) * v; A.fore.rotation.x += (-0.4 - A.fore.rotation.x) * v;
            } else if (id === 'aim') {   // Steady Aim: the crossbow brought to the shoulder, the cheek on the stock
                const v = hold(0.2, 0.8);
                A.upper.rotation.x += (-1.45 - A.upper.rotation.x) * v; A.upper.rotation.z = sz * 0.25 * v; A.fore.rotation.x += (-0.5 - A.fore.rotation.x) * v; wmount(H, 2.45 + (1.6 - 2.45) * v);
                B.upper.rotation.x += (-1.3 - B.upper.rotation.x) * v; B.upper.rotation.z = -sz * -0.35 * v; B.fore.rotation.x += (-1.1 - B.fore.rotation.x) * v; head.rotation.y = sz * 0.25 * v; head.rotation.x += 0.15 * v;
            } else if (id === 'vanish') {   // dropped low, cloak drawn round
                const v = hold(0.15, 0.7);
                crouch(0.9 * v); for (const [Ar, zs] of [[A, sz], [B, -sz]]) { Ar.upper.rotation.x += (-1.1 - Ar.upper.rotation.x) * v; Ar.upper.rotation.z += (zs * 0.6 - Ar.upper.rotation.z) * v; Ar.fore.rotation.x += (-1.9 - Ar.fore.rotation.x) * v; }
                head.rotation.x += 0.35 * v;
            } else if (id === 'beckon') {   // Taunt: the weapon (or shield) beaten on, the other hand calling them in
                const v = hold(0.15, 0.85), beat = Math.max(0, Math.sin(k * Math.PI * 6));
                B.upper.rotation.x += (-1.4 - B.upper.rotation.x) * v; B.fore.rotation.x += (-0.4 - 1.2 * beat - B.fore.rotation.x) * v; B.upper.rotation.z = -sz * -0.2 * v;
                spine.rotation.x += -0.2 * v; head.rotation.x += -0.2 * v;
            } else if (id === 'spinhigh') {   // Windmill, Whirlwind: the weapon out wide (the body spins with player.playSpin)
                const v = hold(0.1, 0.9);
                A.upper.rotation.x += (-1.5 - A.upper.rotation.x) * v; A.upper.rotation.z = sz * -1.3 * v; A.fore.rotation.x += (-0.1 - A.fore.rotation.x) * v; wmount(H, 2.8);   // the blade straight out along the arm
                B.upper.rotation.z = -sz * -1.0 * v; crouch(0.3 * v);
            } else if (id === 'cross') {   // two blades: both raised out wide, then cut down across each other
                const wind = sm(0, 0.35), cut = sm(0.37, 0.56), back = sm(0.7, 1);
                const lerp = (a, b, c, d) => a + (b - a) * wind + (c - b) * cut + (d - c) * back;
                for (const [Ar, zs, h2] of [[arms.R, 1, 'R'], [arms.L, -1, 'L']]) {
                    const x0 = Ar.upper.rotation.x, f0 = Ar.fore.rotation.x;
                    Ar.upper.rotation.x = lerp(x0, -2.5, -1.1, x0); Ar.upper.rotation.z = zs * lerp(-0.2, -1.0, 0.75, -0.2); Ar.fore.rotation.x = lerp(f0, -1.2, -0.2, f0);
                    wmount(h2, lerp(2.75, 3.2, 2.7, 2.75));
                }
                spine.rotation.x += lerp(0, -0.15, 0.3, 0); crouch(0.4 * cut * (1 - back));
            } else if (id === 'bowshot') {   /* (the bow sheet) a shot without aiming: loosed (the hand flies back past the ear), then a hand over the shoulder to the quiver, nocked and half drawn again, side-on; let down at the end */
                const e = 1 - sm(0.85, 1), qv = sm(0.14, 0.26) * (1 - sm(0.36, 0.48)), rel = sm(0.02, 0.14), d = sm(0.48, 0.78);
                A.upper.rotation.x += (-1.55 - A.upper.rotation.x) * e; A.fore.rotation.x += (-0.05 - A.fore.rotation.x) * e;
                wmount(H, 1.0 + 0.6 * e);
                drawArm(B, sz, k < 0.3 ? 1 + 0.35 * rel : 0.2 + 0.6 * d, e * (1 - qv));
                B.upper.rotation.x += (-2.75 - B.upper.rotation.x) * qv; B.upper.rotation.z += (-sz * -0.35 - B.upper.rotation.z) * qv; B.fore.rotation.x += (-1.75 - B.fore.rotation.x) * qv;
                sideOn(A, sz, e);
                bowPull = k < 0.3 ? 1 - sm(0, 0.04) : sm(0.5, 0.6) * (0.35 + 0.5 * d) * e; bowNock = k > 0.42 && e > 0.3;
            } else if (id === 'throw') {   /* (0.64) a keyed pose: a throw, overhand */
                const keys = THROW_KEYS;
                let a = keys[0], b = keys[0];
                for (const key of keys) { if (key[0] <= k) a = key; else { b = key; break; } }
                if (b === a) b = keys.at(-1);
                const f = b[0] > a[0] ? Math.min(1, Math.max(0, (k - a[0]) / (b[0] - a[0]))) : 1, e = f * f * (3 - 2 * f), v = q => a[1][q] + (b[1][q] - a[1][q]) * e;
                const fade = id === 'throw' ? 1 - sm(0.8, 1) : 1;   /* (a throw gives the arms back to the guard at its end; the bow ends drawn, ready) */
                const mix = (o, key, val) => { o[key] += (val - o[key]) * fade; };
                mix(A.upper.rotation, 'x', v('ux')); mix(A.upper.rotation, 'z', sz * v('uz')); mix(A.fore.rotation, 'x', v('fx'));
                mix(B.upper.rotation, 'x', v('bx')); mix(B.upper.rotation, 'z', -sz * v('bz')); mix(B.fore.rotation, 'x', v('bf'));
                spine.rotation.y += sz * v('sy') * fade; head.rotation.y -= sz * v('sy') * 0.85 * fade; spine.rotation.x += v('sx') * fade;
                if (id === 'throw') { const st = v('st') * fade; legs[H === 'R' ? 'L' : 'R'].thigh.rotation.x -= 0.5 * st; legs[H].thigh.rotation.x += 0.3 * st; legs[H].shin.rotation.x += 0.2 * st; }
            } else if (id === 'loose') {   // the bow arm out, the string hand at the cheek — loosed, it flies back past the ear
                const v = 1 - sm(0.7, 1), rel = sm(0.05, 0.22);
                bowPull = 1 - sm(0.0, 0.05); bowNock = false;   /* (04: the string snaps back, the arrow gone) */
                A.upper.rotation.x += (-1.55 - A.upper.rotation.x) * v; A.fore.rotation.x += (-0.05 - A.fore.rotation.x) * v;
                wmount(H, 1.0 + (1.6 - 1.0) * v);   // the bow upright before you
                drawArm(B, sz, 1 + 0.35 * rel, v);   /* (the hand flies back past the ear) */
                sideOn(A, sz, v);
            } else if (id === 'bowdraw') {   /* (2026-12-13, aiming) held while you aim: the bow arm out, the string drawn from the nock to the cheek as k (the draw) grows */
                /* (the user's bow sheet) 02 the hand first over the shoulder to the quiver for an arrow, then to the string;
                   03 drawn to the cheek, crouched, the feet wide; 06 moving, lower still (stalking) */
                const e = Math.min(1, k * 4 + 0.35), d = k, qv = 1 - sm(0.06, 0.18);
                A.upper.rotation.x += (-1.55 - A.upper.rotation.x) * e; A.fore.rotation.x += (-0.05 - A.fore.rotation.x) * e;
                wmount(H, 1.0 + 0.6 * e);
                drawArm(B, sz, 0.2 + 0.8 * d, e * (1 - qv));
                B.upper.rotation.x += (-2.75 - B.upper.rotation.x) * qv; B.upper.rotation.z += (-sz * -0.35 - B.upper.rotation.z) * qv; B.fore.rotation.x += (-1.75 - B.fore.rotation.x) * qv;
                sideOn(A, sz, e);
                const cr = (0.35 + 0.3 * amp) * e, wd = 0.22 * e * (1 - amp);
                body.position.y -= 0.13 * cr; for (const Lg of [legs.L, legs.R]) { Lg.thigh.rotation.x -= 0.45 * cr; Lg.shin.rotation.x += 0.85 * cr; }
                legs.L.thigh.rotation.z += wd; legs.R.thigh.rotation.z -= wd; spine.rotation.x += 0.12 * amp * e;
                bowPull = sm(0.14, 0.24) * (0.35 + 0.65 * d); bowNock = k > 0.12;
            } else if (id === 'xbowaim') {   /* (aiming) the crossbow up at the shoulder, the other hand under it, the head down to the sight */
                const e = Math.min(1, k * 4 + 0.35);
                A.upper.rotation.x += (-1.2 - A.upper.rotation.x) * e; A.fore.rotation.x += (-0.35 - A.fore.rotation.x) * e; wmount(H, 2.45);
                B.upper.rotation.x += (-1.0 - B.upper.rotation.x) * e; B.upper.rotation.z = -sz * -0.3 * e; B.fore.rotation.x += (-1.25 - B.fore.rotation.x) * e;
                head.rotation.x += 0.12 * e; spine.rotation.y += sz * 0.15 * e;
            } else if (id === 'xbow') {   // the kick of the shot, then the crossbow lowered and the crank wound
                const kick = sm(0, 0.06) * (1 - sm(0.06, 0.2)), low = sm(0.15, 0.3) * (1 - sm(0.85, 1)), crank = Math.sin(k * Math.PI * 10) * low;
                A.upper.rotation.x += (-1.2 + 0.3 * kick - A.upper.rotation.x) * (kick + low * 0) + (-0.55 - A.upper.rotation.x) * low;
                A.fore.rotation.x += (-0.9 - A.fore.rotation.x) * low; wmount(H, 2.45 + 0.5 * low);
                B.upper.rotation.x += (-0.85 + crank * 0.3 - B.upper.rotation.x) * low; B.upper.rotation.z = -sz * (0.1 + crank * 0.15) * low; B.fore.rotation.x += (-1.5 + crank * 0.4 - B.fore.rotation.x) * low;
                spine.rotation.x += 0.2 * low - 0.1 * kick; head.rotation.x += 0.35 * low;
                const bolt = sm(0.62, 0.72) * (1 - sm(0.8, 0.92));   /* (then a bolt from the quiver at the hip, set in the groove) */
                B.upper.rotation.x += (0.15 - B.upper.rotation.x) * bolt; B.upper.rotation.z += (-sz * 0.35 - B.upper.rotation.z) * bolt; B.fore.rotation.x += (-0.5 - B.fore.rotation.x) * bolt;
            } else if (id === 'change') {   // the change taking hold: doubled over, arms clutched to the chest, shaking
                const v = sm(0, 0.35), sh = Math.sin(t * 55) * 0.07 * v;
                spine.rotation.x += 0.75 * v + sh; head.rotation.x += 0.4 * v - sh;
                for (const [Ar, zs] of [[A, sz], [B, -sz]]) { Ar.upper.rotation.x += (-0.9 - Ar.upper.rotation.x) * v; Ar.upper.rotation.z += (zs * 0.55 - Ar.upper.rotation.z) * v + sh; Ar.fore.rotation.x += (-2.0 - Ar.fore.rotation.x) * v; }
                crouch(0.6 * v);
            } else if (id === 'reap') {   // (0.64 A4) the sickle at the reeds: stooped, a low flat sweep across, the other hand gathering
                const wind = sm(0, 0.3), cut = sm(0.32, 0.55), back = sm(0.7, 1);
                const lerp = (a, b, c, d) => a + (b - a) * wind + (c - b) * cut + (d - c) * back;
                const x0 = A.upper.rotation.x, f0 = A.fore.rotation.x;
                A.upper.rotation.x = lerp(x0, -0.9, -0.75, x0); A.upper.rotation.z = sz * lerp(-0.2, -1.0, 0.7, -0.2);
                A.fore.rotation.x = lerp(f0, -0.6, -0.2, f0); wmount(H, lerp(1.15, 2.4, 2.5, 1.15));
                B.upper.rotation.x += (-0.8 - B.upper.rotation.x) * cut * (1 - back); B.fore.rotation.x += (-0.8 - B.fore.rotation.x) * cut * (1 - back);
                spine.rotation.y += sz * lerp(0, 0.6, -0.5, 0); spine.rotation.x += lerp(0, 0.45, 0.55, 0); crouch(lerp(0, 0.6, 0.7, 0));
            } else if (id === 'castline') {   // (0.64 A4) the rod: back over the shoulder, a flick forward, then held out over the water
                const wind = sm(0, 0.3), flick = sm(0.32, 0.45), v = sm(0, 0.12) * (1 - sm(0.92, 1));
                const x0 = A.upper.rotation.x, f0 = A.fore.rotation.x;
                const ux = -2.8 + (-1.35 + 2.8) * flick, fx = -0.6 + (-0.25 + 0.6) * flick;
                A.upper.rotation.x = x0 + (ux - x0) * v; A.fore.rotation.x = f0 + (fx - f0) * v; A.upper.rotation.z = sz * -0.15 * v;
                wmount(H, 0.75 + ((1.4 + (2.05 - 1.4) * flick) - 0.75) * v);   /* (less tips it back: over the shoulder, then the tip up over the water) */
                spine.rotation.x += (-0.15 * wind + 0.25 * flick) * v; spine.rotation.y += sz * (0.3 * wind - 0.3 * flick) * v;
            } else if (id === 'write' || id === 'stir' || id === 'gaze') {   // (0.71, the opening and the glade days) bent over a page; round the cauldron; the head back, a hand to the brow
                const v = hold(0.12, 0.9), w = id === 'write', g = id === 'gaze';
                spine.rotation.x += (g ? -0.14 : w ? 0.34 : 0.2) * v; head.rotation.x += (g ? -0.42 : 0.24) * v;
                const ux = g ? -2.0 : w ? -0.72 : -1.0 + Math.cos(t * 2.4) * 0.16, fx = g ? -1.75 : w ? -1.0 : -0.75 + Math.cos(t * 2.4) * 0.14;
                A.upper.rotation.x += (ux - A.upper.rotation.x) * v; A.fore.rotation.x += (fx - A.fore.rotation.x) * v;
                A.upper.rotation.z += (sz * (w ? 0.22 + Math.sin(t * 7) * 0.03 : g ? 0.2 : Math.sin(t * 2.4) * 0.2) - A.upper.rotation.z) * v;
                if (!g) { B.upper.rotation.x += (-0.62 - B.upper.rotation.x) * v; B.fore.rotation.x += (-0.95 - B.fore.rotation.x) * v; }
            } else if (id === 'grieve') {   // (the vision) both knees down, sat back on the heels, bowed over the one she holds
                body.position.y -= 0.62; spine.rotation.x += 0.5; head.rotation.x += 0.5;
                for (const s of ['L', 'R']) { legs[s].thigh.rotation.x = -1.15; legs[s].shin.rotation.x = 2.45; const Ar = arms[s]; Ar.upper.rotation.x = -0.62; Ar.fore.rotation.x = -0.7; Ar.upper.rotation.z = (s === 'L' ? 1 : -1) * -0.12; }
            } else if (id === 'kneel') {   // (0.64) down on one knee, the hand reaching to the ground: picking, skinning
                const v = hold(0.18, 0.78);
                body.position.y -= 0.43 * v;
                legs[Bh].thigh.rotation.x += (-1.45 - legs[Bh].thigh.rotation.x) * v; legs[Bh].shin.rotation.x += (1.5 - legs[Bh].shin.rotation.x) * v;   /* the front foot flat */
                legs[H].thigh.rotation.x += (0.05 - legs[H].thigh.rotation.x) * v; legs[H].shin.rotation.x += (1.6 - legs[H].shin.rotation.x) * v;   /* the knee on the ground */
                spine.rotation.x += 0.5 * v; head.rotation.x += 0.25 * v;
                A.upper.rotation.x += (-0.85 - A.upper.rotation.x) * v; A.fore.rotation.x += (-0.25 + Math.sin(t * 9) * 0.12 * v - A.fore.rotation.x) * v; A.upper.rotation.z = sz * -0.1 * v;
                B.upper.rotation.x += (-0.35 - B.upper.rotation.x) * v; B.fore.rotation.x += (-1.2 - B.fore.rotation.x) * v;   /* the other hand on the knee */
            } else if (id === 'land') {   // Leaping Strike: arms swept up through the jump, crashing down on landing
                const up = sm(0, 0.35) * (1 - sm(0.6, 0.75)), down = sm(0.6, 0.75) * (1 - sm(0.85, 1));
                for (const Ar of [A, B]) { Ar.upper.rotation.x += (-2.8 - Ar.upper.rotation.x) * up + (-0.6 - Ar.upper.rotation.x) * down; }
                crouch(down * 0.9); spine.rotation.x += 0.4 * down - 0.2 * up;
            }
        }
        // A dodge: dropped low and pitched forward into a tucked dive along the ground, then up again (a full
        // somersault reads badly in a long coat).
        if (rollK != null) {
            const k = Math.min(1, rollK);
            /* (0.64, the sheets) not a belly flop (a leg kicked up behind), and not a full somersault either — upside down
               the long coat stands up like a tube: a low, fast duck-and-dash — the lead knee forward, the back knee near
               the ground, the arms in, the head down (the body slides two tiles meanwhile) */
            const w2 = Math.sin(Math.min(1, k * 1.15) * Math.PI) ** 0.6;
            hips.rotation.x = 0.85 * w2;
            body.position.y -= 0.42 * w2;
            legs.L.thigh.rotation.x = -1.35 * w2; legs.L.shin.rotation.x = 1.55 * w2;
            legs.R.thigh.rotation.x = -0.45 * w2; legs.R.shin.rotation.x = 1.0 * w2;
            for (const Ar of [arms.L, arms.R]) { Ar.upper.rotation.x = -0.9 * w2; Ar.fore.rotation.x = -1.6 * w2; }
            head.rotation.x = 0.3 * w2;
        } else if (hips.rotation.x !== 0) hips.rotation.x = 0;
        bodyMotion(dt, ease, { swim, fallV, landing, castK, strikeK, move, rollK, seated });
        climbW += ((climb ? 1 : 0) - climbW) * ease(12); if (climb) climbY = climb.y; if (!!climb !== climbHid) { climbHid = !!climb; mainMount.visible = offMount.visible = !climbHid; }   /* (both hands for the rungs) */ if (climbW > 0.01) climbPose(climbW, climbY);
        plantFeet(ease, !swim && !seated && !climb && hopK == null && strikeK == null && !move && castK == null && fallW < 0.05);
        canePose(ease, plantW > 0.5 && !busy && rollK == null && !swim && !seated && !climb && hopK == null && t - fightT > 3);
        talkPose(dt, ease, talk);
        for (const fn of lates) fn({ t, dt, amp, run, air, seated });
        v2?.late?.({ t, dt, amp, run, jog, air, legs, hips, swim: swimW, fall: fallW, seated, climb: climbW, roll: rollK != null });
        // Two hands on a two-handed weapon (0.64): the other hand on the grip below the first (a hilt) or down the shaft
        // (a spear, a staff), wherever the blow takes the weapon — at rest and striking; not swimming, falling, in the
        // saddle, nor in a move that uses both arms its own way.
        const atkNow = strikeK != null ? ATTACKS[attack ?? attackFor(strikeHand === 'R' ? mainType : offType, strikeCombo)] : atkMove ? ATTACKS[move.id.slice(4)] : null;
        const two = shoulderW < 0.5 && sheath.R?.put == null && (TWO_HANDED.has(mainType) || (atkNow?.two && !offType && (strikeK != null ? strikeHand : move.hand ?? 'R') === 'R')) && !sheath.R?.on && swimW < 0.3 && fallW < 0.3 && !seated && rollK == null && castK == null && blockK == null
            && (!move || atkMove || GRIP_MOVES.has(move.id));
        if (two) gripWith(arms.L, mainMount, (TWO_HANDED.has(mainType) ? GRIP_GAP[mainType] : null) ?? atkNow?.two ?? GRIP_GAP[mainType] ?? 0.12);   /* (a two-handed weapon keeps its own hands' spacing: a battle axe's are wide on the haft) */
        if (drawWish) solveDraw();
        cloths ??= [...clothSpecs.map(makeCloth), ...(v2?.chains ?? []).map(c => { const ch = createChain(root, c.bones, c.tip, { thick: c.thick, ref: spine }); return { step: (dt, o) => ch.step(dt, capsNow(), o, _rootInv) }; })];   /* (the long hair's chain: cloth.js createChain) */
        if (cloths.length) { root.updateMatrixWorld(true); _rootInv.copy(root.matrixWorld).invert(); clothT++; for (const c of cloths) c.step(dt, { amp, run, air }); }
        if (ropes.R || ropes.L) {
            root.updateMatrixWorld(true);
            for (const h of ['R', 'L']) {
                const R = ropes[h]; if (!R) continue;
                const k = strikeK != null && strikeHand === h ? strikeK : atkMove && (move.hand ?? 'R') === h ? move.k : null;
                stepRope(R, dt, R.spec.crack && k != null ? Math.sin(Math.min(1, Math.max(0, (k - 0.3) / 0.3)) * Math.PI) : 0);
            }
        }
        if (bowRig) {
            /* (07) a twirl of the bow in the hand a moment after a shot */
            const since = t - fightT, tw = mainType === 'bow' && !busy && !sheath.R?.on && since > 0.7 && since < 1.6 ? (since - 0.7) / 0.9 : null;
            bowRig.g.rotation.y = tw == null ? 0 : Math.PI * 2 * tw * tw * (3 - 2 * tw);
            bowString(bowPull, bowNock); bowPull = 0; bowNock = false;
        }
        M.crystal.emissive.copy(calm).lerp(blaze, blazeK);
        M.crystal.emissiveIntensity = 1.8 + Math.sin(t * 3) * 0.6;

        if (crystal) crystal.rotation.y += dt * 1.5;
    }

    // The lower foot (or knee) on the ground: the body rides up and down on the legs, whatever the pose bends them to — a run
    // leaves the ground a little between two steps. Not in the air, the water, the saddle, on a ladder, nor in a blow (its own poses).
    function plantFeet(ease, on) {
        plantW += ((on ? 1 : 0) - plantW) * ease(14); if (plantW < 0.01) return;
        const hx = hips.rotation.x, fl = -(hipsY0 - 0.47); let low = 9;
        const Y = (y, z, a) => y * Math.cos(a) - z * Math.sin(a);
        for (const Lg of [legs.L, legs.R]) {
            const a = hx + Lg.thigh.rotation.x, b = a + Lg.shin.rotation.x, ky = Y(-0.02, 0, hx) + Y(-0.45, 0, a) * Math.cos(Lg.thigh.rotation.z);
            const f = b + (feet ? feet[Lg === legs.L ? 'L' : 'R'].rotation.x : 0), ay = ky + Y(-0.38, 0, b);
            low = Math.min(low, ky - 0.06, ay + Y(fl + 0.38, -0.06, f), ay + Y(fl + 0.38, 0.15, f));
        }
        const y = -(hips.position.y + low) + liftAt(stepU, jog, skirted ? 0 : run) * go;
        body.position.y += (y - body.position.y) * plantW;
    }

    // A staff walked with as a cane (the user, 2026-12-27: "make it touch ground comme une canne when he walks, not when he
    // runs"): its foot comes down with the left foot, stays where it is on the ground while he passes it, then is lifted and
    // swung ahead; the hand slides up the grip for it. Standing, it rests upright by him; at a run, or after a blow, it is carried.
    const _cf = new THREE.Vector3(), _ch = new THREE.Vector3(), _cq = new THREE.Quaternion(), _cq2 = new THREE.Quaternion(), _cU = new THREE.Quaternion(), _cF = new THREE.Quaternion(), _cM = new THREE.Quaternion(), CANE_POLE = new THREE.Vector3(-0.12, -0.8, -0.58).normalize(), UP = new THREE.Vector3(0, 1, 0);
    // (2026-12-29) a conversation (game/talkStage.js): talk.k 1 while this one speaks — the free hand opens and turns with the
    // words, the head marks them; listening: still, a small nod now and then. w eases the whole in and out.
    let talkW = 0, sayW = 0, talkT = 0, talkOn = false;
    const talkSeed = Math.random() * 40;   /* (two people never in step) */
    function talkPose(dt, ease, talk) {
        talkW += ((talk ? 1 : 0) - talkW) * ease(6); sayW += ((talk?.k ? 1 : 0) - sayW) * ease(5);
        if (talkW < 0.01) { if (talkOn) { talkOn = false; head.rotation.z = 0; } return; }
        talkOn = true; talkT += dt; const T = talkT + talkSeed, W = talkW, S = sayW * W;
        const beat = Math.sin(T * 2.6) * 0.6 + Math.sin(T * 4.3 + 1.1) * 0.4, slow = Math.sin(T * 0.9), nod = Math.max(0, Math.sin(T * 0.8)) ** 10 * Math.sin(T * 7);
        head.rotation.x += S * beat * 0.055 + (W - S) * nod * 0.09; head.rotation.y += S * slow * 0.09; head.rotation.z = S * Math.sin(T * 1.7) * 0.035 + (W - S) * slow * 0.03;   /* (set, not added: nothing else resets the head's tilt) */
        spine.rotation.y += S * slow * 0.05; spine.rotation.x += S * 0.03;
        const mix = (o, k, v, w) => { o[k] += (v - o[k]) * w; };
        const lift = 0.5 + 0.5 * Math.sin(T * 0.75);   /* (the hand comes up for a phrase, then rests) */
        const open = (Ar, sd, w) => { mix(Ar.upper.rotation, 'x', -0.42 - 0.16 * beat, w); mix(Ar.upper.rotation, 'z', sd * (0.2 + 0.06 * slow), w); mix(Ar.fore.rotation, 'x', -1.15 + 0.22 * beat, w); mix(Ar.fore.rotation, 'z', sd * -0.18 * beat, w); };
        if (!offType || offType === 'fists') open(arms.L, 1, S * (0.35 + 0.65 * lift));
        if (mainType === 'fists') open(arms.R, -1, S * (0.15 + 0.7 * (1 - lift)));
    }
    function canePose(ease, on) {
        if (!cane) { caneW = 0; return; }
        caneW += ((on ? 1 - jog : 0) - caneW) * ease(on ? 7 : 14);
        carryW += ((on ? jog : 0) - carryW) * ease(on ? 7 : 14);
        const W = caneW * caneW * (3 - 2 * caneW); cane.g.position.y = 0;
        const sx = arms.R.upper.position.x < 0 ? -1 : 1;
        if (carryW > 0.005) {   /* (running: carried low along his side, steady whatever the arm does, its tail out clear of the coat) */
            const U = arms.R.upper.rotation; U.z += sx * 0.2 * carryW; if (U.x > 0) U.x *= 1 - 0.6 * carryW;
            root.updateMatrixWorld(true); root.getWorldQuaternion(_cM); _ch.set(-sx * 0.3, 0.46, 0.9).normalize().applyQuaternion(_cM);
            arms.R.fore.getWorldQuaternion(_cq).invert(); _cq.multiply(_cq2.setFromUnitVectors(UP, _ch).multiply(_cM));
            mainMount.quaternion.slerp(_cq, carryW * 0.88); cane.g.position.y = -0.12 * carryW;
        }
        if (W < 0.005) return;
        root.updateMatrixWorld(true); caneH ??= Math.min(1.1, root.worldToLocal(arms.R.upper.getWorldPosition(_ch)).y / 1.45);   /* (his height: a child's hand is lower) */
        const u = ((stepU % 1) + 1) % 1, D = 0.5, half = strideLen(Math.max(0.3, lastSpeed), jog, 0) * D / 2, mid = half + 0.06;   /* (set down well ahead, lifted as he comes up to it: the user, 2026-12-27, "the arm holding the staff seem to move too much backward") */
        let z = mid + half * (1 - 2 * u / D), y = 0;   /* (on the ground: straight back under him, at the ground's speed) */
        if (u > D) { const k = (u - D) / (1 - D), e = k * k * (3 - 2 * k); z = mid - half + 2 * half * e; y = 0.11 * Math.sin(Math.PI * k); }
        const Z0 = 0.24 * caneH; z = Z0 + (z - Z0) * go; y *= go;
        _cf.set(sx * 0.4 * caneH, y, z); _ch.set(sx * 0.27 * caneH, 1.07 * caneH + y * 0.6 + body.position.y * 0.5, 0.33 * caneH + Math.max(-0.05, Math.min(0.09, (z - mid) * 0.2)) * go);   /* (the hand stays before him; the staff turns about it. The elbow hangs down and back, by his ribs: the user, 2026-12-28, "trop loin de son corps") */
        const sc = root.getWorldScale(_gp).y;
        root.localToWorld(_cf); root.localToWorld(_ch);
        _cU.copy(arms.R.upper.quaternion); _cF.copy(arms.R.fore.quaternion); _cM.copy(mainMount.quaternion);
        solveArm(arms.R, _ch, CANE_POLE);
        arms.R.upper.quaternion.slerp(_cU, 1 - W); arms.R.fore.quaternion.slerp(_cF, 1 - W); arms.R.upper.updateMatrixWorld(true);
        mainMount.getWorldPosition(_ch); const d = _ch.distanceTo(_cf) / sc;
        _ch.sub(_cf).normalize(); arms.R.fore.getWorldQuaternion(_cq).invert(); _cq.multiply(_cq2.setFromUnitVectors(UP, _ch).multiply(root.getWorldQuaternion(_cM.clone())));
        mainMount.quaternion.copy(_cM).slerp(_cq, W); cane.g.position.y += (-d - cane.foot - cane.g.position.y) * W;
    }

    // On a ladder: hand over hand, the other side's foot with it, two rungs (0.58 m) a step; the height drives it.
    function climbPose(W, y) {
        const mix = (o, k, v) => { o[k] += (v - o[k]) * W; };
        for (const [k, sd] of [['L', 1], ['R', -1]]) {
            const A = arms[k], Lg = legs[k], u = Math.sin(y / 1.16 * Math.PI * 2 + (k === 'L' ? 0 : Math.PI));   /* 1: this hand high, this leg straight */
            mix(A.upper.rotation, 'x', -2.0 - 0.5 * u); mix(A.upper.rotation, 'z', sd * 0.12); mix(A.upper.rotation, 'y', 0); mix(A.fore.rotation, 'x', -0.85 + 0.55 * u);
            mix(Lg.thigh.rotation, 'x', -0.75 + 0.55 * u); mix(Lg.thigh.rotation, 'z', sd * 0.1); mix(Lg.shin.rotation, 'x', 1.05 - 0.7 * u);
        }
        mix(hips.rotation, 'x', 0); mix(spine.rotation, 'x', 0.08); mix(spine.rotation, 'y', 0); mix(head.rotation, 'x', -0.3);
    }
    // Swimming, falling and landing (2026-12-06, the user: "do the swim and fall animations"): laid over the pose above.
    //   swim { moving, dive }: at rest, treading water — upright, the arms sculling out to the sides, the legs pedalling
    //     slowly; moving, a breaststroke — the body pitched forward along the surface (the head kept up), the arms
    //     reaching ahead, sweeping out and back to the chest, the legs drawn up and kicking; diving, flatter, the head down.
    //   fallV (m/s, < 0 falling): past a short drop, arms thrown up and out, legs pedalling, the body arched — flailing.
    //   landing { k 0..1, heavy, roll }: a soft crouch; from high up a heavy landing, one hand to the ground.
    const lerpKeys = (keys, u) => { for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) { const [u0, a] = keys[i - 1], [u1, b] = keys[i], f = (u - u0) / (u1 - u0 || 1), e = f * f * (3 - 2 * f); return a.map((v, j) => v + (b[j] - v) * e); } return keys.at(-1)[1]; };
    //                 u     arm x  arm out  elbow   thigh x  shin   thigh out
    const STROKE = [[0, [-2.95, 0.15, -0.05, 0.05, 0.08, 0.0]], [0.28, [-2.95, 0.2, -0.05, 0.05, 0.08, 0.0]], [0.55, [-1.7, 1.05, -0.55, -0.1, 0.25, 0.05]],
        [0.72, [-1.05, 0.45, -2.0, -0.85, 1.95, 0.42]], [0.86, [-2.2, 0.2, -1.0, -0.6, 1.4, 0.38]], [1, [-2.95, 0.15, -0.05, 0.05, 0.08, 0.0]]];
    function bodyMotion(dt, ease, { swim, fallV, landing, castK, strikeK, move, rollK, seated }) {
        const busy = castK != null || strikeK != null || !!move || rollK != null || seated;
        swimW += ((swim ? 1 : 0) - swimW) * ease(5);
        swimMove += ((swim?.moving ? 1 : 0) - swimMove) * ease(3);
        diveW += ((swim?.dive ? 1 : 0) - diveW) * ease(3);
        fallW += ((fallV < -4.5 && !swim ? Math.min(1, (-fallV - 4.5) / 4) : 0) - fallW) * ease(8);
        const mix = (o, k, v, w) => { o[k] += (v - o[k]) * w; };
        if (swimW > 0.01) {
            const W = swimW, mv = swimMove;
            stroke += dt * (0.55 + 0.35 * mv);
            const u = stroke % 1, [ax, aout, el, tx, sh, tout] = lerpKeys(STROKE, u);
            // treading water: slow sculling and pedalling
            const tw = Math.sin(t * 3.2), tw2 = Math.cos(t * 3.2);
            const pitch = mv * (0.95 + 0.45 * diveW) + 0.08 * (1 - mv);
            hips.rotation.x += (pitch - hips.rotation.x) * W;
            body.position.y += (0.32 * mv * (1 - diveW)) * W;   // (pitched forward the head would sink: the body rides up so it stays above the water)
            for (const [k, sd] of [['L', 1], ['R', -1]]) {
                const A = arms[k], Lg = legs[k], ph = k === 'L' ? 1 : -1;
                if (!busy || k === 'L') {
                    mix(A.upper.rotation, 'x', ax * mv + (-0.45 + tw * 0.12 * ph) * (1 - mv), W);
                    mix(A.upper.rotation, 'z', sd * (aout * mv + (1.05 + tw2 * 0.18) * (1 - mv)), W);
                    mix(A.fore.rotation, 'x', el * mv + (-0.55 + tw * 0.3) * (1 - mv), W);
                }
                mix(Lg.thigh.rotation, 'x', tx * mv + (-0.45 + Math.sin(t * 2.6 + (ph > 0 ? 0 : Math.PI)) * 0.4) * (1 - mv), W);
                mix(Lg.shin.rotation, 'x', sh * mv + (0.95 + Math.cos(t * 2.6 + (ph > 0 ? 0 : Math.PI)) * 0.45) * (1 - mv), W);
                mix(Lg.thigh.rotation, 'z', sd * tout * mv, W);
            }
            mix(spine.rotation, 'x', 0.05 * (1 - mv) - 0.12 * mv, W);
            spine.rotation.y *= 1 - W;
            mix(head.rotation, 'x', -pitch * (0.85 - 0.5 * diveW) - (1 - mv) * 0.05, W);   // the head up, looking ahead (under water: down along the dive)
        }
        if (fallW > 0.01 && !busy) {
            const W = fallW, f = Math.sin(t * 9), f2 = Math.cos(t * 7);
            for (const [k, sd] of [['L', 1], ['R', -1]]) {
                const A = arms[k], Lg = legs[k], ph = k === 'L' ? 1 : -1;
                mix(A.upper.rotation, 'x', -2.1 + f * 0.45 * ph, W);
                mix(A.upper.rotation, 'z', sd * (0.95 + f2 * 0.2), W);
                mix(A.fore.rotation, 'x', -0.45 + f2 * 0.25 * ph, W);
                mix(Lg.thigh.rotation, 'x', -0.35 + Math.sin(t * 7 + (ph > 0 ? 0 : Math.PI)) * 0.55, W);
                mix(Lg.shin.rotation, 'x', 0.75 + Math.cos(t * 7 + (ph > 0 ? 0 : Math.PI)) * 0.4, W);
            }
            mix(spine.rotation, 'x', -0.18, W);
            mix(head.rotation, 'x', 0.35, W);   // looking down at the ground coming up
        }
        if (landing && !busy) {
            const k = Math.min(1, landing.k), w = (k < 0.18 ? k / 0.18 : 1 - (k - 0.18) / 0.82) * (landing.heavy ? 1 : 0.6), e = w * w * (3 - 2 * w);
            body.position.y -= (landing.heavy ? 0.42 : 0.24) * e;
            for (const Lg of [legs.L, legs.R]) { Lg.thigh.rotation.x += (-1.15 * e) - Lg.thigh.rotation.x * e; Lg.shin.rotation.x += (2.0 * e) - Lg.shin.rotation.x * e; }
            spine.rotation.x += (landing.heavy ? 0.6 : 0.35) * e;
            head.rotation.x -= 0.3 * e;
            if (landing.heavy) { arms.R.upper.rotation.x += (-0.75 - arms.R.upper.rotation.x) * e; arms.R.fore.rotation.x += (-0.1 - arms.R.fore.rotation.x) * e; arms.R.upper.rotation.z += (-0.25 - arms.R.upper.rotation.z) * e; }   // a hand to the ground
            arms.L.upper.rotation.z += (0.7 - arms.L.upper.rotation.z) * e * 0.6;   // the other out for balance
        }
    }

    return {
        root, update, setWeapons, setSheathed, setScabbard, get scabbard() { return scabbardAt; },
        rig: { hips, spine, head, arms, legs },   // (the joints: the Sculptor poses them)
        mounts: { R: mainMount, L: offMount }, get grip() { return v2?.grip ?? null; }, fistAt, fore: { R: arms.R.fore, L: arms.L.fore },   /* (the hands' grips: the Sculptor shows and moves them, 2026-12-13) */
        get mainType() { return mainType; },
        bladeWorld: (hand, base, tipV) => { const m = hand === 'L' ? offMount : mainMount, tp = hand === 'L' ? offTip : tip; if (!tp) return false; m.getWorldPosition(base); tp.getWorldPosition(tipV); return true; },
        crystalWorld: (v, hand = 'R') => (hand === 'L' ? (offTip ?? arms.L.fore) : (tip ?? arms.R.fore)).getWorldPosition(v),
    };
}
