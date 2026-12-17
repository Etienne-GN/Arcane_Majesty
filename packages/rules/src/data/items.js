import { scrollItems } from './recipeScrolls.js';
import { classifyItems, resolveItem, armourStock, clothingStock, weaponStock, uniqueWeapons, jewelStock, cloakStock } from './armoury.js';
import { STYLES, STYLE_IDS } from './styles.js';
import { SPELLS } from './spells.js';
import { SCROLL_SPELLS, spellScrollId, scrollPrice, guildScrolls } from '../systems/spellLearning.js';

// Satchel tier progression (Weathered Pouch → Void-Fold)
export const SATCHEL_TIERS = [
    { tier: 1, name: 'Weathered Pouch',    slots: 10 },
    { tier: 2, name: 'Expanded Haversack', slots: 20 },
    { tier: 3, name: 'Runic Satchel',      slots: 35 },
    { tier: 4, name: 'Void-Fold',          slots: 60 },
];

// Enchantment types (pre-rolled on T3+ weapons)
export const ENCHANTS = {
    resonant:     { id: 'resonant',     name: 'Resonant',     description: 'Physical hits reduce active spell cooldowns by 300ms.',   color: 0x44aaff },
    arcane_surge: { id: 'arcane_surge', name: 'Arcane Surge', description: '10% chance on hit to restore 3 MP.',                     color: 0xcc88ff },
    flame_kissed: { id: 'flame_kissed', name: 'Flame-Kissed', description: 'Hits deal bonus fire damage equal to STR × 0.6.',         color: 0xff6600 },
    vampiric:     { id: 'vampiric',     name: 'Vampiric',     description: 'Steal 15% of damage dealt as HP.',                       color: 0xcc0044 },
    swiftness:    { id: 'swiftness',    name: 'Swiftness',    description: 'Attack cooldown reduced by 15%.',                        color: 0x88ffcc },
    void_touched: { id: 'void_touched', name: 'Void-Touched', description: '+40% damage vs shadow and void enemies.',                color: 0x6600cc },
    frostbitten:  { id: 'frostbitten',  name: 'Frostbitten',  description: '20% chance on hit to make the target Cold (slowed).',     color: 0x88ddff },
    scorching:    { id: 'scorching',    name: 'Scorching',    description: '20% chance on hit to set the target Burning.',             color: 0xff4400 },
    tidal:        { id: 'tidal',        name: 'Tidal',        description: '30% chance on hit to soak the target (Wet).',              color: 0x2f7fd0 },
    stormcall:    { id: 'stormcall',    name: 'Stormcall',    description: '+50% damage vs Wet targets.',                              color: 0xffee44 },
    tempest:      { id: 'tempest',      name: 'Tempest',      description: '8% chance on hit to Shock (stun) the target.',             color: 0xffff88 },
    venomous:     { id: 'venomous',     name: 'Venomous',     description: '20% chance on hit to Poison the target.',                  color: 0x44cc00 },
    keen:         { id: 'keen',         name: 'Keen',         description: '+8% critical hit chance.',                                 color: 0xdddddd },
    lifebloom:    { id: 'lifebloom',    name: 'Lifebloom',    description: 'Killing blows restore 8 HP.',                              color: 0x44ff88 },
    hunters_bane: { id: 'hunters_bane', name: "Hunter's Bane", description: '+30% damage vs beasts.',                                  color: 0x886644 },
    radiant:      { id: 'radiant',      name: 'Radiant',      description: '+40% damage vs the undead.',                               color: 0xffeeaa },
    silvered:     { id: 'silvered',     name: 'Silvered',     description: '+30% damage vs corrupted creatures.',                      color: 0xccccdd },
};

// Enemy families for the bane enchantments (matched against the enemy type id).
export const ENEMY_FAMILIES = {
    beast:     /wolf|boar|bear|deer|fox|rat|rabbit|lion|elk|shark|frog|toad|heron|crab|spider|bat|hawk|vulture|lizard|crow|cat|goat|moth|mouse|pig|cow|llama|sheep|chicken|turkey|shiba/,
    undead:    /skeleton|wraith|revenant|cursed_knight|soul_eater|wendigo|frost_shade|mirror_shade|grave/,
    corrupted: /corrupt|plague|rot_|blight|void_fox|void_crawler|dark_deer|hollow_cat/,
};

// Merchant catalog — T1-T2 weapons + consumables + tools + armor.
// Prices in gold (glint, the old arcane coin, merged into gold in 0.63 — data/economy.js).
export const MERCHANT_CATALOG = [
    { id: 'empty_bottle',          price: 4,   currency: 'gold' },
    { id: 'health_potion',         price: 18,  currency: 'gold' },
    { id: 'mana_potion',           price: 20,  currency: 'gold' },
    { id: 'forest_herb',           price: 7,   currency: 'gold' },
    { id: 'iron_axe',              price: 32,  currency: 'gold' },
    { id: 'iron_pickaxe',          price: 36,  currency: 'gold' },
    { id: 'fishing_rod',           price: 25,  currency: 'gold' },
    { id: 'sickle',                price: 22,  currency: 'gold' },
    { id: 'torch',                 price: 6,   currency: 'gold' },
    { id: 'sea_salt',              price: 5,   currency: 'gold' },
    { id: 'scholars_cowl',         price: 60,  currency: 'gold' },
    { id: 'scholars_tunic',        price: 70,  currency: 'gold' },
    { id: 'iron_ring',             price: 30,  currency: 'gold' },
    { id: 'expanded_haversack',    price: 90,  currency: 'gold' },
    { id: 'tent',                  price: 85,  currency: 'gold' },
    // T1 weapons
    { id: 'novice_staff',          price: 80,  currency: 'gold' },
    { id: 'weathered_sage_staff',  price: 65,  currency: 'gold' },
    { id: 'iron_spell_blade',      price: 70,  currency: 'gold' },
    { id: 'etched_shortsword',     price: 44,  currency: 'gold' },
    { id: 'crude_dagger',          price: 38,  currency: 'gold' },
    { id: 'shadow_shiv',           price: 55,  currency: 'gold' },
    { id: 'carved_shortbow',       price: 58,  currency: 'gold' },
    { id: 'hunters_shortbow',      price: 52,  currency: 'gold' },
    { id: 'willow_wand',           price: 60,  currency: 'gold' },
    { id: 'ash_bo',                price: 55,  currency: 'gold' },
    { id: 'hunting_spear',         price: 70,  currency: 'gold' },
    { id: 'iron_mace',             price: 75,  currency: 'gold' },
    { id: 'hand_axe',              price: 70,  currency: 'gold' },
    { id: 'wooden_shield',         price: 50,  currency: 'gold' },
    { id: 'light_crossbow',        price: 95,  currency: 'gold' },
    // Combat C5: arrows and bolts by ten, feathers by five
    { id: 'basic_arrow',           price: 8,   currency: 'gold', qty: 10 },
    { id: 'bolt',                  price: 12,  currency: 'gold', qty: 10 },
    { id: 'feather',               price: 4,   currency: 'gold', qty: 5 },
    { id: 'small_quiver',          price: 25,  currency: 'gold' },
    { id: 'back_scabbard',         price: 30,  currency: 'gold' },
    // T2 weapons
    { id: 'adepts_spire',          price: 200, currency: 'gold' },
    { id: 'mossy_branch_staff',    price: 175, currency: 'gold' },
    { id: 'claymore',              price: 210, currency: 'gold' },
    { id: 'battle_axe',            price: 230, currency: 'gold' },
    { id: 'spell_blade',           price: 180, currency: 'gold' },
    { id: 'arcane_saber',          price: 165, currency: 'gold' },
    { id: 'umbral_dagger',         price: 160, currency: 'gold' },
    { id: 'phantom_blade',         price: 155, currency: 'gold' },
    { id: 'resonance_bow',         price: 200, currency: 'gold' },
    { id: 'forest_longbow',        price: 140, currency: 'gold' },
    // Recipe scrolls — shown once your craft rank of that kind reaches `requires.rank`
    { id: 'recipe_hearty_stew',      price: 90,  currency: 'gold', requires: { kind: 'cooking', rank: 1 } },
    { id: 'recipe_moonpetal_elixir', price: 120, currency: 'gold', requires: { kind: 'alchemy', rank: 2 } },
    { id: 'recipe_anglers_platter',  price: 140, currency: 'gold', requires: { kind: 'cooking', rank: 2 } },
];

// W5: a cartographer's stock (shop NPCs with `catalog: 'cartographer'`)
export const CARTOGRAPHER_CATALOG = [
    { id: 'chart_thaloria',  price: 40, currency: 'gold' },
    { id: 'chart_east_road', price: 60, currency: 'gold' },
];
// Combat C3: style manuals. The Archivist's Guild sells the ones no Thaloria
// teacher teaches (the sergeant teaches Guard, the smith Crusher).
export const MANUAL_PRICE = 150;
export const manualId = styleId => `manual_${styleId}`;
export const GUILD_CATALOG = ['reaver', 'shadow', 'lancer', 'spinning_staff', 'berserker', 'bulwark', 'brawler',
                               'hunter', 'marksman', 'quickcast', 'channeler', 'hex', 'warder']   // C4: range and magic; Hex and Warder's skills come later
    .map(id => ({ id: manualId(id), price: MANUAL_PRICE, currency: 'gold' }));
export const ARMOURER_CATALOG = [
    { id: 'gambeson', price: 40, currency: 'gold' },
    { id: 'leather_jerkin', price: 45, currency: 'gold' },
    { id: 'chain_shirt', price: 110, currency: 'gold' },
    { id: 'knights_tabard', price: 140, currency: 'gold' },
    { id: 'plate_cuirass', price: 260, currency: 'gold' },
    { id: 'silk_gown', price: 182, currency: 'gold' },
    { id: 'mail_coif', price: 55, currency: 'gold' },
    { id: 'great_helm', price: 150, currency: 'gold' },
    { id: 'feathered_cap', price: 30, currency: 'gold' },
    { id: 'gold_circlet', price: 160, currency: 'gold' },
    { id: 'leather_gloves', price: 20, currency: 'gold' },
    { id: 'steel_gauntlets', price: 90, currency: 'gold' },
    { id: 'leather_bracers', price: 25, currency: 'gold' },
    { id: 'wool_trousers', price: 15, currency: 'gold' },
    { id: 'travellers_skirt', price: 18, currency: 'gold' },
    { id: 'sandals', price: 8, currency: 'gold' },
    { id: 'leather_boots', price: 25, currency: 'gold' },
    { id: 'riding_boots', price: 60, currency: 'gold' },
    { id: 'sabatons', price: 120, currency: 'gold' },
    { id: 'leather_pauldron', price: 22, currency: 'gold' },
    { id: 'steel_pauldrons', price: 95, currency: 'gold' },
    { id: 'fur_mantle', price: 45, currency: 'gold' },
    { id: 'travelling_cloak', price: 35, currency: 'gold' },
    { id: 'backpack_item', price: 30, currency: 'gold' },
    { id: 'smiths_apron', price: 113, currency: 'gold' },
    { id: 'brigandine', price: 205, currency: 'gold' },
    { id: 'blackened_cuirass', price: 300, currency: 'gold' },
    { id: 'bronze_cuirass', price: 220, currency: 'gold' },
    { id: 'steel_greaves', price: 190, currency: 'gold' },
    { id: 'blackened_greaves', price: 248, currency: 'gold' },
    { id: 'kettle_hat', price: 103, currency: 'gold' },
    { id: 'bronze_helm', price: 136, currency: 'gold' },
    { id: 'blackened_gauntlets', price: 225, currency: 'gold' },
    { id: 'steel_tassets', price: 140, currency: 'gold' },
    { id: 'plate_vambraces', price: 240, currency: 'gold' },
    { id: 'plate_legharness', price: 280, currency: 'gold' },
    { id: 'paladins_harness', price: 420, currency: 'gold' },
    { id: 'steel_gorget', price: 103, currency: 'gold' },
    { id: 'soldiers_armour', price: 120, currency: 'gold' },
    { id: 'silver_necklace', price: 45, currency: 'gold' },
    { id: 'gold_earrings', price: 40, currency: 'gold' },
    { id: 'eyepatch', price: 6, currency: 'gold' },
    { id: 'gold_crown', price: 600, currency: 'gold' },
    { id: 'ranger_jerkin', price: 110, currency: 'gold' },
    { id: 'rogue_vest', price: 120, currency: 'gold' },
    { id: 'fur_harness', price: 90, currency: 'gold' },
    { id: 'mercenary_hauberk', price: 260, currency: 'gold' },
    { id: 'fur_boots', price: 30, currency: 'gold' },
    { id: 'bone_pauldron', price: 70, currency: 'gold' },
    { id: 'potion_belt', price: 60, currency: 'gold' },
    { id: 'alchemist_goggles', price: 55, currency: 'gold' },
    /* worked materials (Harvest): for those who make rather than mine — dearer than their sell price, no loop */
    { id: 'iron_ingot', price: 38, currency: 'gold' },
    { id: 'silver_ingot', price: 92, currency: 'gold' },
    { id: 'leather', price: 28, currency: 'gold' },
];
// The tailor's stock (shops whose name says tailor/clothier): everyday clothes, hats, cloaks, belts and scarves
export const TAILOR_CATALOG = [
    { id: 'wool_trousers', price: 15, currency: 'gold' },
    { id: 'travellers_skirt', price: 18, currency: 'gold' },
    { id: 'feathered_cap', price: 30, currency: 'gold' },
    { id: 'silk_gown', price: 182, currency: 'gold' },
    { id: 'travelling_cloak', price: 35, currency: 'gold' },
    { id: 'linen_vest', price: 30, currency: 'gold' },
    { id: 'work_apron', price: 48, currency: 'gold' },
    { id: 'pale_vestment', price: 55, currency: 'gold' },
    { id: 'wool_breeches', price: 67, currency: 'gold' },
    { id: 'plaid_kilt', price: 22, currency: 'gold' },
    { id: 'linen_veil', price: 42, currency: 'gold' },
    { id: 'wide_brim_hat', price: 18, currency: 'gold' },
    { id: 'travellers_hood', price: 56, currency: 'gold' },
    { id: 'fur_cloak', price: 130, currency: 'gold' },
    { id: 'short_cape', price: 40, currency: 'gold' },
    { id: 'quilted_sleeves', price: 12, currency: 'gold' },
    { id: 'linen_shirt', price: 30, currency: 'gold' },
    { id: 'peasant_shirt', price: 6, currency: 'gold' },
    { id: 'scholars_robe', price: 70, currency: 'gold' },
    { id: 'wool_tunic', price: 16, currency: 'gold' },
    { id: 'soft_shoes', price: 10, currency: 'gold' },
    { id: 'rope_belt', price: 20, currency: 'gold' },
    { id: 'belt_and_pouches', price: 105, currency: 'gold' },
    { id: 'silk_sash', price: 75, currency: 'gold' },
    { id: 'wool_scarf', price: 30, currency: 'gold' },
    { id: 'longcoat', price: 90, currency: 'gold' },
    { id: 'linen_trousers', price: 8, currency: 'gold' },
    { id: 'leather_belt', price: 12, currency: 'gold' },
    { id: 'wizards_hat', price: 80, currency: 'gold' },
    { id: 'shoulder_bag', price: 18, currency: 'gold' },
    { id: 'mage_robe', price: 140, currency: 'gold' },
    { id: 'monk_robe', price: 45, currency: 'gold' },
    { id: 'noble_doublet', price: 220, currency: 'gold' },
    { id: 'noble_gown', price: 240, currency: 'gold' },
    { id: 'peasant_dress', price: 14, currency: 'gold' },
    { id: 'patched_tunic', price: 8, currency: 'gold' },
    { id: 'forearm_wraps', price: 6, currency: 'gold' },
    { id: 'wide_sleeves', price: 40, currency: 'gold' },
    { id: 'puffed_sleeves', price: 50, currency: 'gold' },
    { id: 'hood_down', price: 18, currency: 'gold' },
    { id: 'prayer_beads', price: 25, currency: 'gold' },
    { id: 'hooded_cloak', price: 45, currency: 'gold' },
    { id: 'linen', price: 22, currency: 'gold' },
    { id: 'silk_cloth', price: 58, currency: 'gold' },
    { id: 'fur', price: 30, currency: 'gold' },
];
// a farmstead's produce (2026-12-06: the farmer by the road — apps/amo3d content/world/wayside.js)
export const FARM_CATALOG = [
    { id: 'carrot', price: 3, currency: 'gold' },
    { id: 'cabbage', price: 3, currency: 'gold' },
    { id: 'potato', price: 3, currency: 'gold' },
    { id: 'fresh_egg', price: 3, currency: 'gold' },
    { id: 'fresh_milk', price: 4, currency: 'gold' },
    { id: 'honeyberry', price: 9, currency: 'gold' },   /* (sells for 6: never below that, favoured or not) */
    { id: 'travel_provisions', price: 26, currency: 'gold' },
];
// (0.66 Armoury) the made bases on the shelves: the armourer's metal, the tailor's cloth, leather and clothing (tiers 1–2)
ARMOURER_CATALOG.push(...armourStock(['mail', 'light_plate', 'heavy_plate']));
TAILOR_CATALOG.push(...armourStock(['cloth', 'leather']), ...clothingStock(), ...cloakStock());
MERCHANT_CATALOG.push(...weaponStock(), ...jewelStock());   /* (the weapons: tiers 1–2 of each type's first two models) */
export const CATALOGS = { cartographer: CARTOGRAPHER_CATALOG, guild: GUILD_CATALOG, armourer: ARMOURER_CATALOG, tailor: TAILOR_CATALOG, farm: FARM_CATALOG };

