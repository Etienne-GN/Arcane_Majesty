// The Sculptor (the Character Lab until 2026-11-26; the Forge makes characters, the Sculptor shapes the models they are
// built on: docs/3d/characters/LAYERS_PLAN.md) (2026-11-22): two character models side by side, turning on a plain grey stage (like the reference
// sheet, docs/3d/characters/reference_v2.jpg), in A-pose / idle / walk / run / strike. Dev server only (not in any build).
// Pick each side at the top: ?a=<who>:new&b=… (who: base_male, base_female or a cast id). Old links still work:
// ?who=base (the two base bodies), ?who=seraphina (her beside the male base). The base bodies can be reshaped in the point editor,
// with the other side shown beside it from the same angle (the compare) and the reference sheet, each on or off.
import { WEAPON_VARIANTS } from '../content/models/weaponList.js';
import * as THREE from 'three';
import { createCharacter, setPieceCapture } from '../content/models/character.js';
import { PART_CATALOG, partDef } from '../content/models/parts/index.js';
const partDefLabel = (slot, id) => partDef(slot, id)?.label ?? null;
import { RIGID_SLOTS, GARMENT_KINDS } from '../content/models/v2/wardrobe.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createPointEditor } from './pointEditor.js';
import { createDressTab, lookDiff } from './dressTab.js';
import { bare as bareLook, worn } from './dressItems.js';
import { loadSettings, applySettings, createSettingsPanel, rememberLast, lastPlace } from './settings.js';
import { BODY_TYPES as BODY_TYPE_LIST } from '../content/models/v2/bodyTypes.js';
import { normalizeLook, DEFAULT_LOOK } from '../content/models/look.js';
import { SHEET_ARCHETYPES, ARCHETYPES, ARCHETYPE_ORDER, BUILTIN_ROLES } from '../content/models/archetypes.js';
import { V2_MODELS } from '../content/models/v2/index.js';
import { DRESSES } from '../content/models/v2/dress.js';
import seraphina from '../content/cast/seraphina.json';
import seraphinaRebel from '../content/cast/seraphina_rebel.json';
import eldrin from '../content/cast/eldrin.json';
import anya from '../content/cast/anya.json';
import { layerFromPositions } from '../content/models/v2/skin.js';
import { applyLayer, LAYERS, setKeepGarments } from '../content/models/v2/base.js';
setKeepGarments(true);   // (each garment stays a mesh of its own here, to be edited — the game merges them into the body)
import { applyPalette } from '../content/palette.js';
import { NAMES as BEAST_NAMES } from '../content/actors/beast.js';
import { NAMES as ANIMAL_NAMES } from '../content/actors/animals.js';
import { npcCast } from '../content/castList.js';
import { VERSION, checkForUpdate, openDownload, lastError, isPhone } from '../game/updates.js';
import { HERO as HERO_ANIMS, WEAPONS as WEAPON_LIST, OFFHANDS as OFFHAND_LIST, strikeState as heroStrike, attackState as heroAttack, creatureDriver, HORSE_ANIMS, rigOf } from './anims.js';
// (2026-12-17, dressing D5) the Workshop app on the PC's dev server: its latest code, live (workshop/main.js sends it here)
const WS_LIVE = (() => { try { if (new URLSearchParams(location.search).get('ws') === 'live') sessionStorage.setItem('ws.live', '1'); return sessionStorage.getItem('ws.live') === '1'; } catch { return false; } })();
if (WS_LIVE) globalThis.__workshop = true;

// every cast file (2026-12-02: the characters from the user's sheets too — Kael, Valhen, Acheron, Nychtoros, Anya ×2)
const CAST = { ...Object.fromEntries(Object.values(import.meta.glob('../content/cast/*.json', { eager: true, import: 'default' })).filter(c => c?.id && c.look).map(c => [c.id, c])), seraphina, seraphina_rebel: seraphinaRebel, eldrin, anya }, Q = new URLSearchParams(location.search);
globalThis.__wsOverlay?.('cast', CAST);   /* (the Workshop app: the phone's own cast files) */
// the Library's class for a clone made in the Sculptor (2026-12-02), by the layer it is shaped in
const CLS_OF = layer => (/^weapon_/.test(layer) ? ['Equipment', 'Weapons'] : /^tree_/.test(layer) ? ['World', 'Trees'] : /^house_/.test(layer) ? ['World', 'Houses'] : /^(piece|hair|beard|ears)_/.test(layer) ? ['Equipment', 'Pieces'] : /^garment_/.test(layer) ? ['Equipment', 'Garments'] : ['World', 'Props']);
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x24272e);
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const hemiL = new THREE.HemisphereLight(0xdedcf0, 0x404048, 1.3); scene.add(hemiL);
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(2, 4, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun);   // (the bias as in the game: without it the flat faces striped themselves — shadow acne)
const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x343842, roughness: 1, transparent: true, alphaMap: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(0.55, '#ddd'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })() })); floor.receiveShadow = true; scene.add(floor);
applySettings(loadSettings(), { scene, floor, lights: [hemiL, sun] });   /* (the Sculptor's settings: settings.js) */

const HAIRLESS = Q.get('hair') === '0';   // ?hair=0: the base bodies without hair
const DRESS = Object.hasOwn(DRESSES, Q.get('dress') ?? '') ? Q.get('dress') : null;
// (2026-11-27) each side its own dress: ?dress0= / ?dress1= (else ?dress= for both) — the edited body undressed, the compare dressed…
const dressSet = {};   // (a side's dress changed live: the compare, 2026-12-09)
const dressOf = i => { const v = Object.hasOwn(dressSet, i) ? dressSet[i] ?? '' : Q.get(`dress${i}`) ?? Q.get('dress') ?? ''; return Object.hasOwn(DRESSES, v) ? v : null; };   // ?dress=commoner|traveller|robe|dress: the base bodies in a basic outfit (dress.js)
const baseLook = (preset, v2) => ({ v2, body: { preset, race: 'human', skin: '#e2b590' }, hair: { style: HAIRLESS ? 'bald' : 'short' }, parts: { right: { id: 'none' }, left: { id: 'none' } }, ...(DRESS ? { sculpt: { dress: DRESS } } : {}) });
// what can stand on either side: the base bodies (v2 only: no clothes, empty hands) and the cast (its own model when it has one, else the base body dressed)
// a body type (2026-12-09, the user's terms): the base, plus its own layer of differences on top (look.body.shape = id) — the
// base's changes reach it; kids and elders shown at their game size (the child / elder proportions)
const bodyVariant = (id, name, sex, preset, baseV2) => ({ name, look: () => { const lk = baseLook(preset, baseV2); lk.body.shape = id; return lk; }, sex, vers: ['new'], cloneAs: { base: baseV2, cls: ['People', 'Bodies'], body: { preset, v2: baseV2, sex } } });
const SUBJECTS = {
    // base bodies + variants (alphabetical by name), kept at the top of the list
    base_female: { name: 'Female base', look: () => baseLook('adult_female', 'base_female'), sex: 'female', vers: ['new'] },   /* (v3's since 2026-12-07) */
    ...Object.fromEntries(BODY_TYPE_LIST.filter(t => t[2] === 'female').sort((a, b) => a[1].localeCompare(b[1])).map(([id, name, sex, preset]) => [id, bodyVariant(id, name, sex, preset, 'base_female')])),
    base_male: { name: 'Male base', look: () => baseLook('adult_male', 'base_male'), sex: 'male', vers: ['new'] },   /* (v3's since 2026-12-07) */
    // the body types: one list for the game, the Dress tab and here (content/models/v2/bodyTypes.js), each after its base
    ...Object.fromEntries(BODY_TYPE_LIST.filter(t => t[2] === 'male').sort((a, b) => a[1].localeCompare(b[1])).map(([id, name, sex, preset]) => [id, bodyVariant(id, name, sex, preset, 'base_male')])),
};
// Body clones (2026-12-02, the user: "I'll create fat male, skinny male and so on — I need to clone the human bodies"): a
// base body cloned is a body shape of its own — a Library entry { id, name, body: { preset, v2, sex } } whose layer (its
// id) stacks on top of the base's layers (look.body.shape: v2/base.js layerNames), so the base's own changes still reach it
for (const [id, S] of Object.entries(SUBJECTS)) { if (S.cloneAs) continue; const lk = S.look(); S.cloneAs = { base: id, cls: ['People', 'Bodies'], body: { preset: lk.body.preset, v2: lk.v2, sex: S.sex } }; }
// the creatures (LAYERS_PLAN step 6): each kind's v2 body, shaped in its own layer — the wolf first
const CREATURES = { wolf: { name: 'Wolf', build: () => import('../content/actors/wolf.js').then(m => m.buildWolf(0x4c505a)), anim: d => import('../content/actors/wolf.js').then(m => creatureDriver(d, m.WOLF_ANIMS, m.animateWolf)) },
    horse: { name: 'Horse', build: () => import('../content/models/horse.js').then(m => m.buildHorse()), anim: d => creatureDriver(d, HORSE_ANIMS, (h, s, dt) => h.update(dt, s.speed)) } };
// the animals (animals.js), each kind its own subject and layer
for (const [k, n] of Object.entries(ANIMAL_NAMES))   /* (2026-12-09: every animal of animals.js — the list was copied by hand and fell behind) */
    CREATURES[k] = { name: n, build: () => import('../content/actors/animals.js').then(m => m.build(k)),
        anim: d => import('../content/actors/animals.js').then(m => { const K = m.kindOf(k); return creatureDriver(d, m.animalAnims(k), (a, s, dt) => m.animateAnimal(a, K, s, dt, s.state === 'idle')); }) };
