// Animals (amo ENEMY_TYPES, numbers unchanged): one code-built body per kind and one small brain.
//   shy      — rabbit, fox, crow, farm animals: graze / wander near home, bolt from you (amo fleeRadius)
//   fighter  — feral boar, black and grizzly bear: wander; come for you inside their sight, wind up, strike
// Built on the shared enemy core (health, loot, XP, statuses, nameplate, respawn, online sharing).
import * as THREE from 'three';
import { createEnemyCore, PX, CORPSE_S } from './enemyCore.js';
import { flat } from '../../engine/lib.js';
import { sfx } from '../../engine/sfx.js';
import { buildAnimalV2 } from '../models/v2/creatures.js';
import { poseWing } from '../models/v2/wild.js';
import { stride, legAt, footOf, COW_GAITS, BOAR_GAITS, FOX_GAITS, RABBIT_GAITS, CROC_GAITS, LIZARD_GAITS, WOLF_GAITS, DEER_GAITS, SHEEP_GAITS, BEAR_GAITS, SCURRY_GAITS } from '../models/gaits.js';

export const NAMES = { rabbit: 'Rabbit', forest_fox: 'Fox', crow: 'Crow', feral_boar: 'Feral Boar', black_bear: 'Black Bear', grizzly_bear: 'Grizzly Bear',
    sheep: 'Sheep', cow: 'Cow', pig: 'Pig', chicken: 'Chicken', goat: 'Goat',
    squirrel: 'Squirrel', chipmunk: 'Chipmunk', rat: 'Rat', dog: 'Dog', snake: 'Snake', crocodile: 'Crocodile',
    // (2026-12-05, autonomous run 2: the rest of amo's animals on v2 bodies)
    boar: 'Wild Boar', corrupted_boar: 'Corrupted Boar', giant_rat: 'Giant Rat', stray_cat: 'Stray Cat', hollow_cat: 'Hollow Cat',
    lion: 'Lion', lioness: 'Lioness', field_mouse: 'Field Mouse', white_mouse: 'White Mouse', shiba: 'Shiba', turkey: 'Turkey',
    llama: 'Llama', polar_bear: 'Polar Bear', arctic_fox: 'Arctic Fox', void_fox: 'Void Fox', elk: 'Elk', corrupted_elk: 'Corrupted Elk',
    dark_deer: 'Dark Stag', dark_deer_doe: 'Dark Doe', corrupted_deer: 'Corrupted Deer', corrupted_rabbit: 'Corrupted Rabbit',
    bird_bluejay: 'Blue Jay', bird_sparrow: 'Sparrow', bird_robin: 'Robin', bird_cardinal: 'Cardinal', bird_eagle: 'Eagle',
    bird_brown: 'Thrush', bird_black: 'Blackbird', bird_blue: 'Bluebird', bird_white: 'Dove', carrion_crow: 'Carrion Crow',
    heron: 'Heron', plague_heron: 'Plague Heron', vulture: 'Vulture', ash_vulture: 'Ash Vulture', giant_frog: 'Giant Frog',
    rot_frog: 'Rot Frog', fire_lizard: 'Fire Lizard', ember_lizard: 'Ember Lizard', crocodile_old: 'Goofy Crocodile', fire_lizard_old: 'Goofy Fire Lizard', ember_lizard_old: 'Goofy Ember Lizard', glow_moth: 'Glow Moth', blight_moth: 'Blight Moth' };   // (2026-11-27, the user: squirrels, chipmunks, dogs like German shepherds, rats, snakes, crocodiles)
