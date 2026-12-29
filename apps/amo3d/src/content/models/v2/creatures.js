// (Every tube here is drawn from both sides — 2026-11-26: a tube's winding can face inward, and the bear's legs showed their
// inside: "we see the inside of its leg".)
// The creatures on v2 models (LAYERS_PLAN step 6, 2026-11-26: "mobs AND animals should get v2 models like the characters, and
// the Sculptor will let me fine-tune the models"): each kind's body is one continuous skinned mesh over its own joints (the
// groups its AI already animates — so the walk, the lunge and the bite are unchanged), its points keyed by where they sit in
// the build, and shaped by the kind's layer (models/v2/layers/<kind>.json, edited in the Sculptor) — the same machinery as
// the characters' (skin.js; buildBase's layer passes). The wolf first; the others kind by kind.
import * as THREE from 'three';
import { createSkin, applyPaint, stackPaint, applyFacing, stackFacing } from './skin.js';
import { SHAPES as SHAPES1, deer, wolf, markCoat, poseWing, foxJoints, foxLegs, foxMark, tools, mix } from './wild.js';
import { SHAPES2 } from './wild2.js';
import { LAYERS } from './base.js';

// The kind's layer turned into positions for this body, then the real build (as buildBase: a dry pass maps the points).
// gen({ edits, dry, topo }) builds the body with createSkin and returns { mesh } (or { points, bones } when dry).
// layer: the layer it is shaped by — a Library clone's own (its id; until it has one, its kind's)
const beast = out => { if (out?.mesh) out.mesh.userData.beast = true; return out; };   // (an animal's body: engine/softBeasts.js)
export function buildLayered(root, kind, gen, layer = kind) {
    if (!LAYERS[layer]) layer = kind;
    const L = LAYERS[layer] ?? {}, topo = Array.isArray(L['@topo']) ? L['@topo'] : null, edits = {};
    const keys = Object.keys(L).filter(k => k !== '@topo');
    if (keys.length) {
        const plain = gen({ dry: true, topo });
        root.updateMatrixWorld(true);
        const inv = root.matrixWorld.clone().invert(), M = plain.bones.map(b => new THREE.Matrix3().setFromMatrix4(inv.clone().multiply(b.matrixWorld)));
        const d = new THREE.Vector3();
        for (const [k, r] of plain.points) { const v = L[r.t]; if (!Array.isArray(v)) continue; d.set(v[0], v[1], v[2]).applyMatrix3(M[r.bone]); edits[k] = [r.p.x + d.x, r.p.y + d.y, r.p.z + d.z]; }
    }
    const out = gen({ edits, topo });
    if (out?.mesh) { applyPaint(out.mesh, stackPaint([L])); applyFacing(out.mesh, stackFacing([L])); }   // (its painted and turned faces)
    if (out?.mesh) { out.mesh.userData.editSex = layer; out.mesh.userData.layers = [layer]; out.mesh.name = `v2_${layer}`; }
    return out;
}

// The wolf: a long ribcage tapering to a tucked waist and the haunches, a neck rising into a wedge head with a long muzzle,
// upright ears, legs with a knee and a paw, a brush of a tail. d: buildWolf's joints { root, body, head, tail, legs[] }.
export function buildWolfV2(d, { fur = '#4c505a', belly = '#e0dcd4', dark = '#1c1a18', layer = 'wolf' } = {}) {
    const { root, body, head, tail, legs } = d;
    const bones = [body, head, tail, ...legs.flatMap(l => [l.upper, l.lower])];
    // (2026-12-26, the user: "don't mind my sculpted points on the wolf") the wolf drawn anew after its sheet (wild.js); its parts
    // have their own names, so the old layer's points rest unused in layers/wolf.json. The jackal and clones keep the first shape
    if (layer === 'wolf') {
        const pair = wolf.joints(d);
        const out = beast(buildLayered(root, 'wolf', ({ edits = null, dry = false, topo = null } = {}) => { root.updateMatrixWorld(true); const sk = createSkin(root, bones, { edits, dry, topo }); wolf.build(sk, d, { fur, pair }); return dry ? { points: sk.build().points, bones } : { mesh: sk.build() }; }, layer));
        if (out?.mesh) { markCoat(out.mesh, 1, wolf.mark({ fur })); applyPaint(out.mesh, out.mesh.userData.paint); }
        return out;
    }
    const gen = ({ edits = null, dry = false, topo = null } = {}) => {
        root.updateMatrixWorld(true);
        const sk = createSkin(root, bones, { edits, dry, topo }), V = (g, x, y, z) => sk.at(g, x, y, z);
        // the body, rump to chest, then up the neck into the head and out along the muzzle (rings upright, along z)
        sk.section('torso');
        const R = (g, x, y, z, rx, rz, w, col = fur) => ({ c: V(g, x, y, z), rx, rz, w, col });
        sk.loft([
            R(body, 0, 0.04, -0.47, 0.06, 0.07, [[body, 1]]),
            R(body, 0, 0.02, -0.4, 0.13, 0.15, [[body, 1]]),   // the haunches
            R(body, 0, 0.02, -0.28, 0.15, 0.17, [[body, 1]]),
            R(body, 0, 0.03, -0.08, 0.13, 0.14, [[body, 1]]),   // the waist, tucked up
            R(body, 0, 0.0, 0.12, 0.16, 0.19, [[body, 1]], fur),   // the ribs
            R(body, 0, 0.0, 0.3, 0.17, 0.21, [[body, 1]]),   // the chest
            R(body, 0, 0.07, 0.43, 0.12, 0.15, [[body, 0.7], [head, 0.3]]),   // the neck's root
            R(head, 0, -0.04, -0.07, 0.1, 0.11, [[body, 0.25], [head, 0.75]]),   // the neck
            R(head, 0, 0.0, 0.02, 0.105, 0.1, [[head, 1]]),   // the skull
            R(head, 0, -0.01, 0.1, 0.085, 0.08, [[head, 1]]),   // the cheeks
            R(head, 0, -0.03, 0.18, 0.055, 0.055, [[head, 1]]),   // the muzzle
            R(head, 0, -0.035, 0.27, 0.04, 0.04, [[head, 1]]),
            R(head, 0, -0.035, 0.31, 0.022, 0.024, [[head, 1]], dark),   // the nose
        ], { seg: 10, axis: 'z', mat: 'double', cap: true, capStart: true });
        // the ears: upright triangles, open to the front
        sk.section('ears');
        for (const s of [1, -1]) {
            // (2026-12-02, the user: "the wolf's ears are broken" — they were needles, 5 cm wide) a broad upright triangle with
            // thickness, opening to the front, its inside pale
            const P = (x, y, z) => ({ p: V(head, s * x, y, z), w: [[head, 1]] });
            const E = [[0.028, 0.06, 0.012], [0.1, 0.055, -0.03], [0.078, 0.18, -0.04], [0.05, 0.13, -0.004]];
            slab(sk, E.map(([x, y, z]) => P(x, y, z)), fur, 0.022);
            const m = E.reduce((a, q) => a.map((v, i) => v + q[i] / E.length), [0, 0, 0]);
            sk.poly(E.map(([x, y, z]) => P(m[0] + (x - m[0]) * 0.72, m[1] + (y - m[1]) * 0.72, m[2] + (z - m[2]) * 0.72 + 0.016)), '#b8aca2', V(head, s * 0.06, 0.11, -0.08));
        }
        // the legs: thigh or shoulder to the knee, the shank to the paw (the joints bend between)
        sk.section('legs');
        legs.forEach(({ upper, lower, front }) => {
            const hind = !front;   // (the hind legs: the big thigh — "the rear legs are usually larger")
            sk.tube([
                { c: V(upper, 0, 0.06, hind ? -0.02 : 0), r: hind ? 0.085 : 0.065, rz: hind ? 0.1 : 0.07, w: [[body, 0.6], [upper, 0.4]], col: fur },
                { c: V(upper, 0, -0.06, hind ? -0.035 : 0), r: hind ? 0.075 : 0.052, rz: hind ? 0.095 : 0.058, w: [[upper, 1]], col: fur },
                ...(hind ? [{ c: V(upper, 0, -0.15, -0.02), r: 0.055, rz: 0.068, w: [[upper, 1]], col: fur }] : []),
                { c: V(upper, 0, -0.24, 0), r: 0.042, w: [[upper, 1]], col: fur },
                { c: V(lower, 0, 0.0, 0), r: 0.036, w: [[upper, 0.5], [lower, 0.5]], col: fur },   // the knee
                { c: V(lower, 0, -0.2, 0), r: 0.028, w: [[lower, 1]], col: fur },
                { c: V(lower, 0, -0.28, 0.01), r: 0.03, rz: 0.036, w: [[lower, 1]], col: dark },   // the paw
                { c: V(lower, 0, -0.31, 0.03), r: 0.032, rz: 0.04, w: [[lower, 1]], col: dark },
            ], { seg: 6, cap: true, mat: 'double' });
        });
        // the tail: a brush hanging back and down
        sk.section('tail');
        sk.tube([
            { c: V(tail, 0, 0.0, 0.02), r: 0.05, w: [[body, 0.5], [tail, 0.5]], col: fur },
            { c: V(tail, 0, -0.07, -0.12), r: 0.065, w: [[tail, 1]], col: fur },
            { c: V(tail, 0, -0.17, -0.27), r: 0.055, w: [[tail, 1]], col: fur },
            { c: V(tail, 0, -0.25, -0.38), r: 0.03, w: [[tail, 1]], col: belly },
        ], { seg: 6, cap: true, mat: 'double' });
        if (dry) return { points: sk.build().points, bones };
        return { mesh: sk.build() };
    };
    return beast(buildLayered(root, 'wolf', gen, layer));
}

