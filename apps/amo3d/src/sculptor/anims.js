// The Sculptor's animations (0.64, the user 2026-12-12: "use the Sculptor to check animations, integrate the missing and
// those of mobs"): every motion the game plays, on a loop, so each can be looked at (slowed down, frozen, from any side).
// HERO: for a body on character.js — each entry { label, group, len (s, the loop), state(k, n) → update()'s state } with k
// 0…1 through the loop and n the loop's count (a combo alternates). weapon: what the hands hold while it plays.
import { weapons as weaponRules } from '@rules';
import { ATTACKS, attackDir, DIRECTIONS, DIR_LABEL, COMBOS, comboAt, comboLen, lungeAt, LUNGE_M } from '../content/models/strikes.js';

const { WEAPON_TYPES } = weaponRules;
const STRIKE_S = 0.32;   /* (player.js STRIKE_TIME) */
const after = (k, a) => (k < a ? k / a : null);   /* the motion in the first part of the loop, then a rest */

export const WEAPONS = ['fists', 'sword', 'greatsword', 'claymore', 'battleaxe', 'whip', 'flail', 'dagger', 'axe', 'mace', 'spear', 'bo', 'staff', 'wand', 'bow', 'crossbow', 'torch', 'pickaxe', 'sickle', 'rod'];
export const OFFHANDS = ['', 'shield', 'dagger', 'sword', 'torch'];

const move = (id, len, extra = {}) => ({ len, state: k => ({ move: { id, k: Math.min(1, k * 1.25), hand: 'R' }, ...extra }) });
const STYLE_MOVES = {
    parry: 'Parry', riposte: 'Riposte', stab: 'Backstab', guard: 'Steady advance', cleave: 'Cleave', sweep: 'Sweep', overhead: 'Overhead blow',
    sidelong: 'Sidelong blow', chop: 'Chop', haymaker: 'Haymaker', grab: 'Grab and throw', headbutt: 'Headbutt', roar: 'Roar', wall: 'Shield wall',
    twirl: 'Staff twirl', channel: 'Channel', raise: 'Staff raised', flourish: 'Wand flourish', aim: 'Steady aim', vanish: 'Vanish', beckon: 'Taunt',
    spinhigh: 'Whirlwind', cross: 'Cross cut', loose: 'Bow loosed', bowshot: 'Bow: shot and reload (nock, draw)', xbow: 'Crossbow: shot, crank, new bolt', throw: 'Throw (a stone)', change: 'The change (werewolf)', land: 'Leaping strike', kneel: 'Kneel (pick, skin)',
};

