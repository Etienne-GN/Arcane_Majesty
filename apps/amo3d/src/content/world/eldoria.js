// Eldoria's open world — W2.1 (docs/3d/OPEN_WORLD_PLAN.md): the land itself, shaped from the W0 world map
// (content/world/eldoria_layout.json, made by data/scripts/world_layout.py from the lore DB: 1 DB unit = 5.5 m, x east,
// z south). Streamed by engine/stream.js. Thaloria's corner is shaped by hand from the layout's features:
//   · the Summit's range — an east–west ridge (~115 m) with its pass dipping at the Summit of Despair;
//   · the Fire Gate's mountain (~140 m), ash-grey round it;
//   · the river along the ridge's northern foot, round its western end, through a gorge between Thaloria and the
//     Citadel's cliff, then south-west past the Silverrun to Lake Aethera;
//   · Thaloria's plateau (the city on the south bank, the Citadel higher on the north), the glade's vale south-east of
//     the city (Eldrin's Tower), the roads (dirt, no trees);
//   · the sea beyond the east coast and the south edge; high mountains closing the north.
// The rest of Eldoria is gentle land for now (W4 shapes each region). Markers stand where each place will be built (W2.2).
import { summitStamps } from './summitPass.js';
import { waysideStamps, FIELD_COLOURS } from './wayside.js';
import { livingStamps } from './livingRoads.js';
import { TRAILS, footDist, footNear, trailStops } from './northTrails.js';
import LAYOUT from './eldoria_layout.json';
import ROUTED from './roads_routed.json';   // (the roads' courses found by tools/route_roads.mjs: round hills, along valleys — 0.61)
import { fbm } from '../../engine/lib.js';
import { cliffShapes } from '../gladeTrees.js';
import { createStreamWorld, prepStamp, stampHeights, edgeDist, naturalGround } from '../../engine/stream.js';
import { createThaloriaCity, cityGround, buildThaloriaCanal, thaloriaCanalCut } from '../thaloriaCity.js';
import { viaductCut, buildViaduct } from './thaloriaViaduct.js';
import { portFill, buildThaloriaPort, buildCityBirds, buildWildBirds } from './thaloriaPort.js';
import { stoneBridge } from './stoneBridge.js';
import { createOutdoor } from '../glade.js';
import { copses, dressTile, wildMaterial } from './wildDress.js';
import { craterWall, CRATER_FLOOR } from '../craterRim.js';
import { createEastRoad, EAST_ROAD_OUTER, EAST_ROAD_SCALE } from '../eastRoad.js';
import { createMountain } from '../mountain.js';
import { createSanctuary } from '../sanctuary.js';
import { createAnimals, NAMES as ANIMAL_NAMES } from '../actors/animals.js';
import { createDeer } from '../actors/deer.js';
import { buildSailboat, buildBoat } from '../models/horse.js';
import { STAIR_BASE, ELDRIN } from '../eldrinVale.js';
import { levelAtEldoria } from './bands.js';
import { flat } from '../../engine/lib.js';
import { createBeasts, NAMES as BEAST_NAMES } from '../actors/beast.js';
import { buildRegion, buildRegionSteps, regionHeight, buildArch } from '../../engine/region.js';
import { settings } from '../../engine/settings.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { citadelArches, ARCHES } from '../models/citadelShape.js';
import { createFarLand } from '../../engine/farLand.js';
import { citadelMeshes } from '../models/citadel.js';
import { HIGH_ROAD, highRoadLand, highRoadForce, highRoadColor, highRoadClear, highRoadOwn, highRoadPaved, HIGH_BRIDGES } from './highRoad.js';
import { thaloriaLand, thaloriaColor, gorgeSteep, GORGE_PTS, CITADEL as CIT, CITADEL_ROAD, LOWER_ROAD, bluffForce, bluffLand, BLUFF, onCliffs } from './thaloriaGorge.js';
import { summitLand, summitColor, nearTrail, setNaturalLand, TRAIL_HALF, PASS as SUMMIT_PASS } from './summit.js';
import { shapeLands, landColor, riverProfiles, carveRivers, nearestRiver, VILLAGE, VILLAGE_ROAD, HIGHLANDS } from './landforms.js';
// A region joins the open world without the square wall of hills that hid its old map's edge (its terrain.rim).
const noRim = d => ({ ...d, terrain: { ...(d.terrain ?? {}), rim: 0 } });
const REGION_DEFS = Object.fromEntries(Object.values(import.meta.glob('../regions/*.json', { eager: true, import: 'default' })).map(d => [d.id, d]));

const WATER = -2;
const S = LAYOUT.scale_m_per_db_unit, [OX, OY] = LAYOUT.origin_db;
const W = ([x, y]) => [(x - OX) * S, (y - OY) * S];   // DB units → world metres
const place = name => { const p = LAYOUT.places.find(q => q.name === name); return p ? { x: p.world[0], z: p.world[1] } : null; };
const feat = (group, test) => (LAYOUT.features[group] ?? []).find(f => test.test(f.what));

// Distance from a point to a polyline (world metres), and the nearest point's parameter along it.
function polyDist(pts, x, z) {
    let best = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
        if (d < best) best = d;
    }
    return best;
}
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// A river's course is a smooth curve through the layout's points (Catmull-Rom every ~12 m) — no sharp bends.
function smoothCourse(pts, step = 12) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)], n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
        for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); }
    }
    out.push(pts[pts.length - 1]); return out;
}
// The river leaves Thaloria by the gorge's mouth (the city's own river comes out there, ~z -2085 on its west side): a point
// just outside it, before the course turns south-west (it cut through the city's ground 90 m further south, dammed).
function riverThroughGorge(pts) {   // (2026-12-10) the course through the canyon (world/thaloriaGorge.js: the cover's gorge, winding round the Citadel's headland)
    const a = pts.findIndex(([x, z]) => Math.abs(x - 1870) < 2 && Math.abs(z + 2128) < 2), b = pts.findIndex(([x, z]) => Math.abs(x - 1045) < 2 && Math.abs(z + 1842) < 2);
    return a < 0 || b < a ? pts : [...pts.slice(0, a), ...GORGE_PTS, ...pts.slice(b + 1)];
}
const landTmp = new THREE.Color();
const roadTmp = new THREE.Color();
const chainTmp = new THREE.Color(), CH = Object.fromEntries(Object.entries({ meadow: '#5e7444', meadowHi: '#6e7a52', rock: '#7c766c', rockHi: '#6c6862', snow: '#e4e8ec', gRock: '#7d7568', gRockHi: '#6e6862', gSnow: '#e6eaee' }).map(([k, v]) => [k, new THREE.Color(v)]));   /* (the chains' and the glade range's grounds: groundColor) */   /* (the ground a dirt road crosses: groundColor) */
// Plan B (2026-12-10, docs/3d/CITADEL_COVER_PLAN.md — the cover read from above): the Silverrun runs from Lake Aethera to the
// sea. The layout's course (the north canyon by the city, then south-west to the lake) stays: its canyon is now a
// tributary joining at (715, -1458). From there the main river runs EAST along Thaloria's south — round the Citadel's
// headland, past the Lower Town's docks — south through a gorge in the glade range's western saddle, round the range,
// then east across the plains to an estuary on the east coast. Navigable: wide and deep (MAIN below, cut last).
// [x, z, half-width, bank steepness on the left, on the right (going downstream)]
const MAIN_EAST = [[715, -1458, 18, 0.25, 0.25, 2], [950, -1575, 40, 0.4, 0.4, 5.5], [1130, -1600, 44, 2.5, 0.6, 5.5], [1250, -1597, 40, 8, 0.8, 5.5], [1380, -1592, 42, 0.35, 5, 5.5],
    [1462, -1588, 40, 0.45, 4.5, 5.5], [1500, -1566, 40, 0.5, 4, 5.5], [1515, -1528, 38, 0.5, 4, 5.5], [1505, -1480, 36, 0.5, 3.5, 5.5], [1465, -1360, 36, 0.6, 3, 5.5], [1462, -1185, 40, 0.8, 1, 5.5], [1480, -1020, 45, 0.3, 0.3, 5.5], [1650, -905, 50, 0.15, 0.15, 5.5],
    [1950, -860, 52, 0.15, 0.15, 5.5], [2400, -850, 55, 0.15, 0.15, 5.5], [2950, -870, 60, 0.15, 0.15, 5.5], [3550, -910, 80, 0.15, 0.15, 6], [4150, -960, 150, 0.15, 0.15, 6]];   /* (+ the depth of its bed under the water: a boat's river from the sea to the Lower Town; the reach upstream of the junction shallow, fordable) */
// the glade road (Plan B): from the glade's pass west below the range, then north up the gorge's gentle east bank to the
// Lower Town — on the river's left bank all the way, no bridge (it ran down the new river's bed before)
const GLADE_ROAD_B = [[1964, -1260], [1952, -1150], [1826, -1060], [1660, -1075], [1575, -1180], [1556, -1330], [1572, -1480], [1578, -1600], [1520, -1665], [1432, -1684]];
const RIDGE = feat('ranges', /Summit/).world, FIREMT = feat('ranges', /Fire Gate/).world, RIVER_UP = smoothCourse(riverThroughGorge(feat('rivers', /gorge/).world)), RIVER_DOWN = smoothCourse(MAIN_EAST.map(p => [p[0], p[1]]));
const RIVER = [...RIVER_UP, ...RIVER_DOWN], RIVER_BREAK = RIVER_UP.length - 1;   // (two courses in one list: no segment across the break)
// The river's distance, fast: its segments bucketed in 64 m cells (it is hundreds of points once smoothed).
const RIV_GRID = new Map(), RIV_CELL = 64, RIV_REACH = 260;
for (let i = 0; i < RIVER.length - 1; i++) {
    if (i === RIVER_BREAK) continue;
    const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1];
    for (let cx = Math.floor((Math.min(ax, bx) - RIV_REACH) / RIV_CELL); cx <= Math.floor((Math.max(ax, bx) + RIV_REACH) / RIV_CELL); cx++)
        for (let cz = Math.floor((Math.min(az, bz) - RIV_REACH) / RIV_CELL); cz <= Math.floor((Math.max(az, bz) + RIV_REACH) / RIV_CELL); cz++) { const k = cx + ',' + cz; (RIV_GRID.get(k) ?? RIV_GRID.set(k, []).get(k)).push(i); }
}
function riverDistUp(x, z) {   // the layout's course alone (the north canyon, now a tributary, and the west reach)
    const list = RIV_GRID.get(Math.floor(x / RIV_CELL) + ',' + Math.floor(z / RIV_CELL)); if (!list) return Infinity;
    let best = Infinity;
    for (const i of list) { if (i >= RIVER_BREAK) continue; const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
    return best;
}
function riverDist(x, z) {
    const list = RIV_GRID.get(Math.floor(x / RIV_CELL) + ',' + Math.floor(z / RIV_CELL)); if (!list) return Infinity;
    let best = Infinity;
    for (const i of list) { const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
    return best;
}
// (0.69) New Ravenspire's two roads, drawn by hand along the router's course (its least-cost path zigzagged on its 20 m
// grid over the Scarlands' flats, and turned back into the town)
const HAND_ROUTES = {
    'Graywatch → New Ravenspire (the south-west gate)': [[1100, 2118], [1140, 2074], [1165, 2030], [1240, 1974], [1350, 1912], [1460, 1854], [1525, 1780], [1600, 1660], [1660, 1554], [1700, 1480], [1760, 1438], [1815, 1414]],
    'New Ravenspire (the east gate) → the Obsidian Gate': [[2079, 1292], [2140, 1302], [2240, 1328], [2330, 1292], [2440, 1302], [2540, 1290], [2640, 1252], [2760, 1318], [2900, 1350], [2990, 1410], [3050, 1540], [3150, 1598], [3250, 1560], [3300, 1568]],
};
const COAST = LAYOUT.features.coast.world, ROADS = [...LAYOUT.features.roads.map(r => /glade's pass/.test(r.what) ? GLADE_ROAD_B : HAND_ROUTES[r.what] ?? ROUTED[r.what] ?? r.world), VILLAGE_ROAD, CITADEL_ROAD, LOWER_ROAD, HIGH_ROAD];   /* (+ the Citadel's road: the West Gate → up its ridge → the terrace, Plan B) */   // (a road routed by tools/route_roads.mjs takes its found course; the others keep the layout's)   // (+ the way up to the highland village: landforms.js)
const SANCT = place('Sylvan Sanctuary'), CITY = place('Thaloria'), CITADEL = place('The Citadel of Thaloria'), GLADE = place("Thaloria Glade (Eldrin's Tower's vale)"), PASS = place('Summit of Despair'), FIRE = place('Fire Gate');
// The glade's range (offsets from the vale, metres): [x, z, height, radius]. The city lies north-west (~870 m); the road
// leaves south.
const GLADE_PEAKS = [[-400, 30, 150, 150], [-260, -290, 125, 140], [170, -320, 170, 160], [440, -60, 140, 150], [690, -270, 110, 140], [-610, -150, 95, 140], [330, 260, 85, 130]];
const GLADE_SADDLES = [[-620, -120], [-430, 40], [-250, -300], [190, -330], [460, -40], [700, -260]];
function polyDistLocal(pts, x, z) { return polyDist(pts, x, z); }
let GLADE_ROAD = null;   // the glade road's course (its smooth curve), the first time it is needed
function gladeRoadDist(x, z) {
    if (!GLADE_ROAD) GLADE_ROAD = smoothCourse(GLADE_ROAD_B, 16);   /* (Plan B's course) */
    return GLADE_ROAD.length ? polyDist(GLADE_ROAD, x, z) : Infinity;
}
const LAB = place('Inferno Labyrinth'), RUINS = place('Ruins of Eldoria');
// 1 along the straight way from a to b (beyond a's footprint), fading over w metres to its sides.
function gorgeMask(a, b, x, z, w) {
    const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const along = (x - a.x) * ux + (z - a.z) * uz, lat = Math.abs(-(x - a.x) * uz + (z - a.z) * ux);
    return along > 0 && along < L ? smooth(w * 1.8, w, lat) : 0;
}
const WEST_PEAKS = [[850, -2390, 300, 360], [1010, -2530, 380, 400], [760, -2240, 220, 300], [1160, -2470, 260, 320], [640, -2420, 250, 290]];   // (×1.3, 2026-12-06)   // [x, z, height, radius]
// Lake Aethera, the great lake (asked 2026-11-20: big, islands, a marsh, a beach): ~1.2 km across, south-west of the
// Lake Aethera place (which sits on its north-east shore where the river comes in). A wandering shore; deep in the
// middle; islands (the Sunken Temple's on the east); a reed marsh on the west shore; a sandy beach on the south-east.
const LAKE_P = place('Lake Aethera'), LAKE = { x: LAKE_P.x - 450, z: LAKE_P.z + 350, R: 600 };
const ISLES = [[175, 40, 75, 8], [-230, -160, 95, 13], [60, -310, 45, 6], [-130, 240, 55, 9], [330, -120, 30, 4]];   // [dx, dz, r, height]
const lakeShoreR = th => LAKE.R * (1 + 0.16 * Math.sin(3 * th + 0.7) + 0.09 * Math.sin(5 * th + 2.1) + 0.05 * Math.sin(9 * th + 4.0));
const MARSH = { th: Math.PI, w: 0.75 }, BEACH = { th: Math.PI * 0.25, w: 0.6 };   // the arcs of shore (angle from the lake's middle, half-width)
const arcK = (th, a) => { const d = Math.atan2(Math.sin(th - a.th), Math.cos(th - a.th)); return smooth(a.w, a.w * 0.4, Math.abs(d)); };
export const RIVER_COURSE = RIVER;
export function lakeInfo(x, z) {
    const dx = x - LAKE.x, dz = z - LAKE.z, d = Math.hypot(dx, dz), th = Math.atan2(dz, dx), R = lakeShoreR(th);
    return { d, th, R, inside: R - d, marsh: arcK(th, MARSH), beach: arcK(th, BEACH) };
}
const PORT = place('Port Silver');
const RIFT_C = place('The Great Rift'), RIFT = [[RIFT_C.x - 150, RIFT_C.z + 60], [RIFT_C.x - 70, RIFT_C.z + 22], [RIFT_C.x, RIFT_C.z], [RIFT_C.x + 75, RIFT_C.z - 30], [RIFT_C.x + 150, RIFT_C.z - 48]];
const riftT = (x, z) => { let best = 0, bd = Infinity, acc = 0, tot = 0; for (let i = 0; i < RIFT.length - 1; i++) tot += Math.hypot(RIFT[i + 1][0] - RIFT[i][0], RIFT[i + 1][1] - RIFT[i][1]);
    for (let i = 0; i < RIFT.length - 1; i++) { const [ax, az] = RIFT[i], [bx, bz] = RIFT[i + 1], L = Math.hypot(bx - ax, bz - az), u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L))), d = Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u); if (d < bd) { bd = d; best = (acc + u * L) / tot; } acc += L; }
    return best; };
