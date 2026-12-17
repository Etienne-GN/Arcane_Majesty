// The Armoury (docs/3d/ITEMS_PLAN.md, the user 2026-12-16/17): clothing under armour; armour in five families with
// five models in every armour slot; a base item = a model + a tier (the material); Common/Uncommon/Rare roll their
// stats (a suffix that fits the roll), Epic/Legendary/Unique are written by hand; armour, drawbacks and proficiency.
// Pure — packages/rules/test_rules.mjs (armoury section).
//
// Ids made here are not in the item table: items.js resolves them on demand (resolveItem), so the satchel, the
// equipment and the saves keep plain string ids.
//   base:   a.<family>.<slot>.<model>.<tier>            e.g. a.leather.body.hooded_jerkin.3  (a Common, average stats)
//   rolled: a.<family>.<slot>.<model>.<tier>~<r><seed>   e.g. a.leather.body.hooded_jerkin.3~r9kz (r = c | u | r)
//   cloth:  c.<slot>.<model>.<tier>[~<r><seed>]          shirts and trousers

export const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'unique'];
export const RARITY_COLOR = { common: '#a49a86', uncommon: '#6ab84a', rare: '#4a9ae8', epic: '#b06ae8', legendary: '#f0a830', unique: '#ffd860' };
export const RARITY_BUDGET = { common: 1, uncommon: 1.25, rare: 1.5, epic: 1.8, legendary: 2.1, unique: 2.4 };
export const RARITY_ARMOUR = { common: 1, uncommon: 1.1, rare: 1.2, epic: 1.35, legendary: 1.5, unique: 1.6 };
export const ROLLED = { c: 'common', u: 'uncommon', r: 'rare' };   // (Epic and up are written by hand)
const LINES = { common: 1, uncommon: 2, rare: 3 };

export const ARMOUR_SLOTS = ['head', 'shoulders', 'body', 'arms', 'legs', 'feet'];   // (body = the chest)
// (the user, 2026-12-17: "right and left shoulders, independent, same with wrist and arms for bracers") a shoulder or an
// arm piece is worn on one side: the equipment has a slot for each; a mantle or a collar (model.both) covers both shoulders.
export const SIDE_SLOTS = { shoulders: ['shoulderL', 'shoulderR'], arms: ['armL', 'armR'], wrist: ['wristL', 'wristR'] };
export const CATEGORY_OF = { shoulderL: 'shoulders', shoulderR: 'shoulders', armL: 'arms', armR: 'arms', wristL: 'wrist', wristR: 'wrist' };
const SIDED = new Set(['shoulders', 'arms']);
export const sideOf = slot => (/L$/.test(slot) ? 'L' : /R$/.test(slot) ? 'R' : null);
export const SLOT_SHARE = { body: 0.4, legs: 0.2, head: 0.12, shoulders: 0.1, arms: 0.09, feet: 0.09 };
const SLOT_STATS = { body: 1, legs: 0.7, head: 0.6, shoulders: 0.3, arms: 0.3, feet: 0.5, shirt: 0.5, trousers: 0.4 };   /* (shoulders, arms: one side; a mantle 0.5) */
export const SLOT_LABEL = { head: 'Head', shoulders: 'Shoulders', body: 'Chest', arms: 'Arms', legs: 'Legs', feet: 'Feet', shirt: 'Shirt', trousers: 'Trousers' };

// Drawbacks at proficiency 1 when every slot is of the family (a piece weighs its SLOT_SHARE): move speed, spell
// speed, Vigor costs, mana regen (fractions; + = worse), noise (stealth).
export const FAMILIES = {
    cloth:   { name: 'Cloth',       armour: 1, lean: ['intelligence', 'manaRegen', 'stamina'], tiers: ['Homespun', 'Woven', 'Silken', 'Spellwoven', 'Starweave'],
               colors: ['#b8a888', '#7a6a8a', '#5a3a7a', '#2a2a6a', '#1a2a4a'], draw: {} },
    leather: { name: 'Leather',     armour: 2, lean: ['agility', 'speed', 'crit', 'stamina'], tiers: ['Worn', 'Tanned', 'Hardened', 'Reinforced', 'Shadowhide'],
               colors: ['#8a6a48', '#6a4428', '#4e3220', '#3a2a1e', '#22181a'], draw: { cast: 0.05 } },
    mail:    { name: 'Mail',        armour: 3, lean: ['stamina', 'strength', 'armour', 'vigor'], tiers: ['Rusted', 'Iron', 'Steel', 'Riveted', 'Mithral-linked'],
               colors: ['#7a6a5a', '#7a7f88', '#8a8e96', '#9aa0a8', '#c8d4e0'], draw: { cast: 0.10, vigor: 0.10 } },
    light_plate: { name: 'Light plate', armour: 4, lean: ['strength', 'stamina', 'armour', 'agility'], tiers: ['Bronze', 'Iron', 'Steel', 'Tempered', 'Dawnsteel'],
               colors: ['#a87a3a', '#7a7f88', '#a9afb8', '#b8bcc4', '#e8dcb0'], draw: { speed: 0.05, cast: 0.15, vigor: 0.20 } },
    heavy_plate: { name: 'Heavy plate', armour: 5, lean: ['stamina', 'strength', 'armour'], tiers: ['Iron', 'Steel', 'Blackened', 'Tempered', 'Dawnsteel'],
               colors: ['#7a7f88', '#a9afb8', '#3a3a40', '#b8bcc4', '#e8dcb0'], draw: { speed: 0.10, cast: 0.25, mana: 0.25, vigor: 0.35, noise: 1 } },
};
export const FAMILY_IDS = Object.keys(FAMILIES);

