// The attacks (0.64, the user 2026-12-12: "the hit with all the weapons, most are the same and weird" — "I need multiple
// attack animations per weapon, for skills" — "at least the basic directions and a poke" — "left right, right left, top
// down and down top" — "diagonals too, 4 more, and possible in both hands for each weapon"). Every weapon has nine:
//   right (right to left) · left (left to right) · down (top down) · up (bottom up) · poke (a thrust)
//   diag_dl (top right → bottom left) · diag_dr (top left → bottom right) · diag_ul (bottom right → top left) · diag_ur (bottom left → top right)
// (left and right as the attacker sees them, for a blow from the right hand; from the left hand each is the mirror.)
// One set of swings (SWINGS, a one-handed blade's) shaped for each family (FAMILY: two hands on the hilt, an axe or mace
// head leading, both hands on a shaft, a dagger's short work); bare hands have their own blows (FISTS). An attack's id is
// '<family>_<direction>'. character.js plays them (playAttack): a weapon's basic blows 1 and 2 (CHAIN) and any skill's
// move 'atk:<id>'.
//
// A pose (every field optional — left out, the joint keeps its guard): for the striking arm ux / uz (the upper arm:
// raised forward is negative x, out to its own side negative z — mirrored for the left hand), fx (the elbow, bent is
// negative), m (the wrist: the weapon's angle on the forearm — π along it, less tips it back over the hand, more forward);
// for the body sy / hy (the shoulders' / hips' turn, the weapon's side back positive), sx (a lean forward), cr (knees
// bent, the body lower), st (a step: the other side's foot forward — negative, back), hd (the head's nod); for the other
// arm bx / bz / bf (as ux / uz / fx). two: the other hand grips the weapon that far below the hand (an arm solver puts it
// there). hit: the moment it lands.
export const DIRECTIONS = ['right', 'left', 'down', 'up', 'diag_dl', 'diag_dr', 'diag_ul', 'diag_ur', 'poke'];
export const DIR_LABEL = { right: 'Right → left', left: 'Left → right', down: 'Top → down', up: 'Bottom → up', poke: 'Poke',
    diag_dl: 'Diagonal ↙ (top right → bottom left)', diag_dr: 'Diagonal ↘ (top left → bottom right)', diag_ul: 'Diagonal ↖ (bottom right → top left)', diag_ur: 'Diagonal ↗ (bottom left → top right)' };

