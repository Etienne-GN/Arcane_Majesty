// The 3D game server (Phase 6.1): who is online and where, on amo's model (server/index.js in apps/amo):
// players join a room per map, their moves are relayed to that room, chat goes to the room, and a /status
// page lists who is on. 3D state: position (x, y, z), facing, how they move (speed, sprint, hop, cast,
// strike) and their look (the hero's Forge look), so each client can draw everyone else as a 3D character.
// Shared enemies and fights come in the next slices. Every message is checked and rate-limited.
//   node server/index.js        (port 3003; AMO3D_PORT to change)
import { createServer } from 'node:http';
import { createServer as createSecureServer } from 'node:https';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { Server } from 'socket.io';

const PORT = +(process.env.AMO3D_PORT ?? 3003);
const MAX_PLAYERS = 32;
const DEBUG = !!process.env.AMO3D_DEBUG;   /* AMO3D_DEBUG=1: log kills and their takers */
const WORLD_R = 6000;   /* positions are kept within ±6 km: the open world is ~8.4 km across (it was ±2 km, which pinned anyone far from the middle) */
const players = new Map();   // socket.id → state
const snaps = new Map();     // `${map}|${zone}` → the zone host's latest creature snapshot (index → { v: [x, y, z, heading, state, hp, dead], t, untrustedUntil })
// The online sky (2026-11-26, §3): one world clock and one weather seed for everyone on this server — the time of day and
// the weather each client shows while online (their save keeps its own clock for everything else). 1 game minute a second.
const WORLD = { seed: Math.floor(Math.random() * 1e6), t0: Date.now(), startMin: 8 * 60 };
const worldClock = () => ({ min: WORLD.startMin + (Date.now() - WORLD.t0) / 1000, seed: WORLD.seed });
const MAX_STRIKE = 60;       // amo's hardest-hitting creature, elite (×1.4) and with room to spare