const OGATE = place('The Obsidian Gate');
let OGATE_Y = 0;
const VAULT = { x: -270, z: 1856 }; let VAULT_Y = 0;   // the Sanguine Vaults' gatehouse: a levelled terrace on the hillside   // (set once the land round it is known: below)
// ---------- the continent's shape (asked 2026-11-20: not a square) and the Sunward Isles ----------
// The coast at each angle round the land's middle: beyond every place there (+320 m), bulging into peninsulas and bending
// into bays (never nearer a place than ~170 m), smoothed; the ocean beyond it. Off the south-east, an archipelago.
const CONT = (() => {
    const P = LAYOUT.places.map(p => p.world), cx = P.reduce((a, p) => a + p[0], 0) / P.length, cz = P.reduce((a, p) => a + p[1], 0) / P.length, N = 72;
    let rq = new Float32Array(N).fill(1600);
    for (const [x, z] of P) { const a = Math.atan2(z - cz, x - cx), d = Math.hypot(x - cx, z - cz) + 320; for (let k = 0; k < N; k++) { const ak = k / N * Math.PI * 2 - Math.PI, da = Math.abs(Math.atan2(Math.sin(a - ak), Math.cos(a - ak))); if (da < 0.3) rq[k] = Math.max(rq[k], d * Math.cos(da)); } }
    const sm2 = new Float32Array(N); for (let k = 0; k < N; k++) { let s0 = 0; for (let j = -3; j <= 3; j++) s0 += rq[(k + j + N) % N]; sm2[k] = Math.max(rq[k], s0 / 7); }
    return { cx, cz, N, rq: sm2 };
})();
function coastR(th) {
    const f = (th + Math.PI) / (Math.PI * 2) * CONT.N, i = Math.floor(f) % CONT.N, t = f - Math.floor(f), base = CONT.rq[i] * (1 - t) + CONT.rq[(i + 1) % CONT.N] * t;
    const n = 0.45 * Math.sin(4 * th + 0.8) + 0.35 * Math.sin(7 * th + 2.6) + 0.25 * Math.sin(13 * th + 1.1) + 0.15 * Math.sin(23 * th + 4.2);   // peninsulas and bays
    // a peninsula (user, 2026-11-20): the sea lies east and south; north-east and west of that the coast bends away
    // past the world's edge and the land runs on (the coast pushed out smoothly, so its ends are natural)
    const sea = smooth(-1.25, -0.55, th) * smooth(2.95, 2.3, th);
    return base + 260 * Math.max(-0.55, n) + (1 - sea) * 6000;
}
const ARCHI = (() => {   // the Sunward Isles: islands scattered in the south-east ocean
    const a0 = Math.atan2(1, 1.1), r0 = coastR(a0) + 750, c = { x: CONT.cx + Math.cos(a0) * r0, z: CONT.cz + Math.sin(a0) * r0 }, out = [];
    let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 22; k++) { const a = rnd() * Math.PI * 2, r = 120 + rnd() * 780; out.push({ x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r * 0.75, r: 35 + rnd() * rnd() * 170, h: 3 + rnd() * rnd() * 34 }); }
    return { c, isles: out };
})();
export const ARCHIPELAGO = ARCHI.c, ARCHIPELAGO_ISLES = ARCHI.isles;
export const northFootOf = x => northFoot(x), westFootOf = z => westFoot(z);   // (for the checks)
// ---------- The Divide: the north is shut but for the Summit pass ----------
// The northern range, a spur down to the Summit's ridge's west end, the ridge itself (the one gap: the Summit), then on
// from its east end, south of the Ruins, to the sea. Beyond: the Sanctuary, the Fire Gate, the Inferno Labyrinth, the Ruins.
const SPUR = [[1985, -2780], [2000, -2560], [1990, -2360], [2008, -2128]];
const DIVIDE_EAST = [[3300, -2200], [3480, -1990], [3700, -1890], [3950, -1870], [4400, -1880], [5600, -1900]];   // (out to the world's edge: no sailing round it)
// The northern range's foot never comes nearer than ~400 m to a place (more beside it: the cap slopes away smoothly).
const WEST_FOOT_CAP = (() => {
    const P = LAYOUT.places.filter(p => !p.plane || p.plane === 'Eldoria').map(p => p.world), z0 = -6000, step = 25, n = 481, cap = new Float32Array(n);
    for (let i = 0; i < n; i++) { const z = z0 + i * step; let c = 1e9; for (const [px, pz] of P) c = Math.min(c, px - 450 + Math.max(0, Math.abs(z - pz) - 300) * 0.9); cap[i] = c; }
    return z => { const f = Math.max(0, Math.min(n - 1.001, (z - z0) / step)), i = Math.floor(f), t = f - i; return cap[i] * (1 - t) + cap[i + 1] * t; };
})();
function westFoot(z) { return Math.min(WEST_FOOT_CAP(z), -4300 + 170 * Math.sin(z * 0.0019 + 2.3) + 90 * Math.sin(z * 0.0047 + 0.4) + 40 * Math.sin(z * 0.012)); }
function northFoot(x) { return Math.min(NORTH_FOOT_CAP(x), NORTH_EDGE + 260 + 170 * Math.sin(x * 0.0019 + 0.7) + 90 * Math.sin(x * 0.0051 + 2.1) + 40 * Math.sin(x * 0.013)); }
export function divideWalls({ inner = true } = {}) {   // inner: the Summit's ridge and the eastern divide (Eldoria's story gates); Nythoria keeps only the world's edges
    const out = [], seg = (pts, skip = () => false, step = 24) => {
        for (let i = 0; i < pts.length - 1; i++) {
            const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
            for (let k = 0; k < n; k++) {
                const x0 = ax + (bx - ax) * k / n, z0 = az + (bz - az) * k / n, x1 = ax + (bx - ax) * (k + 1) / n, z1 = az + (bz - az) * (k + 1) / n;
                if (!skip((x0 + x1) / 2, (z0 + z1) / 2)) out.push({ ax: x0, az: z0, bx: x1, bz: z1, r: 0.8, kind: 'wall', y0: -80, y1: 400 });
            }
        }
    };
    // the northern range: along its crest-side, ~250 m inside its wandering foot, the whole width of the world
    const north = []; for (let x = -5600; x <= 5600; x += 40) north.push([x, northFoot(x) - 250]);
    seg(north);
    // the western range: the same, from the northern range down past the south coast into the sea
    const west = []; for (let z = -5600; z <= 5600; z += 40) west.push([westFoot(z) - 250, z]);
    seg(west);
    seg([[SPUR[0][0], northFoot(SPUR[0][0]) - 250], ...SPUR]);
    if (inner) seg(RIDGE, (x, z) => Math.hypot(x - SUMMIT_PASS.x, z - SUMMIT_PASS.z) < 70);   // the Summit pass (where the trail crosses the crest, north of the Summit's marker): the one way through
    if (inner) seg(DIVIDE_EAST);
    return out;
}
const NORTH_FOOT_CAP = (() => {
    const P = LAYOUT.places.filter(p => !p.plane || p.plane === 'Eldoria').map(p => p.world), x0 = -6000, step = 25, n = 481, cap = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = x0 + i * step; let c = 1e9; for (const [px, pz] of P) c = Math.min(c, pz - 400 + Math.max(0, Math.abs(x - px) - 300) * 0.9); cap[i] = c; }
    return x => { const f = Math.max(0, Math.min(n - 1.001, (x - x0) / step)), i = Math.floor(f), t = f - i; return cap[i] * (1 - t) + cap[i + 1] * t; };
})();
// Port Silver's piers: [dz, length] from the quay (x = PORT.x + 78); their decks are ground you walk on.
const PIERS = [[-46, 46], [0, 60], [46, 40]], DECK_Y = WATER + 0.9 + 0.125;
const DECKS = [];   // other walkable decks [x0, z0, x1, z1] at DECK_Y (the isles' hamlet's pier)
function pierAt(x, z) {
    for (const [x0, z0, x1, z1] of DECKS) if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return DECK_Y;
    const lx = x - (PORT.x + 78);
    if (lx < -2 || lx > 62) return null;
    for (const [dz, len] of PIERS) if (lx <= len && Math.abs(z - (PORT.z + dz)) < 1.6) return DECK_Y;
    return null;
}
// The Sunward Isles: a fishing hamlet on the big low island, a ruin crowning the tallest (unnamed for now: names wait on the canon check)
const ISLE_HAMLET = ARCHI.isles.reduce((b, I) => (I.h < 8 && I.r > (b?.r ?? 0) ? I : b), null), ISLE_RUIN = ARCHI.isles.reduce((b, I) => (I.h > (b?.h ?? 0) ? I : b), null);
const NORTH_EDGE = W([0, 45])[1], SOUTH_EDGE = W([0, 1090])[1];

// The coast's x at a given z (the line runs north–south down the east side).
function coastX(z) {
    for (let i = 0; i < COAST.length - 1; i++) {
        const [ax, az] = COAST[i], [bx, bz] = COAST[i + 1];
        if ((z - az) * (z - bz) <= 0) { const t = (z - az) / ((bz - az) || 1); return ax + (bx - ax) * t; }
    }
    return z < COAST[0][1] ? COAST[0][0] : COAST[COAST.length - 1][0];
}

// The land with every landform (landHeight), then the highland rivers carved into it (their surfaces come from the land:
// landforms.js riverProfiles).
setNaturalLand((x, z) => landHeight(x, z), (x, z) => riverDist(x, z));   // (the Summit's road is laid on the land as it stands: summit.js)
// The unevenness of open ground (2026-12-27, the user: "we should have more irregularities on the ground"): knolls a few
// metres high in loose groups, and here and there a bank — a short steep side, a long gentle one. Only ever added, before
// the rivers cut; none on roads, by water, round a place, nor up in the mountains (they have their own relief).
function lumps(x, z, h) {
    let k = smooth(WATER + 2.2, WATER + 5, h) * smooth(95, 65, h); if (k <= 0) return h;
    k *= smooth(9, 34, roadNear(x, z)); if (k <= 0) return h;
    for (const p of LAYOUT.places) { const d = Math.hypot(x - p.world[0], z - p.world[1]); if (d < 300) { k *= smooth(170, 300, d); if (k <= 0) return h; } }
    k *= smooth(420, 640, Math.hypot(x - CITY.x, z - CITY.z)) * smooth(380, 560, Math.hypot(x - GLADE.x, z - GLADE.z)); if (k <= 0) return h;
    const knoll = Math.pow(smooth(0.5, 0.78, fbm(x * 0.03 + 71, z * 0.03 - 33, 2)), 1.2) * 4.2 * smooth(0.4, 0.58, fbm(x * 0.0055 - 9, z * 0.0055 + 27, 2));
    const s = fbm(x * 0.0105 + 5, z * 0.0105 + 88, 3), saw = v => { const u = ((v % 1) + 1) % 1; return u < 0.16 ? smooth(0, 0.16, u) : 1 - smooth(0.16, 1, u); };
    const bank = saw(s * 5.5) * 2.8 * smooth(0.47, 0.6, fbm(x * 0.008 + 140, z * 0.008 - 61, 2));
    return h + (knoll + bank) * k;
}
export function eldoriaHeight(x, z) { const h = lumps(x, z, landHeight(x, z)); return highRoadLand(x, z, mainChannel(carveRivers(riverProfiles(landHeight), h, x, z), x, z), mainRiverAt(x, z)); }
const ROAD_D = (x, z) => { try { return roadDist(x, z); } catch { return Infinity; } };   /* (0.69: the canal passes under the roads) */
// The main river's channel (Plan B): its control points' width and banks along a smooth course (the west part, from the
// lake to the junction, as wide), cut after every landform so nothing refills it: a deep bed (navigable), the banks
// rising at each side's own steepness — sheer where the cover has cliffs, a soft valley on the plains.
const MAIN_PTS = (() => {
    const west = [[-1375, -632, 14, 0.2, 0.2, 1.6], [-825, -742, 14, 0.2, 0.2, 1.6], [0, -908, 16, 0.2, 0.2, 1.6]];
    const ctl = [...west, ...MAIN_EAST], out = [];
    for (let i = 0; i < ctl.length - 1; i++) {
        const p0 = ctl[Math.max(0, i - 1)], p1 = ctl[i], p2 = ctl[i + 1], p3 = ctl[Math.min(ctl.length - 1, i + 2)], n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 8));
        for (let k = 0; k < n; k++) { const t = k / n, cr = j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t * t * t), li = j => p1[j] + (p2[j] - p1[j]) * (t * t * (3 - 2 * t));
            out.push([cr(0), cr(1), li(2), li(3), li(4), li(5)]); }
    }
    out.push(ctl[ctl.length - 1]); return out;
})();
const MAIN_GRID = new Map(), MAIN_CELL = 64, MAIN_REACH = 420;
for (let i = 0; i < MAIN_PTS.length - 1; i++) { const [ax, az] = MAIN_PTS[i], [bx, bz] = MAIN_PTS[i + 1];
    for (let cx = Math.floor((Math.min(ax, bx) - MAIN_REACH) / MAIN_CELL); cx <= Math.floor((Math.max(ax, bx) + MAIN_REACH) / MAIN_CELL); cx++)
        for (let cz = Math.floor((Math.min(az, bz) - MAIN_REACH) / MAIN_CELL); cz <= Math.floor((Math.max(az, bz) + MAIN_REACH) / MAIN_CELL); cz++) { const k = cx + ',' + cz; (MAIN_GRID.get(k) ?? MAIN_GRID.set(k, []).get(k)).push(i); } }
