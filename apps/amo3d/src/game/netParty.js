// Parties (0.67 M2): up to four players. The server keeps the party (server/index.js party:*); this draws it — the
// party frame (name, level, HP, where), an invitation to answer, and the small menu a player's nameplate or a party
// row opens (Invite to party, Whisper; the leader: Make leader, Remove; Leave party). No new HUD buttons: everything
// comes from tapping a name (touch UI rule). In the chat: "/p text" to the party, "/w Name text" to whisper.
export function createPartyUi({ emit, myId, openChatWith, mapName = id => id, here, more = () => [] }) {   /* more(id, name): extra menu entries (Trade) */
    const css = document.createElement('style');
    css.textContent = `
#party { position: fixed; left: 18px; top: 18px; z-index: 6; font: calc(14px * var(--ui, 1)) Georgia, serif; color: #eee6d2; text-shadow: 0 1px 3px #000; display: none; min-width: 180px; }
body.touch-mode #party { left: calc(12px + env(safe-area-inset-left, 0px)); top: 112px; font-size: calc(12px * var(--ui, 1)); min-width: 150px; }
body.touch-mode #party .row { padding: 2px 7px; margin-bottom: 2px; }
body.touch-mode.in-party #chat { top: calc(122px + var(--party-h, 0px)); }   /* (the phone: the chat moves down under the party) */
body.title-on #party { display: none !important; }
#party .row { pointer-events: auto; cursor: pointer; padding: 3px 8px; margin-bottom: 3px; background: #0b0a1088; border-radius: 6px; border: 1px solid #f3d88b33; }
#party .row.me { cursor: default; }
#party .row .n { color: #f3d88b; }
#party .row .w { float: right; margin-left: 10px; color: #b9c4d0; font-size: 0.85em; }
#party .row .hp { height: 4px; margin-top: 3px; background: #0008; border-radius: 2px; overflow: hidden; }
#party .row .hp b { display: block; height: 100%; background: #d9483b; }
#party .row.dead { opacity: 0.55; }
#partyMenu, #partyInvite { position: fixed; z-index: 30; background: #14111ce8; border: 1px solid #f3d88b88; border-radius: 10px; padding: 6px; font: calc(15px * var(--ui, 1)) Georgia, serif; color: #eee6d2; box-shadow: 0 6px 18px #000a; }
#partyMenu .t, #partyInvite .t { padding: 4px 10px 6px; color: #f3d88b; }
#partyMenu button, #partyInvite button { display: block; width: 100%; text-align: left; margin: 2px 0; padding: 9px 14px; font: inherit; color: #eee6d2; background: #0b0a10; border: 1px solid #f3d88b44; border-radius: 7px; cursor: pointer; }
#partyMenu button:hover, #partyInvite button:hover { border-color: #f3d88b; }
#partyInvite { left: 50%; top: 22%; transform: translateX(-50%); text-align: center; }
#partyInvite .bs { display: flex; gap: 8px; } #partyInvite .bs button { text-align: center; }`;
    document.head.append(css);
    const frame = document.createElement('div'); frame.id = 'party'; document.body.append(frame);
    let party = null, menu = null, invite = null;

    const leader = () => party?.leader === myId();
    const closeMenu = () => { menu?.remove(); menu = null; };
    addEventListener('pointerdown', e => { if (menu && !menu.contains(e.target)) closeMenu(); }, true);
    function openMenu(title, items, x, y) {
        closeMenu();
        menu = document.createElement('div'); menu.id = 'partyMenu';
        const t = document.createElement('div'); t.className = 't'; t.textContent = title; menu.append(t);
        for (const [label, fn] of items) { const b = document.createElement('button'); b.textContent = label; b.onclick = e => { e.stopPropagation(); closeMenu(); fn(); }; menu.append(b); }
        document.body.append(menu);
        const r = menu.getBoundingClientRect();
        menu.style.left = `${Math.max(8, Math.min(innerWidth - r.width - 8, x))}px`;
        menu.style.top = `${Math.max(8, Math.min(innerHeight - r.height - 8, y))}px`;
    }
    // A player tapped (their nameplate): invite, whisper.
    function playerMenu(id, name, x, y) {
        const inMine = party?.members.some(m => m.id === id);
        const items = [];
        if (!inMine && (!party || (leader() && party.members.length < 4))) items.push(['Invite to party', () => emit('party:invite', { to: id })]);
        items.push(['Whisper', () => openChatWith(`/w ${name} `)], ...more(id, name));
        openMenu(name, items, x, y);
    }
    function rowMenu(m, x, y) {
        if (m.id === myId()) { openMenu('You', [['Party chat', () => openChatWith('/p ')], ['Leave the party', () => emit('party:leave')]], x, y); return; }
        const items = [['Whisper', () => openChatWith(`/w ${m.name} `)], ['Party chat', () => openChatWith('/p ')], ...(here(m) != null && here(m) < 20 ? more(m.id, m.name) : [])];
        if (leader()) items.push(['Make leader', () => emit('party:lead', { id: m.id })], ['Remove from the party', () => emit('party:kick', { id: m.id })]);
        openMenu(m.name, items, x, y);
    }
    function draw() {
        frame.style.display = party ? 'block' : 'none';
        frame.replaceChildren();
        document.body.classList.toggle('in-party', !!party);
        if (!party) return;
        for (const m of party.members) {
            const row = document.createElement('div'); row.className = `row${m.id === myId() ? ' me' : ''}${m.dead ? ' dead' : ''}`;
            const n = document.createElement('span'); n.className = 'n'; n.textContent = `${m.id === party.leader ? '★ ' : ''}${m.name} · ${m.level}`;
            const w = document.createElement('span'); w.className = 'w';
            if (m.id !== myId()) { const d = m.away ? null : here(m); w.textContent = m.away ? 'away' : m.dead ? 'fallen' : d == null ? mapName(m.map) : `${Math.round(d)} m`; }
            const hp = document.createElement('div'); hp.className = 'hp'; const b = document.createElement('b'); b.style.width = `${Math.round((m.hp ?? 1) * 100)}%`; hp.append(b);
            row.append(w, n, hp);
            row.onclick = e => { e.stopPropagation(); rowMenu(m, e.clientX + 8, e.clientY); };
            frame.append(row);
        }
        document.body.style.setProperty('--party-h', `${frame.offsetHeight}px`);
    }
    // A question to answer (an invitation, a shared quest): two buttons; unanswered after 30 s = no.
    function ask(text, yesLabel, answer) {
        invite?.remove();
        invite = document.createElement('div'); invite.id = 'partyInvite';
        const t = document.createElement('div'); t.className = 't'; t.textContent = text;
        const bs = document.createElement('div'); bs.className = 'bs';
        const mine = invite, done = yes => { if (invite === mine) { invite.remove(); invite = null; } answer(yes); };
        for (const [label, yes] of [[yesLabel, true], ['Decline', false]]) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => done(yes); bs.append(b); }
        invite.append(t, bs); document.body.append(invite);
        setTimeout(() => { if (invite === mine) done(false); }, 30000);
    }
    const invited = ({ from, name, level }) => ask(`${name} (level ${level}) invites you to their party.`, 'Join', yes => emit('party:answer', { from, yes }));
    // A line typed in the chat: "/p text" → the party, "/w Name text" → a whisper (the longest known name that fits).
    function route(text, names) {
        if (/^\/p\s/i.test(text)) return { to: 'party', text: text.slice(3).trim() };
        if (/^\/w\s/i.test(text)) {
            const rest = text.slice(3).trim(), low = rest.toLowerCase();
            const name = [...names, ...(party?.members.map(m => m.name) ?? [])].sort((a, b) => b.length - a.length).find(n => low.startsWith(`${n.toLowerCase()} `));
            if (name) return { to: name, text: rest.slice(name.length).trim() };
            const sp = rest.indexOf(' ');
            return sp > 0 ? { to: rest.slice(0, sp), text: rest.slice(sp + 1).trim() } : null;
        }
        return { text };
    }
    return {
        get party() { return party; },
        set(st) { party = st; draw(); },
        refresh: draw,
        invited, ask, playerMenu, route,
        clear() { party = null; draw(); invite?.remove(); invite = null; closeMenu(); },
        member: id => !!party?.members.some(m => m.id === id && id !== myId()),
    };
}
