// The first hour, taught and pointed (0.71, docs/3d/ACT1_PLAN.md):
//   hints — one short line for each control, when it is first needed, gone once done, never again in that save
//           (stats.flags.hints; only a hero just begun gets them; Options › Controls › First hints turns them off)
//   goal  — where the active main step is, for the gold mark on the map and the minimap (mapview.js): Act I's steps, one table
import * as THREE from 'three';
import { settings } from '../engine/settings.js';
import { mapFor, modeOf, label } from '../engine/padmap.js';
import { questRules as QR } from '@rules';
import { VIEW } from '../content/world/highRoad.js';

// Steps → the map they are done on; the exact spot there is the station whose id is the step's target.
const STEP_MAP = { ch1_strata: 'tower', ch1_letter: 'tower', ch3_compass: 'tower', ch3_seal: 'tower', ch3_manifest: 'forbidden_archive', ch3_canticle: 'forbidden_archive', ch3_physician: 'forbidden_archive' };
const ROUTE = { forbidden_archive: 'citadel_library' };   // reached through another inside
const WORLDS = new Set(['eldoria', 'outdoor']);
// Acts II and III (0.71): step → the place of the open world it is done in, and the spot there in the place's own metres
// (the scenes of content/chapters.js, sanctuary.js, mountain.js stand on the same numbers).
const SPOT = {
    defeat_malphas: ['the_summit', 0, -6],
    answer: ['sylvan_sanctuary', 0, 30], hermit: ['sylvan_sanctuary', 1.3, -10.3], ch12_hermit: ['sylvan_sanctuary', 1.3, -10.3],
    ch6_oren: ['fire_gate', 0, -8], ch6_betrayal: ['fire_gate', 0, -8],
    ch7_halls: ['inferno_labyrinth', -10.6, 21.2], ch7_crucible: ['inferno_labyrinth', -10.6, 21.2], ch8_xarathos: ['inferno_labyrinth', 34, -34],
    ch9_gate: ['ruins_of_eldoria', 0, 57], ch9_stone: ['ruins_of_eldoria', 0, -40], ch9_voraun: ['ruins_of_eldoria', 0, -36],
    ch10_balrog: ['ruins_of_eldoria', 0, -47], ch11_vorgos: ['ruins_of_eldoria', 0, -42],
};
const CRUCIBLE = [34, -34];