// a one-handed blade's swings: wound up (the first key), landing (the second), followed through (the third)
const SWINGS = {
    right: [
        [0.3, { ux: -1.45, uz: -1.35, fx: -1.0, m: 2.2, sy: 0.75, hy: 0.35, cr: 0.15, st: 0.1, bx: -1.1, bz: 0.4, bf: -0.9 }],
        [0.52, { ux: -1.5, uz: 0.65, fx: -0.15, m: 2.6, sy: -0.7, hy: -0.4, sx: 0.12, cr: 0.3, st: 0.85, bx: 0.2, bz: -0.5, bf: -0.4 }],
        [0.74, { ux: -1.35, uz: 1.0, fx: -0.35, m: 2.6, sy: -0.85, hy: -0.45, cr: 0.25, st: 0.75, bx: 0.25, bz: -0.5, bf: -0.4 }]],
    left: [
        [0.3, { ux: -1.35, uz: 0.95, fx: -1.45, m: 2.3, sy: -0.65, hy: -0.3, cr: 0.15, st: 0.1, bx: -0.4, bz: -0.3, bf: -0.8 }],
        [0.52, { ux: -1.5, uz: -1.05, fx: -0.15, m: 2.6, sy: 0.65, hy: 0.35, sx: 0.12, cr: 0.3, st: 0.85, bx: 0.2, bz: 0.4, bf: -0.4 }],
        [0.74, { ux: -1.4, uz: -1.35, fx: -0.35, m: 2.6, sy: 0.8, hy: 0.4, cr: 0.25, st: 0.75, bx: 0.25, bz: 0.4, bf: -0.4 }]],
    down: [
        [0.32, { ux: -2.95, uz: -0.2, fx: -1.5, m: 1.6, sy: 0.15, sx: -0.18, hd: -0.15, st: 0.1, bx: -2.7, bz: 0.15, bf: -1.2 }],
        [0.54, { ux: -1.2, uz: 0.1, fx: -0.15, m: 2.95, sy: -0.1, sx: 0.35, cr: 0.5, st: 0.8, hd: 0.15, bx: -0.6, bz: 0.2, bf: -0.5 }],
        [0.74, { ux: -0.7, uz: 0.15, fx: -0.25, m: 3.05, sx: 0.3, cr: 0.45, st: 0.75, bx: -0.3, bz: 0.2, bf: -0.5 }]],
    up: [
        [0.3, { ux: 0.35, uz: -0.35, fx: -0.6, m: 2.0, sy: 0.4, hy: 0.2, sx: 0.25, cr: 0.5, st: 0.3, bx: -0.6, bf: -1.0 }],
        [0.52, { ux: -2.1, uz: -0.15, fx: -0.2, m: 2.95, sy: -0.25, hy: -0.15, sx: -0.12, cr: 0.05, st: 0.8, bx: 0.3, bf: -0.4 }],
        [0.74, { ux: -2.5, uz: -0.1, fx: -0.4, m: 2.8, sy: -0.2, sx: -0.15, st: 0.7, bx: 0.3, bf: -0.4 }]],
    diag_dl: [
        [0.3, { ux: -2.45, uz: -0.75, fx: -1.55, m: 1.75, sy: 0.55, hy: 0.25, sx: -0.05, st: 0.15, bx: -0.5, bz: 0.15, bf: -0.9 }],
        [0.52, { ux: -1.05, uz: 0.45, fx: -0.25, m: 2.85, sy: -0.5, hy: -0.3, sx: 0.2, cr: 0.35, st: 0.85, bx: 0.25, bz: 0.35, bf: -0.5 }],
        [0.72, { ux: -0.55, uz: 0.7, fx: -0.3, m: 3.0, sy: -0.6, hy: -0.35, sx: 0.2, cr: 0.3, st: 0.75, bx: 0.3, bz: 0.4, bf: -0.5 }]],
    diag_dr: [
        [0.3, { ux: -2.3, uz: 0.65, fx: -1.7, m: 1.9, sy: -0.55, hy: -0.25, sx: -0.05, st: 0.15, bx: -0.4, bz: -0.3, bf: -0.8 }],
        [0.52, { ux: -1.0, uz: -0.6, fx: -0.25, m: 2.85, sy: 0.5, hy: 0.3, sx: 0.2, cr: 0.35, st: 0.85, bx: 0.25, bz: 0.35, bf: -0.5 }],
        [0.72, { ux: -0.5, uz: -0.75, fx: -0.3, m: 3.0, sy: 0.55, hy: 0.3, sx: 0.2, cr: 0.3, st: 0.75, bx: 0.3, bz: 0.35, bf: -0.5 }]],
    diag_ul: [
        [0.3, { ux: 0.2, uz: -0.5, fx: -0.7, m: 2.0, sy: 0.5, hy: 0.25, sx: 0.2, cr: 0.4, st: 0.25, bx: -0.5, bf: -0.9 }],
        [0.52, { ux: -1.9, uz: 0.7, fx: -0.25, m: 2.9, sy: -0.5, hy: -0.25, sx: -0.05, cr: 0.1, st: 0.8, bx: 0.25, bz: -0.3, bf: -0.5 }],
        [0.74, { ux: -2.2, uz: 0.85, fx: -0.45, m: 2.7, sy: -0.6, hy: -0.3, st: 0.7, bx: 0.25, bz: -0.3, bf: -0.5 }]],
    diag_ur: [
        [0.28, { ux: -0.75, uz: 0.85, fx: -1.25, m: 2.4, sy: -0.55, hy: -0.25, cr: 0.2, st: 0.2, bx: -0.3, bz: -0.2, bf: -0.8 }],
        [0.5, { ux: -1.85, uz: -0.85, fx: -0.25, m: 2.9, sy: 0.45, hy: 0.25, sx: 0.08, cr: 0.15, st: 0.8, bx: 0.2, bz: -0.3, bf: -0.5 }],
        [0.72, { ux: -2.2, uz: -1.0, fx: -0.45, m: 2.6, sy: 0.55, hy: 0.3, st: 0.7, bx: 0.25, bz: -0.3, bf: -0.5 }]],
    poke: [
        [0.3, { ux: -0.75, uz: -0.35, fx: -1.95, m: 3.9, sy: 0.55, hy: 0.25, st: -0.15, cr: 0.15, bx: -0.9, bz: -0.3, bf: -1.0 }],
        [0.5, { ux: -1.5, uz: 0.08, fx: -0.03, m: 3.1, sy: -0.35, hy: -0.2, sx: 0.3, cr: 0.45, st: 1.1, bx: 0.45, bz: -0.45, bf: -0.3 }],
        [0.7, { ux: -1.45, uz: 0.05, fx: -0.1, m: 3.1, sy: -0.3, hy: -0.15, sx: 0.28, cr: 0.4, st: 1.0, bx: 0.45, bz: -0.45, bf: -0.3 }]],
};
const HIT = 0.52;
const noOther = p => { const { bx, bz, bf, ...rest } = p; return rest; };
// each family: a label and its shaping of a swing's pose (and two: both hands on it)
const FAMILY = {
    blade: { label: 'Blade', shape: p => p },
    dagger: { label: 'Dagger', shape: p => ({ ...p, sy: (p.sy ?? 0) * 0.8, cr: (p.cr ?? 0) * 0.8, st: (p.st ?? 0) * 0.75, bx: -1.2, bz: 0.3, bf: -1.5 }) },
    blade2: { label: 'Two-handed', two: 0.11, shape: p => noOther({ ...p, sy: (p.sy ?? 0) * 1.2, hy: (p.hy ?? 0) * 1.25, cr: (p.cr ?? 0) * 1.2 + 0.05 }) },
    head: { label: 'Axe / mace', shape: p => ({ ...p, m: p.m - 0.2, cr: (p.cr ?? 0) * 1.1 }) },
    pole: { label: 'Polearm / staff', two: 0.5, shape: p => noOther({ ...p, uz: (p.uz ?? 0) * 0.85, cr: (p.cr ?? 0) * 1.1 }) },
};
const POKE_M = { head: null };   /* (an axe or mace pokes head first, like a blade: no tip-back) */
export const ATTACKS = {};
for (const [fam, F] of Object.entries(FAMILY)) for (const dir of DIRECTIONS) {
    ATTACKS[`${fam}_${dir}`] = { label: `${F.label} — ${DIR_LABEL[dir]}`, hit: HIT, two: F.two ?? null,
        keys: SWINGS[dir].map(([t, p]) => { const q = F.shape(p); if (dir === 'poke' && fam in POKE_M) q.m = p.m; return [t, q]; }) };
}
// (the two-handed sheet, 04–05) the great blade's crush: raised overhead with the blade lying back, the weight back; brought
// down in a vertical arc to the ground before you, knees deep
ATTACKS.blade2_down = { label: 'Two-handed — Top → down (crush)', hit: HIT, two: 0.11, keys: [
    [0.32, { ux: -2.95, uz: -0.2, fx: -1.5, m: 3.0, sy: 0.15, sx: -0.2, hd: -0.15, cr: 0.25, st: -0.2 }],
    [0.54, { ux: -1.0, uz: 0.1, fx: -0.1, m: 3.0, sy: -0.1, sx: 0.45, cr: 0.75, st: 0.9, hd: 0.2 }],
    [0.76, { ux: -0.65, uz: 0.12, fx: -0.2, m: 3.05, sx: 0.4, cr: 0.7, st: 0.85, hd: 0.15 }]] };
