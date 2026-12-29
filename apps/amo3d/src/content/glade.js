// Outdoor map: a procedural Eldoria glade — noise terrain, lake, mixed forest (oak, birch,
// maple, pine), standing stones, Eldrin's Tower in its vale across the lake (eldrin.js),
// a fenced pen, deer, and a mountain rim.
// Colliders: 'wall' blocks everything, 'hop' blocks walking but a hop clears it
// (the vocabulary of amo's movementRules.hopLanding).
import { treeForm } from './treeForm.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flat, bladeTuft, bladeMaterial, mulberry32, colliderAt, pushOut, fbm, smoothstep, NO_DECOR, DECOR, collGrid } from '../engine/lib.js';
import { placeRock, mergeRocks } from './rockShapes.js';
import { pathMask, groundLook } from '../engine/pathLook.js';
import { landLook } from '../engine/landLook.js';
import { gladeTreeShapes, bushShapes } from './gladeTrees.js';
import { fallenLog, stump as roundStump, billet, split, post as roundPost, rail as roundRail, wood, block, planked, thatch, fireStone, archStone, leafBall, propMeshes } from './gladeProps.js';
import { bedTexture, lakeLook } from './gladeWater.js';
import { valeHeight, valeReserved, valeColor, valePathDist, valeTreeOK, bridgeDeck, terraceDist, inStream, streamDist, buildEldrin, STAIR_BASE, ELDRIN, WELL_V, toWorld, toLocal } from './eldrinVale.js';
import { buildProp } from './models/buildings.js';
import { createDeer } from './actors/deer.js';
import { createWolves } from './actors/wolf.js';
import { bakeStatic } from '../engine/batch.js';
import { treeLods } from './models/flora.js';
import { buildCampfire } from '../game/campfire.js';
import { skyState, createWeather } from '../engine/sky.js';
import { createNav } from '../engine/nav.js';
import { buildMonolith } from '../game/travel.js';
import { gateSpawn } from '../engine/gates.js';
import { buildArch } from '../engine/region.js';
import { look, windy, windOn, seeThrough } from '../engine/look.js';
import { createGladeGrass } from './gladeGrass.js';
import { dressGlade } from './gladeDressing.js';
import { craterWall } from './craterRim.js';

export const WATER = -1.2;
export const WORLD_R = 98;
// The lake (2026-12-27, the user: "the very small pond where the river ends should connect to the other and we would have a
// bigger place to manoeuvre the chaloupe"): one water from the river's mouth to the far shore under the eastern rim — its
// middle line and half-width [x, z, r] — with an islet, deep in the middle, shallow and reedy in the south-east.
const LAKE_LINE = [[-6, -36, 14], [9, -33, 16], [27, -24, 20], [46, -8, 23], [54, 14, 19]], ISLET = { x: 25, z: -25, r: 5 };
export const LAKE = { x: 28, z: -18, r: 34 };   // its middle, for the map and the fish
const OUT_X = 80.5;   // the lake leaves here, by a cave under the eastern rim
export function lakeEdge(x, z) {   // metres from the shore (negative: in the water)
    if (x < -40 || x > 96 || z < -76 || z > 56) return 40;
    let best = Infinity;
    for (let i = 0; i < LAKE_LINE.length - 1; i++) {
        const [ax, az, ar] = LAKE_LINE[i], [bx, bz, br] = LAKE_LINE[i + 1], dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        best = Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k) - ar - (br - ar) * k);
    }
    const race = Math.hypot(Math.max(66 - x, 0, (x - OUT_X) * 4), z - 6) - 2.3 - Math.max(0, 76 - x) * 0.25;   // the way out: narrowing into the cliff
    return Math.min(race, best + (fbm(x * 0.055 + 40, z * 0.055 - 12, 3) - 0.5) * 11 + (fbm(x * 0.2, z * 0.2 + 9, 2) - 0.5) * 2);   /* (coves and points, never a circle) */
}
const STONES = { x: -16, z: 22, r: 6.5 };
const ARCH_THALORIA = { x: -16, z: 56 };   // the road north to Thaloria
const FIRE = { x: 5.5, z: -5.5 };   // the resting place where you arrive
const DEN = { x: 40, z: 58 };   // the wolves', under the southern rim: far from the start, the tower, the farm and the road

function rawHeight(x, z) {
    const d = Math.hypot(x, z);
    let h = (fbm(x * 0.018 + 10, z * 0.018 + 10) - 0.5) * 14 + 0.6;
    h *= 0.25 + 0.75 * smoothstep(12, 45, d);                                  // gentle meadow at spawn
    return h + craterWall(x, z);   // the crater's wall, with the pass out to the south (craterRim.js: the world outside carries it on)
}
// The road from the start through the wood to the tower's stairs (2026-12-27; it went round the lake), and a path off it to the farm.
const loc = P => P.map(([u, v]) => { const p = toWorld(u, v); return [p.x, p.z]; });
const ROADS = [[[-6, -3], ...loc([[-3.5, -57], [-7, -47], [-4.5, -37], [-7, -28], [-4, -18.5]]), [STAIR_BASE.x, STAIR_BASE.z]], loc([[-6, -24.5], [-13, -22], [-19.5, -19], [-22.6, -14.5], [-23.4, -8], [-24.2, -3.4]])];
// The way out (2026-12-26, the user: the road "changes too fast" at the vale's edge — it stopped there, pines across it):
// from the start past the arch and through the pass, as wide as the world's road by the time it meets it
const WAY = [[-6, -3], [-9, 12], [-14, 32], [-16, 56], [-15, 80], [-16.5, 100], [-16, 128]];
function wayDist(x, z) {   // metres from its edge (negative: on it)
    let best = Infinity;
    for (let i = 0; i < WAY.length - 1; i++) {
        const [ax, az] = WAY[i], dx = WAY[i + 1][0] - ax, dz = WAY[i + 1][1] - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        best = Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k));
    }
    return Math.min(best - 1.35 - 1.35 * smoothstep(64, 108, z), Math.hypot(x - FIRE.x, z - FIRE.z) - 1.9 - (fbm(x * 0.6, z * 0.6, 2) - 0.5) * 1.2);   /* (worn bare round the fire too) */
}
// Through the pass the road lies level from side to side, on a smooth climb, as the world's road that meets it (2026-12-27: it
// leaned with the crater's foot, half a metre off the world's road at the join). Its height every 2 m, worked out once.
let wayBed = null;
function passBed(x, z) {   // [metres from the road's middle, its height there]
    if (!wayBed) { const P = []; for (let q = 48; q <= 128; q += 2) { let i = 0; while (i < WAY.length - 2 && WAY[i + 1][1] < q) i++; const k = (q - WAY[i][1]) / (WAY[i + 1][1] - WAY[i][1]), px = WAY[i][0] + (WAY[i + 1][0] - WAY[i][0]) * k; P.push([px, q, valeHeight(rawHeight(px, q), px, q)]); }
        wayBed = P.map(([px, q], i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 4); j <= Math.min(P.length - 1, i + 4); j++) { s += P[j][2]; n++; } return [px, s / n]; }); }
    const f = Math.max(0, Math.min(wayBed.length - 1.001, (z - 48) / 2)), i = Math.floor(f), u = f - i, A = wayBed[i], B = wayBed[i + 1];
    return [Math.abs(x - A[0] - (B[0] - A[0]) * u), A[1] + (B[1] - A[1]) * u];
}
function roadDist(x, z) {
    let best = Infinity;
    for (const R of ROADS) for (let i = 0; i < R.length - 1; i++) {
        const [ax, az] = R[i], [bx, bz] = R[i + 1];
        const dx = bx - ax, dz = bz - az;
        const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        best = Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k));
    }
    return best;
}

// Eldrin's homestead (2026-11-28, docs/3d/HOMESTEAD_PLAN.md): a level field left of his stairs (tower-local u, v —
// eldrinVale toLocal) for the paddock, the garden and the henhouse.
export const FARM = { u0: -36, u1: -18.5, v0: -13, v1: 9, y: 0.75 };
// The field's outline: a rounded rectangle (corners of radius FARM_RC — 2026-12-02, the user: the hill round it looked too square)
const FARM_RC = 5;
function farmDist(x, z) {
    if (Math.hypot(x - ELDRIN.T.x, z - ELDRIN.T.z) > 60) return 99;
    const { u, v } = toLocal(x, z);
    return Math.max(0, Math.hypot(Math.max(FARM.u0 + FARM_RC - u, u - FARM.u1 + FARM_RC, 0), Math.max(FARM.v0 + FARM_RC - v, v - FARM.v1 + FARM_RC, 0)) - FARM_RC);
}
// …and how far the levelling reaches past it: a wide, uneven skirt (noise grows with the distance, so the field itself stays level)
function farmSkirt(x, z) { const fd = farmDist(x, z); return fd + (fbm(x * 0.06 + 31, z * 0.06 - 17, 3) - 0.5) * 9 * Math.min(1, fd / 3); }
// The dock on the lake (filled in createOutdoor): a plank deck you walk on, out over the water.
const DOCK = { ax: 0, az: 0, bx: 0, bz: 0, w: 0.95, y: WATER + 0.5, on: false };
function dockDeck(x, z) {
    if (!DOCK.on) return null;
    const dx = DOCK.bx - DOCK.ax, dz = DOCK.bz - DOCK.az, L2 = dx * dx + dz * dz, k = ((x - DOCK.ax) * dx + (z - DOCK.az) * dz) / L2;
    if (k < -0.02 || k > 1.02) return null;
    return Math.hypot(x - DOCK.ax - dx * k, z - DOCK.az - dz * k) <= DOCK.w ? DOCK.y : null;
}
export function heightAt(x, z) {
    let h = rawHeight(x, z);
    h -= smoothstep(STONES.r + 4, STONES.r - 1, Math.hypot(x - STONES.x, z - STONES.z)) * (h - 0.4);
    h = valeHeight(h, x, z);
    if (z > 50 && Math.abs(x + 16) < 16) { const [pd, ph] = passBed(x, z); h += (ph - h) * smoothstep(11, 4, pd) * smoothstep(50, 78, z); }
    const fs = farmSkirt(x, z); if (fs < 11) { const k = smoothstep(11, 0.5, fs) * smoothstep(0, 4, terraceDist(x, z)); h += (FARM.y + fbm(x * 0.15, z * 0.15, 2) * 0.15 - h) * k * k * (3 - 2 * k); }   // (eased twice: the field rolls up into the hillside)
    const rd = roadDist(x, z);
    if (rd < 4) h = Math.max(h, h + (WATER + 1.1 - h) * smoothstep(4, 1.6, rd));   // a dry road along the shore
    const le = lakeEdge(x, z), sd = streamDist(x, z);
    if (le < 0) {   // its bed: a shelf, then down; half as deep in the reeds' end
        const reedy = smoothstep(6, 22, z), d = -le, bed = WATER - (0.09 * d + 3.9 * smoothstep(3, 13, d) * (1 - 0.72 * reedy)) - 0.04, isle = Math.hypot(x - ISLET.x, z - ISLET.z);
        h = Math.max(bed, WATER + 1.0 - Math.max(0, isle - 2) * 0.42 + (fbm(x * 0.3, z * 0.3, 2) - 0.5) * 0.4);
        if (isle > 16) h = bed;
    } else {   // the bank rolls down to it; the rest of the vale's floor stays dry but for the river
        const bank = WATER + 0.05 + le * (0.16 + 0.5 * smoothstep(4, 14, le));
        if (le < 14) h += (Math.min(h, bank) - h) * smoothstep(14, 5, le) * smoothstep(1.6, 3.5, rd) * (x > 74 ? smoothstep(82, 76, x) : 1);   /* (the cliff stands close on both sides of the way out) */
        if (sd > 3) h = Math.max(h, WATER + Math.min(0.62, 0.05 + le * 0.14) * smoothstep(3, 6, sd));
    }
    return h;
}