// Five models per family per slot. [id, name in the item's name, the part it wears today]; `n` = to be modelled
// (the part is a stand-in until then: tools/items_audit.mjs lists them).
const M = (id, name, wear, n = false, both = false) => ({ id, name, wear, todo: !!n, ...(both ? { both: true } : {}) });
export const MODELS = {
    cloth: {
        head:      [M('hood', 'Hood', 'hood'), M('wizard_hat', 'Wizard Hat', 'wizard_hat'), M('circlet', 'Circlet', 'circlet'), M('veil', 'Veil', 'veil'), M('cowl', 'Cowl and Mask', 'cowl')],
        shoulders: [M('mantle_fur', 'Fur Mantle', 'fur_mantle', 0, 1), M('stole', 'Embroidered Stole', 'stole', 0, 1), M('mantle', 'Mantle', 'cloth_mantle', 0, 1), M('shoulder_cape', 'Shoulder Cape', 'shoulder_cape', 0, 1), M('padded', 'Padded Shoulder', 'padded_shoulder')],
        body:      [M('robe', 'Robe', 'robe'), M('hooded_robe', 'Hooded Robe', 'hooded_robe'), M('vestment', 'Vestment', 'vestment'), M('gambeson', 'Gambeson', 'gambeson'), M('longcoat', 'Longcoat', 'longcoat')],
        arms:      [M('wraps', 'Arm Wrap', 'wraps'), M('wide_sleeves', 'Wide Sleeve', 'wide_sleeves'), M('puffed_sleeves', 'Puffed Sleeve', 'puffed_sleeves'), M('gloves', 'Glove', 'cloth_gloves'), M('cuffs', 'Embroidered Cuff', 'cuffs')],
        legs:      [M('leggings', 'Padded Leggings', 'padded_leggings'), M('leg_wraps', 'Leg Wraps', 'leg_wraps'), M('chausses', 'Quilted Chausses', 'quilted_chausses'), M('sash_skirt', 'Sash Skirt', 'sash_skirt'), M('gaiters', 'Embroidered Gaiters', 'gaiters')],
        feet:      [M('shoes', 'Shoes', 'shoes'), M('sandals', 'Sandals', 'sandals'), M('slippers', 'Slippers', 'slippers'), M('wrapped', 'Wrapped Shoes', 'wrapped'), M('felt_boots', 'Felt Boots', 'felt_boots')],
    },
    leather: {
        head:      [M('cap', 'Cap', 'leather_cap'), M('feathered_cap', 'Feathered Cap', 'feathered_cap'), M('wide_hat', 'Wide-Brim Hat', 'wide_hat'), M('fur_hat', 'Fur Hat', 'fur_hat'), M('ranger_hood', 'Ranger’s Hood', 'ranger_hood')],
        shoulders: [M('pauldron', 'Pauldron', 'pauldron'), M('bone', 'Bone Pauldron', 'bone_pauldron'), M('double', 'Layered Pauldron', 'double_pauldron'), M('studded', 'Studded Pauldron', 'studded_pauldron'), M('fur_trim', 'Fur-Trimmed Pauldron', 'fur_trim_pauldron')],
        body:      [M('jerkin', 'Jerkin', 'leather_jerkin'), M('sleeved_jerkin', 'Sleeved Jerkin', 'ranger_jerkin'), M('hooded_jerkin', 'Hooded Jerkin', 'hooded_jerkin'), M('studded_coat', 'Studded Coat', 'studded_coat'), M('harness', 'Harness', 'rogue_vest')],
        arms:      [M('gloves', 'Glove', 'gloves'), M('bracers', 'Bracer', 'bracers'), M('fingerless', 'Fingerless Glove', 'fingerless'), M('archer', 'Archer’s Bracer', 'archer_bracer'), M('studded', 'Studded Gauntlet', 'studded_gauntlet')],
        legs:      [M('leggings', 'Leggings', 'leather_leggings'), M('chaps', 'Chaps', 'chaps'), M('studded', 'Studded Leggings', 'studded_leggings'), M('guards', 'Laced Guards', 'laced_guards'), M('fur', 'Fur Leggings', 'fur_leggings')],
        feet:      [M('boots', 'Boots', 'boots'), M('riding', 'Riding Boots', 'riding_boots'), M('fur', 'Fur Boots', 'fur_boots'), M('laced', 'Laced High Boots', 'laced_boots'), M('cuffed', 'Cuffed Boots', 'cuffed_boots')],
    },
    mail: {
        head:      [M('coif', 'Coif', 'coif'), M('kettle', 'Kettle Hat', 'kettle_hat'), M('nasal', 'Nasal Helm', 'nasal_helm'), M('spangen', 'Spangenhelm', 'spangenhelm'), M('coif_circlet', 'Coif and Circlet', 'coif_circlet')],
        shoulders: [M('mantle', 'Mail Mantle', 'mail_mantle', 0, 1), M('spaulders', 'Mail Spaulder', 'mail_spaulder'), M('collar', 'Mail Collar', 'mail_collar', 0, 1), M('scale', 'Scale Spaulder', 'scale_spaulder'), M('rimmed', 'Rimmed Spaulder', 'rimmed_spaulder')],
        body:      [M('chain_shirt', 'Chain Shirt', 'chain_shirt'), M('hauberk', 'Hauberk', 'hauberk'), M('tabard', 'Mail and Tabard', 'tabard'), M('hooded', 'Hooded Mail', 'hooded_mail'), M('scale', 'Scale Shirt', 'scale_shirt')],
        arms:      [M('mittens', 'Mail Mitten', 'mail_mittens'), M('sleeves', 'Mail Sleeve', 'mail_sleeves'), M('gloves', 'Mail Glove', 'mail_gloves'), M('scale', 'Scale Bracer', 'scale_bracer'), M('gauntlets', 'Mail-Backed Gauntlet', 'mail_gauntlets')],
        legs:      [M('chausses', 'Mail Chausses', 'mail_chausses'), M('skirt', 'Mail Skirt', 'mail_skirt'), M('padded', 'Mail over Padding', 'mail_padded'), M('scale', 'Scale Skirt', 'scale_skirt'), M('knee', 'Mail with Knee Cops', 'mail_knee')],
        feet:      [M('shod', 'Mail-Shod Boots', 'mail_shod'), M('sabatons', 'Mail Sabatons', 'mail_sabatons'), M('leather', 'Mail and Leather Boots', 'mail_leather'), M('scale', 'Scale Boots', 'scale_boots'), M('gaiters', 'Mail Gaiters', 'mail_gaiters')],
    },
    light_plate: {
        head:      [M('helmet', 'Helm', 'helmet'), M('sallet', 'Sallet', 'sallet'), M('barbute', 'Barbute', 'barbute'), M('morion', 'Morion', 'morion'), M('bascinet', 'Open Bascinet', 'bascinet')],
        shoulders: [M('pauldrons', 'Pauldron', 'steel_pauldrons'), M('lamellar', 'Lamellar Spaulder', 'lamellar_spaulder'), M('round', 'Round Pauldron', 'round_pauldron'), M('ridged', 'Ridged Pauldron', 'ridged_pauldron'), M('lames', 'Layered Lames', 'lame_pauldron')],
        body:      [M('brigandine', 'Brigandine', 'brigandine'), M('breastplate', 'Breastplate', 'armour'), M('lamellar', 'Lamellar', 'lamellar'), M('plated_jerkin', 'Plated Jerkin', 'plated_jerkin'), M('half_plate', 'Half-Plate', 'half_plate')],
        arms:      [M('gauntlets', 'Gauntlet', 'gauntlets'), M('lamellar', 'Lamellar Vambrace', 'lamellar_vambrace'), M('splinted', 'Splinted Vambrace', 'splinted_vambrace'), M('hourglass', 'Hourglass Gauntlet', 'hourglass_gauntlet'), M('couters', 'Couter and Vambrace', 'couter_vambrace')],
        legs:      [M('greaves', 'Greaves', 'greaves'), M('tassets', 'Tassets and Greaves', 'tassets'), M('splinted', 'Splinted Greaves', 'splinted_greaves'), M('lamellar', 'Lamellar Skirt', 'lamellar_skirt'), M('knee', 'Knee-Cop Greaves', 'knee_greaves')],
        feet:      [M('plated', 'Plated Boots', 'plated_boots'), M('splinted', 'Splinted Boots', 'splinted_boots'), M('lamellar', 'Lamellar Boots', 'lamellar_boots'), M('strapped', 'Greave-Boots', 'greave_boots'), M('steel_toe', 'Steel-Toed Boots', 'steel_toe')],
    },
    heavy_plate: {
        head:      [M('great_helm', 'Great Helm', 'great_helm'), M('visored', 'Visored Bascinet', 'visored_bascinet'), M('armet', 'Armet', 'armet'), M('horned', 'Horned Helm', 'horned_helm'), M('crowned', 'Crowned Helm', 'crowned_helm')],
        shoulders: [M('great', 'Great Pauldron', 'great_pauldron'), M('spiked', 'Spiked Pauldron', 'spiked_pauldron'), M('fluted', 'Fluted Pauldron', 'fluted_pauldron'), M('engraved', 'Engraved Pauldron', 'engraved_pauldron'), M('winged', 'Winged Pauldron', 'winged_pauldron')],
        body:      [M('cuirass', 'Cuirass', 'plate_cuirass'), M('plate_tabard', 'Plate and Tabard', 'paladin_plate'), M('fluted', 'Fluted Plate', 'fluted_plate'), M('spiked', 'Spiked Plate', 'spiked_plate'), M('engraved', 'Engraved Plate', 'engraved_plate')],
        arms:      [M('plate_arms', 'Arm Harness', 'plate_arms'), M('fluted', 'Fluted Arm Harness', 'fluted_arms'), M('spiked', 'Spiked Arm Harness', 'spiked_arms'), M('engraved', 'Engraved Arm Harness', 'engraved_arms'), M('fingered', 'Fingered Arm Harness', 'fingered_arms')],
        legs:      [M('plate_legs', 'Legharness', 'plate_legs'), M('fluted', 'Fluted Legharness', 'fluted_legs'), M('spiked', 'Spiked Legharness', 'spiked_legs'), M('engraved', 'Engraved Legharness', 'engraved_legs'), M('tasseted', 'Tasseted Legharness', 'tasseted_legs')],
        feet:      [M('sabatons', 'Sabatons', 'sabatons'), M('fluted', 'Fluted Sabatons', 'fluted_sabatons'), M('spiked', 'Spiked Sabatons', 'spiked_sabatons'), M('engraved', 'Engraved Sabatons', 'engraved_sabatons'), M('pointed', 'Pointed Sabatons', 'pointed_sabatons')],
    },
};

// Clothing (under): shirts (a dress fills the trousers too) and trousers; tiers are the cloth.
export const CLOTHING = {
    shirt: [M('linen', 'Shirt', 'linen'), M('peasant', 'Smock', 'peasant_shirt'), M('tunic', 'Tunic', 'tunic'), M('patched', 'Patched Tunic', 'patched_tunic'), M('doublet', 'Doublet', 'doublet'), M('vest', 'Vest', 'vest'),
            M('dress', 'Dress', 'peasant_dress'), M('gown', 'Gown', 'gown'), M('noble_gown', 'Court Gown', 'noble_gown'), M('monk_robe', 'Habit', 'monk_robe')],
    trousers: [M('trousers', 'Trousers', 'trousers'), M('linen', 'Linen Trousers', 'linen_trousers'), M('breeches', 'Breeches', 'breeches'), M('kilt', 'Kilt', 'kilt'), M('skirt', 'Skirt', 'skirt')],
};
export const DRESSES = new Set(['dress', 'gown', 'noble_gown', 'monk_robe']);   // fill the trousers slot too
export const CLOTH_TIERS = ['Rough', 'Linen', 'Fine', 'Silk', 'Courtly'];
const CLOTH_COLORS = ['#b9a27a', '#d8ccb0', '#6a5a7a', '#6a1a2a', '#2a4a7a'];

// ── Suffixes: the roll's biggest line (or the pair) names it (the user, 2026-12-17) ─────────────────────
export const SECONDARY = { armour: 'Armour', speed: 'Move speed', vigor: 'Vigor', manaRegen: 'Mana regen', crit: 'Critical chance' };
export const SUFFIXES = [
    { name: 'of the Bear',     stats: ['armour', 'stamina'] },
    { name: 'of the Wolf',     stats: ['strength', 'agility'] },
    { name: 'of the Raven',    stats: ['intelligence', 'agility'] },
    { name: 'of the Badger',   stats: ['strength', 'stamina'] },
    { name: 'of the Lynx',     stats: ['agility', 'crit'] },
    { name: 'of the Bull',     stats: ['strength'] },
    { name: 'of the Fox',      stats: ['agility'] },
    { name: 'of the Owl',      stats: ['intelligence'] },
    { name: 'of the Boar',     stats: ['stamina'] },
    { name: 'of the Tortoise', stats: ['armour'] },
    { name: 'of the Hare',     stats: ['speed'] },
    { name: 'of the Stag',     stats: ['vigor'] },
    { name: 'of the Eagle',    stats: ['crit'] },
    { name: 'of the Serpent',  stats: ['manaRegen'] },
];
const ATTR = ['strength', 'agility', 'intelligence', 'stamina'];
// What one point of budget buys in each stat (attributes 1, the secondaries in their own units).
const UNIT = { strength: 1, agility: 1, intelligence: 1, stamina: 1, armour: 4, speed: 0.01, vigor: 3, manaRegen: 0.03, crit: 0.005 };
const POOL = [...ATTR, 'armour', 'speed', 'vigor', 'manaRegen', 'crit'];

