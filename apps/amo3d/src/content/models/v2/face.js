// A sculpted face and its hair (2026-12-27, first made in seraphina_rebel_new.js): the method shared, the features each
// character's own — its head table, relief, colours, eyes, brows, lips, ears, locks. Rules: the character-models skill,
// "A sculpted head: jaw, chin, nape".
import * as THREE from 'three';
import { LITE } from '../../../engine/lib.js';
import { V3, col, clamp, sm, mix, PI, TAU, curve, headPt } from './kit.js';

const FR = LITE ? [0, 0.1, 0.22, 0.39, 0.58, 0.78, 0.945, 1] : [0, 0.05, 0.1, 0.155, 0.22, 0.3, 0.39, 0.48, 0.58, 0.68, 0.8, 0.92, 1], BK = LITE ? [0.8, 0.28, 0] : [0.85, 0.5, 0];
const tone = (c, k) => col(c).multiplyScalar(k);
/** HEAD: the head's table (kit.js headPt), ROWS its rings; relief(x, y) what lies on the face; skinTone(x, y, z); EY, HZ the
 *  eyes' line and the head's middle; C { skin, hair, hairHi }. */
export function sculptFace(K, { head, spine, EY, HZ, HEAD, ROWS, relief, skinTone, C, det = null }) {
    const { grid } = K, hw = [[head, 1]], half = [...(det?.FR ?? FR).map(f => [f, 1]), ...(det?.BK ?? BK).map(f => [f, -1])], ringHalf = [...half.map(h => [...h, 1]), ...half.slice(1, -1).reverse().map(h => [...h, -1])];
    const faceAt = (x, y) => { const [w, f, , , n] = curve(HEAD, y), s = Math.min(0.999, Math.pow(Math.abs(x) / w, n / 2)); return f * Math.pow(Math.sqrt(1 - s * s), 2 / n) + relief(x, y); };
    const skinAt = p => skinTone(p.x, p.y - EY, p.z - HZ);
    // the head and the neck, one skin; shaded under the jaw
    grid('head', ROWS.map(y => { const hd = sm(-0.2, -0.135, y); return ringHalf.map(([fr, fb, s]) => {
        const q = headPt(HEAD, y, fr, fb, s); return { p: V3(q.x, EY + q.y, HZ + q.z + relief(q.x, y) * q.face), w: hd > 0.99 ? hw : [[head, hd], [spine, 1 - hd]].filter(([, k]) => k > 1e-3) }; }); }), (i, j, p) => skinAt(p).multiplyScalar(1 - 0.17 * sm(-0.118, -0.137, ROWS[i]) * (1 - 0.85 * sm(-0.14, -0.2, ROWS[i])) * sm(0, 0.045, p.z - HZ)), { closed: true });
    const F = (x, y, lift = 0) => ({ p: V3(x, EY + y, HZ + faceAt(x, y) + lift), w: hw });
    /** An eye with its lids and lashes. s: the side; ex, ey its middle; rw half its width; up, lo its opening; tilt the outer corner's rise. */
    const eye = (s, { ex, ey, rw, up, lo, tilt, iris, pupil, eyes, rim, lash, shade, under = shade, flick = 0.0024, white = '#cbc6c6' }) => {
        const X = u => s * (ex + u * rw), top = u => ey + up * Math.pow(1 - u * u, 0.6) + tilt * u, bot = u => ey - lo * Math.pow(1 - u * u, 0.8) + tilt * u;
        const U = [-1, -0.75, -0.42, 0, 0.42, 0.75, 1], socket = faceAt(ex, ey), dome = (x, y) => HZ + socket + 0.0052 - ((x - s * ex) ** 2 + (y - ey) ** 2) * 14, E = (x, y, l = 0) => ({ p: V3(x, EY + y, dome(x, y) + l), w: hw });
        grid(`eye${s}`, [0, 0.33, 0.66, 1].map(v => U.map(u => E(X(u), mix(top(u), bot(u), v)))), i => (i === 0 ? tone(white, 0.6) : col(white)));
        const disc = (nm, r, l, c1, c2 = c1) => { const m = 14, ix = X(-0.03), iy = ey + 0.0006, ring = (k, ll) => Array.from({ length: m }, (_, i) => { const a = i / m * TAU; return E(ix + Math.cos(a) * r * k, clamp(iy + Math.sin(a) * r * k, bot(0) + 0.0004, top(0) - 0.0008), ll); }); grid(nm, [Array.from({ length: m }, () => ({ ...E(ix, iy, l), t: `${nm}.c` })), ring(0.62, l), ring(1, l * 0.9)], i => col(i === 2 ? c2 : c1), { closed: true }); };
        disc(`iris${s}`, iris, 0.0006, eyes, rim); disc(`pupil${s}`, pupil, 0.0011, '#07090b');
        grid(`glint${s}`, [[0, 0.0014], [0.0014, 0]].map(([a, b]) => [E(X(-0.03) - 0.0022 + a, ey + 0.0024 + b, 0.0017), E(X(-0.03) - 0.0022 - b, ey + 0.0024 - a, 0.0017)]), '#ffffff');
        const lid = (f, d, k) => U.map(u => { const y = f(u) + d * (1 - 0.35 * u * u); return { p: V3(X(u * k), EY + y, Math.max(HZ + faceAt(X(u * k), y), dome(X(u), f(u))) + 0.0014), w: hw }; });
        grid(`lash${s}`, [U.map(u => E(X(u * 1.03), top(u) - 0.0009, 0.0022)), U.map(u => E(X(u * 1.05 + (u === 1 ? 0.22 : 0)), top(u) + 0.0022 * (1.1 - 0.4 * Math.abs(u)) + (u === 1 ? flick : 0), 0.0026))], lash);
        grid(`lid${s}`, [U.map(u => E(X(u * 1.05), top(u) + 0.0011, 0.0026)), lid(top, 0.0042, 1.1), U.map(u => F(X(u * 1.16), top(u) + 0.0088, 0.0002))], (i, j, p) => (i === 2 ? skinAt(p) : tone(shade, i ? 0.85 : 0.6)));
        grid(`low${s}`, [U.map(u => E(X(u * 1.02), bot(u) + 0.0005, 0.0012)), lid(bot, -0.003, 1.08), U.map(u => F(X(u * 1.12), bot(u) - 0.0062, 0.0002))], (i, j, p) => (i === 2 ? skinAt(p) : tone(under, i ? 0.8 : 0.55)));
    };
    /** A brow: [x, y, thickness] from the nose out. */
    const brow = (s, W, colour) => grid(`brow${s}`, [0, 0.5, 1].map(v => W.map(([x, y, t]) => F(s * x, y + t * v, v === 0.5 ? 0.003 : 0.0006))), colour);
    /** The lips: half-width, their parting's height, the heights of the upper and the lower one, how far the corners drop. */
    const lips = ({ W, y0, hi, lo, drop = 0.0014, colour }) => {
        const U = [-1, -0.78, -0.52, -0.26, 0, 0.26, 0.52, 0.78, 1], mid = u => y0 - drop * u * u + 0.0007 * Math.cos(u * 6), up = u => mid(u) + hi * Math.pow(1 - u * u, 0.75) * (1 - 0.2 * Math.exp(-((u / 0.16) ** 2))) + 0.0004, dn = u => mid(u) - lo * Math.pow(1 - u * u, 0.62) - 0.0004, L = (f, l) => U.map(u => F(u * W, f(u), l));
        grid('lipU', [L(up, 0.0007), L(u => mix(up(u), mid(u), 0.45), 0.0022), L(mid, 0.0009)], i => tone(colour, [0.9, 1.25, 0.4][i])); grid('lipL', [L(mid, 0.0009), L(u => mix(mid(u), dn(u), 0.5), 0.0026), L(dn, 0.0007)], i => tone(colour, [0.4, 1.4, 0.85][i]));
    };
    /** A long pointed ear, swept out, back and up; returns where a ring hangs from its lobe. */
    const elvenEar = (s, { x = 0.0715, out = 0.05, rise = 0.052, back = 0.062, h = 0.029, inner = '#b0766c' } = {}) => {
        const b = V3(s * x, EY - 0.01, HZ - 0.008), t = V3(s * out, rise, -back), ax = t.clone().normalize(), v = V3(0, 1, 0).addScaledVector(ax, -ax.y).normalize(), n = v.clone().cross(ax).multiplyScalar(-s).normalize();
        const T = [[1, 0.0004, 0], [0.86, 0.007, 0], [0.66, 0.0135, 0.002], [0.42, 0.0205, 0.0015], [0.18, 0.0265, -0.003], [0, 0.025, -0.007]].map(([u, k, d]) => [u, k * h / 0.029, d]);
        grid(`ear${s}`, T.map(([u, k, d]) => [[1, 0], [0.74, 0.0036], [0.3, -0.0035], [-0.42, -0.0045], [-0.82, 0.003], [-1, 0], [-0.1, -0.0095]].map(([a, q]) => ({ p: b.clone().addScaledVector(t, u).addScaledVector(v, a * k + d).addScaledVector(n, q * Math.min(1, k / 0.016)), w: hw }))), (i, j) => (j === 2 || j === 3 ? col(inner).lerp(col(C.skin), 0.25) : tone(C.skin, j === 6 ? 0.82 : j === 1 || j === 4 ? 1.04 : 0.95)), { closed: true });
        return b.clone().addScaledVector(t, 0.2).addScaledVector(v, -0.028 * h / 0.029);
    };
    // the scalp, measured from the skull's middle: a way round (az, 0 ahead), a height (el), off it
    const SC = [EY + 0.018, HZ - 0.006], memo = new Map(), scalp = (az, el, k = 0) => {
        const key = `${az.toFixed(3)},${el.toFixed(3)}`, ce = Math.cos(el), se = Math.sin(el), sa = Math.sin(az), ca = Math.cos(az); let r = memo.get(key);
        if (r == null) { let lo = 0.02, hi = 0.2; for (let i = 0; i < 14; i++) { r = (lo + hi) / 2; const [w, f, bk, , nn] = curve(HEAD, 0.018 + r * se), X = Math.abs(r * ce * sa) / Math.max(1e-4, w), z = r * ce * ca - 0.006, Zz = Math.abs(z) / Math.max(1e-4, z > 0 ? f : -bk), q = z > 0 ? nn : 2; if (0.018 + r * se < (det ? HEAD[0][0] - 0.002 : 0.119) && X ** q + Zz ** q < 1) lo = r; else hi = r; } memo.set(key, r); }
        return V3(sa * ce * (r + k), SC[0] + se * (r + k), SC[1] + ca * ce * (r + k)); };
    const cap = hairline => { const NA = LITE ? 24 : 36; grid('cap', Array.from({ length: 8 }, (_, i) => Array.from({ length: NA }, (_, j) => { const az = j / NA * TAU, el = mix(hairline(az), PI / 2, i / 7); return { p: scalp(az, el, i === 0 ? 0.001 : 0.008), w: hw, ...(i === 7 ? { t: 'cap.top' } : {}) }; })), (i, j) => tone(C.hair, i ? 0.85 + 0.3 * (j % 2) : 0.6), { closed: true }); };
    /** One lock: a flat strand along a curve, tapered to its end; w0 half its width, th its thickness, tn 0–1 its shade, wAt(u, p) its joints, c0 its colour when it isn't hair (fur). */
    let n = 0; const lock = (cv, w0, th, tn, wAt = () => hw, m = LITE ? 4 : 8, ctr = V3(0, SC[0], SC[1]), root0 = 0.24, c0 = null) => {
        const id = `lock${n++}`, R = []; for (let i = 0; i <= m; i++) { const u = i / m, p = cv.getPoint(u), t = cv.getTangent(u), c = typeof ctr === 'function' ? ctr(p) : ctr, o = p.clone().sub(c).normalize(), sd = t.clone().cross(o).normalize(), up = sd.clone().cross(t).normalize(), k = Math.pow(Math.sin(PI * mix(root0, 1, Math.pow(u, 1.25))), 0.8) + 0.02, w = wAt(u, p); R.push([[-1, 0], [-0.4, 0.8], [0.4, 0.9], [1, 0.1], [0, -0.6]].map(([a, b]) => ({ p: p.clone().addScaledVector(sd, a * w0 * k).addScaledVector(up, b * th * k), w }))); }
        const lo = tone(c0 ?? C.hair, 0.75 + tn * 0.35), hi = c0 ? tone(c0, 1.25) : col(C.hair).lerp(col(C.hairHi), 0.25 + tn * 0.6); grid(id, R, (i, j) => (j === 1 || j === 2 ? lo.clone().lerp(hi, Math.sin(PI * clamp(i / m * 1.1))) : lo), { closed: true }); };
    return { hw, F, faceAt, eye, brow, lips, elvenEar, SC, scalp, cap, lock, cr: P => new THREE.CatmullRomCurve3(P) };
}
/** Joints for hair that hangs: a chain from P0 down, its lengths; the joints a point below P0 follows. */
export function hairChain(root, head, P0, LEN, name = 'hair_chain') {
    const chain = []; let par = head; LEN.forEach((l, k) => { const b = new THREE.Group(); b.name = `${name}_${k}`; if (k === 0) b.position.copy(head.worldToLocal(root.localToWorld(P0.clone()))); else b.position.set(0, -LEN[k - 1], 0); par.add(b); chain.push(b); par = b; }); root.updateMatrixWorld(true);
    const N = LEN.length - 1, wAt = d => { if (d <= 0) return [[chain[0], 0.5], [head, 0.5]]; let k = 0, a = 0; while (k < N && d > a + LEN[k]) a += LEN[k++]; const t = clamp((d - a) / LEN[k]); return k < N ? [[chain[k], 1 - t], [chain[k + 1], t]].filter(([, w]) => w > 1e-3) : [[chain[N], 1]]; };
    return { chain, wAt };
}
