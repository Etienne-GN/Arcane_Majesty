// Elira Nightshade (2026-12-30), after the user's picture: docs/3d/characters/elira_reference.jpg — Eldrin's older sister, as
// she is in his campaign. On the female base's body: an oval face with a strong jaw, straight brows, blue eyes; long wavy
// black hair, its top drawn back, a braid ringed in metal before each shoulder; a long dark leather coat with tooled
// lapels over a laced vest, a worn scarf, a torn cloak down her back, a strap across, two belts, daggers, a pouch, engraved
// bracers. Lit round.
import { buildBase } from './base.js';
import { LITE } from '../../../engine/lib.js';
import { sculptKit, dropFaces, V3, col, clamp, sm, mix, PI, TAU, rnd } from './kit.js';
import { sculptFace, hairChain } from './face.js';
import { gearKit, braid, tone, tooth } from './gear.js';

const C = { skin: '#c99a7c', lip: '#a5625a', hair: '#14100f', hairHi: '#3a2a24', coat: '#3f3733', coatLo: '#241e1c', edge: '#6b4632', vest: '#4a3b31', scroll: '#7d6644', scrollHi: '#a48a5e', scarf: '#3a3a40', cloak: '#34363e', cloakIn: '#1c1d22',
    strap: '#5b3627', strapLo: '#38211a', metal: '#8d8067', steel: '#8f8c86', trousers: '#2a2627', boot: '#3b2a22', bracer: '#3f322b', bracerHi: '#85705a' };

