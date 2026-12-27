// Eldrin's Tower after its painting (docs/3d/places/eldrin_tower_reference.jpg, 2026-12-26): a slender shaft of rough stones
// on a flared foot, an open timber gallery under a steep mossy roof, a gabled porch, a stone cottage with an upper wing on
// its left, a lean-to on its right, ivy climbing it. Frame: +z out of the door, +x right as you face it, y 0 = its terrace.
// Three meshes: solid (flat colours), leaves (soft), glow (lit panes). Its own random numbers: the glade's scatter does not move.
import * as THREE from 'three';
import { mulberry32, fbm, smoothstep } from '../engine/lib.js';

export const SHAFT_H = 24, FOOT = 4.4;
export const shaftR = y => 3.45 - 0.45 * Math.max(0, Math.min(1, y / SHAFT_H)) + 0.8 * (1 - smoothstep(0, 4.6, y));

const C = h => new THREE.Color(h), mix = (a, b, k) => a.clone().lerp(b, k);
const STONE = ['#9d9686', '#8a8476', '#aaa292', '#7d776b', '#948c7c', '#a39a86'].map(C), MORTAR = C('#4f4b42'), TRIM = C('#7a7467');
const WOOD = C('#6b4a2e'), DARK = C('#46301e'), PLASTER = C('#b09c78'), MOSS = C('#5d6b32'), MOSS2 = C('#738038'), IRON = C('#2c2c2f');
const SLATE = ['#565a4e', '#4b5046', '#62645a', '#50483c'].map(C), DOOR = C('#6a4122');

export function maker() {
    const P = [], K = [], N = [];
    const ab = new THREE.Vector3(), ac = new THREE.Vector3(), n = new THREE.Vector3();
    // a triangle turned to face `out` (a direction)
    const tri = (a, b, c, col, out) => {
        ab.subVectors(b, a); ac.subVectors(c, a); n.crossVectors(ab, ac); const l = n.length(); if (l < 1e-9) return; n.divideScalar(l);
        const flip = n.dot(out) < 0; if (flip) n.negate();
        for (const p of flip ? [a, c, b] : [a, b, c]) { P.push(p.x, p.y, p.z); K.push(col.r, col.g, col.b); N.push(n.x, n.y, n.z); }
    };
    const quad = (a, b, c, d, col, out) => { tri(a, b, c, col, out); tri(a, c, d, col, out); };
    // a hexahedron from its 8 corners (0-3 one end, 4-7 the other, same order), every face away from its middle
    const hexa = (V, col, open = false) => {
        const m = V.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / 8), o = new THREE.Vector3();
        for (const [k, f] of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]].entries()) {
            if (open && k === 0) continue;   /* (its back, against a wall) */
            o.set(0, 0, 0); for (const i of f) o.add(V[i]); o.multiplyScalar(0.25).sub(m); quad(V[f[0]], V[f[1]], V[f[2]], V[f[3]], col, o);
        }
    };
    const geometry = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g; };
    return { P, K, N, tri, quad, hexa, geometry };
}

