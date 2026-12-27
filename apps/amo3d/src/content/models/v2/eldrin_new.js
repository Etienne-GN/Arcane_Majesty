// Eldrin Nightshade, the new model (2026-12-27), after the user's picture: docs/3d/characters/eldrin_reference.png.
// The body is the male base's own (its layer, its joints, its hands and feet); the face, the hair and the clothes are his:
// a sculpted head (tables of widths and depths, then the brow, the sockets, the nose, the lips laid on it), swept dark hair
// made of locks, stubble shaded into the skin, a crimson coat with a tall collar and wide lapels, a black waistcoat with gold
// scrolls under two crossed straps, a wide belt, a satchel, tooled bracers. Lit round (softNormals): no facets.
// Everything of his is one mesh on the body's joints, plus three for the coat's tails.
import * as THREE from 'three';
import { buildBase } from './base.js';
import { createSkin } from './skin.js';
import { softNormals } from '../../../engine/softNormals.js';
import { LITE } from '../../../engine/lib.js';

const C = { coat: '#8f0f19', coatIn: '#570a11', coatLo: '#8a101a', vest: '#1b1719', shirt: '#17151a', leather: '#4e2c1d', leatherDark: '#321c13', oxblood: '#4a1515', gold: '#b98732', goldHi: '#e2b45a', trousers: '#1e1a1a', boot: '#4a2d1f', skin: '#cf9870', lip: '#a85c4c', beard: '#3a281f', hair: '#1e130d', hairHi: '#54301b' };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), col = h => new THREE.Color(h), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const PI = Math.PI, TAU = PI * 2;
const curve = (T, v) => {   /* a table [[v, ...values]…], v falling: eased between its rows */
    if (v >= T[0][0]) return T[0].slice(1); for (let i = 1; i < T.length; i++) if (v >= T[i][0]) {
        const a = T[i - 1], b = T[i], t = (v - a[0]) / (b[0] - a[0]), p = T[i - 2] ?? a, q = T[i + 1] ?? b;
        return a.slice(1).map((A, k) => { const B = b[k + 1], h = b[0] - a[0], m0 = (B - p[k + 1]) / ((b[0] - p[0]) || 1) * h, m1 = (q[k + 1] - A) / ((q[0] - a[0]) || 1) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * A + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * B + (t3 - t2) * m1; });
    } return T.at(-1).slice(1); };

// ---- the head: y from the eyes' line, z from the head's middle; [y, half-width, front, back, the jaw's rise at the sides, squareness] ----
const LOW = 0.022;   /* (the head seated this much lower: the user, 2026-12-27, the neck too long) */
const HEAD = [
    [0.126, 0.0038, 0.0, -0.022, 0, 2], [0.121, 0.0304, 0.036, -0.062, 0, 2], [0.108, 0.0532, 0.066, -0.091, 0, 2.05], [0.085, 0.0703, 0.09, -0.109, 0, 2.15],
    [0.055, 0.0784, 0.102, -0.118, 0, 2.3], [0.025, 0.0808, 0.107, -0.119, 0, 2.35], [0, 0.0808, 0.105, -0.115, 0, 2.35], [-0.03, 0.0798, 0.103, -0.106, 0, 2.25],
    [-0.06, 0.0745, 0.101, -0.094, 0.002, 2.2], [-0.08, 0.0715, 0.1, -0.084, 0.007, 2.2], [-0.1, 0.0665, 0.099, -0.075, 0.016, 2.2], [-0.118, 0.0595, 0.0965, -0.069, 0.027, 2.25], [-0.131, 0.052, 0.09, -0.066, 0.036, 2.3],
    [-0.1385, 0.0465, 0.079, -0.064, 0.04, 2.25], [-0.1425, 0.045, 0.064, -0.063, 0.04, 2.1], [-0.146, 0.051, 0.05, -0.066, 0.036, 2], [-0.152, 0.054, 0.042, -0.067, 0.029, 2], [-0.17, 0.0565, 0.039, -0.068, 0.016, 2], [-0.21, 0.054, 0.037, -0.06, 0, 2],
];
const G = (x, y, cx, cy, sx, sy, a) => a * (Math.exp(-(((Math.abs(x) - cx) / sx) ** 2) - ((y - cy) / sy) ** 2));
function relief(x, y) {   /* what lies on the face, out from it */
    let d = G(x, y, 0.04, 0.02, 0.027, 0.009, 0.006) + G(x, y, 0, 0.018, 0.015, 0.012, 0.0035);   // the brow
    d += G(x, y, 0.0385, -0.002, 0.0195, 0.0135, -0.0105) + G(x, y, 0.0195, 0.0, 0.008, 0.013, -0.006);   // the sockets
    d += G(x, y, 0.057, -0.032, 0.02, 0.014, 0.005) + G(x, y, 0.053, -0.072, 0.017, 0.022, -0.004);   // the cheekbones, the hollow under them
    const t = clamp((0.016 - y) / 0.063), tip = y < -0.047 ? Math.exp(-(((y + 0.047) / 0.0085) ** 2)) : 1;   // the nose: long, straight
    d += (0.007 + 0.0215 * Math.pow(t, 1.1)) * tip * Math.exp(-((x / (0.0082 + 0.0042 * t)) ** 2)) * sm(0.034, 0.012, y);
    d += G(x, y, 0.0148, -0.0485, 0.0062, 0.0068, 0.0095);   // its wings
    d += G(x, y, 0, -0.079, 0.034, 0.021, 0.0045) + G(x, y, 0.006, -0.0745, 0.016, 0.0046, 0.0034) + G(x, y, 0, -0.0895, 0.02, 0.0062, 0.0046) + G(x, y, 0, -0.0818, 0.026, 0.0018, -0.0035);   // the mouth
    d += G(x, y, 0, -0.1035, 0.022, 0.007, -0.0022) + G(x, y, 0, -0.12, 0.026, 0.0125, 0.007);   // the chin
    return d;
}
const ROWS = [0.126, 0.121, 0.108, 0.085, 0.062, 0.042, 0.03, 0.022, 0.014, 0.0065, 0, -0.0065, -0.013, -0.021, -0.03, -0.037, -0.0435, -0.0485, -0.0535, -0.059, -0.065, -0.0705, -0.0745, -0.0782, -0.0818, -0.0855, -0.0895, -0.0945, -0.1015, -0.109, -0.116, -0.123, -0.131, -0.1365, -0.141, -0.1455, -0.151, -0.17, -0.21];
const FR = (LITE ? [0, 0.1, 0.22, 0.39, 0.58, 0.78, 0.945, 1] : [0, 0.05, 0.1, 0.155, 0.22, 0.3, 0.39, 0.48, 0.58, 0.68, 0.78, 0.87, 0.945, 1]), BK = LITE ? [0.8, 0.28, 0] : [0.95, 0.8, 0.55, 0.28, 0];
const faceAt = (x, y) => { const [w, f, , , n] = curve(HEAD, y), s = Math.min(0.999, Math.pow(Math.abs(x) / w, n / 2)); return f * Math.pow(Math.sqrt(1 - s * s), 2 / n) + relief(x, y); };

function skinTone(x, y, z) {   /* the skin's colour there: warm cheeks, shaded sockets, the lips, the stubble */
    const c = col(C.skin), ax = Math.abs(x), front = sm(0.0, 0.05, z);
    c.lerp(col('#c07a5c'), 0.22 * Math.exp(-(((ax - 0.045) / 0.022) ** 2) - ((y + 0.035) / 0.02) ** 2) + 0.2 * Math.exp(-((ax / 0.014) ** 2) - ((y + 0.04) / 0.013) ** 2));
    c.lerp(col('#7a4c38'), 0.42 * Math.exp(-(((ax - 0.036) / 0.022) ** 2) - ((y - 0.004) / 0.011) ** 2) * front);
    const line = mix(-0.074, -0.03, sm(0.034, 0.078, ax)), jaw = sm(line + 0.016, line - 0.02, y) * sm(-0.185, -0.15, y) * sm(-0.06, -0.01, z);
    const lipW = 0.028, lips = ax < lipW && z > 0.05 ? sm(0.0035, 0, Math.abs(y + 0.082) - 0.0108 * Math.pow(1 - (ax / lipW) ** 2, 0.6)) : 0;
    const tache = sm(0.05, 0.024, ax) * sm(-0.053, -0.066, y) * sm(-0.1, -0.08, y) * front;
    c.lerp(col(C.beard), 0.5 * Math.max(jaw, tache) * (1 - lips)); c.lerp(col(C.lip), 0.75 * lips);
    if (lips > 0.4 && Math.abs(y + 0.0818) < 0.0012) c.multiplyScalar(0.42);
    if (ax < 0.016 && y < -0.052 && y > -0.0545 && z > 0.09) c.multiplyScalar(0.62);
    return c;
}

