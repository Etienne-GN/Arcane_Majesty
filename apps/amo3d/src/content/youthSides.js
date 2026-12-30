// Eldrin's Campaign, chapter 1's two side quests (docs/3d/ELDRINS_CAMPAIGN_PLAY.md), open once the chapter is told:
//   "Half a Book" (Elira): a bookseller cuts his books in two and sells each half. His boy knows where the rest is:
//     follow him through the streets without being seen (the same rules will serve to follow a lantern in chapter 4).
//   "The Snare Thief" (Tavi, and Elira if you ask her): three snares robbed, small footprints, wolves, and the thief.
// Everything is read from the quest's own progress, so a reload anywhere picks up where it was. Game-only.
import * as THREE from 'three';
import { flat } from '../engine/lib.js';
import { createWolves } from './actors/wolf.js';
import { lookFor } from './actors/villagers.js';
import boyCast from './people/thaloria_child_market.json';
import thiefCast from './people/coldhearth_child.json';

const T = (id, label, required = 1) => ({ id, type: 'talk', target: id, label, required });
export const SIDE_QUESTS = {
    side_y_book: { id: 'side_y_book', title: 'Half a Book', type: 'side', origin: 'game', description: 'Elira paid for a whole book and got the first half of one. The bookseller says that is how it was written. His boy leaves with a full satchel every morning and comes back with an empty one.',
        steps: [T('yb_follow', 'Follow the bookseller\'s boy, unseen'), T('yb_shed', 'Look behind the crates'), T('yb_back', 'Have a word with the bookseller')], reward: { xp: 60, gold: 0, items: [] } },
    side_y_snares: { id: 'side_y_snares', title: 'The Snare Thief', type: 'side', origin: 'game', description: 'Somebody is emptying Tavi\'s snares on the slope east of the port. He is not angry. He says it is very neat work.',
        steps: [T('ys_look', 'Look at the snares', 3), T('ys_trail', 'Follow the small footprints'), T('ys_wolves', 'Drive off the wolves'), T('ys_thief', 'Speak to the thief')], reward: { xp: 80, gold: 0, items: [] } },
};
// world metres: the stall, the boy's round (each point a corner where he may look back), his master's crates
const STALL = [1426, -1698.4], ELI = [1430.6, -1694.8], ROUND = [[1424, -1696], [1431, -1696], [1431, -1668], [1431, -1648], [1414, -1648], [1398, -1648], [1398, -1672], [1398, -1688], [1384.4, -1688], [1384.4, -1681]], SHED = [1382, -1678.7];
const QUAY = [1429, -1632.4], SNARES = [[1514, -1654], [1536, -1640], [1551, -1618]], ROCK = [1566, -1598];

