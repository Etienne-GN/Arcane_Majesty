// The Summit of Despair, rebuilt from scratch (2026-12-06; the plan is in docs/3d/SUMMIT_PLAN.md).
//
// The user: "The mountain near Thaloria (the horn behind the Citadel, eldoria.js WEST_PEAKS) is awesome; this is the kind
// of mountain I want. The Summit of Despair should look like this, but even bigger. The mountains around the Summit should
// look like this, so they are unclimbable: only the pass through the Summit lets someone go through."
//
// So the Summit is a great craggy horn (~950 m), shaped like the horn west of Thaloria (a cone ph·(1−d/r)^1.7 roughened
// by ridged noise). A chain of lesser horns (450–720 m) along the Divide closes the north. Their flanks are too steep to
// climb: the open world makes you slide on them (stream.js slopeAt). The one way through is a cleft over the Summit's
// west shoulder:
//   - a valley climbs from the Approach to the cleft (the south side), its walls the horns' cliffs;
//   - a switchback trail is cut into the valley's floor;
//   - the Summit Pass sits on a ledge in the cleft (Malphas waits there; the ring of old stones);
//   - on the north side, a second valley winds down to the river, where a bridge crosses to the Sylvan Sanctuary's bank.
// The trail, its ledges and the bridge are drawn by the Summit's place (content/summitPass.js), on this land.
// x east, z south (north is −z), metres.
import { fbm } from '../../engine/lib.js';

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- the horns: [x, z, height, radius] ----------
export const SUMMIT_PEAK = [3250, -2105, 950, 620];   // the Summit of Despair itself
export const HORNS = [
    SUMMIT_PEAK,
    [2800, -2185, 720, 430],    // the pass's west wall
    [2470, -2165, 640, 400],    // the Divide, west of the pass
    [2170, -2150, 560, 370],
    [1985, -2420, 540, 340],    // the spur north to the northern range (the river cuts a gorge through it)
    [1995, -2700, 600, 380],
    [3575, -1935, 620, 340],    // east of the Summit, toward the sea
    [3905, -1865, 520, 330],
    [4250, -1885, 470, 320],
    [4600, -1890, 420, 320],
];
// Places the horns keep clear of: [x, z, r0 (no mountain inside), r1 (full mountain beyond)].
const KEEP = [
    [2745, -1847, 90, 230],     // the Approach (summit_of_despair)
    [2200, -1908, 150, 330],    // the East Road
    [2475, -2448, 110, 300],    // the Sylvan Sanctuary
    [3245, -2558, 140, 330],    // the Fire Gate
    [3465, -2392, 240, 420],    // the Inferno Labyrinth's caldera
    [3740, -2062, 110, 260],    // the Ruins of Eldoria
    [1980, -1375, 500, 800],    // Eldrin's glade and its range
];
// The valley from the Sanctuary east to the Fire Gate (the way the story goes on), kept open: [polyline, r0, r1].
const VALES = [[[[2470, -2445], [2760, -2420], [3020, -2450], [3200, -2530]], 70, 230]];

// ---------- the way through ----------
export const PASS = { x: 3010, z: -2140, h: 175, r: 16 };   // the Summit Pass: a ledge in the cleft
// The valleys' axes (from their low end to the pass), their floors' heights, their widths at either end.
const SOUTH = { axis: [[2745, -1952], [2860, -2030], [PASS.x, PASS.z]], h0: 15, w0: 72, w1: 20, legs: 14 };
const NORTH = { axis: [[2768, -2312], [2860, -2245], [2925, -2190], [PASS.x, PASS.z]], h0: 1.2, w0: 60, w1: 20, legs: 15 };
export const BRIDGE = { x: 2768, z0: -2312, z1: -2374, w: 3.2 };   // over the river, to the Sanctuary's bank