const ITEM_TABLE = {
    // ── Eldoria's Prophecy: the story's own things (never sold, never dropped) ──
    eldrins_journal: {
        id: 'eldrins_journal', name: "Eldrin's Journal", description: 'Years of notes on the erasure, and the coordinates the vision gave: where the Heartstone was hidden.',
        color: 0x6a4a2a, icon: 'itm_book', stackable: false, quest: true, buyPrice: 0, sellPrice: 0,
    },
    heartstone: {
        id: 'heartstone', name: 'The Heart Stone of Creation', description: 'Warm in the hand, and heavier than a stone that size should be. It read your hand before it let you take it. It is yours to keep — for a long time.',
        color: 0xffd890, icon: 'itm_glowing_dust', stackable: false, quest: true, buyPrice: 0, sellPrice: 0,
    },
    // ── Clothing and armour, one body part each (3D) ─────────────────────────
    gambeson: {
        id: 'gambeson', name: "Gambeson", description: "A quilted padded coat. Warm, and it turns a glancing blow.",
        color: 0xb8a47a, icon: 'itm_leather_armor', stackable: false, slot: 'body', tier: 1, rarity: 'common',
        wear: 'gambeson', wearColors: { primary: '#b8a47a' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 40, sellPrice: 13,
        onUse: (stats) => stats.equipItem('gambeson'),
    },
    leather_jerkin: {
        id: 'leather_jerkin', name: "Leather Jerkin", description: "A sleeveless jerkin laced over a linen shirt — a hunter’s or a ranger’s.",
        color: 0x6a4428, icon: 'itm_leather_armor', stackable: false, slot: 'body', tier: 1, rarity: 'common',
        wear: 'leather_jerkin', wearColors: { primary: '#6a4428' },   // 3D: the Forge part it puts on
        stats: { agility: 1 }, buyPrice: 45, sellPrice: 15,
        onUse: (stats) => stats.equipItem('leather_jerkin'),
    },
    chain_shirt: {
        id: 'chain_shirt', name: "Chain Shirt", description: "Riveted mail to mid-thigh. Heavy on the shoulders, hard to cut through.",
        color: 0x8a8e96, icon: 'itm_iron_armor', stackable: false, slot: 'body', tier: 2, rarity: 'uncommon',
        wear: 'chain_shirt', wearColors: { primary: '#8a8e96' },   // 3D: the Forge part it puts on
        stats: { stamina: 2 }, buyPrice: 110, sellPrice: 36,
        onUse: (stats) => stats.equipItem('chain_shirt'),
    },
    knights_tabard: {
        id: 'knights_tabard', name: "Knight’s Tabard", description: "Mail under a long blue tabard with a gold sigil, as the Thalorian guard wear it.",
        color: 0x2a4a8a, icon: 'itm_iron_armor', stackable: false, slot: 'body', tier: 2, rarity: 'uncommon',
        wear: 'tabard', wearColors: { primary: '#2a4a8a' },   // 3D: the Forge part it puts on
        stats: { stamina: 2, strength: 1 }, buyPrice: 140, sellPrice: 46,
        onUse: (stats) => stats.equipItem('knights_tabard'),
    },
    plate_cuirass: {
        id: 'plate_cuirass', name: "Plate Cuirass", description: "A polished breastplate and backplate with tassets over a padded coat.",
        color: 0xb8bcc4, icon: 'itm_iron_armor', stackable: false, slot: 'body', tier: 3, rarity: 'rare',
        wear: 'plate_cuirass', wearColors: { primary: '#b8bcc4' },   // 3D: the Forge part it puts on
        stats: { stamina: 3, strength: 1 }, buyPrice: 260, sellPrice: 86,
        onUse: (stats) => stats.equipItem('plate_cuirass'),
    },
    silk_gown: {
        id: 'silk_gown', name: "Silk Gown", description: "A fitted gown to the ground with a gold neckline. Court wear, not road wear.",
        color: 0x6a2a5a, icon: 'itm_mantua', stackable: false, slot: 'body', tier: 2, rarity: 'uncommon',
        wear: 'gown', wearColors: { primary: '#6a2a5a' },   // 3D: the Forge part it puts on
        stats: { intelligence: 2 }, buyPrice: 120, sellPrice: 87,
        onUse: (stats) => stats.equipItem('silk_gown'),
    },
    mail_coif: {
        id: 'mail_coif', name: "Mail Coif", description: "A hood of mail that frames the face and falls over the shoulders.",
        color: 0x8a8e96, icon: 'itm_headgear_01', stackable: false, slot: 'head', tier: 2, rarity: 'uncommon',
        wear: 'coif', wearColors: { primary: '#8a8e96' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 55, sellPrice: 18,
        onUse: (stats) => stats.equipItem('mail_coif'),
    },
    great_helm: {
        id: 'great_helm', name: "Great Helm", description: "A flat-topped barrel helm with a narrow eye slit and a gold cross.",
        color: 0xa8acb4, icon: 'itm_headgear_01', stackable: false, slot: 'head', tier: 3, rarity: 'rare',
        wear: 'great_helm', wearColors: { primary: '#a8acb4' },   // 3D: the Forge part it puts on
        stats: { stamina: 2 }, buyPrice: 150, sellPrice: 50,
        onUse: (stats) => stats.equipItem('great_helm'),
    },
    feathered_cap: {
        id: 'feathered_cap', name: "Feathered Cap", description: "A soft cap tilted to one side, with a long feather.",
        color: 0x2a5a3a, icon: 'itm_hat', stackable: false, slot: 'head', tier: 1, rarity: 'common',
        wear: 'feathered_cap', wearColors: { primary: '#2a5a3a' },   // 3D: the Forge part it puts on
        stats: { agility: 1 }, buyPrice: 30, sellPrice: 10,
        onUse: (stats) => stats.equipItem('feathered_cap'),
    },
    gold_circlet: {
        id: 'gold_circlet', name: "Gold Circlet", description: "A thin gold band with a pale gem that holds a little light.",
        color: 0xe8c878, icon: 'itm_circlet', stackable: false, slot: 'head', tier: 2, rarity: 'uncommon',
        wear: 'circlet', wearColors: { primary: '#e8c878' },   // 3D: the Forge part it puts on
        stats: { intelligence: 2 }, buyPrice: 160, sellPrice: 53,
        onUse: (stats) => stats.equipItem('gold_circlet'),
    },
    leather_gloves: {
        id: 'leather_gloves', name: "Leather Gloves", description: "Short leather gloves with a cuff.",
        color: 0x4a3020, icon: 'itm_leather_armor', stackable: false, slot: 'arms', tier: 1, rarity: 'common',
        wear: 'gloves', wearColors: { primary: '#4a3020' },   // 3D: the Forge part it puts on
        stats: { agility: 1 }, buyPrice: 20, sellPrice: 6,
        onUse: (stats) => stats.equipItem('leather_gloves'),
    },
    steel_gauntlets: {
        id: 'steel_gauntlets', name: "Steel Gauntlets", description: "Steel vambraces and articulated gauntlets over mail sleeves.",
        color: 0xa8acb4, icon: 'itm_iron_armor', stackable: false, slot: 'arms', tier: 2, rarity: 'uncommon',
        wear: 'gauntlets', wearColors: { primary: '#a8acb4' },   // 3D: the Forge part it puts on
        stats: { strength: 1, stamina: 1 }, buyPrice: 90, sellPrice: 30,
        onUse: (stats) => stats.equipItem('steel_gauntlets'),
    },
    // (0.66 Raiment: the knight's and the paladin's full harness, after the user's sheet)
    plate_vambraces: {
        id: 'plate_vambraces', name: "Plate Arms", description: "Rerebraces, elbow cops edged in gold and gauntlets — steel from the shoulder to the fingers.",
        color: 0xa9afb8, icon: 'itm_iron_armor', stackable: false, slot: 'arms', tier: 3, rarity: 'rare',
        wear: 'plate_arms', wearColors: { primary: '#a9afb8', trim: '#c9a24a' },   // 3D: the part it puts on
        stats: { strength: 2, stamina: 2 }, buyPrice: 240, sellPrice: 80,
        onUse: (stats) => stats.equipItem('plate_vambraces'),
    },
    plate_legharness: {
        id: 'plate_legharness', name: "Plate Legs", description: "Cuisses, knee cops and greaves, the whole leg in steel.",
        color: 0xa9afb8, icon: 'itm_iron_armor', stackable: false, slot: 'legs', tier: 3, rarity: 'rare',
        wear: 'plate_legs', wearColors: { primary: '#a9afb8', dark: '#5c616a', trim: '#c9a24a' },   // 3D: the part it puts on
        stats: { stamina: 3, strength: 1 }, buyPrice: 280, sellPrice: 93,
        onUse: (stats) => stats.equipItem('plate_legharness'),
    },
    paladins_harness: {
        id: 'paladins_harness', name: "Paladin's Harness", description: "A gold-edged breastplate under a blue tabard with a golden sun, a mail skirt below.",
        color: 0x2a4a8a, icon: 'itm_iron_armor', stackable: false, slot: 'body', tier: 4, rarity: 'epic',
        wear: 'paladin_plate', wearColors: { primary: '#2a4a8a', steel: '#b8bcc4', trim: '#d4a84a' },   // 3D: the part it puts on
        stats: { stamina: 4, strength: 2, intelligence: 1 }, buyPrice: 420, sellPrice: 140,
        onUse: (stats) => stats.equipItem('paladins_harness'),
    },
    leather_bracers: {
        id: 'leather_bracers', name: "Leather Bracers", description: "Leather bracers banded in brass.",
        color: 0x5a3520, icon: 'itm_leather_armor', stackable: false, slot: 'arms', tier: 1, rarity: 'common',
        wear: 'bracers', wearColors: { primary: '#5a3520' },   // 3D: the Forge part it puts on
        stats: { agility: 1 }, buyPrice: 25, sellPrice: 8,
        onUse: (stats) => stats.equipItem('leather_bracers'),
    },
    wool_trousers: {
        id: 'wool_trousers', name: "Wool Trousers", description: "Plain, warm, hard-wearing.",
        color: 0x3a3028, icon: 'itm_leather_armor', stackable: false, slot: 'legs', tier: 1, rarity: 'common',
        wear: 'trousers', wearColors: { primary: '#3a3028' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 15, sellPrice: 5,
        onUse: (stats) => stats.equipItem('wool_trousers'),
    },
    travellers_skirt: {
        id: 'travellers_skirt', name: "Traveller’s Skirt", description: "A long split skirt for walking and riding.",
        color: 0x5a4a3a, icon: 'itm_leather_armor', stackable: false, slot: 'legs', tier: 1, rarity: 'common',
        wear: 'skirt', wearColors: { primary: '#5a4a3a' },   // 3D: the Forge part it puts on
        stats: { agility: 1 }, buyPrice: 18, sellPrice: 6,
        onUse: (stats) => stats.equipItem('travellers_skirt'),
    },
    sandals: {
        id: 'sandals', name: "Sandals", description: "Leather soles and straps — for the warm south.",
        color: 0x8a6a44, icon: 'itm_leather_armor', stackable: false, slot: 'feet', tier: 1, rarity: 'common',
        wear: 'sandals', wearColors: { primary: '#8a6a44' },   // 3D: the Forge part it puts on
        stats: { agility: 1 }, buyPrice: 8, sellPrice: 2,
        onUse: (stats) => stats.equipItem('sandals'),
    },
    leather_boots: {
        id: 'leather_boots', name: "Leather Boots", description: "Sturdy calf-high boots.",
        color: 0x5a3520, icon: 'itm_leather_armor', stackable: false, slot: 'feet', tier: 1, rarity: 'common',
        wear: 'boots', wearColors: { primary: '#5a3520' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 25, sellPrice: 8,
        onUse: (stats) => stats.equipItem('leather_boots'),
    },
    riding_boots: {
        id: 'riding_boots', name: "Riding Boots", description: "Tall glossy boots to the knee with a turned-down cuff.",
        color: 0x2a1e16, icon: 'itm_leather_armor', stackable: false, slot: 'feet', tier: 2, rarity: 'uncommon',
        wear: 'riding_boots', wearColors: { primary: '#2a1e16' },   // 3D: the Forge part it puts on
        stats: { agility: 1, stamina: 1 }, buyPrice: 60, sellPrice: 20,
        onUse: (stats) => stats.equipItem('riding_boots'),
    },
    sabatons: {
        id: 'sabatons', name: "Sabatons", description: "Steel foot armour in overlapping lames, greaves up the shin.",
        color: 0xa8acb4, icon: 'itm_iron_armor', stackable: false, slot: 'feet', tier: 3, rarity: 'rare',
        wear: 'sabatons', wearColors: { primary: '#a8acb4' },   // 3D: the Forge part it puts on
        stats: { stamina: 2 }, buyPrice: 120, sellPrice: 40,
        onUse: (stats) => stats.equipItem('sabatons'),
    },
    leather_pauldron: {
        id: 'leather_pauldron', name: "Leather Pauldron", description: "A single hardened-leather pauldron on the right shoulder.",
        color: 0x3e2416, icon: 'itm_leather_armor', stackable: false, slot: 'shoulders', tier: 1, rarity: 'common',
        wear: 'pauldron', wearColors: { primary: '#3e2416' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 22, sellPrice: 7,
        onUse: (stats) => stats.equipItem('leather_pauldron'),
    },
    steel_pauldrons: {
        id: 'steel_pauldrons', name: "Steel Pauldrons", description: "A pair of steel pauldrons trimmed in brass.",
        color: 0x9aa0a8, icon: 'itm_iron_armor', stackable: false, slot: 'shoulders', tier: 2, rarity: 'uncommon',
        wear: 'steel_pauldrons', wearColors: { primary: '#9aa0a8' },   // 3D: the Forge part it puts on
        stats: { stamina: 2 }, buyPrice: 95, sellPrice: 31,
        onUse: (stats) => stats.equipItem('steel_pauldrons'),
    },
    fur_mantle: {
        id: 'fur_mantle', name: "Fur Mantle", description: "A thick fur collar clasped at the throat. The Graywatch nights are long.",
        color: 0x6a5a48, icon: 'itm_fur', stackable: false, slot: 'shoulders', tier: 1, rarity: 'common',
        wear: 'fur_mantle', wearColors: { primary: '#6a5a48' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 45, sellPrice: 15,
        onUse: (stats) => stats.equipItem('fur_mantle'),
    },
    travelling_cloak: {
        id: 'travelling_cloak', name: "Travelling Cloak", description: "A long wool cloak for the road.",
        color: 0x2a1a2a, icon: 'itm_mantua', stackable: false, slot: 'back', tier: 1, rarity: 'common',
        wear: 'travelling_cloak', wearSlot: 'cape', wearColors: { primary: '#2a1a2a' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 35, sellPrice: 11,
        onUse: (stats) => stats.equipItem('travelling_cloak'),
    },
    backpack_item: {
        id: 'backpack_item', name: "Pack", description: "A canvas pack on two straps.",
        color: 0x5a4a32, icon: 'itm_pouch', stackable: false, slot: 'back', tier: 1, rarity: 'common',
        wear: 'backpack', wearColors: { primary: '#5a4a32' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 30, sellPrice: 10,
        onUse: (stats) => stats.equipItem('backpack_item'),
    },
    // ── More clothing (autonomous run 2, 2026-12-05): new Forge garments, metal finishes (blackened, bronze, gilded),
    //    neck and waist pieces worn in the accessory slots (wearSlot names the part slot) ──
    linen_vest: {
        id: 'linen_vest', name: "Linen Vest", description: "A buttoned waistcoat over a white shirt — a townsman’s Sunday best.",
        color: 0x5a2a1e, icon: 'itm_leather_armor', stackable: false, slot: 'body', tier: 1, rarity: 'common',
        wear: 'vest', wearColors: { primary: '#5a2a1e', shirt: '#e0d8c8' },   // 3D: the Forge part it puts on
        stats: { intelligence: 1 }, buyPrice: 30, sellPrice: 10,
        onUse: (stats) => stats.equipItem('linen_vest'),
    },
    work_apron: {
        id: 'work_apron', name: "Work Apron", description: "Heavy canvas from the chest to the knee. It has seen ash, flour and worse.",
        color: 0xd8d0bc, icon: 'itm_leather_armor', stackable: false, slot: 'body', tier: 1, rarity: 'common',
        wear: 'apron', wearColors: { primary: '#d8d0bc', shirt: '#7a5a3a' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 12, sellPrice: 23,
        onUse: (stats) => stats.equipItem('work_apron'),
    },
    smiths_apron: {
        id: 'smiths_apron', name: "Smith’s Apron", description: "Thick scarred leather. Sparks bounce off it.",
        color: 0x5a3a22, icon: 'itm_leather_armor', stackable: false, slot: 'body', tier: 1, rarity: 'common',
        wear: 'apron', wearColors: { primary: '#5a3a22', trim: '#2a1a10', shirt: '#4a4038' },   // 3D: the Forge part it puts on
        stats: { stamina: 1, strength: 1 }, buyPrice: 38, sellPrice: 54,
        onUse: (stats) => stats.equipItem('smiths_apron'),
    },
    pale_vestment: {
        id: 'pale_vestment', name: "Pale Vestment", description: "A long robe of undyed wool with a red stole, as the chaplains wear.",
        color: 0xe8e2d4, icon: 'itm_mantua', stackable: false, slot: 'body', tier: 1, rarity: 'common',
        wear: 'vestment', wearColors: { primary: '#e8e2d4', stole: '#6a1a2a' },   // 3D: the Forge part it puts on
        stats: { intelligence: 1, stamina: 1 }, buyPrice: 55, sellPrice: 18,
        onUse: (stats) => stats.equipItem('pale_vestment'),
    },
    brigandine: {
        id: 'brigandine', name: "Brigandine", description: "A coat of small plates riveted inside red cloth. Lighter than plate, nearly as stubborn.",
        color: 0x6a1a1a, icon: 'itm_iron_armor', stackable: false, slot: 'body', tier: 2, rarity: 'uncommon',
        wear: 'brigandine', wearColors: { primary: '#6a1a1a', trim: '#d4a84a' },   // 3D: the Forge part it puts on
        stats: { stamina: 2, agility: 1 }, buyPrice: 150, sellPrice: 98,
        onUse: (stats) => stats.equipItem('brigandine'),
    },
    blackened_cuirass: {
        id: 'blackened_cuirass', name: "Blackened Cuirass", description: "A breastplate darkened in the forge against rust and moonlight.",
        color: 0x2a2a30, icon: 'itm_iron_armor', stackable: false, slot: 'body', tier: 2, rarity: 'rare',
        wear: 'plate_cuirass', wearColors: { primary: '#2a2a30', steel: '#34343c', trim: '#8a7a5a' },   // 3D: the Forge part it puts on
        stats: { stamina: 3 }, buyPrice: 300, sellPrice: 144,
        onUse: (stats) => stats.equipItem('blackened_cuirass'),
    },
    bronze_cuirass: {
        id: 'bronze_cuirass', name: "Bronze Cuirass", description: "An old-fashioned breastplate of bronze, polished warm.",
        color: 0xa0703a, icon: 'itm_iron_armor', stackable: false, slot: 'body', tier: 2, rarity: 'uncommon',
        wear: 'plate_cuirass', wearColors: { primary: '#a0703a', steel: '#b07a3a', trim: '#e8c878' },   // 3D: the Forge part it puts on
        stats: { stamina: 2 }, buyPrice: 220, sellPrice: 105,
        onUse: (stats) => stats.equipItem('bronze_cuirass'),
    },
    gilded_cuirass: {
        id: 'gilded_cuirass', name: "Gilded Cuirass", description: "Steel chased with gold leaf. A captain’s, or someone who wants to be taken for one.",
        color: 0xd4b060, icon: 'itm_iron_armor', stackable: false, slot: 'body', tier: 3, rarity: 'rare',
        wear: 'plate_cuirass', wearColors: { primary: '#d4b060', steel: '#c8a858', trim: '#f0e0a0' },   // 3D: the Forge part it puts on
        stats: { stamina: 3 }, buyPrice: 420, sellPrice: 317,
        onUse: (stats) => stats.equipItem('gilded_cuirass'),
    },
    wool_breeches: {
        id: 'wool_breeches', name: "Wool Breeches", description: "Buckled under the knee over pale hose.",
        color: 0x4a3a2a, icon: 'itm_leather_armor', stackable: false, slot: 'legs', tier: 1, rarity: 'common',
        wear: 'breeches', wearColors: { primary: '#4a3a2a', hose: '#c8bca0' },   // 3D: the Forge part it puts on
        stats: { agility: 1 }, buyPrice: 20, sellPrice: 32,
        onUse: (stats) => stats.equipItem('wool_breeches'),
    },
    plaid_kilt: {
        id: 'plaid_kilt', name: "Plaid Kilt", description: "A pleated wrap to the knee, the weave the herders of the Emerald Fields favour.",
        color: 0x2a4a3a, icon: 'itm_leather_armor', stackable: false, slot: 'legs', tier: 1, rarity: 'common',
        wear: 'kilt', wearColors: { primary: '#2a4a3a', trim: '#8a2a20' },   // 3D: the Forge part it puts on
        stats: { agility: 1 }, buyPrice: 22, sellPrice: 7,
        onUse: (stats) => stats.equipItem('plaid_kilt'),
    },
    steel_greaves: {
        id: 'steel_greaves', name: "Steel Greaves", description: "Cuisses, knee cops and greaves on dark trousers.",
        color: 0xa8acb4, icon: 'itm_iron_armor', stackable: false, slot: 'legs', tier: 2, rarity: 'uncommon',
        wear: 'greaves', wearColors: { primary: '#a8acb4', dark: '#2a2420' },   // 3D: the Forge part it puts on
        stats: { stamina: 2 }, buyPrice: 130, sellPrice: 91,
        onUse: (stats) => stats.equipItem('steel_greaves'),
    },
    blackened_greaves: {
        id: 'blackened_greaves', name: "Blackened Greaves", description: "Leg plates darkened to match a blackened cuirass.",
        color: 0x2a2a30, icon: 'itm_iron_armor', stackable: false, slot: 'legs', tier: 2, rarity: 'rare',
        wear: 'greaves', wearColors: { primary: '#2a2a30', dark: '#16141a' },   // 3D: the Forge part it puts on
        stats: { stamina: 2, agility: 1 }, buyPrice: 170, sellPrice: 118,
        onUse: (stats) => stats.equipItem('blackened_greaves'),
    },
    kettle_hat: {
        id: 'kettle_hat', name: "Kettle Hat", description: "A round steel cap with a wide brim. The watch of every town wears one.",
        color: 0x8a8e96, icon: 'itm_headgear_01', stackable: false, slot: 'head', tier: 1, rarity: 'common',
        wear: 'kettle_hat', wearColors: { primary: '#8a8e96' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 40, sellPrice: 49,
        onUse: (stats) => stats.equipItem('kettle_hat'),
    },
    bronze_helm: {
        id: 'bronze_helm', name: "Bronze Helm", description: "A plain round helm of bronze with a nasal.",
        color: 0xa0703a, icon: 'itm_headgear_01', stackable: false, slot: 'head', tier: 2, rarity: 'uncommon',
        wear: 'helmet', wearColors: { primary: '#a0703a', trim: '#7a5028' },   // 3D: the Forge part it puts on
        stats: { stamina: 2 }, buyPrice: 85, sellPrice: 65,
        onUse: (stats) => stats.equipItem('bronze_helm'),
    },
    linen_veil: {
        id: 'linen_veil', name: "Linen Veil", description: "A light veil on a thin gold band.",
        color: 0xe8e2d4, icon: 'itm_hood', stackable: false, slot: 'head', tier: 1, rarity: 'common',
        wear: 'veil', wearColors: { primary: '#e8e2d4' },   // 3D: the Forge part it puts on
        stats: { intelligence: 1 }, buyPrice: 26, sellPrice: 20,
        onUse: (stats) => stats.equipItem('linen_veil'),
    },
    wide_brim_hat: {
        id: 'wide_brim_hat', name: "Wide-Brimmed Hat", description: "Keeps the sun and the rain off a traveller.",
        color: 0x3a2e22, icon: 'itm_hat', stackable: false, slot: 'head', tier: 1, rarity: 'common',
        wear: 'wide_hat', wearColors: { primary: '#3a2e22' },   // 3D: the Forge part it puts on
        stats: { agility: 1 }, buyPrice: 18, sellPrice: 6,
        onUse: (stats) => stats.equipItem('wide_brim_hat'),
    },
    travellers_hood: {
        id: 'travellers_hood', name: "Traveller’s Hood", description: "A wool hood that falls to the shoulders.",
        color: 0x3a3a2a, icon: 'itm_hood', stackable: false, slot: 'head', tier: 1, rarity: 'common',
        wear: 'hood', wearColors: { primary: '#3a3a2a' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 14, sellPrice: 26,
        onUse: (stats) => stats.equipItem('travellers_hood'),
    },
    fur_cloak: {
        id: 'fur_cloak', name: "Fur Cloak", description: "Heavy wool with a thick fur collar. Made for the Summit road.",
        color: 0x4a3a2e, icon: 'itm_fur', stackable: false, slot: 'back', tier: 1, rarity: 'common',
        wear: 'fur_cloak', wearSlot: 'cape', wearColors: { primary: '#4a3a2e', trim: '#8a7a64' },   // 3D: the Forge part it puts on
        stats: { stamina: 2 }, buyPrice: 60, sellPrice: 62,
        onUse: (stats) => stats.equipItem('fur_cloak'),
    },
    short_cape: {
        id: 'short_cape', name: "Short Cape", description: "A red half cape pinned at one shoulder. Dashing, not warm.",
        color: 0x8a1a24, icon: 'itm_mantua', stackable: false, slot: 'back', tier: 1, rarity: 'common',
        wear: 'short_cape', wearSlot: 'cape', wearColors: { primary: '#8a1a24', trim: '#d4a84a' },   // 3D: the Forge part it puts on
        stats: { intelligence: 1 }, buyPrice: 40, sellPrice: 13,
        onUse: (stats) => stats.equipItem('short_cape'),
    },
    quilted_sleeves: {
        id: 'quilted_sleeves', name: "Quilted Sleeves", description: "Padded sleeves laced to the shoulders of a coat.",
        color: 0xb8a47a, icon: 'itm_leather_armor', stackable: false, slot: 'arms', tier: 1, rarity: 'common',
        wear: 'sleeves', wearColors: { primary: '#b8a47a' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 12, sellPrice: 4,
        onUse: (stats) => stats.equipItem('quilted_sleeves'),
    },
    blackened_gauntlets: {
        id: 'blackened_gauntlets', name: "Blackened Gauntlets", description: "Darkened steel to the elbow.",
        color: 0x2a2a30, icon: 'itm_iron_armor', stackable: false, slot: 'arms', tier: 2, rarity: 'rare',
        wear: 'gauntlets', wearColors: { primary: '#2a2a30', sleeve: '#16141a' },   // 3D: the Forge part it puts on
        stats: { strength: 2 }, buyPrice: 140, sellPrice: 108,
        onUse: (stats) => stats.equipItem('blackened_gauntlets'),
    },
    linen_shirt: {
        id: 'linen_shirt', name: "Linen Shirt", description: "Plain bleached linen.",
        color: 0xe0d8c8, icon: 'itm_leather_armor', stackable: false, slot: 'body', tier: 1, rarity: 'common',
        wear: 'linen', wearColors: { primary: '#e0d8c8' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 8, sellPrice: 14,
        onUse: (stats) => stats.equipItem('linen_shirt'),
    },
    peasant_shirt: {
        id: 'peasant_shirt', name: "Peasant Shirt", description: "Rough homespun, laced at the throat.",
        color: 0xa89470, icon: 'itm_leather_armor', stackable: false, slot: 'body', tier: 1, rarity: 'common',
        wear: 'peasant_shirt', wearColors: { primary: '#a89470' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 6, sellPrice: 2,
        onUse: (stats) => stats.equipItem('peasant_shirt'),
    },
    scholars_robe: {
        id: 'scholars_robe', name: "Scholar’s Robe", description: "A long dark robe, ink on the cuffs.",
        color: 0x2a2a4a, icon: 'itm_mantua', stackable: false, slot: 'body', tier: 1, rarity: 'common',
        wear: 'robe', wearColors: { primary: '#2a2a4a' },   // 3D: the Forge part it puts on
        stats: { intelligence: 2 }, buyPrice: 70, sellPrice: 23,
        onUse: (stats) => stats.equipItem('scholars_robe'),
    },
    wool_tunic: {
        id: 'wool_tunic', name: "Wool Tunic", description: "A belted tunic to the thigh.",
        color: 0x5a3a2a, icon: 'itm_leather_armor', stackable: false, slot: 'body', tier: 1, rarity: 'common',
        wear: 'tunic', wearColors: { primary: '#5a3a2a' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 16, sellPrice: 5,
        onUse: (stats) => stats.equipItem('wool_tunic'),
    },
    soft_shoes: {
        id: 'soft_shoes', name: "Soft Shoes", description: "Turnshoes of soft leather.",
        color: 0x4a3020, icon: 'itm_leather_armor', stackable: false, slot: 'feet', tier: 1, rarity: 'common',
        wear: 'shoes', wearColors: { primary: '#4a3020' },   // 3D: the Forge part it puts on
        stats: { agility: 1 }, buyPrice: 10, sellPrice: 3,
        onUse: (stats) => stats.equipItem('soft_shoes'),
    },
    // ── Every wearable piece is an item (0.66 Raiment) ──
    longcoat: {
        id: 'longcoat', name: "Longcoat", description: "A long coat to the knee over a dark vest, its cuffs turned back.",
        color: 0x3a2a20, icon: 'itm_mantua', stackable: false, slot: 'body', tier: 2, rarity: 'uncommon',
        wear: 'longcoat', wearColors: { primary: '#3a2a20', collar: '#24180f', trim: '#b8a070', vest: '#1c1714', shirt: '#d8ccb0' },   // 3D: the part it puts on
        stats: { intelligence: 1, stamina: 1 }, buyPrice: 90, sellPrice: 30,
        onUse: (stats) => stats.equipItem('longcoat'),
    },
    soldiers_armour: {
        id: 'soldiers_armour', name: "Soldier's Armour", description: "A padded coat faced with steel plates on the chest.",
        color: 0x3a3f4a, icon: 'itm_iron_armor', stackable: false, slot: 'body', tier: 2, rarity: 'common',
        wear: 'armour', wearColors: { primary: '#3a3f4a', collar: '#22262e', trim: '#b89a5a', steel: '#9aa0a8' },   // 3D: the part it puts on
        stats: { stamina: 2 }, buyPrice: 120, sellPrice: 40,
        onUse: (stats) => stats.equipItem('soldiers_armour'),
    },
    linen_trousers: {
        id: 'linen_trousers', name: "Linen Trousers", description: "Loose linen to below the knee.",
        color: 0xcfc2a4, icon: 'itm_leather_armor', stackable: false, slot: 'legs', tier: 1, rarity: 'common',
        wear: 'linen_trousers', wearColors: { primary: '#cfc2a4', dark: '#9a8e74' },   // 3D: the part it puts on
        stats: { agility: 1 }, buyPrice: 8, sellPrice: 3,
        onUse: (stats) => stats.equipItem('linen_trousers'),
    },
    leather_belt: {
        id: 'leather_belt', name: "Leather Belt", description: "A broad belt with a brass buckle.",
        color: 0x4a3020, icon: 'itm_pouch', stackable: false, slot: 'accessory', tier: 1, rarity: 'common',
        wear: 'belt', wearSlot: 'waist', wearColors: { primary: '#4a3020' },   // 3D: the part it puts on
        stats: { stamina: 1 }, buyPrice: 12, sellPrice: 4,
        onUse: (stats) => stats.equipItem('leather_belt'),
    },
    silver_necklace: {
        id: 'silver_necklace', name: "Silver Necklace", description: "A fine silver chain with a small pendant.",
        color: 0xc8ccd4, icon: 'itm_necklace_01', stackable: false, slot: 'accessory', tier: 1, rarity: 'uncommon',
        wear: 'necklace', wearSlot: 'neck', wearColors: { primary: '#c8ccd4' },   // 3D: the part it puts on
        stats: { intelligence: 1 }, buyPrice: 45, sellPrice: 15,
        onUse: (stats) => stats.equipItem('silver_necklace'),
    },
    wizards_hat: {
        id: 'wizards_hat', name: "Wizard's Hat", description: "A tall pointed hat, its brim soft with age.",
        color: 0x2a2a5a, icon: 'itm_mantua', stackable: false, slot: 'head', tier: 2, rarity: 'uncommon',
        wear: 'wizard_hat', wearColors: { primary: '#2a2a5a' },   // 3D: the part it puts on
        stats: { intelligence: 2 }, buyPrice: 80, sellPrice: 26,
        onUse: (stats) => stats.equipItem('wizards_hat'),
    },
    gold_crown: {
        id: 'gold_crown', name: "Gold Crown", description: "A band of gold with five points. Heavy, and it means something.",
        color: 0xd4a84a, icon: 'itm_necklace_01', stackable: false, slot: 'head', tier: 4, rarity: 'epic',
        wear: 'crown', wearColors: { primary: '#d4a84a' },   // 3D: the part it puts on
        stats: { intelligence: 2, stamina: 2 }, buyPrice: 600, sellPrice: 200,
        onUse: (stats) => stats.equipItem('gold_crown'),
    },
    shoulder_bag: {
        id: 'shoulder_bag', name: "Shoulder Bag", description: "A leather bag on a strap across the chest.",
        color: 0x5a3a22, icon: 'itm_pouch', stackable: false, slot: 'back', tier: 1, rarity: 'common',
        wear: 'satchel', wearColors: { primary: '#5a3a22' },   // 3D: the part it puts on
        stats: { agility: 1 }, buyPrice: 18, sellPrice: 6,
        onUse: (stats) => stats.equipItem('shoulder_bag'),
    },
    eyepatch: {
        id: 'eyepatch', name: "Eyepatch", description: "Black leather over one eye.",
        color: 0x1a1612, icon: 'itm_pouch', stackable: false, slot: 'accessory', tier: 1, rarity: 'common',
        wear: 'eyepatch', wearSlot: 'accessory', wearColors: { primary: '#1a1612' },   // 3D: the part it puts on
        stats: { strength: 1 }, buyPrice: 6, sellPrice: 2,
        onUse: (stats) => stats.equipItem('eyepatch'),
    },
    gold_earrings: {
        id: 'gold_earrings', name: "Gold Earrings", description: "Two small hoops of gold.",
        color: 0xd4a84a, icon: 'itm_necklace_01', stackable: false, slot: 'accessory', tier: 1, rarity: 'uncommon',
        wear: 'earrings', wearSlot: 'accessory', wearColors: { primary: '#d4a84a' },   // 3D: the part it puts on
        stats: { agility: 1 }, buyPrice: 40, sellPrice: 13,
        onUse: (stats) => stats.equipItem('gold_earrings'),
    },
    // ── The archetypes' pieces (0.66 Raiment P1, the user's character variations) ──
    mage_robe: {
        id: 'mage_robe', name: "Mage's Robe", description: "Deep blue to the ankle, a layered collar edged in gold, sleeves that fall wide from the elbow.",
        color: 0x2a2a6a, icon: 'itm_mantua', stackable: false, slot: 'body', tier: 2, rarity: 'uncommon',
        wear: 'mage_robe', wearColors: { primary: '#2a2a6a', collar: '#4a2a7a', trim: '#d4a84a' },   // 3D: the part it puts on
        stats: { intelligence: 3 }, buyPrice: 140, sellPrice: 46,
        onUse: (stats) => stats.equipItem('mage_robe'),
    },
    monk_robe: {
        id: 'monk_robe', name: "Monk's Robe", description: "Saffron cloth wrapped across the chest and tied with a red sash.",
        color: 0xb8742a, icon: 'itm_mantua', stackable: false, slot: 'body', tier: 1, rarity: 'common',
        wear: 'monk_robe', wearColors: { primary: '#b8742a', trim: '#7a4a1a', sash: '#6a1a1a' },   // 3D: the part it puts on
        stats: { stamina: 1, agility: 1 }, buyPrice: 45, sellPrice: 15,
        onUse: (stats) => stats.equipItem('monk_robe'),
    },
    ranger_jerkin: {
        id: 'ranger_jerkin', name: "Ranger's Jerkin", description: "Green-dyed leather, laced at the front, split skirts for riding, a strap across the chest.",
        color: 0x4a5a2a, icon: 'itm_leather_armor', stackable: false, slot: 'body', tier: 2, rarity: 'uncommon',
        wear: 'ranger_jerkin', wearColors: { primary: '#4a5a2a', collar: '#3e2a18', trim: '#8a6a44', lace: '#c8b48a' },   // 3D: the part it puts on
        stats: { agility: 2, stamina: 1 }, buyPrice: 110, sellPrice: 36,
        onUse: (stats) => stats.equipItem('ranger_jerkin'),
    },
    rogue_vest: {
        id: 'rogue_vest', name: "Rogue's Vest", description: "Black leather with two straps crossed over it. Nothing on it shines.",
        color: 0x2a2a30, icon: 'itm_leather_armor', stackable: false, slot: 'body', tier: 2, rarity: 'uncommon',
        wear: 'rogue_vest', wearColors: { primary: '#2a2a30', collar: '#1a1410', trim: '#8a8e96', shirt: '#4a4048' },   // 3D: the part it puts on
        stats: { agility: 3 }, buyPrice: 120, sellPrice: 40,
        onUse: (stats) => stats.equipItem('rogue_vest'),
    },
    noble_doublet: {
        id: 'noble_doublet', name: "Noble's Doublet", description: "Wine-red velvet, slashed to show gold, buttoned to the throat, the sleeves puffed.",
        color: 0x6a1a2a, icon: 'itm_mantua', stackable: false, slot: 'body', tier: 2, rarity: 'rare',
        wear: 'doublet', wearColors: { primary: '#6a1a2a', collar: '#3a0e16', trim: '#d4a84a' },   // 3D: the part it puts on
        stats: { intelligence: 1, stamina: 1, agility: 1 }, buyPrice: 220, sellPrice: 72,
        onUse: (stats) => stats.equipItem('noble_doublet'),
    },
    noble_gown: {
        id: 'noble_gown', name: "Noble Gown", description: "Blue silk to the floor, a cream bodice laced in gold.",
        color: 0x2a4a7a, icon: 'itm_mantua', stackable: false, slot: 'body', tier: 2, rarity: 'rare',
        wear: 'noble_gown', wearColors: { primary: '#2a4a7a', collar: '#e8dcc0', trim: '#d4a84a', lace: '#d4a84a' },   // 3D: the part it puts on
        stats: { intelligence: 2, stamina: 1 }, buyPrice: 240, sellPrice: 80,
        onUse: (stats) => stats.equipItem('noble_gown'),
    },
    peasant_dress: {
        id: 'peasant_dress', name: "Peasant Dress", description: "Brown wool over a linen shirt, a laced bodice, a hem that has seen mud.",
        color: 0x6a5a3a, icon: 'itm_mantua', stackable: false, slot: 'body', tier: 1, rarity: 'common',
        wear: 'peasant_dress', wearColors: { primary: '#6a5a3a', collar: '#4a3a2a', trim: '#3e2a18', shirt: '#d8ccb0', lace: '#d8ccb0' },   // 3D: the part it puts on
        stats: { stamina: 1 }, buyPrice: 14, sellPrice: 5,
        onUse: (stats) => stats.equipItem('peasant_dress'),
    },
    patched_tunic: {
        id: 'patched_tunic', name: "Patched Tunic", description: "A villager's tunic, mended more times than anyone has counted.",
        color: 0x7a6a4a, icon: 'itm_leather_armor', stackable: false, slot: 'body', tier: 1, rarity: 'common',
        wear: 'patched_tunic', wearColors: { primary: '#7a6a4a', collar: '#4a3a2a' },   // 3D: the part it puts on
        stats: { stamina: 1 }, buyPrice: 8, sellPrice: 3,
        onUse: (stats) => stats.equipItem('patched_tunic'),
    },
    fur_harness: {
        id: 'fur_harness', name: "Fur Harness", description: "Leather straps crossed on an iron ring and a kilt of fur. Little else.",
        color: 0x6a5040, icon: 'itm_leather_armor', stackable: false, slot: 'body', tier: 2, rarity: 'uncommon',
        wear: 'fur_harness', wearColors: { primary: '#6a5040', collar: '#3e2416', strap: '#3e2416', trim: '#8a8e96' },   // 3D: the part it puts on
        stats: { strength: 3 }, buyPrice: 90, sellPrice: 30,
        onUse: (stats) => stats.equipItem('fur_harness'),
    },
    mercenary_hauberk: {
        id: 'mercenary_hauberk', name: "Mercenary's Hauberk", description: "Mail to the knee under a scuffed leather surcoat.",
        color: 0x5a3a22, icon: 'itm_iron_armor', stackable: false, slot: 'body', tier: 3, rarity: 'rare',
        wear: 'hauberk', wearColors: { primary: '#5a3a22', collar: '#2a1e16', mail: '#7a7f88', trim: '#a8acb4' },   // 3D: the part it puts on
        stats: { strength: 2, stamina: 3 }, buyPrice: 260, sellPrice: 86,
        onUse: (stats) => stats.equipItem('mercenary_hauberk'),
    },
    forearm_wraps: {
        id: 'forearm_wraps', name: "Forearm Wraps", description: "Strips of linen wound from wrist to elbow.",
        color: 0xc8bca0, icon: 'itm_leather_armor', stackable: false, slot: 'arms', tier: 1, rarity: 'common',
        wear: 'wraps', wearColors: { primary: '#c8bca0' },   // 3D: the part it puts on
        stats: { agility: 1 }, buyPrice: 6, sellPrice: 2,
        onUse: (stats) => stats.equipItem('forearm_wraps'),
    },
    wide_sleeves: {
        id: 'wide_sleeves', name: "Wide Sleeves", description: "Sleeves that fall open from the elbow, edged in gold.",
        color: 0x2a2a6a, icon: 'itm_mantua', stackable: false, slot: 'arms', tier: 1, rarity: 'uncommon',
        wear: 'wide_sleeves', wearColors: { primary: '#2a2a6a', trim: '#d4a84a' },   // 3D: the part it puts on
        stats: { intelligence: 1 }, buyPrice: 40, sellPrice: 13,
        onUse: (stats) => stats.equipItem('wide_sleeves'),
    },
    puffed_sleeves: {
        id: 'puffed_sleeves', name: "Puffed Sleeves", description: "Full at the shoulder, slashed to show the gold beneath.",
        color: 0x6a1a2a, icon: 'itm_mantua', stackable: false, slot: 'arms', tier: 1, rarity: 'uncommon',
        wear: 'puffed_sleeves', wearColors: { primary: '#6a1a2a', trim: '#d4a84a' },   // 3D: the part it puts on
        stats: { stamina: 1 }, buyPrice: 50, sellPrice: 16,
        onUse: (stats) => stats.equipItem('puffed_sleeves'),
    },
    fur_boots: {
        id: 'fur_boots', name: "Fur Boots", description: "Hide boots with the fur turned out at the top.",
        color: 0x4a3424, icon: 'itm_leather_armor', stackable: false, slot: 'feet', tier: 1, rarity: 'common',
        wear: 'fur_boots', wearColors: { primary: '#4a3424', trim: '#8a7a64' },   // 3D: the part it puts on
        stats: { stamina: 1 }, buyPrice: 30, sellPrice: 10,
        onUse: (stats) => stats.equipItem('fur_boots'),
    },
    hood_down: {
        id: 'hood_down', name: "Woodsman's Hood", description: "A hood worn down on the shoulders, for when the rain comes.",
        color: 0x3a4a2a, icon: 'itm_necklace_01', stackable: false, slot: 'accessory', tier: 1, rarity: 'common',
        wear: 'hood_down', wearSlot: 'neck', wearColors: { primary: '#3a4a2a' },   // 3D: the part it puts on
        stats: { agility: 1 }, buyPrice: 18, sellPrice: 6,
        onUse: (stats) => stats.equipItem('hood_down'),
    },
    prayer_beads: {
        id: 'prayer_beads', name: "Prayer Beads", description: "Wooden beads worn smooth by counting.",
        color: 0x5a3a22, icon: 'itm_necklace_01', stackable: false, slot: 'accessory', tier: 1, rarity: 'common',
        wear: 'beads', wearSlot: 'neck', wearColors: { primary: '#5a3a22', trim: '#c8a050' },   // 3D: the part it puts on
        stats: { intelligence: 1, stamina: 1 }, buyPrice: 25, sellPrice: 8,
        onUse: (stats) => stats.equipItem('prayer_beads'),
    },
    bone_pauldron: {
        id: 'bone_pauldron', name: "Bone Pauldron", description: "A fur cap on one shoulder, a horned skull on top of it.",
        color: 0x5a4636, icon: 'itm_leather_armor', stackable: false, slot: 'shoulders', tier: 2, rarity: 'uncommon',
        wear: 'bone_pauldron', wearColors: { primary: '#5a4636', trim: '#e0d6bc', dark: '#3e2416' },   // 3D: the part it puts on
        stats: { strength: 2 }, buyPrice: 70, sellPrice: 23,
        onUse: (stats) => stats.equipItem('bone_pauldron'),
    },
    potion_belt: {
        id: 'potion_belt', name: "Alchemist's Belt", description: "A belt of glass vials, every colour a different mistake waiting.",
        color: 0x4a3020, icon: 'itm_pouch', stackable: false, slot: 'accessory', tier: 1, rarity: 'uncommon',
        wear: 'potion_belt', wearSlot: 'waist', wearColors: { primary: '#4a3020', trim: '#a8acb4', dark: '#2a1a10' },   // 3D: the part it puts on
        stats: { intelligence: 2 }, buyPrice: 60, sellPrice: 20,
        onUse: (stats) => stats.equipItem('potion_belt'),
    },
    hooded_cloak: {
        id: 'hooded_cloak', name: "Hooded Cloak", description: "A long green cloak, the hood down, a bronze clasp at the throat.",
        color: 0x3a4a2a, icon: 'itm_mantua', stackable: false, slot: 'back', tier: 1, rarity: 'common',
        wear: 'hooded_cloak', wearSlot: 'cape', wearColors: { primary: '#3a4a2a', trim: '#8a6a44' },   // 3D: the part it puts on
        stats: { agility: 1, stamina: 1 }, buyPrice: 45, sellPrice: 15,
        onUse: (stats) => stats.equipItem('hooded_cloak'),
    },
    alchemist_goggles: {
        id: 'alchemist_goggles', name: "Alchemist's Goggles", description: "Brass-rimmed lenses worn pushed up on the brow until something bubbles.",
        color: 0x3e2416, icon: 'itm_headgear_01', stackable: false, slot: 'head', tier: 1, rarity: 'uncommon',
        wear: 'goggles', wearColors: { primary: '#3e2416', trim: '#b08a4a', glass: '#7ac8c0' },   // 3D: the part it puts on
        stats: { intelligence: 1, agility: 1 }, buyPrice: 55, sellPrice: 18,
        onUse: (stats) => stats.equipItem('alchemist_goggles'),
    },
    rope_belt: {
        id: 'rope_belt', name: "Rope Belt", description: "A cord twice round the waist, knotted at the side.",
        color: 0xb8a47a, icon: 'itm_pouch', stackable: false, slot: 'accessory', tier: 1, rarity: 'common',
        wear: 'rope_belt', wearSlot: 'waist', wearColors: { primary: '#b8a47a' },   // 3D: the Forge part it puts on
        stats: { agility: 1 }, buyPrice: 5, sellPrice: 9,
        onUse: (stats) => stats.equipItem('rope_belt'),
    },
    belt_and_pouches: {
        id: 'belt_and_pouches', name: "Belt and Pouches", description: "A belt hung with three pouches. Room for herbs, coins, a whetstone.",
        color: 0x5a3520, icon: 'itm_pouch', stackable: false, slot: 'accessory', tier: 1, rarity: 'common',
        wear: 'pouches', wearSlot: 'waist', wearColors: { primary: '#5a3520' },   // 3D: the Forge part it puts on
        stats: { agility: 1 }, buyPrice: 28, sellPrice: 50,
        onUse: (stats) => stats.equipItem('belt_and_pouches'),
    },
    steel_tassets: {
        id: 'steel_tassets', name: "Steel Tassets", description: "Plates hung from a sword belt over the thighs.",
        color: 0xa8acb4, icon: 'itm_iron_armor', stackable: false, slot: 'accessory', tier: 2, rarity: 'uncommon',
        wear: 'tassets', wearSlot: 'waist', wearColors: { primary: '#a8acb4' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 70, sellPrice: 67,
        onUse: (stats) => stats.equipItem('steel_tassets'),
    },
    silk_sash: {
        id: 'silk_sash', name: "Silk Sash", description: "A long sash, its tail hanging at the hip.",
        color: 0x241a3a, icon: 'itm_pouch', stackable: false, slot: 'accessory', tier: 1, rarity: 'common',
        wear: 'sash', wearSlot: 'waist', wearColors: { primary: '#241a3a' },   // 3D: the Forge part it puts on
        stats: { intelligence: 1 }, buyPrice: 20, sellPrice: 36,
        onUse: (stats) => stats.equipItem('silk_sash'),
    },
    wool_scarf: {
        id: 'wool_scarf', name: "Wool Scarf", description: "Wound twice round the neck.",
        color: 0x7a2a2a, icon: 'itm_pouch', stackable: false, slot: 'accessory', tier: 1, rarity: 'common',
        wear: 'scarf', wearSlot: 'neck', wearColors: { primary: '#7a2a2a' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 8, sellPrice: 14,
        onUse: (stats) => stats.equipItem('wool_scarf'),
    },
    steel_gorget: {
        id: 'steel_gorget', name: "Steel Gorget", description: "A steel collar over the throat and the top of the chest.",
        color: 0xa8acb4, icon: 'itm_iron_armor', stackable: false, slot: 'accessory', tier: 2, rarity: 'uncommon',
        wear: 'gorget', wearSlot: 'neck', wearColors: { primary: '#a8acb4' },   // 3D: the Forge part it puts on
        stats: { stamina: 1 }, buyPrice: 60, sellPrice: 49,
        onUse: (stats) => stats.equipItem('steel_gorget'),
    },
    glowstone_amulet: {
        id: 'glowstone_amulet', name: "Glowstone Amulet", description: "A pale blue stone set in gold that never quite stops glowing.",
        color: 0xd4a84a, icon: 'itm_pouch', stackable: false, slot: 'accessory', tier: 2, rarity: 'uncommon',
        wear: 'amulet', wearSlot: 'neck', wearColors: { primary: '#d4a84a', trim: '#4ab8e8' },   // 3D: the Forge part it puts on
        stats: { intelligence: 2 }, buyPrice: 120, sellPrice: 153,
        onUse: (stats) => stats.equipItem('glowstone_amulet'),
    },
    // ── Consumables ──────────────────────────────────────────────────────────
    health_potion: {
        id: 'health_potion', name: 'Health Potion',
        description: 'Restores 30 HP.',
        color: 0xcc2222, icon: 'itm_hp_potion', stackable: true, buyPrice: 25, sellPrice: 8,
        onUse: (stats) => { stats.health = Math.min(stats.health + 30, stats.maxHealth); return true; }
    },
    mana_potion: {
        id: 'mana_potion', name: 'Mana Potion',
        description: 'Restores 25 MP instantly and accelerates mana regen for 8s.',
        color: 0x2244cc, icon: 'itm_mana_potion', stackable: true, buyPrice: 20, sellPrice: 9,
        onUse: (stats) => {
            stats.mana = Math.min(stats.mana + 25, stats.maxMana);
            stats._manaRegenBoost = (stats._manaRegenBoost ?? 0) + 8000;
            return true;
        }
    },
    ancient_scroll: {
        id: 'ancient_scroll', name: 'Ancient Scroll',
        description: 'Arcane knowledge. Grants 50 XP and deepens arcane resonance.',
        color: 0xddaa00, icon: 'itm_scroll', stackable: false, buyPrice: 60, sellPrice: 20,
        onUse: (stats) => { stats.gainXp(50); stats.gainResonance('arcane', 4); return true; }
    },
    // W5 charts: reading one marks the region's roads and landmarks on your map (M)
    chart_thaloria: {
        id: 'chart_thaloria', name: 'Chart of Thaloria',
        description: "A surveyor's chart of the city's streets and landmarks. Read it to mark them on your map (M).",
        color: 0xc8b48a, icon: 'itm_scroll', stackable: true, buyPrice: 40, sellPrice: 12, chartOf: 'thaloria',
        onUse: (stats) => { if (stats.charted.thaloria) return false; stats.charted.thaloria = true; return true; },
    },
    chart_east_road: {
        id: 'chart_east_road', name: 'Chart of the East Road',
        description: 'The road from the East Gate to the foot of the mountains, with its waystones and shelters. Read it to mark them on your map (M).',
        color: 0xc8b48a, icon: 'itm_scroll', stackable: true, buyPrice: 60, sellPrice: 18, chartOf: 'east_road',
        onUse: (stats) => { if (stats.charted.east_road) return false; stats.charted.east_road = true; return true; },
    },
    forest_herb: {
        id: 'forest_herb', name: 'Forest Herb',
        description: 'A healing herb. Restores 10 HP.',
        color: 0x33cc44, icon: 'itm_herb', stackable: true, buyPrice: 12, sellPrice: 4,
        onUse: (stats) => { stats.health = Math.min(stats.health + 10, stats.maxHealth); return true; }
    },
    heart_crystal: {
        id: 'heart_crystal', name: 'Heart Crystal',
        description: 'A Heartstone fragment. Restores 80 HP and increases max HP by 10.',
        color: 0xff4488, icon: 'itm_glowing_dust', stackable: false, buyPrice: 100, sellPrice: 35,
        onUse: (stats) => { stats.maxHealth += 10; stats.health = Math.min(stats.health + 80, stats.maxHealth); return true; }   // a deliberate permanent upgrade (found, not sold)
    },
    eldritch_tome: {
        id: 'eldritch_tome', name: 'Eldritch Tome',
        description: 'Forbidden knowledge. Grants 150 XP, 1 skill point, and deep arcane resonance.',
        color: 0x8800ff, icon: 'itm_book', stackable: false, buyPrice: 150, sellPrice: 50,
        onUse: (stats) => { stats.gainXp(150); stats.skillPoints++; stats.gainResonance('arcane', 6); return true; }
    },
    tent: {
        id: 'tent', name: 'Traveler\'s Tent',
        description: 'A compact tent. Full rest: restores HP and MP to max, clears exhaustion, grants 50 bonus XP.',
        color: 0x886644, icon: 'itm_wooden_box', stackable: false, buyPrice: 120, sellPrice: 40,
        onUse: (stats) => {
            stats.health = stats.maxHealth;
            stats.mana   = stats.maxMana;
            stats.manaExhausted   = false;
            stats.manaCollapsed   = false;
            stats._exhaustionTimer = 0;
            stats.gainXp(50);
            return true;
        }
    },

    // ── Wildlife drops ────────────────────────────────────────────────────────
    turkey_meat: {
        id: 'turkey_meat', name: 'Turkey Meat',
        description: 'Plump and savoury. Restores 12 HP.',
        color: 0xcc8855, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 5,
        onUse: (stats) => { stats.health = Math.min(stats.health + 12, stats.maxHealth); return true; }
    },
    boar_meat: {
        id: 'boar_meat', name: 'Boar Meat',
        description: 'Tough but filling. Restores 18 HP when consumed raw.',
        color: 0xcc6644, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 8,
        onUse: (stats) => { stats.health = Math.min(stats.health + 18, stats.maxHealth); return true; }
    },
    deer_meat: {
        id: 'deer_meat', name: 'Venison',
        description: 'Lean game meat. Restores 14 HP.',
        color: 0xbb5533, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 7,
        onUse: (stats) => { stats.health = Math.min(stats.health + 14, stats.maxHealth); return true; }
    },
    rabbit_meat: {
        id: 'rabbit_meat', name: 'Rabbit Meat',
        description: 'Small but tender. Restores 8 HP.',
        color: 0xddaa88, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 4,
        onUse: (stats) => { stats.health = Math.min(stats.health + 8, stats.maxHealth); return true; }
    },
    boar_tusk: {
        id: 'boar_tusk', name: 'Boar Tusk',
        description: 'A dense ivory tusk. Valued by traders and craftsmen.',
        color: 0xeeddaa, icon: 'itm_feather', stackable: true, buyPrice: 0, sellPrice: 18,
        onUse: () => false,
    },
    deer_hide: {
        id: 'deer_hide', name: 'Deer Hide',
        description: 'Supple hide. Useful for leatherwork.',
        color: 0xaa8855, icon: 'itm_fur', stackable: true, buyPrice: 0, sellPrice: 12,
        onUse: () => false,
    },
    rabbit_foot: {
        id: 'rabbit_foot', name: "Rabbit's Foot",
        description: 'Supposedly lucky. Vendors pay well for them.',
        color: 0xbbbbaa, icon: 'itm_feather', stackable: true, buyPrice: 0, sellPrice: 10,
        onUse: () => false,
    },
    wolf_pelt: {
        id: 'wolf_pelt', name: 'Wolf Pelt',
        description: 'Thick winter fur. Fetches a good price.',
        color: 0x888888, icon: 'itm_fur', stackable: true, buyPrice: 0, sellPrice: 15,
        onUse: () => false,
    },
    void_shard: {
        id: 'void_shard', name: 'Void Shard',
        description: 'A fragment of corrupted essence torn from a creature. Pulses faintly.',
        color: 0x7700cc, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 22,
        onUse: () => false,
    },

    // ── Cooked food ───────────────────────────────────────────────────────────
    roasted_boar: {
        id: 'roasted_boar', name: 'Roasted Boar',
        description: 'Slow-cooked over an open flame. Restores 40 HP and regenerates 5 HP/s for 10s.',
        color: 0xdd8844, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 14,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 40, stats.maxHealth);
            stats._foodRegen = (stats._foodRegen ?? 0) + 50;
            return true;
        }
    },
    roasted_venison: {
        id: 'roasted_venison', name: 'Roasted Venison',
        description: 'Lean and flavourful. Restores 30 HP and regenerates 4 HP/s for 10s.',
        color: 0xcc7733, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 11,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 30, stats.maxHealth);
            stats._foodRegen = (stats._foodRegen ?? 0) + 40;
            return true;
        }
    },
    roasted_rabbit: {
        id: 'roasted_rabbit', name: 'Roasted Rabbit',
        description: 'Small but nourishing. Restores 18 HP and regenerates 3 HP/s for 8s.',
        color: 0xddbb99, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 7,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 18, stats.maxHealth);
            stats._foodRegen = (stats._foodRegen ?? 0) + 24;
            return true;
        }
    },
    hearty_stew: {
        id: 'hearty_stew', name: 'Hearty Stew',
        description: 'A thick hunter\'s stew. Restores 60 HP, full mana regen, and +10 max HP for 10 minutes.',
        color: 0xcc5522, icon: 'itm_sandwich', stackable: true, buyPrice: 0, sellPrice: 35,
        onUse: (stats) => {
            stats.addTempMaxHealth?.(10, 600000);
            stats.health = Math.min(stats.health + 60, stats.maxHealth);
            stats.mana   = Math.min(stats.mana + 20, stats.maxMana);
            stats._foodRegen = (stats._foodRegen ?? 0) + 60;
            return true;
        }
    },

    // ── Craftable potions ─────────────────────────────────────────────────────
    empty_bottle: {
        id: 'empty_bottle', name: 'Empty Bottle',
        description: 'A clean glass vial. Required for brewing potions at a campfire.',
        color: 0xaaddff, icon: 'itm_bottle', stackable: true, buyPrice: 5, sellPrice: 1, onUse: () => false,
    },
    greater_health_potion: {
        id: 'greater_health_potion', name: 'Greater Health Potion',
        description: 'A concentrated herbal tincture. Restores 60 HP.',
        color: 0xff2222, icon: 'itm_hp_potion', stackable: true, buyPrice: 0, sellPrice: 26,
        onUse: (stats) => { stats.health = Math.min(stats.health + 60, stats.maxHealth); return true; }
    },
    antidote: {
        id: 'antidote', name: 'Antidote',
        description: 'Neutralises poison. Clears the Poisoned status and restores 5 HP.',
        color: 0x88ff44, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 23,
        onUse: (stats) => { stats._clearStatus?.('poison'); stats.health = Math.min(stats.health + 5, stats.maxHealth); return true; }
    },
    void_tonic: {
        id: 'void_tonic', name: 'Void Tonic',
        description: 'Crystallised void energy dissolved in spectral dust. Restores 45 MP and triples mana regen for 12s.',
        color: 0xaa00ff, icon: 'itm_mana_potion', stackable: true, buyPrice: 0, sellPrice: 95,
        onUse: (stats) => { stats.mana = Math.min(stats.mana + 45, stats.maxMana); stats._manaRegenBoost = (stats._manaRegenBoost ?? 0) + 12000; return true; }
    },
    blessing_draught: {
        id: 'blessing_draught', name: 'Blessing Draught',
        description: "Brewed from lucky charms and spectral essence. Applies Blessed for 30s (+10% all stats).",
        color: 0xffee44, icon: 'itm_hp_potion', stackable: true, buyPrice: 0, sellPrice: 51,
        onUse: (stats) => { stats._applyStatus?.('blessed', { duration: 30000 }); return true; }
    },
    frost_vial: {
        id: 'frost_vial', name: 'Frost Vial',
        description: 'A cooling draught of condensed tundra ice. Restores 20 HP and regenerates 24 HP over 8s.',
        color: 0x88ddff, icon: 'itm_mana_potion', stackable: true, buyPrice: 0, sellPrice: 41,
        onUse: (stats) => { stats.health = Math.min(stats.health + 20, stats.maxHealth); stats._foodRegen = (stats._foodRegen ?? 0) + 24; return true; }
    },
    ember_tonic: {
        id: 'ember_tonic', name: 'Ember Tonic',
        description: 'Volcanic stone dissolved into a burning brew. Restores 35 HP instantly.',
        color: 0xff6622, icon: 'itm_hp_potion', stackable: true, buyPrice: 0, sellPrice: 41,
        onUse: (stats) => { stats.health = Math.min(stats.health + 35, stats.maxHealth); return true; }
    },

    // ── More cooked food ─────────────────────────────────────────────────────
    mushroom_soup: {
        id: 'mushroom_soup', name: 'Mushroom Soup',
        description: 'Earthy and warm. Restores 20 HP and 20 MP, then regenerates 15 HP over time.',
        color: 0x886633, icon: 'itm_mushroom', stackable: true, buyPrice: 0, sellPrice: 21,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 20, stats.maxHealth);
            stats.mana   = Math.min(stats.mana   + 20, stats.maxMana);
            stats._foodRegen = (stats._foodRegen ?? 0) + 15;
            return true;
        }
    },
    herb_tea: {
        id: 'herb_tea', name: 'Herb Tea',
        description: 'Steeped forest herbs. Slowly regenerates 35 HP and boosts mana recovery for 12s.',
        color: 0x88cc66, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 16,
        onUse: (stats) => {
            stats._foodRegen = (stats._foodRegen ?? 0) + 35;
            stats._manaRegenBoost = (stats._manaRegenBoost ?? 0) + 12000;
            return true;
        }
    },
    spiced_venison: {
        id: 'spiced_venison', name: 'Spiced Venison',
        description: 'Venison rubbed with forest herbs. Restores 45 HP and regenerates 30 HP over time.',
        color: 0xbb6633, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 20,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 45, stats.maxHealth);
            stats._foodRegen = (stats._foodRegen ?? 0) + 30;
            return true;
        }
    },
    ember_glazed_boar: {
        id: 'ember_glazed_boar', name: 'Ember-Glazed Boar',
        description: 'Boar crust-seared with ember stone. Restores 55 HP instantly.',
        color: 0xff7733, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 30,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 55, stats.maxHealth);
            return true;
        }
    },
    bone_broth: {
        id: 'bone_broth', name: 'Bone Broth',
        description: 'Rich marrow broth. Regenerates 60 HP over time and raises max HP by 8 for 10 minutes.',
        color: 0xddbb88, icon: 'itm_sandwich', stackable: true, buyPrice: 0, sellPrice: 25,
        onUse: (stats) => {
            stats.addTempMaxHealth?.(8, 600000);
            stats._foodRegen = (stats._foodRegen ?? 0) + 60;
            return true;
        }
    },
    forest_salad: {
        id: 'forest_salad', name: 'Forest Salad',
        description: 'Fresh herbs tossed together. Restores 18 MP and regenerates 15 HP over time.',
        color: 0x66bb44, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 21,
        onUse: (stats) => {
            stats.mana = Math.min(stats.mana + 18, stats.maxMana);
            stats._foodRegen = (stats._foodRegen ?? 0) + 15;
            return true;
        }
    },
    hunters_feast: {
        id: 'hunters_feast', name: "Hunter's Feast",
        description: 'A mixed grill of boar and venison. Restores 50 HP, 18 MP, and regenerates 30 HP.',
        color: 0xcc7722, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 23,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 50, stats.maxHealth);
            stats.mana   = Math.min(stats.mana   + 18, stats.maxMana);
            stats._foodRegen = (stats._foodRegen ?? 0) + 30;
            return true;
        }
    },
    void_stew: {
        id: 'void_stew', name: 'Void Stew',
        description: 'Tainted meat in corrupted broth. Restores 75 HP but drains 25 MP. Eat at your own risk.',
        color: 0x7722aa, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 38,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 75, stats.maxHealth);
            stats.mana   = Math.max(0, stats.mana - 25);
            return true;
        }
    },
    mushroom_medley: {
        id: 'mushroom_medley', name: 'Mushroom Medley',
        description: 'Sautéed spores and herbs. Restores 15 HP, 30 MP, and triples mana recovery for 10s.',
        color: 0x997744, icon: 'itm_mushroom', stackable: true, buyPrice: 0, sellPrice: 37,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 15, stats.maxHealth);
            stats.mana   = Math.min(stats.mana   + 30, stats.maxMana);
            stats._manaRegenBoost = (stats._manaRegenBoost ?? 0) + 10000;
            return true;
        }
    },
    spicy_rabbit_skewer: {
        id: 'spicy_rabbit_skewer', name: 'Spicy Rabbit Skewer',
        description: 'Rabbit glazed with ember spice. Restores 28 HP and regenerates 22 HP over time.',
        color: 0xee7744, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 25,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 28, stats.maxHealth);
            stats._foodRegen = (stats._foodRegen ?? 0) + 22;
            return true;
        }
    },
    herb_crusted_rabbit: {
        id: 'herb_crusted_rabbit', name: 'Herb-Crusted Rabbit',
        description: 'Rabbit rolled in forest herbs and mushroom dust. Restores 30 HP, 15 MP, and regenerates 20 HP.',
        color: 0xbbcc88, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 30,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 30, stats.maxHealth);
            stats.mana   = Math.min(stats.mana   + 15, stats.maxMana);
            stats._foodRegen = (stats._foodRegen ?? 0) + 20;
            return true;
        }
    },
    wild_herb_broth: {
        id: 'wild_herb_broth', name: 'Wild Herb Broth',
        description: 'Thin venison broth steeped with herbs. Restores 12 HP and 25 MP.',
        color: 0x99cc77, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 25,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 12, stats.maxHealth);
            stats.mana   = Math.min(stats.mana   + 25, stats.maxMana);
            return true;
        }
    },
    herb_mushroom_pie: {
        id: 'herb_mushroom_pie', name: 'Herb & Mushroom Pie',
        description: 'A hearty forest pie. Restores 35 HP, 25 MP, and regenerates 20 HP over time.',
        color: 0xcc9955, icon: 'itm_sandwich', stackable: true, buyPrice: 0, sellPrice: 53,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 35, stats.maxHealth);
            stats.mana   = Math.min(stats.mana   + 25, stats.maxMana);
            stats._foodRegen = (stats._foodRegen ?? 0) + 20;
            return true;
        }
    },
    lucky_rabbit_stew: {
        id: 'lucky_rabbit_stew', name: "Lucky Rabbit's Stew",
        description: "Brewed with a rabbit's foot. Restores 22 HP and applies Blessed for 20s.",
        color: 0xddcc88, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 27,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 22, stats.maxHealth);
            stats._applyStatus?.('blessed', { duration: 20000 });
            return true;
        }
    },
    frost_venison: {
        id: 'frost_venison', name: 'Frost-Cured Venison',
        description: 'Venison slowly cured in enchanted ice. Restores 35 HP and regenerates 28 HP over time.',
        color: 0xaaddee, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 29,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 35, stats.maxHealth);
            stats._foodRegen = (stats._foodRegen ?? 0) + 28;
            return true;
        }
    },
    double_boar_rack: {
        id: 'double_boar_rack', name: 'Double Boar Rack',
        description: 'Two whole boar ribs roasted to perfection. Restores 65 HP instantly.',
        color: 0xdd7733, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 21,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 65, stats.maxHealth);
            return true;
        }
    },
    char_venison: {
        id: 'char_venison', name: 'Char-Seared Venison',
        description: 'Venison blackened over fierce ember heat. Restores 60 HP instantly.',
        color: 0x663322, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 38,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 60, stats.maxHealth);
            return true;
        }
    },
    ice_smoked_boar: {
        id: 'ice_smoked_boar', name: 'Ice-Smoked Boar',
        description: 'Boar slow-smoked over crystalline ice vapour. Restores 50 HP and regenerates 30 HP.',
        color: 0xaaccdd, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 30,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 50, stats.maxHealth);
            stats._foodRegen = (stats._foodRegen ?? 0) + 30;
            return true;
        }
    },
    boar_mushroom_stew: {
        id: 'boar_mushroom_stew', name: 'Boar & Mushroom Stew',
        description: 'Boar simmered with rich mushrooms. Restores 50 HP and regenerates 40 HP over time.',
        color: 0xaa6633, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 45,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 50, stats.maxHealth);
            stats._foodRegen = (stats._foodRegen ?? 0) + 40;
            return true;
        }
    },
    mushroom_risotto: {
        id: 'mushroom_risotto', name: 'Mushroom Risotto',
        description: 'Dense spore risotto with venison bits. Restores 22 HP, 40 MP, and boosts mana regen for 15s.',
        color: 0xbbaa66, icon: 'itm_mushroom', stackable: true, buyPrice: 0, sellPrice: 53,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 22, stats.maxHealth);
            stats.mana   = Math.min(stats.mana   + 40, stats.maxMana);
            stats._manaRegenBoost = (stats._manaRegenBoost ?? 0) + 15000;
            return true;
        }
    },
    venison_tartare: {
        id: 'venison_tartare', name: 'Venison Tartare',
        description: 'Finely prepared raw venison. Restores 20 HP and 20 MP instantly.',
        color: 0xcc5544, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 19,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 20, stats.maxHealth);
            stats.mana   = Math.min(stats.mana   + 20, stats.maxMana);
            return true;
        }
    },
    spectral_broth: {
        id: 'spectral_broth', name: 'Spectral Broth',
        description: 'Venison simmered with spectral dust. Restores 25 HP and 35 MP, and triples mana regen for 8s.',
        color: 0xbbaaff, icon: 'itm_sandwich', stackable: true, buyPrice: 0, sellPrice: 38,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 25, stats.maxHealth);
            stats.mana   = Math.min(stats.mana   + 35, stats.maxMana);
            stats._manaRegenBoost = (stats._manaRegenBoost ?? 0) + 8000;
            return true;
        }
    },
    void_jerky: {
        id: 'void_jerky', name: 'Void Jerky',
        description: 'Rabbit dried in void brine. Restores 40 HP but drains 10 MP. Unsettling aftertaste.',
        color: 0x882299, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 34,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 40, stats.maxHealth);
            stats.mana   = Math.max(0, stats.mana - 10);
            return true;
        }
    },
    corrupted_stew: {
        id: 'corrupted_stew', name: 'Corrupted Stew',
        description: 'Boar cooked in corrupted essence. Restores 90 HP but drains 30 MP. Power comes at a price.',
        color: 0x660088, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 50,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 90, stats.maxHealth);
            stats.mana   = Math.max(0, stats.mana - 30);
            return true;
        }
    },
    bone_herb_soup: {
        id: 'bone_herb_soup', name: 'Bone & Herb Soup',
        description: 'Slow-simmered bone stock with herbs. Raises max HP by 12 for 10 minutes and regenerates 25 HP over time.',
        color: 0xddccaa, icon: 'itm_sandwich', stackable: true, buyPrice: 0, sellPrice: 26,
        onUse: (stats) => {
            stats.addTempMaxHealth?.(12, 600000);
            stats._foodRegen = (stats._foodRegen ?? 0) + 25;
            return true;
        }
    },
    grand_feast: {
        id: 'grand_feast', name: 'Grand Feast',
        description: 'The ultimate campfire meal — all meats, all flavours. Fully restores HP and MP, regenerates 80 HP and leaves you Blessed for a minute.',
        color: 0xffd700, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 50,
        onUse: (stats) => {
            // No permanent max-HP gain: it stacked with every feast eaten.
            stats._applyStatus?.('blessed', { duration: 60000 });
            stats.health = stats.maxHealth;
            stats.mana   = stats.maxMana;
            stats._foodRegen = (stats._foodRegen ?? 0) + 80;
            return true;
        }
    },

    // ── More craftable potions ────────────────────────────────────────────────
    greater_mana_potion: {
        id: 'greater_mana_potion', name: 'Greater Mana Potion',
        description: 'A concentrated spore infusion. Restores 60 MP.',
        color: 0x3355ff, icon: 'itm_mana_potion', stackable: true, buyPrice: 0, sellPrice: 50,
        onUse: (stats) => { stats.mana = Math.min(stats.mana + 60, stats.maxMana); return true; }
    },
    regen_potion: {
        id: 'regen_potion', name: 'Regeneration Potion',
        description: 'Crystallised heart essence in herb tincture. Regenerates 80 HP over 20 seconds.',
        color: 0xff5566, icon: 'itm_hp_potion', stackable: true, buyPrice: 0, sellPrice: 72,
        onUse: (stats) => { stats._foodRegen = (stats._foodRegen ?? 0) + 80; return true; }
    },
    iron_skin_tonic: {
        id: 'iron_skin_tonic', name: 'Iron Skin Tonic',
        description: 'Ground bone dissolved in water. Raises max HP by 15 for 10 minutes.',
        color: 0xaabb99, icon: 'itm_hp_potion', stackable: true, buyPrice: 0, sellPrice: 18,
        onUse: (stats) => { stats.addTempMaxHealth?.(15, 600000); return true; }
    },
    speed_draught: {
        id: 'speed_draught', name: 'Speed Draught',
        description: "Lucky charm and frost combined. Applies Swift for 20s — you move 25% faster.",
        color: 0xaaffdd, icon: 'itm_mana_potion', stackable: true, buyPrice: 0, sellPrice: 34,
        onUse: (stats) => { stats._applyStatus?.('swift', { duration: 20000 }); return true; }
    },
    spectral_veil: {
        id: 'spectral_veil', name: 'Spectral Veil',
        description: 'Pure spectral essence bottled. Applies Blessed for 25s and restores 10 MP.',
        color: 0xccaaff, icon: 'itm_mana_potion', stackable: true, buyPrice: 0, sellPrice: 49,
        onUse: (stats) => {
            stats.mana = Math.min(stats.mana + 10, stats.maxMana);
            stats._applyStatus?.('blessed', { duration: 25000 });
            return true;
        }
    },
    clarity_elixir: {
        id: 'clarity_elixir', name: 'Elixir of Clarity',
        description: 'Spectral dust and heart crystal. Restores 40 MP and triples mana recovery for 20s.',
        color: 0x88ccff, icon: 'itm_mana_potion', stackable: true, buyPrice: 0, sellPrice: 103,
        onUse: (stats) => {
            stats.mana = Math.min(stats.mana + 40, stats.maxMana);
            stats._manaRegenBoost = (stats._manaRegenBoost ?? 0) + 20000;
            return true;
        }
    },
    antitoxin: {
        id: 'antitoxin', name: 'Antitoxin',
        description: 'Double-strength venom neutraliser. Clears Poisoned, restores 12 HP, and applies Blessed for 15s.',
        color: 0x44ff77, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 52,
        onUse: (stats) => {
            stats._clearStatus?.('poison');
            stats.health = Math.min(stats.health + 12, stats.maxHealth);
            stats._applyStatus?.('blessed', { duration: 15000 });
            return true;
        }
    },
    corrupted_flask: {
        id: 'corrupted_flask', name: 'Corrupted Flask',
        description: 'Distilled corrupted essence. Restores 55 MP but drains 20 HP. Dangerous.',
        color: 0x9900cc, icon: 'itm_mana_potion', stackable: true, buyPrice: 0, sellPrice: 41,
        onUse: (stats) => {
            stats.mana   = Math.min(stats.mana + 55, stats.maxMana);
            stats.health = Math.max(1, stats.health - 20);
            return true;
        }
    },
    thorn_potion: {
        id: 'thorn_potion', name: 'Thorn Potion',
        description: 'Venom and herb extract. Applies Blessed for 15s and regenerates 20 HP over time.',
        color: 0x33aa44, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 28,
        onUse: (stats) => {
            stats._foodRegen = (stats._foodRegen ?? 0) + 20;
            stats._applyStatus?.('blessed', { duration: 15000 });
            return true;
        }
    },
    moonveil_tonic: {
        id: 'moonveil_tonic', name: 'Moonveil Tonic',
        description: 'Ice, spectral dust and luck fused. Restores 22 HP, 22 MP, and applies Blessed for 30s.',
        color: 0xaaddff, icon: 'itm_mana_potion', stackable: true, buyPrice: 0, sellPrice: 80,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 22, stats.maxHealth);
            stats.mana   = Math.min(stats.mana   + 22, stats.maxMana);
            stats._applyStatus?.('blessed', { duration: 30000 });
            return true;
        }
    },
    wildfire_tonic: {
        id: 'wildfire_tonic', name: 'Wildfire Tonic',
        description: 'Ember and venom fused. Restores 30 HP and applies Blessed for 18s.',
        color: 0xff5500, icon: 'itm_hp_potion', stackable: true, buyPrice: 0, sellPrice: 65,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 30, stats.maxHealth);
            stats._applyStatus?.('blessed', { duration: 18000 });
            return true;
        }
    },
    double_down_elixir: {
        id: 'double_down_elixir', name: 'Double-Down Elixir',
        description: 'Equal parts health and mana restoration. Restores 35 HP and 35 MP at once.',
        color: 0xff88aa, icon: 'itm_hp_potion', stackable: true, buyPrice: 0, sellPrice: 45,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 35, stats.maxHealth);
            stats.mana   = Math.min(stats.mana   + 35, stats.maxMana);
            return true;
        }
    },

    // ── Regional materials ────────────────────────────────────────────────────
    bone_fragment: {
        id: 'bone_fragment', name: 'Bone Fragment',
        description: 'Cracked bone from a skeleton. Useful for crafting.',
        color: 0xeeddcc, icon: 'itm_stone', stackable: true, buyPrice: 0, sellPrice: 6, onUse: () => false,
    },
    venom_sac: {
        id: 'venom_sac', name: 'Venom Sac',
        description: 'A swollen sac of concentrated poison. Handle carefully.',
        color: 0x66cc22, icon: 'itm_sac', stackable: true, buyPrice: 0, sellPrice: 12, onUse: () => false,
    },
    ember_stone: {
        id: 'ember_stone', name: 'Ember Stone',
        description: 'A stone infused with volcanic heat. Warm to the touch.',
        color: 0xff6622, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 15, onUse: () => false,
    },
    ice_crystal: {
        id: 'ice_crystal', name: 'Ice Crystal',
        description: 'A shard of enchanted tundra ice that never melts.',
        color: 0x88ddff, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 15, onUse: () => false,
    },
    spectral_dust: {
        id: 'spectral_dust', name: 'Spectral Dust',
        description: 'The residue of a dissolved spirit. Shimmers faintly.',
        color: 0xaaaaff, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 18, onUse: () => false,
    },
    mushroom_spore: {
        id: 'mushroom_spore', name: 'Mushroom Spore',
        description: 'Dense spores from deep-cave fungi. Mildly toxic.',
        color: 0xaa8833, icon: 'itm_mushroom', stackable: true, buyPrice: 0, sellPrice: 8, onUse: () => false,
    },
    corrupted_essence: {
        id: 'corrupted_essence', name: 'Corrupted Essence',
        description: 'Concentrated void energy. Pulsates with unstable power.',
        color: 0xcc00ff, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 30, onUse: () => false,
    },

    // ── Gathering tools ───────────────────────────────────────────────────────
    iron_axe: {
        id: 'iron_axe', name: 'Iron Axe',
        description: 'Required to gather Wood nodes.',
        color: 0x888888, icon: 'itm_scythe', stackable: false, buyPrice: 45, sellPrice: 15,
        onUse: () => false,
    },
    // 3D: held in the left hand, it lights the way (dungeons, caves, the night).
    torch: {
        id: 'torch', name: 'Torch',
        description: 'Pitch-soaked rags on a stick. Held in the left hand, it lights the dark around you.',
        color: 0xff9a3a, icon: 'itm_wand_01', stackable: false, slot: 'offHand', buyPrice: 8, sellPrice: 2,
        onUse: (stats) => stats.equipItem('torch'),
    },
    iron_pickaxe: {
        id: 'iron_pickaxe', name: 'Iron Pickaxe',
        description: 'Required to gather Mineral Ore nodes.',
        color: 0x777788, icon: 'itm_pickaxe', stackable: false, buyPrice: 50, sellPrice: 17,
        onUse: () => false,
    },

    // Better tools (Harvest): steel finds more and rarer; silver seams and gem veins need the steel pickaxe
    steel_pickaxe: {
        id: 'steel_pickaxe', name: 'Steel Pickaxe',
        description: 'A tempered steel head on an ash haft. Breaks silver seams and gem veins; finds more in every rock.',
        color: 0xa8b0bc, icon: 'itm_pickaxe', stackable: false, buyPrice: 0, sellPrice: 156, onUse: () => false,
    },
    steel_axe: {
        id: 'steel_axe', name: 'Steel Axe',
        description: 'A steel axe that holds its edge. More wood from every log, and the heartwood more often.',
        color: 0xa8b0bc, icon: 'axe', stackable: false, buyPrice: 0, sellPrice: 124, onUse: () => false,
    },
    skinning_knife: {
        id: 'skinning_knife', name: 'Skinning Knife',
        description: 'A short curved blade with a leather grip, for taking a hide whole. Cleaner cuts, fewer torn hides.',
        color: 0x9aa0a8, icon: 'dagger', stackable: false, buyPrice: 0, sellPrice: 56, onUse: () => false,
    },

    // ── Gathered resources ────────────────────────────────────────────────────
    wood: {
        id: 'wood', name: 'Wood',
        description: 'Gathered timber. Used in campfire construction and basic crafting.',
        color: 0x8b5e3c, icon: 'itm_log', stackable: true, sellPrice: 4, onUse: () => false,
    },
    // (0.64, the user 2026-12-12: "make throwing small rocks possible to distract enemies… harvestable and stackable") thrown
    // from the hotbar or the Inventory: where it lands, a foe that has not seen you goes to look
    small_rock: {
        id: 'small_rock', name: 'Small Rock',
        description: 'A smooth stone that fits the hand. Thrown, it clatters where it lands — a foe that has not seen you goes to look.',
        color: 0x8a8580, stackable: true, sellPrice: 0, throwable: true,
        onUse: (stats) => { stats._throwQueue = (stats._throwQueue ?? 0) + 1; return true; },
    },
    mineral_ore: {
        id: 'mineral_ore', name: 'Mineral Ore',
        description: 'Raw ore from a mineral vein. Can be smelted or traded for Glint.',
        color: 0x8888aa, icon: 'itm_iron_ore', stackable: true, sellPrice: 8, onUse: () => false,
    },

    // ── Arrows, bolts and quivers (Combat C5; rules in systems/ammo.js) ──────
    stick: {
        id: 'stick', name: 'Stick', description: 'A straight, dry stick. Two make the shafts for ten arrows or ten bolts. Cut from Wood (1 Wood → 4 Sticks).',
        color: 0xa07850, icon: 'itm_log', stackable: true, buyPrice: 0, sellPrice: 1, onUse: () => false,
    },
    feather: {
        id: 'feather', name: 'Feather', description: 'A flight feather from a winged creature. One fletches ten arrows.',
        color: 0xf0f0e8, icon: 'itm_feather', stackable: true, buyPrice: 1, sellPrice: 0, onUse: () => false,
    },
    basic_arrow: {
        id: 'basic_arrow', name: 'Basic Arrow', description: 'A plain arrow. Shot by a bow from your quiver. About a third come back after a kill.',
        color: 0xc8b088, stackable: true, buyPrice: 1, sellPrice: 0, ammo: 'arrow', onUse: () => false,
    },
    broadhead_arrow: {
        id: 'broadhead_arrow', name: 'Broadhead Arrow', description: 'A wide iron head: +35% damage. About a third come back.',
        color: 0x9999aa, stackable: true, buyPrice: 0, sellPrice: 3, ammo: 'arrow', onUse: () => false,
    },
    poison_arrow: {
        id: 'poison_arrow', name: 'Poison Arrow', description: 'Dipped in venom: the enemy it hits is Poisoned. The poison is spent — about a third come back as basic arrows.',
        color: 0x66cc22, stackable: true, buyPrice: 0, sellPrice: 2, ammo: 'arrow', onUse: () => false,
    },
    explosive_arrow: {
        id: 'explosive_arrow', name: 'Explosive Arrow', description: 'Bursts where it lands and hurts every enemy close by. Nothing comes back from an enemy it kills.',
        color: 0xff6622, stackable: true, buyPrice: 0, sellPrice: 4, ammo: 'arrow', onUse: () => false,
    },
    bolt: {
        id: 'bolt', name: 'Bolt', description: 'A short, heavy crossbow bolt. About a third come back after a kill.',
        color: 0x887766, stackable: true, buyPrice: 1, sellPrice: 0, ammo: 'bolt', onUse: () => false,
    },
    // (2026-12-13, the user: "maybe just have to buy the back scabbard") carried, your sword rides on your back
    back_scabbard: {
        id: 'back_scabbard', name: 'Back Scabbard', description: 'A leather scabbard worn across the back, the hilt over your right shoulder. While you carry it your sword rides there instead of at your belt (sell it or set it down to go back).',
        color: 0x5a3620, stackable: false, tier: 1, buyPrice: 30, sellPrice: 10, onUse: () => false,
    },
    small_quiver: {
        id: 'small_quiver', name: 'Small Quiver', description: 'Holds 30 arrows or bolts of one kind. Out of a fight it refills from your satchel.',
        color: 0x8b5a2b, stackable: false, slot: 'quiver', wear: 'quiver', tier: 1, quiver: { kinds: 1 }, buyPrice: 25, sellPrice: 8,
        onUse: (stats) => stats.equipItem('small_quiver'),
    },
    large_quiver: {
        id: 'large_quiver', name: 'Large Quiver', description: 'Two kinds, 30 of each (60) — say basic and poison arrows.',
        color: 0x6b4423, stackable: false, slot: 'quiver', wear: 'large_quiver', tier: 2, quiver: { kinds: 2 }, buyPrice: 0, sellPrice: 59,
        onUse: (stats) => stats.equipItem('large_quiver'),
    },
    hunters_quiver: {
        id: 'hunters_quiver', name: "Hunter's Quiver", description: 'Three kinds, 30 of each (90).',
        color: 0x4a3018, stackable: false, slot: 'quiver', wear: 'hunters_quiver', tier: 3, quiver: { kinds: 3 }, buyPrice: 0, sellPrice: 124,
        onUse: (stats) => stats.equipItem('hunters_quiver'),
    },

    // ── Satchel upgrades ─────────────────────────────────────────────────────
    expanded_haversack: {
        id: 'expanded_haversack', name: 'Expanded Haversack',
        description: 'Aether-Oak fiber reinforcement. Upgrades Satchel to Tier II (20 slots).',
        color: 0x886633, icon: 'itm_pouch', stackable: false, buyPrice: 120, sellPrice: 40,
        onUse: (stats) => { if (stats.satchelTier >= 2) return false; stats.satchelTier = 2; return true; }
    },
    runic_satchel: {
        id: 'runic_satchel', name: 'Runic Satchel',
        description: '"Weightless" runes stitched into the lining. Upgrades Satchel to Tier III (35 slots).',
        color: 0xaa55ff, icon: 'itm_pouch', stackable: false, buyPrice: 280, sellPrice: 159,
        onUse: (stats) => { if (stats.satchelTier >= 3) return false; stats.satchelTier = 3; return true; }
    },
    void_fold: {
        id: 'void_fold', name: 'Void-Fold Relic',
        description: 'Folds micro-rifts into your pouch. Upgrades Satchel to Tier IV (60 slots).',
        color: 0x220066, icon: 'itm_relic', stackable: false, buyPrice: 600, sellPrice: 200,
        onUse: (stats) => { if (stats.satchelTier >= 4) return false; stats.satchelTier = 4; return true; }
    },

    // ── Crafted Equipment ────────────────────────────────────────────────────
    hunters_cloak: {
        id: 'hunters_cloak', name: "Hunter's Cloak",
        description: 'Stitched from wolf pelt and deer hide. Light but durable. +2 AGI, +1 STA.',
        color: 0x886644, icon: 'itm_leather_armor', stackable: false, slot: 'body', tier: 2, rarity: 'uncommon',
        wear: 'travelling_cloak', wearSlot: 'cape', wearColors: { primary: '#886644' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { agility: 2, stamina: 1 }, buyPrice: 0, sellPrice: 107,
        onUse: (stats) => stats.equipItem('hunters_cloak'),
    },
    corrupted_hide_armor: {
        id: 'corrupted_hide_armor', name: 'Corrupted Hide Armor',
        description: 'Void-tainted leather that hums with dark energy. +2 STR, +2 INT.',
        color: 0x440066, icon: 'itm_iron_armor', stackable: false, slot: 'body', tier: 3, rarity: 'rare',
        wear: 'leather_jerkin', wearColors: { primary: '#440066', collar: '#220033' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { strength: 2, intelligence: 2 }, buyPrice: 0, sellPrice: 164,
        onUse: (stats) => stats.equipItem('corrupted_hide_armor'),
    },
    bone_ring: {
        id: 'bone_ring', name: 'Bone Ring',
        description: 'Carved from tusk and bone. Crude but effective. +1 STR, +1 AGI.',
        color: 0xeeddaa, icon: 'itm_ring_01', stackable: false, slot: 'accessory', tier: 1, rarity: 'common',
        wear: 'ring', wearSlot: 'ring', wearColors: { primary: '#eeddaa' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { strength: 1, agility: 1 }, buyPrice: 0, sellPrice: 54,
        onUse: (stats) => stats.equipItem('bone_ring'),
    },
    void_pendant: {
        id: 'void_pendant', name: 'Void Pendant',
        description: 'Crystallised corruption shaped into a focus. +3 INT. Deepens shadow resonance.',
        color: 0x7700cc, icon: 'itm_necklace_02', stackable: false, slot: 'accessory', tier: 3, rarity: 'rare',
        wear: 'amulet', wearSlot: 'neck', wearColors: { primary: '#7700cc' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { intelligence: 3 }, buyPrice: 0, sellPrice: 152,
        onUse: (stats) => { stats.gainResonance('shadow', 8); return stats.equipItem('void_pendant'); },
    },
    tusk_blade: {
        id: 'tusk_blade', name: 'Tusk Blade',
        description: 'A dagger ground from boar ivory and iron. Brutal at close range. +3 STR.',
        color: 0xddccaa, icon: 'itm_sword_01', stackable: false, icon: 'itm_sword_01', slot: 'weapon', tier: 2, weaponType: 'spell_blade', rarity: 'uncommon',
        stats: { strength: 3 }, buyPrice: 0, sellPrice: 83,
        onUse: (stats) => stats.equipItem('tusk_blade'),
    },
    void_fang: {
        id: 'void_fang', name: 'Void Fang',
        description: 'A corrupted blade that pulses with shadow energy. +2 STR, +3 INT.',
        color: 0x8800cc, icon: 'itm_sword_02', stackable: false, icon: 'itm_sword_02', slot: 'weapon', tier: 3, weaponType: 'spell_blade', rarity: 'rare',
        stats: { strength: 2, intelligence: 3 }, buyPrice: 0, sellPrice: 178,
        onUse: (stats) => stats.equipItem('void_fang'),
    },

    // ── Equipment — Body ─────────────────────────────────────────────────────
    scholars_tunic: {
        id: 'scholars_tunic', name: "Scholar's Tunic",
        description: 'Standard scholarly attire. +1 STA.',
        color: 0x334488, icon: 'itm_mantua', stackable: false, slot: 'body', tier: 1,
        wear: 'tunic', wearColors: { primary: '#334488' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { stamina: 1 }, buyPrice: 70, sellPrice: 24,
        onUse: (stats) => stats.equipItem('scholars_tunic'),
    },
    violet_silk_robes: {
        id: 'violet_silk_robes', name: 'Violet Silk Robes',
        description: 'Conductive silk that enhances Aether flow. +2 INT, +2 STA.',
        color: 0x6622aa, icon: 'itm_mantua', stackable: false, slot: 'body', tier: 2,
        wear: 'robe', wearColors: { primary: '#6622aa' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { intelligence: 2, stamina: 2 }, buyPrice: 180, sellPrice: 112,
        onUse: (stats) => stats.equipItem('violet_silk_robes'),
    },

    // ── Equipment — Head ─────────────────────────────────────────────────────
    scholars_cowl: {
        id: 'scholars_cowl', name: "Scholar's Cowl",
        description: 'A simple hood. +1 INT.',
        color: 0x224466, icon: 'itm_hood', stackable: false, slot: 'head', tier: 1,
        wear: 'hood', wearColors: { primary: '#224466' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { intelligence: 1 }, buyPrice: 60, sellPrice: 20,
        onUse: (stats) => stats.equipItem('scholars_cowl'),
    },

    // ── Equipment — Accessories ──────────────────────────────────────────────
    iron_ring: {
        id: 'iron_ring', name: 'Iron Ring',
        description: 'A plain iron ring. +1 STR.',
        color: 0x888888, icon: 'itm_ring_01', stackable: false, slot: 'accessory', tier: 1,
        wear: 'ring', wearSlot: 'ring', wearColors: { primary: '#888888' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { strength: 1 }, buyPrice: 40, sellPrice: 14,
        onUse: (stats) => stats.equipItem('iron_ring'),
    },
    resonance_amulet: {
        id: 'resonance_amulet', name: 'Resonance Amulet',
        description: 'Hums faintly with Aether. +2 INT, +1 AGI.',
        color: 0xffaa44, icon: 'itm_necklace_01', stackable: false, slot: 'accessory', tier: 2,
        wear: 'amulet', wearSlot: 'neck', wearColors: { primary: '#ffaa44' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { intelligence: 2, agility: 1 }, buyPrice: 150, sellPrice: 154,
        onUse: (stats) => stats.equipItem('resonance_amulet'),
    },

    // ══════════════════════════════════════════════════════════════════════════
    // WEAPONS — 40 total: 4 families × 5 tiers × 2 variants
    // T1 Common / T2 Uncommon — sold at merchant
    // T3 Rare / T4 Epic — found in chests and boss drops
    // T5 Legendary — hidden quest rewards only (no buyPrice)
    // Enchants pre-rolled on T3+ weapons
    // ══════════════════════════════════════════════════════════════════════════

    // ── STAFF — spell amplification, no mana cost on physical hits ────────────

    // ── Combat C1: the new weapon types ──────────────────────────────────────
    willow_wand: {
        id: 'willow_wand', name: 'Willow Wand',
        description: 'A slim willow wand. Quick, light bolts — best against one enemy up close. +2 INT.',
        color: 0x9bbb66, icon: 'itm_wand_01', stackable: false, slot: 'weapon', tier: 1, weaponType: 'wand', rarity: 'common',
        stats: { intelligence: 2 }, buyPrice: 60, sellPrice: 20,
    },
    crystal_wand: {
        id: 'crystal_wand', name: 'Crystal Wand',
        description: 'A wand tipped with clear crystal. Quick bolts that bite harder. +4 INT, +1 AGI.',
        color: 0x99ddff, icon: 'itm_wand_02', stackable: false, slot: 'weapon', tier: 2, weaponType: 'wand', rarity: 'uncommon',
        stats: { intelligence: 4, agility: 1 }, buyPrice: 170, sellPrice: 55,
    },
    ash_bo: {
        id: 'ash_bo', name: 'Ash Bo Staff',
        description: 'A fighting pole of seasoned ash. Fast blows with good reach. Two hands. +2 AGI, +1 STR.',
        color: 0xb08850, icon: 'itm_log', stackable: false, slot: 'weapon', tier: 1, weaponType: 'bo', rarity: 'common',
        stats: { agility: 2, strength: 1 }, buyPrice: 55, sellPrice: 18,
        lpcLayer: [{ type: 'weapon', id: 'polearm/cane/male', itemName: 'cane', zPos: 140 }],
    },
    hunting_spear: {
        id: 'hunting_spear', name: 'Hunting Spear',
        description: 'A plain ash spear with an iron point. The longest reach — keep enemies away. Two hands. +3 STR.',
        color: 0xa0a0a0, icon: 'itm_stone_sword', stackable: false, slot: 'weapon', tier: 1, weaponType: 'spear', rarity: 'common',
        stats: { strength: 3 }, buyPrice: 70, sellPrice: 24,
    },
    iron_spear: {
        id: 'iron_spear', name: 'Iron Spear',
        description: 'A soldier\'s spear, iron from socket to point. Two hands. +5 STR, +1 AGI.',
        color: 0xb8b8c8, icon: 'itm_stone_sword', stackable: false, slot: 'weapon', tier: 2, weaponType: 'spear', rarity: 'uncommon',
        stats: { strength: 5, agility: 1 }, buyPrice: 180, sellPrice: 60,
    },
    iron_mace: {
        id: 'iron_mace', name: 'Iron Mace',
        description: 'A flanged iron head on a short haft. Slow blows that crack armour. +4 STR.',
        color: 0x888899, icon: 'itm_stone', stackable: false, slot: 'weapon', tier: 1, weaponType: 'mace', rarity: 'common',
        stats: { strength: 4 }, buyPrice: 75, sellPrice: 25,
    },
    hand_axe: {
        id: 'hand_axe', name: 'Hand Axe',
        description: 'A woodsman\'s axe balanced for fighting. Strong chops that can hit two. +3 STR, +1 STA.',
        color: 0x996644, icon: 'itm_pickaxe', stackable: false, slot: 'weapon', tier: 1, weaponType: 'axe', rarity: 'common',
        stats: { strength: 3, stamina: 1 }, buyPrice: 70, sellPrice: 23,
    },
    wooden_shield: {
        id: 'wooden_shield', name: 'Wooden Shield',
        description: 'Planks bound in iron. Off hand. Raise it to stop most of the damage. +2 STA.',
        color: 0x8a6a3a, icon: 'itm_wooden_box', stackable: false, slot: 'weapon', tier: 1, weaponType: 'shield', rarity: 'common',
        stats: { stamina: 2 }, buyPrice: 50, sellPrice: 16,
    },
    iron_heater: {
        id: 'iron_heater', name: 'Iron Heater Shield',
        description: 'A knight\'s heater shield faced with iron. Off hand. +4 STA, +1 STR.',
        color: 0x9999aa, icon: 'itm_wooden_box', stackable: false, slot: 'weapon', tier: 2, weaponType: 'shield', rarity: 'uncommon',
        stats: { stamina: 4, strength: 1 }, buyPrice: 160, sellPrice: 52,
    },
    light_crossbow: {
        id: 'light_crossbow', name: 'Light Crossbow',
        description: 'A hunter\'s crossbow. Slow to reload, hits very hard at range. Two hands. +3 AGI, +2 STR.',
        color: 0x7a5a3a, icon: 'itm_bow_02', stackable: false, slot: 'weapon', tier: 1, weaponType: 'crossbow', rarity: 'common',
        stats: { agility: 3, strength: 2 }, buyPrice: 95, sellPrice: 32,
    },
    claymore: {
        id: 'claymore', name: 'Claymore',
        description: 'A great two-handed sword. Slow, wide, heavy sweeps. Two hands. +6 STR.',
        color: 0xc0c0d0, icon: 'itm_sword_02', stackable: false, slot: 'weapon', tier: 2, weaponType: 'greatsword', rarity: 'uncommon',
        stats: { strength: 6 }, buyPrice: 210, sellPrice: 70,
        lpcLayer: [
            { type: 'weapon', id: 'sword/longsword',                 zPos: 140 },
            { type: 'weapon', id: 'sword/longsword', itemName: 'behind/longsword', zPos: 5   },
        ],
    },
    battle_axe: {   /* (2026-12-13, the user's battle-axe sheet: a new weapon) */
        id: 'battle_axe', name: 'Battle Axe',
        description: 'A double-bitted axe on a long haft. The heaviest blows of all: slow, crushing, wide. Two hands. +7 STR.',
        color: 0x9aa3ad, icon: 'itm_pickaxe', stackable: false, slot: 'weapon', tier: 2, weaponType: 'battleaxe', rarity: 'uncommon',
        stats: { strength: 7 }, buyPrice: 230, sellPrice: 76,
    },
    novice_staff: {
        id: 'novice_staff', name: 'Novice Staff',
        description: 'Oak wood. Basic arcane focus. +2 INT.',
        color: 0x9b6e4c, icon: 'itm_wand_01', stackable: false, slot: 'weapon', tier: 1, weaponType: 'staff', rarity: 'common',
        stats: { intelligence: 2 }, buyPrice: 80, sellPrice: 28,
        onUse: (stats) => stats.equipItem('novice_staff'),
    },
    weathered_sage_staff: {
        id: 'weathered_sage_staff', name: "Weathered Sage's Staff",
        description: 'Worn smooth by years of use. +1 INT, +1 STA.',
        color: 0x8a7060, icon: 'itm_wand_01', stackable: false, slot: 'weapon', tier: 1, weaponType: 'staff', rarity: 'common',
        stats: { intelligence: 1, stamina: 1 }, buyPrice: 65, sellPrice: 22,
        onUse: (stats) => stats.equipItem('weathered_sage_staff'),
    },
    adepts_spire: {
        id: 'adepts_spire', name: "Adept's Spire",
        description: 'Crystal-tipped. Faster spell structuring. +4 INT, +1 AGI.',
        color: 0x44aaff, stackable: false, icon: 'itm_wand_02', slot: 'weapon', tier: 2, weaponType: 'staff', rarity: 'uncommon',
        stats: { intelligence: 4, agility: 1 }, buyPrice: 200, sellPrice: 70,
        onUse: (stats) => stats.equipItem('adepts_spire'),
    },
    mossy_branch_staff: {
        id: 'mossy_branch_staff', name: 'Mossy Branch Staff',
        description: 'A living branch from an ancient tree. +3 INT, +1 STA.',
        color: 0x4a9944, stackable: false, icon: 'itm_wand_02', slot: 'weapon', tier: 2, weaponType: 'staff', rarity: 'uncommon',
        stats: { intelligence: 3, stamina: 1 }, buyPrice: 175, sellPrice: 60,
        onUse: (stats) => stats.equipItem('mossy_branch_staff'),
    },
    verdant_focus: {
        id: 'verdant_focus', name: 'Verdant Focus',
        description: 'Living crystal infused with nature-energy. +6 INT, +2 AGI. [Resonant]',
        color: 0x22ccff, stackable: false, icon: 'itm_wand_02', slot: 'weapon', tier: 3, weaponType: 'staff', rarity: 'rare',
        stats: { intelligence: 6, agility: 2 }, enchant: 'resonant', buyPrice: 380, sellPrice: 147,
        onUse: (stats) => stats.equipItem('verdant_focus'),
    },
    crystalline_rod: {
        id: 'crystalline_rod', name: 'Crystalline Rod',
        description: 'Aether-crystal rod that amplifies mana flow. +5 INT, +2 STA. [Arcane Surge]',
        color: 0x88ccff, stackable: false, icon: 'itm_wand_02', slot: 'weapon', tier: 3, weaponType: 'staff', rarity: 'rare',
        stats: { intelligence: 5, stamina: 2 }, enchant: 'arcane_surge', buyPrice: 360, sellPrice: 138,
        onUse: (stats) => stats.equipItem('crystalline_rod'),
    },
    void_channel: {
        id: 'void_channel', name: 'Void Channel',
        description: 'Channels void-energy into spells. +9 INT, +3 AGI. [Void-Touched] [Lore: 20% void pulse on hit]',
        color: 0x7733cc, stackable: false, icon: 'itm_wand_02', slot: 'weapon', tier: 4, weaponType: 'staff', rarity: 'epic',
        stats: { intelligence: 9, agility: 3 }, enchant: 'void_touched', loreAbility: 'chain_void',
        buyPrice: 750, sellPrice: 327,
        onUse: (stats) => stats.equipItem('void_channel'),
    },
    arcane_sceptre: {
        id: 'arcane_sceptre', name: 'Arcane Sceptre',
        description: 'Pure arcane authority. +8 INT, +3 STA. [Flame-Kissed] [Lore: 25% chain-lightning arc]',
        color: 0x9944ff, stackable: false, icon: 'itm_wand_02', slot: 'weapon', tier: 4, weaponType: 'staff', rarity: 'epic',
        stats: { intelligence: 8, stamina: 3 }, enchant: 'flame_kissed', loreAbility: 'chain_lightning',
        buyPrice: 720, sellPrice: 339,
        onUse: (stats) => stats.equipItem('arcane_sceptre'),
    },
    staff_of_first_covenant: {
        id: 'staff_of_first_covenant', name: 'Staff of the First Concord',
        description: 'Forged at the founding of the Arcane Concord. +12 INT, +4 AGI. [+25% all spell damage]',
        color: 0xffd700, stackable: false, icon: 'itm_wand_02', slot: 'weapon', tier: 5, weaponType: 'staff', rarity: 'legendary',
        stats: { intelligence: 12, agility: 4 }, passive: 'spell_amplifier', sellPrice: 999,
        onUse: (stats) => stats.equipItem('staff_of_first_covenant'),
    },
    heartwood_resonator: {
        id: 'heartwood_resonator', name: 'Heartwood Resonator',
        description: "Resonates with the forest's living heartbeat. +10 INT, +5 STA. [+50% mana regen]",
        color: 0xffd700, stackable: false, icon: 'itm_wand_02', slot: 'weapon', tier: 5, weaponType: 'staff', rarity: 'legendary',
        stats: { intelligence: 10, stamina: 5 }, passive: 'nature_bond', sellPrice: 999,
        onUse: (stats) => stats.equipItem('heartwood_resonator'),
    },

    // ── SPELL BLADE — 2 MP per hit, +35% arcane damage when augmented ─────────

    longsword: {
        id: 'longsword', name: 'Longsword',
        description: 'A well-balanced longsword. Hits cost 2 MP, deal +35% arcane. +3 STR, +1 INT.',
        color: 0xaaaacc, stackable: false, icon: 'itm_sword_01', slot: 'weapon', tier: 1, weaponType: 'spell_blade', rarity: 'common',
        stats: { strength: 3, intelligence: 1 }, buyPrice: 90, sellPrice: 70,
        lpcLayer: [
            { type: 'weapon', id: 'sword/longsword',                 zPos: 140 },
            { type: 'weapon', id: 'sword/longsword', itemName: 'behind/longsword', zPos: 5   },
        ],
        onUse: (stats) => stats.equipItem('longsword'),
    },
    katana: {
        id: 'katana', name: 'Katana',
        description: 'A razor-sharp katana. Swift strikes cost 2 MP, deal +40% arcane. +4 STR, +2 INT.',
        color: 0xccccaa, stackable: false, icon: 'itm_sword_01', slot: 'weapon', tier: 2, weaponType: 'spell_blade', rarity: 'uncommon',
        stats: { strength: 4, intelligence: 2 }, buyPrice: 160, sellPrice: 154,
        lpcLayer: [
            { type: 'weapon', id: 'sword/katana',                             zPos: 142 },
            { type: 'weapon', id: 'sword/katana', itemName: 'behind/katana',  zPos: 5   },
        ],
        onUse: (stats) => stats.equipItem('katana'),
    },
    iron_spell_blade: {
        id: 'iron_spell_blade', name: 'Iron Spell-Blade',
        description: 'Iron blade with a mana crystal at the hilt. Hits cost 2 MP, deal +35% arcane. +2 STR, +1 INT.',
        color: 0x999999, stackable: false, icon: 'itm_sword_01', slot: 'weapon', tier: 1, weaponType: 'spell_blade', rarity: 'common',
        stats: { strength: 2, intelligence: 1 }, buyPrice: 70, sellPrice: 24,
        onUse: (stats) => stats.equipItem('iron_spell_blade'),
    },
    etched_shortsword: {
        id: 'etched_shortsword', name: 'Etched Shortsword',
        description: 'Simple blade etched with arcane runes. Hits cost 2 MP, deal +35% arcane. +1 STR, +2 INT.',
        color: 0x888888, stackable: false, icon: 'itm_sword_01', slot: 'weapon', tier: 1, weaponType: 'spell_blade', rarity: 'common',
        stats: { strength: 1, intelligence: 2 }, buyPrice: 60, sellPrice: 20,
        onUse: (stats) => stats.equipItem('etched_shortsword'),
    },
    spell_blade: {
        id: 'spell_blade', name: 'Spell-Blade',
        description: 'Arcane-forged short sword. Hits cost 2 MP, deal +35% arcane. +3 INT, +2 STR.',
        color: 0x44ccff, stackable: false, icon: 'itm_sword_01', slot: 'weapon', tier: 2, weaponType: 'spell_blade', rarity: 'uncommon',
        stats: { intelligence: 3, strength: 2 }, buyPrice: 180, sellPrice: 60,
        onUse: (stats) => stats.equipItem('spell_blade'),
    },
    arcane_saber: {
        id: 'arcane_saber', name: 'Arcane Saber',
        description: 'Longer blade for wider swings. Hits cost 2 MP, deal +35% arcane. +2 INT, +3 STR.',
        color: 0x55aadd, stackable: false, icon: 'itm_sword_01', slot: 'weapon', tier: 2, weaponType: 'spell_blade', rarity: 'uncommon',
        stats: { intelligence: 2, strength: 3 }, buyPrice: 165, sellPrice: 55,
        onUse: (stats) => stats.equipItem('arcane_saber'),
    },
    resonant_edge: {
        id: 'resonant_edge', name: 'Resonant Edge',
        description: 'Hums with resonant energy. Hits cost 2 MP, deal +35% arcane. +4 INT, +3 STR. [Resonant]',
        color: 0x33aaff, stackable: false, icon: 'itm_sword_02', slot: 'weapon', tier: 3, weaponType: 'spell_blade', rarity: 'rare',
        stats: { intelligence: 4, strength: 3 }, enchant: 'resonant', buyPrice: 370, sellPrice: 224,
        onUse: (stats) => stats.equipItem('resonant_edge'),
    },
    mana_etched_sword: {
        id: 'mana_etched_sword', name: 'Mana-Etched Sword',
        description: 'Runes cover every inch. Hits cost 2 MP, deal +35% arcane. +5 INT, +2 STR. [Arcane Surge]',
        color: 0x66ccff, stackable: false, icon: 'itm_sword_02', slot: 'weapon', tier: 3, weaponType: 'spell_blade', rarity: 'rare',
        stats: { intelligence: 5, strength: 2 }, enchant: 'arcane_surge', buyPrice: 390, sellPrice: 130,
        onUse: (stats) => stats.equipItem('mana_etched_sword'),
    },
    void_slicer: {
        id: 'void_slicer', name: 'Void-Slicer',
        description: 'A blade that cuts through reality. Hits cost 2 MP, +35% arcane. +7 INT, +5 STR. [Void-Touched] [Lore: 20% void stun]',
        color: 0x9944ff, stackable: false, icon: 'itm_sword_02', slot: 'weapon', tier: 4, weaponType: 'spell_blade', rarity: 'epic',
        stats: { intelligence: 7, strength: 5 }, enchant: 'void_touched', loreAbility: 'void_stun',
        buyPrice: 780, sellPrice: 364,
        onUse: (stats) => stats.equipItem('void_slicer'),
    },
    arcane_war_blade: {
        id: 'arcane_war_blade', name: 'Arcane War-Blade',
        description: 'Battle-tested arcane fury. Hits cost 2 MP, +35% arcane. +6 INT, +6 STR. [Flame-Kissed] [Lore: 20% arcane burst hits 2 more]',
        color: 0xcc66ff, stackable: false, icon: 'itm_sword_02', slot: 'weapon', tier: 4, weaponType: 'spell_blade', rarity: 'epic',
        stats: { intelligence: 6, strength: 6 }, enchant: 'flame_kissed', loreAbility: 'arcane_burst',
        buyPrice: 800, sellPrice: 290,
        onUse: (stats) => stats.equipItem('arcane_war_blade'),
    },
    blade_of_the_covenant: {
        id: 'blade_of_the_covenant', name: 'Blade of the Concord',
        description: 'One of the original Concord weapons. Hits cost 2 MP, deal +35% arcane. +9 INT, +7 STR. [Blade strikes grant 2 MP if INT > 12]',
        color: 0xffd700, stackable: false, icon: 'itm_sword_02', slot: 'weapon', tier: 5, weaponType: 'spell_blade', rarity: 'legendary',
        stats: { intelligence: 9, strength: 7 }, passive: 'mana_on_hit', sellPrice: 999,
        onUse: (stats) => stats.equipItem('blade_of_the_covenant'),
    },
    cleaver_of_vorgos: {
        id: 'cleaver_of_vorgos', name: "The Warlord's Cleaver",   // (id kept for saves; canon Vorgos is the Universal Sentinel, not a warlord — canon check 2026-11-20)
        description: "A nameless warlord's legendary blade. Hits cost 2 MP, deal +35% arcane. +12 STR, +4 INT. [3× damage vs enemies below 30% HP]",
        color: 0xffd700, stackable: false, icon: 'itm_sword_02', slot: 'weapon', tier: 5, weaponType: 'spell_blade', rarity: 'legendary',
        stats: { strength: 12, intelligence: 4 }, passive: 'execute_strike', sellPrice: 999,
        onUse: (stats) => stats.equipItem('cleaver_of_vorgos'),
    },

    // ── UMBRAL DAGGER — 1 MP per hit, fast double-hit when augmented ──────────

    crude_dagger: {
        id: 'crude_dagger', name: 'Crude Dagger',
        description: 'A simple, sharp blade. Augmented double-hit costs 1 MP. +2 AGI, +1 STR.',
        color: 0x999999, stackable: false, icon: 'itm_stone_sword', slot: 'weapon', tier: 1, weaponType: 'umbral_dagger', rarity: 'common',
        stats: { agility: 2, strength: 1 }, buyPrice: 55, sellPrice: 18,
        onUse: (stats) => stats.equipItem('crude_dagger'),
    },
    shadow_shiv: {
        id: 'shadow_shiv', name: 'Shadow Shiv',
        description: 'Darkness-stained iron blade. Augmented double-hit costs 1 MP. +1 AGI, +2 STR.',
        color: 0x888888, stackable: false, icon: 'itm_stone_sword', slot: 'weapon', tier: 1, weaponType: 'umbral_dagger', rarity: 'common',
        stats: { agility: 1, strength: 2 }, buyPrice: 55, sellPrice: 18,
        onUse: (stats) => stats.equipItem('shadow_shiv'),
    },
    umbral_dagger: {
        id: 'umbral_dagger', name: 'Umbral Dagger',
        description: 'Shadow-infused blade. Augmented double-hit costs 1 MP. +3 AGI, +1 STR.',
        color: 0x9933cc, stackable: false, icon: 'itm_stone_sword', slot: 'weapon', tier: 2, weaponType: 'umbral_dagger', rarity: 'uncommon',
        stats: { agility: 3, strength: 1 }, buyPrice: 160, sellPrice: 55,
        onUse: (stats) => stats.equipItem('umbral_dagger'),
    },
    phantom_blade: {
        id: 'phantom_blade', name: 'Phantom Blade',
        description: 'Slightly translucent — strikes like a ghost. Augmented double-hit costs 1 MP. +2 AGI, +2 INT.',
        color: 0xaa55dd, stackable: false, icon: 'itm_stone_sword', slot: 'weapon', tier: 2, weaponType: 'umbral_dagger', rarity: 'uncommon',
        stats: { agility: 2, intelligence: 2 }, buyPrice: 155, sellPrice: 52,
        onUse: (stats) => stats.equipItem('phantom_blade'),
    },
    voidwhisper_dagger: {
        id: 'voidwhisper_dagger', name: 'Voidwhisper Dagger',
        description: 'Whispers of the void guide your strikes. Augmented double-hit costs 1 MP. +4 AGI, +3 INT. [Vampiric]',
        color: 0xcc44ff, stackable: false, icon: 'itm_stone_sword', slot: 'weapon', tier: 3, weaponType: 'umbral_dagger', rarity: 'rare',
        stats: { agility: 4, intelligence: 3 }, enchant: 'vampiric', buyPrice: 390, sellPrice: 205,
        onUse: (stats) => stats.equipItem('voidwhisper_dagger'),
    },
    dusk_fang: {
        id: 'dusk_fang', name: 'Dusk Fang',
        description: 'The last light before darkness. Augmented double-hit costs 1 MP. +5 AGI, +2 STR. [Swiftness]',
        color: 0xff88cc, stackable: false, icon: 'itm_stone_sword', slot: 'weapon', tier: 3, weaponType: 'umbral_dagger', rarity: 'rare',
        stats: { agility: 5, strength: 2 }, enchant: 'swiftness', buyPrice: 370, sellPrice: 123,
        onUse: (stats) => stats.equipItem('dusk_fang'),
    },
    midnight_reaver: {
        id: 'midnight_reaver', name: 'Midnight Reaver',
        description: 'Cuts through shadow and flesh alike. Double-hit costs 1 MP. +7 AGI, +4 STR. [Vampiric] [Lore: 25% shadow clone second strike]',
        color: 0x880099, stackable: false, icon: 'itm_stone_sword', slot: 'weapon', tier: 4, weaponType: 'umbral_dagger', rarity: 'epic',
        stats: { agility: 7, strength: 4 }, enchant: 'vampiric', loreAbility: 'shadow_clone',
        buyPrice: 800, sellPrice: 267,
        onUse: (stats) => stats.equipItem('midnight_reaver'),
    },
    ecliptic_stiletto: {
        id: 'ecliptic_stiletto', name: 'Ecliptic Stiletto',
        description: 'Eclipse-forged precision weapon. Double-hit costs 1 MP. +6 AGI, +5 INT. [Void-Touched] [Lore: 20% eclipse mark — next hit 2×]',
        color: 0xcc00cc, stackable: false, icon: 'itm_stone_sword', slot: 'weapon', tier: 4, weaponType: 'umbral_dagger', rarity: 'epic',
        stats: { agility: 6, intelligence: 5 }, enchant: 'void_touched', loreAbility: 'eclipse_mark',
        buyPrice: 820, sellPrice: 273,
        onUse: (stats) => stats.equipItem('ecliptic_stiletto'),
    },
    twilight_fang: {
        id: 'twilight_fang', name: 'The Dusk-Fang',
        description: 'Fang of the Order of the Grey Hour. Augmented double-hit costs 1 MP. +9 AGI, +5 INT. [Enemies killed in Shadow Veil drop +50% Glint]',
        color: 0xffd700, stackable: false, icon: 'itm_stone_sword', slot: 'weapon', tier: 5, weaponType: 'umbral_dagger', rarity: 'legendary',
        stats: { agility: 9, intelligence: 5 }, passive: 'shadow_harvest', sellPrice: 999,
        onUse: (stats) => stats.equipItem('twilight_fang'),
    },
    dagger_of_the_void: {
        id: 'dagger_of_the_void', name: 'Dagger of the Void',
        description: 'Born from pure void energy. Double-hit is always augmented — no mana cost. +10 AGI, +6 STR.',
        color: 0xffd700, stackable: false, icon: 'itm_stone_sword', slot: 'weapon', tier: 5, weaponType: 'umbral_dagger', rarity: 'legendary',
        stats: { agility: 10, strength: 6 }, passive: 'void_rend', sellPrice: 999,
        onUse: (stats) => stats.equipItem('dagger_of_the_void'),
    },

    // ── RESONANCE BOW — 3 MP per shot, 150px ranged strike ───────────────────

    carved_shortbow: {
        id: 'carved_shortbow', name: 'Carved Shortbow',
        description: 'A simple carved bow. Ranged strikes cost 3 MP, reach 150px. +2 AGI, +1 INT.',
        color: 0x9b7055, stackable: false, icon: 'itm_bow_01', slot: 'weapon', tier: 1, weaponType: 'resonance_bow', rarity: 'common',
        stats: { agility: 2, intelligence: 1 }, buyPrice: 75, sellPrice: 25,
        onUse: (stats) => stats.equipItem('carved_shortbow'),
    },
    hunters_shortbow: {
        id: 'hunters_shortbow', name: "Hunter's Shortbow",
        description: "A hunter's trusted bow. Ranged strikes cost 3 MP, reach 150px. +1 AGI, +1 INT, +1 STR.",
        color: 0x887755, stackable: false, icon: 'itm_bow_01', slot: 'weapon', tier: 1, weaponType: 'resonance_bow', rarity: 'common',
        stats: { agility: 1, intelligence: 1, strength: 1 }, buyPrice: 70, sellPrice: 23,
        onUse: (stats) => stats.equipItem('hunters_shortbow'),
    },
    resonance_bow: {
        id: 'resonance_bow', name: 'Resonance Bow',
        description: 'Aether-thread strung bow. Ranged strikes cost 3 MP, reach 150px. +2 INT, +2 AGI.',
        color: 0x88ddaa, stackable: false, icon: 'itm_bow_01', slot: 'weapon', tier: 2, weaponType: 'resonance_bow', rarity: 'uncommon',
        stats: { intelligence: 2, agility: 2 }, buyPrice: 200, sellPrice: 70,
        onUse: (stats) => stats.equipItem('resonance_bow'),
    },
    forest_longbow: {
        id: 'forest_longbow', name: 'Forest Longbow',
        description: 'Carved from elder wood. Ranged strikes cost 3 MP, reach 150px. +3 AGI, +1 STR.',
        color: 0x66aa66, stackable: false, icon: 'itm_bow_01', slot: 'weapon', tier: 2, weaponType: 'resonance_bow', rarity: 'uncommon',
        stats: { agility: 3, strength: 1 }, buyPrice: 185, sellPrice: 62,
        onUse: (stats) => stats.equipItem('forest_longbow'),
    },
    aether_strung_bow: {
        id: 'aether_strung_bow', name: 'Aether-Strung Bow',
        description: 'Bowstring of pure aether. Ranged strikes cost 3 MP, reach 150px. +4 INT, +3 AGI. [Resonant]',
        color: 0x44cc88, stackable: false, icon: 'itm_bow_02', slot: 'weapon', tier: 3, weaponType: 'resonance_bow', rarity: 'rare',
        stats: { intelligence: 4, agility: 3 }, enchant: 'resonant', buyPrice: 380, sellPrice: 127,
        onUse: (stats) => stats.equipItem('aether_strung_bow'),
    },
    spirit_bow: {
        id: 'spirit_bow', name: 'Spirit Bow',
        description: 'Guided by ancestral spirits. Ranged strikes cost 3 MP, reach 150px. +3 INT, +4 AGI. [Swiftness]',
        color: 0x88ffcc, stackable: false, icon: 'itm_bow_02', slot: 'weapon', tier: 3, weaponType: 'resonance_bow', rarity: 'rare',
        stats: { intelligence: 3, agility: 4 }, enchant: 'swiftness', buyPrice: 375, sellPrice: 157,
        onUse: (stats) => stats.equipItem('spirit_bow'),
    },
    celestial_arc: {
        id: 'celestial_arc', name: 'Celestial Arc',
        description: 'Forged under a celestial alignment. Ranged strikes cost 3 MP. +6 INT, +6 AGI. [Arcane Surge] [Lore: 25% arrow bounce to second enemy]',
        color: 0x9944ff, stackable: false, icon: 'itm_bow_02', slot: 'weapon', tier: 4, weaponType: 'resonance_bow', rarity: 'epic',
        stats: { intelligence: 6, agility: 6 }, enchant: 'arcane_surge', loreAbility: 'arrow_bounce',
        buyPrice: 820, sellPrice: 314,
        onUse: (stats) => stats.equipItem('celestial_arc'),
    },
    tempest_bow: {
        id: 'tempest_bow', name: 'Tempest Bow',
        description: 'Crackling with storm-energy. Ranged strikes cost 3 MP. +8 AGI, +3 STR. [Void-Touched] [Lore: 20% storm burst AoE on impact]',
        color: 0xaa66ff, stackable: false, icon: 'itm_bow_02', slot: 'weapon', tier: 4, weaponType: 'resonance_bow', rarity: 'epic',
        stats: { agility: 8, strength: 3 }, enchant: 'void_touched', loreAbility: 'storm_burst',
        buyPrice: 800, sellPrice: 283,
        onUse: (stats) => stats.equipItem('tempest_bow'),
    },
    eternal_draw: {
        id: 'eternal_draw', name: 'The Eternal Draw',
        description: 'A bow that never misses. Ranged strikes cost 3 MP, reach 150px. +10 AGI, +6 INT. [Every 3rd consecutive shot deals 2× damage]',
        color: 0xffd700, stackable: false, icon: 'itm_bow_02', slot: 'weapon', tier: 5, weaponType: 'resonance_bow', rarity: 'legendary',
        stats: { agility: 10, intelligence: 6 }, passive: 'triple_shot', sellPrice: 999,
        onUse: (stats) => stats.equipItem('eternal_draw'),
    },
    void_piercer: {
        id: 'void_piercer', name: 'The Void-Piercer',
        description: 'Arrows pierce through the first enemy struck. Range 220px. Ranged strikes cost 3 MP. +8 INT, +8 AGI. [Arrows pierce first enemy]',
        color: 0xffd700, stackable: false, icon: 'itm_bow_02', slot: 'weapon', tier: 5, weaponType: 'resonance_bow', rarity: 'legendary',
        stats: { intelligence: 8, agility: 8 }, passive: 'void_piercer', sellPrice: 999,
        onUse: (stats) => stats.equipItem('void_piercer'),
    },

    // ── Eldoria's Prophecy: Summit of Despair quest items ───────────────────
    legion_lore_fragment: {
        id: 'legion_lore_fragment', name: 'Legion Lore Fragment',
        description: "A page from the frozen scout's journal, describing the Legion's movements before the cold took them. Grants 60 XP.",
        color: 0xaa8844, icon: 'itm_scroll', stackable: false, sellPrice: 15,
        onUse: (stats) => { stats.gainXp(60); return true; },
    },
    soul_gem_mana: {
        id: 'soul_gem_mana', name: 'Soul-Gem of Still Waters',
        description: "A relic gem recovered from the Widow's Overlook shrine. Permanently increases Max Mana by 15.",
        color: 0x4488ff, icon: 'itm_gem', stackable: false, sellPrice: 60,
        onUse: (stats) => { stats.maxMana += 15; stats.mana = Math.min(stats.mana + 15, stats.maxMana); return true; },
    },
    aether_shard: {
        id: 'aether_shard', name: 'Aether-Shard',
        description: 'A crystallized fragment of raw Aether. Used at the Foundry of the Ancients to upgrade Tier II gear to Tier III.',
        color: 0x9955ff, icon: 'itm_glowing_dust', stackable: true, sellPrice: 25, onUse: () => false,
    },
    scholars_staff: {
        id: 'scholars_staff', name: "Scholar's Staff",
        description: "Eldrin's own study focus — worn smooth by years of quiet reading. +2 INT.",
        color: 0x9b6e4c, icon: 'itm_wand_01', stackable: false, slot: 'weapon', tier: 1, weaponType: 'staff', rarity: 'common',
        stats: { intelligence: 2 }, buyPrice: 0, sellPrice: 28,
        onUse: (stats) => stats.equipItem('scholars_staff'),
    },

    // ── Gathered ingredients (data/gathering.js) ─────────────────────────────
    silverleaf: {
        id: 'silverleaf', name: 'Silverleaf',
        description: 'A pale herb whose leaves shine like coin in the sun. A stronger healer than common forest herb.',
        color: 0xccddcc, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 10, onUse: () => false,
    },
    frostmoss: {
        id: 'frostmoss', name: 'Frostmoss',
        description: 'Blue-grey moss from high, cold stone. Cools burns; chilling in brews.',
        color: 0x99ccdd, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 10, onUse: () => false,
    },
    emberroot: {
        id: 'emberroot', name: 'Emberroot',
        description: 'A red desert root, hot on the tongue. Warming in food and brews.',
        color: 0xcc5522, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 10, onUse: () => false,
    },
    moonpetal: {
        id: 'moonpetal', name: 'Moonpetal',
        description: 'A white flower that only opens in shade. Rich in arcane essence.',
        color: 0xddddff, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 18, onUse: () => false,
    },
    bitter_bolete: {
        id: 'bitter_bolete', name: 'Bitter Bolete',
        description: 'A fat brown mushroom. Bitter raw, good in a stew.',
        color: 0x8a5a2a, icon: 'itm_mushroom', stackable: true, buyPrice: 0, sellPrice: 6, onUse: () => false,
    },
    glowcap: {
        id: 'glowcap', name: 'Glowcap',
        description: 'A mushroom that glows faintly blue in the dark. Restores mana in brews.',
        color: 0x66aaff, icon: 'itm_mushroom', stackable: true, buyPrice: 0, sellPrice: 14, onUse: () => false,
    },
    wild_berries: {
        id: 'wild_berries', name: 'Wild Berries',
        description: 'A handful of tart forest berries. Restores 6 HP.',
        color: 0xaa2244, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 3,
        onUse: (stats) => { stats.health = Math.min(stats.health + 6, stats.maxHealth); return true; }
    },
    honeyberry: {
        id: 'honeyberry', name: 'Honeyberry',
        description: 'A golden berry as sweet as honey. Restores 10 HP.',
        color: 0xddaa33, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 6,
        onUse: (stats) => { stats.health = Math.min(stats.health + 10, stats.maxHealth); return true; }
    },
    // ── Eldrin's homestead (2026-11-28): the garden, the henhouse, the cow, the well ─────────────
    carrot: {
        id: 'carrot', name: 'Carrot',
        description: 'A crisp carrot from the garden, earth still on it. Restores 5 HP.',
        color: 0xe0782a, icon: 'itm_carrot', stackable: true, buyPrice: 0, sellPrice: 1,
        onUse: (stats) => { stats.health = Math.min(stats.health + 5, stats.maxHealth); return true; },
    },
    cabbage: {
        id: 'cabbage', name: 'Cabbage',
        description: 'A tight green head of cabbage. Restores 4 HP — better in a stew.',
        color: 0x8ab84a, icon: 'itm_cabbage', stackable: true, buyPrice: 0, sellPrice: 1,
        onUse: (stats) => { stats.health = Math.min(stats.health + 4, stats.maxHealth); return true; },
    },
    potato: {
        id: 'potato', name: 'Potato',
        description: 'A knobbly potato. Cook it first.',
        color: 0xb8935a, icon: 'itm_potato', stackable: true, buyPrice: 0, sellPrice: 1,
        onUse: () => false,
    },
    fresh_egg: {
        id: 'fresh_egg', name: 'Fresh Egg',
        description: 'A brown egg, still warm from the nest. Cook it first.',
        color: 0xe8d8b8, icon: 'itm_egg', stackable: true, buyPrice: 0, sellPrice: 1,
        onUse: () => false,
    },
    fresh_milk: {
        id: 'fresh_milk', name: 'Fresh Milk',
        description: 'A jug of milk from the cow. Restores 12 HP.',
        color: 0xf4f0e4, icon: 'itm_milk', stackable: true, buyPrice: 0, sellPrice: 2,
        onUse: (stats) => { stats.health = Math.min(stats.health + 12, stats.maxHealth); return true; },   /* (the user, 2026-12-13: milk gives no Vigor) */
    },
    well_water: {
        id: 'well_water', name: 'Well Water',
        description: 'A skin of cold water from the well. Restores 3 HP and 30 vigour; good for stews.',
        color: 0x7ab8e0, icon: 'itm_water', stackable: true, buyPrice: 0, sellPrice: 1,
        onUse: (stats) => { stats.health = Math.min(stats.health + 3, stats.maxHealth); if (stats.maxVigor) stats.vigor = Math.min((stats.vigor ?? 0) + 30, stats.maxVigor); return true; },
    },
    vegetable_stew: {
        id: 'vegetable_stew', name: 'Vegetable Stew',
        description: 'A pot of garden stew. Restores 40 HP and regenerates 30 HP over time.',
        color: 0xc88a3a, icon: 'itm_sandwich', stackable: true, buyPrice: 0, sellPrice: 14,
        onUse: (stats) => { stats.health = Math.min(stats.health + 40, stats.maxHealth); stats._foodRegen = (stats._foodRegen ?? 0) + 30; return true; },
    },
    baked_potato: {
        id: 'baked_potato', name: 'Baked Potato',
        description: 'Charred in the embers, soft inside. Restores 18 HP.',
        color: 0xb88a4a, icon: 'itm_potato', stackable: true, buyPrice: 0, sellPrice: 5,
        onUse: (stats) => { stats.health = Math.min(stats.health + 18, stats.maxHealth); return true; },
    },
    herb_omelette: {
        id: 'herb_omelette', name: 'Herb Omelette',
        description: 'Eggs and herbs from the pan. Restores 25 HP and 15 MP.',
        color: 0xf0c850, icon: 'itm_sandwich', stackable: true, buyPrice: 0, sellPrice: 9,
        onUse: (stats) => { stats.health = Math.min(stats.health + 25, stats.maxHealth); stats.mana = Math.min(stats.mana + 15, stats.maxMana); return true; },
    },
    honeyed_milk: {
        id: 'honeyed_milk', name: 'Honeyed Milk',
        description: 'Warm milk with honeyberries. Restores 25 MP.',
        color: 0xf4e0b0, icon: 'itm_milk', stackable: true, buyPrice: 0, sellPrice: 11,
        onUse: (stats) => { stats.mana = Math.min(stats.mana + 25, stats.maxMana); return true; },
    },
    farmhouse_breakfast: {
        id: 'farmhouse_breakfast', name: 'Farmhouse Breakfast',
        description: "Eggs, potatoes and a cup of milk — a day's work in a meal. Restores 50 HP and regenerates 40 HP over time.",
        color: 0xe0b060, icon: 'itm_sandwich', stackable: true, buyPrice: 0, sellPrice: 20,
        onUse: (stats) => { stats.health = Math.min(stats.health + 50, stats.maxHealth); stats._foodRegen = (stats._foodRegen ?? 0) + 40; return true; },
    },
    travel_provisions: {
        id: 'travel_provisions', name: 'Travel Provisions',
        description: 'A wrapped bundle of boiled eggs, carrots, potatoes and berries for the road. Restores 30 HP and regenerates 50 HP over time.',
        color: 0xa08050, icon: 'itm_pouch', stackable: true, buyPrice: 0, sellPrice: 18,
        onUse: (stats) => { stats.health = Math.min(stats.health + 30, stats.maxHealth); stats._foodRegen = (stats._foodRegen ?? 0) + 50; return true; },
    },
    fishermans_stew: {
        id: 'fishermans_stew', name: "Fisherman's Stew",
        description: 'Trout simmered with potatoes and carrots. Restores 45 HP, 10 MP and regenerates 30 HP over time.',
        color: 0xb89a6a, icon: 'itm_fish', stackable: true, buyPrice: 0, sellPrice: 18,
        onUse: (stats) => { stats.health = Math.min(stats.health + 45, stats.maxHealth); stats.mana = Math.min(stats.mana + 10, stats.maxMana); stats._foodRegen = (stats._foodRegen ?? 0) + 30; return true; },
    },
    // Worked materials (0.63 Trades S4): smelted at the forge, tanned at the rack, woven at the loom
    iron_ingot: {
        id: 'iron_ingot', name: 'Iron Ingot',
        description: 'A bar of iron smelted from ore at the forge — what a smith works into blades, buckles and plate.',
        color: 0x8a8e96, icon: 'itm_ingot', stackable: true, buyPrice: 0, sellPrice: 23, onUse: () => false,
    },
    silver_ingot: {
        id: 'silver_ingot', name: 'Silver Ingot',
        description: 'Bright silver poured into a bar. Jewellers set stones in it; smiths edge blades against the dark with it.',
        color: 0xdadde6, icon: 'itm_ingot', stackable: true, buyPrice: 0, sellPrice: 56, onUse: () => false,
    },
    leather: {
        id: 'leather', name: 'Leather',
        description: 'A deer hide scraped, tanned and dried supple — for jerkins, boots, belts and quivers.',
        color: 0x7a4a2a, icon: 'itm_leather', stackable: true, buyPrice: 0, sellPrice: 17, onUse: () => false,
    },
    fur: {
        id: 'fur', name: 'Fur',
        description: 'A pelt tanned with its fur on, soft and warm — for cloaks, mantles and winter hoods.',
        color: 0x8a7a66, icon: 'itm_fur', stackable: true, buyPrice: 0, sellPrice: 21, onUse: () => false,
    },
    linen: {
        id: 'linen', name: 'Linen',
        description: 'A bolt of plain linen woven from reed fibre — shirts, veils, robes and the lining of everything.',
        color: 0xe2d8bc, icon: 'itm_cloth', stackable: true, buyPrice: 0, sellPrice: 13, onUse: () => false,
    },
    silk_cloth: {
        id: 'silk_cloth', name: 'Silk Cloth',
        description: "Spider silk woven into a cloth that drinks the light — gowns, sashes and a mage's robes.",
        color: 0xc8c8d8, icon: 'itm_cloth', stackable: true, buyPrice: 0, sellPrice: 34, onUse: () => false,
    },
    // (2026-12-06: the spiders' drops named in worldMap.js, which no item answered)
    spider_silk: {
        id: 'spider_silk', name: 'Spider Silk',
        description: 'A hank of grey silk pulled from a great spider\'s web. Stronger than linen, lighter than wool.',
        color: 0xd8d8e0, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 12, onUse: () => false,
    },
    ruby_dust: {
        id: 'ruby_dust', name: 'Ruby Dust',
        description: 'Red grit from a gem vein (or a great spider\'s crop — they swallow stones). Alchemists and jewellers buy it.',
        color: 0xc8303a, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 14, onUse: () => false,
    },
    bone_dust: {
        id: 'bone_dust', name: 'Bone Dust',
        description: 'Fine white powder from old bones. Used in poultices and in whitening cloth.',
        color: 0xe8e4d8, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 6, onUse: () => false,
    },
    shadow_essence: {
        id: 'shadow_essence', name: 'Shadow Essence',
        description: 'A cold smear of dark that will not wash off the glass. It darkens metal like nothing else.',
        color: 0x3a2a4a, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 18, onUse: () => false,
    },
    reed_fibre: {
        id: 'reed_fibre', name: 'Reed Fibre',
        description: 'Cut reeds, split and dried. Woven into hats, cloaks, nets and bowstrings.',
        color: 0xbbaa66, icon: 'itm_log', stackable: true, buyPrice: 0, sellPrice: 3, onUse: () => false,
    },
    river_trout: {
        id: 'river_trout', name: 'River Trout',
        description: 'A speckled trout from fast water. Cook it at a campfire.',
        color: 0x88aa99, icon: 'itm_fish', stackable: true, buyPrice: 0, sellPrice: 8, onUse: () => false,
    },
    lake_perch: {
        id: 'lake_perch', name: 'Lake Perch',
        description: 'A striped perch from still water. Cook it at a campfire.',
        color: 0x99aa55, icon: 'itm_fish', stackable: true, buyPrice: 0, sellPrice: 8, onUse: () => false,
    },
    // the sea's fish (0.63, Trades): off Port Silver's piers and the Sunward Isles
    silver_herring: {
        id: 'silver_herring', name: 'Silver Herring',
        description: 'A bright, quick herring from the open sea. Cook it at a campfire.',
        color: 0xb8c8d8, icon: 'itm_fish', stackable: true, buyPrice: 0, sellPrice: 7, onUse: () => false,
    },
    sea_bream: {
        id: 'sea_bream', name: 'Sea Bream',
        description: 'A deep-bodied bream with a gold bar over its eye. Cook it at a campfire.',
        color: 0xc8a878, icon: 'itm_fish', stackable: true, buyPrice: 0, sellPrice: 11, onUse: () => false,
    },
    cave_eel: {
        id: 'cave_eel', name: 'Cave Eel',
        description: 'A pale, blind eel from underground pools. Oily and filling.',
        color: 0xccccbb, icon: 'itm_fish', stackable: true, buyPrice: 0, sellPrice: 10, onUse: () => false,
    },
    aether_carp: {
        id: 'aether_carp', name: 'Aether Carp',
        description: 'A rare carp with scales that shimmer with arcane light. Prized by cooks and alchemists alike.',
        color: 0x88ccff, icon: 'itm_fish', stackable: true, buyPrice: 0, sellPrice: 40, onUse: () => false,
    },
    freshwater_mussel: {
        id: 'freshwater_mussel', name: 'Freshwater Mussel',
        description: 'A dark mussel from the shallows. Good in a chowder.',
        color: 0x334455, icon: 'itm_stone', stackable: true, buyPrice: 0, sellPrice: 4, onUse: () => false,
    },
    river_pearl: {
        id: 'river_pearl', name: 'River Pearl',
        description: 'A small, perfect pearl found in a mussel shell. Holds water magic well.',
        color: 0xeeeeff, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 45, onUse: () => false,
    },
    // ── Under water (0.68 Mounts, H5): the sea floor, the lake bed and the wrecks ──
    seaweed: {
        id: 'seaweed', name: 'Seaweed',
        description: 'A dripping handful of kelp from the sea floor. Chewy; restores 2 HP. Alchemists steep it for breath.',
        color: 0x3a6a3a, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 2,
        onUse: (stats) => { stats.health = Math.min(stats.health + 2, stats.maxHealth); return true; },
    },
    sea_shell: {
        id: 'sea_shell', name: 'Sea Shell',
        description: 'A ribbed shell, pink inside. Jewellers and children like them.',
        color: 0xf0d8c8, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 3, onUse: () => false,
    },
    black_pearl: {
        id: 'black_pearl', name: 'Black Pearl',
        description: 'A dark pearl with a green sheen, from a deep oyster. Rare and dear.',
        color: 0x2a3a3a, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 90, onUse: () => false,
    },
    sea_iron_ore: {
        id: 'sea_iron_ore', name: 'Sea-Iron Ore',
        description: 'Rust-red ore from a seam under the water, washed clean by the tide. Smelts richer than the hills\' ore.',
        color: 0x8a5a4a, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 6, onUse: () => false,
    },
    eel_meat: {
        id: 'eel_meat', name: 'Eel Meat',
        description: 'A length of raw eel. Cook it first.',
        color: 0x6a6a5a, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 4, onUse: () => false,
    },
    eel_skin: {
        id: 'eel_skin', name: 'Eel Skin',
        description: 'Tough, slick skin. Tanned, it makes a fine supple leather.',
        color: 0x4a4a3a, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 8, onUse: () => false,
    },
    pike_scale: {
        id: 'pike_scale', name: 'Great Pike Scale',
        description: 'A scale as wide as a palm from the great pike of the lake. Armourers pay well for them.',
        color: 0xa8b0a0, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 30, onUse: () => false,
    },
    grilled_eel: {
        id: 'grilled_eel', name: 'Grilled Eel',
        description: 'Rich and smoky. Restores 26 HP and regenerates 3 HP/s for 8s.',
        color: 0x8a6a4a, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 9,
        onUse: (stats) => { stats.health = Math.min(stats.health + 26, stats.maxHealth); stats._foodRegen = (stats._foodRegen ?? 0) + 24; return true; },
    },
    water_breathing_potion: {
        id: 'water_breathing_potion', name: 'Water-Breathing Potion',
        description: 'Seaweed steeped with crushed shell. For five minutes you hold your breath a full minute longer under water.',
        color: 0x4aa8a0, icon: 'itm_mana_potion', stackable: true, buyPrice: 0, sellPrice: 24,
        onUse: (stats) => { stats.waterBreath = 300; return true; },
    },
    black_pearl_ring: {
        id: 'black_pearl_ring', name: 'Black Pearl Ring',
        description: 'A silver band set with a black pearl. +3 INT, +1 STA.',
        color: 0x2a3a3a, icon: 'itm_ring_02', stackable: false, slot: 'accessory', tier: 2, rarity: 'rare',
        wear: 'ring', wearSlot: 'ring', wearColors: { primary: '#ccccdd' },
        stats: { intelligence: 3, stamina: 1 }, buyPrice: 0, sellPrice: 160,
        onUse: (stats) => stats.equipItem('black_pearl_ring'),
    },
    sea_salt: {
        id: 'sea_salt', name: 'Sea Salt',
        description: 'Coarse salt carried inland by traders. Seasons and preserves.',
        color: 0xeeeeee, icon: 'itm_glowing_dust', stackable: true, buyPrice: 6, sellPrice: 2, onUse: () => false,
    },
    resin: {
        id: 'resin', name: 'Tree Resin',
        description: 'Sticky amber sap. Binds hilts, seals flasks and fixes enchantments.',
        color: 0xcc8833, icon: 'itm_glowing_dust', stackable: true, buyPrice: 0, sellPrice: 8, onUse: () => false,
    },
    heartwood: {
        id: 'heartwood', name: 'Heartwood',
        description: 'The dense, dark core of an old tree. The best wood for staves and bows.',
        color: 0x663311, icon: 'itm_log', stackable: true, buyPrice: 0, sellPrice: 25, onUse: () => false,
    },
    silver_ore: {
        id: 'silver_ore', name: 'Silver Ore',
        description: 'Ore streaked with silver. Smiths and enchanters both want it.',
        color: 0xccccdd, icon: 'itm_iron_ore', stackable: true, buyPrice: 0, sellPrice: 20, onUse: () => false,
    },

    // ── Gathering tools ──────────────────────────────────────────────────────
    fishing_rod: {
        id: 'fishing_rod', name: 'Fishing Rod',
        description: 'Required to fish at Fishing Spots.',
        color: 0x996633, icon: 'itm_fishing_rod', stackable: false, buyPrice: 35, sellPrice: 12,
        onUse: () => false,
    },
    sickle: {
        id: 'sickle', name: 'Sickle',
        description: 'Required to cut Reed Beds.',
        color: 0x999999, icon: 'itm_scythe', stackable: false, buyPrice: 30, sellPrice: 10,
        onUse: () => false,
    },

    // ── Crafted gear (data/craftingRecipes.js) ───────────────────────────────
    fishers_hat: {
        id: 'fishers_hat', name: "Fisher's Hat",
        description: 'A wide hat woven from reeds. Keeps off sun and rain. +1 AGI, +1 STA.',
        color: 0xbbaa66, icon: 'itm_hat', stackable: false, slot: 'head', tier: 1, rarity: 'common',
        wear: 'wide_hat', wearColors: { primary: '#bbaa66' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { agility: 1, stamina: 1 }, buyPrice: 0, sellPrice: 19,
        onUse: (stats) => stats.equipItem('fishers_hat'),
    },
    bone_helm: {
        id: 'bone_helm', name: 'Bone Helm',
        description: 'Bone plates lashed over a wolf-pelt cap. +2 STA, +1 STR.',
        color: 0xddddcc, icon: 'itm_headgear_01', stackable: false, slot: 'head', tier: 2, rarity: 'uncommon',
        wear: 'helmet', wearColors: { primary: '#ddddcc', trim: '#a89a78' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { stamina: 2, strength: 1 }, buyPrice: 0, sellPrice: 63,
        onUse: (stats) => stats.equipItem('bone_helm'),
    },
    frostweave_hood: {
        id: 'frostweave_hood', name: 'Frostweave Hood',
        description: 'Hide lined with woven frostmoss. Clears the head. +2 INT, +1 STA.',
        color: 0x99ccdd, icon: 'itm_hood', stackable: false, slot: 'head', tier: 2, rarity: 'uncommon',
        wear: 'hood', wearColors: { primary: '#99ccdd' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { intelligence: 2, stamina: 1 }, buyPrice: 0, sellPrice: 84,
        onUse: (stats) => stats.equipItem('frostweave_hood'),
    },
    silver_ring: {
        id: 'silver_ring', name: 'Silver Ring',
        description: 'A plain band of worked silver. +2 INT, +1 AGI.',
        color: 0xccccdd, icon: 'itm_ring_02', stackable: false, slot: 'accessory', tier: 2, rarity: 'uncommon',
        wear: 'ring', wearSlot: 'ring', wearColors: { primary: '#ccccdd' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { intelligence: 2, agility: 1 }, buyPrice: 0, sellPrice: 111,
        onUse: (stats) => stats.equipItem('silver_ring'),
    },
    ember_amulet: {
        id: 'ember_amulet', name: 'Ember Amulet',
        description: 'An ember stone set in silver, always warm against the chest. +2 STR, +1 INT.',
        color: 0xff6622, icon: 'itm_necklace_01', stackable: false, slot: 'accessory', tier: 2, rarity: 'uncommon',
        wear: 'amulet', wearSlot: 'neck', wearColors: { primary: '#ff6622' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { strength: 2, intelligence: 1 }, buyPrice: 0, sellPrice: 121,
        onUse: (stats) => stats.equipItem('ember_amulet'),
    },
    heartwood_bracer: {
        id: 'heartwood_bracer', name: 'Heartwood Bracer',
        description: 'A bracer of resin-hardened heartwood. +2 STR, +2 AGI.',
        color: 0x663311, icon: 'itm_ring_01', stackable: false, slot: 'accessory', tier: 3, rarity: 'rare',
        wear: 'bracer', wearSlot: 'wrist', wearColors: { primary: '#663311' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { strength: 2, agility: 2 }, buyPrice: 0, sellPrice: 117,
        onUse: (stats) => stats.equipItem('heartwood_bracer'),
    },
    pearl_pendant: {
        id: 'pearl_pendant', name: 'Pearl Pendant',
        description: 'Two river pearls on a silver chain. Water mages swear by it. +3 INT, +1 STA.',
        color: 0xeeeeff, icon: 'itm_necklace_02', stackable: false, slot: 'accessory', tier: 3, rarity: 'rare',
        wear: 'amulet', wearSlot: 'neck', wearColors: { primary: '#eeeeff' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { intelligence: 3, stamina: 1 }, buyPrice: 0, sellPrice: 205,
        onUse: (stats) => stats.equipItem('pearl_pendant'),
    },
    tidecaller_robe: {
        id: 'tidecaller_robe', name: 'Tidecaller Robe',
        description: 'Reed-woven robes stitched with moonpetal thread and a river pearl at the collar. +3 INT, +2 STA.',
        color: 0x2f7fd0, icon: 'itm_mantua', stackable: false, slot: 'body', tier: 3, rarity: 'rare',
        wear: 'robe', wearColors: { primary: '#2f7fd0' },   // 3D: the part it puts on (0.66 Raiment)
        stats: { intelligence: 3, stamina: 2 }, buyPrice: 0, sellPrice: 174,
        onUse: (stats) => stats.equipItem('tidecaller_robe'),
    },

    // ── Dishes from gathered ingredients (COOKING_RECIPES) ───────────────────
    grilled_trout: {
        id: 'grilled_trout', name: 'Grilled Trout',
        description: 'Trout on a stick over the fire. Restores 35 HP and regenerates 30 HP.',
        color: 0xcc9966, icon: 'itm_fish', stackable: true, buyPrice: 0, sellPrice: 12,
        onUse: (stats) => { stats.health = Math.min(stats.health + 35, stats.maxHealth); stats._foodRegen = (stats._foodRegen ?? 0) + 30; return true; }
    },
    salt_baked_perch: {
        id: 'salt_baked_perch', name: 'Salt-Baked Perch',
        description: 'Perch baked in a crust of salt. Restores 45 HP and regenerates 40 HP.',
        color: 0xddccaa, icon: 'itm_fish', stackable: true, buyPrice: 0, sellPrice: 16,
        onUse: (stats) => { stats.health = Math.min(stats.health + 45, stats.maxHealth); stats._foodRegen = (stats._foodRegen ?? 0) + 40; return true; }
    },
    grilled_herring: {
        id: 'grilled_herring', name: 'Grilled Herring',
        description: 'Herring split and grilled over the coals. Restores 30 HP and regenerates 25 HP.',
        color: 0xd0a070, icon: 'itm_fish', stackable: true, buyPrice: 0, sellPrice: 10,
        onUse: (stats) => { stats.health = Math.min(stats.health + 30, stats.maxHealth); stats._foodRegen = (stats._foodRegen ?? 0) + 25; return true; }
    },
    salt_crusted_bream: {
        id: 'salt_crusted_bream', name: 'Salt-Crusted Bream',
        description: 'Bream baked whole under a crust of sea salt. Restores 55 HP and regenerates 45 HP.',
        color: 0xe0d0b0, icon: 'itm_fish', stackable: true, buyPrice: 0, sellPrice: 17,
        onUse: (stats) => { stats.health = Math.min(stats.health + 55, stats.maxHealth); stats._foodRegen = (stats._foodRegen ?? 0) + 45; return true; }
    },
    smoked_eel: {
        id: 'smoked_eel', name: 'Smoked Eel',
        description: 'Oily eel smoked over herbs. Restores 30 HP and 20 MP.',
        color: 0xaa9977, icon: 'itm_fish', stackable: true, buyPrice: 0, sellPrice: 19,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 30, stats.maxHealth);
            stats.mana   = Math.min(stats.mana + 20, stats.maxMana);
            return true;
        }
    },
    aether_carp_broth: {
        id: 'aether_carp_broth', name: 'Aether Carp Broth',
        description: 'A clear broth that tastes faintly of lightning. Restores 60 MP and deepens water (+3) and arcane (+2) resonance.',
        color: 0x88ccff, icon: 'itm_bowl', stackable: true, buyPrice: 0, sellPrice: 76,
        onUse: (stats) => {
            stats.mana = Math.min(stats.mana + 60, stats.maxMana);
            stats.gainResonance?.('water', 3);
            stats.gainResonance?.('arcane', 2);
            return true;
        }
    },
    tidewater_chowder: {
        id: 'tidewater_chowder', name: 'Tidewater Chowder',
        description: 'Mussels, salt and herbs in a thick broth. Restores 40 HP, +10 max HP for 10 minutes, and deepens water resonance (+2).',
        color: 0xccddee, icon: 'itm_sandwich', stackable: true, buyPrice: 0, sellPrice: 27,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 40, stats.maxHealth);
            stats.addTempMaxHealth?.(10, 600000);
            stats.gainResonance?.('water', 2);
            return true;
        }
    },
    berry_compote: {
        id: 'berry_compote', name: 'Berry Compote',
        description: 'Stewed berries sweetened with honeyberry. Restores 25 HP and applies Swift for 20s.',
        color: 0xaa2266, icon: 'itm_sandwich', stackable: true, buyPrice: 0, sellPrice: 20,
        onUse: (stats) => { stats.health = Math.min(stats.health + 25, stats.maxHealth); stats._applyStatus?.('swift', { duration: 20000 }); return true; }
    },
    honey_glazed_boar: {
        id: 'honey_glazed_boar', name: 'Honey-Glazed Boar',
        description: 'Boar roasted under a honeyberry glaze. Restores 55 HP and regenerates 40 HP.',
        color: 0xdd9933, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 26,
        onUse: (stats) => { stats.health = Math.min(stats.health + 55, stats.maxHealth); stats._foodRegen = (stats._foodRegen ?? 0) + 40; return true; }
    },
    bolete_skewer: {
        id: 'bolete_skewer', name: 'Bolete & Rabbit Skewer',
        description: 'Rabbit and bolete, charred together. Restores 35 HP and regenerates 20 HP.',
        color: 0x996633, icon: 'itm_meat', stackable: true, buyPrice: 0, sellPrice: 21,
        onUse: (stats) => { stats.health = Math.min(stats.health + 35, stats.maxHealth); stats._foodRegen = (stats._foodRegen ?? 0) + 20; return true; }
    },
    glowcap_soup: {
        id: 'glowcap_soup', name: 'Glowcap Soup',
        description: 'A faintly glowing soup. Restores 40 MP and boosts mana recovery for 12s.',
        color: 0x66aaff, icon: 'itm_bowl', stackable: true, buyPrice: 0, sellPrice: 47,
        onUse: (stats) => {
            stats.mana = Math.min(stats.mana + 40, stats.maxMana);
            stats._manaRegenBoost = (stats._manaRegenBoost ?? 0) + 12000;
            return true;
        }
    },
    silverleaf_salad: {
        id: 'silverleaf_salad', name: 'Silverleaf Salad',
        description: 'Silverleaf and wild berries. Applies Regenerating for 20s.',
        color: 0xccddcc, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 34,
        onUse: (stats) => { stats._applyStatus?.('regen', { duration: 20000 }); return true; }
    },
    emberroot_stew: {
        id: 'emberroot_stew', name: 'Emberroot Stew',
        description: 'Venison stewed with fiery root. Restores 45 HP and drives out Cold and Frozen.',
        color: 0xcc5522, icon: 'itm_sandwich', stackable: true, buyPrice: 0, sellPrice: 36,
        onUse: (stats) => {
            stats.health = Math.min(stats.health + 45, stats.maxHealth);
            stats._clearStatus?.('cold'); stats._clearStatus?.('frozen');
            return true;
        }
    },
    frostmoss_tea: {
        id: 'frostmoss_tea', name: 'Frostmoss Tea',
        description: 'A cold, bitter tea. Restores 20 HP and puts out Burning.',
        color: 0x99ccdd, icon: 'itm_herb', stackable: true, buyPrice: 0, sellPrice: 32,
        onUse: (stats) => { stats.health = Math.min(stats.health + 20, stats.maxHealth); stats._clearStatus?.('burning'); return true; }
    },
    anglers_platter: {
        id: 'anglers_platter', name: "Angler's Platter",
        description: 'Trout, perch and eel, salted and grilled. Restores 80 HP and applies Blessed for 60s.',
        color: 0xddbb88, icon: 'itm_fish', stackable: true, buyPrice: 0, sellPrice: 51,
        onUse: (stats) => { stats.health = Math.min(stats.health + 80, stats.maxHealth); stats._applyStatus?.('blessed', { duration: 60000 }); return true; }
    },

    // ── Brews from gathered ingredients (POTION_RECIPES) ─────────────────────
    silverleaf_draught: {
        id: 'silverleaf_draught', name: 'Silverleaf Draught',
        description: 'A bright green draught. Restores 50 HP.',
        color: 0x88ee88, icon: 'itm_hp_potion', stackable: true, buyPrice: 0, sellPrice: 28,
        onUse: (stats) => { stats.health = Math.min(stats.health + 50, stats.maxHealth); return true; }
    },
    // Chapter 3 — The Scholar's Saddlebags (quest item)
    scattered_journal_page: {
        id: 'scattered_journal_page', name: 'Scattered Journal Page',
        description: 'A page of your own field notes, frost-stiff, torn loose when your saddlebag split on the East Road.',
        color: 0xe8dcc0, icon: 'itm_scroll', stackable: true, buyPrice: 0, sellPrice: 0,
    },
    warming_draught: {
        id: 'warming_draught', name: 'Warming Draught',
        description: 'Emberroot steeped hot. Drives out Cold and Frozen, applies Regenerating for 10s and Warming for 90s (no chill from snow).',
        color: 0xff7744, icon: 'itm_hp_potion', stackable: true, buyPrice: 0, sellPrice: 28,
        onUse: (stats) => {
            stats._clearStatus?.('cold'); stats._clearStatus?.('frozen');
            stats._applyStatus?.('regen', { duration: 10000 });
            stats._applyStatus?.('warming');
            return true;
        }
    },
    cooling_draught: {
        id: 'cooling_draught', name: 'Cooling Draught',
        description: 'Frostmoss steeped cold. Puts out Burning and restores 25 HP.',
        color: 0x99ddee, icon: 'itm_mana_potion', stackable: true, buyPrice: 0, sellPrice: 28,
        onUse: (stats) => { stats._clearStatus?.('burning'); stats.health = Math.min(stats.health + 25, stats.maxHealth); return true; }
    },
    moonpetal_elixir: {
        id: 'moonpetal_elixir', name: 'Moonpetal Elixir',
        description: 'Moonpetal and glowcap. Restores 60 MP and boosts mana recovery for 15s.',
        color: 0xccccff, icon: 'itm_mana_potion', stackable: true, buyPrice: 0, sellPrice: 92,
        onUse: (stats) => {
            stats.mana = Math.min(stats.mana + 60, stats.maxMana);
            stats._manaRegenBoost = (stats._manaRegenBoost ?? 0) + 15000;
            return true;
        }
    },
    berry_cordial: {
        id: 'berry_cordial', name: 'Berry Cordial',
        description: 'A sweet, heady cordial. Applies Swift for 30s.',
        color: 0xcc3366, icon: 'itm_hp_potion', stackable: true, buyPrice: 0, sellPrice: 25,
        onUse: (stats) => { stats._applyStatus?.('swift', { duration: 30000 }); return true; }
    },
    tidewater_draught: {
        id: 'tidewater_draught', name: 'Tidewater Draught',
        description: 'River water, salt and mussel, drunk cold. Restores 15 MP and deepens water resonance (+6).',
        color: 0x2f7fd0, icon: 'itm_mana_potion', stackable: true, buyPrice: 0, sellPrice: 20,
        onUse: (stats) => {
            stats.mana = Math.min(stats.mana + 15, stats.maxMana);
            stats.gainResonance?.('water', 6);
            return true;
        }
    },
    deepwater_elixir: {
        id: 'deepwater_elixir', name: 'Deepwater Elixir',
        description: 'A river pearl dissolved with aether carp. Fully restores MP and deepens water resonance (+4).',
        color: 0x3366cc, icon: 'itm_mana_potion', stackable: true, buyPrice: 0, sellPrice: 164,
        onUse: (stats) => {
            stats.mana = stats.maxMana;
            stats.gainResonance?.('water', 4);
            return true;
        }
    },
};
// (0.66 Armoury, docs/3d/ITEMS_PLAN.md) the hand-made armour and clothing classified; the made ids (bases and rolls,
// data/armoury.js) resolved on demand — not listed by Object.keys, found by ITEMS[id] and `id in ITEMS`.
classifyItems(ITEM_TABLE);
uniqueWeapons(ITEM_TABLE);   /* (I6: the eight old legendaries are Uniques now: their own models and effects) */
const MADE = new Map();
const made = id => { if (typeof id !== 'string' || !/^[acjknw]\./.test(id)) return undefined; if (!MADE.has(id)) MADE.set(id, resolveItem(id) ?? undefined); return MADE.get(id); };
export const ITEMS = new Proxy(ITEM_TABLE, {
    get: (t, k) => (k in t ? t[k] : made(k)),
    has: (t, k) => k in t || made(k) !== undefined,
});

// Potion brewing recipes — all require empty_bottle
export const POTION_RECIPES = [
    // ── Basic restoratives ────────────────────────────────────────────────────
    { output: 'health_potion',         label: 'Health Potion',         ingredients: [{ id: 'forest_herb',    qty: 2 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'water_breathing_potion', label: 'Water-Breathing Potion', ingredients: [{ id: 'seaweed', qty: 3 }, { id: 'sea_shell', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },   // (0.68 H5)
    { output: 'greater_health_potion', label: 'Greater Health Potion', ingredients: [{ id: 'forest_herb',    qty: 4 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'mana_potion',           label: 'Mana Potion',           ingredients: [{ id: 'mushroom_spore', qty: 2 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'greater_mana_potion',   label: 'Greater Mana Potion',   ingredients: [{ id: 'mushroom_spore', qty: 4 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'double_down_elixir',    label: 'Double-Down Elixir',    ingredients: [{ id: 'forest_herb', qty: 2 }, { id: 'mushroom_spore', qty: 2 }, { id: 'empty_bottle', qty: 1 }] },
    // ── Healing over time ─────────────────────────────────────────────────────
    { output: 'regen_potion',          label: 'Regeneration Potion',   ingredients: [{ id: 'forest_herb', qty: 3 }, { id: 'heart_crystal', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'frost_vial',            label: 'Frost Vial',            ingredients: [{ id: 'ice_crystal',    qty: 2 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'ember_tonic',           label: 'Ember Tonic',           ingredients: [{ id: 'ember_stone',    qty: 2 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'iron_skin_tonic',       label: 'Iron Skin Tonic',       ingredients: [{ id: 'bone_fragment', qty: 2 }, { id: 'empty_bottle', qty: 1 }] },
    // ── Gathered herbs, berries and water ─────────────────────────────────────
    { output: 'silverleaf_draught',    label: 'Silverleaf Draught',    ingredients: [{ id: 'silverleaf', qty: 2 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'warming_draught',       label: 'Warming Draught',       ingredients: [{ id: 'emberroot', qty: 2 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'cooling_draught',       label: 'Cooling Draught',       ingredients: [{ id: 'frostmoss', qty: 2 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'moonpetal_elixir',      label: 'Moonpetal Elixir',      ingredients: [{ id: 'moonpetal', qty: 2 }, { id: 'glowcap', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'berry_cordial',         label: 'Berry Cordial',         ingredients: [{ id: 'honeyberry', qty: 2 }, { id: 'wild_berries', qty: 2 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'tidewater_draught',     label: 'Tidewater Draught',     ingredients: [{ id: 'freshwater_mussel', qty: 2 }, { id: 'sea_salt', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'deepwater_elixir',      label: 'Deepwater Elixir',      ingredients: [{ id: 'river_pearl', qty: 1 }, { id: 'aether_carp', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },
    // ── Status / utility ──────────────────────────────────────────────────────
    { output: 'antidote',              label: 'Antidote',              ingredients: [{ id: 'venom_sac', qty: 1 }, { id: 'forest_herb', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'antitoxin',             label: 'Antitoxin',             ingredients: [{ id: 'venom_sac', qty: 2 }, { id: 'ice_crystal', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'blessing_draught',      label: 'Blessing Draught',      ingredients: [{ id: 'rabbit_foot', qty: 2 }, { id: 'spectral_dust', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'speed_draught',         label: 'Speed Draught',         ingredients: [{ id: 'rabbit_foot', qty: 1 }, { id: 'ice_crystal', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'thorn_potion',          label: 'Thorn Potion',          ingredients: [{ id: 'venom_sac', qty: 1 }, { id: 'forest_herb', qty: 2 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'wildfire_tonic',        label: 'Wildfire Tonic',        ingredients: [{ id: 'ember_stone', qty: 2 }, { id: 'venom_sac', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },
    // ── Arcane / mana ─────────────────────────────────────────────────────────
    { output: 'void_tonic',            label: 'Void Tonic',            ingredients: [{ id: 'void_shard', qty: 2 }, { id: 'spectral_dust', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'spectral_veil',         label: 'Spectral Veil',         ingredients: [{ id: 'spectral_dust', qty: 2 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'clarity_elixir',        label: 'Elixir of Clarity',     ingredients: [{ id: 'spectral_dust', qty: 1 }, { id: 'heart_crystal', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },
    { output: 'moonveil_tonic',        label: 'Moonveil Tonic',        ingredients: [{ id: 'ice_crystal', qty: 1 }, { id: 'spectral_dust', qty: 1 }, { id: 'rabbit_foot', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },
    // ── High risk / void ──────────────────────────────────────────────────────
    { output: 'corrupted_flask',       label: 'Corrupted Flask',       ingredients: [{ id: 'corrupted_essence', qty: 1 }, { id: 'empty_bottle', qty: 1 }] },
];

// ingredient → { output, label }
export const COOKING_RECIPES = [
    // ── Simple roasts (single meat) ───────────────────────────────────────────
    { input: 'boar_meat',   output: 'roasted_boar',          label: 'Roasted Boar'         },
    { input: 'deer_meat',   output: 'roasted_venison',       label: 'Roasted Venison'      },
    { input: 'rabbit_meat', output: 'roasted_rabbit',        label: 'Roasted Rabbit'       },
    { input: 'eel_meat',    output: 'grilled_eel',           label: 'Grilled Eel'          },   // (0.68 H5)
    // ── Veggie & herb dishes ──────────────────────────────────────────────────
    { input: 'mushroom_spore', output: 'mushroom_soup',      label: 'Mushroom Soup',       ingredients: [{ id: 'mushroom_spore', qty: 2 }] },
    { input: 'forest_herb',    output: 'herb_tea',           label: 'Herb Tea',            ingredients: [{ id: 'forest_herb',    qty: 3 }] },
    { input: 'forest_herb',    output: 'forest_salad',       label: 'Forest Salad',        ingredients: [{ id: 'forest_herb',    qty: 4 }] },
    // ── Meat + ingredient combos ──────────────────────────────────────────────
    { output: 'spiced_venison',      label: 'Spiced Venison',      ingredients: [{ id: 'deer_meat',    qty: 1 }, { id: 'forest_herb',  qty: 2 }] },
    { output: 'ember_glazed_boar',   label: 'Ember-Glazed Boar',   ingredients: [{ id: 'boar_meat',    qty: 1 }, { id: 'ember_stone',  qty: 1 }] },
    { output: 'spicy_rabbit_skewer', label: 'Spicy Rabbit Skewer', ingredients: [{ id: 'rabbit_meat',  qty: 1 }, { id: 'ember_stone',  qty: 1 }] },
    { output: 'bone_broth',          label: 'Bone Broth',          ingredients: [{ id: 'deer_meat',    qty: 1 }, { id: 'bone_fragment', qty: 2 }] },
    { output: 'mushroom_medley',     label: 'Mushroom Medley',     ingredients: [{ id: 'mushroom_spore', qty: 3 }, { id: 'forest_herb', qty: 1 }] },
    { output: 'void_stew',           label: 'Void Stew',           ingredients: [{ id: 'deer_meat',    qty: 1 }, { id: 'void_shard',   qty: 1 }] },
    // ── Multi-ingredient feasts ───────────────────────────────────────────────
    { input: ['boar_meat', 'deer_meat', 'rabbit_meat'], output: 'hearty_stew',    label: 'Hearty Stew',     multi: true },
    { input: ['boar_meat', 'deer_meat'],                output: 'hunters_feast',  label: "Hunter's Feast",  multi: true },
    // ── Herb combos ───────────────────────────────────────────────────────────
    { output: 'herb_crusted_rabbit', label: 'Herb-Crusted Rabbit',  ingredients: [{ id: 'rabbit_meat',  qty: 1 }, { id: 'forest_herb',    qty: 2 }, { id: 'mushroom_spore', qty: 1 }] },
    { output: 'wild_herb_broth',     label: 'Wild Herb Broth',      ingredients: [{ id: 'deer_meat',    qty: 1 }, { id: 'forest_herb',    qty: 3 }] },
    { output: 'herb_mushroom_pie',   label: 'Herb & Mushroom Pie',  ingredients: [{ id: 'deer_meat',    qty: 1 }, { id: 'forest_herb',    qty: 2 }, { id: 'mushroom_spore', qty: 2 }] },
    { output: 'lucky_rabbit_stew',   label: "Lucky Rabbit's Stew",  ingredients: [{ id: 'rabbit_meat',  qty: 1 }, { id: 'rabbit_foot',   qty: 1 }, { id: 'forest_herb',    qty: 1 }] },
    // ── Elemental roasts ──────────────────────────────────────────────────────
    { output: 'frost_venison',       label: 'Frost-Cured Venison',  ingredients: [{ id: 'deer_meat',    qty: 1 }, { id: 'ice_crystal',   qty: 1 }] },
    { output: 'double_boar_rack',    label: 'Double Boar Rack',     ingredients: [{ id: 'boar_meat',    qty: 2 }] },
    { output: 'char_venison',        label: 'Char-Seared Venison',  ingredients: [{ id: 'deer_meat',    qty: 2 }, { id: 'ember_stone',   qty: 1 }] },
    { output: 'ice_smoked_boar',     label: 'Ice-Smoked Boar',      ingredients: [{ id: 'boar_meat',    qty: 1 }, { id: 'ice_crystal',   qty: 1 }] },
    // ── Rich stews ────────────────────────────────────────────────────────────
    { output: 'boar_mushroom_stew',  label: 'Boar & Mushroom Stew', ingredients: [{ id: 'boar_meat',    qty: 1 }, { id: 'mushroom_spore', qty: 2 }, { id: 'bone_fragment', qty: 1 }] },
    // ── Fish, berries and gathered herbs ──────────────────────────────────────
    { output: 'grilled_trout',       label: 'Grilled Trout',        ingredients: [{ id: 'river_trout',  qty: 1 }] },
    { output: 'grilled_herring',     label: 'Grilled Herring',      ingredients: [{ id: 'silver_herring', qty: 1 }] },
    { output: 'salt_crusted_bream',  label: 'Salt-Crusted Bream',   ingredients: [{ id: 'sea_bream',    qty: 1 }, { id: 'sea_salt',      qty: 1 }] },
    { output: 'salt_baked_perch',    label: 'Salt-Baked Perch',     ingredients: [{ id: 'lake_perch',   qty: 1 }, { id: 'sea_salt',      qty: 1 }] },
    { output: 'smoked_eel',          label: 'Smoked Eel',           ingredients: [{ id: 'cave_eel',     qty: 1 }, { id: 'forest_herb',   qty: 1 }] },
    { output: 'aether_carp_broth',   label: 'Aether Carp Broth',    ingredients: [{ id: 'aether_carp',  qty: 1 }, { id: 'moonpetal',     qty: 1 }] },
    { output: 'tidewater_chowder',   label: 'Tidewater Chowder',    ingredients: [{ id: 'freshwater_mussel', qty: 3 }, { id: 'sea_salt', qty: 1 }, { id: 'forest_herb', qty: 1 }] },
    // ── The homestead's harvest (garden, henhouse, cow, well) ─────────────────
    { output: 'baked_potato',        label: 'Baked Potato',         ingredients: [{ id: 'potato',       qty: 2 }] },
    { output: 'vegetable_stew',      label: 'Vegetable Stew',       ingredients: [{ id: 'carrot',       qty: 1 }, { id: 'potato',        qty: 1 }, { id: 'cabbage', qty: 1 }, { id: 'well_water', qty: 1 }] },
    { output: 'herb_omelette',       label: 'Herb Omelette',        ingredients: [{ id: 'fresh_egg',    qty: 2 }, { id: 'forest_herb',   qty: 1 }] },
    { output: 'honeyed_milk',        label: 'Honeyed Milk',         ingredients: [{ id: 'fresh_milk',   qty: 1 }, { id: 'honeyberry',    qty: 1 }] },
    { output: 'farmhouse_breakfast', label: 'Farmhouse Breakfast',  ingredients: [{ id: 'fresh_egg',    qty: 2 }, { id: 'potato',        qty: 1 }, { id: 'fresh_milk', qty: 1 }] },
    { output: 'travel_provisions',   label: 'Travel Provisions',    ingredients: [{ id: 'fresh_egg',    qty: 1 }, { id: 'carrot',        qty: 1 }, { id: 'potato', qty: 1 }, { id: 'wild_berries', qty: 2 }] },
    { output: 'fishermans_stew',     label: "Fisherman's Stew",     ingredients: [{ id: 'river_trout',  qty: 1 }, { id: 'potato',        qty: 1 }, { id: 'carrot', qty: 1 }] },
    { output: 'berry_compote',       label: 'Berry Compote',        ingredients: [{ id: 'wild_berries', qty: 3 }, { id: 'honeyberry',    qty: 1 }] },
    { output: 'honey_glazed_boar',   label: 'Honey-Glazed Boar',    ingredients: [{ id: 'boar_meat',    qty: 1 }, { id: 'honeyberry',    qty: 2 }] },
    { output: 'bolete_skewer',       label: 'Bolete & Rabbit Skewer', ingredients: [{ id: 'rabbit_meat', qty: 1 }, { id: 'bitter_bolete', qty: 2 }] },
    { output: 'glowcap_soup',        label: 'Glowcap Soup',         ingredients: [{ id: 'glowcap',      qty: 2 }, { id: 'mushroom_spore', qty: 1 }] },
    { output: 'silverleaf_salad',    label: 'Silverleaf Salad',     ingredients: [{ id: 'silverleaf',   qty: 2 }, { id: 'wild_berries',  qty: 2 }] },
    { output: 'emberroot_stew',      label: 'Emberroot Stew',       ingredients: [{ id: 'deer_meat',    qty: 1 }, { id: 'emberroot',     qty: 2 }] },
    { output: 'frostmoss_tea',       label: 'Frostmoss Tea',        ingredients: [{ id: 'frostmoss',    qty: 2 }, { id: 'forest_herb',   qty: 1 }] },
    { output: 'anglers_platter',     label: "Angler's Platter",     ingredients: [{ id: 'river_trout',  qty: 1 }, { id: 'lake_perch',    qty: 1 }, { id: 'cave_eel', qty: 1 }, { id: 'sea_salt', qty: 1 }] },
    { output: 'mushroom_risotto',    label: 'Mushroom Risotto',     ingredients: [{ id: 'mushroom_spore', qty: 3 }, { id: 'deer_meat',   qty: 1 }, { id: 'forest_herb',   qty: 1 }] },
    { output: 'venison_tartare',     label: 'Venison Tartare',      ingredients: [{ id: 'deer_meat',    qty: 2 }] },
    { output: 'spectral_broth',      label: 'Spectral Broth',       ingredients: [{ id: 'deer_meat',    qty: 1 }, { id: 'spectral_dust', qty: 1 }] },
    // ── Exotic & dangerous ────────────────────────────────────────────────────
    { output: 'void_jerky',          label: 'Void Jerky',           ingredients: [{ id: 'rabbit_meat',  qty: 1 }, { id: 'void_shard',    qty: 1 }] },
    { output: 'corrupted_stew',      label: 'Corrupted Stew',       ingredients: [{ id: 'boar_meat',    qty: 1 }, { id: 'corrupted_essence', qty: 1 }] },
    { output: 'bone_herb_soup',      label: 'Bone & Herb Soup',     ingredients: [{ id: 'bone_fragment', qty: 2 }, { id: 'forest_herb',  qty: 2 }] },
    { input: ['boar_meat', 'deer_meat', 'rabbit_meat', 'mushroom_spore'], output: 'grand_feast', label: 'Grand Feast', multi: true },
];

// Recipe scrolls (data/recipeScrolls.js) — one item per scroll-locked recipe.
const RECIPE_LABELS = Object.fromEntries([...COOKING_RECIPES, ...POTION_RECIPES].map(r => [r.output, r.label]));
Object.assign(ITEMS, scrollItems(RECIPE_LABELS));

// Combat C3: one manual per style. Reading it adds 40% and doubles practice (systems/styles.js).
const WEAPON_NAMES = { sword: 'one-handed sword', greatsword: 'two-handed sword', dagger: 'dagger', spear: 'spear', bo: 'bo staff',
                       mace: 'mace', axe: 'axe', battleaxe: 'battle axe', shield: 'shield', fists: 'fists', bow: 'bow', crossbow: 'crossbow', wand: 'wand', staff: 'staff' };
for (const st of Object.values(STYLES)) {
    const id = manualId(st.id);
    ITEMS[id] = {
        id, name: `Manual: ${st.name}`, manualOf: st.id,
        description: st.later
            ? `Starts the ${st.name} style of the ${WEAPON_NAMES[st.weapon] ?? st.weapon} (+40%). Its skills come in a later update. ${st.blurb}`
            : `Teaches the ${st.name} style of the ${WEAPON_NAMES[st.weapon] ?? st.weapon} (+40%), and practice counts double after. ${st.blurb}`,
        color: 0xb08850, icon: 'itm_book', stackable: false, rarity: 'rare', buyPrice: MANUAL_PRICE, sellPrice: 40,
        onUse: (stats) => stats.readStyleManual(st.id),
    };
}

// Combat C4: one scroll per scroll-taught spell — reading it teaches the spell at Novice
// (systems/spellLearning.js). The Guild sells the easy ones; elites drop the rest.
for (const sid of SCROLL_SPELLS) {
    const sp = SPELLS[sid], id = spellScrollId(sid), price = scrollPrice(sp);
    ITEMS[id] = {
        id, name: `Scroll: ${sp.name}`, spellOf: sid,
        description: `Teaches the ${sp.element} spell ${sp.name} (Novice). Practise ${sp.element} magic for its higher tiers.`,
        color: 0xc8a0ff, icon: 'itm_scroll', stackable: false, rarity: 'uncommon', buyPrice: price, sellPrice: Math.floor(price / 4),
        onUse: (stats) => stats.learnSpell(sid),
    };
}
GUILD_CATALOG.push(...guildScrolls().map(sid => ({ id: spellScrollId(sid), price: scrollPrice(SPELLS[sid]), currency: 'gold' })));

// A scroll for a known spell, or a manual already read or for a known style: shops hide it.
export function alreadyLearned(itemId, stats) {
    const def = ITEMS[itemId];
    if (def?.spellOf) return (stats.spells?.[def.spellOf] ?? 0) > 0;
    if (def?.manualOf) return !!stats.styles?.manuals?.[def.manualOf] || (stats.styles?.progress?.[def.manualOf] ?? 0) >= 100;
    return false;
}

// An elite's chance at a manual for a style the player neither knows nor carries.
export const ELITE_MANUAL_CHANCE = 0.10;
export function rollEliteManual(rng, styles, carriedIds = []) {
    if (rng() >= ELITE_MANUAL_CHANCE) return null;
    const carried = new Set(carriedIds);
    const left = STYLE_IDS.filter(id => (styles?.progress?.[id] ?? 0) < 100 && !styles?.manuals?.[id] && !carried.has(manualId(id)));
    return left.length ? manualId(left[Math.floor(rng() * left.length)]) : null;
}