export function createSides({ sis, stats, hud, quests, save, player, world, say, soon, call, put, away, cast, coin, ground, dialogue }) {
    const p = player.state, F = () => (stats.flags ??= {}), log = q => stats.questLog?.[q], on = q => log(q)?.status === 'active', done = q => log(q)?.status === 'completed';
    const free = () => log('main_y_three_ways')?.status === 'completed';
    const step = q => (on(q) ? SIDE_QUESTS[q].steps.find(s => (log(q).progress?.[s.id] ?? 0) < s.required)?.id ?? null : null);
    const tell = id => { quests.manager.onTalk(id); save(); };
    const near = (x, z, r) => Math.hypot(p.pos.x - x, p.pos.z - z) < r;
    const nod = (q, line) => () => say([line]);

    // ---------- things built once in the open world ----------
    let set = null;
    function build(m) {
        if (set?.m === m) return; const g = new THREE.Group(); m.scene.add(g); set = { m, g, snares: [], prints: [] };
        const wood = flat(0x6a4c33), dark = flat(0x43301f), rope = flat(0xa08a60), paper = flat(0xd8c9a2), covers = [0x6a2f2a, 0x2f4a5a, 0x4a5a34, 0x6a5630].map(c => flat(c)), H = (x, z) => ground(m, x, z);
        const add = (par, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
        const books = (par, x, y, z, n, seed) => { for (let i = 0, h = 0; i < n; i++) { const t = 0.035 + ((seed * 7 + i * 5) % 4) * 0.008, ry = Math.sin(seed + i * 2.3) * 0.3; add(par, new THREE.BoxGeometry(0.2, t, 0.27), covers[(seed + i) % 4], x, y + h + t / 2, z, 0, ry); add(par, new THREE.BoxGeometry(0.185, t * 0.7, 0.262), paper, x + 0.012, y + h + t / 2, z, 0, ry); h += t; } };
        { const s = new THREE.Group(); s.position.set(STALL[0], H(...STALL), STALL[1] + 1.15); g.add(s);   // the stall: a trestle table
            add(s, new THREE.BoxGeometry(2.2, 0.06, 0.8), wood, 0, 0.8, 0); for (const x of [-0.9, 0.9]) for (const z of [-0.28, 0.28]) add(s, new THREE.CylinderGeometry(0.035, 0.04, 0.8, 7), dark, x, 0.4, z, 0, 0, x > 0 ? -0.08 : 0.08);
            /* (no awning: the talk's camera stood inside it) */
            books(s, -0.8, 0.83, 0, 4, 1); books(s, -0.45, 0.83, 0.1, 2, 5); books(s, 0.1, 0.83, -0.05, 5, 3); books(s, 0.6, 0.83, 0.08, 3, 8); books(s, 0.9, 0.83, -0.1, 1, 2); m.addWall?.({ x: STALL[0] - 0.55, z: STALL[1] + 1.15, r: 0.55 }); m.addWall?.({ x: STALL[0] + 0.55, z: STALL[1] + 1.15, r: 0.55 }); }
        { const s = new THREE.Group(); s.position.set(SHED[0], H(...SHED), SHED[1]); g.add(s);   // the crates, and the second halves behind them
            for (const [x, z, w, y, r] of [[-0.6, -0.7, 0.8, 0.4, 0.1], [0.3, -0.85, 0.75, 0.375, -0.2], [-0.35, -0.75, 0.6, 1.08, 0.3], [-0.75, 0.75, 0.7, 0.35, 0.05]]) { add(s, new THREE.BoxGeometry(w, w, w), wood, x, y, z, 0, r); for (const e of [-1, 1]) add(s, new THREE.BoxGeometry(w + 0.03, 0.07, w + 0.03), dark, x, y + e * (w / 2 - 0.05), z, 0, r); }
            books(s, -0.75, 0.7, 0.75, 6, 4); books(s, -0.4, 0, 0.1, 7, 2); books(s, -0.68, 0, 0.05, 5, 6); m.addWall?.({ x: SHED[0] - 0.3, z: SHED[1] - 0.8, r: 0.7 }); }
        SNARES.forEach(([x, z], i) => { const s = new THREE.Group(); s.position.set(x, H(x, z), z); s.rotation.y = i * 2.1; g.add(s);   // a bent stick, two pegs, a loop hanging loose
            add(s, new THREE.TorusGeometry(0.62, 0.028, 6, 14, Math.PI), wood, 0, 0.02, 0); for (const e of [-0.62, 0.62]) add(s, new THREE.CylinderGeometry(0.035, 0.02, 0.32, 6), dark, e, 0.12, 0); add(s, new THREE.TorusGeometry(0.12, 0.009, 5, 14), rope, 0.05, 0.36, 0.02, 0.2, 0.3); add(s, new THREE.CylinderGeometry(0.008, 0.008, 0.18, 5), rope, 0.03, 0.55, 0.01); set.snares.push(s);
            m.stations.push({ mode: 'youth_snare', pos: s.position.clone(), get hidden() { return step('side_y_snares') !== 'ys_look' || (log('side_y_snares').progress.ys_look ?? 0) !== i; }, onUse: () => look(i) }); });
        // the prints: small, close together, and a red thread on a thorn here and there
        const P = [...SNARES, ROCK], pg = new THREE.CircleGeometry(0.11, 9).rotateX(-Math.PI / 2).scale(0.62, 1, 1.25), pm = new THREE.MeshStandardMaterial({ color: 0x3a2c1e, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), red = flat(0xb03a30);
        for (let k = 0; k < 3; k++) { const [ax, az] = P[k], [bx, bz] = P[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / 0.55), a = Math.atan2(bx - ax, bz - az), leg = new THREE.Group(); g.add(leg); set.prints.push(leg); const im = new THREE.InstancedMesh(pg, pm, n - 5), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); im.receiveShadow = true; im.frustumCulled = false; leg.add(im);
            for (let i = 0; i < n - 5; i++) { const t = (i + 2) / n, side = i % 2 ? 0.1 : -0.1, w = Math.sin(t * Math.PI * 2) * 1.6, x = ax + (bx - ax) * t + Math.cos(a) * (w + side), z = az + (bz - az) * t - Math.sin(a) * (w + side); im.setMatrixAt(i, M.compose(new THREE.Vector3(x, H(x, z) + 0.035, z), Q.setFromEuler(E.set(0, a, 0)), new THREE.Vector3(1, 1, 1))); if (i % 11 === 5) { const y = H(x, z); add(leg, new THREE.CylinderGeometry(0.012, 0.022, 0.75, 5), dark, x + 0.35, y + 0.35, z, 0.1, 0, -0.15); add(leg, new THREE.BoxGeometry(0.2, 0.09, 0.012), red, x + 0.48, y + 0.68, z, 0, 0.6, -0.3); } } }
        { const geo = new THREE.SphereGeometry(1.75, 18, 12), q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 1 + 0.09 * Math.sin(x * 2.1 + z * 1.3) + 0.06 * Math.sin(y * 3 + x * 2.7); q.setXYZ(i, x * k * 1.15, Math.min(1.05, y * k * 0.85), z * k); } geo.computeVertexNormals(); add(g, geo, new THREE.MeshStandardMaterial({ color: 0x7c7a72, roughness: 0.95 }), ROCK[0], H(...ROCK) + 0.75, ROCK[1]); m.addWall?.({ x: ROCK[0], z: ROCK[1], r: 1.75 }); }
        m.stations.push({ mode: 'youth_shed', pos: new THREE.Vector3(SHED[0] + 0.5, H(...SHED), SHED[1]), get hidden() { return step('side_y_book') !== 'yb_shed'; }, onUse: shed });
        show();
    }
    function show() { if (!set) return; const n = done('side_y_snares') ? -1 : on('side_y_snares') ? log('side_y_snares').progress.ys_look ?? 0 : 0; set.prints.forEach((g, i) => { g.visible = i < n; }); set.snares.forEach(g => { g.visible = on('side_y_snares'); }); }

    // ---------- Half a Book ----------
    const own = c => { const l = lookFor({ role: 'child' }, 1), o = JSON.parse(JSON.stringify(c.look)); return { ...l, ...o, body: { ...l.body, ...o.body }, parts: { ...l.parts, ...o.parts } }; }, boyLook = () => own(boyCast);
    let tail = null, mark = null;
    function sign() {   // the "?" over his head, which grows as he grows sure of you
        if (mark) return mark; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.font = 'bold 54px Georgia'; x.textAlign = 'center'; x.lineWidth = 7; x.strokeStyle = '#1a1208'; x.strokeText('?', 32, 50); x.fillStyle = '#ffd36a'; x.fillText('?', 32, 50);
        mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); return mark;
    }
    function startTail(m, i = 0) { const b = put('boy', m, ...ROUND[i], 0, null, { look: boyLook(), name: 'Bookseller\'s boy' }); b.pace = 2.1; b.r.npc.name = 'The boy'; tail = { i, k: 0, wait: i ? 2.5 : 4, look: 0, lost: 0, home: b.model.root.rotation.y }; m.scene.add(sign()); }
    const seenFrom = (m, a) => { const d = Math.hypot(p.pos.x - a.x, p.pos.z - a.z), n = Math.ceil(d); for (let i = 1; i < n; i++) { const x = a.x + (p.pos.x - a.x) * i / n, z = a.z + (p.pos.z - a.z) * i / n; if (m.blockedAt?.(x, z, 0.15, ground(m, x, z))) return false; } return true; };
    function stepTail(m, dt) {
        const b = cast.boy; if (step('side_y_book') !== 'yb_follow') { if (b?.map && tail) { away('boy'); tail = null; mark?.removeFromParent(); } return; }
        if (!tail || b?.map !== m) { if (near(...ROUND[0], 45)) startTail(m); return; }
        const d = Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z), yaw = b.model.root.rotation.y, facing = ((p.pos.x - b.pos.x) * Math.sin(yaw) + (p.pos.z - b.pos.z) * Math.cos(yaw)) / Math.max(0.01, d);
        // he hears you within a few steps, and sees you only when he is turned your way with nothing between
        const heard = d < (p.speed > 6 ? 7 : p.speed > 0.5 ? 3.6 : 1.8), sees = facing > 0.45 && d < 17 && seenFrom(m, b.pos);
        tail.k = Math.max(0, Math.min(1, tail.k + dt * (tail.i === 0 && tail.wait > 0 ? -1 : heard ? 1.1 : sees ? 1.5 - d / 17 : -0.35)));
        sign().visible = tail.k > 0.04; sign().scale.setScalar(0.35 + 0.65 * tail.k); sign().position.set(b.pos.x, b.pos.y + 2, b.pos.z);
        const back = why => { const i = Math.max(0, tail.i - 1); call('Boy', why); hud.message(i ? 'He has seen you. Fall back, and let him get ahead.' : 'He will not leave while you stand there. Step away, and let him go first.'); startTail(m, i); };
        if (tail.k >= 1) return back(tail.i > 1 ? 'Are you *following* me?' : 'What are you looking at?');
        tail.lost = d > 34 ? tail.lost + dt : 0; if (tail.lost > 5) { hud.message('You lost him. He passes the last corner again.'); return startTail(m, Math.max(0, tail.i - 1)); }
        if (tail.wait > 0) { tail.wait -= dt; if (tail.look) { const w = tail.home + Math.PI * Math.min(1, Math.max(0, Math.sin(Math.min(1, (tail.look - tail.wait) / tail.look) * Math.PI) * 1.6)); b.model.root.rotation.y = w; } return; }
        if (b.path) return;
        if (tail.at !== tail.i && tail.i > 0) { /* (arrived at a corner) */ tail.at = tail.i; if (tail.i === ROUND.length - 1) { mark?.removeFromParent(); away('boy'); tail = null; tell('yb_follow'); hud.message('He empties the satchel behind the crates, and runs off whistling.'); return; }
            if (tail.i % 2 === 0) { tail.home = b.model.root.rotation.y; tail.look = tail.wait = 2.6; return; } }
        tail.i++; tail.look = 0; b.path = [[...ROUND[tail.i]]];
    }
    function shed() {
        say(['Behind the crates, dry under a sheet: books. No. The second halves of books, forty or fifty, cut along the spine with a very good knife, each with a new first page sewn in.', ['Eldrin', '"Volume Two."'], 'Near the top is the other half of *On Slow Tides*. It begins in the middle of a word.'], () => soon(() => { tell('yb_shed'); place(world.current); }));
    }
    const SELL = 'Bookseller';
    function seller() {
        const s = step('side_y_book'); if (s !== 'yb_back') return say([[SELL, done('side_y_book') ? 'Whole books. All of them whole. Count the pages, if you like. Everybody does, now.' : 'Fine books. Rare books. Mostly rare.']]);
        const end = (lines, f) => { const L = lines.map(l => (typeof l === 'string' ? { speaker: '', text: l } : { speaker: l[0], text: l[1] })); L[L.length - 1].choices = [{ text: 'Go', onPick: () => soon(() => { f?.(); tell('yb_back'); place(world.current); }) }]; return L; };
        say([[SELL, 'Ah. The young lady with the opinions. And a brother.'], [sis, 'He\'s found the ends of all your books. He\'s very thorough. It runs in the family.'], [SELL, '...What do you want?', [
            { text: '"Sew them back together. All of them."', next: end([[SELL, 'That will take me until spring.'], [sis, 'Then you\'ll have something to read.'], 'He gives back the money, and does not quite dare to ask how you followed the boy.'], () => coin(8)) },
            { text: '"Thirty gold, and we never saw it."', next: end(['He pays at once, which means it was worth sixty.', [sis, 'I\'d have asked for the *books*, Eldrin.'], 'She says it lightly. She does not say anything else until the corner.'], () => { coin(30); F().yb_bribe = true; }) },
            { text: `(Let ${sis} answer)`, next: end([[sis, 'Good people! A game! He reads you the last line of any book on this table, and if he can\'t, it\'s yours!'], 'By noon the table is empty. The bookseller sits on his stool with his hands in his lap.', [sis, 'What? He agreed to it.'], ['Eldrin', 'He didn\'t say anything.'], [sis, 'Exactly.']], () => { coin(8); stats.addItem?.('health_potion', 1); F().yb_game = true; }) }]]]);
    }
    function elira() {
        const s = step('side_y_book');
        if (s === 'yb_follow') return say([[sis, 'Not beside *me*. Beside *him*. Behind him. Far behind him. Eldrin, have you never done anything wrong?'], '(Keep your distance. At some corners he looks back: be behind something, or very still and far away.)']);
        if (s === 'yb_shed') return say([[sis, 'Well? Where does he go?']]); if (s === 'yb_back') return say([[sis, 'You do the frowning. I\'ll do the talking.']]);
        if (done('side_y_book')) { if (on('side_y_snares') || !done('side_y_snares')) return say([[sis, F().yb_bribe ? 'I\'ve read your half. It was the better one.' : 'It ends well, by the way. *On Slow Tides*. The sea wins.']]); return say([[sis, 'Go away, I\'m at a good part.']]); }
        say([[sis, 'I bought a book. *On Slow Tides*. It stops in the middle of a sentence.'], [SELL, 'A daring ending. Much admired in the south.'], [sis, 'It stops in the middle of a *word*.'], [sis, '(low) His boy goes off with a full satchel and comes back with an empty one. He knows my face. He doesn\'t know yours. Nobody ever does, it\'s your best quality.', [{ text: 'Follow the boy', onPick: () => soon(() => { quests.start('side_y_book'); save(); place(world.current); }) }, { text: 'Later' }]]]);
    }

    // ---------- The Snare Thief ----------
    let pack = null;
    const go = both => soon(() => { F().ys_both = both; quests.start('side_y_snares'); save(); away('tavi'); if (both) away('sis'); hooks.friends(); show(); call('tavi', 'East of the port. Mind the nettles. I didn\'t.'); });
    function tavi() {
        if (done('side_y_snares')) return say([['Tavi', 'Two rabbits this morning. And one snare I never set, with a better knot than mine.']]);
        say([['Tavi', 'Somebody\'s robbing my snares. Three mornings running.'], ['Eldrin', 'You don\'t look angry.'], ['Tavi', 'It\'s very neat work. I want to meet them.', [{ text: 'Go with Tavi', onPick: () => go(false) }, ...(step('side_y_book') ? [] : [{ text: `Go, and fetch ${sis} on the way`, onPick: () => go(true) }]), { text: 'Later' }]]]);
    }
    function look(i) {
        const L = [
            [['Tavi', 'Cord\'s not broken. It\'s been *untied*. A fox doesn\'t untie.'], ...(F().ys_both ? [[sis, 'A polite fox.']] : []), 'Beside the peg, a footprint. It is shorter than your hand.'],
            [['Tavi', 'Same feet. No shoes. And they reset it after. Look, that\'s my own knot, done properly.'], ['Eldrin', 'What\'s that thread?'], ['Tavi', 'Red wool. From something that used to be a blanket.']],
            [['Tavi', 'They sat here. They ate here. ...They didn\'t cook it.'], ...(F().ys_both ? [[sis, 'Raw?']] : []), 'He stands up. He has stopped smiling.', ['Tavi', 'There\'s other tracks on top. Four feet. Those are from today.']],
        ][i];
        say(L, () => soon(() => { tell('ys_look'); show(); if (i === 2) call('tavi', 'Come on. Quick, now.'); }));
    }
    function thief(m, up) {   // up on the rock, or down again
        const y = ground(m, ...ROCK); return up ? put('thief', m, ROCK[0], ROCK[1], Math.PI * 1.2, null, { look: kid(), name: 'The thief', y: y + 1.78 }) : put('thief', m, ROCK[0] - 2.4, ROCK[1] - 1.2, -2, speak, { look: kid(), name: 'The thief' });
    }
    const kid = () => own(thiefCast);
    function speak() {
        const s = step('side_y_snares'); if (s !== 'ys_thief') return say([['The thief', 'He showed me the other knot. The one that doesn\'t hurt them.']]);
        say([['The thief', 'I put them back! I always put them back!'], ['Tavi', 'I saw. Better than I do.'], ['The thief', '...What happened to your face?'], 'You wait for the joke. It does not come at once.', ['Tavi', 'Wolves. But I wasn\'t as quick as you. I didn\'t find a rock.'], 'He sits down in the grass, takes out his bread, breaks it in three, and looks at the pieces. Then he gives away all of them.', ['Tavi', 'Take the snares. All three. There\'s a baker on the square who can\'t keep hold of his loaves, he needs somebody small and quick. Say Tavi sent you.'], ['Eldrin', '(later, on the slope) You never told *us* it was wolves.'], ['Tavi', 'Didn\'t I? It was a goose. A *big* goose.']],
            () => soon(() => { tell('ys_thief'); stats.addItem?.('roasted_rabbit', 2); hud.message('Two rabbits, left on a flat stone where you would find them'); F().ys_child = true; hooks.friends(); show(); const c = cast.thief; if (c?.map) { c.path = [[1540, -1640], [1500, -1652]]; c.pace = 3.4; c.onEnd = () => away('thief'); } }));
    }
    function stepSnares(m) {
        const s = step('side_y_snares'); if (!s) return; if (!cast.thief?.map && near(...ROCK, 90) && s !== 'ys_thief') thief(m, true);
        if (s === 'ys_trail' && near(...ROCK, 17)) { tell('ys_trail'); call('The thief', 'Go away! Go AWAY! They climb!'); }
        if (s === 'ys_wolves') {
            if ((!pack || pack.m !== m) && near(...ROCK, 60)) { let r = 7; const rng = () => (r = (r * 16807) % 2147483647) / 2147483647, made = createWolves({ scene: m.scene, map: m, rng, den: { x: ROCK[0] - 5, z: ROCK[1] - 4 }, count: F().ys_both ? 4 : 3 }); m.addFoes(made); pack = { m, list: made }; }
            if (pack?.m === m && pack.list.every(h => !h.alive)) { tell('ys_wolves'); thief(m, false); call('tavi', 'It\'s all right. You can come down. They\'ve gone to be a coat.'); }
        }
        if (s === 'ys_thief' && !cast.thief?.map && near(...ROCK, 90)) thief(m, false);
    }

    // ---------- the chapter's hooks ----------
    function place(m) {
        if (!m?.stamps || !free()) return; build(m); show();
        put('seller', m, ...STALL, 0, seller, { look: lookFor({ role: 'merchant' }, 3), name: SELL });
        const out = on('side_y_snares') && step('side_y_snares') !== null;
        if (out && F().ys_both) away('sis'); else put('sis', m, ...ELI, Math.PI * 0.85, elira);
        if (out) away('tavi'); else put('tavi', m, ...QUAY, 0.2, tavi);
        if (!cast.boy?.map && !on('side_y_book')) put('boy', m, STALL[0] - 1.9, STALL[1] + 0.8, 0.4, nod(0, ['Boy', 'I only carry things.']), { look: boyLook(), name: 'Bookseller\'s boy' });
    }
    const hooks = {
        place, step, friends: () => {}, active: () => ['side_y_book', 'side_y_snares'].find(step) ?? null,
        /** Who walks with him now, for the companions. */
        ids: () => { const s = step('side_y_snares'); return s ? (F().ys_both ? ['tavi', 'elira'] : ['tavi']) : null; },
        update(dt) { const m = world.current; if (!m?.stamps || !free() || dialogue.open || world.busy) return; build(m); stepTail(m, dt); stepSnares(m); },
        mark(s, name) {
            const at = ([x, z]) => ({ x, z, name });
            if (s === 'yb_follow') return null;   /* (keeping him in sight is the game; no star over him) */
            if (s === 'yb_shed') return at(SHED); if (s === 'yb_back') return at(STALL);
            if (s === 'ys_look') return at(SNARES[Math.min(2, log('side_y_snares').progress.ys_look ?? 0)]);
            if (s === 'ys_wolves' || s === 'ys_thief') return at(ROCK); return null;   /* (ys_trail: follow the prints) */
        },
    };
    return hooks;
}
