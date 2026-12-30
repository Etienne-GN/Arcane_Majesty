// Companions (2026-12-30, docs/3d/ELDRINS_CAMPAIGN_PLAY.md): friends who walk with the hero and fight beside him.
// Tavi stands in front: creatures go for whoever is nearest, so he gets between them and you. Elira stays at range and
// strikes what you strike. They cannot die: knocked down, they get up once the fight is over. Each has one attack
// made with you: their portrait by the health bars fills as you fight, and a tap (or T / U) calls it.
// Who walks with you: settings.companions while they are being tried ('off' | 'both' | 'tavi' | 'elira'); the campaign
// will set it itself. Off online (the others would not see them) and inside houses.
import * as THREE from 'three';
import { createCharacter } from '../content/models/character.js';
import { settings } from '../engine/settings.js';
import { sfx } from '../engine/sfx.js';

const V = () => new THREE.Vector3();
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const wrap = a => ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const COMPANIONS = {
    tavi: { name: 'Tavi', color: '#8fb46a', side: -1, back: 1.5, reach: 1.7, every: 1.15, dmg: L => 5 + 1.3 * L, hp: L => 90 + 16 * L, charge: 20, key: 'KeyT', art: 'Hold it' },
    elira: { name: 'Elira', color: '#b08ae0', side: 1, back: 2.1, range: 7.5, every: 1.7, dmg: L => 6 + 1.6 * L, hp: L => 60 + 10 * L, charge: 24, key: 'KeyU', art: 'Take' },
};
// Lines spoken without stopping the game: one now and then, never twice the same in a row.
const LINES = {
    fight: { tavi: ['Behind me!', 'This one\'s mine.', 'Oh, you\'re ugly.'], elira: ['Hold it still for me.', 'On your left.', 'Too slow.'] },
    won: { tavi: ['Still have both ears? Good.', 'My mother\'s goat hit harder.'], elira: ['That was almost interesting.', 'You dropped your shoulder again, Eldrin.'] },
    down: { tavi: ['I\'m fine. I\'m lying down on purpose.'], elira: ['Don\'t look at me. Look at it!'] },
    up: { tavi: ['Nobody tell anyone about that.'], elira: ['I\'m up. I\'m up.'] },
    ready: { tavi: ['Say when, and I\'ll grab it.'], elira: ['Let me try something.'] },
    art: { tavi: ['Got it! Hit it, hit it!'], elira: ['Give it here.'] },
    walk: { tavi: ['There was a bear here once. It was lost.', 'Is anyone else hungry?', 'I know a shorter way. It has a bog in it.'], elira: ['You\'re humming again.', 'Race you to the next bend.', 'Say the third ward. Without looking it up.'] },
};

