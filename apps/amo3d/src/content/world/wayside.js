// The life of the roads (2026-12-06, the user: "do the roads, camps and farms"; TODO ★ NEXT): overlay places along and
// off Eldoria's roads, laid out from the roads and the land when the world is made (deterministic: the same every time).
//   On the roads: stone bridges where a road runs into a river, milestones (a sign: how far to either end), signposts at
//     the road's ends and its crossings, a wayside inn at a crossing out in the country (a fire to cook at, a bed),
//     a gibbet at another, wayside shrines (a prayer mends you a little, once a day).
//   Off them: bandit camps (a palisade, tents, a fire, a chest of what they took, Brigand Scouts and their captain) with
//     an ambush laid by the nearest road; farmsteads near the towns (a house, a barn, fields of wheat, barley and
//     cabbages, a pen of animals, haystacks, a scarecrow, now and then a windmill); and what such a land has besides —
//     standing stones on the hills, old ruins, watchtowers by the roads, a hunter's lodge, a shepherd's hut.
// Names are plain words ("a bandit camp", "a farmstead"): no new lore names (LORE_REVIEW: game-only features, pending).
import * as THREE from 'three';
import { mulberry32 } from '../../engine/lib.js';
import { overlayMap, kit, C } from './overlay.js';
import { createBeasts } from '../actors/beast.js';
import { createAnimals } from '../actors/animals.js';
import { createVillagers } from '../actors/villagers.js';

const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

