// 0.63 "Trades": the loop measured from the rules — what you gather, what you make from it, what it is worth.
//   node tools/trades_audit.mjs [--json out.json]
// Prints: every recipe's ingredients' worth vs the result's (sell prices), gathered things nothing uses, things made
// that nothing sells or uses, shop prices vs sell prices (buy-low/sell-high loops), items drawn with the unknown icon.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as I from '../../../packages/rules/src/data/items.js';
import * as C from '../../../packages/rules/src/data/craftingRecipes.js';
import * as G from '../../../packages/rules/src/data/gathering.js';
import * as St from '../../../packages/rules/src/data/stations.js';
import * as E from '../../../packages/rules/src/data/economy.js';
import * as TS from '../../../packages/rules/src/data/tradeSkills.js';
/* itemIcons.js imports '@rules' (a vite alias): its glyph names read from the source instead */
const GLYPHS = new Set([...readFileSync(new URL('../src/game/itemIcons.js', import.meta.url), 'utf8').matchAll(/^\s+([a-z0-9_]+)\s*:\s*\(k/gm)].map(m => m[1]));
const ICON_SRC = readFileSync(new URL('../src/game/itemIcons.js', import.meta.url), 'utf8');
for (const m of ICON_SRC.matchAll(/(itm_[a-z0-9_]+): G\.([a-z0-9_]+)/g)) if (GLYPHS.has(m[2])) GLYPHS.add(m[1]);   /* aliases */
const glyphKey = d => d.slot === 'weapon' || d.slot === 'offHand' || d.ammo || d.slot === 'quiver' ? 'gear' : GLYPHS.has(d.icon) ? d.icon : 'unknown';

const { ITEMS } = I;
const name = id => ITEMS[id]?.name ?? `?${id}`;
const sell = id => ITEMS[id]?.sellPrice ?? 0;
const cur = id => E.itemCurrency(id);
const ing = r => r.ingredients ?? [r.input ?? []].flat().map(id => ({ id, qty: 1 }));

/* every recipe, one list */
const recipes = [
    ...I.COOKING_RECIPES.map(r => ({ ...r, kind: St.recipeStation(r)?.station ?? 'campfire', group: 'cook' })),
    ...I.POTION_RECIPES.map(r => ({ ...r, kind: St.recipeStation(r)?.station ?? 'campfire', group: 'brew' })),
    ...C.CRAFTING_RECIPES.map(r => ({ ...r, kind: 'forge', group: 'craft' })),
    /* (enchantments are not items: no worth to compare — left out) */
];

/* where things come from */
const gathered = new Map();   /* item id → node pools */
for (const [pool, entries] of Object.entries(G.YIELD_TABLES)) for (const e of entries) gathered.set(e.id, [...(gathered.get(e.id) ?? []), pool]);
const shops = { merchant: I.MERCHANT_CATALOG, ...I.CATALOGS };
const sold = new Map();   /* item id → [{ shop, price, currency }] */
for (const [shop, list] of Object.entries(shops)) for (const e of list) { const id = typeof e === 'string' ? null : e.id; if (id) sold.set(id, [...(sold.get(id) ?? []), { shop, price: e.price, currency: e.currency, qty: e.qty ?? 1 }]); }
const made = new Map(recipes.map(r => [r.output, r]));
const usedIn = new Map();
for (const r of recipes) for (const x of ing(r)) usedIn.set(x.id, [...(usedIn.get(x.id) ?? []), r.output]);

/* drops: loot tables anywhere in the game's sources (rules + amo3d), by id mention */
const dropIds = new Set();
const walk = d => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (!/node_modules|\.out|history/.test(f)) walk(p); } else if (/\.(js|json)$/.test(f)) { const s = readFileSync(p, 'utf8'); for (const m of s.matchAll(/lootTable\s*:\s*\[([^\]]*)\]/g)) for (const k of m[1].matchAll(/id\s*:\s*'([a-z0-9_]+)'/g)) dropIds.add(k[1]); for (const m of s.matchAll(/"lootTable"\s*:\s*\[([^\]]*)\]/g)) for (const k of m[1].matchAll(/"id"\s*:\s*"([a-z0-9_]+)"/g)) dropIds.add(k[1]); } } };
walk(new URL('../../../packages/rules/src', import.meta.url).pathname);
walk(new URL('../src', import.meta.url).pathname);

