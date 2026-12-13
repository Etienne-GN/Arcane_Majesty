// Combos (0.65 Combat styles — the user's design, 2026-12-13; docs/3d/COMBAT_STYLES_PLAN.md). Pure rules, no engine.
//
// A combo is a list of steps built in a training session, saved with a short name, mapped to one of a hand's actions
// and played one step per press:
//   { kind: 'attack', dir, hand: 'R' | 'L', charged, lunge }  — one of the 9 directions (strikes.js DIRECTIONS)
//   { kind: 'skill', id }                                      — a style skill the player has learned
//   { kind: 'effect', id }                                     — fire, ice, poison, storm, ward: on from this step to
//                                                                the end of the combo, draining mana each second
//   { kind: 'cast', id }                                       — a spell, its own mana
// stats.combos = [{ id, name, weapon, off, steps }]; stats.comboTraining = { <weapon>: level } (a trainer raises it:
// more combos saved, more steps in each).
import { blowCost } from './movementRules.js';

export const DIRS = ['right', 'left', 'down', 'up', 'diag_dl', 'diag_dr', 'diag_ul', 'diag_ur', 'poke'];

// An effect: what it adds to every blow while it is on, its mana each second, and the element a known spell must have
// for the player to use it (ward: any earth spell; poison: nature).
export const EFFECTS = {
    fire:   { label: 'Fire',   element: 'fire',      manaPerS: 3, status: 'burning', onHit: true,  dmg: 0.15, colour: 0xff7a30 },
    ice:    { label: 'Ice',    element: 'ice',       manaPerS: 3, status: 'cold',    onHit: true,  dmg: 0.1,  colour: 0x9fd8ff },
    storm:  { label: 'Storm',  element: 'lightning', manaPerS: 4, status: 'shocked', onHit: true,  dmg: 0.1,  colour: 0xc8d8ff },
    poison: { label: 'Poison', element: 'nature',    manaPerS: 2, status: 'poison',  onHit: true,  dmg: 0,    colour: 0x8ad04a },
    ward:   { label: 'Earth ward', element: 'earth', manaPerS: 3, status: 'warded',  onHit: false, dmg: 0,    colour: 0xc8a060 },
};

// What a trainer's level gives (0 = untrained): how many combos may be saved, how many steps each may hold
export const MAX_LEVEL = 10;
export const slotsAt = level => Math.min(8, 1 + Math.floor(Math.max(0, level) / 2) + (level >= MAX_LEVEL ? 1 : 0));
export const stepsAt = level => Math.min(10, 3 + Math.max(0, level));
export const trainingOf = (stats, weapon) => stats?.comboTraining?.[weapon] ?? 0;

