// The glade's animals, each with its own anatomy (2026-12-26, the user: "make them look better, like the real animals they
// are" — the boar, the cow, the rabbit and the crow were one tube of a body with a barrel for a head, and straight posts for
// legs). Drawn after the user's sheets (docs/3d/creatures): one skin from the rump along the back and the neck to the nose,
// the shoulder and the haunch lying on the ribs, legs that bend where theirs do (elbow and knee, stifle and hock), eyes with a
// glint, ears with an inside, and the coat's markings painted face by face.
// Everything is written in metres on the ground as it stands (x out to the side, y up, z ahead) and scaled to the kind.
import * as THREE from 'three';

const RAD = Math.PI / 180, v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
// a joint set where it belongs, in the root's frame
export function setJoint(root, g, x, y, z) { root.updateMatrixWorld(true); const p = root.localToWorld(v3(x, y, z)); g.parent.worldToLocal(p); g.position.copy(p); g.updateMatrixWorld(true); }

// The drawing tools on a skin: u scales, N is the points round a body ring.
export function tools(sk, u, N = 12) {
    const P = (x, y, z) => v3(x * u, y * u, z * u);
    // a body ring: { z, y, rx, up, dn, a: how much the spine climbs here (degrees), e: 2 round … 3 boxy, w, col }
    const off = (r, th) => { const s = Math.sin(th), c = Math.cos(th), k = 2 / (r.e ?? 2), q = v => Math.sign(v) * Math.abs(v) ** k, a = (r.a ?? 0) * RAD, v = q(c) * (c > 0 ? r.up : r.dn); return [q(s) * r.rx, v * Math.cos(a), -v * Math.sin(a)]; };
    const spine = (R, opts = {}) => sk.loft(R.map(r => ({ c: P(0, r.y, r.z), pts: Array.from({ length: N }, (_, i) => { const [x, y, z] = off(r, i / N * 2 * Math.PI), b = r.b ? r.b(i) * u : u; return [x * b, z * b, y * b]; }), w: r.w, col: r.col })), { mat: 'double', cap: true, capStart: true, ...opts });
    // a spot on the body's surface: ring k (may lie between two), th round it (0 the top, 90 the side); its way out
    const surf = (R, k, deg) => {
        const at = (kk, th) => { const i = Math.max(0, Math.min(R.length - 2, Math.floor(kk))), f = kk - i, p = off(R[i], th), q = off(R[i + 1], th); return v3(p[0] + (q[0] - p[0]) * f, R[i].y + p[1] + (R[i + 1].y + q[1] - R[i].y - p[1]) * f, R[i].z + p[2] + (R[i + 1].z + q[2] - R[i].z - p[2]) * f); };
        const th = deg * RAD, p = at(k, th), t1 = at(k + 0.08, th).sub(at(k - 0.08, th)).normalize(), t2 = at(k, th + 0.06).sub(at(k, th - 0.06)).normalize(), n = t1.clone().cross(t2).normalize();
        const i = Math.max(0, Math.min(R.length - 2, Math.floor(k))), c = v3(0, R[i].y + (R[i + 1].y - R[i].y) * (k - i), R[i].z + (R[i + 1].z - R[i].z) * (k - i)); if (n.dot(p.clone().sub(c)) < 0) n.negate();
        return { p, n, t1, w: R[Math.round(k)].w };
    };
    const S = p => p.clone().multiplyScalar(u);
    // an eye: a dark lens set in the head, its glint; rim: a paler ring of skin round it
    function eye(R, k, deg, r, { col = '#1a120c', rim = null, long = 1.25, pupil = null } = {}) {
        (sk.eyeSpots ??= []).push(...[1, -1].map(s => { const q = surf(R, k, deg * s); return { p: S(q.p), n: q.n.clone(), r: r * u }; }));   /* (where the eyes are: a monster's glow sits on them) */
        for (const s of [1, -1]) {
            const { p, n, t1, w } = surf(R, k, deg * s), t2 = n.clone().cross(t1).normalize(), up = t2.y > 0 ? t2 : t2.clone().negate(), c = S(p.clone().addScaledVector(n, -r * 2));
            const disc = (rr, h, m = 6) => Array.from({ length: m }, (_, i) => { const a = i / m * 2 * Math.PI; return { p: S(p.clone().addScaledVector(t1, Math.cos(a) * rr * long).addScaledVector(up, Math.sin(a) * rr).addScaledVector(n, h * r)), w }; });
            if (rim) sk.poly(disc(r * 1.5, 0.2), rim, c);
            const a = disc(r, 0.05), b = disc(r * 0.72, 0.5); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; sk.poly([a[i], a[j], b[j], b[i]], col, c); } sk.poly(b, col, c);
            if (pupil) sk.poly(disc(r * 0.36, 0.55), pupil, c);
            const g = (x, y) => ({ p: S(p.clone().addScaledVector(t1, (0.2 + x) * r).addScaledVector(up, (0.25 + y) * r).addScaledVector(n, r * (pupil ? 0.6 : 0.56))), w }); sk.poly([g(0, 0), g(0.3, 0), g(0.3, 0.28), g(0, 0.28)], '#f4f2ea', c);
        }
    }
    // a leaf: a closed shape with thickness (an ear, a tuft, a feather) from its outline in 3D; inner: its inside, on the side facing `face`
    function leaf(pts, w, col, thick, inner = null, face = null) {
        const Q = pts.map(q => S(q)), n = v3().subVectors(Q[1], Q[0]).cross(v3().subVectors(Q[Q.length - 1], Q[0])).normalize(); if (face && n.dot(face) < 0) n.negate();
        const c = Q.reduce((a, q) => a.add(q), v3()).multiplyScalar(1 / Q.length), h = thick * u / 2, wk = i => (Array.isArray(w[0][0]) ? w[i] : w);
        const F = Q.map((q, i) => ({ p: q.clone().addScaledVector(n, h), w: wk(i) })), B = Q.map((q, i) => ({ p: q.clone().addScaledVector(n, -h), w: wk(i) }));
        sk.poly(F, col, c); sk.poly(B, col, c); for (let i = 0; i < Q.length; i++) { const j = (i + 1) % Q.length; sk.poly([F[i], F[j], B[j], B[i]], col, c); }
        if (inner) sk.poly(Q.map((q, i) => ({ p: q.clone().lerp(c, 0.3).addScaledVector(n, h * 1.25), w: wk(i) })), inner, c.clone().addScaledVector(n, -h));
    }
    // a patch of the coat: a thin sheet lying on the body round ring k at deg, its outline wandering (faces alone give squares)
    function patch(R, k, deg, rk, rd, col, seed = 0, lift = 0.012) {
        const M = 14, at = (f, i) => { const a = i / M * 2 * Math.PI, w = 1 + 0.2 * Math.sin(a * 2 + seed) + 0.13 * Math.sin(a * 3 + seed * 2.3) + 0.07 * Math.sin(a * 5 + seed * 4.1), q = surf(R, Math.max(0.3, k + Math.cos(a) * rk * w * f), deg + Math.sin(a) * rd * w * f); return { p: S(q.p.addScaledVector(q.n, f > 0.99 ? lift * 0.55 : lift)), w: q.w }; };
        const mid = surf(R, k, deg), c = S(mid.p.clone().addScaledVector(mid.n, -0.2)), o = at(0, 0), rings = [0.36, 0.7, 1].map(f => Array.from({ length: M }, (_, i) => at(f, i)));
        for (let i = 0; i < M; i++) { const j = (i + 1) % M; sk.poly([o, rings[0][i], rings[0][j]], col, c); for (let r = 0; r < 2; r++) sk.poly([rings[r][i], rings[r + 1][i], rings[r + 1][j], rings[r][j]], col, c); }
    }
    // a leg, both sides: pts [x, y, z, r across, r front to back, colour?] from inside the body to the ground; k: which one is
    // the lower joint (the knee or the hock)
    function legs(pair, body, pts, k, col, seg = 8) {
        for (const L of pair) {
            const s = Math.sign(L.at.x) || 1;
            sk.tube(pts.map(([x, y, z, r, rz, c], i) => ({ c: P(s * x, y, z), r: r * u, rz: rz * u, col: c ?? col, w: i === 0 ? [[body, 1]] : i === 1 ? [[body, 0.55], [L.g, 0.45]] : i < k ? [[L.g, 1]] : i === k ? [[L.g, 0.5], [L.low, 0.5]] : [[L.low, 1]] })), { seg, cap: true, mat: 'double' });
        }
    }
    const tube = (pts, w, col, opts) => sk.tube(pts.map(([x, y, z, r, rz, c]) => ({ c: P(x, y, z), r: r * u, rz: (rz ?? r) * u, w, col: c ?? col })), { seg: 6, cap: true, mat: 'double', ...opts });
    return { P, spine, surf, eye, leaf, patch, legs, tube, S };
}
// spine rings from rows [z, y, rx, up, dn, a, head's share 0…1, e]
export const rows = (R, body, head, col) => R.map(([z, y, rx, up, dn, a = 0, t = 0, e = 2, c = col]) => ({ z, y, rx, up, dn, a, e, col: c, w: t <= 0 ? [[body, 1]] : t >= 1 ? [[head, 1]] : [[body, 1 - t], [head, t]] }));
export const legJoints = (root, pair, [hx, hy, hz], [kx, ky, kz]) => { for (const L of pair) { const s = Math.sign(L.g.position.x) || 1; setJoint(root, L.g, s * hx, hy, hz); setJoint(root, L.low, s * kx, ky, kz); L.at = { x: s }; } };