for (const [id, c] of Object.entries(CREATURES)) SUBJECTS[id] = { name: c.name, sex: id, layer: id, creature: c, vers: ['new'], cloneAs: { base: id, cls: ['Creatures', 'Animals'] } };
// the mobs on the human body (2026-11-27): a shadow soldier wears the male base — shaping it edits the Male layer, shared
// The Library's clones (2026-11-27, the user: "I made a clone of the fox, named car — can I edit it in the Sculptor?"): each
// creature clone a subject of its own, shaped in its own layer (its id) — made, if it has none yet, as a copy of its base's,
// and put into the page before it is built, so a save can never land in the base's layer
const CLONE_LAYER_OF = { wolf: 'wolf', void_stalker: 'jackal', blind_stalker: 'jackal', horse: 'horse', frost_bear: 'frost_bear', plague_rat: 'plague_rat', rabbit: 'rabbit', forest_fox: 'forest_fox', feral_boar: 'feral_boar', black_bear: 'black_bear', grizzly_bear: 'grizzly_bear', sheep: 'sheep', cow: 'cow', pig: 'pig', goat: 'goat', chicken: 'chicken', crow: 'crow', squirrel: 'squirrel', chipmunk: 'chipmunk', rat: 'rat', dog: 'dog', snake: 'snake', crocodile: 'crocodile', ...Object.fromEntries(Object.keys(ANIMAL_NAMES).map(k => [k, k])) };
async function cloneLayer(c) {
    let L = await fetch(`/api/v2layer?layer=${c.id}`).then(r => (r.ok ? r.json() : null)).catch(() => null);
    if (!L || !Object.keys(L).length) {
        const base = await fetch(`/api/v2layer?layer=${CLONE_LAYER_OF[c.base]}`).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
        L = Object.keys(base).length ? base : { '@topo': [] };
        await fetch('/api/v2layer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ layer: c.id, points: L }) });
    }
    applyLayer(c.id, L);
}
const LIBRARY = await fetch('/api/library').then(r => (r.ok ? r.json() : [])).catch(() => []);
const RECOLOR = Object.fromEntries(LIBRARY.filter(c => c.of && c.colors).map(c => [c.of, c.colors]));   // (an original's own colours, from the Library's palette)
for (const c of LIBRARY) {
    const kind = CLONE_LAYER_OF[c.base]; if (!c.base || !kind) continue;
    const build = async () => {
        await cloneLayer(c);
        const d = kind === 'wolf' ? (await import('../content/actors/wolf.js')).buildWolf(0x4c505a, { layer: c.id })
            : kind === 'horse' ? (await import('../content/models/horse.js')).buildHorse({ layer: c.id })
            : (await import('../content/actors/animals.js')).build(kind, { layer: c.id });
        applyPalette(d.root, RECOLOR[c.base]); applyPalette(d.root, c.colors);   // (in its own colours, as the Library and the game show it — the user: "the cat has the fox's colours")
        return d;
    };
    SUBJECTS[c.id] = { name: `${c.name} (clone)`, sex: c.id, creature: { name: c.name, build }, vers: ['new'] };
}
// World objects and weapons (2026-11-28, LIBRARY_PLAN phase 3): each a subject shaped in its own layer (prop_<type>,
// weapon_<type>, tree_<kind>, house_<preset>) — points, paint and sizes; the game takes props and weapons in that shape
{
    const P = () => import('../content/models/v2/props.js');
    const subj = (layer, name, make) => { const buildWith = async L => { const { buildPropLayered } = await P(); return buildPropLayered(L, await make()); }; SUBJECTS[layer] = { name, sex: layer, layer, buildWith, cloneAs: { base: layer, cls: CLS_OF(layer) }, vers: ['new'], creature: { name, build: () => buildWith(layer) } }; };
    const title = s2 => s2.replace(/(^|_)([a-z])/g, (m, a2, b) => `${a2 ? ' ' : ''}${b.toUpperCase()}`);
    const B2 = () => import('../content/models/buildings.js'), Wp = () => import('../content/models/weapons.js'), Fl = () => import('../content/models/flora.js'), Ch = () => import('../game/chest.js');
    for (const k of ['barrel', 'crate', 'fence', 'stone_wall', 'ruin_wall', 'bench', 'stall', 'cart', 'well', 'lamp', 'signpost', 'boat', 'pier', 'steps', 'arch', 'column', 'pedestal', 'runestone', 'weeping_stone', 'heap', 'flowers', 'rails', 'chimney', 'platform', 'golem', 'keeper', 'crucible', 'mine', 'glass_stair', 'umbral_arch', 'umbral_column', 'umbral_spire', 'ancient_door', 'dead_gate', 'flame_gate', 'keep', 'citadel', 'glow'])
        subj(`prop_${k}`, `Prop · ${title(k)}`, async () => { const { buildProp } = await B2(); return () => buildProp(k, { raw: true }); });
    subj('prop_chest', 'Prop · Chest', async () => { const { buildChest } = await Ch(); return () => { const g = new THREE.Group(); buildChest(g, 0, 0, 0); return g; }; });
    for (const k of ['sword', 'greatsword', 'claymore', 'battleaxe', 'whip', 'flail', 'dagger', 'axe', 'mace', 'spear', 'halberd', 'bo', 'staff', 'rod', 'wand', 'bow', 'crossbow', 'shield', 'torch', 'pickaxe', 'sickle'])
        subj(`weapon_${k}`, `Weapon · ${title(k)}`, async () => { const { buildWeapon } = await Wp(); return () => buildWeapon(k, { raw: true }).group; });
    for (const v of WEAPON_VARIANTS) { const [t, m] = v.split(':');   /* (0.66 Armoury I6: each type's other models and the Uniques) */
        subj(`weapon_${t}_${m}`, `Weapon · ${title(t)} · ${title(m.replace(/^u_/, ''))}`, async () => { const { buildWeapon } = await Wp(); return () => buildWeapon(t, { raw: true, model: m }).group; }); }
    const TREE_COL = { pine: 0x2f5a34, broad: 0x4a7a3a, birch: 0x8aa84a };
    for (const k of ['pine', 'broad', 'birch', 'dead', 'palm', 'banana', 'bush', 'cactus'])   /* (2026-12-09: every kind the Library lists) */
        subj(`tree_${k}`, `Tree · ${title(k)}`, async () => { const { treeKinds } = await Fl(); return () => { const K = treeKinds()[k], g = new THREE.Group(), fl = c => new THREE.MeshStandardMaterial({ color: c, flatShading: true }); g.add(new THREE.Mesh(K.trunk, fl(K.trunkColor ?? 0x5e4630))); if (K.crown && k !== 'dead') g.add(new THREE.Mesh(K.crown, fl(K.crownColor ?? TREE_COL[k] ?? 0x4a7a3a))); return g; }; });
    const HOUSES = { cottage: {}, townhouse: { w: 7, d: 6, h: 6, chimney: true, lantern: true }, stone_house: { stone: true, roof: 0x4a4a52 }, inn: { w: 9, d: 7, h: 5.5, sign: 'inn', lantern: true }, ruin: { roofType: 'ruin' } };
    for (const [k, o] of Object.entries(HOUSES)) subj(`house_${k}`, `House · ${title(k)}`, async () => { const { buildHouse } = await B2(); return () => buildHouse(o); });
}
// The pieces a character wears (2026-12-02, SCULPTOR_EVERYTHING_PLAN step 5, the user: "ears, hairs, beards, cloths,
// everything"): each built on a plain character (the male base, nothing else on), its meshes taken as they stand on him
// (character.js setPieceCapture) and wrapped — shaped in its own layer, which the game replays onto that piece wherever it
// is worn: the rigid gear (headgear, shoulders, belt, neck, cape, back, accessory). The garments are below.
{
    const plain = extra => ({ body: { preset: 'adult_male', race: 'human', skin: '#e2b590' }, hair: { style: 'bald' }, facialHair: { style: 'none' }, parts: { ...Object.fromEntries(Object.keys(PART_CATALOG).map(k => [k, { id: 'none' }])), right: { id: 'none' }, left: { id: 'none' } }, ...extra });
    const piece = (layer, name, look) => {
        const buildWith = async L => {
            const { buildPropLayered, wrapForSculptor } = await import('../content/models/v2/props.js');
            const make = () => {
                let got = null;
                setPieceCapture((k, root, meshes) => { if (k !== layer || got) return; got = wrapForSculptor(root, meshes); got.traverse(o => { if (o.isMesh) o.geometry = o.geometry.clone(); }); });
                try { createCharacter(look()); } finally { setPieceCapture(null); }
                return got ?? new THREE.Group();
            };
            return buildPropLayered(L, make);
        };
        SUBJECTS[layer] = { name, sex: layer, layer, buildWith, cloneAs: { base: layer, cls: CLS_OF(layer) }, vers: ['new'], creature: { name, build: () => buildWith(layer) } };
    };
    const tc = s2 => s2.replace(/(^|_)([a-z])/g, (m, a2, b) => `${a2 ? ' ' : ''}${b.toUpperCase()}`);
    // the v2 hair and beard set (2026-12-02): pieces of the new head, each in its layer — worn on the male base
    const v2piece = (layer, name, extra) => { SUBJECTS[layer] = { name, sex: layer, layer, vers: ['new'], creature: { name, build: async () => { return { root: createCharacter(plain(extra)).root }; } } }; };
    for (const st of ['long', 'braids', 'wavy', 'warrior_braids', 'undercut', 'top_tail', 'curly', 'crown_braid', 'mohawk']) v2piece(`hair_v2_${st}`, `Hair · ${tc(st)}`, { hair: { style: st, color: '#4a3020' } });
    for (const st of ['short', 'curly', 'wavy', 'warrior_braids', 'crown_braid', 'undercut', 'mohawk', 'top_tail']) SUBJECTS[`hairf_${st}`] = { name: `Hair · ${tc(st)} (woman)`, vers: ['new'], look: () => plain({ body: { preset: 'adult_female', race: 'human', skin: '#e2b590' }, hair: { style: st, color: '#6a3a1a' } }) };   /* (0.66 P4: each style on her too) */
    SUBJECTS.hair_hooded = { name: 'Hair · Fringe under a hood', vers: ['new'], look: () => plain({ hair: { style: 'short', color: '#4a3020' }, parts: { ...plain({}).parts, headgear: { id: 'hood', colors: { primary: '#3a4a2a' } } } }) };
    for (const st of ['stubble', 'beard', 'moustache', 'goatee', 'boxed_beard', 'full_beard', 'forked_beard', 'braided_beard', 'long_moustache', 'muttonchops', 'chinstrap']) v2piece(`beard_v2_${st}`, `Beard · ${tc(st)}`, { hair: { style: 'short', color: '#4a3020' }, facialHair: { style: st, color: '#4a3020' } });
    piece('ears_elven', 'Ears · Elven', () => plain({ body: { preset: 'adult_male', race: 'aurorian', skin: '#f4e6d8' } }));
    for (const slot of RIGID_SLOTS.filter(s2 => s2 !== 'ring2')) for (const d of PART_CATALOG[slot] ?? []) {   /* (the second ring: the same rings) */
        if (!d?.id || d.id === 'none') continue;
        piece(`piece_${slot}_${d.id}`, `${tc(slot)} · ${d.label ?? tc(d.id)}`, () => { const lk = plain(); lk.parts[slot] = { id: d.id }; return lk; });
    }
}
// The garments on the new bodies (2026-12-02, the user: "edit all the clothes and garments individually"): each worn alone
// on the male base, the character built as the game builds it — the garment a shell of its own over the body (v2/base.js
// garmentShells; a skirt or coat tails: wardrobe.js), edited in its layer garment_<slot>_<id> (the body shown, not edited)
{
    const plainG = (slot, id) => ({ body: { preset: 'adult_male', race: 'human', skin: '#e2b590' }, hair: { style: 'bald' }, facialHair: { style: 'none' }, parts: { ...Object.fromEntries(Object.keys(PART_CATALOG).map(k => [k, { id: 'none' }])), [slot]: { id }, right: { id: 'none' }, left: { id: 'none' } } });
    // (a garment cloned: a new garment of its own — a Library entry { garment: { slot, base } } and its layer
    // garment_<slot>_<clone id>; a torso garment's skirt shape goes with it)
    const cloneOfG = (slot, id, layer) => (/^garment_skirt_/.test(layer) ? null : { base: `garment:${slot}:${id}`, cls: ['Equipment', 'Garments'], garment: { slot, base: partDef(slot, id)?.cloneOf ?? id }, layerPrefix: `garment_${slot}_`, skirtFrom: slot === 'torso' && GARMENT_KINDS.skirted.includes(partDef(slot, id)?.cloneOf ?? id) ? `garment_skirt_${id}` : null });
    const garment = (layer, name, slot, id) => { SUBJECTS[layer] = { name, sex: layer, layer, vers: ['new'], cloneAs: cloneOfG(slot, id, layer), creature: { name, build: async () => { const c = createCharacter(plainG(slot, id)); return { root: c.root }; } } }; };
    const tc = s2 => s2.replace(/(^|_)([a-z])/g, (m, a2, b) => `${a2 ? ' ' : ''}${b.toUpperCase()}`), label = (slot, id) => partDefLabel(slot, id) ?? tc(id);
    for (const id of GARMENT_KINDS.torso) garment(`garment_torso_${id}`, `Garment · ${label('torso', id)}`, 'torso', id);
    for (const id of GARMENT_KINDS.skirted) garment(`garment_skirt_${id}`, `Garment · ${label('torso', id)} — skirt`, 'torso', id);
    for (const d of PART_CATALOG.legs ?? []) if (d?.id && d.id !== 'none') { if (d.id === 'skirt') garment('garment_skirt_skirt', `Garment · ${d.label ?? 'Skirt'}`, 'legs', 'skirt'); else garment(`garment_legs_${d.id}`, `Garment · ${d.label ?? tc(d.id)}`, 'legs', d.id); }
    for (const d of PART_CATALOG.feet ?? []) if (d?.id && !['none', 'bare'].includes(d.id)) garment(`garment_feet_${d.id}`, `Garment · ${d.label ?? tc(d.id)}`, 'feet', d.id);
    for (const id of GARMENT_KINDS.arms) if ((PART_CATALOG.arms ?? []).some(d => d.id === id)) garment(`garment_arms_${id}`, `Garment · ${label('arms', id)}`, 'arms', id);
    for (const slot of ['torso', 'legs', 'feet', 'arms']) for (const d of PART_CATALOG[slot] ?? []) if (d.cloneOf && !SUBJECTS[`garment_${slot}_${d.id}`]) {   // the garment clones (parts/index.js)
        garment(`garment_${slot}_${d.id}`, `Garment · ${d.label} (clone)`, slot, d.id);
        if (slot === 'torso' && GARMENT_KINDS.skirted.includes(d.cloneOf)) garment(`garment_skirt_${d.id}`, `Garment · ${d.label} (clone) — skirt`, slot, d.id);
    }
    /* (2026-12-19) a torso piece and its skirt or coat tails are one entry: each lists the other in the editor's "Its parts" */
    for (const [id, S] of Object.entries(SUBJECTS)) {
        const m = id.match(/^garment_skirt_(.+)$/), T = m && SUBJECTS[`garment_torso_${m[1]}`]; if (!T) continue;
        const parts = () => [['torso', `${T.name.replace(/^Garment · /, '')}`], ['skirt', 'Its skirt or coat tails']];
        const to = (i, k) => go({ a: `garment_${k}_${m[1]}:new`, edit: '0', layer: null, alt0: null });
        Object.assign(T, { piecesOf: parts, onPiece: to }); Object.assign(S, { piecesOf: parts, onPiece: to });
    }
}
// Every mob (2026-11-27, the user: "continue adding all the mobs to the sculptor"): built as the game builds it (the same
// create functions as the Bestiary, on a flat stand-in ground), still on the stage. The ones already on a v2 body (the
// shadow soldiers, the Cursed Knight: the male body) can be shaped — the rest are shown until each has its own v2 body.
const MOB_MAP = { id: 'sculptor', heightAt: () => 0, groundAt: () => 0, resolve() {}, blockedAt: () => null, passable: () => true, stepBlocked: () => false, hittables: [], nav: null, projectileHit: () => null };
const mobOf = make => async () => {
    const holder = new THREE.Group(), out = await make(holder);
    for (const a of [].concat(out ?? [])) if (a?.root && !a.root.parent) holder.add(a.root);
    holder.traverse(o => { if (o.isSprite) o.visible = false; });   // (no nameplates or labels on the stage)
    return { root: holder };
};
const beasts = () => import('../content/actors/beast.js');
// (2026-12-02, SCULPTOR_EVERYTHING_PLAN step 4) a beast not on a v2 body is wrapped — every mesh of its body a piece, shaped in
// its own layer mob_<kind> (the game replays it onto the body in place: beast.js shapeInPlace); one on a v2 body is shaped
// through that body's own layer, as before
const hasV2 = root => { let f = false; root.traverse(o => { if (o.userData?.editSex) f = true; }); return f; };
const beastWith = (id, L) => beasts().then(async m => {
    if (hasV2(m.beastBody(id).root)) return mobOf(h => m.createBeasts({ scene: h, map: MOB_MAP, rng: Math.random, type: id, posts: [{ x: 0, z: 0 }], ...(L !== `mob_${id}` ? { layer: L } : {}) }))();
    const { buildPropLayered, wrapForSculptor } = await import('../content/models/v2/props.js');
    const out = buildPropLayered(L, () => wrapForSculptor(m.beastBody(id).root));
    applyPalette(out.root, RECOLOR[id]); return out;
});
// (2026-12-02) a mob built by its own maker, wrapped whole — loadMaker() → a sync () => root, as the game builds it before
// it shapes it (shapeInPlace in deer.js, werewolf.js, balrog.js)
const wrapped = (layer, name, libId, loadMaker) => { const buildWith = async L => { const [mk, { buildPropLayered, wrapForSculptor }] = await Promise.all([loadMaker(), import('../content/models/v2/props.js')]); const probe = mk(); if (hasV2(probe)) return { root: probe }; return buildPropLayered(L, () => wrapForSculptor(mk())); };   /* (on a v2 body — the deer with the new models: edited through its own layer) */ return { name, layer, buildWith, cloneAs: { base: libId, cls: ['Creatures', 'Monsters'] }, build: () => buildWith(layer) }; };
// (0.64) the mobs' animations, as the game plays them: each actor's own animate function on the rig its builder left
// A mob wrapped for shaping (wrapForSculptor: its meshes copied flat, no joints left) can't move: it gets a twin built as the
// game builds it — its own maker, shaped in place by its layer (shapeInPlace, as deer.js, werewolf.js, balrog.js, beast.js
// do) — shown only while an animation plays
const shaped = (layer, make) => async () => { const [root, { shapeInPlace }] = await Promise.all([make(), import('../content/models/v2/props.js')]); shapeInPlace(layer, root); return root; };
const animWith = (load, make, twinOf = null) => d => load().then(async m => {
    let r = rigOf(d.root), twin = null;
    if (!r && twinOf) { twin = await twinOf(); r = rigOf(twin); }
    if (!r) return null;
    const drv = make(m, r); return drv && { ...drv, twin };
});
const beastAnim = (m, r) => { let y0 = null; return creatureDriver(r, m.beastAnims(r.type), (x, st, dt) => { y0 ??= x.root.position.y; m.animateBeast(x.root, x.parts, x.type, st, dt, { y: y0, surfaceY: y0 + 0.5, toP: 3, flash: 0, swimmer: x.parts.kind === 'swim', flyer: x.type === 'gloom_beak' || x.type === 'cave_bat' }); }); };
const animBeast = id => animWith(beasts, beastAnim, shaped(`mob_${id}`, () => beasts().then(m => m.beastBody(id).root)));
const deerJs = () => import('../content/actors/deer.js'), wolfJs = () => import('../content/actors/werewolf.js'), balrogJs = () => import('../content/models/balrog.js');
const animDeer = stag => animWith(deerJs, (m, r) => creatureDriver(r, m.DEER_ANIMS, (x, st, dt) => m.animateDeer(x, st, dt, st.grazing, st.look)), shaped(stag ? 'mob_deer' : 'mob_doe', () => deerJs().then(m => m.buildDeer(stag).root)));
const animWerewolf = alpha => animWith(wolfJs, (m, r) => creatureDriver(r, m.WEREWOLF_ANIMS, (x, st, dt) => m.animateWerewolf(x.parts, st, dt)), shaped(alpha ? 'mob_werewolf' : 'mob_werewolf_pack', () => wolfJs().then(m => m.werewolfBody(alpha, m.WEREWOLF_COATS[alpha ? 0 : 1]).root)));
const animBalrog = animWith(balrogJs, (m, r) => { r.update(3); return creatureDriver(r, m.BALROG_ANIMS, (x, st, dt) => x.update(dt, { speed: st.speed, strikeK: st.strikeK ?? null, castK: st.castK ?? null })); }, () => balrogJs().then(m => m.buildBalrog().root));   /* (risen first: it climbs out of its pool; the twin is shaped by buildBalrog itself) */
const animShadow = animWith(() => import('../content/actors/shadowSoldier.js'), (m, r) => creatureDriver(r, m.SHADOW_ANIMS, m.animateShadow));
const MOBS = {
    ...Object.fromEntries(Object.entries(BEAST_NAMES).map(([id, n]) => [`mob_${id}`, { name: `Mob · ${n}`, layer: `mob_${id}`, buildWith: L => beastWith(id, L), cloneAs: { base: id, cls: ['Creatures', 'Monsters'] }, build: () => beastWith(id, `mob_${id}`), anim: animBeast(id) }])),
    mob_werewolf: { ...wrapped('mob_werewolf', 'Mob · Guardian of the Wild', 'werewolf', () => import('../content/actors/werewolf.js').then(m => () => m.werewolfBody(true, m.WEREWOLF_COATS[0]).root)), anim: animWerewolf(true) },
    mob_werewolf_pack: { ...wrapped('mob_werewolf_pack', 'Mob · Werewolf of the pack', 'werewolf', () => import('../content/actors/werewolf.js').then(m => () => m.werewolfBody(false, m.WEREWOLF_COATS[1]).root)), anim: animWerewolf(false) },
    mob_shadow: { name: 'Mob · Shadow-man', anim: animShadow, build: mobOf(h => import('../content/actors/shadowSoldier.js').then(m => m.createShadows({ scene: h, map: MOB_MAP, rng: Math.random, posts: [{ x: 0, z: 0 }] }).list)) },
    mob_malphas: { name: 'Mob · Malphas (boss)', build: mobOf(h => import('../content/actors/malphas.js').then(m => { const b = m.createMalphas({ scene: h, map: MOB_MAP, at: { x: 0, y: 0, z: 0 }, rng: Math.random }); h.traverse(o => { if (!o.isSprite && !o.isPoints) o.visible = true; }); return [b]; })) },   // (dormant in the game until he rises: shown here)
    mob_balrog: { ...wrapped('mob_balrog', 'Mob · The Shadow Balrog (boss)', 'shadow_balrog', () => import('../content/models/balrog.js').then(m => () => m.buildBalrog({ raw: true }).root)), anim: animBalrog },
    mob_deer: { ...wrapped('mob_deer', 'Mob · Deer (stag)', 'deer', () => import('../content/actors/deer.js').then(m => () => m.buildDeer(true).root)), anim: animDeer(true) },
    mob_doe: { ...wrapped('mob_doe', 'Mob · Deer (doe)', 'deer', () => import('../content/actors/deer.js').then(m => () => m.buildDeer(false).root)), anim: animDeer(false) },
};
for (const [id, c] of Object.entries(MOBS)) SUBJECTS[id] = { name: c.name, creature: c, vers: ['new'], ...(c.layer ? { layer: c.layer, buildWith: c.buildWith, cloneAs: c.cloneAs } : {}), ...(id === 'mob_cursed_knight' ? { sex: 'male' } : {}) };
for (const c of LIBRARY) {   // the body clones: the base body with its shape on top
    const b = c.body; if (!b?.preset || !b.v2 || !['male', 'female'].includes(b.sex) || SUBJECTS[c.id]) continue;
    const src = SUBJECTS[c.sculpt];
    SUBJECTS[c.id] = { name: `${c.name} (body)`, look: () => { const lk = baseLook(b.preset, b.v2); lk.body.shape = c.id; return lk; }, sex: b.sex, vers: ['new'], cloneAs: src?.cloneAs ?? { base: c.sculpt, cls: ['People', 'Bodies'], body: b }, cloneSrc: c.sculpt };
}
// Clones made in the Sculptor (2026-12-02, SCULPTOR_EVERYTHING_PLAN step 3): a Library entry { id, name, base (its Library
// id), sculpt (the subject it is built as), cls } — built like that subject, shaped by its own layer (its id). (The animals'
// clones go through the Library's own path above.)
for (const c of LIBRARY) {
    const S = c.sculpt && SUBJECTS[c.sculpt]; if (!S?.buildWith || SUBJECTS[c.id]) continue;
    SUBJECTS[c.id] = { name: `${c.name} (clone)`, ...(S.sex ? { sex: c.id } : {}), layer: c.id, buildWith: S.buildWith, cloneAs: S.cloneAs, cloneSrc: c.sculpt, vers: ['new'], creature: { name: c.name, build: () => S.buildWith(c.id) } };
}
// Nychtoros' rags (2026-12-02): his robe, cowl, sleeves and shreds, a piece of their own in the layer 'nychtoros'
if (CAST.nychtoros) SUBJECTS.nychtoros_rags = { name: 'Nychtoros · rags', sex: 'nychtoros', layer: 'nychtoros', vers: ['new'], creature: { name: 'Nychtoros · rags', build: async () => { return { root: createCharacter(JSON.parse(JSON.stringify(CAST.nychtoros.look))).root }; } } };
SUBJECTS.shadow_soldier = { name: 'Shadow soldier', sex: 'male', creature: { name: 'Shadow soldier', build: () => import('../content/actors/shadowSoldier.js').then(m => m.buildSoldier()), anim: animShadow }, vers: ['new'] };
// ?lineup=1: the six bodies side by side (man, woman, boy, girl, old man, old woman), A-pose, to judge them together
const LINEUP = Q.get('lineup') === '1' ? ['base_male', 'base_female', 'male_kid', 'female_kid', 'male_elder', 'female_elder'] : null;
for (const [id, c] of Object.entries(CAST)) SUBJECTS[id] = { name: c.name, vers: ['new'],   /* (no model of its own: the new body, dressed by the wardrobe) */
    look: () => { const lk = JSON.parse(JSON.stringify(c.look)); if (id === 'seraphina') lk.parts.right = { id: 'spear' }; return lk; } };   // (the Queen of Carnage's glaive; the Rebel holds her daggers)
// The armour sets (0.66 Raiment, 2026-12-16): each worn whole on a base body, as the game dresses it — to look at every
// piece together, then edit each in its own garment layer
{
    const SETS = {
        plate: ['Plate (knight)', { torso: 'plate_cuirass', arms: 'plate_arms', legs: 'plate_legs', feet: 'sabatons', shoulders: 'steel_pauldrons', waist: 'tassets' }],
        paladin: ['Paladin', { torso: 'paladin_plate', arms: 'plate_arms', legs: 'plate_legs', feet: 'sabatons', shoulders: 'steel_pauldrons', waist: 'belt' }],
        brigandine: ['Brigandine', { torso: 'brigandine', arms: 'gauntlets', legs: 'trousers', feet: 'riding_boots', shoulders: 'steel_pauldrons', waist: 'belt' }],
        chain: ['Chain mail', { torso: 'chain_shirt', arms: ['gloves', { sleeve: '#8a9099' }], legs: 'trousers', feet: 'riding_boots', headgear: 'coif', waist: 'belt' }],
        leather: ['Leather', { torso: 'leather_jerkin', arms: ['bracers', { sleeve: '#4e3e2e' }], legs: 'trousers', feet: 'boots', shoulders: 'pauldron', waist: 'pouches' }],
        padded: ['Padded', { torso: 'gambeson', arms: 'sleeves', legs: 'trousers', feet: 'boots', waist: 'belt' }],
    };
    const NONE = Object.fromEntries([...Object.keys(PART_CATALOG), 'right', 'left'].map(k => [k, { id: 'none' }]));
    for (const [k, [name, parts]] of Object.entries(SETS)) for (const [sex, preset] of [['male', 'adult_male'], ['female', 'adult_female']])
        SUBJECTS[`armour_${k}_${sex}`] = { name: `Armour · ${name} (${sex})`, vers: ['new'], pieces: true, piecesOf() { return worn(this.look()).map(w => [w.at, `${w.label}: ${w.name}`]); }, onPiece: (i, at) => armourPiece(i, at), look: () => ({ body: { preset, race: 'human', skin: '#e2b590' }, hair: { style: 'short', color: '#4a3020' }, facialHair: { style: 'none' },
            parts: { ...NONE, ...Object.fromEntries(Object.entries(parts).map(([slot, v]) => [slot, Array.isArray(v) ? { id: v[0], colors: v[1] } : { id: v }])) } }) };   /* (a piece in its own colours: [id, colors]) */
}
// (0.66 Raiment P2) the user's character variations: the twenty looks, each a subject of its own
// (2026-12-16, Raiment P6) ?shape=<body type>: the looks worn on that body type (its sex's types only) — the fit sheets
const onShape = L => { const sh = new URLSearchParams(location.search).get('shape'), t = BODY_TYPE_LIST.find(b => b[0] === sh); if (t && (t[2] === 'female') === /female/.test(L.body.preset)) { L.body.shape = sh; L.body.preset = t[3]; } return L; };
{ const lj = new URLSearchParams(location.search).get('look');   /* (0.66 Armoury) ?a=look_url&look=<json>: any look, for checks (tools/models/sheet.mjs) */
  if (lj) SUBJECTS.look_url = { name: 'Look · from the link', vers: ['new'], look: () => onShape(JSON.parse(lj)) }; }
for (const [k, A] of Object.entries(SHEET_ARCHETYPES)) SUBJECTS[`look_${k}`] = { name: `Look · ${A.label} (${/female/.test(A.look.body.preset) ? 'woman' : 'man'})`, vers: ['new'], look: () => onShape(JSON.parse(JSON.stringify(A.look))) };
// (2026-12-17, dressing D4) the roles — the archetypes the townsfolk wear (content/roles/<id>.json over archetypes.js): dressed,
// renamed, added and taken away here
for (const k of ARCHETYPE_ORDER) { const A = ARCHETYPES[k]; SUBJECTS[`role_${k}`] = { name: `Role · ${A.label}`, role: k, vers: ['new'], look: () => JSON.parse(JSON.stringify(A.look)) }; }
// The villagers, Thaloria's residents and the story's people (2026-12-09, the user: "I want them all editable"): each the
// base, its body type and its own character layer (content/people/<id>.json: look.sculpt.points, body.shape…)
for (const p of npcCast()) SUBJECTS[`person_${p.id}`] = { name: `${p.name} (${p.group})`, person: p.id, base: p.base ?? null, vers: ['new'], look: () => JSON.parse(JSON.stringify(p.look)) };
const verTag = () => '';   // (2026-11-27, the user: no 'v2' in the models' names; the classic ones gone in 0.66)
const parseSlot = v => { const [id, ver] = (v ?? '').split(':'); const S = SUBJECTS[id]; return S ? { id, ver: S.vers.includes(ver) ? ver : S.vers.at(-1) } : null; };
/* (2026-12-19, SCULPTOR_REVIEW_PLAN) two rooms: the Sculptor works on 3D models only; the Dressing Room (?room=dress) on
   characters — the heroes, the cast, the looks (and the armour sets) — a model wearing everything, each piece edited or replaced */
const ROOM = Q.get('room') === 'dress';
if (!Q.get('a') && !ROOM && loadSettings().startLast && lastPlace() && lastPlace() !== location.search) location.replace(`${location.pathname}${lastPlace()}`);   /* (Settings › Open on the last model) */
const isCharacter = id => !!(CAST[id] || /^(person|look|role|armour)_/.test(id ?? ''));
const legacy = Q.get('who'), slots = [parseSlot(Q.get('a')), parseSlot(Q.get('b'))];
if (ROOM && !isCharacter(slots[0]?.id)) slots[0] = parseSlot(Object.keys(SUBJECTS).find(id => CAST[id]) + ':new');
if (Q.get('a') && !ROOM) rememberLast(location.search);
if (!ROOM) { if (isCharacter(slots[0]?.id)) { const u = new URL(location.href); u.searchParams.set('room', 'dress'); location.replace(u); } if (isCharacter(slots[1]?.id)) slots[1] = parseSlot('base_female:new'); }
if (!slots[0] || !slots[1]) {
    const L = legacy && legacy !== 'base' && SUBJECTS[legacy] ? [`${legacy}:new`, 'base_male:new'] : ['base_male:new', 'base_female:new'];
    slots.forEach((sl, i) => { if (!sl) slots[i] = parseSlot(L[i]); });
}
const make = (mode, lk) => { const c = createCharacter(lk); scene.add(c.root); return c; };
// a creature on stage: its built body, still (the editor shows its rest shape; the stage turns it)
const makeCreature = async S => { const d = await S.creature.build(); scene.add(d.root);
    // (2026-12-09, the user: "the items displayed are sinking in the floor") an object built round its middle — a sword by
    // its grip, a barrel by its centre — stands on the floor on the stage (lifted by its lowest point); the editor keeps it where it is built
    const an = S.creature.anim ? await S.creature.anim(d) : null;   /* (0.64: its animations, as the game plays them — ready first: the Balrog has risen) */
    d.root.updateMatrixWorld(true); const low = new THREE.Box3().setFromObject(d.root).min.y, lift = S.buildWith && Number.isFinite(low) && low < 0 ? -low - d.root.position.y : 0;
    if (an?.twin) { an.twin.updateMatrixWorld(true); const lo = new THREE.Box3().setFromObject(an.twin).min.y; an.twin.userData.lift = Number.isFinite(lo) && lo < 0 ? -lo : 0; an.twin.visible = false; scene.add(an.twin); twins.add(an.twin); }   /* (on the floor by its own lowest point) */
    return { root: d.root, update: () => {}, creature: true, lift, ...(an ? { anims: an.anims, animate: an.animate, twin: an.twin } : {}) }; };
const twins = new Set();   /* (the animated twins on the stage: one gone with its model is taken off) */
const showTwin = (m, on) => { if (!m.twin || m.twin.visible === on) return; m.twin.visible = on; for (const c of m.root.children) c.visible = !on; };
// Alternates (other versions of a layer, layers/alt/): ?alt0=boy:round shows the left side's body with its boy layer
// replaced by the alternate "round", ?alt1=… the right side's — the same body on both sides compares two versions
const ALTS = await fetch('/api/v2alts').then(r => r.json()).catch(() => ({}));
const altOf = slots.map((sl, i) => { const [layer, name] = (Q.get(`alt${i}`) ?? '').split(':'); return ALTS[layer]?.includes(name) ? { layer, name } : null; });   /* (any layer's variants — a creature's, a mob's, an object's: 2026-12-02) */
const altData = await Promise.all(altOf.map(a => a ? fetch(`/api/v2layer?layer=${a.layer}&alt=${a.name}`).then(r => r.json()) : null));
// a creature or an object showing a variant: the variant's data stands in for its layer while that side is built
const withAlt = async (i, fn) => { const a = altOf[i]; if (!a || !altData[i]) return fn(); const keep = LAYERS[a.layer]; applyLayer(a.layer, altData[i]); try { return await fn(); } finally { applyLayer(a.layer, keep ?? {}); } };
const buildSlot = async (sl, i) => { if (SUBJECTS[sl.id].creature) return withAlt(i, () => makeCreature(SUBJECTS[sl.id])); const lk = SUBJECTS[sl.id].look(); if (SUBJECTS[sl.id].sex) { const dr = dressOf(i); if (dr) lk.sculpt = { ...(lk.sculpt ?? {}), dress: dr }; else if (lk.sculpt) { delete lk.sculpt.dress; if (!Object.keys(lk.sculpt).length) delete lk.sculpt; } } if (altOf[i]) lk.sculpt = { ...(lk.sculpt ?? {}), swap: { [altOf[i].layer]: altData[i] } }; return make(sl.ver, lk); };
// (D2) a garment being edited on a dressed model: the editor reloads the page to open the layer's work version — the
// outfit comes back with it (kept in the tab's session), on the side it was on, with that garment's shell to edit
const editLayerOf = [null, null];
const resumeEdit = (() => {
    try {
        const de = JSON.parse(sessionStorage.getItem('sculptor.dressEdit') ?? 'null'); if (!de || Q.get('layer') !== de.layer || slots[de.side]?.id !== de.subj) return null;
        const S = SUBJECTS[de.subj], prev = S.look; S.look = () => JSON.parse(JSON.stringify(de.look)); editLayerOf[de.side] = de.layer;
        return { i: de.side, look: de.look, dirty: de.dirty, prev };
    } catch { return null; }
})();
const models = await Promise.all(slots.map(buildSlot));
// Live (2026-11-27, the user: "make the Sculptor reload less often — live"): a saved layer is read back, put into the running
// page (applyLayer) and every body on stage that stacks it is rebuilt where it stood — no page reload
const frames = n => new Promise(res => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : res()); f(); });
async function liveLayer(layer, given = null) {   // (given: a layer's data to show, not saved — tools' checks)
    const data = given ?? await fetch(`/api/v2layer?layer=${layer}`).then(r => (r.ok ? r.json() : null)).catch(() => null);
    if (!data) return false;
    applyLayer(layer, data);
    for (let j = 0; j < models.length && j < slots.length; j++) {
        if (altOf[j]?.layer === layer || !bodyMesh(j)?.userData.layers?.includes(layer)) continue;
        const old = models[j], keep = [old.root.position.clone(), old.root.rotation.y, old.root.visible];
        scene.remove(old.root); old.root.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
        const m = await buildSlot(slots[j], j); m.root.position.copy(keep[0]); m.root.rotation.y = keep[1]; m.root.visible = keep[2]; models[j] = m;
    }
    await frames(2);   // (posed by the stage loop — the editor reads the A-pose)
    return true;
}
const slotName = sl => `${SUBJECTS[sl.id].name}${verTag(sl.ver)}` + ((a => a ? ` · ${a.layer}: ${a.name}` : '')(altOf[slots.indexOf(sl)]));
const BASE = slots.some(sl => SUBJECTS[sl.id].sex);   // a base body on stage: the point editor and the hair toggle are offered
document.getElementById('labels').innerHTML = slots.map(sl => `<span>${slotName(sl).toUpperCase()}</span>`).join('');
models[0].root.position.x = -0.75; models[1].root.position.x = 0.75;
if (LINEUP) {   // (the two slots hidden; six bodies in a row instead, view only — editing an age layer comes with the Sculptor)
    models.forEach(m => { m.root.visible = false; });
    LINEUP.forEach((id, i) => { const m = make('new', SUBJECTS[id].look()); m.root.position.x = (i - 2.5) * 0.85; models.push(m); });
    document.getElementById('labels').innerHTML = '';
}
let mode = BASE ? 'apose' : 'idle', spin = !BASE, yaw = BASE ? 0 : 0.35;
// the top bar: what stands on each side (changing one reloads the page with it), then the editor and the hair
// The start screen (2026-12-16, the user: "a revamp of the start interface, where we choose the model to edit — rework the
// menu placement, and redundancy, the hair on/off switch… the animation menu at the bottom feels weird"; then "add a menu
// for an about and a check for update"). Three places, each with one job:
//  - the header: the name, the model now on stage (tap: the Library), the panels' switches, + New, the menu (☰: updates, About);
//  - the Library (left): every model by category, Find, a tap puts it on stage — the one way to choose (no second list);
//  - the Preview (right): how it stands and moves on stage — pose, turntable, animation, hands, speed, dress, Compare with
//    another model (the second side's list and the old Compare button in one);
//  - the actions (bottom): Edit, and Outfit / Delete when they apply. The hair switch is gone: the editor's Show › Hair has it.
// A phone: the Library and the Preview open as sheets from the header's switches.
{ const css = document.createElement('style'); css.textContent = `
#top { position: fixed; top: 0; left: 0; right: 0; height: 52px; display: flex; align-items: center; gap: 6px; padding: 0 10px; background: var(--panel);
    border-bottom: 1px solid var(--line2); box-shadow: 0 6px 24px #0006; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); font: 13px var(--font); color: var(--dim); z-index: 9; box-sizing: border-box; }
#top .sc-brand { display: flex; align-items: center; gap: 8px; margin-right: 8px; font: 600 12px var(--font); letter-spacing: .28em; color: var(--text); white-space: nowrap; }
#top .sc-rooms { display: flex; border: 1px solid var(--line2); border-radius: 9px; overflow: hidden; margin-right: 8px; flex: none; }
#top .sc-rooms button { border: 0; background: var(--btn); color: var(--dim); font: 500 12px var(--font); padding: 0 10px; height: 30px; cursor: pointer; }
#top .sc-rooms button.on { background: var(--on); color: #fff; }
#top .sc-brand i { width: 10px; height: 10px; transform: rotate(45deg); border-radius: 2px; background: linear-gradient(135deg, var(--hi), var(--accent)); box-shadow: 0 0 10px var(--accent); }
#top .sc-cur { display: flex; flex-direction: column; align-items: flex-start; min-width: 0; max-width: 40vw; height: 40px; justify-content: center; padding: 0 12px; border-radius: 9px; border: 1px solid var(--line2);
    background: var(--btn); color: var(--text); cursor: pointer; font: 600 13px var(--font); text-align: left; }
#top .sc-cur small { font: 500 10px var(--font); letter-spacing: .12em; text-transform: uppercase; color: var(--dim); }
#top .sc-cur span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#top .sc-grow { flex: 1; }
.sc-b { font: 500 13px var(--font); height: 36px; min-width: 36px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--line2); background: var(--btn); color: var(--text); cursor: pointer; white-space: nowrap;
    display: inline-flex; align-items: center; justify-content: center; gap: 7px; touch-action: manipulation; -webkit-tap-highlight-color: transparent; transition: background .12s, border-color .12s; box-sizing: border-box; }
.sc-b svg { flex: none; }
@media (hover: hover) { .sc-b:hover { background: var(--btn-h); } }
.sc-b:active { background: var(--btn-a); }
.sc-b.on { background: var(--on); border-color: var(--accent); color: #fff; }
.sc-b.icon { padding: 0; width: 38px; }
.sc-b.primary { background: linear-gradient(color-mix(in srgb, var(--accent) 85%, #fff), color-mix(in srgb, var(--accent) 85%, #000)); border-color: color-mix(in srgb, var(--hi) 66%, transparent); color: #fff; font-weight: 600; box-shadow: 0 4px 16px color-mix(in srgb, var(--accent) 40%, transparent); }
@media (hover: hover) { .sc-b.primary:hover { background: linear-gradient(color-mix(in srgb, var(--accent) 72%, #fff), var(--accent)); } }
.sc-b.danger { color: var(--danger); }
.sc-in { font: 13px var(--font); height: 34px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--line2); background: var(--btn); color: var(--text); outline: none; box-sizing: border-box; min-width: 0; width: 100%; }
.sc-in:focus { border-color: var(--accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 20%, transparent); }
.sc-in option, .sc-in optgroup { background: var(--bg2); color: var(--text); }
.sc-find { padding-left: 32px; background: var(--btn) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' fill='none' stroke='%239aa1b0' stroke-width='2' stroke-linecap='round'%3E%3Ccircle cx='6' cy='6' r='4.5'/%3E%3Cpath d='M9.5 9.5 13 13'/%3E%3C/svg%3E") no-repeat 11px 50%; }
.sc-panel { position: fixed; top: 62px; bottom: 12px; display: flex; flex-direction: column; background: var(--panel); border: 1px solid var(--line2); border-radius: 14px;
    box-shadow: 0 12px 32px #0009; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); z-index: 6; box-sizing: border-box; font: 13px var(--font); color: var(--text); overflow: hidden; }
.sc-panel[hidden] { display: none; }
.sc-ph { display: flex; align-items: center; justify-content: space-between; padding: 12px 14px 8px; font: 600 10px var(--font); letter-spacing: .18em; text-transform: uppercase; color: var(--accent); }
.sc-ph .sc-x { display: none; }
#scLib { left: 12px; width: 272px; }
#scLib .sc-libtop { padding: 0 12px 8px; display: flex; flex-direction: column; gap: 8px; }
#scLib .sc-chips { display: flex; gap: 5px; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }
@media (hover: hover) and (pointer: fine) { #scLib .sc-chips { scrollbar-width: thin; scrollbar-color: #ffffff40 transparent; padding-bottom: 6px; } }
#scLib .sc-chips button { flex: none; font: 500 12px var(--font); height: 28px; padding: 0 11px; border-radius: 14px; border: 1px solid var(--line2); background: transparent; color: var(--dim); cursor: pointer; }
#scLib .sc-chips button.on { background: var(--accent); border-color: var(--accent); color: #fff; }
#scLib .sc-list { flex: 1; overflow-y: auto; padding: 0 6px 10px; scrollbar-width: thin; scrollbar-color: #ffffff30 transparent; overscroll-behavior: contain; }
#scLib .sc-cat { position: sticky; top: 0; padding: 10px 8px 4px; font: 600 10px var(--font); letter-spacing: .16em; text-transform: uppercase; color: var(--dim); z-index: 1; background: #181b22; }
#scLib .sc-item { display: flex; align-items: center; gap: 8px; width: 100%; text-align: left; font: 13px var(--font); padding: 8px 10px; border: 0; border-radius: 8px; background: transparent; color: var(--text); cursor: pointer; }
#scLib .sc-item:hover { background: var(--btn); }
#scLib .sc-item.cur { background: var(--on); box-shadow: inset 3px 0 0 var(--accent); }
#scLib .sc-item.cmp::after { content: 'COMPARED'; margin-left: auto; font: 600 9px var(--font); letter-spacing: .12em; color: var(--hi); }
#scLib .sc-none { padding: 18px 10px; color: var(--dim); }
#scPrev { right: 12px; width: 256px; bottom: auto; max-height: calc(100% - 74px); }
#scPrev .sc-body { overflow-y: auto; padding: 0 14px 14px; display: flex; flex-direction: column; gap: 14px; scrollbar-width: thin; }
.sc-field { display: flex; flex-direction: column; gap: 6px; }
.sc-field > label { font: 600 10px var(--font); letter-spacing: .14em; text-transform: uppercase; color: var(--dim); }
.sc-two { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.sc-seg { display: flex; flex-wrap: nowrap; padding: 3px; gap: 2px; border-radius: 10px; background: var(--bg); border: 1px solid var(--line); }
.sc-seg button { flex: 1 1 auto; font: 500 12px var(--font); height: 30px; padding: 0 5px; min-width: 0; border: 0; border-radius: 7px; background: transparent; color: var(--dim); cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
@media (hover: hover) { .sc-seg button:hover { color: var(--text); background: var(--btn); } }
.sc-seg button.on { background: var(--accent); color: #fff; }
.sc-tog { display: flex; align-items: center; justify-content: space-between; font: 13px var(--font); color: var(--text); cursor: pointer; padding: 2px 0; background: none; border: 0; width: 100%; }
.sc-tog::after { content: ''; width: 30px; height: 17px; border-radius: 9px; background: #00000066 radial-gradient(circle at 8.5px 50%, var(--dim) 5px, transparent 5.5px); border: 1px solid var(--line2); }
.sc-tog.on::after { background: var(--accent) radial-gradient(circle at 21.5px 50%, #fff 5px, transparent 5.5px); border-color: var(--hi); }
#bar { position: fixed; left: 0; right: 0; margin: 0 auto; width: fit-content; max-width: calc(100vw - 24px); bottom: 18px; transform: none; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; z-index: 5; }
#bar .sc-b { height: 44px; padding: 0 18px; font-size: 14px; border-radius: 11px; box-shadow: 0 8px 24px #0008; }
#bar .sc-b.primary { padding: 0 26px; }
#labels { position: fixed; top: 74px; left: 0; right: 0; display: flex; justify-content: space-around; pointer-events: none; z-index: 2; }
#labels span { display: flex; flex-direction: column; align-items: center; gap: 7px; font: 600 13px var(--font); letter-spacing: .34em; color: var(--text); text-shadow: 0 2px 12px #000a; }
#labels span::after { content: ''; width: 26px; height: 2px; border-radius: 2px; background: var(--accent); box-shadow: 0 0 8px var(--accent); }
#scMenu { position: fixed; top: 56px; right: 10px; min-width: 210px; max-width: calc(100vw - 20px); box-sizing: border-box; padding: 6px; background: var(--panel); border: 1px solid var(--line2); border-radius: 12px; box-shadow: 0 12px 32px #000a; z-index: 20; display: none; }
#scMenu.on { display: block; }
#scMenu button { display: flex; align-items: center; gap: 10px; width: 100%; font: 13px var(--font); padding: 10px 12px; border: 0; border-radius: 8px; background: transparent; color: var(--text); cursor: pointer; text-align: left; }
#scMenu button:hover { background: var(--btn); }
#scMenu hr { border: 0; border-top: 1px solid var(--line); margin: 4px 6px; }
#scModal { position: fixed; inset: 0; z-index: 30; display: none; place-items: center; background: #05060ac0; }
#scModal.on { display: grid; }
#scModal .box { box-sizing: border-box; width: min(420px, 92vw); padding: 22px 22px 18px; border-radius: 16px; background: var(--bg2); border: 1px solid var(--line2); box-shadow: 0 20px 60px #000c; font: 13px/1.5 var(--font); color: var(--text); }
#scModal h3 { margin: 0 0 2px; font: 600 15px var(--font); letter-spacing: .22em; } #scModal .ver { color: var(--hi); font-size: 12px; margin-bottom: 12px; }
#scModal p { margin: 0 0 10px; color: var(--dim); } #scModal .row { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }
#scToast { position: fixed; left: 50%; bottom: 84px; transform: translateX(-50%); padding: 10px 16px; border-radius: 10px; background: var(--bg2); border: 1px solid var(--line2); box-shadow: 0 10px 30px #000a; font: 13px var(--font); color: var(--text); z-index: 31; display: none; max-width: 86vw; }
#scVignette { position: fixed; inset: 0; pointer-events: none; z-index: 1; background: radial-gradient(ellipse 75% 70% at 50% 46%, transparent 45%, #0000009a 100%); }
canvas { position: relative; z-index: 0; }
@media (max-width: 759px) {
    #top { gap: 4px; padding: 0 6px; } #top .sc-brand span { display: none; } #top .sc-brand { margin-right: 2px; } #top .sc-cur { max-width: none; flex: 1; } #top .sc-grow { display: none; }
    #top .sc-new b { display: none; }
    .sc-panel { top: auto; left: 0 !important; right: 0 !important; bottom: 0; width: auto !important; max-height: 78vh; border-radius: 16px 16px 0 0; z-index: 12; }
    #scLib { height: 78vh; } #scPrev { bottom: 0; max-height: 78vh; }
    .sc-ph .sc-x { display: inline-flex; }
    #labels { top: 64px; }
}`; document.head.append(css);
  const v = document.createElement('div'); v.id = 'scVignette'; document.body.append(v); }