export function createOutdoor({ quality = { foliage: 1, shadows: true, shadowMap: 2048, fogFar: 1 } } = {}) {
    const scene = new THREE.Scene();
    const rng = mulberry32(1337);
    const colliders = [], collNear = collGrid(colliders);   /* (looked up by grid cell: engine/lib.js) */
    const animated = [];
    const addCollider = (c, height) => {
        const y0 = heightAt(c.x ?? c.ax, c.z ?? c.az);
        colliders.push({ ...c, y0: c.y0 ?? y0 - 0.5, y1: c.y1 ?? y0 + height });
    };
    const near = (x, z, p, r) => Math.hypot(x - p.x, z - p.z) < r;
    // A clear view from the start across the lake to the tower.
    const sight = (x, z) => {
        const tx = ELDRIN.T.x, tz = ELDRIN.T.z, L2 = tx * tx + tz * tz;
        const k = Math.max(0, Math.min(1, (x * tx + z * tz) / L2));
        return k < 0.9 && Math.hypot(x - tx * k, z - tz * k) < 5.5 + k * 1.5;   /* (a ride through the wood: the tower seen all along the road) */
    };
    const WELL = toWorld(WELL_V.u, WELL_V.v), CHOP = toWorld(-20.6, -4.6), DOCK0 = toWorld(3, -45), SHED = toWorld(-20.4, -9.2);   // (2026-12-02: a rock stood in the well — these kept clear)
    const OUTLET = { x: OUT_X, z: 6 };
    const reserved = (x, z) => near(x, z, WELL, 2.4) || near(x, z, CHOP, 2.4) || near(x, z, DOCK0, 4) ||
        Math.hypot(x, z) < 6 || near(x, z, STONES, STONES.r + 3) || near(x, z, FIRE, 6.5) || near(x, z, DEN, 5) || near(x, z, OUTLET, 6) || near(x, z, SHED, 4) || near(x, z, ARCH_THALORIA, 5) || valeReserved(x, z) || roadDist(x, z) < 2.6
        || farmDist(x, z) < 4;   // (clear round the field: no boulder before a gate)

    // ---------- sky, fog, light ----------
    const horizon = new THREE.Color(0xc9d6d4);
    scene.background = horizon;
    scene.fog = new THREE.Fog(horizon, 55, 230 * quality.fogFar);
    const sky = new THREE.Mesh(
        new THREE.SphereGeometry(450, 32, 16),
        new THREE.ShaderMaterial({
            side: THREE.BackSide, depthWrite: false, fog: false,
            uniforms: { top: { value: new THREE.Color(0x3d6ca8) }, bottom: { value: horizon.clone() } },
            vertexShader: `varying vec3 vP; void main(){ vP = normalize(position);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
            fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 vP;
                void main(){ float t = clamp(vP.y * 1.8 + 0.05, 0.0, 1.0);
                gl_FragColor = vec4(mix(bottom, top, pow(t, 0.8)), 1.0);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
                }`,
        }),
    );
    sky.renderOrder = -1;
    scene.add(sky);

    const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x4a3b28, 1.1);
    scene.add(hemi);
    const valeFog = new THREE.Color(0x7f948a);
    let moodK = 0;
    const weatherFx = createWeather(scene, quality);
    const fogTmp = new THREE.Color();
    const sun = new THREE.DirectionalLight(0xfff0d0, 2.8);
    sun.castShadow = true;
    sun.castShadow = quality.shadows;
    sun.shadow.mapSize.set(quality.shadowMap, quality.shadowMap);
    const SR = quality.shadowRange ?? 48;   // shadows reach this far around the player (quality preset)
    Object.assign(sun.shadow.camera, { left: -SR, right: SR, top: SR, bottom: -SR, near: 1, far: 320 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    scene.add(sun, sun.target);
    // (2026-12-10, perf: in the open world the world's own sky lights the glade — its sun and sky light are its own map's
    // shell, left out with it (the user: "the darker glade was ok"); kept, they lit everything within ~450 m a second time
    // and drew every shadow twice: ~375 of ~1,075 draws by Eldrin's Tower on high, a phone at 30 fps)
    for (const o of [hemi, sun, sun.target]) o.userData.shell = true;
    const SUN_OFFSET = new THREE.Vector3(40, 60, 25);

    // ---------- terrain ----------
    const SIZE = 240, SEG = 200;
    const tGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
    tGeo.rotateX(-Math.PI / 2);
    const tp = tGeo.attributes.position;
    const colors = new Float32Array(tp.count * 3);
    const cSand = new THREE.Color(0xbfa874), cGrassA = new THREE.Color(0x4d7a35), cGrassB = new THREE.Color(0x7aa04a),
        cDirt = new THREE.Color(0x6e5a3c), cRock = new THREE.Color(0x77726b), cSnow = new THREE.Color(0xe9eef2),
        cMoss = new THREE.Color(0x3f5a2a), cBed = new THREE.Color(0x4e4a48), cPale = new THREE.Color(0x948b7c), cCliff = new THREE.Color();
    const col = new THREE.Color();
    const steepAt = (x, z) => Math.hypot(heightAt(x + 0.6, z) - heightAt(x - 0.6, z), heightAt(x, z + 0.6) - heightAt(x, z - 0.6)) / 1.2;
    // the ground's colour at a point; bare = false: without the paths and the beach's sand (engine/pathLook.js)
    const groundAt = (x, z, h, bare) => {
        const n = fbm(x * 0.08, z * 0.08, 3);
        if (bare && h < WATER + 0.35) col.copy(cSand);
        else if (h > 70 + n * 14) col.copy(cRock).lerp(cSnow, smoothstep(70 + n * 14, 82 + n * 14, h) * (1 - smoothstep(2.4, 4, steepAt(x, z))));   /* (snow only up where the world has it, ~105 m, and not on the sheer faces) */
        else if (h > 44 + n * 26) col.copy(cRock).lerp(cDirt, n * 0.25);
        else if (h > 6 + n * 3) col.copy(cMoss).lerp(cGrassA, n).lerp(cRock, 0.25 * smoothstep(12, 26, h));   /* (the lower shelves green, where they are not cliff) */
        else col.copy(cGrassA).lerp(cGrassB, n).lerp(cDirt, Math.max(0, fbm(x * 0.03 + 50, z * 0.03, 3) - 0.62) * 2.5);
        const e = 0.6, slope = Math.hypot(heightAt(x + e, z) - heightAt(x - e, z), heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e);
        if (slope > 0.9 && h > 1) {   // cliffs read as rock: old lava beds, dark and pale, tilted, with moss where it is damp (low down)
            const bed = fbm(x * 0.012 + z * 0.008 + 3, h * 0.085 + fbm(x * 0.03, z * 0.03, 2) * 2.2, 2), k = smoothstep(4, 12, h);
            cCliff.copy(cRock).lerp(cBed, k * smoothstep(0.5, 0.62, bed) * 0.85).lerp(cPale, k * smoothstep(0.46, 0.34, bed) * 0.7).lerp(cMoss, 0.4 * smoothstep(34, 8, h) * smoothstep(0.5, 0.68, n));
            col.lerp(cCliff, smoothstep(0.9, 1.6, slope) * (1 - smoothstep(80, 94, h) * smoothstep(3.8, 2.2, slope)));
        }
        if (bare && (roadDist(x, z) < 1.4 || wayDist(x, z) < 0)) col.lerp(cDirt, 0.8);
        valeColor(x, z, col, cDirt, cMoss, !bare);
        return slope;
    };
    for (let i = 0; i < tp.count; i++) {
        const x = tp.getX(i), z = tp.getZ(i);
        const h = heightAt(x, z);
        tp.setY(i, h);
        groundAt(x, z, h, true);
        colors.set([col.r, col.g, col.b], i * 3);
    }
    tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    tGeo.computeVertexNormals();
    const groundGrid = { size: SIZE, seg: SEG, C: colors, H: Float32Array.from({ length: tp.count }, (_, i) => tp.getY(i)) };   /* (the grass stands on it: gladeGrass.js) */
    const paths = pathMask(SIZE, 400, (x, z, out) => {
        const d = Math.min(roadDist(x, z) - 1.35, wayDist(x, z), valePathDist(x, z)), h = d < 3 || Math.hypot(x, z) < 95 ? heightAt(x, z) : 9;
        const shore = h < WATER + 1.6 ? (WATER + 0.35 - h) / Math.max(0.12, Math.hypot(heightAt(x + 0.6, z) - h, heightAt(x, z + 0.6) - h) / 0.6) : -9;   /* (metres from the sand's edge, by the slope of the shore) */
        const inside = Math.max(-d, shore); if (inside > -2.6) { groundAt(x, z, h, false); out.copy(col); }
        return inside;
    });
    const terrain = new THREE.Mesh(tGeo, landLook(groundLook(flat(0xffffff, { vertexColors: true }), paths, { sandY: WATER + 0.35, sand: cSand, dirt: new THREE.Color(0x86704e), dirtOut: new THREE.Color(0x9c8460), out: [62, 112] })));   /* (Options › Graphics › Look › Roads and paths, Slopes and cliffs) */
    terrain.receiveShadow = true;
    scene.add(terrain);

    const water = new THREE.Mesh(
        new THREE.PlaneGeometry(SIZE, SIZE, 1, 1).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x2b6480, transparent: true, opacity: 0.82, roughness: 0.12, metalness: 0.15 }),
    );
    water.position.y = WATER;
    const bed = bedTexture(groundGrid); lakeLook(water.material, bed, WATER);   /* (Options › Graphics › Look › Water) */
    water.receiveShadow = true;
    scene.add(water);

    // ---------- trees ----------
    const G = {
        pineTrunk: new THREE.CylinderGeometry(0.16, 0.26, 2.0, 6).translate(0, 1.0, 0),
        pine: mergeGeometries([
            new THREE.ConeGeometry(1.5, 2.4, 7).translate(0, 2.4, 0),
            new THREE.ConeGeometry(1.15, 2.0, 7).translate(0, 3.5, 0),
            new THREE.ConeGeometry(0.75, 1.7, 7).translate(0, 4.5, 0),
        ]),
        broadTrunk: mergeGeometries([
            new THREE.CylinderGeometry(0.2, 0.34, 2.8, 7).translate(0, 1.4, 0),
            new THREE.CylinderGeometry(0.07, 0.13, 1.5, 5).rotateZ(-0.9).translate(0.55, 2.5, 0),
            new THREE.CylinderGeometry(0.07, 0.12, 1.3, 5).rotateZ(0.8).rotateY(2).translate(0.19, 2.45, 0.42),
            new THREE.CylinderGeometry(0.06, 0.11, 1.2, 5).rotateX(0.85).translate(0, 2.6, 0.45),
        ]),
        broad: mergeGeometries([
            new THREE.IcosahedronGeometry(1.75, 1).translate(0, 3.7, 0),
            new THREE.IcosahedronGeometry(1.25, 1).translate(1.3, 3.2, 0.2),
            new THREE.IcosahedronGeometry(1.2, 1).translate(-1.1, 3.3, 0.6),
            new THREE.IcosahedronGeometry(1.1, 1).translate(0.2, 3.1, -1.2),
            new THREE.IcosahedronGeometry(1.0, 1).translate(0.1, 4.7, 0.2),
        ]),
        birchTrunk: new THREE.CylinderGeometry(0.09, 0.15, 4.4, 6).translate(0, 2.2, 0),
        birch: mergeGeometries([
            new THREE.IcosahedronGeometry(0.95, 0).scale(0.85, 1.35, 0.85).translate(0, 3.7, 0),
            new THREE.IcosahedronGeometry(0.75, 0).scale(0.9, 1.3, 0.9).translate(0.45, 4.5, 0.2),
            new THREE.IcosahedronGeometry(0.75, 0).scale(0.9, 1.2, 0.9).translate(-0.35, 3.0, -0.25),
            new THREE.IcosahedronGeometry(0.6, 0).translate(-0.2, 4.9, -0.1),
        ]),
    };
    const trees = [];
    // Room for each crown (2026-11-28, the user: many trees overlapped): a tree is kept only where its crown clears its
    // neighbours' — pines may stand closer than the broad oaks and maples (a grid of 8 m cells keeps the test cheap).
    const CROWN = { pine: 1.25, oak: 1.9, maple: 1.9, birch: 1.0 }, cells = new Map(), cellOf = (x, z) => `${Math.floor(x / 8)},${Math.floor(z / 8)}`;
    const roomFor = (x, z, kind, s) => {
        const r = CROWN[kind] * s, cx = Math.floor(x / 8), cz = Math.floor(z / 8);
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of cells.get(`${cx + i},${cz + j}`) ?? [])
            if (Math.hypot(t.x - x, t.z - z) < (r + CROWN[t.kind] * t.s) * 0.85) return false;
        return true;
    };
    const plant = t => { const k = cellOf(t.x, t.z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); trees.push(t); };
    for (let i = 0; i < 3200 && trees.length < 700; i++) {
        const a = rng() * Math.PI * 2, d = 8 + Math.sqrt(rng()) * 88;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        const h = heightAt(x, z);
        if (h < WATER + 0.5 || h > 14 || reserved(x, z) || sight(x, z) || !valeTreeOK(x, z)) continue;
        if (fbm(x * 0.035 + 7, z * 0.035 - 3, 3) < 0.5 && rng() > 0.07) continue; // forest clusters
        const conifer = rng() < Math.min(0.9, Math.max(0.12, (d - 32) / 45 + (h > 4 ? 0.35 : 0)));
        const r = rng();
        const kind = lakeEdge(x, z) < 9 ? (r < 0.8 ? 'birch' : 'oak') : conifer ? 'pine' : r < 0.55 ? 'oak' : r < 0.85 ? 'birch' : 'maple';   /* (birches along the water) */
        const ts = 0.75 + rng() * 0.6;
        if (!roomFor(x, z, kind, ts)) continue;
        plant({ x, z, h, kind, s: ts, rot: rng() * 6.28, tint: rng() });
    }
    // Eldrin's vale: tall dark pines crowding the cliff top and flanks, a few big oaks in front.
    for (let i = 0; i < 4200 && trees.length < 1080; i++) {
        const a = rng() * Math.PI * 2, d = 10 + Math.sqrt(rng()) * 44;
        const x = ELDRIN.T.x + Math.cos(a) * d, z = ELDRIN.T.z + Math.sin(a) * d;
        const h = heightAt(x, z);
        if (h < WATER + 0.6 || reserved(x, z) || sight(x, z) || Math.hypot(x, z) > 95 || !valeTreeOK(x, z)) continue;
        const e = 0.8, slope = Math.hypot(heightAt(x + e, z) - heightAt(x - e, z), heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e);
        if (slope > 1.3) continue;
        const oak = h < 4 && rng() < 0.55;   /* (2026-12-27: big leafy trees close by, pines up the mountain — the painting's wood) */
        const ts = oak ? 1.3 + rng() * 0.65 : 1.3 + rng() * 0.9, kind = oak ? 'oak' : 'pine';
        if (!roomFor(x, z, kind, ts)) continue;
        plant({ x, z, h, kind, s: ts, rot: rng() * 6.28, tint: rng() * 0.6 });
    }
    // Pines on the crater's shelves and lower slopes, thinning out toward the bare cliffs (2026-12-27; its own dice: nothing else moves)
    { const own = mulberry32(2712); for (let i = 0, n = 0; i < 2600 && n < 120; i++) {
        const a = own() * Math.PI * 2, d = 76 + own() * 38, x = Math.cos(a) * d, z = Math.sin(a) * d, h = heightAt(x, z), sc = own(), ro = own() * 6.28, ti = own(), keep = own();
        if (h < 3 || h > 62 || keep < h / 90 || reserved(x, z) || sight(x, z) || wayDist(x, z) < 5 || !valeTreeOK(x, z) || lakeEdge(x, z) < 4) continue;
        if (Math.hypot(heightAt(x + 0.9, z) - heightAt(x - 0.9, z), heightAt(x, z + 0.9) - heightAt(x, z - 0.9)) / 1.8 > 1.25) continue;
        const kind = h < 12 && ti < 0.3 ? 'birch' : 'pine', ts = 0.8 + sc * 0.7;
        if (!roomFor(x, z, kind, ts)) continue;
        plant({ x, z, h, kind, s: ts, rot: ro, tint: ti * 0.8 }); n++;
    } }
    // A screen of trees between the homestead and the lake (2026-12-02, the user: hide the farm a bit): oaks, birches and a
    // few pines on the shore band below the garden and along the paddock's lake side, off the road.
    for (let i = 0, n = 0; i < 900 && n < 22; i++) {
        const u = -42 + rng() * 26, v = -19 + rng() * 8.5, { x, z } = toWorld(u, v), h = heightAt(x, z);
        if (h < WATER + 0.55 || h > 6 || roadDist(x, z) < 3 || farmDist(x, z) < 2 || valeReserved(x, z) || Math.hypot(x, z) > 94) continue;
        const r = rng(), kind = r < 0.45 ? 'oak' : r < 0.8 ? 'birch' : 'pine', ts = 0.9 + rng() * 0.55;
        if (!roomFor(x, z, kind, ts)) continue;
        plant({ x, z, h, kind, s: ts, rot: rng() * 6.28, tint: rng() }); n++;
    }
    plant({ x: ISLET.x + 0.6, z: ISLET.z - 0.4, h: heightAt(ISLET.x + 0.6, ISLET.z - 0.4), kind: 'birch', s: 1.55, rot: 1, tint: 0.4 });   /* the islet's */
    const offWay = (list, r) => { for (let i = list.length - 1; i >= 0; i--) if (wayDist(list[i].x, list[i].z) < r(list[i])) list.splice(i, 1); };   /* (taken out once drawn: every other tree, bush and stone stays where it was) */
    offWay(trees, () => 1.5);
    const groups = {
        pine: { trunkH: 2.0, lift: 1.3, trunk: G.pineTrunk, crown: G.pine, trunkColor: 0x5a3d26, r: 0.3, list: [] },
        broad: { trunkH: 2.8, lift: 1.1, trunk: G.broadTrunk, crown: G.broad, trunkColor: 0x5e4630, r: 0.38, list: [] },
        birch: { trunkH: 4.4, lift: 0.6, trunk: G.birchTrunk, crown: G.birch, trunkColor: 0xe8e4da, r: 0.2, list: [] },
    };
    for (const t of trees) groups[t.kind === 'pine' ? 'pine' : t.kind === 'birch' ? 'birch' : 'broad'].list.push(t);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const Y = new THREE.Vector3(0, 1, 0);
    const lowTrees = (quality.treeDetail ?? 2) === 0 ? treeLods() : null;   /* (low: as many trees, low-poly — docs/3d/PERF_BUDGET.md) */
    const shapes = gladeTreeShapes(Object.fromEntries(Object.keys(groups).map(k => [k, { trunk: lowTrees?.LO_TRUNK[k] ?? groups[k].trunk, crown: lowTrees?.MID[k] ?? groups[k].crown, far: treeLods().FAR[k] }])));
    for (const gname of Object.keys(groups)) {
        const g = groups[gname];
        const trunks = new THREE.InstancedMesh(shapes[gname].trunk[0], seeThrough(flat(g.trunkColor, { vertexColors: true, flatShading: gname !== 'birch' })), g.list.length);
        const crowns = new THREE.InstancedMesh(shapes[gname].crown[0], seeThrough(windy(flat(0xffffff, { vertexColors: true, flatShading: false }), 1.6, 5.2, gname === 'birch' ? 0.34 : gname === 'pine' ? 0.16 : 0.24)), g.list.length);
        g.list.forEach((t, i) => {
            q.setFromAxisAngle(Y, t.rot);
            // Taller trunks, crowns lifted (2026-11-28, the user: the hero should stand clear under them): the trunk
            // stretched by the lift, the crown raised by it.
            const f = treeForm(t.x, t.z, gname), sx = t.s * f.w, sy = t.s * f.h;
            m4.compose(v.set(t.x, t.h - 0.1, t.z), q, sc.set(sx, sy * (g.trunkH + g.lift) / g.trunkH, sx));
            trunks.setMatrixAt(i, m4);
            m4.compose(v.set(t.x, t.h - 0.1 + g.lift * sy, t.z), q, sc.set(sx, sy, sx));
            crowns.setMatrixAt(i, m4);
            if (t.kind === 'pine') col.setHSL(0.33 + t.tint * 0.04, 0.45, 0.2 + t.tint * 0.08);
            else if (t.kind === 'oak') col.setHSL(0.24 + t.tint * 0.07, 0.55, 0.3 + t.tint * 0.1);
            else if (t.kind === 'birch') col.setHSL(0.24 + t.tint * 0.03, 0.5, 0.38 + t.tint * 0.06);
            else col.setHSL(0.29 + t.tint * 0.04, 0.5, 0.27 + t.tint * 0.07);   // maple, in its summer green (2026-12-10, the user: no orange trees in a green forest — one season, each land its own)
            crowns.setColorAt(i, col);
            addCollider({ x: t.x, z: t.z, r: g.r * sx, kind: 'wall' }, (5.5 + g.lift) * sy);
        });
        trunks.userData.shape = shapes[gname].trunk; crowns.userData.shape = shapes[gname].crown;   /* (kept when batch.js cuts them in blocks) */
        { trunks.userData.lod = { k: gname, trunk: true }; crowns.userData.lod = { k: gname, far: shapes[gname].far }; }   /* (stream.js: its far twin) */
        for (const im of [trunks, crowns]) { im.castShadow = im.receiveShadow = true; scene.add(im); }
    }
    // Look › Trees and Props: plain or finer, the same meshes with another geometry — found from the top of whatever scene holds them now
    let fineTrees = false, fineProps = false;
    const dressTrees = from => {
        const want = look.on('trees'), wantP = look.on('props'); if (want === fineTrees && wantP === fineProps) return; fineTrees = want; fineProps = wantP;
        let top = from; while (top.parent) top = top.parent;
        top.traverse(o => { if (o.isInstancedMesh && o.userData.shape) o.geometry = o.userData.shape[+want]; else if (o.userData.propShape) o.geometry = o.userData.propShape[+wantP]; });
    };

    // ---------- bushes & flowers ----------
    const bushList = [], flowerList = [], LOWPOLY = (quality.treeDetail ?? 2) === 0;
    for (let i = 0; i < 3000; i++) {
        const x = (rng() - 0.5) * 170, z = (rng() - 0.5) * 170;
        const h = heightAt(x, z);
        if (h < WATER + 0.4 || h > 6 || reserved(x, z)) continue;
        if (bushList.length < 220 * quality.foliage && fbm(x * 0.035 + 7, z * 0.035 - 3, 3) > 0.47 && rng() < 0.3) bushList.push({ x, z, h, s: 0.5 + rng() * 0.6 });
        else if (!NO_DECOR && flowerList.length < 300 * DECOR && Math.hypot(x, z) < 66 && fbm(x * 0.075 + 3, z * 0.075 + 8, 2) > 0.53) flowerList.push({ x, z, h });   /* (in drifts, not sprinkled) */
    }
    for (let i = 0, n = 0; i < 1500 && n < 120 * quality.foliage; i++) {   // the undergrowth round the tower: down its knoll and along the river (2026-12-27)
        const u = -22 + rng() * 44, v = -32 + rng() * 38, { x, z } = toWorld(u, v), h = heightAt(x, z), sd = streamDist(x, z);
        if (h < WATER + 0.3 || h > 9 || terraceDist(x, z) < 0.8 || valePathDist(x, z) < 1 || roadDist(x, z) < 2.1 || sd < 2.3 || farmDist(x, z) < 1 || near(x, z, WELL, 2.6) || valeReserved(x, z, -1.6)) continue;
        if (sd > 5 && terraceDist(x, z) > 5 && rng() < 0.55) continue;
        if (Math.hypot(heightAt(x + 0.6, z) - heightAt(x - 0.6, z), heightAt(x, z + 0.6) - heightAt(x, z - 0.6)) > 1.1) continue;   /* (not on a steep bank: they stood on each other) */
        bushList.push({ x, z, h, s: 0.4 + rng() * 0.75 }); n++;
    }
    offWay(bushList, b => 0.7 * b.s); offWay(flowerList, () => 0.1);
    const bushShape = bushShapes(mergeGeometries([new THREE.IcosahedronGeometry(0.7, LOWPOLY ? 0 : 1).translate(0, 0.45, 0), new THREE.IcosahedronGeometry(0.5, LOWPOLY ? 0 : 1).translate(0.5, 0.35, 0.2)]), true);   /* (low graphics: fewer faces, as many bushes) */
    const bushes = new THREE.InstancedMesh(bushShape[0], windy(flat(0xffffff, { vertexColors: true, flatShading: false }), 0.1, 1.1, 0.12), bushList.length);
    bushes.userData.shape = bushShape; bushes.userData.lod = { k: 'broad', trunk: true };   /* (not drawn from beyond the glade: stream.js treeLod) */
    bushList.forEach((b, i) => {
        q.setFromAxisAngle(Y, rng() * 6);
        m4.compose(v.set(b.x, b.h, b.z), q, sc.setScalar(b.s));
        bushes.setMatrixAt(i, m4);
        bushes.setColorAt(i, col.setHSL(0.26 + rng() * 0.06, 0.5, 0.25 + rng() * 0.1));
    });
    bushes.castShadow = bushes.receiveShadow = true;
    scene.add(bushes);
    // (2026-12-02, the user: "the little prisms floating everywhere — make them flowers, and fewer") a thin stem with two leaves
    // and five petals round its heart, on the ground
    const stemGeo = mergeGeometries([new THREE.CylinderGeometry(0.006, 0.008, 0.22, 3).translate(0, 0.11, 0), new THREE.BoxGeometry(0.06, 0.004, 0.02).translate(0.03, 0.07, 0).rotateZ(-0.4), new THREE.BoxGeometry(0.05, 0.004, 0.018).translate(-0.025, 0.1, 0).rotateZ(0.4)]);
    const bloomGeo = LOWPOLY ? mergeGeometries([new THREE.CircleGeometry(0.05, 5).rotateX(-Math.PI / 2).translate(0, 0.225, 0), new THREE.CircleGeometry(0.05, 5).rotateX(Math.PI / 2).translate(0, 0.224, 0)].map(c => { c.deleteAttribute('uv'); return c; })) : mergeGeometries([...Array.from({ length: 5 }, (_, k) => new THREE.SphereGeometry(0.022, 5, 3).scale(1, 0.35, 0.6).translate(0.026, 0.225, 0).rotateY(k * Math.PI * 0.4)), new THREE.SphereGeometry(0.014, 5, 3).translate(0, 0.23, 0)]);
    const flowers = new THREE.InstancedMesh(stemGeo, windy(flat(0xffffff), 0, 0.24, 0.1), flowerList.length), petals = new THREE.InstancedMesh(bloomGeo, windy(flat(0xffffff), 0, 0.24, 0.1), flowerList.length);
    flowers.userData.small = petals.userData.small = true;   /* (drawn only near: stream.js) */
    const petal = [0xf4e27a, 0xffffff, 0xb58ee0, 0xe86a6a, 0x8fc4f0];
    flowerList.forEach((f, i) => {
        m4.compose(v.set(f.x, f.h - 0.01, f.z), q.setFromAxisAngle(Y, rng() * 6.28), sc.setScalar(0.8 + rng() * 0.7));
        flowers.setMatrixAt(i, m4); petals.setMatrixAt(i, m4);
        flowers.setColorAt(i, col.setHSL(0.27 + rng() * 0.06, 0.45, 0.3 + rng() * 0.08));
        petals.setColorAt(i, col.set(petal[Math.floor(fbm(f.x * 0.05 + 60, f.z * 0.05, 2) * 9 + rng() * 0.9) % petal.length]));   /* (a drift is of one kind, or two) */
    });
    scene.add(flowers, petals);

    // ---------- rocks (small ones are hoppable) ----------
    const rockList = [];
    for (let i = 0; i < 800 && rockList.length < 110; i++) {
        const x = (rng() - 0.5) * 190, z = (rng() - 0.5) * 190;
        const h = heightAt(x, z);
        if (Math.hypot(x, z) > 92 || reserved(x, z) || farmDist(x, z) < 9 || h < WATER - 0.3) continue;   // (no boulders on the way into the homestead)
        const s = rng() < 0.6 ? 0.25 + rng() * 0.3 : 0.7 + rng() * 1.0;
        rockList.push({ x, z, h, s });
    }
    const rockRng = mulberry32(8123), stones = [];   /* (their shapes: rockShapes.js, on random numbers of their own) */
    offWay(rockList, r => r.s + 0.3);
    rockList.forEach(r => {
        rng(); rng(); rng();   /* (the old shapes' turn: the draws stay, or everything after would move) */
        placeRock(stones, rockRng, heightAt, r.x, r.z, r.s, { tone: col.setHSL(0.08, 0.05, 0.3 + rng() * 0.12).getStyle(), moss: r.h > 6 ? 0.1 : 0.5 }, (c, main) => addCollider({ ...c, rock: true, kind: main && r.s >= 0.6 ? 'wall' : 'hop' }));
    });
    const rocks = new THREE.Mesh(mergeRocks(stones), flat(0xffffff, { vertexColors: true }));
    rocks.castShadow = rocks.receiveShadow = true;
    scene.add(rocks);

    // ---------- grass tufts ----------
    const tufts = [];
    for (let i = 0; i < (NO_DECOR ? 0 : 9000) && tufts.length < 5000 * DECOR; i++) {   // (the presets' decor density: fewer on low)
        const x = (rng() - 0.5) * 150, z = (rng() - 0.5) * 150;
        const h = heightAt(x, z);
        if (h < WATER + 0.4 || h > 6 || valeReserved(x, z, -1)) continue;
        tufts.push({ x, z, h });
    }
    offWay(tufts, () => 0.1);
    const tuftMat = bladeMaterial(), grass = new THREE.InstancedMesh(
        bladeTuft(0.12, 0.34, 5), tuftMat, tufts.length);
    tufts.forEach((g, i) => {
        q.setFromEuler(new THREE.Euler((rng() - 0.5) * 0.5, rng() * 6, (rng() - 0.5) * 0.5));
        m4.compose(v.set(g.x, g.h, g.z), q, sc.setScalar(0.7 + rng() * 0.9));
        grass.setMatrixAt(i, m4);
        grass.setColorAt(i, col.setHSL(0.24 + rng() * 0.07, 0.5, 0.3 + rng() * 0.15));
    });
    grass.receiveShadow = true;
    scene.add(grass);

    const props = [], soft = (mesh, round) => { props.push([mesh, round]); return mesh; };   // (a plain prop and its round shape: gladeProps.js)
    // ---------- the standing stones ----------
    const stoneMat = flat(0x6f6c68);
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const x = STONES.x + Math.cos(a) * STONES.r, z = STONES.z + Math.sin(a) * STONES.r;
        const hgt = 2.4 + rng() * 1.3;
        const st = new THREE.Mesh(new THREE.BoxGeometry(1.0, hgt, 0.55, 1, 2, 1), stoneMat);
        st.position.set(x, heightAt(x, z) + hgt / 2 - 0.25, z);
        st.rotation.set((rng() - 0.5) * 0.15, -a + Math.PI / 2, (rng() - 0.5) * 0.15);
        st.castShadow = st.receiveShadow = true;
        scene.add(soft(st, block(1.0, hgt, 0.55, 0.17, 0x6f6c68, { worn: 0.16, taper: 0.2, ny: 6, moss: 0.5 })));
        { const c = Math.cos(st.rotation.y) * 0.2, s = -Math.sin(st.rotation.y) * 0.2; addCollider({ ax: x - c, az: z - s, bx: x + c, bz: z + s, r: 0.3, kind: 'wall' }, hgt); }   /* (as flat as the stone) */
    }
    const altarY = heightAt(STONES.x, STONES.z);
    const altar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.6, 7), stoneMat);
    altar.position.set(STONES.x, altarY + 0.3, STONES.z);
    altar.castShadow = altar.receiveShadow = true;
    scene.add(soft(altar, wood({ r0: 1.1, r1: 0.95, len: 0.6, sides: 16, rings: 2, bev: 0.06, wob: 0.05, bark: 0x6f6c68 })));
    addCollider({ x: STONES.x, z: STONES.z, r: 1.05, kind: 'wall' }, 0.8);
    const shard = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45),
        new THREE.MeshStandardMaterial({ color: 0x9ff7ee, emissive: 0x2fd6c8, emissiveIntensity: 2.5, flatShading: true }),
    );
    shard.scale.y = 1.7;
    scene.add(shard);
    const glow = new THREE.PointLight(0x48f0e0, 25, 16, 1.6);
    glow.position.set(STONES.x, altarY + 2.2, STONES.z);
    scene.add(glow);
    animated.push(t => {
        shard.position.set(STONES.x, altarY + 1.9 + Math.sin(t * 1.3) * 0.15, STONES.z);
        shard.rotation.y = t * 0.7;
        glow.intensity = 22 + Math.sin(t * 2.3) * 5;
    });
    const MOTES = 160;
    const moteSeed = Array.from({ length: MOTES }, () => [rng() * 6.28, Math.sqrt(rng()) * (STONES.r - 0.5), rng() * 3, rng()]);
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3));
    scene.add(new THREE.Points(moteGeo, new THREE.PointsMaterial({
        color: 0x8ffff2, size: 0.12, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false,
    })));
    animated.push(t => {
        const p = moteGeo.attributes.position.array;
        moteSeed.forEach(([a, r, y0, sp], i) => {
            const ang = a + t * (0.1 + sp * 0.2);
            p[i * 3] = STONES.x + Math.cos(ang) * r;
            p[i * 3 + 1] = altarY + 0.3 + ((y0 + t * (0.2 + sp * 0.3)) % 3.5);
            p[i * 3 + 2] = STONES.z + Math.sin(ang) * r;
        });
        moteGeo.attributes.position.needsUpdate = true;
    });

    // ---------- Eldrin's Tower and its vale ----------
    const eldrin = buildEldrin({ quality, scene, heightAt, addCollider, rng, bed, lakeY: WATER, keepClear: (x, z) => farmDist(x, z) < 9 || near(x, z, WELL, 2.6) || near(x, z, CHOP, 2.4) || near(x, z, DOCK0, 4) || roadDist(x, z) < 2.9 });   // (2026-12-02: a vale boulder sat in the well)

    // ---------- the resting place: two logs to sit on by the fire, an old one lying in the wood ----------
    const woodMat = flat(0x7a5634);
    for (const [x, z, a, len] of [[FIRE.x + 0.3, FIRE.z - 2.3, 0.12, 2.8], [FIRE.x + 2.4, FIRE.z + 0.5, 1.75, 2.4], [-27, 9, 0.5, 4.2]]) {
        const y = heightAt(x, z);
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.33, len, 8), woodMat);
        log.position.set(x, y + 0.25, z);
        log.rotation.set(0, a, Math.PI / 2);
        log.castShadow = log.receiveShadow = true;
        scene.add(soft(log, fallenLog(len)));
        const dx = Math.cos(a), dz = -Math.sin(a);
        for (let s = -len / 2; s <= len / 2; s += 0.5) addCollider({ x: x + dx * s, z: z + dz * s, r: 0.35, kind: 'hop' }, 0.6);
    }

    // ---------- deer ----------
    const map = {
        name: 'Thaloria Glade', scene, heightAt, terrain: true, colliders,
        camera: { maxDist: 22, pitch: 0.38, dist: 8 },
        deckAt: (x, z) => bridgeDeck(x, z, heightAt) ?? dockDeck(x, z),   // (the open world stands you on it: engine/stream.js groundAt)
        groundAt(x, z) {
            const g = heightAt(x, z), deck = bridgeDeck(x, z, heightAt) ?? dockDeck(x, z);
            return deck !== null && deck > g ? deck : g;
        },
        waterLevel: WATER,   // (its lake and pool sit above the world's sea: the open world asks it — engine/stream.js placeWater)
        wading: (x, z) => heightAt(x, z) < WATER - 0.05 || inStream(x, z),
        blockedAt(x, z, r, y = heightAt(x, z)) {
            const c = colliderAt(collNear(x, z, r), x, z, r, y);
            if (c) return c.kind;
            if ((heightAt(x, z) < WATER - 0.7 && dockDeck(x, z) === null) || Math.hypot(x, z) > WORLD_R) return 'wall';
            return null;
        },
        resolve: (pos, r) => pushOut([...collNear(pos.x, pos.z, r + 1)], pos, r),
        passable: (x, z) => (heightAt(x, z) >= WATER - 0.7 || dockDeck(x, z) !== null) && Math.hypot(x, z) <= WORLD_R,
        projectileHit(p) {
            if (p.y < heightAt(p.x, p.z) + 0.05) return 'ground';
            const c = colliderAt(colliders, p.x, p.z, 0.15, p.y);
            return c && p.y >= c.y0 + 0.5 ? 'object' : null;
        },
        groundNormal(x, z) {
            const e = 0.3;
            return new THREE.Vector3(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
        },
        triggers: [{ x: eldrin.doorOut.x, z: eldrin.doorOut.z, r: 1.0, label: "Eldrin's Tower", to: 'tower', spawn: 'door' }],
        spawns: {
            start: { x: 0, z: 0, facing: Math.atan2(ELDRIN.T.x, ELDRIN.T.z) },   // looking across the lake at the tower
            door: { x: eldrin.spawnOut.x, z: eldrin.spawnOut.z, facing: eldrin.facingOut },
        },
        hittables: [],
        update(t, dt, ctx) {
            for (const fn of animated) fn(t);
            dressTrees(shard);
            tuftMat.visible = !blades.update(ctx.player.pos);   /* (the blades in place of the old tufts, while they are on) */
            for (const d of map.hittables) d.update(dt, ctx);
            // The vale has its own mood: dimmer sun, closer greener mist, shafts of light, fireflies.
            const mk = eldrin.mood(ctx.player.pos.x, ctx.player.pos.z);
            moodK += (mk - moodK) * Math.min(1, dt * 1.5);
            // Time of day and weather (amo gameClock + weatherAt, passed in ctx), then the vale's mood on top.
            const S = skyState(ctx.hour ?? 9, ctx.weather ?? 'clear');
            const flash = weatherFx.update(dt, S, ctx.weather ?? 'clear', ctx.camera);
            sun.color.copy(S.sun);
            sun.intensity = S.sunI * (1 - 0.46 * moodK);
            hemi.intensity = S.hemiI * (1 - 0.4 * moodK) + flash;
            fogTmp.copy(valeFog).multiplyScalar(0.25 + 0.75 * S.day);   // the vale's green mist dims at night
            scene.fog.color.copy(S.bottom).lerp(fogTmp, moodK * 0.8);
            scene.background.copy(scene.fog.color);
            scene.fog.near = (55 - 37 * moodK) * S.fogMul;
            scene.fog.far = (230 - 105 * moodK) * quality.fogFar * S.fogMul;
            sky.material.uniforms.top.value.copy(S.top);
            sky.material.uniforms.bottom.value.copy(scene.fog.color);
            eldrin.update(t, dt, moodK);
            map.campfire?.update(t, S.day);
            for (const { g, m } of monoliths) m.update(t, (ctx.attunedGates ?? []).includes(g.id));
            // Follow the player, snapped to whole shadow-map texels so edges don't shimmer while walking.
            const texel = (2 * SR) / quality.shadowMap;
            const fx = Math.round(ctx.player.pos.x / texel) * texel, fz = Math.round(ctx.player.pos.z / texel) * texel;
            sun.target.position.set(fx, ctx.player.pos.y, fz);
            sun.position.copy(sun.target.position).addScaledVector(S.dir.normalize(), 140);
            sky.position.copy(ctx.camera.position);
        },
    };

    // The nearest free spot to a point chosen by hand
    const spotNear = (x, z, r = 1.2) => { for (let i = 0; i < 160; i++) { const a = i * 2.4, d = Math.sqrt(i) * 0.9, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (!map.blockedAt(px, pz, r) && !reserved(px, pz) && heightAt(px, pz) > WATER + 0.4) return { x: px, z: pz }; } return { x, z }; };
    // The deer graze the meadow across the lake, by the wood's edge: in sight from the fire (2026-12-27: no home by chance any more)
    const homes = [spotNear(22, -57), spotNear(31, -54), spotNear(14, -61)];
    homes.forEach((home, i) => {
        const deer = createDeer({ home, stag: i === 0, rng, map });
        scene.add(deer.root);
        map.hittables.push(deer);
    });

    // (no shadow soldiers here since 2026-11-28 — the user: they belong elsewhere)

    // ---------- a wolf den in the forest (amo's ENEMY_TYPES.wolf) ----------
    const den = spotNear(DEN.x, DEN.z, 1.5);
    if (den) {
        const wolves = createWolves({ scene, map, rng, den });
        map.hittables.push(...wolves);
        map.den = den;
    }

    // ---------- gathering spots (amo gathering.js node types) ----------
    // Each type where it belongs: mushrooms under trees, reeds and mussels at the lake edge, ore on rocky slopes.
    const spots = [];
    const free = (x, z, r = 1.2) => !map.blockedAt(x, z, r) && !reserved(x, z) && !spots.some(s => Math.hypot(s.x - x, s.z - z) < 4);
    // [kind, x, z, reach, how many]: each kind in its own places, two to four together, so that you learn where it grows
    const GROWS = [['herb', 12, 20, 9, 4], ['herb', -40, 2, 8, 3], ['herb', 36, -50, 8, 3], ['mushroom', -46, 24, 9, 3], ['mushroom', -30, 12, 8, 3], ['berry', -26, 42, 9, 3], ['berry', 24, 40, 9, 3],
        ['wood', -34, 18, 9, 3], ['wood', 8, 44, 9, 2], ['mineral', 62, -50, 13, 2], ['mineral', -66, 24, 13, 2], ['reeds', 46, 30, 16, 4], ['shallows', 58, 26, 16, 3]];
    for (const [type, gx, gz, reach, n] of GROWS) for (let i = 0, got = 0; i < 1500 && got < n; i++) {
        const a2 = rng() * 6.283, d = Math.sqrt(rng()) * reach * (1 + i / 900), x = gx + Math.cos(a2) * d, z = gz + Math.sin(a2) * d, h = heightAt(x, z);
        if (type === 'reeds' ? Math.abs(h - WATER) > 0.25 : type === 'shallows' ? h < WATER - 0.55 || h > WATER - 0.15 : h < WATER + 0.5 || h > (type === 'mineral' ? 11 : 7)) continue;
        if (!free(x, z, type === 'reeds' || type === 'shallows' ? 0.5 : 1.2)) continue;
        if ((type === 'mushroom' || type === 'wood') && !trees.some(t => Math.hypot(t.x - x, t.z - z) < 4)) continue;
        if (type === 'mineral' && h < 2) continue;
        spots.push({ type, x, z }); got++;
    }
    // ---------- Eldrin's homestead: the well over the bridge, the chopping block behind the pavilion ----------
    // (2026-11-28, docs/3d/HOMESTEAD_PLAN.md — he lives off his own land most of the time)
    {
        const w = buildProp('well'); w.position.set(WELL.x, heightAt(WELL.x, WELL.z) - 0.05, WELL.z); w.rotation.y = Math.atan2(ELDRIN.T.x - WELL.x, ELDRIN.T.z - WELL.z);
        scene.add(w); addCollider({ x: WELL.x, z: WELL.z, r: 1.0, kind: 'wall' }, 2.2);
        const cy = heightAt(CHOP.x, CHOP.z), chop = new THREE.Group(), bark = flat(0x5e4630), cut = flat(0xc8a676), iron = flat(0x8a8e94, { metalness: 0.5 });
        const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.45, 0.55, 9), [bark, cut, bark]); stump.position.y = 0.27; chop.add(soft(stump, roundStump()));
        const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.85, 6), flat(0x8a6a44)); haft.position.set(0.12, 0.85, 0); haft.rotation.z = -0.55; chop.add(haft);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.24), iron); head.position.set(-0.08, 0.56, 0); head.rotation.z = -0.55; chop.add(head);
        for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.4, 3, 1, false, 0, Math.PI), [bark, cut, cut]); sp.position.set(0.7 + i * 0.15, 0.2, -0.4 + i * 0.35); sp.rotation.set(0, i * 1.3, 0); chop.add(soft(sp, split(0.2, 0.4))); }
        // the woodpile: split logs stacked against two posts
        for (let r = 0; r < 4; r++) for (let k = 0; k < 6 - r % 2; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.9, 6), [bark, cut, cut]); l.rotation.x = Math.PI / 2; l.position.set(-1.6 + k * 0.23 + (r % 2) * 0.11, 0.12 + r * 0.2, -0.9); chop.add(soft(l, billet(0.115, 0.9))); }
        for (const sx of [-1.75, -0.35]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.0, 0.09), bark); post.position.set(sx, 0.5, -0.9); chop.add(soft(post, roundPost(0.09, 1.0, 0x5e4630))); }
        chop.position.set(CHOP.x, cy - 0.02, CHOP.z); chop.rotation.y = Math.atan2(ELDRIN.T.x, ELDRIN.T.z) + Math.PI / 2;   /* (the woodpile to the field's edge, the block to the yard) */
        chop.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
        scene.add(chop); addCollider({ x: CHOP.x, z: CHOP.z, r: 0.45, kind: 'hop' }, 0.6);
        spots.push({ type: 'well', x: WELL.x, z: WELL.z }, { type: 'chopping', x: CHOP.x, z: CHOP.z });
    }
    // ---------- the homestead field: the horse's paddock, the garden, the henhouse with its hens and the cow ----------
    const FW = new THREE.Vector2(ELDRIN.T.x, ELDRIN.T.z).normalize(), ANG = Math.atan2(FW.x, FW.y);   // a group turned by ANG: local +z = v, local +x = −u
    const at = (u, v) => toWorld(u, v), farmMat = { wood: flat(0x7a5634), dark: flat(0x4a3220), roof: flat(0x7a4a2a), soil: flat(0x5a4028), straw: flat(0xd8c070) };
    const placeLocal = (o, u, v, ry = 0) => { const p = at(u, v); o.position.set(p.x, heightAt(p.x, p.z), p.z); o.rotation.y = ANG + ry; o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(o); return o; };
    // a fence round a local rectangle, with a gap (the gate) in the middle of one side: 0 = v0 side, 1 = u1, 2 = v1, 3 = u0
    // (2026-12-02, the user: "I can't get my horse in its pen") the gate is a real opening — a gap with a post either side and
    // nothing in it (a post used to stand in the gateway)
    const fence = (u0, u1, v0, v1, gateSide, gateW = 1.6) => {
        const C = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
        const post = (u, v) => { const P = at(u, v), py = heightAt(P.x, P.z), m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), farmMat.dark); m.position.set(P.x, py + 0.5, P.z); m.castShadow = true; scene.add(soft(m, roundPost(0.14, 1.15, 0x4a3220))); addCollider({ x: P.x, z: P.z, r: 0.2, kind: 'hop' }, 1.1); };
        for (let k = 0; k < 4; k++) {
            const [a0, b0] = C[k], [a1, b1] = C[(k + 1) % 4], len = Math.hypot(a1 - a0, b1 - b0), L = t => [a0 + (a1 - a0) * t, b0 + (b1 - b0) * t];
            const runs = k === gateSide ? [[0, 0.5 - gateW / 2 / len], [0.5 + gateW / 2 / len, 1]] : [[0, 1]];
            for (const [r0, r1] of runs) {
                const n = Math.max(1, Math.round((r1 - r0) * len / 1.6));
                for (let j = 0; j < n; j++) {
                    const t0 = r0 + (r1 - r0) * j / n, t1 = r0 + (r1 - r0) * (j + 1) / n, [pu, pv] = L(t0), [qu, qv] = L(t1);
                    post(pu, pv); if (j === n - 1 && r1 < 1) post(qu, qv);   // (the gatepost on the far side of the run)
                    const P = at(pu, pv), Q = at(qu, qv), py = heightAt(P.x, P.z), qy = heightAt(Q.x, Q.z), l = Math.hypot(Q.x - P.x, Q.z - P.z);
                    for (const hr of [0.45, 0.85]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, l), farmMat.wood); rail.position.set((P.x + Q.x) / 2, (py + qy) / 2 + hr, (P.z + Q.z) / 2); rail.rotation.y = Math.atan2(Q.x - P.x, Q.z - P.z); rail.castShadow = true; scene.add(soft(rail, roundRail(l, 0x7a5634))); }
                    for (let q2 = 0.25; q2 < 1; q2 += 0.25) { const M2 = at(...L(t0 + (t1 - t0) * q2)); addCollider({ x: M2.x, z: M2.z, r: 0.25, kind: 'hop' }, 1.1); }
                }
            }
        }
    };
    // the paddock (the horse waits here at first), its water trough and a hay rack
    const PAD = { u0: -34.5, u1: -26.5, v0: -1.5, v1: 7.5 };   // (its gate south, onto a 4.5 m lane that runs out east to the road)
    fence(PAD.u0, PAD.u1, PAD.v0, PAD.v1, 0, 3.2);
    { const g = new THREE.Group(); 
      /* (2026-12-26, the user: "the water in the horse bucket is weird" — a full block with the water's top level with its own, the two flickering through each other) hollow: a floor, four sides, the water standing below their rim */
      for (const [w, h, dd, x, y, z] of [[1.5, 0.14, 0.5, 0, 0.1, 0], [1.6, 0.46, 0.09, 0, 0.23, 0.265], [1.6, 0.46, 0.09, 0, 0.23, -0.265], [0.09, 0.45, 0.46, 0.75, 0.225, 0], [0.09, 0.45, 0.46, -0.75, 0.225, 0]]) { const tr = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), farmMat.dark); tr.position.set(x, y, z); g.add(soft(tr, block(w, h, dd, 0.025, 0x4a3220))); }
      const wt = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.04, 0.46), flat(0x4a86a0, { roughness: 0.2 })); wt.position.y = 0.35; g.add(wt); placeLocal(g, -33.4, 1.5, Math.PI / 2);
      const p = at(-33.4, 1.5); addCollider({ x: p.x, z: p.z, r: 0.5, kind: 'hop' }, 0.5);
      const hay = new THREE.Group(); const bale = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.7), farmMat.straw); bale.position.y = 0.28;
      const b2 = bale.clone(); b2.position.set(0.15, 0.82, 0); b2.rotation.y = 0.3; for (const b of [bale, b2]) hay.add(soft(b, block(1.14, 0.57, 0.74, 0.15, 0xd8c070, { worn: 0.05 }))); placeLocal(hay, -33.65, 5.6, Math.PI / 2);   /* (dry against the stable's side) */
      const h2 = at(-33.65, 5.6); addCollider({ x: h2.x, z: h2.z, r: 0.6, kind: 'hop' }, 1.1); }
    const PADDOCK = at((PAD.u0 + PAD.u1) / 2, (PAD.v0 + PAD.v1) / 2);
    // (2026-12-27, the user: "the horse needs a better place to stay, this won't cover him from rain or during nights") he grazes
    // before his stable (gladeDressing.js) and goes in at dusk and in bad weather (main.js horseHome); the cow and the hens too
    { const g = at(-30.5, 1.1), s = at(-30.5, 5.35), c = at(-22.2, 1.95), h = at(-22.3, 4.0); map.spawns.paddock = { x: g.x, z: g.z, facing: 0 }; map.spawns.stall = { x: s.x, z: s.z, facing: ANG + Math.PI }; map.shelters = { cow: { x: c.x, z: c.z }, chicken: { x: h.x, z: h.z } }; }
    // the garden: four raised beds behind a low fence — carrots, cabbages, potatoes, beans on poles
    const GAR = { u0: -34, u1: -27, v0: -12, v1: -6 };
    fence(GAR.u0, GAR.u1, GAR.v0, GAR.v1, 1, 1.6);
    const leafG = flat(0x4f8a3a), leafL = flat(0x7ab04a), carrotTop = flat(0x5aa03a), cabbage = flat(0x8ab858), bean = flat(0x3f7a30), pole = flat(0x8a6a44);
    for (let b = 0; b < 4; b++) {
        const g = new THREE.Group(), bu = -32.9 + b * 1.6, bv = -9;
        const bed = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 5.2), farmMat.soil); bed.position.y = 0.11; g.add(bed);
        for (const sx of [-1, 1]) { const edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 5.3), farmMat.wood); edge.position.set(sx * 0.57, 0.13, 0); g.add(edge); }
        for (let i = 0; i < 9; i++) for (const sx of [-0.25, 0.25]) {
            const z0 = -2.2 + i * 0.55;
            if (b === 0) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 4), carrotTop); c.position.set(sx, 0.36, z0); g.add(c); }
            else if (b === 1) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), i % 2 ? cabbage : leafL); c.position.set(sx, 0.32, z0); c.scale.y = 0.75; g.add(soft(c, leafBall(0.17, i % 2 ? 0x8ab858 : 0x7ab04a))); }
            else if (b === 2) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 0), leafG); c.position.set(sx, 0.32, z0); c.scale.set(1, 0.6, 1); g.add(soft(c, leafBall(0.15, 0x4f8a3a))); }
            else if (i % 2 === 0) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.4, 4), pole); pl.position.set(sx, 0.9, z0); g.add(pl); const vine = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.0, 5), bean); vine.position.set(sx, 0.75, z0); g.add(vine); }
        }
        placeLocal(g, bu, bv);
        const p0 = at(bu, bv - 1.6), p1 = at(bu, bv + 1.6); spots.push({ type: 'garden', x: (p0.x + p1.x) / 2, z: (p0.z + p1.z) / 2 });
    }
    // the henhouse: a little timber coop on legs with a ramp, nest boxes, and the cow's lean-to beside it, in a fenced yard
    const HEN = { u0: -24.5, u1: -19.5, v0: 0.5, v1: 7.5 };   // (north-east of the lane, its gate onto the open ground)
    fence(HEN.u0, HEN.u1, HEN.v0, HEN.v1, 0, 1.6);
    { const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 1.6), farmMat.wood); body.position.y = 1.15; g.add(soft(body, planked(2.2, 1.3, 1.6, 0x7a5634)));
      for (const [lx, lz] of [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), farmMat.dark); leg.position.set(lx, 0.25, lz); g.add(soft(leg, roundPost(0.13, 0.5, 0x4a3220))); }
      for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 1.15), farmMat.roof); r.position.set(0, 2.02, sx * 0.48); r.rotation.x = sx * 0.55; g.add(soft(r, thatch(2.6, 1.22, 0xa8874a))); }
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 1.2), farmMat.dark); ramp.position.set(0.5, 0.35, -1.25); ramp.rotation.x = -0.45; g.add(soft(ramp, block(0.42, 0.06, 1.2, 0.025, 0x6a4a2e, { worn: 0.04 })));
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.45, 0.04), farmMat.dark); door.position.set(0.5, 0.8, -0.81); g.add(soft(door, block(0.4, 0.46, 0.07, 0.03, 0x3a2618)));
      for (const nx of [-0.9, -0.45]) { const nest = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.4), farmMat.straw); nest.position.set(nx, 0.95, -0.95); g.add(soft(nest, block(0.41, 0.3, 0.41, 0.07, 0xd8c070, { worn: 0.05 })));
          for (let e = 0; e < 2; e++) { const egg = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), flat(0xe8d8b8)); egg.scale.y = 1.3; egg.position.set(nx - 0.08 + e * 0.15, 1.12, -0.95); g.add(egg); } }
      placeLocal(g, -21.8, 5.8, Math.PI);
      const c = at(-21.8, 5.8); addCollider({ x: c.x, z: c.z, r: 1.25, kind: 'wall' }, 2.2);
      const nestAt = at(-21.8, 4.6); spots.push({ type: 'nest', x: nestAt.x, z: nestAt.z });
      // the cow's lean-to: a roof on posts over a hay manger, a stool and a pail
      const lean = new THREE.Group();
      for (const [px, pz, ph] of [[-1.3, -0.9, 2.0], [1.3, -0.9, 2.0], [-1.3, 0.9, 1.6], [1.3, 0.9, 1.6]]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, ph, 0.14), farmMat.dark); post.position.set(px, ph / 2, pz); lean.add(soft(post, roundPost(0.14, ph, 0x4a3220))); }
      const lr = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 2.3), farmMat.roof); lr.position.set(0, 1.85, 0); lr.rotation.x = 0.2; lean.add(soft(lr, thatch(3.1, 2.4, 0xa8874a)));
      const manger = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.5), farmMat.dark); manger.position.set(0, 0.4, 0.75); lean.add(soft(manger, block(2.2, 0.5, 0.5, 0.06, 0x5a3e28)));
      const hay = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 0.4), farmMat.straw); hay.position.set(0, 0.68, 0.75); lean.add(soft(hay, block(2.0, 0.16, 0.42, 0.075, 0xd8c070, { worn: 0.06 })));
      const pail = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 8), farmMat.wood); pail.position.set(0.9, 0.15, -0.3); lean.add(soft(pail, wood({ r0: 0.13, r1: 0.17, len: 0.3, sides: 14, bev: 0.05, wob: 0, bark: 0x7a5634 })));
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 8), farmMat.wood); stool.position.set(0.4, 0.3, -0.3); lean.add(soft(stool, wood({ r0: 0.17, r1: 0.17, len: 0.06, sides: 14, bev: 0.05, wob: 0.02, bark: 0x7a5634 })));
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 4), farmMat.dark); sl.position.set(0.4, 0.15, -0.3); lean.add(sl);
      placeLocal(lean, -22.2, 2.3, 0);
      const mg = at(-22.2, 3.05); addCollider({ x: mg.x, z: mg.z, r: 0.45, kind: 'hop' }, 0.8);
      const milk = at(-21.5, 1.6); spots.push({ type: 'milking', x: milk.x, z: milk.z }); }
    const HENHOUSE = at((HEN.u0 + HEN.u1) / 2, (HEN.v0 + HEN.v1) / 2), GARDEN = at((GAR.u0 + GAR.u1) / 2, (GAR.v0 + GAR.v1) / 2);
    map.gatherSpots = spots;

    // ---------- a campfire a few steps from the start ----------
    let fireAt = { ...FIRE };
    for (let i = 0; i < 40 && map.blockedAt(fireAt.x, fireAt.z, 1.2); i++) fireAt = { x: FIRE.x + (rng() - 0.5) * 3, z: FIRE.z + (rng() - 0.5) * 3 };
    map.campfire = buildCampfire(scene, fireAt, heightAt(fireAt.x, fireAt.z));
    // (its stones and logs rounder, in the glade only: buildCampfire is the whole world's; then the same for the arches and the monolith)
    const softIn = (g, f) => { for (const m of g.children.slice()) { const r = m.isMesh && f(m); if (r) soft(m, r); } };
    softIn(scene.children.at(-1), m => m.geometry.type === 'DodecahedronGeometry' ? fireStone(0.17) : m.geometry.type === 'CylinderGeometry' ? wood({ r0: 0.075, r1: 0.06, len: 0.8, sides: 8, wob: 0.1, bark: 0x4a301c, cut: 0x8a6a44 }) : null);
    addCollider({ x: fireAt.x, z: fireAt.z, r: 0.6, kind: 'hop' }, 0.6);
    map.stations = [{ mode: 'campfire', pos: map.campfire.pos }, ...eldrin.stations];

    // ---------- the dock: planks out over the lake from below the stairs, a tackle box, the rowboat tied at its end ----------
    {
        let u0 = -1; while (u0 < 16 && (() => { const p = toWorld(u0, -45); return heightAt(p.x, p.z) > -0.7; })()) u0 += 0.25;   /* (2026-12-27: off the road's side, out over the smaller lake) */
        const A = toWorld(u0 - 1.2, -45), B = toWorld(u0 + 7.5, -45.5);
        Object.assign(DOCK, { ax: A.x, az: A.z, bx: B.x, bz: B.z, on: true });
        const len = Math.hypot(B.x - A.x, B.z - A.z), ry = Math.atan2(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / len, uz = (B.z - A.z) / len;
        const dock = new THREE.Group(), plank = flat(0x8a6a44), plank2 = flat(0x7a5a38), postM = flat(0x4a3220);
        for (let t = 0; t < len; t += 0.32) { const pl = new THREE.Mesh(new THREE.BoxGeometry(DOCK.w * 2, 0.07, 0.29), (Math.round(t / 0.32) % 3) ? plank : plank2); pl.position.set(0, -0.035, t + 0.16); pl.rotation.y = (Math.sin(t * 7) * 0.02); dock.add(pl); }
        for (let t = 0.3; t < len; t += 2.2) for (const sx of [-1, 1]) { const po = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 6), postM); po.position.set(sx * (DOCK.w - 0.05), -1.45, t); dock.add(soft(po, wood({ r0: 0.13, r1: 0.11, len: 3.2, sides: 10, rings: 2, bev: 0.2, bark: 0x4a3220 }))); }
        for (const sx of [-1, 1]) { const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 6), postM); bol.position.set(sx * (DOCK.w - 0.08), 0.22, len - 0.3); dock.add(soft(bol, wood({ r0: 0.11, r1: 0.11, len: 0.5, sides: 10, bev: 0.3, bark: 0x4a3220 }))); }
        const tackle = new THREE.Group(); { const bx = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.45), plank2); bx.position.y = 0.2; tackle.add(bx);
            const lid = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.49), postM); lid.position.y = 0.42; tackle.add(lid);
            const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 2.2, 4), flat(0x6a4a2a)); rod.position.set(0.3, 1.0, 0); rod.rotation.z = -0.25; tackle.add(rod); }
        tackle.position.set(-(DOCK.w - 0.45), 0, 1.6); dock.add(tackle);
        dock.position.set(A.x, DOCK.y, A.z); dock.rotation.y = ry;
        dock.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
        scene.add(dock);
        // (the tackle box sits on the dock's left: right of the walk out is +x local → world −(uz, −ux)… it is simply 1.6 m along, to the side)
        const tb = { x: A.x + ux * 1.6 + uz * (DOCK.w - 0.45), z: A.z + uz * 1.6 - ux * (DOCK.w - 0.45) };
        map.stations.push({ mode: 'chest', key: 'eldrin_dock_tackle', title: 'Tackle Box', pos: new THREE.Vector3(tb.x, DOCK.y, tb.z), seed: ['fishing_rod'], restock: true });
        map.spawns.dock_boat = { x: B.x + ux * 1.4 - uz * 1.6, z: B.z + uz * 1.4 + ux * 1.6, facing: ry };   // the rowboat, tied at the end (main.js glade boat)
        map.dockEnd = { x: B.x, z: B.z };
        // fish rise off the dock's end and out on the deep water
        spots.push({ type: 'fishing', yields: 'lake_fish', x: B.x + ux * 2.2, z: B.z + uz * 2.2 });
        let n = 0; for (let i = 0; i < 400 && n < 4; i++) {
            const a = rng() * 6.28, r = Math.sqrt(rng()) * 52, x = LAKE.x + Math.cos(a) * r, z = LAKE.z + Math.sin(a) * r;
            if (heightAt(x, z) > -3.2 || spots.some(sp => sp.type === 'fishing' && Math.hypot(sp.x - x, sp.z - z) < 12)) continue;
            spots.push({ type: 'fishing', yields: 'lake_fish', x, z }); n++;
        }
    }

    // ---------- rift-gate monoliths (fast travel, amo attunedGates) ----------
    const freeNear = (x, z) => {
        for (let i = 0; i < 60; i++) {
            const a = rng() * 6.28, r = i * 0.25;
            const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
            if (!map.blockedAt(px, pz, 1.6) && heightAt(px, pz) > WATER + 0.3) return { x: px, z: pz };
        }
        return { x, z };
    };
    // One monolith for the whole glade (there were three — one is plenty in a place this size).
    map.gates = [
        { id: 'glade_monolith', label: 'Glade Monolith', ...freeNear(-6.5, 15) },
    ];
    const monoliths = map.gates.map(g => {
        addCollider({ x: g.x, z: g.z, r: 0.55, kind: 'wall' }, 3.2);
        map.stations.push({ mode: 'gate', key: g.id, pos: new THREE.Vector3(g.x, heightAt(g.x, g.z), g.z) });
        map.spawns[`gate:${g.id}`] = gateSpawn(g, undefined, (x, z, r) => !colliderAt(colliders, x, z, r, heightAt(x, z) + 1));   // arrive beside the stone
        const m = buildMonolith(scene, g, heightAt(g.x, g.z)); softIn(scene.children.at(-1), o => o.geometry.type === 'CylinderGeometry' && wood({ r0: 0.5, r1: 0.3, len: 3.2, sides: 9, rings: 4, bev: 0.25, wob: 0.07, bark: 0x4a4654 }));
        return { g, m };
    });
    // The pass to Thaloria: two old gateposts, a lantern on one — Eldrin's land begins here (2026-12-27: the stone arches were the
    // doors between the maps of before the open world; nothing to pass through any more, so no veil, no exit)
    const thRy = Math.atan2(-ARCH_THALORIA.x, -ARCH_THALORIA.z);
    map.spawns.from_thaloria = map.spawns.from_wood = { x: ARCH_THALORIA.x + Math.sin(thRy) * 3.2, z: ARCH_THALORIA.z + Math.cos(thRy) * 3.2, facing: thRy };
    // Grass round the player (Options › Graphics › Look): none in the beds, the henhouse's yard, the fire, big rocks
    const bigStones = rockList.filter(r => r.s > 0.6);
    const inBox = (B, u, v) => u > B.u0 - 0.4 && u < B.u1 + 0.4 && v > B.v0 - 0.4 && v < B.v1 + 0.4;
    const blades = createGladeGrass({ scene, ground: groundGrid, minY: WATER + 0.35, edge: 97, preset: quality.name,
        clear: (x, z) => { if (near(x, z, map.spawns.stall, 2.5) || valeReserved(x, z, -1) || near(x, z, STONES, 1.5) || near(x, z, map.campfire.pos, 1.0) || near(x, z, WELL, 1.3) || near(x, z, CHOP, 1.4) || bigStones.some(r => near(x, z, r, r.s * 0.8))) return true;
            const { u, v } = toLocal(x, z); return inBox(GAR, u, v) || inBox(HEN, u, v); } });
    map.gladeGrass = blades;
    map.tintAt = (x, z, out) => { const n = SEG + 1, at = v => Math.max(0, Math.min(SEG, Math.round((v + SIZE / 2) / SIZE * SEG))), k = (at(z) * n + at(x)) * 3; return out.setRGB(colors[k], colors[k + 1], colors[k + 2]); };   /* (the land round the vale takes its colours up: engine/stream.js) */

    // Batch every static mesh into one draw per material (phones care about draw calls).
    sky.userData.dynamic = true;
    shard.userData.dynamic = true;
    for (const h of map.hittables) if (h.root) h.root.userData.dynamic = true;
    // What the world map draws: trees, and named places.
    map.mapInfo = {
        half: 120, water: WATER,
        trees: trees.map(t => [t.x, t.z, t.kind === 'pine' ? 1 : 0]),
        landmarks: [
            { name: "Eldrin's Tower", x: ELDRIN.T.x, z: ELDRIN.T.z, icon: 'tower' },
            { name: 'Standing Stones', x: STONES.x, z: STONES.z, icon: 'stones' },
            { name: 'The Lake', x: LAKE.x, z: LAKE.z, icon: 'water' },
            { name: 'Well', x: WELL.x, z: WELL.z, icon: 'water' }, { name: 'Dock', x: map.dockEnd.x, z: map.dockEnd.z, icon: 'dot' },
            { name: 'The Farmyard', x: at(-23.4, -5).x, z: at(-23.4, -5).z, icon: 'dot' }, { name: 'Henhouse', x: HENHOUSE.x, z: HENHOUSE.z, icon: 'dot' }, { name: 'Garden', x: GARDEN.x, z: GARDEN.z, icon: 'dot' }, { name: 'Paddock', x: PADDOCK.x, z: PADDOCK.z, icon: 'dot' },
            { name: 'Campfire', x: map.campfire.pos.x, z: map.campfire.pos.z, icon: 'fire' },
            { name: 'The road to Thaloria', x: ARCH_THALORIA.x, z: ARCH_THALORIA.z, icon: 'gate' },
            ...(map.den ? [{ name: 'Wolf Den', x: map.den.x, z: map.den.z, icon: 'den' }] : []),
        ],
    };
    dressGlade({ scene, soft, animated, addCollider, heightAt, toWorld, ang: ANG, rng: mulberry32(5150), WATER, lakeEdge, outlet: OUTLET, den, gate: ARCH_THALORIA, gateRy: thRy, shed: SHED, garden: GAR, dock: DOCK, quality });
    const roundProps = propMeshes(scene, props);
    map.batch = bakeStatic(scene);
    scene.add(...roundProps);
    // A walk grid for actors' pathfinding (amo A* on it — engine/nav.js).
    map.nav = createNav({ colliders, passable: (x, z) => heightAt(x, z) >= WATER - 0.5 && Math.hypot(x, z) <= WORLD_R - 1 });

    return map;
}