// ---------- the deer (his sheet: deer_reference.jpg): a level back, a deep chest and a tucked belly, an upright neck, great
// ears, thin legs under strong haunches; a white throat, belly and rump. The stag: a thick neck, a dark mane, swept antlers ----------
export const deer = {
    joints({ root, legs, tail }) { const f = legs.filter(l => l.front), h = legs.filter(l => !l.front), as = l => { const L = { g: l.upper, low: l.lower }; return L; }; this.f = f.map(as); this.h = h.map(as); legJoints(root, this.f, [0.115, 0.88, 0.35], [0.11, 0.44, 0.35]); legJoints(root, this.h, [0.12, 0.92, -0.42], [0.115, 0.46, -0.54]); setJoint(root, tail, 0, 1.09, -0.63); return [this.f, this.h]; },
    build(sk, d, { u = 1, fur, stag, pair, eye = null, rack = 1, horn = null, face = null }) {
        const { body, neck, head, tail } = d, T = tools(sk, u), [F, H] = pair, leg = mix(fur, '#4a2c18', 0.25), hoof = '#1e1612', k = stag ? 1.28 : 1;
        const nk = t => [[body, 1 - t], [neck, t]], W = (z, y, rx, up, dn, a, w, e = 2) => ({ z, y, rx, up, dn, a, w, e, col: fur });
        const R = [
            W(-0.655, 1.0, 0.05, 0.06, 0.08, 0, nk(0)), W(-0.6, 0.99, 0.125, 0.13, 0.17, 0, nk(0)), W(-0.45, 0.975, 0.18, 0.195, 0.22, 0, nk(0)),
            W(-0.2, 0.97, 0.172, 0.18, 0.19, 0, nk(0)), W(0.07, 0.96, 0.19, 0.19, 0.235, 0, nk(0)), W(0.29, 0.95, 0.19, 0.235, 0.265, 0, nk(0)),
            W(0.45, 0.99, 0.16, 0.23, 0.25, 18, nk(0.1)), W(0.555, 1.11, 0.118 * k, 0.15 * k, 0.17 * k, 52, nk(0.5)), W(0.58, 1.27, 0.09 * k, 0.115 * k, 0.12 * k, 76, nk(1)),
            W(0.575, 1.43, 0.074 * k, 0.09 * k, 0.092 * k, 84, nk(1)), W(0.57, 1.57, 0.064 * k, 0.078, 0.075, 80, [[neck, 0.7], [head, 0.3]]),
            W(0.575, 1.665, 0.07, 0.08, 0.075, 40, [[neck, 0.25], [head, 0.75]]), W(0.635, 1.7, 0.086, 0.075, 0.085, 6, [[head, 1]]), W(0.71, 1.69, 0.078, 0.066, 0.08, -10, [[head, 1]]),
            W(0.8, 1.665, 0.054, 0.05, 0.06, -14, [[head, 1]]), W(0.89, 1.64, 0.04, 0.036, 0.042, -14, [[head, 1]]), W(0.945, 1.625, 0.04, 0.034, 0.036, -14, [[head, 1]]), W(0.972, 1.618, 0.026, 0.022, 0.024, -14, [[head, 1]]),
        ];
        if (face) for (const r of R.slice(9, 15)) r.col = face;
        R[15].col = R[16].col = R[17].col = '#1c1614';
        sk.section('torso'); T.spine(R);
        sk.section('head');
        T.eye(R, 13.15, 70, 0.019, { ...(eye && { col: eye }), rim: mix(fur, '#e8dcc4', eye ? 0 : 0.35) });
        for (const s of [1, -1]) T.leaf([v3(s * 0.05, 1.755, 0.6), v3(s * 0.085, 1.7, 0.575), v3(s * 0.2, 1.75, 0.545), v3(s * 0.265, 1.835, 0.535), v3(s * 0.19, 1.86, 0.555), v3(s * 0.1, 1.82, 0.585)], [[head, 1]], fur, 0.018, '#ecdcc2', v3(0, 0, 1));
        if (stag) {   /* antlers: a beam back and out, then forward, its tines standing up from it */
            sk.section('antlers'); const an = horn ?? '#cdbb98', tip = horn ? mix(horn, '#ffffff', 0.25) : '#efe6d0', B = [[0.045, 1.76, 0.615, 0.026], [0.075, 1.86, 0.565, 0.021], [0.17, 1.99, 0.5, 0.019], [0.265, 2.13, 0.49, 0.017], [0.3, 2.27, 0.545, 0.013], [0.27, 2.37, 0.625, 0.004]];
            for (const s of [1, -1]) {
                const Q = p => p.map(([x, y, z, r], i) => [s * (0.045 + (x - 0.045) * rack), 1.76 + (y - 1.76) * rack, 0.615 + (z - 0.615) * rack, r * (rack > 1 ? 1.2 : 1), undefined, i === p.length - 1 ? tip : an]);
                T.tube(Q(B), [[head, 1]], an, { seg: 5 });
                T.tube(Q([[0.07, 1.84, 0.575, 0.017], [0.09, 1.87, 0.67, 0.013], [0.1, 1.95, 0.735, 0.003]]), [[head, 1]], an, { seg: 4 });
                T.tube(Q([[0.165, 1.985, 0.505, 0.015], [0.185, 2.05, 0.6, 0.011], [0.18, 2.15, 0.645, 0.003]]), [[head, 1]], an, { seg: 4 });
                T.tube(Q([[0.262, 2.125, 0.49, 0.013], [0.32, 2.23, 0.44, 0.01], [0.33, 2.33, 0.43, 0.003]]), [[head, 1]], an, { seg: 4 });
            }
        }
        sk.section('tail');
        T.leaf([v3(-0.035, 1.12, -0.64), v3(0.035, 1.12, -0.64), v3(0.05, 1.02, -0.735), v3(0, 0.92, -0.765), v3(-0.05, 1.02, -0.735)], [[tail, 1]], mix(fur, '#3a2010', 0.35), 0.035, '#f6f0e4', v3(0, -0.3, 1));
        sk.section('legs');
        T.legs(H, body, [[0.09, 1.07, -0.43, 0.05, 0.12], [0.125, 0.94, -0.44, 0.072, 0.165], [0.125, 0.78, -0.4, 0.06, 0.125, leg], [0.12, 0.61, -0.45, 0.036, 0.062, leg], [0.115, 0.46, -0.54, 0.027, 0.04, leg], [0.115, 0.27, -0.51, 0.02, 0.024, leg], [0.115, 0.11, -0.49, 0.024, 0.027, hoof], [0.115, 0.05, -0.475, 0.026, 0.032, hoof], [0.115, 0, -0.455, 0.03, 0.042, hoof]], 4, fur);
        T.legs(F, body, [[0.08, 1.02, 0.36, 0.045, 0.1], [0.118, 0.88, 0.37, 0.058, 0.105], [0.115, 0.7, 0.335, 0.038, 0.058, leg], [0.11, 0.55, 0.35, 0.028, 0.036, leg], [0.11, 0.44, 0.355, 0.027, 0.031, leg], [0.11, 0.26, 0.345, 0.019, 0.022, leg], [0.11, 0.11, 0.35, 0.023, 0.025, hoof], [0.11, 0.05, 0.365, 0.025, 0.031, hoof], [0.11, 0, 0.38, 0.029, 0.04, hoof]], 4, fur);
    },
    // the coat: white beneath, at the throat and the rump; the stag's dark mane
    mark({ fur, belly, stag }) { const mane = mix(fur, '#1c1008', 0.5); return (s, c, n) => {
        if (s === 'legs') return c.y > 0.45 && c.y < 0.95 && Math.abs(c.x) < 0.085 ? belly : null;
        if (s !== 'torso') return null;
        if (c.z < -0.58 && c.y > 0.84 && c.y < 1.08) return '#f3ead8';
        if (c.y < 0.83 && n.y < -0.35 && c.z < 0.34) return belly;
        if (c.y > 1.5 && c.y < 1.67 && c.z > 0.6 && c.z < 0.72) return '#f3ead8';
        if (stag && c.y > 1.08 && c.y < 1.5 && (c.z > 0.56 || Math.abs(c.x) > 0.06)) return mane;
        if (!stag && c.y > 1.15 && c.y < 1.5 && c.z > 0.64) return belly;
        if (c.z > 0.74 && c.z < 0.89 && n.y < -0.35) return '#f3ead8';
        return null; }; },
};

// ---------- the wolf (wolf_reference.jpg): a deep narrow chest under a great ruff, a tucked waist, long legs with big paws, a
// broad head with a blunt muzzle and small ears, a brush carried low; dark grey above, brown on the flanks, white beneath ----------
export const wolf = {
    joints({ root, legs, head, tail }) { const as = l => ({ g: l.upper, low: l.lower }), F = legs.filter(l => l.front).map(as), H = legs.filter(l => !l.front).map(as); legJoints(root, F, [0.112, 0.6, 0.33], [0.105, 0.3, 0.335]); legJoints(root, H, [0.11, 0.66, -0.3], [0.1, 0.27, -0.4]); setJoint(root, head, 0, 0.86, 0.5); setJoint(root, tail, 0, 0.77, -0.41); return [F, H]; },
    build(sk, d, { fur, pair }) {
        const { body, head, tail } = d, [F, H] = pair, T = tools(sk, 1), nose = '#17151a', leg = mix(fur, '#8a7a6a', 0.5), sock = '#dcd6ce';
        const R = rows([
            [-0.435, 0.725, 0.05, 0.055, 0.08], [-0.395, 0.715, 0.115, 0.115, 0.155], [-0.29, 0.71, 0.15, 0.135, 0.175], [-0.12, 0.7, 0.14, 0.138, 0.175], [0.07, 0.69, 0.16, 0.152, 0.225],
            [0.24, 0.69, 0.176, 0.175, 0.26], [0.37, 0.73, 0.182, 0.2, 0.275, 14], [0.46, 0.81, 0.182, 0.185, 0.25, 34, 0.3], [0.53, 0.895, 0.178, 0.16, 0.205, 42, 0.7], [0.585, 0.965, 0.172, 0.13, 0.165, 24, 1],
            [0.645, 0.99, 0.148, 0.112, 0.132, 2, 1], [0.7, 0.982, 0.122, 0.1, 0.116, -10, 1], [0.745, 0.952, 0.082, 0.07, 0.088, -14, 1, 2.3], [0.8, 0.932, 0.062, 0.053, 0.069, -10, 1, 2.5], [0.855, 0.92, 0.054, 0.045, 0.058, -10, 1, 2.5],
            [0.88, 0.925, 0.036, 0.034, 0.026, -10, 1, 2, nose], [0.902, 0.922, 0.02, 0.018, 0.014, -10, 1, 2, nose],
        ], body, head, fur);
        sk.section('hide'); T.spine(R);
        sk.section('look');
        T.eye(R, 11.4, 50, 0.0105, { col: '#c08428', rim: '#17151a', long: 1.75, pupil: '#120e0c' });
        for (const s of [1, -1]) T.leaf([v3(s * 0.045, 1.07, 0.665), v3(s * 0.138, 1.03, 0.625), v3(s * 0.142, 1.1, 0.605), v3(s * 0.112, 1.205, 0.595), v3(s * 0.06, 1.14, 0.635)], [[head, 1]], fur, 0.024, '#c8beb4', v3(0, 0, 1));
        // the ruff: broad locks lying back over the shoulders and the cheeks, only their points lifted
        sk.section('ruff');
        const lock = (k0, k1, a, half, col, up) => { const b0 = T.surf(R, k0, a - half), b1 = T.surf(R, k0, a + half), m0 = T.surf(R, (k0 + k1) / 2, a - half * 0.8), m1 = T.surf(R, (k0 + k1) / 2, a + half * 0.8), tip = T.surf(R, k1, a), o = (q, h) => q.p.clone().addScaledVector(q.n, h), W = [b0.w, m0.w, tip.w, m1.w, b1.w]; T.leaf([o(b0, -0.012), o(m0, up * 0.55), o(tip, up), o(m1, up * 0.55), o(b1, -0.012)], W, col, 0.016); };
        for (const s of [1, -1]) {
            for (const [a, c] of [[24, mix(fur, '#14151a', 0.25)], [62, fur], [100, mix(fur, '#93806c', 0.4)]]) lock(8.1, 5.9 + a * 0.004, s * a, 24, c, 0.03);
            for (const [a, c] of [[48, fur], [86, fur], [122, '#e4ded6']]) lock(10.2, 8.3, s * a, 23, c, 0.034);
        }
        lock(8.4, 6.1, 0, 14, mix(fur, '#14151a', 0.35), 0.022); lock(7.6, 5.4, 180, 20, '#d4ccc2', 0.02);
        sk.section('limbs');
        T.legs(H, body, [[0.075, 0.8, -0.29, 0.045, 0.1], [0.115, 0.68, -0.3, 0.062, 0.145], [0.115, 0.52, -0.26, 0.052, 0.1], [0.108, 0.39, -0.32, 0.034, 0.054, leg], [0.1, 0.27, -0.4, 0.026, 0.037, leg], [0.1, 0.13, -0.375, 0.024, 0.027, leg], [0.1, 0.045, -0.36, 0.034, 0.042, sock], [0.1, 0, -0.335, 0.037, 0.06, sock]], 4, fur);
        T.legs(F, body, [[0.085, 0.76, 0.33, 0.045, 0.1], [0.122, 0.62, 0.335, 0.056, 0.098], [0.114, 0.47, 0.31, 0.041, 0.057, leg], [0.106, 0.3, 0.332, 0.031, 0.037, leg], [0.105, 0.14, 0.326, 0.026, 0.029, leg], [0.105, 0.045, 0.342, 0.035, 0.043, sock], [0.105, 0, 0.368, 0.038, 0.06, sock]], 3, fur);
        sk.section('brush');
        T.tube([[0, 0.785, -0.375, 0.035], [0, 0.735, -0.475, 0.058, 0.055], [0, 0.6, -0.56, 0.075, 0.072], [0, 0.45, -0.625, 0.062, 0.06], [0, 0.34, -0.675, 0.03, 0.03, sock], [0, 0.29, -0.7, 0.005, 0.005, sock]], [[tail, 1]], mix(fur, '#14151a', 0.2), { seg: 7 });
    },
    mark({ fur }) { const saddle = mix(fur, '#14151a', 0.3), flank = mix(fur, '#8a7a6a', 0.42), white = '#e4ded6', brown = mix(fur, '#93806c', 0.75); return (s, c, n) => {
        if (s === 'limbs') return c.y < 0.55 && n.z > 0.45 ? white : c.y > 0.5 ? mix(fur, '#8a7a6a', 0.22) : null;   /* (white down the front of the legs) */
        if (s !== 'hide' || c.z > 0.862) return null;
        if (c.z > 0.6 && c.z < 0.7 && n.y > 0.1 && n.y < 0.45 && c.x * c.x > 0.006 && n.z > 0.35) return white;   /* (the pale brows) */
        if (c.z > 0.725) return n.y > 0.55 ? brown : white;
        if (c.z > 0.6) return n.y < -0.05 || c.y < 0.9 ? white : null;
        if (c.z > 0.47 && n.y < 0.25 && Math.abs(c.x) < 0.11) return white;
        if (c.z > 0.34 && (n.z > 0.3 && n.y < 0.2 || n.y < -0.45) && Math.abs(c.x) < 0.13) return white;
        if (n.y < -0.62) return '#cfc6bb';
        return c.z > 0.5 ? null : n.y < 0.3 ? flank : n.y > 0.78 ? saddle : null; }; },
};

