// Spells learned through Resonance — attunement with elemental mana via lived experience.
// Tier names follow the College of Thaloria's classification used across Eldoria.
// Targeting types: 'targeted_aoe' | 'targeted_directional' | 'self' | null (passive)
// baseDmg: [base, perSpellLevel, perINT] — GameScene computes: base + perSpellLevel*lvl + perINT*INT
// applyStatus: { id, chance, duration } — chance 0–1
// learnFrom: 'resonance'|'scroll'|'tome'|'npc'|'quest'|'chest'|'market'|'runestone'

export const TIER_NAMES = ['Novice', 'Apprentice', 'Adept'];

// Status durations grow with spell mastery: Novice ×1, Apprentice ×1.25, Adept ×1.5.
export const TIER_DURATION_MULT = [1, 1.25, 1.5];

// A spell's area size at a tier: its radius, or its range for spells without one.
export function spellRadius(spell, level) {
    const i = Math.max(1, level || 1) - 1;
    return (spell?.radius ?? spell?.range)?.[i];
}

// A spell's applyStatus with its duration scaled to the caster's spell level
// (permanent statuses, duration < 0, stay permanent).
export function scaledStatus(spell, level) {
    const st = spell?.applyStatus;
    if (!st) return null;
    if (st.duration == null || st.duration < 0) return st;
    return { ...st, duration: Math.round(st.duration * (TIER_DURATION_MULT[(level || 1) - 1] ?? 1)) };
}

// The game's spell damage: base + per-tier + INT scaling, times a multiplier
// (weapon amplifier, Arcane Mastery, blessed/cursed), floored.
export function spellDamageAt(spell, level, int, mult = 1) {
    let base = 10;
    if (spell?.baseDmg) {
        const [b, perLv, perInt] = spell.baseDmg;
        base = b + perLv * (Math.max(1, level) - 1) + perInt * int;
    }
    return Math.floor(base * mult);
}

// One line of real numbers for the Spellbook.
export function spellTooltip(spell, level, int, mult = 1) {
    const i = Math.max(1, level) - 1;
    const parts = [];
    if (spell.baseDmg && spell.baseDmg.some(v => v > 0)) parts.push(`Dmg ${spellDamageAt(spell, level, int, mult)}`);
    const st = scaledStatus(spell, level);
    if (st) {
        const label = st.id[0].toUpperCase() + st.id.slice(1).replace(/_/g, ' ');
        const chance = (st.chance ?? 1) < 1 ? ` ${Math.round(st.chance * 100)}%` : '';
        const dur = st.duration == null ? '' : st.duration < 0 ? ' (until broken)' : ` ${Math.round(st.duration / 1000)}s`;
        parts.push(`${label}${chance}${dur}`);
    }
    if (spell.cooldown) parts.push(`CD ${+(spell.cooldown[i] / 1000).toFixed(1)}s`);
    if (spell.range) parts.push(`Range ${spell.range[i]}`);
    if (spell.radius) parts.push(`Area ${spell.radius[i]}`);
    return parts.join(' · ');
}

export const RESONANCE_ELEMENTS = ['fire', 'arcane', 'lightning', 'shadow', 'earth', 'ice', 'nature', 'wind', 'water'];

