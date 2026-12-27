// Anya, the rebel, the new model (2026-12-27), after the user's two pictures: docs/3d/characters/anya_battle_reference.jpg
// (the sheet: her clothes, front and back) and anya_rebel_painting.png (her face, the gold on her brow). On the female base's
// body, her head on the shared face kit: a soft oval, pale eyes, long pointed ears hung with fine chains, white hair parted in
// the middle, swept behind the ears and falling loose to the small of her back. A high split collar, a cream blouse under a
// seamed leather bodice, crossed straps, belts and pouches, a torn cream skirt open in front, thigh boots with studded cuffs,
// a dark cloak lined and ending in purple, a leather plate on her left shoulder; her right hand gloved, her left arm wrapped.
import * as THREE from 'three';
import { buildBase } from './base.js';
import { LITE } from '../../../engine/lib.js';
import { sculptKit, dropFaces, V3, col, clamp, sm, mix, PI, TAU, rnd, curve } from './kit.js';
import { sculptFace, hairChain } from './face.js';

const C = { skin: '#ecd0c1', lip: '#bd7570', lash: '#3a3038', shade: '#cda69c', brow: '#85767a', hair: '#b4b6c4', hairHi: '#e6e7f0', leather: '#4a372c', leatherLo: '#33261f', leatherHi: '#5f4838', strap: '#543c2f', strapLo: '#38281f', char: '#26242a', charLo: '#1b1a20',
    cream: '#cfc7b6', creamLo: '#a39a94', cloak: '#211f27', purple: '#42275a', purpleHi: '#5c3876', boot: '#432f24', bootHi: '#5a4031', wrap: '#7d6a55', wrapLo: '#54453a', silver: '#8f8d96', gold: '#b58d45', gem: '#4d7fc4' };