// (the user's axe sheet, 04–05) the axe's (and mace's) chop: drawn back over the shoulder, the head behind, coiled; brought
// straight down before you to the ground, the knees deep, the free arm back for balance
ATTACKS.head_down = { label: 'Axe / mace — Top → down (chop)', hit: HIT, keys: [
    [0.3, { ux: -2.7, uz: -0.4, fx: -1.5, m: 3.3, sy: 0.35, hy: 0.15, sx: -0.12, hd: -0.1, cr: 0.25, st: 0.1, bx: -0.6, bz: -0.35, bf: -0.9 }],
    [0.52, { ux: -0.85, uz: 0.0, fx: -0.05, m: 2.95, sy: -0.25, hy: -0.12, sx: 0.5, hd: 0.2, cr: 0.75, st: 0.9, bx: 0.35, bz: -0.4, bf: -0.4 }],
    [0.74, { ux: -0.7, uz: 0.0, fx: -0.15, m: 2.95, sy: -0.2, sx: 0.42, hd: 0.15, cr: 0.65, st: 0.8, bx: 0.3, bz: -0.4, bf: -0.4 }]] };
// the dagger's own: a quick stab from the guard, and an icepick stab down
ATTACKS.dagger_poke = { label: 'Dagger — Quick stab', hit: 0.42, keys: [
    [0.24, { ux: -0.7, uz: -0.25, fx: -1.9, m: 1.6, sy: 0.4, hy: 0.2, cr: 0.2, bx: -1.2, bz: 0.3, bf: -1.5 }],
    [0.44, { ux: -1.45, uz: 0.1, fx: -0.05, m: 1.55, sy: -0.35, hy: -0.2, sx: 0.2, cr: 0.35, st: 0.7, bx: -1.0, bz: 0.35, bf: -1.6 }],
    [0.66, { ux: -1.3, uz: 0.05, fx: -0.3, m: 1.6, sy: -0.25, sx: 0.15, cr: 0.3, st: 0.6, bx: -1.0, bz: 0.35, bf: -1.6 }]] };
