// The Citadel of Thaloria after the Eldoria's Prophecy cover (docs/3d/places/CITADEL.md, 2026-12-27): golden stone, a great
// tower in slender tiers under a needle spire, a crowd of turrets climbing to it, a deep gabled door at the terrace's level,
// arcades and tall arched windows. Frame: base y 0, the door toward +z, footprint 44 x 30 (region.js has its colliders).
// Two meshes: solid (vertex colours) and glow (the few lit windows).
import * as THREE from 'three';
import { mulberry32, fbm } from '../../engine/lib.js';
import { maker } from '../towerShape.js';

const C = h => new THREE.Color(h), v = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
export const GOLD = ['#c9ac78', '#bd9f6c', '#d2b684', '#b39565', '#c4a673'].map(C), TRIM = C('#d8c093'), SHADE = C('#8a7049'), DARK = C('#2b2219');
const CAP = ['#a08558', '#94794f', '#ab9062'].map(C), TILE = ['#a8462c', '#98402a', '#b5533a'].map(C), LIT = C('#ffbf70'), GILT = C('#d9ad4e');

// The mason: everything both the palace and the arches under it are built with.
export function mason({ low = false, seed = 7141 } = {}) {
    const rng = mulberry32(seed), S = maker(), G = maker(), HERE = new THREE.Matrix4(), pick = a => a[Math.floor(rng() * a.length)];
    const boxIn = M => (w, h, d, col, x, y, z, { rz = 0, ry = 0, taper = 0, to = S, back = false } = {}) => {
        const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry, rz, 'YXZ')).setPosition(x, y, z).premultiply(M), t = 1 - taper;
        const c = (sx, sy, sz) => v(sx * w / 2 * (sy > 0 ? t : 1), sy * h / 2, sz * d / 2 * (sy > 0 ? t : 1)).applyMatrix4(m);
        to.hexa([c(-1, -1, -1), c(1, -1, -1), c(1, 1, -1), c(-1, 1, -1), c(-1, -1, 1), c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1)], col, back);
    };
    const box = boxIn(HERE);
    // a stone's colour: its own tone, weathered in streaks, darker toward the wall's foot
    const stone = (p, k = 1) => pick(GOLD).clone().multiplyScalar(k * (0.86 + rng() * 0.12)).lerp(SHADE, 0.42 * Math.max(0, fbm(p.x * 0.22 + p.z * 0.22 + 5, p.y * 0.06 + 3, 3) * 1.7 - 0.55));
    // a wall of big stones in the frame M (its face at z, x0..x1, y0..y1), facing +z
    const wall = (M, x0, x1, y0, y1, z, { size = 2.4, course = 1.5, k = 1 } = {}) => {
        const q = low ? 2.2 : 1, nx = Math.max(1, Math.round((x1 - x0) / (size * q))), ny = Math.max(1, Math.round((y1 - y0) / (course * q))), out = v(0, 0, 1).transformDirection(M), P = (x, y) => v(x, y, z).applyMatrix4(M);
        for (let j = 0; j < ny; j++) { const a = y0 + (y1 - y0) * j / ny, b = y0 + (y1 - y0) * (j + 1) / ny, sh = (j % 2) * 0.5; for (let i = 0; i < nx + (sh ? 1 : 0); i++) {
            const s = Math.max(x0, x0 + (x1 - x0) * (i - sh) / nx), e = Math.min(x1, x0 + (x1 - x0) * (i + 1 - sh) / nx); S.quad(P(s, a), P(e, a), P(e, b), P(s, b), stone(P(s, a), k), out); } }
    };
    // a tall arched opening: its dark (or lit) inside, a pointed or round head, jambs, a hood, a sill
    const arch = (M, x, y, z, w, h, { lit = false, round = false, frame = 0.3, sill = true, deep = 0.32, col = TRIM } = {}) => {
        const b = boxIn(M), to = lit ? G : S, ink = lit ? LIT : DARK, out = v(0, 0, 1).transformDirection(M), P = (a, c, q = 0.06) => v(x + a, y + c, z + q).applyMatrix4(M);
        const r = w / 2, spring = h - (round ? r : w * 0.85), n = low ? 4 : round ? 10 : 6, head = i => { const t = i / n * 2 - 1, u = Math.abs(t); return round ? [Math.sin(t * Math.PI / 2) * r, spring + Math.cos(t * Math.PI / 2) * r] : [t * r, spring + w * 0.85 * Math.sqrt(Math.max(0, 1 - Math.pow(u, 1.6)))]; };
        to.quad(P(-r, 0), P(r, 0), P(r, spring), P(-r, spring), ink, out);
        for (let i = 0; i < n; i++) to.tri(P(0, spring), P(...head(i)), P(...head(i + 1)), ink, out);
        for (const s of [-1, 1]) b(frame, spring, deep, col, x + s * (r + frame / 2), y + spring / 2, z + deep / 2, { back: true });
        for (let i = 0; i < n; i++) { const p = head(i), q = head(i + 1), g = a => { const dx = a[0], dy = a[1] - spring + 0.001, l = Math.hypot(dx, dy); return [a[0] + dx / l * frame, a[1] + dy / l * frame]; }, p2 = g(p), q2 = g(q);
            S.quad(P(...p, deep), P(...q, deep), P(...q2, deep), P(...p2, deep), col, out); S.quad(P(...p2, 0), P(...q2, 0), P(...q2, deep), P(...p2, deep), col, v((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - spring + 0.1, 0).transformDirection(M)); S.quad(P(...p, 0), P(...q, 0), P(...q, deep), P(...p, deep), SHADE, v(-(p[0] + q[0]) / 2, spring - (p[1] + q[1]) / 2 - 0.1, 0).transformDirection(M)); }
        if (sill && !low) b(w + frame * 2.6, 0.3, deep + 0.18, col, x, y - 0.12, z + deep / 2, { back: true });
        if (w > 1.5 && w < 2.6 && !lit && !low) b(0.16, spring + w * 0.4, 0.16, col, x, y + (spring + w * 0.4) / 2, z + 0.12, { back: true });   /* a mullion */
    };
    // an eight-sided drum from r0 (at y0) to r1 (at y1)
    const drum = (x, z, r0, r1, y0, y1, colour, { n = 8, bot = false, top = false } = {}) => {
        const A = (i, r, y) => v(x + Math.sin((i + 0.5) / n * TAU) * r, y, z + Math.cos((i + 0.5) / n * TAU) * r);
        for (let i = 0; i < n; i++) { const o = v(Math.sin((i + 1) / n * TAU), (r0 - r1) / Math.max(0.1, y1 - y0), Math.cos((i + 1) / n * TAU)), c = colour(A(i, r0, y0));
            if (r1 < 0.02) S.tri(A(i, r0, y0), A(i + 1, r0, y0), v(x, y1, z), c, o); else S.quad(A(i, r0, y0), A(i + 1, r0, y0), A(i + 1, r1, y1), A(i, r1, y1), c, o);
            if (bot) S.tri(A(i, r0, y0), A(i + 1, r0, y0), v(x, y0, z), SHADE, v(0, -1, 0)); if (top) S.tri(A(i, r1, y1), A(i + 1, r1, y1), v(x, y1, z), TRIM, v(0, 1, 0)); }
    };
    const plain = () => pick(GOLD).clone().multiplyScalar(0.88 + rng() * 0.12), cap = () => pick(CAP).clone().multiplyScalar(0.92 + rng() * 0.12);
    // a tall stone cap in steps, its ribs knobbed, a gilt tip
    const spire = (x, z, r, y, h, steps = 3) => { const N = low ? Math.min(steps, 2) : steps; for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; drum(x, z, r * (1 - a), r * (1 - b) + (b < 1 ? 0.03 : 0), y + h * a, y + h * b, cap); }
        drum(x, z, Math.max(0.05, r * 0.07), 0, y + h * 0.97, y + h * 1.12, () => GILT, { n: 4 }); };
    // a turret: a slim shaft from y0, a corbelled ring, an open belfry, its pointed cap (height = to the cap's tip)
    const turret = (x, z, r, y0, top) => {
        const H = top - y0, ch = Math.min(H * 0.42, r * 5.6), bel = Math.min(H * 0.26, r * 3.2), y1 = top - ch - bel, nn = low ? 1 : Math.max(1, Math.round((y1 - y0) / 5));
        for (let i = 0; i < nn; i++) drum(x, z, r, r, y0 + (y1 - y0) * i / nn, y0 + (y1 - y0) * (i + 1) / nn, p => stone(p));
        drum(x, z, r, r * 1.25, y1 - r * 0.5, y1, () => TRIM); drum(x, z, r * 1.25, r * 1.25, y1, y1 + r * 0.25, () => TRIM, { top: true });
        drum(x, z, r * 0.98, r * 0.98, y1 + r * 0.25, y1 + bel, () => plain()); drum(x, z, r * 1.0, r * 1.22, y1 + bel - r * 0.3, y1 + bel, () => TRIM, { top: true });
        for (let k = 0; k < (low ? 4 : 8); k++) { const a = k * TAU / (low ? 4 : 8), M = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z), rr = r * 0.98 * Math.cos(Math.PI / 8), q = (sx, y) => v(sx * r * 0.22, y, rr + 0.05).applyMatrix4(M), o = v(0, 0, 1).transformDirection(M), a0 = y1 + r * 0.45, a1 = y1 + bel - r * 0.75;
            S.quad(q(-1, a0), q(1, a0), q(1, a1), q(-1, a1), DARK, o); S.tri(q(-1, a1), q(1, a1), q(0, a1 + r * 0.38), DARK, o); }
        if (!low && r > 0.95) for (let k = 0; k < 8; k++) { const a = (k + 0.5) * TAU / 8; drum(x + Math.sin(a) * r * 1.12, z + Math.cos(a) * r * 1.12, r * 0.13, 0, y1 + bel, y1 + bel + r * 1.3, cap, { n: 4 }); }
        spire(x, z, r * 1.08, y1 + bel, ch, 3);
    };
    // a block of the palace: four stone walls, cornices, a balustrade; `face(M, half width, z, k)` dresses each side
    const block = (cx, cz, w, d, y0, y1, face, { cornice = 0.5, rail = true, k = 1 } = {}) => {
        for (let q = 0; q < 4; q++) { const hw = (q % 2 ? d : w) / 2, hz = (q % 2 ? w : d) / 2, M = new THREE.Matrix4().makeRotationY(q * Math.PI / 2).setPosition(cx, 0, cz), b = boxIn(M);
            wall(M, -hw, hw, y0, y1, hz, { k }); face?.(M, hw, hz, q);
            b(hw * 2 + cornice * 2, 0.55, cornice + 0.3, TRIM, 0, y1 - 0.1, hz + cornice / 2 - 0.15); if (!low) b(hw * 2 + cornice, 0.3, cornice, SHADE, 0, y1 - 0.55, hz + cornice / 4);
            if (rail) { b(hw * 2 + 0.4, 0.22, 0.4, TRIM, 0, y1 + 1.2, hz + 0.1); const n = Math.round(hw * 2 / (low ? 3 : 1.1)); for (let i = 0; i <= n; i++) b(0.32, 0.95, 0.32, i % 4 ? GOLD[1] : TRIM, -hw + i * hw * 2 / n, y1 + 0.65, hz + 0.1); } }
        S.quad(v(cx - w / 2, y1, cz - d / 2), v(cx + w / 2, y1, cz - d / 2), v(cx + w / 2, y1, cz + d / 2), v(cx - w / 2, y1, cz + d / 2), SHADE, v(0, 1, 0));
    };
    const tiles = (a, b, c, d, out, rows, cols) => { const P = (s, t) => a.clone().lerp(b, s).lerp(c.clone().lerp(d, s), t), R = low ? 3 : rows, Q = low ? 4 : cols;
        for (let j = 0; j < R; j++) for (let i = 0; i < Q; i++) { const p0 = P(i / Q, j / R).addScaledVector(out, 0.14), p1 = P((i + 1) / Q, j / R).addScaledVector(out, 0.14); S.quad(p0, p1, P((i + 1) / Q, (j + 1) / R), P(i / Q, (j + 1) / R), pick(TILE).clone().multiplyScalar(0.85 + rng() * 0.25), out); S.quad(p0, p1, P((i + 1) / Q, j / R), P(i / Q, j / R), DARK, v(0, -1, 0)); } };
    return { rng, S, G, HERE, box, boxIn, stone, wall, arch, drum, spire, turret, block, tiles, plain, low };
}