const go = changes => { const u = new URL(location.href); u.searchParams.delete('who'); for (const [k, v] of Object.entries(changes)) { if (v == null) u.searchParams.delete(k); else u.searchParams.set(k, v); } location.href = u; };
const topSel = [];   /* (the old top lists: gone — swapSide still names them) */
const el = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; parent?.append(e); return e; };
const ICON = {
    lib: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>',
    prev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
    menu: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    edit: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    upd: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>',
    about: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
    link: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>',
};
const sbtn = (parent, html, fn, { cls = '', title = '' } = {}) => { const b = el('button', `sc-b ${cls}`.trim(), parent, html); b.title = title; b.onclick = fn; return b; };
// (2026-12-09, the user: "I'd like it alpha sorted … and I want a search there to find my things"; "all weapons together")
// (2026-12-19, SCULPTOR_REVIEW_PLAN) the Sculptor's models by kind, the gear by the body's slots (a torso piece with its
// skirt and straps); the Dressing Room's characters by class: Heroes, Cast, Looks
const SLOT_CAT = { headgear: 'Head', accessory: 'Face', ears: 'Ears', neck: 'Neck', shoulders: 'Shoulders', shoulder: 'Shoulders', shoulder_l: 'Shoulders', shoulder_r: 'Shoulders',
    back: 'Back', cape: 'Back', torso: 'Torso', arms: 'Arms', wrist: 'Wrist', wrist_l: 'Wrist', wrist_r: 'Wrist', ring: 'Rings', waist: 'Waist', legs: 'Legs', feet: 'Feet', quiver: 'Weapons' };