export function mainRiverAt(x, z) {   // → { d, hw, slope, side } (side > 0: the left bank going downstream) or null
    const list = MAIN_GRID.get(Math.floor(x / MAIN_CELL) + ',' + Math.floor(z / MAIN_CELL)); if (!list) return null;
    let best = null;
    for (const i of list) { const a = MAIN_PTS[i], b = MAIN_PTS[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
        const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
        if (!best || d < best.d) { const side = dx * (z - a[1]) - dz * (x - a[0]) < 0 ? 1 : -1; best = { d, hw: a[2] + (b[2] - a[2]) * t, slope: side > 0 ? a[3] + (b[3] - a[3]) * t : a[4] + (b[4] - a[4]) * t, depth: a[5] + (b[5] - a[5]) * t, side }; } }
    return best;
}
function mainChannel(h, x, z) {
    const r = mainRiverAt(x, z); if (!r) return h;
    // its valley floor stays dry above the water (old hollows by the new course flooded): not by the lake, the sea, or a
    // tributary's own channel
    if (r.d > r.hw + 2 && h < WATER + 0.9 && x > 600 && x < 3700) { const lift = smooth(r.hw + 2, r.hw + 14, r.d) * smooth(40, 70, riverDistUp(x, z)); h = h + (WATER + 0.9 + (fbm(x * 0.03, z * 0.03, 2) - 0.5) * 0.6 - h) * lift; }
    const wob = (fbm(x * 0.02 + 3, z * 0.02 - 7, 2) - 0.5) * Math.min(10, r.hw * 0.25) / (1 + r.slope), d = r.d + wob;   // (a shore that wanders a little; cliffs stay true)
    if (d < r.hw) return Math.min(h, WATER - r.depth + (r.depth - 0.1) * (Math.max(0, d) / r.hw) ** 3);
    const e = d - r.hw;
    return Math.min(h, WATER - 0.1 + e * r.slope * (1 + 0.15 * (fbm(x * 0.05, z * 0.05, 2) - 0.5)) + Math.max(0, e - 150) ** 2 * 0.004);   // (steepening far out: the cut always meets the land before its reach ends)
}
export const highlandRivers = () => riverProfiles(landHeight);   // (for the checks)
function landPre(x, z) {
    // gentle land
    // the land between places: broad swells; in some country ridged chains of foothills with valleys between, in other
    // country open plains (a slow mask decides which); rolling ground; the small unevenness underfoot
    // (fbm lives mostly in 0.27–0.75: stretched to the full 0–1 so crests are crests and valleys are valleys)
    const N = v => Math.max(0, Math.min(1, (v - 0.5) * 2.3 + 0.5));
    const hilly = smooth(0.42, 0.62, fbm(x * 0.0006 + 40, z * 0.0006 - 12, 2));
    // roads follow valleys: within ~150 m of a road the foothills and the rolling ground ease off (the land shaped round
    // the way people travel, so a road never has to climb over a crest)
    const vale = smooth(120, 30, roadNear(x, z));   // (160 → 120 m and a lighter hand, 0.61: the roads now find the valleys themselves — tools/route_roads.mjs — so the land keeps more of its relief beside them)
    const chains = Math.pow(1 - Math.abs(N(fbm(x * 0.0042 + 11, z * 0.0042 + 3, 4)) * 2 - 1), 2.2) * 52 * hilly * (1 - 0.6 * vale);   // (38 → 52 m, 2026-12-06: more relief)
    let h = 4 + N(fbm(x * 0.0011, z * 0.0011, 4)) * 30 + chains + (N(fbm(x * 0.0025, z * 0.0025, 3)) - 0.5) * 18 * (1 - 0.4 * vale) + (fbm(x * 0.02, z * 0.02, 2) - 0.5) * 3;
    // (the Summit's massif — summit.js — is raised after the river, below)
    // the Fire Gate's mountain
    // The fire mountain: a caldera, the Inferno Labyrinth in its hollow; a gorge through its wall toward the Fire Gate
    // (open) and another toward the Ruins (the way Xarathos barred); the Fire Gate in the valley at its western foot.
    const dL = Math.hypot(x - LAB.x, z - LAB.z);
    if (dL < 700) {
        const crag = 0.62 + 0.7 * Math.pow(1 - Math.abs(fbm(x * 0.009 + 51, z * 0.009 - 23, 3) * 2 - 1), 2.2);   // jagged crests and spurs, not a dome
        let ring = 155 * Math.exp(-Math.pow((dL - 165) / 85, 2)) * crag + 40 * Math.exp(-Math.pow((dL - 260) / 120, 2)) * fbm(x * 0.012, z * 0.012, 2);
        for (const to of [FIRE, RUINS]) {   // the gorges through the caldera's wall
            const g = gorgeMask(LAB, to, x, z, 14);
            ring *= 1 - 0.9 * g;
        }
        h = Math.max(h, h * 0.4 + ring);
    }
    const dFG = Math.hypot(x - FIRE.x, z - FIRE.z);
    if (dFG < 420) h = h + (9 + fbm(x * 0.01, z * 0.01, 2) * 4 - h) * smooth(420, 140, dFG) * (1 - smooth(260, 120, dL));
    // Thaloria (the city is stamped in, W2.2): low hills round it; the Citadel's plateau carries on north of the gorge
    // Thaloria's hill carries on beyond its walls and rolls down into the land (no pedestal under the city)
    const dC = Math.hypot(x - CITY.x, (z - (CITY.z + 95)) * 1.1), cityW = dC < 560 && z > CITY.z - 50 ? smooth(560, 230, dC) : 0;
    if (cityW > 0) h = h + (cityGround(x - CITY.x, z - CITY.z) + 2 - h) * cityW;
    const dK = Math.hypot(x - CITADEL.x, (z - (CITADEL.z - 120)) * 0.8);
    if (dK < 360) h = h + (29 + fbm(x * 0.01, z * 0.01, 2) * 6 - h) * smooth(360, 150, dK);
    // The glade's mountains: a small range round Eldrin's vale, and the vale is the crater of one of them. The crater's
    // outer flanks fall from its snowy rim to the foothills; its neighbours stand higher, snow-capped, joined by rugged
    // saddles; the south stays open (the pass cut through the rim, and the road down to the city).
    const dG = Math.hypot(x - GLADE.x, z - GLADE.z);
    if (dG < 1500) {
        const lx = x - GLADE.x, lz = z - GLADE.z;
        const rug = 0.8 + 0.4 * Math.pow(1 - Math.abs(fbm(x * 0.006 + 31, z * 0.006 - 17, 3) * 2 - 1), 2);
        // the crater: the vale's own wall carried on to its crest and down its flanks (craterRim.js; the stamp fills its inside)
        let m = Math.max(6 + 6 * fbm(x * 0.02, z * 0.02, 2), dG < 560 ? CRATER_FLOOR + craterWall(lx, lz) + ((fbm(lx * 0.018 + 10, lz * 0.018 + 10) - 0.5) * 14 + 0.6) * smooth(200, 118, dG) : 0);
        // its neighbours: peaks, and the saddles between them
        for (const [px, pz, ph, pr] of GLADE_PEAKS) m = Math.max(m, ph * Math.exp(-((lx - px) ** 2 + (lz - pz) ** 2) / (pr * pr)) * rug);
        m = Math.max(m, 55 * Math.exp(-Math.pow(polyDistLocal(GLADE_SADDLES, lx, lz) / 110, 2)) * rug);
        // the way out, south: the pass through the rim and the valley below it stay low
        const gr = gladeRoadDist(x, z), out = smooth(46, 14, gr) * smooth(70, 130, dG);   // the way out: a valley winding with the road (not a straight cut)
        m = m * (1 - 0.8 * out) + 8 * out;
        const k = smooth(1500, 900, dG) * (1 - cityW);   // the range fades into the land around (and gives way to the city's hill)
        h = h + (m - h) * k;
    }
    // the Sylvan Sanctuary: a sheltered valley below the pass's north side (the game's impossible spring)
    const dS = Math.hypot(x - SANCT.x, z - SANCT.z);
    if (dS < 520) h = h + (9 + fbm(x * 0.008, z * 0.008, 2) * 3 - h) * smooth(520, 200, dS);
    // the Divide's spur (user, 2026-11-21: the north closed but for the Summit pass): a rugged ridge from the northern
    // range south to the Summit's ridge's western end, between the Citadel and the Sanctuary (the river cuts a gorge through it)
    { const dS = polyDist(SPUR, x, z); if (dS < 600) {
        const rug = 0.7 + 0.6 * Math.pow(1 - Math.abs(fbm(x * 0.005 + 13, z * 0.005 + 29, 3) * 2 - 1), 2);
        h = Math.max(h, h * 0.4 + 115 * Math.exp(-Math.pow(dS / 170, 2)) * rug);
    } }
    // the river and its banks; a sheer gorge through Thaloria
    const dW = riverDist(x, z);
    const gorge = smooth(700, 250, Math.min(dC, dK));
    const bank = 7 + 33 * (1 - gorge);   // narrow, steep banks in the gorge; wide, soft ones elsewhere
    // its valley (away from the gorge): a broad floor of meadows a few metres above the water, slopes rising gently to
    // the land on either side over ~200 m
    if (dW < 230 && gorge < 0.5) { const floor = WATER + 2.5 + Math.max(0, dW - 30) * 0.05; h = h + (Math.min(h, floor + (dW / 230) ** 2 * 30) - h) * smooth(230, 40, dW) * (1 - gorge * 2); }
    if (dW < bank + 10) h = (WATER - 1.4) + (h - (WATER - 1.4)) * smooth(6, bank, dW);
    // the Summit of Despair and the horns of the Divide round it, the one way through cut into them (summit.js, 2026-12-06)
    h = summitLand(h, x, z, dW);
    // The peaks west of Thaloria (behind the Citadel as the cover sees it, the iron hills' high crests): sharp, craggy
    // horns standing over the river's valley — the land's standard for a mountain seen from afar.
    for (const [px, pz, ph, pr] of WEST_PEAKS) {
        const d = Math.hypot(x - px, z - pz);
        if (d < pr) { const crag = 0.75 + 0.5 * Math.pow(1 - Math.abs(fbm(x * 0.012 + px, z * 0.012 + pz, 3) * 2 - 1), 2); h = Math.max(h, h + ph * Math.pow(1 - d / pr, 1.7) * crag); }
    }
    return h;
}
// The land: the above, then Thaloria's canyon and the Citadel's headland (world/thaloriaGorge.js — the Eldoria's Prophecy
// cover; the city's ground has the same; it reads landPre along the Citadel's stream to lay its ravine's bed), the lands,
// the lake, the coast…
function landHeight(x, z) {
    const N = v => Math.max(0, Math.min(1, (v - 0.5) * 2.3 + 0.5));
    let h = thaloriaLand(x, z, landPre(x, z));
    // the lands (landforms.js): the Frost Highlands, the Middle Range, the Sand Wastes, the Red Canyons
    h = shapeLands(h, x, z, roadNear(x, z));
    h = bluffLand(x, z, h);   // the cover's camera bluff, over the lands
    // Lake Aethera: the lake bed, the shore graded to it (a sandy beach, a reed marsh of pools and mud), its islands
    { const L = lakeInfo(x, z);
      if (L.inside > -260) {
          const shoreH = WATER + 0.5 + (fbm(x * 0.02, z * 0.02, 2) - 0.5) * 0.6, bed = WATER - 1.2 - 8 * smooth(0, 160, L.inside) * (1 - 0.7 * L.marsh);
          if (L.inside > 0) h = bed;   // the water
          else h = h + (shoreH - h) * smooth(-260, -20, L.inside) * (L.beach > 0.3 ? 1 : 0.85);   // the land slopes gently down to it
          if (L.marsh > 0.05 && L.inside > -200 && L.inside < 120) {   // the marsh: low ground just above and below the water, pools among mud and reeds
              const m = WATER + (fbm(x * 0.045 + 7, z * 0.045 - 3, 3) - 0.48) * 2.4;
              h = h + (m - h) * L.marsh * smooth(-200, -60, L.inside) * smooth(120, 40, L.inside);
          }
          for (const [ix, iz, ir, ih] of ISLES) {   // islands: rocky humps, a little beach round each
              const di = Math.hypot(x - (LAKE.x + ix), z - (LAKE.z + iz)), wob = ir * (1 + 0.2 * Math.sin(Math.atan2(z - LAKE.z - iz, x - LAKE.x - ix) * 3 + ix));
              if (di < wob * 1.3) h = Math.max(h, WATER - 0.6 + (ih + 0.6) * Math.pow(Math.max(0, 1 - di / (wob * 1.3)), 1.4) * (0.8 + 0.4 * fbm(x * 0.05, z * 0.05, 2)));
          }
      } }
    // Port Silver's harbour: a bay from the port's quays out to the eastern ocean (the old map's sea, joined to the real one)
    { const dx = x - PORT.x, dz = z - PORT.z; if (dx > 40 && dx < 520 && Math.abs(dz) < 260) {
        const w = 75 + dx * 0.25 + 18 * Math.sin(dx * 0.02 + 1.3), k = smooth(w, w * 0.6, Math.abs(dz - 14 * Math.sin(dx * 0.012))) * smooth(40, 90, dx);
        h = h + (Math.min(h, WATER - 4 - Math.min(6, (dx - 90) * 0.02)) - h) * k;
    } }
    // the Obsidian Gate's pad: level ground round it
    { const dg = Math.hypot(x - OGATE.x, z - OGATE.z); if (dg < 90) h = h + (OGATE_Y - h) * smooth(90, 30, dg); }
    { const dv = Math.hypot(x - VAULT.x, z - VAULT.z); if (dv < 55) h = h + (VAULT_Y - h) * smooth(55, 16, dv); }
    // The Great Rift (docs/3d/WORLD_PLAN.md): the planar scar Vorgos tore at 0 GD — a long jagged chasm across the
    // Scarlands, its floor just above the water (the world's sea would fill it), crags along its lips
    { const d = polyDist(RIFT, x, z); if (d < 90) {
        const t = riftT(x, z), w = 9 + 9 * Math.sin(t * 7.3 + 1.1) * Math.sin(t * 2.1) + 6 * fbm(x * 0.05, z * 0.05, 2) + 5 * Math.sin(Math.PI * t);   // jagged, widest in the middle
        const lip = 3 * Math.exp(-Math.pow((d - w - 6) / 7, 2)) * (0.6 + 0.8 * fbm(x * 0.09, z * 0.09, 2));
        h = h + lip;
        if (d < w + 3) h = h + (WATER + 0.6 + 2 * fbm(x * 0.07, z * 0.07, 2) - h) * smooth(w + 3, w - 4, d);
    } }
    // the west: a craggy range closing the map (user, 2026-11-21), its foot wandering, kept clear of every place; the sea
    // below cuts it into cliffs where it meets the south coast
    // (a chain, not a plateau: green foothills, a crest of peaks and saddles ~420 m in, high country beyond; snow only on
    // the highest summits — groundColor)
    { const foot = westFoot(z);
      if (x < foot + 50) {
          const crestX = foot - 420, rugW = 0.7 + 0.6 * Math.pow(1 - Math.abs(fbm(x * 0.006 - 57, z * 0.006 + 83, 3) * 2 - 1), 2);
          const crestH = 80 + 200 * Math.pow(N(fbm(z * 0.0021 + 11, x * 0.0004 - 4, 3)), 1.6);   // summits up to ~280 m, saddles ~80 m (2026-12-06: bigger mountains)
          const ridge = crestH * Math.exp(-Math.pow((x - crestX) / 290, 2)) * rugW;
          const hills = 26 * smooth(foot + 50, foot - 260, x) * (0.7 + 0.6 * fbm(x * 0.01, z * 0.01, 2));
          const beyond = x < crestX ? 75 * smooth(crestX, crestX - 400, x) * (0.8 + 0.4 * fbm(x * 0.004, z * 0.004, 2)) : 0;
          h = Math.max(h, h + (Math.max(ridge, hills, beyond) - h) * smooth(foot + 50, foot - 200, x));
      } }
    // the continent's coast: the ocean beyond it (cliffs where the land is high, beaches where it is low); the islands
    { const dx = x - CONT.cx, dz = z - CONT.cz, d = Math.hypot(dx, dz), R = coastR(Math.atan2(dz, dx));
      if (d > R - 220) h = h + (WATER - 14 - h) * smooth(R - 160, R + 70, d);
      if (Math.hypot(x - ARCHI.c.x, z - ARCHI.c.z) < 1200) for (const I of ARCHI.isles) {
          const di = Math.hypot(x - I.x, z - I.z), w = I.r * (1 + 0.22 * Math.sin(Math.atan2(z - I.z, x - I.x) * 3 + I.x * 0.01) + 0.1 * Math.sin(Math.atan2(z - I.z, x - I.x) * 7));
          if (di < w * 1.4) { const u = 1 - di / (w * 1.4);   // (2026-12-06: tropical isles) a shallow shelf, a wide beach of pale sand, then the island's hill
              h = Math.max(h, WATER - 4 + 4.9 * smooth(0, 0.2, u) + 0.5 * smooth(0.2, 0.34, u) + I.h * Math.pow(smooth(0.3, 1, u), 1.3) * (0.8 + 0.4 * fbm(x * 0.03, z * 0.03, 2))); }
      } }
    // the north: high mountains where the land runs on beyond the world (the old straight east coast and south edge are
    // gone: the coast above replaces them)
    // (a chain like the west's: green foothills, a crest of summits and saddles ~420 m in, high country beyond; snow only
    // on the highest summits — groundColor)
    { const foot = northFoot(x);   // a wandering foot, kept clear of every place
      if (z < foot + 50) {
          const crestZ = foot - 420, rugN = 0.7 + 0.6 * Math.pow(1 - Math.abs(fbm(x * 0.006 + 91, z * 0.006 - 41, 3) * 2 - 1), 2);
          const crestH = 90 + 230 * Math.pow(N(fbm(x * 0.0021 - 7, z * 0.0004 + 19, 3)), 1.6);   // summits up to ~320 m, saddles ~90 m (2026-12-06: bigger mountains)
          const ridge = crestH * Math.exp(-Math.pow((z - crestZ) / 300, 2)) * rugN;
          const hills = 26 * smooth(foot + 50, foot - 260, z) * (0.7 + 0.6 * fbm(x * 0.01 + 5, z * 0.01, 2));
          const beyond = z < crestZ ? 80 * smooth(crestZ, crestZ - 400, z) * (0.8 + 0.4 * fbm(x * 0.004 + 3, z * 0.004, 2)) : 0;
          h = Math.max(h, h + (Math.max(ridge, hills, beyond) - h) * smooth(foot + 50, foot - 200, z));
      } }
    return h;
}

// Roads are laid like real ones: each a smooth curve (Catmull-Rom through the layout's points — no sharp bends), its bed
// a profile of the land beneath smoothed and held to a 10% grade, the land cut into hillsides and built up over hollows
// along it (graded() below). A grid of 32 m cells finds the nearest road point fast.
const ROAD_STEP = 8, ROAD_GRADE = 0.10, ROAD_CELL = 32;   // (0.61, the user: "make sure the road is NEVER too steep — real and natural": 13% → 10%, a real road's grade)   // (13%: the steepest approach — off the hill into the Lower Town — needs ~12%)
function curve(pts) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
        const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / ROAD_STEP));
        for (let k = 0; k < n; k++) {
            const t = k / n, t2 = t * t, t3 = t2 * t;
            const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
            out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
        }
    }
    out.push(pts[pts.length - 1]);
    return out;
}
export const ROAD_CURVES = ROADS.map(curve);
const roadGrid = new Map();   // cell → [[roadIndex, pointIndex]]
ROAD_CURVES.forEach((c, ri) => c.forEach(([x, z], pi) => { const k = (Math.floor(x / ROAD_CELL) + 4096) * 8192 + Math.floor(z / ROAD_CELL) + 4096; (roadGrid.get(k) ?? roadGrid.set(k, []).get(k)).push(ri, pi); }));   /* (number keys, pairs laid flat: no string, no list per lookup) */
// The nearest road point within reach: { d, ri, pi, t } (t: along the segment pi → pi+1).
// (2026-12-10: written to make no garbage — it runs for every ground lookup near a road, the camera's ~30 a frame among them)
function nearestRoad(x, z, reach = 20, below = Infinity) {   // (below: only roads listed before that one)
    let bd = reach, bri = -1, bpi = 0, bt = 0;
    const cx = Math.floor(x / ROAD_CELL), cz = Math.floor(z / ROAD_CELL), n = Math.ceil(reach / ROAD_CELL);
    for (let dz = -n; dz <= n; dz++) for (let dx = -n; dx <= n; dx++) {
        const l = roadGrid.get((cx + dx + 4096) * 8192 + cz + dz + 4096); if (!l) continue;
        for (let e = 0; e < l.length; e += 2) {
            const ri = l[e], pi = l[e + 1];
            if (ri >= below) continue;
            const c = ROAD_CURVES[ri];
            for (let j = pi - 1; j <= pi; j++) {
                if (j < 0 || j >= c.length - 1) continue;
                const a = c[j], b = c[j + 1], ax = a[0], az = a[1], ddx = b[0] - ax, ddz = b[1] - az, L2 = ddx * ddx + ddz * ddz || 1;
                const t = Math.max(0, Math.min(1, ((x - ax) * ddx + (z - az) * ddz) / L2)), ex = x - ax - ddx * t, ez = z - az - ddz * t, d = Math.sqrt(ex * ex + ez * ez);
                if (d < bd) { bd = d; bri = ri; bpi = j; bt = t; }
            }
        }
    }
    return bri < 0 ? null : { d: bd, ri: bri, pi: bpi, t: bt };
}
const roadDist = (x, z) => nearestRoad(x, z, 12)?.d ?? Infinity;
// How near a road is (for shaping the land round roads): from a 24 m grid of cached distances, interpolated.
const NEAR_CELL = 24, NEAR = new Map();
function nearAt(i, j) {
    const k = i + ',' + j; let v = NEAR.get(k);
    if (v === undefined) {
        const x = i * NEAR_CELL, z = j * NEAR_CELL; v = 400;
        for (const c of ROAD_CURVES) for (let p = 0; p < c.length; p += 2) { const d = Math.hypot(c[p][0] - x, c[p][1] - z); if (d < v) v = d; }
        NEAR.set(k, v);
    }
    return v;
}
function roadNear(x, z) {
    if (NO_ROADS) return 400;   // (the land as it would be without roads: what tools/route_roads.mjs routes them over)
    const fx = x / NEAR_CELL, fz = z / NEAR_CELL, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j;
    return (nearAt(i, j) * (1 - u) + nearAt(i + 1, j) * u) * (1 - w) + (nearAt(i, j + 1) * (1 - u) + nearAt(i + 1, j + 1) * u) * w;
}
let NO_ROADS = false;
export function routingGround(x, z) { NO_ROADS = true; try { return eldoriaHeight(x, z); } finally { NO_ROADS = false; } }   // (tools/route_roads.mjs)
export { riverDist, WATER, roadNear };
// The roads' beds, from the land as it is (places included); held to the grade; then the land graded to them.
function graded(ground, stamps) {
    stamps = stamps.filter(st => !st.overlay);   // (overlay places — camps, farms, cairns — sit on the land as it is)
    const inPlace = (x, z) => stamps.some(st => x > st.X0 - 4 && x < st.X1 + 4 && z > st.Z0 - 4 && z < st.Z1 + 4 && edgeDist(st, x, z) < 2);
    const beds = landMemo('roadBeds', () => { const beds = [];   /* (kept with the baked land: ~1 s of a phone's start) */
    ROAD_CURVES.forEach((c, ci) => {
        let h = c.map(([x, z]) => ground(x, z));
        const W = 6;   // ±48 m smoothing
        h = h.map((_, i) => { let s0 = 0, n = 0; for (let k = -W; k <= W; k++) { const v = h[i + k]; if (v !== undefined) { s0 += v; n++; } } return s0 / n; });
        const g = ROAD_GRADE * ROAD_STEP, pin = c.map(([x, z]) => inPlace(x, z) || (ROADS[ci] === HIGH_ROAD && highRoadOwn(x, z)));   // inside a place the road is the place's own ground: pinned
        const nearPlace = (x, z) => stamps.some(st => x > st.X0 - 44 && x < st.X1 + 44 && z > st.Z0 - 44 && z < st.Z1 + 44 && edgeDist(st, x, z) < 40);
        for (const e of [0, c.length - 1]) if (nearPlace(...c[e])) pin[e] = true;   // a road ending by a place: its end at the ground there (the grade works back from it)
        c.forEach(([x, z], i) => { if (pin[i]) h[i] = ground(x, z); });
        // where it runs on an earlier road (a shared trunk: tools/route_roads.mjs), it is that road: the same bed, pinned
        c.forEach(([x, z], i) => { if (pin[i]) return; const r = nearestRoad(x, z, 6, ci); if (r && r.d < 5) { const b = beds[r.ri]; h[i] = b[r.pi] + (b[r.pi + 1] - b[r.pi]) * r.t; pin[i] = true; } });
        const gs = c.map(([x, z], i) => i ? ROAD_GRADE * Math.hypot(x - c[i - 1][0], z - c[i - 1][1]) : 0);   // (the rise allowed between two points: by their real distance)
        const g0 = c.map(([x, z]) => ground(x, z));   // never cut deeper than 14 m (a cutting) nor raised more than 7 m (an embankment)
        const bound = i => { if (!pin[i]) h[i] = Math.max(WATER + 0.6, Math.min(g0[i] + 7, Math.max(g0[i] - 14, h[i]))); };   // (a causeway over water)
        for (let it = 0; it < 6; it++) {   // the grade and the bounds in turn, till both hold (once each left the bounds steepening the grade)
            for (let i = 1; i < h.length; i++) if (!pin[i]) h[i] = Math.max(h[i - 1] - gs[i], Math.min(h[i - 1] + gs[i], h[i]));
            for (let i = h.length - 2; i >= 0; i--) if (!pin[i]) h[i] = Math.max(h[i + 1] - gs[i + 1], Math.min(h[i + 1] + gs[i + 1], h[i]));
            for (let i = 0; i < h.length; i++) bound(i);
        }
        // last, the grade once more: where the bounds and the grade disagree (a road leaving a place set high above the
        // land) the grade wins — a taller embankment or a deeper cutting, never a steep road (0.61)
        for (let i = 1; i < h.length; i++) if (!pin[i]) h[i] = Math.max(h[i - 1] - gs[i], Math.min(h[i - 1] + gs[i], h[i]));
        for (let i = h.length - 2; i >= 0; i--) if (!pin[i]) h[i] = Math.max(h[i + 1] - gs[i + 1], Math.min(h[i + 1] + gs[i + 1], h[i]));
        beds.push(h);
    });
    return beds; });
    const placeEdge = (x, z) => { let d = Infinity; for (const st of stamps) if (x > st.X0 - 30 && x < st.X1 + 30 && z > st.Z0 - 30 && z < st.Z1 + 30) d = Math.min(d, edgeDist(st, x, z)); return d; };
    const fn = (x, z) => {
        const h = ground(x, z), r = nearestRoad(x, z, 16);
        if (!r || r.d > 16) return h;
        const pe = placeEdge(x, z);
        if (pe < 2) return h;   // a place keeps its own streets
        const b = beds[r.ri], bed = b[r.pi] + (b[r.pi + 1] - b[r.pi]) * r.t;
        if (ROADS[r.ri] === HIGH_ROAD) { if (highRoadOwn(x, z)) return h; const m = mainRiverAt(x, z); if (m && m.d < m.hw + 6) return h + (bed - h) * (1 - smooth(4, 16, r.d)) * smooth(0, 6, m.d - m.hw); }   /* (its own land carries it; no causeway in the river: bridges) */
        return h + (bed - h) * (1 - smooth(4, 16, r.d)) * smooth(6, 20, riverDist(x, z)) * smooth(2, 8, pe);   // (eased in from the place's own ground: no step where the road enters) flat across 8 m, banks out to 16 m (its profile already meets a place's ground where it enters); at a river it fords — the channel keeps its depth (no dam)
    };
    fn.beds = beds;   // (for the checks: tools/node_world.mjs roads)
    return fn;
}

