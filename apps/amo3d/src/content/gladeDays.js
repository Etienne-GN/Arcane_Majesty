// Eldrin's days (0.71, docs/3d/ELDRINS_DAYS_PLAN.md): the opening, then two days at home that teach the game — before
// chapter 1. Only a campaign just begun; they can be passed over for the night of the voice. Game-only (origin "game").
//   day 1 An Ordinary Day: water, eggs, milk, wood, the garden, the broom (Guiding Hand), a meal, study, sleep
//   day 2 Rain on the Vale: herbs in the rain, Drying Wind, an animal studied (Stilling), the boars, a potion, the stars
// No waiting: every task done moves the sun on. Steps are told by tell(id); the gold mark reads spot(id).
import { whenPlaying } from '../game/cinema.js';
import * as THREE from 'three';

const T = (id, label) => ({ id, type: 'talk', target: id, label, required: 1 });
export const GLADE_QUESTS = {
    main_day_one: { id: 'main_day_one', title: 'An Ordinary Day', type: 'main', origin: 'game', description: 'Ten years in the tower, and the mornings are still made of the same small things. Water, bread, the animals; then the books.',
        steps: [T('d1_water', 'Draw water at the well, over the bridge'), T('d1_eggs', "Gather the eggs from the hens' nests"), T('d1_milk', 'Milk the cow'), T('d1_wood', 'Split wood at the chopping block'), T('d1_garden', 'See to the vegetable beds'),
            T('d1_broom', 'In the tower: set the broom to work with Guiding Hand'), T('d1_meal', 'Cook a meal at a fire'), T('d1_study', 'Study at your desk, up the ladder'), T('d1_sleep', 'Sleep, at the top of the tower')], reward: { xp: 40, gold: 0, items: [] } },
    main_day_two: { id: 'main_day_two', title: 'Rain on the Vale', type: 'main', origin: 'game', description: 'It has rained since before dawn. Herbs are best picked wet, says every herbal ever written, by people who stayed indoors.',
        steps: [T('d2_herbs', 'Pick herbs in the rain'), T('d2_dry', 'Dry yourself with Drying Wind'), T('d2_study', 'Hold an animal still with Stilling, and go close to study it'), { id: 'd2_boars', type: 'kill', target: 'feral_boar', label: 'Drive the boars from under the oaks, past the farm (0/2)', required: 2 },
            T('d2_potion', 'Brew a potion at the cauldron'), T('d2_stars', 'Watch the stars from the study window')], reward: { xp: 60, gold: 0, items: [] } },
};
export function registerGladeDays(stats) { stats.generatedQuests ??= {}; for (const [id, q] of Object.entries(GLADE_QUESTS)) stats.generatedQuests[id] = JSON.parse(JSON.stringify(q)); }

