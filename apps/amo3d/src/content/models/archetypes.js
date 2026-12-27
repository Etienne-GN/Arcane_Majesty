// Role archetypes for the Forge. Each is a complete, normalized look: a quick starting point that
// the player can then change slot by slot. They deliberately reuse the same part library as the
// rest of the game, so there are no special-case role outfits.
import { normalizeLook } from './look.js';

const CLEAN = {
    torso: { id: 'peasant_shirt', colors: { primary: '#9c855f', collar: '#6a5538', trim: '#c4b896', shirt: '#9c855f' } },
    legs: { id: 'trousers', colors: { primary: '#3a3028', dark: '#241c16' } },
    feet: { id: 'shoes', colors: { primary: '#4a3020', dark: '#2a1a10' } },
    arms: { id: 'sleeves', colors: { primary: '#8a7452', trim: '#c4b896' } },
    shoulders: { id: 'none' },
    waist: { id: 'belt', colors: { primary: '#5a3520', trim: '#b89a5a', dark: '#3a2214' } },
    neck: { id: 'none' },
    headgear: { id: 'none' },
    cape: { id: 'none' },
    back: { id: 'none' },
    accessory: { id: 'none' },
    left: { id: 'none' },
    right: { id: 'none' },
};

const make = ({ body, face, hair, facialHair, parts }) => normalizeLook({
    body,
    face,
    hair,
    facialHair,
    parts: { ...CLEAN, ...parts },
});

const STEEL = { primary: '#8d99a6', trim: '#d4a84a', steel: '#b8c2cc' };
const RED = { primary: '#8f2630', collar: '#5e1720', trim: '#d0a44a', vest: '#241a16', shirt: '#1a1411', leather: '#4c2e1e', steel: '#9aa0a8' };
const BLUE = { primary: '#283a5e', collar: '#18233c', trim: '#c9b06a', vest: '#1c2028', shirt: '#d8d0c0', leather: '#3a2a1c', steel: '#9aa0a8' };
const GREEN = { primary: '#3d5136', collar: '#26331f', trim: '#b89a5a', vest: '#242018', shirt: '#cfc2a4', leather: '#4a3422', steel: '#9aa0a8' };
const NOBLE = { primary: '#4a2450', collar: '#2c1432', trim: '#e2c060', vest: '#1a101e', shirt: '#e8e0cc', leather: '#3a2418', steel: '#b8c2cc' };
const ROBE = { primary: '#35275a', collar: '#1e1638', trim: '#c9a84e', vest: '#1c1426', shirt: '#241c34', leather: '#3a2a20', steel: '#9aa0a8' };