export const HERO = {
    idle: { label: 'Idle (fidgets after 6 s)', group: 'Move', len: 1, state: () => ({}) },
    walk: { label: 'Walk', group: 'Move', len: 1, state: () => ({ speed: 1.8 }) },
    run: { label: 'Run', group: 'Move', len: 1, state: () => ({ speed: 5.5, sprinting: true }) },
    limp: { label: 'Walk, badly hurt (limp)', group: 'Move', len: 1, state: () => ({ speed: 1.8, limp: 1 }) },
    startstop: { label: 'Start and stop', group: 'Move', len: 3, state: k => ({ speed: k < 0.5 ? 4 : 0 }) },
    turn: { label: 'Run in a circle (lean)', group: 'Move', len: 1, state: () => ({ speed: 5.5, sprinting: true }), spinRate: 2.2 },
    jump: { label: 'Jump', group: 'Move', len: 1.4, state: k => (k < 0.6 ? { hopK: k / 0.6 } : { landing: { k: (k - 0.6) / 0.3, heavy: false } }) },
    jumpheavy: { label: 'Landing from high', group: 'Move', len: 1.8, state: k => (k < 0.35 ? { fallV: -12 } : { landing: { k: (k - 0.35) / 0.5, heavy: true } }) },
    fall: { label: 'Falling', group: 'Move', len: 1, state: () => ({ fallV: -12 }) },
    roll: { label: 'Dodge roll', group: 'Move', len: 1.2, state: k => ({ rollK: after(k, 0.45) }) },
    swim: { label: 'Swim', group: 'Water', len: 1, state: () => ({ swim: { moving: true } }) },
    tread: { label: 'Tread water', group: 'Water', len: 1, state: () => ({ swim: { moving: false } }) },
    dive: { label: 'Dive', group: 'Water', len: 1, state: () => ({ swim: { moving: true, dive: true } }) },
    seated: { label: 'In the saddle', group: 'Move', len: 1, state: () => ({ seated: true }) },
    hurt: { label: 'Hit (flinch), front / left / right', group: 'Hurt', len: 1.2, state: (k, n) => ({ hurtK: after(k, 0.33), hurtSide: [0, 1, -1][n % 3] }) },
    death: { label: 'Death', group: 'Hurt', len: 2.4, state: () => ({}), death: true },
    look: { label: 'Looking at someone', group: 'Move', len: 4, state: k => ({ look: { x: Math.sin(k * Math.PI * 2) * 3, z: 2.5 } }) },
    strike: { label: 'Basic hit (the weapon held)', group: 'Fight', len: 0.9, strike: true },
    bowaim: { label: 'Bow — aim (the draw grows)', group: 'Fight', len: 1.2, state: k => ({ move: { id: 'bowdraw', k: Math.min(0.99, k), hand: 'R' } }) },
    bowstalk: { label: 'Bow — aim while walking', group: 'Fight', len: 1.2, state: k => ({ speed: 1.6, move: { id: 'bowdraw', k: 0.9, hand: 'R' } }) },
    sheathe: { label: 'Sword put away (flourish)', group: 'Fight', len: 1.1, state: k => ({ putK: k }) },
    plunge: { label: 'Jump attack (plunge)', group: 'Fight', len: 1.4, state: k => (k < 0.6 ? { hopK: k / 0.6, plunge: true } : { landing: { k: (k - 0.6) / 0.3, heavy: false } }) },
    combo: { label: 'Basic hit — combo (1, 2)', group: 'Fight', len: 0.7, strike: true, combo: true },
    strikeL: { label: 'Basic hit — off hand', group: 'Fight', len: 0.9, strike: true, hand: 'L' },
    ...Object.fromEntries(DIRECTIONS.map(d => [`dir_${d}`, { label: DIR_LABEL[d], group: 'Attacks — the weapon held, right hand', len: 1, dir: d }])),
    ...Object.fromEntries(DIRECTIONS.map(d => [`dirS_${d}`, { label: `${DIR_LABEL[d]} + step`, group: 'Attacks with a step forward', len: 1.2, dir: d, lunge: 1 }])),
    ...Object.fromEntries(DIRECTIONS.map(d => [`dirL_${d}`, { label: DIR_LABEL[d], group: 'Attacks — the left hand', len: 1, dir: d, hand: 'L' }])),
    ...Object.fromEntries(Object.entries(ATTACKS).map(([id, a]) => [`atk_${id}`, { label: a.label, group: 'Every attack', len: 1, atk: id }])),
    ...Object.fromEntries(Object.entries(COMBOS).map(([id, c]) => [`cmb_${id}`, { label: c.label, group: 'Combos', len: comboLen(c) + 0.5, combo2: c }])),
    block: { label: 'Shield up', group: 'Fight', len: 1.2, state: k => ({ blockK: Math.min(1, Math.sin(k * Math.PI) * 2) }) },
    cast: { label: 'Cast', group: 'Magic', len: 1.2, state: k => ({ castK: after(k, 0.5) }) },
    incant: { label: 'Incantation', group: 'Magic', len: 3, state: k => ({ castK: after(k, 0.8), incant: true }) },
    ...Object.fromEntries(Object.entries(STYLE_MOVES).map(([id, label]) => [`move_${id}`, { label, group: 'Style moves', ...move(id, 1.3) }])),
    /* (0.64 A4) the work at a node, as the game plays it (main.js TOOL_MOVE) — hold the tool in the right hand */
    work_pickaxe: { label: 'Pickaxe at the ore (hold the pickaxe)', group: 'Work', ...move('overhead', 0.75 / 0.8) },
    work_axe: { label: 'Axe at the wood (hold the axe)', group: 'Work', ...move('chop', 0.7 / 0.8) },
    work_sickle: { label: 'Sickle at the reeds (hold the sickle)', group: 'Work', ...move('reap', 0.7 / 0.8) },
    work_rod: { label: 'Casting the line (hold the rod)', group: 'Work', ...move('castline', 1.4 / 0.8) },
    work_kneel: { label: 'Kneel to pick or skin', group: 'Work', ...move('kneel', 1.1 / 0.8) },
};
// an attack by direction (for the weapon held) or by name: played as a skill plays it (a move 'atk:<id>')
export function attackState(def, k, type, offType) {
    if (def.combo2) { const c = comboAt(def.combo2, type, k * def.len); return c?.id ? { move: { id: `atk:${c.id}`, k: Math.min(1, c.k), hand: 'R', lunge: c.lunge }, travel: c.travel } : {}; }
    const id = def.atk ?? attackDir(def.hand === 'L' ? offType || type : type, def.dir);
    const ka = after(k, 0.45) ?? 1;
    return id ? { move: { id: `atk:${id}`, k: ka, hand: def.hand ?? 'R', lunge: def.lunge ?? 0 }, travel: def.lunge ? lungeAt(ka) * LUNGE_M * def.lunge : 0 } : {};
}
// the basic hit's state for the weapon held (thrusting weapons stab: weapons.js anim)
export function strikeState(def, k, n, type) {
    const s = after(k, STRIKE_S / def.len), hand = def.hand ?? 'R';
    return { strikeK: s, strikeHand: hand, thrust: WEAPON_TYPES[type]?.anim === 'thrust', strikeCombo: def.combo ? 1 + (n % 2) : 1 };
}