export function createCompanions({ player, stats, hud, looks, coreOf, online, allowed }) {
    const p = player.state, list = [], bolts = [], marks = [];
    let map = null, scene = null, fight = 0, calm = 9, taunt = 0, lineT = 6, walkT = 50, was = null, lastFoe = null;
    const lastLine = {};

    const box = document.createElement('div');
    box.id = 'companions';
    box.style.cssText = 'position:fixed;display:none;gap:8px;z-index:6;font-family:Georgia,serif;pointer-events:none';
    const speech = document.createElement('div');
    speech.style.cssText = 'position:fixed;max-width:min(300px,34vw);font:italic calc(15px * var(--ui, 1)) Georgia,serif;color:#f2ead8;text-shadow:0 1px 3px #000,0 0 6px #000;opacity:0;transition:opacity .25s;pointer-events:none;z-index:5';
    document.body.append(box, speech);
    let speechT = 0;
    function say(c, kind, chance = 1) {
        if (speechT > 0 || Math.random() > chance || c.down) return;
        const l = LINES[kind][c.id].filter(x => x !== lastLine[c.id]), t = l[Math.floor(Math.random() * l.length)] ?? LINES[kind][c.id][0];
        lastLine[c.id] = t; speech.replaceChildren(Object.assign(document.createElement('b'), { textContent: `${c.def.name}  `, style: `color:${c.def.color};font-style:normal` }), t);
        speech.style.opacity = 1; speechT = 3.4;
    }

    function make(id) {
        const def = COMPANIONS[id], model = createCharacter(looks[id]);
        model.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
        const c = { id, def, model, pos: V(), facing: 0, speed: 0, hp: 1, max: 1, down: false, cd: 0, act: null, hurtT: 9, charge: 0.4, far: 0, stuck: 0, hop: null, side: 1, foe: null };
        c.max = c.hp = def.hp(stats.level ?? 1);
        const b = document.createElement('button');
        b.style.cssText = `position:relative;width:calc(46px * var(--ui, 1));height:calc(46px * var(--ui, 1));border-radius:50%;border:2px solid ${def.color}88;background:#14101cd0;color:#f2ead8;padding:0;pointer-events:auto;touch-action:manipulation;font:calc(20px * var(--ui, 1)) Georgia,serif;overflow:visible`;
        b.setAttribute('aria-label', `${def.name}: ${def.art}`);
        const face = document.createElement('span'); face.style.color = 'transparent'; face.style.cssText = 'position:absolute;inset:0;border-radius:50%;overflow:hidden;display:grid;place-items:center;background-size:cover'; face.style.backgroundImage = `url(portraits/${id}.webp)`;
        const ring = document.createElement('span'); ring.style.cssText = 'position:absolute;inset:-5px;border-radius:50%;-webkit-mask:radial-gradient(closest-side,transparent 86%,#000 88%);mask:radial-gradient(closest-side,transparent 86%,#000 88%)';
        const hp = document.createElement('span'); hp.style.cssText = 'position:absolute;left:4px;right:4px;bottom:-9px;height:4px;border-radius:3px;background:#000a;overflow:hidden';
        const fill = document.createElement('span'); fill.style.cssText = 'display:block;height:100%;width:100%;background:linear-gradient(90deg,#8a1f1f,#e05a4a)'; hp.append(fill);
        b.append(face, ring, hp); box.append(b);
        b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); art(id); });
        Object.assign(c, { b, ring, fill, face });
        return c;
    }

    const ground = (x, z, y) => map.groundAt?.(x, z, y) ?? map.heightAt?.(x, z) ?? 0;
    const wall = (x, z, y) => map.blockedAt?.(x, z, 0.4, y) === 'wall';
    // A free spot behind the hero, out of the camera's sight when there is one.
    function place(c) {
        for (const r of [c.def.back + 1.5, 3, 5, 1.4]) for (const a of [0.5, -0.5, 0.9, -0.9, 0, 2.2, -2.2]) {
            const h = p.facing + Math.PI + a * c.def.side, x = p.pos.x + Math.sin(h) * r, z = p.pos.z + Math.cos(h) * r, y = ground(x, z, p.pos.y);
            if (!wall(x, z, y) && Math.abs(y - p.pos.y) < 2.5) { c.pos.set(x, y, z); c.facing = p.facing; c.stuck = 0; return; }
        }
        c.pos.copy(p.pos); c.stuck = 0;
    }
    const foesNear = r => (map.hittables ?? []).filter(h => h.alive && h.engaged && h.kind !== 'deer' && dist(h.pos, p.pos) < r && Math.abs(h.pos.y - p.pos.y) < 6);

    // Walks toward (x, z), round what stands in the way: tries the straight line, then wider and wider to one side.
    function walk(c, x, z, want, dt) {
        const d = Math.hypot(x - c.pos.x, z - c.pos.z);
        c.speed += ((d < 0.15 ? 0 : Math.min(want, d * 3.5)) - c.speed) * (1 - Math.exp(-dt * 8));
        if (c.speed < 0.08) { c.speed = 0; return; }
        const h0 = Math.atan2(x - c.pos.x, z - c.pos.z), look = 0.7;
        let h = null;
        for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const a = h0 + o * c.side, nx = c.pos.x + Math.sin(a) * look, nz = c.pos.z + Math.cos(a) * look; if (!wall(nx, nz, c.pos.y)) { h = a; if (Math.abs(o) > 0.6) c.side = Math.sign(o * c.side); break; } }
        if (h == null) { c.stuck += dt; c.speed = 0; return; }
        c.facing += wrap(h - c.facing) * (1 - Math.exp(-dt * 10));
        const nx = c.pos.x + Math.sin(h) * c.speed * dt, nz = c.pos.z + Math.cos(h) * c.speed * dt;
        if (!c.hop && map.blockedAt?.(nx, nz, 0.35, c.pos.y) === 'hop') c.hop = 0;   // a fence: over it
        c.pos.x = nx; c.pos.z = nz; map.resolve?.(c.pos, 0.35);
        const moved = Math.hypot(c.pos.x - (c.lx ?? nx - 1), c.pos.z - (c.lz ?? nz)); c.stuck = moved < c.speed * dt * 0.3 ? c.stuck + dt : Math.max(0, c.stuck - dt); c.lx = c.pos.x; c.lz = c.pos.z;
    }

    // `ctx` for a creature's own blow: the game's, so numbers and rewards show as for the hero's.
    const blow = (c, h, dmg, status = null, element = null) => { if (h?.alive) { h.hit(Math.max(1, Math.round(dmg * (0.9 + Math.random() * 0.2))), c.pos, 0, player.lastCtx, status, element, c.id); } };
    function bolt(c, h, dmg, big = false) {
        const m = new THREE.Mesh(boltGeo, big ? takeMat : boltMat); m.scale.setScalar(big ? 1.8 : 1);
        m.position.set(c.pos.x + Math.sin(c.facing) * 0.5, c.pos.y + 1.35, c.pos.z + Math.cos(c.facing) * 0.5); scene.add(m);
        bolts.push({ m, h, c, dmg, t: 0 }); sfx.cast?.();
    }
    const boltGeo = new THREE.IcosahedronGeometry(0.13, 1), boltMat = new THREE.MeshBasicMaterial({ color: 0xb58cff, toneMapped: false }), takeMat = new THREE.MeshBasicMaterial({ color: 0x6a4a9a, toneMapped: false });
    // ragged and soft at its edge: rings of points, each a little in or out, the outer one clear
    const greyGeo = (() => {
        const N = 40, R = [0, 0.45, 0.78, 1], P = [], C = [], I = [], wob = a => 1 + 0.13 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 7 + 2) + 0.07 * Math.sin(a * 13);
        R.forEach((r, j) => { for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; P.push(Math.cos(a) * r * wob(a), 0, Math.sin(a) * r * wob(a)); C.push(1, 1, 1, [1, 0.95, 0.6, 0][j]); if (j) { const q = (i + 1) % N, o = j * N, u = o - N; I.push(u + i, o + q, o + i, u + i, u + q, o + q); } } });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); return g;
    })();
    function greyGrass(at, r) {   // where she took: the ground goes grey, and stays so a while
        const m = new THREE.Mesh(greyGeo, new THREE.MeshBasicMaterial({ color: 0x75726c, vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
        m.position.set(at.x, ground(at.x, at.z, at.y) + 0.06, at.z); m.scale.setScalar(r); scene.add(m); marks.push({ m, t: 0 });
    }

    // The attack made together.
    function art(id) {
        const c = list.find(x => x.id === id); if (!c || c.down || c.charge < 1 || p.dead) return false;
        const foes = foesNear(16); if (!foes.length) return false;
        const h = (lastFoe?.alive && foes.includes(lastFoe)) ? lastFoe : foes.sort((a, b) => dist(a.pos, p.pos) - dist(b.pos, p.pos))[0];
        c.charge = 0; speechT = 0; say(c, 'art');
        if (id === 'tavi') { c.act = { kind: 'grab', t: 0, h }; taunt = 4.5; }
        else c.act = { kind: 'take', t: 0, h, done: false };
        return true;
    }
    function hurt(id, dmg) {   // a creature's blow on one of them (ctx.hurtRemote)
        const c = list.find(x => x.id === id); if (!c || c.down) return !!c;
        c.hp -= dmg * (id === 'tavi' ? 0.7 : 1); c.hurtT = 0;
        hud.floater?.(c.pos.clone().setY(c.pos.y + 2), `${dmg}`, '#e8a0a0');
        if (c.hp <= 0) { c.hp = 0; say(c, 'down'); c.down = true; c.act = null; c.downT = 0; }
        return true;
    }

    function think(c, dt) {
        const D = c.def, foes = c.foes;
        c.cd -= dt; c.hurtT += dt;
        if (c.down) { c.speed = 0; c.downT += dt; if (calm > 2.5 && c.downT > 2) { c.down = false; c.hp = c.max * 0.5; say(c, 'up'); } return; }
        if (calm > 4) c.hp = Math.min(c.max, c.hp + c.max * 0.12 * dt);
        const A = c.act;
        if (A) {
            A.t += dt; const h = A.h;
            if (h?.alive) c.facing += wrap(Math.atan2(h.pos.x - c.pos.x, h.pos.z - c.pos.z) - c.facing) * (1 - Math.exp(-dt * 12));
            if (A.kind === 'grab') {
                if (!h?.alive || A.t > 5.5) { c.act = null; return; }
                const near = 1.05 + 0.5 * ((h.scale ?? 1) - 1);
                if (!A.held) { if (dist(c.pos, h.pos) > near + 0.35) { walk(c, h.pos.x, h.pos.z, 8.5, dt); if (A.t > 2) c.act = null; return; } A.held = A.t; sfx.smash?.(); blow(c, h, D.dmg(stats.level) * 1.5); }
                c.speed = 0; const core = coreOf(h.pos);   // held fast: it cannot move or strike, and your blows bite deeper
                core?.addStatus('entangled', 250); core?.addStatus('cursed', 250);
                if (A.t - A.held > (h.elite?.boss ? 2 : 3.2)) c.act = null;
                return;
            }
            if (A.kind === 'take') {
                c.speed = 0;
                if (!A.done && A.t > 0.75) {
                    A.done = true; const at = h?.alive ? h.pos : c.pos; let n = 0;
                    for (const f of foesNear(20)) if (dist(f.pos, at) < 5) { blow(c, f, D.dmg(stats.level) * 3.2, null, 'arcane'); n++; bolts.push(thread(f.pos, c)); }
                    if (n) { const g = Math.round(stats.maxHealth * Math.min(0.3, 0.12 + 0.06 * n)); stats.health = Math.min(stats.maxHealth, stats.health + g); hud.floater?.(p.pos.clone().setY(p.pos.y + 2.2), `+${g}`, '#a8e0a0'); }
                    greyGrass(c.pos, 2.6); sfx.boom?.();
                }
                if (A.t > 1.3) c.act = null;
                return;
            }
            if (!A.done && A.t > (A.kind === 'cast' ? 0.34 : 0.2)) { A.done = true; if (h?.alive) { if (A.kind === 'cast') bolt(c, h, D.dmg(stats.level)); else if (dist(c.pos, h.pos) < D.reach + 1.1) { blow(c, h, D.dmg(stats.level)); if (h.alive) coreOf(h.pos)?.shove(c.pos, 45); } } }
            if (A.t > (A.kind === 'cast' ? 0.62 : 0.42)) c.act = null; else { c.speed *= 0.8; return; }
        }
        if (foes.length) {
            if (c.id === 'tavi') {   // the one that threatens you most: nearest to you, then the one he is on
                if (!c.foe?.alive || !foes.includes(c.foe) || Math.random() < dt * 0.4) c.foe = foes.reduce((b, h) => (!b || dist(h.pos, p.pos) < dist(b.pos, p.pos) ? h : b), null);
                const h = c.foe, near = D.reach * 0.8 + 0.4 * ((h.scale ?? 1) - 1), d = dist(c.pos, h.pos);
                // stand on your side of it, a little off the line, so your own blows and aim stay clear
                const a = Math.atan2(p.pos.x - h.pos.x, p.pos.z - h.pos.z) + 0.75 * c.side;
                if (d > near + 0.5) walk(c, h.pos.x + Math.sin(a) * near, h.pos.z + Math.cos(a) * near, 6.4, dt);
                else { c.speed *= 0.7; c.facing += wrap(Math.atan2(h.pos.x - c.pos.x, h.pos.z - c.pos.z) - c.facing) * (1 - Math.exp(-dt * 12)); if (c.cd <= 0) { c.cd = D.every * (0.9 + Math.random() * 0.25); c.combo = ((c.combo ?? 0) % 3) + 1; c.act = { kind: 'strike', t: 0, h, done: false }; sfx.swing?.(); } }
            } else {   // what you strike; she keeps her distance and never stands in your way
                const h = lastFoe?.alive && foes.includes(lastFoe) ? lastFoe : (c.foe?.alive && foes.includes(c.foe) ? c.foe : foes[0]); c.foe = h;
                const d = dist(c.pos, h.pos), a = Math.atan2(c.pos.x - h.pos.x, c.pos.z - h.pos.z), close = foes.some(f => dist(f.pos, c.pos) < 3);
                if (d > D.range + 1.5 || close) walk(c, h.pos.x + Math.sin(a + (close ? 0.5 * c.side : 0)) * D.range, h.pos.z + Math.cos(a + (close ? 0.5 * c.side : 0)) * D.range, 5.4, dt);
                else { c.speed *= 0.7; c.facing += wrap(Math.atan2(h.pos.x - c.pos.x, h.pos.z - c.pos.z) - c.facing) * (1 - Math.exp(-dt * 12)); }
                if (c.cd <= 0 && d < D.range + 3) { c.cd = D.every * (0.9 + Math.random() * 0.25); c.act = { kind: 'cast', t: 0, h, done: false }; }
            }
            return;
        }
        // walking with you: a step behind, one on each side; they stop when you stop, and look about
        const back = D.back + (p.speed > 4 ? 0.5 : 0), a = c.heading ?? p.facing;
        if (p.speed > 0.4) c.heading = a + wrap(p.facing - a) * (1 - Math.exp(-dt * 2.5));
        const f = c.heading ?? p.facing, tx = p.pos.x - Math.sin(f) * back + Math.cos(f) * 1.25 * D.side, tz = p.pos.z - Math.cos(f) * back - Math.sin(f) * 1.25 * D.side, d = Math.hypot(tx - c.pos.x, tz - c.pos.z);
        if (d > (p.speed > 0.4 || c.speed > 0.5 ? 0.3 : 2.2)) walk(c, tx, tz, Math.max(p.speed * 1.02 + Math.min(4, d * 0.8), 2), dt);
        else { c.speed *= Math.exp(-dt * 8); if (c.speed < 0.08) c.speed = 0; c.facing += wrap(Math.atan2(p.pos.x - c.pos.x, p.pos.z - c.pos.z) * 0.5 + p.facing * 0.5 - c.facing) * (p.speed < 0.3 ? 0 : 1) * dt; }
    }
    // a thread of what she takes, flying back to her
    function thread(from, c) { const m = new THREE.Mesh(boltGeo, takeMat); m.position.copy(from).setY(from.y + 1); m.scale.setScalar(1.3); scene.add(m); return { m, back: c, t: 0 }; }

    function draw(c, dt, cam) {
        const r = c.model.root, A = c.act;
        const g = ground(c.pos.x, c.pos.z, c.pos.y); c.pos.y += (g - c.pos.y) * (1 - Math.exp(-dt * 16)); if (Math.abs(g - c.pos.y) > 3) c.pos.y = g;
        if (c.hop != null) { c.hop += dt / 0.55; if (c.hop >= 1) c.hop = null; }
        c.lie = (c.lie ?? 0) + ((c.down ? 1 : 0) - (c.lie ?? 0)) * (1 - Math.exp(-dt * 7));
        r.position.set(c.pos.x, c.pos.y + (c.hop != null ? Math.sin(c.hop * Math.PI) * 0.7 : 0) + c.lie * 0.18, c.pos.z); r.rotation.set(-Math.PI / 2 * 0.95 * c.lie, c.facing, 0, 'YXZ');
        const swim = map.swimming?.(c.pos.x, c.pos.z);
        const foe = c.foe?.alive && c.foes?.length ? c.foe : null;
        c.model.update(dt, { speed: c.speed, sprinting: c.speed > 5.2, hopK: c.hop, hurtK: c.hurtT < 0.4 ? c.hurtT / 0.4 : null, limp: c.hp < c.max * 0.3 && !c.down ? 1 : 0,
            strikeK: A?.kind === 'strike' ? Math.min(1, A.t / 0.42) : null, strikeCombo: c.combo ?? 1, strikeHand: 'R', castK: A?.kind === 'cast' ? Math.min(1, A.t / 0.62) : A?.kind === 'take' ? Math.min(0.62, A.t / 1.3) : A?.kind === 'grab' && A.held ? 0.5 : null,
            castHand: 'R', incant: A?.kind === 'take', swim: swim ? { moving: c.speed > 0.3, dive: false } : null, blockK: null, look: foe ? foe.pos : null });
    }

    function hud2() {
        const st = document.getElementById('status'), r = st?.getBoundingClientRect(), on = list.length && !document.body.classList.contains('cinema') && r?.width;
        box.style.display = on ? 'flex' : 'none'; if (!on) { speech.style.opacity = 0; return; }
        const k = `${Math.round(r.right)},${Math.round(r.top)}`;
        if (k !== box._k) { box._k = k; box.style.left = `${r.left + 6}px`; box.style.top = `${r.bottom + 12}px`; speech.style.left = `${r.left + 4}px`; speech.style.top = `${r.bottom + 78}px`;   /* (under the bars: beside them they covered the hints on a phone) */ }
        for (const c of list) {
            const ready = c.charge >= 1 && !c.down, q = `${Math.round(c.charge * 40)}|${Math.round(c.hp / c.max * 50)}|${c.down}|${ready && fight > 0}`;
            if (q === c._q) continue; c._q = q;
            c.ring.style.background = `conic-gradient(${c.def.color} ${c.charge * 360}deg,#0006 0)`;
            c.b.style.boxShadow = ready && fight > 0 ? `0 0 16px 4px ${c.def.color}` : 'none'; c.b.style.opacity = c.down ? 0.45 : 1; c.fill.style.width = `${c.hp / c.max * 100}%`;
        }
    }

    let called = null;   /* (a quest's own call: ids, or null for the trial's setting) */
    const wantIds = () => { if (called) return called; const s = settings.companions ?? 'off'; return s === 'both' ? ['tavi', 'elira'] : COMPANIONS[s] ? [s] : []; };
    addEventListener('keydown', e => { if (e.repeat || !list.length || /^(INPUT|TEXTAREA)$/.test(e.target?.tagName)) return; const c = list.find(x => x.def.key === e.code); if (c) art(c.id); });

    function clearFx() { for (const b of bolts) b.m.removeFromParent(); for (const k of marks) { k.m.material.dispose(); k.m.removeFromParent(); } bolts.length = marks.length = 0; }
    return {
        list, art, hurt, say, foesNear, call(ids) { called = ids; },
        // who creatures may go for: this hero and the companions standing; while Tavi calls them, only him
        targets(base) {
            if (!list.length || !list[0].shown) return base;
            const t = taunt > 0 ? list.find(c => c.id === 'tavi' && !c.down) : null;
            return [...base.map(q => (t && q.id === 'me' ? { ...q, dead: true } : q)), ...list.map(c => ({ id: c.id, pos: c.pos, dead: c.down || (!!t && c !== t) }))];
        },
        owns: id => list.some(c => c.id === id),
        update(dt, m, camera) {
            const ids = online() || !allowed(m) ? [] : wantIds(), key = ids.join();
            if (key !== was) {
                was = key;
                for (let i = list.length - 1; i >= 0; i--) if (!ids.includes(list[i].id)) { list[i].model.root.removeFromParent(); list[i].b.remove(); list.splice(i, 1); }
                for (const id of ids) if (!list.some(c => c.id === id)) { const c = make(id); list.push(c); map = m; place(c); }
            }
            if (!list.length) { if (box.style.display !== 'none') hud2(); return; }
            const moved = m !== map || m.scene !== scene; map = m; scene = m.scene;
            if (moved) { clearFx(); for (const c of list) { scene.add(c.model.root); place(c); c.act = null; } }
            const ride = !!p.mounted || !!p.diving || !!p.drift, foes = ride || p.dead ? [] : foesNear(15).sort((a, b) => dist(a.pos, p.pos) - dist(b.pos, p.pos));
            { const struck = foes.find(h => { const s = coreOf(h.pos)?.s; return s && s.byMe && (h === lastFoe ? false : s.flash > 0.15); }); if (struck) lastFoe = struck; }
            if (foes.length) { if (fight <= 0 && list.length) say(list[Math.floor(Math.random() * list.length)], 'fight', 0.6); fight = 1.5; calm = 0; } else { if (fight > 0 && (fight -= dt) <= 0 && !p.dead) say(list[Math.floor(Math.random() * list.length)], 'won', 0.45); calm += dt; }
            taunt = Math.max(0, taunt - dt);
            if (calm > 8 && !ride && p.speed > 1 && (walkT -= dt) <= 0) { walkT = 60 + Math.random() * 60; say(list[Math.floor(Math.random() * list.length)], 'walk'); }
            if (speechT > 0 && (speechT -= dt) <= 0) speech.style.opacity = 0;
            const L = stats.level ?? 1;
            for (const c of list) {
                const mx = c.def.hp(L); if (mx !== c.max) { c.hp *= mx / c.max; c.max = mx; }
                c.shown = !ride; c.model.root.visible = c.shown;
                if (ride) { c.away = true; continue; }
                if (c.away) { c.away = false; place(c); }
                const d = dist(c.pos, p.pos);
                if (d > 38 || (c.stuck > 1.4 && (d > 5 || c.stuck > 4)) || Math.abs(c.pos.y - p.pos.y) > 14) place(c);   // left behind or caught on something: back with you
                c.foes = foes;
                if (fight > 0) { const b4 = c.charge; c.charge = Math.min(1, c.charge + dt / c.def.charge); if (b4 < 1 && c.charge >= 1) say(c, 'ready', 0.5); }
                think(c, dt);
                // not inside you, nor inside each other
                for (const o of [p, ...list]) { if (o === c || c.down) continue; const q = o.pos, e = dist(c.pos, q), k = 0.62; if (e < k && e > 1e-4) { c.pos.x = q.x + (c.pos.x - q.x) / e * k; c.pos.z = q.z + (c.pos.z - q.z) / e * k; } }
                draw(c, dt, camera);
            }
            for (let i = bolts.length - 1; i >= 0; i--) {
                const b = bolts[i]; b.t += dt; const to = b.back ? b.back.pos : b.h.pos, ty = to.y + 1.1, dx = to.x - b.m.position.x, dy = ty - b.m.position.y, dz = to.z - b.m.position.z, d = Math.hypot(dx, dy, dz), v = (b.back ? 11 : 17) * dt;
                if (d <= v + 0.35 || b.t > 2.5 || (!b.back && !b.h.alive)) { if (!b.back && b.t <= 2.5 && b.h.alive) blow(b.c, b.h, b.dmg, null, 'arcane'); b.m.removeFromParent(); bolts.splice(i, 1); continue; }
                b.m.position.x += dx / d * v; b.m.position.y += dy / d * v; b.m.position.z += dz / d * v;
                m.fx?.fire?.emit?.({ x: b.m.position.x, y: b.m.position.y, z: b.m.position.z, vx: 0, vy: 0.2, vz: 0, life: 0.3, size: [0.22, 0.04], c0: [0.7, 0.5, 1, 0.8], c1: [0.3, 0.15, 0.6, 0] });
            }
            for (let i = marks.length - 1; i >= 0; i--) { const k = marks[i]; k.t += dt; k.m.material.opacity = 0.75 * Math.min(1, k.t * 3) * clamp((25 - k.t) / 6, 0, 1); if (k.t > 25) { k.m.material.dispose(); k.m.removeFromParent(); marks.splice(i, 1); } }
            hud2();
        },
    };
}