export const ARCHETYPES = {
    soldier: {
        label: 'Soldier', name: 'Soldier', lore: 'A line soldier of the free companies, drilled and weary.',
        look: make({
            body: { preset: 'adult_male', skin: '#d4a27a' },
            hair: { style: 'short', color: '#3a2418' },
            facialHair: { style: 'stubble', color: '#3a2418' },
            parts: {
                torso: { id: 'armour', colors: STEEL },
                shoulders: { id: 'steel_pauldrons', colors: STEEL },
                arms: { id: 'bracers', colors: { primary: '#5a3520', trim: '#d4a84a', sleeve: '#8d99a6' } },
                headgear: { id: 'helmet', colors: { primary: '#9aa0a8', trim: '#6a7078' } },
                cape: { id: 'travelling_cloak', colors: { primary: '#6e1f26', trim: '#d0a44a' } },
                right: { id: 'sword', accent: '#c9d3e0' },
                left: { id: 'shield', accent: '#8f2630' },
            },
        }),
    },
    soldier_left: {
        label: 'Left-handed soldier', name: 'Left-handed soldier', lore: 'The same discipline, mirrored. The shield hand is not the sword hand.',
        look: make({
            body: { preset: 'adult_female', skin: '#c98f6a' },
            hair: { style: 'braids', color: '#5a3a22' },
            facialHair: { style: 'none', color: '#5a3a22' },
            parts: {
                torso: { id: 'armour', colors: STEEL },
                shoulders: { id: 'steel_pauldrons', colors: STEEL },
                arms: { id: 'bracers', colors: { primary: '#5a3520', trim: '#d4a84a', sleeve: '#8d99a6' } },
                headgear: { id: 'helmet', colors: { primary: '#9aa0a8', trim: '#6a7078' } },
                cape: { id: 'travelling_cloak', colors: { primary: '#283a5e', trim: '#c9b06a' } },
                left: { id: 'sword', accent: '#c9d3e0' },
                right: { id: 'shield', accent: '#283a5e' },
            },
        }),
    },
    guard: {
        label: 'Guard', name: 'Gate guard', lore: 'A town guard in borrowed steel, spear across the shoulder.',
        look: make({
            body: { preset: 'adult_male', skin: '#a8704a' },
            hair: { style: 'short', color: '#1a1410' },
            facialHair: { style: 'moustache', color: '#1a1410' },
            parts: {
                torso: { id: 'armour', colors: RED },
                shoulders: { id: 'pauldron', colors: { primary: '#3a2214', trim: '#d0a44a' } },
                legs: { id: 'trousers', colors: { primary: '#2a2420', dark: '#1a1614' } },
                feet: { id: 'boots', colors: { primary: '#4a2e1c', dark: '#2e1c10' } },
                headgear: { id: 'helmet', colors: { primary: '#7a808a', trim: '#5a6068' } },
                right: { id: 'spear', accent: '#c9d3e0' },
                left: { id: 'shield', accent: '#8f2630' },
            },
        }),
    },
    trader: {
        label: 'Trader', name: 'Road trader', lore: 'A merchant with a full satchel and an eye for the better road.',
        look: make({
            body: { preset: 'adult_female', skin: '#e2b48f' },
            hair: { style: 'ponytail', color: '#6a4528' },
            facialHair: { style: 'none', color: '#6a4528' },
            parts: {
                torso: { id: 'tunic', colors: GREEN },
                legs: { id: 'trousers', colors: { primary: '#3a3028', dark: '#241c16' } },
                feet: { id: 'shoes', colors: { primary: '#4a3020', dark: '#2a1a10' } },
                waist: { id: 'belt', colors: { primary: '#5a3520', trim: '#b89a5a', dark: '#3a2214' } },
                neck: { id: 'scarf', colors: { primary: '#7a2a2a', trim: '#c8a050' } },
                back: { id: 'satchel', colors: { primary: '#5a3520', dark: '#3e2416', trim: '#b89a5a' } },
                right: { id: 'dagger', accent: '#c9d3e0' },
            },
        }),
    },
    civilian: {
        label: 'Civilian', name: 'Townsperson', lore: 'A townsfolk face from the street, unarmoured and unarmed.',
        look: make({
            body: { preset: 'adult_female', skin: '#c98f6a' },
            hair: { style: 'long', color: '#3a2418' },
            facialHair: { style: 'none', color: '#3a2418' },
            parts: {
                torso: { id: 'linen', colors: { primary: '#d8ccb0', collar: '#c4b896', trim: '#c4b896', shirt: '#d8ccb0' } },
                legs: { id: 'linen_trousers', colors: { primary: '#cfc2a4', dark: '#9a8e74' } },
                feet: { id: 'shoes', colors: { primary: '#4a3020', dark: '#2a1a10' } },
                arms: { id: 'sleeves', colors: { primary: '#d8ccb0', trim: '#c4b896' } },
                waist: { id: 'belt', colors: { primary: '#5a3520', trim: '#b89a5a', dark: '#3a2214' } },
                neck: { id: 'none' },
            },
        }),
    },
    noble: {
        label: 'Noble', name: 'Noble', lore: 'Velvet, gold and a cloak that has never seen a road.',
        look: make({
            body: { preset: 'adult_female', skin: '#f1c9a5' },
            hair: { style: 'braids', color: '#d9b25a' },
            facialHair: { style: 'none', color: '#d9b25a' },
            parts: {
                torso: { id: 'longcoat', colors: NOBLE },
                legs: { id: 'trousers', colors: { primary: '#2a2030', dark: '#1a1420' } },
                feet: { id: 'boots', colors: { primary: '#3a2418', dark: '#241610' } },
                arms: { id: 'sleeves', colors: { primary: '#4a2450', trim: '#e2c060' } },
                waist: { id: 'sash', colors: { primary: '#4a2450', trim: '#e2c060' } },
                neck: { id: 'necklace', colors: { primary: '#e2c060', trim: '#7ff5e6' } },
                cape: { id: 'travelling_cloak', colors: { primary: '#3a1c40', trim: '#e2c060' } },
                accessory: { id: 'earrings', colors: { primary: '#e2c060', trim: '#7ff5e6' } },
            },
        }),
    },
    child: {
        label: 'Child', name: 'Child', lore: 'Small, quick, and always somewhere they were told not to be.',
        look: make({
            body: { preset: 'child_male', skin: '#e2b48f' },
            hair: { style: 'tousled', color: '#5a3a22' },
            facialHair: { style: 'none', color: '#5a3a22' },
            parts: {
                torso: { id: 'peasant_shirt', colors: { primary: '#b9a27a', collar: '#8a7654', trim: '#6a5a42', shirt: '#b9a27a' } },
                legs: { id: 'trousers', colors: { primary: '#4a3a2a', dark: '#2e2418' } },
                feet: { id: 'shoes', colors: { primary: '#4a3020', dark: '#2a1a10' } },
                arms: { id: 'sleeves', colors: { primary: '#b9a27a', trim: '#6a5a42' } },
                waist: { id: 'none' },
                back: { id: 'none' },
            },
        }),
    },
    mage: {
        label: 'Mage', name: 'Mage', lore: 'Robes, a travelling hat, and a staff that hums when the wind turns.',
        look: make({
            body: { preset: 'adult_male', skin: '#d4a27a' },
            hair: { style: 'long', color: '#8a8a8a' },
            facialHair: { style: 'beard', color: '#8a8a8a' },
            parts: {
                torso: { id: 'robe', colors: ROBE },
                legs: { id: 'trousers', colors: { primary: '#241c34', dark: '#18121f' } },
                feet: { id: 'boots', colors: { primary: '#3a2a20', dark: '#241810' } },
                arms: { id: 'sleeves', colors: { primary: '#35275a', trim: '#c9a84e' } },
                waist: { id: 'sash', colors: { primary: '#1e1638', trim: '#c9a84e' } },
                headgear: { id: 'wide_hat', colors: { primary: '#2a2350', trim: '#ffcf6a' } },
                cape: { id: 'travelling_cloak', colors: { primary: '#241a3a', trim: '#c9a84e' } },
                back: { id: 'satchel', colors: { primary: '#3a2a20', dark: '#241810', trim: '#b89a5a' } },
                right: { id: 'staff', accent: '#7ff5e6' },
            },
        }),
    },
    peasant: {
        label: 'Peasant', name: 'Fieldhand', lore: 'A fieldhand in rough linen, hands already scarred from the harvest.',
        look: make({
            body: { preset: 'adult_male', skin: '#a8704a' },
            hair: { style: 'short', color: '#3a2418' },
            facialHair: { style: 'moustache', color: '#3a2418' },
            parts: {
                torso: { id: 'peasant_shirt', colors: { primary: '#9c855f', collar: '#6a5538', trim: '#c4b896', shirt: '#9c855f' } },
                legs: { id: 'linen_trousers', colors: { primary: '#cfc2a4', dark: '#9a8e74' } },
                feet: { id: 'shoes', colors: { primary: '#5a4030', dark: '#3a2818' } },
                arms: { id: 'sleeves', colors: { primary: '#9c855f', trim: '#6a5538' } },
                waist: { id: 'belt', colors: { primary: '#5a3520', trim: '#b89a5a', dark: '#3a2214' } },
                back: { id: 'none' },
            },
        }),
    },
};


