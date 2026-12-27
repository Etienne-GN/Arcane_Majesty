// The other trees in the round hand of the leafy ones (2026-12-27, the user: "some places still have old trees not round"):
// palms with feathered fronds, banana plants, tropical shrubs, ribbed cacti and bare dead trees — and the pines and shrubs on
// the Citadel's cliffs. Same heights and footprints as the plain ones (models/flora.js), so nothing moves.
// Faces are listed one by one with their own normals; the shade is painted in.
import * as THREE from 'three';
import { mulberry32 } from '../engine/lib.js';

const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t;
const list = () => ({ P: [], N: [], C: [] });
const geo = L => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(L.C, 3)); return g; };
const corner = (L, p, n, c) => { L.P.push(p[0], p[1], p[2]); L.N.push(n[0], n[1], n[2]); L.C.push(c[0], c[1], c[2]); };
const grey = l => [l, l, l];

// A stem along points: rings facing along it. rib: every other corner drawn in (a cactus). shade(t, corner) → colour. dome: a round end
function stem(L, pts, radii, sides, shade, { rib = 0, dome = false, turn = 0 } = {}) {
    if (dome) {   /* (the end closes as a ball) */
        const e = pts.at(-1), b = pts.at(-2), d = new THREE.Vector3(e[0] - b[0], e[1] - b[1], e[2] - b[2]).normalize(), r = radii.at(-1);
        pts = [...pts]; radii = [...radii];
        for (const [h, k] of [[0.55, 0.8], [0.9, 0.42], [1.02, 0.02]]) { pts.push([e[0] + d.x * r * h, e[1] + d.y * r * h, e[2] + d.z * r * h]); radii.push(r * k); }
    }
    const T = new THREE.Vector3(), U = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), rings = pts.map((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
        U.addScaledVector(T, -U.dot(T)); if (U.lengthSq() < 1e-4) U.set(0, 0, 1).addScaledVector(T, -T.z); U.normalize(); V.crossVectors(T, U);
        const slope = i + 1 < pts.length ? (radii[i] - radii[i + 1]) / Math.max(0.01, Math.hypot(pts[i + 1][0] - p[0], pts[i + 1][1] - p[1], pts[i + 1][2] - p[2])) : (radii[i - 1] - radii[i]) / 0.1, up = Math.min(2, Math.max(-0.5, slope));
        return Array.from({ length: sides }, (_, j) => {
            const w = turn + j / sides * TAU, c = Math.cos(w), s = Math.sin(w), r = radii[i] * (rib && j % 2 ? 1 - rib : 1);
            const o = [c * U.x + s * V.x, c * U.y + s * V.y, c * U.z + s * V.z], n = [o[0] + T.x * up, o[1] + T.y * up, o[2] + T.z * up], l = Math.hypot(...n);
            return { p: [p[0] + o[0] * r, p[1] + o[1] * r, p[2] + o[2] * r], n: n.map(q => q / l), c: shade(i / (pts.length - 1), j) };
        });
    });
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides, a = rings[i][j], b = rings[i][k], c = rings[i + 1][k], d = rings[i + 1][j];
        for (const q of radii[i + 1] < 0.012 ? [a, b, c] : [a, b, c, a, c, d]) corner(L, q.p, q.n, q.c);
    }
}

