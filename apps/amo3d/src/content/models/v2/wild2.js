// The rest of the animals, each with its own anatomy (2026-12-28, the user: "do all the animals you can"): drawn like wild.js,
// in metres on the ground (x side, y up, z ahead), after the user's sheets where there is one (docs/3d/ANIMALS_REWORK.md).
import * as THREE from 'three';
import { tools, mix, setJoint, rows, legJoints, deer, hen, toes } from './wild.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const front = p => p.legs.filter(l => l.front), hind = p => p.legs.filter(l => !l.front);
const joints4 = (head, tail, f, h) => (root, p) => { setJoint(root, p.head, 0, ...head); if (p.tail) setJoint(root, p.tail, 0, ...tail); legJoints(root, front(p), ...f); legJoints(root, hind(p), ...h); };
// fleece: lumps on a body ring, the same left and right (n: which ring, a: how deep)
const lump = (R, a, from = 0, to = R.length) => { R.forEach((r, i) => { if (i >= from && i < to) r.b = j => { const q = Math.min(j, 14 - j); return 1 + a * (Math.sin(i * 2.05 + q * 2.4) + 0.55 * Math.sin(i * 1.1 - q * 1.6 + 1)); }; }); return R; };
// a small dark mark on the head (a nostril), at ring k, deg round it
const spot = (T, R, k, deg, r, w, col) => { for (const s of [1, -1]) { const q = T.surf(R, k, deg * s), side = q.n.clone().cross(q.t1).normalize(); T.leaf([[-1, -0.7], [1, -0.7], [1, 0.7], [-1, 0.7]].map(([a, b]) => q.p.clone().addScaledVector(q.t1, a * r).addScaledVector(side, b * r).addScaledVector(q.n, r * 0.15)), w, col, r * 0.5); } };
// a round ear, cupped forward: its middle, how big, turned out by `out`
function roundEar(T, head, s, [x, y, z], r, col, inner, tilt = 0.25) { const n = 9, P = Array.from({ length: n }, (_, i) => { const a = (-0.62 + 1.24 * i / (n - 1)) * Math.PI, X = Math.sin(a) * r, Y = Math.cos(a) * r; return v3(s * (x + X), y + Y, z - Math.max(0, X) * 0.45 - Y * tilt); }); T.leaf(P, [[head, 1]], col, r * 0.38, inner, v3(s * 0.25, 0, 1)); }
// a paw: round toes at the front of a foot; claws: their length (0: none)
function paw(T, L, [x, z], wid, r, n, col, claw = 0, clawC = '#3a3632') { const s = L.at.x; for (let i = 0; i < n; i++) { const f = n > 1 ? i / (n - 1) * 2 - 1 : 0, X = s * x + f * wid, Z = z - Math.abs(f) * r * 0.7; T.tube([[X, r * 0.85, Z - r * 1.6, r * 0.8], [X, r * 0.9, Z, r, r * 0.95], [X, r * 0.7, Z + r * 0.85, r * 0.62, r * 0.6]], [[L.low, 1]], col, { seg: 6 }); if (claw) T.tube([[X, r * 0.95, Z + r * 0.5, r * 0.34], [X, r * 0.7, Z + r * 0.5 + claw * 0.6, r * 0.26], [X, r * 0.12, Z + r * 0.5 + claw, r * 0.05]], [[L.low, 1]], clawC, { seg: 4 }); } }

// ---------- the sheep (sheep_reference.jpg): a great round fleece on short thin legs, a wool cap, a long grey face ----------
export const sheep = {
    h: 0.62, graze: 0.95,
    joints: joints4([0.58, 0.37], [0.55, -0.47], [[0.12, 0.4, 0.23], [0.115, 0.21, 0.245]], [[0.125, 0.42, -0.3], [0.115, 0.22, -0.36]]),
    build(sk, d, C) {
        const { body, parts } = d, { head, tail } = parts, T = tools(sk, C.u, 14), wool = C.fur, face = C.head, hoof = '#2e2826';
        const R = lump(rows([
            [-0.515, 0.47, 0.07, 0.08, 0.09], [-0.475, 0.468, 0.17, 0.165, 0.185], [-0.38, 0.465, 0.235, 0.222, 0.245], [-0.25, 0.465, 0.262, 0.24, 0.268], [-0.11, 0.462, 0.268, 0.242, 0.272], [0.03, 0.462, 0.27, 0.242, 0.272],
            [0.16, 0.468, 0.258, 0.24, 0.27], [0.27, 0.49, 0.225, 0.232, 0.255, 10], [0.35, 0.55, 0.178, 0.195, 0.215, 30, 0.3], [0.405, 0.625, 0.14, 0.155, 0.16, 32, 0.9], [0.455, 0.685, 0.122, 0.12, 0.125, 5, 1], [0.495, 0.69, 0.098, 0.095, 0.1, -20, 1],
            [0.505, 0.675, 0.078, 0.07, 0.09, -26, 1, 2.2, face], [0.56, 0.645, 0.072, 0.066, 0.084, -28, 1, 2.3, face], [0.62, 0.606, 0.056, 0.05, 0.064, -30, 1, 2.3, face], [0.665, 0.578, 0.045, 0.038, 0.047, -30, 1, 2.2, face], [0.69, 0.562, 0.028, 0.022, 0.026, -30, 1, 2, face],
        ], body, head, wool), 0.06, 1, 11);
        sk.section('torso'); T.spine(R);
        sk.section('face');
        T.eye(R, 13.1, 66, 0.0125, { col: C.eye, rim: mix(face, '#2a2422', 0.4), long: 1.35 }); spot(T, R, 15.2, 48, 0.008, [[head, 1]], '#3a302c');
        for (const s of [1, -1]) T.leaf([v3(s * 0.085, 0.725, 0.47), v3(s * 0.095, 0.68, 0.475), v3(s * 0.165, 0.655, 0.455), v3(s * 0.235, 0.665, 0.435), v3(s * 0.2, 0.715, 0.44), v3(s * 0.14, 0.735, 0.455)], [[head, 1]], face, 0.02, mix(face, '#c89a90', 0.4), v3(0, -0.2, 1));
        sk.section('fleece');   // the sheet's curls: rows of soft clumps all over the fleece, each a little different
        for (let k = 0; k < 10; k++) for (let i = 0; i < 4; i++) for (const s of [1, -1]) {
            const h = Math.sin(k * 12.99 + i * 78.2) * 43758.5, q = h - Math.floor(h), at = T.surf(R, 1.05 + k * 0.98 + (i % 2) * 0.45, s * (14 + i * 33 + (k % 2) * 15 + q * 8)), r = 0.062 + q * 0.016, c = mix(wool, '#cfc4b0', q * 0.22);
            T.tube([[-0.02, 1], [0.017, 0.84], [0.031, 0.4]].map(([d, m]) => [...at.p.clone().addScaledVector(at.n, d).toArray(), r * m]), at.w, c, { seg: 6 });
        }
        sk.section('wool');   // tufts on the brow and cheeks, the haunches and shoulders
        for (const [x, y, z, r] of [[0, 0.79, 0.47, 0.062], [0.06, 0.775, 0.455, 0.052], [-0.06, 0.775, 0.455, 0.052], [0.096, 0.7, 0.42, 0.06], [-0.096, 0.7, 0.42, 0.06]]) T.tube([[x, y, z - r, r * 0.45], [x, y, z - r * 0.4, r * 0.95], [x, y - 0.004, z + r * 0.35, r * 0.85], [x, y - 0.012, z + r * 0.85, r * 0.3]], [[head, 1]], wool, { seg: 7 });
        sk.section('legs');
        T.legs(hind(parts), body, [[0.09, 0.52, -0.3, 0.07, 0.11, wool], [0.168, 0.43, -0.31, 0.112, 0.165, wool], [0.16, 0.315, -0.3, 0.098, 0.135, wool], [0.125, 0.255, -0.335, 0.05, 0.066, wool], [0.115, 0.22, -0.36, 0.031, 0.038], [0.115, 0.11, -0.345, 0.025, 0.028], [0.115, 0.045, -0.338, 0.031, 0.035, hoof], [0.115, 0, -0.32, 0.035, 0.046, hoof]], 4, face);
        T.legs(front(parts), body, [[0.09, 0.5, 0.22, 0.06, 0.1, wool], [0.165, 0.4, 0.23, 0.098, 0.125, wool], [0.15, 0.3, 0.235, 0.078, 0.092, wool], [0.115, 0.225, 0.243, 0.032, 0.036], [0.115, 0.11, 0.24, 0.025, 0.027], [0.115, 0.045, 0.248, 0.031, 0.034, hoof], [0.115, 0, 0.264, 0.035, 0.045, hoof]], 3, face);
        sk.section('tail');
        T.tube([[0, 0.575, -0.48, 0.035], [0, 0.5, -0.525, 0.055, 0.045], [0, 0.4, -0.53, 0.05, 0.04], [0, 0.33, -0.515, 0.015]], [[tail, 1]], mix(wool, '#a89c88', 0.12), { seg: 7 });
    },
    mark(C) { const lo = mix(C.fur, '#a89c88', 0.35); return (s, c, n) => (s === 'torso' && n.y < -0.6 && c.z < 0.46 ? lo : null); },
};

