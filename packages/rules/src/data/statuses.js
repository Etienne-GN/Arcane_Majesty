// Status effect definitions.
// duration: ms (-1 = permanent until cleansed)
// speedMult: movement speed multiplier (player and enemies)
// statsMult: multiplier on the damage the entity deals
// damageTakenMult: multiplier on the damage the entity takes
// dotDmg / dotInterval: damage per tick / ms between ticks
// regenAmt / regenInterval: HP restored per tick / ms between ticks
// manaRegen: mana restored per regenInterval (Combat C4 Channel)
// rangedMult / spellMult / manaCostMult: multiply shots / spell damage / spell mana (Combat C4)
// magical + buff: a beneficial spell effect — removed by dispels (Unravel,
//   Purifying Sweep on enemies; the Unweave hex on the player)

export const STATUS_DEFS = {
    wet: {
        id: 'wet', label: 'Wet', duration: 30000, tint: 0x4488ff,
        fireDmgMult: 0.5, lightningDmgMult: 2.0,
    },
    /* the weather's (2026-12-29, amo3d game/comfort.js): light on purpose, a reason to find a fire or some shade */
    chilled: { id: 'chilled', label: 'Cold', duration: 4000, tint: 0xa8c8e8, speedMult: 0.94 },
    overheated: { id: 'overheated', label: 'Hot', duration: 4000, tint: 0xe8b070, speedMult: 0.96 },
    dried: {
        id: 'dried', label: 'Dried', duration: 15000, tint: 0xddaa66,
        fireDmgMult: 1.3,
    },
    cold: {
        id: 'cold', label: 'Cold', duration: 20000, tint: 0x88ccff,
        speedMult: 0.7,
    },
    frozen: {
        id: 'frozen', label: 'Frozen', duration: 6000, tint: 0xaaddff,
        speedMult: 0, stunned: true,
    },
    burning: {
        id: 'burning', label: 'Burning', duration: 10000, tint: 0xff4400,
        dotDmg: 3, dotInterval: 1000,
    },
    shocked: {
        id: 'shocked', label: 'Shocked', duration: 3000, tint: 0xffff00,
        stunned: true,
    },
    poison: {
        id: 'poison', label: 'Poisoned', duration: 15000, tint: 0x44cc00,
        dotDmg: 2, dotInterval: 2000, maxStacks: 3,
    },
    dirty: {
        id: 'dirty', label: 'Dirty', duration: -1, tint: 0x886644,
        speedMult: 0.9,   // mud weighs you down until water washes it off (wet removes dirty)
    },
    silenced: {
        id: 'silenced', label: 'Silenced', duration: 6000, tint: 0x888888,
    },
    entangled: {
        id: 'entangled', label: 'Entangled', duration: 5000, tint: 0x228822,
        speedMult: 0, stunned: true,
    },
    cursed: {
        id: 'cursed', label: 'Cursed', duration: 20000, tint: 0x660088,
        statsMult: 0.85, damageTakenMult: 1.15,
    },
    blessed: {
        id: 'blessed', label: 'Blessed', duration: 30000, tint: 0xffdd44,
        statsMult: 1.10, damageTakenMult: 0.90, magical: true, buff: true,
    },
    swift: {
        id: 'swift', label: 'Swift', duration: 20000, tint: 0xaaffdd,
        speedMult: 1.25, magical: true, buff: true,
    },
    // Keeps the snow's cold off (data/weather.js) — from Warmth Aura and the Warming Draught.
    warming: {
        id: 'warming', label: 'Warming', duration: 90000, tint: 0xffaa66, buff: true,
    },
    regen: {
        id: 'regen', label: 'Regen', duration: 15000, tint: 0x44ff88,
        regenAmt: 3, regenInterval: 1000, magical: true, buff: true,
    },
    void_tainted: {
        id: 'void_tainted', label: 'Void-Tainted', duration: 30000, tint: 0x440066,
        shadowDmgTakenMult: 1.25,   // shadow damage bites deeper
    },
    marked: {
        id: 'marked', label: 'Marked', duration: 4000, tint: 0xcc00cc,
    },
    // Aetheric Ward: absorbs damage until its shield (set on cast) is spent.
    warded: {
        id: 'warded', label: 'Warded', duration: -1, tint: 0x4444ff, magical: true, buff: true,
    },
    // ── Enemy spell buffs (data/enemyMagic.js) — all dispellable ─────────────
    mana_ward: {
        id: 'mana_ward', label: 'Mana Ward', duration: 12000, tint: 0x88aaff,
        damageTakenMult: 0.5, magical: true, buff: true,
    },
    empowered: {
        id: 'empowered', label: 'Empowered', duration: 14000, tint: 0xff5533,
        statsMult: 1.5, magical: true, buff: true,
    },
    hastened: {
        id: 'hastened', label: 'Hastened', duration: 10000, tint: 0xffee88,
        speedMult: 1.4, magical: true, buff: true,
    },
    mending: {
        id: 'mending', label: 'Mending', duration: 10000, tint: 0x66ff99,
        regenAmt: 3, regenInterval: 1000, magical: true, buff: true,
    },
    void_aegis: {
        id: 'void_aegis', label: 'Void Aegis', duration: -1, tint: 0x9900ff,
        damageTakenMult: 0.35, magical: true, buff: true,
    },
    hushed: {
        id: 'hushed', label: 'Hushed', duration: 15000, tint: null,
    },
    resonance_stun: {
        id: 'resonance_stun', label: 'Resonance Stun', duration: 2000, tint: 0xdd88ff,
        speedMult: 0, stunned: true,
    },
    // ── Combat C3: fighting-style effects (data/styles.js) ───────────────────
    // On whoever is hit
    shaping: { id: 'shaping', label: 'Casting', duration: 1000, tint: null, speedMult: 0 },   // 3D: a creature rooted while it shapes a spell
    staggered: { id: 'staggered', label: 'Staggered', duration: 400, tint: null, speedMult: 0, stunned: true },   // 3D: knocked back, a moment off balance
    dazed:    { id: 'dazed',    label: 'Dazed',    duration: 2000, tint: 0xffee99, speedMult: 0, stunned: true },
    // 0.65 hidden combos (systems/combos.js HIDDEN_EFFECTS): each stops the foe, by its length and its look
    confused:    { id: 'confused',    label: 'Confused',    duration: 3500, tint: 0xd0a0ff, speedMult: 0, stunned: true },
    paralysed:   { id: 'paralysed',   label: 'Paralysed',   duration: 3000, tint: 0xfff080, speedMult: 0, stunned: true },
    knocked_out: { id: 'knocked_out', label: 'Knocked out', duration: 4500, tint: 0x9a9aaa, speedMult: 0, stunned: true },
    crippled: { id: 'crippled', label: 'Crippled', duration: 4000, tint: 0xbb9977, speedMult: 0.5 },
    sundered: { id: 'sundered', label: 'Sundered', duration: 8000, tint: 0xcc7744, damageTakenMult: 1.3 },
    bleeding: { id: 'bleeding', label: 'Bleeding', duration: 6000, tint: 0xcc2222, dotDmg: 3, dotInterval: 1000 },
    // Stances on you — not magic, so dispels leave them. swingMult: weapon cooldown multiplier.
    // Defaults keep the 2 s floor; the skills pass their own windows (Parry 0.8 s, Perfect Block 0.6 s).
    parrying:      { id: 'parrying',      label: 'Parry',         duration: 2000, tint: 0xddeeff, buff: true },
    steady:        { id: 'steady',        label: 'Steady',        duration: 5000, tint: 0xccccdd, buff: true, damageTakenMult: 0.6 },
    rampage:       { id: 'rampage',       label: 'Rampage',       duration: 6000, tint: 0xff6633, buff: true, statsMult: 1.4, swingMult: 0.8 },
    vanished:      { id: 'vanished',      label: 'Vanished',      duration: 3000, tint: null,     buff: true },
    raging:        { id: 'raging',        label: 'Rage',          duration: 8000, tint: 0xff3322, buff: true, statsMult: 1.25, damageTakenMult: 1.1 },
    rallied:       { id: 'rallied',       label: 'Rallied',       duration: 12000, tint: 0xffd040, buff: true, statsMult: 1.2, damageTakenMult: 0.85 },   // Battle Shout (data/abilities.js)
    frenzy:        { id: 'frenzy',        label: 'Frenzy',        duration: 5000, tint: 0xff9933, buff: true, swingMult: 0.6 },
    deflecting:    { id: 'deflecting',    label: 'Deflect',       duration: 3000, tint: 0xbbddaa, buff: true },
    perfect_block: { id: 'perfect_block', label: 'Perfect Block', duration: 2000, tint: 0x88aaff, buff: true },
    taunting:      { id: 'taunting',      label: 'Taunt',         duration: 4000, tint: 0xffaa66, buff: true, damageTakenMult: 0.7 },
    shield_wall:   { id: 'shield_wall',   label: 'Shield Wall',   duration: 6000, tint: 0x8899cc, buff: true, speedMult: 0.6 },
    // Combat C4 (range and magic styles)
    snared:     { id: 'snared',     label: 'Snared',     duration: 3000, tint: 0x88aa55, speedMult: 0 },
    hunted:     { id: 'hunted',     label: 'Hunted',     duration: 8000, tint: 0xff5555, damageTakenMult: 1.4 },
    aiming:     { id: 'aiming',     label: 'Steady Aim', duration: 6000, tint: 0xddddaa, buff: true, rangedMult: 1.5, speedMult: 0.7 },
    echoing:    { id: 'echoing',    label: 'Echo',       duration: 6000, tint: 0xcc99ff, buff: true },
    channeling: { id: 'channeling', label: 'Channel',    duration: 4000, tint: 0x88ccff, buff: true, manaRegen: 6, regenInterval: 1000, speedMult: 0.5 },
    overloaded: { id: 'overloaded', label: 'Overload',   duration: 6000, tint: 0xff88ff, buff: true, spellMult: 1.4, manaCostMult: 1.5 },
};

// Tint priority (highest to lowest) for rendering when multiple statuses active
export const STATUS_TINT_PRIORITY = [
    'frozen', 'shocked', 'resonance_stun', 'burning', 'cold', 'entangled',
    'void_aegis', 'mana_ward', 'empowered', 'hastened', 'mending',
    'cursed', 'blessed', 'swift', 'warded', 'wet', 'poison',
    'dirty', 'silenced', 'void_tainted', 'marked',
    'dazed', 'bleeding', 'sundered', 'crippled',
    'perfect_block', 'parrying', 'shield_wall', 'rampage', 'raging', 'rallied', 'frenzy', 'steady', 'taunting', 'deflecting', 'vanished',
];