// Hidden combos (step 6; the user: "each weapon has secret combos, discovered only at a training spot with a trainer —
// it feels natural, you should practise it; used in real fights, practice counted, no bonus and its effect unknown
// meanwhile; practised enough, the trainer reveals its effect: confusion, paralysis, knocked out a few seconds").
// A secret is a run of blows (direction, charged) in order; a combo holds it when its blows are exactly those (its
// effects, casts and skills between them don't matter, nor the hand or a step forward).
// stats.hiddenCombos = { <id>: { practice, revealed } } — found when present.
export const HIDDEN_EFFECTS = {
    confused:    { label: 'Confusion', status: 'confused',    ms: 3500 },
    paralysed:   { label: 'Paralysis', status: 'paralysed',   ms: 3000 },
    knocked_out: { label: 'Knocked out', status: 'knocked_out', ms: 4500 },
};
const b = (dir, charged = false) => ({ dir, charged });
export const HIDDEN = {
    falling_crescent: { name: 'Falling Crescent', weapon: 'sword',      blows: [b('right'), b('left'), b('down', true)],          effect: 'knocked_out' },
    vipers_tongue:    { name: "Viper's Tongue",   weapon: 'sword',      blows: [b('poke'), b('poke'), b('poke', true)],           effect: 'paralysed' },
    millstone:        { name: 'Millstone',        weapon: 'greatsword', blows: [b('right'), b('right'), b('left', true)],         effect: 'confused' },
    bell_ringer:      { name: 'Bell Ringer',      weapon: 'mace',       blows: [b('up', true), b('down', true)],                  effect: 'knocked_out' },
    woodsmans_riddle: { name: "Woodsman's Riddle", weapon: 'axe',       blows: [b('diag_dl'), b('diag_dr'), b('up', true)],       effect: 'confused' },
    wasp_dance:       { name: 'Wasp Dance',       weapon: 'dagger',     blows: [b('poke'), b('left'), b('right'), b('poke')],     effect: 'paralysed' },
    heron_strike:     { name: 'Heron Strike',     weapon: 'spear',      blows: [b('down'), b('poke'), b('poke', true)],           effect: 'paralysed' },
    woodpecker:       { name: 'Woodpecker',       weapon: 'bo',         blows: [b('down'), b('up'), b('down'), b('up', true)],    effect: 'confused' },
    ringing_ears:     { name: 'Ringing Ears',     weapon: 'fists',      blows: [b('left'), b('right'), b('up', true)],            effect: 'knocked_out' },
    shield_bash:      { name: 'Doorknocker',      weapon: 'shield',     blows: [b('poke'), b('poke', true)],                      effect: 'knocked_out' },
};
export const PRACTICE_NEEDED = 12;   // whole runs that landed a blow on a foe
export function hiddenOf(combo) {
    const blows = (combo?.steps ?? []).filter(s => s.kind === 'attack');
    for (const [id, h] of Object.entries(HIDDEN)) {
        if (h.weapon !== combo.weapon || h.blows.length !== blows.length) continue;
        if (h.blows.every((x, i) => x.dir === blows[i].dir && !!x.charged === !!blows[i].charged)) return id;
    }
    return null;
}
// At a training spot, beside a trainer of the weapon: a new secret found → its id (null: none, or known already)
export function discover(stats, combo) {
    const id = hiddenOf(combo); if (!id || stats.hiddenCombos?.[id]) return null;
    (stats.hiddenCombos ??= {})[id] = { practice: 0, revealed: false };
    return id;
}
// A whole run of a combo in a fight (landed at least one blow): practice counted → true when it just became ready
export function practise(stats, combo) {
    const id = hiddenOf(combo), h = id && stats.hiddenCombos?.[id];
    if (!h || h.revealed || h.practice >= PRACTICE_NEEDED) return false;
    return ++h.practice === PRACTICE_NEEDED;
}
export const readyToReveal = (stats, weapon) => Object.entries(stats.hiddenCombos ?? {})
    .filter(([id, h]) => !h.revealed && h.practice >= PRACTICE_NEEDED && HIDDEN[id]?.weapon === weapon).map(([id]) => id);
export function reveal(stats, id) { const h = stats.hiddenCombos?.[id]; if (!h) return null; h.revealed = true; return HIDDEN_EFFECTS[HIDDEN[id].effect]; }
// The effect a combo's last blow carries, once revealed (null otherwise)
export function hiddenEffect(stats, combo) {
    const id = hiddenOf(combo);
    return id && stats.hiddenCombos?.[id]?.revealed ? HIDDEN_EFFECTS[HIDDEN[id].effect] : null;
}

// Training with a trainer (step 5; the user: "gold and in-game time, cheaper with a better relationship — their quests").
// A trainer (a townsfolk npc's `trains: { <weapon>: <highest level taught> }`) raises a weapon's level by one a session.
// relation = how many of the trainer's quests are done: each takes 15% off, at most 45%.
export const TRAIN = { BASE: 40, PER_LEVEL: 45, HOURS: 1, HOURS_PER_LEVEL: 0.5, OFF_PER_QUEST: 0.15, OFF_MAX: 0.45 };
export const relationOf = (stats, npcId, quests) => Object.entries(stats?.questLog ?? {})
    .filter(([id, q]) => q?.status === 'completed' && quests?.[id]?.giver === npcId).length;
export const trainDiscount = relation => Math.min(TRAIN.OFF_MAX, Math.max(0, relation) * TRAIN.OFF_PER_QUEST);
export function trainCheck(stats, weapon, cap, relation = 0) {
    const level = trainingOf(stats, weapon), next = level + 1;
    const price = Math.round((TRAIN.BASE + TRAIN.PER_LEVEL * level) * (1 - trainDiscount(relation)));
    const hours = TRAIN.HOURS + TRAIN.HOURS_PER_LEVEL * level;
    if (level >= Math.min(cap ?? MAX_LEVEL, MAX_LEVEL)) return { reason: level >= MAX_LEVEL ? 'max' : 'cap', level, price, hours };
    if ((stats?.gold ?? 0) < price) return { reason: 'gold', level, price, hours };
    return { reason: null, level, next, price, hours, slots: slotsAt(next), steps: stepsAt(next) };
}
// One session: the gold paid, the hours spent, the level raised. Returns the check (reason set: nothing done).
export function train(stats, weapon, cap, relation = 0) {
    const c = trainCheck(stats, weapon, cap, relation);
    if (c.reason) return c;
    stats.gold -= c.price;
    stats.gameMinutes = (stats.gameMinutes ?? 0) + Math.round(c.hours * 60);
    (stats.comboTraining ??= {})[weapon] = c.next;
    return c;
}

