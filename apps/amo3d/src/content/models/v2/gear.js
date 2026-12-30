// Travellers' gear for sculpted characters (2026-12-30, first made for Elira and Tavi): what hangs on a body and moves
// with it — straps, buckles, belts, sheathed daggers, pouches, tooled bracers, sleeves, skirts and torn cloaks on three
// joints of their own. Built on the sculpting kit (kit.js); each character gives their own measures and colours.
import * as THREE from 'three';
import { LITE } from '../../../engine/lib.js';
import { V3, col, clamp, sm, mix, PI, TAU, rnd, curve } from './kit.js';

export const tone = (c, k) => col(c).multiplyScalar(k);
export const tooth = (j, k) => (j % 2 ? -1 : 0.55) * (0.5 + rnd(j + k));   // a torn edge

/** SK: the skirt's table [y, half-width, front, back, how far it is on its joints]; TOPY: where a skirt leaves the body. */
export function gearKit(K, { root, hips, spine, arms, legs, SK, stitch = '#8a6a48' }) {
    const { grid, box, trace, path, soft, axial, on, CZ, at, limbSurf, facesOf, tagOf, bp, cast } = K;
    const pivot = () => { const g = new THREE.Group(); g.position.copy(hips.worldToLocal(root.localToWorld(V3(0, 1.07, CZ)))); hips.add(g); return g; }, back = pivot(), flapL = pivot(), flapR = pivot(); root.updateMatrixWorld(true);
    const wrapA = th => (th > PI ? th - TAU : th);
    /** A point of the skirt (coat, cloak): it falls from the waist clear of the body, in folds, on the hips and the three joints. */
    const skirt = (y, th, o = 0, T = SK, fold = 0.045) => {
        const [w, df, db, k0] = curve(T, y), a = wrapA(th), f = 1 + fold * (Math.sin(th * 7 + 0.6) + 0.4 * Math.sin(th * 15 + 1)) * sm(1.05, 0.45, y), c = Math.cos(th), sn = Math.sin(th), x = sn * (w * f + o), z = c * ((c > 0 ? df : db) * f + o), r = Math.hypot(x, z);
        const need = y > 0.8 && y < 1.5 ? Math.max(...[-0.14, 0, 0.14].map(d => on(y, th + d).r)) + 0.013 + o : 0, m = clamp(need / r, 1, 1.35), k = clamp(k0), fl = a > 0 ? flapL : flapR, bb = sm(1.75, 2.35, Math.abs(a)), up = sm(1.04, 1.18, y);
        return { p: V3(x * m, y, CZ + z * m), w: [[spine, up], [hips, (1 - up) * (1 - k)], [fl, (1 - up) * k * (1 - bb)], [back, (1 - up) * k * bb]].filter(([, q]) => q > 1e-3) };
    };
    const hipW = q => { q.w = [[hips, 1]]; return q; };
    /** A buckle: a frame and its pin, on a point { p, w }. */
    const buckle = (nm, q, { w = 0.018, h = 0.021, t = 0.004, tilt = 0, k = '#8a7650', lift = 0.004, f = axial(q.p) } = {}) => {
        const x = V3(f.z, 0, -f.x).normalize().applyAxisAngle(f, tilt), u = f.clone().cross(x).normalize(), c = q.p.clone().addScaledVector(f, lift);
        for (const [i, dx, dy, a, b] of [[0, 0, 1, w, t], [1, 0, -1, w, t], [2, 1, 0, t, h], [3, -1, 0, t, h], [4, 0.12, 0, w * 0.8, t * 0.6]]) box(`${nm}${i}`, c.clone().addScaledVector(x, dx * (w - t)).addScaledVector(u, dy * (h - t)), x.clone().multiplyScalar(a), f.clone().multiplyScalar(0.0036), u.clone().multiplyScalar(b), k, q.w);
    };
    /** A strap over the body along [y, th, off]…; returns its points. */
    const strap = (nm, A, wd, c, lo, m = LITE ? 9 : 18) => { const P = path(A, m); trace(nm, P.map(([y, t, o]) => soft(y, t, o)), axial, wd, c, { round: 0.0035, taper: 1, edge: lo }); return P; };
    /** A belt round the hips over whatever hangs there. */
    const belt = (nm, y0, h, { tilt = 0, ph = 0, off = 0.01, c, lo, m = LITE ? 24 : 40 }) => { const Y = th => y0 + tilt * Math.cos(th - ph);
        grid(nm, [[-1, -0.006], [-0.84, 0.001], [-0.5, 0.0035], [0.5, 0.0035], [0.84, 0.001], [1, -0.006]].map(([e, o]) => Array.from({ length: m }, (_, j) => { const th = j / m * TAU, q = hipW(skirt(clamp(Y(th), 0.86, 1.12), th, off + o)); q.p.y = Y(th) + e * h / 2; return q; })), i => (i === 0 || i === 5 ? tone(lo, 0.6) : i === 1 || i === 4 ? tone(lo, 1) : tone(c, 1)), { closed: true });
        return (th, o = 0) => { const q = hipW(skirt(clamp(Y(th), 0.86, 1.12), th, off + 0.0035 + o)); q.p.y = Y(th); return q; }; };
    /** A strap's end hanging from a belt. */
    const tongue = (nm, q, len, wd, c, lo, { lean = 0, tip = '#8a7650' } = {}) => { const f = axial(q.p), x = V3(f.z, 0, -f.x), P = k => ({ p: q.p.clone().addScaledVector(x, lean * k).add(V3(0, -len * k, 0)).addScaledVector(f, 0.004 + 0.012 * k), w: q.w }), Q = [0, 0.3, 0.6, 0.85, 1].map(P); trace(nm, Q, () => f, wd, c, { round: 0.003, taper: 0.45, edge: lo }); if (tip) box(`${nm}T`, P(1).p, x.clone().multiplyScalar(wd * 0.27), f.clone().multiplyScalar(0.003), V3(0, wd * 0.4, 0), tip, q.w); };
    // a turned solid along an axis: [how far, radius, flat]…
    const turned = (nm, c, d, f, T, k, w, m = LITE ? 6 : 10) => { const ax = d.clone().normalize(), sd = ax.clone().cross(f).normalize(), nn = sd.clone().cross(ax).normalize(); grid(nm, T.map(([l, r, fl = 1]) => Array.from({ length: m }, (_, i) => { const a = i / m * TAU; return { p: c.clone().addScaledVector(ax, l).addScaledVector(sd, Math.cos(a) * r).addScaledVector(nn, Math.sin(a) * r * fl), w }; })), typeof k === 'function' ? k : () => col(k), { closed: true }); };
    /** A dagger in its sheath: c the mouth of the sheath, d down the blade, f out of the body. */
    const dagger = (nm, c, d, f, w, { len = 0.17, grip = 0.085, r = 0.0125, sheath, lo, wrap, metal = '#8f8c86' }) => {
        turned(`${nm}S`, c, d, f, [[-0.004, 0.0001], [-0.004, r * 1.5, 0.6], [0.012, r * 1.62, 0.6], [0.016, r * 1.35, 0.55], [len * 0.55, r * 1.2, 0.5], [len * 0.86, r * 0.8, 0.5]], i => (i === 1 || i === 2 ? tone(lo, 1.1) : tone(sheath, 1)), w);
        turned(`${nm}C`, c, d, f, [[len * 0.8, r * 1.02, 0.6], [len * 0.84, r * 1.05, 0.6], [len * 0.97, r * 0.45, 0.6], [len, 0.0005]], metal, w);
        const up = d.clone().negate(), sd = up.clone().cross(f).normalize(); turned(`${nm}G`, c, up, f, [[0.008, r * 0.62], ...Array.from({ length: 7 }, (_, i) => [0.012 + i * (grip - 0.012) / 6, r * (i % 2 ? 0.92 : 0.76)])], (i) => tone(wrap, i % 2 ? 1.1 : 0.75), w);
        turned(`${nm}P`, c, up, f, [[grip - 0.002, r * 0.8], [grip + 0.004, r * 1.15], [grip + 0.014, r * 1.2], [grip + 0.022, r * 0.8], [grip + 0.025, 0.0005]], metal, w);
        turned(`${nm}X`, c.clone().addScaledVector(up, 0.006).addScaledVector(sd, -0.034), sd, f, [[0, 0.0005], [0.003, 0.0052], [0.02, 0.0036], [0.034, 0.0055], [0.048, 0.0036], [0.065, 0.0052], [0.068, 0.0005]], metal, w);
    };
    /** A pouch hanging at [y, th]: its bag, its flap, a small strap and buckle. */
    const pouch = (nm, y, th, w, { a = 0.05, b = 0.058, d = 0.024, c, lo, metal = '#8a7650', off = 0.03 }) => {
        const q = skirt(y, th, off), f = axial(q.p), x = V3(f.z, 0, -f.x), u = V3(0, 1, 0), P = (dx, dy, dz) => ({ p: q.p.clone().addScaledVector(x, dx).addScaledVector(u, dy).addScaledVector(f, dz), w }), n = LITE ? 10 : 18;
        const ring = (A, D, dy, sag = 0) => Array.from({ length: n }, (_, i) => { const t = i / n * TAU, e = 0.42, X = Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** e, Z = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** e; return P(X * A, dy + sag * (1 - X * X), Z * D); });
        grid(`${nm}B`, [ring(a * 0.02, d * 0.02, -b), ring(a * 0.78, d * 0.72, -b), ring(a * 0.96, d * 0.98, -b * 0.82), ring(a, d * 1.08, -b * 0.3), ring(a * 0.97, d, b * 0.4), ring(a * 0.9, d * 0.8, b * 0.85), ring(a * 0.05, d * 0.05, b * 0.9)], i => tone(c, [0.6, 0.65, 0.85, 1, 0.95, 0.9, 0.9][i]), { closed: true });
        const FL = (k, o) => Array.from({ length: 9 }, (_, j) => { const X = j / 4 - 1, dip = 1 - X * X; return k < 0.3 ? P(X * a * 1.02, b * (0.88 + 0.1 * Math.sin(k / 0.3 * PI)), mix(-d * 0.7, d * 0.7, k / 0.3) + o * 0.4) : P(X * a * 1.03, mix(b * 0.86, -b * (0.02 + 0.32 * dip), (k - 0.3) / 0.7), d * (0.98 + 0.12 * dip) + 0.004 + o); });
        grid(`${nm}F`, [0, 0.15, 0.3, 0.5, 0.75, 1].map(k => FL(k, 0.002)), (i, j) => tone(c, 1.12 - 0.05 * i)); trace(`${nm}E`, FL(1, 0.0025), () => f, 0.006, lo, { round: 0.002, taper: 1 });
        trace(`${nm}S`, [0.8, 0.3, -0.2, -0.62].map(k => P(0, b * k, d * 1.12 + 0.0075)), () => f, 0.017, lo, { round: 0.002, taper: 0.8 }); buckle(`${nm}K`, P(0, -b * 0.36, d * 1.12 + 0.006), { w: 0.012, h: 0.0125, t: 0.003, k: metal, f });
        for (const e of [-1, 1]) trace(`${nm}L${e}`, [P(e * a * 0.62, b * 0.6, -d * 0.2), P(e * a * 0.62, b * 1.2, d * 0.1), P(e * a * 0.62, b * 1.75, -d * 0.4)], () => f, 0.017, lo, { round: 0.002, taper: 1 });
    };
    /** Curls of tooling along a surface: surf(u, v) from (u0, v0) to (u1, v1). */
    const vine = (nm, surf, u0, v0, u1, v1, n, su, sv, c, hi, outAt = axial, wd = 0.0032) => {
        const L = 10, stem = k => [mix(u0, u1, k), mix(v0, v1, k) + Math.sin(k * n * 1.7) * sv * 0.35]; trace(nm, Array.from({ length: L + 1 }, (_, i) => surf(...stem(i / L))), outAt, wd, c); if (LITE) return;
        for (let i = 0; i < n; i++) { const k = (i + 0.4) / n, [u, v] = stem(k), d = i % 2 ? 1 : -1, z = 0.75 + 0.5 * rnd(i + n * 7); trace(`${nm}c${i}`, Array.from({ length: 7 }, (_, j) => { const a = j / 6 * 4.4, R = z * (1 - j / 6 * 0.62); return surf(u + su * Math.sin(a) * R, v + d * sv * (1 - Math.cos(a) * R / z) * z); }), outAt, wd * 0.85, i % 3 ? c : hi); }
    };
    /** An arm measured: its sleeve, its tooled bracer. */
    const arm = (sd, s) => {
        const up = arms[sd].upper, fo = arms[sd].fore, ARM = facesOf(v => /^arms\./.test(tagOf(v)) && bp.getX(v) * s > 0), UY = at(up).y, FY = at(fo).y, fa = s * PI / 2, M = LITE ? 14 : 24;
        const top = o => limbSurf(ARM, [UY - 0.02, UY - 0.06, UY - 0.1, UY - 0.15, UY - 0.2, UY - 0.25], [[up, 1]], { top: o }), U = top(0.082), L = limbSurf(ARM, [FY + 0.01, FY - 0.03, FY - 0.07, FY - 0.11, FY - 0.15, FY - 0.19, FY - 0.23, FY - 0.26], [[fo, 1]], { top: 0.068 });
        const mid = Q => y => Q(y, 0).p.lerp(Q(y, PI).p, 0.5), outOf = Q => { const c = mid(Q); return p => { const q = c(p.y); return V3(p.x - q.x, 0, p.z - q.z).normalize(); }; }, oU = outOf(U), oL = outOf(L);
        const elbow = y => { const k = sm(FY + 0.03, FY - 0.03, y); return [[up, 1 - k], [fo, k]].filter(([, w]) => w > 1e-3); }, any = (y, a, o) => { const k = sm(FY + 0.045, FY + 0.005, y), A = U(Math.max(y, UY - 0.25), a, o), B = L(y, a, o); A.p.y = y; return { p: A.p.lerp(B.p, k), w: elbow(y) }; };
        /** a sleeve from the shoulder to y1 below the elbow, loose by `ease`, creased at the elbow */
        const sleeve = (c, { y1 = -0.09, ease = 0.006, crease = 0.004, rows = LITE ? 9 : 16 } = {}) => grid(`slv${sd}`, Array.from({ length: rows }, (_, i) => { const y = mix(UY - 0.03, FY + y1, i / (rows - 1)); return Array.from({ length: M }, (_, j) => { const a = j / M * TAU; return any(y, a, ease + crease * (Math.sin(i * 1.9 + a * 1.3) * (0.5 + sm(0.13, 0.02, Math.abs(y - FY))) + 0.6 * Math.sin(a * 4 + i)) * (i && i < rows - 1 ? 1 : 0)); }); }), (i, j) => tone(c, 0.94 + 0.14 * Math.sin(i * 1.9 + j / M * TAU * 1.3)), { closed: true });
        /** the bracer: a leather plate wrapped round the forearm, wide at the elbow, pointed there on the outside, tooled */
        const bracer = ({ c, lo, hi, y0 = -0.07, y1 = -0.245, straps = lo, flare = 0.014, scroll = true, metal = '#8a7650' }) => {
            const V = [[0, -0.001], [0.015, 0.009], [0.06, 0.0085], [0.3, 0.0065], [0.6, 0.0055], [0.94, 0.006], [0.985, 0.0065], [1, 0]], Y = (v, a) => FY + mix(y0, y1, v) + (0.026 * Math.pow(Math.max(0, Math.cos(a - fa)), 3)) * (1 - v) - 0.014 * Math.pow(Math.max(0, Math.cos(a - fa)), 3) * sm(0.7, 1, v), P = (v, a, o = 0) => L(Y(v, a), a, o + flare * Math.pow(1 - v, 2) * (0.35 + 0.65 * Math.max(0, Math.cos(a - fa))));
            grid(`brc${sd}`, V.map(([v, o]) => Array.from({ length: M }, (_, j) => P(v, j / M * TAU, o))), (i, j) => tone(i === 1 || i === 6 ? lo : c, i === 0 || i === 7 ? 0.5 : 1), { closed: true });
            for (const [i, v] of [[0, 0.045], [1, 0.95]]) trace(`brE${sd}${i}`, Array.from({ length: M + 1 }, (_, j) => P(v, j / M * TAU, 0.0085)), oL, 0.0055, lo, { round: 0.002, taper: 1 });
            const PL = (v, u, o) => P(mix(0.1, 0.9, v), fa + u * 1.05, 0.0085 + o); trace(`brP${sd}`, [[0, -0.85], [0.5, -0.95], [1, -0.6], [1.04, 0], [1, 0.6], [0.5, 0.95], [0, 0.85], [-0.05, 0], [0, -0.85]].map(([v, u]) => PL(v, u, 0)), oL, 0.0055, hi, { round: 0.0018, taper: 1 });
            if (scroll) for (const e of [-1, 1]) vine(`brV${sd}${e}`, (u, v) => PL(u, v, 0.0008), 0.06, e * 0.12, 0.93, e * 0.3, 5, 0.045, 0.24, hi, hi, oL, 0.0034); else for (const [i, v0, v1] of [[0, 0.1, 0.42], [1, 0.35, 0.68], [2, 0.62, 0.92]]) for (const e of [-1, 1]) trace(`brV${sd}${i}${e}`, [PL(v0, e * 0.8, 0), PL(v1, 0, 0.001)], oL, 0.0034, hi, { taper: 0.6 });
            for (const [i, v] of [[0, 0.2], [1, 0.52], [2, 0.8]]) { trace(`brS${sd}${i}`, Array.from({ length: 9 }, (_, j) => P(v, fa + PI + mix(-1.35, 1.35, j / 8), 0.0085)), oL, 0.0135, straps, { round: 0.0025, taper: 1 }); if (!LITE) buckle(`brK${sd}${i}`, P(v, fa - s * 2, 0.009), { w: 0.0085, h: 0.0095, t: 0.0024, k: metal, lift: 0.002, f: oL(P(v, fa - s * 2, 0.009).p) }); }
        };
        /** a pad over the shoulder: el from the top down, its edge torn or smooth */
        const o0 = at(up, -s * 0.01, -0.03, 0), sh = (el, a, off) => { const d = V3(s * Math.cos(el) * Math.cos(a), Math.sin(el) * Math.cos(a), Math.sin(a)), h = clamp(cast(ARM, o0, d)?.r ?? 0.07, 0.062, 0.088); return { p: o0.clone().addScaledVector(d, h + off), w: [[up, 0.6], [spine, 0.4]] }; }, oS = p => p.clone().sub(o0).normalize();
        const pad = (nm, e0, e1, wa, off, c, lo, { torn = 0, st = null } = {}) => { const m = LITE ? 8 : 14, row = (k, o) => Array.from({ length: m + 1 }, (_, j) => { const a = mix(-wa, wa, j / m); return sh(mix(e0, e1 + torn * tooth(j, 77 + s) - 0.1 * Math.cos(a / wa * PI / 2), k), a, off + o + 0.006 * Math.sin(k * PI)); }); grid(nm, [0, 0.25, 0.5, 0.75, 1].map(k => row(k, 0)), (i, j) => tone(c, 0.95 + 0.1 * Math.sin(j * 1.3 + i))); trace(`${nm}E`, row(1, 0.0015), oS, 0.008, lo, { round: 0.002, taper: 1 }); if (st) trace(`${nm}S`, row(0.84, 0.002), oS, 0.0026, st); return row; };
        return { up, fo, UY, FY, U, L, oU, oL, fa, M, ARM, any, sleeve, bracer, sh, oS, pad, o0 };
    };
    /** The skirts follow the legs, hang when the hips tilt, trail with the speed (as Eldrin's coat, Seraphina's cloak). */
    let tail = 0;
    const late = ({ t, dt = 0.016, amp = 0, run = 0, jog = 0, air = 0, hips: hp, swim = 0, fall = 0, seated }) => {
        const hx = hp.rotation.x, tL = legs.L.thigh.rotation.x, tR = legs.R.thigh.rotation.x, wave = Math.sin(t * 3.1) * 0.02 + Math.sin(t * 9) * 0.03 * jog, trail = 0.05 * amp + 0.15 * jog + 0.18 * run + 0.25 * air + 0.55 * fall + 0.5 * swim, behind = Math.max(tL, tR);
        const clear = L => { const a = hx + L.thigh.rotation.x, b = a + L.shin.rotation.x, kz = 0.45 * Math.sin(a), ky = 0.14 + 0.45 * Math.cos(a), fz = kz + 0.4 * Math.sin(b), fy = ky + 0.4 * Math.cos(b); return Math.max(0, Math.atan2(kz + 0.07, ky) - 0.24, fz > 0 ? Math.atan2(fz + 0.09, fy) - 0.29 : 0); }, cL = jog * clear(legs.L), cR = jog * clear(legs.R);
        tail += (Math.min(0.95, Math.max(cL, cR)) - tail) * (1 - Math.exp(-dt * 16));
        back.rotation.x = seated ? 0.12 : Math.max(trail + wave - hx * 0.75 * (1 - swim), behind * 0.62 + 0.02, tail, -hx * 0.18);
        for (const [f, a, sd, c] of [[flapL, tL, 1, cL], [flapR, tR, -1, cR]]) { const up = Math.max(0, -a - Math.max(0, hx) * 0.4); f.rotation.x = seated ? -0.45 : Math.max(-0.22, Math.min(0.62, trail * 0.75 + wave - hx * 0.6 * (1 - swim) + (a > 0 ? a * 0.4 : a * 0.15)), 0.75 * c); f.rotation.z = sd * (seated ? 0.62 : Math.min(0.55, 0.03 + up * 0.35 + 0.4 * fall + 0.12 * air)); }
    };
    return { back, flapL, flapR, joints: [back, flapL, flapR], skirt, hipW, buckle, strap, belt, tongue, turned, dagger, pouch, vine, arm, late };
}
/** A braid: strands crossing down a curve; ring: its metal ends. */
export function braid(K, face, nm, cv, r, n, wAt, { ring = '#8f8c86' } = {}) {
    for (let i = 0; i < n; i++) { const u0 = i / (n + 1.2), u1 = Math.min(1, (i + 2.1) / (n + 1.2)), e = i % 2 ? 1 : -1, P = k => cv.getPoint(mix(u0, u1, k)), T = cv.getTangent((u0 + u1) / 2), sd = T.clone().cross(V3(0, 0, 1)).normalize(), z = 1 - 0.35 * i / n;
        face.lock(new THREE.CatmullRomCurve3([P(0).addScaledVector(sd, e * r * 0.75 * z), P(0.35).addScaledVector(sd, e * r * 0.55 * z).add(V3(0, 0, r * 0.55)), P(0.7).addScaledVector(sd, -e * r * 0.45 * z).add(V3(0, 0, r * 0.2)), P(1).addScaledVector(sd, -e * r * 0.5 * z)]), r * 0.85 * z, r * 0.62 * z, 0.25 + 0.5 * rnd(i), wAt, LITE ? 3 : 5, p => p.clone().add(V3(0, 0, -1)), 0.34); }
    for (const [i, u] of [0.8, 0.87].entries()) { const c = cv.getPoint(u), T = cv.getTangent(u), x = V3(1, 0, 0).addScaledVector(T, -T.x).normalize(), z = T.clone().cross(x), w = wAt(u, c), R = (q, h) => Array.from({ length: 9 }, (_, j) => { const a = j / 9 * TAU; return { p: c.clone().addScaledVector(T, h).addScaledVector(x, Math.cos(a) * r * q).addScaledVector(z, Math.sin(a) * r * q), w }; }); K.grid(`${nm}R${i}`, [R(0.6, -0.006), R(0.92, -0.005), R(1, 0), R(0.92, 0.005), R(0.6, 0.006)], q => tone(ring, q === 2 ? 1.15 : 0.7), { closed: true }); }
}
/** The throat and the open chest in one skin (first shaped for Eldrin): VN(y) = how wide the clothes stand open. */
export function throat(K, { HEAD, EY, HZ, VN, skinTone, skin, head }) {
    const { grid, on, CZ } = K, C = { skin };
    const TY = [EY - 0.137, EY - 0.148, EY - 0.16, 1.548, 1.532, 1.516, 1.5, 1.488, 1.477, 1.465, 1.45, 1.43, 1.405, 1.375, 1.34, 1.3, 1.25], TT = [-1, -0.8, -0.6, -0.42, -0.26, -0.12, 0, 0.12, 0.26, 0.42, 0.6, 0.8, 1], g = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)),
        wide = y => mix(VN(y) + 0.05, 2.3, sm(1.498, 1.53, y)), nk = (y, th) => { const [w, f, b] = curve(HEAD, clamp(y - EY, -0.168, -0.153)), dz = CZ - HZ, sx = Math.sin(th), cz = Math.cos(th); let t = 0.09; for (let i = 0; i < 24; i++) { const z = dz + cz * t, e = ((sx * t) / w) ** 2 + (z / (z > 0 ? f : -b)) ** 2; t *= 1 / Math.sqrt(e); } return t * (1 - 0.35 * sm(1.52, 1.44, y)); }, cord = y => mix(0.13, 0.95, clamp((y - 1.485) / 0.105)), bone = a => 1.482 + 0.022 * clamp(a / 0.9);
      grid('throat', TY.map(y => TT.map(k => { const th = k * wide(y), a = Math.abs(th), q = on(y, th); let r = 0; for (const [dy, dt, w] of [[0, 0, 0.3], [0.022, 0, 0.2], [-0.022, 0, 0.2], [0, 0.18, 0.15], [0, -0.18, 0.15]]) r += w * on(y + dy, th + dt).p.distanceTo(V3(0, y + dy, CZ));
          r = Math.max(r, q.p.distanceTo(V3(0, y, CZ)), mix(nk(y, th), 0, sm(1.46, 1.42, y))); r = mix(r, Math.min(r, mix(Math.max(nk(y, th), 0.058), nk(y, th), sm(1.492, 1.518, y))), sm(1.485, 1.512, y)); r += 0.0022 + 0.0042 * g(a, cord(y), 0.15) * sm(1.478, 1.5, y) * (1 - sm(1.512, 1.545, y)) + 0.006 * g(y, bone(a), 0.009) * sm(0.1, 0.25, a) + 0.004 * g(y, 1.548, 0.014) * g(a, 0, 0.16) - 0.0015 * g(a, 0, 0.1) * (1 - sm(1.42, 1.46, y));
          if (y > 1.487) r = mix(r, Math.min(r, mix(0.08, 0.062, sm(1.49, 1.535, y))), sm(0.36, 0.5, a));   /* (inside the shirt's collar) */ const hd = sm(1.47, EY - 0.15, y), up = 0.034 * Math.sin(Math.min(a, PI / 2)) ** 2 * sm(1.53, EY - 0.137, y);   /* (one skin from the chest to the jaw: it turns with the head little by little; its top under the jaw, higher at the sides) */
          return { p: V3(Math.sin(th) * r, y + up, CZ + Math.cos(th) * r), w: hd > 0 ? [...q.w.map(([b, k]) => [b, k * (1 - hd)]), [head, hd]] : q.w }; })), (i, j, p) => { const y = TY[i], a = Math.abs(TT[j]) * wide(y); return col(C.skin).lerp(skinTone(p.x, p.y - EY, p.z - HZ), sm(1.505, 1.55, y)).multiplyScalar(0.95 - 0.13 * g(y, 1.484, 0.012) * g(a, 0, 0.13) - 0.07 * g(a, 0, 0.09) * (1 - sm(1.42, 1.46, y)) - 0.05 * g(y, bone(a) - 0.017, 0.009) * sm(0.15, 0.3, a)); });
}
