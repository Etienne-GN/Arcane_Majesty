// Gear crafting recipes — ingredients → output equipment
// Each ingredient: { id, qty }
// category: 'weapon' | 'armor' | 'accessory' | 'tool' | 'ammo' (Combat C5)
// makes: how many one craft gives (default 1)

export const CRAFTING_RECIPES = [
    // ── Worked materials (0.63 Trades S4): smelting, tanning, weaving ──────────
    { id: 'smelt_iron',    output: 'iron_ingot',   category: 'material', label: 'Smelt Iron',      tier: 1, trade: 'smithing',       ingredients: [{ id: 'mineral_ore', qty: 2 }] },
    { id: 'smelt_silver',  output: 'silver_ingot', category: 'material', label: 'Smelt Silver',    tier: 2, trade: 'smithing',       ingredients: [{ id: 'silver_ore', qty: 2 }] },
    { id: 'tan_leather',   output: 'leather',      category: 'material', label: 'Tan Leather',     tier: 1, trade: 'leatherworking', ingredients: [{ id: 'deer_hide', qty: 1 }] },
    { id: 'tan_fur',       output: 'fur',          category: 'material', label: 'Cure Fur',        tier: 1, trade: 'leatherworking', ingredients: [{ id: 'wolf_pelt', qty: 1 }] },
    { id: 'smelt_sea_iron', output: 'iron_ingot',  category: 'material', label: 'Smelt Sea-Iron',  tier: 1, trade: 'smithing',       makes: 2, ingredients: [{ id: 'sea_iron_ore', qty: 3 }] },   // (0.68 H5: richer than the hills' ore)
    { id: 'tan_eel_skin',  output: 'leather',      category: 'material', label: 'Tan Eel Skin',    tier: 1, trade: 'leatherworking', ingredients: [{ id: 'eel_skin', qty: 2 }] },
    { id: 'weave_linen',   output: 'linen',        category: 'material', label: 'Weave Linen',     tier: 1, trade: 'tailoring',      ingredients: [{ id: 'reed_fibre', qty: 3 }] },
    { id: 'weave_silk',    output: 'silk_cloth',   category: 'material', label: 'Weave Silk',      tier: 2, trade: 'tailoring',      ingredients: [{ id: 'spider_silk', qty: 2 }] },

    // ── Accessories ───────────────────────────────────────────────────────────
    {
        id: 'bone_ring',
        output: 'bone_ring',
        category: 'accessory',
        label: 'Bone Ring',
        tier: 1,
        ingredients: [
            { id: 'boar_tusk',   qty: 1 },
            { id: 'rabbit_foot', qty: 2 },
        ],
    },
    {
        id: 'void_pendant',
        output: 'void_pendant',
        category: 'accessory',
        label: 'Void Pendant',
        tier: 3,
        ingredients: [
            { id: 'void_shard',    qty: 4 },
            { id: 'ancient_scroll', qty: 1 },
        ],
    },

    // ── Armor ────────────────────────────────────────────────────────────────
    {
        id: 'hunters_cloak',
        output: 'hunters_cloak',
        category: 'armor',
        label: "Hunter's Cloak",
        tier: 2,
        ingredients: [
            { id: 'fur',  qty: 2 },
            { id: 'leather',  qty: 2 },
        ],
    },
    {
        id: 'corrupted_hide_armor',
        output: 'corrupted_hide_armor',
        category: 'armor',
        label: 'Corrupted Hide Armor',
        tier: 3,
        ingredients: [
            { id: 'leather',  qty: 3 },
            { id: 'void_shard', qty: 3 },
        ],
    },

    // ── Weapons ───────────────────────────────────────────────────────────────
    {
        id: 'tusk_blade',
        output: 'tusk_blade',
        category: 'weapon',
        label: 'Tusk Blade',
        tier: 2,
        ingredients: [
            { id: 'boar_tusk',    qty: 2 },
            { id: 'iron_ingot',  qty: 1 },
        ],
    },
    {
        id: 'void_fang',
        output: 'void_fang',
        category: 'weapon',
        label: 'Void Fang',
        tier: 3,
        ingredients: [
            { id: 'boar_tusk',  qty: 1 },
            { id: 'void_shard', qty: 4 },
            { id: 'fur',  qty: 1 },
        ],
    },
    { id: 'longsword', output: 'longsword', category: 'weapon', label: 'Longsword', tier: 1, ingredients: [{ id: 'iron_ingot', qty: 2 }, { id: 'wood', qty: 1 }] },
    { id: 'katana', output: 'katana', category: 'weapon', label: 'Katana', tier: 2, ingredients: [{ id: 'iron_ingot', qty: 2 }, { id: 'silver_ingot', qty: 1 }, { id: 'resin', qty: 1 }] },
    { id: 'verdant_focus', output: 'verdant_focus', category: 'weapon', label: 'Verdant Focus', tier: 3, ingredients: [{ id: 'heartwood', qty: 2 }, { id: 'silverleaf', qty: 3 }, { id: 'aether_shard', qty: 1 }] },
    { id: 'crystalline_rod', output: 'crystalline_rod', category: 'weapon', label: 'Crystalline Rod', tier: 3, ingredients: [{ id: 'heartwood', qty: 1 }, { id: 'ice_crystal', qty: 3 }, { id: 'glowcap', qty: 2 }] },
    { id: 'resonant_edge', output: 'resonant_edge', category: 'weapon', label: 'Resonant Edge', tier: 3, ingredients: [{ id: 'silver_ingot', qty: 2 }, { id: 'iron_ingot', qty: 1 }, { id: 'aether_shard', qty: 1 }] },
    { id: 'voidwhisper_dagger', output: 'voidwhisper_dagger', category: 'weapon', label: 'Voidwhisper Dagger', tier: 3, ingredients: [{ id: 'void_shard', qty: 3 }, { id: 'silver_ingot', qty: 1 }, { id: 'venom_sac', qty: 2 }] },
    { id: 'aether_strung_bow', output: 'aether_strung_bow', category: 'weapon', label: 'Aether-Strung Bow', tier: 3, ingredients: [{ id: 'heartwood', qty: 2 }, { id: 'linen', qty: 1 }, { id: 'aether_shard', qty: 1 }] },
    { id: 'spirit_bow', output: 'spirit_bow', category: 'weapon', label: 'Spirit Bow', tier: 3, ingredients: [{ id: 'heartwood', qty: 2 }, { id: 'spectral_dust', qty: 3 }, { id: 'resin', qty: 1 }] },
    { id: 'void_channel', output: 'void_channel', category: 'weapon', label: 'Void Channel', tier: 4, ingredients: [{ id: 'heartwood', qty: 2 }, { id: 'void_shard', qty: 4 }, { id: 'corrupted_essence', qty: 2 }, { id: 'heart_crystal', qty: 1 }] },
    { id: 'arcane_sceptre', output: 'arcane_sceptre', category: 'weapon', label: 'Arcane Sceptre', tier: 4, ingredients: [{ id: 'silver_ingot', qty: 2 }, { id: 'ember_stone', qty: 3 }, { id: 'aether_shard', qty: 2 }, { id: 'heart_crystal', qty: 1 }] },
    { id: 'void_slicer', output: 'void_slicer', category: 'weapon', label: 'Void Slicer', tier: 4, ingredients: [{ id: 'silver_ingot', qty: 2 }, { id: 'void_shard', qty: 4 }, { id: 'corrupted_essence', qty: 2 }] },
    { id: 'arcane_war_blade', output: 'arcane_war_blade', category: 'weapon', label: 'Arcane War Blade', tier: 4, ingredients: [{ id: 'silver_ingot', qty: 2 }, { id: 'ember_stone', qty: 3 }, { id: 'aether_shard', qty: 2 }] },
    { id: 'midnight_reaver', output: 'midnight_reaver', category: 'weapon', label: 'Midnight Reaver', tier: 4, ingredients: [{ id: 'silver_ingot', qty: 1 }, { id: 'venom_sac', qty: 3 }, { id: 'corrupted_essence', qty: 1 }, { id: 'heart_crystal', qty: 1 }] },
    { id: 'ecliptic_stiletto', output: 'ecliptic_stiletto', category: 'weapon', label: 'Ecliptic Stiletto', tier: 4, ingredients: [{ id: 'silver_ingot', qty: 1 }, { id: 'void_shard', qty: 3 }, { id: 'river_pearl', qty: 1 }, { id: 'aether_shard', qty: 1 }] },
    { id: 'celestial_arc', output: 'celestial_arc', category: 'weapon', label: 'Celestial Arc', tier: 4, ingredients: [{ id: 'heartwood', qty: 3 }, { id: 'moonpetal', qty: 3 }, { id: 'river_pearl', qty: 1 }, { id: 'aether_shard', qty: 2 }] },
    { id: 'tempest_bow', output: 'tempest_bow', category: 'weapon', label: 'Tempest Bow', tier: 4, ingredients: [{ id: 'heartwood', qty: 3 }, { id: 'linen', qty: 2 }, { id: 'void_shard', qty: 3 }, { id: 'heart_crystal', qty: 1 }] },

    // ── Armor ────────────────────────────────────────────────────────────────
    { id: 'fishers_hat', output: 'fishers_hat', category: 'armor', label: "Fisher's Hat", tier: 1, ingredients: [{ id: 'linen', qty: 1 }] },
    { id: 'bone_helm', output: 'bone_helm', category: 'armor', label: 'Bone Helm', tier: 2, ingredients: [{ id: 'bone_fragment', qty: 4 }, { id: 'fur', qty: 1 }] },
    { id: 'frostweave_hood', output: 'frostweave_hood', category: 'armor', label: 'Frostweave Hood', tier: 2, ingredients: [{ id: 'frostmoss', qty: 3 }, { id: 'leather', qty: 1 }, { id: 'linen', qty: 1 }] },
    { id: 'violet_silk_robes', output: 'violet_silk_robes', category: 'armor', label: 'Violet Silk Robes', tier: 2, ingredients: [{ id: 'linen', qty: 2 }, { id: 'moonpetal', qty: 2 }, { id: 'spectral_dust', qty: 1 }] },
    { id: 'tidecaller_robe', output: 'tidecaller_robe', category: 'armor', label: 'Tidecaller Robe', tier: 3, ingredients: [{ id: 'linen', qty: 2 }, { id: 'moonpetal', qty: 2 }, { id: 'river_pearl', qty: 1 }, { id: 'leather', qty: 1 }] },

    // ── Accessories ──────────────────────────────────────────────────────────
    { id: 'silver_ring', output: 'silver_ring', category: 'accessory', label: 'Silver Ring', tier: 2, ingredients: [{ id: 'silver_ingot', qty: 1 }, { id: 'iron_ingot', qty: 1 }] },
    { id: 'black_pearl_ring', output: 'black_pearl_ring', category: 'accessory', label: 'Black Pearl Ring', tier: 2, ingredients: [{ id: 'silver_ingot', qty: 1 }, { id: 'black_pearl', qty: 1 }] },   // (0.68 H5)
    { id: 'ember_amulet', output: 'ember_amulet', category: 'accessory', label: 'Ember Amulet', tier: 2, ingredients: [{ id: 'ember_stone', qty: 2 }, { id: 'silver_ingot', qty: 1 }] },
    { id: 'resonance_amulet', output: 'resonance_amulet', category: 'accessory', label: 'Resonance Amulet', tier: 2, ingredients: [{ id: 'silver_ingot', qty: 1 }, { id: 'spectral_dust', qty: 2 }, { id: 'moonpetal', qty: 1 }] },
    { id: 'heartwood_bracer', output: 'heartwood_bracer', category: 'accessory', label: 'Heartwood Bracer', tier: 3, ingredients: [{ id: 'heartwood', qty: 2 }, { id: 'resin', qty: 2 }, { id: 'leather', qty: 1 }] },
    { id: 'pearl_pendant', output: 'pearl_pendant', category: 'accessory', label: 'Pearl Pendant', tier: 3, ingredients: [{ id: 'river_pearl', qty: 2 }, { id: 'silver_ingot', qty: 1 }] },

    // ── Tools & bags ─────────────────────────────────────────────────────────
    { id: 'fishing_rod', output: 'fishing_rod', category: 'tool', label: 'Fishing Rod', tier: 1, ingredients: [{ id: 'wood', qty: 2 }, { id: 'linen', qty: 1 }] },
    { id: 'sickle', output: 'sickle', category: 'tool', label: 'Sickle', tier: 1, ingredients: [{ id: 'iron_ingot', qty: 1 }, { id: 'wood', qty: 1 }] },
    { id: 'iron_axe', output: 'iron_axe', category: 'tool', label: 'Iron Axe', tier: 1, ingredients: [{ id: 'iron_ingot', qty: 1 }, { id: 'wood', qty: 2 }] },
    { id: 'iron_pickaxe', output: 'iron_pickaxe', category: 'tool', label: 'Iron Pickaxe', tier: 1, ingredients: [{ id: 'iron_ingot', qty: 2 }, { id: 'wood', qty: 1 }] },
    { id: 'steel_pickaxe', output: 'steel_pickaxe', category: 'tool', label: 'Steel Pickaxe', tier: 2, trade: 'smithing', ingredients: [{ id: 'iron_ingot', qty: 4 }, { id: 'ember_stone', qty: 1 }, { id: 'wood', qty: 1 }] },
    { id: 'steel_axe', output: 'steel_axe', category: 'tool', label: 'Steel Axe', tier: 2, trade: 'smithing', ingredients: [{ id: 'iron_ingot', qty: 3 }, { id: 'ember_stone', qty: 1 }, { id: 'wood', qty: 1 }] },
    { id: 'skinning_knife', output: 'skinning_knife', category: 'tool', label: 'Skinning Knife', tier: 1, trade: 'smithing', ingredients: [{ id: 'iron_ingot', qty: 1 }, { id: 'leather', qty: 1 }] },
    { id: 'runic_satchel', output: 'runic_satchel', category: 'tool', label: 'Runic Satchel', tier: 3, ingredients: [{ id: 'leather', qty: 3 }, { id: 'linen', qty: 2 }, { id: 'spectral_dust', qty: 2 }] },

    // ── Arrows, bolts and quivers (Combat C5): each arrow recipe makes 10 ─────
    { id: 'stick',           output: 'stick',           category: 'ammo', label: 'Sticks ×4',            tier: 1, makes: 4,  ingredients: [{ id: 'wood', qty: 1 }] },
    { id: 'basic_arrow',     output: 'basic_arrow',     category: 'ammo', label: 'Basic Arrows ×10',     tier: 1, makes: 10, ingredients: [{ id: 'stick', qty: 2 }, { id: 'feather', qty: 1 }] },
    { id: 'bolt',            output: 'bolt',            category: 'ammo', label: 'Bolts ×10',            tier: 1, makes: 10, ingredients: [{ id: 'stick', qty: 2 }, { id: 'mineral_ore', qty: 1 }] },
    { id: 'broadhead_arrow', output: 'broadhead_arrow', category: 'ammo', label: 'Broadhead Arrows ×10', tier: 2, makes: 10, ingredients: [{ id: 'basic_arrow', qty: 10 }, { id: 'mineral_ore', qty: 1 }, { id: 'resin', qty: 1 }] },
    { id: 'poison_arrow',    output: 'poison_arrow',    category: 'ammo', label: 'Poison Arrows ×10',    tier: 2, makes: 10, ingredients: [{ id: 'basic_arrow', qty: 10 }, { id: 'venom_sac', qty: 1 }] },
    { id: 'explosive_arrow', output: 'explosive_arrow', category: 'ammo', label: 'Explosive Arrows ×10', tier: 3, makes: 10, ingredients: [{ id: 'basic_arrow', qty: 10 }, { id: 'ember_stone', qty: 1 }, { id: 'resin', qty: 1 }] },
    { id: 'large_quiver',    output: 'large_quiver',    category: 'ammo', label: 'Large Quiver',         tier: 2, ingredients: [{ id: 'leather', qty: 2 }, { id: 'resin', qty: 1 }] },
    { id: 'hunters_quiver',  output: 'hunters_quiver',  category: 'ammo', label: "Hunter's Quiver",      tier: 3, ingredients: [{ id: 'leather', qty: 3 }, { id: 'fur', qty: 1 }, { id: 'resin', qty: 2 }] },
    // ── Clothes and armour of the new garments (autonomous run 2, 2026-12-05) ──
    { id: 'craft_rope_belt', output: 'rope_belt', category: 'accessory', label: "Rope Belt", tier: 1, ingredients: [{ id: 'linen', qty: 1 }] },
    { id: 'craft_belt_and_pouches', output: 'belt_and_pouches', category: 'accessory', label: "Belt and Pouches", tier: 1, ingredients: [{ id: 'leather', qty: 2 }, { id: 'linen', qty: 1 }] },
    { id: 'craft_wool_scarf', output: 'wool_scarf', category: 'accessory', label: "Wool Scarf", tier: 1, ingredients: [{ id: 'linen', qty: 1 }] },
    { id: 'craft_steel_gorget', output: 'steel_gorget', category: 'accessory', label: "Steel Gorget", tier: 2, ingredients: [{ id: 'iron_ingot', qty: 2 }] },
    { id: 'craft_steel_tassets', output: 'steel_tassets', category: 'accessory', label: "Steel Tassets", tier: 2, ingredients: [{ id: 'iron_ingot', qty: 2 }, { id: 'leather', qty: 1 }] },
    { id: 'craft_glowstone_amulet', output: 'glowstone_amulet', category: 'accessory', label: "Glowstone Amulet", tier: 3, ingredients: [{ id: 'silver_ingot', qty: 1 }, { id: 'aether_shard', qty: 1 }, { id: 'glowcap', qty: 2 }] },
    { id: 'craft_travellers_hood', output: 'travellers_hood', category: 'armor', label: "Traveller’s Hood", tier: 1, ingredients: [{ id: 'linen', qty: 1 }, { id: 'leather', qty: 1 }] },
    { id: 'craft_linen_shirt', output: 'linen_shirt', category: 'armor', label: "Linen Shirt", tier: 1, ingredients: [{ id: 'linen', qty: 1 }] },
    { id: 'craft_work_apron', output: 'work_apron', category: 'armor', label: "Work Apron", tier: 1, ingredients: [{ id: 'linen', qty: 2 }] },
    { id: 'craft_smiths_apron', output: 'smiths_apron', category: 'armor', label: "Smith’s Apron", tier: 1, ingredients: [{ id: 'leather', qty: 3 }] },
    { id: 'craft_wool_breeches', output: 'wool_breeches', category: 'armor', label: "Wool Breeches", tier: 1, ingredients: [{ id: 'linen', qty: 1 }, { id: 'leather', qty: 1 }] },
    { id: 'craft_fur_cloak', output: 'fur_cloak', category: 'armor', label: "Fur Cloak", tier: 2, ingredients: [{ id: 'fur', qty: 2 }, { id: 'leather', qty: 1 }] },
    { id: 'craft_kettle_hat', output: 'kettle_hat', category: 'armor', label: "Kettle Hat", tier: 1, ingredients: [{ id: 'iron_ingot', qty: 2 }] },
    { id: 'craft_bronze_helm', output: 'bronze_helm', category: 'armor', label: "Bronze Helm", tier: 2, ingredients: [{ id: 'iron_ingot', qty: 2 }, { id: 'ember_stone', qty: 1 }] },
    { id: 'craft_brigandine', output: 'brigandine', category: 'armor', label: "Brigandine", tier: 2, ingredients: [{ id: 'iron_ingot', qty: 2 }, { id: 'leather', qty: 2 }, { id: 'linen', qty: 1 }] },
    { id: 'craft_steel_greaves', output: 'steel_greaves', category: 'armor', label: "Steel Greaves", tier: 2, ingredients: [{ id: 'iron_ingot', qty: 3 }, { id: 'leather', qty: 1 }] },
    { id: 'craft_bronze_cuirass', output: 'bronze_cuirass', category: 'armor', label: "Bronze Cuirass", tier: 2, ingredients: [{ id: 'iron_ingot', qty: 3 }, { id: 'ember_stone', qty: 2 }] },
    { id: 'craft_blackened_cuirass', output: 'blackened_cuirass', category: 'armor', label: "Blackened Cuirass", tier: 3, ingredients: [{ id: 'iron_ingot', qty: 3 }, { id: 'ember_stone', qty: 2 }, { id: 'corrupted_essence', qty: 1 }] },
    { id: 'craft_blackened_greaves', output: 'blackened_greaves', category: 'armor', label: "Blackened Greaves", tier: 3, ingredients: [{ id: 'iron_ingot', qty: 3 }, { id: 'ember_stone', qty: 1 }, { id: 'corrupted_essence', qty: 1 }] },
    // (2026-12-06) the spiders' silk and dust: silk clothes, a veil whitened with bone, the blackened finish with shadow
    { id: 'craft_silk_sash', output: 'silk_sash', category: 'accessory', label: "Silk Sash", tier: 1, ingredients: [{ id: 'silk_cloth', qty: 1 }] },
    { id: 'craft_silk_gown', output: 'silk_gown', category: 'armor', label: "Silk Gown", tier: 2, ingredients: [{ id: 'silk_cloth', qty: 2 }, { id: 'ruby_dust', qty: 1 }] },
    { id: 'craft_linen_veil', output: 'linen_veil', category: 'armor', label: "Linen Veil", tier: 1, ingredients: [{ id: 'linen', qty: 1 }, { id: 'bone_dust', qty: 1 }] },
    { id: 'craft_blackened_cuirass_shadow', output: 'blackened_cuirass', category: 'armor', label: "Blackened Cuirass (shadow)", tier: 3, ingredients: [{ id: 'iron_ingot', qty: 3 }, { id: 'shadow_essence', qty: 2 }] },
    { id: 'craft_blackened_gauntlets', output: 'blackened_gauntlets', category: 'armor', label: "Blackened Gauntlets", tier: 3, ingredients: [{ id: 'iron_ingot', qty: 2 }, { id: 'ember_stone', qty: 1 }, { id: 'corrupted_essence', qty: 1 }] },
    { id: 'craft_gilded_cuirass', output: 'gilded_cuirass', category: 'armor', label: "Gilded Cuirass", tier: 3, ingredients: [{ id: 'iron_ingot', qty: 3 }, { id: 'silver_ingot', qty: 2 }, { id: 'river_pearl', qty: 1 }] },
];