const SPOTS = { d1_water: [1934, -1435], d1_eggs: [1903, -1404], d1_milk: [1906, -1403], d1_wood: [1912, -1400], d1_garden: [1909.5, -1389], d2_herbs: [1992, -1359], d2_boars: [1925, -1343], d2_potion: [1916, -1407] };
const GOT = { well_water: 'd1_water', fresh_egg: 'd1_eggs', fresh_milk: 'd1_milk', wood: 'd1_wood', stick: 'd1_wood', firewood: 'd1_wood', carrot: 'd1_garden', potato: 'd1_garden', cabbage: 'd1_garden', forest_herb: 'd2_herbs', silverleaf: 'd2_herbs', moonpetal: 'd2_herbs' };
const LESSONS = ['guiding_hand', 'drying_wind', 'stilling'].map(k => `spell:${k}`);
const HOURS = { main_day_one: [7, 19.5], main_day_two: [8, 20] };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createGladeDays({ stats, hud, dialogue, quests, save, player, world, cinema, hands, everyday, onDone }) {
    const flags = () => (stats.flags ??= {}), p = player.state;
    const active = () => ['main_day_one', 'main_day_two'].find(q => stats.questLog?.[q]?.status === 'active') ?? null;
    const done = id => { const q = active(); return !q || (stats.questLog[q].progress?.[id] ?? 0) >= 1; };
    const left = () => { const q = active(); return q ? GLADE_QUESTS[q].steps.filter(s => (stats.questLog[q].progress?.[s.id] ?? 0) < s.required) : []; };
    const say = (lines, then) => dialogue.start(lines.map(l => (typeof l === 'string' ? { speaker: '', text: l } : { speaker: l[0], text: l[1] })), then);
    const day0 = () => Math.floor((stats.gameMinutes ?? 0) / 1440) * 1440;
    const wield = id => { if (!hands.enabled) return; const side = hands.magicHand() ?? 'L'; const a = `spell:${id}`; if (hands.equip(side, a, LESSONS.filter(x => x !== a)) === 'full') hands.equip(side, a, ['hit', ...Object.keys(stats.spells ?? {}).map(k => `spell:${k}`)]); };   /* (a full hand: the last lesson's spell gives way, or Stilling was said to be in it and was not) */
    let clockTo = null, told = {}, then = null;   /* (then: what waits for the black to lift — a dialogue pauses the game, the fade with it) */

    function tell(id) {
        const q = active(); if (!q || done(id) || !GLADE_QUESTS[q].steps.some(s => s.id === id)) return false;
        quests.manager.onTalk(id); const n = GLADE_QUESTS[q].steps.length, k = 1 - left().length / n, [a, b] = HOURS[q];
        clockTo = Math.max(stats.gameMinutes ?? 0, day0() + (a + (b - a) * k) * 60); save(); return true;
    }
    function give(list) { for (const [id, n] of list) if (stats.countItem(id) < n && !stats.addItem(id, n - stats.countItem(id)) && makeRoom(id)) stats.addItem(id, n - stats.countItem(id)); }
    /** The satchel holds ten kinds of things, a day's chores bring more: what the farm gave goes to his chest downstairs. */
    function makeRoom(id = null) {
        if (flags().glade_days !== 'on') return false;
        const box = (stats.chestContents.eldrin_tower_hall ??= []), cooked = active() !== 'main_day_one' || done('d1_meal');
        let n = 0;
        for (const it of [...stats.inventory]) {
            if (it.id === id || !(cooked ? /^(wood|stick|firewood|bark|resin|feather\w*|fresh_egg|fresh_milk|well_water|carrot|potato|cabbage)$/ : /^(wood|stick|firewood|bark|resin|feather\w*)$/).test(it.id)) continue;
            const got = box.find(c => c.id === it.id); if (!got && box.length >= 24) continue;
            const q = it.qty; stats.removeItem(it.id, q); if (got) got.qty += q; else box.push({ id: it.id, qty: q }); n++;
        }
        if (n) hud.message('What the farm gave is in your chest, downstairs in the tower');
        return n > 0;
    }
    const put = (x, z, facing) => { const m = world.current; p.pos.set(x, m.groundAt?.(x, z) ?? m.heightAt(x, z), z); p.facing = facing; if (p.vel) p.vel.set?.(0, 0, 0); };
    const setHour = h => { stats.gameMinutes = day0() + h * 60; };

    // ---------- the opening ----------
    function opening() {
        const H = (x, z, up) => V(x, world.current.heightAt(x, z) + up, z);
        const pose = (id, len) => { let on = false; return () => { if (!on) { on = true; player.playMove(id, len, 'R'); } }; };
        const glade = [
            { len: 11, text: 'There is a tower in the hills of Thaloria, and a man who keeps it.', start: () => { setHour(6.2); put(1992, -1360.4, 0); }, get eye() { return [H(1990, -1345, 26), H(1972, -1366, 15)]; }, look: [V(1915, 34, -1420), V(1915, 32, -1420)] },
            { len: 10, text: 'He knows what grows here, and on which side of the stone.', start: () => { setHour(7.4); put(1992, -1360.4, 0); }, step: pose('kneel', 10), get eye() { return [H(1994.2, -1357.6, 1.5), H(1993.6, -1357.5, 1.25)]; }, get look() { return H(1992, -1360, 0.8); } },
            { len: 11, text: 'What it will do, stirred slowly, and what it will do if he looks away.', start: () => { setHour(15.6); put(1916, -1405.7, Math.PI); }, step: pose('stir', 11), get eye() { return [H(1919.6, -1404.6, 1.9), H(1918.9, -1405.4, 1.7)]; }, get look() { return H(1916, -1406.4, 1.15); } },
            { len: 11, text: 'He has written down the stars every clear night for ten years. They have never once surprised him.', start: () => { setHour(22.5); put(1980, -1375, -2.2); }, step: pose('gaze', 11), get eye() { return [H(1982.6, -1372.2, 0.7), H(1982.2, -1372.6, 0.5)]; }, get look() { return [H(1979, -1376.2, 1.9), H(1978, -1377.4, 3.4)]; } },
        ];
        let sw = false;
        const tower = [
            { len: 12, map: 'tower', spawn: 'door', free: true, text: 'The rest he reads, and doubts, and writes again. The broom has learned to manage on its own.',
                start: map => { setHour(21); const D = map.desk ?? { x: -1, z: -1.15 }; p.pos.set(D.x + 0.95, 5, D.z + 0.5); p.facing = Math.atan2(D.x - p.pos.x, D.z - p.pos.z); }, step: pose('write', 12), eye: [V(2.2, 7.1, 1.6), V(1.6, 6.8, 1.2)], look: V(-0.6, 5.95, -0.8) },
            { len: 9, map: 'tower', free: true, text: 'It is a small life, and it is his.', start: () => { p.pos.set(-0.5, 0, -0.9); p.facing = 2.1; sw = !!everyday()?.sweepNow?.(); }, eye: [V(-2.2, 2.5, 2.4), V(-1.8, 2.2, 2.6)], look: V(1, 0.6, 0.4) },
        ];
        cinema.play({ shots: [...glade, ...tower], onEnd: () => { flags().opening_seen = true; wake(1); } });
    }
    // ---------- the mornings ----------
    function wake(day) {
        const rise = () => { const b = (world.current.stations ?? []).find(s => s.mode === 'bed'); if (b) { p.pos.copy(b.pos); p.facing = 0; } clockTo = null; };
        const go = () => { rise(); setHour(day === 1 ? 7 : 8); then = day === 1 ? choose : dayTwo; };
        if (world.id === 'tower') go(); else world.go('tower', 'door', null, null, go);
    }
    function choose() {
        setHour(7); say(['Morning comes in by the eastern window, the way it always does.'], () => dialogue.start([{ speaker: '', text: 'Two ordinary days are left before the voice.', choices: [
            { text: 'Live them (about fifteen minutes; teaches the game)', onPick: () => { flags().glade_days = 'on'; quests.start('main_day_one'); hud.banner('An Ordinary Day'); save(); } },
            { text: 'Go straight to the night of the voice', onPick: () => finish() }] }]));
    }
    function dayTwo() { setHour(8); quests.start('main_day_two'); hud.banner('Rain on the Vale'); give([['empty_bottle', 2]]); say(['Rain on the roof, and by the sound of it, in no hurry.', ['Eldrin', 'Herbs, then. They will be at their best. I will not.']]); save(); }
    function finish() { flags().glade_days = 'done'; clockTo = null; wield('fireball'); setHour(21); save(); onDone(); }

    /** The bed, while the days last: true if this has dealt with it. */
    function sleep() {
        const q = active(); if (!q) return false;
        const rest = left().filter(s => s.id !== 'd1_sleep');
        if (q === 'main_day_two') { hud.message('Not yet. The sky will clear tonight, and the telescope is waiting.'); return true; }
        if (rest.length) { hud.message(`Not yet: ${rest[0].label.toLowerCase()}.`); return true; }
        tell('d1_sleep'); stats.health = stats.maxHealth; stats.mana = stats.maxMana; stats.vigor = stats.maxVigor; stats.gameMinutes = day0() + 1440 + 480;
        cinema.play({ shots: [{ len: 3.2, free: true, eye: [V(-1.6, 12, 1.6), V(-1.4, 11.8, 1.5)], look: V(1.3, 10.6, -1.7), text: 'You sleep. Toward morning, it begins to rain.', fade: 0.9 }], onEnd: () => { makeRoom(); wake(2); } });
        return true;
    }
    function desks(map) {
        if (map._days) return; map._days = true; const D = map.desk ?? { x: -1, z: -1.15 }, C = map.compassAt ?? { x: 2.35, z: 0.1 };
        const add = (id, x, z, use) => map.stations.push({ mode: id === 'd2_stars' ? 'stargaze' : 'desk_study', id, pos: V(x, 5, z), onUse: use, get hidden() { const q = active(); return !q || !GLADE_QUESTS[q].steps.some(s => s.id === id) || done(id); } });   /* (each on its own day: the telescope on day one ended the days) */
        add('d1_study', D.x + 0.95, D.z + 0.3, () => { if (done('d1_study')) return; if (left().some(s => s.id === 'd1_meal')) return hud.message('Not on an empty stomach. A meal first.'); player.playMove('write', 4, 'R');
            say(['You read until the light goes amber. Four chronicles, four hands, four centuries: and in every one, the same year is missing. Not torn out. Simply not there, as if nobody had noticed they had skipped it.', ['Eldrin', 'A copyist\'s error. Four times.'], 'You underline it anyway.'], () => tell('d1_study')); });
        add('d2_stars', C.x, C.z, () => { if (done('d2_stars')) return; if (left().length > 1) return hud.message(`Too early for stars. ${left()[0].label}.`); setHour(22); player.playMove('gaze', 4.5, 'R');
            say(['The rain has washed the sky. You find the old stars one after another, each where ten years of your own handwriting says it will be.', 'All but one. It is a finger\'s breadth from its place, and it is not moving.', ['Eldrin', '...Clouded lens.'], 'You wipe the lens. You look again. Then you go and light the candle at your desk.'], () => { tell('d2_stars'); finish(); }); });
    }
    return {
        /** A map entered: true while the days hold the story back. */
        enter(map, id) {
            const f = flags();
            if (f.glade_days === undefined) { const begun = Object.keys(stats.questLog ?? {}).some(k => k.startsWith('main_')); f.glade_days = begun || f.vision_seen || stats.level > 1 ? 'done' : 'new'; }
            if (f.glade_days === 'done') return false;
            if (id === 'tower') desks(map);
            if (f.glade_days === 'new' && !cinema.on) { if (f.opening_seen) whenPlaying(() => wake(1), 600); else whenPlaying(opening); }
            return true;
        },
        get on() { return flags().glade_days === 'on'; }, sleep, tell, makeRoom,
        gathered(id) { if (GOT[id]) tell(GOT[id]); if (id && /carrot|potato|cabbage/.test(id) && active() === 'main_day_one') give([['carrot', 1], ['potato', 1], ['cabbage', 1], ['well_water', 1]]);
            if (GOT[id] === 'd2_herbs') give([['forest_herb', 2], ['empty_bottle', 1]]); },   /* (always enough for the stew and the potion) */
        cooked() { tell(active() === 'main_day_two' ? 'd2_potion' : 'd1_meal'); },
        magic(kind) { if (kind === 'sweep') tell('d1_broom'); if (kind === 'dry') tell('d2_dry'); if (kind === 'study') tell('d2_study'); },
        /** Day two's rain, until he has dried himself; then the sky clears for the stars. */
        weather() { const q = active(); return !q || flags().glade_days !== 'on' ? null : q === 'main_day_two' && !(done('d2_herbs') && done('d2_dry')) ? 'rain' : 'clear'; },
        /** Where a step is done, for the gold mark: { map, x, z } or { map, station } */
        spot(id) { return SPOTS[id] ? { x: SPOTS[id][0], z: SPOTS[id][1] } : id === 'd1_broom' ? { map: 'tower', x: 1.35, y: 0, z: 1.7 } : id === 'd1_meal' ? { map: 'tower', mode: 'hearth' } : id === 'd1_sleep' ? { map: 'tower', mode: 'bed' } : /^d1_study$|^d2_stars$/.test(id) ? { map: 'tower', id } : null; },
        update(dt) {
            if (then && !world.busy && !cinema.on) { const f = then; then = null; f(); }
            if (clockTo != null) { const m = stats.gameMinutes ?? 0; if (m >= clockTo) clockTo = null; else stats.gameMinutes = Math.min(clockTo, m + dt * 25); }
            const n = left()[0]?.id; if (!n || told[n] || dialogue.open || cinema.on) return;
            if (n === 'd1_broom' && world.id === 'tower') { told[n] = 1; wield('guiding_hand'); hud.message('Guiding Hand is in your hand. Face the broom by the wall and cast it.'); }
            if (n === 'd2_dry') { told[n] = 1; wield('drying_wind'); hud.message('Soaked through. Drying Wind is in your hand: cast it.'); }
            if (n === 'd2_study') { told[n] = 1; wield('stilling'); hud.message('Stilling is in your hand. Face a rabbit, a crow or a deer, cast it, then walk up close.'); }
            if (n === 'd2_boars') { told[n] = 1; wield('fireball'); hud.message('Boars charge in a straight line. Step aside, then strike.'); }
        },
    };
}
