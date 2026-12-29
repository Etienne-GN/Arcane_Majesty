// Everyday magic (2026-12-29, the user: "qol spells": dry himself, move an object — the broom —, still an animal to study it).
// Spells like the others, held in a hand; "everyday" is only what the book calls them. None of them hurts anyone.
//   Drying Wind   dries you (and still strikes as before when there is an enemy to strike)
//   Guiding Hand  the loose thing you face rises and goes where you look; cast again to set it down. The broom sweeps by itself
//   Stilling      the animal you face stays as it is for a few moments: walk up to it and look: its page in the codex
import * as THREE from 'three';
import { flat } from '../engine/lib.js';

const WOOD = 0x7a5432, STRAW = 0xb8923e, IRON = 0x4a4c52;
const M = (g, c, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const m = new THREE.Mesh(g, flat(c)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; return m; };
const SHAPES = {
    broom() {
        const g = new THREE.Group();
        g.add(M(new THREE.CylinderGeometry(0.018, 0.022, 1.25, 8), WOOD, 0, 0.92, 0), M(new THREE.CylinderGeometry(0.045, 0.15, 0.36, 10), STRAW, 0, 0.18, 0), M(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), 0x6a2a22, 0, 0.35, 0));
        return g;
    },
    pail() { const g = new THREE.Group(); g.add(M(new THREE.CylinderGeometry(0.17, 0.13, 0.28, 12, 1, true), WOOD, 0, 0.14, 0), M(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 12), WOOD, 0, 0.02, 0), M(new THREE.TorusGeometry(0.17, 0.012, 6, 14).rotateX(Math.PI / 2), IRON, 0, 0.27, 0), M(new THREE.TorusGeometry(0.16, 0.01, 5, 12, Math.PI), IRON, 0, 0.28, 0)); g.children[0].material.side = THREE.DoubleSide; return g; },
    crate() { const g = new THREE.Group(); g.add(M(new THREE.BoxGeometry(0.52, 0.46, 0.52), WOOD, 0, 0.23, 0)); for (const y of [0.05, 0.41]) g.add(M(new THREE.BoxGeometry(0.56, 0.07, 0.56), 0x5e4028, 0, y, 0)); return g; },
    stool() { const g = new THREE.Group(); g.add(M(new THREE.CylinderGeometry(0.2, 0.19, 0.06, 12), WOOD, 0, 0.42, 0)); for (let i = 0; i < 3; i++) { const a = i * 2.09; g.add(M(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 6), 0x5e4028, Math.cos(a) * 0.13, 0.2, Math.sin(a) * 0.13, Math.sin(a) * 0.12, -Math.cos(a) * 0.12)); } return g; },
    log() { const g = new THREE.Group(); g.add(M(new THREE.CylinderGeometry(0.16, 0.18, 0.95, 10), 0x5a3d26, 0, 0.17, 0, 0, Math.PI / 2)); return g; },
};
// What lies loose, by map: kind, and where from a named spawn (metres right of it and ahead of it) or at a place of its own
const LOOSE = {
    tower: [['broom', { x: 1.35, y: 0, z: 1.7 }], ['stool', { x: -1.5, y: 0, z: 1.9 }], ['pail', { x: 1.75, y: 0, z: 0.6 }]],
    'place:glade': [['pail', 2.6, 3.4], ['crate', -2.8, 4.2], ['log', 3.8, 6.4], ['broom', -2.1, 2.4]],
};
export const NAMES = { broom: 'the broom', pail: 'the pail', crate: 'the crate', stool: 'the stool', log: 'the log' };