// ---------- the goat (goat_reference.jpg): a lean angular body, a deep chest, a straight-faced wedge of a head carried up, ribbed
// horns sweeping back, a beard, a tail flicked up ----------
export const goat = {
    h: 0.62, graze: 0.9,
    joints: joints4([0.58, 0.34], [0.59, -0.36], [[0.105, 0.47, 0.2], [0.095, 0.24, 0.205]], [[0.105, 0.48, -0.25], [0.095, 0.21, -0.315]]),
    build(sk, d, C) {
        const { body, parts } = d, { head, tail } = parts, T = tools(sk, C.u, 12), fur = C.fur, leg = C.leg, hoof = '#463c34', hc = C.horn, hd = mix(hc, '#2a2420', 0.45);
        const R = rows([
            [-0.385, 0.525, 0.03, 0.045, 0.06], [-0.36, 0.52, 0.092, 0.092, 0.125], [-0.26, 0.503, 0.13, 0.12, 0.165], [-0.1, 0.48, 0.142, 0.132, 0.17], [0.06, 0.475, 0.146, 0.14, 0.188], [0.2, 0.485, 0.133, 0.152, 0.195],
            [0.285, 0.525, 0.108, 0.132, 0.17, 25, 0.1], [0.342, 0.6, 0.08, 0.096, 0.115, 45, 0.55], [0.378, 0.675, 0.063, 0.074, 0.08, 40, 1], [0.415, 0.72, 0.065, 0.056, 0.072, 5, 1], [0.47, 0.7, 0.064, 0.056, 0.073, -24, 1, 2.2], [0.54, 0.645, 0.047, 0.042, 0.054, -32, 1, 2.3],
            [0.605, 0.595, 0.038, 0.032, 0.04, -32, 1, 2.2], [0.632, 0.576, 0.03, 0.024, 0.029, -32, 1], [0.644, 0.567, 0.013, 0.012, 0.012, -32, 1, 2, '#8a746a'],
        ], body, head, fur);
        sk.section('torso'); T.spine(R);
        sk.section('face');
        T.eye(R, 10.15, 62, 0.0125, { col: C.eye, rim: mix(fur, '#6a5844', 0.4), long: 1.35 }); spot(T, R, 12.9, 40, 0.007, [[head, 1]], '#5a463e');
        for (const s of [1, -1]) {
            T.leaf([v3(s * 0.05, 0.745, 0.42), v3(s * 0.062, 0.705, 0.42), v3(s * 0.13, 0.68, 0.395), v3(s * 0.195, 0.69, 0.375), v3(s * 0.165, 0.735, 0.385), v3(s * 0.1, 0.752, 0.4)], [[head, 1]], fur, 0.014, '#c8a898', v3(0, -0.1, 1));
            const H = [[0.026, 0.755, 0.425, 0.024], [0.034, 0.815, 0.405, 0.0225], [0.044, 0.868, 0.365, 0.0205], [0.056, 0.9, 0.31, 0.018], [0.07, 0.905, 0.25, 0.015], [0.082, 0.885, 0.195, 0.011], [0.09, 0.85, 0.155, 0.003]], P = [];
            for (let i = 0; i < H.length - 1; i++) for (const [f, r, c] of [[0, 1.06, hc], [0.55, 1.06, hc], [0.62, 0.88, hd], [0.93, 0.88, hd]]) P.push([...H[i].map((v, j) => (v + (H[i + 1][j] - v) * f) * (j === 3 ? r : 1)), undefined, c]);
            P.push([...H.at(-1), undefined, hc]); T.tube(P.map(([x, ...r]) => [s * x, ...r]), [[head, 1]], hc, { seg: 6 });
        }
        T.tube([[0, 0.57, 0.575, 0.018, 0.02], [0, 0.53, 0.573, 0.02, 0.022], [0, 0.485, 0.562, 0.013, 0.014], [0, 0.445, 0.555, 0.002]], [[head, 1]], mix(fur, '#ffffff', 0.25), { seg: 5 });
        sk.section('legs');
        T.legs(hind(parts), body, [[0.07, 0.56, -0.25, 0.045, 0.09], [0.106, 0.47, -0.26, 0.063, 0.118], [0.106, 0.36, -0.235, 0.049, 0.082], [0.1, 0.27, -0.275, 0.031, 0.045, leg], [0.095, 0.21, -0.315, 0.025, 0.033, leg], [0.095, 0.11, -0.3, 0.019, 0.022, leg], [0.095, 0.042, -0.292, 0.025, 0.029, hoof], [0.095, 0, -0.275, 0.029, 0.039, hoof]], 4, fur);
        T.legs(front(parts), body, [[0.075, 0.56, 0.2, 0.04, 0.08], [0.108, 0.46, 0.21, 0.054, 0.084], [0.102, 0.34, 0.195, 0.036, 0.048, leg], [0.095, 0.24, 0.205, 0.027, 0.031, leg], [0.095, 0.12, 0.2, 0.019, 0.022, leg], [0.095, 0.042, 0.207, 0.025, 0.028, hoof], [0.095, 0, 0.224, 0.029, 0.038, hoof]], 3, fur);
        sk.section('tail');
        T.tube([[0, 0.58, -0.355, 0.026], [0, 0.605, -0.41, 0.026, 0.02], [0, 0.66, -0.445, 0.024, 0.019], [0, 0.71, -0.45, 0.016, 0.013], [0, 0.745, -0.435, 0.002]], [[tail, 1]], mix(fur, '#ffffff', 0.3), { seg: 6 });
    },
    mark(C) { const lo = mix(C.fur, '#a08c6c', 0.35), hi = mix(C.fur, '#ffffff', 0.4); return (s, c, n) => (s !== 'torso' ? null : n.y < -0.5 && c.z < 0.4 ? lo : c.z > 0.46 && n.y > 0.55 ? hi : c.y > 0.585 && c.z < 0.2 && n.y > 0.8 ? hi : null); },
};

// ---------- the dogs (no sheet). The dog: a German shepherd, a long back falling to the hips, a deep chest, tall ears, a black
// saddle, a sabre of a tail. The shiba: small and square, a broad cream-cheeked face, small ears, the tail curled on its back ----------
export const dog = {
    h: 0.6, graze: 0.35, windup: 0.18,
    joints(root, p, K) { const q = K.tail === 'curl' ? 0.84 : 1; joints4([0.66, 0.38 * q], [0.56, -0.37 * q], [[0.088, 0.45, 0.25 * q], [0.08, 0.24, 0.262 * q]], [[0.088, 0.48, -0.27 * q], [0.08, 0.2, -0.36 * q]])(root, p); },
    build(sk, d, C) {
        const { body, parts, K } = d, { head, tail } = parts, T = tools(sk, C.u, 12), fur = C.fur, sh = K.tail === 'curl', nose = '#14110f', sock = sh ? C.belly : mix(fur, '#e8c890', 0.35), w = sh ? 1.14 : 1, m = sh ? 0.7 : 1;
        const zz = z => (sh ? z * 0.84 : z), sq = P => P.map(([x, y, z, ...r]) => [x, y, zz(z), ...r]), hk = sh ? 1.16 : 1;
        const R = rows([
            [-0.405, 0.535, 0.03, 0.04, 0.055], [-0.375, 0.53, 0.088 * w, 0.085, 0.115], [-0.28, 0.522, 0.118 * w, 0.102, 0.14], [-0.12, 0.518, 0.112 * w, 0.106, 0.138], [0.05, 0.512, 0.126 * w, 0.117, 0.182], [0.19, 0.515, 0.134 * w, 0.137, 0.21],
            [0.29, 0.555, 0.122 * w, 0.142, 0.2, 20, 0.05], [0.36, 0.63, 0.1 * w, 0.117, 0.142, 42, 0.45], [0.412, 0.705, 0.087 * w, 0.091, 0.106, 44, 0.9], [0.455, 0.762, 0.09 * w, 0.071, 0.088, 15, 1], [0.51, 0.77, 0.087 * w, 0.064, 0.08, -5, 1], [0.55, 0.75, 0.067 * w, 0.051, 0.066, -14, 1],
            [0.59, 0.73, 0.046 * w, 0.036, 0.05, -9, 1, 2.4], [0.59 + 0.075 * m, 0.72, 0.037 * w, 0.029, 0.041, -8, 1, 2.4], [0.59 + 0.105 * m, 0.72, 0.026 * w, 0.022, 0.024, -8, 1, 2, nose], [0.59 + 0.122 * m, 0.718, 0.012, 0.01, 0.011, -8, 1, 2, nose],
        ].map((r, i) => (sh ? [i < 8 ? zz(r[0]) : r[0] - 0.066, r[1], ...r.slice(2, 5).map(q => (i > 8 && i < 14 ? q * hk : q)), ...r.slice(5)] : r)), body, head, fur);
        sk.section('torso'); T.spine(R);
        sk.section('face');
        T.eye(R, 10.75, 48, 0.0092, { col: '#4a2a14', rim: nose, long: 1.5, pupil: '#120a06' });
        for (const s of [1, -1]) sh ? T.leaf([v3(s * 0.03, 0.835, 0.412), v3(s * 0.095, 0.808, 0.396), v3(s * 0.106, 0.862, 0.389), v3(s * 0.086, 0.915, 0.402), v3(s * 0.052, 0.878, 0.412)], [[head, 1]], fur, 0.02, '#e8d0b8', v3(0, 0, 1)) : T.leaf([v3(s * 0.022, 0.82, 0.472), v3(s * 0.078, 0.795, 0.45), v3(s * 0.086, 0.87, 0.44), v3(s * 0.066, 0.955, 0.45), v3(s * 0.036, 0.89, 0.466)], [[head, 1]], mix(fur, '#1c1612', 0.45), 0.018, '#c8a088', v3(0, 0, 1));
        sk.section('legs');
        T.legs(hind(parts), body, sq([[0.06, 0.58, -0.27, 0.035, 0.07], [0.09, 0.49, -0.275, 0.054 * w, 0.112], [0.092, 0.375, -0.235, 0.044 * w, 0.078], [0.084, 0.275, -0.295, 0.027, 0.042], [0.08, 0.2, -0.36, 0.021, 0.029, sock], [0.08, 0.1, -0.338, 0.019, 0.022, sock], [0.08, 0.035, -0.325, 0.025, 0.031, sock], [0.08, 0, -0.306, 0.028, 0.042, sock]]), 4, fur);
        T.legs(front(parts), body, sq([[0.065, 0.56, 0.24, 0.035, 0.07], [0.098, 0.46, 0.25, 0.048 * w, 0.078], [0.09, 0.35, 0.235, 0.034, 0.046], [0.082, 0.24, 0.258, 0.025, 0.03, sock], [0.082, 0.11, 0.252, 0.021, 0.024, sock], [0.082, 0.035, 0.265, 0.026, 0.031, sock], [0.082, 0, 0.284, 0.029, 0.042, sock]]), 3, fur);
        for (const [L, z] of [...hind(parts).map(l => [l, -0.285]), ...front(parts).map(l => [l, 0.306])]) paw(T, L, [0.081, zz(z)], 0.017, 0.0135, 3, sock);
        sk.section('tail');
        if (sh) T.tube([[0, 0.575, -0.3, 0.032], [0, 0.65, -0.34, 0.052, 0.05], [0.015, 0.735, -0.31, 0.062, 0.058], [0.035, 0.755, -0.225, 0.06, 0.056], [0.055, 0.7, -0.165, 0.05, 0.048, C.belly], [0.065, 0.65, -0.185, 0.03, 0.03, C.belly], [0.068, 0.635, -0.215, 0.006, 0.006, C.belly]], [[tail, 1]], fur, { seg: 7 });
        else T.tube([[0, 0.575, -0.355, 0.028], [0, 0.52, -0.435, 0.042, 0.04], [0, 0.4, -0.49, 0.05, 0.047], [0, 0.28, -0.52, 0.042, 0.038], [0, 0.2, -0.56, 0.022, 0.02], [0, 0.165, -0.59, 0.003]], [[tail, 1]], mix(fur, C.saddle, 0.6), { seg: 7 });
    },
    mark(C, K) { const sh = K.tail === 'curl', b = C.saddle, lo = C.belly, tan = mix(C.fur, '#e8c890', 0.3); return (s, c, n) => {
        if (s !== 'torso' || c.z > (sh ? 0.585 : 0.69)) return null;
        if (sh) return c.z > 0.385 && (n.y < -0.05 || c.z > 0.525 && n.y < 0.6) || c.z > 0.17 && c.y < 0.66 && (n.z > 0.3 || n.y < -0.3) || n.y < -0.55 ? lo : null;
        if (c.z > 0.56) return b;   /* (the black mask) */
        if (c.z > 0.44) return n.y > 0.75 ? mix(C.fur, b, 0.4) : null;
        if (n.y > 0.2 && c.z > -0.36 || c.z > 0.22 && n.y > -0.05 && c.y > 0.6 && n.z < 0.35) return b;
        return n.y < -0.4 || n.z > 0.5 ? tan : null; }; },
};