// ---------- the wild boar: a great wedge — shoulders high under a mane of bristles, the back falling to small hams, a long
// head carried low to a flat snout, tusks curling out of the jaw, short thin dark legs ----------
export const boar = {
    h: 0.62, graze: 0.42, windup: 0.3,
    joints(root, p) { setJoint(root, p.head, 0, 0.62, 0.42); setJoint(root, p.tail, 0, 0.7, -0.53); legJoints(root, p.legs.filter(l => l.front), [0.135, 0.52, 0.27], [0.125, 0.25, 0.275]); legJoints(root, p.legs.filter(l => !l.front), [0.13, 0.52, -0.33], [0.12, 0.24, -0.4]); },
    build(sk, d, C) {
        const { body, parts } = d, { head, tail } = parts, T = tools(sk, C.u), fur = C.fur, dark = mix(fur, '#0e0a08', 0.6);
        const R = rows([
            [-0.545, 0.6, 0.045, 0.05, 0.07], [-0.5, 0.595, 0.125, 0.135, 0.16], [-0.37, 0.59, 0.172, 0.2, 0.2], [-0.15, 0.59, 0.19, 0.25, 0.215], [0.08, 0.6, 0.205, 0.31, 0.225],
            [0.25, 0.605, 0.21, 0.35, 0.23], [0.4, 0.59, 0.19, 0.32, 0.225, -6, 0.15], [0.52, 0.56, 0.168, 0.245, 0.2, -12, 0.6], [0.62, 0.53, 0.15, 0.175, 0.175, -18, 1], [0.72, 0.495, 0.128, 0.13, 0.145, -22, 1],
            [0.83, 0.45, 0.092, 0.09, 0.105, -24, 1], [0.94, 0.4, 0.066, 0.064, 0.078, -24, 1], [1.03, 0.362, 0.056, 0.052, 0.06, -22, 1], [1.05, 0.355, 0.066, 0.062, 0.056, -14, 1, 2, '#5a4038'], [1.075, 0.348, 0.062, 0.058, 0.052, -14, 1, 2, '#5a4038'],
        ], body, head, fur);
        sk.section('torso'); T.spine(R);
        sk.section('face');
        T.eye(R, 9.15, 58, 0.0165, { col: C.eye, rim: mix(fur, '#0e0a08', 0.6) });
        for (const s of [1, -1]) {
            T.leaf([v3(s * 0.055, 0.685, 0.6), v3(s * 0.12, 0.64, 0.585), v3(s * 0.165, 0.73, 0.56), v3(s * 0.135, 0.82, 0.535), v3(s * 0.075, 0.765, 0.565)], [[head, 1]], dark, 0.025, '#6a4a40', v3(s * 0.3, 0, 1));
            T.leaf([v3(s * 0.012, 0.372, 1.082), v3(s * 0.034, 0.372, 1.082), v3(s * 0.034, 0.34, 1.088), v3(s * 0.012, 0.34, 1.088)], [[head, 1]], '#1a1010', 0.012);   /* a nostril */
            T.tube([[s * 0.05, 0.345, 0.93, 0.02], [s * 0.1, 0.355, 0.955, 0.018], [s * 0.128, 0.41, 0.965, 0.014], [s * 0.118, 0.475, 0.935, 0.003]], [[head, 1]], '#e6dcc0', { seg: 5 });
        }
        // the mane: bristles standing along the crest from the brow to the middle of the back, leaning back
        sk.section('mane');
        const crest = [[8.6, 0.05], [8, 0.075], [7.4, 0.095], [6.8, 0.105], [6.2, 0.11], [5.6, 0.11], [5, 0.105], [4.5, 0.09], [4, 0.075], [3.5, 0.055], [3, 0.035]];
        for (let i = 0; i < crest.length - 1; i++) { const [k0, h0] = crest[i], [k1] = crest[i + 1], a = T.surf(R, k0, 0), b = T.surf(R, k1, 0), z0 = a.p, z1 = b.p; T.leaf([v3(0, z0.y - 0.02, z0.z + 0.015), v3(0, z0.y + h0 * 0.8, z0.z - 0.055), v3(0, z1.y + h0 * 0.45, z1.z - 0.04), v3(0, z1.y - 0.02, z1.z - 0.01)], a.w, dark, 0.034); }
        sk.section('legs');
        const hoof = '#171210';
        T.legs(parts.legs.filter(l => !l.front), body, [[0.09, 0.66, -0.35, 0.05, 0.11], [0.132, 0.54, -0.35, 0.068, 0.15], [0.132, 0.41, -0.31, 0.055, 0.1], [0.125, 0.31, -0.35, 0.037, 0.056, dark], [0.12, 0.24, -0.4, 0.03, 0.042, dark], [0.12, 0.13, -0.385, 0.025, 0.029, dark], [0.12, 0.05, -0.375, 0.03, 0.036, hoof], [0.12, 0, -0.36, 0.034, 0.048, hoof]], 4, fur);
        T.legs(parts.legs.filter(l => l.front), body, [[0.1, 0.68, 0.27, 0.06, 0.13], [0.148, 0.52, 0.28, 0.072, 0.13], [0.14, 0.38, 0.265, 0.048, 0.066], [0.13, 0.25, 0.28, 0.034, 0.04, dark], [0.128, 0.13, 0.275, 0.026, 0.029, dark], [0.128, 0.05, 0.285, 0.031, 0.036, hoof], [0.128, 0, 0.3, 0.035, 0.047, hoof]], 3, fur);
        sk.section('tail');
        T.tube([[0, 0.7, -0.53, 0.02], [0, 0.6, -0.585, 0.013], [0, 0.5, -0.59, 0.011], [0, 0.44, -0.59, 0.024], [0, 0.36, -0.585, 0.004]], [[tail, 1]], dark, { seg: 5 });
    },
    // grizzled: a dark back and face, paler cheeks and flanks
    mark(C) { const dark = mix(C.fur, '#0e0a08', 0.42), pale = mix(C.fur, '#b8a184', 0.3); return (s, c) => (s !== 'torso' ? null : c.z > 0.64 && c.z < 0.86 && c.y < 0.52 && Math.abs(c.x) > 0.05 ? pale : c.z > 0.86 && c.z < 1.02 ? dark : c.y > 0.78 ? dark : c.y < 0.47 && c.z < 0.5 ? dark : null); },
};

