// Thaloria's north canyon and the Citadel's headland (docs/3d/CITADEL_COVER_PLAN.md — Plan B, 2026-12-10: the cover read
// from above). The canyon under the city's north wall is now a tributary of the Silverrun (fed by the Summit's snowmelt,
// landforms.js); one shape for the city's own ground (thaloriaCity.js) and the open world's (eldoria.js), so they meet
// with no seam. The Citadel stands SOUTH of the city now, on a rock headland over the main river (eldoria.js cuts the
// river's channel and its cliffs), joined to the city's West Gate by a ridge its road climbs. World metres and heights.
import { fbm } from '../../engine/lib.js';
import LAYOUT from './eldoria_layout.json';

const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const P = n => LAYOUT.places.find(p => p.name === n).world;
export const CITY = { x: P('Thaloria')[0], z: P('Thaloria')[1] };
const WATER = -2, FLOOR = -4.6;

// ---------- the canyon's course: from the east, under the city's north wall, round the headland, west, then
// south-west down to the Silverrun valley (the river follows it: eldoria.js splices it into its course) ----------
export const GORGE_PTS = [[1880, -2135], [1770, -2121], [1655, -2110], [1552, -2098], [1462, -2090], [1384, -2092], [1302, -2099], [1222, -2097], [1150, -2080], [1098, -2012], [1062, -1930], [1045, -1842]];
const LINE = (() => {   // smoothed (Catmull-Rom), every ~4 m, with the distance along it
    const pts = GORGE_PTS, out = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)], n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 4));
        for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); }
    }
    out.push(pts[pts.length - 1]);
    let s = 0; return out.map((p, i) => { if (i) s += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]); return [p[0], p[1], s]; });
})();
const LEN = LINE[LINE.length - 1][2];
const CELL = 48, REACH = 110, GRID = new Map();
for (let i = 0; i < LINE.length - 1; i++) {
    const [ax, az] = LINE[i], [bx, bz] = LINE[i + 1];
    for (let cx = Math.floor((Math.min(ax, bx) - REACH) / CELL); cx <= Math.floor((Math.max(ax, bx) + REACH) / CELL); cx++)
        for (let cz = Math.floor((Math.min(az, bz) - REACH) / CELL); cz <= Math.floor((Math.max(az, bz) + REACH) / CELL); cz++) { const k = cx + ',' + cz; (GRID.get(k) ?? GRID.set(k, []).get(k)).push(i); }
}
function nearest(x, z) {   // → { d, s, cz, side } or null (side > 0: the south bank)
    const list = GRID.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)); if (!list) return null;
    let best = null;
    for (const i of list) {
        const [ax, az, as] = LINE[i], [bx, bz] = LINE[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
        if (!best || d < best.d) best = { d, s: as + Math.sqrt(L2) * t, cz: pz, side: dz * (x - ax) - dx * (z - az) };
    }
    return best;
}
const S_BRIDGE = nearest(CITY.x + 8.8, CITY.z - 84).s;   // the North Gate's bridge (thaloriaCity.js: x 8.8, across z -46…-122)
const WALL_Z = CITY.z - 47;   // the city's north wall: the canyon's south rim never crosses it
// the half-width (water + walls): wider and narrower along it, 38 m at the bridge (its span); fading out at both ends
function halfWidth(s) {
    let hw = 31 + 7 * Math.sin(s * 0.011 + 0.7) + 4 * Math.sin(s * 0.029 + 2);
    return hw + (38 - hw) * sm(70, 20, Math.abs(s - S_BRIDGE));
}
const depthK = s => sm(0, 160, s) * sm(LEN, LEN - 260, s);
function rimHalf(n, x) {   // the canyon's half-width, never past the city's north wall
    let hw = halfWidth(n.s);
    if (n.side > 0 && Math.abs(x - CITY.x) < 200) hw = Math.min(hw, WALL_Z - n.cz);
    return hw;
}

// ---------- the Citadel's headland: a butte of rock on the river's north bank, its top the Citadel's terrace (38 m, the
// river's cliff ~40 m sheer under its front — the channel's cut), joined to the city's West Gate by a ridge: the road
// up it at ~10 % (eldoria.js: CITADEL_ROAD); green on top and on the ridge, bare rock on its flanks ----------
export const CITADEL = { x: 1250, z: -1677, top: 38 };   // the keep's middle (the region's prop at its local z -10)
const HEAD = { x: 1250, z: -1676, rx: 74, rz: 50 };
/* (2026-12-20, the user: "the city's entrance doesn't fit the village's paths") the South Gate's road, after the city's own
   ramp down along the wall (thaloriaCity.js): its last metres into the Lower Town's high street */
