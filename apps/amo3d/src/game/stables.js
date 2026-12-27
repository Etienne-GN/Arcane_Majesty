// Stables (0.68 Mounts, H1, 2026-12-17): one beside the road just outside each town of the open world — a fenced
// paddock, a shed, a trough, and a horse of the town's breed waiting in it. G at the gate: buy a horse (the town's
// breeds and coats, packages/rules horses.js), choose which of yours to ride, call it here, rename it.
// Your horses live in the save (stats.flags.horses, flags.horseActive); Eldrin's own bay is always his.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { horses as H } from '@rules';
import { flat } from '../engine/lib.js';
import { createCharacter } from '../content/models/character.js';
import { ARCHETYPES } from '../content/models/archetypes.js';
import { personLook } from '../content/people.js';
import { edgeDist } from '../engine/stream.js';
import { ROAD_CURVES, WATER } from '../content/world/eldoria.js';
import { CANAL_LINE } from '../content/thaloriaCity.js';
import { CITY as CITY_AT } from '../content/world/thaloriaGorge.js';

const SHOW_R = 340;   // (built and drawn within this; hidden beyond)
const TOWN_NAME = { thaloria: 'Thaloria', the_crossroads: 'the Crossroads', emerald_fields: 'the Emerald Fields', duskmeet: 'Duskmeet',
    port_silver: 'Port Silver', graywatch: 'Graywatch', new_ravenspire: 'New Ravenspire', coldhearth: 'Coldhearth' };