// size (body length), height of the back, colours, and a few features
const KINDS = {
    rabbit:       { len: 0.32, h: 0.22, fur: 0x9a8a72, belly: 0xe0d6c4, ears: 'long', tail: 'puff', legs: 0.08 },
    forest_fox:    { len: 0.6, h: 0.38, fur: 0xc0582a, belly: 0xf0e2c8, legC: 0x3a2418, ears: 'point', tail: 'brush', legs: 0.2, snout: 0.16, underside: true },
    feral_boar:   { len: 0.95, h: 0.62, fur: 0x4a3a2c, belly: 0x3a2e24, ears: 'small', tail: 'thin', legs: 0.26, snout: 0.18, tusks: true, bristle: true },
    black_bear:    { len: 1.35, h: 0.95, fur: 0x24242c, belly: 0x2e2c32, head: 0x2a2a32, ears: 'round', tail: 'stub', legs: 0.42, snout: 0.16, hump: true },
    plague_rat:   { len: 0.72, h: 0.4, fur: 0x5a5a3e, belly: 0x4a4a32, ears: 'round', tail: 'thin', legs: 0.14, snout: 0.15 },   // (the Plague Rat's v2 body — beasts, bodies2.js)
    frost_bear:   { len: 1.95, h: 1.36, fur: 0xe8eef4, belly: 0xd4dee8, ears: 'round', tail: 'stub', legs: 0.58, snout: 0.2, hump: true },   // (the Frost Bear's v2 body — beasts, bodies2.js; not an animal of the world)
    grizzly_bear:  { len: 1.55, h: 1.08, fur: 0x5e4232, belly: 0x4a3426, head: 0x7a5a40, legC: 0x4a3226, ears: 'round', tail: 'stub', legs: 0.48, snout: 0.18, hump: true },
    sheep:         { len: 0.85, h: 0.62, fur: 0xeee6d6, belly: 0xe2dac8, head: 0x6a625c, legC: 0x6a625c, ears: 'side', tail: 'stub', legs: 0.3, wool: true },
    cow:          { len: 1.4, h: 1.0, fur: 0xf0ece4, belly: 0xe0dcd2, patches: 0x2a2220, ears: 'side', tail: 'thin', legs: 0.5, snout: 0.16, horns: 'short' },
    pig:          { len: 0.85, h: 0.44, girth: 1.3, fur: 0xe8979a, belly: 0xd88a8c, ears: 'flop', tail: 'curl', legs: 0.2, snout: 0.12 },   // (lower and stockier — the user's note: "pigs have shorter legs")
    goat:          { len: 0.75, h: 0.62, fur: 0xe8e2d2, belly: 0xd8d0be, legC: 0xd8d0be, hornC: 0x6a665e, ears: 'side', tail: 'stub', legs: 0.34, horns: 'curve', beard: true },
    squirrel:      { len: 0.24, h: 0.15, fur: 0xb4562e, belly: 0xf0e2c8, tailC: 0x8a3a22, ears: 'point', tail: 'bushy', tailK: 1.25, legs: 0.06, snout: 0.03, underside: true },
    chipmunk:      { len: 0.17, h: 0.11, fur: 0xb86a3e, belly: 0xece0c8, tailC: 0x8a847c, ears: 'round', tail: 'bushy', tailK: 0.8, legs: 0.05, snout: 0.025, stripes: 0x3a2c22, underside: true },
    rat:           { len: 0.22, h: 0.11, fur: 0x7a6e64, belly: 0xc4bcb0, ears: 'round', tail: 'long', tailC: 0x4a4850, legs: 0.05, snout: 0.05, underside: true },
    dog:          { len: 0.85, h: 0.6, fur: 0xb5793c, belly: 0xd8a868, ears: 'point', tail: 'brush', legs: 0.2, snout: 0.2, saddle: 0x1c1612 },   // (a German shepherd: tan, a black saddle)
    crocodile:     { len: 1.9, h: 0.32, girth: 1.15, fur: 0x4e5e36, belly: 0xc8c08a, ears: 'none', tail: 'thick', legs: 0.14, snout: 0.5, flathead: true, scutes: 0x34421f, underside: true },
    snake:         { snake: true, len: 1.3, h: 0.05, fur: 0xd2662c, belly: 0xe8d0a0, pattern: 0x8a2e1a },
    chicken:       { bird: true, len: 0.24, h: 0.26, fur: 0xb8682e, comb: 0xc82a2a, beakC: 0xe0b040 },
    crow:          { bird: true, len: 0.26, h: 0.24, fur: 0x2a2e38, beakC: 0x34363e, flies: true },
    // (2026-12-05) the rest of amo's animals. New features: neck (the head raised), antlers, mane, eyeC (glowing eyes of the
    // corrupted), earK (bigger ears), legK (a wader's legs), frog (bulging eyes), moth/hover/wingK (flutters, always aloft),
    // fanK (a turkey's fan), tail 'cat' and 'none'
    boar:          { len: 0.9, h: 0.58, fur: 0x6a5240, belly: 0x5a4434, ears: 'small', tail: 'thin', legs: 0.25, snout: 0.17, tusks: true, bristle: true },
    corrupted_boar: { len: 1.0, h: 0.64, fur: 0x3a2a40, belly: 0x2a2030, ears: 'small', tail: 'thin', legs: 0.27, snout: 0.18, tusks: true, bristle: true, eyeC: 0xb050ff },
    giant_rat:     { len: 0.62, h: 0.3, fur: 0x5e544c, belly: 0xa89e92, ears: 'round', tail: 'long', tailC: 0x6a5a5a, legs: 0.11, snout: 0.12, underside: true, eyeC: 0xc83a2a },
    stray_cat:     { len: 0.44, h: 0.21, fur: 0xa08a76, belly: 0xe8e0d4, ears: 'point', earK: 1.25, tail: 'cat', legs: 0.065, snout: 0.012, underside: true },
    hollow_cat:    { len: 0.48, h: 0.23, fur: 0x2a2234, belly: 0x3a3044, ears: 'point', earK: 1.3, tail: 'cat', legs: 0.07, snout: 0.012, eyeC: 0x9a60ff },
    lion:          { len: 1.45, h: 0.95, fur: 0xc8964e, belly: 0xe0c08a, ears: 'round', tail: 'thin', legs: 0.36, snout: 0.15, mane: 0x6a3e1e, underside: true },
    lioness:       { len: 1.35, h: 0.86, fur: 0xc89a58, belly: 0xe4c896, ears: 'round', tail: 'thin', legs: 0.32, snout: 0.15, underside: true },
    field_mouse:   { len: 0.1, h: 0.055, fur: 0x8a7a68, belly: 0xd8ccb8, ears: 'round', earK: 1.6, tail: 'long', tailC: 0xb89a8a, legs: 0.025, snout: 0.012, underside: true },
    white_mouse:   { len: 0.1, h: 0.055, fur: 0xf0ece6, belly: 0xfaf6f2, ears: 'round', earK: 1.6, tail: 'long', tailC: 0xe0a8a8, legs: 0.025, snout: 0.012, eyeC: 0xc83a4a },
    shiba:         { len: 0.62, h: 0.4, fur: 0xd0803a, belly: 0xf2e6d0, ears: 'point', tail: 'curl', tailK: 2.6, legs: 0.15, snout: 0.13, underside: true },
    turkey:        { bird: true, len: 0.42, h: 0.42, fur: 0x4a3a2c, comb: 0xc83a2a, beakC: 0xc8a040, fanK: 1.3 },
    llama:         { len: 1.0, h: 0.95, fur: 0xe8dcc8, belly: 0xdcd0bc, ears: 'point', earK: 1.5, tail: 'stub', legs: 0.22, snout: 0.1, neck: 0.55, wool: true, grazes: true },
    polar_bear:    { len: 1.8, h: 1.22, fur: 0xf0f0ea, belly: 0xe4e4dc, ears: 'round', tail: 'stub', legs: 0.55, snout: 0.22 },
    arctic_fox:    { len: 0.55, h: 0.34, fur: 0xf0f2f6, belly: 0xffffff, legC: 0xe0e4ea, ears: 'point', tail: 'brush', legs: 0.18, snout: 0.14 },
    void_fox:      { len: 0.62, h: 0.4, fur: 0x3a2a52, belly: 0x5a4a72, legC: 0x1e1630, ears: 'point', tail: 'brush', legs: 0.2, snout: 0.16, eyeC: 0xc070ff },
    elk:           { len: 1.5, h: 1.2, fur: 0x8a6a48, belly: 0x6a5038, head: 0x5a4430, legC: 0x4a3828, ears: 'point', tail: 'stub', legs: 0.26, snout: 0.22, antlers: 'elk', neck: 0.22 },
    corrupted_elk: { len: 1.55, h: 1.22, fur: 0x342c40, belly: 0x24202e, head: 0x2a2434, legC: 0x1e1a26, hornC: 0x5a4a6a, ears: 'point', tail: 'stub', legs: 0.27, snout: 0.22, antlers: 'elk', neck: 0.22, eyeC: 0xb050ff },
    dark_deer:     { len: 1.1, h: 0.95, fur: 0x4a3426, belly: 0x8a7058, ears: 'point', tail: 'stub', legs: 0.18, snout: 0.18, antlers: 'deer', neck: 0.16 },
    dark_deer_doe: { len: 1.0, h: 0.88, fur: 0x52392a, belly: 0x8a7058, ears: 'point', tail: 'stub', legs: 0.17, snout: 0.17, neck: 0.14 },
    corrupted_deer: { len: 1.1, h: 0.95, fur: 0x30283a, belly: 0x4a405a, hornC: 0x4a3a5a, ears: 'point', tail: 'stub', legs: 0.18, snout: 0.18, antlers: 'deer', neck: 0.16, eyeC: 0xb050ff },
    corrupted_rabbit: { len: 0.34, h: 0.23, fur: 0x4a3458, belly: 0x6a5478, ears: 'long', tail: 'puff', legs: 0.08, eyeC: 0xd060ff },
    bird_bluejay:  { bird: true, len: 0.2, h: 0.19, fur: 0x3a6ab8, beakC: 0x2a2a2a, flies: true },
    bird_sparrow:  { bird: true, len: 0.15, h: 0.15, fur: 0x8a6a4a, beakC: 0x4a3a2a, flies: true },
    bird_robin:    { bird: true, len: 0.17, h: 0.17, fur: 0x5a4a40, beakC: 0xd0a030, breast: 0xc8502a, flies: true },
    bird_cardinal: { bird: true, len: 0.18, h: 0.18, fur: 0xc02a2a, beakC: 0xe08a2a, comb: 0xa01e1e, flies: true },
    bird_eagle:    { bird: true, len: 0.55, h: 0.45, fur: 0x4a3424, beakC: 0xe0b040, flies: true },
    bird_brown:    { bird: true, len: 0.18, h: 0.17, fur: 0x7a5a3a, beakC: 0x3a2a1a, flies: true },
    bird_black:    { bird: true, len: 0.2, h: 0.19, fur: 0x1e1e24, beakC: 0xe0a030, flies: true },
    bird_blue:     { bird: true, len: 0.16, h: 0.16, fur: 0x3a5ad0, beakC: 0x2a2a2a, flies: true },
    bird_white:    { bird: true, len: 0.24, h: 0.22, fur: 0xeeeeea, beakC: 0xd8a0a0, flies: true },
    carrion_crow:  { bird: true, len: 0.3, h: 0.27, fur: 0x1a1c24, beakC: 0x2a2a30, eyeC: 0xc8302a, flies: true },
    heron:         { bird: true, len: 0.5, h: 0.95, fur: 0xb0b8c4, beakC: 0xd8b040, neck: 0.32, legK: 2.2, flies: true },
    plague_heron:  { bird: true, len: 0.5, h: 0.95, fur: 0x3a4a34, beakC: 0x6a7a3a, neck: 0.32, legK: 2.2, eyeC: 0xc0e040, flies: true },
    vulture:       { bird: true, len: 0.55, h: 0.5, fur: 0x3a2e28, beakC: 0xd8c8a0, comb: 0xc89a8a, flies: true },
    ash_vulture:   { bird: true, len: 0.58, h: 0.52, fur: 0x2a2422, beakC: 0x8a8070, comb: 0x6a3a2a, eyeC: 0xe0602a, flies: true },
    giant_frog:    { len: 0.4, h: 0.13, girth: 1.95, fur: 0x4a7a3a, belly: 0xd0d098, ears: 'none', tail: 'none', legs: 0.1, frog: true, underside: true },
    rot_frog:      { len: 0.48, h: 0.15, girth: 1.95, fur: 0x3a4a22, belly: 0x8a8a5a, ears: 'none', tail: 'none', legs: 0.1, frog: true, underside: true, eyeC: 0xc0e040 },
    fire_lizard:   { len: 0.6, h: 0.13, girth: 1.6, fur: 0xc8582a, belly: 0xe8b060, ears: 'none', tail: 'thick', legs: 0.06, snout: 0.1, flathead: true, underside: true },
    ember_lizard:  { len: 0.8, h: 0.17, girth: 1.6, fur: 0x7a2a1a, belly: 0xe07030, ears: 'none', tail: 'thick', legs: 0.08, snout: 0.13, flathead: true, scutes: 0x3a1a10, underside: true, eyeC: 0xffa030 },
    // (2026-12-28, the user: "keep the current crocodile model, we'll include it as Easter egg, also keep the current lizards")
    crocodile_old: { len: 1.9, h: 0.32, girth: 1.15, fur: 0x4e5e36, belly: 0xc8c08a, ears: 'none', tail: 'thick', legs: 0.14, snout: 0.5, flathead: true, scutes: 0x34421f, underside: true },
    fire_lizard_old: { len: 0.6, h: 0.13, girth: 1.6, fur: 0xc8582a, belly: 0xe8b060, ears: 'none', tail: 'thick', legs: 0.06, snout: 0.1, flathead: true, underside: true },
    ember_lizard_old: { len: 0.8, h: 0.17, girth: 1.6, fur: 0x7a2a1a, belly: 0xe07030, ears: 'none', tail: 'thick', legs: 0.08, snout: 0.13, flathead: true, scutes: 0x3a1a10, underside: true, eyeC: 0xffa030 },
    glow_moth:     { bird: true, moth: true, len: 0.12, h: 0.1, fur: 0xc8e8b0, beakC: 0xa8c890, flies: true, hover: 1.6, wingK: 1.7 },
    blight_moth:   { bird: true, moth: true, len: 0.2, h: 0.16, fur: 0x4a5a2a, beakC: 0x3a4a1a, flies: true, hover: 1.4, wingK: 1.7, eyeC: 0xc0e040 },
};
// (2026-12-26) the kinds with their own anatomy (models/v2/wild.js), and the foxes' jointed legs
for (const [k, sh] of [['feral_boar', 'boar'], ['boar', 'boar'], ['corrupted_boar', 'boar'], ['cow', 'cow'], ['rabbit', 'rabbit'], ['corrupted_rabbit', 'rabbit'], ['pig', 'pig'], ['crocodile', 'croc'], ['fire_lizard', 'lizard'], ['ember_lizard', 'lizard'],
    ['sheep', 'sheep'], ['goat', 'goat'], ['dog', 'dog'], ['shiba', 'dog'], ['black_bear', 'bear'], ['grizzly_bear', 'bear'], ['polar_bear', 'bear'], ['frost_bear', 'bear'], ['stray_cat', 'cat'], ['hollow_cat', 'cat'], ['lion', 'lion'], ['lioness', 'lion'], ['llama', 'llama'],
    ['elk', 'cervid'], ['corrupted_elk', 'cervid'], ['dark_deer', 'cervid'], ['dark_deer_doe', 'cervid'], ['corrupted_deer', 'cervid'],
    ['squirrel', 'rodent'], ['chipmunk', 'rodent'], ['rat', 'rodent'], ['giant_rat', 'rodent'], ['plague_rat', 'rodent'], ['field_mouse', 'rodent'], ['white_mouse', 'rodent'],
    ['snake', 'snake'], ['heron', 'heron'], ['plague_heron', 'heron'], ['turkey', 'turkey'], ['giant_frog', 'frog'], ['rot_frog', 'frog'], ['glow_moth', 'moth'], ['blight_moth', 'moth']]) KINDS[k].shape = sh;
