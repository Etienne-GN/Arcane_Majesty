// Eldrin's Campaign, chapter 1 "Three Ways" (docs/3d/ELDRINS_CAMPAIGN_SCRIPT.md, _PLAY.md): the bread, the room, the rent,
// the College, the first candle, the port cellars, the homework. A campaign of its own (stats.flags.story === 'youth'):
// none of the Prophecy's quests run in it. It stands where the glade days stand for the Prophecy (main.js `days`).
// Game-only (origin "game"). SIS: his sister's name, in this one place (the user may change it: too near Elara, 2026-12-30).
import * as THREE from 'three';
import { whenPlaying } from '../game/cinema.js';
import { createCharacter } from './models/character.js';
import { buildAjar, buildHatch } from './youthRooms.js';
import { lookFor } from './actors/villagers.js';
import { createSides, SIDE_QUESTS } from './youthSides.js';

export const SIS = 'Elira';
const T = (id, label, required = 1) => ({ id, type: 'talk', target: id, label, required });
export const YOUTH_QUESTS = {
    main_y_bread: { id: 'main_y_bread', title: 'The Bread', type: 'main', origin: 'game', description: 'Winter, and nothing to eat since yesterday. She has a loaf under her arm, and she is laughing.',
        steps: [T('y0_run', `Run after ${SIS}`)], reward: { xp: 10, gold: 0, items: [] } },
    main_y_three_ways: { id: 'main_y_three_ways', title: 'Three Ways', type: 'main', origin: 'game', description: `One room above a shop, one good coat, one set of books, and the rent is late. ${SIS} says it will be all right. She says it the way she says everything, as if she had read it.`,
        steps: [T('y1_satchel', 'Take your satchel'), T('y1_rent', 'Speak to the landlady, in the street'), T('y1_parcel', 'Take the parcel to the porter, on the wharf'), T('y1_bread', 'Buy bread from the baker, on the square'), T('y1_coat', 'Bring the mended coat to the smith'), T('y1_paid', 'Give the landlady her rent'),
            T('y1_climb', `Go up to the College with ${SIS}`), T('y1_class', 'Find Master Sorel\'s class'), T('y1_candle', 'Light the candle'), T('y1_steps', 'Speak to Tavi, on the way out'), { id: 'y1_cellar', type: 'talk', target: 'y1_cellar', label: 'Clear the port cellars', required: 1 }, T('y1_quay', 'Share the coins on the wharf'), T('y1_home', 'Go home'), T('y1_homework', 'Light the candle from across the room'), T('y1_book', `Look under ${SIS}'s mat`)],
        reward: { xp: 120, gold: 0, items: [] } },
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// world metres (Thaloria's market and the high street to the grand bridge; the Lower Town; its wharf)
const RUN = [[1366, -1886], [1378, -1883.5], [1394, -1883], [1409, -1883], [1425, -1884], [1433, -1886], [1441, -1888], [1452, -1891]];
const AT = { door: [1409.2, -1680], landlady: [1411.2, -1676.6], porter: [1413, -1638.5], baker: [1419.6, -1690.8], smith: [1431, -1668.6], sis: [1411.4, -1683], cellar: [1405, -1639.6], quay: [1429, -1632.4] };
const ORDER = YOUTH_QUESTS.main_y_three_ways.steps.map(s => s.id), ERRANDS = ['y1_parcel', 'y1_bread', 'y1_coat'];
const SCARS = ['A goose. A *big* goose.', 'I fell on a cat. Then the cat fell on me.', 'Shaving. In the dark. On a horse.', 'Two wolves. They were arguing, and I took a side.', 'I asked a lady her age.', 'It\'s not a scar. I slept on a gate.'];

export function createYouth({ stats, hud, dialogue, quests, save, player, world, cinema, looks, companions, weatherHour, onChapter }) {
    const p = player.state, F = () => (stats.flags ??= {}), log = q => stats.questLog?.[q];
    const active = () => ['main_y_bread', 'main_y_three_ways'].find(q => log(q)?.status === 'active') ?? null;
    const has = id => { const q = active(); if (log('main_y_three_ways')?.status === 'completed') return true; return q === 'main_y_three_ways' && (log(q).progress?.[id] ?? 0) >= 1; };
    const now = () => (active() === 'main_y_three_ways' ? ORDER.find(id => !has(id)) ?? null : active() ? 'y0_run' : null);
    const say = (lines, then) => dialogue.start(lines.map(l => (typeof l === 'string' ? { speaker: '', text: l } : { speaker: l[0], text: l[1], choices: l[2] })), then);
    const tell = id => { if (!active() || (id !== 'y0_run' && has(id))) return false; quests.manager.onTalk(id); save(); return true; };
    const setHour = h => { stats.gameMinutes = Math.floor((stats.gameMinutes ?? 0) / 1440) * 1440 + h * 60; };
    const go = (map, spawn, then, at = null) => world.go(map, spawn, null, at, then);
    let pend = null; const soon = f => { pend = f; };   /* (a talk pauses the game: what follows waits for it to close) */

    // ---------- people: one body each, moved from place to place ----------
    const cast = {};
    const LOOK = { sis: () => looks.sis, tavi: () => looks.tavi, sorel: () => looks.sorel,
        landlady: () => lookFor({ role: 'villager', archetype: 'peasant_f' }, 2), porter: () => lookFor({ role: 'miner', archetype: 'peasant' }, 1), baker: () => lookFor({ role: 'villager', archetype: 'villager' }, 3), smith: () => lookFor({ role: 'miner', archetype: 'blacksmith' }, 2) };
    const NAME = { sis: SIS, tavi: 'Tavi', sorel: 'Master Sorel', landlady: 'Landlady', porter: 'Porter', baker: 'Baker', smith: 'Smith' };
    function body(id, look, name) {
        if (cast[id]) return cast[id];
        const model = createCharacter(look); model.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
        const c = { id, model, pos: model.root.position, height: 2.2, shown: true, activity: 'work', speed: 0, path: null, map: null, talk: null, r: { id: `youth_${id}`, role: 'villager', npc: { id: `youth_${id}`, name, dialogue: [] } } };
        c.r.onTalk = () => c.talk?.(); return (cast[id] = c);
    }
    const ground = (m, x, z) => m.groundAt?.(x, z) ?? m.heightAt?.(x, z) ?? 0;
    function put(id, m, x, z, facing, talk = null, opt = {}) {
        const c = body(id, opt.look ?? LOOK[id](), opt.name ?? NAME[id]);
        if (c.map !== m) { m.scene.add(c.model.root); c.map = m; }
        c.pos.set(x, opt.y ?? ground(m, x, z), z); c.model.root.rotation.set(0, facing, 0); c.model.root.visible = c.shown = true; c.talk = talk; c.path = null; c.speed = 0; return c;
    }
    const away = (...ids) => { for (const id of ids) { const c = cast[id]; if (c?.map) { c.model.root.removeFromParent(); c.map = null; c.shown = false; } } };
    function stepBody(c, dt) {
        if (c.path?.length && !c.hold) {
            const [x, z] = c.path[0], dx = x - c.pos.x, dz = z - c.pos.z, d = Math.hypot(dx, dz), v = c.pace ?? 1.6;
            if (d < 0.4) { c.path.shift(); if (!c.path.length) { c.path = null; c.onEnd?.(); } }
            else { c.speed += (v - c.speed) * Math.min(1, dt * 6); c.pos.x += dx / d * c.speed * dt; c.pos.z += dz / d * c.speed * dt; const w = Math.atan2(dx, dz) - c.model.root.rotation.y; c.model.root.rotation.y += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 8); c.pos.y = ground(c.map, c.pos.x, c.pos.z); }
        } else c.speed *= Math.exp(-dt * 8);
        c.model.update(dt, { speed: c.speed < 0.05 ? 0 : c.speed, sprinting: c.speed > 5.5, hopK: null });
    }
    // a line spoken while you play
    const line = document.createElement('div'); line.style.cssText = 'position:fixed;left:50%;top:17%;transform:translateX(-50%);max-width:min(520px,70vw);text-align:center;font:italic calc(18px * var(--ui, 1)) Georgia,serif;color:#f6ecd2;text-shadow:0 1px 3px #000,0 0 8px #000;opacity:0;transition:opacity .3s;pointer-events:none;z-index:5'; document.body.append(line);
    let lineT = 0; const call = (who, t) => { line.replaceChildren(Object.assign(document.createElement('b'), { textContent: `${NAME[who] ?? who}  `, style: 'color:#d8b8f0;font-style:normal' }), t); line.style.opacity = 1; lineT = 3.6; };

    // ---------- 1.0 the bread ----------
    let run = null;
    function startBread() {
        const m = world.current; setHour(15.2); if (!active()) quests.start('main_y_bread');
        const s = put('sis', m, RUN[0][0], RUN[0][1], 1.3); s.path = RUN.slice(1).map(q => [...q]); s.pace = 5.4; run = { t: 0, said: 0 };
        put('tavi', m, 1454.4, -1891.8, -1.9); call('sis', 'Run, Eldrin!');
    }
    function stepBread(dt) { if (F().youth_bread || world.id !== 'eldoria') return;
        const s = cast.sis; if (!run || !s?.map) return; run.t += dt;
        const d = Math.hypot(s.pos.x - p.pos.x, s.pos.z - p.pos.z); s.hold = d > 15; s.pace = d < 5 ? 6.6 : 5.2;   /* (never out of sight, never caught) */
        if (s.hold && run.t - run.said > 7) { run.said = run.t; call('sis', ['This way! Keep up!', 'You run like a book!', 'He\'s not even chasing us!'][Math.floor(run.t) % 3]); }
        if (!s.path && d < 5.5) { run = null; soon(meetTavi); }
    }
    function meetTavi() {
        const s = cast.sis, t = cast.tavi; t.model.root.rotation.y = Math.atan2(s.pos.x - t.pos.x, s.pos.z - t.pos.z); s.model.root.rotation.y = Math.atan2(t.pos.x - s.pos.x, t.pos.z - s.pos.z);
        say([`She turns the corner into a very large boy with old scars across his face. He has her by the wrist before she sees him.`, ['Tavi', 'That\'s my bread.'], [SIS, 'It was on a wall.'], ['Tavi', 'I was *next* to the wall.'], 'He looks at her. Then at you, behind her, thin as a rake.', ['Tavi', 'Oh. There\'s two of you.'],
            'He sits down in the snow, breaks the loaf in three, looks at the pieces, and gives away the two larger ones.', ['Eldrin', 'What happened to your face?'], ['Tavi', 'I was very handsome. People complained.'], `It is a poor joke. ${SIS} laughs until she has to sit down too.`], () => soon(() => { tell('y0_run'); twoYears(); }));
    }
    function twoYears() {
        const c = cast.sis?.pos.clone() ?? p.pos.clone(), y = c.y;
        cinema.play({ shots: [{ len: 6, eye: [V(c.x - 5, y + 2.2, c.z + 5), V(c.x - 9, y + 6, c.z + 9)], look: V(c.x + 1, y + 0.9, c.z), title: ['Three Ways', 'Two years later'] }], onEnd: () => { F().youth_bread = true; away('sis', 'tavi'); setHour(5.6); go('youth_room', 'bed', () => { quests.start('main_y_three_ways'); morning(); }); } });
    }
    // ---------- 1.1 the room ----------
    function morning() {
        const m = world.current; room(m);
        say([[SIS, 'You write "ward" with two different marks. I\'ve corrected it. Twice, so you\'d feel it.'], ['Eldrin', 'Have you slept?'], [SIS, 'The candle was still good. It would have been rude.'], [SIS, 'Get up. Your day for the coat. We owe rent, and it won\'t pay itself for being clever.']]);
    }
    function room(m) {
        const s = now(); if (!m._youth) { m._youth = true;
            m.spawns.bed = { x: 1.2, z: -0.6, facing: -1.2 };
            m.stations.push({ mode: 'youth_satchel', pos: m.satchel.position.clone().setY(0), get hidden() { return now() !== 'y1_satchel'; }, onUse: () => { m.satchel.visible = false; tell('y1_satchel'); m.candle.set(false); hud.message('Your satchel'); } });
            m.stations.push({ mode: 'youth_candle', pos: V(1.4, 0, 1.2), get hidden() { return now() !== 'y1_homework'; }, onUse: () => ask('home') });
            m.stations.push({ mode: 'youth_book', pos: m.matAt.clone(), get hidden() { return now() !== 'y1_book'; }, onUse: book }); }
        m.satchel.visible = !has('y1_satchel');
        const night = s === 'y1_homework' || s === 'y1_book', A = m.matAt;
        m.pane.material.color.set(night ? 0x141c30 : 0x8fa6c4); m.candle.set(!night && s === 'y1_satchel');
        if (s === 'y1_book') { const c = put('sis', m, A.x, A.z + 0.82, 0, null, { y: 0.3 }); c.model.root.rotation.x = -Math.PI / 2; }   // in bed, on her back
        else if (s === 'y1_satchel' || night) put('sis', m, A.x + 0.75, A.z + (night ? 0.2 : -0.1), 1.2, () => say([[SIS, { y1_book: 'Mm. Sleeping.', y1_homework: 'Go on. I\'m not looking.', y1_satchel: 'The satchel, Eldrin. By the table. Where it always is.' }[now()] ?? 'Down you go. I\'ll be along when my boots agree to it.']]));
         else away('sis');
    }
    // ---------- asking a flame: stand still and wait. To push is to fail ----------
    let asking = null;
    function ask(where) { const m = world.current; if (asking) return; asking = { where, t: 0, x: p.pos.x, z: p.pos.z, c: where === 'home' ? m.candle : m.mine.candle }; if (asking.c.melted) asking.c.fresh(); call(where === 'home' ? 'sis' : 'sorel', where === 'home' ? 'Slowly.' : 'Ask. Then wait.'); player.playMove?.('gaze', 3, 'R'); }
    function stepAsk(dt) {
        const A = asking; if (!A) return; A.t += dt; const moved = Math.hypot(p.pos.x - A.x, p.pos.z - A.z) > 0.12;
        if (A.where === 'home') {
            if (moved) { asking = null; hud.message('You moved. It did not even notice you.'); return; }
            if (A.t < 3) return; asking = null; const n = (F().youth_tries = (F().youth_tries ?? 0) + 1);
            if (n < 2) { hud.message('The wick smokes, and thinks about it, and goes out. Try again.'); return; }
            return soon(lights);
        }
        const first = !F().youth_melted; if (first && A.t > 0.9) { asking = null; F().youth_melted = true; A.c.melt(); stats.mana = Math.max(0, stats.mana - 10); return soon(() => say(['A white flash. Where the candle stood there is a puddle, with a wick in it.', ['Master Sorel', 'You pushed. Everybody pushes. Again, and this time, ask.'], 'He sets down a new one, holding it by the fingertips.', '(Ask again, then stand still until it answers.)'], () => A.c.fresh())); }
        if (first) return;
        if (moved) { asking = null; A.c.fresh(); hud.message('You hurried it. Stand still until it answers.'); return; }
        if (A.t > 3.2) { asking = null; A.c.set(true); soon(lesson); }
    }
    // ---------- 1.2 the rent ----------
    let paid = 0;
    const coin = n => { stats.gold = (stats.gold ?? 0) + n; hud.message(`+${n} gold`); };
    const T2 = {
        landlady() {
            const s = now();
            if (s === 'y1_rent') return say([['Landlady', 'Two mages in one room, and the rent still late. I\'d have thought magic paid.'], [SIS, 'It does. In candles, mostly. The wrong way round.'], ['Landlady', 'Then earn it. A parcel for the porter on the wharf. A mended coat for the smith. And the baker owes me a loaf; bring it before it\'s stone.']], () => tell('y1_rent'));
            if (s === 'y1_paid') return say([['Landlady', 'Parcel, coat, bread. And the money. Well. I take back half of what I said.'], ['Eldrin', 'Which half?'], ['Landlady', 'I\'ll let you wonder. Off with you, or you\'ll be late to be clever.']], () => { stats.gold = Math.max(0, (stats.gold ?? 0) - 12); tell('y1_paid'); });
            say([['Landlady', ERRANDS.includes(s) ? 'Porter, baker, smith. In any order you like, so long as it\'s today.' : 'Wipe your feet.']]);
        },
        porter() { if (has('y1_rent') && !has('y1_parcel')) return say([['Porter', 'From her? It\'s heavy. What\'s in it?'], ['Eldrin', 'She said not to ask.'], ['Porter', 'Then it\'s candlesticks again. Here. And if you know anyone who isn\'t afraid of rats, the cellars under this wharf are paying.']], () => { coin(5); tell('y1_parcel'); });
            say([['Porter', 'Mind the ropes. And the edge. And the rats.']]); },
        baker() { if (has('y1_rent') && !has('y1_bread')) return say([['Baker', 'The landlady\'s loaf. And a bit of cold rabbit for you two, before you say anything.'], ['Eldrin', 'We can pay.'], ['Baker', 'I know what you can do. Take it while I\'m in a good temper.']], () => { stats.addItem?.('roasted_rabbit', 1); tell('y1_bread'); });
            say([['Baker', 'Somebody lifted a loaf off my wall, two winters back. Never did find out who.']]); },
        smith() {
            if (!has('y1_rent') || has('y1_coat')) return say([['Smith', 'Best stitching I ever had on a coat. Don\'t tell the tailor.']]);
            const end = (n, l) => [{ speaker: 'Smith', text: l, choices: [{ text: 'Take the coins', onPick: () => { coin(n); soon(() => tell('y1_coat')); } }] }];
            say([['Smith', 'Four gold.'], ['Eldrin', 'You agreed on eight.'], ['Smith', 'I agreed on a coat. This is a coat with a story sewn in it.', [
                { text: 'Hold out for the eight', next: end(6, 'Six, and I\'ll say something nice about you to somebody.') }, { text: 'Take the four', next: end(4, 'Sensible lad.') },
                { text: `Let ${SIS} talk to him`, next: [{ speaker: SIS, text: 'Eight. You were going to say eight.' }, { speaker: '', text: 'She has not raised her voice. The smith looks at her a moment too long.' }, ...end(8, '...Eight. I was going to say eight.')] }]]]);
        },
        sis() {
            const s = now();
            if (s === 'y1_climb') return say([[SIS, 'Coat straight. Books under your arm. Try to look as if you\'d slept.', [{ text: 'Go up to the College together', onPick: () => soon(() => { setHour(9); go('citadel_plateau', 'from_library', () => { tell('y1_climb'); call('sis', 'Through the library. Mind the third flagstone, it rocks.'); }); }) }, { text: 'In a moment' }]]]);
            if (s === 'y1_rent') return say([[SIS, 'Be charming. If that fails, be brief.']]);
            say([[SIS, ERRANDS.includes(s) ? ['Smith first. He\'s easier before he\'s eaten.', 'I\'ll be here, being cold in an interesting way.'][Math.random() < 0.5 ? 0 : 1] : 'Go on.']]);
        },
    };
    // ---------- 1.3, 1.4 the College ----------
    function library(m) {
        if (!m._youth) { m._youth = true; m.triggers.push({ x: 5.7, z: 12, r: 0.95, label: 'Master Sorel\'s class', to: 'youth_class', spawn: 'enter' }); m.spawns.youth_class = { x: 3.6, z: 12, facing: -1.57 };
            buildAjar(m.scene, 6.32, 0, 12, -Math.PI / 2); }
        away('a1'); if (now() !== 'y1_class' && now() !== 'y1_climb') return;
        put('a1', m, 1.6, 14, 0, () => say([['Student', `You're ${SIS}'s brother.`], ['Eldrin', 'I\'m Eldrin.'], ['Student', 'Yes. Her brother. Master Sorel\'s is that door, on the right, where the light is.']]), { look: lookFor({ role: 'mage', archetype: 'mage' }, 4), name: 'Student' });
    }
    function classroom(m) {
        const s = now(); if (!m._youth) { m._youth = true; m.stations.push({ mode: 'youth_candle', pos: m.mine.sit.clone(), get hidden() { return now() !== 'y1_candle' || !F().youth_seated; }, onUse: () => ask('class') }); }
        const busy = s === 'y1_class' || s === 'y1_candle'; away('sis', 'tavi', 'sorel', ...[0, 1, 2, 3, 4, 5].map(i => `c${i}`)); if (!busy) return;
        put('sorel', m, m.master.x, m.master.z, 0, () => say([['Master Sorel', 'The candle, Eldrin. Not me. I have been lit already.']]));
        put('sis', m, m.eliras.sit.x, m.eliras.sit.z, Math.PI, () => say([[SIS, 'Shh.']]));
        [0, 1, 4, 5, 6, 11].forEach((k, i) => put(`c${i}`, m, m.places[k].sit.x, m.places[k].sit.z, Math.PI, () => say([['Student', 'Shh.']]), { look: lookFor({ role: 'mage', archetype: i % 2 ? 'mage' : 'civilian' }, i), name: 'Student' }));
        if (s === 'y1_candle') { m.eliras.candle.set(true); put('tavi', m, m.tavis.sit.x, m.tavis.sit.z, Math.PI, () => say([['Tavi', 'Mine\'s looking at me.']])); } else soon(() => classStarts(m));
    }
    function classStarts(m) {
        tell('y1_class'); p.pos.set(m.mine.sit.x, 0, m.mine.sit.z); p.facing = Math.PI;
        say([['Master Sorel', 'You have all been told that magic is power. It is a debt. You ask the world for something, and the world, being polite, remembers that you asked. So. Ask for something small.']], () => {
            const t = put('tavi', m, 0.4, 5, Math.PI, () => say([['Tavi', 'Mine\'s looking at me.']])); t.pace = 2;
            say(['The door opens. A large young man with leaves on his boots looks for a seat.', ['Master Sorel', 'Tavi. You are late.'], ['Tavi', 'There was a bear, Master.'], ['Master Sorel', 'In Thaloria.'], ['Tavi', 'It was lost.'], ['Master Sorel', 'Then I hope you gave it directions. Sit.'], `${SIS}'s candle is already burning. Nobody saw her do it. Sorel did, and says nothing to her at all.`], () => { m.eliras.candle.set(true); t.pos.set(m.tavis.sit.x, 0, m.tavis.sit.z); F().youth_seated = true; save(); });
        });
    }
    function lesson() {
        say(['A small flame, no bigger than a fingernail. It stays.', ['Master Sorel', 'There. You see? It was only waiting to be spoken to.'], [SIS, '(low, as they rise) Mine was perfect. He didn\'t say a word.'], ['Eldrin', 'Perhaps that\'s what he says when it\'s perfect.']], () => soon(() => { tell('y1_candle'); setHour(13); go('citadel_plateau', 'from_library', () => outside(world.current)); }));
    }
    function outside() { place('steps'); }
    // ---------- 1.5 the cellars ----------
    let mother = null, tide = 0, under = false;
    function cellar(m) {
        if (!m._youth) { m._youth = true;
            const w = new THREE.Mesh(new THREE.PlaneGeometry(m.mapInfo.half * 2, m.mapInfo.half * 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2f4a44, transparent: true, opacity: 0.72, roughness: 0.12, metalness: 0.2 })); w.position.y = 0.17; m.scene.add(w); }
        mother = (m.hittables ?? []).find(h => h.elite?.boss) ?? mother;
        if (mother && !mother._youth) { const hit = mother.hit.bind(mother); mother._youth = true; mother.hit = (...a) => { if (under) { hud.floater?.(mother.pos.clone().setY(0.8), 'under water', '#9ac8c0'); return false; } return hit(...a); }; }
    }
    function stepCellar(dt) {
        const h = mother; if (!h || world.id !== 'port_cellars') return;
        if (!h.alive) { if (now() === 'y1_cellar') { tell('y1_cellar'); coin(24); call('sis', 'I\'m keeping the tooth.'); } return; }
        const tavi = companions()?.list.find(c => c.id === 'tavi'); tide += dt;
        if (!h.engaged) { under = false; tide = 0; }
        else if (!under && tide > 9) { under = true; tide = 0; call('tavi', 'She\'s gone under! Tap me, I\'ll pull her out!'); if (tavi) tavi.charge = 1; }
        else if (under && (tavi?.act?.kind === 'grab' && tavi.act.held || tide > 6.5)) { if (tide <= 6.5) call('tavi', 'Got her! Now!'); under = false; tide = 0; }
        if (h.root) h.root.position.y = (h.pos?.y ?? 0) - (h._sink = (h._sink ?? 0) + ((under ? 1.15 : 0) - (h._sink ?? 0)) * Math.min(1, dt * 5));
    }
    // ---------- 1.6 homework ----------
    function lights() {
        say([[SIS, 'You\'re asking it as if it might say no.'], ['Eldrin', 'It might. That\'s what asking is.'], [SIS, 'Then don\'t ask.']], () => soon(() => {
            world.current.candle.set(true); setHour(22); const glows = [];
            cinema.play({ shots: [
                { len: 3, free: true, eye: [V(2.4, 1.9, 1.9), V(2.0, 1.7, 1.4)], look: world.current.candle.g.position.clone(), text: 'She does not even turn her head.' },
                { len: 8, map: 'eldoria', spawn: 'thaloria_lower:youth_room', eye: [V(1415, 11, -1692), V(1415, 14.5, -1698)], look: [V(1415, 3, -1668), V(1415, 2, -1640)], text: 'The candle lights. So does the one across the street, and the next, and every candle down the lane to the river.',
                    start: m => { for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, z = -1684 + i * 2.7, g = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc860, toneMapped: false })), y = ground(m, 1415 + s * 6.3, z) + 1.7 + (i % 3) * 0.35; g.position.set(1415 + s * 6.35, y, z); g.visible = false; const halo = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffa840, transparent: true, opacity: 0.22, depthWrite: false })); g.add(halo); m.scene.add(g); glows.push(g); } },
                    step: k => glows.forEach((g, i) => { g.visible = k > 0.12 + i * 0.043; }) },
            ], onEnd: () => { for (const g of glows) g.removeFromParent(); go('youth_room', 'bed', () => { room(world.current); world.current.candle.set(true); say(['Somewhere in the dark, a dog begins to bark.', ['Eldrin', 'How did you do that?'], 'She is looking at her hand. She is not frightened. That is what you will remember.', [SIS, 'I don\'t know.'], [SIS, 'Isn\'t it lovely?']], () => soon(() => { tell('y1_homework'); room(world.current); })); }); } });
        }));
    }
    function book() {
        say(['Under the mat, a book. Old, no title, half its pages cut out.', ['Eldrin', 'Where did you get this?'], [SIS, 'From a shelf nobody was using.'], ['Eldrin', 'They\'d throw you out. *You*. They\'d have to teach the rest of us instead.'], [SIS, 'Half of it is missing. Doesn\'t that make you want to know who was so afraid of it?'], 'She falls asleep. You mean to put it back in the morning. You slip it into your satchel.'], () => soon(() => {
            tell('y1_book'); F().youth_chapter = 1; onChapter?.(); setHour(6.5); save();
            cinema.play({ shots: [{ len: 6, free: true, eye: [V(2.2, 2.3, 2.2), V(2.4, 2.5, 2.4)], look: V(-1, 0.5, 0), title: ['Three Ways', 'End of chapter one'] }], onEnd: () => hud.message('Chapter two is still being written. The city is yours meanwhile. ' + SIS + ' is at the bookseller\'s, Tavi on the quay.') }); }));
    }
    // ---------- who stands where ----------
    function place(why) {
        const m = world.current, s = now(); if (!m || world.id !== 'eldoria' || active() !== 'main_y_three_ways') { if (log('main_y_three_ways')?.status === 'completed') sides.place(m); return; }
        const town = has('y1_satchel'); if (town) { put('landlady', m, ...AT.landlady, 1.4, T2.landlady); put('porter', m, ...AT.porter, Math.PI, T2.porter); put('baker', m, ...AT.baker, -1.57, T2.baker); put('smith', m, ...AT.smith, Math.PI, T2.smith); }
        const i = ORDER.indexOf(s);
        if (i >= 1 && i <= ORDER.indexOf('y1_climb')) put('sis', m, ...AT.sis, 1.5, T2.sis); else away('sis');
        away('tavi');
        if (s === 'y1_steps') { const q = m.spawns['citadel_plateau:from_library'] ?? p.pos, f = q.facing ?? 0, sx = Math.sin(f), sz = Math.cos(f); put('tavi', m, q.x + sx * 4 + sz * 1.4, q.z + sz * 4 - sx * 1.4, f + Math.PI, steps); put('sis', m, q.x + sx * 5.2 - sz * 0.8, q.z + sz * 5.2 + sx * 0.8, f + Math.PI, steps); }
        if (s === 'y1_cellar') { put('tavi', m, AT.cellar[0] + 3.4, AT.cellar[1] + 1.8, 1.2, () => say([['Tavi', 'After you. I\'m being polite. It isn\'t the smell.']])); put('sis', m, AT.cellar[0] + 3.9, AT.cellar[1] + 0.2, 1.4, () => say([[SIS, 'Stand where I can see what you\'re hitting.']])); }
        if (s === 'y1_quay') { put('tavi', m, AT.quay[0], AT.quay[1], 0.2, quay); put('sis', m, AT.quay[0] + 1.3, AT.quay[1], -0.2, quay); }
    }
    function steps() {
        say(['Tavi breaks his bread in three without thinking about it. He has done it every day for two years.', ['A small child', 'What happened to your face?'], ['Tavi', SCARS[3]], [SIS, 'Last week it was a goose.'], ['Tavi', SCARS[0]], [SIS, 'The port pays for clearing a cellar of rats. I\'ve said yes for all three of us.', [
            { text: 'Go down to the port together', onPick: () => soon(() => { tell('y1_steps'); setHour(15); go('thaloria_lower', 'youth_cellar', () => place()); }) }, { text: 'Not yet' }]]]);
    }
    function quay() {
        if (now() !== 'y1_quay') return say([['Tavi', SCARS[Math.floor(Math.random() * SCARS.length)]]]);
        say(['Feet over the water, you count the coins into three heaps.', ['Tavi', 'Three ways.'], [SIS, 'You did half the work.'], ['Tavi', 'I ate half the bread.'], [SIS, 'We have the exercise for tomorrow. A candle, from across the room. Come home, Eldrin.', [{ text: 'Go home with her', onPick: () => soon(() => { tell('y1_quay'); tell('y1_home'); setHour(22); go('youth_room', 'bed', () => room(world.current)); }) }, { text: 'Stay a while' }]]]);
    }
    const sides = createSides({ sis: SIS, stats, hud, quests, save, player, world, say, soon, call, put, away, cast, coin, ground, dialogue });
    sides.friends = () => friends(world.id); const friends = id => companions()?.call(id === 'port_cellars' && now() === 'y1_cellar' ? ['tavi', 'elira'] : sides.ids());
    /** The doors and arrivals of the chapter, in the open world. */
    function doors(ow) {
        if (!ow.spawns['thaloria_lower:youth_room']) Object.assign(ow.spawns, { 'thaloria_lower:youth_room': { x: AT.door[0] + 2.2, z: AT.door[1], facing: Math.PI / 2 }, 'thaloria_lower:youth_cellar': { x: AT.cellar[0] + 5, z: AT.cellar[1], facing: Math.PI / 2 }, 'thaloria:youth_market': { x: RUN[0][0] - 6, z: RUN[0][1] - 0.5, facing: Math.PI / 2 } });
        for (const t of [{ _y: 1, x: AT.door[0], z: AT.door[1], r: 1.1, label: 'Home — the room above the shop', to: 'youth_room', spawn: 'enter' }, { _y: 2, x: AT.cellar[0], z: AT.cellar[1], r: 1.3, label: 'The port cellars', to: 'port_cellars', spawn: 'enter' }]) if (!ow.triggers.some(q => q._y === t._y)) ow.triggers.push(t);
        if (!ow._yHatch && ow.scene) { ow._yHatch = buildHatch(ow.scene, AT.cellar[0], ground(ow, ...AT.cellar), AT.cellar[1], 0); }
        const c = ow.triggers.find(q => q._y === 2), open = has('y1_steps'); c.to = open ? 'port_cellars' : null; c.label = open ? 'The port cellars' : 'The port cellars — something is moving down there';
    }
    let doorT = 0;
    const api = {
        doors, tell, call, people: cast, now,
        enter(map, id) {
            if (map.stamps) doors(map); asking = null;
            const back = id === 'port_cellars' ? { map: 'thaloria_lower', spawn: 'youth_cellar', label: 'the cellar door' } : { map: 'youth_room', spawn: 'bed', label: 'the room above the shop' };   // (a fall wakes him here, until he chooses a cairn of his own)
            if (!stats.respawnPoint || stats.respawnPoint.youth) stats.respawnPoint = { ...back, youth: true }; friends(id);
            if (!F().youth_bread) { if (id === 'eldoria') whenPlaying(startBread); else whenPlaying(() => go('thaloria', 'youth_market'), 400); return true; }
            if (id === 'youth_room') { if (now()) room(map); } else if (id === 'youth_class') classroom(map); else if (id === 'citadel_library') library(map); else if (id === 'port_cellars') cellar(map); else if (map.stamps) place();
            return true;
        },
        get on() { return false; }, sleep: () => false, makeRoom: () => false, gathered() {}, cooked() {}, magic() {},
        weather() { return !F().youth_bread ? 'snow' : now() ? 'clear' : null; },
        /** Someone of the chapter within reach, before the town's own people. */
        person(pos, within = world.id === 'youth_room' ? 1.7 : 2.8) {   /* (a small room: she must not talk over the door) */ let b = null, bd = within; for (const c of Object.values(cast)) { if (c.map !== world.current || !c.shown || !c.talk) continue; const d = Math.hypot(c.pos.x - pos.x, c.pos.z - pos.z); if (d < bd && Math.abs(c.pos.y - pos.y) < 2.5) { bd = d; b = c; } } return b; },
        spot: () => null,
        /** The gold mark: where the step is done, from wherever he stands. */
        mark(step, map, id) {
            if (/^y[bs]_/.test(step.id)) { const t = map.stamps ? null : (map.triggers ?? []).find(q => q.to); return map.stamps ? sides.mark(step.id, step.label) : t ? { x: t.x, z: t.z, name: step.label } : null; }
            const name = step.label, w = map.stamps, at = (x, z) => ({ x, z, name }), out = () => { const t = (map.triggers ?? []).find(q => q.to); return t ? at(t.x, t.z) : null; }, s = step.id;
            if (s === 'y0_run') { const c = cast.sis; return c?.map === map ? at(c.pos.x, c.pos.z) : null; }
            const home = /^y1_(satchel|homework|book)$/.test(s); if (home) { if (id !== 'youth_room') return w ? at(...AT.door) : out(); const q = map.stations.find(q2 => !q2.hidden && /^youth/.test(q2.mode)); return q ? at(q.pos.x, q.pos.z) : null; }
            if (s === 'y1_class' || s === 'y1_candle') { if (id === 'youth_class') return at(map.mine.sit.x, map.mine.sit.z); if (id === 'citadel_library') return at(5.7, 12); const t = w && map.triggers.find(q => q.to === 'citadel_library'); return t ? at(t.x, t.z) : w ? at(1250, -1670) : out(); }
            if (!w) { if (id === 'port_cellars' && s === 'y1_cellar' && mother) return at(mother.pos.x, mother.pos.z); return out(); }
            if (s === 'y1_steps') { const c = cast.tavi; return c?.map === map ? at(c.pos.x, c.pos.z) : null; }
            const k = { y1_rent: 'landlady', y1_paid: 'landlady', y1_parcel: 'porter', y1_bread: 'baker', y1_coat: 'smith', y1_climb: 'sis', y1_cellar: 'cellar', y1_quay: 'quay', y1_home: 'door' }[s]; return k ? at(...AT[k]) : null;
        },
        update(dt) {
            if (pend && !dialogue.open && !world.busy && !cinema.on) { const f = pend; pend = null; f(); }
            if (lineT > 0 && (lineT -= dt) <= 0) line.style.opacity = 0;
            const m = world.current; if ((doorT -= dt) <= 0) { doorT = 1; if (m.stamps) doors(m); }
            for (const c of Object.values(cast)) if (c.map === m) stepBody(c, dt);
            stepBread(dt); stepAsk(dt); stepCellar(dt); sides.update(dt);
            const k = now(); if (k !== api._last) { api._last = k; if (m.stamps && k && k !== 'y0_run') place(); }
        },
    };
    return api;
}
export function registerYouth(stats) { stats.generatedQuests ??= {}; for (const [id, q] of Object.entries({ ...YOUTH_QUESTS, ...SIDE_QUESTS })) stats.generatedQuests[id] = JSON.parse(JSON.stringify(q)); }
