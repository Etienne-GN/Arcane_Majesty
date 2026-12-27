// The sculpting kit (2026-12-27, first made inside eldrin_new.js): his or her own faces laid on a base body — grids of
// corners, boxes, straps and traces that follow the body, rings round a limb — gathered, then built as one skinned mesh.
import * as THREE from 'three';
import { createSkin } from './skin.js';
import { softNormals } from '../../../engine/softNormals.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z), col = h => new THREE.Color(h), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const PI = Math.PI, TAU = PI * 2, rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
/** A table [[v, ...values]…], v falling: eased between its rows. */
export const curve = (T, v) => {
    if (v >= T[0][0]) return T[0].slice(1);
    for (let i = 1; i < T.length; i++) if (v >= T[i][0]) {
        const a = T[i - 1], b = T[i], t = (v - a[0]) / (b[0] - a[0]), p = T[i - 2] ?? a, q = T[i + 1] ?? b, h = b[0] - a[0], t2 = t * t, t3 = t2 * t;
        return a.slice(1).map((A, k) => { const B = b[k + 1], m0 = (B - p[k + 1]) / ((b[0] - p[0]) || 1) * h, m1 = (q[k + 1] - A) / ((q[0] - a[0]) || 1) * h; return (2 * t3 - 3 * t2 + 1) * A + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * B + (t3 - t2) * m1; });
    }
    return T.at(-1).slice(1);
};
/** A corner of a sculpted head's ring. T: [y, half-width, front, back, rise, squareness, up]. The jaw's edge climbs from the chin
 *  to its corner under the ear: `rise` lifts a ring's SIDES, so a half-width shows at y + rise, not at y — the table must keep
 *  the jaw's corner wide there (~0.7 of the cheekbones for a woman, ~0.82 for a man), or the face ends in a funnel. `up` lifts its
 *  FRONT: under the chin the rings climb back to the throat, or the chin sags into the neck. fr: 0 ahead … 1 the side; fb: 1 the front, -1 the back. */
export const headPt = (T, y, fr, fb, s) => {
    const [w, f, b, rise, n, up = 0] = curve(T, y), sn = Math.pow(fr, n / 2), cs = Math.sqrt(Math.max(0, 1 - sn * sn)), k = fb > 0 ? Math.pow(clamp((fr - 0.3) / 0.7), 1.1) : fr * fr;
    return { x: s * w * fr, y: y + rise * k + (fb > 0 ? up * (1 - k) : 0), z: fb > 0 ? f * Math.pow(cs, 2 / n) : b * cs, face: fb > 0 ? 1 - sm(0.8, 1, fr) : 0 };
};
/** Faces of a base mesh taken away (gone(v): that corner is), its groups kept right. */
export function dropFaces(m, gone) {
    const g = m.geometry, K = m.userData.editKeys, keep = [], N = g.attributes.position.count;   /* (past the body's own corners K come the garments' shells — boots, plate, mail — merged in: never dropped, 2026-12-27) */
    for (let v = 0; v < N; v += 3) if (v >= K.length || ![0, 1, 2].every(k => gone(v + k))) keep.push(v);
    const was = g.groups.map(q => ({ ...q })), NG = was.map(q => ({ start: 0, count: 0, materialIndex: q.materialIndex }));
    for (const v of keep) { const q = was.findIndex(r => v >= r.start && v < r.start + r.count); if (q >= 0) NG[q].count += 3; }
    let at0 = 0; for (const q of NG) { q.start = at0; at0 += q.count; } g.groups = NG;
    for (const [nm, A] of Object.entries(g.attributes)) { const z = A.itemSize, out = new A.array.constructor(keep.length * 3 * z); keep.forEach((v, i) => out.set(A.array.subarray(v * z, (v + 3) * z), i * 3 * z)); g.setAttribute(nm, new THREE.BufferAttribute(out, z, A.normalized)); }
    m.userData.editKeys = keep.filter(v => v < K.length).flatMap(v => [K[v], K[v + 1], K[v + 2]]);
}