// A leaf arching out from `at`: rising by `up`, bending down to `down` along its length, folded a little along its rib, seen from
// both sides. saw: its edge cut in and out (a palm's leaflets).
function leaf(L, { at, turn, len, wide, up, down, seg, fold = 0.25, saw = 0, tone = 1, root = 0.25, under = true }) {
    const ux = Math.cos(turn), uz = Math.sin(turn), sx = -uz, sz = ux, step = len / seg, R = [];
    let d = 0, y = 0;
    for (let i = 0; i <= seg; i++) {
        const t = i / seg, a = mix(up, down, t), w = wide * (i === seg ? 0.04 : mix(root, 1, Math.min(1, t * 3)) * (1 - 0.75 * t * t)) * (saw && i % 2 && i < seg ? 1 - saw : 1);
        const drop = w * fold * (1 + t);
        R.push({ m: [at[0] + ux * d, at[1] + y, at[2] + uz * d], l: [at[0] + ux * d + sx * w, at[1] + y - drop, at[2] + uz * d + sz * w], r: [at[0] + ux * d - sx * w, at[1] + y - drop, at[2] + uz * d - sz * w],
            n: [-Math.sin(a) * ux, Math.cos(a), -Math.sin(a) * uz], k: tone * (0.72 + 0.34 * t) });
        d += Math.cos(a) * step; y += Math.sin(a) * step;
    }
    const lit = (n, s) => { const q = [n[0] + sx * s, n[1] + 0.25, n[2] + sz * s], l = Math.hypot(...q); return q.map(v => v / l); };
    for (let i = 0; i < seg; i++) for (const [e, s] of [['l', 0.4], ['r', -0.4]]) {
        const A = R[i], B = R[i + 1], top = [[A.m, lit(A.n, 0), A.k * 1.06], [B.m, lit(B.n, 0), B.k * 1.06], [B[e], lit(B.n, s), B.k * 0.92], [A.m, lit(A.n, 0), A.k * 1.06], [B[e], lit(B.n, s), B.k * 0.92], [A[e], lit(A.n, s), A.k * 0.92]];
        const faces = i === seg - 1 ? top.slice(0, 3) : top, put = (tri, dim) => { for (const [p, n, k] of tri) corner(L, p, n, [k * dim, k * dim, k * dim * 0.92]); };
        for (let f = 0; f < faces.length; f += 3) {
            const [a, b, c] = faces.slice(f, f + 3), up3 = (b[0][2] - a[0][2]) * (c[0][0] - a[0][0]) - (b[0][0] - a[0][0]) * (c[0][2] - a[0][2]) > 0;   /* (which way round it is seen from above) */
            put(up3 ? [a, b, c] : [a, c, b], 1); if (under) put(up3 ? [a, c, b] : [a, b, c], 0.62);
        }
    }
}

