// A second player for testing online play (0.67 M0, 2026-12-17): joins the game server as a bot, finds the first other
// player (/status), joins their map, keeps ~3 m in front of them facing them, swings now and then, says hello, and at the
// end prints what it received (players seen, moves, creature snapshots, chat…) as JSON.
//   node tools/netbot.mjs [--server http://localhost:3003] [--name Bot] [--secs 60] [--cast anya] [--weapon sword] [--hit] [--bait] [--invite] [--die S] [--share QUEST] [--trade] [--quiet]
//   --hit: every 2 s the bot strikes the nearest live shared creature hard (checks hits reach the zone's host and the kill credit)
//   --invite: invites the player it follows to a party every 10 s until in one, then says hello to the party; invitations to it are always accepted
//   --die S: falls at S seconds (beside the player it follows) and waits to be raised
//   --share QUEST: offers that quest to the party once in one
//   --trade: asks the player it follows to trade at 4 s (and every 10 s until one opens), offers a Forest Herb and 5 gold,
//     accepts once they have; trade requests to it are always accepted
//   loot rolls are always answered Need
//   --ride cart|boat: the bot rides (0.68 H7): a horse and cart (or a rowboat), set down 6 m in front of the player, then
//     driving slowly ahead; it reports the passengers' poses it received (got.riders)
//   --bait: the bot walks up to the nearest live shared creature instead (checks a creature hosted elsewhere can hurt it)
import { io } from 'socket.io-client';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const SERVER = arg('server', 'http://localhost:3003'), NAME = arg('name', 'Bot'), SECS = +arg('secs', 60), WEAPON = arg('weapon', 'sword');
const castFile = fileURLToPath(new URL(`../src/content/cast/${arg('cast', 'anya')}.json`, import.meta.url));
const look = existsSync(castFile) ? JSON.parse(readFileSync(castFile, 'utf8')).look ?? null : null;
const quiet = process.argv.includes('--quiet');
const log = (...a) => { if (!quiet) console.log(...a); };

const got = { players: {}, moved: 0, joined: 0, left: 0, updated: 0, act: 0, snaps: 0, snapZones: {}, hosts: null, chat: [], hurt: 0, clock: null, lookBytes: 0, hitsSent: 0, credits: 0, killed: [], hands: null, poses: {}, arrows: 0, party: null, notes: [], creditK: [], lootGiven: [], rolls: 0, results: [], raisedBy: null, trade: [] };
const DIE = +arg('die', 0); let dead = false;
const HIT = process.argv.includes('--hit'), BAIT = process.argv.includes('--bait'), live = new Map();   /* zone → its latest snapshot list */
let target = null, map = arg('map', null), me = { x: 0, y: 0, z: 0, facing: 0 };
const RIDE = arg('ride', null); let placed = false; got.riders = [];

async function findPlayer() {
    try { const s = await (await fetch(`${SERVER}/status`)).json(); return s.list?.find(p => p.name !== NAME) ?? null; } catch { return null; }
}
const first = await findPlayer();
if (!map) map = first?.map ?? 'eldoria';
log(`bot → ${SERVER}, map ${map}${first ? `, following ${first.name}` : ''}`);