const CAT_ORDER = ['Bodies', 'Animals', 'Mobs', 'Props', 'Head', 'Face', 'Ears', 'Hair', 'Beards', 'Neck', 'Shoulders', 'Back', 'Torso', 'Arms', 'Wrist', 'Rings', 'Waist', 'Legs', 'Feet', 'Weapons',
    'Heroes', 'Cast', 'Looks'];
const catOf = (id, S) => {
    if (CAST[id]) return 'Heroes';
    if (id.startsWith('person_')) return 'Cast';
    if (/^(look|role|armour)_/.test(id)) return 'Looks';
    if (id === 'nychtoros_rags') return 'Torso';
    if (/^garment_skirt_/.test(id)) return null;   /* (folded into its torso piece: the editor's "Its parts") */
    let m = id.match(/^garment_(torso|legs|feet|arms)_/); if (m) return SLOT_CAT[m[1]];
    m = id.match(/^piece_(.+?)_[a-z0-9]/); if (m && SLOT_CAT[m[1]]) return SLOT_CAT[m[1]];
    if (/^ears_/.test(id)) return 'Ears';
    if (/^(hair_|hairf_)/.test(id)) return 'Hair';
    if (/^beard_/.test(id)) return 'Beards';
    if (/^weapon_/.test(id)) return 'Weapons';
    if (/^(prop|tree|house)_/.test(id)) return 'Props';
    if (CREATURES[id]) return 'Animals';
    if (MOBS[id] || id === 'shadow_soldier' || /^mob_/.test(id)) return 'Mobs';
    if (S.look && S.sex) return 'Bodies';
    const c = S.cloneAs?.cls?.[1]; return c === 'Garments' ? 'Torso' : c === 'Creatures' ? 'Animals' : c ?? 'Other';
};
const byName = (x, y) => x.localeCompare(y, undefined, { numeric: true, sensitivity: 'base' });
const catRank = c => { const k = CAT_ORDER.indexOf(c); return k < 0 ? 99 : k; };
const ALL_SUBJ = Object.entries(SUBJECTS).flatMap(([id, S]) => S.vers.map(ver => ({ v: `${id}:${ver}`, t: `${S.name}${verTag(ver)}`, id, c: catOf(id, S) }))).filter(o => o.c && isCharacter(o.id) === ROOM).sort((x, y) => catRank(x.c) - catRank(y.c) || byName(x.c, y.c) || byName(x.t, y.t));   /* (the bodies first: 2026-12-09, the user) */
const CATS = [...new Set(ALL_SUBJ.map(o => o.c))];
const slotV = i => `${slots[i].id}:${slots[i].ver}`;
const IS_PHONE = () => innerWidth < 760;
const panelPref = (k, dflt) => { const v = localStorage.getItem(`sculptor.${k}`); return v == null ? dflt : v === '1'; };
// ---- the header ----
const top = el('div', '', document.body); top.id = 'top';
{ const brand = el('div', 'sc-brand', top, `<i></i><span>${WS_LIVE ? 'WORKSHOP · LIVE' : globalThis.__workshop ? 'WORKSHOP' : 'SCULPTOR'}</span>`); brand.title = 'Home: the Sculptor as it opens'; brand.style.cursor = 'pointer'; brand.onclick = () => { sessionStorage.removeItem('sculptor.outfit'); location.href = location.pathname; }; }   /* (2026-12-17, the user: no way home from a piece) */
/* (2026-12-19) the two rooms: Models (the Sculptor) and the Dressing Room (characters) */
{ const seg = el('div', 'sc-rooms', top);
  for (const [r, t] of [[false, 'Models'], [true, 'Dressing Room']]) { const b = el('button', r === ROOM ? 'on' : '', seg); b.textContent = t; b.onclick = () => { if (r === ROOM) return; const u = new URL(location.href); for (const k of [...u.searchParams.keys()]) u.searchParams.delete(k); if (r) u.searchParams.set('room', 'dress'); location.href = u; }; } }
