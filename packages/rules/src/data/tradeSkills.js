// Trades (0.63) — the 12 trades a hero gets better at by doing them: five that gather, seven that make.
// Pure: levels from experience, what a level does, which trade a node or a recipe belongs to, the level a recipe asks.
// Saved as stats.trades = { <trade>: xp } (SaveManager). Plan: docs/3d/TRADES_PLAN.md.
import { CRAFTING_RECIPES } from './craftingRecipes.js';
import { STATION_RECIPES, craftRank } from './stations.js';

export const TRADES = {
    herbalism:      { label: 'Herbalism',      kind: 'gather', blurb: 'Herbs, mushrooms, berries and reeds' },
    mining:         { label: 'Mining',         kind: 'gather', blurb: 'Ore, crystals and gems' },
    woodcutting:    { label: 'Woodcutting',    kind: 'gather', blurb: 'Wood, resin and heartwood' },
    fishing:        { label: 'Fishing',        kind: 'gather', blurb: 'Fish of river, lake and sea' },
    skinning:       { label: 'Skinning',       kind: 'gather', blurb: 'Hides and pelts from slain beasts' },
    cooking:        { label: 'Cooking',        kind: 'make',   blurb: 'Dishes at the fire and the hearth' },
    alchemy:        { label: 'Alchemy',        kind: 'make',   blurb: 'Potions and elixirs at the cauldron' },
    smithing:       { label: 'Smithing',       kind: 'make',   blurb: 'Ingots, weapons, armour and tools' },
    leatherworking: { label: 'Leatherworking', kind: 'make',   blurb: 'Leather, cloaks, quivers, satchels and belts' },
    tailoring:      { label: 'Tailoring',      kind: 'make',   blurb: 'Cloth, clothes, robes and hoods' },
    jewelcrafting:  { label: 'Jewelcrafting',  kind: 'make',   blurb: 'Rings, amulets and circlets' },
    woodworking:    { label: 'Woodworking',    kind: 'make',   blurb: 'Bows, staffs and arrows' },
};
export const TRADE_IDS = Object.keys(TRADES);
export const MAX_LEVEL = 30;

// Experience: the next level costs 20 × level^1.2 (level 2 after ~2 actions, 8 after ~65, 16 after ~350, 30 after ~1,500).
export const xpToNext = level => Math.round(20 * Math.pow(level, 1.2));
const TOTAL = [0, 0]; for (let L = 1; L < MAX_LEVEL; L++) TOTAL[L + 1] = TOTAL[L] + xpToNext(L);
export const xpForLevel = level => TOTAL[Math.max(1, Math.min(MAX_LEVEL, level))];
export function levelOf(xp = 0) { let L = 1; while (L < MAX_LEVEL && xp >= TOTAL[L + 1]) L++; return L; }
export function progressOf(xp = 0) {
    const L = levelOf(xp);
    if (L >= MAX_LEVEL) return { level: L, into: 0, need: 0, frac: 1 };
    const into = xp - TOTAL[L], need = TOTAL[L + 1] - TOTAL[L];
    return { level: L, into, need, frac: into / need };
}
export const tradeLevel = (stats, trade) => levelOf(stats?.trades?.[trade] ?? 0);

// Experience for an action: gathering 10 a harvest; making 10 + 5 a tier; a perfect timed moment half as much again.
export const GATHER_XP = 10;
export const makeXp = (tier = 1) => 10 + 5 * Math.max(0, (tier ?? 1) - 1);
// Add xp; returns the new level when it rose (for a banner), else null.
export function gainXp(stats, trade, xp) {
    if (!TRADES[trade] || !(xp > 0)) return null;
    stats.trades ??= {};
    const before = levelOf(stats.trades[trade] ?? 0);
    stats.trades[trade] = (stats.trades[trade] ?? 0) + Math.round(xp);
    const after = levelOf(stats.trades[trade]);
    return after > before ? after : null;
}

// What a level does.
export const extraRollChance = level => Math.min(0.6, 0.02 * (level - 1));   /* gathering: one more roll of the node's pool */
export const rareMult = level => 1 + 0.03 * (level - 1);                      /* gathering: rare bonuses (chance entries) more likely */
export const windowScale = level => 1 + 0.02 * (level - 1);                    /* the timed moment's window, wider as you practise */
export const doubleChance = level => (level < 8 ? 0 : Math.min(0.3, 0.01 * (level - 5)));   /* making: a double batch */
// The level each tier (gear) or old station rank (stations.js: 1–3) stands for — one table for both directions.
export const TIER_LEVEL = { 1: 1, 2: 8, 3: 16, 4: 24 };
// The old station ranks read from a level, so the hearth's and cauldron's harder recipes still open.
export const rankOfLevel = level => (level >= TIER_LEVEL[3] ? 3 : level >= TIER_LEVEL[2] ? 2 : 1);

// Which trade a gathering node feeds (gathering.js NODE_TYPES); null = no trade (the well, milking, the hens).
export const NODE_TRADE = { herb: 'herbalism', mushroom: 'herbalism', berry: 'herbalism', reeds: 'herbalism', shallows: 'herbalism', garden: 'herbalism',
    mineral: 'mining', crystal: 'mining', wood: 'woodcutting', chopping: 'woodcutting', fishing: 'fishing', carcass: 'skinning', silver: 'mining', gems: 'mining', web: 'herbalism',
    seaweed: 'herbalism', oysters: 'fishing', mussels: 'fishing', sea_iron: 'mining' };   /* (0.68 H5: under water) */