ATTACKS.dagger_down = { label: 'Dagger — Top → down (stab)', hit: 0.5, keys: [
    [0.3, { ux: -2.8, uz: -0.3, fx: -0.6, m: 0.2, sy: 0.25, sx: -0.12, bx: -1.3, bz: 0.3, bf: -1.3 }],
    [0.52, { ux: -1.0, uz: 0.15, fx: -0.4, m: 0.15, sy: -0.2, sx: 0.35, cr: 0.45, st: 0.7, bx: -0.8, bz: 0.35, bf: -1.2 }],
    [0.72, { ux: -0.7, uz: 0.15, fx: -0.5, m: 0.15, sx: 0.3, cr: 0.4, st: 0.6, bx: -0.8, bz: 0.35, bf: -1.2 }]] };
// the spear's own thrust (2026-12-13, the user: "the way it's held doesn't work, and charging a hit lol" — the pole's poke
// raised the fist to the shoulder and tipped the point back): both hands on the shaft, the left ahead; drawn back along
// the line of the point (the weight on the back foot — a charge holds here), driven straight out with a step
export const SPEAR_GAP = -0.35;
ATTACKS.spear_poke = { label: 'Spear — Thrust', hit: 0.44, two: SPEAR_GAP, keys: [
    [0.28, { ux: 0.8, uz: 0.15, fx: -2.35, m: 2.8, sy: 0.2, hy: 0.1, sx: -0.1, cr: 0.3, st: -0.35 }],
    [0.44, { ux: -1.3, uz: -0.55, fx: -0.25, m: 2.9, sy: -0.2, hy: -0.1, sx: 0.3, cr: 0.45, st: 1.1 }],
    [0.68, { ux: -1.25, uz: -0.5, fx: -0.3, m: 2.9, sy: -0.18, hy: -0.08, sx: 0.25, cr: 0.4, st: 1.0 }]] };