// The places stamped into the world (W2.2). Thaloria: the city (its own map, content/thaloria.js), set on the gorge
// with its river at the world's water level; its West and East Gates now open on the land itself.
// The others (the glade, the East Road, the Summit's trail, the Sanctuary) sit at their layout positions, raised or
// lowered to meet the land best round their edges (oy: the mean gap along the rect's border).
const EAST_APPROACH = place('Summit of Despair — the Approach'), EAST_ROAD = place('The East Road (Thalorian Wilds)');
function fitOy(map, ox, oz, [x0, z0, x1, z1]) {
    let sum = 0, n = 0;
    for (let t = 0; t <= 1.0001; t += 0.05) for (const [x, z] of [[x0 + (x1 - x0) * t, z0], [x0 + (x1 - x0) * t, z1], [x0, z0 + (z1 - z0) * t], [x1, z0 + (z1 - z0) * t]]) { sum += eldoriaHeight(x + ox, z + oz) - map.heightAt(x, z); n++; }
    return sum / n;
}
// The story's three places: their passes (to: where the way leads; requires: the story flag that opens it).
const STORY = [
    { id: 'fire_gate', name: 'Fire Gate', floor: 10, ways: [{ to: () => place('Sylvan Sanctuary'), requires: 'aether_sight' }, { to: () => place('Inferno Labyrinth') }] },
    { id: 'inferno_labyrinth', name: 'Inferno Labyrinth', floor: 26, ways: [{ to: () => place('Fire Gate') }, { to: () => place('Ruins of Eldoria'), requires: 'xarathos_destroyed' }] },
    { id: 'ruins_of_eldoria', name: 'Ruins of Eldoria', ways: [{ to: () => place('Inferno Labyrinth') }] },
];
// Every exit that led from one of these places to another of them is gone in the open world: you walk there.
const IN_WORLD = ['coldhearth', 'outdoor', 'thaloria', 'east_road', 'the_summit', 'sylvan_sanctuary', 'thaloria_lower', 'citadel_plateau', 'summit_of_despair', 'whisper_wood', 'the_crossroads', 'iron_hollow', 'duskmeet', 'graywatch', 'lake_aethera', 'port_silver', 'emerald_fields', 'new_ravenspire', 'fire_gate', 'inferno_labyrinth', 'ruins_of_eldoria'];
export function makeStamps(quality) {
    // Thaloria: the scholar-city on its hill (content/thaloriaCity.js, from the plan), the gorge on its north side.
    const out = [prepStamp({ id: 'thaloria', map: createThaloriaCity({ quality }), ox: CITY.x, oy: 2, oz: CITY.z, rect: [-188, -126, 188, 262], drop: new Set(IN_WORLD), round: 3.2, wobble: 0.04 })];   // (a walled city: a squarer outline, still no sharp corner)
    // The Lower Town, out of the South Gate; the Citadel's plateau, at the top of the cliff stair (their own region maps).
    try {
        const lazy = id => ({ steps: () => buildRegionSteps(noRim(REGION_DEFS[id]), { quality }), make: () => buildRegion(noRim(REGION_DEFS[id]), { quality }), heightAt: regionHeight(noRim(REGION_DEFS[id])) });   // built when you come near
        out.push(prepStamp({ id: 'thaloria_lower', ...lazy('thaloria_lower'), ox: CITY.x + 40, oy: 2, oz: CITY.z + 262 + 56, rect: [-52, -52, 52, 52], drop: new Set(IN_WORLD), round: 4, blend: 120 }));   // (cropped inside its old rim; level with the city)
        { const cH = regionHeight(noRim(REGION_DEFS.citadel_plateau));   /* (Plan B, 2026-12-10: on its headland over the main river, south of the city; its terrace at the headland's top, its front to the river) */
          out.push(prepStamp({ id: 'citadel_plateau', ...lazy('citadel_plateau'), ox: CIT.x, oy: CIT.top - cH(0, 0), oz: CIT.z + 10, rect: [-46, -46, 46, 22], drop: new Set(IN_WORLD), round: 4, blend: 24 })); }
    } catch (e) { console.warn('[eldoria] stamp failed (Thaloria\'s neighbours)', e); }
    // The story's three (chapters 6–11 stage their scenes here — content/chapters.js runs them in the place's frame):
    // each keeps its own rim of rock, with a pass cut through it toward each neighbour, an invisible wall along the crest
    // elsewhere, and on a pass the story has not opened yet, a gate of flame (the Fire Gate: once the Elemental has given
    // you the aether-sight; the Ruins: once Xarathos is destroyed).
    for (const S of STORY) {
        try {
            const def = REGION_DEFS[S.id], H = regionHeight(def), at = place(S.name), half = (def.half ?? 70) - 2, H0 = H(0, 0);
            const ways = S.ways.map(w => ({ ...w, a: Math.atan2(w.to().z - at.z, w.to().x - at.x) }));
            const shape = Hf => (x, z) => {   // the passes, cut through the rim down to the floor
                let h = Hf(x, z); const r = Math.hypot(x, z);
                if (r > 30) for (const w of ways) {
                    const ca = Math.cos(w.a), sa = Math.sin(w.a), along = x * ca + z * sa, lat = Math.abs(-x * sa + z * ca);
                    if (along > 0) { const k = smooth(11, 6, lat) * smooth(30, 42, r); h = h + (H0 + 0.3 - h) * k; }
                }
                return h;
            };
            const Hs = shape(H), oy = landMemo(`oy_${S.id}`, () => Math.max(WATER + 3 - H0, (S.floor ?? eldoriaHeight(at.x, at.z)) - H0));   /* (each place's level kept with the baked land: a land-height lookup is ~7 ms on a phone) */
            const st = prepStamp({ id: S.id, make: () => storyPlace(S, def, shape, ways, half), heightAt: Hs, ox: at.x, oy, oz: at.z, rect: [-half, -half, half, half], drop: new Set(IN_WORLD) });
            st.tick = ctx => { for (const g of st.gates ?? []) { const open = settings.god || !!ctx.flags?.[g.requires]; if (open === g.open) continue; g.open = open; const i = st.map.colliders.indexOf(g.wall); if (open && i >= 0) st.map.colliders.splice(i, 1); if (!open && i < 0) st.map.colliders.push(g.wall); if (g.veil) g.veil.visible = !open; } };
            st.onBuilt = map => { st.gates = map._gates; };
            out.push(st);
        } catch (e) { console.warn('[eldoria] stamp failed', S.id, e); }
    }
    function storyPlace(S, def, shape, ways, half) {
        const map = buildRegion(def, { quality, shape });
        // the crest wall: the square of the rim, broken where a pass goes through (a wall of flame across a closed one)
        const R = half - 8, gaps = ways.map(w => ({ w, p: { x: Math.cos(w.a) * R / Math.max(Math.abs(Math.cos(w.a)), Math.abs(Math.sin(w.a))), z: Math.sin(w.a) * R / Math.max(Math.abs(Math.cos(w.a)), Math.abs(Math.sin(w.a))) } }));
        const corners = [[-R, -R], [R, -R], [R, R], [-R, R], [-R, -R]];
        for (let c = 0; c < 4; c++) {
            const [ax, az] = corners[c], [bx, bz] = corners[c + 1], n = 12;
            for (let i = 0; i < n; i++) {
                const x0 = ax + (bx - ax) * i / n, z0 = az + (bz - az) * i / n, x1 = ax + (bx - ax) * (i + 1) / n, z1 = az + (bz - az) * (i + 1) / n;
                const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
                if (gaps.some(g => Math.hypot(g.p.x - mx, g.p.z - mz) < 11)) continue;
                map.colliders.push({ ax: x0, az: z0, bx: x1, bz: z1, r: 0.6, kind: 'wall', y0: -60, y1: 200, barrier: true });
            }
        }
        map._gates = [];
        for (const { w, p } of gaps) {
            if (!w.requires) continue;
            const ca = Math.cos(w.a), sa = Math.sin(w.a);
            const wall = { ax: p.x + sa * 11, az: p.z - ca * 11, bx: p.x - sa * 11, bz: p.z + ca * 11, r: 0.8, kind: 'wall', y0: -60, y1: 200, barrier: true };
            const veil = buildArch(map.scene, p.x, map.heightAt(p.x, p.z), p.z, Math.atan2(ca, sa) + Math.PI / 2);   // an arch across the pass
            veil.userData.veil = false; veil.material.color?.setHex?.(0xff7a2a); veil.scale.set(3, 1.6, 1);   // its veil a wall of flame (it stays: not a door)
            map.colliders.push(wall);
            map._gates.push({ requires: w.requires, wall, veil, open: false });
        }
        return map;
    }
    // The other regions on the road: each set at its world-map place, cropped just inside its old rim (measured: the
    // first rise of 5 m above its middle along each axis), its middle at the land's height (never below the sea).
    // (Not yet: the Fire Gate, the Inferno Labyrinth and the Ruins — chapters 6–11 stage their scenes on those maps
    // (content/chapters.js), so they stay behind their doors until those scenes are ported.)
    for (const [id, name] of [['summit_of_despair', 'Summit of Despair — the Approach'], ['whisper_wood', 'Whisper-Wood'], ['the_crossroads', 'The Crossroads'], ['iron_hollow', 'Iron Hollow'], ['duskmeet', 'Duskmeet'], ['graywatch', 'Graywatch'], ['lake_aethera', 'Lake Aethera'], ['port_silver', 'Port Silver'], ['emerald_fields', 'The Emerald Fields'], ['new_ravenspire', 'New Ravenspire']]) {
        try {
            const DEF = noRim(REGION_DEFS[id]), H = regionHeight(DEF), at = place(name), H0 = H(0, 0), half = REGION_DEFS[id].half ?? 90;   // (its ground, without building it)
            const base = Math.max(H0, (REGION_DEFS[id].water ?? -1.2) + 1.5);   // (a lake's floor is not the ground: measure from its water line)
            const reach = (dx, dz) => { for (let r = 8; r < half; r += 2) if (H(dx * r, dz * r) > base + 5) return Math.max(24, r - 4); return half - 6; };
            const rect = [-reach(-1, 0), -reach(0, -1), reach(1, 0), reach(0, 1)];
            if (id === 'port_silver') { rect[2] = half - 2; rect[1] = Math.min(rect[1], -60); rect[3] = Math.max(rect[3], 60); }   // the harbour's water runs to its east edge (and on to the sea)
            const lake = (REGION_DEFS[id].features ?? []).some(f => f.type === 'lake');
            // a region with a lake sits with its water at the world's sea level (the world's water fills it; its own sheet goes)
            const oy = landMemo(`oy_${id}`, () => lake ? WATER - (REGION_DEFS[id].water ?? -1.2) : Math.max(WATER + 3 - H0, eldoriaHeight(at.x, at.z) - H0));
            out.push(prepStamp({ id, steps: () => buildRegionSteps(DEF, { quality }), make: () => buildRegion(DEF, { quality }), heightAt: H, ox: at.x, oy, oz: at.z, rect, drop: new Set(IN_WORLD), blend: 100, ...(id === 'summit_of_despair' ? { ringMax: 90 } : {}) }));   // (the Approach: at the Summit's foot, the massif stands close)   // (a wider ring: its banks gentle where it meets the land)
        } catch (e) { console.warn('[eldoria] stamp failed', id, e); }
    }
    // Coldhearth (2026-12-06): the Frost Highlands' village, on the upper terrace (landforms.js) — game-only
    try {
        const DEF = noRim(REGION_DEFS.coldhearth), H = regionHeight(DEF), H0 = H(0, 0), half = (REGION_DEFS.coldhearth.half ?? 64) - 6;
        out.push(prepStamp({ id: 'coldhearth', steps: () => buildRegionSteps(DEF, { quality }), make: () => buildRegion(DEF, { quality }), heightAt: H, ox: VILLAGE.x, oy: landMemo('oy_coldhearth', () => eldoriaHeight(VILLAGE.x, VILLAGE.z) - H0), oz: VILLAGE.z, rect: [-half, -half, half, half], drop: new Set(IN_WORLD), blend: 100 }));
    } catch (e) { console.warn('[eldoria] stamp failed', 'coldhearth', e); }
    const more = [
        // [id, build, where, rect (cropped inside the old map's border walls), dropped exits, anchor: the local point set
        //  at the land's height]
        ['outdoor', () => createOutdoor({ quality }), GLADE, [-118, -118, 118, 118], ['thaloria'], null, CRATER_FLOOR],   // the whole vale: its cliffs, ridges and the waterfall
        ['east_road', () => createEastRoad({ quality, joins: ROAD_CURVES.map(c => c.map(([x, z]) => [x - EAST_ROAD.x, z - EAST_ROAD.z])) }), EAST_ROAD, [-94, -78, 94, 78].map(v => v * EAST_ROAD_SCALE),   /* (0.61: the place 1.6× bigger) */ ['thaloria', 'the_summit'], null],
        ['sylvan_sanctuary', () => createSanctuary({ quality }), SANCT, [-55, -55, 55, 55], [], [0, 0]],
    ];
    for (const [id, make, at, rect, drop, anchor, minOy = -Infinity] of more) {
        try {
            const map = make();
            const oy0 = landMemo(`oy_${id}`, () => anchor ? eldoriaHeight(at.x + anchor[0], at.z + anchor[1]) - map.heightAt(anchor[0], anchor[1]) : fitOy(map, at.x, at.z, rect));
            const oy = Math.max(minOy, oy0);   // (a floor never below the sea)
            out.push(prepStamp({ id, map, ox: at.x, oy, oz: at.z, rect, drop: new Set([...drop, ...IN_WORLD]), dropIf: t => /Sylvan Sanctuary/.test(t.label ?? '') && id === 'the_summit', wake: id === 'the_summit' ? 0 : 220, ...(id === 'east_road' ? { blend: 150 } : {}), ...(id === 'the_summit' ? { blend: 260, blendUp: true, round: 2.3, wobble: 0.12, dropWater: true } : {}) }));   // the Summit: its flanks carry on 260 m as the massif's shoulders   // the mountain thinks anyone off its trail has fallen: it wakes only when you are on it
        } catch (e) { console.warn('[eldoria] stamp failed', id, e); }
    }
    return out;
}

// ---------- biomes (content/world/biomes/*.json — the registry; biome_maps/eldoria.json — which place has which, and
// free zones) ----------
// Each biome: palette, vegetation (density, kinds, colours, trunks), wildlife, creatures, mood, radius. A place's biome
// holds full strength over it and fades over its radius beyond; a zone paints a biome anywhere (x, z, r); the map's base
// biome keeps a little weight everywhere, so open country between places stays itself. Edited in the Land Editor.
export const BIOMES = Object.fromEntries(Object.values(import.meta.glob('./biomes/*.json', { eager: true, import: 'default' })).map(b => [b.id, b]));
import BIOME_MAP from './biome_maps/eldoria.json';
import LAND_MEMO from './baked/eldoria_memo.json';
// Results worked out from the land that never change while it doesn't (the water spots…): kept with the baked land
// (src/game/landbake.js writes them) — the game reads them; on your PC it works them out again and warns when they differ.
const MEMO_OUT = {};
const landMemo = (k, f) => {
    if (LAND_MEMO[k] !== undefined && (!import.meta.env.DEV || /Android/i.test(navigator.userAgent))) return LAND_MEMO[k];
    const v = f(); MEMO_OUT[k] = v;
    if (import.meta.env.DEV && LAND_MEMO[k] !== undefined && JSON.stringify(LAND_MEMO[k]) !== JSON.stringify(v)) console.warn(`[land] the baked "${k}" is older than the land — rebake: npm run bake-land`);
    return v;
};
import { addVeil, RELIQUARY } from './veil.js';
export { BIOME_MAP };
const BIOME_MAP_E = BIOME_MAP;
export function makeBiomes(stamps, BIOME_MAP = BIOME_MAP_E) {   // (a world's biome map: Eldoria's by default; Nythoria passes its own)
    const mk = (b, x, z, core, R) => ({ b, x, z, core, R, gA: new THREE.Color(b.palette.grassA), gB: new THREE.Color(b.palette.grassB), rock: new THREE.Color(b.palette.rock), dirt: new THREE.Color(b.palette.dirt ?? '#7a6848'), fog: new THREE.Color(b.mood.fog) });
    const srcs = [];
    for (const st of stamps) { const b = BIOMES[BIOME_MAP.places?.[st.id]]; if (b) srcs.push(mk(b, st.cx, st.cz, Math.min(st.ha, st.hb) * 0.9, b.radius ?? 600)); }
    // (a zone with "edge": strong rules its own land fully — no meadow trees in its snow or sand — and gives way to its
    // neighbours over a wide band; its outline wanders, never a circle. Distinct lands, no line between them.)
    for (const zn of BIOME_MAP.zones ?? []) { const b = BIOMES[zn.biome]; if (b) srcs.push(zn.edge === 'strong' ? { ...mk(b, zn.x, zn.z, zn.r * 0.62, zn.r * 0.7), wob: zn.r * 0.2 } : mk(b, zn.x, zn.z, zn.r * 0.6, zn.r)); }
    const baseB = BIOMES[BIOME_MAP.base] ?? Object.values(BIOMES)[0], base = mk(baseB, 0, 0, 0, 1), baseW = BIOME_MAP.baseWeight ?? 0.18;
    const cache = new Map(), CELL = 24;
    function at(cx, cz) {
        const key = cx + ',' + cz; let r = cache.get(key); if (r) return r;
        const x = cx * CELL, z = cz * CELL, ws = [[base, baseW]];
        let sharp = 0;   // (inside a strong zone the map's base biome gives way: no meadow trees in the snow)
        for (const s0 of srcs) { const d = Math.max(0, Math.hypot(x - s0.x, z - s0.z) - s0.core + (s0.wob ? (fbm(x * 0.0022 + s0.x * 0.001, z * 0.0022, 2) - 0.5) * 2 * s0.wob - s0.wob * 0.9 * (0.17 * Math.sin(3 * Math.atan2(z - s0.z, x - s0.x) + s0.x * 0.001) + 0.1 * Math.sin(5 * Math.atan2(z - s0.z, x - s0.x) + 1.3 + s0.z * 0.001)) / 0.2 : 0)); if (d < s0.R * 1.6) { const e = Math.exp(-2.5 * (d / s0.R) ** 2); ws.push([s0, e * (s0.wob ? 2.5 : 1)]); if (s0.wob) sharp = Math.max(sharp, e); } }
        ws[0][1] = baseW * (1 - sharp);
        const tot = ws.reduce((a, w) => a + w[1], 0);
        r = { gA: new THREE.Color(0, 0, 0), gB: new THREE.Color(0, 0, 0), rock: new THREE.Color(0, 0, 0), dirt: new THREE.Color(0, 0, 0), fogC: new THREE.Color(0, 0, 0), density: 0, treeLine: 0, clearing: 0, kinds: {}, mood: { fogNear: 0, fogFar: 0, fogMix: 0, light: 0, nightFloor: 0, grade: 0 } };
        let top = null, tw = 0;
        for (const [s0, w0] of ws) {
            const w = w0 / tot, B = s0.b;
            for (const k of ['gA', 'gB', 'rock', 'dirt']) { r[k].r += s0[k].r * w; r[k].g += s0[k].g * w; r[k].b += s0[k].b * w; }
            r.fogC.r += s0.fog.r * w; r.fogC.g += s0.fog.g * w; r.fogC.b += s0.fog.b * w;
            r.density += (B.vegetation?.density ?? 1) * w; r.treeLine += (B.vegetation?.treeLine ?? 86) * w; r.clearing += (B.vegetation?.clearing ?? 0.5) * w;
            for (const [k, v] of Object.entries(B.vegetation?.kinds ?? {})) r.kinds[k] = (r.kinds[k] ?? 0) + v * w;
            for (const k of Object.keys(r.mood)) r.mood[k] += (B.mood?.[k] ?? baseB.mood[k] ?? 0) * w;
            if (w > tw) { tw = w; top = B; }
        }
        const ks = Object.values(r.kinds).reduce((a, v) => a + v, 0) || 1; for (const k of Object.keys(r.kinds)) r.kinds[k] /= ks;
        r.biome = top; r.strength = tw;   // the biome that rules here (the map's tint; wildlife)
        { const m = {}; for (const [s0, w0] of ws) m[s0.b.id] = [s0.b, (m[s0.b.id]?.[1] ?? 0) + w0 / tot];   // (2026-12-10) the biomes mixed here, their weights sharpened: a tree picks one of them, so where two lands meet their woods
          const l = Object.values(m).map(([B, w]) => [B, w * w]), sw = l.reduce((a, e) => a + e[1], 0) || 1;   // interleave over a wide band (no line where one forest ends), and each land's heart stays its own
          r.mix = l.map(([B, w]) => [B, w / sw]).sort((a, b) => b[1] - a[1]); }
        r.colors = tw > 0.4 ? top.vegetation?.colors : null; r.trunk = tw > 0.4 ? top.vegetation?.trunk : null;
        cache.set(key, r); return r;
    }
    return (x, z) => at(Math.round(x / CELL), Math.round(z / CELL));
}

