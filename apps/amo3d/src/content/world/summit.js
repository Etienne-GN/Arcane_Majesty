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
// The user (2026-12-06): "We're in a medieval world: the trail can take long detours, and I'd like it to. I want it to feel
// like LOTR when they pass through the mountains." So the way is a long mountain road: from the Approach it climbs west
// along the Divide's faces on ledges, turns back at a hairpin and climbs east higher up the cliffs to the cleft over
// the Summit's shoulder (the Summit Pass), then runs down the north side the same way, west above the river's gorge
// and back east to the bridge. It is laid by a walker on the mountain as it stands (laidRoute below): heading for each
// waypoint, it steers along the faces where the rock is near the height the road should have (a contour road: ledges cut
// into the cliffs, never a trench), at an even grade.
export const PASS = { x: 3010, z: -2140, h: 175, r: 16 };   // the Summit Pass: a ledge in the cleft
export const BRIDGE = { x: 3000, z0: -2318, z1: -2366, w: 3.2, h: 9 };   // (its deck high over the gorge)   // over the river, into the vale between the Sanctuary and the Fire Gate
// The waypoints: [x, z, height] — where the road heads, and how high it should be when it gets there. 'cleft': straight
// on (the cut through the shoulder is the point there).
const ROUTE = [
    [2745, -1912, 12],
    [2745, -1950, 19, 'cleft'],    // out of the Approach by its notch, due north (up to its rim's height)
    [2500, -2020, 48],             // west along the Divide's foot
    [2330, -2085, 70],             // far west: the hairpin, under the western horns (clear of the East Road's place)
    [2800, -2060, 112],            // the long ledge back east, above the Approach
    [3170, -1990, 150],            // on across the Summit's own south face
    [3250, -2040, 160],            // the hairpin high on the Summit's face
    [3080, -2110, 173],            // back west, under the cliffs, to the cleft's eastern mouth
    [PASS.x, PASS.z, PASS.h, 'cleft'],
    [2960, -2200, 165, 'cleft'],   // out of the cleft, north
    [2330, -2245, 92],             // the long traverse west, high above the gorge, to the far hairpin
    [2345, -2292, 84],             // (round the bend, down toward the gorge)
    [BRIDGE.x, BRIDGE.z0, BRIDGE.h],    // and the long way back east, low on the north faces, down to the bridge
];
export const ROUTE_POINTS = ROUTE;
let natural = null, riverD = () => Infinity;   // the land before the way is cut, and the distance to the great river (eldoria.js gives them: setNaturalLand)
export function setNaturalLand(f, river) { natural = f; if (river) riverD = river; }
const STEP = 3, GRADE = 0.12;
function laidRoute() {
    const was = CARVE.on; CARVE.on = false;
    const out = [[ROUTE[0][0], ROUTE[0][1], ROUTE[0][2]]];
    let [x, z, h] = out[0], heading = 0;
    // (an earlier stretch of the road too near for the height between them: the bank between two legs must stay walkable
    // — never steeper than ~0.8 — and a leg never runs over another)
    const near = (px, pz, ph) => { for (let i = 0; i < out.length - 6; i += 2) { const q = out[i]; if (Math.hypot(q[0] - px, q[1] - pz) < 5.2 + 6 + Math.abs(q[2] - ph) * 0.6) return true;   /* (the spacing the route was laid with: fixed, whatever the road's width) */ } return false; };
    for (let w = 1; w < ROUTE.length; w++) {
        const [tx, tz, th, kind] = ROUTE[w];
        for (let guard = 0; guard < 1200; guard++) {
            const dx = tx - x, dz = tz - z, D = Math.hypot(dx, dz);
            if (D < (kind ? STEP : 22)) break;
            const want = Math.max(-GRADE, Math.min(GRADE, (th - h) / D)) * STEP, aim = Math.atan2(dz, dx);
            if (kind === 'cleft' || !natural) { x += dx / D * STEP; z += dz / D * STEP; h += (th - h) * STEP / D; out.push([x, z, h]); continue; }
            // the heading: toward the waypoint, turned up to 60° to keep the road on the rock at its height
            let best = null;
            for (let a = -60; a <= 60; a += 10) {
                const ang = aim + a * Math.PI / 180, nx = x + Math.cos(ang) * STEP, nz = z + Math.sin(ang) * STEP, ng = natural(nx, nz);
                const cost = Math.abs(ng - (h + want)) + Math.abs(a) * 0.04 + Math.abs(angDiff(ang, heading)) * 3 + (near(nx, nz, h + want) ? 200 : 0) + (riverD(nx, nz) < 45 && Math.hypot(nx - BRIDGE.x, nz - BRIDGE.z0) > 60 ? 500 : 0);   // (never along the gorge: the road crosses the river once, by the bridge)
                if (!best || cost < best.cost) best = { cost, nx, nz, ang };
            }
            heading = best.ang; x = best.nx; z = best.nz; h += want;
            out.push([x, z, h]);
        }
        if (w === ROUTE.length - 1) { const D = Math.hypot(tx - x, tz - z), n = Math.ceil(D / STEP); for (let k = 1; k <= n; k++) out.push([x + (tx - x) * k / n, z + (tz - z) * k / n, h + (th - h) * k / n]); }   // (onto the bridge's end, exactly)
    }
    CARVE.on = was;
    return out;
}
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function smoothRoute(pts) {   // a few passes of neighbour averaging (bends rounded), heights kept to the grade
    let p = pts.map(q => q.slice());
    for (let it = 0; it < 6; it++) p = p.map((q, i) => i === 0 || i === p.length - 1 ? q : [(p[i - 1][0] + q[0] * 2 + p[i + 1][0]) / 4, (p[i - 1][1] + q[1] * 2 + p[i + 1][1]) / 4, (p[i - 1][2] + q[2] * 2 + p[i + 1][2]) / 4]);
    return p;
}
export let TRAIL = [];
export const TRAIL_HALF = 2.4;   // half its width: a narrow mountain way, two walk abreast (2026-12-06, the user: "a steep and dangerous path" — it was 7 m, a cart road)
const CELL = 16, GRID = new Map();
let laid = false;
function ensureTrail() {
    if (laid || !natural) return;
    laid = true;
    TRAIL = smoothRoute(laidRoute());
    TRAIL.forEach(([x, z], i) => { const k = (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096;   /* (number keys: no string per lookup) */ (GRID.get(k) ?? GRID.set(k, []).get(k)).push(i); });
}
export function trail() { ensureTrail(); return TRAIL; }
export function nearTrail(x, z, reach = 24) {   // { d, i, h } of the nearest trail point within reach, or null
    ensureTrail();
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), n = Math.ceil(reach / CELL); let bd = reach, bi = -1;
    for (let dz = -n; dz <= n; dz++) for (let dx = -n; dx <= n; dx++) { const l = GRID.get((cx + dx + 4096) * 8192 + cz + dz + 4096); if (l) for (let k = 0; k < l.length; k++) {
        const i = l[k], ex = x - TRAIL[i][0], ez = z - TRAIL[i][1], d = Math.sqrt(ex * ex + ez * ez); if (d < bd) { bd = d; bi = i; }
    } }
    return bi < 0 ? null : { d: bd, i: bi, h: TRAIL[bi][2] };   /* (one answer made at the end, not one per closer point; 2026-12-10, garbage) */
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
// The horns' height over the land here (before the way is cut).
export function hornsAt(x, z) {
    let m = 0;
    for (const [px, pz, ph, pr] of HORNS) {
        const d = Math.hypot(x - px, z - pz); if (d >= pr) continue;
        const crag = 0.75 + 0.5 * Math.pow(1 - Math.abs(fbm(x * 0.012 + px, z * 0.012 + pz, 3) * 2 - 1), 2);
        m = Math.max(m, ph * Math.pow(1 - d / pr, 1.7) * crag);
    }
    return m;
}
export const nearSummit = (x, z) => HORNS.some(([px, pz, , pr]) => Math.abs(x - px) < pr && Math.abs(z - pz) < pr);

export const CARVE = { on: true };   // (off: the massif as it stands before the way is cut — the walker lays the road on it)
// The land with the Summit's massif: h is the land eldoria.js made here, dW the distance to the great river.
export function summitLand(h, x, z, dW) {
    if (!nearSummit(x, z)) return h;
    const m = hornsAt(x, z);
    if (m > 0) h += m * keep(x, z, dW);
    if (!CARVE.on) return h;
    // the Summit Pass: a ledge in the cleft
    { const d = Math.hypot(x - PASS.x, z - PASS.z); if (d < PASS.r + 30) h = Math.min(h, lerp(PASS.h, h, smooth(PASS.r, PASS.r + 30, d))); }
    // the road: a flat way; above it the rock cut back steeply, below it a narrow built-up shelf, then the drop. Through
    // the shoulder (near the pass) the cut opens into a cleft a dozen metres wide.
    const t = nearTrail(x, z, 40);
    if (t) {
        const half = TRAIL_HALF + 5 * smooth(150, 50, Math.hypot(x - PASS.x, z - PASS.z));
        const k = smooth(half, half + 1 + Math.abs(h - t.h) * (h > t.h ? 0.35 : 0.5), t.d);
        h = t.h + (h - t.h) * k;
    }
    return h;
}

// The massif's colours: snow on the heights (not on the cliffs), grey-violet rock, scree lower down, the road.
export function summitColor(x, z, h, steep, col, base = null) {   // (base(col): the land round it — 2026-12-10: the massif's colours fade into it, no line where its horns rise)
    if (!nearSummit(x, z)) return false;
    const hz = hornsAt(x, z), k = Math.min(1, Math.max(0, (hz - 4 + (fbm(x * 0.02 - 6, z * 0.02 + 3, 2) - 0.5) * 16) / 30));
    if (k <= 0 || (!base && hz < 15)) return false;
    if (!summitPaint(x, z, h, steep, col)) return false;
    if (k < 1 && base) { const c = col.clone(); base(col); col.lerp(c, k * k * (3 - 2 * k)); }
    return true;
}
function summitPaint(x, z, h, steep, col) {
    const t = nearTrail(x, z, 6); if (t && t.d < TRAIL_HALF + 0.4) { col.set(t.h > 215 + fbm(x * 0.05, z * 0.05, 2) * 40 ? '#c8ccd2' : '#8a8274'); return true; }   /* (high up: trodden snow) */
    const n = fbm(x * 0.03, z * 0.03, 2), sl = steep();
    if (h > 240 + n * 70 && sl < 2.4) { col.set(sl > 1.6 ? '#cfd3da' : '#e6eaee'); return true; }   // snow-clad above ~250 m, as the horn behind the Citadel (only the sheerest faces bare)
    if (h > 150 + n * 40 && sl < 0.9) { col.set('#dfe4ea'); return true; }
    if (sl > 1.0) { const band = Math.floor((h + n * 12) / 14) % 3; col.set(['#7c7882', '#88848c', '#726e78'][band]); return true; }   // (grey-violet, as the horn behind the Citadel)
    col.set(h > 60 ? (n > 0.5 ? '#8a8580' : '#7e7a76') : (n > 0.5 ? '#6e7a52' : '#5e7444')); return true;
}
