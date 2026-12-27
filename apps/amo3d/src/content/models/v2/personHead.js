// A sculpted head for everyone (2026-12-27, the user: "craft each actor with specific face and traits"): one head on the
// face kit, shaped by a few traits (look.face.sculpt — all optional, 0 = the plain face of that sex), with its hair, its
// beard and its age, set on any body in any clothes. The heroes keep heads of their own (eldrin_new, …_rebel_new).
//   w face width · len the lower face's length · jaw its width · chin square (+) or pointed (−) · chinF forward · neck its width ·
//   dbl a double chin (0–1) · cheek cheekbones · hollow cheeks (+) or full (−) · brow the ridge · browT, browA the brows' thickness, slant ·
//   nose size · noseL long · noseW wide · hump · bulb · mouth width · lips fullness · mouthY · smile · eye size · eyeX apart · eyeT slant ·
//   hood heavy lids · ear size · ruddy · age 0–3 · kid 0–1 · freckles
import * as THREE from 'three';
import { LITE } from '../../../engine/lib.js';
import { sculptKit, dropFaces, V3, col, clamp, sm, mix, PI, TAU, rnd, curve, headPt } from './kit.js';
import { sculptFace, hairChain } from './face.js';

const MH = [[0.126, 0.0038, 0, -0.022, 0, 2, 0], [0.121, 0.0304, 0.036, -0.062, 0, 2, 0], [0.108, 0.0532, 0.066, -0.091, 0, 2.05, 0], [0.085, 0.0703, 0.09, -0.109, 0, 2.15, 0], [0.055, 0.0784, 0.102, -0.118, 0, 2.3, 0], [0.025, 0.0808, 0.107, -0.119, 0, 2.35, 0],
    [0, 0.0808, 0.105, -0.115, 0, 2.35, 0], [-0.03, 0.0798, 0.103, -0.106, 0, 2.25, 0], [-0.06, 0.0757, 0.101, -0.094, 0, 2.2, 0], [-0.08, 0.072, 0.1, -0.083, 0.002, 2.15, 0], [-0.1, 0.0682, 0.099, -0.0745, 0.009, 2.08, 0], [-0.117, 0.0652, 0.0965, -0.0695, 0.018, 2, 0],
    [-0.129, 0.0625, 0.0915, -0.0675, 0.0265, 1.95, 0], [-0.1365, 0.0597, 0.083, -0.067, 0.032, 1.92, 0], [-0.141, 0.0572, 0.069, -0.067, 0.036, 1.92, 0.003], [-0.145, 0.0568, 0.052, -0.0675, 0.039, 2, 0.01], [-0.15, 0.0556, 0.042, -0.068, 0.036, 2, 0.016], [-0.158, 0.0556, 0.038, -0.0685, 0.028, 2, 0.012], [-0.175, 0.0565, 0.037, -0.07, 0.013, 2, 0.002], [-0.215, 0.0685, 0.029, -0.081, 0, 2, 0], [-0.255, 0.1, 0.012, -0.098, 0, 2, 0]];
const FH = [[0.12, 0.0035, 0, -0.02, 0, 2, 0], [0.115, 0.029, 0.0345, -0.058, 0, 2, 0], [0.103, 0.0498, 0.0625, -0.086, 0, 2.02, 0], [0.081, 0.0645, 0.0845, -0.103, 0, 2.05, 0], [0.052, 0.0718, 0.0957, -0.111, 0, 2.12, 0], [0.024, 0.0738, 0.099, -0.112, 0, 2.18, 0],
    [0, 0.0734, 0.0972, -0.108, 0, 2.18, 0], [-0.028, 0.0706, 0.0955, -0.1, 0, 2.1, 0], [-0.05, 0.0662, 0.0943, -0.089, 0, 2.05, 0], [-0.07, 0.0606, 0.093, -0.0775, 0.003, 1.95, 0], [-0.088, 0.056, 0.0915, -0.069, 0.011, 1.86, 0], [-0.103, 0.0522, 0.089, -0.0645, 0.0193, 1.74, 0],
    [-0.114, 0.0488, 0.0848, -0.0625, 0.0265, 1.68, 0], [-0.1205, 0.0462, 0.0775, -0.062, 0.0315, 1.67, 0], [-0.1245, 0.0442, 0.0658, -0.0615, 0.0355, 1.7, 0.003], [-0.128, 0.0424, 0.0478, -0.0615, 0.038, 1.85, 0.01], [-0.1325, 0.042, 0.0358, -0.0615, 0.035, 2, 0.016], [-0.14, 0.0424, 0.0322, -0.062, 0.026, 2, 0.012], [-0.16, 0.0434, 0.0306, -0.064, 0.0118, 2, 0.002], [-0.21, 0.0565, 0.023, -0.077, 0, 2, 0], [-0.25, 0.09, 0.006, -0.093, 0, 2, 0]];