// The horse (2026-11-26, after the user's sheet docs/3d/creatures/horse_reference.jpg): a deep barrel, rounded
// hindquarters and a strong chest; an arched neck under a dark mane into a long head and tapered muzzle, upright ears;
// legs with a knee, a fetlock and dark hooves; a long full tail. The tack (saddle, bridle, reins, gold buckles) is not
// part of the body's shape: its own pieces on the same joints, as clothes dress the characters.
// d: buildHorse's joints { root, body, neck, head, tail, legs: [{ g, low }] }.
// (2026-12-26, the user: "the face.. the head..") the horse's head, half a ring at a time from the poll to the lips: the middle of
// the face, its edge, the cheekbone, the cheek, the edge of the jaw, the middle of the jaw — each [x, y] at a z along the head
const HORSE_HEAD = [
    [-0.09, [[0, 0.1], [0.055, 0.085], [0.095, 0], [0.095, -0.11], [0.05, -0.21], [0, -0.22]]],   // the poll, the back of the jaw
    [0.03, [[0, 0.135], [0.07, 0.115], [0.122, 0.04], [0.118, -0.1], [0.07, -0.25], [0, -0.255]]],   // the forehead, the round of the jowl
    [0.13, [[0, 0.13], [0.072, 0.112], [0.126, 0.045], [0.112, -0.085], [0.062, -0.225], [0, -0.225]]],   // the eyes: the broadest
    [0.25, [[0, 0.1], [0.056, 0.086], [0.098, 0.02], [0.09, -0.075], [0.052, -0.165], [0, -0.165]]],   // the face narrows, the jaw rises
    [0.36, [[0, 0.07], [0.05, 0.06], [0.08, 0.005], [0.076, -0.07], [0.05, -0.14], [0, -0.142]]],   // the nose, under the noseband
    [0.46, [[0, 0.055], [0.052, 0.044], [0.088, -0.008], [0.082, -0.07], [0.052, -0.142], [0, -0.15]]],   // the muzzle, deep and square
    [0.55, [[0, 0.02], [0.05, 0.012], [0.082, -0.025], [0.074, -0.075], [0.046, -0.14], [0, -0.148]]],
    [0.59, [[0, -0.02], [0.036, -0.025], [0.056, -0.045], [0.052, -0.08], [0.032, -0.118], [0, -0.12]]],   // the lips, blunt
];
const HORSE_HEAD_AT = (z, u, up = 0) => {   // (a spot on it: u 0 the middle of the face … 5 the middle of the jaw, held `up` off it)
    let i = 0; while (i < HORSE_HEAD.length - 2 && z > HORSE_HEAD[i + 1][0]) i++;
    const [z0, A] = HORSE_HEAD[i], [z1, B] = HORSE_HEAD[i + 1], f = (z - z0) / (z1 - z0), j = Math.min(4, Math.floor(u)), g = u - j;
    const q = k => [0, 1].map(c => A[k][c] + (B[k][c] - A[k][c]) * f), a = q(j), b = q(j + 1), x = a[0] + (b[0] - a[0]) * g, y = a[1] + (b[1] - a[1]) * g;
    const cy = (q(0)[1] + q(5)[1]) / 2, l = Math.hypot(x, y - cy) || 1;
    return [x + (x / l) * up, y + ((y - cy) / l) * up, z];
};