// the plain palm's own curve, so the new one stands where it stood
function palmLine() { const pts = [[0, -0.1, 0]]; let x = 0, y = 0, tilt = 0.06; for (let i = 0; i < 6; i++) { x += Math.sin(tilt) * 1.25; y += Math.cos(tilt) * 1.25; tilt += 0.05; pts.push([x, y, 0]); } return pts; }
function palm(detail) {
    const rng = mulberry32(71), line = palmLine(), top = line.at(-1), T = list(), C = list();
    const rings = detail ? line.flatMap((p, i) => i + 1 < line.length ? [p, line[i + 1].map((v, k) => mix(p[k], v, 0.5))] : [p]) : [line[0], line[3], line[6]];
    stem(T, rings, rings.map((_, i) => { const t = i / (rings.length - 1); return mix(0.2, 0.105, t) + 0.12 * Math.max(0, 1 - t * 7) + (detail && i % 2 ? 0.014 : 0); }), detail === 2 ? 7 : detail ? 5 : 3, (t, j) => grey((0.72 + 0.3 * t) * (Math.round(t * 12) % 2 ? 0.86 : 1.06)));
    const n = [6, 8, 11][detail], seg = [2, 4, 6][detail];
    for (let k = 0; k < n; k++) { const high = k % 3 === 0, a = k * 2.399 + rng() * 0.3; leaf(C, { at: [top[0], top[1] - 0.04, 0], turn: a, len: (high ? 2.7 : 3.2) * (0.92 + rng() * 0.16), wide: detail ? 0.44 : 0.62, up: high ? 1.0 : 0.5 - rng() * 0.2, down: high ? -0.6 : -1.15 - rng() * 0.2, seg, fold: 0.45, saw: detail === 2 ? 0.42 : 0, tone: high ? 1.06 : 0.9 }); }
    if (detail) for (let k = 0; k < 3; k++) { const a = k * 2.1, p = [top[0] + Math.cos(a) * 0.2, top[1] - 0.26, Math.sin(a) * 0.2]; stem(C, [[p[0], p[1] - 0.15, p[2]], [p[0], p[1] - 0.07, p[2]], [p[0], p[1] + 0.07, p[2]], [p[0], p[1] + 0.16, p[2]]], [0.01, 0.13, 0.13, 0.01], 5, () => [1.1, 0.62, 0.55]); }
    return { trunk: geo(T), crown: geo(C) };
}
function farPalm() { const p = palm(0), t = p.trunk, c = p.crown, L = list(); for (const [g, k] of [[t, [2.3, 0.95, 0.9]], [c, null]]) for (let i = 0; i < g.attributes.position.count; i++) corner(L, [g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)], [g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i)], k ?? [g.attributes.color.getX(i), g.attributes.color.getY(i), g.attributes.color.getZ(i)]); return geo(L); }
function banana(detail) {
    const rng = mulberry32(72), T = list(), C = list(), s = detail ? 8 : 5;
    stem(T, [[0, -0.1, 0], [0, 0.5, 0], [0.02, 1.4, 0], [0.03, 2.4, 0]], [0.27, 0.21, 0.18, 0.12], s, t => [0.75 + 0.4 * t, 0.72 + 0.42 * t, 0.7 + 0.3 * t]);
    stem(T, [[0.3, -0.1, 0.3], [0.45, 0.6, 0.3], [0.75, 1.5, 0.3]], [0.15, 0.12, 0.06], s - 2, t => grey(0.75 + 0.35 * t));
    for (let k = 0; k < 8; k++) leaf(C, { at: [0.03, 2.28, 0], turn: k * 2.399 + rng() * 0.3, len: 2.3 + rng() * 0.6, wide: 0.4, up: 1.25 - (k % 3) * 0.28, down: -0.55 - (k % 3) * 0.3, seg: detail ? 5 : 3, fold: 0.22, tone: 0.86 + (k % 3) * 0.09, root: 0.15 });
    for (let k = 0; k < 3; k++) leaf(C, { at: [0.74, 1.46, 0.3], turn: k * 2.2 + 0.6, len: 1.2, wide: 0.24, up: 1.1, down: -0.4, seg: 3, fold: 0.22, tone: 0.95, root: 0.15 });
    if (detail) stem(C, [[0.3, 2.2, 0], [0.42, 2.0, 0], [0.42, 1.75, 0], [0.4, 1.5, 0]], [0.05, 0.15, 0.13, 0.02], 6, t => [1.5, 1.15, 0.5]);
    return { trunk: geo(T), crown: geo(C) };
}
function shrub(detail) {
    const rng = mulberry32(73), T = list(), C = list();
    stem(T, [[0, -0.05, 0], [0, 0.3, 0]], [0.09, 0.05], 5, () => grey(0.8));
    for (let k = 0; k < (detail ? 15 : 10); k++) leaf(C, { at: [0, 0.1, 0], turn: k * 2.399 + rng() * 0.4, len: 1.05 + (k % 3) * 0.24, wide: 0.17, up: 1.35 - (k % 4) * 0.24, down: -0.35 - (k % 4) * 0.2, seg: detail ? 4 : 3, fold: 0.3, tone: 0.82 + (k % 4) * 0.08 });
    return { trunk: geo(T), crown: geo(C) };
}
function cactus(detail) {
    const L = list(), s = [4, 8, 12][detail], o = { rib: detail ? 0.17 : 0, dome: true }, o2 = { ...o }, sh = (t, j) => { const l = (detail && j % 2 ? 0.68 : 1.04) * (0.8 + 0.28 * t); return [l, l, l * 0.94]; };
    stem(L, detail ? [[0, -0.1, 0], [0, 0.5, 0], [0, 1.7, 0], [0.02, 2.9, 0], [0.03, 3.6, 0]] : [[0, -0.1, 0], [0.03, 3.6, 0]], detail ? [0.3, 0.36, 0.38, 0.35, 0.29] : [0.36, 0.3], s, sh, o);
    if (!detail) o2.dome = false;
    const s2 = detail === 2 ? 8 : s, bent = p => detail ? p : [p[0], p[2], p.at(-1)];
    stem(L, bent([[0.2, 1.55, 0], [0.62, 1.58, 0], [0.86, 1.72, 0.02], [0.94, 2.05, 0.03], [0.95, 2.8, 0.03]]), bent([0.13, 0.17, 0.185, 0.19, 0.155]), s2, sh, o2);
    stem(L, bent([[-0.2, 2.15, 0], [-0.56, 2.18, 0], [-0.76, 2.3, -0.02], [-0.83, 2.6, -0.03], [-0.84, 3.02, -0.03]]), bent([0.11, 0.15, 0.16, 0.165, 0.14]), s2, sh, o2);
    if (detail === 2) stem(L, [[0, 1.0, 0.2], [0, 1.05, 0.5], [0.02, 1.2, 0.62], [0.02, 1.55, 0.64]], [0.1, 0.12, 0.125, 0.1], 8, sh, o);
    return { trunk: geo(L), crown: new THREE.BufferGeometry() };
}
function dead(detail) {
    const rng = mulberry32(74), L = list(), s = [3, 5, 7][detail], bark = (t, j) => { const l = (0.74 + 0.36 * t) * (j % 2 ? 0.9 : 1.05); return [l * 1.02, l, l * 0.97]; };
    const line = detail ? [[0, -0.15, 0], [0, 0.35, 0], [0.07, 1.2, 0.03], [-0.02, 2.2, 0.08], [0.1, 3.2, 0.02], [0.02, 4.0, -0.06], [0.16, 4.7, -0.02]] : [[0, -0.15, 0], [0, 2.2, 0.05], [0.12, 4.7, 0]];
    stem(L, line, detail ? [0.42, 0.29, 0.24, 0.2, 0.14, 0.08, 0.015] : [0.34, 0.2, 0.015], s, bark);
    const limbs = [[1.9, 0.4, 1.5], [2.5, 2.6, 1.7], [3.0, 4.7, 1.35], [3.4, 1.4, 1.1], [3.8, 3.5, 0.9]].slice(0, [2, 4, 5][detail]);
    for (const [y, a, len] of limbs) {
        const r = 0.035 + len * 0.045, at = (d, up, side = 0) => [Math.cos(a) * d * len - Math.sin(a) * side, y + up * len, Math.sin(a) * d * len + Math.cos(a) * side], k = (rng() - 0.5) * 0.3;
        stem(L, detail ? [at(0, -0.04), at(0.34, 0.16, k * 0.6), at(0.62, 0.46, k), at(0.98, 0.7, k * 0.4)] : [at(0, 0), at(0.95, 0.7)], detail ? [r * 1.2, r * 0.85, r * 0.55, 0.01] : [r * 1.1, 0.01], detail === 2 ? 5 : 3, bark);
        if (detail === 2) { stem(L, [at(0.4, 0.2, k * 0.7), at(0.62, 0.22, k + 0.28), at(0.8, 0.4, k + 0.42)], [r * 0.5, r * 0.34, 0.008], 3, bark); stem(L, [at(0.6, 0.44, k), at(0.66, 0.72, k - 0.18), at(0.8, 0.98, k - 0.22)], [r * 0.45, r * 0.28, 0.008], 3, bark); }
    }
    if (detail === 2) for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.4; stem(L, [[Math.cos(a) * 0.12, 0.3, Math.sin(a) * 0.12], [Math.cos(a) * 0.38, 0.06, Math.sin(a) * 0.38], [Math.cos(a) * 0.66, -0.12, Math.sin(a) * 0.66]], [0.13, 0.09, 0.02], 4, bark); }
    return { trunk: geo(L), crown: new THREE.BufferGeometry() };
}