// The user's character variations sheet (0.66 Raiment, 2026-12-16: "the kind of things I want in this game") — ten women
// and ten men, each a whole look built from the wearable pieces (every one of them an item).
const P = (id, colors) => ({ id, ...(colors ? { colors } : {}) });
const GOLD = '#d4a84a', PLATE = { primary: '#a9afb8', dark: '#5c616a', trim: '#c9a24a' };
const NO = { arms: P('none'), shoulders: P('none'), waist: P('none'), neck: P('none'), headgear: P('none'), cape: P('none'), back: P('none'), quiver: P('none') };
const sheet = (label, lore, sex, skin, hair, beard, parts) => ({
    label, name: label, lore, sheet: true,
    look: make({ body: { preset: sex === 'F' ? 'adult_female' : 'adult_male', skin }, hair, facialHair: beard ?? { style: 'none', color: hair.color }, parts: { ...NO, ...parts } }),
});
export const SHEET_ARCHETYPES = {
    knight_f: sheet('Knight', 'Plate edged in gold over a mail skirt, sword and shield.', 'F', '#e2b590', { style: 'braids', color: '#8a5a2a' }, null, {
        torso: P('plate_cuirass', { primary: '#5a4a3a', steel: '#b8bcc4', trim: GOLD, mail: '#585e67' }), arms: P('plate_arms', PLATE), legs: P('plate_legs', PLATE), feet: P('sabatons', { primary: '#a8acb4' }),
        shoulders: P('steel_pauldrons', { primary: '#9aa0a8', trim: GOLD }), waist: P('tassets', { primary: '#a8acb4' }), cape: P('short_cape', { primary: '#8a1a24', trim: GOLD }), right: { id: 'sword' }, left: { id: 'shield', accent: '#8a1a24' } }),
    sorceress: sheet('Sorceress', 'Violet robes with a layered collar, a circlet and a staff.', 'F', '#ecc8a8', { style: 'wavy', color: '#2a1a14' }, null, {
        torso: P('mage_robe', { primary: '#4a1a5a', collar: '#2a1a4a', trim: GOLD }), legs: P('trousers', { primary: '#2a1a2a', dark: '#2a1a2a' }), feet: P('shoes', { primary: '#2a1a1a' }),
        headgear: P('circlet', { primary: '#e8c878', trim: '#b06ae8' }), neck: P('amulet', { primary: GOLD, trim: '#b06ae8' }), waist: P('sash', { primary: '#2a1a4a' }), right: { id: 'staff' } }),
    ranger: sheet('Ranger', 'Green leathers, a hooded cloak, a bow and a full quiver.', 'F', '#d8a880', { style: 'ponytail', color: '#a05a2a' }, null, {
        torso: P('ranger_jerkin'), arms: P('bracers', { primary: '#3e2a18', trim: '#8a6a44', sleeve: '#4a5a2a' }), legs: P('trousers', { primary: '#3a3020', dark: '#3a3020' }), feet: P('boots'),
        cape: P('hooded_cloak'), quiver: P('large_quiver'), waist: P('pouches'), right: { id: 'bow' } }),
    rogue: sheet('Rogue', 'Black leather, crossed straps, a hood up and two knives.', 'F', '#e0b090', { style: 'ponytail', color: '#1a1410' }, null, {
        torso: P('rogue_vest'), arms: P('wraps', { primary: '#4a4048' }), legs: P('trousers', { primary: '#1e1a1e', dark: '#1e1a1e' }), feet: P('riding_boots'),
        headgear: P('hood', { primary: '#1e1a22' }), waist: P('pouches', { primary: '#2a1e16', trim: '#8a8e96', dark: '#1a1410' }), right: { id: 'dagger' }, left: { id: 'dagger' } }),
    noble_f: sheet('Noble', 'A blue silk gown, a laced bodice, gold at the throat and on the brow.', 'F', '#f0d0b8', { style: 'crown_braid', color: '#c8a060' }, null, {
        torso: P('noble_gown'), feet: P('shoes', { primary: '#2a3a5a' }), headgear: P('circlet', { primary: '#e8c878', trim: '#4ab8e8' }), neck: P('necklace', { primary: GOLD, trim: '#4ab8e8' }), cape: P('short_cape', { primary: '#1a2a4a', trim: GOLD }) }),
    cleric: sheet('Cleric', 'White vestments with a red stole, a holy amulet and a mace.', 'F', '#d8a880', { style: 'bun', color: '#5a3a22' }, null, {
        torso: P('vestment', { primary: '#e8e2d4', collar: '#c8c0b0', trim: GOLD, stole: '#8a1a24' }), arms: P('sleeves', { primary: '#e8e2d4' }), legs: P('trousers', { primary: '#c8c0b0', dark: '#c8c0b0' }), feet: P('sandals'),
        neck: P('amulet', { primary: GOLD, trim: '#f0e0a0' }), waist: P('rope_belt', { primary: '#d4a84a' }), right: { id: 'mace' } }),
    blacksmith_f: sheet('Blacksmith', 'A leather apron over bare arms, boots, a hammer.', 'F', '#c08a60', { style: 'ponytail', color: '#3a2418' }, null, {
        torso: P('apron', { primary: '#5a3a22', trim: '#2a1a10', shirt: '#4a4038' }), arms: P('bare'), legs: P('trousers', { primary: '#3a3028', dark: '#3a3028' }), feet: P('boots'), waist: P('belt'), right: { id: 'mace' } }),
    peasant_f: sheet('Peasant', 'A laced brown dress over a linen shirt, braids, plain shoes.', 'F', '#e2b590', { style: 'braids', color: '#c89a5a' }, null, {
        torso: P('peasant_dress'), arms: P('sleeves', { primary: '#d8ccb0' }), feet: P('shoes'), waist: P('rope_belt'), back: P('satchel', { primary: '#6a4a2a' }) }),
    barbarian_f: sheet('Barbarian', 'Fur and leather straps, a bone pauldron, an axe.', 'F', '#c8906a', { style: 'warrior_braids', color: '#c86a2a' }, null, {
        torso: P('fur_harness'), arms: P('bracers', { primary: '#3e2416', trim: '#8a8e96', sleeve: 'none' }), legs: P('trousers', { primary: '#4a3424', dark: '#4a3424' }), feet: P('fur_boots'),
        shoulders: P('bone_pauldron'), waist: P('belt', { primary: '#3e2416', trim: '#8a8e96', dark: '#2a1a10' }), right: { id: 'axe' } }),
    alchemist: sheet('Alchemist', 'An apron, goggles on the brow, a belt of vials.', 'F', '#e8c0a0', { style: 'bun', color: '#7a3a1a' }, null, {
        torso: P('apron', { primary: '#4a5a3a', trim: '#3e2a18', shirt: '#d8ccb0' }), arms: P('sleeves', { primary: '#d8ccb0' }), legs: P('trousers', { primary: '#3a3028', dark: '#3a3028' }), feet: P('boots'),
        headgear: P('goggles'), waist: P('potion_belt'), back: P('satchel', { primary: '#5a3a22' }) }),
    paladin: sheet('Paladin', 'Plate under a blue tabard with a gold sun, a mace and a shield.', 'M', '#d8a880', { style: 'short', color: '#c8a060' }, { style: 'boxed_beard', color: '#b8904a' }, {
        torso: P('paladin_plate'), arms: P('plate_arms', PLATE), legs: P('plate_legs', PLATE), feet: P('sabatons', { primary: '#a8acb4' }), shoulders: P('steel_pauldrons', { primary: '#9aa0a8', trim: GOLD }),
        waist: P('belt'), cape: P('travelling_cloak', { primary: '#1a2a5a', trim: GOLD }), right: { id: 'mace' }, left: { id: 'shield', accent: '#2a4a8a' } }),
    wizard: sheet('Wizard', 'A tall hat, a blue robe with a gold collar, a staff.', 'M', '#e2b590', { style: 'long', color: '#d8d4cc' }, { style: 'full_beard', color: '#e4e0d8' }, {
        torso: P('mage_robe'), legs: P('trousers', { primary: '#1a1a3a', dark: '#1a1a3a' }), feet: P('shoes', { primary: '#2a1a1a' }), headgear: P('wizard_hat', { primary: '#2a2a6a', trim: '#ffcf6a' }), waist: P('sash', { primary: '#4a2a7a' }), right: { id: 'staff' } }),
    hunter: sheet('Hunter', 'Brown leathers, a cloak, a bow and a quiver of arrows.', 'M', '#c8906a', { style: 'tousled', color: '#4a3020' }, { style: 'stubble', color: '#4a3020' }, {
        torso: P('ranger_jerkin', { primary: '#5a3e24', collar: '#3e2a18', trim: '#8a6a44', lace: '#c8b48a' }), arms: P('bracers', { primary: '#3e2a18', trim: '#8a6a44', sleeve: '#6a5a3a' }), legs: P('trousers', { primary: '#3a3020', dark: '#3a3020' }), feet: P('boots'),
        cape: P('hooded_cloak', { primary: '#4a3a24', trim: '#8a6a44' }), quiver: P('hunters_quiver'), waist: P('pouches'), right: { id: 'bow' } }),
    thief: sheet('Thief', 'Hooded, strapped, wrapped forearms and a knife in each hand.', 'M', '#d8a880', { style: 'undercut', color: '#1a1410' }, { style: 'stubble', color: '#1a1410' }, {
        torso: P('rogue_vest', { primary: '#2a2420', collar: '#1a1410', trim: '#8a8e96', shirt: '#3a3030' }), arms: P('wraps', { primary: '#3a3030' }), legs: P('trousers', { primary: '#1e1a1e', dark: '#1e1a1e' }), feet: P('boots', { primary: '#2a1e16', dark: '#1a120c' }),
        headgear: P('hood', { primary: '#2a2420' }), neck: P('scarf', { primary: '#2a2420', trim: '#3a3030' }), right: { id: 'dagger' }, left: { id: 'dagger' } }),
    lord: sheet('Lord', 'A slashed doublet, a fur-trimmed cloak, a gold circlet, a sword at the hip.', 'M', '#e8c0a0', { style: 'short', color: '#3a2418' }, { style: 'goatee', color: '#3a2418' }, {
        torso: P('doublet'), legs: P('breeches', { primary: '#2a1a1a', dark: '#1a1010', hose: '#3a2a2a' }), feet: P('riding_boots'), headgear: P('circlet', { primary: '#e8c878', trim: '#c0402a' }),
        cape: P('fur_cloak', { primary: '#6a1a2a', trim: '#8a7a64' }), neck: P('necklace', { primary: GOLD, trim: '#c0402a' }), right: { id: 'sword' } }),
    barbarian: sheet('Barbarian', 'Bare-chested in a fur harness, a bone pauldron, a great axe.', 'M', '#c8906a', { style: 'warrior_braids', color: '#3a2418' }, { style: 'braided_beard', color: '#3a2418' }, {
        torso: P('fur_harness'), arms: P('bracers', { primary: '#3e2416', trim: '#8a8e96', sleeve: 'none' }), legs: P('trousers', { primary: '#4a3424', dark: '#4a3424' }), feet: P('fur_boots'),
        shoulders: P('bone_pauldron'), waist: P('belt', { primary: '#3e2416', trim: '#8a8e96', dark: '#2a1a10' }), right: { id: 'battleaxe' } }),
    blacksmith: sheet('Blacksmith', 'A leather apron, bare arms, a beard and a hammer.', 'M', '#c08a60', { style: 'short', color: '#2a1a10' }, { style: 'forked_beard', color: '#2a1a10' }, {
        torso: P('apron', { primary: '#5a3a22', trim: '#2a1a10', shirt: '#4a4038' }), arms: P('bare'), legs: P('trousers', { primary: '#3a3028', dark: '#3a3028' }), feet: P('boots'), waist: P('belt'), right: { id: 'mace' } }),
    villager: sheet('Villager', 'A patched tunic, plain trousers and shoes.', 'M', '#e2b590', { style: 'tousled', color: '#7a5a3a' }, { style: 'stubble', color: '#7a5a3a' }, {
        torso: P('patched_tunic'), arms: P('sleeves', { primary: '#7a6a4a' }), legs: P('trousers', { primary: '#4a4030', dark: '#4a4030' }), feet: P('shoes'), waist: P('rope_belt') }),
    monk: sheet('Monk', 'A saffron robe wrapped and sashed, beads, wrapped forearms, a staff.', 'M', '#c8906a', { style: 'bald', color: '#2a1a10' }, null, {
        torso: P('monk_robe'), arms: P('wraps'), legs: P('trousers', { primary: '#b8742a', dark: '#b8742a' }), feet: P('sandals'), neck: P('beads'), right: { id: 'bo' } }),
    mercenary: sheet('Mercenary', 'Mail to the knee under a leather surcoat, a leather pauldron, a greatsword.', 'M', '#d8a880', { style: 'top_tail', color: '#4a3020' }, { style: 'stubble', color: '#4a3020' }, {
        torso: P('hauberk'), arms: P('gloves', { primary: '#3e2a18', sleeve: '#7a7f88' }), legs: P('trousers', { primary: '#3a3028', dark: '#3a3028' }), feet: P('riding_boots'),
        shoulders: P('pauldron'), waist: P('belt'), right: { id: 'claymore' } }),
};
Object.assign(ARCHETYPES, SHEET_ARCHETYPES);
export const SHEET_ORDER = Object.keys(SHEET_ARCHETYPES);