export function buildHorseV2(d, { coat = '#6b4a3c', mane = '#1e1e24', hoof = '#1a1614', nose = mix(coat, '#0c0a0a', 0.2), tack = '#6a4226', gold = '#c8a050', saddled = true , layer = 'horse' } = {}) {
    const { root, body, neck, head, tail, legs } = d;
    const bones = [body, neck, head, tail, ...legs.flatMap(l => [l.g, l.low])];
    const HEAD = 1.1, hung = (x, y, z) => [x * HEAD, (y * 0.985 - z * 0.174) * HEAD, (y * 0.174 + z * 0.985) * HEAD];   /* (the user: "head looks too small" — the head and all that is on it) */
    const N = 10; for (const l of legs) if (l.g.position.z < 0) l.low.position.z = -0.13;   /* (the hock stands behind the stifle) */
    // a ring square to a joint's own z axis (the neck and head are tilted): its points made in the joint's frame
    // (sq: 2 a round ring, more a squarer one — the head's flat cheeks and face)
    const ringIn = (sk, g, cx, cy, cz, rx, ry, w, col, flatTop = 0, sq = 2) => {
        const c = sk.at(g, cx, cy, cz), e = 2 / sq, pw = v => Math.sign(v) * Math.abs(v) ** e;
        const pts = Array.from({ length: N }, (_, i) => {
            const th = (i / N) * Math.PI * 2, sy = pw(Math.cos(th)), y = sy > 0 ? sy * (1 - flatTop) : sy;
            const p = sk.at(g, cx + pw(Math.sin(th)) * rx, cy + y * ry, cz);
            return [p.x - c.x, p.z - c.z, p.y - c.y];
        });
        return { c, pts, w, col };
    };
    const gen = ({ edits = null, dry = false, topo = null } = {}) => {
        root.updateMatrixWorld(true);
        const sk = createSkin(root, bones, { edits, dry, topo }), V = (g, x, y, z) => (g === head ? sk.at(g, ...hung(x, y, z)) : sk.at(g, x, y, z));
        // the body, rump to chest, then up the neck and down the head to the nose — one surface
        sk.section('torso');
        const B = (z, cy, rx, ry, w = [[body, 1]], col = coat) => ringIn(sk, body, 0, cy, z, rx, ry, w, col, 0.08);
        const Nk = (z, cy, rx, ry, w) => ringIn(sk, neck, 0, cy, z, rx, ry, w, coat);
        const Hd = ([z, H], col = coat) => { const c = V(head, 0, (H[0][1] + H[5][1]) / 2, z); return { c, w: [[head, 1]], col, pts: Array.from({ length: N }, (_, i) => { const [x, y] = H[i > 5 ? 10 - i : i], p = V(head, i > 5 ? -x : x, y, z); return [p.x - c.x, p.z - c.z, p.y - c.y]; }) }; };
        sk.loft([
            B(-0.88, 1.275, 0.12, 0.15),
            B(-0.8, 1.245, 0.27, 0.3),   // the buttocks
            B(-0.6, 1.23, 0.345, 0.365),   // the hindquarters, round
            B(-0.32, 1.175, 0.315, 0.35),   // the flank
            B(0.0, 1.13, 0.34, 0.4),   // the barrel
            B(0.3, 1.15, 0.33, 0.41),
            B(0.55, 1.215, 0.3, 0.405),   // the shoulder
            B(0.72, 1.265, 0.24, 0.345, [[body, 0.8], [neck, 0.2]]),   // the chest, into the neck
            Nk(0.12, -0.02, 0.21, 0.295, [[body, 0.3], [neck, 0.7]]),   // the neck: deep at the shoulders
            Nk(0.36, 0.03, 0.168, 0.25, [[neck, 1]]),
            Nk(0.6, 0.045, 0.134, 0.212, [[neck, 1]]),
            Nk(0.8, 0.035, 0.114, 0.168, [[neck, 0.6], [head, 0.4]]),   // the throat latch: narrow, where the head hangs from the neck
            // (2026-11-26: "it looks like a tapir" — a horse's head is a wedge: deep flat cheeks, a broad forehead, a straight face, a blunt nose)
            ...HORSE_HEAD.map((h, i) => Hd(h, i > 5 ? nose : coat)),
        ], { seg: N, mat: 'double', cap: true, capStart: true });
        // the ears, upright, and the eyes on the sides of the head
        sk.section('ears');
        for (const s of [1, -1]) {
            // (2026-12-02, the user: "the horse's ears are broken" — needles) a long pointed ear with thickness, cupped to the
            // front, its inside dark (as the sheet)
            const P = (x, y, z) => ({ p: V(head, s * x, y, z), w: [[head, 1]] });
            const E = [[0.03, 0.1, 0.022], [0.108, 0.085, -0.03], [0.108, 0.17, -0.05], [0.082, 0.285, -0.055], [0.042, 0.18, 0]];
            slab(sk, E.map(([x, y, z]) => P(x, y, z)), coat, 0.036);
            const m = E.reduce((a, q) => a.map((v, i) => v + q[i] / E.length), [0, 0, 0]);
            sk.poly(E.map(([x, y, z]) => P(m[0] + (x - m[0]) * 0.7, m[1] + (y - m[1]) * 0.7, m[2] + (z - m[2]) * 0.7 + 0.021)), '#24180f', V(head, s * 0.07, 0.16, -0.1));
            const F = (z, u, up) => { const [x, y, zz] = HORSE_HEAD_AT(z, u, up); return { p: V(head, s * x, y, zz), w: [[head, 1]] }; }, hc = V(head, 0, -0.04, 0.3), dark = mix(coat, '#0c0a0a', 0.5);
            for (const E2 of [[[0.085, 2], [0.105, 1.74], [0.15, 1.7], [0.185, 2]], [[0.085, 2], [0.185, 2], [0.155, 2.22], [0.105, 2.18]]]) sk.poly(E2.map(([z, u]) => F(z, u, 0.008)), '#15131a', hc);   // the eye, one dark plane under the forelock (as the sheet)
            sk.poly([F(0.128, 1.8, 0.013), F(0.146, 1.79, 0.013), F(0.148, 1.88, 0.013), F(0.131, 1.89, 0.013)], '#c8c4c0', hc);   // its glint
            for (const E2 of [[[0.49, 1.8], [0.53, 1.5], [0.548, 1.75], [0.548, 2], [0.497, 2]], [[0.497, 2], [0.548, 2], [0.532, 2.4], [0.51, 2.3]]]) sk.poly(E2.map(([z, u]) => F(z, u, 0.006)), '#0e0a0c', hc);   // the nostril
            sk.poly([F(0.45, 3.2, 0.003), F(0.53, 3.05, 0.003), F(0.588, 3.0, 0.003), F(0.588, 3.18, 0.003), F(0.53, 3.24, 0.003)], dark, hc);   // the mouth
        }
        // the legs: forearm or gaskin to the knee or hock, the cannon to the fetlock, the hoof
        sk.section('legs');
        // (2026-12-26, the user: "review the horse" — they were posts: now a gaskin into a hock set back, a forearm into a knee, thin
        // cannons, fetlocks and flared hooves; the same rings, so his sculpted tops hold)
        legs.forEach(({ g, low }) => {
            const hind = g.position.z < 0;   // (the hind legs: the big thigh and gaskin — "the rear legs are usually larger")
            const R = (j, y, z, r, rz, col = coat, w = [[j, 1]]) => ({ c: V(j, 0, y, z), r, rz, w, col }), K = [[g, 0.5], [low, 0.5]];
            sk.tube(hind ? [
                R(g, 0.14, -0.04, 0.19, 0.25, coat, [[body, 0.7], [g, 0.3]]), R(g, -0.08, -0.03, 0.165, 0.235), R(g, -0.23, 0.01, 0.12, 0.165), R(g, -0.38, -0.07, 0.076, 0.1),
                R(low, 0, 0, 0.064, 0.09, coat, K), R(low, -0.13, 0.025, 0.047, 0.058), R(low, -0.32, 0.05, 0.058, 0.068), R(low, -0.385, 0.075, 0.062, 0.075, hoof), R(low, -0.45, 0.1, 0.085, 0.108, hoof),
            ] : [
                R(g, 0.14, 0, 0.14, 0.17, coat, [[body, 0.7], [g, 0.3]]), R(g, -0.08, 0.01, 0.118, 0.15), R(g, -0.32, 0, 0.076, 0.09),
                R(low, 0, 0.01, 0.07, 0.078, coat, K), R(low, -0.13, 0, 0.047, 0.054), R(low, -0.32, 0.005, 0.058, 0.066), R(low, -0.385, 0.03, 0.062, 0.073, hoof), R(low, -0.45, 0.055, 0.085, 0.105, hoof),
            ], { seg: 7, cap: true, mat: 'double' });
        });
        // the mane along the neck's crest (and the forelock), and the long tail
        sk.section('mane');
        sk.tube([[0.02, 0.31], [0.2, 0.28], [0.4, 0.24], [0.6, 0.2], [0.76, 0.14]].map(([z, y]) => ({ c: V(neck, 0, y, z), r: 0.045, rz: 0.1, w: [[neck, 1]], col: mane })), { seg: 5, cap: true, mat: 'double' });   // (standing on the crest, clear of the neck)
        sk.tube([{ c: V(head, 0, -0.26, -0.22), r: 0.03, rz: 0.02, w: [[head, 0.5], [neck, 0.5]], col: mane }, { c: V(head, 0, -0.095, -0.17), r: 0.06, rz: 0.058, w: [[head, 1]], col: mane }, { c: V(head, 0, 0.045, -0.125), r: 0.066, rz: 0.066, w: [[head, 1]], col: mane }, { c: V(head, 0, 0.13, -0.02), r: 0.055, rz: 0.045, w: [[head, 1]], col: mane }, { c: V(head, 0, 0.14, 0.05), r: 0.045, rz: 0.035, w: [[head, 1]], col: mane }], { seg: 5, cap: true, mat: 'double' });
        // (2026-12-26) the mane falls: locks from the crest down one side of the neck, their ends ragged
        { const T = tools(sk, 1), dk = mix(mane, '#5a6a80', 0.11); sk.section('locks');
          const NR = [[0.0, -0.03, 0.235, 0.33], [0.12, -0.02, 0.21, 0.295], [0.36, 0.03, 0.168, 0.25], [0.6, 0.045, 0.134, 0.212], [0.8, 0.035, 0.114, 0.168]], nr = z => { let i = 0; while (i < 3 && z > NR[i + 1][0]) i++; const f = Math.max(-0.4, Math.min(1.1, (z - NR[i][0]) / (NR[i + 1][0] - NR[i][0]))); return NR[i].map((v, k) => v + (NR[i + 1][k] - v) * f); };
          for (const [s, len] of [[1, 100], [-1, 46]]) {   // (it falls to one side; a short fringe on the other)
              const n = 12, at = (i, r) => { const z = 0.03 + i * 0.0645 - r * 0.028, rag = r === 3 ? [1, 0.8, 1.12, 0.86, 1.05, 0.76][i % 6] : 1, th = (len * r / 3 * rag) * Math.PI / 180, [, cy, rx, ry] = nr(z), up = [0.034 + 0.026 * Math.sin(Math.PI * Math.min(1, Math.max(0, z / 0.85))), 0.036, 0.03, 0.012][r]; return { p: V(neck, s * Math.sin(th) * (rx + up), cy + Math.cos(th) * (ry + up), z), w: [[neck, 1]] }; };
              for (let i = 0; i < n; i++) for (let r = 0; r < 3; r++) sk.poly([at(i, r), at(i + 1, r), at(i + 1, r + 1), at(i, r + 1)], i % 3 === 1 ? dk : mane, V(neck, 0, 0, 0.03 + i * 0.066));
          }
          T.leaf([V(head, -0.05, 0.165, -0.03), V(head, 0.05, 0.165, -0.03), V(head, 0.07, 0.135, 0.06), V(head, 0.035, 0.137, 0.12), V(head, 0.01, 0.108, 0.23), V(head, -0.02, 0.137, 0.13), V(head, -0.065, 0.135, 0.07)], [[head, 1]], mane, 0.03);
        }
        sk.section('tail');
        { const at = (y, z) => V(tail, 0, y * 0.921 + z * 0.389, -y * 0.389 + z * 0.921), dk = mix(mane, '#000000', 0.25);   /* (from its root, straight down and back: the joint rests tilted) */
          sk.tube([[0.045, 0.06, 0.06, 0.06], [-0.01, -0.07, 0.085, 0.08], [-0.15, -0.15, 0.115, 0.095], [-0.36, -0.185, 0.135, 0.11, dk], [-0.6, -0.175, 0.115, 0.095], [-0.78, -0.155, 0.07, 0.06, dk], [-0.92, -0.14, 0.008, 0.008, dk]].map(([y, z, r, rz, c], i) => ({ c: at(y, z), r, rz, w: i ? [[tail, 1]] : [[body, 0.5], [tail, 0.5]], col: c ?? mane })), { seg: 7, cap: true, mat: 'double' }); }
        if (dry) return { points: sk.build().points, bones };
        return { mesh: sk.build() };
    };
    const out = beast(buildLayered(root, 'horse', gen, layer));
    { const low = mix(coat, '#0c0a0a', 0.55), under = mix(coat, '#0c0a0a', 0.25); if (out?.mesh) { const plain = new THREE.Color(coat), key = [plain.r, plain.g, plain.b].map(Math.fround).join(); markCoat(out.mesh, 1, (s, c, n, was) => (was !== key ? null : s === 'legs' ? (c.y < 0.5 ? low : null) : s === 'torso' && n.y < -0.6 && c.y < 1.1 ? under : null)); applyPaint(out.mesh, out.mesh.userData.paint); } }   /* (2026-12-26: a horse's dark stockings) */
    // the tack: its own pieces (not shaped by the horse's layer) — a saddle with flaps and buckles, a bridle, the reins
    if (saddled) {
        root.updateMatrixWorld(true);
        const tk = createSkin(root, [body, neck, head]), V = (g, x, y, z) => (g === head ? tk.at(g, ...hung(x, y, z)) : tk.at(g, x, y, z));
        // the body's own rings (as above): a spot on it at ring k, th degrees round from the back
        const RB = [[-0.88, 1.275, 0.12, 0.15], [-0.8, 1.245, 0.27, 0.3], [-0.6, 1.23, 0.345, 0.365], [-0.32, 1.175, 0.315, 0.35], [0, 1.13, 0.34, 0.4], [0.3, 1.15, 0.33, 0.41], [0.55, 1.215, 0.3, 0.405], [0.72, 1.265, 0.24, 0.345]];
        const ring = (i, a) => { if (i > 7) return V(neck, Math.sin(a) * 0.21, -0.02 + Math.cos(a) * 0.295, 0.12); const [z, cy, rx, ry] = RB[i]; return V(body, Math.sin(a) * rx, cy + Math.cos(a) * ry * (Math.cos(a) > 0 ? 0.92 : 1), z); };
        const on = (k, th, up) => { const i = Math.min(7, Math.floor(k)), f = k - i, a = th * Math.PI / 180, p = ring(i, a).lerp(ring(i + 1, a), f), m = ring(i, 0).add(ring(i, Math.PI)).lerp(ring(i + 1, 0).add(ring(i + 1, Math.PI)), f).multiplyScalar(0.5); return p.add(p.clone().sub(m).normalize().multiplyScalar(up)); };
        const mid = V(body, 0, 1.15, 0.1), W = k => (k > 7 ? [[body, 0.7], [neck, 0.3]] : [[body, 1]]), pad = mix(tack, '#1a1210', 0.45), strap = mix(tack, '#1a1210', 0.2);
        const sheet = (ks, ths, up, col) => { for (let i = 0; i + 1 < ks.length; i++) for (let j = 0; j + 1 < ths.length; j++) tk.poly([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => ({ p: on(ks[a], ths[b], up), w: W(ks[a]) })), col, mid); };
        const band = (pts, half, up, col) => { const P = pts.map(([k, th]) => on(k, th, up)), Q = P.map((p, i) => { const t = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]), n = on(pts[i][0], pts[i][1], 0.2).sub(on(pts[i][0], pts[i][1], 0)); return t.cross(n).normalize().multiplyScalar(half); }); for (let i = 0; i + 1 < P.length; i++) tk.poly([P[i].clone().add(Q[i]), P[i + 1].clone().add(Q[i + 1]), P[i + 1].clone().sub(Q[i + 1]), P[i].clone().sub(Q[i])].map((p, j) => ({ p, w: W(pts[j === 1 || j === 2 ? i + 1 : i][0]) })), col, mid); };
        const buckle = (k, th, r, up) => { const o = on(k, th, up), n = on(k, th, up + 0.2).sub(o).normalize(), t = on(k + 0.1, th, up).sub(o).normalize(), v = n.clone().cross(t), q = (a, b) => ({ p: o.clone().addScaledVector(t, a * r).addScaledVector(v, b * r), w: W(k) }), C = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; for (let i = 0; i < 4; i++) { const [a, b] = C[i], [c, d2] = C[(i + 1) % 4]; tk.poly([q(a, b), q(c, d2), q(c * 0.55, d2 * 0.55), q(a * 0.55, b * 0.55)], gold, mid); } };
        const hs = (z, u, up, s) => { const [x, y, zz] = HORSE_HEAD_AT(z, u, up); return { p: V(head, s * x, y, zz), w: [[head, 1]] }; };
        // a flat strap on the head along [z, u] spots, its edges turned down to the skin
        const strapOn = (pts, s, half) => {
            const P = pts.map(([z, u]) => hs(z, u, 0.012, s).p), O = pts.map(([z, u], i) => { const t = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]), n = hs(z, u, 0.1, s).p.sub(hs(z, u, 0, s).p); return t.cross(n).normalize().multiplyScalar(half); });
            const at = (i, k, up) => ({ p: hs(...pts[i], up, s).p.addScaledVector(O[i], k), w: [[head, 1]] }), m = V(head, 0, -0.06, 0.25);
            for (let i = 0; i + 1 < pts.length; i++) { tk.poly([at(i, 1, 0.014), at(i + 1, 1, 0.014), at(i + 1, -1, 0.014), at(i, -1, 0.014)], tack, m); for (const k of [1, -1]) tk.poly([at(i, k, 0.014), at(i + 1, k, 0.014), at(i + 1, k, -0.006), at(i, k, -0.006)], strap, P[i].clone().addScaledVector(O[i], -k)); }
        };
        for (const s of [1, -1]) {
            sheet([3, 3.3, 3.65, 4, 4.35, 4.7, 5.1], [0, 14, 28, 42, 56, 70, 80].map(a => a * s), 0.026, pad);   // the cloth under the saddle
            sheet([3.5, 3.8, 4.1, 4.4, 4.75], [14, 32, 50, 68, 90].map(a => a * s), 0.044, tack);   // the flap
            band([[4.3, 78], [4.3, 95], [4.3, 112], [4.3, 130], [4.3, 148], [4.3, 165], [4.3, 180]].map(([k, a]) => [k, a * s]), 0.045, 0.02, strap);   // the girth
            band([[4.9, 50], [5.2, 54], [5.6, 60], [6, 67], [6.4, 76], [6.8, 87], [7.1, 100], [7.35, 116], [7.5, 134], [7.55, 150], [7.55, 166], [7.55, 180]].map(([k, a]) => [k, a * s]), 0.042, 0.04, strap);   // the breast collar
            buckle(4.3, 98 * s, 0.05, 0.034); buckle(4.55, 30 * s, 0.034, 0.056); buckle(3.68, 30 * s, 0.034, 0.056); buckle(5.7, 61.5 * s, 0.052, 0.052);
            strapOn([[-0.03, 0], [-0.03, 1], [-0.01, 1.6], [0.01, 2.1]], s, 0.022);   // the headpiece, behind the ears
            strapOn([[0.085, 0], [0.08, 1], [0.05, 1.6], [0.01, 2.1]], s, 0.02);   // the browband, crossing it under the ear
            strapOn([[0.01, 2.1], [0.13, 2.45], [0.25, 2.7], [0.36, 2.85], [0.42, 2.95]], s, 0.02);   // the cheekpiece, down to the bit
            strapOn([[0.01, 2.1], [0.0, 2.8], [0.005, 3.5], [0.02, 4.1], [0.02, 5]], s, 0.02);   // the throat lash, round the jaw
            strapOn([[0.345, 0], [0.35, 1], [0.365, 2], [0.4, 2.9], [0.4, 4], [0.4, 5]], s, 0.024);   // the noseband
            { const C = [[1, 0], [0.5, 0.87], [-0.5, 0.87], [-1, 0], [-0.5, -0.87], [0.5, -0.87]], q = ([a, b], r) => hs(0.42 + a * r, 2.95 + b * r * 14, 0.02, s); for (let i = 0; i < 6; i++) tk.poly([q(C[i], 0.038), q(C[(i + 1) % 6], 0.038), q(C[(i + 1) % 6], 0.02), q(C[i], 0.02)], gold, V(head, 0, -0.04, 0.53)); }   // the bit's ring
        }
        tk.tube([[0.33, 1.63, 0.1, 0.03], [0.27, 1.575, 0.15, 0.05], [0.14, 1.525, 0.19, 0.045], [-0.04, 1.515, 0.21, 0.045], [-0.18, 1.545, 0.22, 0.05], [-0.27, 1.63, 0.18, 0.035]].map(([z, y, r, rz]) => ({ c: V(body, 0, y, z), r, rz, w: [[body, 1]], col: tack })), { seg: 8, cap: true, mat: 'double' });   // the seat between its pommel and cantle
        // the reins: from the bit in one soft hanging curve along the neck to the withers
        for (const s of [1, -1]) {
            const bit = V(head, s * 0.1, -0.07, 0.42), nk = V(neck, s * 0.205, -0.13, 0.36), sag = bit.clone().lerp(nk, 0.5); sag.y -= 0.07; sag.x += s * 0.03;
            const K = [[bit, head], [sag, head], [nk, neck], [V(neck, s * 0.265, 0.04, 0.14), neck], [V(body, s * 0.2, 1.52, 0.5), body], [V(body, s * 0.07, 1.62, 0.36), body]], cv = new THREE.CatmullRomCurve3(K.map(k => k[0]), false, 'centripetal'), n = 14;
            tk.tube(Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * (K.length - 1), a = Math.min(K.length - 2, Math.floor(t)), f = t - a, A = K[a][1], B = K[a + 1][1]; return { c: cv.getPoint(i / n), r: 0.02, w: A === B ? [[A, 1]] : [[A, 1 - f], [B, f]], col: tack }; }), { seg: 4, cap: false, mat: 'double' });
        }
        const tm = tk.build(); tm.userData.tack = true;
    }
    return out;
}