/** Where a town's stable stands: beside a road coming in, just out of the town, on ground level enough for its yard. */
function findSite(m, st, far = false) {   /* far: the second try (0.69: New Ravenspire's roads come in from far off) — any road point out to 400 m, farther off the road */
    if (!far) return findSite0(m, st, false) ?? findSite0(m, st, true);
    return findSite0(m, st, true);
}
function findSite0(m, st, far) {
    let best = null;
    for (const c of ROAD_CURVES) for (let i = 1; i < c.length - 1; i++) {
        const [x, z] = c[i], d = edgeDist(st, x, z); if (d < (far ? 6 : 14) || d > (far ? 400 : 160)) continue;
        const dx = c[i + 1][0] - c[i - 1][0], dz = c[i + 1][1] - c[i - 1][1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
        for (const s of [1, -1]) for (const off of far ? [22, 30, 40, 55, 70] : [22, 30, 40]) {
            const px = x + nx * s * off, pz = z + nz * s * off;
            if (edgeDist(st, px, pz) < 18) continue;
            if (st.id === 'thaloria_lower' || st.id === 'thaloria') { const cx = px - CITY_AT.x, cz = pz - CITY_AT.z; if (CANAL_LINE.some(([qx, qz]) => Math.hypot(qx - cx, qz - cz) < 30)) continue; }   /* (0.69: Thaloria's canal) */
            let free = true; for (const o of m.stamps ?? []) { if (px < o.X0 - 40 || px > o.X1 + 40 || pz < o.Z0 - 40 || pz > o.Z1 + 40) continue; if (edgeDist(o, px, pz) < 22) { free = false; break; } }   /* (never inside another place: the Lower Town, a farm) */
            if (!free) continue;
            const hs = []; for (const a of [-12, -6, 0, 6, 12]) for (const b of [-16, -8, 0, 8]) hs.push(m.heightAt(px + a, pz + b));
            const lo = Math.min(...hs), hi = Math.max(...hs); if (lo < WATER + 0.8) continue;
            let clear = true; for (const c2 of ROAD_CURVES) { for (const q of c2) if (Math.hypot(q[0] - px, q[1] - pz) < 17) { clear = false; break; } if (!clear) break; }
            if (!clear) continue;
            const score = (hi - lo) * 40 + d * 0.15 + off * 0.2;   /* (flat ground first — the user, 2026-12-17: "move it to a flat spot") */
            if (!best || score < best.score) best = { x: px, z: pz, y: m.heightAt(px, pz), score, spread: hi - lo, face: Math.atan2(-nx * s, -nz * s) };   // (the gate faces the road)
        }
    }
    return best;
}

const box = (w, h, d, x, y, z, col, ry = 0, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z);
    const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = 0.9 + ((i / 6 | 0) % 3) * 0.05; a.set([c.r * k, c.g * k, c.b * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };

// The yard, in its own frame (x across, +z toward the road): a timber barn of six stalls on a stone footing at the back
// (x ±10, z −17…−9), the paddock in front of it (x ±13, z −9…+6) fenced on three sides with a gate to the road, a
// trough, hay; the stable master at the gate. One merged mesh.
const STALLS = [-8.3, -5, -1.7, 1.7, 5, 8.3].map(x => ({ x, z: -12.2, ry: 0 }));
const LOOSE = [{ x: -9, z: -3, ry: 0.6 }, { x: 7.5, z: -5, ry: -1.9 }, { x: -4, z: 2.5, ry: 2.6 }, { x: 10, z: 1.5, ry: -0.4 }];
function buildYard(heightAt, ox, oz, face) {
    const parts = [], wood = '#6b4a2e', dark = '#4a3220', roof = '#8a4030', straw = '#c8a860', stone = '#8a857a', plank = '#7a5636';
    const cos = Math.cos(face), sin = Math.sin(face), gy = (lx, lz) => heightAt(ox + lx * cos + lz * sin, oz - lx * sin + lz * cos);
    const y0 = gy(0, 0), at = (lx, lz) => gy(lx, lz) - y0;
    const post = (lx, lz) => parts.push(box(0.18, 2.2, 0.18, lx, at(lx, lz) + 0.45, lz, dark));
    const rail = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2, ry = Math.atan2(bx - ax, bz - az) + Math.PI / 2, y = at(mx, mz);
        for (const h of [0.6, 1.15]) parts.push(box(L + 0.1, 0.11, 0.08, mx, y + h, mz, wood, ry)); };
    const fence = (ax, az, bx, bz, gap = null) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2.5));
        for (let k = 0; k <= n; k++) post(ax + (bx - ax) * k / n, az + (bz - az) * k / n);
        for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, mx = ax + (bx - ax) * (u0 + u1) / 2; if (gap && Math.abs(mx - gap) < 1.6) continue; rail(ax + (bx - ax) * u0, az + (bz - az) * u0, ax + (bx - ax) * u1, az + (bz - az) * u1); } };
    fence(-13, -9, -13, 6); fence(13, -9, 13, 6); fence(-13, 6, 13, 6, 0); fence(-13, -9, -10, -9); fence(10, -9, 13, -9);   /* (to the barn's ends) */
    /* the barn: a stone footing deep enough for a slope, plank walls, six open stalls toward the paddock, a pitched roof */
    let by = -Infinity, lo = Infinity; for (const a of [-10, -5, 0, 5, 10]) for (const b of [-17, -13, -9]) { const h = at(a, b); by = Math.max(by, h); lo = Math.min(lo, h); }   /* (the floor on the yard's highest corner: never sunk into a slope — the user, 2026-12-17) */
    by += 0.15; const foot = by - lo + 1.2;
    parts.push(box(20.4, foot, 8.4, 0, by + 0.3 - foot / 2, -13, stone));   // (the footing, down into the lowest ground)
    parts.push(box(20, 0.08, 7.6, 0, by + 0.32, -13, straw));
    parts.push(box(20, 3.2, 0.2, 0, by + 1.9, -16.9, plank));   // (the back wall)
    for (const sx of [-1, 1]) {   // (the ends: a wall, and a gable up to the ridge)
        parts.push(box(0.2, 3.2, 8, sx * 9.9, by + 1.9, -13, plank));
        const sh = new THREE.Shape([new THREE.Vector2(-4.9, 0), new THREE.Vector2(4.9, 0), new THREE.Vector2(0, Math.tan(0.5) * 4.9)]);
        const gb = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }).toNonIndexed(); gb.rotateY(Math.PI / 2); gb.translate(sx * 9.9 - 0.1, by + 3.5, -13);
        const c = new THREE.Color(plank), n = gb.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r * 0.92, c.g * 0.92, c.b * 0.92], i * 3);
        gb.setAttribute('color', new THREE.BufferAttribute(a, 3)); gb.deleteAttribute('uv'); parts.push(gb);
    }
    for (const x of [-10, -6.65, -3.35, 0, 3.35, 6.65, 10]) { parts.push(box(0.26, 3.6, 0.26, x, by + 2.1, -9.1, dark)); if (Math.abs(x) < 10) parts.push(box(0.12, 1.6, 6.4, x, by + 1.1, -12.8, plank)); }   // (the front posts; the stalls' dividers)
    parts.push(box(20.4, 0.3, 0.3, 0, by + 3.85, -9.1, dark));   // (the lintel)
    const pitch = 0.5, half = 4.9;
    for (const sz of [-1, 1]) parts.push(box(21.4, 0.16, half / Math.cos(pitch) + 0.3, 0, by + 3.95 + Math.tan(pitch) * half / 2 + 0.05, -13 + sz * half / 2, roof, 0, sz * pitch));
    parts.push(box(21.6, 0.22, 0.3, 0, by + 3.95 + Math.tan(pitch) * half, -13, dark));   // (the ridge)
    /* in the paddock: a long trough, hay bales, a hay rack; by the gate a mounting block and a sign */
    const ty = at(6, -6.5); parts.push(box(3.2, 0.5, 0.1, 6, ty + 0.25, -6.2, dark), box(3.2, 0.5, 0.1, 6, ty + 0.25, -6.8, dark), box(0.1, 0.49, 0.5, 4.45, ty + 0.245, -6.5, dark), box(0.1, 0.49, 0.5, 7.55, ty + 0.245, -6.5, dark), box(3, 0.36, 0.5, 6, ty + 0.2, -6.5, '#4a86a0'));   /* (hollow: the water below the rim) */
    for (const [hx, hz] of [[-11, -7.2], [-9.8, -7.4], [-10.4, -7.2]]) { const hy = at(hx, hz); parts.push(box(1.1, 0.6, 0.7, hx, hy + 0.3 + (hx === -10.4 ? 0.6 : 0), hz, straw)); }
    const ry2 = at(-2, -7.8); parts.push(box(2.4, 1.1, 0.5, -2, ry2 + 0.9, -7.8, straw), box(2.6, 0.12, 0.6, -2, ry2 + 1.5, -7.8, dark));
    const sy = at(-3, 7.2); parts.push(box(0.16, 2.6, 0.16, -3, sy + 1.2, 7.2, dark), box(1.6, 0.7, 0.08, -3, sy + 2.2, 7.2, '#8a6a40'));
    parts.push(box(1, 0.5, 0.8, 2, at(2, 7.5) + 0.25, 7.5, stone));
    const mesh = new THREE.Mesh(mergeGeometries(parts), flat(0xffffff, { vertexColors: true }));
    mesh.castShadow = mesh.receiveShadow = true;
    const W = (lx, lz) => ({ x: ox + lx * cos + lz * sin, z: oz - lx * sin + lz * cos });
    return { mesh, y0, by, at, W, master: W(3.6, 7.6), pen: W(10, 3.5) };
}