const cur = el('button', 'sc-cur', top); cur.title = 'The model on stage — choose another in the Library';
if (ROOM) cur.title = 'The character on stage — choose another (heroes, cast, looks)';
const curName = () => { const o = ALL_SUBJ.find(x => x.v === slotV(0)); cur.innerHTML = `<small>${o?.c ?? 'Model'}</small><span>${slotName(slots[0])} ▾</span>`; };
el('div', 'sc-grow', top);
const libBtn = sbtn(top, ICON.lib, () => showPanel('lib', !isOpen('lib')), { cls: 'icon', title: 'The Library: every model, by category' }); libBtn.style.display = 'none';   /* (2026-12-19: the model's own button opens the Library) */
const prevBtn = sbtn(top, ICON.prev, () => showPanel('prev', !isOpen('prev')), { cls: 'icon', title: 'Preview: pose, animation, hands, dress, compare' });
const newBtn = LINEUP || !ROOM ? null : sbtn(top, `${ICON.plus}<b>New</b>`, async () => { const name = prompt('The new character\'s name:'); if (!name?.trim()) return; const r = await newCharacter(name, DEFAULT_LOOK); if (!r.ok) alert(`Not made: ${r.error}`); }, { cls: 'sc-new', title: 'A new character (a base body, its own layer)' });
const setBtn = sbtn(top, '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>', e => { e.stopPropagation(); settingsUI.toggle(); setBtn.classList.toggle('on', settingsUI.el.classList.contains('on')); }, { cls: 'icon', title: 'Settings: accent colour, size, stage, editing' });
const menuBtn = sbtn(top, ICON.menu, e => { e.stopPropagation(); menu.classList.toggle('on'); }, { cls: 'icon', title: 'Menu' });
cur.onclick = () => showPanel('lib', !isOpen('lib') || !IS_PHONE());
// ---- the menu: updates, About (and the dev pages, on the PC) ----
const menu = el('div', '', document.body); menu.id = 'scMenu';
const settingsUI = createSettingsPanel({ el, onChange: S2 => applySettings(S2, { scene, floor, lights: [hemiL, sun] }), getUnsaved: () => { try { return editor?.unsaved ?? 0; } catch { return 0; } } });
addEventListener('click', e => { if (e.target.isConnected && !settingsUI.el.contains(e.target) && !setBtn.contains(e.target)) { settingsUI.toggle(false); setBtn.classList.remove('on'); } });
addEventListener('click', e => { if (!menu.contains(e.target)) menu.classList.remove('on'); });
const toast = (t, ms = 3200) => { let x = document.getElementById('scToast'); if (!x) { x = el('div', '', document.body); x.id = 'scToast'; } x.textContent = t; x.style.display = 'block'; clearTimeout(x._t); x._t = setTimeout(() => { x.style.display = 'none'; }, ms); };
const mItem = (icon, t, fn) => { const b = el('button', '', menu, `${icon}<span>${t}</span>`); b.onclick = () => { menu.classList.remove('on'); fn(); }; return b; };
mItem(ICON.upd, 'Check for updates', async () => {
    if (!isPhone()) { toast('The Sculptor in the browser runs your PC\'s code: always the latest.'); return; }
    toast('Checking GitHub for a newer version…', 8000);
    const u = await checkForUpdate({ force: true });
    if (u) { document.getElementById('scToast').style.display = 'none'; openDownload(u); } else toast(lastError() ? `Could not check: ${lastError()}` : `You have the latest version (${VERSION}).`);
});
mItem(ICON.about, 'About', () => modal.classList.add('on'));
if (WS_LIVE) { el('hr', '', menu); mItem(ICON.link, 'Use the app\'s own copy (offline)', () => { try { sessionStorage.removeItem('ws.live'); } catch {} location.href = 'https://localhost/?live=off'; }); }
if (!globalThis.__workshop) { el('hr', '', menu); mItem(ICON.link, 'Open the game', () => { location.href = 'index.html'; }); mItem(ICON.link, 'Open the Library page', () => { location.href = 'library.html'; }); }
const modal = el('div', '', document.body); modal.id = 'scModal';
modal.innerHTML = `<div class="box"><h3>◆ ${globalThis.__workshop ? 'ARCANE MAJESTY WORKSHOP' : 'THE SCULPTOR'}</h3><div class="ver">Version ${VERSION}${globalThis.__workshop ? '' : ' · the dev server'}</div>
<p>The model workshop of Arcane Majesty: every body, creature, weapon and object of the game, shaped point by point, layer by layer — base bodies, body types, then each character — painted, posed and tried in motion before it goes into the game.</p>
<p>${WS_LIVE ? 'Live: the Sculptor of your PC, its latest code — saves go straight into the game files there (every save undoable). Away from the PC, the app uses its own copy.' : globalThis.__workshop ? 'Your models are kept on this phone; Sync exchanges them with the dev server on your PC. New versions come from GitHub (☰ › Check for updates).' : 'Saved straight into the game files on this PC (every save undoable); the Workshop app carries it to the phone.'}</p>
<p style="font-size:12px">Arcane Majesty · a dark-fantasy world told in music, books and this game.</p><div class="row"><button class="sc-b primary">Close</button></div></div>`;
modal.querySelector('button').onclick = () => modal.classList.remove('on');
modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('on'); });
// ---- the panels: shown or not (remembered on a computer; a phone opens one at a time, as a sheet) ----
const panels = {};
const isOpen = k => !panels[k]?.hidden;
function showPanel(k, on) {
    if (!panels[k]) return;
    if (on && IS_PHONE()) for (const o of Object.keys(panels)) if (o !== k) panels[o].hidden = true;
    panels[k].hidden = !on; if (!IS_PHONE()) localStorage.setItem(`sculptor.panel_${k}`, on ? '1' : '0');
    libBtn.classList.toggle('on', isOpen('lib')); prevBtn.classList.toggle('on', isOpen('prev'));
    if (on && k === 'lib') setTimeout(() => panels.lib.querySelector('.sc-item.cur')?.scrollIntoView({ block: 'center' }), 0);
}
const panel = (k, title) => { const p = el('div', 'sc-panel', document.body); p.id = k === 'lib' ? 'scLib' : 'scPrev'; const h = el('div', 'sc-ph', p, `<span>${title}</span>`); sbtn(h, ICON.close, () => showPanel(k, false), { cls: 'icon sc-x', title: 'Close' }); panels[k] = p; return p; };
let cmpOn = !LINEUP && localStorage.getItem('sculptor.compareOn') === '1';
// ---- the Library ----
if (!LINEUP) {
    const p = panel('lib', 'Library'), t = el('div', 'sc-libtop', p);
    const find = el('input', 'sc-in sc-find', t); find.type = 'search'; find.placeholder = 'Find a model…';
    const chips = el('div', 'sc-chips', t), list = el('div', 'sc-list', p);
    /* a mouse wheel scrolls the category row sideways (on a PC it has no other way) */
    chips.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { chips.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    let cat = localStorage.getItem('sculptor.libCat') ?? 'All'; if (cat !== 'All' && !CATS.includes(cat)) cat = 'All';
    const fill = () => {
        const words = find.value.toLowerCase().split(/\s+/).filter(Boolean), hit = o => words.every(w => o.t.toLowerCase().includes(w) || o.id.includes(w) || o.c.toLowerCase().includes(w));
        const shown = ALL_SUBJ.filter(o => (words.length || cat === 'All' || o.c === cat) && hit(o));
        list.replaceChildren(); let c0 = null;
        for (const o of shown) {
            if (o.c !== c0) { c0 = o.c; el('div', 'sc-cat', list).textContent = o.c; }
            const b = el('button', 'sc-item', list); b.textContent = o.t.replace(/^(Garment|Hair|Beard|Weapon|Prop|Headgear|Accessory|Neck|Shoulders|Shoulder L|Shoulder R|Back|Cape|Waist|Ring|Wrist|Wrist L|Wrist R|Quiver|Ears|Look|Role) · /, '');
            b.classList.toggle('cur', o.v === slotV(0)); b.classList.toggle('cmp', cmpOn && o.v === slotV(1));
            b.onclick = () => { if (o.v === slotV(0)) { if (IS_PHONE()) showPanel('lib', false); return; } go({ a: o.v, edit: null, alt0: null }); };
        }
        if (!shown.length) el('div', 'sc-none', list).textContent = 'Nothing by that name.';
    };
    const fillChips = () => { chips.replaceChildren(); for (const c of ['All', ...CATS]) { const b = el('button', c === cat ? 'on' : '', chips); b.textContent = c; b.onclick = () => { cat = c; localStorage.setItem('sculptor.libCat', c); fillChips(); fill(); list.scrollTop = 0; }; } };
    find.oninput = fill;
    find.onkeydown = e => { if (e.key === 'Enter') list.querySelector('.sc-item')?.click(); };
    fillChips(); fill(); panels.lib.refill = fill;
}
// ---- the Preview ----
let anim = '', animT = 0, animN = 0, animRate = 1, freezeK = null, weap = '', offW = '';
const pv = panel('prev', 'Preview'), body = el('div', 'sc-body', pv);
const field = label => { const f = el('div', 'sc-field', body); el('label', '', f).textContent = label; return f; };
const mkSel = (parent, title, opts, val, on) => { const sel = el('select', 'sc-in', parent); sel.title = title;
    for (const [v, t, g] of opts) { let par = sel; if (g) { par = [...sel.children].find(c => c.label === g) ?? sel.appendChild(Object.assign(document.createElement('optgroup'), { label: g })); } const o = document.createElement('option'); o.value = v; o.textContent = t; par.append(o); }
    sel.value = val; sel.onchange = () => on(sel.value); return sel; };
const poseSeg = el('div', 'sc-seg', field('Pose'));
for (const [id, label] of [['apose', 'A-pose'], ['idle', 'Idle'], ['walk', 'Walk'], ['run', 'Run'], ['strike', 'Strike']]) {
    const b = el('button', '', poseSeg); b.textContent = label; b.dataset.id = id;
    b.onclick = () => { mode = id; anim = ''; animSel.value = ''; refresh(); };
}
const spinTog = el('button', 'sc-tog', poseSeg.parentNode); spinTog.textContent = 'Turntable'; spinTog.dataset.id = 'spin'; spinTog.onclick = () => { spin = !spin; refresh(); };
const animOpts = () => { const cr = models.find(m => m.creature && m.anims); return [['', '— None —'], ...(models.some(m => !m.creature) ? Object.entries(HERO_ANIMS).map(([id, a]) => [id, a.label, a.group]) : []), ...(cr ? Object.entries(cr.anims).map(([id, a]) => [`c:${id}`, a.label, 'Creature']) : [])]; };
const animSel = mkSel(field('Animation'), "Play an animation (the game's own, on a loop)", animOpts(), '', v => { anim = v; animT = 0; animN = 0; if (v) mode = 'idle'; refresh(); });
const setHands = () => { for (const m of models) if (!m.creature && m.setWeapons && weap) m.setWeapons(weap === 'fists' ? false : { type: weap }, offW ? { type: offW } : null); };
if (models.some(m => !m.creature)) {
    const two = el('div', 'sc-two', field('Hands'));
    mkSel(two, 'What the right hand holds', [['', 'Right: —'], ...WEAPON_LIST.map(w => [w, w[0].toUpperCase() + w.slice(1)])], '', v => { weap = v; setHands(); });
    mkSel(two, 'What the left hand holds', OFFHAND_LIST.map(w => [w, w ? w[0].toUpperCase() + w.slice(1) : 'Left: —']), '', v => { offW = v; if (!weap) weap = 'fists'; setHands(); });
}
{ const s = el('div', 'sc-seg', field('Speed')); for (const [v, t] of [['1', '×1'], ['0.5', '×½'], ['0.25', '×¼'], ['0.1', '×⅒']]) { const b = el('button', v === '1' ? 'on' : '', s); b.textContent = t; b.onclick = () => { animRate = +v; for (const x of s.children) x.classList.toggle('on', x === b); }; } }
if (slots.some(sl => SUBJECTS[sl.id].sex) || LINEUP)   // dress the base bodies: undressed, or a basic outfit (painted on: every edit still lands)
    mkSel(field('Dress'), 'A basic outfit on the base bodies', [['', 'Undressed'], ...Object.entries(DRESSES).map(([id, d]) => [id, d.label])], DRESS ?? dressOf(0) ?? '', v => go({ dress: v || null, dress0: null, dress1: null }));
// (2026-12-13, "make compare toggleable"; 2026-12-16: the second side's list and the Compare button made one) — another model
// beside this one, or none; remembered
const cmpSel = LINEUP ? null : mkSel(field('Compare with'), 'Another model beside this one', [['', '— Nothing —'], ...ALL_SUBJ.map(o => [o.v, o.t, o.c])], '', v => {
    if (!v) return setStageCompare(false);
    if (v === slotV(1)) return setStageCompare(true);
    localStorage.setItem('sculptor.compareOn', '1'); go({ b: v, edit: null, alt1: null });
});
function sideUi() { for (const e of document.querySelectorAll('[data-side="1"]')) e.style.display = cmpOn || LINEUP ? '' : 'none'; }
const cmpLbl = () => document.getElementById('labels')?.children[1];
function setStageCompare(on) {
    cmpOn = on; localStorage.setItem('sculptor.compareOn', on ? '1' : '0'); sideUi();
    let editing = false; try { editing = !!editor?.on; } catch { /* (the editor not made yet) */ }
    if (!LINEUP && !editing && models[1]) models[1].root.visible = on;
    const L = cmpLbl(); if (L) L.style.display = on ? '' : 'none';   /* (gone, not hidden: the first name centred over the one model) */
    if (cmpSel) cmpSel.value = on ? slotV(1) : '';
    panels.lib?.refill?.(); stageSig = '';
}
const refresh = () => { for (const b of poseSeg.children) b.classList.toggle('on', !anim && b.dataset.id === mode); spinTog.classList.toggle('on', spin); };
// ---- the actions (bottom): Edit, and Outfit / Delete when they apply ----
const bar = document.getElementById('bar');
const topBtn = (t, fn, hot = false) => sbtn(bar, t, fn, { cls: hot ? 'primary' : '' });
if (LINEUP) { const a = el('a', 'sc-b', top); a.textContent = '← Two sides'; a.href = '?'; }
curName();
showPanel('lib', !LINEUP && !IS_PHONE() && panelPref('panel_lib', true));
showPanel('prev', !IS_PHONE() && panelPref('panel_prev', true));
addEventListener('resize', () => { if (IS_PHONE() && isOpen('lib') && isOpen('prev')) showPanel('prev', false); });
refresh(); if (!LINEUP) setTimeout(() => setStageCompare(cmpOn), 0);
let drag = null;
renderer.domElement.addEventListener('pointerdown', e => { drag = e.clientX; spin = false; refresh(); });
addEventListener('pointerup', () => { drag = null; });
addEventListener('pointermove', e => { if (drag != null) { yaw += (e.clientX - drag) * 0.01; drag = e.clientX; } });
// a phone (2026-11-26): the labels below the wrapped top bar, the pose buttons above the two links
const NARROW = () => innerWidth < 760;
function layoutBars() { /* (2026-12-16: the start screen's places are set by its stylesheet) */ }
addEventListener('resize', layoutBars); setTimeout(layoutBars, 0);
function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); const d = (camera.aspect < 0.6 ? 11.5 : camera.aspect < 1 ? 9 : 6) * (LINEUP ? 1.55 : 1); /* (a phone held upright: further back, both bodies whole) */ camera.position.set(0, 1.1, d); camera.lookAt(0, 0.95, 0); }
// (2026-12-13, the user: "make sure we can see big creatures in the Sculptor") the stage framed to what is on it: the two
// subjects spaced by their widths, the camera back until both are whole, top to toe — a person as before, a horse or the
// Balrog whole; again whenever what stands there changes (not while editing: the editor frames its own)
const _fb = new THREE.Box3();
function frameStage() {
    if (LINEUP || editor?.on) return;
    const vis = models.filter(m => m.root.visible); if (!vis.length) return;
    for (const m of vis) if (m.lift) m.root.position.y = m.lift;   /* (standing on the floor, as the loop puts it) */
    const box = m => { m.root.updateMatrixWorld(true); _fb.setFromObject(m.root); const r = Math.max(_fb.max.x - _fb.min.x, _fb.max.z - _fb.min.z) / 2; return { r: Number.isFinite(r) ? r : 0.4, top: Number.isFinite(_fb.max.y) ? _fb.max.y : 1.8 }; };
    const B = vis.map(box);
    if (vis.length === 2) { const sep = Math.max(1.5, B[0].r + B[1].r + 0.3); vis[0].root.position.x = -sep / 2; vis[1].root.position.x = sep / 2; }
    else vis[0].root.position.x = 0;
    const top = Math.max(1.8, ...B.map(b => b.top)), half = vis.length === 2 ? Math.abs(vis[0].root.position.x) + Math.max(B[0].r, B[1].r) : B[0].r;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), d0 = camera.aspect < 0.6 ? 11.5 : camera.aspect < 1 ? 9 : 6;
    /* (the toolbars cover the top fifth and the bottom eighth: the subject is fitted in what is left) */
    const d = Math.max(d0, (top * 1.55) / (2 * t), (half * 2 * 1.15) / (2 * t * camera.aspect)) + Math.max(...B.map(b => b.r)) * 0.5;
    const cy = d > d0 + 0.01 ? top * 0.56 : 0.95;
    camera.position.set(0, cy + 0.15, d); camera.lookAt(0, cy, 0);
    camera.far = Math.max(100, d * 3); camera.updateProjectionMatrix();   /* (a phone held upright backs far off for two big ones) */
}
let stageSig = '';
addEventListener('resize', () => { stageSig = ''; }); addEventListener('resize', resize); resize();
window.__lab_models = models; window.__THREE = THREE;   // (tools/models/shots.mjs: the stage's models, framed by their size)
window.__lab = { preview: (layer, data) => liveLayer(layer, data), points: i => { const sm = bodyMesh(i), T = pointTable(sm), pm = sm.userData.points; return { keys: T.keys, names: T.keys.map(k => pm?.get(k)?.t ?? ''), P: Array.from(T.P) }; },   /* (points: every structural point's key and rest position — tools/models/fit_body.py) */ ground: () => models.map(m => [-0.4, -0.45, -0.48].map(y => m.rig.legs.L.shin.localToWorld(new THREE.Vector3(0, y, 0)).y.toFixed(3)).join(',')).join(' / '), plain: () => { floor.visible = false; scene.background.set(0x3b3b3b); for (const id of ['bar', 'labels']) document.getElementById(id).style.display = 'none'; }, solo: i => { models.forEach((m, j) => { m.root.visible = j === i; m.root.position.x = 0; }); stageSig = models.map(m => m.root.uuid + (m.root.visible ? 1 : 0)).join(); frameStage(); },   /* (framed now: a tool's camera set next is not overridden a frame later) */ tris: () => models.map(m => { let t = 0; m.root.traverse(o => { if (o.isMesh && o.visible && o.userData.v2) t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return Math.round(t); }).join(' / '), setYaw: v => { yaw = v; spin = false; refresh(); }, anim: (id, o = {}) => { anim = id; animT = 0; animN = o.n ?? 0; animRate = o.rate ?? 1; freezeK = o.k ?? null; if (o.weapon !== undefined) { weap = o.weapon; offW = o.off ?? ''; setHands(); } refresh(); return 1; }, animList: () => ({ hero: Object.keys(HERO_ANIMS), creature: Object.keys(models.find(m => m.anims)?.anims ?? {}) }), setMode: v => { mode = v; refresh(); }, zoom: (d, y, x = 0) => { camera.position.set(x, y, d); camera.lookAt(x, y - 0.05, 0); }, cam: (p, t) => { const tx = Math.sin(yaw) * camTravel, tz = Math.cos(yaw) * camTravel; camera.position.set(p[0] + tx, p[1], p[2] + tz); camera.lookAt(t[0] + tx, t[1], t[2] + tz); } };
// ---- the Blender round trip (docs/3d/characters/BLENDER.md): Export a base body as .glb (one vertex per point, its id in
// the UV's u), edit it in Blender moving points only, Import the .glb back: each moved point is saved by its key ----
// (D2, 2026-12-17) a garment edited where it is worn, on a dressed model: that side edits the garment's own shell (editLayerOf)
function bodyMesh(i) {   // (the subject's own mesh — a garment's shell, not the body it is worn on; a body, not its skirt)
    const S = SUBJECTS[slots[i]?.id], lay = editLayerOf[i] ?? S?.layer, want = lay ?? S?.sex; let own = null, first = null, plainBody = null;
    models[i].root.traverse(o => { if (!o.isSkinnedMesh || !o.userData.editSex) return; first ??= o; if (o.userData.editSex === want) own ??= o; if (!o.userData.garment) plainBody ??= o; });
    if (/^(garment|hair_v2|beard_v2)_/.test(lay ?? '') || lay === 'nychtoros') return own;   // (a garment, a v2 hairstyle or beard edits its own piece or nothing — never the body under it)
    return own ?? plainBody ?? first;
}   // (the body itself: not a coat's or the eyes' mesh)
function pointTable(sm) {   // unique points (by key) in vertex order, their current positions and the triangles
    const keys = sm.userData.editKeys, pos = sm.geometry.attributes.position, col = sm.geometry.attributes.colorBase ?? sm.geometry.attributes.color,   /* (the colours before painting: painted faces are drawn over them by the editor) */ ids = new Map(), P = [], C = [], idx = [], firstV = [];
    for (let v = 0; v < keys.length; v++) {
        let k = ids.get(keys[v]);
        if (k === undefined) { k = ids.size; ids.set(keys[v], k); P.push(pos.getX(v), pos.getY(v), pos.getZ(v)); C.push(col.getX(v), col.getY(v), col.getZ(v)); firstV.push(v); }
        idx.push(k);
    }
    return { keys: [...ids.keys()], P, C, idx, firstV };
}
// the same table, posed as the model stands now (the A-pose): per point an affine map rest → posed (L: 3×3, t), so the
// editor shows the pose and turns each drag back into the rest shape (the edits stay in rest-shape positions)
function posedTable(i) {
    const m = models[i], sm = bodyMesh(i), T = pointTable(sm), keepP = m.root.position.clone(), keepR = m.root.rotation.y;
    for (const h of ['R', 'L']) m.setSheathed?.(h, false);   /* (a held weapon in the hand, not on the belt: the editor shows it held) */
    m.root.position.set(0, 0, 0); m.root.rotation.y = 0; m.root.updateMatrixWorld(true); sm.skeleton.update();
    const L = [], t = [], v = new THREE.Vector3(), base = new THREE.Vector3();
    /* the hands' grips and what they hold (2026-12-13, the user: "see where items attach while editing the hands, and preview
       holding a dagger"): each grip as a matrix (where a weapon's handle sits, its +y the blade — the off hand's weapon is
       turned 0.75 in its mount: character.js setWeapons), the held pieces copied as they stand */
    const grips = [], held = [];
    for (const h of ['R', 'L']) {
        const g = m.mounts?.[h], fore = m.fore?.[h]; if (!g || !fore) continue;
        const off = m.grip?.[h] ?? [0, 0, 0], foreM = fore.matrixWorld.clone();   /* (the grip: the middle of the fist, moved by the layers' "@fist") */
        grips.push({ hand: h, fore: foreM, off: [...off], base: m.fistAt?.(h) ?? [0, -0.31, 0], turn: 0.75 });
        g.traverse(o => { if (!o.isMesh || !o.visible) return; const c = new THREE.Mesh(o.geometry, o.material); c.matrixAutoUpdate = false; c.matrix.copy(o.matrixWorld); held.push(c); });
    }
    /* the right hand's weapon and its hold (character.js wrapHold: "@hold" in the weapon's layer), for the editor's sliders */
    const wrap = m.mounts?.R?.children.find(c => c.userData.hold), Hd = wrap?.userData.hold;
    const hold = Hd ? { type: Hd.type, pre: wrap.matrixWorld.clone(), P0: Hd.P0.toArray(), Q0: Hd.Q0.toArray(), S: Hd.inner.scale.toArray(), ...(() => { const H = LAYERS[`weapon_${Hd.type}`]?.['@hold'] ?? {}; return { at: [...(H.at ?? [0, 0, 0])], rot: [...(H.rot ?? [0, 0, 0])] }; })() } : null;
    T.firstV.forEach((vi, k) => {
        const p = [T.P[k * 3], T.P[k * 3 + 1], T.P[k * 3 + 2]];
        sm.applyBoneTransform(vi, base.set(...p));
        const cols = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(e => { sm.applyBoneTransform(vi, v.set(p[0] + e[0], p[1] + e[1], p[2] + e[2])); return v.clone().sub(base); });
        L.push(...cols.flatMap(c => [c.x, c.y, c.z]));   // column-major
        const lp = cols.reduce((a, c, j) => a.addScaledVector(c, p[j]), new THREE.Vector3());
        t.push(base.x - lp.x, base.y - lp.y, base.z - lp.z);
    });
    // the hair's points (by their colour), for Show › Hair; the eyes and brows (their own mesh), posed the same, for Show › Eyes
    const hc = sm.userData.hairColor, hair = T.keys.map((_, k) => !!hc && Math.abs(T.C[k * 3] - hc.r) + Math.abs(T.C[k * 3 + 1] - hc.g) + Math.abs(T.C[k * 3 + 2] - hc.b) < 0.02);
    const posed = flag => {   // a feature mesh (the eyes and brows, the mouth), posed as the body is, for the editor
        let f = null; m.root.traverse(o => { if (!f && o.isSkinnedMesh && o.userData[flag]) f = o; });
        if (!f) return null;
        f.skeleton.update();
        const src = f.geometry.attributes.position, out = new Float32Array(src.count * 3);
        for (let n = 0; n < src.count; n++) { f.applyBoneTransform(n, v.fromBufferAttribute(src, n)); out.set([v.x, v.y, v.z], n * 3); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); g.setAttribute('color', f.geometry.attributes.color.clone()); g.computeVertexNormals();
        return g;
    };
    const faceGeo = posed('face'), mouthGeo = posed('mouth');
    m.root.position.copy(keepP); m.root.rotation.y = keepR; m.root.updateMatrixWorld(true);
    return { ...T, L, t, hair, faceGeo, mouthGeo, grips, held, hold };
}
const say = t => { const e = document.getElementById('labmsg'); if (e) e.textContent = t; };
async function exportBody(i) {
    const sm = bodyMesh(i), T = pointTable(sm), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(T.P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(T.C, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(T.keys.flatMap((_, k) => [k, 0]), 2));   // the point's id
    g.setIndex(T.idx); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true })); mesh.name = sm.name;
    const glb = await new GLTFExporter().parseAsync(mesh, { binary: true });
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' })); a.download = `${sm.name}.glb`; a.click();
    say(`Exported ${sm.name}.glb — ${T.keys.length} points. Edit it in Blender (move points only), export .glb, then Import.`);
}
async function importBody(i, file) {
    const sm = bodyMesh(i), sex = sm.userData.editSex, T = pointTable(sm);
    const gltf = await new GLTFLoader().parseAsync(await file.arrayBuffer(), '');
    const sum = new Map();   // id → [x, y, z, n] (Blender splits a point per face: average them)
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => {
        if (!o.isMesh) return;
        const p = o.geometry.attributes.position, uv = o.geometry.attributes.uv, v = new THREE.Vector3();
        if (!uv) return;
        for (let n = 0; n < p.count; n++) {
            const id = Math.round(uv.getX(n)); if (id < 0 || id >= T.keys.length) continue;
            v.fromBufferAttribute(p, n).applyMatrix4(o.matrixWorld);
            const a = sum.get(id) ?? [0, 0, 0, 0]; a[0] += v.x; a[1] += v.y; a[2] += v.z; a[3]++; sum.set(id, a);
        }
    });
    if (!sum.size) return say('No points found: was the UV map kept (it carries each point\'s id)? See BLENDER.md.');
    const edits = {};   // (only what moved in Blender: merged into the layer as it is)
    let moved = 0;
    for (const [id, [x, y, z, n]] of sum) {
        const nx = x / n, ny = y / n, nz = z / n, k = T.keys[id];
        if (Math.hypot(nx - T.P[id * 3], ny - T.P[id * 3 + 1], nz - T.P[id * 3 + 2]) < 1e-4) continue;
        edits[k] = [+nx.toFixed(5), +ny.toFixed(5), +nz.toFixed(5)]; moved++;
    }
    if (!moved) return say(`No point moved (${sum.size} points read).`);
    // into the body's own layer (its age layer, else its sex), as offsets less what its other layers give: LAYERS_PLAN.md
    const stack = sm.userData.layers ?? [sex], layer = stack.at(-1), tot = layerFromPositions(sm, edits);
    const others = await Promise.all(stack.filter(n => n !== layer).map(async n => (await fetch(`/api/v2layer?layer=${n}`)).json()));
    const points = await (await fetch(`/api/v2layer?layer=${layer}`)).json();
    for (const [t, v] of Object.entries(tot)) points[t] = v.map((x, j) => +others.reduce((a, L) => a - (L[t]?.[j] ?? 0), x).toFixed(6));
    const r = await fetch('/api/v2layer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ layer, points }) });
    say(r.ok ? `Saved ${moved} moved points into the ${layer} layer — reloading…` : `Save refused: ${(await r.json().catch(() => ({}))).error ?? r.status}`);
    if (r.ok) setTimeout(() => location.reload(), 900);
}
if (BASE && Q.get('blender') === '1') {   // the Blender round trip: not in use for now — kept, shown only with ?blender=1
    const box = document.createElement('div'); box.id = 'blender'; box.style.cssText = 'position:fixed;top:90px;left:12px;display:flex;flex-direction:column;gap:6px;font:13px var(--font);max-width:340px';
    const btn = (t, fn) => { const b = document.createElement('button'); b.textContent = t; b.className = 'sc-b'; b.onclick = fn; box.append(b); return b; };
    for (const [i, name] of slots.map((sl, i) => [i, SUBJECTS[sl.id].sex]).filter(([, x]) => x)) {
        btn(`Export ${name} body (Blender)`, () => exportBody(i));
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.glb'; inp.style.display = 'none'; inp.onchange = () => inp.files[0] && importBody(i, inp.files[0]); box.append(inp);
        btn(`Import ${name} body (.glb)`, () => inp.click());
    }
    const m = document.createElement('div'); m.id = 'labmsg'; m.style.cssText = 'color:var(--dim);font-style:italic'; box.append(m);
    document.body.append(box);
}
window.__lab_io = { exportBody, importBody, pointTable, bodyMesh };
// the point editor (in the browser): the base bodies, reshaped by hand — beside it, from the same angle, the other side of the
// stage (the compare: the split view, edited body left, compare right) and the reference sheet; each can be shown or hidden
// (by slot: the base bodies on stage — e.g. the male base on the left and the boy on the right; ?edit= takes the slot, 0 or 1,
// or a sex for old links; ?layer= the layer to save into)
// A cast character in v2 built on the base body (Eldrin) can be edited too: its own override ("This character", saved in its
// cast file as look.sculpt.points) on top of the shared layers
const EDITABLE = slots.map((sl, i) => ({ id: i, name: SUBJECTS[sl.id].name, sex: SUBJECTS[sl.id].sex ?? (sl.ver === 'new' ? bodyMesh(i)?.userData.editSex : null), cast: CAST[sl.id] ? sl.id : null, person: SUBJECTS[sl.id].person ?? null })).filter(b => b.sex);   /* (only a cast character has an override: a mob does not — 2026-12-02) */
// a person's character layer (content/people/<id>.json — { id, look: { the parts of the look it changes } })
const personIO = id => {
    const get = async () => (await fetch('/api/people').then(r => r.json())).find(d => d.id === id) ?? { id, look: {} };
    const put = def => fetch('/api/people', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(def) });
    return {
        read: async () => (await get()).look?.sculpt?.points ?? {},
        write: async points => { const def = await get(); def.look ??= {}; const sc = { ...(def.look.sculpt ?? {}), points }; if (!Object.keys(points).length) delete sc.points; if (Object.keys(sc).length) def.look.sculpt = sc; else delete def.look.sculpt; return put(def); },
        saves: async () => (await fetch(`/api/people?history=${id}`).then(r => r.json()).catch(() => ({}))).count ?? 0,   // (every save undoable: the file's history)
        undo: () => fetch('/api/people/undo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }),
        shape: async () => (await get()).look?.body?.shape ?? null,
        setShape: async v => { const def = await get(); def.look ??= {}; def.look.body = { ...(def.look.body ?? {}) }; if (v) def.look.body.shape = v; else delete def.look.body.shape; if (!Object.keys(def.look.body).length) delete def.look.body; return put(def); },
    };
};
const castIO = id => ({
    saves: async () => (await fetch(`/api/cast?history=${id}`).then(r => r.json()).catch(() => ({}))).count ?? 0,
    undo: () => fetch('/api/cast/undo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }),
    shape: async () => (await fetch('/api/cast').then(r => r.json())).find(d => d.id === id)?.look?.body?.shape ?? null,
    setShape: async v => { const def = (await fetch('/api/cast').then(r => r.json())).find(d => d.id === id); if (!def) return { ok: false }; def.look.body = { ...(def.look.body ?? {}) }; if (v) def.look.body.shape = v; else delete def.look.body.shape; return fetch('/api/cast', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(def) }); },
    read: async () => ((await fetch('/api/cast').then(r => r.json())).find(d => d.id === id)?.look?.sculpt?.points ?? {}),
    write: async points => {   // (the whole cast file, its look's sculpt part replaced)
        const def = (await fetch('/api/cast').then(r => r.json())).find(d => d.id === id); if (!def) return { ok: false, json: async () => ({ error: 'no cast file' }) };
        const sc = { ...(def.look.sculpt ?? {}), points }; if (!Object.keys(points).length) delete sc.points;
        if (Object.keys(sc).length) def.look.sculpt = sc; else delete def.look.sculpt;
        return fetch('/api/cast', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(def) });
    },
});
let cmpIdx = 1;
const split = () => !!(editor?.on && editor.showCompare);
const BODY_REF_ALIAS = Object.fromEntries(BODY_TYPE_LIST.map(([id, , sex]) => [id, sex]));   /* (a body type without its own sheet: its base's) */
const BODY_TYPES = Object.values(SUBJECTS).filter(S => S.cloneAs?.body && S.look?.().body?.shape).map(S => [S.look().body.shape, S.name.replace(/ \(body\)$/, ''), S.sex]);   /* [layer, name, sex] */
// A piece opened from an outfit (D2): back to that outfit's page, as it was. go=false: only whether there is one to go back to.
// (2026-12-17, the user: stuck in a pauldron's editor — closing the editor now goes straight back when nothing is unsaved)
function outfitBack(go = true) {
    const o = (() => { try { return JSON.parse(sessionStorage.getItem('sculptor.outfit') ?? 'null'); } catch { return null; } })();
    if (!o || Q.get('tab') === 'dress' || LINEUP) return false;
    if (go) { o.resume = true; sessionStorage.setItem('sculptor.outfit', JSON.stringify(o)); const u = new URL(o.back); u.searchParams.set('tab', 'dress'); u.searchParams.set('edit', String(o.side)); location.href = u; }
    return go;
}
const editor = EDITABLE.length && !LINEUP ? createPointEditor({ bodyTypes: BODY_TYPES, onDress: i => openDress(i), onCompare: (i, v, dress) => swapSide(i, v, dress), refAlias: { ...Object.fromEntries(LIBRARY.filter(c => c.base && CLONE_LAYER_OF[c.base]).map(c => [c.id, CLONE_LAYER_OF[c.base]])), ...BODY_REF_ALIAS }, THREE, scene, hairless: HAIRLESS, camera, renderer, bodies: EDITABLE, alts: ALTS,
    dresses: Object.entries(DRESSES).map(([id, d]) => [id, d.label]), dressOf, slotOf: i => `${slots[i].id}:${slots[i].ver}`,
    subjects: Object.entries(SUBJECTS).flatMap(([id, S]) => S.vers.map(ver => [`${id}:${ver}`, `${S.name}${verTag(ver)}`])),
    getBody: i => { cmpIdx = 1 - i; const eb = EDITABLE.find(b => b.id === i), cast = eb?.cast, S = SUBJECTS[slots[i].id]; return { pieces: S.piecesOf?.() ?? null, onPiece: key => S.onPiece?.(i, key), table: posedTable(i), mesh: bodyMesh(i), alt: altOf[i], io: cast ? castIO(cast) : eb?.person ? personIO(eb.person) : null, slotKey: i ? 'b' : 'a', refKey: slots[i].id,
        clone: S.cloneAs && (S.cloneAs.body || bodyMesh(i)?.userData.layers?.length === 1) ? { ...S.cloneAs, sculpt: S.cloneSrc ?? slots[i].id, name: S.creature?.name ?? S.name.replace(/ \(body\)$/, '') } : null,   /* (Save as a clone: a one-layer body — a creature, a mob, an object, a piece — or a base body: a new body shape) */ live: async layer => (layer === 'override' ? charLive(i) : altOf[i]?.layer === layer ? false : (await liveLayer(layer)) && (editor.enter(i, layer, true), true)),
        reshape: async v => { patchLook(i, lk => { lk.body = { ...(lk.body ?? {}) }; if (v) lk.body.shape = v; else delete lk.body.shape; }); await rebuildSide(i); editor.enter(i, 'override', true); return true; },   /* (a character's body type: rebuilt live, 2026-12-09) */ liveAlt: async (layer, name) => { if (altOf[i]?.layer !== layer || altOf[i].name !== name) return false; const d = await fetch(`/api/v2layer?layer=${layer}&alt=${name}`).then(r => (r.ok ? r.json() : null)).catch(() => null); if (!d) return false; altData[i] = d; await rebuildSide(i); editor.enter(i, layer, true); return true; },   /* (a save into a work version: shown live, 2026-12-09) */
        weapons: WEAPON_LIST, held: () => models[i].mainType ?? '', hold: type => { const m = models[i]; if (!m.setWeapons) return false; m.setWeapons(type ? { type } : false, null); editor.enter(i, null, true); return true; },   /* (the editor's Hold: a weapon in the right hand, 2026-12-13) */
        refreshGame: layer => liveLayer(layer), viewGame: layer => new URLSearchParams(location.search).get('view') === layer,   /* (the game's version: refreshed after Apply to game; shown only when asked for) */
        go: ({ alt, ...ch }) => go({ ...ch, [`alt${i}`]: alt ?? null }) }; },
    viewRect: () => ({ left: 0, top: 0, width: split() ? Math.floor(innerWidth / 2) : innerWidth, height: innerHeight }),
    onEnter: () => { models.forEach(m => { m.root.visible = false; }); floor.visible = false; for (const id of ['bar', 'labels', 'blender', 'top', 'lnkGame', 'lnkForge', 'wsBtn', 'wsPanel', 'scLib', 'scPrev', 'scMenu']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } },
    onExit: () => { if (outfitBack(editor.unsaved === 0)) return; if (backToOutfit) { const b = backToOutfit; backToOutfit = null; sessionStorage.removeItem('sculptor.dressEdit'); editLayerOf[b.i] = null; SUBJECTS[slots[b.i].id].look = b.prev; setTimeout(() => openDress(b.i, b.look, b.dirty), 0); } models.forEach((m, j) => { m.root.visible = j !== 1 || cmpOn; }); stageSig = ''; floor.visible = true; for (const id of ['bar', 'labels', 'blender', 'top', 'lnkGame', 'lnkForge', 'wsBtn', 'wsPanel', 'scLib', 'scPrev', 'scMenu']) { const e = document.getElementById(id); if (e) e.style.display = ''; } resize(); } }) : null;
