// The hatter's and armourer's kit (2026-12-27, the user: hats and helmets "a must"): shells that follow the skull, with real
// openings, turned edges and round shading. Everything is laid in the hats' own frame: the skull's top at y 0.26, its sides at
// x ±0.11 (character.js moves and scales the result onto each head). Measured on nine heads: face front z 0.12 (nose 0.138 at
// y 0.085), ears x 0.097 at y 0.11, nape z −0.105, chin y 0.02, eyes y 0.13, brows y 0.16, shoulders from y −0.03.
// One mesh per joint and material (colours are in the vertices): a whole helm is one draw.
import * as THREE from 'three';
import { softNormals } from '../../../engine/softNormals.js';

const D = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sgn = Math.sign;
export const deg = a => a * D;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const KIND = {
    steel: { metalness: 0.45, roughness: 0.42 }, gold: { metalness: 0.55, roughness: 0.34 }, mail: { metalness: 0.4, roughness: 0.62 },
    cloth: { roughness: 0.95 }, leather: { roughness: 0.72 },
};

// The size of a shell at a height: a dome (n: 1 a cone, 2 round, 5 flat-topped) over `low`, the rows below its widest
export function size(P, y) {
    if (y >= P.y0) { const t = clamp((y - P.y0) / (P.top - P.y0), 0, 1), r = Math.pow(Math.max(0, 1 - Math.pow(t, P.n ?? 2)), 1 / (P.n ?? 2)); return [P.w * r, P.f * r, P.b * r, (P.lean ?? 0) * t * t]; }
    let a = [P.y0, P.w, P.f, P.b]; for (const b of P.low ?? []) { if (y >= b[0]) { const k = (y - b[0]) / (a[0] - b[0]); return [b[1] + (a[1] - b[1]) * k, b[2] + (a[2] - b[2]) * k, b[3] + (a[3] - b[3]) * k, 0]; } a = b; }
    return [a[1], a[2], a[3], 0];
}
export function at(P, a, y, out = 0) { const [w, f, b, lean] = size(P, y), c = Math.cos(a); return [(w + out) * Math.sin(a), y, ((c >= 0 ? f : b) + out) * c + lean]; }

