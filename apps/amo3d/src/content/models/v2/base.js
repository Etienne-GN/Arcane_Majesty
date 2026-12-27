// The base bodies (2026-11-22, option 1: "as close as possible" to docs/3d/characters/base_mesh_reference.jpg) — a male
// and a female low-poly human, one continuous skinned mesh on the classic rig. Every ring of the body has an anatomical
// outline (skin.js profile): the chest and pectorals, shoulder blades and the spine's groove, a tapering waist, glutes,
// the deltoid cap, biceps and forearm, the thigh, the kneecap, the calf, ankles, bare feet, hands with a thumb; the head
// is sculpted the same way — chin, jaw angle, cheekbones, eye sockets, brow ridge, forehead and crown — with a nose and
// ears. Underwear (dark shorts; a top for the female) is coloured into the mesh. Hair is part of it too.
// buildBase(ctx, { sex }) → { mesh, update }.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createSkin, blend, profile, ringPts, pointKey, applyPaint, stackPaint, applyFacing, stackFacing } from './skin.js';
import { buildLayered } from './creatures.js';
import { RACES } from '../look.js';
import { ARM_OUT } from './bodyTypes.js';
// The shape layers (docs/3d/characters/LAYERS_PLAN.md): models/v2/layers/<layer>.json — { structural key: [dx, dy, dz] },
// offsets in the frame of the bone each point follows, so they land right on every body's proportions. Stacked
// common → sex (male | female) → age (boy | girl | old_man | old_woman) → the character's own override (look.sculpt.points); look.sculpt.swap replaces a layer (the Sculptor's alternates).
const LAYER_FILES = import.meta.glob('./layers/*.json', { eager: true, import: 'default' });
export const LAYERS = Object.fromEntries(Object.entries(LAYER_FILES).map(([f, d]) => [f.replace(/^.*\/|\.json$/g, ''), d]));
globalThis.__wsOverlay?.('layers', LAYERS);   /* (the Workshop app: the phone's own layers over the build's — src/workshop/store.js) */
// (2026-11-27, the user: "make the Sculptor reload less often — live"): a layer saved in the Sculptor is put here at once,
// and the bodies built after take it — no page reload (the dev server leaves the layer files out of its reloads)
export const layerListeners = new Set();
// (2026-12-10) parallel rays cast fast: a mesh's triangles (non-indexed positions) bucketed once per direction in a grid across
// it, each ray testing only the cells its path crosses — ~40× fewer tests than THREE.Raycaster (the face's features, the
// garments' decor)
function makeCaster(arr) {
    const nT = arr.length / 9, caches = [];   /* (2026-12-16: one grid per direction kept — the decor casts front and back in turn, and rebuilt the grid at every turn) */
    const build = d => {
        const u = Math.abs(d.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0); u.addScaledVector(d, -u.dot(d)).normalize(); const w = new THREE.Vector3().crossVectors(d, u);
        const pu = new Float32Array(nT * 3), pw = new Float32Array(nT * 3); let u0 = Infinity, u1 = -Infinity, w0 = Infinity, w1 = -Infinity;
        for (let i = 0; i < nT * 3; i++) { const x = arr[i * 3], y = arr[i * 3 + 1], z = arr[i * 3 + 2]; pu[i] = x * u.x + y * u.y + z * u.z; pw[i] = x * w.x + y * w.y + z * w.z; u0 = Math.min(u0, pu[i]); u1 = Math.max(u1, pu[i]); w0 = Math.min(w0, pw[i]); w1 = Math.max(w1, pw[i]); }
        const N = 48, su = N / Math.max(1e-6, u1 - u0), sw = N / Math.max(1e-6, w1 - w0), cells = Array.from({ length: N * N }, () => []), cl = (v2) => Math.max(0, Math.min(N - 1, Math.floor(v2)));
        for (let t = 0; t < nT; t++) { const a0 = t * 3; const iu0 = cl((Math.min(pu[a0], pu[a0 + 1], pu[a0 + 2]) - u0) * su - 0.01), iu1 = cl((Math.max(pu[a0], pu[a0 + 1], pu[a0 + 2]) - u0) * su + 0.01), iw0 = cl((Math.min(pw[a0], pw[a0 + 1], pw[a0 + 2]) - w0) * sw - 0.01), iw1 = cl((Math.max(pw[a0], pw[a0 + 1], pw[a0 + 2]) - w0) * sw + 0.01); for (let j = iw0; j <= iw1; j++) for (let i = iu0; i <= iu1; i++) cells[j * N + i].push(t); }
        let c0 = Infinity, c1 = -Infinity; for (let i = 0; i < nT * 3; i++) { const dc = arr[i * 3] * d.x + arr[i * 3 + 1] * d.y + arr[i * 3 + 2] * d.z; c0 = Math.min(c0, dc); c1 = Math.max(c1, dc); }
        return { d: d.clone(), u, w, u0, w0, su, sw, N, cells, L: c1 - c0, dc: c0, seen: new Uint32Array(nT), stamp: 0 };
    };
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), ray = new THREE.Ray(), hp = new THREE.Vector3();
    return (o, d) => {
        let cache = caches.find(c => c.d.dot(d) > 0.95); if (!cache) { cache = build(d); caches.push(cache); if (caches.length > 4) caches.shift(); }
        // (the rays are near-parallel, not exactly: the cells the ray's path crosses over the head's depth, not just its own)
        const g = cache, L = g.L + Math.abs(o.dot(g.d) - g.dc), e = new THREE.Vector3().copy(o).addScaledVector(d, L);
        const ou0 = o.dot(g.u), ow0 = o.dot(g.w), ou1 = e.dot(g.u), ow1 = e.dot(g.w);
        const i0 = Math.max(0, Math.floor((Math.min(ou0, ou1) - g.u0) * g.su)), i1 = Math.min(g.N - 1, Math.floor((Math.max(ou0, ou1) - g.u0) * g.su)), j0 = Math.max(0, Math.floor((Math.min(ow0, ow1) - g.w0) * g.sw)), j1 = Math.min(g.N - 1, Math.floor((Math.max(ow0, ow1) - g.w0) * g.sw));
        if (i0 > i1 || j0 > j1) return null;
        ray.set(o, d); let best = Infinity, point = null; g.stamp++;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const t of g.cells[j * g.N + i]) { if (g.seen[t] === g.stamp) continue; g.seen[t] = g.stamp; const k = t * 9; A.fromArray(arr, k); B.fromArray(arr, k + 3); C.fromArray(arr, k + 6); if (ray.intersectTriangle(A, B, C, false, hp)) { const dd = hp.distanceTo(o); if (dd < best) { best = dd; point = hp.clone(); } } }
        return point ? { point } : null;
    };
}

export function applyLayer(name, data) { LAYERS[name] = data; EDIT_CACHE.clear(); for (const f of layerListeners) f(name); }

const sym = (th, amp, wd) => [{ th, amp, wd }, { th: -th, amp, wd }];

