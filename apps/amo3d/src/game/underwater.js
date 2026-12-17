// Under water (0.68 Mounts, H5, 2026-12-17). The deep water of the open world — the sea off the coasts and the harbour,
// Lake Aethera, any lake deep enough to dive — is filled in cells of 100 m as you come near them on the water: kelp,
// oyster beds (mussel beds in a lake), now and then a seam of sea-iron, a wreck with a sunken chest, an eel in its den;
// in Lake Aethera, once, the great pike. Each cell's content comes from its coordinates (the same every visit).
// Gathering under water is the gathering system's (the dive-only nodes: rules gathering.js); the chests are chest
// stations reached only diving; the eels and the pike bite and can be fought (your blows while diving); they drop
// what they are made of — never gold.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flat } from '../engine/lib.js';
import { edgeDist } from '../engine/stream.js';
import { WATER } from '../content/world/eldoria.js';
import { items as itemRules } from '@rules';
const { ITEMS } = itemRules;

const CELL = 100, NEAR = 160, SHOW = 110;

const mulberry = a => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x, z) => (Math.imul(x | 0, 73856093) ^ Math.imul(z | 0, 19349663) ^ 0x5bd1e995) >>> 0;
const box = (w, h, d, x, y, z, col, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z);
    const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = 0.85 + ((i / 6 | 0) % 3) * 0.07; a.set([c.r * k, c.g * k, c.b * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const VC = flat(0xffffff, { vertexColors: true });

/** A wreck on the floor: a split hull, its ribs, the mast fallen beside it, a chest spilled out by the bow. */
function buildWreck(rng) {
    const wood = '#3e3a2a', rib = '#2e2a1e', moss = '#3a4a32', p = [];
    const L = 7 + rng() * 3;
    p.push(box(1.6, 0.18, L, 0, 0.2, 0, wood));                                     // (the keel and bottom)
    for (const sx of [-1, 1]) { p.push(box(0.14, 1.3, L * 0.9, sx * 1.15, 0.85, 0, wood, 0, sx * 0.35)); p.push(box(0.15, 0.4, L * 0.5, sx * 1.4, 1.55, -L * 0.15, moss, 0, sx * 0.5)); }
    for (let k = 0; k < 6; k++) { const z = -L / 2 + 0.6 + k * (L - 1.2) / 5; for (const sx of [-1, 1]) p.push(box(0.12, 1.6, 0.14, sx * 1.0, 0.9, z, rib, 0, sx * 0.3)); }
    p.push(box(0.22, 0.22, L * 0.8, 2.4, 0.15, 0.6, wood, 0.25));                    // (the mast, fallen)
    p.push(box(1.2, 0.08, 1.8, 2.6, 0.06, -1.4, '#a8a08a', 0.6));                    // (a rag of sail)
    const mesh = new THREE.Mesh(mergeGeometries(p), VC); mesh.castShadow = mesh.receiveShadow = true;
    const g = new THREE.Group(); g.add(mesh);
    const ch = [box(0.9, 0.5, 0.6, 0, 0.25, 0, '#5a3e22'), box(0.92, 0.06, 0.62, 0, 0.5, 0, '#3a3a3e'), box(0.9, 0.12, 0.6, 0, 0.62, -0.18, '#5a3e22', 0, 0)];
    const chest = new THREE.Mesh(mergeGeometries(ch), VC); chest.position.set(-0.6, 0, L / 2 + 0.9); chest.rotation.set(0, 0.5, 0.12); g.add(chest);
    g.rotation.z = (rng() - 0.5) * 0.3;
    return { g, chestAt: new THREE.Vector3(-0.6, 0, L / 2 + 0.9) };
}
/** An eel: a chain of segments that weave; the pike: a long body, a forked tail, a fin. */
function buildEel() {
    const g = new THREE.Group(), segs = [], mat = flat(0x3a4030);
    for (let i = 0; i < 8; i++) { const s = 0.11 - Math.abs(i - 2) * 0.008; const m = new THREE.Mesh(new THREE.BoxGeometry(s, s * 1.1, 0.24), mat); m.position.z = -i * 0.22; g.add(m); segs.push(m); }
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.03), flat(0xd8c860)); eye.position.set(0, 0.03, 0.06); segs[0].add(eye);
    return { g, segs };
}
function buildPike() {
    const g = new THREE.Group(), segs = [];
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), flat(0x4a5a3a)); body.scale.set(0.35, 0.42, 1.3); g.add(body);
    const belly = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), flat(0xc8c8a8)); belly.scale.set(0.3, 0.25, 1.1); belly.position.y = -0.14; g.add(belly);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.6), flat(0x3a4a2e)); jaw.position.set(0, -0.05, 1.3); g.add(jaw);
    const tail = new THREE.Group(); tail.position.z = -1.25; g.add(tail);
    for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.5), flat(0x3a4a2e)); f.position.set(0, s * 0.22, -0.25); f.rotation.x = s * 0.5; tail.add(f); }
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.35, 0.5), flat(0x3a4a2e)); fin.position.set(0, 0.45, -0.7); g.add(fin);
    segs.push(tail);
    return { g, segs };
}
function buildSchool() {
    const g = new THREE.Group(), fish = [], geo = new THREE.OctahedronGeometry(0.1, 0); geo.scale(0.5, 0.8, 1.6);
    const mats = [flat(0xb8c8d0), flat(0x8aa0b0), flat(0xd0c890)];
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(geo, mats[i % 3]); g.add(m); fish.push({ m, r: 1.5 + (i % 4) * 0.7, ph: i * 0.53, y: (i % 5) * 0.35 - 0.6, v: 0.6 + (i % 3) * 0.2 }); }
    g.visible = false; return { g, fish };
}