export function towerShape({ low = false } = {}) {
    const rng = mulberry32(90517), r1 = () => rng() - 0.5, S = maker(), G = maker(), L = maker();
    const v = (x, y, z) => new THREE.Vector3(x, y, z), at = (a, r, y) => v(Math.sin(a) * r, y, Math.cos(a) * r);
    const mossy = (col, p, k = 1) => mix(col, rng() < 0.5 ? MOSS : MOSS2, Math.min(0.85, k * smoothstep(0.45, 0.75, fbm(p.x * 0.5 + 9, p.y * 0.32 + p.z * 0.5, 3))));
    // a box: w × h × d about (x, y, z), turned ry, in the frame F (x right, y up, z out)
    const boxIn = M => (w, h, d, col, x, y, z, { ry = 0, rx = 0, rz = 0, taper = 0, to = S } = {}) => {
        const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z).premultiply(M), t = 1 - taper;
        const c = (sx, sy, sz) => v(sx * w / 2 * (sy > 0 ? t : 1), sy * h / 2, sz * d / 2 * (sy > 0 ? t : 1)).applyMatrix4(m);
        to.hexa([c(-1, -1, -1), c(1, -1, -1), c(1, 1, -1), c(-1, 1, -1), c(-1, -1, 1), c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1)], col);
    };
    const turned = a => new THREE.Matrix4().makeRotationY(a), HERE = new THREE.Matrix4(), box = boxIn(HERE);

    // ---- stones laid in courses over a surface: f(s, t) → point, n(s) → outward; s in metres along, t in metres up
    const wall = (len, h, f, n, { course = 0.62, size = 1.15, skip = () => false, moss = 1, proud = 0.1 } = {}) => {
        const rows = Math.max(1, Math.round(h / (low ? course * 1.45 : course))), ch = h / rows, sz = low ? size * 1.4 : size;
        for (let j = 0; j < rows; j++) {
            const nB = Math.max(1, Math.round(len / sz)), w = len / nB, off = (j % 2) * 0.5 * w + r1() * 0.2 * w;
            for (let i = 0; i < nB; i++) {
                const cut = k => (k === 0 || k === nB) ? 0 : 1, wob = k => Math.sin(k * 12.9 + j * 78.2) * 0.16 * w;
                const s0 = i * w + off + wob(i), s1 = (i + 1) * w + off + wob(i + 1), g = 0.035, sm = (s0 + s1) / 2, tm = (j + 0.5) * ch; void cut;
                if (skip(sm, tm)) continue;
                const o = proud * (0.45 + rng() * 0.75), b = 0.055, out = n(sm), a0 = s0 + g, a1 = s1 - g, t0 = j * ch + g * 0.8, t1 = (j + 1) * ch - g * 0.8;
                const p = (s, t, q) => f(s, t).addScaledVector(n(s), q);
                const col = mossy(STONE[Math.floor(rng() * STONE.length)].clone().multiplyScalar(0.9 + rng() * 0.18), f(sm, tm), moss);
                const B = [p(a0, t0, -0.02), p(a1, t0, -0.02), p(a1, t1, -0.02), p(a0, t1, -0.02)], T = [p(a0 + b, t0 + b, o), p(a1 - b, t0 + b, o), p(a1 - b, t1 - b, o), p(a0 + b, t1 - b, o)];
                S.quad(T[0], T[1], T[2], T[3], col, out);
                const side = mix(col, MORTAR, 0.25);
                for (let k = 0; k < 4; k++) { const l = (k + 1) % 4, mid = T[k].clone().add(T[l]).sub(T[0]).sub(T[2]).add(out); S.quad(B[k], B[l], T[l], T[k], side, mid); }
            }
        }
    };
    // a window: lit pane, its bars, stone round it, a sill; in the frame M at (x, y, z), facing +z
    const window_ = (M, x, y, z, w, h, { arch = false, lit = true } = {}) => {
        const b = boxIn(M);
        b(w, h, 0.08, C(lit ? '#ffc070' : '#33404a'), x, y, z, { to: lit ? G : S });
        if (arch) for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i + 0.5) * Math.PI / 5; b(0.3, 0.42, 0.24, STONE[i % 6], x + Math.sin(a) * w * 0.6, y + h / 2 - w * 0.12 + Math.cos(a) * w * 0.42, z + 0.05, { rz: -a }); }
        else b(w + 0.42, 0.24, 0.24, TRIM, x, y + h / 2 + 0.1, z + 0.05);
        for (const s of [-1, 1]) b(0.18, h, 0.22, TRIM, x + s * (w / 2 + 0.08), y, z + 0.04);
        b(w + 0.5, 0.15, 0.36, TRIM, x, y - h / 2 - 0.07, z + 0.1);
        b(0.06, h, 0.1, DARK, x, y, z + 0.03); b(w, 0.06, 0.1, DARK, x, y + h * 0.1, z + 0.03);
    };
    // shingles: overlapping rows between two edges (low a→b, high c→d), each row's foot uneven and standing proud
    const shingles = (a, b, c, d, out, { rows = 6, cols = 7, moss = 1, sag = 0 } = {}) => {
        const R = low ? Math.max(2, Math.ceil(rows * 0.6)) : rows, Q = low ? Math.max(3, Math.ceil(cols * 0.6)) : cols;
        const P = (s, t) => { const p = a.clone().lerp(b, s).lerp(c.clone().lerp(d, s), t); p.y -= sag * Math.sin(Math.PI * s) * (0.4 + 0.6 * t); return p; };
        for (let j = 0; j < R; j++) for (let i = 0; i < Q; i++) {
            const t0 = j / R - (j ? 0.03 : 0) - rng() * 0.12 / R, t1 = (j + 1.12) / R, s0 = i / Q, s1 = (i + 1) / Q, lift = 0.1 + rng() * 0.05;
            const p0 = P(s0, t0).addScaledVector(out, lift), p1 = P(s1, t0 + r1() * 0.1 / R).addScaledVector(out, lift), q0 = P(s0, Math.min(1, t1)).addScaledVector(out, 0.02), q1 = P(s1, Math.min(1, t1)).addScaledVector(out, 0.02);
            const col = mossy(SLATE[Math.floor(rng() * 4)], p0, moss);
            S.quad(p0, p1, q1, q0, col, out);
            const u0 = p0.clone().addScaledVector(out, -0.12), u1 = p1.clone().addScaledVector(out, -0.12); S.quad(p0, p1, u1, u0, mix(col, MORTAR, 0.5), a.clone().sub(c));
        }
        S.quad(P(0, 0), P(1, 0), P(1, 1), P(0, 1), DARK, out.clone().negate());   /* (its underside) */
    };
    // a gabled roof over a box: ridge along z (or x), w × d, from y up by rise, its eaves out by e
    const gable = (M, x, y, z, w, d, rise, { e = 0.35, along = 'z', rows, cols, moss = 1, sag = 0.12 } = {}) => {
        const m = new THREE.Matrix4().makeRotationY(along === 'x' ? Math.PI / 2 : 0).setPosition(x, y, z).premultiply(M), W = (along === 'x' ? d : w) / 2 + e, D = (along === 'x' ? w : d) / 2 + e, dy = -rise * e / (W - e);
        const p = (a, b, c) => v(a, b, c).applyMatrix4(m), dir = (a, b) => v(a, b, 0).transformDirection(m);
        for (const s of [-1, 1]) shingles(p(s * W, dy, -D), p(s * W, dy, D), p(0, rise, -D), p(0, rise, D), dir(s * rise, W), { rows, cols, moss, sag });
        for (const s of [-1, 1]) { const zz = s * (D - e), o = v(0, 0, s).transformDirection(m); S.tri(p(-(W - e), 0, zz), p(W - e, 0, zz), p(0, rise, zz), PLASTER, o); }
    };

    // ================= the shaft =================
    const TAU = Math.PI * 2, SEG = low ? 16 : 26;
    {   /* the mortar behind the stones */
        const ys = [-0.6, 0, 1, 2, 3.2, 4.6, 9, 14, 19, SHAFT_H];
        for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < SEG; i++) { const a = i / SEG * TAU, b = (i + 1) / SEG * TAU; S.quad(at(a, shaftR(ys[j]), ys[j]), at(b, shaftR(ys[j]), ys[j]), at(b, shaftR(ys[j + 1]), ys[j + 1]), at(a, shaftR(ys[j + 1]), ys[j + 1]), MORTAR, at((a + b) / 2, 1, 0)); }
    }
    const RW = 3.25, LEN = RW * TAU;
    const doorway = (s, t) => { let a = s / RW % TAU; if (a > Math.PI) a -= TAU; return Math.abs(a) < 0.3 && t < 4; };
    wall(LEN, SHAFT_H - 0.2, (s, t) => at(s / RW, shaftR(t), t), s => at(s / RW, 1, 0), { course: 0.66, size: 1.25, skip: doorway, moss: 0.75 });
    // its windows, climbing the front as in the painting; a few round the back
    for (const [a, y, lit] of [[0.02, 9.6, true], [0.62, 7.6, false], [-0.02, 14.2, true], [0.12, 19.2, false], [-1.7, 11.5, true], [2.3, 8.5, true], [1.75, 16.0, false], [-2.6, 17.2, true]])
        window_(turned(a), 0, y, shaftR(y) + 0.06, 0.62, 1.15, { lit });

    // ================= the gallery =================
    const GY = SHAFT_H, RT = shaftR(GY), DR = RT + 1.55, POSTS = 12;
    const ring = (r0, r1_, y0, y1, col, n = low ? 18 : 30) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = at((a + b) / 2, 1, 0), up = v(0, 1, 0), dn = v(0, -1, 0);
        S.quad(at(a, r1_, y0), at(b, r1_, y0), at(b, r1_, y1), at(a, r1_, y1), col, m); S.quad(at(a, r0, y1), at(b, r0, y1), at(b, r1_, y1), at(a, r1_, y1), col, up); S.quad(at(a, r0, y0), at(b, r0, y0), at(b, r1_, y0), at(a, r1_, y0), col, dn); } };
    ring(RT - 0.2, RT + 0.28, GY - 1.35, GY - 1.0, TRIM); ring(RT - 0.2, DR, GY - 0.05, GY + 0.16, WOOD); ring(DR - 0.12, DR + 0.08, GY - 0.22, GY + 0.2, DARK);
    for (let i = 0; i < 16; i++) {   /* braces, bent in two */
        const b = boxIn(turned(i / 16 * TAU));
        b(0.2, 0.2, 1.0, DARK, 0, GY - 0.92, RT + 0.42, { rx: -0.95 }); b(0.2, 0.2, 1.1, DARK, 0, GY - 0.36, RT + 1.02, { rx: -0.42 });
    }
    const EY = GY + 3.0;   /* the eaves' height */
    for (let i = 0; i < POSTS; i++) {
        const a = (i + 0.5) / POSTS * TAU, b = boxIn(turned(a)), half = Math.PI / POSTS;
        b(0.2, EY - GY + 0.3, 0.2, DARK, 0, (GY + EY) / 2 + 0.1, DR - 0.12);
        for (const s of [-1, 1]) b(0.12, 0.85, 0.12, DARK, s * 0.32, EY - 0.42, DR - 0.14, { rz: -s * 0.75 });   /* knees under the eaves */
        const n = boxIn(turned(a + half)), w = 2 * (DR - 0.12) * Math.sin(half);
        n(w, 0.12, 0.16, WOOD, 0, GY + 1.12, (DR - 0.12) * Math.cos(half)); n(w, 0.1, 0.1, DARK, 0, GY + 0.4, (DR - 0.12) * Math.cos(half));
        for (let k = 1; k < (low ? 3 : 5); k++) n(0.07, 0.75, 0.07, WOOD, (k / (low ? 3 : 5) - 0.5) * w, GY + 0.75, (DR - 0.12) * Math.cos(half));
        if (i % 2 === 0 || i > 9) n(w * 0.8, 0.26, 0.3, WOOD, 0, GY + 0.9, (DR + 0.1) * Math.cos(half));   /* flower boxes: their leaves below */
    }
    {   /* the room behind: timber and plaster, lit panes, a door to the gallery */
        const n = 12, r = RT - 0.25;
        for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, B = boxIn(turned(m)), rr = r * Math.cos(Math.PI / n);
            S.quad(at(a, r, GY), at(b, r, GY), at(b, r, EY + 0.6), at(a, r, EY + 0.6), PLASTER.clone().multiplyScalar(0.92 + rng() * 0.12), at(m, 1, 0));
            boxIn(turned(a))(0.2, EY - GY + 0.5, 0.18, DARK, 0, (GY + EY) / 2 + 0.2, r);
            if (i === 0) { B(0.85, 2.0, 0.12, DOOR, 0, GY + 1.15, rr + 0.03); } else if (i % 2 === 0 || i === 11) { B(0.72, 1.05, 0.08, C('#ffc070'), 0, GY + 1.65, rr + 0.03, { to: G }); B(0.06, 1.05, 0.12, DARK, 0, GY + 1.65, rr + 0.04); B(0.9, 0.1, 0.16, DARK, 0, GY + 1.08, rr + 0.06); }
        }
    }

    // ================= the roof: steep, its foot kicked out, mossy =================
    const RH = 9.6, ER = DR + 0.55, roofR = t => ER * (1 - t) * (0.80 + 0.2 * Math.pow(1 - t, 3)) + 0.05, roofAt = (a, t, q = 0) => { const p = at(a, roofR(t) + q, EY - 0.25 + RH * t); p.x += 0.22 * t * t; return p; };
    {
        const rows = low ? 8 : 14, n0 = low ? 16 : 28;
        for (let j = 0; j < rows; j++) {
            const t0 = j / rows, t1 = Math.min(1, (j + 1.15) / rows), n = Math.max(7, Math.round(n0 * (1 - t0 * 0.7)));
            for (let i = 0; i < n; i++) {
                const a = (i + (j % 2) * 0.5) / n * TAU, b = a + TAU / n, d0 = rng() * 0.25 / rows, p0 = roofAt(a, t0 - d0, 0.12), p1 = roofAt(b, t0 - rng() * 0.12 / rows, 0.12), q0 = roofAt(a, t1), q1 = roofAt(b, t1), out = at((a + b) / 2, 1, 0.5);
                const col = mossy(SLATE[Math.floor(rng() * 4)], p0, 1.25);
                S.quad(p0, p1, q1, q0, col, out); S.quad(p0, p1, roofAt(b, t0, -0.05), roofAt(a, t0, -0.05), mix(col, MORTAR, 0.55), v(0, -1, 0));
            }
        }
        for (let i = 0; i < n0; i++) { const a = i / n0 * TAU, b = (i + 1) / n0 * TAU; S.quad(roofAt(a, 0), roofAt(b, 0), at(b, RT - 0.3, EY + 0.35), at(a, RT - 0.3, EY + 0.35), DARK, v(0, -1, 0)); }   /* under the eaves */
        const tip = roofAt(0, 1); box(0.12, 1.7, 0.12, IRON, tip.x, tip.y + 0.7, tip.z, { taper: 0.7 }); box(0.3, 0.24, 0.3, IRON, tip.x, tip.y + 0.05, tip.z, { ry: 0.7 });
        const D = turned(0.12), t = 0.3, dz = roofR(t) - 0.35, y = EY - 0.25 + RH * t, b = boxIn(D);   /* the dormer */
        b(1.25, 1.5, 1.9, WOOD, 0, y - 0.05, dz - 0.35); window_(D, 0, y + 0.05, dz + 0.62, 0.55, 0.8); gable(D, 0, y + 0.7, dz - 0.35, 1.25, 1.9, 0.95, { e: 0.28, rows: 3, cols: 4, sag: 0, moss: 1.2 });
    }
    // the chimney: up through the eaves on the left, a pot on it
    const chimney = v(-RT - 0.35, EY + 3.55, -0.5);
    box(0.95, 5.6, 0.95, STONE[3], chimney.x, chimney.y - 2.75, chimney.z);
    for (let k = 0; k < 6; k++) for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) box(sx ? 0.1 : 0.55 + rng() * 0.3, 0.5, sx ? 0.55 + rng() * 0.3 : 0.1, STONE[Math.floor(rng() * 6)], chimney.x + sx * 0.49, chimney.y - 0.6 - k * 0.62, chimney.z + sz * 0.49);
    box(1.25, 0.24, 1.25, TRIM, chimney.x, chimney.y, chimney.z); box(0.55, 0.6, 0.55, C('#7a5a48'), chimney.x, chimney.y + 0.4, chimney.z, { taper: 0.2 });

    // ================= the porch =================
    const PZ = 4.72;
    {
        for (const s of [-1, 1]) for (let k = 0; k < 6; k++) box(0.62 + rng() * 0.12, 0.52, 1.5, STONE[Math.floor(rng() * 6)], s * 1.08, 0.12 + k * 0.54, PZ - 0.72 + r1() * 0.05);
        box(1.7, 1.35, 1.3, STONE[1], 0, 3.72, PZ - 0.78);
        box(1.5, 2.2, 0.16, DOOR, 0, 1.02, PZ - 0.42);
        for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i + 0.5) * Math.PI / 6; S.tri(v(0, 2.1, PZ - 0.33), v(Math.sin(a - Math.PI / 12) * 0.75, 2.1 + Math.cos(a - Math.PI / 12) * 0.75, PZ - 0.33), v(Math.sin(a + Math.PI / 12) * 0.75, 2.1 + Math.cos(a + Math.PI / 12) * 0.75, PZ - 0.33), DOOR, v(0, 0, 1)); }
        for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i + 0.5) * Math.PI / 9; box(0.3, 0.42, 0.5, STONE[i % 6], Math.sin(a) * 0.96, 2.1 + Math.cos(a) * 0.96, PZ - 0.18, { rz: -a }); }
        for (const x of [-0.38, 0, 0.38]) box(0.04, 2.6, 0.05, DARK, x, 1.35, PZ - 0.32);
        for (const y of [0.6, 1.9]) box(1.3, 0.09, 0.06, IRON, 0, y, PZ - 0.31); box(0.12, 0.12, 0.12, IRON, 0.5, 1.15, PZ - 0.28);
        gable(HERE, 0, 3.75, PZ - 0.85, 2.9, 1.9, 1.75, { e: 0.35, rows: 5, cols: 5, moss: 1.4, sag: 0.05 });
        for (const s of [-1, 1]) { box(0.08, 0.08, 0.42, IRON, s * 1.05, 2.75, PZ + 0.2); box(0.24, 0.36, 0.24, C('#ffb860'), s * 1.05, 2.45, PZ + 0.38, { to: G }); box(0.32, 0.08, 0.32, IRON, s * 1.05, 2.68, PZ + 0.38); }
        for (let i = 0; i < 3; i++) box(2.7 - i * 0.1, 0.24, 0.6, TRIM, 0, -0.1 - i * 0.2, PZ + 0.1 + i * 0.42);
    }

    // ================= the cottage on the left, its upper wing, the lean-to on the right =================
    const stoneBox = (x0, x1, z0, z1, h, skip = () => false) => {   /* front, left, back, right: x0 < x1, z0 < z1 */
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; box(x1 - x0, h + 0.6, z1 - z0, MORTAR, cx, h / 2 - 0.3, cz);
        for (const [k, len, o, d, n] of [[0, x1 - x0, [x0, z1], [1, 0], [0, 1]], [1, z1 - z0, [x0, z0], [0, 1], [-1, 0]], [2, x1 - x0, [x0, z0], [1, 0], [0, -1]], [3, z1 - z0, [x1, z0], [0, 1], [1, 0]]])
            wall(len, h, (s, t) => { const q = Math.max(0, Math.min(len, s)); return v(o[0] + d[0] * q, t, o[1] + d[1] * q); }, () => v(n[0], 0, n[1]), { course: 0.5, size: 0.95, proud: 0.08, skip: (s, t) => skip(k, s, t) });
    };
    const X0 = -8.2, X1 = -3.0, Z0 = -3.35, Z1 = 2.15;
    stoneBox(X0, X1, Z0, Z1, 3.0, k => k === 3);
    window_(HERE, -5.4, 1.5, Z1 + 0.1, 1.15, 1.35, { arch: true });
    window_(turned(-Math.PI / 2), 0.4, 1.6, -X0 + 0.1, 0.9, 1.0);
    {   /* a steep hipped lean-to roof running up against the shaft and the wing */
        const e = 0.45, a = v(X0 - e, 2.75, Z1 + e), b = v(X1 + 0.9, 2.75, Z1 + e), c = v(X0 - e, 2.75, Z0 - e), d = v(X1 + 0.9, 2.75, Z0 - e), r0 = v(-6.3, 5.3, 0.1), r2 = v(-3.0, 5.3, 0.1), r3 = v(-6.3, 5.3, -1.6), r4 = v(-3.0, 5.3, -1.6);
        shingles(a, b, r0, r2, v(0, 0.66, 0.75).normalize(), { rows: 6, cols: 9, sag: 0.1 }); shingles(c, a, r3, r0, v(-0.8, 0.6, 0).normalize(), { rows: 6, cols: 9, sag: 0.1 }); shingles(c, d, r3, r4, v(0, 0.6, -0.8).normalize(), { rows: 5, cols: 8 });
        box(3.4, 0.2, 1.9, DARK, -4.6, 5.2, -0.75);
    }
    {   /* the wing: timber and plaster over the cottage, a small lit window */
        const w = 2.9, d = 2.7, x = -4.75, z = -0.8, y0 = 4.4, y1 = 7.3;
        box(w, y1 - y0, d, PLASTER, x, (y0 + y1) / 2, z);
        for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) if (sx || sz < 0) box(0.18, y1 - y0, 0.18, DARK, x + sx * w / 2, (y0 + y1) / 2, z + sz * d / 2);
        for (const y of [5.35, y1 - 0.1]) for (const sz of [-1, 1]) box(w + 0.2, 0.16, 0.18, DARK, x, y, z + sz * d / 2);
        window_(HERE, x - 0.1, 6.35, z + d / 2 + 0.06, 0.8, 0.95); window_(turned(-Math.PI / 2), z, 6.35, -(x - w / 2) + 0.06, 0.7, 0.9);
        gable(HERE, x, y1, z, w, d, 1.5, { e: 0.4, along: 'x', rows: 4, cols: 6, moss: 1.1, sag: 0.18 });
    }
    {
        const x0 = 3.2, x1 = 5.0, z0 = 0.5, z1 = 2.9; stoneBox(x0, x1, z0, z1, 1.9, k => k === 1); window_(turned(Math.PI / 2), -1.7, 1.1, x1 + 0.08, 0.55, 0.75);
        shingles(v(x1 + 0.4, 1.75, z1 + 0.4), v(x1 + 0.4, 1.75, z0 - 0.4), v(x0 - 0.1, 3.9, z1 + 0.25), v(x0 - 0.1, 3.9, z0 - 0.4), v(0.76, 0.65, 0).normalize(), { rows: 5, cols: 5, moss: 1.3 });
        for (const [zz, s] of [[z1, 1], [z0, -1]]) S.tri(v(x0, 1.9, zz), v(x1, 1.9, zz), v(x0, 3.7, zz), STONE[1], v(0, 0, s));
    }

    // ================= leaves: ivy up the stones, over the porch, in the flower boxes =================
    const ico = new THREE.IcosahedronGeometry(1, 0).toNonIndexed().attributes.position, q = new THREE.Quaternion(), e3 = new THREE.Euler(), p = new THREE.Vector3(), nn = new THREE.Vector3();
    const clump = (c, s, out, col, flat = 0.55) => {   /* a soft clump lying on its wall */
        q.setFromUnitVectors(v(0, 1, 0), out.clone().normalize()); const q2 = new THREE.Quaternion().setFromEuler(e3.set(0, rng() * 6.28, 0));
        for (let i = 0; i < ico.count; i++) { p.fromBufferAttribute(ico, i); const k = 0.82 + 0.3 * Math.abs(Math.sin(p.x * 7 + p.y * 5 + c.x * 3)); nn.copy(p).applyQuaternion(q2); p.set(nn.x * k, nn.y * flat * k, nn.z * k).applyQuaternion(q); nn.set(nn.x, nn.y / flat * 0.6, nn.z).normalize().applyQuaternion(q);
            const dark = 0.75 + 0.3 * Math.max(0, nn.y); L.P.push(c.x + p.x * s, c.y + p.y * s, c.z + p.z * s); L.N.push(nn.x, nn.y, nn.z); L.K.push(col.r * dark, col.g * dark, col.b * dark); }
    };
    const leaf = () => new THREE.Color().setHSL(0.21 + rng() * 0.07, 0.42 + rng() * 0.12, 0.17 + rng() * 0.12), few = low ? 0.55 : 1;
    // vines: [foot's angle, top, how it wanders, clumps] — thickest at the painting's right edge and between the windows
    for (const [a0, top, wander, n] of [[0.95, 22.5, 0.5, 110], [1.35, 13, 0.4, 70], [-0.42, 12.5, 0.35, 70], [-0.95, 17, 0.5, 75], [0.42, 6.8, 0.3, 36], [2.4, 15, 0.6, 50], [3.2, 21, 0.6, 55], [-2.3, 14, 0.6, 45]])
        for (let i = 0; i < n * few; i++) {
            const k = Math.pow(rng(), 1.25), y = k * top, a = a0 + Math.sin(y * 0.55 + a0 * 5) * wander * 0.45 + r1() * (0.55 - 0.38 * k); if (Math.abs(a) < 0.36 && y < 5.2) continue;
            clump(at(a, shaftR(y) + 0.1, y), (0.13 + rng() * rng() * 0.24) * (1.25 - 0.4 * k), at(a, 1, 0), leaf());
        }
    for (let i = 0; i < 34 * few; i++) { const a = rng() * TAU, k = rng(); clump(at(a, RT + 0.3 + rng() * 1.15, GY - 0.3 - k * k * 1.5), 0.2 + rng() * 0.16, v(0, 1, 0), leaf(), 1.1); }   /* hanging under the gallery */
    for (let i = 0; i < POSTS; i++) if (i % 2 === 0 || i > 9) for (let k = 0; k < 5 * few; k++) { const a = (i + 1) / POSTS * TAU + r1() * 0.36, c = at(a, DR + 0.12 + r1() * 0.12, GY + 1.08 + rng() * 0.14); clump(c, 0.15 + rng() * 0.09, v(0, 1, 0), rng() < 0.4 ? C(rng() < 0.5 ? '#c9a13c' : '#b9627a') : leaf(), 0.9); }
    for (let i = 0; i < 30 * few; i++) { const s = rng() < 0.5 ? -1 : 1, k = rng(), z = PZ - 1.7 + rng() * 1.9; clump(v(s * k * 1.55, 5.55 - k * 1.95, z), 0.2 + rng() * 0.2, v(s * 0.75, 0.65, 0), rng() < 0.6 ? mix(leaf(), MOSS2, 0.5) : leaf(), 0.5); }
    for (let i = 0; i < 26 * few; i++) { const x = X0 + rng() * (X1 - X0), front = rng() < 0.7; clump(front ? v(x, rng() * 0.8, Z1 + 0.12) : v(X0 - 0.12, rng() * 1.6, Z0 + rng() * (Z1 - Z0)), 0.2 + rng() * 0.2, front ? v(0, 0.3, 1) : v(-1, 0.3, 0), leaf()); }

    return { solid: S.geometry(), leaves: L.geometry(), glow: G.geometry(), chimney: chimney.clone().setY(chimney.y + 0.8), lantern: v(0, 2.6, PZ + 0.9) };
}