// ---------- the bears (black_bear_, grizzly_bear_reference.jpg): a great barrel on columns of legs, flat paws with long claws, a
// broad low head with small round ears and a short square muzzle; the grizzly: a hump and a golden head and back; the white
// ones: a longer neck, a narrower head, no hump ----------
export const bear = {
    h: 0.88, graze: 0.62, windup: -0.22,
    joints: joints4([0.7, 0.42], [0.76, -0.54], [[0.19, 0.6, 0.29], [0.185, 0.26, 0.3]], [[0.19, 0.58, -0.35], [0.19, 0.22, -0.38]]),
    build(sk, d, C) {
        const { body, parts, K } = d, { head } = parts, T = tools(sk, C.u, 14), fur = C.fur, w = K.bear === 'white', hu = K.bear === 'grizzly' ? 0.075 : w ? -0.03 : 0.012, hc = w ? fur : C.head, muz = C.muzzle, nose = '#17141a', n = w ? 0.86 : 1, z = w ? 0.1 : 0, low = mix(fur, '#0c0a0c', w ? 0.08 : 0.25);
        const R = rows([
            [-0.565, 0.68, 0.06, 0.07, 0.1], [-0.535, 0.665, 0.2, 0.175, 0.24], [-0.43, 0.645, 0.275, 0.255, 0.31], [-0.22, 0.625, 0.3, 0.3, 0.32], [0, 0.62, 0.305, 0.31 + hu * 0.3, 0.325], [0.17, 0.635, 0.292, 0.32 + hu, 0.325],
            [0.31, 0.655, 0.258, 0.3 + hu, 0.31, -4], [0.43 + z * 0.4, 0.685, 0.218 * n, 0.25 + hu * 0.5, 0.265, -2, 0.25], [0.54 + z, 0.72, 0.19 * n, 0.195, 0.215, 0, 0.75], [0.635 + z, 0.745, 0.182 * n, 0.165, 0.175, 0, 1], [0.705 + z, 0.742, 0.168 * n, 0.142, 0.152, -10, 1], [0.765 + z, 0.718, 0.128 * n, 0.105, 0.124, -18, 1],
            [0.8 + z, 0.692, 0.084, 0.07, 0.09, -14, 1, 2.4, muz], [0.875 + z, 0.67, 0.069, 0.055, 0.071, -12, 1, 2.5, muz], [0.918 + z, 0.662, 0.058, 0.046, 0.056, -12, 1, 2.4, muz], [0.938 + z, 0.657, 0.036, 0.03, 0.036, -12, 1, 2.2, muz],
        ], body, head, fur);
        for (const r of R.slice(8, 12)) r.col = hc;
        sk.section('torso'); T.spine(R);
        sk.section('face');
        T.eye(R, 11.05, 44, 0.0145, { col: C.eye, rim: w ? '#3a3a40' : mix(muz, '#0c0a0c', 0.35), long: 1.15 });
        for (const s of [1, -1]) roundEar(T, head, s, [0.13 * n, 0.885, 0.635 + z], w ? 0.05 : 0.066, hc, mix(hc, w ? '#8a8a90' : '#000000', 0.35));
        T.tube([[0, 0.7, 0.9 + z, 0.012], [0, 0.693, 0.922 + z, 0.034, 0.024], [0, 0.684, 0.948 + z, 0.031, 0.022], [0, 0.678, 0.962 + z, 0.012, 0.01]], [[head, 1]], nose, { seg: 7 });
        if (K.bear === 'black') for (const s of [1, -1]) T.patch(R, 10.85, s * 24, 0.2, 9, mix(muz, fur, 0.35), s, 0.005);   /* the tan brows */
        for (const s of [1, -1]) T.tube([[0, 0.642, 0.944 + z, 0.004], [s * 0.035, 0.632, 0.925 + z, 0.005], [s * 0.064, 0.634, 0.87 + z, 0.003]], [[head, 1]], mix(muz, '#0c0a0c', 0.65), { seg: 4 });   /* the line of the mouth */
        sk.section('legs');
        T.legs(hind(parts), body, [[0.12, 0.74, -0.35, 0.09, 0.16], [0.2, 0.59, -0.36, 0.142, 0.208], [0.202, 0.41, -0.31, 0.118, 0.16], [0.19, 0.22, -0.38, 0.082, 0.1, low], [0.188, 0.12, -0.385, 0.076, 0.088, low], [0.188, 0.045, -0.355, 0.084, 0.115, low], [0.188, 0, -0.33, 0.085, 0.135, low]], 3, fur, 10);
        T.legs(front(parts), body, [[0.13, 0.76, 0.27, 0.09, 0.15], [0.202, 0.6, 0.285, 0.13, 0.175], [0.198, 0.43, 0.275, 0.106, 0.132], [0.188, 0.26, 0.3, 0.086, 0.098, low], [0.186, 0.13, 0.302, 0.078, 0.084, low], [0.186, 0.05, 0.325, 0.086, 0.108, low], [0.186, 0, 0.345, 0.087, 0.125, low]], 3, fur, 10);
        const claw = w ? '#4a4648' : '#8a8684'; for (const L of hind(parts)) paw(T, L, [0.188, -0.215], 0.062, 0.03, 5, low, 0.045, claw); for (const L of front(parts)) paw(T, L, [0.186, 0.452], 0.064, 0.03, 5, low, 0.06, claw);
        sk.section('tail'); T.tube([[0, 0.79, -0.52, 0.055], [0, 0.755, -0.59, 0.055, 0.045], [0, 0.69, -0.615, 0.02]], [[parts.tail, 1]], hc, { seg: 6 });
    },
    mark(C, K) { const gz = K.bear === 'grizzly', w = K.bear === 'white', gold = C.head, lo = w ? mix(C.fur, '#9aa4b0', 0.22) : mix(C.fur, '#000000', 0.25); return (s, c, n) => {
        if (s !== 'torso' || c.z > (w ? 0.89 : 0.79)) return null;
        if (gz) return c.z > 0.5 || c.y > 0.86 && n.y > 0.45 || c.y > 0.74 && c.z > 0.38 ? gold : n.y < -0.55 ? lo : null;
        return n.y < -0.6 ? lo : null; }; },
};

// ---------- the cat (cat_reference.jpg): a light supple body on slim legs, a round face with great pointed ears, a white bib, paws
// and tail's tip, dark bars on the back, a long tail trailing behind ----------
export const cat = {
    h: 0.21, graze: 0.3, windup: 0.2,
    joints: joints4([0.235, 0.115], [0.212, -0.155], [[0.034, 0.165, 0.09], [0.032, 0.085, 0.09]], [[0.036, 0.175, -0.11], [0.032, 0.07, -0.145]]),
    build(sk, d, C) {
        const { body, parts, K } = d, { head, tail } = parts, T = tools(sk, C.u, 12), fur = C.fur, dark = C.stripe, sock = K.stripe ? C.belly : fur, W = [[head, 1]];
        const R = rows([
            [-0.168, 0.2, 0.012, 0.018, 0.024], [-0.152, 0.198, 0.038, 0.04, 0.054], [-0.11, 0.196, 0.051, 0.049, 0.066], [-0.04, 0.193, 0.05, 0.05, 0.062], [0.03, 0.19, 0.054, 0.054, 0.068], [0.085, 0.196, 0.051, 0.054, 0.068, 8],
            [0.117, 0.223, 0.043, 0.046, 0.054, 40, 0.4], [0.136, 0.256, 0.043, 0.041, 0.043, 45, 0.85], [0.152, 0.287, 0.053, 0.044, 0.044, 15, 1], [0.18, 0.291, 0.058, 0.044, 0.045, -4, 1], [0.206, 0.282, 0.048, 0.034, 0.039, -12, 1],
            [0.222, 0.271, 0.03, 0.02, 0.026, -8, 1, 2.2], [0.234, 0.268, 0.017, 0.014, 0.016, -8, 1, 2, K.stripe ? C.belly : fur], [0.24, 0.27, 0.006, 0.005, 0.005, -8, 1, 2, K.stripe ? '#c87a72' : '#17121c'],
        ], body, head, fur);
        sk.section('torso'); T.spine(R);
        sk.section('face');
        T.eye(R, 10.1, 45, 0.0072, { col: K.eyeC != null ? C.eye : '#5a6a24', long: 1.4, pupil: '#0e0a08' });
        for (const s of [1, -1]) T.leaf([v3(s * 0.014, 0.33, 0.172), v3(s * 0.052, 0.314, 0.158), v3(s * 0.061, 0.34, 0.15), v3(s * 0.054, 0.374, 0.151), v3(s * 0.032, 0.352, 0.165)], W, mix(fur, dark, 0.45), 0.009, K.stripe ? '#c8968c' : '#5a4a6a', v3(s * 0.15, 0, 1));
        sk.section('stripes');
        if (K.stripe) { for (const [k, a, rd] of [[2.3, 38, 30], [2.95, 42, 32], [3.6, 42, 30], [4.25, 40, 28], [4.95, 44, 26]]) for (const s of [1, -1]) T.patch(R, k, s * a, 0.17, rd, dark, k * s, 0.0016); for (const [k, a, rk, rd] of [[9.0, 0, 0.62, 7], [9.0, 26, 0.5, 7], [9.0, -26, 0.5, 7], [9.3, 88, 0.5, 6], [9.3, -88, 0.5, 6]]) T.patch(R, k, a, rk, rd, dark, k + a, 0.0014); }
        sk.section('legs');
        T.legs(hind(parts), body, [[0.02, 0.21, -0.11, 0.018, 0.032], [0.037, 0.172, -0.112, 0.0265, 0.051], [0.038, 0.12, -0.096, 0.02, 0.035], [0.034, 0.088, -0.132, 0.0125, 0.019], [0.032, 0.07, -0.145, 0.0112, 0.0145, sock], [0.032, 0.032, -0.138, 0.0105, 0.0125, sock], [0.032, 0.012, -0.13, 0.0138, 0.018, sock], [0.032, 0, -0.121, 0.0145, 0.022, sock]], 4, fur);
        T.legs(front(parts), body, [[0.024, 0.205, 0.085, 0.016, 0.03], [0.036, 0.165, 0.09, 0.0205, 0.034], [0.034, 0.122, 0.085, 0.0148, 0.0195], [0.032, 0.085, 0.09, 0.0125, 0.0142, sock], [0.032, 0.035, 0.088, 0.0105, 0.0118, sock], [0.032, 0.012, 0.095, 0.014, 0.0175, sock], [0.032, 0, 0.102, 0.0148, 0.021, sock]], 3, fur);
        for (const [L, z] of [...hind(parts).map(l => [l, -0.11]), ...front(parts).map(l => [l, 0.113])]) paw(T, L, [0.032, z], 0.009, 0.0068, 3, sock);
        sk.section('tail');
        const P = [[0, 0.215, -0.152, 0.012], [0, 0.2, -0.19, 0.0128], [0, 0.17, -0.222, 0.0125], [0, 0.135, -0.245, 0.0122], [0, 0.105, -0.268, 0.012], [0, 0.085, -0.298, 0.0118], [0, 0.08, -0.33, 0.0115, 0.0115, sock], [0, 0.09, -0.36, 0.009, 0.009, sock], [0, 0.1, -0.375, 0.002, 0.002, sock]];
        T.tube(P.map((p, i) => (K.stripe && i < 6 && i % 2 ? [...p, p[3], dark] : p)), [[tail, 1]], fur, { seg: 7 });
    },
    mark(C, K) { return (s, c, n) => (s !== 'torso' || !K.stripe ? null : c.z > 0.235 ? null : c.z > 0.2 ? (n.y < 0.12 || c.z > 0.222 ? C.belly : null) : c.z > 0.14 ? (n.y < -0.35 ? C.belly : null) : c.z > 0.085 ? (n.z > 0.25 && n.y < 0.3 ? C.belly : null) : n.y < -0.6 ? C.belly : null); },
};

