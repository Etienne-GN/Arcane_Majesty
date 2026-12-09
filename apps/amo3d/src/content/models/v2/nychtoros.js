// Nychtoros (2026-12-02, after the user's sheet, docs/3d/characters/nychtoros_reference.jpg): a towering tattered wraith —
// a deep cowl over a void where a face should be, two violet eyes in it, a robe in grey rags to the floor with a jagged hem,
// ragged bell sleeves over forearms like old bark, long shreds trailing from the shoulders. Built on the male base (so he walks
// and his arms swing as any figure), every rag part of the body's own mesh (one draw call), shaped in his own layer — the
// look's body shape 'nychtoros' (stacked on the man's layers: edited in the Sculptor without touching the male base).
import * as THREE from 'three';
import { buildBase } from './base.js';
import { buildLayered } from './creatures.js';

const ROBE = '#3a3a40', ROBE_D = '#2a2a30', BARK = '#4a4234', VOID = '#0c0a10';
const jag = (th, k = 0) => Math.sin(th * 7.3 + k) * 0.5 + Math.sin(th * 13.1 + k * 2.1) * 0.5;   // (-1…1: a ragged edge round a ring)
const wrap = th => Math.atan2(Math.sin(th), Math.cos(th));

export function buildNychtoros(ctx) {
    const outfit = {
        torso: y => (y > 1.62 ? VOID : ROBE),
        arm: (part, y) => (part === 'fore' && y < -0.1 ? BARK : ROBE),
        leg: () => ROBE_D,
        foot: ROBE_D,
        // (the rags: a skinned piece of their own on the body's joints, shaped in the layer 'nychtoros' — the body's own pass
        // skips an outfit's extras when it maps the layers, so they could not be sculpted inside the body's mesh)
        extra: ({ root, createSkin, body, hips, spine, head, arms, legs, hk }) => {
            const bones = [head, spine, hips, legs.L.thigh, legs.R.thigh, arms.L.fore, arms.R.fore];
            const gen = ({ edits = null, dry = false, topo = null } = {}) => {
            root.updateMatrixWorld(true);
            const sk = createSkin(root, bones, { edits, dry, topo }), V = (g, x, y, z) => sk.at(g, x, y, z);
            // the cowl: a deep hood round the head and down onto the shoulders, open at the face; its peak falling back
            sk.section('hood');
            const H = [[0.41, 0.03, 0.03, 0.0], [0.37, 0.1, 0.11, -0.01], [0.31, 0.15, 0.16, -0.015], [0.22, 0.17, 0.18, -0.02], [0.12, 0.18, 0.19, -0.03], [0.02, 0.2, 0.2, -0.04], [-0.08, 0.27, 0.23, -0.04]];
            sk.loft(H.map(([y, rx, rz, z]) => ({ c: V(head, 0, y * hk, z * hk), rx: rx * hk, rz: rz * hk, w: y > 0.05 ? [[head, 1]] : [[head, 0.4], [spine, 0.6]], col: ROBE })), { seg: 14, from: 0.72, to: Math.PI * 2 - 0.72, mat: 'double' });
            sk.tube([{ c: V(head, 0, 0.4 * hk, -0.03 * hk), r: 0.04 * hk, w: [[head, 1]], col: ROBE }, { c: V(head, 0, 0.45 * hk, -0.1 * hk), r: 0.022 * hk, w: [[head, 1]], col: ROBE }, { c: V(head, 0, 0.44 * hk, -0.16 * hk), r: 0.005, w: [[head, 1]], col: ROBE_D }], { seg: 6, mat: 'double' });
            // the robe from the waist to the floor, its hem in rags; the front swings with the legs, the back with the hips
            sk.section('skirt');
            const rows = [[1.06, 0.2, 0.15], [0.95, 0.24, 0.19], [0.75, 0.29, 0.24], [0.5, 0.33, 0.27], [0.27, 0.36, 0.3], [0.04, 0.39, 0.32]];
            const w = k => th => { const a = wrap(th), lw = k * Math.max(0, Math.cos(a)) * 0.75, side = a > 0 ? legs.L : legs.R; return lw > 1e-3 ? [[hips, 1 - lw], [side.thigh, lw]] : [[hips, 1]]; };
            sk.loft(rows.map(([y, rx, rz], i) => ({ c: V(body, 0, y, -0.005), rx, rz, w: w(i / (rows.length - 1)), col: th => ((Math.floor((wrap(th) + Math.PI) * 2.2) % 2) ? ROBE : ROBE_D), dy: i === rows.length - 1 ? (th => jag(th) * 0.09 + 0.04) : i === rows.length - 2 ? (th => jag(th, 1.7) * 0.025) : undefined })), { seg: 18, mat: 'double' });
            // the sleeves: ragged bells over the forearms
            sk.section('sleeves');
            for (const s of ['L', 'R']) {
                const f = arms[s].fore;
                sk.loft([[0.0, 0.065], [-0.1, 0.085], [-0.2, 0.11], [-0.27, 0.13]].map(([y, r], i, A) => ({ c: V(f, 0, y, 0), rx: r, rz: r, w: [[f, 1]], col: ROBE, dy: i === A.length - 1 ? (th => jag(th, s === 'L' ? 0.4 : 2.2) * 0.04) : undefined })), { seg: 10, mat: 'double' });
            }
            // the shreds: long rags trailing from the shoulders and the back, down past the knees
            sk.section('shreds');
            for (let i = 0; i < 7; i++) {
                const a = Math.PI * (0.62 + i * 0.13), x = Math.sin(a) * 0.2, z = Math.cos(a) * 0.15, len = 0.75 + (i % 3) * 0.18;
                sk.tube([0, 0.3, 0.6, 1].map((t, j) => ({ c: t < 0.3 ? V(spine, x * (1 + t * 0.6), 0.48 - t * 0.5, z * (1 + t * 0.5)) : V(hips, x * (1.3 + t * 0.4), 0.5 - t * len, z * 1.4 - t * 0.05), r: (0.05 - j * 0.012) * (j === 3 ? 0.3 : 1), rz: 0.012, w: t < 0.3 ? [[spine, 1]] : [[spine, 0.3], [hips, 0.7]], col: j % 2 ? ROBE_D : ROBE })), { seg: 4, mat: 'double' });
            }
            return dry ? { points: sk.build().points, bones } : { mesh: sk.build() };
            };
            const made = buildLayered(root, 'nychtoros', gen, 'nychtoros');
            if (made?.mesh) { made.mesh.userData.garment = 'robe'; made.mesh.name = 'nychtoros_rags'; }   // (garment: the Sculptor edits the body as the body, the rags as 'Nychtoros · rags')
        },
    };
    // (2026-12-09: on the male base, as everyone — he was made on the old v2 male)
    const out = buildBase(ctx, { sex: 'male', skin: VOID, bald: true, outfit });
    // the void in the hood: no face to see — only two violet eyes
    // (the eyes where the body's own eyes are — read off its face before it is hidden: they follow any head shape, 2026-12-09)
    const at = { 1: null, [-1]: null }, white = new THREE.Color('#efe9df');
    ctx.root.updateMatrixWorld(true);
    ctx.root.traverse(o => {
        if (!o.userData?.face || !o.geometry?.attributes?.color || at[1]) return;
        const pos = o.geometry.attributes.position, col = o.geometry.attributes.color, sum = { 1: [0, 0, 0, 0], [-1]: [0, 0, 0, 0] }, c = new THREE.Color();
        for (let v = 0; v < pos.count; v++) { c.fromBufferAttribute(col, v); if (Math.abs(c.r - white.r) + Math.abs(c.g - white.g) + Math.abs(c.b - white.b) > 0.05) continue; const q = sum[pos.getX(v) > 0 ? 1 : -1]; q[0] += pos.getX(v); q[1] += pos.getY(v); q[2] += pos.getZ(v); q[3]++; }
        for (const k of [1, -1]) { const q = sum[k]; if (q[3]) at[k] = ctx.head.worldToLocal(o.localToWorld(new THREE.Vector3(q[0] / q[3], q[1] / q[3], q[2] / q[3]))); }
    });
    ctx.root.traverse(o => { if (o.userData?.face || o.userData?.mouth) o.visible = false; });
    const E = new THREE.MeshBasicMaterial({ color: 0xb07aff, toneMapped: false });
    for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.012, 0.01), E); if (at[s]) e.position.copy(at[s]).add(new THREE.Vector3(0, 0, 0.004)); else e.position.set(s * 0.036, 0.186, 0.108); e.rotation.z = s * -0.28; e.userData.keep = e.userData.v2 = true; ctx.head.add(e); }
    return out;
}