export const LOWER_ROAD = [[1415, -1750], [1415, -1740], [1415, -1730]];
export const CITADEL_ROAD = [[1205, -1878], [1160, -1830], [1145, -1770], [1160, -1720], [1200, -1692]];   // (the West Gate → the terrace's west end)
// the ridge follows the road's own smooth curve (as eldoria.js's curve() draws it), climbing evenly from the city's edge
// (~15 m) to the terrace — the road then lies on its back, never cutting its shoulders
const RIDGE0 = 15.2;   /* (0.69: the city's ground at the West Gate, on its terraces — 12 before) */
export const RIDGE = (() => {
    const pts = [...CITADEL_ROAD, [1240, -1680]], out = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)], n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 4));
        for (let k = 0; k < n; k++) { const t = k / n, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t); out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); }
    }
    out.push(pts[pts.length - 1]);
    let L = 0; const acc = out.map((p, i) => (L += i ? Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) : 0));
    return out.map((p, i) => [p[0], p[1], RIDGE0 + (CITADEL.top - RIDGE0) * Math.min(1, acc[i] / (L - 30))]);
})();
function headEdge(x, z) {   // metres outside (+) / inside (−) its wobbling outline
    const dx = (x - HEAD.x) / HEAD.rx, dz = (z - HEAD.z) / HEAD.rz, a = Math.atan2(dz, dx);
    const r = Math.hypot(dx, dz) / (1 + 0.07 * Math.sin(3 * a + 0.6) + 0.05 * Math.sin(5 * a + 2.1));
    return (r - 1) * Math.min(HEAD.rx, HEAD.rz) + (fbm(x * 0.03 + 4, z * 0.03 - 2, 2) - 0.5) * 8;
}
function ridgeAt(x, z) {   // → [distance, height along it]
    let best = Infinity, bh = 0;
    for (let i = 0; i < RIDGE.length - 1; i++) {
        const [ax, az, ah] = RIDGE[i], [bx, bz, bh2] = RIDGE[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        const d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) { best = d; bh = ah + (bh2 - ah) * t; }
    }
    return [best, bh];
}
// the cover's camera bluff: across the river from the Lower Town, a wooded bluff ~85 m high whose faces drop sheer to
// the water (the river's channel cuts them); from its top the cover's view, upstream to the Citadel
export const BLUFF = { x: 1415, z: -1512, rx: 82, rz: 62, top: 58 };   // (below the tree line: green and wooded on top, sandstone faces)
function bluffEdge(x, z) { const dx = (x - BLUFF.x) / BLUFF.rx, dz = (z - BLUFF.z) / BLUFF.rz, a = Math.atan2(dz, dx); return (Math.hypot(dx, dz) / (1 + 0.08 * Math.sin(3 * a + 1.3) + 0.05 * Math.sin(5 * a + 0.4)) - 1) * Math.min(BLUFF.rx, BLUFF.rz) + (fbm(x * 0.03 - 6, z * 0.03 + 3, 2) - 0.5) * 10; }
export const bluffForce = (x, z) => (Math.abs(x - BLUFF.x) > 300 || Math.abs(z - BLUFF.z) > 300 ? 0 : 1 - sm(20, 70, bluffEdge(x, z)));   // (the places' rings never flatten it)
const NEAR = (x, z) => Math.abs(x - HEAD.x) < 260 && Math.abs(z - HEAD.z + 100) < 260;
function headland(x, z, h) {
    if (!NEAR(x, z)) return h;
    const e = headEdge(x, z), top = CITADEL.top + (fbm(x * 0.02, z * 0.02, 2) - 0.5) * 2 * sm(-10, 0, e);
    const rock = 1.5 + 0.6 * fbm(x * 0.04 + 9, z * 0.04, 2);   // its flanks: steep rock, a little uneven
    h = Math.max(h, top - Math.max(0, e) * rock);
    const [d, rh] = ridgeAt(x, z);
    if (d < 120) h = Math.max(h, rh - Math.max(0, d - 8) ** 2 * 0.0045 - Math.max(0, d - 8) * 0.08);   // the ridge: a flat back 16 m wide (the road), broad green shoulders
    return h;
}