const drop = (m, gone) => { const g = m.geometry, K = m.userData.editKeys, keep = []; for (let v = 0; v < K.length; v += 3) if (![0, 1, 2].every(k => gone(v + k))) keep.push(v);
    const was = g.groups.map(q => ({ ...q })), NG = was.map(q => ({ start: 0, count: 0, materialIndex: q.materialIndex })); for (const v of keep) { const q = was.findIndex(r => v >= r.start && v < r.start + r.count); if (q >= 0) NG[q].count += 3; } let at0 = 0; for (const q of NG) { q.start = at0; at0 += q.count; } g.groups = NG;
    for (const [nm, A] of Object.entries(g.attributes)) { const z = A.itemSize, out = new A.array.constructor(keep.length * 3 * z); keep.forEach((v, i) => out.set(A.array.subarray(v * z, (v + 3) * z), i * 3 * z)); g.setAttribute(nm, new THREE.BufferAttribute(out, z, A.normalized)); }
    m.userData.editKeys = keep.flatMap(v => [K[v], K[v + 1], K[v + 2]]); };

// His head, hair and skin on a body dressed by the wardrobe (armour, a robe, a hood…): whatever he wears, it is still him.
export const eldrinDressed = { skin: C.skin, look: L => ({ ...L, facialHair: { style: 'none' }, hair: { ...L.hair, style: 'bald' } }), wear: (ctx, body, bald) => buildEldrinNew(ctx, { body, bald }) };
// what headgear sits on (the head joint's frame): under a hood or a helmet the bare skull; a hat pressed down into his hair
const SKULL = { bare: { top: 0.3080, w: 0.226, z: -0.006 }, hair: { top: 0.3000, w: 0.236, z: -0.004 } };
export function buildEldrinNew(ctx, onto = null) {
    const { root, look } = ctx, eyes = look?.face?.eyes ?? '#3f9fc4';
    const body0 = onto?.body ?? buildBase({ ...ctx, look: { ...look, facialHair: { style: 'none' }, hair: { ...look.hair, style: 'bald' } } }, {
        sex: 'male', skin: C.skin, cloth: C.trousers, hair: C.hair, bald: true,
        outfit: {
            torso: (y, th, base) => (y > 1.66 ? base : y > 1.6 ? C.shirt : y > 1.46 && Math.abs(th) > 0.55 ? C.coat : y < 1.07 ? C.trousers : Math.abs(th) < 0.4 + 0.24 * sm(1.05, 1.45, y) ? (y > 1.35 && Math.abs(th) < 0.32 ? C.skin : C.vest) : C.coat),
            arm: (part, y) => (part === 'upper' ? C.coat : y > -0.14 ? C.coat : y > -0.29 ? C.shirt : null),
            leg: (part, y) => (part === 'thigh' || y > -0.08 ? C.trousers : C.boot),
            armTube: (part, y) => (part === 'upper' ? (y > -0.05 ? null : 0.074) : y > -0.14 ? 0.074 : null),
            legTube: (part, y) => (part === 'thigh' ? (y > 0 ? null : 0.108 - (-y) * 0.04) : null),
            foot: C.boot,
        },
    });
    const { mesh } = body0, body = ctx.body, { hips, spine, head, arms, legs } = ctx;
    for (const o of [...root.children]) if (o.isSkinnedMesh && o !== mesh && o.skeleton.bones.length === 1) { root.remove(o); o.geometry.dispose(); }   /* (the base's drawn eyes, brows and mouth: his are sculpted) */
    root.updateMatrixWorld(true);
    const at = (g, x = 0, y = 0, z = 0) => root.worldToLocal(g.localToWorld(V3(x, y, z)));
    const H0 = at(head), EY = H0.y + 0.1925 - LOW, HZ = H0.z + 0.004, hw = [[head, 1]];

    // ---- his own faces, gathered: three corners { p, w }, a colour each ----
    const list = [], cols = []; let n = 0;
    const tri = (a, b, c, ca, cb = ca, cc = ca) => { list.push([a, b, c, '#ffffff']); cols.push(ca, cb, cc); };
    const part = name => (i, j) => `${name}.${i}.${j}`;
    const grid = (name, P, colour, { closed = false } = {}) => {   /* rows of corners → faces; colour: one, or (i, j, p) → one */
        const t = part(name), cf = typeof colour === 'function' ? colour : (c => () => c)(col(colour)), K = P.map((r, i) => r.map((o, j) => { o.t ??= t(i, j); return cf(i, j, o.p); }));
        for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < P[i].length - (closed ? 0 : 1); j++) { const k = (j + 1) % P[i].length;
            tri(P[i][j], P[i + 1][j], P[i + 1][k], K[i][j], K[i + 1][j], K[i + 1][k]); tri(P[i][j], P[i + 1][k], P[i][k], K[i][j], K[i + 1][k], K[i][k]); }
    };
    const box = (name, c, X, Y, Z, colour, w, r = 0.25) => {   /* a soft-edged box on three half-axes */
        const big = !LITE && Math.max(X.length(), Y.length(), Z.length()) > 0.03, N = big ? 12 : 6, L = big ? [[-1, 1 - r], [-1 + r * 0.6, 1], [1 - r * 0.6, 1], [1, 1 - r]] : [[-1, 1], [1, 0.72]], pw = N === 12 ? 5 : 2, rows = L.map(([v, k]) => { const o = []; for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * TAU, q = 1 / Math.pow(Math.abs(Math.cos(a)) ** pw + Math.abs(Math.sin(a)) ** pw, 1 / pw); o.push({ p: c.clone().addScaledVector(X, Math.cos(a) * q * k).addScaledVector(Z, Math.sin(a) * q * k).addScaledVector(Y, v), w }); } return o; });
        const cap = (v, m) => Array.from({ length: N }, () => ({ p: c.clone().addScaledVector(Y, v), w, t: `${name}.c${m}` })); grid(name, [cap(-1, 0), ...rows, cap(1, 1)], colour, { closed: true });
    };

    // ---- the head ----
    const half = [...FR.map(f => [f, 1]), ...BK.map(f => [f, -1])], ringHalf = [...half.map(h => [...h, 1]), ...half.slice(1, -1).reverse().map(h => [...h, -1])];
    grid('head', ROWS.filter(y => onto || y > -0.16).map(y => { const [w, f, b, rise, nn] = curve(HEAD, y); return ringHalf.map(([fr, fb, s]) => {
        const sn = Math.pow(fr, nn / 2), cs = Math.sqrt(Math.max(0, 1 - sn * sn)), x = s * w * fr, z0 = fb > 0 ? f * Math.pow(cs, 2 / nn) : b * cs, k = fb > 0 ? sm(0.45, 1, fr) : 1, fwd = fb > 0 ? 1 - sm(0.8, 1, fr) : 0;
        return { p: V3(x, EY + y + rise * k, HZ + z0 + relief(x, y) * fwd), w: onto && y < -0.15 ? [[head, 0.6], [spine, 0.4]] : hw }; }); }), (i, j, p) => skinTone(p.x, p.y - EY, p.z - HZ), { closed: true });
    const F = (x, y, lift = 0) => ({ p: V3(x, EY + y, HZ + faceAt(x, y) + lift), w: hw });
    for (const s of [-1, 1]) {   // the eyes, under heavy lids, looking level; the brows low, thick and nearly straight
        const ex = 0.0385, ey = -0.0015, rw = 0.0178, up = 0.0056, lo = 0.0052, X = u => s * (ex + u * rw), top = u => ey + up * Math.pow(1 - u * u, 0.62) + 0.0012 * u, bot = u => ey - lo * Math.pow(1 - u * u, 0.8) + 0.0012 * u;
        const U = [-1, -0.75, -0.42, 0, 0.42, 0.75, 1], socket = faceAt(ex, ey), dome = (x, y) => HZ + socket + 0.0055 - ((x - s * ex) ** 2 + (y - ey) ** 2) * 14, E = (x, y, l = 0) => ({ p: V3(x, EY + y, dome(x, y) + l), w: hw });
        grid(`eye${s}`, [0, 0.33, 0.66, 1].map(v => U.map(u => E(X(u), mix(top(u), bot(u), v)))), (i, j) => col(i === 0 ? '#8d857f' : '#cfc8c0'));
        const disc = (nm, r, l, c1, c2 = c1) => { const m = 14, ix = X(-0.03), iy = ey + 0.0009, ring = (k, ll) => Array.from({ length: m }, (_, i) => { const a = i / m * TAU, y = iy + Math.sin(a) * r * k; return E(ix + Math.cos(a) * r * k, Math.min(y, top(0) - 0.0008), ll); }); grid(nm, [Array.from({ length: m }, () => ({ ...E(ix, iy, l), t: `${nm}.c` })), ring(0.62, l), ring(1, l * 0.9)], i => col(i === 2 ? c2 : c1), { closed: true }); };
        disc(`iris${s}`, 0.0077, 0.0006, eyes, '#1d4a5e'); disc(`pupil${s}`, 0.0032, 0.0011, '#07090b');
        { const g = [-0.0022, 0.0026]; grid(`glint${s}`, [[0, 0.0014], [0.0014, 0]].map(([a, b]) => [E(X(-0.03) + g[0] + a, ey + g[1] + b, 0.0017), E(X(-0.03) + g[0] - b, ey + g[1] - a, 0.0017)]), '#ffffff'); }
        const lid = (f, d, k) => U.map(u => { const y = f(u) + d * (1 - 0.35 * u * u); return { p: V3(X(u * k), EY + y, Math.max(HZ + faceAt(X(u * k), y), dome(X(u), f(u))) + 0.0014), w: hw }; });
        grid(`lash${s}`, [U.map(u => E(X(u * 1.03), top(u) - 0.0009, 0.0022)), U.map(u => E(X(u * 1.05), top(u) + 0.0019 * (1.1 - 0.4 * Math.abs(u)), 0.0026))], '#1a100c');
        grid(`lid${s}`, [U.map(u => E(X(u * 1.05), top(u) + 0.0011, 0.0026)), lid(top, 0.0045, 1.1), U.map(u => F(X(u * 1.16), top(u) + 0.0095, 0.0002))], i => col(C.skin).multiplyScalar([0.72, 0.86, 0.84][i]));
        grid(`low${s}`, [U.map(u => E(X(u * 1.02), bot(u) + 0.0005, 0.0012)), lid(bot, -0.0032, 1.08), U.map(u => F(X(u * 1.12), bot(u) - 0.0065, 0.0002))], i => col(C.skin).multiplyScalar([0.66, 0.88, 0.92][i]));
        const B = [[0.0115, 0.0112, 0.0035], [0.0165, 0.0098, 0.0082], [0.026, 0.0108, 0.0096], [0.037, 0.0126, 0.0094], [0.048, 0.0142, 0.008], [0.0575, 0.0132, 0.0055], [0.0665, 0.0085, 0.0018]];
        grid(`brow${s}`, [0, 0.5, 1].map(v => B.map(([x, y, t]) => F(s * x, y + t * v, v === 0.5 ? 0.0036 : 0.0006))), i => col(C.hair).multiplyScalar(i ? 1.05 : 0.8));
        // the ear: a rim round a hollow, flat to the head
        const oc = [EY - 0.012, HZ - 0.013], O = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, lobe = Math.sin(a) < 0 ? 0.8 : 1.05; return [Math.cos(a) * 0.0185 * lobe - Math.sin(a) * 0.006, Math.sin(a) * 0.032]; });
        const er = (k, out) => O.map(([z, y]) => ({ p: V3(s * (0.0805 + out + (z < 0 ? 0.0085 * -z / 0.02 : 0)), oc[0] + y * k, oc[1] + z * k), w: hw }));
        grid(`ear${s}`, [er(0.98, -0.006), er(1, 0.005), er(0.84, 0.0075), er(0.62, 0.003), er(0.05, 0.0015)], i => col(C.skin).multiplyScalar([0.8, 0.95, 1.02, 0.78, 0.66][i]), { closed: true });
    }

    // ---- the hair: a cap, then locks swept from his parting (on his right) over and back ----
    const SC = [EY + 0.02, HZ - 0.008], scMemo = new Map(), scalp = (az, el, k = 0) => {   /* a point on the head in that direction (from its tables), k off it */
        const key = `${az.toFixed(3)},${el.toFixed(3)}`, ce = Math.cos(el), se = Math.sin(el), sa = Math.sin(az), ca = Math.cos(az); let r = scMemo.get(key);
        if (r == null) { let lo = 0.02, hi = 0.2; for (let i = 0; i < 14; i++) { r = (lo + hi) / 2; const [w, f, bk, , nn] = curve(HEAD, 0.02 + r * se), X = Math.abs(r * ce * sa) / Math.max(1e-4, w), z = r * ce * ca - 0.008, Zz = Math.abs(z) / Math.max(1e-4, z > 0 ? f : -bk), q = z > 0 ? nn : 2; if (0.02 + r * se < 0.126 && X ** q + Zz ** q < 1) lo = r; else hi = r; } scMemo.set(key, r); }
        return V3(sa * ce * (r + k), SC[0] + se * (r + k), SC[1] + ca * ce * (r + k)); };
    const hairline = az => { const a = Math.abs(Math.atan2(Math.sin(az), Math.cos(az))); return a < 0.75 ? 0.46 - 0.05 * Math.cos(a * 4) : a < 1.3 ? mix(0.5, -0.1, sm(0.75, 1.3, a)) : a < 1.95 ? mix(-0.1, 0.12, sm(1.35, 1.6, a)) - 0.55 * sm(1.65, 1.95, a) : -0.43 - 0.32 * sm(1.95, 2.5, a); };
    const NA = 28; if (!onto?.bald) grid('cap', Array.from({ length: 7 }, (_, i) => Array.from({ length: NA }, (_, j) => { const az = j / NA * TAU, e0 = hairline(az), el = mix(e0, PI / 2, i / 6); return { p: scalp(az, el, i === 0 ? 0.001 : 0.009), w: hw, ...(i === 6 ? { t: 'cap.top' } : {}) }; })), i => col(C.hair).multiplyScalar(i ? 0.8 : 0.62), { closed: true });
    const rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
    const bald = !!onto?.bald, lock = (pts, w0, th, tone) => { if (bald) return;   /* one lock: a flat, tapering strand along a path standing off the scalp */
        const cv = new THREE.CatmullRomCurve3(pts), m = LITE ? 3 : 6, id = `lock${n++}`, ctr = V3(0, SC[0], SC[1]), R = [];
        for (let i = 0; i <= m; i++) { const u = i / m, p = cv.getPoint(u), t = cv.getTangent(u), o = p.clone().sub(ctr).normalize(), sd = t.clone().cross(o).normalize(), up = sd.clone().cross(t).normalize(), k = Math.pow(Math.sin(PI * mix(0.24, 1, Math.pow(u, 1.35))), 0.8) + 0.02;
            R.push([[-1, 0], [-0.45, 0.8], [0.35, 1], [1, 0.1], [0, -0.5]].map(([a, b]) => ({ p: p.clone().addScaledVector(sd, a * w0 * k).addScaledVector(up, b * th * k), w: p.y < EY - 0.13 ? [[head, 0.85], [spine, 0.15]] : hw }))); }
        const lo = col(C.hair).multiplyScalar(0.7 + tone * 0.35), hi = col(C.hair).lerp(col(C.hairHi), 0.25 + tone * 0.6);
        grid(id, R, (i, j) => (j === 2 || j === 1 ? lo.clone().lerp(hi, Math.sin(PI * clamp(i / m * 1.1))) : lo), { closed: true });
    };
    const S = (az, el, k) => scalp(az, el, k), PART = -0.42;
    // over the brow: the front wave rises from the parting and falls to his left
    for (let i = 0; i < 6; i++) { const q = rnd(i), d = i * 0.13; lock([S(PART + d * 0.7, 0.6 + i * 0.07, 0.004), S(PART + 0.2 + d, 0.86 + i * 0.03, 0.044 - i * 0.002), S(0.34 + d, 0.8, 0.044 - i * 0.003), S(0.82 + d * 0.8, 0.56, 0.026), S(1.16 + d * 0.5, 0.24 - i * 0.05, 0.016)], 0.021, 0.0095, q); }
    lock([S(0.0, 0.94, 0.036), S(0.28, 0.74, 0.042), S(0.47, 0.46, 0.025), S(0.42, 0.25, 0.011), S(0.36, 0.13, 0.009)], 0.0085, 0.005, 0.35);   // the lock on his forehead
    for (let i = 0; i < 5; i++) lock([S(PART + 0.02 - i * 0.12, 0.54 + i * 0.06, 0.003), S(PART - 0.26 - i * 0.14, 0.72 - i * 0.03, 0.03), S(-0.98 - i * 0.14, 0.5 - i * 0.03, 0.028), S(-1.42 - i * 0.15, 0.14 - i * 0.05, 0.018)], 0.0195, 0.008, rnd(i + 9));   // his right of the parting: swept back over the temple
    for (let i = 0; i < 13; i++) { const a = mix(0.95, TAU - 1.0, i / 12), q = rnd(i + 20); lock([S(a * 0.2 - 0.2, 1.2, 0.014), S(a, 1.18, 0.026 + 0.012 * q), S(a + 0.06, 0.78, 0.034), S(a + 0.18 * (q - 0.2), 0.44 - 0.42 * q, 0.026)], 0.0235, 0.0095, q); }   // the crown
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const q = rnd(i * 3 + s + 40), a = s * (1.15 + i * 0.3); lock([S(a - s * 0.12, 0.66, 0.014), S(a + s * 0.06, 0.36, 0.03), S(a + s * 0.2, 0.06, 0.023), S(a + s * 0.36, (i < 2 ? 0.0 : -0.16) - 0.1 * q, 0.02 + 0.014 * q)], 0.0185, 0.009, q); }   // the sides, back over the ears
    for (let i = 0; i < 9; i++) { const a = PI + mix(-1.2, 1.2, i / 8), q = rnd(i + 70); lock([S(a - 0.05, 0.62 - 0.2 * q, 0.016), S(a - 0.04, 0.16, 0.024 + 0.014 * q), S(a + 0.04, -0.34, 0.02), S(a + 0.16 * (q - 0.5), -0.62 - 0.12 * q, 0.026 + 0.016 * q)], 0.0215, 0.008, q); }   // the nape, turning out
    for (const s of [-1, 1]) lock([S(s * 1.12, 0.3, 0.008), S(s * 1.24, 0.05, 0.009), S(s * 1.29, -0.16, 0.005), S(s * 1.31, -0.32, 0.002)], 0.009, 0.004, 0.1);   // before the ears

    if (onto) {   /* (a dressed body: his head in place of its own, the rest is the wardrobe's) */
        const bones = mesh.skeleton.bones, hb = bones.indexOf(head), A = mesh.geometry.attributes, I = A.skinIndex, Wt = A.skinWeight;
        drop(mesh, v => { let w = 0; for (let q = 0; q < 4; q++) if (I.getComponent(v, q) === hb) w += Wt.getComponent(v, q); return w > 0.35; });
        const sk = createSkin(root, bones); sk.section('eldrin'); sk.faces(list); const own = sk.build(), ca = own.geometry.attributes.color; cols.forEach((c, i) => ca.setXYZ(i, c.r, c.g, c.b)); own.userData.eldrin = true;
        softNormals(own.geometry); for (const q of [].concat(own.material)) { q.flatShading = false; q.needsUpdate = true; }
        return { ...body0, skull: onto.bald ? SKULL.bare : SKULL.hair };
    }

    // ---- the body measured: where a line from inside leaves it (the point, the joints there) ----
    const bg = mesh.geometry, bp = bg.attributes.position, bi = bg.attributes.skinIndex, bw = bg.attributes.skinWeight, B = mesh.skeleton.bones, keys = mesh.userData.editKeys, pts = mesh.userData.points;
    const facesOf = re => { const o = []; for (let v = 0; v < bp.count; v += 3) if (re.test(pts.get(keys[v])?.t ?? '')) o.push(v); return o; };
    const TORSO = facesOf(/^torso\./), a3 = V3(), b3 = V3(), c3 = V3(), hitP = V3(), ray = new THREE.Ray();
    const cast = (F0, o, d) => { ray.origin.copy(o); ray.direction.copy(d); let best = -1, bv = -1; for (const v of F0) { a3.fromBufferAttribute(bp, v); b3.fromBufferAttribute(bp, v + 1); c3.fromBufferAttribute(bp, v + 2); if (!ray.intersectTriangle(a3, b3, c3, false, hitP)) continue; const l = hitP.distanceToSquared(o); if (l > best) { best = l; bv = v; } }
        if (bv < 0) return null; const m = new Map(); for (let k = 0; k < 3; k++) for (let q = 0; q < 4; q++) { const wt = bw.getComponent(bv + k, q); if (wt) { const b = B[bi.getComponent(bv + k, q)]; m.set(b, (m.get(b) ?? 0) + wt / 3); } } return { r: Math.sqrt(best), w: [...m] }; };
    const limb = (F0, y, off, w, top = 0.1, m = 14) => { let sx = 0, sz = 0, sq = 0; for (const v of F0) for (let k = 0; k < 3; k++) if (Math.abs(bp.getY(v + k) - y) < 0.05) { sx += bp.getX(v + k); sz += bp.getZ(v + k); sq++; } const c = sq ? V3(sx / sq, y, sz / sq) : at(w[0][0]).setY(y), far = (dx, dz) => cast(F0, c, V3(dx, 0, dz))?.r; for (let k = 0; k < 3; k++) { const a = far(1, 0), b = far(-1, 0); if (a && b) c.x += (a - b) / 2; const d = far(0, 1), e = far(0, -1); if (d && e) c.z += (d - e) / 2; } const r0 = Array.from({ length: m }, (_, j) => cast(F0, c, V3(Math.sin(j / m * TAU), 0, Math.cos(j / m * TAU)))?.r ?? 0.05), md = [...r0].sort((a, b) => a - b)[m >> 1], r = r0.map(v => Math.min(top, clamp(v, md * 0.78, md * 1.16)));
        return r.map((v, j) => { const e = (r[(j + 1) % m] + r[(j + m - 1) % m]) / 4 + v / 2, a = j / m * TAU; return { p: V3(c.x + Math.sin(a) * (Math.max(v, e) + off), y, c.z + Math.cos(a) * (Math.max(v, e) + off)), w }; }); };
    const memo = new Map(), CZ = at(spine).z - 0.005;
    const on = (y, th, off = 0) => { const k = `${y.toFixed(3)},${th.toFixed(3)}`, d = V3(Math.sin(th), 0, Math.cos(th)), o = V3(0, y, CZ); let h = memo.get(k); if (!h) { h = cast(TORSO, o, d) ?? { r: 0.1, w: [[spine, 1]] }; memo.set(k, h); } return { p: o.addScaledVector(d, h.r + off), w: h.w }; };
    const soft = (y, th, off = 0) => { let r = 0; const q = on(y, th); for (const [dy, dt] of [[0, 0], [0.03, 0], [-0.03, 0], [0, 0.16], [0, -0.16]]) r += on(y + dy, th + dt).p.distanceTo(V3(0, y + dy, CZ)) / 5; r = Math.max(r, q.p.distanceTo(V3(0, y, CZ)) + 0.001); return { p: V3(Math.sin(th) * (r + off), y, CZ + Math.cos(th) * (r + off)), w: q.w }; };   /* (evened out: cloth over muscle) */
    const ribbon = (name, P, wd, colour, lift = 0.0015) => {   /* a strip along points on the body [y, θ, off], wd wide, its middle raised */
        const Q = P.map(([y, th, o]) => soft(y, th, o)); grid(name, [-1, 0, 1].map(k => Q.map((o, i) => { const t = (Q[i + 1] ?? o).p.clone().sub((Q[i - 1] ?? o).p).normalize(), out = V3(o.p.x, 0, o.p.z - CZ).normalize(), sd = t.cross(out).normalize(); return { p: o.p.clone().addScaledVector(sd, k * wd / 2).addScaledVector(out, k ? 0 : lift), w: o.w }; })), colour);
    };
    const path = (A, m) => { const cv = new THREE.CatmullRomCurve3(A.map(a => V3(...a))); return Array.from({ length: m + 1 }, (_, i) => cv.getPoint(i / m).toArray()); };

    const trace = (name, Q, outAt, wd, colour, lift = 0.0012) => grid(name, [-1, 1].map(k => Q.map((o, i) => { const t = (Q[i + 1] ?? o).p.clone().sub((Q[i - 1] ?? o).p).normalize(), out = outAt(o.p), sd = t.cross(out).normalize(), e = i === 0 || i === Q.length - 1 ? 0.35 : 1; return { p: o.p.clone().addScaledVector(sd, k * wd * e / 2).addScaledVector(out, lift), w: o.w }; })), colour);
    const axial = p => V3(p.x, 0, p.z - CZ).normalize();
    const vine = (name, surf, u0, v0, u1, v1, n, su, sv, outAt = axial, wd = 0.0034) => {   /* a stem from (u0, v0) to (u1, v1), curls to each side; su, sv: a curl's size along u and v */
        const L = 10, stem = k => [mix(u0, u1, k), mix(v0, v1, k) + Math.sin(k * n * 1.7) * sv * 0.35]; trace(name, Array.from({ length: L + 1 }, (_, i) => surf(...stem(i / L))), outAt, wd, C.gold); if (LITE) return;   /* (Low: the stem alone, no curls) */
        for (let i = 0; i < n; i++) { const k = (i + 0.4) / n, [u, v] = stem(k), d = i % 2 ? 1 : -1, z = 0.75 + 0.5 * rnd(i + n * 7); trace(`${name}c${i}`, Array.from({ length: 7 }, (_, j) => { const a = j / 6 * 4.4, R = z * (1 - j / 6 * 0.62); return surf(u + su * (Math.sin(a) * R), v + d * sv * (1 - Math.cos(a) * R / z) * z); }), outAt, wd * 0.85, i % 3 ? C.gold : C.goldHi); } };

    // ---- the coat's body ----
    const TOP = 1.505, BOT = 1.045, open = y => mix(0.36, 0.6, sm(1.05, 1.45, y)), YS = [BOT, 1.1, 1.16, 1.22, 1.28, 1.34, 1.4, 1.455, TOP], NC = 22;
    grid('coat', YS.map(y => { const o = open(y), r = []; for (let j = 0; j <= NC; j++) { const th = mix(o, TAU - o, j / NC), e = Math.min(j, NC - j); r.push(soft(y, th, (y > 1.44 ? 0.007 : 0.013) + (e < 2 ? 0.006 : 0))); } return r; }), (i, j) => col(C.coat).multiplyScalar(0.94 + 0.08 * Math.cos(j * 1.7 + i)));
    for (const s of [-1, 1]) {
        const edge = [...YS]; ribbon(`edge${s}`, edge.map(y => [y, s * open(y), 0.0195]), 0.009, C.gold);
        grid(`fold${s}`, [0.0185, -0.004].map(o => edge.map(y => soft(y, s * open(y), o))), C.coatIn);
        // the lapel: wide at the chest, its point toward the shoulder, gone by the ribs
        const LY = [1.53, 1.5, 1.455, 1.42, 1.37, 1.31, 1.25, 1.2], LW = [0.42, 0.54, 0.68, 0.56, 0.42, 0.28, 0.14, 0.02], lap = k => LY.map((y, i) => { const o = soft(Math.min(y, 1.5), s * (open(y) - 0.04 + (i ? 0 : 0.16) + LW[i] * k), 0.024 + 0.006 * Math.sin(PI * k)); o.p.y = y; return o; });
        grid(`lapel${s}`, [0, 0.35, 0.7, 1].map(lap), (i, j) => col(C.coat).multiplyScalar(1.06)); const L1 = lap(1), L0 = lap(0.955);
        grid(`lapTrim${s}`, [L0, L1].map((r, i) => r.map(o => ({ p: o.p.clone().add(V3(0, 0, 0.0025 + i * 0.0005)), w: o.w }))), C.gold);
    }
    // the collar: tall behind, its two points flaring out in front; the shirt's own collar inside it
    const collar = (name, O, R, c1, c2) => { const M = 20, row = ([y, w, f, b, tip = 0], inn = 0) => Array.from({ length: M + 1 }, (_, j) => { const th = mix(O, TAU - O, j / M), e = Math.pow(Math.abs(j / M * 2 - 1), 5), k = 1 - inn; return { p: V3(Math.sin(th) * (w * k + tip * e), y + (tip ? -0.012 * e : 0), CZ - 0.004 + Math.cos(th) * ((Math.cos(th) > 0 ? f : b) * k + tip * 0.75 * e)), w: [[spine, 1]] }; });
        grid(name, R.map(r => row(r)), c1); grid(`${name}In`, R.map(r => row(r, 0.035)), c2); const t = R.at(-1), u = [t[0] - 0.007, ...t.slice(1)]; grid(`${name}Trim`, [row(u, -0.01), row([t[0] + 0.002, ...t.slice(1)], -0.012), row([t[0] + 0.002, ...t.slice(1)], 0.045)], name === 'collar' ? C.gold : c1); };
    for (const s of [-1, 1]) { const P = (u, v) => { const th = s * mix(0.66, 1.25, u), e = Math.pow(1 - u * 0.19, 5), k = v, w = mix(0.1, 0.132, k), f = mix(0.092, 0.108, k), tip = mix(0.012, 0.05, k) * e; return { p: V3(Math.sin(th) * (w * 0.955 + tip), mix(1.58, 1.662, k) - 0.012 * e, CZ - 0.004 + Math.cos(th) * (f * 0.955 + tip * 0.75)), w: [[spine, 1]] }; }, inw = p => V3(-p.x, 0.02, 0.09).normalize(); vine(`cv${s}`, P, 0.08, 0.8, 0.42, 0.72, 3, 0.05, 0.1, inw, 0.003); trace(`ce${s}`, [0, 0.25, 0.5, 0.75, 1].map(v => P(0.02, v)), inw, 0.005, C.gold); }
    collar('collar', 0.66, [[1.49, 0.118, 0.108, 0.104], [1.54, 0.094, 0.086, 0.1], [1.58, 0.1, 0.092, 0.108, 0.012], [1.625, 0.116, 0.1, 0.12, 0.034], [1.662, 0.132, 0.108, 0.13, 0.05]], (i, j) => col(C.coat).multiplyScalar(0.92 + i * 0.03), '#780d16');
    collar('shirt', 0.5, [[1.49, 0.088, 0.084, 0.082], [1.54, 0.072, 0.07, 0.078], [1.585, 0.074, 0.074, 0.082, 0.006], [1.612, 0.08, 0.078, 0.088, 0.012]], C.shirt, C.shirt);

    // ---- the waistcoat's gold scrolls, the crossed straps, the necklace ----
    const VN = y => (y < 1.31 ? 0.012 : 0.012 + (y - 1.31) * 2.3) + 0.5 * sm(1.42, 1.505, y), VY = [1.05, 1.12, 1.19, 1.25, 1.31, 1.35, 1.39, 1.43, 1.47, 1.505];
    // the throat and the open chest in one skin: the two cords from behind the jaw to the hollow, the collarbones, the breastbone's groove
    { const TY = [EY - 0.137, EY - 0.148, EY - 0.16, 1.548, 1.532, 1.516, 1.5, 1.488, 1.477, 1.465, 1.45, 1.43, 1.405, 1.375, 1.34, 1.3, 1.25], TT = [-1, -0.8, -0.6, -0.42, -0.26, -0.12, 0, 0.12, 0.26, 0.42, 0.6, 0.8, 1], g = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)),
        wide = y => mix(VN(y) + 0.05, 2.3, sm(1.498, 1.53, y)), nk = (y, th) => { const [w, f, b] = curve(HEAD, clamp(y - EY, -0.168, -0.153)), dz = CZ - HZ, sx = Math.sin(th), cz = Math.cos(th); let t = 0.09; for (let i = 0; i < 24; i++) { const z = dz + cz * t, e = ((sx * t) / w) ** 2 + (z / (z > 0 ? f : -b)) ** 2; t *= 1 / Math.sqrt(e); } return t * (1 - 0.35 * sm(1.52, 1.44, y)); }, cord = y => mix(0.13, 0.95, clamp((y - 1.485) / 0.105)), bone = a => 1.482 + 0.022 * clamp(a / 0.9);
      grid('throat', TY.map(y => TT.map(k => { const th = k * wide(y), a = Math.abs(th), q = on(y, th); let r = 0; for (const [dy, dt, w] of [[0, 0, 0.3], [0.022, 0, 0.2], [-0.022, 0, 0.2], [0, 0.18, 0.15], [0, -0.18, 0.15]]) r += w * on(y + dy, th + dt).p.distanceTo(V3(0, y + dy, CZ));
          r = Math.max(r, q.p.distanceTo(V3(0, y, CZ)), mix(nk(y, th), 0, sm(1.46, 1.42, y))); r = mix(r, Math.min(r, mix(Math.max(nk(y, th), 0.058), nk(y, th), sm(1.492, 1.518, y))), sm(1.485, 1.512, y)); r += 0.0022 + 0.0042 * g(a, cord(y), 0.15) * sm(1.478, 1.5, y) * (1 - sm(1.512, 1.545, y)) + 0.006 * g(y, bone(a), 0.009) * sm(0.1, 0.25, a) + 0.004 * g(y, 1.548, 0.014) * g(a, 0, 0.16) - 0.0015 * g(a, 0, 0.1) * (1 - sm(1.42, 1.46, y));
          if (y > 1.487) r = mix(r, Math.min(r, mix(0.08, 0.062, sm(1.49, 1.535, y))), sm(0.36, 0.5, a));   /* (inside the shirt's collar) */ const hd = sm(1.47, EY - 0.15, y), up = 0.034 * Math.sin(Math.min(a, PI / 2)) ** 2 * sm(1.53, EY - 0.137, y);   /* (one skin from the chest to the jaw: it turns with the head little by little; its top under the jaw, higher at the sides) */
          return { p: V3(Math.sin(th) * r, y + up, CZ + Math.cos(th) * r), w: hd > 0 ? [...q.w.map(([b, k]) => [b, k * (1 - hd)]), [head, hd]] : q.w }; })), (i, j, p) => { const y = TY[i], a = Math.abs(TT[j]) * wide(y); return col(C.skin).lerp(skinTone(p.x, p.y - EY, p.z - HZ), sm(1.505, 1.55, y)).multiplyScalar(0.95 - 0.13 * g(y, 1.484, 0.012) * g(a, 0, 0.13) - 0.07 * g(a, 0, 0.09) * (1 - sm(1.42, 1.46, y)) - 0.05 * g(y, bone(a) - 0.017, 0.009) * sm(0.15, 0.3, a)); }); }
    for (const s of [-1, 1]) {
        grid(`shirtF${s}`, [0, 0.5, 1].map(k => VY.slice(4).map(y => soft(y, s * mix(Math.max(0.0, VN(y) - 0.06), Math.max(0.66, VN(y) + 0.12), k), 0.0035 + 0.003 * (1 - k)))), C.shirt);
        grid(`vest${s}`, [0, 0.33, 0.66, 1].map(k => VY.map(y => soft(y, s * mix(VN(y), Math.max(0.68, VN(y) + 0.1), k), 0.0075))), (i, j) => col(C.vest).multiplyScalar(1 + 0.1 * Math.sin(i * 2 + j)));
        trace(`vestE${s}`, VY.map(y => soft(y, s * (VN(y) + 0.012), 0.0085)), axial, 0.005, C.gold);
        vine(`vine${s}`, (y, t) => soft(y, s * t, 0.0085), 1.33, 0.36, 1.1, 0.22, 7, 0.017, 0.105);
        for (let i = 0; i < 4; i++) { const q = soft(1.28 - i * 0.05, s * 0.045, 0.01); box(`btn${s}${i}`, q.p, V3(0.0035, 0, 0), V3(0, 0, 0.002), V3(0, 0.0035, 0), C.goldHi, q.w); }
    }
    const strap = (nm, A, wd) => { const P = path(A, 12); ribbon(nm, P, wd, C.leather, 0.004); for (const e of [-1, 1]) ribbon(`${nm}e${e}`, P.map(([y, t, o]) => [y + e * wd * 0.36, t + e * wd * 1.4, o + 0.0015]), 0.004, C.leatherDark); return P; };
    const st1 = strap('strapA', [[1.45, 0.62, 0.017], [1.36, 0.26, 0.017], [1.24, -0.16, 0.017], [1.09, -0.52, 0.017]], 0.044), st2 = strap('strapB', [[1.45, -0.5, 0.0125], [1.34, -0.3, 0.012], [1.22, -0.05, 0.012], [1.09, 0.3, 0.0125]], 0.027);
    const buckle = (nm, [y, th, o], w, h, t = 0.004, tilt = 0) => { const c = soft(y, th, o + 0.006), f = V3(Math.sin(th), 0, Math.cos(th)), x = V3(f.z, 0, -f.x).applyAxisAngle(f, tilt), u = V3(0, 1, 0).applyAxisAngle(f, tilt); for (const [i, dx, dy, a, b] of [[0, 0, 1, w, t], [1, 0, -1, w, t], [2, 1, 0, t, h], [3, -1, 0, t, h], [4, 0.1, 0, w * 0.85, t * 0.7]]) box(`${nm}${i}`, c.p.clone().addScaledVector(x, dx * (w - t)).addScaledVector(u, dy * (h - t)), x.clone().multiplyScalar(a), u.clone().multiplyScalar(b), f.clone().multiplyScalar(t), i === 4 ? C.goldHi : C.gold, c.w); };
    buckle('bkA', st1[5], 0.021, 0.026, 0.004, -0.75); buckle('bkB', st2[2], 0.016, 0.019, 0.0035, 0.35); buckle('bkC', st2[7], 0.017, 0.021, 0.0035, 0.45);
    const stud = (nm, q, f, r0 = 0.0036, c = C.goldHi) => { const x = V3(f.z, 0, -f.x).normalize(), u = f.clone().cross(x); if (LITE) { grid(nm, [1, -1].map(a => [-1, 1].map(b => ({ p: q.p.clone().addScaledVector(f, 0.003).addScaledVector(x, b * r0).addScaledVector(u, a * r0), w: q.w }))), c); return; } box(nm, q.p.clone().addScaledVector(f, 0.002), x.multiplyScalar(r0), f.clone().multiplyScalar(0.0022), u.multiplyScalar(r0), c, q.w); };
    for (const [nm, P, I] of [['sa', st1, [1, 2, 3, 7, 8, 9, 10]], ['sb', st2, [4, 5, 9, 10, 11]]]) for (const i of I) { const [y, t, o] = P[i], q = soft(y, t, o + 0.004); stud(`${nm}${i}`, q, axial(q.p)); }

    // ---- the belts, over the coat ----

    // ---- the tails: the coat's skirt on three joints of its own, moving as the old coat's did ----
    const pivot = () => { const g = new THREE.Group(); g.position.copy(hips.worldToLocal(root.localToWorld(V3(0, 1.07, CZ)))); hips.add(g); return g; }, back = pivot(), flapL = pivot(), flapR = pivot();
    const tailW = (k, th) => { const a = th > PI ? th - TAU : th, b = sm(1.75, 2.35, Math.abs(a)), f = a > 0 ? flapL : flapR; return [[hips, 1 - k], [f, k * (1 - b)], [back, k * b]].filter(([, w]) => w > 1e-3); };
    const SK = [[1.075, 0.155, 0.12, 0.118, 0], [1.02, 0.186, 0.142, 0.136, 0.3], [0.94, 0.214, 0.168, 0.162, 0.85], [0.8, 0.236, 0.186, 0.186, 1], [0.64, 0.252, 0.196, 0.206, 1], [0.48, 0.266, 0.202, 0.222, 1], [0.34, 0.278, 0.207, 0.235, 1], [0.24, 0.287, 0.211, 0.245, 1]];
    const skirt = (y, th, o = 0) => { const [w, df, db, k] = curve(SK, y), fold = 1 + 0.045 * sm(1.0, 0.4, y) * Math.sin(th * 7 + 0.6) * sm(0.45, 0.8, Math.min(th, TAU - th)), c = Math.cos(th), sn = Math.sin(th), x = sn * (w * fold + o), z = c * ((c > 0 ? df : db) * fold + o), r = Math.hypot(x, z), need = y > 0.8 ? Math.max(...[-0.14, 0, 0.14].map(d => on(y, th + d).p.distanceTo(V3(0, y, CZ)))) + 0.014 + o : 0, m = clamp(need / r, 1, 1.22); return { p: V3(x * m, y, CZ + z * m), w: tailW(k, th) }; };
    const band = (nm, y0, y1, tilt, off, colour, m = 26) => grid(nm, [[y0, off - 0.006], [y0 + (y1 - y0) * 0.12, off], [(y0 + y1) / 2, off + 0.002], [y1 - (y1 - y0) * 0.12, off], [y1, off - 0.006]].map(([y, o]) => Array.from({ length: m }, (_, j) => { const th = j / m * TAU, q = skirt(clamp((y0 + y1) / 2 + tilt * Math.sin(th), 0, 1.06), th, o); q.p.y = y + tilt * Math.sin(th); q.w = [[hips, 1]]; return q; })), colour, { closed: true });
    band('beltT', 1.088, 1.116, 0.004, 0.006, i => col(C.leatherDark).multiplyScalar(i === 0 || i === 4 ? 0.7 : 1.15));
    band('belt', 1.0, 1.08, 0.006, 0.013, i => col(C.leather).multiplyScalar(i === 0 || i === 4 ? 0.6 : 1.05)); band('beltG', 1.071, 1.0745, 0.006, 0.0165, C.gold); band('beltH', 1.0055, 1.009, 0.006, 0.0165, C.gold);
    band('belt2', 0.955, 0.995, -0.03, 0.013, i => col(C.leatherDark).multiplyScalar(i === 0 || i === 4 ? 0.7 : 1.2));
    { const th = -0.3, q = skirt(1.04, th, 0.02), f = axial(q.p), x = V3(f.z, 0, -f.x), u = V3(0, 1, 0), w = [[hips, 1]], t = 0.0065, W = 0.034, H = 0.056, b = (nm, dx, dy, a, c, k = C.gold, o = 0) => box(nm, q.p.clone().addScaledVector(x, dx).addScaledVector(u, dy).addScaledVector(f, o), x.clone().multiplyScalar(a), f.clone().multiplyScalar(t * 0.8), u.clone().multiplyScalar(c), k, w);
      b('bk0', 0, H - t, W, t); b('bk1', 0, t - H, W, t); b('bk2', W - t, 0, t, H); b('bk3', t - W, 0, t, H); b('bk4', 0.004, 0, W * 0.95, 0.0045, C.goldHi, 0.004); b('bk5', t - W, 0, t * 1.4, 0.009, C.goldHi, 0.003);
      for (const [i, a] of [-0.02, 0.14, 0.3, -0.62, -0.8, -1.0].entries()) { const z = skirt(1.04, a, 0.0165); stud(`bs${i}`, { p: z.p, w }, axial(z.p), 0.0045); } }
    const OP = y => mix(0.36, 0.56, sm(1.05, 0.5, y)), SY = SK.map(r => r[0]), NT = 30, skRow = (o, y, dy = 0) => Array.from({ length: NT + 1 }, (_, j) => { const q = skirt(y, mix(OP(y), TAU - OP(y), j / NT), o); q.p.y += dy; return q; });
    grid('tails', SY.map(y => skRow(0, y)), (i, j) => col(C.coat).multiplyScalar(0.93 + 0.1 * Math.sin(mix(0.5, 5.8, j / NT) * 7 + 0.6))); grid('tailsIn', SY.map(y => skRow(-0.005, y)), C.coatIn);
    grid('hem', [skRow(0.002, 0.24, 0.016), skRow(0.004, 0.24, 0.008), skRow(0.002, 0.24, -0.002)], C.gold);
    for (const s of [1, -1]) { const th = y => (s > 0 ? OP(y) : TAU - OP(y)); grid(`tailEdge${s}`, [0.035, 0, -0.012].map((d, i) => SY.map(y => skirt(y, th(y) + s * d, i === 1 ? 0.005 : 0.001))), C.gold);
        // the waistcoat's long skirts under it: black, edged and scrolled in gold
        const py = [1.05, 0.98, 0.9, 0.8, 0.7, 0.62, 0.575], a = s > 0 ? t => t : t => TAU - t, th1 = (s > 0 ? legs.L : legs.R).thigh, onLeg = q => { const k = 0.82 * sm(1.02, 0.82, q.p.y); q.p.z -= 0.062 * sm(1.02, 0.72, q.p.y); q.w = [[hips, 1 - k], [th1, k]].filter(([, w]) => w > 1e-3); return q; }, pr = (t, o) => py.map((y, i) => onLeg(skirt(y, a(t * (i === 6 ? 0.9 : 1)), o)));   /* (they lie on the thighs and move with them) */
        grid(`skirt${s}`, [0.07, 0.22, 0.38, 0.58].map(t => pr(t, -0.014)), C.vest); grid(`skirtT${s}`, [0.065, 0.1].map(t => pr(t, -0.011)), C.gold); grid(`skirtB${s}`, [0, 1].map(k => [0.07, 0.2, 0.34, 0.5].map(t => onLeg(skirt(0.575 + k * 0.012, a(t), -0.011)))), C.gold);
        vine(`skirtV${s}`, (y, t) => onLeg(skirt(y, a(t), -0.0105)), 0.95, 0.3, 0.61, 0.27, 8, 0.022, 0.075);
        grid(`skirtO${s}`, [0.125, 0.138].map(t => pr(t, -0.0108)), C.gold); }
    { const hang = (nm, t0, t1, w0, y0, y1, o, k) => { const Y = [0, 0.25, 0.5, 0.75, 0.92, 1], q = (u, e) => skirt(mix(y0, y1, u), TAU - mix(t0, t1, u) + e * w0 * (u > 0.95 ? 0.15 : 1), o); grid(nm, [-1, 0, 1].map(e => Y.map(u => q(u, e))), k); return q; };
      const q1 = hang('tongue', 0.26, 0.3, 0.075, 0.99, 0.7, -0.004, C.oxblood); for (const e of [-0.86, 0.86]) trace(`tongueE${e}`, [0, 0.25, 0.5, 0.75, 0.92].map(u => q1(u, e)), axial, 0.003, C.gold);
      const q2 = hang('sash', 0.2, 0.52, 0.055, 1.0, 0.72, 0.0, C.leather); for (const e of [-0.86, 0.86]) trace(`sashE${e}`, [0, 0.25, 0.5, 0.75, 0.92].map(u => q2(u, e)), axial, 0.0035, C.gold); vine('sashV', (u, e) => q2(u, e), 0.08, 0, 0.88, 0, 7, 0.05, 0.4);
 }

    // ---- the satchel at his left hip, on the coat's flap ----
    { const th = 0.88, y = 0.905, c = skirt(y, th, 0.045), f = V3(Math.sin(th), 0, Math.cos(th)), x = V3(f.z, 0, -f.x), u = V3(0, 1, 0), w = [[flapL, 0.6], [hips, 0.4]], P = (dx, dy, dz) => c.p.clone().addScaledVector(x, dx).addScaledVector(u, dy).addScaledVector(f, dz), out = () => f, on2 = (dx, dy, dz) => ({ p: P(dx, dy, dz), w });
      const slab = (nm, [dx, dy, dz], a, b, d, k) => box(nm, P(dx, dy, dz), x.clone().multiplyScalar(a), f.clone().multiplyScalar(d), u.clone().multiplyScalar(b), k, w, 0.1);
      slab('bag', [0, -0.004, 0], 0.086, 0.092, 0.034, C.leather); slab('bagF', [0, -0.008, 0.028], 0.079, 0.084, 0.011, '#573222'); slab('flap', [0, 0.04, 0.031], 0.09, 0.056, 0.014, '#633a27'); slab('bagTop', [0, 0.082, 0.002], 0.089, 0.016, 0.037, '#633a27');
      const rr = (a, b, cy, dz, y0) => { const o = []; for (let i = 0; i <= 16; i++) { const t = PI + i / 16 * PI, q = 1 / Math.pow(Math.abs(Math.cos(t)) ** 5 + Math.abs(Math.sin(t)) ** 5, 0.2); o.push(on2(Math.cos(t) * q * a, Math.max(y0, cy + Math.sin(t) * q * b), dz)); } return o; };
      trace('flapT', rr(0.079, 0.047, 0.04, 0.0455, -1), out, 0.0032, C.gold); trace('bagT', rr(0.071, 0.076, -0.008, 0.0395, -1), out, 0.0026, '#8a6430');   /* (the stitching) */
      slab('bagS', [0, -0.002, 0.041], 0.0125, 0.094, 0.0075, C.leatherDark); for (const e of [-1, 1]) trace(`bagSe${e}`, [0.09, 0.04, -0.01, -0.05, -0.09].map(v => on2(e * 0.0105, v, 0.0492)), out, 0.002, '#8a6430');
      const gem = (nm, dy, a, b, dz = 0.05, k = C.gold) => { const m = 4, R = (q, o) => Array.from({ length: m }, (_, j) => on2(Math.cos(j / m * TAU) * a * q, dy + Math.sin(j / m * TAU) * b * q, dz + o)); grid(nm, [R(1, -0.002), R(0.9, 0.003), R(0.01, 0.007).map(o => ({ ...o, t: `${nm}.c` }))], k, { closed: true }); };
      gem('d1', 0.069, 0.0085, 0.0085); gem('d2', 0.054, 0.007, 0.007, 0.05, C.goldHi); gem('d3', 0.028, 0.0125, 0.02); gem('d4', 0.028, 0.026, 0.0065, 0.0495); gem('d5', -0.068, 0.006, 0.0075); for (const e of [-1, 1]) slab(`dk${e}`, [e * 0.025, 0.028, 0.05], 0.0045, 0.0045, 0.0035, C.goldHi);
      slab('clasp', [0, -0.016, 0.05], 0.0135, 0.0165, 0.006, C.goldHi); slab('claspT', [0, -0.016, 0.0555], 0.007, 0.009, 0.003, C.gold); gem('clasp2', -0.044, 0.021, 0.0105, 0.05); gem('clasp3', -0.048, 0.0085, 0.017, 0.0515, C.goldHi);
      for (const e of [-1, 1]) { slab(`ds${e}`, [e * 0.062, 0.008, 0.0465], 0.0042, 0.0042, 0.003, C.goldHi); slab(`loop${e}`, [e * 0.06, 0.1, -0.012], 0.0125, 0.045, 0.005, C.leatherDark); slab(`side${e}`, [e * 0.0885, 0.02, 0.004], 0.004, 0.05, 0.011, C.leatherDark); slab(`sideG${e}`, [e * 0.0915, 0.03, 0.004], 0.0035, 0.009, 0.013, C.gold); } }

    // ---- the arms: a rolled sleeve, the tooled bracers; the shoulders' ornaments ----
    for (const [sd, s] of [['L', 1], ['R', -1]]) {
        const fo = arms[sd].fore, up = arms[sd].upper, fw = [[fo, 1]], ARM = facesOf(/^arms\./).filter(v => bp.getX(v) * s > 0), FY = at(fo).y, R = (y, o) => limb(ARM, FY + y, o, fw, y > -0.15 ? 0.071 : 0.062);
        const WR = [-0.02, -0.035, -0.05, -0.064, -0.078, -0.092, -0.105, -0.118, -0.13, -0.141, -0.15]; grid(`roll${sd}`, WR.map((y, i) => R(Math.max(y, -0.092), (i === 0 || i === WR.length - 1 ? -0.002 : i % 2 ? 0.01 : 0.003) - 0.006 * Math.max(0, i - 5) / 5).map((o, j) => { o.p.y = FY + y + 0.006 * Math.sin(j / 14 * TAU + i * 1.3); return o; })), i => col(C.coat).multiplyScalar(i % 2 ? 1.02 : 0.72), { closed: true });
        const BR = [[-0.13, 0.006], [-0.133, 0.0155], [-0.15, 0.0135], [-0.175, 0.011], [-0.205, 0.01], [-0.235, 0.0095], [-0.258, 0.009], [-0.262, 0.0115], [-0.268, 0.0105], [-0.282, 0.011], [-0.288, 0.0125], [-0.29, 0.004]], fa = s * PI / 2, RB = BR.map(([y, o], i) => limb(ARM, FY + Math.min(y, -0.172), o, fw, 0.06).map((q, j) => { q.p.y = FY + y; if (i && i < 3) q.p.y += 0.017 * Math.pow(Math.max(0, Math.cos(j / 14 * TAU - fa)), 6); return q; }));
        grid(`brace${sd}`, RB, i => col(i > 7 ? C.oxblood : C.leather).multiplyScalar(i === 1 || i === 7 ? 0.7 : 1), { closed: true });
        const onB = (y, a, o = 0) => { let i = 1; while (i < BR.length - 1 && BR[i][0] > y) i++; const t = clamp((BR[i - 1][0] - y) / (BR[i - 1][0] - BR[i][0])), j = ((a / TAU % 1) + 1) % 1 * 14, j0 = Math.floor(j) % 14, j1 = (j0 + 1) % 14, f = j - Math.floor(j), g = q => RB[q][j0].p.clone().lerp(RB[q][j1].p, f), p = g(i - 1).lerp(g(i), t), c = RB[i].reduce((v, q) => v.add(q.p), V3()).multiplyScalar(1 / 14); c.y = p.y; return { p: p.add(p.clone().sub(c).normalize().multiplyScalar(o + 0.0015)), w: fw }; };
        const bc = at(fo), bo = p => V3(p.x - bc.x, 0, p.z - bc.z).normalize(), M = 16, loop = (nm, f, wd, k = C.gold) => trace(nm, Array.from({ length: M + 1 }, (_, j) => { const a = j / M * TAU; return onB(f(a), a, 0.0008); }), bo, wd, k), vee = (y, d) => a => y - d * Math.pow(Math.max(0, Math.cos(a - fa)), 3);
        loop(`gb${sd}0`, vee(-0.15, 0.012), 0.0034); loop(`gb${sd}1`, vee(-0.172, 0.022), 0.0034); loop(`gb${sd}2`, vee(-0.188, 0.022), 0.003); loop(`gb${sd}3`, vee(-0.21, 0.03), 0.0034); loop(`gb${sd}4`, () => -0.258, 0.0034, C.goldHi); loop(`gb${sd}5`, () => -0.284, 0.0024);
        for (const [q, y, d] of [[0, -0.161, 0.017], [1, -0.199, 0.026]]) { const N = 18; trace(`gz${sd}${q}`, Array.from({ length: N + 1 }, (_, j) => { const a = fa + mix(-1.7, 1.7, j / N); return onB(vee(y, d)(a) + (j % 2 ? 0.0085 : -0.0085), a, 0.0012); }), bo, 0.0036, C.gold); trace(`gy${sd}${q}`, Array.from({ length: N + 1 }, (_, j) => { const a = fa + mix(-1.7, 1.7, j / N); return onB(vee(y, d)(a) + (j % 2 ? -0.0085 : 0.0085), a, 0.001); }), bo, 0.0028, C.goldHi); }
        for (const e of [-1, 1]) trace(`gc${sd}${e}`, [0, 0.25, 0.5, 0.75, 1].map(k => onB(mix(-0.222, -0.254, k), fa + e * mix(1.1, 0.05, k) , 0.001)), bo, 0.0028, C.gold);
        stud(`gt${sd}`, onB(-0.14, fa, 0.002), bo(onB(-0.14, fa).p), 0.0085, C.gold); stud(`gu${sd}`, onB(-0.215, fa, 0.002), bo(onB(-0.215, fa).p), 0.008);
        grid(`cuff${sd}`, [[-0.286, 0.002], [-0.292, 0.0095], [-0.316, 0.012], [-0.318, 0.002]].map(([y, o]) => R(y, o)), C.shirt, { closed: true });
        // the shoulder: overlapping leather plates edged in gold on his left; a braided tab on his right
        const o0 = at(up, -s * 0.012, -0.03, 0), sh = (el, a, off) => { const d = V3(s * Math.cos(el) * Math.cos(a), Math.sin(el), Math.cos(el) * Math.sin(a)).normalize(), h = clamp(cast(ARM, o0, d)?.r ?? 0.075, 0.066, 0.09); return { p: o0.clone().addScaledVector(d, h + off), w: [[up, 0.75], [spine, 0.25]] }; };
        const plates = s > 0 ? [[1.12, 0.78, 1.0, 0.012], [0.92, 0.42, 1.05, 0.009], [0.56, 0.12, 0.95, 0.004]] : [[1.1, 0.62, 0.8, 0.0]];
        plates.forEach(([e0, e1, wa, off], i) => { const m = 8, row = (e, o) => Array.from({ length: m + 1 }, (_, j) => { const a = mix(-wa, wa, j / m); return sh(e - 0.12 * Math.cos(a / wa * PI / 2), a, o); }); grid(`plate${sd}${i}`, [0, 0.35, 0.7, 1].map(k => row(mix(e0, e1, k), off + 0.012 + 0.004 * Math.sin(PI * k))), s > 0 ? (r) => col(C.leatherDark).multiplyScalar(1.1 + 0.15 * r) : C.coat); grid(`plateT${sd}${i}`, [0.86, 0.93, 1].map((k, q) => row(mix(e0, e1, k), off + 0.012 + (q === 1 ? 0.0075 : 0.004))), C.gold); if (s > 0) trace(`plateZ${sd}${i}`, Array.from({ length: 15 }, (_, j) => { const a = mix(-wa * 0.92, wa * 0.92, j / 14); return sh(mix(e0, e1, j % 2 ? 0.25 : 0.72) - 0.12 * Math.cos(a / wa * PI / 2), a, off + 0.0175); }), p => p.clone().sub(o0).normalize(), 0.0038, i === 1 ? C.goldHi : C.gold);
            if (i === plates.length - 1) for (let j = 0; j < 11; j++) { const a = mix(-wa, wa, (j + 0.5) / 11), e = e1 - 0.12 * Math.cos(a / wa * PI / 2), l = 0.16 + 0.2 * rnd(j + 90), t = s > 0 && j % 2 ? C.gold : C.coatIn; trace(`fr${sd}${j}`, [0, 0.5, 1].map(k => sh(e - l * k, a + 0.03 * k, off + 0.014)), p => p.clone().sub(o0).normalize(), s > 0 && j % 2 ? 0.005 : 0.013, t); } });
    }
    // the brooch on his left lapel, its chain
    { const c = soft(1.43, 0.86, 0.036), f = V3(Math.sin(0.86), 0.1, Math.cos(0.86)).normalize(), x = V3(f.z, 0, -f.x).normalize(), u = x.clone().cross(f).negate(), m = 10, R = (r, o) => Array.from({ length: m }, (_, j) => { const a = j / m * TAU, k = j % 2 ? 0.78 : 1; return { p: c.p.clone().addScaledVector(x, Math.cos(a) * r * k).addScaledVector(u, Math.sin(a) * r * k).addScaledVector(f, o), w: c.w }; });
      grid('brooch', [R(0.02, -0.004), R(0.019, 0.003), R(0.01, 0.006), R(0.0085, 0.002)], C.gold, { closed: true }); grid('gem', [R(0.0085, 0.003), R(0.0001, 0.008).map(o => ({ ...o, t: 'gem.c' }))], '#8a1a24', { closed: true });
      trace('pend', [[0, 0.004], [-0.013, -0.012], [0, -0.034], [0.013, -0.012], [0, 0.004]].map(([a, b]) => ({ p: c.p.clone().addScaledVector(x, a).addScaledVector(u, b - 0.012).addScaledVector(f, 0.004), w: c.w })), () => f, 0.004, C.goldHi);
      trace('chain', path([[1.4, 0.82, 0.032], [1.37, 0.76, 0.031], [1.33, 0.77, 0.027], [1.3, 0.73, 0.024]], 6).map(q => soft(...q)), axial, 0.0032, C.gold); for (const [k, e] of [[0, 0.012], [1, 0.009]]) { const q = soft(1.3 - k * 0.022, 0.73, 0.024); trace(`cross${k}`, [[-1, 0], [0, 1], [1, 0], [0, -1.3], [-1, 0]].map(([a, b]) => ({ p: q.p.clone().addScaledVector(x, a * e).addScaledVector(u, b * e), w: q.w })), () => f, 0.003, C.gold); } }
    // the boots' turned tops and straps
    for (const [sd, s] of [['L', 1], ['R', -1]]) { const g = legs[sd].shin, F0 = facesOf(/^legs\./).filter(v => bp.getX(v) * s > 0), w = [[g, 1]], KY = at(g).y, ring = (y, o) => limb(F0, KY + y, o, w);
        grid(`bootT${sd}`, [ring(-0.066, 0.002), ring(-0.062, 0.014), ring(-0.1, 0.016), ring(-0.128, 0.011), ring(-0.13, 0.001)], i => col(C.leather).multiplyScalar(i === 0 ? 0.6 : 1), { closed: true }); grid(`bootS${sd}`, [ring(-0.305, 0.001), ring(-0.31, 0.007), ring(-0.33, 0.007), ring(-0.335, 0.001)], C.leatherDark, { closed: true }); }

    // ---- all of it one mesh; the base's own head taken away; lit round ----
    { const hb = B.indexOf(head); drop(mesh, v => { let w = 0; for (let q = 0; q < 4; q++) if (bi.getComponent(v, q) === hb) w += bw.getComponent(v, q); return w > 0.35 || bp.getY(v) > 1.5; }); }   /* (every face on the head's joint, whatever its key) */
    const sk = createSkin(root, [...B, back, flapL, flapR]); sk.section('eldrin'); sk.faces(list); const own = sk.build(), ca = own.geometry.attributes.color;
    cols.forEach((c, i) => ca.setXYZ(i, c.r, c.g, c.b)); own.userData.eldrin = true;
    for (const m of [mesh, own]) { softNormals(m.geometry); for (const q of [].concat(m.material)) { q.flatShading = false; q.needsUpdate = true; } }
    let tail = 0;
    return { ...body0, skull: SKULL.hair, hipOut: 0.085, update(a) {
        body0.update?.(a); 
    }, late({ t, dt = 0.016, amp = 0, run = 0, jog = 0, air = 0, legs, hips, swim = 0, fall = 0, seated, climb = 0 }) {
        // the coat hangs, whatever the hips do, and trails with the speed; the back keeps clear of the leg behind; the two
        // fronts don't ride on the knees (a bell): they part, and the leg comes out between them
        const hx = hips.rotation.x, tL = legs.L.thigh.rotation.x, tR = legs.R.thigh.rotation.x, wave = Math.sin(t * 3.1) * 0.02 + Math.sin(t * 9) * 0.03 * jog;
        const trail = 0.05 * amp + 0.14 * jog + 0.16 * run + 0.25 * air + 0.55 * fall + 0.5 * swim, behind = Math.max(tL, tR), clear = L => { const a = hx + L.thigh.rotation.x, b = a + L.shin.rotation.x, kz = 0.45 * Math.sin(a), ky = 0.14 + 0.45 * Math.cos(a), fz = kz + 0.4 * Math.sin(b), fy = ky + 0.4 * Math.cos(b); return Math.max(0, Math.atan2(kz + 0.07, ky) - 0.24, fz > 0 ? Math.atan2(fz + 0.09, fy) - 0.29 : 0); }, cL = jog * clear(legs.L), cR = jog * clear(legs.R);   /* (at a run: how far back the coat must hang to clear that knee and heel) */
        tail += (Math.min(0.95, Math.max(cL, cR)) - tail) * (1 - Math.exp(-dt * 16));
        back.rotation.x = seated ? 0.12 : Math.max(trail + wave - hx * 0.75 * (1 - swim), behind * 0.62 + 0.02, tail, -hx * 0.18);
        for (const [f, th, sd] of [[flapL, tL, 1], [flapR, tR, -1]]) {
            const up = Math.max(0, -th - Math.max(0, hx) * 0.4);
            f.rotation.x = seated ? -0.45 : Math.max(-0.22, Math.min(0.62, trail * 0.7 + wave - hx * 0.6 * (1 - swim) + (th > 0 ? th * 0.4 : th * 0.16), 0.75 * (sd > 0 ? cL : cR)));
            f.rotation.z = sd * (seated ? 0.62 : Math.min(0.55, 0.03 + up * 0.34 + 0.4 * fall + 0.12 * air));
        }
    } };
}
