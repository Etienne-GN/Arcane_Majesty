// Seraphina Rebel, the new model (2026-12-27), after the user's two pictures: docs/3d/characters/seraphina_rebel_reference.jpg
// (the sheet: her clothes, her shape) and seraphina_rebel_painting.png (her face, her mood). On the female base's own body
// (its layer, its joints, hands and feet), as the new Eldrin on the male's: a sculpted head — high cheekbones, narrow jaw,
// dark lips, the war paint run down from her eyes, the sigil on her brow — black hair pulled up into a wild high tail that
// swings; a draped scarf with torn points, a cropped top under crossed straps, plates on the shoulders, a flame-shaped
// bracer, two belts with a skull and chains, strapped trousers, knee plates and greaves, a long torn cloak. Lit round.
import * as THREE from 'three';
import { buildBase } from './base.js';
import { LITE } from '../../../engine/lib.js';
import { sculptKit, dropFaces, V3, col, clamp, sm, mix, PI, TAU, rnd, curve, headPt } from './kit.js';

const C = { skin: '#d2b5a8', lip: '#33232a', ink: '#17131a', smoke: '#3a2c33', hair: '#13131a', hairHi: '#2b2e3a', scarf: '#2b3135', scarfLo: '#1a1e22', top: '#4b4339', topLo: '#332e2a', strap: '#543c2f', strapLo: '#35251d',
    metal: '#3f3c45', metalLo: '#29272e', metalHi: '#6b6774', rust: '#6d5d4b', silver: '#8f8d96', bone: '#9a9592', trousers: '#2a2622', trousersHi: '#38332c', cloak: '#23282b', cloakIn: '#121722', glove: '#3b2c24', bronze: '#6b5d4c', bronzeHi: '#978670' };