// outfit (optional): { torso(y, θ, base), arm(part, y), leg(part, y, base), armLoose(part, y), legLoose(part, y), armTube(part, y), legTube(part, y), foot, extra(helpers) } — colours painted onto the body's
// own surface, and extra pieces (coat tails, a collar…) added before the mesh is built. Used by the dressed cast (eldrin.js).
// The layers a body takes: its sex, its age (from the look's body preset), and the character's override
const shapeOf = ctx => { const s2 = ctx.look?.body?.shape; return typeof s2 === 'string' && /^[a-z][a-z0-9_]{1,39}$/.test(s2) ? s2 : null; };   // (a body clone — a fat man, a skinny man… — its own layer on top: 2026-12-02)
// The three layers (2026-12-09, the user): the BASE (male_base / female_base — the one body of each sex, with its versions
// in the Sculptor), then the BODY TYPE (male_fat, male_kid, female_elder… — only its differences from the base, so the base's
// changes still reach it, "like a branch rebased on main"), then the CHARACTER (a person's own: face traits, scars, tattoos,
// eye colour, hair, clothes — look.sculpt). A child or an elder takes the kid / elder body type unless the look names one.
// (Nychtoros alone keeps the old body he was made on: ctx.maleV2 — v2's common + male layers.)
export const isV3 = (ctx, sex) => !(sex === 'female' ? ctx.femaleV2 : ctx.maleV2);
const presetShape = (ctx, sex) => { const p = ctx.look?.body?.preset ?? '', s = sex === 'female' ? 'female' : 'male'; return /child/.test(p) ? `${s}_kid` : /elder/.test(p) ? `${s}_elder` : null; };
export const baseLayer = sex => (sex === 'female' ? 'female_base' : 'male_base');
export function layerNames(ctx, sex) {   // the stack by name: [the base, the body type if any] (the character's own comes after: look.sculpt.points)
    if (isV3(ctx, sex)) return [baseLayer(sex), shapeOf(ctx) ?? presetShape(ctx, sex)].filter(Boolean);
    return ['common', sex === 'female' ? 'female' : 'male'];
}
const okLayer = L => L && typeof L === 'object' && !Array.isArray(L) ? Object.fromEntries(Object.entries(L).filter(([, v]) => Array.isArray(v) && v.length === 3 && v.every(n => Number.isFinite(n) && Math.abs(n) < 0.5))) : null;
export function layerStack(ctx, sex) {   // (a look's sculpt part — from a cast file, or a look off the network — is checked: sane numbers only)
    const sc = ctx.look?.sculpt, swap = sc?.swap ?? {};
    return [...layerNames(ctx, sex).map(n => (Object.hasOwn(swap, n) ? okLayer(swap[n]) : null) ?? LAYERS[n]), okLayer(sc?.points)].filter(Boolean);
}
// buildBase: three quick passes — the plain body mapped (dry), the dressed body mapped (dry, when there is an outfit), then
// the real build with the layers turned into positions for this body. A layer moves a point only where the body's surface
// is the plain body's: where an outfit reshapes it (Eldrin's sleeves as tubes), the cloth keeps its own shape.
// the added and removed points of a body's layers, in stack order (each layer's "@topo": [['add' | 'remove', tA, tB]…])
const TOPO_OK = op => Array.isArray(op) && (op.length === 3 || op.length === 4) && (op[0] === 'add' || op[0] === 'remove' || op[0] === 'flip') && typeof op[1] === 'string' && typeof op[2] === 'string';
export function stackTopo(ctx, sex) {
    const sc = ctx.look?.sculpt, swap = sc?.swap ?? {};
    const Ls = [...layerNames(ctx, sex).map(n => (Object.hasOwn(swap, n) && swap[n] && typeof swap[n] === 'object' ? swap[n] : LAYERS[n])), sc?.points];
    return Ls.flatMap(L => (Array.isArray(L?.['@topo']) ? L['@topo'].filter(TOPO_OK) : [])).slice(0, 2000);
}
const EDIT_CACHE = new Map();
// the painted faces of a body's layer stack (as stackTopo: the raw layers, an alternate swapped in, the character's own last)
function facingOf(ctx, sex) { const sc = ctx.look?.sculpt, swap = sc?.swap ?? {}; return stackFacing([...layerNames(ctx, sex).map(n => (Object.hasOwn(swap, n) && swap[n] && typeof swap[n] === 'object' ? swap[n] : LAYERS[n])), sc?.points]); }   /* (turned faces: the layers' "@facing") */
function paintOf(ctx, sex) { const sc = ctx.look?.sculpt, swap = sc?.swap ?? {}; return stackPaint([...layerNames(ctx, sex).map(n => (Object.hasOwn(swap, n) && swap[n] && typeof swap[n] === 'object' ? swap[n] : LAYERS[n])), sc?.points]); }
// the face's features (2026-12-07, the user: "move and resize eyes, eyebrows and mouth" in the Sculptor): each layer's
// "@face" — offsets head-local in metres (eyeX/eyeY, browX/browY, mouthY: added up the stack) and sizes (eyeS, browS,
// mouthW, mouthH: multiplied); the stack as paintOf's, the character's own last
const FACE_OFF = ['eyeX', 'eyeY', 'browX', 'browY', 'mouthY'], FACE_K = ['eyeS', 'browS', 'mouthW', 'mouthH'];
export function stackFace(layers) {
    const f = { eyeX: 0, eyeY: 0, browX: 0, browY: 0, mouthY: 0, eyeS: 1, browS: 1, mouthW: 1, mouthH: 1 };
    for (const L of layers) { const F = L?.['@face']; if (!F || typeof F !== 'object') continue;
        for (const k of FACE_OFF) if (Number.isFinite(F[k]) && Math.abs(F[k]) < 0.04) f[k] += F[k];
        for (const k of FACE_K) if (Number.isFinite(F[k]) && F[k] > 0.3 && F[k] < 3) f[k] *= F[k];
        if (typeof F.noMouth === 'boolean') f.noMouth = F.noMouth; }   /* (2026-12-13, the user: the drawn mouth removed, saved — the last layer that says wins) */
    return f;
}
// the hands' grips (2026-12-13, the user: "move those grip dots"): each layer's "@fist" — { R: [x, y, z], L: [x, y, z] },
// metres in the forearm's frame, added up the stack: where a weapon's handle sits, from the fist's
// middle (character.js v2Fists; the older "@grip", from a point at the wrist, is no longer read)
export function stackGrip(layers) {
    const g = { R: [0, 0, 0], L: [0, 0, 0] };
    for (const L of layers) { const G = L?.['@fist']; if (!G || typeof G !== 'object') continue;
        for (const h of ['R', 'L']) if (Array.isArray(G[h]) && G[h].length === 3 && G[h].every(n => Number.isFinite(n) && Math.abs(n) < 0.25)) G[h].forEach((n, i) => { g[h][i] += n; }); }
    return g;
}
function gripOf(ctx, sex) { const sc = ctx.look?.sculpt, swap = sc?.swap ?? {}; return stackGrip([...layerNames(ctx, sex).map(n => (Object.hasOwn(swap, n) && swap[n] && typeof swap[n] === 'object' ? swap[n] : LAYERS[n])), sc?.points]); }
function faceOf(ctx, sex) { const sc = ctx.look?.sculpt, swap = sc?.swap ?? {}; return stackFace([...layerNames(ctx, sex).map(n => (Object.hasOwn(swap, n) && swap[n] && typeof swap[n] === 'object' ? swap[n] : LAYERS[n])), sc?.points]); }
// ---- v3's shape (models/v3/body.js, 2026-11-27) ----
const SHOULDER_DROP = 0.035;
// The face (2026-11-27, the user, the sheet laid over the head: "our face is too big, but the outline of the head is fine"):
// the head's outline kept, the face reworked inside it — the brows (−3.5 cm), the eyes (−2 cm), the nose (−1 cm) lowered to
// the sheet's, the chin and crown kept; the front of the face narrowed toward the bottom (the jaw tapering to a narrower
// chin, the cheeks a little in), the back of the head untouched. Head-local, before the head's scale (y up from the neck,
// z forward): a point's height mapped by FACE_Y, its width by FACE_W, the more it faces forward.
const tab = (T, v) => { if (v <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (v <= T[i][0]) { const [a, A] = T[i - 1], [b, B] = T[i]; return A + (B - A) * (v - a) / (b - a); } return T.at(-1)[1]; };
const FACE_Y = [[0.058, 0.058], [0.098, 0.094], [0.118, 0.107], [0.155, 0.14], [0.182, 0.165], [0.205, 0.178], [0.318, 0.318]];
const FACE_W = [[0.058, 0.7], [0.098, 0.78], [0.118, 0.8], [0.155, 0.8], [0.182, 0.8], [0.205, 0.84], [0.25, 0.93], [0.3, 1]];   // (and narrower at the eyes: 'the face widens too much at the eyes')
function faceWarp(x, y, z) { const front = Math.max(0, Math.min(1, (z + 0.03) / 0.05)); return [x * (1 + (tab(FACE_W, y) - 1) * front), tab(FACE_Y, y)]; }
const runSteps = it => { let r; while (!(r = it.next()).done); return r.value; };
export function buildBase(ctx, opts = {}) { return runSteps(buildBaseSteps(ctx, opts)); }
// The same in steps (2026-12-10, perf: a villager's body was ~13 ms in one frame): the faces made, then built, then the
// garments — engine/region.js runs a town's people a step a frame (character.js createCharacterSteps)
export function* buildBaseSteps(ctx, opts = {}) {
    const { root, head } = ctx;
    if (!ctx._v2Head) { ctx._v2Head = true; head.position.z += 0.024; head.position.y += 0.005; }   // (2026-11-23: lowered 2.5 cm — it sat too high on the neck; carried a little forward of the shoulders, the neck leaning to it, as the reference)
    opts = { ...opts, v3: isV3(ctx, opts.sex) };
    // v3 (2026-11-27, overlaid on the sheet): the head a third taller with its top kept, so the joint lower; the shoulders narrower and lower
    if (opts.v3 && !ctx._v3Rig) { ctx._v3Rig = true; head.position.y -= 0.085; for (const [sd, sx] of [['L', 1], ['R', -1]]) { ctx.arms[sd].upper.position.x = sx * 0.2; ctx.arms[sd].upper.position.y -= SHOULDER_DROP; } }
    const topo = stackTopo(ctx, opts.sex);
    // (2026-11-26, the NPCs on v2: the layers turned into positions depend on the body's shape only — its sex, proportions,
    // head and feet — not on painted clothes: cached, so a town of NPCs builds each body once. Not for a look with its own
    // sculpt part, nor an outfit that reshapes the cloth.)
    const O = opts.outfit, reshapes = !!(O && (O.armTube || O.legTube || O.armLoose || O.legLoose));
    const P = ctx.preset ?? {}, B = ctx.look?.body ?? {};
    const ckey = !ctx.look?.sculpt && !reshapes ? [opts.sex, opts.v3 ? 'v3' : 'v2', ctx.look?.body?.preset, B.height, B.width, P.height, P.width, opts.headK ?? 1, opts.footK ?? 1, ctx.look?.hair?.style === 'bald' || opts.bald ? 1 : 0, ctx.look?.hair?.style ?? 'short', shapeOf(ctx) ?? '', RACES[ctx.look?.body?.race]?.ears ?? ''].join('|') : null;
    if (ckey && EDIT_CACHE.has(ckey)) { const out = yield* genBaseSteps(ctx, opts, { edits: EDIT_CACHE.get(ckey), topo }); if (out?.mesh) { yield 'shells'; out.mesh.userData.layers = layerNames(ctx, opts.sex); out.shells = garmentShells(ctx, opts, out.mesh); if (out.pieces?.length && !keepGarments) { mergeShells(out.mesh, out.pieces); out.pieces = []; } applyPaint(out.mesh, paintOf(ctx, opts.sex)); applyFacing(out.mesh, facingOf(ctx, opts.sex)); } return out; }
    const plain = genBase(ctx, { ...opts, outfit: null }, { dry: true, topo });
    yield 'dry';
    const dressed = opts.outfit && reshapes ? genBase(ctx, opts, { dry: true, topo }) : plain;
    const stack = layerStack(ctx, opts.sex), edits = {};
    if (stack.length) {
        root.updateMatrixWorld(true);
        const inv = root.matrixWorld.clone().invert(), M = plain.bones.map(b => new THREE.Matrix3().setFromMatrix4(inv.clone().multiply(b.matrixWorld)));
        const p0 = new Map(); for (const r of plain.points.values()) p0.set(r.t, r.p);
        const d = new THREE.Vector3();
        for (const [k, r] of dressed.points) {
            let x = 0, y = 0, z = 0, any = false;
            for (const L of stack) { const v = L[r.t]; if (v) { x += v[0]; y += v[1]; z += v[2]; any = true; } }
            if (!any) continue;
            const base = p0.get(r.t); if (!base || base.distanceToSquared(r.p) > 1e-10) continue;   // (reshaped by the outfit)
            d.set(x, y, z).applyMatrix3(M[r.bone]); edits[k] = [r.p.x + d.x, r.p.y + d.y, r.p.z + d.z];
        }
    }
    if (ckey) { if (EDIT_CACHE.size > 64) EDIT_CACHE.clear(); EDIT_CACHE.set(ckey, edits); }
    yield 'edits';
    const out = yield* genBaseSteps(ctx, opts, { edits, topo });
    if (out?.mesh) { yield 'shells'; out.mesh.userData.layers = layerNames(ctx, opts.sex); }
    if (out?.mesh) out.shells = garmentShells(ctx, opts, out.mesh);   // (the clothes lifted off as pieces of their own, the body plain under them)
    if (out?.mesh && out.pieces?.length && !keepGarments) { mergeShells(out.mesh, out.pieces); out.pieces = []; }   // (the hair and beard pieces too: one mesh in the game)
    if (out?.mesh) applyPaint(out.mesh, paintOf(ctx, opts.sex)); applyFacing(out.mesh, facingOf(ctx, opts.sex));   // (painted faces: the layers' "@paint", the character's own last)   // (the Sculptor's layer picker: which layers this body stacks)
    return out;
}

// The garments as pieces of their own (2026-12-02, the user: "edit all the clothes and garments individually in the
// Sculptor"): each garment the outfit tagged (wardrobe.js: the shirt or coat, the trousers, the boots, the sleeves) becomes a
// thin skinned shell over the body — the body's own faces under it, lifted a few millimetres along the body's smooth normals,
// on the same joints with the same weights, keyed by the body's points (so it follows every body shape and clone) — shaped by
// its own layer garment_<slot>_<id> (moves, added and removed points, paint: buildLayered). The body under it is drawn plain
// (its skin or underwear), so a garment shortened in the Sculptor shows skin, not paint.
const CLOTH_OFF = 0.006;
// (2026-12-02, the user: "only playable characters change clothes — merge them with the body to minimise draw calls"): in the
// game every character's garments are merged into its body mesh as it is built (one mesh, one draw call: they share its
// skeleton); a change of clothes rebuilds the character, so it merges again. The Sculptor keeps them apart to edit them.
let keepGarments = false;
export function setKeepGarments(v) { keepGarments = !!v; }
export const garmentsKept = () => keepGarments;
export function mergeShells(mesh, shells) {
    const g = mesh.geometry, list = shells.filter(s => s.geometry.attributes.position?.count);
    for (const n of ['clothSlot', 'clothUnder']) g.deleteAttribute(n);   // (read: no longer needed)
    if (!list.length) return;
    const n0 = g.attributes.position.count, add = list.reduce((a, s) => a + s.geometry.attributes.position.count, 0);
    const bodyBones = mesh.skeleton.bones;
    for (const name of ['position', 'normal', 'color', 'skinIndex', 'skinWeight']) {
        const A = g.attributes[name]; if (!A) continue;
        const out = new A.array.constructor((n0 + add) * A.itemSize); out.set(A.array);
        let at = n0 * A.itemSize;
        for (const s of list) {
            const B = s.geometry.attributes[name];
            if (B && name === 'skinIndex' && s.skeleton?.bones !== bodyBones) { const map = s.skeleton.bones.map(bn => Math.max(0, bodyBones.indexOf(bn))); for (let i = 0; i < B.array.length; i++) out[at + i] = map[B.array[i]] ?? 0; }   // (a piece on some of the body's joints — hair on the head and spine: its joints renumbered as the body's)
            else if (B) out.set(B.array, at);
            at += s.geometry.attributes.position.count * A.itemSize;
        }
        g.setAttribute(name, new THREE.BufferAttribute(out, A.itemSize, A.normalized));
    }
    const last = g.groups.at(-1);   // (the shells are drawn double-sided: into the body's double-sided group, the last one)
    if (last && last.materialIndex === 1 && last.start + last.count === n0) last.count += add; else g.addGroup(n0, add, 1);
    g.computeBoundingSphere();
    for (const s of list) { s.removeFromParent(); s.geometry.dispose(); }
    for (const s of shells) s.removeFromParent();
}
// (2026-12-10, perf: in the game a garment whose layer holds nothing is the body's own faces lifted 6 mm, merged back in
// — a third of a villager's build and its clothed faces drawn twice, for nothing seen: its colour stays on the body)
const garmentLayer = g => `garment_${g.slot}_${g.id}${g.part ? `_${g.part}` : ''}`;
const shaped = g => { const L = LAYERS[garmentLayer(g)]; return !!g.thick || (!!L && Object.keys(L).length > 0); };   // (a garment with thickness — armour, padding — always stands off the body)
function garmentShells(ctx, opts, mesh) {
    let G = opts.outfit?.garments; const geo = mesh.geometry, cs = geo.attributes.clothSlot;
    if (G && !keepGarments) G = Object.fromEntries(Object.entries(G).filter(([, g]) => shaped(g)));
    if (!G || !cs || !Object.keys(G).length) { if (!keepGarments && cs) { geo.deleteAttribute('clothSlot'); geo.deleteAttribute('clothUnder'); } return []; }
    const pos = geo.attributes.position, col = geo.attributes.color, cu = geo.attributes.clothUnder, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    const keys = mesh.userData.editKeys, pm = mesh.userData.points, bones = mesh.skeleton.bones, root = ctx.root;
    const nrm = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let v = 0; v + 2 < pos.count; v += 3) {   // the body's smooth normal at each point (its faces' normals, by area)
        a.fromBufferAttribute(pos, v); b.fromBufferAttribute(pos, v + 1).sub(a); c.fromBufferAttribute(pos, v + 2).sub(a); const n = b.cross(c);
        for (let j = 0; j < 3; j++) { const k = keys[v + j]; if (!nrm.has(k)) nrm.set(k, new THREE.Vector3()); nrm.get(k).add(n); }
    }
    const shells = [], hide = [];
    for (const [sn, g] of Object.entries(G)) {
        const s = +sn, faces = [];
        for (let v = 0; v + 2 < pos.count; v += 3) if (cs.getX(v) === s) faces.push(v);
        if (!faces.length) continue;
        const layer = garmentLayer(g), off = g.thick ?? CLOTH_OFF;
        const corner = i => { const k = keys[i], n = (nrm.get(k) ?? new THREE.Vector3(0, 1, 0)).clone().normalize(), w = []; for (let q = 0; q < 4; q++) { const wt = sw.getComponent(i, q); if (wt > 0) w.push([bones[si.getComponent(i, q)], wt]); } return { p: new THREE.Vector3().fromBufferAttribute(pos, i).addScaledVector(n, off), w, t: pm.get(k)?.t ?? `cloth.v${i}`, n, i }; };
        const list = faces.map(v => [corner(v), corner(v + 1), corner(v + 2), new THREE.Color(col.getX(v), col.getY(v), col.getZ(v))]);
        /* (0.66 Raiment, 2026-12-16) a garment with thickness (g.thick, m — plate, mail, padding, a boot's leather) closes its
           open edges down to the body: a rim all round, so a plate reads as a plate, not a painted skin */
        if (g.smooth) {   // plate (g.smooth: passes): the muscles smoothed away — each point toward its neighbours, never closer to the body than most of its thickness
            const at = new Map(), nb = new Map();
            for (const f of list) for (let e = 0; e < 3; e++) { const k = keys[f[e].i]; if (!at.has(k)) at.set(k, []); at.get(k).push(f[e]); if (!nb.has(k)) nb.set(k, new Set()); nb.get(k).add(keys[f[(e + 1) % 3].i]).add(keys[f[(e + 2) % 3].i]); }
            const P = new Map([...at].map(([k, cs]) => [k, cs[0].p.clone()])), b = new THREE.Vector3(), avg = new THREE.Vector3();
            for (let it = 0; it < g.smooth; it++) {
                const next = new Map();
                for (const [k, p] of P) { avg.set(0, 0, 0); let n = 0; for (const q of nb.get(k)) { avg.add(P.get(q)); n++; } next.set(k, n ? p.clone().lerp(avg.divideScalar(n), 0.5) : p); }
                for (const [k, p] of next) { const C = at.get(k)[0]; b.fromBufferAttribute(pos, C.i); const d = p.clone().sub(b).dot(C.n); if (d < off * 0.7) p.addScaledVector(C.n, off * 0.7 - d); P.set(k, p); }
            }
            for (const [k, cs] of at) for (const C of cs) C.p.copy(P.get(k));
        }
        if (g.thick) {
            const seen = new Map();   // (an edge by its two points: an edge only one face has is the garment's border)
            for (const f of list) for (let e = 0; e < 3; e++) { const A = f[e], B = f[(e + 1) % 3], ka = keys[A.i], kb = keys[B.i], id = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`; seen.set(id, seen.has(id) ? null : [A, B, f[3]]); }
            const inner = C => ({ p: C.p.clone().addScaledVector(C.n, 0.0015 - off), w: C.w, t: `${C.t}~in` });
            const border = new Set(), edge = g.edge ? new THREE.Color(g.edge) : null;
            for (const e of seen.values()) if (e) { const [A, B, c0] = e, Ai = inner(A), Bi = inner(B), rc = edge ?? c0.clone().multiplyScalar(g.rimK ?? 0.62); list.push([A, Bi, B, rc], [A, Ai, Bi, rc]); border.add(keys[A.i]).add(keys[B.i]); }
            if (edge) for (const f of list) if (f[0].i != null && border.has(keys[f[0].i]) + border.has(keys[f[1].i]) + border.has(keys[f[2].i]) >= 2) f[3] = edge;   // (a plate's edge in its trim: the faces lying along it)
        }
        if (g.thick && !keepGarments) {   // (2026-12-27: the body wholly under a plate or a padded coat is folded away — it showed through as dark holes wherever the plate runs flat over a muscle)
            const n = new Map(); for (const v of faces) for (let e = 0; e < 3; e++) { const ka = keys[v + e], kb = keys[v + (e + 1) % 3], id = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`; n.set(id, n.has(id) ? null : [ka, kb]); }
            const rim = new Set(); for (const e of n.values()) if (e) rim.add(e[0]).add(e[1]);
            for (const v of faces) if (![0, 1, 2].some(e => rim.has(keys[v + e]))) hide.push(v);
        }
        const gen = ({ edits = null, dry = false, topo = null } = {}) => { const sk = createSkin(root, bones, { edits, dry, topo }); sk.section('cloth'); sk.faces(list); return dry ? { points: sk.build().points, bones } : { mesh: sk.build() }; };
        const out = buildLayered(root, layer, gen, layer);
        if (out?.mesh) { out.mesh.userData.garment = g.slot; out.mesh.name = layer; shells.push(out.mesh); }
    }
    for (let v = 0; v < pos.count; v++) if (G[cs.getX(v)]) col.setXYZ(v, cu.getX(v), cu.getY(v), cu.getZ(v));   // (the body under them: plain)
    for (const v of hide) for (const e of [1, 2]) pos.setXYZ(v + e, pos.getX(v), pos.getY(v), pos.getZ(v));
    if (hide.length) pos.needsUpdate = true;
    col.needsUpdate = true;
    if (!keepGarments) { mergeShells(mesh, shells); return []; }
    return shells;
}
function genBase(...a) { return runSteps(genBaseSteps(...a)); }
function* genBaseSteps(ctx, { sex = 'male', skin = '#e2b590', cloth = '#3a3530', hair = null, bald = null, outfit = null, headK = 1, footK = 1, v3 = false } = {}, { edits = null, dry = false, topo = null } = {}) {   // headK: the head's size; footK: the feet (boots are bigger)
    const F = sex === 'female';
    const { root, body, hips, spine, head, arms, legs } = ctx;
    const HAIR = hair ?? (F ? '#151922' : '#2a1d16');
    // a werewolf (2026-12-09, the user's sheets: a wolf's head, digitigrade legs, a tail, fur all over): the body types
    // male_werewolf / female_werewolf — the base's torso and arms (its edits reach them), a head, legs and tail of their own
    const WOLF = /_werewolf$/.test(shapeOf(ctx) ?? '');
    if (WOLF) skin = ctx.look?.body?.fur ?? RACES.werewolf?.fur ?? '#6a5e54';
    const BALD = WOLF || !!bald || ['bald', 'mohawk', 'undercut', 'top_tail'].includes(ctx.look?.hair?.style);   /* (0.66: the 'bald' style was never bald — the wardrobe passed bald: false, which ?? kept) */   // (0.66 P4: the shaved styles carry their hair as pieces)   // (bald: true under a covering hat — the wardrobe)
    //   // no hair (2026-11-23: hair will be interchangeable; the hairless reference sheet)
    const bones = [hips, spine, head, arms.L.upper, arms.L.fore, arms.R.upper, arms.R.fore, legs.L.thigh, legs.L.shin, legs.R.thigh, legs.R.shin];
    const HV = 0.82 * (v3 ? 1.23 : 1);   // (v3: ×1.23 — with hk ×1.08, the head a third taller, as the sheet's)   // the head's height (2026-11-23: it was ~25% too long for its width against the reference; the female's the same since — "almost the same head as the male")
    // (2026-11-26: the female head's "share" of the male face's edits is gone — the layers carry it now: Common for both
    // sexes, Female for hers; docs/3d/characters/LAYERS_PLAN.md)
    let hk = 1;   // (set with the head, below; the share reads it when the head's points are made)
    const foreY = y => (y >= 0 ? y : y > -0.265 ? y * 1.27 : y - 0.0715);   // (v3: the forearm ~7 cm longer, as the sheet's — the hand moved down with the wrist)
    const sk = createSkin(root, bones, { edits, dry, topo }), V = !v3 ? (g, x, y, z) => sk.at(g, x, g === head ? y * HV : y, z)
        : (g, x, y, z) => { if (g === head) { const [wx, wy] = faceWarp(x / hk, y / hk, z / hk); return sk.at(g, wx * hk, wy * hk * HV, z); } return sk.at(g, x, g === arms.L.fore || g === arms.R.fore ? foreY(y) : y, z); };

    // ---- the torso, from the neck down to the crotch (body coordinates: the rig's own scale applies) ----
    const torsoW = y => (y > 1.655 ? [[head, 1]] : y > (v3 ? 1.61 : 1.6) ? [[spine, 0.4], [head, 0.6]] : y > 1.57 ? [[spine, 0.75], [head, 0.25]] : y > 1.1 ? [[spine, 1]] : y > 1.0 ? blend(hips, spine, (y - 1.0) / 0.1) : [[hips, 1]]);
    // Hand-placed rings (2026-11-22, "far fewer shapes, flat planes at the right angles"): half of each outline on the +x
    // side, from the front centre round to the back centre — front centre, pectoral middle, pectoral outer edge, side front,
    // side back, shoulder blade, spine. Big flat planes: the pectorals are two faces with a small step beneath them.
    const TM = [   // y, half outline, colour   (male)
        [1.675, [[0, 0.042], [0.027, 0.039], [0.043, 0.026], [0.051, 0.006], [0.051, -0.026], [0.036, -0.052], [0, -0.062]], skin],   // the neck: a slim column, leaning forward as it rises (2026-11-23)
        [1.6, [[0, 0.046], [0.032, 0.043], [0.056, 0.024], [0.078, -0.004], [0.076, -0.044], [0.046, -0.074], [0, -0.078]], skin],   // the trapezius begins low on the neck: its base set back, the throat clear
        [1.555, [[0, 0.064], [0.06, 0.064], [0.13, 0.048], [0.196, 0.0], [0.188, -0.06], [0.11, -0.094], [0, -0.096]], skin],   // the collarbones: sloping down and out
        [1.5, [[0, 0.102], [0.095, 0.108], [0.182, 0.086], [0.246, 0.01], [0.238, -0.064], [0.155, -0.108], [0, -0.104]], skin],   // (the torso's shoulder stops inside the arm: the deltoid is the arm's)
        [1.455, [[0, 0.138], [0.105, 0.15], [0.2, 0.11], [0.25, 0.02], [0.244, -0.076], [0.16, -0.122], [0, -0.11]], skin],   // a broad, even upper back   // the shoulder tips (deltoids), wide and round; a deeper chest
        [1.36, [[0, 0.142], [0.1, 0.156], [0.18, 0.12, 0.035], [0.204, 0, 0.05], [0.198, -0.076, 0.05], [0.14, -0.116, 0.03], [0, -0.108]], skin],   // the pectorals' lower edge, slanting up to the armpit
        [1.33, [[0, 0.13], [0.1, 0.136], [0.175, 0.106, 0.03], [0.198, 0, 0.04], [0.192, -0.074, 0.04], [0.136, -0.112, 0.02], [0, -0.104]], skin],   // a soft step beneath them
        [1.22, [[0, 0.11], [0.09, 0.11], [0.15, 0.08], [0.168, 0], [0.163, -0.062], [0.115, -0.1], [0, -0.098]], skin],   // the ribs
        [1.12, [[0, 0.102], [0.08, 0.098], [0.134, 0.065], [0.149, 0], [0.143, -0.062], [0.094, -0.094], [0, -0.09]], skin],   // the small of the back   // the waist
        [1.075, [[0, 0.1], [0.078, 0.098], [0.13, 0.072], [0.15, 0], [0.145, -0.068], [0.096, -0.1], [0, -0.096]], skin],
        [1.035, [[0, 0.1], [0.075, 0.1], [0.13, 0.077], [0.152, 0], [0.148, -0.073], [0.098, -0.106], [0, -0.102]], cloth],   // the shorts' waistband, hugging the waist
        [0.99, [[0, 0.1], [0.078, 0.1], [0.133, 0.079], [0.155, 0], [0.15, -0.079], [0.097, -0.116], [0, -0.108]], cloth],   // the glutes rising smoothly from the lower back
        [0.95, [[0, 0.1], [0.08, 0.1], [0.135, 0.08], [0.158, 0], [0.152, -0.084], [0.095, -0.13], [0, -0.115]], cloth],   // the glutes
        [0.88, [[0, 0.095], [0.075, 0.095], [0.13, 0.075], [0.152, 0], [0.146, -0.08], [0.09, -0.12], [0, -0.11]], cloth],
        [0.835, [[0, 0.06], [0.05, 0.06], [0.08, 0.04], [0.09, 0], [0.085, -0.05], [0.05, -0.07], [0, -0.07]], cloth],
    ];
    const TF = [   // (female) a slimmer neck and shoulders, a bust (two planes and a step), a narrow waist, wider hips
        [1.675, [[0, 0.038], [0.025, 0.035], [0.04, 0.024], [0.047, 0.005], [0.047, -0.024], [0.032, -0.048], [0, -0.056]], skin],
        [1.6, [[0, 0.042], [0.03, 0.039], [0.05, 0.022], [0.07, -0.004], [0.068, -0.04], [0.042, -0.066], [0, -0.07]], skin],
        [1.555, [[0, 0.058], [0.054, 0.058], [0.104, 0.042], [0.15, 0], [0.142, -0.05], [0.078, -0.08], [0, -0.084]], skin],
        [1.51, [[0, 0.094], [0.082, 0.098], [0.15, 0.076], [0.19, 0.008], [0.182, -0.058], [0.112, -0.096], [0, -0.092]], skin],   // (her shoulders narrower and sloping, as the reference)
        [1.46, [[0, 0.108], [0.088, 0.114], [0.158, 0.09], [0.196, 0], [0.188, -0.066], [0.118, -0.106], [0, -0.096]], cloth],   // the top's neckline
        [1.39, [[0, 0.122], [0.075, 0.164], [0.14, 0.124], [0.175, 0], [0.168, -0.064], [0.11, -0.1], [0, -0.094]], cloth],   // the bust, fuller
        [1.33, [[0, 0.118], [0.075, 0.152], [0.13, 0.116, 0.02], [0.165, 0, 0.03], [0.16, -0.062, 0.03], [0.105, -0.094], [0, -0.086]], cloth],
        [1.31, [[0, 0.098], [0.075, 0.1], [0.125, 0.082], [0.158, 0], [0.155, -0.06], [0.102, -0.094], [0, -0.088]], cloth],   // the step beneath
        [1.25, [[0, 0.094], [0.07, 0.093], [0.118, 0.07], [0.142, 0], [0.138, -0.056], [0.094, -0.09], [0, -0.084]], skin],
        [1.14, [[0, 0.086], [0.06, 0.084], [0.105, 0.058], [0.124, 0], [0.118, -0.052], [0.078, -0.082], [0, -0.072]], skin],   // the narrow waist; the small of the back (an S from the side)
        [1.06, [[0, 0.092], [0.07, 0.092], [0.12, 0.072], [0.146, 0], [0.142, -0.07], [0.094, -0.1], [0, -0.096]], skin],
        [1.04, [[0, 0.094], [0.078, 0.094], [0.132, 0.072], [0.154, 0], [0.15, -0.076], [0.1, -0.106], [0, -0.1]], cloth],
        [1.0, [[0, 0.097], [0.084, 0.097], [0.142, 0.077], [0.168, 0], [0.163, -0.085], [0.105, -0.128], [0, -0.114]], cloth],
        [0.96, [[0, 0.1], [0.09, 0.1], [0.152, 0.08], [0.18, 0], [0.174, -0.094], [0.108, -0.15], [0, -0.13]], cloth],   // wider hips, fuller glutes
        [0.89, [[0, 0.096], [0.085, 0.096], [0.158, 0.066], [0.172, 0], [0.166, -0.084], [0.1, -0.13], [0, -0.118]], cloth],
        [0.84, [[0, 0.06], [0.05, 0.06], [0.082, 0.04], [0.095, 0], [0.09, -0.052], [0.052, -0.074], [0, -0.074]], cloth],
    ];
    // the shoulder dome: its outer part follows the arm (so the deltoid is one surface with the torso and still moves)
    const shoulderW = y => (th, x) => {
        const base = torsoW(y); if (y < 1.42 || y > 1.57 || x == null) return base;
        const tq = Math.max(0, Math.min(1, (Math.abs(x) - 0.16) / 0.1)), f = tq * tq * (3 - 2 * tq) * 0.4;   // (eased, all the way to the arm: shoulder and arm one surface, no step)
        return f <= 0 ? base : [...base.map(([b, v]) => [b, v * (1 - f)]), [x > 0 ? arms.L.upper : arms.R.upper, f]];
    };
    sk.section('torso');
    // v3 (2026-11-27, overlaid on the sheet): the neck lower and thicker under the bigger head; the shoulders narrower; the back deeper; the hips wider
    const v3Ring = ([y, half, col]) => {
        const ny = y === 1.675 ? 1.625 : y === 1.6 ? 1.59 : y >= 1.44 && y <= 1.56 ? y - SHOULDER_DROP : y;   // (the collarbones and the shoulders lowered with the arms)
        const h = half.map(([x, z, d]) => {
            if (y === 1.675) x *= 1.35, z *= 1.2; else if (y === 1.6) x *= 1.15, z *= 1.1;
            if (y >= 1.44 && y <= 1.52 && x > 0.12) x = 0.12 + (x - 0.12) * 0.7;
            if (y >= 1.2 && y <= 1.47 && z < 0) z *= 1.18;
            if (y >= 0.9 && y <= 1.0 && z < 0) z *= 1.1;
            if (y >= 0.87 && y <= 1.045) x *= 1.08;
            return d === undefined ? [x, z] : [x, z, d];
        });
        return [ny, h, col];
    };
    // the shoulder dome: its outer part follows the arm (so the deltoid is one surface with the torso and still moves)
    sk.loft((F ? TF : TM).map(v3 ? v3Ring : r => r).map(([y, half, col]) => ({ c: V(body, 0, y, 0), pts: ringPts(half), w: shoulderW(y), col: outfit?.torso ? (th => outfit.torso(y, th, col)) : col })), { cap: true });

    // ---- arms: the deltoid cap, biceps, the elbow, the forearm, the wrist, a hand with a thumb ----
    sk.section('arms');
    const k = F ? 1.26 : 1.5;   // (the reference's arms are thick: the upper arm near the neck's width)
    for (const side of ['L', 'R']) {
        const { upper, fore } = arms[side], s = side === 'L' ? 1 : -1;
        // outfit.armLoose(part, y) → how much wider the clothing stands off the arm there (1: skin-tight; sleeves are ample)
        // outfit.armTube(part, y) → a sleeve's radius there (m): the ring becomes a plain round tube (loose cloth hides the muscles)
        const R = (g, ox, y, w, df, db, wts, b = []) => {
            const part = g === fore ? 'fore' : 'upper', L = outfit?.armLoose?.(part, y) ?? 1, r = outfit?.armTube?.(part, y);
            return { c: V(g, s * (ox - (F ? 0.03 : 0)), y, 0), shape: r ? profile(r, r, r) : profile(w * k * L, df * k * L, db * k * L, b), w: wts, col: outfit?.arm ? outfit.arm(part, y, side) ?? skin : skin };   /* (0.66: each side its own piece) */
        };   // (hers set a little in: narrower, sloping shoulders)
        sk.loft([
            R(upper, -0.02, 0.05, 0.022, 0.024, 0.024, [[spine, 0.3], [upper, 0.7]]),   // the deltoid's dome: the shoulder's outside (closed at the top)
            R(upper, -0.01, 0.022, 0.056, 0.055, 0.055, [[spine, 0.15], [upper, 0.85]]),
            R(upper, 0.006, -0.03, 0.062, 0.058, 0.058, [[upper, 1]]),   // (the shoulder dome is the torso's: the arm starts inside it)
            R(upper, 0.014, -0.075, 0.064, 0.058, 0.058, [[upper, 1]], [{ th: s * Math.PI / 2, amp: 0.006, wd: 0.6 }]),   // the deltoid's lower end, its outer bulge
            R(upper, 0.008, -0.12, 0.05, 0.05, 0.048, [[upper, 1]]),
            R(upper, 0.0, -0.18, 0.048, 0.06, 0.05, [[upper, 1]], [{ th: 0, amp: 0.008, wd: 0.5 }]),   // the biceps
            R(upper, 0.0, -0.27, 0.04, 0.042, 0.043, [[upper, 1]]),
            R(fore, 0.0, 0.0, 0.037, 0.038, 0.042, blend(upper, fore, 0.5)),   // the elbow
            R(fore, 0.004, -0.06, 0.046, 0.042, 0.04, [[fore, 1]], [{ th: s * 1.2, amp: 0.006, wd: 0.6 }]),   // the forearm's swell
            R(fore, 0.0, -0.15, 0.037, 0.034, 0.033, [[fore, 1]]),
            R(fore, 0.0, -0.265, 0.029, 0.022, 0.022, [[fore, 1]]),   // the wrist
            // the hand, closed in a fist (2026-11-23: "hands are too big, make them closed first, like a fist"): a compact
            // block ~12 cm from the wrist instead of the old open paddle (~20 cm) — the palm's flat facing the body,
            // the curled fingers thickening it, the knuckle ridge at its lower front, then rounded shut
            // (2026-11-23, second pass: "a bit too small" — ~13% bigger, ~1 cm longer)
            { ...R(fore, 0.0, -0.29, 0.023, 0.035, 0.032, [[fore, 1]]), show: 'hands' },   // the heel of the palm
            { ...R(fore, 0.0, -0.322, 0.025, 0.039, 0.034, [[fore, 1]]), show: 'hands' },   // the fist's middle: the fingers curled into the palm
            { ...R(fore, 0.0, -0.35, 0.024, 0.038, 0.031, [[fore, 1]], [{ th: 0, amp: 0.0035, wd: 0.5 }]), show: 'hands' },   // the knuckles
            { ...R(fore, 0.0, -0.372, 0.017, 0.026, 0.02, [[fore, 1]]), show: 'hands' },
            { ...R(fore, 0.0, -0.384, 0.008, 0.012, 0.009, [[fore, 1]]), show: 'hands' },
        ], { seg: 6, cap: true, capStart: true });
        sk.shownAs('hands');   /* (the thumb: the hand's, in the Sculptor's switches) */
        sk.loft([   // the thumb: folded across the front of the curled fingers, toward the body
            { c: V(fore, s * (0.007 - (F ? 0.03 : 0)), -0.296, 0.029 * k), shape: profile(0.0125 * k, 0.0125 * k, 0.0125 * k), w: [[fore, 1]], col: skin },
            { c: V(fore, s * (-0.004 - (F ? 0.03 : 0)), -0.326, 0.035 * k), shape: profile(0.01 * k, 0.01 * k, 0.01 * k), w: [[fore, 1]], col: skin },
            { c: V(fore, s * (-0.013 - (F ? 0.03 : 0)), -0.341, 0.032 * k), shape: profile(0.006, 0.006, 0.006), w: [[fore, 1]], col: skin },
        ], { seg: 4, cap: true });
        sk.shownAs(null);
    }

    // ---- legs: the thigh, the kneecap, the calf, the ankle; bare feet ----
    sk.section('legs');
    const kl = v3 ? 1.5 : F ? 1.4 : 1.38;   // (v3: thicker, as the sheet's)   // (the reference's legs are heavy: thick thighs, full calves)
    for (const side of ['L', 'R']) {
        sk.shownAs(null);
        const { thigh, shin } = legs[side], s = side === 'L' ? 1 : -1;
        // outfit.legLoose(part, y): the same for the legs (trousers hanging loose, boot tops)
        // outfit.legTube(part, y): the same for trouser legs
        const R = (g, ox, y, w, df, db, wts, col = skin, b = []) => {
            const part = g === shin ? 'shin' : 'thigh', L = outfit?.legLoose?.(part, y) ?? 1, r = outfit?.legTube?.(part, y);
            return { c: V(g, s * ox, y, 0), shape: r ? profile(r, r * 1.03, r * 1.06) : profile(w * kl * L, df * kl * L, db * kl * L, b), w: wts, col: outfit?.leg ? outfit.leg(part, y, col) : col };
        };
        const fl = (() => { root.updateMatrixWorld(true); const a = V(shin, 0, -0.4, 0); return shin.worldToLocal(root.localToWorld(new THREE.Vector3(a.x, 0, a.z))).y; })();   // the floor, in the shin's frame
        sk.loft([
            R(thigh, -0.012, 0.04, 0.062, 0.07, 0.08, [[hips, 0.6], [thigh, 0.4]], cloth),   // (inside the hips: the shorts hug the thighs, no flaps)
            R(thigh, -0.006, -0.06, 0.068, 0.072, 0.078, [[hips, 0.2], [thigh, 0.8]], cloth),
            R(thigh, 0.0, -0.13, 0.07, 0.074, 0.076, [[thigh, 1]], cloth),
            R(thigh, 0.0, F ? -0.15 : -0.22, 0.07, 0.074, 0.074, [[thigh, 1]], cloth),   // (the shorts end mid-thigh)
            R(thigh, 0.0, F ? -0.16 : -0.23, 0.068, 0.073, 0.072, [[thigh, 1]], skin, [{ th: 0, amp: 0.006, wd: 0.5 }]),
            R(thigh, 0.004, -0.3, 0.066, 0.072, 0.066, [[thigh, 1]], skin, [{ th: -s * 0.9, amp: 0.006, wd: 0.5 }]),
            R(thigh, 0.0, -0.4, 0.054, 0.06, 0.054, [[thigh, 1]]),
            ...(WOLF ? [] : [R(shin, 0.0, 0.0, 0.052, 0.06, 0.052, blend(thigh, shin, 0.5), skin, [{ th: 0, amp: 0.008, wd: 0.4 }]),   // the kneecap
            R(shin, 0.0, -0.06, 0.05, 0.052, 0.054, [[shin, 1]]),
            R(shin, 0.0, -0.14, 0.053, 0.05, v3 ? 0.082 : 0.066,   /* (v3: the calf deeper behind) */ [[shin, 1]], skin, [{ th: Math.PI - s * 0.4, amp: 0.008, wd: 0.5 }]),   // the calf
            R(shin, 0.0, -0.25, 0.042, 0.043, v3 ? 0.058 : 0.05, [[shin, 1]]),
            R(shin, 0.0, fl + 0.13, 0.031, 0.032, 0.034, [[shin, 1]]),
            R(shin, 0.0, fl + 0.09, 0.03, 0.034, 0.032, [[shin, 1]]),   // the ankle
            R(shin, 0.0, fl + 0.05, 0.034, 0.04, 0.034, [[shin, 1]])]),   // (down into the foot: no gap)
            // the werewolf's leg: the shin swept back to a high hock, then the long foot down and forward to the toes
            ...(WOLF ? [[0, 0.01, 0, 0.054, 0.062, 0.054, blend(thigh, shin, 0.5)], [-0.06, -0.035, 0, 0.052, 0.05, 0.062], [-0.12, -0.08, 0, 0.05, 0.048, 0.07], [-0.18, -0.125, 0, 0.04, 0.04, 0.052],
                [fl + 0.21, -0.155, 0, 0.032, 0.034, 0.038], [fl + 0.14, -0.105, 0, 0.027, 0.03, 0.03], [fl + 0.075, -0.045, 0, 0.029, 0.032, 0.03], [fl + 0.035, 0.012, 0, 0.034, 0.036, 0.032]]   /* (y, z: the knee, the calf, the hock high behind, the long foot) */
                .map(([y, z, _, w, df, db, wts], i) => { const r = R(shin, 0.0, y, w, df, db, wts ?? [[shin, 1]], i ? new THREE.Color(skin).lerp(new THREE.Color('#d8ccb8'), 0.16).getStyle() : skin); r.c = V(shin, 0, y, z); return r; }) : []),   /* (the shins paler, as the sheets: swept back, they face down, away from the light) */
        ], { seg: 7 });
        sk.shownAs('feet');   /* (the foot or paw: its own switch in the Sculptor) */
        if (WOLF) {   // a paw: the pad, the toes forward, three claws
            const pawC = new THREE.Color(skin).lerp(new THREE.Color('#d8ccb8'), 0.16).getStyle();
            sk.loft([
                { c: V(shin, 0, fl + 0.036, 0.0), rx: 0.034 * kl, rz: 0.036, w: [[shin, 1]], col: pawC },
                { c: V(shin, s * 0.004, fl + 0.032, 0.05), rx: 0.044 * kl, rz: 0.032, w: [[shin, 1]], col: pawC },
                { c: V(shin, s * 0.006, fl + 0.022, 0.095), rx: 0.046 * kl, rz: 0.022, w: [[shin, 1]], col: pawC },
                { c: V(shin, s * 0.006, fl + 0.012, 0.125), rx: 0.034 * kl, rz: 0.012, w: [[shin, 1]], col: pawC },
            ], { seg: 6, axis: 'z', cap: true, capStart: true });
            const pc = V(shin, 0, fl + 0.02, 0.08);
            for (const dx of [-0.03, 0, 0.03]) { const x = s * 0.006 + dx * kl, P = (y, z, ox = 0) => ({ p: V(shin, x + ox, fl + y, z), w: [[shin, 1]] }); sk.poly([P(0.018, 0.12, -0.008), P(0.018, 0.12, 0.008), P(0.004, 0.158)], '#1c1814', pc); sk.poly([P(0.004, 0.12, -0.008), P(0.018, 0.12, -0.008), P(0.004, 0.158)], '#1c1814', pc); sk.poly([P(0.018, 0.12, 0.008), P(0.004, 0.12, 0.008), P(0.004, 0.158)], '#1c1814', pc); }
            continue;
        }
        sk.loft([   // the foot, from the heel to the toes (rings upright along +z)
            { c: V(shin, 0, fl + 0.03 * footK, -0.068 * footK), rx: 0.012 * kl * footK, rz: 0.022 * footK, w: [[shin, 1]], col: outfit?.foot ?? skin },   // the heel's back, closed
            { c: V(shin, 0, fl + 0.036 * footK, -0.045 * footK), rx: 0.03 * kl * footK, rz: 0.036 * footK, w: [[shin, 1]], col: outfit?.foot ?? skin },   // (every ring's underside on the floor: the sole flat at y = 0)
            { c: V(shin, 0, fl + 0.041 * footK, 0.0 * footK), rx: 0.036 * kl * footK, rz: 0.041 * footK, w: [[shin, 1]], col: outfit?.foot ?? skin },
            { c: V(shin, s * 0.004, fl + 0.027 * footK, 0.07 * footK), rx: 0.042 * kl * footK, rz: 0.027 * footK, w: [[shin, 1]], col: outfit?.foot ?? skin },
            { c: V(shin, s * 0.006, fl + 0.016 * footK, 0.13 * footK), rx: 0.044 * kl * footK, rz: 0.016 * footK, w: [[shin, 1]], col: outfit?.foot ?? skin },
            { c: V(shin, s * 0.006, fl + 0.01 * footK, 0.165 * footK), rx: 0.034 * kl * footK, rz: 0.01 * footK, w: [[shin, 1]], col: outfit?.foot ?? skin },
        ], { seg: 6, axis: 'z', cap: true, capStart: true });
    }

    // ---- the head: chin, jaw angle, cheekbones, eye sockets, the brow ridge, forehead, crown ----
    sk.section('head');
    hk = (F ? 0.97 : 1.03) * headK * (v3 ? 1.08 : 1) * (WOLF ? 1.18 : 1);   // (the werewolf's head big on its big frame, as its sheets)   // (v3: ×1.08 — the sheet's head is bigger)
    if (WOLF) {   // the werewolf's head: a wolf's — the skull, a long muzzle tapering to a black nose, the lower jaw, tall ears, amber eyes
        const H = (x, y, z) => sk.at(head, x * hk, y * hk, z * hk), hc = H(0, 0.17, 0.02), dark = new THREE.Color(skin).multiplyScalar(0.62).getStyle(), pale = new THREE.Color(skin).lerp(new THREE.Color('#d8ccb8'), 0.45).getStyle();
        sk.loft([[0.0, 0.0, 0.05, 0.052], [0.07, -0.01, 0.07, 0.075], [0.13, -0.03, 0.08, 0.085]].map(([y, z, rx, rz]) => ({ c: H(0, y, z), rx: rx * hk, rz: rz * hk, w: y < 0.02 ? [[head, 0.8], [spine, 0.2]] : [[head, 1]], col: skin })), { seg: 8 });   // the throat, up into the skull
        sk.loft([[-0.095, 0.175, 0.06, 0.07], [-0.05, 0.18, 0.09, 0.098], [0.015, 0.18, 0.1, 0.094], [0.08, 0.165, 0.074, 0.068], [0.14, 0.14, 0.046, 0.05], [0.2, 0.124, 0.034, 0.038], [0.235, 0.12, 0.026, 0.028], [0.25, 0.12, 0.016, 0.017]]
            .map(([z, y, rx, rz], i, a) => ({ c: H(0, y, z), rx: rx * hk, rz: rz * hk, w: [[head, 1]], col: i === a.length - 1 ? '#1a1414' : skin })), { seg: 8, axis: 'z', cap: true, capStart: true });
        sk.loft([[0.0, 0.098, 0.068, 0.03], [0.1, 0.088, 0.044, 0.022], [0.2, 0.078, 0.026, 0.014]].map(([z, y, rx, rz]) => ({ c: H(0, y, z), rx: rx * hk, rz: rz * hk, w: [[head, 1]], col: pale })), { seg: 6, axis: 'z', cap: true });   // the lower jaw
        for (const sd of [-1, 1]) {
            const a = H(sd * 0.025, 0.252, -0.005), b = H(sd * 0.105, 0.228, -0.035), c = H(sd * 0.06, 0.248, -0.09), tip = H(sd * 0.095, 0.385, -0.065), P = p => ({ p, w: [[head, 1]] });   /* (broad at the base, as the sheets) */
            sk.poly([P(a), P(b), P(tip)], skin, hc); sk.poly([P(b), P(c), P(tip)], dark, hc); sk.poly([P(c), P(a), P(tip)], dark, hc);   // a tall ear
            const eye = RACES.werewolf?.eyes ?? '#e8a830', E = (dx, dy) => P(H(sd * (0.056 + dx), 0.19 + dy, 0.088 - dx * 0.9));
            sk.poly([E(-0.012, 0.0), E(0.0, 0.008), E(0.014, 0.003), E(0.0, -0.006)], eye, hc);   // the eye, slanted
        }
    } else {   // (smaller: 2026-11-23, "the head is too big")   // (the reference's head is ~40% of the shoulders' width)
    // the head, hand-placed: the face's centre line, the cheek's front, the cheekbone, the side (the ear), the back's side,
    // the back — big planes: the brow overhanging the eyes, the cheekbones, the jaw's angle, the chin
    // The head (2026-11-23): each ring's points placed by hand at their own heights — the jawline slants from the chin up to
    // below the ear. The lower face kept SIMPLE (the user: few broad facets, as the reference): on the jaw, chin and mouth
    // rings the mid-face point lies on the line between the centre and the cheek's front, so each side reads as one plane;
    // a broad, square jaw; a short chin that sits back. Points (x, y, z), half the head, from the face's centre round to
    // the nape: centre, mid-face, cheek front, cheek side, below the ear, the skull's back side, the back.
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const flatMid = r => { r[1] = mid(r[0], r[2]); return r; };   // the mid-face point on the plane: one facet each side
    const HEAD = [
        [[0, 0, 0.04], [0.025, 0, 0.036], [0.04, 0, 0.022], [0.048, 0, 0], [0.047, 0, -0.022], [0.035, 0, -0.042], [0, 0, -0.05]],   // the neck's top: set back under the jaw
        flatMid([[0, 0.044, 0.086], [0, 0, 0], [0.056, 0.058, 0.068], [0.08, 0.09, 0.03], [0.08, 0.12, -0.008], [0.062, 0.075, -0.058], [0, 0.065, -0.068]]),   // the jawline: a broad, square jaw
        flatMid([[0, 0.064, 0.094], [0, 0, 0], [0.06, 0.074, 0.072], [0.082, 0.102, 0.034], [0.083, 0.128, -0.007], [0.066, 0.09, -0.064], [0, 0.082, -0.075]]),   // the chin: short, sitting back
        flatMid([[0, 0.092, 0.094], [0, 0, 0], [0.062, 0.096, 0.073], [0.082, 0.114, 0.04], [0.084, 0.138, -0.006], [0.07, 0.11, -0.07], [0, 0.1, -0.082]]),   // the mouth
        [[0, 0.118, 0.098], [0.031, 0.118, 0.092], [0.062, 0.125, 0.074], [0.081, 0.137, 0.045], [0.087, 0.156, -0.006], [0.077, 0.14, -0.078], [0, 0.135, -0.092]],   // under the nose; the cheek's plane
        [[0, 0.155, 0.1], [0.032, 0.158, 0.093], [0.067, 0.158, 0.078], [0.087, 0.16, 0.045], [0.09, 0.172, -0.008], [0.081, 0.166, -0.082], [0, 0.166, -0.1]],   // the cheekbones
        [[0, 0.182, 0.1], [0.03, 0.18, 0.086], [0.064, 0.18, 0.076], [0.087, 0.182, 0.043], [0.092, 0.19, -0.01], [0.081, 0.19, -0.085], [0, 0.19, -0.103]],   // the eyes, set in
        [[0, 0.205, 0.1], [0.033, 0.207, 0.096], [0.067, 0.204, 0.082], [0.088, 0.2, 0.046], [0.092, 0.21, -0.012], [0.08, 0.21, -0.086], [0, 0.21, -0.104]],   // the brow: a gentle ridge (2026-11-23: no Neanderthal overhang)
        [[0, 0.245, 0.099], [0.034, 0.245, 0.095], [0.066, 0.243, 0.078], [0.086, 0.24, 0.042], [0.091, 0.242, -0.015], [0.077, 0.242, -0.085], [0, 0.242, -0.101]],   // the forehead: upright, as tall as the reference's
        [[0, 0.275, 0.088], [0.032, 0.276, 0.084], [0.062, 0.273, 0.066], [0.08, 0.27, 0.032], [0.084, 0.27, -0.02], [0.07, 0.27, -0.078], [0, 0.272, -0.094]],   // its top, rounding over
        [[0, 0.3, 0.05], [0.028, 0.301, 0.046], [0.05, 0.298, 0.032], [0.063, 0.295, 0.008], [0.066, 0.295, -0.03], [0.054, 0.295, -0.064], [0, 0.297, -0.074]],
        [[0, 0.318, 0.012], [0.018, 0.318, 0.009], [0.03, 0.316, -0.003], [0.036, 0.314, -0.018], [0.036, 0.314, -0.032], [0.026, 0.314, -0.046], [0, 0.314, -0.05]],   // the crown
    ];
    // the female face: a narrower jaw and a softer chin
    const fem = (k, i, [x, y, z]) => (F && k >= 1 && k <= 3 && i >= 1 && i <= 4 ? [x * (i === 3 || i === 4 ? 0.88 : 0.9), y, z] : [x, y, z]);
    // the skull, from the eyes up: rings
    sk.loft(HEAD.slice(6).map(half => {
        const my = half.reduce((a, p) => a + p[1], 0) / half.length;
        return { c: V(head, 0, my * hk, 0.004), pts: ringPts(half.map(([x, y, z]) => [x * hk, z * hk, (y - my) * hk])), w: [[head, 1]], col: skin };
    }).reverse(), { capStart: true });
    // the face below the eyes, as the reference (2026-11-23): FOUR shapes — a big triangle for each cheek, a trapezoid between
    // them whose bottom edge is the chin — the nose over it; the jaw's side plane behind each cheek; the jaw's underside and
    // the back of the head down to the neck's top. Points (x, y, z) head-local; the eye row is the skull's last ring.
    {
        const E = HEAD[6], Q = {
            CC: [0, 0.058, 0.094], CR: [F ? 0.034 : 0.042, 0.058, 0.09],              // the chin: the trapezoid's bottom edge
            JA: [F ? 0.072 : 0.08, 0.1, 0.002],                                       // the jaw's angle, below the ear
            NF: [0, 0.046, 0.06], N2: [0.042, 0.042, 0.042], NS: [0.05, 0, 0], N4: [0.05, 0, -0.03], N5: [0.038, 0, -0.054], NB: [0, 0, -0.064],   // (the neck's back fuller)   // the neck's top
            NBS: [0.072, 0.092, -0.08], BC: [0, 0.088, -0.094],   // the back of the skull: full and round down to the nape                          // the nape
        };
        const at = (p, s) => ({ p: V(head, s * p[0] * hk, p[1] * hk, p[2] * hk + 0.004), w: p[1] < 0.02 ? [[head, 0.8], [spine, 0.2]] : [[head, 1]] });
        const centre = V(head, 0, 0.16 * hk, 0);
        // The chin's tip rounded (2026-11-23: "the tip that points toward the ground — round, not a pointy tip"): seen from the
        // side, the face's front and the chin's underside met in a sharp wedge. The front now stops a little above the old tip
        // (f), the underside a little behind it (u), and two narrow facets bend between them through a point set out toward
        // the old tip (m): a rounded tip. Each new point follows the user's edits of the points it comes from (the jaw keeps
        // its shape) and has its own key, so it can be moved in the point editor too.
        const EDITS = edits ?? {}, ed = o => { const q = EDITS[pointKey(o.p)]; return q ? new THREE.Vector3(...q) : o.p.clone(); };
        const lerpV = (a, b, t) => a.clone().lerp(b, t);
        const tipPts = (corner, front, under, s) => {   // corner: 'CC' or 'CR'; front: the eye-row point above it; under: the neck point behind it
            const X = sk.note(at(Q[corner], corner === 'CC' ? 1 : s), `head.tip.${corner}.${s}.x`), Fn = sk.note(at(E[front], s), `head.tip.${corner}.${s}.f`), Un = sk.note(at(Q[under], under === 'NF' ? 1 : s), `head.tip.${corner}.${s}.u`);   // (mapped: their edits move the tip)
            const pts = (x, f, u) => { const pf = lerpV(x, f, 0.14), pu = lerpV(x, u, 0.22); return { f: pf, u: pu, m: lerpV(lerpV(pf, pu, 0.5), x, 0.45) }; };
            const g = pts(X.p, Fn.p, Un.p), e = pts(ed(X), ed(Fn), ed(Un));
            return Object.fromEntries(['f', 'm', 'u'].map(k => [k, { p: e[k], p0: g[k], w: X.w, key: pointKey(g[k]) }]));
        };
        const TIP = { 1: { CC: tipPts('CC', 0, 'NF', 1), CR: tipPts('CR', 1, 'N2', 1) }, '-1': { CC: tipPts('CC', 0, 'NF', -1), CR: tipPts('CR', 1, 'N2', -1) } };
        const pick = (k, s) => { const m = /^(CC|CR)([fmu])$/.exec(k); return m ? TIP[s][m[1]][m[2]] : null; };
        const shape = (list, s) => sk.poly(list.map(k => (typeof k === 'number' ? at(E[k], s) : pick(k, s) ?? at(Q[k], k === 'CC' || k === 'NF' || k === 'NB' || k === 'BC' ? 1 : s))), skin, centre);
        // the seam at the eye row closed: the skull's lowest ring and the face's top edge are separate points (each with its
        // own edits), so a crack can open between them; thin facets bridge the two
        const skullPt = (k, s) => { const half = E, my = half.reduce((a, p) => a + p[1], 0) / half.length, c = V(head, 0, my * hk, 0.004), [x, y, z] = half[k]; return { p: new THREE.Vector3(c.x + s * x * hk, c.y + (y - my) * hk, c.z + z * hk), w: [[head, 1]] }; };
        for (const s of [1, -1]) for (let k = 0; k < E.length - 1; k++) sk.poly([skullPt(k, s), skullPt(k + 1, s), at(E[k + 1], s), at(E[k], s)], skin, centre);
        for (const s of [1, -1]) {
            shape([0, 1, 'CRf', 'CCf'], s);            // the trapezoid's half: from under the eye to just above the chin's tip
            shape(['CCf', 'CRf', 'CRm', 'CCm'], s);    // the rounded tip: two narrow facets bending from the front…
            shape(['CCm', 'CRm', 'CRu', 'CCu'], s);    // …to the underside
            shape([1, 2, 3, 'CRf'], s);                // the cheek: one big triangle
            shape([3, 4, 'JA', 'CRu', 'CRm', 'CRf'], s); // the jaw's side plane, closing the tip's side
            shape(['CCu', 'CRu', 'N2', 'NF'], s);      // under the chin
            shape(['CRu', 'JA', 'NS', 'N2'], s);       // under the jaw
            shape([4, 5, 'NBS', 'JA'], s);             // behind the jaw
            shape(['JA', 'NBS', 'N4', 'NS'], s);
            shape([5, 6, 'BC', 'NBS'], s);             // the back of the head
            shape(['NBS', 'BC', 'NB', 'N5', 'N4'], s); // the nape
        }
    }
    // the nose: a ridge from the brow to a defined tip (kept as the user liked it)
    sk.loft([
        { c: V(head, 0, 0.2 * hk, 0.104 * hk), shape: profile(0.006, 0.003, 0.003), w: [[head, 1]], col: skin },   // the bridge, from the brow
        { c: V(head, 0, 0.17 * hk, 0.104 * hk), shape: profile(0.008, 0.005, 0.004), w: [[head, 1]], col: skin },
        { c: V(head, 0, 0.138 * hk, 0.113 * hk), shape: profile(0.011, 0.008, 0.008), w: [[head, 1]], col: skin },   // the tip: a ridge, not a box
        { c: V(head, 0, 0.126 * hk, 0.1 * hk), shape: profile(0.013, 0.006, 0.006), w: [[head, 1]], col: skin },
    ], { seg: 4, cap: true });
    // ears (flat, against the head); the eyes and brows follow below
    for (const s of [-1, 1]) {
        if (!F || BALD || v3) {   /* (v3: hers with the hair on too — 2026-12-07) */   // the ear (2026-11-23: "improve the ears"): a C-shaped shell behind the jaw, from the brow's height to the
            // nose's bottom, standing out more at the back — a rim (the helix) round a darker hollow (the concha), the lobe
            // below, and a wall behind joining it to the head. Points (y, z, x) head-local, from the front-top round the back.
            const O = [[0.196, 0.002, 0.091], [0.205, -0.014, 0.102], [0.198, -0.031, 0.113], [0.177, -0.039, 0.117], [0.153, -0.034, 0.112], [0.135, -0.021, 0.103], [0.13, -0.011, 0.097], [0.137, -0.003, 0.092], [0.158, 0.004, 0.089]];
            const EC = [0.168, -0.016];
            // (second pass: "too big, sticking out like an elephant's" — ~20% smaller round its centre, and flat against the
            // head: it stands ~1 cm off at the back instead of 2.5)
            for (const o of O) { o[0] = EC[0] + (o[0] - EC[0]) * 0.8; o[1] = EC[1] + (o[1] - EC[1]) * 0.8; o[2] = 0.088 + (o[2] - 0.088) * 0.4; }
            const I = O.map(([y, z, x]) => [EC[0] + (y - EC[0]) * 0.6, EC[1] + (z - EC[1]) * 0.6, x - 0.0025]);
            const Ep = ([y, z, x]) => ({ p: V(head, s * x * hk, y * hk, z * hk), w: [[head, 1]] }), ec = V(head, 0, 0.17 * hk, 0);
            const rimCol = skin, hollow = new THREE.Color(skin).multiplyScalar(0.8).getStyle(), backCol = new THREE.Color(skin).multiplyScalar(0.92).getStyle();
            for (let n = 0; n < O.length - 1; n++) {   // the rim, turning in toward the hollow (open at the front, by the cheek)
                sk.poly([Ep(O[n]), Ep(O[n + 1]), Ep(I[n + 1]), Ep(I[n])], rimCol, ec);
                const A = ([y, z]) => [y, z, 0.083];   // (the wall behind, back into the head)
                sk.poly([Ep(O[n]), Ep(A(O[n])), Ep(A(O[n + 1])), Ep(O[n + 1])], backCol, ec);
            }
            sk.poly(I.map(Ep), hollow, ec);   // the hollow
        }
        // (2026-12-06) an elven ear (Aurorians, Nythorians, the Fallen — look.js RACES): the ear's top drawn up and back
        // into a long point, standing clear of any hair
        if (RACES[ctx.look?.body?.race]?.ears === 'elven') {
            const Ep = ([y, z, x]) => ({ p: V(head, s * x * hk, y * hk, z * hk), w: [[head, 1]] }), ec = V(head, 0, 0.17 * hk, 0), col = skin, back = new THREE.Color(skin).multiplyScalar(0.88).getStyle();
            const a = [0.19, 0.0, 0.1], b = [0.2, -0.03, 0.118], c = [0.165, -0.034, 0.116], tip = [0.262, -0.07, 0.142], A = ([y, z]) => [y, z, 0.086];
            sk.poly([Ep(a), Ep(b), Ep(tip)], col, ec); sk.poly([Ep(b), Ep(c), Ep(tip)], col, ec);
            sk.poly([Ep(A(a)), Ep(tip), Ep(A(c))], back, ec); sk.poly([Ep(a), Ep(tip), Ep(A(a))], back, ec); sk.poly([Ep(c), Ep(A(c)), Ep(tip)], back, ec);
        }
    }
    }
    if (WOLF) {   // the tail: thick and bushy, from the base of the spine, hanging back and down
        sk.section('tail');
        const T = [[0, 0.03, -0.1, 0.035], [0, 0.0, -0.17, 0.05], [0, -0.08, -0.25, 0.064], [0, -0.2, -0.31, 0.062], [0, -0.33, -0.33, 0.048], [0, -0.44, -0.32, 0.014]];
        const tipC = new THREE.Color(skin).lerp(new THREE.Color('#d8ccb8'), 0.5).getStyle();   // (the sheets: a bushy tail, pale at its tip)
        sk.tube(T.map(([x, y, z, r], i) => ({ c: sk.at(hips, x, y, z), r: r * (i ? 1.75 : 1.3), rz: r * (i ? 1.5 : 1.15), w: [[hips, 1]], col: i >= T.length - 2 ? tipC : skin })), { seg: 7, mat: 'double' });
    }
    // The werewolf's fur and rags (2026-12-09, the user's sheets): the mane — shards of fur standing out round the neck, over
    // the shoulders and down the upper back, a pale bib on the chest — ruffs on the cheeks, claws on the hands, the shorts'
    // torn hems and the female's ragged top. In a section of their own, last: no saved point of the body changes key.
    if (WOLF) {
        sk.section('wolf');
        const furD = new THREE.Color(skin).multiplyScalar(0.8).getStyle(), furL = new THREE.Color(skin).lerp(new THREE.Color('#d8ccb8'), 0.45).getStyle();
        const D2R = Math.PI / 180, jit = i => ((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1 + 1) % 1;   // (a fixed jitter: the same shards every build)
        let n0 = 0;
        // a shard: a little tent of two faces on the body at height y (ring rx × rz, angle th from the front), its tip out by len and up by up
        const shard = (g, y, th, rx, rz, dw, len, up, col, at = V) => {
            const P = (t, yy, out = 0) => ({ p: at(g, Math.sin(t) * (rx + out), yy, Math.cos(t) * (rz + out)), w: g === body ? torsoW(yy) : [[g, 1]] });
            const b1 = P(th - dw, y), b2 = P(th + dw, y), b3 = P(th, y + 0.03 + Math.max(0, up) * 0.4), tip = P(th, y + up, len), c = at(g, 0, y, 0);
            sk.poly([b1, b3, tip], col, c); sk.poly([b3, b2, tip], col, c); sk.poly([b1, tip, b2], col, c);
        };
        // the mane: rows [y, rx, rz, from°, to°, n, len, up] (the wolf's neck and shoulders as its body type makes them)
        const MK = F ? 0.86 : 1;   // (sized to the wolf's neck and shoulders as its body type makes them: ×1.3–1.5 the human's)
        const MANE = [[1.69, 0.105, 0.11, 35, 325, 12, 0.11, 0.05], [1.65, 0.125, 0.12, 25, 335, 14, 0.13, 0.0], [1.6, 0.155, 0.13, 0, 360, 18, 0.14, -0.04], [1.55, 0.21, 0.135, 40, 320, 20, 0.13, -0.07],
            [1.5, 0.24, 0.14, 55, 305, 18, 0.11, -0.08], [1.44, 0.2, 0.155, 125, 235, 9, 0.1, -0.09], [1.37, 0.15, 0.16, 145, 215, 5, 0.08, -0.08], [1.3, 0.1, 0.16, 160, 200, 2, 0.06, -0.07]];
        for (const [y, rx, rz, a0, a1, n, len, up] of MANE) for (let i = 0; i < n; i++) {
            const th = (a0 + (a1 - a0) * (i + 0.5) / n) * D2R, j = jit(n0++), front = Math.cos(th) > 0.75;
            shard(body, y + (j - 0.5) * 0.02, th, rx * MK, rz * MK, (a1 - a0) / n * 0.6 * D2R, len * MK * (0.8 + 0.45 * j), up, front ? furL : j > 0.6 ? furD : skin);
        }
        for (const [y, n, w] of [[1.47, 4, 30], [1.41, 3, 18], [1.35, 2, 9]]) for (let i = 0; i < n; i++) shard(body, y, (-w + 2 * w * (i + 0.5) / n) * D2R, 0.13 * MK, (F ? 0.16 : 0.17), w / n * D2R, 0.035, -0.06, furL);   // the pale bib
        // ruffs on the cheeks: shards sweeping out and back from the sides of the head
        const H = (x, y, z) => sk.at(head, x * hk, y * hk, z * hk), hcen = H(0, 0.15, -0.02);
        for (const sd of [-1, 1]) for (const [y, z, l] of [[0.06, 0.03, 0.07], [0.095, 0.01, 0.1], [0.13, -0.015, 0.12], [0.165, -0.04, 0.11], [0.2, -0.06, 0.09], [0.11, -0.05, 0.1]]) {
            const P = (x, yy, zz) => ({ p: H(sd * x, yy, zz), w: [[head, 1]] }), b1 = P(0.075, y - 0.02, z + 0.02), b2 = P(0.078, y + 0.025, z - 0.02), b3 = P(0.065, y, z - 0.04), tip = P(0.08 + l, y - 0.03, z - 0.05);
            sk.poly([b1, b2, tip], skin, hcen); sk.poly([b2, b3, tip], furD, hcen); sk.poly([b3, b1, tip], furL, hcen);
        }
        for (const [x, y, z, l] of [[0, 0.27, -0.06, 0.1], [0.045, 0.255, -0.07, 0.09], [-0.045, 0.255, -0.07, 0.09], [0, 0.22, -0.1, 0.11], [0.06, 0.2, -0.09, 0.1], [-0.06, 0.2, -0.09, 0.1], [0, 0.16, -0.11, 0.1]]) {   // a crest over the back of the skull, into the mane
            const P = (xx, yy, zz) => ({ p: H(xx, yy, zz), w: [[head, 1]] }), b1 = P(x - 0.03, y, z + 0.02), b2 = P(x + 0.03, y, z + 0.02), b3 = P(x, y + 0.025, z + 0.035), tip = P(x * 1.3, y - 0.03, z - l);
            sk.poly([b1, b3, tip], skin, hcen); sk.poly([b3, b2, tip], furD, hcen); sk.poly([b1, tip, b2], furD, hcen);
        }
        // the shorts' torn hems: ragged points hanging from each leg's hem, and standing up round the waistband
        const LK = F ? 1.12 : 1.15, hemY = F ? -0.15 : -0.22;
        for (const side of ['L', 'R']) {
            const { thigh } = legs[side], at = (g, x, y, z) => V(g, x, y, z);
            for (let i = 0; i < 10; i++) { const j = jit(n0++); shard(thigh, hemY + 0.01, (i + 0.5) / 10 * 2 * Math.PI, 0.122 * LK * kl / 1.5, 0.128 * LK * kl / 1.5, 0.3, 0.014, -(0.04 + 0.05 * j), cloth, at); }
        }
        for (let i = 0; i < 14; i++) { const j = jit(n0++); shard(body, 1.03, (i + 0.5) / 14 * 2 * Math.PI, (F ? 0.168 : 0.165), (F ? 0.115 : 0.118), 0.22, 0.01, 0.022 + 0.028 * j, cloth); }
        // her top's ragged hem
        if (F) for (let i = 0; i < 12; i++) { const j = jit(n0++); shard(body, 1.305, (i + 0.5) / 12 * 2 * Math.PI, 0.185, 0.12, 0.26, 0.012, -(0.03 + 0.045 * j), cloth); }
        // claws: four, curving down from the knuckles of each hand — on the base's hand (the body type's layer moves them
        // with it: tools/models/fit_body.py, the 'claws' section)
        sk.section('claws');
        const k = F ? 1.26 : 1.5;
        for (const side of ['L', 'R']) {
            const { fore } = arms[side], s = side === 'L' ? 1 : -1, ox = s * -(F ? 0.03 : 0), cc = V(fore, ox, -0.33, 0);
            for (const dx of [-0.018, -0.006, 0.006, 0.018]) {
                const x = ox + dx * k, P = (xx, y, z) => ({ p: V(fore, xx, y, z), w: [[fore, 1]] });
                const a = P(x - 0.004, -0.352, 0.034 * k), b = P(x + 0.004, -0.352, 0.034 * k), m = P(x, -0.358, 0.026 * k), tip = P(x, -0.405, 0.044 * k);
                sk.poly([a, b, tip], '#1c1814', cc); sk.poly([b, m, tip], '#1c1814', cc); sk.poly([m, a, tip], '#1c1814', cc);
            }
        }
    }
    // ---- the ponytail (2026-12-07, the user: "edit the ponytail on the model — tied to the hair, not a separate thing"): part
    // of the body's own mesh, its points shaped in the layers as the hair's are; its own section, made before the hair's so
    // no saved hair point changes key (the Sculptor counts it as the hair) ----
    const TAIL = !BALD && ((ctx.look?.hair?.style ?? 'short') === 'ponytail' || (F && !['long', 'braids', 'bun', 'topknot', 'curly', 'wavy', 'crown_braid', 'warrior_braids'].includes(ctx.look?.hair?.style ?? 'short')));
    if (TAIL) {
        sk.section('ponytail');
        // one cohesive ponytail (a tube along a curve): up and back from the tie, arcing over, hanging down behind the shoulders
        const PT = [[0, 0.3, -0.045, 0.03], [0, 0.335, -0.088, 0.042], [0, 0.318, -0.14, 0.05], [0, 0.24, -0.172, 0.054], [0, 0.12, -0.178, 0.05], [0, -0.01, -0.165, 0.044], [0, -0.13, -0.14, 0.032], [0, -0.22, -0.118, 0.012]];
        sk.tube(PT.map(([x, y, z, r]) => ({ c: sk.at(head, x, y * hk * (y > 0.1 ? HV : 1), z * hk), r: r * hk * 1.4, rz: r * hk * 1.15, w: [[head, 1]], col: HAIR })), { seg: 7, mat: 'double' });   // (thick and full)
    }
    // ---- hair: a cap over the skull, its hairline higher in front; short and tufted (male) or drawn back (female) ----
    sk.section('hair');
    // hair: big swept chunks, as the reference — the hairline high in front, lower at the nape
    const hl = th => (Math.cos(th) > 0 ? Math.pow(Math.cos(th), 0.7) * (F ? 0.11 : 0.11) : Math.cos(th) * (F ? 0.0 : 0.05));   // up to the hairline in front; down to the nape behind
    const HR = F ? [[0.322, 0.02, 0.02, 0.03], [0.305, 0.064, 0.06, 0.085], [0.27, 0.09, 0.092, 0.108], [0.225, 0.096, 0.1, 0.112], [0.13, 0.094, 0.098, 0.108]]
        : v3 ? [[0.338, 0.014, 0.03, 0.03, []], [0.324, 0.05, 0.075, 0.07, []], [0.298, 0.084, 0.1, 0.104, [...sym(0.75, 0.014, 0.25), ...sym(1.9, 0.01, 0.3)]],
            [0.262, 0.1, 0.112, 0.126, [...sym(1.25, 0.016, 0.25), ...sym(2.3, 0.012, 0.3)]], [0.21, 0.106, 0.104, 0.126, []], [0.135, 0.1, 0.1, 0.096, []]]   // (v3, 2026-11-27, "the same kind of hair as the reference": fuller behind; no quiff — 'he looks like Elvis')   // (v3, 2026-11-27, after the sheet's outline: a peaked crown, the widest at the temples, tufts breaking the silhouette)   // (low on top; full at the sides and back, round the skull)   // (swept back: volume over the brow, hugging the sides and the back)   // (to the nape, round the back and sides)   // (male: volume on top, swept up at the front)
        : [[0.322, 0.03, 0.045, 0.035], [0.31, 0.082, 0.094, 0.088], [0.282, 0.104, 0.108, 0.112], [0.24, 0.108, 0.108, 0.12], [0.19, 0.106, 0.104, 0.118], [0.135, 0.1, 0.1, 0.09]];   // (low on top; full at the sides and back, round the skull)   // (swept back: volume over the brow, hugging the sides and the back)   // (to the nape, round the back and sides)   // (male: volume on top, swept up at the front)
    const HL = F ? 0.25 : v3 ? 0.248 : 0.262;   // the hairline's height in front: every hair ring's front rises to it (the forehead and brows show)
    const front = (y, last) => th => { const c = Math.cos(th); return c > 0 ? Math.pow(c, 0.8) * Math.max(0, HL - y) * (F || !v3 ? 1 : 1 - 0.3 * Math.exp(-((th / 0.22) ** 2))) : last ? c * (F ? 0 : 0.05) : 0; };
    const earLift = (y, last) => th => (!F && last ? (v3 ? Math.pow(Math.abs(Math.sin(th)), 2) * 0.06 : Math.pow(Math.abs(Math.sin(th)), 6) * 0.055) : 0);   // the male's cut clears the ears
    if (!BALD) sk.loft(HR.map(([y, w, df, db, tufts = []], i) => ({ c: V(head, 0, y * hk, 0.0), shape: profile((w + 0.01) * hk, (df + 0.006) * hk, (db + 0.012) * hk, tufts.map(t => ({ ...t, amp: t.amp * hk }))), w: [[head, 1]], col: HAIR, dy: (th => (front(y, i === HR.length - 1)(th) + earLift(y, i === HR.length - 1)(th)) * hk) })), { seg: F ? 12 : v3 ? 9 : 12, mat: 'double', capStart: true });   /* (v3 male: tufts, 9 sides — bigger facets, as the reference's; her hair keeps 12) */
    if (v3 && !F && !BALD) {   // (v3, after the reference) the male's sideburns before the ears; the nape cut in points
        const P = (x, y, z) => ({ p: V(head, x * hk, y * hk, z * hk), w: [[head, 1]] });
        for (const s of [1, -1]) {
            const c = V(head, 0, 0.18 * hk, 0.0);
            sk.poly([P(s * 0.1, 0.226, 0.03), P(s * 0.102, 0.226, 0.004), P(s * 0.098, 0.176, 0.006), P(s * 0.097, 0.172, 0.022)], HAIR, c);   // (a thin strip before the ear)
        }
        const rx = 0.112, rz = 0.11, c = V(head, 0, 0.12 * hk, 0);
        for (let k = -2; k <= 2; k++) {   // five points round the back, the middle ones longest
            const a0 = Math.PI + (k - 0.5) * 0.3, a1 = a0 + 0.3, am = (a0 + a1) / 2, ring = a => [Math.sin(a) * rx, 0.135 + Math.cos(a) * 0.05 + (Math.abs(Math.sin(a)) > 0.5 ? 0.03 : 0), Math.cos(a) * rz];
            const [x0, y0, z0] = ring(a0), [x1, y1, z1] = ring(a1), [xm, ym, zm] = ring(am), len = 0.04 - Math.abs(k) * 0.007;
            sk.poly([P(x0, y0, z0), P(x1, y1, z1), P(xm * 1.04, ym - len, zm * 1.04)], HAIR, c);
        }
    }   // (a touch bigger than the skull all round: it never pokes through)   // (capped at the crown: 2026-11-26, "an empty spot on top")
    if (false) for (const [x, len] of [[-0.055, 0.1], [0, 0.11], [0.055, 0.1]]) {   // (the tufts read as horns: gone)   // three big locks swept back over the crown
        sk.loft([
            { c: V(head, x * hk, 0.328 * hk, 0.075 * hk), rx: 0.035 * hk, rz: 0.012, w: [[head, 1]], col: HAIR },
            { c: V(head, x * 1.15 * hk, 0.338 * hk, (0.07 - len * 0.6) * hk), rx: 0.03 * hk, rz: 0.012, w: [[head, 1]], col: HAIR },
            { c: V(head, x * 1.3 * hk, 0.325 * hk, (0.07 - len) * hk), rx: 0.004, rz: 0.004, w: [[head, 1]], col: HAIR },
        ], { seg: 4, axis: 'z', cap: true });
    }
    if (F && !BALD) for (const s of [-1, 1]) {   // a centre parting; strands down each side of the face to the jaw, over the ears
        sk.loft([
            { c: V(head, s * 0.07 * hk, 0.25 * hk, 0.055 * hk), rx: 0.03 * hk, rz: 0.018, w: [[head, 1]], col: HAIR },
            { c: V(head, s * 0.09 * hk, 0.17 * hk, (v3 ? 0.05 : 0.03) * hk), rx: 0.022 * hk, rz: v3 ? 0.02 : 0.03, w: [[head, 1]], col: HAIR },
            { c: V(head, s * 0.085 * hk, 0.08 * hk, 0.02 * hk), rx: 0.016 * hk, rz: 0.022, w: [[head, 1]], col: HAIR },
            { c: V(head, s * 0.078 * hk, 0.04 * hk, 0.02 * hk), rx: 0.004, rz: 0.006, w: [[head, 1]], col: HAIR },
        ], { seg: 5, cap: true });
    }
    const extraOut = dry ? null : outfit?.extra?.({ sk, V, root, createSkin, body, hips, spine, head, arms, legs, hk, F, onLate: ctx.onLate ?? (() => {}) });   // the outfit's own pieces (may return { update } for pieces of their own that move, e.g. a coat's tails)
    if (dry) return { points: sk.build().points, bones };   // (the first passes: the map only)
    yield 'faces';   /* (the faces made: built next frame) */
    const mesh = sk.build(); mesh.userData.editSex = F ? 'female' : 'male';
    { const G = RACES[ctx.look?.body?.race]?.glow; if (G) for (const m of [].concat(mesh.material)) { m.emissive = new THREE.Color(G.color); m.emissiveIntensity = G.k * 1.4; } }   // (an Aurorian's light, a Nythorian's shade) mesh.name = F ? 'base_female' : 'base_male';
    // (2026-12-02, TODO §2: the v2 hair and beard set) the long hair, the braids and the beards are pieces of their own —
    // each shaped in its layer (hair_v2_<style>, beard_v2_<style>), merged into the body in the game like the garments
    const hairChains = [], hairPieces = [], STYLE = ctx.look?.hair?.style ?? 'short', BEARD = ctx.look?.facialHair?.style ?? 'none', BEARD_C = ctx.look?.facialHair?.color ?? HAIR;
    mesh.userData.hairColor = BALD ? null : new THREE.Color(HAIR);   // (the point editor tells the hair's points by it: Show › Hair)
    // ---- the eyes and brows (2026-11-23: "real small eyes with a pupil, not just dots"): flat faceted pieces laid on the face —
    // an almond white, the iris (the look's eye colour), a black pupil, a tiny highlight, a dark upper lash line; brows of the
    // hair's colour, thick at the inner end, arching, thinning toward the temple. Each point is projected onto the head as
    // built (the point editor's edits applied), so they sit on the visible face whatever shape it is given.
    if (!WOLF) {
        // (the probe: the head's faces only — those with a point on the head bone (2); 2026-11-26, a third of the rays' cost)
        const pg = (() => {
            const g = mesh.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, keep = [];
            const onHead = v => { for (let n = 0; n < 4; n++) if (si.getComponent(v, n) === 2 && sw.getComponent(v, n) > 0.3) return true; return false; };
            for (let v = 0; v < pos.count; v += 3) if (onHead(v) || onHead(v + 1) || onHead(v + 2)) for (let n = 0; n < 3; n++) keep.push(pos.getX(v + n), pos.getY(v + n), pos.getZ(v + n));
            return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
        })();
        const probe = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), rc = new THREE.Raycaster();
        // (2026-12-10) the face's rays are all parallel (along the head's forward axis): its triangles bucketed once in a grid
        // across that axis, each ray tests only its own cell — the nearest hit as the raycaster gives it, ~40× fewer tests
        // (a third of a villager's build went to these rays)
        const fastCast = makeCaster(pg.attributes.position.array);
        const fs = createSkin(root, [head]), centre = V(head, 0, 0.17 * hk, 0), dir = new THREE.Vector3();
        const P = (x, y, lift) => {   // (x, y) head-local, before the head's scale; lift: how far off the surface
            const a = V(head, x * hk, y * hk, 0.3 * hk), b = V(head, x * hk, y * hk, 0);
            dir.copy(b).sub(a).normalize();
            const hit = fastCast(a, dir);
            return { p: hit ? hit.point.clone().addScaledVector(dir, -lift) : b, w: [[head, 1]] };
        };
        const FACE = ctx.look?.face ?? {};
        const iris = ctx.look?.face?.eyes ?? '#5a3b22', lash = new THREE.Color(HAIR).multiplyScalar(0.55).getStyle(), browCol = new THREE.Color(HAIR).getStyle();
        const FL = faceOf(ctx, sex), ES = FL.eyeS, BS = FL.browS;   /* (the layers' "@face") */
        const EX = 0.036 + FL.eyeX, EY = 0.182 + FL.eyeY;
        for (const s of [-1, 1]) {
            const ring = (cx, cy, rx, ry, n, lift, almond = false) => Array.from({ length: n }, (_, i) => {
                const a = (i / n) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
                return P(s * (cx + c * rx), cy + sn * ry * (almond && sn < 0 ? 0.8 : 1) + (almond ? 0.0008 * c : 0), lift);   // (almond: the lower lid flatter, the outer corner a touch higher)
            });
            fs.poly(ring(EX, EY, 0.0162 * ES, 0.0066 * ES, 12, 0.0012, true), '#efe9df', centre);              // the white
            fs.poly(ring(EX - 0.0008 * ES, EY - 0.0003 * ES, 0.006 * ES, 0.006 * ES, 10, 0.002), iris, centre);          // the iris
            fs.poly(ring(EX - 0.0008 * ES, EY - 0.0003 * ES, 0.0027 * ES, 0.0027 * ES, 8, 0.0027), '#0c0a0a', centre);   // the pupil
            fs.poly(ring(EX + 0.0012 * ES, EY + 0.002 * ES, 0.0011 * ES, 0.0011 * ES, 5, 0.0032), '#ffffff', centre);    // a highlight
            // the upper lash line: a thin dark band along the white's top edge
            const arc = Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (0.04 + 0.92 * (i / 6)); return [EX + Math.cos(a) * 0.0172 * ES, EY + (Math.sin(a) * 0.007 + 0.0008 * Math.cos(a)) * ES]; });
            for (let i = 0; i < arc.length - 1; i++) {
                const [x0, y0] = arc[i], [x1, y1] = arc[i + 1], t = 0.0016 * Math.sqrt(ES);
                fs.poly([P(s * x0, y0, 0.0024), P(s * x1, y1, 0.0024), P(s * x1, y1 + t, 0.0024), P(s * x0, y0 + t, 0.0024)], lash, centre);
            }
            // the brow: inner end low and thick, a gentle arch, the outer end thin — on the ridge, well above the eye
            const B = [[0.011, 0.2, 0.0075], [0.022, 0.2035, 0.0074], [0.034, 0.2065, 0.0068], [0.046, 0.2075, 0.0056], [0.056, 0.2055, 0.004], [0.065, 0.201, 0.0018]]
                .map(([x, y, t]) => [0.038 + (x - 0.038) * BS + FL.browX, 0.204 + (y - 0.204) * BS + FL.browY, t * BS]);   /* (sized round its middle, then moved) */
            const BK = { thick: 1.6, thin: 0.55, none: 0 }[FACE.brows] ?? 1;   // (2026-12-06: the Forge's brows)
            for (let i = 0; i < B.length - 1 && BK > 0; i++) {
                const [x0, y0, t0b] = B[i], [x1, y1, t1b] = B[i + 1], t0 = t0b * BK, t1 = t1b * BK;
                fs.poly([P(s * x0, y0, 0.0016), P(s * x1, y1, 0.0016), P(s * x1, y1 + t1, 0.0016), P(s * x0, y0 + t0, 0.0016)], browCol, centre);
            }
        }
        // face paint and tattoos (2026-11-26, Seraphina Rebel): an outfit's own marks laid on the face as the eyes are — P(x, y,
        // lift) head-local (before the head's scale); a lift under the eyes' (0.0012) puts paint behind them
        outfit?.facePaint?.({ P, poly: (pts, col) => fs.poly(pts, col, centre), EX, EY, MY: 0.098 + FL.mouthY, MW: (F ? 0.019 : 0.022) * FL.mouthW });
        // (2026-12-06, TODO §4 "brows, scars, eye glow, age lines") the Forge's face: lines of age, a scar — bands laid on the face
        const line = (pts, w, col, lift) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2; fs.poly([P(x0 - nx, y0 - ny, lift), P(x1 - nx, y1 - ny, lift), P(x1 + nx, y1 + ny, lift), P(x0 + nx, y0 + ny, lift)], col, centre); } };
        const AGE = { lines: 1, deep: 2 }[FACE.age] ?? 0;
        if (AGE) {
            const crease = new THREE.Color(skin).multiplyScalar(AGE > 1 ? 0.7 : 0.8).getStyle(), w = AGE > 1 ? 0.0016 : 0.0011;
            for (const s of [-1, 1]) {
                for (const [dy, dx2] of [[0.004, 0.012], [0, 0.014], [-0.004, 0.012]]) line([[s * (EX + 0.019), EY + dy * 0.3], [s * (EX + 0.019 + dx2 * 0.7), EY + dy * 1.6]], w, crease, 0.0011);   // crow's feet
                line([[s * 0.021, 0.128], [s * 0.03, 0.112], [s * 0.031, 0.099]], w * 1.2, crease, 0.0011);   // from the nose's wing to the mouth's corner
                if (AGE > 1) line([[s * (EX - 0.012), EY - 0.012], [s * EX, EY - 0.0145], [s * (EX + 0.012), EY - 0.012]], w, crease, 0.0011);   // under the eyes
            }
            for (let k = 0; k < (AGE > 1 ? 3 : 2); k++) { const y = 0.222 + k * 0.009; line([[-0.04, y], [-0.015, y + 0.002], [0.015, y + 0.002], [0.04, y]], w, crease, 0.0011); }   // the forehead
        }
        const SCAR = FACE.scar ?? 'none';
        if (SCAR !== 'none') {
            const pale = new THREE.Color(skin).lerp(new THREE.Color('#e8c8c0'), 0.55).multiplyScalar(1.05).getStyle(), wS = 0.0028;
            if (SCAR === 'eye') { line([[0.03, 0.222], [0.04, 0.199]], wS, pale, 0.0019); line([[0.043, 0.168], [0.05, 0.146], [0.054, 0.132]], wS, pale, 0.0019); }   // through the brow, over the eye, down the cheek
            if (SCAR === 'cheek') line([[-0.07, 0.15], [-0.05, 0.138], [-0.03, 0.128]], wS * 1.1, pale, 0.0019);
            if (SCAR === 'lip') line([[0.012, 0.122], [0.009, 0.104], [0.006, 0.086]], wS * 0.9, pale, 0.0019);
            if (SCAR === 'cross') { line([[-0.055, 0.17], [-0.025, 0.135]], wS, pale, 0.0019); line([[-0.06, 0.137], [-0.022, 0.165]], wS, pale, 0.0019); }
        }
        fs.build().userData.face = true;   // (the point editor shows it: Show › Eyes)
        // glowing eyes (the Forge's face), and the Fallen's Void-veins: their own unlit pieces
        const VEINS = RACES[ctx.look?.body?.race]?.veins;
        if (FACE.eyeGlow || VEINS) {
            const gs = createSkin(root, [head]);
            if (FACE.eyeGlow) for (const s of [-1, 1]) gs.poly(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return P(s * (EX + (-0.0008 + Math.cos(a) * 0.0066) * ES), EY + (-0.0003 + Math.sin(a) * 0.0062) * ES, 0.0034); }), iris, centre);
            if (VEINS) for (const s of [-1, 1]) {
                const vl = (pts, w) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2; gs.poly([P(s * (x0 - nx), y0 - ny, 0.001), P(s * (x1 - nx), y1 - ny, 0.001), P(s * (x1 + nx), y1 + ny, 0.001), P(s * (x0 + nx), y0 + ny, 0.001)], VEINS, centre); } };
                vl([[0.05, 0.165], [0.058, 0.145], [0.052, 0.125], [0.06, 0.105]], 0.0018); vl([[0.058, 0.145], [0.072, 0.135]], 0.0013);   // down the cheek from the eye
                vl([[0.02, 0.215], [0.03, 0.232], [0.024, 0.248]], 0.0014);   // up the brow
            }
            const gm = gs.build(), unlit = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
            gm.material = Array.isArray(gm.material) ? gm.material.map(() => unlit) : unlit; gm.userData.face = true; gm.castShadow = false;
        }
        // a garment's finish too fine for the torso's ring colours (2026-12-06: studs, embroidery): small pieces laid on the
        // body's front and back where the rays meet it, as the face's features are
        if (outfit?.decor) {
            const ds = createSkin(root, [hips, spine, head]), tc = V(body, 0, 1.3, 0), dv = new THREE.Vector3();
            const bodyCast = mesh.geometry.index ? (() => { const tp = new THREE.Mesh(mesh.geometry, probe.material); return (o, d) => { rc.set(o, d); return rc.intersectObject(tp, false)[0] ?? null; }; })() : makeCaster(mesh.geometry.attributes.position.array);   /* (2026-12-16: the decor's hundreds of rays — mail rows, quilting, rivets — were most of a dressed character's build: the Workshop felt slow) */
            const lay = (x, y, lift, back = false) => {
                const a = V(body, x, y, back ? -0.5 : 0.5), b = V(body, x, y, 0);
                dv.copy(b).sub(a).normalize();
                const hit = bodyCast(a, dv);
                return { p: hit ? hit.point.clone().addScaledVector(dv, -(lift + CLOTH_OFF)) : b, w: torsoW(y) };   /* (over the garment's shell) */
            };
            outfit.decor({ lay, poly: (pts, col) => ds.poly(pts, col, tc), F });
            ds.build().userData.garment = 'finish';
        }
        // the mouth (2026-11-23: "subtle, as the reference"): a slightly darker lip line, its corners turned down a hair, a
        // faint lower lip beneath it and a soft shadow under that — laid on the face the same way; its own mesh (Show › Mouth)
        const ms = createSkin(root, [head]), tone = (k, warm = 0) => new THREE.Color(skin).multiplyScalar(k).lerp(new THREE.Color('#b0645a'), warm).getStyle();
        const FM = faceOf(ctx, sex), MY = 0.098 + FM.mouthY, MW = (F ? 0.019 : 0.022) * FM.mouthW, MH = FM.mouthH;   /* (the layers' "@face") */
        const band = (pts, col, lift) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0a, t0a] = pts[i], [x1, y1a, t1a] = pts[i + 1], y0 = MY + (y0a - MY) * MH, y1 = MY + (y1a - MY) * MH, t0 = t0a * MH, t1 = t1a * MH; ms.poly([P(x0, y0, lift), P(x1, y1, lift), P(x1, y1 + t1, lift), P(x0, y0 + t0, lift)], col, centre); } };
        const across = (w, f) => Array.from({ length: 7 }, (_, i) => { const u = (i / 6) * 2 - 1; return f(u * w, u); });
        band(across(MW * 0.72, (x, u) => [x, MY - 0.0075 + 0.0012 * u * u, 0.0055 * (1 - 0.5 * u * u)]), tone(0.9), 0.0008);                 // the shadow under the lower lip
        band(across(MW * 0.75, (x, u) => [x, MY - 0.0052 - 0.0006 * u * u, 0.005 * (1 - 0.6 * u * u)]), tone(F ? 0.9 : 0.92, F ? 0.22 : 0.1), 0.0011);   // the lower lip
        if (!FM.noMouth) {
            band(across(MW, (x, u) => [x, MY - 0.0012 * u * u - 0.0009, 0.0022 * (1 - 0.35 * u * u)]), tone(0.5, 0.12), 0.0015);   // (darker: 2026-11-23, "more visible")                  // the lip line
            ms.build().userData.mouth = true;
        }
        // the beards, laid on the face as the mouth is (a grid of cells projected onto it, lifted: stubble a shadow, a full
        // beard thickest at the chin), the mouth and the cheeks left bare — a piece of its own (beard_v2_<style>)
        // (0.66 P5) the long beards: the beard's patch on the face, and below the chin a volume of its own (layer beard_v2_<style>)
        const LONGB = ['full_beard', 'forked_beard', 'braided_beard'].includes(BEARD), KIND = LONGB || BEARD === 'boxed_beard' ? 'beard' : BEARD === 'long_moustache' ? 'moustache' : BEARD;
        if (!F && ['stubble', 'beard', 'moustache', 'goatee', 'muttonchops', 'chinstrap', 'full_beard', 'forked_beard', 'braided_beard', 'boxed_beard', 'long_moustache'].includes(BEARD)) {
            const PH = (x, y, lift) => { const a = V(head, x * hk, y * hk, 0.3 * hk), b = V(head, x * hk, y * hk, 0); dir.copy(b).sub(a).normalize(); const hit = fastCast(a, dir); return hit ? { p: hit.point.clone().addScaledVector(dir, -lift), w: [[head, 1]] } : null; };
            const mask = (x, y) => {
                const ax = Math.abs(x), BEARD = KIND;   /* (the new beards: the patch of the one they grow from) */
                if (BEARD === 'moustache') return y > 0.101 && y < 0.119 && ax < 0.042 - (y - 0.101) * 0.5;
                if (BEARD === 'goatee') return (y > 0.03 && y < 0.088 && ax < 0.03) || (y > 0.101 && y < 0.117 && ax < 0.032);
                if (BEARD === 'muttonchops') return (ax > 0.046 && ax < 0.088 && y > 0.07 && y < Math.min(0.17, 0.12 + (ax - 0.045) * 1.1)) || (y > 0.101 && y < 0.117 && ax < 0.05);   // (2026-12-06) the cheeks and a moustache joining them, the chin bare
                if (BEARD === 'chinstrap') return (ax > 0.07 && ax < 0.088 && y > 0.05 && y < 0.17) || (y > 0.03 && y < 0.05 && ax < 0.088);   // a thin line along the jaw
                const top = ax < 0.045 ? 0.12 : Math.min(0.17, 0.12 + (ax - 0.045) * 1.1);   // (the sideburns rising to the ears)
                return y > 0.03 && y < top && ax < 0.088 && !(y > MY - 0.012 * MH && y < MY + 0.005 * MH && ax < 0.027 * FM.mouthW);   // (the mouth bare)
            };
            const lift = (x, y) => (BEARD === 'boxed_beard' ? 0.009 + Math.max(0, 0.08 - y) * 0.06 : LONGB ? 0.006 + Math.max(0, 0.1 - y) * 0.2 : BEARD === 'long_moustache' ? 0.005 : BEARD === 'stubble' ? 0.0016 : BEARD === 'chinstrap' ? 0.0035 : BEARD === 'muttonchops' ? 0.005 : BEARD === 'moustache' ? 0.004 + 0.003 * Math.max(0, 1 - Math.abs(x) / 0.042) : 0.0035 + Math.max(0, 0.1 - y) * (BEARD === 'beard' ? 0.24 : 0.16));
            const N = 0.0065, I0 = -14, I1 = 14, J0 = 4, J1 = 27, stubbleC = new THREE.Color(skin).lerp(new THREE.Color(BEARD_C), 0.42).getStyle();   // (stubble: a shadow — the skin darkened toward the hair's colour)   // (cells by index: neighbours share their corners exactly)
            const gen = ({ edits = null, dry = false, topo = null } = {}) => {
                const bs = createSkin(root, [head], { edits, dry, topo }); bs.section('beard');
                const at = new Map(), corner = (i, j) => { const k = `${i},${j}`; if (!at.has(k)) at.set(k, PH(i * N, j * N, lift(i * N, j * N))); return at.get(k); };
                for (let i = I0; i < I1; i++) for (let j = J0; j < J1; j++) {
                    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
                    if (!c.every(([a, b2]) => mask(a * N, b2 * N))) continue;
                    const pts = c.map(([a, b2]) => corner(a, b2)); if (pts.some(q => !q)) continue;
                    bs.poly(pts, BEARD === 'stubble' ? stubbleC : BEARD_C, centre);
                }
                const chin = PH(0, 0.04, 0.004)?.p;
                if (chin && LONGB) {   // below the chin: the fall of the beard (rings narrowing down to its end), forked or braided
                    const at2 = (x, dy, dz) => new THREE.Vector3(chin.x + x * hk, chin.y + dy * hk, chin.z + dz * hk), W = [[head, 1]];
                    if (BEARD === 'full_beard') bs.loft([[0.035, 0.064, 0.045, -0.04], [-0.005, 0.066, 0.05, -0.022], [-0.05, 0.056, 0.046, -0.012], [-0.1, 0.042, 0.036, -0.004], [-0.15, 0.026, 0.024, 0.002], [-0.185, 0.008, 0.008, 0.006]]
                        .map(([dy, rx, rz, dz]) => ({ c: at2(0, dy, dz), rx: rx * hk, rz: rz * hk, w: W, col: BEARD_C })), { seg: 10, mat: 'double', capStart: true });
                    if (BEARD === 'forked_beard') {
                        bs.loft([[0.035, 0.062, 0.045, -0.04], [-0.01, 0.062, 0.046, -0.02], [-0.05, 0.05, 0.038, -0.012]].map(([dy, rx, rz, dz]) => ({ c: at2(0, dy, dz), rx: rx * hk, rz: rz * hk, w: W, col: BEARD_C })), { seg: 10, mat: 'double', capStart: true });
                        for (const sd of [-1, 1]) bs.tube([[0.02, -0.045, -0.012, 0.03], [0.028, -0.085, -0.006, 0.025], [0.036, -0.12, 0.0, 0.016], [0.042, -0.145, 0.004, 0.005]].map(([x, dy, dz, r]) => ({ c: at2(sd * x, dy, dz), r: r * hk, w: W, col: BEARD_C })), { seg: 6, mat: 'double' });
                    }
                    if (BEARD === 'braided_beard') {
                        bs.loft([[0.03, 0.074, 0.048, -0.035], [-0.02, 0.06, 0.042, -0.018], [-0.05, 0.03, 0.026, -0.01]].map(([dy, rx, rz, dz]) => ({ c: at2(0, dy, dz), rx: rx * hk, rz: rz * hk, w: W, col: BEARD_C })), { seg: 10, mat: 'double', capStart: true });
                        bs.tube(Array.from({ length: 8 }, (_, i) => ({ c: at2(0, -0.05 - i * 0.024, -0.008 + i * 0.002), r: (i % 2 ? 0.014 : 0.019) * hk * (i === 7 ? 0.45 : 1), w: W, col: BEARD_C })), { seg: 6, mat: 'double' });
                        bs.tube([{ c: at2(0, -0.2, -0.004), r: 0.012 * hk, w: W, col: '#b08a4a' }, { c: at2(0, -0.218, -0.003), r: 0.012 * hk, w: W, col: '#b08a4a' }], { seg: 6, mat: 'double' });   /* (a bronze ring on the braid) */
                    }
                }
                if (BEARD === 'long_moustache') for (const sd of [-1, 1]) {   // the moustache's ends drooping past the chin
                    const m0 = PH(sd * 0.03, 0.105, 0.005)?.p; if (!m0) continue;
                    const at3 = (x, dy, dz) => new THREE.Vector3(m0.x + sd * x * hk, m0.y + dy * hk, m0.z + dz * hk);
                    bs.tube([[0, 0, 0, 0.007], [0.01, -0.02, -0.003, 0.006], [0.014, -0.05, -0.004, 0.005], [0.014, -0.08, -0.003, 0.002]].map(([x, dy, dz, r]) => ({ c: at3(x, dy, dz), r: r * hk, w: [[head, 1]], col: BEARD_C })), { seg: 5, mat: 'double' });
                }
                return dry ? { points: bs.build().points, bones: [head] } : { mesh: bs.build() };
            };
            const out = buildLayered(root, `beard_v2_${BEARD}`, gen, `beard_v2_${BEARD}`);
            if (out?.mesh) { out.mesh.userData.garment = 'beard'; hairPieces.push(out.mesh); }
        }
    }
    /* (the camisole's straps, fixed boxes that floated off the sculpted body: removed 2026-12-13, the user) */

    // (2026-12-06) a bun at the back of the head, or a topknot on the crown: a wound knot of hair, a band round its foot
    if (!BALD && (STYLE === 'bun' || STYLE === 'topknot')) {
        const hm = new THREE.MeshStandardMaterial({ color: HAIR, flatShading: true, roughness: 0.7 }), top = STYLE === 'topknot';
        const g = new THREE.Group(); g.position.set(0, (top ? 0.34 : 0.22) * hk * HV, top ? -0.01 : -0.115 * hk); head.add(g);
        const knot = new THREE.Mesh(new THREE.DodecahedronGeometry(top ? 0.038 : 0.05, 1), hm); knot.scale.set(1, top ? 1.15 : 0.9, top ? 1 : 0.85); knot.position.set(0, top ? 0.03 : 0, top ? 0 : -0.012); knot.castShadow = true; knot.userData.keep = knot.userData.v2 = true; g.add(knot);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(top ? 0.022 : 0.03, top ? 0.026 : 0.034, 0.016, 7), new THREE.MeshStandardMaterial({ color: '#2a2a30', flatShading: true })); band.userData.keep = band.userData.v2 = true;
        if (!top) band.rotation.x = Math.PI / 2; band.position.z = top ? 0 : 0.03; g.add(band);
    }
    // the ponytail (female): a rigid chain from the crown, swinging
    const tail = [];
    if (TAIL) {   // (a ponytail for him too; long hair and braids instead of it) — its tie; the tail itself is in the body's mesh (above)
        let tp = new THREE.Group(); tp.position.set(0, 0.315 * hk * HV, -0.035); head.add(tp);   // (high on the crown)
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.03, 6), new THREE.MeshStandardMaterial({ color: '#2a2a30', flatShading: true })); band.userData.keep = band.userData.v2 = true; tp.add(band);
    }
    // long hair (a fall down the back, locks over the shoulders) and braids (two plaits over the shoulders), on the head and
    // then the spine — pieces of their own (hair_v2_<style>)
    if (!BALD && (STYLE === 'long' || STYLE === 'braids')) {
        const Hy = y => y * hk * (y > 0.1 ? HV : 1);
        const Wt = y => (y > 0.12 ? [[head, 1]] : y > 0.0 ? [[head, 0.5], [spine, 0.5]] : [[spine, 1]]);
        // (2026-12-16, the user: long hair "going through the bodies … should act like the whip") the fall down the back hangs
        // on a chain of joints from the nape, swung by cloth.js and kept off the back and shoulders (character.js); the
        // points are the same (their keys and the layer's edits unchanged), only what moves them
        const LV = [0.12, 0.02, -0.1, -0.22, -0.36], chain = [];
        if (STYLE === 'long' && !WOLF) { let par = head; for (let k = 0; k < LV.length - 1; k++) { const b = new THREE.Group(); b.name = `hair_chain_${k}`; if (k === 0) b.position.set(0, Hy(LV[0]), -0.01 * hk); else b.position.set(0, Hy(LV[k]) - Hy(LV[k - 1]), 0); par.add(b); chain.push(b); par = b; } }
        const Wc = y => {   /* (the back's fall: the head above the nape, then shared between the two joints it lies between) */
            if (!chain.length) return Wt(y);
            if (y >= LV[0]) return [[head, 1]];
            for (let k = 0; k < chain.length - 1; k++) if (y >= LV[k + 1]) { const t = (LV[k] - y) / (LV[k] - LV[k + 1]); return [[chain[k], 1 - t], [chain[k + 1], t]].filter(([, w]) => w > 1e-3); }
            return [[chain.at(-1), 1]];
        };
        if (chain.length) hairChains.push({ bones: chain, tip: new THREE.Vector3(0, Hy(LV.at(-1)) - Hy(LV.at(-2)), 0), thick: 0.15 * hk });
        const bones2 = [head, spine, ...chain];
        const gen = ({ edits = null, dry = false, topo = null } = {}) => {
            const hs = createSkin(root, bones2, { edits, dry, topo }); hs.section('hair');
            if (STYLE === 'long') {
                const R = [[0.27, 0.112, 0.12], [0.2, 0.122, 0.132], [0.12, 0.126, 0.137], [0.04, 0.13, 0.142], [-0.06, 0.142, 0.16], [-0.16, 0.148, 0.166], [-0.26, 0.14, 0.158], [-0.32, 0.11, 0.135]];
                hs.loft(R.map(([y, rx, rz]) => ({ c: hs.at(head, 0, Hy(y), -0.01 * hk), rx: rx * hk, rz: rz * hk, w: Wc(y), col: HAIR })), { seg: 12, from: Math.PI * 0.55, to: Math.PI * 1.45, mat: 'double' });
                for (const s2 of [-1, 1]) hs.tube([[0.2, 0.1, 0.035], [0.1, 0.116, 0.045], [0.0, 0.122, 0.055], [-0.1, 0.126, 0.065], [-0.18, 0.12, 0.07]].map(([y, x, z], i) => ({ c: hs.at(head, s2 * x * hk, Hy(y), z * hk), r: (0.03 - i * 0.004) * hk, rz: 0.018 * hk, w: Wt(y), col: HAIR })), { seg: 6, mat: 'double' });
            } else {
                for (const s2 of [-1, 1]) hs.tube([[0.16, 0.095, -0.05], [0.06, 0.115, -0.02], [-0.04, 0.125, 0.02], [-0.12, 0.125, 0.06], [-0.2, 0.12, 0.08], [-0.28, 0.115, 0.09], [-0.33, 0.11, 0.09]].map(([y, x, z], i) => ({ c: hs.at(head, s2 * x * hk, Hy(y), z * hk), r: (i % 2 ? 0.02 : 0.026) * hk * (i === 6 ? 0.4 : 1), w: Wt(y), col: HAIR })), { seg: 6, mat: 'double' });
            }
            return dry ? { points: hs.build().points, bones: bones2 } : { mesh: hs.build() };
        };
        const out = buildLayered(root, `hair_v2_${STYLE}`, gen, `hair_v2_${STYLE}`);
        if (out?.mesh) { out.mesh.userData.garment = 'hair'; hairPieces.push(out.mesh); }
    }
    // (0.66 Raiment P4) more hair: each a piece of its own over the cap (or on the shaved head), so the cap's sculpted
    // points never move. Rigid pieces are merged into one mesh each (one draw), the flowing ones are skins (layers hair_v2_<style>).
    const HSTYLE = ctx.look?.hair?.style ?? 'short', Hy2 = y => y * hk * (y > 0.1 ? HV : 1);
    const hairMat = () => new THREE.MeshStandardMaterial({ color: HAIR, flatShading: true, roughness: 0.75 });
    const rigidHair = (geos, parent = head) => { if (!geos.length) return; const m = new THREE.Mesh(mergeGeometries(geos.map(g => (g.index ? g.toNonIndexed() : g))), hairMat()); m.castShadow = true; m.userData.keep = m.userData.v2 = true; parent.add(m); return m; };
    const placed = (geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => geo.scale(sx, sy, sz).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    const Yc = y => y * hk;   /* (the cap's rings: y × hk, no HV) */
    const shell = (az, el, k = 1, y0 = Yc(0.2)) => [Math.sin(az) * Math.cos(el) * 0.122 * hk * k, y0 + Math.sin(el) * 0.13 * hk * k, -0.006 + Math.cos(az) * Math.cos(el) * 0.128 * hk * k];   /* (a point on the cap's outside) */
    if (!WOLF && HSTYLE === 'curly' && !BALD) {   // tight curls all over the crown and down the back, the face clear
        const g = []; let n = 0;
        for (let el = 0.05; el < 1.45; el += 0.2) for (let az = 0; az < Math.PI * 2; az += 0.42 / Math.max(0.35, Math.cos(el))) {
            if (Math.cos(az) > 0.25 && Math.sin(el) < 0.72) continue;   /* (the brow and the face) */
            const [x, y, z] = shell(az, el, 1.0, Hy2(0.2)), r = (0.024 + ((n++ * 7) % 5) * 0.003) * hk;
            g.push(placed(new THREE.IcosahedronGeometry(r, 0), x, y, z, n, n * 0.7, 0));
        }
        for (let az = Math.PI * 0.55; az < Math.PI * 1.46; az += 0.3) { const [x, , z] = shell(az, 0, 1.0); g.push(placed(new THREE.IcosahedronGeometry(0.024 * hk, 0), x, Hy2(0.13), z)); }   /* (the nape) */
        rigidHair(g);
    }
    if (!WOLF && HSTYLE === 'crown_braid' && !BALD) {   // a plait wound round the head like a crown, above the brow
        const g = []; for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2, [x, y, z] = shell(a, 0.42, 1.03); g.push(placed(new THREE.DodecahedronGeometry(0.019 * hk, 0), x, y + (i % 2 ? 0.005 : -0.005) * hk, z, 0, a, i % 2 ? 0.6 : -0.6, 1.5, 0.7, 0.8)); }
        rigidHair(g);
    }
    if (!WOLF && HSTYLE === 'mohawk') {   // a crest from the brow to the nape, highest over the crown, the sides shaved
        const sh = new THREE.Shape(); const pts = [[0.07, 0.29], [0.02, 0.36], [-0.04, 0.39], [-0.1, 0.37], [-0.15, 0.3], [-0.16, 0.2], [-0.13, 0.14], [-0.1, 0.22], [-0.06, 0.29], [0.0, 0.31], [0.06, 0.27]];
        sh.moveTo(pts[0][0], pts[0][1]); for (const [a, b] of pts.slice(1)) sh.lineTo(a, b); sh.closePath();
        const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 1 });
        geo.translate(0, 0, -0.012).scale(1, 0.92, 0.6).rotateY(-Math.PI / 2).scale(hk, hk, hk);   /* (its profile drawn front to back: z forward) */
        rigidHair([geo]);
    }
    if (!WOLF && HSTYLE === 'undercut') {   // a cap of hair on top only, swept back; the sides shaved
        const gen = ({ edits = null, dry = false, topo = null } = {}) => {
            const hs = createSkin(root, [head], { edits, dry, topo }); hs.section('hair');
            const R = [[0.316, 0.03, 0.055, 0.04], [0.303, 0.082, 0.1, 0.09], [0.275, 0.106, 0.116, 0.116], [0.238, 0.113, 0.116, 0.124], [0.2, 0.112, 0.11, 0.12]];   /* (measured 2026-12-16: the bald skull's top is 0.299 here) */   /* (the cap's own rings, its top part, a touch fuller: the hair on top, the sides shaved) */
            hs.loft(R.map(([y, w, df, db]) => ({ c: hs.at(head, 0, Yc(y), 0), shape: profile(w * hk, df * hk, db * hk), w: [[head, 1]], col: HAIR, dy: th => { const c = Math.cos(th); return c > 0 ? Math.pow(c, 0.8) * Math.max(0, 0.262 - y) * hk : 0; } })), { seg: 12, mat: 'double', capStart: true });   /* (the hairline high in front, as the cap's) */
            return dry ? { points: hs.build().points, bones: [head] } : { mesh: hs.build() };
        };
        const out = buildLayered(root, `hair_v2_${HSTYLE}`, gen, `hair_v2_${HSTYLE}`); if (out?.mesh) { out.mesh.userData.garment = 'hair'; hairPieces.push(out.mesh); }
    }
    if (!WOLF && HSTYLE === 'top_tail') {   // a shaved head: the knot on the crown and a tail hanging from it down the back
        {
            const g = [placed(new THREE.DodecahedronGeometry(0.034 * hk, 0), 0, Yc(0.315), -0.03 * hk, 0, 0, 0, 1, 1.1, 1)];
            g.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.315, -0.03], [0, 0.3, -0.09], [0, 0.24, -0.135], [0, 0.14, -0.15], [0, 0.03, -0.14], [0, -0.06, -0.125]].map(([x, y, z]) => new THREE.Vector3(x, Yc(y), z * hk))), 10, 0.019 * hk, 6));   /* (one tail, falling from the knot down the back) */
            rigidHair(g);
        }
    }
    if (!WOLF && (HSTYLE === 'wavy' || HSTYLE === 'warrior_braids') && !BALD) {   // hair to the shoulders in waves; or the braids of a warrior
        const bones2 = [head, spine], Wt = y => (y > 0.12 ? [[head, 1]] : y > 0.0 ? [[head, 0.5], [spine, 0.5]] : [[spine, 1]]);
        const gen = ({ edits = null, dry = false, topo = null } = {}) => {
            const hs = createSkin(root, bones2, { edits, dry, topo }); hs.section('hair');
            if (HSTYLE === 'wavy') {
                const R = [[0.27, 0.116, 0.124], [0.2, 0.128, 0.136], [0.13, 0.136, 0.144], [0.06, 0.146, 0.15], [-0.01, 0.15, 0.152], [-0.05, 0.13, 0.13]];
                hs.loft(R.map(([y, rx, rz], i) => ({ c: hs.at(head, 0, Hy2(y), -0.01 * hk), shape: profile(rx * hk, rz * hk, rz * hk, [{ th: Math.PI * 0.7, amp: (i % 2 ? 0.012 : -0.01) * hk, wd: 0.3 }, { th: Math.PI * 1.3, amp: (i % 2 ? -0.01 : 0.012) * hk, wd: 0.3 }, { th: Math.PI, amp: (i % 2 ? 0.01 : -0.008) * hk, wd: 0.3 }]), w: Wt(y), col: HAIR })), { seg: 14, from: Math.PI * 0.42, to: Math.PI * 1.58, mat: 'double' });
            } else {
                const braid = (x0, z0, len, lean) => hs.tube(Array.from({ length: 7 }, (_, i) => { const y = 0.2 - i * len / 6; return { c: hs.at(head, x0 * hk + lean * i * 0.006, Hy2(y), (z0 + i * 0.012) * hk), r: (i % 2 ? 0.017 : 0.022) * hk * (i === 6 ? 0.5 : 1), w: Wt(y), col: HAIR }; }), { seg: 5, mat: 'double' });
                for (const sd of [-1, 1]) { braid(sd * 0.125, 0.04, 0.36, sd); braid(sd * 0.11, -0.07, 0.3, sd); }
                braid(0, -0.13, 0.42, 0);
            }
            return dry ? { points: hs.build().points, bones: bones2 } : { mesh: hs.build() };
        };
        const out = buildLayered(root, `hair_v2_${HSTYLE}`, gen, `hair_v2_${HSTYLE}`); if (out?.mesh) { out.mesh.userData.garment = 'hair'; hairPieces.push(out.mesh); }
    }
    // under a hood or a veil, the hair's fringe shows over the brow (the head is bald under it: the hood covers the rest)
    if (!WOLF && bald && ['hood', 'veil'].includes(ctx.look?.parts?.headgear?.id) && !['bald', 'mohawk', 'undercut', 'top_tail'].includes(HSTYLE)) {
        const g = []; for (let k = -2; k <= 2; k++) { const az = k * 0.24, [x, y, z] = shell(az, 0.5, 1.0); g.push(placed(new THREE.ConeGeometry(0.016 * hk, 0.04 * hk, 4), x, y - 0.012 * hk, z + 0.006 * hk, Math.PI + 0.3, az, k * 0.12, 1, 1, 0.4)); }
        rigidHair(g);
    }
    function update(a) {
        const { t, run = 0, amp = 0 } = a;
        extraOut?.update?.(a);
        tail.forEach((g, i) => { if (i) { g.rotation.x = g.userData.base + run * 0.12 + Math.sin(t * 2.1 + i * 0.7) * 0.04 * (1 + amp); g.rotation.z = Math.sin(t * 1.6 + i) * 0.03; } });
    }
    return { mesh, update, weapon: () => null, pieces: hairPieces, chains: hairChains, grip: gripOf(ctx, sex), armOut: ARM_OUT[shapeOf(ctx)] };
}
