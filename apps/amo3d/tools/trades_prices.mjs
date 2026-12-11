// 0.63 "Trades" T3: what made things are worth. A result sells for its ingredients' worth (their sell prices) times a
// margin for the effort, so cooking, brewing and crafting pay in coin, not only in their effects.
//   node tools/trades_prices.mjs            → the proposal (old → new, per item; shop prices raised, if any)
//   node tools/trades_prices.mjs --apply    → written into packages/rules/src/data/items.js
//   --shops: also raise the shop prices that keep crafting at a loss (done once, 0.63 — not on every run)
// Rules:
// - a sell price only goes up (a made thing already worth more keeps its price);
// - an item several recipes make is valued by the cheapest; made ingredients first (arrows after sticks);
// - nothing sells for more than SHOP_CAP of the lowest price any shop asks for it (its favoured price), so no
//   buy-and-sell loop can appear; where that cap would keep crafting at a loss, the shop's price is raised so the
//   margin fits — at most ×2, so starter goods stay affordable.
import { readFileSync, writeFileSync } from 'node:fs';
import * as I from '../../../packages/rules/src/data/items.js';
import * as St from '../../../packages/rules/src/data/stations.js';
import * as C from '../../../packages/rules/src/data/craftingRecipes.js';
import * as E from '../../../packages/rules/src/data/economy.js';
import { isLocked } from '../../../packages/rules/src/data/recipeScrolls.js';

const MARGIN = { campfire: 1.3, hearth: 1.5, alchemy: 1.5, forge: 1.4 };
const RAISE_SHOPS = process.argv.includes('--shops');   /* one-off (0.63, done): raising again on every run would compound */
const RANK_UP = 0.1, SCROLL_UP = 0.2, SHOP_CAP = 0.6, SHOP_RAISE_MAX = 2;
/* staples whose shop price never moves (starter tools, basic ammo, potions, food): made for your own use, not profit;
   and junk that stays worth nothing (the shop sells ten arrows for 8 gold: any sale price would be a loop) */
const TOOLS = new Set(['iron_axe', 'iron_pickaxe', 'sickle', 'fishing_rod']);
const JUNK = new Set(['stick', 'basic_arrow', 'bolt', 'feather']);
const mayRaiseShop = id => { const d = ITEMS[id]; return !!d.slot && d.slot !== 'quiver' && !d.ammo && !TOOLS.has(id); };

const { ITEMS } = I;
const ing = r => r.ingredients ?? [r.input ?? []].flat().map(id => ({ id, qty: 1 }));
const recipes = [
    ...I.COOKING_RECIPES.map(r => ({ r, st: St.recipeStation(r) })),
    ...I.POTION_RECIPES.map(r => ({ r, st: St.recipeStation(r) })),
    ...C.CRAFTING_RECIPES.map(r => ({ r, st: { station: 'forge', rank: 1 } })),
].filter(x => ITEMS[x.r.output]);
const margin = ({ r, st }) => MARGIN[st?.station ?? 'campfire'] + RANK_UP * Math.max(0, (st?.rank ?? 1) - 1) + (isLocked(r.output) ? SCROLL_UP : 0);

/* every shop entry, with its lowest (favoured) unit price */
const shops = [I.MERCHANT_CATALOG, ...Object.values(I.CATALOGS)].flatMap(l => l.filter(e => typeof e !== 'string'));
const favouredUnit = (e, price = e.price) => Math.min(E.shopPrice({ ...e, price }, 'rural'), E.shopPrice({ ...e, price }, 'outskirt')) / (e.qty ?? 1);
const shopOf = id => shops.filter(e => e.id === id);

const sell = Object.fromEntries(Object.entries(ITEMS).map(([id, d]) => [id, d.sellPrice ?? 0]));
const shopPrice = new Map(shops.map(e => [e, e.price]));   /* entry → (raised) price */
const why = {};
for (let pass = 0; pass < 6; pass++) {
    const best = {};
    for (const x of recipes) {
        const worth = ing(x.r).reduce((s, i) => s + sell[i.id] * i.qty, 0) / (x.r.makes ?? 1);
        const want = Math.ceil(worth * margin(x));
        if (!best[x.r.output] || want < best[x.r.output].want) best[x.r.output] = { want, worth, m: margin(x), st: x.st?.station ?? 'campfire' };
    }
    for (const [id, b] of Object.entries(best)) {
        if (JUNK.has(id)) continue;
        const old = ITEMS[id].sellPrice ?? 0;
        let v = Math.max(old, b.want);
        for (const e of shopOf(id)) {
            const cap = favouredUnit(e, shopPrice.get(e)) * SHOP_CAP;
            if (v > cap && RAISE_SHOPS && mayRaiseShop(id)) {   /* the shop sells it too cheaply for the margin: raise it, within reason */
                const need = Math.ceil(e.price * v / cap);
                shopPrice.set(e, Math.max(shopPrice.get(e), Math.min(e.price * SHOP_RAISE_MAX, need)));
            }
            v = Math.min(v, Math.floor(favouredUnit(e, shopPrice.get(e)) * SHOP_CAP));
        }
        sell[id] = Math.max(v, Math.min(old, v === old ? old : v));
        if (sell[id] < old) sell[id] = old;   /* never down */
        why[id] = b;
    }
}

const changes = Object.keys(why).filter(id => sell[id] !== (ITEMS[id].sellPrice ?? 0)).sort((a, b) => why[a].st.localeCompare(why[b].st) || a.localeCompare(b));
for (const id of changes) {
    const b = why[id], r = sell[id] / Math.max(1e-9, b.worth);
    console.log(`${b.st.padEnd(8)} ${ITEMS[id].name.padEnd(28)} ${String(ITEMS[id].sellPrice ?? 0).padStart(4)} → ${String(sell[id]).padStart(4)}   ingredients ${b.worth.toFixed(1)} → ×${r.toFixed(2)}${r < 1 ? '  (still a loss: a shop caps it)' : ''}`);
}
const raised = shops.filter(e => shopPrice.get(e) !== e.price);
if (raised.length) console.log('\nShop prices raised:');
for (const e of raised) console.log(`  ${ITEMS[e.id].name.padEnd(28)} ${e.price} → ${shopPrice.get(e)}`);
console.log(`\n${changes.length} sell prices raised · ${raised.length} shop prices raised`);

if (process.argv.includes('--apply')) {
    const file = new URL('../../../packages/rules/src/data/items.js', import.meta.url);
    let s = readFileSync(file, 'utf8');
    for (const id of changes) {
        const re = new RegExp(`(\\n    ${id}: \\{[\\s\\S]*?sellPrice: )(\\d+)`);
        if (!re.test(s)) { console.error('not found:', id); process.exit(1); }
        s = s.replace(re, `$1${sell[id]}`);
    }
    const done = new Set();
    for (const e of raised) {
        if (done.has(e.id + '|' + e.price)) continue; done.add(e.id + '|' + e.price);   /* (one item in two shops: replaced once, everywhere) */
        const re = new RegExp(`(\\{ id: '${e.id}',\\s+price: )${e.price}(,)`, 'g');
        const n = (s.match(re) ?? []).length;
        if (!n) { console.error('shop entry not found:', e.id); process.exit(1); }
        s = s.replace(re, `$1${shopPrice.get(e)}$2`);
    }
    writeFileSync(file, s);
    console.log('written into items.js');
}
