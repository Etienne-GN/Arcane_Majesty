// Dungeons — rooms and corridors laid out from a seed on a grid of 2 m cells, built in code:
//   - rooms placed at random without overlapping, joined in a chain (plus a loop or two) by L-shaped corridors;
//   - the first room is the way in (back up / out), the room farthest from it holds the boss and, on a level that
//     goes deeper, the stairs down — barred until the boss falls;
//   - stone walls round every walkable cell, a floor in uneven flags, torches on the room walls (flickering lights),
//     a theme's dressing (a mine: timber props and beams in the corridors, rails, ore carts);
//   - enemies at posts in the rooms (beast.js bodies), chests in some rooms (seeded contents), a codex desk.
// A dungeon level is a plain map: the same interface as the interiors (flat floor, colliders, triggers, spawns).
// Def (content/dungeons.js): { id, name, seed, size, rooms, theme, enemies: { kinds, per }, boss: { kind, name },
//   chests, exit: { to, spawn, label }, down: { to, label } }
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flat, colliderAt, pushOut } from './lib.js';
import { createNav } from './nav.js';
import { createBeasts } from '../content/actors/beast.js';
import { buildChest } from '../game/chest.js';
import { setLevelContext } from '../content/actors/enemyCore.js';
import { storyCap } from '../content/world/bands.js';

const THEMES = {
    mine: { floor: [0x5a4e42, 0x665848], wall: 0x6a5e50, wallTop: 0x4a4238, fog: 0x0c0a08, torch: 0xffa850, ambient: 0x6a5a48, timber: 0x5a3e24 },
    inferno: { floor: [0x4a3e3a, 0x564842], wall: 0x3e3644, wallTop: 0x5a4e5e, fog: 0x2a1008, torch: 0xff7a30, ambient: 0xb87a5a, timber: 0x2a2020, cracks: 0xc8481a },
    crypt: { floor: [0x5a5862, 0x66646e], wall: 0x4e4c58, wallTop: 0x6a6876, fog: 0x0e0e16, torch: 0xb8d0ff, ambient: 0x8a8aa8, timber: 0x3a3430 },
    cave: { floor: [0x4a4642, 0x524e48], wall: 0x55504a, wallTop: 0x3e3a36, fog: 0x07090b, torch: 0x8ad8e8, ambient: 0x5a6a7a, timber: 0x3a3028 },   // (2026-12-02) a natural cave: dark rock, cold glowing mushrooms, boulders
    ice: { floor: [0x8a98a8, 0x96a4b4], wall: 0x8a9cb0, wallTop: 0xd8e4f0, fog: 0x0a1018, torch: 0x9ad8ff, ambient: 0x8aa0c0, timber: 0x4a4a52 },   // (2026-12-05) an ice cave: blue-grey rock, rime on the walls' tops, cold light
    sanguine: { floor: [0x5e4044, 0x6a484c], wall: 0x4a2c32, wallTop: 0x6a343c, fog: 0x1a0a0e, torch: 0xe8505a, ambient: 0xb87880, timber: 0x2a1a1c, cracks: 0x6a0a14 },   // the Sanguine Vaults: dark red stone, crimson lamps, old stains in the floor
};

