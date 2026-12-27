// The body types (2026-12-09, the user's terms: the base → the body type → the character): each a layer of differences on
// top of its sex's base (layers/<id>.json; look.body.shape = id). [id, name, sex, the preset it is shown at in the Sculptor]
export const BODY_TYPES = [
    ['female_elder', 'Female elder', 'female', 'elder_female'], ['female_elder_fat', 'Female elder fat', 'female', 'elder_female'], ['female_elder_skinny', 'Female elder skinny', 'female', 'elder_female'],
    ['female_fat', 'Female fat', 'female', 'adult_female'], ['female_kid', 'Female kid', 'female', 'child_female'], ['female_kid_fat', 'Female kid fat', 'female', 'child_female'], ['female_skinny', 'Female skinny', 'female', 'adult_female'],
    ['male_elder', 'Male elder', 'male', 'elder_male'], ['male_elder_fat', 'Male elder fat', 'male', 'elder_male'], ['male_elder_skinny', 'Male elder skinny', 'male', 'elder_male'],
    ['male_fat', 'Male fat', 'male', 'adult_male'], ['male_kid', 'Male kid', 'male', 'child_male'], ['male_kid_fat', 'Male kid fat', 'male', 'child_male'], ['male_skinny', 'Male skinny', 'male', 'adult_male'],
    // (2026-12-09, the user's sheets) the buffed bodies (no hair) and the werewolves (base.js builds the wolf's head, legs, tail)
    ['male_buff', 'Male buffed', 'male', 'adult_male'], ['female_buff', 'Female buffed', 'female', 'adult_female'],
    ['male_werewolf', 'Male werewolf', 'male', 'adult_male'], ['female_werewolf', 'Female werewolf', 'female', 'adult_female'],
];
// How far a body type holds its arms from its sides (radians, on top of the usual), so they hang clear of it.
export const ARM_OUT = { male_fat: 0.13, female_fat: 0.13, male_elder_fat: 0.13, female_elder_fat: 0.13, male_kid_fat: 0.1, female_kid_fat: 0.1 };
export const sexOfPreset = preset => (/female/.test(preset ?? '') ? 'female' : 'male');
