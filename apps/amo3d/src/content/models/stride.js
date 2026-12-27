// The walk, the run and the sprint of a human body (2026-12-27): each leg's angles over one cycle, u = 0 as that foot
// lands. On the ground the foot moves straight back under him at the ground's speed and the leg is solved from it (no
// sliding, no knee guessed); in the air it follows keyed poses: the heel tucked up, the knee driven forward, the reach.
// Angles as the rig's: a positive x swings a hanging limb backward; `pitch` is the foot's own tilt, toe down positive.
import * as THREE from 'three';

const TH = 0.45, SH = 0.38, AN = 0.1, TOE = 0.15, HEEL = 0.06;   /* thigh, knee to ankle, ankle to ground; the toe ahead of the ankle, the heel behind */
const N = 96, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// len: the ground covered in a cycle (m); duty: the part of it a foot is down; land: the ankle ahead of the hip as it lands;
// hip: the hip's height landing, over the foot, leaving; toe: the foot's tilt landing, leaving; fly: the rise between steps
const GAITS = [
    { len: 1.47, duty: 0.6, land: 0.33, hip: [0.865, 0.9, 0.865], toe: [-0.24, 0.62], fly: 0,
      swing: [[0.7, 0.02, 0.98, 0.75], [0.8, -0.36, 0.86, 0.2], [0.91, -0.47, 0.34, -0.2]] },
    { len: 2.61, duty: 0.31, land: 0.24, hip: [0.85, 0.82, 0.86], toe: [-0.06, 0.85], fly: 0.035,
      swing: [[0.42, 0.3, 1.05, 1.25], [0.55, -0.08, 1.7, 1.1], [0.7, -0.68, 1.6, 0.5], [0.83, -0.86, 1.05, 0.05], [0.93, -0.66, 0.62, -0.1]] },
    { len: 3.42, duty: 0.25, land: 0.26, hip: [0.84, 0.81, 0.86], toe: [0.02, 0.95], fly: 0.05,
      swing: [[0.35, 0.42, 1.0, 1.4], [0.48, 0.02, 2.0, 1.5], [0.62, -0.82, 2.0, 0.8], [0.76, -1.2, 1.4, 0.2], [0.89, -0.92, 0.74, -0.05]] },
];

function solve(z, y, h) {   /* the leg reaching the ankle at (z ahead, y up) from a hip at h */
    const dy = h - y, D = Math.min(TH + SH - 0.004, Math.hypot(z, dy));
    const kn = Math.PI - Math.acos((TH * TH + SH * SH - D * D) / (2 * TH * SH)), al = Math.acos((TH * TH + D * D - SH * SH) / (2 * TH * D));
    return [Math.atan2(-z, dy) - al, kn];
}
const reachDown = (th, kn, pitch) => {   /* how far below the hip that leg's lowest point is */
    const a = TH * Math.cos(th) + SH * Math.cos(th + kn);
    return a + Math.max(AN * Math.cos(pitch) + TOE * Math.sin(pitch), AN * Math.cos(pitch) - HEEL * Math.sin(pitch));
};
const TABLES = GAITS.map(g => {
    const K = [], n = 8;
    for (let i = 0; i <= n; i++) {
        const k = i / n, u = k * g.duty, p = g.toe[0] * (1 - sm(0, 0.18, k)) + g.toe[1] * sm(0.45, 1.05, k), back = g.len * u, c = Math.cos(p), s = Math.sin(p);
        const h = k < 0.5 ? g.hip[0] + (g.hip[1] - g.hip[0]) * sm(0, 0.5, k) : g.hip[1] + (g.hip[2] - g.hip[1]) * sm(0.5, 1, k);
        const [z, y] = p >= 0 ? [g.land + TOE - back - TOE * c + AN * s, AN * c + TOE * s] : [g.land - HEEL - back + HEEL * c + AN * s, AN * c - HEEL * s];
        K.push([u, ...solve(z, y, h), p]);
    }
    K.push(...g.swing);
    const m = K.length, at = i => { const w = Math.floor(i / m), r = K[i - w * m]; return [r[0] + w, r[1], r[2], r[3]]; };
    const T = new Float32Array((N + 1) * 3);
    for (let q = 0; q <= N; q++) {
        const u = q / N; let i = 0; while (i < m - 1 && at(i + 1)[0] <= u) i++;
        const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), h = c[0] - b[0], t = (u - b[0]) / h, t2 = t * t, t3 = t2 * t;
        for (let k = 1; k < 4; k++) T[q * 3 + k - 1] = (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * h * (c[k] - a[k]) / (c[0] - a[0]) + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * h * (d[k] - b[k]) / (d[0] - b[0]);
    }
    // in the air between two steps: how high the lower foot is, for the hip to travel a smooth arc from leaving to landing
    const L = new Float32Array(N + 1), R = u => { const i = Math.round(((u % 1) + 1) % 1 * N) * 3; return reachDown(T[i], T[i + 1], T[i + 2]); };
    if (g.duty < 0.5) for (let q = 0; q <= N; q++) {
        const u = (q / N) % 0.5; if (u <= g.duty) continue;
        const k = (u - g.duty) / (0.5 - g.duty), H = g.hip[2] + (g.hip[0] - g.hip[2]) * k + g.fly * 4 * k * (1 - k);
        L[q] = Math.max(0, H - Math.max(R(u), R(u + 0.5)));
    }
    return { T, L };
});

