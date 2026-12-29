// Generic region builder: an outdoor map from a data file (content/regions/*.json). A region gives
// a terrain recipe (noise, features), palette, mood, trees, gathering, actors, gates and links to
// neighbouring regions; the builder returns the same map interface the glade has (heightAt,
// colliders, nav, mapInfo, spawns, triggers, update with sky and weather…).
import { seeThrough } from './look.js';
import { treeForm } from '../content/treeForm.js';
import { fitCollider, rockGeometry } from '../content/rockShapes.js';
import * as THREE from 'three';
import { wayLook } from './pathLook.js';
import { flat, bladeTuft, bladeMaterial, mulberry32, colliderAt, pushOut, fbm, smoothstep, radialTexture, NO_DECOR, DECOR, collGrid } from './lib.js';
import { createOutdoorShell } from './outdoor.js';
import { createNav, createNavSteps } from './nav.js';
import { bakeStatic, bakeStaticSteps } from './batch.js';
import { treeKinds, treeLods } from '../content/models/flora.js';
import { createWolves } from '../content/actors/wolf.js';
import { createShadowsSteps } from '../content/actors/shadowSoldier.js';
import { createDeer } from '../content/actors/deer.js';
import { buildMonolith } from '../game/travel.js';
import { gateSpawn } from './gates.js';
import { createBeasts } from '../content/actors/beast.js';
import { createWerewolves } from '../content/actors/werewolf.js';
import { createVillagers, createVillagersSteps } from '../content/actors/villagers.js';
import { buildHouse, buildProp, PROP_R } from '../content/models/buildings.js';

const segDist = (x, z, pts) => {
    let best = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
        const p = pts[i], q = pts[i + 1], ax = p[0], az = p[1], bx = q[0], bz = q[1], dx = bx - ax, dz = bz - az;
        const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        const ex = x - ax - dx * k, ez = z - az - dz * k; best = Math.min(best, Math.sqrt(ex * ex + ez * ez));
    }
    return best;
};

// Settlements (region files): roads are polylines { pts, w, kind: 'road' | 'paved' }; buildings are footprints
// { x, z, w, d, ry } that the ground is levelled under.
// A spatial index per region (a city has hundreds of houses and dozens of streets: every ground point used to test them
// all): its trails' and roads' segments and its buildings, bucketed in 16 m cells with a margin for the widest query.
const IDX = new WeakMap(), EMPTY = [], CELL = 16;
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); const ex = x - ax - dx * t, ez = z - az - dz * t; return Math.sqrt(ex * ex + ez * ez); };
function bucket(items, box, m) {
    const g = new Map();
    for (const it of items) { const [x0, z0, x1, z1] = box(it); for (let i = Math.floor((x0 - m) / CELL); i <= Math.floor((x1 + m) / CELL); i++) for (let j = Math.floor((z0 - m) / CELL); j <= Math.floor((z1 + m) / CELL); j++) { const k = (i + 4096) * 8192 + j + 4096; (g.get(k) ?? g.set(k, []).get(k)).push(it); } }
    return (x, z) => g.get((Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096) ?? EMPTY;   /* (a number, not a string per lookup: those were most of the game's garbage — ~100 MB/s; 2026-12-10) */
}
// The ways (2026-12-10, the user, of the East Road's: "I'd like the road path to be like this everywhere, they are clearly
// defined"): every trail and dirt road resampled every metre and smoothed by a wide moving average (its ends held: the
// archways, the junctions) — no more kinks — and read through a gentle meander (up to ~6 m over ~70 m), none by a house,
// an archway or the place's edge (where the world's roads come in); paved streets keep their course.
const resample = P => { const out = [P[0]]; let carry = 0; for (let i = 0; i < P.length - 1; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], L = Math.hypot(bx - ax, by - ay); let t = 1 - carry; while (t <= L) { out.push([ax + (bx - ax) * t / L, ay + (by - ay) * t / L]); t += 1; } carry = L - (t - 1); } if (Math.hypot(out.at(-1)[0] - P.at(-1)[0], out.at(-1)[1] - P.at(-1)[1]) > 0.3) out.push(P.at(-1)); return out; };
const smoothLine = (P, w, it) => { for (let k = 0; k < it; k++) { const Q = P.map(q => q.slice()); for (let i = 1; i < P.length - 1; i++) { const r = Math.min(w, i, P.length - 1 - i); let sx = 0, sy = 0; for (let j = -r; j <= r; j++) { sx += P[i + j][0]; sy += P[i + j][1]; } Q[i] = [sx / (2 * r + 1), sy / (2 * r + 1)]; } P = Q; } return P; };
const smoothWay = P => (P.length > 2 ? smoothLine(resample(P), 6, 4) : P);
export const TRAIL_W = 2.0;   // (half a trail's width: ~4 m of beaten earth, as the East Road's)
function indexOf(def) {
    let I = IDX.get(def); if (I) return I;
    const segs = (pts, extra) => pts.slice(0, -1).map((p, i) => ({ ax: p[0], az: p[1], bx: pts[i + 1][0], bz: pts[i + 1][1], ...extra }));
    const R = def.roads ?? [], paved = r => (r.kind ?? 'road') === 'paved';
    const wavy = [def.path ?? [], ...(def.branches ?? []), ...R.filter(r => !paved(r)).map(r => r.pts)].filter(p => p.length > 1).map(smoothWay);
    const firm = R.filter(paved).map(r => r.pts).filter(p => p.length > 1);
    const roadW = new Map(R.map(r => [r, r.w ?? 3]));
    const wSeg = wavy.flatMap(p => segs(p, {})), fSeg = firm.flatMap(p => segs(p, {}));
    const dirt = R.filter(r => !paved(r) && r.pts.length > 1).flatMap(r => segs(smoothWay(r.pts), { w: roadW.get(r), kind: 'road' }));
    const pave = R.filter(r => paved(r) && r.pts.length > 1).flatMap(r => segs(r.pts, { w: roadW.get(r), kind: 'paved' }));
    const sbox = q => [Math.min(q.ax, q.bx), Math.min(q.az, q.bz), Math.max(q.ax, q.bx), Math.max(q.az, q.bz)];
    const bbox = b => { const r = Math.hypot(b.w ?? 6, b.d ?? 5) / 2; return [b.x - r, b.z - r, b.x + r, b.z + r]; };
    const wbox = q => { const b = sbox(q); return [b[0] - q.w / 2, b[1] - q.w / 2, b[2] + q.w / 2, b[3] + q.w / 2]; };
    const tqW = bucket(wSeg, sbox, 12), tqF = bucket(fSeg, sbox, 12), rqD = bucket(dirt, wbox, 10), rqP = bucket(pave, wbox, 3), bq = bucket(def.buildings ?? [], bbox, 9);
    const half = def.half ?? 90, links = def.links ?? [], MW = 6, WP = [0, 0];
    // the meander: the point looked up moved by a slow noise (so the line seen bends), faded to none by houses, archways, edges
    const warp = (x, z) => {
        let e = smoothstep(10, 40, half - Math.max(Math.abs(x), Math.abs(z)));
        if (e > 0) for (const l of links) e = Math.min(e, smoothstep(14, 40, Math.hypot(x - l.x, z - l.z)));
        if (e > 0) for (const b of bq(x, z)) e = Math.min(e, smoothstep(3, 10, rectDist(b, x, z)));
        if (e <= 0) { WP[0] = x; WP[1] = z; return WP; }   /* (one pair reused: every caller reads it at once — a new pair per ground lookup was garbage; 2026-12-10) */
        e *= MW; WP[0] = x + (fbm(x * 0.014 + 5.3, z * 0.014, 2) - 0.5) * 2 * e; WP[1] = z + (fbm(x * 0.014, z * 0.014 + 11.7, 2) - 0.5) * 2 * e; return WP;
    };
    const near = (q, x, z, d0) => { let d = d0; const l = q(x, z); for (let i = 0; i < l.length; i++) { const s = l[i]; d = Math.min(d, segD(x, z, s.ax, s.az, s.bx, s.bz)); } return d; };
    const anyWays = wSeg.length + fSeg.length > 0;
    I = {
        warp,
        wayDist: (x, z) => (wSeg.length ? near(tqW, ...warp(x, z), Infinity) : Infinity),   // (the trails and dirt roads only: their colour)
        trailDist: (x, z) => { if (!anyWays) return Infinity; let d = Infinity; if (tqW(x, z).length) { const w = warp(x, z); d = near(tqW, w[0], w[1], Infinity); } return near(tqF, x, z, d); },   /* (no trail within ~12 m: no meander to work out — most of the ground; 2026-12-10, perf) */   // (beyond ~12 m: Infinity — every caller tests less)
        // the nearest road and how far its edge is (negative: on it) — within its width + 2 m
        // all three at once, the meander looked up once (the ground's colour, at every point of it)
        ways: (x, z) => { const [u, v] = wSeg.length || dirt.length ? warp(x, z) : [x, z]; return { way: wSeg.length ? near(tqW, u, v, Infinity) : Infinity, re: I.roadEdge(x, z, u, v) }; },
        roadEdge: (x, z, u0, v0) => { let best = null; const [u, v] = u0 !== undefined ? [u0, v0] : dirt.length ? warp(x, z) : [x, z];
            for (const [q, px, pz] of [[rqD, u, v], [rqP, x, z]]) for (const s of q(px, pz)) { const e = segD(px, pz, s.ax, s.az, s.bx, s.bz) - s.w / 2; if (e < 2 && (!best || e < best.e)) best = { e, kind: s.kind, w: s.w }; }
            return best; },
        road: (x, z) => { const r = I.roadEdge(x, z); return r && r.e < 0 ? { d: r.e + r.w / 2, kind: r.kind } : null; },
        buildings: bq,
    };
    IDX.set(def, I); return I;
}
const roadInfo = (def, x, z) => indexOf(def).road(x, z);
const FOOTING = flat(0x6e685e);   /* (the houses' stone footings: one material, so they batch) */
function rectDist(b, x, z) {   // distance from a point to a building's (rotated) footprint
    const c = Math.cos(-(b.ry ?? 0)), s = Math.sin(-(b.ry ?? 0)), lx = (x - b.x) * c - (z - b.z) * s, lz = (x - b.x) * s + (z - b.z) * c;
    return Math.hypot(Math.max(Math.abs(lx) - (b.w ?? 6) / 2, 0), Math.max(Math.abs(lz) - (b.d ?? 5) / 2, 0));
}