export function suffixFor(stats) {
    const keys = Object.entries(stats).filter(([k]) => k in UNIT).map(([k, v]) => [k, v / UNIT[k]]).sort((a, b) => b[1] - a[1]).map(([k]) => k);
    if (!keys.length) return '';
    const two = keys.slice(0, 2);
    return (SUFFIXES.find(s => s.stats.length === 2 && two.length === 2 && s.stats.every(k => two.includes(k)))
        ?? SUFFIXES.find(s => s.stats.length === 1 && s.stats[0] === keys[0]))?.name ?? '';
}

// A small seeded generator (the roll is in the id: the same id, the same item, everywhere)
function rng(seed) {
    let h = 2166136261;
    for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const round = (k, v) => (UNIT[k] >= 1 ? Math.max(1, Math.round(v)) : Math.round(Math.max(1, Math.round(v / UNIT[k])) * UNIT[k] * 1000) / 1000);

// The stat budget of a piece: tier × rarity × the slot's weight (a T1 Common chest ≈ 1 point, a T5 Legendary ≈ 12)
export const budgetOf = (tier, rarity, slot, both = false) => tier * 1.2 * (RARITY_BUDGET[rarity] ?? 1) * (both ? 0.5 : SLOT_STATS[slot] ?? 0.5);
// Armour from the family, the slot, the tier and the rarity
export const armourOf = (family, slot, tier, rarity = 'common', both = false) =>
    Math.round((FAMILIES[family]?.armour ?? 0) * (SLOT_SHARE[slot] ?? 0) * (SIDED.has(slot) && !both ? 0.5 : 1) * tier * 8 * (RARITY_ARMOUR[rarity] ?? 1));

// The stats: an unrolled base takes its family's first leaning; a roll draws 1/2/3 lines from the family's leanings
// (and now and then any stat), each ±20% around its share of the budget.
export function rollStats(family, slot, tier, rarity, seed = null, both = false) {
    const B = budgetOf(tier, rarity, slot, both), lean = FAMILIES[family]?.lean ?? ['stamina'];
    if (seed === null) return { [lean[0]]: round(lean[0], B * UNIT[lean[0]]) };
    const r = rng(seed), n = LINES[rarity] ?? 1, picks = [];
    while (picks.length < n) {
        const from = r() < 0.75 ? lean : POOL, k = from[Math.floor(r() * from.length)];
        if (!picks.includes(k)) picks.push(k);
    }
    const out = {};
    for (const k of picks) out[k] = round(k, (B / n) * (0.8 + 0.4 * r()) * UNIT[k] * (n > 1 ? 1.15 : 1));
    return out;
}

// ── Ids ──────────────────────────────────────────────────────────────────────────────────────────────
export const baseId = (family, slot, model, tier) => `a.${family}.${slot}.${model}.${tier}`;
export const clothId = (slot, model, tier) => `c.${slot}.${model}.${tier}`;
const SEED36 = () => Math.floor(Math.random() * 36 ** 5).toString(36);
/** A fresh roll of a base: its id. rarity common | uncommon | rare. */
export const rollId = (base, rarity = 'common', seed = SEED36()) => `${base}~${rarity[0]}${seed}`;

// The part's colours for a made piece: the family's tier colour on its material; metal on the metal (steel, mail),
// a surcoat colour on the cloth-faced pieces (tabards, surcoats, brigandine), leather on a plated jerkin.
const SURCOAT = ['#5a3a22', '#2a4a8a', '#6a1a1a', '#2a2a30', '#e8e2d4'];
const CLOTH_FACED = new Set(['tabard', 'hauberk', 'brigandine', 'half_plate', 'plate_tabard']);
function wearColorsOf(family, slot, m, tier) {
    const col = FAMILIES[family].colors[tier - 1];
    if (family === 'cloth' || family === 'leather') return { primary: col };
    if (CLOTH_FACED.has(m.id)) return { primary: SURCOAT[tier - 1], steel: col, mail: col };
    if (m.id === 'plated_jerkin') return { primary: FAMILIES.leather.colors[tier - 1], steel: col };
    return { primary: col, steel: col, mail: col, dark: darkHex(col) };
}
const darkHex = h => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.55).toString(16).padStart(2, '0')).join('');

const PRICE = { common: 1, uncommon: 1.6, rare: 2.6, epic: 4, legendary: 6, unique: 8 };
function priced(def, tier, rarity) {
    const buy = Math.round((20 + 22 * tier * tier) * (SLOT_STATS[def.slot] ?? 0.5) * PRICE[rarity]);
    return { buyPrice: buy, sellPrice: Math.round(buy / 3) };
}