export function createGoal({ stats, quests, player, days = () => null }) {
    const door = (map, to) => (map.triggers ?? []).find(t => t.to === to);
    const mark = (o, name) => (o ? { x: o.x, y: o.y, z: o.z, name } : null);
    const near = list => { const p = player.pos; let b = null, bd = Infinity; for (const o of list) { const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z); if (d < bd) { bd = d; b = o; } } return b; };
    function find(map, id) {
        const log = stats.questLog ?? {}, q = quests.manager.getActiveQuests().find(x => x.type === 'main') ?? (days()?.mark ? quests.manager.getActiveQuests().find(x => /^side_y_/.test(x.id)) : null);   /* (Eldrin's Campaign: his friends' own quests, between two chapters) */
        if (!q) return null;
        const step = QR.questSteps(q).find(s => (log[q.id]?.progress?.[s.id] ?? 0) < s.required);
        if (!step) return null;
        if (days()?.mark) return days().mark({ ...step, label: step.label.replace(/\(\d+\/\d+\)/, '').trim() }, map, id);   /* (Eldrin's Campaign) */
        const sp = days()?.spot(step.id);
        if (sp) {   /* (the days in the glade) */
            const name = step.label.replace(/\(\d+\/\d+\)/, '').trim(), home = sp.map ?? 'eldoria', here = WORLDS.has(id) ? 'eldoria' : id;
            if (here !== home) return mark(here === 'eldoria' ? door(map, 'tower') : (map.triggers ?? []).find(x => WORLDS.has(x.to)), name);
            const st = sp.x == null && (map.stations ?? []).find(s => (sp.id ? s.id === sp.id : s.mode === sp.mode));
            return sp.x != null ? { x: sp.x, y: sp.y, z: sp.z, name } : st ? { x: st.pos.x, y: st.pos.y, z: st.pos.z, name } : null;
        }
        const act2 = SPOT[step.id];
        if (act2 || step.id === 'ch12_ward') return later(map, id, step, act2, step.label.replace(/\(\d+\/\d+\)/, '').trim());
        const goal = STEP_MAP[step.target], text = step.label.replace(/\(\d+\/\d+\)/, '').trim();
        if (goal) {
            if (id === goal) { const st = (map.stations ?? []).find(s => s.id === step.target); return st ? { x: st.pos.x, y: st.pos.y, z: st.pos.z, name: text } : null; }
            const via = ROUTE[goal], t = door(map, goal) ?? (via && door(map, via));
            if (via && WORLDS.has(id) && !stats.flags?.high_road_view && !stats.flags?.['visited:thaloria']) return { x: VIEW.x, z: VIEW.z, name: 'The high road', far: true };   /* (the river road is closed by the rockfall) */
            if (t) return mark(t, text);
            if (via && WORLDS.has(id)) return { x: 1250, z: -1670, name: text };   /* (the Citadel's plateau, not built yet from afar: its door) */
            const out = !WORLDS.has(id) && ((map.triggers ?? []).find(x => WORLDS.has(x.to)) ?? (map.triggers ?? []).find(x => x.to && x.to !== 'forbidden_archive'));
            return out ? mark(out, text) : null;
        }
        if (!WORLDS.has(id)) { const o = q.id === 'main_odysseys_dawn' && (map.triggers ?? []).find(x => WORLDS.has(x.to)); return o ? mark(o, text) : null; }
        if (step.target === 'void_stalker') { const h = near((map.hittables ?? []).filter(x => x.alive && x.kind === 'void_stalker')); return h ? { x: h.pos.x, z: h.pos.z, name: text, far: true } : mark(map.spawns?.gate_east_road ?? { x: 2160, z: -1992 }, text); }
        if (step.target === 'gate_east_road') return mark(map.spawns?.gate_east_road ?? { x: 2160, z: -1992 }, text);
        if (step.target === 'oren') for (const st of map.stamps ?? []) { const o = st.map?.people?.find?.(n => n.r?.npc?.name === 'Oren' || /oren/i.test(n.r?.npc?.id ?? '')); if (o) return { x: o.pos.x + st.ox, z: o.pos.z + st.oz, name: text }; }   /* (over him, not over his shelter) */
        if (step.target === 'oren') return mark((map.mapInfo?.landmarks ?? []).find(l => /Lean-to/.test(l.name)), text);
        return null;
    }
    // Acts II and III
    function later(map, id, step, spot, name) {
        const f = stats.flags ?? {}, out = () => mark((map.triggers ?? []).find(x => WORLDS.has(x.to)) ?? (map.triggers ?? []).find(x => x.to), name);
        if (step.id === 'ch12_ward') {
            const st = (map.stations ?? []).find(s => s.id === 'ch12_sanctum');
            return st ? { x: st.pos.x, y: st.pos.y, z: st.pos.z, name } : WORLDS.has(id) ? mark(door(map, 'tower'), name) : out();
        }
        if (id === 'inferno_halls' && step.id !== 'ch9_gate') {   /* the golems in their order, the Warden, the way down to the crucible */
            const g = !f.halls_golems && (map.stations ?? []).filter(s => /^halls_golem_/.test(s.id ?? '')).find(s => !s.open);
            if (g) return { x: g.pos.x, y: g.pos.y, z: g.pos.z, name };
            const w = !f.halls_walked && (map.hittables ?? []).find(h => h.alive && h.elite?.boss);
            if (w) return { x: w.pos.x, y: w.pos.y, z: w.pos.z, name };
            return mark((map.triggers ?? []).find(t => t.spawn === 'from_halls'), name) ?? out();
        }
        if (!WORLDS.has(id)) return out();
        const st = (map.stamps ?? []).find(s => s.id === spot[0]); if (!st) return null;
        const [x, z] = step.id === 'ch7_crucible' && f.halls_walked ? CRUCIBLE : [spot[1], spot[2]];
        return { x: st.ox + x, z: st.oz + z, name, far: Math.hypot(st.ox + x - player.pos.x, st.oz + z - player.pos.z) > 200 };
    }
    // on another floor: the ladder that goes toward it (Eldrin's tower)
    function climb(map, g) {
        const py = player.pos.y, gy = g?.y ?? 0; if (!g || !(map.stations ?? []).some(s => s.ladder) || Math.abs(gy - py) < 2.5) return g;
        const l = near(map.stations.filter(s => s.mode === (gy > py ? 'ladder_up' : 'ladder_down') && Math.abs(s.pos.y - py) < 1.5));
        return l ? { x: l.pos.x, y: l.pos.y, z: l.pos.z, name: g.name } : g;
    }
    let last = null, at = 0, lastId = null;
    return (map, id) => { const n = performance.now(); if (id !== lastId || n - at > 400) { at = n; lastId = id; last = map ? climb(map, find(map, id)) : null; } return last; };
}

