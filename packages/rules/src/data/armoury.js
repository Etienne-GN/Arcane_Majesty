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

// The def of a made id (null: not one of ours / malformed). Cached by the caller (items.js).
export function resolveItem(id) {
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
    let speed = 0, cast = 0, vigor = 0, mana = 0, noise = 0;
    for (const [slot, id] of Object.entries(equipment ?? {})) {
        const d = id && items[id];
        if (!d) continue;
        const st = d.stats ?? {};
        speed += st.speed ?? 0; out.crit += st.crit ?? 0; out.vigorMax += st.vigor ?? 0; mana += st.manaRegen ?? 0;
        const F = FAMILIES[d.family], cat = CATEGORY_OF[slot] ?? slot;
        if (!F || !ARMOUR_SLOTS.includes(cat)) { out.armour += d.armour ?? 0; continue; }
        const L = Math.max(1, levelOf(d.family)), w = (SLOT_SHARE[cat] ?? 0) * (SIDED.has(cat) && !d.both ? 0.5 : 1), off = Math.max(0, 1 - PROF.DRAW_OFF * (L - 1));
        out.share[d.family] = (out.share[d.family] ?? 0) + w;
        out.armour += Math.round((d.armour ?? 0) * (1 + PROF.ARMOUR_ON * (L - 1)));
        speed -= (F.draw.speed ?? 0) * w * off; cast += (F.draw.cast ?? 0) * w * off; vigor += (F.draw.vigor ?? 0) * w * off;
        mana -= (F.draw.mana ?? 0) * w * off; noise += (F.draw.noise ?? 0) * w * off;
    }
    out.speedMult = Math.max(0.5, 1 + speed); out.castMult = 1 + cast; out.vigorMult = 1 + vigor;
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