// ── The named pieces (Epic and Legendary): fixed stats and an effect, on the shared models ─────────────────
// Per family 4 Epic (tier 4) and 2 Legendary (tier 5). Names from the world's own places (the lore DB). The stats: shares of
// the piece's budget (armour adds to its armour); the effect: mods gearMods knows (castSpeed, vigorCost, armourPct, speed,
// crit, manaRegen) and the line the tooltip shows.
export const NAMED = {
    quiet_stars:    ['cloth', 'head', 'circlet', 'epic', 'Circlet of Quiet Stars', 'Silver set with stones that only shine at night.', { primary: '#c8c8e0', trim: '#e8e0ff' }, { intelligence: 0.6, manaRegen: 0.4 }, { castSpeed: 0.05 }, 'Spells come 5% quicker.'],
    seers_robe:     ['cloth', 'body', 'hooded_robe', 'epic', 'Robe of the Seer’s Library', 'Ink-dark wool, its hem stitched with an index no one can read.', { primary: '#2a2a5a', trim: '#c8a24a' }, { intelligence: 0.7, stamina: 0.3 }, { manaRegen: 0.08 }, 'Mana returns 8% faster.'],
    ember_sleeves:  ['cloth', 'arms', 'wide_sleeves', 'epic', 'Sleeves of the Ember Script', 'Their cuffs are written in a hand that glows when it is angry.', { primary: '#6a1a1a', trim: '#f0a030' }, { intelligence: 0.6, crit: 0.4 }, { crit: 0.02 }, '+2% critical strikes.'],
    silent_hall:    ['cloth', 'feet', 'slippers', 'epic', 'Slippers of the Silent Hall', 'Felted for corridors where a footstep is an insult.', { primary: '#3a3a4a', trim: '#8a8aa0' }, { intelligence: 0.4, stamina: 0.6 }, { speed: 0.04 }, 'You move 4% faster.'],
    first_concord:  ['cloth', 'body', 'vestment', 'legendary', 'Vestment of the First Concord', 'Woven for the first gathering of the orders, and worn by none since.', { primary: '#e8e2d4', trim: '#ffd860' }, { intelligence: 0.6, manaRegen: 0.2, stamina: 0.2 }, { castSpeed: 0.08, manaRegen: 0.1 }, 'Spells come 8% quicker; mana returns 10% faster.'],
    aurorian_dawn:  ['cloth', 'shoulders', 'stole', 'legendary', 'Stole of Auroria’s Dawn', 'Pale gold that warms in the hands, as if lit from far above.', { primary: '#f0d890', trim: '#ffffff' }, { intelligence: 0.7, manaRegen: 0.3 }, { manaRegen: 0.12 }, 'Mana returns 12% faster.'],
    whisper_hood:   ['leather', 'head', 'ranger_hood', 'epic', 'Hood of the Whisper-Wood', 'Green-black, cut so the leaves cannot tell it from their own shade.', { primary: '#1e3020', trim: '#3a4a2a' }, { agility: 0.6, crit: 0.4 }, { crit: 0.02 }, '+2% critical strikes.'],
    duskmeet_coat:  ['leather', 'body', 'studded_coat', 'epic', 'Duskmeet Brigand’s Coat', 'Every stud a coin someone else was saving.', { primary: '#3a2418', trim: '#c8b090' }, { agility: 0.5, stamina: 0.5 }, { speed: 0.03 }, 'You move 3% faster.'],
    steady_draw:    ['leather', 'arms', 'archer', 'epic', 'Bracer of the Steady Draw', 'Worn smooth where the string has kissed it ten thousand times.', { primary: '#5a3a22', trim: '#d4a84a' }, { agility: 0.7, crit: 0.3 }, { crit: 0.03 }, '+3% critical strikes.'],
    silverrun:      ['leather', 'legs', 'chaps', 'epic', 'Silverrun Riding Chaps', 'Oiled against the river fords; they never quite dry.', { primary: '#4a3a2a', trim: '#a8a8b0' }, { agility: 0.5, speed: 0.5 }, { vigorCost: 0.06 }, 'Running and blows cost 6% less Vigor.'],
    shadow_vale:    ['leather', 'body', 'hooded_jerkin', 'legendary', 'Shadowhide of the Shadow-Vale', 'Hide from nothing that ever walked in Eldoria, cured in a dark that does not end.', { primary: '#1a141e', trim: '#6a4a8a' }, { agility: 0.5, crit: 0.3, stamina: 0.2 }, { crit: 0.04, speed: 0.04 }, '+4% critical strikes; you move 4% faster.'],
    long_road:      ['leather', 'feet', 'riding', 'legendary', 'Boots of the Long Road', 'Resoled so often nothing of the first pair is left but the road.', { primary: '#3a2a1e', trim: '#d4a84a' }, { agility: 0.4, speed: 0.6 }, { speed: 0.06, vigorCost: 0.08 }, 'You move 6% faster; running costs 8% less Vigor.'],
    graywatch_coif: ['mail', 'head', 'coif_circlet', 'epic', 'Coif of the Graywatch Captain', 'The circlet is a rank, the dents are a career.', { primary: '#6a6e76', trim: '#c8a24a', mail: '#6a6e76' }, { stamina: 0.5, armour: 0.5 }, { armourPct: 0.04 }, '+4% armour.'],
    crossroads:     ['mail', 'body', 'hauberk', 'epic', 'Hauberk of the Crossroads Watch', 'Long enough for a sentry, light enough for a chase.', { primary: '#4a5a3a', steel: '#8a8e96', mail: '#8a8e96' }, { stamina: 0.6, strength: 0.4 }, { armourPct: 0.05 }, '+5% armour.'],
    port_silver:    ['mail', 'shoulders', 'collar', 'epic', 'Port Silver Collar', 'Bright links that do not rust in the salt; the harbour guards swear by it.', { primary: '#c0c4cc', trim: '#e8e8f0' }, { stamina: 0.5, vigor: 0.5 }, { vigorCost: 0.05 }, 'Running and blows cost 5% less Vigor.'],
    iron_hollow:    ['mail', 'legs', 'knee', 'epic', 'Iron Hollow Chausses', 'Forged where the ore comes up warm.', { primary: '#5a5e66', dark: '#3a3430' }, { strength: 0.5, armour: 0.5 }, { armourPct: 0.04 }, '+4% armour.'],
    obsidian_gate:  ['mail', 'body', 'scale', 'legendary', 'Scale of the Obsidian Gate', 'Black scales that hold the cold of the other side.', { primary: '#1e1e24', steel: '#2a2a32', mail: '#2a2a32', trim: '#8a6ac8' }, { stamina: 0.4, armour: 0.4, strength: 0.2 }, { armourPct: 0.08, vigorCost: 0.05 }, '+8% armour; blows cost 5% less Vigor.'],
    mithral_grips:  ['mail', 'arms', 'gauntlets', 'legendary', 'Mithral-Linked Grips', 'So fine the links feel like cloth, so strong they turn a blade.', { primary: '#d8dce4', trim: '#ffd860' }, { strength: 0.6, stamina: 0.4 }, { crit: 0.03, armourPct: 0.03 }, '+3% critical strikes; +3% armour.'],
    summit_sallet:  ['light_plate', 'head', 'sallet', 'epic', 'Sallet of the Summit', 'Its tail sweeps back like the wind off the high pass.', { primary: '#b8bcc4', trim: '#5a5e66' }, { strength: 0.5, armour: 0.5 }, { armourPct: 0.04 }, '+4% armour.'],
    thalorian_guard:['light_plate', 'body', 'brigandine', 'epic', 'Thalorian Guard Brigandine', 'Blue cloth over riveted plates: the city’s colours, the city’s steel.', { primary: '#2a4a8a', steel: '#a8acb4', trim: '#d4a84a' }, { stamina: 0.5, strength: 0.5 }, { speed: 0.03 }, 'You move 3% faster.'],
    citadel_tassets:['light_plate', 'legs', 'tassets', 'epic', 'Tassets of the Citadel', 'Issued to those who stood the walls a full winter.', { primary: '#a9afb8', trim: '#c9a24a', dark: '#2a2420' }, { strength: 0.4, stamina: 0.6 }, { vigorCost: 0.05 }, 'Blows cost 5% less Vigor.'],
    scarland_boots: ['light_plate', 'feet', 'strapped', 'epic', 'Scarlands Greave-Boots', 'Ash in every seam, and the straps never loosen.', { primary: '#6a6460', trim: '#a04a2a' }, { agility: 0.5, armour: 0.5 }, { speed: 0.04 }, 'You move 4% faster.'],
    rift_plate:     ['light_plate', 'body', 'half_plate', 'legendary', 'Dawnsteel Half-Plate of the Rift', 'Light where it should be heavy; the steel remembers a sky that is not ours.', { primary: '#e8e2d4', steel: '#e0d8c0', trim: '#ffd860' }, { strength: 0.4, stamina: 0.3, armour: 0.3 }, { armourPct: 0.07, speed: 0.03 }, '+7% armour; you move 3% faster.'],
    heartland_pauldron:['light_plate', 'shoulders', 'ridged', 'legendary', 'Pauldron of the Heartlands', 'Its ridge was hammered on the lake shore, and still smells of it.', { primary: '#c8ccd4', trim: '#4a8a4a' }, { strength: 0.5, stamina: 0.5 }, { armourPct: 0.05, crit: 0.02 }, '+5% armour; +2% critical strikes.'],
    ravenspire_helm:['heavy_plate', 'head', 'visored', 'epic', 'Visored Helm of New Ravenspire', 'A snout of steel and two slits of dark: the last thing many saw.', { primary: '#3a3a42', trim: '#8a2a2a', mail: '#2a2a30' }, { stamina: 0.6, armour: 0.4 }, { armourPct: 0.04 }, '+4% armour.'],
    sanguine_harness:['heavy_plate', 'arms', 'engraved', 'epic', 'Engraved Harness of the Sanguine Vaults', 'The engraving is a ledger of debts, paid in red.', { primary: '#6a2a2a', trim: '#e8c050' }, { strength: 0.6, stamina: 0.4 }, { crit: 0.02 }, '+2% critical strikes.'],
    sunken_legs:    ['heavy_plate', 'legs', 'fluted', 'epic', 'Fluted Legharness of the Sunken Temple', 'Green-bronze in its grooves, as if the water never left it.', { primary: '#7a8a80', trim: '#4a8a6a', dark: '#3a4a40' }, { stamina: 0.5, armour: 0.5 }, { vigorCost: 0.05 }, 'Blows cost 5% less Vigor.'],
    black_well:     ['heavy_plate', 'feet', 'spiked', 'epic', 'Spiked Sabatons of the Black Well', 'They leave holes in stone, and worse in anyone who falls under them.', { primary: '#2a2a30', trim: '#6a6a78' }, { strength: 0.5, armour: 0.5 }, { armourPct: 0.03 }, '+3% armour.'],
    crystal_plate:  ['heavy_plate', 'body', 'engraved', 'legendary', 'Dawnsteel Plate of the Crystal Sanctum', 'Etched with light rather than acid; it hums when struck.', { primary: '#f0ece0', steel: '#e8e0c8', trim: '#a0d8ff' }, { stamina: 0.4, strength: 0.3, armour: 0.3 }, { armourPct: 0.1 }, '+10% armour.'],
    eldorian_crown: ['heavy_plate', 'head', 'crowned', 'legendary', 'Crowned Helm of Eldoria', 'Not a king’s — a champion’s, and the crown was earned in the field.', { primary: '#c8ccd4', trim: '#ffd860' }, { stamina: 0.5, strength: 0.5 }, { armourPct: 0.05, vigorCost: 0.05 }, '+5% armour; blows cost 5% less Vigor.'],
};
const NAMED_TIER = { epic: 4, legendary: 5 };
export const namedId = key => `n.${key}`;
function namedDef(id, key) {
    const n = NAMED[key];
    if (!n) return null;
    const [family, slot, model, rarity, name, description, colors, shares, effect, effectText] = n, tier = NAMED_TIER[rarity], F = FAMILIES[family];
    const m = MODELS[family][slot].find(x => x.id === model), B = budgetOf(tier, rarity, slot, m.both);
    const stats = {};
    let armour = armourOf(family, slot, tier, rarity, m.both);
    for (const [k, w] of Object.entries(shares)) { if (k === 'armour') armour += Math.round(B * w * UNIT.armour * 1.15); else stats[k] = round(k, B * w * UNIT[k] * 1.15); }
    const def = {
        id, name, description, effect: effectText, color: parseInt(colors.primary.slice(1), 16), icon: family === 'cloth' || family === 'leather' ? 'itm_leather_armor' : 'itm_iron_armor',
        stackable: false, slot, tier, rarity, family, model, armour, stats, mods: effect, made: true, named: true, ...(m.both ? { both: true } : {}),
        wear: m.wear, wearColors: { ...wearColorsOf(family, slot, m, tier), ...colors },
    };
    return Object.assign(def, priced(def, tier, rarity), { onUse: s => s.equipItem(id) });
}