const ROW_M = [0.126, 0.121, 0.108, 0.085, 0.062, 0.042, 0.03, 0.02, 0.01, 0, -0.01, -0.021, -0.031, -0.0405, -0.0475, -0.054, -0.062, -0.0695, -0.0745, -0.0785, -0.0818, -0.0855, -0.0905, -0.097, -0.106, -0.117, -0.129, -0.1365, -0.141, -0.145, -0.15, -0.158, -0.175, -0.215, -0.255];
const ROW_F = [0.12, 0.115, 0.103, 0.081, 0.058, 0.039, 0.028, 0.019, 0.0095, 0, -0.0095, -0.02, -0.029, -0.037, -0.0435, -0.0495, -0.057, -0.064, -0.069, -0.0726, -0.0762, -0.08, -0.0845, -0.09, -0.098, -0.106, -0.114, -0.1205, -0.1245, -0.128, -0.1325, -0.14, -0.16, -0.21, -0.25];
const DET = LITE ? { FR: [0, 0.11, 0.25, 0.43, 0.63, 0.83, 1], BK: [0.6, 0], thin: true } : { FR: [0, 0.06, 0.13, 0.21, 0.31, 0.44, 0.58, 0.73, 0.88, 1], BK: [0.75, 0.35, 0] };
const G = (x, y, cx, cy, sx, sy, a) => a * Math.exp(-(((Math.abs(x) - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);

/** Traits drawn from a seed: no two passers-by alike, nobody a caricature. */
export function traitsFor(seed, { female = false, kid = false, elder = false, fat = 0, thin = 0 } = {}) {
    const r = k => rnd(seed % 9973 + k * 17.3) * 2 - 1, soft = kid ? 0.35 : female ? 0.75 : 1;
    const T = { w: 0.05 * r(1), len: 0.09 * r(2), jaw: 0.08 * r(3), chin: 0.14 * r(4), chinF: 0.004 * r(5), cheek: 0.5 * r(6), hollow: 0.45 * r(7), brow: 0.5 * r(8), browT: 0.3 * r(9), browA: 0.08 * r(10), nose: 0.28 * r(11), noseL: 0.12 * r(12), noseW: 0.3 * r(13), hump: 0.6 * r(14) - 0.15, bulb: 0.6 * r(15) - 0.1, mouth: 0.14 * r(16), lips: 0.3 * r(17), eye: 0.09 * r(18), eyeX: 0.0018 * r(19), eyeT: 0.0018 * r(20), hood: 0.3 * Math.max(0, r(21)), ear: 0.14 * r(22), ruddy: 0.3 + 0.3 * r(23), smile: 0.5 * r(24) };
    for (const k of Object.keys(T)) T[k] = +(T[k] * soft).toFixed(4);
    return { ...T, ...bodyFace({ kid, elder, fat, thin }, T) };
}
/** What the body and its years do to a face. */
function bodyFace({ kid, elder, fat, thin }, T = {}) {
    const o = {};
    if (fat) { o.jaw = (T.jaw ?? 0) * 0.5 + 0.2 * fat; o.w = (T.w ?? 0) * 0.6 + 0.075 * fat; o.hollow = -1.2 * fat; o.dbl = fat; o.neck = 0.3 * fat; o.cheek = 0.2; }
    if (thin) { o.hollow = 0.9 * thin; o.jaw = (T.jaw ?? 0) - 0.05; o.neck = -0.08; o.cheek = 0.5; }
    if (elder) { o.age = 3; o.hollow = (o.hollow ?? 0) + (fat ? 0.2 : 0.6); o.nose = (T.nose ?? 0) + 0.15; o.ear = 0.18 + (T.ear ?? 0); o.hood = 0.5; o.lips = -0.35; o.browT = (T.browT ?? 0) + 0.1; }
    if (kid) { o.kid = 1; o.hollow = -1.3 - (fat ? 0.7 : 0); if (fat) o.dbl = 0.5; }
    return o;
}
export const bodyTraits = look => { const s = look?.body?.shape ?? '', p = look?.body?.preset ?? ''; return { female: /female/.test(p), kid: /child/.test(p), elder: /elder/.test(p) || /elder/.test(s), fat: /fat/.test(s) ? 1 : 0, thin: /skinny/.test(s) ? 1 : 0 }; };

export function wearPersonHead(ctx, body0, { covered = false, peek = false } = {}) {
    const { root, look, spine, head, arms, preset: PR } = ctx, B0 = bodyTraits(look), F_ = B0.female;
    const T = { w: 0, len: 0, jaw: 0, chin: 0, chinF: 0, cheek: 0, hollow: 0, brow: 0, browT: 0, browA: 0, nose: 0, noseL: 0, noseW: 0, hump: 0, bulb: 0, mouth: 0, lips: 0, mouthY: 0, eye: 0, eyeX: 0, eyeT: 0, hood: 0, ear: 0, ruddy: 0.3, smile: 0, age: 0, kid: 0, dbl: 0, neck: 0, freckles: 0, ...bodyFace(B0), ...look.face.sculpt };
    const kid = T.kid, skin = look.body.skin, H = look.body.height * PR.height, W = look.body.width * PR.width, k = B0.kid ? mix(0.9, 0.98, clamp((H - 0.66) / 0.2)) : 0.985 * mix(1, H / (F_ ? 0.97 : 1), 0.45), race = look.body.race ?? 'human', elven = !!T.elven || ['aurorian', 'nythorian', 'fallen_aurorian'].includes(race);
    const STY0 = look.hair?.style ?? 'short', STY = peek && ['topknot', 'top_tail', 'mohawk', 'crown_braid', 'undercut', 'tousled', 'messy', 'ponytail'].includes(STY0) ? 'short' : STY0, HC = look.hair?.color ?? '#3a2418', bald = (covered && !peek) || STY === 'bald' || STY === 'none', C = { skin, hair: HC, hairHi: `#${col(HC).lerp(col('#e8cfa8'), 0.09).getHexString()}` };
    const { mesh } = body0;
    for (const o of [...root.children]) if (o.isSkinnedMesh && o !== mesh && (o.skeleton.bones.length === 1 && o.skeleton.bones[0] === head)) { root.remove(o); o.geometry.dispose(); }   /* (the base's drawn eyes, brows and mouth) */
    for (const s of ['L', 'R']) for (const g of [arms[s].upper, arms[s].fore]) g.userData.kitLimb = true;
    const K0 = sculptKit({ root, mesh, spine }), H0 = K0.at(head), EY = H0.y + 0.17, HZ = H0.z + 0.004, OY = H0.y - (B0.kid ? 0.034 : F_ ? 0.026 : 0.014) - 0.012 * B0.fat, hw = [[head, 1]];
    // everything is shaped at a grown-up's size, then brought to this head's (k) round its joint
    const grid = (name, P, colour, o) => { const cf = typeof colour === 'function' ? colour : (c => () => c)(col(colour)), raw = P.map(r => r.map(q => q.p.clone())); for (const r of P) for (const q of r) if (!q.k) { q.k = 1; q.p = V3(q.p.x * k, OY + (q.p.y - H0.y) * k, H0.z + (q.p.z - H0.z) * k); } K0.grid(name, P, (i, j) => cf(i, j, raw[i][j]), o); };
    const K = { ...K0, grid };

    // ---- the shape: the table and what lies on it, by the traits ----
    const len = 1 + T.len * 0.9 - 0.2 * kid, crown = 1 + 0.09 * kid, Y = y => (y > 0 ? y * crown : y > -0.05 ? y : -0.05 + (y + 0.05) * len), inv = y => (y > 0 ? y / crown : y > -0.05 ? y : -0.05 + (y + 0.05) / len);
    const jawK = y => sm(-0.035, -0.095, y) * (1 - sm(-0.15, -0.2, y)), under = y => sm(F_ ? -0.1195 : -0.1355, F_ ? -0.13 : -0.147, y);
    const HEAD = (F_ ? FH : MH).map(([y, w, f, b, rise, n, up]) => { const j = jawK(y), u = under(y), d = T.dbl * u * (1 - 0.35 * sm(-0.17, -0.21, y)); return [Y(y), w * (1 + T.w + 0.045 * kid - 0.1 * kid * sm(-0.14, -0.17, y) + (T.jaw - 0.07 * kid * !F_) * j - 0.03 * T.hollow * Math.exp(-(((y + 0.07) / 0.022) ** 2)) + 0.016 * T.cheek * Math.exp(-(((y + 0.028) / 0.02) ** 2))) * (1 + T.neck * sm(-0.115, -0.215, y)) + d * 0.004,
        f + T.chinF * sm(-0.085, -0.105, y) * (1 - u) + d * 0.026 + 0.022 * T.dbl * sm(-0.17, -0.215, y) - 0.004 * kid * sm(-0.05, -0.1, y) * (1 - u), b * (1 + 0.03 * kid * (y > -0.02)) - 0.024 * T.neck * sm(-0.1, -0.2, y), rise * len * (1 - 0.45 * T.dbl * u), n + T.chin * sm(-0.085, -0.11, y) * (1 - u) + 0.12 * T.dbl * j, up * (1 - 0.55 * T.dbl)]; });
    let ROWS = (F_ ? ROW_F : ROW_M).map(Y); if (DET.thin) { const drop = new Set([1, 5, 7, 10, 12, 16, 18, 22, 28]); ROWS = ROWS.filter((_, i) => !drop.has(i)); }
    const nl = (F_ ? 0.056 : 0.063) * (1 + T.noseL) * (1 - 0.14 * kid), nb = (F_ ? 0.013 : 0.016), nt = nb - nl, nk = (1 + T.nose) * (1 - 0.5 * kid), nw = (1 + T.noseW) * (1 + 0.1 * kid), mY0 = (F_ ? -0.0762 : -0.0818) + T.mouthY, soft = F_ ? 0.6 : 1, brow = Math.max(0.1, soft * (1 + T.brow) * (1 - 0.7 * kid)), age = T.age;
    const relief = (x, yy) => {
        const y = inv(yy); let d = G(x, y, 0.039, 0.0205, 0.026, 0.009, 0.0055 * brow) + G(x, y, 0, 0.017, 0.014, 0.012, 0.0033 * brow);
        d += G(x, y, 0.0375 + T.eyeX, -0.0015, 0.0195, 0.0135, -0.0092 - 0.0016 * (age > 1) + 0.0022 * kid) + G(x, y, 0.0188, 0, 0.0078, 0.0128, -0.0055);
        d += G(x, y, 0.055 * (F_ ? 0.94 : 1), -0.0305, 0.02, 0.0138, 0.005 + 0.003 * T.cheek + 0.001 * age) + G(x, y, 0.05, -0.069, 0.018, 0.021, -0.0032 - 0.0045 * T.hollow);
        const t = clamp((nb - y) / nl), tip = y < nt ? Math.exp(-(((y - nt) / 0.0082) ** 2)) : 1;
        d += ((F_ ? 0.0056 : 0.0068) + (F_ ? 0.0165 : 0.0208) * nk * Math.pow(t, 1.15)) * tip * Math.exp(-((x / ((F_ ? 0.0062 : 0.008) * (0.75 + 0.25 * nw) + 0.0038 * nw * t)) ** 2)) * sm(0.034, 0.011, y);
        d += G(x, y, 0, nb - nl * 0.45, 0.0075, 0.012, 0.0042 * T.hump) + G(x, y, 0, nt + 0.002, 0.0105 * nw, 0.0078, 0.0036 * Math.max(0, T.bulb));
        d += G(x, y, (F_ ? 0.0108 : 0.0142) * nw, nt - 0.0014, 0.0058, 0.0062, (F_ ? 0.0062 : 0.0086) * (0.75 + 0.25 * nk));
        const my = mY0, mw = 1 + T.mouth, lp = 1 + T.lips; d += G(x, y, 0, my + 0.003, 0.031 * mw, 0.0195, 0.0044) + G(x, y, 0.006, my + 0.0072, 0.0145 * mw, 0.0046, 0.0036 * lp) + G(x, y, 0, my - 0.0075, 0.018 * mw, 0.0062, 0.0052 * lp) + G(x, y, 0, my, 0.024 * mw, 0.0018, -0.0034);
        d += G(x, y, 0, my - 0.0205, 0.021, 0.0068, -0.0022) + G(x, y, 0, F_ ? -0.109 : -0.12, F_ ? 0.0175 : 0.0255, 0.012, (F_ ? 0.0054 : 0.0066) * (1 - 0.35 * kid));
        if (age > 1) { const fx = 0.024 + (nt - y) * 0.42; if (y < nt + 0.004 && y > my - 0.012) d += 0.0022 * Math.exp(-(((Math.abs(x) - fx - 0.006) / 0.005) ** 2)) - 0.0008 * Math.exp(-(((Math.abs(x) - fx) / 0.006) ** 2)); d += G(x, y, 0.047, F_ ? -0.097 : -0.107, 0.012, 0.012, 0.0032); d += G(x, y, 0.036, -0.0155, 0.014, 0.004, 0.0018); }   // the folds, the jowls, the bags
        return d;
    };
    const BEARD = F_ || kid ? 'none' : (look.facialHair?.style ?? 'none'), BC = look.facialHair?.color ?? HC, warm = col('#c0604e'), hasHair = !bald;
    const shadow = BEARD === 'stubble' ? 0.34 : BEARD !== 'none' ? 0.5 : 0;
    const skinTone = (x, yy, z) => {
        const y = inv(yy), c = col(skin), ax = Math.abs(x), front = sm(0, 0.05, z), g = (cx, cy, sx, sy) => Math.exp(-(((ax - cx) / sx) ** 2) - ((y - cy) / sy) ** 2), ru = T.ruddy + 0.25 * kid;
        c.lerp(warm, (0.22 * ru + 0.03) * g(0.047, -0.034, 0.02, 0.016) + (0.2 * ru) * g(0, nt + 0.002, 0.012, 0.01)); c.multiplyScalar(1 - (0.14 + 0.05 * age) * g(0.036, -0.002, 0.021, 0.013) * front);
        if (ax < 0.013 && y < nt - 0.0035 && y > nt - 0.007 && z > 0.083) c.multiplyScalar(0.7);
        if (shadow) { const line = ax < 0.034 ? (BEARD === 'moustache' ? 9 : -0.058) : mix(-0.066, -0.02, sm(0.034, 0.076, ax)); let m = y < line && y > -0.16 ? 1 : 0; if (BEARD === 'moustache' || BEARD === 'long_moustache') m = 0; if (BEARD === 'goatee' && ax > 0.03) m = 0; if (BEARD === 'muttonchops' && ax < 0.045) m = 0; m *= 1 - sm(-0.13, -0.155, y); if (m) c.lerp(col(BC), shadow * m * (z > -0.02 ? 1 : 0)); }
        if (hasHair) c.lerp(col(HC).multiplyScalar(0.75), 0.55 * sm(-0.092, -0.052, y) * sm(-0.012, -0.045, z));
        return c;
    };
    const face = sculptFace(K, { head, spine, EY, HZ, HEAD, ROWS, relief, skinTone, C, det: DET }), { F, lock, cr } = face, S = peek ? (az, el, off, ...r) => face.scalp(az, el, el > 0.3 ? Math.min(off, 0.002) : off * 0.8, ...r) : face.scalp,   /* (peek: under an open hat the hair lies flat, and shows below it) */
         tone = (c, q) => col(c).multiplyScalar(q);

    // ---- the features ----
    const eyes = look.face?.eyes ?? '#5a3b22', es = (1 + T.eye) * (1 + 0.52 * kid), lash = tone(HC, 0.3).lerp(col('#120c0a'), 0.5), BT = { thick: 1.5, thin: 0.6, none: 0 }[look.face?.brows] ?? 1, browC = age > 1 || STY === 'bald' ? (BEARD !== 'none' ? BC : HC) : HC;
    const crease = (nm, pts, w = 0.0013, q = 0.74) => { const P = pts.map(([x, y]) => F(x, Y(y), 0.0009)); grid(nm, [-1, 1].map(e => P.map((p, i) => { const a = P[Math.max(0, i - 1)].p, b = P[Math.min(P.length - 1, i + 1)].p, d = b.clone().sub(a).normalize(), n = V3(-d.y, d.x, 0); return { p: p.p.clone().addScaledVector(n, e * w * (i === 0 || i === P.length - 1 ? 0.15 : 0.5)), w: hw }; })), tone(skin, q)); };
    for (const s of [-1, 1]) {
        const up = (F_ ? 0.0067 : 0.0058) * es * (1 - 0.32 * T.hood);
        face.eye(s, { ex: (F_ ? 0.0352 : 0.0385) + T.eyeX, ey: -0.0012, rw: (F_ ? 0.0188 : 0.0176) * mix(1, es, 0.75), up, lo: 0.0051 * es, tilt: 0.0012 + T.eyeT + (F_ ? 0.0008 : 0), iris: (F_ ? 0.0084 : 0.0079) * es, pupil: 0.0034 * es, eyes, rim: tone(eyes, 0.45), lash, shade: tone(skin, 0.86), under: tone(skin, age > 1 ? 0.84 : 0.97), flick: F_ && !kid ? 0.0018 : 0, white: age > 1 ? '#c6beb2' : '#d2ccc6' });
        const B = F_ ? [[0.013, 0.0142, 0.0026], [0.0185, 0.0145, 0.005], [0.027, 0.0163, 0.0052], [0.037, 0.0186, 0.0044], [0.047, 0.0188, 0.0032], [0.056, 0.0158, 0.001]] : [[0.0115, 0.0122, 0.0032], [0.0165, 0.0112, 0.007], [0.026, 0.012, 0.0082], [0.037, 0.0138, 0.0078], [0.048, 0.0152, 0.0064], [0.0575, 0.0138, 0.0044], [0.066, 0.0092, 0.0014]];
        const bt = BT * (1 + T.browT) * (1 - 0.35 * kid); if (bt > 0) face.brow(s, B.map(([x, y, t]) => [x * (1 + T.w), y + 0.0024 * kid + T.browA * (x - 0.035) - 0.0014 * T.hood, t * bt]), tone(browC, 0.85));
        if (elven) face.elvenEar(s, { out: 0.05, rise: 0.046, back: 0.062, h: 0.028, x: curve(HEAD, 0)[0] * 0.985 });
        else {   // the ear: a rim round a hollow, flat to the head
            const ek = (1 + T.ear) * (F_ ? 0.88 : 1) * (1 + 0.04 * kid), ex = curve(HEAD, -0.01)[0] - 0.0004, c0 = [EY - 0.012 - 0.003 * age, HZ - 0.013], n = LITE ? 8 : 12, O = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, lobe = Math.sin(a) < 0 ? 0.8 : 1.05; return [(Math.cos(a) * 0.0185 * lobe - Math.sin(a) * 0.006) * ek, Math.sin(a) * 0.032 * ek]; });
            const er = (q, out) => O.map(([z, y]) => ({ p: V3(s * (ex + out + (z < 0 ? 0.0085 * -z / 0.02 : 0) * (1 + T.ear)), c0[0] + y * q, c0[1] + z * q), w: hw })); grid(`ear${s}`, [er(0.98, -0.006), er(1, 0.005), er(0.84, 0.0075), er(0.62, 0.003), er(0.05, 0.0015)], i => tone(skin, [0.8, 0.95, 1.02, 0.78, 0.66][i]).lerp(warm, 0.08), { closed: true });
        }
        if (age > 0) { const e = (F_ ? 0.0565 : 0.059); for (const [i, a, b] of [[0, 0.004, 0.0085], [1, -0.001, -0.002], [2, -0.006, -0.012]].slice(0, age > 1 ? 3 : 2)) crease(`cf${s}${i}`, [[s * e, a], [s * (e + 0.0065), (a + b) / 2], [s * (e + 0.0125), b]], 0.0012, 0.78);
            crease(`nf${s}`, [[s * 0.0195, nt + 0.002], [s * 0.0262, nt - 0.011], [s * 0.0305, mY0 + 0.006], [s * 0.032, mY0 - 0.004]], 0.0016 + 0.0005 * age, 0.86); if (age > 2) crease(`mr${s}`, [[s * 0.0275, mY0 - 0.006], [s * 0.0295, mY0 - 0.016], [s * 0.029, mY0 - 0.024]], 0.0022, 0.88); }
        if (T.freckles) for (let i = 0; i < 9; i++) { const x = s * (0.018 + 0.036 * rnd(i + 3)), y = -0.02 - 0.022 * rnd(i * 3 + 8), r = 0.0011 + 0.0006 * rnd(i); grid(`fk${s}${i}`, [[F(x - r, Y(y), 0.0007), F(x, Y(y + r), 0.0007)], [F(x, Y(y - r), 0.0007), F(x + r, Y(y), 0.0007)]], tone(skin, 0.72)); }
    }
    if (age > 1) for (let i = 0; i < 3; i++) { const y = 0.036 + i * 0.0105, w = 0.036 - i * 0.004; crease(`fh${i}`, [[-w, y - 0.002], [-w * 0.5, y + 0.0008], [0, y - 0.0004], [w * 0.5, y + 0.0008], [w, y - 0.002]], 0.0014, 0.8); }
    face.lips({ W: (F_ ? 0.0212 : 0.0242) * (1 + T.mouth) * (1 - 0.1 * kid), y0: Y(mY0), hi: (F_ ? 0.0072 : 0.005) * (1 + T.lips), lo: (F_ ? 0.0088 : 0.0062) * (1 + T.lips), drop: 0.001 - 0.0026 * T.smile, colour: col(skin).lerp(col('#a34a48'), (F_ ? 0.4 : 0.2) - 0.06 * (age > 1)).multiplyScalar(0.93) });
    const SCAR = look.face?.scar; if (SCAR && SCAR !== 'none') { const pale = col(skin).lerp(col('#f0d0c8'), 0.6); const cut = (nm, pts) => { const P = pts.map(([x, y]) => F(x, Y(y), 0.0013)); grid(nm, [-1, 1].map(e => P.map((p, i) => ({ p: p.p.clone().add(V3(e * (i === 0 || i === P.length - 1 ? 0.0003 : 0.0014), e * 0.0006, 0)), w: hw }))), pale); };
        if (SCAR === 'eye') { cut('sc0', [[0.03, 0.042], [0.036, 0.03], [0.0395, 0.0185]]); cut('sc1', [[0.0425, -0.0165], [0.046, -0.03], [0.05, -0.05]]); } if (SCAR === 'cheek') cut('sc0', [[-0.062, -0.026], [-0.048, -0.038], [-0.03, -0.052]]); if (SCAR === 'lip') cut('sc0', [[0.0125, -0.057], [0.01, -0.07], [0.009, -0.092]]); if (SCAR === 'cross') { cut('sc0', [[-0.055, -0.018], [-0.028, -0.05]]); cut('sc1', [[-0.058, -0.048], [-0.026, -0.022]]); } }

    // ---- the hair ----
    const near = p => (p.y > EY - 0.115 ? hw : p.y > EY - 0.2 ? [[head, 0.5], [spine, 0.5]] : [[spine, 1]]), wH = (u, p) => near(p), LM = LITE ? 3 : 5, many = n => (LITE ? Math.ceil(n * 0.7) : n), wk = LITE ? 1.3 : 1.08;
    const L_ = (P, w, th, q, m = LM, wa = wH) => lock(cr(P), w * wk, th, q, wa, m), CH = [];
    const line = (hi = 0.5, side = -0.1, nape = -0.72) => az => { const a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az))); return a < 0.75 ? hi - 0.04 * Math.cos(a * 4) : a < 1.3 ? mix(hi + 0.02, side, sm(0.75, 1.3, a)) : a < 1.95 ? mix(side, 0.12, sm(1.35, 1.6, a)) - 0.55 * sm(1.65, 1.95, a) : mix(-0.43, nape, sm(1.95, 2.5, a)); };
    const cap = (hl, off = 0.008, NA = LITE ? 16 : 24, NR = LITE ? 4 : 6) => grid('cap', Array.from({ length: NR }, (_, i) => Array.from({ length: NA }, (_, j) => { const az = j / NA * TAU; return { p: S(az, mix(hl(az), PI / 2, i / (NR - 1)), i === 0 ? 0.001 : off), w: hw, ...(i === NR - 1 ? { t: 'cap.top' } : {}) }; })), (i, j) => tone(HC, i ? 0.82 + 0.16 * (j % 2) : 0.65), { closed: true });
    const crownLocks = (n, l = 1, up = 0) => { for (let i = 0; i < many(n); i++) { const a = mix(0.85, TAU - 0.85, i / (many(n) - 1)), q = rnd(i + 20 + T.w * 900); L_([S(a * 0.2 - 0.2, 1.25, 0.012 + up * 0.4), S(a, 1.12, 0.018 + 0.006 * q + up), S(a + 0.06, 0.72, 0.02 + up * 0.6), S(a + 0.12 * (q - 0.2), 0.42 - 0.3 * q * l, 0.0125)], 0.026, 0.009, q); } };
    const sides = (n, l = 1) => { for (const s of [-1, 1]) for (let i = 0; i < many(n); i++) { const q = rnd(i * 3 + s + 40), a = s * mix(1.12, 2.3, i / Math.max(1, many(n) - 1)); L_([S(a - s * 0.1, 0.62, 0.012), S(a + s * 0.06, 0.34, 0.019), S(a + s * 0.18, 0.05, 0.015), S(a + s * 0.3, (i < 2 ? 0.0 : -0.14) - 0.12 * q * l, 0.014 + 0.01 * q)], 0.021, 0.008, q); } };
    const nape = (n, l = 1) => { for (let i = 0; i < many(n); i++) { const a = PI + mix(-1.15, 1.15, i / (many(n) - 1)), q = rnd(i + 70); L_([S(a - 0.05, 0.58 - 0.2 * q, 0.014), S(a - 0.03, 0.12, 0.018 + 0.004 * q), S(a + 0.03, -0.34, 0.013), S(a + 0.12 * (q - 0.5), -0.6 - 0.12 * q * l, 0.008 + 0.006 * q)], 0.025, 0.0075, q); } };
    const swept = (part, n = 6, lift = 0.038) => { for (let i = 0; i < many(n); i++) { const d = i * 0.78 / many(n), q = rnd(i); L_([S(part + d * 0.7, 0.58 + i * 0.07, 0.004), S(part + 0.2 + d, 0.86 + i * 0.03, lift - i * 0.002), S(part + 0.76 + d, 0.8, lift - i * 0.003), S(part + 1.24 + d * 0.8, 0.56, 0.022), S(part + 1.56 + d * 0.5, 0.24 - i * 0.05, 0.014)], 0.022, 0.009, q); } for (let i = 0; i < many(4); i++) L_([S(part + 0.02 - i * 0.14, 0.54 + i * 0.06, 0.003), S(part - 0.24 - i * 0.16, 0.7 - i * 0.03, 0.026), S(-0.98 - i * 0.16, 0.5 - i * 0.03, 0.024), S(-1.4 - i * 0.17, 0.14 - i * 0.05, 0.015)], 0.021, 0.008, rnd(i + 9)); };
    const fringe = (n, d = 0.2, spread = 0.95) => { for (let i = 0; i < many(n); i++) { const a = mix(-spread, spread, i / (many(n) - 1)), q = rnd(i + 55); L_([S(a * 0.5, 1.15, 0.012), S(a * 0.85, 0.86, 0.026), S(a, 0.56, 0.02), S(a * 1.03, d + 0.12 * (q - 0.5) + 0.1 * Math.abs(a), 0.008)], 0.02, 0.0065, q); } };
    const back = (n, L, spread = 1.35, amp = 0) => {   // long hair down the back, on joints that sway
        const P0 = V3(0, EY - 0.07, HZ - 0.1), NJ = LITE ? 3 : 4, seg = L * k / NJ, wp = V3(0, OY + (P0.y - H0.y) * k, H0.z + (P0.z - H0.z) * k), { chain, wAt } = hairChain(root, head, wp, Array.from({ length: NJ }, () => seg)), wa = (u, p) => (p.y > P0.y ? hw : wAt((P0.y - p.y) * k)); CH.push({ chain, seg });
        for (let i = 0; i < many(n); i++) { const f = i / (many(n) - 1), a = PI + mix(-spread, spread, f), q = rnd(i + 90), s = Math.sin(a), l = L * (0.86 + 0.22 * q) * (1 - 0.22 * Math.abs(f * 2 - 1)), z = HZ - 0.098 + 0.055 * Math.abs(f * 2 - 1) ** 2, X = s * 0.088, wv = i2 => amp * Math.sin(i2 * 2.1 + i) * 0.012;
            L_([S(a * 0.98, 1.1, 0.014), S(a, 0.5, 0.024 + 0.008 * q), S(a, -0.12, 0.022), V3(X * 1.02 + wv(1), EY - 0.105, z - 0.012), V3(X * 1.08 + wv(2), EY - 0.105 - l * 0.45, z - 0.05), V3(X * 1.06 + wv(3), EY - 0.105 - l * 0.8, z - 0.068), V3(X * 0.98 + wv(4), EY - 0.105 - l, z - 0.07)], 0.032, 0.011, q, LITE ? 6 : 9, wa); } };
    const front = (L, out = 0.082) => { for (const s of [-1, 1]) L_([S(s * 0.35, 1.0, 0.014), S(s * 0.95, 0.62, 0.024), S(s * 1.25, 0.1, 0.02), V3(s * out, EY - 0.09, HZ + 0.028), V3(s * (out + 0.004), EY - 0.09 - L * 0.55, HZ + 0.032), V3(s * out * 0.95, EY - 0.09 - L, HZ + 0.036)], 0.019, 0.0085, 0.4 + 0.2 * s, LITE ? 5 : 8); };
    const pulled = (az, el, n = 13) => { for (let i = 0; i < many(n); i++) { const a = mix(-2.5, 2.5, i / (many(n) - 1)), h = line(0.52, 0.0, -0.6)(a); L_([S(a, h + 0.02, 0.003), S(a * 0.98 + (a > 0 ? 0.12 : -0.12), h + 0.35, 0.014), S(mix(a, az * Math.sign(a || 1), 0.62), mix(h, el, 0.72), 0.014), S(az, el, 0.012)], 0.024, 0.0065, rnd(i + 30)); } };
    const knot = (p, r, sq = 0.9) => { const N = LITE ? 7 : 10; grid('knot', Array.from({ length: 6 }, (_, i) => Array.from({ length: N }, (_, j) => { const v = i / 5 * PI, a = j / N * TAU + v * 0.7, q = r * (1 + 0.07 * Math.sin(a * 3 + v * 4)); return { p: p.clone().add(V3(Math.sin(v) * Math.cos(a) * q, Math.cos(v) * q * sq, Math.sin(v) * Math.sin(a) * q)), w: hw, ...(i % 5 ? {} : { t: `knot.p${i}` }) }; })), (i, j) => tone(HC, 0.8 + 0.3 * ((i + j) % 2)), { closed: true }); };
    const plait = (P, r, id, wa = wH) => { const cv = cr(P), M = LITE ? 7 : 12, N = 6; grid(id, Array.from({ length: M + 1 }, (_, i) => { const u = i / M, c = cv.getPoint(u), t = cv.getTangent(u), x = V3(0, 0, 1).cross(t).normalize(), z = t.clone().cross(x), q = r * (i % 2 ? 0.78 : 1.05) * (i === M ? 0.2 : i === 0 ? 0.7 : 1 - 0.3 * u); return Array.from({ length: N }, (_, j) => { const a = j / N * TAU; return { p: c.clone().addScaledVector(x, Math.cos(a) * q).addScaledVector(z, Math.sin(a) * q * 0.75), w: wa(u, c) }; }); }), (i, j) => tone(HC, i % 2 ? 0.75 : 1.08), { closed: true }); };
    if (!bald) switch (STY) {
        case 'long': cap(line()); swept(-0.3, 5, 0.03); crownLocks(9, 1.4); back(11, 0.24); front(0.12); break;
        case 'wavy': cap(line()); swept(0.1, 5, 0.034); crownLocks(9, 1.4); back(11, 0.2, 1.45, 1); front(0.1, 0.086); break;
        case 'curly': cap(line(0.5), 0.014); for (let i = 0; i < (LITE ? 26 : 44); i++) { const f = i / (LITE ? 26 : 44), el = mix(1.45, -0.35, f), a = i * 2.4, ca = Math.cos(a), h = line(0.42, 0, -0.5)(a); if (el < h) continue; L_([S(a, el + 0.1, 0.01), S(a + 0.13, el + 0.04, 0.032), S(a + 0.2, el - 0.12, 0.034), S(a + 0.08, el - 0.18, 0.016)], 0.026, 0.013, rnd(i), 4); } break;
        case 'ponytail': case 'top_tail': { cap(line(0.5, 0.02)); const top = STY === 'top_tail', el = top ? 1.25 : 0.62; pulled(PI, el); const p = S(PI, el, 0.02); for (let i = 0; i < 5; i++) { const q = rnd(i + 5), x = (i - 2) * 0.012; L_([p.clone(), p.clone().add(V3(x, 0.02, -0.035)), p.clone().add(V3(x * 1.6, -0.06, -0.058)), p.clone().add(V3(x * 1.7, -0.16, -0.05)), p.clone().add(V3(x * 0.8, -0.25 - 0.03 * q, -0.035))], 0.021, 0.012, q, LITE ? 5 : 8); } knot(p, 0.017, 0.7); break; }
        case 'braids': cap(line(0.54, 0)); for (let i = 0; i < many(12); i++) { const s = i % 2 ? 1 : -1, a = s * mix(0.15, 2.9, (i >> 1) / 5), h = line(0.54, 0, -0.5)(a); L_([S(s * 0.03, mix(1.45, 0.75, Math.abs(Math.cos(a))), 0.008), S(a * 0.8, h + 0.5, 0.018), S(s * mix(Math.abs(a), 1.75, 0.6), 0.12, 0.018), S(s * 1.75, -0.32, 0.012)], 0.026, 0.0075, rnd(i)); } for (const s of [-1, 1]) plait([[S(s * 1.75, -0.3, 0.012)][0], V3(s * 0.088, EY - 0.1, HZ - 0.02), V3(s * 0.1, EY - 0.17, HZ + 0.03), V3(s * 0.1, EY - 0.25, HZ + 0.055), V3(s * 0.095, EY - 0.33, HZ + 0.062)], 0.0185, `plait${s}`); break;
        case 'crown_braid': { cap(line(0.52, 0.02)); pulled(PI, 0.9, 11); const P = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return S(a, 0.72 - 0.12 * Math.cos(a), 0.02); }); plait(P, 0.017, 'crownb', () => hw); break; }
        case 'bun': cap(line(0.52, 0.0)); pulled(PI, 0.35); knot(S(PI, 0.35, 0.03), 0.037); for (const s of [-1, 1]) L_([S(s * 1.0, 0.45, 0.006), S(s * 1.2, 0.12, 0.012), S(s * 1.22, -0.25, 0.014)], 0.007, 0.0035, 0.8); break;
        case 'topknot': cap(line(0.52, 0.02)); pulled(PI, 1.3); knot(S(PI, 1.35, 0.03), 0.029, 1.1); break;
        case 'warrior_braids': case 'warrior_braid': cap(line(0.5, 0.05)); pulled(PI, 0.8, 11); plait([S(PI, 0.8, 0.014), S(PI, 0.2, 0.03), V3(0, EY - 0.09, HZ - 0.12), V3(0, EY - 0.19, HZ - 0.135), V3(0, EY - 0.3, HZ - 0.13)], 0.023, 'wbraid'); break;
        case 'fringe': case 'tonsure': cap(az => { const a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az))); return a < 1.1 ? 1.5 : line()(az); }, 0.001, 24, 2); { const hl = line(); for (let i = 0; i < many(20); i++) { const a = mix(1.2, TAU - 1.2, i / (many(20) - 1)), q = rnd(i + 12), h = hl(a); L_([S(a, 0.5 + 0.06 * q, 0.002), S(a, 0.32, 0.013), S(a + 0.04, mix(0.32, h, 0.6), 0.017), S(a + 0.1 * (q - 0.5), h - 0.02, 0.011)], 0.025, 0.007, q); } } break;
        case 'mohawk': for (let i = 0; i < many(11); i++) { const f = i / (many(11) - 1), el = f < 0.5 ? mix(0.62, PI / 2, f * 2) : mix(PI / 2, 0.1, f * 2 - 1), a = f < 0.5 ? 0 : PI; L_([S(a, el, -0.002), S(a, el, 0.03), S(a, el - (f < 0.5 ? -0.05 : 0.08), 0.058)], 0.017, 0.016, rnd(i), 4); } break;
        case 'undercut': swept(-0.35, 6, 0.042); crownLocks(5, 0.3); break;
        case 'tousled': case 'messy': cap(line(0.48)); fringe(7, 0.32, 0.9); crownLocks(13, 0.9, 0.012); sides(4, 1.2); nape(7, 1.2); break;
        case 'bob': cap(line()); fringe(7, 0.24); for (let i = 0; i < many(15); i++) { const a = mix(1.05, TAU - 1.05, i / (many(15) - 1)), q = rnd(i + 60), x = Math.sin(a), z = Math.cos(a); L_([S(a, 1.15, 0.012), S(a, 0.55, 0.026), S(a, 0.05, 0.026), V3(x * 0.094, EY - 0.075, HZ + z * 0.105 - 0.008), V3(x * 0.086, EY - 0.112 - 0.01 * q, HZ + z * 0.097 - 0.006)], 0.03, 0.01, q); } break;
        case 'cropped': cap(line(0.52, -0.05), 0.0065, LITE ? 20 : 32); break;
        default: cap(line(0.47)); swept(T.eyeX > 0 ? -0.42 : -0.15, 6, 0.03 + 0.008 * rnd(T.w * 999)); crownLocks(10, 0.8); sides(4, 0.7); nape(6, 0.6);
    }
    // ---- the beard: laid on the jaw's own rows, its volume hanging from the chin ----
    if (BEARD !== 'none' && BEARD !== 'stubble') {
        const cB = (q, j) => tone(BC, q * (0.92 + 0.16 * ((j ?? 0) % 2))), full = !['goatee', 'muttonchops', 'moustache', 'long_moustache', 'chinstrap'].includes(BEARD);
        const at = (y, fr, s, lift, drop = 0) => { const q = fr > 1 ? headPt(HEAD, Y(y), 2 - fr, -1, s) : headPt(HEAD, Y(y), fr, 1, s), o = V3(q.x, 0, q.z).normalize(); return { p: V3(q.x, EY + q.y - drop, HZ + q.z + relief(q.x, Y(y)) * q.face).addScaledVector(o, lift), w: hw }; };
        const bot = F_ ? -0.124 : -0.1415, L = { full_beard: 0.105, forked_beard: 0.07, braided_beard: 0.05, beard: 0.032, boxed_beard: 0.01, goatee: 0.026 }[BEARD] ?? 0.014, thick = { full_beard: 0.015, forked_beard: 0.013, braided_beard: 0.012, beard: 0.011, boxed_beard: 0.0065, goatee: 0.009, chinstrap: 0.004, muttonchops: 0.009 }[BEARD] ?? 0.009;
        const U = BEARD === 'goatee' ? [0, 0.1, 0.2, 0.3, 0.38] : BEARD === 'muttonchops' ? [0.5, 0.64, 0.78, 0.91, 1, 1.018] : [0, 0.12, 0.25, 0.38, 0.52, 0.66, 0.8, 0.92, 0.995, 1.018], topOf = f => (BEARD === 'chinstrap' ? mix(-0.122, -0.05, sm(0.3, 0.98, f)) : f < 0.36 ? mY0 - 0.0135 : mix(mY0 - 0.004, 0.004, Math.pow(clamp((f - 0.36) / 0.62), 1.7)));
        if (!/moustache/.test(BEARD)) {
            const cols_ = BEARD === 'muttonchops' ? null : [...U.slice(1).reverse().map(f => [f, -1]), [0, 1], ...U.slice(1).map(f => [f, 1])];
            const patch = (nm, cs) => { const R = [0, 0.22, 0.5, 0.78, 1]; const rows = R.map((v, i) => cs.map(([f, s]) => at(mix(topOf(f), bot, v), f, s, i === 0 ? 0.0012 : 0.0022 + thick * (0.5 + 0.5 * v) * (1 - 0.85 * sm(0.6, 1.01, f)))));
                if (L > 0.012) { const g = f => Math.max(0, 1 - (f / 0.86) ** 2), hang = (v, sq) => cs.map(([f, s]) => { const q = at(bot, f, s, thick); q.p.x *= 1 - sq * 0.75; q.p.y -= L * v * g(f) - 0.002; q.p.z = mix(q.p.z, HZ + 0.078, 0.5 * v) - 0.004 * v; return q; }); rows.push(hang(0.45, 0.18), hang(0.8, 0.45), hang(1, 0.8)); }
                rows.push(cs.map(([f, s]) => { const q = at(bot - 0.006, Math.min(f, 0.9), s, -0.004); q.p.z -= 0.012; return q; })); grid(nm, rows, (i, j) => cB(i === 0 ? 0.8 : 1, j)); };
            if (cols_) patch('beard', cols_); else for (const s of [-1, 1]) patch(`beard${s}`, U.map(f => [f, s]));
            if (full && L > 0.02) for (let i = 0; i < many(9); i++) { const u = mix(-0.7, 0.7, i / (many(9) - 1)), f = Math.abs(u), s = Math.sign(u) || 1, a = at(mix(topOf(f), bot, 0.35), f, s, thick * 0.35), b = at(bot, f, s, thick * 1.25), l = L * (1 - (f / 0.95) ** 2), fk = BEARD === 'forked_beard' ? s * 0.022 : 0; lock(cr([a.p, b.p, V3(b.p.x * 0.7 + fk * 0.6, b.p.y - l * 0.6, mix(b.p.z, HZ + 0.085, 0.4)), V3(b.p.x * 0.55 + fk, b.p.y - l * (0.95 + 0.12 * rnd(i + 3)), HZ + 0.078)]), 0.0165 * wk, 0.0065, rnd(i + 80), () => hw, LM); }
            if (BEARD === 'braided_beard') { const c = at(bot, 0, 1, thick).p; plait([V3(0, c.y - 0.03, c.z - 0.012), V3(0, c.y - 0.075, c.z - 0.006), V3(0, c.y - 0.125, c.z - 0.002), V3(0, c.y - 0.17, c.z)], 0.0155, 'bplait', () => hw); }
        }
        if (!['chinstrap', 'muttonchops'].includes(BEARD) || BEARD === 'muttonchops') { const lg = BEARD === 'long_moustache' ? 0.05 : full ? 0.012 : 0.006; for (const s of [-1, 1]) for (const [i, dy] of [[0, 0], [1, 0.0035]]) { const P = (x, y, l) => F(s * x, Y(y), l).p; lock(cr([P(0.001, mY0 + 0.0125 + dy, 0.002), P(0.012, mY0 + 0.0118 + dy, 0.0062), P(0.024, mY0 + 0.0068 + dy * 0.6, 0.0058), P(0.0325, mY0 - 0.003, 0.0045), P(0.035, mY0 - 0.006 - lg, 0.0045)]), 0.0068, 0.0035, 0.3 + 0.3 * i, () => hw, LITE ? 3 : 5); } }
    }

    // ---- set on the body ----
    const { bi, bw, B } = K0, hb = B.indexOf(head);
    dropFaces(mesh, v => { let w = 0; for (let q = 0; q < 4; q++) if (bi.getComponent(v, q) === hb) w += bw.getComponent(v, q); return w > 0.35; });
    {   // (the body's neck stood behind this one like a collar: what is skin above the neck's root folds in under it)
        const g = mesh.geometry, A = g.attributes.position, Cc = g.attributes.color, sk = col(skin), m = Math.max(sk.r, sk.g, sk.b), yc = OY + (EY - (F_ ? 0.136 : 0.146) * len - H0.y) * k, zc = H0.z + (HZ - H0.z) * k, key = i => `${A.getX(i).toFixed(4)},${A.getY(i).toFixed(4)},${A.getZ(i).toFixed(4)}`, hit = new Set();
        const isSkin = i => { if (!Cc) return true; const r = Cc.getX(i), gg = Cc.getY(i), b = Cc.getZ(i), q = Math.max(r, gg, b) || 1; return Math.abs(r / q - sk.r / m) + Math.abs(gg / q - sk.g / m) + Math.abs(b / q - sk.b / m) < 0.16; };
        const lo = yc - 0.125 * k, wide = 0.15 * k * (1 + T.neck), near_ = i => A.getY(i) > lo && Math.abs(A.getX(i)) < wide;
        for (let i = 0; i < A.count; i++) if (near_(i) && isSkin(i)) hit.add(key(i));
        // the shoulders' muscle: skin and cloth climb on to the neck at its sides and its back; in front the neckline stays low
        const [nw_, nf, nb_] = curve(HEAD, Y(F_ ? -0.165 : -0.175)), rx = nw_ * k, rz = (nf - nb_) / 2 * k, zm = (nf + nb_) / 2 * k;
        const P = []; for (let i = 0; i < A.count; i++) if (near_(i)) { const x = A.getX(i), z = A.getZ(i) - zc - zm, y = A.getY(i), an = Math.atan2(x / rx, z / rz), rd = Math.hypot(x / rx, z / rz), bare = hit.has(key(i)), side = 1 - sm(0.15, 0.75, Math.cos(an)), on = side * (1 - sm(1.15, 2.9, rd)), t = Math.max(on, bare ? Math.pow(clamp((y - lo) / (0.12 * k)), 1.4) : 0), q = bare ? 0.95 : 1.05;
            P.push([i, mix(x, Math.sin(an) * rx * q, t), Math.min(mix(y, yc - 0.012 * k, on * (y < yc - 0.012 * k ? 0.9 : 0.5)), yc), mix(z, Math.cos(an) * rz * q, t) + zc + zm]); }
        for (const [i, x, y, z] of P) A.setXYZ(i, x, y, z);
    }
    const bones = [...B]; for (const c of CH) bones.push(...c.chain);
    const own = K0.finish(bones, 'person_head');
    const sx = Math.max(0.5, W * PR.head), sy = Math.max(0.5, H * PR.head), hr = curve(HEAD, 0.05)[0] / 0.0784;
    const rootY = OY + (EY - (F_ ? 0.136 : 0.146) * len - H0.y) * k, neckZ = H0.z + (HZ - H0.z) * k;
    const neck = { y: rootY, at: h => { const [w, f, b] = curve(HEAD, Y(F_ ? -0.165 : -0.175) + h / k); return { rx: w * k, rz: (f - b) / 2 * k, z: neckZ + (f + b) / 2 * k }; } };   /* (its neck, for a collar: v2/collar.js) */
    return { ...body0, own, neck, skull: covered || bald ? { top: (0.306 * k + OY - H0.y) / sy, w: 0.226 * k * hr / sx, z: -0.006 } : { top: (0.3 * k + OY - H0.y) / sy, w: 0.238 * k * hr / sx, z: -0.004 },
        chains: [...(body0.chains ?? []), ...CH.map(({ chain, seg }) => ({ bones: chain, tip: V3(0, -seg, 0), thick: 0.12 * k }))] };
}