// ---------- the lions (no sheet): a long low cat's body on heavy forelegs, great paws, a square muzzle, a tufted tail; the lion
// behind a mane of deep locks running down to its chest ----------
export const lion = {
    h: 0.9, graze: 0.25, windup: 0.16,
    joints: joints4([0.82, 0.48], [0.8, -0.57], [[0.145, 0.66, 0.34], [0.135, 0.31, 0.34]], [[0.145, 0.68, -0.42], [0.13, 0.25, -0.5]]),
    build(sk, d, C) {
        const { body, parts, K } = d, { head, tail } = parts, T = tools(sk, C.u, 14), fur = C.fur, pale = C.belly, nose = '#4a2a24', mane = C.mane, W = [[head, 1]];
        const R = rows([
            [-0.61, 0.765, 0.04, 0.06, 0.08], [-0.57, 0.755, 0.13, 0.13, 0.18], [-0.43, 0.745, 0.178, 0.158, 0.225], [-0.16, 0.725, 0.167, 0.168, 0.205], [0.12, 0.72, 0.186, 0.175, 0.25], [0.33, 0.73, 0.188, 0.2, 0.28],
            [0.45, 0.79, 0.167, 0.187, 0.25, 22, 0.15], [0.55, 0.875, 0.14, 0.152, 0.185, 36, 0.6], [0.63, 0.945, 0.138, 0.13, 0.145, 22, 1], [0.71, 0.965, 0.143, 0.113, 0.128, 0, 1], [0.78, 0.945, 0.122, 0.097, 0.114, -14, 1],
            [0.835, 0.91, 0.086, 0.068, 0.094, -10, 1, 2.4], [0.905, 0.892, 0.074, 0.055, 0.082, -8, 1, 2.6], [0.94, 0.888, 0.054, 0.042, 0.056, -8, 1, 2.3, pale], [0.95, 0.9, 0.034, 0.026, 0.02, -8, 1, 2, nose], [0.964, 0.896, 0.014, 0.011, 0.01, -8, 1, 2, nose],
        ], body, head, fur);
        sk.section('torso'); T.spine(R);
        sk.section('face');
        T.eye(R, 10.2, 46, 0.0125, { col: '#6a4416', rim: '#2a1a14', long: 1.45, pupil: '#120a08' });
        for (const s of [1, -1]) roundEar(T, head, s, [0.1, 1.05, 0.66], 0.052, fur, mix(fur, '#3a2418', 0.45));
        sk.section('mane');
        if (mane) {
            const lk = (s, k0, k1, a, half, up, col) => { const b0 = T.surf(R, k0, s * (a - half)), b1 = T.surf(R, k0, s * (a + half)), m0 = T.surf(R, (k0 + k1) / 2, s * (a - half * 0.95)), m1 = T.surf(R, (k0 + k1) / 2, s * (a + half * 0.95)), tip = T.surf(R, k1, s * a), o = (q, h) => q.p.clone().addScaledVector(q.n, h); T.leaf([o(b0, -0.01), o(m0, up * 0.9), o(tip, up * 0.75), o(m1, up * 0.9), o(b1, -0.01)], [b0.w, m0.w, tip.w, m1.w, b1.w], col, 0.05); };
            const dk = mix(mane, '#1a0c06', 0.45), M = lump(rows([[0.2, 0.75, 0.1, 0.17, 0.24], [0.3, 0.76, 0.215, 0.235, 0.31], [0.42, 0.82, 0.25, 0.25, 0.34, 14, 0.15], [0.54, 0.9, 0.262, 0.24, 0.32, 24, 0.7], [0.63, 0.94, 0.25, 0.22, 0.28, 12, 1], [0.7, 0.955, 0.215, 0.185, 0.21, 4, 1], [0.735, 0.955, 0.13, 0.12, 0.13, 0, 1]], body, head, mane), 0.06, 1, 6);
            M[0].col = M[1].col = M[2].col = dk; T.spine(M);
            for (const s of [1, -1]) for (const [k0, k1, a, up] of [[9.5, 7.6, 18, 0.115], [9.6, 7.6, 46, 0.115], [9.6, 7.6, 74, 0.12], [9.6, 7.5, 102, 0.125], [9.5, 7.3, 130, 0.135], [9.4, 7.1, 160, 0.14]]) lk(s, k0, k1, a, 17, up, mix(mane, fur, a % 4 ? 0.14 : 0.05));
        }
        sk.section('legs');
        T.legs(hind(parts), body, [[0.1, 0.8, -0.42, 0.06, 0.13], [0.15, 0.67, -0.42, 0.098, 0.188], [0.15, 0.49, -0.37, 0.078, 0.135], [0.136, 0.34, -0.45, 0.049, 0.071], [0.13, 0.25, -0.5, 0.042, 0.053], [0.13, 0.12, -0.48, 0.039, 0.044], [0.13, 0.045, -0.45, 0.056, 0.072], [0.13, 0, -0.425, 0.058, 0.09]], 4, fur);
        T.legs(front(parts), body, [[0.1, 0.8, 0.32, 0.06, 0.13], [0.155, 0.65, 0.335, 0.087, 0.14], [0.147, 0.48, 0.32, 0.064, 0.084], [0.136, 0.31, 0.34, 0.052, 0.06], [0.135, 0.14, 0.335, 0.044, 0.049], [0.135, 0.045, 0.36, 0.06, 0.074], [0.135, 0, 0.383, 0.062, 0.092]], 3, fur);
        for (const [L, x, z] of [...hind(parts).map(l => [l, 0.13, -0.375]), ...front(parts).map(l => [l, 0.135, 0.435])]) paw(T, L, [x, z], 0.04, 0.027, 4, mix(fur, pale, 0.4));
        sk.section('tail');
        const tf = mane ? mix(mane, '#1a0c06', 0.3) : '#4a3020'; T.tube([[0, 0.81, -0.56, 0.032], [0, 0.76, -0.67, 0.025], [0, 0.6, -0.76, 0.021], [0, 0.42, -0.8, 0.019], [0, 0.3, -0.84, 0.02], [0, 0.26, -0.87, 0.043, 0.043, tf], [0, 0.2, -0.92, 0.036, 0.036, tf], [0, 0.17, -0.96, 0.004, 0.004, tf]], [[tail, 1]], fur, { seg: 7 });
    },
    mark(C) { return (s, c, n) => (s !== 'torso' ? null : c.z > 0.8 ? (n.y < 0.1 ? C.belly : null) : c.z > 0.6 ? (n.y < -0.4 ? C.belly : null) : n.y < -0.62 ? C.belly : null); },
};