const socket = io(SERVER, { transports: ['websocket'], timeout: 6000 });
const state = (extra = {}) => ({ map, x: me.x, y: me.y, z: me.z, facing: me.facing, speed: 0, sprint: false, hop: null, cast: null, strike: null, ...extra, dead });
const seen = p => { got.players[p.id] = { name: p.name, map: p.map, level: p.level, weapon: p.weapon, look: !!p.look }; if (p.hands) got.hands = p.hands; if (p.look) got.lookBytes = Math.max(got.lookBytes, JSON.stringify(p.look).length); if (!target && p.name !== NAME) target = { id: p.id, ...p }; };
socket.on('connect', () => { log('connected'); socket.emit('player:join', { name: NAME, level: 12, look, weapon: WEAPON, hands: [{ type: WEAPON }, { type: 'shield' }], map, move: state() }); });
socket.on('connect_error', e => log('cannot connect:', e.message));
socket.on('players:init', list => { for (const p of list) seen(p); log(`players here: ${list.map(p => p.name).join(', ') || 'none'}`); });
socket.on('player:joined', p => { got.joined++; seen(p); log(`joined: ${p.name}`); });
socket.on('player:left', p => { got.left++; if (target?.id === p.id) target = null; });
socket.on('player:moved', m => { if (m.pose?.mt?.[0] === 'p') got.riders.push(m.pose.mt); got.moved++; for (const k of Object.keys(m.pose ?? {})) got.poses[k] = (got.poses[k] ?? 0) + 1; if (target && m.id === target.id) Object.assign(target, m); else if (!target) target = { ...m }; });
socket.on('player:updated', () => { got.updated++; });
socket.on('player:act', a => { got.act++; if (a.kind === 'arrow') got.arrows++; });
let myZones = '', wantZones = [], zonesAt = 0;
socket.on('zones:hosts', h => {   // the zones the others have: the bot takes them too, so their hosts stream it their creatures
    if (Object.keys(h).length) { got.hosts = h; wantZones = [...new Set([...wantZones, ...Object.keys(h)])]; }
});
setInterval(() => {   /* sent at most every 0.6 s (the server drops faster ones) */
    const zs = [...wantZones].sort().join(',');
    if (zs && zs !== myZones && socket.connected && Date.now() - zonesAt > 600) { myZones = zs; zonesAt = Date.now(); socket.emit('player:zones', { zones: wantZones }); }
}, 200);
socket.on('enemy:snap', s => {
    got.snaps++; got.snapZones[s.zone] = s.list?.length ?? 0;
    const was = live.get(s.zone);
    if (was) for (const e of s.list) if (e[7] && !was.find(w => w[0] === e[0])?.[7]) got.killed.push(`${s.zone}#${e[0]}`);
    live.set(s.zone, s.list);
});
socket.on('enemy:credit', c => { got.credits++; got.creditK.push(c.k); });
socket.on('loot:give', g => { got.lootGiven.push(...g.items); });
socket.on('loot:roll', r => { got.rolls++; r.items.forEach((_, idx) => socket.emit('loot:choice', { roll: r.roll, idx, c: 'need' })); });
socket.on('loot:result', r => { got.results.push(`${r.item}→${r.winner}(${r.how} ${r.n})`); });
socket.on('player:revived', r => { got.raisedBy = r.by; dead = false; });
if (DIE) setTimeout(() => { dead = true; }, DIE * 1000);
let tradeId = null;
socket.on('trade:asked', d => { got.trade.push(`asked by ${d.name}`); socket.emit('trade:answer', { from: d.from, yes: true }); });
socket.on('trade:open', t => { tradeId = t.trade; got.trade.push(`open with ${t.with}`); socket.emit('trade:offer', { trade: t.trade, items: [['forest_herb', 1]], gold: 5 }); });
socket.on('trade:state', st => { if (st.lockTheirs && !st.lockMine) { got.trade.push(`they offer ${JSON.stringify(st.theirs)}`); socket.emit('trade:lock', { trade: st.trade }); } });
socket.on('trade:prepare', t => { got.trade.push('prepare'); socket.emit('trade:ready', { trade: t.trade }); });
socket.on('trade:complete', g => { got.trade.push(`complete: got ${JSON.stringify(g.items)} + ${g.gold} gold`); socket.emit('trade:received', { trade: g.trade }); tradeId = null; });
socket.on('trade:abort', t => { got.trade.push(`abort: ${t.why}`); tradeId = null; });
if (process.argv.includes('--trade')) { let n = 0; const ask = setInterval(() => { if (got.trade.some(x => x.startsWith('complete'))) clearInterval(ask); else if (!tradeId && target && (++n === 1 || n % 3 === 0)) socket.emit('trade:ask', { to: target.id }); }, 4000); }
if (HIT) setInterval(() => {   /* entries: [i, x, y, z, …, dead] */
    let best = null;
    if (process.argv.includes('--invite') && !got.party) return;   /* with --invite: only once in a party */
    for (const [zone, list] of live) for (const e of list) {
        if (e[7] || Math.hypot(e[1] - me.x, e[3] - me.z) > 30) continue;   /* within reach of a bow */
        const d = Math.hypot(e[1] - me.x, e[3] - me.z);
        if (!best || d < best.d) best = { zone, i: e[0], d, from: { x: me.x, y: me.y, z: me.z } };
    }
    if (best && socket.connected) { got.hitsSent++; socket.emit('enemy:hit', { zone: best.zone, i: best.i, h: { dmg: 400, from: best.from } }); }
}, 2000);
socket.on('chat:message', c => { got.chat.push(`${c.party ? '[party] ' : c.whisper ? '[whisper] ' : ''}${c.name}: ${c.text}`); });
socket.on('party:invited', d => { got.notes.push(`invited by ${d.name}`); socket.emit('party:answer', { from: d.from, yes: true }); });
socket.on('party:state', st => { got.party = st && { leader: st.leader === socket.id ? 'me' : st.leader, members: st.members.map(m => `${m.name}@${m.map} hp${m.hp}`) }; });
socket.on('party:note', n => { got.notes.push(n.text); });
if (process.argv.includes('--invite')) {
    const ask = setInterval(() => { if (got.party) clearInterval(ask); else if (target) socket.emit('party:invite', { to: target.id }); }, 10000);   /* again every 10 s until in a party */
    const hello = setInterval(() => { if (got.party) { clearInterval(hello); socket.emit('chat:send', { to: 'party', text: 'Hello, party' }); if (arg('share')) setTimeout(() => socket.emit('party:quest', { id: arg('share') }), 2500); } }, 500);
}
socket.on('player:hurt', () => { got.hurt++; });
socket.on('world:clock', c => { got.clock = c; });

