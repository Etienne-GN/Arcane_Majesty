// Master Sorel (2026-12-30), after the user's picture: docs/3d/characters/sorel_reference.jpg — Eldrin's master at the College.
// On the male base's body: a weathered, kind face with old scars, silver hair swept back with two thin braids, a full grey beard
// ending in a ringed braid; a midnight-blue robe with wide sleeves and rune-worked bronze trims, bound forearms, a brown cape with a
// fur collar held by two round brooches and a chain, a sun of runes, belts, flasks, a tag and a strapped book. His hands were burned.
import { buildBase } from './base.js';
import { LITE } from '../../../engine/lib.js';
import { sculptKit, dropFaces, headPt, V3, col, clamp, sm, mix, PI, TAU, rnd, curve } from './kit.js';
import { sculptFace } from './face.js';
import { gearKit, braid, throat, tone, tooth } from './gear.js';

const C = { skin: '#c2947a', lip: '#9c6658', hair: '#8b8780', hairHi: '#cbc7be', beard: '#a19c92', robe: '#2b3658', robeLo: '#171d33', inner: '#394460', trim: '#6b5b3c', trimHi: '#b09a63', cape: '#4a382e', capeLo: '#2a1f1a', fur: '#5b4638', furHi: '#8a7260', furLo: '#33261f',
    strap: '#5e3823', strapLo: '#38211a', brass: '#a08a55', brassHi: '#d8c385', steel: '#a5a29a', burn: '#a05f4c', wrap: '#59392a', boot: '#33241d', book: '#6a3a28', page: '#cdbd97' };