/** A small gold star floating over the next step when it is near (a tower has no minimap to show it on). */
export function createGoalMote() {
    let mesh = null, on = null;
    const make = () => {
        const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 2, r = i % 2 ? 0.05 : 0.15; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath();
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }); g.center();
        return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffc845, toneMapped: false }));
    };
    return { get mesh() { return mesh; }, update(map, g, p, show) {
        const d = g ? Math.hypot(g.x - p.x, g.z - p.z) : 99, vis = !!(show && g && !g.far && d < 26);
        if (!vis) { if (mesh) mesh.visible = false; return; }
        mesh ??= make(); if (on !== map) { on = map; map.scene.add(mesh); }
        const t = performance.now() / 1000, y = g.y ?? map.groundAt?.(g.x, g.z) ?? map.heightAt?.(g.x, g.z) ?? p.y;
        mesh.visible = true; mesh.position.set(g.x, y + 2.05 + Math.sin(t * 1.8) * 0.08, g.z); mesh.rotation.y = t * 1.2;
    } };
}

const CSS = `#hint { position: fixed; left: 50%; top: calc(122px * var(--ui, 1)); transform: translate(-50%, -6px); max-width: min(560px, calc(100vw - 300px)); padding: 8px 18px; z-index: 5; pointer-events: none; text-align: center; opacity: 0; transition: opacity .45s, transform .45s;
    font: calc(18px * var(--ui, 1))/1.35 Georgia, serif; color: #f6ecd2; background: #0b0a10c8; border: 1px solid #f3d88b55; border-radius: 10px; text-shadow: 0 1px 2px #000; }
#hint.on { opacity: 1; transform: translate(-50%, 0); } body.touch-mode #hint { top: 10px; font-size: calc(15px * var(--ui, 1)); max-width: calc(100vw - 460px); padding: 6px 14px; }
#hint b { color: #f3d88b; font-weight: normal; }`;