export function createUnderwater({ stats, hud, player, hurtPlayer, onSpots = () => {}, sfx = {} }) {
    let mapRef = null, done = new Set(), wrecks = [], biters = [], school = null, pikeSet = false, scanT = 0, T = 0, lastStrike = null;
    const lake = m => m.stamps?.find(s => s.id === 'lake_aethera');

    function reset(m) { mapRef = m; done = new Set(); wrecks = []; biters = []; school = null; pikeSet = false; }
    const diver = () => { const p = player.state; return new THREE.Vector3(p.pos.x, p.pos.y + (p.diving?.depth ?? 0) + 0.5, p.pos.z); };

    function fill(m, cx, cz) {
        const rng = mulberry(hash(cx, cz)), pts = [];
        for (let k = 0; k < 18; k++) {
            const x = (cx + rng()) * CELL, z = (cz + rng()) * CELL, wl = m.waterAt?.(x, z) ?? WATER, h = m.heightAt(x, z);
            if (m.swimming?.(x, z) && h < wl - 2.5 && h > wl - 14) pts.push({ x, z, h, wl });
        }
        if (pts.length < 3) return false;
        const L = lake(m), inLake = (m.waterAt?.(pts[0].x, pts[0].z) ?? WATER) > WATER + 0.5 || (L && edgeDist(L, pts[0].x, pts[0].z) < 30);
        const spots = [], pick = () => pts[Math.floor(rng() * pts.length)];
        for (let k = 0; k < 2; k++) { const q = pick(); spots.push({ type: 'seaweed', x: q.x, z: q.z, _uw: 1 }); }
        if (rng() < 0.45) { const q = pick(); spots.push({ type: inLake ? 'mussels' : 'oysters', x: q.x, z: q.z, _uw: 1 }); }
        if (!inLake && rng() < 0.2) { const q = pick(); spots.push({ type: 'sea_iron', x: q.x, z: q.z, _uw: 1 }); }
        if (spots.length) { m.gatherSpots.push(...spots); onSpots(); }
        if (rng() < (inLake ? 0.15 : 0.1)) {
            const q = pts.reduce((a, b) => (b.h < a.h ? b : a)), w = buildWreck(rng);
            w.g.position.set(q.x, q.h, q.z); w.g.rotation.y = rng() * 6.28; m.scene.add(w.g);
            w.g.updateMatrix(); const at = w.chestAt.clone().applyMatrix4(w.g.matrix);
            const seed = [['sea_shell', 2 + Math.floor(rng() * 3)], ['river_pearl', 1], [rng() < 0.5 ? 'silver_ingot' : 'iron_ingot', 1 + Math.floor(rng() * 2)], ...(rng() < 0.3 ? [['black_pearl', 1]] : []), ...(rng() < 0.4 ? [['empty_bottle', 2]] : [])];
            const station = { mode: 'chest', key: `wreck_${cx}_${cz}`, title: 'A sunken chest', seed, dive: true, pos: at };
            m.stations.push(station); wrecks.push({ g: w.g, station });
        }
        if (rng() < 0.3) { const q = pick(), e = buildEel(); m.scene.add(e.g); biters.push({ kind: 'eel', ...e, home: new THREE.Vector3(q.x, q.h + 0.6, q.z), pos: new THREE.Vector3(q.x, q.h + 0.6, q.z), hp: 3, max: 3, mode: 'idle', t: rng() * 9, until: 0 }); }
        return true;
    }

    const DEF = { eel: { notice: 8, dart: 4.5, back: 2.8, bite: 5, reach: 1.1, hit: 2.6, respawn: 300, drops: [['eel_meat', 1], ['eel_skin', 1]] },
        pike: { notice: 12, dart: 5.5, back: 3, bite: 11, reach: 1.9, hit: 3.2, respawn: 1200, drops: [['pike_scale', 2], ['river_pearl', 0.3]] } };
    function strikeLanded() { const p = player.state, s = p.strike; if (!s || s === lastStrike) return false; lastStrike = s; return !!p.diving; }

    function update(m, dt, inWorld) {
        if (!inWorld || !m?.stamps) return;
        if (mapRef !== m) reset(m);
        T += dt;
        const p = player.state, onWater = !!(m.swimming?.(p.pos.x, p.pos.z) || p.mounted?.kind === 'boat');
        if (!pikeSet && onWater) {   /* (the great pike: in Lake Aethera's deepest water, found once) */
            pikeSet = true; const L = lake(m); let q = null;
            if (L) for (let a = 0; a < 6.28; a += 0.2) for (let r = 0; r < 260; r += 8) { const x = L.ox + Math.cos(a) * r, z = L.oz + Math.sin(a) * r, h = m.heightAt(x, z); if (m.swimming?.(x, z) && (!q || h < q.h)) q = { x, z, h }; }
            if (q && (m.waterAt?.(q.x, q.z) ?? WATER) - q.h > 5) { const e = buildPike(), at = new THREE.Vector3(q.x, q.h + 1.4, q.z); m.scene.add(e.g); biters.push({ kind: 'pike', ...e, home: at.clone(), pos: at.clone(), hp: 8, max: 8, mode: 'idle', t: 0, until: 0 }); }
        }
        if (onWater && (scanT -= dt) <= 0) {   /* (the cells round you, when you are on or in deep water) */
            scanT = 0.5;
            const c0x = Math.floor(p.pos.x / CELL), c0z = Math.floor(p.pos.z / CELL);
            for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
                const cx = c0x + dx, cz = c0z + dz, k = `${cx},${cz}`; if (done.has(k)) continue;
                if (Math.hypot((cx + 0.5) * CELL - p.pos.x, (cz + 0.5) * CELL - p.pos.z) > NEAR + CELL * 0.7) continue;
                done.add(k); fill(m, cx, cz); break;   /* (one cell a scan: no hitch) */
            }
        }
        for (const w of wrecks) w.g.visible = Math.hypot(w.g.position.x - p.pos.x, w.g.position.z - p.pos.z) < SHOW;
        const dv = diver(), hit = strikeLanded();
        for (const b of biters) {
            const D = DEF[b.kind];
            if (b.mode === 'dead') { if (T > b.until) { b.mode = 'idle'; b.hp = b.max; b.pos.copy(b.home); b.g.visible = true; } else continue; }
            const near = Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z); b.g.visible = near < SHOW; if (!b.g.visible) continue;
            b.t += dt; const d = b.pos.distanceTo(dv); let to = null, v = 1;
            if (b.mode === 'idle') { to = b.home.clone().add(new THREE.Vector3(Math.cos(b.t * 0.6) * 1.6, Math.sin(b.t * 0.9) * 0.3, Math.sin(b.t * 0.6) * 1.6)); if (p.diving && d < D.notice) { b.mode = 'dart'; } }
            else if (b.mode === 'dart') { to = dv; v = D.dart; if (!p.diving || d > D.notice * 2) b.mode = 'back';
                else if (d < D.reach) { hurtPlayer(D.bite, b.pos.clone()); sfx.hurt?.(); b.mode = 'back'; b.t = 0; } }
            else if (b.mode === 'back') { to = b.home; v = D.back; if (b.t > 2.5 && b.pos.distanceTo(b.home) < 1) b.mode = 'idle'; }
            if (to) { const dir = to.clone().sub(b.pos), L = dir.length(); if (L > 0.05) { b.pos.addScaledVector(dir, Math.min(1, v * dt / L)); b.g.rotation.y = Math.atan2(dir.x, dir.z); } }
            b.g.position.copy(b.pos);
            b.segs.forEach((s, i) => { if (b.kind === 'eel') s.position.x = Math.sin(T * 8 - i * 0.8) * 0.1 * (i / 7 + 0.2); else s.rotation.y = Math.sin(T * 5) * 0.4; });
            if (hit && d < D.hit) {   /* (your blow, diving, close enough) */
                b.hp--; hud.floater(b.pos.clone().setY(b.pos.y + 0.6), b.hp > 0 ? 'Hit' : b.kind === 'pike' ? 'The great pike is still' : 'The eel goes limp', '#9fd0ff'); sfx.hit?.();
                b.mode = 'back'; b.t = 0;
                if (b.hp <= 0) {
                    b.mode = 'dead'; b.until = T + D.respawn; b.g.visible = false;
                    for (const [id, q] of D.drops) { const n = q < 1 ? (Math.random() < q ? 1 : 0) : q; if (n && stats.addItem(id, n)) hud.floater(b.pos.clone().setY(b.pos.y + 1), `+${n} ${ITEMS[id]?.name ?? id}`, '#bfe6a0'); }
                }
            }
        }
        /* a school of fish round you while you dive */
        if (!school) { school = buildSchool(); m.scene.add(school.g); }
        school.g.visible = !!p.diving;
        if (p.diving) { school.g.position.copy(dv); for (const f of school.fish) { const a = T * f.v + f.ph; f.m.position.set(Math.cos(a) * f.r, f.y + Math.sin(a * 1.7) * 0.2, Math.sin(a) * f.r); f.m.rotation.y = -a; } }
    }
    return { update, get biters() { return biters; }, get wrecks() { return wrecks; } };
}