// (2026-12-28, the user: "do all the animals you can" — models/v2/wild2.js; colours after the sheets)
Object.assign(KINDS.stray_cat, { fur: 0xdc9048, belly: 0xf2e6cc, stripe: 0xb05a24 });
Object.assign(KINDS.black_bear, { bear: 'black', muzzle: 0x7a5a48 }); Object.assign(KINDS.grizzly_bear, { bear: 'grizzly', fur: 0x4a3024, head: 0x86694a, muzzle: 0xa89070 });
Object.assign(KINDS.polar_bear, { bear: 'white', muzzle: 0xe0ddd2 }); Object.assign(KINDS.frost_bear, { bear: 'white', muzzle: 0xcfdae6 }); KINDS.elk.kind = 'elk';
for (const k of ['rat', 'giant_rat', 'plague_rat', 'field_mouse', 'white_mouse']) KINDS[k].rodent = 'rat'; for (const k of ['field_mouse', 'white_mouse']) KINDS[k].mouse = true;
Object.assign(KINDS.squirrel, { rodent: 'squirrel' }); Object.assign(KINDS.chipmunk, { rodent: 'chipmunk', stripe: 0x3a2c22 }); Object.assign(KINDS.plague_rat, { tailC: 0x6a6a4a, skin: 0x8a8a5a, belly: 0x7a7a52 });
Object.assign(KINDS.snake, { fur: 0xc4552a, belly: 0xe0b878, stripe: 0xb0401e });
for (const K of Object.values(KINDS)) if (K.bird && K.flies && !K.moth && !K.neck) K.shape = 'bird';
Object.assign(KINDS.chicken, { shape: 'hen', legC: 0xd8a040 });
for (const k of ['forest_fox', 'arctic_fox', 'void_fox']) KINDS[k].foxy = true;
for (const k of ['bird_sparrow', 'bird_robin', 'bird_cardinal', 'bird_brown', 'bird_blue', 'bird_bluejay', 'bird_white', 'bird_black']) KINDS[k].beakK = 0.6;
KINDS.ember_lizard.armour = true;
const GAITS = { boar: BOAR_GAITS, cow: COW_GAITS, rabbit: RABBIT_GAITS, pig: BOAR_GAITS, croc: CROC_GAITS, lizard: LIZARD_GAITS, sheep: SHEEP_GAITS, goat: SHEEP_GAITS, dog: WOLF_GAITS, bear: BEAR_GAITS, cat: FOX_GAITS, lion: WOLF_GAITS, llama: COW_GAITS, rodent: SCURRY_GAITS, frog: RABBIT_GAITS, cervid: DEER_GAITS };
const FIGHTERS = new Set(['feral_boar', 'black_bear', 'grizzly_bear', 'snake', 'crocodile', 'crocodile_old']);

