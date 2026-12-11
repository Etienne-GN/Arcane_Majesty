// One currency, gold (glint merged into it, 0.63 — the user: "merge is fine and it's the way"; never in the lore).
// Arcane goods (potions, scrolls, arcane weapons, enchanted or rare gear) are still told apart: outskirt merchants
// sell them 20% off, as rural ones do mundane goods. Shop prices and the buy-back list. Pure — tools/test_phase3_economy.mjs.
// items.js must never import this file (economy.js imports items.js).
import { ITEMS, POTION_RECIPES } from './items.js';

const POTIONS = new Set(['health_potion', 'mana_potion', ...POTION_RECIPES.map(r => r.output)]);
const ARCANE_WEAPONS = new Set(['staff', 'wand', 'spell_blade', 'umbral_dagger']);
const ARCANE_RARITY = new Set(['rare', 'epic', 'legendary']);
const ARCANE_ITEMS = new Set(['ancient_scroll', 'eldritch_tome']);

export function isArcane(itemId) {
    const def = ITEMS[itemId];
    if (!def) return false;
    if (POTIONS.has(itemId) || ARCANE_ITEMS.has(itemId) || itemId.startsWith('recipe_')) return true;
    if (def.slot === 'weapon' && ARCANE_WEAPONS.has(def.weaponType)) return true;
    return !!(def.enchant || ARCANE_RARITY.has(def.rarity));
}
export const itemCurrency = () => 'gold';   /* (kept for callers: everything is paid in gold) */

// 20% off when the map favours the kind of goods (rural → mundane, outskirt → arcane).
export function shopPrice(entry, bias) {
    const arcane = isArcane(entry.id);
    const favoured = (bias === 'rural' && !arcane) || (bias === 'outskirt' && arcane);
    return favoured ? Math.round(entry.price * 0.8) : entry.price;
}

export const BUYBACK_MAX = 10;
export function recordSale(list, sale) {
    list.unshift(sale);
    if (list.length > BUYBACK_MAX) list.length = BUYBACK_MAX;
    return list;
}