// ---------- the pig (pig_reference.jpg): a long level back, round hams, short stout legs on grey split hooves, a deep cheek, a
// short snout to a round pink disc, big pointed ears standing up, a curl of a tail; paler on the back, the brow and the chest ----------
export const pig = {
    h: 0.44, graze: 0.6,
    joints(root, p) { setJoint(root, p.head, 0, 0.54, 0.2); setJoint(root, p.tail, 0, 0.55, -0.49); legJoints(root, p.legs.filter(l => l.front), [0.12, 0.4, 0.1], [0.115, 0.19, 0.1]); legJoints(root, p.legs.filter(l => !l.front), [0.12, 0.42, -0.34], [0.115, 0.2, -0.385]); },
    build(sk, d, C) {
        const { body, parts } = d, { head, tail } = parts, T = tools(sk, C.u, 14), fur = C.fur, nose = '#e08a88', deep = mix(fur, '#8a4a4c', 0.35), hoof = '#7a6a60', low = mix(fur, '#9a7a70', 0.35);
        const R = rows([
            [-0.515, 0.47, 0.055, 0.06, 0.085], [-0.49, 0.465, 0.13, 0.115, 0.16], [-0.42, 0.46, 0.182, 0.155, 0.205], [-0.3, 0.45, 0.206, 0.178, 0.225], [-0.12, 0.44, 0.214, 0.192, 0.24], [0.02, 0.445, 0.21, 0.192, 0.238],
            [0.12, 0.468, 0.194, 0.182, 0.225, 8, 0.1], [0.2, 0.52, 0.17, 0.165, 0.19, 16, 0.55], [0.265, 0.575, 0.156, 0.14, 0.155, 2, 1], [0.33, 0.585, 0.14, 0.112, 0.135, -14, 1], [0.385, 0.572, 0.104, 0.08, 0.103, -16, 1],
            [0.435, 0.56, 0.072, 0.056, 0.068, -12, 1], [0.462, 0.557, 0.07, 0.058, 0.058, -8, 1, 2, nose], [0.484, 0.554, 0.066, 0.055, 0.054, -8, 1, 2, nose],
        ], body, head, fur);
        sk.section('torso'); T.spine(R);
        sk.section('face');
        T.eye(R, 9.35, 54, 0.0135, { col: '#2a1614', rim: deep, long: 1.3 });
        for (const s of [1, -1]) {
            T.leaf([v3(s * 0.05, 0.69, 0.275), v3(s * 0.135, 0.645, 0.25), v3(s * 0.185, 0.735, 0.255), v3(s * 0.19, 0.84, 0.275), v3(s * 0.115, 0.79, 0.265)], [[head, 1]], fur, 0.022, deep, v3(0, 0, 1));
            T.leaf([v3(s * 0.014, 0.575, 0.489), v3(s * 0.034, 0.57, 0.489), v3(s * 0.036, 0.54, 0.487), v3(s * 0.018, 0.535, 0.487)], [[head, 1]], '#7a3438', 0.008);   /* a nostril */
            T.tube([[s * 0.058, 0.508, 0.44, 0.005], [s * 0.088, 0.5, 0.405, 0.006], [s * 0.118, 0.508, 0.365, 0.005], [s * 0.132, 0.528, 0.34, 0.002]], [[head, 1]], deep, { seg: 4 });   /* the corner of its smile */
        }
        sk.section('legs');
        T.legs(parts.legs.filter(l => !l.front), body, [[0.05, 0.52, -0.35, 0.05, 0.09], [0.094, 0.44, -0.355, 0.108, 0.135], [0.128, 0.29, -0.335, 0.078, 0.112], [0.12, 0.19, -0.385, 0.05, 0.06], [0.116, 0.1, -0.375, 0.036, 0.041, low], [0.116, 0.045, -0.365, 0.041, 0.047, hoof], [0.116, 0, -0.35, 0.044, 0.056, hoof]], 3, fur);
        T.legs(parts.legs.filter(l => l.front), body, [[0.05, 0.52, 0.09, 0.05, 0.09], [0.1, 0.42, 0.1, 0.092, 0.108], [0.126, 0.27, 0.095, 0.064, 0.074], [0.12, 0.17, 0.1, 0.048, 0.053], [0.116, 0.09, 0.1, 0.036, 0.04, low], [0.116, 0.045, 0.108, 0.041, 0.046, hoof], [0.116, 0, 0.122, 0.044, 0.055, hoof]], 3, fur);
        for (const [L, z] of parts.legs.map(l => [l, l.front ? 0.168 : -0.304])) T.leaf([v3(L.at.x * 0.109, 0.05, z - 0.012), v3(L.at.x * 0.123, 0.05, z - 0.012), v3(L.at.x * 0.127, 0.002, z + 0.012), v3(L.at.x * 0.105, 0.002, z + 0.012)], [[L.low, 1]], '#3a302a', 0.012);   /* the split of the hoof */
        sk.section('tail');
        T.tube(Array.from({ length: 11 }, (_, i) => { const a = i * 0.78; return [Math.sin(a) * 0.03, 0.553 + (1 - Math.cos(a)) * 0.032, -0.495 - i * 0.0085, 0.0125 - i * 0.0008]; }), [[tail, 1]], mix(fur, '#c06a70', 0.25), { seg: 5 });
    },
    mark(C) { const pale = mix(C.fur, '#fff2ea', 0.45), under = mix(C.fur, '#a05a5c', 0.25); return (s, c, n) => {
        if (s !== 'torso' || c.z > 0.45) return null;
        if (c.z > 0.3 && c.z < 0.44 && n.y > 0.35 && Math.abs(c.x) < 0.07) return pale;   /* the brow */
        if (c.z > 0.08 && c.z < 0.3 && n.z > 0.12 && n.y < -0.1 && Math.abs(c.x) < 0.115 && c.y < 0.46) return mix(C.fur, '#fff2ea', 0.32);   /* the chest */
        return n.y < -0.72 ? under : null; }; },
};

// ---------- the reptiles: a body slung low between legs that reach out to the side, a jaw that opens, a tail in three lengths ----------
const reptJoints = (root, p, j) => { setJoint(root, p.head, 0, ...j.head); setJoint(root, p.jaw, 0, ...j.jaw); setJoint(root, p.tail, 0, ...j.tail[0]); p.tailB.forEach((g, i) => setJoint(root, g, 0, ...j.tail[i + 1])); legJoints(root, p.legs.filter(l => l.front), ...j.front); legJoints(root, p.legs.filter(l => !l.front), ...j.hind); };
// rows with their own weights: [z, y, rx, up, dn, a, weights, e, colour]
export const wrows = (R, col) => R.map(([z, y, rx, up, dn, a, w, e = 2, c = col]) => ({ z, y, rx, up, dn, a, w, e, col: c }));
// more rings along the tail (up to z), so its bands are narrow
export const dense = (R, z, n) => R.flatMap((r, i) => { const q = R[i + 1]; if (!q || r.z >= z) return [r]; return Array.from({ length: n }, (_, j) => { const f = j / n, l = k => r[k] + (q[k] - r[k]) * f, w = f ? [...r.w.map(([g, v]) => [g, v * (1 - f)]), ...q.w.map(([g, v]) => [g, v * f])].reduce((o, [g, v]) => { const e = o.find(x => x[0] === g); if (e) e[1] += v; else o.push([g, v]); return o; }, []) : r.w; return { ...r, z: l('z'), y: l('y'), rx: l('rx'), up: l('up'), dn: l('dn'), a: l('a'), w }; }); });
// a keeled scale: a low pyramid on the hide, its point toward the tail
function scute(sk, T, R, k, deg, len, wid, h, col, w = null) {
    const q = T.surf(R, k, deg), side = q.n.clone().cross(q.t1).normalize(), W = w ?? q.w, B = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => ({ p: T.S(q.p.clone().addScaledVector(q.t1, a * len).addScaledVector(side, b * wid).addScaledVector(q.n, -h * 0.3)), w: W }));
    const top = { p: T.S(q.p.clone().addScaledVector(q.n, h).addScaledVector(q.t1, -len * 0.55)), w: W }, c = T.S(q.p.clone().addScaledVector(q.n, -h));
    for (let i = 0; i < 4; i++) sk.poly([B[i], B[(i + 1) % 4], top], col, c);
}
// toes spread from a foot, each ending in a claw
export function toes(T, L, [x, y, z], angs, len, r, col, claw) { const s = L.at.x; for (const a of angs) { const dx = Math.sin(a) * s, dz = Math.cos(a), at = f => [s * x + dx * len * f, y * (1 - f * 0.55) + (f < 0.6 && f > 0 ? r * 0.6 : 0), z + dz * len * f]; T.tube([[...at(0), r], [...at(0.45), r * 0.95], [...at(0.8), r * 0.6, r * 0.6, claw], [...at(1.12), r * 0.1, r * 0.1, claw]], [[L.low, 1]], col, { seg: 5 }); } }

