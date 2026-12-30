// The worn trails beyond the Divide (0.72, docs/3d/ACTS23_PLAN.md step 4): from the foot of the Summit's trail round the end
// of the long lake to the Sanctuary, a fork to the Fire Gate, through the Labyrinth's two passes to the Ruins. Footpaths, not
// roads: the land is not cut for them; they are painted (footDist: eldoria.js groundColor), laid narrow (engine/roadStrips.js),
// kept clear of trees and grass, and given four quiet stops of their own, one after each hard thing (the scenes along the rest
// are livingRoads.js's). Courses: tools/route_trails.mjs → trails_routed.json. Plain words only: no new names. Game-only.
import ROUTED from './trails_routed.json';
import { overlayMap, kit, C } from './overlay.js';
import { mulberry32 } from '../../engine/lib.js';
import { rock, cairn, sign, SMALL } from './livingRoads.js';

const smoothed = pts => { let c = pts.map(p => [p[0], p[1]]); for (let it = 0; it < 3; it++) { const o = [c[0]]; for (let i = 0; i < c.length - 1; i++) { const [a, b] = [c[i], c[i + 1]]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(c.at(-1)); c = o; }   /* (corners cut thrice: a foot never turns on a point) */
    const out = [c[0]]; for (const p of c) if (Math.hypot(p[0] - out.at(-1)[0], p[1] - out.at(-1)[1]) >= 4) out.push(p); out.push(c.at(-1)); return out; };
export const TRAILS = Object.values(ROUTED).map(smoothed);
const CELL = 16, grid = new Map(), key = (i, j) => (i + 4096) * 8192 + j + 4096;
for (const c of TRAILS) for (let i = 0; i < c.length - 1; i++) for (const p of [c[i], c[i + 1]]) { const k = key(Math.floor(p[0] / CELL), Math.floor(p[1] / CELL)); let l = grid.get(k); if (!l) grid.set(k, l = []); if (!l.includes(c[i])) l.push(c[i], c[i + 1]); }
/** How far the nearest trail is (Infinity past ~14 m). */
export function footDist(x, z) {
    if (x < 2490 || x > 3730 || z < -2620 || z > -2080) return Infinity;
    let best = Infinity; const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = grid.get(key(ci + i, cj + j)); if (!l) continue;
        for (let e = 0; e < l.length; e += 2) { const a = l[e], b = l[e + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < best) best = d; } }
    return best;
}
/** The nearest trail's distance, however far (choosing spots, not every frame). */
export const footNear = (x, z) => { let b = Infinity; for (const c of TRAILS) for (const p of c) b = Math.min(b, Math.hypot(p[0] - x, p[1] - z)); return b; };

const fire = (K, m, x, z) => { for (let i = 0; i < 7; i++) rock(K, mulberry32(i + 5), x + Math.sin(i * 0.9) * 0.62, z + Math.cos(i * 0.9) * 0.62, 0.17, '#5b564e', 0); };
// [leg, how far along it (0…1), reach, off the path, build(K, map, rng, road: the angle toward the path)]
const STOPS = {
    fork: [1, 0.03, 6, 4.5, (K, m, r, a) => { cairn(K, r, 0, 0, 7); sign(m, K, Math.sin(a) * 1.4, Math.cos(a) * 1.4, 'A cairn where the path divides, both ways worn by feet and never by wheels. West, along the water, the grass leans toward green trees. North-east the ground is bare, and the wind from there tastes of ash.'); }],
    lake_seat: [0, 0.42, 7, 5, (K, m, r, a) => { K.log(0, 0, a + 1.57); rock(K, r, 2, 0.6, 0.6, '#7d776e', 0.5); fire(K, m, Math.sin(a + 3.14) * 2, Math.cos(a + 3.14) * 2); sign(m, K, Math.sin(a) * 1, Math.cos(a) * 1, 'A log by the water, and a ring of cold stones. The mountain you crossed stands in the lake upside down, quite still. Nobody is asking anything of you here.'); }],
    turned_back: [1, 0.72, 9, 7, (K, m, r, a) => { K.tent(Math.sin(a + 3.14) * 2.8, Math.cos(a + 3.14) * 2.8, a, C.canvas2); fire(K, m, 0, 0); const p = K.chest(Math.sin(a + 1.6) * 2.4, Math.cos(a + 1.6) * 2.4, a);
        m.stations.push({ mode: 'chest', key: 'trail_turned_back', title: 'What they left behind', pos: p, seed: [['health_potion', 2], ['mana_potion', 1]] });
        sign(m, K, Math.sin(a) * 1.4, Math.cos(a) * 1.4, 'A page under a blackened pot: "Went as far as the gate. It is not a door, it is a mouth. I am going home. What is in the chest is for whoever has more courage than I do, or less sense."'); }],
    first_green: [3, 0.62, 7, 5.5, (K, m, r, a) => { SMALL.spring[2](K, m, r, { road: a, land: 'green' }); K.log(Math.sin(a + 1.9) * 2.9, Math.cos(a + 1.9) * 2.9, a + 1.9 + 1.57); sign(m, K, Math.sin(a + 1.9) * 2, Math.cos(a + 1.9) * 2, 'Cold water, and moss: the first green thing since the gate of flame. Your hands still smell of the crucible. You wash them twice.'); }],
};
/** The four stops, set where the ground is level enough near their place on the trail. */
export function trailStops({ H, prepStamp, WATER = -2 }) {
    const out = [];
    for (const [name, [leg, k0, r, off, build]] of Object.entries(STOPS)) {
        const c = TRAILS[leg]; if (!c) continue; let best = null;
        for (let q = -10; q <= 10; q++) for (const sd of [1, -1]) { const i = Math.round(k0 * (c.length - 1)) + q; if (i < 1 || i > c.length - 2) continue; const dx = c[i + 1][0] - c[i - 1][0], dz = c[i + 1][1] - c[i - 1][1], L = Math.hypot(dx, dz) || 1, nx = -dz / L * sd, nz = dx / L * sd, x = c[i][0] + nx * off, z = c[i][1] + nz * off, h = H(x, z);
            let bump = 0, low = h; for (let a = 0; a < 6; a++) { const v = H(x + Math.cos(a * 1.047) * r * 0.6, z + Math.sin(a * 1.047) * r * 0.6); bump = Math.max(bump, Math.abs(v - h)); low = Math.min(low, v); }
            if (low < WATER + 0.7 || footDist(x, z) < off * 0.7) continue; const s = bump + Math.abs(q) * 0.05; if (!best || s < best.s) best = { s, x, z, a: Math.atan2(-nx, -nz) }; }
        if (!best) { console.warn('[trails] no room for', name); continue; }
        const { x, z, a } = best, R = r + 3;
        out.push(prepStamp({ id: `trail_${name}`, overlay: true, silent: true, heightAt: (lx, lz) => H(lx + x, lz + z), ox: x, oy: 0, oz: z, rect: [-R, -R, R, R], wake: 130, round: 2.2, wobble: 0.05,
            make: () => { const map = overlayMap(`trail_${name}`, '', x, z, H); build(kit(map), map, mulberry32(Math.floor(Math.abs(x * 7 + z))), a); return map; } }));
    }
    return out;
}
