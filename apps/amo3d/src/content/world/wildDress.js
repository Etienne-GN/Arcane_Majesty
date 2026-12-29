// What lies on the open land between the places (2026-12-27, the user: "add vegetation or props that make places look more
// realistic, like rock piles or bunch of trees … the glade feels awesome, but once I get out of it, it suddenly feels
// cheap"). Every thing has its reason (skill game-art-direction): rock breaks through where the ground is steep, logs,
// stumps and ferns lie in the woods, thickets grow along their edges, trees stand in clumps in the open, old field walls
// run in tended country; each land has its own stones and growth. The same things every time a tile is built.
// One mesh a tile (vertex colours); Options › Graphics › Look › Rocks, logs and thickets.
import * as THREE from 'three';
import { mulberry32, fbm, flat, LITE } from '../../engine/lib.js';
import { rockGeometry, fitCollider } from '../rockShapes.js';
import { fallenLog, stump, block, leafBall } from '../gladeProps.js';
import { bushShapes } from '../gladeTrees.js';

// ---------- the lands ----------
// chances for each 10.7 m square: in the open, in a wood, along its edge. copse: a clump of trees in each 64 m of open land.
const FLOWERS = ['#f4eeb8', '#e9b4cb', '#b7a4e2', '#ffffff'];
const GREEN = { moss: 0.55, leaf: '#5d8439', fern: '#4f7a33', flowers: FLOWERS, copse: 0.42,
    open: { outcrop: 0.055, stones: 0.12, thicket: 0.12, flowers: 0.15, ferns: 0.06, log: 0.012 }, wood: { log: 0.07, stump: 0.05, ferns: 0.26, stones: 0.09, outcrop: 0.03, thicket: 0.05 }, edge: { thicket: 0.3, ferns: 0.14, stump: 0.03, stones: 0.05 } };
const DRY = { moss: 0, leaf: '#8a8450', fern: '#a08a52', copse: 0, open: { outcrop: 0.06, stones: 0.13, brush: 0.2, bones: 0.006, log: 0.008 }, wood: null, edge: null };
const of = (base, o) => ({ ...base, ...o });
const LANDS = {
    temperate_meadow: GREEN, lush_vale: GREEN, sylvan_spring: of(GREEN, { copse: 0.3 }),
    emerald_meadow: of(GREEN, { open: { ...GREEN.open, flowers: 0.18, wall: 0.01, outcrop: 0.022 } }),
    tended_country: of(GREEN, { open: { ...GREEN.open, wall: 0.02, outcrop: 0.02, stones: 0.05 } }),
    lakeshore: of(GREEN, { open: { ...GREEN.open, reeds: 0.05 } }),
    marsh: of(GREEN, { moss: 0.8, flowers: ['#d8d8a8'], copse: 0.1, open: { stones: 0.03, reeds: 0.3, stump: 0.05, log: 0.03, thicket: 0.04 } }),
    coastland: of(GREEN, { moss: 0.2, copse: 0.25, open: { ...GREEN.open, stones: 0.1, brush: 0.05 } }),
    deep_forest: of(GREEN, { moss: 0.85, fern: '#41692f', wood: { log: 0.1, stump: 0.06, ferns: 0.3, stones: 0.08, outcrop: 0.03 } }),
    whisper_forest: of(GREEN, { moss: 0.85, leaf: '#4d6b45', fern: '#44653f', flowers: ['#a8b8ff', '#d8c8ff'], wood: { log: 0.09, stump: 0.07, ferns: 0.26, stones: 0.08, outcrop: 0.03 } }),
    east_forest: of(GREEN, { moss: 0.7 }),
    alpine: of(GREEN, { moss: 0.25, copse: 0.12, flowers: ['#e8e4ff', '#f6f0c0'], open: { outcrop: 0.09, stones: 0.16, thicket: 0.03, flowers: 0.05 }, wood: { ...GREEN.wood, stones: 0.14, outcrop: 0.06 } }),
    divide_wilds: of(GREEN, { moss: 0.3, copse: 0.2, open: { outcrop: 0.08, stones: 0.14, thicket: 0.05, brush: 0.04 } }),
    iron_hills: of(GREEN, { moss: 0.2, leaf: '#6c7a42', copse: 0.15, open: { outcrop: 0.09, stones: 0.14, thicket: 0.04, brush: 0.05 } }),
    frost_highlands: { moss: 1.15, mossTone: '#e9eff4', leaf: '#c9d5da', leafDark: true, fern: '#8d9aa0', copse: 0.3, open: { outcrop: 0.09, stones: 0.15, thicket: 0.12, log: 0.016, brush: 0.1 }, wood: { log: 0.07, stump: 0.05, stones: 0.12, outcrop: 0.05, thicket: 0.09 }, edge: { thicket: 0.14, stones: 0.06 } },
    sand_waste: of(DRY, { slab: true }), red_canyons: of(DRY, { slab: true, open: { outcrop: 0.08, stones: 0.13, brush: 0.14, bones: 0.005 } }),
    oasis: of(GREEN, { moss: 0, fern: '#5e8a3c', copse: 0, open: { ferns: 0.2, stones: 0.06, reeds: 0.08 } }),
    sunward_isles: of(GREEN, { moss: 0.25, leaf: '#4f8f45', fern: '#4b9347', flowers: ['#ff8f6a', '#ffd35a', '#ff7fae'], copse: 0.2, open: { ...GREEN.open, ferns: 0.12, log: 0.02 } }),
    scarland_heath: of(DRY, { leaf: '#6b6240', fern: '#7a6440', copse: 0.12, open: { outcrop: 0.075, stones: 0.15, brush: 0.28, thicket: 0.09, shards: 0.014, bones: 0.006, log: 0.012 }, wood: { log: 0.06, stump: 0.07, brush: 0.12, stones: 0.1 }, edge: { brush: 0.2, stump: 0.04 } }),
    ruined_moor: of(DRY, { moss: 0.35, fern: '#6d6a45', copse: 0.1, open: { outcrop: 0.04, stones: 0.1, brush: 0.12, shards: 0.03, wall: 0.012 } }),
    ash_lands: of(DRY, { charred: true, fern: '#3f3833', open: { basalt: 0.05, stones: 0.12, brush: 0.05, stump: 0.03, log: 0.02, bones: 0.005 } }),
    inferno: of(DRY, { charred: true, fern: '#3a302c', open: { basalt: 0.07, stones: 0.14 } }),
    rift_scar: of(DRY, { charred: true, fern: '#4a4046', open: { basalt: 0.05, stones: 0.12, shards: 0.02 } }),
};
// Nythoria (0.71): pale grass, black stone, violet leaves, and fungi that give their own light
const UMBRAL = { moss: 0, charred: true, leaf: '#4c3568', fern: '#6f6a92', flowers: ['#b9a2ff', '#d9d4ff', '#8f7ad8'], copse: 0.32,
    open: { outcrop: 0.05, stones: 0.1, thicket: 0.09, flowers: 0.09, ferns: 0.1, fungi: 0.07, gems: 0.006, shards: 0.008 }, wood: { fungi: 0.2, ferns: 0.2, log: 0.05, stump: 0.05, stones: 0.08, outcrop: 0.03 }, edge: { thicket: 0.2, fungi: 0.14, ferns: 0.12 } };