function rngFrom(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// The layout: a grid of cells (1 = floor), rooms [{ x, y, w, h, cx, cy }].
export function layoutDungeon({ seed = 1, size = 36, rooms: want = 8, layout = 'rooms' }) {
    const rng = rngFrom(seed), grid = Array.from({ length: size }, () => new Uint8Array(size)), rooms = [];
    if (layout === 'maze') {   // a true maze: passages carved cell by cell (recursive backtracker), then a few open halls cut into it
        const stack = [[1, 1]]; grid[1][1] = 1;
        while (stack.length) {
            const [x, y] = stack[stack.length - 1];
            const next = [[2, 0], [-2, 0], [0, 2], [0, -2]].map(([a, b]) => [x + a, y + b, x + a / 2, y + b / 2]).filter(([nx, ny]) => nx > 0 && ny > 0 && nx < size - 1 && ny < size - 1 && !grid[ny][nx]);
            if (!next.length) { stack.pop(); continue; }
            const [nx, ny, mx, my] = next[Math.floor(rng() * next.length)];
            grid[my][mx] = 1; grid[ny][nx] = 1; stack.push([nx, ny]);
        }
        for (let k = 0; k < 10; k++) { const x = 1 + 2 * Math.floor(rng() * ((size - 3) / 2)), y = 1 + 2 * Math.floor(rng() * ((size - 3) / 2)); if (rng() < 0.5 && grid[y][x + 2]) grid[y][x + 1] = 1; else if (grid[y + 2]?.[x]) grid[y + 1][x] = 1; }   // a few loops
        const hall = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j][i] = 1; rooms.push({ x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) }); };
        hall(1, 1, 3, 3);   // the way in, in a corner
        for (let tries = 0; tries < 200 && rooms.length < want; tries++) {
            const w = 3 + Math.floor(rng() * 3), h = 3 + Math.floor(rng() * 3), x = 1 + Math.floor(rng() * (size - w - 2)), y = 1 + Math.floor(rng() * (size - h - 2));
            if (rooms.some(r => x < r.x + r.w + 3 && x + w + 3 > r.x && y < r.y + r.h + 3 && y + h + 3 > r.y)) continue;
            hall(x, y, w, h);
        }
    } else {
    for (let tries = 0; tries < 400 && rooms.length < want; tries++) {
        const w = 3 + Math.floor(rng() * 4), h = 3 + Math.floor(rng() * 4);
        const x = 1 + Math.floor(rng() * (size - w - 2)), y = 1 + Math.floor(rng() * (size - h - 2));
        if (rooms.some(r => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y)) continue;
        rooms.push({ x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) });
    }
    for (const r of rooms) for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) grid[j][i] = 1;
    }
    // Join them: each room to its nearest already-joined one (a tree), then a couple of extra links (loops).
    const carve = (a, b) => {
        const horizFirst = rng() < 0.5;
        const [mx, my] = horizFirst ? [b.cx, a.cy] : [a.cx, b.cy];
        for (const [p, q] of [[a, { cx: mx, cy: my }], [{ cx: mx, cy: my }, b]]) {
            for (let i = Math.min(p.cx, q.cx); i <= Math.max(p.cx, q.cx); i++) grid[p.cy][i] = 1;
            for (let j = Math.min(p.cy, q.cy); j <= Math.max(p.cy, q.cy); j++) grid[j][q.cx] = 1;
        }
    };
    const joined = [rooms[0]];
    if (layout !== 'maze') {
    for (const r of rooms.slice(1)) { const n = joined.reduce((b, q) => Math.hypot(q.cx - r.cx, q.cy - r.cy) < Math.hypot(b.cx - r.cx, b.cy - r.cy) ? q : b); carve(n, r); joined.push(r); }
    for (let k = 0; k < 2 && rooms.length > 3; k++) carve(rooms[Math.floor(rng() * rooms.length)], rooms[Math.floor(rng() * rooms.length)]);
    }
    // The boss room: the one farthest from the way in, by walking distance.
    const dist = Array.from({ length: size }, () => new Int32Array(size).fill(-1)), q = [[rooms[0].cx, rooms[0].cy]];
    dist[rooms[0].cy][rooms[0].cx] = 0;
    while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (grid[ny]?.[nx] && dist[ny][nx] < 0) { dist[ny][nx] = dist[y][x] + 1; q.push([nx, ny]); } } }
    const boss = rooms.slice(1).reduce((b, r) => dist[r.cy][r.cx] > dist[b.cy][b.cx] ? r : b, rooms[1]);
    return { grid, rooms, entry: rooms[0], boss, rng };
}