export function sculptKit({ root, mesh, spine }) {
    root.updateMatrixWorld(true);
    const at = (g, x = 0, y = 0, z = 0) => root.worldToLocal(g.localToWorld(V3(x, y, z)));
    const list = [], cols = [];
    const tri = (a, b, c, ca, cb, cc) => { list.push([a, b, c, '#ffffff']); cols.push(ca, cb, cc); };
    /** Rows of corners { p, w } → faces; colour: one, or (i, j, p) → one. */
    const grid = (name, P, colour, { closed = false } = {}) => {
        const cf = typeof colour === 'function' ? colour : (c => () => c)(col(colour)), K = P.map((r, i) => r.map((o, j) => { o.t ??= `${name}.${i}.${j}`; return cf(i, j, o.p); }));
        for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < P[i].length - (closed ? 0 : 1); j++) {
            const k = (j + 1) % P[i].length;
            tri(P[i][j], P[i + 1][j], P[i + 1][k], K[i][j], K[i + 1][j], K[i + 1][k]); tri(P[i][j], P[i + 1][k], P[i][k], K[i][j], K[i + 1][k], K[i][k]);
        }
    };
    const box = (name, c, X, Y, Z, colour, w) => {   /* a small soft-edged box on three half-axes */
        const N = 4, rows = [[-1, 1], [1, 0.8]].map(([v, k]) => Array.from({ length: N }, (_, i) => { const a = (i + 0.5) / N * TAU, q = Math.SQRT2; return { p: c.clone().addScaledVector(X, Math.cos(a) * q * k).addScaledVector(Z, Math.sin(a) * q * k).addScaledVector(Y, v), w }; }));
        const cap = (v, m) => Array.from({ length: N }, () => ({ p: c.clone().addScaledVector(Y, v), w, t: `${name}.c${m}` })); grid(name, [cap(-1, 0), ...rows, cap(1, 1)], colour, { closed: true });
    };

    // the body measured: where a line from inside leaves it (how far, the joints there)
    const g0 = mesh.geometry, bp = g0.attributes.position, bi = g0.attributes.skinIndex, bw = g0.attributes.skinWeight, B = mesh.skeleton.bones, keys = mesh.userData.editKeys, pts = mesh.userData.points;
    const tagOf = v => pts.get(keys[v])?.t ?? '';
    const facesOf = f => { const o = []; for (let v = 0; v < bp.count; v += 3) if (f(v)) o.push(v); return o; };
    const armWeight = v => { let s = 0; for (let k = 0; k < 3; k++) for (let q = 0; q < 4; q++) if (bw.getComponent(v + k, q)) s += bw.getComponent(v + k, q) * (B[bi.getComponent(v + k, q)]?.userData.kitLimb ? 1 : 0); return s / 3; };
    const TORSO = facesOf(v => /^torso\./.test(tagOf(v)) || (/^add\./.test(tagOf(v)) && armWeight(v) < 0.3 && bp.getY(v) > 0.85)), a3 = V3(), b3 = V3(), c3 = V3(), hit = V3(), ray = new THREE.Ray();
    const cast = (F0, o, d) => {
        ray.origin.copy(o); ray.direction.copy(d); let best = -1, bv = -1;
        for (const v of F0) { a3.fromBufferAttribute(bp, v); b3.fromBufferAttribute(bp, v + 1); c3.fromBufferAttribute(bp, v + 2); if (!ray.intersectTriangle(a3, b3, c3, false, hit)) continue; const l = hit.distanceToSquared(o); if (l > best) { best = l; bv = v; } }
        if (bv < 0) return null;
        const m = new Map(); for (let k = 0; k < 3; k++) for (let q = 0; q < 4; q++) { const wt = bw.getComponent(bv + k, q); if (wt) { const b = B[bi.getComponent(bv + k, q)]; m.set(b, (m.get(b) ?? 0) + wt / 3); } }
        return { r: Math.sqrt(best), w: [...m] };
    };
    const memo = new Map(), CZ = at(spine).z - 0.005;
    const on = (y, th, off = 0) => {
        const k = `${y.toFixed(3)},${th.toFixed(3)}`; let h = memo.get(k);
        if (!h) { for (const e of [0, 0.013, -0.017, 0.04, -0.05]) { h = cast(TORSO, V3(0, y + e * 0.2, CZ), V3(Math.sin(th + e), 0, Math.cos(th + e))); if (h) break; } h ??= { r: 0.1, w: [[spine, 1]] }; memo.set(k, h); }
        return { p: V3(Math.sin(th) * (h.r + off), y, CZ + Math.cos(th) * (h.r + off)), w: h.w, r: h.r };
    };
    const soft = (y, th, off = 0) => { let r = 0; const q = on(y, th); for (const [dy, dt] of [[0, 0], [0.03, 0], [-0.03, 0], [0, 0.16], [0, -0.16]]) r += on(y + dy, th + dt).r / 5; r = Math.max(r, q.r + 0.001); return { p: V3(Math.sin(th) * (r + off), y, CZ + Math.cos(th) * (r + off)), w: q.w }; };
    const axial = p => V3(p.x, 0, p.z - CZ).normalize();
    const path = (A, m) => { const cv = new THREE.CatmullRomCurve3(A.map(a => V3(...a))); return Array.from({ length: m + 1 }, (_, i) => cv.getPoint(i / m).toArray()); };
    /** A band along points { p, w }, wd wide, standing lift off them, its middle raised by `round`. */
    const trace = (name, Q, outAt, wd, colour, { lift = 0.0012, round = 0, taper = 0.35, edge = null } = {}) => {
        const E = edge ? [-1, -0.66, 0.66, 1] : round ? [-1, 0, 1] : [-1, 1], c0 = col(colour), c1 = edge && col(edge);
        grid(name, E.map(k => Q.map((o, i) => { const t = (Q[i + 1] ?? o).p.clone().sub((Q[i - 1] ?? o).p).normalize(), out = outAt(o.p), sd = t.cross(out).normalize(), e = i === 0 || i === Q.length - 1 ? taper : 1; return { p: o.p.clone().addScaledVector(sd, k * wd * e / 2).addScaledVector(out, lift + (Math.abs(k) === 1 ? 0 : round)), w: o.w }; })), edge ? i => (i === 0 || i === 3 ? c1 : c0) : colour);
    };
    /** Rings round a limb at root heights: its faces, a height, off its skin, its joints; m corners. */
    const limb = (F0, y, off, w, { top = 0.12, m = 14, c0 = null } = {}) => {
        let sx = 0, sz = 0, sq = 0; for (const near of [0.05, 0.09, 0.14]) if (!sq) for (const v of F0) for (let k = 0; k < 3; k++) if (Math.abs(bp.getY(v + k) - y) < near) { sx += bp.getX(v + k); sz += bp.getZ(v + k); sq++; }
        const c = sq ? V3(sx / sq, y, sz / sq) : (c0 ?? at(w[0][0]).setY(y)), far = (dx, dz) => cast(F0, c, V3(dx, 0, dz))?.r;
        for (let k = 0; k < 3; k++) { const a = far(1, 0), b = far(-1, 0); if (a && b) c.x += (a - b) / 2; const d = far(0, 1), e = far(0, -1); if (d && e) c.z += (d - e) / 2; }
        const r0 = Array.from({ length: m }, (_, j) => cast(F0, c, V3(Math.sin(j / m * TAU), 0, Math.cos(j / m * TAU)))?.r ?? 0.05), md = [...r0].sort((a, b) => a - b)[m >> 1], r = r0.map(v => Math.min(top, clamp(v, md * 0.78, md * 1.16)));
        const R = r.map((v, j) => { const e = (r[(j + 1) % m] + r[(j + m - 1) % m]) / 4 + v / 2, a = j / m * TAU, q = Math.max(v, e) + off; return { p: V3(c.x + Math.sin(a) * q, y, c.z + Math.cos(a) * q), w }; }); R.c = c; return R;
    };
    /** A limb's surface from its measured rings: (y, angle, off) → { p, w }; angle 0 ahead, a quarter turn to +x. */
    const limbSurf = (F0, YS, w, o = {}) => {
        const RR = YS.map(y => limb(F0, y, 0, w, o));
        return (y, a, off = 0, w2 = w) => { let i = 1; while (i < YS.length - 1 && YS[i] > y) i++; const t = clamp((YS[i - 1] - y) / (YS[i - 1] - YS[i])), m = RR[0].length, j = ((a / TAU % 1) + 1) % 1 * m, j0 = Math.floor(j) % m, j1 = (j0 + 1) % m, f = j - Math.floor(j), g = q => RR[q][j0].p.clone().lerp(RR[q][j1].p, f), p = g(i - 1).lerp(g(i), t), c = RR[i - 1].c.clone().lerp(RR[i].c, t); c.y = p.y = y; return { p: p.add(p.clone().sub(c).setY(0).normalize().multiplyScalar(off)), w: w2 }; };
    };
    const limbOut = (S, y, a) => S(y, a, 0.01).p.sub(S(y, a, 0).p).normalize();
    /** All of it one mesh on these joints, lit round with the base. */
    const finish = (bones, section, extra = {}) => {
        const sk = createSkin(root, bones); sk.section(section); sk.faces(list); const own = sk.build(), ca = own.geometry.attributes.color;
        cols.forEach((c, i) => ca.setXYZ(i, c.r, c.g, c.b)); own.userData.eldrin = true; Object.assign(own.userData, extra);
        for (const m of [mesh, own]) { softNormals(m.geometry); for (const q of [].concat(m.material)) { q.flatShading = false; q.needsUpdate = true; } }
        return own;
    };
    return { at, grid, box, trace, path, on, soft, axial, limb, limbSurf, limbOut, cast, facesOf, tagOf, bp, bi, bw, B, CZ, finish };
}