export function citadelShape({ low = false } = {}) {
    const m = mason({ low }), { rng, S, G, HERE, box, boxIn, wall, arch, drum, spire, turret, block, tiles } = m;
    // a row of openings along a face, skipping where `skip(x)` says; a few lit
    const row = (M, hw, z, n, y, w, h, o = {}) => { for (let i = 0; i < n; i++) { const x = -hw + (i + 0.5) * hw * 2 / n; if (!o.skip?.(x)) arch(M, x, y, z, w, h, { ...o, lit: rng() < (o.lamps ?? 0.12) }); } };
    const buttress = (M, x, z, y0, y1, w = 1.1, d = 1.3) => { const b = boxIn(M); b(w, (y1 - y0) * 0.6, d, GOLD[2], x, y0 + (y1 - y0) * 0.3, z + d / 2 - 0.05); b(w * 0.8, (y1 - y0) * 0.42, d * 0.6, GOLD[0], x, y0 + (y1 - y0) * 0.79, z + d * 0.3 - 0.05); const p = v(x, 0, z + d * 0.3).applyMatrix4(M); drum(p.x, p.z, w * 0.5, 0, y1, y1 + w * 3.2, () => CAP[0], { n: 4 }); };
    const HX = 22, HZ = 15;

    // ---- the great body: an arcade at its foot, tall windows over it
    const gate = x => Math.abs(x) < 6.4;
    block(0, 0, HX * 2, HZ * 2, 0, 14, (M, hw, z, q) => {
        const n = q % 2 ? 7 : 11, front = q === 0;
        row(M, hw, z, n, 0.5, 2.3, 5.4, { round: true, sill: false, lamps: 0.08, skip: front ? gate : null });
        boxIn(M)(hw * 2 + 0.5, 0.4, 0.5, TRIM, 0, 6.8, z + 0.15); row(M, hw, z, n, 8, 1.7, 4.6, { lamps: 0.2, skip: front ? gate : null });
        if (!low) for (let i = 1; i < n; i++) { const x = -hw + i * hw * 2 / n; if (!(front && Math.abs(x) < 6.8)) buttress(M, x, z, 0, 13.4, 0.8, 0.9); }
    });
    // ---- the second and third stages, drawn in and a little to the back
    block(0, -1.5, 34, 23, 14, 27, (M, hw, z, q) => { const n = q % 2 ? 5 : 8; row(M, hw, z, n, 15.6, 1.9, 9, { lamps: 0.16 }); if (!low) for (let i = 1; i < n; i++) buttress(M, -hw + i * hw * 2 / n, z, 14, 26, 0.8, 0.9); });
    block(0, -2, 23, 18, 27, 37, (M, hw, z, q) => row(M, hw, z, q % 2 ? 4 : 5, 28.8, 1.7, 6.4, { lamps: 0.16 }));

    // ---- the great door: a deep round arch under a steep gable, between two slim turrets
    {
        const z = 15.5, W = 6.1, b = box, spring = 6.4, r = 3.5;
        for (const s of [-1, 1]) { wall(HERE, s < 0 ? -W : r + 0.9, s < 0 ? -r - 0.9 : W, 0, 12.6, z, { size: 1.5, course: 1.2 }); const T = new THREE.Matrix4().makeRotationY(s * Math.PI / 2); wall(T, s > 0 ? -z : 12, s > 0 ? -12 : z, 0, 13, W, { size: 1.5 }); }
        const RINGS = low ? 2 : 4, n = low ? 8 : 14;
        for (let k = 0; k < RINGS; k++) {   /* the arch in steps, each smaller and deeper */
            const R0 = r + 0.95 - k * 0.95 / RINGS, R1 = r + 0.95 - (k + 1) * 0.95 / RINGS, zz = z + 0.12 - k * 0.42, col = k % 2 ? GOLD[3] : TRIM, P = (R, a, q) => v(Math.sin(a) * R, spring + Math.cos(a) * R, q);
            for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * Math.PI, c = a + Math.PI / n, mid = v(-Math.sin((a + c) / 2), -Math.cos((a + c) / 2), 0); S.quad(P(R0, a, zz), P(R0, c, zz), P(R1, c, zz), P(R1, a, zz), col, v(0, 0, 1)); S.quad(P(R1, a, zz), P(R1, c, zz), P(R1, c, zz - 0.5), P(R1, a, zz - 0.5), SHADE, mid); }
            for (const s of [-1, 1]) b(R0 - R1, spring, 0.5, col, s * (R0 + R1) / 2, spring / 2, zz - 0.25);
        }
        const zi = 15.02 - (low ? 0.6 : 1.0) + 0.99;   /* the doors, just before the body's wall */
        const Q = (x, y) => v(x, y, zi + 0.04); S.quad(Q(-r, 0), Q(r, 0), Q(r, spring), Q(-r, spring), C('#4a3220'), v(0, 0, 1)); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * Math.PI, c = a + Math.PI / n; G.tri(Q(0, spring), Q(Math.sin(a) * r, spring + Math.cos(a) * r), Q(Math.sin(c) * r, spring + Math.cos(c) * r), LIT, v(0, 0, 1)); }
        for (let i = -2; i <= 2; i++) b(0.14, spring + r * 0.8, 0.12, i ? DARK : GILT, i * r / 3, (spring + r * 0.8) / 2, zi + 0.08); b(r * 2, 0.35, 0.2, TRIM, 0, spring, zi + 0.12);
        // over the arch: its wall up to the gable, the gable's two slopes, a small rose
        const Z = v(0, 0, 1), top = 10.9, apex = 19.4, F = (x, y) => v(x, y, z);
        for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * Math.PI, c = a + Math.PI / n, R = r + 0.9, e = t => { const X = Math.sin(t) * R; return F(X, spring + Math.cos(t) * R); }, p = e(a), q = e(c); S.quad(p, q, F(q.x, 12.6), F(p.x, 12.6), m.stone(p), Z); }
        void top; S.tri(F(-W, 12.6), F(W, 12.6), F(0, apex), GOLD[2], Z);
        for (const s of [-1, 1]) { const L = Math.hypot(W, apex - 12.6), an = Math.atan2(apex - 12.6, W); box(L + 1.2, 0.6, 1.1, TRIM, s * W / 2, (12.6 + apex) / 2 + 0.25, z, { rz: -s * an });
            const out = v(s * (apex - 12.6), W, 0).normalize(); S.quad(v(s * W, 12.6, z), v(0, apex, z), v(0, apex, 8), v(s * W, 12.6, 8), CAP[1], out);
            if (!low) for (let i = 1; i < 6; i++) { const t = i / 6; drum(s * W * (1 - t), z, 0.24, 0, 12.9 + (apex - 12.6) * t, 14 + (apex - 12.6) * t, () => TRIM, { n: 4 }); } }
        drum(0, z, 0.35, 0, apex, apex + 3, () => TRIM, { n: 4 });
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, c = (i + 1) / 10 * TAU, y = 14.7, o = z + 0.08; G.tri(v(0, y, o), v(Math.sin(a) * 1.25, y + Math.cos(a) * 1.25, o), v(Math.sin(c) * 1.25, y + Math.cos(c) * 1.25, o), LIT, Z); if (!low) box(0.75, 0.28, 0.3, TRIM, Math.sin((a + c) / 2) * 1.32, y + Math.cos((a + c) / 2) * 1.32, o, { rz: -(a + c) / 2 }); }
        for (const s of [-1, 1]) turret(s * (W + 0.3), 15.0, 0.85, 0, 24);
    }

    // ---- the great tower: tiers narrower and narrower, an octagon, the needle
    const TX = 0, TZ = -2;
    for (const [w, y0, y1, n, wh, r, tall] of [[15, 37, 53, 4, 11, 1.15, 13], [12, 53, 66, 3, 9, 0.95, 11], [9, 66, 77, 3, 7.4, 0.75, 9]]) {
        block(TX, TZ, w, w, y0, y1, (M, hw, z) => { row(M, hw - 0.7, z, n, y0 + 1.5, (w - 2) / n * 0.55, wh, { lamps: 0.12 }); if (!low) for (let i = 1; i < n; i++) boxIn(M)(0.4, y1 - y0 - 0.8, 0.5, TRIM, -hw + 0.7 + i * (hw * 2 - 1.4) / n, (y0 + y1) / 2 - 0.3, z + 0.2); }, { rail: w > 10 });
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) turret(TX + sx * w / 2, TZ + sz * w / 2, r, y0 - 1, y1 + tall);
    }
    drum(TX, TZ, 3.5, 3.3, 77, 85, p => m.stone(p)); drum(TX, TZ, 3.3, 3.9, 84.2, 85, () => TRIM, { top: true });
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8; arch(new THREE.Matrix4().makeRotationY(a).setPosition(TX, 0, TZ), 0, 78.2, 3.5 * Math.cos(Math.PI / 8) - 0.05, 1.1, 5.2, { frame: 0.2, sill: false, lit: k % 3 === 0 }); const c = a + TAU / 16; turret(TX + Math.sin(c) * 3.5, TZ + Math.cos(c) * 3.5, 0.34, 80, 91); }
    spire(TX, TZ, 3.3, 85, 25, 7);
    if (!low) for (let j = 1; j < 6; j++) for (let k = 0; k < 8; k++) { const a = (k + 0.5) * TAU / 8, t = j / 7, R = 3.3 * (1 - t); drum(TX + Math.sin(a) * R, TZ + Math.cos(a) * R, 0.24 * (1 - t * 0.5), 0, 85 + 25 * t - 0.2, 85 + 25 * t + 0.9, () => TRIM, { n: 4 }); }

    // ---- the crowd of turrets, climbing to it: [x, z, radius, foot, tip], uneven on purpose as on the cover
    for (const [x, z, r, y0, tip] of [
        [-21.6, 14.6, 1.5, 0, 25], [21.6, 14.6, 1.6, 0, 27], [-21.6, -14.6, 1.5, 0, 30], [21.6, -14.6, 1.5, 0, 33], [-21.8, 0, 1.2, 0, 24], [21.8, -1, 1.3, 0, 29], [-10, -14.8, 1.3, 0, 31], [10, -14.8, 1.3, 0, 28],
        [-17, 10, 1.45, 13, 43], [17, 10, 1.35, 13, 39], [-17, -13, 1.4, 13, 47], [17, -13, 1.6, 13, 53], [-17, -2, 1.1, 13, 37], [17.2, -2, 1.75, 13, 62], [-6.5, 10.2, 0.9, 13, 34], [6.5, 10.2, 0.9, 13, 36],
        [-11.5, 7, 1.7, 26, 60], [11.5, 7, 1.2, 26, 51], [-11.5, -11, 1.3, 26, 56], [11.5, -11, 1.5, 26, 64]]) turret(x, z, r, y0, tip);

    // ---- the red-tiled open hall at the terrace's right corner, on its own masonry
    {
        const x0 = 23, x1 = 37, z0 = 11.5, z1 = 20.5, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, f = 0.6, h = 5;
        box(x1 - x0, 0.6, z1 - z0, TRIM, cx, f - 0.3, cz); box(x1 - x0 - 5, h, z1 - z0 - 4, GOLD[3], cx, f + h / 2, cz - 0.6);
        for (let q = 0; q < 4; q++) { const M = new THREE.Matrix4().makeRotationY(q * Math.PI / 2).setPosition(cx, 0, cz), hw = (q % 2 ? z1 - z0 : x1 - x0) / 2, hz = (q % 2 ? x1 - x0 : z1 - z0) / 2, b = boxIn(M), n = q % 2 ? 3 : 5;
            wall(M, -hw, hw, -1.5, 0.3, hz - 0.05);
            for (let i = 0; i <= n; i++) b(0.5, h, 0.5, TRIM, -hw + 0.35 + i * (hw * 2 - 0.7) / n, f + h / 2, hz - 0.35); b(hw * 2, 0.6, 0.7, TRIM, 0, f + h + 0.1, hz - 0.35);
            const e = 0.9, Y = f + h + 0.3, A = v(-hw - e, Y, hz + e).applyMatrix4(M), B = v(hw + e, Y, hz + e).applyMatrix4(M), rg = q % 2 ? 0 : 3.2, top = q % 2 ? hz - 3.8 + 0 : 0, c1 = v(-rg, Y + 3.4, q % 2 ? 3.2 : top).applyMatrix4(M), d1 = v(rg, Y + 3.4, q % 2 ? 3.2 : top).applyMatrix4(M);
            tiles(A, B, c1, d1, v(0, hz + e, 3.4).normalize().set(0, 0.9, 0.44).transformDirection(M), 6, 12); S.quad(A, B, v(hw - 1, Y, hz - 2).applyMatrix4(M), v(-hw + 1, Y, hz - 2).applyMatrix4(M), DARK, v(0, -1, 0)); }
    }
    return { solid: S.geometry(), glow: G.geometry() };
}