let t = 0;
const tick = setInterval(() => {
    t += 0.1;
    let prey = null;
    if (BAIT && !got.prey?.reached) for (const list of live.values()) for (const e of list) if (!e[7] && (!prey || Math.hypot(e[1] - me.x, e[3] - me.z) < Math.hypot(prey[1] - me.x, prey[3] - me.z))) prey = e;
    if (RIDE && target && Number.isFinite(target.x)) {   /* riding: set down once in front of the player, then on at 1.5 m/s */
        if (!placed) { placed = true; const f = target.facing ?? 0; me.x = target.x + Math.sin(f) * 6; me.z = target.z + Math.cos(f) * 6; me.y = target.y ?? 0; me.facing = f; }
        else if (t > 8) { me.x += Math.sin(me.facing) * 0.15; me.z += Math.cos(me.facing) * 0.15; }
    } else if (dead) { /* lying where it fell */ } else if (prey) {   /* walk at 5 m/s to the creature, stop at 1.5 m */
        const dx = prey[1] - me.x, dz = prey[3] - me.z, d = Math.hypot(dx, dz);
        if (d > 1.5) { const k = Math.min(0.5, d - 1.5) / d; me.x += dx * k; me.z += dz * k; }
        me.y = prey[2]; me.facing = Math.atan2(dx, dz);
        got.prey = { i: prey[0], d: +d.toFixed(1), at: [me.x, me.z].map(v => +v.toFixed(1)), reached: d <= 1.6 };   /* there: the bot stays put */
    } else if (!got.prey?.reached && target && Number.isFinite(target.x)) {   // stand ~3 m in front of the player, facing them
        const f = target.facing ?? 0, R = DIE ? 1.4 : 3, want = { x: target.x + Math.sin(f) * R, z: target.z + Math.cos(f) * R };
        me.x += (want.x - me.x) * 0.2; me.z += (want.z - me.z) * 0.2; me.y = target.y ?? me.y;
        me.facing = Math.atan2(target.x - me.x, target.z - me.z);
    }
    const strike = (t % 3) < 0.6 ? (t % 3) / 0.6 : null;   // a swing every 3 s (the second of a combo), half its HP
    const pose = RIDE ? { hp: 1, st: 1, sd: RIDE === 'boat' ? 1.35 : 1.15, mt: RIDE === 'boat' ? ['b', 'boat'] : ['h', '#7a4a2a', '#3a2418', 1] } : { hp: 0.5, ...(strike != null ? { sk: strike, sh: 'R', sc: 2 } : {}) };
    if (socket.connected) socket.emit('player:move', state({ speed: RIDE ? (t > 8 ? 1.5 : 0) : 1, strike: RIDE ? null : strike, pose }));
    if (socket.connected && Math.abs(t % 5 - 4) < 0.05) socket.emit('player:act', { kind: 'arrow', type: 'bow', v: 40, origin: { x: me.x, y: me.y + 1.5, z: me.z }, dir: { x: Math.sin(me.facing), y: 0.1, z: Math.cos(me.facing) } });   /* an arrow every 5 s */
}, 100);
setTimeout(() => { if (socket.connected) socket.emit('chat:send', { text: `Hello from ${NAME}` }); }, 2500);
setTimeout(() => {
    clearInterval(tick);
    console.log(JSON.stringify({ ...got, chat: got.chat.slice(-10), players: Object.values(got.players) }, null, 1));
    socket.close(); process.exit(0);
}, SECS * 1000);