function axisLen(a) { let L = 0; for (let i = 1; i < a.length; i++) L += Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]); return L; }
function axisAt(a, s) {   // the point at arc length s, and the unit normal there
    for (let i = 1; i < a.length; i++) {
        const [ax, az] = a[i - 1], [bx, bz] = a[i], L = Math.hypot(bx - ax, bz - az);
        if (s <= L || i === a.length - 1) { const t = Math.min(1, s / L), ux = (bx - ax) / L, uz = (bz - az) / L; return [ax + (bx - ax) * t, az + (bz - az) * t, -uz, ux]; }
        s -= L;
    }
}
function nearAxis(a, x, z) {   // distance to the axis, and the arc length of the nearest point
    let best = Infinity, bs = 0, acc = 0;
    for (let i = 1; i < a.length; i++) {
        const [ax, az] = a[i - 1], [bx, bz] = a[i], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L))), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
        if (d < best) { best = d; bs = acc + t * L; }
        acc += L;
    }
    return [best, bs];
}
for (const V of [SOUTH, NORTH]) V.L = axisLen(V.axis);
const floorAt = (V, s) => lerp(V.h0, PASS.h, Math.min(1, s / V.L));
const widthAt = (V, s) => lerp(V.w0, V.w1, Math.min(1, s / V.L));

// The trail: a zigzag across each valley's floor (legs from wall to wall), rounded into a smooth curve, rising evenly
// along its length. From the Approach up to the pass, then down to the bridge. Each point: [x, z, height].
function curve(pts, step = 2) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
        const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
        for (let k = 0; k < n; k++) {
            const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
            out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
        }
    }
    out.push(pts[pts.length - 1]); return out;
}
function zigzag(V) {   // low end → the pass
    const pts = [];
    for (let i = 0; i <= V.legs; i++) {
        const s = (i / V.legs) * V.L, [x, z, nx, nz] = axisAt(V.axis, s), side = i === 0 || i === V.legs ? 0 : (i % 2 ? 1 : -1) * 0.6 * widthAt(V, s);
        pts.push([x + nx * side, z + nz * side]);
    }
    const c = curve(pts);
    let L = 0; const acc = c.map((p, i) => (L += i ? Math.hypot(p[0] - c[i - 1][0], p[1] - c[i - 1][1]) : 0));
    return c.map((p, i) => [p[0], p[1], lerp(V.h0, PASS.h, acc[i] / L)]);
}
const LEAD = Array.from({ length: 21 }, (_, i) => [2745, -1912 - i * 2, 12 + i * 0.15]);   // out of the Approach by its notch (due north), before the first bend
const UP = [...LEAD.slice(0, -1), ...zigzag(SOUTH)], DOWN = zigzag(NORTH).reverse();
export const TRAIL = [...UP, ...DOWN];   // the Approach → the pass → the river
export const TRAIL_HALF = 2.6;            // half its width (a mountain path, two abreast)
export const TRAIL_LEN = { up: UP.length, down: DOWN.length };
// A grid of 16 m cells finds the nearest trail point fast.
const CELL = 16, GRID = new Map();
TRAIL.forEach(([x, z], i) => { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); (GRID.get(k) ?? GRID.set(k, []).get(k)).push(i); });
export function nearTrail(x, z, reach = 24) {   // { d, i, h } of the nearest trail point within reach, or null
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), n = Math.ceil(reach / CELL); let best = null;
    for (let dz = -n; dz <= n; dz++) for (let dx = -n; dx <= n; dx++) for (const i of GRID.get((cx + dx) + ',' + (cz + dz)) ?? []) {
        const d = Math.hypot(x - TRAIL[i][0], z - TRAIL[i][1]); if (d < reach && (!best || d < best.d)) best = { d, i, h: TRAIL[i][2] };
    }
    return best;
}

