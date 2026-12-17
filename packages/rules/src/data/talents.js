// Combat C2: who is good at what (spec §3). A talent sets how far a mastery can
// climb: gifted -> 10, trained -> 6, anything not listed -> untrained (3).
// Keys: weapon types (systems/weapons.js), the magic families elemental /
// light (Aurorian, arcane) / dark (Malakar, the Void: shadow), and the armour families
// cloth / leather / mail / light_plate / heavy_plate (0.66, data/armoury.js).
// Talents are data, not save fields — changing class later is a data change.

const G = 'gifted', T = 'trained';

export const STORY_TALENTS = {
    eldrin:    { cloth: G, leather: T, wand: G, staff: G, bo: T, elemental: G, light: T, dark: T },
    kael:      { heavy_plate: G, light_plate: G, mail: G, leather: T, spear: T, dagger: T, sword: G, greatsword: G, mace: T, axe: T, battleaxe: T, shield: G, crossbow: T, fists: T, light: T },
    anya:      { cloth: G, leather: T, wand: G, staff: G, bo: T, dagger: T, bow: T, elemental: T, light: G, dark: G },
    seraphina: { leather: G, mail: T, light_plate: T, cloth: T, wand: T, staff: T, spear: T, dagger: G, sword: G, greatsword: T, axe: T, shield: T, bow: T, crossbow: T, fists: T, dark: G },
};
STORY_TALENTS.eldrin_forge = STORY_TALENTS.eldrin;

export const CLASSES = {
    warrior:     { name: 'Warrior',     blurb: 'Swords and shield — the front line.',            talents: { heavy_plate: G, light_plate: G, mail: G, leather: T, sword: G, greatsword: G, shield: G, dagger: T, spear: T, mace: T, axe: T, battleaxe: T, crossbow: T, fists: T } },
    ranger:      { name: 'Ranger',      blurb: 'Bow, crossbow and dagger — strike from afar.',    talents: { leather: G, mail: T, cloth: T, bow: G, crossbow: G, dagger: G, sword: T, spear: T, elemental: T } },
    mage:        { name: 'Mage',        blurb: 'Wand, staff and the elements.',                   talents: { cloth: G, leather: T, wand: G, staff: G, elemental: G, light: T, dark: T, bo: T, dagger: T } },
    brawler:     { name: 'Brawler',     blurb: 'Fists and the bo staff — the monk.',              talents: { leather: G, cloth: G, fists: G, bo: G, dagger: T, greatsword: T, mace: T, axe: T, battleaxe: T } },
    spellsword:  { name: 'Spellsword',  blurb: 'Sword, shield and light magic — the holy knight.', talents: { heavy_plate: G, mail: G, light_plate: T, cloth: T, sword: G, shield: G, light: G, mace: T, wand: T, elemental: T } },
    shadowblade: { name: 'Shadowblade', blurb: 'Dagger, sword and dark magic — fast and cruel.',  talents: { leather: G, cloth: T, mail: T, dagger: G, sword: G, dark: G, bow: T, wand: T, fists: T } },
    seer:        { name: 'Seer',        blurb: 'Wand and light magic — healer and guide.',        talents: { cloth: G, leather: T, wand: G, light: G, staff: T, bo: T, dagger: T, elemental: T } },
    druid:       { name: 'Druid',       blurb: 'Bo staff, staff and the elements — the hermit.',  talents: { leather: G, cloth: G, bo: G, staff: G, elemental: G, spear: T, bow: T, light: T } },
};
export const CLASS_IDS = Object.keys(CLASSES);

export function talentsFor(characterId, classId) {
    if (classId && CLASSES[classId]) return CLASSES[classId].talents;
    return STORY_TALENTS[characterId] ?? {};
}