// Its creatures at the dungeon's level (def.level, bands.js scaling — ±1 each), like the open world's land
export function buildDungeon(def) {
    setLevelContext(def.level ? () => (def.story ? storyCap(def.level) : def.level) : null);
    try { return buildDungeonLevel(def); } finally { setLevelContext(null); }
}
function buildDungeonLevel(def) {
    const T = THEMES[def.theme] ?? THEMES.mine, C = 3.4, N = def.size ?? 36,   /* cells 3.4 m: halls a body could fight in */ half = (N * C) / 2;
    const { grid, rooms, entry, boss, rng } = layoutDungeon(def);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(T.fog);
    scene.fog = new THREE.Fog(T.fog, 14, 48);   // the dark closes in: you see your hall, not the whole maze
    const wx = i => i * C - half + C / 2, wz = j => j * C - half + C / 2;
    const cellOf = v => Math.floor((v + half) / C);
    const floorAt = (x, z) => !!grid[cellOf(z)]?.[cellOf(x)];
    const colliders = [], lights = [], H = 6.5, VAULT = 9;   // walls higher than the tallest beast; spells fly free under the vault   // walls the camera still looks down over; the cave's vault high and dark above (spells fly free under it)

    // floor: uneven flags (vertex colours), merged
    const geos = [], col = new THREE.Color();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        if (!grid[j][i]) continue;
        const g = new THREE.PlaneGeometry(C, C).rotateX(-Math.PI / 2).translate(wx(i), 0, wz(j));
        col.setHex(T.floor[(i * 7 + j * 3) % 2]).multiplyScalar(0.85 + rng() * 0.3);
        if (T.cracks && rng() < 0.06) col.setHex(T.cracks).multiplyScalar(0.55 + rng() * 0.25);   // the floor cracked open on the fire below
        g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([...Array(g.attributes.position.count)].flatMap(() => [col.r, col.g, col.b])), 3));
        geos.push(g);
    }
    const floor = new THREE.Mesh(mergeGeometries(geos), flat(0xffffff, { vertexColors: true })); floor.receiveShadow = true; scene.add(floor);
    // walls: every solid cell next to a floor cell; a darker cap on top so the plan reads from above
    const wallCells = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (!grid[j][i] && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, b]) => grid[j + b]?.[i + a])) wallCells.push([i, j]);
    const wallMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(C, H, C), flat(T.wall), wallCells.length);
    const capMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(C + 0.02, 0.1, C + 0.02), flat(T.wallTop), wallCells.length);
    const m4 = new THREE.Matrix4();
    wallCells.forEach(([i, j], k) => { const h = H * (0.9 + ((i * 13 + j * 7) % 5) * 0.04); m4.makeScale(1, h / H, 1).setPosition(wx(i), h / 2, wz(j)); wallMesh.setMatrixAt(k, m4); m4.makeTranslation(wx(i), h + 0.05, wz(j)); capMesh.setMatrixAt(k, m4); });
    wallMesh.castShadow = wallMesh.receiveShadow = true; scene.add(wallMesh, capMesh);

    // a theme's dressing: timber props in the corridors (a mine), ore carts and rails in some rooms
    const timber = flat(T.timber);
    if (def.theme === 'mine') {
        for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
            if (!grid[j][i] || rooms.some(r => i >= r.x && i < r.x + r.w && j >= r.y && j < r.y + r.h) || (i + j) % 3) continue;
            const ew = grid[j][i - 1] && grid[j][i + 1];   // a corridor running east–west: posts on its north and south sides
            for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, H - 0.4, 0.2), timber); p.position.set(wx(i) + (ew ? 0 : s * 0.85), (H - 0.4) / 2, wz(j) + (ew ? s * 0.85 : 0)); scene.add(p); }
            const beam = new THREE.Mesh(new THREE.BoxGeometry(ew ? 0.2 : 1.9, 0.2, ew ? 1.9 : 0.2), timber); beam.position.set(wx(i), H - 0.4, wz(j)); scene.add(beam);
        }
    }
    if (def.theme === 'crypt') {   // stone coffins along the room walls, candles on their lids
        const stone = flat(0x7a7682), lid = flat(0x8a8692), wax = new THREE.MeshBasicMaterial({ color: 0xfff0c0, toneMapped: false });
        for (const r of rooms) {
            if (r === entry) continue;
            for (let i = r.x; i < r.x + r.w; i += 2) {
                if (rng() < 0.35) continue;
                const x = wx(i), z = wz(r.y) - 0.4;
                const c = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 1.7), stone); c.position.set(x, 0.3, z); c.castShadow = true; scene.add(c);
                const l = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 1.8), lid); l.position.set(x, 0.66, z); scene.add(l);
                const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 5), wax); cd.position.set(x + 0.3, 0.8, z + 0.6); scene.add(cd);
                colliders.push({ x, z, r: 0.75, kind: 'wall', y0: -1, y1: 0.8 });
            }
        }
    }
    if (def.theme === 'cave' || def.theme === 'ice') {   // boulders along the room walls, glowing mushrooms in clusters
        const rock = flat(0x5a5650), rockD = flat(0x45423e), cap = new THREE.MeshStandardMaterial({ color: 0x9af0e0, emissive: 0x3ab8a8, emissiveIntensity: 1.4, flatShading: true }), stem = flat(0xd8d0c0);
        for (const r of rooms) {
            for (let k = 0; k < 3; k++) {
                const i = r.x + Math.floor(rng() * r.w), j = rng() < 0.5 ? r.y : r.y + r.h - 1, x = wx(i) + (rng() - 0.5) * 1.6, z = wz(j) + (j === r.y ? -1.1 : 1.1), sc = 0.6 + rng() * 0.8;
                const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), rng() < 0.5 ? rock : rockD); b.position.set(x, sc * 0.4, z); b.scale.set(sc * 1.2, sc * 0.8, sc); b.rotation.set(rng(), rng() * 6, rng()); b.castShadow = b.receiveShadow = true; scene.add(b);
                colliders.push({ x, z, r: sc * 0.8, kind: 'wall', y0: -1, y1: sc });
            }
            if (r === entry || rng() < 0.4) continue;
            const mx = wx(r.x + r.w - 1) + 0.9, mz = wz(r.cy);
            for (let k = 0; k < 6; k++) { const a = k * 1.1, d = 0.15 + (k % 3) * 0.18; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.25 + k * 0.04, 5), stem); st.position.set(mx + Math.cos(a) * d, 0.13, mz + Math.sin(a) * d); scene.add(st); const c = new THREE.Mesh(new THREE.SphereGeometry(0.11 + (k % 3) * 0.03, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), cap); c.position.set(mx + Math.cos(a) * d, 0.26 + k * 0.04, mz + Math.sin(a) * d); scene.add(c); }
            if (lights.length < 12) { const l = new THREE.PointLight(0x7ad8c8, 6, 9, 1.6); l.position.set(mx, 0.8, mz); scene.add(l); lights.push({ l, seed: mx + mz, base: 6 }); }
        }
    }
    // torches: one or two per room on a wall (lights capped), a brazier in the boss room
    const torchMat = new THREE.MeshStandardMaterial({ color: 0xffd090, emissive: T.torch, emissiveIntensity: 2 });
    for (const r of rooms) {
        const spots = [[r.x - 0.5, r.cy], [r.x + r.w - 0.5, r.cy]].slice(0, r.w > 4 ? 2 : 1);
        for (const [ci, cj] of spots) {
            const x = (ci + 0.5) * C - half + (ci < r.cx ? 0.15 : -0.15), z = wz(cj);
            const t = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 5), torchMat); t.position.set(x, 1.7, z); scene.add(t);
            const stick = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.06), timber); stick.position.set(x, 1.45, z); scene.add(stick);
            if (lights.length < 14) { const l = new THREE.PointLight(T.torch, 16, 14, 1.3); l.position.set(x + (ci < r.cx ? 0.5 : -0.5), 2.2, z); scene.add(l); lights.push({ l, seed: x * 3 + z }); }
        }
    }
    scene.add(new THREE.HemisphereLight(T.ambient, 0x2a2420, 1.3));

    // ---- the map interface ----
    const blockedCell = (x, z, r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => !floorAt(x + a, z + b));
    const map = {
        id: def.id, name: def.name, scene, colliders, terrain: false,
        camera: { maxDist: 12, pitch: 0.55, dist: 7.5 },   // behind your shoulder, not over the maze
        camBlockedAt: (x, z, y) => y < H && !floorAt(x, z),   // the walls stop the camera (it pulls in front of them)
        heightAt: () => 0, groundAt: () => 0,
        passable: (x, z) => floorAt(x, z),
        blockedAt(x, z, r = 0.4, y = 0) { if (blockedCell(x, z, r)) return 'wall'; const c = colliderAt(colliders, x, z, r, y); return c ? c.kind : null; },
        stepBlocked: () => false,
        resolve(pos, r) {
            pushOut(colliders, pos, r);
            const ci = cellOf(pos.x), cj = cellOf(pos.z);   // push out of every solid cell nearby (circle against box)
            for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
                if (grid[cj + b]?.[ci + a]) continue;
                const x0 = (ci + a) * C - half, z0 = (cj + b) * C - half;
                const qx = Math.max(x0, Math.min(x0 + C, pos.x)), qz = Math.max(z0, Math.min(z0 + C, pos.z));
                const dx = pos.x - qx, dz = pos.z - qz, d = Math.hypot(dx, dz);
                if (d < r && d > 1e-6) { pos.x = qx + dx / d * r; pos.z = qz + dz / d * r; }
            }
        },
        projectileHit(p) { if (p.y < 0.03) return 'ground'; if (!floorAt(p.x, p.z) || p.y > VAULT) return 'wall'; const c = colliderAt(colliders, p.x, p.z, 0.15, p.y); return c ? 'object' : null; },
        groundNormal: () => new THREE.Vector3(0, 1, 0),
        triggers: [], spawns: {}, stations: [], hittables: [], gatherSpots: [], gates: [],
        mapInfo: { half, dungeon: true, water: -99, trees: [], rocks: [], walls: [], buildings: [], landmarks: [], groundAt: (x, z) => floorAt(x, z) ? 'paved' : 'rock' },
    };
    // the way in / out, in the entry room
    const ex = wx(entry.x), ez = wz(entry.cy);
    const up = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 1.6), flat(0x6a5e50)); up.position.set(ex, 0.15, ez); scene.add(up);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.9, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe8b0, transparent: true, opacity: 0.35 })); glow.position.set(ex, 0.32, ez); scene.add(glow);
    map.triggers.push({ x: ex, z: ez, r: 0.9, label: def.exit.label, to: def.exit.to, spawn: def.exit.spawn });
    map.spawns.enter = map.spawns.start = map.spawns.from_above = { x: wx(entry.cx), z: wz(entry.cy), facing: 0 };
    // the boss and the way down (barred until the boss falls)
    const bx = wx(boss.cx), bz = wz(boss.cy);
    let bossBeast = null;
    if (def.boss) { bossBeast = createBeasts({ scene, map, rng, type: def.boss.kind, posts: [{ x: bx, z: bz, boss: true, name: def.boss.name }] })[0]; map.hittables.push(bossBeast); }
    const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.25, 0.7, 7), flat(0x2a2420)); brazier.position.set(wx(boss.x), 0.35, wz(boss.y)); scene.add(brazier);
    colliders.push({ x: wx(boss.x), z: wz(boss.y), r: 0.45, kind: 'wall', y0: -1, y1: 1 });
    { const l = new THREE.PointLight(0xff7a30, 14, 14, 1.5); l.position.set(wx(boss.x), 1.4, wz(boss.y)); scene.add(l); lights.push({ l, seed: 9 }); }
    let downT = null;
    if (def.down) {
        const dx = wx(boss.x + boss.w - 1), dz = wz(boss.y + boss.h - 1);
        const hole = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 1.6), new THREE.MeshBasicMaterial({ color: 0x050403 })); hole.position.set(dx, 0.03, dz); scene.add(hole);
        for (let s = 0; s < 3; s++) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.4), flat(0x5a5048)); st.position.set(dx, -0.1 - s * 0.25, dz - 0.5 + s * 0.4); scene.add(st); }
        downT = { x: dx, z: dz, r: 0.9, label: def.down.label, to: def.boss ? null : def.down.to, spawn: def.down.spawn ?? 'from_above', _to: def.down.to };
        if (def.boss) downT.label = `${def.down.label} — ${def.boss.name} bars the way`;
        map.triggers.push(downT);
        map.spawns.from_below = { x: dx - 2, z: dz - 2, facing: Math.PI };
    }
    // the creatures: posts in every room but the way in and the boss's
    const kinds = def.enemies?.kinds ?? ['crag_fiend'], [lo, hi] = def.enemies?.per ?? [1, 2];
    for (const r of rooms) {
        if (r === entry || r === boss) continue;
        const n = lo + Math.floor(rng() * (hi - lo + 1));
        const byKind = {};   // each creature its own kind (from the weighted list), so rooms mix
        for (let k = 0; k < n; k++) (byKind[kinds[Math.floor(rng() * kinds.length)]] ??= []).push({ x: wx(r.x + Math.floor(rng() * r.w)), z: wz(r.y + Math.floor(rng() * r.h)) });
        for (const [type, posts] of Object.entries(byKind)) map.hittables.push(...createBeasts({ scene, map, rng, type, posts }));
    }
    // chests in a few rooms (and always one by the boss), a desk to write up the codex in the way in
    const chestRooms = rooms.filter(r => r !== entry).sort(() => rng() - 0.5).slice(0, def.chestRooms ?? 2);
    if (!chestRooms.includes(boss)) chestRooms.push(boss);
    chestRooms.forEach((r, k) => {
        const x = wx(r.x), z = wz(r.y + r.h - 1);
        buildChest(scene, x, 0, z, 0);
        colliders.push({ x, z, r: 0.55, kind: 'wall', y0: -1, y1: 1 });
        const pool = def.chests ?? ['health_potion'];
        const seed = [...Array(r === boss ? 3 : 2)].map(() => pool[Math.floor(rng() * pool.length)]);
        map.stations.push({ mode: 'chest', key: `${def.id}_${k}`, title: r === boss ? 'A heavy chest' : 'Chest', seed, pos: new THREE.Vector3(x, 0, z + 0.9) });
    });
    map.stations.push({ mode: 'desk', pos: new THREE.Vector3(wx(entry.x + entry.w - 1), 0, wz(entry.y)) });

    // ---- puzzles (2026-12-02, TODO §10, the user: "dungeons and caves with puzzles"): def.puzzles —
    //   { type: 'levers', count }: iron bars across every way into the boss's room, raised when every lever (in other rooms)
    //     is pulled; a tablet at the way in says so.
    //   { type: 'runes', count, reward: [item ids] }: rune stones in a room, each crowned with its own glowing sign; a tablet
    //     tells the order in a riddle; touched in that order, a hidden chest is opened — a wrong touch and they go dark.
    const puzzleUpdates = [], inBoss = (i, j) => i >= boss.x && i < boss.x + boss.w && j >= boss.y && j < boss.y + boss.h;
    const usedRooms = new Set([entry, boss]), freeRoom = () => { const pool = rooms.filter(r => !usedRooms.has(r)); const r = pool.length ? pool[Math.floor(rng() * pool.length)] : rooms.find(q => q !== entry && q !== boss) ?? entry; usedRooms.add(r); return r; };
    const iron = flat(0x3a3a40, { metalness: 0.6, roughness: 0.45 }), stoneM = flat(0x6a6660), wood = flat(0x5a3e24);
    for (const P of def.puzzles ?? []) {
        if (P.type === 'levers' && def.boss) {
            const gates = [];
            for (let j = boss.y - 1; j <= boss.y + boss.h; j++) for (let i = boss.x - 1; i <= boss.x + boss.w; i++) {
                if (inBoss(i, j) || !grid[j]?.[i]) continue;
                const into = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => inBoss(i + a, j + b)); if (!into) continue;
                const x = wx(i) + into[0] * C * 0.45, z = wz(j) + into[1] * C * 0.45, alongX = into[1] !== 0;   // (the bars on the room's edge, across the way in)
                const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
                for (let k = -3; k <= 3; k++) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6), iron); bar.position.set(alongX ? k * 0.45 : 0, 1.7, alongX ? 0 : k * 0.45); bar.castShadow = true; g.add(bar); }
                const rail = new THREE.Mesh(new THREE.BoxGeometry(alongX ? 3.2 : 0.12, 0.12, alongX ? 0.12 : 3.2), iron); rail.position.y = 3.2; g.add(rail);
                const c = alongX ? { ax: x - C / 2, az: z, bx: x + C / 2, bz: z, r: 0.2, kind: 'wall', y0: -1, y1: 5 } : { ax: x, az: z - C / 2, bx: x, bz: z + C / 2, r: 0.2, kind: 'wall', y0: -1, y1: 5 };
                colliders.push(c); gates.push({ g, c });
            }
            const n = Math.max(1, P.count ?? 2); let pulled = 0, open = false;
            for (let k = 0; k < n; k++) {
                const r = freeRoom(), x = wx(r.x) - C * 0.38, z = wz(r.y + Math.floor(r.h / 2));
                const base = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.6, 0.5), stoneM); base.position.set(x, 0.3, z); scene.add(base);
                const handle = new THREE.Group(); handle.position.set(x + 0.1, 0.6, z); handle.rotation.z = -0.7; scene.add(handle);
                const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 5), wood); stick.position.y = 0.4; handle.add(stick);
                const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), iron); knob.position.y = 0.8; handle.add(knob);
                colliders.push({ x, z, r: 0.35, kind: 'wall', y0: -1, y1: 1 });
                let done = false;
                map.stations.push({ mode: 'lever', pos: new THREE.Vector3(x + 0.7, 0, z), onUse: ({ hud }) => {
                    if (done) { hud?.message?.('The lever is already down.'); return; }
                    done = true; pulled++; handle.rotation.z = 0.7;
                    if (pulled < n) { hud?.message?.(`A lever grinds down — ${pulled} of ${n}. Somewhere, a chain shifts.`); return; }
                    open = true; for (const G of gates) { const i = colliders.indexOf(G.c); if (i >= 0) colliders.splice(i, 1); }
                    hud?.banner?.(`The bars before ${def.boss.name} rise.`);
                } });
                map.mapInfo.landmarks.push({ name: 'A lever', x, z, icon: 'dot' });
            }
            map.stations.push({ mode: 'sign', text: `Scratched into the stone: "${def.boss.name} sleeps behind iron. ${n === 1 ? 'One lever lifts it' : `${n} levers lift it`} — in the halls that lead there."`, pos: new THREE.Vector3(wx(entry.x), 0, wz(entry.y)) });
            puzzleUpdates.push((t, dt) => { if (open) for (const G of gates) if (G.g.position.y < 3.3) G.g.position.y = Math.min(3.3, G.g.position.y + dt * 1.2); });
        }
        if (P.type === 'runes') {
            const SIGNS = [['the flame', new THREE.ConeGeometry(0.16, 0.36, 5), 0xff7a30], ['the moon', new THREE.SphereGeometry(0.17, 10, 8), 0xd8e0ff], ['the diamond', new THREE.OctahedronGeometry(0.2), 0x6ad8ff], ['the ring', new THREE.TorusGeometry(0.15, 0.05, 6, 14), 0xffd060], ['the leaf', new THREE.TetrahedronGeometry(0.2), 0x7aff6a]];
            const n = Math.min(SIGNS.length, Math.max(3, P.count ?? 4)), r = freeRoom(), order = [...Array(n).keys()].sort(() => rng() - 0.5);
            const stones = [];
            for (let k = 0; k < n; k++) {
                const a = (k / n) * Math.PI * 2, x = wx(r.cx) + Math.cos(a) * Math.min(r.w, r.h) * C * 0.28, z = wz(r.cy) + Math.sin(a) * Math.min(r.w, r.h) * C * 0.28;
                const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 0.45), stoneM); pillar.position.set(x, 0.55, z); pillar.castShadow = true; scene.add(pillar);
                const mat = new THREE.MeshStandardMaterial({ color: SIGNS[k][2], emissive: SIGNS[k][2], emissiveIntensity: 0.25, flatShading: true });
                const sign = new THREE.Mesh(SIGNS[k][1], mat); sign.position.set(x, 1.4, z); scene.add(sign);
                colliders.push({ x, z, r: 0.35, kind: 'wall', y0: -1, y1: 1.2 });
                stones.push({ x, z, mat, sign });
            }
            let step = 0, solved = false;
            const reset = () => { step = 0; for (const S of stones) S.mat.emissiveIntensity = 0.25; };
            stones.forEach((S, k) => map.stations.push({ mode: 'rune', pos: new THREE.Vector3(S.x, 0, S.z + 0.7), onUse: ({ hud }) => {
                if (solved) { hud?.message?.('The rune hums, content.'); return; }
                if (order[step] !== k) { reset(); hud?.message?.('The runes go dark. Begin again.'); return; }
                S.mat.emissiveIntensity = 2.2; step++;
                if (step < n) { hud?.message?.(`${SIGNS[k][0][0].toUpperCase()}${SIGNS[k][0].slice(1)} answers.`); return; }
                solved = true;   // the reward: a slab grinds aside — a hidden chest
                const cx = wx(r.cx), cz = wz(r.cy);
                buildChest(scene, cx, 0, cz, 0); colliders.push({ x: cx, z: cz, r: 0.55, kind: 'wall', y0: -1, y1: 1 });
                map.stations.push({ mode: 'chest', key: `${def.id}_runes`, title: 'A hidden chest', seed: P.reward ?? ['health_potion', 'mana_potion'], pos: new THREE.Vector3(cx, 0, cz + 0.9) });
                hud?.banner?.('The runes blaze together — a slab grinds aside.');
            } }));
            const names = order.map(k => SIGNS[k][0]);
            map.stations.push({ mode: 'sign', text: `A tablet among the stones: "Wake them as the keepers did — first ${names[0]}, then ${names.slice(1, -1).join(', then ')}${n > 2 ? ', and last ' : ' and '}${names.at(-1)}."`, pos: new THREE.Vector3(wx(r.x), 0, wz(r.y)) });
            puzzleUpdates.push(t => { for (const S of stones) { S.sign.rotation.y = t * 0.8; S.sign.position.y = 1.4 + Math.sin(t * 2 + S.x) * 0.04; } });
        }
    }
    // (2026-12-05, autonomous run 2 — TODO §10 "more puzzle kinds") three more:
    //   { type: 'plates', count, reward }: pressure plates in a room; each sinks under you and rises again after a while
    //     (P.hold s); every plate down at once and a slab grinds aside — a hidden chest. Run them in the right order.
    //   { type: 'braziers', count, reward }: cold braziers round a room; light each (use it); each burns P.burn s, then
    //     gutters out; all burning together and the hidden chest opens.
    //   { type: 'shifting', count }: stone blocks across the corridors that rise and sink on a beat, in two groups out of
    //     step (a moving-wall maze): wait for yours to sink, then go.
    const hiddenChest = (r, key, reward, msg, ctx) => {
        const cx = wx(r.cx), cz = wz(r.cy);
        buildChest(scene, cx, 0, cz, 0); colliders.push({ x: cx, z: cz, r: 0.55, kind: 'wall', y0: -1, y1: 1 });
        map.stations.push({ mode: 'chest', key, title: 'A hidden chest', seed: reward ?? ['health_potion', 'mana_potion'], pos: new THREE.Vector3(cx, 0, cz + 0.9) });
        (ctx?.banner ?? ctx?.message)?.(msg);
    };
    for (const P of def.puzzles ?? []) {
        if (P.type === 'plates') {
            const r = freeRoom(), n = Math.max(2, Math.min(5, P.count ?? 3)), hold = P.hold ?? 6, plates = [];
            const plateM = () => new THREE.MeshStandardMaterial({ color: 0x8a8478, emissive: 0xc8a050, emissiveIntensity: 0, flatShading: true });
            for (let k = 0; k < n; k++) {
                const a = (k / n) * Math.PI * 2 + 0.4, R0 = Math.min(r.w, r.h) * C * 0.32, x = wx(r.cx) + Math.cos(a) * R0, z = wz(r.cy) + Math.sin(a) * R0;
                const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 1.1), plateM()); m.position.set(x, 0.06, z); m.receiveShadow = true; scene.add(m);
                const rim = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 1.3), stoneM); rim.position.set(x, 0.02, z); scene.add(rim);
                plates.push({ x, z, m, t: 0 });
            }
            let solved = false;
            map.stations.push({ mode: 'sign', text: `Worn into the floor by many feet: "The stones remember weight, but not for long. Press them all, and be quick about it — ${n} of them, ${hold} heartbeats each."`, pos: new THREE.Vector3(wx(r.x), 0, wz(r.y)) });
            puzzleUpdates.push((t, dt, ctx) => {
                const me = ctx?.player?.pos;
                for (const pl of plates) {
                    if (me && Math.abs(me.x - pl.x) < 0.6 && Math.abs(me.z - pl.z) < 0.6) { if (pl.t <= 0) ctx?.message?.('A plate sinks with a click.'); pl.t = hold; }
                    else if (pl.t > 0 && !solved) pl.t -= dt;
                    const down = solved || pl.t > 0;
                    pl.m.position.y = down ? 0.0 : 0.06; pl.m.material.emissiveIntensity = down ? 0.6 + (solved ? 0.6 : Math.max(0, pl.t / hold) * 0.4) : 0;
                }
                if (!solved && plates.every(pl => pl.t > 0)) { solved = true; hiddenChest(r, `${def.id}_plates`, P.reward, 'Every plate holds — a slab grinds aside.', ctx); }
            });
        }
        if (P.type === 'braziers') {
            const r = freeRoom(), n = Math.max(2, Math.min(6, P.count ?? 4)), burn = P.burn ?? 20, bz = [];
            for (let k = 0; k < n; k++) {
                const a = (k / n) * Math.PI * 2, R0 = Math.min(r.w, r.h) * C * 0.34, x = wx(r.cx) + Math.cos(a) * R0, z = wz(r.cy) + Math.sin(a) * R0;
                const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.18, 0.35, 8), iron); bowl.position.set(x, 1.0, z); scene.add(bowl);
                const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.85, 6), iron); leg.position.set(x, 0.42, z); scene.add(leg);
                const fire = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.55, 6), new THREE.MeshBasicMaterial({ color: 0xffa040, toneMapped: false, transparent: true, opacity: 0.9 })); fire.position.set(x, 1.45, z); fire.visible = false; scene.add(fire);
                colliders.push({ x, z, r: 0.4, kind: 'wall', y0: -1, y1: 1.2 });
                const B = { x, z, fire, t: 0 }; bz.push(B);
                map.stations.push({ mode: 'brazier', pos: new THREE.Vector3(x, 0, z + 0.75), onUse: ({ hud }) => {
                    if (solved) { hud?.message?.('It burns on, steady.'); return; }
                    B.t = burn; B.fire.visible = true; hud?.message?.(`The brazier catches — ${bz.filter(q => q.t > 0).length} of ${n} burning.`);
                    if (bz.every(q => q.t > 0)) { solved = true; hiddenChest(r, `${def.id}_braziers`, P.reward, 'All the fires burn together — a slab grinds aside.', { banner: hud?.banner?.bind(hud), message: hud?.message?.bind(hud) }); }
                } });
            }
            let solved = false;
            map.stations.push({ mode: 'sign', text: `Soot-black letters over the door: "Light the watch-fires, all ${n}, before the first one dies. They never burned long — the oil is thin."`, pos: new THREE.Vector3(wx(r.x), 0, wz(r.y)) });
            puzzleUpdates.push((t, dt, ctx) => {
                for (const B of bz) {
                    if (!solved && B.t > 0 && (B.t -= dt) <= 0) { B.fire.visible = false; ctx?.message?.('A brazier gutters out.'); }
                    if (B.fire.visible) { B.fire.scale.set(1, 0.85 + Math.sin(t * 11 + B.x) * 0.15, 1); B.fire.material.opacity = solved ? 0.95 : 0.5 + 0.45 * Math.min(1, B.t / burn); }
                }
            });
        }
        if (P.type === 'shifting') {
            // corridor cells (not in a room, floor both ways along one axis): every few, a block — groups A and B out of step
            const cells = [];
            for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
                if (!grid[j][i] || rooms.some(r => i >= r.x - 1 && i <= r.x + r.w && j >= r.y - 1 && j <= r.y + r.h)) continue;
                const ew = grid[j][i - 1] && grid[j][i + 1] && !grid[j - 1][i] && !grid[j + 1][i], ns = grid[j - 1][i] && grid[j + 1][i] && !grid[j][i - 1] && !grid[j][i + 1];
                if ((ew || ns) && (i * 31 + j * 17) % 5 === 0) cells.push([i, j]);
            }
            const pick = cells.sort(() => rng() - 0.5).slice(0, P.count ?? 10), blockM = flat(0x7a7470), runeM = new THREE.MeshBasicMaterial({ color: 0x8ab0ff, toneMapped: false });
            const blocks = pick.map(([i, j], k) => {
                const m = new THREE.Mesh(new THREE.BoxGeometry(C * 0.98, H * 0.8, C * 0.98), blockM); m.position.set(wx(i), -H * 0.4, wz(j)); m.castShadow = true; scene.add(m);
                const rn = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, C), runeM); rn.position.y = H * 0.4 - 0.01; rn.scale.set(1, 0.1, 1); m.add(rn);
                return { m, c: { x: wx(i), z: wz(j), r: C * 0.55, kind: 'wall', y0: -1, y1: H }, g: k % 2, up: false };
            });
            const PERIOD = P.period ?? 7;
            puzzleUpdates.push((t, dt, ctx) => {
                for (const B of blocks) {
                    const ph = ((t / PERIOD) + B.g * 0.5) % 1, want = ph < 0.5;   // up for half the beat, its partner the other half
                    const target = want ? H * 0.4 : -H * 0.4 - 0.05;
                    B.m.position.y += (target - B.m.position.y) * Math.min(1, dt * 3);
                    const isUp = B.m.position.y > -H * 0.1;
                    if (isUp !== B.up) {
                        B.up = isUp;
                        if (isUp) { colliders.push(B.c); const me = ctx?.player?.pos; if (me && Math.hypot(me.x - B.c.x, me.z - B.c.z) < C * 0.6) { me.x += (me.x >= B.c.x ? 1 : -1) * 0.01; } }   // (it rises: map.resolve pushes you out of it)
                        else { const ix = colliders.indexOf(B.c); if (ix >= 0) colliders.splice(ix, 1); }
                    }
                }
            });
            if (blocks.length) map.stations.push({ mode: 'sign', text: '"The halls breathe," says a line cut by the door. "Wait for the stone to bow, then pass."', pos: new THREE.Vector3(wx(entry.x) + 1.2, 0, wz(entry.y)) });
        }
    }
    map.nav = createNav({ colliders, passable: map.passable, half, cell: 1 });
    for (const h of map.hittables) if (h.root) h.root.userData.dynamic = true;
    map.update = (t, dt, ctx) => {
        for (const h of map.hittables) h.update(dt, ctx);
        for (const L of lights) L.l.intensity = (L.base ?? 16) * (1 + Math.sin(t * 9 + L.seed) * 0.08 + Math.sin(t * 23 + L.seed * 2) * 0.05);
        for (const fn of puzzleUpdates) fn(t, dt, ctx);
        if (downT && !downT.to && bossBeast && !bossBeast.alive) { downT.to = downT._to; downT.label = def.down.label; ctx.message?.(`${def.boss.name} is dead. The way down is open.`); }
        glow.material.opacity = 0.25 + Math.sin(t * 2) * 0.1;
    };
    map.mapInfo.landmarks.push({ name: def.exit.label.split(' — ')[0], x: ex, z: ez, icon: 'exit' }, ...(def.boss ? [{ name: def.boss.name, x: bx, z: bz, icon: 'den' }] : []), ...(downT ? [{ name: 'The way down', x: downT.x, z: downT.z, icon: 'door' }] : []));
    map.layout = { rooms, entry, boss };   // tests and the chart
    return map;
}