// bare hands (and a bow, a crossbow or a shield in hand: they punch) — the other fist guards the chin
const G = { bx: -1.2, bz: 0.35, bf: -2.0 };
// fists (the user 2026-12-12: "fist looks curiously like sword — make him punch, 9 directions per hand"): short punches from
// the guard (both fists at the chin), never a swing from overhead — chambered (a little coil), snapped out along the
// direction with the arm straightening, held an instant, pulled back to the chin
const GUARD = { ux: -1.25, uz: -0.15, fx: -2.0 };
const punch = (ch, hit, extra = {}) => [[0.18, { ...ch }], [0.4, { ...hit, ...extra }], [0.52, { ...hit, ...extra }], [0.82, { ...GUARD, sy: 0, hy: 0, sx: 0, cr: 0.15, st: 0.1 }]];
const FISTS = {
    poke: ['Straight punch (cross)', punch({ ux: -1.3, uz: -0.2, fx: -2.2, sy: 0.3, hy: 0.1, cr: 0.2 }, { ux: -1.55, uz: 0.1, fx: -0.05, sy: -0.45, hy: -0.2, sx: 0.12, cr: 0.25, st: 0.55 })],
    right: ['Hook (right to left)', punch({ ux: -1.4, uz: -0.75, fx: -1.7, sy: 0.45, hy: 0.2, cr: 0.25 }, { ux: -1.5, uz: 0.55, fx: -1.55, sy: -0.7, hy: -0.35, sx: 0.08, cr: 0.3, st: 0.4 })],
    left: ['Backhand (left to right)', punch({ ux: -1.35, uz: 0.75, fx: -2.2, sy: -0.4, hy: -0.15, cr: 0.2 }, { ux: -1.5, uz: -0.7, fx: -0.2, sy: 0.45, hy: 0.2, sx: 0.06, cr: 0.25, st: 0.35 })],
    down: ['Body punch, down (top to bottom)', punch({ ux: -1.55, uz: -0.3, fx: -2.25, sy: 0.25, cr: 0.15 }, { ux: -1.0, uz: 0.1, fx: -0.15, sy: -0.35, hy: -0.15, sx: 0.32, cr: 0.5, st: 0.55 })],
    up: ['Uppercut (bottom to top)', punch({ ux: -0.45, uz: -0.2, fx: -1.95, sy: 0.35, sx: 0.25, cr: 0.55 }, { ux: -2.05, uz: 0.15, fx: -1.45, sy: -0.35, sx: -0.12, cr: 0.05, st: 0.45 })],
    diag_dl: ['Overhand (high right to low left)', punch({ ux: -1.8, uz: -0.45, fx: -2.3, sy: 0.4, sx: -0.06 }, { ux: -1.3, uz: 0.4, fx: -0.1, sy: -0.6, hy: -0.3, sx: 0.25, cr: 0.35, st: 0.55 })],
    diag_dr: ['Backhand down (high left to low right)', punch({ ux: -1.8, uz: 0.6, fx: -2.3, sy: -0.35, sx: -0.06 }, { ux: -1.25, uz: -0.5, fx: -0.15, sy: 0.45, hy: 0.2, sx: 0.22, cr: 0.35, st: 0.5 })],
    diag_ul: ['Rising cross (low right to high left)', punch({ ux: -0.6, uz: -0.45, fx: -1.9, sy: 0.45, sx: 0.22, cr: 0.45 }, { ux: -1.95, uz: 0.45, fx: -0.3, sy: -0.55, hy: -0.2, sx: -0.06, cr: 0.1, st: 0.5 })],
    diag_ur: ['Backhand up (low left to high right)', punch({ ux: -0.7, uz: 0.5, fx: -2.0, sy: -0.4, sx: 0.2, cr: 0.4 }, { ux: -1.95, uz: -0.45, fx: -0.3, sy: 0.45, hy: 0.2, sx: -0.06, cr: 0.1, st: 0.45 })],
};
for (const [dir, [label, keys]] of Object.entries(FISTS)) ATTACKS[`fist_${dir}`] = { label: `Fists — ${label}`, hit: 0.4, keys: keys.map(([t, p]) => [t, { ...G, ...p }]) };
// more backhands (the user 2026-12-12: "and back hands punch for some directions"): the knuckles leading out from across the
// body — low at the ribs, high at the temple, and spun round (the body turns its back for an instant)
const BACKHANDS = {
    backhand_low: ['Backhand, low (to the ribs)', punch({ ux: -0.95, uz: 0.8, fx: -2.1, sy: -0.45, hy: -0.2, cr: 0.35 }, { ux: -0.75, uz: -0.75, fx: -0.25, sy: 0.5, hy: 0.25, sx: 0.2, cr: 0.5, st: 0.4 })],
    backhand_high: ['Backhand, high (to the temple)', punch({ ux: -1.75, uz: 0.85, fx: -2.3, sy: -0.5, hy: -0.2, cr: 0.1 }, { ux: -1.85, uz: -0.8, fx: -0.2, sy: 0.55, hy: 0.25, sx: -0.05, cr: 0.15, st: 0.35 })],
    spin_backfist: ['Spinning backfist', [[0.2, { ux: -1.3, uz: 0.7, fx: -2.2, sy: -0.9, hy: -0.7, cr: 0.25, st: 0.2 }], [0.42, { ux: -1.6, uz: -0.85, fx: -0.15, sy: 1.0, hy: 0.85, sx: 0.05, cr: 0.25, st: 0.5 }], [0.54, { ux: -1.6, uz: -0.85, fx: -0.15, sy: 1.0, hy: 0.85, cr: 0.25, st: 0.5 }], [0.85, { ...GUARD, sy: 0, hy: 0, sx: 0, cr: 0.15, st: 0.1 }]]],
};
for (const [id, [label, keys]] of Object.entries(BACKHANDS)) ATTACKS[`fist_${id}`] = { label: `Fists — ${label}`, hit: 0.4, keys: keys.map(([t, p]) => [t, { ...G, ...p }]) };
// a wand: a flick of the wrist for its poke
ATTACKS.wand_poke = { label: 'Wand — Flick', hit: 0.42, keys: [   /* (the user's wand sheet 06–07: raised high behind, then thrust, a step in) */
    [0.24, { ux: -2.4, uz: -0.45, fx: -1.3, m: 3.1, sy: 0.3, hy: 0.15, sx: -0.08, cr: 0.35, st: 0.1, bx: 0.25, bz: -0.45, bf: -0.5 }],
    [0.42, { ux: -1.55, uz: 0.05, fx: -0.05, m: 3.0, sy: -0.3, hy: -0.15, sx: 0.18, cr: 0.3, st: 0.8, bx: 0.45, bz: -0.25, bf: -0.3 }],
    [0.66, { ux: -1.45, uz: 0.05, fx: -0.15, m: 3.0, sy: -0.25, sx: 0.12, cr: 0.25, st: 0.6, bx: 0.35, bz: -0.25, bf: -0.3 }]] };