// The animals (animals.js: rabbit, fox, boar, the bears, sheep, cow, pig, goat — and the birds, chicken and crow): one
// parametric body per kind from its numbers (K: length, height, legs, snout, ears, tail, horns, tusks, wool, hump,
// patches…), over the same joints (body, head, legs, tail; a bird's wings), each kind shaped by its own layer.
// d: animals.js build()'s { root, body, parts: { head, legs: [{ g }], tail, wingL, wingR }, K }; kind: its type.
const hex = c => '#' + new THREE.Color(c).getHexString();
// A thin part with thickness (2026-11-26: "make sure nothing is too thin — the bird tails, some ears, are hard to see from
// some angles"): the outline (points { p, w }) made a closed slab — a front, a back offset along its normal, and its edges
function slab(sk, pts, col, thick) {
    const P = pts.map(o => o.p), n = new THREE.Vector3().subVectors(P[1], P[0]).cross(new THREE.Vector3().subVectors(P[2], P[0])).normalize().multiplyScalar(thick / 2);
    const front = pts.map(o => ({ p: o.p.clone().add(n), w: o.w })), back = pts.map(o => ({ p: o.p.clone().sub(n), w: o.w }));
    const c = P.reduce((a, q) => a.add(q), new THREE.Vector3()).multiplyScalar(1 / P.length);
    sk.poly(front, col, c); sk.poly(back, col, c);
    for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; sk.poly([front[i], front[j], back[j], back[i]], col, c); }
}
// a kind with its own anatomy (wild.js): its joints set, its skin built, its coat marked
const SHAPES = { ...SHAPES1, ...SHAPES2 };
function buildShaped(d, kind, layer) {
    const { root, body, parts, K } = d, Sh = SHAPES[K.shape], u = Sh.bird ? K.len / 0.26 : K.h / Sh.h;
    Sh.joints(root, parts, K); d.bodyY = body.position.y; d.shape = Sh;
    const C = { u, fur: hex(K.fur), belly: hex(K.belly ?? K.fur), patch: hex(K.patches ?? 0x2a2220), eye: K.eyeC != null ? hex(K.eyeC) : '#17100b', beak: hex(K.beakC ?? 0xe0a030), comb: K.comb != null ? hex(K.comb) : null, breast: K.breast != null ? hex(K.breast) : null, leg: hex(K.legC ?? 0x4a4a50), head: hex(K.head ?? K.fur), horn: hex(K.hornC ?? 0xd8ccb0), saddle: hex(K.saddle ?? 0x1c1612), muzzle: hex(K.muzzle ?? K.head ?? K.fur), stripe: hex(K.stripe ?? 0x1a141e), mane: K.mane != null ? hex(K.mane) : null, tail: hex(K.tailC ?? K.fur), skin: hex(K.skin ?? 0xc8a098) };
    const bones = [body, parts.head, ...(parts.jaw ? [parts.jaw] : []), ...(parts.tail ? [parts.tail] : []), ...(parts.tailB ?? []), ...parts.legs.flatMap(l => (l.low ? [l.g, l.low] : [l.g])), ...(parts.wingL ? [parts.wingL, parts.wingR, ...(parts.tipL ? [parts.tipL, parts.tipR] : [])] : []), ...(parts.spine ?? [])];
    const out = beast(buildLayered(root, kind, ({ edits = null, dry = false, topo = null } = {}) => { root.updateMatrixWorld(true); const sk = createSkin(root, bones, { edits, dry, topo }); Sh.build(sk, d, C); if (!dry && sk.eyeSpots) { const inv = parts.head.matrixWorld.clone().invert().multiply(root.matrixWorld); d.eyeSpots = sk.eyeSpots.map(e => ({ p: e.p.clone().applyMatrix4(inv), n: e.n.clone().transformDirection(inv), r: e.r })); } return dry ? { points: sk.build().points, bones } : { mesh: sk.build() }; }, layer));
    if (out?.mesh) { markCoat(out.mesh, u, Sh.mark(C, K)); applyPaint(out.mesh, out.mesh.userData.paint); }
    if (Sh.bird) { poseWing(parts, 1, 0); poseWing(parts, -1, 0); }
    return out;
}
export function buildAnimalV2(d, kind, layer = kind) {
    if (d.K.shape) return buildShaped(d, kind, layer);
    const { root, body, parts, K } = d, head = parts.head, tail = parts.tail, foxy = !!K.foxy, fu = K.h / 0.38;
    if (foxy) foxJoints(root, parts, fu);
    const eyeC = K.eyeC != null ? hex(K.eyeC) : '#1a1410';   // (2026-12-05: the corrupted's glowing eyes)
    const fur = hex(K.fur), belly = hex(K.belly ?? K.fur), headC = hex(K.head ?? K.fur), dark = '#1a1410', horn = hex(K.hornC ?? 0xd8ccb0), legC = hex(K.legC ?? K.fur), tailC = hex(K.tailC ?? K.fur);   // (2026-11-28, after the sheets: legs, tail and horns their own colours — a sheep's grey legs, a squirrel's darker tail, a goat's grey horns)
    const bones = [body, head, ...(tail ? [tail] : []), ...parts.legs.flatMap(l => (l.low ? [l.g, l.low] : [l.g])), ...(parts.wingL ? [parts.wingL, parts.wingR] : []), ...(parts.spine ?? [])];
    const N = K.patches ? 16 : 10;   // (a cow: a finer body, so its patches are blobs, not bands)
    const ring = (sk, g, cx, cy, cz, rx, ry, w, col) => {
        const c = sk.at(g, cx, cy, cz);
        return { c, pts: Array.from({ length: N }, (_, i) => { const th = (i / N) * Math.PI * 2, p = sk.at(g, cx + Math.sin(th) * rx, cy + Math.cos(th) * ry, cz); return [p.x - c.x, p.z - c.z, p.y - c.y]; }), w, col };
    };
    const gen = ({ edits = null, dry = false, topo = null } = {}) => {
        root.updateMatrixWorld(true);
        const sk = createSkin(root, bones, { edits, dry, topo }), V = (g, x, y, z) => sk.at(g, x, y, z);
        if (K.snake) {   // a snake (2026-11-27): one tube from the head down the spine's segments to the tail's tip, banded; eyes, a forked tongue
            const R = 0.045, N = parts.spine.length, seg = K.len * 0.82 / N, pat = hex(K.pattern ?? K.fur);
            sk.section('torso');
            const P = [{ c: V(head, 0, 0, R * 2.2), r: R * 0.35, rz: R * 0.25, w: [[head, 1]], col: headC },   // the snout
                { c: V(head, 0, 0.004, R * 1.4), r: R * 1.05, rz: R * 0.7, w: [[head, 1]], col: headC },
                { c: V(head, 0, 0, R * 0.3), r: R * 1.25, rz: R * 0.85, w: [[head, 1]], col: headC },   // the head's back, wider than the neck
                { c: V(head, 0, 0, -R * 0.6), r: R * 0.85, rz: R * 0.7, w: [[head, 0.5], [body, 0.5]], col: fur }];
            parts.spine.forEach((g, i) => { const r = R * (1 - 0.75 * (i / N)); P.push({ c: V(g, 0, 0, -seg * 0.5), r, rz: r * 0.8, w: [[g, 1]], col: i % 2 ? pat : fur }); });
            P.push({ c: V(parts.spine.at(-1), 0, 0, -seg), r: 0.004, w: [[parts.spine.at(-1), 1]], col: fur });
            sk.tube(P, { seg: 7, cap: true, mat: 'double' });
            sk.section('face');
            for (const s of [1, -1]) { const Q = (x, y, z) => ({ p: V(head, s * x, y, z), w: [[head, 1]] }); sk.poly([Q(R * 0.8, R * 0.62, R * 1.1), Q(R * 0.95, R * 0.45, R * 1.3), Q(R * 0.92, R * 0.4, R * 0.95)], dark, V(head, 0, 0, R)); }
            sk.tube([{ c: V(head, 0, -0.01, R * 2.3), r: 0.004, w: [[head, 1]], col: '#c83a3a' }, { c: V(head, 0, -0.012, R * 3.2), r: 0.002, w: [[head, 1]], col: '#c83a3a' }], { seg: 3, cap: true, mat: 'double' });   // the tongue
        } else if (K.bird) {
            const L = K.len, beak = hex(K.beakC ?? 0xe0a030);
            sk.section('torso');
            sk.loft([
                ring(sk, body, 0, 0.01, -L * 0.55, L * 0.12, L * 0.1, [[body, 1]], fur),
                ring(sk, body, 0, 0, -L * 0.3, L * 0.33, L * 0.34, [[body, 1]], fur),
                ring(sk, body, 0, 0, 0.0, L * 0.4, L * 0.4, [[body, 1]], fur),
                ring(sk, body, 0, 0.02, L * 0.3, L * 0.32, L * 0.34, [[body, 1]], fur),
                ring(sk, head, 0, -L * 0.12, -L * 0.1, L * 0.18, L * 0.2, [[body, 0.4], [head, 0.6]], fur),   // the neck
                ring(sk, head, 0, 0, 0.0, L * 0.25, L * 0.26, [[head, 1]], fur),
                ring(sk, head, 0, 0, L * 0.18, L * 0.17, L * 0.18, [[head, 1]], fur),
                ring(sk, head, 0, -0.01, L * (K.moth ? 0.2 : 0.26), L * 0.07, L * 0.06, [[head, 1]], beak),   // the beak (a moth: none — a blunt face)
                ring(sk, head, 0, -0.015, L * (K.moth ? 0.22 : 0.42), L * 0.01, L * 0.01, [[head, 1]], beak),
            ], { seg: N, mat: 'double', cap: true, capStart: true });
            sk.section('wings');
            for (const [w, s] of [[parts.wingL, 1], [parts.wingR, -1]]) {
                const P = (y, z) => ({ p: V(w, 0, y, z), w: [[w, 1]] });
                const wk = K.wingK ?? 1, Pw = (y, z) => ({ p: V(w, s * (wk - 1) * L * 0.25, y * (K.moth ? 1.3 : 1), z * (K.moth ? 0.8 : 1)), w: [[w, 1]] });   // (a moth: broad wings spread wide)
                slab(sk, wk === 1 ? [P(L * 0.2, L * 0.3), P(L * 0.18, -L * 0.36), P(-L * 0.12, -L * 0.42), P(-L * 0.18, L * 0.2)] : [Pw(L * 0.2, L * 0.3 * wk), Pw(L * 0.18, -L * 0.36 * wk), Pw(-L * 0.12, -L * 0.42 * wk), Pw(-L * 0.18, L * 0.2 * wk)], K.moth ? belly : fur, L * 0.09);
            }
            sk.section('legs');
            const lgk = K.legK ?? 1, lr0 = Math.min(0.02, L * 0.08);
            if (!K.moth) for (const { g } of parts.legs) sk.tube([{ c: V(g, 0, 0.0, 0), r: lr0, w: [[g, 1]], col: '#c8a040' }, { c: V(g, 0, -K.h * 0.4 * lgk, 0.01), r: lr0 * 0.75, w: [[g, 1]], col: '#c8a040' }], { seg: 4, cap: true, mat: 'double' });
            sk.section('face');   // (2026-12-05: birds get their eyes)
            for (const s of [1, -1]) { const Q = (x, y, z) => ({ p: V(head, s * x * L, y * L, z * L), w: [[head, 1]] }); sk.poly([Q(0.2, 0.08, 0.08), Q(0.19, 0.1, 0.15), Q(0.2, 0.03, 0.15), Q(0.21, 0.02, 0.09)], eyeC, V(head, 0, 0, 0)); }
            if (K.comb) { const C = hex(K.comb), P = (y, z) => ({ p: V(head, 0, y, z), w: [[head, 1]] }); slab(sk, [P(L * 0.2, -L * 0.12), P(L * 0.38, -L * 0.02), P(L * 0.36, L * 0.08), P(L * 0.2, L * 0.13)], C, L * 0.06); }
            sk.section('tail');
            if (K.fanK) { const F = K.fanK, P = (x, y, z) => ({ p: V(body, x, y, z), w: [[body, 1]] }); slab(sk, [P(-L * 0.1, 0.02, -L * 0.4), P(L * 0.1, 0.02, -L * 0.4), P(L * 0.42 * F, L * 0.55 * F, -L * 0.6), P(0, L * 0.7 * F, -L * 0.62), P(-L * 0.42 * F, L * 0.55 * F, -L * 0.6)], fur, L * 0.06); }   // (a turkey's fan, raised)
            else if (!K.moth) { const P = (x, y, z) => ({ p: V(body, x, y, z), w: [[body, 1]] }); slab(sk, [P(-L * 0.08, 0.02, -L * 0.42), P(L * 0.08, 0.02, -L * 0.42), P(L * 0.22, 0.09, -L * 0.88), P(-L * 0.22, 0.09, -L * 0.88)], fur, L * 0.08); }   // (a fan with thickness)
        } else {
            const hl = K.len * 0.5, w0 = (K.wool ? 1.25 : 1) * (K.girth ?? 1), r = K.h * 0.38, hs = K.h * 0.34 * Math.sqrt(K.girth ?? 1), B = [[body, 1]];   // (girth: a stocky body over short legs — the pig)
            const side = () => fur;   // (the cow's patches are painted after the build: irregular spots, not ring by ring — "it looks like a chess board")
            sk.section('torso');
            const rings = [
                ring(sk, body, 0, 0.02 * r, -hl - 0.25 * r, 0.5 * r * w0, 0.55 * r * w0, B, fur),   // (the end rings: one colour — the caps take it)
                ring(sk, body, 0, 0, -hl + 0.3 * r, 0.95 * r * w0, 0.98 * r * w0, B, side(1)),   // the haunches
                ring(sk, body, 0, 0, -hl * 0.3, 0.92 * r * w0, 0.95 * r * w0, B, side(2)),
                ring(sk, body, 0, K.hump ? 0.18 * r : 0, hl * 0.25, 1.0 * r * w0, (K.hump ? 1.2 : 1.03) * r * w0, B, side(3)),   // the ribs (a grizzly's hump)
                ring(sk, body, 0, 0.04 * r, hl * 0.75, 0.88 * r * w0, 0.95 * r * w0, B, side(4)),   // the shoulders
                ring(sk, head, 0, -0.15 * hs, -0.75 * hs, 0.7 * hs, 0.78 * hs, [[body, 0.5], [head, 0.5]], fur),   // the neck
                ring(sk, head, 0, 0, -0.2 * hs, 0.88 * hs, 0.9 * hs, [[head, 1]], headC),
                ring(sk, head, 0, 0.02 * hs, 0.35 * hs, 0.8 * hs, 0.82 * hs, [[head, 1]], headC),   // the brow
            ];
            if (foxy) {   /* (2026-12-26: a fox's own line — small hips, a tucked waist, a deep chest running into the neck; the head's rings are the user's, as sculpted) */
                rings[1] = ring(sk, body, 0, 0.02 * r, -hl + 0.3 * r, 0.76 * r, 0.86 * r, B, fur); rings[2] = ring(sk, body, 0, 0.1 * r, -hl * 0.35, 0.64 * r, 0.7 * r, B, fur);
                rings[3] = ring(sk, body, 0, 0, hl * 0.12, 0.76 * r, 0.9 * r, B, fur); rings[4] = ring(sk, body, 0, 0.06 * r, hl * 0.5, 0.74 * r, 0.96 * r, B, fur);
            }
            if (K.snout) {
                const tip = 0.85 * hs + (K.snout + 0.4 * hs) / 2;
                rings.push(ring(sk, head, 0, -0.18 * hs, 0.8 * hs, 0.55 * hs, 0.55 * hs, [[head, 1]], headC),
                    ring(sk, head, 0, -0.22 * hs, tip - 0.05, 0.42 * hs, 0.38 * hs, [[head, 1]], headC),
                    ring(sk, head, 0, -0.22 * hs, tip + 0.01, 0.3 * hs, 0.26 * hs, [[head, 1]], dark));   // the nose
            } else rings.push(ring(sk, head, 0, -0.1 * hs, 0.8 * hs, 0.55 * hs, 0.55 * hs, [[head, 1]], headC), ring(sk, head, 0, -0.14 * hs, 0.98 * hs, 0.25 * hs, 0.22 * hs, [[head, 1]], dark));
            // (a cow: rings added between the body's own, so its patches can have rounder edges)
            const fine = K.patches ? rings.flatMap((rg, i) => {
                if (i >= 5 || i === 0) return [rg];
                const pv = rings[i - 1], at = t => ({ c: pv.c.clone().lerp(rg.c, t), pts: rg.pts.map((p2, j) => p2.map((v, q) => pv.pts[j][q] + (v - pv.pts[j][q]) * t)), w: B, col: fur });
                return [at(0.25), at(0.5), at(0.75), rg];
            }) : rings;
            if (K.flathead) for (const rg of fine.slice(5)) rg.pts = rg.pts.map(([x, z, y]) => [x, z, y * 0.5]);   // (a crocodile: a flat head and a long flat snout)
            sk.loft(fine, { seg: N, mat: 'double', cap: true, capStart: true });
            sk.section('face');
            for (const s of [1, -1]) {
                const P = (x, y, z) => ({ p: V(head, s * x, y, z), w: [[head, 1]] }), c = V(head, 0, 0, 0);
                if (K.frog) sk.tube([{ c: V(head, s * 0.5 * hs, 0.55 * hs, 0.3 * hs), r: 0.32 * hs, w: [[head, 1]], col: headC }, { c: V(head, s * 0.52 * hs, 0.8 * hs, 0.32 * hs), r: 0.3 * hs, w: [[head, 1]], col: eyeC === dark ? '#c8a020' : eyeC }, { c: V(head, s * 0.52 * hs, 0.95 * hs, 0.32 * hs), r: 0.12 * hs, w: [[head, 1]], col: '#101008' }], { seg: 6, cap: true, mat: 'double' });   // (a frog's eyes bulge on top)
                else sk.poly([P(0.66 * hs, 0.36 * hs, 0.4 * hs), P(0.62 * hs, 0.26 * hs, 0.56 * hs), P(0.66 * hs, 0.14 * hs, 0.42 * hs), P(0.68 * hs, 0.22 * hs, 0.3 * hs)], eyeC, c);   // an eye (a little larger and set out from the face: "small eyes" — the fox had none to see)
                const ear = K.ears, ek = K.earK ?? 1, E = (pts, col = fur) => slab(sk, pts.map(([x, y, z]) => P((pts[0][0] + (x - pts[0][0]) * ek) * hs, (pts[0][1] + (y - pts[0][1]) * ek) * hs, (pts[0][2] + (z - pts[0][2]) * ek) * hs)), col, hs * 0.12);   // (ears with thickness)
                if (ear === 'long') E([[0.24, 0.75, -0.05], [0.48, 0.75, -0.12], [0.5, 1.6, -0.22], [0.42, 2.05, -0.26], [0.32, 1.6, -0.2]]);
                else if (ear === 'point') E([[0.3, 0.7, -0.05], [0.68, 0.64, -0.14], [0.55, 1.38, -0.17]]);
                else if (ear === 'round' || ear === 'small') { const k = ear === 'round' ? 1 : 0.75; E([[0.45, 0.65, 0.0], [0.8, 0.62 + 0.1 * k, -0.08], [0.72, 0.62 + 0.42 * k, -0.12], [0.5, 0.62 + 0.4 * k, -0.1]]); }
                else if (ear === 'flop') E([[0.45, 0.6, 0.1], [0.9, 0.55, 0.0], [0.95, 0.15, 0.35], [0.55, 0.3, 0.4]]);
                else if (ear !== 'none') E([[0.75, 0.35, 0.0], [1.35, 0.15, -0.05], [1.3, 0.05, -0.25], [0.75, 0.22, -0.2]], headC);   // (side ears: a sheep's, a cow's, a goat's)
            }
            sk.section('horns');
            for (const s of [1, -1]) {
                const T = (pts, col = horn) => sk.tube(pts.map(([x, y, z, rr]) => ({ c: V(head, s * x * hs, y * hs, z * hs), r: rr * hs, w: [[head, 1]], col })), { seg: 5, cap: true, mat: 'double' });
                if (K.horns === 'short') T([[0.45, 0.75, -0.1, 0.1], [0.7, 0.95, -0.15, 0.07], [0.9, 1.2, -0.1, 0.02]]);
                if (K.horns === 'curve') T([[0.3, 0.8, -0.2, 0.1], [0.4, 1.15, -0.5, 0.08], [0.45, 1.05, -0.95, 0.06], [0.5, 0.65, -1.1, 0.02]]);
                if (K.tusks) T([[0.38, -0.3, 1.1, 0.07], [0.48, -0.05, 1.35, 0.04], [0.42, 0.25, 1.4, 0.01]]);
                if (K.antlers) {   // (2026-12-05) a beam up and back with tines forward; the elk's half again as big
                    const k = K.antlers === 'elk' ? 1.6 : 1, A = (pts) => T(pts.map(([x, y, z, rr]) => [x * k, 0.7 + (y - 0.7) * k, z * k, Math.max(0.05, rr * 2.2) * Math.sqrt(k)]));   /* (thick enough to read — never needles) */
                    A([[0.35, 0.75, -0.1, 0.09], [0.6, 1.3, -0.3, 0.07], [0.85, 1.9, -0.55, 0.055], [0.95, 2.5, -0.7, 0.04], [0.9, 2.95, -0.6, 0.015]]);
                    A([[0.52, 1.15, -0.25, 0.05], [0.62, 1.45, 0.15, 0.03], [0.62, 1.6, 0.35, 0.01]]);   // the brow tine
                    A([[0.8, 1.8, -0.5, 0.045], [0.95, 2.2, -0.2, 0.025], [1.0, 2.35, 0.0, 0.01]]);
                    A([[0.93, 2.4, -0.68, 0.035], [1.15, 2.7, -0.55, 0.02], [1.25, 2.85, -0.4, 0.008]]);
                }
            }
            if (K.mane) { const mc = hex(K.mane); sk.section('mane'); sk.tube([{ c: V(head, 0, -0.45 * hs, -1.5 * hs), r: 0.95 * hs, rz: 1.0 * hs, w: [[body, 0.7], [head, 0.3]], col: mc }, { c: V(head, 0, -0.2 * hs, -0.95 * hs), r: 1.45 * hs, rz: 1.5 * hs, w: [[body, 0.3], [head, 0.7]], col: mc }, { c: V(head, 0, 0.12 * hs, -0.35 * hs), r: 1.6 * hs, rz: 1.65 * hs, w: [[head, 1]], col: mc }, { c: V(head, 0, 0.15 * hs, 0.12 * hs), r: 1.3 * hs, rz: 1.35 * hs, w: [[head, 1]], col: mc }], { seg: 10, cap: true, mat: 'double' }); }   // (a lion's mane: a great ruff round the head and down the neck — open in front, the face shows)
            if (K.beard) sk.tube([{ c: V(head, 0, -0.55 * hs, 0.55 * hs), r: 0.15 * hs, w: [[head, 1]], col: belly }, { c: V(head, 0, -1.0 * hs, 0.5 * hs), r: 0.04 * hs, w: [[head, 1]], col: belly }], { seg: 5, cap: true, mat: 'double' });
            if (K.scutes) { const sc = hex(K.scutes); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -hl * 0.9 + i * hl * 0.2; sk.tube([{ c: V(body, s * r * 0.3, r * 0.82, z), r: r * 0.13, w: B, col: sc }, { c: V(body, s * r * 0.3, r * 1.02, z), r: r * 0.03, w: B, col: sc }], { seg: 4, cap: true, mat: 'double' }); } }   // (a crocodile: two rows of scales down its back)
            if (K.bristle) sk.tube([-0.3, 0, 0.3, 0.55].map(f => ({ c: V(body, 0, r * 0.95 + 0.02, f * K.len), r: 0.02, rz: 0.06, w: B, col: dark })), { seg: 4, cap: true, mat: 'double' });
            sk.section('legs');
            if (foxy) foxLegs(sk, body, parts, fu, fur, legC);
            else for (const { g } of parts.legs) {
                const lr = K.legs * 0.28, ix = -g.position.x * 0.5, H = K.h;
                // (2026-11-26, the user: "the rear legs are usually larger than the front legs, with the big thigh") — a hind leg:
                // a big thigh bulging back like a ham, tapering to the hock; a foreleg: a lighter shoulder and forearm
                const hind = g.position.z < 0;
                // (sized to the body — at most about half its girth, inside the rump's line: "balloons" otherwise)
                const hr = Math.min(lr * 1.7, r * 0.55 * w0), tr = Math.min(lr * 1.45, r * 0.46 * w0);
                const top = hind
                    ? [{ c: V(g, ix, 0.24 * H, -0.01 * H), r: lr * 1.1, w: [[body, 1]], col: legC },
                        { c: V(g, ix * 0.4, 0.03 * H, -0.035 * H), r: hr, rz: hr * 1.15, w: [[body, 0.6], [g, 0.4]], col: legC },   // the haunch
                        { c: V(g, 0, -0.16 * H, -0.035 * H), r: tr, rz: tr * 1.12, w: [[g, 1]], col: legC },   // the thigh, deep front to back
                        { c: V(g, 0, -0.33 * H, -0.015 * H), r: lr * 1.0, rz: lr * 1.1, w: [[g, 1]], col: legC }]   // into the hock
                    : [{ c: V(g, ix, 0.22 * H, 0), r: lr * 0.8, w: [[body, 1]], col: legC },
                        { c: V(g, ix * 0.4, 0.02 * H, 0.01 * H), r: lr * 1.15, w: [[body, 0.6], [g, 0.4]], col: legC },
                        { c: V(g, 0, -0.17 * H, 0.01 * H), r: lr * 1.0, w: [[g, 1]], col: legC }];   // the shoulder, the forearm
                sk.tube([
                    ...top,
                    { c: V(g, 0, -0.45 * H, 0), r: lr * (hind ? 0.8 : 0.85), w: [[g, 1]], col: legC },
                    { c: V(g, 0, -0.7 * H, 0), r: lr * 0.8, w: [[g, 1]], col: legC },
                    { c: V(g, 0, -0.74 * H, 0.01), r: lr * 0.95, w: [[g, 1]], col: dark },   // the hoof or paw
                    { c: V(g, 0, -0.78 * H, 0.015), r: lr, w: [[g, 1]], col: dark },
                ], { seg: 6, cap: true, mat: 'double' });
            }
            sk.section('tail');
            if (tail) {
                const T = (pts, col = tailC) => sk.tube(pts.map(([x, y, z, rr, c2]) => ({ c: V(tail, x, y, z), r: rr, w: [[tail, 1]], col: c2 ?? col })), { seg: 6, cap: true, mat: 'double' });
                if (foxy) T([[0, 0, 0.03, 0.04], [0, -0.04, -0.1, 0.062], [0, -0.09, -0.24, 0.088], [0, -0.13, -0.36, 0.08, belly], [0, -0.155, -0.46, 0.045, belly], [0, -0.165, -0.52, 0.006, belly]].map(([x, y, z, q, c]) => [x, y * fu, z * fu, q * fu, c]));   /* (a full brush, its end white) */
                else if (K.tail === 'brush') T([[0, 0, 0.02, 0.05], [0, -0.08, -0.16, 0.085], [0, -0.13, -0.27, 0.08], [0, -0.16, -0.34, 0.07, belly], [0, -0.2, -0.44, 0.02, belly]]);   // (its last third white: the user's note on the fox)
                else if (K.tail === 'thin') T([[0, 0, 0, 0.034], [0, -K.len * 0.3, -K.len * 0.12, 0.026], [0, -K.len * 0.45, -K.len * 0.15, 0.04, dark], [0, -K.len * 0.55, -K.len * 0.17, 0.02, dark]]);   // (thick enough to see; a tuft)
                else if (K.tail === 'bushy') { const L = K.len * (K.tailK ?? 1); T([[0, 0, 0, L * 0.08], [0, L * 0.35, -L * 0.32, L * 0.24], [0, L * 0.85, -L * 0.38, L * 0.3], [0, L * 1.25, -L * 0.15, L * 0.26], [0, L * 1.42, L * 0.12, L * 0.12], [0, L * 1.4, L * 0.24, L * 0.03]]); }   // (fuller, curling over at its end: the sheets' squirrel)   // (a squirrel's: big, curled up over its back)
                else if (K.tail === 'long') { const q = Math.min(1, K.len / 0.22); T([[0, 0, 0, 0.011 * q], [0, -0.02, -K.len * 0.5, 0.008 * q], [0, -0.03, -K.len * 1.0, 0.005 * q], [0, -0.03, -K.len * 1.2, 0.002 * q]], K.tailC ? tailC : '#c89a8a'); }   // (the sheet's rat: a dark grey tail)   // (a rat's: long and bare)
                else if (K.tail === 'thick') { const r0 = K.h * 0.34; T([[0, 0, 0, r0], [0, -0.04, -K.len * 0.25, r0 * 0.8], [0, -0.08, -K.len * 0.5, r0 * 0.5], [0, -0.1, -K.len * 0.72, r0 * 0.2], [0, -0.1, -K.len * 0.85, 0.01]]); }   // (a crocodile's)
                else if (K.tail === 'curl') { const q = K.tailK ?? 1; T([[0, 0, 0, 0.026 * q], [0, 0.045 * q, -0.045 * q, 0.024 * q], [0, 0.08 * q, 0.0, 0.022 * q], [0, 0.045 * q, 0.035 * q, 0.018 * q]]); }
                else if (K.tail === 'cat') { const L = K.len; T([[0, 0, 0, L * 0.075], [0, -L * 0.05, -L * 0.25, L * 0.065], [0, L * 0.12, -L * 0.48, L * 0.058], [0, L * 0.38, -L * 0.56, L * 0.05], [0, L * 0.55, -L * 0.48, L * 0.025]]); }   // (a cat's: long, carried up, its tip curling over)
                else if (K.tail === 'none') { /* (a frog) */ }
                else if (K.tail === 'puff') T([[0, 0, 0.0, 0.03, belly], [0, 0.01, -0.04, 0.055, belly], [0, 0.01, -0.07, 0.02, belly]]);
                else T([[0, 0, 0.02, 0.05], [0, -0.02, -0.05, 0.045], [0, -0.04, -0.08, 0.015]]);   // a stub
            }
        }
        if (dry) return { points: sk.build().points, bones };
        return { mesh: sk.build() };
    };
    const out = beast(buildLayered(root, kind, gen, layer));
    if (out?.mesh && (K.patches || K.saddle || K.stripes || K.underside)) {   // (markings painted on the body's own colours — kept under the Sculptor's paint)
        const col = out.mesh.geometry.attributes.color, base = out.mesh.geometry.attributes.colorBase; if (base) col.copy(base);
        if (K.patches) paintPatches(out.mesh, root, body, K, hex(K.patches), fur, head, parts.legs.map(l => l.g));
        if (K.saddle || K.stripes || K.underside) paintMarkings(out.mesh, root, body, K);
        if (base) base.copy(col);
        if (foxy) markCoat(out.mesh, fu, foxMark(fur, belly, legC));
        if (base) applyPaint(out.mesh, out.mesh.userData.paint);
    }
    return out;
}
// a dog's dark saddle over its back, a chipmunk's dark stripes down it (2026-11-27) — face by face, from where each face lies
function paintMarkings(mesh, root, body, K) {
    const pos = mesh.geometry.attributes.position, col = mesh.geometry.attributes.color, keys = mesh.userData.editKeys, pts = mesh.userData.points;
    root.updateMatrixWorld(true);
    const inv = body.matrixWorld.clone().invert().multiply(mesh.matrixWorld), v = new THREE.Vector3(), c = new THREE.Vector3(), r = K.h * 0.38, hl = K.len * 0.5;
    const dark = new THREE.Color(K.saddle ?? K.stripes), light = new THREE.Color(K.belly ?? K.fur);
    for (let f = 0; f + 2 < pos.count; f += 3) {
        const sec = (pts.get(keys[f])?.t ?? '').split('.')[0]; if (sec !== 'torso' && sec !== 'tail') continue;
        c.set(0, 0, 0); for (let j = 0; j < 3; j++) { v.fromBufferAttribute(pos, f + j).applyMatrix4(inv); c.add(v); } c.multiplyScalar(1 / 3);
        let to = null;
        if (K.saddle && sec === 'torso' && c.y > r * 0.2 && c.z > -hl * 0.95 && c.z < hl * 0.7) to = dark;   // the saddle: the back, from the rump to behind the shoulders
        if (K.saddle && sec === 'tail' && c.y > -r * 0.2) to = dark;
        if (K.stripes && sec === 'torso' && c.y > 0 && c.z > -hl && c.z < hl * 0.9) { const ax = Math.abs(c.x) / r; to = ax < 0.12 || (ax > 0.42 && ax < 0.55) ? dark : ax >= 0.55 && ax < 0.72 ? light : null; }   // a dark stripe down the spine, light and dark ones at the sides
        if (!to && K.underside && sec === 'torso' && c.y < -r * 0.35 && c.z < hl * 1.1) to = light;   // (a pale belly and chest, as the sheets: the rat, the squirrel, the crocodile…)
        if (!to && K.underside && sec === 'torso' && c.z > hl * 0.55 && c.y < r * 0.1 && Math.abs(c.x) < r * 0.55) to = light;   // (the chest and throat)
        if (to) for (let j = 0; j < 3; j++) col.setXYZ(f + j, to.r, to.g, to.b);
    }
    col.needsUpdate = true;
}