const HEAD = [
    [0.121, 0.0035, 0, -0.02, 0, 2, 0], [0.116, 0.03, 0.036, -0.06, 0, 2, 0], [0.104, 0.0515, 0.064, -0.088, 0, 2.05, 0], [0.082, 0.0665, 0.0862, -0.105, 0, 2.1, 0], [0.053, 0.0738, 0.0968, -0.1125, 0, 2.2, 0], [0.024, 0.0758, 0.1005, -0.113, 0, 2.25, 0],
    [0, 0.0757, 0.0988, -0.109, 0, 2.25, 0], [-0.0280, 0.0735, 0.097, -0.101, 0, 2.18, 0], [-0.0513, 0.07, 0.0955, -0.09, 0, 2.12, 0], [-0.0712, 0.0642, 0.0942, -0.079, 0.003, 2.02, 0], [-0.0891, 0.0592, 0.0942, -0.07, 0.011, 1.95, 0], [-0.1043, 0.0546, 0.0928, -0.065, 0.0195, 1.84, 0],
    [-0.1151, 0.0507, 0.0888, -0.063, 0.027, 1.78, 0], [-0.1215, 0.0482, 0.081, -0.0622, 0.032, 1.75, 0], [-0.1253, 0.0463, 0.0665, -0.0616, 0.036, 1.76, 0.003], [-0.1288, 0.0466, 0.048, -0.0616, 0.039, 1.88, 0.01], [-0.1331, 0.0452, 0.036, -0.0616, 0.036, 2, 0.016], [-0.1402, 0.045, 0.0325, -0.062, 0.027, 2, 0.012], [-0.1581, 0.0457, 0.031, -0.064, 0.012, 2, 0.002], [-0.1912, 0.048, 0.031, -0.069, 0, 2, 0],
];
const G = (x, y, cx, cy, sx, sy, a) => a * Math.exp(-(((Math.abs(x) - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
function relief(x, y0) {
    const y = y0 > -0.04 ? y0 : -0.04 + (y0 + 0.04) / 0.945;   // (the lower face drawn up a little)
    let d = G(x, y, 0.036, 0.0205, 0.025, 0.0085, 0.0038) + G(x, y, 0, 0.0165, 0.013, 0.011, 0.0024);   // the brow
    d += G(x, y, 0.036, -0.001, 0.0195, 0.0135, -0.0088) + G(x, y, 0.018, 0, 0.0075, 0.012, -0.005);   // the sockets
    d += G(x, y, 0.0545, -0.034, 0.02, 0.0145, 0.0052) + G(x, y, 0.05, -0.072, 0.018, 0.021, -0.0016);   // the cheekbones
    const t = clamp((0.013 - y) / 0.06), tip = y < -0.0465 ? Math.exp(-(((y + 0.0465) / 0.0078) ** 2)) : 1;   // the nose: long, straight, a rounded tip
    d += (0.0062 + 0.0168 * Math.pow(t, 1.1)) * tip * Math.exp(-((x / (0.0063 + 0.0036 * t)) ** 2)) * sm(0.03, 0.01, y) + G(x, y, 0.0113, -0.0472, 0.0052, 0.0056, 0.0068);
    d += G(x, y, 0, -0.0785, 0.03, 0.0185, 0.0042) + G(x, y, 0.0065, -0.0738, 0.0135, 0.0046, 0.0022) + G(x, y, 0, -0.0885, 0.0175, 0.0062, 0.0052) + G(x, y, 0, -0.081, 0.023, 0.0017, -0.0034);   // the lips
    return d + G(x, y, 0, -0.101, 0.021, 0.0064, -0.002) + G(x, y, 0, -0.1155, 0.022, 0.0115, 0.0064);   // the chin
}
const ROWS = [0.121, 0.116, 0.104, 0.082, 0.058, 0.04, 0.029, 0.021, 0.0135, 0.0065, 0, -0.0065, -0.0125, -0.0200, -0.0280, -0.0360, -0.0419, -0.0471, -0.0523, -0.0580, -0.0636, -0.0682, -0.0719, -0.0754, -0.0787, -0.0825, -0.0863, -0.0907, -0.0967, -0.1033, -0.1095, -0.1151, -0.1215, -0.1253, -0.1288, -0.1331, -0.1402, -0.1581, -0.1723, -0.1912];
function skinTone(x, y, z) {
    const c = col(C.skin), ax = Math.abs(x), front = sm(0, 0.05, z), g = (cx, cy, sx, sy) => Math.exp(-(((ax - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
    c.lerp(col('#b8735c'), 0.26 * g(0.044, -0.037, 0.021, 0.018) + 0.2 * g(0, -0.042, 0.012, 0.012)); c.lerp(col('#7d5344'), 0.34 * g(0.0365, 0.002, 0.021, 0.011) * front);
    if (ax < 0.014 && y < -0.052 && y > -0.0545 && z > 0.085) c.multiplyScalar(0.62);
    return c.lerp(col(C.hair), 0.6 * sm(-0.092, -0.052, y) * sm(-0.012, -0.045, z));
}
const SKULL = { top: 0.302, w: 0.232, z: -0.006 };

export function buildElira(ctx) {
    const { root, look, hips, spine, head, arms, legs } = ctx, eyes = look?.face?.eyes ?? '#4f86c4';
    for (const k of ['L', 'R']) for (const g of [arms[k].upper, arms[k].fore]) g.userData.kitLimb = true;
    const body0 = buildBase({ ...ctx, look: { ...look, facialHair: { style: 'none' }, hair: { ...look.hair, style: 'bald' } } }, {
        sex: 'female', skin: C.skin, cloth: C.trousers, hair: C.hair, bald: true,
        outfit: {
            torso: (y, th, base) => (y > 1.49 ? C.skin : y > 1.4 && Math.abs(th) < 0.3 ? C.skin : y > 1.07 ? (Math.abs(th) < 0.7 ? C.vest : C.coat) : C.trousers),
            arm: (part, y) => (part === 'upper' || y > -0.26 ? C.coat : C.skin),
            leg: (part, y) => (part === 'thigh' || y > -0.06 ? C.trousers : C.boot), foot: C.boot,
        },
    });
    const { mesh } = body0; for (const m of [].concat(mesh.material)) m.emissive?.set(0);
    for (const o of [...root.children]) if (o.isSkinnedMesh && o !== mesh && o.skeleton.bones.length === 1) { root.remove(o); o.geometry.dispose(); }
    const K = sculptKit({ root, mesh, spine }), { at, grid, box, trace, path, soft, axial, limbSurf, facesOf, tagOf, bp, bi, bw, B, CZ } = K;
    const H0 = at(head), EY = H0.y + 0.172, HZ = H0.z + 0.002, hw = [[head, 1]];

    // ---- the face ----
    const face = sculptFace(K, { head, spine, EY, HZ, HEAD, ROWS, relief, skinTone, C, det: {} }), { F, lock, cr, SC, scalp: S } = face;
    for (const s of [-1, 1]) {
        face.eye(s, { ex: 0.0362, ey: -0.001, rw: 0.0198, up: 0.0074, lo: 0.0058, tilt: 0.0022, iris: 0.0083, pupil: 0.0033, eyes, rim: '#1f3a5c', lash: '#120c0b', shade: '#8a5c49', under: '#a87860', flick: 0.0016 });
        face.brow(s, [[0.0118, 0.0128, 0.0034], [0.0172, 0.0124, 0.0054], [0.026, 0.0146, 0.0056], [0.037, 0.0178, 0.005], [0.0475, 0.0196, 0.0036], [0.0585, 0.016, 0.0012]], C.hair);
        // the ear, round, half under the hair
        const O = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, k = Math.sin(a) < 0 ? 0.8 : 1.05; return [Math.cos(a) * 0.0165 * k - Math.sin(a) * 0.005, Math.sin(a) * 0.0285]; }), er = (k, out) => O.map(([z, y]) => ({ p: V3(s * (0.0752 + out + (z < 0 ? 0.008 * -z / 0.018 : 0)), EY - 0.013 + y * k, HZ - 0.012 + z * k), w: hw }));
        grid(`ear${s}`, [er(0.98, -0.006), er(1, 0.005), er(0.84, 0.0072), er(0.62, 0.003), er(0.05, 0.0015)], i => tone(C.skin, [0.8, 0.95, 1.02, 0.78, 0.66][i]), { closed: true });
    }
    face.lips({ W: 0.0238, y0: -0.0789, hi: 0.0084, lo: 0.0102, drop: 0.0011, colour: C.lip });

    // ---- the hair: parted a little to her right, drawn loosely back, falling in waves ----
    const hairline = az => { const a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az))); return a < 0.7 ? 0.57 - 0.05 * Math.cos(a * 4) : a < 1.32 ? mix(0.6, -0.02, sm(0.7, 1.32, a)) : a < 1.95 ? mix(-0.02, 0.1, sm(1.32, 1.55, a)) - 0.56 * sm(1.65, 1.95, a) : -0.46 - 0.3 * sm(1.95, 2.6, a); };
    face.cap(hairline);
    const fall = (u, p) => { const k = sm(EY - 0.09, EY - 0.25, p.y); return [[head, 1 - k], [spine, k]].filter(([, w]) => w > 1e-3); }, PART = -0.22;
    // over the top, from the parting back over each side
    for (const s of [-1, 1]) for (let i = 0; i < (LITE ? 7 : 11); i++) { const q = rnd(i * 3 + s + 5), d = i / (LITE ? 7 : 11), a0 = PART + s * (0.05 + d * 0.5), e0 = 0.7 + d * 0.58; lock(cr([S(a0, e0, 0.003), S(a0 + s * (0.34 + 0.1 * q), e0 + 0.05 - 0.1 * d, 0.009 + 0.004 * q), S(s * (1.25 + 0.75 * d), 0.66 + 0.16 * d, 0.0135), S(s * (1.7 + 0.8 * d), 0.3 + 0.1 * q, 0.015), S(s * (2.05 + 0.75 * d), -0.1, 0.014)]), 0.026, 0.0065, q); }
    for (let i = 0; i < (LITE ? 10 : 22); i++) { const N = LITE ? 10 : 22, q = rnd(i + 140), a = mix(-1.2, 1.2, (i + 0.5) / N), h = hairline(a) + 0.005 - 0.02 * q, d = (a > PART ? 1 : -1) * 0.13; lock(cr([S(a, h, 0.0008), S(a + d * 0.4, h + 0.1, 0.007), S(a + d, h + 0.28, 0.0125), S(a + d * 1.8, h + 0.46, 0.012)]), 0.0085 + 0.004 * q, 0.0032, q, undefined, LITE ? 3 : 5); }   /* (fine hair along the forehead, drawn back) */
    // the back: long waves on a chain of joints
    const P0 = V3(0, EY - 0.03, HZ - 0.118), LEN = [0.09, 0.09, 0.1, 0.1], { chain, wAt } = hairChain(root, head, P0, LEN, 'elira_hair'), wB = (u, p) => wAt(P0.y - p.y);
    for (let i = 0; i < (LITE ? 13 : 24); i++) { const N = LITE ? 13 : 24, q = rnd(i + 21), r = rnd(i + 63), x = mix(-1, 1, (i + 0.5) / N), a = PI - x * 1.25, L = mix(0.3, 0.42, q) * (1 - 0.18 * x * x), wv = 0.013 + 0.008 * r, ph = q * 6; const w = k => wv * Math.sin(ph + k * 9);
        lock(cr([S(a, 1.32 - 0.2 * r, 0.006), S(a, 0.78, 0.014 + 0.003 * r), S(a, 0.2, 0.02 + 0.006 * r), V3(x * 0.082 + w(0.2), EY - 0.09, HZ - 0.112 + 0.05 * x * x - 0.01 * r), V3(x * 0.105 + w(0.45), EY - 0.03 - L * 0.5, HZ - 0.135 + 0.045 * x * x - 0.012 * r), V3(x * 0.118 + w(0.7), EY - 0.03 - L * 0.78, HZ - 0.15 + 0.04 * x * x), V3(x * 0.112 + w(1), EY - 0.03 - L, HZ - 0.146 + 0.03 * x * x)]), 0.023 + 0.007 * r, 0.0065, q, wB, LITE ? 6 : 12); }
    // behind the ears and forward over the shoulders, in waves; two fine loose strands by the face
    for (const s of [-1, 1]) {
        for (let i = 0; i < (LITE ? 4 : 7); i++) { const N = LITE ? 4 : 7, q = rnd(i * 5 + s + 90), k = i / (N - 1), w = u => 0.012 * Math.sin(q * 6 + u * 8), x3 = 0.095 + 0.062 * k, y3 = -0.44 + 0.13 * Math.abs(k - 0.35) + 0.04 * q;
            lock(cr([S(s * (1.3 + 0.12 * k), 0.62, 0.008), S(s * (1.62 + 0.18 * k), 0.26, 0.014), V3(s * 0.087, EY - 0.05, HZ - 0.036 - 0.014 * k), V3(s * (0.1 + 0.014 * k) + w(0.3), EY - 0.13, HZ - 0.008), V3(s * (0.112 + 0.028 * k) + w(0.5), EY - 0.215, HZ + 0.052 - 0.02 * k), V3(s * (x3 + 0.012) + w(0.75), EY - 0.31, HZ + 0.106 - 0.022 * k), V3(s * x3 + w(1), EY + y3, HZ + 0.108 - 0.02 * k)]), 0.0165 + 0.005 * q, 0.0052, q, fall, LITE ? 8 : 16); }
        for (const [a0, x, z, y3, w] of (s > 0 ? [[0.8, 0.0825, 0.044, -0.2, 0.0042]] : [[0.66, 0.08, 0.052, -0.17, 0.0036], [0.95, 0.086, 0.034, -0.25, 0.005]])) lock(cr([S(PART + s * a0, 0.7, 0.005), S(s * a0, 0.5, 0.013), V3(s * x, EY + 0.02, HZ + z), V3(s * (x + 0.006), EY - 0.06, HZ + z + 0.008), V3(s * (x - 0.003), EY + y3 * 0.7, HZ + z + 0.012), V3(s * (x + 0.012), EY + y3, HZ + z + 0.02)]), w, 0.0028, 0.4, fall, LITE ? 9 : 18);
    }
    // the braids, their ends in metal
    for (const s of [-1, 1]) braid(K, face, `br${s}`, cr([S(s * 1.12, 0.3, 0.012), V3(s * 0.093, EY - 0.05, HZ + 0.026), V3(s * 0.1, EY - 0.15, HZ + 0.05), V3(s * 0.108, EY - 0.24, HZ + 0.106), V3(s * 0.104, EY - 0.33, HZ + 0.128), V3(s * 0.1, EY - (s > 0 ? 0.42 : 0.37), HZ + 0.128)]), 0.0125, LITE ? 9 : 14, fall, { ring: C.steel });

    // ---- the clothes ----
    const SK = [[1.1, 0.132, 0.1, 0.1, 0], [1.02, 0.166, 0.126, 0.126, 0.3], [0.94, 0.192, 0.15, 0.15, 0.85], [0.8, 0.214, 0.168, 0.176, 1], [0.6, 0.24, 0.182, 0.206, 1], [0.4, 0.26, 0.192, 0.23, 1], [0.24, 0.272, 0.198, 0.244, 1]];
    const g = gearKit(K, { root, hips, spine, arms, legs, SK }), { skirt, buckle, vine } = g;
    // the vest: laced leather, a narrow open throat, bronze scrolls, small clasps
    const VN = y => 0.02 + 0.42 * sm(1.37, 1.5, y), VY = LITE ? [1.07, 1.16, 1.25, 1.33, 1.41, 1.49] : [1.07, 1.12, 1.17, 1.22, 1.27, 1.32, 1.37, 1.41, 1.45, 1.49];
    for (const s of [-1, 1]) { grid(`vest${s}`, [0, 0.12, 0.45, 0.8, 1].map((k, i) => VY.map(y => soft(y, s * mix(VN(y), 0.86, k), 0.004 + (i === 1 ? 0.002 : 0)))), (i, j) => tone(i === 0 ? C.edge : C.vest, 0.95 + 0.1 * Math.sin(i * 2 + j)));
        vine(`vv${s}`, (y, t) => soft(y, s * t, 0.006), 1.4, 0.42, 1.13, 0.2, 6, 0.014, 0.085, C.scroll, C.scrollHi); }
    for (let i = 0; i < 4; i++) { const q = soft(1.335 - i * 0.055, 0, 0.0065), f = axial(q.p); for (const e of [-1, 1]) box(`cl${i}${e}`, q.p.clone().add(V3(e * 0.013, 0, 0)), V3(0.011, 0, 0), f.clone().multiplyScalar(0.003), V3(0, 0.006, 0), C.strap, q.w); box(`clm${i}`, q.p, V3(0.005, 0, 0), f.clone().multiplyScalar(0.0045), V3(0, 0.0075, 0), C.metal, q.w); }
    // the coat: close on the body, open in front, its edge stitched
    const open = y => mix(0.52, 0.74, sm(1.1, 1.45, y)), YS = LITE ? [1.06, 1.14, 1.22, 1.3, 1.38, 1.46, 1.5] : [1.06, 1.1, 1.15, 1.2, 1.25, 1.3, 1.35, 1.4, 1.45, 1.48, 1.505], NC = LITE ? 20 : 32;
    grid('coat', YS.map(y => Array.from({ length: NC + 1 }, (_, j) => { const e = Math.min(j, NC - j); return soft(y, mix(open(y), TAU - open(y), j / NC), 0.0105 + (e < 2 ? 0.003 : 0)); })), (i, j) => tone(C.coat, 0.94 + 0.1 * Math.cos(j * 1.7 + i)));
    for (const s of [-1, 1]) {
        trace(`ced${s}`, YS.map(y => soft(y, s * (open(y) + 0.02), 0.0145)), axial, 0.009, C.edge, { round: 0.002, taper: 1 }); grid(`cfd${s}`, [0.0135, 0.001].map(o => YS.map(y => soft(y, s * open(y), o))), C.coatLo);
        // the seams down the front, the lapel with its tooling
        trace(`seam${s}`, [1.46, 1.36, 1.26, 1.16, 1.08].map(y => soft(y, s * (1.12 - 0.12 * sm(1.4, 1.1, y)), 0.013)), axial, 0.0032, C.edge);
        const LY = [1.502, 1.47, 1.43, 1.385, 1.34, 1.29, 1.24], LW = [0.3, 0.46, 0.5, 0.38, 0.26, 0.13, 0.01], lap = k => LY.map((y, i) => soft(y, s * (open(y) - 0.02 + LW[i] * k), 0.0175 + 0.005 * Math.sin(PI * k)));
        grid(`lap${s}`, [0, 0.35, 0.7, 1].map(lap), (i, j) => tone(C.coat, 1.18)); trace(`lapE${s}`, lap(1), axial, 0.008, C.edge, { round: 0.002, taper: 1 }); vine(`lapV${s}`, (u, k) => { const i = clamp(u) * 5, a = Math.floor(i), f = i - a, P = lap(clamp(k)), A = P[a], Bq = P[Math.min(6, a + 1)]; return { p: A.p.clone().lerp(Bq.p, f), w: A.w }; }, 0.1, 0.5, 0.75, 0.45, 4, 0.09, 0.22, C.scroll, C.scrollHi);
        // clasps down the coat's edge
        for (let i = 0; i < 3; i++) { const y = 1.23 - i * 0.055, q = soft(y, s * (open(y) + 0.1), 0.0145), f = axial(q.p), x = V3(f.z, 0, -f.x); box(`cc${s}${i}`, q.p, x.clone().multiplyScalar(0.013), f.clone().multiplyScalar(0.0028), V3(0, 0.0055, 0), C.metal, q.w); box(`cd${s}${i}`, q.p, x.multiplyScalar(0.005), f.clone().multiplyScalar(0.0042), V3(0, 0.0095, 0), C.metal, q.w); }
    }
    // the skirts of the coat, to the shins; the vest's two pointed panels under them
    const OP = y => mix(0.5, 0.66, sm(1.05, 0.5, y)), HEM = 0.27, SY = LITE ? [1.075, 1, 0.9, 0.76, 0.6, 0.42, HEM] : [1.075, 1.03, 0.98, 0.92, 0.84, 0.74, 0.62, 0.5, 0.38, HEM], NT = LITE ? 26 : 40, sk = (y, o, dy = 0) => Array.from({ length: NT + 1 }, (_, j) => { const q = skirt(y, mix(OP(y), TAU - OP(y), j / NT), o); q.p.y += dy; return q; });
    grid('tails', SY.map(y => sk(y, 0)), (i, j) => tone(C.coat, 0.92 + 0.14 * Math.sin(mix(0.5, 5.8, j / NT) * 7 + 0.6))); grid('tailsIn', SY.filter((_, i) => LITE || i % 2 === 0 || i === SY.length - 1).map(y => sk(y, -0.006)), C.coatLo); trace('hem', sk(HEM, 0.002, 0.004), axial, 0.01, C.edge, { round: 0.002, taper: 1 });
    for (const s of [-1, 1]) { trace(`tE${s}`, SY.map(y => skirt(y, s * (OP(y) + 0.03), 0.003)), axial, 0.01, C.edge, { round: 0.002, taper: 1 }); for (let i = 0; i < 3; i++) { const y = 0.94 - i * 0.075, q = skirt(y, s * (OP(y) + 0.14), 0.005), f = axial(q.p), x = V3(f.z, 0, -f.x); box(`tc${s}${i}`, q.p, x.clone().multiplyScalar(0.015), f.clone().multiplyScalar(0.003), V3(0, 0.0055, 0), C.metal, q.w); box(`td${s}${i}`, q.p, x.multiplyScalar(0.0055), f.clone().multiplyScalar(0.0045), V3(0, 0.0105, 0), C.metal, q.w); }
        const th1 = (s > 0 ? legs.L : legs.R).thigh, PY = [1.05, 0.98, 0.9, 0.82, 0.74, 0.67], on1 = q => { const k = 0.8 * sm(1.02, 0.82, q.p.y); q.p.z -= 0.05 * sm(1.02, 0.7, q.p.y); q.w = [[hips, 1 - k], [th1, k]].filter(([, w]) => w > 1e-3); return q; }, pt = (y, t, o = 0) => { const tip = Math.max(0, 1 - Math.abs(t - 0.3) / 0.3), q = on1(skirt(y, s * t, -0.013 + o)); q.p.y -= 0.075 * tip * sm(0.8, 0.67, y); return q; };
        grid(`pan${s}`, [0.03, 0.16, 0.3, 0.44, 0.6].map(t => PY.map(y => pt(y, t))), (i, j) => tone(C.vest, 0.9 + 0.12 * (i % 2))); trace(`panE${s}`, [...PY.map(y => pt(y, 0.05, 0.002)), ...[0.16, 0.3, 0.44, 0.58].map(t => pt(0.675, t, 0.002))], axial, 0.0075, C.edge, { round: 0.0015, taper: 1 }); vine(`panV${s}`, (y, t) => pt(y, t, 0.0012), 0.9, 0.3, 0.68, 0.28, 6, 0.018, 0.075, C.scroll, C.scrollHi); }

    // the cloak down her back, torn, from under the scarf; behind the arms
    const CK = [[1.525, 0.09, 0.07, 0.092, 0], [1.485, 0.14, 0.085, 0.118, 0], [1.44, 0.176, 0.09, 0.138, 0], [1.25, 0.19, 0.1, 0.142, 0], [1.1, 0.172, 0.12, 0.13, 0.05], [1.0, 0.196, 0.15, 0.15, 0.4], [0.9, 0.216, 0.165, 0.172, 0.85], [0.76, 0.236, 0.18, 0.202, 1], [0.6, 0.262, 0.192, 0.234, 1], [0.42, 0.292, 0.206, 0.266, 1], [0.12, 0.33, 0.225, 0.305, 1]], NK = LITE ? 24 : 44;
    const cut = j => { const e = Math.min(j, NK - j) / NK; return 0.27 + (j % 2 ? -0.04 - 0.08 * rnd(j + 200) : 0.03 + 0.05 * rnd(j + 300)) + 0.1 * sm(0.14, 0, e); }, OPC = y => mix(1.62, 1.9, sm(1.5, 1.35, y)) - 0.32 * sm(1.0, 0.7, y), KY = LITE ? [0, 0.05, 0.12, 0.26, 0.38, 0.52, 0.7, 0.86, 1] : [0, 0.03, 0.065, 0.11, 0.17, 0.25, 0.33, 0.42, 0.52, 0.64, 0.76, 0.88, 1];
    const cl = (o, R) => R.map(k => Array.from({ length: NK + 1 }, (_, j) => { const y = mix(1.525, cut(j), k); return skirt(y, mix(OPC(y), TAU - OPC(y), j / NK), 0.014 + o, CK, 0.06); }));
    grid('cloak', cl(0, KY), (i, j) => tone(C.cloak, 0.95 + 0.28 * Math.sin(j / NK * 5 * TAU + 0.6))); grid('cloakIn', cl(-0.011, KY.filter((_, i) => i % 2 === 0 || i === KY.length - 1)), C.cloakIn);

    // the coat's collar, standing; the scarf wound over it in folds
    const NS = LITE ? 22 : 36; { const M = 22, O = 0.55, row = ([y, w, f, b, tip], inn = 0) => Array.from({ length: M + 1 }, (_, j) => { const th = mix(O, TAU - O, j / M), e = Math.pow(Math.abs(j / M * 2 - 1), 5); return { p: V3(Math.sin(th) * (w - inn + tip * e), y - 0.01 * e, CZ + 0.002 + Math.cos(th) * ((Math.cos(th) > 0 ? f : b) - inn + tip * 0.8 * e)), w: [[spine, 1]] }; }), R = [[1.48, 0.084, 0.08, 0.09, 0], [1.515, 0.07, 0.07, 0.086, 0.004], [1.545, 0.074, 0.075, 0.09, 0.012], [1.566, 0.08, 0.08, 0.095, 0.018]]; grid('col', R.map(r => row(r)), i => tone(C.coat, 1 + 0.06 * i)); grid('colIn', R.map(r => row(r, 0.004)), C.coatLo); trace('colE', row(R[3]), axial, 0.007, C.edge, { round: 0.002, taper: 1 }); }
    const SF = [[1.521, 0.074, 0.078, 0.09, 0.03], [1.542, 0.09, 0.1, 0.102, 0.04], [1.529, 0.104, 0.12, 0.112, 0.048], [1.506, 0.106, 0.122, 0.112, 0.05], [1.503, 0.122, 0.14, 0.12, 0.056], [1.478, 0.136, 0.154, 0.126, 0.06], [1.460, 0.136, 0.152, 0.126, 0.062], [1.456, 0.15, 0.164, 0.132, 0.066], [1.431, 0.158, 0.168, 0.136, 0.07], [1.412, 0.156, 0.162, 0.134, 0.072]];
    grid('scarf', SF.map(([y, w, f, b, dr], i) => Array.from({ length: NS }, (_, j) => { const th = j / NS * TAU, c = Math.cos(th), sn = Math.sin(th), wv = 1 + 0.035 * Math.sin(th * 3 + i * 0.9) + 0.02 * Math.sin(th * 7 + i); return { p: V3(sn * w * wv, y - dr * Math.pow(Math.max(0, c), 1.5) + 0.009 * Math.sin(th * 2 + i * 0.55 + 0.6) + (i === 9 ? 0.008 * tooth(j, 8) : 0), CZ + 0.006 + c * (c > 0 ? f : b) * wv), w: [[spine, 1]] }; })), i => tone(C.scarf, [0.5, 1.15, 1.05, 0.6, 1.15, 1.05, 0.62, 1.12, 0.95, 0.7][i]), { closed: true });

    // the strap across, the belts, what they carry
    const st = g.strap('sA', [[1.44, -0.62, 0.0215], [1.36, -0.36, 0.0215], [1.26, 0.02, 0.0215], [1.17, 0.5, 0.022], [1.1, 0.95, 0.022]], 0.034, C.strap, C.strapLo); { const [y, t, o] = st[Math.round(st.length * 0.28)]; buckle('bA', soft(y, t, o + 0.003), { w: 0.02, h: 0.023, tilt: 0.75, k: C.metal }); }
    g.strap('sB', [[1.42, 0.5, 0.016], [1.32, 0.12, 0.0155], [1.2, -0.36, 0.0155], [1.1, -0.72, 0.017]], 0.024, tone(C.strap, 0.85), C.strapLo);
    const b1 = g.belt('b1', 1.068, 0.044, { off: 0.0105, c: C.strap, lo: C.strapLo }), b2 = g.belt('b2', 0.998, 0.03, { tilt: -0.03, ph: -0.9, off: 0.012, c: C.strap, lo: C.strapLo });
    buckle('k1', b1(-0.13), { w: 0.03, h: 0.033, t: 0.0055, k: C.scrollHi }); buckle('k2', b2(-0.42), { w: 0.02, h: 0.02, t: 0.004, k: C.metal }); g.tongue('tg', b1(-0.42, 0.002), 0.17, 0.026, C.strap, C.strapLo, { lean: -0.012, tip: C.metal });
    vine('b1V', (u, e) => { const q = b1(u, 0.0008); q.p.y += e; return q; }, 0.2, 0, 1.3, 0, 8, 0.05, 0.007, C.scroll, C.scroll, axial, 0.0024); vine('b1W', (u, e) => { const q = b1(-u, 0.0008); q.p.y += e; return q; }, 0.62, 0, 1.4, 0, 6, 0.05, 0.007, C.scroll, C.scroll, axial, 0.0024);
    { const q = b1(0.5, 0.016), f = axial(q.p); g.dagger('dg', q.p.clone().add(V3(0.004, -0.025, 0)), V3(0.42 * f.z, -1, -0.42 * f.x).normalize(), f, q.w, { sheath: C.strap, lo: C.strapLo, wrap: '#4a3226', metal: C.steel }); trace('dgS', [b1(0.36, 0.006), b1(0.5, 0.034), b1(0.66, 0.006)].map(o => { o.p.y -= 0.05; return o; }), axial, 0.014, C.strapLo, { round: 0.002, taper: 1 }); }
    { const q = b1(-1.12, 0.018), f = axial(q.p); g.dagger('dh', q.p.clone().add(V3(0, -0.02, 0)), V3(-0.18, -1, -0.24).normalize(), f, q.w, { len: 0.2, sheath: C.strapLo, lo: C.strap, wrap: '#4a3226', metal: C.steel }); }
    g.pouch('pc', 0.968, 1.06, [[g.flapL, 0.35], [hips, 0.65]], { a: 0.052, b: 0.06, d: 0.024, c: '#4c3026', lo: C.strapLo, metal: C.metal });

    // ---- the arms ----
    for (const [sd, s] of [['L', 1], ['R', -1]]) { const A = g.arm(sd, s);
        A.sleeve(C.coat, { y1: -0.12, ease: 0.0065, crease: 0.0036 }); A.pad(`pd${sd}`, 2.25, 0.62, 1.25, 0.013, C.coat, C.edge, { torn: 0.07, st: C.edge }); A.pad(`pc${sd}`, 2.3, 1.0, 1.15, 0.02, C.cloak, C.cloakIn, { torn: 0.09 });
        A.bracer({ c: C.bracer, lo: C.strapLo, hi: C.bracerHi, straps: C.strap, metal: C.metal });
        // a band round the upper arm, its tooled plate
        const y = A.UY - 0.165; trace(`ab${sd}`, Array.from({ length: A.M + 1 }, (_, j) => A.U(y, j / A.M * TAU, 0.0125)), A.oU, 0.022, C.strap, { round: 0.003, taper: 1, edge: C.strapLo }); { const P = (u, v) => A.U(y + 0.036 * v * (1 - 0.6 * u * u), A.fa + u * 0.62, 0.0165 + 0.002 * (1 - u * u)); grid(`ap${sd}`, [1, 0.5, 0, -0.5, -1].map(v => [-1, -0.6, 0, 0.6, 1].map(u => P(u, v))), C.bracer); trace(`aq${sd}`, [[-0.95, 0], [-0.5, 0.92], [0, 0.95], [0.5, 0.92], [0.95, 0], [0.5, -0.92], [0, -0.95], [-0.5, -0.92], [-0.95, 0]].map(([u, v]) => P(u, v)), A.oU, 0.0045, C.bracerHi, { round: 0.0015, taper: 1 }); vine(`av${sd}`, (v, u) => P(u, v), 0.7, 0, -0.7, 0, 4, 0.2, 0.22, C.bracerHi, C.bracerHi, A.oU, 0.0028); }
        grid(`cuf${sd}`, [[-0.236, 0.001], [-0.24, 0.0055], [-0.258, 0.005], [-0.262, 0.0005]].map(([yy, o]) => Array.from({ length: A.M }, (_, j) => A.L(A.FY + yy, j / A.M * TAU, o))), C.scarf, { closed: true });
    }
    // ---- the boots: tall, turned at the top, strapped; a strap round her right thigh ----
    for (const [sd, s] of [['L', 1], ['R', -1]]) { const sn = legs[sd].shin, th = legs[sd].thigh, LEG = facesOf(v => /^legs\./.test(tagOf(v)) && bp.getX(v) * s > 0), KN = at(sn).y, M = LITE ? 14 : 20, SS = limbSurf(LEG, [KN + 0.02, KN - 0.03, KN - 0.08, KN - 0.14, KN - 0.2, KN - 0.26, KN - 0.32, KN - 0.38], [[sn, 1]], { top: 0.08 }), oB = p => { const c = SS(p.y, 0).p.lerp(SS(p.y, PI).p, 0.5); return V3(p.x - c.x, 0, p.z - c.z).normalize(); };
        grid(`bt${sd}`, [[-0.02, 0.001], [-0.022, 0.0115], [-0.05, 0.0125], [-0.075, 0.0095], [-0.08, 0.0055], [-0.14, 0.0045], [-0.22, 0.004], [-0.3, 0.0055], [-0.36, 0.0065], [-0.385, 0.001]].map(([y, o], i) => Array.from({ length: M }, (_, j) => SS(KN + y, j / M * TAU, o + (i > 4 ? 0.0018 * Math.sin(j / M * TAU * 3 + i * 1.7) : 0)))), i => tone(C.boot, i < 4 ? 1.25 : 0.95 + 0.08 * (i % 2)), { closed: true });
        for (const [i, y] of [[0, -0.12], [1, -0.3]]) { trace(`bs${sd}${i}`, Array.from({ length: M + 1 }, (_, j) => SS(KN + y, j / M * TAU, 0.0075)), oB, 0.017, C.strapLo, { round: 0.0025, taper: 1 }); buckle(`bk${sd}${i}`, SS(KN + y, s * 0.9, 0.0085), { w: 0.0115, h: 0.0125, t: 0.003, k: C.metal, f: oB(SS(KN + y, s * 0.9, 0.0085).p) }); }
        if (s < 0) { const TS = limbSurf(LEG, [0.8, 0.74, 0.68, 0.62], [[th, 1]], { top: 0.1 }), oT = p => { const c = TS(p.y, 0).p.lerp(TS(p.y, PI).p, 0.5); return V3(p.x - c.x, 0, p.z - c.z).normalize(); }; trace('ths', Array.from({ length: M + 1 }, (_, j) => TS(0.7 + 0.012 * Math.cos(j / M * TAU), j / M * TAU, 0.005)), oT, 0.024, C.strap, { round: 0.003, taper: 1, edge: C.strapLo }); }
    }

    { const hb = B.indexOf(head); dropFaces(mesh, v => { let w = 0; for (let q = 0; q < 4; q++) if (bi.getComponent(v, q) === hb) w += bw.getComponent(v, q); return w > 0.35 || bp.getY(v) > 1.54; }); }
    K.finish([...B, ...g.joints, ...chain], 'elira');
    return { ...body0, skull: SKULL, hipOut: 0.07, chains: [...(body0.chains ?? []), { bones: chain, tip: V3(0, -LEN[3], 0), thick: 0.13 }], late: g.late };
}
