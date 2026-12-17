// Trading between two players (0.67 M5) — the window. The server runs the exchange (server/index.js trade:*): both
// put goods and gold on the table and accept; then each game sets its own side aside (escrow) and says so; only when
// both have does the server hand each the other's side. Cancelled or failed: what was set aside comes back.
import { items as itemRules } from '@rules';
const { ITEMS } = itemRules;

export function createTradeUi({ emit, stats, say, onDone }) {
    const css = document.createElement('style');
    css.textContent = `
#trade { position: fixed; inset: 0; z-index: 28; display: none; align-items: center; justify-content: center; background: #0007; }
#trade.open { display: flex; }
#trade .w { width: min(720px, 94vw); max-height: 88vh; overflow: auto; background: #14111cf2; border: 1px solid #f3d88b88; border-radius: 12px; padding: 12px 14px; font: calc(15px * var(--ui, 1)) Georgia, serif; color: #eee6d2; box-shadow: 0 8px 30px #000c; }
#trade h3 { margin: 0 0 8px; color: #f3d88b; font-weight: normal; }
#trade .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
#trade .col { background: #0b0a10; border: 1px solid #f3d88b33; border-radius: 8px; padding: 8px; min-height: 120px; }
#trade .col.ok { border-color: #7ad07a; box-shadow: 0 0 0 1px #7ad07a66; }
#trade .lbl { color: #b9a77a; font-size: 0.9em; margin-bottom: 4px; }
#trade .it { padding: 5px 8px; margin: 2px 0; border-radius: 6px; background: #1e1a28; cursor: pointer; }
#trade .it.ro { cursor: default; }
#trade .gold { margin-top: 6px; color: #f3d88b; }
#trade .gold input { width: 90px; font: inherit; color: #f3d88b; background: #0b0a10; border: 1px solid #f3d88b55; border-radius: 6px; padding: 3px 6px; }
#trade .bag { margin-top: 10px; max-height: 190px; overflow: auto; border-top: 1px solid #f3d88b33; padding-top: 6px; }
#trade .bs { display: flex; gap: 8px; margin-top: 10px; }
#trade button { flex: 1; padding: 10px; font: inherit; color: #eee6d2; background: #0b0a10; border: 1px solid #f3d88b55; border-radius: 8px; cursor: pointer; }
#trade button.go { border-color: #7ad07a; } #trade .st { margin-top: 6px; color: #9fd0ff; font-style: italic; min-height: 1.2em; }`;
    document.head.append(css);
    const root = document.createElement('div'); root.id = 'trade'; document.body.append(root);
    const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    const nameOf = id => ITEMS[id]?.name ?? id;
    let T = null;   // { id, with, mine: { items, gold }, theirs, lockMine, lockTheirs, phase }
    let escrow = null;   // { trade, items, gold } set aside, given back if the trade fails

    const send = () => emit('trade:offer', { trade: T.id, items: T.mine.items, gold: T.mine.gold });
    function draw() {
        root.classList.toggle('open', !!T);
        root.replaceChildren();
        if (!T) return;
        const w = el('div', 'w'); w.append(el('h3', null, `Trade with ${T.with}`));
        const cols = el('div', 'cols');
        const mine = el('div', `col${T.lockMine ? ' ok' : ''}`), theirs = el('div', `col${T.lockTheirs ? ' ok' : ''}`);
        mine.append(el('div', 'lbl', `You give${T.lockMine ? ' — accepted' : ''}`));
        T.mine.items.forEach(([id, n], k) => {
            const it = el('div', 'it', `${nameOf(id)}${n > 1 ? ` ×${n}` : ''}`); it.title = 'Take it back';
            it.onclick = () => { if (T.phase !== 'open') return; if (n > 1) T.mine.items[k][1]--; else T.mine.items.splice(k, 1); send(); };
            mine.append(it);
        });
        const g = el('div', 'gold', 'Gold '), gi = el('input'); gi.type = 'number'; gi.min = 0; gi.max = stats.gold; gi.value = T.mine.gold;
        gi.onchange = () => { T.mine.gold = Math.max(0, Math.min(stats.gold, Math.floor(+gi.value || 0))); send(); };
        g.append(gi, document.createTextNode(` of ${stats.gold}`)); mine.append(g);
        theirs.append(el('div', 'lbl', `${T.with} gives${T.lockTheirs ? ' — accepted' : ''}`));
        for (const [id, n] of T.theirs.items) theirs.append(el('div', 'it ro', `${nameOf(id)}${n > 1 ? ` ×${n}` : ''}`));
        theirs.append(el('div', 'gold', `Gold ${T.theirs.gold}`));
        cols.append(mine, theirs); w.append(cols);
        // Your satchel: tap to put one on the table (what you wear is not in it).
        const bag = el('div', 'bag'); bag.append(el('div', 'lbl', 'Your satchel — tap to offer'));
        const offered = id => T.mine.items.find(e => e[0] === id)?.[1] ?? 0;
        for (const s of stats.inventory) {
            const left = stats.countItem(s.id) - offered(s.id);
            if (left <= 0 || bag.querySelector(`[data-id="${s.id}"]`)) continue;
            const it = el('div', 'it', `${nameOf(s.id)}${left > 1 ? ` ×${left}` : ''}`); it.dataset.id = s.id;
            it.onclick = () => { if (T.phase !== 'open' || T.mine.items.length >= 12 && !offered(s.id)) return; const e = T.mine.items.find(x => x[0] === s.id); if (e) e[1]++; else T.mine.items.push([s.id, 1]); send(); };
            bag.append(it);
        }
        w.append(bag);
        const bs = el('div', 'bs');
        const ok = el('button', 'go', T.lockMine ? 'Waiting for them…' : 'Accept'); ok.onclick = () => { if (!T.lockMine && T.phase === 'open') emit('trade:lock', { trade: T.id }); };
        const no = el('button', null, 'Cancel'); no.onclick = () => emit('trade:cancel', { trade: T.id });
        bs.append(ok, no); w.append(bs, el('div', 'st', T.phase === 'prepare' ? 'Exchanging…' : 'Both must accept. Any change takes the acceptances back.'));
        root.append(w);
    }
    // The table changed (theirs, or ours as the server has it).
    function state(st) {
        if (!T || st.trade !== T.id) return;
        Object.assign(T, { mine: st.mine, theirs: st.theirs, lockMine: st.lockMine, lockTheirs: st.lockTheirs, phase: st.phase });
        draw();
    }
    // Both accepted: set our side aside if we still have it, and room for theirs.
    function prepare({ trade, give, get }) {
        if (!T || trade !== T.id) return;
        const why = (() => {
            for (const [id, n] of give.items) if (stats.countItem(id) < n) return `no longer has ${nameOf(id)}`;
            if (stats.gold < give.gold) return 'not enough gold';
            const slots = get.items.filter(([id]) => !ITEMS[id]?.stackable || !stats.countItem(id)).reduce((s, [id, n]) => s + (ITEMS[id]?.stackable ? 1 : n), 0);
            const freed = give.items.reduce((s, [id, n]) => s + (ITEMS[id]?.stackable ? (stats.countItem(id) === n ? 1 : 0) : n), 0);
            if (stats.inventory.length - freed + slots > stats.getSatchelCapacity()) return 'satchel full';
            return null;
        })();
        if (why) { emit('trade:fail', { trade, why }); return; }
        for (const [id, n] of give.items) stats.consumeItem(id, n);
        stats.gold -= give.gold;
        escrow = { trade, items: give.items, gold: give.gold };
        emit('trade:ready', { trade });
    }
    function complete(g) {   // the other side's goods (also goods owed from a trade that never reached us)
        for (const [id, n] of g.items) { if (ITEMS[id]?.stackable) stats.addItem(id, n); else for (let k = 0; k < n; k++) stats.addItem(id, 1); }
        stats.gold += g.gold;
        emit('trade:received', { trade: g.trade });
        if (escrow?.trade === g.trade) escrow = null;
        const got = [...g.items.map(([id, n]) => `${nameOf(id)}${n > 1 ? ` ×${n}` : ''}`), ...(g.gold ? [`${g.gold} gold`] : [])];
        say(`Trade with ${g.from ?? 'them'} done${got.length ? ` — you get ${got.join(', ')}` : ''}.`, null, true);
        if (T?.id === g.trade) { T = null; draw(); }
        onDone?.();
    }
    function abort({ trade, why }) {
        if (escrow?.trade === trade) {   // give back what was set aside
            for (const [id, n] of escrow.items) { if (ITEMS[id]?.stackable) stats.addItem(id, n); else for (let k = 0; k < n; k++) stats.addItem(id, 1); }
            stats.gold += escrow.gold; escrow = null;
        }
        say(`The trade is off (${why}).`, null, true);
        if (T?.id === trade) { T = null; draw(); }
    }
    return {
        open({ trade, with: name }) { T = { id: trade, with: name, mine: { items: [], gold: 0 }, theirs: { items: [], gold: 0 }, lockMine: false, lockTheirs: false, phase: 'open' }; draw(); },
        state, prepare, complete, abort,
        get isOpen() { return !!T; },
        clear() { if (escrow) abort({ trade: escrow.trade, why: 'connection lost' }); T = null; draw(); },
    };
}