// Enchanting at the forge: binds an enchantment (ENCHANTS in items.js) to the
// equipped weapon, replacing any enchantment it had. Stored per weapon id in
// playerStats.weaponEnchants.
export const ENCHANT_RECIPES = [
    { enchant: 'resonant',     tier: 3, ingredients: [{ id: 'aether_shard', qty: 1 }, { id: 'spectral_dust', qty: 2 }] },
    { enchant: 'arcane_surge', tier: 2, ingredients: [{ id: 'glowcap', qty: 3 }, { id: 'spectral_dust', qty: 1 }] },
    { enchant: 'flame_kissed', tier: 2, ingredients: [{ id: 'ember_stone', qty: 3 }, { id: 'resin', qty: 1 }] },
    { enchant: 'vampiric',     tier: 3, ingredients: [{ id: 'venom_sac', qty: 2 }, { id: 'corrupted_essence', qty: 1 }, { id: 'bone_fragment', qty: 2 }] },
    { enchant: 'swiftness',    tier: 2, ingredients: [{ id: 'rabbit_foot', qty: 2 }, { id: 'reed_fibre', qty: 2 }] },
    { enchant: 'void_touched', tier: 3, ingredients: [{ id: 'void_shard', qty: 3 }, { id: 'corrupted_essence', qty: 1 }] },
    { enchant: 'frostbitten',  tier: 2, ingredients: [{ id: 'ice_crystal', qty: 2 }, { id: 'frostmoss', qty: 2 }] },
    { enchant: 'scorching',    tier: 2, ingredients: [{ id: 'ember_stone', qty: 2 }, { id: 'emberroot', qty: 2 }] },
    { enchant: 'tidal',        tier: 2, ingredients: [{ id: 'river_pearl', qty: 1 }, { id: 'reed_fibre', qty: 2 }] },
    { enchant: 'stormcall',    tier: 3, ingredients: [{ id: 'silver_ore', qty: 1 }, { id: 'spectral_dust', qty: 2 }, { id: 'river_pearl', qty: 1 }] },
    { enchant: 'tempest',      tier: 3, ingredients: [{ id: 'aether_shard', qty: 1 }, { id: 'silver_ore', qty: 2 }] },
    { enchant: 'venomous',     tier: 2, ingredients: [{ id: 'venom_sac', qty: 3 }, { id: 'bitter_bolete', qty: 1 }] },
    { enchant: 'keen',         tier: 2, ingredients: [{ id: 'silver_ore', qty: 2 }, { id: 'resin', qty: 1 }] },
    { enchant: 'lifebloom',    tier: 3, ingredients: [{ id: 'silverleaf', qty: 3 }, { id: 'heart_crystal', qty: 1 }] },
    { enchant: 'hunters_bane', tier: 1, ingredients: [{ id: 'wolf_pelt', qty: 1 }, { id: 'boar_tusk', qty: 2 }] },
    { enchant: 'radiant',      tier: 3, ingredients: [{ id: 'moonpetal', qty: 2 }, { id: 'silver_ore', qty: 2 }] },
    { enchant: 'silvered',     tier: 2, ingredients: [{ id: 'silver_ore', qty: 3 }] },
];

export const CATEGORY_LABELS = {
    weapon:    'WEAPONS',
    armor:     'ARMOR',
    accessory: 'ACCESSORIES',
    tool:      'TOOLS & BAGS',
    ammo:      'ARROWS & QUIVERS',
    enchant:   'ENCHANT EQUIPPED WEAPON',
    upgrade:   'UPGRADE EQUIPPED',
    material:  'WORKED MATERIALS',
};

export const TIER_COLORS = {
    1: 0x888888,
    2: 0x44aaff,
    3: 0xaa44ff,
    4: 0xffaa00,
    5: 0xffd700,
};