// ---------- the llama (no sheet): a woolly barrel, a tall straight neck, a small camel's head with banana ears, slim bare shins ----------
export const llama = {
    h: 0.95, graze: 1.15,
    joints: joints4([0.92, 0.38], [0.9, -0.47], [[0.14, 0.68, 0.26], [0.13, 0.36, 0.27]], [[0.14, 0.7, -0.33], [0.13, 0.34, -0.41]]),
    build(sk, d, C) {
        const { body, parts } = d, { head, tail } = parts, T = tools(sk, C.u, 14), wool = C.fur, face = mix(C.fur, '#b89a78', 0.35), hoof = '#4a4038';
        const R = lump(rows([
            [-0.52, 0.79, 0.05, 0.06, 0.1], [-0.48, 0.775, 0.155, 0.165, 0.215], [-0.34, 0.76, 0.21, 0.205, 0.26], [-0.12, 0.745, 0.225, 0.212, 0.275], [0.1, 0.745, 0.222, 0.212, 0.28], [0.26, 0.765, 0.196, 0.212, 0.275, 8],
            [0.36, 0.85, 0.155, 0.175, 0.225, 38, 0.1], [0.42, 0.98, 0.12, 0.137, 0.155, 66, 0.55], [0.44, 1.13, 0.105, 0.12, 0.125, 82, 1], [0.45, 1.28, 0.097, 0.11, 0.112, 84, 1], [0.465, 1.41, 0.093, 0.102, 0.1, 66, 1], [0.5, 1.48, 0.09, 0.085, 0.09, 24, 1],
            [0.55, 1.495, 0.078, 0.066, 0.078, -4, 1, 2.1, face], [0.61, 1.48, 0.064, 0.052, 0.064, -10, 1, 2.2, face], [0.68, 1.462, 0.048, 0.037, 0.047, -10, 1, 2.3, face], [0.73, 1.452, 0.04, 0.031, 0.037, -8, 1, 2.2, face], [0.75, 1.449, 0.018, 0.016, 0.016, -8, 1, 2, '#5a4a42'],
        ], body, head, wool), 0.045, 1, 12);
        sk.section('torso'); T.spine(R);
        sk.section('face');
        T.eye(R, 12.7, 62, 0.015, { long: 1.3, rim: mix(face, '#5a4634', 0.4) }); spot(T, R, 15.1, 44, 0.007, [[head, 1]], '#4a3a34');
        for (const s of [1, -1]) T.leaf([v3(s * 0.03, 1.545, 0.52), v3(s * 0.068, 1.53, 0.5), v3(s * 0.088, 1.6, 0.49), v3(s * 0.08, 1.67, 0.5), v3(s * 0.052, 1.705, 0.515), v3(s * 0.042, 1.63, 0.52)], [[head, 1]], face, 0.018, '#d8b8a4', v3(0, 0, 1));
        for (const [x, y, z, r] of [[0, 1.56, 0.525, 0.045], [0.035, 1.55, 0.5, 0.045], [-0.035, 1.55, 0.5, 0.045]]) T.tube([[x, y, z - r, r * 0.4], [x, y + 0.005, z - r * 0.2, r], [x, y, z + r * 0.6, r * 0.7], [x, y - 0.01, z + r, r * 0.2]], [[head, 1]], wool, { seg: 7 });
        sk.section('legs');
        T.legs(hind(parts), body, [[0.1, 0.84, -0.34, 0.06, 0.13, wool], [0.155, 0.68, -0.35, 0.095, 0.16, wool], [0.15, 0.52, -0.33, 0.076, 0.115, wool], [0.136, 0.42, -0.375, 0.05, 0.068, wool], [0.13, 0.34, -0.41, 0.034, 0.043], [0.13, 0.18, -0.395, 0.026, 0.03], [0.13, 0.05, -0.385, 0.031, 0.037, hoof], [0.13, 0, -0.362, 0.035, 0.05, hoof]], 4, face);
        T.legs(front(parts), body, [[0.1, 0.82, 0.26, 0.06, 0.12, wool], [0.15, 0.68, 0.265, 0.08, 0.115, wool], [0.142, 0.5, 0.26, 0.058, 0.07, wool], [0.13, 0.36, 0.27, 0.035, 0.04], [0.13, 0.18, 0.265, 0.026, 0.029], [0.13, 0.05, 0.274, 0.031, 0.036, hoof], [0.13, 0, 0.294, 0.035, 0.049, hoof]], 3, face);
        sk.section('tail'); T.tube([[0, 0.92, -0.47, 0.04], [0, 0.88, -0.545, 0.06, 0.05], [0, 0.77, -0.57, 0.052, 0.042], [0, 0.69, -0.555, 0.012]], [[tail, 1]], mix(wool, '#a89070', 0.15), { seg: 7 });
    },
    mark(C) { const lo = mix(C.fur, '#a89070', 0.3); return (s, c, n) => (s === 'torso' && n.y < -0.6 && c.z < 0.4 ? lo : null); },
};

// ---------- the elk, the dark deer and the corrupted: the deer's own body (wild.js), heavier for an elk under a great rack ----------
export const cervid = {
    h: 1.0, graze: 1.25,
    joints(root, p) { const F = front(p), H = hind(p); setJoint(root, p.head, 0, 1.06, 0.5); setJoint(root, p.tail, 0, 1.09, -0.63); legJoints(root, F, [0.115, 0.88, 0.35], [0.11, 0.44, 0.35]); legJoints(root, H, [0.12, 0.92, -0.42], [0.115, 0.46, -0.54]); },
    build(sk, d, C) { const { body, parts, K } = d; deer.build(sk, { body, neck: parts.head, head: parts.head, tail: parts.tail }, { u: C.u, fur: C.fur, stag: !!K.antlers, pair: [front(parts), hind(parts)], eye: K.eyeC != null ? C.eye : null, rack: K.antlers === 'elk' ? 1.25 : 1, horn: K.hornC != null ? C.horn : null, face: K.head != null ? C.head : null }); },
    mark(C, K) {
        const dark = K.eyeC != null, base = deer.mark({ fur: C.fur, belly: C.belly, stag: !!K.antlers }), white = '#f3ead8', dull = mix(C.fur, '#b8a8c8', 0.35), neck = C.head;
        return (s, c, n) => { let r = base(s, c, n); if (K.antlers === 'elk' && s === 'torso' && c.y > 1.02 && c.z > 0.5) return neck; if (r === white && (dark || K.kind === 'elk')) r = dark ? dull : mix(C.fur, white, 0.6); return r; };
    },
};

// ---------- the small ones (squirrel_, chipmunk_, rat_reference.jpg): one crouched body on short forelegs and long hind feet. The
// squirrel: tufted ears and a great plume; the chipmunk: fat cheeks, stripes, a flat tail held out; the rats and mice: a round
// back, a long snout, bare ears, feet and tail ----------
export const rodent = {
    h: 0.15, graze: 0.3, windup: 0.1,
    joints(root, p, K) { const r = K.rodent === 'rat'; joints4([0.125, 0.09], r ? [0.075, -0.1] : [0.11, -0.09], [[0.027, 0.085, 0.072], [0.027, 0.045, 0.07]], [[0.036, 0.085, -0.058], [0.034, 0.028, -0.07]])(root, p); },
    build(sk, d, C) {
        const { body, parts, K } = d, { head, tail } = parts, T = tools(sk, C.u, 12), fur = C.fur, V = K.rodent, rat = V === 'rat', W = [[head, 1]], mouse = K.mouse, skin = rat ? C.skin : mix(fur, C.belly, 0.15), pinkN = rat ? '#c89a96' : '#3a2420';
        const R = rows(rat ? [
            [-0.112, 0.085, 0.012, 0.018, 0.022], [-0.098, 0.087, 0.038, 0.041, 0.05], [-0.06, 0.094, 0.052, 0.057, 0.064], [-0.012, 0.097, 0.051, 0.054, 0.06], [0.036, 0.097, 0.043, 0.045, 0.052], [0.072, 0.103, 0.036, 0.037, 0.042, 12, 0.15],
            [0.1, 0.113, 0.034, 0.033, 0.036, 14, 0.7], [0.127, 0.119, 0.036, 0.031, 0.034, 0, 1], [0.156, 0.115, 0.031, 0.026, 0.029, -10, 1], [0.185, 0.106, 0.021, 0.018, 0.021, -14, 1], [0.206, 0.099, 0.013, 0.012, 0.014, -14, 1], [0.216, 0.097, 0.007, 0.006, 0.006, -14, 1, 2, pinkN],
        ] : [
            [-0.105, 0.1, 0.012, 0.016, 0.02], [-0.091, 0.1, 0.036, 0.037, 0.046], [-0.056, 0.103, 0.049, 0.047, 0.056], [-0.01, 0.105, 0.047, 0.044, 0.05], [0.036, 0.106, 0.042, 0.041, 0.048], [0.072, 0.115, 0.036, 0.037, 0.042, 14, 0.15],
            [0.1, 0.131, 0.035, 0.035, 0.037, 25, 0.75], [0.127, 0.147, 0.04, 0.034, 0.038, 4, 1], [0.153, 0.145, 0.036, 0.029, 0.033, -10, 1], [0.175, 0.137, 0.024, 0.02, 0.023, -14, 1], [0.19, 0.131, 0.014, 0.012, 0.015, -14, 1], [0.199, 0.13, 0.006, 0.005, 0.005, -14, 1, 2, pinkN],
        ], body, head, fur);
        if (V === 'chipmunk') for (const r of R.slice(7, 9)) { r.rx *= 1.12; r.dn *= 1.08; }
        sk.section('torso'); T.spine(R);
        sk.section('face');
        T.eye(R, rat ? 8.1 : 7.95, rat ? 52 : 62, rat ? (mouse ? 0.0072 : 0.0062) : 0.0088, { col: C.eye, rim: rat ? null : C.belly, long: 1.1 });
        for (const s of [1, -1]) {
            if (rat) roundEar(T, head, s, [mouse ? 0.03 : 0.027, mouse ? 0.153 : 0.147, 0.12], mouse ? 0.03 : 0.021, mix(fur, C.skin, 0.4), C.skin);
            else T.leaf([v3(s * 0.012, 0.176, 0.13), v3(s * 0.033, 0.168, 0.12), v3(s * 0.037, 0.19, 0.114), v3(s * 0.031, V === 'squirrel' ? 0.213 : 0.202, 0.116), v3(s * 0.018, 0.194, 0.126)], W, fur, 0.006, mix(C.belly, '#c89a80', 0.4), v3(s * 0.3, 0, 1));
            if (V === 'squirrel') T.leaf([v3(s * 0.027, 0.207, 0.118), v3(s * 0.034, 0.206, 0.116), v3(s * 0.034, 0.224, 0.112)], W, C.tail, 0.004);   /* the tufts */
        }
        if (V === 'chipmunk') {   /* stripes on the back and through the eye */
            sk.section('stripes'); const dk = C.stripe, strip = (a, half, k0, k1, col) => { const n = 8, L = [], M = []; for (let i = 0; i <= n; i++) { const k = k0 + (k1 - k0) * i / n, w = half * Math.sin(Math.PI * (0.12 + 0.76 * i / n)) ** 0.6; for (const [o, q] of [[L, a - w], [M, a + w]]) { const p = T.surf(R, k, q); o.push({ p: T.S(p.p.addScaledVector(p.n, 0.0014)), w: p.w }); } } for (let i = 0; i < n; i++) sk.poly([L[i], L[i + 1], M[i + 1], M[i]], col, T.S(v3(0, 0.1, 0))); };
            strip(0, 4, 1.2, 7.4, dk); for (const s of [1, -1]) { strip(s * 30, 5, 1.2, 5.6, dk); strip(s * 42, 6, 1.2, 5.6, C.belly); strip(s * 54, 5, 1.2, 5.6, dk); strip(s * 38, 5, 6.9, 9.6, C.belly); strip(s * 50, 3.5, 6.9, 9.8, dk); strip(s * 84, 6, 6.9, 9.4, C.belly); }
        }
        sk.section('legs');
        const H = hind(parts), foot = rat ? skin : fur;
        T.legs(H, body, [[0.018, 0.11, -0.055, 0.018, 0.03], [0.036, 0.088, -0.058, 0.0255, 0.041], [0.04, 0.056, -0.045, 0.021, 0.031], [0.035, 0.028, -0.07, 0.0105, 0.014], [0.034, 0.01, -0.068, 0.0082, 0.0105, foot]], 3, fur);
        for (const L of H) { const s = L.at.x; T.tube([[s * 0.034, 0.009, -0.078, 0.007], [s * 0.036, 0.008, -0.05, 0.0085, 0.007], [s * 0.038, 0.006, -0.026, 0.0088, 0.0058], [s * 0.038, 0.005, -0.014, 0.004, 0.003]], [[L.low, 1]], foot); for (const f of [-1, 0, 1]) T.tube([[s * 0.038 + f * 0.005, 0.005, -0.02, 0.0032], [s * 0.038 + f * 0.0075, 0.0035, -0.007, 0.0016]], [[L.low, 1]], foot, { seg: 4 }); }
        T.legs(front(parts), body, [[0.018, 0.1, 0.068, 0.013, 0.022], [0.029, 0.082, 0.072, 0.0145, 0.02], [0.028, 0.046, 0.069, 0.0092, 0.0112], [0.027, 0.016, 0.076, 0.0072, 0.0085, foot], [0.027, 0.005, 0.086, 0.0088, 0.0098, foot]], 2, fur, 7);
        for (const L of front(parts)) for (const f of [-1, 0, 1]) T.tube([[L.at.x * 0.027 + f * 0.004, 0.0045, 0.09, 0.003], [L.at.x * 0.027 + f * 0.0065, 0.003, 0.103, 0.0014]], [[L.low, 1]], foot, { seg: 4 });
        sk.section('tail'); const Q = [[tail, 1]];
        if (rat) T.tube([[0, 0.08, -0.095, 0.0125], [0, 0.055, -0.13, 0.0092], [0, 0.026, -0.17, 0.0078], [0.004, 0.011, -0.215, 0.0068], [0.016, 0.0075, -0.26, 0.0056], [0.034, 0.0065, -0.3, 0.0044], [0.05, 0.005, -0.34, 0.0032], [0.056, 0.004, -0.375, 0.001]], Q, C.tail, { seg: 6 });
        else if (V === 'squirrel') T.tube([[0, 0.105, -0.085, 0.015], [0, 0.125, -0.12, 0.028, 0.03], [0, 0.175, -0.138, 0.039, 0.043], [0, 0.23, -0.145, 0.044, 0.046], [0, 0.276, -0.165, 0.044, 0.042], [0, 0.298, -0.205, 0.038, 0.036], [0, 0.285, -0.245, 0.028, 0.027], [0, 0.262, -0.262, 0.006]], Q, C.tail, { seg: 8 });
        else T.tube([[0, 0.112, -0.09, 0.012], [0, 0.118, -0.13, 0.02, 0.014], [0, 0.122, -0.18, 0.027, 0.016], [0, 0.13, -0.225, 0.026, 0.013], [0, 0.138, -0.258, 0.005, 0.003]], Q, C.tail, { seg: 8 });
    },
    mark(C, K) { const V = K.rodent, grey = mix(C.fur, '#8a8478', 0.75); return (s, c, n) => (s !== 'torso' ? null : n.y < -0.5 || c.z > 0.045 && c.z < 0.115 && n.z > 0.35 && n.y < 0.1 || V !== 'rat' && c.z > 0.14 && c.z < 0.193 && n.y < -0.12 ? C.belly : V === 'chipmunk' && c.z < 0.085 && c.z > -0.06 && n.y > 0.4 ? grey : null); },
};

