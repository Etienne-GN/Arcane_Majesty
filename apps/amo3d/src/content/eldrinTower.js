// Interior map: Eldrin's Tower (rebuilt 2026-12-27, docs/3d/places/GLADE_SHOWCASE.md; the book, chapters 1, 22, 23) — the
// size it has outside (the user: "the interior seems too big for the actual tower"): the Hall (y 0) in the shaft's foot with
// the kitchen beside it in the cottage, the Study (+5), the Bedchamber (+10) behind the gallery; ladders through hatches, no
// stair. The Cellar (y −5) lies under the hill and may be wide.
// Floors above the player are cut away so the camera sees in; walls render back-faces only, and what stands along the wall
// on the camera's side hides, so the near side never blocks the view.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flat, mulberry32, faceShade, colliderAt, pushOut, shadows, Particles } from '../engine/lib.js';
import { buildChest } from '../game/chest.js';
import { wood, block, planked, post, leafBall } from './gladeProps.js';

const RL = [8, 4.0, 3.5, 3.5];   // each floor's inner radius (outside: 4.25 at the foot, 3–3.45 above; models: towerShape.js)
const STEP = 0.5;     // how high a foot can step up
const LEVELS = [
    { y: -5, name: 'The Cellar' },
    { y: 0, name: 'The Hall' },
    { y: 5, name: 'The Study' },
    { y: 10, name: 'The Bedchamber' },   // (2026-11-28, the user: a floor was missing — Eldrin's bedroom)
];
// The kitchen: the cottage on the tower's left, through an arch in the hall's north wall.
const K = { x0: -2.3, x1: 2.9, z0: -8.3, z1: -4.3 }, ARCH = 1.04;
// The ladders: from floor lv up to the next, at angle a, the foot against radius r (in turn left and right on the south side,
// so a hatch never opens where the next ladder stands).
const LADDERS = [{ lv: 0, a: 2.25, r: 3.65 }, { lv: 1, a: 0.75, r: 3.15 }, { lv: 2, a: 2.25, r: 3.15 }];
// where the timber posts stand on each floor's wall, between its things
const POSTS = { 1: [0.34, 1.12, 1.88, 2.66], 2: [0.4, 2.02, 2.64, -0.6], 3: [0.42, 1.0, 1.72, 2.66, -1.12, -2.02] };

// TESTING (fighting styles): one basic item of every weapon type in packages/rules weapons.js,
// plus the off-hand shield and torch and ammo for the bow and crossbow. A string is one item, [id, qty] a stack.
const TEST_WEAPON_KIT = [
    'willow_wand', 'novice_staff', 'ash_bo', 'hunting_spear', 'crude_dagger', 'longsword', 'claymore',
    'iron_mace', 'hand_axe', 'wooden_shield', 'carved_shortbow', 'light_crossbow', 'torch',
    ['basic_arrow', 30], ['bolt', 20],
];

const levelOf = y => (y > 9.5 ? 3 : y > 4.5 ? 2 : y > -0.5 ? 1 : 0);
// Kept inside the rooms' walls: the round of its floor; on the hall's floor, the arch and the kitchen beyond it.
function confine(pos, r) {
    const lv = levelOf(pos.y), max = RL[lv] - r - 0.05, d = Math.hypot(pos.x, pos.z);
    if (lv === 1 && pos.z < -4.15) { pos.x = Math.max(K.x0 + r, Math.min(K.x1 - r, pos.x)); pos.z = Math.max(K.z0 + r, pos.z); if (Math.abs(pos.x) > ARCH - r) pos.z = Math.min(pos.z, K.z1 - r); return; }
    if (d <= max) return;
    if (lv === 1 && pos.z < -2.5 && Math.abs(pos.x) < ARCH) { pos.x = Math.max(r - ARCH, Math.min(ARCH - r, pos.x)); return; }
    pos.x *= max / d; pos.z *= max / d;
}
const Tc = { x: 0, y: 0, z: 0 };
const outside = (x, y, z, r) => { Tc.x = x; Tc.y = y; Tc.z = z; confine(Tc, r); return Math.hypot(Tc.x - x, Tc.z - z) > 0.02; };

