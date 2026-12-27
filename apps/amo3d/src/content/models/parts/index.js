// The part catalog: one list per slot. The Forge and createCharacter both read this.
import { TORSO } from './torso.js';
import { LEGS } from './legs.js';
import { FEET } from './feet.js';
import { ARMS } from './arms.js';
import { SHOULDERS } from './shoulders.js';
import { WAIST } from './waist.js';
import { NECK } from './neck.js';
import { HEADGEAR } from './headgear.js';
import { CAPE } from './cape.js';
import { BACK } from './back.js';
import { ACCESSORY } from './accessory.js';
import { RING, WRIST } from './jewellery.js';
import { QUIVER } from './quiver.js';

export const PART_CATALOG = {
    torso: TORSO,
    legs: LEGS,
    feet: FEET,
    arms: ARMS,
    shoulders: SHOULDERS,
    waist: WAIST,
    neck: NECK,
    headgear: HEADGEAR,
    cape: CAPE,
    back: BACK,
    accessory: ACCESSORY,
    ring: RING,
    ring2: RING,
    wrist: WRIST,
    shoulder_l: SHOULDERS, shoulder_r: SHOULDERS, arm_l: ARMS, arm_r: ARMS, wrist_l: WRIST, wrist_r: WRIST,   /* (0.66 Armoury: one side each) */
    quiver: QUIVER,
};

// Garment clones (2026-12-02, made in the Sculptor): a Library entry { id, name, garment: { slot, base } } is a part of its
// own — built and cut like its base, shaped in its own layer garment_<slot>_<id> — listed in the Forge beside its base
import { CLONES } from '../../clones.js';
for (const c of Object.values(CLONES)) {
    const g = c.garment, list = g && PART_CATALOG[g.slot], d = list?.find(p => p.id === g.base);
    if (d && !list.some(p => p.id === c.id)) list.splice(list.indexOf(d) + 1, 0, { ...d, id: c.id, label: c.name, cloneOf: g.base });
}
export function partDef(slot, id) {
    return PART_CATALOG[slot]?.find(p => p.id === id) ?? null;
}

export const OPEN_HATS = new Set(['kettle_hat', 'morion', 'fur_hat', 'leather_cap']);   /* (2026-12-27: covering hats the hair shows under, pressed flat) */
export const COVERING_HEADGEAR = new Set(['hood', 'helmet', 'coif', 'great_helm', 'kettle_hat', 'veil',
    'cowl', 'leather_cap', 'fur_hat', 'ranger_hood', 'nasal_helm', 'spangenhelm', 'coif_circlet', 'sallet', 'barbute', 'morion', 'bascinet', 'visored_bascinet', 'armet', 'horned_helm', 'crowned_helm']);   /* (0.66 Armoury) */