// ---------- the snake (snake_reference.jpg, a corn snake): its head raised on a curved neck over a body lying in bends, thickest in
// its middle, red saddles edged dark on tan, a pale ridged belly shown up the throat ----------
export const snake = {
    h: 0.05, serpent: true,
    joints() { /* (the chain is set in animals.js) */ },
    build(sk, d, C) {
        const { parts, K } = d, { head, spine } = parts, T = tools(sk, 1, 10), N = spine.length, seg = parts.seg, H = d.root.worldToLocal(head.getWorldPosition(v3())), W = [[head, 1]], tan = C.belly, red = C.stripe, dk = mix(red, '#1a0a06', 0.55);
        sk.section('hide');
        const rad = f => (f < 0.12 ? 0.021 + f * 0.05 : f < 0.45 ? 0.027 + (f - 0.12) * 0.045 : 0.042 * Math.max(0.05, 1 - ((f - 0.45) / 0.55) ** 1.5)), P = [];
        for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) {
            const f = (i + j / 5) / N, g = spine[i], t = (i * 5 + j) % 7, col = t < 4 ? red : t === 4 || t === 6 ? dk : tan, b = j / 5, w = b < 0.4 && i ? [[spine[i - 1], 0.5 - b], [g, 0.5 + b]] : [[g, 1]];
            P.push({ c: sk.at(g, 0, 0, -seg * b), r: rad(f), rz: rad(f) * 0.86, w, col });
        }
        P.push({ c: sk.at(spine[N - 1], 0, 0, -seg), r: 0.002, w: [[spine[N - 1], 1]], col: dk });
        sk.tube(P, { seg: 10, cap: true, mat: 'double' });
        const R = rows([
            [H.z - 0.022, H.y - 0.012, 0.018, 0.018, 0.018, 35, 1], [H.z, H.y + 0.004, 0.024, 0.02, 0.021, 18, 1], [H.z + 0.022, H.y + 0.008, 0.032, 0.021, 0.021, 0, 1, 2.2], [H.z + 0.048, H.y + 0.005, 0.034, 0.021, 0.019, -8, 1, 2.3], [H.z + 0.074, H.y - 0.001, 0.027, 0.0175, 0.016, -12, 1, 2.3],
            [H.z + 0.098, H.y - 0.007, 0.018, 0.012, 0.012, -12, 1, 2.2], [H.z + 0.11, H.y - 0.01, 0.009, 0.006, 0.007, -12, 1],
        ], head, head, C.fur);
        sk.section('skull'); T.spine(R);
        sk.section('look');
        T.eye(R, 4.05, 62, 0.0062, { col: '#a8421c', rim: tan, long: 1.05, pupil: '#0e0806' });
        T.patch(R, 2.7, 0, 0.75, 20, tan, 1, 0.0012); T.patch(R, 2.7, 0, 0.5, 11, red, 1, 0.0022);   /* the mark on its crown */
        T.tube([[0, H.y - 0.016, H.z + 0.105, 0.0022], [0, H.y - 0.02, H.z + 0.135, 0.002]], W, '#2a1418', { seg: 3 }); for (const s of [1, -1]) T.tube([[0, H.y - 0.02, H.z + 0.134, 0.0018], [s * 0.007, H.y - 0.02, H.z + 0.152, 0.0005]], W, '#2a1418', { seg: 3 });
    },
    mark(C) { const pale = mix(C.belly, '#f4ecd0', 0.5), line = mix(pale, '#8a7a5a', 0.3); return (s, c, n) => (s === 'skull' ? (n.y < -0.25 ? pale : null) : s === 'hide' && (n.y < -0.5 || n.z > 0.5 && c.y > 0.055) ? (Math.floor(c.y * 90 + c.z * 60) % 3 ? pale : line) : null); },
};

// a bird's folded wing of two joints, as wild.js's crow: q out along the arm, z along the body; at: its shoulder, k: its size
function wing(T, w, t, s, [ax, ay, az], k, fur, lo, up, n = 5) {
    const at = (q, z, dy = 0) => v3(s * (ax + q * k), ay + dy * k, az + z * k), A = [[w, 1]], B = [[t, 1]], J = [[w, 0.5], [t, 0.5]];
    T.leaf([at(-0.02, 0.018), at(0.09, 0.04), at(0.17, 0.028), at(0.17, -0.115), at(0.08, -0.128), at(-0.02, -0.105)], [A, A, J, J, A, A], up, 0.011 * k);
    T.leaf([at(0, 0.02, 0.006), at(0.09, 0.044, 0.006), at(0.165, 0.032, 0.006), at(0.155, -0.045, 0.006), at(0.02, -0.05, 0.006)], [A, A, J, J, A], lo, 0.013 * k);
    T.leaf([at(0.17, 0.028), at(0.25, 0.012), at(0.262, -0.085), at(0.17, -0.115)], [J, B, B, J], up, 0.01 * k);
    for (let i = 0; i < n; i++) { const a = (8 + i * 17) * Math.PI / 180, l = [0.17, 0.175, 0.16, 0.14, 0.12][i], q0 = 0.232 + 0.004 * i, z0 = 0.004 - i * 0.02, dx = Math.cos(a), dz = -Math.sin(a), nx = -dz, nz = dx, F = 0.0135; T.leaf([at(q0 + nx * F, z0 + nz * F), at(q0 + dx * l * 0.8 + nx * F, z0 + dz * l * 0.8 + nz * F), at(q0 + dx * l, z0 + dz * l), at(q0 + dx * l * 0.8 - nx * F, z0 + dz * l * 0.8 - nz * F), at(q0 - nx * F, z0 - nz * F)], B, up, 0.006 * k); }
}
const wingJoints = (root, p, u, [x, y, z], k) => { for (const [g, s] of [[p.wingL, 1], [p.wingR, -1]]) { g.scale.setScalar(1); g.quaternion.identity(); setJoint(root, g, s * x * u, y * u, z * u); g.userData.at = g.position.clone(); g.userData.u = u; } for (const [g, s] of [[p.tipL, 1], [p.tipR, -1]]) { g.rotation.set(0, 0, 0); setJoint(root, g, s * (x + 0.17 * k) * u, y * u, z * u); } };

