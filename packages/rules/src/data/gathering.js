// Gathering — node types and what they yield.
//
// A map places nodes in spawns.gatheringNodes:
//   { x, y, type, yields?, label? }        (x, y in tiles)
// `type` picks the look, the tool and the regrow time (NODE_TYPES); `yields`
// names a YIELD_TABLES pool (defaults to the type's own). Legacy nodes that
// give a fixed `resource` (and their own `tool`) still work.
//
// Harvesting rolls the pool `rolls` times: each roll picks one of the
// weighted entries (`w`) and gives a quantity in [min, max]. Entries with a
// `chance` instead are rare bonuses, rolled once per harvest on top. A
// harvested node regrows after `regrowMs` (in-session; nodes are full again
// on map load).

export const NODE_TYPES = {
    // (0.68 Mounts H5) under water: reached only diving (dive: true)
    seaweed:  { label: 'Kelp',            texture: 'seaweed',         tool: null,           yields: 'kelp',             rolls: 1, regrowMs: 150000, tint: 0x3a6a3a, prompt: '#5a9a6a', dive: true,
                text: 'Kelp swaying on the sea floor.' },
    oysters:  { label: 'Oyster Bed',      texture: 'oysters',         tool: null,           yields: 'sea_oysters',      rolls: 1, regrowMs: 300000, tint: 0xb8b0a0, prompt: '#c8c0b0', dive: true,
                text: 'Rough grey oysters crowded on a rock. Some hold pearls.' },
    mussels:  { label: 'Mussel Bed',      texture: 'oysters',         tool: null,           yields: 'lake_mussels',     rolls: 1, regrowMs: 260000, tint: 0x3a3a4a, prompt: '#8a8aa0', dive: true,
                text: 'Black mussels on the lake bed. A pearl, sometimes.' },
    sea_iron: { label: 'Sunken Ore Seam', texture: 'mineral_node',    tool: 'iron_pickaxe', yields: 'sea_iron_seam',    rolls: 1, regrowMs: 360000, tint: 0x8a5a4a, prompt: '#aa7a6a', dive: true,
                text: 'Rust-red ore in a rock under the water. An Iron Pickaxe could break it, if your breath lasts.' },
    // (Harvest: steady sources for the silversmith, the jeweller and the weaver)
    silver:   { label: 'Silver Seam',     texture: 'mineral_node',    tool: 'steel_pickaxe', yields: 'silver_seam',      rolls: 1, regrowMs: 420000, tint: 0xccccdd, prompt: '#aab0c0',
                text: 'Bright threads of silver in dark rock. Iron only scratches it: it takes a Steel Pickaxe.' },
    gems:     { label: 'Gem Vein',        texture: 'mineral_node',    tool: 'steel_pickaxe', yields: 'gem_vein',         rolls: 1, regrowMs: 480000, tint: 0xc8303a, prompt: '#c86a7a',
                text: 'Red grit and the odd glint of crystal in a crack. It takes a Steel Pickaxe to chip it out.' },
    stones:   { label: 'Loose Stones',    texture: 'stones',          tool: null,           yields: 'loose_stones',     rolls: 1, regrowMs: 120000, tint: 0x8a8580, prompt: '#9a958e',
                text: 'Smooth stones the size of a fist. Good for throwing.' },
    web:      { label: 'Spider Web',      texture: 'web',             tool: null,           yields: 'spider_webs',      rolls: 1, regrowMs: 300000, tint: 0xd8d8e0, prompt: '#c8c8d8',
                text: 'An old web strung between the trees, its owner long gone. The silk could be wound off by hand.' },
    wood:     { label: 'Deadwood',        texture: 'wood_pile',       tool: 'iron_axe',     yields: 'deadwood',         rolls: 1, regrowMs: 240000, tint: 0x8b5e3c, prompt: '#886633',
                text: 'Dry timber. An Iron Axe would split it.' },
    mineral:  { label: 'Ore Seam',        texture: 'mineral_node',    tool: 'iron_pickaxe', yields: 'ore_seam',         rolls: 1, regrowMs: 300000, tint: 0x8888aa, prompt: '#667788',
                text: 'A mineral seam runs through the rock. An Iron Pickaxe could break it open.' },
    herb:     { label: 'Herb Patch',      texture: 'herb_patch',      tool: null,           yields: 'forest_herbs',     rolls: 2, regrowMs: 150000, tint: 0x66cc55, prompt: '#77bb66',
                text: 'A patch of useful herbs.' },
    mushroom: { label: 'Mushroom Ring',   texture: 'mushroom_ring',   tool: null,           yields: 'forest_mushrooms', rolls: 2, regrowMs: 180000, tint: 0xccaa77, prompt: '#bb9966',
                text: 'A ring of mushrooms in the damp ground.' },
    berry:    { label: 'Berry Bush',      texture: 'berry_bush',      tool: null,           yields: 'berries',          rolls: 1, regrowMs: 150000, tint: 0xcc3355, prompt: '#cc6677',
                text: 'A bush heavy with berries.' },
    reeds:    { label: 'Reed Bed',        texture: 'reed_bed',        tool: 'sickle',       yields: 'reeds',            rolls: 1, regrowMs: 180000, tint: 0xaabb66, prompt: '#aabb66',
                text: 'Tall reeds by the water. A Sickle would cut them cleanly.' },
    fishing:  { label: 'Fishing Spot',    texture: 'fishing_spot',    tool: 'fishing_rod',  yields: 'river_fish',       rolls: 1, regrowMs: 120000, tint: 0x66aadd, prompt: '#66aadd',
                text: 'Fish are rising here. A Fishing Rod would do the rest.' },
    shallows: { label: 'Shallows',        texture: 'shallows',        tool: null,           yields: 'shallows',         rolls: 1, regrowMs: 200000, tint: 0x88bbcc, prompt: '#88bbcc',
                text: 'Clear shallows over a bed of mussels.' },
    // Eldrin's homestead (2026-11-28): no tool — a pair of hands does it
    garden:   { label: 'Vegetable Bed',   texture: 'garden_bed',      tool: null,           yields: 'garden',           rolls: 2, regrowMs: 240000, tint: 0x7aa04a, prompt: '#99bb66',
                text: 'Rows of carrots, cabbages and potatoes, kept free of weeds.' },
    nest:     { label: "Hens' Nests",     texture: 'nest',            tool: null,           yields: 'eggs',             rolls: 1, regrowMs: 300000, tint: 0xe8d8b8, prompt: '#ddccaa',
                text: 'Straw nests in the henhouse.' },
    milking:  { label: 'Milk the Cow',    texture: 'milk_pail',       tool: null,           yields: 'milk',             rolls: 1, regrowMs: 480000, tint: 0xf4f0e4, prompt: '#eeeedd',
                text: 'A patient cow and a wooden pail.' },
    well:     { label: 'Well',            texture: 'well',            tool: null,           yields: 'well_water',       rolls: 1, regrowMs: 20000,  tint: 0x7ab8e0, prompt: '#88bbdd',
                text: 'A stone well, deep and cold.' },
    chopping: { label: 'Chopping Block',  texture: 'chopping_block',  tool: null,           yields: 'firewood',         rolls: 1, regrowMs: 90000,  tint: 0x8b5e3c, prompt: '#886633',
                text: 'An axe in a stump and a pile of rounds to split.' },
    crystal:  { label: 'Crystal Outcrop', texture: 'crystal_outcrop', tool: 'iron_pickaxe', yields: 'ice_crystals',     rolls: 1, regrowMs: 360000, tint: 0xaaddff, prompt: '#99ccee',
                text: 'Crystals grow out of the rock here. An Iron Pickaxe could chip some free.' },
};