// An archway marking a link to another region.
export function buildArch(scene, x, y, z, ry) {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = ry;
    const stone = flat(0x6a6660);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4, 0.8), stone); p.position.set(s * 1.8, 2, 0); p.castShadow = true; g.add(p); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.7, 0.9), stone); top.position.y = 4.2; top.castShadow = true; g.add(top);
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 3.8), new THREE.MeshBasicMaterial({ color: 0x8ab0ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
    veil.position.y = 1.9; g.add(veil);
    g.userData.dynamic = true;
    scene.add(g);
    veil.userData.veil = true;   // (the open world takes the veil away when its way leads somewhere you now walk to)
    return veil;
}

// The terrain height of a region (pure: the game and the editor both use it).
export function regionHeight(def) {
    const half = def.half ?? 90, WATER = def.water ?? -1.2, EDGE = half - 6, T = def.terrain ?? {}, path = def.path ?? [];
    const trails = [path, ...(def.branches ?? []), ...(def.roads ?? []).map(r => r.pts)].filter(p => p.length > 1);
    const pads = new Map();   // each building's level: the raw ground at its centre
    const raw = (x, z) => { let h = (fbm(x * (T.scale ?? 0.02) + 31, z * (T.scale ?? 0.02) - 17) - 0.5) * (T.relief ?? 10) + (T.base ?? 0.5); for (const f of def.features ?? []) { if (f.type === 'hill') h += smoothstep(f.r, 0, Math.hypot(x - f.x, z - f.z)) * f.h; else if (f.type === 'clearing') h += (0.4 - h) * smoothstep(f.r, f.r * 0.5, Math.hypot(x - f.x, z - f.z)); } return h; };
    const FEAT = def.features ?? [];   /* (made once: '?? []' in the lookup was a new list per call) */
    return function heightAt(x, z) {
        let h = (fbm(x * (T.scale ?? 0.02) + 31, z * (T.scale ?? 0.02) - 17) - 0.5) * (T.relief ?? 10) + (T.base ?? 0.5);
        for (let fi = 0; fi < FEAT.length; fi++) { const f = FEAT[fi];
            const d = Math.hypot(x - f.x, z - f.z);
            if (f.type === 'lake') h -= smoothstep(f.r, f.r * 0.25, d) * (f.depth ?? 5);
            else if (f.type === 'hill') h += smoothstep(f.r, 0, d) * f.h;
            else if (f.type === 'clearing') h += (0.4 - h) * smoothstep(f.r, f.r * 0.5, d);
            else if (f.type === 'river') h -= smoothstep(f.w, f.w * 0.3, segDist(x, z, f.pts)) * (f.depth ?? 4);   // a channel along a polyline
        }
        const pd = indexOf(def).trailDist(x, z);
        if (T.carveTo !== undefined) { if (pd < 7) h += (T.carveTo - h) * smoothstep(7, 2.5, pd); }   // a trail cut through the rock
        else if (pd < 4) h += (Math.max(h, WATER + 1) - h) * smoothstep(4, 1.5, pd) - smoothstep(3, 0, pd) * 0.15;
        const bl = indexOf(def).buildings(x, z);
        for (let bi = 0; bi < bl.length; bi++) { const b = bl[bi];   // level ground under and just round every building
            const d = rectDist(b, x, z); if (d > 4) continue;
            if (!pads.has(b)) pads.set(b, b.y ?? Math.max(raw(b.x, b.z), WATER + 0.6));
            h += (pads.get(b) - h) * smoothstep(4, 0.6, d);
        }
        const ex = T.openEast && x > 0 ? 0 : Math.abs(x), ez = T.openSouth && z > 0 ? 0 : Math.abs(z);   // openSouth: a cliff edge, the view open   // openEast: no hills on the east edge — the sea runs to the horizon
        // a wall of hills — round, never square (no right angles in nature): a superellipse whose radius wanders
        const th = Math.atan2(z, x), rr = Math.pow(Math.pow(ex, 2.4) + Math.pow(ez, 2.4), 1 / 2.4) * (1 + 0.07 * Math.sin(3 * th + 1.1) + 0.045 * Math.sin(5 * th + 2.3));
        h += smoothstep(EDGE - 18, EDGE + 4, rr) * (T.rim ?? 22) * (0.6 + 0.8 * fbm(x * 0.05, z * 0.05));
        return h;
    };
}

// shape (optional): (heightAt) => heightAt — the open world reshapes a region's own ground (a pass cut through its rim).
export function buildRegion(def, opts) { const it = buildRegionSteps(def, opts); let r; while (!(r = it.next()).done); return r.value; }
// The same, a step at a time (each yield a few ms of work): a place built as you come near is spread over frames
// (engine/stream.js runs it within a budget per frame) — old Ravenspire built in one frame stalled a phone for seconds.
export function* buildRegionSteps(def, { quality = { foliage: 1, shadows: true, shadowMap: 2048, shadowRange: 48, fogFar: 1, particles: 1 }, shape = null } = {}) {
    const scene = new THREE.Scene();
    const rng = mulberry32(def.seed ?? 7);
    const half = def.half ?? 90, WATER = def.water ?? -1.2, EDGE = half - 6;
    const T = def.terrain ?? {}, P = def.palette ?? {};
    const colliders = [], collNear = collGrid(colliders);   /* (looked up by grid cell: engine/lib.js) */
    const path = def.path ?? [];
    const trails = [path, ...(def.branches ?? []), ...(def.roads ?? []).map(r => r.pts)].filter(p => p.length > 1);
    const trailDist = (x, z) => indexOf(def).trailDist(x, z);

    // ---------- terrain ----------
    const heightAt = shape ? shape(regionHeight(def)) : regionHeight(def);

    // (2026-12-06) the ground in 64 m chunks — one 410 m sheet at 1.2 m (New Ravenspire: 277k triangles) was drawn whole
    // wherever you looked; chunks behind you or past the fog are not drawn — and on the low
    // preset a 1.8 m grid
    const SIZE = half * 2, CELL = (quality.treeDetail ?? 2) === 0 ? 1.8 : 1.2, NCH = Math.max(1, Math.round(SIZE / 64)), CH = SIZE / NCH, CSEG = Math.max(4, Math.round(CH / CELL));
    const terrainMat = wayLook(flat(0xffffff, { vertexColors: true }), { a: P.road ?? '#9a8466', b: P.paved ?? '#a8a49a', ea: true, eb: false, ra: 0.75, rb: 0.3 }), groundGrid = [];
    const cA = new THREE.Color(P.grassA ?? '#4d7a35'), cB = new THREE.Color(P.grassB ?? '#7aa04a'), cDirt = new THREE.Color(P.dirt ?? '#6e5a3c'),
        cRock = new THREE.Color(P.rock ?? '#77726b'), cRoad = new THREE.Color(P.road ?? '#9a8466'), cPaved = new THREE.Color(P.paved ?? '#a8a49a'), cSand = new THREE.Color(P.shore ?? '#8a7a5a'), col = new THREE.Color(), cSnow = P.snow ? new THREE.Color(P.snow) : null;
    for (let cj = 0; cj < NCH; cj++) for (let ci = 0; ci < NCH; ci++) {
    const tGeo = new THREE.PlaneGeometry(CH, CH, CSEG, CSEG).rotateX(-Math.PI / 2).translate(-half + (ci + 0.5) * CH, 0, -half + (cj + 0.5) * CH);
    const tp = tGeo.attributes.position, colors = new Float32Array(tp.count * 3), aWay = new Float32Array(tp.count * 2);
    for (let i = 0; i < tp.count; i++) {
        const x = tp.getX(i), z = tp.getZ(i), h = heightAt(x, z);
        tp.setY(i, h);
        const n = fbm(x * 0.08, z * 0.08, 3);
        if (h < WATER + 0.35) col.copy(cSand);
        else if (cSnow && h > (T.snowLine ?? 14) + n * 4) col.copy(cSnow);   // palette.snow: snow above terrain.snowLine
        else if (h > (T.rockLine ?? 7) + n * 3) col.copy(cRock);
        else col.copy(cA).lerp(cB, n);
        for (const z0 of def.tints ?? []) { const d = Math.hypot(x - z0.x, z - z0.z); if (d < z0.r) col.lerp(new THREE.Color(z0.color), (z0.k ?? 0.8) * smoothstep(z0.r, z0.r * 0.4, d)); }   // tints: coloured ground zones
        // the ways as the East Road's: beaten earth to a ragged verge, the ground beside it worn (paving keeps a clean edge)
        // (2026-12-26: drawn over the ground by each pixel's distance to their edge, pathLook.js wayLook: no blur between them)
        const W2 = indexOf(def).ways(x, z), re = W2.re, pav = re?.kind === 'paved', inw = d => Math.max(-2, Math.min(1.5, d));
        aWay[i * 2] = inw(Math.max(TRAIL_W - W2.way, re && !pav ? -re.e : -2)); aWay[i * 2 + 1] = pav ? inw(-re.e) : -2;
        colors.set([col.r, col.g, col.b], i * 3);
    }
    tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3)); tGeo.setAttribute('aWay', new THREE.BufferAttribute(aWay, 2));
    tGeo.computeVertexNormals();
    {   /* (2026-12-26) lit round, a piece's border must agree with its neighbour's: its slope asked of the land itself */
        const tn = tGeo.attributes.normal, n1 = CSEG + 1, e = CH / CSEG, nv = new THREE.Vector3();
        for (let i = 0; i < tp.count; i++) { const a = i % n1, b = (i / n1) | 0; if (a && b && a < CSEG && b < CSEG) continue; const x = tp.getX(i), z = tp.getZ(i); nv.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); tn.setXYZ(i, nv.x, nv.y, nv.z); }
        groundGrid[cj * NCH + ci] = { P: tp.array, C: colors, W: aWay };
    }
    const terrain = new THREE.Mesh(tGeo, terrainMat);
    terrain.receiveShadow = true; terrain.userData.ground = true;
    scene.add(terrain);
    yield 'r155';
    }
    if ((def.features ?? []).some(f => f.type === 'lake')) {
        const water = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: P.water ?? 0x24485a, transparent: true, opacity: def.waterLook?.opacity ?? 0.85, roughness: def.waterLook?.roughness ?? 0.1, metalness: def.waterLook?.metalness ?? 0.2, emissive: def.waterLook?.emissive ?? 0x000000, emissiveIntensity: def.waterLook?.glow ?? 0 }));   // emissive: lava   // waterLook: a still, mirror-like lake
        water.position.y = WATER;
        scene.add(water);
    }

    // ---------- ruins (an umbral twin's ruinsAuto: black-stone walls, columns, arches, a broken spire) ----------
    const props = (def.props ?? []).filter(p => !(NO_DECOR && p.type === 'flowers'));   // (low graphics: no flower props)
    if (def.ruinsAuto) {
        const R0 = def.ruinsAuto, want = [['umbral_spire', R0.spires ?? 0, 30], ['umbral_arch', R0.arches ?? 0, 12], ['ruin_wall', R0.walls ?? 0, 7], ['umbral_column', R0.columns ?? 0, 6]];
        for (const [type, n, gap] of want) {
            for (let i = 0, k = 0; i < 2000 && k < n; i++) {
                const x = (rng() - 0.5) * SIZE * 0.8, z = (rng() - 0.5) * SIZE * 0.8, h = heightAt(x, z);
                if (h < WATER + 0.8 || h > 10 || trailDist(x, z) < 4 || props.some(p => Math.hypot(p.x - x, p.z - z) < gap)) continue;
                const e = 1.2, slope = Math.abs(heightAt(x + e, z) - heightAt(x - e, z)) + Math.abs(heightAt(x, z + e) - heightAt(x, z - e));
                if (slope > (type === 'umbral_spire' ? 0.8 : 1.6)) continue;   // on fairly level ground
                props.push({ type, x, z, ry: rng() * Math.PI * 2, len: type === 'ruin_wall' ? 3 + rng() * 5 : 1 + rng() * 9, dark: true, clear: type === 'umbral_spire' ? 7 : 2.5 });
                k++;
            }
        }
    }

    yield 'r179';
    // ---------- mist lying on the water and the low ground (mood.mist) ----------
    let mist = null;
    if ((def.mood ?? {}).mist) {
        const c = document.createElement('canvas'); c.width = c.height = 256; const g2 = c.getContext('2d');
        for (let i = 0; i < 220; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = 12 + Math.random() * 40, gr = g2.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(x - r, y - r, r * 2, r * 2); }
        const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(SIZE / 40, SIZE / 40);
        mist = [0.3, 0.85, 1.5].map((dy, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: i ? tex.clone() : tex, color: 0xa4a4b2, transparent: true, opacity: 0.36 - i * 0.1, depthWrite: false, fog: true })); m.position.y = WATER + dy; m.renderOrder = 2; m.userData.dynamic = true; if (i) { m.material.map.repeat.set(SIZE / (55 + i * 20), SIZE / (55 + i * 20)); m.material.map.needsUpdate = true; } scene.add(m); return m; });
    }

    // ---------- light, sky, mood ----------
    const M = def.mood ?? {};
    const shell = createOutdoorShell(scene, { quality, mood: M });

    // ---------- links (archways to other regions) and reserved ground ----------
    const links = def.links ?? [];
    const archClear = (l, x, z, m) => { const dx = x - l.x, dz = z - l.z, f = l.facing ?? 0, along = dx * Math.sin(f) + dz * Math.cos(f), across = dx * Math.cos(f) - dz * Math.sin(f);
        return Math.hypot(dx, dz) < 11 + m || (Math.abs(across) < 4 + m && Math.abs(along) < 22);   // round an archway, and a lane through it: no crown over the stone (Duskmeet, 2026-11-22)
    };
    const reserved = (x, z, m = 0) => links.some(l => archClear(l, x, z, m)) || (trailDist(x, z) < TRAIL_W + 1.4 + m)
        || indexOf(def).buildings(x, z).some(b => rectDist(b, x, z) < 3 + m) || ((indexOf(def).roadEdge(x, z)?.e ?? 9) < 1.5 + m)
        || props.some(pr => Math.hypot(pr.x - x, pr.z - z) < (pr.clear ?? 2) + m)   // clear: keep trees back from a prop (a pier's view)
        || (def.features ?? []).some(f => f.type === 'clearing' && Math.hypot(f.x - x, f.z - z) < f.r * 0.6)
        || (def.gates ?? []).some(g => Math.hypot(g.x - x, g.z - z) < 12 + m);   // a monolith stands in a clearing: no crown where the camera sets you down (Duskmeet, 0.61)
    const addCollider = (c, height) => { const y0 = heightAt(c.x ?? c.ax, c.z ?? c.az); colliders.push({ ...c, y0: c.y0 ?? y0 - 0.5, y1: c.y1 ?? y0 + height }); };

    // ---------- trees ----------
    const K = treeKinds(), weights = Object.entries(def.trees?.kinds ?? { pine: 1 });
    const totalW = weights.reduce((s, [, w]) => s + w, 0);
    const pickKind = () => { let r = rng() * totalW; for (const [k, w] of weights) if ((r -= w) < 0) return k; return weights[0][0]; };
    const trees = [];
    const target = def.trees?.count ?? 500;   /* (as many trees on every preset — a place's woods are its look; low draws them lighter, below) */
    for (let i = 0; i < target * 6 && trees.length < target; i++) {
        const x = (rng() - 0.5) * SIZE * 0.96, z = (rng() - 0.5) * SIZE * 0.96, h = heightAt(x, z);
        if (h < WATER + 0.5 || h > 14 || reserved(x, z)) continue;
        if (fbm(x * 0.04 + 3, z * 0.04 + 9, 3) < (def.trees?.gaps ?? 0.42) && rng() > 0.05) continue;
        const kind = pickKind();
        trees.push({ x, z, h, kind, s: 0.8 + rng() * (def.trees?.sizeVar ?? 0.7), rot: rng() * 6.28, tint: rng() });
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    const crownColor = (t) => {
        const c = def.trees?.colors?.[t.kind];
        if (c) return col.set(c).offsetHSL(0, 0, (t.tint - 0.5) * 0.08);
        return t.kind === 'pine' ? col.setHSL(0.33, 0.4, 0.18 + t.tint * 0.06) : t.kind === 'birch' ? col.setHSL(0.25 + t.tint * 0.03, 0.42, 0.38) : col.setHSL(0.25 + t.tint * 0.05, 0.45, 0.25);
    };
    for (const kind of Object.keys(K)) {
        const list = trees.filter(t => t.kind === kind);
        if (!list.length) continue;
        const Kd = K[kind];
        const lite = (quality.treeDetail ?? 2) === 0, L = treeLods();   // (low: a single crown and a plain trunk)
        const trunks = new THREE.InstancedMesh(lite && L.LO_TRUNK[kind] ? L.LO_TRUNK[kind] : Kd.trunk, flat(def.trees?.trunk?.[kind] ?? Kd.trunkColor), list.length);
        const crowns = kind === 'dead' ? null : new THREE.InstancedMesh(lite && L.MID[kind] ? L.MID[kind] : Kd.crown, seeThrough(flat(0xffffff)), list.length);
        list.forEach((t, i) => {
            q.setFromAxisAngle(Y, t.rot);
            const f = treeForm(t.x, t.z, t.kind); m4.compose(v.set(t.x, t.h - 0.1, t.z), q, sc.set(t.s * f.w, t.s * f.h, t.s * f.w));
            trunks.setMatrixAt(i, m4);
            if (crowns) { crowns.setMatrixAt(i, m4); crowns.setColorAt(i, crownColor(t)); }
            addCollider({ x: t.x, z: t.z, r: Kd.r * sc.x, kind: 'wall' }, 5 * sc.y);
        });
        for (const im of [trunks, crowns]) if (im) { im.castShadow = im.receiveShadow = true; scene.add(im); }
        yield 'r239';
    }

    yield 'r242';
    // ---------- rocks and undergrowth ----------
    const rockList = [];
    for (let i = 0; i < 600 && rockList.length < (def.rocks ?? 60); i++) {
        const x = (rng() - 0.5) * SIZE * 0.9, z = (rng() - 0.5) * SIZE * 0.9, h = heightAt(x, z);
        if (h < WATER || reserved(x, z)) continue;
        rockList.push({ x, z, h, s: rng() < 0.6 ? 0.25 + rng() * 0.3 : 0.6 + rng() * 0.9 });
    }
    const rocks = new THREE.InstancedMesh(rockGeometry(mulberry32(rockList.length + 77), { s: 0.95, tone: '#ffffff', moss: 0, detail: (quality.treeDetail ?? 2) === 0 ? 1 : 2 }), flat(0xffffff, { vertexColors: true }),   /* (2026-12-26: the glade's broken stones, no longer a die) */ Math.max(1, rockList.length));
    const rockPts = rocks.geometry.attributes.position, rp = new THREE.Vector3();
    rockList.forEach((r, i) => {
        q.setFromEuler(new THREE.Euler(rng(), rng() * 6, rng()));
        rocks.setMatrixAt(i, m4.compose(v.set(r.x, r.h + r.s * 0.25, r.z), q, sc.set(r.s * 1.2, r.s * 0.8, r.s)));
        rocks.setColorAt(i, col.set(P.stone ?? '#6a6660').offsetHSL(0, 0, (rng() - 0.5) * 0.08));
        const c = fitCollider(fn => { for (let k = 0; k < rockPts.count; k++) { rp.fromBufferAttribute(rockPts, k).applyMatrix4(m4); fn(rp.x, rp.y, rp.z); } }, heightAt, Math.min(0.25, r.s * 0.5));   /* (2026-12-26: as the rock lies, not a plain circle) */
        if (c) addCollider({ ...c, rock: true, kind: r.s < 0.6 ? 'hop' : 'wall' });
    });
    rocks.castShadow = rocks.receiveShadow = true;
    scene.add(rocks);
    yield 'r259';
    const ferns = [];
    for (let i = 0; i < (NO_DECOR ? 0 : 6000) && ferns.length < 2500 * DECOR * (def.undergrowth ?? 1); i++) {   // (low graphics: no undergrowth)   // undergrowth: 0 for barren places
        const x = (rng() - 0.5) * SIZE * 0.9, z = (rng() - 0.5) * SIZE * 0.9, h = heightAt(x, z);
        if (h < WATER + 0.3 || h > 6 || (trailDist(x, z) < TRAIL_W) || roadInfo(def, x, z) || indexOf(def).buildings(x, z).some(b => rectDist(b, x, z) < 0.6)) continue;   // nothing growing through roads, paving or floors
        ferns.push([x, h, z]);
    }
    const fern = new THREE.InstancedMesh(bladeTuft(), bladeMaterial(), Math.max(1, ferns.length));
    const g0 = new THREE.Color(P.grassA ?? '#4d7a35'), hsl = g0.getHSL({}), tuftC = new THREE.Color(P.undergrowth ?? '#3f6a2c');
    /* the tufts take after their ground: dry stalks on ash and bare earth, frosted straw on snow, green on green */
    if (hsl.l > 0.7) tuftC.set('#a9a78f'); else if (hsl.s < 0.16 || !(hsl.h > 0.17 && hsl.h < 0.45)) tuftC.copy(g0).lerp(new THREE.Color('#8d7d5e'), 0.5); else if (!P.undergrowth) tuftC.copy(g0).multiplyScalar(0.92);
    { const t = tuftC.getHSL({}); if (t.l < 0.13) tuftC.setHSL(t.h, t.s, 0.13); }   /* (never a black spike) */
    { fern.userData.fern = g0.g > g0.r * 1.2; }   /* (gives way to the blades of grass where they grow: stream.js) */
    fern.userData.small = true;   /* (drawn only near: stream.js) */
    ferns.forEach(([x, h, z], i) => {
        q.setFromEuler(new THREE.Euler((rng() - 0.5) * 0.6, rng() * 6, (rng() - 0.5) * 0.6));
        fern.setMatrixAt(i, m4.compose(v.set(x, h, z), q, sc.setScalar(0.7 + rng())));
        fern.setColorAt(i, col.copy(tuftC).multiplyScalar(0.8 + rng() * 0.4));
    });
    fern.receiveShadow = true;
    scene.add(fern);

    yield 'r276';
    // Glowing motes where the veil is thin (mood.motes).
    let motes = null;
    if (M.motes) {
        const N = 260, mp = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [(rng() - 0.5) * SIZE * 0.8, rng() * 4, (rng() - 0.5) * SIZE * 0.8, rng() * 6]);
        const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
        motes = { pts: new THREE.Points(mg, new THREE.PointsMaterial({ map: radialTexture([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0)']], 32), color: M.motes, size: 0.28, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })), mp, seed };
        motes.pts.userData.dynamic = true;
        scene.add(motes.pts);
    }

    // ---------- map object ----------
    const map = {
        id: def.id, name: def.name, scene, heightAt, terrain: true, colliders,
        camera: { maxDist: 22, pitch: 0.38, dist: 8 },
        groundAt: (x, z) => heightAt(x, z),
        wading: (x, z) => heightAt(x, z) < WATER - 0.05,
        blockedAt(x, z, r, y = heightAt(x, z)) {
            const c = colliderAt(collNear(x, z, r), x, z, r, y);
            if (c) return c.kind;
            if (heightAt(x, z) < WATER - 0.7 || Math.max(Math.abs(x), Math.abs(z)) > EDGE) return 'wall';
            return null;
        },
        resolve: (pos, r) => pushOut([...collNear(pos.x, pos.z, r + 1)], pos, r),
        passable: (x, z) => heightAt(x, z) >= WATER - 0.7 && Math.max(Math.abs(x), Math.abs(z)) <= EDGE,
        projectileHit(p) {
            if (p.y < heightAt(p.x, p.z) + 0.05) return 'ground';
            const c = colliderAt(colliders, p.x, p.z, 0.15, p.y);
            return c && p.y >= c.y0 + 0.5 ? 'object' : null;
        },
        groundNormal(x, z) {
            const e = 0.3;
            return new THREE.Vector3(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
        },
        triggers: [], spawns: { start: { x: def.start?.x ?? 0, z: def.start?.z ?? 0, facing: def.start?.facing ?? 0 } },
        stations: [], hittables: [], gatherSpots: [],
    };

    for (const l of links) {
        const y = heightAt(l.x, l.z);
        const veil = buildArch(scene, l.x, y, l.z, l.facing ?? 0);
        for (const s of [-1, 1]) addCollider({ x: l.x + Math.cos(l.facing ?? 0) * 1.8 * s, z: l.z - Math.sin(l.facing ?? 0) * 1.8 * s, r: 0.5, kind: 'wall' }, 4);
        if (l.to) map.triggers.push({ x: l.x, z: l.z, r: 1.2, label: l.label, to: l.to, spawn: l.toSpawn, requires: l.requires, lockedLabel: l.lockedLabel });   // requires: a story flag before it opens
        else { veil.material.color.setHex(0x8a8a8a); map.triggers.push({ x: l.x, z: l.z, r: 1.6, label: `${l.label} (the way is not open yet)`, to: null }); }
        map.spawns[l.spawn] = { x: l.x + Math.sin(l.facing ?? 0) * 3.2, z: l.z + Math.cos(l.facing ?? 0) * 3.2, facing: l.facing ?? 0 };
        l._veil = veil;
    }

    // Gathering spots: type → count, placed where they suit.
    for (const [type, count] of Object.entries({ stones: 2, ...(def.gather ?? {}) })) {   /* (0.64: loose stones in every region, to throw) */
        let n = 0;
        for (let i = 0; i < 3000 && n < count; i++) {
            const x = (rng() - 0.5) * SIZE * 0.85, z = (rng() - 0.5) * SIZE * 0.85, h = heightAt(x, z);
            if (type === 'fishing' ? (h > WATER - 0.5 || h < WATER - 3) : (h < WATER + 0.4 || h > 8)) continue;   /* fish in the water near the shore, the rest on land */
            if (reserved(x, z) || map.blockedAt(x, z, 1.1) || map.gatherSpots.some(s => Math.hypot(s.x - x, s.z - z) < 4)) continue;
            map.gatherSpots.push({ type, x, z, yields: def.gatherYields?.[type] });
            n++;
        }
    }

    // Doors: plain triggers into interiors (no archway), each with an arrival spawn.
    for (const [k, sp] of Object.entries(def.spawns ?? {})) map.spawns[k] = { ...sp };   // named arrival points (a starter village…)
    for (const d of def.doors ?? []) { map.triggers.push({ x: d.x, z: d.z, r: d.r ?? 1.4, label: d.label, to: d.to, spawn: d.toSpawn, requires: d.requires, lockedLabel: d.lockedLabel }); if (d.spawn) map.spawns[d.spawn] = { x: d.x, z: d.z + (d.out ?? 3), facing: d.facing ?? 0 }; }
    // Settlement buildings and street props.
    yield 'r339';
    for (const [bi, b] of (def.buildings ?? []).entries()) {
        if (bi % 4 === 3) yield 'r341';
        const g = buildHouse(b), y = heightAt(b.x, b.z);
        g.position.set(b.x, y, b.z); g.rotation.y = b.ry ?? 0; scene.add(g);
        const c = Math.cos(b.ry ?? 0), sn = Math.sin(b.ry ?? 0), hw = (b.w ?? 6) / 2, hd = (b.d ?? 5) / 2;
        /* (2026-12-19, the user: "the buildings half float in the air … check it everywhere") on a slope, a stone footing down
           to the lowest ground under it (its floor stays at its middle's height) */
        { let lo = y; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const lx = (i / 4 - 0.5) * 2 * hw, lz = (j / 4 - 0.5) * 2 * hd; lo = Math.min(lo, heightAt(b.x + lx * c + lz * sn, b.z - lx * sn + lz * c)); }
          if (y - lo > 0.12) { const fh = y - lo + 0.4, f = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.1, fh, hd * 2 + 0.1), FOOTING); f.position.y = -fh / 2 + 0.05; f.castShadow = f.receiveShadow = true; g.add(f); } }
        const corner = (lx, lz) => [b.x + lx * c + lz * sn, b.z - lx * sn + lz * c];
        const k = [corner(-hw, -hd), corner(hw, -hd), corner(hw, hd), corner(-hw, hd)];
        for (let i = 0; i < 4; i++) { const [ax, az] = k[i], [bx, bz] = k[(i + 1) % 4]; colliders.push({ ax, az, bx, bz, r: 0.2, kind: 'wall', y0: y - 1, y1: y + (b.h ?? 3.2) + 3, top: y + (b.h ?? 3.2) + 1.5 }); }   /* (top: what the Aether Drift meets — the roof, not the walkers' guard) */
        if (b.sign) map.stations.push({ mode: 'sign', text: b.signText ?? b.sign, pos: new THREE.Vector3(...[corner(0.95, hd + 0.8)].map(([px, pz]) => [px, y, pz])[0]) });
        if (b.interior) {   // (2026-12-02, TODO §10) a door on its front wall into its room (content/townInteriors.js), and where you come back out
            const iid = `${def.id}_in_${bi}`, [dx, dz] = corner(0, hd + 0.75), [ox, oz] = corner(0, hd + 2.4);
            map.triggers.push({ x: dx, z: dz, r: 1.0, label: `Enter — ${b.name ? b.name.replace(/\s*\(.*\)$/, '') : 'the house'}`, to: iid, spawn: 'enter' });
            map.spawns[`door:${iid}`] = { x: ox, z: oz, facing: b.ry ?? 0 };
        }
    }
    let propLights = 0, nProp = 0;
    yield 'r356';
    for (const pr of props) {
        if (++nProp % 8 === 0) yield 'r358';
        const g = buildProp(pr.type, pr), y = pr.float ? Math.max(heightAt(pr.x, pr.z), WATER - 0.3) : heightAt(pr.x, pr.z);   // float: boats ride the water
        g.position.set(pr.x, y, pr.z); g.rotation.y = pr.ry ?? 0; if (pr.scale) g.scale.setScalar(pr.scale); scene.add(g);   // scale: a prop made grand (the palace spires)
        if (g.userData.light && propLights < 10) {   // lamps, lava stairs, braziers light their surroundings (a few per map)
            const L = g.userData.light, pl = new THREE.PointLight(L.color ?? 0xffb860, L.i ?? 10, L.r ?? 9, 1.6);
            pl.position.set(pr.x + (L.x ?? 0) * Math.cos(pr.ry ?? 0), y + L.y, pr.z - (L.x ?? 0) * Math.sin(pr.ry ?? 0)); scene.add(pl); propLights++;
        }
        if (pr.type === 'citadel') {   // the great keep and its terrace hall
            for (const [x0, z0, x1, z1] of [[-22, -15, 22, 15], [22, 11.5, 38, 20.5]]) { const X0 = pr.x + x0, X1 = pr.x + x1, Z0 = pr.z + z0, Z1 = pr.z + z1;
                for (const [ax, az, bx, bz] of [[X0, Z0, X1, Z0], [X1, Z0, X1, Z1], [X1, Z1, X0, Z1], [X0, Z1, X0, Z0]]) colliders.push({ ax, az, bx, bz, r: 0.4, kind: 'wall', y0: y - 1, y1: y + 40 }); }
        }
        else if (pr.type === 'keep') { for (const [ax, az, bx, bz] of [[-4, -4, 4, -4], [4, -4, 4, 4], [4, 4, -4, 4], [-4, 4, -4, -4]]) { const c = Math.cos(pr.ry ?? 0), sn = Math.sin(pr.ry ?? 0), T = (lx, lz) => [pr.x + lx * c + lz * sn, pr.z - lx * sn + lz * c], [a1, a2] = T(ax, az), [b1, b2] = T(bx, bz); colliders.push({ ax: a1, az: a2, bx: b1, bz: b2, r: 0.3, kind: 'wall', y0: y - 1, y1: y + 12 }); } }
        else if (pr.type === 'arch' || pr.type === 'umbral_arch' || pr.type === 'dead_gate' || pr.type === 'ancient_door') { const c = Math.cos(pr.ry ?? 0), sn = Math.sin(pr.ry ?? 0), off = pr.type === 'arch' || pr.type === 'umbral_arch' ? 2.1 : pr.type === 'dead_gate' ? 3 : 0;
            if (off) for (const sx of [-1, 1]) addCollider({ x: pr.x + sx * off * c, z: pr.z - sx * off * sn, r: 0.7, kind: 'wall' }, 6);
            else colliders.push({ ax: pr.x - 4.5 * c, az: pr.z + 4.5 * sn, bx: pr.x + 4.5 * c, bz: pr.z - 4.5 * sn, r: 1.0, kind: 'wall', y0: y - 1, y1: y + 12 }); }
        else if (pr.type === 'stone_wall') { const c = Math.cos(pr.ry ?? 0), sn = Math.sin(pr.ry ?? 0), l = (pr.len ?? 4) / 2; colliders.push({ ax: pr.x - l * c, az: pr.z + l * sn, bx: pr.x + l * c, bz: pr.z - l * sn, r: 0.6, kind: 'wall', y0: y - 1, y1: y + 4 }); }
        else if (pr.type === 'ruin_wall') { const c = Math.cos(pr.ry ?? 0), sn = Math.sin(pr.ry ?? 0), l = (pr.len ?? 4) / 2; colliders.push({ ax: pr.x - l * c, az: pr.z + l * sn, bx: pr.x + l * c, bz: pr.z - l * sn, r: 0.4, kind: 'wall', y0: y - 1, y1: y + 3 }); }
        else if (pr.type === 'fence') { const c = Math.cos(pr.ry ?? 0), sn = Math.sin(pr.ry ?? 0), l = (pr.len ?? 4) / 2; colliders.push({ ax: pr.x - l * c, az: pr.z + l * sn, bx: pr.x + l * c, bz: pr.z - l * sn, r: 0.15, kind: 'hop', y0: y - 1, y1: y + 1.1 }); }
        else if (PROP_R[pr.type]) addCollider({ x: pr.x, z: pr.z, r: PROP_R[pr.type], kind: 'wall' }, 2.5);
    }

    yield 'r379';
    // Signs to read (amo spawns.signs).
    for (const sg of def.signs ?? []) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.08), flat(0x8a7a5a)); post.position.set(sg.x, heightAt(sg.x, sg.z) + 0.5, sg.z); post.castShadow = true; scene.add(post);
        map.stations.push({ mode: 'sign', id: sg.id, text: sg.text, pos: new THREE.Vector3(sg.x, heightAt(sg.x, sg.z), sg.z) });
    }
    map.weatherDef = { id: def.id, biome: def.biome ?? 'temperate' };
    map.lava = def.lava ? WATER : null;   // the 'water' here burns (main.js hurts whoever wades in)

    // Monoliths (fast travel gates).
    map.gates = (def.gates ?? []).map(g => ({ ...g }));
    const monoliths = map.gates.map(g => {
        addCollider({ x: g.x, z: g.z, r: 0.55, kind: 'wall' }, 3.2);
        map.stations.push({ mode: 'gate', key: g.id, pos: new THREE.Vector3(g.x, heightAt(g.x, g.z), g.z) });
        map.spawns[`gate:${g.id}`] = gateSpawn(g, undefined, (x, z, r) => !colliderAt(colliders, x, z, r, heightAt(x, z) + 1), (x, z) => !trees.some(t => t.kind !== 'dead' && Math.hypot(t.x - x, t.z - z) < 1.8 * t.s));
        return { g, m: buildMonolith(scene, g, heightAt(g.x, g.z)) };
    });

    yield 'r397';
    // Actors.
    for (const a of def.actors ?? []) {
        if (a.type === 'wolves') map.hittables.push(...createWolves({ scene, map, rng, den: a.den, count: a.count ?? 3 }));
        else if (a.type === 'deer') a.homes.forEach((home, i) => { const d = createDeer({ home, stag: i === 0, rng, map }); scene.add(d.root); map.hittables.push(d); });
        else if (a.type === 'shadows') { map.shadows = yield* createShadowsSteps({ scene, map, rng, posts: a.posts }); map.hittables.push(...map.shadows.list); }
        else if (a.type === 'werewolves') map.hittables.push(...createWerewolves({ scene, map, rng, den: a.den, count: a.count ?? 4 }));
        else if (a.type === 'beasts') map.hittables.push(...createBeasts({ scene, map, rng, type: a.kind, posts: a.posts }));
        yield 'actor';   // (a pack at a time: Duskmeet's in one go were ~0.4 s)
    }
    for (const h of map.hittables) if (h.root) h.root.userData.dynamic = true;
    yield 'r407';
    map.batch = yield* bakeStaticSteps(scene);
    yield 'r409';
    map.nav = yield* createNavSteps({ colliders, passable: map.passable, half });
    yield 'r411';
    // the grass's ground (Look › Grass and wind): the drawn triangle under a point, its height, slope and colour; none in a house
    map.grassAt = (x, z, Q) => {
        const ci = Math.floor((x + half) / CH), cj = Math.floor((z + half) / CH), G = ci >= 0 && ci < NCH && cj >= 0 && groundGrid[cj * NCH + ci]; if (!G) return false;
        const st = CH / CSEG, n1 = CSEG + 1, u = (x + half - ci * CH) / st, v2 = (z + half - cj * CH) / st, i = Math.min(CSEG - 1, Math.floor(u)), j = Math.min(CSEG - 1, Math.floor(v2)), fx = u - i, fz = v2 - j;
        const a = j * n1 + i, low = fx + fz < 1, p = low ? a : a + n1 + 1, qx = low ? a + 1 : a + n1, qz = low ? a + n1 : a + 1, wx = low ? fx : 1 - fx, wz = low ? fz : 1 - fz, w0 = 1 - wx - wz, s = low ? 1 : -1, H = G.P, C = G.C, W = G.W;
        for (let k = 0; k < 2; k++) if (W[p * 2 + k] * w0 + W[qx * 2 + k] * wx + W[qz * 2 + k] * wz > -0.25) return false;   /* (none on a trail or a street) */
        Q.r = C[p * 3] * w0 + C[qx * 3] * wx + C[qz * 3] * wz; Q.g = C[p * 3 + 1] * w0 + C[qx * 3 + 1] * wx + C[qz * 3 + 1] * wz; if (Q.g < Q.r * 1.2) return false;
        Q.b = C[p * 3 + 2] * w0 + C[qx * 3 + 2] * wx + C[qz * 3 + 2] * wz;
        const h0 = H[p * 3 + 1], hx = H[qx * 3 + 1], hz = H[qz * 3 + 1]; Q.h = h0 * w0 + hx * wx + hz * wz; Q.nx = -s * (hx - h0) / st; Q.nz = -s * (hz - h0) / st;
        return !indexOf(def).buildings(x, z).some(b => rectDist(b, x, z) < 0.3);
    };
    map.mapInfo = {
        half, water: WATER, ground: [1, 3, 5].map(i => parseInt((P.grassA ?? '#4d7a35').slice(i, i + 2), 16)), trees: trees.map(t => [t.x, t.z, t.kind === 'pine' || t.kind === 'dead' ? 1 : 0]),
        groundAt: (x, z) => roadInfo(def, x, z)?.kind ?? null,
        buildings: (def.buildings ?? []).map(b => { const r = Math.abs(Math.sin(b.ry ?? 0)) > 0.7, w = (r ? b.d : b.w) ?? 6, d = (r ? b.w : b.d) ?? 5; return { x0: b.x - w / 2, z0: b.z - d / 2, x1: b.x + w / 2, z1: b.z + d / 2 }; }),
        landmarks: [...(def.landmarks ?? []), ...(def.buildings ?? []).filter(b => b.name).map(b => ({ name: b.name, x: b.x, z: b.z, icon: 'house' })), ...links.map(l => ({ name: l.label.replace(/^To /, '→ '), x: l.x, z: l.z, icon: 'gate' })), ...map.gates.map(g => ({ name: g.label, x: g.x, z: g.z, icon: 'stones' }))],
    };

    yield 'r419';
    if (def.people?.length) map.town = yield* createVillagersSteps({ scene, map, people: def.people, rng, buildings: def.buildings });   // townsfolk: merchants, innkeepers, villagers
    map.update = (t, dt, ctx) => {
        map.town?.update?.(dt, ctx);
        for (const h of map.hittables) h.update(dt, ctx);
        map.shadows?.update(dt);
        const S = shell.update(dt, ctx);
        for (const { g, m } of monoliths) m.update(t, (ctx.attunedGates ?? []).includes(g.id));
        for (const l of links) l._veil.material.opacity = 0.14 + Math.sin(t * 2) * 0.06;
        if (mist) mist.forEach((m, i) => { m.material.map.offset.set(t * (0.004 + i * 0.002), t * (0.002 - i * 0.0015)); });
        if (motes) {
            const mp = motes.mp, sd = motes.seed; for (let i = 0; i < sd.length; i++) { const s = sd[i], x = s[0], y = s[1], z = s[2], ph = s[3]; s.g ??= heightAt(x, z); mp[i * 3] = x + Math.sin(t * 0.3 + ph) * 2; mp[i * 3 + 1] = s.g + 0.6 + y + Math.sin(t * 0.7 + ph) * 0.5; mp[i * 3 + 2] = z + Math.cos(t * 0.25 + ph) * 2; }   /* (the ground under each mote looked up once: every mote's height every frame was a fifth of the frame's work; 2026-12-10) */
            motes.pts.geometry.attributes.position.needsUpdate = true;
            motes.pts.material.opacity = 0.35 + 0.55 * S.night + 0.2;
        }
    };
    return map;
}
