// The loot roll (0.67 M3): a creature fought by several players drops once, and each item is rolled for
// (server/index.js startRoll). This window shows the items with Need / Greed / Pass and a countdown; an item left
// unanswered is passed. Need beats Greed; the higher roll wins; an item nobody wants is lost.
import { items as itemRules } from '@rules';
const { ITEMS } = itemRules;

export function createLootRoll({ emit, say }) {
    const css = document.createElement('style');
    css.textContent = `
#lootRoll { position: fixed; right: 18px; bottom: 210px; z-index: 25; display: flex; flex-direction: column; gap: 6px; font: calc(14px * var(--ui, 1)) Georgia, serif; color: #eee6d2; }
body.touch-mode #lootRoll { right: auto; left: 50%; transform: translateX(-50%); bottom: auto; top: 54px; }   /* (the phone: clear of the action buttons) */
body.touch-mode #lootRoll .it { min-width: 260px; padding: 5px 8px; }
#lootRoll .it { background: #14111ce8; border: 1px solid #f3d88b66; border-radius: 9px; padding: 7px 9px; min-width: 230px; box-shadow: 0 4px 14px #000a; }
#lootRoll .nm { margin-bottom: 6px; } #lootRoll .nm i { font-style: normal; color: #9a917c; font-size: 0.85em; float: right; }
#lootRoll .bs { display: flex; gap: 5px; }
#lootRoll button { flex: 1; padding: 8px 4px; font: inherit; color: #eee6d2; background: #0b0a10; border: 1px solid #f3d88b44; border-radius: 6px; cursor: pointer; }
#lootRoll button.need { border-color: #e0a040aa; } #lootRoll button:hover { border-color: #f3d88b; }
#lootRoll .tm { height: 3px; margin-top: 6px; background: #f3d88b; border-radius: 2px; transition: width linear; }`;
    document.head.append(css);
    const box = document.createElement('div'); box.id = 'lootRoll'; document.body.append(box);
    const colour = id => `#${(ITEMS[id]?.color ?? 0xffffff).toString(16).padStart(6, '0')}`;
    const nameOf = id => ITEMS[id]?.name ?? id;

    function roll({ roll, items, secs, with: names }) {
        say(`Loot to roll for, with ${names.join(', ')}.`, null, true);
        items.forEach((id, idx) => {
            const it = document.createElement('div'); it.className = 'it';
            const nm = document.createElement('div'); nm.className = 'nm';
            const t = document.createElement('span'); t.textContent = nameOf(id); t.style.color = colour(id);
            const r = document.createElement('i'); r.textContent = ITEMS[id]?.rarity ?? '';
            nm.append(r, t);
            const bs = document.createElement('div'); bs.className = 'bs';
            const done = c => { emit('loot:choice', { roll, idx, c }); it.remove(); };
            for (const [label, c] of [['Need', 'need'], ['Greed', 'greed'], ['Pass', 'pass']]) {
                const b = document.createElement('button'); b.textContent = label; b.className = c; b.onclick = e => { e.stopPropagation(); done(c); }; bs.append(b);
            }
            const tm = document.createElement('div'); tm.className = 'tm'; tm.style.width = '100%';
            it.append(nm, bs, tm); box.append(it);
            requestAnimationFrame(() => { tm.style.transitionDuration = `${secs}s`; tm.style.width = '0%'; });
            setTimeout(() => { if (it.isConnected) done('pass'); }, secs * 1000);
        });
    }
    function result({ item, winner, how, n, mine }) {
        say(winner ? `${mine ? 'You win' : `${winner} wins`} ${nameOf(item)} (${how} ${n}).` : `Nobody took ${nameOf(item)}.`, null, true);
    }
    return { roll, result, clear() { box.replaceChildren(); } };
}