// A secure server (2026-11-26, §3: release builds can only reach wss): AMO3D_TLS_KEY and AMO3D_TLS_CERT (PEM files) serve
// https/wss on the same port; without them, plain http/ws as before (the LAN, the dev server).
const TLS = process.env.AMO3D_TLS_KEY && process.env.AMO3D_TLS_CERT ? { key: readFileSync(process.env.AMO3D_TLS_KEY), cert: readFileSync(process.env.AMO3D_TLS_CERT) } : null;
const httpServer = (TLS ? (fn => createSecureServer(TLS, fn)) : createServer)((req, res) => {
    if (req.url === '/status') {
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({ players: players.size, list: [...players.values()].map(p => ({ name: p.name, map: p.map, level: p.level })) }));
        return;
    }
    // The newest build for the phones set to update from this server (tools/publish_app.mjs puts it there). These two files only.
    const file = { '/app/latest.json': 'application/json', '/app/latest.apk': 'application/vnd.android.package-archive' }[req.url];
    if (file && req.method === 'GET') {
        const path = new URL(`.${req.url}`, import.meta.url);
        let size; try { size = statSync(path).size; } catch { size = null; }
        if (size != null) {
            res.writeHead(200, { 'Content-Type': file, 'Content-Length': size, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
            createReadStream(path).on('error', () => res.destroy()).pipe(res);
            return;
        }
    }
    res.writeHead(404, { 'Access-Control-Allow-Origin': '*' }); res.end();
});
// Any origin: the game is served by Vite in development, from the phone app (capacitor://, https://localhost)
// and from a PC build. Nothing here is privileged — it is a relay of positions and chat.
const io = new Server(httpServer, { cors: { origin: '*', methods: ['GET', 'POST'] }, maxHttpBufferSize: 64 * 1024 });

// ---- checking what clients send ----
function obj(o) { return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
const num = (v, lo, hi, d = 0) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const str = (v, max, d = '') => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) : d);
const mapId = v => (typeof v === 'string' && /^[a-z0-9_]{1,40}$/.test(v) ? v : 'outdoor');
function cleanLook(look) {
    try { const s = JSON.stringify(look ?? null); return s && s.length <= 16000 ? JSON.parse(s) : null;   /* (0.67: a fully dressed hero's look — 4 kB was too little) */ } catch { return null; }
}
function cleanMove(m) {
    m = obj(m);
    return {
        x: num(m.x, -WORLD_R, WORLD_R), y: num(m.y, -500, 2000), z: num(m.z, -WORLD_R, WORLD_R), facing: num(m.facing, -100, 100),
        speed: num(m.speed, 0, 30), sprint: !!m.sprint, hop: m.hop == null ? null : num(m.hop, 0, 1), cast: m.cast == null ? null : num(m.cast, 0, 1),
        strike: m.strike == null ? null : num(m.strike, 0, 1), dead: !!m.dead, pose: cleanPose(m.pose),
    };
}
// How a player moves right now (net.js pose()): short keys, only what is on; anything else is dropped.
const HAND = v => (v === 'L' ? 'L' : 'R');
function cleanPose(o) {
    o = obj(o);
    const q = { hp: num(o.hp, 0, 1, 1) }, k = v => num(v, 0, 2);
    if (o.hk != null) { q.hk = k(o.hk); q.hs = num(o.hs, -1, 1); }
    if (o.lm) q.lm = 1;
    if (Array.isArray(o.sw)) q.sw = [o.sw[0] ? 1 : 0, o.sw[1] ? 1 : 0];
    if (Array.isArray(o.ld)) q.ld = [k(o.ld[0]), o.ld[1] ? 1 : 0];
    if (o.st) q.st = 1;
    if (o.rk != null) q.rk = k(o.rk);
    if (o.pl) q.pl = 1;
    if (o.ch != null) { q.ch = HAND(o.ch); if (o.in) q.in = 1; }
    if (o.sk != null) { q.sk = k(o.sk); q.sh = HAND(o.sh); q.sc = num(o.sc, 1, 9, 1) | 0; if (o.th) q.th = 1; }
    if (o.bk != null) q.bk = k(o.bk);
    if (Array.isArray(o.mv) && /^[a-z0-9_]{1,32}$/.test(o.mv[0])) q.mv = [o.mv[0], k(o.mv[1]), HAND(o.mv[2]), num(o.mv[3], 0, 20)];
    if (o.st && o.sd != null) q.sd = num(o.sd, 0, 3, 1.15);
    /* (0.68 H7) what they ride: a horse (coat, mane, a cart), a boat, the sailing boat, a carter's bench, a seat in another's */
    const mt = Array.isArray(o.mt) ? o.mt : null, hex = v => (/^#[0-9a-f]{6}$/i.test(v) ? v : '#4a3328');
    if (o.st && mt) {
        if (mt[0] === 'h') q.mt = ['h', hex(mt[1]), hex(mt[2]), mt[3] ? 1 : 0];
        else if (mt[0] === 'b' && /^[a-z_]{1,20}$/.test(mt[1] ?? '')) q.mt = ['b', mt[1]];
        else if (mt[0] === 's' || mt[0] === 'w') q.mt = [mt[0]];
        else if (mt[0] === 'p' && /^[\w-]{1,40}$/.test(mt[1] ?? '')) q.mt = ['p', mt[1], num(mt[2], 0, 2, 0) | 0];
    }
    return q;
}
// Both hands ([main, off]): false = bare hands, null = nothing, else what the model needs to draw the weapon.
const hand = h => (h === false ? false : h && typeof h === 'object' ? { type: str(h.type, 20, 'fists'), ...(h.accent != null ? { accent: typeof h.accent === 'number' ? num(h.accent, 0, 0xffffff) : str(h.accent, 12) } : {}),
    ...(h.model ? { model: str(h.model, 40) } : {}), ...(h.glow ? { glow: str(h.glow, 12) } : {}) } : null);
const cleanHands = h => (Array.isArray(h) ? [hand(h[0]), hand(h[1])] : null);
const pub = p => ({ id: p.id, name: p.name, level: p.level, look: p.look, weapon: p.weapon, hands: p.hands, map: p.map, ...p.move });

const vec = o => { o = obj(o); return { x: num(o.x, -WORLD_R, WORLD_R), y: num(o.y, -500, 2000), z: num(o.z, -WORLD_R, WORLD_R) }; };
const inMap = map => [...players.values()].filter(o => o.map === map);
// Shared creatures are shared by zone (2026-11-26): a map that is one place has one zone (its id); the open world has one per
// built place (each client reports the places it has built, with the same creatures in each). A zone's host — whoever has
// had it longest — runs its creatures and streams them to the others who have it.
const ZONE_RE = /^[a-z0-9_:.-]{1,60}$/;
const withZone = (map, zone) => inMap(map).filter(o => o.zones?.has(zone));
const hostOf = (map, zone) => withZone(map, zone).sort((x, y) => x.zones.get(zone) - y.zones.get(zone))[0] ?? null;
const zoneHosts = new Map();   // `${map}|${zone}` → host id
function announceZones(map) {   // to everyone on the map: each zone's host and how many have it ({ zone: [host, n] })
    const all = new Set(); for (const o of inMap(map)) for (const z of o.zones?.keys() ?? []) all.add(z);
    const out = {};
    for (const z of all) {
        const h = hostOf(map, z), key = `${map}|${z}`;
        if ((h?.id ?? null) !== (zoneHosts.get(key) ?? null)) snaps.delete(key);   // a new host: nothing the old one said counts
        if (h) { zoneHosts.set(key, h.id); out[z] = [h.id, withZone(map, z).length]; } else zoneHosts.delete(key);
    }
    for (const key of [...zoneHosts.keys()]) if (key.startsWith(`${map}|`) && !all.has(key.slice(map.length + 1))) { zoneHosts.delete(key); snaps.delete(key); }
    io.to(map).emit('zones:hosts', out);
}
const MAX_CREATURE_SPEED = 15;   // m/s — no creature in amo moves faster; anything quicker is not to be believed

// ---- parties (0.67 M2): up to four; the server keeps them, every member gets the party's state ----
const PARTY_MAX = 4;
const parties = new Map();   // id → { id, leader, members: [socket ids] }
let partySeq = 0;
const partyOf = p => (p?.party ? parties.get(p.party) : null);
function partyState(pt) {   // each member: name, level, HP, where (the map and the world position); a dropped one shown away
    return { id: pt.id, leader: pt.leader, members: pt.members.map(id => players.get(id) ?? (pt.away?.has(id) ? { id, name: pt.away.get(id).name, level: pt.away.get(id).level, away: true, move: { dead: false } } : null)).filter(Boolean).map(q => ({ ...(q.away ? { away: true } : {}),
        id: q.id, name: q.name, level: q.level, hp: q.move?.pose?.hp ?? 1, dead: !!q.move?.dead, map: q.map, x: Math.round(q.move?.x ?? 0), z: Math.round(q.move?.z ?? 0) })) };
}
function sendParty(pt) { const st = partyState(pt); for (const id of pt.members) io.to(id).emit('party:state', st); }
function leaveParty(p, why = 'left') {
    const pt = partyOf(p);
    if (!pt) return;
    pt.members = pt.members.filter(id => id !== p.id);
    p.party = null;
    io.to(p.id).emit('party:state', null);
    for (const id of pt.members) io.to(id).emit('party:note', { text: `${p.name} ${why === 'kicked' ? 'was removed from' : 'has left'} the party.` });
    pt.away?.delete(p.id);
    if (pt.members.length < 2) {   // one left: no party
        for (const id of pt.members) { const q = players.get(id); if (q) q.party = null; io.to(id).emit('party:state', null); }
        parties.delete(pt.id);
        return;
    }
    if (pt.leader === p.id) pt.leader = pt.members.find(id => players.has(id)) ?? pt.members[0];   // the leader passes on
    sendParty(pt);
}
setInterval(() => { for (const pt of parties.values()) sendParty(pt); }, 1000);   // HP and places, once a second
// (M6) A member whose connection drops keeps their place for a minute: joining again under the same name puts them back.
const AWAY_MS = 60000;
function partyDropped(p) {
    const pt = partyOf(p);
    if (!pt) return;
    (pt.away ??= new Map()).set(p.id, { name: p.name, level: p.level, t: Date.now() });
    if (pt.leader === p.id) pt.leader = pt.members.find(id => id !== p.id && players.has(id) && !pt.away.has(id)) ?? pt.leader;   /* the lead to one still here */
    for (const id of pt.members) if (id !== p.id) io.to(id).emit('party:note', { text: `${p.name} lost the connection — their place is kept a minute.` });
    setTimeout(() => {
        if (!pt.away?.has(p.id) || !parties.has(pt.id)) return;
        pt.away.delete(p.id);
        leaveParty({ id: p.id, name: p.name, party: pt.id });
    }, AWAY_MS);
}
function partyRejoin(p) {
    for (const pt of parties.values()) for (const [old, a] of pt.away ?? []) {
        if (a.name !== p.name) continue;
        pt.away.delete(old);
        pt.members = pt.members.map(id => (id === old ? p.id : id));
        if (pt.leader === old) pt.leader = p.id;
        p.party = pt.id;
        for (const id of pt.members) io.to(id).emit('party:note', { text: id === p.id ? 'Back with your party.' : `${p.name} is back.` });
        sendParty(pt);
        return;
    }
}

// ---- the loot roll (0.67 M3): every item shown to every taker; Need beats Greed, the higher d100 wins ----
const ROLL_SECS = 20;
const rolls = new Map();
let rollSeq = 0;
function startRoll(takers, zone, i, items) {
    const r = { id: `roll${++rollSeq}`, takers, zone, i, items: items.map(id => ({ id, choices: new Map() })) };
    rolls.set(r.id, r);
    for (const id of takers) io.to(id).emit('loot:roll', { roll: r.id, items, secs: ROLL_SECS, with: takers.map(t => players.get(t)?.name).filter(Boolean) });
    r.timer = setTimeout(() => endRoll(r), ROLL_SECS * 1000 + 1500);
}
function endRoll(r) {
    if (!rolls.has(r.id)) return;
    rolls.delete(r.id); clearTimeout(r.timer);
    const live = r.takers.filter(id => players.has(id));
    for (const it of r.items) {
        let best = null;
        for (const want of ['need', 'greed']) {
            for (const id of live) if (it.choices.get(id) === want) { const n = 1 + Math.floor(Math.random() * 100); if (!best || n > best.n) best = { id, n, want }; }
            if (best) break;
        }
        const name = best ? players.get(best.id)?.name : null;
        for (const id of live) io.to(id).emit('loot:result', { roll: r.id, item: it.id, winner: name, how: best?.want ?? null, n: best?.n ?? null, mine: best?.id === id });
        if (best) io.to(best.id).emit('loot:give', { zone: r.zone, i: r.i, items: [it.id] });
    }
}

// ---- trading (0.67 M5): two players, both offer, both accept; then each game sets its side aside (trade:prepare →
// trade:ready) and only when both have, the server hands each the other's side (trade:complete). A failure or a drop
// before that undoes it (trade:abort: each game gives itself back what it set aside). Goods sent to someone who drops
// before saying they got them wait for them under their name until they join again. ----
const trades = new Map();   // id → { id, a, b, offer: { [sid]: { items: [[id, n]], gold } }, locked: Set, ready: Set, phase }
const owed = new Map();     // player name → [{ items, gold, from }]
let tradeSeq = 0;
const tradeOf = p => (p?.trade ? trades.get(p.trade) : null);
function cleanOffer(o) {
    o = obj(o);
    const items = (Array.isArray(o.items) ? o.items : []).slice(0, 12).filter(e => Array.isArray(e) && typeof e[0] === 'string' && /^[a-z0-9_]{1,48}$/.test(e[0])).map(e => [e[0], num(e[1], 1, 999, 1) | 0]);
    return { items, gold: num(o.gold, 0, 1e7, 0) | 0 };
}
function tradeState(t) {
    for (const [me, them] of [[t.a, t.b], [t.b, t.a]]) io.to(me).emit('trade:state', { trade: t.id, mine: t.offer[me], theirs: t.offer[them], lockMine: t.locked.has(me), lockTheirs: t.locked.has(them), phase: t.phase });
}
function endTrade(t, why = null) {
    trades.delete(t.id);
    for (const id of [t.a, t.b]) { const q = players.get(id); if (q?.trade === t.id) q.trade = null; }
    if (why) for (const id of [t.a, t.b]) io.to(id).emit('trade:abort', { trade: t.id, why });
}
function deliver(id, goods) {   // to a player online; kept by name if they drop before saying they have it
    const q = players.get(id);
    if (!q) return;
    const key = `${goods.trade}|${id}`;
    (q.pendingGoods ??= new Map()).set(key, goods);
    io.to(id).emit('trade:complete', goods);
}

io.on('connection', socket => {
    let lastMove = 0, lastChat = 0, lastJoin = 0, lastUpdate = 0, lastAct = 0, lastZones = 0, snapT = new Map(), hitsWindow = 0, hitsT = 0, strikeT = 0;
    // Every handler gets an object (never null, never an array) and cannot bring the server down.
    const on = (ev, fn) => socket.on(ev, raw => { try { fn(obj(raw)); } catch (e) { console.error(`bad ${ev} from ${socket.id}: ${e.message}`); } });
    const enterMap = (p, map) => { p.map = map; p.since = Date.now(); p.zones = new Map(); socket.join(map); };

    on('player:join', j => {
        const now = Date.now();
        if (now - lastJoin < 1000) return;   // one join a second at most
        lastJoin = now;
        if (players.size >= MAX_PLAYERS && !players.has(socket.id)) { socket.emit('server:full'); socket.disconnect(true); return; }
        const old = players.get(socket.id);
        if (old) { socket.to(old.map).emit('player:left', { id: old.id }); socket.leave(old.map); players.delete(socket.id); announceZones(old.map); }   // a repeated join leaves the old room cleanly
        const p = { id: socket.id, name: str(j.name, 24, '') || `Wanderer ${socket.id.slice(0, 4)}`, level: num(j.level, 1, 99, 1),
            look: cleanLook(j.look), weapon: str(j.weapon, 20, 'staff'), hands: cleanHands(j.hands), move: cleanMove(obj(j.move)) };
        players.set(socket.id, p);
        enterMap(p, mapId(j.map));
        socket.emit('players:init', inMap(p.map).filter(o => o.id !== p.id).map(pub));
        socket.emit('world:clock', worldClock());
        socket.to(p.map).emit('player:joined', pub(p));
        announceZones(p.map);
        partyRejoin(p);
        const due = owed.get(p.name);   /* a trade's goods that never reached them */
        if (due?.length) { owed.delete(p.name); for (const g of due) deliver(p.id, g); }
        console.log(`[+] ${p.name} → ${p.map} (${players.size} online)`);
    });

    on('player:move', m => {
        const p = players.get(socket.id);
        const now = Date.now();
        if (!p || now - lastMove < 40) return;   // at most 25 a second
        lastMove = now;
        const map = mapId(m.map);
        if (map !== p.map) {   // changed map: leave one room, join the other
            const from = p.map;
            socket.to(from).emit('player:left', { id: p.id });
            socket.leave(from);
            enterMap(p, map);
            p.move = cleanMove(m);
            socket.emit('players:init', inMap(map).filter(o => o.id !== p.id).map(pub));
            socket.to(map).emit('player:joined', pub(p));
            announceZones(from); announceZones(map);
            return;
        }
        p.move = cleanMove(m);
        socket.to(p.map).emit('player:moved', { id: p.id, ...p.move });
    });

    on('player:update', u => {   // a new look, weapon or level
        const p = players.get(socket.id);
        const now = Date.now();
        if (!p || now - lastUpdate < 500) return;   // at most two a second (each one rebuilds a model on every client)
        lastUpdate = now;
        const before = JSON.stringify([p.look, p.weapon, p.hands, p.level]);
        if (u.look !== undefined) p.look = cleanLook(u.look);
        if (u.weapon !== undefined) p.weapon = str(u.weapon, 20, 'staff');
        if (u.hands !== undefined) p.hands = cleanHands(u.hands);
        if (u.level !== undefined) p.level = num(u.level, 1, 99, p.level);
        if (JSON.stringify([p.look, p.weapon, p.hands, p.level]) === before) return;   // nothing changed: nothing to send
        socket.to(p.map).emit('player:updated', { id: p.id, look: p.look, weapon: p.weapon, hands: p.hands, level: p.level });
    });

    // Something seen by the room (6.2): a spell cast — origin and direction — replayed as a harmless copy by
    // the others. Players never damage each other.
    on('player:act', a => {
        const p = players.get(socket.id);
        const now = Date.now();
        if (!p || now - lastAct < 150 || (a.kind !== 'fireball' && a.kind !== 'arrow')) return;
        lastAct = now;
        const d = vec(a.dir), len = Math.hypot(d.x, d.y, d.z) || 1;
        if (a.kind === 'arrow') {   /* (0.67) an arrow or bolt loosed: seen flying by the others, harmless */
            socket.to(p.map).emit('player:act', { id: p.id, kind: 'arrow', type: a.type === 'crossbow' ? 'crossbow' : 'bow', v: num(a.v, 5, 120, 40), origin: vec(a.origin), dir: { x: d.x / len, y: d.y / len, z: d.z / len } });
            return;
        }
        socket.to(p.map).emit('player:act', { id: p.id, kind: 'fireball', spell: typeof a.spell === 'string' && /^[a-z_]{1,32}$/.test(a.spell) ? a.spell : 'fireball', origin: vec(a.origin), dir: { x: d.x / len, y: d.y / len, z: d.z / len } });
    });

    // ---- shared creatures (6.3; by zone since 2026-11-26) ----
    on('player:zones', a => {   // the zones this player has (a place-map: its id; the open world: its built places)
        const p = players.get(socket.id);
        const now = Date.now();
        if (!p || now - lastZones < 400 || !Array.isArray(a.zones)) return;
        lastZones = now;
        const want = new Set(a.zones.slice(0, 60).filter(z => typeof z === 'string' && ZONE_RE.test(z)));
        let changed = false;
        for (const z of [...p.zones.keys()]) if (!want.has(z)) { p.zones.delete(z); changed = true; }
        for (const z of want) if (!p.zones.has(z)) { p.zones.set(z, now); changed = true; }
        if (changed) announceZones(p.map);
    });
    const isHost = (p, zone) => p && typeof zone === 'string' && hostOf(p.map, zone)?.id === p.id;
    on('enemy:snap', a => {   // a zone's host → the others with it: [[index, x, y, z, heading, state, hp, dead], …] (world positions)
        const p = players.get(socket.id);
        const now = Date.now();
        if (!isHost(p, a.zone) || now - (snapT.get(a.zone) ?? 0) < 70 || !Array.isArray(a.list) || a.list.length > 400) return;
        if (!a.list.every(e => Array.isArray(e) && Number.isInteger(e[0]) && e[0] >= 0 && e[0] <= 400)) return;
        snapT.set(a.zone, now);
        const list = a.list.filter(e => Array.isArray(e) && e.length === 8).map(e => e.map(v => num(+v, -1e5, 1e5)));
        // Each creature keeps its history across snapshots (one left out keeps its last place). A creature that
        // jumped further than it could have run, or that appears with no recent history (new, or left out and
        // brought back), is not trusted to strike for two seconds.
        const key = `${p.map}|${a.zone}`, m = snaps.get(key) ?? new Map();
        for (const [i, ...v] of list) {
            const was = m.get(i), fresh = was && now - was.t <= 1500, dt = fresh ? (now - was.t) / 1000 : 0;
            const jumped = fresh && Math.hypot(v[0] - was.v[0], v[2] - was.v[2]) > MAX_CREATURE_SPEED * Math.max(dt, 0.07) + 1;
            m.set(i, { v, t: now, untrustedUntil: !fresh || jumped ? now + 2000 : was.untrustedUntil });
        }
        snaps.set(key, m);
        for (const o of withZone(p.map, a.zone)) if (o.id !== p.id) io.to(o.id).emit('enemy:snap', { zone: a.zone, list });
    });
    on('enemy:hit', a => {   // a player → the zone's host: their blow on creature `i`
        const p = players.get(socket.id);
        const now = Date.now();
        if (!p || typeof a.zone !== 'string' || !p.zones.has(a.zone) || isHost(p, a.zone)) return;
        if (now - hitsT > 1000) { hitsT = now; hitsWindow = 0; }
        if (++hitsWindow > 20) return;   // twenty blows a second is already a lot
        const host = hostOf(p.map, a.zone), h = obj(a.h), st = obj(h.status);
        if (!host) return;
        const c = snaps.get(`${p.map}|${a.zone}`)?.get(num(a.i, 0, 400) | 0)?.v;   /* (0.67) a blow from further than a long bowshot is not believed */
        if (c && Math.hypot(c[0] - p.move.x, c[2] - p.move.z) > 90) return;
        io.to(host.id).emit('enemy:hit', { zone: a.zone, i: num(a.i, 0, 400) | 0, attacker: p.id, h: {
            dmg: num(h.dmg, 0, 5000), burnMs: num(h.burnMs, 0, 20000), element: h.element ? str(h.element, 16) : null,
            status: h.status ? { id: str(st.id, 24), ms: num(st.ms, 0, 30000) } : null, from: h.from ? vec(h.from) : null } });
    });
    // the zone's host → the server: creature `i` died, who fought it (by: others' ids, me: the host too) and its drops,
    // rolled once by the host. (0.67 M3) Takers: the fighters and their party members near (80 m, same map). Each
    // gets a share of the XP (alone: all of it; n takers: 1/n + 25%, at most all) — kill objectives count with it —
    // and the drops: alone, theirs; several, a Need / Greed / Pass roll (startRoll).
    on('enemy:killed', a => {
        const p = players.get(socket.id);
        if (!isHost(p, a.zone)) return;
        const i = num(a.i, 0, 400) | 0;
        const c = snaps.get(`${p.map}|${a.zone}`)?.get(i)?.v ?? [p.move.x, p.move.y, p.move.z];
        const near = q => q && q.map === p.map && Math.hypot(q.move.x - c[0], q.move.z - c[2]) < 80;
        const takers = new Set();
        for (const id of Array.isArray(a.by) ? a.by.slice(0, 32) : []) if (near(players.get(id))) takers.add(id);
        if (a.me) takers.add(p.id);
        for (const id of [...takers]) for (const m of partyOf(players.get(id))?.members ?? []) if (near(players.get(m))) takers.add(m);
        if (DEBUG) console.log(`[kill] ${a.zone}#${i} by ${p.name}${a.me ? '' : ' (not)'} + ${(a.by ?? []).length} → ${[...takers].map(id => players.get(id)?.name).join(', ') || 'nobody'} · loot ${(a.loot ?? []).length}`);
        if (!takers.size) return;
        const k = Math.min(1, 1 / takers.size + (takers.size > 1 ? 0.25 : 0));
        for (const id of takers) io.to(id).emit('enemy:credit', { zone: a.zone, i, k });
        const loot = (Array.isArray(a.loot) ? a.loot : []).slice(0, 12).filter(id => typeof id === 'string' && /^[a-z0-9_]{1,48}$/.test(id));
        if (!loot.length) return;
        if (takers.size === 1) { io.to([...takers][0]).emit('loot:give', { zone: a.zone, i, items: loot }); return; }
        startRoll([...takers], a.zone, i, loot);
    });
    on('loot:choice', a => {   // a taker's answer for one item of a roll: need, greed or pass
        const r = rolls.get(a.roll), idx = num(a.idx, 0, 11) | 0;
        if (!r || !r.takers.includes(socket.id) || !r.items[idx] || !['need', 'greed', 'pass'].includes(a.c)) return;
        r.items[idx].choices.set(socket.id, a.c);
        if (r.items.every(it => it.choices.size >= r.takers.length)) endRoll(r);
    });
    // the zone's host → a player: creature `i` landed a blow on them. The host is a client, so the claim is checked
    // against its own last snapshot: that creature must be alive and within reach of the target; damage is capped and
    // each player can be struck at most every 0.4 s.
    on('player:strike', a => {
        const p = players.get(socket.id);
        const now = Date.now();
        if (!isHost(p, a.zone) || now - strikeT < 30) return;
        strikeT = now;
        if (!Number.isInteger(a.i) || a.i < 0 || a.i > 400) return;
        const q = players.get(a.target), e = snaps.get(`${p.map}|${a.zone}`)?.get(a.i), c = e?.v;
        if (!q || q.map !== p.map || !c || c[6] || now < e.untrustedUntil || now - e.t > 1500) return;   // dead, teleported, or stale
        if (Math.hypot(c[0] - q.move.x, c[2] - q.move.z) > 6) return;   // nowhere near: not a real blow
        if (now - (q.lastHurt ?? 0) < 400) return;
        q.lastHurt = now;
        io.to(q.id).emit('player:hurt', { dmg: num(a.dmg, 0, MAX_STRIKE), from: { x: c[0], y: c[1], z: c[2] } });
    });

    on('chat:send', c => {
        const p = players.get(socket.id);
        const now = Date.now();
        const text = str(c.text, 200);
        if (!p || !text || now - lastChat < 500) return;
        lastChat = now;
        if (c.to === 'party') {   // the party's chat, wherever its members are
            const pt = partyOf(p);
            if (!pt) { socket.emit('party:note', { text: 'You are not in a party.' }); return; }
            for (const id of pt.members) io.to(id).emit('chat:message', { id: p.id, name: p.name, text, party: true });
            return;
        }
        if (typeof c.to === 'string' && c.to) {   // a whisper: by id, or by name
            const q = players.get(c.to) ?? [...players.values()].find(o => o.name.toLowerCase() === c.to.toLowerCase());
            if (!q) { socket.emit('party:note', { text: `No one called ${str(c.to, 24)} is online.` }); return; }
            io.to(q.id).emit('chat:message', { id: p.id, name: p.name, text, whisper: true });
            socket.emit('chat:message', { id: p.id, name: `To ${q.name}`, text, whisper: true });
            return;
        }
        io.to(p.map).emit('chat:message', { id: p.id, name: p.name, text });
    });

    // ---- parties ----
    let lastInvite = 0;
    on('party:invite', a => {   // → the invited player decides (party:answer)
        const p = players.get(socket.id), q = players.get(a.to), now = Date.now();
        if (!p || !q || q.id === p.id || now - lastInvite < 1000) return;
        lastInvite = now;
        const pt = partyOf(p);
        if (pt && pt.leader !== p.id) { socket.emit('party:note', { text: 'Only the leader can invite.' }); return; }
        if (pt && pt.members.length >= PARTY_MAX) { socket.emit('party:note', { text: `The party is full (${PARTY_MAX}).` }); return; }
        if (q.party) { socket.emit('party:note', { text: `${q.name} is already in a party.` }); return; }
        (q.invites ??= new Map()).set(p.id, now);
        io.to(q.id).emit('party:invited', { from: p.id, name: p.name, level: p.level });
        socket.emit('party:note', { text: `You invited ${q.name}.` });
    });
    on('party:answer', a => {
        const q = players.get(socket.id), p = players.get(a.from);
        const when = q?.invites?.get(a.from);
        if (!q || !when) return;
        q.invites.delete(a.from);
        if (!p) return;
        if (!a.yes || Date.now() - when > 60000) { io.to(p.id).emit('party:note', { text: `${q.name} declined.` }); return; }
        if (q.party) return;
        let pt = partyOf(p);
        if (!pt) { pt = { id: `party${++partySeq}`, leader: p.id, members: [p.id] }; parties.set(pt.id, pt); p.party = pt.id; }
        if (pt.members.length >= PARTY_MAX) { socket.emit('party:note', { text: 'The party is full.' }); return; }
        pt.members.push(q.id); q.party = pt.id;
        for (const id of pt.members) io.to(id).emit('party:note', { text: id === q.id ? `You joined ${p.name}'s party.` : `${q.name} joined the party.` });
        sendParty(pt);
    });
    on('party:leave', () => leaveParty(players.get(socket.id)));
    on('party:kick', a => {
        const p = players.get(socket.id), pt = partyOf(p), q = players.get(a.id);
        if (!pt || pt.leader !== p.id || !q || q.party !== pt.id || q.id === p.id) return;
        leaveParty(q, 'kicked');
        io.to(q.id).emit('party:note', { text: 'You were removed from the party.' });
    });
    on('party:revive', a => {   // a member stood beside a fallen one long enough: they rise where they fell
        const p = players.get(socket.id), q = players.get(a.id), pt = partyOf(p);
        if (!pt || !q || q.party !== pt.id || q.map !== p.map || !q.move.dead || p.move.dead) return;
        if (Math.hypot(q.move.x - p.move.x, q.move.z - p.move.z) > 4) return;
        io.to(q.id).emit('player:revived', { by: p.name });
    });
    // (M4) Quest progress made together: a gather or a pickup counts for the party members near (80 m, same map), who
    // advance their own quests with it (no item changes hands); a side quest offered to the party.
    let lastProgress = 0, lastQuestShare = 0;
    on('party:progress', a => {
        const p = players.get(socket.id), pt = partyOf(p), now = Date.now();
        if (!pt || now - lastProgress < 100 || !['gather', 'pickup'].includes(a.kind) || typeof a.id !== 'string' || !/^[a-z0-9_]{1,48}$/.test(a.id)) return;
        lastProgress = now;
        for (const id of pt.members) {
            const q = players.get(id);
            if (id !== p.id && q && q.map === p.map && Math.hypot(q.move.x - p.move.x, q.move.z - p.move.z) < 80) io.to(id).emit('party:progress', { kind: a.kind, id: a.id, n: num(a.n, 1, 50, 1) | 0, from: p.name });
        }
    });
    on('party:quest', a => {
        const p = players.get(socket.id), pt = partyOf(p), now = Date.now();
        if (!pt || now - lastQuestShare < 2000 || typeof a.id !== 'string' || !/^[a-z0-9_]{1,48}$/.test(a.id)) return;
        lastQuestShare = now;
        for (const id of pt.members) if (id !== p.id) io.to(id).emit('party:questOffer', { id: a.id, from: p.name });
    });
    // ---- trading ----
    let lastTradeAsk = 0;
    on('trade:ask', a => {
        const p = players.get(socket.id), q = players.get(a.to), now = Date.now();
        if (!p || !q || q.id === p.id || now - lastTradeAsk < 1500) return;
        lastTradeAsk = now;
        if (q.map !== p.map || Math.hypot(q.move.x - p.move.x, q.move.z - p.move.z) > 20) { socket.emit('party:note', { text: `${q.name} is too far away to trade.` }); return; }
        if (p.trade || q.trade) { socket.emit('party:note', { text: `${p.trade ? 'You are' : `${q.name} is`} already trading.` }); return; }
        (q.tradeAsks ??= new Map()).set(p.id, now);
        io.to(q.id).emit('trade:asked', { from: p.id, name: p.name });
        socket.emit('party:note', { text: `You asked ${q.name} to trade.` });
    });
    on('trade:answer', a => {
        const q = players.get(socket.id), p = players.get(a.from), when = q?.tradeAsks?.get(a.from);
        if (!q || !when) return;
        q.tradeAsks.delete(a.from);
        if (!p) return;
        if (!a.yes || Date.now() - when > 60000) { io.to(p.id).emit('party:note', { text: `${q.name} does not want to trade.` }); return; }
        if (p.trade || q.trade) return;
        const t = { id: `trade${++tradeSeq}`, a: p.id, b: q.id, offer: { [p.id]: { items: [], gold: 0 }, [q.id]: { items: [], gold: 0 } }, locked: new Set(), ready: new Set(), phase: 'open' };
        trades.set(t.id, t); p.trade = q.trade = t.id;
        io.to(p.id).emit('trade:open', { trade: t.id, with: q.name });
        io.to(q.id).emit('trade:open', { trade: t.id, with: p.name });
        tradeState(t);
    });
    on('trade:offer', a => {   // what this side puts on the table; any change takes both acceptances back
        const p = players.get(socket.id), t = tradeOf(p);
        if (!t || t.id !== a.trade || t.phase !== 'open') return;
        t.offer[p.id] = cleanOffer(a);
        t.locked.clear();
        tradeState(t);
    });
    on('trade:lock', a => {   // this side accepts the two offers as they are
        const p = players.get(socket.id), t = tradeOf(p);
        if (!t || t.id !== a.trade || t.phase !== 'open') return;
        t.locked.add(p.id);
        if (t.locked.size < 2) { tradeState(t); return; }
        t.phase = 'prepare';
        tradeState(t);
        for (const [me, them] of [[t.a, t.b], [t.b, t.a]]) io.to(me).emit('trade:prepare', { trade: t.id, give: t.offer[me], get: t.offer[them] });
        t.timer = setTimeout(() => { if (trades.get(t.id) === t && t.phase === 'prepare') endTrade(t, 'no answer'); }, 15000);
    });
    on('trade:ready', a => {   // this side's goods are set aside
        const p = players.get(socket.id), t = tradeOf(p);
        if (!t || t.id !== a.trade || t.phase !== 'prepare') return;
        t.ready.add(p.id);
        if (t.ready.size < 2) return;
        clearTimeout(t.timer);
        const names = { [t.a]: players.get(t.a)?.name, [t.b]: players.get(t.b)?.name };
        endTrade(t);
        deliver(t.a, { trade: t.id, ...t.offer[t.b], from: names[t.b] });
        deliver(t.b, { trade: t.id, ...t.offer[t.a], from: names[t.a] });
        console.log(`[trade] ${names[t.a]} ⇄ ${names[t.b]}`);
    });
    on('trade:received', a => { players.get(socket.id)?.pendingGoods?.delete(`${a.trade}|${socket.id}`); });
    on('trade:fail', a => {   // this side could not set its goods aside (no longer has them, satchel full…)
        const p = players.get(socket.id), t = tradeOf(p);
        if (!t || t.id !== a.trade) return;
        clearTimeout(t.timer);
        endTrade(t, `${p.name}: ${str(a.why, 80, 'cannot')}`);
    });
    on('trade:cancel', a => {
        const p = players.get(socket.id), t = tradeOf(p);
        if (!t || t.id !== a.trade) return;
        clearTimeout(t.timer);
        endTrade(t, `${p.name} cancelled`);
    });

    on('party:lead', a => {   // the leader hands the lead to another member
        const p = players.get(socket.id), pt = partyOf(p);
        if (!pt || pt.leader !== p.id || !pt.members.includes(a.id)) return;
        pt.leader = a.id; sendParty(pt);
    });

    socket.on('disconnect', () => {
        const p = players.get(socket.id);
        if (!p) return;
        socket.to(p.map).emit('player:left', { id: p.id });
        partyDropped(p);   /* (M6) their place is kept a minute */
        const t = tradeOf(p); if (t) { clearTimeout(t.timer); endTrade(t, `${p.name} left`); }
        if (p.pendingGoods?.size) owed.set(p.name, [...(owed.get(p.name) ?? []), ...p.pendingGoods.values()]);   /* the goods wait for them */
        players.delete(socket.id);
        announceZones(p.map);   // the next player takes over the creatures
        console.log(`[-] ${p.name} (${players.size} online)`);
    });
});
process.on('uncaughtException', e => console.error('uncaught:', e));   // log, never die mid-session

httpServer.listen(PORT, () => console.log(`amo3d game server on :${PORT}${TLS ? ' (secure: https / wss)' : ''}`));