// ---------- the crocodile (crocodile_reference.jpg): a long flat snout swelling at the nostrils, eyes under raised brows, teeth
// along the lip, a pale jaw and banded belly, keeled scales in rows down the back, a great tail flattened side to side ----------
export const croc = {
    h: 0.32, graze: 0, windup: -0.34, reptile: true, gape: 0.52,
    joints(root, p) { reptJoints(root, p, { head: [0.35, 0.7], jaw: [0.32, 0.76], tail: [[0.28, -0.68], [0.19, -1.15], [0.12, -1.65]], front: [[0.23, 0.29, 0.4], [0.42, 0.27, 0.3]], hind: [[0.22, 0.3, -0.46], [0.45, 0.3, -0.34]] }); },
    build(sk, d, C) {
        const { body, parts } = d, { head, jaw, tail, tailB: [t1, t2] } = parts, T = tools(sk, C.u, 16), fur = C.fur, dark = mix(fur, '#10160c', 0.45), pale = C.belly, tooth = '#efe8d0', claw = '#26241c';
        const B = [[body, 1]], H = [[head, 1]], J = [[jaw, 1]], m = (a, b, t) => [[a, 1 - t], [b, t]];
        const R = wrows([
            [-2.28, 0.07, 0.008, 0.014, 0.012, 0, [[t2, 1]]], [-2.0, 0.085, 0.03, 0.055, 0.042, 0, [[t2, 1]]], [-1.68, 0.115, 0.055, 0.085, 0.068, 0, m(t1, t2, 0.55)], [-1.4, 0.145, 0.078, 0.105, 0.088, 0, [[t1, 1]]], [-1.15, 0.18, 0.108, 0.122, 0.112, 0, m(tail, t1, 0.5)],
            [-0.9, 0.225, 0.155, 0.135, 0.142, 0, m(body, tail, 0.85)], [-0.68, 0.265, 0.215, 0.145, 0.172, 0, m(body, tail, 0.4)], [-0.42, 0.29, 0.272, 0.155, 0.195, 0, B], [-0.12, 0.295, 0.315, 0.162, 0.21, 0, B], [0.18, 0.3, 0.315, 0.162, 0.212, 0, B],
            [0.42, 0.31, 0.275, 0.152, 0.195, 0, B], [0.58, 0.325, 0.225, 0.13, 0.168, 0, m(body, head, 0.35)], [0.72, 0.335, 0.2, 0.115, 0.13, 0, m(body, head, 0.8)], [0.82, 0.34, 0.17, 0.1, 0.09, 0, H],
        ], fur);
        sk.section('hide'); T.spine(dense(R, -0.68, 3));
        // the skull over the jaw: the lip dips and climbs back to the corner of the mouth
        const U = wrows([
            [0.66, 0.375, 0.17, 0.085, 0.03, 0, H, 2.4], [0.78, 0.378, 0.226, 0.108, 0.034, 0, H, 2.6], [0.92, 0.372, 0.218, 0.118, 0.045, 0, H, 2.7], [1.03, 0.362, 0.18, 0.1, 0.05, 0, H, 2.6], [1.14, 0.352, 0.15, 0.082, 0.044, 0, H, 2.5],
            [1.29, 0.344, 0.128, 0.068, 0.042, 0, H, 2.5], [1.43, 0.34, 0.124, 0.062, 0.044, 0, H, 2.5], [1.55, 0.34, 0.135, 0.072, 0.046, 0, H, 2.4], [1.635, 0.337, 0.112, 0.062, 0.042, 0, H, 2.2], [1.68, 0.332, 0.058, 0.03, 0.026, 0, H],
        ], fur);
        sk.section('skull'); T.spine(U);
        const M = wrows([
            [0.62, 0.32, 0.15, 0.05, 0.1, 0, J, 2.3], [0.76, 0.322, 0.222, 0.07, 0.118, 0, J, 2.5], [0.92, 0.308, 0.213, 0.055, 0.105, 0, J, 2.6], [1.08, 0.298, 0.162, 0.045, 0.08, 0, J, 2.5], [1.3, 0.296, 0.12, 0.036, 0.06, 0, J, 2.5],
            [1.48, 0.296, 0.114, 0.034, 0.055, 0, J, 2.4], [1.59, 0.297, 0.106, 0.028, 0.047, 0, J, 2.2], [1.65, 0.297, 0.055, 0.012, 0.022, 0, J],
        ], pale);
        sk.section('jaw'); T.spine(M);
        sk.section('look');
        T.eye(U, 2.35, 50, 0.024, { col: '#b8902c', rim: dark, long: 1.25, pupil: '#0e0c08' });
        for (const s of [1, -1]) {
            T.tube([[s * 0.13, 0.455, 0.8, 0.03], [s * 0.152, 0.486, 0.89, 0.04, 0.034], [s * 0.15, 0.482, 0.98, 0.036, 0.03], [s * 0.115, 0.445, 1.07, 0.014]], H, fur, { seg: 7 });   /* the brow */
            T.tube([[s * 0.05, 0.375, 1.53, 0.022], [s * 0.05, 0.395, 1.585, 0.028, 0.022], [s * 0.045, 0.375, 1.64, 0.014]], H, fur, { seg: 6 });
            T.leaf([v3(s * 0.036, 0.419, 1.575), v3(s * 0.062, 0.419, 1.58), v3(s * 0.058, 0.41, 1.61), v3(s * 0.04, 0.41, 1.608)], H, '#14160e', 0.008);   /* a nostril */
            for (const [z, x, l] of [[1.6, 0.098, 0.05], [1.52, 0.12, 0.062], [1.42, 0.114, 0.042], [1.32, 0.118, 0.056], [1.21, 0.132, 0.046], [1.1, 0.158, 0.052], [1.0, 0.188, 0.04]]) T.tube([[s * x * 0.97, 0.315, z, 0.0125], [s * x * 1.04, 0.31 - l * 0.5, z, 0.009], [s * x * 1.03, 0.31 - l, z - 0.004, 0.001]], H, tooth, { seg: 4 });
            for (const [z, x, l] of [[1.56, 0.1, 0.045], [1.47, 0.11, 0.055], [1.265, 0.122, 0.045], [1.155, 0.145, 0.042]]) T.tube([[s * x * 0.95, 0.295, z, 0.011], [s * x * 1.12, 0.3 + l * 0.5, z, 0.008], [s * x * 1.12, 0.3 + l, z, 0.001]], J, tooth, { seg: 4 });
        }
        // the keeled scales: two rows each side of the spine, closing to a single comb along the tail
        sk.section('scutes');
        for (const s of [1, -1]) {
            for (let k = 5.2; k < 11.3; k += 0.42) scute(sk, T, R, k, s * 13, 0.056, 0.036, 0.034, dark);
            for (let k = 6.4; k < 10.8; k += 0.46) scute(sk, T, R, k, s * 37, 0.056, 0.036, 0.028, dark);
            for (let k = 7.0; k < 10.2; k += 0.6) scute(sk, T, R, k, s * 60, 0.045, 0.03, 0.018, mix(fur, '#10160c', 0.25));
            for (let k = 2.7; k < 5.1; k += 0.36) scute(sk, T, R, k, s * 17, 0.05, 0.022, 0.044, dark);
            for (const k of [11.8, 12.35]) scute(sk, T, R, k, s * 24, 0.034, 0.03, 0.026, dark);
        }
        for (let k = 0.7; k < 2.7; k += 0.3) scute(sk, T, R, k, 0, 0.045, 0.014, 0.05, dark);
        sk.section('limbs');
        const F = parts.legs.filter(l => l.front), Hd = parts.legs.filter(l => !l.front);
        T.legs(Hd, body, [[0.14, 0.3, -0.48, 0.1, 0.12], [0.3, 0.315, -0.43, 0.098, 0.125], [0.41, 0.31, -0.37, 0.084, 0.098], [0.45, 0.255, -0.35, 0.068, 0.078], [0.45, 0.14, -0.45, 0.05, 0.052], [0.455, 0.055, -0.46, 0.044, 0.046], [0.46, 0.026, -0.39, 0.052, 0.026]], 3, fur);
        T.legs(F, body, [[0.15, 0.29, 0.4, 0.085, 0.1], [0.29, 0.3, 0.375, 0.08, 0.098], [0.385, 0.275, 0.325, 0.068, 0.078], [0.42, 0.22, 0.31, 0.056, 0.062], [0.43, 0.12, 0.385, 0.043, 0.045], [0.435, 0.05, 0.41, 0.038, 0.042], [0.44, 0.024, 0.47, 0.046, 0.024]], 3, fur);
        for (const L of Hd) toes(T, L, [0.46, 0.026, -0.4], [-0.35, 0.12, 0.58, 1.05], 0.13, 0.019, fur, claw);
        for (const L of F) toes(T, L, [0.44, 0.024, 0.46], [-0.4, 0.05, 0.5, 0.98], 0.11, 0.017, fur, claw);
    },
    mark(C) { const pale = C.belly, band = mix(pale, '#7a6238', 0.3), dark = mix(C.fur, '#10160c', 0.25), gum = '#b0685a'; return (s, c, n) => {
        if (s === 'jaw') return n.y > 0.85 ? gum : null;
        if (s === 'skull') return n.y < -0.8 ? gum : null;
        if (s !== 'hide') return null;
        if (n.y < -0.45 && c.z > -1.5) return Math.floor(c.z * 7 + 40) % 2 ? pale : band;
        return c.z < -0.9 && Math.floor(c.z * 8 + 80) % 3 === 0 ? dark : null; }; },
};

// ---------- the lizards (no sheet: a desert agama and an armadillo lizard): a flat broad body, a wedge of a head on a real neck,
// long fingers, a whip of a tail. The fire lizard: slim, banded, a small crest. The ember lizard: heavy, armoured, embers between its scales ----------
export const lizard = {
    h: 0.13, graze: 0.25, windup: -0.3, reptile: true, gape: 0.5,
    joints(root, p) { reptJoints(root, p, { head: [0.125, 0.165], jaw: [0.118, 0.2], tail: [[0.095, -0.19], [0.06, -0.36], [0.035, -0.54]], front: [[0.055, 0.1, 0.095], [0.12, 0.1, 0.075]], hind: [[0.055, 0.1, -0.13], [0.125, 0.105, -0.095]] }); },
    build(sk, d, C) {
        const { body, parts, K } = d, { head, jaw, tail, tailB: [t1, t2] } = parts, T = tools(sk, C.u, 12), fur = C.fur, arm = K.armour, g = arm ? 1.2 : 1, dark = mix(fur, '#1a0c08', 0.55), claw = '#1e1612', hot = '#ff8a2a';
        const B = [[body, 1]], H = [[head, 1]], J = [[jaw, 1]], m = (a, b, t) => [[a, 1 - t], [b, t]];
        const R = wrows([
            [arm ? -0.66 : -0.8, 0.022, 0.0025, 0.0025, 0.0025, 0, [[t2, 1]]], [-0.6, 0.03, 0.01 * g, 0.01, 0.009, 0, [[t2, 1]]], [-0.46, 0.044, 0.0165 * g, 0.016, 0.014, 0, m(t1, t2, 0.4)], [-0.34, 0.06, 0.024 * g, 0.022, 0.02, 0, m(tail, t1, 0.6)], [-0.24, 0.08, 0.034 * g, 0.03, 0.028, 0, [[tail, 1]]],
            [-0.17, 0.092, 0.05 * g, 0.038, 0.038, 0, m(body, tail, 0.4)], [-0.09, 0.096, 0.07 * g, 0.044, 0.046, 0, B], [0, 0.098, 0.078 * g, 0.046, 0.048, 0, B], [0.08, 0.104, 0.066 * g, 0.044, 0.046, 4, B], [0.13, 0.115, 0.048 * g, 0.037, 0.04, 14, m(body, head, 0.3)], [0.175, 0.127, 0.04 * g, 0.033, 0.033, 10, m(body, head, 0.8)], [0.21, 0.131, 0.036, 0.028, 0.02, 0, H],
        ], fur);
        sk.section('hide'); T.spine(dense(R, -0.17, 3));
        const U = wrows([
            [0.165, 0.136, 0.034, 0.024, 0.01, 0, H, 2.2], [0.195, 0.139, 0.053 * (arm ? 1.12 : 1), 0.032, 0.013, 0, H, 2.3], [0.235, 0.136, 0.047, 0.032, 0.013, -4, H, 2.3], [0.27, 0.13, 0.034, 0.024, 0.011, -8, H, 2.2], [0.298, 0.125, 0.022, 0.015, 0.008, -8, H, 2.1], [0.31, 0.122, 0.011, 0.007, 0.004, -8, H],
        ], fur);
        sk.section('skull'); T.spine(U);
        sk.section('jaw'); T.spine(wrows([[0.165, 0.124, 0.032, 0.015, 0.02, 0, J], [0.2, 0.124, 0.051 * (arm ? 1.12 : 1), 0.017, 0.025, 0, J, 2.2], [0.24, 0.122, 0.0445, 0.014, 0.019, 0, J, 2.2], [0.275, 0.118, 0.031, 0.01, 0.013, 0, J], [0.302, 0.116, 0.015, 0.006, 0.007, 0, J]], C.belly));
        sk.section('look');
        T.eye(U, 2.2, 58, 0.0082, { col: K.eyeC != null ? C.eye : '#e0b040', rim: dark, long: 1.2, pupil: '#120a08' });
        for (const s of [1, -1]) {
            T.tube([[s * 0.034, 0.154, 0.2, 0.003], [s * 0.035, 0.1575, 0.225, 0.0068], [s * 0.031, 0.1535, 0.247, 0.0062], [s * 0.022, 0.146, 0.27, 0.002]], H, arm ? dark : fur, { seg: 5 });
            T.leaf([v3(s * 0.009, 0.133, 0.303), v3(s * 0.014, 0.131, 0.301), v3(s * 0.012, 0.127, 0.305)], H, dark, 0.003);
            if (arm) for (const [x, y, z] of [[0.052, 0.137, 0.185], [0.045, 0.15, 0.18], [0.026, 0.16, 0.175]]) T.tube([[s * x, y, z, 0.009], [s * x * 1.25, y + 0.006, z - 0.026, 0.001]], H, dark, { seg: 4 });   /* horns behind the cheeks */
        }
        sk.section('scutes');
        if (arm) for (const s of [1, -1]) { for (const [a, k0, k1] of [[14, 2.4, 9.6], [42, 5, 9.2], [70, 5.4, 8.8]]) for (let k = k0; k < k1; k += 0.42) scute(sk, T, R, k, s * a, 0.019, 0.0125, 0.0125, (Math.round(k * 10) + a) % 7 === 0 ? '#5a2418' : dark); for (let k = 1.2; k < 5; k += 0.4) scute(sk, T, R, k, s * 72, 0.015, 0.007, 0.014, dark); }
        else for (let k = 3; k < 10.6; k += 0.3) scute(sk, T, R, k, 0, 0.013, 0.004, 0.007 + 0.013 * Math.max(0, (k - 5) / 5.6), dark);
        sk.section('limbs');
        const F = parts.legs.filter(l => l.front), Hd = parts.legs.filter(l => !l.front);
        T.legs(Hd, body, [[0.03, 0.098, -0.135, 0.022, 0.026], [0.08, 0.106, -0.115, 0.0225 * g, 0.027], [0.12, 0.104, -0.097, 0.017 * g, 0.02], [0.128, 0.085, -0.098, 0.0135 * g, 0.015], [0.128, 0.035, -0.135, 0.0095 * g, 0.01], [0.13, 0.011, -0.132, 0.01, 0.01], [0.132, 0.007, -0.112, 0.012, 0.007]], 3, fur);
        T.legs(F, body, [[0.03, 0.1, 0.095, 0.018, 0.022], [0.075, 0.105, 0.088, 0.0175 * g, 0.021], [0.113, 0.098, 0.077, 0.0135 * g, 0.016], [0.12, 0.078, 0.078, 0.011 * g, 0.0125], [0.122, 0.033, 0.1, 0.008 * g, 0.009], [0.123, 0.01, 0.104, 0.009, 0.009], [0.125, 0.0065, 0.12, 0.0105, 0.0065]], 3, fur);
        for (const L of Hd) toes(T, L, [0.132, 0.007, -0.115], [-0.35, 0.05, 0.45, 0.85, 1.3], 0.052, 0.0042, fur, claw);
        for (const L of F) toes(T, L, [0.125, 0.0065, 0.118], [-0.5, -0.05, 0.4, 0.85, 1.3], 0.04, 0.0038, fur, claw);
    },
    mark(C, K) { const dark = mix(C.fur, '#1a0c08', 0.5), light = mix(C.fur, '#ffd070', 0.5), gum = '#c8605a'; return (s, c, n) => {
        if (s === 'jaw') return n.y > 0.85 ? gum : null;
        if (s === 'skull') return n.y < -0.8 ? gum : null;
        if (s !== 'hide') return null;
        if (n.y < -0.35) return C.belly;
        if (K?.armour) return n.y < 0.45 && c.z > -0.2 && c.z < 0.14 ? '#d8541e' : null;   /* embers along the flanks, between the scales */
        if (c.z < -0.2) return Math.floor(c.z * 26 + 60) % 2 ? dark : null;   /* a ringed tail */
        return n.y < 0.5 && n.y > -0.2 ? light : null; }; },
};