export const nodeTrade = type => NODE_TRADE[type] ?? null;

// Skinning (0.63 S3): hides and pelts no longer drop as loot — a slain beast's carcass is skinned (one clean cut).
// splitSkins(table) → { loot, skins }; skinRoll(skins, grade, level, rng) → [{ id, qty }].
// A clean cut (good) takes each hide at 1.5× its old drop chance, a perfect one surely and sometimes a second;
// a botched cut (miss) tears it: 0.6×. The level adds its extra-roll chance.
// Specialists (Harvest): the armourer pays more for smithing and leather work and the materials they use, the tailor
// for cloth work and its materials. sellValue(id, base, catalog) — the price a shop pays.
const SPECIALIST = { armourer: ['smithing', 'leatherworking'], tailor: ['tailoring'] }, SPECIALIST_MULT = 1.25;
let made = null;
const tradeOfItem = id => (made ??= new Map(CRAFTING_RECIPES.map(r => [r.output, recipeTrade(r)]))).get(id) ?? null;
export function sellValue(id, base, catalog) {
    const t = SPECIALIST[catalog], tr = t && tradeOfItem(id);
    return tr && t.includes(tr) ? Math.round(base * SPECIALIST_MULT) : base;
}
export const isSpecialty = (id, catalog) => !!SPECIALIST[catalog]?.includes(tradeOfItem(id));

export const SKIN_ITEMS = new Set(['deer_hide', 'wolf_pelt']);
export const CARCASS_S = 28;   /* how long a carcass waits to be skinned */
export function splitSkins(table = []) {
    const loot = [], skins = [];
    for (const e of table) (SKIN_ITEMS.has(e.id) ? skins : loot).push(e);
    return { loot, skins };
}
const SKIN_MULT = { perfect: Infinity, good: 1.5, miss: 0.6 }, KNIFE_MULT = { perfect: Infinity, good: 2, miss: 0.9 };   /* (a skinning knife: cleaner cuts) */
// Better tools (Harvest): a steel tool stands in for its iron one and finds more (an extra roll's chance) and rarer.
export const BETTER_TOOL = { iron_pickaxe: 'steel_pickaxe', iron_axe: 'steel_axe' };
export const BETTER_EXTRA = 0.15, BETTER_RARE = 1.25;
export function skinRoll(skins, grade = 'good', level = 1, rng = Math.random, knife = false) {
    const out = [];
    for (const e of skins) {
        let qty = rng() < Math.min(1, (e.chance ?? 1) * (knife ? KNIFE_MULT : SKIN_MULT)[grade]) ? 1 : 0;
        if (qty && grade === 'perfect' && rng() < 0.35) qty++;
        if (qty && rng() < extraRollChance(level)) qty++;
        if (qty) out.push({ id: e.id, qty });
    }
    return out;
}

// Which trade makes a gear recipe: by what it makes.
const JEWEL = /ring|amulet|pendant|circlet|necklace|bracer|gem/;
const WOOD = /bow|staff|wand|arrow|bolt|stick|rod|sceptre|focus|channel|arc\b/;
const LEATHER = /cloak|quiver|satchel|belt|pouch|hide|leather|jerkin|bracers|gloves|boots/;
const CLOTH = /robe|gown|shirt|apron|breeches|hood|cowl|veil|scarf|sash|hat|cap|tunic/;
const TRADE_OF = { kettle_hat: 'smithing', smiths_apron: 'leatherworking' };   /* (names that read the wrong way) */
export function recipeTrade(recipe) {
    if (recipe.trade) return recipe.trade;
    const id = recipe.output ?? '';
    if (TRADE_OF[id]) return TRADE_OF[id];
    if (recipe.kind === 'cooking' || recipe._kind === 'cooking') return 'cooking';
    if (recipe.kind === 'alchemy' || recipe._kind === 'alchemy') return 'alchemy';
    if (JEWEL.test(id) && recipe.category === 'accessory') return 'jewelcrafting';
    if (id === 'fishing_rod' || WOOD.test(id) && !/blade|sword|dagger/.test(id)) return 'woodworking';
    if (CLOTH.test(id)) return 'tailoring';
    if (LEATHER.test(id)) return 'leatherworking';
    return 'smithing';
}
// The level a recipe asks: gear by its tier; dishes and potions by the station rank they needed (rank 1 at the
// hearth or cauldron: level 4, a step past the campfire's).
export function recipeLevel(recipe) {
    if (recipe.level) return recipe.level;
    if (recipe.tier) return TIER_LEVEL[recipe.tier] ?? 1;
    const st = STATION_RECIPES[recipe.output];
    return st ? (st.rank >= 2 ? TIER_LEVEL[Math.min(3, st.rank)] : 4) : 1;
}
export const canMake = (stats, recipe, trade = recipeTrade(recipe)) => tradeLevel(stats, trade) >= recipeLevel(recipe);

// An older save: its cooking and alchemy counts become experience (15 a dish or potion made), never less than the
// level its old rank reads as (craftRank 2 → level 8, 3 → 16), so no recipe or shop entry it had closes again.
export function migrateCounts(stats) {
    stats.trades ??= {};
    for (const k of ['cooking', 'alchemy']) {
        const c = stats.craftCounts?.[k];
        if (stats.trades[k] === undefined && c) stats.trades[k] = Math.max(c * 15, xpForLevel(TIER_LEVEL[craftRank(c)]));
    }
}
