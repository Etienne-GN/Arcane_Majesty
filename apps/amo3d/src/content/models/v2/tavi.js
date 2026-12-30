// Tavi (2026-12-30), after the user's picture: docs/3d/characters/tavi_reference.jpg — the hunter's son of Eldrin's campaign.
// On the male base's body: a broad kind face, old claw scars, hazel eyes, a full dark beard, dark hair pushed back to his
// shoulders with one thin braid; a worn olive leather jerkin over a laced shirt, leather on the shoulders, two crossed
// straps, belts, a long dagger, a pouch, scored bracers; a moss-green cloak over his left shoulder held by the bronze leaf.
import { buildBase } from './base.js';
import { LITE } from '../../../engine/lib.js';
import { sculptKit, dropFaces, headPt, V3, col, clamp, sm, mix, PI, TAU, rnd } from './kit.js';
import { sculptFace } from './face.js';
import { gearKit, braid, throat, tone, tooth } from './gear.js';

const C = { skin: '#c08a68', lip: '#96594c', hair: '#19120f', hairHi: '#423029', beard: '#1d1512', jerkin: '#574e35', jerkLo: '#352f20', stitch: '#8a7446', shirt: '#6b6146', shirtLo: '#463f2d', pad: '#5b3027', padLo: '#3a1e19', cloak: '#5e5740', cloakIn: '#353124',
    strap: '#6a3a24', strapLo: '#40221a', brass: '#a48a4e', bronze: '#a98a4c', bronzeHi: '#d9bd7c', steel: '#9a978f', trousers: '#3a2a22', boot: '#3f2a20', bracer: '#6b3a24', bracerHi: '#93603e', glove: '#3d271f' };

