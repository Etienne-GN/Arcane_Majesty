// Class abilities (2026-12-06, the user: "for other than mage like Eldrin, like for Kael a sword fighter, this button can
// be used for things like a charge, or battle shout — an ability or a skill related to the char type that is not bound to
// a single hand neither both"). They go on the third spell button (the old BLINK button; H on keys), beside the movement
// and seeing spells (spells.js utility: true). Not tied to a weapon: a blow lands with whatever is in the main hand
// (fists when empty). Chosen in the book of Skills → Class abilities.
//
// Same shape as a style skill (styles.js), played by amo3d game/skills.js: kind = dash · buff · leap · shadowstep · taunt
// · heal (a share of your health back) · disengage (a leap backwards, away from the fight). classes = who has it;
// level = the hero level that opens it. dist / length / radius are amo pixels (32 px = 2 m), cd in ms.

export const ABILITIES = {
    /* (the user, 2026-12-13) everyone's: a toggle on the class slot — running stays free, the Sprint is faster and drains Vigor */
    sprint: {
        id: 'sprint', name: 'Sprint', short: 'SPRINT', classes: ['all'], level: 1, kind: 'toggle', cd: 0,
        description: 'Run all out: faster than a run, but it burns Vigor while you move. Use it again to ease back to a run; winded, you only run.',
    },
    charge: {
        id: 'charge', name: 'Charge', short: 'CHARGE', classes: ['warrior', 'spellsword', 'brawler'], level: 1,
        kind: 'dash', dist: 240, length: 64, mult: 1.0, status: 'dazed', statusMs: 1200, knock: 60, cd: 12000,
        description: 'Run headlong at what is in front of you and crash into it: a blow that dazes, the gap closed in a breath.',
    },
    battle_shout: {
        id: 'battle_shout', name: 'Battle Shout', short: 'SHOUT', classes: ['warrior', 'spellsword'], level: 6,
        kind: 'buff', buff: 'rallied', buffMs: 12000, cd: 30000, provoke: 12,
        description: 'A roar that steadies your arm and draws every foe near to you: harder blows and less hurt for twelve seconds.',
    },
    second_wind: {
        id: 'second_wind', name: 'Second Wind', short: 'WIND', classes: ['warrior', 'brawler'], level: 14,
        kind: 'heal', heal: 0.3, cd: 90000,
        description: 'Breathe, set your feet, and find the strength you did not know was left: a third of your health back.',
    },
    disengage: {
        id: 'disengage', name: 'Disengage', short: 'BACK', classes: ['ranger'], level: 1,
        kind: 'disengage', dist: 150, cd: 10000,
        description: 'A leap back out of reach, to put the distance a bow needs between you and what comes at you.',
    },
    camouflage: {
        id: 'camouflage', name: 'Camouflage', short: 'HIDE', classes: ['ranger'], level: 8,
        kind: 'buff', buff: 'vanished', buffMs: 5000, veil: true, cd: 40000,
        description: 'Go still and grey as the ground: for five seconds nothing that hunts by sight can find you.',
    },
    shadow_dash: {
        id: 'shadow_dash', name: 'Shadow Dash', short: 'DASH', classes: ['shadowblade'], level: 1,
        kind: 'shadowstep', range: 160, cd: 12000,
        description: 'Step through the dark and come out behind the nearest foe, facing its back.',
    },
    smoke_bomb: {
        id: 'smoke_bomb', name: 'Smoke Bomb', short: 'SMOKE', classes: ['shadowblade'], level: 6,
        kind: 'buff', buff: 'vanished', buffMs: 3000, veil: true, cd: 30000,
        description: 'A burst of grey smoke at your feet, and you are gone from it before it clears.',
    },
    flying_kick: {
        id: 'flying_kick', name: 'Flying Kick', short: 'KICK', classes: ['brawler'], level: 6,
        kind: 'leap', dist: 120, radius: 40, mult: 1.3, status: 'dazed', statusMs: 1000, cd: 14000,
        description: 'Leap into them feet first and land among them: everything near the landing is struck and dazed.',
    },
    iron_body: {
        id: 'iron_body', name: 'Iron Body', short: 'IRON', classes: ['brawler', 'warrior'], level: 10,
        kind: 'buff', buff: 'steady', buffMs: 6000, cd: 30000,
        description: 'Set every muscle like a wall: for six seconds you take much less from any blow.',
    },
};

// The class of a hero: a made hero's own; Eldrin (no class) is a mage.
export const heroClass = stats => stats?.flags?.hero?.classId ?? 'mage';
export const abilitiesOf = classId => Object.values(ABILITIES).filter(a => a.classes.includes(classId) || a.classes.includes('all'));
