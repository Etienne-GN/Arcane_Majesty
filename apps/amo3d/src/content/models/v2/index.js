// The v2 character models (POC 2026-11-22), by the look's v2 key. References: docs/3d/characters/reference_v2.jpg,
// docs/3d/characters/base_mesh_reference.jpg
import { buildSeraphina } from './seraphina.js';
import { buildSeraphinaRebel } from './seraphina_rebel.js';
import { buildBase } from './base.js';
import { buildBodyV3 } from '../v3/body.js';
import { buildEldrin } from './eldrin.js';
import { buildNychtoros } from './nychtoros.js';
import { DRESSES } from './dress.js';
export const V2_MODELS = {
    seraphina: buildSeraphina,   // (the Queen of Carnage — the 11-22 proof of concept)
    seraphina_rebel: buildSeraphinaRebel,   // (Seraphina's variants: one model each)
    eldrin: buildEldrin,
    nychtoros: buildNychtoros,   // (2026-12-02: the tattered wraith, after the user's sheet)
    // (the base bodies, undressed — or in one of the Sculptor's basic outfits: look.sculpt.dress, dress.js)
    // (2026-12-07, the user: the male base is v3's — base.js isV3 — and the old male kept as v2)
    base_male: ctx => buildBase(ctx, { sex: 'male', outfit: DRESSES[ctx.look?.sculpt?.dress] ?? null }),
    base_male_v2: ctx => { ctx.maleV2 = true; return buildBase(ctx, { sex: 'male', outfit: DRESSES[ctx.look?.sculpt?.dress] ?? null }); },
    base_male_v3: ctx => buildBase(ctx, { sex: 'male', outfit: DRESSES[ctx.look?.sculpt?.dress] ?? null }),   /* (the male base now: kept for looks saved with it) */
    // model v3's female (2026-11-27): v2 copied, to the sheet's proportions (models/v3/body.js)
    base_female_v3: ctx => buildBodyV3(ctx, { sex: 'female', outfit: DRESSES[ctx.look?.sculpt?.dress] ?? null }),
    base_female: ctx => buildBase(ctx, { sex: 'female', outfit: DRESSES[ctx.look?.sculpt?.dress] ?? null }),
};