// A step's cost: { vigor, mana, manaPerS }. weapon: the hand's weapon type; two: two-handed.
export function stepCost(step, { weapon = 'fists', off = null, two = false, spellMana = () => 0, skillCost = null } = {}) {
    if (step.kind === 'attack') return { vigor: blowCost(step.hand === 'L' && off ? off : weapon, step.charged ? 1 : 0, two) + (step.lunge ? 2 : 0), mana: 0, manaPerS: 0 };
    if (step.kind === 'skill') return skillCost ? skillCost(step.id) : { vigor: blowCost(weapon, 0.6, two), mana: 0, manaPerS: 0 };
    if (step.kind === 'effect') return { vigor: 0, mana: 0, manaPerS: EFFECTS[step.id]?.manaPerS ?? 0 };
    if (step.kind === 'cast') return { vigor: 0, mana: spellMana(step.id), manaPerS: 0 };
    return { vigor: 0, mana: 0, manaPerS: 0 };
}
// The whole combo's: summed; manaPerS of the effects on at the end (each runs from its step to the end)
export function comboCost(combo, ctx) {
    const t = { vigor: 0, mana: 0, manaPerS: 0 }, pair = ctx?.pair ? PAIRS[ctx.pair] : null;
    let prev = null;
    for (const s of combo.steps) {
        const c = stepCost(s, ctx), pb = pairBonus(pair, prev, s);
        t.vigor += c.vigor * pb.vigor; t.mana += c.mana * pb.mana; t.manaPerS += c.manaPerS * pb.mana;
        prev = s;
    }
    return t;
}

// Weapon pairs (step 7; the user: "dual daggers, dual swords, sword + wand — the Grey"): a combo played with both
// weapons in hand gets the pair's bonus.
//   alternate: a blow from the other hand than the last blow — more damage, less Vigor;
//   mana: casts and effects cost less; afterCast: the blow after a cast hits harder.
export const PAIRS = {
    twin_fangs:  { name: 'Twin Fangs',  hands: ['dagger', 'dagger'], blurb: 'A blow from the other hand than the last: +20% damage, a quarter less Vigor.', alternate: { dmg: 0.2, vigor: 0.75 } },
    twin_blades: { name: 'Twin Blades', hands: ['sword', 'sword'],   blurb: 'A blow from the other hand than the last: +15% damage, less Vigor.',          alternate: { dmg: 0.15, vigor: 0.85 } },
    grey:        { name: 'Grey',        hands: ['sword', 'wand'],    blurb: 'Steel and spell: casts and effects cost a quarter less mana; the blow after a cast +25%.', mana: 0.75, afterCast: 0.25 },
};
export function pairOf(main, off) {
    if (!main || !off) return null;
    for (const [id, p] of Object.entries(PAIRS)) if ((p.hands[0] === main && p.hands[1] === off) || (p.hands[1] === main && p.hands[0] === off)) return id;
    return null;
}
// A step's bonus from the pair: { dmg (added), vigor (×), mana (×) }. prev: the step before (null: the first).
export function pairBonus(pair, prev, step) {
    const out = { dmg: 0, vigor: 1, mana: 1 };
    if (!pair) return out;
    if (step.kind === 'attack') {
        if (pair.alternate && prev?.kind === 'attack' && (prev.hand ?? 'R') !== (step.hand ?? 'R')) { out.dmg += pair.alternate.dmg; out.vigor = pair.alternate.vigor; }
        if (pair.afterCast && prev?.kind === 'cast') out.dmg += pair.afterCast;
    } else if ((step.kind === 'cast' || step.kind === 'effect') && pair.mana) out.mana = pair.mana;
    return out;
}