// ---------- the cow (cow_reference.jpg): a long square barrel on short legs, hip bones, a heavy dewlap, a broad head to a wide
// pink muzzle, ears out to the sides, short horns, an udder; great dark patches ----------
export const cow = {
    h: 1.0, graze: 0.95,
    joints(root, p) { setJoint(root, p.head, 0, 1.12, 0.62); setJoint(root, p.tail, 0, 1.3, -0.8); legJoints(root, p.legs.filter(l => l.front), [0.185, 0.88, 0.44], [0.18, 0.42, 0.45]); legJoints(root, p.legs.filter(l => !l.front), [0.2, 0.95, -0.56], [0.185, 0.46, -0.64]); },
    build(sk, d, C) {
        const { body, parts } = d, { head, tail } = parts, T = tools(sk, C.u, 14), fur = C.fur, pink = '#e2a890', hoof = '#2a201c';
        const R = rows([
            [-0.815, 1.13, 0.09, 0.12, 0.14], [-0.77, 1.11, 0.21, 0.215, 0.26, 0, 0, 2.5], [-0.6, 1.07, 0.275, 0.305, 0.34, 0, 0, 2.8], [-0.45, 1.05, 0.28, 0.315, 0.37, 0, 0, 2.7], [-0.25, 1.03, 0.3, 0.32, 0.4, 0, 0, 2.4],
            [0, 1.02, 0.325, 0.33, 0.42, 0, 0, 2.3], [0.22, 1.02, 0.315, 0.345, 0.41, 0, 0, 2.3], [0.42, 1.04, 0.265, 0.355, 0.41, 0, 0, 2.3], [0.6, 1.07, 0.205, 0.31, 0.4, 8, 0.2, 2.2], [0.74, 1.15, 0.145, 0.225, 0.33, 22, 0.65], [0.87, 1.25, 0.118, 0.165, 0.2, 24, 1],
            [0.965, 1.345, 0.138, 0.13, 0.15, 0, 1, 2.4], [1.055, 1.325, 0.15, 0.115, 0.15, -30, 1, 2.6], [1.15, 1.25, 0.118, 0.1, 0.13, -36, 1, 2.5], [1.24, 1.175, 0.098, 0.085, 0.1, -36, 1, 2.4],
            [1.31, 1.115, 0.115, 0.088, 0.098, -34, 1, 2.4, pink], [1.365, 1.07, 0.105, 0.07, 0.08, -34, 1, 2.4, pink], [1.38, 1.055, 0.06, 0.04, 0.045, -34, 1, 2, pink],
        ], body, head, fur);
        sk.section('torso'); T.spine(R);
        sk.section('face');
        T.eye(R, 12.3, 72, 0.022, { long: 1.35 });
        for (const s of [1, -1]) {
            T.leaf([v3(s * 0.12, 1.42, 0.98), v3(s * 0.13, 1.355, 0.98), v3(s * 0.23, 1.325, 0.965), v3(s * 0.34, 1.35, 0.95), v3(s * 0.33, 1.42, 0.95), v3(s * 0.22, 1.45, 0.965)], [[head, 1]], C.patch, 0.03, pink, v3(0, 0, 1));
            T.tube([[s * 0.075, 1.455, 0.965, 0.032], [s * 0.135, 1.51, 0.97, 0.026], [s * 0.165, 1.575, 0.99, 0.017], [s * 0.15, 1.64, 1.015, 0.004]], [[head, 1]], '#e0d2ac', { seg: 6 });
            const n = T.surf(R, 15.9, 52 * s), up = v3(0, 0.55, 0.45).normalize(); T.leaf([[-1, -1], [1, -0.6], [1, 0.7], [-0.6, 1]].map(([a, b]) => n.p.clone().addScaledVector(v3(1, 0, 0), a * 0.013).addScaledVector(up, b * 0.013).addScaledVector(n.n, 0.004)), [[head, 1]], '#6a3a34', 0.008);   /* a nostril */
        }
        T.tube([[0, 1.475, 0.96, 0.05, 0.03], [0, 1.44, 1.06, 0.045, 0.025], [0, 1.385, 1.115, 0.012]], [[head, 1]], C.patch, { seg: 5 });   /* the forelock */
        sk.section('patches');   // (ring along the body, degrees round it from the back, half length in rings, half width in degrees)
        for (const [k, a, rk, rd, sd] of [[2.6, 48, 1.35, 40, 0.4], [5.3, 84, 0.75, 27, 2.1], [7.1, 28, 0.85, 30, 4.4], [2.2, -78, 1.1, 34, 3.2], [4.9, -42, 1.1, 34, 5.3], [7.5, -76, 0.75, 27, 1.2]]) T.patch(R, k, a, rk, rd, C.patch, sd);
        sk.section('udder');
        T.tube([[0, 0.76, -0.38, 0.13, 0.17], [0, 0.63, -0.38, 0.125, 0.15], [0, 0.565, -0.375, 0.08, 0.09]], [[body, 1]], pink, { seg: 8 });
        for (const s of [1, -1]) for (const z of [-0.43, -0.32]) T.tube([[s * 0.055, 0.59, z, 0.018], [s * 0.06, 0.52, z, 0.012]], [[body, 1]], '#d08a78', { seg: 4 });
        sk.section('legs');
        T.legs(parts.legs.filter(l => !l.front), body, [[0.15, 1.17, -0.56, 0.08, 0.17], [0.205, 0.98, -0.57, 0.105, 0.215], [0.21, 0.79, -0.52, 0.09, 0.165], [0.2, 0.6, -0.58, 0.063, 0.095], [0.185, 0.46, -0.64, 0.052, 0.074], [0.18, 0.27, -0.615, 0.044, 0.052], [0.18, 0.13, -0.605, 0.054, 0.06, hoof], [0.18, 0.07, -0.59, 0.056, 0.07, hoof], [0.18, 0, -0.565, 0.064, 0.088, hoof]], 4, fur);
        T.legs(parts.legs.filter(l => l.front), body, [[0.14, 1.12, 0.45, 0.07, 0.15], [0.2, 0.92, 0.46, 0.09, 0.16], [0.19, 0.72, 0.42, 0.07, 0.1], [0.182, 0.55, 0.44, 0.056, 0.068], [0.18, 0.42, 0.455, 0.056, 0.064], [0.18, 0.24, 0.445, 0.043, 0.049], [0.18, 0.13, 0.45, 0.053, 0.058, hoof], [0.18, 0.07, 0.465, 0.055, 0.067, hoof], [0.18, 0, 0.485, 0.063, 0.084, hoof]], 4, fur);
        sk.section('tail');
        T.tube([[0, 1.32, -0.79, 0.032], [0, 1.18, -0.87, 0.024], [0, 0.9, -0.88, 0.018], [0, 0.72, -0.87, 0.02], [0, 0.6, -0.865, 0.045, 0.045, C.patch], [0, 0.44, -0.86, 0.006, 0.006, C.patch]], [[tail, 1]], fur);
    },
    // the sides of the face dark, a white blaze between
    mark(C) {
        return (s, c) => (s === 'torso' && c.z > 0.9 && Math.abs(c.x) > 0.06 && c.z < 1.2 && c.y > 1.18 ? C.patch : null);
    },
};