export function createTower() {
    const scene = new THREE.Scene();
    const rng = mulberry32(4242);
    scene.background = new THREE.Color(0x0b0908);
    scene.fog = new THREE.Fog(0x0b0908, 22, 48);
    scene.add(new THREE.HemisphereLight(0xb0a090, 0x3a2c20, 0.95));

    const colliders = [], lights = [], animated = [], stations = [];
    const groups = LEVELS.map(() => { const g = new THREE.Group(); scene.add(g); return g; });
    const fx = new Particles(600);
    scene.add(fx.points);

    const addLight = (level, color, intensity, dist, x, y, z, flicker = 0, day = false) => {
        const l = new THREE.PointLight(color, intensity, dist, 1.4);
        l.position.set(x, y, z);
        scene.add(l);   // lights stay in the scene; hidden levels just go dark (no shader recompiles)
        lights.push({ light: l, level, base: intensity, flicker, day, seed: rng() * 100 });
        return l;
    };
    const solid = (level, c, h = 2) => colliders.push({ kind: 'wall', y0: LEVELS[level].y, y1: LEVELS[level].y + h, ...c });

    // ---------- everything that stands still goes into a few meshes: a floor's middle, and its wall in eight parts (hidden
    // when the camera stands behind them) ----------
    const DARK = 0x4a3220, OAK = 0x7a5634, PINE = 0x9a7448, STONE = 0x6f685d, PALE = 0x8d8578, IRON = 0x3c3c40, BRASS = 0xb8923e, STRAW = 0xd8c070, LINEN = 0xe8e0cc, WINE = 0x6a1f2e, BLUE = 0x2f4a6e, CLAY = 0xa8623c, WAX = 0xeee5cf;
    const parts = new Map(), M4 = new THREE.Matrix4(), T4 = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), BB = new THREE.Box3();
    const tint = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(hex), n = g.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g; };
    const store = (key, g) => { if (!parts.has(key)) parts.set(key, []); parts.get(key).push(g); };
    // a frame on a floor: at(x, z, turned by ry); on the wall: hang(a, how far from it), its +z to the middle
    const frame = (lv, x, z, ry = 0, y = 0, key = null) => (geo, lx = 0, ly = 0, lz = 0, rx = 0, ry2 = 0, rz = 0) => {
        const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv');
        M4.makeRotationY(ry).setPosition(x, LEVELS[lv].y + y, z); T4.compose(V.set(lx, ly, lz), Q.setFromEuler(E.set(rx, ry2, rz)), ONE); g.applyMatrix4(M4.multiply(T4));
        g.computeBoundingBox(); BB.copy(g.boundingBox).getCenter(V); const r = Math.hypot(V.x, V.z);
        store(`${lv}|${key ? key : r > RL[lv] - 1.25 && ly > 0.026 ? Math.floor((Math.atan2(V.z, V.x) + Math.PI) / (Math.PI / 4)) % 8 : 'mid'}`, g);
    };
    const wallAt = (lv, a, d) => ({ x: Math.cos(a) * (RL[lv] - d), z: Math.sin(a) * (RL[lv] - d), ry: Math.atan2(-Math.cos(a), -Math.sin(a)) });
    const hang = (lv, a, d = 0.1, y = 0) => { const w = wallAt(lv, a, d); return frame(lv, w.x, w.z, w.ry, y); };
    const box = (w, h, d, tone, o = {}) => block(w, h, d, Math.min(o.r ?? 0.035, w * 0.45, h * 0.45, d * 0.45), tone, { ny: 3, worn: 0.02, ...o });
    const rod = (r, len, tone, sides = 7) => wood({ r0: r, r1: r, len, sides, wob: 0.02, bark: tone });
    const pot = (r, h, tone) => wood({ r0: r * 0.72, r1: r, len: h, sides: 11, bev: 0.08, wob: 0.02, bark: tone });
    const book = (w, h, d) => box(w, h, d, [0x7a2a2a, 0x2a4a7a, 0x2f6a3a, 0x6a5a2a, 0x4a2a6a, 0x8a6a3a, 0x33302c, 0x9a3a2a][Math.floor(rng() * 8)], { r: 0.012, worn: 0 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb347 }), glow = new THREE.MeshBasicMaterial({ color: 0xffc070 });
    const candle = (lv, put, x, y, z, w, h = 0.16) => { put(wood({ r0: 0.035, r1: 0.03, len: h, sides: 8, wob: 0, bark: WAX }), x, y + h / 2, z); put(pot(0.08, 0.03, BRASS), x, y + 0.015, z);
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 6), flameMat); f.position.set(w.x, LEVELS[lv].y + w.y + h + 0.04, w.z); groups[lv].add(f); const k = rng() * 9; animated.push(t => { f.scale.y = 1 + Math.sin(t * 11 + k) * 0.25; }); };
    const lamp = (lv, x, y, z) => { const p = frame(lv, x, z); p(wood({ r0: 0.13, r1: 0.04, len: 0.12, sides: 8, wob: 0, bark: IRON }), 0, y + 0.2, 0); p(rod(0.11, 0.05, IRON, 8), 0, y - 0.13, 0);
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 6), glow); f.position.set(x, LEVELS[lv].y + y + 0.02, z); groups[lv].add(f); };
    const barrel = (p, x, z, s = 1) => { p(wood({ r0: 0.31 * s, r1: 0.31 * s, len: 0.92 * s, sides: 12, rings: 3, bev: 0.06, bark: OAK }), x, 0.46 * s, z); for (const y of [0.16, 0.76]) p(rod(0.335 * s, 0.05, IRON, 12), x, y * s, z); };
    const crate = (p, x, y, z, w, h, d, ry = 0) => p(planked(w, h, d, OAK, 3), x, y + h / 2, z, 0, ry, 0);
    const chair = (p, x, z, ry, tone = OAK) => { const c = Math.cos(ry), s2 = Math.sin(ry), q = (g, a, y, b, rx = 0) => p(g, x + a * c + b * s2, y, z - a * s2 + b * c, rx, ry, 0); q(box(0.46, 0.06, 0.44, tone), 0, 0.45, 0); for (const [a, b] of [[-0.19, 0.18], [0.19, 0.18]]) q(rod(0.026, 0.44, DARK, 6), a, 0.22, b); for (const a of [-0.2, 0.2]) q(rod(0.028, 0.98, DARK, 6), a, 0.49, -0.19); for (const y of [0.68, 0.88]) q(box(0.4, 0.1, 0.03, tone), 0, y, -0.19); };
    const armchair = (lv, x, z, ry, tone) => { const p = frame(lv, x, z, ry); p(box(0.8, 0.34, 0.78, tone, { r: 0.1 }), 0, 0.3, 0); p(box(0.8, 0.95, 0.22, tone, { r: 0.1 }), 0, 0.62, -0.34, -0.12); for (const s2 of [-1, 1]) { p(box(0.17, 0.32, 0.74, tone, { r: 0.08 }), s2 * 0.39, 0.55, 0.02); for (const z2 of [-0.3, 0.3]) p(rod(0.035, 0.16, DARK, 6), s2 * 0.32, 0.08, z2); } p(box(0.58, 0.12, 0.56, LINEN, { r: 0.055 }), 0, 0.5, 0.04); solid(lv, { x, z, r: 0.5 }, 0.9); };
    const rug = (lv, x, z, r, a, b, sx = 1) => { for (const [k, c, y] of [[1, a, 0.012], [0.86, b, 0.018], [0.78, a, 0.024]]) frame(lv, x, z)(tint(new THREE.CircleGeometry(r * k, 28).rotateX(-Math.PI / 2).scale(sx, 1, 1), c), 0, y, 0); };
    const wares = (p, x, y, z, i) => p(i % 3 === 0 ? pot(0.09, 0.2, CLAY) : i % 3 === 1 ? pot(0.075, 0.16, 0x7d8a86) : pot(0.1, 0.13, LINEN), x, y + (i % 3 === 0 ? 0.1 : i % 3 === 1 ? 0.08 : 0.065), z);

    // ---------- floors: flags or boards on a slab, a hatch where a ladder comes through ----------
    const stone = flat(0xffffff, { vertexColors: true, side: THREE.BackSide }), hallNorth = [];
    const hatchOf = li => { const L = LADDERS.find(l => l.lv === li - 1); return L && { ...L, x: Math.cos(L.a) * (L.r - 0.36), z: Math.sin(L.a) * (L.r - 0.36) }; };
    const HW = 0.46, inHatch = (h, x, z, m = 0) => { const dx = x - h.x, dz = z - h.z, c = Math.cos(h.a), s2 = Math.sin(h.a); return Math.abs(dx * c + dz * s2) < HW + m && Math.abs(-dx * s2 + dz * c) < HW + m; };
    const wallCols = li => (li === 0 ? [0x57524a, 0x534e46, 0x5b564c] : [0x9a8f7e, 0x958a7a, 0x9f9482, 0x988d7c]);
    LEVELS.forEach((f, li) => {
        const R = RL[li], H = hatchOf(li), shape = new THREE.Shape(); shape.absarc(0, 0, R + 0.2, 0, Math.PI * 2, false);   // (a shape's y is −z)
        if (H) { const c = Math.cos(H.a), s2 = Math.sin(H.a), p = new THREE.Path(), P = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([u, v]) => [H.x + (u * c - v * s2) * HW, -(H.z + (u * s2 + v * c) * HW)]); P.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); shape.holes.push(p); }
        const slab = tint(new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false, curveSegments: 36 }).rotateX(-Math.PI / 2), li ? 0x3a3028 : 0x2b2621); slab.translate(0, f.y - 0.33, 0); store(`${li}|floor`, slab);
        const boards = li >= 2, shades = li === 0 ? [0x5a564e, 0x4f4b43, 0x615c52, 0x4a4b40] : boards ? [0x86603c, 0x7a5533, 0x8f6841, 0x72502f] : [0x8a8274, 0x7c7569, 0x948b7b, 0x857d70];
        const w = li === 0 ? 1 : boards ? 0.36 : 0.72, l = li === 0 ? 1 : boards ? 1.6 : 0.72, tw = w - 0.03, td = l - 0.03, kitchen = li === 1;
        const inRoom = (x, z) => Math.hypot(x, z) < R || (kitchen && ((x > K.x0 && x < K.x1 && z > K.z0 && z < K.z1) || (Math.abs(x) < ARCH + 0.1 && z < 0 && z > K.z1 - 0.1)));
        const toRoom = (x, z) => { if (inRoom(x, z)) return [x, z]; const d = Math.hypot(x, z), A = [x / d * R, z / d * R], B = [Math.max(K.x0, Math.min(K.x1, x)), Math.max(K.z0, Math.min(K.z1, z))]; return kitchen && Math.hypot(B[0] - x, B[1] - z) < Math.hypot(A[0] - x, A[1] - z) ? B : A; };   /* (a tile past the wall is cut along it) */
        for (let gx = -R, n = 0; gx < R; gx += w, n++) for (let gz = (kitchen ? K.z0 : -R) - (boards ? (n * 0.7) % 1.6 : (n % 2) * w / 2); gz < R; gz += l) {
            const byHatch = H && Math.abs(gx + w / 2 - H.x) < w / 2 + 0.75 && Math.abs(gz + l / 2 - H.z) < l / 2 + 0.75, fine = c => Math.max(1, Math.round(c / (byHatch ? 0.08 : 0.4)));
            const g = new THREE.PlaneGeometry(tw, td, fine(tw), fine(td)).rotateX(-Math.PI / 2).translate(gx + w / 2, 0, gz + l / 2).toNonIndexed(), P = g.attributes.position, keep = [];
            for (let i = 0; i < P.count; i += 3) { const V3 = [0, 1, 2].map(k => [P.getX(i + k), P.getZ(i + k)]), cx = (V3[0][0] + V3[1][0] + V3[2][0]) / 3, cz = (V3[0][1] + V3[1][1] + V3[2][1]) / 3;
                if (!V3.some(v => inRoom(...v)) || (H && inHatch(H, cx, cz))) continue; for (const v of V3) keep.push(...toRoom(...v)); }
            if (!keep.length) continue; const q = new THREE.BufferGeometry(), y = f.y + rng() * 0.008, n3 = keep.length / 2; q.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: n3 }, (_, i) => [keep[i * 2], y, keep[i * 2 + 1]]).flat(), 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n3 }, () => [0, 1, 0]).flat(), 3));
            store(`${li}|floor`, tint(q, new THREE.Color(shades[Math.floor(rng() * 4)]).multiplyScalar(0.9 + rng() * 0.2).getHex()));
        }
        // the wall; the hall's in two (its north side hides while you are in the kitchen), open at the arch
        const W = new THREE.CylinderGeometry(R, R, 5, 48, 7, true).toNonIndexed(), P = W.attributes.position, A = [], B = [];
        for (let i = 0; i < P.count; i += 3) { const x = P.getX(i) + P.getX(i + 1) + P.getX(i + 2), y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3 + 2.5, z = P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2), d = Math.abs(Math.atan2(z, x) + Math.PI / 2); if (li === 1 && d < 0.262 && y < 2.86) continue; const T = li === 1 && z < 0 ? B : A; for (let k = 0; k < 3; k++) T.push(P.getX(i + k), P.getY(i + k), P.getZ(i + k)); }
        for (const T of [A, B]) { if (!T.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); const m = new THREE.Mesh(faceShade(g, wallCols(li), rng), stone); m.position.y = f.y + 2.5; m.receiveShadow = true; groups[li].add(m); if (T === B) hallNorth.push(m); }
        // skirting, a ring of beams, posts, a few stones standing proud
        const n = Math.round(R * 3.4), byArch = a => li === 1 && Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < 0.42, wd = 2 * Math.PI * R / n;
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.13; hang(li, a, 0.05)(box(wd + 0.02, 0.24, 0.2, li ? DARK : 0x4a463e, { r: 0.04 }), 0, 4.8, 0.06); if (li && !byArch(a)) hang(li, a, 0.03)(box(wd, 0.16, 0.08, li > 1 ? DARK : STONE), 0, 0.08, 0.03); }
        if (li) for (const a of POSTS[li]) { const p = hang(li, a, 0.05); p(box(0.22, 4.7, 0.2, DARK, { r: 0.04 }), 0, 2.36, 0.06); p(box(0.34, 0.26, 0.28, STONE, { r: 0.05 }), 0, 0.13, 0.08); for (const s2 of [-1, 1]) p(box(0.11, 0.7, 0.12, DARK, { r: 0.03 }), s2 * 0.26, 4.42, 0.08, 0, 0, s2 * -0.75); }
        for (let i = 0; i < R * 6; i++) { const a = rng() * Math.PI * 2, y = 0.5 + Math.floor(rng() * 9) * 0.44; if (byArch(a)) continue; hang(li, a, 0.0)(box(0.34 + rng() * 0.3, 0.3, 0.1, new THREE.Color(li ? 0x9a8f7e : 0x5a554b).multiplyScalar(0.86 + rng() * 0.2).getHex(), { r: 0.045, ny: 1 }), 0, y, 0.0); }
    });

    // ---------- the ladders, their hatches ----------
    const hatchDim = [];
    for (const L of LADDERS) {
        const c = Math.cos(L.a), s2 = Math.sin(L.a), ry = Math.atan2(-c, -s2), yA = LEVELS[L.lv].y, yB = yA + 5, at = r => ({ x: c * r, z: s2 * r }), F = at(L.r);
        const sec = `l${Math.floor((L.a + Math.PI) / (Math.PI / 4)) % 8}`, low = frame(L.lv, F.x, F.z, ry, 0, L.lv ? sec : 'mid'), up = frame(L.lv + 1, F.x, F.z, ry, 0, sec), rim = frame(L.lv + 1, F.x, F.z, ry, 0, 'mid');
        for (const s3 of [-1, 1]) { low(rod(0.045, 4.95, OAK, 7), s3 * 0.27, 2.47, 0); up(rod(0.045, 1.15, OAK, 7), s3 * 0.27, 0.55, 0); }
        for (let i = 0; i < 17; i++) low(rod(0.028, 0.56, PINE, 6), 0, 0.28 + i * 0.29, 0.0, 0, 0, Math.PI / 2); for (const y of [0.18, 0.5]) up(rod(0.028, 0.56, PINE, 6), 0, y, 0, 0, 0, Math.PI / 2);
        // the hatch: a frame let into the floor, its lid thrown back against the wall, a rail at each side
        for (const s3 of [-1, 1]) { rim(box(0.14, 0.09, 1.14, DARK, { r: 0.03 }), s3 * 0.5, 0.03, 0.36); up(rod(0.035, 1.0, DARK, 6), s3 * 0.55, 0.5, 0.86); up(rod(0.035, 1.0, DARK, 6), s3 * 0.55, 0.5, 0.0); up(rod(0.04, 0.95, OAK, 7), s3 * 0.55, 0.98, 0.43, Math.PI / 2); } for (const z of [-0.14, 0.86]) rim(box(1.14, 0.09, 0.14, DARK, { r: 0.03 }), 0, 0.03, z);
        const H = at(L.r - 0.36), dim = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92).rotateX(-Math.PI / 2).rotateY(ry), new THREE.MeshBasicMaterial({ color: L.lv ? 0x3a2412 : 0x120e0a })); dim.position.set(H.x, yB - 0.32, H.z); groups[L.lv + 1].add(dim); hatchDim.push(dim); colliders.push({ x: H.x, z: H.z, r: 0.5, kind: 'wall', y0: yB, y1: yB + 1.0 }); solid(L.lv, { ...at(L.r), r: 0.28 }, 4.9);
        const go = { ...at(L.r - 0.42), facing: Math.atan2(c, s2), yA, yB }, foot = at(L.r - 0.95), top = at(L.r - 1.28);
        stations.push({ mode: 'ladder_up', pos: new THREE.Vector3(foot.x, yA, foot.z), ladder: { ...go, up: true, to: { ...top, y: yB } } }, { mode: 'ladder_down', pos: new THREE.Vector3(top.x, yB, top.z), ladder: { ...go, up: false, to: { ...foot, y: yA } } });
    }

    // ---------- windows: narrow, deep, the hour's own light in them ----------
    const paneMat = new THREE.MeshBasicMaterial({ color: 0xdcecff }), shaftMat = new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.08, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const kitchenBits = [];   // [object, the side of the kitchen it stands on]
    const windowOn = (lv, f, y, w, h, key = null) => {   // f: on the wall, { x, z, ry }
        const p = frame(lv, f.x, f.z, f.ry, 0, key), nx = Math.sin(f.ry), nz = Math.cos(f.ry), pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paneMat); pane.position.set(f.x + nx * 0.02, LEVELS[lv].y + y + h / 2, f.z + nz * 0.02); pane.rotation.y = f.ry; groups[lv].add(pane);
        for (const s2 of [-1, 1]) p(box(0.18, h + 0.1, 0.26, STONE), s2 * (w / 2 + 0.08), y + h / 2, 0.08); p(box(w + 0.6, 0.22, 0.32, STONE), 0, y + h + 0.1, 0.1); p(box(w + 0.6, 0.12, 0.42, PALE), 0, y - 0.05, 0.14);
        p(rod(0.022, h, IRON, 5), 0, y + h / 2, 0.05); for (const k of [0.33, 0.66]) p(rod(0.018, w, IRON, 5), 0, y + h * k, 0.05, 0, 0, Math.PI / 2);
        const sh = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.85, 2.9, 4, 1, true), shaftMat), c = sh.geometry.attributes.position, C = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) C.fill(c.getY(i) > 0 ? 1 : 0, i * 3, i * 3 + 3); sh.geometry.setAttribute('color', new THREE.BufferAttribute(C, 3));
        sh.position.set(f.x + nx * 1.15, LEVELS[lv].y + y - 0.05, f.z + nz * 1.15); sh.lookAt(f.x, LEVELS[lv].y + y + h * 0.75, f.z); sh.rotateX(Math.PI / 2); groups[lv].add(sh); if (key) kitchenBits.push([pane, key], [sh, key]);
        return p;
    };
    const windowAt = (lv, a, y = 1.35, w = 0.7, h = 1.5) => windowOn(lv, wallAt(lv, a, 0.03), y, w, h);
    const hanging = (lv, a, w, h, y, c, d, e) => { const p = hang(lv, a, 0.08); p(rod(0.035, w + 0.3, DARK, 7), 0, y + h, 0.1, 0, 0, Math.PI / 2); p(box(w, h, 0.05, c, { r: 0.02, worn: 0.02 }), 0, y + h / 2, 0.08); for (const k of [0.06, 0.94]) p(box(w, 0.1, 0.055, d, { r: 0.015 }), 0, y + h * k, 0.083);
        for (const [k, r] of [[0.3, 0.3], [0.5, 0.42], [0.7, 0.3]]) p(tint(new THREE.CircleGeometry(r * w * 0.5, 4), k === 0.5 ? d : e), 0, y + h * k, 0.112); for (let i = 0; i < 7; i++) p(box(0.03, 0.16, 0.03, d, { r: 0.01 }), (i - 3) * w / 7, y - 0.07, 0.08); };

    // ================= THE HALL (y 0): the hearth and the chair before it, the old ward cut in the floor =================
    // the hearth, north-east: a wide stone mouth, its mantel an oak beam (fp: a point on its frame, in the world)
    const FP = (() => { const a = -0.62, r = 3.2; return { x: Math.cos(a) * r, z: Math.sin(a) * r, ry: Math.atan2(-Math.cos(a), -Math.sin(a)) }; })();
    const fp = (x, z) => ({ x: FP.x + x * Math.cos(FP.ry) + z * Math.sin(FP.ry), z: FP.z - x * Math.sin(FP.ry) + z * Math.cos(FP.ry) });
    { const p = frame(1, FP.x, FP.z, FP.ry);   // (+z to the middle of the room)
      for (const s2 of [-1, 1]) for (let i = 0; i < 5; i++) p(box(0.52 + (i % 2) * 0.08, 0.36, 0.95, i % 2 ? STONE : PALE, { r: 0.05, worn: 0.05 }), s2 * 1.12, 0.18 + i * 0.35, 0.05);
      p(box(3.0, 0.26, 1.15, DARK, { r: 0.05, worn: 0.04 }), 0, 1.87, 0.12); p(tint(new THREE.BoxGeometry(1.75, 1.7, 0.1), 0x14100d), 0, 0.85, -0.42); p(box(2.6, 0.1, 1.5, STONE, { r: 0.04 }), 0, 0.03, 0.35);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) p(box(0.82 - i * 0.09, 0.7, 0.85 - i * 0.05, (i + j) % 2 ? PALE : 0x7e766a, { r: 0.05, worn: 0.03 }), (j - 1) * (0.8 - i * 0.09), 2.34 + i * 0.69, -0.12);
      for (const [x, y, r] of [[-0.25, 0.16, 0.35], [0.22, 0.16, -0.3], [0, 0.3, 0.1]]) p(wood({ r0: 0.09, r1: 0.08, len: 0.95, sides: 8, bark: 0x3b2616, cut: 0x8a5a34 }), x, y, 0.05, 0, r, Math.PI / 2);
      p(rod(0.02, 1.4, IRON, 6), -0.55, 1.25, 0.15, 0, 0, Math.PI / 2 - 0.5); p(pot(0.24, 0.3, IRON), 0.0, 0.92, 0.2); for (const s2 of [-1, 1]) p(rod(0.012, 0.42, IRON, 5), s2 * 0.1, 1.24, 0.2, 0, 0, s2 * 0.45);   /* (the pot on its crane) */
      for (const [x, i] of [[-1.15, 0], [-0.85, 1], [1.05, 2]]) wares(p, x, 2.0, 0.3, i); candle(1, p, 0.65, 2.0, 0.35, { ...fp(0.65, 0.35), y: 2.0 });
      for (let i = 0; i < 9; i++) p(wood({ r0: 0.09, r1: 0.085, len: 0.55, sides: 7, bark: 0x6b4a2e, cut: 0xc39d6a }), 1.6 + (i % 3) * 0.18 - (i > 5 ? 0.02 : 0), 0.1 + Math.floor(i / 3) * 0.17, 0.05, Math.PI / 2); }
    const flames = [0, 1, 2, 3, 4].map(i => { const f = new THREE.Mesh(new THREE.ConeGeometry(0.15 - i * 0.012, 0.6, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff5a10 : 0xff9a28, transparent: true, opacity: 0.9 })), q = fp(-0.36 + i * 0.18, 0.08); f.position.set(q.x, 0.5, q.z); groups[1].add(f); return f; });
    const nearFire = fp(0, 0.2), fireIn = { x: Math.sin(FP.ry), z: Math.cos(FP.ry) };
    animated.push((t, dt) => {
        flames.forEach((f, i) => { f.scale.set(1, 0.6 + Math.abs(Math.sin(t * (7 + i) + i * 2)) * 0.6, 1); f.position.y = 0.3 + f.scale.y * 0.28; });
        if (groups[1].visible && rng() < dt * 14) fx.emit({ x: nearFire.x + (rng() - 0.5) * 0.5, y: 0.5, z: nearFire.z + (rng() - 0.5) * 0.5, vx: fireIn.x * 0.1, vy: 0.6 + rng() * 0.7, vz: fireIn.z * 0.1, life: 0.6 + rng() * 0.5, size: [0.045, 0.01], c0: [1, 0.7, 0.3, 1], c1: [1, 0.2, 0.05, 0] });
    });
    { const l = fp(0, 1.0), a = fp(-1.0, -0.1), b = fp(1.0, -0.1), w = fp(1.75, 0.1); addLight(1, 0xff9448, 17, 10, l.x, 1.1, l.z, 0.2); solid(1, { ax: a.x, az: a.z, bx: b.x, bz: b.z, r: 0.7 }, 2.6); solid(1, { x: w.x, z: w.z, r: 0.3 }, 0.6);
      const r = fp(0, 1.65); rug(1, r.x, r.z, 1.05, 0x3a2a30, 0x8a7448); }
    armchair(1, 2.3, 0.25, -2.6, 0x5a3a2a);
    { const p = frame(1, 2.95, 0.95); p(rod(0.24, 0.05, OAK, 12), 0, 0.55, 0); p(rod(0.035, 0.55, DARK), 0, 0.27, 0); p(rod(0.17, 0.04, DARK, 10), 0, 0.03, 0); p(book(0.24, 0.05, 0.17), 0.03, 0.6, 0.03, 0, 0.4); p(pot(0.045, 0.1, CLAY), -0.12, 0.63, -0.08); solid(1, { x: 2.95, z: 0.95, r: 0.24 }, 0.6); }
    // the iron door, west: blue runes down it, a stone frame, a lantern at its side; his cloak, his staff, his boots
    const runeMat = new THREE.MeshBasicMaterial({ color: 0x6ab8ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    const runes = (lv, a, d, list) => {   // [x, y, size, turn]… on the wall's frame: a stave and two strokes
        const w = wallAt(lv, a, d), G = []; for (const [x, y, k, v] of list) for (const [dx, dy, l, r] of [[0, 0, 1, 0], [0.16, 0.22, 0.5, v % 2 ? 0.8 : -0.8], [v % 3 ? 0.16 : -0.16, -0.14, 0.45, v % 3 ? -0.9 : 0.9]]) G.push(new THREE.PlaneGeometry(0.035 * k * 2.2, l * k).rotateZ(r).translate(x + dx * k, y + dy * k, 0));
        const m = new THREE.Mesh(mergeGeometries(G), runeMat); m.position.set(w.x, LEVELS[lv].y, w.z); m.rotation.y = w.ry; groups[lv].add(m); return m; };
    { const p = hang(1, Math.PI, 0.05); p(box(1.75, 2.75, 0.16, 0x4a4d54, { r: 0.04 }), 0, 1.38, 0.06); for (const y of [0.45, 1.38, 2.3]) p(box(1.75, 0.14, 0.22, 0x34363c, { r: 0.03 }), 0, y, 0.07); for (const y of [0.45, 1.38, 2.3]) for (const x of [-0.7, -0.35, 0.35, 0.7]) p(leafBall(0.035, 0x6a6e76), x, y, 0.19);
      for (const s2 of [-1, 1]) for (let i = 0; i < 4; i++) p(box(0.42 + (i % 2) * 0.08, 0.74, 0.4, i % 2 ? PALE : STONE, { r: 0.05, worn: 0.04 }), s2 * 1.12, 0.37 + i * 0.74, 0.12); p(box(2.9, 0.42, 0.46, PALE, { r: 0.06, worn: 0.03 }), 0, 3.1, 0.13); p(tint(new THREE.TorusGeometry(0.11, 0.02, 5, 12), 0x8a8e96), 0.6, 1.25, 0.22);
      runes(1, Math.PI, 0.27, [[0, 2.02, 0.26, 1], [0, 1.68, 0.2, 2], [0, 1.08, 0.2, 3], [0, 0.75, 0.26, 4]]); p(rod(0.022, 0.42, IRON, 6), 1.62, 2.3, 0.22, Math.PI / 2); p(box(1.5, 0.03, 0.75, 0x6a5a3a, { r: 0.012 }), 0, 0.02, 0.75); }
    { const w = wallAt(1, -2.66, 0.32); lamp(1, w.x, 2.02, w.z); addLight(1, 0xffb066, 6, 6, w.x + 0.5, 2.1, w.z + 0.3, 0.1); }
    { const p = hang(1, -2.3, 0.1); p(box(1.5, 0.14, 0.06, DARK), 0, 1.85, 0.03); for (const x of [-0.5, 0, 0.5]) p(rod(0.02, 0.16, OAK, 5), x, 1.86, 0.12, Math.PI / 2 - 0.3); p(box(0.42, 1.2, 0.16, 0xa8161e, { r: 0.07, worn: 0.1, taper: -0.22, ny: 5 }), -0.5, 1.22, 0.16); p(box(0.36, 0.14, 0.2, BRASS, { r: 0.05 }), -0.5, 1.8, 0.17); p(box(0.3, 0.42, 0.16, 0x7a5a38, { r: 0.07, worn: 0.08 }), 0.0, 1.52, 0.17);
      p(box(1.3, 0.07, 0.38, OAK, { r: 0.03 }), 0, 0.44, 0.3); for (const x of [-0.52, 0.52]) p(box(0.08, 0.42, 0.32, DARK), x, 0.21, 0.3); for (const x of [-0.25, -0.05]) { p(box(0.12, 0.26, 0.14, 0x3a2a1c, { r: 0.045 }), x, 0.15, 0.26); p(box(0.12, 0.09, 0.28, 0x3a2a1c, { r: 0.04 }), x, 0.05, 0.33); }
      p(rod(0.026, 1.9, 0x8a6a44, 7), 0.92, 0.95, 0.12, -0.08, 0, 0.05); p(tint(new THREE.OctahedronGeometry(0.09), 0x9ad8e8), 0.87, 1.96, 0.04); const k = wallAt(1, -2.3, 0.4); solid(1, { x: k.x, z: k.z, r: 0.42 }, 0.6); }
    // the old ward-lines, worn into the flags at the middle of the hall (the story's last chapter stands here)
    const SANCTUM = { x: -0.5, z: 0.55 };
    { const G = [new THREE.RingGeometry(1.0, 1.045, 44), new THREE.RingGeometry(0.72, 0.74, 36)]; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; G.push(new THREE.PlaneGeometry(0.028, 1.247).rotateZ(a + Math.PI / 6).translate(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0)); }
      const m = new THREE.Mesh(mergeGeometries(G.map(g => g.toNonIndexed())).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3d4a58, transparent: true, opacity: 0.55, depthWrite: false })); m.position.set(SANCTUM.x, 0.016, SANCTUM.z); groups[1].add(m); }
    // his chest, south, under a window; a barrel in the corner; a hanging over the woodpile
    const CH = { x: 0.2, z: 3.25 };
    buildChest(groups[1], CH.x, 0, CH.z, Math.PI); solid(1, { x: CH.x, z: CH.z, r: 0.55 }, 0.9); windowAt(1, 1.5, 1.6);
    { const p = frame(1, 0, 0); barrel(p, -1.0, 3.3, 0.85); solid(1, { x: -1.0, z: 3.3, r: 0.32 }, 0.9); }
    hanging(1, 0.06, 0.95, 1.8, 1.9, 0x6a1f2e, 0xb8923e, 0x8a3a3a);
    // the arch to the kitchen: dressed stones up both sides and over
    { const p = frame(1, 0, -4.12, 0, 0, 'arch'); for (const s2 of [-1, 1]) for (let i = 0; i < 4; i++) p(box(0.36 + (i % 2) * 0.08, 0.56, 0.62, i % 2 ? PALE : STONE, { r: 0.05, worn: 0.04 }), s2 * (ARCH + 0.12), 0.28 + i * 0.56, 0); for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * Math.PI; p(box(0.42, 0.4, 0.6, i % 2 ? STONE : PALE, { r: 0.05, worn: 0.03 }), Math.cos(a) * (ARCH + 0.12), 2.16 + Math.sin(a) * 0.62, 0, 0, 0, a - Math.PI / 2); } }

    // ================= THE KITCHEN (the cottage): the long bench under its window, the table, stores =================
    const kFrame = (side, x, z, ry) => frame(1, x, z, ry, 0, `k${side}`), kN = kFrame('N', 0, K.z0, 0), kC = kFrame('N', -0.95, K.z0, 0), kE = kFrame('E', K.x1, -6.1, -Math.PI / 2), kW = kFrame('W', K.x0, -6.3, Math.PI / 2);
    {   /* its walls (seen from inside only), a stone foot, plaster above, timber */
        const wallPiece = (side, w, h, x, y, z, ry) => { const g = faceShade(new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / 0.55)), Math.max(1, Math.round(h / 0.5))), [0xb0a48c, 0xaca088, 0xb4a890], rng); g.deleteAttribute('uv'); g.rotateY(ry).translate(x, y, z); store(`1|k${side}`, g); };
        const cx = (K.x0 + K.x1) / 2, cz = (K.z0 + K.z1) / 2, W = K.x1 - K.x0, D = K.z1 - K.z0, h = 3.3;
        wallPiece('N', W, h, cx, h / 2, K.z0, 0); wallPiece('W', D, h, K.x0, h / 2, cz, Math.PI / 2); wallPiece('E', D, h, K.x1, h / 2, cz, -Math.PI / 2);
        for (const [a, b] of [[K.x0, -ARCH - 0.1], [ARCH + 0.1, K.x1]]) wallPiece('S', b - a, h, (a + b) / 2, h / 2, K.z1, Math.PI); wallPiece('S', 2 * ARCH + 0.2, h - 2.7, 0, (h + 2.7) / 2, K.z1, Math.PI);
        const slab = tint(new THREE.BoxGeometry(W + 0.3, 0.3, D + 0.9), 0x2b2621); slab.translate(cx, -0.185, cz + 0.3); store('1|kF', slab);
        for (const [side, len, x, z, ry] of [['N', W, cx, K.z0, 0], ['W', D, K.x0, cz, Math.PI / 2], ['E', D, K.x1, cz, -Math.PI / 2]]) { const p = kFrame(side, x, z, ry); for (const [y, t] of [[0.09, 0.18], [h - 0.1, 0.22]]) p(box(len, t, 0.14, DARK, { r: 0.03 }), 0, y, 0.05); for (const s2 of [-1, 1]) p(box(0.2, h, 0.2, DARK, { r: 0.04 }), s2 * (len / 2 - 0.1), h / 2, 0.08); }
    }
    windowOn(1, { x: 0.45, z: K.z0, ry: 0 }, 1.5, 0.8, 0.95, 'kN'); windowOn(1, { x: K.x0, z: -5.45, ry: Math.PI / 2 }, 1.25, 1.0, 1.2, 'kW');
    { kC(box(2.5, 0.09, 0.68, PINE, { r: 0.03 }), 0, 0.88, 0.62); for (const [x, z] of [[-1.1, 0.4], [1.1, 0.4], [-1.1, 0.85], [1.1, 0.85]]) kC(rod(0.05, 0.86, DARK), x, 0.43, z); kC(box(2.2, 0.05, 0.5, OAK), 0, 0.3, 0.62);
      kC(box(0.5, 0.04, 0.32, OAK, { r: 0.015 }), -0.3, 0.95, 0.66, 0, 0.2); kC(leafBall(0.12, 0xb87a3a).scale(1.35, 0.75, 1), -0.33, 1.03, 0.64); kC(box(0.28, 0.012, 0.035, 0xa8acb0, { r: 0.004, worn: 0 }), -0.05, 0.985, 0.7, 0, 0.5);
      kC(leafBall(0.11, 0x7ab04a), 0.35, 1.02, 0.6); for (const [x, z] of [[0.62, 0.55], [0.72, 0.68], [0.58, 0.72]]) kC(leafBall(0.055, 0xc4682a), x, 0.97, z); kC(pot(0.13, 0.2, CLAY), 0.98, 1.02, 0.55); for (const [x, i] of [[-0.9, 0], [-0.65, 1], [-0.45, 2]]) wares(kC, x, 0.93, 0.42, i);
      for (let i = 0; i < 3; i++) kC(pot(0.17, 0.26, i === 1 ? CLAY : 0x7d8a86), -0.7 + i * 0.5, 0.46, 0.62); }
    solid(1, { ax: -1.9, az: K.z0 + 0.62, bx: 0.0, bz: K.z0 + 0.62, r: 0.36 }, 0.95);
    for (let i = 0; i < 6; i++) kN(leafBall(0.13, [0x6a8a4a, 0x8a7a4a, 0x7a5a7a][i % 3]).scale(0.75, 1.7, 0.75), -1.9 + i * 0.42, 2.5 + (i % 2) * 0.1, 0.55); kN(rod(0.03, 5.0, DARK, 6), 0.3, 2.78, 0.55, 0, 0, Math.PI / 2);
    for (const [p, x, n] of [[kE, 0.0, 0], [kN, 1.85, 1]]) for (const y of [1.55, 2.05]) { p(box(1.3, 0.05, 0.28, DARK, { r: 0.02 }), x, y, 0.16); for (let i = 0; i < 5; i++) wares(p, x - 0.46 + i * 0.23, y + 0.025, 0.18, i + n + (y > 2 ? 1 : 0)); }
    for (let i = 0; i < 3; i++) { kE(tint(new THREE.CylinderGeometry(0.12 - i * 0.02, 0.11 - i * 0.02, 0.05, 12), 0x8a5a34).rotateX(Math.PI / 2), -0.4 + i * 0.36, 1.2, 0.1); kE(rod(0.012, 0.22, IRON, 5), -0.4 + i * 0.36, 1.4, 0.1); }
    { const p = kFrame('N', 1.85, K.z0 + 0.32, 0); p(box(1.5, 0.95, 0.5, OAK, { r: 0.04 }), 0, 0.5, 0); for (const s2 of [-1, 1]) { p(box(0.64, 0.7, 0.04, PINE, { r: 0.02 }), s2 * 0.35, 0.48, 0.26); p(leafBall(0.03, BRASS), s2 * 0.08, 0.5, 0.3); } p(box(1.6, 0.07, 0.58, DARK, { r: 0.025 }), 0, 1.0, 0); p(pot(0.2, 0.12, CLAY), -0.35, 1.09, 0); p(pot(0.1, 0.3, 0x7d8a86), 0.15, 1.18, -0.05); p(leafBall(0.13, 0xb8a04a), 0.15, 1.42, -0.05); p(leafBall(0.1, 0xd8c050), 0.25, 1.5, 0.02); p(box(0.36, 0.2, 0.26, DARK, { r: 0.04 }), 0.55, 1.13, 0); solid(1, { ax: 1.35, az: K.z0 + 0.32, bx: 2.35, bz: K.z0 + 0.32, r: 0.3 }, 1.1); }
    { const p = frame(1, 0, 0, 0, 0, 'kW'); barrel(p, -1.9, -6.9, 0.85); barrel(p, -1.92, -4.75, 0.8); p(box(0.5, 0.6, 0.42, 0xb8a27a, { r: 0.17, worn: 0.1 }), -1.9, 0.3, -6.2); solid(1, { ax: -1.9, az: -6.9, bx: -1.9, bz: -6.2, r: 0.3 }, 0.9); solid(1, { x: -1.92, z: -4.75, r: 0.3 }, 0.9); }
    { const TB = { x: 1.55, z: -5.95 }, p = frame(1, TB.x, TB.z, Math.PI / 2, 0, 'kM'); p(box(1.8, 0.1, 1.0, OAK, { r: 0.04 }), 0, 0.77, 0); for (const s2 of [-1, 1]) { p(box(0.14, 0.72, 0.6, DARK), s2 * 0.62, 0.36, 0); p(box(0.2, 0.08, 0.85, DARK), s2 * 0.62, 0.04, 0); } p(rod(0.045, 1.24, DARK), 0, 0.3, 0, 0, 0, Math.PI / 2);
      p(pot(0.15, 0.035, LINEN), -0.55, 0.84, 0.25); p(leafBall(0.09, 0xb87a3a).scale(1.3, 0.8, 1), -0.52, 0.89, 0.25); p(pot(0.05, 0.12, CLAY), -0.25, 0.88, 0.15); p(pot(0.09, 0.24, 0x7d8a86), 0.05, 0.94, -0.15);
      p(pot(0.17, 0.09, OAK), 0.5, 0.87, 0.1); for (const [x, z, c] of [[0.45, 0.06, 0xa83a2a], [0.56, 0.12, 0xb84a2a], [0.48, 0.17, 0x9aa03a]]) p(leafBall(0.055, c), x, 0.93, z);
      candle(1, p, 0.15, 0.82, 0.22, { x: TB.x + 0.22, y: 0.82, z: TB.z - 0.15 }); chair(p, -0.3, -0.92, 0); chair(p, 0.3, 0.92, Math.PI);
      solid(1, { ax: TB.x, az: TB.z - 0.45, bx: TB.x, bz: TB.z + 0.45, r: 0.5 }, 0.9); solid(1, { x: TB.x - 0.92, z: TB.z + 0.3, r: 0.22 }, 0.9); solid(1, { x: TB.x + 0.92, z: TB.z - 0.3, r: 0.22 }, 0.9); addLight(1, 0xffc27a, 9, 7, TB.x - 0.3, 1.7, TB.z, 0.12); }

    // ================= THE STUDY (y 5): the desk like a spine of stone, his journals, the map in violet ink, the eastern window =================
    const DK = { x: -1.0, z: -1.15 };   // (the story lays its cores, its journal and its letter on it: content/prologue.js, map.desk)
    { const p = frame(2, DK.x, DK.z); p(box(2.5, 0.16, 1.15, PALE, { r: 0.05, worn: 0.03 }), 0, 0.78, 0); for (const s2 of [-1, 1]) { p(box(0.42, 0.72, 0.85, STONE, { r: 0.07, worn: 0.05 }), s2 * 0.85, 0.36, 0); p(box(0.54, 0.1, 0.98, STONE, { r: 0.04 }), s2 * 0.85, 0.05, 0); }
      for (let i = 0; i < 7; i++) p(box(0.52, 0.012, 0.03, 0x4f4a42, { r: 0.004, worn: 0 }), -0.8, 0.864, -0.36 + i * 0.12);   /* (the cores' slots) */
      p(pot(0.045, 0.08, 0x2a2622), 0.3, 0.9, -0.35); p(rod(0.006, 0.24, LINEN, 4), 0.32, 1.02, -0.36, 0.2, 0, -0.3); p(box(0.3, 0.012, 0.4, LINEN, { r: 0.004, worn: 0 }), 0.12, 0.866, -0.1, 0, 0.12); for (const [y, r] of [[0.89, 0.1], [0.94, -0.15], [0.99, 0.3]]) p(book(0.24, 0.05, 0.32), 1.02, y, -0.3, 0, r);
      chair(p, 0.1, 1.05, Math.PI); solid(2, { ax: DK.x - 0.95, az: DK.z, bx: DK.x + 0.95, bz: DK.z, r: 0.6 }, 1.0); solid(2, { x: DK.x + 0.1, z: DK.z + 1.05, r: 0.24 }, 0.9); }
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 2), new THREE.MeshStandardMaterial({ color: 0xb59aff, emissive: 0x7a4dff, emissiveIntensity: 2.2, transparent: true, opacity: 0.9 })); groups[2].add(orb);
    { const p = frame(2, DK.x + 0.98, DK.z + 0.3); p(pot(0.12, 0.06, BRASS), 0, 0.89, 0); animated.push(t => { orb.position.set(DK.x + 0.98, 5 + 1.16 + Math.sin(t * 2) * 0.03, DK.z + 0.3); orb.rotation.y = t; }); }
    addLight(2, 0xffc890, 9, 8, DK.x + 0.2, 5 + 2.0, DK.z + 0.5, 0.08);
    // shelves round the north: his journals, one of them swept too clean
    for (const [i, a] of [-2.7, -2.12, -1.54, -0.96].entries()) {
        const p = hang(2, a, 0.32); p(box(1.7, 2.6, 0.06, DARK, { r: 0.02 }), 0, 1.3, -0.2); for (const s2 of [-1, 1]) p(box(0.09, 2.7, 0.42, OAK, { r: 0.03 }), s2 * 0.84, 1.35, 0); p(box(1.85, 0.12, 0.5, OAK, { r: 0.03 }), 0, 2.72, 0.01);
        for (const y of [0.1, 0.66, 1.22, 1.78, 2.3]) { p(box(1.62, 0.05, 0.38, OAK, { r: 0.015 }), 0, y, 0); if (y > 2) { if (i % 2) for (let k = 0; k < 4; k++) p(rod(0.04, 0.34, LINEN, 7), -0.45 + k * 0.1, y + 0.07 + (k % 2) * 0.06, 0, Math.PI / 2); else wares(p, 0.4, y + 0.025, 0, i); continue; }
            if (i === 1 && y > 1.2 && y < 1.3) continue;   /* (the clean shelf) */
            for (let x = -0.74; x < 0.7;) { const w = 0.05 + rng() * 0.06, h = 0.28 + rng() * 0.16; if (rng() < 0.09) { x += 0.14; continue; } p(book(w, h, 0.27), x + w / 2, y + 0.025 + h / 2, 0.02, 0, 0, rng() < 0.08 ? 0.14 : 0); x += w + 0.008; } }
        const k = wallAt(2, a, 0.3); solid(2, { x: k.x, z: k.z, r: 0.75 }, 2.6);
    }
    windowAt(2, Math.PI, 1.5, 0.6, 1.4);
    { const p = hang(2, 1.5, 0.12); p(box(2.7, 1.8, 0.04, 0xd8c8a0, { r: 0.015, worn: 0.01 }), 0, 1.95, 0.02); for (const y of [1.03, 2.87]) p(rod(0.05, 2.95, DARK, 8), 0, y, 0.05, 0, 0, Math.PI / 2);
      const ink = new THREE.MeshBasicMaterial({ color: 0x7a3ac8 }), G = [], line = (L, th = 0.018) => { for (let i = 0; i + 1 < L.length; i++) { const [a, b] = L[i], [c, d] = L[i + 1], l = Math.hypot(c - a, d - b); G.push(new THREE.PlaneGeometry(l + th, th).rotateZ(Math.atan2(d - b, c - a)).translate((a + c) / 2, (b + d) / 2, 0)); } };
      line([[-1.2, 0.62], [-0.7, 0.72], [0.1, 0.66], [0.75, 0.72], [1.12, 0.5], [1.05, 0.2], [1.18, -0.05], [1.0, -0.35], [0.6, -0.5], [0.25, -0.46], [-0.1, -0.62], [-0.55, -0.6], [-0.9, -0.72], [-1.22, -0.62]]); line([[-0.62, 0.05], [-0.45, 0.16], [-0.25, 0.1], [-0.22, -0.06], [-0.42, -0.14], [-0.6, -0.08], [-0.62, 0.05]], 0.014); line([[-0.24, 0.05], [0.1, 0.12], [0.38, 0.28], [0.62, 0.2], [1.08, 0.18]], 0.012);
      for (const [x, y] of [[-0.95, 0.45], [-0.8, 0.52], [-0.68, 0.42], [0.3, 0.5], [0.45, 0.58], [0.72, 0.5], [0.85, 0.42], [0.95, 0.52], [0.15, -0.1], [0.3, -0.14]]) line([[x - 0.06, y - 0.05], [x, y + 0.06], [x + 0.06, y - 0.05]], 0.012); line([[0.72, 0.34], [0.72, 0.44], [0.78, 0.44], [0.78, 0.34]], 0.012);
      line([[-1.05, -0.35], [-1.05, -0.1]], 0.01); line([[-1.17, -0.22], [-0.93, -0.22]], 0.01);
      const w = wallAt(2, 1.5, 0.165), m = new THREE.Mesh(mergeGeometries(G), ink); m.position.set(w.x, 5 + 1.95, w.z); m.rotation.y = w.ry; groups[2].add(m); }
    // the eastern window, wide, with his telescope at it; a chair to read in, a globe, scrolls, the shelves' ladder
    windowAt(2, 0, 1.0, 1.2, 2.1);
    { const T = { x: 2.3, z: -0.95 }, p = frame(2, T.x, T.z, 0, 0, 'mid'); for (const a of [0, 2.1, 4.2]) { const g = rod(0.025, 1.35, DARK, 6); g.rotateZ(0.2).rotateY(-a); p(g, Math.cos(a) * 0.13, 0.64, Math.sin(a) * 0.13); } p(wood({ r0: 0.05, r1: 0.085, len: 1.15, sides: 12, wob: 0, bark: BRASS }), 0.1, 1.5, 0.05, 0.25, 0, -1.05); solid(2, { x: T.x, z: T.z, r: 0.34 }, 1.6); }
    addLight(2, 0xcfe0ff, 9, 9, 2.2, 5 + 2.6, 0, 0, true);
    armchair(2, 0.25, 2.5, Math.PI + 0.25, 0x3a4a3a); { const p = frame(2, -0.65, 2.65); p(rod(0.22, 0.05, OAK, 12), 0, 0.55, 0); p(rod(0.035, 0.55, DARK), 0, 0.27, 0); p(rod(0.17, 0.04, DARK, 10), 0, 0.03, 0); for (const [y, r] of [[0.6, 0.2], [0.65, -0.3]]) p(book(0.2, 0.05, 0.26), 0, y, 0, 0, r); solid(2, { x: -0.65, z: 2.65, r: 0.24 }, 0.6); }
    { const p = frame(2, -2.55, 0.85, 0, 0, 'mid'); for (const a of [0, 2.1, 4.2]) p(rod(0.03, 0.75, DARK, 6), Math.cos(a) * 0.16, 0.36, Math.sin(a) * 0.16); p(tint(new THREE.TorusGeometry(0.34, 0.025, 6, 22).rotateX(Math.PI / 2), OAK), 0, 0.76, 0); p(tint(new THREE.IcosahedronGeometry(0.3, 2), 0x5a8a9a), 0, 0.82, 0); for (const [a, b, r] of [[0.4, 0.5, 0.16], [2.2, 0.2, 0.19], [4.0, 0.8, 0.14], [5.3, 0.1, 0.15]]) p(leafBall(r, 0xa89a5a), Math.cos(a) * Math.cos(b) * 0.19, 0.82 + Math.sin(b) * 0.19, Math.sin(a) * Math.cos(b) * 0.19); solid(2, { x: -2.55, z: 0.85, r: 0.36 }, 1.2); }
    { const p = hang(2, 0.24, 0.35); p(pot(0.2, 0.5, 0x8a6a3a), 0, 0.25, 0); for (let i = 0; i < 6; i++) p(rod(0.032, 0.7, LINEN, 7), Math.cos(i) * 0.09, 0.58, Math.sin(i) * 0.09, Math.sin(i * 2) * 0.14, 0, Math.cos(i * 2) * 0.14); const k = wallAt(2, 0.24, 0.35); solid(2, { x: k.x, z: k.z, r: 0.22 }, 0.8); }
    // the stars let into the floor
    { const ring = new THREE.MeshBasicMaterial({ color: 0x7ab8ff, transparent: true, opacity: 0.6 }), G = [new THREE.RingGeometry(1.42, 1.5, 48), new THREE.RingGeometry(1.0, 1.02, 40)]; for (let i = 0; i < 26; i++) { const a = rng() * 6.28, d = Math.sqrt(rng()) * 1.3; G.push(new THREE.CircleGeometry(0.018 + rng() * 0.025, 4).translate(Math.cos(a) * d, Math.sin(a) * d, 0)); }
      const m = new THREE.Mesh(mergeGeometries(G).rotateX(-Math.PI / 2), ring); m.position.set(0.95, 5.02, 0.55); m.scale.set(0.72, 1, 0.72); groups[2].add(m); animated.push(t => { ring.opacity = 0.42 + Math.sin(t * 1.5) * 0.14; }); }


    // ================= THE BEDCHAMBER (y 10): the bed under its window, the gallery's door =================
    const BED = { x: 0, z: -2.05 };   // the head to the north wall
    windowAt(3, -Math.PI / 2, 1.75, 0.9, 1.4);
    { const p = frame(3, BED.x, BED.z, Math.PI); for (const [x, z, h] of [[-0.86, 1.2, 1.35], [0.86, 1.2, 1.35], [-0.86, -1.12, 0.85], [0.86, -1.12, 0.85]]) { p(rod(0.065, h, DARK, 8), x, h / 2, z); p(leafBall(0.085, DARK), x, h + 0.04, z); }
      p(box(1.7, 0.75, 0.09, OAK, { r: 0.04 }), 0, 0.88, 1.2); p(box(1.7, 0.36, 0.08, OAK, { r: 0.03 }), 0, 0.55, -1.12); for (const s2 of [-1, 1]) p(box(0.08, 0.24, 2.2, OAK, { r: 0.03 }), s2 * 0.84, 0.36, 0.04);
      p(box(1.6, 0.26, 2.2, LINEN, { r: 0.1, worn: 0.02 }), 0, 0.52, 0.04); for (const s2 of [-1, 1]) p(box(0.66, 0.17, 0.42, 0xf4eee0, { r: 0.08, worn: 0.06 }), s2 * 0.38, 0.72, 0.85, -0.18);
      const Q2 = [BLUE, 0x8a3a3a, 0xc8a86a, 0x4a6a4a, 0x6a4a7a]; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) p(box(0.35, 0.09, 0.32, Q2[(i * 2 + j * 3) % 5], { r: 0.04, worn: 0.05 }), -0.68 + i * 0.34, 0.68, -0.9 + j * 0.3); p(box(1.74, 0.1, 0.28, LINEN, { r: 0.045, worn: 0.05 }), 0, 0.7, 0.55);
      for (const s2 of [-1, 1]) for (let j = 0; j < 5; j++) p(box(0.06, 0.3, 0.32, Q2[(j * 3 + (s2 > 0 ? 3 : 1)) % 5], { r: 0.025 }), s2 * 0.87, 0.54, -0.9 + j * 0.3);
      solid(3, { ax: BED.x, az: BED.z + 0.4, bx: BED.x, bz: BED.z - 1.0, r: 0.92 }, 1.0);
    }
    { const p = frame(3, -1.35, -2.75); p(box(0.5, 0.05, 0.45, OAK), 0, 0.6, 0); p(box(0.44, 0.5, 0.38, OAK, { r: 0.03 }), 0, 0.33, 0); p(box(0.36, 0.2, 0.03, PINE, { r: 0.012 }), 0, 0.42, 0.2); candle(3, p, 0.1, 0.63, 0.05, { x: -1.25, y: 0.63, z: -2.7 }, 0.2); p(book(0.18, 0.045, 0.25), -0.1, 0.65, 0.03, 0, 0.3); solid(3, { x: -1.35, z: -2.75, r: 0.3 }, 0.7); addLight(3, 0xffb870, 9, 8, -1.15, 11.5, -2.2, 0.12); }
    { const p = hang(3, -0.66, 0.42); p(box(1.15, 0.45, 0.5, DARK, { r: 0.05 }), 0, 0.24, 0); p(box(1.2, 0.14, 0.55, OAK, { r: 0.06 }), 0, 0.52, 0); for (const x of [-0.4, 0.4]) p(box(0.07, 0.5, 0.57, IRON, { r: 0.015 }), x, 0.32, 0); p(box(0.5, 0.09, 0.38, 0x8a3a3a, { r: 0.04 }), -0.12, 0.63, 0, 0, 0.2); const k = wallAt(3, -0.66, 0.42); solid(3, { x: k.x, z: k.z, r: 0.48 }, 0.65); }   /* (his trunk, a shirt folded on it) */
    rug(3, 0.1, 0.95, 1.2, 0x6a3a2a, 0xc8a86a, 1.2);
    { const p = hang(3, -2.45, 0.42); p(box(1.5, 2.2, 0.6, OAK, { r: 0.04 }), 0, 1.18, 0); for (const s2 of [-1, 1]) { p(box(0.66, 1.9, 0.05, PINE, { r: 0.02 }), s2 * 0.35, 1.2, 0.31); p(box(0.44, 1.6, 0.03, OAK, { r: 0.012 }), s2 * 0.35, 1.2, 0.335); p(leafBall(0.035, BRASS), s2 * 0.08, 1.2, 0.36); } p(box(1.66, 0.13, 0.7, DARK, { r: 0.04 }), 0, 2.32, 0.02); p(box(1.6, 0.12, 0.66, DARK, { r: 0.04 }), 0, 0.06, 0); p(box(0.6, 0.26, 0.4, 0x7a5a38, { r: 0.06 }), 0.3, 2.5, 0); const k = wallAt(3, -2.45, 0.42); solid(3, { x: k.x, z: k.z, r: 0.72 }, 2.3); }   /* (his wardrobe) */
    { windowAt(3, 1.35, 1.9, 0.5, 1.1); const p = hang(3, 1.35, 0.38); p(box(0.95, 0.06, 0.5, PINE, { r: 0.025 }), 0, 0.82, 0); for (const [x, z] of [[-0.4, -0.18], [0.4, -0.18], [-0.4, 0.18], [0.4, 0.18]]) p(rod(0.035, 0.8, DARK, 6), x, 0.4, z); p(box(0.85, 0.04, 0.42, OAK), 0, 0.22, 0); p(pot(0.24, 0.13, LINEN), -0.05, 0.91, 0.02); p(tint(new THREE.CircleGeometry(0.2, 14).rotateX(-Math.PI / 2), 0x7aa8bc), -0.05, 0.965, 0.02); p(pot(0.09, 0.26, LINEN), 0.33, 0.98, -0.05); p(box(0.32, 0.42, 0.04, 0xd8c8b0, { r: 0.018, worn: 0.06 }), 0.35, 0.66, 0.27); p(pot(0.15, 0.24, OAK), 0.05, 0.36, 0); const k = wallAt(3, 1.35, 0.38); solid(3, { x: k.x, z: k.z, r: 0.5 }, 0.9); }
    // the door out to the gallery, west (shut: the gallery is seen from below); a chair by the wall with a book left open
    { const p = hang(3, Math.PI, 0.05); p(planked(1.15, 2.2, 0.1, OAK, 5), 0, 1.12, 0.05); for (const s2 of [-1, 1]) p(box(0.22, 2.4, 0.3, STONE, { r: 0.04 }), s2 * 0.75, 1.2, 0.08); p(box(1.8, 0.24, 0.34, PALE, { r: 0.04 }), 0, 2.45, 0.1); for (const y of [0.5, 1.75]) p(box(0.85, 0.07, 0.03, IRON, { r: 0.012 }), -0.12, y, 0.13); p(tint(new THREE.TorusGeometry(0.07, 0.015, 5, 10), IRON), 0.4, 1.1, 0.16);
      const f = wallAt(3, Math.PI, 0.14); const pane = new THREE.Mesh(new THREE.CircleGeometry(0.22, 14), paneMat); pane.position.set(f.x + 0.02, 11.72, f.z); pane.rotation.y = f.ry; groups[3].add(pane); }
    armchair(3, 2.35, 1.0, -2.0, 0x5a3a4a); { const p = frame(3, 2.35, 1.95); p(rod(0.24, 0.05, OAK, 12), 0, 0.55, 0); p(rod(0.035, 0.55, DARK), 0, 0.27, 0); p(rod(0.17, 0.04, DARK, 10), 0, 0.03, 0); for (const s2 of [-1, 1]) p(box(0.15, 0.025, 0.24, LINEN, { r: 0.01, worn: 0 }), s2 * 0.075, 0.595, 0, 0, 0, s2 * 0.12); solid(3, { x: 2.35, z: 1.95, r: 0.26 }, 0.6); }
    { const p = hang(3, -0.12, 0.3); p(box(1.3, 1.0, 0.05, DARK, { r: 0.02 }), 0, 0.52, -0.16); for (const y of [0.06, 0.52, 1.0]) p(box(1.36, 0.05, 0.36, OAK, { r: 0.015 }), 0, y, 0); for (const s2 of [-1, 1]) p(box(0.06, 1.0, 0.36, OAK, { r: 0.02 }), s2 * 0.65, 0.52, 0); for (const y of [0.06, 0.52]) for (let x = -0.58; x < 0.5;) { const w = 0.05 + rng() * 0.05, h = 0.25 + rng() * 0.1; p(book(w, h, 0.24), x + w / 2, y + 0.025 + h / 2, 0.02); x += w + 0.008 + (rng() < 0.1 ? 0.12 : 0); } p(pot(0.11, 0.16, CLAY), -0.35, 1.1, 0); p(leafBall(0.17, 0x4f8a3a), -0.35, 1.3, 0); p(leafBall(0.05, 0xb85a9a), -0.27, 1.44, 0.08); p(leafBall(0.045, 0xb85a9a), -0.43, 1.42, 0.05); const k = wallAt(3, -0.12, 0.3); solid(3, { x: k.x, z: k.z, r: 0.55 }, 1.0); }
    hanging(3, -0.66, 1.0, 1.9, 1.7, 0x2f4a6e, 0xc8a86a, 0x4a6a8a); hanging(3, 0.7, 0.95, 1.9, 1.7, 0x5a2a3a, 0xc8a86a, 0x7a4a4a);
    addLight(3, 0xbcd0ff, 7, 9, 0, 13.0, 0.5, 0, true);

    // ================= THE CELLAR (y −5): stores and roots; and one wall older than the tower =================
    { const p = hang(0, 0.35, 0.62); for (const s2 of [-1, 1]) for (const y of [0.12, 0.86]) p(box(0.14, 0.14, 1.0, DARK), s2 * 0.85, y, 0); for (const s2 of [-1, 1]) for (const z of [-0.4, 0.4]) p(rod(0.055, 1.6, DARK), s2 * 0.85, 0.8, z); for (const y of [0.5, 1.24]) for (const x of [-0.42, 0.42]) { p(wood({ r0: 0.33, r1: 0.33, len: 0.95, sides: 12, rings: 3, bev: 0.06, bark: OAK }), x, y, 0, Math.PI / 2); for (const z of [-0.3, 0.3]) p(rod(0.352, 0.05, IRON, 12), x, y, z, Math.PI / 2); p(rod(0.03, 0.14, PINE, 6), x, y - 0.18, 0.52, Math.PI / 2); }   /* (four casks on their rack) */
      const k = wallAt(0, 0.35, 0.62); solid(0, { x: k.x, z: k.z, r: 0.95 }, 1.7); }
    { const p = hang(0, 1.02, 0.36); for (const y of [0.35, 0.95, 1.55]) { p(box(2.2, 0.06, 0.5, OAK, { r: 0.02 }), 0, y, 0); for (let i = 0; i < 6; i++) { if (y < 0.5) p(leafBall(0.15, [0xb88850, 0xa07848][i % 2]).scale(1.1, 0.8, 1), -0.85 + i * 0.34, y + 0.13, 0); else if (y < 1) p(pot(0.12, 0.26, i % 2 ? CLAY : 0x7d8a86), -0.85 + i * 0.34, y + 0.16, 0); else if (i % 2 === 0) p(wood({ r0: 0.17, r1: 0.17, len: 0.13, sides: 14, bev: 0.2, wob: 0.02, bark: 0xd8b860 }), -0.75 + i * 0.36, y + 0.095, 0); } } for (const x of [-1.05, 1.05]) for (const z of [-0.2, 0.2]) p(rod(0.045, 1.75, DARK), x, 0.87, z); const k = wallAt(0, 1.02, 0.36), c = Math.cos(1.02), s2 = Math.sin(1.02); solid(0, { ax: k.x - s2 * 0.9, az: k.z + c * 0.9, bx: k.x + s2 * 0.9, bz: k.z - c * 0.9, r: 0.32 }, 1.7); }   /* (roots, crocks, cheeses) */
    { const p = frame(0, 0.6, 6.4); crate(p, 0, 0, 0, 0.9, 0.5, 0.65, 0.08); for (const [x, z, c] of [[-0.25, -0.1, 0xa83a2a], [0, 0.08, 0xb84a2a], [0.22, -0.08, 0x9aa03a], [-0.1, 0.18, 0xa83a2a], [0.12, -0.2, 0xb84a2a]]) p(leafBall(0.1, c), x, 0.52, z); crate(p, -1.05, 0, 0.1, 0.7, 0.42, 0.6, -0.15); for (const [x, z] of [[-1.2, 0], [-1.0, 0.18], [-0.95, -0.05]]) p(leafBall(0.09, 0xc4682a).scale(0.8, 0.8, 1.6), x, 0.45, z); solid(0, { ax: 0.6, az: 6.4, bx: -0.5, bz: 6.5, r: 0.45 }, 0.6); }
    { const p = frame(0, -2.4, 6.2, 0.3); p(box(0.55, 0.72, 0.46, 0xb8a27a, { r: 0.19, worn: 0.1 }), 0, 0.35, 0); p(box(0.52, 0.6, 0.44, 0xa8926a, { r: 0.18, worn: 0.1 }), 0.6, 0.29, 0.1, 0, 0.4, 0.06); p(box(0.5, 0.4, 0.44, 0xb8a27a, { r: 0.16, worn: 0.1 }), 0.28, 0.82, 0.05, 0, 0.7, 0.05); solid(0, { x: -2.1, z: 6.2, r: 0.6 }, 1.0); }
    { const p = frame(0, 0, 0); barrel(p, 6.7, -2.6, 1); barrel(p, 5.95, -2.2, 0.8); solid(0, { x: 6.4, z: -2.4, r: 0.65 }, 1.0); for (let i = 0; i < 5; i++) { const g = hang(0, 0.72 + i * 0.045, 0.16); g(leafBall(0.07, i % 2 ? 0x6a7a4a : 0x8a6a8a).scale(0.8, 2, 0.8), 0, 2.35, 0); } }
    lamp(0, 5.1, 1.9, 3.5); { const p = frame(0, 5.1, 3.5); p(rod(0.05, 2.3, DARK), 0.25, 1.15, 0.12); p(rod(0.03, 0.42, DARK, 6), 0.1, 2.24, 0.05, 0, -0.4, Math.PI / 2); solid(0, { x: 5.35, z: 3.6, r: 0.15 }, 2.2); }
    addLight(0, 0xffb066, 30, 16, 4.6, -5 + 2.1, 3.0, 0.12);
    // the west wall: dressed blocks laid before the tower was, runes along them, the outline of a door that has no handle. What
    // lies behind is the keepers' (the story's last chapter): shut, and it does not say so.
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { const a = Math.PI - 0.62 + (i + (j % 2) * 0.5) * 0.145; if (a > Math.PI + 0.62) continue; hang(0, a, 0.03)(box(1.1, 0.64, 0.26, [0x4a5058, 0x424850, 0x525a62][(i * 2 + j) % 3], { r: 0.05, worn: 0.03 }), 0, 0.34 + j * 0.66, 0.05); }
    { const L = []; for (let i = 0; i < 11; i++) { const a = Math.PI - 0.55 + i * 0.11; L.push(runes(0, a, 0.24, [[0, 2.65, 0.24, i + 1]])); }
      const w = wallAt(0, Math.PI, 0.25), G = [new THREE.PlaneGeometry(0.03, 2.3).translate(-0.7, 1.15, 0), new THREE.PlaneGeometry(0.03, 2.3).translate(0.7, 1.15, 0), new THREE.PlaneGeometry(1.43, 0.03).translate(0, 2.3, 0), new THREE.RingGeometry(0.2, 0.225, 28).translate(0, 1.45, 0)], m = new THREE.Mesh(mergeGeometries(G), new THREE.MeshBasicMaterial({ color: 0x6ab8ff, transparent: true, opacity: 0.22 })); m.position.set(w.x, -5, w.z); m.rotation.y = w.ry; groups[0].add(m); }
    animated.push(t => { runeMat.opacity = 0.62 + Math.sin(t * 1.1) * 0.2; }); addLight(0, 0x5aa8ff, 3.5, 7, -RL[0] + 1.6, -5 + 2.2, 0, 0.05);

    // (more of its stores, along the north: casks, firewood)
    for (const a of [-1.2, -1.62]) { const p = hang(0, a, 0.62); for (const s2 of [-1, 1]) { p(box(0.14, 0.14, 1.0, DARK), s2 * 0.85, 0.12, 0); p(box(0.14, 0.14, 1.0, DARK), s2 * 0.85, 0.86, 0); for (const z of [-0.4, 0.4]) p(rod(0.055, 1.6, DARK), s2 * 0.85, 0.8, z); } for (const y of [0.5, 1.24]) for (const x of [-0.42, 0.42]) { p(wood({ r0: 0.33, r1: 0.33, len: 0.95, sides: 12, rings: 2, bev: 0.06, bark: OAK }), x, y, 0, Math.PI / 2); for (const z of [-0.3, 0.3]) p(rod(0.352, 0.05, IRON, 12), x, y, z, Math.PI / 2); } const k = wallAt(0, a, 0.62); solid(0, { x: k.x, z: k.z, r: 0.95 }, 1.7); }
    { const p = hang(0, -2.1, 0.45); for (let j = 0; j < 5; j++) for (let i = 0; i < 9 - j; i++) p(wood({ r0: 0.1, r1: 0.095, len: 0.6, sides: 7, bark: 0x6b4a2e, cut: 0xc39d6a }), -0.85 + i * 0.205 + j * 0.1, 0.11 + j * 0.18, 0, Math.PI / 2); const k = wallAt(0, -2.1, 0.45); solid(0, { x: k.x, z: k.z, r: 0.8 }, 1.0); }
    addLight(0, 0xffa860, 14, 11, -0.6, -5 + 2.6, -4.2, 0.1); lamp(0, -0.6, 2.3, -5.6); { const p = frame(0, -0.6, -5.6); p(rod(0.05, 2.7, DARK), 0.25, 1.35, 0.1); p(rod(0.03, 0.42, DARK, 6), 0.1, 2.62, 0.05, 0, -0.4, Math.PI / 2); solid(0, { x: -0.35, z: -5.5, r: 0.15 }, 2.2); }

    // ---------- made: one material for all that stands still ----------
    const still = flat(0xffffff, { vertexColors: true, flatShading: false }), wallHug = [];
    const kitchenParts = [];   // [mesh, its side: N, W, E, S, F (floor), M (middle)]
    for (const [key, list] of parts) { const [lv, sec] = key.split('|'), m = new THREE.Mesh(mergeGeometries(list), still); groups[+lv].add(m); if (sec[0] === 'l') { const a = (+sec[1] + 0.5) * Math.PI / 4 - Math.PI; wallHug.push({ o: m, nx: Math.cos(a), nz: Math.sin(a), ladder: true }); } else if (sec[0] === 'k') kitchenParts.push([m, sec[1]]); else if (sec === 'arch') hallNorth.push(m); else if (sec !== 'mid' && sec !== 'floor') { if (+lv === 1 && sec < '4') m.userData.north = true; const a = (+sec + 0.5) * Math.PI / 4 - Math.PI; wallHug.push({ o: m, nx: Math.cos(a), nz: Math.sin(a) }); } }
    shadows(scene, true, true);
    for (const g of groups) g.traverse(o => { if (o.isMesh && (o.material === stone || o.material.isMeshBasicMaterial)) o.castShadow = false; });
    for (const [o, key] of kitchenBits) kitchenParts.push([o, key[1]]);
    const mine = new Set([...wallHug.map(w => w.o), ...kitchenParts.map(k => k[0]), ...hallNorth]);   // the panes, the flames, the runes on the wall hide with their side too
    for (const g of groups) g.traverse(o => { if (!o.isMesh || mine.has(o) || o.material === stone || o.material === still) return; if (hatchDim.includes(o)) return; const p = o.getWorldPosition(new THREE.Vector3()), r = Math.hypot(p.x, p.z), lv = groups.indexOf(g); if (lv === 1 && p.z < -4.2) { kitchenParts.push([o, 'M']); return; } if (r > RL[lv] - 1.3) wallHug.push({ o, nx: p.x / r, nz: p.z / r }); });

    // ---------- map interface ----------
    const map = {
        name: "Eldrin's Tower", scene, colliders, terrain: false,
        camera: { maxDist: 11, pitch: 0.8, dist: 7 },
        desk: DK, compassAt: { x: 2.35, z: 0.1 }, sanctum: SANCTUM,   // (where the story sets its things: prologue.js, chapters.js)
        levelName: y => LEVELS[levelOf(y)].name,
        groundAt(x, z, y) { let best = null; for (const l of LEVELS) if (l.y <= y + STEP && (best === null || l.y > best)) best = l.y; return best; },
        blockedAt(x, z, r, y) { return outside(x, y, z, r) ? 'wall' : colliderAt(colliders, x, z, r, y)?.kind ?? null; },
        resolve(pos, r) { pushOut(colliders, pos, r); confine(pos, r); },
        passable: () => true,
        stepBlocked: () => false,
        projectileHit(p) {
            if (outside(p.x, p.y, p.z, 0.15)) return 'wall';
            for (const l of LEVELS) if (p.y < l.y + 0.03 && p.y > l.y - 0.35) return 'ground';
            const c = colliderAt(colliders, p.x, p.z, 0.15, p.y);
            return c && p.y >= c.y0 + 0.1 ? 'object' : null;
        },
        groundNormal: () => new THREE.Vector3(0, 1, 0),
        triggers: [{ x: -RL[1] + 0.7, z: 0, r: 0.9, yMax: 1, yMin: -0.5, label: 'Leave the tower', to: 'outdoor', spawn: 'door' }],
        spawns: { study_floor: { x: DK.x + 0.95, y: 5, z: DK.z + 1.45, facing: Math.PI * 1.2 }, door: { x: -RL[1] + 1.9, y: 0, z: 0, facing: Math.PI / 2 }, start: { x: -RL[1] + 1.9, y: 0, z: 0, facing: Math.PI / 2 } },
        hittables: [],
        stations: [
            ...stations,
            { mode: 'hearth', pos: new THREE.Vector3(fp(0, 1.25).x, 0, fp(0, 1.25).z) },   // the hall's fireplace
            { mode: 'bed', pos: new THREE.Vector3(BED.x + 1.3, 10, BED.z + 0.35) },   // Eldrin's bed: sleep until morning
            // TESTING: one weapon of every type (+ shield, torch, arrows, bolts) to try the fighting styles;
            // restock: missing pieces come back on opening, for saves that opened the chest before (main.js).
            { mode: 'chest', key: 'eldrin_tower_hall', title: "Eldrin's Chest", pos: new THREE.Vector3(CH.x, 0, CH.z - 0.9), seed: TEST_WEAPON_KIT, restock: true },
        ],
        fx,
        update(t, dt, ctx) {
            const cur = levelOf(ctx.player.pos.y);
            groups.forEach((g, i) => { g.visible = i === cur || (!!ctx.player.climb && i === cur - 1); });   /* (the floor below shows while you are on the ladder; it is wider than this one and would stand out round it) */
            for (const d of hatchDim) d.visible = !ctx.player.climb;
            const cx = ctx.camera.position.x, cz = ctx.camera.position.z, cr = Math.hypot(cx, cz), P = ctx.player.pos, inK = cur === 1 && P.z < -4.0, far = cr > RL[cur] - 0.6;
            for (const w of wallHug) w.o.visible = (w.ladder && !!ctx.player.climb) || !(far && (w.nx * cx + w.nz * cz) / cr > 0.28) && !(inK && w.o.userData.north && cz > -4.5);
            for (const o of hallNorth) o.visible = !(inK ? cz > -4.0 : cz < -3.4);
            const kOn = inK || cz > -3.4; for (const [o, side] of kitchenParts) o.visible = side === 'F' || side === 'M' ? inK || kOn : side === 'N' ? cz > K.z0 + 0.2 && kOn : side === 'W' ? cx > K.x0 + 0.2 && kOn : side === 'E' ? cx < K.x1 - 0.2 && kOn : inK && cz < K.z1 - 0.2;
            const H = ctx.hour ?? 12, day = Math.max(0, Math.min(1, (H - 5.5) / 2, (20 - H) / 2)), low = day * (1 - Math.min(1, Math.max(0, Math.min((H - 7.5) / 2, (18 - H) / 2)))), wet = ctx.weather && ctx.weather !== 'clear' ? 0.7 : 1;   /* (the hour, seen in the windows) */
            paneMat.color.setRGB(0.07 + (0.78 + 0.15 * low) * day * wet, 0.11 + (0.8 - 0.22 * low) * day * wet, 0.24 + (0.76 - 0.45 * low) * day * wet); shaftMat.opacity = 0.13 * day * wet + 0.012;
            for (const L of lights) {
                const on = groups[L.level].visible ? 1 : 0;
                L.light.intensity = on * L.base * (L.day ? 0.22 + 0.78 * day * wet : 1) * (1 + (L.flicker ? (Math.sin(t * 9 + L.seed) * 0.5 + Math.sin(t * 23 + L.seed * 3) * 0.5) * L.flicker : 0));
            }
            for (const fn of animated) fn(t, dt);
            fx.update(dt);
        },
    };
    return map;
}