const out = { recipes: [], deadGathered: [], deadMade: [], arbitrage: [], unknownIcons: [], noSource: [], unsellable: [] };

console.log('\n== Recipes: ingredients worth (sell) → result worth ==');
for (const r of recipes) {
    const worth = ing(r).reduce((s, x) => s + sell(x.id) * x.qty, 0), res = sell(r.output) * (r.makes ?? 1);
    const ratio = worth ? res / worth : Infinity;
    const flag = !ITEMS[r.output] ? 'NO ITEM' : res === 0 ? 'worth 0' : ratio < 1 ? 'LOSS' : ratio > 4 ? 'HUGE' : '';
    out.recipes.push({ output: r.output, group: r.group, kind: r.kind, worth, res, ratio: +ratio.toFixed(2), flag });
    if (flag) console.log(`  ${flag.padEnd(7)} ${r.group}/${r.kind.padEnd(8)} ${name(r.output).padEnd(28)} in ${String(worth).padStart(4)} → out ${String(res).padStart(4)}  (${ing(r).map(x => `${x.qty}×${x.id}`).join(' + ')})`);
}
const fine = out.recipes.filter(r => !r.flag).length;
console.log(`  (${fine} of ${out.recipes.length} recipes within 1×–4× their ingredients' worth)`);

console.log('\n== Gathered, but nothing uses it (only to sell) ==');
for (const [id, pools] of gathered) if (!usedIn.has(id)) { out.deadGathered.push(id); console.log(`  ${name(id).padEnd(24)} sells ${sell(id)} ${cur(id)}  from ${pools.join(', ')}`); }

console.log('\n== Made, but worth nothing and no use (no onUse, no slot, no recipe) ==');
for (const [id] of made) { const d = ITEMS[id]; if (d && !d.onUse && !d.slot && !d.ammo && !usedIn.has(id) && !d.effect && !d.heal && !d.buff) { out.deadMade.push(id); console.log(`  ${name(id)}`); } }

console.log('\n== Shops: bought for less than it sells for (an endless loop) ==');
for (const [id, list] of sold) for (const s of list) { const unit = s.price / s.qty, biased = E.shopPrice(s, s.currency === 'gold' ? 'rural' : 'outskirt') / s.qty;
    const pay = TS.sellValue(id, sell(id), s.shop);   /* (a specialist pays more for its own trade's work) */
    if (biased <= pay && pay > 0) { out.arbitrage.push({ id, ...s, sell: pay }); console.log(`  ${name(id).padEnd(24)} ${s.shop}: ${unit}${biased !== unit ? ` (${biased} favoured)` : ''} ${s.currency}, sells ${pay} ${cur(id)}`); } }

console.log('\n== Items drawn with the unknown icon ==');
for (const [id, d] of Object.entries(ITEMS)) if (glyphKey(d) === 'unknown') out.unknownIcons.push(id);
console.log(`  ${out.unknownIcons.length}: ${out.unknownIcons.map(name).join(', ')}`);

console.log('\n== Ingredients with no source (not gathered, sold, made or named in a loot table) ==');
for (const id of usedIn.keys()) if (!gathered.has(id) && !sold.has(id) && !made.has(id) && !dropIds.has(id)) { out.noSource.push(id); console.log(`  ${name(id).padEnd(24)} used in ${usedIn.get(id).map(name).join(', ')}`); }

console.log('\n== Gathered or made, but sells for nothing ==');
for (const id of new Set([...gathered.keys(), ...made.keys()])) if (ITEMS[id] && !sell(id)) { out.unsellable.push(id); console.log(`  ${name(id)}`); }

const j = process.argv.indexOf('--json'); if (j > 0) writeFileSync(process.argv[j + 1], JSON.stringify(out, null, 1));
console.log(`\n${recipes.length} recipes · ${gathered.size} gathered · ${sold.size} sold · ${dropIds.size} dropped ids · ${Object.keys(ITEMS).length} items`);