// ---------- the rabbit: crouched on long hind feet under big round haunches, the back arched, a round head with its eyes at
// the sides, long ears laid a little back, a white scut ----------
export const rabbit = {
    h: 0.22, graze: 0.35, hop: true,
    joints(root, p) { setJoint(root, p.head, 0, 0.165, 0.1); setJoint(root, p.tail, 0, 0.13, -0.185); legJoints(root, p.legs.filter(l => l.front), [0.038, 0.11, 0.08], [0.036, 0.045, 0.085]); legJoints(root, p.legs.filter(l => !l.front), [0.065, 0.13, -0.09], [0.072, 0.028, -0.135]); },
    build(sk, d, C) {
        const { body, parts } = d, { head, tail } = parts, T = tools(sk, C.u), fur = C.fur, foot = mix(fur, C.belly, 0.4);
        const R = rows([
            [-0.2, 0.115, 0.022, 0.025, 0.03], [-0.18, 0.118, 0.058, 0.06, 0.068], [-0.125, 0.13, 0.084, 0.095, 0.092], [-0.06, 0.135, 0.09, 0.108, 0.095], [0.01, 0.133, 0.083, 0.095, 0.088],
            [0.07, 0.135, 0.068, 0.075, 0.075, 12], [0.112, 0.16, 0.05, 0.056, 0.06, 35, 0.5], [0.135, 0.195, 0.046, 0.052, 0.05, 20, 1], [0.17, 0.208, 0.051, 0.05, 0.05, -4, 1], [0.205, 0.202, 0.045, 0.044, 0.044, -12, 1],
            [0.238, 0.19, 0.031, 0.029, 0.032, -14, 1], [0.254, 0.184, 0.019, 0.016, 0.02, -14, 1], [0.261, 0.183, 0.009, 0.008, 0.008, -14, 1, 2, '#c88880'],
        ], body, head, fur);
        sk.section('torso'); T.spine(R);
        sk.section('face');
        T.eye(R, 8.75, 66, 0.0115, { col: C.eye, rim: mix(fur, C.belly, 0.35), long: 1.15 });
        for (const s of [1, -1]) T.leaf([v3(s * 0.012, 0.245, 0.166), v3(s * 0.032, 0.24, 0.142), v3(s * 0.053, 0.305, 0.102), v3(s * 0.053, 0.36, 0.076), v3(s * 0.044, 0.395, 0.076), v3(s * 0.026, 0.362, 0.108), v3(s * 0.014, 0.3, 0.136)], [[head, 1]], fur, 0.011, '#d8a498', v3(s * 0.9, 0, 1));
        sk.section('legs');
        const hind = parts.legs.filter(l => !l.front);
        T.legs(hind, body, [[0.045, 0.165, -0.09, 0.03, 0.045], [0.068, 0.135, -0.095, 0.036, 0.075], [0.076, 0.085, -0.075, 0.032, 0.066], [0.074, 0.045, -0.1, 0.02, 0.036], [0.072, 0.02, -0.135, 0.014, 0.02]], 4, fur);
        for (const L of hind) { const s = L.at.x; T.tube([[s * 0.072, 0.018, -0.145, 0.014, 0.012], [s * 0.074, 0.017, -0.09, 0.017, 0.014], [s * 0.076, 0.014, -0.03, 0.019, 0.012], [s * 0.076, 0.01, -0.012, 0.01, 0.007]], [[L.low, 1]], foot); }   /* the long foot, flat on the ground */
        T.legs(parts.legs.filter(l => l.front), body, [[0.03, 0.14, 0.07, 0.02, 0.035], [0.04, 0.1, 0.08, 0.02, 0.03], [0.037, 0.045, 0.083, 0.012, 0.014], [0.036, 0.014, 0.088, 0.012, 0.014, foot], [0.036, 0.006, 0.104, 0.013, 0.009, foot]], 2, fur, 6);
        sk.section('tail');
        T.tube([[0, 0.125, -0.182, 0.018], [0, 0.14, -0.205, 0.034], [0, 0.155, -0.225, 0.026], [0, 0.165, -0.237, 0.006]], [[tail, 1]], C.belly);
    },
    mark(C) { const nape = mix(C.fur, '#b0703c', 0.35); return (s, c, n) => (s === 'torso' && n.y < -0.45 && (c.y < 0.09 || c.z > 0.13) ? C.belly : s === 'torso' && c.z > 0.08 && c.z < 0.15 && c.y > 0.19 ? nape : null); },
};