function polyDist(pts, x, z) {
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
    return best;
}
// How much mountain stands here (0…1): none near the places, the vales and the river.
function keep(x, z, dW) {
    let k = smooth(14, 110, dW);   // (the river runs in a gorge at the Divide's northern foot)
    for (const [px, pz, r0, r1] of KEEP) { const d = Math.hypot(x - px, z - pz); if (d < r1) k *= smooth(r0, r1, d); }
    for (const [pts, r0, r1] of VALES) { const d = polyDist(pts, x, z); if (d < r1) k *= smooth(r0, r1, d); }
    return k;
}
// The horns' height over the land here (before the valleys are cut).
export function hornsAt(x, z) {
    let m = 0;
    for (const [px, pz, ph, pr] of HORNS) {
        const d = Math.hypot(x - px, z - pz); if (d >= pr) continue;
        const crag = 0.75 + 0.5 * Math.pow(1 - Math.abs(fbm(x * 0.012 + px, z * 0.012 + pz, 3) * 2 - 1), 2);
        m = Math.max(m, ph * Math.pow(1 - d / pr, 1.7) * crag);
    }
    return m;
}
const REACH = 900;   // (beyond this from every horn and the way through, nothing here changes the land)
export const nearSummit = (x, z) => HORNS.some(([px, pz, , pr]) => Math.abs(x - px) < pr && Math.abs(z - pz) < pr);

// The land with the Summit's massif: h is the land eldoria.js made here, dW the distance to the great river.
export function summitLand(h, x, z, dW) {
    if (!nearSummit(x, z)) return h;
    const m = hornsAt(x, z);
    if (m <= 0) return h;
    h += m * keep(x, z, dW);
    // the valleys of the way through: a floor rising to the pass, walls of cliff either side
    for (const V of [SOUTH, NORTH]) {
        const [d, s] = nearAxis(V.axis, x, z), w = widthAt(V, s);
        if (d > w + 400) continue;
        const floor = floorAt(V, s) + Math.min(d, w) * 0.1 + (fbm(x * 0.05, z * 0.05, 2) - 0.5) * 3;
        const rug = 0.6 + 0.8 * Math.pow(1 - Math.abs(fbm(x * 0.018 + 3, z * 0.018 - 7, 3) * 2 - 1), 2);   // buttresses and gullies, not a smooth plane
        const wall = floor + Math.max(0, d - w) * 2.6 * rug + smooth(0, 30, d - w) * (fbm(x * 0.06, z * 0.06, 2) - 0.5) * 16;
        h = Math.min(h, wall);
    }
    // the pass: a ledge in the cleft
    { const d = Math.hypot(x - PASS.x, z - PASS.z); if (d < PASS.r + 30) h = Math.min(h, lerp(PASS.h, h, smooth(PASS.r, PASS.r + 30, d))); if (d < PASS.r) h = PASS.h; }
    // the trail cut into it: a flat path, a cut bank above it, built up over the drops below
    const t = nearTrail(x, z, 30);
    if (t) { const k = smooth(TRAIL_HALF, TRAIL_HALF + 1.5 + Math.abs(h - t.h) * 0.7, t.d); h = t.h + (h - t.h) * k; }
    return h;
}

// The massif's colours: snow on the heights (not on the cliffs), grey rock, scree lower down, the trail.
export function summitColor(x, z, h, steep, col) {
    if (!nearSummit(x, z) || hornsAt(x, z) < 15) return false;
    const t = nearTrail(x, z, 6); if (t && t.d < TRAIL_HALF + 0.4) { col.set('#8a8274'); return true; }
    const n = fbm(x * 0.03, z * 0.03, 2), sl = steep();
    if (h > 240 + n * 70 && sl < 2.4) { col.set(sl > 1.6 ? '#cfd3da' : '#e6eaee'); return true; }   // snow-clad above ~250 m, as the horn behind the Citadel (only the sheerest faces bare)
    if (h > 150 + n * 40 && sl < 0.9) { col.set('#dfe4ea'); return true; }
    if (sl > 1.0) { const band = Math.floor((h + n * 12) / 14) % 3; col.set(['#7c7882', '#88848c', '#726e78'][band]); return true; }   // (grey-violet, as the horn behind the Citadel)
    col.set(h > 60 ? (n > 0.5 ? '#8a8580' : '#7e7a76') : (n > 0.5 ? '#6e7a52' : '#5e7444')); return true;
}
