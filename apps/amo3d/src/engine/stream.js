// The open world's streaming engine — stage W1 of docs/3d/OPEN_WORLD_PLAN.md: a prototype on a test continent (no
// lore), to measure on the phone whether a seamless world holds up.
//   · the world is cut into TILE-metre tiles; only those within VIEW tiles of the player exist;
//   · level of detail by distance: near tiles ~2.7 m between vertices, middle ~8 m, far ~21 m; every tile carries a
//     skirt (its edge dropped 6 m) so the seams between levels never show a crack;
//   · tiles are built off the critical path: a few rows at a time, SLICE_MS of each frame, the nearest first (no stutter
//     walking, nor flying the Aether Drift);
//   · trees and rocks: instanced per near tile, with their colliders; far tiles are bare (the fog hides them);
//   · one water plane follows the player;
//   · no floating origin: at Eldoria's planned size (±3.75 km) float precision stays ~0.5 mm — not needed yet.
// The map object has the same shape as a region's, so the player, the camera and the HUD use it unchanged.
import { treeForm } from '../content/treeForm.js';
import { landLook } from './landLook.js';
import { wayLook } from './pathLook.js';
import { worldTreeShapes, white, bushShapes } from '../content/gladeTrees.js';
import { WILD_WIND } from '../content/wildTrees.js';
import { createGrass } from '../content/gladeGrass.js';
import { createLightPool } from './lightPool.js';
import { setLevelContext } from '../content/actors/enemyCore.js';
import * as THREE from 'three';
import { settings } from './settings.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { flat, mulberry32, colliderAt, pushOut, fbm, LITE, overlap, disposeGeometries } from './lib.js';
import { createOutdoorShell } from './outdoor.js';
import { splitBigSteps } from './batch.js';
import { treeKinds, treeLods } from '../content/models/flora.js';
import { coreOf, registerCore, CORPSE_S } from '../content/actors/enemyCore.js';
import { createRoadStrips, tileSampler } from './roadStrips.js';
import { look, windy, forcedLook, seeThrough } from './look.js';

const TILE = 128, VIEW = 6, SLICE_MS = 6, WATER = -2, SWIM_DEPTH = 1.35, NOSLOPE = { k: 0, dx: 0, dz: 0 };
const KIND_ORDER = ['pine', 'broad', 'birch', 'dead', 'palm', 'banana', 'cactus', 'bush'];   // (the tree kinds a biome may grow: content/models/flora.js)
const LOD = d => (d <= 1 ? 48 : d <= 3 ? 16 : 6);   // segments per tile edge by ring distance

// The test continent: rolling land, a ridged mountain range, valleys, a coast all round (size × size metres).
export function continentHeight(size) {
    const half = size / 2;
    return (x, z) => {
        const r = Math.max(Math.abs(x), Math.abs(z)) / half;   // 0 at the centre, 1 at the edge
        const coast = Math.min(1, Math.max(0, (1 - r) * 6));     // the land falls into the sea near the edge
        const base = fbm(x * 0.0016, z * 0.0016, 5) * 46 - 6;
        const rm = fbm(x * 0.0007 + 31, z * 0.0007 - 17, 2);      // where the mountains are
        const ridge = Math.pow(1 - Math.abs(fbm(x * 0.0032 + 9, z * 0.0032 + 4, 4) * 2 - 1), 2.5) * 170 * Math.min(1, Math.max(0, rm - 0.38) * 4);
        const valley = -Math.pow(Math.max(0, 0.08 - Math.abs(fbm(x * 0.0011 - 5, z * 0.0011 + 8, 3) - 0.5)) / 0.08, 2) * 9;   // winding valleys
        return (base + ridge + valley) * coast + (WATER - 6) * (1 - coast);
    };
}

// Stamps (W2.2): an existing place map set into the world. Lazy stamps give { make: () => map, heightAt: pure local
// height } and are built only when the player comes within BUILD_R of them (their ground is known from the start). { id, map, ox, oy, oz, rect: [x0, z0, x1, z1] (the place's
// own coordinates), drop: Set of trigger targets that are now part of the world (walked to, not loaded) }.
// prepStamp fills in the world rect; stampHeights wraps the world's height so the place's ground rules inside its rect
// and blends back to the world over B metres outside it.
// Nature has no right angles: a place's footprint is not its rect but a rounded, wobbling shape inside it — a
// superellipse (st.round: 2.4 soft … 6 nearly square, for a walled city) whose radius wanders with the angle (st.wobble).
export function prepStamp(st) {
    st.X0 = st.ox + st.rect[0]; st.Z0 = st.oz + st.rect[1]; st.X1 = st.ox + st.rect[2]; st.Z1 = st.oz + st.rect[3];
    st.cx = (st.X0 + st.X1) / 2; st.cz = (st.Z0 + st.Z1) / 2; st.ha = (st.X1 - st.X0) / 2; st.hb = (st.Z1 - st.Z0) / 2;
    st.round ??= 2.6; st.wobble ??= 0.07;
    let h = 0; for (const c of st.id) h = (h * 31 + c.charCodeAt(0)) % 9973; st.seedA = h / 9973 * 6.283;
    return st;
}
// How far outside the footprint (metres, negative inside).
export function edgeDist(st, x, z) {
    const u = (x - st.cx) / st.ha, v = (z - st.cz) / st.hb, n = st.round, s0 = st.seedA, th = Math.atan2(v, u);
    const rho = Math.pow(Math.pow(Math.abs(u), n) + Math.pow(Math.abs(v), n), 1 / n);
    const wob = 1 - st.wobble * (0.6 + 0.5 * Math.sin(3 * th + s0) + 0.3 * Math.sin(5 * th + 2 * s0) + 0.2 * Math.sin(7 * th + 3 * s0)) / 1.6;
    return (rho / wob - 1) * Math.min(st.ha, st.hb);
}
const inShape = (st, x, z, m = 0) => inRect(st, x, z, m) && edgeDist(st, x, z) <= m;
const hOf = st => st.heightAt ?? st.map.heightAt;
const BUILD_R = 450;
const UNLOAD_R = 1100, UNLOAD_S = 20;   /* (a place built again only past BUILD_R: no building and unloading back and forth at one edge) */
// A piece that never moves leaves three's per-frame matrix pass (2026-12-10: ~6,500 objects in the open world, every
// matrix recomputed every frame — ~1.4 ms on a PC, several on a phone): its matrices computed once, then left alone.
const freeze = o => { o.updateMatrix(); o.updateMatrixWorld(true); o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; };
const hev = (...e) => { const H = globalThis.__hitch; if (H?.on) H.ev.push(e); };   // (the hitch recorder: engine/loop.js)
const STEP_MS = 6;   // a lazy place's building per frame (buildStep)
const SMALL_I = LITE ? 80 : 140;   /* scattered small things (rocks, bushes, flowers, ferns), by 64 m block */
const SMALL_M = LITE ? 120 : 170;   // small static props (bounding radius < 1.6 m) are drawn only this close   // a lazy place is built when you come this near its footprint
const inRect = (st, x, z, m = 0) => x >= st.X0 - m && x <= st.X1 + m && z >= st.Z0 - m && z <= st.Z1 + m;
const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// Natural ground (2026-12-10, the user: "no straight line where the trees suddenly stop and snow — a world coherent with
// nature"): the land's grass gives way to bare rock, then to snow, over wide ragged bands whose heights wander from slope
// to slope (never a contour line); steep faces bare, snow only where it can lie. lines(x, z) is shared with the trees, so
// a forest thins out and stops below the rock, never on it.
const NG_SNOW = new THREE.Color('#e8ecf0'), NG_ROCK = new THREE.Color('#77726b');
export function naturalLines(x, z) {
    const big = fbm(x * 0.004 + 7, z * 0.004 - 3, 2) - 0.5, fine = fbm(x * 0.07 + 1, z * 0.07 + 2, 2) - 0.5;
    return { rock: 92 + big * 36 + fine * 10, snow: 128 + big * 40 + fine * 14 };   // (mountain heights: a forest plateau at 50 m stays a forest — it was rock from 40 m, snow from 62)
}
export function naturalGround(b, x, z, h, slope, col, L = naturalLines(x, z)) {
    if (b) col.copy(b.gA).lerp(b.gB, fbm(x * 0.02, z * 0.02, 2)); else col.setRGB(0.36, 0.52, 0.25);
    /* (2026-12-27: never one flat colour — bare earth worn through, dry and lush patches, a paler crest) */
    const m1 = fbm(x * 0.055 + 13, z * 0.055 - 7, 3), m2 = fbm(x * 0.16 - 4, z * 0.16 + 19, 2);
    if (b?.dirt) col.lerp(b.dirt, 0.42 * sm(0.66, 0.74, m1 * 0.6 + m2 * 0.4 + slope * 0.1));
    const r = Math.max(sm(L.rock - 10, L.rock + 8, h), sm(0.6, 0.95, slope));
    if (r > 0) col.lerp(b ? b.rock : NG_ROCK, r);
    const sn = sm(L.snow - 7, L.snow + 8, h) * (1 - sm(0.9, 1.4, slope));
    if (sn > 0) col.lerp(NG_SNOW, sn);
    return col;
}
// A stamp's paths [[ax, az, bx, bz, halfWidth]] (local): a trail cut through an old map's border, from a (inside) out
// to b (in the blend ring), its floor running straight from the place's ground at a to the land's at b.
function cutPaths(st, worldH, x, z, h) {
    for (const [ax, az, bx, bz, w] of st.paths ?? []) {
        const lx = x - st.ox, lz = z - st.oz, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
        const t = Math.max(0, Math.min(1, ((lx - ax) * dx + (lz - az) * dz) / L2));
        const d = Math.hypot(lx - (ax + dx * t), lz - (az + dz * t));
        if (d > w * 2.2) continue;
        const ha = hOf(st)(ax, az) + st.oy, hb = worldH(bx + st.ox, bz + st.oz);
        const floor = ha + (hb - ha) * t, k = 1 - sm(w, w * 2.2, d);
        h = Math.min(h, h + (floor - h) * k);
    }
    return h;
}
const RING_MAX = 300;   // the widest a place's blend ring grows (m)
// An overlay place (st.overlay: a bandit camp, a farm, the Summit's pass and cairns, a wayside shrine): things set on the
// land as it stands — its creatures, walls, stations and story as any place's, but no ground of its own: the land's
// height and colours carry on under it (its heightAt is the land's), and only the land's own trees keep out of it.
export function stampHeights(worldH, stamps, B = 60, keepAt = null, forceAt = null) {
    stamps = stamps.filter(st => !st.overlay);   // forceAt(x, z) 0…1: where the land keeps its own height through a ring right up to the edge (a road leaving a place)   // keepAt(x, z, h) 0…1: where the land keeps its own height through a ring (rivers, open water)
    return (x, z) => {
        for (const st of stamps) if (st.paths && inRect(st, x, z, B)) return cutPaths(st, worldH, x, z, rawStamp(x, z));
        return rawStamp(x, z);
    };
    function rawStamp(x, z) {
        for (const st of stamps) if (inShape(st, x, z)) return hOf(st)(x - st.ox, z - st.oz) + st.oy;   // inside a place: its own ground
        // in the rings round places: each place within reach pulls the land toward its edge's height, as strongly as its ring
        // is near (1 at its edge, 0 at the ring's end); the pulls shared, so where two rings meet there is no step
        // (0.61: the nearest place alone used to decide — a 6 m step on the East Road's road where Thaloria's ring gave way to its)
        let w = null, pull = 0, sum = 0, tot = 0, bd = Infinity;
        for (const st of stamps) {
            if (!inRect(st, x, z, RING_MAX * Math.max(st.ha, st.hb) / Math.min(st.ha, st.hb))) continue;   // (edgeDist counts in the place's short half-axis: a long place's ring reaches farther than a plain margin)
            const d = edgeDist(st, x, z);
            if (d >= RING_MAX) continue;
            if (w === null) w = worldH(x, z);
            // the place's ground at the nearest edge point (stepped back along the line to its middle)
            const L = Math.hypot(x - st.cx, z - st.cz) || 1, back = Math.min(L, d + 0.05), ex = x - (x - st.cx) / L * back, ez = z - (z - st.cz) / L * back;
            const edge = hOf(st)(ex - st.ox, ez - st.oz) + st.oy;
            // the ring as wide as the difference needs (~7 m of ring a metre of height, at least the place's own blend): a
            // gentle bank wherever the place sits above or below the land, never a steep one
            const Bb = Math.min(st.ringMax ?? RING_MAX, Math.max(st.blend ?? B, Math.abs(w - edge) * 7));   // (ringMax: a place at a mountain's foot — the Summit's Approach — lets the mountain stand close)
            if (d >= Bb) continue;
            const p = 1 - sm(0, Bb, d);
            pull = Math.max(pull, p); const k = p * p / ((d + 2) * (d + 2)); sum += k * (edge - w); tot += k;   /* (the nearer place weighs more, and at its edge alone: no step at the edge) */ bd = Math.min(bd, d);
        }
        if (w === null) return worldH(x, z);
        if (!pull) return w;
        const ring = w + sum / tot * pull, keep = keepAt ? keepAt(x, z, w) * sm(4, 40, bd) : 0;   // (each place's pull weighted by its strength; the strongest sets how far the land goes toward them)
        const out = keep > 0 ? ring + (w - ring) * keep : ring, f = forceAt ? forceAt(x, z) : 0;
        return f > 0 ? out + (w - out) * f : out;   // (where the land is lower the ramp only adds — a mountain's flanks; where it is higher it comes down to the edge: never a step)
    }
}