const read = (A, u, c, w) => { const x = (((u % 1) + 1) % 1) * N, i = Math.min(N - 1, Math.floor(x)), f = x - i; return A[i * w + c] * (1 - f) + A[(i + 1) * w + c] * f; };
const blend = (f, jog, run) => { const a = jog < 1 ? f(0) : 0, b = jog > 0 ? f(1) : 0, v = a + (b - a) * jog; return run > 0.001 ? v + (f(2) - v) * run : v; };

/** One leg at u: thigh, knee, the foot's tilt. short: a slow walk's steps, as a part of a full one. */
export function legAt(u, jog, run, short, out) {
    const k = short + (1 - short) * jog;
    out.thigh = blend(g => read(TABLES[g].T, u, 0, 3), jog, run) * k; out.knee = blend(g => read(TABLES[g].T, u, 1, 3), jog, run) * k; out.pitch = blend(g => read(TABLES[g].T, u, 2, 3), jog, run) * k;
    return out;
}
export const liftAt = (u, jog, run) => blend(g => read(TABLES[g].L, u, 0, 1), jog, run);
/** The ground covered in one cycle (two steps), m: longer steps with the speed, but quicker ones too. */
export const strideLen = (speed, jog, run) => { const w = GAITS[0].len * shortAt(speed), j = 2 + 0.14 * speed, r = 2.3 + 0.16 * speed, v = w + (j - w) * jog; return v + (r - v) * run; };
export const shortAt = speed => Math.min(1, Math.max(0.4, 0.42 + 0.33 * speed));

/** Ankles: a joint at the foot of each shin, the body's skin below it given to it (at rest nothing moves). */
export function addAnkles(root, legs) {
    root.updateMatrixWorld(true);
    const made = {}, up = new THREE.Vector3(), done = new Set(), skel = new Set();
    for (const k of ['L', 'R']) { const f = new THREE.Group(); f.position.set(0, -SH, 0); legs[k].shin.add(f); made[k] = f; }
    root.updateMatrixWorld(true);
    root.traverse(o => {
        if (!o.isSkinnedMesh) return;
        const B = o.skeleton.bones, sk = o.skeleton, iL = B.indexOf(legs.L.shin), iR = B.indexOf(legs.R.shin);
        if (iL < 0 && iR < 0) return;
        if (!skel.has(sk)) { skel.add(sk); sk.bones = [...B, made.L, made.R]; sk.boneInverses = [...sk.boneInverses, ...['L', 'R'].map(k => new THREE.Matrix4().copy(made[k].matrixWorld).invert().multiply(o.matrixWorld).multiply(o.bindMatrixInverse))]; sk.boneMatrices = null; sk.boneTexture?.dispose(); sk.boneTexture = null; sk.init?.(); if (!sk.boneMatrices) sk.boneMatrices = new Float32Array(sk.bones.length * 16); sk.update(); }
        const g = o.geometry; if (done.has(g)) return; done.add(g);
        const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, nL = sk.bones.length - 2;
        for (const [k, bone, nb] of [['L', iL, nL], ['R', iR, nL + 1]]) {
            if (bone < 0) continue; const y0 = root.worldToLocal(made[k].getWorldPosition(up)).y;
            for (let v = 0; v < P.count; v++) {
                const y = P.getY(v); if (y > y0 + 0.045) continue;
                for (let q = 0; q < 4; q++) {
                    if (I.getComponent(v, q) !== bone || !W.getComponent(v, q)) continue;
                    const w = W.getComponent(v, q), f = 1 - sm(y0 - 0.015, y0 + 0.045, y); let free = -1; for (let e = 0; e < 4; e++) if (!W.getComponent(v, e)) { free = e; break; }
                    if (f > 0.995 || free < 0) { if (f > 0.5) I.setComponent(v, q, nb); } else { W.setComponent(v, q, w * (1 - f)); I.setComponent(v, free, nb); W.setComponent(v, free, w * f); }
                    break;
                }
            }
        }
        I.needsUpdate = W.needsUpdate = true;
    });
    return made;
}