export function createHints({ stats, input, player, cam, quests, goal }) {
    const flags = () => (stats.flags ??= {});
    const fresh = () => stats.level === 1 && !Object.values(stats.questLog ?? {}).some(q => q.status === 'completed');
    const touch = () => document.body.classList.contains('touch-mode') && input.device !== 'gamepad';
    const pad = a => { const b = mapFor(modeOf(settings.hands))[a]?.[0]; return b ? label(b) : '?'; };
    const say = (t, k, g) => (input.device === 'gamepad' ? g() : touch() ? t : k);
    let el = null, cur = null, shown = 0, rest = 1.5, from = null, yaw0 = 0, sprintT = 0, press = {}, seenMap = false, hp0 = 0;
    const foe = map => (map.hittables ?? []).some(h => h.alive && (h.engaged || h.kind === 'feral_boar' || h.kind === 'void_stalker') && Math.hypot(h.pos.x - player.pos.x, h.pos.z - player.pos.z) < 14);
    // in the order they are offered: when it is wanted, what it says, when it is done
    const LIST = [
        { id: 'move', when: () => true, text: () => say('Drag on the <b>left</b> of the screen to walk', '<b>W A S D</b> to walk', () => '<b>Left stick</b> to walk'), done: () => from && Math.hypot(player.pos.x - from.x, player.pos.z - from.z) > 3 },
        { id: 'look', when: () => true, text: () => say('Drag on the <b>right</b> of the screen to look around', 'Hold the <b>left mouse button</b> and drag to look around', () => '<b>Right stick</b> to look around'), done: () => Math.abs(cam.yaw - yaw0) > 0.5 },
        { id: 'fight', urgent: true, when: foe, text: () => settings.hands
            ? say('The two round buttons are your <b>hands</b>: tap one to strike or cast, hold it to aim', '<b>F</b> right hand, <b>R</b> left hand: press to strike or cast, hold to aim', () => `<b>${pad('handR')}</b> right hand, <b>${pad('handL')}</b> left hand: press to strike or cast, hold to aim`)
            : say('<b>HIT</b> to strike, <b>FIRE</b> to cast', '<b>R</b> to strike, <b>F</b> to cast', () => `<b>${pad('strike')}</b> to strike, <b>${pad('cast')}</b> to cast`), done: () => press.act },
        { id: 'dodge', urgent: true, when: m => foe(m) && flags().hints.fight, text: () => say('<b>HOP</b> while moving to dodge', '<b>Space</b> while moving to dodge', () => `<b>${pad('hop')}</b> while moving to dodge`), done: () => press.hop },
        { id: 'goal', when: m => !!goal() && !!m.mapInfo && flags().hints.move, text: () => say('The <b>gold mark</b> on the small map is your next step. Tap the map to open it', 'The <b>gold mark</b> on the small map is your next step. <b>M</b> opens the map', () => `The <b>gold mark</b> on the small map is your next step. <b>${pad('map')}</b> opens the map`), done: () => seenMap, max: 14 },
        { id: 'use', when: () => !!document.getElementById('prompt')?.textContent, text: () => say('Tap the <b>gold words</b> to use what is beside you', '<b>G</b> to use what is beside you', () => `<b>${pad('hop')}</b> to use what is beside you`), done: () => press.use, max: 12 },
        { id: 'sprint', when: m => WORLDS.has(m.id) && flags().hints.goal && player.speed > 2.5, text: () => say('Push the stick <b>past its ring</b> to run', 'Hold <b>Shift</b> to run', () => `Click the <b>left stick</b> to run`), done: () => sprintT > 0.6, max: 14 },
        { id: 'journal', when: m => WORLDS.has(m.id) && flags().vision_seen, text: () => say('<b>MENU</b>, then Journal: what you know and what comes next', '<b>J</b> opens your journal: what you know and what comes next', () => `<b>${pad('menu')}</b>, then Journal: what you know and what comes next`), done: () => quests.open, max: 10 },
    ];
    function show(h) {
        if (!el) { const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); el = document.createElement('div'); el.id = 'hint'; document.body.append(el); }
        cur = h; shown = 0; el.innerHTML = h.text(); el.classList.add('on');
    }
    function hide(done) { if (!cur) return; if (done) flags().hints[cur.id] = 1; cur = null; rest = done ? 0.9 : 0.3; el.classList.remove('on'); }
    return {
        get current() { return cur?.id ?? null; },
        /** Every frame, menus open or not. */
        update(dt, act, map, { menu, scene, mapOpen }) {
            const f = flags();
            if (f.hints === undefined) f.hints = fresh() ? {} : false;   // (a hero already on the way needs none)
            if (!f.hints || !settings.hints) { hide(false); return; }
            if (mapOpen) { seenMap = true; if (cur?.id === 'goal') hide(true); }
            if (menu && cur?.id === 'use') hide(true);
            if (quests.open && cur?.id === 'journal') hide(true);
            if (menu || scene || player.dead || document.body.classList.contains('title-on')) { if (cur) hide(false); from = null; return; }
            if (!from) { from = { x: player.pos.x, z: player.pos.z }; yaw0 = cam.yaw; }
            press = { act: act.strike || act.cast || act.hand?.length || (act.keys ?? []).some(k => k === 'KeyF' || k === 'KeyR') || stats.mana < hp0 - 0.5, hop: act.hop, use: act.gather || act.use }; hp0 = stats.mana;
            sprintT = player.sprinting ? sprintT + dt : 0;
            if (cur) {
                shown += dt;
                if (shown > 1.2 && cur.done()) return hide(true);
                if (shown > (cur.max ?? 40)) return hide(true);
                const u = !cur.urgent && LIST.find(h => h.urgent && !f.hints[h.id] && h.when(map));
                if (u) { hide(false); show(u); } else if (cur.urgent && !cur.when(map)) hide(false); else if (cur.id === 'use' && !cur.when(map)) hide(false);
                return;
            }
            if ((rest -= dt) > 0) return;
            const h = LIST.find(x => !f.hints[x.id] && x.when(map));
            if (h) { from = { x: player.pos.x, z: player.pos.z }; yaw0 = cam.yaw; show(h); }
        },
    };
}
