// The v2 character models (POC 2026-11-22), by the look's v2 key. References: docs/3d/characters/reference_v2.jpg,
// docs/3d/characters/base_mesh_reference.jpg
import { buildSeraphina } from './seraphina.js';
import { buildSeraphinaRebel } from './seraphina_rebel.js';
import { buildSeraphinaRebelNew } from './seraphina_rebel_new.js';
import { buildAnyaRebelNew } from './anya_rebel_new.js';
import { buildElira } from './elira.js';
import { buildTavi } from './tavi.js';
import { buildSorel } from './sorel.js';
import { buildBase } from './base.js';
import { buildEldrin } from './eldrin.js';
import { buildEldrinNew, eldrinDressed } from './eldrin_new.js';
import { buildNychtoros } from './nychtoros.js';
import { DRESSES } from './dress.js';
export const V2_MODELS = {
    seraphina: buildSeraphina,   // (the Queen of Carnage — the 11-22 proof of concept)
    seraphina_rebel: buildSeraphinaRebel,   // (Seraphina's variants: one model each)
    anya_rebel_new: buildAnyaRebelNew,   // (2026-12-27: Anya the rebel, after the user's sheet and painting)
    seraphina_rebel_new: buildSeraphinaRebelNew,   // (2026-12-27: after the user's sheet and painting)
    tavi: buildTavi,
    sorel: buildSorel,
    elira: buildElira,   // (2026-12-30: Eldrin's sister, after the user's picture)
    eldrin: buildEldrin,
    eldrin_new: buildEldrinNew,   // (2026-12-27: after the user's picture; the game's Eldrin since that day — 'eldrin' above is the old one)
    nychtoros: buildNychtoros,   // (2026-12-02: the tattered wraith, after the user's sheet)
    // (the base bodies, undressed — or in one of the Sculptor's basic outfits: look.sculpt.dress, dress.js)
    // (2026-12-09, the user: one base per sex — the male base and the female base; no v2 / v3 any more)
    base_male: ctx => buildBase(ctx, { sex: 'male', outfit: DRESSES[ctx.look?.sculpt?.dress] ?? null }),
    base_male_v3: ctx => buildBase(ctx, { sex: 'male', outfit: DRESSES[ctx.look?.sculpt?.dress] ?? null }),   /* (the male base now: kept for looks saved with it) */
    base_female: ctx => buildBase(ctx, { sex: 'female', outfit: DRESSES[ctx.look?.sculpt?.dress] ?? null }),
    base_female_v3: ctx => buildBase(ctx, { sex: 'female', outfit: DRESSES[ctx.look?.sculpt?.dress] ?? null }),   /* (the female base now: kept for looks saved with it) */
};

// A character whose head stays their own on a body dressed by the wardrobe (character.js): { skin, look(L), wear(ctx, body, bald) }
/** Models whose own sculpted ears stand in for their race's (shaped with the head, on the face kit). */
export const V2_OWN_EARS = new Set(['seraphina_rebel_new', 'anya_rebel_new', 'elira', 'tavi', 'sorel']);
export const V2_HEADS = { eldrin_new: eldrinDressed };