const HEAD = [
    [0.125, 0.0038, 0, -0.022, 0, 2, 0], [0.12, 0.031, 0.037, -0.063, 0, 2, 0], [0.107, 0.0545, 0.0665, -0.092, 0, 2.1, 0], [0.084, 0.072, 0.0905, -0.11, 0, 2.2, 0], [0.055, 0.0802, 0.1025, -0.118, 0, 2.35, 0], [0.025, 0.0826, 0.1075, -0.119, 0, 2.4, 0],
    [0, 0.0828, 0.1055, -0.115, 0, 2.4, 0], [-0.03, 0.0822, 0.1035, -0.106, 0, 2.32, 0], [-0.058, 0.0792, 0.1012, -0.094, 0, 2.28, 0], [-0.078, 0.0763, 0.1, -0.083, 0.002, 2.25, 0], [-0.097, 0.0733, 0.0985, -0.0745, 0.008, 2.2, 0], [-0.113, 0.0703, 0.096, -0.0695, 0.016, 2.15, 0], [-0.1245, 0.0672, 0.091, -0.0675, 0.024, 2.1, 0],
    [-0.1325, 0.0638, 0.083, -0.067, 0.03, 2.05, 0], [-0.1375, 0.061, 0.069, -0.067, 0.034, 2, 0.003], [-0.142, 0.06, 0.053, -0.0675, 0.037, 2, 0.01], [-0.1475, 0.0595, 0.043, -0.068, 0.034, 2, 0.016], [-0.156, 0.0595, 0.039, -0.0685, 0.027, 2, 0.012], [-0.175, 0.06, 0.038, -0.07, 0.012, 2, 0.002], [-0.21, 0.059, 0.038, -0.067, 0, 2, 0],
];
const G = (x, y, cx, cy, sx, sy, a) => a * Math.exp(-(((Math.abs(x) - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
function relief(x, y) {
    let d = G(x, y, 0.04, 0.0195, 0.028, 0.0095, 0.0068) + G(x, y, 0, 0.0175, 0.016, 0.012, 0.0045);   // a strong brow
    d += G(x, y, 0.0392, -0.0025, 0.02, 0.013, -0.0105) + G(x, y, 0.02, 0, 0.008, 0.013, -0.006);   // the sockets
    d += G(x, y, 0.059, -0.031, 0.021, 0.014, 0.006) + G(x, y, 0.055, -0.062, 0.018, 0.022, -0.0052) - G(x, y, 0.036, -0.054, 0.0052, 0.015, 0.0026);   // the cheekbones; the smile's fold
    const t = clamp((0.015 - y) / 0.061), tip = y < -0.0455 ? Math.exp(-(((y + 0.0455) / 0.0088) ** 2)) : 1;   // the nose: long and straight
    d += (0.008 + 0.0212 * Math.pow(t, 1.05) + 0.0018 * Math.exp(-(((y + 0.012) / 0.009) ** 2))) * tip * Math.exp(-((x / (0.0085 + 0.0043 * t)) ** 2)) * sm(0.034, 0.012, y) + G(x, y, 0.0162, -0.047, 0.0066, 0.007, 0.0098);
    d += G(x, y, 0, -0.077, 0.034, 0.02, 0.0045) + G(x, y, 0.006, -0.0735, 0.016, 0.0046, 0.003) + G(x, y, 0, -0.0875, 0.02, 0.0062, 0.0044) + G(x, y, 0, -0.08, 0.026, 0.0018, -0.0033);   // the mouth
    return d + G(x, y, 0, -0.117, 0.029, 0.013, 0.007);
}
const ROWS = [0.125, 0.12, 0.107, 0.084, 0.062, 0.042, 0.03, 0.022, 0.014, 0.0065, 0, -0.0065, -0.013, -0.021, -0.03, -0.037, -0.043, -0.048, -0.053, -0.0585, -0.064, -0.0695, -0.0735, -0.077, -0.08, -0.0838, -0.0875, -0.0925, -0.098, -0.107, -0.115, -0.1245, -0.1325, -0.1375, -0.142, -0.1475, -0.156, -0.175, -0.21];
const topOf = f => mix(-0.099, -0.03, sm(0.36, 0.93, f));   // where his beard begins, from under the lip to before the ear
function skinTone(x, y, z) {
    const c = col(C.skin), ax = Math.abs(x), front = sm(0, 0.05, z), g = (cx, cy, sx, sy) => Math.exp(-(((ax - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
    c.lerp(col('#b0705a'), 0.36 * g(0.048, -0.034, 0.023, 0.018) + 0.34 * g(0, -0.04, 0.013, 0.013) + 0.14 * g(0, 0.06, 0.05, 0.03)); c.lerp(col('#7c5646'), 0.42 * g(0.038, 0.003, 0.022, 0.012) * front + 0.25 * g(0.037, -0.056, 0.005, 0.014) * front);
    const line = mix(-0.088, -0.026, sm(0.036, 0.08, ax)), jaw = sm(line + 0.012, line - 0.014, y) * sm(-0.185, -0.15, y) * sm(-0.055, -0.01, z), tache = sm(0.04, 0.026, ax) * sm(-0.054, -0.062, y) * sm(-0.094, -0.082, y) * front;
    c.lerp(col(C.beard), 0.7 * Math.max(jaw, tache)); if (ax < 0.017 && y < -0.05 && y > -0.053 && z > 0.09) c.multiplyScalar(0.62);
    return c.lerp(col(C.hair), 0.6 * sm(-0.092, -0.052, y) * sm(-0.012, -0.045, z));
}
const SKULL = { top: 0.3, w: 0.24, z: -0.004 };

export function buildSorel(ctx) {
    const { root, look, hips, spine, head, arms, legs } = ctx, eyes = look?.face?.eyes ?? '#7f97a3';
    for (const k of ['L', 'R']) for (const g of [arms[k].upper, arms[k].fore]) g.userData.kitLimb = true;
    const body0 = buildBase({ ...ctx, look: { ...look, facialHair: { style: 'none' }, hair: { ...look.hair, style: 'bald' } } }, {
        sex: 'male', skin: C.skin, cloth: C.robeLo, hair: C.hair, bald: true,
        outfit: { torso: (y, th) => (y > 1.45 && Math.abs(th) < 0.2 ? C.skin : C.robeLo), arm: (part, y) => (part === 'upper' || y > -0.24 ? C.robeLo : C.burn), leg: (part, y) => (part === 'thigh' || y > -0.1 ? C.robeLo : C.boot), foot: C.boot },
    });
    const { mesh } = body0; for (const m of [].concat(mesh.material)) m.emissive?.set(0);
    for (const o of [...root.children]) if (o.isSkinnedMesh && o !== mesh && o.skeleton.bones.length === 1) { root.remove(o); o.geometry.dispose(); }
    const K = sculptKit({ root, mesh, spine }), { at, grid, box, trace, soft, axial, limbSurf, facesOf, tagOf, bp, bi, bw, B, CZ } = K;
    const H0 = at(head), EY = H0.y + 0.1705, HZ = H0.z + 0.004, hw = [[head, 1]];

    // ---- the face: lines, scars, pale eyes ----
    const face = sculptFace(K, { head, spine, EY, HZ, HEAD, ROWS, relief, skinTone, C, det: {} }), { F, lock, cr, scalp: S } = face, outF = p => V3(p.x, 0, p.z - HZ + 0.02).normalize();
    for (const s of [-1, 1]) {
        face.eye(s, { ex: 0.0392, ey: -0.002, rw: 0.0172, up: 0.0046, lo: 0.0048, tilt: -0.0012, iris: 0.0074, pupil: 0.003, eyes, rim: '#3c4c55', lash: '#4a3a32', shade: '#8a5f4e', under: '#a9765f', flick: 0 });
        face.brow(s, [[0.0125, 0.0112, 0.0052], [0.0185, 0.0112, 0.0104], [0.028, 0.0132, 0.0116], [0.039, 0.0158, 0.0106], [0.0505, 0.0166, 0.0086], [0.061, 0.0138, 0.006], [0.069, 0.0085, 0.002]], '#8d8a83');
        for (const [i, dy] of [0.0022, -0.0024, -0.007, -0.0115].entries()) trace(`crow${s}${i}`, [0.0605, 0.0665, 0.073].map((x, k) => F(s * x, -0.0035 + dy * (1 + k * 0.7), 0.0002)), outF, 0.0012, tone(C.skin, 0.62));
        trace(`bag${s}`, [[0.024, -0.0125], [0.038, -0.0175], [0.052, -0.014]].map(([x, y]) => F(s * x, y, 0.0003)), outF, 0.0013, tone(C.skin, 0.68)); trace(`fold0${s}`, [[0.0195, -0.041], [0.0285, -0.05], [0.0355, -0.062]].map(([x, y]) => F(s * x, y, 0.0003)), outF, 0.0016, tone(C.skin, 0.6));
        const O = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, k = Math.sin(a) < 0 ? 0.85 : 1.08; return [Math.cos(a) * 0.0195 * k - Math.sin(a) * 0.006, Math.sin(a) * 0.035]; }), er = (k, out) => O.map(([z, y]) => ({ p: V3(s * (0.0822 + out + (z < 0 ? 0.0085 * -z / 0.02 : 0)), EY - 0.013 + y * k, HZ - 0.013 + z * k), w: hw }));
        grid(`ear${s}`, [er(0.98, -0.006), er(1, 0.005), er(0.84, 0.0075), er(0.62, 0.003), er(0.05, 0.0015)], i => tone(C.skin, [0.8, 0.98, 1.04, 0.8, 0.68][i]), { closed: true });
    }
    face.lips({ W: 0.0255, y0: -0.0802, hi: 0.0046, lo: 0.0072, drop: 0.0004, colour: C.lip });
    for (const [i, y] of [0.047, 0.057, 0.067].entries()) trace(`brow${i}`, [-0.04, -0.022, 0, 0.022, 0.04].map(x => F(x * (1 - i * 0.12), y + 0.0025 * Math.cos(x * 60 + i), 0.0002)), outF, 0.0014, tone(C.skin, 0.72));
    for (const [i, P] of [[[0.052, 0.074], [0.04, 0.055], [0.0325, 0.039]], [[0.03, 0.071], [0.037, 0.058], [0.0455, 0.045]], [[0.0665, -0.019], [0.058, -0.028], [0.049, -0.034]], [[0.068, -0.027], [0.0605, -0.036], [0.052, -0.0425]], [[0.054, -0.016], [0.0585, -0.029], [0.0605, -0.041]], [[-0.052, -0.029], [-0.0575, -0.037], [-0.06, -0.047]]].entries()) trace(`scar${i}`, P.map(([x, y]) => F(x, y, 0.0004)), outF, 0.0022, i % 2 ? '#a0604f' : '#94523f', { round: 0.0006, taper: 0.4 });

    // ---- the beard: a shell, tufts, the moustache, and the braid with its ring ----
    const fall = (u, p) => { const k = sm(EY - 0.1, EY - 0.23, p.y); return [[head, 1 - k], [spine, k]].filter(([, w]) => w > 1e-3); }, low = (u, p) => { const k = 0.75 * sm(EY - 0.16, EY - 0.33, p.y); return [[head, 1 - k], [spine, k]].filter(([, w]) => w > 1e-3); };
    { const N = LITE ? 11 : 19, U = Array.from({ length: N }, (_, i) => i / (N - 1) * 1.9 - 0.95), P = (y, u, k) => { const f = Math.abs(u), q = headPt(HEAD, y, f, 1, Math.sign(u) || 1), n = V3(q.x, y < -0.12 ? -0.035 : 0, q.z + 0.01).normalize(); return { p: V3(q.x, EY + q.y, HZ + q.z + relief(q.x, y) * q.face).addScaledVector(n, k), w: hw }; }, bot = -0.139, bc = i => col(C.beard).lerp(col(C.hairHi), 0.55 * rnd(i)).multiplyScalar(0.88 + 0.16 * rnd(i + 3));
        grid('beard', [[0, 0.0004], [0.1, 0.007], [0.35, 0.0145], [0.65, 0.0195], [0.88, 0.0205], [1, 0.0145], [1.06, 0.001]].map(([v, k]) => U.map((u, j) => P(mix(topOf(Math.abs(u)), bot, v), u, k * (1 - 0.97 * sm(0.5, 0.93, Math.abs(u))) + 0.0014 * Math.sin(j * 2.3 + v * 5) + (v > 0 && v < 1.01 ? 0.0022 : 0)))), (i, j) => bc(i * 3 + j));
        const M = LITE ? 18 : 50; for (let i = 0; i < M; i++) { const q = rnd(i + 11), u = mix(-0.86, 0.86, (i + 0.5) / M), f = Math.abs(u), v0 = mix(mix(0.8, 0.12, sm(0.2, 0.5, f)), mix(0.9, 0.62, sm(0.2, 0.5, f)), rnd(i + 51)), a = P(mix(topOf(f), bot, v0), u, 0.0215 * (1 - 0.8 * f)), b = P(mix(topOf(f), bot, 0.96), u, 0.026 * (1 - 0.8 * f)), L = 0.082 * (1 - f * f) * (0.7 + 0.5 * q);
            lock(cr([a.p, b.p, V3(b.p.x * 0.76, b.p.y - L * 0.6 - 0.004, b.p.z + 0.002), V3(b.p.x * 0.46, b.p.y - L - 0.006, b.p.z - 0.004)]), 0.0105 + 0.003 * q, 0.005, 0.15 + 0.6 * q, low, LITE ? 4 : 7, V3(0, EY - 0.08, HZ), 0.1); }
        for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y0 = -0.0605 - i * 0.0022, x0 = 0.002 + i * 0.0045; lock(cr([F(s * x0, y0, 0.0025).p, F(s * (x0 + 0.011), y0 - 0.0035, 0.0068).p, F(s * (0.027 + i * 0.0022), -0.0755 - i * 0.001, 0.0078).p, F(s * (0.034 + i * 0.0012), -0.1 - i * 0.002, 0.0095).p]), 0.0066, 0.004, 0.3 + 0.12 * i, undefined, LITE ? 4 : 7, V3(0, EY - 0.07, HZ), 0.12); }
        braid(K, face, 'bb', cr([V3(0, EY - 0.15, HZ + 0.098), V3(0, EY - 0.2, HZ + 0.112), V3(0, EY - 0.265, HZ + 0.128), V3(0, EY - 0.335, HZ + 0.142)]), 0.0165, LITE ? 7 : 11, low, { ring: C.steel });
    }
    // ---- the hair: silver, swept back, long; two thin braids in front ----
    const hairline = az => { const a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az))); return a < 0.7 ? 0.66 + 0.02 * Math.sin(a * 4) : a < 1.32 ? mix(0.66, 0.02, sm(0.7, 1.32, a)) : a < 1.95 ? mix(0.02, 0.12, sm(1.32, 1.58, a)) - 0.56 * sm(1.65, 1.95, a) : -0.44 - 0.32 * sm(1.95, 2.6, a); };
    face.cap(hairline);
    for (let i = 0; i < (LITE ? 13 : 26); i++) { const N = LITE ? 13 : 26, q = rnd(i + 5), a = mix(-1.25, 1.25, (i + 0.5) / N), s = a > 0 ? 1 : -1, h = hairline(a) - 0.02 * q, a1 = s * mix(0.35, 2.1, Math.abs(a) / 1.25) + 0.15 * (q - 0.5); lock(cr([S(a, h, 0.001), S(a + s * 0.05, h + 0.16, 0.0075 + 0.003 * q), S(mix(a, a1, 0.5), Math.min(1.25, h + mix(0.42, 0.24, Math.abs(a) / 1.25)), 0.011), S(a1, mix(0.85, 0.32, Math.abs(a) / 1.25), 0.0115), S(s * mix(2.6, 2.35, Math.abs(a) / 1.25), 0.05, 0.012)]), 0.0155 + 0.004 * q, 0.0032, 0.2 + 0.8 * q); }
    for (let i = 0; i < (LITE ? 15 : 30); i++) { const N = LITE ? 15 : 30, q = rnd(i + 31), r = rnd(i + 77), x = mix(-1, 1, (i + 0.5) / N), a = PI - x * 1.42, L = mix(0.27, 0.36, q), w = k => (0.011 + 0.009 * r) * Math.sin(q * 6 + k * 9), side = Math.abs(x) ** 3;
        lock(cr([S(a, 1.3 - 0.25 * r, 0.001), S(a, 0.75, 0.0125), S(a, 0.18, 0.019 + 0.005 * r), V3(x * 0.097 + w(0.3), EY - 0.085, HZ - 0.112 + 0.062 * side), V3(x * 0.12 + w(0.6), EY - 0.03 - L * 0.6, HZ - 0.14 + 0.075 * side), V3(x * 0.136 + w(1), EY - 0.03 - L, HZ - 0.158 + 0.1 * side)]), 0.021 + 0.006 * r, 0.0065, 0.15 + 0.85 * q, fall, LITE ? 6 : 12); }
    for (const s of [-1, 1]) { for (let i = 0; i < (LITE ? 2 : 4); i++) { const q = rnd(i * 7 + s + 60); lock(cr([S(s * (1.0 + 0.12 * i), 0.5, 0.008), S(s * (1.36 + 0.08 * i), 0.3, 0.0145), V3(s * 0.098, EY - 0.03, HZ + 0.004 - 0.012 * i), V3(s * (0.112 + 0.006 * q), EY - 0.1, HZ + 0.008 - 0.012 * i), V3(s * (0.122 + 0.01 * i), EY - 0.17, HZ + 0.04 - 0.014 * i), V3(s * (0.13 + 0.008 * i), EY - 0.27 - 0.03 * q, HZ + 0.08 - 0.02 * i)]), 0.0095 + 0.004 * q, 0.0045, 0.3 + 0.7 * q, fall, LITE ? 6 : 12); }
        braid(K, face, `br${s}`, cr([S(s * 1.02, 0.36, 0.013), V3(s * 0.0965, EY - 0.05, HZ + 0.03), V3(s * 0.103, EY - 0.13, HZ + 0.056), V3(s * 0.108, EY - 0.215, HZ + 0.1), V3(s * 0.104, EY - 0.31, HZ + 0.128)]), 0.0092, LITE ? 8 : 14, fall, { ring: C.steel }); }

    // ---- the robe: an inner one crossed at the chest, the blue one open over it, both to the ankles ----
    const VN = y => (y < 1.42 ? 0.012 : 0.012 + (y - 1.42) * 2.6) + 0.36 * sm(1.46, 1.51, y);
    throat(K, { HEAD, EY, HZ, VN, skinTone, skin: C.skin, head });
    const SKR = [[1.1, 0.166, 0.13, 0.128, 0], [1.02, 0.192, 0.152, 0.146, 0.2], [0.94, 0.212, 0.172, 0.166, 0.5], [0.8, 0.23, 0.188, 0.19, 0.8], [0.55, 0.258, 0.206, 0.216, 1], [0.3, 0.284, 0.224, 0.24, 1], [0.08, 0.304, 0.238, 0.258, 1]], g = gearKit(K, { root, hips, spine, arms, legs, SK: SKR }), { skirt, buckle } = g;
    const YS = LITE ? [1.06, 1.14, 1.22, 1.3, 1.38, 1.46, 1.505] : [1.06, 1.1, 1.15, 1.2, 1.25, 1.3, 1.34, 1.38, 1.42, 1.46, 1.49, 1.515], NC = LITE ? 22 : 38, rune = (nm, P, out, wd) => { trace(nm, P.map(q => q(0)), out, wd, C.trim, { round: 0.002, taper: 1, edge: C.robeLo }); if (LITE) return; for (const e of [-1, 1]) trace(`${nm}e${e}`, P.map(q => q(e * 0.42)), out, 0.0024, C.trimHi, { taper: 1 }); trace(`${nm}z`, P.flatMap((q, i) => [q(i % 2 ? 0.2 : -0.2)]), out, 0.0026, C.trimHi, { taper: 1 }); };
    { const cross = (s, o) => YS.map(y => { const a = -s * 0.32 * sm(1.42, 1.2, y) + s * VN(y); return Array.from({ length: LITE ? 7 : 11 }, (_, j, n = LITE ? 6 : 10) => soft(y, mix(a, s * 1.1, j / n), o)); }); grid('inR', cross(-1, 0.0075), (i, j) => tone(C.inner, 0.9 + 0.12 * Math.sin(i + j))); grid('inL', cross(1, 0.0105), (i, j) => tone(C.inner, 0.95 + 0.12 * Math.sin(i * 1.3 + j)));
        for (const s of [-1, 1]) trace(`inE${s}`, YS.map(y => soft(y, -s * 0.32 * sm(1.42, 1.2, y) + s * (VN(y) + 0.02), s < 0 ? 0.0095 : 0.0135)), axial, 0.016, C.trim, { round: 0.002, taper: 1, edge: C.robeLo }); }
    const open = y => 0.34 + 0.24 * sm(1.3, 1.5, y);
    grid('robe', YS.map(y => Array.from({ length: NC + 1 }, (_, j) => { const e = Math.min(j, NC - j); return soft(y, mix(open(y), TAU - open(y), j / NC), 0.0145 + (e < 2 ? 0.002 : 0)); })), (i, j) => tone(C.robe, 0.92 + 0.16 * Math.sin(j * 1.5 + i * 0.8)));
    for (const s of [-1, 1]) rune(`rE${s}`, YS.slice().reverse().map(y => e => soft(y, s * (open(y) + 0.075 + e * 0.11), 0.018 + (e ? 0.0012 : 0))), axial, 0.034);
    { const M = 20, O = 0.56, row = ([y, w, f, b], inn = 0) => Array.from({ length: M + 1 }, (_, j) => { const th = mix(O, TAU - O, j / M); return { p: V3(Math.sin(th) * (w - inn), y - 0.02 * Math.pow(Math.abs(j / M * 2 - 1), 4), CZ - 0.004 + Math.cos(th) * ((Math.cos(th) > 0 ? f : b) - inn)), w: [[spine, 1]] }; }), R = [[1.485, 0.092, 0.086, 0.09], [1.53, 0.079, 0.076, 0.087], [1.572, 0.082, 0.079, 0.092]]; grid('col', R.map(r => row(r)), i => tone(C.robe, 0.9 + 0.08 * i)); grid('colIn', R.map(r => row(r, 0.004)), C.robeLo); trace('colE', row(R[2]), axial, 0.009, C.trim, { round: 0.002, taper: 1 }); }
    { const N = LITE ? 22 : 44, YI = LITE ? [1.08, 0.94, 0.75, 0.5, 0.27, 0.1] : [1.08, 1.0, 0.92, 0.82, 0.68, 0.52, 0.36, 0.22, 0.1]; grid('skIn', YI.map(y => Array.from({ length: N }, (_, j) => skirt(y, j / N * TAU, -0.012))), (i, j) => tone(C.inner, 0.72 + 0.16 * Math.sin(j / N * TAU * 7 + 0.6)), { closed: true });
        const A = y => 0.36 + 0.06 * sm(1, 0.1, y), P = (y, k, o = 0) => skirt(y, mix(A(y), TAU - A(y), k), 0.004 + o), hem = j => 0.115 + 0.018 * tooth(j, 9); grid('skOut', YI.map((y, i) => Array.from({ length: N + 1 }, (_, j) => P(i === YI.length - 1 ? hem(j) : y, j / N))), (i, j) => tone(C.robe, 0.88 + 0.2 * Math.sin(j / N * TAU * 7 + 0.6) - 0.1 * sm(0.5, 0.1, YI[i])));
        for (const s of [-1, 1]) rune(`sE${s}`, [...YI].map(y => e => skirt(Math.max(y, 0.125), s * (A(y) + 0.085 + e * 0.12), 0.0075 + (e ? 0.0012 : 0))), axial, 0.036); }

    // ---- the cape: brown, down his back; a short mantle, the fur, two brooches and the chain ----
    const CK = [[1.56, 0.1, 0.09, 0.11, 0], [1.525, 0.168, 0.102, 0.14, 0], [1.47, 0.222, 0.118, 0.166, 0], [1.36, 0.25, 0.138, 0.182, 0], [1.2, 0.244, 0.15, 0.184, 0], [1.0, 0.25, 0.178, 0.2, 0.4], [0.76, 0.28, 0.2, 0.24, 1], [0.4, 0.32, 0.23, 0.3, 1], [0.08, 0.35, 0.25, 0.34, 1]], NK = LITE ? 24 : 44, A0 = y => mix(1.42, 1.72, sm(1.5, 1.3, y)), KY = LITE ? [0, 0.05, 0.12, 0.26, 0.42, 0.62, 0.82, 1] : [0, 0.03, 0.065, 0.12, 0.19, 0.28, 0.39, 0.52, 0.66, 0.82, 1];
    const cl = (o, R) => R.map(k => Array.from({ length: NK + 1 }, (_, j) => { const y = mix(1.55, 0.13 + 0.03 * tooth(j, 20), k); return skirt(y, mix(A0(y), TAU - A0(y), j / NK), 0.012 + o, CK, 0.06); }));
    grid('cape', cl(0, KY), (i, j) => tone(C.cape, 0.85 + 0.2 * Math.sin(j / NK * 5 * TAU + 0.6))); grid('capeIn', cl(-0.011, KY.filter((_, i) => i % 2 === 0 || i === KY.length - 1)), C.capeLo);
    { const MA = [[1.562, 0.12, 0.102, 0.126], [1.552, 0.19, 0.13, 0.17], [1.53, 0.256, 0.15, 0.206], [1.475, 0.306, 0.17, 0.232], [1.4, 0.328, 0.182, 0.246], [1.345, 0.338, 0.189, 0.254]], N = LITE ? 24 : 40, O = i => 0.62 + 0.07 * i, bulge = (th, i) => 1 + (Math.cos(th) < 0 ? 0.13 : 0.03) * Math.min(1, i / 2) * Math.sin(2 * th) ** 2, row = (i, o = 0) => { const [y, w, f, b] = MA[i]; return Array.from({ length: N + 1 }, (_, j) => { const th = mix(O(i), TAU - O(i), j / N), c = Math.cos(th), sag = (i / 5) * (0.022 * Math.abs(Math.sin(th)) - 0.03 * Math.max(0, -c)) + (i === 5 ? 0.007 * tooth(j, 40) : 0); return { p: V3(Math.sin(th) * (w + o) * bulge(th, i), y + sag, CZ + c * ((c > 0 ? f : b) + o) * bulge(th, i)), w: [[spine, 1]] }; }); };
        grid('mant', MA.map((_, i) => row(i)), (i, j) => tone(C.cape, 1.02 + 0.12 * Math.sin(j * 1.1 + i))); grid('mantIn', MA.map((_, i) => row(i, -0.007)), C.capeLo); trace('mantS', row(5, 0.002).map(q => { q.p.y += 0.014; return q; }), axial, 0.004, C.furLo, { taper: 1 });
        // the fur: short tufts lying outward, three rows
        const U = V3(0, 1.45, CZ); for (let r = 0; r < 3; r++) for (let i = 0, n = LITE ? 20 : 40; i < n; i++) { const q = rnd(i * 3 + r * 17), th = mix(0.66, TAU - 0.66, (i + 0.5 * (r % 2) + 0.3 * q) / n), sn = Math.sin(th), c = Math.cos(th), R = (k, y) => { const [w, f, b] = [mix(0.098, 0.262, k), mix(0.09, 0.158, k), mix(0.106, 0.214, k)]; return V3(sn * w, y, CZ + c * (c > 0 ? f : b)); }, k0 = 0.06 + r * 0.27, y0 = 1.584 - r * 0.012;
            lock(cr([R(k0, y0 - 0.012), R(k0 + 0.16, y0 + 0.012 - 0.006 * r), R(k0 + 0.34, y0 - 0.014 - 0.01 * r), R(k0 + 0.46, y0 - 0.036 - 0.012 * r - 0.012 * q)]), 0.017 + 0.006 * q, 0.009, 0, () => [[spine, 1]], LITE ? 3 : 5, U, 0.12, col(C.fur).lerp(col(q > 0.6 ? C.furHi : C.furLo), 0.55 * rnd(i + r * 50))); } }
    const disc = (nm, c, f, r, w, rays = 0) => { const x = V3(f.z, 0, -f.x).normalize(), u = f.clone().cross(x).normalize(), n = LITE ? 10 : 18, P = (k, z) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return { p: c.clone().addScaledVector(x, Math.cos(a) * r * k).addScaledVector(u, Math.sin(a) * r * k).addScaledVector(f, z), w }; });
        grid(nm, [P(0.98, -0.002), P(1, 0.004), P(0.88, 0.0065), P(0.76, 0.004), P(0.6, 0.0045), P(0.42, 0.0075), P(0.02, 0.0085)], i => tone([1, 5].includes(i) ? C.brassHi : C.brass, [0.6, 1, 0.95, 0.5, 0.75, 0.9, 1][i]), { closed: true });
        for (let i = 0; i < rays; i++) { const a = i / rays * TAU, d = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(u, Math.sin(a)); trace(`${nm}r${i}`, [0.9, 1.15, 1.5].map(k => ({ p: c.clone().addScaledVector(d, r * k).addScaledVector(f, 0.003), w })), () => f, 0.012, C.brass, { round: 0.003, taper: 0.1 }); } };
    const br = s => { const q = soft(1.462, s * 0.56, 0.052), f = axial(q.p).add(V3(0, 0.12, 0)).normalize(); return { p: q.p, f }; };
    for (const s of [-1, 1]) { const b = br(s); disc(`bro${s}`, b.p, b.f, 0.027, [[spine, 1]]); }
    { const a = br(-1).p, b = br(1).p, m = soft(1.375, 0, 0.05), w = [[spine, 1]], L = LITE ? 9 : 17, P = k => { const p = a.clone().lerp(b, k), z = 1 - (2 * k - 1) ** 2; p.y -= 0.062 * z; p.z = Math.max(p.z, soft(p.y, Math.atan2(p.x, p.z - CZ), 0.03).p.z) + 0.004 * z; return { p, w }; }; for (let i = 0; i < L; i++) trace(`ch${i}`, [P(i / L), P((i + 0.5) / L), P((i + 1.12) / L)], i % 2 ? axial : () => V3(0, 1, 0), 0.006, i % 2 ? C.brass : C.brassHi, { round: 0.002, taper: 1 });
        m.p.copy(P(0.5).p).add(V3(0, -0.044, 0.004)); const f = axial(m.p); disc('sun', m.p, f, 0.026, w, 8); }

    // ---- belts, tongue, tag, flasks, the book ----
    const b1 = g.belt('b1', 1.075, 0.046, { off: 0.0125, c: C.strap, lo: C.strapLo, m: LITE ? 24 : 40 }), b2 = g.belt('b2', 1.005, 0.036, { tilt: -0.022, ph: -0.8, off: 0.015, c: C.strap, lo: C.strapLo });
    buckle('k1', b1(-0.06), { w: 0.032, h: 0.031, t: 0.0055, k: C.brass }); buckle('k2', b2(0.2), { w: 0.026, h: 0.025, t: 0.0048, k: C.brass }); g.tongue('tg', b2(0.08, 0.006), 0.26, 0.034, C.strap, C.strapLo, { tip: C.brass });
    { const q = b2(0.62, 0.012), f = axial(q.p), x = V3(f.z, 0, -f.x), c = q.p.clone().add(V3(0, -0.105, 0)).addScaledVector(f, 0.008); trace('tagS', [q, { p: q.p.clone().add(V3(0, -0.04, 0)).addScaledVector(f, 0.006), w: q.w }, { p: c.clone().add(V3(0, 0.034, 0)), w: q.w }], () => f, 0.007, C.strapLo, { taper: 1 }); const T = (k, z) => [[0, 1], [0.8, 0.62], [0.8, -0.62], [0, -1], [-0.8, -0.62], [-0.8, 0.62]].map(([a, b]) => ({ p: c.clone().addScaledVector(x, a * 0.022 * k).add(V3(0, b * 0.036 * k, 0)).addScaledVector(f, z), w: q.w })); grid('tag', [T(1, -0.003), T(1, 0.003), T(0.84, 0.0045), T(0.76, 0.003), T(0.02, 0.0034)], i => tone(C.steel, [0.5, 0.9, 1, 0.55, 0.7][i]), { closed: true }); }
    for (const [i, th, len, c] of [[0, -0.92, 0.11, '#7a5a86'], [1, -0.68, 0.15, '#9db86a']]) { const q = b2(th, 0.02), f = axial(q.p), m = q.p.clone().add(V3(0, -len, 0)).addScaledVector(f, 0.016); trace(`flS${i}`, [q, { p: m.clone().add(V3(0, 0.03, 0)), w: q.w }], () => f, 0.005, C.strapLo, { taper: 1 }); g.turned(`fl${i}`, m, V3(0, -1, 0), f, [[-0.036, 0.0005], [-0.036, 0.0085], [-0.022, 0.0085], [-0.0215, 0.0065], [-0.004, 0.0072], [0.012, 0.0175], [0.03, 0.0235], [0.046, 0.0205], [0.055, 0.0005]], k => (k < 3 ? col('#8a6844') : k < 5 ? col('#b9c4c0') : col(c).multiplyScalar(k > 6 ? 0.8 : 1.1)), q.w, LITE ? 7 : 12); }
    { const q = b2(1.18, 0.034), f = axial(q.p), x = V3(f.z, 0, -f.x), c = q.p.clone().add(V3(0, -0.105, 0)).addScaledVector(f, 0.012), w = q.w, bx = (n, dx, dy, dz, a, b, d, k) => box(n, c.clone().addScaledVector(x, dx).add(V3(0, dy, 0)).addScaledVector(f, dz), x.clone().multiplyScalar(a), f.clone().multiplyScalar(d), V3(0, b, 0), k, w);
        bx('bkP', 0.002, 0, 0, 0.056, 0.074, 0.0165, C.page); for (const e of [-1, 1]) bx(`bkC${e}`, 0, 0, e * 0.0195, 0.062, 0.08, 0.0032, tone(C.book, e > 0 ? 1.05 : 0.7)); bx('bkB', -0.061, 0, 0, 0.004, 0.08, 0.021, tone(C.book, 0.8)); bx('bkS1', 0, 0.012, 0.0245, 0.066, 0.0115, 0.0022, C.strapLo); bx('bkS2', 0.012, 0, 0.026, 0.0115, 0.084, 0.0022, C.strapLo);
        for (const a of [-1, 1]) for (const b of [-1, 1]) bx(`bkN${a}${b}`, a * 0.053, b * 0.071, 0.0235, 0.0095, 0.0095, 0.002, C.brass); buckle('bkK', { p: c.clone().addScaledVector(x, 0.012).add(V3(0, 0.012, 0)).addScaledVector(f, 0.028), w }, { w: 0.015, h: 0.016, t: 0.0035, k: C.brass, f }); for (const e of [-1, 1]) trace(`bkL${e}`, [0.07, 0.1, 0.13].map(h => ({ p: c.clone().addScaledVector(x, e * 0.04).add(V3(0, h, 0)).addScaledVector(f, 0.012 - 0.1 * (h - 0.07)), w })), () => f, 0.016, C.strapLo, { round: 0.002, taper: 1 }); }

    // ---- the arms: a sleeve cut at the elbow with its trim, a wide one under it, the bound forearm ----
    for (const [sd, s] of [['L', 1], ['R', -1]]) { const A = g.arm(sd, s), M = A.M, ring = (y, o) => Array.from({ length: M }, (_, j) => { const a = j / M * TAU, back = Math.max(0, -Math.cos(a)); return A.any(y - 0.6 * o * back * sm(A.FY + 0.02, A.FY - 0.1, y), a, o + 0.0035 * Math.sin(a * 5 + y * 30)); });
        A.pad(`cm${sd}`, 2.5, 0.52, 1.5, 0.02, C.cape, C.capeLo, { torn: 0.05 });
        A.sleeve(C.robe, { y1: 0.0, ease: 0.012, crease: 0.004 });
        const W = [[0.03, 0.013], [-0.02, 0.018], [-0.07, 0.027], [-0.12, 0.037], [-0.165, 0.047], [-0.195, 0.054]]; grid(`wide${sd}`, W.map(([y, o]) => ring(A.FY + y, o)), (i, j) => tone(C.robe, 0.95 + 0.14 * Math.sin(j * 1.6 + i)), { closed: true }); grid(`wideI${sd}`, W.map(([y, o]) => ring(A.FY + y, o - 0.005)), C.robeLo, { closed: true });
        const cuff = e => { const r = ring(A.FY - 0.176 + e * 0.024, 0.052 - e * 0.004); return [...r, r[0]]; }; { const P0 = cuff(0), P1 = cuff(0.42), P2 = cuff(-0.42), P3 = cuff(0.2), P4 = cuff(-0.2); rune(`cu${sd}`, P0.map((_, i) => e => (e === 0 ? P0[i] : e > 0.3 ? P1[i] : e < -0.3 ? P2[i] : e > 0 ? P3[i] : P4[i])), A.oL, 0.034); }
        const cap = [[-0.03, 0.02], [-0.09, 0.0215], [-0.15, 0.026], [-0.205, 0.033]]; grid(`cap${sd}`, cap.map(([y, o]) => ring(A.UY + y, o)), (i, j) => tone(C.robe, 1.02 + 0.12 * Math.sin(j * 1.2 + i)), { closed: true }); { const e0 = k => { const r = ring(A.UY - 0.192 + k * 0.022, 0.0335 - k * 0.003); return [...r, r[0]]; }, Q = Object.fromEntries([0, 0.42, -0.42, 0.2, -0.2].map(k => [k, e0(k)])); rune(`ce${sd}`, Q[0].map((_, i) => e => Q[e][i]), A.oU, 0.028); }
        grid(`bnd${sd}`, Array.from({ length: LITE ? 6 : 11 }, (_, i, n = LITE ? 5 : 10) => Array.from({ length: M }, (_, j) => A.L(A.FY - 0.1 - 0.145 * i / n + 0.006 * Math.sin(j / M * TAU), j / M * TAU, i === 0 || i === n ? 0.001 : i % 2 ? 0.0075 : 0.0045))), i => tone(C.wrap, i % 2 ? 1.08 : 0.72), { closed: true });
    }
    { const hb = B.indexOf(head); dropFaces(mesh, v => { let w = 0; for (let q = 0; q < 4; q++) if (bi.getComponent(v, q) === hb) w += bw.getComponent(v, q); return w > 0.35 || bp.getY(v) > 1.56; }); }
    K.finish([...B, ...g.joints], 'sorel');
    return { ...body0, skull: SKULL, hipOut: 0.12, late: g.late };
}
