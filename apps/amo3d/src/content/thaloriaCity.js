// Thaloria, the scholar-city (docs/3d/THALORIA_CITY.md, stage T2): built from the plan (content/world/thaloria_plan.json,
// made by data/scripts/thaloria_plan.py). Stone and slate: grey stone ground floors, timber-framed upper floors jutting
// over the street, steep blue-grey slate roofs (warm tile here and there outside the scholars' quarter), chimneys,
// windows lit at dusk. The hill (8 m at the lowest gate to 36 m at the college's crown); the ramps of the gate roads;
// the wall ring with its towers and gatehouses; the college (library hall and cloister), the crooked bell tower, the
// temple, the market hall, the guild hall, the manor, the barracks, the inn; the gorge on the north with the high bridge
// from the North Gate straight across to the Citadel's plateau. Everything merged per material (a phone carries it).
// Local metres (x east, z south), the same frame as the plan; the map interface the open world's stamps expect.
import { treeForm } from './treeForm.js';
import * as THREE from 'three';
import { wayLook } from '../engine/pathLook.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import PLAN from './world/thaloria_plan.json';
import { flat, colliderAt, pushOut, mulberry32 } from '../engine/lib.js';
import { treeKinds, treeLods } from './models/flora.js';
import { createOutdoorShell } from '../engine/outdoor.js';
import { createTownsfolk, lookFor } from './actors/townsfolk.js';
import { personLook } from './people.js';
import { createCharacter } from './models/character.js';
import { INTERIOR_IDS } from './thaloria.js';
import { thaloriaLand, thaloriaColor, CITY as GC, RIDGE } from './world/thaloriaGorge.js';
import DOORS from '../../../../packages/rules/src/data/maps/interiors/doors.json';
import { thaloriaMap, bounties as BOUNTIES } from '@rules';
import { buildCraftStation } from './craftStations.js';

const CROWN = PLAN.crown, KNOLL = [-100, 62];
const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function vnoise(x, z) {   // the plan's value noise (thaloria_plan.py _n), so the ground matches the plan
    const h = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
    const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    return (h(i, j) * (1 - ux) + h(i + 1, j) * ux) * (1 - uz) + (h(i, j + 1) * (1 - ux) + h(i + 1, j + 1) * ux) * uz;
}
// The hill (thaloria_plan.py hill()).
function hill(x, z) {
    const d = Math.hypot(x - CROWN[0], (z - CROWN[1]) * 0.8);
    let h = PLAN.hill.h * Math.max(0, 1 - Math.pow(d / PLAN.hill.r, 1.35));
    h += 9 * Math.exp(-((x - KNOLL[0]) ** 2 + (z - KNOLL[1]) ** 2) / 45 ** 2);
    h -= 5 * Math.exp(-((x + 50) ** 2 / 30 ** 2 + (z - 60) ** 2 / 55 ** 2));
    h += 3.5 * Math.exp(-((x - CROWN[0]) ** 2 + (z - CROWN[1]) ** 2) / 26 ** 2);
    h += (vnoise(x * 0.035, z * 0.035) - 0.5) * 3.0;
    h -= Math.max(0, (x - 60) * 0.03) + Math.max(0, (z - 150) * 0.05);
    return h + 2.0;
}
// (0.69) the hill stepped into terraces, the old hill again by the wall (thaloria_plan.py terraced(), ground())
const TERRACES = [[30, 34], [22, 26], [14, 18], [-99, 10]], RISER = 0.35;
function terraced(h) {
    let out = TERRACES[3][1] + (h - TERRACES[3][1]) * 0.25;
    for (let i = 2; i >= 0; i--) { const [lo, lv] = TERRACES[i]; out += (lv + (h - lv) * 0.25 - out) * sm(lo - RISER, lo + RISER, h); }
    return out;
}
export function cityGround(x, z) {
    const h = hill(x, z), w = ringR(x, z);
    return outsideRamp(x, z, h + (terraced(h) - h) * sm(4, 20, w.r - w.d));
}
// Out of the West Gate (0.69): the ground between the wall and the city's edge carries the Citadel road's ridge on from
// the gate (the old hill fell away there, a dip before the ridge picked the road up)
const RIDGE_L = RIDGE.slice(0, 14).map(([x, z, h]) => [x - GC.x, z - GC.z, h - 2]);
function outsideRamp(x, z, h) {
    if (x > -130 || z < 90 || z > 270) return h;
    let best = Infinity, bh = 0;
    for (let i = 0; i < RIDGE_L.length - 1; i++) { const [ax, az, ah] = RIDGE_L[i], [bx, bz, bh2] = RIDGE_L[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) { best = d; bh = ah + (bh2 - ah) * t; } }
    if (best > 40) return h;
    return Math.max(h, bh - Math.max(0, best - 8) * 0.35);
}

// ---------- streets: a grid of segments for fast lookups ----------
/* (2026-12-20, the user: "the city's entrance doesn't fit the village's paths") out of the South Gate, a road down along the
   foot of the wall to the east, into the Lower Town's high street (world road LOWER_ROAD carries it on) */
PLAN.streets.push({ pts: [[-18, 244.7], [-16, 252], [-6, 256], [10, 257.5], [26, 258.5], [40, 259.5]], w: 5, kind: 'main', bed: [9.17, 8.4, 7.2, 5.5, 3.9, 2.6], stairs: [] });
const SEGS = [];   // { ax, az, bx, bz, w, kind, ha, hb (bed heights or null), stair }
PLAN.streets.forEach(s => { const p = s.pts; for (let i = 0; i < p.length - 1; i++) SEGS.push({ ax: p[i][0], az: p[i][1], bx: p[i + 1][0], bz: p[i + 1][1], w: s.w, kind: s.kind, ha: s.bed ? s.bed[i] : null, hb: s.bed ? s.bed[i + 1] : null, stair: s.stairs?.includes(i) }); });
const SG = new Map(), SC = 10;
SEGS.forEach((s, i) => { const x0 = Math.floor((Math.min(s.ax, s.bx) - 8) / SC), x1 = Math.floor((Math.max(s.ax, s.bx) + 8) / SC), z0 = Math.floor((Math.min(s.az, s.bz) - 8) / SC), z1 = Math.floor((Math.max(s.az, s.bz) + 8) / SC); for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const k = a + ',' + b; (SG.get(k) ?? SG.set(k, []).get(k)).push(i); } });
// ---------- the street graph: every street point a node, joined along its street; junctions merged (points within 3 m,
// a street's end to the nearest point of another within 9 m). route(): A* along it — the townsfolk walk real routes. ----------
const RN = [], RE = [];   // nodes [x, z]; edges: lists of [j, length]
{
    const key = new Map(), nodeAt = (x, z) => { for (let i = 0; i < RN.length; i++) if (Math.abs(RN[i][0] - x) < 3 && Math.abs(RN[i][1] - z) < 3) return i; RN.push([x, z]); RE.push([]); return RN.length - 1; };
    const link = (a, b) => { if (a === b || RE[a].some(e => e[0] === b)) return; const L = Math.hypot(RN[a][0] - RN[b][0], RN[a][1] - RN[b][1]); RE[a].push([b, L]); RE[b].push([a, L]); };
    const ends = [];
    for (const st of PLAN.streets) { const ids = st.pts.map(([x, z]) => nodeAt(x, z)); for (let i = 0; i < ids.length - 1; i++) link(ids[i], ids[i + 1]); ends.push(ids[0], ids[ids.length - 1]); }
    for (const e of ends) { let best = -1, bd = 9; for (let i = 0; i < RN.length; i++) { if (i === e || RE[e].some(q => q[0] === i)) continue; const d = Math.hypot(RN[i][0] - RN[e][0], RN[i][1] - RN[e][1]); if (d < bd) { bd = d; best = i; } } if (best >= 0) link(e, best); }
}
const nearestNode = (x, z) => { let b = 0, bd = Infinity; for (let i = 0; i < RN.length; i++) { const d = (RN[i][0] - x) ** 2 + (RN[i][1] - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
export function streetGraphStats() {   // (for the checks) nodes, edges, connected parts
    const seen = new Int32Array(RN.length).fill(-1); let parts = 0, sizes = [];
    for (let i = 0; i < RN.length; i++) if (seen[i] < 0) { let n = 0; const st = [i]; seen[i] = parts; while (st.length) { const c = st.pop(); n++; for (const [j] of RE[c]) if (seen[j] < 0) { seen[j] = parts; st.push(j); } } sizes.push(n); parts++; }
    return { nodes: RN.length, edges: RE.reduce((a, e) => a + e.length, 0) / 2, parts, sizes: sizes.sort((a, b) => b - a) };
}
export const streetDist = (x, z) => nearestSeg(x, z)?.d ?? Infinity;
function astar(a, b) {   // node path a → b, and its length
    if (a === b) return { path: [a], L: 0 };
    const g = new Float64Array(RN.length).fill(Infinity), from = new Int32Array(RN.length).fill(-1), open = new Set([a]), h = i => Math.hypot(RN[i][0] - RN[b][0], RN[i][1] - RN[b][1]);
    g[a] = 0;
    while (open.size) {
        let c = -1, cf = Infinity; for (const i of open) { const f2 = g[i] + h(i); if (f2 < cf) { cf = f2; c = i; } }
        if (c === b) break; open.delete(c);
        for (const [j, L] of RE[c]) if (g[c] + L < g[j]) { g[j] = g[c] + L; from[j] = c; open.add(j); }
    }
    if (!isFinite(g[b])) return null;
    const path = []; for (let i = b; i !== a; i = from[i]) path.push(i); path.push(a); return { path: path.reverse(), L: g[b] };
}
// where a point steps onto the streets: straight out to its nearest street, and that segment's two end nodes
function entry(x, z) {
    const n = nearestSeg(x, z); if (!n) { const k = nearestNode(x, z); return { p: RN[k], ends: [[k, 0]] }; }
    const s2 = n.s, px = s2.ax + (s2.bx - s2.ax) * n.t, pz = s2.az + (s2.bz - s2.az) * n.t;
    return { p: [px, pz], ends: [[nearestNode(s2.ax, s2.az), Math.hypot(px - s2.ax, pz - s2.az)], [nearestNode(s2.bx, s2.bz), Math.hypot(px - s2.bx, pz - s2.bz)]] };
}
export function route(x0, z0, x1, z1) {   // a walk from (x0, z0) to (x1, z1) along the streets: [[x, z]…]
    const A = entry(x0, z0), B = entry(x1, z1);
    if (Math.hypot(A.p[0] - B.p[0], A.p[1] - B.p[1]) < 1 || (A.ends[0][0] === B.ends[0][0] && A.ends[1]?.[0] === B.ends[1]?.[0])) return [A.p, B.p, [x1, z1]];   // the same stretch of street
    let best = null;
    for (const [a, la] of A.ends) for (const [b, lb] of B.ends) { const r = astar(a, b); if (r && (!best || r.L + la + lb < best.L)) best = { path: r.path, L: r.L + la + lb }; }
    if (!best) return [[x1, z1]];
    return [A.p, ...best.path.map(i => RN[i]), B.p, [x1, z1]];
}
function nearestSeg(x, z) {
    let best = null;
    for (const i of SG.get(Math.floor(x / SC) + ',' + Math.floor(z / SC)) ?? []) {
        const s = SEGS[i], dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2));
        const d = Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) - s.w / 2;
        if (!best || d < best.d) best = { d, s, t };
    }
    return best;
}
const ringR = (() => {   // the wall's distance from the ring's middle by angle (from the plan's polygon)
    const C = [0, 95], W = PLAN.wall.map(([x, z]) => [Math.atan2(z - C[1], x - C[0]), Math.hypot(x - C[0], z - C[1])]).sort((a, b) => a[0] - b[0]);
    return (x, z) => { const a = Math.atan2(z - C[1], x - C[0]); let i = W.findIndex(w => w[0] > a); if (i <= 0) i = W.length - 1 + (i === 0 ? 1 : 0); const A = W[(i - 1 + W.length) % W.length], B = W[i % W.length]; const t = Math.max(0, Math.min(1, (a - A[0]) / ((B[0] - A[0]) || 1))); return { r: A[1] + (B[1] - A[1]) * t, d: Math.hypot(x - C[0], z - C[1]) }; };
})();
const insideWall = (x, z, m = 0) => { const w = ringR(x, z); return w.d < w.r - m; };

// The gorge on the north: the hill breaks off in a cliff to the river, the far side rises as the Citadel's cliff to
// its plateau (28 m above the city's base); the North Gate's bridge spans it.
const NORTH = -48, RIVER = -6, CIT_H = 34, GW = 72, BRIDGE_X = PLAN.gates.north.x;   // GW: the gorge's width (the cover's wide river between the cliffs)
function gorge(x, z, h) {   // (2026-12-10, after the cover) the canyon, the headland and the cliff stair: one shape with the open world's (world/thaloriaGorge.js)
    const gN = NORTH - z;   // metres north of the wall's line
    if (gN <= -10) return h;
    if (gN > GW * 0.55) h = CIT_H;   // the far bank's ground (the headland raises it)
    return thaloriaLand(x + GC.x, z + GC.z, h + 2) - 2;   // (the city stands 2 m up in the world)
}
const BRIDGE = { x: BRIDGE_X, z0: NORTH + 2, z1: NORTH - GW - 2, h: cityGround(BRIDGE_X, NORTH + 6) };