// ---------- a bird (crow_reference.jpg): a sleek body leaning up from the tail to the breast, the head running into it without
// a neck to see, a strong beak; wings of two joints, an arm and a hand of feathers, that fold along its back and open to fly;
// a feathered thigh, a thin leg, three toes ahead and one behind ----------
const FOLD_L = { x: v3(-0.1, -0.24, -1), y: v3(0.92, 0.38, 0) }, WQ = {};
function wingQ(s, open) {   // the wing's shoulder turned: 0 laid along the back, 1 straight out
    const q = WQ[s] ??= (() => { const x = FOLD_L.x.clone().normalize(); if (s < 0) x.set(-x.x, x.y, x.z).negate(); const y = v3(s * FOLD_L.y.x, FOLD_L.y.y, 0); y.addScaledVector(x, -y.dot(x)).normalize(); const z = x.clone().cross(y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); })();
    return new THREE.Quaternion().copy(q).slerp(new THREE.Quaternion(), open);
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion();
// open 0…1 (folded … spread), beat: the arm's angle (+ up), hand: the outer wing's own bend, back: swept back
export function poseWing(p, s, open, beat = 0, hand = 0, back = 0) {
    const w = s > 0 ? p.wingL : p.wingR, t = s > 0 ? p.tipL : p.tipR; if (!w || !t) return;
    w.quaternion.copy(wingQ(s, open)); if (open > 0.02) w.quaternion.multiply(_q.setFromEuler(_e.set(0, s * back * open, s * beat * open)));
    w.scale.set(0.8 + 0.2 * open, 1, 0.66 + 0.34 * open); w.position.copy(w.userData.at ??= w.position.clone()); w.position.y -= (1 - open) * 0.04 * (w.userData.u ?? 1); w.position.x += s * (1 - open) * 0.024 * (w.userData.u ?? 1); t.scale.set(1, 1, 0.22 + 0.78 * open);   /* (folded: the hand's feathers close on one another, the wing hangs lower on the flank) */
    t.rotation.set(0, s * (0.12 * (1 - open) + back * 0.6 * open), s * hand * open);
}
export const bird = {
    h: 0.24, bird: true,
    joints(root, p, K) {
        const u = K.len / 0.26; for (const [g, s] of [[p.wingL, 1], [p.wingR, -1]]) { g.scale.setScalar(1); g.quaternion.identity(); setJoint(root, g, s * 0.046 * u, 0.205 * u, 0.055 * u); g.userData.at = g.position.clone(); g.userData.u = u; }
        for (const [g, s] of [[p.tipL, 1], [p.tipR, -1]]) { g.rotation.set(0, 0, 0); setJoint(root, g, s * 0.216 * u, 0.205 * u, 0.055 * u); }
        setJoint(root, p.head, 0, 0.215 * u, 0.09 * u); for (const L of p.legs) setJoint(root, L.g, (Math.sign(L.g.position.x) || 1) * 0.03 * u, 0.115 * u, -0.005 * u);
    },
    build(sk, d, C) {
        const { body, parts } = d, { head } = parts, K = d.K, T = tools(sk, C.u, 10), fur = C.fur, beak = C.beak, bk = K.beakK ?? 1, lc = C.leg;
        const R = rows([
            [-0.135, 0.128, 0.022, 0.014, 0.016, 22], [-0.095, 0.138, 0.046, 0.034, 0.042, 22], [-0.035, 0.152, 0.063, 0.054, 0.063, 22], [0.03, 0.175, 0.068, 0.058, 0.07, 27], [0.082, 0.205, 0.054, 0.05, 0.057, 36],
            [0.112, 0.238, 0.039, 0.039, 0.044, 42, 0.6], [0.13, 0.268, 0.037, 0.034, 0.036, 16, 1], [0.158, 0.274, 0.032, 0.028, 0.03, -6, 1], [0.178, 0.27, 0.017, 0.017, 0.018, -8, 1, 2, beak],
            [0.178 + 0.03 * bk, 0.265, 0.0115, 0.0125, 0.012, -12, 1, 2, beak], [0.178 + 0.06 * bk, 0.255, 0.003, 0.003, 0.004, -20, 1, 2, beak],
        ], body, head, fur);
        sk.section('torso'); T.spine(R);
        sk.section('face'); T.eye(R, 7.1, 66, 0.0062, { col: C.eye, long: 1, rim: K.eyeC != null ? null : mix(fur, '#8a8a92', 0.25) });
        if (K.comb != null) T.leaf([v3(0, 0.292, 0.115), v3(0, 0.335, 0.095), v3(0, 0.322, 0.13), v3(0, 0.3, 0.158)], [[head, 1]], C.comb, 0.012);
        sk.section('wings');
        for (const [w, t, s] of [[parts.wingL, parts.tipL, 1], [parts.wingR, parts.tipR, -1]]) {
            const y = 0.205, x = q => s * (0.046 + q), at = (q, z, dy = 0) => v3(x(q), y + dy, 0.055 + z), A = [[w, 1]], B = [[t, 1]], J = [[w, 0.5], [t, 0.5]], up = mix(fur, '#000000', 0.18), lo = mix(fur, '#9aa0b0', 0.12);
            T.leaf([at(-0.02, 0.018), at(0.09, 0.04), at(0.17, 0.028), at(0.17, -0.115), at(0.08, -0.128), at(-0.02, -0.105)], [A, A, J, J, A, A], up, 0.011);   /* the arm and its long feathers */
            T.leaf([at(0, 0.02, 0.006), at(0.09, 0.044, 0.006), at(0.165, 0.032, 0.006), at(0.155, -0.045, 0.006), at(0.02, -0.05, 0.006)], [A, A, J, J, A], lo, 0.013);   /* the coverts, laid over them */
            T.leaf([at(0.17, 0.028), at(0.25, 0.012), at(0.262, -0.085), at(0.17, -0.115)], [J, B, B, J], up, 0.01);   /* the hand */
            for (let i = 0; i < 5; i++) { const a = (8 + i * 17) * RAD, l = [0.19, 0.195, 0.18, 0.155, 0.13][i], q0 = 0.232 + 0.004 * i, z0 = 0.004 - i * 0.02, dx = Math.cos(a), dz = -Math.sin(a), nx = -dz, nz = dx, W = 0.0135; T.leaf([at(q0 + nx * W, z0 + nz * W), at(q0 + dx * l * 0.8 + nx * W, z0 + dz * l * 0.8 + nz * W), at(q0 + dx * l, z0 + dz * l), at(q0 + dx * l * 0.8 - nx * W, z0 + dz * l * 0.8 - nz * W), at(q0 - nx * W, z0 - nz * W)], B, up, 0.006); }   /* the fingers */
        }
        sk.section('legs');
        for (const L of parts.legs) {
            const s = Math.sign(L.g.position.x) || 1, w = [[L.g, 1]], x = s * 0.03;
            sk.tube([[x * 0.8, 0.135, -0.005, 0.026, 0.034, [[body, 1]]], [x, 0.1, 0.0, 0.02, 0.026, w], [x, 0.07, -0.008, 0.008, 0.01, w]].map(([a, b, c, r, rz, W]) => ({ c: T.P(a, b, c), r: r * C.u, rz: rz * C.u, w: W, col: fur })), { seg: 6, cap: true, mat: 'double' });
            T.tube([[x, 0.074, -0.008, 0.0048], [x, 0.01, 0.002, 0.004]], w, lc, { seg: 4 });
            for (const [a, l] of [[-0.45, 0.034], [0, 0.042], [0.45, 0.034], [Math.PI, 0.026]]) T.tube([[x, 0.009, 0.002, 0.0045], [x + Math.sin(a) * l, 0.0045, 0.002 + Math.cos(a) * l, 0.0028]], w, lc, { seg: 3 });
        }
        sk.section('tail');
        for (const [a, l, k] of [[0.2, 0.125, 0], [-0.2, 0.125, 0], [0.09, 0.145, 1], [-0.09, 0.145, 1], [0, 0.15, 2]]) { const y0 = 0.132 + k * 0.004, sn = Math.sin(a), dz = -Math.cos(a), W = 0.0155, q = (t, off, dy = 0) => v3(sn * l * t + off * Math.cos(a), y0 - 0.045 * t + dy, -0.115 + dz * l * t); T.leaf([q(0, -W * 0.8), q(0.85, -W), q(1, 0), q(0.85, W), q(0, W * 0.8)], [[body, 1]], mix(fur, '#000000', 0.18), 0.006); }
    },
    mark(C) { const pale = C.breast ?? mix(C.fur, '#c0c6d4', 0.12); return (s, c, n) => (s === 'torso' && (c.y < 0.17 && c.z > 0.02 || C.breast && n.z > 0.1 && c.z > 0.06 && c.y < 0.262) ? pale : null); },
};
// ---------- the fox's legs and coat (fox_reference.jpg; its head and body stay in creatures.js, as the user sculpted them) ----------
export function foxJoints(root, p, u) { const at = a => a.map(v => v * u); legJoints(root, p.legs.filter(l => l.front), at([0.072, 0.3, 0.16]), at([0.068, 0.15, 0.17])); legJoints(root, p.legs.filter(l => !l.front), at([0.072, 0.32, -0.2]), at([0.066, 0.13, -0.27])); }
export function foxLegs(sk, body, p, u, fur, dark) {
    const T = tools(sk, u);
    T.legs(p.legs.filter(l => !l.front), body, [[0.045, 0.43, -0.2, 0.03, 0.06], [0.076, 0.34, -0.205, 0.042, 0.085], [0.078, 0.245, -0.175, 0.036, 0.062], [0.07, 0.175, -0.225, 0.021, 0.033, dark], [0.066, 0.128, -0.27, 0.0175, 0.023, dark], [0.066, 0.06, -0.257, 0.015, 0.0175, dark], [0.066, 0.025, -0.247, 0.02, 0.026, dark], [0.066, 0, -0.23, 0.022, 0.036, dark]], 4, fur);
    T.legs(p.legs.filter(l => l.front), body, [[0.045, 0.42, 0.15, 0.03, 0.06], [0.076, 0.32, 0.16, 0.037, 0.066], [0.074, 0.23, 0.15, 0.025, 0.036, dark], [0.068, 0.15, 0.168, 0.0195, 0.023, dark], [0.068, 0.06, 0.163, 0.0165, 0.0185, dark], [0.068, 0.025, 0.173, 0.0205, 0.027, dark], [0.068, 0, 0.19, 0.022, 0.036, dark]], 3, fur);
}
export const foxMark = (fur, white, dark) => (s, c, n, was) => {
    if (s === 'face' && c.y > 0.56) return n.z < -0.2 || c.y > 0.68 ? dark : n.z > 0.3 ? white : null;   /* the ears: dark behind, pale within */
    if (s !== 'torso') return null;
    if (c.z > 0.33 && c.z < 0.62 && c.y < 0.455 && n.y < 0.25) return white;   /* the cheeks and the jaw */
    if (c.z > 0.14 && c.y < 0.43 && (n.z > 0.15 || n.y < -0.5)) return white;   /* the bib */
    return null;
};
// ---------- the hen (chicken_reference.jpg): a deep round breast, a neck of hackles rising from it, a comb, a red face and
// wattles, short round wings held on the flanks, a tail standing up behind, strong yellow legs ----------
export const hen = {
    h: 0.24, bird: true,
    joints(root, p, K) {
        const u = K.len / 0.26; for (const [g, s] of [[p.wingL, 1], [p.wingR, -1]]) { g.scale.setScalar(1); g.quaternion.identity(); setJoint(root, g, s * 0.076 * u, 0.232 * u, 0.075 * u); g.userData.at = g.position.clone(); g.userData.u = u; }
        for (const [g, s] of [[p.tipL, 1], [p.tipR, -1]]) { g.rotation.set(0, 0, 0); setJoint(root, g, s * 0.196 * u, 0.232 * u, 0.075 * u); }
        setJoint(root, p.head, 0, 0.255 * u, 0.1 * u); for (const L of p.legs) setJoint(root, L.g, (Math.sign(L.g.position.x) || 1) * 0.042 * u, 0.125 * u, 0);
    },
    build(sk, d, C) {
        const { body, parts } = d, { head } = parts, T = tools(sk, C.u, 12), fur = C.fur, lo = mix(fur, '#3a1a08', 0.35), hi = mix(fur, '#e0a060', 0.25), red = C.comb ?? '#c82a2a';
        const R = rows([
            [-0.135, 0.232, 0.02, 0.02, 0.024], [-0.108, 0.212, 0.056, 0.05, 0.062], [-0.055, 0.198, 0.086, 0.078, 0.09], [0.015, 0.19, 0.098, 0.085, 0.1], [0.078, 0.205, 0.086, 0.082, 0.098, 16],
            [0.112, 0.24, 0.064, 0.06, 0.072, 44, 0.3], [0.128, 0.285, 0.047, 0.046, 0.046, 66, 0.8], [0.138, 0.328, 0.037, 0.036, 0.033, 60, 1], [0.153, 0.357, 0.031, 0.027, 0.032, 20, 1], [0.178, 0.361, 0.023, 0.02, 0.025, -5, 1],
            [0.19, 0.357, 0.011, 0.011, 0.012, -10, 1, 2, C.beak], [0.219, 0.346, 0.003, 0.003, 0.003, -20, 1, 2, C.beak],
        ], body, head, fur);
        sk.section('torso'); T.spine(R);
        sk.section('face'); T.eye(R, 8.45, 74, 0.0058, { col: C.eye, long: 1 });
        T.leaf([v3(0, 0.375, 0.178), v3(0, 0.408, 0.18), v3(0, 0.398, 0.166), v3(0, 0.428, 0.158), v3(0, 0.408, 0.147), v3(0, 0.425, 0.13), v3(0, 0.388, 0.128), v3(0, 0.372, 0.145)], [[head, 1]], red, 0.011);   /* the comb */
        for (const s of [1, -1]) T.leaf([v3(s * 0.009, 0.345, 0.182), v3(s * 0.012, 0.343, 0.164), v3(s * 0.014, 0.318, 0.163), v3(s * 0.012, 0.305, 0.174), v3(s * 0.009, 0.318, 0.186)], [[head, 1]], red, 0.009);   /* the wattles */
        sk.section('wings');
        for (const [w, t, s] of [[parts.wingL, parts.tipL, 1], [parts.wingR, parts.tipR, -1]]) {
            const at = (q, z, dy = 0) => v3(s * (0.076 + q), 0.232 + dy, 0.075 + z), A = [[w, 1]], B = [[t, 1]], J = [[w, 0.5], [t, 0.5]];
            T.leaf([at(-0.02, 0.02), at(0.07, 0.034), at(0.12, 0.022), at(0.12, -0.12), at(0.06, -0.135), at(-0.02, -0.11)], [A, A, J, J, A, A], mix(fur, '#3a1a08', 0.18), 0.014);
            T.leaf([at(0, 0.02, 0.008), at(0.07, 0.036, 0.008), at(0.115, 0.024, 0.008), at(0.105, -0.05, 0.008), at(0.02, -0.055, 0.008)], [A, A, J, J, A], hi, 0.015);
            for (const [z0, l] of [[0.012, 0.085], [-0.03, 0.09], [-0.072, 0.075]]) T.leaf([at(0.115, z0 + 0.012), at(0.115 + l * 0.7, z0 + 0.004), at(0.115 + l, z0 - 0.022), at(0.115 + l * 0.7, z0 - 0.042), at(0.115, z0 - 0.045)], [J, B, B, B, J], lo, 0.009);
        }
        sk.section('legs');
        for (const L of parts.legs) {
            const s = Math.sign(L.g.position.x) || 1, w = [[L.g, 1]], x = s * 0.042;
            sk.tube([[x * 0.9, 0.165, -0.005, 0.036, 0.048, [[body, 1]]], [x, 0.115, 0.0, 0.029, 0.036, w], [x, 0.076, -0.006, 0.012, 0.014, w]].map(([a, b, c, r, rz, W]) => ({ c: T.P(a, b, c), r: r * C.u, rz: rz * C.u, w: W, col: fur })), { seg: 7, cap: true, mat: 'double' });
            T.tube([[x, 0.08, -0.006, 0.0075], [x, 0.012, 0.004, 0.0065]], w, C.leg, { seg: 5 });
            for (const [a, l] of [[-0.5, 0.042], [0, 0.05], [0.5, 0.042], [Math.PI, 0.026]]) T.tube([[x, 0.011, 0.004, 0.0065], [x + Math.sin(a) * l, 0.005, 0.004 + Math.cos(a) * l, 0.0035]], w, C.leg, { seg: 4 });
        }
        sk.section('tail');
        for (const [x, k, col] of [[0, 1, lo], [0.02, 0.88, fur], [-0.02, 0.88, fur], [0.036, 0.7, lo], [-0.036, 0.7, lo]]) { const q = (z, y) => v3(x * (0.6 + (y - 0.2) * 3), 0.21 + (y - 0.21) * k, -0.085 + (z + 0.085) * k); T.leaf([q(-0.07, 0.262), q(-0.115, 0.315), q(-0.16, 0.385), q(-0.182, 0.37), q(-0.188, 0.31), q(-0.165, 0.245), q(-0.115, 0.205)], [[body, 1]], col, 0.013); }
    },
    // the hackles paler round the neck, the red face, the breast shaded under
    mark(C) { const red = C.comb ?? '#c82a2a', hi = mix(C.fur, '#e0a060', 0.3), lo = mix(C.fur, '#3a1a08', 0.2); return (s, c, n) => (s !== 'torso' ? null : c.z > 0.152 && c.z < 0.186 && c.y > 0.335 && c.y < 0.375 && Math.abs(c.x) > 0.01 ? red : c.y > 0.245 && c.z > 0.09 && c.z < 0.186 ? hi : n.y < -0.55 ? lo : null); },
};
export const SHAPES = { boar, cow, rabbit, bird, hen, pig, croc, lizard };

// The markings, face by face (both halves of a square together, so an edge breaks along the faces, never in a zigzag):
// fn(section, middle, normal) → a colour or null; the middle in the drawing's own metres.
export function markCoat(mesh, u, fn) {
    const g = mesh.geometry, pos = g.attributes.position, col = g.attributes.color, base = g.attributes.colorBase, keys = mesh.userData.editKeys, pts = mesh.userData.points, a = v3(), b = v3(), c = v3(), m = v3(), n = v3(), C = new THREE.Color();
    if (base) col.copy(base);
    const sec = f => (pts.get(keys[f])?.t ?? '').split('.')[0], same = (f, h) => { let k = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (keys[f + i] === keys[h + j]) k++; return k === 2; };
    const plain = f => [col.getX(f), col.getY(f), col.getZ(f)].join();
    for (let f = 0; f + 2 < pos.count;) {
        const s = sec(f), two = f + 5 < pos.count && sec(f + 3) === s && same(f, f + 3) && plain(f) === plain(f + 3), e = f + (two ? 6 : 3); m.set(0, 0, 0); n.set(0, 0, 0);
        for (let i = f; i < e; i += 3) { a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2); m.add(a).add(b).add(c); n.add(b.sub(a).cross(c.sub(a))); }
        const to = fn(s, m.multiplyScalar(1 / ((e - f) * u)), n.normalize(), plain(f)); if (to) { C.set(to); for (let i = f; i < e; i++) col.setXYZ(i, C.r, C.g, C.b); }
        f = e;
    }
    col.needsUpdate = true; if (base) base.copy(col);
}