// The land at (x, z) given the land as it would be (h): the Citadel's headland and ridge raised, the north canyon carved.
export function thaloriaLand(x, z, h) {
    if (Math.abs(x - CITY.x) > 700 || z < CITY.z - 460 || z > CITY.z + 520) return h;
    h = headland(x, z, h);
    const n = nearest(x, z);
    if (n) {
        const hw = rimHalf(n, x), k = depthK(n.s);
        if (n.d < hw + 14 && k > 0) {
            const calm = sm(4, 14, Math.abs(x - (CITY.x + 8.8)));   // (no ragged bite out of the North Gate's bridge's landings)
            const dd = n.d + ((fbm(x * 0.06, z * 0.06, 2) - 0.5) * 7 + (fbm(x * 0.015 + 5, z * 0.015, 2) - 0.5) * 10) * calm;
            const wF = hw * 0.5, t = Math.max(0, Math.min(1, (dd - wF) / (hw - wF)));
            const u = t * 3, f = (Math.floor(Math.min(u, 2.999)) + sm(0.45, 0.95, u - Math.floor(Math.min(u, 2.999)))) / 3;   // three bands of cliff, a ledge at the foot of each
            const hc = FLOOR + (h - FLOOR) * (t >= 1 ? 1 : f);
            if (hc < h) h = h + (hc - h) * k;
        }
    }
    return h;
}

// Its ground's colours: the canyon's walls in bands of sandstone, warm ochre and grey (as the cover); green on its ledges;
// the headland's rock flanks the same. Returns true when painted. slope(): the slope there.
const BANDS = ['#b0906a', '#c8a87e', '#9a7a58', '#bca080', '#a08868'];
// the bluff after the lands (the hill under it was ~80 m: its crown is set, not raised)
export function bluffLand(x, z, h) {
    if (Math.abs(x - BLUFF.x) > 300 || Math.abs(z - BLUFF.z) > 300) return h;
    const e = bluffEdge(x, z); if (e >= 140) return h;
    { const top = BLUFF.top - Math.max(0, -e) * 0.06 + (fbm(x * 0.025 + 2, z * 0.025, 2) - 0.5) * 8;   // a rounded crown, its flanks falling ~1:1 into the hills round it
        const fl = top - Math.max(0, e) * (0.9 + 0.4 * fbm(x * 0.05, z * 0.05 + 4, 2)), k = sm(30, 140, e);   // its own crown (the hill under it was higher: set, not raised)
        h = e < 30 ? Math.max(fl, Math.min(h, top)) * (1 - k) + Math.max(h, fl) * k : Math.max(h, fl) * (1 - k) + h * k; }
    return h;
}
export function thaloriaColor(x, z, h, slope, col) {
    if (Math.abs(x - CITY.x) > 700 || z < CITY.z - 460 || z > CITY.z + 520 || h < WATER + 0.4) return false;
    const n = nearest(x, z), inGorge = n && n.d < halfWidth(n.s) + 10 && depthK(n.s) > 0.2, onHead = NEAR(x, z) && (headEdge(x, z) < 40 || bluffEdge(x, z) < 40);
    if (!inGorge && !onHead) return false;
    const sl = slope();
    if (h < WATER + 1.6 && inGorge) { col.set('#6e6252'); return true; }   // wet stone at the water
    if (sl > 0.75) { const band = Math.floor((h + (fbm(x * 0.05, z * 0.05, 2) - 0.5) * 6) / 4.5); col.set(BANDS[((band % 5) + 5) % 5]); if (fbm(x * 0.2, z * 0.2, 2) > 0.7) col.multiplyScalar(0.85); return true; }
    if (inGorge && h < 30) { col.set(fbm(x * 0.08, z * 0.08, 2) > 0.5 ? '#5e7440' : '#6a7848'); return true; }   // the ledges: grass and moss
    return false;
}
export const onCliffs = (x, z) => { if (Math.abs(x - CITY.x) > 700 || z < CITY.z - 460 || z > CITY.z + 520) return false; const n = nearest(x, z); return !!(n && n.d < halfWidth(n.s) + 10 && depthK(n.s) > 0.2) || (NEAR(x, z) && headEdge(x, z) < 40) || bluffEdge(x, z) < 40; };   // (where the cliff growth clings: eldoria.js)
export const gorgeSteep = (x, z, hAt) => { if (Math.abs(x - CITY.x) > 700 || z < CITY.z - 460 || z > CITY.z + 520) return false; const n = nearest(x, z); if (!(n && n.d < halfWidth(n.s) + 10) && !(NEAR(x, z) && headEdge(x, z) < 40)) return false; const h = hAt(x, z); return Math.hypot(hAt(x + 2, z) - h, hAt(x, z + 2) - h) / 2 > 0.75; };   // (no trees on the cliffs)