export function createEveryday({ player, hud, comfort, codex, onEvent = () => {} }) {
    const p = player.state, fwd = new THREE.Vector3(), tmp = new THREE.Vector3();
    const sets = new WeakMap();
    let map = null, items = [], held = null, sweep = null, still = null, look = 0;
    const steam = [];
    const facing = () => fwd.set(Math.sin(p.facing), 0, Math.cos(p.facing));
    const ground = (x, z, y) => (map.groundAt ? map.groundAt(x, z, y + 0.6) : map.heightAt?.(x, z)) ?? y;

    function lay(m, id) {   // a map's loose things, laid once
        if (sets.has(m)) return sets.get(m);
        const list = [], put = (kind, x, y, z) => { const o = SHAPES[kind](); o.position.set(x, y, z); o.rotation.y = x * 7 + z * 3; o.userData.dynamic = true; m.scene.add(o); list.push({ kind, o, home: o.position.clone(), vy: 0 }); };
        if (LOOSE[id]) for (const [k, at] of LOOSE[id]) put(k, at.x, at.y, at.z);
        else if (id === 'eldoria') {
            const s = m.spawns?.['outdoor:door'] ?? m.spawns?.['outdoor:start']; if (!s) return null;
            const f = s.facing ?? 0, sx = Math.sin(f), cx = Math.cos(f);
            for (const [k, r, a] of LOOSE['place:glade']) { const x = s.x + sx * a + cx * r, z = s.z + cx * a - sx * r; if (!m.blockedAt?.(x, z, 0.3)) put(k, x, m.heightAt(x, z), z); }
        }
        sets.set(m, list); return list;
    }
    const inFront = (pos, reach) => { const dx = pos.x - p.pos.x, dz = pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d > reach || Math.abs(pos.y - p.pos.y) > 4) return Infinity; const off = d < 0.8 ? 0 : 1 - (dx * fwd.x + dz * fwd.z) / d; return off > 0.45 ? Infinity : off * 8 + d; };
    const best = (list, posOf, reach) => { let b = null, s = Infinity; for (const it of list) { const v = inFront(posOf(it), reach); if (v < s) { s = v; b = it; } } return b; };

    // ---- motes: warm steam off his clothes, the pale light round what is held ----
    const moteG = new THREE.SphereGeometry(1, 6, 5);
    const motes = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(moteG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.userData.dynamic = true; return { m, t: 1, life: 1, vy: 0, vx: 0, vz: 0, r: 0.05 }; });
    let nextMote = 0;
    function mote(x, y, z, color, r, vy, life, spread = 0.3) {
        const k = motes[nextMote++ % motes.length]; if (k.m.parent !== map.scene) map.scene.add(k.m);
        k.m.position.set(x, y, z); k.m.material.color.setHex(color); k.t = 0; k.life = life; k.vy = vy; k.r = r; k.vx = (Math.random() - 0.5) * spread; k.vz = (Math.random() - 0.5) * spread; k.m.visible = true;
    }

    // ---- the three ----
    function dry() {
        const was = comfort.wet > 0.15; comfort.dry();
        steam.push(...Array.from({ length: was ? 14 : 5 }, (_, i) => i * 0.05));
        hud.floater(tmp.copy(p.pos).setY(p.pos.y + 2.2), was ? 'dry again' : 'already dry', '#e8dcc0'); onEvent('dry', { was });
    }
    function drop() { const it = held; held = null; it.falling = true; it.vy = 0; hud.floater(tmp.copy(it.o.position), 'set down', '#c8d8ff'); onEvent('move', { kind: it.kind }); }
    function guide(lvl) {
        if (held) { drop(); return; }
        facing(); const it = best(items.filter(i => i !== sweep?.it), i => i.o.position, 6 + lvl);
        if (!it) { hud.message('Nothing loose to move here.'); return; }
        it.falling = false;
        if (it.kind === 'broom') { sweep = { it, t: 0, len: 11 + lvl * 3, x: it.o.position.x, z: it.o.position.z, y: it.o.position.y, a: p.facing }; hud.message('The broom gets to work.'); onEvent('sweep', {}); }
        else { held = it; it.t = 20 + lvl * 10; hud.message(`You lift ${NAMES[it.kind]}: it goes where you look. Cast again to set it down.`); }
    }
    function calm(lvl) {
        facing(); const h = best((map.hittables ?? []).filter(h => h.alive && typeof h.still === 'function'), h => h.pos, 13 + lvl * 2);
        if (!h) { hud.message('No animal near enough before you.'); return; }
        if (h.engaged) { hud.message('It is too set on you to be stilled.'); return; }
        const t = 7 + lvl * 3; if (h.still(t) === false) { hud.message('It is already on the wing.'); return; }
        still = { h, left: t }; look = 0; hud.message('It holds still. Go and look at it closely.');
    }

    return {
        /** A spell of these was cast: true when it is done here. */
        cast(sp, lvl) { if (!map) return false; if (sp.id === 'drying_wind') { dry(); return true; } if (sp.id === 'guiding_hand') { guide(lvl); return true; } if (sp.id === 'stilling') { calm(lvl); return true; } return false; },
        /** The broom set going without a cast (the opening). */
        sweepNow() { const it = items.find(i => i.kind === 'broom'); if (!it || sweep) return false; sweep = { it, t: 0, len: 14, x: it.o.position.x, z: it.o.position.z, y: it.o.position.y, a: 0 }; return true; },
        dry, get held() { return held; }, get items() { return items; }, get sweeping() { return !!sweep; }, get stilled() { return still?.h ?? null; },
        update(dt, m, id = m.id) {
            if (m !== map) { if (held) held.falling = true; held = null; sweep = null; still = null; map = m; items = []; }
            if (!items.length) items = lay(m, id) ?? [];
            for (let i = steam.length - 1; i >= 0; i--) if ((steam[i] -= dt) <= 0) { steam.splice(i, 1); mote(p.pos.x + (Math.random() - 0.5) * 0.5, p.pos.y + 0.4 + Math.random() * 1.2, p.pos.z + (Math.random() - 0.5) * 0.5, 0xf2ece0, 0.09, 0.9, 1.1); }
            for (const k of motes) { if (!k.m.visible) continue; k.t += dt / k.life; if (k.t >= 1) { k.m.visible = false; continue; } k.m.position.x += k.vx * dt; k.m.position.y += k.vy * dt; k.m.position.z += k.vz * dt; k.m.scale.setScalar(k.r * (0.6 + k.t)); k.m.material.opacity = 0.55 * Math.sin(Math.PI * k.t); }
            if (held) {
                const o = held.o, q = o.position; facing(); held.t -= dt;
                const x = p.pos.x + fwd.x * 2.3, z = p.pos.z + fwd.z * 2.3, y = Math.max(p.pos.y, ground(x, z, p.pos.y)) + 0.95 + Math.sin(held.t * 2.2) * 0.07, k = 1 - Math.exp(-dt * 5);
                q.x += (x - q.x) * k; q.y += (y - q.y) * k; q.z += (z - q.z) * k; o.rotation.y += dt * 0.5; o.rotation.z = Math.sin(held.t * 1.7) * 0.08;
                if (Math.random() < dt * 7) mote(q.x + (Math.random() - 0.5) * 0.6, q.y - 0.1, q.z + (Math.random() - 0.5) * 0.6, 0xbcd0ff, 0.035, 0.35, 0.9);
                if (held.t <= 0 || Math.hypot(q.x - p.pos.x, q.z - p.pos.z) > 9) drop();
            }
            for (const it of items) if (it.falling) { it.vy -= 9.8 * dt; const q = it.o.position; q.y += it.vy * dt; const g = ground(q.x, q.z, q.y); if (q.y <= g) { q.y = g; it.vy = 0; it.falling = false; it.o.rotation.z = 0; } }
            if (sweep) {
                const s = sweep, o = s.it.o; s.t += dt;
                const r = 0.35 + 1.1 * Math.min(1, s.t / 5), a = s.a + s.t * 1.1, x = s.x + Math.sin(a) * r * 0.8, z = s.z + Math.cos(a) * r * 0.8, stroke = Math.sin(s.t * 5.2);
                if (!map.blockedAt?.(x, z, 0.15, s.y)) { o.position.x += (x - o.position.x) * Math.min(1, dt * 3); o.position.z += (z - o.position.z) * Math.min(1, dt * 3); }
                o.position.y = ground(o.position.x, o.position.z, s.y) + 0.02 + Math.max(0, -Math.cos(s.t * 5.2)) * 0.05; o.rotation.set(stroke * 0.32, a + 1.57, 0);
                if (stroke > 0.6 && Math.random() < dt * 14) mote(o.position.x, o.position.y + 0.06, o.position.z, 0xcbb894, 0.05, 0.22, 0.9, 1);
                if (s.t > s.len) { o.rotation.set(0, o.rotation.y, 0); o.position.y = ground(o.position.x, o.position.z, s.y); sweep = null; onEvent('swept', {}); }
            }
            if (still) {
                const { h } = still, d = Math.hypot(h.pos.x - p.pos.x, h.pos.z - p.pos.z); still.left -= dt;
                if (Math.random() < dt * 8) mote(h.pos.x + (Math.random() - 0.5) * 0.9, h.pos.y + 0.1, h.pos.z + (Math.random() - 0.5) * 0.9, 0xd8f0c8, 0.04, 0.5, 1.2);
                if (d < 3.6 && h.alive) { look += dt; if (look > 1.6) { still = null; codex.studied(h.kind); onEvent('study', { kind: h.kind }); } }
                if (still && (still.left <= 0 || !h.alive)) still = null;
            }
        },
    };
}