// Hooks for a real world (content/world/eldoria.js): spawn {x,z,facing}; clearAt(x,z) — no trees here (roads, a town's
// plateau); groundColor(x,z,h,col) — paint a road or a place (return true when painted); places [{name,x,z}] — markers
// standing where a place will be built (W2.1), named when you come near.
export function createStreamWorld({ id = 'stream_test', name = 'Open world test', size = 4096, seed = 4242, heightAt = continentHeight(size), spawn = null, clearAt = null, groundColor = null, places = [], stamps = [], chart = null, mood = null, biomeAt = null, lookAt = null, grassClear = null, grassOn = null, waterTint = 0x2b6480, spawnWild = null, extraGather = [], haunts = [], walls = [], levelAt = null, roads = null, trails = null, bake = null, landDress = null, steep = Infinity, steepOff = null, quality = { foliage: 1, shadows: true, shadowMap: 2048, shadowRange: 48, fogFar: 1, particles: 1 } } = {}) {
    const scene = new THREE.Scene();
    // (2026-12-10) the per-frame matrix pass walks only what is shown: ~85% of the world's objects are hidden at any time
    // (sleeping places, far people, small props past their reach) and three updated them all. A hidden branch whose
    // parent moved is marked, and catches up the frame it shows again.
    const baseUMW = THREE.Object3D.prototype.updateMatrixWorld;
    const visibleWorld = (o, force) => {
        if (o.updateMatrixWorld !== baseUMW && o !== scene) { o.updateMatrixWorld(force); return; }   // (a skinned mesh, a camera: their own, which keep their extra matrices in step)
        if (o.matrixAutoUpdate) o.updateMatrix();
        if (o.matrixWorldNeedsUpdate || force) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); o.matrixWorldNeedsUpdate = false; force = true; }
        const ch = o.children;
        for (let i = 0; i < ch.length; i++) { const c = ch[i]; if (c.visible) { if (c.matrixWorldAutoUpdate || force) visibleWorld(c, force); } else if (force) c.matrixWorldNeedsUpdate = true; }
    };
    scene.updateMatrixWorld = function (force) { visibleWorld(this, force); };
    const shell = createOutdoorShell(scene, { quality, mood: mood ?? { fog: '#c8d4d8', fogNear: 160, fogFar: 700, fogMix: 0.55 } });
    const VIEWQ = quality.view ?? VIEW, TREE_DETAIL = quality.treeDetail ?? 2, PLACE_R = quality.placeR ?? null;   /* (the quality's reach: engine/quality.js) */
    const TREE_NEAR = LITE ? 100 : TREE_DETAIL < 2 ? 140 : 180;   /* (a place's trees at their own detail this close: farther, low-poly crowns) */
    const lights = createLightPool(scene, quality.lights ?? (quality.name === 'low' ? 4 : 8));   // only the nearest lamps really light (a phone can't afford them all on every pixel)
    const half = size / 2, NT = Math.ceil(size / TILE);
    // the world's own walls (barriers along mountain crests, a lighthouse…): bucketed by tile once; add() for later ones
    const wallB = new Map();
    const collCache = new Map(); let collFrame = -1;   /* (coll's lists, a frame's: below) */
    function addWall(c) {
        collFrame = -1;   /* (coll's lists made again) */
        const x0 = Math.min(c.ax ?? c.x, c.bx ?? c.x) - (c.r ?? 1), x1 = Math.max(c.ax ?? c.x, c.bx ?? c.x) + (c.r ?? 1), z0 = Math.min(c.az ?? c.z, c.bz ?? c.z) - (c.r ?? 1), z1 = Math.max(c.az ?? c.z, c.bz ?? c.z) + (c.r ?? 1);
        for (let tz = Math.floor((z0 + half) / TILE); tz <= Math.floor((z1 + half) / TILE); tz++) for (let tx = Math.floor((x0 + half) / TILE); tx <= Math.floor((x1 + half) / TILE); tx++) { const k = `${tx},${tz}`; if (!wallB.has(k)) wallB.set(k, []); wallB.get(k).push(c); }
    }
    for (const c of walls) addWall(c);
    const tiles = new Map();   // key → { tx, tz, lod, mesh, trees: [], colliders: [] }
    // Ground cleared at run time (0.68 H1: a stable's yard): no tree grows within r of (x, z); the tiles there re-grow their trees
    const clearings = [];
    const cleared = (x, z) => { for (const c of clearings) if ((x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) return true; return false; };
    function addClearing(x, z, r) {
        clearings.push({ x, z, r }); collFrame = -1;
        for (const t of tiles.values()) { const x0 = t.tx * TILE - half, z0 = t.tz * TILE - half;
            if (t.lod !== null && x + r > x0 && x - r < x0 + TILE && z + r > z0 && z - r < z0 + TILE) { t.reflora = true; if (active?.t === t) active = null; queue.unshift({ t, lod: t.lod, d: 0 }); } }
    }
    const queue = [];
    const K = treeKinds();
    const terrainMat = landLook(flat(0xffffff, { vertexColors: true })); terrainMat.userData.horizon = true;   /* (engine/fogCull.js) */
    /* (2026-12-13, the user: "roads defined") each road a strip of its own on the near tiles (engine/roadStrips.js) */
    const roadStrips = roads ? createRoadStrips({ ...roads, TILE, half, skip: (x, z, h) => h < WATER + 0.8 || stamps.some(st => !st.overlay && inShape(st, x, z) && edgeDist(st, x, z) < -5) || !!roads.skip?.(x, z, h),   /* (none on water, none in a place but its first 5 m, under its ground: no gap where the land shows through at the outline; it has its own streets; past a signpost, a milestone or a farm it runs on: they stand on the land itself) */
        plainAt: (x, z) => { let k = 0; for (const st of stamps) if (!st.overlay && inRect(st, x, z, 20)) k = Math.max(k, 1 - sm(2, 18, edgeDist(st, x, z))); return k; } }) : null;
    const footStrips = trails ? createRoadStrips({ ...trails, TILE, half, styleAt: () => 'dirt', hw: 0.8, narrow: true, plainAt: () => 1, skip: (x, z, h) => h < WATER + 0.5 || stamps.some(st => !st.overlay && inShape(st, x, z) && edgeDist(st, x, z) < -5) }) : null;   /* (worn trails: no ruts, no stones) */
    const cGrassA = new THREE.Color('#4d7a35'), cGrassB = new THREE.Color('#7aa04a'), cRock = new THREE.Color('#77726b'), cSand = new THREE.Color('#9a8a62'), cSnow = new THREE.Color('#e8ecf0'), col = new THREE.Color();
    const water = new THREE.Mesh(new THREE.PlaneGeometry(VIEWQ * TILE * 2.4, VIEWQ * TILE * 2.4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: waterTint, transparent: true, opacity: 0.82, roughness: 0.12, metalness: 0.15 }));
    water.position.y = WATER; water.userData.dynamic = true; scene.add(water);
    /* (2026-12-20, the user) the glade's water everywhere: the 0.69 ripples looked pixelated and showed from too far */
    const stats = { built: 0, lastMs: 0, maxMs: 0 };
    // Place markers (W2.1): a tall pale stone with a glow where each place will be built; its name when you are near.
    const markerMat = new THREE.MeshStandardMaterial({ color: 0xe8e0c8, emissive: 0xb8a060, emissiveIntensity: 0.6, flatShading: true });
    const markers = places.filter(p => !p.noMarker && !stamps.some(st => inRect(st, p.x, p.z, 10))).map(p => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.0, 9, 6), markerMat); let mx = p.x, mz = p.z; for (let r = 0, k = 0; r < 80 && heightAt(mx, mz) < WATER + 0.8; r += 4, k++) { mx = p.x + Math.cos(k * 2.4) * r; mz = p.z + Math.sin(k * 2.4) * r; }   // (on dry ground: a river's name stands on its bank)
        m.position.set(mx, heightAt(mx, mz) + 4.5, mz); m.castShadow = true; scene.add(m); return { ...p, m }; });
    const nameEl = document.createElement('div');
    nameEl.style.cssText = 'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:30;font:calc(20px * var(--ui, 1)) Georgia,serif;letter-spacing:.12em;color:#f3e2b0;text-shadow:0 2px 6px #000;pointer-events:none;opacity:0;transition:opacity .6s';
    document.body.append(nameEl);

    // Under a stamped place the world's own ground sinks out of sight (the place's detailed ground shows), ramping down
    // over the rect's first metres so the seam stays tight.
    function sinkAt(x, z) {
        for (const st of stamps) if (st.built && !st.overlay && inShape(st, x, z)) return 0.12 + 8 * sm(3, 9, -edgeDist(st, x, z));   // (just under the place's ground for its first 3 m: no crack along the outline)
        return 0;
    }
    const stamped = (x, z, m = 4) => stamps.some(st => inShape(st, x, z, m));
    // A material cut to a place's rounded footprint (fragments outside it are discarded) — same shape as edgeDist.
    function shapeClip(m, st) {
        if (m.userData.shapeClip) return; m.userData.shapeClip = true;
        const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey?.bind(m);
        m.onBeforeCompile = (sh, r) => {
            prev?.(sh, r);
            Object.assign(sh.uniforms, { uSC: { value: new THREE.Vector4(st.cx, st.cz, st.ha, st.hb) }, uSP: { value: new THREE.Vector3(st.round, st.wobble, st.seedA) } });
            sh.vertexShader = 'varying vec3 vSW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
                vec4 sw = vec4(transformed, 1.0);
                #ifdef USE_INSTANCING
                    sw = instanceMatrix * sw;
                #endif
                vSW = (modelMatrix * sw).xyz;`);
            sh.fragmentShader = 'varying vec3 vSW;\nuniform vec4 uSC;\nuniform vec3 uSP;\n' + sh.fragmentShader.replace('void main() {', `void main() {
                vec2 q = (vSW.xz - uSC.xy) / uSC.zw; float n = uSP.x, th = atan(q.y, q.x);
                float rho = pow(pow(abs(q.x), n) + pow(abs(q.y), n), 1.0 / n);
                float wob = 1.0 - uSP.y * (0.6 + 0.5 * sin(3.0 * th + uSP.z) + 0.3 * sin(5.0 * th + 2.0 * uSP.z) + 0.2 * sin(7.0 * th + 3.0 * uSP.z)) / 1.6;
                float dEdge = (rho / wob - 1.0) * min(uSC.z, uSC.w);
                float rag = 0.5 + 0.25 * sin(vSW.x * 0.37 + vSW.z * 0.11) + 0.15 * sin(vSW.z * 0.83 - vSW.x * 0.29) + 0.1 * sin((vSW.x + vSW.z) * 1.7);
                if (dEdge > -2.5 * rag) discard;`);
        };
        m.customProgramCacheKey = () => 'shapeClip|' + (prevKey?.() ?? '');   // (the same code for every place — its shape is in uniforms: one program for all, not one per place; 2026-12-10)
        m.needsUpdate = true;
    }
    // A built place's unchanging pieces merged by material (a region map is hundreds of small meshes: one draw call each
    // on a phone). Left alone: anything dynamic (tagged, or under a tagged group), instanced, skinned, transparent, or
    // a material used by fewer than four meshes (most things that animate have their own).
    function* staticBatch(g, st = null) {   // (a generator: yields every few ms — New Ravenspire's merge was ~0.1 s in one go; 2026-12-10)
        let ty = performance.now(); const over = () => { if (performance.now() - ty < 4) return false; ty = performance.now(); return true; };
        yield* splitBigSteps(g);   /* (a hand-built place's one ground sheet, cut into 64 m pieces: engine/batch.js) */
        ty = performance.now();
        const groups = new Map(), m4 = new THREE.Matrix4(), inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
        g.updateMatrixWorld(true);
        const mid = o => { const gg = o.geometry; if (!gg.boundingSphere) gg.computeBoundingSphere(); return gg.boundingSphere.center.clone().applyMatrix4(o.matrixWorld); };   /* (where a piece's geometry is, not its origin: a baked block's origin is the place's) */
        const all = []; g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.material.transparent && !o.morphTargetInfluences) all.push(o); });
        for (const o0 of all) { if (over()) yield 'batch0'; (o => {
            for (let p = o; p && p !== g; p = p.parent) if (p.userData.dynamic || p.userData.veil) return;
            const mt = o.material;
            if (mt.userData.ownLook) return;   /* (a ground with a shader of its own: pathLook.js) */
            // plain, unlit-free pieces (a colour, no texture, no glow): coloured per vertex and merged per 64 m block, whatever
            // their colour — a forest of trees each its own green becomes a few meshes
            const plain = (mt.isMeshStandardMaterial || mt.isMeshLambertMaterial) && !mt.map && !(mt.emissive && mt.emissive.getHex() && mt.emissiveIntensity > 0);   /* (2026-12-06: Lambert too — the low preset's flat colours; New Ravenspire on low was 9 city-wide meshes, 300k triangles drawn whole) */
            if (plain) {
                const c = mid(o);
                const key = 'plain|' + mt.flatShading + '|' + mt.side + '|' + (mt.userData.shapeClip ? 'clip' : '') + '|' + Math.floor(c.x / 64) + ',' + Math.floor(c.z / 64);   // (pieces cut to the place's outline merge only with each other)
                (groups.get(key) ?? groups.set(key, []).get(key)).push(o); return;
            }
            const look = mt.isShaderMaterial ? mt.uuid : [mt.type, mt.color?.getHexString(), mt.emissive?.getHexString(), mt.emissiveIntensity, mt.vertexColors, mt.flatShading, mt.side, mt.map?.uuid, mt.roughness, mt.metalness].join('/');   // same look, whatever the object
            const c2 = mid(o);   // (and by 128 m block: what is behind you or past the fog is not drawn)
            const key = look + '|' + Object.keys(o.geometry.attributes).sort().join(',') + '|' + (o.geometry.index ? 'i' : 'n') + '|' + Math.floor(c2.x / 128) + ',' + Math.floor(c2.z / 128);
            (groups.get(key) ?? groups.set(key, []).get(key)).push(o);
        })(o0); }
        const plainMats = new Map();
        for (const [key, list] of groups) {
            const plain = key.startsWith('plain|');
            if (list.length < (plain ? 2 : 4)) continue;
            const geos = []; for (const o0 of list) { if (over()) yield 'batch1'; geos.push((o => {
                m4.multiplyMatrices(inv, o.matrixWorld); let g2 = o.geometry.clone().applyMatrix4(m4);
                if (!plain) return g2;
                if (g2.index) g2 = g2.toNonIndexed();
                const c = o.material.color, n = g2.attributes.position.count, vc = g2.attributes.color, cs = new Float32Array(n * 3);
                for (let i = 0; i < n; i++) { const k = o.material.vertexColors && vc ? [vc.getX(i), vc.getY(i), vc.getZ(i)] : [1, 1, 1]; cs[i * 3] = c.r * k[0]; cs[i * 3 + 1] = c.g * k[1]; cs[i * 3 + 2] = c.b * k[2]; }
                for (const a of Object.keys(g2.attributes)) if (a !== 'position' && a !== 'normal') g2.deleteAttribute(a);
                if (!g2.attributes.normal) g2.computeVertexNormals();
                g2.setAttribute('color', new THREE.BufferAttribute(cs, 3));
                return g2;
            })(o0)); }
            let merged = null; try { merged = mergeGeometries(geos, false); } catch { merged = null; }
            geos.forEach(x => x.dispose());
            if (!merged) continue;
            let mat = list[0].material;
            if (plain) {
                const mk = key.split('|').slice(0, 4).join('|');
                mat = plainMats.get(mk) ?? plainMats.set(mk, LITE ? new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: list[0].material.flatShading, side: list[0].material.side }) : new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: list[0].material.flatShading, side: list[0].material.side, roughness: list[0].material.roughness, metalness: list[0].material.metalness })).get(mk);   // (Lambert on phones: LITE)
                if (st && list[0].material.userData.shapeClip) shapeClip(mat, st);   // the merged ground still cut to the outline (it showed beyond it, floating, at every place's edge)
            }
            const m = new THREE.Mesh(merged, mat); m.castShadow = list.some(o => o.castShadow); m.receiveShadow = list.some(o => o.receiveShadow); m.userData.merged = true;
            for (const o of list) o.parent?.remove(o);
            g.add(m);
            if (performance.now() - ty > 4) { yield 'batch'; ty = performance.now(); }
        }
    }
    // A stamp joins the world (at once, or — a lazy one — when you come near): its content moved in; its ground and water
    // clipped to the rect; its colliders bucketed by tile; its doors, signs, arrival points and landmarks moved into world
    // coordinates; its exits to places now in the world dropped (with their veils); its life awake; the tiles under it
    // rebuilt so the world's ground sinks out of sight there.
    // A place's colliders, bucketed by tile in world coordinates — again whenever its list changes (a story's barrier,
    // a gate of flame opening).
    function rebucket(st) {
        collFrame = -1; st.coll = new Map(); st.collN = (st.map.colliders ?? []).length;
        for (const c of st.map.colliders ?? []) {
            const w = { ...c, y0: (c.y0 ?? -1) + st.oy, y1: (c.y1 ?? 4) + st.oy };
            let xs, zs;
            if (c.ax !== undefined) { w.ax += st.ox; w.bx += st.ox; w.az += st.oz; w.bz += st.oz; xs = [w.ax, w.bx]; zs = [w.az, w.bz]; }
            else { w.x += st.ox; w.z += st.oz; xs = [w.x]; zs = [w.z]; }
            const tx0 = Math.floor((Math.min(...xs) - c.r + half) / TILE), tx1 = Math.floor((Math.max(...xs) + c.r + half) / TILE);
            const tz0 = Math.floor((Math.min(...zs) - c.r + half) / TILE), tz1 = Math.floor((Math.max(...zs) + c.r + half) / TILE);
            for (let tz = tz0; tz <= tz1; tz++) for (let tx = tx0; tx <= tx1; tx++) { const k = `${tx},${tz}`; (st.coll.get(k) ?? st.coll.set(k, []).get(k)).push(w); }
        }
    }
    // A lazy place with steps (region.js buildRegionSteps): built a few ms a frame, then integrated (2026-12-06: old
    // Ravenspire built in one frame took ~1.6 s on a PC, seconds on a phone).
    function buildStep(st) {
        const t0 = performance.now(); st.stepped = true;
        st.iter ??= (function* () { if (!st.map && st.steps) st.map = yield* st.steps(); return yield* integrateSteps(st); })();   /* (no steps: integrateSteps makes it, then joins it a step at a time) */
        setLevelContext(levelAt ? (x, z) => levelAt(x + st.ox, z + st.oz) : null);
        try { for (;;) { const t1 = performance.now(), r = st.iter.next(), dt = performance.now() - t1; st.stepN = (st.stepN ?? 0) + 1; if (dt > 8) hev('slow', st.id, Math.round(dt), (st.lastLabel ?? 'start') + '>' + r.value); st.lastLabel = r.value; if (dt > (st.stepMax?.[1] ?? 0)) st.stepMax = [st.stepN, Math.round(dt)]; if (r.done) { st.iter = null; warm(st); break; } if (performance.now() - t0 > STEP_MS) break; } }
        finally { setLevelContext(null); }
        st.stepMs = (st.stepMs ?? 0) + performance.now() - t0; st.stepFrames = (st.stepFrames ?? 0) + 1;
        hev('step', st.id, Math.round(performance.now() - t0));
    }
    function warm(st) { const t0 = performance.now(), w = map.warmStamp?.(st.group); hev('warm', st.id, Math.round(performance.now() - t0)); if (w?.then) { st.warming = true; w.finally(() => { st.warming = false; }); } }
    // Built at once (a door or a save arriving there; eager places) — or, begun in steps, finished now.
    function integrate(st) {
        if (st.built && !st.iter) return st;   /* (built, its last steps — its animals — still running: finished now) */
        const it = st.iter ?? integrateSteps(st); st.iter = null;
        setLevelContext(levelAt ? (x, z) => levelAt(x + st.ox, z + st.oz) : null);
        const t0 = performance.now();
        try { while (!it.next().done); } finally { setLevelContext(null); }
        hev('integrate', st.id, Math.round(performance.now() - t0));
        return st;
    }
    // Far places unloaded (2026-12-11, the S8 pass: "we need to unload things or it will never end growing"): a place that
    // can be built again (a region, a roadside farm or inn — not the big eager places) is taken out of the world when you
    // have been more than UNLOAD_R from it for UNLOAD_S: its meshes and their buffers, colliders, exits, gather spots,
    // stations, landmarks; the land under it is rebuilt. Coming back builds it again as the first time. What must outlive
    // it lives in the save (chests, gathered spots, the story's flags; creatures come back by themselves) — only a killed
    // boss is held here, and kept dead when it is built again.
    function unloadStamp(st) {
        if (!st.built || st.iter || st.inside || !(st.make || st.steps) || st.keep || globalThis.__noUnload) return false;   /* (__noUnload: a test's comparison) */
        const hs = st.map.hittables ?? [];
        const dead = new Set(st.deadBosses ?? []);   /* (indices in the list as first built: earlier dead ones were taken out, so count them back in) */
        const idx = []; for (let i = 0; idx.length < hs.length; i++) if (!dead.has(i)) idx.push(i);
        hs.forEach((h, j) => { if (h.elite?.boss && h.alive === false) dead.add(idx[j]); });
        st.deadBosses = [...dead];
        scene.remove(st.group);
        disposeGeometries(st.group); for (const [c] of st.hold ?? []) disposeGeometries(c);
        const mine = e => e._st !== st.id;
        map.triggers = map.triggers.filter(mine);
        if (map.gatherSpots) map.gatherSpots = map.gatherSpots.filter(mine);
        if (map.stations) map.stations = map.stations.filter(mine);
        if (map.mapInfo) map.mapInfo.landmarks = map.mapInfo.landmarks.filter(mine);
        for (const key of Object.keys(map.spawns ?? {})) if (key.startsWith(st.id + ':')) delete map.spawns[key];
        st.built = false; st.map = null; st.group = null; st.iter = null; st.hold = null; st.small = null; st.treeLod = null; st.coll = null;
        st.stepped = false; st.stepN = 0; st.warming = false; st.awake = st.wasAwake = undefined; st.lctx = null; st.lplayer = null; st.farT = 0;
        collFrame = -1;
        for (const t of tiles.values()) {   // the land under it, as it was before (it no longer sinks for the place's ground)
            const x0 = t.tx * TILE - half, z0 = t.tz * TILE - half;
            if (t.lod !== null && x0 < st.X1 + 36 && x0 + TILE > st.X0 - 36 && z0 < st.Z1 + 36 && z0 + TILE > st.Z0 - 36) { t.reflora = true; if (active?.t === t) active = null; queue.push({ t, lod: t.lod, d: 1e9 }); }
        }
        refreshLife();
        map.onStampUnloaded?.(st);
        st.unloads = (st.unloads ?? 0) + 1;
        hev('unload', st.id, 0);
        return true;
    }
    function* integrateSteps(st) {
        const t0 = performance.now();
        if (!st.map) { setLevelContext(levelAt ? (x, z) => levelAt(x + st.ox, z + st.oz) : null); try { st.map = st.make(); } finally { setLevelContext(null); } }   // (its creatures at the level of the land: bands.js)
        const g = new THREE.Group(); g.position.set(st.ox, st.oy, st.oz); g.name = 'stamp:' + st.id;
        st.group = g; st.off = new THREE.Vector3(st.ox, st.oy, st.oz); st.lpos = new THREE.Vector3(); st.lcam = new THREE.PerspectiveCamera();
        for (const o of [...st.map.scene.children]) if (!o.userData.shell) g.add(o);
        scene.add(g); g.updateMatrixWorld(true); g.visible = false;   /* (shown once it is all in: tick) */
        yield 'i1';
        // what the place adds to its own scene later (a townsperson's full body when you come near, a creature that comes
        // back…) goes into the world with the rest: its old scene is no longer drawn (2026-11-27: Thaloria's people were
        // invisible up close — you could still talk to an unseen merchant)
        { const sc = st.map.scene; sc.add = (...objs) => { g.add(...objs); return sc; }; sc.remove = (...objs) => { g.remove(...objs); return sc; }; }
        /* the refined look's slopes on the place's own ground (Look › Slopes and cliffs): one material a place, kept out of the merge */
        if (lookAt) { const mats = new Map(); g.traverse(o => { const m = o.material; if (!o.isMesh || !o.userData.ground || Array.isArray(m) || !m.vertexColors || m.transparent || (m.userData.ownLook && !m.userData.way) || !(m.isMeshLambertMaterial || m.isMeshStandardMaterial)) return;
            let n = mats.get(m); if (!n) { n = m.clone(); if (m.userData.way) wayLook(n, m.userData.way); n = landLook(n, st.map.noRock ?? null); n.userData.ownLook = true; mats.set(m, n); } o.material = n; }); }
        const planes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -st.X0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), st.X1), new THREE.Plane(new THREE.Vector3(0, 0, 1), -st.Z0), new THREE.Plane(new THREE.Vector3(0, 0, -1), st.Z1)];
        const box = new THREE.Box3(), drop = [];
        /* (2026-12-10: walked a few ms a frame — the box of every piece of New Ravenspire was ~25 ms in one go) */
        let tp = performance.now(); const over = () => { if (performance.now() - tp < 4) return false; tp = performance.now(); return true; };
        const pieces = []; g.traverse(o => { if (o.isMesh || o.isPoints) pieces.push(o); });
        for (const o of pieces) { if (over()) yield 'i1b'; (o => {
            box.setFromObject(o); if (box.isEmpty()) return;
            if (box.min.x > st.X1 || box.max.x < st.X0 || box.min.z > st.Z1 || box.max.z < st.Z0) { drop.push(o); return; }
            const mats = [].concat(o.material).filter(Boolean);
            // a painted backdrop (unfogged, made to hide an old map's edge): the world is the backdrop now
            if (mats.some(m => m.fog === false && !m.isShaderMaterial) && Math.max(box.max.x - box.min.x, box.max.z - box.min.z, box.max.y - box.min.y) > 150) { drop.push(o); return; }   // (not a waterfall or a light shaft: those are small, and shaders)
            if (st.dropWater && box.max.y - box.min.y < 0.05 && mats.some(m => m.transparent)) { drop.push(o); return; }   // (a place whose own water no longer has anywhere to lie)
            // a flat sheet of water at the world's water level: the world's own water covers it
            if (box.max.y - box.min.y < 0.05 && Math.abs(box.min.y - WATER) < 0.6 && mats.some(m => m.transparent)) { drop.push(o); return; }
            if (o.isInstancedMesh) return;   // (trees and rocks are never cut: those standing on the outline are taken away whole below — a crown half-cut showed as a sliced round tree)
            if (box.min.x < st.X0 - 0.5 || box.max.x > st.X1 + 0.5 || box.min.z < st.Z0 - 0.5 || box.max.z > st.Z1 + 0.5 || o.userData.ground || (box.max.x - box.min.x) * (box.max.z - box.min.z) > st.ha * st.hb)
                for (const m of mats) { if (m.isShaderMaterial) { m.clippingPlanes = planes; m.needsUpdate = true; } else shapeClip(m, st); }   // its ground cut to the rounded footprint
        })(o); }
        yield 'i2';
        // whatever lives and moves is never batched nor trimmed: creatures, townsfolk (their roots tagged)
        for (const h of st.map.hittables ?? []) if (h.root) h.root.userData.dynamic = true;
        for (const p of st.map.town?.people ?? st.map.people ?? []) for (const o of [p.root, p.model?.root, p.far, p.group, p.mesh]) if (o?.userData) o.userData.dynamic = true;
        // a prop (a board, a post, a crate…) whose middle lies beyond the outline is taken away whole: uncut, it would hang over the land
        { const bx = new THREE.Box3(), c = new THREE.Vector3(); g.updateMatrixWorld(true); const dropped = new Set(drop), list = [];
          g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !dropped.has(o)) list.push(o); });
          for (const o of list) { if (over()) yield 'i2b'; (o => { let p = o; while (p && p !== g) { if (p.userData?.dynamic) return; p = p.parent; }
              const mats = Array.isArray(o.material) ? o.material : [o.material]; if (mats.some(m => m.userData?.shapeClip || m.clippingPlanes?.length)) return;
              bx.setFromObject(o).getCenter(c); if (edgeDist(st, c.x, c.z) > 0) drop.push(o); })(o); } }
        for (const o of drop) o.parent?.remove(o);
        yield 'i3';
        // whatever lives and moves is never batched: creatures, townsfolk (their roots tagged)
        if (st.batch !== false) yield* staticBatch(g, st);
        yield 'i4';
        g.updateMatrixWorld(true);
        // small static things (posts, lamps, crates, barrels…) are drawn only near you (detail culling, 2026-11-25:
        // from the glade, Thaloria's small props were ~300 draw calls)
        st.small = [];
        { const sp = new THREE.Sphere(), wp = new THREE.Vector3();
          g.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; for (let p = o; p && p !== g; p = p.parent) if (p.userData?.dynamic) return;
              if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
              sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
              if (sp.radius < 1.6) { o.getWorldPosition(wp); st.small.push({ o, x: sp.center.x, z: sp.center.z }); } });
          /* scattered small things (rocks, bushes, flowers, ferns: userData.small), in 64 m blocks (batch.js splitBig), only near too */
          g.traverse(o => { if (!o.isInstancedMesh || !o.userData.small) return; o.computeBoundingSphere(); sp.copy(o.boundingSphere).applyMatrix4(o.matrixWorld); st.small.push({ o, x: sp.center.x, z: sp.center.z, r: sp.radius }); }); }
        yield 'i5';
        const im4 = new THREE.Matrix4(), ip = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
        g.traverse(o => {   // a place's own forest at middle detail (its full crowns are three times the triangles)
            if (!o.isInstancedMesh) return;
            for (const k of ['pine', 'broad', 'birch']) if (o.geometry === K[k]?.crown && MID[k]) o.geometry = MID[k];
            // a tree (or rock) standing on the outline is taken away whole — never sliced by the cut (the land's own forest carries on outside)
            let hit = false;
            for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im4); ip.setFromMatrixPosition(im4).applyMatrix4(o.matrixWorld); if (edgeDist(st, ip.x, ip.z) > -2.5) { o.setMatrixAt(i, zero); hit = true; } }
            if (hit) o.instanceMatrix.needsUpdate = true;
        });
        if (lookAt) dressPlaceTrees(g, st);
        // a place's forest by distance, as the world's own (2026-12-06, docs/3d/PERF_BUDGET.md: the East Road's thousands of
        // trees were drawn whole at middle detail from the glade): each block of trees (batch.js splitBig) near you as it
        // is; farther, a low-poly crown only (a twin sharing its instances), no trunk
        yield 'i6';
        st.treeLod = [];
        { const L = treeLods(), found = [];
          g.traverse(o => { if (!o.isInstancedMesh || o.userData.lodFar) return;
              if (o.userData.lod) { found.push({ o, k: o.userData.lod.k, trunk: !!o.userData.lod.trunk }); return; }   /* (a place's own shapes that say what they are: the glade's) */
              for (const k of ['pine', 'broad', 'birch']) {
                  const crown = o.geometry === MID[k] || o.geometry === L.LO[k] || o.geometry === K[k]?.crown, trunk = o.geometry === L.LO_TRUNK[k] || o.geometry === K[k]?.trunk;
                  if (crown || trunk) { found.push({ o, k, trunk }); break; } } });
          if (st.wood && lookAt) st.closeFound = found.filter(f => f.o.userData.fineTree);
          for (const { o, k, trunk } of found) {
              if (!o.boundingSphere) o.computeBoundingSphere();
              const c = o.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
              let far = null;
              if (!trunk && L.FAR[k]) {
                  const plainFar = o.userData.lod?.far ?? L.FAR[k], pair = o.userData.lod ? [plainFar, shapesOf(k).far.crown[1]] : null;   /* (2026-12-27: its far twin round too — it was the old diamond) */
                  far = new THREE.InstancedMesh(pair ? pair[+fineTrees] : plainFar, o.material, o.count); if (pair) { far.userData.shape = pair; far.userData.fineTree = true; }
                  far.instanceMatrix = o.instanceMatrix; far.instanceColor = o.instanceColor; far.boundingSphere = o.boundingSphere;
                  far.position.copy(o.position); far.quaternion.copy(o.quaternion); far.scale.copy(o.scale);
                  far.userData.lodFar = true; far.visible = false; far.castShadow = false; far.receiveShadow = o.receiveShadow;
                  o.parent.add(far);
              }
              st.treeLod.push({ o, far, x: c.x, z: c.z, r: o.boundingSphere.radius });
          } }
        if (st.map.colliders) st.map.colliders = st.map.colliders.filter(c => c.ax !== undefined || c.r > 1.6 || edgeDist(st, c.x + st.ox, c.z + st.oz) <= -2.5);   // (their trunks go with them)
        rebucket(st);
        yield 'i7';
        if (!st.overlay) yield* sampleEdgeColours(st);
        yield 'edge';
        let tq = performance.now(); const lap = n => { const t2 = performance.now(); hev('tail', st.id + '.' + n, +(t2 - tq).toFixed(1)); tq = t2; };
    const gone = [], kept = [];
        for (const t of st.map.triggers ?? []) {
            if (st.drop?.has(t.to) || st.dropIf?.(t)) { gone.push(t); continue; }   // exits to places now in the world are gone: you walk
            kept.push(t); map.triggers.push({ ...t, x: t.x + st.ox, z: t.z + st.oz, _st: st.id });
        }
        // their veils go too: a plain stone arch is left (a veil goes when a dropped exit is the nearest way to it)
        const veils = []; st.group.traverse(o => { if (o.userData.veil) veils.push(o); });
        for (const v of veils) {
            const p = v.getWorldPosition(new THREE.Vector3()).sub(st.off);
            const near = list => Math.min(Infinity, ...list.map(t => Math.hypot(t.x - p.x, t.z - p.z)));
            const dg = near(gone);
            if (dg < 20 && dg <= near(kept)) v.parent?.remove(v);
        }
        for (const gs of st.map.gatherSpots ?? []) map.gatherSpots.push({ ...gs, x: gs.x + st.ox, z: gs.z + st.oz, _st: st.id });   // its herbs, wood, ore, fishing
        for (const s2 of st.map.stations ?? []) if (s2.pos) map.stations.push({ ...s2, pos: s2.pos.clone().add(new THREE.Vector3(st.ox, st.oy, st.oz)), _st: st.id });
        for (const [k, sp] of Object.entries(st.map.spawns ?? {})) map.spawns[`${st.id}:${k}`] = { ...sp, x: sp.x + st.ox, z: sp.z + st.oz };
        if (map.mapInfo) map.mapInfo.landmarks.push(...(st.map.mapInfo?.landmarks ?? []).map(l => ({ ...l, x: l.x + st.ox, z: l.z + st.oz, _st: st.id })));
        lap('links');
        // its shaders, one new program a step, while it is still hidden (2026-12-10: compiled all at once when it showed —
        // 11 to 26 programs in one frame, ~150 ms on a PC's graphics card, worse on a phone)
        if (map.warmOne) { const seen = new Set(), objs = [];
            st.group.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine) || !o.material) return; const key = [].concat(o.material).map(m => m.uuid).join() + (o.isInstancedMesh ? 'I' : '') + (o.isSkinnedMesh ? 'S' : '') + (o.receiveShadow ? 'R' : ''); if (!seen.has(key)) { seen.add(key); objs.push(o); } });
            for (const o of objs) { const v = o.visible; o.visible = true; let n = 0; try { n = map.warmOne(o); } finally { o.visible = v; } if (n) yield 'shader'; } }
        lap('shaders');
        { const still = []; st.group.traverse(o => { if (!(o.isInstancedMesh || o.userData.merged || o.name === 'baked' || o.userData.ground)) return; for (let p = o; p && p !== st.group; p = p.parent) if (p.userData.dynamic) return; still.push(o); }); for (const o of still) freeze(o); }   // (what never moves: merged pieces, ground, forests and rocks)
        lap('freeze');
        if (st.deadBosses?.length) { const hs = st.map.hittables ?? []; for (const i of [...st.deadBosses].sort((a, b) => b - a)) { const h = hs[i]; if (h?.elite?.boss) { if (h.root) { h.root.visible = false; h.root.parent?.remove(h.root); } hs.splice(i, 1); } } }   /* (unloaded and built again: a boss you killed is not back — unloadStamp) */
        st.built = true; collFrame = -1;
        st.map.scene = st.group;   // anything added to the place later (a chapter's actors) joins it in the world
        st.hitN = (st.map.hittables ?? []).length;
        for (const t of tiles.values()) {   // the tiles under it, rebuilt now (its ground sinks; first in the queue)
            const x0 = t.tx * TILE - half, z0 = t.tz * TILE - half;
            if (t.lod !== null && x0 < st.X1 + 36 && x0 + TILE > st.X0 - 36 && z0 < st.Z1 + 36 && z0 + TILE > st.Z0 - 36) { t.reflora = true; if (active?.t === t) active = null; queue.unshift({ t, lod: t.lod, d: 0 }); }
        }
        lap('tiles');
        refreshLife(); lap('life');
        st.onBuilt?.(st.map); lap('onBuilt');
        if (map.onStampBuiltSteps) yield* map.onStampBuiltSteps(st); else map.onStampBuilt?.(st); lap('onStampBuilt');   /* (its animals an animal a step: main.js) */
        st.buildMs = Math.round(performance.now() - t0);
        // its pieces handed to the screen a few a frame the first time it shows (2026-12-10: hundreds of buffers uploaded to
        // the graphics card in one frame — most of a place's first-frame hitch): held aside till then, back in order of size
        if (st.stepped) { const sz = o => { let b = 0, n = 0; o.traverse(m => { const g2 = m.geometry; if (!g2) return; n++; for (const a2 of Object.values(g2.attributes)) b += a2.array.byteLength; if (g2.index) b += g2.index.array.byteLength; }); return [b, n]; };
            st.hold = st.group.children.map(c => [c, ...sz(c)]); st.holdAt = st.hold.map(([c], i) => i); for (const [c] of st.hold) st.group.remove(c); }
        lap('hold');
        st.group.visible = true;
        hev('built', st.id, st.buildMs);
        return st;
    }
    // Life in a stamped place (W2.3): its creatures keep living in the place's own coordinates (their bodies ride the
    // stamp's group); each frame near it they see a player and camera moved into their frame, and anything they hand back
    // (a blow's origin, loot, a kill) is moved out again. The world's hittables are proxies at world positions: a hit's
    // origin is moved into the creature's frame; coreOf(proxy.pos) reaches its core (with shove translated).
    const toWorld = (st, a) => (a && a.isVector3 ? a.clone().add(st.off) : a);
    const toLocal = (st, a) => (a && a.isVector3 ? a.clone().sub(st.off) : a);
    function proxyOf(st, h) {
        const wpos = new THREE.Vector3().copy(h.pos).add(st.off);
        const core = coreOf(h.pos);
        if (core) registerCore(wpos, { ...core, pos: wpos, shove: (from, p) => core.shove(toLocal(st, from), p) });
        const hit = (dmg, from, burn, ctx, ...rest) => h.hit(dmg, toLocal(st, from), burn, st.lctx ?? ctx, ...rest);
        const px = new Proxy(h, { get(t, k) { if (k === 'pos') return wpos; if (k === 'hit') return hit; if (k === 'update') return () => {}; if (k === '_stamp') return st; const v = Reflect.get(t, k); return typeof v === 'function' ? v.bind(t) : v; } });
        return { px, h, wpos };
    }
    function localCtx(st, ctx) {
        st.lpos.copy(ctx.player.pos).sub(st.off);
        if (!st.lplayer || st.lplayerOf !== ctx.player) {
            st.lplayerOf = ctx.player;
            st.lplayer = new Proxy(ctx.player, { get(t, k) { if (k === 'pos') return st.lpos; const v = Reflect.get(t, k); return typeof v === 'function' ? (...a) => v.apply(t, a.map(x => toWorld(st, x))) : v; } });
        }
        if (ctx.camera) { st.lcam.copy(ctx.camera); st.lcam.position.sub(st.off); st.lcam.updateMatrixWorld(); }
        const L = Object.create(ctx);
        L.player = st.lplayer; L.camera = ctx.camera ? st.lcam : ctx.camera;
        // who the place's creatures may go for, in the place's own frame (2026-11-26: they were given world positions — so
        // a creature inside a place chased a point shifted by the place's offset; the hero is the place-local player)
        if (ctx.players) { st.lplayers = ctx.players.map((q, i) => { const o = st.lplayers?.[i]?.id === q.id ? st.lplayers[i] : { id: q.id, pos: new THREE.Vector3() }; o.pos.copy(q.pos).sub(st.off); o.dead = q.dead; return o; }); L.players = st.lplayers; }
        for (const k of ['hurtPlayer', 'floater', 'onKill', 'dropLoot', 'hurtRemote']) if (typeof ctx[k] === 'function') { const f = ctx[k]; L[k] = (...a) => f(...a.map(x => toWorld(st, x))); }
        return L;
    }
    let lives = [], cullT = 0;   // { px, h, wpos, st }
    // Wildlife of the open land (between places): drawn from the biome where it appears — its wildlife (animals, often)
    // and its creatures (rarer, a few at a time); spawned 90–170 m from you out of sight, gone when you are far.
    const HERDS = { deer: [3, 6], elk: [3, 5], sheep: [4, 6], goat: [3, 5], llama: [3, 5], crow: [4, 7], rabbit: [2, 4], dark_deer_doe: [3, 5], heron: [1, 3], bird_eagle: [1, 2], bird_white: [4, 7], bird_sparrow: [4, 7], bird_blue: [4, 7], bird_cardinal: [4, 7], corrupted_deer: [3, 5], bird_bluejay: [4, 7], bird_robin: [4, 7], dark_deer: [3, 5], bird_black: [4, 7] };   /* those who keep together */
    const wild = [];   // { h, kind: 'animal' | 'beast', deadT }
    let wildT = 0, wildRng = mulberry32(seed * 31 + 7);
    const pickW = list => { const tot = list.reduce((a, w) => a + (Array.isArray(w) ? w[1] : 1), 0); let r = wildRng() * tot; for (const w of list) { r -= Array.isArray(w) ? w[1] : 1; if (r <= 0) return Array.isArray(w) ? w[0] : w; } return null; };
    function wildStep(P, dt) {
        if (!spawnWild || !biomeAt || (wildT -= dt) > 0) return;
        wildT = 1.5;
        let changed = false;
        for (let i = wild.length - 1; i >= 0; i--) {
            const w = wild[i], d = Math.hypot(w.h.pos.x - P.x, w.h.pos.z - P.z);
            w.deadT = w.h.alive === false ? (w.deadT ?? 0) + 1.5 : 0;
            if (w.haunt) continue;   /* (a haunt's creature comes back to its post itself; it goes with its haunt, below) */
            if (d > 260 || w.deadT > CORPSE_S) { w.h.root?.parent?.remove(w.h.root); disposeGeometries(w.h.root); wild.splice(i, 1); changed = true; }
        }
        // haunts: fixed creature posts in the open land (the East Road's crowd spread round it): there as you come near
        for (const hn of haunts) {
            if (hn.alive) { if (Math.hypot(hn.x - P.x, hn.z - P.z) > 260) { for (const w of wild.filter(w2 => w2.haunt === hn)) { w.h.root?.parent?.remove(w.h.root); disposeGeometries(w.h.root); wild.splice(wild.indexOf(w), 1); } hn.alive = false; changed = true; } continue; }
            if (Math.hypot(hn.x - P.x, hn.z - P.z) > 200) continue;
            setLevelContext(levelAt); const made = (() => { try { return spawnWild(hn.kind ?? 'beast', hn.type, [{ x: hn.x, z: hn.z, pen: hn.pen }], wildRng) ?? []; } finally { setLevelContext(null); } })();
            for (const hh of made) { if (hh.root) hh.root.userData.dynamic = true; wild.push({ h: hh, kind: hn.kind ?? 'beast', haunt: hn }); changed = true; }
            hn.alive = true;
        }
        const nA = wild.filter(w => w.kind === 'animal' && !w.haunt).length, nB = wild.filter(w => w.kind === 'beast' && !w.haunt).length;
        const capA = quality.name === 'low' ? 10 : 14;   /* herds and flocks (0.71): room for one more group on Medium and High */
        if (nA < capA || nB < 3) {
            const a = wildRng() * Math.PI * 2, r = 90 + wildRng() * 80, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r, h = heightAt(x, z);
            if (h > WATER + 0.8 && !stamps.some(st => inShape(st, x, z, 30))) {
                const B = biomeAt(x, z).biome ?? {};
                const beast = nB < 3 && (B.creatures?.length ?? 0) > 0 && wildRng() < 0.3;
                const type = beast ? pickW(B.creatures) : nA < capA ? pickW(B.wildlife ?? []) : null;
                if (type) {
                    const G = HERDS[type], n = beast ? 1 + Math.floor(wildRng() * 2) : G ? Math.min(capA + 2 - nA, G[0] + Math.floor(wildRng() * (G[1] - G[0] + 1))) : 1 + Math.floor(wildRng() * 2), sp = G ? 7 + n * 1.6 : 8, posts = [];
                    for (let k = 0; k < n; k++) posts.push({ x: x + (wildRng() - 0.5) * sp, z: z + (wildRng() - 0.5) * sp });
                    setLevelContext(levelAt); const made = (() => { try { return spawnWild(beast ? 'beast' : 'animal', type, posts, wildRng) ?? []; } finally { setLevelContext(null); } })();
                    for (const hh of made) { if (hh.root) hh.root.userData.dynamic = true; wild.push({ h: hh, kind: beast ? 'beast' : 'animal' }); changed = true; }
                }
            }
        }
        if (changed) refreshLife();
    }
    function refreshLife() {
        lives = [];
        for (const st of stamps) if (st.built) for (const h of st.map.hittables ?? []) lives.push({ ...proxyOf(st, h), st });
        map.hittables.length = 0; map.hittables.push(...lives.map(l => l.px), ...wild.map(w => w.h));
    }

    // One tile's terrain: a (seg+1)² grid of heights plus a skirt round its edge, dropped 6 m.
    // A tile's ground, built a few rows at a time (a generator: stream() runs it within a few ms each frame — the
    // Aether Drift crosses a tile every 3 s and a near tile costs ~50 ms, a hitch when built in one go; 2026-12-06).
    function tileGeometry(tx, tz, seg) { const it = tileGeometryGen(tx, tz, seg); let r; while (!(r = it.next()).done); return r.value; }
    // The baked land (bake: the folder, e.g. 'land/eldoria/'): blocks of BB×BB tiles, each tile's (BAKE_SEG+1)² heights
    // (cm, Int16) and colours (Uint8 RGB), every plane stored as differences (left, or above for a row's first) and the
    // whole block gzipped. A tile asks for its block; while it loads the tile waits (buildGen yields 'wait'), at most
    // ~5 s, then works its ground out itself. Coarser tiles take every 3rd / 8th sample (48 = 16 × 3 = 6 × 8).
    /* (2026-12-27: an Int16 of centimetres ends at 327 m — every higher summit was baked flat, a table. Over 300 m a unit is now
       25 cm: up to 991 m (the highest summit stands at 967), nothing below changed. tools/bake_far.mjs reads them the same way) */
    const packH = cm => (cm <= 30000 ? cm : 30000 + Math.round((cm - 30000) / 25)), openH = v => (v <= 30000 ? v : 30000 + (v - 30000) * 25);
    const BAKE_SEG = 48, BB = 8, BN = BAKE_SEG + 1, BTILE = BN * BN * 5;
    const bakeBlocks = new Map();   // bx * 4096 + bz → { data: Uint8Array } | { loading: t0 } | { none: true }
    let bakeOff = !bake || typeof DecompressionStream === 'undefined';
    function bakeBlock(tx, tz) {
        if (bakeOff) return null;
        const bx = Math.floor(tx / BB), bz = Math.floor(tz / BB), k = bx * 4096 + bz;
        let b = bakeBlocks.get(k);
        if (!b) {
            b = { loading: performance.now() }; bakeBlocks.set(k, b);
            const get = name => fetch(`${import.meta.env?.BASE_URL ?? '/'}${bake}${name}_${bx}_${bz}.land?v=${import.meta.env?.VITE_APP_VERSION || 'dev'}`).then(r => { if (!r.ok) throw new Error(r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); });
            Promise.all([get('b'), get('t')]).then(([ab, tb]) => { const u = new Uint8Array(ab), tr = new Uint8Array(tb); if (u.length !== BB * BB * BTILE) throw new Error('size'); bakeBlocks.set(k, { data: u, trees: tr, bx, bz }); if (import.meta.env?.DEV && !/Android/i.test(navigator.userAgent)) checkBlock(u, tr, bx, bz);   /* (not on a phone: it would time the check, not the game) */ })
                .catch(() => bakeBlocks.set(k, { none: true }));
        }
        return b;
    }
    // (dev only) a block checked against the land as it is now: one of its tiles worked out again, byte for byte — the
    // land edited since the bake would otherwise show its old self while you work on it
    function checkBlock(u, tr, bx, bz) {
        const tx = Math.min(NT - 1, bx * BB + 3), tz = Math.min(NT - 1, bz * BB + 3), o = ((tz - bz * BB) * BB + (tx - bx * BB)) * BTILE, live = encodeTile(tx, tz);
        const lt = encodeTrees(tx, tz), bt = treeSlice(tr, bx, bz, tx, tz);
        if (lt.length !== bt.length || lt.some((v2, i) => v2 !== bt[i])) { if (!bakeOff) console.warn(`[land] the baked trees are older than the land (tile ${tx},${tz}) — worked out live this session; rebake: npm run bake-land`); bakeOff = true; return; }
        for (let i = 0; i < BTILE; i++) if (live[i] !== u[o + i]) { if (!bakeOff) console.warn(`[land] the baked land is older than the land (tile ${tx},${tz}) — worked out live this session; rebake: npm run bake-land`); bakeOff = true; return; }
    }
    function bakeWaiting(t) { const b = bakeBlock(t.tx, t.tz); return !!(b && b.loading !== undefined && performance.now() - b.loading < 5000); }
    function bakedSamples(tx, tz, seg) {
        const b = bakeBlock(tx, tz); if (!b?.data) return null;
        const u = b.data, o = ((tz - b.bz * BB) * BB + (tx - b.bx * BB)) * BTILE, st = BAKE_SEG / seg, n = seg + 1;
        if (!Number.isInteger(st)) return null;
        let full = b.tiles?.get(o);
        if (!full) {   // the tile's planes, undone from their differences (once per tile)
            const Hs = new Int16Array(BN * BN), Cs = new Uint8Array(BN * BN * 3);
            const dv = new DataView(u.buffer, u.byteOffset + o, BTILE);
            for (let r = 0; r < BN; r++) for (let c = 0; c < BN; c++) { const k = r * BN + c, d = dv.getInt16(k * 2, true); Hs[k] = (c ? Hs[k - 1] : r ? Hs[k - BN] : 0) + d; }
            for (let p = 0; p < 3; p++) { const base = BN * BN * 2 + p * BN * BN; for (let r = 0; r < BN; r++) for (let c = 0; c < BN; c++) { const k = r * BN + c, d = u[o + base + k]; Cs[k * 3 + p] = ((c ? Cs[(k - 1) * 3 + p] : r ? Cs[(k - BN) * 3 + p] : 0) + d) & 255; } }
            full = { Hs, Cs }; (b.tiles ??= new Map()).set(o, full); if (b.tiles.size > 24) b.tiles.delete(b.tiles.keys().next().value);
        }
        const H = new Float32Array(n * n), C = new Float32Array(n * n * 3);
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, q = j * st * BN + i * st; H[k] = openH(full.Hs[q]) / 100; C[k * 3] = full.Cs[q * 3] / 255; C[k * 3 + 1] = full.Cs[q * 3 + 1] / 255; C[k * 3 + 2] = full.Cs[q * 3 + 2] / 255; }
        return { H, C };
    }
    // Trees: a block is 64 offsets (Uint32, from the block's start) then each tile's trees, 13 bytes each — kind (bit 7: a
    // colour of its land's own follows), x and z in the tile (1/512 m), height (cm), size (/100), turn (/40), tint (/255), colour (RGB).
    const TREC = 13;
    function treeSlice(tr, bx, bz, tx, tz) { const dv = new DataView(tr.buffer, tr.byteOffset), i = (tz - bz * BB) * BB + (tx - bx * BB), a = dv.getUint32(i * 4, true), b = i < BB * BB - 1 ? dv.getUint32(i * 4 + 4, true) : tr.length; return tr.subarray(a, b); }
    const LIVE_TREES = import.meta.env.DEV && typeof location !== "undefined" && /[?&]liveland/.test(location.search);   /* (?liveland: the trees worked out as they are now, for tests before a bake) */
    function bakedTrees(tx, tz) {
        if (LIVE_TREES) return null;
        const b = bakeBlock(tx, tz); if (!b?.trees) return null;
        const u = treeSlice(b.trees, b.bx, b.bz, tx, tz), dv = new DataView(u.buffer, u.byteOffset, u.length), x0 = tx * TILE - half, z0 = tz * TILE - half, out = [];
        for (let o = 0; o + TREC <= u.length; o += TREC) {
            const k = u[o];
            out.push({ kind: KIND_ORDER[k & 127], x: x0 + dv.getUint16(o + 1, true) / 512, z: z0 + dv.getUint16(o + 3, true) / 512, h: dv.getInt16(o + 5, true) / 100, s: u[o + 7] / 100, r: u[o + 8] / 40, tint: u[o + 9] / 255, tc: k & 128 ? (u[o + 10] << 16) | (u[o + 11] << 8) | u[o + 12] : null });
        }
        return out;
    }
    function encodeTrees(tx, tz) {
        const it = tileTreesGen(tx, tz); let r; while (!(r = it.next()).done);
        const list = r.value, out = new Uint8Array(list.length * TREC), dv = new DataView(out.buffer), x0 = tx * TILE - half, z0 = tz * TILE - half;
        list.forEach((t2, n) => { const o = n * TREC; out[o] = KIND_ORDER.indexOf(t2.kind) | (t2.tc != null ? 128 : 0); dv.setUint16(o + 1, Math.round((t2.x - x0) * 512), true); dv.setUint16(o + 3, Math.round((t2.z - z0) * 512), true); dv.setInt16(o + 5, Math.max(-32768, Math.min(32767, Math.round(t2.h * 100))), true); out[o + 7] = Math.round(t2.s * 100); out[o + 8] = Math.round(t2.r * 40); out[o + 9] = Math.round(t2.tint * 255); if (t2.tc != null) { out[o + 10] = (t2.tc >> 16) & 255; out[o + 11] = (t2.tc >> 8) & 255; out[o + 12] = t2.tc & 255; } });
        return out;
    }
    // the baker's side (src/game/landbake.js): a tile's samples worked out, encoded as a block stores them
    function encodeTile(tx, tz) {
        const it = tileSamplesGen(tx, tz, BAKE_SEG); let r; while (!(r = it.next()).done);
        const { H, C } = r.value, out = new Uint8Array(BTILE), dv = new DataView(out.buffer), Hs = new Int16Array(BN * BN), Cs = new Uint8Array(BN * BN * 3);
        for (let k = 0; k < BN * BN; k++) { Hs[k] = Math.max(-32768, Math.min(32767, packH(Math.round(H[k] * 100)))); for (let p = 0; p < 3; p++) Cs[k * 3 + p] = Math.max(0, Math.min(255, Math.round(C[k * 3 + p] * 255))); }
        for (let r2 = 0; r2 < BN; r2++) for (let c = 0; c < BN; c++) { const k = r2 * BN + c; dv.setInt16(k * 2, Hs[k] - (c ? Hs[k - 1] : r2 ? Hs[k - BN] : 0), true); }
        for (let p = 0; p < 3; p++) { const base = BN * BN * 2 + p * BN * BN; for (let r2 = 0; r2 < BN; r2++) for (let c = 0; c < BN; c++) { const k = r2 * BN + c; out[base + k] = (Cs[k * 3 + p] - (c ? Cs[(k - 1) * 3 + p] : r2 ? Cs[(k - BN) * 3 + p] : 0)) & 255; } }
        return out;
    }

    // A tile's ground samples: heights H (n×n) and colours C (n×n×3, before a place's edge colours, which are laid on
    // live: they are known only once the place is built). From the baked land when it is there (public/land/<id>/, made
    // by src/game/landbake.js — a phone took minutes working the land out; 2026-12-10), else worked out here.
    function* tileSamplesGen(tx, tz, seg) {
        const x0 = tx * TILE - half, z0 = tz * TILE - half, step = TILE / seg, n = seg + 1;
        const H = new Float32Array(n * n), C = new Float32Array(n * n * 3);
        let ty = performance.now(); const due = () => { const t2 = performance.now(); if (t2 - ty < 1.5) return false; ty = t2; return true; };
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
            H[j * n + i] = heightAt(x0 + i * step, z0 + j * step);
            if ((i & 7) === 7 && due()) { yield 'h'; ty = performance.now(); }
        }
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {   // colour by height and slope
            const k = j * n + i, h = H[k], xw = x0 + i * step, zw = z0 + j * step;
            const hx = H[j * n + Math.min(seg, i + 1)] - H[j * n + Math.max(0, i - 1)], hz = H[Math.min(seg, j + 1) * n + i] - H[Math.max(0, j - 1) * n + i];
            const slope = Math.hypot(hx, hz) / (2 * step);
            if (groundColor && groundColor(xw, zw, h, col)) { /* painted by the world */ }
            else if (h < WATER + 0.8) col.copy(cSand);
            else naturalGround(biomeAt ? biomeAt(xw, zw) : null, xw, zw, h, slope, col);   // the land's biome (a place's, spreading and blending), rock and snow above it in ragged bands
            { const br = Math.max(col.r, col.g, col.b), up = 1 + ((fbm(xw * 0.05 + 13, zw * 0.05 - 7, 3) - 0.5) * 0.46 + (fbm(xw * 0.17 - 4, zw * 0.17 + 19, 2) - 0.5) * 0.28) * (1 - 0.7 * sm(0.6, 0.85, br)); col.multiplyScalar(up); }   /* (lighter and darker patches: no land is one flat colour; snow far less) */
            C[k * 3] = col.r; C[k * 3 + 1] = col.g; C[k * 3 + 2] = col.b;
            if ((i & 7) === 7 && due()) { yield 'c'; ty = performance.now(); }
        }
        return { H, C };
    }
    function* tileGeometryGen(tx, tz, seg) {
        const x0 = tx * TILE - half, z0 = tz * TILE - half, step = TILE / seg, n = seg + 1;
        const border = [];
        for (let i = 0; i < seg; i++) border.push([i, 0]);
        for (let j = 0; j < seg; j++) border.push([seg, j]);
        for (let i = seg; i > 0; i--) border.push([i, seg]);
        for (let j = seg; j > 0; j--) border.push([0, j]);
        const pos = new Float32Array((n * n + border.length) * 3), colr = new Float32Array((n * n + border.length) * 3);
        const { H, C } = bakedSamples(tx, tz, seg) ?? (yield* tileSamplesGen(tx, tz, seg));
        /* (2026-12-10: a pause whenever ~1.5 ms have gone, not every 4 rows — near Thaloria 4 rows of its land were ~20 ms) */
        let ty = performance.now(); const due = () => { const t2 = performance.now(); if (t2 - ty < 1.5) return false; ty = t2; return true; };
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
            const x = x0 + i * step, z = z0 + j * step, k = j * n + i;
            pos[k * 3] = x; pos[k * 3 + 1] = H[k] - sinkAt(x, z); pos[k * 3 + 2] = z;
            col.setRGB(C[k * 3], C[k * 3 + 1], C[k * 3 + 2]);
            for (const st of stamps) {   // near a place: its own ground's colours, faded out over ~30 m (no clean line where it was set in)
                if (!st.edgeCol || !inRect(st, x, z, 34)) continue;
                const d = edgeDist(st, x, z) + (fbm(x * 0.06, z * 0.06, 2) - 0.5) * 12;
                if (d > 32) continue;
                if (d < 12 && grassClear?.(x, z)) break;   /* (a road keeps its earth right up to the place: painted over, it showed as green patches at the outline) */
                const f = 0.9 * (1 - sm(-3, 32, d)), sec = st.edgeCol[((Math.round((Math.atan2(z - st.cz, x - st.cx) + Math.PI) / (Math.PI * 2) * 72) % 72) + 72) % 72];
                /* (a place that knows its ground point by point: its colour just inside the outline there — a sector's average mixed its cliffs into the grass) */
                if (st.map?.tintAt) { const r = Math.hypot(x - st.cx, z - st.cz) || 1, q = Math.max(0.5, 1 - (Math.max(0, edgeDist(st, x, z)) + 2.5) / r); st.map.tintAt(st.cx + (x - st.cx) * q - st.ox, st.cz + (z - st.cz) * q - st.oz, tmpC); col.lerp(tmpC, f); }
                else if (sec) col.lerp(tmpC.setRGB(sec[0], sec[1], sec[2]), f);
                break;
            }
            colr[k * 3] = col.r; colr[k * 3 + 1] = col.g; colr[k * 3 + 2] = col.b;
            if ((i & 15) === 15 && due()) { yield 'p'; ty = performance.now(); }
        }
        border.forEach(([i, j], b) => { const k = j * n + i, o = (n * n + b) * 3; pos.set([pos[k * 3], pos[k * 3 + 1] - 6, pos[k * 3 + 2]], o); colr.set([colr[k * 3], colr[k * 3 + 1], colr[k * 3 + 2]], o); });
        const idx = [];
        for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
        border.forEach(([i, j], b) => {   // the skirt: each edge vertex joined to its dropped twin
            const [i2, j2] = border[(b + 1) % border.length];
            const a = j * n + i, a2 = j2 * n + i2, d = n * n + b, d2 = n * n + (b + 1) % border.length;
            idx.push(a, d, a2, a2, d, d2);
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
        g.setIndex(idx);
        yield 'n';
        /* The normals from the land's own slope, across the tile's edge where the neighbour's heights are at hand: the skirts'
           walls stay out of them (2026-12-26: Look › Slopes and cliffs lit a line of rock along every tile's edge) */
        const N = new Float32Array(pos.length), nb = [], y = k => pos[k * 3 + 1];
        for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { nb.push(bakedSamples(tx + dx, tz + dz, seg)?.H); if (due()) { yield 'n'; ty = performance.now(); } }
        const under = (hh, own) => hh - (H[own] - y(own));   /* (a neighbour's height sunk as this edge is, under a place) */
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
            const k = j * n + i;
            const l = i ? y(k - 1) : nb[0] ? under(nb[0][k + seg - 1], k) : null, r = i < seg ? y(k + 1) : nb[1] ? under(nb[1][k - seg + 1], k) : null;
            const u = j ? y(k - n) : nb[2] ? under(nb[2][(seg - 1) * n + i], k) : null, d = j < seg ? y(k + n) : nb[3] ? under(nb[3][n + i], k) : null;
            const sx = l == null ? (y(k) - r) / step : r == null ? (l - y(k)) / step : (l - r) / (2 * step), sz = u == null ? (y(k) - d) / step : d == null ? (u - y(k)) / step : (u - d) / (2 * step), q = 1 / Math.hypot(sx, 1, sz);
            N[k * 3] = sx * q; N[k * 3 + 1] = q; N[k * 3 + 2] = sz * q;
        }
        border.forEach(([i, j], b) => { const k = (j * n + i) * 3, o = (n * n + b) * 3; N[o] = N[k]; N[o + 1] = N[k + 1]; N[o + 2] = N[k + 2]; });
        g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
        g.computeBoundingSphere();
        return g;
    }

    // Trees and rocks for a near tile (seeded by the tile, so they are the same every time it is built).
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    // Far trees (tiles two or three away): one coarse crown each, no trunk, no shadow — a tenth of the triangles.
    // Middle trees (the eight tiles round yours): a single crown, a third of the triangles; full detail only on your own tile.
    const { MID } = treeLods();   /* (shared with the regions' low-poly trees: models/flora.js — the forest-edge sampling below knows them by it) */
    const CHEAP = { pine: new THREE.ConeGeometry(1.5, 5.0, 5).translate(0, 3.0, 0), broad: new THREE.IcosahedronGeometry(2.0, 0).translate(0, 3.7, 0),
        palm: mergeGeometries([new THREE.CylinderGeometry(0.14, 0.2, 7, 4).translate(0, 3.5, 0), new THREE.ConeGeometry(2.6, 1.1, 6).rotateX(Math.PI).translate(0, 7.3, 0)].map(g => g.index ? g.toNonIndexed() : g)) };   // (far palms: a thin trunk under a flat spray, not a ball)
    const { LO, LO_TRUNK } = treeLods();   /* (the low-poly trees: models/flora.js) */
    // (2026-12-10: a generator — a tile's 528 tries asked the land ~15–19 ms in one go near Thaloria; it pauses every ~1.5 ms)
    // A tile's own trees (not those carrying a place's forest on past its edge, nor dropped round it: those are worked
    // out live, the places being built as you come): [{ kind, x, z, h, s, r, tint, tc }] — from the baked land when it is
    // there (engine/stream.js bake; ~6 s of a phone's start worked out here otherwise).
    function* tileTreesGen(tx, tz) {
        let ty = performance.now(); const due = () => { const t2 = performance.now(); if (t2 - ty < 1.5) return false; ty = t2; return true; };
        const rng = mulberry32(seed + tx * 7919 + tz * 104729);
        const x0 = tx * TILE - half, z0 = tz * TILE - half, out = [];
        // (2026-12-10, the user: "no straight line where the trees suddenly stop"; "a lush green forest with orange trees feels
        // weird") each tree asks the land where it stands, not the tile: how dense the woods are there, and which land's tree
        // it is — one of the biomes mixed there, by weight, so two forests interleave over a wide band and each keeps its own
        // kinds and colours. Below the rock they thin out (the same ragged lines as the ground), never one height for all;
        // high up only pines, smaller; none where the ground is painted snow or bare rock.
        /* (2026-12-10: a land denser than 2.4 — the eastern forest round the East Road — gets more tries; any other tile as before) */
        const MAXD = Math.max(2.4, ...(biomeAt ? [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]].map(([a, c]) => biomeAt(x0 + a * TILE, z0 + c * TILE)?.density ?? 0) : [0])), tries = Math.round(220 * MAXD);
        const pickIn = (Bk, h, r) => { const kinds = Bk?.vegetation?.kinds ?? { pine: 0.4, broad: 0.6 }, alpine = !(kinds.palm || kinds.banana || kinds.cactus || kinds.bush);
            if (alpine && h > 18 && r < 0.6) return (kinds.dead ?? 0) > 0.3 && r < kinds.dead ? 'dead' : 'pine';
            let acc = 0, sum = 0; for (const k of KIND_ORDER) sum += kinds[k] ?? 0; for (const k of KIND_ORDER) { acc += (kinds[k] ?? 0) / (sum || 1); if (r < acc) return k; } return 'broad'; };
        const tcol = new THREE.Color();
        for (let i = 0; i < tries; i++) {
            if ((i & 15) === 15 && due()) { yield 'f1'; ty = performance.now(); }
            const x = x0 + rng() * TILE, z = z0 + rng() * TILE, b = biomeAt ? biomeAt(x, z) : null;
            if (rng() * MAXD > Math.min(MAXD, b ? b.density : 1)) continue;
            const h = heightAt(x, z);
            if (h < WATER + 1) continue;
            const L = naturalLines(x, z), top = (b?.treeLine ?? 86) + (L.rock - 92), up = h - top;   // (the tree line wanders as the rock line does)
            if (up > 0 || (up > -16 && rng() < (up + 16) / 16)) continue;   // thinning out over 16 m below it
            if (fbm(x * 0.012 + 3, z * 0.012 + 9, 3) < (b?.clearing ?? 0.5)) continue;   // woods and clearings
            let Bk = b?.biome ?? null; if (b?.mix) { let r = rng(); for (const [B2, w] of b.mix) { Bk = B2; if ((r -= w) <= 0) break; } const own = b.mix.find(([B2, w]) => w > 0.38 && (B2.winter || B2.vegetation?.kinds?.cactus || B2.vegetation?.kinds?.palm)); if (own) Bk = own[0]; }   /* (snow and desert keep to their own trees: no green oak in the snow, no pine among the cacti) */
            if (Bk?.vegetation?.slopeMax && Math.abs(heightAt(x + 2, z) - h) + Math.abs(heightAt(x, z + 2) - h) > Bk.vegetation.slopeMax) continue;   // (no trees on the canyons' walls)
            if (clearAt && clearAt(x, z)) continue;   // roads, a town's ground
            if (stamped(x, z, 1)) continue;   // a stamped place brings its own (the land's forest runs right up to its edge)
            if (groundColor && groundColor(x, z, h, tcol)) { const hsl = tcol.getHSL({}); if ((hsl.s < 0.16 && hsl.l > 0.62 && top < 80) || (hsl.s < 0.12 && hsl.l > 0.33 && rng() < 0.85)) continue; }   // painted snow (but the frosted pines of a snow land) or bare rock (not the ash lands' dark ground: their dead trees stand)
            const high = up > -8, kind = high ? (rng() < 0.85 ? 'pine' : 'dead') : pickIn(Bk, h, rng());
            const tc = Bk?.vegetation?.colors?.[kind] ?? null;
            const sz = (0.8 + rng() * 0.6) * (high ? 0.7 : 1), ro = rng() * 6.28, ti = rng();
            /* (each value as the bake stores it, so the land worked out and the land read back are the same trees) */
            out.push({ kind, x: x0 + Math.min(65535, Math.round((x - x0) * 512)) / 512, z: z0 + Math.min(65535, Math.round((z - z0) * 512)) / 512, h: Math.round(h * 100) / 100, s: Math.round(sz * 100) / 100, r: Math.round(ro * 40) / 40, tint: Math.round(ti * 255) / 255, tc: tc == null ? null : tcol.set(tc).getHex() });
        }
        return out;
    }
    // The refined look on the open land (2026-12-26, the user: "spread the look"): where lookAt(x, z) > 0 a tile's trees carry two
    // shapes, plain and fine, swapped at once by Look › Trees and bushes; elsewhere they are drawn as ever.
    let fineShapes = null, fineTrees = look.on('trees'); const fineMats = new Map(), WILD_KIND = new Set(['palm', 'banana', 'cactus', 'bush', 'dead']), extraTrees = [];   /* (extraTrees: trees the world plants itself — the Citadel's cliffs) */
    const fineMat = (kind, part, color) => { const k = `${kind}|${part}|${color}`; let m = fineMats.get(k);
        if (!m) fineMats.set(k, m = part === 'trunk' ? seeThrough(flat(color, { vertexColors: true, flatShading: !WILD_KIND.has(kind) })) : seeThrough(WILD_WIND[kind] ? windy(flat(0xffffff, { vertexColors: true, flatShading: false }), ...WILD_WIND[kind]) : windy(flat(0xffffff, { vertexColors: true, flatShading: false }), 1.6, 5.2, kind === 'birch' ? 0.34 : kind === 'pine' ? 0.16 : 0.24))); return m; };
    const fineAt = t => !!lookAt && lookAt(t.tx * TILE - half + TILE / 2, t.tz * TILE - half + TILE / 2) > 0;
    const shapesOf = kind => (fineShapes ??= worldTreeShapes({ K, MID, LO, LO_TRUNK, CHEAP, detail: TREE_DETAIL }))[kind];
    // What lies on the open land (Look › Rocks, logs and thickets; `landDress`: content/world/wildDress.js): a mesh a tile, built with
    // its trees; switched off it is hidden at once, and the tile built again without its stones' collisions
    const woods = (x, z) => fbm(x * 0.012 + 3, z * 0.012 + 9, 3) - (biomeAt?.(x, z)?.clearing ?? 0.5), wildOk = (x, z) => !stamped(x, z, 3) && !cleared(x, z) && !(clearAt && clearAt(x, z)) && heightAt(x, z) > WATER + 1;
    let wildOn = !!landDress && look.on('wild');
    function dressWild(P) {
        if (!landDress) return; const want = look.on('wild'), NEAR = LITE ? 45 : 75;
        for (const t of tiles.values()) if (t.wild) for (const m of t.wild) m.visible = want && (!m.userData.near || Math.max(Math.abs(P.x - m.position.x), Math.abs(P.z - m.position.z)) < TILE / 2 + NEAR);   /* (the small things: the tiles close by) */
        if (want === wildOn) return; wildOn = want;
        for (const t of tiles.values()) { if (!forcedLook() && t.lod !== null && t.lod <= 2) { t.reflora = true; if (active?.t === t) active = null; queue.push({ t, lod: t.lod, d: 1e8 }); } }
    }
    function* tileWildGen(t, far) {
        let ty = performance.now(); const due = () => { const t2 = performance.now(); if (t2 - ty < 1.5) return false; ty = t2; return true; };
        const x0 = t.tx * TILE - half, z0 = t.tz * TILE - half, R = yield* landDress.dressTile({ x0, z0, size: TILE, seed: (seed + t.tx * 7919 + t.tz * 104729 + 5) >>> 0, far, biomeAt, woods, heightAt, sample: (x, z) => groundSample(x, z), ok: wildOk, due });
        for (const c of R.colliders) t.colliders.push(c); collFrame = -1;
        t.wild = [];
        for (const part of ['big', 'small']) { if (!R[part]) continue; const m = new THREE.Mesh(R[part], landDress.wildMaterial()); m.position.set(R.mx, 0, R.mz); m.receiveShadow = !far; m.castShadow = !far && part === 'big'; m.userData.dynamic = true; m.userData.near = part === 'small'; m.visible = false; scene.add(m); freeze(m); t.wild.push(m); }
    }
    const formed = (tr, kind, s) => { const f = treeForm(tr.x, tr.z, kind); return sc.set(s * f.w, s * f.h, s * f.w); };
    function dressWorldTrees() {
        const want = look.on('trees'); if (want === fineTrees) return; fineTrees = want;
        for (const t of tiles.values()) for (const im of t.trees) if (im.userData.shape) { im.geometry = im.userData.shape[+want]; im.boundingSphere = null; im.computeBoundingSphere(); }
        for (const st of stamps) if (st.built) st.group.traverse(o => { if (o.userData.fineTree) o.geometry = o.userData.shape[+want]; });
        for (const im of extraTrees) im.geometry = im.userData.shape[+want];
    }
    const addTrees = (im, shape) => { im.userData.shape = shape; im.geometry = shape[+fineTrees]; extraTrees.push(im); };
    const bushShape = new Map(), bushOf = (g, k) => { let s = bushShape.get(g); if (!s) bushShape.set(g, s = [whitened(g), bushShapes(g, true)[1].scale(k, k, k)]); return s; };   /* (a place's own bushes: userData.bush = their size) */
    // A place's own trees in the same hand: each block of them given its plain and its finer shape (its far twin: lod.far)
    const whiteOf = new Map(), whitened = g => { let w = whiteOf.get(g); if (!w) whiteOf.set(g, w = white(g)); return w; };
    function dressPlaceTrees(g, st) {
        const L = treeLods(), crownKind = o => ['pine', 'broad', 'birch'].find(k => o.geometry === MID[k] || o.geometry === L.LO[k] || o.geometry === K[k].crown || o.userData.crownOf === k);
        let n = 0; g.traverse(o => { if (o.isInstancedMesh && !o.userData.shape && !o.userData.lodFar && crownKind(o)) n += o.count; });
        const wood = n > 600; st.wood = wood; if (wood) st.treeNear = Math.min(TREE_NEAR, 130);   /* (a deep wood — the East Road, Whisper-Wood: simpler crowns, their far shapes sooner) */
        g.traverse(o => {
            if (!o.isInstancedMesh || o.userData.shape || o.userData.lodFar || Array.isArray(o.material)) return;
            if (o.userData.bush) { o.userData.shape = bushOf(o.geometry, o.userData.bush); o.userData.fineTree = true; o.material = fineMat('bush', 'crown'); o.geometry = o.userData.shape[+fineTrees]; return; }
            for (const k of WILD_KIND) {
                const trunk = o.geometry === K[k].trunk; if (!trunk && o.geometry !== K[k].crown) continue;
                const S = shapesOf(k)[wood || TREE_DETAIL === 0 ? 'mid' : 'own'];
                o.userData.shape = trunk ? S.trunk : S.crown; o.userData.fineTree = true; o.material = fineMat(k, trunk ? 'trunk' : 'crown', trunk ? o.material.color.getHex() : 0xffffff); o.geometry = o.userData.shape[+fineTrees]; return;
            }
            for (const k of ['pine', 'broad', 'birch']) {
                const crown = o.geometry === MID[k] || o.geometry === L.LO[k] || o.geometry === K[k].crown || o.userData.crownOf === k, trunk = !crown && (o.geometry === L.LO_TRUNK[k] || o.geometry === K[k].trunk);
                if (!crown && !trunk) continue;
                const S = shapesOf(k), set = TREE_DETAIL === 0 ? S.own : S.mid;
                o.userData.shape = [whitened(o.geometry), wood ? (trunk ? S.dense.trunk : S.dense.crown) : trunk ? S.own.trunk[1] : set.crown[1]]; o.userData.fineTree = true;
                o.userData.lod = trunk ? { k, trunk: true } : { k, far: whitened(L.FAR[k]) };
                o.material = fineMat(k, trunk ? 'trunk' : 'crown', trunk ? o.material.color.getHex() : 0xffffff);
                o.geometry = o.userData.shape[+fineTrees]; return;
            }
        });
    }
    // In a deep wood the trees round you (CLOSE m) wear their full round shape, the others the light one (2026-12-27, the user:
    // "some places still have old trees not round"): each leaves its block (its instance shrunk to nothing) for a mesh of near ones
    const CLOSE = [20, 26, 32][TREE_DETAIL], CLOSE_MAX = 160, cm = new THREE.Matrix4(), cinv = new THREE.Matrix4(), cc = new THREE.Color(), czero = new THREE.Matrix4().makeScale(0, 0, 0);
    function closeInit(st) {
        st.close = { blocks: [], sets: new Map(), x: 1e9, z: 1e9, fine: null };
        cinv.copy(st.group.matrixWorld).invert();
        for (const { o, k, trunk } of st.closeFound) {
            const keep = o.instanceMatrix.array.slice(), xz = new Float32Array(o.count * 2), rel = new THREE.Matrix4().multiplyMatrices(cinv, o.matrixWorld), key = k + (trunk ? '|t' : '|c');
            let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
            for (let i = 0; i < o.count; i++) { cm.fromArray(keep, i * 16); if (!cm.elements[0] && !cm.elements[2]) { xz[i * 2] = 1e9; continue; } cm.premultiply(o.matrixWorld); const x = cm.elements[12], z = cm.elements[14]; xz[i * 2] = x; xz[i * 2 + 1] = z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
            if (!st.close.sets.has(key)) {
                const im = new THREE.InstancedMesh(trunk ? shapesOf(k).own.trunk[1] : shapesOf(k).own.crown[1], o.material, CLOSE_MAX);
                im.setColorAt(0, cc.set(0xffffff)); im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = o.castShadow; im.receiveShadow = o.receiveShadow; im.userData.dynamic = true; im.userData.lodFar = true;
                st.group.add(im); st.close.sets.set(key, im);
            }
            st.close.blocks.push({ o, key, keep, xz, rel, out: new Set(), x0, x1, z0, z1 });
        }
        st.closeFound = null;
    }
    function closeTrees(st, px, pz) {
        const C = st.close; if (C.fine === fineTrees && Math.hypot(px - C.x, pz - C.z) < 3) return;
        C.x = px; C.z = pz; C.fine = fineTrees;
        for (const im of C.sets.values()) im.count = 0;
        for (const b of C.blocks) {
            const reach = fineTrees && px > b.x0 - CLOSE && px < b.x1 + CLOSE && pz > b.z0 - CLOSE && pz < b.z1 + CLOSE; if (!reach && !b.out.size) continue;
            const im = C.sets.get(b.key), M = b.o.instanceMatrix, now = new Set(); let dirty = false;
            if (reach) for (let i = 0; i < b.o.count && im.count < CLOSE_MAX; i++) { const dx = b.xz[i * 2] - px, dz = b.xz[i * 2 + 1] - pz; if (dx * dx + dz * dz > CLOSE * CLOSE) continue;
                now.add(i); im.setMatrixAt(im.count, cm.fromArray(b.keep, i * 16).premultiply(b.rel)); if (b.o.instanceColor) { b.o.getColorAt(i, cc); im.setColorAt(im.count, cc); } else im.setColorAt(im.count, cc.set(0xffffff)); im.count++; }
            for (const i of b.out) if (!now.has(i)) { cm.fromArray(b.keep, i * 16); b.o.setMatrixAt(i, cm); dirty = true; }
            for (const i of now) if (!b.out.has(i)) { b.o.setMatrixAt(i, czero); dirty = true; }
            b.out = now; if (dirty) M.needsUpdate = true;
        }
        for (const im of C.sets.values()) { im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
    }
    function* tileFloraGen(t, cheap = false, mid = false) {
        t.cheap = cheap; t.mid = mid; t.treePts = [];   /* (fresh: a build left half-way must not leave its points twice on the minimap) */
        let ty = performance.now(); const due = () => { const t2 = performance.now(); if (t2 - ty < 1.5) return false; ty = t2; return true; };
        const rng = mulberry32(seed + t.tx * 7919 + t.tz * 104729 + 1);   /* (the forest-edge ring's own draws: the tile's trees come from tileTreesGen) */
        const x0 = t.tx * TILE - half, z0 = t.tz * TILE - half;
        const byKind = Object.fromEntries(KIND_ORDER.map(k => [k, []]));
        const B = biomeAt ? biomeAt(x0 + TILE / 2, z0 + TILE / 2) : null;   // the tile's biome (its trunks' colours)
        const own = bakedTrees(t.tx, t.tz) ?? (yield* tileTreesGen(t.tx, t.tz));
        for (const tr of own) {
            if (nearForest(tr.x, tr.z)) continue;   // (round a place's forest the ring below plants instead)
            if (clearings.length && cleared(tr.x, tr.z)) continue;
            byKind[tr.kind].push(tr);
            t.treePts.push([tr.x, tr.z, tr.kind === 'pine' || tr.kind === 'dead' || tr.kind === 'cactus']);   // (the minimap draws them)
        }
        if (landDress && (wildOn || forcedLook())) for (const tr of landDress.copses({ x0, z0, size: TILE, seed: (seed + t.tx * 7919 + t.tz * 104729 + 3) >>> 0, biomeAt, woods, heightAt, ok: wildOk, rockLine: (x, z) => naturalLines(x, z).rock })) {   /* (clumps of trees in the open) */
            if (nearForest(tr.x, tr.z)) continue; byKind[tr.kind].push(tr); t.treePts.push([tr.x, tr.z, tr.kind === 'pine']);
        }
        // a place's forest carries on past its edge: within 40 m, the land's trees as dense as the place's own there, thinning out
        for (const st of stamps) {
            if (!st.edgeTrees || !inRect(st, x0 + TILE / 2, z0 + TILE / 2, TILE * 0.71 + 42)) continue;
            const TRY = 900, aTry = TILE * TILE / TRY;
            for (let i = 0; i < TRY; i++) {
                if ((i & 31) === 31 && due()) { yield 'f2'; ty = performance.now(); }
                const x = x0 + rng() * TILE, z = z0 + rng() * TILE, d = edgeDist(st, x, z), r = rng();
                if (d < 1 || d > 40) continue;
                const q = st.edgeTrees[((Math.round((Math.atan2(z - st.cz, x - st.cx) + Math.PI) / (Math.PI * 2) * 72) % 72) + 72) % 72];
                if (!q || r > q.dens * aTry * (1 - sm(0, 40, d + (fbm(x * 0.05, z * 0.05, 2) - 0.5) * 16))) continue;
                const h = heightAt(x, z); if (h < WATER + 1 || h > naturalLines(x, z).rock - 2 - rng() * 14 || (clearAt && clearAt(x, z)) || stamped(x, z, 1) || cleared(x, z)) continue;
                const k2 = rng(), kind = k2 < q.kinds.pine ? 'pine' : k2 < q.kinds.pine + q.kinds.birch ? 'birch' : 'broad';
                byKind[kind].push({ x, z, h, s: 0.8 + rng() * 0.6, r: rng() * 6.28, tint: rng() });
                (t.treePts ??= []).push([x, z, kind === 'pine']);
            }
        }
        if (cheap) {   // far: two batches only — cones (pines; dead trees in grey-brown) and rounds (broadleaves, birches)
            const fine = fineAt(t);
            const groups = { pine: [...byKind.pine.map(t2 => [t2, 'pine']), ...byKind.dead.map(t2 => [t2, 'dead']), ...byKind.cactus.map(t2 => [t2, 'cactus'])], broad: [...byKind.broad.map(t2 => [t2, 'broad']), ...byKind.birch.map(t2 => [t2, 'birch'])], birch: [], dead: [], cactus: [], palm: [...byKind.palm.map(t2 => [t2, 'palm']), ...byKind.banana.map(t2 => [t2, 'banana'])] };   // (bushes: too small to draw far)
            if (fine) { groups.pine = byKind.pine.map(t2 => [t2, 'pine']); for (const k of ['dead', 'cactus']) groups[k] = byKind[k].map(t2 => [t2, k]); }   /* (bare trees and cacti no longer cones) */
            for (const [g, list] of Object.entries(groups)) {
                if (!list.length) continue;
                const shape = fine ? shapesOf(g).far.crown : null, im = new THREE.InstancedMesh(shape ? shape[+fineTrees] : CHEAP[g], shape ? fineMat(g, 'crown') : flat(0xffffff), list.length);
                if (shape) im.userData.shape = shape;
                list.forEach(([tr, kind], i) => {
                    q.setFromAxisAngle(Y, tr.r); m4.compose(v.set(tr.x, tr.h - 0.1, tr.z), q, formed(tr, kind, tr.s * (kind === 'dead' || kind === 'cactus' ? 0.7 : kind === 'banana' ? 0.6 : 1))); im.setMatrixAt(i, m4);
                    const tc = tr.tc;
                    im.setColorAt(i, kind === 'dead' ? col.setHex(0x4a4038) : kind === 'cactus' ? col.setHex(0x4e7a3a) : tc ? col.set(tc) : kind === 'pine' ? col.setHSL(0.33, 0.4, 0.18 + tr.tint * 0.06) : kind === 'birch' ? col.setHSL(0.25, 0.42, 0.38) : col.setHSL(0.25 + tr.tint * 0.05, 0.45, 0.25));
                    collFrame = -1; t.colliders.push({ x: tr.x, z: tr.z, r: K[kind].r * sc.x, kind: 'wall', y0: tr.h - 0.5, y1: tr.h + 5 * sc.y, tree: true });
                });
                im.userData.dynamic = true; scene.add(im); freeze(im); t.trees.push(im);
            }
            return;
        }
        const fineTile = fineAt(t);
        for (const [kind, list] of Object.entries(byKind)) {
            if (!list.length) continue;
            const shape = fineTile ? shapesOf(kind)[mid ? 'mid' : 'own'] : null;
            const Kd = K[kind], noCrown = !Kd.crown.attributes.position;
            const loTrunk = LO_TRUNK[kind] && (TREE_DETAIL === 0 || (TREE_DETAIL === 1 && mid)), crownGeo = TREE_DETAIL === 0 ? (mid ? LO[kind] : MID[kind]) ?? Kd.crown : mid && MID[kind] ? MID[kind] : Kd.crown;
            const trunks = cheap && !noCrown ? null : new THREE.InstancedMesh(shape ? shape.trunk[+fineTrees] : loTrunk ? LO_TRUNK[kind] : Kd.trunk, shape ? fineMat(kind, 'trunk', B?.trunk?.[kind] ?? Kd.trunkColor) : flat(B?.trunk?.[kind] ?? Kd.trunkColor), list.length), crowns = noCrown ? null : new THREE.InstancedMesh(shape ? shape.crown[+fineTrees] : crownGeo, shape ? fineMat(kind, 'crown') : seeThrough(flat(0xffffff)), list.length);
            if (shape) { if (trunks) trunks.userData.shape = shape.trunk; if (crowns) crowns.userData.shape = shape.crown; }
            list.forEach((tr, i) => {
                q.setFromAxisAngle(Y, tr.r); m4.compose(v.set(tr.x, tr.h - 0.1, tr.z), q, formed(tr, kind, tr.s));
                trunks?.setMatrixAt(i, m4); crowns?.setMatrixAt(i, m4);
                if (crowns) crowns.setColorAt(i, tr.tc ? col.set(tr.tc).offsetHSL(0, 0, (tr.tint - 0.5) * 0.06) : kind === 'pine' ? col.setHSL(0.33, 0.4, 0.18 + tr.tint * 0.06) : kind === 'birch' ? col.setHSL(0.25 + tr.tint * 0.03, 0.42, 0.38) : col.setHSL(0.25 + tr.tint * 0.05, 0.45, 0.25));
                if (kind !== 'bush') { collFrame = -1; t.colliders.push({ x: tr.x, z: tr.z, r: Kd.r * sc.x, kind: 'wall', y0: tr.h - 0.5, y1: tr.h + 5 * sc.y, tree: true }); }   /* (you walk through a shrub) */
            });
            for (const im of [trunks, crowns]) { if (!im) continue; im.castShadow = !cheap; im.receiveShadow = !cheap; im.userData.dynamic = true; scene.add(im); freeze(im); t.trees.push(im); }
        }
    }

    function build(t, lod) { const t0 = performance.now(), it = buildGen(t, lod); while (!it.next().done); const ms = performance.now() - t0; stats.lastMs = ms; stats.maxMs = Math.max(stats.maxMs * 0.995, ms); }
    let active = null;   // the tile being built a slice at a time: { t, lod, gen }
    function* buildGen(t, lod) {
        while (bakeWaiting(t)) yield 'wait';   /* (its baked block on its way: the slice goes to other work) */
        const geo = yield* tileGeometryGen(t.tx, t.tz, LOD(lod));   // (the old ground stays until the new one is ready)
        if (t.mesh) { scene.remove(t.mesh); t.mesh.geometry.dispose(); }
        t.sample = tileSampler(geo, t.tx * TILE - half, t.tz * TILE - half, LOD(lod), TILE / LOD(lod));   /* (the road strips lie on it) */
        dropRoads(t);
        if (roadStrips && lod <= 2) {   /* (2026-12-20, the user: "the road changes too much and too fast": the strip ran out ~130 m ahead into a thin painted trail — now to the trees' reach) */  yield 'r'; layRoads(t); }
        t.mesh = new THREE.Mesh(geo, terrainMat);
        t.mesh.receiveShadow = lod <= 1; t.mesh.userData.dynamic = true;
        scene.add(t.mesh); freeze(t.mesh);
        const wantTrees = lod <= 2, cheap = lod >= 2, mid = lod === 1;
        if (wantTrees && (t.trees.length || t.wild) && (t.cheap !== cheap || t.mid !== mid || t.reflora)) dropFlora(t);
        t.reflora = false;   // near ↔ middle ↔ far: rebuilt at the other detail
        if (wantTrees && !t.trees.length && !t.wild) { yield 'f'; yield* tileFloraGen(t, cheap, mid); if (landDress && (wildOn || forcedLook())) yield* tileWildGen(t, cheap); }   // (the trees in a slice of their own)
        if (!wantTrees && (t.trees.length || t.wild)) dropFlora(t);
        t.lod = lod; t.pending = false; stats.built++;
        if (roadStrips) for (const o of tiles.values()) if (o !== t && o.roads && Math.abs(o.tx - t.tx) <= 1 && Math.abs(o.tz - t.tz) <= 1 && o.roadsOn?.has(t.tx + ',' + t.tz)) relay.add(o);   /* (their road's end lies on this ground, which has just changed) */
    }
    function dropFlora(t) { collFrame = -1; for (const im of t.trees) { scene.remove(im); im.dispose(); } t.trees = []; t.colliders = []; t.treePts = []; if (t.wild) { for (const m of t.wild) { scene.remove(m); m.geometry.dispose(); } t.wild = null; } }
    function drop(key, t) { if (active?.t === t) active = null; if (t.mesh) { scene.remove(t.mesh); t.mesh.geometry.dispose(); } dropRoads(t); dropFlora(t); tiles.delete(key); }
    function dropRoads(t) { for (const m of t.roads ?? []) { scene.remove(m); m.geometry.dispose(); } t.roads = null; }
    // a tile's road strips; roadsOn: the neighbours whose ground they reach onto (2026-12-29, the user's picture: a hump on the
    // high road — an end laid on the next tile while that was still coarse, and never laid again once it was fine)
    const relay = new Set(); let reach = null;
    function layRoads(t) { reach = new Set(); dropRoads(t); t.roads = roadStrips.build(t.tx, t.tz, groundSample); if (footStrips) t.roads.push(...footStrips.build(t.tx, t.tz, groundSample)); reach.delete(t.tx + ',' + t.tz); t.roadsOn = reach; reach = null; for (const m of t.roads) { scene.add(m); m.updateMatrixWorld(true); } }
    // (2026-12-13) the ground as drawn at a point: its tile's mesh when built, else the land itself
    function groundSample(x, z, out) {
        const key = `${Math.floor((x + half) / TILE)},${Math.floor((z + half) / TILE)}`, t = tiles.get(key), h = t?.sample?.(x, z, out); reach?.add(key);
        return h ?? heightAt(x, z) - sinkAt(x, z);
    }

    // Grass on the open land (Look › Grass and wind): the glade's fields of blades, over the tiles' own triangles
    const tileAt = (x, z) => tiles.get(`${Math.floor((x + half) / TILE)},${Math.floor((z + half) / TILE)}`);
    const gstep = TILE / LOD(0), gseg = LOD(0), gn = gseg + 1;
    const onTile = new Map(), placesOn = (x, z) => { const i = Math.floor(x / 64), j = Math.floor(z / 64), k = i * 4096 + j; let l = onTile.get(k); if (!l) onTile.set(k, l = stamps.filter(st => !st.overlay && inRect(st, i * 64 + 32, j * 64 + 32, 50))); return l; };
    const landGrass = !lookAt ? null : createGrass({ scene, preset: quality.name, own: !!grassOn,   /* (own: the land's rule says where, and in what colour — Nythoria's silver grass) */
        within: (P, r) => !stamps.some(st => !st.overlay && !st.map?.grassAt && inShape(st, P.x, P.z, -r)),   /* (deep inside a place: its own ground) */
        ready: (x, z) => { for (const st of placesOn(x, z)) if (!st.built && inShape(st, x, z, 2)) return false; const t = tileAt(x, z); return !!t && t.lod !== null && LOD(t.lod) === gseg && !!t.mesh; },
        sample: (x, z, Q) => {
            for (const st of placesOn(x, z)) if (inShape(st, x, z, 0.5)) {   /* (a place's own ground: its yards and meadows — region.js, thaloriaCity.js grassAt) */
                if (!st.built || !st.map.grassAt?.(x - st.ox, z - st.oz, Q)) return false;
                Q.h += st.oy; return Q.g >= Q.r * 1.2 && Q.h > WATER + 0.3 && Math.hypot(Q.nx, Q.nz) < 0.95 && !(grassClear?.(x, z)) && !colliderAt(coll(x, z), x, z, 0.3, Q.h + 0.2);
            }
            const t = tileAt(x, z); if (!t?.mesh || LOD(t.lod) !== gseg) return false;
            const u = (x - (t.tx * TILE - half)) / gstep, v = (z - (t.tz * TILE - half)) / gstep, i = Math.min(gseg - 1, Math.floor(u)), j = Math.min(gseg - 1, Math.floor(v)), fx = u - i, fz = v - j;
            const H = t.mesh.geometry.attributes.position.array, C = t.mesh.geometry.attributes.color.array, a = j * gn + i, low = fx + fz < 1, p = low ? a : a + gn + 1, qx = low ? a + 1 : a + gn, qz = low ? a + gn : a + 1;
            const wx = low ? fx : 1 - fx, wz = low ? fz : 1 - fz, w0 = 1 - wx - wz, s = low ? 1 : -1, hp = H[p * 3 + 1], hx = H[qx * 3 + 1], hz = H[qz * 3 + 1];
            Q.h = hp * w0 + hx * wx + hz * wz; Q.nx = -s * (hx - hp) / gstep; Q.nz = -s * (hz - hp) / gstep;
            Q.r = C[p * 3] * w0 + C[qx * 3] * wx + C[qz * 3] * wz; Q.g = C[p * 3 + 1] * w0 + C[qx * 3 + 1] * wx + C[qz * 3 + 1] * wz; Q.b = C[p * 3 + 2] * w0 + C[qx * 3 + 2] * wx + C[qz * 3 + 2] * wz;
            if ((grassOn ? !grassOn(x, z, Q) : Q.g < Q.r * 1.2) || Q.h < WATER + 0.5 || Math.hypot(Q.nx, Q.nz) > 0.95) return false;   /* (green, dry, not a cliff — asked first: cheap) */
            for (const st of stamps) if (st.overlay && inShape(st, x, z, 0.5)) { if (st.built && colliderAt(coll(x, z), x, z, 0.35, Q.h + 0.2)) return false; }   /* (a place has its own ground; a farm or a signpost stands on the land's: it grows up to their walls) */
            return !(grassClear?.(x, z));
        } });
    if (lookAt) for (const st of stamps) if (st.map?.gladeGrass) st.map.gladeGrass.limit.inside = (x, z) => edgeDist(st, x + st.ox, z + st.oz) < -0.2;
    let cx = null, cz = null, lastP = null;
    function stream(px, pz) {
        const tx = Math.floor((px + half) / TILE), tz = Math.floor((pz + half) / TILE);
        if (tx !== cx || tz !== cz) {   // the player crossed into another tile: what should exist, at what detail
            cx = tx; cz = tz;
            const want = new Map();
            for (let dz = -VIEWQ; dz <= VIEWQ; dz++) for (let dx = -VIEWQ; dx <= VIEWQ; dx++) {
                const x = tx + dx, z = tz + dz, d = Math.max(Math.abs(dx), Math.abs(dz));
                if (x < 0 || z < 0 || x >= NT || z >= NT || Math.hypot(dx, dz) > VIEWQ + 0.5) continue;
                want.set(`${x},${z}`, { x, z, d });
            }
            for (const [key, t] of tiles) if (!want.has(key)) drop(key, t);
            queue.length = 0;
            for (const [key, w] of want) {
                let t = tiles.get(key);
                if (!t) { t = { tx: w.x, tz: w.z, lod: null, mesh: null, trees: [], colliders: [] }; tiles.set(key, t); }
                const lod = w.d <= 1 ? w.d : w.d <= 3 ? 2 : 4;
                if (active?.t === t) { if (active.lod === lod) continue; active = null; }   // (being built at the detail still wanted: carry on)
                if (t.lod === null || LOD(t.lod) !== LOD(lod) || (lod <= 2) !== (t.lod <= 2) || t.reflora) queue.push({ t, lod, d: w.d });
            }
            queue.sort((a, b) => a.d - b.d);
        }
        const s0 = performance.now();   // a few ms of building each frame, a slice at a time (at least one slice)
        do {
            if (!active) { if (!queue.length) break; const job = queue.shift(); active = { t: job.t, lod: job.lod, gen: buildGen(job.t, job.lod) }; }
            const t1 = performance.now(), r = active.gen.next(), ms = performance.now() - t1;
            stats.lastMs = ms; stats.maxMs = Math.max(stats.maxMs * 0.995, ms);
            if (ms > 4) hev('tslice', (active.lab ?? 'start') + '>' + (r.done ? 'end' : r.value), Math.round(ms), active.lod);
            active.lab = r.value;
            if (r.done) active = null;
            else if (r.value === 'wait') { if (queue.length && !bakeWaiting(queue[0].t)) { queue.push({ t: active.t, lod: active.lod, d: 99 }); active = null; continue; } break; }   /* (waiting on its baked block: let a tile whose block is here go first, else stop this frame) */
        } while (performance.now() - s0 < (map.sliceMs ?? SLICE_MS));   /* (map.sliceMs: more while nobody plays — the title, a teleport's black: main.js) */
        if (relay.size && !active) { const o = relay.values().next().value; relay.delete(o); if (o.roads && tiles.get(o.tx + ',' + o.tz) === o) layRoads(o); }   /* (one a frame) */
        { const ms = performance.now() - s0; if (ms > 2) hev('tiles', null, Math.round(ms)); }
        water.position.set(px, WATER, pz);
    }

    // Colliders near a point: only the 3×3 tiles round it (thousands of trees are loaded; a check touches ~a hundred).
    let frame = 0;
    /* (each tile's list made once and shared — read-only for callers: a new list and nine strings per check were
       a good part of the game's garbage; 2026-12-10) */
    function coll(x, z) {
        const tx = Math.floor((x + half) / TILE), tz = Math.floor((z + half) / TILE), ck = tx * 8192 + tz;
        if (collFrame < 0 || collCache.size > 48) { collFrame = 0; collCache.clear(); }   /* (kept until a tree, a wall or a place's colliders change: collFrame = -1) */
        const had = collCache.get(ck); if (had) return had;
        const out = []; collCache.set(ck, out);
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const k = `${tx + dx},${tz + dz}`, t = tiles.get(k), wb = wallB.get(k); if (t) for (const c of t.colliders) out.push(c); if (wb) for (const c of wb) out.push(c); for (const st of stamps) { const sc2 = st.built && st.coll.get(k); if (sc2) for (const c of sc2) out.push(c); } }
        return out;
    }
    function collBig(x, z) { const l = coll(x, z); return l.big ??= l.filter(c => c.ax !== undefined || c.r > 2); }

    const hud = document.createElement('div');
    hud.style.cssText = 'position:fixed;left:8px;top:8px;z-index:30;font:12px monospace;color:#e8f0e0;background:#0008;padding:4px 7px;border-radius:4px;pointer-events:none;display:none';
    document.body.append(hud);
    let fpsT = 0, fpsN = 0, fps = 0, worst = 0, moodNow = null; const curFog = new THREE.Color(mood?.fog ?? '#c8d4d8');

    const EDGE = half - 20;
    // A place with its own water above the world's sea (the glade's lake and pool): inside it, its level counts
    function placeWater(x, z) { for (const st of stamps) if (st.built && st.map.waterLevel != null && inShape(st, x, z)) return { wl: st.map.waterLevel + st.oy, st }; return null; }
    const tmpC = new THREE.Color();
    const nearForest = (x, z) => stamps.some(st => st.edgeTrees && inRect(st, x, z, 40) && (() => { const d = edgeDist(st, x, z); if (d > 30) return false; const q = st.edgeTrees[((Math.round((Math.atan2(z - st.cz, x - st.cx) + Math.PI) / (Math.PI * 2) * 72) % 72) + 72) % 72]; return !!q && q.dens > 0.002; })());
    // A place's ground colours along its edge (72 sectors round it), from its own ground meshes' vertex colours just inside the outline
    function* sampleEdgeColours(st) {   // (a generator: yields every few ms — ~0.1 s for New Ravenspire in one go; 2026-12-10)
        let ty = performance.now(); const pace = function* () { if (performance.now() - ty > 4) { yield 'edgecol'; ty = performance.now(); } };
        const acc = Array.from({ length: 72 }, () => [0, 0, 0, 0]), v = new THREE.Vector3(), c = new THREE.Color();
        const trees = Array.from({ length: 72 }, () => ({ n: 0, pine: 0, broad: 0, birch: 0 })), im = new THREE.Matrix4();
        const sector = (x, z) => ((Math.round((Math.atan2(z - st.cz, x - st.cx) + Math.PI) / (Math.PI * 2) * 72) % 72) + 72) % 72;
        st.group.updateMatrixWorld(true);
        const objs = []; st.group.traverse(o => objs.push(o));
        for (const o of objs) {
            yield* pace();
            if (o.isInstancedMesh) {   // its trees just inside the outline: how many, which kinds
                const kind = ['pine', 'broad', 'birch'].find(k => o.geometry === K[k]?.crown || o.geometry === MID[k]); if (!kind) continue;
                for (let i = 0; i < o.count; i++) {
                    if ((i & 1023) === 1023) yield* pace();
                    o.getMatrixAt(i, im); if (im.elements[0] === 0 && im.elements[5] === 0) continue;   // (taken away on the outline)
                    v.setFromMatrixPosition(im).applyMatrix4(o.matrixWorld); const d = edgeDist(st, v.x, v.z); if (d > -2 || d < -27) continue;
                    const q = trees[sector(v.x, v.z)]; q.n++; q[kind]++;
                }
                continue;
            }
            if (!o.isMesh) continue;
            const m = Array.isArray(o.material) ? o.material[0] : o.material, ca = o.geometry.attributes.color, pa = o.geometry.attributes.position;
            if (!m?.userData?.shapeClip || !pa) continue;
            const step = Math.max(1, Math.floor(pa.count / 40000));
            for (let i = 0, ni = 0; i < pa.count; i += step) {
                if ((++ni & 2047) === 0) yield* pace();
                v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld);
                const d = edgeDist(st, v.x, v.z); if (d > -1 || d < -12) continue;
                if (ca) c.setRGB(ca.getX(i), ca.getY(i), ca.getZ(i)).multiply(m.color ?? c.set(1, 1, 1)); else c.copy(m.color ?? tmpC.set(0.4, 0.5, 0.3));
                const k = ((Math.round((Math.atan2(v.z - st.cz, v.x - st.cx) + Math.PI) / (Math.PI * 2) * 72) % 72) + 72) % 72, a = acc[k];
                a[0] += c.r; a[1] += c.g; a[2] += c.b; a[3]++;
            }
        }
        const out = acc.map(a => a[3] ? [a[0] / a[3], a[1] / a[3], a[2] / a[3]] : null);
        for (let pass = 0; pass < 72 && out.some(q => !q); pass++) for (let k = 0; k < 72; k++) if (!out[k]) out[k] = out[(k + 71) % 72] ?? out[(k + 1) % 72];   // gaps from their neighbours
        st.edgeCol = out.some(q => q) ? out : null;
        // trees per m² in each sector's band (25 m deep, a 72nd of the outline long)
        const per = 2 * Math.PI * Math.sqrt((st.ha * st.ha + st.hb * st.hb) / 2) / 72;
        st.edgeTrees = trees.map(q => q.n ? { dens: q.n / (per * 25), kinds: { pine: q.pine / q.n, broad: q.broad / q.n, birch: q.birch / q.n } } : null);
        if (!st.edgeTrees.some(q => q)) st.edgeTrees = null;
    }
    // Creatures keep out of the water (user, 2026-11-21: wolves walking about a pond): a step that would take one more
    // than 0.4 m deep — the world's water, or a place's own deep water — is undone (they turn back at the shore).
    const DRY = 0.4;
    function dryBefore(hs) { return hs.map(h => h?.pos ? [h.pos.x, h.pos.y, h.pos.z] : null); }
    function dryAfter(hs, was, st) {
        for (let i = 0; i < hs.length; i++) {
            const h = hs[i], w = was[i]; if (!w || !h.pos || (h.pos.x === w[0] && h.pos.z === w[2])) continue;
            const ox = st ? st.ox : 0, oz = st ? st.oz : 0, hNew = heightAt(h.pos.x + ox, h.pos.z + oz);
            const deep = hNew < WATER - DRY && hNew < heightAt(w[0] + ox, w[2] + oz) - 0.01;
            const own = st && st.map.blockedAt && st.map.blockedAt(h.pos.x, h.pos.z, 0.3) === 'wall' && st.map.blockedAt(w[0], w[2], 0.3) !== 'wall' && (st.map.wading?.(h.pos.x, h.pos.z));
            if (deep || own) { h.pos.x = w[0]; h.pos.y = w[1]; h.pos.z = w[2]; }
        }
    }
    // on a place's deck over water (a bridge): no swimming nor wading there (as Port Silver's piers)
    const onDeck = (x, z) => { for (const st of stamps) if (st.built && st.map.deckAt && inRect(st, x, z) && st.map.deckAt(x - st.ox, z - st.oz) != null) return true; return false; };
    const map = {
        id, name, scene, heightAt, terrain: true, addTrees, get colliders() { return []; },   // (per point: coll(x, z))
        addWall, addClearing, haunts,
        /** A quest's own creatures, already made at world positions: they live with the rest, and do not come back. */
        addFoes(list) { for (const h of list) { if (h.root) h.root.userData.dynamic = true; wild.push({ h, kind: 'beast', haunt: {} }); } refreshLife(); },
        camera: { maxDist: 30, pitch: 0.38, dist: 9 },
        // Swimming (Phase 13, first pass): deep water no longer stops you — you float, head and shoulders above it.
        groundAt: (x, z, y) => {   // the land, or a place's own deck above it (the bridge by Eldrin's Tower…), or the water's surface to swim at
            const pw = placeWater(x, z);
            let g = Math.max(heightAt(x, z), (pw ? pw.wl : WATER) - SWIM_DEPTH);
            for (const st of stamps) if (st.built && st.map.deckAt && inRect(st, x, z)) { const d = st.map.deckAt(x - st.ox, z - st.oz); if (d != null && d + st.oy > g) g = d + st.oy; }
            /* a roof (Thaloria's houses): only when you are at it or above it (y: your feet) — you come down onto it, never pop up onto it */
            if (y != null) for (const st of stamps) if (st.built && st.map.roofAt && inRect(st, x, z)) { const r = st.map.roofAt(x - st.ox, z - st.oz); if (r != null && r + st.oy <= y + 0.7 && r + st.oy > g) g = r + st.oy; }
            return g;
        },
        waterAt: (x, z) => placeWater(x, z)?.wl ?? WATER,
        wading: (x, z) => { if (onDeck(x, z)) return false; const pw = placeWater(x, z); return heightAt(x, z) < (pw ? pw.wl : WATER) - 0.05 || !!(pw && pw.st.map.wading?.(x - pw.st.ox, z - pw.st.oz)); },
        swimming: (x, z) => { if (onDeck(x, z)) return false; const pw = placeWater(x, z); return heightAt(x, z) < (pw ? pw.wl : WATER) - SWIM_DEPTH + 0.05; },
        blockedAt(x, z, r, y = heightAt(x, z)) {
            const c = colliderAt(coll(x, z), x, z, r, y); if (c) return c.kind;
            if (Math.max(Math.abs(x), Math.abs(z)) > EDGE) return 'wall';
            return null;
        },
        resolve: (pos, r) => pushOut(coll(pos.x, pos.z), pos, r),
        // a story place's crest wall or its gate of flame (flagged barrier): the Aether Drift may not fly over it — at any
        // height it sets you down there (a restriction, not an invisible wall: player.js driftStep; 2026-12-06)
        // a wall that is not a tree (the Aether Drift slips through the woods, not through stone)
        solidAt: (x, z, r, y) => { for (const c of coll(x, z)) if (!c.tree && c.kind === 'wall' && y >= c.y0 - 0.3 && y <= (c.top ?? c.y1) && overlap(c, x, z, r)) return true; return false; },   /* (plain loops: no closure per check) */   // (top: the roof it shows — a house's walls stand taller for walkers than for the drift)
        barrierAt: (x, z, r) => { for (const c of coll(x, z)) if (c.barrier && overlap(c, x, z, r)) return true; return false; },
        // the camera stops only at walls (buildings, the city wall, towers), not at every tree trunk
        camBlockedAt: (x, z, y) => { const l = collBig(x, z); for (let i = 0; i < l.length; i++) { const c = l[i]; if (y >= c.y0 - 0.3 && y <= c.y1 && overlap(c, x, z, 0.2)) return true; } return false; },   /* (walls and big things only: the trees' trunks left out once per tile — it walked ~2,000 a check, 17 checks a frame) */
        // Ground too steep to climb (steep: the slope, rise over run; Eldoria's horns — summit.js): you can't walk up it,
        // and standing on it you slide down (player.js). Inside a place its own ground rules (stairs, a city's streets).
        maxSlope: steep,
        slopeAt(x, z) {
            if (steep === Infinity) return NOSLOPE;
            for (const st of stamps) if (inShape(st, x, z)) return NOSLOPE;
            if (steepOff?.(x, z)) return NOSLOPE;   // (a mountain road: always walkable, whatever its banks)
            const e = 1, gx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), gz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e), k = Math.hypot(gx, gz) || 1e-6;
            return { k, dx: -gx / k, dz: -gz / k };
        },
        passable: (x, z, y) => Math.max(Math.abs(x), Math.abs(z)) <= EDGE && !(steep < Infinity && y != null && heightAt(x, z) > y + 0.05 && map.slopeAt(x, z).k > steep),
        projectileHit(p) { if (p.y < heightAt(p.x, p.z) + 0.05) return 'ground'; const c = colliderAt(coll(p.x, p.z), p.x, p.z, 0.15, p.y); return c && p.y >= c.y0 + 0.5 ? 'object' : null; },
        groundNormal(x, z) { const e = 0.3; return new THREE.Vector3(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); },
        triggers: [], stations: [], hittables: [], gatherSpots: [], gates: [], spawns: { start: { x: 0, z: 0, facing: 0 } },   // (moved to dry, low ground below) stations: [], hittables: [], gatherSpots: [], gates: [],
        biomeAt,   /* (the lands mixed at a point: main.js skyAt asks it for the climate) */
        coldAt: biomeAt ? (x, z, h) => (biomeAt(x, z).biome?.winter ? 50 : h - naturalLines(x, z).snow + 8) : null,   // (over 0: a winter land, or the snow of the peaks — it snows there when it rains below: main.js clock)
        mapInfo: null, weatherDef: { id, biome: 'temperate' },   // (a world's chart: set below from `chart`)
        // the trees standing now in an area (the minimap)
        treesIn(x0, z0, x1, z1) { const out = []; for (const t of tiles.values()) for (const p of t.treePts ?? []) if (p[0] > x0 && p[0] < x1 && p[1] > z0 && p[1] < z1) out.push(p); return out; },
        stamps, roadTiles: () => [...tiles.values()].map(t => [t.tx, t.tz, t.lod, t.roads?.length ?? -1]),   /* (checks) */
        streamStats: () => ({ stampsBuilt: stamps.filter(s => s.built).length, placesPending: lastP ? stamps.filter(s => !s.built && inRect(s, lastP.x, lastP.z, BUILD_R)).length : 1, tiles: tiles.size, queue: queue.length + (active ? 1 : 0), built: stats.built, lastMs: +stats.lastMs.toFixed(1), maxMs: +stats.maxMs.toFixed(1), fps, worstFrameMs: +worst.toFixed(1) }),
        update(t, dt, ctx) {
            lights.update(dt, ctx.player.pos);
            frame++;
            const P = ctx.player.pos; lastP = P;
            stream(P.x, P.z);
            let building = false;
            for (const st of stamps) {   // a stamped place's creatures, while the player is within reach of it
                if (!st.built || st.iter) { if (!building && inRect(st, P.x, P.z, BUILD_R)) { building = true; if ((st.steps || st.make) && (!st.map || st.iter)) { buildStep(st); continue; } integrate(st); warm(st); } continue; }   /* its shaders compile in the background while it stays hidden (it is in the fog at this range): a phone froze for seconds compiling old Ravenspire on its first draw */   // a lazy place: built as you come near (one a frame)
                st.group.visible = !st.warming && (PLACE_R ? Math.hypot(Math.max(st.X0 - P.x, P.x - st.X1, 0), Math.max(st.Z0 - P.z, P.z - st.Z1, 0)) < PLACE_R : inRect(st, P.x, P.z, 450));   // far places are hidden (they are in the fog by then; a phone draws only what is near)
                if (st.group.visible && st.hold?.length) { let b = 0, g = 0; while (st.hold.length && (b === 0 || (b + st.hold[0][1] < 2.5e6 && g + st.hold[0][2] <= 40))) { const [c, n, k] = st.hold.shift(); b += n; g += k; st.group.add(c); } if (!st.hold.length) { st.hold = null; st.wasAwake = undefined; } }   /* (its pieces back, ~2.5 MB and ~40 buffers a frame: Whisper-Wood's 17 animals were 276 small ones in one frame) */
                if (st.group.visible && st.wood && (frame & 3) === 0) { if (st.closeFound) closeInit(st); if (st.close) closeTrees(st, P.x, P.z); }
                if (st.group.visible && st.treeLod?.length && (frame + st.treeLod.length) % 10 === 0) for (const e of st.treeLod) { const near = Math.hypot(e.x - P.x, e.z - P.z) - e.r * 0.5 < (st.treeNear ?? TREE_NEAR); e.o.visible = near; if (e.far) e.far.visible = !near; }   /* (its forest: near as it is, far a low-poly crown) */
                if (st.group.visible && st.small?.length && (frame + st.small.length) % 12 === 0) { const R2 = SMALL_M * SMALL_M; const noFern = look.on("grass") && !!st.map?.grassAt; for (const e of st.small) e.o.visible = noFern && e.o.userData.fern ? false : e.r ? Math.hypot(e.x - P.x, e.z - P.z) - e.r * 0.5 < SMALL_I : (e.x - P.x) ** 2 + (e.z - P.z) ** 2 < R2; }   // small things: only near
                if (!inRect(st, P.x, P.z, UNLOAD_R)) { if ((st.farT = (st.farT ?? 0) + dt) > UNLOAD_S && unloadStamp(st)) continue; } else st.farT = 0;
                const inside = inRect(st, P.x, P.z, 4);
                if (inside && !st.inside && !st.silent) map.onPlace?.(st.id, st.map.name ?? st.id, st);   // walked into a place (main.js: its story, its banner)
                st.inside = inside;
                st.awake = inRect(st, P.x, P.z, st.wake ?? 220);   // (a place can ask to wake only when you are on it: the mountain's fall recovery)
                if (st.awake !== st.wasAwake) {   // asleep: what lives and moves there (people, creatures) is not drawn either — nothing updates it (2026-11-25: Thaloria's people were ~300 draw calls from the glade)
                    st.wasAwake = st.awake;
                    const roots = []; st.group.traverse(o => { if (o.userData?.dynamic && o !== st.group) roots.push(o); });
                    if (!st.awake) for (const o of roots) { o.userData.sleptVisible = o.visible; o.visible = false; }
                    else for (const o of roots) if (o.userData.sleptVisible !== undefined) { o.visible = o.userData.sleptVisible; delete o.userData.sleptVisible; }
                }
                if (!st.awake) continue;
                st.lctx = localCtx(st, ctx);
                st.tick?.(st.lctx);   // the place's own world-level life (a gate of flame opening with the story)
                if ((st.map.colliders ?? []).length !== st.collN) rebucket(st);
                if ((st.map.hittables ?? []).length !== st.hitN) { st.hitN = st.map.hittables.length; refreshLife(); }   // (a chapter's duelist came or went)
                // the place's own life: its creatures, townsfolk, lamps, fires, trials — all in its frame (its sky and fog
                // belong to its old scene, which is no longer drawn)
                const hs = st.map.hittables ?? [], was = dryBefore(hs);
                if (st.map.update) st.map.update(t, dt, st.lctx);
                else for (const h of hs) h.update(dt, st.lctx);
                dryAfter(hs, was, st);
            }
            wildStep(P, dt);
            { const hs = wild.map(w => w.h), was = dryBefore(hs); for (const w of wild) w.h.update(dt, ctx); dryAfter(hs, was, null); }
            for (const l of lives) l.wpos.copy(l.h.pos).add(l.st.off);
            if ((cullT -= dt) <= 0) {   // creatures far off aren't drawn; only near ones cast shadows (a body is a dozen meshes)
                cullT = 0.3;
                for (const l of lives) {
                    const r = l.h.root; if (!r) continue;
                    const d = Math.hypot(l.wpos.x - P.x, l.wpos.z - P.z), vis = d < (LITE ? 80 : 110), sh = d < 35;   /* (low: creatures drawn to 80 m — the East Road's were 100 draws) */
                    r.visible = vis && (l.h.alive !== false || d < 60);
                    if (vis && l.shadow !== sh) { l.shadow = sh; r.traverse(o => { if (o.isMesh) o.castShadow = sh; }); }
                }
            }
            if (biomeAt) {   // the mood drifts toward the biome where you stand
                const b = biomeAt(P.x, P.z), cur = moodNow ??= { ...b.mood }, k = Math.min(1, dt * 0.6);
                for (const key of ['fogNear', 'fogFar', 'fogMix', 'light', 'nightFloor', 'grade']) cur[key] += (b.mood[key] - cur[key]) * k;
                curFog.lerp(b.fogC, k);
                shell.setMood({ ...cur, fog: '#' + curFog.getHexString() });
            }
            look.k = lookAt ? lookAt(P.x, P.z) : 0; look.open = lookAt?.open?.(P.x, P.z) ?? 0; look.grade = moodNow?.grade ?? 1;   /* (the refined look: the lands it has reached, eldoria.js lookAt; it fades out over their edge) */
            dressWorldTrees(); dressWild(P); landGrass?.update(P);
            shell.update(dt, ctx);
            fpsT += dt; fpsN++; worst = Math.max(worst * 0.98, dt * 1000);
            if (fpsT >= 1) { fps = Math.round(fpsN / fpsT); fpsT = 0; fpsN = 0; }
            hud.style.display = 'none';   // (its figures go into the one performance bar: streamStats)   // the open world's readout: only with the performance counters (Options / F3)
            let near = null, nd = 90;
            for (const mk of markers) { const d = Math.hypot(mk.x - P.x, mk.z - P.z); if (d < nd) { nd = d; near = mk; } }
            if (near) nameEl.textContent = near.name;
            nameEl.style.opacity = near ? 1 : 0;
            hud.textContent = `W1 stream · ${fps} fps · worst ${worst.toFixed(0)} ms · tiles ${tiles.size} (queue ${queue.length}) · build ${stats.lastMs.toFixed(1)}/${stats.maxMs.toFixed(1)} ms · ${(Math.hypot(P.x, P.z) / 1000).toFixed(2)} km from centre`;
        },
        onLeave() { hud.style.display = 'none'; },
    };
    // The chart (game/mapview.js): the land painted coarse, the stamped places' own charts laid on top; landmarks are
    // the world's places and every stamped place's own, moved into world coordinates.
    if (chart) {
        const landmarks = [];   // (each place's own join when it is built; the world's places are mapInfo.places)
        map.groundColor = groundColor;   /* (checks) */
        map.mapInfo = { half, water: WATER, snowH: 128, rockH: 92, ...chart, landmarks, stamps, places: places.map(p => ({ x: p.x, z: p.z, name: p.name })), biomeAt };
    }
    // The townsfolk of every stamped place, as one town (main.js talks to map.town.nearestPerson).
    const personProxy = (st, p) => new Proxy(p, { get(t, k) { if (k === 'pos') return t.pos.clone().add(st.off); const v = Reflect.get(t, k); return typeof v === 'function' ? v.bind(t) : v; } });
    map.town = {
        nearestPerson(pos, within) {
            for (const st of stamps) {
                if (!st.built || !st.map.town || !inRect(st, pos.x, pos.z, 10)) continue;
                const p = st.map.town.nearestPerson(pos.clone().sub(st.off), within);
                if (p) return personProxy(st, p);
            }
            return null;
        },
        setVisible(v) { for (const st of stamps) if (st.built) st.map.town?.setVisible?.(v); },
        update() {},
    };
    map.gatherSpots.push(...extraGather);   // the open land's own (the world: fishing along the rivers)
    // Online (2026-11-26): the creatures players can share — each built place's own, by the place (the same list on every
    // client that has built it, whatever else is near); the wildlife between places is each player's own
    map.netZones = () => stamps.filter(st => st.built).map(st => ({ zone: st.id, off: st.off, list: (st.map.hittables ?? []).filter(h => typeof h.snapshot === 'function') }));
    map.refreshLife = refreshLife;   // after anything is added to a stamp's hittables (main.js: each place's animals)
    map.unloadStamp = id => { const st = stamps.find(s2 => s2.id === id); return st ? unloadStamp(st) : false; };   /* (tests: tools) */
    map.ensureStamp = id => { const st = stamps.find(s2 => s2.id === id); return st ? integrate(st) : null; };   // (a door or a save arriving there)
    // Built at once: places given already built, and lazy ones near the arrival point; the rest as you come near.
    for (const st of stamps) if (!st.make) integrate(st);   // (lazy ones: the first frames build those near you, one a frame)
    for (const p of places) {   // every place on the world map can be arrived at (god mode's list: "place:<name>"), a little off its centre on dry ground
        let x = p.x, z = p.z;
        for (let r = 0, k = 0; r < 60 && (heightAt(x, z) < WATER + 0.5 || colliderAt(coll(x, z), x, z, 0.6, heightAt(x, z))); r += 3, k++) { x = p.x + Math.cos(k * 2.4) * r; z = p.z + Math.sin(k * 2.4) * r; }
        map.spawns[`place:${p.name}`] = { x, z, facing: 0 };
    }
    if (spawn) map.spawns.start = spawn;
    // Arrive on dry, low ground near the centre (unless the world says where).
    if (!spawn) for (let r = 0, a = 0; r < half * 0.6; r += 6, a += 2.4) { const x = Math.cos(a) * r, z = Math.sin(a) * r, h = heightAt(x, z); if (h > WATER + 2 && h < 16) { map.spawns.start = { x, z, facing: 0 }; break; } }
    // The readout hides itself when this map is no longer the one updating.
    let lastUpdate = 0; const watch = setInterval(() => { if (performance.now() - lastUpdate > 600) { hud.style.display = 'none'; nameEl.style.opacity = 0; } }, 500);
    map.dispose = () => clearInterval(watch);
    const upd = map.update; map.update = (t, dt, ctx) => { lastUpdate = performance.now(); upd(t, dt, ctx); };
    // the first ring at once, so the player never lands on nothing
    stream(map.spawns.start.x, map.spawns.start.z);
    if (bakeOff) while (queue.length && queue[0].d <= 1) { const job = queue.shift(); build(job.t, job.lod); }   /* (baked land: its blocks are fetched now and the ring is built as they come — the loading screen waits for it) */
    else for (const j of queue) bakeBlock(j.t.tx, j.t.tz);
    map.landBake = { seg: BAKE_SEG, bb: BB, nt: NT, tile: TILE, half, encodeTile, encodeTrees, samples: (tx, tz) => { const it = tileSamplesGen(tx, tz, BAKE_SEG); let r; while (!(r = it.next()).done); return r.value; }, baked: (tx, tz) => bakedSamples(tx, tz, BAKE_SEG), block: bakeBlock, off: v => { bakeOff = v; } };
    return map;
}