export const SPELLS = {

    // ── ARCANE ───────────────────────────────────────────────────────────────

    mana_dart: {
        id: 'mana_dart',
        name: 'Mana Dart',
        element: 'arcane',
        targetingType: 'targeted_directional',
        lore: 'The first spell Eldrin ever truly understood. Pure arcane force, shaped to a point. Frugal with mana, precise in execution. Those who master it cast without thought — the mana simply moves, because the caster has become the spell.',
        passive: false,
        baseDmg:   [8, 4, 0.6],
        manaCost:  [10, 8, 6],
        cooldown:  [1100, 900, 700],
        range:     [160, 180, 200],
        learnFrom: ['resonance'],
        discoverCondition:  { element: 'arcane', threshold: 8 },
        masteryThresholds:  [22, 48],
    },

    triple_dart: {
        id: 'triple_dart',
        name: 'Triple Dart',
        element: 'arcane',
        targetingType: 'targeted_directional',
        lore: "Firing three darts at once is not harder than firing one — it is a different understanding of intent. Eldrin learned this from a mage who drew a fork in the air before her and said: 'You are not splitting the spell. You are completing a shape.'",
        passive: false,
        baseDmg:   [5, 3, 0.4],
        manaCost:  [18, 15, 12],
        cooldown:  [1800, 1500, 1200],
        range:     [150, 170, 190],
        projectileCount: 3,
        learnFrom: ['scroll', 'chest', 'market'],
        discoverCondition: null,
        masteryThresholds: [30, 62],
    },

    seeker_dart: {
        id: 'seeker_dart',
        name: 'Seeker Dart',
        element: 'arcane',
        targetingType: 'targeted_directional',
        lore: "Conventional darts travel straight. This one carries a whisper of intent — it curves, slightly, toward warmth. A College of Thaloria invention, banned in tournament play after the third consecutive victory by blind students.",
        passive: false,
        baseDmg:   [10, 5, 0.7],
        manaCost:  [14, 11, 8],
        cooldown:  [1400, 1100, 850],
        range:     [200, 230, 260],
        learnFrom: ['tome', 'npc'],
        discoverCondition: null,
        masteryThresholds: [40, 75],
    },

    needle_volley: {
        id: 'needle_volley',
        name: 'Needle Volley',
        element: 'arcane',
        targetingType: 'targeted_directional',
        lore: "Five needles. No flourish, no incantation after the first exhale. Eldrin found it in a river-town compendium under the heading 'For Those Who Simply Need the Enemy to Stop.'",
        passive: false,
        baseDmg:   [3, 2, 0.25],
        manaCost:  [22, 18, 14],
        cooldown:  [2500, 2000, 1600],
        range:     [140, 160, 180],
        projectileCount: 5,
        learnFrom: ['scroll', 'chest'],
        discoverCondition: { element: 'arcane', threshold: 30 },
        masteryThresholds: [50, 90],
    },

    phantom_dart: {
        id: 'phantom_dart',
        name: 'Phantom Dart',
        element: 'arcane',
        targetingType: 'targeted_directional',
        lore: 'It passes through the first target. It passes through the second. Some say it continues forever. Eldrin believes it simply finds no one worth stopping for.',
        passive: false,
        baseDmg:   [12, 6, 0.8],
        manaCost:  [16, 13, 10],
        cooldown:  [2000, 1600, 1200],
        range:     [220, 250, 280],
        piercing:  true,
        learnFrom: ['tome', 'quest'],
        discoverCondition: { element: 'arcane', threshold: 42 },
        masteryThresholds: [60, 100],
    },

    luminance: {
        id: 'luminance',
        name: 'Luminance',
        element: 'arcane',
        targetingType: 'targeted_aoe',
        lore: "A bright light, sustained. In caves it is practical. Against shadow-attuned enemies it is disorienting — they feel the arcane light as something personal. Eldrin uses it in dark places and in conversations he wants to end.",
        passive: false,
        baseDmg:   [5, 2, 0.3],
        applyStatus: { id: 'silenced', chance: 0.4, duration: 5000 },
        manaCost:  [14, 11, 8],
        cooldown:  [4000, 3200, 2500],
        range:     [160, 180, 200],   // cast distance
        radius:    [100, 120, 140],   // area size
        learnFrom: ['tome', 'scroll', 'market'],
        discoverCondition: { element: 'arcane', threshold: 20 },
        masteryThresholds: [36, 68],
    },

    phantom_script: {
        id: 'phantom_script',
        name: 'Phantom Script',
        element: 'arcane',
        targetingType: 'targeted_aoe',
        lore: "A rune, inscribed in light, that exists for a few seconds then releases itself as a wave of arcane force. Eldrin uses it as a delaying tool. He also finds something satisfying about leaving a trap made of words.",
        passive: false,
        baseDmg:   [20, 9, 1.1],
        manaCost:  [18, 14, 10],
        cooldown:  [8000, 6400, 5000],
        range:     [160, 180, 200],   // cast distance
        radius:    [120, 140, 165],   // area size
        learnFrom: ['scroll', 'quest', 'chest'],
        discoverCondition: { element: 'arcane', threshold: 35 },
        masteryThresholds: [55, 95],
    },

    benediction: {
        id: 'benediction',
        name: 'Benediction',
        element: 'arcane',
        targetingType: 'self',
        lore: "An academic ritual formalized into a single cast. The mana aligns favorably. Eldrin treats it as a recalibration — not a plea, not a prayer. The mana responds the same way regardless. He prefers spells that do not require sincerity.",
        passive: false,
        applyStatus: { id: 'blessed', chance: 1.0, duration: 45000 },
        manaCost:  [25, 20, 15],
        cooldown:  [10000, 8000, 6200],
        learnFrom: ['npc', 'tome'],
        discoverCondition: { element: 'arcane', threshold: 25 },
        masteryThresholds: [42, 78],
    },

    cleanse: {
        id: 'cleanse',
        name: 'Cleanse',
        element: 'arcane',
        targetingType: 'self',
        lore: "Strips away attached mana structures from the self. Removes burns, cold, poison, curses — whatever has been externally imposed on the mana body. Painful to cast on oneself. Eldrin describes it as 'having your mana combed very quickly and from the wrong direction.'",
        passive: false,
        manaCost:  [20, 16, 12],
        cooldown:  [5000, 4000, 3000],
        learnFrom: ['npc', 'tome', 'quest'],
        discoverCondition: null,
        masteryThresholds: [30, 60],
    },

    aetheric_ward: {
        id: 'aetheric_ward',
        name: 'Aetheric Ward',
        element: 'arcane',
        targetingType: 'self',
        lore: "A standing field of defensive mana. Permanent until broken by sufficient force. Eldrin considers this the most mature spell he knows — not because it is complicated, but because it requires remembering that the goal is not to win, but to continue.",
        passive: false,
        applyStatus: { id: 'warded', chance: 1.0, duration: -1 },
        manaCost:  [30, 24, 18],
        cooldown:  [15000, 12000, 9000],
        learnFrom: ['tome', 'quest', 'npc'],
        discoverCondition: { element: 'arcane', threshold: 50 },
        masteryThresholds: [72, 118],
    },

    aetheric_inscription: {
        id: 'aetheric_inscription',
        name: 'Aetheric Inscription',
        element: 'arcane',
        targetingType: 'targeted_aoe',
        lore: "Eldrin's signature. No mage casts exactly alike — the Inscription takes the shape of the caster's mana fingerprint, becoming something no one else can replicate. His traces itself into a recursive spiral. Every time. No matter what he intends.",
        passive: false,
        baseDmg:   [28, 12, 1.5],
        manaCost:  [35, 28, 22],
        cooldown:  [4500, 3500, 2600],
        range:     [160, 180, 200],   // cast distance
        radius:    [120, 140, 165],   // area size
        learnFrom: ['quest', 'npc'],
        discoverCondition: { element: 'arcane', threshold: 60 },
        masteryThresholds: [70, 120],
    },

    // ── FIRE ─────────────────────────────────────────────────────────────────

    fireball: {
        id: 'fireball',
        name: 'Fireball',
        element: 'fire',
        targetingType: 'targeted_aoe',
        lore: "The first spell every fire-minded student learns and the last one they stop using. A knot of flame mana thrown at a point, where it stops being a knot. Eldrin calls it unsubtle. He also keeps it bound to a slot at all times.",
        passive: false,
        baseDmg:   [20, 8, 1.0],
        applyStatus: { id: 'burning', chance: 0.6, duration: 8000 },
        manaCost:  [14, 12, 10],
        cooldown:  [1600, 1300, 1000],
        range:     [200, 220, 240],   // how far it can be thrown
        radius:    [40, 48, 56],      // blast radius where it lands
        projectileSpeed: 420,         // px/s — damage lands on impact
        learnFrom: ['scroll', 'market', 'npc'],
        discoverCondition: { element: 'fire', threshold: 3 },
        masteryThresholds: [16, 36],
    },

    fire_nova: {
        id: 'fire_nova',
        name: 'Fire Nova',
        element: 'fire',
        targetingType: 'targeted_aoe',
        lore: 'An eruption of compressed fire mana, released outward in a ring. Academic mages call it reckless. Eldrin spent years learning to compress the blast — to make it do exactly as much as he intends, no more.',
        passive: false,
        baseDmg:   [14, 7, 0.9],
        applyStatus: { id: 'burning', chance: 0.35, duration: 10000 },
        manaCost:  [20, 18, 15],
        cooldown:  [2500, 2100, 1700],
        range:     [160, 180, 200],   // cast distance
        radius:    [80, 90, 105],   // area size
        learnFrom: ['resonance'],
        discoverCondition:  { element: 'fire', threshold: 5 },
        masteryThresholds:  [18, 40],
    },

    ember_bloom: {
        id: 'ember_bloom',
        name: 'Ember Bloom',
        element: 'fire',
        targetingType: 'targeted_aoe',
        lore: "In Eldoria's south, a flower blooms once a year in wildfire season, its petals igniting on contact with air. Eldrin took the shape, not the temperature. The resulting spell is beautiful in a way that makes witnesses unsettled.",
        passive: false,
        baseDmg:   [4, 2, 0.3],
        applyStatus: { id: 'burning', chance: 0.8, duration: 12000 },
        manaCost:  [12, 10, 8],
        cooldown:  [3500, 2800, 2200],
        range:     [160, 180, 200],   // cast distance
        radius:    [90, 105, 120],   // area size
        learnFrom: ['npc', 'market', 'chest'],
        discoverCondition: { element: 'fire', threshold: 20 },
        masteryThresholds: [38, 72],
    },

    flame_lance: {
        id: 'flame_lance',
        name: 'Flame Lance',
        element: 'fire',
        targetingType: 'targeted_directional',
        lore: "A narrow, concentrated lance of fire mana. Not elegant — the technique was invented by a Graywatch siege engineer to punch holes in supply wagons at range. It works just as well on everything else.",
        passive: false,
        baseDmg:   [22, 10, 1.1],
        applyStatus: { id: 'burning', chance: 0.5, duration: 8000 },
        manaCost:  [24, 20, 16],
        cooldown:  [2000, 1600, 1200],
        range:     [180, 200, 225],
        learnFrom: ['tome', 'scroll'],
        discoverCondition: { element: 'fire', threshold: 35 },
        masteryThresholds: [55, 95],
    },

    warmth_aura: {
        id: 'warmth_aura',
        name: 'Warmth Aura',
        element: 'fire',
        targetingType: 'self',
        lore: "A gentle warmth — not the burning, not the nova, but the kind of fire that lives in a hearth and does not want to consume anything. Removes cold. Prevents freezing briefly. Eldrin cast it first by accident, trying to light a campfire without a flint. He has not told anyone this.",
        passive: false,
        applyStatus: { id: 'regen', chance: 1.0, duration: 15000 },
        manaCost:  [15, 12, 9],
        cooldown:  [7000, 5600, 4200],
        learnFrom: ['npc', 'scroll'],
        discoverCondition: { element: 'fire', threshold: 12 },
        masteryThresholds: [28, 55],
    },

    // ── LIGHTNING ─────────────────────────────────────────────────────────────

    arc_bolt: {
        id: 'arc_bolt',
        name: 'Arc Bolt',
        element: 'lightning',
        targetingType: 'targeted_directional',
        lore: 'Wisps carry electrical mana in their cores. Eldrin did not learn Arc Bolt from a tome — he absorbed it from years of surviving their strikes. The mana remembers what the body experienced. It chains because wisps always travel in groups.',
        passive: false,
        baseDmg:   [16, 8, 1.0],
        applyStatus: { id: 'shocked', chance: 0.25, duration: 3000 },
        manaCost:  [18, 15, 12],
        cooldown:  [1800, 1500, 1200],
        range:     [130, 150, 170],
        learnFrom: ['resonance'],
        discoverCondition:  { element: 'lightning', threshold: 12 },
        masteryThresholds:  [28, 55],
    },

    thunder_clap: {
        id: 'thunder_clap',
        name: 'Thunder Clap',
        element: 'lightning',
        targetingType: 'targeted_aoe',
        lore: "The sound arrives before you expect it. The shock arrives before the sound. A short-range burst — not for distance mages — but Eldrin learned that some problems require being very close and very loud.",
        passive: false,
        baseDmg:   [10, 5, 0.7],
        applyStatus: { id: 'shocked', chance: 0.6, duration: 3000 },
        manaCost:  [20, 16, 12],
        cooldown:  [3000, 2400, 1800],
        range:     [160, 180, 200],   // cast distance
        radius:    [60, 75, 90],   // area size
        learnFrom: ['scroll', 'chest', 'market'],
        discoverCondition: { element: 'lightning', threshold: 25 },
        masteryThresholds: [45, 80],
    },

    lightning_lance: {
        id: 'lightning_lance',
        name: 'Lightning Lance',
        element: 'lightning',
        targetingType: 'targeted_directional',
        lore: "Not a bolt. A continuous stream of electricity held in a single direction for as long as Eldrin's concentration holds. He found the technique in a banned text from the College of Thaloria. The ban was about the noise, not the danger.",
        passive: false,
        baseDmg:   [30, 14, 1.4],
        applyStatus: { id: 'shocked', chance: 0.4, duration: 3000 },
        manaCost:  [32, 26, 20],
        cooldown:  [5000, 4000, 3000],
        range:     [210, 240, 270],
        learnFrom: ['tome', 'quest'],
        discoverCondition: { element: 'lightning', threshold: 45 },
        masteryThresholds: [65, 110],
    },

    // ── SHADOW ────────────────────────────────────────────────────────────────

    shadow_veil: {
        id: 'shadow_veil',
        name: 'Shadow Veil',
        element: 'shadow',
        targetingType: 'self',
        lore: "A shadow-creature's touch on the winter road left a residue in Eldrin's mana pathways. Rather than purge it, he studied it for three days. Shadow mana does not hide you — it makes you briefly become less real. The difference matters.",
        passive: false,
        manaCost:  [22, 18, 14],
        cooldown:  [5000, 4200, 3200],
        duration:  [1600, 2400, 3500],
        learnFrom: ['resonance'],
        discoverCondition:  { element: 'shadow', threshold: 15 },
        masteryThresholds:  [35, 65],
    },

    void_pulse: {
        id: 'void_pulse',
        name: 'Void Pulse',
        element: 'shadow',
        targetingType: 'targeted_aoe',
        lore: "Shadow mana, compressed and released. It does not burn. It does not freeze. It leaves a resonance — the sensation of being seen by something that should not exist. Enemies that survive it seem distracted afterward.",
        passive: false,
        baseDmg:   [12, 6, 0.8],
        applyStatus: { id: 'void_tainted', chance: 0.45, duration: 20000 },
        manaCost:  [20, 16, 12],
        cooldown:  [3200, 2600, 2000],
        range:     [160, 180, 200],   // cast distance
        radius:    [70, 85, 100],   // area size
        learnFrom: ['scroll', 'npc', 'chest'],
        discoverCondition: { element: 'shadow', threshold: 28 },
        masteryThresholds: [48, 85],
    },

    hush: {
        id: 'hush',
        name: 'Hush',
        element: 'shadow',
        targetingType: 'targeted_aoe',
        lore: "Silence, enforced. Not physical silence — the mana kind. Casters in range find the shape of their spells will not hold. The ambient mana simply does not cooperate. Eldrin considers it one of his more courteous aggressive spells.",
        passive: false,
        baseDmg:   [0, 0, 0],
        applyStatus: { id: 'hushed', chance: 0.8, duration: 12000 },
        manaCost:  [18, 14, 10],
        cooldown:  [6000, 4800, 3800],
        range:     [160, 180, 200],   // cast distance
        radius:    [80, 95, 112],   // area size
        learnFrom: ['scroll', 'npc', 'tome'],
        discoverCondition: { element: 'shadow', threshold: 20 },
        masteryThresholds: [38, 72],
    },

    eclipse_mark: {
        id: 'eclipse_mark',
        name: 'Eclipse Mark',
        element: 'shadow',
        targetingType: 'targeted_directional',
        lore: "A sigil inscribed upon an enemy in shadow mana. It does not hurt them. The next blow does. Eldrin found this technique in a Graywatch assassin's notes — repurposed for someone who believes in giving warning, then not.",
        passive: false,
        baseDmg:   [0, 0, 0],
        applyStatus: { id: 'marked', chance: 1.0, duration: 4000 },
        manaCost:  [12, 10, 8],
        cooldown:  [2800, 2200, 1700],
        range:     [150, 170, 190],
        learnFrom: ['scroll', 'quest'],
        discoverCondition: { element: 'shadow', threshold: 38 },
        masteryThresholds: [55, 95],
    },

    // ── EARTH ─────────────────────────────────────────────────────────────────

    stone_skin: {
        id: 'stone_skin',
        name: 'Stone Skin',
        element: 'earth',
        targetingType: null,
        lore: "The treants of Eldoria do not resist force — they simply grow, over centuries, into something that does not care about force. Eldrin's earth attunement did not come from study. It came from watching how long they live, and why.",
        passive: true,
        damageReduction: [0.08, 0.14, 0.20],
        learnFrom: ['resonance'],
        discoverCondition:  { element: 'earth', threshold: 10 },
        masteryThresholds:  [26, 52],
    },

    earth_pillar: {
        id: 'earth_pillar',
        name: 'Earth Pillar',
        element: 'earth',
        targetingType: 'targeted_aoe',
        lore: "Stone remembers what it once was — compressed, buried, waiting to rise. Cast it beneath your feet and the ground lifts you to what was once unreachable. Cast it ahead and enemies learn what it means to be reminded of gravity.",
        passive: false,
        baseDmg:   [18, 9, 0.8],
        manaCost:  [16, 13, 10],
        cooldown:  [2200, 1800, 1400],
        range:     [160, 180, 200],   // cast distance
        radius:    [70, 85, 100],   // area size
        learnFrom: ['resonance'],
        discoverCondition:  { element: 'earth', threshold: 18 },
        masteryThresholds:  [38, 70],
    },

    quagmire: {
        id: 'quagmire',
        name: 'Quagmire',
        element: 'earth',
        targetingType: 'targeted_aoe',
        lore: "The earth does not fight — it holds. This understanding came to Eldrin not through training, but from watching storm water pull a dry riverbed flat. The water did not overcome the mud. The mud simply forgot how to let go.",
        passive: false,
        baseDmg:   [4, 2, 0.3],
        applyStatus: { id: 'entangled', chance: 0.7, duration: 4000 },
        manaCost:  [24, 20, 16],
        cooldown:  [4000, 3200, 2500],
        range:     [160, 180, 200],   // cast distance
        radius:    [55, 70, 88],   // area size
        duration:  [3000, 4500, 6000],
        learnFrom: ['resonance'],
        discoverCondition:  { element: 'earth', threshold: 28 },
        masteryThresholds:  [50, 85],
    },

    rubble_spray: {
        id: 'rubble_spray',
        name: 'Rubble Spray',
        element: 'earth',
        targetingType: 'targeted_directional',
        lore: "A cone of stone fragments — not precision magic. Effective at clearing a path, discouraging clustering, and reminding enemies that the ground is not their ally. The miners of Iron Hollow developed the technique. Mages adopted it without asking.",
        passive: false,
        baseDmg:   [6, 3, 0.4],
        applyStatus: { id: 'dirty', chance: 0.6, duration: -1 },
        manaCost:  [15, 12, 9],
        cooldown:  [2000, 1600, 1200],
        range:     [90, 105, 120],
        learnFrom: ['scroll', 'runestone'],
        discoverCondition: { element: 'earth', threshold: 15 },
        masteryThresholds: [32, 60],
    },

    mud_wall: {
        id: 'mud_wall',
        name: 'Mud Wall',
        element: 'earth',
        targetingType: 'targeted_aoe',
        lore: "Raises a wall of compressed earth and water at the target point. It does not stop determined enemies — it slows them, covers them in mud, and makes them reconsider their trajectory. Eldrin values the psychological component.",
        passive: false,
        baseDmg:   [6, 3, 0.3],
        applyStatus: { id: 'dirty', chance: 0.9, duration: -1 },
        manaCost:  [22, 18, 14],
        cooldown:  [5000, 4000, 3200],
        range:     [160, 180, 200],   // cast distance
        radius:    [80, 95, 110],   // area size
        duration:  [4000, 6000, 8000],
        learnFrom: ['scroll', 'npc', 'chest'],
        discoverCondition: { element: 'earth', threshold: 34 },
        masteryThresholds: [56, 92],
    },

    mud_trap: {
        id: 'mud_trap',
        name: 'Mud Trap',
        element: 'earth',
        targetingType: 'targeted_aoe',
        lore: "Place it and walk away. When the next living thing steps on it, the ground collapses inward, coats them thoroughly, and refuses to release them. Eldrin prefers traps that do not require his attention.",
        passive: false,
        baseDmg:   [8, 4, 0.5],
        applyStatus: { id: 'entangled', chance: 0.85, duration: 5000 },
        manaCost:  [18, 14, 10],
        cooldown:  [6000, 5000, 4000],
        range:     [160, 180, 200],   // cast distance
        radius:    [100, 115, 130],   // area size
        learnFrom: ['scroll', 'chest', 'market'],
        discoverCondition: { element: 'earth', threshold: 22 },
        masteryThresholds: [42, 76],
    },

    stone_cannon: {
        id: 'stone_cannon',
        name: 'Stone Cannon',
        element: 'earth',
        targetingType: 'targeted_directional',
        lore: "A boulder, compressed to the size of a fist, launched at speed that makes it briefly glow from friction. The College of Thaloria includes it in textbooks as an example of 'disproportionate elegance.' Eldrin includes it as his preferred answer to heavily-armored enemies.",
        passive: false,
        baseDmg:   [32, 14, 1.2],
        manaCost:  [28, 23, 18],
        cooldown:  [3500, 2800, 2200],
        range:     [160, 185, 210],
        learnFrom: ['tome', 'scroll', 'market'],
        discoverCondition: { element: 'earth', threshold: 40 },
        masteryThresholds: [62, 105],
    },

    tremor: {
        id: 'tremor',
        name: 'Tremor',
        element: 'earth',
        targetingType: 'targeted_aoe',
        lore: "The ground shifts. Everyone nearby finds their footing briefly unreliable. Eldrin uses it sparingly — not from restraint, but because he has been knocked over by his own spell twice, and plans to learn from that.",
        passive: false,
        baseDmg:   [10, 5, 0.6],
        applyStatus: { id: 'entangled', chance: 0.5, duration: 3500 },
        manaCost:  [30, 24, 18],
        cooldown:  [7000, 5600, 4200],
        range:     [160, 180, 200],   // cast distance
        radius:    [50, 65, 80],   // area size
        learnFrom: ['tome', 'quest'],
        discoverCondition: { element: 'earth', threshold: 50 },
        masteryThresholds: [75, 125],
    },

    // ── ICE / WATER ───────────────────────────────────────────────────────────

    frost_shard: {
        id: 'frost_shard',
        name: 'Frost Shard',
        element: 'ice',
        targetingType: 'targeted_directional',
        lore: "Ice mana compressed to a single crystal, launched with velocity. It does not melt in flight — it gets colder. Contact leaves the cold sensation long after the shard has shattered. This is not a side effect. This is the point.",
        passive: false,
        baseDmg:   [14, 7, 0.9],
        applyStatus: { id: 'cold', chance: 0.6, duration: 15000 },
        manaCost:  [16, 13, 10],
        cooldown:  [1600, 1300, 1000],
        range:     [150, 170, 195],
        learnFrom: ['scroll', 'market', 'chest'],
        discoverCondition: { element: 'ice', threshold: 8 },
        masteryThresholds: [22, 45],
    },

    water_conjure: {
        id: 'water_conjure',
        name: 'Water Conjure',
        element: 'water',
        targetingType: 'targeted_aoe',
        lore: "Draws moisture from ambient mana and releases it as a wave of cold water. Does no damage. Extinguishes fire. Soaks everything in range. Eldrin used it first to put out his campfire. He now considers it one of his most tactically interesting spells.",
        passive: false,
        baseDmg:   [0, 0, 0],
        applyStatus: { id: 'wet', chance: 1.0, duration: 25000 },
        manaCost:  [14, 11, 8],
        cooldown:  [4000, 3200, 2500],
        range:     [160, 180, 200],   // cast distance
        radius:    [80, 95, 110],   // area size
        learnFrom: ['scroll', 'market', 'npc'],
        discoverCondition: { element: 'water', threshold: 8 },
        masteryThresholds: [24, 50],
    },

    frostbite: {
        id: 'frostbite',
        name: 'Frostbite',
        element: 'ice',
        targetingType: 'targeted_aoe',
        lore: "An area of cold mana, sustained long enough for flesh to begin to lose sensation. Cold enemies move slower. Enemies already cold find the cold becomes something else entirely. Eldrin considers this his most efficient spell per mana.",
        passive: false,
        baseDmg:   [8, 4, 0.5],
        applyStatus: { id: 'cold', chance: 0.9, duration: 20000 },
        manaCost:  [20, 16, 12],
        cooldown:  [3200, 2600, 2000],
        range:     [160, 180, 200],   // cast distance
        radius:    [80, 95, 110],   // area size
        learnFrom: ['scroll', 'npc', 'tome'],
        discoverCondition: { element: 'ice', threshold: 18 },
        masteryThresholds: [35, 68],
    },

    water_blade: {
        id: 'water_blade',
        name: 'Water Blade',
        element: 'water',
        targetingType: 'targeted_directional',
        lore: "A thin, pressurized blade of water — the same principle used in Iron Hollow's quarrying equipment, reduced to a shape a single mage can manage. It cuts. It soaks. The second fact is relevant against lightning.",
        passive: false,
        baseDmg:   [26, 11, 1.0],
        applyStatus: { id: 'wet', chance: 1.0, duration: 20000 },
        manaCost:  [22, 18, 14],
        cooldown:  [2200, 1800, 1400],
        range:     [180, 205, 230],
        learnFrom: ['scroll', 'npc'],
        discoverCondition: { element: 'water', threshold: 24 },
        masteryThresholds: [44, 78],
    },

    blizzard_shard: {
        id: 'blizzard_shard',
        name: 'Blizzard Shard',
        element: 'ice',
        targetingType: 'targeted_aoe',
        lore: "Seven shards at once, arranged by mana geometry rather than aim. Each finds a slightly different path. Against a group, this is devastating. Against one target, it is personal.",
        passive: false,
        baseDmg:   [7, 4, 0.6],
        applyStatus: { id: 'cold', chance: 0.55, duration: 15000 },
        manaCost:  [28, 22, 16],
        cooldown:  [4500, 3600, 2800],
        range:     [160, 180, 200],   // cast distance
        radius:    [85, 100, 118],   // area size
        projectileCount: 7,
        learnFrom: ['tome', 'quest', 'chest'],
        discoverCondition: { element: 'ice', threshold: 35 },
        masteryThresholds: [55, 95],
    },

    // ── NATURE ────────────────────────────────────────────────────────────────

    vine_grasp: {
        id: 'vine_grasp',
        name: 'Vine Grasp',
        element: 'nature',
        targetingType: 'targeted_aoe',
        lore: "In the old forests of Whisper-Wood, the roots move toward warmth. This is not a metaphor. Eldrin spent three days in one place learning to ask them, rather than command. They respond better to requests.",
        passive: false,
        baseDmg:   [6, 3, 0.3],
        applyStatus: { id: 'entangled', chance: 0.85, duration: 5000 },
        manaCost:  [18, 14, 10],
        cooldown:  [3800, 3000, 2400],
        range:     [160, 180, 200],   // cast distance
        radius:    [75, 90, 108],   // area size
        learnFrom: ['scroll', 'npc', 'runestone'],
        discoverCondition: { element: 'nature', threshold: 8 },
        masteryThresholds: [20, 42],
    },

    petal_storm: {
        id: 'petal_storm',
        name: 'Petal Storm',
        element: 'nature',
        targetingType: 'targeted_aoe',
        lore: "It is beautiful. Genuinely, arrestingly beautiful — a vortex of flower petals made of condensed nature mana, swirling for several seconds. The damage is negligible. The effect on morale, both allied and enemy, is not. Eldrin learned it from a grandmother in Duskmeet who claimed she invented it to stop arguments.",
        passive: false,
        baseDmg:   [1, 0, 0.1],
        manaCost:  [8, 6, 4],
        cooldown:  [6000, 5000, 4000],
        range:     [160, 180, 200],   // cast distance
        radius:    [100, 115, 130],   // area size
        learnFrom: ['npc', 'scroll'],
        discoverCondition: null,
        masteryThresholds: [18, 38],
    },

    acid_splash: {
        id: 'acid_splash',
        name: 'Acid Splash',
        element: 'nature',
        targetingType: 'targeted_aoe',
        lore: "Nature produces toxins for reasons nature does not explain. Eldrin catalogued forty-three plant-based acids before he understood how to synthesize one from mana. The result is less elegant than the originals, but it works at range.",
        passive: false,
        baseDmg:   [8, 4, 0.5],
        applyStatus: { id: 'poison', chance: 0.7, duration: 15000 },
        manaCost:  [16, 13, 10],
        cooldown:  [2600, 2100, 1700],
        range:     [160, 180, 200],   // cast distance
        radius:    [80, 95, 112],   // area size
        learnFrom: ['scroll', 'chest', 'market'],
        discoverCondition: { element: 'nature', threshold: 15 },
        masteryThresholds: [30, 58],
    },

    vessel_mend: {
        id: 'vessel_mend',
        name: 'Vessel Mend',
        element: 'nature',
        targetingType: 'self',
        lore: "Draws on nature mana to accelerate the body's own repair. Not healing magic in the arcane sense — closer to asking the body to remember how it was. Works best before the situation has become critical. Eldrin applies it immediately, not optimistically.",
        passive: false,
        applyStatus: { id: 'regen', chance: 1.0, duration: 20000 },
        manaCost:  [20, 16, 12],
        cooldown:  [8000, 6400, 5000],
        learnFrom: ['npc', 'scroll', 'tome'],
        discoverCondition: { element: 'nature', threshold: 12 },
        masteryThresholds: [25, 52],
    },

    spore_cloud: {
        id: 'spore_cloud',
        name: 'Spore Cloud',
        element: 'nature',
        targetingType: 'targeted_aoe',
        lore: "A cloud of toxic spores, dispersed from a single point. Effective, slow, and slightly alarming to look at. Eldrin notes that it should not be cast upwind of oneself. He knows this from experience.",
        passive: false,
        baseDmg:   [2, 1, 0.2],
        applyStatus: { id: 'poison', chance: 0.9, duration: 15000 },
        manaCost:  [20, 16, 12],
        cooldown:  [5000, 4000, 3200],
        range:     [160, 180, 200],   // cast distance
        radius:    [90, 110, 130],   // area size
        learnFrom: ['tome', 'chest', 'runestone'],
        discoverCondition: { element: 'nature', threshold: 30 },
        masteryThresholds: [50, 88],
    },

    barkskin: {
        id: 'barkskin',
        name: 'Barkskin',
        element: 'nature',
        targetingType: 'self',
        lore: "The surface hardens, briefly. Not as complete as stone — more like becoming a tree for thirty seconds, which Eldrin finds philosophically interesting and tactically adequate.",
        passive: false,
        applyStatus: { id: 'blessed', chance: 1.0, duration: 30000 },
        manaCost:  [18, 15, 12],
        cooldown:  [8000, 6400, 5000],
        learnFrom: ['scroll', 'npc', 'quest'],
        discoverCondition: { element: 'nature', threshold: 22 },
        masteryThresholds: [38, 70],
    },

    purifying_sweep: {
        id: 'purifying_sweep',
        name: 'Purifying Sweep',
        element: 'nature',
        targetingType: 'targeted_aoe',
        lore: "Removes applied substances from the target area. Mud, soot, alchemical residue, certain magical conditions. Entirely impractical in combat — unless the enemy's protections count as residue, which, Eldrin has found, they do. He uses it about once a week. He does not consider this unusual.",
        passive: false,
        dispel: true,
        baseDmg:   [0, 0, 0],
        manaCost:  [10, 8, 6],
        cooldown:  [3000, 2400, 1800],
        range:     [160, 180, 200],   // cast distance
        radius:    [80, 95, 110],   // area size
        learnFrom: ['npc', 'market'],
        discoverCondition: null,
        masteryThresholds: [12, 28],
    },

    // ── DISPEL & COUNTER (arcane) ────────────────────────────────────────────
    // `interrupt` breaks a spell the target is shaping; `dispel` strips its
    // magical buffs (statuses with magical + buff), and `dispelBonus` deals
    // that fraction of the spell's damage again for every buff torn away.

    counterspell: {
        id: 'counterspell',
        name: 'Counterspell',
        element: 'arcane',
        targetingType: 'targeted_directional',
        lore: "A sharp, precise pulse of mana aimed at a spell still being shaped. The structure collapses before it closes. Eldrin learned the timing the hard way, against a druid who healed faster than he could hurt. The target is left briefly unable to try again.",
        passive: false,
        interrupt: true,
        baseDmg:   [6, 3, 0.4],
        applyStatus: { id: 'silenced', chance: 1.0, duration: 5000 },
        manaCost:  [12, 10, 8],
        cooldown:  [5000, 4000, 3000],
        range:     [170, 190, 210],
        learnFrom: ['scroll', 'tome', 'npc'],
        discoverCondition: { element: 'arcane', threshold: 12 },
        masteryThresholds: [30, 58],
    },

    unravel: {
        id: 'unravel',
        name: 'Unravel',
        element: 'arcane',
        targetingType: 'targeted_aoe',
        lore: "Every ward, every borrowed strength, every stolen swiftness is a mana structure — and every structure has a loose thread. Unravel pulls all of them at once. What was holding the enemy up comes apart, and the backlash hurts. Casters caught mid-spell lose the spell too.",
        passive: false,
        dispel: true,
        interrupt: true,
        dispelBonus: 1.0,
        baseDmg:   [10, 5, 0.6],
        manaCost:  [24, 20, 16],
        cooldown:  [7000, 5800, 4600],
        range:     [160, 180, 200],   // cast distance
        radius:    [80, 95, 110],   // area size
        learnFrom: ['tome', 'npc', 'chest'],
        discoverCondition: { element: 'arcane', threshold: 22 },
        masteryThresholds: [45, 80],
    },

    // ── ADDITIONAL ARCANE ─────────────────────────────────────────────────────

    arcane_burst: {
        id: 'arcane_burst',
        name: 'Arcane Burst',
        element: 'arcane',
        targetingType: 'targeted_aoe',
        lore: "A wide, short-range detonation of raw mana — no finesse, no geometry. Academic mages look down on it. Eldrin uses it when there are three enemies within arm's reach, which is a situation that does not reward elegance.",
        passive: false,
        baseDmg:   [18, 8, 0.8],
        manaCost:  [22, 18, 14],
        cooldown:  [2200, 1800, 1400],
        range:     [160, 180, 200],   // cast distance
        radius:    [55, 70, 85],   // area size
        learnFrom: ['scroll', 'chest'],
        discoverCondition: { element: 'arcane', threshold: 15 },
        masteryThresholds: [28, 58],
    },

    // (2026-12-06, 3D game, the user: "fly … in a smoke form, but Eldrin turns into a small light smoke form … faster than
    // blinking … flight controlled by looking and moving … an end tier power very hard to get") — the game's last arcane
    // power. Not taught, not found on elites, never discovered by practice: the Drift-Codex (amo3d main.js) teaches it, at
    // level 45, to one who has heard Vorgos's condition. Its tiers still come from arcane practice (high thresholds).
    // The Aetheric Tear and Aether Sight (2026-12-06, the user: "Aetheric tear should be a spell and should not be in the
    // menu like sight too") — spells now, in the Arcane pages, castable and favourable like any other. Their own rules
    // still run them (amo3d game/travel.js tear(), game/sight.js use()): mana, cooldown and tier come from there.
    // Blink-Step (2026-12-06, the user: "blink should also be a spell"): the aether dash, now a spell too. The Blink-Step skill
    // still teaches it and sets its tier (the spell mirrors the skill's level); player.js blink() runs it.
    // utility: true — the movement and seeing spells go on the third spell button (the old BLINK button, touch; H on keys).
    blink_step: {
        id: 'blink_step', utility: true, short: 'BLINK',
        name: 'Blink-Step',
        element: 'arcane',
        targetingType: 'self',
        lore: "A step taken through the Aether instead of across the ground: Eldrin is here, then a few strides ahead where he faced, with a breath of nothing in between that no blade can find.",
        passive: false,
        manaCost: [8, 8, 8],      // (taken by player.js blink())
        cooldown: [0, 0, 0],
        learnFrom: ['skill'],
        masteryThresholds: [999, 999],
    },
    aetheric_tear: {
        id: 'aetheric_tear', utility: true, short: 'TEAR',
        name: 'Aetheric Tear',
        element: 'arcane',
        targetingType: 'self',
        lore: "Eldrin tears the world open to a rift gate he has touched, and steps through the wound. It costs a great share of his mana, and he comes out reeling, with every beast near the gate able to smell the magic on him.",
        passive: false,
        manaCost: [0, 0, 0],      // (the Tear takes its own share of the mana pool: travel.js tearRules)
        cooldown: [0, 0, 0],
        learnFrom: ['innate'],
        masteryThresholds: [999, 999],
    },
    aether_sight: {
        id: 'aether_sight', utility: true, short: 'SIGHT',
        name: 'Aether Sight',
        element: 'arcane',
        targetingType: 'self',
        lore: "The second hand of the world, read on purpose: for a few seconds the edges go blue-violet, what hides is shown, illusions cast no shadow, and every creature near is slowed as if the moment had thickened round it.",
        passive: false,
        manaCost: [18, 18, 18],   // (18 mana and a 14 s cooldown, taken by game/sight.js; its tier follows the Aetheric Sight skill)
        cooldown: [0, 0, 0],
        learnFrom: ['hermit'],
        masteryThresholds: [999, 999],
    },
    aether_drift: {
        id: 'aether_drift', utility: true, short: 'DRIFT',
        name: 'Aether Drift',
        element: 'arcane',
        targetingType: 'self',
        lore: "Eldrin lets go of the weight of himself and becomes a drift of pale light, a wisp of smoke with a heartbeat in it. He goes where he looks. The Aether carries him the way it carries everything that has stopped insisting on being solid. Holding the shape costs; letting it go is like waking.",
        passive: false,
        manaCost:  [45, 40, 35],
        drainPerSec: [7, 5.5, 4],     // (mana each second while in the drift)
        flySpeed:  [26, 33, 40],      // (m/s — Blink-Step jumps a few metres; the drift crosses a valley in seconds)
        cooldown:  [6000, 5000, 4000],
        // (2026-12-06, the user: "it has to be accessible" — no level needed; in the story it waits until the Summit is
        // crossed (amo3d player.js), and it is loud: the drift leaves mana scent, a burst of it on landing)
        learnFrom: ['codex'],
        masteryThresholds: [70, 95],
    },

    arcane_circle: {
        id: 'arcane_circle',
        name: 'Arcane Circle',
        element: 'arcane',
        targetingType: 'self',
        channelTime: 5000,
        lore: 'A teleportation circle inscribed in living mana. The geometry must be exact — outer ring first, then inward, then the cardinal meridians, then the diagonals, then the seal at the center. Five seconds of stillness. The circle will carry anyone who steps into it to the nearest attuned rift gate for as long as the mana holds the pattern.',
        passive: false,
        manaCost:  [40, 32, 24],
        cooldown:  [120000, 90000, 60000],
        duration:  [60000, 90000, 120000],
        learnFrom: ['tome', 'npc'],
        discoverCondition: { element: 'arcane', threshold: 40 },
        masteryThresholds: [58, 90],
    },

    // ── ADDITIONAL FIRE ───────────────────────────────────────────────────────

    flame_wall: {
        id: 'flame_wall',
        name: 'Flame Wall',
        element: 'fire',
        targetingType: 'targeted_aoe',
        lore: "A curtain of fire, raised between you and whatever you are trying not to think about right now. Enemies walk through it at significant personal cost. Eldrin finds it useful for buying ten seconds to breathe.",
        passive: false,
        baseDmg:   [8, 4, 0.5],
        applyStatus: { id: 'burning', chance: 0.75, duration: 10000 },
        manaCost:  [26, 21, 16],
        cooldown:  [6000, 4800, 3800],
        range:     [160, 180, 200],   // cast distance
        radius:    [70, 85, 100],   // area size
        duration:  [3500, 5000, 7000],
        learnFrom: ['tome', 'quest', 'scroll'],
        discoverCondition: { element: 'fire', threshold: 28 },
        masteryThresholds: [48, 82],
    },

    fire_rain: {
        id: 'fire_rain',
        name: 'Fire Rain',
        element: 'fire',
        targetingType: 'targeted_aoe',
        lore: "Fire mana, dispersed upward and allowed to fall. The timing is wrong for anyone underneath it. Eldrin calculates the arc without thinking about it anymore. He is somewhat concerned about that.",
        passive: false,
        baseDmg:   [10, 5, 0.6],
        applyStatus: { id: 'burning', chance: 0.4, duration: 8000 },
        manaCost:  [30, 24, 18],
        cooldown:  [5500, 4400, 3500],
        range:     [160, 180, 200],   // cast distance
        radius:    [95, 115, 135],   // area size
        learnFrom: ['tome', 'chest'],
        discoverCondition: { element: 'fire', threshold: 42 },
        masteryThresholds: [65, 108],
    },

    // ── ADDITIONAL LIGHTNING ──────────────────────────────────────────────────

    chain_lightning: {
        id: 'chain_lightning',
        name: 'Chain Lightning',
        element: 'lightning',
        targetingType: 'targeted_directional',
        lore: "Hits one. Jumps to another. Continues until the chain finds no new target or runs out of patience. Eldrin does not know how many times it jumps exactly. He stopped counting after six.",
        passive: false,
        baseDmg:   [14, 7, 0.9],
        applyStatus: { id: 'shocked', chance: 0.3, duration: 2500 },
        manaCost:  [24, 19, 14],
        cooldown:  [3800, 3000, 2300],
        range:     [155, 175, 200],
        chainCount: 3,
        learnFrom: ['tome', 'scroll', 'chest'],
        discoverCondition: { element: 'lightning', threshold: 32 },
        masteryThresholds: [52, 92],
    },

    static_field: {
        id: 'static_field',
        name: 'Static Field',
        element: 'lightning',
        targetingType: 'targeted_aoe',
        lore: "A zone of charged air. Anything that moves through it triggers a discharge. Eldrin lays it before a chokepoint and walks away. There is a word for this approach and it is not 'elegant,' but it works.",
        passive: false,
        baseDmg:   [6, 3, 0.4],
        applyStatus: { id: 'shocked', chance: 0.5, duration: 2500 },
        manaCost:  [22, 18, 14],
        cooldown:  [7000, 5600, 4400],
        range:     [160, 180, 200],   // cast distance
        radius:    [70, 85, 100],   // area size
        duration:  [4000, 6000, 8000],
        learnFrom: ['scroll', 'runestone'],
        discoverCondition: { element: 'lightning', threshold: 18 },
        masteryThresholds: [38, 72],
    },

    // ── ADDITIONAL SHADOW ─────────────────────────────────────────────────────

    shadow_bolt: {
        id: 'shadow_bolt',
        name: 'Shadow Bolt',
        element: 'shadow',
        targetingType: 'targeted_directional',
        lore: "A dense projectile of shadow mana. Not subtle. Not symbolic. It simply hits the target with the weight of something that should not exist, moving very fast. Eldrin prefers his shadow magic to have some nuance. He keeps this one for emergencies.",
        passive: false,
        baseDmg:   [20, 9, 1.0],
        applyStatus: { id: 'void_tainted', chance: 0.3, duration: 20000 },
        manaCost:  [18, 14, 10],
        cooldown:  [1600, 1300, 1000],
        range:     [160, 185, 210],
        learnFrom: ['scroll', 'chest', 'market'],
        discoverCondition: { element: 'shadow', threshold: 10 },
        masteryThresholds: [25, 52],
    },

    life_drain: {
        id: 'life_drain',
        name: 'Life Drain',
        element: 'shadow',
        targetingType: 'targeted_directional',
        lore: "Shadow mana follows the oldest rule: what is taken must go somewhere. The vitality drawn from a target travels back along the spell-thread. Eldrin uses it rarely. It works too well for something that feels so wrong.",
        passive: false,
        baseDmg:   [15, 7, 0.8],
        manaCost:  [20, 16, 12],
        cooldown:  [4000, 3200, 2500],
        range:     [140, 160, 185],
        healFraction: 0.5,
        learnFrom: ['scroll', 'npc', 'quest'],
        discoverCondition: { element: 'shadow', threshold: 45 },
        masteryThresholds: [68, 112],
    },

    // ── ADDITIONAL EARTH ──────────────────────────────────────────────────────

    rock_bullet: {
        id: 'rock_bullet',
        name: 'Rock Bullet',
        element: 'earth',
        targetingType: 'targeted_directional',
        lore: "Stone, accelerated. Not the engineering marvel of stone_cannon — faster, cruder, cast without needing a full breath. The basic earth projectile. Every earth mage learns it before everything else because sometimes you simply need a rock thrown at someone.",
        passive: false,
        baseDmg:   [16, 8, 0.7],
        manaCost:  [14, 11, 8],
        cooldown:  [1500, 1200, 950],
        range:     [140, 160, 185],
        learnFrom: ['resonance', 'scroll'],
        discoverCondition: { element: 'earth', threshold: 6 },
        masteryThresholds: [18, 40],
    },

    spike_field: {
        id: 'spike_field',
        name: 'Spike Field',
        element: 'earth',
        targetingType: 'targeted_aoe',
        lore: "The ground opens. Spikes rise. Anything between them reconsiders its trajectory, usually in a direction that involves falling. Eldrin casts it ahead of approaching groups. He does not need to look afterward.",
        passive: false,
        baseDmg:   [12, 6, 0.6],
        applyStatus: { id: 'entangled', chance: 0.6, duration: 4000 },
        manaCost:  [24, 19, 14],
        cooldown:  [4500, 3600, 2800],
        range:     [160, 180, 200],   // cast distance
        radius:    [75, 90, 108],   // area size
        learnFrom: ['tome', 'runestone', 'chest'],
        discoverCondition: { element: 'earth', threshold: 32 },
        masteryThresholds: [52, 90],
    },

    // ── ADDITIONAL ICE ────────────────────────────────────────────────────────

    glacial_spike: {
        id: 'glacial_spike',
        name: 'Glacial Spike',
        element: 'ice',
        targetingType: 'targeted_directional',
        lore: "A single spike of solid ice, large enough to be alarming, launched on a flat trajectory. Hits hard. Applies cold. If the target was already cold, the cold goes deeper. Eldrin finds the physics satisfying.",
        passive: false,
        baseDmg:   [28, 12, 1.1],
        applyStatus: { id: 'cold', chance: 0.8, duration: 15000 },
        manaCost:  [25, 20, 15],
        cooldown:  [3000, 2400, 1900],
        range:     [165, 190, 215],
        learnFrom: ['scroll', 'tome', 'chest'],
        discoverCondition: { element: 'ice', threshold: 22 },
        masteryThresholds: [42, 78],
    },

    ice_prison: {
        id: 'ice_prison',
        name: 'Ice Prison',
        element: 'ice',
        targetingType: 'targeted_directional',
        lore: "Ice, grown rapidly around a single point of warmth. The target is not harmed by the cold itself — the problem is that they cannot move until the ice breaks. Eldrin considers this his most humane crowd-control spell. The target would probably disagree.",
        passive: false,
        baseDmg:   [10, 5, 0.5],
        applyStatus: { id: 'frozen', chance: 0.9, duration: 6000 },
        manaCost:  [28, 22, 16],
        cooldown:  [6000, 4800, 3800],
        range:     [140, 160, 185],
        learnFrom: ['tome', 'quest'],
        discoverCondition: { element: 'ice', threshold: 45 },
        masteryThresholds: [68, 112],
    },

    // ── ADDITIONAL NATURE ─────────────────────────────────────────────────────

    thornwall: {
        id: 'thornwall',
        name: 'Thornwall',
        element: 'nature',
        targetingType: 'targeted_aoe',
        lore: "Dense thornbriar, grown in seconds. Passage through it is painful and slow. Even determined enemies find it persuasive. Eldrin uses it to redirect, not to stop — he finds the idea of blocking a path philosophically interesting.",
        passive: false,
        baseDmg:   [5, 2, 0.3],
        applyStatus: { id: 'poison', chance: 0.4, duration: 12000 },
        manaCost:  [22, 18, 14],
        cooldown:  [7000, 5600, 4400],
        range:     [160, 180, 200],   // cast distance
        radius:    [70, 85, 100],   // area size
        duration:  [5000, 7000, 9500],
        learnFrom: ['npc', 'runestone', 'quest'],
        discoverCondition: { element: 'nature', threshold: 38 },
        masteryThresholds: [60, 100],
    },

    // ── WIND ──────────────────────────────────────────────────────────────────

    wind_knife: {
        id: 'wind_knife',
        name: 'Wind Knife',
        element: 'wind',
        targetingType: 'targeted_directional',
        lore: "Fast. Very fast. Faster than most enemies expect a mage to be. The knife hits and is gone before the target has registered the sting. Eldrin appreciates spells that do not linger.",
        passive: false,
        baseDmg:   [12, 6, 0.7],
        manaCost:  [10, 8, 6],
        cooldown:  [900, 720, 560],
        range:     [200, 225, 255],
        learnFrom: ['scroll', 'market'],
        discoverCondition: { element: 'wind', threshold: 8 },
        masteryThresholds: [20, 42],
    },

    // Everyday magic (3D, 2026-12-29; game-only, origin "game"): held in a hand like the rest, no harm in them.
    guiding_hand: {
        id: 'guiding_hand', name: 'Guiding Hand', element: 'arcane', targetingType: 'self', everyday: true, origin: 'game',
        lore: "The first thing every apprentice learns and the last thing most of them use well. A loose object rises and goes where you look. Eldrin has not swept his own floor in eleven years.",
        passive: false, manaCost: [6, 5, 4], cooldown: [600, 500, 400],
        learnFrom: ['npc'], discoverCondition: { element: 'arcane', threshold: 4 }, masteryThresholds: [18, 40],
    },
    stilling: {
        id: 'stilling', name: 'Stilling', element: 'arcane', targetingType: 'self', everyday: true, origin: 'game',
        lore: "A held breath, lent to something else. The animal stays as it is for a few moments, unhurt and unafraid, and you may look at it as long as that lasts. It does nothing to a creature that means you harm.",
        passive: false, manaCost: [10, 8, 6], cooldown: [3000, 2400, 1800],
        learnFrom: ['npc'], discoverCondition: { element: 'arcane', threshold: 6 }, masteryThresholds: [20, 44],
    },

    drying_wind: {
        id: 'drying_wind',
        name: 'Drying Wind',
        everyday: true,
        element: 'wind',
        targetingType: 'targeted_aoe',
        lore: "A warm, dry wind that strips moisture from anything in range. It dries the one who casts it, and it dries what it is sent at. Against fire, this is significant. Against lightning, the opposite — Eldrin uses it carefully and with awareness of who is standing where.",
        passive: false,
        baseDmg:   [0, 0, 0],
        applyStatus: { id: 'dried', chance: 1.0, duration: 10000 },
        manaCost:  [12, 10, 8],
        cooldown:  [4000, 3200, 2500],
        range:     [160, 180, 200],   // cast distance
        radius:    [85, 100, 118],   // area size
        learnFrom: ['scroll', 'npc', 'market'],
        discoverCondition: { element: 'wind', threshold: 5 },
        masteryThresholds: [16, 35],
    },

    gale_slash: {
        id: 'gale_slash',
        name: 'Gale Slash',
        element: 'wind',
        targetingType: 'targeted_directional',
        lore: "Compressed wind, released in a single blade shape. The cut it leaves is real despite the blade being air. Thalorian philosophers argue about what exactly is doing the cutting. Eldrin does not participate in the debate.",
        passive: false,
        baseDmg:   [18, 9, 0.8],
        manaCost:  [16, 13, 10],
        cooldown:  [1400, 1100, 850],
        range:     [170, 195, 220],
        learnFrom: ['scroll', 'chest', 'market'],
        discoverCondition: { element: 'wind', threshold: 12 },
        masteryThresholds: [28, 55],
    },

    tempest_step: {
        id: 'tempest_step', utility: true, short: 'DASH',
        name: 'Tempest Step',
        element: 'wind',
        targetingType: 'self',
        lore: "Move very quickly in the direction you are facing. Arrive somewhere else. The wind does not ask where you were going — it takes you where you pointed. Eldrin prefers this to blink_step on days when he wants to feel the movement.",
        passive: false,
        applyStatus: { id: 'blessed', chance: 1.0, duration: 4000 },
        manaCost:  [15, 12, 9],
        cooldown:  [4000, 3200, 2500],
        learnFrom: ['scroll', 'npc'],
        discoverCondition: { element: 'wind', threshold: 18 },
        masteryThresholds: [35, 65],
    },

    cyclone: {
        id: 'cyclone',
        name: 'Cyclone',
        element: 'wind',
        targetingType: 'targeted_aoe',
        lore: "A column of rotating wind, sustained. Enemies inside it are moved by the wind's opinion about where they should be, which differs significantly from their own. Eldrin spent several months developing the rotational structure needed to keep it stable. He considers it his best wind spell and does not acknowledge the time investment.",
        passive: false,
        baseDmg:   [8, 4, 0.5],
        manaCost:  [28, 22, 16],
        cooldown:  [6500, 5200, 4000],
        range:     [160, 180, 200],   // cast distance
        radius:    [80, 95, 112],   // area size
        duration:  [3000, 4500, 6000],
        learnFrom: ['tome', 'quest'],
        discoverCondition: { element: 'wind', threshold: 30 },
        masteryThresholds: [50, 88],
    },

    wind_barrier: {
        id: 'wind_barrier',
        name: 'Wind Barrier',
        element: 'wind',
        targetingType: 'self',
        lore: "A rotating shell of wind mana around the caster. Projectiles slow down. Not everything gets through. Eldrin uses it when he expects to be shot at, which happens more often than he would like.",
        passive: false,
        applyStatus: { id: 'blessed', chance: 1.0, duration: 15000 },
        manaCost:  [20, 16, 12],
        cooldown:  [9000, 7200, 5600],
        learnFrom: ['scroll', 'tome'],
        discoverCondition: { element: 'wind', threshold: 24 },
        masteryThresholds: [42, 76],
    },
    // ── WATER ────────────────────────────────────────────────────────────────
    // Water resonance grows from casting water spells, standing in the rain and
    // hunting what lives in rivers, lakes and marsh (RESONANCE_GAINS below).
    // Synergies: water soaks (wet: lightning x2, fire x0.5), hits burning
    // targets harder (x1.25) and heals. Water Conjure and Water Blade (above,
    // among the ice spells) are water spells too.

    tidal_bolt: {
        id: 'tidal_bolt',
        name: 'Tidal Bolt',
        element: 'water',
        targetingType: 'targeted_directional',
        lore: "A fist of river water thrown hard enough to knock the breath out of a wolf. Eldrin learned it on the banks of the Silverrun, where the current does half the work if you let it. The target is left soaked, which the lightning-minded find very convenient.",
        passive: false,
        baseDmg:   [12, 6, 0.8],
        applyStatus: { id: 'wet', chance: 0.5, duration: 15000 },
        manaCost:  [10, 8, 6],
        cooldown:  [1100, 900, 700],
        range:     [150, 170, 190],
        learnFrom: ['scroll', 'market', 'npc'],
        discoverCondition: { element: 'water', threshold: 3 },
        masteryThresholds: [18, 40],
    },

    healing_spring: {
        id: 'healing_spring',
        name: 'Healing Spring',
        element: 'water',
        targetingType: 'self',
        lore: "Clean water drawn up through the caster's own feet, as if the ground had a spring in it that only answers to thirst. Wounds close slowly, the way a stream wears a stone. Old healers by Lake Aethera say water remembers the shape of a body that was whole.",
        passive: false,
        applyStatus: { id: 'regen', chance: 1.0, duration: 20000 },
        manaCost:  [22, 18, 14],
        cooldown:  [12000, 10000, 8000],
        learnFrom: ['scroll', 'npc', 'tome'],
        discoverCondition: { element: 'water', threshold: 12 },
        masteryThresholds: [32, 60],
    },

    riptide: {
        id: 'riptide',
        name: 'Riptide',
        element: 'water',
        targetingType: 'targeted_aoe',
        lore: "A patch of ground turns, for a heartbeat, into the pull of an ebbing tide. Everything standing in it is dragged and left sluggish with cold water in its boots. The fishermen of Port Silver curse the real thing. Eldrin found a use for it.",
        passive: false,
        baseDmg:   [16, 7, 0.8],
        applyStatus: { id: 'cold', chance: 0.8, duration: 15000 },
        manaCost:  [20, 16, 13],
        cooldown:  [3200, 2700, 2200],
        range:     [160, 180, 200],   // cast distance
        radius:    [80, 95, 110],   // area size
        learnFrom: ['scroll', 'market', 'chest'],
        discoverCondition: { element: 'water', threshold: 18 },
        masteryThresholds: [38, 68],
    },

    tide_step: {
        id: 'tide_step',
        name: 'Tide Step',
        element: 'water',
        targetingType: 'self',
        lore: "The caster moves the way water moves downhill: without hurry, and faster than anything that has to think about its footing. The effect lasts as long as a wave takes to come in and go out a few dozen times.",
        passive: false,
        applyStatus: { id: 'swift', chance: 1.0, duration: 20000 },
        manaCost:  [18, 15, 12],
        cooldown:  [14000, 11500, 9000],
        learnFrom: ['scroll', 'tome'],
        discoverCondition: { element: 'water', threshold: 30 },
        masteryThresholds: [50, 82],
    },

    geyser: {
        id: 'geyser',
        name: 'Geyser',
        element: 'water',
        targetingType: 'targeted_aoe',
        lore: "Water forced up out of the ground in a single scalding column. Anything standing over it is thrown, drenched and very surprised. Against burning foes it is doubly unkind: the fire goes out, and the water keeps going.",
        passive: false,
        baseDmg:   [30, 12, 1.1],
        applyStatus: { id: 'wet', chance: 1.0, duration: 20000 },
        manaCost:  [30, 25, 20],
        cooldown:  [5000, 4200, 3400],
        range:     [160, 180, 200],   // cast distance
        radius:    [70, 82, 95],   // area size
        learnFrom: ['tome', 'chest', 'npc'],
        discoverCondition: { element: 'water', threshold: 38 },
        masteryThresholds: [60, 92],
    },

    torrent_lance: {
        id: 'torrent_lance',
        name: 'Torrent Lance',
        element: 'water',
        targetingType: 'targeted_directional',
        piercing: true,
        lore: "A spear of water under such pressure that it cuts before it splashes. It passes through the first enemy and the one behind it and the one behind that. Eldrin keeps his distance from walls when he casts it, having once learned what the rebound feels like.",
        passive: false,
        baseDmg:   [38, 15, 1.3],
        applyStatus: { id: 'wet', chance: 0.7, duration: 15000 },
        manaCost:  [34, 28, 22],
        cooldown:  [4200, 3500, 2800],
        range:     [190, 215, 240],
        learnFrom: ['tome', 'chest'],
        discoverCondition: { element: 'water', threshold: 48 },
        masteryThresholds: [70, 105],
    },

    mistward: {
        id: 'mistward',
        name: 'Mistward',
        element: 'water',
        targetingType: 'self',
        lore: "A cloak of cold sea-mist that clings to the caster. Blows land softer, arrows lose their line, and the caster feels, briefly, like the calm at the bottom of a deep lake.",
        passive: false,
        applyStatus: { id: 'blessed', chance: 1.0, duration: 30000 },
        manaCost:  [26, 21, 16],
        cooldown:  [16000, 13000, 10000],
        learnFrom: ['tome', 'npc'],
        discoverCondition: { element: 'water', threshold: 58 },
        masteryThresholds: [80, 115],
    },

    maelstrom: {
        id: 'maelstrom',
        name: 'Maelstrom',
        element: 'water',
        targetingType: 'targeted_aoe',
        lore: "A whirlpool torn open in the air. It drags everything in reach toward its eye and holds it there, spinning, drowning on dry land. The greatest of the water workings; the old tales say the first one sank a harbour.",
        passive: false,
        baseDmg:   [52, 20, 1.6],
        applyStatus: { id: 'entangled', chance: 0.6, duration: 3500 },
        manaCost:  [48, 40, 32],
        cooldown:  [9000, 7500, 6000],
        range:     [160, 180, 200],   // cast distance
        radius:    [95, 110, 125],   // area size
        learnFrom: ['tome'],
        discoverCondition: { element: 'water', threshold: 72 },
        masteryThresholds: [95, 130],
    },
};