// ---------- the herons (no sheet): a slim body on stilts, a long neck in an S, a dagger of a bill, a black plume, a fringe of
// feathers on the breast ----------
export const heron = {
    h: 0.24, bird: true, peck: [0.3, 1.5],
    joints(root, p, K) { const u = K.len / 0.26; wingJoints(root, p, u, [0.036, 0.305, 0.045], 0.95); setJoint(root, p.head, 0, 0.335 * u, 0.075 * u); for (const L of p.legs) setJoint(root, L.g, (Math.sign(L.g.position.x) || 1) * 0.022 * u, 0.235 * u, -0.005 * u); },
    build(sk, d, C) {
        const { body, parts, K } = d, { head } = parts, T = tools(sk, C.u, 10), fur = C.fur, sick = K.eyeC != null, pale = sick ? mix(fur, '#b0b878', 0.4) : '#e8eaee', ink = sick ? '#1a2016' : '#22262e', beak = C.beak, W = [[head, 1]], leg = sick ? '#5a5a34' : '#8a7a52';
        const R = rows([
            [-0.14, 0.252, 0.014, 0.012, 0.014, 16], [-0.1, 0.26, 0.034, 0.028, 0.034, 16], [-0.04, 0.276, 0.049, 0.042, 0.051, 18], [0.02, 0.296, 0.05, 0.043, 0.054, 25], [0.06, 0.322, 0.035, 0.035, 0.041, 45], [0.084, 0.352, 0.021, 0.023, 0.026, 66, 0.3],
            [0.092, 0.385, 0.0155, 0.0175, 0.0185, 92, 0.7], [0.083, 0.418, 0.0145, 0.0165, 0.0165, 108, 1], [0.071, 0.45, 0.0145, 0.0155, 0.0155, 100, 1], [0.071, 0.48, 0.0155, 0.0155, 0.016, 70, 1], [0.086, 0.503, 0.0185, 0.0165, 0.0165, 22, 1], [0.112, 0.507, 0.0172, 0.0135, 0.0145, -2, 1],
            [0.13, 0.504, 0.0095, 0.0085, 0.0095, -4, 1, 2, beak], [0.18, 0.499, 0.0055, 0.0055, 0.006, -5, 1, 2, beak], [0.228, 0.494, 0.0012, 0.0012, 0.0014, -5, 1, 2, beak],
        ], body, head, fur);
        for (const r of R.slice(6, 12)) r.col = pale;
        sk.section('torso'); T.spine(R);
        sk.section('face');
        T.eye(R, 11.3, 66, 0.0042, { col: sick ? C.eye : '#d8b030', long: 1.1, pupil: '#0e0c08' });
        for (const s of [1, -1]) T.leaf([v3(s * 0.0165, 0.514, 0.118), v3(s * 0.0165, 0.523, 0.095), v3(s * 0.012, 0.52, 0.068), v3(s * 0.005, 0.5, 0.02), v3(s * 0.01, 0.508, 0.07)], W, ink, 0.005);   /* the black brow, drawn out into a plume */
        for (const [x, y, l] of [[0, 0.315, 0.06], [0.012, 0.32, 0.05], [-0.012, 0.32, 0.05]]) T.leaf([v3(x - 0.005, y + 0.02, 0.098), v3(x + 0.005, y + 0.02, 0.098), v3(x + 0.004, y - l * 0.5, 0.096), v3(x, y - l, 0.084), v3(x - 0.004, y - l * 0.5, 0.096)], [[body, 1]], pale, 0.004);
        sk.section('wings');
        for (const [w, t, s] of [[parts.wingL, parts.tipL, 1], [parts.wingR, parts.tipR, -1]]) wing(T, w, t, s, [0.036, 0.305, 0.045], 0.95, fur, mix(fur, '#ffffff', sick ? 0.05 : 0.15), mix(fur, ink, 0.55));
        sk.section('legs');
        for (const L of parts.legs) {
            const s = Math.sign(L.g.position.x) || 1, w = [[L.g, 1]], x = s * 0.022;
            sk.tube([[x * 0.9, 0.265, -0.01, 0.022, 0.028, [[body, 1]]], [x, 0.225, -0.004, 0.014, 0.017, w], [x, 0.19, -0.002, 0.0055, 0.0065, w]].map(([a, b, c, r, rz, q]) => ({ c: T.P(a, b, c), r: r * C.u, rz: rz * C.u, w: q, col: fur })), { seg: 6, cap: true, mat: 'double' });
            T.tube([[x, 0.2, -0.002, 0.0042], [x, 0.12, -0.012, 0.0036], [x, 0.108, -0.014, 0.0052], [x, 0.096, -0.012, 0.0036], [x, 0.008, 0.002, 0.0034]], w, leg, { seg: 5 });
            for (const [a, l] of [[-0.5, 0.036], [0, 0.044], [0.5, 0.036], [Math.PI, 0.026]]) T.tube([[x, 0.007, 0.002, 0.0036], [x + Math.sin(a) * l, 0.0028, 0.002 + Math.cos(a) * l, 0.0018]], w, leg, { seg: 4 });
        }
        sk.section('tail');
        for (const [x, l] of [[0, 0.075], [0.012, 0.068], [-0.012, 0.068]]) T.leaf([v3(x - 0.009, 0.256, -0.12), v3(x + 0.009, 0.256, -0.12), v3(x * 1.4 + 0.009, 0.238, -0.12 - l * 0.8), v3(x * 1.4, 0.232, -0.12 - l), v3(x * 1.4 - 0.009, 0.238, -0.12 - l * 0.8)], [[body, 1]], mix(fur, ink, 0.4), 0.006);
    },
    mark(C, K) { const pale = K.eyeC != null ? mix(C.fur, '#b0b878', 0.3) : '#dfe3e8'; return (s, c, n) => (s === 'torso' && c.z > -0.02 && c.y < 0.36 && (n.y < -0.35 || n.z > 0.55) ? pale : null); },
};

// ---------- the turkey (no sheet): a great bronze barrel, a bare red and blue neck and wattles, the tail raised in a banded fan ----------
export const turkey = {
    h: 0.24, bird: true, joints: (...a) => hen.joints(...a),
    build(sk, d, C) {
        const { body, parts } = d, { head } = parts, T = tools(sk, C.u, 12), fur = C.fur, red = C.comb ?? '#c83a2a', blue = '#8aa0b8', dk = mix(fur, '#14100c', 0.45), br = mix(fur, '#b8783c', 0.35), W = [[head, 1]];
        const R = rows([
            [-0.145, 0.222, 0.022, 0.024, 0.028], [-0.118, 0.212, 0.064, 0.058, 0.07], [-0.06, 0.2, 0.1, 0.088, 0.1], [0.01, 0.193, 0.114, 0.096, 0.112], [0.075, 0.208, 0.1, 0.094, 0.11, 16], [0.115, 0.248, 0.066, 0.068, 0.08, 42, 0.2],
            [0.132, 0.292, 0.032, 0.036, 0.04, 66, 0.7], [0.14, 0.33, 0.0205, 0.0225, 0.0235, 76, 1, 2, red], [0.143, 0.365, 0.0185, 0.0195, 0.02, 72, 1, 2, red], [0.155, 0.392, 0.0205, 0.0185, 0.02, 25, 1, 2, blue], [0.178, 0.396, 0.0165, 0.0145, 0.016, -5, 1, 2, blue], [0.189, 0.391, 0.0085, 0.0085, 0.009, -10, 1, 2, C.beak], [0.214, 0.379, 0.002, 0.002, 0.0025, -22, 1, 2, C.beak],
        ], body, head, fur);
        sk.section('torso'); T.spine(R);
        sk.section('face'); T.eye(R, 9.7, 70, 0.0048, { col: '#1a100c', long: 1 });
        T.tube([[0, 0.402, 0.184, 0.005], [0.008, 0.396, 0.202, 0.0055], [0.014, 0.372, 0.205, 0.005], [0.015, 0.352, 0.2, 0.002]], W, red, { seg: 5 });   /* the snood over its bill */
        T.leaf([v3(0, 0.38, 0.182), v3(0, 0.372, 0.162), v3(0, 0.322, 0.158), v3(0, 0.306, 0.172), v3(0, 0.33, 0.184)], W, red, 0.01);
        T.tube([[0, 0.24, 0.17, 0.007], [0, 0.19, 0.186, 0.006], [0, 0.15, 0.18, 0.002]], [[body, 1]], '#14100e', { seg: 5 });   /* the beard */
        sk.section('wings');
        for (const [w, t, s] of [[parts.wingL, parts.tipL, 1], [parts.wingR, parts.tipR, -1]]) wing(T, w, t, s, [0.076, 0.232, 0.075], 0.72, fur, br, mix(fur, '#14100c', 0.25), 4);
        sk.section('legs');
        for (const L of parts.legs) {
            const s = Math.sign(L.g.position.x) || 1, w = [[L.g, 1]], x = s * 0.042, lc = '#a8786a';
            sk.tube([[x * 0.9, 0.165, -0.005, 0.042, 0.055, [[body, 1]]], [x, 0.112, 0.0, 0.031, 0.038, w], [x, 0.072, -0.006, 0.0115, 0.0135, w]].map(([a, b, c, r, rz, q]) => ({ c: T.P(a, b, c), r: r * C.u, rz: rz * C.u, w: q, col: fur })), { seg: 7, cap: true, mat: 'double' });
            T.tube([[x, 0.078, -0.006, 0.0075], [x, 0.012, 0.004, 0.0065]], w, lc, { seg: 5 });
            for (const [a, l] of [[-0.5, 0.045], [0, 0.054], [0.5, 0.045], [Math.PI, 0.026]]) T.tube([[x, 0.011, 0.004, 0.0065], [x + Math.sin(a) * l, 0.005, 0.004 + Math.cos(a) * l, 0.0035]], w, lc, { seg: 4 });
        }
        sk.section('tail');
        for (let i = 0; i < 13; i++) {
            const a = (-84 + i * 14) * Math.PI / 180, sn = Math.sin(a), cs = Math.cos(a), O = v3(0, 0.225, -0.1), at = (l, o, dz = 0) => v3(O.x + sn * l + cs * o, O.y + cs * l - sn * o, O.z - l * 0.32 - Math.abs(i - 6) * 0.0012 + dz), B = [[body, 1]];
            T.leaf([at(0.02, -0.008), at(0.165, -0.026), at(0.165, 0.026), at(0.02, 0.008)], B, i % 2 ? fur : br, 0.006);
            T.leaf([at(0.165, -0.026), at(0.18, -0.027), at(0.18, 0.027), at(0.165, 0.026)], B, dk, 0.0065);
            T.leaf([at(0.18, -0.027), at(0.2, -0.021), at(0.207, 0), at(0.2, 0.021), at(0.18, 0.027)], B, '#d8c09a', 0.006);
        }
    },
    mark(C) { const dk = mix(C.fur, '#14100c', 0.4), br = mix(C.fur, '#b8783c', 0.3); return (s, c, n) => (s !== 'torso' || c.y > 0.3 ? null : n.y < -0.5 ? dk : c.z > 0.03 && n.z > 0.2 ? br : null); },
};