// ── Weapons (0.66 Armoury I6): three models per type, the same tiers, rolls and rarities ─────────────────────
// Ids `w.<type>.<model>.<tier>[~roll]`. The first model of a type is the one it always had (its Sculptor layer
// weapon_<type>); the others draw as weapon_<type>_<model>. A Rare roll adds an enchantment fitting the type.
export const WEAPON_MODELS = {
    wand:       [['wand', 'Wand'], ['rod', 'Rod'], ['branch', 'Branch Wand']],
    staff:      [['staff', 'Staff'], ['crook', 'Crook Staff'], ['orb', 'Orb Staff']],
    bo:         [['bo', 'Bo'], ['iron_bo', 'Iron-Shod Bo'], ['ringed', 'Ringed Staff']],
    spear:      [['spear', 'Spear'], ['winged', 'Winged Spear'], ['glaive', 'Glaive']],
    dagger:     [['dagger', 'Dagger'], ['curved', 'Curved Dagger'], ['stiletto', 'Stiletto']],
    sword:      [['sword', 'Arming Sword'], ['broad', 'Broadsword'], ['runed', 'Runed Blade']],
    greatsword: [['greatsword', 'Greatsword'], ['claymore', 'Claymore'], ['flamberge', 'Flamberge']],
    battleaxe:  [['battleaxe', 'Battle Axe'], ['double', 'Double-Bitted Axe'], ['bearded', 'Bearded Greataxe']],
    mace:       [['mace', 'Spiked Mace'], ['flanged', 'Flanged Mace'], ['morningstar', 'Morning Star']],
    axe:        [['axe', 'War Axe'], ['hatchet', 'Hatchet'], ['tomahawk', 'Throwing Axe']],
    shield:     [['shield', 'Heater Shield'], ['round', 'Round Shield'], ['kite', 'Kite Shield']],
    bow:        [['bow', 'Recurve Bow'], ['longbow', 'Longbow'], ['shortbow', 'Hunting Bow']],
    crossbow:   [['crossbow', 'Crossbow'], ['arbalest', 'Arbalest'], ['light', 'Hunting Crossbow']],
};
const WOODEN = new Set(['wand', 'staff', 'bo', 'bow', 'crossbow']);
const W_TIERS = { metal: ['Rusted', 'Iron', 'Steel', 'Tempered', 'Dawnsteel'], wood: ['Ash', 'Yew', 'Heartwood', 'Runewood', 'Starwood'] };
const W_COLORS = { metal: ['#8a7a6a', '#9aa0a8', '#c9ccd2', '#a8c0d8', '#f0e0b0'], wood: ['#8a6a48', '#a07a48', '#6a8a4a', '#6a5aa8', '#e8d890'] };
const W_LEAN = {
    wand: ['intelligence', 'manaRegen', 'crit'], staff: ['intelligence', 'manaRegen', 'stamina'], bo: ['agility', 'strength', 'speed'], spear: ['strength', 'agility', 'stamina'],
    dagger: ['agility', 'crit', 'speed'], sword: ['strength', 'agility', 'crit'], greatsword: ['strength', 'stamina', 'crit'], battleaxe: ['strength', 'stamina', 'crit'],
    mace: ['strength', 'stamina', 'armour'], axe: ['strength', 'agility', 'crit'], shield: ['stamina', 'armour', 'strength'], bow: ['agility', 'crit', 'speed'], crossbow: ['agility', 'strength', 'crit'],
};
const W_ENCHANT = {
    magic: ['resonant', 'arcane_surge', 'frostbitten', 'scorching', 'tempest', 'tidal'],
    melee: ['flame_kissed', 'vampiric', 'swiftness', 'keen', 'venomous', 'hunters_bane', 'radiant', 'silvered'],
    ranged: ['keen', 'swiftness', 'venomous', 'hunters_bane', 'frostbitten', 'stormcall'],
};
const W_KIND = t => (t === 'wand' || t === 'staff' ? 'magic' : t === 'bow' || t === 'crossbow' ? 'ranged' : 'melee');
const W_ICON = { wand: 'itm_wand_01', staff: 'itm_wand_02', bo: 'itm_log', spear: 'itm_stone_sword', dagger: 'itm_stone_sword', sword: 'itm_sword_01', greatsword: 'itm_sword_02',
    battleaxe: 'itm_pickaxe', mace: 'itm_stone', axe: 'itm_pickaxe', shield: 'itm_wooden_box', bow: 'itm_bow_01', crossbow: 'itm_bow_02' };
const W_STATS = 1.1;   /* (a weapon's share of the budget: as much as a chest) */
export const weaponId = (type, model, tier) => `w.${type}.${model}.${tier}`;
function weaponDef(id, type, model, tier, rarity, seed) {
    const M = WEAPON_MODELS[type]?.find(x => x[0] === model), mat = WOODEN.has(type) ? 'wood' : 'metal';
    if (!M || !(tier >= 1 && tier <= 5)) return null;
    const B = tier * 1.2 * (RARITY_BUDGET[rarity] ?? 1) * W_STATS, lean = W_LEAN[type], stats = {};
    let enchant;
    if (seed === null) stats[lean[0]] = round(lean[0], B * UNIT[lean[0]]);
    else {
        const r = rng(seed), n = LINES[rarity] ?? 1, picks = [];
        while (picks.length < n) { const from = r() < 0.75 ? lean : POOL, k = from[Math.floor(r() * from.length)]; if (!picks.includes(k)) picks.push(k); }
        for (const k of picks) stats[k] = round(k, (B / n) * (0.8 + 0.4 * r()) * UNIT[k] * (n > 1 ? 1.15 : 1));
        if (rarity === 'rare') { const E = W_ENCHANT[W_KIND(type)]; enchant = E[Math.floor(r() * E.length)]; }
    }
    const armour = stats.armour ?? 0; delete stats.armour;
    const name = `${W_TIERS[mat][tier - 1]} ${M[1]}`, suf = seed ? suffixFor({ ...stats, ...(armour ? { armour } : {}) }) : '';
    const col = W_COLORS[mat][tier - 1];
    const def = {
        id, name: suf ? `${name} ${suf}` : name, description: `A ${M[1].toLowerCase()} of ${W_TIERS[mat][tier - 1].toLowerCase()}${mat === 'wood' ? ' wood' : ''}.`,
        color: parseInt(col.slice(1), 16), icon: W_ICON[type], stackable: false, slot: 'weapon', weaponType: type, weaponModel: model, tier, rarity, stats, made: true,
        ...(armour ? { armour } : {}), ...(enchant ? { enchant } : {}),
    };
    return Object.assign(def, { buyPrice: Math.round((25 + 26 * tier * tier) * PRICE[rarity]), sellPrice: Math.round((25 + 26 * tier * tier) * PRICE[rarity] / 3) });
}
/** Every weapon base (audits, shops). */
export const allWeaponBases = () => Object.entries(WEAPON_MODELS).flatMap(([t, ms]) => ms.flatMap(([m]) => [1, 2, 3, 4, 5].map(k => weaponId(t, m, k))));
/** A random weapon for loot: its tier, the rarity by luck. */
export function lootWeapon(tier, { luck = 0, type = null, rand = Math.random } = {}) {
    const ts = Object.keys(WEAPON_MODELS), t = type ?? ts[Math.floor(rand() * ts.length)], ms = WEAPON_MODELS[t], m = ms[Math.floor(rand() * ms.length)][0];
    const x = rand() * (1 - luck * 0.5), rarity = x < 0.08 ? 'rare' : x < 0.3 ? 'uncommon' : 'common';
    return rollId(weaponId(t, m, Math.max(1, Math.min(5, tier))), rarity, SEED36());
}
/** A weaponsmith's stock: tiers lo..hi of each type's first `models` models. */
export function weaponStock({ lo = 1, hi = 2, models = 2 } = {}) {
    const out = [];
    for (const [t, ms] of Object.entries(WEAPON_MODELS)) for (const [m] of ms.slice(0, models)) for (let k = lo; k <= hi; k++) { const id = weaponId(t, m, k); out.push({ id, price: resolveItem(id).buyPrice, currency: 'gold' }); }
    return out;
}

// The Uniques (decision 7): the eight old legendaries, each its own model (weapon_<type>_u_<id>) and effect.
export const UNIQUE_WEAPONS = {
    staff_of_first_covenant: { model: 'u_concord_staff', mods: { castSpeed: 0.1, manaRegen: 0.15 }, effect: 'Spells come 10% quicker; mana returns 15% faster.' },
    heartwood_resonator:     { model: 'u_heartwood', mods: { manaRegen: 0.2, vigor: 15 }, effect: 'Mana returns 20% faster; +15 Vigor.' },
    blade_of_the_covenant:   { model: 'u_concord_blade', mods: { crit: 0.05, castSpeed: 0.05 }, effect: '+5% critical strikes; spells come 5% quicker.' },
    cleaver_of_vorgos:       { model: 'u_cleaver', mods: { crit: 0.06, vigorCost: -0.05 }, effect: '+6% critical strikes — and every swing costs 5% more Vigor.' },
    twilight_fang:           { model: 'u_dusk_fang', mods: { speed: 0.05, crit: 0.04 }, effect: 'You move 5% faster; +4% critical strikes.' },
    dagger_of_the_void:      { model: 'u_void_dagger', mods: { crit: 0.08 }, effect: '+8% critical strikes.' },
    eternal_draw:            { model: 'u_eternal_draw', mods: { vigorCost: 0.1, crit: 0.04 }, effect: 'Draws cost 10% less Vigor; +4% critical strikes.' },
    void_piercer:            { model: 'u_void_piercer', mods: { crit: 0.06, speed: 0.03 }, effect: '+6% critical strikes; you move 3% faster.' },
};
// The new Legendaries in their place: named, fixed, on the shared models (ids n.<key>, as the named armour).
export const NAMED_WEAPONS = {
    astral_staff:    ['staff', 'orb', 'Staff of the Astral Archives', 'Its orb holds a star chart that turns with the sky.', '#a0c8ff', { intelligence: 0.7, manaRegen: 0.3 }, { castSpeed: 0.06 }, 'Spells come 6% quicker.'],
    garden_rod:      ['wand', 'branch', 'Rod of the Celestial Gardens', 'Cut from a vine that grows toward no sun of ours.', '#80e0a0', { intelligence: 0.6, manaRegen: 0.4 }, { manaRegen: 0.1 }, 'Mana returns 10% faster.'],
    thalorian_oath:  ['sword', 'broad', 'Oath of Thaloria', 'Sworn on at the Citadel’s gate; it remembers every oath since.', '#d4a84a', { strength: 0.6, stamina: 0.4 }, { crit: 0.04 }, '+4% critical strikes.'],
    summit_blade:    ['greatsword', 'flamberge', 'Greatblade of the Summit', 'Its wave was beaten into it in the cold of the high pass.', '#c8d8f0', { strength: 0.7, crit: 0.3 }, { crit: 0.05 }, '+5% critical strikes.'],
    hollow_greataxe: ['battleaxe', 'bearded', 'Greataxe of Iron Hollow', 'Forged where the ore comes up warm; it never quite cools.', '#e07040', { strength: 0.6, stamina: 0.4 }, { vigorCost: 0.06 }, 'Swings cost 6% less Vigor.'],
    underworld_fang: ['dagger', 'curved', 'Fang of the Underworld', 'Curved like the river down there, and as cold.', '#6a4aaa', { agility: 0.6, crit: 0.4 }, { crit: 0.05 }, '+5% critical strikes.'],
    whisper_bow:     ['bow', 'longbow', 'Longbow of the Whisper-Wood', 'Its arrows make no more noise than the leaves.', '#4a8a4a', { agility: 0.6, crit: 0.4 }, { speed: 0.04 }, 'You move 4% faster.'],
    silver_spear:    ['spear', 'winged', 'Spear of the Silver Coast', 'The harbour watch’s; salt has never touched its point.', '#c0d0e0', { strength: 0.5, agility: 0.5 }, { vigorCost: 0.05 }, 'Thrusts cost 5% less Vigor.'],
};
function namedWeaponDef(id, key) {
    const n = NAMED_WEAPONS[key];
    if (!n) return null;
    const [type, model, name, description, col, shares, mods, effect] = n, tier = 5, rarity = 'legendary';
    const B = tier * 1.2 * RARITY_BUDGET[rarity] * W_STATS, stats = {};
    for (const [k, w] of Object.entries(shares)) stats[k] = round(k, B * w * UNIT[k] * 1.15);
    const def = { id, name, description, effect, mods, color: parseInt(col.slice(1), 16), icon: W_ICON[type], stackable: false, slot: 'weapon', weaponType: type, weaponModel: model, tier, rarity, stats, made: true, named: true };
    return Object.assign(def, { buyPrice: Math.round((25 + 26 * 25) * PRICE.legendary), sellPrice: Math.round((25 + 26 * 25) * PRICE.legendary / 3) });
}
/** The old legendaries become Uniques: their own model, an effect (in the table, ids kept). */
export function uniqueWeapons(table) {
    for (const [id, u] of Object.entries(UNIQUE_WEAPONS)) { const d = table[id]; if (!d) continue; d.rarity = 'unique'; d.weaponModel = u.model; d.mods = u.mods; d.effect = u.effect; }
}