const ORDER = ['soldier', 'soldier_left', 'guard', 'trader', 'civilian', 'noble', 'child', 'mage', 'peasant', ...SHEET_ORDER];
export const BUILTIN_ROLES = new Set(ORDER);
// (2026-12-17, Sculptor dressing D4: "archetypes as editable roles") content/roles/<id>.json — { id, label, lore, look } dresses,
// renames or adds a role; { id, hidden: true } takes a built-in one away (its townsfolk fall back to the civilian's look)
const ROLE_FILES = import.meta.glob('../roles/*.json', { eager: true, import: 'default' }), ROLES = {};
for (const R of Object.values(ROLE_FILES)) if (R?.id) ROLES[R.id] = R;
globalThis.__wsOverlay?.('roles', ROLES);   /* (the Workshop app: the phone's own role files) */
for (const R of Object.values(ROLES)) {
    if (!R?.id || !/^[a-z0-9_]{1,40}$/.test(R.id)) continue;
    if (R.hidden) { if (R.id !== 'civilian') delete ARCHETYPES[R.id]; continue; }   /* (the civilian stays: everyone's fallback) */
    const was = ARCHETYPES[R.id];
    ARCHETYPES[R.id] = { ...(was ?? {}), label: R.label ?? was?.label ?? R.id, name: R.label ?? was?.name ?? R.id, lore: R.lore ?? was?.lore ?? '', look: R.look ? normalizeLook(R.look) : was?.look ?? ARCHETYPES.civilian.look, own: true };
    if (!ORDER.includes(R.id)) ORDER.push(R.id);
}
export const ARCHETYPE_ORDER = ORDER.filter(id => ARCHETYPES[id]);