// each weapon's family, and its basic blows 1 and 2 (the third is its finisher, player.js FINISHER)
export const WEAPON_FAMILY = { sword: 'blade', wand: 'blade', dagger: 'dagger', greatsword: 'blade2', claymore: 'blade2', battleaxe: 'blade2', whip: 'blade', flail: 'head', axe: 'head', mace: 'head', torch: 'head',
    spear: 'pole', halberd: 'pole', bo: 'pole', staff: 'pole', fists: 'fist' };
const CHAIN = { sword: ['diag_dl', 'diag_ur'], dagger: ['poke', 'right'], greatsword: ['down', 'right'], claymore: ['down', 'right'], battleaxe: ['down', 'right'], whip: ['down', 'right'], flail: ['down', 'right'],   /* (the whip and flail sheets: 05 the crack / the heavy strike, 06 the sweep) */   /* (the two-handed sheet: an overhead crush, then a sweep) */ axe: ['down', 'right'],   /* (the axe sheet: 05 an overhead chop, 06 a horizontal hack) */ mace: ['diag_dl', 'right'],
    torch: ['right', 'left'], spear: ['poke', 'poke'], halberd: ['diag_dl', 'poke'], bo: ['diag_dl', 'left'], staff: ['diag_dl', 'poke'], wand: ['poke', 'right'], fists: ['poke', 'right'] };