// Character models: New (2026-11-26, LAYERS_PLAN step 6) — each kind's v2 body over the same joints (models/v2/creatures.js,
// shaped in the Sculptor): the classic pieces go (a bird's wings stay as joints, unseen)
export function build(kind, { layer = kind } = {}) {   // (layer: a Library clone's own)
    const d = buildClassic(kind);
    const joints = new Set([d.parts.wingL, d.parts.wingR].filter(Boolean)), old = [];
    d.root.traverse(o => { if (o.isMesh) old.push(o); });
    for (const o of old) { if (joints.has(o)) o.visible = false; else { o.parent.remove(o); o.geometry.dispose(); } }
    buildAnimalV2(d, kind, layer);
    d.root.traverse(o => { if (o.isMesh && o.visible) o.castShadow = true; });
    return d;
}
function buildClassic(kind) {
    const K = KINDS[kind], root = new THREE.Group(), body = new THREE.Group(), parts = { legs: [] };
    root.add(body);
    const M = { fur: flat(K.fur), belly: flat(K.belly ?? K.fur), dark: flat(0x1a1410), head: flat(K.head ?? K.fur), horn: flat(K.hornC ?? 0xd8ccb0), leg: flat(K.legC ?? K.fur), tail: flat(K.tailC ?? K.fur) };
    const add = (geo, m, x = 0, y = 0, z = 0, parent = body) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
    if (K.bird) {
        body.position.y = K.h * (K.legK ? 0.62 : 0.55);
        add(new THREE.SphereGeometry(K.len * 0.5, 8, 6), M.fur).scale.set(0.8, 0.8, 1.2);
        parts.headY = K.h * 0.35 + (K.neck ?? 0); parts.head = new THREE.Group(); parts.head.position.set(0, parts.headY, K.len * 0.42); body.add(parts.head);
        add(new THREE.SphereGeometry(K.len * 0.28, 8, 6), M.fur, 0, 0, 0, parts.head);
        add(new THREE.ConeGeometry(0.025, 0.08, 4).rotateX(Math.PI / 2), flat(K.beakC ?? 0xe0a030), 0, -0.01, K.len * 0.3, parts.head);
        if (K.comb) add(new THREE.BoxGeometry(0.02, 0.05, 0.07), flat(K.comb), 0, K.len * 0.25, 0, parts.head);
        for (const s of [1, -1]) {
            const w = add(new THREE.BoxGeometry(0.02, K.len * 0.45, K.len * 0.75), M.fur, s * K.len * 0.38, 0.02, -0.02); parts[s > 0 ? 'wingL' : 'wingR'] = w; if (K.shape) { const t = new THREE.Group(); w.add(t); parts[s > 0 ? 'tipL' : 'tipR'] = t; }
            const l = new THREE.Group(); l.position.set(s * 0.04, -K.len * 0.32, 0); body.add(l);
            add(new THREE.CylinderGeometry(0.008, 0.008, K.h * 0.4 * (K.legK ?? 1), 4).translate(0, -K.h * 0.2 * (K.legK ?? 1), 0), flat(0xc8a040), 0, 0, 0, l); parts.legs.push({ g: l, ph: s > 0 ? 0 : Math.PI });
        }
        add(new THREE.BoxGeometry(K.len * 0.4, 0.02, K.len * 0.4), M.fur, 0, 0.02, -K.len * 0.55).rotation.x = -0.4;   // tail
        return { root, body, parts, K };
    }
    if (K.snake) {   // a snake: a chain of segments behind the head (the walk sways them — createAnimal)
        // (2026-12-28, after snake_reference.jpg: the head raised on its neck — the first links go down from it, the rest lie in bends)
        body.position.y = K.h * 0.8; parts.spine = []; const N = 14, seg = parts.seg = K.len * 0.86 / N; parts.head = new THREE.Group(); body.add(parts.head);
        let prev = body;
        for (let i = 0; i < N; i++) { const g = new THREE.Group(); g.position.z = i ? -seg : 0; prev.add(g); parts.spine.push(g); prev = g; }
        poseSnake(parts, 1, 0.42, 0);
        return { root, body, parts, K };
    }
    body.position.y = K.h;
    const torso = add(new THREE.CapsuleGeometry(K.h * 0.38 * (K.girth ?? 1), K.len * 0.75, 4, 8).rotateX(Math.PI / 2), M.fur);
    torso.scale.set(K.wool ? 1.25 : 1, K.wool ? 1.2 : 1, 1);
    add(new THREE.BoxGeometry(K.h * 0.5, K.h * 0.2, K.len * 0.7), M.belly, 0, -K.h * 0.3, 0);
    if (K.hump) add(new THREE.SphereGeometry(K.h * 0.32, 8, 6), M.fur, 0, K.h * 0.35, K.len * 0.25);
    if (K.patches) for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(K.h * 0.18, 6, 4), flat(K.patches), (i % 2 ? 1 : -1) * K.h * 0.3, K.h * 0.05 + (i % 3) * 0.05, -K.len * 0.3 + i * K.len * 0.2).scale.set(0.4, 1, 1.4);
    if (K.saddle) add(new THREE.CapsuleGeometry(K.h * 0.34, K.len * 0.5, 4, 8).rotateX(Math.PI / 2), flat(K.saddle), 0, K.h * 0.08, -K.len * 0.05).scale.set(1.04, 0.9, 1);   // (a shepherd's black saddle)
    if (K.stripes) for (const x of [0, -0.5, 0.5]) add(new THREE.BoxGeometry(K.h * 0.07, K.h * 0.05, K.len * 0.8), flat(K.stripes), x * K.h * 0.35, K.h * 0.36 - Math.abs(x) * K.h * 0.08, 0);   // (a chipmunk's stripes)
    if (K.scutes) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) add(new THREE.ConeGeometry(K.h * 0.06, K.h * 0.14, 4), flat(K.scutes), s * K.h * 0.12, K.h * 0.38, -K.len * 0.42 + i * K.len * 0.1);
    if (K.bristle) for (let i = 0; i < 5; i++) add(new THREE.ConeGeometry(0.03, 0.12, 4), M.dark, 0, K.h * 0.38, -K.len * 0.3 + i * K.len * 0.15);
    // head
    parts.head = new THREE.Group(); parts.head.position.set(0, K.h * 0.25 + (K.neck ?? 0), K.len * 0.55 + (K.neck ?? 0) * 0.3); body.add(parts.head);
    const hs = K.h * 0.34 * Math.sqrt(K.girth ?? 1);
    add(new THREE.SphereGeometry(hs, 8, 6), M.head, 0, 0, 0, parts.head).scale.set(0.9, 0.9, 1.1);
    if (K.snout) add(new THREE.CylinderGeometry(hs * 0.45, hs * 0.6, K.snout + hs * 0.4, 6).rotateX(Math.PI / 2), M.head, 0, -hs * 0.2, hs * 0.85, parts.head);
    add(new THREE.SphereGeometry(hs * 0.18, 5, 4), M.dark, 0, -hs * 0.15, hs * (K.snout ? 1.4 : 0.95), parts.head);   // nose
    for (const s of [1, -1]) {
        add(new THREE.SphereGeometry(hs * (K.frog ? 0.3 : 0.13), 5, 4), K.eyeC ? new THREE.MeshBasicMaterial({ color: K.eyeC }) : M.dark, s * hs * 0.48, hs * (K.frog ? 0.7 : 0.25), hs * 0.72, parts.head);       // eyes
        const ear = K.ears;
        if (ear === 'long') { const e = add(new THREE.BoxGeometry(0.03, 0.16, 0.05), M.fur, s * 0.04, hs + 0.07, -0.02, parts.head); e.rotation.z = s * 0.15; }
        else if (ear === 'point') add(new THREE.ConeGeometry(hs * 0.32, hs * 0.8, 4), M.fur, s * hs * 0.5, hs * 0.9, -hs * 0.1, parts.head);
        else if (ear === 'round' || ear === 'small') add(new THREE.SphereGeometry(hs * (ear === 'round' ? 0.28 : 0.22), 6, 4), M.fur, s * hs * 0.65, hs * 0.75, -hs * 0.1, parts.head);
        else if (ear === 'flop') { const e = add(new THREE.BoxGeometry(hs * 0.5, 0.02, hs * 0.5), M.fur, s * hs * 0.6, hs * 0.6, hs * 0.2, parts.head); e.rotation.z = s * 0.6; }
        else if (ear !== 'none') { const e = add(new THREE.BoxGeometry(hs * 0.6, 0.03, hs * 0.3), M.head, s * hs * 0.9, hs * 0.3, -hs * 0.1, parts.head); e.rotation.z = s * -0.3; }
        if (K.tusks) { const t = add(new THREE.ConeGeometry(0.02, 0.12, 4), M.horn, s * hs * 0.4, -hs * 0.35, hs * 1.2, parts.head); t.rotation.x = -0.6; }
        if (K.horns === 'short') { const h = add(new THREE.ConeGeometry(0.03, 0.14, 4), M.horn, s * hs * 0.5, hs * 0.85, -hs * 0.1, parts.head); h.rotation.z = -s * 0.6; }
        if (K.horns === 'curve') { const h = add(new THREE.TorusGeometry(0.07, 0.02, 4, 8, Math.PI), M.horn, s * hs * 0.35, hs * 0.9, -hs * 0.3, parts.head); h.rotation.y = Math.PI / 2; }
        if (K.antlers) { const k = K.antlers === 'elk' ? 1.6 : 1, a = add(new THREE.CylinderGeometry(0.012 * k, 0.02 * k, hs * 1.6 * k, 4).translate(0, hs * 0.8 * k, 0), M.horn, s * hs * 0.4, hs * 0.8, -hs * 0.1, parts.head); a.rotation.set(-0.4, 0, -s * 0.5); }
    }
    if (K.mane) add(new THREE.SphereGeometry(hs * 1.35, 8, 6), flat(K.mane), 0, -hs * 0.1, -hs * 0.45, parts.head).scale.set(1, 1.05, 0.9);   // (a lion's mane)
    if (K.beard) add(new THREE.ConeGeometry(0.03, 0.1, 4), M.belly, 0, -hs * 0.8, hs * 0.6, parts.head).rotation.x = Math.PI;
    // legs
    for (const [x, z, ph] of [[1, 1, 0], [-1, 1, Math.PI], [1, -1, Math.PI], [-1, -1, 0]]) {
        const g = new THREE.Group(); g.position.set(x * K.h * 0.25 * (K.girth ?? 1), -K.h * 0.25, z * K.len * 0.35); body.add(g);
        add(new THREE.CylinderGeometry(K.legs * 0.28, K.legs * 0.22, K.h * 0.78, 6).translate(0, -K.h * 0.39, 0), M.leg, 0, 0, 0, g);
        add(new THREE.CylinderGeometry(K.legs * 0.26, K.legs * 0.26, 0.05, 6), M.dark, 0, -K.h * 0.76, 0, g);
        const L = { g, ph, front: z > 0 }; if (K.shape || K.foxy) { L.low = new THREE.Group(); g.add(L.low); }   /* (a knee, a hock) */
        parts.legs.push(L);
    }
    // tail
    parts.tail = new THREE.Group(); parts.tail.position.set(0, K.h * 0.15, -K.len * (K.tail === 'thick' ? 0.42 : 0.55)); body.add(parts.tail);   // (a crocodile's tail grows out of its body)
    if (K.tail === 'brush') { const t = add(new THREE.ConeGeometry(0.09, 0.45, 6).rotateX(Math.PI).translate(0, -0.225, 0)   /* (wide at the body, the tip away — cones were backward) */, M.tail, 0, 0, 0, parts.tail); t.rotation.x = -2.2; add(new THREE.ConeGeometry(0.038, 0.16, 6).rotateX(Math.PI), M.belly, 0, -0.38, 0, t); }   // (the white tip at the tail's end — it hung in the air)
    else if (K.tail === 'bushy') { const L = K.len, t = add(new THREE.CylinderGeometry(L * 0.2, L * 0.08, L * 1.2, 6).translate(0, L * 0.6, 0), M.tail, 0, 0, 0, parts.tail); t.rotation.x = -0.35; }   // (big, up over the back)
    else if (K.tail === 'long') { const t = add(new THREE.CylinderGeometry(0.01, 0.004, K.len * 1.1, 4).translate(0, -K.len * 0.55, 0), flat(K.tailC ?? 0xc89a8a), 0, 0, 0, parts.tail); t.rotation.x = 1.3; }
    else if (K.tail === 'thick') { const t = add(new THREE.ConeGeometry(K.h * 0.32, K.len * 0.75, 6).rotateX(Math.PI).translate(0, -K.len * 0.375, 0), M.tail, 0, 0, 0, parts.tail); t.rotation.x = 1.62; }
    else if (K.tail === 'puff') add(new THREE.SphereGeometry(0.05, 6, 4), M.belly, 0, 0, -0.02, parts.tail);
    else if (K.tail === 'curl') add(new THREE.TorusGeometry(0.04 * (K.tailK ?? 1), 0.012 * (K.tailK ?? 1), 4, 8), M.tail, 0, 0, -0.02, parts.tail);
    else if (K.tail === 'cat') { const t = add(new THREE.CylinderGeometry(0.016, 0.012, K.len * 0.75, 4).translate(0, K.len * 0.375, 0), M.tail, 0, 0, 0, parts.tail); t.rotation.x = -0.7; }
    else if (K.tail === 'none') { /* (a frog) */ }
    else if (K.tail === 'thin') { const t = add(new THREE.CylinderGeometry(0.02, 0.012, K.len * 0.5, 4).translate(0, -K.len * 0.25, 0), M.tail, 0, 0, 0, parts.tail); t.rotation.x = 0.4; }
    else add(new THREE.SphereGeometry(0.05, 5, 4), M.tail, 0, 0, -0.02, parts.tail);
    if (K.shape === 'croc' || K.shape === 'lizard') { parts.jaw = new THREE.Group(); parts.head.add(parts.jaw); const a = new THREE.Group(), b = new THREE.Group(); parts.tail.add(a); a.add(b); parts.tailB = [a, b]; }   /* (a jaw that opens, a tail in three lengths) */
    return { root, body, parts, K };
}

