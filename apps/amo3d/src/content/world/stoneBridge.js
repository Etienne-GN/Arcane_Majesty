// A stone bridge in one piece (2026-12-26, the user: "a bridge end very weird looking" — it was a row of tilted boxes that came
// apart where the ramp met the bank): its deck, parapets and copings swept along one smooth line from bank to bank, shallow
// arches between the piers, a post at each corner.
import * as THREE from 'three';

const ss = t => t * t * (3 - 2 * t);
// a, b: [x, z] ends · ya, yb: the ground there · mid: the deck's height over the water · W: width · ground(x, z) · foot: how deep the piers go
export function stoneBridge({ a, b, ya, yb, mid, W = 6.4, ground, foot }) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, N = Math.max(8, Math.ceil(L / 1.5)), step = L / N;
    mid = Math.max(ya, yb, Math.min(mid, Math.min(ya, yb) + L * 0.075));   /* (a short bridge stays low: never a steep hump) */
    const R = y0 => Math.min(L * 0.48, Math.max(8, (mid - y0) * 8)), Ra = R(ya), Rb = R(yb);
    const Y = Array.from({ length: N + 1 }, (_, i) => {
        const t = i * step, y = t < L / 2 ? ya + (mid - ya) * ss(Math.min(1, t / Ra)) : yb + (mid - yb) * ss(Math.min(1, (L - t) / Rb));
        return Math.max(y, ground(a[0] + ux * t, a[1] + uz * t)) + 0.05;   /* (never under the bank it leaves) */
    });
    const yAt = t => { const f = Math.max(0, Math.min(N, t / step)), i = Math.min(N - 1, Math.floor(f)); return Y[i] + (Y[i + 1] - Y[i]) * (f - i); };
    const at = (t, s, y) => [a[0] + ux * t + uz * s, y, a[1] + uz * t - ux * s];
    const spans = Math.max(1, Math.round(L / 12)), piers = Array.from({ length: spans - 1 }, (_, i) => (i + 1) * L / spans).filter(t => { const p = at(t, 0, 0); return yAt(t) - ground(p[0], p[2]) > 1.2; });
    const under = t => { const u = (t / L * spans) % 1, e = 2 * u - 1; return 0.6 + 1.1 * (t <= 0 || t >= L ? 1 : e * e); };   /* (the arch: thin at the crown, deep at the piers) */
    const out = { stone: [], dark: [] };
    const quad = (T, p, c) => {   /* four corners, turned away from c */
        const [A, B, C, D] = p, e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
        const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], m = [0, 1, 2].map(i => (A[i] + B[i] + C[i] + D[i]) / 4 - c[i]);
        const o = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C]; for (const v of o) T.push(...v);
    };
    // a bar swept along the deck: from s0 to s1 across, from lo(t) to hi(t) above the deck's line
    const sweep = (T, s0, s1, lo, hi) => {
        const ring = i => { const t = i * step, y = Y[i]; return [at(t, s0, y + lo(t)), at(t, s1, y + lo(t)), at(t, s1, y + hi(t)), at(t, s0, y + hi(t))]; }, mean = r => [0, 1, 2].map(i => r.reduce((q, v) => q + v[i], 0) / r.length);
        for (let i = 0; i < N; i++) { const p = ring(i), q = ring(i + 1), c = mean([...p, ...q]); for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; quad(T, [p[j], p[k], q[k], q[j]], c); } }
        const p = ring(0), q = ring(N); quad(T, p, mean(q)); quad(T, q, mean(p));
    };
    const block = (T, t, s, ht, hs, y0, y1) => { const c = at(t, s, (y0 + y1) / 2), P = (i, j, y) => at(t + i * ht, s + j * hs, y), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const [p, q] = [k[i], k[(i + 1) % 4]]; quad(T, [P(...p, y0), P(...q, y0), P(...q, y1), P(...p, y1)], c); } quad(T, k.map(p => P(...p, y1)), c); };
    const h = W / 2;
    sweep(out.stone, -h, h, t => -under(t), () => 0);
    for (const s of [-1, 1]) {
        sweep(out.dark, s * (h - 0.42), s * (h + 0.06), () => -0.2, () => 0.85);
        sweep(out.stone, s * (h - 0.5), s * (h + 0.14), () => 0.85, () => 1.02);
        for (const t of [0.25, L - 0.25]) { const y = yAt(t), g = at(t, s * h, 0), lo = Math.min(y, ground(g[0], g[2])) - 0.8; block(out.dark, t, s * (h - 0.18), 0.45, 0.45, lo, y + 1.3); block(out.stone, t, s * (h - 0.18), 0.56, 0.56, y + 1.3, y + 1.5); }
    }
    for (const t of piers) { const p = at(t, 0, 0), y0 = foot ?? ground(p[0], p[2]) - 1.5; block(out.dark, t, 0, 0.95, h * 0.94, y0, yAt(t) - 1.3); }
    const geo = v => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
    return { a, ux, uz, L, W, yAt, stone: geo(out.stone), dark: geo(out.dark) };
}