// a creature's animations on the stage: anims { id: { label, len, at(k, n) → its motion's state, fall? (s to fall dead) } } and
// step(d, state, dt) — the creature's own animate function (wolf.js animateWolf, animals.js animateAnimal…), as the game plays it
export function creatureDriver(d, anims, step) {
    const KEEP = ['t', 'phase', 'legPh', 'graze', 'fly', 'flash', 'gait'];   /* (what runs on from frame to frame; the rest is the animation's own each frame) */
    let mem = { t: 0, phase: 0, legPh: 0, graze: 0, fly: 0, flash: 0 };
    return { anims, animate(id, k, n, dt) {
        const A = anims[id]; if (!A) return;
        const keep = Object.fromEntries(KEEP.map(q => [q, mem[q]]));
        mem = { speed: 0, state: 'idle', timer: 0, guard: 0, swingT: 0, stagger: 0, ...keep, ...A.at(k, n) }; mem.t += dt;
        step(d, mem, dt);
        d.root.rotation.z = A.fall ? (Math.PI / 2) * Math.min(1, (k * A.len) / A.fall) : 0;
    } };
}
// the horse's gaits (horse.js update(dt, speed): the stride by the speed)
export const HORSE_ANIMS = { idle: { label: 'Standing', len: 2, at: () => ({ speed: 0 }) }, walk: { label: 'Walk', len: 2, at: () => ({ speed: 1.6 }) },
    trot: { label: 'Trot', len: 2, at: () => ({ speed: 4 }) }, canter: { label: 'Canter', len: 2, at: () => ({ speed: 6.5 }) }, gallop: { label: 'Gallop', len: 2, at: () => ({ speed: 10 }) } };
// the rig a builder left on a creature's root (deer.js, werewolf.js, beast.js, balrog.js, shadowSoldier.js — userData.rig), found
// under whatever the Sculptor wrapped it in
export function rigOf(root) { let r = root.userData?.rig ?? null; if (!r) root.traverse(o => { if (!r && o.userData?.rig) r = o.userData.rig; }); return r; }