// An animal's motion (0.64: shared with the Sculptor): ai = { speed, state, t, fly, legPh }; graze: it lowers its head at rest
// Flight (2026-12-26, the user: "make sure birds do not teleport to flight, I want to see them take off"): a crouch, a leap
// with the wings thrown open, hard beats up to its height, then beats and glides; down on open wings, a flare with its feet
// out, a last flutter, and the wings folded. ai.alt: how high it is; up: it wants to be in the air.
export function flight(ai, K, dt, up) {
    ai.air ??= 'ground'; ai.alt ??= 0; ai.vy ??= 0; ai.airT = (ai.airT ?? 0) + dt; ai.cruise ??= 4.2 + ((ai.t * 7.3) % 1) * 2.6;
    const go = s => { ai.air = s; ai.airT = 0; };
    let flap = 0, hz = 4.5;
    if (ai.air === 'ground') { ai.alt = ai.vy = 0; if (up) go('crouch'); }
    else if (ai.air === 'crouch') { if (ai.airT > 0.24) { go('climb'); ai.vy = 1.7; } }
    else if (ai.air === 'climb') { flap = 1; hz = 5.6; ai.vy += (2.1 - ai.vy) * Math.min(1, dt * 1.6); if (ai.alt > ai.cruise || (!up && ai.airT > 1.2)) go('cruise'); }
    else if (ai.air === 'cruise') { const b = ai.airT % 2.3; flap = b < 1.3 ? 1 : 0; hz = 3.7; ai.vy += ((ai.cruise - ai.alt) * 0.5 + (flap ? 0.3 : -0.4) - ai.vy) * Math.min(1, dt * 1.5); if (!up) go('down'); }
    else if (ai.air === 'down') { flap = ai.alt < 1.1 ? 1 : ai.airT % 1.7 < 0.4 ? 0.5 : 0; hz = ai.alt < 1.1 ? 6 : 4; ai.vy += (-Math.min(1.7, 0.45 + ai.alt * 0.6) - ai.vy) * Math.min(1, dt * 3); if (up && ai.alt > 0.5) go('climb'); }
    else if (ai.airT > 0.35) go('ground');   /* (landed: it settles) */
    ai.alt += ai.vy * dt; if (ai.alt <= 0 && ai.air !== 'climb') { ai.alt = 0; ai.vy = 0; if (ai.air === 'down' || ai.air === 'cruise') go('settle'); }
    ai.alt = Math.max(0, ai.alt); ai.fly = ai.alt > 0.02 || ai.air === 'climb' ? 1 : 0;
    ai.flapK = (ai.flapK ?? 0) + (flap - (ai.flapK ?? 0)) * Math.min(1, dt * 7); ai.flapHz = hz;
}
export const flightPace = ai => (ai.air === 'crouch' || ai.air === 'settle' ? 0 : ai.air === 'climb' ? Math.min(1, 0.35 + ai.airT * 0.6) : ai.air === 'down' ? Math.min(0.75, 0.22 + ai.alt * 0.22) : 1);
const near = (o, k, to, r) => (o[k] = (o[k] ?? 0) + (to - (o[k] ?? 0)) * Math.min(1, r));
function animateBird(d, K, ai, dt) {
    const p = d.parts, air = ai.air ?? (ai.fly > 0.1 ? 'cruise' : 'ground'), up = !['ground', 'settle', 'crouch'].includes(air), low = air === 'down' && ai.alt < 1.3, bolt = !up && !K.flies && ai.state === 'flee';
    if (ai.air == null) { ai.flapK = up ? 1 : bolt ? 0.7 : 0; ai.flapHz = bolt ? 7 : 3.7; }   /* (a hen runs off beating its wings) */
    near(ai, 'open', up || bolt ? 1 : air === 'crouch' ? 0.35 : 0, dt * (up ? 11 : 6));
    ai.wingPh = (ai.wingPh ?? 0) + dt * 2 * Math.PI * (ai.flapHz ?? 4); const f = ai.flapK ?? 0, b = Math.sin(ai.wingPh);
    for (const s of [1, -1]) poseWing(p, s, ai.open, 0.14 + f * (0.1 + b * 0.72), -0.06 + f * Math.sin(ai.wingPh - 1.1) * 0.45, up ? 0.18 : 0);
    // on the ground: it pecks, looks up, walks with a nod
    const idle = !up && ai.state === 'idle' && air === 'ground', c = (ai.t * 0.31) % 1, peck = idle && c < 0.42 ? Math.max(0, Math.sin(ai.t * 6.5)) ** 0.7 : 0, look = idle && c > 0.5 ? Math.sign(Math.sin(ai.t * 1.7)) * 0.55 : 0;
    near(ai, 'bPitch', air === 'crouch' ? 0.35 : air === 'climb' ? -0.12 : low ? -0.4 : up ? 0.34 : air === 'settle' ? 0.2 : peck * (d.shape?.peck?.[0] ?? 0.75), dt * (peck || air === 'crouch' ? 16 : 6));
    d.body.rotation.x = ai.bPitch; d.body.rotation.z = -(ai.bank ?? 0); d.body.position.y = d.bodyY + (air === 'crouch' ? -0.03 * K.len / 0.26 * Math.sin(Math.min(1, ai.airT / 0.24) * Math.PI) : air === 'settle' ? -0.018 * K.len / 0.26 * (1 - Math.min(1, ai.airT / 0.35)) : 0) + (up ? -b * f * 0.012 * K.len / 0.26 : 0);
    const gait = up ? 0 : Math.min(1, ai.speed / 0.6), ph = (ai.legPh = (ai.legPh ?? 0) + dt * (3 + ai.speed * 9 / Math.max(0.6, K.len / 0.26)));
    p.head.rotation.x = up ? -ai.bPitch * 0.7 : peck * (d.shape?.peck?.[1] ?? 0.6) + Math.sin(ph * 2) * 0.1 * gait; near(ai, 'hYaw', look, dt * 14); p.head.rotation.y = ai.hYaw;
    near(ai, 'legX', up ? (low ? -0.5 : 1.35) : 0, dt * 7);
    for (const L of p.legs) L.g.rotation.x = up ? ai.legX : -ai.bPitch * 0.9 + ai.legX + Math.sin(ph + L.ph) * 0.55 * gait;
}
// the four-legged kinds that bend their knees: the real gaits (gaits.js), a head that eases down to feed and up to look
function animateJointed(d, K, ai, dt, graze) {
    const Sh = d.shape ?? { graze: 0.55 }, st = (ai.gait ??= { p: 0 }), { g, amp, ride } = stride(K.foxy ? FOX_GAITS : GAITS[K.shape], st, ai.speed, dt), wind = ai.state === 'windup', t = ai.t;
    for (const L of d.parts.legs) { const a = legAt(g, st.p, (L.foot ??= footOf(L.g.position.x, L.front)), amp); if (K.tail === 'curl' && !L.front && a.up < 0) a.up *= 0.62;   /* (the shiba's short back: its hind paws stop behind the forelegs) */
        L.g.rotation.x = a.up; L.low.rotation.x = a.low; }
    if (wind && Sh.windup && !Sh.reptile) { const L = d.parts.legs[0], q = Math.abs(Math.sin(t * 11)); L.g.rotation.x = -0.45 * q; L.low.rotation.x = 0.8 * q; }   /* (the boar paws the ground) */
    const hop = Sh.hop ? Math.max(0, Math.sin(2 * Math.PI * (st.p - 0.1))) * amp : 0;
    d.body.position.y = d.bodyY0 + ride.y * K.h * (Sh.hop ? 0.6 : 1) + hop * K.h * (0.35 + 0.05 * Math.min(6, ai.speed)) - (wind && !Sh.reptile ? K.h * 0.07 : 0);
    d.body.rotation.x = ride.pitch * (Sh.hop ? 1.5 : 1) + (wind ? (Sh.reptile ? -0.04 : 0.1) : 0);
    const rest = ai.state === 'idle' && ai.speed < 0.2, feed = rest && (graze || Sh.windup) && Math.sin(t * 0.37 + d.root.id) > -0.45;
    near(ai, 'hx', wind ? Sh.windup ?? 0.3 : feed ? Sh.graze : 0, dt * (wind ? 9 : 2.2)); near(ai, 'hy', rest && !feed ? Math.sin(t * 0.6) * 0.4 : 0, dt * 3);
    d.parts.head.rotation.x = ai.hx + (feed ? Math.sin(t * 5) * 0.025 : 0) + ride.nod * 0.6; d.parts.head.rotation.y = ai.hy;
    if (Sh.reptile) return reptileBody(d, Sh, ai, st, amp, dt, rest);
    const T = d.parts.tail; if (T) { const flick = Math.max(0, Math.sin(t * 0.9 + 1)) ** 6; T.rotation.y = Math.sin(t * 2) * (K.foxy ? 0.22 : 0.06) + Math.sin(t * 9) * flick * 0.35; T.rotation.z = K.shape === 'cow' ? Math.sin(t * 6) * flick * 0.6 : 0; if (K.foxy) T.rotation.x = 0.12 * amp; }
}
// a reptile's walk: the body bends from side to side with its steps, the wave running on down the tail; it gapes before it bites
// and, now and then, as it basks
function reptileBody(d, Sh, ai, st, amp, dt, rest) {
    const { tail, tailB, jaw, head } = d.parts, w = 2 * Math.PI * st.p, t = ai.t + d.root.id, lie = Math.sin(t * 0.23) * 0.22 * (1 - amp);   /* (at rest the tail lies in a slow curve) */
    d.body.rotation.y = Math.sin(w) * 0.1 * amp; head.rotation.y -= Math.sin(w) * 0.12 * amp;
    tail.rotation.y = lie - Math.sin(w - 0.7) * 0.2 * amp; tailB[0].rotation.y = lie * 1.3 - Math.sin(w - 1.6) * 0.3 * amp; tailB[1].rotation.y = lie * 1.5 - Math.sin(w - 2.5) * 0.36 * amp;
    const bask = rest && Math.sin(t * 0.19) > 0.8 ? 0.45 : 0; near(ai, 'jaw', ai.state === 'windup' ? Sh.gape : bask * Sh.gape, dt * (ai.state === 'windup' ? 8 : ai.state === 'idle' ? 2 : 22)); jaw.rotation.x = ai.jaw;
}
// a snake: neck — how far its first links stand up (radians), bend — how deep the curves it lies in, ph — where they are
function poseSnake(p, neck, bend, ph, yaw = 0) {
    const A = [0.5, 1, 1, 0.55], h = p.seg * A.reduce((a, k) => a + Math.sin(neck * k), 0), z = p.seg * (A.reduce((a, k) => a + Math.cos(neck * k), 0) + 1);
    p.head.position.set(0, h, z); p.head.rotation.set(0, yaw, 0); p.spine[0].position.set(0, h, z);
    p.spine.forEach((g, i) => g.rotation.set(i < 5 ? neck * ((A[i - 1] ?? 0) - (A[i] ?? 0)) : 0, i < 5 ? 0 : Math.sin(ph - i * 0.72) * bend, 0));
}
function animateSnake(d, ai, dt) {
    const p = d.parts, wind = ai.state === 'windup', go = Math.min(1, ai.speed / 1.2); ai.legPh = (ai.legPh ?? d.root.id) + dt * (0.35 + ai.speed * 3.4);
    ai.neck ??= 0.95; ai.bend ??= 0.46;
    near(ai, 'neck', wind ? 1.35 : ai.state === 'strike' ? 0.25 : go > 0.3 && ai.state !== 'chase' ? 0.55 : 0.95 + Math.sin(ai.t * 0.8) * 0.06, dt * (ai.state === 'strike' ? 22 : 6)); near(ai, 'bend', wind ? 0.6 : 0.46 - go * 0.06, dt * 4);
    poseSnake(p, ai.neck, ai.bend, ai.legPh, ai.state === 'idle' ? Math.sin(ai.t * 0.7) * 0.45 : 0);
}
export function animateAnimal(d, K, ai, dt, graze) {
    if (K.snake) return animateSnake(d, ai, dt);
    if (K.bird && K.shape && !K.moth) return animateBird(d, K, ai, dt);
    if ((K.shape && !K.moth) || K.foxy) { d.bodyY0 ??= K.h; return animateJointed(d, K, ai, dt, graze); }
    const gait = Math.min(1, ai.speed / 1.5);
    ai.legPh = (ai.legPh ?? 0) + dt * (2 + ai.speed * 2.6 / Math.max(0.45, K.h));
    const ph = ai.legPh, swing = 0.5 + 0.2 * Math.min(1, ai.speed / 4);
    for (const L of d.parts.legs) L.g.rotation.x = Math.sin(ph + L.ph) * swing * gait;
    if (K.bird) {
        const flap = ai.fly > 0.1 ? Math.sin(ai.t * (K.moth ? 30 : 22)) * 0.9 : (ai.state === 'flee' ? Math.sin(ai.t * 18) * 0.5 : 0);
        d.parts.wingL.rotation.z = flap; d.parts.wingR.rotation.z = -flap;
        d.parts.head.position.y = (d.parts.headY ?? K.h * 0.35) + (ai.state === 'idle' && !K.moth ? Math.max(0, Math.sin(ai.t * 3)) * -0.08 : 0);   // pecking
    } else {
        d.body.position.y = K.h + Math.abs(Math.sin(ph)) * 0.04 * gait - (ai.state === 'windup' ? 0.1 : 0);
        d.parts.head.rotation.x = ai.state === 'idle' && graze ? 0.6 + Math.sin(ai.t) * 0.1 : ai.state === 'windup' ? 0.3 : 0;
        if (d.parts.tail) d.parts.tail.rotation.y = Math.sin(ai.t * (K.tail === 'thick' ? 1.5 : 4)) * (K.tail === 'thick' ? 0.08 : 0.3);   // (a crocodile's heavy tail barely sways)
    }
}
export const kindOf = kind => KINDS[kind];
// its animations in the Sculptor (each { label, len, at(k) → state }; a bird flies, a fighter bites)
export function animalAnims(kind) {
    const K = KINDS[kind], A = {
        idle: { label: K.bird ? 'Idle (pecking)' : 'Idle (grazing, if it grazes)', len: 3, at: () => ({ speed: 0, state: 'idle', fly: K.hover ? 1 : 0 }) },
        walk: { label: 'Walk', len: 2, at: () => ({ speed: 1.2, state: 'wander', fly: K.hover ? 1 : 0 }) },
        run: { label: 'Run (flee)', len: 2, at: () => ({ speed: 4.5, state: 'flee', fly: K.hover ? 1 : 0 }) },
        windup: { label: 'Attack (windup, then charge)', len: 1.6, at: k => (k < 0.35 ? { speed: 0, state: 'windup' } : k < 0.6 ? { speed: 5, state: 'chase' } : { speed: 0, state: 'idle' }) },
        death: { label: 'Death', len: 2.5, at: () => ({ speed: 0, state: 'idle' }), fall: 0.5 },
    };
    if (K.flies) A.fly = { label: 'Flying', len: 2, at: () => ({ speed: 3, state: 'flee', fly: 1 }) };
    return A;
}