// A cow's patches (2026-11-26): a few irregular spots on the body and the face — a face whose middle falls inside a spot
// (an ellipsoid with a wobbling edge) takes the patch colour; only the coat's own faces (not the hooves, the nose, the horns)
function paintPatches(mesh, root, body, K, patchC, furC, head = null, legs = []) {
    const hl = K.len * 0.5, r = K.h * 0.38, hs = K.h * 0.34;
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), frame = g => inv.clone().multiply(g.matrixWorld);
    const toRoot = frame(body);
    const spots = [[0.85, 0.25, 0.35, 0.5], [-0.85, 0.35, -0.35, 0.55], [0.1, 0.95, -0.05, 0.42], [0.75, -0.05, -0.7, 0.38], [-0.75, 0.05, 0.6, 0.4], [-0.3, 0.8, 0.85, 0.3], [0.5, 0.9, -0.85, 0.33]]
        .map(([x, y, z, k]) => ({ c: new THREE.Vector3(x * r, y * r, z * hl).applyMatrix4(toRoot), k: k * r * 0.8 }));
    // on the head too (2026-11-26: "add spots on the head too"): round one eye, one on the crown — in the head's own frame
    if (head) { const H = frame(head); for (const [x, y, z, k] of [[0.55, 0.3, 0.35, 0.42], [-0.2, 0.7, -0.1, 0.38], [-0.6, -0.1, 0.0, 0.3]]) spots.push({ c: new THREE.Vector3(x * hs, y * hs, z * hs).applyMatrix4(H), k: k * hs }); }
    // and on the legs ("on the legs too"): not all alike — high on one, low on another, none on the last
    const legSpots = [[-0.12, 0.6], [-0.55, 0.5], [-0.2, 0.55], null];
    legs.forEach((g, i) => { const sp = legSpots[i % legSpots.length]; if (sp) spots.push({ c: new THREE.Vector3(K.legs * 0.25 * (i % 2 ? -1 : 1), sp[0] * K.h, 0).applyMatrix4(frame(g)), k: sp[1] * K.h * 0.38 }); });
    const pos = mesh.geometry.attributes.position, col = mesh.geometry.attributes.color, fur = new THREE.Color(furC), patch = new THREE.Color(patchC);
    const m = new THREE.Vector3(), a = new THREE.Color();
    // by quads (a loft's faces come in pairs): both triangles of a face take the same colour — no zigzag
    for (let i = 0; i + 6 <= pos.count; i += 6) {
        a.fromBufferAttribute(col, i); if (Math.abs(a.r - fur.r) + Math.abs(a.g - fur.g) + Math.abs(a.b - fur.b) > 0.03) continue;   // (not the coat)
        m.set(0, 0, 0); for (let k = 0; k < 6; k++) m.x += pos.getX(i + k) / 6, m.y += pos.getY(i + k) / 6, m.z += pos.getZ(i + k) / 6;
        const inSpot = spots.some(sp => { const d = m.distanceTo(sp.c), wob = 1 + 0.25 * Math.sin(m.x * 37 + m.z * 19) + 0.18 * Math.sin(m.y * 27 - m.z * 31); return d < sp.k * wob; });
        if (inSpot) for (let k = 0; k < 6; k++) col.setXYZ(i + k, patch.r, patch.g, patch.b);
    }
    col.needsUpdate = true;
    void hs;
}