// combos (the user 2026-12-12: "create combo after this like down up power down"): a list of steps, each a direction
// played with the weapon held; a power step holds its wind-up, then lands harder (skills chain them the same way)
export const COMBOS = {
    down_up_power: { label: 'Down, up, power down', steps: [{ dir: 'down' }, { dir: 'up' }, { dir: 'down', power: true }] },
    advance: { label: 'Advancing: ↙ step, ↘ step, poke step', steps: [{ dir: 'diag_dl', lunge: 1 }, { dir: 'diag_dr', lunge: 1 }, { dir: 'poke', power: true, lunge: 1 }] },
    cross: { label: 'Cross (↙ then ↘)', steps: [{ dir: 'diag_dl' }, { dir: 'diag_dr' }] },
    whirl: { label: 'Right, left, poke', steps: [{ dir: 'right' }, { dir: 'left' }, { dir: 'poke', power: true }] },
    rising: { label: 'Rising X (↗ ↖ then down)', steps: [{ dir: 'diag_ur' }, { dir: 'diag_ul' }, { dir: 'down', power: true }] },
};
export const STEP_S = 0.55, POWER_S = 0.95;   /* a step's length (s), a power step's */
/* a power step's time: lingers in the wind-up (to 0.3 at half its length), then strikes fast */
export const powerK = t => (t < 0.5 ? t * 0.6 : 0.3 + (t - 0.5) * 1.4);
// a combo at time t (s) for a weapon: { id, k, step } or null once done
export function comboAt(combo, type, t) {
    let went = 0;   /* (the ground covered by the steps already made, m) */
    for (const [i, st] of combo.steps.entries()) {
        const len = st.power ? POWER_S : STEP_S, lu = st.lunge ?? 0;
        if (t < len) { const k = st.power ? powerK(t / len) : t / len; return { id: attackDir(type, st.dir), k, step: i, lunge: lu, travel: went + lungeAt(k) * LUNGE_M * lu }; }
        t -= len; went += LUNGE_M * lu;
    }
    return null;
}
export const comboLen = combo => combo.steps.reduce((a, st) => a + (st.power ? POWER_S : STEP_S), 0);
// a step forward with an attack (the user 2026-12-12: "combine one attack with a step forward"): any attack may lunge — the
// body travels LUNGE_M (× its lunge, 0…1) as the blow comes in, front knee bent, back leg stretched; lungeAt(k): the
// share of the step made at k (none in the wind-up, all of it by the blow, held through the follow-through)
export const LUNGE_M = 0.9;
export const lungeAt = k => { const f = Math.min(1, Math.max(0, (k - 0.18) / 0.36)); return f * f * (3 - 2 * f); };
/* the stance's weight at k: in with the step, out over the recovery */
export const lungePose = k => lungeAt(k) * (k < 0.78 ? 1 : Math.max(0, 1 - (k - 0.78) / 0.22));
// a weapon's attack in a direction (a wand pokes with its flick, a dagger with its stab)
export const attackDir = (type, dir) => { const fam = WEAPON_FAMILY[type] ?? 'fist'; const id = dir === 'poke' && (type === 'wand' || type === 'spear') ? `${type}_poke` : `${fam}_${dir}`; return ATTACKS[id] ? id : null; };
export const WEAPON_ATTACKS = Object.fromEntries(Object.keys(WEAPON_FAMILY).map(w => [w, DIRECTIONS.map(d => attackDir(w, d)).filter(Boolean)]));
// the basic blow: a weapon's first or second attack (combo 1, 2…); anything else punches
export const attackFor = (type, combo = 1) => { const c = CHAIN[type] ?? CHAIN.fists; return attackDir(WEAPON_FAMILY[type] ? type : 'fists', c[(Math.max(1, combo) - 1) % c.length]); };
export const TWO_HANDED = new Set(['greatsword', 'claymore', 'battleaxe', 'spear', 'halberd', 'bo']);