// roads: the curves [[x, z]…] (8 m steps); places [{ name, x, z }]; avoid(x, z, m): inside or within m of a place;
// roadNear(x, z): about how far the nearest road is; riverDist(x, z); H: the world's height; WATER: the sea's level.
export function waysideStamps({ H, prepStamp, roads, places, avoid, roadNear, riverDist, WATER, bigBridge = () => false, memo = (k, f) => f() }) {   // memo(key, work): a result kept with the baked land (eldoria.js)
    const out = [], fields = [], taken = [];
    const free = (x, z, r) => taken.every(t => Math.hypot(t.x - x, t.z - z) > t.r + r);
    const take = (x, z, r) => taken.push({ x, z, r });
    const dry = (x, z, m = 1.5) => H(x, z) > WATER + m;
    const flatness = (x, z, r) => { let lo = Infinity, hi = -Infinity; for (let a = 0; a < 8; a++) for (const f of [0.5, 1]) { const h = H(x + Math.cos(a * 0.785) * r * f, z + Math.sin(a * 0.785) * r * f); lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo; };
    const nearestPlace = (x, z, reach = 600) => { let best = null, bd = reach; for (const p of places) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } } return best; };
    const arc = c => { const a = [0]; for (let i = 1; i < c.length; i++) a.push(a[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1])); return a; };
    const side = (c, i, s = 1) => { const j = Math.min(c.length - 1, i + 1), k = Math.max(0, i - 1), dx = c[j][0] - c[k][0], dz = c[j][1] - c[k][1], L = Math.hypot(dx, dz) || 1; return { tx: dx / L, tz: dz / L, nx: -dz / L * s, nz: dx / L * s }; };
    // one overlay place: make(K, map, rng) builds it (local frame), r its reach
    function place(id, name, x, z, r, make, { silent = true, wake = 200 } = {}) {
        take(x, z, r * 0.8);
        const st = prepStamp({ id, overlay: true, silent, heightAt: (lx, lz) => H(lx + x, lz + z), ox: x, oy: 0, oz: z, rect: [-r, -r, r, r], wake, round: 2.2, wobble: 0.05,
            make: () => { const map = overlayMap(id, name, x, z, H), rng = mulberry32(Math.floor(hash(x, z) * 1e6)); const K = kit(map); make(K, map, rng); return map; } });
        out.push(st); return st;
    }
    const ends = roads.map(c => [nearestPlace(c[0][0], c[0][1], 900), nearestPlace(c.at(-1)[0], c.at(-1)[1], 900)]);
    const km = m => m < 1000 ? `${Math.round(m / 100) * 100} m` : `${(m / 1000).toFixed(1)} km`;

    // ---- bridges: where a road runs into water ----
    roads.forEach((c, ri) => {
        let run = null;
        const finish = (i0, i1) => {
            const a = c[Math.max(0, i0 - 2)], b = c[Math.min(c.length - 1, i1 + 2)], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (c.slice(i0, i1 + 1).some(p => bigBridge(p[0], p[1]))) { take(mx, mz, (L / 2 + 12) * 0.8); return; }   /* (the main river's own bridge stands here: eldoria.js — two bridges stood one in the other; its spot stays taken, so nothing else moves) */
            const ha = Math.max(H(a[0], a[1]), WATER + 1.0), hb = Math.max(H(b[0], b[1]), WATER + 1.0);
            place(`bridge_${ri}_${i0}`, 'A stone bridge', mx, mz, L / 2 + 12, (K, map) => { map.deckAt = K.bridge(a[0] - mx, a[1] - mz, ha, b[0] - mx, b[1] - mz, hb); });
        };
        for (let i = 0; i < c.length; i++) { const wet = H(c[i][0], c[i][1]) < WATER + 0.6; if (wet && run == null) run = i; if (!wet && run != null) { if (i - run >= 1) finish(run, i - 1); run = null; } }
    });

    // ---- milestones, shrines, watchtowers along each road ----
    roads.forEach((c, ri) => {
        const A = arc(c), total = A.at(-1), [e0, e1] = ends[ri];
        for (let s = 600; s < total - 400; s += 900) {
            const i = A.findIndex(v => v >= s); if (i < 0) break;
            const { nx, nz, tx, tz } = side(c, i, (i % 2) ? 1 : -1), x = c[i][0] + nx * 5.2, z = c[i][1] + nz * 5.2;
            if (avoid(x, z, 40) || !dry(x, z) || !free(x, z, 6)) continue;
            const text = `A milestone, its letters worn. ${e0 ? `${e0.name}: ${km(s)}` : ''}${e0 && e1 ? ' · ' : ''}${e1 ? `${e1.name}: ${km(total - s)}` : ''}.`;
            place(`milestone_${ri}_${i}`, 'A milestone', x, z, 6, (K, map) => { K.milestone(0, 0, Math.atan2(-nx, -nz)); map.stations.push({ mode: 'sign', text, pos: new THREE.Vector3(-nx * 1.1, K.H(-nx * 1.1, -nz * 1.1), -nz * 1.1) }); });
            void tx; void tz;
        }
        for (let s = 1300; s < total - 600; s += 2400) {
            const i = A.findIndex(v => v >= s); if (i < 0) break;
            const { nx, nz } = side(c, i, ri % 2 ? 1 : -1), x = c[i][0] + nx * 6.5, z = c[i][1] + nz * 6.5;
            if (avoid(x, z, 60) || !dry(x, z) || !free(x, z, 10)) continue;
            place(`shrine_${ri}_${i}`, 'A wayside shrine', x, z, 8, (K, map) => {
                K.shrine(0, 0, Math.atan2(-nx, -nz));
                map.stations.push({ mode: 'shrine', key: `shrine_${ri}_${i}`, pos: new THREE.Vector3(-nx * 1.3, K.H(-nx * 1.3, -nz * 1.3), -nz * 1.3),
                    onUse: ({ hud, stats, save }) => {
                        const day = Math.floor((stats.gameMinutes ?? 0) / 1440), f = (stats.flags ??= {}), k = `shrine_${ri}_${i}`;
                        if (f[k] === day) return hud.message('A wayside shrine. You have prayed here today.');
                        f[k] = day; stats.health = Math.min(stats.maxHealth, stats.health + stats.maxHealth * 0.35); stats.mana = Math.min(stats.maxMana, stats.mana + stats.maxMana * 0.35);
                        hud.banner('A wayside shrine — you rest a moment, and go on mended'); save?.();
                    } });
            });
        }
        for (let s = 2200; s < total - 900; s += 4200) {   // a watchtower on the road's side, looking along it
            const i = A.findIndex(v => v >= s); if (i < 0) break;
            const { nx, nz } = side(c, i, -1), x = c[i][0] + nx * 14, z = c[i][1] + nz * 14;
            if (avoid(x, z, 80) || !dry(x, z, 2.5) || !free(x, z, 12) || flatness(x, z, 4) > 2.5) continue;
            place(`watchtower_${ri}_${i}`, 'A watchtower', x, z, 9, K => K.watchtower(0, 0, Math.atan2(nx, nz)));
        }
    });

    // ---- the roads' ends and crossings: signposts, an inn, a gibbet ----
    roads.forEach((c, ri) => {
        for (const [from, dir] of [[0, 1], [c.length - 1, -1]]) {
            let i = from; while (i >= 0 && i < c.length && avoid(c[i][0], c[i][1], 50)) i += dir;
            if (i < 0 || i >= c.length || Math.abs(i - from) * 8 > 900) continue;
            const { nx, nz } = side(c, i, 1), x = c[i][0] + nx * 4.6, z = c[i][1] + nz * 4.6;
            if (!dry(x, z) || !free(x, z, 5)) continue;
            const here = dir === 1 ? ends[ri][0] : ends[ri][1], there = dir === 1 ? ends[ri][1] : ends[ri][0];
            const back = c[Math.max(0, Math.min(c.length - 1, i - dir * 3))], fwd = c[Math.max(0, Math.min(c.length - 1, i + dir * 3))];
            const arms = [Math.atan2(back[0] - c[i][0], back[1] - c[i][1]), Math.atan2(fwd[0] - c[i][0], fwd[1] - c[i][1])];
            const text = `A signpost. ${here ? `${here.name} — back the way the road comes.` : ''} ${there ? `${there.name} — on along the road.` : ''}`.trim();
            place(`signpost_${ri}_${dir}`, 'A signpost', x, z, 5, (K, map) => { K.signpost(0, 0, arms); map.stations.push({ mode: 'sign', text, pos: new THREE.Vector3(-nx * 0.9, K.H(-nx * 0.9, -nz * 0.9), -nz * 0.9) }); });
        }
    });
    const crossings = [];
    for (let a = 0; a < roads.length; a++) for (let b = a + 1; b < roads.length; b++) {
        const ca = roads[a], cb = roads[b];
        for (let i = 0; i < ca.length; i += 2) for (let j = 0; j < cb.length; j += 2) {
            if (Math.hypot(ca[i][0] - cb[j][0], ca[i][1] - cb[j][1]) > 14) continue;
            const x = ca[i][0], z = ca[i][1];
            if (avoid(x, z, 90) || crossings.some(k => Math.hypot(k.x - x, k.z - z) < 150)) continue;
            crossings.push({ x, z, a, b, i, j });
        }
    }
    crossings.forEach((k, n) => {
        const ca = roads[k.a], cb = roads[k.b], dirs = [];
        for (const [c, i] of [[ca, k.i], [cb, k.j]]) for (const d of [-4, 4]) { const q = c[Math.max(0, Math.min(c.length - 1, i + d))]; dirs.push(Math.atan2(q[0] - k.x, q[1] - k.z)); }
        const names = [...new Set([...ends[k.a], ...ends[k.b]].filter(Boolean).map(p => p.name))];
        // the post on the corner between the ways
        const bis = Math.atan2(Math.sin(dirs[0]) + Math.sin(dirs[2]), Math.cos(dirs[0]) + Math.cos(dirs[2])) + Math.PI;
        const px = k.x + Math.sin(bis) * 7, pz = k.z + Math.cos(bis) * 7;
        if (dry(px, pz) && free(px, pz, 4)) place(`crossing_${n}`, 'A crossroads', px, pz, 5, (K, map) => { K.signpost(0, 0, dirs); map.stations.push({ mode: 'sign', text: `A signpost at the crossroads. ${names.join(' · ')}.`, pos: new THREE.Vector3(Math.sin(bis) * 1, K.H(Math.sin(bis), Math.cos(bis)), Math.cos(bis)) }); });
        // an inn on the first crossing out in the country; a gibbet at the next
        const ix = k.x + Math.sin(bis) * 26, iz = k.z + Math.cos(bis) * 26;
        if (n % 2 === 0 && dry(ix, iz, 2) && flatness(ix, iz, 8) < 4 && free(ix, iz, 18)) {
            place(`inn_${n}`, 'A wayside inn', ix, iz, 24, (K, map) => {
                const ry = bis + Math.PI, inn = K.house(0, 0, ry, { w: 12, d: 8, storeys: 2, roof: C.slate, wall: C.plaster });
                K.barn(Math.sin(ry + Math.PI / 2) * 13, Math.cos(ry + Math.PI / 2) * 13, ry, { w: 7, d: 6 });
                const [dx, dz] = inn.door, sx = dx + Math.sin(ry + Math.PI / 2) * 3, sz = dz + Math.cos(ry + Math.PI / 2) * 3;
                K.box(C.darkWood, sx, K.H(sx, sz), sz, 0.18, 3.2, 0.18); K.box(C.red, sx + Math.sin(ry) * 0.6, K.H(sx, sz) + 2.2, sz + Math.cos(ry) * 0.6, 0.06, 0.7, 1.0, ry + Math.PI / 2);
                const fx = dx - Math.sin(ry + Math.PI / 2) * 5, fz = dz - Math.cos(ry + Math.PI / 2) * 5, flame = K.fire(fx, fz);
                for (const s of [-1, 1]) K.log(fx + s * 2, fz + 1.4, 0.3 * s);
                map.stations.push({ mode: 'campfire', pos: new THREE.Vector3(fx + 1.2, K.H(fx + 1.2, fz), fz) });
                map.stations.push({ mode: 'bed', pos: new THREE.Vector3(dx, inn.y, dz) });
                map.mapInfo.landmarks.push({ name: 'A wayside inn', x: 0, z: 0, icon: 'house' });
                map.update = t => { flame.scale.y = 1 + Math.sin(t * 11) * 0.12 + Math.sin(t * 7.3) * 0.08; };
            }, { silent: false });
        } else if (n % 2 === 1 && dry(ix, iz, 1.5) && free(ix, iz, 6)) {
            place(`gibbet_${n}`, 'A gibbet', ix * 0.6 + k.x * 0.4, iz * 0.6 + k.z * 0.4, 6, (K, map) => { const cage = K.gibbet(0, 0, bis); map.update = t => { cage.rotation.y = bis + Math.sin(t * 0.7) * 0.25; }; });
        }
    });

    // inns half-way along the longest roads, far from any town (the roads meet only in the towns)
    let innN = 0;
    roads.map((c, ri) => ({ c, ri, L: arc(c).at(-1) })).sort((p, q) => q.L - p.L).forEach(({ c, ri }) => {
        if (innN >= 3) return;
        let bi = -1, bd = 0;
        for (let i = 10; i < c.length - 10; i++) { const p = nearestPlace(c[i][0], c[i][1], 5000), d = p ? Math.hypot(p.x - c[i][0], p.z - c[i][1]) : 5000; if (d > bd && !avoid(c[i][0], c[i][1], 200)) { bd = d; bi = i; } }
        if (bi < 0 || bd < 700) return;
        for (const s of [1, -1]) for (const off of [0, 6, -6, 12, -12]) {
            const i = Math.max(1, Math.min(c.length - 2, bi + off)), { nx, nz, tx, tz } = side(c, i, s), ix = c[i][0] + nx * 22, iz = c[i][1] + nz * 22;
            if (!dry(ix, iz, 2) || flatness(ix, iz, 9) > 4 || !free(ix, iz, 40) || riverDist(ix, iz) < 30) continue;
            const n = innN++, ry = Math.atan2(-nx, -nz);
            place(`inn_${n}`, 'A wayside inn', ix, iz, 24, (K, map) => {
                const inn = K.house(0, 0, ry, { w: 12, d: 8, storeys: 2, roof: C.slate, wall: C.plaster });
                K.barn(tx * 13, tz * 13, ry, { w: 7, d: 6 });
                const [dx, dz] = inn.door, sx = dx - tx * 3, sz = dz - tz * 3;
                K.box(C.darkWood, sx, K.H(sx, sz), sz, 0.18, 3.2, 0.18); K.box(C.red, sx, K.H(sx, sz) + 2.2, sz, 1.0, 0.7, 0.06, ry);
                const fx = dx - tx * 6 - nx * 3, fz = dz - tz * 6 - nz * 3, flame = K.fire(fx, fz);
                K.log(fx + 2, fz, 0.3); K.log(fx - 2, fz, -0.3);
                map.stations.push({ mode: 'campfire', pos: new THREE.Vector3(fx + 1.2, K.H(fx + 1.2, fz), fz) });
                map.stations.push({ mode: 'bed', pos: new THREE.Vector3(dx, inn.y, dz) });
                map.mapInfo.landmarks.push({ name: 'A wayside inn', x: 0, z: 0, icon: 'house' });
                // the innkeeper at the door (a room for the night), a traveller by the fire
                const kx = dx - nx * 1.6 + tx * 1.4, kz = dz - nz * 1.6 + tz * 1.4;
                map.town = createVillagers({ scene: map.scene, map, people: [
                    { name: 'Innkeeper', role: 'innkeeper', x: kx, z: kz, facing: Math.atan2(-nx, -nz), price: 8, greeting: 'Off the road, are you? A bed and a hot meal for the night — 8 gold.' },
                    { name: 'Traveller', role: 'villager', x: fx + 1.8, z: fz + 1.2, facing: Math.atan2(-1.8, -1.2), lines: ['Bandits on the roads again. They watch from the hills, then come down where the road narrows.', 'Every milestone between here and the next town, I count. It helps.', 'Pray at the shrines by the road — it does you good, whoever is listening.'] },
                ] });
                map.update = (t, dt) => { flame.scale.y = 1 + Math.sin(t * 11) * 0.12 + Math.sin(t * 7.3) * 0.08; map.town.update(dt); };
            }, { silent: false });
            // a gibbet a little way on, where the road leaves the inn behind
            const j = Math.min(c.length - 2, i + 9), g = side(c, j, -s), gx = c[j][0] + g.nx * 6, gz = c[j][1] + g.nz * 6;
            if (n % 2 === 0 && dry(gx, gz) && free(gx, gz, 4)) place(`gibbet_${n}`, 'A gibbet', gx, gz, 6, (K, map) => { const a = Math.atan2(g.tx, g.tz), cage = K.gibbet(0, 0, a); map.update = t => { cage.rotation.y = a + Math.sin(t * 0.7) * 0.25; }; });
            return;
        }
    });

    // ---- farmsteads: beside the roads near the towns ----
    let farmN = 0;
    roads.forEach((c, ri) => {
        const A = arc(c); let here = 0;
        for (let i = 6; i < c.length - 6 && farmN < 16 && here < 3; i += 5) {
            const p = nearestPlace(c[i][0], c[i][1], 1600); if (!p) continue;
            const dp = Math.hypot(p.x - c[i][0], p.z - c[i][1]); if (dp < 250 || dp > 1400) continue;
            const s = hash(c[i][0], c[i][1]) > 0.5 ? 1 : -1, { nx, nz, tx, tz } = side(c, i, s), x = c[i][0] + nx * 52, z = c[i][1] + nz * 52;
            if (avoid(x, z, 70) || !free(x, z, 240) || !dry(x, z, 2) || H(x, z) > 46 || flatness(x, z, 40) > 9 || riverDist(x, z) < 50 || roadNear(x + nx * 40, z + nz * 40) < 20) continue;
            const ry = Math.atan2(tx, tz), u = [tx, tz], v = [nx, nz], n = farmN++; here++;
            const at = (a, b) => [u[0] * a + v[0] * b, u[1] * a + v[1] * b];   // local: a along the road, b away from it
            const kinds = ['wheat', 'barley', 'cabbage', 'tilled'], fl = [];
            for (const [a0, w] of [[-34, 22], [-9, 22], [16, 22]]) { const k = kinds[(n + fl.length) % kinds.length], [fx, fz] = at(a0 + w / 2, 22); fl.push({ x: fx, z: fz, w, d: 30, kind: k }); fields.push({ x: x + fx, z: z + fz, ry, w, d: 30, kind: k }); }
            const animal = ['sheep', 'cow', 'pig', 'goat'][n % 4];
            void A;
            place(`farm_${n}`, 'A farmstead', x, z, 64, (K, map, rng) => {
                const houseAt = at(-8, -16), barnAt = at(8, -14), penAt = at(28, -8);
                K.house(houseAt[0], houseAt[1], ry + Math.PI, { w: 8, d: 6, roof: n % 3 ? C.thatch : C.tile });
                K.barn(barnAt[0], barnAt[1], ry + Math.PI);
                for (const f of fl) { K.crops(f.x, f.z, f.w - 2, f.d - 2, ry + Math.PI / 2, f.kind); }
                const sc = fl[n % fl.length]; K.scarecrow(sc.x, sc.z, ry);
                for (const [a, b] of [[16, -6], [18, -3]]) { const [hx, hz] = at(a, b); K.haystack(hx, hz); }
                // the pen: a fence round it, its gate toward the yard
                const penPts = [[-7, -6], [7, -6], [7, 6], [-7, 6]].map(([a, b]) => { const [px, pz] = at(a, b); return [penAt[0] + px, penAt[1] + pz]; });
                K.fence(penPts, 3);
                const inPen = (lx, lz) => { const dx = lx - penAt[0], dz = lz - penAt[1], a = dx * u[0] + dz * u[1], b = dx * v[0] + dz * v[1]; return Math.abs(a) < 6.2 && Math.abs(b) < 5.2; };
                void inPen;
                const pen = { x: penAt[0], z: penAt[1], r: 4.6 }, posts = [0, 1, 2].map(() => ({ x: penAt[0] + (rng() - 0.5) * 6, z: penAt[1] + (rng() - 0.5) * 5, pen }));
                try { map.hittables.push(...createAnimals({ scene: map.scene, map, rng, type: animal, posts })); } catch (e) { console.warn('farm animals', animal, e); }
                const yard = { x: houseAt[0], z: houseAt[1], r: 9 };
                try { map.hittables.push(...createAnimals({ scene: map.scene, map, rng, type: 'chicken', posts: [0, 1].map(() => ({ x: houseAt[0] + (rng() - 0.5) * 6, z: houseAt[1] + (rng() - 0.5) * 6, pen: yard })) })); } catch (e) { console.warn('farm hens', e); }
                let mill = null;
                if (n % 3 === 0) { const [mx, mz] = at(-30, -8); mill = K.windmill(mx, mz, ry + Math.PI); }
                map.mapInfo.landmarks.push({ name: 'A farmstead', x: houseAt[0], z: houseAt[1], icon: 'house' });
                const [fx0, fz0] = at(0, 5);   // (in the yard, between the house and the road)
                map.town = createVillagers({ scene: map.scene, map, rng, people: [
                    { name: n % 2 ? 'Farmer' : 'Farmwife', role: 'merchant', archetype: 'peasant', catalog: 'farm', x: houseAt[0] + fx0, z: houseAt[1] + fz0, facing: ry, wander: 3,
                      greeting: 'Fresh from the field this morning. Eggs, milk, whatever the ground gave us.' },
                ] });
                map.update = (t, dt, ctx) => { if (mill) mill.rotation.z = t * 0.6; for (const h of map.hittables) h.update(dt, ctx); map.town.update(dt); };
            });
        }
    });

    // ---- bandit camps, back from the roads; an ambush by the nearest road ----
    let campN = 0;
    for (let gz = -5200; gz <= 5200 && campN < 7; gz += 170) for (let gx = -5200; gx <= 5200 && campN < 7; gx += 170) {
        const x = gx + (hash(gx, gz) - 0.5) * 120, z = gz + (hash(gz, gx) - 0.5) * 120;
        if (hash(x * 0.3, z * 0.7) > 0.12) continue;   // (sparse, scattered)
        const rn = roadNear(x, z); if (rn < 200 || rn > 560) continue;
        if (avoid(x, z, 260) || !dry(x, z, 3) || H(x, z) > 60 || flatness(x, z, 16) > 3.2 || riverDist(x, z) < 70 || !free(x, z, 900)) continue;
        // the nearest road point, for the gap's facing and the ambush
        let best = null; for (const c of roads) for (const q of c) { const d = Math.hypot(q[0] - x, q[1] - z); if ((!best || d < best.d) && !avoid(q[0], q[1], 50) && dry(q[0], q[1], 1)) best = { d, q }; }
        if (!best) continue;
        const n = campN++, toRoad = Math.atan2(best.q[0] - x, best.q[1] - z);
        place(`bandit_camp_${n}`, 'A bandit camp', x, z, 26, (K, map, rng) => {
            K.palisade(14, Math.atan2(Math.cos(toRoad), Math.sin(toRoad)) /* (palisade angles are atan2(z, x)) */);
            const flame = K.fire(0, 0);
            map.stations.push({ mode: 'campfire', pos: new THREE.Vector3(1.3, K.H(1.3, 0), 0) });
            const tents = [C.canvas, C.canvas2, C.canvas3];
            for (let k = 0; k < 4; k++) { const a = toRoad + Math.PI * (0.45 + k * 0.37), tx = Math.sin(a) * 8, tz = Math.cos(a) * 8; K.tent(tx, tz, a, tents[k % 3]); }
            for (let k = 0; k < 3; k++) { const a = toRoad + 0.8 + k * 0.5; K.crate(Math.sin(a) * 10.5, Math.cos(a) * 10.5, a); }
            K.log(2.5, 1.5, 0.4); K.log(-2.4, -1.2, 2.1);
            const ca = toRoad + Math.PI, cpos = K.chest(Math.sin(ca) * 10, Math.cos(ca) * 10, ca + Math.PI);
            map.stations.push({ mode: 'chest', key: `bandit_camp_${n}`, title: 'What the bandits took', pos: cpos,
                seed: [['health_potion', 2], ['mana_potion', 1], [['leather_gloves', 'leather_boots', 'wool_scarf', 'silver_ring', 'leather_bracers', 'leather_jerkin'][n % 6], 1], [['travellers_hood', 'wool_breeches', 'belt_and_pouches', 'kettle_hat', 'brigandine', 'steel_gorget'][n % 6], 1], ['regen_potion', 1]] });
            const posts = [0, 1, 2, 3].map(k => { const a = toRoad + k * 1.6 + 0.5; return { x: Math.sin(a) * 5.5, z: Math.cos(a) * 5.5 }; });
            posts.push({ x: Math.sin(ca) * 7, z: Math.cos(ca) * 7, boss: true, name: 'Brigand Captain' });
            map.hittables.push(...createBeasts({ scene: map.scene, map, rng, type: 'scout', posts }));
            map.mapInfo.landmarks.push({ name: 'A bandit camp', x: 0, z: 0, icon: 'camp' });
            map.update = (t, dt, ctx) => { flame.scale.y = 1 + Math.sin(t * 11) * 0.12 + Math.sin(t * 7.3) * 0.08; for (const h of map.hittables) h.update(dt, ctx); };
        }, { silent: false });
        // the ambush: a few of them lying in wait among rocks, a little off the road toward the camp
        const ax = best.q[0] + (x - best.q[0]) / best.d * 16, az = best.q[1] + (z - best.q[1]) / best.d * 16;
        if (dry(ax, az) && free(ax, az, 10)) place(`ambush_${n}`, 'An ambush', ax, az, 14, (K, map, rng) => {
            for (let k = 0; k < 4; k++) { const a = k * 1.7 + rng(), r = 3 + rng() * 3, rx = Math.cos(a) * r, rz = Math.sin(a) * r; const o = K.put(new THREE.DodecahedronGeometry(0.9 + rng() * 0.6, 0), new THREE.MeshStandardMaterial({ color: 0x7a766e, flatShading: true }), rx, K.H(rx, rz) + 0.4, rz, a); o.scale.y = 0.7; K.post(rx, rz, 1.0, K.H(rx, rz) - 1, K.H(rx, rz) + 1.2); }
            map.hittables.push(...createBeasts({ scene: map.scene, map, rng, type: 'scout', posts: [{ x: 1.5, z: 1 }, { x: -2, z: -1.5 }, { x: 0.5, z: -3 }] }));
        });
    }

    // ---- standing stones, ruins, a hunter's lodge, a shepherd's hut ----
    const extras = [['stones', 4, [150, 700], [14, 70]], ['ruins', 4, [120, 600], [4, 50]], ['lodge', 2, [180, 600], [6, 40]], ['hut', 2, [200, 700], [18, 60]]];
    for (const [kind, want, [r0, r1], [h0, h1]] of extras) {
        let got = 0;
        for (let k = 0; k < 4000 && got < want; k++) {
            const x = (hash(k * 1.31, kind.length * 7.7) - 0.5) * 9800, z = (hash(kind.length * 3.3, k * 2.17) - 0.5) * 9800, rn = roadNear(x, z), h = H(x, z);
            if (rn < r0 || rn > r1 || h < h0 || h > h1 || avoid(x, z, 150) || !free(x, z, 500) || riverDist(x, z) < 40 || flatness(x, z, 9) > 4) continue;
            const n = got++;
            if (kind === 'stones') place(`stones_${n}`, 'Standing stones', x, z, 14, (K, map, rng) => { const m = 7 + Math.floor(rng() * 4); for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2; K.stone(Math.cos(a) * 8, Math.sin(a) * 8, 2.2 + rng() * 2.2, a); } K.stone(0, 0, 1.0, 0); map.mapInfo.landmarks.push({ name: 'Standing stones', x: 0, z: 0, icon: 'stones' }); });
            if (kind === 'ruins') place(`ruins_${n}`, 'Old ruins', x, z, 16, (K, map, rng) => { const w = 9 + rng() * 5, d = 7 + rng() * 4; const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]; for (let i = 0; i < 4; i++) if (i !== 2 || rng() < 0.3) K.ruinWall(...pts[i], ...pts[(i + 1) % 4], 1.5 + rng() * 2.5); for (let i = 0; i < 5; i++) K.crate(-w / 2 + rng() * w, d / 2 + 2 + rng() * 3, rng() * 3, 0.5); map.mapInfo.landmarks.push({ name: 'Old ruins', x: 0, z: 0, icon: 'stones' }); });
            if (kind === 'lodge') place(`lodge_${n}`, "A hunter's lodge", x, z, 12, (K, map) => { K.house(0, 0, 0.6 * n, { w: 6, d: 5, roof: C.thatch, wall: C.darkWood, chimney: true }); K.log(4.5, 2, 0.2); K.log(4.6, 2.6, 0.25); map.stations.push({ mode: 'campfire', pos: new THREE.Vector3(0, K.H(0, 4.5), 4.5) }); K.fire(0, 5.5); });
            if (kind === 'hut') place(`hut_${n}`, "A shepherd's hut", x, z, 26, (K, map, rng) => {
                K.house(0, 0, 1.1 * n, { w: 5, d: 4, roof: C.thatch, wall: C.stone, chimney: false });
                map.hittables.push(...createAnimals({ scene: map.scene, map, rng, type: 'sheep', posts: [0, 1, 2, 3].map(k => ({ x: Math.cos(k * 1.6) * 12, z: Math.sin(k * 1.6) * 12, pen: { x: 0, z: 0, r: 20 } })) }));
                map.update = (t, dt, ctx) => { for (const h of map.hittables) h.update(dt, ctx); };
            });
        }
    }

    // ---- the waters: sharks off the coast (a fin cutting the water — they bite only what swims), pale fish in the lake ----
    const lake = places.find(p => p.name === 'Lake Aethera');
    const wetAt = (x, z) => H(x, z) < WATER - 1.4;
    const shoreDist = (x, z) => { for (let r = 20; r <= 260; r += 20) for (let a = 0; a < 8; a++) if (!wetAt(x + Math.cos(a * 0.785) * r, z + Math.sin(a * 0.785) * r)) return r; return 999; };
    const waters = memo('waters', () => { const waters = [];   /* (the spots, kept with the baked land: ~6,000 tries scanning the shore were seconds on a phone) */
    for (let k = 0; k < 6000 && waters.filter(w => w.kind === 'shark').length < 6; k++) {
        const x = (hash(k * 0.913, 4.1) - 0.5) * 10400, z = (hash(7.7, k * 1.37) - 0.5) * 10400;
        if (!wetAt(x, z) || H(x, z) > WATER - 6 || (lake && Math.hypot(lake.x - x, lake.z - z) < 2000) || riverDist(x, z) < 200) continue;
        const sd = shoreDist(x, z); if (sd < 60 || sd > 260 || waters.some(w => Math.hypot(w.x - x, w.z - z) < 900)) continue;
        waters.push({ kind: 'shark', x, z, n: 2 });
    }
    if (lake) for (let k = 0; k < 4000 && waters.filter(w => w.kind === 'cave_fish').length < 4; k++) {
        const a = hash(k * 0.71, 2.3) * Math.PI * 2, r = 80 + hash(3.1, k * 0.53) * 700, x = lake.x + Math.cos(a) * r, z = lake.z + Math.sin(a) * r;
        if (!wetAt(x, z) || H(x, z) > WATER - 2.2 || waters.some(w => Math.hypot(w.x - x, w.z - z) < 220)) continue;
        waters.push({ kind: 'cave_fish', x, z, n: 5 });
    }
    return waters; });
    waters.forEach((w, n) => {
        const st = prepStamp({ id: `waters_${w.kind}_${n}`, overlay: true, silent: true, heightAt: (lx, lz) => H(lx + w.x, lz + w.z), ox: w.x, oy: 0, oz: w.z, rect: [-60, -60, 60, 60], wake: w.kind === 'shark' ? 220 : 120, round: 2.2, wobble: 0.05,
            make: () => {
                const map = overlayMap(`waters_${w.kind}_${n}`, w.kind === 'shark' ? 'Shark waters' : 'The lake', w.x, w.z, H, { swimming: (lx, lz) => wetAt(lx + w.x, lz + w.z), waterAt: () => WATER }), rng = mulberry32(n * 97 + 5);
                const posts = []; for (let i = 0; i < w.n; i++) { const a = rng() * 6.28, r = rng() * (w.kind === 'shark' ? 25 : 14); if (wetAt(w.x + Math.cos(a) * r, w.z + Math.sin(a) * r)) posts.push({ x: Math.cos(a) * r, z: Math.sin(a) * r }); }
                if (!posts.length) posts.push({ x: 0, z: 0 });
                map.hittables.push(...createBeasts({ scene: map.scene, map, rng, type: w.kind, posts }));
                map.update = (t, dt, ctx) => { for (const h of map.hittables) h.update(dt, ctx); };
                return map;
            } });
        out.push(st);
    });

    // the fields' ground (for the land's colours): which field a point is in, and which row
    const FG = new Map(), FC = 64;
    for (const f of fields) { const r = Math.hypot(f.w, f.d) / 2; for (let i = Math.floor((f.x - r) / FC); i <= Math.floor((f.x + r) / FC); i++) for (let j = Math.floor((f.z - r) / FC); j <= Math.floor((f.z + r) / FC); j++) { const k = i + ',' + j; if (!FG.has(k)) FG.set(k, []); FG.get(k).push(f); } }
    const fieldAt = (x, z) => {
        for (const f of FG.get(Math.floor(x / FC) + ',' + Math.floor(z / FC)) ?? []) {
            const dx = x - f.x, dz = z - f.z, s = Math.sin(f.ry), c = Math.cos(f.ry), a = dx * s + dz * c, b = dx * c - dz * s;   // a: along the road, b: across
            if (Math.abs(a) < f.w / 2 && Math.abs(b) < f.d / 2) return { f, row: Math.floor((a + f.w / 2) / 1.4) };
        }
        return null;
    };
    return { stamps: out, fieldAt };
}

export const FIELD_COLOURS = { wheat: ['#b89a48', '#a08838'], barley: ['#a8a450', '#968f40'], cabbage: ['#5a6a34', '#6a5038'], tilled: ['#6a5038', '#5a4430'] };