// The spiders on v2 (2026-12-02, after the user's tarantula sheet, docs/3d/creatures/spider_reference.jpg): a big oval
// abdomen with chevrons down its back, a flatter cephalothorax rimmed in the band colour, furred fangs and palps in front,
// eight thick legs arching high at the knee and down to the ground — dark, banded at the knee and up the shin. The legs are
// the beast's own leg joints (it walks them as before); the body hangs on a core joint. queen: twice the size, violet bands.
export function buildSpiderV2(root, legs, { k = 1, queen = false, colors = null, layer = queen ? 'spider_queen' : 'giant_spider' } = {}) {
    const core = new THREE.Group(); root.add(core);
    let dark = queen ? '#241a2a' : '#2e2622', body = queen ? '#2a2030' : '#3a2e26', band = queen ? '#7a3aa8' : '#c8642a', fuzz = queen ? '#30243a' : '#3e2e24';
    if (colors) { const c = new THREE.Color(colors[0]); dark = '#' + c.clone().multiplyScalar(0.8).getHexString(); body = colors[0]; band = colors[1]; fuzz = '#' + c.clone().multiplyScalar(1.1).getHexString(); }   // (2026-12-05: the small spiders' colours)
    const bones = [core, ...legs];
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const gen = ({ edits = null, dry = false, topo = null } = {}) => {
        root.updateMatrixWorld(true);
        const sk = createSkin(root, bones, { edits, dry, topo }), V = (g, x, y, z) => sk.at(g, x, y, z), W = [[core, 1]];
        // the cephalothorax: upright rings front to back, flat on top, rimmed
        sk.section('torso');
        const ceph = [[0.46, 0.1, 0.06], [0.4, 0.2, 0.1], [0.28, 0.27, 0.13], [0.12, 0.25, 0.12], [-0.02, 0.12, 0.08]];
        sk.loft(ceph.map(([z, rx, ry], i) => ({ c: V(core, 0, 0.5 * k, z * k), rx: rx * k, rz: ry * k, w: W, col: i === 2 ? band : body })), { seg: 10, axis: 'z', cap: true, capStart: true, mat: 'double' });
        // the abdomen: a big oval, chevrons down its back (the upper faces of every other ring)
        sk.section('abdomen');
        const abd = [[-0.06, 0.12, 0.11], [-0.18, 0.3, 0.27], [-0.36, 0.41, 0.36], [-0.56, 0.42, 0.37], [-0.76, 0.34, 0.3], [-0.92, 0.16, 0.14]];
        sk.loft(abd.map(([z, rx, ry], i) => ({ c: V(core, 0, 0.64 * k, z * k), rx: rx * k, rz: ry * k, w: W, col: i % 2 && i < 5 ? (th => (Math.abs(Math.atan2(Math.sin(th), Math.cos(th))) < 0.75 ? band : dark)) : dark })), { seg: 12, axis: 'z', cap: true, capStart: true, mat: 'double' });
        // the fangs (chelicerae) and the palps, furred
        sk.section('face');
        for (const s of [1, -1]) {
            sk.tube([{ c: V(core, s * 0.055 * k, 0.5 * k, 0.42 * k), r: 0.055 * k, w: W, col: fuzz }, { c: V(core, s * 0.055 * k, 0.4 * k, 0.53 * k), r: 0.045 * k, w: W, col: fuzz }, { c: V(core, s * 0.05 * k, 0.33 * k, 0.55 * k), r: 0.02 * k, w: W, col: '#1a1410' }], { seg: 6, mat: 'double' });
            sk.tube([{ c: V(core, s * 0.12 * k, 0.46 * k, 0.4 * k), r: 0.035 * k, w: W, col: dark }, { c: V(core, s * 0.2 * k, 0.42 * k, 0.6 * k), r: 0.032 * k, w: W, col: band }, { c: V(core, s * 0.22 * k, 0.3 * k, 0.66 * k), r: 0.03 * k, w: W, col: dark }, { c: V(core, s * 0.23 * k, 0.04 * k, 0.72 * k), r: 0.022 * k, w: W, col: dark }], { seg: 6, mat: 'double' });
        }
        // the legs, in each leg joint's own frame (x outward, y up): up to the knee, down to the foot
        sk.section('legs');
        legs.forEach(g => {
            const s = Math.sign(g.position.x) || 1, L = 0.6 * k, h = g.position.y, w = [[g, 1]];
            const A = [-s * 0.03 * k, 0], B = [s * 0.45 * L, 0.42 * L], C = [s * 0.98 * L, 0.02 * L], D = [s * 1.28 * L, -h + 0.02 * k];
            const P = [[A, 0.062, dark], [lerp(A, B, 0.82), 0.058, band], [B, 0.06, band], [lerp(B, C, 0.18), 0.052, dark], [lerp(B, C, 0.5), 0.048, band], [lerp(B, C, 0.66), 0.046, dark], [C, 0.04, dark], [lerp(C, D, 0.6), 0.032, dark], [D, 0.018, dark]];
            sk.tube(P.map(([[x, y], r, col]) => ({ c: V(g, x, y, 0), r: r * k, w, col })), { seg: 6, mat: 'double' });
        });
        return dry ? { points: sk.build().points, bones } : { mesh: sk.build() };
    };
    return beast(buildLayered(root, layer, gen, layer));
}

