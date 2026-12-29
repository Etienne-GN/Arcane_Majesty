// Four-legged gaits (0.64, A6): the real footfall orders, blended by speed — the horse's four-beat walk, diagonal trot,
// three-beat canter and gallop; the wolf's trot and lope; the deer's bound. Shared by the game and the Sculptor.
//
// A gait: when in the stride each foot strikes the ground (0…1 of the cycle; LF RF LH RH), how long it bears weight (duty),
// how far the legs reach, how much the lower leg folds as it swings forward, and how the body rides (bounces per stride,
// pitch). A leg in stance sweeps back at an even pace (the hoof planted while the body passes over it); in the swing it
// comes forward folded, and unfolds to reach.
const G = {
    walk:   { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75, duty: 0.66, reach: 0.32, fold: 0.55, bobN: 2, bob: 0.015, pitch: 0.012, nodN: 2, nod: 0.07 },
    trot:   { LH: 0.5, LF: 0, RH: 0, RF: 0.5, duty: 0.45, reach: 0.42, fold: 0.85, bobN: 2, bob: 0.045, pitch: 0.01, nodN: 2, nod: 0.03 },
    canter: { LH: 0, RH: 0.3, LF: 0.3, RF: 0.58, duty: 0.4, reach: 0.55, fold: 0.95, bobN: 1, bob: 0.06, pitch: 0.07, nodN: 1, nod: 0.12 },
    gallop: { LH: 0, RH: 0.1, LF: 0.42, RF: 0.52, duty: 0.3, reach: 0.68, fold: 1.05, bobN: 1, bob: 0.07, pitch: 0.09, nodN: 1, nod: 0.14 },
    bound:  { LH: 0, RH: 0.04, LF: 0.46, RF: 0.5, duty: 0.28, reach: 0.72, fold: 1.1, bobN: 1, bob: 0.14, pitch: 0.16, nodN: 1, nod: 0.1 },
};
const NUM = ['duty', 'reach', 'fold', 'bobN', 'bob', 'pitch', 'nodN', 'nod'], FEET = ['LF', 'RF', 'LH', 'RH'];
const wrap = x => x - Math.floor(x);

// A creature's gaits: bands [[gait, from speed (m/s)], …] in order; hz(speed) its strides a second.
export const HORSE_GAITS = { bands: [['walk', 0], ['trot', 2.6], ['canter', 5.6], ['gallop', 8.2]], hz: s => 0.55 + s * 0.17 };
export const WOLF_GAITS = { bands: [['walk', 0], ['trot', 1.8], ['canter', 4.2], ['gallop', 5.8]], hz: s => 0.9 + s * 0.3 };
export const DEER_GAITS = { bands: [['walk', 0], ['trot', 1.8], ['bound', 4.2]], hz: s => 0.8 + s * 0.2 };
// (2026-12-26: the glade's others, on their own legs)
export const COW_GAITS = { bands: [['walk', 0], ['trot', 2.4], ['canter', 4.6]], hz: s => 0.45 + s * 0.24 };
export const BOAR_GAITS = { bands: [['walk', 0], ['trot', 1.5], ['gallop', 4.2]], hz: s => 0.9 + s * 0.36 };
export const FOX_GAITS = { bands: [['walk', 0], ['trot', 1.3], ['canter', 3.4], ['gallop', 5]], hz: s => 1.1 + s * 0.42 };
export const RABBIT_GAITS = { bands: [['bound', 0]], hz: s => 1.3 + s * 0.38 };
export const SHEEP_GAITS = { bands: [['walk', 0], ['trot', 1.6], ['bound', 4]], hz: s => 0.8 + s * 0.32 };
export const SCURRY_GAITS = { bands: [['walk', 0], ['trot', 0.5], ['bound', 1.8]], hz: s => Math.min(7, 1.4 + s * 1.7) };
export const BEAR_GAITS = { bands: [['walk', 0], ['trot', 2.4], ['gallop', 4.4]], hz: s => 0.6 + s * 0.22 };
export const CROC_GAITS = { bands: [['walk', 0], ['trot', 1.6]], hz: s => Math.min(3.6, 0.5 + s * 1.1) };
export const LIZARD_GAITS = { bands: [['walk', 0], ['trot', 0.5]], hz: s => Math.min(6.5, 1 + s * 3.2) };
const BLEND = 0.9;   // (m/s below the next gait's speed over which one turns into the other)

// The gait at a speed: the band's, eased into the next one's just below it
export function gaitAt(cfg, speed) {
    const B = cfg.bands; let i = 0;
    while (i + 1 < B.length && speed >= B[i + 1][1]) i++;
    const a = G[B[i][0]], nx = B[i + 1];
    const t = nx ? Math.min(1, Math.max(0, (speed - (nx[1] - BLEND)) / BLEND)) : 0;
    if (!t) return { ...a, name: B[i][0] };
    const b = G[nx[0]], o = { name: t < 0.5 ? B[i][0] : nx[0] };
    for (const f of NUM) o[f] = a[f] + (b[f] - a[f]) * t;
    for (const f of FEET) { let d = b[f] - a[f]; d -= Math.round(d); o[f] = wrap(a[f] + d * t); }
    return o;
}

// A leg's angles at the stride's phase p (0…1): { up (the upper joint's rotation.x: + = the foot back), low (the lower
// joint's fold) }. foot: 'LF' | 'RF' | 'LH' | 'RH'.
export function legAt(g, p, foot, amp = 1) {
    const u = wrap(p - g[foot]), front = foot[1] === 'F';
    let up, low;
    if (u < g.duty) { up = -g.reach + 2 * g.reach * (u / g.duty); low = front ? 0 : 0.08; }   // stance: planted, swept back evenly
    else { const v = (u - g.duty) / (1 - g.duty); up = g.reach * Math.cos(Math.PI * v); low = Math.sin(Math.PI * Math.min(1, v * 1.15)) * g.fold * (front ? 1 : 0.8); }   // swing: forward, folded, then reaching
    const lean = (front ? -1 : 1) * Math.max(0, g.reach - 0.4) * 0.35;   // (fast: the forelegs reach out ahead, the hind ones drive from behind)
    return { up: (up + lean) * amp, low: Math.max(0, low) * amp };
}

// The body's ride at phase p: { y (the bounce), pitch (+ = nose down), nod (the neck) }
export function rideAt(g, p, amp = 1) {
    return {
        y: g.bob * (0.5 + 0.5 * Math.cos(2 * Math.PI * g.bobN * p)) * amp,
        pitch: g.pitch * Math.sin(2 * Math.PI * p) * amp,
        nod: g.nod * Math.sin(2 * Math.PI * g.nodN * p + 0.6) * amp,
    };
}

// Which foot a leg is: front by its z (or its own flag), left by x > 0 (the creature faces +z)
export const footOf = (x, front) => (x > 0 ? 'L' : 'R') + (front ? 'F' : 'H');

// One step for a whole creature: advances st.p by the stride rate; returns { g, ride, amp }. st: { p }
export function stride(cfg, st, speed, dt) {
    const g = gaitAt(cfg, speed), amp = Math.min(1, speed / 0.8);
    st.p = wrap((st.p ?? 0) + dt * (speed > 0.05 ? cfg.hz(speed) : 0));
    return { g, amp, ride: rideAt(g, st.p, amp) };
}