// ---------- the stream (0.69, docs/3d/WORLD_LOOK_PLAN.md): fed by the aqueduct's basin under the north wall, down
// through the city, falling off each terrace, out by the south-east wall toward the Silverrun. Its surface: the
// terraced ground along its middle less 3.5 m, never rising downstream (a waterfall wherever a terrace ends) ----------
const STREAM = PLAN.stream ?? [], BRIDGES = PLAN.bridges ?? [];
const WATER_DROP = 3.5, HALF_W = 4.6, QUAY = 5.4, CANAL = -0.7, ROAD_KEEP = 4.5;   /* (CANAL: the canal's water, local metres — the Lower Town's plain lies at 0: sunk into it, its quays flush) */
let SPROF = null;   // [x, z, level] every ~3 m
function streamProfile() {
    if (SPROF) return SPROF;
    const k0 = Math.max(0, STREAM.findIndex(([x, z]) => { const w = ringR(x, z); return w.r - w.d > 22; }));   /* (from where the terraces are whole: the wall's own ground left out) */
    /* past the wall it is the Lower Town's canal: stone-walled, its water held 0.4 m over the plain, falling into the Silverrun at the bank */
    let lv = cityGround(...STREAM[k0]) - WATER_DROP; SPROF = STREAM.map(([x, z], i) => { if (i > k0) { const w = ringR(x, z); lv = i === STREAM.length - 1 ? RIVER + 2 : Math.max(CANAL, Math.min(lv, w.r - w.d > 0 ? cityGround(x, z) - WATER_DROP : CANAL)); } return [x, z, lv]; });
    return SPROF;
}
const STG = new Map(), STC = 12;
STREAM.forEach((p, i) => { if (i === STREAM.length - 1) return; const q = STREAM[i + 1]; for (let a = Math.floor((Math.min(p[0], q[0]) - QUAY - 1) / STC); a <= Math.floor((Math.max(p[0], q[0]) + QUAY + 1) / STC); a++) for (let b = Math.floor((Math.min(p[1], q[1]) - QUAY - 1) / STC); b <= Math.floor((Math.max(p[1], q[1]) + QUAY + 1) / STC); b++) { const k = a + ',' + b; (STG.get(k) ?? STG.set(k, []).get(k)).push(i); } });
export const CANAL_LINE = STREAM.filter(([, z]) => z > 240);   /* (local metres: the canal past the south-east wall — the stable keeps off it) */
export function streamAt(x, z) {   // → { d (from its middle), level (its surface) } or null when farther than its quays
    const list = STG.get(Math.floor(x / STC) + ',' + Math.floor(z / STC)); if (!list) return null;
    const P = streamProfile(); let best = null;
    for (const i of list) {
        const [ax, az, la] = P[i], [bx, bz, lb] = P[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
        if (!best || d < best.d) best = { d, level: la - (la - lb > 1 ? (t > 0.5 ? la - lb : 0) : (la - lb) * t) };
    }
    return best && best.d < QUAY + 1 ? best : null;
}
// The canal's cut into the open world's land (eldoria.js eldoriaHeight): its bed and quays, past the city's edge; not
// under a road (the road's bridge carries it over: buildThaloriaCanal)
export function thaloriaCanalCut(h, wx, wz, roadD) {
    const x = wx - GC.x, z = wz - GC.z; if (z < 250 || z > 420 || x < 80 || x > 160) return h;
    const st = streamAt(x, z); if (!st || st.d > QUAY) return h;
    if (roadD(wx, wz) < ROAD_KEEP + 1) return h;
    const bed = st.level + 2 - 1.3;
    return Math.min(h, st.d < HALF_W ? bed : bed + (h - bed) * sm(HALF_W, QUAY, st.d));
}
// The Lower Town's canal (0.69), past the city's edge: built into the open world (a place's own meshes are clipped to its
// outline) — stone walls standing 0.7 m over its water, the plain's own ground for its outer faces, the water falling
// into the Silverrun at the bank. World metres (the city stands 2 m up: its local heights + 2).
export function buildThaloriaCanal(groundAt, addWall, CX, CZ, roadD = () => Infinity) {
    const P = streamProfile(), i0 = Math.max(0, P.findIndex(p => p[1] >= 258) - 1), pts = P.slice(i0).map(([x, z, l]) => [CX + x, CZ + z, l + 2]);
    const g = new THREE.Group(), v = [], c = [], WALLC = new THREE.Color('#8c8274'), CAPC = new THREE.Color('#a39a8a'), BEDC = new THREE.Color('#6a6458');
    const quad = (a, b, cc, d, colr) => { v.push(...a, ...b, ...cc, ...a, ...cc, ...d); for (let k = 0; k < 6; k++) c.push(colr.r, colr.g, colr.b); };
    const box3 = (x, y, z, w, h, d, ry, colr) => { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(); b.rotateY(ry); b.translate(x, y + h / 2, z); const p = b.attributes.position.array; for (let i = 0; i < p.length; i += 3) { v.push(p[i], p[i + 1], p[i + 2]); c.push(colr.r, colr.g, colr.b); } };
    const last = pts.length - 1;
    const sec = pts.map(([x, z, y], i) => {
        const [px, pz] = pts[Math.max(0, i - 1)], [qx, qz] = pts[Math.min(last, i + 1)], a2 = Math.atan2(qz - pz, qx - px), nx = -Math.sin(a2), nz = Math.cos(a2);
        const yw = i === last ? pts[last - 1][2] : y, road = roadD(x, z) < ROAD_KEEP + 1;
        return { road, a2, sides: [1, -1].map(sd => { const at = d => [x + nx * d * sd, z + nz * d * sd], top = Math.max(groundAt(...at(QUAY + 1.5)), yw + 0.5) + 0.12, P2 = (d, yy) => { const [ax, az] = at(d); return [ax, yy, az]; };
            return { bed: P2(0, yw - 1.3), wb: P2(HALF_W, yw - 1.3), wt: P2(HALF_W, top), ct: P2(QUAY + 0.4, top), cb: P2(QUAY + 0.4, top - 1.2), top }; }) };
    });
    for (let i = 0; i < last; i++) for (const k of [0, 1]) {
        const A = sec[i].sides[k], B2 = sec[i + 1].sides[k], fl = k ? (p, q, r, t, col) => quad(p, t, r, q, col) : quad;
        fl(A.bed, B2.bed, B2.wb, A.wb, BEDC); fl(A.wb, B2.wb, B2.wt, A.wt, WALLC); fl(A.wt, B2.wt, B2.ct, A.ct, CAPC); fl(A.ct, B2.ct, B2.cb, A.cb, WALLC);
        if (!sec[i].road && !sec[i + 1].road) addWall?.({ ax: A.wt[0], az: A.wt[2], bx: B2.wt[0], bz: B2.wt[2], r: 0.3, kind: 'wall', y0: A.bed[1] - 1, y1: A.top + 0.6, top: A.top + 0.6 });   /* (a kerb at the quay's edge: nobody walks into it by mistake) */
        if (k === 0 && i % 2 === 0) box3((A.wt[0] + B2.wt[0]) / 2, A.top, (A.wt[2] + B2.wt[2]) / 2, 0.3, 0.6, Math.hypot(B2.wt[0] - A.wt[0], B2.wt[2] - A.wt[2]) * 2 + 0.1, -sec[i].a2 + Math.PI / 2, CAPC);
    }
    // where a road crosses: an arched stone bridge — the road's own ground carries it (the cut stops under it); its arch
    // faces on either side, parapets
    for (let i = 1; i < last; i++) {
        if (!sec[i].road || sec[i - 1].road) continue;
        let j = i; while (j < last && sec[j].road) j++;
        const m = sec[Math.floor((i + j - 1) / 2)], [x, , z] = [(m.sides[0].wt[0] + m.sides[1].wt[0]) / 2, 0, (m.sides[0].wt[2] + m.sides[1].wt[2]) / 2];
        const deck = groundAt(x, z), y = pts[i][2], ang = m.a2, span = HALF_W * 2;
        for (const e of [-1, 1]) {   /* each face: an arch of blocks from quay to quay */
            const fx = x + Math.cos(ang) * e * (ROAD_KEEP + 0.5), fz = z + Math.sin(ang) * e * (ROAD_KEEP + 0.5);
            for (let k = 0; k <= 8; k++) { const t = k / 8, off = -span / 2 + t * span, ay = y - 1.3 + 1.0 + Math.sin(t * Math.PI) * (deck - y - 0.4); box3(fx - Math.sin(ang) * off, ay, fz + Math.cos(ang) * off, 0.9, deck + 0.05 - ay, span / 8 + 0.1, -ang, WALLC); }
            box3(fx, deck, fz, 0.6, 0.9, span + 2.2, -ang, CAPC);   /* the parapet */
        }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.computeVertexNormals();
    const walls = new THREE.Mesh(geo, flat(0xffffff, { vertexColors: true, side: THREE.DoubleSide })); walls.receiveShadow = walls.castShadow = true; g.add(walls);
    const wv = [], wi = []; pts.slice(0, last).forEach(([, , y], i) => { const L = sec[i].sides[0].wb, R = sec[i].sides[1].wb; wv.push(L[0], y, L[2], R[0], y, R[2]); if (i) { const k = i * 2; wi.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wv, 3)); wg.setIndex(wi); wg.computeVertexNormals();
    const water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x3fc4c0, emissive: 0x0a3a3c, emissiveIntensity: 0.4, roughness: 0.15, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); water.renderOrder = 1; g.add(water);
    {   const [ax, az, ay] = pts[last - 1], [bx, bz, by] = pts[last], drop = ay - by, ang = Math.atan2(bz - az, bx - ax);   /* into the Silverrun */
        const f = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, drop + 0.3), new THREE.MeshStandardMaterial({ color: 0xeaf6f8, emissive: 0x9ccad4, emissiveIntensity: 0.3, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
        f.position.set(bx, by + drop / 2, bz); f.rotation.y = -ang + Math.PI / 2; g.add(f);
        const foam = new THREE.Mesh(new THREE.CircleGeometry(HALF_W * 1.3, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.6, depthWrite: false })); foam.position.set(bx + Math.cos(ang) * 3, by + 0.06, bz + Math.sin(ang) * 3); g.add(foam); }
    return g;
}
function bridgeAt(x, z) {   // a bridge's deck height under (x, z), or null
    for (const B of BRIDGES) {
        const dx = x - B.x, dz = z - B.z, ca = Math.cos(B.a), sa = Math.sin(B.a), along = dx * ca + dz * sa, across = -dx * sa + dz * ca;
        if (Math.abs(along) < B.len / 2 && Math.abs(across) < B.w / 2) return B.h;
    }
    return null;
}

export function createThaloriaCity({ quality }) {
    const scene = new THREE.Scene();
    const shell = createOutdoorShell(scene, { quality, mood: { fog: '#c4ccd2', fogNear: 90, fogFar: 520, fogMix: 0.5 } });
    const rng = mulberry32(1100);
    const colliders = [];
    const wallSeg = (ax, az, bx, bz, y0, y1, r = 0.35) => colliders.push({ ax, az, bx, bz, r, kind: 'wall', y0, y1 });
    const boxColl = (x, z, w, d, a, y0, y1) => { const q = corners(x, z, w, d, a); for (let i = 0; i < 4; i++) wallSeg(q[i][0], q[i][1], q[(i + 1) % 4][0], q[(i + 1) % 4][1], y0, y1); };

    // ---------- the ground: the hill, streets graded to their beds, house pads, the gorge ----------
    const X0 = -190, X1 = 190, Z0 = -80 - 48, Z1 = 262, STEP = 2.5, NX = Math.round((X1 - X0) / STEP), NZ = Math.round((Z1 - Z0) / STEP);
    const pads = [];   // house floors: { x, z, w, d, a, h }
    for (const p of PLAN.plots) p.h = cityGround(p.x + Math.cos(p.a) * p.d / 2, p.z + Math.sin(p.a) * p.d / 2);   // its floor: the ground at its door
    const HF = new Float32Array((NX + 1) * (NZ + 1)), KIND = new Uint8Array((NX + 1) * (NZ + 1));   // kind: 0 yard, 1 street, 2 square, 3 stone (under buildings)
    const raw = (x, z) => {
        let h = cityGround(x, z), kind = 0;
        const n = nearestSeg(x, z);
        if (n && n.d < 4) {
            if (n.s.ha != null) { const bed = n.s.ha + (n.s.hb - n.s.ha) * n.t; h = h + (bed - h) * (1 - sm(0, 4, n.d)); }   // a ramp: cut and filled
            if (n.d < 0.2) kind = 1;
        }
        for (const q of PLAN.squares) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r) { kind = 2; h = h + (cityGround(q.x, q.z) - h) * sm(q.r, q.r * 0.5, d); } }
        const st = streamAt(x, z);
        if (st) {   /* the stream's channel: a flat bed 1.3 m under its water, stone quays standing straight up to the street */
            const bed = st.level - 1.3;
            if (st.d < HALF_W) { h = bed; kind = 4; } else if (st.d < QUAY) { h = bed + (h - bed) * sm(HALF_W, QUAY, st.d); kind = 4; }
        }
        return { h: gorge(x, z, h), kind };
    };
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const r = raw(X0 + i * STEP, Z0 + j * STEP); HF[j * (NX + 1) + i] = r.h; KIND[j * (NX + 1) + i] = r.kind; }
    function gridAt(fx, fz) { const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * (NX + 1) + i;
        return (HF[k] * (1 - u) + HF[k + 1] * u) * (1 - v) + (HF[k + NX + 1] * (1 - u) + HF[k + NX + 2] * u) * v; }
    function groundAt(x, z) {   /* the ground without the houses' floors (what shows round a house) */
        const fx = (x - X0) / STEP, fz = (z - Z0) / STEP;
        return fx < 0 || fz < 0 || fx >= NX || fz >= NZ ? gorge(x, z, cityGround(x, z)) : gridAt(fx, fz); }
    function heightAt(x, z) {
        if (Math.abs(x - BRIDGE.x) < 2.6 && z < BRIDGE.z0 && z > BRIDGE.z1) return BRIDGE.h;
        { const bh = bridgeAt(x, z); if (bh !== null) return bh; }   /* the stream's bridges: their decks */   // the bridge's deck (2026-12-10: walked on, no longer a wall of ground under it — the canyon shows between its piers)
        const fx = (x - X0) / STEP, fz = (z - Z0) / STEP;
        if (fx < 0 || fz < 0 || fx >= NX || fz >= NZ) return gorge(x, z, cityGround(x, z));
        let h = gridAt(fx, fz);
        const pc = padGrid.get(Math.floor(x / 16) + ',' + Math.floor(z / 16));   // inside a building: its floor (its own cell is enough — pads are small)
        if (pc) for (const p of pc) if (inQuad(p.q, x, z)) { h = p.h; break; }
        return h;
    }
    let groundC = null, groundW = null;
    // the ground mesh, coloured: cobbles in the streets, paving on the squares, earth and grass in the yards
    {
        const geo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, NX, NZ).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
        const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), way = new Float32Array(pos.count * 2).fill(-2), c = new THREE.Color();
        const QUAYC = new THREE.Color('#8c8274'), RISERC = new THREE.Color('#a09482'), GRASS = new THREE.Color('#5e7a3e'), YARD = new THREE.Color('#6a6a48'), COB = new THREE.Color('#8a8072'), PAVE = new THREE.Color('#9a958c'), ROCK = new THREE.Color('#6e6a64'), RIVERBANK = new THREE.Color('#5a554e');
        for (let k = 0; k < pos.count; k++) {
            const i = k % (NX + 1), j = Math.floor(k / (NX + 1)), x = X0 + i * STEP, z = Z0 + j * STEP, h = HF[k];
            pos.setY(k, h);
            const kind = KIND[k], n = vnoise(x * 0.4, z * 0.4);
            const slope = i > 0 && i < NX && j > 0 && j < NZ ? Math.hypot(HF[k + 1] - HF[k - 1], HF[k + NX + 1] - HF[k - NX - 1]) / (2 * STEP) : 0;
            if (kind === 4) c.copy(QUAYC).multiplyScalar(0.9 + n * 0.15);   /* the stream's quays and bed */
            else if (slope > 0.9 && insideWall(x, z, 2)) c.copy(RISERC).multiplyScalar(0.86 + ((Math.floor(h * 1.4) % 2) * 0.08) + n * 0.1);   /* a terrace's riser: stone-faced, in courses */
            else if (z < NORTH - 1) { if (!thaloriaColor(x + GC.x, z + GC.z, h + 2, () => Math.hypot(HF[j * (NX + 1) + Math.min(NX, i + 1)] - HF[j * (NX + 1) + Math.max(0, i - 1)], HF[Math.min(NZ, j + 1) * (NX + 1) + i] - HF[Math.max(0, j - 1) * (NX + 1) + i]) / (2 * STEP), c)) c.copy(h < RIVER + 2 ? RIVERBANK : GRASS).multiplyScalar(0.85 + n * 0.25); }   // the canyon's sandstone (world/thaloriaGorge.js)
            else if (insideWall(x, z, 2)) c.copy(YARD).lerp(GRASS, n);
            else c.copy(GRASS).multiplyScalar(0.9 + n * 0.2);
            if (kind !== 4 && !(slope > 0.9 && insideWall(x, z, 2) && kind !== 1 && kind !== 2)) {   /* the streets and squares over it, by the distance to their edge (pathLook.js wayLook) */
                way[k * 2] = Math.max(-2, Math.min(1.5, kind === 3 ? 0.6 : 0.2 - (nearestSeg(x, z)?.d ?? 9)));
                way[k * 2 + 1] = Math.max(-2, Math.min(1.5, Math.max(-2, ...PLAN.squares.map(q => q.r - Math.hypot(x - q.x, z - q.z)))));
            }
            col.set([c.r, c.g, c.b], k * 3);
        }
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
        {   /* (0.69) the stream's channel is its own mesh (built below, finer than this grid): the ground's triangles over it left out */
            const near = new Uint8Array(pos.count); for (let k = 0; k < pos.count; k++) { const st = streamAt(pos.getX(k), pos.getZ(k)); near[k] = st && st.d < QUAY + 0.5 ? 1 : 0; }
            const I = geo.index.array, keep = []; for (let t = 0; t < I.length; t += 3) if (!near[I[t]] && !near[I[t + 1]] && !near[I[t + 2]]) keep.push(I[t], I[t + 1], I[t + 2]);
            geo.setIndex(keep);
        }
        groundC = col; groundW = way; geo.setAttribute('aWay', new THREE.BufferAttribute(way, 2));
        const ground = new THREE.Mesh(geo, wayLook(flat(0xffffff, { vertexColors: true }), { a: '#8a8072', b: '#9a958c', ea: false, eb: false, ra: 0.4, rb: 0.3 })); ground.receiveShadow = true; ground.userData.ground = true; scene.add(ground);
    }

    // ---------- buildings: merged per material ----------
    const parts = { plasterW: [], plasterO: [], tile2: [], flowerR: [], flowerP: [], flowerY: [], flowerW: [], stone: [], ashlar: [], plaster: [], timber: [], slate: [], tile: [], window: [], door: [], dark: [], lead: [], wood: [], awningR: [], awningB: [], awningY: [], lamp: [], banner: [] };
    const tmpM = new THREE.Matrix4(), q4 = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), pv = new THREE.Vector3();
    // a box in a building's frame: (lx along its front, ly up, lz into it from its front) → world
    function box(list, B, lx, ly, lz, w, h, d, extraRy = 0) {
        const g = new THREE.BoxGeometry(w, h, d);
        const fx = Math.cos(B.a), fz = Math.sin(B.a), rx = -fz, rz = fx;   // front normal (outward = toward the street) and along-front
        const cx = B.x + rx * lx - fx * (lz - B.d / 2), cz = B.z + rz * lx - fz * (lz - B.d / 2);
        q4.setFromAxisAngle(Y, -B.a + Math.PI / 2 + extraRy);
        tmpM.compose(pv.set(cx, B.h + ly + h / 2, cz), q4, sc.set(1, 1, 1));
        g.applyMatrix4(tmpM); list.push(g);
    }
    function gableRoof(list, B, lx, ly, lz, w, d, rise, alongFront) {   // a ridge roof as a prism: ridge along the front (alongFront) or into the plot
        const g = new THREE.BufferGeometry(), hw = (alongFront ? d : w) / 2 + 0.35, hl = (alongFront ? w : d) / 2 + 0.3;
        const v = [-hw, 0, -hl, hw, 0, -hl, 0, rise, -hl, -hw, 0, hl, hw, 0, hl, 0, rise, hl];
        const idx = [0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4, 0, 1, 4, 0, 4, 3];
        g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); const ng = g.toNonIndexed(); ng.computeVertexNormals();
        const fx = Math.cos(B.a), fz = Math.sin(B.a), rx = -fz, rz = fx;
        const cx = B.x + rx * lx - fx * (lz - B.d / 2), cz = B.z + rz * lx - fz * (lz - B.d / 2);
        q4.setFromAxisAngle(Y, -B.a + Math.PI / 2 + (alongFront ? Math.PI / 2 : 0));
        tmpM.compose(pv.set(cx, B.h + ly, cz), q4, sc.set(1, 1, 1)); ng.applyMatrix4(tmpM); list.push(ng);
    }
    const padList = [];
    function footprint(B, top = null) { const q = corners(B.x, B.z, B.w, B.d, B.a); padList.push({ q, h: B.h, x: B.x, z: B.z, r: Math.hypot(B.w, B.d) / 2 }); B.coll = colliders.length; boxColl(B.x, B.z, B.w, B.d, B.a, B.h - 0.5, B.h + 40); if (top != null) roofAt(B, top); return q; }
    // (walking, a house's walls reach 40 m up: nobody hops onto a roof. The Aether Drift only meets them up to the roof it
    // sees — top: the height of the ridge over the floor — so it passes over the town; 2026-12-06, the user: "invisible
    // walls in low altitude")
    function roofAt(B, top) { for (let k = 0; k < 4; k++) colliders[B.coll + k].top = B.h + top; }
    // A house's roof is a thing you stand on (2026-12-06, the user: "I wanna be able to land on roofs"): its walls end at
    // the eaves (for walkers and the drift alike) and roofHeight() gives the gable's slope inside its walls — the open
    // world's groundAt stands you on it when you come down onto it (stream.js), and you walk or fall off its edge.
    const roofs = [], roofGrid = new Map(), RC = 8;
    function standRoof(B, eave, rise, lz0, hw, alongFront) {
        for (let k = 0; k < 4; k++) { const c = colliders[B.coll + k]; c.top = c.y1 = B.h + eave; }
        const R = { x: B.x, z: B.z, fx: Math.cos(B.a), fz: Math.sin(B.a), w: B.w, d: B.d, y: B.h + eave, rise, lz0, hw, alongFront }, rr = Math.hypot(B.w, B.d) / 2;
        roofs.push(R);
        for (let i = Math.floor((B.x - rr) / RC); i <= Math.floor((B.x + rr) / RC); i++) for (let j = Math.floor((B.z - rr) / RC); j <= Math.floor((B.z + rr) / RC); j++) { const k = i + ',' + j; if (!roofGrid.has(k)) roofGrid.set(k, []); roofGrid.get(k).push(R); }
    }
    function roofHeight(x, z) {
        const list = roofGrid.get(Math.floor(x / RC) + ',' + Math.floor(z / RC)); if (!list) return null;
        let best = null;
        for (const R of list) {
            const dx = x - R.x, dz = z - R.z, u = -dx * R.fz + dz * R.fx, lz = R.d / 2 - (dx * R.fx + dz * R.fz);
            if (Math.abs(u) > R.w / 2 + 0.05 || lz < -0.05 || lz > R.d + 0.05) continue;   /* inside its walls only (the street under the eaves stays the street) */
            const across = R.alongFront ? lz - R.lz0 : u, h = R.y + R.rise * Math.max(0, 1 - Math.abs(across) / R.hw);
            if (best === null || h > best) best = h;
        }
        return best;
    }
    // the plinth: stone down to the lowest ground under it (the hill steps under the houses)
    /* (2026-12-19, the user: "many buildings half float in the air") the lowest ground anywhere under it — its corners, its
       sides and its middle, on the ground as walked (streets cut, the terraces' risers, the stream's quays) — not its corners only */
    function plinth(B) { let lo = B.h; const fx = Math.cos(B.a), fz = Math.sin(B.a), rx = -fz, rz = fx;
        for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const u = (i / 8 - 0.5) * (B.w + 1.2), v = (j / 8 - 0.5) * (B.d + 1.2), x = B.x + rx * u + fx * v, z = B.z + rz * u + fz * v; lo = Math.min(lo, groundAt(x, z)); } if (B.h - lo > 0.2) box(parts.stone, { ...B, h: lo - 0.3 }, 0, 0, B.d / 2, B.w, B.h - lo + 0.3, B.d); }
    let lit = 0; const chimneys = [], FLOWERS = [parts.flowerR, parts.flowerP, parts.flowerY, parts.flowerW, parts.flowerR];
    for (const P of PLAN.plots) {
        const B = { x: P.x, z: P.z, w: P.w - 0.05, d: P.d, a: P.a, h: P.h };
        footprint(B); plinth(B);
        const scholars = P.quarter === 'scholars', storeys = P.storeys, FH = 2.9;
        const plaster = scholars ? null : [parts.plaster, parts.plasterW, parts.plasterO][Math.floor(rng() * 3)];   /* (0.69) warm plasters, cream to ochre */
        // ground floor: stone; upper floors: stone in the scholars' quarter, else timber-framed plaster jutting 0.35 m a floor
        box(parts.stone, B, 0, 0, B.d / 2, B.w, FH, B.d);
        for (let s = 1; s < storeys; s++) {
            const jut = scholars ? 0 : 0.35 * s;
            box(scholars ? parts.ashlar : plaster, B, 0, s * FH, (B.d + jut) / 2 - jut, B.w, FH, B.d + jut);
            if (!scholars) {   // the timber frame on the front: a sill beam, posts at the corners and the middle, a brace
                box(parts.timber, B, 0, s * FH, -jut - 0.04, B.w, 0.18, 0.12);
                for (const px of [-B.w / 2 + 0.1, -B.w / 4, 0, B.w / 4, B.w / 2 - 0.1]) box(parts.timber, B, px, s * FH, -jut - 0.04, 0.16, FH, 0.12);
                box(parts.timber, B, 0, s * FH + 2.25, -jut - 0.04, B.w, 0.14, 0.12);   /* the rail over the windows */
            }
        }
        // windows: two or three a floor (the upper ones lit at dusk), a door at the street
        const top = storeys * FH, jutTop = scholars ? 0 : 0.35 * (storeys - 1);
        for (let s = 0; s < storeys; s++) {
            const jut = scholars || s === 0 ? 0 : 0.35 * s, n = B.w > 6.8 ? 3 : 2;
            for (let k = 0; k < n; k++) { const lx = (k - (n - 1) / 2) * (B.w / n); if (s === 0 && Math.abs(lx) < 0.9) continue; box(s > 0 && (lit++ % 3 === 0) ? parts.window : parts.dark, B, lx, s * FH + 0.95, -jut - 0.06, 0.8, 1.15, 0.1);
                if (s > 0 && !scholars && rng() < 0.55) { box(parts.wood, B, lx, s * FH + 0.72, -jut - 0.2, 0.95, 0.22, 0.3); box(FLOWERS[Math.floor(rng() * FLOWERS.length)], B, lx, s * FH + 0.94, -jut - 0.2, 0.85, 0.2, 0.24); } }   /* flower boxes */
        }
        box(parts.door, B, 0, 0, -0.06, 1.1, 2.1, 0.12);
        // the roof: steep, its ridge along the street or a gable facing it; a chimney
        const alongFront = P.w > 6.8 || rng() < 0.5, rise = (alongFront ? B.d + jutTop : B.w) * 0.62;
        gableRoof(scholars ? parts.slate : rng() < 0.3 ? parts.tile2 : parts.tile, B, 0, top, (B.d - jutTop) / 2 - jutTop / 2, B.w, B.d + jutTop, rise, alongFront); standRoof(B, top, rise, (B.d - jutTop) / 2 - jutTop / 2, (alongFront ? B.d + jutTop : B.w) / 2 + 0.35, alongFront);
        { const lx = (rng() - 0.5) * B.w * 0.6, lz = B.d * (0.3 + rng() * 0.4), ch = rise * 0.8 + 0.8;
          box(parts.stone, B, lx, top + rise * 0.5, lz, 0.7, ch, 0.7);
          const fx = Math.cos(B.a), fz = Math.sin(B.a); chimneys.push([B.x - fz * lx - fx * (lz - B.d / 2), B.h + top + rise * 0.5 + ch, B.z + fx * lx - fz * (lz - B.d / 2)]); }
    }
    const padGrid = new Map();
    padList.forEach(p => { const k = Math.floor(p.x / 16) + ',' + Math.floor(p.z / 16); (padGrid.get(k) ?? padGrid.set(k, []).get(k)).push(p); });
    function padsNear(x, z) { const out = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of padGrid.get((Math.floor(x / 16) + a) + ',' + (Math.floor(z / 16) + b)) ?? []) if (Math.abs(p.x - x) < p.r && Math.abs(p.z - z) < p.r) out.push(p); return out; }

    // ---------- landmarks ----------
    const L = Object.fromEntries(PLAN.landmarks.map(l => [l.id, l]));
    const MARKET_CORE = 1.6;   /* half the market hall's stair core */
    const LB = l => ({ x: l.x, z: l.z, w: l.w, d: l.d, a: l.a, h: cityGround(l.x, l.z) });
    // the college: the library hall (long, tall windows, buttresses) on the front; three ranges round a cloister behind
    { const B = LB(L.college); footprint(B, 22); plinth(B);
      box(parts.ashlar, B, 0, 0, 7, B.w, 13, 14);   // the library hall
      for (let k = -4; k <= 4; k++) { box(parts.window, B, k * 6.4, 3.5, -0.06, 2.2, 7, 0.1); box(parts.stone, B, k * 6.4 + 3.2, 0, -0.5, 1, 11, 1.2); }
      gableRoof(parts.slate, B, 0, 13, 7, B.w, 14, 9, true);
      for (const [lx, lz, w, d] of [[-B.w / 2 + 5, 14 + 17, 10, 34], [B.w / 2 - 5, 14 + 17, 10, 34], [0, B.d - 5, B.w, 10]]) { box(parts.ashlar, B, lx, 0, lz, w, 8.5, d); gableRoof(parts.slate, B, lx, 8.5, lz, w, d, 5, w > d); }
      for (let k = -3; k <= 3; k++) box(parts.stone, B, k * 5.4, 0, 14.8, 0.9, 3.4, 0.9);   // the cloister's arcade
      box(parts.ashlar, B, B.w / 2 - 4, 0, 4, 8, 22, 8); box(parts.slate, B, B.w / 2 - 4, 22, 4, 0.1, 0.1, 0.1);   // a corner tower
      cone(parts.slate, B, B.w / 2 - 4, 22, 4, 5.5, 9, 4); }
    // the bell tower: tall, square, a little out of true (it never struck its hour correctly)
    { const B = LB(L.bell_tower); footprint(B, 41); plinth(B);
      box(parts.ashlar, B, 0, 0, 4, 8, 30, 8, 0.03); for (const s of [12, 20, 26]) box(parts.dark, B, 0, s, -0.06, 1.6, 2.6, 0.1);
      cone(parts.slate, B, 0, 30, 4, 6.4, 11, 4); }
    // the temple: a nave and a tower with a spire at the square's end
    { const B = LB(L.temple); footprint(B, 21); plinth(B);
      box(parts.ashlar, B, 0, 0, B.d / 2, B.w, 12, B.d); gableRoof(parts.slate, B, 0, 12, B.d / 2, B.w, B.d, 8, false);
      for (let k = 0; k < 5; k++) box(parts.window, B, -B.w / 2 - 0.06, 4, 6 + k * 6, 0.1, 5, 1.6);
      box(parts.ashlar, B, 0, 0, 3, 8, 26, 8); cone(parts.slate, B, 0, 26, 3, 6, 14, 4); box(parts.door, B, 0, 0, -0.06, 2.4, 4, 0.14); }
    // the market hall: open arcades below, the hall above
    // (2026-12-13, the user: "a big building on pillars that we can't go under") the arcade is open: you walk in among
    // the pillars (front, back and both ends), under beams; the stair to the hall is a stone core in the middle with the
    // door on its front (the door's prompt is there too — MARKET_CORE below). Walls only from the hall's floor up.
    { const B = LB(L.market_hall), ARC = 3.4, fx = Math.cos(B.a), fz = Math.sin(B.a), rx = -fz, rz = fx;
      const at = (lx, lz) => [B.x + rx * lx - fx * (lz - B.d / 2), B.z + rz * lx - fz * (lz - B.d / 2)];
      const pillar = (lx, lz) => { box(parts.stone, B, lx, 0, lz, 0.9, ARC, 0.9); const [x, z] = at(lx, lz); colliders.push({ x, z, r: 0.6, kind: 'wall', y0: B.h - 1, y1: B.h + ARC }); };
      const q = corners(B.x, B.z, B.w, B.d, B.a); padList.push({ q, h: B.h, x: B.x, z: B.z, r: Math.hypot(B.w, B.d) / 2 });
      B.coll = colliders.length; boxColl(B.x, B.z, B.w, B.d, B.a, B.h + ARC - 0.2, B.h + 40); roofAt(B, 13.4);
      for (let k = -3; k <= 3; k++) for (const lz of [0.5, B.d - 0.5]) pillar(k * (B.w / 7), lz);
      for (const lx of [-B.w / 2 + 0.5, B.w / 2 - 0.5]) pillar(lx, B.d / 2);
      for (let k = -3; k <= 3; k++) box(parts.timber, B, k * (B.w / 7), ARC - 0.3, B.d / 2, 0.3, 0.3, B.d - 1);   // beams across, pillar to pillar
      box(parts.stone, B, 0, 0, B.d / 2, MARKET_CORE * 2, ARC, MARKET_CORE * 2);
      boxColl(B.x, B.z, MARKET_CORE * 2, MARKET_CORE * 2, B.a, B.h - 0.5, B.h + ARC);
      box(parts.door, B, 0, 0, B.d / 2 - MARKET_CORE - 0.06, 1.4, 2.4, 0.14);
      box(parts.plaster, B, 0, ARC, B.d / 2, B.w, 4, B.d); gableRoof(parts.tile, B, 0, ARC + 4, B.d / 2, B.w, B.d, 6, true); }
    // the guild hall, the manor, the barracks, the inn: big houses of their kind
    for (const [id, mat, fl, roof] of [['guild_hall', parts.ashlar, 3, parts.slate], ['manor', parts.ashlar, 3, parts.slate], ['barracks', parts.stone, 2, parts.slate], ['inn', parts.plaster, 3, parts.tile]]) {
        const B = LB(L[id]); footprint(B, fl * 3 + 0.2 + L[id].d * 0.55); plinth(B);
        box(parts.stone, B, 0, 0, B.d / 2, B.w, 3.2, B.d); box(mat, B, 0, 3.2, B.d / 2, B.w, (fl - 1) * 3, B.d);
        for (let s = 0; s < fl; s++) for (let k = -2; k <= 2; k++) box(s && k % 2 ? parts.window : parts.dark, B, k * B.w / 5.5, s * 3 + 1, -0.06, 1, 1.3, 0.1);
        gableRoof(roof, B, 0, fl * 3 + 0.2, B.d / 2, B.w, B.d, B.d * 0.55, true); box(parts.door, B, 0, 0, -0.06, 1.6, 2.6, 0.14);
    }
    function cone(list, B, lx, ly, lz, r, h, seg) {
        const g = new THREE.ConeGeometry(r, h, seg).rotateY(Math.PI / 4);
        const fx = Math.cos(B.a), fz = Math.sin(B.a), rx = -fz, rz = fx;
        g.translate(B.x + rx * lx - fx * (lz - B.d / 2), B.h + ly + h / 2, B.z + rz * lx - fz * (lz - B.d / 2)); list.push(g);
    }

    // ---------- the stream (0.69): stone quays, its bridges, the water gates, the basin and the aqueduct ----------
    const SP = streamProfile();
    {   // the channel (0.69): across it, from its middle out — the bed, a quay wall straight up, a low parapet, the quayside
        // paving out to where the ground's grid takes over; one vertex-coloured mesh. Colliders: the parapets.
        const v = [], c = [], BEDC = new THREE.Color('#6a6458'), WALLC = new THREE.Color('#8c8274'), CAPC = new THREE.Color('#a39a8a'), PAVC = new THREE.Color('#8a8072');
        const OUT = QUAY + 4.6, quad = (a, b, cc, d, colr) => { v.push(...a, ...b, ...cc, ...a, ...cc, ...d); for (let k = 0; k < 6; k++) c.push(colr.r, colr.g, colr.b); };
        const sec = SP.map(([x, z, lv], i) => {
            const [px, pz] = SP[Math.max(0, i - 1)], [qx, qz] = SP[Math.min(SP.length - 1, i + 1)], a2 = Math.atan2(qz - pz, qx - px), nx = -Math.sin(a2), nz = Math.cos(a2);
            const wr = ringR(x, z), outside = wr.r - wr.d < -6;   /* (outside the wall: the canal — walls standing 0.7 m over the water, their outer face down into the plain) */
            const side = sd => { const at = d => [x + nx * d * sd, z + nz * d * sd], top = outside ? lv + 0.7 : Math.max(lv + 1.0, cityGround(...at(QUAY + 1.2))), far = outside ? null : cityGround(...at(OUT));
                const P2 = (d, y) => { const [ax, az] = at(d); return [ax, y, az]; };
                return outside ? { bed: P2(0, lv - 1.3), wb: P2(HALF_W, lv - 1.3), wt: P2(HALF_W, top), ct: P2(HALF_W + 0.7, top), cb: P2(HALF_W + 0.7, -0.6), far: P2(HALF_W + 0.71, -0.6), top } : { bed: P2(0, lv - 1.3), wb: P2(HALF_W, lv - 1.3), wt: P2(HALF_W, top + 0.55), ct: P2(HALF_W + 0.55, top + 0.55), cb: P2(HALF_W + 0.55, top), far: P2(OUT, far), top }; };
            return [side(1), side(-1)];
        });
        for (let i = 0; i < sec.length - 1; i++) for (const k of [0, 1]) {
            const A = sec[i][k], B2 = sec[i + 1][k], fl = k ? (p, q, r, t, col) => quad(p, t, r, q, col) : quad;   /* (each side wound to face outward) */
            fl(A.bed, B2.bed, B2.wb, A.wb, BEDC); fl(A.wb, B2.wb, B2.wt, A.wt, WALLC); fl(A.wt, B2.wt, B2.ct, A.ct, CAPC); fl(A.ct, B2.ct, B2.cb, A.cb, WALLC); fl(A.cb, B2.cb, B2.far, A.far, PAVC);
            const [ax, , az] = A.ct, [bx, , bz] = B2.ct; wallSeg(ax, az, bx, bz, Math.min(A.bed[1], B2.bed[1]) - 1, Math.max(A.top, B2.top) + 0.55, 0.35); colliders.at(-1).top = Math.max(A.top, B2.top) + 0.55;
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
        const m = new THREE.Mesh(g, flat(0xffffff, { vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; m.userData.ground = true; scene.add(m);
    }
    const streamBridgeColl = [];
    for (const Bd of BRIDGES) {   // arched stone bridges: a deck, an arch of voussoirs under it, parapets; the grand one with pillars and lanterns
        const ca = Math.cos(Bd.a), sa = Math.sin(Bd.a), st = streamAt(Bd.x, Bd.z), water = st ? st.level : Bd.h - WATER_DROP;
        const B = { x: Bd.x, z: Bd.z, w: Bd.w, d: Bd.len, a: Bd.a, h: Bd.h - 0.9 };   /* frame: lx across the deck, lz along it */
        box(parts.ashlar, B, 0, 0, B.d / 2, Bd.w, 0.9, Bd.len);
        const span = HALF_W * 2 + 1.4, rise = Math.max(1.2, Bd.h - 0.9 - water - 0.6);
        for (let k = 0; k <= 10; k++) {   /* the arch's underside: a half-round of blocks from quay to quay */
            const t = k / 10, lz = Bd.len / 2 - span / 2 + t * span, y = Math.sin(t * Math.PI) * rise;
            box(parts.stone, { ...B, h: water - 0.4 }, 0, 0, lz, Bd.w - 0.2, y + 0.6, span / 10 + 0.05);
            box(parts.ashlar, { ...B, h: water - 0.4 + y + 0.6 }, 0, 0, lz, Bd.w - 0.1, Bd.h - 0.9 - (water - 0.4 + y + 0.6), span / 10 + 0.05);
        }
        for (const sd of [-1, 1]) {
            box(parts.ashlar, B, sd * (Bd.w / 2 - 0.2), 0.9, B.d / 2, 0.4, 1.0, Bd.len);
            const px = Bd.x - sa * sd * (Bd.w / 2 - 0.2), pz = Bd.z + ca * sd * (Bd.w / 2 - 0.2);
            wallSeg(px - ca * Bd.len / 2, pz - sa * Bd.len / 2, px + ca * Bd.len / 2, pz + sa * Bd.len / 2, Bd.h - 1, Bd.h + 1.0, 0.25); colliders.at(-1).top = Bd.h + 1.0;
            if (Bd.grand) for (const e of [-1, 1]) { box(parts.ashlar, B, sd * (Bd.w / 2 - 0.2), 0, B.d / 2 + e * (Bd.len / 2 - 0.5), 0.9, 2.6, 0.9); box(parts.dark, B, sd * (Bd.w / 2 - 0.2), 2.6, B.d / 2 + e * (Bd.len / 2 - 0.5), 0.12, 1.2, 0.12); box(parts.lamp, B, sd * (Bd.w / 2 - 0.2), 3.8, B.d / 2 + e * (Bd.len / 2 - 0.5), 0.36, 0.45, 0.36); }
        }
        streamBridgeColl.push(Bd);
    }
    const waterGates = [];   // where the stream passes the wall: no wall there, an arch over the water
    for (const [gx, gz] of [STREAM[0], ...STREAM]) { const w = ringR(gx, gz); if (Math.abs(w.r - w.d) < 2.5 && !waterGates.some(g => Math.hypot(g[0] - gx, g[1] - gz) < 10)) waterGates.push([gx, gz]); }
    // the basin under the north wall (the aqueduct's end, the stream's head): a stone cistern brimming over
    const [s0x, s0z, s0l] = SP[0] ?? [66, -40, 30], BASIN = { x: s0x, z: s0z - 5, w: 14, d: 10, a: -Math.PI / 2, h: s0l - 1.6 };
    box(parts.ashlar, BASIN, 0, 0, BASIN.d / 2, BASIN.w, 2.4, BASIN.d);
    // the aqueduct (2026-12-18: the stream's water, from a spring high in the north range, carried over the canyon on
    // two tiers of arches into the basin): a stone channel on piers every 8 m, the lower tier's arches across the canyon
    const AQ_KEYS = [[-180, -282], [-110, -222], [-30, -176], [36, -146], [60, -104], [s0x, s0z - 9]], AQ_TOP = [44, 43.2, 42.4, 41.6, 40.8, s0l + 1.2];
    const aqPts = []; for (let i = 0; i < AQ_KEYS.length - 1; i++) { const [ax, az] = AQ_KEYS[i], [bx, bz] = AQ_KEYS[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 8)); for (let k = 0; k < n; k++) aqPts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n, AQ_TOP[i] + (AQ_TOP[i + 1] - AQ_TOP[i]) * k / n]); } aqPts.push([AQ_KEYS.at(-1)[0], AQ_KEYS.at(-1)[1], AQ_TOP.at(-1)]);
    const aqWater = [];
    for (let i = 0; i < aqPts.length - 1; i++) {
        const [ax, az, ay] = aqPts[i], [bx, bz, by] = aqPts[i + 1], L2 = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax);
        const B = { x: (ax + bx) / 2, z: (az + bz) / 2, w: 2.6, d: L2 + 0.05, a: ang, h: (ay + by) / 2 - 2.2 };
        box(parts.ashlar, B, 0, 0, B.d / 2, 2.6, 1.0, B.d);   /* the channel's floor and walls */
        for (const sd of [-1, 1]) box(parts.ashlar, B, sd * 1.1, 1.0, B.d / 2, 0.4, 1.0, B.d);
        aqWater.push([ax, az, ay - 1.25, bx, bz, by - 1.25]);
        const Bp = { x: ax, z: az, w: 2.4, d: 2.2, a: ang, h: -12 };   /* a pier down to the bedrock, and its arch's springing */
        const pierTop = ay - 2.2, deep = pierTop > 20 && az > -128 && az < -52;   /* (across the canyon: tall, a second tier of arches halfway) */
        box(parts.stone, Bp, 0, 0, 1.1, 2.4, pierTop + 12, 2.2);
        const arch = (top, rise, mat) => { for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8, y = top - rise + Math.sin(t * Math.PI) * rise; box(mat, { ...B, h: y }, 0, 0, B.d * (k / 8) + B.d / 16, 2.4, top - y, B.d / 8 + 0.04); } };   /* a half-round arch from this pier to the next: its spandrels filled up to the deck */
        arch(pierTop, Math.min(L2 * 0.5, Math.max(1, pierTop + 2)), parts.ashlar);
        if (deep) { const mid = pierTop * 0.5; box(parts.stone, { ...B, h: mid - 0.4 }, 0, 0, B.d / 2, 2.8, 0.8, B.d); arch(mid - 0.4, Math.min(L2 * 0.5, 4), parts.stone); }
        if (az > -126) colliders.push({ x: ax, z: az, r: 1.4, kind: 'wall', y0: -14, y1: pierTop });
    }

    // ---------- the wall, its towers and gatehouses ----------
    const WH = 8.5, gateNear = (x, z) => Object.values(PLAN.gates).some(g => Math.hypot(g.x - x, g.z - z) < 6);
    const wall = PLAN.wall;
    for (let i = 0; i < wall.length; i++) {
        const [ax, az] = wall[i], [bx, bz] = wall[(i + 1) % wall.length], mx = (ax + bx) / 2, mz = (az + bz) / 2;
        if (gateNear(mx, mz)) continue;
        if (waterGates.some(g => Math.hypot(g[0] - mx, g[1] - mz) < 7)) { const L3 = Math.hypot(bx - ax, bz - az), h3 = Math.min(cityGround(ax, az), cityGround(bx, bz)) - 1.5; box(parts.stone, { x: mx, z: mz, w: L3 + 0.3, d: 2.4, a: Math.atan2(bz - az, bx - ax) - Math.PI / 2, h: h3 + 4.5 }, 0, 0, 1.2, L3 + 0.3, WH - 3, 2.4); continue; }   /* a water gate: the wall arches over the stream */
        const L2 = Math.hypot(bx - ax, bz - az), h = Math.min(cityGround(ax, az), cityGround(bx, bz), mz < NORTH + 4 ? 99 : 99) - 1.5;
        const B = { x: mx, z: mz, w: L2 + 0.3, d: 2.4, a: Math.atan2(bz - az, bx - ax) - Math.PI / 2, h };
        box(parts.stone, B, 0, 0, 1.2, B.w, WH + 1.5, 2.4);
        for (let k = 0; k < Math.floor(L2 / 1.6); k++) box(parts.stone, B, -L2 / 2 + 0.8 + k * 1.6, WH + 1.5, 0.3, 0.8, 1, 0.6);   // the merlons
        wallSeg(ax, az, bx, bz, h - 1, h + WH + 3, 1.2); colliders.at(-1).top = h + WH + 2.5;
    }
    for (const [tx, tz] of PLAN.towers) {
        if (waterGates.some(g => Math.hypot(g[0] - tx, g[1] - tz) < 9)) continue;
        const h = cityGround(tx, tz) - 1.5, g = new THREE.CylinderGeometry(4, 4.4, WH + 6, 10).translate(tx, h + (WH + 6) / 2, tz); parts.stone.push(g);
        parts.slate.push(new THREE.ConeGeometry(4.8, 6, 10).translate(tx, h + WH + 9, tz));
        colliders.push({ x: tx, z: tz, r: 4.2, kind: 'wall', y0: h - 1, y1: h + WH + 12, top: h + WH + 8 });
    }
    for (const [k, gt] of Object.entries(PLAN.gates)) {   // a gatehouse: two round towers and the arch's lintel between them
        const a = gt.a, tx = -Math.sin(a), tz = Math.cos(a), h = cityGround(gt.x, gt.z) - 1;
        for (const s of [-1, 1]) { const x = gt.x + tx * 5.2 * s, z = gt.z + tz * 5.2 * s; parts.stone.push(new THREE.CylinderGeometry(3.4, 3.8, WH + 8, 10).translate(x, h + (WH + 8) / 2, z)); parts.slate.push(new THREE.ConeGeometry(4, 6, 10).translate(x, h + WH + 11, z)); colliders.push({ x, z, r: 3.6, kind: 'wall', y0: h - 1, y1: h + 30, top: h + WH + 14 }); }
        const B = { x: gt.x, z: gt.z, w: 7.5, d: 3, a, h: h + 5.5 }; box(parts.stone, B, 0, 0, 1.5, 7.5, WH - 3, 3);   // the lintel over the gateway
    }
    // the high bridge over the gorge: a deck on three arches, parapets
    { const B = { x: BRIDGE.x, z: (BRIDGE.z0 + BRIDGE.z1) / 2, w: 5, d: BRIDGE.z0 - BRIDGE.z1, a: Math.PI / 2, h: BRIDGE.h - 1.2 };
      box(parts.stone, B, 0, 0, B.d / 2, 5, 1.2, B.d);
      for (const s of [-1, 1]) box(parts.stone, B, s * 2.35, 1.2, B.d / 2, 0.3, 1.1, B.d);
      for (const t of [0.14, 0.32, 0.5, 0.68, 0.86]) box(parts.stone, { ...B, h: RIVER - 1 }, 0, 0, B.d * t, 3.4, BRIDGE.h - 1.2 - RIVER + 1, 2.6);
      wallSeg(BRIDGE.x - 2.5, BRIDGE.z0, BRIDGE.x - 2.5, BRIDGE.z1, BRIDGE.h - 1, BRIDGE.h + 9, 0.2); colliders.at(-1).top = BRIDGE.h + 1.2; wallSeg(BRIDGE.x + 2.5, BRIDGE.z0, BRIDGE.x + 2.5, BRIDGE.z1, BRIDGE.h - 1, BRIDGE.h + 9, 0.2); colliders.at(-1).top = BRIDGE.h + 1.2;   // (taller than any hop: nobody goes over the side)
      for (const z of [BRIDGE.z0, BRIDGE.z1]) for (const s of [-1, 1]) wallSeg(BRIDGE.x + s * 2.5, z, BRIDGE.x + s * 17, z + (z === BRIDGE.z0 ? 1.5 : -1.5), BRIDGE.h - 12, BRIDGE.h + 9, 0.4), colliders.at(-1).top = BRIDGE.h - 11; }   // the gorge's rim by the bridge ends: no stepping off beside it

    // ---------- T4: the street's life ----------
    const at = (x, z) => ({ x, z, w: 1, d: 1, a: 0, h: heightAt(x, z) });
    const put = (list, x, z, w, h, d, y = 0, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, heightAt(x, z) + y + h / 2, z); list.push(g); };
    const cyl = (list, x, z, r, h, y = 0, seg = 8) => { const g = new THREE.CylinderGeometry(r, r, h, seg); g.translate(x, heightAt(x, z) + y + h / 2, z); list.push(g); };
    // stairs: stone steps on the steep stretches of the lanes
    for (const sg of SEGS) {
        if (!sg.stair) continue;
        const L = Math.hypot(sg.bx - sg.ax, sg.bz - sg.az), ry = -Math.atan2(sg.bz - sg.az, sg.bx - sg.ax);
        for (let d = 0.3; d < L; d += 0.6) { const x = sg.ax + (sg.bx - sg.ax) * d / L, z = sg.az + (sg.bz - sg.az) * d / L; put(parts.stone, x, z, 0.62, 0.22, sg.w * 0.9, -0.12, ry); }
    }
    // the market: stalls round the square (posts, a counter, a striped awning), crates and barrels; a well in every small square
    const AW = [parts.awningR, parts.awningB, parts.awningY];
    for (const q of PLAN.squares) {
        const n = q.name === 'market' ? 10 : 0;
        for (let k = 0; k < n; k++) {
            const a = k / n * Math.PI * 2 + 0.3, r = q.r - 4, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, ry = -a + Math.PI / 2;
            if (Math.hypot(x - L.market_hall.x, z - L.market_hall.z) < 16) continue;
            for (const [dx, dz] of [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]]) { const c = Math.cos(-ry), s2 = Math.sin(-ry); put(parts.wood, x + dx * c - dz * s2, z + dx * s2 + dz * c, 0.12, 2.3, 0.12); }
            put(parts.wood, x, z, 2.8, 0.9, 1.0, 0, ry);
            put(AW[k % 3], x, z, 3.0, 0.08, 2.2, 2.3, ry);
            for (let b = 0; b < 3; b++) { const bx = x + Math.cos(a + 0.4 + b * 0.25) * 2.2, bz = z + Math.sin(a + 0.4 + b * 0.25) * 2.2; b % 2 ? cyl(parts.wood, bx, bz, 0.32, 0.8) : put(parts.wood, bx, bz, 0.6, 0.55, 0.6, 0, a); }
            colliders.push({ x, z, r: 1.6, kind: 'wall', y0: heightAt(x, z) - 1, y1: heightAt(x, z) + 2.4 });
        }
        if (q.name !== 'college') {   // a well: a stone ring, two posts, a little roof
            const x = q.x + (q.name === 'market' ? 9 : 0), z = q.z + (q.name === 'market' ? -9 : 0);
            cyl(parts.stone, x, z, 1.1, 0.9, 0, 10); cyl(parts.dark, x, z, 0.8, 0.92, 0.01, 10);
            put(parts.wood, x - 1, z, 0.14, 2.2, 0.14); put(parts.wood, x + 1, z, 0.14, 2.2, 0.14); put(parts.slate, x, z, 2.6, 0.12, 1.6, 2.2);
            colliders.push({ x, z, r: 1.2, kind: 'wall', y0: heightAt(x, z) - 1, y1: heightAt(x, z) + 2.3 });
        }
    }
    // lanterns along the high streets and the main streets (their glass lit at dusk)
    for (const st2 of PLAN.streets) {
        if (st2.kind !== 'high' && st2.kind !== 'main') continue;
        const p = st2.pts;
        for (let i = 2; i < p.length - 1; i += 4) {
            const [ax, az] = p[i], [bx, bz] = p[i + 1], L2 = Math.hypot(bx - ax, bz - az) || 1, side = i % 8 < 4 ? 1 : -1;
            const x = ax - (bz - az) / L2 * (st2.w / 2 + 0.4) * side, z = az + (bx - ax) / L2 * (st2.w / 2 + 0.4) * side;
            if (padsNear(x, z).some(pp => inQuad(pp.q, x, z))) continue;
            put(parts.dark, x, z, 0.12, 3.2, 0.12); put(parts.lamp, x, z, 0.32, 0.42, 0.32, 3.2); put(parts.dark, x, z, 0.42, 0.08, 0.42, 3.62);
        }
    }
    // the shopfronts (0.69 R5, the user's picture: the bakery's striped awning, the produce stand): striped awnings over
    // doors round the market and in the crafts' and gate quarters, a stand of produce under some; hanging signs on
    // brackets — the bakery's loaf, the inn's tankard, the smith's anvil
    const STRIPE = [[parts.awningR, parts.plasterW], [parts.awningB, parts.plasterW], [parts.awningY, parts.awningR]], PRODUCE = [parts.flowerR, parts.flowerY, parts.awningR, parts.flowerP];
    const hangSign = (x, z, fx, fz, y0, emblem, ec) => {   /* a bracket from the wall at (x, z) facing (fx, fz), a board hanging from it, an emblem on the board */
        const ry = Math.atan2(fx, fz), px = -fz, pz = fx, bx = x + fx * 0.8, bz = z + fz * 0.8;
        put(parts.dark, x + fx * 0.45, z + fz * 0.45, 0.08, 0.08, 1.0, y0, ry);
        put(parts.dark, x + fx * 0.15, z + fz * 0.15, 0.06, 0.5, 0.06, y0 - 0.45, ry);
        put(parts.wood, bx, bz, 0.06, 0.7, 0.9, y0 - 0.85, ry + Math.PI / 2 * 0);
        const [w, h, d, dy] = emblem; put(ec, bx + px * 0.04, bz + pz * 0.04, d, h, w, y0 - 0.85 + dy, ry); put(ec, bx - px * 0.04, bz - pz * 0.04, d, h, w, y0 - 0.85 + dy, ry);
    };
    {   const mk = PLAN.squares[0], shops = PLAN.plots.filter(P => !P.interior && (P.quarter === 'market' || P.quarter === 'crafts' || P.quarter === 'gate') && Math.hypot(P.x - mk.x, P.z - mk.z) < 120)
            .sort((A, B) => Math.hypot(A.x - mk.x, A.z - mk.z) - Math.hypot(B.x - mk.x, B.z - mk.z));
        let bakery = null;
        shops.forEach((P, k) => {
            if (k % 3) return;
            const fx = Math.cos(P.a), fz = Math.sin(P.a), dx = P.x + fx * P.d / 2, dz = P.z + fz * P.d / 2, px = -fz, pz = fx, ry = Math.atan2(fx, fz), W = Math.min(P.w - 1.2, 4.2), [c1, c2] = STRIPE[(k / 3) % 3];
            if (streamAt(dx + fx * 1.5, dz + fz * 1.5)?.d < QUAY + 1) return;
            const n = 6; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5, x = dx + fx * 0.75 + px * u * W, z = dz + fz * 0.75 + pz * u * W, g = new THREE.BoxGeometry(W / n + 0.01, 0.06, 1.6); g.rotateX(0.32); g.rotateY(ry); g.translate(x, P.h + 2.55, z); (i % 2 ? c2 : c1).push(g); }
            if (!bakery) { bakery = P; hangSign(dx + px * (W / 2 + 0.4), dz + pz * (W / 2 + 0.4), fx, fz, P.h + 3.3 - heightAt(dx, dz), [0.55, 0.22, 0.14, 0.0], parts.awningY); return; }   /* (the bakery: its loaf) */
            if ((k / 3) % 2 === 1) {   /* a produce stand under the awning: a table, crates heaped with fruit and greens */
                const sx = dx + fx * 1.0, sz = dz + fz * 1.0; put(parts.wood, sx, sz, 0.8, 0.75, W * 0.7, 0, ry + Math.PI / 2 * 0);
                for (let c = 0; c < 3; c++) { const u = (c - 1) * W * 0.22, x = sx + px * u, z = sz + pz * u; put(parts.wood, x, z, 0.55, 0.2, 0.55 * 1, 0.75, ry); put(PRODUCE[(k + c) % PRODUCE.length], x, z, 0.45, 0.14, 0.45, 0.95, ry); }
                colliders.push({ x: sx, z: sz, r: 0.9, kind: 'wall', y0: heightAt(sx, sz) - 1, y1: heightAt(sx, sz) + 1.2 });
            }
        });
        const inn = L.inn; if (inn) { const fx = Math.cos(inn.a + Math.PI), fz = Math.sin(inn.a + Math.PI), x = inn.x + fx * (inn.d / 2) + -fz * 4, z = inn.z + fz * (inn.d / 2) + fx * 4; hangSign(x, z, fx, fz, 3.6, [0.3, 0.38, 0.14, 0.02], parts.awningY); }   /* (the inn: a tankard) */
        { const x = mk.x - 8 - 3.2, z = mk.z - 10.5 - 2.6; put(parts.dark, x, z, 0.14, 3.6, 0.14); hangSign(x, z, 0, -1, 3.4, [0.5, 0.2, 0.14, 0.05], parts.dark); }   /* (the smith: an anvil, on a post by the forge) */
    }
    // banners on the gatehouses (the city's colours: blue and silver)
    for (const gt of Object.values(PLAN.gates)) {
        const tx = -Math.sin(gt.a), tz = Math.cos(gt.a), h = cityGround(gt.x, gt.z) - 1;
        for (const sgn of [-1, 1]) { const x = gt.x + tx * 5.2 * sgn - Math.cos(gt.a) * 3.6, z = gt.z + tz * 5.2 * sgn - Math.sin(gt.a) * 3.6; const g = new THREE.BoxGeometry(1.4, 4, 0.06); g.rotateY(-gt.a + Math.PI / 2); g.translate(x, h + WH + 1, z); parts.banner.push(g); }
    }

    // ---------- waterfalls pouring off the Citadel's cliff into the gorge (as on the old painting), foam where they land ----------
    const fallTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, 64, 256);
        for (let i = 0; i < 70; i++) { const x = (i * 37) % 64, w = 1 + (i % 3), y = (i * 53) % 256, l = 40 + (i * 29) % 120; g.fillStyle = `rgba(255,255,255,${0.5 + (i % 5) * 0.1})`; g.fillRect(x, y, w, l); g.fillRect(x, y - 256, w, l); }
        const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t; })();
    const fallMat = new THREE.MeshStandardMaterial({ color: 0xf0f8fc, map: fallTex, alphaMap: fallTex, emissive: 0xa8d0dc, emissiveIntensity: 0.35, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });   // streaks of falling water, scrolling (a soft glow, not a white panel at night)
    const foamMat = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.7, depthWrite: false });
    const falls = [];
    for (const [dx, w] of []) {   /* (2026-12-10: the falls now pour off the Citadel's headland — eldoria.js) */
        const x = BRIDGE.x + dx, zc = NORTH - GW + 2.5, top = CIT_H + 0.5, H = top - RIVER;
        const f2 = new THREE.Mesh(new THREE.PlaneGeometry(w, H, 1, 6), fallMat); f2.position.set(x, RIVER + H / 2, zc); f2.rotation.x = -0.1; f2.userData.fall = { w }; f2.userData.dynamic = true; scene.add(f2);
        const foam = new THREE.Mesh(new THREE.CircleGeometry(w * 0.9, 12).rotateX(-Math.PI / 2), foamMat); foam.position.set(x, RIVER + 4.2, zc + 3); foam.userData.foamOf = f2; foam.userData.dynamic = true; scene.add(foam); falls.push(foam);
    }

    // the stream's water (0.69): a turquoise ribbon on each terrace's reach, streaks scrolling downstream; a fall wherever
    // it drops off a terrace (the same streaked sheet as the old cliff falls), foam where it lands; the aqueduct's water
    const flowTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.fillStyle = 'rgb(196,222,222)'; g.fillRect(0, 0, 64, 128);
        for (let i = 0; i < 46; i++) { const x = (i * 23) % 64, y = (i * 41) % 128, l = 6 + (i * 13) % 22; g.fillStyle = `rgba(255,255,255,${0.35 + (i % 4) * 0.15})`; g.fillRect(x, y, 1 + (i % 2), l); g.fillRect(x, y - 128, 1 + (i % 2), l); }
        const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
    const streamMat = new THREE.MeshStandardMaterial({ color: 0x3fc4c0, map: flowTex, emissive: 0x0a3a3c, emissiveIntensity: 0.4, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide });
    {   const v = [], uv = [], idx = []; let acc = 0;
        const ribbon = (pts, half) => {
            const base = v.length / 3;
            pts.forEach(([x, z, y], i) => {
                const [px, pz] = pts[Math.max(0, i - 1)], [qx, qz] = pts[Math.min(pts.length - 1, i + 1)], a2 = Math.atan2(qz - pz, qx - px), nx = -Math.sin(a2), nz = Math.cos(a2);
                if (i) acc += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
                v.push(x - nx * half, y, z - nz * half, x + nx * half, y, z + nz * half); uv.push(0, acc / 12, 1, acc / 12);
                if (i) { const k = base + i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
            });
        };
        let run = [];
        for (let i = 0; i < SP.length; i++) {   /* a reach: until the surface drops more than a metre (a fall) */
            if (run.length && run.at(-1)[2] - SP[i][2] > 1) { ribbon(run, HALF_W + 0.2); run = []; }
            run.push(SP[i]);
        }
        if (run.length > 1) ribbon(run, HALF_W + 0.2);
        const aq = aqWater.flatMap(([ax, az, ay, bx, bz, by], i) => i ? [[bx, bz, by]] : [[ax, az, ay], [bx, bz, by]]); acc = 0; ribbon(aq, 0.85);
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
        const m = new THREE.Mesh(g, streamMat); m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
    }
    {   const fg = [], og = [], o = new THREE.Object3D();   /* (every fall's sheet in one mesh, every foam in another: two draws) */
        for (let i = 1; i < SP.length; i++) {
            const drop = SP[i - 1][2] - SP[i][2]; if (drop <= 1) continue;
            const [ax, az] = SP[i - 1], [bx, bz, bot] = SP[i], x = (ax + bx) / 2, z = (az + bz) / 2, ang = Math.atan2(bz - az, bx - ax), w = HALF_W * 2;
            o.position.set(x, bot + drop / 2, z); o.rotation.set(0, -ang + Math.PI / 2, 0); o.rotateX(-0.12); o.updateMatrix(); fg.push(new THREE.PlaneGeometry(w, drop + 0.4, 1, 4).applyMatrix4(o.matrix));
            og.push(new THREE.CircleGeometry(w * 0.6, 12).rotateX(-Math.PI / 2).translate(bx + Math.cos(ang) * 2, bot + 0.06, bz + Math.sin(ang) * 2));
        }
        if (fg.length) { const f2 = new THREE.Mesh(mergeGeometries(fg), fallMat); f2.userData.dynamic = true; scene.add(f2); const foam = new THREE.Mesh(mergeGeometries(og), foamMat); foam.userData.dynamic = true; scene.add(foam); falls.push(foam); }
    }
    {   const f2 = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 1.6, 1.8, 1, 2), fallMat);   /* the basin brimming over into the stream */
        f2.position.set(s0x, s0l + 0.5, s0z - 0.2); f2.userData.dynamic = true; scene.add(f2); }

    // the materials (windows warm at dusk), and the merged meshes
    const M = {
        stone: flat(0x8a8272), ashlar: flat(0xa8a090), plaster: flat(0xe4dcc6), plasterW: flat(0xe8d6ac), plasterO: flat(0xd8b88a), timber: flat(0x4a3424), slate: flat(0x5e6874), tile: flat(0xb4552e), tile2: flat(0xc26a3a),
        flowerR: flat(0xd8343a), flowerP: flat(0xe070b0), flowerY: flat(0xf0c040), flowerW: flat(0xf2eee0),
        window: new THREE.MeshStandardMaterial({ color: 0x2a2a30, emissive: 0xffb050, emissiveIntensity: 0, flatShading: true }), dark: flat(0x26262c), door: flat(0x4a3020), lead: flat(0x5a6068),
        wood: flat(0x6a4a2c), awningR: flat(0xa83a2a), awningB: flat(0x3a5a8a), awningY: flat(0xc8a040), banner: flat(0x2a4a8a),
        lamp: new THREE.MeshStandardMaterial({ color: 0x3a3428, emissive: 0xffc070, emissiveIntensity: 0, flatShading: true }),
    };
    // Merged for the phone: every plain colour into one vertex-coloured mesh per 80 m block (the camera and the shadow
    // pass skip the blocks they cannot see; one draw each), the glowing parts (windows, lanterns) their own per block.
    const CHUNK = 80, chunks = new Map(), col = new THREE.Color();
    for (const [k, list] of Object.entries(parts)) {
        const glow = k === 'window' || k === 'lamp';
        for (const x of list) {
            const n = x.index ? x.toNonIndexed() : x;
            for (const a of Object.keys(n.attributes)) if (a !== 'position' && a !== 'normal') n.deleteAttribute(a);
            if (!n.attributes.normal) n.computeVertexNormals();
            if (!glow) { col.copy(M[k].color); const cs = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < cs.length; i += 3) { cs[i] = col.r; cs[i + 1] = col.g; cs[i + 2] = col.b; } n.setAttribute('color', new THREE.BufferAttribute(cs, 3)); }
            n.computeBoundingSphere(); const c = n.boundingSphere.center;
            const key = `${Math.floor(c.x / CHUNK)},${Math.floor(c.z / CHUNK)}:${glow ? k : 'plain'}`;
            (chunks.get(key) ?? chunks.set(key, []).get(key)).push(n);
        }
    }
    const plainMat = flat(0xffffff, { vertexColors: true });
    for (const [key, list] of chunks) {
        const kind = key.split(':')[1], g = mergeGeometries(list, false); list.forEach(x => x.dispose());
        const m = new THREE.Mesh(g, kind === 'plain' ? plainMat : M[kind]); m.castShadow = kind === 'plain'; m.receiveShadow = true; scene.add(m);
    }

    // ---------- trees: in the yards behind the houses, the cloister, the manor's garden ----------
    const CROWN_MED = mergeGeometries([new THREE.IcosahedronGeometry(1.9, 1).translate(0, 3.8, 0), new THREE.IcosahedronGeometry(1.2, 0).translate(0.9, 3.2, 0.4)].map(g => { g.deleteAttribute('uv'); return g; }));   // a yard tree's crown: a third of the forest one's triangles
    { const K = treeKinds(), pts = [];
      for (let k = 0; k < 2600 && pts.length < 170; k++) {
          const x = -175 + rng() * 350, z = -40 + rng() * 290;
          if (!insideWall(x, z, 6)) continue;
          const n = nearestSeg(x, z); if ((n && n.d < 3) || streamAt(x, z)) continue;
          if (padsNear(x, z).some(p => inQuad(p.q, x, z) || Math.hypot(p.x - x, p.z - z) < p.r * 0.6)) continue;
          if (PLAN.squares.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 2)) continue;
          pts.push([x, z, heightAt(x, z), 0.55 + rng() * 0.35, rng() * 6.28]);
      }
      for (const part of ['trunk', 'crown']) {
          const im = new THREE.InstancedMesh((quality.treeDetail ?? 2) === 0 ? (part === 'crown' ? treeLods().MID.broad : treeLods().LO_TRUNK.broad) : part === 'crown' ? CROWN_MED : K.broad[part], flat(part === 'trunk' ? K.broad.trunkColor : 0xffffff), pts.length), c = new THREE.Color();
          pts.forEach(([x, z, h, s, r], i) => { q4.setFromAxisAngle(Y, r); { const f = treeForm(x, z, 'broad'); sc.set(s * f.w, s * f.h, s * f.w); } tmpM.compose(pv.set(x, h - 0.1, z), q4, sc); im.setMatrixAt(i, tmpM); if (part === 'crown') im.setColorAt(i, c.setHSL(0.27 + rng() * 0.04, 0.42, 0.27 + rng() * 0.06)); });
          im.castShadow = true; if (part === 'crown') im.userData.crownOf = 'broad'; scene.add(im);
      }
      pts.forEach(([x, z, h, s]) => colliders.push({ x, z, r: 0.3, kind: 'wall', y0: h - 0.5, y1: h + 5 * s })); }

    // ---------- doors, arrivals, the map ----------
    const triggers = [], spawns = {}, stations = [];
    const DOOR = Object.fromEntries((DOORS.thaloria ?? []).map(d => [d.interior, d]));
    const doorOf = (x, z, a, h, id, label) => {
        const fx = Math.cos(a), fz = Math.sin(a), open = INTERIOR_IDS.has(id);
        label = DOOR[id]?.label ?? label;
        triggers.push({ x: x - fx * 0.2, z: z - fz * 0.2, r: 1.2, label: open ? label : `${label} — locked`, to: open ? id : null, spawn: 'enter' });
        spawns[`door:${id}`] = { x: x - fx * 2.2, z: z - fz * 2.2, facing: Math.atan2(-fx, -fz) };
    };
    const NAMES = { thaloria_inn: 'Enter the Inn', thaloria_temple: 'The temple', thaloria_bell_tower: 'Enter the Bell Tower', thaloria_guild_hall: "The Archivist's Guild", thaloria_barracks: 'The barracks', thaloria_market_hall: 'The market hall', thaloria_manor: 'The manor', thaloria_smithy: 'The smithy', thaloria_alchemist: "The alchemist's", thaloria_house_noble_a: 'A fine house', thaloria_house_market_a: 'A house', thaloria_house_low_a: 'A house', thaloria_house_low_c: 'A house', thaloria_house_low_e: 'A house', thaloria_house_teal: 'A house', thaloria_house_noble_c: 'A fine house' };
    for (const P of PLAN.plots) if (P.interior) { const fx = Math.cos(P.a), fz = Math.sin(P.a); doorOf(P.x + fx * P.d / 2, P.z + fz * P.d / 2, P.a + Math.PI, P.h, P.interior, NAMES[P.interior] ?? 'A house'); }
    for (const l of PLAN.landmarks) if (l.interior) { const fx = Math.cos(l.a + Math.PI), fz = Math.sin(l.a + Math.PI), out = l.id === 'market_hall' ? MARKET_CORE + 0.06 : l.d / 2; doorOf(l.x - fx * out, l.z - fz * out, l.a + Math.PI, cityGround(l.x, l.z), l.interior, NAMES[l.interior] ?? l.id); }
    const sp = g => { const gt = PLAN.gates[g], ix = -Math.cos(gt.a) * 8, iz = -Math.sin(gt.a) * 8; return { x: gt.x + ix, z: gt.z + iz, facing: Math.atan2(ix, iz) }; };
    Object.assign(spawns, { start: { x: PLAN.squares[0].x + 6, z: PLAN.squares[0].z + 18, facing: Math.PI }, east_gate: sp('east'), south_gate: sp('south'), west_gate: sp('west'), north_gate: sp('north'), market: { x: PLAN.squares[0].x, z: PLAN.squares[0].z + 16, facing: Math.PI } });
    spawns.from_glade = spawns.west_gate; spawns.from_east_road = spawns.east_gate; spawns.from_lower = spawns.south_gate; spawns.from_citadel = spawns.north_gate;

    // ---------- the market's furniture: the bounty board, the hearth and the alchemy table; the Lookout on the bridge ----------
    const mk = PLAN.squares[0], mh = cityGround(mk.x, mk.z);
    { const x = mk.x + 14, z = mk.z + 10, board = new THREE.Group(), wood = flat(0x6a4a2a), dark = flat(0x3a2818);
      for (const sx of [-0.85, 0.85]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 0.14), dark); post.position.set(sx, 1.15, 0); post.castShadow = true; board.add(post); }
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.1, 0.08), wood); panel.position.y = 1.55; board.add(panel);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.5), dark); roof.position.set(0, 2.2, 0.05); roof.rotation.x = -0.25; board.add(roof);
      [[-0.6, 1.75, 0.1], [-0.1, 1.6, -0.06], [0.45, 1.78, 0.08], [0.6, 1.3, -0.1]].forEach(([px, py, r]) => { const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.34), flat(0xe8dcc0)); sh.position.set(px, py, 0.05); sh.rotation.z = r; board.add(sh); });
      board.position.set(x, heightAt(x, z), z); board.rotation.y = Math.atan2(mk.x - x, mk.z - z); scene.add(board);
      colliders.push({ x, z, r: 0.9, kind: 'wall', y0: heightAt(x, z) - 1, y1: heightAt(x, z) + 2.5 });
      const bb = (thaloriaMap.default.spawns.bountyBoards ?? [])[0];
      stations.push({ mode: 'board', key: BOUNTIES.boardIdFor('thaloria'), region: bb?.region ?? 'thaloria', place: 'Thaloria', pos: new THREE.Vector3(x + (mk.x - x) * 0.06, heightAt(x, z), z + (mk.z - z) * 0.06) }); }
    for (const [type, dx, dz] of [['hearth', -12, 12], ['alchemy', -15, 6]]) stations.push({ mode: type, pos: new THREE.Vector3(mk.x + dx, heightAt(mk.x + dx, mk.z + dz), mk.z + dz) });
    // the crafters' row (0.63 S5, Trades): in the open band south of the market hall (it spans ±13 m east–west, ±6 m
    // north–south) the tanning rack, the forge and anvil, the loom, the jeweller's bench; a workbench north; each faces the hall
    for (const [kind, mode, dx, dz, r] of [['forge', 'forge', -8, -10.5, 1.0], ['anvil', 'forge', -5.3, -11.6, 0.6], ['tanning', 'tanning', -13.5, -9.5, 1.0], ['loom', 'loom', -1, -12.5, 0.9], ['jeweller', 'jeweller', 3.6, -12.5, 0.8], ['workbench', 'workbench', 5, 11, 1.0]]) {
        const x = mk.x + dx, z = mk.z + dz, y = heightAt(x, z), m = buildCraftStation(kind), ry = Math.atan2(-dx, -dz);
        m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
        colliders.push({ x, z, r, kind: 'wall', y0: y - 1, y1: y + 2.2 });
        if (kind !== 'anvil') stations.push({ mode, pos: new THREE.Vector3(x + Math.sin(ry) * 1.1, y, z + Math.cos(ry) * 1.1) });
    }
    stations.push({ mode: 'sign', text: 'THE LOOKOUT. From the bridge the Citadel stands as it does on the old painting: across the gorge, the river white beneath it, the peaks behind. Painters come at sunset. Scholars come to argue about which window is the Archive.', pos: new THREE.Vector3(BRIDGE.x + 1.6, BRIDGE.h, BRIDGE.z0 - 6) });

    // ---------- the townsfolk: their old schedules, their spots moved into the new city ----------
    // Anchors: each old door / square / gate (amo's tiles) and its counterpart here; between them a smooth warp; a spot
    // that lands inside a house steps out to the nearest street.
    const old = (tx, ty) => [tx - 64 + 0.5, ty - 56 + 0.5 + 1];
    const anchors = [];
    for (const d of DOORS.thaloria ?? []) { const s2 = spawns[`door:${d.interior}`]; if (s2) anchors.push([old(d.x, d.y), [s2.x, s2.z]]); }
    const G = PLAN.gates, sq = Object.fromEntries(PLAN.squares.map(q => [q.name, q]));
    anchors.push([old(80, 92), [sq.market.x, sq.market.z]], [old(63, 52), [sq.college.x, sq.college.z]], [old(119, 54), [G.east.x - 8, G.east.z]], [old(8, 54), [G.west.x + 8, G.west.z]], [old(64, 110), [G.south.x, G.south.z - 8]], [old(64, 2), [G.north.x, G.north.z + 8]]);
    const base = (x, z) => [x * 2.3, 95 + z * 2.3];
    const onStreet = (px, pz) => { const n = nearestSeg(px, pz); if (!n) return [px, pz]; const s2 = n.s; return [s2.ax + (s2.bx - s2.ax) * n.t, s2.az + (s2.bz - s2.az) * n.t]; };
    function remap(x, z, moving = false) {
        let sx = 0, sz = 0, sw = 0;
        for (const [[ox, oz], [nx, nz]] of anchors) { const w = 1 / ((x - ox) ** 2 + (z - oz) ** 2 + 16); const [bx, bz] = base(ox, oz); sx += w * (nx - bx); sz += w * (nz - bz); sw += w; }
        let [px, pz] = base(x, z); px += sx / sw; pz += sz / sw;
        if (moving || padsNear(px, pz).some(p => inQuad(p.q, px, pz)) || (streamAt(px, pz)?.d ?? 99) < QUAY + 1) [px, pz] = onStreet(px, pz);   // walking, inside a house or in the stream (0.69): on the street
        return [px, pz];
    }
    const segGrid = new Map();   // the walls (segment colliders) in 20 m cells — the townsfolk check only their own cell's
    for (const c of colliders) if (c.ax !== undefined) for (const [x, z] of [[c.ax, c.az], [c.bx, c.bz]]) { const k = Math.floor(x / 20) + ',' + Math.floor(z / 20); const l = segGrid.get(k) ?? segGrid.set(k, []).get(k); if (!l.includes(c)) l.push(c); }
    const town = createTownsfolk({ scene, W: 128, H: 112, resolve: (pos, r) => pushOut(segGrid.get(Math.floor(pos.x / 20) + ',' + Math.floor(pos.z / 20)) ?? [], pos, r), remap, heightAt, route });

    // chimney smoke: a slow grey column from eight chimneys (a few sprites each, cycling)
    const smokeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(200,200,205,0.55)'); gr.addColorStop(1, 'rgba(200,200,205,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    const smoke = [];
    for (let k = 0; k < chimneys.length; k += Math.max(1, Math.floor(chimneys.length / 8))   /* (0.69: 8 chimneys, not 14 — each puff is a draw) */) {
        const [x, y, z] = chimneys[k];
        for (let i = 0; i < 3; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false })); sp.userData.dynamic = true; scene.add(sp); smoke.push({ sp, x, y, z, t: i / 3 }); }
    }
    // ---------- T4: guards walking the wall-walk, carts on the high street ----------
    // The wall-walk: the wall's line, a metre inside, at the top of the wall (as built above).
    const walk = wall.map(([x, z]) => { const cx0 = 0, cz0 = 95, d = Math.hypot(x - cx0, z - cz0), k = (d - 1.2) / d; return [cx0 + (x - cx0) * k, cz0 + (z - cz0) * k]; });
    const walkY = walk.map(([x, z], i) => Math.min(cityGround(...wall[i]), cityGround(...wall[(i + 1) % wall.length])) - 1.5 + WH + 1.5);
    const guards = [];
    for (let k = 0; k < 6; k++) {
        const m = createCharacter(personLook('thaloria_wallguard_' + k, lookFor({ role: 'guard', id: 'wallguard' + k })));
        m.setWeapons({ type: 'spear', accent: 0x2f4a7a }, null); m.root.userData.dynamic = true; scene.add(m.root);
        guards.push({ m, u: k / 6 * walk.length, dir: k % 2 ? 1 : -1, pause: 0 });
    }
    function walkAt(u) { const n = walk.length, i = ((Math.floor(u) % n) + n) % n, j = (i + 1) % n, t = u - Math.floor(u); return [walk[i][0] + (walk[j][0] - walk[i][0]) * t, walkY[i] + (walkY[j] - walkY[i]) * t, walk[i][1] + (walk[j][1] - walk[i][1]) * t]; }
    // carts: a two-wheeled cart and its ox, going slowly up and down the high street
    const carts = [];
    const hs = PLAN.streets.filter(s2 => s2.kind === 'high').flatMap(s2 => s2.pts);
    const wood2 = flat(0x6a4a2c), dark2 = flat(0x3a2818), ox = flat(0x7a6a58);
    for (let k = 0; k < 2; k++) {
        const g2 = new THREE.Group(); g2.userData.dynamic = true;
        const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 2.4), wood2); bed.position.y = 0.95; g2.add(bed);
        for (const s3 of [-1, 1]) { const w2 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 10).rotateZ(Math.PI / 2), dark2); w2.position.set(s3 * 0.85, 0.55, 0); g2.add(w2); }
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.8), dark2); shaft.position.set(0, 0.8, 1.9); g2.add(shaft);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 1.7), ox); body.position.set(0, 1.0, 3.2); g2.add(body);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.6), ox); head.position.set(0, 1.25, 4.2); g2.add(head);
        for (const [lx, lz] of [[-0.3, 2.6], [0.3, 2.6], [-0.3, 3.8], [0.3, 3.8]]) { const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 0.16), ox); l2.position.set(lx, 0.3, lz); g2.add(l2); }
        for (let c = 0; c < 3; c++) { const cr = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), wood2); cr.position.set((c - 1) * 0.45, 1.4, (c % 2) * 0.4 - 0.3); g2.add(cr); }
        scene.add(g2); carts.push({ g: g2, u: k * hs.length * 0.5, dir: k ? -1 : 1 });
    }
    function streetAt(u) { const n = hs.length - 1, uu = Math.max(0, Math.min(n - 0.001, u)), i = Math.floor(uu), t = uu - i; return [hs[i][0] + (hs[i + 1][0] - hs[i][0]) * t, hs[i][1] + (hs[i + 1][1] - hs[i][1]) * t, Math.atan2(hs[i + 1][0] - hs[i][0], hs[i + 1][1] - hs[i][1])]; }

    const winMat = M.window;
    const map = {
        // (2026-12-26, the refined look) its yards' and meadows' grass: the drawn ground under a point; the terraces' risers and the quays stay stone
        noRock: `vLp.z > ${(GC.z + NORTH).toFixed(1)}`,
        grassAt: (x, z, Q) => {
            const u = (x - X0) / STEP, v = (z - Z0) / STEP, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= NX || j >= NZ) return false;
            const fx = u - i, fz = v - j, n1 = NX + 1, a = j * n1 + i, low = fx + fz < 1, p = low ? a : a + n1 + 1, qx = low ? a + 1 : a + n1, qz = low ? a + n1 : a + 1, C = groundC, W = groundW;
            const wx = low ? fx : 1 - fx, wz = low ? fz : 1 - fz, w0 = 1 - wx - wz, s = low ? 1 : -1;
            Q.r = C[p * 3] * w0 + C[qx * 3] * wx + C[qz * 3] * wz; Q.g = C[p * 3 + 1] * w0 + C[qx * 3 + 1] * wx + C[qz * 3 + 1] * wz; if (Q.g < Q.r * 1.2) return false;
            Q.b = C[p * 3 + 2] * w0 + C[qx * 3 + 2] * wx + C[qz * 3 + 2] * wz;
            Q.h = HF[p] * w0 + HF[qx] * wx + HF[qz] * wz; Q.nx = -s * (HF[qx] - HF[p]) / STEP; Q.nz = -s * (HF[qz] - HF[p]) / STEP;
            for (let k = 0; k < 2; k++) if (W[p * 2 + k] * w0 + W[qx * 2 + k] * wx + W[qz * 2 + k] * wz > -0.25) return false;
            return streetDist(x, z) > 0.4 && !streamAt(x, z) && !padsNear(x, z).some(q => inQuad(q.q, x, z));
        },
        id: 'thaloria', name: 'Thaloria', scene, heightAt, terrain: true, colliders, triggers, spawns, stations, hittables: [], gatherSpots: [], gates: [],
        camera: { maxDist: 26, pitch: 0.4, dist: 9 },
        groundAt: (x, z, y) => { const g = heightAt(x, z), r = y == null ? null : roofHeight(x, z); return r !== null && r <= y + 0.7 && r > g ? r : g; },
        roofAt: roofHeight,
        blockedAt(x, z, r, y = heightAt(x, z)) { const c = colliderAt(colliders, x, z, r, y); return c ? c.kind : null; },
        resolve: (pos, r) => pushOut(colliders, pos, r),
        passable: () => true,
        projectileHit(p) { if (p.y < heightAt(p.x, p.z) + 0.05) return 'ground'; const c = colliderAt(colliders, p.x, p.z, 0.15, p.y); return c && p.y >= c.y0 + 0.5 ? 'object' : null; },
        groundNormal: () => new THREE.Vector3(0, 1, 0),
        weatherDef: { id: 'thaloria', biome: 'temperate' },
        town,
        update(t, dt, ctx) { const S = shell.update(dt, ctx), n = S?.night ?? 0; fallTex.offset.y += dt * 0.9; flowTex.offset.y -= dt * 0.35; winMat.emissiveIntensity = n * 1.3; M.lamp.emissiveIntensity = n * 2.4; town.update(dt, ctx);
            const PG = ctx.player.pos;
            for (const gd of guards) {   // a slow round of the wall, a pause now and then to look out
                if (gd.pause > 0) { gd.pause -= dt; gd.m.update(dt, { speed: 0, sprinting: false, hopK: null }); continue; }
                const [ax, ay, az] = walkAt(gd.u); gd.u += gd.dir * dt * 0.09; const [bx, , bz] = walkAt(gd.u);
                gd.m.root.position.set(ax, ay, az); gd.m.root.rotation.y = Math.atan2(bx - ax, bz - az);
                gd.m.root.visible = Math.hypot(ax - PG.x, az - PG.z) < 180;
                if (Math.random() < dt * 0.04) gd.pause = 3 + Math.random() * 4;
                gd.m.update(dt, { speed: 1.4, sprinting: false, hopK: null });
            }
            for (const c of carts) {   // up the high street and back down
                c.u += c.dir * dt * 0.12; if (c.u > hs.length - 1.01 || c.u < 0) { c.dir *= -1; c.u = Math.max(0, Math.min(hs.length - 1.01, c.u)); }
                const [x, z, a] = streetAt(c.u); c.g.position.set(x, heightAt(x, z), z); c.g.rotation.y = a + (c.dir < 0 ? Math.PI : 0);
                c.g.visible = Math.hypot(x - PG.x, z - PG.z) < 200;
            }
            const PP = ctx.player.pos; for (const p of smoke) { p.sp.visible = Math.abs(p.x - PP.x) < 160 && Math.abs(p.z - PP.z) < 160; if (!p.sp.visible) continue; p.t = (p.t + dt * 0.12) % 1; p.sp.position.set(p.x + p.t * 1.5, p.y + p.t * 7, p.z + p.t * 0.6); p.sp.scale.setScalar(0.8 + p.t * 3); p.sp.material.opacity = 0.5 * Math.sin(p.t * Math.PI); } },
    };
    // the chart: streets, squares, every building's footprint, the wall
    const bxs = []; for (const p of padList) { const xs = p.q.map(c => c[0]), zs = p.q.map(c => c[1]); bxs.push({ x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs) }); }
    map.mapInfo = {
        half: 190, water: RIVER, trees: [], buildings: bxs, walls: wall.filter((_, i) => i % 2 === 0),
        groundAt: (x, z) => { const n = nearestSeg(x, z); if (n && n.d < 0.3) return 'road'; if (PLAN.squares.some(q => Math.hypot(q.x - x, q.z - z) < q.r)) return 'paved'; return null; },
        landmarks: [...PLAN.landmarks.map(l => ({ name: { college: "The Scholars' Hall", bell_tower: 'The Bell Tower', temple: 'The Temple', market_hall: 'The Market Hall', guild_hall: "The Archivists' Guild", manor: 'The Manor', barracks: 'The Barracks', inn: 'The Inn' }[l.id] ?? l.id, x: l.x, z: l.z, icon: 'house' })),
            ...Object.entries(PLAN.gates).map(([k, g]) => ({ name: `The ${k[0].toUpperCase() + k.slice(1)} Gate`, x: g.x, z: g.z, icon: 'gate' })), { name: 'The Market', x: PLAN.squares[0].x, z: PLAN.squares[0].z }],
    };
    return map;
}

function corners(x, z, w, d, a) {
    const fx = Math.cos(a), fz = Math.sin(a), rx = -fz, rz = fx;
    return [[x + rx * w / 2 + fx * d / 2, z + rz * w / 2 + fz * d / 2], [x - rx * w / 2 + fx * d / 2, z - rz * w / 2 + fz * d / 2], [x - rx * w / 2 - fx * d / 2, z - rz * w / 2 - fz * d / 2], [x + rx * w / 2 - fx * d / 2, z + rz * w / 2 - fz * d / 2]];
}
function inQuad(q, x, z) {
    let s = 0;
    for (let i = 0; i < 4; i++) { const [ax, az] = q[i], [bx, bz] = q[(i + 1) % 4], c = (bx - ax) * (z - az) - (bz - az) * (x - ax); if (c !== 0) { if (s === 0) s = Math.sign(c); else if (Math.sign(c) !== s) return false; } }
    return true;
}