// Weighted pools. Regional variety comes from pointing a node at another pool
// (e.g. a herb patch on the mountain uses 'mountain_herbs').
export const YIELD_TABLES = {
    deadwood:         [{ id: 'wood', w: 1, min: 1, max: 2 }, { id: 'resin', chance: 0.20, min: 1, max: 1 }, { id: 'heartwood', chance: 0.08, min: 1, max: 1 },
                       { id: 'stick', chance: 0.30, min: 2, max: 4 }],   // Combat C5
    loose_stones:     [{ id: 'small_rock', w: 1, min: 2, max: 4 }],
    ore_seam:         [{ id: 'mineral_ore', w: 1, min: 1, max: 2 }, { id: 'silver_ore', chance: 0.25, min: 1, max: 1 }],
    forest_herbs:     [{ id: 'forest_herb', w: 8, min: 1, max: 2 }, { id: 'silverleaf', w: 3, min: 1, max: 1 }, { id: 'moonpetal', w: 1, min: 1, max: 1, nightOnly: true }],
    meadow_herbs:     [{ id: 'silverleaf', w: 5, min: 1, max: 2 }, { id: 'forest_herb', w: 4, min: 1, max: 2 }, { id: 'moonpetal', w: 2, min: 1, max: 1, nightOnly: true }],
    mountain_herbs:   [{ id: 'frostmoss', w: 7, min: 1, max: 2 }, { id: 'forest_herb', w: 3, min: 1, max: 1 }, { id: 'silverleaf', w: 1, min: 1, max: 1 }],
    desert_herbs:     [{ id: 'emberroot', w: 7, min: 1, max: 2 }, { id: 'forest_herb', w: 2, min: 1, max: 1 }],
    forest_mushrooms: [{ id: 'mushroom_spore', w: 6, min: 1, max: 2 }, { id: 'bitter_bolete', w: 4, min: 1, max: 1 }, { id: 'glowcap', w: 1, min: 1, max: 1 }],
    cave_mushrooms:   [{ id: 'glowcap', w: 5, min: 1, max: 2 }, { id: 'mushroom_spore', w: 4, min: 1, max: 2 }],
    berries:          [{ id: 'wild_berries', w: 7, min: 2, max: 4 }, { id: 'honeyberry', w: 3, min: 1, max: 2 }],
    reeds:            [{ id: 'reed_fibre', w: 1, min: 2, max: 3 }],
    river_fish:       [{ id: 'river_trout', w: 8, min: 1, max: 1 }, { id: 'lake_perch', w: 2, min: 1, max: 1 }],
    lake_fish:        [{ id: 'lake_perch', w: 7, min: 1, max: 1 }, { id: 'river_trout', w: 2, min: 1, max: 1 }, { id: 'aether_carp', w: 1, min: 1, max: 1 }],
    garden:           [{ id: 'carrot', w: 4, min: 1, max: 3 }, { id: 'potato', w: 4, min: 1, max: 3 }, { id: 'cabbage', w: 3, min: 1, max: 1 }, { id: 'forest_herb', chance: 0.25, min: 1, max: 1 }],
    eggs:             [{ id: 'fresh_egg', w: 1, min: 2, max: 4 }, { id: 'feather', chance: 0.3, min: 1, max: 2 }],
    milk:             [{ id: 'fresh_milk', w: 1, min: 1, max: 2 }],
    well_water:       [{ id: 'well_water', w: 1, min: 1, max: 1 }],
    firewood:         [{ id: 'wood', w: 1, min: 2, max: 3 }, { id: 'stick', chance: 0.5, min: 1, max: 3 }],
    silver_seam:      [{ id: 'silver_ore', w: 6, min: 1, max: 2 }, { id: 'mineral_ore', w: 3, min: 1, max: 1 }],
    gem_vein:         [{ id: 'ruby_dust', w: 6, min: 1, max: 2 }, { id: 'mineral_ore', w: 3, min: 1, max: 1 }, { id: 'heart_crystal', chance: 0.08, min: 1, max: 1 }, { id: 'aether_shard', chance: 0.04, min: 1, max: 1 }],
    spider_webs:      [{ id: 'spider_silk', w: 1, min: 1, max: 2 }],
    kelp:             [{ id: 'seaweed', w: 1, min: 1, max: 3 }, { id: 'sea_shell', chance: 0.3, min: 1, max: 1 }],
    sea_oysters:      [{ id: 'sea_shell', w: 1, min: 1, max: 2 }, { id: 'river_pearl', chance: 0.14, min: 1, max: 1 }, { id: 'black_pearl', chance: 0.04, min: 1, max: 1 }],
    lake_mussels:     [{ id: 'freshwater_mussel', w: 1, min: 1, max: 3 }, { id: 'river_pearl', chance: 0.16, min: 1, max: 1 }],
    sea_iron_seam:    [{ id: 'sea_iron_ore', w: 1, min: 1, max: 2 }],
    sea_fish:         [{ id: 'silver_herring', w: 7, min: 1, max: 1 }, { id: 'sea_bream', w: 3, min: 1, max: 1 }, { id: 'river_pearl', chance: 0.03, min: 1, max: 1 }],
    cave_pool:        [{ id: 'cave_eel', w: 7, min: 1, max: 1 }, { id: 'aether_carp', w: 1, min: 1, max: 1 }],
    shallows:         [{ id: 'freshwater_mussel', w: 7, min: 1, max: 3 }, { id: 'reed_fibre', w: 2, min: 1, max: 2 }, { id: 'river_pearl', w: 1, min: 1, max: 1 }],
    ice_crystals:     [{ id: 'ice_crystal', w: 1, min: 1, max: 2 }, { id: 'heart_crystal', chance: 0.10, min: 1, max: 1 }],
    ember_crystals:   [{ id: 'ember_stone', w: 1, min: 1, max: 2 }, { id: 'heart_crystal', chance: 0.10, min: 1, max: 1 }],
    deep_crystals:    [{ id: 'ice_crystal', w: 1, min: 1, max: 1 }, { id: 'ember_stone', w: 1, min: 1, max: 1 }, { id: 'aether_shard', w: 1, min: 1, max: 1 },
                       { id: 'heart_crystal', chance: 0.15, min: 1, max: 1 }],
};