// Dusk and bad weather: a penned animal whose place has a shelter for it (map.shelters) goes under it (main.js sets this)
export const outdoors = { shelter: false };
export function createAnimals({ scene, map, rng, type, posts, layer = type }) {
    return posts.map(home => createAnimal({ scene, map, rng, type, home, layer }));
}

function createAnimal({ scene, map, rng, type, home, layer = type }) {
    // home.pen { x, z, r }: an animal kept in its yard (2026-12-02, the user: "make it so the hens don't go away")
    const penned = (t, k = 1) => { const P = home.pen; if (!P) return t; const dx = t.x - P.x, dz = t.z - P.z, dd = Math.hypot(dx, dz), R = P.r * k; return dd <= R ? t : { x: P.x + dx / dd * R, z: P.z + dz / dd * R }; };
    const d = build(type, { layer }), K = d.K;
    scene.add(d.root);
    const pos = new THREE.Vector3(home.x, map.heightAt(home.x, home.z), home.z);
    const core = createEnemyCore({ type, name: NAMES[type] ?? type, pos, rng, respawnS: 40 });
    const DEF = core.DEF, s = core.s, fighter = FIGHTERS.has(type) || (!DEF.passive && (DEF.damage ?? 0) > 0);   // (a creature with a bite fights: the lion, the corrupted, the carrion crow)
    const SPEED = Math.min(7, (DEF.speed / PX) * 1.6), FLEE = ((DEF.fleeRadius ?? 70) / PX) * 1.5, SIGHT = ((DEF.sightRange ?? 90) / PX) * 2.2, REACH = ((DEF.attackRange ?? 30) / PX) * 2 + K.len * 0.4;
    const ai = { state: 'idle', timer: rng() * 3, heading: rng() * 6.28, speed: 0, t: rng() * 9, cd: 1, hit: false, fly: 0 };
    const turn = (want, k) => { const df = ((((want - ai.heading) + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI; ai.heading += df * Math.min(1, k); };

    // Online (2026-11-26, §3: the deer and the rest shared): a puppet follows the zone host's snapshots ([x, y, z, heading,
    // state, hp, dead]) instead of thinking for itself — as the wolf does
    const STATES = ['idle', 'wander', 'flee', 'chase', 'return', 'windup', 'strike', 'recover'];
    let snap = null;
    function applySnapshot(v) {
        snap = v; s.hp = v[5];
        if (v[6] && !s.dead) { s.dead = true; s.deadT = 0; s.hp = 0; }
        else if (!v[6] && s.dead) { core.revive(); pos.set(v[0], map.heightAt(v[0], v[2]), v[2]); d.root.rotation.z = 0; d.root.visible = true; }
    }
    const snapshot = () => [+pos.x.toFixed(2), +pos.y.toFixed(2), +pos.z.toFixed(2), +ai.heading.toFixed(2), Math.max(0, STATES.indexOf(ai.state)), Math.round(s.hp), s.dead ? 1 : 0];
    function puppetStep(dt) {
        if (!snap) return false;
        const k = 1 - Math.exp(-dt * 10), px = pos.x, pz = pos.z;
        pos.x += (snap[0] - pos.x) * k; pos.z += (snap[2] - pos.z) * k; pos.y = map.heightAt(pos.x, pos.z);
        const dh = ((((snap[3] - ai.heading) + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        ai.heading += dh * k;
        ai.state = STATES[snap[4]] ?? 'idle';
        ai.speed = Math.hypot(pos.x - px, pos.z - pz) / Math.max(dt, 1e-3);
        s.engaged = fighter && !['idle', 'wander', 'return', 'flee'].includes(ai.state);
        return true;
    }

    function update(dt, ctx) {
        // (2026-12-10, perf — a Note 10+ at 16 fps: every animal within 220 m thought and touched the ground every frame):
        // one far off and not fighting thinks 4 times a second, its time saved up
        const fp = ctx.player?.pos; ai.far = (ai.far ?? 0) + dt;
        if (fp && !s.engaged && !s.dead && (fp.x - pos.x) ** 2 + (fp.z - pos.z) ** 2 > 4900 && ai.far < 0.25) return;
        dt = Math.min(ai.far, 0.5); ai.far = 0;
        if (ai.held > 0 && !s.dead) { ai.held -= dt; core.tick(dt, ctx); s.engaged = false; core.updatePlate(ctx.camera, K.h * 2 + 0.6); return; }   /* (Stilling: as it was, mid-step) */
        ai.t += dt;
        if (!core.tick(dt, ctx)) {
            d.root.rotation.z = Math.min(1, s.deadT / 0.5) * Math.PI / 2;
            d.root.visible = s.deadT < CORPSE_S;
            if (!core.net.puppet && s.deadT > core.respawnS) { core.revive(); pos.set(home.x, map.heightAt(home.x, home.z), home.z); d.root.rotation.z = 0; d.root.visible = true; ai.state = 'idle'; }
            core.updatePlate(ctx.camera, K.h * 2 + 0.6);
            return;
        }
        const T = (ctx.players ?? [{ id: 'me', pos: ctx.player.pos, dead: ctx.player.dead }]).reduce((b, q) => (!q.dead && (!b || Math.hypot(q.pos.x - pos.x, q.pos.z - pos.z) < Math.hypot(b.pos.x - pos.x, b.pos.z - pos.z)) ? q : b), null) ?? { id: 'me', pos: ctx.player.pos, dead: true };
        const P = T.pos, toP = Math.hypot(P.x - pos.x, P.z - pos.z), away = Math.atan2(pos.x - P.x, pos.z - P.z), fromHome = Math.hypot(pos.x - home.x, pos.z - home.z);
        let want = 0;
        ai.cd -= dt;
        const puppet = core.net.puppet && puppetStep(dt);
        if (puppet) { /* (the host thinks; we only draw) */ }
        else if (core.stunned()) ai.state = 'idle';
        else if (!fighter) {
            if (!T.dead && toP < FLEE && ai.state !== 'flee') { ai.state = 'flee'; ai.timer = K.flies && !K.hover ? 5 + rng() * 4 : 2.5 + rng(); ai.veer = (rng() - 0.5) * 0.9; }
            const flier = K.flies && !K.hover;
            if (flier && ai.state !== 'flee' && ai.alt > 0) { if (fromHome > 6) turn(Math.atan2(home.x - pos.x, home.z - pos.z), dt * 0.9); want = Math.max(2.2, SPEED); }   /* (coming down: a wide turn for home) */
            else if (ai.state === 'flee') { if (!flier) turn(away, dt * 8); else if (ai.alt < 2) turn(away, dt * 5); else if (fromHome > 32) turn(Math.atan2(home.x - pos.x, home.z - pos.z), dt * 1.1); else ai.heading += ai.veer * dt; want = flier ? Math.max(4.5, SPEED) : SPEED; if ((ai.timer -= dt) <= 0 && toP > FLEE) { ai.state = 'idle'; ai.timer = 2 + rng() * 3; } }
            else if (ai.state === 'idle') { if (outdoors.shelter && home.pen?.shelter) { const S = home.pen.shelter; if (!ai.spot) ai.spot = { x: S.x + (rng() - 0.5) * S.r, z: S.z + (rng() - 0.5) * S.r }; if (Math.hypot(ai.spot.x - pos.x, ai.spot.z - pos.z) > 0.7) { ai.state = 'wander'; ai.target = ai.spot; } }
                else if ((ai.timer -= dt) <= 0) { ai.state = 'wander'; ai.target = penned({ x: home.x + (rng() - 0.5) * 10, z: home.z + (rng() - 0.5) * 10 }, 0.8); } }
            else if (ai.state === 'wander') { turn(Math.atan2(ai.target.x - pos.x, ai.target.z - pos.z), dt * 3); want = SPEED * 0.25; if (Math.hypot(ai.target.x - pos.x, ai.target.z - pos.z) < 0.5) { ai.state = 'idle'; ai.timer = 2 + rng() * 5; } }
        } else {
            if ((ai.state === 'idle' || ai.state === 'wander') && !T.dead && toP < SIGHT) { ai.state = 'chase'; if (toP < 20) sfx.growl(); }
            if (ai.state === 'idle') { if ((ai.timer -= dt) <= 0) { ai.state = 'wander'; ai.target = { x: home.x + (rng() - 0.5) * 12, z: home.z + (rng() - 0.5) * 12 }; } }
            else if (ai.state === 'wander') { turn(Math.atan2(ai.target.x - pos.x, ai.target.z - pos.z), dt * 3); want = SPEED * 0.3; if (Math.hypot(ai.target.x - pos.x, ai.target.z - pos.z) < 0.6) { ai.state = 'idle'; ai.timer = 3 + rng() * 4; } }
            else if (ai.state === 'return') { turn(Math.atan2(home.x - pos.x, home.z - pos.z), dt * 4); want = SPEED * 0.6; if (fromHome < 1.5) { ai.state = 'idle'; s.hp = Math.min(DEF.health, s.hp + 10); } }
            else if (T.dead || fromHome > 28 || toP > SIGHT * 2) ai.state = 'return';
            else if (ai.state === 'chase') { turn(Math.atan2(P.x - pos.x, P.z - pos.z), dt * 6); if (toP > REACH) want = SPEED * (type === 'feral_boar' ? 1.2 : 1); else if (ai.cd <= 0) { ai.state = 'windup'; ai.timer = type === 'feral_boar' ? 0.35 : 0.6; ai.hit = false; } }
            else if (ai.state === 'windup') { turn(Math.atan2(P.x - pos.x, P.z - pos.z), dt * 8); if ((ai.timer -= dt) <= 0) { ai.state = 'strike'; ai.timer = 0.3; } }
            else if (ai.state === 'strike') {
                want = type === 'feral_boar' ? SPEED * 1.8 : SPEED * 0.4;
                if (!ai.hit && toP < REACH + 0.5) { ai.hit = true; const dmg = Math.round(DEF.damage); if (T.id === 'me' ? ctx.hurtPlayer(dmg, pos) : ctx.hurtRemote?.(T.id, dmg, pos)) core.onDealt(dmg); }
                if ((ai.timer -= dt) <= 0) { ai.state = 'recover'; ai.timer = 0.6; }
            } else if (ai.state === 'recover') { if ((ai.timer -= dt) <= 0) { ai.state = 'chase'; ai.cd = 1.2 + rng(); } }
        }
        if (!puppet) {
            s.engaged = fighter && !['idle', 'wander', 'return'].includes(ai.state);
            if (K.flies && !K.hover && ai.air && ai.air !== 'ground') want *= flightPace(ai);
            ai.speed += (want * core.fxMult('speedMult') - ai.speed) * Math.min(1, dt * 6);
            if (want === 0 && Math.abs(ai.speed) < 0.02) ai.speed = 0;   /* (stopped: truly still, not creeping forever) */
            const px = pos.x, pz = pos.z;
            pos.x += Math.sin(ai.heading) * ai.speed * dt; pos.z += Math.cos(ai.heading) * ai.speed * dt;
            if (home.pen) { const dx = pos.x - home.pen.x, dz = pos.z - home.pen.z, dd = Math.hypot(dx, dz); if (dd > home.pen.r) { pos.x = home.pen.x + dx / dd * home.pen.r; pos.z = home.pen.z + dz / dd * home.pen.r; ai.heading = Math.atan2(-dx, -dz); if (ai.state === 'flee') { ai.state = 'idle'; ai.timer = 1 + rng() * 2; } } }   // (penned: the hens and the cow stay in their yard, even bolting from you)
            const still = pos.x === px && pos.z === pz && ai.grounded && !(ai.alt > 0);   /* (standing still: where it stood — no ground to look up again) */
            if (still) { /* nothing moved */ }
            else if (!K.flies || K.hover || !(ai.alt > 0.6)) { ai.grounded = true; map.resolve(pos, K.len * 0.4); if (map.blockedAt(pos.x, pos.z, 0.2) === 'wall' && !map.passable(pos.x, pos.z)) { pos.x = px; pos.z = pz; ai.heading += 2; } }
            if (!still) pos.y = map.heightAt(pos.x, pos.z);
        }

        // animate
        if (K.hover) ai.fly = 1;   // (a moth: always aloft, fluttering low)
        else if (K.flies) {
            const aloft = ai.air && ai.air !== 'ground'; flight(ai, K, dt, ai.state === 'flee');
            ai.gy = aloft ? Math.max(pos.y, (ai.gy ?? pos.y) + (pos.y - (ai.gy ?? pos.y)) * Math.min(1, dt * 2.5)) : pos.y;   /* (in the air it doesn't ride every bump of the ground) */
            const dh = ((((ai.heading - (ai.lastH ?? ai.heading)) + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI; ai.lastH = ai.heading; near(ai, 'bank', aloft && dt > 0 ? Math.max(-0.6, Math.min(0.6, dh / dt * 0.3)) : 0, dt * 4);
        }
        d.root.position.set(pos.x, K.hover ? pos.y + K.hover + Math.sin(ai.t * 2.3) * 0.25 : K.flies ? ai.gy + ai.alt : pos.y, pos.z);
        d.root.rotation.y = ai.heading;
        // (2026-12-06, the user: "some animals… walk/run animation really fucked up") the stride's phase runs on, at a rate set by
        // the speed and the animal's size (a big one takes slower, longer strides) — it was time × speed, so every change of
        // speed threw the legs to another point of the stride (they flailed whenever an animal sped up or slowed down)
        animateAnimal(d, K, ai, dt, DEF.grazes || type === 'rabbit');
        core.tell(ai.state === 'windup', ai.heading, REACH);
        core.updatePlate(ctx.camera, K.h * 2 + 0.6);
    }
    return {
        pos, kind: type, root: d.root,
        get alive() { return !s.dead; },
        get engaged() { return s.engaged; },
        get debug() { return { state: ai.state, hp: s.hp }; },
        update,
        still: t => { if (s.dead || ai.alt > 0.6) return false; ai.held = t; ai.speed = 0; return true; },
        distract: pt => { if (!s.dead && (ai.state === 'idle' || ai.state === 'wander')) { ai.state = 'wander'; ai.target = { x: pt.x, z: pt.z }; } },   /* (a thrown stone: it goes to look) */
        hit: (...a) => { ai.held = 0; const r = core.hit(...a); if (!s.dead) { if (fighter) ai.state = 'chase'; else { ai.state = 'flee'; ai.timer = K.flies ? 6 : 3; ai.veer = 0.3; } } return r; },
        reset: () => { if (!s.dead) ai.state = fighter ? 'return' : 'idle'; },
        net: core.net, snapshot, applySnapshot,
        hitFromNet: (h, attacker) => { core.hit(h.dmg, h.from ? new THREE.Vector3(h.from.x, h.from.y, h.from.z) : pos, h.burnMs, core.lastCtx, h.status, h.element, attacker); if (!s.dead) { if (fighter) ai.state = 'chase'; else { ai.state = 'flee'; ai.timer = K.flies ? 6 : 3; ai.veer = 0.3; } } },
        credit: k => core.reward(core.lastCtx, k ?? 1),
    };
}

// Scatter a map's animals: [type, count, near?: landmark name or {x,z}, radius] — seeded by map and species so
// every client builds the same ones; only on open, walkable ground, clear of the map's spawn.
export function populate(map, scene, specs, seedFn) { const it = populateSteps(map, scene, specs, seedFn); let r; while (!(r = it.next()).done); return r.value; }
// The same, an animal a step (2026-12-10: Whisper-Wood's 17 built in one frame as the place finished — a 38 ms hitch;
// engine/stream.js runs it within its build steps)
export function* populateSteps(map, scene, specs, seedFn) {
    const half = (map.mapInfo?.half ?? 60) - 8, start = map.spawns?.start ?? { x: 0, z: 0 };
    const out = [];
    for (const [type, count, near, radius, pen] of specs) {   // (pen: kept within the radius round the landmark — a farmyard's animals)
        const rng = seedFn(`${map.id}:${type}`);
        const lm = typeof near === 'string' ? map.mapInfo?.landmarks?.find(l => l.name === near) : near;
        const c = lm ?? { x: 0, z: 0 }, R = radius ?? half;
        const posts = [];
        for (let tries = 0; posts.length < count && tries < count * 60; tries++) {
            const x = c.x + (rng() - 0.5) * 2 * R, z = c.z + (rng() - 0.5) * 2 * R;
            if (Math.abs(x) > half || Math.abs(z) > half || Math.hypot(x - start.x, z - start.z) < 10) continue;
            if (!map.passable(x, z, map.heightAt?.(x, z) ?? 0) || map.blockedAt?.(x, z, 0.6, map.heightAt?.(x, z) ?? 0)) continue;
            if (map.wading?.(x, z)) continue;
            const S = pen && map.shelters?.[type]; posts.push(pen ? { x, z, pen: { x: c.x, z: c.z, r: R, shelter: S ? { ...S, r: count > 1 ? 1.4 : 0.1 } : null } } : { x, z });
        }
        for (const home of posts) { out.push(...createAnimals({ scene, map, rng, type, posts: [home] })); yield 'animal'; }
    }
    for (const a of out) a.root.userData.dynamic = true;
    map.hittables.push(...out);
    return out;
}