// Resonance gain values for game events
export const RESONANCE_GAINS = {
    kill_wisp:          { lightning: 3 },
    kill_wolf:          { nature: 2, fire: 1 },
    kill_shadow_sprite: { shadow: 4 },
    kill_void_stalker:  { shadow: 5, arcane: 2 },
    kill_scout:         { arcane: 2 },
    kill_treant:        { earth: 4, nature: 2 },
    kill_boss:          { shadow: 10, arcane: 5 },
    take_shadow_damage: { shadow: 2 },
    use_scroll:         { arcane: 4 },
    use_tome:           { arcane: 6 },
    cast_fire_nova:     { fire: 2 },
    rest_campfire:      { fire: 1 },
    cast_earth_pillar:  { earth: 2 },
    cast_quagmire:      { earth: 1 },
    stand_in_rain:      { ice: 1, nature: 1, water: 2 },
    find_nature_herb:   { nature: 2 },
    use_nature_item:    { nature: 3 },
    cast_in_wind:       { wind: 2 },
    kill_ice_elemental: { ice: 4 },
    // Water: casting water spells, and river, lake and marsh creatures.
    cast_water:         { water: 1 },
    kill_shark:         { water: 6 },
    kill_giant_frog:    { water: 2, nature: 1 },
    kill_heron:         { water: 1 },
    kill_cave_fish:     { water: 2 },
    kill_glacier_crab:  { water: 2, ice: 2 },
    kill_bog_lurker:    { water: 3, nature: 1 },
    kill_rot_toad:      { water: 1, nature: 1 },
    kill_rot_frog:      { water: 1, nature: 1 },
    kill_plague_heron:  { water: 2 },
};