// The arches under the terrace (the cover: huge vaults let into the cliff, the water coming out of one). The same frame as
// the palace: x along the cliff, z toward the river, y 0 = the terrace. BAYS centred on the spring's line (x 9).
export const ARCHES = { x0: -17, x1: 35, bay: 10.4, z0: 31, front: 41, back: 34, foot: -43, spring: -9, r: 3.7, spout: { x: 9, y: -12.5, z: 39.4 } };
export function citadelArches({ low = false } = {}) {
    const m = mason({ low, seed: 5519 }), { S, G, HERE, box, wall, arch, turret, drum } = m, A = ARCHES, n = Math.round((A.x1 - A.x0) / A.bay), Z = v(0, 0, 1), N = low ? 8 : 14;
    const Pi = Math.PI, half = A.bay / 2, F = (x, y, z) => v(x, y, z);
    for (let i = 0; i <= n; i++) {   /* the piers: from the river to the vaults' springing, a stepped buttress on each */
        const x = A.x0 + i * A.bay, w = half - A.r;
        wall(HERE, x - w, x + w, A.foot, A.spring, A.front, { size: 1.6, course: 1.7, k: 0.94 });
        for (const s of [-1, 1]) wall(new THREE.Matrix4().makeRotationY(s * Pi / 2), s > 0 ? -A.front : A.back, s > 0 ? -A.back : A.front, A.foot, A.spring, s * x + w, { size: 2.4, course: 2.2, k: 0.62 });
        for (const [y0, y1, d, bw] of [[A.foot, -26, 2.2, 2.1], [-26, -13, 1.5, 1.8], [-13, -3.4, 0.9, 1.5]]) { wall(HERE, x - bw / 2, x + bw / 2, y0, y1, A.front + d, { size: 1.2, course: 1.7 }); for (const s of [-1, 1]) wall(new THREE.Matrix4().makeRotationY(s * Pi / 2), s > 0 ? -A.front - d : A.front - 0.1, s > 0 ? -A.front + 0.1 : A.front + d, y0, y1, s * x + bw / 2, { course: 3.4, k: 0.85 });
            S.quad(F(x - bw / 2 - 0.1, y1, A.front + d + 0.1), F(x + bw / 2 + 0.1, y1, A.front + d + 0.1), F(x + bw / 2 + 0.1, y1 + 1.1, A.front), F(x - bw / 2 - 0.1, y1 + 1.1, A.front), TRIM, v(0, 1, 1)); }
        box(w * 2 + 0.5, 0.6, 0.5, TRIM, x, A.spring, A.front + 0.15);
    }
    for (let i = 0; i < n; i++) {
        const x = A.x0 + (i + 0.5) * A.bay, R = A.r, top = -3.4, at = (a, r, z) => F(x + Math.sin(a) * r, A.spring + Math.cos(a) * r, z);
        for (let k = 0; k < N; k++) {
            const a = -Pi / 2 + k / N * Pi, c = a + Pi / N, mid = (a + c) / 2, inn = v(-Math.sin(mid), -Math.cos(mid), 0);
            S.quad(at(a, R, A.front + 0.35), at(c, R, A.front + 0.35), at(c, R + 0.85, A.front + 0.35), at(a, R + 0.85, A.front + 0.35), k % 2 ? TRIM : GOLD[2], Z);   /* the arch's stones */
            S.quad(at(a, R + 0.85, A.front), at(c, R + 0.85, A.front), at(c, R + 0.85, A.front + 0.35), at(a, R + 0.85, A.front + 0.35), SHADE, inn.clone().negate());
            const p = at(a, R, A.front), q = at(c, R, A.front); S.quad(p, q, F(q.x, top, A.front), F(p.x, top, A.front), m.stone(p), Z);   /* the wall over it */
            for (const [z0, z1, dark] of [[A.front + 0.35, A.front - 2.2, 0.55], [A.front - 2.2, A.back - 2, 0.3]]) S.quad(at(a, R, z0), at(c, R, z0), at(c, R, z1), at(a, R, z1), GOLD[k % 5].clone().multiplyScalar(dark), inn);   /* the vault, darker inside */
        }
    }
    const X0 = A.x0 - (half - A.r), X1 = A.x1 + (half - A.r), W = X1 - X0, cx = (X0 + X1) / 2;
    wall(HERE, X0, X1, -3.4, 0, A.front); box(W + 0.6, 0.45, 0.7, TRIM, cx, -3.4, A.front + 0.2); box(W + 0.8, 0.5, 1.0, TRIM, cx, -0.2, A.front + 0.25);
    const small = low ? 13 : 26; for (let i = 0; i < small; i++) arch(HERE, X0 + (i + 0.5) * W / small, -2.9, A.front, W / small * 0.55, 2.2, { round: true, sill: false, frame: 0.2, deep: 0.22 });
    for (const s of [-1, 1]) wall(new THREE.Matrix4().makeRotationY(s * Pi / 2), s > 0 ? -A.front : A.z0, s > 0 ? -A.z0 : A.front, s > 0 ? -14 : -40, 0, s > 0 ? X1 : -X0, { k: 0.9 });   /* its two ends, against the cliff */
    // the floor, paved, and the balustrade round it
    const nx = low ? 9 : 18, nz = low ? 2 : 4, D = A.front + 0.4 - A.z0; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) S.quad(F(X0 + i * W / nx, 0.03, A.z0 + j * D / nz), F(X0 + (i + 1) * W / nx, 0.03, A.z0 + j * D / nz), F(X0 + (i + 1) * W / nx, 0.03, A.z0 + (j + 1) * D / nz), F(X0 + i * W / nx, 0.03, A.z0 + (j + 1) * D / nz), GOLD[(i * 3 + j * 2) % 5].clone().multiplyScalar(0.92), v(0, 1, 0));
    const rail = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax), k = Math.round(L / (low ? 2 : 0.8)); box(L + 0.3, 0.24, 0.55, TRIM, (ax + bx) / 2, 1.25, (az + bz) / 2, { ry }); box(L + 0.3, 0.2, 0.55, TRIM, (ax + bx) / 2, 0.14, (az + bz) / 2, { ry });
        for (let i = 0; i <= k; i++) { const x = ax + (bx - ax) * i / k, z = az + (bz - az) * i / k; if (i % 8 === 0) { box(0.6, 1.5, 0.6, GOLD[2], x, 0.75, z, { ry }); if (!low) drum(x, z, 0.3, 0, 1.5, 2.1, () => TRIM, { n: 4 }); } else box(0.24, 1, 0.24, GOLD[1], x, 0.7, z, { ry }); } };
    rail(X0, A.front, X1, A.front); rail(X0, A.z0, X0, A.front); rail(X1, A.z0, X1, A.front);
    // a round bastion at each end, a turret on it
    for (const x of [X0 - 0.4, X1 + 0.4]) { for (let j = 0; j < (low ? 3 : 9); j++) { const q = low ? 3 : 9, a = -43 + j * 43 / q, b = -43 + (j + 1) * 43 / q; drum(x, A.front - 1.2, 3.3 - 0.5 * j / q, 3.3 - 0.5 * (j + 1) / q, a, b, p => m.stone(p), { n: 10 }); } drum(x, A.front - 1.2, 2.8, 3.2, -1, 0.05, () => TRIM, { n: 10, top: true }); turret(x, A.front - 1.2, 1.35, 0, 15); }
    // the spout the spring comes out by, and the drain the channel ends in
    box(4.2, 1.0, 5.5, GOLD[3], A.spout.x, A.spout.y - 0.6, A.spout.z - 2.6); for (const s of [-1, 1]) box(0.5, 0.9, 5.5, TRIM, A.spout.x + s * 1.85, A.spout.y + 0.2, A.spout.z - 2.6);
    box(3.2, 0.5, 0.6, TRIM, A.spout.x, 0.3, 32.4); box(2.0, 0.42, 0.62, DARK, A.spout.x, 0.24, 32.38);
    return { solid: S.geometry(), glow: G.geometry(), X0, X1 };
}