LANDS.umbral_twin = UMBRAL; LANDS.umbral_vale = of(UMBRAL, { leaf: '#6a4f92', open: { ...UMBRAL.open, flowers: 0.17, outcrop: 0.02 } });
LANDS.umbral_well = of(UMBRAL, { open: { ...UMBRAL.open, fungi: 0.14, flowers: 0.02, reeds: 0.08, gems: 0.002 } });
LANDS.umbral_ash = of(UMBRAL, { copse: 0, fern: '#4a4456', open: { basalt: 0.07, stones: 0.13, shards: 0.03, gems: 0.012, bones: 0.008, stump: 0.02 }, wood: { basalt: 0.05, stones: 0.1, stump: 0.05 }, edge: null });
const GLOWS = [[0.75, 0.55, 2.4], [0.35, 1.5, 1.7], [1.5, 0.75, 2.0]];   /* (above 1: they shine by night without a lamp) */
export const landOf = id => LANDS[id] ?? GREEN;

// ---------- the pieces (made once, the first time a land wants them) ----------
const lib = new Map(), WHITE = new THREE.Color(1, 1, 1);
const plain = g => { const o = g.index ? g.toNonIndexed() : g; return { p: o.attributes.position.array, n: o.attributes.normal.array, c: o.attributes.color.array }; };
const flatCol = g => fitCollider(fn => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) fn(p.getX(i), p.getY(i), p.getZ(i)); }, () => 0, 0.2);
const piece = (key, make, col = false) => { let e = lib.get(key); if (!e) { const g = make(); lib.set(key, e = { ...plain(g), col: col ? flatCol(g) : null }); } return e; };
const seeded = k => { let h = 7; for (const c of k) h = (h * 31 + c.charCodeAt(0)) | 0; return mulberry32(h >>> 0); };
function rockPiece(L, tone, size, i, far) {   // size: 'big' 'mid' 'slab'
    const key = `rock|${tone}|${L.moss}|${size}|${i}|${far}`;
    return piece(key, () => rockGeometry(seeded(`rock${size}${i}`), { s: 1, tone, moss: L.moss, ...(L.mossTone ? { mossTone: L.mossTone } : {}), squash: size === 'slab' ? 0.72 : size === 'big' ? 1.05 : 0.85, detail: far ? 0 : size === 'mid' || LITE ? 1 : 2, cuts: size === 'mid' ? 6 : 8 }).translate(0, 0.08, 0), true);
}
// long leaves from one root, bending over: a fern, a dry brush, reeds
function sprayPiece(kind, i) {
    return piece(`spray|${kind}|${i}`, () => {
        const rng = seeded(`spray${kind}${i}`), P = [], N = [], C = [], q = { fern: [LITE ? 5 : 8, 0.85, 0.5, 0.17], brush: [LITE ? 5 : 9, 0.5, 0.75, 0.05], reeds: [LITE ? 5 : 9, 0.22, 1.5, 0.05] }[kind];
        for (let k = 0; k < q[0]; k++) {
            const a = (k + rng() * 0.7) / q[0] * 6.283, ca = Math.cos(a), sa = Math.sin(a), out = q[1] * (0.75 + rng() * 0.5), up = q[2] * (0.75 + rng() * 0.5), w = q[3];
            const pt = (t, sd) => [ca * out * t - sa * w * sd * Math.sin(Math.min(1, t * 1.25 + 0.12) * 3.0), up * (kind === 'fern' ? Math.sin(t * 2.3) : t * (1.1 - 0.1 * t)), sa * out * t + ca * w * sd * Math.sin(Math.min(1, t * 1.25 + 0.12) * 3.0)];
            const tri = (A, B, D, l) => { for (const T of [[A, B, D], [A, D, B]]) for (const v of T) { P.push(...v); N.push(ca * 0.35, 0.94, sa * 0.35); const s = l * (0.62 + 0.5 * Math.min(1, v[1] / q[2])); C.push(s, s, s); } };   /* (both sides, lit from the sky) */
            const l = 0.88 + rng() * 0.24, A = pt(0.05, 1), B = pt(0.05, -1), D = pt(0.55, 1), E = pt(0.55, -1), F = pt(1, 0);
            tri(A, B, D, l); tri(B, E, D, l); tri(D, E, F, l * 1.08);
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
    });
}
const pebblePiece = i => piece(`pebble|${i}`, () => {   // a rounded stone, its buried underside left out
    const g0 = LITE ? new THREE.OctahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, 0), p = g0.attributes.position, rng = seeded('peb' + i), k = [0.85 + rng() * 0.5, 0.5 + rng() * 0.25, 0.75 + rng() * 0.4], P = [], N = [], C = []; g0.rotateX(rng()).rotateZ(rng() * 0.8);
    for (let f = 0; f < p.count; f += 3) { if (p.getY(f) < 0 && p.getY(f + 1) < 0 && p.getY(f + 2) < 0) continue;
        for (let v = f; v < f + 3; v++) { const x = p.getX(v), y = p.getY(v), z = p.getZ(v), l = 0.72 + 0.34 * Math.max(0, y); P.push(x * k[0], y * k[1], z * k[2]); const nl = Math.hypot(x / k[0], y / k[1], z / k[2]); N.push(x / k[0] / nl, y / k[1] / nl, z / k[2] / nl); C.push(l, l, l); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; });
const flowerPiece = i => piece(`flower|${i}`, () => {   // a handful of small round heads, each on its stalk
    const rng = seeded('flower' + i), P = [], N = [], C = [], n = LITE ? 4 : 7, sides = LITE ? 5 : 6, add = (v, nx, ny, nz, c) => { P.push(...v); N.push(nx, ny, nz); C.push(...c); };
    for (let k = 0; k < n; k++) { const a = rng() * 6.283, d = Math.sqrt(rng()) * 0.55, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 0.26 + rng() * 0.26, r = 0.034 + rng() * 0.022, lx = (rng() - 0.5) * 0.12, lz = (rng() - 0.5) * 0.12, hx = x + lx, hz = z + lz;
        const ca = Math.cos(a) * 0.009, sa = Math.sin(a) * 0.009, st = [0.3, 0.46, 0.2]; for (const T of [[[x - ca, -0.04, z - sa], [x + ca, -0.04, z + sa], [hx, y, hz]], [[x + ca, -0.04, z + sa], [x - ca, -0.04, z - sa], [hx, y, hz]]]) for (const v of T) add(v, 0, 1, 0, st);
        for (let e = 0; e < sides; e++) { const b = e / sides * 6.283, c = (e + 1) / sides * 6.283, B = [hx + Math.cos(b) * r, y, hz + Math.sin(b) * r], D = [hx + Math.cos(c) * r, y, hz + Math.sin(c) * r];
            add([hx, y + r * 0.75, hz], 0, 1, 0, [1, 1, 1]); add(D, Math.cos(c) * 0.7, 0.7, Math.sin(c) * 0.7, [0.88, 0.88, 0.88]); add(B, Math.cos(b) * 0.7, 0.7, Math.sin(b) * 0.7, [0.88, 0.88, 0.88]);
            add([hx, y - r * 0.5, hz], 0, -0.4, 0, [0.6, 0.62, 0.55]); add(B, Math.cos(b) * 0.7, 0.2, Math.sin(b) * 0.7, [0.75, 0.76, 0.7]); add(D, Math.cos(c) * 0.7, 0.2, Math.sin(c) * 0.7, [0.75, 0.76, 0.7]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
});
const fungiPiece = i => piece('fungi|' + i, () => {   // a family of caps on pale stalks; the caps carry the light (tint above 1), the stalks a tenth of it
    const rng = seeded('fungi' + i), P = [], N = [], C = [], n = LITE ? 3 : 5, sd = LITE ? 5 : 7, add = (v, nx, ny, nz, l) => { P.push(...v); N.push(nx, ny, nz); C.push(l, l, l); };
    for (let k = 0; k < n; k++) { const a = rng() * 6.283, d = k ? 0.18 + rng() * 0.32 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, h = k ? 0.14 + rng() * 0.26 : 0.5 + rng() * 0.2, r = h * (0.34 + rng() * 0.14), w = h * 0.075;
        for (let e = 0; e < sd; e++) { const b = e / sd * 6.283, c = (e + 1) / sd * 6.283, cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
            const A = [x + cb * r, h, z + sb * r], B = [x + cc * r, h, z + sc * r], T = [x, h + r * 0.75, z], U = [x, h + r * 0.12, z], S0 = [x + cb * w, 0, z + sb * w], S1 = [x + cc * w, 0, z + sc * w], S2 = [x + cb * w, h + 0.02, z + sb * w], S3 = [x + cc * w, h + 0.02, z + sc * w];
            add(T, 0, 1, 0, 0.62); add(B, cc * 0.7, 0.7, sc * 0.7, 0.95); add(A, cb * 0.7, 0.7, sb * 0.7, 0.95); add(U, 0, -0.2, 0, 1.25); add(A, cb, 0.1, sb, 1.0); add(B, cc, 0.1, sc, 1.0);
            add(S0, cb, 0.3, sb, 0.12); add(S2, cb, 0.3, sb, 0.4); add(S3, cc, 0.3, sc, 0.4); add(S0, cb, 0.3, sb, 0.12); add(S3, cc, 0.3, sc, 0.4); add(S1, cc, 0.3, sc, 0.12); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; });
const bushPiece = snowy => piece('bush|' + snowy, () => { const g = (LITE ? leafBall(0.62, '#ffffff').translate(0, 0.36, 0) : bushShapes(leafBall(0.5, '#ffffff'))[1].clone()); if (snowy) { const c = g.attributes.color, n = g.attributes.normal; for (let i = 0; i < c.count; i++) { const k = n.getY(i) > 0.35 ? 1.12 : 0.5; c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } } return g; });
const logPiece = i => piece('log|' + i, () => fallenLog([3.4, 5][i]).rotateZ(Math.PI / 2).translate(0, 0.24, 0));
const stumpPiece = () => piece('stump', () => stump().translate(0, 0.22, 0));
const columnPiece = i => piece('column|' + i, () => { const g = new THREE.CylinderGeometry(0.5, 0.53, 1, 6, 1).toNonIndexed(), p = g.attributes.position, C = [], rng = seeded('col' + i), tx = (rng() - 0.5) * 0.4, tz = (rng() - 0.5) * 0.4;
    for (let k = 0; k < p.count; k++) if (p.getY(k) > 0) p.setY(k, 0.5 + p.getX(k) * tx * 0.3 + p.getZ(k) * tz * 0.3); g.translate(0, 0.5, 0); g.computeVertexNormals();
    for (let f = 0; f < p.count; f += 3) { const l = (g.attributes.normal.getY(f) > 0.5 ? 1.25 : 0.86) * (0.92 + rng() * 0.16); for (let v = 0; v < 3; v++) C.push(l, l, l); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; });
const shardPiece = i => piece('shard|' + i, () => block(0.9, [2.6, 1.7, 1.1][i], 0.5, 0.14, '#ffffff', { worn: 0.09, taper: 0.12, ny: 4 }).translate(0, [2.6, 1.7, 1.1][i] / 2 - 0.25, 0), true);
const bonesPiece = () => piece('bones', () => {   // a rib cage half sunk in the sand
    const P = [], C = [], pt = (k, sd, t) => { const a = t * 2.1, r = 0.55 - Math.abs(k - 2) * 0.07; return [(k - 2) * 0.36 + t * 0.1, Math.sin(a) * r * 1.35 - 0.05, sd * (0.08 + (1 - Math.cos(a)) * r * 0.75)]; };
    for (let k = 0; k < 5; k++) for (const sd of [-1, 1]) for (let s = 0; s < 3; s++) { const A = pt(k, sd, s / 3), B = pt(k, sd, (s + 1) / 3), w = 0.055 * (1 - s * 0.22), w2 = 0.055 * (1 - (s + 1) * 0.22);
        const ring = (q, r) => [[q[0] - r, q[1], q[2]], [q[0] + r, q[1], q[2]], [q[0], q[1] + r * 0.6, q[2] + sd * r * 1.4]], a = ring(A, w), b = ring(B, w2);
        for (let e = 0; e < 3; e++) { const f = (e + 1) % 3; for (const T of [[a[e], b[e], b[f]], [a[e], b[f], a[f]], [a[e], b[f], b[e]], [a[e], a[f], b[f]]]) for (const v of T) { P.push(...v); C.push(1, 1, 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; });

let MAT = null; export const wildMaterial = () => (MAT ??= flat(0xffffff, { vertexColors: true, flatShading: false }));

// ---------- clumps of trees in the open ----------
// woods(x, z): above 0 in a wood, below in a clearing (the land's own trees use the same). Returned as the land's trees are.
export function copses({ x0, z0, size, seed, biomeAt, woods, heightAt, ok, rockLine }) {
    const out = [], n = size / 64, col = new THREE.Color();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const rng = mulberry32((seed + i * 71 + j * 1931) >>> 0), x = x0 + (i + 0.2 + rng() * 0.6) * 64, z = z0 + (j + 0.2 + rng() * 0.6) * 64, roll = rng(), b = biomeAt(x, z), L = landOf(b?.biome?.id);
        if (roll > (L.copse ?? 0) || woods(x, z) > -0.015) continue;
        const veg = b.biome.vegetation ?? {}, kinds = Object.entries(veg.kinds ?? { pine: 0.4, broad: 0.6 }).filter(([k]) => k !== 'bush' && k !== 'cactus'), sum = kinds.reduce((a, k) => a + k[1], 0); if (!sum) continue;
        const pick = r => { for (const [k, w] of kinds) if ((r -= w / sum) <= 0) return k; return kinds[0][0]; }, lead = pick(rng()), many = 3 + Math.floor(rng() * rng() * 9), R = 3.5 + many * 0.75, got = [];
        for (let t = 0; t < many * 4 && got.length < many; t++) {
            const a = rng() * 6.283, d = Math.sqrt(rng()) * R, tx = x + Math.cos(a) * d * 1.25, tz = z + Math.sin(a) * d * 0.85, k = rng() < 0.82 ? lead : pick(rng()), s = (0.85 + rng() * 0.65) * (1.12 - 0.3 * d / R), r = rng() * 6.28, tint = rng();
            if (got.some(q => Math.hypot(q[0] - tx, q[1] - tz) < 3.1) || !ok(tx, tz)) continue;
            const h = heightAt(tx, tz); if (h < -0.6 || h > rockLine(tx, tz) - 12) continue;
            const tc = veg.colors?.[k]; got.push([tx, tz]); out.push({ kind: k, x: tx, z: tz, h, s, r, tint, tc: tc == null ? null : col.set(tc).getHex() });
        }
    }
    return out;
}

// ---------- a tile ----------
// far: only what stands out, in few faces. sample(x, z): the ground as drawn. Gives { geometry, colliders, tris }.
export function* dressTile({ x0, z0, size, seed, far, biomeAt, woods, heightAt, sample, ok, due }) {
    const big = [], small = [], colliders = [], T = new THREE.Color(), n = 12, CELL = size / n;
    const put = (e, x, y, z, ry, s, { sy = s, tint = WHITE, pitch = 0 } = {}) => { (tiny ? small : big).push([e, x, y, z, ry, s, sy, tint.r, tint.g, tint.b, pitch]); }; let tiny = false;
    const seat = (x, z, r) => Math.min(sample(x, z), sample(x + r, z), sample(x - r, z), sample(x, z + r), sample(x, z - r));
    const block2 = (c, x, y, z, ry, s, sy, hop) => { if (!c) return; const ca = Math.cos(ry), sa = Math.sin(ry), W = (a, b) => [x + (a * ca + b * sa) * s, z + (b * ca - a * sa) * s], y1 = y + c.y1 * sy, o = { r: c.r * s, y0: y - 0.8, y1, rock: true, wild: true, kind: hop ?? (y1 - sample(x, z) > 1.05 ? 'wall' : 'hop') };
        if (c.ax !== undefined) { [o.ax, o.az] = W(c.ax, c.az); [o.bx, o.bz] = W(c.bx, c.bz); } else [o.x, o.z] = W(c.x, c.z); if (o.r > 0.18) colliders.push(o); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        if (due()) yield 'w';
        const rng = mulberry32((seed * 3 + i * 331 + j * 7577) >>> 0), x = x0 + (i + rng()) * CELL, z = z0 + (j + rng()) * CELL, roll = rng();
        if (roll > 0.96) continue;
        const b = biomeAt(x, z), id = b?.biome?.id; const lot = rng(), B = b?.mix?.[1] && lot < (b.mix[1][1] - 0.3) * 1.6 ? b.mix[1][0] : b?.biome, L = landOf(B?.id ?? id)   /* (the land that rules here; its neighbour's things only where the two are near even) */, w = woods(x, z);
        const set = (w > 0.012 ? L.wood : w > -0.022 ? L.edge : null) ?? L.open;
        let sum = 0; for (const k in set) sum += set[k]; if (roll > sum * 2 || !ok(x, z)) continue;
        // rock where the ground breaks: up to three times as much on a slope, little on the flat
        const h = heightAt(x, z), slope = Math.hypot(heightAt(x + 3, z) - h, heightAt(x, z + 3) - h) / 3, craggy = slope > 0.8, steep = 0.75 + Math.min(1.5, slope * 4);
        let r = roll, kind = null; for (const k in set) { r -= set[k] * (k === 'outcrop' || k === 'stones' || k === 'basalt' ? steep : 1); if (r <= 0) { kind = k; break; } } if (!kind || craggy) continue;   /* (nothing lies on a cliff) */
        tiny = !(kind === 'outcrop' || kind === 'basalt' || kind === 'thicket' || kind === 'log' || kind === 'shards' || kind === 'wall'); const tone = B?.palette?.rock ?? '#7f7a72', RY = () => rng() * 6.283, around = (d, a) => [x + Math.cos(a) * d, z + Math.sin(a) * d];
        const rock = (rx, rz, s, size, jx = 0) => { const v = Math.floor(rng() * (size === 'mid' ? 5 : 4)), ry = RY(), e = rockPiece(L, tone, size, v, far), y = seat(rx, rz, s * 0.55) - 0.1 * s; if (!ok(rx, rz) || sample(rx, rz) - y > s * 0.62) return null; put(e, rx, y, rz, ry, s); if (s > 0.42) block2(e.col, rx, y, rz, ry, s, s); return y + (e.col?.y1 ?? 0.6) * s; };
        if (kind === 'outcrop') {   // the bedrock showing: one or two great stones, half sunk, their pieces fallen below them
            tiny = false; const s = 1.5 + rng() * rng() * 3.2, dn = Math.atan2(h - heightAt(x, z + 3), h - heightAt(x + 3, z)), sz = L.slab ? 'slab' : 'big'; if (![0, 1.57, 3.14, 4.71].every(a => ok(...around(s + 2, a)))) continue;
            const top = rock(x, z, s, sz); if (top === null) continue; if (L.slab && rng() < 0.6) { const v = Math.floor(rng() * 4), t = s * 0.72; put(rockPiece(L, tone, 'slab', v, far), x + (rng() - 0.5) * s * 0.4, top - t * 0.3, z + (rng() - 0.5) * s * 0.4, RY(), t); }   /* (a second bed on the first) */
            if (rng() < 0.65) rock(...around(s * 1.15, dn + 1.5 + rng() * 0.6), s * (0.5 + rng() * 0.25), sz);
            if (!far) for (let k = 0, m = 2 + Math.floor(rng() * 4); k < m; k++) rock(...around(s * (1.1 + rng() * 1.1), dn + (rng() - 0.5) * 2.4), 0.2 + rng() * 0.42, 'mid');
            if (!far && L.wood !== null && L.fern && rng() < 0.6) { T.set(L.fern); for (let k = 0; k < 3; k++) { const [fx, fz] = around(s * (1 + rng() * 0.4), RY()); put(sprayPiece('fern', k % 3), fx, sample(fx, fz) - 0.03, fz, RY(), 0.8 + rng() * 0.5, { tint: T }); } }
        } else if (kind === 'basalt') {
            tiny = false;
            T.set(tone).multiplyScalar(0.72); const m = far ? 3 : 5 + Math.floor(rng() * 5), top = 1.4 + rng() * 3.2; if (![0, 2.1, 4.2].every(a => ok(...around(3.5, a)))) continue; const ry = RY();
            for (let k = 0; k < m; k++) { const a = k * 2.4, d = 0.56 * Math.sqrt(k) * 1.55, [cx, cz] = around(d, a), hh = Math.max(0.35, top * (1 - d / 3.4) * (0.65 + rng() * 0.6)); put(columnPiece(k % 3), cx, seat(cx, cz, 0.5) - 0.3, cz, ry, 1, { sy: hh + 0.3, tint: T }); }
            colliders.push({ x, z, r: 0.5 + 0.56 * Math.sqrt(m) * 0.95, y0: h - 1, y1: h + top * 0.7, kind: top > 1.5 ? 'wall' : 'hop', rock: true, wild: true });
        } else if (kind === 'thicket') {
            tiny = false; const m = far ? 2 : 3 + Math.floor(rng() * 4); T.set(L.leaf); const e = bushPiece(!!L.leafDark), a0 = RY();
            for (let k = 0; k < m; k++) { const [bx, bz] = around(k ? 0.9 + rng() * 1.9 : 0, a0 + k * 2.2), s = (k ? 0.8 : 1.5) + rng() * 0.75; if (!ok(bx, bz)) continue; put(e, bx, sample(bx, bz) - 0.08, bz, RY(), s, { tint: T.clone().offsetHSL((rng() - 0.5) * 0.02, 0, (rng() - 0.5) * 0.05) }); }
        } else if (far) continue;   /* (the rest is small: a mesh of its own, seen only from near) */
        else if (kind === 'stones') { const m = 2 + Math.floor(rng() * 4); for (let k = 0; k < m; k++) rock(...around(k ? 0.7 + rng() * 2 : 0, RY()), (k ? 0.2 : 0.5) + rng() * (k ? 0.35 : 0.6), 'mid'); }
        else if (kind === 'ferns' || kind === 'brush' || kind === 'reeds') {
            const q = kind === 'ferns' ? 'fern' : kind, m = q === 'brush' ? 1 + Math.floor(rng() * 3) : 3 + Math.floor(rng() * 4); T.set(kind === 'reeds' ? '#7d8a4a' : L.fern);
            for (let k = 0; k < m; k++) { const [fx, fz] = around(k ? 0.5 + rng() * 2 : 0, RY()); if (ok(fx, fz)) put(sprayPiece(q, Math.floor(rng() * 3)), fx, sample(fx, fz) - 0.04, fz, RY(), 0.8 + rng() * 0.7, { tint: T.clone().offsetHSL(0, 0, (rng() - 0.5) * 0.05) }); }
        } else if (kind === 'flowers') { const c = L.flowers[Math.floor(rng() * L.flowers.length)], m = 5 + Math.floor(rng() * 6); T.set(c); for (let k = 0; k < m; k++) { const [fx, fz] = around(Math.sqrt(rng()) * 4.5, RY()); if (ok(fx, fz)) put(flowerPiece(k % 3), fx, sample(fx, fz), fz, RY(), 0.9 + rng() * 0.4, { tint: T }); } }
        else if (kind === 'log' || kind === 'stump') {
            if (L.charred) T.set(L.fungi || L.open.fungi || L.open.gems ? '#4a4660' : '#4a4442'); else T.set('#ffffff'); const s = 0.75 + rng() * 0.4;
            if (kind === 'stump') { put(stumpPiece(), x, seat(x, z, 0.3) - 0.03, z, RY(), s, { tint: T }); colliders.push({ x, z, r: 0.42 * s, y0: h - 0.5, y1: h + 0.5 * s, kind: 'hop', wild: true }); }
            else { const v = rng() < 0.5 ? 0 : 1, len = [3.4, 5][v] * s, a = RY(), dx = Math.cos(a) * len / 2, dz = -Math.sin(a) * len / 2; if (!ok(x + dx, z + dz) || !ok(x - dx, z - dz)) continue; const ya = sample(x - dx, z - dz), yb = sample(x + dx, z + dz), ym = Math.min(sample(x, z), (ya + yb) / 2 + 0.1);
                if (Math.abs(ya - yb) > len * 0.5) continue; put(logPiece(v), x, ym - 0.05, z, a, s, { tint: T, pitch: Math.atan2(yb - ya, len) }); colliders.push({ ax: x - dx, az: z - dz, bx: x + dx, bz: z + dz, r: 0.36 * s, y0: Math.min(ya, yb) - 0.5, y1: ym + 0.62 * s, kind: 'hop', wild: true }); }
        } else if (kind === 'shards') { T.set(tone).lerp(WHITE, 0.12); const m = 1 + Math.floor(rng() * 3); for (let k = 0; k < m; k++) { const [sx, sz] = around(k ? 1.8 + rng() * 1.6 : 0, RY()), v = Math.min(2, k + (rng() < 0.4 ? 1 : 0)), e = shardPiece(v), ry = RY(), y = seat(sx, sz, 0.4); if (!ok(sx, sz)) continue; put(e, sx, y, sz, ry, 1, { tint: T, pitch: (rng() - 0.5) * 0.36 }); block2(e.col, sx, y, sz, ry, 1, 1); } }
        else if (kind === 'fungi') { const G = GLOWS[Math.floor(fbm(x * 0.01, z * 0.01, 2) * 2.99) % 3], m = 1 + Math.floor(rng() * 4); for (let k = 0; k < m; k++) { const [fx, fz] = around(k ? 0.6 + rng() * 1.8 : 0, RY()), l = 0.75 + rng() * 0.45; if (ok(fx, fz)) put(fungiPiece(Math.floor(rng() * 4)), fx, sample(fx, fz) - 0.03, fz, RY(), 0.6 + rng() * 0.8, { tint: T.clone().setRGB(G[0] * l, G[1] * l, G[2] * l) }); } }
        else if (kind === 'gems') { tiny = false; T.setRGB(0.6, 0.42, 1.5); for (let k = 0; k < 4; k++) { const [gx, gz] = around(k * 0.35, k * 2.4), v = Math.min(2, k); put(shardPiece(v), gx, seat(gx, gz, 0.4) - 0.1, gz, RY(), 0.42, { sy: 0.95 - k * 0.14, tint: T, pitch: (k % 2 ? 1 : -1) * (0.1 + k * 0.13) }); } colliders.push({ x, z, r: 0.6, y0: h - 1, y1: h + 1.9, kind: 'wall', wild: true }); }
        else if (kind === 'bones') { T.set('#d8d0bc'); put(bonesPiece(), x, seat(x, z, 0.6), z, RY(), 1.1 + rng() * 0.9, { tint: T }); }
        else if (kind === 'wall') {   // a field wall fallen into gaps, along the slope
            const a = slope > 0.03 ? Math.atan2(heightAt(x, z + 3) - h, heightAt(x + 3, z) - h) + 1.571 : RY(), len = 7 + rng() * 9, step = 0.62;
            for (let d = -len / 2, bend = (rng() - 0.5) * 0.04, run = null; d <= len / 2; d += step) {
                const aa = a + d * bend, wx = x + Math.cos(aa) * d, wz = z + Math.sin(aa) * d, gap = fbm(d * 0.33 + x, z, 2) < 0.4 || !ok(wx, wz);
                if (gap) { if (run) { colliders.push(run); run = null; } continue; }
                const y = sample(wx, wz), e = rockPiece(L, tone, 'mid', Math.floor(rng() * 5), LITE); put(e, wx, y - 0.02, wz, aa + 1.57, 0.36 + rng() * 0.06, { sy: 0.42 }); if (rng() < 0.75) put(rockPiece(L, tone, 'mid', Math.floor(rng() * 5), true), wx + 0.2, y + 0.34, wz, RY(), 0.27 + rng() * 0.06);
                if (!run) run = { ax: wx, az: wz, bx: wx, bz: wz, r: 0.36, y0: y - 0.6, y1: y + 0.62, kind: 'hop', rock: true, wild: true }; else { run.bx = wx; run.bz = wz; run.y0 = Math.min(run.y0, y - 0.6); run.y1 = Math.max(run.y1, y + 0.62); }
                if (d + step > len / 2) { colliders.push(run); run = null; }
            }
        }
    }
    // the small stuff underfoot where no grass grows: pebbles, a dry tuft here and there (none far off)
    if (!far) { tiny = true; const m = 14; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
        if (due()) yield 'w3';
        const rng = mulberry32((seed * 5 + i * 613 + j * 3571) >>> 0), x = x0 + (i + rng()) * size / m, z = z0 + (j + rng()) * size / m, b = biomeAt(x, z), L = landOf(b?.biome?.id), green = L.open === GREEN.open || (L.moss > 0 && L.copse > 0.1 && !L.mossTone);
        if (rng() < (green ? 0.45 : LITE ? 0.5 : 0.12) || !ok(x, z) || Math.abs(sample(x + 1.5, z) - sample(x - 1.5, z)) + Math.abs(sample(x, z + 1.5) - sample(x, z - 1.5)) > 2.6) continue;
        if (green && rng() < 0.6) { T.set(L.fern); const m2 = 1 + Math.floor(rng() * 3); for (let k = 0; k < m2; k++) { const a = rng() * 6.283, d = k * 0.7, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; put(sprayPiece('fern', k), px, sample(px, pz) - 0.04, pz, rng() * 6.283, 0.55 + rng() * 0.5, { tint: T }); } continue; }   /* (low ferns and broad leaves in the grass) */
        T.set(b?.biome?.palette?.rock ?? '#7f7a72').lerp(WHITE, 0.06); const many = 2 + Math.floor(rng() * 4), tuft = !green && rng() < (L.mossTone ? 0.3 : 0.5), F = new THREE.Color(L.fern);
        for (let k = 0; k < many; k++) { const a = rng() * 6.283, d = Math.sqrt(rng()) * 3.6, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; put(pebblePiece(Math.floor(rng() * 4)), px, sample(px, pz) - 0.02, pz, rng() * 6.283, 0.07 + rng() * rng() * 0.22, { tint: T }); }
        if (tuft) put(sprayPiece('brush', Math.floor(rng() * 3)), x, sample(x, z) - 0.04, z, rng() * 6.283, 0.4 + rng() * 0.35, { tint: F });
    } }
    const out = { colliders, mx: x0 + size / 2, mz: z0 + size / 2, big: null, small: null };
    for (const [name, parts] of [['big', big], ['small', small]]) {
        const verts = parts.reduce((a, p) => a + p[0].p.length / 3, 0); if (!verts) continue;
        const P = new Float32Array(verts * 3), N = new Float32Array(verts * 3), C = new Float32Array(verts * 3), { mx, mz } = out; let o = 0;
        for (const [e, x, y, z, ry, s, sy, tr, tg, tb, pitch] of parts) {
            const ca = Math.cos(ry), sa = Math.sin(ry), cp = Math.cos(pitch), sp = Math.sin(pitch), p = e.p, nn = e.n, c = e.c;
            for (let k = 0; k < p.length; k += 3, o += 3) {
                let a = p[k] * s, b = p[k + 1] * sy; const d = p[k + 2] * s; if (pitch) { const t = a * cp - b * sp; b = a * sp + b * cp; a = t; }
                P[o] = x + a * ca + d * sa - mx; P[o + 1] = y + b; P[o + 2] = z + d * ca - a * sa - mz;
                let na = nn[k], nb = nn[k + 1]; const nd = nn[k + 2]; if (pitch) { const t = na * cp - nb * sp; nb = na * sp + nb * cp; na = t; }
                N[o] = na * ca + nd * sa; N[o + 1] = nb; N[o + 2] = nd * ca - na * sa; C[o] = c[k] * tr; C[o + 1] = c[k + 1] * tg; C[o + 2] = c[k + 2] * tb;
            }
            if (due()) yield 'w2';
        }
        const g = out[name] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere();
    }
    return out;
}
