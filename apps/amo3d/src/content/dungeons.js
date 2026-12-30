// The dungeons (engine/dungeon.js builds each level from its seed). Game-only places (origin: game).
// level: the creatures' level (bands.js scaling), in step with the land round the way in (2026-11-25: they were unscaled).
// The Deep Shaft under Iron Hollow — the miners' closed shaft where "something cracks the props at night":
// level 1 the old workings, level 2 the deep gallery and what lives there.
export const DUNGEONS = {
    // Eldrin's Campaign, chapter 1: the flooded cellars under Thaloria's wharf (content/youth.js: the water, her hiding in it)
    port_cellars: {
        id: 'port_cellars', name: 'The Port Cellars', seed: 1203, level: 2, size: 22, rooms: 5, theme: 'mine',
        enemies: { kinds: ['plague_rat'], per: [2, 3] }, boss: { kind: 'rot_toad', name: 'The Bilge-Mother' },
        chests: ['health_potion', 'mana_potion', 'reed_fibre'], chestRooms: 1,
        exit: { to: 'thaloria_lower', spawn: 'youth_cellar', label: 'Up to the wharf' },
    },
    // (2026-12-05, autonomous run 2 — TODO §10 "more caves"; all game-only, origin: game; the new puzzle kinds)
    // The Drowned Grotto off Lake Aethera's shore: a flooded cave the lake's marsh-lights came out of; the fishers stay away.
    aethera_grotto: {
        puzzles: [{ type: 'braziers', count: 4, reward: ['soul_gem_mana', 'silver_ore', 'health_potion'] }, { type: 'plates', count: 3, reward: ['heart_crystal', 'mana_potion'] }],
        id: 'aethera_grotto', name: 'The Drowned Grotto', seed: 4411, level: 16, size: 30, rooms: 7, theme: 'cave',
        enemies: { kinds: ['bog_lurker', 'will_o_wisp', 'wisp', 'wisp', 'rot_toad', 'mushroom_walker'], per: [1, 3] },
        boss: { kind: 'vine_horror', name: 'The Mire-Heart' },
        chests: ['health_potion', 'mana_potion', 'silver_ore', 'forest_herb', 'mushroom_spore', 'ancient_scroll'],
        chestRooms: 2,
        exit: { to: 'lake_aethera', spawn: 'from_grotto', label: 'Out to the lake shore — Lake Aethera' },
    },
    // The Rime Caves under the Summit of Despair: ice caves round a frozen spring, where the cold things of the heights go to ground.
    rime_caves: {
        puzzles: [{ type: 'braziers', count: 5, burn: 18, reward: ['ice_crystal', 'heart_crystal', 'soul_gem_mana'] }, { type: 'levers', count: 2 }],
        id: 'rime_caves', name: 'The Rime Caves', seed: 5123, level: 21, size: 32, rooms: 8, theme: 'ice',
        enemies: { kinds: ['blizzard_sprite', 'frost_shade', 'ice_revenant', 'glacier_crab', 'spider_blue', 'spider_white'], per: [1, 3] },
        boss: { kind: 'frost_bear', name: 'The White Sleeper' },
        chests: ['ice_crystal', 'ice_crystal', 'health_potion', 'mana_potion', 'silver_ore', 'mineral_ore'],
        chestRooms: 2,
        exit: { to: 'summit_of_despair', spawn: 'from_rime_caves', label: 'Up into the snow — the Summit' },
    },
    // The Root Hollows beneath Whisper-Wood: a maze of passages the great roots grew through, their walls shifting as the roots breathe.
    whisper_hollows: {
        puzzles: [{ type: 'shifting', count: 12, period: 7 }, { type: 'plates', count: 4, hold: 7, reward: ['heart_crystal', 'forest_herb', 'soul_gem_mana'] }],
        id: 'whisper_hollows', name: 'The Root Hollows', seed: 6313, level: 24, size: 31, rooms: 6, layout: 'maze', theme: 'cave',
        enemies: { kinds: ['mushroom_walker', 'amanita_walker', 'giant_spider', 'spider_green', 'dark_druid', 'mushroom_shaman', 'vine_horror'], per: [1, 2] },
        boss: { kind: 'treant', name: 'The Rotting Oak' },
        chests: ['forest_herb', 'mushroom_spore', 'health_potion', 'mana_potion', 'venom_sac', 'ancient_scroll'],
        chestRooms: 2,
        exit: { to: 'whisper_wood', spawn: 'from_hollows', label: 'Up the root stair — Whisper-Wood' },
    },
    // The Undercroft beneath Graywatch (2026-12-02, TODO §10 — game-only, origin: game): the old cistern caves the watch
    // drew its water from, until the spiders came up the shafts. A natural cave, with a sealed gate (two levers) before the
    // nest and a ring of rune stones that keep the watch's old cache.
    graywatch_undercroft: {
        puzzles: [{ type: 'levers', count: 2 }, { type: 'runes', count: 4, reward: ['heart_crystal', 'soul_gem_mana', 'silver_ore'] }],
        id: 'graywatch_undercroft', name: 'The Undercroft beneath Graywatch', seed: 9303, level: 28, size: 32, rooms: 8, theme: 'cave',
        enemies: { kinds: ['giant_spider', 'giant_spider', 'cave_bat', 'blind_stalker', 'plague_rat', 'spider_gray', 'spider_dark', 'mushroom_walker'], per: [1, 3] },
        boss: { kind: 'spider_queen', name: 'The Cistern Mother' },
        chests: ['silver_ore', 'health_potion', 'mana_potion', 'mineral_ore', 'basic_arrow', 'ancient_scroll'],
        chestRooms: 2,
        exit: { to: 'graywatch', spawn: 'from_undercroft', label: 'Up the cistern steps — Graywatch' },
    },
    iron_hollow_shaft_1: {
        puzzles: [{ type: 'levers', count: 2 }],   // (2026-12-02, TODO §10: a puzzle)
        id: 'iron_hollow_shaft_1', name: 'The Deep Shaft — the old workings', seed: 7101, level: 22, size: 34, rooms: 8, theme: 'mine',
        enemies: { kinds: ['crag_fiend', 'cave_bat', 'cave_bat', 'blind_stalker', 'giant_spider', 'crystal_golem', 'spider_brown'], per: [1, 3] },
        boss: { kind: 'crag_fiend', name: 'The Prop-Breaker' },
        chests: ['mineral_ore', 'mineral_ore', 'silver_ore', 'health_potion', 'mana_potion', 'ember_stone'],
        exit: { to: 'iron_hollow', spawn: 'from_shaft', label: 'Up the ladder — Iron Hollow' },
        down: { to: 'iron_hollow_shaft_2', label: 'Down into the deep gallery' },
    },
    iron_hollow_shaft_2: {
        puzzles: [{ type: 'runes', count: 4, reward: ['heart_crystal', 'silver_ore', 'soul_gem_mana'] }],   // (2026-12-02, TODO §10: a puzzle)
        id: 'iron_hollow_shaft_2', name: 'The Deep Shaft — the deep gallery', seed: 7202, level: 25, size: 38, rooms: 9, theme: 'mine',
        enemies: { kinds: ['blind_stalker', 'cave_bat', 'crag_fiend', 'void_stalker', 'giant_spider', 'giant_spider', 'crystal_golem', 'void_crawler'], per: [2, 3] },
        boss: { kind: 'deep_horror', name: 'The Thing in the Deep' },
        chests: ['silver_ore', 'silver_ore', 'heart_crystal', 'health_potion', 'soul_gem_mana', 'steel_gauntlets', 'mail_coif', 'ancient_scroll'],
        chestRooms: 3,
        exit: { to: 'iron_hollow_shaft_1', spawn: 'from_below', label: 'Back up to the old workings' },
    },
    // The Inferno Labyrinth's halls (lore DB: Inferno Labyrinth — magma rivers, a gate of flame that calls you by
    // your given name, the obsidian golem trial, Magma-Eaters and Cinder-Souls). Through the gate of flame; out the
    // far side by the crucible. The Pyre-Lord himself waits for the campaign.
    inferno_halls: {
        puzzles: [{ type: 'runes', count: 5, reward: ['heart_crystal', 'ember_stone', 'soul_gem_mana'] }],   // (2026-12-02, TODO §10: a puzzle)
        id: 'inferno_halls', name: 'The Inferno Labyrinth — the halls', seed: 6606, level: 42, story: true, size: 33, rooms: 6, layout: 'maze', theme: 'inferno',
        enemies: { kinds: ['lava_elemental', 'ember_imp', 'ember_imp', 'ash_crawler', 'forge_daemon'], per: [1, 2] },
        boss: { kind: 'stone_golem', name: 'The Obsidian Warden' },
        chests: ['ember_stone', 'ember_stone', 'health_potion', 'mana_potion', 'soul_gem_mana', 'heart_crystal'],
        exit: { to: 'inferno_labyrinth', spawn: 'from_halls_gate', label: 'Back out through the gate of flame' },
        down: { to: 'inferno_labyrinth', spawn: 'from_halls', label: 'Out of the halls — the way to the crucible' },
    },
    // The Keepers' Vaults under the Ruins of Eldoria (lore DB: Ruins of Eldoria — a graveyard of the golden age, the
    // ruins of a vigil where keepers stood so long their standing became architecture). Game-only (origin: game).
    ruins_vaults: {
        puzzles: [{ type: 'levers', count: 3 }, { type: 'runes', count: 4, reward: ['ancient_scroll', 'soul_gem_mana', 'heart_crystal'] }],   // (2026-12-02, TODO §10: a puzzle)
        id: 'ruins_vaults', name: "The Keepers' Vaults", seed: 8808, level: 45, size: 34, rooms: 9, theme: 'crypt',
        enemies: { kinds: ['grave_wraith', 'grave_wraith', 'cursed_knight', 'arcane_sentinel', 'skeleton_archer', 'runic_turret', 'mirror_shade'], per: [1, 3] },
        boss: { kind: 'cursed_knight', name: 'The Hollow Keeper' },
        chests: ['spectral_dust', 'ancient_scroll', 'health_potion', 'mana_potion', 'soul_gem_mana', 'gold_circlet', 'great_helm'],
        chestRooms: 3,
        exit: { to: 'ruins_of_eldoria', spawn: 'from_vaults_gate', label: "Up to the keepers' way" },
        down: { to: 'ruins_of_eldoria', spawn: 'from_vaults', label: 'Up the far stair — beside the Heartstone Chamber' },
    },
    // The Sanguine Vaults (album Crimson Covenant: "a subterranean metropolis… the central headquarters and energy bank
    // of the Crimson Covenant", built ~220 BGD; world_lore: its frequency dips close to Nythoria). In 501 AGD: sealed
    // and long emptied of its masters — what is left are the halls where the tithes were taken, the cisterns where the
    // souls were banked, and what the bank never paid out. Game-only contents (origin: game) — names descriptive until
    // the canon check. Behind the blood-red door of the gatehouse, opened by reading its seal with Aether Sight.
    sanguine_vaults_1: {
        puzzles: [{ type: 'levers', count: 2 }],   // (2026-12-02, TODO §10: a puzzle)
        id: 'sanguine_vaults_1', name: 'The Sanguine Vaults — the tithe halls', seed: 2201, level: 30, size: 36, rooms: 9, theme: 'sanguine',
        enemies: { kinds: ['grave_wraith', 'grave_wraith', 'cave_bat', 'blind_stalker', 'plague_rat', 'skeleton_archer', 'soul_eater'], per: [2, 3] },
        boss: { kind: 'cursed_knight', name: 'The Tithe-Keeper' },
        chests: ['spectral_dust', 'spectral_dust', 'health_potion', 'mana_potion', 'soul_gem_mana', 'ancient_scroll', 'gold_circlet'],
        chestRooms: 3,
        exit: { to: 'eldoria', spawn: 'sanguine_vaults', label: 'Up the stair — the gatehouse' },
        down: { to: 'sanguine_vaults_2', label: 'Down to the soul-cisterns' },
    },
    sanguine_vaults_2: {
        puzzles: [{ type: 'runes', count: 5, reward: ['soul_gem_mana', 'spectral_dust', 'heart_crystal'] }],   // (2026-12-02, TODO §10: a puzzle)
        id: 'sanguine_vaults_2', name: 'The Sanguine Vaults — the soul-cisterns', seed: 2202, level: 33, size: 38, rooms: 9, layout: 'maze', theme: 'sanguine',
        enemies: { kinds: ['grave_wraith', 'grave_wraith', 'deep_horror', 'blind_stalker', 'arcane_sentinel', 'soul_eater', 'void_spawn'], per: [2, 3] },
        boss: { kind: 'deep_horror', name: 'What Drinks in the Cisterns' },
        chests: ['soul_gem_mana', 'soul_gem_mana', 'heart_crystal', 'spectral_dust', 'ancient_scroll', 'health_potion', 'mana_potion'],
        chestRooms: 3,
        exit: { to: 'sanguine_vaults_1', spawn: 'from_below', label: 'Back up to the tithe halls' },
    },
};
