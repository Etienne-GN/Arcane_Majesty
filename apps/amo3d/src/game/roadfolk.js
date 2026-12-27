// Townsfolk on the roads, and the carters (0.68 Mounts, H4, 2026-12-17). Every town's road runs in to the Crossroads:
// merchants' covered wagons and riders go up and down them by day, keeping to the right. Where each one is depends only
// on the clock (a back-and-forth along its road), so nothing is simulated far away: a traveller is built when you come
// within BUILD_R and drawn within SHOW_R; only the near ones are animated (the townsfolk's LOD rules).
// A carter is hired from a stable master: you sit in the back of the covered wagon and the road goes by; G asks the
// carter to go on ahead (skip to the end) or to let you down here.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flat } from '../engine/lib.js';
import { createCharacter } from '../content/models/character.js';
import { ARCHETYPES } from '../content/models/archetypes.js';
import { personLook } from '../content/people.js';
import { edgeDist } from '../engine/stream.js';
import { ROAD_CURVES } from '../content/world/eldoria.js';

const BUILD_R = 300, SHOW_R = 340, ANIM_R = 130;
const R = 0.55, BED = R + 0.25;   // (the wagon's wheels; its bed)
const RIDE_V = 7;                  // (a carter's pace, m/s)
const COATS = [['#6b4a3c', '#1e1e24'], ['#7a4a2a', '#3a2418'], ['#8a8478', '#d8d4cc'], ['#b89a68', '#4a3a28'], ['#2a2420', '#151215']];
const CANVAS = ['#d8cfb4', '#c9b98e', '#b8c0b0', '#d4c4a0'];

const box = (w, h, d, x, y, z, col, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); if (rx) g.rotateX(rx); g.translate(x, y, z);
    const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = 0.9 + ((i / 6 | 0) % 3) * 0.05; a.set([c.r * k, c.g * k, c.b * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
/** On the slope: the wagon pitched to the ground under its two axles. */
function settle(g, m, x, z, yaw) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), hf = m.heightAt(x + fx, z + fz), hb = m.heightAt(x - fx, z - fz);
    g.position.set(x, (hf + hb) / 2, z); g.rotation.order = 'YXZ'; g.rotation.y = yaw; g.rotation.x = -Math.atan2(hf - hb, 2);
}
const paint = (g, col) => { g = g.toNonIndexed(); const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };

/** A covered wagon in its own frame (the rear axle at z −1, the front at +1, +z toward the horse, which stands ahead). */
function buildWagon(canvas) {
    const wood = '#6e4e30', dark = '#45301e', parts = [];
    parts.push(box(1.6, 0.12, 3.4, 0, BED, 0, wood));
    for (const sx of [-1, 1]) parts.push(box(0.08, 0.45, 3.4, sx * 0.8, BED + 0.28, 0, wood));
    parts.push(box(1.68, 0.45, 0.08, 0, BED + 0.28, -1.7, wood), box(1.68, 0.6, 0.08, 0, BED + 0.35, 1.7, wood));
    parts.push(box(1.5, 0.1, 0.5, 0, BED + 0.55, 1.45, dark));               // (the driver's bench)
    for (const z of [-1, 1]) parts.push(box(1.8, 0.12, 0.12, 0, R, z, '#3a3a3e'));
    for (const sx of [-1, 1]) parts.push(box(0.09, 0.09, 2.3, sx * 0.5, BED - 0.05, 2.75, dark, -0.05));   // (the shafts)
    const hood = new THREE.CylinderGeometry(0.95, 0.95, 2.9, 10, 1, true, Math.PI / 2, Math.PI); hood.rotateX(Math.PI / 2); hood.translate(0, BED + 0.45, -0.15);   /* (the canvas: a half tube over the bed) */
    parts.push(paint(hood, canvas));
    for (const z of [-1.55, -0.15, 1.25]) { const hoop = new THREE.TorusGeometry(0.97, 0.035, 3, 10, Math.PI); hoop.translate(0, BED + 0.45, z); parts.push(paint(hoop, dark)); }
    const wheels = [];
    for (const z of [-1, 1]) for (const sx of [-1, 1]) {
        const rim = new THREE.TorusGeometry(R - 0.04, 0.045, 3, 12); rim.rotateY(Math.PI / 2); rim.translate(sx * 0.92, R, z);
        parts.push(paint(rim, dark));
        for (let k = 0; k < 3; k++) parts.push(box(0.04, 2 * R - 0.1, 0.04, sx * 0.92, R, z, wood, k * Math.PI / 3).translate(0, 0, 0));
    }
    const geo = mergeGeometries(parts.map(q => { if (q.index) q = q.toNonIndexed(); q.deleteAttribute('normal'); q.computeVertexNormals(); return q; }));
    const mesh = new THREE.Mesh(geo, flat(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
    mesh.castShadow = mesh.receiveShadow = true;
    const g = new THREE.Group(); g.add(mesh);
    return { root: g, wheels };
}

/** A polyline with its running length: pos(s) and heading(s) along it. */
function track(pts) {
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = cum[cum.length - 1];
    function at(s) {
        s = Math.max(0, Math.min(L, s)); let lo = 0, hi = cum.length - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
        const u = (s - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]), a = pts[lo], b = pts[hi];
        return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    }
    return { pts, cum, L, at };
}

export function createRoadfolk({ stats, hud, dialogue, save, player, buildHorse, saddleY = () => 1.15, townName = id => id }) {
    let mapRef = null, roads = null, folk = [], ride = null, buildQ = 0;
    const hour = () => ((stats.gameMinutes ?? 0) % 1440) / 60;

    /** Each town's road to the Crossroads (from the town's end), found from the curves' ends. */
    function setup(m) {
        if (mapRef === m) return; mapRef = m; roads = {}; folk = [];
        const hub = m.stamps?.find(s => s.id === 'the_crossroads'); if (!hub) return;
        ROAD_CURVES.forEach((c, i) => {
            const a = c[0], b = c[c.length - 1], ha = edgeDist(hub, a[0], a[1]), hb = edgeDist(hub, b[0], b[1]);
            if (Math.min(ha, hb) > 60) return;
            const pts = (ha < hb ? [...c].reverse() : c).map(p => [p[0], p[1]]), end = pts[0];   /* (from the town to the hub) */
            let best = null, bd = 400; for (const s of m.stamps) { if (s.id === 'the_crossroads') continue; const d = edgeDist(s, end[0], end[1]); if (d < bd) { bd = d; best = s.id; } }
            if (best && !roads[best]) roads[best] = { id: i, pts, t: track(pts) };
        });
        /* the travellers: on each road a merchant's wagon and a rider, each its own pace and start */
        let k = 0;
        for (const [town, r] of Object.entries(roads)) for (const kind of ['wagon', 'wagon', 'rider']) {
            const v = kind === 'wagon' ? 3 + (k % 3) * 0.4 : 5.5 + (k % 2);
            folk.push({ town, kind, v, phase: (k * 1777.7) % (2 * r.t.L), coat: COATS[k % COATS.length], canvas: CANVAS[k % CANVAS.length], built: null, track: r.t, side: 1.7 }); k++;
        }
    }
    function build(m, f) {
        const g = new THREE.Group(); let wheels = [];
        const hm = buildHorse({ coat: f.coat[0], mane: f.coat[1] }); if (!hm) return null;
        let person = null;
        try { const A = ARCHETYPES.villager ?? ARCHETYPES.peasant; person = createCharacter(personLook(`road_${f.town}_${f.kind}_${Math.round(f.phase)}`, JSON.parse(JSON.stringify(A.look ?? A)))); } catch { person = null; }
        if (f.kind === 'wagon') {
            const w = buildWagon(f.canvas); g.add(w.root); wheels = w.wheels;
            hm.root.position.set(0, 0, 3.35); g.add(hm.root);
            if (person) { person.root.position.set(-0.3, BED + 0.6 - 0.55 + 0.1, 1.45); g.add(person.root); }
        } else {
            g.add(hm.root);
            if (person) { person.root.position.set(0, saddleY() - 0.55, 0); g.add(person.root); }
        }
        m.scene.add(g);
        return { g, hm, person, wheels };
    }
    /** Where a traveller is now: back and forth along its road, on the right-hand side. */
    function placeOf(f, t) {
        const L = f.track.L, u = (t * f.v + f.phase) % (2 * L), out = u < L, s = out ? u : 2 * L - u, q = f.track.at(s);
        const yaw = out ? q.yaw : q.yaw + Math.PI, rx = Math.cos(yaw), rz = -Math.sin(yaw);   /* (the right hand: keep to it) */
        return { x: q.x - rx * f.side, z: q.z - rz * f.side, yaw };
    }

    let T = 0;
    function update(m, pos, dt, inWorld) {
        if (!inWorld || !m?.stamps) { for (const f of folk) if (f.built) f.built.g.visible = false; return; }
        setup(m); T += dt;
        const day = hour() > 5.5 && hour() < 21;   /* (on the roads by day) */
        buildQ = 0;
        for (const f of folk) {
            const at = placeOf(f, (stats.gameMinutes ?? 0) * 6), d = Math.hypot(at.x - pos.x, at.z - pos.z);   /* (the game's clock: a minute is 6 s of the road) */
            if (!f.built && day && d < BUILD_R && buildQ < 1) { f.built = build(m, f); buildQ++; }
            if (!f.built) continue;
            const on = day && d < SHOW_R; f.built.g.visible = on; if (!on) continue;
            const g = f.built.g, prev = g.position.clone();
            if (d < ANIM_R) settle(g, m, at.x, at.z, at.yaw); else { g.position.set(at.x, m.heightAt(at.x, at.z), at.z); g.rotation.y = at.yaw; }
            if (d < ANIM_R) {
                const moved = Math.hypot(g.position.x - prev.x, g.position.z - prev.z), v = moved > 5 ? f.v : moved / Math.max(dt, 1e-3);
                f.built.hm.update?.(dt, v); f.built.person?.update?.(dt, { speed: 0, seated: true });
            }
        }
    }

    // ---- the carter ----
    function pathBetween(from, to, a, b) {
        const ra = roads?.[from], rb = roads?.[to]; if ((!ra && from !== 'the_crossroads') || (!rb && to !== 'the_crossroads')) return null;
        const nearest = (pts, p) => { let bi = 0, bd = Infinity; pts.forEach((q, i) => { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < bd) { bd = d; bi = i; } }); return bi; };
        const pts = [[a.x, a.z]];
        if (ra) pts.push(...ra.pts.slice(nearest(ra.pts, a)));
        if (rb) { const back = [...rb.pts].reverse(); pts.push(...back.slice(0, back.length - nearest(rb.pts, b))); }
        pts.push([b.x, b.z]);
        return track(pts);
    }
    /** The stable master's lines: a carter to each other town (stables.js asks; `here` = this stable, `spots` = every stable's gate). */
    function carterChoices(here, spots) {
        if (!roads) return [];
        const out = [];
        for (const [id, sp] of Object.entries(spots)) {
            if (id === here.id) continue;
            const t = pathBetween(here.id, id, here.gate, sp); if (!t) continue;
            const price = Math.max(10, Math.round(t.L / 100));
            out.push({ text: `To ${townName(id)} — ${price} gold`, onPick: () => hire(t, price, id) });
        }
        return out.length ? [{ text: 'Hire a carter', next: [{ speaker: 'Stable master', text: `Where to? The carter takes the road. (You have ${stats.gold ?? 0} gold.)`, choices: [...out, { text: 'Not today' }] }] }] : [];
    }
    function hire(t, price, to) {
        if ((stats.gold ?? 0) < price) { hud.message(`Not enough gold — ${price} needed`); return; }
        const p = player.state; if (p.mounted) { hud.message('Get down first'); return; }
        stats.gold -= price; save();
        const f = { kind: 'wagon', coat: COATS[1], canvas: CANVAS[0], v: RIDE_V };
        const b = build(mapRef, f); if (!b) return;
        ride = { t, s: 0, b, to, f };
        p.mounted = { kind: 'wagon', saddle: BED + 0.7 };   /* (on the bench, beside the carter) */
        hud.banner(`The carter takes you to ${townName(to)} — G to speak to the carter`);
    }
    /** Before the player's step: the wagon moves on and you with it. */
    function rideStep(dt) {
        if (!ride) return; const p = player.state, m = mapRef;
        if (p.mounted?.kind !== 'wagon') { end(false); return; }
        ride.s += RIDE_V * dt;
        const q = ride.t.at(ride.s), g = ride.b.g, ahead = ride.t.at(ride.s + 3.4);
        const yaw = Math.atan2(ahead.x - q.x, ahead.z - q.z);   /* (the horse leads: the wagon points at where it is) */
        settle(g, m, q.x, q.z, yaw); g.visible = true;
        ride.b.hm.update?.(dt, RIDE_V); ride.b.person?.update?.(dt, { speed: 0, seated: true });
        const bx = q.x + Math.sin(yaw) * 1.45 + Math.cos(yaw) * 0.38, bz = q.z + Math.cos(yaw) * 1.45 - Math.sin(yaw) * 0.38;   /* (on the bench beside the carter, facing the road) */
        p.pos.set(bx, g.position.y, bz); p.facing = yaw;
        if (ride.s >= ride.t.L) { hud.banner(`${townName(ride.to)} — the carter lets you down`); end(true); }
    }
    function end() {
        if (!ride) return; const p = player.state, g = ride.b.g;
        g.parent?.remove(g); if (p.mounted?.kind === 'wagon') p.mounted = null;
        const yaw = g.rotation.y, x = g.position.x + Math.cos(yaw) * 1.6, z = g.position.z - Math.sin(yaw) * 1.6;   /* (down beside the wagon) */
        p.pos.set(x, mapRef.heightAt(x, z), z); ride = null; save();
    }
    function carterMenu() {
        if (!ride) return;
        dialogue.start([{ speaker: 'Carter', text: `${Math.round((ride.t.L - ride.s) / 100) / 10} km to ${townName(ride.to)}.`, choices: [
            { text: 'Go on ahead (skip the road)', onPick: () => { ride.s = ride.t.L - 1; } },
            { text: 'Let me down here', onPick: () => { hud.banner('The carter lets you down'); end(); } },
            { text: 'Drive on' }] }]);
    }
    return { update, rideStep, carterChoices, carterMenu, end, get riding() { return !!ride; }, get folk() { return folk; }, get roads() { return roads; } };
}