// the head: y from the eyes' line, z from its middle; [y, half-width, front, back, the jaw's rise at the sides, squareness]
const HEAD = [
    [0.119, 0.0035, 0, -0.02, 0, 2, 0], [0.114, 0.029, 0.034, -0.058, 0, 2, 0], [0.102, 0.05, 0.062, -0.086, 0, 2.05, 0], [0.08, 0.0655, 0.084, -0.103, 0, 2.1, 0], [0.052, 0.0732, 0.0952, -0.111, 0, 2.2, 0], [0.024, 0.0755, 0.0995, -0.112, 0, 2.25, 0],
    [0, 0.0752, 0.098, -0.108, 0, 2.25, 0], [-0.028, 0.0718, 0.0962, -0.1, 0, 2.15, 0], [-0.05, 0.0672, 0.0948, -0.089, 0, 2.1, 0], [-0.07, 0.0618, 0.0935, -0.0775, 0.003, 2, 0], [-0.088, 0.0578, 0.092, -0.069, 0.011, 1.9, 0], [-0.103, 0.0543, 0.0895, -0.0645, 0.0195, 1.76, 0],
    [-0.114, 0.0514, 0.0852, -0.0625, 0.027, 1.7, 0], [-0.1205, 0.049, 0.078, -0.062, 0.032, 1.68, 0], [-0.1245, 0.0468, 0.066, -0.0615, 0.036, 1.7, 0.003], [-0.128, 0.0448, 0.048, -0.0615, 0.039, 1.85, 0.01], [-0.1325, 0.044, 0.036, -0.0615, 0.036, 2, 0.016], [-0.14, 0.0445, 0.0325, -0.062, 0.027, 2, 0.012], [-0.16, 0.0455, 0.031, -0.064, 0.012, 2, 0.002], [-0.2, 0.048, 0.031, -0.069, 0, 2, 0],
];
const G = (x, y, cx, cy, sx, sy, a) => a * Math.exp(-(((Math.abs(x) - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
function relief(x, y) {   /* what lies on the face, out from it */
    let d = G(x, y, 0.036, 0.021, 0.024, 0.008, 0.0036) + G(x, y, 0, 0.016, 0.012, 0.011, 0.0022);   // the brow
    d += G(x, y, 0.0355, -0.001, 0.0195, 0.0135, -0.009) + G(x, y, 0.0175, 0, 0.0075, 0.012, -0.0052);   // the sockets
    d += G(x, y, 0.052, -0.03, 0.019, 0.013, 0.0062) + G(x, y, 0.046, -0.068, 0.018, 0.02, -0.0026);   // high cheekbones, the hollow under them
    const t = clamp((0.013 - y) / 0.056), tip = y < -0.043 ? Math.exp(-(((y + 0.043) / 0.0078) ** 2)) : 1;   // the nose: narrow, straight
    d += (0.0055 + 0.0185 * Math.pow(t, 1.2)) * tip * Math.exp(-((x / (0.0066 + 0.0034 * t)) ** 2)) * sm(0.03, 0.01, y) + G(x, y, 0.0116, -0.0442, 0.0052, 0.0056, 0.0072);
    d += G(x, y, 0, -0.0735, 0.029, 0.018, 0.0042) + G(x, y, 0.006, -0.069, 0.013, 0.0046, 0.0046) + G(x, y, 0, -0.0835, 0.0165, 0.0062, 0.0066) + G(x, y, 0, -0.0762, 0.022, 0.0017, -0.0036);   // full lips
    return d + G(x, y, 0, -0.0955, 0.02, 0.006, -0.0022) + G(x, y, 0, -0.1095, 0.019, 0.011, 0.0058);   // the chin
}
const ROWS = [0.119, 0.114, 0.102, 0.08, 0.058, 0.04, 0.029, 0.021, 0.0135, 0.0065, 0, -0.0065, -0.0125, -0.02, -0.028, -0.0345, -0.0398, -0.0445, -0.0492, -0.0545, -0.06, -0.065, -0.069, -0.0725, -0.0762, -0.08, -0.084, -0.0885, -0.0945, -0.101, -0.1075, -0.114, -0.1205, -0.1245, -0.128, -0.1325, -0.14, -0.16, -0.178, -0.2];
const FR = LITE ? [0, 0.1, 0.22, 0.39, 0.58, 0.78, 0.945, 1] : [0, 0.05, 0.1, 0.155, 0.22, 0.3, 0.39, 0.48, 0.58, 0.68, 0.8, 0.92, 1], BK = LITE ? [0.8, 0.28, 0] : [0.85, 0.5, 0];
const faceAt = (x, y) => { const [w, f, , , n] = curve(HEAD, y), s = Math.min(0.999, Math.pow(Math.abs(x) / w, n / 2)); return f * Math.pow(Math.sqrt(1 - s * s), 2 / n) + relief(x, y); };
function skinTone(x, y, z) {
    const c = col(C.skin), ax = Math.abs(x), front = sm(0, 0.05, z), g = (cx, cy, sx, sy) => Math.exp(-(((ax - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
    c.lerp(col('#b98a80'), 0.2 * g(0.042, -0.034, 0.02, 0.018) + 0.16 * g(0, -0.038, 0.012, 0.012)); c.lerp(col('#a98a8c'), 0.35 * g(0.047, -0.068, 0.017, 0.022) * front);
    c.lerp(col(C.smoke), Math.min(0.92, 1.15 * g(0.0365, -0.0035, 0.021, 0.0125)) * front);   // the paint smudged round the eyes
    if (ax < 0.013 && y < -0.048 && y > -0.0505 && z > 0.085) c.multiplyScalar(0.6);
    return c.lerp(col(C.hair), 0.6 * sm(-0.092, -0.052, y) * sm(-0.012, -0.045, z));   /* (the nape: the hair's roots shaded into the skin) */
}

const SKULL = { top: 0.3, w: 0.224, z: -0.006 };
export function buildSeraphinaRebelNew(ctx) {
    const { root, look, hips, spine, head, arms, legs } = ctx, eyes = look?.face?.eyes ?? '#9a948c';
    for (const k of ['L', 'R']) for (const g of [arms[k].upper, arms[k].fore]) g.userData.kitLimb = true;
    const body0 = buildBase({ ...ctx, look: { ...look, facialHair: { style: 'none' }, hair: { ...look.hair, style: 'bald' } } }, {
        sex: 'female', skin: C.skin, cloth: C.trousers, hair: C.hair, bald: true,
        outfit: {
            torso: (y, th, base) => (y > 1.53 ? base : y > 1.26 ? C.topLo : y > 1.075 ? C.skin : C.trousers),
            arm: (part, y) => (part === 'upper' ? (y > -0.112 ? C.cloak : C.skin) : y > -0.02 ? C.skin : C.glove),   // bare arms; fingerless gloves
            leg: (part, y) => (part === 'thigh' || y > -0.06 ? C.trousers : C.metalLo),
            foot: C.metal,
        },
    });
    const { mesh } = body0; for (const m of [].concat(mesh.material)) m.emissive?.set(0);   /* (the race's inner light would tint her trousers and gloves) */
    for (const o of [...root.children]) if (o.isSkinnedMesh && o !== mesh && o.skeleton.bones.length === 1) { root.remove(o); o.geometry.dispose(); }   /* (the base's drawn features: hers are sculpted) */
    const K = sculptKit({ root, mesh, spine }), { at, grid, box, trace, path, soft, axial, limb, limbSurf, limbOut, cast, facesOf, tagOf, bp, bi, bw, B, CZ } = K;
    const H0 = at(head), EY = H0.y + 0.172, HZ = H0.z + 0.002, hw = [[head, 1]], tone = (c, k) => col(c).multiplyScalar(k);

    // ---- the head and the neck, one skin ----
    const half = [...FR.map(f => [f, 1]), ...BK.map(f => [f, -1])], ringHalf = [...half.map(h => [...h, 1]), ...half.slice(1, -1).reverse().map(h => [...h, -1])];
    grid('head', ROWS.map(y => { const hd = sm(-0.2, -0.135, y); return ringHalf.map(([fr, fb, s]) => {
        const q = headPt(HEAD, y, fr, fb, s); return { p: V3(q.x, EY + q.y, HZ + q.z + relief(q.x, y) * q.face), w: hd > 0.99 ? hw : [[head, hd], [spine, 1 - hd]].filter(([, k]) => k > 1e-3) }; }); }), (i, j, p) => skinTone(p.x, p.y - EY, p.z - HZ).multiplyScalar(1 - 0.24 * sm(-0.1205, -0.13, ROWS[i]) * (1 - 0.6 * sm(-0.14, -0.19, ROWS[i]))), { closed: true });
    const F = (x, y, lift = 0) => ({ p: V3(x, EY + y, HZ + faceAt(x, y) + lift), w: hw }), ahead = () => V3(0, 0, 1);
    for (const s of [-1, 1]) {   // the eyes: narrowed, their outer corners up; thin angled brows
        const ex = 0.0355, ey = -0.001, rw = 0.0196, up = 0.0072, lo = 0.0054, tilt = 0.0028, X = u => s * (ex + u * rw), top = u => ey + up * Math.pow(1 - u * u, 0.6) + tilt * u, bot = u => ey - lo * Math.pow(1 - u * u, 0.8) + tilt * u;
        const U = [-1, -0.75, -0.42, 0, 0.42, 0.75, 1], socket = faceAt(ex, ey), dome = (x, y) => HZ + socket + 0.0052 - ((x - s * ex) ** 2 + (y - ey) ** 2) * 14, E = (x, y, l = 0) => ({ p: V3(x, EY + y, dome(x, y) + l), w: hw });
        grid(`eye${s}`, [0, 0.33, 0.66, 1].map(v => U.map(u => E(X(u), mix(top(u), bot(u), v)))), i => col(i === 0 ? '#7d7478' : '#cbc6c6'));
        const disc = (nm, r, l, c1, c2 = c1) => { const m = 14, ix = X(-0.03), iy = ey + 0.0006, ring = (k, ll) => Array.from({ length: m }, (_, i) => { const a = i / m * TAU; return E(ix + Math.cos(a) * r * k, clamp(iy + Math.sin(a) * r * k, bot(0) + 0.0004, top(0) - 0.0008), ll); }); grid(nm, [Array.from({ length: m }, () => ({ ...E(ix, iy, l), t: `${nm}.c` })), ring(0.62, l), ring(1, l * 0.9)], i => col(i === 2 ? c2 : c1), { closed: true }); };
        disc(`iris${s}`, 0.0084, 0.0006, eyes, '#3b3634'); disc(`pupil${s}`, 0.0034, 0.0011, '#07090b');
        grid(`glint${s}`, [[0, 0.0014], [0.0014, 0]].map(([a, b]) => [E(X(-0.03) - 0.0022 + a, ey + 0.0024 + b, 0.0017), E(X(-0.03) - 0.0022 - b, ey + 0.0024 - a, 0.0017)]), '#ffffff');
        const lid = (f, d, k) => U.map(u => { const y = f(u) + d * (1 - 0.35 * u * u); return { p: V3(X(u * k), EY + y, Math.max(HZ + faceAt(X(u * k), y), dome(X(u), f(u))) + 0.0014), w: hw }; });
        grid(`lash${s}`, [U.map(u => E(X(u * 1.03), top(u) - 0.0009, 0.0022)), U.map(u => E(X(u * 1.05 + (u === 1 ? 0.22 : 0)), top(u) + 0.0022 * (1.1 - 0.4 * Math.abs(u)) + (u === 1 ? 0.0024 : 0), 0.0026))], C.ink);
        grid(`lid${s}`, [U.map(u => E(X(u * 1.05), top(u) + 0.0011, 0.0026)), lid(top, 0.0042, 1.1), U.map(u => F(X(u * 1.16), top(u) + 0.0088, 0.0002))], (i, j, p) => (i === 2 ? skinTone(p.x, p.y - EY, p.z - HZ) : tone(C.smoke, i ? 0.85 : 0.6)));
        grid(`low${s}`, [U.map(u => E(X(u * 1.02), bot(u) + 0.0005, 0.0012)), lid(bot, -0.003, 1.08), U.map(u => F(X(u * 1.12), bot(u) - 0.0062, 0.0002))], (i, j, p) => (i === 2 ? skinTone(p.x, p.y - EY, p.z - HZ) : tone(C.smoke, i ? 0.8 : 0.55)));
        const W = [[0.0115, 0.0098, 0.0028], [0.017, 0.0092, 0.0062], [0.026, 0.0122, 0.0066], [0.037, 0.0162, 0.0056], [0.047, 0.0188, 0.0042], [0.0575, 0.0178, 0.0014]];
        grid(`brow${s}`, [0, 0.5, 1].map(v => W.map(([x, y, t]) => F(s * x, y + t * v, v === 0.5 ? 0.003 : 0.0006))), C.hair);
        // the paint run down from the eyes in tapering streaks; the marks over the brows
        const streak = (nm, A, l = 0.0011) => grid(nm, [-1, 1].map(e => path(A, 7).map(([x, y, w]) => F(s * x + e * w / 2, y, l))), C.ink);
        streak(`st${s}a`, [[0.029, -0.007, 0.0085], [0.0288, -0.02, 0.0062], [0.0312, -0.036, 0.004], [0.031, -0.0545, 0.0006]]); streak(`st${s}b`, [[0.0415, -0.007, 0.0105], [0.0432, -0.018, 0.0066], [0.047, -0.033, 0.0036], [0.0468, -0.047, 0.0005]]);
        streak(`st${s}c`, [[0.0355, -0.007, 0.006], [0.0362, -0.016, 0.0032], [0.0372, -0.0265, 0.0005]]); streak(`st${s}d`, [[0.031, 0.022, 0.0016], [0.0305, 0.036, 0.0052], [0.0275, 0.053, 0.0042], [0.0268, 0.067, 0.0006]]);
        // the ear, a ring in it
        const oc = [EY - 0.012, HZ - 0.012], O = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, lobe = Math.sin(a) < 0 ? 0.76 : 1.05; return [Math.cos(a) * 0.0165 * lobe - Math.sin(a) * 0.006, Math.sin(a) * 0.029]; });
        const er = (k, out) => O.map(([z, y]) => ({ p: V3(s * (0.0748 + out + (z < 0 ? 0.0085 * -z / 0.02 : 0)), oc[0] + y * k, oc[1] + z * k), w: hw }));
        grid(`ear${s}`, [er(0.98, -0.006), er(1, 0.005), er(0.84, 0.0075), er(0.62, 0.003), er(0.05, 0.0015)], i => tone(C.skin, [0.8, 0.95, 1.02, 0.76, 0.62][i]), { closed: true });
        { const c = V3(s * 0.082, oc[0] - 0.027, oc[1] + 0.004), r = 0.0066; grid(`ring${s}`, [0.75, 1, 1.25].map((k, q) => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU; return { p: V3(c.x + s * (q === 1 ? 0.0018 : 0), c.y - 0.005 + Math.cos(a) * r * k, c.z + Math.sin(a) * r * k), w: hw }; })), C.silver, { closed: true }); }
    }
    {   // the lips: full, near black, a bow at the top, their corners down
        const U = [-1, -0.78, -0.52, -0.26, 0, 0.26, 0.52, 0.78, 1], W = 0.0245, mid = u => -0.0768 - 0.0014 * u * u + 0.0007 * Math.cos(u * 6), up = u => mid(u) + 0.0098 * Math.pow(1 - u * u, 0.75) * (1 - 0.2 * Math.exp(-((u / 0.16) ** 2))) + 0.0004, lo = u => mid(u) - 0.0112 * Math.pow(1 - u * u, 0.62) - 0.0004, L = (f, l) => U.map(u => F(u * W, f(u), l));
        grid('lipU', [L(up, 0.0007), L(u => mix(up(u), mid(u), 0.45), 0.0022), L(mid, 0.0009)], i => tone(C.lip, [0.9, 1.25, 0.4][i])); grid('lipL', [L(mid, 0.0009), L(u => mix(mid(u), lo(u), 0.5), 0.0026), L(lo, 0.0007)], i => tone(C.lip, [0.4, 1.4, 0.85][i])); }
    {   // the sigil: a small crowned head, a stem, a crescent of dots under it
        const spot = (nm, x, y, a, b = a, m = 8, l = 0.0012, k = C.ink) => grid(nm, [Array.from({ length: m }, () => ({ ...F(x, y, l + 0.0003), t: `${nm}.c` })), Array.from({ length: m }, (_, i) => F(x + Math.cos(i / m * TAU) * a, y + Math.sin(i / m * TAU) * b, l))], k, { closed: true });
        spot('sg0', 0, 0.062, 0.0036, 0.0042); spot('sg1', 0, 0.0545, 0.0024, 0.0022); for (const [i, y] of [0.049, 0.043, 0.0375].entries()) spot(`sgs${i}`, 0, y, 0.0013, 0.0024, 6);
        for (const s of [-1, 1]) { spot(`sg2${s}`, s * 0.0088, 0.0475, 0.0018, 0.0026, 6); for (let i = 0; i < 3; i++) { const a = 0.35 + i * 0.42; spot(`sg3${s}${i}`, s * Math.sin(a) * 0.0105, 0.0435 - Math.cos(a) * 0.0088, 0.0012, 0.0012, 5); } }
        grid('chinM', [-1, 1].map(e => path([[0, -0.094, 0.002], [0, -0.103, 0.0034], [0, -0.1165, 0.0006]], 4).map(([x, y, w]) => F(x + e * w / 2, y, 0.001))), C.ink);
    }

    // ---- the hair: pulled back from the brow and the temples to a ring high at the back ----
    const SC = [EY + 0.018, HZ - 0.006], memo = new Map(), scalp = (az, el, k = 0) => {
        const key = `${az.toFixed(3)},${el.toFixed(3)}`, ce = Math.cos(el), se = Math.sin(el), sa = Math.sin(az), ca = Math.cos(az); let r = memo.get(key);
        if (r == null) { let lo = 0.02, hi = 0.2; for (let i = 0; i < 14; i++) { r = (lo + hi) / 2; const [w, f, bk, , nn] = curve(HEAD, 0.018 + r * se), X = Math.abs(r * ce * sa) / Math.max(1e-4, w), z = r * ce * ca - 0.006, Zz = Math.abs(z) / Math.max(1e-4, z > 0 ? f : -bk), q = z > 0 ? nn : 2; if (0.018 + r * se < 0.119 && X ** q + Zz ** q < 1) lo = r; else hi = r; } memo.set(key, r); }
        return V3(sa * ce * (r + k), SC[0] + se * (r + k), SC[1] + ca * ce * (r + k)); };
    const hairline = az => { const a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az))); return a < 0.7 ? 0.6 - 0.1 * Math.exp(-((a / 0.16) ** 2)) : a < 1.32 ? mix(0.6, -0.06, sm(0.7, 1.32, a)) : a < 1.95 ? mix(-0.06, 0.12, sm(1.32, 1.55, a)) - 0.58 * sm(1.65, 1.95, a) : -0.46 - 0.3 * sm(1.95, 2.6, a); };
    const NA = LITE ? 24 : 36; grid('cap', Array.from({ length: 8 }, (_, i) => Array.from({ length: NA }, (_, j) => { const az = j / NA * TAU, el = mix(hairline(az), PI / 2, i / 7); return { p: scalp(az, el, i === 0 ? 0.001 : 0.008), w: hw, ...(i === 7 ? { t: 'cap.top' } : {}) }; })), (i, j) => tone(C.hair, i ? 0.85 + 0.3 * (j % 2) : 0.6), { closed: true });
    const TIE = V3(0, EY + 0.112, HZ - 0.088), TD = V3(0, 0.62, -0.78).normalize();   /* (the ring's place, the way the tail leaves it) */
    let n = 0; const lock = (cv, w0, th, tn, wAt = () => hw, m = LITE ? 4 : 8, ctr = V3(0, SC[0], SC[1]), root0 = 0.24) => {
        const id = `lock${n++}`, R = []; for (let i = 0; i <= m; i++) { const u = i / m, p = cv.getPoint(u), t = cv.getTangent(u), o = p.clone().sub(ctr).normalize(), sd = t.clone().cross(o).normalize(), up = sd.clone().cross(t).normalize(), k = Math.pow(Math.sin(PI * mix(root0, 1, Math.pow(u, 1.25))), 0.8) + 0.02, w = wAt(u, p); R.push([[-1, 0], [-0.4, 0.8], [0.4, 0.9], [1, 0.1], [0, -0.6]].map(([a, b]) => ({ p: p.clone().addScaledVector(sd, a * w0 * k).addScaledVector(up, b * th * k), w }))); }
        const lo = tone(C.hair, 0.75 + tn * 0.35), hi = col(C.hair).lerp(col(C.hairHi), 0.25 + tn * 0.6); grid(id, R, (i, j) => (j === 1 || j === 2 ? lo.clone().lerp(hi, Math.sin(PI * clamp(i / m * 1.1))) : lo), { closed: true }); };
    const cr = P => new THREE.CatmullRomCurve3(P), S = scalp;
    // swept back over the skull to the ring
    const NS = LITE ? 18 : 26, vd = (az, el) => V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), tieD = TIE.clone().sub(V3(0, SC[0], SC[1])).normalize(), toTie = (d, k, off) => { const v = d.clone().lerp(tieD, k).normalize(); return S(Math.atan2(v.x, v.z), Math.asin(clamp(v.y, -1, 1)), off); };
    for (let i = 0; i < NS; i++) { const az = mix(-3.05, 3.05, (i + 0.5) / NS), q = rnd(i + 3), nape = sm(1.7, 2.1, Math.abs(az)), e0 = hairline(az) - 0.1 * nape * (0.3 + q), d = vd(az, e0), hi = Math.abs(az) < 0.9 ? 0.006 : 0; lock(cr([S(az, e0 - 0.015, 0.001), toTie(d, 0.08, mix(0.007, 0.003, nape)), toTie(d, 0.26, 0.011 + hi + 0.003 * q), toTie(d, 0.52, 0.013 + hi + 0.004 * q), toTie(d, 0.78, 0.013), TIE.clone().add(V3(Math.sin(az) * 0.014, 0, -0.004))]), 0.024, 0.006, q, undefined, LITE ? 4 : 6, undefined, mix(0.26, 0.04, nape)); }
    // loose strands before the ears and beside the face, down to the jaw
    for (const s of [-1, 1]) for (const [i, [a0, e0, x, y1, z, w]] of [[0.62, 0.56, 0.072, -0.1, 0.05, 0.0085], [0.8, 0.5, 0.082, -0.14, 0.03, 0.0105], [0.95, 0.4, 0.085, -0.085, 0.012, 0.007], [0.36, 0.6, 0.058, -0.035, 0.078, 0.0055]].entries()) lock(cr([S(s * a0, e0, 0.004), S(s * (a0 + 0.16), e0 - 0.22, 0.014), V3(s * (x + 0.004), EY + mix(0.03, y1, 0.42), HZ + z + 0.012), V3(s * (x - 0.004), EY + mix(0.03, y1, 0.78), HZ + z + 0.008), V3(s * (x - 0.012 + 0.006 * i), EY + y1, HZ + z + 0.014)]), w * (s > 0 ? 1 : 0.85), 0.0042, rnd(i + 31), undefined, LITE ? 5 : 8);
    for (const s of [-1, 1]) for (const [i, [a0, x1, y1, x2, y2, w]] of [[0.07, 0.05, 0.064, 0.0765, -0.052, 0.0135], [0.2, 0.062, 0.058, 0.08, -0.012, 0.012]].entries()) lock(cr([S(s * a0, 0.78, 0.012), S(s * (a0 + 0.12), 0.6, 0.013), V3(s * x1, EY + y1, HZ + 0.083), V3(s * (x1 + 0.019), EY + mix(y1, y2, 0.5), HZ + 0.063), V3(s * x2, EY + y2, HZ + 0.058)]), w, 0.0055, 0.45 + 0.2 * i, undefined, LITE ? 5 : 8, undefined, 0.2);
    // the ring: silver, worked
    { const u = V3(1, 0, 0), v = u.clone().cross(TD).normalize(), R = (r, h) => Array.from({ length: 12 }, (_, j) => { const a = j / 12 * TAU, k = r * (1 + (j % 2 ? 0.07 : 0)); return { p: TIE.clone().addScaledVector(TD, h).addScaledVector(u, Math.cos(a) * k).addScaledVector(v, Math.sin(a) * k), w: hw }; }); grid('tie', [R(0.02, -0.012), R(0.0275, -0.01), R(0.0255, 0), R(0.0285, 0.01), R(0.02, 0.013)], i => tone(C.silver, i === 2 ? 0.6 : 1), { closed: true }); }
    // the tail: up and over from the ring, then a wild fall on a chain of joints (cloth.js swings it)
    const P0 = TIE.clone().add(V3(0, 0.022, -0.062)), LEN = [0.1, 0.1, 0.1, 0.11], chain = []; { let par = head, prev = null; LEN.forEach((l, k) => { const b = new THREE.Group(); b.name = `tail_chain_${k}`; if (k === 0) b.position.copy(head.worldToLocal(root.localToWorld(P0.clone()))); else b.position.set(0, -LEN[k - 1], 0); par.add(b); chain.push(b); par = b; }); root.updateMatrixWorld(true); }
    const wTail = p => { const d = P0.y - p.y; if (p.z > P0.z + 0.035 && d < 0.02) return hw; if (d <= 0) return [[chain[0], 0.5], [head, 0.5]]; let k = 0, a = 0; while (k < 3 && d > a + LEN[k]) a += LEN[k++]; const t = clamp((d - a) / LEN[k]); return k < 3 ? [[chain[k], 1 - t], [chain[k + 1], t]].filter(([, w]) => w > 1e-3) : [[chain[3], 1]]; };
    const NT = LITE ? 14 : 24; for (let i = 0; i < NT; i++) { const q = rnd(i + 50), r = rnd(i + 91), a = i / NT * TAU * 2.4, sp = 0.35 + 0.65 * r, sx = Math.cos(a) * sp, sz = Math.sin(a) * sp, L = mix(0.27, 0.45, q), wild = i % 5 === 0 ? 1.7 : 1;
        const hp = 0.02 * (rnd(i + 130) - 0.35), kink = 0.022 * Math.sin(i * 2.3), out = 0.05 + 0.06 * rnd(i + 170) * wild;
        lock(cr([TIE.clone().add(V3(sx * 0.012, sz * 0.008, 0)), TIE.clone().add(V3(sx * 0.024 * wild, 0.042 + sz * 0.02 + hp, -0.03)), P0.clone().add(V3(sx * 0.046 * wild, 0.008 + sz * 0.016 + hp, -0.01 + sz * 0.032)), P0.clone().add(V3(sx * 0.07 * wild + kink * 0.6, -L * 0.36, sz * 0.05 - 0.02 * wild)), P0.clone().add(V3(sx * 0.074 * wild - kink, -L * 0.68, sz * 0.056 - 0.03 * wild)), P0.clone().add(V3(sx * (0.06 + out) + kink * 1.4, -L * (wild > 1 ? 0.86 : 1), sz * 0.05 - 0.02 - out * 0.7))]), 0.017 + 0.009 * r, 0.0105, q, (u, p) => wTail(p), LITE ? 6 : 8, P0.clone().add(V3(0, -L * 0.4, 0.0)), 0.16); }
    for (const [i, [x, y, z]] of [[0.05, 0.075, -0.075], [-0.055, 0.07, -0.09], [0.015, 0.095, -0.06], [-0.02, 0.06, -0.12]].entries()) lock(cr([TIE.clone(), TIE.clone().add(V3(x * 0.35, y * 0.75, z * 0.35)), TIE.clone().add(V3(x, y, z)), TIE.clone().add(V3(x * 1.9, y * 0.62, z * 1.8))]), 0.0125, 0.006, 0.6 + 0.1 * i, undefined, 5, TIE, 0.2);   // ends that stand up

    // ---- the cropped top: seamed, its hem torn, longer at the sides ----
    const NC = LITE ? 26 : 44, tooth = (j, k) => (j % 2 ? -1 : 0.55) * (0.5 + rnd(j + k));
    const ang = j => { const a = j / NC * TAU; return a > PI ? a - TAU : a; }, hem = j => 1.192 - 0.07 * sm(0.5, 1.15, Math.abs(ang(j))) + 0.014 * tooth(j, 11);
    const TK = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 1]; grid('top', TK.map((k, i) => Array.from({ length: NC }, (_, j) => { const y = mix(1.49, hem(j), k); return soft(y, j / NC * TAU, 0.007 + 0.005 * k * k); })), (i, j) => { const a = Math.abs(ang(j)); return tone(C.top, (Math.abs(a - 0.72) < 0.08 ? 0.72 : 1) * (i === 4 ? 0.8 : i === 2 || i === 3 ? 1.12 : 0.95)); }, { closed: true });
    grid('topIn', [0.84, 1].map((k, i) => Array.from({ length: NC }, (_, j) => soft(mix(1.49, hem(j), k), j / NC * TAU, i ? 0.012 : 0.002))), C.topLo, { closed: true });
    grid('navel', [[0, 0.0045], [-0.0045, 0], [0, -0.006]].map(([dx, dy]) => [soft(1.128 + dy, dx / 0.13, 0.0012), soft(1.128 + dy, -dx / 0.13, 0.0012)]), tone(C.skin, 0.62));
    // the straps crossed over it, one round the ribs; two square buckles where they meet
    const strap = (nm, A, wd, m = LITE ? 8 : 14, k = 1) => { trace(nm, path(A, m).map(([y, t, o]) => soft(y, t, o)), axial, wd, tone(C.strap, k), { round: 0.0035, taper: 1, edge: C.strapLo }); };
    strap('ribs', Array.from({ length: 13 }, (_, i) => [1.262 + 0.012 * Math.cos(i / 12 * TAU), i / 12 * TAU, 0.0135]), 0.029, LITE ? 20 : 34, 0.9);
    strap('sA', [[1.47, 0.95, 0.018], [1.4, 0.6, 0.02], [1.3, 0.08, 0.023], [1.235, -0.42, 0.023], [1.17, -1.1, 0.022], [1.14, -1.6, 0.02]], 0.032); strap('sB', [[1.3, 0.0, 0.017], [1.28, 0.1, 0.02], [1.225, 0.5, 0.023], [1.165, 1.05, 0.022], [1.14, 1.6, 0.02]], 0.03);
    const buckle = (nm, c, f, w, h, t, tilt, wt, k = C.silver) => { const x = V3(f.z, 0, -f.x).normalize().applyAxisAngle(f, tilt), u = f.clone().cross(x).normalize(); for (const [i, dx, dy, a, b] of [[0, 0, 1, w, t], [1, 0, -1, w, t], [2, 1, 0, t, h], [3, -1, 0, t, h], [4, 0.12, 0, w * 0.8, t * 0.6]]) box(`${nm}${i}`, c.clone().addScaledVector(x, dx * (w - t)).addScaledVector(u, dy * (h - t)), x.clone().multiplyScalar(a), f.clone().multiplyScalar(0.0036), u.clone().multiplyScalar(b), k, wt); };
    for (const [i, y, t, a] of [[0, 1.303, 0.06, 0.62], [1, 1.258, -0.21, 0.62]]) { const q = soft(y, t, i ? 0.028 : 0.033); buckle(`bk${i}`, q.p, axial(q.p), 0.0185, 0.0215, 0.0042, a, q.w); }

    // ---- the scarf: wound loose round the neck in folds, two torn points hanging on her right ----
    const NS2 = LITE ? 20 : 32, SF = [[1.55, 0.058, 0.06, 0.066, 0.02], [1.598, 0.07, 0.078, 0.078, 0.045], [1.596, 0.086, 0.098, 0.09, 0.046], [1.57, 0.098, 0.112, 0.098, 0.05], [1.553, 0.096, 0.112, 0.097, 0.05], [1.546, 0.114, 0.134, 0.106, 0.055], [1.518, 0.13, 0.148, 0.112, 0.062], [1.503, 0.128, 0.146, 0.111, 0.062], [1.498, 0.148, 0.162, 0.119, 0.066], [1.468, 0.163, 0.172, 0.124, 0.074], [1.447, 0.164, 0.17, 0.124, 0.08]];
    grid('scarf', SF.map(([y, w, f, b, dr], i) => Array.from({ length: NS2 }, (_, j) => { const th = j / NS2 * TAU, c = Math.cos(th), s = Math.sin(th), wv = 1 + 0.035 * Math.sin(th * 3 + i * 0.9) + 0.02 * Math.sin(th * 7 + i); return { p: V3(s * w * wv, y - dr * Math.pow(Math.max(0, c), 1.5) + 0.009 * Math.sin(th * 2 + i * 0.55 + 0.6) * (i > 1 ? 1 : 0), CZ + 0.006 + c * (c > 0 ? f : b) * wv), w: i < 3 ? [[spine, 0.75], [head, 0.25]] : [[spine, 1]] }; })), i => tone(C.scarf, [0.35, 0.7, 1.2, 1.05, 0.55, 1.15, 1.05, 0.55, 1.15, 1, 0.6][i]), { closed: true });
    { const m = LITE ? 9 : 15, T0 = -1.12, T1 = 0.34, low = j => { const k = j / (m - 1), a = mix(T0, T1, k); return 1.355 - 0.115 * Math.exp(-(((a + 0.62) / 0.22) ** 2)) - 0.07 * Math.exp(-(((a + 0.12) / 0.2) ** 2)) + 0.013 * tooth(j, 60); };
      grid('bib', [0, 0.25, 0.5, 0.75, 1].map(k => Array.from({ length: m }, (_, j) => { const a = mix(T0, T1, j / (m - 1)), q = soft(mix(1.45, low(j), k), a, 0.034 + 0.006 * Math.sin(j * 1.3) * k); q.w = [[spine, 1]]; return q; })), (i, j) => tone(C.scarf, 0.82 + 0.22 * Math.sin(j * 1.3))); }

    // ---- the belts, the skull, the chains ----
    const NB = LITE ? 22 : 34, band = (nm, y0, h, tilt, off, k) => grid(nm, [[-1, -0.004], [-0.8, 0.002], [0, 0.004], [0.8, 0.002], [1, -0.004]].map(([e, o]) => Array.from({ length: NB }, (_, j) => { const th = j / NB * TAU, y = y0 - tilt * Math.max(0, Math.cos(th)), q = soft(y, th, off + o); q.p.y = y + e * h / 2; q.w = [[hips, 1]]; return q; })), i => tone(C.strap, k * (i === 0 || i === 4 ? 0.55 : 1)), { closed: true });
    band('waist', 1.083, 0.03, 0, 0.004, 0.42); band('belt1', 1.077, 0.028, 0.004, 0.009, 1); band('belt2', 1.032, 0.032, 0.006, 0.013, 0.9);
    const hip = (y, th, o) => { const q = soft(y, th, o); q.w = [[hips, 1]]; return q; };
    for (const s of [-1, 1]) for (const [i, y, th] of [[0, 1.073, 0.5], [1, 1.027, 0.55], [2, 1.032, 1.2]]) { const q = hip(y, s * th, 0.0185), f = axial(q.p), x = V3(f.z, 0, -f.x); box(`lp${s}${i}`, q.p, x.multiplyScalar(0.0062), f.clone().multiplyScalar(0.0035), V3(0, 0.02, 0), C.silver, q.w); }
    {   // the skull, out from the belts
        const c = hip(1.048, 0, 0.026).p, w = [[hips, 1]], T = [[0.042, 0.004, 0.006], [0.036, 0.021, 0.019], [0.024, 0.0315, 0.026], [0.01, 0.0345, 0.0275], [-0.002, 0.0325, 0.0255], [-0.013, 0.0285, 0.0245], [-0.021, 0.021, 0.0225], [-0.032, 0.018, 0.021], [-0.041, 0.0135, 0.0175], [-0.05, 0.003, 0.009]], m = LITE ? 11 : 13;
        const RW = LITE ? T.map(r => r[0]) : T.flatMap((r, i) => (i < T.length - 1 ? [r[0], (r[0] + T[i + 1][0]) / 2] : [r[0]])), e = (x, y, cx, cy, a, b) => Math.exp(-(((x - cx) / a) ** 2) - ((y - cy) / b) ** 2), hole = (nm, x, y, P) => grid(nm, [P.map(() => ({ p: V3(c.x + x, c.y + y, c.z + 0.0165), w, t: `${nm}.c` })), P.map(([a, b]) => ({ p: V3(c.x + x + a, c.y + y + b, c.z - 0.0125 + Math.cos(Math.asin(clamp((x + a) / 0.036, -1, 1))) * 0.0262), w }))], '#141216', { closed: true });
        for (const s of [-1, 1]) hole(`skE${s}`, s * 0.0138, 0.0005, Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU; return [Math.cos(a) * 0.0088, Math.sin(a) * 0.0072 + s * Math.cos(a) * 0.0022]; })); hole('skN', 0, -0.0155, [[0, 0.006], [-0.0042, -0.004], [0, -0.0025], [0.0042, -0.004]]); for (let i = -2; i <= 2; i++) hole(`skT${i}`, i * 0.0062, -0.0315, [[-0.0009, 0.006], [-0.0009, -0.007], [0.0009, -0.007], [0.0009, 0.006]]);
        grid('skull', RW.map(y => { const [hwid, d] = curve(T, y); return Array.from({ length: m }, (_, j) => { const a = mix(-1.62, 1.62, j / (m - 1)), x = Math.sin(a) * hwid, ax = Math.abs(x), dz = -0.004 * e(ax, y, 0.0135, 0.0, 0.0075, 0.0072) - 0.003 * e(ax, y, 0, -0.0155, 0.004, 0.005) + 0.0035 * e(ax, y, 0.013, 0.0115, 0.011, 0.004) + 0.003 * e(ax, y, 0.022, -0.012, 0.007, 0.005); return { p: V3(c.x + x, c.y + y, c.z - 0.012 + Math.cos(a) * d + dz), w }; }); }),
            (i, j, p) => { const x = Math.abs(p.x - c.x), y = p.y - c.y; return tone(C.bone, 1.05 - 0.3 * e(x, y, 0.0135, 0, 0.011, 0.01) - 0.35 * sm(-0.012, -0.045, y) - 0.3 * sm(0.02, 0.034, x)); });
    }
    const link = (nm, c, t, side, w, r = 0.0128) => { const N = 6, tn = t.clone().normalize(), o = side.clone().cross(tn).normalize(), Q = (k, h) => Array.from({ length: N }, (_, i) => { const a = i / N * TAU; return { p: c.clone().addScaledVector(tn, Math.cos(a) * r * 1.25 * k).addScaledVector(side, Math.sin(a) * r * 0.72 * k).addScaledVector(o, h), w }; }); grid(nm, [Q(0.62, 0), Q(0.85, 0.0026), Q(1.12, 0), Q(0.85, -0.0026)], i => tone(C.silver, i === 1 ? 1.05 : 0.6), { closed: true }); };
    for (const s of [-1, 1]) for (const [q, a, b, y0, y1, sag, gl] of [[0, 0.5, 1.2, 1.008, 1.016, 0.085, 0.3], [1, 0.18, 1.28, 0.998, 0.985, 0.125, 0.45]]) { const m = LITE ? 9 : 10, P = u => { const o = hip(Math.max(0.9, mix(y0, y1, u) - 0), s * mix(a, b, u), 0.024 + 0.012 * Math.sin(PI * u)); o.p.y = mix(y0, y1, u) - sag * 4 * u * (1 - u); return o; }, th = s > 0 ? legs.L.thigh : legs.R.thigh;
        const wt = u => { const k = gl * Math.sin(PI * u); return [[hips, 1 - k], [th, k]].filter(([, w]) => w > 1e-3); }; if (LITE) trace(`ch${s}${q}`, Array.from({ length: m }, (_, i) => ({ ...P(i / (m - 1)), w: wt(i / (m - 1)) })), axial, 0.009, C.silver, { round: 0.004, taper: 1 }); else for (let i = 0; i < m; i++) { const u = (i + 0.5) / m, t = P(u + 0.02).p.sub(P(u - 0.02).p).normalize(), out = axial(P(u).p), sd = t.clone().cross(out).normalize(); link(`ch${s}${q}_${i}`, P(u).p, t, i % 2 ? sd : out, wt(u)); } }

    // ---- the cloak: from the shoulders down the back, open in front, its hem in long torn points; on three joints of its own ----
    const pivot = () => { const g = new THREE.Group(); g.position.copy(hips.worldToLocal(root.localToWorld(V3(0, 1.07, CZ)))); hips.add(g); return g; }, back = pivot(), flapL = pivot(), flapR = pivot(); root.updateMatrixWorld(true);
    const SK = [[1.505, 0.165, 0.1, 0.112, 0], [1.42, 0.192, 0.1, 0.14, 0], [1.25, 0.196, 0.11, 0.138, 0], [1.1, 0.178, 0.135, 0.12, 0.05], [1.0, 0.196, 0.152, 0.135, 0.4], [0.9, 0.212, 0.165, 0.16, 0.85], [0.76, 0.232, 0.18, 0.192, 1], [0.6, 0.258, 0.192, 0.224, 1], [0.42, 0.292, 0.206, 0.262, 1], [0.12, 0.34, 0.225, 0.315, 1]];
    const OPT = [[1.505, 1.5], [1.42, 1.72], [1.25, 1.86], [1.12, 1.6], [1.0, 1.0], [0.8, 0.86], [0.5, 0.78], [0.12, 0.72]], OP = y => curve(OPT, y)[0];
    const skirt = (y, th, o = 0) => { const [w, df, db, k] = curve(SK, y), a = th > PI ? th - TAU : th, fold = 1 + (0.05 * Math.sin(th * 8 + 0.6) + 0.02 * Math.sin(th * 17)) * sm(1.35, 0.5, y), c = Math.cos(th), sn = Math.sin(th), x = sn * (w * fold + o), z = c * ((c > 0 ? df : db) * fold + o), r = Math.hypot(x, z), need = y > 0.82 && y < 1.4 ? Math.max(...[-0.14, 0, 0.14].map(d => K.on(y, th + d).r)) + 0.014 + 0.021 * sm(0.92, 0.98, y) * sm(1.18, 1.1, y) + o : 0, m = clamp(need / r, 1, 1.3);
        const kk = clamp(k), f = a > 0 ? flapL : flapR, bb = sm(1.75, 2.35, Math.abs(a)), up = sm(1.04, 1.18, y); return { p: V3(x * m, y, CZ + z * m), w: [[spine, up], [hips, (1 - up) * (1 - kk)], [f, (1 - up) * kk * (1 - bb)], [back, (1 - up) * kk * bb]].filter(([, q]) => q > 1e-3) }; };
    const NK = LITE ? 30 : 56, KY = LITE ? [0, 0.12, 0.26, 0.36, 0.48, 0.66, 0.84, 1] : [0, 0.07, 0.16, 0.25, 0.32, 0.4, 0.5, 0.62, 0.74, 0.87, 1], cut = j => { const e = Math.min(j, NK - j) / NK; return 0.27 + (j % 2 ? -0.045 - 0.08 * rnd(j + 200) : 0.02 + 0.055 * rnd(j + 300)) - 0.05 * sm(0.12, 0, e) + (j % 7 === 3 ? 0.07 : 0); };
    const cl = (o, rows = KY) => rows.map(k => Array.from({ length: NK + 1 }, (_, j) => { const y = mix(1.505, cut(j), k); return skirt(y, mix(OP(y), TAU - OP(y), j / NK), o); }));
    grid('cloak', cl(0), (i, j) => tone(C.cloak, 0.95 + 0.28 * Math.sin(j / NK * 5 * TAU + 0.6))); grid('cloakIn', cl(-0.015, KY.filter((_, i) => LITE || i % 2 === 0)), C.cloakIn);
    grid('hood', [[1.545, 0.09, 0.098], [1.55, 0.112, 0.128], [1.525, 0.14, 0.158], [1.48, 0.15, 0.172], [1.43, 0.13, 0.17], [1.39, 0.08, 0.15]].map(([y, w, b], i) => Array.from({ length: 13 }, (_, j) => { const u = j / 6 - 1, a = u * 1.35; return { p: V3(Math.sin(a) * w, y - 0.045 * (1 - u * u) * (i / 5), CZ - Math.cos(a) * b * (1 + 0.05 * Math.sin(j * 2))), w: [[spine, 1]] }; })), i => tone(C.cloak, [0.6, 1.3, 1.15, 1, 0.9, 0.7][i]));   // its hood, fallen back
    // two panels of the top's stuff over the hips, a strap round her left one
    for (const s of [-1, 1]) { const m = LITE ? 6 : 10, a = (k, y) => { const t = mix(0.66 + 0.1 * sm(1.0, 0.7, y), 1.52, k); return s > 0 ? t : TAU - t; }, lowP = j => 0.7 - 0.05 * (j / m) + 0.018 * tooth(j, 400 + s);
        grid(`panel${s}`, [0, 0.2, 0.4, 0.6, 0.8, 1].map(k => Array.from({ length: m + 1 }, (_, j) => { const y = mix(1.1, lowP(j), k); return skirt(y, a(j / m, y), 0.012 + 0.004 * Math.sin(j * 1.7)); })), (i, j) => tone(C.top, (j % 3 ? 1 : 0.82) * (1.05 - 0.05 * i)));
        const Q = [0, 0.2, 0.4, 0.6, 0.8, 1].map(k => skirt(0.985 - 0.012 * k, a(k, 0.98), 0.02)); trace(`pst${s}`, Q, axial, 0.03, C.strap, { round: 0.003, taper: 1 }); const q = skirt(0.98, a(0.5, 0.98), 0.026); buckle(`pbk${s}`, q.p, axial(q.p), 0.015, 0.019, 0.004, 0, q.w); }

    // ---- the arms: torn sleeves, a band, the shoulder plates, the bracers and gloves ----
    for (const [sd, s] of [['L', 1], ['R', -1]]) {
        const up = arms[sd].upper, fo = arms[sd].fore, uw = [[up, 1]], fw = [[fo, 1]], ARM = facesOf(v => /^arms\./.test(tagOf(v)) && bp.getX(v) * s > 0), UY = at(up).y, FY = at(fo).y, fa = s * PI / 2, M = LITE ? 14 : 22;
        const AU = limbSurf(ARM, [UY - 0.02, UY - 0.06, UY - 0.1, UY - 0.15, UY - 0.2, UY - 0.25], uw, { top: 0.075 }), oA = y => p => V3(p.x - AU.c(y).x, 0, p.z - AU.c(y).z).normalize(); AU.c = y => AU(y, 0).p.lerp(AU(y, PI).p, 0.5);
        grid(`slv${sd}`, [0, 0.4, 0.75, 1].map((k, i) => Array.from({ length: M }, (_, j) => AU(UY + mix(-0.03, -0.135 + 0.017 * tooth(j, 500 + s) - 0.03 * Math.max(0, Math.cos(j / M * TAU - fa)), k), j / M * TAU, 0.007 + 0.009 * k))), (i, j) => tone(C.cloak, 0.95 + 0.25 * Math.sin(j * 1.5)), { closed: true });
        { const y = UY - 0.185, Q = Array.from({ length: M + 1 }, (_, j) => AU(y, j / M * TAU, 0.002)); trace(`aband${sd}`, Q, oA(y), 0.021, C.strapLo, { round: 0.0025, taper: 1 }); }
        // four plates stepping down the shoulder, each edged in lighter worn steel, the edge standing out in a point
        const o0 = at(up, -s * 0.01, -0.03, 0), sh = (el, a, off) => { const d = V3(s * Math.cos(el) * Math.cos(a), Math.sin(el) * Math.cos(a), Math.sin(a)), h = clamp(cast(ARM, o0, d)?.r ?? 0.066, 0.06, 0.078); return { p: o0.clone().addScaledVector(d, h + off), w: [[up, 0.72], [spine, 0.28]] }; };
        grid(`cap${sd}`, [2.3, 1.7, 1.1, 0.5, -0.1].map(e => Array.from({ length: 9 }, (_, j) => sh(e, mix(-1.35, 1.35, j / 8), 0.005))), C.cloak);   /* (the cloak's stuff under them) */
        [[2.1, 1.1, 1.08, 0.032], [1.36, 0.62, 1.2, 0.027], [0.86, 0.16, 1.18, 0.02], [0.4, -0.34, 1.1, 0.013]].forEach(([e0, e1, wa, off], i) => {
            const m = LITE ? 6 : 10, pt = a => 0.17 * Math.pow(Math.cos(a / wa * PI / 2), 1.5) + 0.03 * Math.cos(a * 9 + i), row = (k, o) => Array.from({ length: m + 1 }, (_, j) => { const a = mix(-wa, wa, j / m); return sh(mix(e0, e1, k) - pt(a) * k, a, off + o + 0.012 * k * k); });
            grid(`pl${sd}${i}`, [[0, 0], [0.3, 0.004], [0.65, 0.006], [0.88, 0.007]].map(([k, o]) => row(k, o)), (r, j) => col(C.metal).lerp(col(C.rust), 0.45 * rnd(j * 3 + r + i * 20)).multiplyScalar(j === m / 2 ? 1.15 : 0.95));
            grid(`plR${sd}${i}`, [[0.86, 0.0075], [0.9, 0.012], [1, 0.011], [1.01, 0.002]].map(([k, o]) => row(k, o)), r => tone(C.metalHi, [0.6, 1, 0.9, 0.45][r])); });
        // the bracer: a leather sleeve, two straps, and on the outside the flame-worked plate, its tongues standing off the arm
        const FS = limbSurf(ARM, [FY - 0.02, FY - 0.06, FY - 0.1, FY - 0.14, FY - 0.18, FY - 0.22, FY - 0.26], fw, { top: 0.066 }), fc = y => FS(y, 0).p.lerp(FS(y, PI).p, 0.5), oF = p => { const c = fc(p.y); return V3(p.x - c.x, 0, p.z - c.z).normalize(); };
        grid(`br${sd}`, [[-0.022, 0.001], [-0.026, 0.0065], [-0.06, 0.0045], [-0.12, 0.004], [-0.18, 0.004], [-0.236, 0.005], [-0.24, 0.001]].map(([y, o], i) => Array.from({ length: M }, (_, j) => FS(FY + y - (i < 2 ? 0.014 * (j % 2) : 0), j / M * TAU, o))), i => tone(C.glove, i < 2 ? 0.7 : 1), { closed: true });
        for (const [i, y] of [[0, -0.05], [1, -0.105], [2, -0.2]]) trace(`bs${sd}${i}`, Array.from({ length: M + 1 }, (_, j) => FS(FY + y, j / M * TAU, 0.0055)), oF, 0.017, C.strap, { round: 0.0025, taper: 1 });
        const VY = LITE ? 9 : 17, saw = v => (v * 5.5) % 1, wa = v => mix(0.98, 0.72, v) + 0.2 * (1 - saw(v)) * (v < 0.97 ? 1 : 0), FP = (v, u, o) => FS(FY - 0.05 - 0.182 * v + 0.026 * (1 - Math.abs(u)) * (1 - 2 * v), fa + u * wa(v), o);
        grid(`fl${sd}`, Array.from({ length: VY }, (_, i) => [-1, -0.94, -0.5, 0, 0.5, 0.94, 1].map((u, j) => FP(i / (VY - 1), u, j === 0 || j === 6 ? 0.003 : 0.0095 + 0.005 * (1 - u * u)))), (i, j) => tone(C.bronze, j === 0 || j === 6 ? 0.5 : 0.78 + 0.1 * (i % 2)));
        for (const [i, [v0, u0, v1, u1, v2, u2, w]] of [[0.96, 0.1, 0.62, -0.45, 0.3, -0.12, 0.017], [0.78, 0.5, 0.42, 0.12, 0.1, 0.42, 0.018], [0.5, -0.62, 0.24, -0.62, 0.02, -0.2, 0.016], [0.98, -0.35, 0.82, -0.6, 0.6, -0.78, 0.012], [0.4, 0.75, 0.22, 0.85, 0.05, 0.72, 0.012]].slice(0, LITE ? 3 : 5).entries()) trace(`fr${sd}${i}`, path([[v0, u0, 0], [v1, u1, 0], [v2, u2, 0]], LITE ? 5 : 8).map(([v, u]) => FP(v, u, 0.0125 + 0.004 * (1 - u * u))), oF, w, C.bronzeHi, { round: 0.0075, taper: 0.05, edge: null });
        { const HY = [FY - 0.255, FY - 0.29, FY - 0.32, FY - 0.35], HS = limbSurf(ARM, HY, fw, { top: 0.06 }); grid(`gk${sd}`, [0, 0.35, 0.7, 1].map(k => Array.from({ length: 9 }, (_, j) => { const u = j / 4 - 1; return HS(FY - 0.268 - (0.058 + 0.008 * (j % 2 ? 1 : -1)) * k, fa + u * 0.95, 0.003 + 0.004 * (1 - u * u)); })), (i, j) => tone(C.bronze, j % 2 ? 1.1 : 0.85)); }   // the plate on the back of the glove
    }

    // ---- the legs: loose trousers, crossed straps, knee plates, the greaves in three points ----
    for (const [sd, s] of [['L', 1], ['R', -1]]) {
        const th = legs[sd].thigh, sn = legs[sd].shin, LEG = facesOf(v => /^legs\./.test(tagOf(v)) && bp.getX(v) * s > 0), tw = [[th, 1]], sw = [[sn, 1]], KN = at(sn).y, M = LITE ? 14 : 20, TS = limbSurf(LEG, [0.84, 0.79, 0.74, 0.69, 0.64, 0.59, 0.55], tw, { top: 0.108 }), SS = limbSurf(LEG, [KN + 0.05, KN + 0.02, KN - 0.02, KN - 0.06, KN - 0.12, KN - 0.18, KN - 0.24, KN - 0.3, KN - 0.36, KN - 0.4], sw, { top: 0.08 });
        const ctr = S0 => y => S0(y, 0).p.lerp(S0(y, PI).p, 0.5), tc = ctr(TS), sc = ctr(SS), oT = p => { const c = tc(p.y); return V3(p.x - c.x, 0, p.z - c.z).normalize(); };
        grid(`tr${sd}`, [[0.83, 0.002], [0.79, 0.009], [0.74, 0.012], [0.7, 0.009], [0.66, 0.014], [0.62, 0.01], [0.585, 0.017], [0.56, 0.013], [0.545, 0.002]].map(([y, o], i) => Array.from({ length: M }, (_, j) => { const a = j / M * TAU, inn = Math.max(0, -Math.sin(a) * s); return TS(y + 0.006 * Math.sin(a * 2 + i), a, o * (1 - 0.7 * inn * sm(0.62, 0.78, y)) + 0.004 * Math.sin(a * 5 + i * 1.7)); })), (i, j) => col(C.trousers).lerp(col(C.trousersHi), 0.5 + 0.5 * Math.sin(j / M * TAU * 5 + i * 1.7)), { closed: true });
        const wrap = (nm, y0, d, ph) => trace(nm, Array.from({ length: M + 1 }, (_, j) => { const a = j / M * TAU; return TS(y0 + d * Math.cos(a - ph), a, 0.0165); }), oT, 0.024, C.strap, { round: 0.0025, taper: 1 });
        wrap(`ts${sd}a`, 0.755, 0.012, 0); wrap(`ts${sd}b`, 0.7, 0.05 * s, s * 1.45);
        { const a = s * 0.62, y = 0.752, q = TS(y, a, 0.022), f = oT(q.p), x = V3(f.z, 0, -f.x), R = (r, h) => Array.from({ length: 10 }, (_, i) => { const t = i / 10 * TAU; return { p: q.p.clone().addScaledVector(x, Math.cos(t) * r).add(V3(0, Math.sin(t) * r, 0)).addScaledVector(f, h), w: tw }; }); grid(`tring${sd}`, [R(0.0135, 0), R(0.0165, 0.004), R(0.021, 0.003), R(0.0225, -0.002)], C.silver, { closed: true }); }
        // the boot's shaft in dark steel
        grid(`bt${sd}`, [[-0.05, 0.001], [-0.056, 0.006], [-0.12, 0.004], [-0.2, 0.003], [-0.28, 0.003], [-0.35, 0.003], [-0.385, 0.007], [-0.39, 0.001]].map(([y, o]) => Array.from({ length: M }, (_, j) => SS(KN + y, j / M * TAU, o))), i => tone(C.metalLo, i === 1 ? 1.25 : 1), { closed: true });
        const plate = (nm, y0, y1, wA, off, dip, peak, w, flare = 0.008, k0 = 1) => { const m = LITE ? 6 : 10, V = [0, 0.3, 0.65, 0.9, 1], P = (k, j, o) => { const u = j / m * 2 - 1, e = 1 - Math.abs(u), y = mix(y0 + peak * e, y1 - dip * e, k); return SS(clamp(y, KN - 0.4, KN + 0.07), u * wA, off + 0.01 * Math.pow(e, 0.8) + flare * k + o, w); };
            grid(nm, V.map(k => Array.from({ length: m + 1 }, (_, j) => P(k, j, 0))), (i, j) => col(C.metal).lerp(col(C.rust), 0.4 * rnd(i * 7 + j * 3 + y0 * 90)).multiplyScalar(k0 * (j === m / 2 ? 1.2 : j < m / 2 ? 1.02 : 0.86))); grid(`${nm}R`, [[0.92, 0.001], [0.95, 0.005], [1.02, 0.003]].map(([k, o]) => Array.from({ length: m + 1 }, (_, j) => P(k, j, o))), C.metalHi); };
        plate(`gr${sd}3`, KN - 0.17, KN - 0.35, 1.36, 0.002, 0.02, 0, sw, 0.002); plate(`gr${sd}2`, KN - 0.115, KN - 0.185, 1.36, 0.005, 0.045, 0, sw, 0.005); plate(`gr${sd}1`, KN - 0.066, KN - 0.13, 1.4, 0.008, 0.045, -0.02, sw, 0.007);
        {   // the knee: a faceted plate, six-sided, on the thigh and the shin both
            const w = [[sn, 0.55], [th, 0.45]], m = LITE ? 6 : 10, V = [0, 0.2, 0.45, 0.7, 1], hwd = v => mix(0.55, 1.0, Math.sin(PI * mix(0.18, 0.86, v))), P = (v, j, o) => { const u = j / m * 2 - 1, e = 1 - Math.abs(u); return SS(mix(KN + 0.066 + 0.014 * e, KN - 0.032 - 0.022 * e, v), u * hwd(v), 0.012 + 0.02 * e * Math.sin(PI * mix(0.12, 0.9, v)) + o, w); };
            grid(`kn${sd}`, V.map(v => Array.from({ length: m + 1 }, (_, j) => P(v, j, 0))), (i, j) => col(C.metal).lerp(col(C.rust), 0.5 * rnd(i * 5 + j)).multiplyScalar((j < m / 2 ? 1.1 : 0.88) * (i < 2 ? 1.12 : 0.95))); for (const [q, v0, v1] of [[0, -0.02, 0.05], [1, 0.95, 1.02]]) grid(`knR${sd}${q}`, [0, 0.5, 1].map(k => Array.from({ length: m + 1 }, (_, j) => P(mix(v0, v1, k), j, k === 0.5 ? 0.0045 : 0))), C.metalHi);
        }
        for (const y of [KN + 0.02]) trace(`knS${sd}`, Array.from({ length: M + 1 }, (_, j) => SS(y, j / M * TAU, 0.012, [[sn, 0.5], [th, 0.5]])), p => { const c = sc(p.y); return V3(p.x - c.x, 0, p.z - c.z).normalize(); }, 0.02, C.strap, { taper: 1 });
        // the foot: two plates over the instep
        const ft = at(sn).setY(0); for (const [i, z0, z1, h0, h1, wd] of [[0, -0.03, 0.06, 0.135, 0.085, 0.045], [1, 0.045, 0.1, 0.092, 0.06, 0.047]]) { const m = 6, R = (k, o) => Array.from({ length: m + 1 }, (_, j) => { const a = mix(-1.45, 1.45, j / m), e = Math.cos(a); return { p: V3(ft.x + Math.sin(a) * (wd + o), Math.max(0.02, mix(h0, h1, k) * (0.3 + 0.7 * e) + o), ft.z + mix(z0, z1, k) + 0.018 * e * k), w: sw }; }); grid(`sb${sd}${i}`, [R(0, 0.002), R(0.5, 0.004), R(0.9, 0.005)], (r, j) => tone(C.metal, j < 3 ? 1.08 : 0.9)); grid(`sbR${sd}${i}`, [R(0.88, 0.006), R(0.95, 0.009), R(1.02, 0.004)], C.metalHi); }
    }

    { const ca = mesh.geometry.attributes.color, g = col(C.glove); const fi = ['L', 'R'].map(q => B.indexOf(arms[q].fore)), fy = at(arms.L.fore).y - 0.22; for (const v of facesOf(v => bp.getY(v) < fy && [0, 1, 2, 3].some(q => bw.getComponent(v, q) > 0.5 && fi.includes(bi.getComponent(v, q))))) for (let k = 0; k < 3; k++) ca.setXYZ(v + k, g.r, g.g, g.b); }   /* (the thumbs in the gloves too) */
    // ---- one mesh; the base's own head taken away ----
    const torsoV = new Set(facesOf(v => /^torso\./.test(tagOf(v))));   /* (what the top and the greaves hide goes too) */
    { const hb = B.indexOf(head); dropFaces(mesh, v => { let w = 0; for (let q = 0; q < 4; q++) if (bi.getComponent(v, q) === hb) w += bw.getComponent(v, q); const y = bp.getY(v), x = Math.abs(bp.getX(v)); return w > 0.35 || y > 1.54 || (torsoV.has(v - v % 3) && y > 1.235 && (y < 1.475 || x < 0.1)) || (y > 0.14 && y < 0.4 && x > 0.02); }); }
    K.finish([...B, back, flapL, flapR, ...chain], 'seraphina_rebel');
    let tail = 0;
    return { ...body0, skull: SKULL, hipOut: 0.05, chains: [...(body0.chains ?? []), { bones: chain, tip: V3(0, -LEN[3], 0), thick: 0.13 }],
        late({ t, dt = 0.016, amp = 0, run = 0, jog = 0, air = 0, hips: hp, swim = 0, fall = 0, seated }) {   // the cloak hangs and trails, clear of the leg behind; its fronts part for the knees
            const hx = hp.rotation.x, tL = legs.L.thigh.rotation.x, tR = legs.R.thigh.rotation.x, wave = Math.sin(t * 3.1) * 0.02 + Math.sin(t * 9) * 0.03 * jog, trail = 0.05 * amp + 0.16 * jog + 0.2 * run + 0.25 * air + 0.55 * fall + 0.5 * swim, behind = Math.max(tL, tR);
            const clear = L => { const a = hx + L.thigh.rotation.x, b = a + L.shin.rotation.x, kz = 0.45 * Math.sin(a), ky = 0.14 + 0.45 * Math.cos(a), fz = kz + 0.4 * Math.sin(b), fy = ky + 0.4 * Math.cos(b); return Math.max(0, Math.atan2(kz + 0.07, ky) - 0.24, fz > 0 ? Math.atan2(fz + 0.09, fy) - 0.29 : 0); }, cL = jog * clear(legs.L), cR = jog * clear(legs.R);
            tail += (Math.min(0.95, Math.max(cL, cR)) - tail) * (1 - Math.exp(-dt * 16));
            back.rotation.x = seated ? 0.12 : Math.max(trail + wave - hx * 0.75 * (1 - swim), behind * 0.62 + 0.02, tail, -hx * 0.18);
            for (const [f, a, sd, c] of [[flapL, tL, 1, cL], [flapR, tR, -1, cR]]) { const up = Math.max(0, -a - Math.max(0, hx) * 0.4); f.rotation.x = seated ? -0.45 : Math.max(-0.2, Math.min(0.62, trail * 0.8 + wave - hx * 0.6 * (1 - swim) + (a > 0 ? a * 0.4 : a * 0.14), 9), 0.75 * c); f.rotation.z = sd * (seated ? 0.62 : Math.min(0.55, 0.03 + up * 0.36 + 0.4 * fall + 0.12 * air)); }
        } };
}