// the head: a long fine oval — cheekbones high, tapering in one line to a narrow chin, the neck slender (Seraphina's is broader,
// her jaw square) [y, half-width, front, back, rise, squareness, up]
const HEAD = [
    [0.121, 0.0035, 0, -0.02, 0, 2, 0], [0.116, 0.029, 0.035, -0.058, 0, 2, 0], [0.104, 0.0495, 0.063, -0.086, 0, 2, 0], [0.081, 0.0635, 0.085, -0.103, 0, 2, 0], [0.052, 0.07, 0.0962, -0.111, 0, 2.05, 0], [0.024, 0.0718, 0.0985, -0.112, 0, 2.1, 0],
    [0, 0.0714, 0.0965, -0.108, 0, 2.1, 0], [-0.028, 0.0692, 0.0948, -0.1, 0, 2.02, 0], [-0.049, 0.0642, 0.0935, -0.089, 0, 1.95, 0], [-0.068, 0.0578, 0.0922, -0.0775, 0.003, 1.88, 0], [-0.086, 0.0522, 0.0905, -0.069, 0.011, 1.8, 0], [-0.1005, 0.0472, 0.0878, -0.0645, 0.019, 1.7, 0],
    [-0.112, 0.0434, 0.0838, -0.0625, 0.026, 1.64, 0], [-0.1185, 0.0408, 0.0768, -0.062, 0.031, 1.64, 0], [-0.1225, 0.0394, 0.065, -0.0615, 0.035, 1.7, 0.003], [-0.1265, 0.0386, 0.047, -0.0612, 0.037, 1.86, 0.01], [-0.1315, 0.0384, 0.035, -0.0612, 0.034, 2, 0.016], [-0.14, 0.0388, 0.0315, -0.0615, 0.025, 2, 0.012], [-0.16, 0.0398, 0.03, -0.0635, 0.011, 2, 0.002], [-0.2, 0.0445, 0.03, -0.069, 0, 2, 0],
];
const ROWS = [0.121, 0.116, 0.104, 0.081, 0.058, 0.04, 0.029, 0.021, 0.0135, 0.0065, 0, -0.0065, -0.0125, -0.02, -0.028, -0.0345, -0.0395, -0.0435, -0.0478, -0.0535, -0.0595, -0.065, -0.0695, -0.0728, -0.0762, -0.08, -0.084, -0.0885, -0.0945, -0.101, -0.1065, -0.1125, -0.1185, -0.1225, -0.1265, -0.1315, -0.14, -0.16, -0.178, -0.2];
const G = (x, y, cx, cy, sx, sy, a) => a * Math.exp(-(((Math.abs(x) - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
function relief(x, y) {
    let d = G(x, y, 0.035, 0.022, 0.026, 0.01, 0.0014) + G(x, y, 0, 0.014, 0.011, 0.013, 0.0014);   // a fine brow, carried into the nose
    d += G(x, y, 0.0352, -0.001, 0.0195, 0.0135, -0.0072) + G(x, y, 0.0168, 0, 0.0072, 0.013, -0.0046);   // the sockets
    d += G(x, y, 0.051, -0.024, 0.022, 0.016, 0.0044);   // cheekbones high, barely hollow under them
    const t = clamp((0.014 - y) / 0.0525), tip = y < -0.039 ? Math.exp(-(((y + 0.039) / 0.0068) ** 2)) : 1;   // the nose: straight, slim, a real bridge
    d += (0.005 + 0.0112 * Math.pow(t, 1.4)) * tip * Math.exp(-((x / (0.0051 + 0.002 * t)) ** 2)) * sm(0.03, 0.01, y) + G(x, y, 0.0092, -0.0398, 0.0042, 0.0046, 0.0046);
    d += G(x, y, 0, -0.0735, 0.026, 0.017, 0.004) + G(x, y, 0.0052, -0.0695, 0.011, 0.0045, 0.004) + G(x, y, 0, -0.083, 0.0142, 0.006, 0.006) + G(x, y, 0, -0.0762, 0.02, 0.0017, -0.0032);   // a small mouth
    return d + G(x, y, 0, -0.0945, 0.018, 0.0058, -0.0024) + G(x, y, 0, -0.1085, 0.0145, 0.01, 0.0052);   // the chin
}
function skinTone(x, y, z) {
    const c = col(C.skin), ax = Math.abs(x), front = sm(0, 0.05, z), g = (cx, cy, sx, sy) => Math.exp(-(((ax - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
    c.lerp(col('#cf8d80'), 0.36 * g(0.048, -0.032, 0.019, 0.015) + 0.16 * g(0, -0.04, 0.009, 0.008)); c.lerp(col(C.shade), 0.5 * g(0.0355, 0.004, 0.02, 0.0125) * front);
    if (ax < 0.012 && y < -0.0432 && y > -0.0455 && z > 0.083) c.multiplyScalar(0.7);
    return c.lerp(col(C.hair).multiplyScalar(0.7), 0.6 * sm(-0.092, -0.052, y) * sm(-0.012, -0.045, z));   /* (the nape: the hair's roots shaded into the skin) */
}

const SKULL = { top: 0.3, w: 0.224, z: -0.006 };
export function buildAnyaRebelNew(ctx) {
    const { root, look, hips, spine, head, arms, legs } = ctx, eyes = look?.face?.eyes ?? '#c6ccd6', tone = (c, k) => col(c).multiplyScalar(k);
    for (const k of ['L', 'R']) for (const g of [arms[k].upper, arms[k].fore]) g.userData.kitLimb = true;
    const body0 = buildBase({ ...ctx, look: { ...look, facialHair: { style: 'none' }, hair: { ...look.hair, style: 'bald' } } }, {
        sex: 'female', skin: C.skin, cloth: C.char, hair: C.hair, bald: true,
        outfit: {
            torso: (y, th, base) => (y > 1.53 ? base : y > 1.4 ? C.skin : y > 1.06 ? C.leatherLo : C.charLo),
            arm: (part, y, side) => (side === 'L' ? (part === 'upper' ? (y > -0.17 ? C.cloak : C.leatherLo) : y > -0.255 ? C.wrapLo : C.skin) : part === 'upper' ? (y > -0.07 ? C.cloak : C.skin) : y > -0.03 ? C.skin : C.charLo),   // her left arm sleeved and wrapped, that hand bare; the right bare, gloved from the elbow
            leg: (part, y) => (part === 'thigh' && y > -0.07 ? C.charLo : part === 'thigh' && y > -0.15 ? C.charLo : C.boot),
            foot: C.boot,
        },
    });
    const { mesh } = body0; for (const m of [].concat(mesh.material)) m.emissive?.set(0);
    for (const o of [...root.children]) if (o.isSkinnedMesh && o !== mesh && o.skeleton.bones.length === 1) { root.remove(o); o.geometry.dispose(); }
    const K = sculptKit({ root, mesh, spine }), { at, grid, box, trace, path, soft, axial, limb, limbSurf, limbOut, cast, facesOf, tagOf, bp, bi, bw, B, CZ } = K;
    const H0 = at(head), EY = H0.y + 0.17, HZ = H0.z + 0.002, hw = [[head, 1]];
    const face = sculptFace(K, { head, spine, EY, HZ, HEAD, ROWS, relief, skinTone, C }), { F, lock, cr, SC, scalp: S } = face;
    const stud = (nm, p, f, w, r = 0.0042, k = C.silver) => { const x = V3(f.z, 0, -f.x).normalize(), u = f.clone().cross(x).normalize(); grid(nm, [[1, 0], [0, 0.0032]].map(([q, h]) => Array.from({ length: 4 }, (_, i) => { const a = i / 4 * TAU; return { p: p.clone().addScaledVector(x, Math.cos(a) * r * q).addScaledVector(u, Math.sin(a) * r * q).addScaledVector(f, h), w }; })), k, { closed: true }); };
    const hoop = (nm, c, x, u, f, r, w, k = C.silver, wd = 0.2) => { const N = LITE ? 8 : 10, R = (q, h) => Array.from({ length: N }, (_, i) => { const a = i / N * TAU; return { p: c.clone().addScaledVector(x, Math.cos(a) * r * q).addScaledVector(u, Math.sin(a) * r * q).addScaledVector(f, h), w }; }); grid(nm, [R(1 - wd, 0), R(1, r * 0.22), R(1 + wd, 0)], i => tone(k, i === 1 ? 1.1 : 0.7), { closed: true }); };
    const buckle = (nm, c, f, w, h, t, tilt, wt, k = C.silver) => { const x = V3(f.z, 0, -f.x).normalize().applyAxisAngle(f, tilt), u = f.clone().cross(x).normalize(); for (const [i, dx, dy, a, b] of [[0, 0, 1, w, t], [1, 0, -1, w, t], [2, 1, 0, t, h], [3, -1, 0, t, h], [4, 0.12, 0, w * 0.8, t * 0.6]]) box(`${nm}${i}`, c.clone().addScaledVector(x, dx * (w - t)).addScaledVector(u, dy * (h - t)), x.clone().multiplyScalar(a), f.clone().multiplyScalar(0.0036), u.clone().multiplyScalar(b), k, wt); };

    // ---- the face ----
    for (const s of [-1, 1]) {
        face.eye(s, { ex: 0.0348, ey: -0.001, rw: 0.0198, up: 0.0064, lo: 0.0048, tilt: 0.0022, iris: 0.0106, pupil: 0.004, eyes: tone(eyes, 0.62), rim: '#4b5262', lash: C.lash, shade: C.shade, under: '#f6d8ca', flick: 0.0018, white: '#b8b0b2' });
        face.brow(s, [[0.013, 0.0132, 0.0024], [0.0185, 0.0136, 0.0042], [0.027, 0.0156, 0.0044], [0.037, 0.0184, 0.0036], [0.047, 0.0188, 0.0026], [0.0555, 0.016, 0.0008]], C.brow);
        const lobe = face.elvenEar(s, { out: 0.054, rise: 0.05, back: 0.068, inner: '#c08478' });
        // two rings and a fine chain hung from the ear
        for (const [i, d] of [[0, V3(0, 0, 0)], [1, V3(s * 0.008, 0.013, -0.012)]]) hoop(`er${s}${i}`, lobe.clone().add(d), V3(0, 0, 1), V3(0, 1, 0), V3(s, 0, 0), 0.0055, hw);
        const Q = path([[lobe.x + s * 0.008, lobe.y + 0.011, lobe.z - 0.012], [lobe.x + s * 0.009, lobe.y - 0.024, lobe.z - 0.012], [lobe.x + s * 0.003, lobe.y - 0.03, lobe.z - 0.002], [lobe.x, lobe.y - 0.006, lobe.z]], LITE ? 5 : 9); trace(`ec${s}`, Q.map(a => ({ p: V3(...a), w: hw })), () => V3(s, 0, 0), 0.0024, C.silver, { round: 0.0014, taper: 1 });
        trace(`ed${s}`, [0, 0.5, 1].map(k => ({ p: V3(lobe.x + s * 0.004, lobe.y - 0.028 - 0.026 * k, lobe.z - 0.007), w: hw })), () => V3(s, 0, 0), 0.0034, C.silver, { round: 0.002, taper: 0.4 });
    }
    face.lips({ W: 0.0205, y0: -0.0755, hi: 0.0078, lo: 0.0098, drop: 0.0006, colour: C.lip });
    {   // a fine gold band across her brow, dipping to a small drop
        const P = u => { const a = Math.abs(u); return F(u * 0.064, 0.049 - 0.014 * Math.exp(-((u / 0.22) ** 2)) + 0.012 * a * a, 0.0022); }; trace('circ', Array.from({ length: LITE ? 9 : 15 }, (_, i, N = LITE ? 8 : 14) => P(i / N * 2 - 1)), () => V3(0, 0.2, 1).normalize(), 0.0036, C.gold, { round: 0.0018, taper: 0.8 });
        const gem = (nm, y, r, k, l) => grid(nm, [Array.from({ length: 6 }, () => ({ ...F(0, y, l), t: `${nm}.c` })), Array.from({ length: 6 }, (_, i) => F(Math.sin(i / 6 * TAU) * r * 0.75, y + Math.cos(i / 6 * TAU) * r, 0.0014))], i => tone(k, i ? 0.8 : 1.25), { closed: true }); gem('circG', 0.034, 0.0062, C.gold, 0.0058); gem('circJ', 0.034, 0.0034, C.gem, 0.0072); gem('circD', 0.0235, 0.004, C.gold, 0.0044);
    }

    // ---- the hair: white, parted in the middle, behind the ears, loose down her back ----
    const hairline = az => { const a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az))); return a < 0.7 ? 0.62 + 0.1 * Math.exp(-((a / 0.2) ** 2)) : a < 1.32 ? mix(0.62, 0.0, sm(0.7, 1.32, a)) : a < 1.95 ? mix(0.0, 0.14, sm(1.32, 1.55, a)) - 0.6 * sm(1.65, 1.95, a) : -0.46 - 0.3 * sm(1.95, 2.6, a); };
    face.cap(hairline);
    const P0 = V3(0, EY - 0.075, HZ - 0.105), LEN = [0.1, 0.1, 0.1, 0.1, 0.12], { chain, wAt } = hairChain(root, head, P0, LEN), wBack = (u, p) => (p.y > P0.y ? hw : wAt(P0.y - p.y)), ctrB = p => V3(0, SC[0], SC[1]).lerp(V3(p.x * 0.55, p.y, p.z + 0.1), sm(EY - 0.02, EY - 0.1, p.y));
    /* how far behind her the fall lies: out over the cloak */
    const FZ = y => curve([[EY - 0.05, HZ - 0.114], [EY - 0.1, HZ - 0.134], [1.53, -0.168], [1.48, -0.2], [1.4, -0.216], [1.25, -0.224], [1.05, -0.236]], y)[0];
    // from the parting, over the side of the head and behind the ear, then down
    const NS = LITE ? 9 : 14; for (const s of [-1, 1]) for (let i = 0; i < NS; i++) { const k = (i + 0.5) / NS, q = rnd(i * 3 + s + 7), e0 = mix(0.78, 2.5, k), along = (e, x) => { const d = V3(s * x, Math.sin(e), Math.cos(e)).normalize(); return [Math.atan2(d.x, d.z), Math.asin(d.y)]; }, on = (e, x, o) => S(...along(e, x), o), xE = mix(0.125, 0.012, Math.pow(k, 0.8)), yE = 1.32 - 0.2 * q - 0.08 * k, w = mix(0.024, 0.026, q);
        const az = s * mix(1.98, 3.04, k), top = [on(e0, 0.03, 0.014), on(e0 + 0.01, 0.2, 0.021), on(e0 + 0.02, 0.45, 0.021 + 0.003 * q), S(az - s * 0.2, mix(0.5, 0.35, k), 0.016 + 0.007 * (i % 2)), S(az, mix(0.05, -0.1, k), 0.015 + 0.007 * (i % 2))], x1 = s * mix(0.082, 0.012, k), sw = 0.02 * Math.sin(i * 2.1 + s);
        lock(cr([...top, V3(x1, EY - 0.09, FZ(EY - 0.09) + 0.035 * (1 - k)), V3(mix(x1, s * xE, 0.45) + sw * 0.4, mix(EY - 0.09, yE, 0.35), FZ(mix(EY - 0.09, yE, 0.35)) + 0.02 * (1 - k)), V3(s * xE + sw, mix(EY - 0.09, yE, 0.72), FZ(mix(EY - 0.09, yE, 0.72)) - 0.012 * q), V3(s * xE * 1.12 - sw, yE, FZ(yE) - 0.02 * q)]), w, 0.0085, q, wBack, LITE ? 8 : 13, ctrB, 0.2); }
    // a second layer below, its ends longer, uneven, parting in points
    const NL = LITE ? 9 : 15; for (let i = 0; i < NL; i++) { const u = i / (NL - 1) * 2 - 1, q = rnd(i + 60), r = rnd(i + 90), yE = 1.2 - 0.13 * q + 0.06 * Math.abs(u), kink = 0.022 * Math.sin(i * 2.7), Y = k => mix(EY - 0.05, yE, k);
        lock(cr([S(PI + u * 1.05, -0.1, -0.012), V3(u * 0.075, Y(0.16), FZ(Y(0.16)) + 0.014), V3(u * 0.1 + kink * 0.5, Y(0.45), FZ(Y(0.45)) + 0.008 - 0.012 * r), V3(u * 0.125 - kink, Y(0.75), FZ(Y(0.75)) - 0.016 * r), V3(u * 0.15 + kink * 1.5, yE, FZ(yE) - 0.035 * r)]), 0.021 + 0.008 * r, 0.009, q * 0.8, wBack, LITE ? 6 : 9, ctrB, 0.3); }
    // the front: from the parting down beside the face, before the ears, to the collar; the left one long, to her chest
    const wF = (u, p) => { const k = 0.55 * sm(EY - 0.1, EY - 0.22, p.y); return k > 1e-3 ? [[head, 1 - k], [spine, k]] : hw; };
    const NF = LITE ? 4 : 6; for (const s of [-1, 1]) for (let i = 0; i < NF; i++) { const k = i / (NF - 1), q = rnd(i * 5 + s + 31), long = i === 1, a0 = mix(0.04, 0.2, k), e0 = mix(0.92, 1.22, k), z1 = mix(0.07, 0.034, k), y2 = long ? (s > 0 ? -0.3 : -0.2) : -0.09 - 0.12 * q, wv = 0.005 * Math.sin(i * 2.3 + s), X = 0.08 + 0.004 * k + 0.004 * (i % 2);
        lock(cr([S(s * a0, e0, 0.011), S(s * (a0 + 0.42), e0 - 0.16, 0.015 + 0.004 * (i % 2)), V3(s * mix(0.063, 0.079, k), EY + mix(0.064, 0.05, k), HZ + z1 + 0.012), V3(s * X, EY - 0.02, HZ + z1 + wv), V3(s * (X - 0.002 + wv), EY + mix(-0.02, y2, 0.55), HZ + z1 * 0.85 - wv), V3(s * (long ? 0.072 : X + 0.004 - wv), EY + y2, HZ + (long ? 0.1 : z1 * 0.8))]), mix(0.0105, 0.0085, q), 0.0052, 0.45 + 0.4 * q, wF, LITE ? 7 : 11, undefined, 0.2); }
    for (const s of [-1, 1]) lock(cr([S(s * 1.0, 0.62, 0.012), S(s * 1.5, 0.42, 0.018), S(s * 1.95, 0.22, 0.026), S(s * 2.25, 0.22, 0.055)]), 0.009, 0.004, 0.8, undefined, 5);   // a wisp standing off over the ear

    // ---- the blouse and the bodice over it ----
    const NC = LITE ? 26 : 44, ang = j => { const a = j / NC * TAU; return a > PI ? a - TAU : a; }, tooth = (j, k) => (j % 2 ? -1 : 0.55) * (0.5 + rnd(j + k));
    const neckl = a => 1.375 + 0.075 * sm(0.03, 0.5, Math.abs(a + 0.06));   /* (a small V between the collarbones) */
    grid('blouse', [0, 0.06, 0.2, 0.34, 0.48, 0.6, 0.7, 0.8, 1].map((k, i) => Array.from({ length: 17 }, (_, j) => { const a = mix(-1.5, 0.4, j / 16); return soft(mix(neckl(a), 1.22, k), a, i === 0 ? 0.001 : 0.007); })), (i, j) => tone(C.cream, (i === 0 ? 0.75 : 0.92) + 0.08 * Math.sin(j * 1.9 + i)));
    const bt = a => mix(mix(1.262, 1.43, sm(-0.12, 0.34, a)), 1.425, sm(-0.95, -1.35, a)) - 0.075 * sm(1.7, 2.2, Math.abs(a)), BO = [0, 0.02, 0.12, 0.22, 0.3, 0.38, 0.46, 0.56, 0.7, 0.85, 1];
    grid('bodice', BO.map((k, i) => Array.from({ length: NC }, (_, j) => { const a = ang(j), y = mix(bt(a), 1.03, k); return soft(y, a, i === 0 ? 0.008 : 0.018); })), (i, j) => { const a = ang(j), A = Math.abs(a); return i < 2 ? tone(C.leatherLo, 0.9) : A < 0.42 ? tone(C.char, A < 0.05 ? 0.7 : 1.15) : tone(Math.abs(A - 0.95) < 0.09 ? C.leatherLo : C.leather, 0.94 + 0.1 * Math.sin(i * 1.4 + j)); }, { closed: true });
    for (const s of [-1, 1]) { const Y0 = s > 0 ? 1.4 : 1.255; trace(`seam${s}`, path([[Y0, s * 0.42, 0.018], [1.22, s * 0.34, 0.018], [1.12, s * 0.27, 0.018], [1.06, s * 0.27, 0.018]], LITE ? 5 : 8).map(([y, t, o]) => soft(y, t, o)), axial, 0.011, C.leatherHi, { round: 0.0022, taper: 1 }); }
    const strap = (nm, A, wd, m = LITE ? 8 : 14, k = 1) => trace(nm, path(A, m).map(([y, t, o]) => soft(y, t, o)), axial, wd, tone(C.strap, k), { round: 0.0035, taper: 1, edge: C.strapLo });
    strap('sA', [[1.445, 0.55, 0.022], [1.405, 0.2, 0.022], [1.35, -0.25, 0.02], [1.285, -0.78, 0.024], [1.2, -1.3, 0.025]], 0.022);   // over the blouse to the clasp on her left
    strap('sB', [[1.36, -1.25, 0.023], [1.285, -0.7, 0.025], [1.235, -0.25, 0.024], [1.185, 0.3, 0.024], [1.14, 0.9, 0.024], [1.12, 1.5, 0.023]], 0.029); strap('sC', [[1.445, 0.42, 0.022], [1.33, 0.18, 0.026], [1.235, -0.1, 0.023]], 0.02, LITE ? 6 : 10, 0.9);
    { const q = soft(1.243, -0.33, 0.0305); buckle('bk0', q.p, axial(q.p), 0.0165, 0.0205, 0.004, -0.55, q.w); }

    // ---- the high collar split at the throat, the leather yoke on her shoulders ----
    const sw1 = [[spine, 1]], NY = LITE ? 18 : 30, SPLIT = 0.46;
    { const T = [[1.584, 0.063, 0.056, 0.079], [1.576, 0.068, 0.062, 0.084], [1.553, 0.062, 0.058, 0.08], [1.527, 0.065, 0.062, 0.083], [1.503, 0.088, 0.092, 0.096], [1.478, 0.128, 0.104, 0.115], [1.455, 0.156, 0.12, 0.128]], R = (o, rows) => rows.map(([y, w, f, b], i) => Array.from({ length: NY + 1 }, (_, j) => { const g = SPLIT * sm(1.462, 1.53, y), a = mix(g, TAU - g, j / NY), c = Math.cos(a), s0 = Math.sin(a), fr = Math.max(0, c); if (i > 3) { const Y = y - 0.03 * fr * fr * (i - 3) / 3, q = soft(Y, a, i === 6 ? 0.012 : 0.019).p, dz = q.z - CZ, r0 = Math.hypot(q.x, dz), rt = Math.hypot(s0 * (w + o), c * ((c > 0 ? f : b) + o)), m = Math.min(1, rt / r0); return { p: V3(q.x * m, Y, CZ + dz * m), w: sw1 }; } return { p: V3(s0 * (w + o), y - 0.016 * fr * fr - 0.02 * sm(0.5, 0, Math.min(j, NY - j) / NY * 8) * (i < 2 ? 1 : 0), CZ + 0.006 + c * ((c > 0 ? f : b) + o)), w: i < 2 ? [[spine, 0.8], [head, 0.2]] : sw1 }; }));
      grid('collar', R(0, T), i => tone(C.leather, [0.6, 1.2, 0.95, 0.85, 1.05, 1, 0.75][i])); grid('collarIn', R(-0.0045, T.slice(0, 4)), C.leatherLo); }

    // ---- the belts: three crossing low, rings where they meet, pouches on both hips ----
    const NB = LITE ? 22 : 34, band = (nm, y0, h, tilt, ph, off, k) => grid(nm, [[-1, -0.004], [-0.8, 0.002], [0, 0.004], [0.8, 0.002], [1, -0.004]].map(([e, o]) => Array.from({ length: NB }, (_, j) => { const th = j / NB * TAU, y = y0 + tilt * Math.cos(th - ph), q = soft(y, th, off + o); q.p.y = y + e * h / 2; q.w = [[hips, 1]]; return q; })), i => tone(C.strap, k * (i === 0 || i === 4 ? 0.6 : 1)), { closed: true });
    band('belt1', 1.082, 0.027, -0.004, 0, 0.0165, 1.05); band('belt2', 1.04, 0.027, -0.014, 0.6, 0.019, 0.92); band('belt3', 1.022, 0.02, 0.016, -0.7, 0.024, 0.8);
    const hip = (y, th, o) => { const q = soft(y, th, o); q.w = [[hips, 1]]; return q; };
    for (const [i, y, th, r] of [[0, 1.078, 0.03, 0.0145], [1, 1.026, 0.05, 0.0175], [2, 1.04, 0.62, 0.012]]) { const q = hip(y, th, 0.031), f = axial(q.p); hoop(`rg${i}`, q.p, V3(f.z, 0, -f.x), V3(0, 1, 0), f, r, q.w, C.silver, 0.24); }
    for (const [i, th, y, w, h, d] of [[0, -1.0, 0.985, 0.03, 0.05, 0.017], [1, -0.6, 1.03, 0.017, 0.03, 0.012], [2, 0.98, 0.985, 0.036, 0.046, 0.019]]) {
        const q = hip(1.02, th, 0.034 + d), f = axial(q.p), x = V3(f.z, 0, -f.x), c = q.p.clone().setY(y), th0 = th > 0 ? legs.L.thigh : legs.R.thigh, wt = [[hips, 0.75], [th0, 0.25]]; box(`po${i}`, c, x.clone().multiplyScalar(w), f.clone().multiplyScalar(d), V3(0, h, 0), tone(C.leather, 0.95), wt);
        grid(`pf${i}`, [[1.02, -0.6], [1.03, 1.12], [0.3, 1.2], [0.1, 1.14]].map(([v, k]) => [-1.04, 0, 1.04].map(u => ({ p: c.clone().addScaledVector(x, u * w).addScaledVector(f, k * d).add(V3(0, v * h - (u === 0 && v < 0.5 ? h * 0.2 : 0), 0)), w: wt }))), i2 => tone(C.leatherHi, [0.8, 1.05, 0.95, 0.6][i2])); stud(`ps${i}`, c.clone().addScaledVector(f, d * 1.2).add(V3(0, h * 0.12, 0)), f, wt, 0.005);
    }

    // ---- the cloak and the skirt, on joints of their own behind and at each side ----
    const pivot = () => { const g = new THREE.Group(); g.position.copy(hips.worldToLocal(root.localToWorld(V3(0, 1.07, CZ)))); hips.add(g); return g; }, back = pivot(), flapL = pivot(), flapR = pivot(); root.updateMatrixWorld(true);
    const hang = (SK, base) => (y, th, o = 0, up0 = 1) => { const [w, df, db, k] = curve(SK, y), a = th > PI ? th - TAU : th, fold = 1 + (0.05 * Math.sin(th * 8 + 0.6 + base) + 0.02 * Math.sin(th * 17)) * sm(1.35, 0.5, y), c = Math.cos(th), sn = Math.sin(th), x = sn * (w * fold + o), z = c * ((c > 0 ? df : db) * fold + o), r = Math.hypot(x, z), need = y > 0.82 && y < (Math.abs(a) > 2.1 ? 1.47 : 1.4) ? Math.max(...[-0.14, 0, 0.14].map(d => K.on(y, th + d).r)) + base + o : 0, m = clamp(need / r, 1, 1.35);
        const kk = clamp(k), f = a > 0 ? flapL : flapR, bb = sm(1.75, 2.35, Math.abs(a)), up = sm(1.04, 1.18, y); return { p: V3(x * m, y, CZ + z * m), w: [[spine, up], [hips, (1 - up) * (1 - kk)], [f, (1 - up) * kk * (1 - bb)], [back, (1 - up) * kk * bb]].filter(([, q]) => q > 1e-3) }; };
    const ragged = (y0, big, seed) => j => { const g = Math.floor(j / 4), u = (j % 4) / 4, t = u < 0.5 ? u * 2 : 2 - u * 2; return y0 + big * (0.9 - 0.5 * rnd(j + seed + 50)) - big * Math.pow(t, 1.4) * (1.1 + 1.7 * rnd(g + seed)); };   /* (long points of uneven lengths, not a saw) */
    {   // the skirt: cream, torn into long points, open in front, short over her right thigh and long behind
        const sk = hang([[1.05, 0.17, 0.13, 0.12, 0], [1.0, 0.178, 0.138, 0.125, 0.3], [0.9, 0.198, 0.152, 0.145, 0.85], [0.76, 0.215, 0.165, 0.17, 1], [0.6, 0.232, 0.175, 0.193, 1], [0.42, 0.25, 0.18, 0.215, 1], [0.2, 0.262, 0.182, 0.23, 1]], 0.012), N = LITE ? 24 : 40, cut = ragged(0.45, 0.085, 610), T0 = y => mix(0.1, 0.62, sm(1.0, 0.62, y)), T1 = y => TAU - mix(-0.06, 0.55, sm(1.0, 0.62, y));
        const hem = j => { const e = Math.min(j, N - j) / N; return cut(j) + 0.24 * sm(0.13, 0, e) - 0.05 * sm(0.15, 0.3, e); };
        grid('skirt', (LITE ? [0, 0.2, 0.4, 0.62, 0.84, 1] : [0, 0.12, 0.26, 0.4, 0.55, 0.7, 0.86, 1]).map(k => Array.from({ length: N + 1 }, (_, j) => { const y = mix(1.045, hem(j), k); return sk(y, mix(T0(y), T1(y), j / N), 0.002); })), (i, j) => col(C.cream).lerp(col(C.creamLo), 0.5 + 0.5 * Math.sin(j * 1.35)).multiplyScalar(j > N * 0.3 && j < N * 0.7 ? 0.78 : 0.98));
        // dark panels over the hips, short, their corners pointed
        for (const s of [-1, 1]) { const m = LITE ? 5 : 8; grid(`tas${s}`, [0, 0.35, 0.7, 1].map(k => Array.from({ length: m + 1 }, (_, j) => { const u = j / m, t = mix(0.42 + 0.14 * k, 1.9, u), y = mix(1.045, 0.845 - 0.05 * Math.sin(u * PI) + 0.02 * tooth(j, 700 + s), k); return sk(y, s > 0 ? t : TAU - t, 0.016); })), (i, j) => tone(C.char, 1.05 + 0.15 * (j % 2))); }
        const Q = [0, 0.25, 0.5, 0.75, 1].map(k => { const q = sk(mix(1.02, 0.79, k), mix(0.02, 0.5, k), 0.022); return q; }); trace('hang', Q, axial, 0.026, C.strap, { round: 0.003, taper: 1, edge: C.strapLo });   // the loose end of a belt, down over her left thigh
    }
    const SK = [[1.545, 0.085, 0.075, 0.088, 0], [1.52, 0.128, 0.09, 0.102, 0], [1.49, 0.178, 0.102, 0.122, 0], [1.42, 0.198, 0.1, 0.15, 0], [1.25, 0.204, 0.11, 0.156, 0], [1.1, 0.196, 0.14, 0.158, 0.05], [1.0, 0.222, 0.165, 0.172, 0.4], [0.9, 0.24, 0.18, 0.192, 0.85], [0.76, 0.262, 0.195, 0.22, 1], [0.6, 0.29, 0.206, 0.252, 1], [0.42, 0.325, 0.22, 0.292, 1], [0.12, 0.375, 0.24, 0.35, 1]], cloak = hang(SK, 0.03);
    { const OPT = [[1.545, 1.0], [1.49, 1.3], [1.42, 1.72], [1.25, 1.95], [1.1, 1.8], [0.8, 1.55], [0.5, 1.42], [0.12, 1.35]], OP = y => curve(OPT, y)[0], NK = LITE ? 26 : 46, KY = LITE ? [0, 0.02, 0.05, 0.13, 0.26, 0.4, 0.56, 0.72, 0.86, 1] : [0, 0.02, 0.045, 0.1, 0.19, 0.29, 0.4, 0.52, 0.64, 0.76, 0.88, 1], cut = ragged(0.3, 0.11, 830), hem = j => cut(j) + 0.1 * sm(0.12, 0, Math.min(j, NK - j) / NK);
      const cl = (o, rows) => rows.map(k => Array.from({ length: NK + 1 }, (_, j) => { const y = mix(1.545, hem(j), k); return cloak(y, mix(OP(y), TAU - OP(y), j / NK), o); }));
      grid('cloak', cl(0, KY), (i, j) => { const k = KY[i], fd = 0.5 + 0.5 * Math.sin(j / NK * 7 * TAU + 0.6), e = Math.min(j, NK - j) / NK; return col(C.cloak).multiplyScalar(1 + 0.3 * fd).lerp(col(C.purple).lerp(col(C.purpleHi), fd * 0.6), clamp(0.85 * sm(0.55, 1.05, k + 0.5 * (fd - 0.5)) + 0.8 * sm(0.06, 0, e) * sm(0.1, 0.4, k))); }); grid('cloakIn', cl(-0.015, KY.filter((_, i) => LITE || i % 2 === 0 || i === KY.length - 1)), (i, j) => tone(C.purple, 0.75 + 0.3 * (j % 2))); }

    // ---- the arms ----
    for (const [sd, s] of [['L', 1], ['R', -1]]) {
        const up = arms[sd].upper, fo = arms[sd].fore, uw = [[up, 1]], fw = [[fo, 1]], ARM = facesOf(v => /^arms\./.test(tagOf(v)) && bp.getX(v) * s > 0), UY = at(up).y, FY = at(fo).y, fa = s * PI / 2, M = LITE ? 14 : 22;
        const o0 = at(up, -s * 0.01, -0.03, 0), sh = (el, a, off) => { const d = V3(s * Math.cos(el) * Math.cos(a), Math.sin(el) * Math.cos(a), Math.sin(a)), h = clamp(cast(ARM, o0, d)?.r ?? 0.066, 0.06, 0.078); return { p: o0.clone().addScaledVector(d, h + off), w: [[up, 0.72], [spine, 0.28]] }; };
        // the cloak drawn over the shoulder, falling loose round the arm, its lining showing at the torn edge
        const AU = limbSurf(ARM, [UY - 0.02, UY - 0.06, UY - 0.1, UY - 0.15, UY - 0.2, UY - 0.25], uw, { top: 0.075 }), low = sd === 'L' ? -0.2 : -0.135;
        grid(`cap${sd}`, [2.5, 2.0, 1.5, 1.0, 0.5, 0].map(e => Array.from({ length: 11 }, (_, j) => sh(e, mix(-1.45, 1.45, j / 10), mix(0.015, 0.012, sm(1.2, 0, e))))), (i, j) => tone(C.cloak, 1.05 + 0.2 * Math.sin(j * 1.5)));
        for (const [q, o, k1] of [['drp', 0, 1], ['drpI', -0.004, 0]]) grid(`${q}${sd}`, (k1 ? [0, 0.4, 0.75, 1] : [0.6, 1]).map(k => Array.from({ length: M }, (_, j) => { const a = j / M * TAU, y = UY + mix(-0.028, low + 0.03 * tooth(j, 500 + s) - 0.03 * Math.max(0, Math.cos(a - fa)), k); return AU(y, a, 0.011 + 0.02 * k + 0.004 * Math.sin(j * 1.5) * k + o); })), (i, j) => (k1 ? col(C.cloak).multiplyScalar(1.05 + 0.25 * Math.sin(j * 1.5)).lerp(col(C.purple), i === 3 ? 0.75 : i === 2 ? 0.2 : 0) : col(C.purple)), { closed: true });
        const FS = limbSurf(ARM, [FY + 0.02, FY - 0.02, FY - 0.06, FY - 0.1, FY - 0.14, FY - 0.18, FY - 0.22, FY - 0.26], fw, { top: 0.066 }), fc = y => FS(y, 0).p.lerp(FS(y, PI).p, 0.5), oF = p => { const c = fc(p.y); return V3(p.x - c.x, 0, p.z - c.z).normalize(); };
        if (sd === 'L') {   // a leather plate in two steps on the shoulder; the forearm wound in cloth
            [[2.2, 1.0, 1.15, 0.03], [1.25, 0.3, 1.12, 0.024]].forEach(([e0, e1, wa, off], i) => { const m = LITE ? 6 : 8, row = (k, o) => Array.from({ length: m + 1 }, (_, j) => { const a = mix(-wa, wa, j / m), pt = 0.12 * Math.cos(a / wa * PI / 2); return sh(mix(e0, e1, k) - pt * k, a, off + o + 0.008 * k * k); });
                grid(`pl${i}`, [[0, 0], [0.4, 0.004], [0.9, 0.006]].map(([k, o]) => row(k, o)), (r, j) => tone(C.leather, j === m / 2 ? 1.3 : j < m / 2 ? 1.12 : 0.92)); grid(`plR${i}`, [[0.88, 0.0075], [0.93, 0.011], [1.0, 0.01], [1.01, 0.002]].map(([k, o]) => row(k, o)), r => tone(C.leatherHi, [0.7, 1.15, 1, 0.5][r])); for (const u of [-0.8, 0.8]) { const q = sh(mix(e0, e1, 0.72), u * wa, off + 0.012); stud(`pls${i}${u}`, q.p, q.p.clone().sub(o0).normalize(), q.w, 0.006); } });
            grid('wr', [[0.012, 0.002], [0.006, 0.009], [-0.06, 0.006], [-0.12, 0.007], [-0.18, 0.005], [-0.245, 0.007], [-0.25, 0.001]].map(([y, o]) => Array.from({ length: M }, (_, j) => FS(FY + y, j / M * TAU, o))), (i, j) => tone(C.wrap, 0.85 + 0.12 * Math.sin(i * 2.3 + j)), { closed: true });
            for (let i = 0; i < 5; i++) { const y0 = -0.035 - i * 0.043, d = (i % 2 ? -1 : 1) * 0.02; trace(`wb${i}`, Array.from({ length: M + 1 }, (_, j) => { const a = j / M * TAU; return FS(FY + y0 + d * Math.cos(a - 1.2), a, 0.0085); }), oF, 0.021, i % 2 ? C.strap : tone(C.wrap, 1.12), { round: 0.0025, taper: 1 }); }
            const q = FS(FY - 0.235, fa, 0.012); trace('wend', [0, 0.4, 0.75, 1].map(k => ({ p: q.p.clone().add(V3(0.012 * k, -0.07 * k, 0.012 * Math.sin(k * 5))), w: fw })), oF, 0.014, C.cream, { taper: 0.2 });
        } else {   // the gauntlet: dark, a leather bracer strapped over it, flared at the elbow
            grid('br', [[-0.014, 0.004], [-0.018, 0.015], [-0.06, 0.009], [-0.12, 0.007], [-0.18, 0.006], [-0.236, 0.007], [-0.24, 0.001]].map(([y, o], i) => Array.from({ length: M }, (_, j) => { const a = j / M * TAU; return FS(FY + y + (i < 2 ? 0.022 * Math.max(0, Math.cos(a - fa)) : 0), a, o); })), (i, j) => tone(C.leatherLo, i < 2 ? 1.3 : 1.05), { closed: true });
            for (const [i, y] of [[0, -0.07], [1, -0.115], [2, -0.16], [3, -0.205]]) trace(`bs${i}`, Array.from({ length: M + 1 }, (_, j) => FS(FY + y, j / M * TAU, 0.009)), oF, 0.017, i % 2 ? C.strap : C.char, { round: 0.0025, taper: 1 });
        }
    }
    {   // the clasp on her left collarbone that holds the cloak: leather, a gold flower with a blue stone
        const q = soft(1.452, 0.62, 0.033), f = axial(q.p).add(V3(0, 0.35, 0)).normalize(), x = V3(f.z, 0, -f.x).normalize(), u = f.clone().cross(x).normalize(), R = (n0, r, h, tw = 0) => Array.from({ length: n0 }, (_, i) => { const a = i / n0 * TAU + tw; return { p: q.p.clone().addScaledVector(x, Math.cos(a) * r).addScaledVector(u, Math.sin(a) * r).addScaledVector(f, h), w: sw1 }; });
        grid('clA', [R(6, 0.03, -0.01), R(6, 0.028, 0.004), R(6, 0.02, 0.009), R(6, 0, 0.009)], i => tone(C.leatherHi, [0.6, 1.1, 0.95, 0.9][i]), { closed: true }); grid('clB', [R(12, 0.0165, 0.009), Array.from({ length: 12 }, (_, i) => R(12, i % 2 ? 0.0125 : 0.018, 0.0125)[i]), R(12, 0.0075, 0.0145)], i => tone(C.gold, [0.6, 1.1, 0.8][i]), { closed: true }); grid('clC', [R(6, 0.0078, 0.0135), R(6, 0.005, 0.0185), R(6, 0, 0.0195)], i => tone(C.gem, [0.6, 1, 1.4][i]), { closed: true });
        for (const s of [-1, 1]) { const T = s > 0 ? [0.72, 1.15] : [-1.2, -0.92]; for (const [n0, a0, a1, c, o, y1] of [['lapA', T[0], T[1], C.cloak, 0.041, 1.2], ['lapB', s > 0 ? T[0] - 0.13 : T[1] - 0.02, s > 0 ? T[0] + 0.04 : T[1] + 0.13, C.purpleHi, 0.037, 1.235]]) grid(`${n0}${s}`, [0, 0.33, 0.66, 1].map(k => [0, 0.33, 0.66, 1].map((v, j) => { const w = mix(0.75, 1, k), t = mix(a0, a1, 0.5 + (v - 0.5) * w), q2 = soft(mix(1.462, y1 + 0.03 * tooth(j, 900 + s), k), t, o - 0.008 * k); q2.w = sw1; return q2; })), (i, j) => tone(c, 0.95 + 0.25 * (j % 2))); }   // the cloak's fronts turned back, purple inside
    }

    // ---- the thigh boots: a cuff, a strap and ring, folds; a studded cuff under the knee; laced shafts, heels ----
    for (const [sd, s] of [['L', 1], ['R', -1]]) {
        const th = legs[sd].thigh, sn = legs[sd].shin, LEG = facesOf(v => /^legs\./.test(tagOf(v)) && bp.getX(v) * s > 0), tw = [[th, 1]], sw = [[sn, 1]], KN = at(sn).y, M = LITE ? 14 : 20, TS = limbSurf(LEG, [0.8, 0.76, 0.72, 0.68, 0.64, 0.6, 0.56, 0.53], tw, { top: 0.1 }), SS = limbSurf(LEG, [KN + 0.05, KN + 0.02, KN - 0.02, KN - 0.06, KN - 0.12, KN - 0.18, KN - 0.24, KN - 0.3, KN - 0.36, KN - 0.4], sw, { top: 0.08 });
        const ctr = S0 => y => S0(y, 0).p.lerp(S0(y, PI).p, 0.5), tc = ctr(TS), sc = ctr(SS), oT = p => { const c = tc(p.y); return V3(p.x - c.x, 0, p.z - c.z).normalize(); }, oS = p => { const c = sc(p.y); return V3(p.x - c.x, 0, p.z - c.z).normalize(); };
        grid(`tb${sd}`, [[0.752, 0.002], [0.756, 0.0105], [0.72, 0.0085], [0.712, 0.0055], [0.67, 0.006], [0.63, 0.0095], [0.6, 0.0055], [0.57, 0.0105], [0.545, 0.006]].map(([y, o], i) => Array.from({ length: M }, (_, j) => { const a = j / M * TAU; return TS(y + (i < 3 ? 0.014 * Math.cos(a - s * 0.9) : 0.005 * Math.sin(a * 2 + i)), a, o); })), (i, j) => tone(i < 3 ? C.bootHi : C.boot, i === 0 ? 0.6 : i === 3 ? 0.7 : 1 + 0.12 * Math.sin(i * 2.4 + j * 0.9)), { closed: true });
        trace(`bt${sd}a`, Array.from({ length: M + 1 }, (_, j) => TS(0.665, j / M * TAU, 0.0085)), oT, 0.024, C.strap, { round: 0.0025, taper: 1 });
        { const q = TS(0.665, s * 0.15, 0.0145), f = oT(q.p), x = V3(f.z, 0, -f.x); hoop(`br${sd}`, q.p, x, V3(0, 1, 0), f, 0.0175, tw, C.silver, 0.22); for (const [i, dx, y1] of [[0, -0.55, 0.735], [1, 0.55, 0.735], [2, -0.4, 0.585], [3, 0.4, 0.585]]) trace(`bx${sd}${i}`, [0, 0.5, 1].map(k => TS(mix(0.665 + Math.sign(y1 - 0.665) * 0.014, y1, k), s * 0.15 + dx * k, 0.0095)), oT, 0.012, C.strapLo, { round: 0.002, taper: 0.8 }); }
        // over the knee, on both bones; then the shaft
        grid(`kn${sd}`, [[0.062, 0.0075, 0.2], [0.03, 0.0105, 0.42], [0.0, 0.0085, 0.6], [-0.035, 0.011, 0.85], [-0.07, 0.008, 1]].map(([y, o, k]) => Array.from({ length: M }, (_, j) => SS(Math.min(KN + y, KN + 0.05), j / M * TAU, o, [[sn, k], [th, 1 - k]].filter(([, w]) => w > 1e-3))).map(q => (y > 0.05 ? { ...q, p: q.p.setY(KN + y) } : q))), (i, j) => tone(C.boot, 0.95 + 0.14 * Math.sin(i * 2.6 + j)), { closed: true });
        grid(`sf${sd}`, [[-0.085, 0.006], [-0.13, 0.0065], [-0.2, 0.005], [-0.27, 0.0045], [-0.33, 0.006], [-0.36, 0.0095], [-0.39, 0.006], [-0.4, 0.001]].map(([y, o], i) => Array.from({ length: M }, (_, j) => SS(KN + y, j / M * TAU, o))), (i, j) => { const a = j / M * TAU, A = Math.abs(a > PI ? a - TAU : a); return tone(A < 0.35 ? C.bootHi : C.boot, 0.95 + 0.08 * Math.sin(i * 1.9 + j)); }, { closed: true });
        { const cu = (k, o) => Array.from({ length: M + 1 }, (_, j) => { const a = j / M * TAU, f = Math.pow(Math.max(0, Math.cos(a)), 3); return SS(KN - 0.055 - k * (0.062 + 0.034 * f), a, 0.011 + 0.012 * k + o); }); grid(`cu${sd}`, [cu(0, -0.006), cu(0.02, 0.002), cu(0.5, 0.001), cu(1, 0.002), cu(1.02, -0.007)], i => tone(C.bootHi, [0.6, 1.2, 1.0, 1.08, 0.55][i])); for (const a of LITE ? [-0.7, 0.7] : [-1.3, -0.75, 0.75, 1.3]) { const q = SS(KN - 0.108, a, 0.0245); stud(`cs${sd}${a}`, q.p, oS(q.p), sw); } }
        for (const e of [-1, 1]) for (let i = 0; i < (LITE ? 4 : 7); i++) { const q = SS(KN - 0.165 - i * (LITE ? 0.052 : 0.03), e * 0.42, 0.0068); stud(`st${sd}${e}${i}`, q.p, oS(q.p), sw, 0.0036); }
        const ft = at(sn).setY(0), W = o => (LITE ? 6 : 8), arch = (nm, z0, z1, h0, h1, wd, k) => { const m = W(), R = (q, o) => Array.from({ length: m + 1 }, (_, j) => { const a = mix(-1.45, 1.45, j / m), e = Math.cos(a); return { p: V3(ft.x + Math.sin(a) * (wd * (1 - 0.22 * q) + o), Math.max(0.018, mix(h0, h1, q) * (0.3 + 0.7 * e) + o), ft.z + mix(z0, z1, q) + 0.016 * e * q), w: sw }; }); grid(nm, [R(0, 0.002), R(0.5, 0.004), R(0.95, 0.005), R(1, 0.001)], (r, j) => tone(k, r === 3 ? 0.6 : 1 + 0.12 * (j % 2))); };
        arch(`ft${sd}0`, -0.03, 0.06, 0.135, 0.085, 0.041, C.bootHi); arch(`ft${sd}1`, 0.045, 0.1, 0.09, 0.06, 0.041, C.boot);
        box(`hl${sd}`, V3(ft.x, 0.012, ft.z - 0.045), V3(0.026, 0, 0), V3(0, 0, 0.022), V3(0, 0.013, 0), C.leatherLo, sw);
    }

    // ---- one mesh; what the clothes and the head hide taken away ----
    const torsoV = new Set(facesOf(v => /^torso\./.test(tagOf(v))));
    { const hb = B.indexOf(head); dropFaces(mesh, v => { let w = 0; for (let q = 0; q < 4; q++) if (bi.getComponent(v, q) === hb) w += bw.getComponent(v, q); const y = bp.getY(v), x = Math.abs(bp.getX(v)), t = torsoV.has(v - v % 3); return w > 0.35 || y > 1.54 || (t && y > 1.05 && y < 1.385) || (t && y > 1.5 && x < 0.1) || (y > 0.14 && y < 0.4 && x > 0.02); }); }
    K.finish([...B, back, flapL, flapR, ...chain], 'anya_rebel');
    let tail = 0;
    return { ...body0, skull: SKULL, hipOut: 0.05, armOut: 0.11, chains: [...(body0.chains ?? []), { bones: chain, tip: V3(0, -LEN.at(-1), 0), thick: 0.16 }],
        late({ t, dt = 0.016, amp = 0, run = 0, jog = 0, air = 0, hips: hp, swim = 0, fall = 0, seated }) {   // the cloak and the skirt hang and trail, clear of the leg behind; their fronts part for the knees
            const hx = hp.rotation.x, tL = legs.L.thigh.rotation.x, tR = legs.R.thigh.rotation.x, wave = Math.sin(t * 2.7) * 0.022 + Math.sin(t * 8.4) * 0.03 * jog, trail = 0.06 * amp + 0.17 * jog + 0.21 * run + 0.25 * air + 0.55 * fall + 0.5 * swim, behind = Math.max(tL, tR);
            const clear = L => { const a = hx + L.thigh.rotation.x, b = a + L.shin.rotation.x, kz = 0.45 * Math.sin(a), ky = 0.14 + 0.45 * Math.cos(a), fz = kz + 0.4 * Math.sin(b), fy = ky + 0.4 * Math.cos(b); return Math.max(0, Math.atan2(kz + 0.07, ky) - 0.24, fz > 0 ? Math.atan2(fz + 0.09, fy) - 0.29 : 0); }, cL = jog * clear(legs.L), cR = jog * clear(legs.R);
            tail += (Math.min(0.95, Math.max(cL, cR)) - tail) * (1 - Math.exp(-dt * 16));
            back.rotation.x = seated ? 0.12 : Math.max(trail + wave - hx * 0.75 * (1 - swim), behind * 0.62 + 0.02, tail, -hx * 0.18);
            for (const [f, a, sd, c] of [[flapL, tL, 1, cL], [flapR, tR, -1, cR]]) { const up = Math.max(0, -a - Math.max(0, hx) * 0.4); f.rotation.x = seated ? -0.45 : Math.max(-0.35, Math.min(0.62, trail * 0.6 + wave - hx * 0.6 * (1 - swim) + (a > 0 ? a * 0.4 : a * 0.3)), 0.75 * c); f.rotation.z = sd * (seated ? 0.62 : Math.min(0.6, 0.03 + up * 0.4 + 0.4 * fall + 0.12 * air)); }
        } };
}