// What the player may use: { skills: Set, spells: Set, elements: Set, offHand: weapon type or null }
export function canUseStep(step, can) {
    if (step.kind === 'attack') return DIRS.includes(step.dir) && (step.hand !== 'L' || !!can.offHand);
    if (step.kind === 'skill') return can.skills?.has(step.id) ?? false;
    if (step.kind === 'effect') { const e = EFFECTS[step.id]; return !!e && (can.elements?.has(e.element) ?? false); }
    if (step.kind === 'cast') return can.spells?.has(step.id) ?? false;
    return false;
}

// Problems with a combo (empty: it may be saved): too many steps, a step not available, an effect twice, no blow at all
export function validate(combo, { level = 0, can = {} } = {}) {
    const out = [], steps = combo?.steps ?? [];
    if (!combo?.name?.trim()) out.push('A combo needs a name');
    if (combo?.name && combo.name.trim().length > 14) out.push('A short name (14 letters at most)');
    if (!steps.length) out.push('No steps yet');
    if (steps.length > stepsAt(level)) out.push(`At most ${stepsAt(level)} steps — a trainer can teach you more`);
    if (!steps.some(s => s.kind === 'attack' || s.kind === 'skill')) out.push('A combo needs at least one blow');
    const fx = steps.filter(s => s.kind === 'effect').map(s => s.id);
    if (new Set(fx).size !== fx.length) out.push('The same effect twice');
    steps.forEach((s, i) => { if (!canUseStep(s, can)) out.push(`Step ${i + 1}: not one you can use yet`); });
    return out;
}

// Saving: replaces the combo with the same id, else adds it if a slot is free. Returns the saved combo or an error.
export function saveCombo(stats, combo, { can = {} } = {}) {
    const level = trainingOf(stats, combo.weapon), errs = validate(combo, { level, can });
    if (errs.length) return { error: errs[0] };
    const list = (stats.combos ??= []);
    const i = combo.id ? list.findIndex(c => c.id === combo.id) : -1;
    const mine = list.filter(c => c.weapon === combo.weapon && c.id !== combo.id).length;
    if (i < 0 && mine >= slotsAt(level)) return { error: `No free combo slot for this weapon (${slotsAt(level)}) — a trainer can give you more` };
    const saved = { id: combo.id ?? `c${Date.now().toString(36)}${list.length}`, name: combo.name.trim(), weapon: combo.weapon, off: combo.off ?? null, steps: combo.steps.map(s => ({ ...s })) };
    if (i >= 0) list[i] = saved; else list.push(saved);
    return { combo: saved };
}
export const removeCombo = (stats, id) => { const l = stats.combos ?? []; const i = l.findIndex(c => c.id === id); if (i >= 0) l.splice(i, 1); return i >= 0; };
export const comboById = (stats, id) => (stats.combos ?? []).find(c => c.id === id) ?? null;

// Playing (one step per press): a run { combo, i, effects: Set } — next(run) gives the step to play and moves on;
// effects on at step i stay on to the end; the run is over after the last step (or when broken by a hit).
export const startRun = combo => ({ id: combo.id, combo, i: 0, effects: new Set(), done: false });
export function nextStep(run) {
    if (!run || run.done) return null;
    const s = run.combo.steps[run.i++];
    if (s?.kind === 'effect') run.effects.add(s.id);
    if (run.i >= run.combo.steps.length) run.done = true;
    return s ?? null;
}
// A blow's bonus from the effects on: { dmg (×), statuses [ids] }
export function effectBonus(effects) {
    let dmg = 1; const statuses = [];
    for (const id of effects ?? []) { const e = EFFECTS[id]; if (!e) continue; dmg += e.dmg; if (e.onHit) statuses.push(e.status); }
    return { dmg, statuses };
}
// The label a step shows on its card
export function stepLabel(step, names = {}) {
    const D = { right: '→', left: '←', down: '↓', up: '↑', diag_dl: '↙', diag_dr: '↘', diag_ul: '↖', diag_ur: '↗', poke: '•' };
    if (step.kind === 'attack') return `${step.hand === 'L' ? 'L ' : ''}${D[step.dir] ?? '?'}${step.charged ? ' charged' : ''}${step.lunge ? ' + step' : ''}`;
    if (step.kind === 'effect') return EFFECTS[step.id]?.label ?? step.id;
    return names[step.id] ?? step.id;
}