// The hawks on v2 (2026-12-02, after the user's red-tailed hawk sheet, docs/3d/creatures/hawk_reference.jpg): a teardrop body,
// dark above and pale below, a round head with a hooked beak, broad wings fingered at the tips (pale beneath), a fanned tail
// in bands. The wings are the beast's own wing pivots (it flaps them as before); the body hangs on a core joint, the head
// forward along +z. k: the size (the Cinder Hawk 1, the Gloom-Beak ~1.7).
export function buildBirdV2(root, wingL, wingR, { k = 1, back = '#6a4228', belly = '#e6d8bc', wingTop = '#5e3a24', wingUnder = '#d8c8a8', tail = '#b0502a', tailBand = '#5a2a18', beak = '#3a3634', layer } = {}) {
    const core = new THREE.Group(); root.add(core);
    const bones = [core, wingL, wingR];
    const gen = ({ edits = null, dry = false, topo = null } = {}) => {
        root.updateMatrixWorld(true);
        const sk = createSkin(root, bones, { edits, dry, topo }), V = (g, x, y, z) => sk.at(g, x, y, z), W = [[core, 1]];
        const coat = th => (Math.cos(th) > -0.1 ? back : belly);   // (θ 0: the top — the back dark, the breast and belly pale)
        sk.section('torso');
        const B = [[-0.27, 0.04, 0.035], [-0.16, 0.12, 0.11], [-0.02, 0.16, 0.15], [0.1, 0.15, 0.15], [0.19, 0.1, 0.11]];
        sk.loft(B.map(([z, rx, ry]) => ({ c: V(core, 0, 0, z * k), rx: rx * k, rz: ry * k, w: W, col: coat })), { seg: 10, axis: 'z', cap: false, capStart: true, mat: 'double' });
        sk.section('head');
        const H = [[0.19, 0.1, 0.11, 0.0], [0.25, 0.11, 0.115, 0.03], [0.32, 0.1, 0.1, 0.05], [0.38, 0.06, 0.06, 0.05], [0.41, 0.02, 0.02, 0.045]];
        sk.loft(H.map(([z, rx, ry, dy]) => ({ c: V(core, 0, dy * k, z * k), rx: rx * k, rz: ry * k, w: W, col: th => (Math.cos(th) > 0.2 ? back : belly) })), { seg: 10, axis: 'z', cap: true, mat: 'double' });
        sk.tube([{ c: V(core, 0, 0.055 * k, 0.385 * k), r: 0.028 * k, w: W, col: beak }, { c: V(core, 0, 0.04 * k, 0.45 * k), r: 0.018 * k, w: W, col: beak }, { c: V(core, 0, 0.0, 0.47 * k), r: 0.006 * k, w: W, col: beak }], { seg: 5, mat: 'double' });   // the hooked beak
        // the tail: a fan in three bands behind the body, drawn above and beneath
        sk.section('tail');
        const T = (z0, z1, w0, w1, col) => { const pts = [[-w0, z0], [w0, z0], [w1, z1], [0, z1 - 0.02], [-w1, z1]]; for (const s of [1, -1]) sk.poly(pts.map(([x, z]) => ({ p: V(core, x * k, s * 0.006 * k, z * k), w: W })), col, V(core, 0, -s * 0.2 * k, (z0 + z1) / 2 * k)); };
        T(-0.24, -0.36, 0.035, 0.09, tail); T(-0.36, -0.44, 0.09, 0.12, tailBand); T(-0.44, -0.52, 0.12, 0.13, tail);
        // the wings, in each pivot's frame (x outward, z forward): a broad leading edge, the primaries fingered at the tip
        sk.section('wings');
        for (const [g, s] of [[wingL, 1], [wingR, -1]]) {
            const L = 0.78 * k, w = [[g, 1]];
            const out = [[0, 0.12], [0.3, 0.14], [0.56, 0.12], [0.8, 0.06], [1.0, -0.02], [0.93, -0.12], [0.86, -0.08], [0.82, -0.2], [0.72, -0.15], [0.66, -0.27], [0.55, -0.24], [0.42, -0.3], [0.2, -0.27], [0, -0.22]];
            const fan = [[0.4, -0.06], ...out, out[0]];   // (fanned from the wing's middle: the fingered tips stay flat, none folded over)
            for (const [dy, col] of [[0.008, wingTop], [-0.008, wingUnder]]) sk.poly(fan.map(([x, z]) => ({ p: V(g, s * x * L, dy * k, z * k), w })), col, V(g, s * 0.4 * L, -Math.sign(dy) * 0.3 * k, -0.05 * k));
        }
        return dry ? { points: sk.build().points, bones } : { mesh: sk.build() };
    };
    return beast(buildLayered(root, layer, gen, layer));
}