// ---------- the great frogs (no sheet): squatting, chest up on turned-in arms, great folded thighs, a wide mouth from ear to ear,
// eyes standing out on top; the rot frog: warts and a sick eye ----------
export const frog = {
    h: 0.13, graze: 0, windup: -0.12, hop: true,
    joints: joints4([0.13, 0.05], [0.07, -0.16], [[0.085, 0.095, 0.075], [0.115, 0.05, 0.08]], [[0.075, 0.075, -0.1], [0.15, 0.085, -0.005]]),
    build(sk, d, C) {
        const { body, parts, K } = d, { head } = parts, T = tools(sk, C.u, 14), fur = C.fur, W = [[head, 1]], dk = mix(fur, '#0c1408', 0.4), rot = K.eyeC != null, pale = C.belly;
        const R = rows([
            [-0.175, 0.052, 0.025, 0.02, 0.024, 20], [-0.15, 0.062, 0.07, 0.042, 0.045, 20], [-0.09, 0.085, 0.108, 0.062, 0.066, 20], [-0.02, 0.108, 0.122, 0.068, 0.082, 18], [0.045, 0.128, 0.122, 0.062, 0.085, 10, 0.3], [0.1, 0.136, 0.124, 0.05, 0.068, 0, 1, 2.2],
            [0.145, 0.132, 0.106, 0.038, 0.048, -6, 1, 2.3], [0.18, 0.125, 0.071, 0.025, 0.031, -8, 1, 2.2], [0.198, 0.121, 0.03, 0.012, 0.014, -8, 1],
        ], body, head, fur);
        sk.section('torso'); T.spine(R);
        sk.section('face');
        for (const s of [1, -1]) {
            T.tube([[s * 0.06, 0.165, 0.055, 0.012], [s * 0.066, 0.186, 0.078, 0.028, 0.026], [s * 0.07, 0.19, 0.104, 0.03, 0.028], [s * 0.072, 0.183, 0.128, 0.016]], W, fur, { seg: 8 });
            const c = v3(s * 0.07, 0.19, 0.102), n = v3(s * 0.88, 0.22, 0.42).normalize(), t = v3(0, 1, 0).cross(n).normalize(), u2 = n.clone().cross(t), disc = (r, h, l = 1) => Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 2 * Math.PI; return c.clone().addScaledVector(n, h).addScaledVector(t, Math.cos(a) * r * l).addScaledVector(u2, Math.sin(a) * r); });
            T.leaf(disc(0.0195, 0.0265), W, rot ? C.eye : '#c89a2c', 0.007); T.leaf(disc(0.0085, 0.031, 1.5), W, '#0c0a08', 0.004);
            T.tube([[0, 0.112, 0.2, 0.0035], [s * 0.045, 0.114, 0.188, 0.004], [s * 0.09, 0.121, 0.15, 0.004], [s * 0.122, 0.132, 0.1, 0.0035], [s * 0.124, 0.126, 0.07, 0.002]], W, dk, { seg: 4 });   /* the mouth */
            T.leaf([[0, 0.012], [0.011, 0.004], [0.008, -0.01], [-0.008, -0.01], [-0.011, 0.004]].map(([z, y]) => v3(s * 0.124, 0.149 + y, 0.064 + z)), [[body, 0.4], [head, 0.6]], mix(fur, '#6a4a2a', 0.4), 0.006);   /* the ear's drum */
        }
        sk.section('spots');
        for (const [k, a, r, q, e] of [[2, 20, 0.35, 12, 1], [2.9, -16, 0.4, 13, 2], [3.7, 30, 0.35, 11, 3], [2.5, 55, 0.35, 12, 4], [2.4, -52, 0.38, 13, 5], [3.6, -46, 0.33, 11, 6], [4.4, 4, 0.33, 9, 7]]) T.patch(R, k, a, r, q, dk, e, 0.0022);
        if (rot) for (const [k, a, r] of [[1.8, 0, 0.016], [2.4, 34, 0.02], [2.7, -30, 0.017], [3.3, 8, 0.019], [3.6, 56, 0.014], [3.5, -60, 0.016]]) { const q = T.surf(R, k, a), p = h => q.p.clone().addScaledVector(q.n, h).toArray(); T.tube([[...p(-0.006), r], [...p(0.006), r * 0.85], [...p(0.014), r * 0.3]], q.w, '#8a8a4a', { seg: 6 }); }
        sk.section('legs');
        const H = hind(parts), F = front(parts);
        T.legs(H, body, [[0.04, 0.08, -0.12, 0.035, 0.035], [0.092, 0.08, -0.085, 0.041, 0.042], [0.135, 0.09, -0.035, 0.036, 0.036], [0.158, 0.082, -0.002, 0.024, 0.026], [0.162, 0.052, -0.045, 0.023, 0.023], [0.155, 0.024, -0.1, 0.0145, 0.016], [0.157, 0.013, -0.108, 0.014, 0.0125]], 3, fur);
        T.legs(F, body, [[0.06, 0.105, 0.06, 0.03, 0.032], [0.1, 0.088, 0.07, 0.028, 0.03], [0.124, 0.052, 0.072, 0.021, 0.022], [0.116, 0.02, 0.094, 0.0145, 0.0145], [0.113, 0.009, 0.106, 0.014, 0.009]], 2, fur);
        for (const L of H) { T.tube([[L.at.x * 0.156, 0.012, -0.112, 0.011], [L.at.x * 0.164, 0.009, -0.05, 0.0135, 0.0075], [L.at.x * 0.17, 0.007, -0.01, 0.014, 0.006]], [[L.low, 1]], fur); toes(T, L, [0.17, 0.007, -0.016], [-0.55, -0.1, 0.35, 0.8], 0.055, 0.0055, fur, fur); const s = L.at.x, o = v3(s * 0.17, 0.004, -0.014), q = a => v3(s * (0.17 + Math.sin(a) * 0.045), 0.0035, -0.014 + Math.cos(a) * 0.045); T.leaf([o, q(-0.55), q(-0.1), q(0.35), q(0.8)], [[L.low, 1]], mix(fur, pale, 0.3), 0.003); }
        for (const L of F) toes(T, L, [0.113, 0.007, 0.104], [-0.75, -0.2, 0.3, 0.85], 0.042, 0.005, fur, fur);
    },
    mark(C) { const pale = C.belly, side = mix(C.fur, C.belly, 0.45); return (s, c, n) => (s === 'torso' ? (n.y < -0.35 || c.z > 0.03 && c.y < 0.118 ? pale : n.y < 0.1 && c.z < 0.06 ? side : null) : null); },
};

// ---------- the moths (no sheet): a furred body, feathered horns, two pairs of broad wings with an eye on each ----------
export const moth = {
    h: 0.1,
    joints(root, p, K) { const u = K.h / 0.1, y = root.worldToLocal(p.wingL.parent.getWorldPosition(v3())).y; for (const [g, s] of [[p.wingL, 1], [p.wingR, -1]]) { g.scale.setScalar(1); g.quaternion.identity(); setJoint(root, g, s * 0.011 * u, y + 0.008 * u, 0.012 * u); } setJoint(root, p.head, 0, y, 0.034 * u); p.headY = p.head.position.y; p.mothY = y / u; },
    build(sk, d, C) {
        const { body, parts, K } = d, { head } = parts, T = tools(sk, C.u, 10), y = parts.mothY, fur = C.fur, sick = K.eyeC != null, soft = mix(fur, '#ffffff', sick ? 0.15 : 0.4), dk = mix(fur, sick ? '#0c1006' : '#3a6a4a', 0.55), W = [[head, 1]];
        const R = rows([[-0.062, y - 0.006, 0.003, 0.003, 0.003], [-0.05, y - 0.004, 0.0085, 0.008, 0.0085], [-0.028, y, 0.0125, 0.0115, 0.012], [-0.006, y + 0.002, 0.0125, 0.012, 0.012], [0.012, y + 0.003, 0.0165, 0.016, 0.015], [0.028, y + 0.002, 0.013, 0.013, 0.012, 0, 0.5], [0.04, y, 0.0115, 0.0105, 0.01, 0, 1], [0.051, y - 0.002, 0.004, 0.004, 0.004, 0, 1]], body, head, fur);
        for (const i of [4, 5]) R[i].col = soft; R[1].col = R[2].col = mix(fur, dk, 0.3); sk.section('torso'); T.spine(R);
        sk.section('face');
        for (const s of [1, -1]) {
            T.tube([[s * 0.0095, y + 0.002, 0.041, 0.002], [s * 0.0115, y + 0.002, 0.044, 0.0052], [s * 0.0095, y + 0.001, 0.048, 0.002]], W, sick ? C.eye : '#1a201c', { seg: 6 });
            T.leaf([v3(s * 0.004, y + 0.009, 0.044), v3(s * 0.012, y + 0.019, 0.055), v3(s * 0.026, y + 0.028, 0.068), v3(s * 0.034, y + 0.03, 0.071), v3(s * 0.024, y + 0.021, 0.056)], W, dk, 0.0016);
        }
        sk.section('wings');
        for (const [w, s] of [[parts.wingL, 1], [parts.wingR, -1]]) {
            const B = [[w, 1]], P = (x, z, h = 0) => v3(s * x, y + 0.008 + h, z), ring = (x, z, r, h, n = 7) => Array.from({ length: n }, (_, i) => P(x + Math.cos(i / n * 6.283) * r, z + Math.sin(i / n * 6.283) * r, h));
            T.leaf([P(0.008, -0.004, -0.0025), P(0.05, 0.004, -0.0025), P(0.082, -0.022, -0.0025), P(0.078, -0.055, -0.0025), P(0.05, -0.078, -0.0025), P(0.026, -0.066, -0.0025)], B, soft, 0.0022);
            T.leaf([P(0.008, 0.026), P(0.05, 0.058), P(0.098, 0.066), P(0.122, 0.054), P(0.108, 0.018), P(0.075, -0.008), P(0.01, -0.002)], B, fur, 0.0024);
            T.leaf([P(0.096, 0.0655, 0.0004), P(0.122, 0.054, 0.0004), P(0.108, 0.018, 0.0004), P(0.075, -0.008, 0.0004), P(0.096, 0.021, 0.0004), P(0.106, 0.05, 0.0004)], B, dk, 0.0028);   /* the dark hem */
            T.leaf(ring(0.069, 0.032, 0.0135, 0.0005), B, dk, 0.003); T.leaf(ring(0.069, 0.032, 0.0085, 0.0008), B, sick ? C.eye : '#f4f0c0', 0.0036); T.leaf(ring(0.054, -0.036, 0.0095, -0.002), B, dk, 0.003); T.leaf(ring(0.054, -0.036, 0.0055, -0.0017), B, sick ? C.eye : '#f4f0c0', 0.0036);
        }
    },
    mark() { return () => null; },
};

export const SHAPES2 = { sheep, goat, dog, bear, cat, lion, llama, cervid, rodent, snake, heron, turkey, frog, moth };