if (editor) {
    /* (2026-12-19, the user: "I want to edit the leather armour, and I get the male base") an armour set is worn on a base:
       its Edit goes straight into its chest piece, the others in the editor's layer menu (armourPiece) — never the body under them */
    const enterOrPieces = (id, layer) => { const S = SUBJECTS[slots[id]?.id]; if (S?.pieces) { if (!(layer && /^garment_/.test(layer))) { armourPiece(id, 'torso'); return; } editLayerOf[id] = layer; } editor.enter(id, layer); };   /* (back from the work version's reload: its piece again) */
    if (!ROOM) for (const b of EDITABLE) topBtn(`${ICON.edit} Edit ${b.name}`, () => enterOrPieces(b.id), true).dataset.side = b.id;   /* (the hair switch: gone from here, 2026-12-16 — the editor's Show › Hair) */
    const want = Q.get('edit'), wb = EDITABLE.find(b => String(b.id) === want) ?? EDITABLE.find(b => b.sex === want);
    if (wb) setTimeout(() => enterOrPieces(wb.id, Q.get('layer')), 50);
}
const cmpLabel = document.createElement('div');
cmpLabel.style.cssText = 'position:fixed;top:14px;left:50%;right:0;text-align:center;letter-spacing:.34em;color:var(--text);pointer-events:none;display:none;font:600 13px var(--font)';
const divider = document.createElement('div'); divider.style.cssText = 'position:fixed;top:0;bottom:0;left:50%;width:2px;background:var(--accent);opacity:.5;pointer-events:none;display:none';
document.body.append(cmpLabel, divider);
window.__editor = editor;
// a side changed live (2026-12-09, the compare made convenient): rebuilt where it stood, the page and the editor's unsaved
// moves kept; the address follows (a reload comes back to it)
// a character's look changed in place (its body type, its own points read back after a save or an undo) and its side rebuilt
function patchLook(i, fn) { const S = SUBJECTS[slots[i].id], prev = S.look; S.look = () => { const lk = prev(); fn(lk); return lk; }; }
async function rebuildSide(i) {
    const old = models[i], m = await buildSlot(slots[i], i);
    m.root.position.copy(old.root.position); m.root.rotation.y = old.root.rotation.y; m.root.visible = old.root.visible;
    scene.remove(old.root); old.root.traverse(o => { if (o.isMesh) o.geometry?.dispose(); }); models[i] = m;
    await frames(2);
}
async function charLive(i) {   // (after a save into "This character": its points read back from its file, the model rebuilt — no reload)
    const eb = EDITABLE.find(b => b.id === i), io = eb?.cast ? castIO(eb.cast) : eb?.person ? personIO(eb.person) : null; if (!io) return false;
    const pts = await io.read().catch(() => null); if (!pts) return false;
    patchLook(i, lk => { const sc = { ...(lk.sculpt ?? {}) }; if (Object.keys(pts).length) sc.points = pts; else delete sc.points; if (Object.keys(sc).length) lk.sculpt = sc; else delete lk.sculpt; });
    await rebuildSide(i); editor.enter(i, 'override', true); return true;
}
async function swapSide(i, v, dress = null) {
    const sl = parseSlot(v); if (!sl) return false;
    slots[i] = sl; altOf[i] = null; altData[i] = null; dressSet[i] = dress;
    await rebuildSide(i);
    const S = SUBJECTS[sl.id], k = EDITABLE.findIndex(b => b.id === i), sx = S.sex ?? (sl.ver === 'new' ? bodyMesh(i)?.userData.editSex : null);
    const entry = sx ? { id: i, name: S.name, sex: sx, cast: CAST[sl.id] ? sl.id : null, person: S.person ?? null } : null;
    if (k >= 0) { if (entry) EDITABLE[k] = entry; else EDITABLE.splice(k, 1); } else if (entry) EDITABLE.push(entry);
    if (topSel[i]) topSel[i].value = v;
    document.getElementById('labels').innerHTML = slots.map(x => `<span>${slotName(x).toUpperCase()}</span>`).join('');
    const u = new URL(location.href); u.searchParams.set(i ? 'b' : 'a', v); u.searchParams.delete(`alt${i}`); if (dress) u.searchParams.set(`dress${i}`, dress); else u.searchParams.delete(`dress${i}`); history.replaceState(null, '', u);
    return true;
}
// the ghost (Compare: over): the compared body drawn see-through over the one being shaped, the same pose, from the same view
const ghostMat = new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.22, depthTest: false, depthWrite: false });
const ghostEdge = new THREE.MeshBasicMaterial({ color: 0xbfe8ff, wireframe: true, transparent: true, opacity: 0.08, depthTest: false, depthWrite: false });
const ghostScene = new THREE.Scene();
function drawGhost() {
    const c = models[cmpIdx]?.root; if (!c) return;
    const keep = [c.position.clone(), c.rotation.y, c.visible], ac = renderer.autoClear;
    c.position.set(0, 0, 0); c.rotation.y = 0; c.visible = true; renderer.autoClear = false; ghostScene.add(c);   // (alone: nothing else of the stage takes the ghost's look)
    for (const mt of [ghostMat, ghostEdge]) { ghostScene.overrideMaterial = mt; renderer.render(ghostScene, camera); }
    scene.add(c); renderer.autoClear = ac; c.position.copy(keep[0]); c.rotation.y = keep[1]; c.visible = keep[2];
}
// ---- Dress (2026-12-09, the Forge and the Sculptor made one workshop): a hero or anyone of the game dressed here, live ----
const dressTab = createDressTab();
const dressable = i => { const sl = slots[i]; if (!sl || LINEUP) return null; if (CAST[sl.id]) return { cast: sl.id }; const S = SUBJECTS[sl.id]; if (S?.person) return { person: S.person };
    if (S?.role) return { role: S.role };   /* (D4: a role, saved into the roles file) */
    return S?.look && !S.creature && /adult_|kid|elder|child/.test(S.look()?.body?.preset ?? '') ? { model: true } : null; };   /* (D3: any human model — a base, a body type, a look: saved as a new character or a role) */