// Resolve a placed node def to its type, tool, pool and text.
export function resolveNode(def) {
    const type = NODE_TYPES[def.type] ?? NODE_TYPES.wood;
    return {
        type,
        tool:   'tool' in def ? def.tool : type.tool,
        pool:   def.resource ? [{ id: def.resource, w: 1, min: 1, max: 1 }] : YIELD_TABLES[def.yields ?? type.yields] ?? [],
        rolls:  def.resource ? 1 : type.rolls,
        text:   def.label ?? type.text,
    };
}

// Roll a node's harvest: returns [{ id, qty }] with one entry per item id.
// Entries marked `nightOnly` (moonpetal blooms after dark) only count when `night`.
// extraRolls / rareMult (0.63, trades): a practised hand rolls the pool again and finds the rare bonuses more often.
export function rollHarvest(def, rng = Math.random, { night = false, extraRolls = 0, rareMult = 1 } = {}) {
    const { pool: all, rolls: base } = resolveNode(def);
    const rolls = base + extraRolls;
    const pool = all.filter(e => night || !e.nightOnly);
    const weighted = pool.filter(e => e.w);
    const total = weighted.reduce((s, e) => s + e.w, 0);
    const out = {};
    const give = e => { out[e.id] = (out[e.id] ?? 0) + e.min + Math.floor(rng() * (e.max - e.min + 1)); };
    for (let r = 0; r < rolls && total > 0; r++) {
        let pick = rng() * total;
        give(weighted.find(p => (pick -= p.w) < 0) ?? weighted[weighted.length - 1]);
    }
    for (const e of pool) if (e.chance && rng() < Math.min(0.95, e.chance * rareMult)) give(e);
    return Object.entries(out).map(([id, qty]) => ({ id, qty }));
}