// The map's far view names the lands by their biome: one label per biome, at the middle of its places.
function biomeLabels(stamps) {
    const acc = {};
    for (const st of stamps) { const id = BIOME_MAP.places?.[st.id]; if (!id || !BIOMES[id]) continue; const a = acc[id] ??= { x: 0, z: 0, n: 0 }; a.x += st.cx; a.z += st.cz; a.n++; }
    return Object.entries(acc).map(([id, a]) => ({ name: BIOMES[id].name, x: a.x / a.n, z: a.z / a.n }));
}
VAULT_Y = (() => { const keep = VAULT.x; VAULT.x = 1e9; let m = 0, n = 0; for (let a = 0; a < 6.28; a += 0.5) { m += eldoriaHeight(keep + Math.cos(a) * 30, VAULT.z + Math.sin(a) * 30); n++; } VAULT.x = keep; return m / n; })();
OGATE_Y = (() => { const keep = OGATE.x; OGATE.x = 1e9; let m = 0, n = 0; for (let a = 0; a < 6.28; a += 0.5) { m += eldoriaHeight(keep + Math.cos(a) * 40, OGATE.z + Math.sin(a) * 40); n++; } OGATE.x = keep; return m / n; })();   // the pad at the land's mean height round it
// The open world's ground: the land, the places set into it, the roads graded in last (also used by tools/node_world.mjs).
// (a place's blend ring never fills a river or open water: the land keeps its own height there, fading back over the banks)
const keepWater = (x, z, h) => Math.max(1 - smooth(8, 34, riverDist(x, z)), smooth(WATER + 0.6, WATER - 1.2, h), 1 - smooth(5, 16, nearTrail(x, z, 18)?.d ?? 99));   // (and the Summit's trail: it keeps its own grade through the Approach's ring)
const mainForce = (x, z) => { const r = mainRiverAt(x, z); return r ? 1 - smooth(r.hw + 14, r.hw + 40, r.d) : 0; };   // (the main river's channel and its cliffs: never pulled toward a place's edge)
// Streams laid on the finished ground (Plan B, 2026-12-10): a highland river (landforms.js) follows the land before the
// places are set in, and a place's ring can lower a slope under it by 20 m — its water then floats. These follow the
// ground as it is at the end (places, rings, roads): their surface is its running minimum along the course, their small
// bed cut after everything. Fall 2 of the cover: a spring on the glade range's western peak, down its flank in
// cascades to the river east of the Lower Town.
export const LATE_STREAMS = { lowerfall: { pts: smoothCourse([[1693, -1656], [1668, -1646], [1640, -1636], [1612, -1625], [1588, -1615], [1566, -1606], [1548, -1600], [1528, -1596]], 5), w: 2.2 } };
let LATE_PROF = null;
const lateDist = (x, z) => { if (x < 1500 || x > 1720 || z < -1680 || z > -1570) return 99; return polyDist(LATE_STREAMS.lowerfall.pts, x, z); };
export const lateProfiles = () => LATE_PROF;
function lateStreams(base) {
    const build = () => { LATE_PROF = landMemo('lateProf', () => { const P = {};
        for (const [id, S] of Object.entries(LATE_STREAMS)) {
            let sv = Infinity; const pts = S.pts.map(([x, z]) => { const g = Math.min(base(x, z), base(x + 2, z), base(x - 2, z), base(x, z + 2), base(x, z - 2)); sv = Math.min(sv, g - 0.45); return [x, z, sv]; });
            const falls = []; for (let i = 1; i < pts.length; i++) { const drop = pts[i - 1][2] - pts[i][2]; if (drop > 2.2) { const f = falls[falls.length - 1]; if (f && f.i1 >= i - 2) { f.i1 = i; f.bottom = pts[i][2]; } else falls.push({ i0: i - 1, i1: i, top: pts[i - 1][2], bottom: pts[i][2] }); } }
            P[id] = { pts, falls, w: S.w };
        }
        return P; });
    };
    const near = (x, z) => { let best = null; for (const R of Object.values(LATE_PROF)) for (let i = 0; i < R.pts.length - 1; i++) { const a = R.pts[i], b = R.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (!best || d < best.d) best = { d, s: a[2] + (b[2] - a[2]) * t, w: R.w }; } return best; };
    const box = Object.values(LATE_STREAMS).map(S => { const xs = S.pts.map(p => p[0]), zs = S.pts.map(p => p[1]); return [Math.min(...xs) - 20, Math.min(...zs) - 20, Math.max(...xs) + 20, Math.max(...zs) + 20]; });
    return (x, z) => {
        const h = base(x, z);
        if (!box.some(([a, b, c, d]) => x > a && x < c && z > b && z < d)) return h;
        if (!LATE_PROF) build();
        const r = near(x, z); if (!r || r.d > r.w + 8) return h;
        if (r.d < r.w) return Math.min(h, r.s - 0.7 + (r.d / r.w) ** 2 * 0.5);   // its bed, the water ~0.5 m deep
        return Math.min(h, r.s - 0.1 + (r.d - r.w) * 0.9);   // its banks
    };
}
export function worldHeights(stamps) { const H = worldHeights0(stamps); const f = (x, z) => thaloriaCanalCut(portFill(viaductCut(H(x, z), x, z, H, ROAD_D), x, z), x, z, ROAD_D); f.beds = H.beds; return f; }   /* (the Lower Town's canal cut last: past the places' blending and the roads) */
function worldHeights0(stamps) { const g = graded(stampHeights(eldoriaHeight, stamps, 60, keepWater, (x, z) => Math.max(mainForce(x, z), bluffForce(x, z), highRoadForce(x, z), 1 - smooth(TRAIL_HALF + 1, TRAIL_HALF + 7, nearTrail(x, z, 12)?.d ?? 99))), stamps), L = lateStreams(g); L.beds = g.beds; return L; }   // (the Summit's road keeps its own height right out of the Approach; .beds for tools/node_world.mjs)
// The roads' places (wayside.js), set on the land as it stands; pushed onto stamps (also tools/node_world.mjs wayside)
export function roadLife(stamps, heightAt) {
    const solid = stamps.filter(st => !st.overlay);
    const nearTown = (x, z, m) => solid.some(st => x >= st.X0 - m && x <= st.X1 + m && z >= st.Z0 - m && z <= st.Z1 + m);
    let fieldAt = () => null, added = [], liveNear = () => false;
    /* the heights the wayside asks for while it chooses its spots (dry, flat, near water...), kept with the baked land: seconds on a phone. Rounded to the mm in every build, so the choices are the same baked or not */
    const useB = LAND_MEMO.wayH !== undefined && (!import.meta.env.DEV || /Android/i.test(navigator.userAgent)), HB = useB ? LAND_MEMO.wayH : null, rec = {};
    let choosing = true;
    const H = (x, z) => { if (!choosing) return heightAt(x, z); const k = x + ',' + z; let v = HB ? HB[k] : undefined; if (v === undefined) v = Math.round(heightAt(x, z) * 1000) / 1000; rec[k] = v; return v; };
    try {
        const W = waysideStamps({ H, prepStamp, roads: ROAD_CURVES, riverDist, roadNear, WATER, bigBridge: (x, z) => { const r = mainRiverAt(x, z); return !!r && r.d < r.hw + 6 && H(x, z) < WATER + 0.2; }, memo: (k, f) => landMemo(k, () => { const c = choosing; choosing = false; try { return f(); } finally { choosing = c; } }),
            places: LAYOUT.places.map(p => ({ name: p.name, x: p.world[0], z: p.world[1] })).concat([{ name: 'Coldhearth', x: VILLAGE.x, z: VILLAGE.z }]),
            avoid: (x, z, m) => nearTown(x, z, m) || z < northFoot(x) + 60 || x < westFoot(z) + 60 || (nearTrail(x, z, m + 30)?.d ?? 999) < m + 30 || Math.hypot(x - LAB.x, z - LAB.z) < 600 + m || polyDist(RIFT, x, z) < 160 + m });
        added = W.stamps; stamps.push(...added); fieldAt = W.fieldAt;
        // the living road (0.71, livingRoads.js): what there is to see, meet and find along the roads and between them
        const B = makeBiomes(stamps), far = (x, z, m) => nearTown(x, z, m) || z < northFoot(x) + 60 || x < westFoot(z) + 60 || (nearTrail(x, z, m + 20)?.d ?? 999) < m + 20 || Math.hypot(x - LAB.x, z - LAB.z) < 600 + m || polyDist(RIFT, x, z) < 120 + m || highRoadForce(x, z) > 0.02;
        const live = livingStamps({ H, prepStamp, roads: ROAD_CURVES, existing: stamps, avoid: far, roadNear, riverDist, landAt: (x, z) => B(x, z).biome?.id, WATER });
        stamps.push(...live); added = added.concat(live);
        // beyond the Divide: the worn trails' own stops, then what one meets along them (no carts, no trade, no road-guard: the pass is a footpath)
        const stops = trailStops({ H, prepStamp, WATER }); stamps.push(...stops);
        const north = livingStamps({ H, prepStamp, roads: TRAILS, existing: stamps, plane: 'n', wilds: 10, off0: 4.5, first: 60, omit: ['tinker', 'patrol', 'broken_cart', 'lost_wheel', 'beehives', 'old_well', 'crow_fence', 'shepherd', 'hermit_garden'], roadNear: footNear, riverDist, WATER, landAt: (x, z) => B(x, z).biome?.id,
            avoid: (x, z, m) => z > -1985 || nearTown(x, z, Math.min(m, 16)) || x < 2300 || x > 4100 || z < -3100 || (nearTrail(x, z, m)?.d ?? 999) < Math.min(m, 20) });
        stamps.push(...north); added = added.concat(stops, north); liveNear = (x, z) => live.near(x, z) || north.near(x, z) || stops.some(s => Math.hypot(s.ox - x, s.oz - z) < 6);
    } catch (e) { console.warn('[eldoria] the roads\' places failed', e); }
    choosing = false; MEMO_OUT.wayH = rec;
    if (import.meta.env.DEV && !useB && LAND_MEMO.wayH !== undefined && JSON.stringify(LAND_MEMO.wayH) !== JSON.stringify(rec)) console.warn('[land] the baked "wayH" is older than the land — rebake: npm run bake-land');
    return { nearTown, fieldAt, added, liveNear };
}
export function createEldoriaWorld({ quality } = {}) {
    const stamps = makeStamps(quality);
    const heightAt = worldHeights(stamps);
    // the overlay places, set on the land as it now stands (engine/stream.js st.overlay): the Summit's pass and cairns
    try { stamps.push(...summitStamps({ quality, H: heightAt, prepStamp })); } catch (e) { console.warn('[eldoria] the Summit\'s places failed', e); }
    // and the life of the roads (wayside.js): bridges, milestones, signposts, shrines, an inn, bandit camps, farmsteads…
    const { nearTown, fieldAt, liveNear } = roadLife(stamps, heightAt);
    /* cobbles only near the towns, within 140 m of their edge, by the 8 m (2026-12-20, the user: "the road changes too much and
       too fast": every inn, farm, camp and hamlet made a 260 m square of cobbles, in 64 m steps — the road flipped cobble/earth all along) */
    const TOWNS = new Set(['thaloria', 'thaloria_lower', 'citadel_plateau', 'duskmeet', 'graywatch', 'port_silver', 'new_ravenspire', 'coldhearth']), townSt = stamps.filter(st => TOWNS.has(st.id));
    const cobbleAt = (() => { const C = new Map(); return (x, z) => { const k = Math.floor(x / 8) + ',' + Math.floor(z / 8); let v = C.get(k); if (v === undefined) { const cx = Math.floor(x / 8) * 8 + 4, cz = Math.floor(z / 8) * 8 + 4; v = highRoadPaved(cx, cz) || townSt.some(st => Math.hypot(Math.max(st.X0 - cx, 0, cx - st.X1), Math.max(st.Z0 - cz, 0, cz - st.Z1)) < 140); C.set(k, v); } return v; }; })();
    const biomeAt = makeBiomes(stamps);
    const BUILT_HERE = new Set(['The Obsidian Gate', 'The Great Rift']);   // (built as features, not stamped places: no marker)
    const BUILT_IN_FIELDS = { 'The Hidden Cabin': [-51.2, -26.8], 'The Weeping Stones': [8, 40] };   // (built inside the Emerald Fields' map: their labels on them)
    const FIELDS_AT = place('The Emerald Fields');
    BUILT_HERE.add('The Sunken Temple'); BUILT_HERE.add('Sanguine Vaults');
    const places = LAYOUT.places.map(p => { const f = BUILT_IN_FIELDS[p.name]; return { name: p.name, x: f ? FIELDS_AT.x + f[0] : p.world[0], z: f ? FIELDS_AT.z + f[1] : p.world[1], noMarker: BUILT_HERE.has(p.name) }; });
    places.push({ name: 'Coldhearth', x: VILLAGE.x, z: VILLAGE.z });   // (game-only places, not in the lore DB's layout)
    const toCity = Math.atan2(CITY.x - GLADE.x, CITY.z - GLADE.z);
    const gl = stamps.find(st => st.id === 'outdoor'), gs = gl?.map.spawns?.start;
    const gladeStart = gs ? { ...gs, x: gs.x + gl.ox, z: gs.z + gl.oz } : null;   // the glade's own arrival point
    let world = null;
    // the East Road's crowd spread round it (2026-12-06, the user: "make the spot bigger, spread them"): each post it no
    // longer holds moves out along its own bearing (nudged if need be) to 110–280 m from the middle, 25 m apart, onto dry land in no place, off the roads
    const haunts = [];
    if (EAST_ROAD) for (const e of EAST_ROAD_OUTER) {
        const d = Math.hypot(e.x, e.z) || 1, a0 = Math.atan2(e.z, e.x);
        find: for (const da of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) for (let r = 110 + d * 0.8; r < 280; r += 20) {
            const x = EAST_ROAD.x + Math.cos(a0 + da) * r, z = EAST_ROAD.z + Math.sin(a0 + da) * r, h = heightAt(x, z);
            if (h < WATER + 0.8 || h > 38 || roadDist(x, z) < 6 || stamps.some(st => x > st.X0 - 10 && x < st.X1 + 10 && z > st.Z0 - 10 && z < st.Z1 + 10)
                || haunts.some(o => Math.hypot(o.x - x, o.z - z) < 25)) continue;
            haunts.push({ type: e.type, x, z }); break find;
        }
    }
    // Easter eggs (2026-12-28, the user: the first crocodile "looks so dumb lol", "put them wherever you want"): the old bodies,
    // each kept to its spot — the crocodile alone on Lake Aethera's smallest island, the two lizards sunning themselves on a rock
    // at the far edge of the sand wastes, a kilometre from any road, with one way up
    for (const [type, x, z, r] of [['crocodile_old', LAKE.x + 330, LAKE.z - 120, 5], ['fire_lizard_old', -1007, 1508, 2.5], ['ember_lizard_old', -1004, 1510, 2.5]]) haunts.push({ kind: 'animal', type, x, z, pen: { x, z, r } });
    /* The earth of the roads (2026-12-26, the user: "the road changing color before arriving to the glade"): it was tan, or near
       black, by whether the grass beside it was a hair lighter or darker than earth — so it flipped back and forth across the
       green land. Now: one tan on green land; on bare ground, darker the lighter the ground is (it must still read on sand); and
       taken from the land round it by the 32 m, eased between, so it never changes in a step. */
    const roadEarth = (() => {
        const N = new Map(), S = 32, g = new THREE.Color(), c = new THREE.Color(), DARK = new THREE.Color('#86664a'), PALE = new THREE.Color('#b09670'), TAN = new THREE.Color('#9c8460');
        const node = (i, j) => { const key = i * 65536 + j; let v = N.get(key); if (v) return v; v = [0, 0, 0];
            for (const [ox, oz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) {
                const x = i * S + ox, z = j * S + oz, h = heightAt(x, z);
                if (!world.groundColor(x, z, h, g, true)) { const b = biomeAt(x, z); g.copy(b.gA).lerp(b.gB, 0.5); }
                const L = 0.3 * g.r + 0.59 * g.g + 0.11 * g.b, green = smooth01((g.g - Math.max(g.r, g.b)) / 0.05);
                c.copy(PALE).lerp(DARK, smooth01((L - 0.14) / 0.14)).lerp(TAN, green);
                v[0] += c.r / 4; v[1] += c.g / 4; v[2] += c.b / 4;
            }
            N.set(key, v); return v; };
        const smooth01 = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
        return (x, z, out) => {
            const i = Math.floor(x / S), j = Math.floor(z / S), u = x / S - i, w = z / S - j, a = node(i, j), b = node(i + 1, j), e = node(i, j + 1), f = node(i + 1, j + 1);
            const m = k => (a[k] * (1 - u) + b[k] * u) * (1 - w) + (e[k] * (1 - u) + f[k] * u) * w;
            return out.setRGB(m(0), m(1), m(2)).offsetHSL(0, 0, (fbm(x * 0.5, z * 0.5, 2) - 0.5) * 0.06);
        };
    })();
    // The refined look (engine/look.js), 0…1: all of Eldoria (2026-12-26, the user: Thaloria, "then the rest of the worlds");
    // how much of the glade's day each land takes is its biome's own (mood.grade)
    const lookGlade = stamps.find(s => s.id === 'outdoor'), lookAt = () => 1;
    lookAt.open = (x, z) => (lookGlade ? smooth(0, 120, edgeDist(lookGlade, x, z)) : 1);   /* (0 in the glade's bowl, 1 in open country: thinner haze, long views) */
    world = createStreamWorld({ bake: 'land/eldoria/', landDress: { copses, dressTile, wildMaterial }, lookAt, grassClear: (x, z) => roadDist(x, z) < 2.7 || footDist(x, z) < 1 || lateDist(x, z) < 4, steep: 1.1, steepOff: (x, z) => (nearTrail(x, z, 8)?.d ?? 99) < TRAIL_HALF + 0.6,   // (~48°: the horns of the Divide can't be climbed — you slide; the Summit's road always walks; 2026-12-06)
        walls: divideWalls(), levelAt: levelAtEldoria,
        /* (2026-12-13, the user: "roads defined") the roads as strips on the near ground (engine/roadStrips.js): cobbles
           near the towns, packed earth beyond — the earth darker or lighter than the land it crosses, so it always reads */
        roads: { curves: ROAD_CURVES, styleAt: (x, z) => (cobbleAt(x, z) ? 'cobble' : 'dirt'),
            colourAt: (x, z, ground, out, style) => {
                if (style === 'cobble') return out.set('#8a8680');
                return roadEarth(x, z, out);
            } },
        trails: { curves: TRAILS, colourAt: (x, z, ground, out) => roadEarth(x, z, out) },
        id: 'eldoria', name: 'Eldoria — the open world', seed: 501, size: 11200, heightAt, quality, stamps,
        spawn: gladeStart ?? { x: GLADE.x + 30, z: GLADE.z + 20, facing: toCity },
        mood: { fog: '#c8d2d8', fogNear: 180, fogFar: 760, fogMix: 0.5, farLand: true },
        places, biomeAt,
        // fishing along the river: a spot of shallows every ~220 m of its course, on the water's edge
        extraGather: (() => { const out = [];
            for (let k = 0; k < 110; k++) { const th = MARSH.th + (k / 110 - 0.5) * MARSH.w * 1.7, r = lakeShoreR(th) - 80 + (k * 37 % 170); const x = LAKE.x + Math.cos(th) * r, z = LAKE.z + Math.sin(th) * r; const hh = eldoriaHeight(x, z); if (hh > WATER - 0.8 && hh < WATER + 1) out.push({ type: k % 7 === 0 ? 'shallows' : 'reeds', x, z }); }
            /* (above: the marsh's reeds, and fish in its pools) */ let acc = 0; for (let i = 1; i < RIVER.length; i++) { if (i - 1 === RIVER_BREAK) continue; const [ax, az] = RIVER[i - 1], [bx, bz] = RIVER[i]; acc += Math.hypot(bx - ax, bz - az); if (acc < 220) continue; acc = 0; const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L; for (const side of [1, -1]) { const x = bx + nx * side * 10, z = bz + nz * side * 10; if (heightAt(x, z) > WATER - 0.9 && heightAt(x, z) < WATER + 1.5) { out.push({ type: 'shallows', x, z }); break; } } }
            /* fish rising mid-stream every ~400 m where the river runs deep enough (0.63, Trades) */ let accF = 200; for (let i = 1; i < RIVER.length; i++) { if (i - 1 === RIVER_BREAK) continue; const [ax, az] = RIVER[i - 1], [bx, bz] = RIVER[i]; accF += Math.hypot(bx - ax, bz - az); if (accF < 400) continue; const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (heightAt(mx, mz) >= WATER - 0.6) continue; const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L; /* ~2 m off the nearer bank: a line reaches 3.4 m */ let best = null; for (const sd of [1, -1]) for (let d = 1; d < 30; d += 0.5) { if (heightAt(mx + nx * sd * d, mz + nz * sd * d) > WATER - 0.2) { const e = d - 2; if (e > 0 && heightAt(mx + nx * sd * e, mz + nz * sd * e) < WATER - 0.5 && (!best || d < best.d)) best = { d, x: mx + nx * sd * e, z: mz + nz * sd * e }; break; } } if (best) { out.push({ type: 'fishing', yields: 'river_fish', x: best.x, z: best.z }); accF = 0; } }
            /* sea fish off the Sunward Isles' pier (the same shore search as its builder below) */ if (ISLE_HAMLET) { const I = ISLE_HAMLET, toMain = Math.atan2(ARCHI.c.z - I.z, ARCHI.c.x - I.x) + Math.PI * 0.85; let shore = null; for (let r = I.r * 0.3; r < I.r * 1.6 && !shore; r += 2) { const x = I.x + Math.cos(toMain) * r, z = I.z + Math.sin(toMain) * r; if (heightAt(x, z) < WATER + 0.3) shore = { x, z }; } if (shore) { const dx = Math.sign(Math.cos(toMain)) || -1; for (const [ax, az] of [[27.6, 3.0], [24, -3.4]]) /* (beside the pier's deck, 3 m wide, clear of the moored boats) */ out.push({ type: 'fishing', yields: 'sea_fish', x: shore.x + dx * ax, z: shore.z + az }); } }
            return out; })(),
        // the open land's wildlife (engine/stream.js wildStep): animals and creatures the game knows, into the world's scene
        haunts,
        spawnWild: (kind, type, posts, rng) => {
            const sc = world?.scene; if (!sc) return [];
            try {
                if (kind === 'animal' && type === 'deer') return posts.map((home, i) => { const d = createDeer({ home, stag: i === 0 && rng() < 0.4, rng, map: world }); sc.add(d.root); return d; });   // (deer: their own model)
                if (kind === 'animal' && ANIMAL_NAMES[type]) return createAnimals({ scene: sc, map: world, rng, type, posts });
                if (kind === 'beast' && BEAST_NAMES[type]) return createBeasts({ scene: sc, map: world, rng, type, posts });
            } catch (e) { console.warn('[wild] could not spawn', type, e); }
            return [];
        },
        chart: { pxPerM: 0.04, tileM: 4, detail: true, baked: 'eldoria', biomeLabels: biomeLabels(stamps), groundAt: (x, z) => (roadDist(x, z) < 6 || footDist(x, z) < 2.6 ? 'road' : null) },
        clearAt: (x, z) => roadDist(x, z) < 5 || footDist(x, z) < 2.6 || liveNear(x, z) || highRoadClear(x, z) || lateDist(x, z) < 6 || gorgeSteep(x, z, eldoriaHeight) || Math.hypot(x - RELIQUARY.x, z - RELIQUARY.z) < 13 || (() => { const L = lakeInfo(x, z); return (L.beach > 0.3 && L.inside > -45) || (L.marsh > 0.4 && L.inside > -120 && fbm(x * 0.05, z * 0.05, 2) > 0.45); })() || Math.hypot(x - GLADE.x, z - GLADE.z) < 70 || riverDist(x, z) < 9 || (() => { const r = nearestRiver(riverProfiles(landHeight), x, z, 24); return !!r && r.d < r.w + 4; })() || polyDist(RIFT, x, z) < 34 || Math.hypot(x - OGATE.x, z - OGATE.z) < 26,   // (nothing grows in the Rift, nor on the Gate's pad)
        groundColor: function gc(x, z, h, col, noRoad) {
            /* (2026-12-10: slopes read from the land as drawn — a place's ground and the ring easing into it — not the raw land under it:
               round the East Road the raw hills against its levelled floor read as cliffs, and painted it the massif's violet rock) */
            const HS = (x2, z2) => world?.heightAt ? world.heightAt(x2, z2) : eldoriaHeight(x2, z2);
            const natural = (x, z, h, col) => naturalGround(biomeAt(x, z), x, z, h, Math.hypot(HS(x + 2, z) - h, HS(x, z + 2) - h) / 2, col);   // the land as it would be (grass, rock, snow in ragged bands: stream.js)
            if (h < WATER + 1.6 && h > WATER - 0.6) { const L = lakeInfo(x, z); if (L.marsh > 0.1 && L.inside > -220 && L.inside < 140) { const n = fbm(x * 0.09, z * 0.09, 2); col.set(n > 0.56 ? '#3e5a2a' : n > 0.44 ? '#4a5a30' : '#4a4630'); return true; } }   // the marsh: mud, rushes, sedge
            if (h < WATER + 0.8) return false;
            const rD = noRoad ? 99 : roadDist(x, z);
            if (rD < 4.4) {   // the roads: cobbled near the towns, dirt beyond
                if (rD < 3.2 && cobbleAt(x, z)) { const n = (Math.floor(x * 1.4) + Math.floor(z * 1.4)) & 1; col.set(n ? '#8a8680' : '#7a766e'); return true; }
                // (2026-12-10, the user: the East Road's ways "clearly defined, like this everywhere"): a ragged verge, and the
                // ground beside it worn — the land as it is there, a third of the way to the road's earth
                const rr = rD + (fbm(x * 0.15, z * 0.15, 2) - 0.5) * 1.6;   /* (slower than the East Road's: the open land's ground has a point every 2.7 m) */
                if (rr >= 2.8) { if (rr >= 4 || cobbleAt(x, z)) { if (!gc(x, z, h, col, true)) natural(x, z, h, col); return true; }
                    if (!gc(x, z, h, col, true)) natural(x, z, h, col);
                    col.lerp(roadEarth(x, z, landTmp), 0.35); return true; }
                roadEarth(x, z, col);   // dirt: the same earth as the strips laid on it near you
                return true;
            }
            if (!noRoad && footDist(x, z) < 1.9) { if (!gc(x, z, h, col, true)) natural(x, z, h, col); col.lerp(roadEarth(x, z, landTmp), 0.4); return true; }   // a worn trail
            if (highRoadColor(x, z, () => Math.hypot(HS(x + 2, z) - h, HS(x, z + 2) - h) / 2, col)) return true;   // the high road's crags
            if (thaloriaColor(x, z, h, () => Math.hypot(HS(x + 2, z) - h, HS(x, z + 2) - h) / 2, col)) return true;   // the canyon's sandstone, the headland's flanks
            { const f = fieldAt(x, z); if (f) { const c = FIELD_COLOURS[f.f.kind]; col.set(c[f.row & 1]); return true; } }   // the farms' fields, in rows
            { const L = lakeInfo(x, z); if (L.inside > -260) {   // round the great lake: its beach, its marsh
                if (L.beach > 0.3 && L.inside > -40 && h < WATER + 2.5) { col.set('#d8c89a'); return true; }
                if (L.marsh > 0.1 && L.inside > -220 && h < WATER + 1.6) { const n = fbm(x * 0.09, z * 0.09, 2); col.set(n > 0.56 ? '#3e5a2a' : n > 0.44 ? '#4a5a30' : '#4a4630'); return true; }   // mud, rushes and sedge
                if (L.marsh < 0.1 && h < WATER + 1.0 && h >= WATER - 0.2) { col.set('#b8a878'); return true; }   // a sandy margin elsewhere, and round the islands
            } }
            { const dR = polyDist(RIFT, x, z); if (dR < 140) {   // the Rift's scorched land: ash and black glass, violet cracks near its lips
                const n = fbm(x * 0.06, z * 0.06, 2), k = smooth(140, 30, dR);
                if (n * k > 0.32 || dR < 34) { col.set(dR < 34 && fbm(x * 0.2, z * 0.2, 2) > 0.62 ? '#4a2a6a' : n > 0.55 ? '#2a2628' : '#3e3836'); return true; }
            } }
            if (h < WATER + 3.2 && Math.hypot(x - ARCHI.c.x, z - ARCHI.c.z) < 1250) { const n = fbm(x * 0.08, z * 0.08, 2); col.set(n > 0.6 ? '#ecdcb0' : '#f2e6c4'); return true; }   // the isles' pale beaches
            { const c = landColor(x, z, h, () => (Math.abs(HS(x + 2, z) - h) + Math.abs(HS(x, z + 2) - h)) / 2);   // the lands' own grounds (landforms.js), blended into the country round them
              if (c) { const b = biomeAt(x, z); col.copy(b.gA).lerp(b.gB, fbm(x * 0.02, z * 0.02, 2)); if (c[1] < 1) { landTmp.set(c[0]); col.lerp(landTmp, c[1]); } else col.set(c[0]); return true; } }
            { const eC = Math.min(x - westFoot(z), z - northFoot(x)) - 60 + (fbm(x * 0.006 + 2, z * 0.006 - 8, 2) - 0.5) * 140;   // the western and northern chains: high meadows, bare rock, snow on their summits —
              const kc = h > 18 ? smooth(170, -50, eC) * smooth(18, 36, h) : 0;   // (2026-12-10) faded into the land round them over a wide ragged band (it was a line along their foot), each band blending into the next
              if (kc > 0) {
                  natural(x, z, h, col);
                  const hh = h + fbm(x * 0.03, z * 0.03, 2) * 12 + (fbm(x * 0.08 + 4, z * 0.08, 2) - 0.5) * 10;
                  chainTmp.copy(CH.meadow).lerp(CH.meadowHi, smooth(44, 60, hh)).lerp(CH.rock, smooth(66, 82, hh)).lerp(CH.rockHi, smooth(86, 98, hh)).lerp(CH.snow, smooth(104, 120, hh));
                  col.lerp(chainTmp, kc); return true;
              } }
            if (summitColor(x, z, h, () => Math.hypot(HS(x + 2, z) - h, HS(x, z + 2) - h) / 2, col, c => natural(x, z, h, c))) return true;   // the Summit's massif and the Divide's horns (summit.js)
            const dG = Math.hypot(x - GLADE.x, z - GLADE.z);   // the glade's range: snow down to its crater's rim, bare rock below the snow
            if (dG < 1100 && h > 16) {   // the glade's range (2026-12-10: snow on its crater's rim, as the glade's own map, and on its peaks' heads — it was a
                const lx = x - GLADE.x, lz = z - GLADE.z, wv = fbm(x * 0.01 - 3, z * 0.01 + 5, 2) - 0.5; let pk = 0;   // 1300 m disc, snow from 40 m over the East Road's forest plateau)
                for (const [px, pz, , pr] of GLADE_PEAKS) pk = Math.max(pk, Math.exp(-((lx - px) ** 2 + (lz - pz) ** 2) / (1.4 * pr) ** 2));
                const kr = smooth(420, 260, dG + wv * 120), kp = smooth(0.3, 0.7, pk + wv * 0.2);
                if (kr > 0 || kp > 0) { const nz = fbm(x * 0.03, z * 0.03, 2) * 8 + (fbm(x * 0.08 + 9, z * 0.08, 2) - 0.5) * 6, hp = h + nz * 1.5 + wv * 16;
                    natural(x, z, h, col);
                    const kk = Math.max(kr, kp), rock = kk * smooth(62, 78, hp), rockHi = kk * smooth(76, 90, hp), snow = kk * smooth(92, 107, hp);   /* (2026-12-27: the crater's rim too — it was white from 40 m, nothing else round it) */
                    col.lerp(CH.gRock, rock).lerp(CH.gRockHi, rockHi).lerp(CH.gSnow, snow); return true; } }
            const dL = Math.hypot(x - LAB.x, z - LAB.z);   // the fire mountain: a snow-capped volcano
            if (dL < 520 && h > 14) {
                const nz = fbm(x * 0.04, z * 0.04, 2), steep = Math.abs(HS(x + 3, z) - h) + Math.abs(HS(x, z + 3) - h) > 4.5;
                if (dL < 120) { col.set(nz > 0.62 ? '#8a2a12' : nz > 0.5 ? '#4a2a22' : '#3a2a26'); return true; }   // the caldera's inner faces, embers glowing in the cracks
                if (h > 96 + nz * 18 && !steep) { col.set('#e2e6ea'); return true; }   // snow on the heights (as on the Fire Gate's rim)
                col.set(steep ? '#2e2a2a' : nz > 0.55 ? '#5a5450' : '#4a4442'); return true;   // basalt on the steep, ash on the slopes
            }
            return false;
        },
    });
    world.fallDamage = true;   // (2026-12-06: a long fall hurts — off a roof, off the Summit's road; a cairn brings you back)
    // ---------- Port Silver's harbour: piers into the bay, sailing boats moored along them, a lighthouse on the headland ----------
    { const g = new THREE.Group(), wood = flat(0x6a4e32), dark = flat(0x3e2c1c), stone = flat(0x8a8478), white = flat(0xe6e0d0), lamp = new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffd080, emissiveIntensity: 1.5 });
      const box = (m, x, y, z, w, h, d, ry = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      const moored = [];
      for (const [dz, len] of PIERS) {
          const x0 = PORT.x + 78, z = PORT.z + dz;
          box(wood, x0 + len / 2, WATER + 0.9, z, len, 0.25, 3.2);
          for (let k = 0; k <= len; k += 6) for (const s2 of [-1.4, 1.4]) box(dark, x0 + k, WATER - 1, z + s2, 0.3, 4, 0.3);
          for (let k = 0; k < 2; k++) { const b = buildSailboat({ sail: [0xeee6d2, 0xd8c8a8, 0xc8d8e0][(k + Math.round(dz)) % 3 & 3] ?? 0xeee6d2, trim: [0x2a4a6a, 0x6a2a2a, 0x2a5a3a][k] }); b.root.position.set(x0 + 16 + k * 22, WATER + 0.05, z + (k % 2 ? 5.5 : -5.5)); b.root.rotation.y = Math.PI / 2; g.add(b.root); moored.push(b); }
      }
      const rb = buildBoat(); rb.root.position.set(PORT.x + 96, WATER + 0.1, PORT.z + 24); rb.root.rotation.y = 1.2; g.add(rb.root); moored.push(rb);
      let lh = null; for (let r = 0; r < 160 && !lh; r += 8) for (const sgn of [-1, 1]) { const x = PORT.x + 430 - r * 0.6, z = PORT.z + sgn * (170 + r * 0.3); if (eldoriaHeight(x, z) > WATER + 2) { lh = { x, z }; break; } }
      if (lh) { const y = heightAt(lh.x, lh.z); const t = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3, 16, 10), white); t.position.set(lh.x, y + 8, lh.z); t.castShadow = true; g.add(t); box(stone, lh.x, y + 16.5, lh.z, 5, 1, 5); const lt = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.2, 8), lamp); lt.position.set(lh.x, y + 18, lh.z); g.add(lt); const cap = new THREE.Mesh(new THREE.ConeGeometry(2, 2.4, 8), flat(0x8a2a22)); cap.position.set(lh.x, y + 20.3, lh.z); g.add(cap); world.addWall({ x: lh.x, z: lh.z, r: 3, kind: 'wall', y0: y - 1, y1: y + 22 }); }
      world.scene.add(g);
      // the piers are ground: walking (and boarding) on them; the terrain beneath keeps its own shape
      const baseH = world.heightAt, baseG = world.groundAt, baseSwim = world.swimming, baseWade = world.wading;
      world.heightAt = (x, z) => pierAt(x, z) ?? baseH(x, z);
      world.groundAt = (x, z, y) => pierAt(x, z) ?? baseG(x, z, y);
      world.swimming = (x, z) => pierAt(x, z) == null && baseSwim(x, z);
      world.wading = (x, z) => pierAt(x, z) == null && baseWade(x, z);
      const upd = world.update; world.update = (t2, dt, ctx) => { upd(t2, dt, ctx); if (Math.hypot(ctx.player.pos.x - PORT.x, ctx.player.pos.z - PORT.z) < 500) for (const b of moored) b.update(dt, 0); g.visible = Math.hypot(ctx.player.pos.x - PORT.x, ctx.player.pos.z - PORT.z) < 900; };
    }
    // Eldrin's Tower by name (a place's spawn, god mode's travel): at the foot of its stairs, facing it — not on the mountain behind
    { const gl = world.stamps?.find(s2 => s2.id === 'outdoor'); if (gl) { const dx = STAIR_BASE.x - ELDRIN.T.x, dz = STAIR_BASE.z - ELDRIN.T.z, L = Math.hypot(dx, dz) || 1;
        world.spawns["place:Eldrin's Tower"] = { x: gl.ox + STAIR_BASE.x + dx / L * 3, z: gl.oz + STAIR_BASE.z + dz / L * 3, facing: Math.atan2(-dx, -dz) }; } }
    // ---------- the Great Rift's glow (light welling up from the depths) and the Obsidian Gate ----------
    { const g = new THREE.Group(), glowMat = new THREE.MeshBasicMaterial({ color: 0x7a2ad8, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const pts = []; for (let i = 0; i < RIFT.length - 1; i++) { const [ax, az] = RIFT[i], [bx, bz] = RIFT[i + 1], L = Math.hypot(bx - ax, bz - az); for (let d = 0; d < L; d += 7) pts.push([ax + (bx - ax) * d / L, az + (bz - az) * d / L, Math.atan2(bz - az, bx - ax)]); }
      for (const [x, z, a] of pts) { const t = riftT(x, z), w = Math.max(3, (9 + 9 * Math.sin(t * 7.3 + 1.1) * Math.sin(t * 2.1) + 5 * Math.sin(Math.PI * t)) * 0.7);
          const q = new THREE.Mesh(new THREE.CircleGeometry(1, 7), glowMat); q.scale.set(4 + Math.random() * 5, w * (0.35 + Math.random() * 0.45), 1); q.rotation.set(-Math.PI / 2, 0, -a + (Math.random() - 0.5) * 0.6); /* pools of light in the depths, not a road */ q.position.set(x, heightAt(x, z) + 0.4, z); g.add(q); }
      const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, z]) => [x, heightAt(x, z) + Math.random() * 18, z]), 3)), new THREE.PointsMaterial({ color: 0xc89aff, size: 0.18, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
      g.add(motes);
      for (const k of [1, 2, 3]) { const [lx, lz] = RIFT[k]; const light = new THREE.PointLight(0xa050ff, 60, 140, 1.3); light.position.set(lx, heightAt(lx, lz) + 5, lz); g.add(light); }   // the chasm lit from within
      // a Legion warning post on the lip, on the side of New Ravenspire (a quest reads it: The Edge of the Wound)
      { const NR = place('New Ravenspire'), d = Math.hypot(NR.x - RIFT_C.x, NR.z - RIFT_C.z) || 1, px = RIFT_C.x + (NR.x - RIFT_C.x) / d * 34, pz = RIFT_C.z + (NR.z - RIFT_C.z) / d * 34, py = heightAt(px, pz);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.6, 0.3), flat(0x2a2430)); post.position.set(px, py + 1.3, pz); post.castShadow = true; g.add(post);
        const board = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.08), flat(0x4a2a5a)); board.position.set(px, py + 2.2, pz); board.rotation.y = Math.atan2(NR.x - px, NR.z - pz); g.add(board);
        world.stations.push({ mode: 'sign', id: 'great_rift_edge', title: 'A Legion post', pos: new THREE.Vector3(px, py, pz), text: 'Violet paint over black wood, in the Legion\'s square hand: "THE RIFT. NO CLOSER. WHAT CROSSES IS NOT YOURS TO FIGHT ALONE." Below, scratched with a knife-point, a tally of marks — dozens — and one word: "Still." The air at the lip tastes of iron, and the light from below does not flicker the way fire does.' }); }
      // the Obsidian Gate: a stone pad, two tapering obsidian pillars, a lintel, a shimmering portal between them, braziers
      const obs = new THREE.MeshStandardMaterial({ color: 0x0e0c14, roughness: 0.15, metalness: 0.4, flatShading: true }), stone = flat(0x3a3640), y0 = heightAt(OGATE.x, OGATE.z);
      const gate = new THREE.Group(); gate.position.set(OGATE.x, y0, OGATE.z); gate.rotation.y = Math.atan2(OGATE.x - place('New Ravenspire').x, OGATE.z - place('New Ravenspire').z) + Math.PI;   // facing the road from New Ravenspire
      const mk = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; gate.add(o); return o; };
      mk(new THREE.CylinderGeometry(14, 15, 1.2, 8), stone, 0, -0.55, 0);   // the pad, flush with the ground (you walk on it)
      for (const s of [-1, 1]) { mk(new THREE.CylinderGeometry(1.1, 1.7, 16, 6), obs, s * 5.5, 9, 0); mk(new THREE.ConeGeometry(1.2, 3, 6), obs, s * 5.5, 18.5, 0); }
      mk(new THREE.BoxGeometry(14, 1.6, 2.2), obs, 0, 16.2, 0);
      const portalTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x2 = c.getContext('2d'); for (let i = 0; i < 260; i++) { x2.strokeStyle = `rgba(${150 + (i % 5) * 20},${110 + (i % 7) * 15},255,${0.15 + (i % 4) * 0.1})`; x2.beginPath(); x2.arc(64, 64, (i * 7) % 64, i, i + 1.5); x2.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
      const portalMat = new THREE.MeshBasicMaterial({ color: 0xd0b8ff, map: portalTex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
      const portal = mk(new THREE.PlaneGeometry(9.4, 14.6), portalMat, 0, 8.3, 0);
      for (const s of [-1, 1]) { mk(new THREE.CylinderGeometry(0.6, 0.8, 1.6, 6), stone, s * 9, 1.6, 4); const fl = mk(new THREE.ConeGeometry(0.5, 1.4, 6), new THREE.MeshBasicMaterial({ color: 0xb06aff }), s * 9, 3, 4); fl.userData.flame = true; }
      g.add(gate);
      for (const s of [-1, 1]) world.addWall({ x: OGATE.x + Math.cos(gate.rotation.y) * s * 5.5, z: OGATE.z - Math.sin(gate.rotation.y) * s * 5.5, r: 1.8, kind: 'wall', y0: y0 - 1, y1: y0 + 20 });
      const gpos = new THREE.Vector3(OGATE.x + Math.sin(gate.rotation.y) * 3, y0, OGATE.z + Math.cos(gate.rotation.y) * 3);   // (at the ground: a station must be within 1.6 m of you in height)
      world.stations.push({ mode: 'portal', title: 'The Obsidian Gate', to: 'nythoria', spawn: 'gate', pos: gpos });
      world.spawns.obsidian_gate = { x: OGATE.x + Math.sin(gate.rotation.y) * 18, z: OGATE.z + Math.cos(gate.rotation.y) * 18, facing: gate.rotation.y + Math.PI };   // (arriving back from Nythoria: in front of the Gate)
      world.scene.add(g);
      const updR = world.update; let tt = 0;
      world.update = (t2, dt, ctx) => { updR(t2, dt, ctx); tt += dt; const P = ctx.player.pos, near = Math.hypot(P.x - RIFT_C.x, P.z - RIFT_C.z) < 1500 || Math.hypot(P.x - OGATE.x, P.z - OGATE.z) < 1200; g.visible = near; if (!near) return;
          portalTex.rotation = tt * 0.4; portalTex.center.set(0.5, 0.5); portalMat.opacity = 0.75 + Math.sin(tt * 2) * 0.1; glowMat.opacity = 0.42 + Math.sin(tt * 1.3) * 0.1;
          const p = motes.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * 1.6; const base = heightAt(p.getX(i), p.getZ(i)); if (y > base + 22) y = base; p.setY(i, y); } p.needsUpdate = true; };
    }
    // ---------- the Sunken Temple (DB: ancient ruins half-submerged in Lake Aethera's shallows, older than the Crimson Covenant,
    // carved in a forgotten script; lights beneath the water at dusk) ----------
    { const M0 = place('The Sunken Temple'); let T = null;
      for (let r = 0; r < 160 && !T; r += 3) for (let a2 = 0; a2 < 6.28 && !T; a2 += 0.2) { const x = M0.x + Math.cos(a2) * r, z = M0.z + Math.sin(a2) * r, h = heightAt(x, z); if (h < WATER - 0.3 && h > WATER - 1.2) T = { x, z }; }
      if (T) {
        const g = new THREE.Group(), st = flat(0xa8a090), mos = flat(0x6a7a5a), glowW = new THREE.MeshBasicMaterial({ color: 0x5ad8c8, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
        const a0 = Math.atan2(M0.z - T.z, M0.x - T.x); g.position.set(T.x, WATER - 1.2, T.z); g.rotation.y = -a0;
        const mk = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
        mk(new THREE.BoxGeometry(18, 1.2, 12), st, 0, 0, 0);   // the drowned floor
        for (let i = 0; i < 4; i++) mk(new THREE.BoxGeometry(12 - i * 2.5, 0.5, 2), st, 9 + i * 1.2, 0.5 + i * 0.5, 0);   // steps rising out of the water towards the island
        for (const [x, z, h] of [[-7, -5, 6], [-2.3, -5, 4.2], [2.3, -5, 6.5], [7, -5, 3], [-7, 5, 5.5], [-2.3, 5, 6.5], [2.3, 5, 2.4], [7, 5, 6]]) { mk(new THREE.CylinderGeometry(0.55, 0.65, h, 8), (x + z) % 3 ? st : mos, x, h / 2, z); }
        const ped = mk(new THREE.ConeGeometry(7, 2.2, 3), st, 0, 7.6, -5); ped.scale.set(1, 1, 0.15); ped.rotation.z = 0.12;   // a broken pediment
        mk(new THREE.BoxGeometry(14, 0.7, 1.4), st, 0, 6.6, -5);
        for (let i = 0; i < 5; i++) { const q = mk(new THREE.CircleGeometry(1.4 + i * 0.3, 8), glowW, -6 + i * 3, 0.65, (i % 2 ? 2 : -2)); q.rotation.x = -Math.PI / 2; }   // lights beneath the water
        world.scene.add(g);
        for (const [x, z] of [[-7, -5], [-2.3, -5], [2.3, -5], [7, -5], [-7, 5], [-2.3, 5], [2.3, 5], [7, 5]]) { const c = Math.cos(-a0), sn = Math.sin(-a0); world.addWall({ x: T.x + x * c + z * sn, z: T.z - x * sn + z * c, r: 0.7, kind: 'wall', y0: WATER - 2, y1: WATER + 7 }); }
        world.stations.push({ mode: 'sign', id: 'sunken_temple', title: 'Carvings', pos: new THREE.Vector3(T.x, heightAt(T.x, T.z), T.z), text: 'Carvings run round the drowned columns in a script nobody living can read: rows of small figures facing a great circle, and waves. Water laps at the lowest line. At dusk, the fishermen say, the circle glows from below.' });
        const upd5 = world.update; let tt = 0; world.update = (t2, dt, ctx) => { upd5(t2, dt, ctx); tt += dt; glowW.opacity = 0.2 + 0.18 * (0.5 + 0.5 * Math.sin(tt * 0.6)); };
      }
    }
    // ---------- the Sanguine Vaults' entrance (DB: a deep subterranean region built by Acheron for the Crimson Covenant) ----------
    { const V = VAULT;
      const y0 = heightAt(V.x, V.z), g = new THREE.Group(); g.position.set(V.x, y0, V.z);
      const st = flat(0x4a3438), dk = flat(0x2a1a1e), crim = flat(0x7a1a22), door = new THREE.MeshStandardMaterial({ color: 0x5a0a14, emissive: 0x3a0008, emissiveIntensity: 0.6, flatShading: true });
      const mk = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      // a squat gatehouse over the stair (the stair itself goes down inside it, out of sight): walls, the blood-red door
      for (const s2 of [-1, 1]) mk(new THREE.BoxGeometry(1.4, 4, 10), st, s2 * 4, 2, -2.5);
      mk(new THREE.BoxGeometry(9.4, 7, 1.6), st, 0, 3.5, -7.2); mk(new THREE.BoxGeometry(4.2, 4.6, 0.3), door, 0, 2.3, -6.35);   // the sealed vault door, blood-red
      mk(new THREE.BoxGeometry(5.4, 0.6, 1.8), crim, 0, 5.1, -7.1); mk(new THREE.BoxGeometry(9.4, 0.8, 11), dk, 0, 7.2, -2.5);   // its lintel, the roof
      for (let i = 0; i < 3; i++) mk(new THREE.BoxGeometry(6, 0.3, 1.2), dk, 0, 0.15 + i * 0.01, 2 - i * 1.2);   // worn flags before it
      for (const s2 of [-1, 1]) { const tw = mk(new THREE.CylinderGeometry(1.6, 1.9, 5 + (s2 > 0 ? 2.5 : 0), 7), st, s2 * 9, 2.5, -3); tw.rotation.z = s2 * 0.05;
          const ban = mk(new THREE.PlaneGeometry(1.2, 3.2), crim, s2 * 4.3, 1.6, 5.2); ban.material.side = THREE.DoubleSide; }
      world.scene.add(g);
      for (const s2 of [-1, 1]) for (let k = -3; k <= 2; k++) world.addWall({ x: V.x + s2 * 4, z: V.z - 2.5 + k * 1.6, r: 0.8, kind: 'wall', y0: y0 - 1, y1: y0 + 5 });
      for (let k = -2; k <= 2; k++) world.addWall({ x: V.x + k * 2, z: V.z - 7.2, r: 0.9, kind: 'wall', y0: y0 - 1, y1: y0 + 8 });
      world.stations.push({ mode: 'sign', id: 'sanguine_vaults', title: 'The vault door', pos: new THREE.Vector3(V.x, y0, V.z - 4.5), text: 'A squat gatehouse of dark stone over a stair into the earth; at its back, a door of blood-red stone, sealed with no handle and no keyhole. Something below breathes cold air through the seams. Scratched over the lintel in an old hand: "THE COVENANT KEEPS WHAT IT TAKES."' ,
          onUse: ({ stats }) => {   // read the seal with Aether Sight: the door opens (dungeons: sanguine_vaults_1)
              const f = (stats.flags ??= {});
              if (f.vaults_seal_read || !(f.aether_sight || (stats.skills?.aetheric_sight?.level ?? 0) > 0)) return;
              f.vaults_seal_read = true; vaultDoor.to = vaultDoor._to = 'sanguine_vaults_1'; vaultDoor.label = vaultDoor._label;
              vaultSign.text = 'The seal is read. With the sight its second hand shows under the first — not a lock but a tithe-mark, a frequency set a little below the world\'s own, close to the other side. You answer it, and the blood-red stone draws back into the wall. The stair goes down.';
          } });
      const vaultSign = world.stations[world.stations.length - 1];
      vaultSign.text += ' (With the sight, the seal might be read.)';
      const vaultDoor = { x: V.x, z: V.z - 6, r: 1.1, label: 'The blood-red door — sealed', lockedLabel: 'The blood-red door — sealed', requires: 'vaults_seal_read', _to: 'sanguine_vaults_1', _label: 'Down into the Sanguine Vaults', to: null, spawn: 'start' };
      world.triggers.push(vaultDoor);
      world.spawns.sanguine_vaults = { x: V.x, z: V.z + 4, facing: Math.PI };   // (back up from the Vaults: before the gatehouse)
    }
    world.scene.add(buildCityBirds(CITY.x, CITY.z, 36));
    world.scene.add(buildWildBirds((x, z) => world.heightAt(x, z), (x, z) => Math.hypot(x - CITY.x, z - CITY.z) < 500));   /* (the city has its own) */
    world.scene.add(buildThaloriaPort((x, z) => world.heightAt(x, z), c => world.addWall?.(c)));
    world.scene.add(buildViaduct((x, z) => world.heightAt(x, z), c => world.addWall?.(c)));
    world.scene.add(buildThaloriaCanal((x, z) => world.heightAt(x, z), c => world.addWall?.(c), CITY.x, CITY.z, ROAD_D));   /* (0.69) Thaloria's canal: the city's stream past its wall, to the Silverrun */
    // ---------- the highland rivers' water and their waterfalls (landforms.js; 2026-12-06, the user: "rivers with waterfalls") ----------
    // Each river above the sea carries its own water: a ribbon along its course at its surface, flowing downstream; where
    // the surface falls off a cliff the ribbon falls with it — a waterfall (white water on the steep, mist at its foot).
    { const P = riverProfiles(landHeight), mats = [], mists = [];
      const foamMat = new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, fog: true,
          uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 } }]),
          vertexShader: `varying vec2 vP;
              #include <fog_pars_vertex>
              void main(){ vP = position.xz; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
              #include <fog_vertex>
              }`,
          fragmentShader: `uniform float uT; varying vec2 vP;
              #include <fog_pars_fragment>
              float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
              float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
              void main(){
                  float r = length(vP), a = atan(vP.y, vP.x);
                  vec2 q = vec2(a * 2.5, r * 5.0 - uT * 1.6);
                  float s = n(q) * 0.55 + n(q * 2.7 + 3.1) * 0.45;
                  float k = (1.0 - smoothstep(0.25, 1.0, r)) * smoothstep(0.3, 0.7, s + (1.0 - r) * 0.45);
                  gl_FragColor = vec4(0.93, 0.97, 1.0, k * 0.8);
                  #include <fog_fragment>
              }`,
      });
      mats.push(foamMat);
      const mat = () => new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
          uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 } }]),
          vertexShader: `attribute float steep; varying vec2 vUv; varying float vSteep;
              #include <fog_pars_vertex>
              void main(){ vUv = uv; vSteep = steep; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
              #include <fog_vertex>
              }`,
          fragmentShader: `uniform float uT; varying vec2 vUv; varying float vSteep;
              #include <fog_pars_fragment>
              float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
              float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
              void main(){
                  float sp = mix(0.6, 5.0, vSteep);
                  vec2 p = vec2(vUv.x * 4.0, vUv.y * 0.25 - uT * sp);
                  float s = n(p * vec2(1.0, 2.0)) * 0.6 + n(p * vec2(3.0, 6.0)) * 0.4;
                  float foam = max(smoothstep(0.62, 0.9, s) * 0.5, vSteep * smoothstep(0.25, 0.7, s));
                  vec3 deep = vec3(0.16, 0.34, 0.42), c = mix(deep, vec3(0.92, 0.96, 1.0), foam);
                  float edge = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
                  gl_FragColor = vec4(c, mix(0.78, 0.95, vSteep) * edge);
                  #include <fog_fragment>
              }`,
      });
      for (const R of Object.values(P)) {
          const k0 = R.pts.findIndex(p => p[2] <= WATER + 0.15);   // (down to the river's or the sea's surface: a fall never ends in mid-air)
          const pts = (k0 < 0 ? R.pts : R.pts.slice(0, k0 + 1)).map((p, i) => i === k0 ? [p[0], p[1], WATER + 0.02] : p);
          if (pts.length < 2) continue;
          const pos = [], uv = [], steep = [], idx = []; let v = 0;
          pts.forEach((p, i) => {
              const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
              const hw = R.w * 1.3, y = p[2] + 0.05, st = Math.min(1, Math.max(0, (a[2] - b[2]) / (L * 0.9)));
              if (i) v += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
              pos.push(p[0] + nx * hw, y, p[1] + nz * hw, p[0] - nx * hw, y, p[1] - nz * hw); uv.push(0, v, 1, v); steep.push(st, st);
              if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
          });
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('steep', new THREE.Float32BufferAttribute(steep, 1));
          g.setIndex(idx); g.computeBoundingSphere();
          const m = mat(), mesh = new THREE.Mesh(g, m); mesh.renderOrder = 2; mats.push(m); world.scene.add(mesh);
          for (const f of R.falls) {   // a churn of white water at each fall's foot, flat on the water (2026-12-10: no white puffs)
              const [bx, bz, by] = R.pts[Math.min(R.pts.length - 1, f.i1)], hgt = f.top - f.bottom, r = R.w * (1.2 + Math.min(1.6, hgt / 18));
              if (by > WATER + 0.3) { let flatOk = true; for (let q = 0; q < 8 && flatOk; q++) { const y = eldoriaHeight(bx + Math.cos(q * 0.785) * r * 0.8, bz + Math.sin(q * 0.785) * r * 0.8); if (y > by + 0.3 || y < by - 1.2) flatOk = false; } if (!flatOk) continue; }   // (only on water: a pool or the river — never a disc hanging off a slope)
              const foam = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), foamMat);
              foam.position.set(bx, Math.max(by, WATER) + 0.07, bz); foam.scale.set(r, 1, r); foam.renderOrder = 3; world.scene.add(foam);
          }
      }
      { const far = createFarLand('eldoria', quality?.view ?? 6); world.scene.add(far.group); const upd = world.update; world.update = (t2, dt, ctx) => { upd(t2, dt, ctx); if (ctx.camera) far.update(ctx.camera, ctx.player.pos); }; }
      // Fall 1 (Plan B, the cover): the Citadel's spring rises in a fountain before its doors; a stone channel takes its
      // overflow to the terrace's edge, and it falls sheer down the headland's cliff into the river.
      { const SPX = CIT.x + 9, BZ = CIT.z + 24, ty = heightAt(SPX, BZ), stone = flat(0x9c9486), g = new THREE.Group(), geos = [];
        const lip = CIT.z + 32.4;   /* (2026-12-27, the cover: the channel ends in a drain; the water comes out of the middle arch under the terrace) */
        let foot = lip; while (foot < lip + 40 && heightAt(SPX, foot) > WATER - 0.3) foot += 0.5;
        const ring = new THREE.CylinderGeometry(2.4, 2.6, 0.7, 20, 1, true).translate(SPX, ty + 0.35, BZ), rim = new THREE.TorusGeometry(2.45, 0.18, 6, 20).rotateX(Math.PI / 2).translate(SPX, ty + 0.7, BZ);
        const col = new THREE.CylinderGeometry(0.35, 0.5, 1.6, 10).translate(SPX, ty + 0.8, BZ), bowl = new THREE.CylinderGeometry(0.95, 0.35, 0.35, 12).translate(SPX, ty + 1.75, BZ);
        geos.push(ring, rim, col, bowl);
        for (const sd of [-1, 1]) geos.push(new THREE.BoxGeometry(0.35, 0.55, lip - BZ - 2.2).translate(SPX + sd * 1.05, ty + 0.2, (BZ + 2.2 + lip) / 2));   // the channel's walls
        geos.push(new THREE.BoxGeometry(2.4, 0.3, lip - BZ - 2.2).translate(SPX, ty - 0.12, (BZ + 2.2 + lip) / 2));   // its floor
        const ms = new THREE.Mesh(mergeGeometries(geos.map(q => q.index ? q.toNonIndexed() : q), false), stone); ms.castShadow = ms.receiveShadow = true; g.add(ms);
        const ribbon = (pts, hw) => { const pos = [], uv = [], st = [], idx = []; let v = 0;
            pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / L, nz = (b[0] - a[0]) / L, k = Math.min(1, Math.max(0, (a[1] - b[1]) / (L * 0.9)));
                if (i) v += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
                pos.push(p[0] + nx * hw, p[1], p[2] + nz * hw, p[0] - nx * hw, p[1], p[2] - nz * hw); uv.push(0, v, 1, v); st.push(k, k); if (i) { const q = i * 2; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); } });
            const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('steep', new THREE.Float32BufferAttribute(st, 1)); geo.setIndex(idx); geo.computeBoundingSphere();
            const m = mat(), o = new THREE.Mesh(geo, m); o.renderOrder = 2; mats.push(m); g.add(o); };
        const disc = new THREE.Mesh(new THREE.CircleGeometry(2.3, 20).rotateX(-Math.PI / 2).translate(SPX, ty + 0.5, BZ), mat()); disc.geometry.setAttribute('steep', new THREE.Float32BufferAttribute(new Array(disc.geometry.attributes.position.count).fill(0.15), 1)); mats.push(disc.material); disc.renderOrder = 2; g.add(disc);
        const sy = ty + ARCHES.spout.y, sz = CIT.z + ARCHES.spout.z, D = Math.max(foot, sz + 2) + 2.5 - sz, drop = sy - WATER, fall = [];   // the fall: thrown off the lip, a parabola landing clear of the cliff's foot
        for (let k = 1; k <= 12; k++) { const u = k / 12; fall.push([SPX, sy + 0.1 - (drop - 0.15) * u * u, sz + D * u]); }
        ribbon([[SPX, ty + 0.12, BZ + 2.2], [SPX, ty + 0.1, lip - 0.3], [SPX, ty + 0.08, lip]], 0.95); ribbon([[SPX, sy + 0.12, sz - 4.5], [SPX, sy + 0.1, sz - 0.3], [SPX, sy + 0.05, sz], ...fall], 1.55);
        const fm = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), foamMat); fm.position.set(SPX, WATER + 0.07, sz + D); fm.scale.set(6, 1, 6); fm.renderOrder = 3; g.add(fm);
        world.scene.add(g); world.citadelFall = { x: SPX, top: sy, lip: sz, foot };
        // the great arches the terrace stands on, its floor over them walked on, a balustrade at its edge
        const shape = citadelArches({ low: quality?.treeDetail === 0 }), ar = citadelMeshes(shape, 'arches'), X0 = CIT.x + shape.X0, X1 = CIT.x + shape.X1, Z0 = CIT.z + ARCHES.z0, Z1 = CIT.z + ARCHES.front;
        ar.position.set(CIT.x, ty, CIT.z); world.scene.add(ar);
        for (const [ax, az, bx, bz] of [[X0, Z1, X1, Z1], [X0, Z0, X0, Z1], [X1, Z0, X1, Z1]]) world.addWall({ ax, az, bx, bz, r: 0.35, kind: 'wall', y0: ty - 1, y1: ty + 4 });
        for (const x of [X0 - 0.4, X1 + 0.4]) world.addWall({ x, z: Z1 - 1.2, r: 3.1, kind: 'wall', y0: WATER - 4, y1: ty - 1.5 });
        world.addWall({ ax: X0, az: Z1 + 0.8, bx: X1, bz: Z1 + 0.8, r: 1.4, kind: 'wall', y0: WATER - 4, y1: ty - 3 });   /* (under it: the arches are shut to swimmers, the floor above is what one stands on) */
        const on = (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1 ? ty + 0.03 : null, baseH = world.heightAt, baseG = world.groundAt, baseSwim = world.swimming, baseWade = world.wading;
        world.heightAt = (x, z) => on(x, z) ?? baseH(x, z); world.groundAt = (x, z, y) => { const d = on(x, z); return d != null && (y == null || y > d - 1.5) ? d : baseG(x, z, y); };
        world.swimming = (x, z) => on(x, z) == null && baseSwim(x, z); world.wading = (x, z) => on(x, z) == null && baseWade(x, z);

      }
      // the late streams' water (Fall 2): their profile is made by the ground's first use
      heightAt(LATE_STREAMS.lowerfall.pts[0][0], LATE_STREAMS.lowerfall.pts[0][1]);
      for (const R of Object.values(lateProfiles() ?? {})) {
          const pos = [], uv = [], steep = [], idx = []; let v = 0;
          R.pts.forEach((p, i) => { const a = R.pts[Math.max(0, i - 1)], b = R.pts[Math.min(R.pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, y = Math.max(WATER + 0.02, p[2]) + 0.05, st = Math.min(1, Math.max(0, (a[2] - b[2]) / (L * 0.9)));
              if (i) v += Math.hypot(p[0] - R.pts[i - 1][0], p[1] - R.pts[i - 1][1], p[2] - R.pts[i - 1][2]);
              pos.push(p[0] + nx * R.w * 1.15, y, p[1] + nz * R.w * 1.15, p[0] - nx * R.w * 1.15, y, p[1] - nz * R.w * 1.15); uv.push(0, v, 1, v); steep.push(st, st); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('steep', new THREE.Float32BufferAttribute(steep, 1)); g.setIndex(idx); g.computeBoundingSphere();
          const m = mat(), mesh = new THREE.Mesh(g, m); mesh.renderOrder = 2; mats.push(m); world.scene.add(mesh);
          const last = R.pts[R.pts.length - 1]; const fm = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), foamMat); fm.position.set(last[0], WATER + 0.07, last[1]); fm.scale.set(4, 1, 4); fm.renderOrder = 3; world.scene.add(fm);
      }
      world.riverFalls = Object.fromEntries(Object.entries(P).map(([id, R]) => [id, R.falls.map(f => ({ x: R.pts[f.i0][0], z: R.pts[f.i0][1], top: +f.top.toFixed(1), bottom: +f.bottom.toFixed(1) }))]));   // (for the checks)
      const upd = world.update; world.update = (t2, dt, ctx) => { upd(t2, dt, ctx); for (const m of mats) m.uniforms.uT.value = t2; for (const q of mists) q.m.scale.y = q.base * (1 + 0.12 * Math.sin(t2 * 1.7 + q.ph)); };
      // the rivers are water: wading in them, as in the sea's shallows
      const baseWade = world.wading; world.wading = (x, z) => baseWade(x, z) || (() => { const r = nearestRiver(P, x, z, 20); return !!r && r.d < r.w && r.s > WATER; })();
    }
    // ---------- the cliffs' growth (the cover): small pines and red-leaved shrubs clinging to the ledges of the Citadel's
    // headland, the bluff across the river and the canyon's walls — where the land's own trees can't stand (gorgeSteep) ----------
    { const pines = [], shrubs = []; let sd = 9173;
      const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, low = quality?.name === 'low', MAX = low ? 280 : 560;
      const inPlace = (x, z) => stamps.some(st => !st.overlay && x > st.X0 && x < st.X1 && z > st.Z0 && z < st.Z1 && edgeDist(st, x, z) < 1);
      for (let i = 0; i < 20000 && pines.length + shrubs.length < MAX; i++) {
          const x = 1040 + rnd() * 500, z = -1900 + rnd() * 480;
          if (!onCliffs(x, z)) continue;
          if (x > CIT.x + ARCHES.x0 - 7 && x < CIT.x + ARCHES.x1 + 7 && z > CIT.z + ARCHES.z0 - 2 && z < CIT.z + ARCHES.front + 3) continue;   /* (the great arches stand there) */
          const h = heightAt(x, z); if (h < WATER + 1.4) continue;
          const sl = Math.hypot(heightAt(x + 1.5, z) - h, heightAt(x, z + 1.5) - h) / 1.5;
          if (sl < 0.55 || (sl > 2.4 && rnd() < 0.5) || sl > 5 || roadDist(x, z) < 6 || inPlace(x, z)) continue;   // ledges and steep faces, a few clinging to the walls; off the roads, out of the places
          if (fbm(x * 0.04 + 5, z * 0.04 - 2, 2) < 0.42) continue;   // in clumps
          (rnd() < (sl > 2.4 ? 0.15 : 0.45) ? pines : shrubs).push({ x, z, h: h - (sl > 1.5 ? 0.9 : 0), s: 0.6 + rnd() * 0.7, r: rnd() * 6.28, t: rnd() });
      }
      const pineG = mergeGeometries([new THREE.CylinderGeometry(0.12, 0.16, 1.2, 5).translate(0, 0.6, 0), new THREE.ConeGeometry(1.1, 2.6, 6).translate(0, 2.2, 0), new THREE.ConeGeometry(0.8, 2.0, 6).translate(0, 3.4, 0)].map(g => g.toNonIndexed()), false);
      const shrubG = new THREE.IcosahedronGeometry(1, 0).scale(1.3, 0.8, 1.3).translate(0, 0.45, 0), CL = cliffShapes(pineG, shrubG);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color(), g1 = new THREE.Group();
      for (const [list, geo, colour] of [[pines, pineG, t => c.setHSL(0.33, 0.38, 0.16 + t * 0.07)], [shrubs, shrubG, t => c.set(t < 0.5 ? '#a8432a' : t < 0.8 ? '#c0622e' : '#6e7a34')]]) {
          if (!list.length) continue;
          const im = new THREE.InstancedMesh(geo, flat(0xffffff, { vertexColors: true, flatShading: false }), list.length); world.addTrees(im, CL[list === pines ? 'pine' : 'shrub']);   /* (2026-12-27: round, like the rest) */
          list.forEach((o, i) => { q.setFromAxisAngle(Y, o.r); m4.compose(v.set(o.x, o.h - 0.3, o.z), q, sc.setScalar(o.s)); im.setMatrixAt(i, m4); im.setColorAt(i, colour(o.t)); });
          im.castShadow = list === pines && !low; im.receiveShadow = true; g1.add(im);
      }
      world.scene.add(g1);
    }
    // ---------- the Lower Town's river port (Plan B, the cover's ship): a stone quay along its shore, three wooden piers
    // into the river, boats moored at them, a sailing ship riding at anchor below the Citadel ----------
    { const LT = { x: CITY.x + 40, z: CITY.z + 318 }, g0 = new THREE.Group(), wood = flat(0x6a4e32), dark = flat(0x3e2c1c), stone = flat(0x8e877a), geW = [], geD = [], geS = [], piers = [], moored = [];
      const shore = (x) => { let z = LT.z + 40; while (z < LT.z + 120 && heightAt(x, z) > WATER + 0.3) z += 0.5; return z; };   // the water's edge south of the town
      for (const dx of [-34, 0, 34]) {
          const x = LT.x + dx, z0 = shore(x) - 5, y = Math.min(heightAt(x, z0), WATER + 3.2), len = 26;
          geW.push(new THREE.BoxGeometry(3.2, 0.25, len).translate(x, y - 0.12, z0 + len / 2));
          for (let k = 2; k <= len; k += 5) for (const sd of [-1.4, 1.4]) geD.push(new THREE.BoxGeometry(0.3, y - (WATER - 3), 0.3).translate(x + sd, (y + WATER - 3) / 2, z0 + k));
          piers.push({ x, z0, z1: z0 + len, y });
          const b = buildSailboat({ sail: [0xeee6d2, 0xd8c8a8, 0xc8d8e0][(dx / 34 + 1) | 0], trim: [0x2a4a6a, 0x6a2a2a, 0x2a5a3a][(dx / 34 + 1) | 0] }); b.root.position.set(x + 4.2, WATER + 0.05, z0 + 15); b.root.rotation.y = 0; g0.add(b.root); moored.push(b);
          if (dx) { const rb = buildBoat(); rb.root.position.set(x - 3.4, WATER + 0.1, z0 + 9); rb.root.rotation.y = 0.15; g0.add(rb.root); moored.push(rb); }
      }
      for (let x = LT.x - 60; x <= LT.x + 54; x += 6) { const z = shore(x) - 1.5, y = heightAt(x, z - 4); if (y < WATER + 0.6) continue; geS.push(new THREE.BoxGeometry(6.1, y - (WATER - 2), 1.6).translate(x + 3, (y + WATER - 2) / 2, z)); }   // the quay's wall
      const ship = buildSailboat({ sail: 0xe8dcc4, hull: 0x4a3020, trim: 0x6a2a2a }); ship.root.position.set(CIT.x - 70, WATER + 0.05, CIT.z + 92); ship.root.rotation.y = 1.9; ship.root.scale.setScalar(2.2); g0.add(ship.root); moored.push(ship);
      for (const [geos, m] of [[geW, wood], [geD, dark], [geS, stone]]) if (geos.length) { const o = new THREE.Mesh(mergeGeometries(geos, false), m); o.castShadow = o.receiveShadow = true; g0.add(o); }
      world.scene.add(g0);
      const portAt = (x, z) => { for (const p2 of piers) if (Math.abs(x - p2.x) < 1.6 && z > p2.z0 && z < p2.z1) return p2.y; return null; };
      const baseH = world.heightAt, baseG = world.groundAt, baseSwim = world.swimming, baseWade = world.wading;
      world.heightAt = (x, z) => portAt(x, z) ?? baseH(x, z);
      world.groundAt = (x, z, y) => { const d = portAt(x, z); return d != null && (y == null || y > d - 1.5) ? d : baseG(x, z, y); };
      world.swimming = (x, z) => portAt(x, z) == null && baseSwim(x, z);
      world.wading = (x, z) => portAt(x, z) == null && baseWade(x, z);
      { const sl = world.slopeAt; world.slopeAt = (x, z) => portAt(x, z) == null ? sl(x, z) : { k: 0, dx: 0, dz: 0 }; }
      const upd = world.update; world.update = (t2, dt, ctx) => { upd(t2, dt, ctx); const near = Math.hypot(ctx.player.pos.x - LT.x, ctx.player.pos.z - LT.z) < 600; g0.visible = Math.hypot(ctx.player.pos.x - LT.x, ctx.player.pos.z - LT.z) < 1400; if (near) for (const b of moored) b.update(dt, 0); };
      world.lowerPort = piers.map(p2 => ({ x: p2.x, z0: Math.round(p2.z0), y: +p2.y.toFixed(1) }));
    }
    // ---------- the main river's bridges (Plan B): wherever a road crosses it, a stone bridge from bank to bank — a deck
    // on piers, parapets either side, walked on (it was a deep wade before) ----------
    { const stone = flat(0x9a9284), dark = flat(0x7a7266), decks = [], geoA = [], geoB = [];
      const bridge = (a, b) => { const ya = heightAt(a[0], a[1]), yb = heightAt(b[0], b[1]), D = stoneBridge({ a, b, ya, yb, mid: Math.max(ya, yb, WATER + 3.5), ground: heightAt, foot: WATER - 8 }); geoA.push(D.stone); geoB.push(D.dark); decks.push(D); };
      for (const q of HIGH_BRIDGES) bridge(q.a, q.b);
      ROAD_CURVES.forEach((c, ci) => {
          if (ROADS[ci] === HIGH_ROAD) return;   /* (its bridges stand on their own landings: above) */
          let i = 0;
          while (i < c.length) {
              if (!(heightAt(c[i][0], c[i][1]) < WATER + 0.2 && (mainRiverAt(c[i][0], c[i][1])?.d ?? 1e9) < (mainRiverAt(c[i][0], c[i][1])?.hw ?? 0) + 6)) { i++; continue; }
              let j = i; while (j < c.length - 1 && heightAt(c[j + 1][0], c[j + 1][1]) < WATER + 1.2) j++;
              const a = c[Math.max(0, i - 2)], b = c[Math.min(c.length - 1, j + 2)]; i = j + 3;
              if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= 8) bridge(a, b);
          }
      });
      if (decks.length) {
          const g = new THREE.Group();
          for (const [geos, m] of [[geoA, stone], [geoB, dark]]) { const o = new THREE.Mesh(mergeGeometries(geos, false), m); o.castShadow = o.receiveShadow = true; g.add(o); }
          world.scene.add(g);
          const deckAt = (x, z) => { for (const D of decks) { const t = (x - D.a[0]) * D.ux + (z - D.a[1]) * D.uz, s2 = -(x - D.a[0]) * D.uz + (z - D.a[1]) * D.ux; if (t > 0 && t < D.L && Math.abs(s2) < 2.9) return D.yAt(t); } return null; };
          for (const D of decks) for (const sd of [-1, 1]) world.addWall({ ax: D.a[0] - D.uz * 3.1 * sd, az: D.a[1] + D.ux * 3.1 * sd, bx: D.a[0] + D.ux * D.L - D.uz * 3.1 * sd, bz: D.a[1] + D.uz * D.L + D.ux * 3.1 * sd, r: 0.25, kind: 'wall', y0: Math.min(D.yAt(0), D.yAt(D.L)) - 0.5, y1: Math.max(D.yAt(0), D.yAt(D.L), D.yAt(D.L / 2)) + 3 });   /* (the parapets: on the deck only — a swimmer passes under) */
          const baseH = world.heightAt, baseG = world.groundAt, baseSwim = world.swimming, baseWade = world.wading;
          world.heightAt = (x, z) => deckAt(x, z) ?? baseH(x, z);
          world.groundAt = (x, z, y) => { const d = deckAt(x, z); return d != null && (y == null || y > d - 1.5) ? d : baseG(x, z, y); };
          world.swimming = (x, z) => deckAt(x, z) == null && baseSwim(x, z);
          world.wading = (x, z) => deckAt(x, z) == null && baseWade(x, z);
          { const sl = world.slopeAt; world.slopeAt = (x, z) => deckAt(x, z) == null ? sl(x, z) : { k: 0, dx: 0, dz: 0 }; }   /* (a deck is level whatever the bank under it: the bank's steepness stopped you, or slid you, on the bridge) */
          world.riverBridges = decks.map(D => ({ x: Math.round(D.a[0] + D.ux * D.L / 2), z: Math.round(D.a[1] + D.uz * D.L / 2), len: Math.round(D.L) }));
      }
    }
    // ---------- the Sunward Isles: a fishing hamlet (huts, a pier with boats, drying racks) and a ruin on the tallest isle ----------
    if (ISLE_HAMLET && ISLE_RUIN) {
        const g = new THREE.Group(), wood = flat(0x6e5236), dark = flat(0x3e2c1c), thatch = flat(0xb89a5a), wall = flat(0xd8ccb0), stone = flat(0x9a948a), moss = flat(0x6a7a5a);
        const box = (m, x, y, z, w, h, d, ry = 0, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
        const H0 = (x, z) => world.heightAt(x, z), I = ISLE_HAMLET, toMain = Math.atan2(ARCHI.c.z - I.z, ARCHI.c.x - I.x) + Math.PI * 0.85;   // the hamlet faces the open water towards the mainland
        // the huts: on the low ground just above the beach, in an arc
        let placed = 0;
        for (let k = 0; k < 40 && placed < 6; k++) {
            const a = toMain + (k % 9 - 4) * 0.16, r = I.r * (0.35 + 0.07 * Math.floor(k / 9)), x = I.x + Math.cos(a) * r, z = I.z + Math.sin(a) * r, y = H0(x, z);
            if (y < WATER + 1.4 || y > WATER + 7 || Math.abs(H0(x + 3, z) - H0(x - 3, z)) > 1.6) continue;
            const ry = -a + Math.PI / 2;
            box(wall, x, y + 1.3, z, 4.2, 2.6, 3.4, ry);
            const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.2, 4), thatch); roof.position.set(x, y + 3.7, z); roof.rotation.y = ry + Math.PI / 4; roof.scale.set(1, 1, 0.85); roof.castShadow = true; g.add(roof);
            box(dark, x + Math.cos(a) * 1.71, y + 0.9, z + Math.sin(a) * 1.71, 1.0, 1.8, 0.1, ry);   // the door, towards the sea
            world.addWall({ x, z, r: 2.6, kind: 'wall', y0: y - 1, y1: y + 5 });
            if (placed % 2 === 0) { for (const s2 of [-1.6, 1.6]) box(wood, x + Math.cos(a + 1.57) * (3.4 + s2), y + 1, z + Math.sin(a + 1.57) * (3.4 + s2), 0.12, 2, 0.12); box(wood, x + Math.cos(a + 1.57) * 3.4, y + 1.9, z + Math.sin(a + 1.57) * 3.4, 0.1, 0.1, 3.4, ry + Math.PI / 2); }   // a drying rack
            placed++;
        }
        // the pier: from the shore towards the mainland, walkable; a rowboat and a sailboat moored
        let shore = null; for (let r = I.r * 0.3; r < I.r * 1.6 && !shore; r += 2) { const x = I.x + Math.cos(toMain) * r, z = I.z + Math.sin(toMain) * r; if (H0(x, z) < WATER + 0.3) shore = { x, z }; }
        if (shore) {
            const dx = Math.sign(Math.cos(toMain)) || -1, x0 = shore.x - dx * 4, x1 = shore.x + dx * 26, z0 = shore.z;
            box(wood, (x0 + x1) / 2, WATER + 0.9, z0, Math.abs(x1 - x0), 0.25, 3, 0);
            for (let k = 0; k <= Math.abs(x1 - x0); k += 6) for (const s2 of [-1.3, 1.3]) box(dark, Math.min(x0, x1) + k, WATER - 1, z0 + s2, 0.3, 4, 0.3);
            DECKS.push([Math.min(x0, x1), z0 - 1.5, Math.max(x0, x1), z0 + 1.5]);
            const rb = buildBoat(); rb.root.position.set(x1 - dx * 6, WATER + 0.1, z0 + 3.6); rb.root.rotation.y = Math.PI / 2; g.add(rb.root);
            const sb = buildSailboat({ sail: 0xe8dcc0, trim: 0x2a5a4a }); sb.root.position.set(x1 - dx * 14, WATER + 0.05, z0 - 5); sb.root.rotation.y = Math.PI / 2; g.add(sb.root);
            for (let k = 0; k < 4; k++) box(wood, shore.x - dx * (2 + k * 1.3), H0(shore.x - dx * (2 + k * 1.3), z0 + 2.5) + 0.35, z0 + 2.5, 0.8, 0.7, 0.8);   // crates on the beach
        }
        // the ruin: a ring of standing stones and a broken arch on the tallest isle's crown
        const R = ISLE_RUIN, top = H0(R.x, R.z);
        for (let k = 0; k < 9; k++) {
            const a = k / 9 * Math.PI * 2, x = R.x + Math.cos(a) * 9, z = R.z + Math.sin(a) * 9, y = H0(x, z), tall = k % 3 === 1 ? 1.4 : 3.2 + (k % 2) * 0.8;
            box(k % 4 === 0 ? moss : stone, x, y + tall / 2 - 0.2, z, 1.3, tall, 0.9, -a, k === 5 ? 0.35 : 0);
            world.addWall({ x, z, r: 0.9, kind: 'wall', y0: y - 1, y1: y + tall });
        }
        for (const s2 of [-2.2, 2.2]) { box(stone, R.x + s2, top + 2.4, R.z, 1.1, 4.8, 1.1); world.addWall({ x: R.x + s2, z: R.z, r: 0.8, kind: 'wall', y0: top - 1, y1: top + 5 }); }
        box(stone, R.x + 0.6, top + 0.4, R.z + 2.2, 5.6, 0.8, 1.0, 0.25);   // its fallen lintel
        world.scene.add(g);
        const upd = world.update; world.update = (t2, dt, ctx) => { upd(t2, dt, ctx); g.visible = Math.hypot(ctx.player.pos.x - ARCHI.c.x, ctx.player.pos.z - ARCHI.c.z) < 1500; };
    }
    addVeil(world, 'eldoria', heightAt);   // thin places, the reliquary's ghost (veil.js)
    world.landMemo = MEMO_OUT;   /* (the baker saves it: src/game/landbake.js) */
    return world;
}
