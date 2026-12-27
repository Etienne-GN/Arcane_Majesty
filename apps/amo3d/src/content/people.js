// The character layer of the people who are not cast files (2026-12-09, the user: "a fat merchant is male_base, with
// male_fat applied on it, with merchant_name applied on it — its face traits and its clothes"): the villagers, Thaloria's
// residents and the story's people. Each may have src/content/people/<id>.json — { id, look: { …the parts of a look it
// changes } } — laid over the look the game gives it (deep: only what the file names changes). Written by the Sculptor
// ("This character": look.sculpt.points — face traits, scars, tattoos painted) and by hand (body.shape: the body type,
// face.eyes, hair, parts: the clothes). The heroes keep theirs in their cast files (content/cast/<id>.json).
import { normalizeLook } from './models/look.js';
import { traitsFor, bodyTraits } from './models/v2/personHead.js';

const FILES = import.meta.glob('./people/*.json', { eager: true, import: 'default' });
export const PEOPLE = Object.fromEntries(Object.values(FILES).filter(p => p?.id).map(p => [p.id, p]));
globalThis.__wsOverlay?.('people', PEOPLE);   /* (the Workshop app: the phone's own files) */

const plain = v => v && typeof v === 'object' && !Array.isArray(v);
function merge(a, b) {   // b over a; objects merged, anything else (arrays, sculpt points) replaced
    const out = { ...a };
    for (const [k, v] of Object.entries(b)) out[k] = plain(v) && plain(a?.[k]) && k !== 'points' ? merge(a[k], v) : v;
    return out;
}
/** A person's look with their own layer on top (the look itself when they have none). */
export function personLook(id, look) {
    const o = PEOPLE[id]?.look, L = plain(o) ? merge(normalizeLook(look), o) : normalizeLook(look);
    if (L.v2 || L.body.race === 'werewolf') return L;
    // their own face (2026-12-27): the traits their file gives them; nobody has written theirs → drawn from their id, the same every time — and, one in four, a body rounder or leaner than most
    const h = hashOf(id);
    if (!o && !L.body.shape && /^adult/.test(L.body.preset)) { const q = (h >>> 5) % 100, F = L.body.preset === 'adult_female'; if (q < 26) L.body = { ...L.body, shape: `${F ? 'female' : 'male'}_${q < 12 ? 'fat' : 'skinny'}` }; }
    const base = o?.face?.sculpt ? {} : traitsFor(h, bodyTraits(L));
    return { ...L, face: { ...L.face, sculpt: { ...base, ...L.face.sculpt } } };
}
const hashOf = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
/** The id of a region's i-th person: region_name, a repeated name numbered (_2, _3…) — the same in the game and the Library. */
export function villagerId(regionId, defs, i) {
    const base = slug(`${regionId}_${defs[i].name}`);
    let n = 1; for (let j = 0; j < i; j++) if (slug(`${regionId}_${defs[j].name}`) === base) n++;
    return n > 1 ? `${base}_${n}` : base;
}
export const residentId = r => slug(`thaloria_${r.id}`);