let backToOutfit = resumeEdit;   // (D2: the outfit to come back to once a worn garment is edited)
// (D2) Edit, on a piece of the Worn list: a garment shaped where it is worn (the dressed model stays on stage); a rigid
// piece or a weapon on its own, as before — the outfit kept in the tab's session, and a Back to the outfit on that page
const GARMENT_SLOT = { torso: 'torso', legs: 'legs', feet: 'feet', arms: 'arms', arm_l: 'arms', arm_r: 'arms' };
/* the garment layer a worn piece really has on the model: armour is its own part, garment_<slot>_<id>_plate (v2/base.js
   garmentLayer) — the plate arms have no plain layer, the plain legs are the cloth under the plate */
function garmentLayerOn(i, w) {
    const base = `garment_${GARMENT_SLOT[w.at]}_${w.id}`, on = new Set();
    models[i].root.traverse(o => { const e = o.userData?.editSex; if (o.isSkinnedMesh && typeof e === 'string' && (e === base || e.startsWith(base + '_'))) on.add(e); });
    return on.has(base + '_plate') ? base + '_plate' : on.has(base) ? base : [...on][0] ?? base;
}
/* (2026-12-19) an armour set's piece edited in place: a garment in the editor on the set, a rigid piece on its own page */
function armourPiece(i, at) {
    const S = SUBJECTS[slots[i].id], list = worn(S.look()), w = list.find(x => x.at === at) ?? list.find(x => x.kind === 'garment') ?? list[0];
    if (!w) { editor.enter(i); return; }
    if (w.kind !== 'garment') { editPiece(i, w, S.look(), false); return; }
    editLayerOf[i] = garmentLayerOn(i, w);
    const u = new URL(location.href); u.searchParams.set('layer', editLayerOf[i]); u.searchParams.delete('tab'); history.replaceState(null, '', u);
    if (editor.on) editor.exit();   /* (its own view: the last piece's is not carried over) */
    editor.enter(i, editLayerOf[i]);
}
async function editPiece(i, w, lk, dirty) {
    if (w.kind === 'garment' && editor) {
        const base = `garment_${GARMENT_SLOT[w.at]}_${w.id}`;
        const S = SUBJECTS[slots[i].id], prev = S.look;
        dressTab.close(true); S.look = () => JSON.parse(JSON.stringify(lk)); await rebuildSide(i);
        const layer = garmentLayerOn(i, w); void base;
        editLayerOf[i] = layer; backToOutfit = { i, look: lk, dirty, prev };
        try { sessionStorage.setItem('sculptor.dressEdit', JSON.stringify({ side: i, subj: slots[i].id, look: lk, layer, dirty })); } catch { /* (storage blocked) */ }
        if (!bodyMesh(i)) { editLayerOf[i] = null; backToOutfit = null; S.look = prev; openDress(i, lk, dirty); dressTab.say(`${w.name}: nothing of its own to shape on this model.`); return; }
        editor.enter(i, layer); return;
    }
    const subj = w.kind === 'weapon' ? `weapon_${w.id}${w.model && w.model !== w.id ? `_${w.model}` : ''}` : `piece_${w.at === 'ring2' ? 'ring' : w.at}_${w.id}`;
    if (!SUBJECTS[subj]) { dressTab.say(`${w.name}: it has no model of its own to shape here (${subj}).`); return; }
    /* (an unsaved outfit is kept in this tab for the way back: no question asked) */
    sessionStorage.setItem('sculptor.outfit', JSON.stringify({ back: location.href, side: i, look: lk, dirty, name: SUBJECTS[slots[i].id].name, piece: w.name }));
    go({ a: `${subj}:new`, b: null, edit: '0', tab: null, layer: null, alt0: null, alt1: null, room: null });   /* (a model: in the Sculptor's room) */
}
let dressSeq = 0;
async function putModel(i, lk) {   // (the side's model rebuilt dressed so, where it stood)
    const n = ++dressSeq, m = make(slots[i].ver, lk);
    if (n !== dressSeq) { scene.remove(m.root); return; }
    const old = models[i]; m.root.position.copy(old.root.position); m.root.visible = old.root.visible;
    scene.remove(old.root); old.root.traverse(o => { if (o.isMesh) { o.geometry?.dispose(); } }); models[i] = m;
}
async function saveDress(i, lk, who = {}) {
    const d = dressable(i), S = SUBJECTS[slots[i].id], post = (api, def) => fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(def) });
    const noSculpt = { ...lk }; delete noSculpt.sculpt;
    if (d.cast) {
        const def = (await fetch('/api/cast').then(r => r.json())).find(c => c.id === d.cast); if (!def) return { ok: false, error: 'no cast file' };
        def.look = { ...noSculpt, ...(def.look?.sculpt ? { sculpt: def.look.sculpt } : {}) };
        if (who.name?.trim()) def.name = who.name.trim(); if (who.lore != null) def.lore = who.lore;
        const r = await post('/api/cast', def); if (r.ok) Object.assign(CAST[d.cast], { name: def.name, lore: def.lore }); if (r.ok) CAST[d.cast].look = JSON.parse(JSON.stringify(def.look)); return r;
    }
    if (d.role) {   /* (D4) the role's file: its whole look, its name and lore */
        const A = ARCHETYPES[d.role], def = { id: d.role, label: who.name?.trim() || A.label, lore: who.lore ?? A.lore ?? '', look: noSculpt };
        const r = await post('/api/roles', def);
        if (r.ok) { Object.assign(A, { label: def.label, name: def.label, lore: def.lore, look: normalizeLook(JSON.parse(JSON.stringify(noSculpt))) }); S.name = `Role · ${def.label}`; }
        return r;
    }
    const def = (await fetch('/api/people').then(r => r.json())).find(p => p.id === d.person) ?? { id: d.person, look: {} };
    const own = S.base ? lookDiff(normalizeLook(JSON.parse(JSON.stringify(S.base))), noSculpt) : noSculpt;   // (only what differs from the game's look)
    def.look = { ...own, ...(def.look?.sculpt ? { sculpt: def.look.sculpt } : {}) };
    const r = await post('/api/people', def);
    if (r.ok) { const full = { ...lk, ...(def.look.sculpt ? { sculpt: def.look.sculpt } : {}) }; S.look = () => JSON.parse(JSON.stringify(full)); }
    return r;
}
// the model framed in what the panel leaves (beside it on a desktop, above it on a phone), the top bar kept clear of it
const phoneDress = () => innerWidth <= 700;
function dressView(on) {
    for (const b of document.querySelectorAll('.sc-dressbtn')) b.style.display = on ? 'none' : '';
    top.style.right = on && !phoneDress() ? '372px' : '12px';
    for (const id of ['labels', 'scLib', 'scPrev', ...(phoneDress() ? ['top', 'bar', 'lnkGame', 'lnkForge'] : [])]) { const e = document.getElementById(id); if (e) e.style.display = on ? 'none' : ''; }
    if (!on) { camera.clearViewOffset(); return; }
    const W = innerWidth, H = innerHeight; if (phoneDress()) camera.setViewOffset(W, H, 0, Math.round(H * 0.26), W, H); else camera.setViewOffset(W, H, 180, 0, W, H);
}
addEventListener('resize', () => { if (dressTab.on) dressView(true); });
// (D4) a new role from a look (a role file), or a role taken away (a built-in one hidden, an added one's file deleted)
async function newRole(name, lk) {
    const slugOf = v => String(v).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) || 'role';
    let id = slugOf(name), n = 2; while (ARCHETYPES[id] || BUILTIN_ROLES.has(id)) id = `${slugOf(name)}_${n++}`;
    const look = JSON.parse(JSON.stringify(lk)); delete look.sculpt;
    const to = `sculptor.html?a=role_${id}:new&b=base_male:new&edit=0&tab=dress`, back = location.href;
    history.replaceState(null, '', to);   // (Vite reloads the page when a role file appears: it lands on the new one)
    const r = await fetch('/api/roles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, label: name.trim(), lore: '', look }) });
    if (!r.ok) { history.replaceState(null, '', back); return { ok: false, error: (await r.json().catch(() => ({}))).error ?? r.status }; }
    setTimeout(() => { location.href = to; }, 1500);
    return { ok: true };
}
async function deleteRole(id) {
    if (id === 'civilian') return { ok: false, error: 'the civilian stays: everyone without a role wears it' };
    const to = 'sculptor.html?a=role_civilian:new&b=base_male:new', back = location.href; history.replaceState(null, '', to);   /* (Vite reloads the page when the file goes: it lands there) */
    const r = BUILTIN_ROLES.has(id)
        ? await fetch('/api/roles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, hidden: true }) })
        : await fetch('/api/roles', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    if (!r.ok) { history.replaceState(null, '', back); return { ok: false, error: (await r.json().catch(() => ({}))).error ?? r.status }; }
    setTimeout(() => { location.href = to; }, 800);
    return { ok: true };
}
// a new hero (a cast file) from a look — then dressed here (2026-12-09: new characters are made in the workshop)
async function newCharacter(name, lk, from = null) {
    const slugOf = v => String(v).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) || 'character';
    const have = new Set((await fetch('/api/cast').then(r => r.json()).catch(() => [])).map(c => c.id));
    let id = slugOf(name), n = 2; while (have.has(id) || SUBJECTS[id]) id = `${slugOf(name)}_${n++}`;
    const look = JSON.parse(JSON.stringify(lk)); delete look.sculpt?.dress;
    const back = location.href, to = `sculptor.html?a=${id}:new&b=base_male:new&edit=0&tab=dress`;
    history.replaceState(null, '', to);   // (Vite reloads the page when a cast file appears: it lands on the new one)
    const r = await fetch('/api/cast', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, name: name.trim(), lore: from ? `Made from ${from} in the Sculptor.` : 'Made in the Sculptor.', look }) });
    if (!r.ok) { history.replaceState(null, '', back); return { ok: false, error: (await r.json().catch(() => ({}))).error ?? r.status }; }
    setTimeout(() => { location.href = to; }, 1500);
    return { ok: true };
}
function openDress(i, resume = null, wasDirty = false) {
    const d = dressable(i); if (!d) return;
    if (editor?.on) editor.exit();
    const S = SUBJECTS[slots[i].id], other = models[1 - i], x0 = models[i].root.position.x;
    other.root.visible = false; models[i].root.position.x = 0; spin = false; yaw = 0.35; mode = 'idle';
    const u = new URL(location.href); u.searchParams.set('tab', 'dress'); u.searchParams.set('edit', String(i)); history.replaceState(null, '', u);   // (a reload — Vite's, when a person's first file appears — comes back here)
    dressView(true);
    if (resume) putModel(i, resume);
    const start = d.model && !S.pieces ? bareLook(S.look(), Object.keys(PART_CATALOG)) : S.look();   /* (an armour set: worn, to edit its pieces) */   /* (a model of the Sculptor: dressed from nothing) */
    dressTab.open({ characters: ROOM ? ALL_SUBJ.map(o => ({ v: o.v, c: o.c, t: o.t.replace(/^(Role|Look) · /, '') })) : null, current: slotV(i), onPick: v => go({ a: v, b: null, tab: null, edit: null, layer: null, alt0: null, alt1: null }), noClose: ROOM,
        name: S.name, look: start, resume, resumeDirty: wasDirty, hint: d.cast ? 'A hero: saved in its cast file.' : d.person ? 'Saved in their own character layer — only what you change.' : d.role ? 'A role: saved in the roles file (the townsfolk who have it follow).' : 'A model of the Sculptor: keep the outfit as a new character (Who).',
        bodyShapes: () => LIBRARY.filter(c => c.body), rebuild: lk => putModel(i, lk), save: d.model ? null : (lk, who) => saveDress(i, lk, who),
        editPiece: (w, lk, dirty) => editPiece(i, w, lk, dirty),
        identity: { name: d.cast ? CAST[d.cast].name ?? S.name : d.role ? ARCHETYPES[d.role].label : S.name.replace(/ \([^)]*\)$/, ''), lore: d.cast ? CAST[d.cast].lore ?? '' : d.role ? ARCHETYPES[d.role].lore ?? '' : '', editable: !!(d.cast || d.role),
            onNewRole: (name, lk) => newRole(name, lk), onDelete: d.role && d.role !== 'civilian' ? () => deleteRole(d.role) : null, deleteLabel: d.role ? (BUILTIN_ROLES.has(d.role) ? 'Take this role away' : 'Delete this role') : null,
            why: d.model ? 'Dress it, then keep it as a new character.' : 'Their name and role come from the game (the region\'s or the town\'s file) — their look is theirs here.', notesId: d.cast ? `cast_${d.cast}` : d.person, onNew: (name, lk) => newCharacter(name, lk, S.name) },
        onClose: () => { putModel(i, S.look()); models[i].root.position.x = x0; models[1 - i].root.visible = true; dressView(false); const v = new URL(location.href); v.searchParams.delete('tab'); history.replaceState(null, '', v); } });
}
if (ROOM && dressable(0)) { const ob = topBtn(`Dress ${SUBJECTS[slots[0].id].name}`, () => openDress(0), true); ob.dataset.side = 0; ob.classList.add('sc-dressbtn'); }   /* (2026-12-19: the Outfit button gone — dressing is the Dressing Room's; this reopens its panel) */
// a clone on stage: deletable here too (2026-12-09, the user: "if I clone a weapon I can't delete it") — its Library entry goes
// (as the Library's Delete does; its layer file stays, and git has it), the side then shows what it was cloned from
for (const i of [0, 1]) {
    const c = !LINEUP && LIBRARY.find(e => e.id === slots[i]?.id); if (!c) continue;
    topBtn(`Delete ${c.name}`, async () => {
        if (!confirm(`Delete the clone "${c.name}"? It leaves the Library and this list (its shape's file stays; git has it if it was committed).`)) return;
        const r = await fetch('/api/library', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: c.id }) });
        if (!r.ok) { alert(`Not deleted: ${(await r.json().catch(() => ({}))).error ?? r.status}`); return; }
        const back = SUBJECTS[c.sculpt] ? `${c.sculpt}:new` : SUBJECTS[c.base] ? `${c.base}:new` : 'base_male:new', other = `${slots[1 - i].id}:${slots[1 - i].ver}`;
        go({ a: i ? other : back, b: i ? back : other, edit: null, alt0: null, alt1: null, layer: null });
    }).dataset.side = i;
}
/* (+ New character: in the header, 2026-12-16) */
sideUi();
{   /* (D2) a piece opened from an outfit: Back to the outfit; the outfit page reopens it as it was */
    const o = (() => { try { return JSON.parse(sessionStorage.getItem('sculptor.outfit') ?? 'null'); } catch { return null; } })();
    if (o && Q.get('tab') !== 'dress' && !LINEUP) topBtn(`← Back to the outfit (${o.name})`, () => outfitBack(), true);
    if (o?.resume && Q.get('tab') === 'dress') { sessionStorage.removeItem('sculptor.outfit'); const i = +(Q.get('edit') ?? 0); if (dressable(i)) setTimeout(() => openDress(i, o.look, o.dirty), 80); }
    else if (Q.get('tab') === 'dress' || (ROOM && !o && !Q.get('layer'))) { const i = dressable(+(Q.get('edit') ?? 0)) ? +(Q.get('edit') ?? 0) : 0; setTimeout(() => openDress(i), 80); }
}
window.__dress = { open: openDress, tab: dressTab, get models() { return models; } };
let last = performance.now(), st = 0;
let camTravel = 0;   /* (how far the camera has followed a step forward) */
renderer.setAnimationLoop(now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; st = (st + dt) % 1.2;
    for (const tw of twins) if (!models.some(m => m.twin === tw)) { scene.remove(tw); twins.delete(tw); }
    { const sig = editor?.on ? stageSig : models.map(m => m.root.uuid + (m.root.visible ? 1 : 0)).join(); if (sig !== stageSig) { stageSig = sig; frameStage(); } }
    if (spin) yaw += dt * 0.5;
    const pose = editor?.on ? 'apose' : mode;   // (editing: the compare stands in the editor's A-pose)
    const speed = pose === 'walk' ? 1.8 : pose === 'run' ? 5.5 : 0;
    if (anim && !editor?.on) {   // (0.64) an animation from the menu, on a loop (freezeK: held at one moment, for the review sheets)
        const cid = anim.startsWith('c:') ? anim.slice(2) : null, A = cid ? null : HERO_ANIMS[anim], len = A?.len ?? models.find(m => m.anims)?.anims[cid]?.len ?? 1;
        const ddt = freezeK != null ? 1 / 60 : dt * animRate;
        if (freezeK != null) animT = freezeK * len; else { animT += ddt; if (animT >= len) { animT -= len; animN++; } }
        const k = animT / len;
        if (A?.spinRate) yaw += ddt * A.spinRate;
        for (const m of models) {
            m.root.rotation.y = yaw;
            if (m.creature) {
                if (cid && m.anims?.[cid]) { showTwin(m, m.root.visible); if (m.twin) { m.twin.position.set(m.root.position.x, m.twin.userData.lift, m.root.position.z); m.twin.rotation.y = m.root.rotation.y; } m.animate(cid, k, animN, ddt); }
                continue;
            }
            if (!A) continue;
            const stt = A.strike ? heroStrike(A, k, animN, m.mainType ?? weap) : A.dir || A.atk || A.combo2 ? heroAttack(A, k, m.mainType ?? weap, offW) : A.state(k, animN);
            m.root.rotation.order = 'YXZ'; m.root.rotation.x = A.death ? -Math.min(1, k * A.len / 0.6) * Math.PI / 2 * 0.95 : 0;
            m.update(ddt, { speed: 0, sprinting: false, hopK: null, ...stt });
            m.home ??= m.root.position.clone();   /* (an attack with a step: the body travels forward, back to its place each loop) */
            m.root.position.set(m.home.x + Math.sin(yaw) * (stt.travel ?? 0), m.root.position.y, m.home.z + Math.cos(yaw) * (stt.travel ?? 0));
            if (m === models.find(q => !q.creature)) { const tv = stt.travel ?? 0, dv = tv - camTravel; camera.position.x += Math.sin(yaw) * dv; camera.position.z += Math.cos(yaw) * dv; camTravel = tv; }   /* (the camera goes with it: the floor shows the ground covered) */
        }
        editor?.frame();
        renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.render(scene, camera); return;
    }
    for (const m of models) { if (m.root.rotation.x && !m.creature) m.root.rotation.x = 0;
        if (m.home) { m.root.position.x = m.home.x; m.root.position.z = m.home.z; m.home = null; }
        showTwin(m, false);   /* (back to the shaped model, out of an animation) */
        if (camTravel) { camera.position.x -= Math.sin(yaw) * camTravel; camera.position.z -= Math.cos(yaw) * camTravel; camTravel = 0; }   /* (back where it stood after a step forward) */
        if (m.lift) m.root.position.y = editor?.on ? 0 : m.lift;
        m.root.rotation.y = yaw; m.update(dt, { speed, sprinting: pose === 'run', strikeK: pose === 'strike' ? Math.min(1, st / 0.6) : null, strikeHand: 'R' });
        if (pose === 'apose' && m.rig) {   // the reference sheet's pose: arms out and down, legs a little apart, standing straight
            const { arms, legs, spine, head, hips } = m.rig;
            for (const [s, A] of [[1, arms.L], [-1, arms.R]]) { A.upper.rotation.set(0, 0, s * 0.48); A.fore.rotation.set(0, 0, s * 0.05); }
            for (const [s, L] of [[1, legs.L], [-1, legs.R]]) { L.thigh.rotation.set(0, 0, s * 0.07); L.shin.rotation.set(0, 0, -s * 0.07); }
            spine.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); hips.rotation.set(0, 0, 0); hips.position.y = 0.95;
        }
    }
    editor?.frame();
    const W = innerWidth, H = innerHeight, sp = split();
    cmpLabel.style.display = divider.style.display = sp ? '' : 'none';
    if (!sp) { if (camera.aspect !== W / H) { camera.aspect = W / H; camera.updateProjectionMatrix(); } renderer.setViewport(0, 0, W, H); renderer.render(scene, camera); if (editor?.on && editor.ghostCompare) drawGhost(); cmpLabel.style.display = editor?.on && editor.ghostCompare ? '' : 'none'; if (editor?.on && editor.ghostCompare) { cmpLabel.textContent = `OVER — ${slotName(slots[cmpIdx]).toUpperCase()}`; cmpLabel.style.left = '0'; } return; }
    cmpLabel.style.left = '50%';
    // the split view: the edited body on the left half, the compare on the right, through the same camera
    cmpLabel.textContent = `COMPARE — ${slotName(slots[cmpIdx]).toUpperCase()}`;
    const half = Math.floor(W / 2), c = models[cmpIdx].root, keep = [c.position.clone(), c.rotation.y];
    camera.aspect = half / H; camera.updateProjectionMatrix(); renderer.setScissorTest(true);
    renderer.setViewport(0, 0, half, H); renderer.setScissor(0, 0, half, H); renderer.render(scene, camera);
    editor.group.visible = false; c.position.set(0, 0, 0); c.rotation.y = 0; c.visible = true;
    renderer.setViewport(half, 0, W - half, H); renderer.setScissor(half, 0, W - half, H); renderer.render(scene, camera);
    editor.group.visible = true; c.position.copy(keep[0]); c.rotation.y = keep[1]; c.visible = false;
    renderer.setScissorTest(false);
});