export function kit(ctx) {
    const bins = new Map();
    const tint = new Map(), rgb = c => { let q = tint.get(c); if (!q) { const k = new THREE.Color(c); tint.set(c, q = [k.r, k.g, k.b]); } return q; };
    const bin = (kind, on) => { const k = kind + '|' + on; let b = bins.get(k); if (!b) bins.set(k, b = { kind, on, pos: [], col: [] }); return b; };
    const same = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-6;
    const K = {
        tri(b, p, q, r, c, k = 1) { if (same(p, q) || same(q, r) || same(p, r)) return; b.pos.push(...p, ...q, ...r); const m = rgb(c); for (let i = 0; i < 3; i++) b.col.push(m[0] * k, m[1] * k, m[2] * k); },
        // a sheet of points P(i, j), 0…ni × 0…nj; shade(i, j) lightens or darkens a cell, skip(i, j) leaves it out
        sheet(P, ni, nj, c, { kind = 'steel', on = 'head', shade = null, skip = null } = {}) {
            const b = bin(kind, on), G = []; for (let i = 0; i <= ni; i++) { G.push([]); for (let j = 0; j <= nj; j++) G[i].push(P(i, j)); }
            for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { if (skip?.(i, j)) continue; const k = shade ? shade(i, j) : 1, cc = typeof c === 'function' ? c(i, j) : c; K.tri(b, G[i][j], G[i][j + 1], G[i + 1][j + 1], cc, k); K.tri(b, G[i][j], G[i + 1][j + 1], G[i + 1][j], cc, k); }
            return G;
        },
        // a round bar along points: a rolled rim, a strap (flat < 1: thin against the head), a horn (r a list)
        cord(pts, r, c, { kind = 'steel', on = 'head', closed = false, seg = 5, flat = 1, from = [0, 0.12, 0] } = {}) {
            const n = pts.length, V = p => new THREE.Vector3(...p), t = new THREE.Vector3(), o = new THREE.Vector3(), u = new THREE.Vector3(), rings = [];
            for (let i = 0; i < n; i++) {
                const p = V(pts[i]); t.copy(V(pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)])).sub(V(pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)])).normalize();
                o.copy(p).sub(V(from)); o.addScaledVector(t, -o.dot(t)); if (o.lengthSq() < 1e-8) o.set(0, 1, 0); o.normalize(); u.crossVectors(t, o);
                const R = Array.isArray(r) ? r[i] : r, ring = []; for (let k = 0; k <= seg; k++) { const a = (k % seg) / seg * Math.PI * 2, q = p.clone().addScaledVector(o, Math.cos(a) * R * flat).addScaledVector(u, Math.sin(a) * R); ring.push([q.x, q.y, q.z]); }
                rings.push(ring);
            }
            if (closed) rings.push(rings[0]);
            K.sheet((i, j) => rings[i][j], rings.length - 1, seg, c, { kind, on });
        },
        // the shell round the head: columns by angle (0 the face), from its top down to bottom(angle°); cuts: the angles (°) where
        // the edge steps (an opening's sides); lip: the edge's thickness turned in; rim: a rolled edge
        shell(P, c, { bottom, cuts = [], seg = 24, rows = 7, kind = 'steel', lip = 0.007, rim = null, warp = null, shade = null, from = -180, to = 180 }) {
            const full = to - from >= 360, A = []; for (let i = 0; i <= seg; i++) A.push(from + (to - from) * i / seg);
            for (const q of cuts) { for (let i = A.length - 1; i >= 0; i--) if (Math.abs(A[i] - q) < 180 / seg * 0.55 && A[i] > from + 0.1 && A[i] < to - 0.1) A.splice(i, 1); A.push(q - 0.4, q + 0.4); }
            A.sort((x, y) => x - y);
            const n = P.n ?? 2, W = (p, a, y) => (warp ? warp(p, a, y) : p), up = Math.max(3, Math.round(rows * 0.6)), dn = Math.max(1, rows - up);
            const yOf = (yb, j) => { const th = lo => Math.PI / 2 + (lo - Math.PI / 2) * j / up, h = t => P.y0 + (P.top - P.y0) * Math.pow(Math.max(0, Math.sin(t)), 2 / n);
                if (yb >= P.y0) { const lo = Math.asin(Math.pow(clamp((yb - P.y0) / (P.top - P.y0), 0, 1), n / 2)); return j <= up ? h(th(lo)) : yb; }
                return j <= up ? h(th(0)) : P.y0 + (yb - P.y0) * (j - up) / dn; };
            const G = K.sheet((i, j) => { const a = A[i], y = yOf(bottom(a), j); return j === 0 ? W([0, P.top, P.lean ?? 0], 0, P.top) : W(at(P, a * D, y), a, y); }, A.length - 1, up + dn, c, { kind, shade });
            const edge = G.map(g => g[up + dn]);
            if (lip) K.sheet((i, j) => { const a = A[i], y = bottom(a); return j === 0 ? edge[i] : W(at(P, a * D, y + (j === 2 ? 0.022 : 0), -lip), a, y); }, A.length - 1, 2, c, { kind, shade: () => 0.62 });
            if (rim) K.cord(full ? edge.slice(0, -1) : edge, rim.r ?? 0.005, rim.c ?? c, { kind: rim.kind ?? kind, closed: full, seg: rim.seg ?? 4 });
            return { A, edge };
        },
        // a plate riding on the shell: angles a0…a1, heights y0(a)…y1(a), lifted by out(a, y), its edges turned down
        plate(P, c, { a0, a1, y0, y1, out = 0.005, nu = 8, nv = 4, kind = 'steel', edge = 0.008, dark = 0.7 }) {
            const F = v => (typeof v === 'function' ? v : () => v), lo = F(y0), hi = F(y1), o = F(out);
            const X = (u, v, d) => { const a = a0 + (a1 - a0) * u, y = hi(a) + (lo(a) - hi(a)) * v; return at(P, a * D, y, o(a, y) - d); };
            K.sheet((i, j) => X(i / nu, j / nv, 0), nu, nv, c, { kind });
            if (!edge) return;
            const loop = []; for (let i = 0; i < nu; i++) loop.push([i / nu, 0]); for (let j = 0; j < nv; j++) loop.push([1, j / nv]); for (let i = nu; i > 0; i--) loop.push([i / nu, 1]); for (let j = nv; j >= 0; j--) loop.push([0, j / nv]);
            K.sheet((i, j) => X(...loop[i], j ? edge : 0), loop.length - 1, 1, c, { kind, shade: () => dark });
        },
        // a band up the dome at one angle (a spangenhelm's straps, a keel): hw its half width
        rib(P, a, y0, y1, hw, out, c, { kind = 'steel', nv = 6 } = {}) {
            const n = P.n ?? 2, t0 = Math.asin(Math.pow(clamp((y0 - P.y0) / (P.top - P.y0), 0, 1), n / 2)), t1 = Math.asin(Math.pow(clamp((y1 - P.y0) / (P.top - P.y0), 0, 1), n / 2)), tx = Math.cos(a * D), tz = -Math.sin(a * D);
            K.sheet((i, j) => { const y = P.y0 + (P.top - P.y0) * Math.pow(Math.sin(t0 + (t1 - t0) * j / nv), 2 / n), up2 = (y - P.y0) / (P.top - P.y0), o = i === 0 || i === 3 ? -0.003 : out * (1 - up2 ** 3), p = at(P, a * D, y, o), s = [-1, -0.75, 0.75, 1][i] * hw; return [p[0] + tx * s, p[1] + (i === 0 || i === 3 ? -0.002 : out * up2 ** 2), p[2] + tz * s]; }, 3, nv, c, { kind });
        },
        // a brim: from the shell at height y out to outW/outF/outB, its outer edge at yOut(angle°)
        brim(P, c, { y, w, f, b, yOut, kind = 'cloth', seg = 28, nv = 3, thick = 0.008, edge = null, from = -180, to = 180, sag = 0.6 }) {
            const full = to - from >= 360, X = (i, j, d) => { const a = from + (to - from) * i / seg, A = a * D, c0 = Math.cos(A), k = j / nv, p = at(P, A, y, -0.004), O = [w * Math.sin(A), 0, (c0 >= 0 ? f : b) * c0]; return [p[0] + (O[0] - p[0]) * k, y + (yOut(a) - y) * Math.pow(k, 1 / sag) + d, p[2] + (O[2] - p[2]) * k]; };
            const G = K.sheet((i, j) => X(i, j, 0), seg, nv, c, { kind }); K.sheet((i, j) => X(i, nv - j, -thick * (j === nv ? 0.2 : 1)), seg, nv, c, { kind, shade: () => 0.6 });
            K.sheet((i, j) => X(i, nv, j ? -thick : 0), seg, 1, edge ?? c, { kind });
            if (edge) { const e = G.map(g => g[nv]); K.cord(full ? e.slice(0, -1) : e, thick * 0.75, edge, { kind, closed: full, seg: 4 }); }
        },
        // a hood: an egg lying on its side, open at the face; rows [z, middle y, half width, up, down] from the face to the back
        hood(rows, c, { seg = 22, kind = 'cloth', roll = 0.008, fold = 0.003, lining = 0.45, shade = null, side = 0.75 } = {}) {
            const X = (i, j, d = 0) => { const [z, m, w, u, l] = rows[j], t = (i % seg) / seg * Math.PI * 2, s = Math.sin(t), q = Math.cos(t), k = 1 + fold / 0.12 * Math.sin(t * 5 + z * 40); return [sgn(s) * Math.pow(Math.abs(s), side) * (w - d) * k, m + q * ((q > 0 ? u : l) - d) * k, z + (j === 0 ? -0.05 * (1 - q) * 0.5 : j === 1 ? -0.014 * (1 - q) * 0.5 : 0)]; };
            const G = K.sheet((i, j) => X(i, j), seg, rows.length - 1, c, { kind, shade });
            K.sheet((i, j) => (j ? X(i, Math.min(j, 2), 0.01) : G[i][0]), seg, 2, c, { kind, shade: () => lining });
            if (roll) K.cord(G.slice(0, seg).map(g => g[0]), roll, c, { kind, closed: true, seg: 5, from: [0, 0.09, -0.05] });
        },
        // a mantle lying on the shoulders (on the spine): from the neck out to `r`, on whatever is worn under it
        mantle(c, { r = 0.19, rows = 5, seg = 26, kind = 'mail', lift = 0.012, cut = null, neck = 0.075, rise = 0.03, shade = null, rim = 0, edge = null } = {}) {
            const H = ctx.drape, G = [];
            for (let i = 0; i <= seg; i++) {
                const a = (i % seg) / seg * Math.PI * 2, R = typeof r === 'function' ? r(a / D) : r, col = [];
                for (let j = 0; j <= rows; j++) { const q = neck + (R - neck) * j / rows, x = Math.sin(a) * q, z = Math.cos(a) * q * 0.92 - 0.012; col.push([x, H(x, z) + lift, z]); }
                for (let j = rows - 1; j >= 0; j--) col[j][1] = Math.max(col[j][1], col[j + 1][1] + 0.002);
                for (let j = 1; j <= rows; j++) col[j][1] = Math.max(col[j][1], col[j - 1][1] - 0.075);   /* (over the shoulder's edge it hangs, it doesn't dive) */
                col.unshift([col[0][0] * 0.9, col[0][1] + rise, col[0][2] * 0.92]);
                const e = col.at(-1); col.push([e[0] * 0.99, e[1] - 0.012 - (cut ? cut(i) : 0), e[2] * 0.99]); G.push(col);
            }
            for (let k = 0; k < 3; k++) for (let j = 1; j <= rows + 2; j++) { const y = G.map(g => g[j][1]); for (let i = 0; i <= seg; i++) { const q = i % seg; G[i][j][1] = Math.max(y[q], (y[(q + 1) % seg] + y[(q + seg - 1) % seg]) / 2 - (cut ? 9 : 0)); } }   /* (it bridges the hollows) */
            K.sheet((i, j) => G[i][j], seg, rows + 2, edge ? (i, j) => (j >= rows ? edge : c) : c, { kind, on: 'spine', shade });
            if (rim) K.cord(G.slice(0, seg).map(g => g.at(-1)), rim, c, { kind, on: 'spine', closed: true, seg: 4, from: [0, 0.4, 0] });
        },
        ball(p, r, c, { kind = 'gold', on = 'head', sy = 1, sz = 1 } = {}) { const g = new THREE.OctahedronGeometry(r, 1).scale(1, sy, sz).translate(...p), b = bin(kind, on), q = g.attributes.position.array, m = rgb(c); for (let i = 0; i < q.length; i += 3) { b.pos.push(q[i], q[i + 1], q[i + 2]); b.col.push(...m); } },
        // a point on the dressed body: angle (°), height (the spine's frame), off it
        on(a, y, out = 0) { const r = ctx.girth(y, a * D) + out; return [Math.sin(a * D) * r, y, Math.cos(a * D) * r]; },
        // a strap round the body, pulled tight: straight between the body's high points, never inside it
        girdle(y, hw, c, { kind = 'leather', out = 0.008, seg = 32, round = 0.35, shade = null } = {}) {
            const Y = typeof y === 'function' ? y : () => y, R = []; for (let i = 0; i < seg; i++) { const a = i / seg * 360, h = Y(a); R.push(Math.max(ctx.girth(h, a * D), ctx.girth(h - hw * 0.8, a * D), ctx.girth(h + hw * 0.8, a * D))); }
            for (let k = 0; k < 3; k++) { const o = R.slice(); for (let i = 0; i < seg; i++) R[i] = Math.max(o[i], (o[(i + 1) % seg] + o[(i + seg - 1) % seg]) / 2); }
            K.belt = (a, d = 0) => { const f = ((a / 360 * seg) % seg + seg) % seg, i = Math.floor(f), r = R[i] + (R[(i + 1) % seg] - R[i]) * (f - i) + out + d; return [Math.sin(a * D) * r, Y(a), Math.cos(a * D) * r]; };
            const ROW = [[-0.012, 1], [0, 1], [out * round, 0.55], [out * round, -0.55], [0, -1], [-0.012, -1]];
            K.sheet((i, j) => { const a = i / seg * 360, p = K.belt(a, ROW[j][0]); return [p[0], p[1] + ROW[j][1] * hw, p[2]]; }, seg, 5, c, { kind, on: 'spine', shade: shade ?? ((i, j) => (j === 0 || j === 4 ? 0.62 : 1)) });
        },
        // a rounded box (a pouch, a buckle, a stone) turned to face the angle: w × h × d, e < 1 squarer
        box(p, a, [w, h, d], c, { kind = 'leather', on = 'spine', e = 0.45, seg = 10, rows = 6, tilt = 0 } = {}) {
            const pw = (v, q) => sgn(v) * Math.pow(Math.abs(v), q), C = Math.cos(a * D), Q = Math.sin(a * D), ct = Math.cos(tilt), st = Math.sin(tilt);
            K.sheet((i, j) => { const u = (i % seg) / seg * Math.PI * 2, t = (j / rows - 0.5) * Math.PI, x0 = pw(Math.cos(t), e) * pw(Math.sin(u), e) * w / 2, z = pw(Math.cos(t), e) * pw(Math.cos(u), e) * d / 2, y0 = -pw(Math.sin(t), e) * h / 2, x = x0 * ct - y0 * st, y = x0 * st + y0 * ct; return [p[0] + x * C + z * Q, p[1] + y, p[2] - x * Q + z * C]; }, seg, rows, c, { kind, on });
        },
        // a chain's path: round the neck's foot behind, down the breast to `y` in front, lying on the clothes
        loop(y, { n = 28, out = 0.006, wide = 1 } = {}) {
            const N = ctx.neckAt, o = [];
            for (let i = 0; i < n; i++) {
                const a = i / n * 360, s = Math.sin(a * D), k = Math.cos(a * D), b = N(a);   /* (a 0 in front) */
                if (k <= 0) { o.push([b[0], b[1] + 0.004, b[2]]); continue; }
                const t = Math.pow(k, 1.15), h = b[1] + (y - b[1]) * t, x = b[0] * (1 + 0.35 * wide * Math.sin(t * Math.PI)), r0 = Math.atan2(x, Math.max(0.03, b[2] + 0.03)), f = ctx.girth(h, r0) + out, z = Math.sqrt(Math.max(0.0004, f * f - x * x)), q = smooth(0.02, 0.4, k);
                o.push([x, h, b[2] + (z - b[2]) * q + (1 - q) * out]);
            }
            return o;
        },
        // the head itself at a height (with its hair): a band, a strap or a crown laid on it
        ring(y, out, { from = -180, to = 180, seg = 28 } = {}) { const Y = typeof y === 'function' ? y : () => y, o = []; for (let i = 0; i <= seg; i++) { const a = from + (to - from) * i / seg, h = Y(a), r = ctx.headR(h, a * D) + out; o.push([Math.sin(a * D) * r, h, Math.cos(a * D) * r]); } return o; },
        // a strap from ear to ear under the chin
        strap(c, { y = 0.17, out = 0.004 } = {}) { const o = []; for (let i = 0; i <= 14; i++) { const t = -1 + i / 7, k = Math.abs(t); const h = -0.004 + (y + 0.004) * Math.pow(k, 1.7), a = 62 * sgn(t) * Math.min(1, Math.pow(k, 0.6)) + 12 * t, r = h < 0.03 ? 0.092 - 0.012 * (1 - k) : ctx.headR(h, a * D) + out; o.push([Math.sin(a * D) * r, h, Math.cos(a * D) * r]); } K.cord(o, 0.0065, c, { kind: 'leather', flat: 0.45, seg: 4, from: [0, 0.1, 0.02] }); },
        mail(c, o = {}) { return { shade: (i, j) => (j % 2 ? 0.86 : 1.02) * (0.975 + 0.05 * ((i * 7 + j * 3) % 4) / 3), ...o }; },   /* (rows of rings: never a chess board) */
        done() {
            for (const b of bins.values()) {
                const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); softNormals(g);
                const made = ctx.add(ctx[b.on], g, ctx.mat('#ffffff', { ...KIND[b.kind], vertexColors: true, flatShading: false, side: THREE.DoubleSide }));
                made.userData.laid = true;   /* (laid where it goes: not moved again by its slot) */
            }
        },
    };
    return K;
}
// What a hat is fitted on: the head's own radius at a height and an angle (in the hats' frame), and the height of the shoulders
// with their clothes (in the spine's frame). Measured once, when a hat asks.
export function measures(meshes, head, spine, sk) {
    let R = null, Hh = null; const v = new THREE.Vector3(), NY = 24, NA = 24, k = (sk?.w ?? 0.22) / 0.22, C = 0.02, N = 36;
    const each = fn => { for (const m of meshes) { m.updateMatrixWorld(true); const hb = m.skeleton.bones.indexOf(head), g = m.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight; const w = i => { let s = 0; for (let q = 0; q < 4; q++) if (si.getComponent(i, q) === hb) s += sw.getComponent(i, q); return s; }; fn(m, p, w); } };
    const headTable = () => {
        head.updateMatrixWorld(true); R = Array.from({ length: NY }, () => new Float32Array(NA));
        each((m, p, w) => { for (let i = 0; i + 2 < p.count; i += 3) { if (w(i) < 0.6 || w(i + 1) < 0.6 || w(i + 2) < 0.6) continue; const q = [0, 1, 2].map(j => { const o = head.worldToLocal(m.localToWorld(v.fromBufferAttribute(p, i + j))); return [o.x / k, (o.y - sk.top) / k + 0.26, (o.z - sk.z) / k]; });
            for (const [a, b, c] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.34, 0.33, 0.33]]) { const x = q[0][0] * a + q[1][0] * b + q[2][0] * c, y = q[0][1] * a + q[1][1] * b + q[2][1] * c, z = q[0][2] * a + q[1][2] * b + q[2][2] * c, yi = Math.round((y + 0.02) / 0.0135), ai = (Math.round(Math.atan2(x, z) / (Math.PI * 2) * NA) + NA) % NA; if (yi >= 0 && yi < NY) R[yi][ai] = Math.max(R[yi][ai], Math.hypot(x, z)); } } });
        for (const r of R) for (let q = 0; q < 3; q++) for (let i = 0; i < NA; i++) if (!r[i]) r[i] = Math.max(r[(i + 1) % NA], r[(i + NA - 1) % NA]) * 0.99;
    };
    const bodyTable = () => {
        spine.updateMatrixWorld(true); Hh = new Float32Array(N * N).fill(-9);
        each((m, p, w) => { for (let i = 0; i + 2 < p.count; i += 3) { if (w(i) + w(i + 1) + w(i + 2) > 0.9) continue; const q = [0, 1, 2].map(j => { const o = spine.worldToLocal(m.localToWorld(v.fromBufferAttribute(p, i + j))); return [o.x, o.y, o.z]; }); if (Math.min(q[0][1], q[1][1], q[2][1]) < 0.3) continue;
            for (let a = 0; a <= 4; a++) for (let b = 0; a + b <= 4; b++) { const A = a / 4, B = b / 4, c = 1 - A - B, x = q[0][0] * A + q[1][0] * B + q[2][0] * c, y = q[0][1] * A + q[1][1] * B + q[2][1] * c, z = q[0][2] * A + q[1][2] * B + q[2][2] * c, ix = Math.round(x / C + N / 2), iz = Math.round(z / C + N / 2); if (ix >= 0 && iz >= 0 && ix < N && iz < N) Hh[iz * N + ix] = Math.max(Hh[iz * N + ix], y); } } });
    };
    // the dressed body round the spine: its radius at a height and an angle, the arms left out (belts, pouches, chains lie on it)
    let Gt = null; const GA = 48, G0 = -0.3, GN = 46, near = (r, i, d) => { for (let e = 1; e <= d; e++) { const q = r[(i + e) % GA] || r[(i + GA - e) % GA]; if (q) return q; } return 0; };
    const girthTable = () => {
        spine.updateMatrixWorld(true); Gt = Array.from({ length: GN }, () => new Float32Array(GA));
        for (const m of meshes) {
            m.updateMatrixWorld(true); const g = m.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, off = m.skeleton.bones.map(b => b === head || !!b.userData.limb), M = new THREE.Matrix4().copy(spine.matrixWorld).invert().multiply(m.matrixWorld), q = [0, 0, 0].map(() => new THREE.Vector3());
            for (let i = 0; i + 2 < p.count; i += 3) {
                let w = 0; for (let j = 0; j < 3; j++) for (let e = 0; e < 4; e++) if (off[si.getComponent(i + j, e)]) w += sw.getComponent(i + j, e); if (w > 0.6) continue;
                for (let j = 0; j < 3; j++) q[j].fromBufferAttribute(p, i + j).applyMatrix4(M);
                if (Math.max(q[0].y, q[1].y, q[2].y) < G0 || Math.min(q[0].y, q[1].y, q[2].y) > G0 + GN * 0.02) continue;
                const n = clamp(Math.ceil(Math.max(q[0].distanceTo(q[1]), q[1].distanceTo(q[2]), q[2].distanceTo(q[0])) / 0.016), 1, 8);
                for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) { const c = n - a - b, x = (q[0].x * a + q[1].x * b + q[2].x * c) / n, y = (q[0].y * a + q[1].y * b + q[2].y * c) / n, z = (q[0].z * a + q[1].z * b + q[2].z * c) / n, yi = Math.round((y - G0) / 0.02), ai = (Math.round(Math.atan2(x, z) / (Math.PI * 2) * GA) + GA) % GA; if (yi >= 0 && yi < GN) Gt[yi][ai] = Math.max(Gt[yi][ai], Math.hypot(x, z)); }
            }
        }
        for (const r of Gt) { const o = r.slice(); for (let i = 0; i < GA; i++) if (!o[i]) r[i] = near(o, i, 6) || 0.12; }
    };
    const girth = (y, a) => { if (!Gt) girthTable(); const f = clamp((y - G0) / 0.02, 0, GN - 1.001), i = Math.floor(f), g = ((a / (Math.PI * 2) * GA) % GA + GA) % GA, j = Math.floor(g), L = q => { const r = Gt[q]; return r[j % GA] + (r[(j + 1) % GA] - r[j % GA]) * (g - j); }; return L(i) + (L(i + 1) - L(i)) * (f - i); };
    return {
        girth,
        headR(y, a) { if (!sk) return 0.12; if (!R) headTable(); const f = clamp((y + 0.02) / 0.0135, 0, NY - 1), i = Math.floor(f), g = ((a / (Math.PI * 2) * NA) % NA + NA) % NA, j = Math.floor(g), L = q => { const r = R[Math.min(NY - 1, q)]; return r[j % NA] + (r[(j + 1) % NA] - r[j % NA]) * (g - j); }; return Math.max(L(i), L(i + 1)); },
        drape(x, z) { if (!Hh) bodyTable(); const ix = Math.round(x / C + N / 2), iz = Math.round(z / C + N / 2); let s = 0, n = 0, m = -9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const h = Hh[clamp(iz + i, 0, N - 1) * N + clamp(ix + j, 0, N - 1)]; if (h > -8) { s += h; n++; m = Math.max(m, h); } } return n ? (s / n + m) / 2 : 0.4; },
    };
}