export function createStables({ stats, hud, dialogue, save, buildHorse, isEldrin = () => true, moreChoices = () => [], onHorseChanged = () => {}, callHere = () => {} }) {
    let sites = null, mapRef = null;
    const flags = () => (stats.flags ??= {});
    const mine = () => H.owned(flags(), { eldrin: isEldrin() });
    const active = () => { const l = mine(), h = l.find(q => q.id === flags().horseActive) ?? l[0] ?? null; return h?.id === 'eldrin' && flags().eldrinHorseName ? { ...h, name: flags().eldrinHorseName } : h; };

    function setup(m) {
        if (mapRef === m) return; mapRef = m; sites = [];
        for (const id of Object.keys(H.STABLES)) { const st = m.stamps?.find(s => s.id === id); if (!st) continue; const s = findSite(m, st); if (s) { sites.push({ id, ...s, built: null }); m.addClearing?.(s.x - Math.sin(s.face) * 4, s.z - Math.cos(s.face) * 4, 22); } }   /* (no trees in the yard) */
    }
    function build(m, s) {
        const P = buildYard((x, z) => m.heightAt(x, z), s.x, s.z, s.face), g = new THREE.Group();
        g.position.set(s.x, P.y0, s.z); g.rotation.y = s.face; g.add(P.mesh); m.scene.add(g);
        /* the horses for sale: in the stalls, then loose in the paddock (each a breed and coat this town sells) */
        const horses = [], sale = H.forSale(s.id);
        const spots = [...STALLS.map(p => ({ ...p, y: P.by + 0.36 })), ...LOOSE.map(p => ({ ...p, y: P.at(p.x, p.z) }))];
        for (let k = 0; k < spots.length; k++) {
            const o = sale[k % sale.length], C = H.COATS[o?.coat ?? 'bay'], hm = buildHorse({ coat: C.coat, mane: C.mane });   /* (null while the horse model loads) */
            if (!hm) break; const sp = spots[k]; hm.root.position.set(sp.x, sp.y, sp.z); hm.root.rotation.y = sp.ry; g.add(hm.root); horses.push({ hm, ph: k * 1.7 });
        }
        /* the stable master at the gate */
        let master = null;
        try { const A = ARCHETYPES.villager ?? ARCHETYPES.peasant; master = createCharacter(personLook(`stable_master_${s.id ?? Math.round(P.master.x)}`, JSON.parse(JSON.stringify(A.look ?? A)))); } catch { master = null; }
        const mp = new THREE.Vector3(P.master.x, m.heightAt(P.master.x, P.master.z), P.master.z);
        if (master) { master.root.position.copy(mp); master.root.rotation.y = s.face; m.scene.add(master.root); }
        const station = { mode: 'stable', title: 'Stable master', stable: s.id, pos: mp };
        m.stations.push(station);
        /* the fence and the barn's walls stop you (and a horse): the gate is the way in */
        for (const [ax, az, bx, bz] of [[-13, -9, -13, 6], [13, -9, 13, 6], [-13, 6, -2.6, 6], [2.6, 6, 13, 6], [-13, -9, -10, -9], [10, -9, 13, -9], [-10, -17, 10, -17], [-10, -17, -10, -9], [10, -17, 10, -9]]) {
            const A = P.W(ax, az), B = P.W(bx, bz); m.addWall?.({ ax: A.x, az: A.z, bx: B.x, bz: B.z, r: 0.25 });
        }
        s.built = { g, horses, master, station, pen: P.pen };
    }
    function update(m, pos, dt) {
        if (!m?.stamps) return; setup(m);
        for (const s of sites) {
            const d = Math.hypot(s.x - pos.x, s.z - pos.z);
            if (!s.built && d < SHOW_R) build(m, s);
            if (s.built) { const on = d < SHOW_R + 40; s.built.g.visible = on; if (s.built.master) s.built.master.root.visible = on && d < 160;
                if (on && d < 120) { for (const h of s.built.horses) h.hm.update?.(dt, 0); s.built.master?.update?.(dt, { speed: 0 }); } }
        }
    }

    const P0 = (s, lx, lz) => ({ x: s.x + lx * Math.cos(s.face) + lz * Math.sin(s.face), z: s.z - lx * Math.sin(s.face) + lz * Math.cos(s.face) });   /* (a spot in the yard's frame: outside the gate is +z) */
    const spot = s => ({ ...(s.built?.pen ?? { x: s.x, z: s.z }), gate: { ...P0(s, 0, 13), facing: s.face } });   /* (the paddock; outside the gate when a cart is hitched) */
    // ---- the stable's talk ----
    const gold = () => stats.gold ?? 0;
    function use(station) {
        const s = sites?.find(q => q.id === station.stable); if (!s) return;
        const a = active(), list = mine(), sale = H.forSale(s.id);
        const call = () => { callHere(spot(s)); hud.banner(`${a.name} waits in the paddock`); };
        const lines = [{ speaker: 'Stable master', text: a ? `Welcome. Your ${H.BREEDS[a.breed]?.name.toLowerCase() ?? 'horse'}, ${a.name}, can be brought round, or I've good horses for sale.` : 'Welcome, traveller. I\'ve good horses for sale.',
            choices: [
                ...(a ? [{ text: `Bring ${a.name} here`, onPick: call }] : []),
                { text: 'Buy a horse', next: [{ speaker: 'Stable master', text: `What takes your eye? (You have ${gold()} gold.)`, choices: [
                    ...sale.map(o => ({ text: `${o.name} — ${o.price} gold`, onPick: () => buy(s, o) })),
                    { text: 'Nothing today' }] }] },
                ...(list.length > 1 ? [{ text: 'Ride another of my horses', next: [{ speaker: 'Stable master', text: 'Which one?', choices: [
                    ...list.map(h => ({ text: `${h.name} — ${H.BREEDS[h.breed]?.name ?? h.breed}, ${H.COATS[h.coat]?.name.toLowerCase() ?? h.coat}${h.id === a?.id ? ' (riding)' : ''}`, onPick: () => choose(s, h) })),
                    { text: 'Never mind' }] }] }] : []),
                ...moreChoices({ ...P0(s, 0, 13), facing: s.face }, s.id, !!a),   /* (a cart: H3; a carter: H4) */
                ...(a ? [{ text: `Rename ${a.name}`, onPick: () => rename(a) }] : []),
                { text: 'Farewell' },
            ] }];
        dialogue.start(lines);
    }
    function buy(s, o) {
        const own = flags().horses ??= [];
        if (own.length >= H.MAX_HORSES) { hud.message(`You keep ${H.MAX_HORSES} horses at most`); return; }
        if (gold() < o.price) { hud.message(`Not enough gold — ${o.price} needed`); return; }
        stats.gold -= o.price;
        const h = { id: `h${Date.now().toString(36)}`, breed: o.breed, coat: o.coat, name: H.COATS[o.coat].name };
        own.push(h); flags().horseActive = h.id; onHorseChanged(h); callHere(spot(s));
        hud.banner(`${H.BREEDS[o.breed].name} — yours`); save();
    }
    function choose(s, h) { flags().horseActive = h.id; onHorseChanged(h); callHere(spot(s)); hud.banner(`${h.name} waits in the paddock`); save(); }
    function rename(h) {
        const n = (globalThis.prompt?.('A name for your horse:', h.name) ?? '').trim().slice(0, 24); if (!n) return;
        if (h.id === 'eldrin') flags().eldrinHorseName = n; else { const o = flags().horses?.find(q => q.id === h.id); if (o) o.name = n; }
        onHorseChanged(active()); save(); hud.banner(`Your horse is ${n} now`);
    }
    const gates = () => Object.fromEntries((sites ?? []).map(s => [s.id, P0(s, 0, 13)]));
    return { update, use, active, gates, townName: id => TOWN_NAME[id] ?? id, get sites() { return sites; } };
}