const HEAD = [
    [0.125, 0.0038, 0, -0.022, 0, 2, 0], [0.12, 0.031, 0.037, -0.063, 0, 2, 0], [0.107, 0.0545, 0.0665, -0.092, 0, 2.1, 0], [0.084, 0.072, 0.0905, -0.11, 0, 2.2, 0], [0.055, 0.0802, 0.1025, -0.118, 0, 2.35, 0], [0.025, 0.0826, 0.1075, -0.119, 0, 2.4, 0],
    [0, 0.0828, 0.1055, -0.115, 0, 2.4, 0], [-0.03, 0.0822, 0.1035, -0.106, 0, 2.32, 0], [-0.058, 0.0792, 0.1012, -0.094, 0, 2.28, 0], [-0.078, 0.0763, 0.1, -0.083, 0.002, 2.25, 0], [-0.097, 0.0733, 0.0985, -0.0745, 0.008, 2.2, 0], [-0.113, 0.0703, 0.096, -0.0695, 0.016, 2.15, 0], [-0.1245, 0.0672, 0.091, -0.0675, 0.024, 2.1, 0],
    [-0.1325, 0.0638, 0.083, -0.067, 0.03, 2.05, 0], [-0.1375, 0.061, 0.069, -0.067, 0.034, 2, 0.003], [-0.142, 0.06, 0.053, -0.0675, 0.037, 2, 0.01], [-0.1475, 0.0595, 0.043, -0.068, 0.034, 2, 0.016], [-0.156, 0.0595, 0.039, -0.0685, 0.027, 2, 0.012], [-0.175, 0.06, 0.038, -0.07, 0.012, 2, 0.002], [-0.21, 0.059, 0.038, -0.067, 0, 2, 0],
];
const G = (x, y, cx, cy, sx, sy, a) => a * Math.exp(-(((Math.abs(x) - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
function relief(x, y) {
    let d = G(x, y, 0.04, 0.0195, 0.028, 0.0095, 0.0068) + G(x, y, 0, 0.0175, 0.016, 0.012, 0.0045);   // a strong brow
    d += G(x, y, 0.0392, -0.0025, 0.02, 0.013, -0.0105) + G(x, y, 0.02, 0, 0.008, 0.013, -0.006);   // the sockets
    d += G(x, y, 0.059, -0.031, 0.021, 0.014, 0.006) + G(x, y, 0.056, -0.066, 0.018, 0.02, -0.0032) - G(x, y, 0.0375, -0.055, 0.006, 0.014, 0.0014);   // the cheekbones; the smile's fold
    const t = clamp((0.015 - y) / 0.061), tip = y < -0.0455 ? Math.exp(-(((y + 0.0455) / 0.0088) ** 2)) : 1;   // the nose: broad, a little bent by an old blow
    d += (0.008 + 0.0195 * Math.pow(t, 1.05) + 0.0018 * Math.exp(-(((y + 0.012) / 0.009) ** 2))) * tip * Math.exp(-(((x - 0.0014 * sm(0, 0.5, t)) / (0.0093 + 0.0047 * t)) ** 2)) * sm(0.034, 0.012, y) + G(x, y, 0.0162, -0.047, 0.0066, 0.007, 0.0098);
    d += G(x, y, 0, -0.077, 0.034, 0.02, 0.0045) + G(x, y, 0.006, -0.0735, 0.016, 0.0046, 0.003) + G(x, y, 0, -0.0875, 0.02, 0.0062, 0.0044) + G(x, y, 0, -0.08, 0.026, 0.0018, -0.0033);   // the mouth
    return d + G(x, y, 0, -0.117, 0.029, 0.013, 0.007);
}
const ROWS = [0.125, 0.12, 0.107, 0.084, 0.062, 0.042, 0.03, 0.022, 0.014, 0.0065, 0, -0.0065, -0.013, -0.021, -0.03, -0.037, -0.043, -0.048, -0.053, -0.0585, -0.064, -0.0695, -0.0735, -0.077, -0.08, -0.0838, -0.0875, -0.0925, -0.098, -0.107, -0.115, -0.1245, -0.1325, -0.1375, -0.142, -0.1475, -0.156, -0.175, -0.21];
const topOf = f => mix(-0.099, -0.03, sm(0.36, 0.93, f));   // where his beard begins, from under the lip to before the ear
function skinTone(x, y, z) {
    const c = col(C.skin), ax = Math.abs(x), front = sm(0, 0.05, z), g = (cx, cy, sx, sy) => Math.exp(-(((ax - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
    c.lerp(col('#a8644a'), 0.34 * g(0.048, -0.034, 0.023, 0.018) + 0.3 * g(0, -0.04, 0.014, 0.013) + 0.12 * g(0, 0.06, 0.05, 0.03)); c.lerp(col('#6f4434'), 0.4 * g(0.038, 0.003, 0.022, 0.011) * front);
    const line = mix(-0.088, -0.026, sm(0.036, 0.08, ax)), jaw = sm(line + 0.012, line - 0.014, y) * sm(-0.185, -0.15, y) * sm(-0.055, -0.01, z), tache = sm(0.04, 0.026, ax) * sm(-0.054, -0.062, y) * sm(-0.094, -0.082, y) * front;
    c.lerp(col(C.beard), 0.72 * Math.max(jaw, tache)); if (ax < 0.017 && y < -0.05 && y > -0.053 && z > 0.09) c.multiplyScalar(0.62);
    return c.lerp(col(C.hair), 0.55 * sm(-0.092, -0.052, y) * sm(-0.012, -0.045, z));
}
const SKULL = { top: 0.3, w: 0.24, z: -0.004 };

export function buildTavi(ctx) {
    const { root, look, hips, spine, head, arms, legs } = ctx, eyes = look?.face?.eyes ?? '#7a7a45';
    for (const k of ['L', 'R']) for (const g of [arms[k].upper, arms[k].fore]) g.userData.kitLimb = true;
    const body0 = buildBase({ ...ctx, look: { ...look, facialHair: { style: 'none' }, hair: { ...look.hair, style: 'bald' } } }, {
        sex: 'male', skin: C.skin, cloth: C.trousers, hair: C.hair, bald: true,
        outfit: {
            torso: (y, th) => (y > 1.505 ? C.shirt : y > 1.42 && Math.abs(th) < 0.16 ? C.skin : y > 1.05 ? C.jerkin : C.trousers),
            arm: (part, y) => (part === 'upper' || y > -0.15 ? C.shirt : y > -0.335 ? C.glove : C.skin),
            leg: (part, y) => (part === 'thigh' || y > -0.1 ? C.trousers : C.boot), foot: C.boot,
        },
    });
    const { mesh } = body0; for (const m of [].concat(mesh.material)) m.emissive?.set(0);
    for (const o of [...root.children]) if (o.isSkinnedMesh && o !== mesh && o.skeleton.bones.length === 1) { root.remove(o); o.geometry.dispose(); }
    const K = sculptKit({ root, mesh, spine }), { at, grid, box, trace, soft, axial, limbSurf, facesOf, tagOf, bp, bi, bw, B, CZ } = K;
    const H0 = at(head), EY = H0.y + 0.1705, HZ = H0.z + 0.004, hw = [[head, 1]];

    // ---- the face ----
    const face = sculptFace(K, { head, spine, EY, HZ, HEAD, ROWS, relief, skinTone, C, det: {} }), { F, lock, cr, scalp: S } = face;
    for (const s of [-1, 1]) {
        face.eye(s, { ex: 0.0392, ey: -0.002, rw: 0.0176, up: 0.0052, lo: 0.0052, tilt: -0.0004, iris: 0.0076, pupil: 0.0031, eyes, rim: '#3b3a1e', lash: '#1a100c', shade: '#7f5240', under: '#9c6a52', flick: 0 });
        face.brow(s, [[0.0122, 0.0118, 0.0036], [0.0175, 0.0106, 0.0086], [0.027, 0.0118, 0.0102], [0.038, 0.014, 0.0098], [0.0495, 0.0156, 0.0078], [0.0595, 0.014, 0.005], [0.068, 0.0095, 0.0014]], C.hair);
        for (const [i, dy] of [0.0018, -0.0025, -0.0068].entries()) trace(`crow${s}${i}`, [0.0615, 0.0665, 0.0715].map((x, k) => F(s * x, -0.0035 + dy * (1 + k * 0.7), 0.0002)), p => V3(p.x, 0, p.z - HZ).normalize(), 0.0011, tone(C.skin, 0.66));   // laughter's lines
        const O = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, k = Math.sin(a) < 0 ? 0.8 : 1.05; return [Math.cos(a) * 0.019 * k - Math.sin(a) * 0.006, Math.sin(a) * 0.033]; }), er = (k, out) => O.map(([z, y]) => ({ p: V3(s * (0.0822 + out + (z < 0 ? 0.0085 * -z / 0.02 : 0)), EY - 0.013 + y * k, HZ - 0.013 + z * k), w: hw }));
        grid(`ear${s}`, [er(0.98, -0.006), er(1, 0.005), er(0.84, 0.0075), er(0.62, 0.003), er(0.05, 0.0015)], i => tone(C.skin, [0.8, 0.95, 1.02, 0.78, 0.66][i]), { closed: true });
    }
    face.lips({ W: 0.0265, y0: -0.0802, hi: 0.0058, lo: 0.0092, drop: -0.0006, colour: C.lip });
    // the claw's scars: three through the right brow and cheek, one on the left
    const outF = p => V3(p.x, 0, p.z - HZ + 0.02).normalize();
    for (const [i, P] of [[[-0.05, 0.047], [-0.047, 0.032], [-0.0465, 0.021]], [[-0.055, -0.0165], [-0.053, -0.03], [-0.0555, -0.044]], [[-0.0635, -0.0135], [-0.0615, -0.026], [-0.063, -0.038]], [[0.048, -0.02], [0.053, -0.029], [0.056, -0.0405]], [[0.0555, -0.0175], [0.0605, -0.0255], [0.063, -0.034]], [[0.031, 0.036], [0.0335, 0.028], [0.0345, 0.021]]].entries()) trace(`scar${i}`, P.map(([x, y]) => F(x, y, 0.0004)), outF, 0.0026, i % 2 ? '#8f4436' : '#9c5040', { round: 0.0006, taper: 0.4 });

    // ---- the beard: a shell on the jaw, tufts from it; the moustache ----
    { const N = LITE ? 11 : 19, U = Array.from({ length: N }, (_, i) => i / (N - 1) * 1.9 - 0.95), P = (y, u, k) => { const f = Math.abs(u), q = headPt(HEAD, y, f, 1, Math.sign(u) || 1), n = V3(q.x, y < -0.12 ? -0.035 : 0, q.z + 0.01).normalize(); return { p: V3(q.x, EY + q.y, HZ + q.z + relief(q.x, y) * q.face).addScaledVector(n, k), w: hw }; }, bot = -0.139;
        grid('beard', [[0, 0.0004], [0.1, 0.006], [0.35, 0.0125], [0.65, 0.0165], [0.88, 0.0175], [1, 0.0125], [1.06, 0.001]].map(([v, k]) => U.map((u, j) => P(mix(topOf(Math.abs(u)), bot, v), u, k * (1 - 0.97 * sm(0.5, 0.93, Math.abs(u))) + 0.0012 * Math.sin(j * 2.3 + v * 5) + (v > 0 && v < 1.01 ? 0.0022 : 0)))), (i, j) => tone(C.beard, 0.85 + 0.3 * rnd(i * 3 + j)));
        const M = LITE ? 16 : 44; for (let i = 0; i < M; i++) { const q = rnd(i + 11), u = mix(-0.86, 0.86, (i + 0.5) / M), f = Math.abs(u), v0 = mix(0.12, 0.62, rnd(i + 51)), a = P(mix(topOf(f), bot, v0), u, 0.0145 * (1 - 0.8 * f)), b = P(mix(topOf(f), bot, 0.96), u, 0.0225 * (1 - 0.8 * f)), L = 0.034 * (1 - f * f) * (0.75 + 0.5 * q);
            lock(cr([a.p, b.p, V3(b.p.x * 0.86, b.p.y - L * 0.6 - 0.004, b.p.z - 0.002), V3(b.p.x * 0.7, b.p.y - L - 0.006, b.p.z - 0.012)]), 0.0095 + 0.003 * q, 0.0045, 0.15 + 0.4 * q, undefined, LITE ? 3 : 6, V3(0, EY - 0.08, HZ), 0.1); }
        for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y0 = -0.0605 - i * 0.0022, x0 = 0.002 + i * 0.0045; lock(cr([F(s * x0, y0, 0.0025).p, F(s * (x0 + 0.011), y0 - 0.0035, 0.0055).p, F(s * (0.026 + i * 0.0022), -0.0735 - i * 0.001, 0.0062).p, F(s * (0.034 + i * 0.0012), -0.091 - i * 0.002, 0.0075).p]), 0.0058, 0.0034, 0.2 + 0.1 * i, undefined, LITE ? 4 : 7, V3(0, EY - 0.07, HZ), 0.12); } }

    // ---- the hair: pushed back with the fingers, down to the shoulders, a braid on his right ----
    const hairline = az => { const a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az))); return a < 0.7 ? 0.53 + 0.05 * Math.sin(a * 4) : a < 1.32 ? mix(0.56, -0.05, sm(0.7, 1.32, a)) : a < 1.95 ? mix(-0.05, 0.12, sm(1.32, 1.58, a)) - 0.56 * sm(1.65, 1.95, a) : -0.44 - 0.32 * sm(1.95, 2.6, a); };
    face.cap(hairline); const fall = (u, p) => { const k = sm(EY - 0.1, EY - 0.23, p.y); return [[head, 1 - k], [spine, k]].filter(([, w]) => w > 1e-3); }, PART = 0.18;
    for (let i = 0; i < (LITE ? 12 : 24); i++) { const N = LITE ? 12 : 24, q = rnd(i + 5), a = mix(-1.25, 1.25, (i + 0.5) / N), s = a > PART ? 1 : -1, h = hairline(a) - 0.02 * q, a1 = s * mix(0.5, 2.1, Math.abs(a) / 1.25) + 0.15 * (q - 0.5); lock(cr([S(a, h, 0.001), S(a + s * 0.12, h + 0.15, 0.0085 + 0.003 * q), S(mix(a, a1, 0.5), Math.min(1.25, h + mix(0.42, 0.24, Math.abs(a) / 1.25)), 0.0125), S(a1, mix(0.85, 0.32, Math.abs(a) / 1.25), 0.0125), S(s * mix(2.5, 2.35, Math.abs(a) / 1.25), 0.05, 0.012)]), 0.0125 + 0.004 * q, 0.004, q); }
    for (let i = 0; i < (LITE ? 14 : 26); i++) { const N = LITE ? 14 : 26, q = rnd(i + 31), r = rnd(i + 77), x = mix(-1, 1, (i + 0.5) / N), a = PI - x * 1.42, L = mix(0.215, 0.29, q), w = k => (0.011 + 0.008 * r) * Math.sin(q * 6 + k * 9), side = Math.abs(x) ** 3;
        lock(cr([S(a, 1.2 - 0.3 * r, 0.006), S(a, 0.7, 0.0155), S(a, 0.18, 0.019 + 0.005 * r), V3(x * 0.094 + w(0.3), EY - 0.085, HZ - 0.108 + 0.062 * side), V3(x * 0.112 + w(0.6), EY - 0.03 - L * 0.62, HZ - 0.115 + 0.075 * side), V3(x * 0.124 + w(1), EY - 0.03 - L, HZ - 0.104 + 0.092 * side)]), 0.021 + 0.006 * r, 0.0065, q, fall, LITE ? 6 : 11); }
    for (const s of [-1, 1]) for (let i = 0; i < (LITE ? 2 : 4); i++) { const q = rnd(i * 7 + s + 60); lock(cr([S(s * (1.0 + 0.12 * i), 0.5, 0.008), S(s * (1.36 + 0.08 * i), 0.3, 0.0145), V3(s * 0.0955, EY - 0.03, HZ + 0.004 - 0.012 * i), V3(s * (0.105 + 0.006 * q), EY - 0.1, HZ + 0.006 - 0.012 * i), V3(s * (0.108 + 0.01 * i), EY - 0.17, HZ + 0.02 - 0.014 * i), V3(s * (0.118 + 0.008 * i), EY - 0.225 - 0.03 * q, HZ + 0.034 - 0.02 * i)]), 0.0095 + 0.004 * q, 0.0045, q, fall, LITE ? 6 : 12); }
    braid(K, face, 'br', cr([S(-1.02, 0.36, 0.013), V3(-0.0955, EY - 0.05, HZ + 0.03), V3(-0.1, EY - 0.13, HZ + 0.044), V3(-0.106, EY - 0.205, HZ + 0.082), V3(-0.104, EY - 0.27, HZ + 0.108)]), 0.0088, LITE ? 8 : 13, fall, { ring: C.steel });

    // ---- the open shirt, its collar and lace; the jerkin ----
    const VN = y => (y < 1.37 ? 0.014 : 0.014 + (y - 1.37) * 2.2) + 0.42 * sm(1.44, 1.51, y);
    throat(K, { HEAD, EY, HZ, VN, skinTone, skin: C.skin, head });
    const SKJ = [[1.1, 0.158, 0.118, 0.12, 0], [1.02, 0.188, 0.144, 0.14, 0.2], [0.94, 0.212, 0.168, 0.164, 0.6], [0.84, 0.23, 0.184, 0.184, 0.85], [0.74, 0.242, 0.192, 0.2, 1]], g = gearKit(K, { root, hips, spine, arms, legs, SK: SKJ }), { skirt, buckle } = g;
    const VY = LITE ? [1.2, 1.3, 1.37, 1.42, 1.47, 1.505] : [1.2, 1.28, 1.33, 1.37, 1.4, 1.43, 1.46, 1.485, 1.505];
    for (const s of [-1, 1]) { grid(`shirt${s}`, [0, 0.4, 1].map((k, i) => VY.map(y => soft(y, s * mix(VN(y), Math.max(0.8, VN(y) + 0.2), k), 0.0075 + 0.0065 * sm(1.415, 1.45, y) + (i === 1 ? 0.0025 : 0)))), (i, j) => tone(C.shirt, 0.9 + 0.12 * Math.sin(i * 2 + j * 1.3))); trace(`shE${s}`, VY.map(y => soft(y, s * (VN(y) + 0.012), 0.0085 + 0.0065 * sm(1.415, 1.45, y))), axial, 0.008, C.shirtLo, { round: 0.0015, taper: 1 }); }
    for (let i = 0; i < 3; i++) { const y = 1.395 + i * 0.026; for (const e of [-1, 1]) trace(`lace${i}${e}`, [soft(y - 0.011, -e * (VN(y) + 0.03), 0.009), soft(y, 0, 0.012), soft(y + 0.013, e * (VN(y + 0.02) + 0.03), 0.009)], axial, 0.0036, C.strapLo, { round: 0.0012, taper: 1 }); }
    { const M = 20, O = 0.52, row = ([y, w, f, b, tip], inn = 0) => Array.from({ length: M + 1 }, (_, j) => { const th = mix(O, TAU - O, j / M), e = Math.pow(Math.abs(j / M * 2 - 1), 5); return { p: V3(Math.sin(th) * (w - inn + tip * e), y - 0.014 * e, CZ - 0.004 + Math.cos(th) * ((Math.cos(th) > 0 ? f : b) - inn + tip * 0.8 * e)), w: [[spine, 1]] }; }), R = [[1.485, 0.092, 0.086, 0.09, 0], [1.53, 0.077, 0.074, 0.085, 0.003], [1.566, 0.083, 0.08, 0.093, 0.014], [1.592, 0.092, 0.086, 0.103, 0.026]]; grid('col', R.map(r => row(r)), i => tone(C.shirt, 0.92 + 0.06 * i)); grid('colIn', R.map(r => row(r, 0.004)), C.shirtLo); trace('colE', row(R[3]), axial, 0.007, C.shirtLo, { round: 0.002, taper: 1 }); }
    { const nk = Array.from({ length: LITE ? 13 : 25 }, (_, j) => { const t = j / (LITE ? 12 : 24) * 2 - 1; return soft(1.44 + 0.062 * Math.abs(t) ** 1.7, t * 0.62, 0.0085); }); trace('cord', nk, axial, 0.0045, '#2a1c16', { round: 0.002, taper: 1 }); const q = soft(1.425, 0, 0.011); box('pen', q.p, V3(0.0085, -0.0085, 0), axial(q.p).multiplyScalar(0.003), V3(0.0085, 0.0085, 0), C.steel, q.w); box('penS', soft(1.427, 0, 0.014).p, V3(0.0035, 0, 0), V3(0, 0, 0.002), V3(0, 0.0045, 0), '#5f8fa3', q.w); }
    const open = y => 0.018 + 0.5 * sm(1.33, 1.5, y), YS = LITE ? [1.06, 1.14, 1.22, 1.3, 1.38, 1.46, 1.505] : [1.06, 1.1, 1.15, 1.2, 1.25, 1.3, 1.34, 1.38, 1.42, 1.46, 1.49, 1.515], NC = LITE ? 22 : 36;
    grid('jerkin', YS.map(y => Array.from({ length: NC + 1 }, (_, j) => { const e = Math.min(j, NC - j); return soft(y, mix(open(y), TAU - open(y), j / NC), 0.0115 + (e < 2 ? 0.002 : 0)); })), (i, j) => tone(C.jerkin, 0.93 + 0.13 * Math.sin(j * 1.7 + i * 1.1)));
    for (const s of [-1, 1]) { trace(`jE${s}`, YS.map(y => soft(y, s * (open(y) + 0.022), 0.0145)), axial, 0.01, C.jerkLo, { round: 0.002, taper: 1 });
        for (const [i, a, b] of [[0, 0.62, 0.5], [1, 1.22, 1.12]]) { trace(`jS${s}${i}`, [1.48, 1.38, 1.28, 1.18, 1.08].map(y => soft(y, s * mix(b, a, sm(1.1, 1.42, y)), 0.013)), axial, 0.0075, C.jerkLo, { round: 0.0018, taper: 1 }); trace(`jT${s}${i}`, [1.48, 1.38, 1.28, 1.18, 1.08].map(y => soft(y, s * (mix(b, a, sm(1.1, 1.42, y)) + 0.045), 0.013)), axial, 0.0024, C.stitch); } }
    for (let i = 0; i < 3; i++) { const q = soft(1.29 - i * 0.062, 0, 0.0165), f = axial(q.p); box(`cl${i}`, q.p, V3(0.028, 0, 0), f.clone().multiplyScalar(0.0032), V3(0, 0.0082, 0), C.strap, q.w); buckle(`cb${i}`, q, { w: 0.0085, h: 0.0095, t: 0.0024, k: C.brass, lift: 0.0035, f: f.clone() }); for (const e of [-1, 1]) box(`cn${i}${e}`, q.p.clone().add(V3(e * 0.029, 0, -0.002)), V3(0.005, 0.005, 0), f.clone().multiplyScalar(0.0036), V3(-0.005, 0.005, 0), C.strapLo, q.w); }
    // its skirts, split in front and at the sides; the shirt's hem showing under them
    const PANEL = (nm, a0, a1, y1, o, c, lo, dip = 0) => { const N = LITE ? 6 : 12, R = LITE ? [1.07, 0.97, 0.88, y1] : [1.07, 1.02, 0.96, 0.9, 0.84, y1], P = (y, t, oo = 0) => { const q = skirt(y, mix(a0, a1, t), o + oo); q.p.y -= dip * (1 - t) * sm(0.95, y1, y); return q; }; grid(nm, R.map(y => Array.from({ length: N + 1 }, (_, j) => P(y, j / N))), (i, j) => tone(c, 0.92 + 0.13 * Math.sin(j * 1.4 + i))); trace(`${nm}E`, [...R.map(y => P(y, 0.02, 0.0015)), ...[0.25, 0.5, 0.75].map(t => P(y1, t, 0.0015)), ...[...R].reverse().map(y => P(y, 0.98, 0.0015))], axial, 0.0085, lo, { round: 0.002, taper: 1 }); };
    PANEL('skL', 0.07, 1.36, 0.765, 0.004, C.jerkin, C.jerkLo, 0.03); PANEL('skR', -0.07, -1.36, 0.765, 0.004, C.jerkin, C.jerkLo, 0.03); PANEL('skB1', 1.44, PI - 0.04, 0.75, 0.004, C.jerkin, C.jerkLo); PANEL('skB2', TAU - 1.44, PI + 0.04, 0.75, 0.004, C.jerkin, C.jerkLo);
    { const N = LITE ? 20 : 36; grid('hemS', [1.03, 0.93, 0.83, 0.735].map((y, i) => Array.from({ length: N }, (_, j) => { const q = skirt(y, j / N * TAU, -0.01); if (i === 3) q.p.y += 0.008 * tooth(j, 4); return q; })), (i, j) => tone(C.shirt, 0.75 + 0.1 * (j % 2)), { closed: true }); }

    // ---- the cloak: from the leaf over his left shoulder, down his back, torn ----
    const CK = [[1.56, 0.092, 0.08, 0.1, 0], [1.525, 0.15, 0.092, 0.128, 0], [1.47, 0.2, 0.098, 0.15, 0], [1.3, 0.212, 0.1, 0.158, 0], [1.1, 0.196, 0.13, 0.15, 0.05], [1.0, 0.216, 0.16, 0.168, 0.4], [0.9, 0.236, 0.176, 0.19, 0.85], [0.76, 0.256, 0.19, 0.22, 1], [0.6, 0.28, 0.2, 0.25, 1], [0.42, 0.306, 0.214, 0.28, 1], [0.12, 0.34, 0.23, 0.316, 1]], NK = LITE ? 22 : 40;
    const cut = j => 0.3 + (j % 2 ? -0.03 - 0.05 * rnd(j + 20) : 0.025 + 0.04 * rnd(j + 30)) + 0.16 * sm(0.7, 1, j / NK), A0 = y => mix(1.5, 1.86, sm(1.5, 1.36, y)) - 0.42 * sm(1.0, 0.7, y), A1 = y => TAU - mix(1.35, 2.2, sm(1.54, 1.3, y)) - 0.1 * sm(1, 0.6, y), KY = LITE ? [0, 0.05, 0.12, 0.26, 0.38, 0.52, 0.7, 0.86, 1] : [0, 0.03, 0.065, 0.11, 0.17, 0.25, 0.33, 0.42, 0.52, 0.64, 0.76, 0.88, 1];
    const cl = (o, R) => R.map(k => Array.from({ length: NK + 1 }, (_, j) => { const y = mix(1.56, cut(j), k); return skirt(y, mix(A0(y), A1(y), j / NK), 0.015 + 0.02 * sm(1.5, 1.3, y) + o, CK, 0.06); }));
    grid('cloak', cl(0, KY), (i, j) => tone(C.cloak, 0.92 + 0.2 * Math.sin(j / NK * 5 * TAU + 0.6))); grid('cloakIn', cl(-0.011, KY.filter((_, i) => i % 2 === 0 || i === KY.length - 1)), C.cloakIn);
    // the folds gathered at the leaf and going over the shoulder and round the neck
    for (let i = 0; i < (LITE ? 3 : 5); i++) { const k = i / (LITE ? 2 : 4), P = [[1.425 + 0.012 * k, 0.6 + 0.04 * k, 0.026], [1.46 + 0.012 * k, 0.82 + 0.05 * k, 0.034], [1.505 + 0.022 * k, 1.16 - 0.08 * k, 0.034 - 0.006 * k], [1.525 + 0.03 * k, 1.75, 0.032 - 0.008 * k], [1.525 + 0.03 * k, 2.5, 0.03 - 0.006 * k], [1.515 + 0.028 * k, 3.3, 0.028 - 0.006 * k], [1.5 + 0.03 * k, 4.2, 0.02]], Q = K.path(P, LITE ? 10 : 20).map(([y, t, o]) => { const w = curveR(CK, y), sn = Math.sin(t), c = Math.cos(t), r = 1 / Math.hypot(sn / w[0], c / (c > 0 ? w[1] : w[2])), q = soft(y, t, o); const m = Math.min(Math.hypot(q.p.x, q.p.z - CZ), r + o + 0.012); return { p: V3(sn * m, y, CZ + c * m), w: [[spine, 1]] }; }); trace(`fold${i}`, Q, p => V3(p.x * 0.6, 0.09, p.z - CZ).normalize(), 0.04, tone(C.cloak, 0.82 + 0.14 * (i % 3)), { round: 0.013, taper: 0.7, edge: C.cloakIn }); }

    // ---- straps, the bronze leaf, belts and what they carry ----
    const s1 = g.strap('sA', [[1.49, -0.6, 0.02], [1.4, -0.32, 0.0205], [1.29, 0.04, 0.0205], [1.18, 0.5, 0.0205], [1.1, 0.9, 0.021]], 0.042, C.strap, C.strapLo), s2 = g.strap('sB', [[1.48, 0.62, 0.016], [1.38, 0.24, 0.0155], [1.26, -0.2, 0.0155], [1.12, -0.7, 0.016]], 0.036, tone(C.strap, 0.86), C.strapLo);
    { const [y, t, o] = s1[Math.round(s1.length * 0.27)]; buckle('bA', soft(y, t, o + 0.003), { w: 0.025, h: 0.026, t: 0.0045, tilt: 0.8, k: C.brass }); const [y2, t2, o2] = s2[Math.round(s2.length * 0.3)]; buckle('bB', soft(y2, t2, o2 + 0.003), { w: 0.023, h: 0.024, t: 0.0045, tilt: -0.8, k: C.brass }); }
    { const c = soft(1.452, 0.6, 0.05), f = axial(c.p).add(V3(0, 0.25, 0)).normalize(), u = V3(0.62, 0.78, 0).addScaledVector(f, -V3(0.62, 0.78, 0).dot(f)).normalize(), x = u.clone().cross(f).normalize(), W = [[-1, 0.02], [-0.8, 0.5], [-0.45, 0.88], [-0.1, 1], [0.3, 0.86], [0.65, 0.5], [0.88, 0.18], [1.05, 0.01]], P = (l, w, z) => ({ p: c.p.clone().addScaledVector(u, l * 0.044).addScaledVector(x, w * 0.0195).addScaledVector(f, z), w: [[spine, 1]] });
        grid('leaf', W.map(([l, w]) => [-1, -0.55, -0.12, 0, 0.12, 0.55, 1].map(e => P(l, e * w, e === 0 ? 0.0062 : Math.abs(e) < 0.2 ? 0.003 : Math.abs(e) < 0.6 ? 0.0055 : 0.0012))), (i, j) => (j === 3 ? col(C.bronzeHi) : tone(C.bronze, j === 0 || j === 6 ? 0.7 : j === 2 || j === 4 ? 0.75 : 1.05))); grid('leafB', W.map(([l, w]) => [1, 0, -1].map(e => P(l, e * w, -0.003))), tone(C.bronze, 0.4)); trace('stem', [P(-1, 0, 0.003), P(-1.25, 0.12, 0.004), P(-1.5, 0.4, 0.003)], () => f, 0.005, C.bronze, { round: 0.002 });
        if (!LITE) for (const e of [-1, 1]) for (const l of [-0.6, -0.3, 0, 0.3, 0.55]) trace(`vn${e}${l}`, [P(l, 0, 0.0066), P(l + 0.17, e * 0.36, 0.0066), P(l + 0.28, e * 0.62 * (1 - Math.abs(l) * 0.4), 0.0045)], () => f, 0.0024, C.bronzeHi); }
    const b1 = g.belt('b1', 1.075, 0.046, { off: 0.0105, c: C.strap, lo: C.strapLo, m: LITE ? 24 : 40 }), b2 = g.belt('b2', 1.012, 0.034, { tilt: -0.022, ph: 0.9, off: 0.0125, c: C.strap, lo: C.strapLo });
    buckle('k1', b1(-0.14), { w: 0.031, h: 0.034, t: 0.0055, k: C.brass }); g.tongue('tg', b1(0.24, 0.004), 0.2, 0.034, C.strap, C.strapLo, { lean: 0.004, tip: null }); trace('knot', [b1(0.3, 0.007), b1(0.24, 0.011), b2(0.16, 0.009), b2(0.1, 0.006)], axial, 0.03, C.strapLo, { round: 0.004, taper: 1 });
    { const q = b1(0.72, 0.022), f = axial(q.p); g.dagger('dg', q.p.clone().add(V3(0.006, -0.035, 0.004)), V3(0.5 * f.z, -1, -0.5 * f.x).normalize(), f, q.w, { len: 0.27, grip: 0.105, r: 0.0165, sheath: C.strap, lo: C.strapLo, wrap: '#5a3424', metal: C.steel }); trace('dgS', [b1(0.5, 0.006), b1(0.74, 0.042), b1(0.98, 0.006)].map(o => { o.p.y -= 0.06; return o; }), axial, 0.018, C.strapLo, { round: 0.002, taper: 1 }); }
    g.pouch('pc', 0.985, -1.12, [[g.flapR, 0.35], [hips, 0.65]], { a: 0.038, b: 0.05, d: 0.021, c: '#5b3022', lo: C.strapLo, metal: C.brass });

    // ---- the arms: loose sleeves, leather on the shoulders, scored bracers, fingerless gloves ----
    for (const [sd, s] of [['L', 1], ['R', -1]]) { const A = g.arm(sd, s);
        A.sleeve(C.shirt, { y1: -0.1, ease: 0.0115, crease: 0.0062 });
        A.pad(`pd${sd}`, 2.2, 0.72, 1.12, 0.016, C.pad, C.padLo, { st: C.stitch }); if (!LITE || s < 0) { const row = A.pad(`pf${sd}`, 2.0, 1.0, 1.02, 0.0205, tone(C.pad, 0.9), C.padLo); for (const j of [2, 5, 8, 11]) if (row(0.9, 0)[j]) { const q = row(0.9, 0.003)[j]; box(`rv${sd}${j}`, q.p, V3(0.0036, 0, 0), A.oS(q.p).multiplyScalar(0.003), V3(0, 0, 0.0036), C.brass, q.w); } }
        if (s > 0) A.pad('mant', 2.45, 0.5, 1.35, 0.024, C.cloak, C.cloakIn, { torn: 0.07 });
        A.bracer({ c: C.bracer, lo: C.strapLo, hi: C.bracerHi, y0: -0.06, y1: -0.235, straps: C.strapLo, flare: 0.017, scroll: false, metal: C.brass });
        grid(`glv${sd}`, [[-0.228, 0.001], [-0.232, 0.006], [-0.262, 0.0045], [-0.268, 0.0005]].map(([y, o]) => Array.from({ length: A.M }, (_, j) => A.L(A.FY + y, j / A.M * TAU, o))), C.glove, { closed: true });
    }
    // ---- the boots, turned at the top, strapped; the strap round his right thigh ----
    for (const [sd, s] of [['L', 1], ['R', -1]]) { const sn = legs[sd].shin, th = legs[sd].thigh, LEG = facesOf(v => /^legs\./.test(tagOf(v)) && bp.getX(v) * s > 0), KN = at(sn).y, M = LITE ? 14 : 20, SS = limbSurf(LEG, [KN + 0.02, KN - 0.04, KN - 0.1, KN - 0.16, KN - 0.22, KN - 0.28, KN - 0.34, KN - 0.39], [[sn, 1]], { top: 0.09 }), out = Q => p => { const c = Q(p.y, 0).p.lerp(Q(p.y, PI).p, 0.5); return V3(p.x - c.x, 0, p.z - c.z).normalize(); }, oB = out(SS);
        grid(`bt${sd}`, [[-0.065, 0.001], [-0.068, 0.0135], [-0.1, 0.015], [-0.128, 0.0105], [-0.134, 0.0055], [-0.2, 0.005], [-0.28, 0.0055], [-0.34, 0.0065], [-0.385, 0.007], [-0.4, 0.001]].map(([y, o], i) => Array.from({ length: M }, (_, j) => SS(KN + y, j / M * TAU, o + (i > 4 ? 0.002 * Math.sin(j / M * TAU * 3 + i * 1.7) : 0)))), i => tone(C.boot, i < 4 ? 1.3 : 0.95 + 0.08 * (i % 2)), { closed: true });
        for (const [i, y] of [[0, -0.17], [1, -0.32]]) { trace(`bs${sd}${i}`, Array.from({ length: M + 1 }, (_, j) => SS(KN + y, j / M * TAU, 0.008)), oB, 0.02, C.strapLo, { round: 0.0025, taper: 1 }); const q = SS(KN + y, s * 0.9, 0.009); buckle(`bk${sd}${i}`, q, { w: 0.0125, h: 0.0135, t: 0.003, k: C.brass, f: oB(q.p) }); }
        if (s < 0) { const TS = limbSurf(LEG, [0.86, 0.8, 0.74, 0.68, 0.62], [[th, 1]], { top: 0.12 }); trace('ths', Array.from({ length: M + 1 }, (_, j) => TS(0.7 + 0.014 * Math.cos(j / M * TAU), j / M * TAU, 0.006)), out(TS), 0.028, C.strap, { round: 0.003, taper: 1, edge: C.strapLo }); }
    }

    { const hb = B.indexOf(head); dropFaces(mesh, v => { let w = 0; for (let q = 0; q < 4; q++) if (bi.getComponent(v, q) === hb) w += bw.getComponent(v, q); return w > 0.35 || bp.getY(v) > 1.56; }); }
    K.finish([...B, ...g.joints], 'tavi');
    return { ...body0, skull: SKULL, hipOut: 0.09, late: g.late };
}
const curveR = (T, y) => { for (let i = 1; i < T.length; i++) if (y >= T[i][0]) { const a = T[i - 1], b = T[i], t = clamp((y - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(k => mix(a[k], b[k], t)); } return T.at(-1).slice(1, 4); };
