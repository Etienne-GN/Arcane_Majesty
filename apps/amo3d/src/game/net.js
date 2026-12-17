// Online play (Phase 6.1): connects to the 3D game server (server/index.js) when Options → Online is on.
// Sends where the hero is and how they move ~12 times a second; draws everyone else on the same map as a 3D
// character built from their own Forge look, eased between updates, with a nameplate; and a chat box
// (Enter on a keyboard, MENU → Chat on a phone). Leaving a map drops its players; the server sends the new
// map's people.
import { io } from 'socket.io-client';
import * as THREE from 'three';
import { settings } from '../engine/settings.js';
import { createPartyUi } from './netParty.js';
import { createLootRoll } from './netLoot.js';
import { createTradeUi } from './netTrade.js';
import { spells as spellRules } from '@rules';
const { SPELLS } = spellRules;

export function createNet({ world, player, getLook, getWeapons, getHands = () => null, getHp = () => 1, getName, getLevel, createCharacter, hud, fireballs, archery = null, hurtSelf, mapName, giveLoot = null, reviveSelf = null, onKill = null, onProgress = null, questOffer = null, stats = null, onTraded = null, buildMount = null, getMount = () => null }) {
    const css = document.createElement('style');
    css.textContent = `
#chat { position: fixed; left: 18px; bottom: 230px; width: min(420px, 60vw); z-index: 6; pointer-events: none; font-family: Georgia, serif; }
#chat .m { font-size: calc(15px * var(--ui, 1)); color: #eee6d2; text-shadow: 0 1px 3px #000, 0 0 6px #000; margin-top: 3px; transition: opacity 1s; }
#chat .m b { color: #f3d88b; font-weight: normal; }
#chat .m.sys { color: #9fd0ff; font-style: italic; }
#chat .m.party { color: #a8e6a0; } #chat .m.whisper { color: #f0b0e0; }
#chat input { pointer-events: auto; width: 100%; box-sizing: border-box; margin-top: 6px; padding: 8px 10px; font: calc(16px * var(--ui, 1)) Georgia, serif; color: #fff; background: #0b0a10e6; border: 1px solid #f3d88b88; border-radius: 8px; display: none; }
#chat.typing input { display: block; }
body.touch-mode #chat { left: calc(12px + env(safe-area-inset-left, 0px)); bottom: auto; top: 186px; }
#netstat { position: fixed; z-index: 6; pointer-events: none; font: calc(13px * var(--ui, 1)) Georgia, serif; color: #9fe0a0; text-shadow: 0 1px 3px #000; right: 18px; top: 32px; }
body.touch-mode #netstat { right: calc(12px + env(safe-area-inset-right, 0px)); top: 146px; }
.rplate { position: absolute; left: 0; top: 0; font: calc(14px * var(--ui, 1)) Georgia, serif; color: #cfe8ff; text-shadow: 0 1px 3px #000; white-space: nowrap; pointer-events: none; text-align: center; }
.rplate i { display: block; height: 4px; margin: 2px auto 0; width: 64px; background: #0008; border-radius: 2px; overflow: hidden; }
.rplate i b { display: block; height: 100%; background: #d9483b; }`;
    document.head.append(css);
    const chat = document.createElement('div'); chat.id = 'chat';
    const lines = document.createElement('div'), input = document.createElement('input');
    input.maxLength = 200; input.placeholder = 'Say something…  (Enter to send, Esc to cancel)';
    chat.append(lines, input); document.body.append(chat);
    const stat = document.createElement('div'); stat.id = 'netstat'; document.body.append(stat);
    const plates = document.createElement('div'); plates.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:4'; document.body.append(plates);

    const partyUi = createPartyUi({ emit: (ev, d) => socket?.emit(ev, d ?? {}), myId: () => socket?.id, openChatWith: p => openChat(p), mapName,
        here: m => (m.map === world.id ? Math.hypot(m.x - player.state.pos.x, m.z - player.state.pos.z) : null),
        more: id => (stats ? [['Trade', () => socket?.emit('trade:ask', { to: id })]] : []) });
    const tradeUi = stats ? createTradeUi({ emit: (ev, d) => socket?.emit(ev, d), stats, say: (...a) => say(...a), onDone: () => onTraded?.() }) : null;
    const lootRoll = createLootRoll({ emit: (ev, d) => socket?.emit(ev, d), say: (...a) => say(...a) });
    let socket = null, sendT = 0, casts = 0, snapT = 0, zonesKey = '', zonesT = 0, zoneHosts = {}, worldClock = null;
    // Shared creatures by zone (2026-11-26): a map that is one place is one zone; the open world reports its built places
    // (map.netZones) — each with the same creature list on every client that has built it. Positions go out in world
    // coordinates (the place's offset added) and come back into the place's own.
    const ZERO = new THREE.Vector3();
    const zones = () => {
        const m = world.current;
        if (typeof m.netZones === 'function') return m.netZones().map(z => ({ ...z, zone: String(z.zone).toLowerCase().replace(/[^a-z0-9_:.-]/g, '_').slice(0, 60) }));
        return [{ zone: world.id, off: ZERO, list: (m.hittables ?? []).filter(h => typeof h.snapshot === 'function') }];
    };
    const zoneOf = z => zones().find(q => q.zone === z);
    const hostsZone = z => !socket?.connected || zoneHosts[z]?.[0] === socket.id || !zoneHosts[z];
    const sharedZone = z => !!socket?.connected && (zoneHosts[z]?.[1] ?? 0) > 1;
    const toWorldV = (o, off) => (o ? { x: o.x + off.x, y: o.y + off.y, z: o.z + off.z } : null);
    const toLocalV = (o, off) => (o ? { x: o.x - off.x, y: o.y - off.y, z: o.z - off.z } : null);
    const remotes = new Map();   // id → { model, plate, target, data, scene }
    const tmp = new THREE.Vector3();

    function say(text, name = null, sys = false, kind = '') {
        const m = document.createElement('div');
        m.className = `m${sys ? ' sys' : ''}${kind ? ` ${kind}` : ''}`;
        if (name) { const b = document.createElement('b'); b.textContent = `${name}: `; m.append(b); }
        m.append(document.createTextNode(text));
        lines.append(m);
        while (lines.children.length > 7) lines.firstChild.remove();
        setTimeout(() => { m.style.opacity = 0; setTimeout(() => m.remove(), 1000); }, 14000);
    }

    function addRemote(d) {
        removeRemote(d.id);
        const model = createCharacter(d.look ?? undefined);
        setHands(model, d);
        model.root.position.set(d.x, d.y, d.z);
        model.root.rotation.y = d.facing;
        const scene = world.current.scene;
        scene.add(model.root);
        const plate = document.createElement('div'); plate.className = 'rplate';
        const label = document.createElement('span'), bar = document.createElement('i'), hp = document.createElement('b');
        bar.append(hp); plate.append(label, bar); label.textContent = `${d.name} · Lv ${d.level}`;
        plate.onclick = e => { e.stopPropagation(); partyUi.playerMenu(d.id, remotes.get(d.id)?.data.name ?? d.name, e.clientX + 8, e.clientY); };   /* tap a name: invite, whisper */
        plates.append(plate);
        remotes.set(d.id, { model, plate, label, hp, scene, data: d, target: { ...d }, lookKey: JSON.stringify(d.look ?? null), lod: 0, acc: 0 });
    }
    // Both hands as their owner holds them ([main, off]: false = bare hands, null = nothing); an older client sends only `weapon`.
    function setHands(model, d) {
        const h = Array.isArray(d.hands) ? d.hands : null;
        if (h) model.setWeapons?.(h[0] ?? false, h[1] ?? null);
        else model.setWeapons?.(d.weapon ? { type: d.weapon } : null, null);
    }
    function removeRemote(id) {
        const r = remotes.get(id);
        if (!r) return;
        r.scene.remove(r.model.root); r.plate.remove(); dropMount(r);
        r.model.root.traverse(o => { o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m?.dispose?.()); });   // free the old model
        remotes.delete(id);
    }
    const clearRemotes = () => { for (const id of [...remotes.keys()]) removeRemote(id); };

    /* (0.68 Mounts H7) Others' mounts: a pose's `mt` says what they ride — ['h', coat, mane, cart] a horse (and its cart),
       ['b', id] a rowboat, ['s'] the sailing boat, ['w'] a carter's bench, ['p', driver, seat] a passenger — and `sd` the
       seat's height. The horse, boat or cart is drawn under them; a cart trails its horse as yours does (cart.js). */
    const SEATS = { b: { saddle: 1.35, at: [[0, -0.9], [0.35, -1.5], [-0.35, -1.5]] }, s: { saddle: 2.1, at: [[0.6, -1.2], [-0.6, -1.2], [0, -2.2]] },
        c: { saddle: 1.0, at: [[0.4, -0.7], [-0.4, -0.7], [0, 0.2]] } };
    const CART_L = 2.7, CART_HITCH = 1.15;
    function dropMount(r) { for (const k of ['mount', 'cart']) if (r[k]) { r[k].root.parent?.remove(r[k].root); r[k] = null; } r.mountKey = null; }
    function syncMount(r, dt, scene) {
        const mt = r.target.pose?.mt, kind = mt?.[0], key = kind && kind !== 'p' && kind !== 'w' ? JSON.stringify(mt) : null;
        if (key !== r.mountKey) {
            dropMount(r); r.mountKey = key;
            if (key && buildMount) { r.mount = buildMount(kind === 'h' ? 'horse' : kind === 's' ? 'sailboat' : 'boat', { coat: mt[1], mane: mt[2] }); if (mt[3]) r.cart = buildMount('cart'); }
            if (r.mount) scene.add(r.mount.root); if (r.cart) { scene.add(r.cart.root); r.cartAt = null; }
        }
        if (!r.mount) return;
        const root = r.model.root, m = r.mount.root, sd = r.target.pose?.sd ?? 1.15;
        if (m.parent !== scene) { m.parent?.remove(m); scene.add(m); if (r.cart) { r.cart.root.parent?.remove(r.cart.root); scene.add(r.cart.root); } }
        m.visible = root.visible; m.rotation.y = root.rotation.y;
        const wl = world.current.waterAt?.(root.position.x, root.position.z) ?? -2;
        const gm = world.current, gy = gm.groundAt ? gm.groundAt(root.position.x, root.position.z, root.position.y) : gm.heightAt(root.position.x, root.position.z);
        m.position.set(root.position.x, kind === 'h' ? gy : wl + (kind === 's' ? 0.05 : -0.05), root.position.z);   /* (a horse on the ground under them; a boat on the water) */
        r.mount.update?.(dt, r.target.speed ?? 0);
        if (r.cart) {   /* (the trailer: the axle follows the hitch at the shafts' length) */
            const y = m.rotation.y, hx = m.position.x - Math.sin(y) * CART_HITCH, hz = m.position.z - Math.cos(y) * CART_HITCH;
            let c = r.cartAt ?? { x: hx - Math.sin(y) * CART_L, z: hz - Math.cos(y) * CART_L };
            const dx = c.x - hx, dz = c.z - hz, d = Math.hypot(dx, dz) || 1;
            c = { x: hx + dx / d * CART_L, z: hz + dz / d * CART_L, yaw: Math.atan2(-dx, -dz) }; r.cartAt = c;
            r.cart.root.position.set(c.x, world.current.heightAt(c.x, c.z), c.z); r.cart.root.rotation.y = c.yaw; r.cart.root.visible = root.visible;
        }
    }
    /** Where a passenger sits: a seat on the driver's boat or in their cart, in the world. */
    function seatOf(r, seat) {
        const kind = r.target.pose?.mt?.[0], useCart = kind === 'h' && r.cart, S = SEATS[useCart ? 'c' : kind]; if (!S || !(useCart || r.mount)) return null;
        const o = useCart ? r.cart.root : r.mount.root, [lx, lz] = S.at[seat] ?? S.at[0], y = o.rotation.y;
        return { x: o.position.x + lx * Math.cos(y) + lz * Math.sin(y), z: o.position.z - lx * Math.sin(y) + lz * Math.cos(y), yaw: y, saddle: S.saddle };
    }
    const rideable = r => { const mt = r.target.pose?.mt; return !!mt && (mt[0] === 'b' || mt[0] === 's' || (mt[0] === 'h' && mt[3])); };
    const takenSeats = id => [...remotes.values()].filter(q => q.target.pose?.mt?.[0] === 'p' && q.target.pose.mt[1] === id).map(q => q.target.pose.mt[2]);
    function rideOffer(pos) {
        if (!socket?.connected || player.state.mounted) return null;
        let best = null, bd = 4;
        for (const [id, r] of remotes) {
            if (!rideable(r) || r.target.dead) continue;
            const o = r.cart?.root ?? r.mount?.root; if (!o) continue;
            const d = Math.hypot(o.position.x - pos.x, o.position.z - pos.z); if (d < bd && takenSeats(id).length < 3) { bd = d; best = { id, name: r.data.name }; }
        }
        return best;
    }
    function board(id) {
        const r = remotes.get(id); if (!r) return;
        const used = takenSeats(id), seat = [0, 1, 2].find(i => !used.includes(i)); if (seat == null) { say(`${r.data.name}'s seats are taken`, null, true); return; }
        const s = seatOf(r, seat); if (!s) return;
        player.state.mounted = { kind: 'passenger', of: id, seat, saddle: s.saddle };
        hud.banner(`Riding with ${r.data.name} — G to step off`);
    }
    /** Before your step: carried on the driver's boat or cart. */
    function passengerStep() {
        const p = player.state; if (p.mounted?.kind !== 'passenger') return;
        const r = remotes.get(p.mounted.of), s = r && rideable(r) && !r.target.dead ? seatOf(r, p.mounted.seat) : null;
        if (!s) { stepOff(true); return; }
        p.pos.x = s.x; p.pos.z = s.z; p.facing = s.yaw; p.mounted.saddle = s.saddle;
    }
    function stepOff(lost = false) {
        const p = player.state; if (p.mounted?.kind !== 'passenger') return;
        const m = world.current; let at = null;
        for (let a = 0; a < 6.28 && !at; a += 0.5) for (let d = 1.6; d < 9; d += 1) { const x = p.pos.x + Math.cos(a) * d, z = p.pos.z + Math.sin(a) * d; if (!m.swimming?.(x, z)) { at = { x, z }; break; } }
        if (!at && !lost) { hud.message('Wait for a shore to step off'); return; }
        p.mounted = null; if (at) p.pos.set(at.x, m.groundAt ? m.groundAt(at.x, at.z, 1e3) : m.heightAt(at.x, at.z), at.z);
        if (lost) hud.message('Your ride is gone — you step down');
    }

    // How the hero moves right now, as the model plays it (player.js hero.update): sent with each move, only what is on.
    function pose() {
        const p = player.state, o = {};
        if (p.sinceHurt < 0.4 && !p.dead) { o.hk = p.sinceHurt / 0.4; o.hs = p.hurtSide ?? 0; }
        if (getHp() < 0.25 && !p.dead) o.lm = 1;
        if (!p.mounted && world.current.swimming?.(p.pos.x, p.pos.z)) o.sw = [p.speed > 0.3 ? 1 : 0, p.diving ? 1 : 0];
        if (p.landing) o.ld = [p.landing.k, p.landing.heavy ? 1 : 0];
        if (p.mounted) { o.st = 1; o.sd = Math.round((p.mounted.saddle ?? 1.15) * 100) / 100; const mt = getMount(); if (mt) o.mt = mt; }   /* (0.68 H7: what you ride, so the others see it under you) */
        if (p.hop?.roll) o.rk = p.hop.t;
        if (p.hop?.plunge) o.pl = 1;
        if (p.cast) { o.ch = p.cast.hand ?? 'R'; if (p.cast.incant) o.in = 1; }
        if (p.strike) { o.sk = p.strike.t + (p.strike.shake ?? 0); o.sh = p.strike.hand ?? 'R'; o.sc = p.strike.combo ?? 1; if (p.strike.thrust) o.th = 1; }
        if (p.block) o.bk = Math.min(1, p.block.t / 0.12);
        if (p.move) o.mv = [p.move.id, p.move.t, p.move.hand ?? 'R', p.move.lunge ?? 0];
        o.hp = Math.round(getHp() * 100) / 100;
        return o;
    }
    const poseOf = (t, speed) => {   /* a remote's last pose → the model's update options */
        const o = t.pose ?? {};
        return { speed: t.dead ? 0 : (o.st ? 0 : speed ?? 0), sprinting: !!t.sprint, hopK: o.rk == null ? t.hop ?? null : null, rollK: o.rk ?? null,
            castK: t.cast ?? null, incant: !!o.in, castHand: o.ch ?? 'R', strikeK: o.sk ?? t.strike ?? null, thrust: !!o.th, strikeHand: o.sh ?? 'R', strikeCombo: o.sc ?? 1,
            blockK: o.bk ?? null, move: o.mv ? { id: o.mv[0], k: o.mv[1], hand: o.mv[2], lunge: o.mv[3] } : null, plunge: !!o.pl,
            hurtK: o.hk ?? null, hurtSide: o.hs ?? 0, limp: o.lm ? 1 : 0, swim: o.sw ? { moving: !!o.sw[0], dive: !!o.sw[1] } : null,
            landing: o.ld ? { k: o.ld[0], heavy: !!o.ld[1] } : null, seated: !!o.st };
    };
    function state() {
        const p = player.state;
        return { pose: pose(), map: world.id, x: p.pos.x, y: p.pos.y, z: p.pos.z, facing: p.facing, speed: p.speed, sprint: !!p.sprinting,
            hop: p.hop ? p.hop.t : null, cast: p.cast ? p.cast.t : p.shot ? p.shot.t : null, strike: p.strike ? p.strike.t : null, dead: !!p.dead };
    }

    function connect() {
        if (socket || !settings.online) return;
        const addr = (settings.server || `${location.hostname}:3003`).trim();
        const url = /^https?:\/\//.test(addr) ? addr : `${location.protocol === 'https:' && !globalThis.Capacitor?.isNativePlatform?.() ? 'https' : 'http'}://${addr}`;   /* (the phone app's page is https but may reach a plain LAN server: mixed content is allowed there) */   // (https: a secure server — wss)
        socket = io(url, { transports: ['websocket'], reconnectionDelay: 2000, timeout: 6000 });
        stat.textContent = '○ connecting…';
        socket.on('connect', () => {
            stat.textContent = '● online';
            lastMap = world.id;   /* joined on this map: the players the server lists now are this map's, not to be cleared as a map change */
            socket.emit('player:join', { name: getName(), level: getLevel(), look: getLook(), weapon: getWeapons(), hands: getHands(), map: world.id, move: state() });
            say(`Connected to ${addr}.`, null, true);
        });
        socket.on('connect_error', () => { stat.textContent = '○ cannot reach the server'; });
        socket.on('disconnect', () => { stat.textContent = '○ offline — retrying'; clearRemotes(); partyUi.clear(); lootRoll.clear(); tradeUi?.clear(); zonesKey = ''; zoneHosts = {}; worldClock = null; });
        socket.on('server:full', () => say('The server is full.', null, true));
        socket.on('players:init', list => { clearRemotes(); list.forEach(addRemote); count(); });
        socket.on('player:joined', d => { addRemote(d); say(`${d.name} is here.`, null, true); count(); });
        socket.on('player:left', ({ id }) => { const r = remotes.get(id); if (r) say(`${r.data.name} has gone.`, null, true); removeRemote(id); count(); });
        socket.on('player:moved', m => { const r = remotes.get(m.id); if (r) Object.assign(r.target, m); });
        socket.on('player:updated', u => {
            const r = remotes.get(u.id);
            if (!r) return;
            const d = { ...r.data, ...r.target, ...u };
            if (JSON.stringify(d.look ?? null) !== r.lookKey) { addRemote(d); return; }   /* new clothes: a new model */
            r.data = d; setHands(r.model, d); r.label.textContent = `${d.name} · Lv ${d.level}`;   /* hands or level: the same model */
        });
        socket.on('chat:message', ({ name, text, party, whisper }) => say(text, party ? `[Party] ${name}` : name, false, party ? 'party' : whisper ? 'whisper' : ''));
        socket.on('party:state', st => partyUi.set(st));
        socket.on('party:invited', d => { partyUi.invited(d); say(`${d.name} invites you to their party.`, null, true); });
        socket.on('party:note', ({ text }) => say(text, null, true));
        // ---- shared creatures (6.3): the map's host runs them; everyone else follows its snapshots ----
        socket.on('zones:hosts', hosts => { zoneHosts = hosts ?? {}; });
        socket.on('world:clock', c => { if (Number.isFinite(c?.min) && Number.isFinite(c?.seed)) worldClock = { min: c.min, seed: c.seed, at: performance.now() }; });
        socket.on('enemy:snap', ({ zone, list }) => {
            if (hostsZone(zone)) return; const Z = zoneOf(zone); if (!Z) return;
            for (const [i, x, y, z, ...rest] of list) Z.list[i]?.applySnapshot([x - Z.off.x, y - Z.off.y, z - Z.off.z, ...rest]);
        });
        socket.on('enemy:hit', ({ zone, i, attacker, h }) => { if (!hostsZone(zone)) return; const Z = zoneOf(zone); if (Z) Z.list[i]?.hitFromNet({ ...h, from: toLocalV(h.from, Z.off) }, attacker); });
        socket.on('enemy:credit', ({ zone, i, k }) => zoneOf(zone)?.list[i]?.credit(Number.isFinite(k) ? k : 1));   /* a share of the XP */
        socket.on('loot:give', ({ zone, i, items }) => {   /* drops won (or ours alone): on the ground where it fell, else straight into the satchel */
            const Z = zoneOf(zone), h = Z?.list[i], at = h ? h.pos.clone().add(Z.off) : null;
            giveLoot?.(items, at);
        });
        socket.on('player:revived', ({ by }) => { if (player.state.dead) { reviveSelf?.(); say(`${by} raises you.`, null, true); } });
        socket.on('party:progress', ({ kind, id, n }) => onProgress?.(kind, id, n));
        socket.on('party:questOffer', ({ id, from }) => {   /* questOffer(id): its title, or null when it is not for us (already have it, unknown) */
            const title = questOffer?.title(id);
            if (!title) return;
            say(`${from} shares a quest: ${title}.`, null, true);
            partyUi.ask(`${from} shares a quest with the party: ${title}.`, 'Accept', yes => { if (yes) questOffer.accept(id); });
        });
        socket.on('trade:asked', ({ from, name }) => partyUi.ask(`${name} would like to trade.`, 'Trade', yes => socket?.emit('trade:answer', { from, yes })));
        socket.on('trade:open', t => tradeUi?.open(t));
        socket.on('trade:state', st => tradeUi?.state(st));
        socket.on('trade:prepare', t => tradeUi?.prepare(t));
        socket.on('trade:complete', g => tradeUi?.complete(g));
        socket.on('trade:abort', t => tradeUi?.abort(t));
        socket.on('loot:roll', r => lootRoll.roll(r));
        socket.on('loot:result', r => lootRoll.result(r));
        socket.on('player:hurt', ({ dmg, from }) => hurtSelf?.(dmg, new THREE.Vector3(from.x, from.y, from.z)));
        socket.on('player:act', a => {
            const r = remotes.get(a.id);
            if (!r) return;
            if (a.kind === 'arrow') { archery?.ghost(new THREE.Vector3(a.origin.x, a.origin.y, a.origin.z), new THREE.Vector3(a.dir.x, a.dir.y, a.dir.z).multiplyScalar(a.v ?? 40), a.type); return; }
            if (a.kind !== 'fireball') return;
            casts++;
            fireballs?.cast(new THREE.Vector3(a.origin.x, a.origin.y, a.origin.z), new THREE.Vector3(a.dir.x, a.dir.y, a.dir.z), 1, 10, { cosmetic: true, spell: SPELLS[a.spell] ?? SPELLS.fireball });
        });
    }
    function disconnect() { socket?.disconnect(); socket = null; clearRemotes(); partyUi.clear(); stat.textContent = ''; }
    const count = () => { if (socket?.connected) stat.textContent = `● online · ${remotes.size + 1} here`; };

    // Chat input: Enter opens it (only while online), Enter sends, Escape cancels. Captured before the game's keys.
    function openChat(prefix = '') {
        if (!socket?.connected) { hud.message('Not connected — turn on Online in Options.'); return; }
        chat.classList.add('typing'); input.value = prefix; input.focus();
    }
    addEventListener('keydown', e => {
        if (document.activeElement === input) {
            if (e.code === 'Enter') { const t = input.value.trim(), r = t && partyUi.route(t, [...remotes.values()].map(q => q.data.name)); if (r?.text) socket?.emit('chat:send', r); input.blur(); chat.classList.remove('typing'); }
            else if (e.code === 'Escape') { input.blur(); chat.classList.remove('typing'); }
            e.stopImmediatePropagation();
            return;
        }
        if (e.code === 'Enter' && socket?.connected && !document.querySelector('.open')) { e.preventDefault(); e.stopImmediatePropagation(); openChat(); }
    }, true);

    let lastMap = world.id, lastLookKey = '';
    return {
        connect, disconnect, openChat,
        get party() { return partyUi.party; },
        get trading() { return !!tradeUi?.isOpen; },
        // (M4) a gather or pickup of ours, for the party near; a side quest offered to the party
        shareProgress(kind, id, n = 1) { if (socket?.connected && partyUi.party) socket.emit('party:progress', { kind, id, n }); },
        shareQuest(id) { if (socket?.connected && partyUi.party) socket.emit('party:quest', { id }); },
        // The party members on this map, for the minimap and the world map: where their model is when drawn, else the server's last word.
        friends() {
            const pt = partyUi.party; if (!pt || !socket?.connected) return [];
            return pt.members.filter(m => m.id !== socket.id && m.map === world.id).map(m => { const r = remotes.get(m.id), q = r?.model.root.position; return { x: q?.x ?? m.x, z: q?.z ?? m.z, name: m.name }; });
        },
        arrow(from, vel, type) { if (socket?.connected) { const v = vel.length() || 1; socket.emit('player:act', { kind: 'arrow', type, v, origin: { x: from.x, y: from.y, z: from.z }, dir: { x: vel.x / v, y: vel.y / v, z: vel.z / v } }); } },
        cast(origin, dir, spell = 'fireball') { if (socket?.connected) socket.emit('player:act', { kind: 'fireball', spell, origin: { x: origin.x, y: origin.y, z: origin.z }, dir: { x: dir.x, y: dir.y, z: dir.z } }); },
        get online() { return !!socket?.connected; },
        get isHost() { return zones().every(z => hostsZone(z.zone)); },
        get zoneHosts() { return zoneHosts; },
        // the server's sky while online: its world clock (game minutes) and weather seed — null offline
        worldSky() { return socket?.connected && worldClock ? { minutes: worldClock.min + (performance.now() - worldClock.at) / 1000, seed: worldClock.seed } : null; },
        get zones() { return zones().map(z => ({ zone: z.zone, off: [z.off.x, z.off.y, z.off.z], n: z.list.length, live: z.list.filter(h => h.alive).length, at: z.list.map(h => [+(h.pos.x + z.off.x).toFixed(1), +(h.pos.z + z.off.z).toFixed(1), h.kind]).slice(0, 4) })); },   // (debug)
        // Everyone a creature may go for: this hero and the others on this map.
        rideOffer, board, passengerStep, stepOff,
        get remoteMounts() { return [...remotes.entries()].map(([id, r]) => ({ id, name: r.data.name, mt: r.target.pose?.mt ?? null, mount: !!r.mount, cart: r.cart ? [r.cart.root.position.x, r.cart.root.position.z] : null, at: [r.model.root.position.x, r.model.root.position.z].map(v => Math.round(v)) })); },   /* (tests) */
        targets() {
            const me = { id: 'me', pos: player.state.pos, dead: !!player.state.dead || player.state.veil > 0 };   // Shadow Veil: they lose you
            if (!socket?.connected || !remotes.size) return [me];
            return [me, ...[...remotes.entries()].map(([id, r]) => ({ id, pos: r.model.root.position, dead: !!r.target.dead }))];
        },
        hurtRemote(id, dmg, from) {   // from: the striking creature's world position — the server checks it against our snapshot
            if (!socket?.connected) return false;
            for (const Z of zones()) {
                const i = Z.list.findIndex(h => Math.abs(h.pos.x + Z.off.x - from.x) < 0.01 && Math.abs(h.pos.z + Z.off.z - from.z) < 0.01);
                if (i >= 0) { socket.emit('player:strike', { zone: Z.zone, target: id, i, dmg }); return true; }
            }
            return false;   // not one of the shared creatures: nothing to send
        },
        get remoteCasts() { return casts; },
        // The hero changed clothes or weapons, or levelled up.
        refresh() { if (socket?.connected) socket.emit('player:update', { look: getLook(), weapon: getWeapons(), hands: getHands(), level: getLevel() }); },
        update(dt, camera) {
            if (!socket) return;
            // A map change: everyone shown belongs to the old one.
            if (world.id !== lastMap) { lastMap = world.id; clearRemotes(); count(); }
            // Fallen with a party member near (60 m, standing): wait for them to raise you instead of waking at the last place of rest.
            const ps = player.state, helper = ps.dead && partyUi.party?.members.some(m => m.id !== socket.id && m.map === world.id && !m.dead && Math.hypot(m.x - ps.pos.x, m.z - ps.pos.z) < 60);
            ps.reviveWait = helper ? 25 : null;
            if (helper && !ps.raiseHinted) { ps.raiseHinted = true; say('Your party can raise you — they stand beside you for 3 seconds.', null, true); }
            if (!ps.dead) ps.raiseHinted = false;
            sendT -= dt;
            if (sendT <= 0 && socket.connected) { sendT = 1 / 12; socket.emit('player:move', state()); }
            const k = 1 - Math.exp(-dt * 12);
            for (const r of remotes.values()) {
                const t = r.target, root = r.model.root;
                if (r.scene !== world.current.scene) { r.scene.remove(root); world.current.scene.add(root); r.scene = world.current.scene; }
                root.position.lerp(tmp.set(t.x, t.y + (t.pose?.st && t.pose.sd ? t.pose.sd - 0.55 : 0), t.z), k);   /* (seated: on the saddle or the bench, as your own hero sits) */
                const d = ((((t.facing - root.rotation.y) + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
                root.rotation.y += d * k;
                // Distance LODs (a phone with ten players near): past 60 m the model is posed ~10 times a second,
                // past 160 m it is not drawn at all (nor its nameplate).
                const far = Math.hypot(root.position.x - player.state.pos.x, root.position.z - player.state.pos.z);
                root.visible = far < 160;
                root.rotation.x += ((t.dead ? -Math.PI / 2 * 0.95 : 0) - root.rotation.x) * k;   /* fallen: lying down, as your own hero falls */
                // A fallen party member: stand beside them for 3 s and they rise (the server checks the distance).
                if (t.dead && partyUi.member(r.data.id) && !player.state.dead && far < 2.2) {
                    r.revT = (r.revT ?? 0) + dt;
                    r.label.textContent = `Raising ${r.data.name}… ${Math.min(100, Math.round(r.revT / 3 * 100))}%`;
                    if (r.revT >= 3) { socket.emit('party:revive', { id: r.data.id }); r.revT = -4; }
                } else if (r.revT) { r.revT = 0; r.label.textContent = `${r.data.name} · Lv ${r.data.level}`; }
                syncMount(r, dt, world.current.scene);
                r.acc += dt;
                if (root.visible && (far < 60 || r.acc >= 0.1)) { r.model.update(r.acc, poseOf(t, t.speed)); r.acc = 0; }
                if (r.hpK !== t.pose?.hp) { r.hpK = t.pose?.hp; r.hp.style.width = `${Math.round((t.pose?.hp ?? 1) * 100)}%`; }
                tmp.copy(root.position).setY(root.position.y + 2.3).project(camera);
                const on = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1 && root.visible && far < 60;
                r.plate.style.opacity = on ? 1 : 0; r.plate.style.pointerEvents = on ? 'auto' : 'none';
                r.plate.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px, ${(-tmp.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -100%)`;
            }
            // Creatures: host or puppet, zone by zone, wired to the server; each zone's host streams it ~8 times a second.
            const Zs = socket.connected ? zones() : [];
            const key = Zs.map(z => z.zone).join(',');
            zonesT -= dt;
            if (socket.connected && key !== zonesKey && zonesT <= 0) { zonesKey = key; zonesT = 0.5; socket.emit('player:zones', { zones: Zs.map(z => z.zone) }); }
            snapT -= dt; const snapNow = snapT <= 0; if (snapNow) snapT = 0.12;
            for (const Z of Zs) {
                const shared = sharedZone(Z.zone), host = hostsZone(Z.zone);
                Z.list.forEach((h, i) => {
                    h.net.networked = shared;
                    h.net.puppet = shared && !host;
                    h.net.sendHit = hit => socket.emit('enemy:hit', { zone: Z.zone, i, h: { ...hit, from: toWorldV(hit.from, Z.off) } });
                    h.net.onDied = d => socket.emit('enemy:killed', { zone: Z.zone, i, by: d.by ?? [], me: !!d.me, loot: d.loot ?? [] });
                    h.net.onKill = (xp, at, type, extra) => onKill?.(xp, at.clone().add(Z.off), type, extra);
                });
                if (shared && host && snapNow && Z.list.length) {
                    const list = Z.list.flatMap((h, i) => { const v = h.snapshot(); return Array.isArray(v) ? [[i, v[0] + Z.off.x, v[1] + Z.off.y, v[2] + Z.off.z, ...v.slice(3)]] : []; });   // (a duelist has none: skipped)
                    if (list.length) socket.emit('enemy:snap', { zone: Z.zone, list });
                }
            }
            const lk = JSON.stringify([getWeapons(), getHands(), getLevel()]);
            if (lk !== lastLookKey) { lastLookKey = lk; this.refresh?.(); }
        },
    };
}