export const WILD = ['palm', 'banana', 'cactus', 'bush', 'dead'];
// how the wind takes them: [from this height, fully by this one, metres]
export const WILD_WIND = { palm: [6.4, 9.0, 0.22], banana: [2.2, 3.6, 0.16], bush: [0.2, 1.4, 0.1] };
// { palm | banana | cactus | bush | dead: { own, mid, far } }, each { trunk: [plain, fine], crown: [plain, fine] }. detail: Low's plainer set at 0
export function wildTreeShapes({ K, CHEAP, detail, white }) {
    const F = { palm, banana, cactus, bush: shrub, dead }, blank = g => !g.attributes.position;
    const out = {};
    for (const k of WILD) {
        const a = F[k](detail === 0 ? 1 : 2), b = F[k](k === 'palm' || k === 'cactus' || k === 'dead' ? 1 : 0), set = f => ({ trunk: [white(K[k].trunk), f.trunk], crown: blank(K[k].crown) ? null : [white(K[k].crown), f.crown] });
        out[k] = { own: set(a), mid: set(b) };
    }
    const back = (g, s) => g.scale(1 / s, 1 / s, 1 / s);   /* (far dead trees and cacti are set down at 0.7: the plain cone's size) */
    out.palm.far = { crown: [white(CHEAP.palm), farPalm()] };
    out.dead.far = { crown: [white(CHEAP.pine), back(dead(0).trunk, 0.7)] };
    out.cactus.far = { crown: [white(CHEAP.pine), back(cactus(0).trunk, 0.7)] };
    return out;
}
