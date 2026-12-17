import { sfx } from '../engine/sfx.js';
// Shops — amo's ShopScene rules: a merchant's catalogue (items.js MERCHANT_CATALOG or CATALOGS[npc.catalog]),
// filtered as amo does (unknown items, recipes already known, spells/manuals already learned, rank-gated
// entries); prices in gold (glint merged into it, 0.63), the map's bias toward mundane or arcane goods (economy.shopPrice);
// selling pays the item's sellPrice, and the last ten sales can be bought back.
// Merchants sell only while working (amo: "Closed — come back in the morning").
// The counter works like a real trade: tap wares, things in your satchel or the buy-back shelf to put them in the
// basket (tap again for more, − / + on the ledger), read the totals and your purse after the trade, then confirm.
// Selling pays for buying in the same trade.
import '@fontsource/im-fell-english/400.css';
import { items as itemRules, economy as E, stations as St, weapons as weaponRules, tradeSkills as T } from '@rules';
import { itemIconSVG, kindOf } from './itemIcons.js';

const { ITEMS, MERCHANT_CATALOG, CATALOGS, alreadyLearned } = itemRules;
const CUR = { gold: { name: 'gold', mark: '◉', color: '#d8a030' } };   /* one coin (glint merged into gold, 0.63) */

import { priceK } from './outsider.js';
export function createShop({ stats, hud, save }) {
    const buyPrice = e => Math.ceil(E.shopPrice(e, bias) * priceK());   // (an Outlander pays more: game/outsider.js)
    const css = document.createElement('style');
    css.textContent = `
#shop { position: fixed; inset: 0; z-index: 9; display: none; place-items: center; background: #05060ac8; font-family: 'IM Fell English', Georgia, serif; color: #f1e4c8; }
#shop.open { display: grid; }
#shop .counter { position: relative; display: grid; grid-template-rows: auto 1fr; width: min(920px, 96vw); height: min(560px, calc(100vh - 20px)); box-sizing: border-box; padding: 10px 12px 12px;
  border-radius: 14px; background: radial-gradient(ellipse at 30% 20%, #4e3220, #34200f 60%, #22130a); box-shadow: 0 12px 40px #000c, inset 0 0 0 2px #24140a, inset 0 0 0 4px #8a5a3288; }
#shop .head { display: flex; align-items: center; gap: 8px; padding: 0 44px 6px 4px; flex-wrap: wrap; }
#shop h2 { margin: 0 6px 0 0; font-weight: normal; font-size: calc(20px * var(--ui, 1)); color: #f3d88b; }
#shop .chip { display: inline-flex; align-items: center; gap: 5px; font: calc(13px * var(--ui, 1)) Georgia, serif; padding: 2px 8px; border-radius: 10px; background: #0004; border: 1px solid #c8965a44; }
#shop .coin { width: 10px; height: 10px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #fff2b0, #d8a030 60%, #8a5a10); }
#shop .close { position: absolute; right: 8px; top: 6px; width: 34px; height: 34px; border-radius: 50%; border: 0; cursor: pointer; color: #f4d8b0; font: bold 14px Georgia, serif; z-index: 2;
  background: radial-gradient(circle at 40% 35%, #b8342a, #6a1410); box-shadow: 0 2px 6px #000a; }
#shop .cols { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) minmax(240px, 280px); gap: 10px; min-height: 0; }
#shop .col { min-height: 0; overflow: auto; touch-action: pan-y; scrollbar-width: thin; scrollbar-color: #c8965a66 transparent; padding: 3px; }
#shop .side { display: flex; flex-direction: column; gap: 8px; overflow: hidden; }
#shop h3 { margin: 0 0 5px; font-weight: normal; font-style: italic; font-size: calc(14px * var(--ui, 1)); color: #d8b878; }
#shop h3 + .grid { margin-bottom: 10px; }
#shop .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(44px * var(--ui, 1)), 1fr)); gap: 6px 5px; }
#shop .ware { position: relative; cursor: pointer; outline: none; border-radius: 6px; }
#shop .ware .iicon { width: 100%; aspect-ratio: 1; display: block; }
#shop .ware .p { display: block; text-align: center; font: calc(11.5px * var(--ui, 1)) Georgia, serif; color: #e8d8b8; margin-top: 1px; white-space: nowrap; overflow: hidden; }
#shop .ware .n { position: absolute; left: 3px; top: 1px; font: bold calc(11.5px * var(--ui, 1)) Georgia, serif; color: #fff4dc; text-shadow: 0 1px 2px #000, 0 0 3px #000; }
#shop .ware .in { position: absolute; right: -3px; top: -3px; min-width: 17px; height: 17px; padding: 0 3px; box-sizing: border-box; border-radius: 9px; background: #b8301a; color: #fff4dc; font: bold 11px Georgia, serif; display: grid; place-items: center; box-shadow: 0 0 0 2px #24140a; }
#shop .ware .up { position: absolute; right: 2px; bottom: 15px; font: bold 12px Georgia, serif; color: #8ae86a; text-shadow: 0 1px 2px #000, 0 0 3px #000; }
#shop .ware.poor .iicon { opacity: .4; }
#shop .ware.sel .iicon, #shop .ware:hover .iicon { box-shadow: 0 0 0 2px #f3d88b, 0 0 10px #f3d88b77; border-radius: 4px; }
#shop .none { font-style: italic; font-size: calc(14px * var(--ui, 1)); color: #c8b08a; }
#shop .paper { border-radius: 9px; padding: 8px 10px; background: radial-gradient(ellipse at 50% 30%, #f4e8cc, #e4d0a4 80%, #d6be8c); color: #2e2010; box-shadow: inset 0 0 14px #8a6a3a55; }
#shop .look { flex: 0 1 auto; max-height: 55%; overflow: auto; scrollbar-width: thin; }
#shop .look .top { display: flex; gap: 8px; align-items: center; }
#shop .look .big { width: calc(44px * var(--ui, 1)); height: calc(44px * var(--ui, 1)); flex: none; } #shop .look .big .iicon { width: 100%; height: 100%; }
#shop .look .name { font-size: calc(17px * var(--ui, 1)); line-height: 1.05; }
#shop .look .kind { font-style: italic; font-size: calc(12.5px * var(--ui, 1)); color: #6a4a2a; }
#shop .look .desc { font-style: italic; font-size: calc(13.5px * var(--ui, 1)); line-height: 1.12; margin: 5px 0 4px; color: #3a2a1a; }
#shop .look .row { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; margin: 3px 0; font-size: calc(12.5px * var(--ui, 1)); }
#shop .look .st { font: calc(12px * var(--ui, 1)) Georgia, serif; padding: 0 6px; border-radius: 8px; background: #3a2a1a14; border: 1px solid #6a4a2a44; }
#shop .look .st.up { color: #24601a; background: #3a8a2a1c; border-color: #3a8a2a66; } #shop .look .st.down { color: #9a2a14; background: #b8301a14; border-color: #b8301a55; }
#shop .look .vs { font-style: italic; color: #6a4a2a; }
#shop .look .cost { font: calc(13px * var(--ui, 1)) Georgia, serif; color: #4a2a10; margin-top: 4px; }
#shop .look .hint { font-style: italic; font-size: calc(13.5px * var(--ui, 1)); color: #6a4a2a; }
#shop .ledger { flex: 1 1 0; min-height: 96px; overflow: auto; display: flex; flex-direction: column; scrollbar-width: thin; }
#shop .ledger h4 { margin: 2px 0 2px; font-weight: normal; font-style: italic; font-size: calc(13.5px * var(--ui, 1)); color: #6a3a1a; border-bottom: 1px solid #8a6a3a55; }
#shop .line { display: flex; align-items: center; gap: 4px; padding: 1px 0; font-size: calc(13px * var(--ui, 1)); }
#shop .line .nm { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#shop .line .amt { font-family: Georgia, serif; white-space: nowrap; font-size: calc(12.5px * var(--ui, 1)); }
#shop .step { width: 22px; height: 22px; border-radius: 5px; border: 1px solid #8a6a3a88; background: #fff8; color: #3a2010; font: bold 13px Georgia, serif; cursor: pointer; padding: 0; line-height: 1; }
#shop .qty { min-width: 1.3em; text-align: center; font: calc(12.5px * var(--ui, 1)) Georgia, serif; }
#shop .tot { margin-top: 5px; padding-top: 4px; border-top: 2px solid #8a6a3a66; font-size: calc(13px * var(--ui, 1)); }
#shop .tot .r { display: flex; justify-content: space-between; } #shop .tot .r.after { color: #3a1e0a; }
#shop .warn { font-style: italic; font-size: calc(13px * var(--ui, 1)); color: #a8301a; margin-top: 3px; }
#shop .acts { margin-top: auto; padding-top: 6px; display: flex; gap: 6px; position: sticky; bottom: -8px; padding-bottom: 2px; background: linear-gradient(transparent, #e0cca0 30%); }   /* Confirm always in reach */
#shop .ledger button.go { flex: 1; font: calc(15px * var(--ui, 1)) 'IM Fell English', Georgia, serif; padding: 7px 10px; border-radius: 7px; cursor: pointer; color: #fff0d0; border: 1px solid #4a1e0a; background: linear-gradient(#8a3a1a, #5a200c); }
#shop .ledger button.go[disabled] { opacity: .45; cursor: default; }
#shop .ledger button.ghost { font: calc(13px * var(--ui, 1)) 'IM Fell English', Georgia, serif; padding: 5px 8px; border-radius: 7px; cursor: pointer; color: #3a2010; background: #fff6; border: 1px solid #8a6a3a88; }
#shop .done { font-style: italic; font-size: calc(13.5px * var(--ui, 1)); color: #3a6a2a; }
@media (max-height: 500px) { #shop .counter { height: calc(100vh - 10px); } #shop .look .desc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; } }
@media (max-width: 760px) { #shop .cols { grid-template-columns: 1fr 1fr; } #shop .side { grid-column: 1 / -1; } #shop .col { overflow: visible; } #shop .counter { height: auto; max-height: calc(100vh - 12px); overflow: auto; } }`;
    document.head.append(css);
    const root = document.createElement('div');
    root.id = 'shop';
    document.body.append(root);
    root.addEventListener('click', e => { if (e.target === root) toggle(); });
    const buyback = [];
    let open = false, entries = [], title = '', bias = 'neutral', about = null, done = '';
    // The basket: wares to buy (catalogue entry id → packs), things to sell (item id → count), buy-backs (index set).
    const basket = { buy: new Map(), sell: new Map(), rebuy: new Set() };
    const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    const svg = html => { const s = document.createElement('span'); s.innerHTML = html; return s.firstChild; };   // our own generated SVG only
    const price = amount => `${amount} ${CUR.gold.mark}`;
    const owned = id => stats.inventory.filter(i => i.id === id).reduce((n, i) => n + (i.qty ?? 1), 0);

    let cat = null;   /* (Harvest: a specialist pays more for its own trade's work — tradeSkills.sellValue) */
    const pays = id => T.sellValue(id, ITEMS[id]?.sellPrice ?? 0, cat);
    const specialty = id => T.isSpecialty(id, cat);   /* (here, not in render: render's own T and cat shadow these) */
    const catalog = () => {
        const known = new Set(stats.knownRecipes ?? []);
        return entries.filter(e => ITEMS[e.id]
            && !(e.id.startsWith('recipe_') && known.has(e.id.slice('recipe_'.length)))
            && !alreadyLearned(e.id, stats)
            && (!e.requires || T.rankOfLevel(T.tradeLevel(stats, e.requires.kind)) >= e.requires.rank));   /* (the old ranks read from the trade level, 0.63) */
    };
    const entryKey = e => `${e.id}|${e.qty ?? 1}|${e.currency}`;

    // ---- totals: what the trade costs and pays, per currency, and the purse after it ----
    function totals() {
        const cost = { gold: 0 }, gain = { gold: 0 };
        const cat = new Map(catalog().map(e => [entryKey(e), e]));
        for (const [k, n] of basket.buy) { const e = cat.get(k); if (e) cost.gold += buyPrice(e) * n; }
        for (const i of basket.rebuy) { const s = buyback[i]; if (s) cost.gold += s.price; }
        for (const [id, n] of basket.sell) gain.gold += pays(id) * n;
        const after = { gold: (stats.gold ?? 0) + gain.gold - cost.gold };
        // Room: new stacks the purchases need, against the room left after the sales.
        let need = 0;
        for (const [k, n] of basket.buy) { const e = cat.get(k); if (!e) continue; const def = ITEMS[e.id]; need += def?.stackable && owned(e.id) > 0 ? 0 : def?.stackable ? 1 : n * (e.qty ?? 1); }
        for (const i of basket.rebuy) { const s = buyback[i]; if (s) need += ITEMS[s.id]?.stackable && owned(s.id) ? 0 : 1; }
        let freed = 0; for (const [id, n] of basket.sell) if (n >= owned(id)) freed += stats.inventory.filter(i => i.id === id).length;
        const room = stats.getSatchelCapacity() - stats.inventory.length + freed;
        return { cost, gain, after, need, room, empty: !basket.buy.size && !basket.sell.size && !basket.rebuy.size };
    }

    // ---- the trade ----
    function confirm() {
        const T = totals();
        if (T.empty || T.after.gold < 0) return;
        const cat = new Map(catalog().map(e => [entryKey(e), e])), bought = [], sold = [], failed = [];
        for (const [id, n] of basket.sell) {   // sales first: they pay for the rest and free room
            const def = ITEMS[id], k = Math.min(n, owned(id));
            for (let i = 0; i < k; i++) { stats.removeItem(id, 1); stats.gold = (stats.gold ?? 0) + pays(id); E.recordSale(buyback, { id, price: pays(id), currency: 'gold' }); }
            if (k) sold.push(`${def.name}${k > 1 ? ` ×${k}` : ''}`);
        }
        for (const [key, n] of basket.buy) {
            const e = cat.get(key); if (!e) continue;
            const cost = buyPrice(e);
            let got = 0;
            for (let i = 0; i < n; i++) {
                if ((stats.gold ?? 0) < cost || !stats.addItem(e.id, e.qty ?? 1)) { failed.push(ITEMS[e.id].name); break; }
                stats.gold -= cost; got++;
            }
            if (got) bought.push(`${ITEMS[e.id].name}${got * (e.qty ?? 1) > 1 ? ` ×${got * (e.qty ?? 1)}` : ''}`);
        }
        for (const i of [...basket.rebuy].sort((a, b) => b - a)) {   // from the end, so indexes stay true
            const s = buyback[i]; if (!s) continue;
            if ((stats.gold ?? 0) < s.price || !stats.addItem(s.id)) { failed.push(ITEMS[s.id]?.name ?? s.id); continue; }
            stats.gold -= s.price; buyback.splice(i, 1); bought.push(ITEMS[s.id]?.name ?? s.id);
        }
        basket.buy.clear(); basket.sell.clear(); basket.rebuy.clear();
        sfx.coin();
        done = [bought.length && `Bought ${bought.join(', ')}.`, sold.length && `Sold ${sold.join(', ')}.`, failed.length && `No room or coin for ${failed.join(', ')}.`].filter(Boolean).join(' ');
        hud.message(failed.length ? 'Trade done — not everything fit' : 'Trade done');
        save?.();
        render();
    }

    // ---- what you look at: the item under the pointer, the pad's ring or the last tap, and how it compares with
    // what you wear (2026-12-06, the user: "I want to see what is the item I'm highlighting, for equipable I need
    // possible compare") ----
    const STAT = { strength: 'STR', intelligence: 'INT', stamina: 'STA', agility: 'AGI', maxHealth: 'Health', maxMana: 'Mana', defense: 'Defence', speed: 'Speed' };
    const { WEAPON_TYPES, typeOf } = weaponRules;
    function wornSlots(def) {   // where it would go, and so what it would replace
        if (!def?.slot) return [];
        if (def.slot === 'shoulders') return def.both ? ['shoulderL', 'shoulderR'] : ['shoulderL', 'shoulderR'];
        if (def.slot === 'arms') return ['armL', 'armR'];
        if (def.slot === 'accessory') { const own = { neck: ['neck'], waist: ['waist'], wrist: ['wristL', 'wristR'], ring: ['ring1', 'ring2'] }[def.wearSlot]; return own ?? ['accessory1', 'accessory2']; }
        if (def.slot === 'weapon') { const h = WEAPON_TYPES[typeOf(def)]?.hands; return h === 'off' ? ['offHand'] : h === 2 ? ['weapon'] : ['weapon', 'offHand']; }
        return [def.slot];
    }
    // the numbers that matter: its stats, and for a weapon how hard and how fast it hits
    function numbers(def) {
        const n = { ...(def?.stats ?? {}) };
        if (def?.slot === 'weapon') { const W = WEAPON_TYPES[typeOf(def)]; if (W) { n.hits = Math.round(W.dmgMult * 100); n.swing = W.cooldown; } }
        return n;
    }
    const LABEL = { ...STAT, hits: 'hits %', swing: 'ms a swing' };
    const better = (k, d) => (k === 'swing' ? -d : d) > 0;
    function compareTo(def) {   // [{ name, deltas: [[key, delta]] }] per worn thing it would replace; [] when it is not worn
        const out = [], mine = numbers(def);
        for (const sl of wornSlots(def)) {
            const id = stats.equipment[sl], w = id && ITEMS[id];
            if (sl === 'offHand' && def.slot === 'weapon' && w && w.slot !== 'weapon' && WEAPON_TYPES[typeOf(def)]?.hands !== 'off') continue;   /* (a shield in the left hand: a sword is not its rival) */
            if (!w) { out.push({ name: null, slot: sl, deltas: Object.entries(mine).filter(([k, v]) => v && k !== 'swing' && k !== 'hits') }); continue; }
            const theirs = numbers(w), keys = new Set([...Object.keys(mine), ...Object.keys(theirs)]);
            out.push({ name: w.name, same: id === def.id, slot: sl, deltas: [...keys].map(k => [k, (mine[k] ?? 0) - (theirs[k] ?? 0)]).filter(([, d]) => d) });
        }
        return out;
    }
    const isUpgrade = def => compareTo(def).some(r => r.name && !r.same && r.deltas.length && r.deltas.every(([k, d]) => better(k, d)));   /* (▲: better in every way than something you wear — an empty place would mark everything) */
    let look = null, lookBox = null;
    function fillLook() {
        if (!lookBox) return;
        lookBox.textContent = '';
        const L = look ?? about;
        if (!L) { lookBox.append(el('div', 'hint', 'Point at anything to see what it is; tap it to put it in the basket. Nothing changes hands until you confirm.')); return; }
        const { def } = L, top = el('div', 'top'), big = el('div', 'big'), nm = el('div');
        big.append(svg(itemIconSVG(def)));
        const name = el('div', 'name', def.name); name.style.color = def.rarity && def.rarity !== 'common' ? { uncommon: '#2a7a1a', rare: '#1a5aa8', epic: '#7a2aa8', legendary: '#a8620a', unique: '#9a7a10' }[def.rarity] ?? '' : '#3a1e0a';
        nm.append(name, el('div', 'kind', kindOf(def)));
        top.append(big, nm); lookBox.append(top);
        if (def.description) lookBox.append(el('div', 'desc', def.description));
        const own = numbers(def);
        const mine = Object.entries(own).filter(([k, v]) => v && k !== 'hits' && k !== 'swing');
        if (def.slot === 'weapon' && own.hits) { const r = el('div', 'row'); r.append(el('span', 'st', `hits ${own.hits}%`), el('span', 'st', `${own.swing} ms a swing`)); for (const [k, v] of mine) r.append(el('span', 'st', `${v > 0 ? '+' : ''}${v} ${LABEL[k] ?? k}`)); lookBox.append(r); }
        else if (mine.length) { const r = el('div', 'row'); for (const [k, v] of mine) r.append(el('span', 'st', `${v > 0 ? '+' : ''}${v} ${LABEL[k] ?? k}`)); lookBox.append(r); }
        for (const c of compareTo(def)) {
            const r = el('div', 'row');
            if (c.same) { r.append(el('span', 'vs', 'You wear this one.')); lookBox.append(r); continue; }
            r.append(el('span', 'vs', c.name ? `vs ${c.name}:` : `${c.slot === 'offHand' ? 'In the empty left hand' : c.slot.startsWith('accessory') ? 'A free accessory place' : 'Nothing worn there'}:`));
            if (!c.deltas.length) r.append(el('span', 'st', 'no different'));
            for (const [k, d] of c.deltas) r.append(el('span', `st ${better(k, d) ? 'up' : 'down'}`, `${d > 0 ? '+' : '−'}${Math.abs(d)} ${LABEL[k] ?? k}`));
            lookBox.append(r);
        }
        lookBox.append(el('div', 'cost', `${L.text}${owned(def.id) ? ` · you have ${owned(def.id)}` : ''}`));
    }
    const show = info => { look = info; fillLook(); };

    // ---- the counter ----
    function tile(def, { key, priceText, count, inBasket, poor, onTap, info }) {
        const t = el('div', `ware${poor ? ' poor' : ''}${(look ?? about)?.key === key ? ' sel' : ''}`);
        t.append(svg(itemIconSVG(def)));
        if (count > 1) t.append(el('span', 'n', `${count}`));
        if (inBasket) t.append(el('span', 'in', `${inBasket}`));
        if (def.slot && isUpgrade(def)) t.append(el('span', 'up', '▲'));
        t.append(el('span', 'p', priceText));
        t.title = def.name; t.tabIndex = -1; t.dataset.k = key;
        // (the pad's ring focuses it — engine/padnav.js — and the pointer hovers it: either shows it on the ledger)
        t.onfocus = t.onmouseenter = () => { root.querySelectorAll('.ware.sel').forEach(e => e.classList.remove('sel')); t.classList.add('sel'); show(info); };
        t.addEventListener('navfocus', t.onfocus);
        t.onclick = () => { about = info; look = null; onTap(); };
        return t;
    }
    function render() {
        const fk = root.contains(document.activeElement) ? document.activeElement.dataset?.k : null;   // (the pad's place: kept through the redraw)
        root.textContent = ''; look = null;
        const C = el('div', 'counter');
        const close = el('button', 'close', '✕'); close.title = 'Close'; close.onclick = () => toggle();
        const head = el('div', 'head');
        head.append(el('h2', null, title));
        { const ch = el('span', 'chip'); ch.append(el('span', 'coin'), document.createTextNode(`${stats.gold ?? 0} gold`)); head.append(ch); }
        C.append(head);
        const cols = el('div', 'cols'), wares = el('div', 'col'), bag = el('div', 'col'), side = el('div', 'col side');
        // The merchant's wares.
        wares.append(el('h3', null, 'Their wares'));
        const g1 = el('div', 'grid');
        for (const e of catalog()) {
            const def = ITEMS[e.id], cost = buyPrice(e), k = entryKey(e);
            g1.append(tile(def, { key: k, priceText: price(cost, e.currency), count: e.qty ?? 1, inBasket: basket.buy.get(k), poor: (stats.gold ?? 0) < cost,
                info: { def, key: k, text: `Costs ${price(cost, e.currency)}${(e.qty ?? 1) > 1 ? ` for ${e.qty}` : ''}` },
                onTap: () => { basket.buy.set(k, (basket.buy.get(k) ?? 0) + 1); done = ''; render(); } }));
        }
        wares.append(g1);
        // Your satchel.
        bag.append(el('h3', null, 'Your satchel'));
        const g2 = el('div', 'grid'), seen = new Set();
        for (const it of stats.inventory) {
            const def = ITEMS[it.id];
            if (!def?.sellPrice || seen.has(it.id)) continue;
            seen.add(it.id);
            const have = owned(it.id), inB = basket.sell.get(it.id) ?? 0, k = `s|${it.id}`;
            g2.append(tile(def, { key: k, priceText: price(pays(it.id)), count: have, inBasket: inB, poor: inB >= have,
                info: { def, key: k, text: `They pay ${price(pays(it.id))} each${specialty(it.id) ? ' — their trade: a better price' : ''}` },
                onTap: () => { if (inB < have) basket.sell.set(it.id, inB + 1); done = ''; render(); } }));
        }
        bag.append(g2);
        if (!seen.size) bag.append(el('div', 'none', 'Nothing they would buy.'));
        if (buyback.length) {
            bag.append(el('h3', null, 'Buy back'));
            const g3 = el('div', 'grid');
            buyback.forEach((s, i) => { const def = ITEMS[s.id]; if (def) g3.append(tile(def, { key: `b|${i}`, priceText: price(s.price, s.currency), inBasket: basket.rebuy.has(i) ? 1 : 0, poor: (stats[s.currency] ?? 0) < s.price,
                info: { def, key: `b|${i}`, text: `Yours again for ${price(s.price, s.currency)}` },
                onTap: () => { basket.rebuy.has(i) ? basket.rebuy.delete(i) : basket.rebuy.add(i); done = ''; render(); } })); });
            bag.append(g3);
        }
        // The side: what you look at, then the basket, the totals and the purse after the trade.
        lookBox = el('div', 'paper look'); fillLook();
        const L = el('div', 'paper ledger');
        const cat = new Map(catalog().map(e => [entryKey(e), e]));
        const line = (name, n, amount, minus, plus) => {
            const r = el('div', 'line');
            const m = el('button', 'step', '−'); m.onclick = () => { minus(); render(); };
            const p = el('button', 'step', '+'); p.onclick = () => { plus(); render(); };
            r.append(m, el('span', 'qty', `${n}`), p, el('span', 'nm', name), el('span', 'amt', amount));
            return r;
        };
        if (basket.buy.size || basket.rebuy.size) {
            L.append(el('h4', null, 'Buying'));
            for (const [k, n] of basket.buy) { const e = cat.get(k); if (!e) continue; L.append(line(ITEMS[e.id].name + ((e.qty ?? 1) > 1 ? ` (×${e.qty})` : ''), n, `− ${price(buyPrice(e) * n, e.currency)}`,
                () => (n > 1 ? basket.buy.set(k, n - 1) : basket.buy.delete(k)), () => basket.buy.set(k, n + 1))); }
            for (const i of basket.rebuy) { const s = buyback[i]; if (s) L.append(line(`${ITEMS[s.id]?.name ?? s.id} (back)`, 1, `− ${price(s.price, s.currency)}`, () => basket.rebuy.delete(i), () => {})); }
        }
        if (basket.sell.size) {
            L.append(el('h4', null, 'Selling'));
            for (const [id, n] of basket.sell) L.append(line(ITEMS[id].name, n, `+ ${price(pays(id) * n)}`,
                () => (n > 1 ? basket.sell.set(id, n - 1) : basket.sell.delete(id)), () => basket.sell.set(id, Math.min(owned(id), n + 1))));
        }
        const T = totals();
        if (T.empty && !done) L.append(el('div', 'none', 'The basket is empty.'));
        if (!T.empty) {
            const tot = el('div', 'tot');
            if (T.cost.gold || T.gain.gold) {
                const net = T.gain.gold - T.cost.gold, r = el('div', 'r');
                r.append(el('span', null, `Gold${T.cost.gold ? ` −${T.cost.gold}` : ''}${T.gain.gold ? ` +${T.gain.gold}` : ''}`), el('span', null, `${net >= 0 ? '+' : '−'}${Math.abs(net)} ${CUR.gold.mark}`));
                const a = el('div', 'r after'); a.append(el('span', null, `Then you have`), el('span', null, `${T.after.gold} gold`));
                tot.append(r, a);
            }
            L.append(tot);
            if (T.after.gold < 0) L.append(el('div', 'warn', `Not enough gold — sell something, or take something out.`));
            else if (T.need > T.room) L.append(el('div', 'warn', `Room for ${Math.max(0, T.room)} more in the satchel — some may not fit.`));
        }
        if (done) L.append(el('div', 'done', done));
        const acts = el('div', 'acts');
        const go = el('button', 'go', 'Confirm the trade'); go.disabled = T.empty || T.after.gold < 0; go.onclick = confirm;
        acts.append(go);
        if (!T.empty) { const clr = el('button', 'ghost', 'Empty'); clr.title = 'Empty the basket'; clr.onclick = () => { basket.buy.clear(); basket.sell.clear(); basket.rebuy.clear(); render(); }; acts.append(clr); }
        L.append(acts);
        side.append(lookBox, L);
        cols.append(wares, bag, side);
        C.append(cols, close);
        root.append(C);
        if (fk) { const t = [...root.querySelectorAll('[data-k]')].find(e => e.dataset.k === fk); t?.focus({ preventScroll: true }); }
    }

    function openFor(npc, mapBias = 'neutral') {
        cat = npc.catalog ?? null;
        entries = CATALOGS[npc.catalog] ?? MERCHANT_CATALOG;
        title = npc.shopName ?? npc.name;
        bias = mapBias;
        about = null; done = '';
        basket.buy.clear(); basket.sell.clear(); basket.rebuy.clear();
        if (!open) toggle(); else render();
    }
    function toggle() {
        open = !open;
        root.classList.toggle('open', open);
        if (open) render(); else { basket.buy.clear(); basket.sell.clear(); basket.rebuy.clear(); save?.(); }   // walking away empties the basket
    }
    addEventListener('keydown', e => { if (open && e.code === 'Escape') toggle(); });
    return { openFor, toggle, get open() { return open; } };
}