// ── Jewellery and cloaks (I7): a few models, rolled like the armour ────────────────────────────────────
//   jewel:  j.<ring|neck>.<model>.<tier>[~roll]     cloak: k.<family>.<model>.<tier>[~roll]
// A jewel's metal is its tier; any stat can roll on it (its model only sets the unrolled base's line). A cloak wears its
// family's colours and leans to its stats, with no armour and no drawback (anyone's back).
export const JEWELS = {
    ring: [['band', 'Band', 'stamina'], ['signet', 'Signet', 'strength'], ['gem_ring', 'Gem Ring', 'intelligence']],
    neck: [['pendant', 'Pendant', 'manaRegen'], ['torc', 'Torc', 'strength'], ['chain', 'Chain', 'agility']],
};
const J_TIERS = ['Copper', 'Silver', 'Gold', 'Moonsilver', 'Starmetal'], J_COLORS = ['#b87333', '#c8ccd4', '#d4a84a', '#d8e4f0', '#f0e8c8'];
const J_STATS = { ring: 0.5, neck: 0.7 };
const GEM_OF = { strength: '#e04040', agility: '#40c060', intelligence: '#4a8ae8', stamina: '#e0a030', armour: '#a0a8b0', speed: '#e8e8e8', vigor: '#80e080', manaRegen: '#40d0e0', crit: '#e060e0' };
export const CLOAKS = [['travelling_cloak', 'Cloak'], ['short_cape', 'Short Cape'], ['hooded_cloak', 'Hooded Cloak'], ['fur_cloak', 'Fur Cloak']];
const K_TIERS = ['Rough', 'Wool', 'Fine', 'Lined', 'Royal'];
const K_COLORS = {
    cloth: ['#7a6a8a', '#5a3a7a', '#3a2a6a', '#2a2a6a', '#1a1a4a'], leather: ['#6a5a3a', '#4a5a2a', '#3a4a2a', '#2a3a22', '#1a2a1a'],
    mail: ['#5a5a5a', '#3a4a5a', '#2a3a5a', '#2a2a40', '#1a1a2a'], light_plate: ['#7a3a2a', '#8a1a24', '#6a1a1a', '#5a1a3a', '#3a0a1a'],
    heavy_plate: ['#4a4a5a', '#2a4a8a', '#1a3a7a', '#e8e2d4', '#f0e0b0'],
};
const K_STATS = 0.5;
// One roll of lines from a leaning (the armour's rollStats, on any lean)
function rollLean(lean, B, rarity, seed) {
    if (seed === null) return { [lean[0]]: round(lean[0], B * UNIT[lean[0]]) };
    const r = rng(seed), n = LINES[rarity] ?? 1, picks = [], out = {};
    while (picks.length < n) { const from = r() < 0.5 ? lean : POOL, k = from[Math.floor(r() * from.length)]; if (!picks.includes(k)) picks.push(k); }
    for (const k of picks) out[k] = round(k, (B / n) * (0.8 + 0.4 * r()) * UNIT[k] * (n > 1 ? 1.15 : 1));
    return out;
}
export const jewelId = (kind, model, tier) => `j.${kind}.${model}.${tier}`;
export const cloakId = (family, model, tier) => `k.${family}.${model}.${tier}`;
const madePrice = (tier, w, rarity) => { const buy = Math.round((20 + 22 * tier * tier) * w * PRICE[rarity]); return { buyPrice: buy, sellPrice: Math.round(buy / 3) }; };
function jewelDef(id, kind, model, tier, rarity, seed) {
    const m = JEWELS[kind]?.find(x => x[0] === model);
    if (!m || !(tier >= 1 && tier <= 5)) return null;
    const stats = rollLean([m[2], ...POOL.filter(k => k !== m[2])], budgetOf(tier, rarity, null) / 0.5 * J_STATS[kind], rarity, seed);
    const armour = stats.armour ?? 0; delete stats.armour;
    const top = Object.entries({ ...stats, ...(armour ? { armour } : {}) }).map(([k, v]) => [k, v / UNIT[k]]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? m[2];
    const name = `${J_TIERS[tier - 1]} ${m[1]}`, suf = seed ? suffixFor({ ...stats, ...(armour ? { armour } : {}) }) : '';
    const def = {
        id, name: suf ? `${name} ${suf}` : name, description: `${kind === 'ring' ? 'A ring' : 'Worn at the throat'} — ${J_TIERS[tier - 1].toLowerCase()}.`,
        color: parseInt(J_COLORS[tier - 1].slice(1), 16), icon: kind === 'ring' ? (tier > 2 ? 'itm_ring_02' : 'itm_ring_01') : (tier > 2 ? 'itm_necklace_02' : 'itm_necklace_01'), stackable: false, slot: 'accessory', tier, rarity, model, stats, made: true,
        ...(armour ? { armour } : {}), wear: model, wearSlot: kind, wearColors: { primary: J_COLORS[tier - 1], gem: GEM_OF[top] ?? '#ffffff', trim: GEM_OF[top] ?? '#ffffff' },
    };
    return Object.assign(def, madePrice(tier, J_STATS[kind] * 1.5, rarity), { onUse: s => s.equipItem(id) });
}
function cloakDef(id, family, model, tier, rarity, seed) {
    const F = FAMILIES[family], m = CLOAKS.find(x => x[0] === model);
    if (!F || !m || !(tier >= 1 && tier <= 5)) return null;
    const stats = rollLean(F.lean.filter(k => k !== 'armour'), budgetOf(tier, rarity, null) / 0.5 * K_STATS, rarity, seed);
    const armour = stats.armour ?? 0; delete stats.armour;
    const name = `${K_TIERS[tier - 1]} ${m[1]}`, suf = seed ? suffixFor({ ...stats, ...(armour ? { armour } : {}) }) : '', col = K_COLORS[family][tier - 1];
    const def = {
        id, name: suf ? `${name} ${suf}` : name, description: `A cloak in the colours worn with ${F.name.toLowerCase()}.`,
        color: parseInt(col.slice(1), 16), icon: 'itm_mantua', stackable: false, slot: 'back', tier, rarity, model, stats, made: true, cloakOf: family,
        ...(armour ? { armour } : {}), wear: model, wearSlot: 'cape', wearColors: { primary: col, trim: J_COLORS[Math.min(4, tier)] },
    };
    return Object.assign(def, madePrice(tier, K_STATS, rarity), { onUse: s => s.equipItem(id) });
}
export const allJewelBases = () => [...Object.entries(JEWELS).flatMap(([k, ms]) => ms.flatMap(([m]) => [1, 2, 3, 4, 5].map(t => jewelId(k, m, t)))),
    ...FAMILY_IDS.flatMap(f => CLOAKS.flatMap(([m]) => [1, 2, 3, 4, 5].map(t => cloakId(f, m, t))))];
/** A random jewel (or, one time in three, a cloak) for loot. */
export function lootJewel(tier, { luck = 0, rand = Math.random } = {}) {
    const x = rand() * (1 - luck * 0.5), rarity = x < 0.08 ? 'rare' : x < 0.3 ? 'uncommon' : 'common', t = Math.max(1, Math.min(5, tier));
    if (rand() < 1 / 3) return rollId(cloakId(FAMILY_IDS[Math.floor(rand() * FAMILY_IDS.length)], CLOAKS[Math.floor(rand() * CLOAKS.length)][0], t), rarity, SEED36());
    const k = rand() < 0.5 ? 'ring' : 'neck', ms = JEWELS[k];
    return rollId(jewelId(k, ms[Math.floor(rand() * ms.length)][0], t), rarity, SEED36());
}
/** A jeweller's or a tailor's stock: the unrolled jewels / cloaks, tiers lo..hi. */
export const jewelStock = ({ lo = 1, hi = 2 } = {}) => Object.entries(JEWELS).flatMap(([k, ms]) => ms.flatMap(([m]) => Array.from({ length: hi - lo + 1 }, (_, i) => jewelId(k, m, lo + i))))
    .map(id => ({ id, price: resolveItem(id).buyPrice, currency: 'gold' }));
export const cloakStock = ({ lo = 1, hi = 2, families = FAMILY_IDS } = {}) => families.flatMap(f => CLOAKS.flatMap(([m]) => Array.from({ length: hi - lo + 1 }, (_, i) => cloakId(f, m, lo + i))))
    .map(id => ({ id, price: resolveItem(id).buyPrice, currency: 'gold' }));

// The def of a made id (null: not one of ours / malformed). Cached by the caller (items.js).
export function resolveItem(id) {
    if (String(id).startsWith('n.')) { const k = String(id).slice(2); return NAMED[k] ? namedDef(id, k) : namedWeaponDef(id, k); }
    const [base, roll] = String(id).split('~');
    const p = base.split('.');
    const rarity = roll ? ROLLED[roll[0]] : 'common', seed = roll ? roll.slice(1) : null;
    if (roll && (!rarity || !seed)) return null;
    if (p[0] === 'a' && p.length === 5) {
        const [, family, slot, model, t] = p, tier = +t, F = FAMILIES[family], m = MODELS[family]?.[slot]?.find(x => x.id === model);
        if (!F || !m || !(tier >= 1 && tier <= 5)) return null;
        const base0 = armourOf(family, slot, tier, rarity, m.both), stats = rollStats(family, slot, tier, rarity, seed, m.both), armour = base0 + (stats.armour ?? 0);
        delete stats.armour;
        const name = `${F.tiers[tier - 1]} ${m.name}`, suf = seed ? suffixFor({ ...stats, ...(armour > base0 ? { armour: armour - base0 } : {}) }) : '';
        const def = {
            id, name: suf ? `${name} ${suf}` : name, description: `${F.name} — ${SLOT_LABEL[slot].toLowerCase()}, ${F.tiers[tier - 1].toLowerCase()}.`,
            color: parseInt(F.colors[tier - 1].slice(1), 16), icon: family === 'cloth' || family === 'leather' ? 'itm_leather_armor' : 'itm_iron_armor',
            stackable: false, slot, tier, rarity, family, model, armour, stats, made: true, ...(m.both ? { both: true } : {}),
            wear: m.wear, wearColors: wearColorsOf(family, slot, m, tier), ...(m.todo ? { stand_in: true } : {}),
        };
        return Object.assign(def, priced(def, tier, rarity), { onUse: s => s.equipItem(id) });
    }
    if (p[0] === 'w' && p.length === 4) return weaponDef(id, p[1], p[2], +p[3], rarity, seed);
    if (p[0] === 'j' && p.length === 4) return jewelDef(id, p[1], p[2], +p[3], rarity, seed);
    if (p[0] === 'k' && p.length === 4) return cloakDef(id, p[1], p[2], +p[3], rarity, seed);
    if (p[0] === 'c' && p.length === 4) {
        const [, slot, model, t] = p, tier = +t, m = CLOTHING[slot]?.find(x => x.id === model);
        if (!m || !(tier >= 1 && tier <= 5)) return null;
        const stats = rollStats('cloth', slot, tier, rarity, seed);
        delete stats.armour;
        const name = `${CLOTH_TIERS[tier - 1]} ${m.name}`, suf = seed ? suffixFor(stats) : '';
        const def = {
            id, name: suf ? `${name} ${suf}` : name, description: `Clothing — worn under armour.`,
            color: parseInt(CLOTH_COLORS[tier - 1].slice(1), 16), icon: 'itm_leather_armor', stackable: false, slot, tier, rarity, family: 'clothing', model, armour: 0, stats, made: true,
            wear: m.wear, wearColors: { primary: CLOTH_COLORS[tier - 1] }, ...(DRESSES.has(model) ? { dress: true } : {}),
        };
        return Object.assign(def, priced(def, tier, rarity), { onUse: s => s.equipItem(id) });
    }
    return null;
}

/** Every base id (for audits, shops and loot tables): armour then clothing. */
export function allBases() {
    const out = [];
    for (const f of FAMILY_IDS) for (const s of ARMOUR_SLOTS) for (const m of MODELS[f][s]) for (let t = 1; t <= 5; t++) out.push(baseId(f, s, m.id, t));
    for (const s of ['shirt', 'trousers']) for (const m of CLOTHING[s]) for (let t = 1; t <= 5; t++) out.push(clothId(s, m.id, t));
    return out;
}
/** A random piece for loot: tier, and the rarity rolled by luck (0..1, higher = better odds). */
export function lootPiece(tier, { luck = 0, family = null, slot = null, rand = Math.random } = {}) {
    const f = family ?? FAMILY_IDS[Math.floor(rand() * FAMILY_IDS.length)], s = slot ?? ARMOUR_SLOTS[Math.floor(rand() * ARMOUR_SLOTS.length)];
    const ms = MODELS[f][s], m = ms[Math.floor(rand() * ms.length)];
    const x = rand() * (1 - luck * 0.5), rarity = x < 0.08 ? 'rare' : x < 0.3 ? 'uncommon' : 'common';
    return rollId(baseId(f, s, m.id, Math.max(1, Math.min(5, tier))), rarity, SEED36());
}

/** What a slain creature drops of armour (a loot table for loot.drop): now and then a rolled piece (and, rarer, a rolled weapon) of its level's tier
 *  (an elite: often, and luckier), and from an elite of the high lands, rarely, a named Epic or Legendary. */
export const ARMOUR_DROP = { CHANCE: 0.05, ELITE: 0.35, WEAPON: 0.02, WEAPON_ELITE: 0.15, JEWEL: 0.015, JEWEL_ELITE: 0.12, EPIC_AT: 30, EPIC: 0.04, LEGENDARY_AT: 40, LEGENDARY: 0.015 };
export function armourDrop(level = 1, { elite = false, rand = Math.random } = {}) {
    const tier = Math.max(1, Math.min(5, Math.ceil((level ?? 1) / 10))), out = [];
    if (rand() < (elite ? ARMOUR_DROP.ELITE : ARMOUR_DROP.CHANCE)) out.push({ id: lootPiece(tier, { luck: elite ? 0.4 : 0, rand }), chance: 1 });
    if (rand() < (elite ? ARMOUR_DROP.JEWEL_ELITE : ARMOUR_DROP.JEWEL)) out.push({ id: lootJewel(tier, { luck: elite ? 0.4 : 0, rand }), chance: 1 });
    if (rand() < (elite ? ARMOUR_DROP.WEAPON_ELITE : ARMOUR_DROP.WEAPON)) out.push({ id: lootWeapon(tier, { luck: elite ? 0.4 : 0, rand }), chance: 1 });
    if (elite) {
        const pick = r => { const ks = [...Object.keys(NAMED).filter(k => NAMED[k][3] === r), ...(r === 'legendary' ? Object.keys(NAMED_WEAPONS) : [])]; return namedId(ks[Math.floor(rand() * ks.length)]); };
        if (level >= ARMOUR_DROP.LEGENDARY_AT && rand() < ARMOUR_DROP.LEGENDARY) out.push({ id: pick('legendary'), chance: 1 });
        else if (level >= ARMOUR_DROP.EPIC_AT && rand() < ARMOUR_DROP.EPIC) out.push({ id: pick('epic'), chance: 1 });
    }
    return out;
}
/** A merchant's armour stock: the unrolled bases of the families it sells, tiers lo..hi, its first `models` models a slot. */
export function armourStock(families, { lo = 1, hi = 2, models = 1 } = {}) {
    const out = [];
    for (const f of families) for (const s of ARMOUR_SLOTS) for (const m of MODELS[f][s].slice(0, models)) for (let t = lo; t <= hi; t++) {
        const id = baseId(f, s, m.id, t), d = resolveItem(id);
        out.push({ id, price: d.buyPrice, currency: 'gold' });
    }
    return out;
}
/** Clothing for a tailor: every shirt and trousers model at tiers lo..hi. */
export function clothingStock({ lo = 1, hi = 2 } = {}) {
    const out = [];
    for (const s of ['shirt', 'trousers']) for (const m of CLOTHING[s]) for (let t = lo; t <= hi; t++) { const id = clothId(s, m.id, t); out.push({ id, price: resolveItem(id).buyPrice, currency: 'gold' }); }
    return out;
}

// ── The hand-made items in the table: their family and model (ids kept for saves) ───────────────────
// [slot it moves to (null: stays), family, model]
export const LEGACY = {
    gambeson: [null, 'cloth', 'gambeson'], leather_jerkin: [null, 'leather', 'jerkin'], chain_shirt: [null, 'mail', 'chain_shirt'],
    knights_tabard: [null, 'mail', 'tabard'], plate_cuirass: [null, 'heavy_plate', 'cuirass'], paladins_harness: [null, 'heavy_plate', 'plate_tabard'],
    pale_vestment: [null, 'cloth', 'vestment'], brigandine: [null, 'light_plate', 'brigandine'], blackened_cuirass: [null, 'heavy_plate', 'cuirass'],
    bronze_cuirass: [null, 'light_plate', 'breastplate'], gilded_cuirass: [null, 'heavy_plate', 'cuirass'], scholars_robe: [null, 'cloth', 'robe'],
    longcoat: [null, 'cloth', 'longcoat'], soldiers_armour: [null, 'light_plate', 'breastplate'], mage_robe: [null, 'cloth', 'hooded_robe'],
    ranger_jerkin: [null, 'leather', 'sleeved_jerkin'], rogue_vest: [null, 'leather', 'harness'], fur_harness: [null, 'leather', 'harness'],
    mercenary_hauberk: [null, 'mail', 'hauberk'], hunters_cloak: [null, 'leather', null], corrupted_hide_armor: [null, 'leather', 'jerkin'],
    violet_silk_robes: [null, 'cloth', 'robe'], tidecaller_robe: [null, 'cloth', 'robe'],
    silk_gown: ['shirt', 'clothing', 'gown'], linen_vest: ['shirt', 'clothing', 'vest'], work_apron: ['shirt', 'clothing', null], smiths_apron: ['shirt', 'clothing', null],
    linen_shirt: ['shirt', 'clothing', 'linen'], peasant_shirt: ['shirt', 'clothing', 'peasant'], wool_tunic: ['shirt', 'clothing', 'tunic'],
    patched_tunic: ['shirt', 'clothing', 'patched'], noble_doublet: ['shirt', 'clothing', 'doublet'], scholars_tunic: ['shirt', 'clothing', 'tunic'],
    monk_robe: ['shirt', 'clothing', 'monk_robe'], peasant_dress: ['shirt', 'clothing', 'dress'], noble_gown: ['shirt', 'clothing', 'noble_gown'],
    wool_trousers: ['trousers', 'clothing', 'trousers'], travellers_skirt: ['trousers', 'clothing', 'skirt'], linen_trousers: ['trousers', 'clothing', 'linen'],
    wool_breeches: ['trousers', 'clothing', 'breeches'], plaid_kilt: ['trousers', 'clothing', 'kilt'],
    plate_legharness: [null, 'heavy_plate', 'plate_legs'], steel_greaves: [null, 'light_plate', 'greaves'], blackened_greaves: [null, 'light_plate', 'greaves'],
    mail_coif: [null, 'mail', 'coif'], great_helm: [null, 'heavy_plate', 'great_helm'], feathered_cap: [null, 'leather', 'feathered_cap'],
    gold_circlet: [null, 'cloth', 'circlet'], kettle_hat: [null, 'mail', 'kettle'], bronze_helm: [null, 'light_plate', 'helmet'], linen_veil: [null, 'cloth', 'veil'],
    wide_brim_hat: [null, 'leather', 'wide_hat'], travellers_hood: [null, 'cloth', 'hood'], wizards_hat: [null, 'cloth', 'wizard_hat'],
    scholars_cowl: [null, 'cloth', 'hood'], fishers_hat: [null, 'leather', 'wide_hat'], bone_helm: [null, 'light_plate', 'helmet'], frostweave_hood: [null, 'cloth', 'hood'],
    leather_gloves: [null, 'leather', 'gloves'], steel_gauntlets: [null, 'light_plate', 'gauntlets'], plate_vambraces: [null, 'heavy_plate', 'plate_arms'],
    leather_bracers: [null, 'leather', 'bracers'], quilted_sleeves: [null, 'cloth', null], blackened_gauntlets: [null, 'light_plate', 'gauntlets'],
    forearm_wraps: [null, 'cloth', 'wraps'], wide_sleeves: [null, 'cloth', 'wide_sleeves'], puffed_sleeves: [null, 'cloth', 'puffed_sleeves'],
    sandals: [null, 'cloth', 'sandals'], soft_shoes: [null, 'cloth', 'shoes'], leather_boots: [null, 'leather', 'boots'], riding_boots: [null, 'leather', 'riding'],
    fur_boots: [null, 'leather', 'fur'], sabatons: [null, 'heavy_plate', 'sabatons'],
    leather_pauldron: [null, 'leather', 'pauldron'], steel_pauldrons: [null, 'light_plate', 'pauldrons'], fur_mantle: [null, 'cloth', 'mantle_fur'], bone_pauldron: [null, 'leather', 'bone'],
};
/** Fill the table's hand-made armour and clothing: family, model, the clothing slots, armour. */
export function classifyItems(table) {
    for (const [id, [slot, family, model]] of Object.entries(LEGACY)) {
        const d = table[id];
        if (!d) continue;
        if (slot) d.slot = slot;
        d.family = family;
        if (model) d.model = model;
        if (family === 'clothing') { d.armour = 0; if (DRESSES.has(model)) d.dress = true; }
        else { if (model && MODELS[family]?.[d.slot]?.find(x => x.id === model)?.both) d.both = true; d.armour ??= armourOf(family, d.slot, d.tier ?? 1, d.rarity ?? 'common', d.both); }
    }
}

// ── Wearing it: armour, drawbacks, proficiency ───────────────────────────────────────────────────────
// Proficiency levels 1–10 per family (systems/mastery.js points); each level takes 10% off the drawbacks and adds
// 2% armour. Grown by blows taken and foes felled in it; capped by talent (classes, data/talents.js) or a trainer.
export const PROF = { DRAW_OFF: 0.1, ARMOUR_ON: 0.02, HIT: 1, KILL: 3 };

/** What the worn armour does: { armour, speedMult, castMult, vigorMult, manaRegenMult, crit, vigorMax, noise, share } */
export function gearMods(equipment, items, levelOf = () => 1) {
    const out = { armour: 0, speedMult: 1, castMult: 1, vigorMult: 1, manaRegenMult: 1, crit: 0, vigorMax: 0, noise: 0, share: {} };
    let speed = 0, cast = 0, vigor = 0, mana = 0, noise = 0, armourPct = 0;
    for (const [slot, id] of Object.entries(equipment ?? {})) {
        const d = id && items[id];
        if (!d) continue;
        const st = d.mods ? { ...d.stats } : d.stats ?? {};   /* (a named piece's effect: its mods on top of its stats) */
        for (const [k, v] of Object.entries(d.mods ?? {})) st[k] = (st[k] ?? 0) + v;
        speed += st.speed ?? 0; out.crit += st.crit ?? 0; out.vigorMax += st.vigor ?? 0; mana += st.manaRegen ?? 0; cast -= st.castSpeed ?? 0; vigor -= st.vigorCost ?? 0; armourPct += st.armourPct ?? 0;
        const F = FAMILIES[d.family], cat = CATEGORY_OF[slot] ?? slot;
        if (!F || !ARMOUR_SLOTS.includes(cat)) { out.armour += d.armour ?? 0; continue; }
        const L = Math.max(1, levelOf(d.family)), w = (SLOT_SHARE[cat] ?? 0) * (SIDED.has(cat) && !d.both ? 0.5 : 1), off = Math.max(0, 1 - PROF.DRAW_OFF * (L - 1));
        out.share[d.family] = (out.share[d.family] ?? 0) + w;
        out.armour += Math.round((d.armour ?? 0) * (1 + PROF.ARMOUR_ON * (L - 1)));
        speed -= (F.draw.speed ?? 0) * w * off; cast += (F.draw.cast ?? 0) * w * off; vigor += (F.draw.vigor ?? 0) * w * off;
        mana -= (F.draw.mana ?? 0) * w * off; noise += (F.draw.noise ?? 0) * w * off;
    }
    out.armour = Math.round(out.armour * (1 + armourPct)); out.speedMult = Math.max(0.5, 1 + speed); out.castMult = Math.max(0.5, 1 + cast); out.vigorMult = Math.max(0.5, 1 + vigor);
    out.manaRegenMult = Math.max(0.2, 1 + mana); out.noise = noise;
    return out;
}
/** Damage after armour: K grows with the wearer's level, so armour matters as much at 40 as at 4. */
export const armourK = level => 60 + 15 * Math.max(1, level ?? 1);
export const afterArmour = (dmg, armour, level) => Math.max(1, Math.round(dmg * armourK(level) / (armourK(level) + Math.max(0, armour))));

// A trainer (an npc's `trainsArmour: { <family>: <highest ceiling taught> }`) raises a family's ceiling by one a
// session and teaches you up to it: gold and hours, cheaper with each of the trainer's quests done (as combos.js).
export const ARMOUR_TRAIN = { BASE: 60, PER_LEVEL: 55, HOURS: 1, HOURS_PER_LEVEL: 0.5, OFF_PER_QUEST: 0.15, OFF_MAX: 0.45 };
export function armourTrainCheck(stats, family, cap, relation = 0) {
    const level = stats.armourLevel(family), ceil = stats.armourCeiling(family), next = level + 1;
    const off = Math.min(ARMOUR_TRAIN.OFF_MAX, Math.max(0, relation) * ARMOUR_TRAIN.OFF_PER_QUEST);
    const price = Math.round((ARMOUR_TRAIN.BASE + ARMOUR_TRAIN.PER_LEVEL * level) * (1 - off)), hours = ARMOUR_TRAIN.HOURS + ARMOUR_TRAIN.HOURS_PER_LEVEL * level;
    if (level >= 10 || next > (cap ?? 10)) return { reason: level >= 10 ? 'max' : 'cap', level, ceil, price, hours };
    if ((stats.gold ?? 0) < price) return { reason: 'gold', level, ceil, price, hours };
    return { reason: null, level, next, ceil, price, hours };
}
export function trainArmour(stats, family, cap, relation = 0, pointsFor = L => 20 * L * (L - 1)) {
    const c = armourTrainCheck(stats, family, cap, relation);
    if (c.reason) return c;
    stats.gold -= c.price;
    stats.gameMinutes = (stats.gameMinutes ?? 0) + Math.round(c.hours * 60);
    (stats.armourTraining ??= {})[family] = Math.max(stats.armourTraining[family] ?? 0, c.next);
    (stats.mastery.armour ??= {})[family] = Math.max(stats.mastery.armour[family] ?? 0, pointsFor(c.next));
    stats._gear = null;
    return c;
}