// The deer on v2 (2026-12-02, TODO §5; the user's deer sheet, a stag): over the deer's own joints — the body, the neck it
// lowers to graze, the head, each leg's upper and lower part, the tail — so its walk, gallop and grazing are unchanged. A deep
// chest and a round rump, pale beneath, at the throat and the tail; the hind thighs heavier than the forelegs; dark hooves
// and muzzle; ears with thickness. (The stag's antlers stay the classic ones, on the head.)
export function buildDeerV2(d, { fur = '#7d4f2c', belly = '#e6d6b8', stag = false, layer = 'deer' } = {}) {   // (2026-12-26: its own anatomy — wild.js)
    const { root, body, neck, head, tail, legs } = d, pair = deer.joints(d), bones = [body, neck, head, tail, ...legs.flatMap(l => [l.upper, l.lower])];
    const out = beast(buildLayered(root, layer, ({ edits = null, dry = false, topo = null } = {}) => { root.updateMatrixWorld(true); const sk = createSkin(root, bones, { edits, dry, topo }); deer.build(sk, d, { fur, stag, pair }); return dry ? { points: sk.build().points, bones } : { mesh: sk.build() }; }, layer));
    if (out?.mesh) { markCoat(out.mesh, 1, deer.mark({ fur, belly, stag })); applyPaint(out.mesh, out.mesh.userData.paint); }
    return out;
}
