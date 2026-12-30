// Arcane Majesty 3D — boot. Wires the engine (renderer, input, camera, maps, loop), the game
// (an amo character sheet, the player controller, spells, HUD, saving) and the content (maps).
import { drapeAll } from './engine/drape.js';
import { installMatte } from './engine/matte.js';
import * as THREE from 'three';
import { spells as spellsAll, mastery as masteryRules, abilityData } from '@rules';
import { gameClock as clockRules, weather as weatherRules, climate as climateRules, eastRoadMap, thaloriaMap } from '@rules';
import { tradeSkills } from '@rules';
import { movementRules, PlayerStats as PS, items as itemRules, weapons as weaponRules, talents as talentRules } from '@rules';
import { pickQuality, nextQuality, setQualityName, setTweaks } from './engine/quality.js';
import { installLook, look, stepRim, setLook, setCut } from './engine/look.js';
import { stepBeasts } from './engine/softBeasts.js';
import { measureLook, showMeasure } from './engine/lookMeasure.js';
import { settings } from './engine/settings.js';
import { createOptions } from './game/options.js';
import { createPadNav } from './engine/padnav.js';
import { createNet } from './game/net.js';
import { sfx } from './engine/sfx.js';
import { updateAmbience } from './engine/ambience.js';
// Every button in every menu clicks.
addEventListener('click', e => { if (e.target.closest?.('button, #tmenu button, .tool')) sfx.click(); }, true);
import { createRenderer } from './engine/renderer.js';
import { fogCull } from './engine/fogCull.js';
import { createTeleport } from './game/teleport.js';
import { createOrbitCamera } from './engine/camera.js';
import { createInput } from './engine/input.js';
import { createTouchControls, createGameMenu } from './engine/touch.js';
import { createMapManager } from './engine/maps.js';
import { createPerf } from './engine/perf.js';
import { startLoop } from './engine/loop.js';
import { createHud } from './game/hud.js';
import { createPlayer, PX } from './game/player.js';
import { createFireballs, FIREBALL, CASTABLE } from './game/fireball.js';
import { loadGame, saveGame, deleteSave, activeSlot, setActiveSlot, slotInfo, addSave, storyDone, finishStory } from './game/save.js';
import { createSlots } from './game/slots.js';
import { createLoot } from './game/loot.js';
import { createInventory } from './game/inventory.js';
import { createSheet } from './game/sheet.js';
import { createHotbar } from './game/hotbar.js';
import { createClassSlot } from './game/classSlot.js';
import { createSkills } from './game/skills.js';
import { createArchery } from './game/archery.js';
import { createThrowing } from './game/throwing.js';
import { createComboPlay } from './game/comboPlay.js';
import { createComboBook } from './game/comboBook.js';
import { createGathering } from './game/gathering.js';
import { createGoal, createGoalMote, createHints } from './game/actOne.js';
import { wornLook } from './game/wardrobe.js';
import { createMapView } from './game/mapview.js';
import { createTravel, OPEN_WORLD_IDS } from './game/travel.js';
import { createDialogue } from './game/dialogue.js';
import { createShop } from './game/shop.js';
import { createQuests } from './game/quests.js';
import { createEveryday } from './game/everyday.js';
import { createCodex } from './game/codex.js';
import { buildRegion } from './engine/region.js';
// Every region file is a map (content/regions/*.json → buildRegion).
const REGIONS = Object.fromEntries(Object.values(import.meta.glob('./content/regions/*.json', { eager: true, import: 'default' })).map(d => [d.id, d]));
import { sweepPlates, hideAllPlates, coreOf } from './content/actors/enemyCore.js';
import { scale as hitStopScale } from './engine/hitstop.js';
import { umbralTwin } from './engine/umbralTwin.js';
import { createStreamWorld } from './engine/stream.js';
import { createEldoriaWorld } from './content/world/eldoria.js';
import { STORY } from './content/world/bands.js';
import { createNythoriaWorld, NYTHORIA_GATES } from './content/world/nythoria.js';
import './game/theme.js';   // one look for every menu and panel
import { updateEnemyMagic, debugMagic } from './content/actors/enemyMagic3d.js';
import { createCampfire, STATION_PROMPT } from './game/campfire.js';
import { createStables } from './game/stables.js';
import { createCart, buildCart } from './game/cart.js';
import { createRoadfolk } from './game/roadfolk.js';
import { createUnderwater } from './game/underwater.js';
import { createBoatmen } from './game/boatmen.js';
import { horses as HORSES } from '@rules';
import { createBountyBoard } from './game/bounty.js';
import { createBook } from './game/book.js';
import { createHands } from './game/hands.js';
import { createCitadelLibrary, createForbiddenArchive } from './content/citadelLibrary.js';
import { buildDungeon } from './engine/dungeon.js';
import { DUNGEONS } from './content/dungeons.js';
import { createAiming } from './game/aiming.js';
import { createPause } from './game/pause.js';
import { createChests } from './game/chest.js';
import { createCharacter } from './content/models/character.js';
import eldrinCast from './content/cast/eldrin.json';
import seraphinaCast from './content/cast/seraphina.json';
import anyaCast from './content/cast/anya.json';
import { setPlatesVisible } from './content/actors/enemyCore.js';
import { createTitle } from './game/title.js';
import { ELDRIN as ELDRIN_V, toWorld as vToWorld } from './content/eldrinVale.js';
import { hasSave } from './game/save.js';
import { createOutdoor } from './content/glade.js';
import { createTower } from './content/eldrinTower.js';
import { createThaloria, INTERIOR_IDS } from './content/thaloria.js';
import { createEastRoad, EAST_ROAD_GATES } from './content/eastRoad.js';
import { createMountain } from './content/mountain.js';
import { createSanctuary, registerSanctuaryQuests } from './content/sanctuary.js';
import { createChapters, registerChapterQuests } from './content/chapters.js';
import { createPrologue, registerPrologueQuests } from './content/prologue.js';
import { createGladeDays, registerGladeDays } from './content/gladeDays.js';
import { createYouth, registerYouth } from './content/youth.js';
import { createYouthRoom, createYouthClass } from './content/youthRooms.js';
import { createCinema } from './game/cinema.js';
import { createHighRoadStory, titleViewUnlocked, viewShot } from './game/highRoadStory.js';
import { VIEW as ROAD_VIEW } from './content/world/highRoad.js';
import { createTalkStage } from './game/talkStage.js';
import { WX, stepWX } from './engine/weatherNow.js';
import { AIR } from './engine/sceneAir.js';
import { createComfort } from './game/comfort.js';
import { createCompanions } from './game/companions.js';
import taviCast from './content/cast/tavi.json';
import eliraCast from './content/cast/elira.json';
import sorelCast from './content/cast/sorel.json';
let roadStory = null, cinema = null, days = null;
import { createVision } from './content/vision.js';
import { populate, populateSteps, outdoors } from './content/actors/animals.js';
import { dailyRng } from './content/actors/beast.js';
// Animals per map (amo ENEMY_TYPES): [type, count, near (landmark or point), radius].
const ANIMALS = {
    // (2026-12-27: each where it lives, no longer anywhere: rabbits by the garden's fence, crows in the yard, boars under the south-west oaks, the foxes between the two woods)
    outdoor: [['rabbit', 3, { x: -54, z: -10 }, 8], ['rabbit', 2, { x: 14, z: 24 }, 9], ['forest_fox', 2, { x: -38, z: 34 }, 12], ['crow', 4, 'The Farmyard', 7], ['feral_boar', 2, { x: -58, z: 36 }, 10], ['squirrel', 3, { x: -30, z: 8 }, 12], ['chipmunk', 3, { x: 34, z: -52 }, 12], ['snake', 1, { x: 64, z: -44 }, 10], ['chicken', 4, 'Henhouse', 1.9, true], ['cow', 1, 'Henhouse', 1.9, true]],   // (Eldrin's hens and cow, 2026-11-28)
    thaloria: [['chicken', 6, 'Thaloria Market', 9], ['pig', 2, 'Thaloria Market', 10], ['crow', 3], ['dog', 2, 'Thaloria Market', 14], ['rat', 4]],
    east_road: [['rabbit', 4], ['forest_fox', 2], ['crow', 5], ['feral_boar', 3], ['black_bear', 1], ['cow', 3, 'The Shepherd\'s Lean-to', 14], ['sheep', 4, 'The Shepherd\'s Lean-to', 14], ['dog', 1, 'The Shepherd\'s Lean-to', 10], ['snake', 1]],   // (the shepherd's dog)
    summit_of_despair: [['crow', 3], ['goat', 3]],
    sylvan_sanctuary: [['rabbit', 5], ['forest_fox', 2], ['squirrel', 2], ['chipmunk', 2]],
    whisper_wood: [['forest_fox', 2], ['rabbit', 3], ['grizzly_bear', 1], ['crow', 4], ['squirrel', 3], ['chipmunk', 2], ['snake', 2]],
    lake_aethera: [['crocodile', 2]],   // (2026-11-27: on the lake's shores)
};
import { createInterior } from './content/interior.js';
import { TOWN_INTERIORS } from './content/townInteriors.js';
import THALORIA_DOORS from '../../../packages/rules/src/data/maps/interiors/doors.json';
import * as OUT from './game/outsider.js';
import { createSight } from './game/sight.js';
import { createScent } from './game/scent.js';
import { createCrossing } from './game/crossing.js';
function* beastRoots(map) { if (horse?.model) yield horse.model.root; for (const h of map.hittables ?? []) yield h.root; }   // (engine/softBeasts.js)
// amo's Thaloria interiors, each built on first entry; inner doors (the inn's cellar) lead on and back.
const INTERIORS = Object.fromEntries(Object.entries(import.meta.glob(['../../../packages/rules/src/data/maps/interiors/thaloria_*.js', '../../../packages/rules/src/data/maps/interiors/east_road_cave.js'], { eager: true, import: 'MAP' }))
    .map(([path, def]) => [path.split('/').pop().replace('.js', ''), def]));
const parentOf = {};
// the open world's towns' rooms (2026-12-02, TODO §10): each building with an interior in its region file (content/townInteriors.js)
for (const [id, t] of Object.entries(TOWN_INTERIORS)) { INTERIORS[id] = t.def; parentOf[id] = { map: t.region, spawn: `door:${id}` }; }
for (const d of THALORIA_DOORS.thaloria ?? []) if (INTERIORS[d.interior]) { INTERIOR_IDS.add(d.interior); parentOf[d.interior] = { map: 'thaloria', spawn: `door:${d.interior}` }; }
for (const d of THALORIA_DOORS.east_road ?? []) if (INTERIORS[d.interior]) parentOf[d.interior] = { map: 'east_road', spawn: `door:${d.interior}` };   // the Hollow
for (const [id, def] of Object.entries(INTERIORS)) for (const d of def.spawns?.doors ?? []) if (INTERIORS[d.interior]) parentOf[d.interior] = { map: id, spawn: `door:${d.interior}` };
const interiorBuilders = Object.fromEntries(Object.keys(parentOf).map(id => [id, () => createInterior({
    id, def: INTERIORS[id], exitTo: parentOf[id],
    innerDoors: Object.fromEntries((INTERIORS[id].spawns?.doors ?? []).filter(d => parentOf[d.interior]).map(d => [d.interior, d.interior])),
})]));

// God mode (testing) knows every spell at its top tier — the castable ones, the passives (Stone Skin) and the end powers
// (Aether Drift) alike; turning it off forgets the ones it lent.
let hudRef = null;
let utilBtn = null;   /* the class slot (touch), labelled with its spell */   /* the HUD, for items defined before it exists (the Drift-Codex) */
const GOD_SPELLS = Object.keys(spellsAll.SPELLS).filter(id => !id.startsWith('kill_') && !id.startsWith('take_'));
function godSpells() {
    const CASTABLE = GOD_SPELLS;   /* (2026-12-06, the user: "make sure every magics are available in god mode") */
    const lent = stats.flags.godSpells ?? [];
    if (settings.god && lent.length) {   // already on: lend what is still missing (new castable spells, an old save's shorter list)
        for (const id of CASTABLE) if (!(stats.spells[id] > 0)) { stats.spells[id] = 3; lent.push(id); }
        for (const id of CASTABLE) if (stats.spells[id] < 3) { (stats.flags.godTiers ??= {})[id] ??= stats.spells[id]; stats.spells[id] = 3; }
    } else if (settings.god) {
        stats.flags.godSpells = CASTABLE.filter(id => !(stats.spells[id] > 0));
        for (const id of stats.flags.godSpells) stats.spells[id] = 3;
        stats.flags.godTiers = {};   // spells you know below Master: raised while god mode lasts
        for (const id of CASTABLE) if (stats.spells[id] < 3) { stats.flags.godTiers[id] = stats.spells[id]; stats.spells[id] = 3; }
        stats.flags.godSkills = Object.fromEntries(Object.values(stats.skills).map(k => [k.id, k.level]));   // skills too, at their top level
        for (const k of Object.values(stats.skills)) k.level = k.maxLevel;
        if (!stats.flags.godSpells.length) stats.flags.godSpells = ['_'];
    } else if (!settings.god && lent.length) {
        for (const id of lent) if (id !== '_') stats.spells[id] = 0;
        for (const [id, lv] of Object.entries(stats.flags.godTiers ?? {})) stats.spells[id] = lv;
        stats.flags.godTiers = null;
        for (const [id, lv] of Object.entries(stats.flags.godSkills ?? {})) if (stats.skills[id]) stats.skills[id].level = lv;
        stats.flags.godSkills = null;
        stats.flags.godSpells = [];
        if (!stats.spells[stats.flags.activeSpell]) stats.flags.activeSpell = 'fireball';
    }
}
// ---- 3D-only items and tuning (the 2D game, apps/amo, is archived: never edit it — add here instead) ----
// Eldrin's own staff and coat, as items you can take off (and put back on).
Object.assign(itemRules.ITEMS, {
    eldrin_staff: { id: 'eldrin_staff', name: "Eldrin's Staff", description: 'Ash wood bound in old silver, a pale crystal at its head. The focus he has carried since the tower. +2 INT.',
        color: 0x6a4a2e, icon: 'itm_wand_01', stackable: false, slot: 'weapon', tier: 1, weaponType: 'staff', weaponModel: 'eldrin', rarity: 'uncommon', stats: { intelligence: 2 }, buyPrice: 0, sellPrice: 0,
        onUse: st => st.equipItem('eldrin_staff') },
    eldrin_coat: { id: 'eldrin_coat', name: "Eldrin's Coat", description: 'A long red scholar\'s coat with a high collar and gold trim, over a dark vest. Worn at every desk and on every road.',
        color: 0xa3141f, icon: 'itm_mantua', stackable: false, slot: 'body', tier: 1, rarity: 'uncommon', keepsLook: true, stats: {}, buyPrice: 0, sellPrice: 0,
        onUse: st => st.equipItem('eldrin_coat') },
    // The Wizard's Hat (3D only — the 2D game is archived): sold by the merchant.
    // The Drift-Codex (2026-12-06): the one way to learn Aether Drift (packages/rules spells.js) — given when Vorgos has set
    // his condition (the end of the long road, content/chapters.js), readable from level 45.
    drift_codex: { id: 'drift_codex', name: 'The Drift-Codex', description: 'A thin book of grey vellum that weighs nothing, its pages blank until you stop expecting words. Teaches Aether Drift: to become a drift of light and smoke and go where you look. Anything that hunts by the scent of magic will know where you land.',
        color: 0xb8c8f0, icon: 'itm_book', stackable: false, rarity: 'legendary', buyPrice: 0, sellPrice: 0,
        onUse: st => { const ok = st.learnSpell('aether_drift'); if (ok) hudRef?.banner?.('Aether Drift'); return ok; } },
    wizards_hat: { id: 'wizards_hat', name: "Wizard's Hat", description: 'A tall pointed hat of midnight felt, its brim dusted with faint stars. +2 INT, +1 STA.',
        color: 0x2a2350, hatStyle: 'wizard', icon: 'itm_headgear_01', stackable: false, slot: 'head', tier: 2, rarity: 'uncommon',
        stats: { intelligence: 2, stamina: 1 }, buyPrice: 140, sellPrice: 45, onUse: st => st.equipItem('wizards_hat') },
});
// The heroines of A Tapestry of Souls wear their own outfits as real items (taken off and put back like any other).
{   const W = (id, name, description, slot, wear, colors, stats, extra = {}) => ({ id, name, description, color: parseInt(colors.primary.slice(1), 16), icon: extra.icon ?? 'itm_leather_armor', stackable: false, slot, tier: 2, rarity: 'rare', wear, wearColors: colors, stats, buyPrice: 0, sellPrice: 60, ...extra, onUse: st => st.equipItem(id) });
    Object.assign(itemRules.ITEMS, {
        // Seraphina, the Queen of Carnage
        carnage_gown: W('carnage_gown', 'Gown of the Queen of Carnage', 'Navy so dark it is black, worked with silver like frost on iron; it moves like a cloak and turns a blade like mail.', 'body', 'gown', { primary: '#141a30', collar: '#0a0a12', trim: '#a8aab4' }, { stamina: 2, agility: 1 }),
        carnage_skirt: W('carnage_skirt', "Queen's Riding Skirts", 'Long slit skirts over black hose, hemmed in blood-red.', 'legs', 'skirt', { primary: '#10142a', trim: '#6a1a22' }, { agility: 1 }),
        carnage_crown: W('carnage_crown', 'Crown of Thorned Silver', 'A spiked circlet of dark silver set with blood-red stones — the crown of a queen without a throne.', 'head', 'crown', { primary: '#b0b2bc', trim: '#7a1a2a' }, { intelligence: 1, strength: 1 }, { icon: 'itm_headgear_01' }),
        carnage_pauldrons: W('carnage_pauldrons', 'Spiked Pauldrons', 'Black steel shoulders wrought like curling thorns.', 'shoulders', 'steel_pauldrons', { primary: '#1c1a22', trim: '#a8aab4' }, { stamina: 1 }),
        carnage_gauntlets: W('carnage_gauntlets', 'Gauntlets of the Legion', 'Black steel to the elbow, the knuckles ridged.', 'arms', 'gauntlets', { primary: '#2a2832', sleeve: '#141a30' }, { strength: 1 }),
        carnage_boots: W('carnage_boots', 'Black Boots', 'Tall boots of black leather, steel at the toe.', 'feet', 'boots', { primary: '#16141a', dark: '#0c0a10' }, { agility: 1 }),
        carnage_cloak: W('carnage_cloak', 'Cloak of the Resistance', 'A long navy-black cloak lined and hemmed in blood-red.', 'back', 'travelling_cloak', { primary: '#0e1226', trim: '#6a1a22' }, { stamina: 1 }, { wearSlot: 'cape' }),
        carnage_blade: { id: 'carnage_blade', name: "Seraphina's Blade", description: 'A long blade of black steel, its guard a crown of thorns. +2 STR, +1 AGI.', color: 0x2a2832, icon: 'itm_sword_01', stackable: false, slot: 'weapon', tier: 2, weaponType: 'sword', rarity: 'rare', stats: { strength: 2, agility: 1 }, buyPrice: 0, sellPrice: 80, onUse: st => st.equipItem('carnage_blade') },
        // Anya, the Void-Echo
        echo_corset: W('echo_corset', "Scholar's Corset", 'Dark leather laced over a pale linen blouse — an Aurorian scholar\'s, battered by the Underworld.', 'body', 'leather_jerkin', { primary: '#2a1e1a', collar: '#3a2420', trim: '#b89a5a', shirt: '#e8e2d8' }, { intelligence: 2, agility: 1 }),
        echo_skirt: W('echo_skirt', 'Torn Pale Skirts', 'Layers of pale linen, torn ragged at the hem.', 'legs', 'skirt', { primary: '#e2ddd2', trim: '#9a8a6a' }, { agility: 1 }),
        echo_circlet: W('echo_circlet', 'Aurorian Circlet', 'A thin band of gold with a single drop of light at the brow.', 'head', 'circlet', { primary: '#d8b860', trim: '#f0e0a0' }, { intelligence: 2 }, { icon: 'itm_headgear_01' }),
        echo_gloves: W('echo_gloves', 'Long Leather Gloves', 'Fingerless at the tips, for casting.', 'arms', 'gloves', { primary: '#2a1e1a', sleeve: '#2a1e1a' }, { intelligence: 1 }),
        echo_boots: W('echo_boots', 'High Riding Boots', 'Thigh-high boots of dark leather, buckled.', 'feet', 'riding_boots', { primary: '#2a1e18', dark: '#1a1210' }, { agility: 1 }),
        echo_cloak: W('echo_cloak', 'Void-Touched Cloak', 'Violet-black, its edges fraying into something like smoke.', 'back', 'travelling_cloak', { primary: '#22142e', trim: '#6a4a9a' }, { intelligence: 1 }, { wearSlot: 'cape' }),
        echo_wand: { id: 'echo_wand', name: 'Wand of Aurorian Light', description: 'Pale wood capped in gold; a mote of starlight hangs at its tip. +2 INT.', color: 0xd8b860, icon: 'itm_wand_01', stackable: false, slot: 'weapon', tier: 2, weaponType: 'wand', rarity: 'rare', stats: { intelligence: 2 }, buyPrice: 0, sellPrice: 80, onUse: st => st.equipItem('echo_wand') },
    });
}
const HEROINE_OUTFITS = { seraphina: ['carnage_gown', 'carnage_skirt', 'carnage_crown', 'carnage_pauldrons', 'carnage_gauntlets', 'carnage_boots', 'carnage_cloak', 'carnage_blade'],
    anya: ['echo_corset', 'echo_skirt', 'echo_circlet', 'echo_gloves', 'echo_boots', 'echo_cloak', 'echo_wand'] };
{ const i = itemRules.MERCHANT_CATALOG.findIndex(e => e.id === 'scholars_cowl'); itemRules.MERCHANT_CATALOG.splice(i + 1, 0, { id: 'wizards_hat', price: 140, currency: 'gold' }); }
movementRules.MOVE.SPRINT_DRAIN_PER_S = 7;                              // amo: 20 → ~14 s of sprint instead of 5
const SPELL_TUNING = { rangeMult: 3, speedMult: 1.6, radiusMult: 2 };   // 2D screen distances feel short in 3D

const params = new URLSearchParams(location.search);
const hadSave = hasSave();
if (params.get('new') === '1') deleteSave(activeSlot(), { keepEntry: true });   // a new journey in this save: clear it, keep it in the list
const SHOW_TITLE = params.get('play') !== '1' && params.get('new') !== '1';

// ---------- engine ----------
const quality = pickQuality();
if (!/[?&]nomatte/.test(location.search)) installMatte();   /* (matte standard materials drawn as Lambert: engine/matte.js; ?nomatte to compare) */
installLook(); look.lite = quality.name === 'low';   /* (the refined look's shader pieces, before any shader is made: engine/look.js) */
const { renderer, camera } = createRenderer(quality);
const cam = createOrbitCamera(camera);
const input = createInput({ canvas: renderer.domElement, cam });
createTouchControls({ input, cam });
const gameMenu = createGameMenu({ input });   /* (the MENU sheet: touch MENU, the gamepad's Start) */
{   /* the MENU button with a mouse too (2026-12-07, the user): left of the minimap, the same sheet as the phone's */
    const st = document.createElement('style');
    st.textContent = `#pcmenu { position: fixed; right: 200px; top: 84px; width: 58px; height: 58px; border-radius: 14px; z-index: 6; display: grid; place-items: center; cursor: pointer; user-select: none;
  font: 15px 'IM Fell English', Georgia, serif; letter-spacing: .06em; color: #f3e2b8; background: radial-gradient(circle at 40% 30%, #3a2a1a, #1a120c 75%); border: 2px solid #c9a45a; box-shadow: 0 0 0 2px #2a1a0c, 0 3px 10px #000a; }
#pcmenu:hover { border-color: #f3d88b; color: #fff4d0; }
body.touch-mode #pcmenu, body.title-on #pcmenu, body:not(.booted) #pcmenu, body.modal-open #pcmenu { display: none; }`;
    document.head.append(st);
    const b = document.createElement('div'); b.id = 'pcmenu'; b.textContent = 'MENU'; b.title = 'Menu';
    b.addEventListener('click', e => { e.stopPropagation(); gameMenu.toggle(); });
    document.body.append(b);
}
utilBtn = document.querySelector('#touch .blink');
const perf = createPerf(renderer, quality);
perf.extra = () => { const s = world.current?.streamStats?.(); return s ? `tiles ${s.tiles}${s.queue ? ' (+' + s.queue + ')' : ''} · build ${s.lastMs} ms` : ''; };
const hud = createHud();
hudRef = hud;

// ---------- the hero: an amo character sheet ----------
const stats = PS.playerStats;   // amo's shared character sheet (amo's questManager works on it)
stats.attributes.agility = 10;
stats.attributes.intelligence = 12;
stats.maxMana = 10 + stats.attributes.intelligence * 8;   // amo's formula, re-derived after setting INT
stats.mana = stats.maxMana;
stats.vigor = stats.maxVigor;
stats.learnSpell('fireball');
const savedAt = loadGame(stats);
if (!stats.flags?.hpPerLevel) { (stats.flags ??= {}).hpPerLevel = true; const add = 6 * Math.max(0, (stats.level ?? 1) - 1); stats.maxHealth += add; stats.health = Math.min(stats.maxHealth, (stats.health ?? 0) + add); }   // older saves: the health per level they earned (PlayerStats.HEALTH_PER_LEVEL)
// Who you play: the campaign plays Eldrin (lore cast); "your own hero" comes from the Forge's creator
// (forge.html?mode=create) and is kept in the save (stats.flags.hero: name, class, look).
if (params.get('hero') === 'new') {
    try { const h = JSON.parse(localStorage.getItem('amo3d.newHero')); if (h?.look) (stats.flags ??= {}).hero = h; } catch { /* none */ }
}
if (params.get('new') === '1' && params.get('story') === 'youth') (stats.flags ??= {}).story = 'youth';   /* (Eldrin's Campaign, content/youth.js) */
const heroDef = stats.flags?.hero ?? null;
OUT.setHero(heroDef);   // an Outlander on the other world (game/outsider.js)
// ---- a hero of your own (the creator): a newcomer to Thaloria, not Eldrin ----
// Wakes at the inn; a letter grants them the empty fine house on the guild road (thaloria_house_noble_c,
// where no resident lives) — their home and respawn point. Eldrin's Tower is barred to them, Eldrin
// finds their house locked, and Malphas cannot be beaten yet. Eldrin's story quests do not start.
const CUSTOM = !!heroDef, YOUTH = !CUSTOM && stats.flags?.story === 'youth', PROPHECY = !CUSTOM && !YOUTH;   /* (whose story runs: a hero's own, Eldrin's Campaign, Eldoria's Prophecy) */
const PLAYER_HOME = 'thaloria_house_noble_c';
function lockDoors(map, id) {
    for (const t of map.triggers ?? []) {
        if (t.requires) {   // a way that opens with the story (a flag), or in god mode
            t._to ??= t.to; t._label ??= t.label;
            const open = settings.god || !!stats.flags?.[t.requires];
            t.to = open ? t._to : null; t.label = open ? t._label : (t.lockedLabel ?? `${t._label} — not yet`);
        }
        if (t.to === 'tower' || t._was === 'tower') {
            if (CUSTOM) { t._was = 'tower'; t.to = null; t.label = "Eldrin's Tower — the door is barred"; }
            else if (YOUTH) { t._was = 'tower'; t.to = null; t.label = 'A tower — nobody answers'; }
        }
        if (t.to === PLAYER_HOME || t._was === PLAYER_HOME) {
            t._was = PLAYER_HOME;
            if (CUSTOM && stats.flags.newcomer) {
                t.to = PLAYER_HOME; t.label = 'Your house';
                const lm = map.mapInfo?.landmarks;   // on the map and minimap too
                if (lm && !lm.some(l => l.name === 'Your house')) { lm.push({ name: 'Your house', x: t.x, z: t.z, icon: 'tower', always: true }); map._mapArtStale = true; }
            }
            else { t.to = null; t.label = CUSTOM ? 'A fine house — the door is locked (for now)' : 'A fine house — locked'; }
        }
    }
}
stats.setTalents(heroDef ? talentRules.talentsFor(null, heroDef.classId) : talentRules.talentsFor('eldrin'));   // amo talents: the class, or Eldrin's own
const HERO_NAME = heroDef?.name || eldrinCast.name;
// A new hero starts with their class's kit (amo giveStartKit): the cheapest weapon of the first gifted
// weapon type, a shield if gifted with shields (amo adds the archer kit); only magic classes keep the fireball.
if (params.get('hero') === 'new' && heroDef) {
    const T = talentRules.CLASSES[heroDef.classId]?.talents ?? {};
    const gifted = Object.keys(T).filter(k => T[k] === 'gifted');
    const cheapest = type => Object.values(itemRules.ITEMS)
        .filter(d => d.slot === 'weapon' && weaponRules.typeOf(d) === type)
        .sort((a, b) => (a.tier ?? 1) - (b.tier ?? 1) || (a.buyPrice ?? 0) - (b.buyPrice ?? 0))[0];
    let mainType = gifted.find(t => !['shield', 'fists', 'elemental', 'light', 'dark'].includes(t) && cheapest(t));
    let main = mainType && cheapest(mainType);
    let off = gifted.includes('shield') && weaponRules.WEAPON_TYPES[mainType]?.hands === 1 ? cheapest('shield') : null;
    // What the hero holds in the Forge (look.parts.right / .left, ids from look.js HANDHELD) is what they start with:
    // the weapon hand (the right first, a left-hander's left otherwise) becomes the main hand; the other hand's
    // shield, torch or one-handed weapon the off hand. Nothing held in the Forge: the class kit above.
    const forgeItem = hid => hid === 'claymore' || hid === 'greatsword' ? itemRules.ITEMS.claymore : hid === 'torch' ? itemRules.ITEMS.torch
        : hid === 'halberd' ? cheapest('spear') : weaponRules.WEAPON_TYPES[hid] && hid !== 'fists' ? cheapest(hid) : null;   // no halberd item: the spear
    const held = [heroDef.look?.parts?.right?.id, heroDef.look?.parts?.left?.id].map(forgeItem);
    const isOff = d => d && (d.slot === 'offHand' || weaponRules.typeOf(d) === 'shield');
    const mi = held.findIndex(d => d && !isOff(d));
    if (mi >= 0 || held.some(isOff)) {
        if (mi >= 0) { main = held[mi]; mainType = weaponRules.typeOf(main); }
        const other = held[mi >= 0 ? 1 - mi : held.findIndex(isOff)];
        off = weaponRules.WEAPON_TYPES[mainType]?.hands === 2 ? null
            : isOff(other) || (other && weaponRules.WEAPON_TYPES[weaponRules.typeOf(other)]?.hands === 1) ? other : null;
    }
    if (!gifted.some(g => ['wand', 'staff', 'elemental', 'light', 'dark'].includes(g))) stats.spells.fireball = 0;
    if (HEROINE_OUTFITS[heroDef.id]) { for (const id of HEROINE_OUTFITS[heroDef.id]) { stats.addItem(id, 1); stats.equipItem(id); } }   // a heroine: her own clothes and weapon
    else stats.giveStartKit({ weapon: main?.id, offHand: off?.id });   // archers also get amo's archer kit from this
}
const loot = createLoot({ stats, hud, onPickup: id => { quests?.onPickup(id); net.shareProgress('pickup', id); } });   /* (online: the party near counts it too) */
const sheet = createSheet({ stats, name: HERO_NAME });
const hotbar = createHotbar({ stats, hud });
const inventory = createInventory({
    stats, hud, hotbar,
    onDrop: id => {   // a dropped item lands in front of Eldrin as a pickup
        const p = player.state;
        loot.drop([{ id, chance: 1 }], p.pos.clone().set(p.pos.x + Math.sin(p.facing) * 1.8, p.pos.y, p.pos.z + Math.cos(p.facing) * 1.8));
    },
});

// The hero's body is rebuilt when what they wear changes (game/wardrobe.js); `hero` always points at it.
const BASE_LOOK = heroDef?.look ?? eldrinCast.look;   // the campaign plays the lore cast
// A werewolf hero (Forge race) can take the wolf form: V / R3 / the WOLF button (stats.flags.wolfForm).
const WEREWOLF = BASE_LOOK?.body?.race === 'werewolf';
const heroLook = () => wornLook(BASE_LOOK, { ...stats.equipment, _wolf: WEREWOLF && !!stats.flags?.wolfForm }, {});
let model = createCharacter(heroLook());
const hero = {
    get root() { return model.root; },
    update: (...a) => model.update(...a),
    crystalWorld: (v, hand) => model.crystalWorld(v, hand),
    bladeWorld: (h, a, b) => model.bladeWorld(h, a, b),
    setWeapons: (a, b) => model.setWeapons(a, b),
    get mainType() { return model.mainType; },
};
const teleport = createTeleport({ hero, player: { get state() { return player.state; } }, sfx });
function dressHero() {
    const old = model;
    model = createCharacter(heroLook());
    model.root.rotation.order = 'YXZ';
    model.root.position.copy(old.root.position);
    model.root.rotation.copy(old.root.rotation);
    model.root.visible = old.root.visible;
    old.root.parent?.add(model.root);
    old.root.parent?.remove(old.root);
}
const fireballs = createFireballs({
    PX, tuning: SPELL_TUNING,
    dmgMult: () => (1 + (stats.skills?.arcane_mastery?.level ?? 0) * 0.10) * (player?.buffMult?.('spellMult') ?? 1),   // amo Arcane Mastery: +10% spell damage a level; Overload ×1.4
    // amo: a spell's hit grows the feel for its element (hitGain); the element's level lifts its spells' tiers.
    onSpellHit: (sp, h) => { if (h.kind === 'deer' || !sp.element) return; stats.gainElementPoints(sp.element, masteryRules.hitGain(!h.alive, h.level ?? 1, stats.level)); },
    onHeal: n => { stats.health = Math.min(stats.maxHealth, stats.health + n); hud.floater(player.state.pos.clone().setY(player.state.pos.y + 2.2), `+${n}`, '#7ae07a'); },
    onDamage: (pos, dmg, killed, burning, text = null) => hud.floater(pos, text ?? `${dmg}${burning ? ' 🔥' : ''}${killed ? ' ✝' : ''}`, text ? '#d8c8ff' : killed ? '#ffd27a' : '#ff8a4a'),
    onShake: a => cam.kick(a),
});

// ---------- maps ----------
let lastLevel = '';
const world = createMapManager({
    builders: {
        outdoor: () => createOutdoor({ quality }), tower: createTower, thaloria: () => createThaloria({ quality }),
        ...interiorBuilders,
        east_road: () => createEastRoad({ quality }),
        the_summit: () => createMountain({ quality }),
        sylvan_sanctuary: () => createSanctuary({ quality }),
        citadel_library: () => createCitadelLibrary(),
        youth_room: () => createYouthRoom(), youth_class: () => createYouthClass(),   /* (Eldrin's Campaign) */
        forbidden_archive: () => createForbiddenArchive(),
        ...Object.fromEntries(Object.keys(DUNGEONS).map(id => [id, () => buildDungeon(DUNGEONS[id])])),
        vision: () => createVision(),   // chapter 2: what the storm shows Eldrin
        eldoria: () => createEldoriaWorld({ quality }),   // the open world, stage W2 (in progress: the land of Thaloria's corner)
        nythoria: () => createNythoriaWorld({ quality }),   // the shadow world, through the Obsidian Gate (docs/3d/WORLD_PLAN.md)
        ...Object.fromEntries(Object.keys(REGIONS).filter(id => !REGIONS[id].builder).map(id => [id, () => buildRegion(REGIONS[id], { quality })])),   // regions with a builder (the Sanctuary) keep their own code
    },
    fade: hud.ui.fade, fadeText: hud.ui.fadeText,
    // (2026-11-27) the black holds until the destination is ready: nothing left to stream in round you, the shaders compiled
    ready: m => { const s = m.streamStats?.(); return !s || s.queue === 0; },
    warm: m => renderer.compileAsync?.(m.scene, camera),
    // The open world: Thaloria's corner (the glade, the city, the East Road, the mountain, the Sanctuary) is one land now;
    // every way into one of those places — a door, a stair, a gate, a cairn, an old save — arrives in the open world at
    // that place's own arrival point (or the saved spot, moved into world coordinates). Their old standalone maps retire.
    redirect(id, sp, from, at) {
        if (id === 'eldoria' && typeof sp === 'string' && sp.includes(':')) { if (YOUTH) days?.doors?.(world.maps.eldoria ??= createEldoriaWorld({ quality })); world.maps.eldoria?.ensureStamp?.(sp.split(':')[0]); return null; }   // arriving at a place not built yet: build it first
        if (!OPEN_WORLD_IDS.has(id)) return null;
        const ow = (world.maps.eldoria ??= createEldoriaWorld({ quality }));
        const st = ow.ensureStamp(id);   // (built now if it was waiting for you to come near)
        if (!st) return null;
        if (at && !st.overlay) return { id: 'eldoria', at: { ...at, x: at.x + st.ox, z: at.z + st.oz, y: undefined } };   /* (an overlay place — the Summit's pass — is not the old map: its old positions mean nothing there; its start) */
        days?.doors?.(ow);
        const key = `${id}:${sp}`;
        return { id: 'eldoria', spawn: ow.spawns[key] ? key : `${id}:start` };
    },
    onLeave(from, to) { if (to !== from) leaveMount(); },   /* (a door or a journey: the horse or the boat stays behind) */
    onEnter(map, id, sp) {
        OUT.setWorld(id); crossing?.arrived(id);
        if (OUT.isOutsider() && !stats.flags?.[`outlander_${id}`]) {   // the first arrival on the other world
            (stats.flags ??= {})[`outlander_${id}`] = true; stats.flags.outlander = true;
            setTimeout(() => hud.banner(id === 'nythoria' ? 'Outlander — the eclipse does not know you' : 'Outlander — Eldoria\'s sun is harsh on you'), 1500);
        }
        if (!map._animals && ANIMALS[id]) { map._animals = true; populate(map, map.scene, ANIMALS[id], dailyRng); }
        if (!map._animals && map.stamps) {   // the open world: each stamped place's animals, in its own frame (engine/stream.js)
            map._animals = true;
            for (const st of map.stamps) if (st.built && ANIMALS[st.id]) populate(st.map, st.group, ANIMALS[st.id], dailyRng);
            map.refreshLife?.();
            map.warmOne = o => { const n = renderer.info.programs?.length ?? 0; renderer.compile(o, camera, map.scene); return (renderer.info.programs?.length ?? 0) - n; };   // (one piece's shader, compiled now: engine/stream.js spreads a place's over its build steps)
            map.warmStamp = g => {   // (hidden pieces too — small props, far trees, gear: three compiles only what is visible, and those compiled on their first draw, a hitch each; 2026-12-10)
                const hid = []; g.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true; } });
                try { return renderer.compileAsync?.(g, camera, map.scene); } finally { for (const o of hid) o.visible = false; }
            };   // a place built as you come near: compiled off the frame before it shows (engine/stream.js)
            map.onStampBuiltSteps = function* (st) { if (ANIMALS[st.id]) { yield* populateSteps(st.map, st.group, ANIMALS[st.id], dailyRng); map.refreshLife(); } if (world.current === map) gathering?.setMap(map); };   // (the same, an animal a step: engine/stream.js)
            map.onStampUnloaded = () => { if (world.current === map) gathering?.setMap(map); };   /* (a far place unloaded: its gather spots went with it — engine/stream.js) */
            map.onStampBuilt = st => { if (ANIMALS[st.id]) { populate(st.map, st.group, ANIMALS[st.id], dailyRng); map.refreshLife(); } if (world.current === map) gathering?.setMap(map); };   // (its gather spots too)   // a place built as you come near: its animals too
        }
        player.place(sp);
        fireballs.setScene(map.scene);
        map.scene.add(torchLight);   // always there (a light count that never changes: no shader rebuilds), lit only by a torch
        aiming?.setScene(map.scene);
        loot.clear();
        loot.setScene(map.scene);
        archery?.setScene(map.scene);
        gathering?.setMap(map);
        mapView?.setMap(map, id);
        Object.assign(cam, { yaw: sp.camYaw ?? (sp.facing ?? 0) + Math.PI, pitch: map.camera.pitch, dist: map.camera.dist, maxDist: map.camera.maxDist });
        cam.snapTo(player.state.pos);
        for (const m of Object.values(world.maps)) { m.shadows?.setVisible(m === map); m.town?.setVisible(m === map); }
        setPlatesVisible(true);
        hideAllPlates();
        lastLevel = map.levelName?.(player.state.pos.y) ?? '';
        codex?.visited(id, map.name);
        placeStory(id);
        if (map.stamps) map.onPlace = (pid, name, st) => { placeStory(pid); hud.banner(name); codex?.visited(pid, name); if (PROPHECY) chapters?.enter(st.map, pid, { off: st.off }); };   // the open world: a place walked into (and its chapter scene, in its frame)
        lockDoors(map, id);
        if (YOUTH) days?.enter(map, id);
        if (PROPHECY) prologue?.enter(map, id);   // chapters 1–2 and the threads between 3–6
        if (PROPHECY) chapters?.enter(map, id);   // Eldoria's Prophecy, chapters 6–12: the story's scenes on this map
        if (CUSTOM && id === 'thaloria_inn' && !stats.flags.newcomer) newcomerMorning();
        hud.banner(lastLevel ? `${map.name} — ${lastLevel}` : map.name);
        save();
    },
});
// Entering a place starts its part of the story (a map loaded, or — in the open world — the place walked into).
function placeStory(id) {
    if (!PROPHECY) return;   // Eldrin's story — a hero of your own is not part of it
    // amo: entering Thaloria starts Act I's main quest, Odyssey's Dawn.
    if (id === 'thaloria' && !stats.questLog?.main_odysseys_dawn && !stats.questLog?.main_read_the_erasure) quests.start('main_odysseys_dawn');   // (old saves; a new campaign reaches it through chapters 1–3, content/prologue.js)
    // The mountain: Malphas haunts the pass ahead (amo's Act II main quest).
    if (id === 'the_summit' && !stats.questLog?.main_whisperer_of_doubt) quests.start('main_whisperer_of_doubt');
    // The Sanctuary: the Elemental's trial (Song 5).
    if (id === 'sylvan_sanctuary' && !stats.questLog?.main_elementals_trial) quests.start('main_elementals_trial');
}
// A conversation's camera and its two bodies: game/talkStage.js (2026-12-29). cine: the talk going on.
let cine = null, talkStage = null, talkAsked = false;
// Eldrin's horse (Phase 13, first pass): it waits where you left it (stats.flags.horse, in the open world); G beside it to
// ride (2.4× as fast, not in deep water), G again to get down. The open world only.
import('./content/models/horse.js').then(({ buildHorse, buildBoat, buildSailboat, SADDLE_Y }) => { horse.build = buildHorse; horse.buildBoat = buildBoat; horse.buildSailboat = buildSailboat; horse.model = buildHorse(horseLook()); horse.saddle = SADDLE_Y; boat.model = buildBoat(); sailboat.model = buildSailboat(); gladeBoat.model = buildBoat(); hiredBoat.model = buildBoat(); });
let outdoorsT = 0;
const horse = { model: null, saddle: 1.15, station: null, scene: null, build: null };
// (0.68 H1) the horse you ride: Eldrin's bay or one bought at a stable — its coat on the model, its speed in the saddle
const horseLook = () => { const C = HORSES.COATS[stables?.active()?.coat ?? 'bay'] ?? HORSES.COATS.bay; return { coat: C.coat, mane: C.mane }; };
function setHorseLook() {
    if (!horse.build) return; const old = horse.model; horse.model = horse.build(horseLook());
    if (old) { horse.model.root.position.copy(old.root.position); horse.model.root.rotation.y = old.root.rotation.y; old.root.parent?.remove(old.root); old.root.traverse(o => o.geometry?.dispose?.()); }
    horse.scene = null; if (horse.station) horse.station.pos = horse.model.root.position;
}
function callHorse(at) {   // (a stable brings your horse round to its paddock)
    if (cart?.hitched && at.gate) { at = at.gate; cart.placeBehind(at); if (horse.model) horse.model.root.rotation.y = at.facing; }   /* (with its cart: outside the gate) */
    horse.coming = false;
    if (player.state.mounted && !player.state.mounted.kind) { player.state.mounted = null; }
    stats.flags.horse = { x: at.x, z: at.z }; if (horse.model && world.id === 'eldoria') horse.model.root.position.set(at.x, world.current.heightAt(at.x, at.z), at.z); save();
}
let stables = null, cart = null, roadfolk = null, underwater = null, boatmen = null;
// A rowboat on Lake Aethera (Phase 13, boats): G at its side to row (water only — G again at a shore to step off).
const boat = { id: 'boat', model: null, station: null, scene: null, title: 'A rowboat', saddle: 1.35, speed: 1.9 / 0.42, y: -2.05,
    find: m => { const st = m.stamps?.find(s2 => s2.id === 'lake_aethera'); if (!st) return null; for (let a = 0; a < 6.28; a += 0.2) for (let r = 10; r < 120; r += 3) { const x = st.ox + Math.cos(a) * r, z = st.oz + Math.sin(a) * r, h = m.heightAt(x, z); if (h < -2.6 && h > -4) return { x, z }; } return null; } };
// A sailing boat moored at Port Silver: board it at the quay, sail the harbour, the eastern ocean and the islands.
const sailboat = { id: 'sailboat', model: null, station: null, scene: null, title: 'A sailing boat', saddle: 2.1, speed: 4.6 / 0.42, y: -1.95,
    find: m => { const st = m.stamps?.find(s2 => s2.id === 'port_silver'); if (!st) return null; for (let r = 90; r < 220; r += 4) { const x = st.ox + r, z = st.oz + 10, h = m.heightAt(x, z); if (h < -4) return { x, z }; } return null; } };
// Eldrin's rowboat (2026-11-28), tied at the end of his dock on the tower's lake — row out and fish.
const gladeBoat = { id: 'glade_boat', model: null, station: null, scene: null, title: "Eldrin's rowboat", saddle: 1.35, speed: 1.9 / 0.42, y: -2.05,
    yAt: (m, x, z) => (m.waterAt?.(x, z) ?? -2) - 0.05,   // (the lake sits above the world's sea)
    find: m => { const sp = m.spawns?.['outdoor:dock_boat']; return sp ? { x: sp.x, z: sp.z } : null; } };
// (0.68 H6) a rowboat hired from a boatman (game/boatmen.js): on the water by him until you step ashore, then back to him.
const hiredBoat = { id: 'hired_boat', model: null, station: null, scene: null, title: 'A hired rowboat', saddle: 1.35, speed: 1.9 / 0.42, y: -2.05, hired: true,
    yAt: (m, x, z) => (m.waterAt?.(x, z) ?? -2) - 0.05, find: () => null };
function returnHired() { const flags = (stats.flags.vessels ??= {}); delete flags.hired_boat; const m = world.current, i = m.stations.indexOf(hiredBoat.station); if (i >= 0) m.stations.splice(i, 1); hiredBoat.station = null; if (hiredBoat.model) hiredBoat.model.root.visible = false; hud.message('The rowboat drifts back to the boatman'); }
const VESSELS = [boat, sailboat, gladeBoat, hiredBoat];
const vesselY = (v, m, x, z) => v.yAt ? v.yAt(m, x, z) : v.y;
function placeBoat(v = boat) {
    const m = world.current; if (!v.model || world.id !== 'eldoria') return;
    const flags = (stats.flags.vessels ??= {}); if (v.id === 'boat' && stats.flags.boat && !flags.boat) flags.boat = stats.flags.boat;
    if (!flags[v.id]) { const at = v.find(m); if (!at) { v.model.root.visible = false; return; } flags[v.id] = at; }
    v.model.root.visible = true;
    if (v.scene !== m.scene) { v.scene?.remove(v.model.root); m.scene.add(v.model.root); v.scene = m.scene; }
    if (player.state.mounted?.id !== v.id) {
        const at = flags[v.id]; v.model.root.position.set(at.x, vesselY(v, m, at.x, at.z), at.z);
        if (!v.station) { v.station = { mode: 'boat', vessel: v.id, title: v.title, pos: new THREE.Vector3(at.x, v.yAt ? vesselY(v, m, at.x, at.z) + 0.4 : m.groundAt(at.x, at.z), at.z) }; m.stations.push(v.station); }   // (a boat by a dock: boarded from the planks)
    }
}
function placeHorse() {
    const m = world.current; if (!horse.model || world.id !== 'eldoria') return;
    if (!stats.flags.horse) { const pd = m.spawns['outdoor:paddock']; const sp = m.spawns['outdoor:start'] ?? m.spawns.start; stats.flags.horse = pd ? { x: pd.x, z: pd.z } : { x: sp.x + 4, z: sp.z + 3 }; /* (a new game: the horse waits in Eldrin's paddock) */ }
    const at = stats.flags.horse;
    if (horse.scene !== m.scene) { horse.scene?.remove(horse.model.root); m.scene.add(horse.model.root); horse.scene = m.scene; }
    if (!player.state.mounted) {
        horse.model.root.position.set(at.x, m.heightAt(at.x, at.z), at.z);
        if (!horse.station) { horse.station = { mode: 'mount', title: stables?.active()?.name ?? 'Your horse', pos: horse.model.root.position }; m.stations.push(horse.station); }
    }
}
function toggleBoat(on, id = 'boat') {
    const p = player.state, m = world.current, v = VESSELS.find(q => q.id === (on ? id : p.mounted?.id)) ?? boat, flags = (stats.flags.vessels ??= {});
    if (on && !p.mounted) { p.mounted = { kind: 'boat', id: v.id, saddle: v.saddle, speed: v.speed }; const at = flags[v.id]; p.pos.set(at.x, m.groundAt(at.x, at.z), at.z); const i = m.stations.indexOf(v.station); if (i >= 0) m.stations.splice(i, 1); v.station = null; hud.banner(v.id === 'sailboat' ? 'Under sail — G at a shore or a quay to step off' : 'In the boat — G at a shore to step off'); }
    else if (!on && p.mounted?.kind === 'boat') {
        let shore = null; for (let a = 0; a < 6.28 && !shore; a += 0.4) for (let r = 2; r < 9; r += 1) { const x = p.pos.x + Math.cos(a) * r, z = p.pos.z + Math.sin(a) * r; if (m.heightAt(x, z) > -1.4 || m.groundAt(x, z) > (m.waterAt?.(x, z) ?? -2) + 0.2) { shore = { x, z }; break; } /* (land, or a dock's planks) */ }
        if (!shore) { hud.message('Steer to a shore to step off'); return; }
        flags[v.id] = { x: p.pos.x, z: p.pos.z }; p.mounted = null; p.pos.set(shore.x, m.groundAt(shore.x, shore.z), shore.z); placeBoat(v); if (v.hired) returnHired(); save();
    }
}
// Out of the saddle or the boat without a shore (0.68 H0): a door, a journey, a fall — the horse or the boat waits where you were.
function leaveMount() {
    const p = player.state; if (!p.mounted) return;
    if (p.mounted.kind === 'wagon') { roadfolk?.end(); return; }
    if (p.mounted.kind === 'passenger') { p.mounted = null; return; }
    if (p.mounted.kind === 'boat') { const v = VESSELS.find(q => q.id === p.mounted.id) ?? boat; (stats.flags.vessels ??= {})[v.id] = { x: p.pos.x, z: p.pos.z }; p.mounted = null; placeBoat(v); if (v.hired) returnHired(); }
    else { p.mounted = null; stats.flags.horse = { x: p.pos.x, z: p.pos.z }; placeHorse(); }
}
function toggleMount(on) {
    const p = player.state;
    if (!on && p.mounted?.kind === 'boat') return toggleBoat(false);
    if (p.mounted?.kind === 'wagon') return;
    if (on && !p.mounted) { p.mounted = { saddle: horse.saddle, gallop: HORSES.speedOf(stables?.active()), stamina: HORSES.staminaOf(stables?.active()) }; horse.coming = false; const i = world.current.stations.indexOf(horse.station); if (i >= 0) world.current.stations.splice(i, 1); horse.station = null; hud.banner('In the saddle — G to get down'); }
    else if (!on && p.mounted) { p.mounted = null; stats.flags.horse = { x: p.pos.x + Math.cos(p.facing) * 1.6, z: p.pos.z - Math.sin(p.facing) * 1.6 }; placeHorse(); save(); }
}
/* (0.68 H2) the whistle: G with nothing to use, standing still, the horse far — it runs to you; from farther than ~200 m it
   comes in from out of sight behind you */
// The whistle's hint (0.69, the user: "way too much present"): G whistles whenever it can, but the words show only
// when the horse is far (120 m+), for 5 s, at most once in 5 min
const WHISTLE_TEXT = 'G — Whistle for your horse';
let whistleShowUntil = 0, whistleNextAt = 0;
function whistleHint(p) {
    const now = performance.now(), at = stats.flags.horse;
    if (now < whistleShowUntil) return true;
    if (now < whistleNextAt || !at || Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < 120) return false;
    whistleShowUntil = now + 5000; whistleNextAt = now + 300000; return true;
}
function whistleOk() { if (YOUTH) return false; const p = player.state, at = stats.flags.horse; return !!(horse.model && at && world.id === 'eldoria' && !p.mounted && !p.drift && !p.diving && !world.current.swimming?.(p.pos.x, p.pos.z) && !horse.coming && (p.stillT ?? 0) > 1.2 && Math.hypot(at.x - p.pos.x, at.z - p.pos.z) > 25); }
function whistle() {
    const p = player.state, at = stats.flags.horse, m = world.current;
    if (Math.hypot(at.x - p.pos.x, at.z - p.pos.z) > 200) for (const a of [0, 0.6, -0.6, 1.2, -1.2, 3.14]) { const f = p.facing + Math.PI + a, x = p.pos.x + Math.sin(f) * 45, z = p.pos.z + Math.cos(f) * 45; if (!m.swimming?.(x, z)) { at.x = x; at.z = z; break; } }
    horse.coming = true; sfx.whistle?.(); hud.message(`You whistle for ${stables?.active()?.name ?? 'your horse'}`);
}
function horseComing(dt) {
    const p = player.state, at = stats.flags.horse, dx = p.pos.x - at.x, dz = p.pos.z - at.z, d = Math.hypot(dx, dz);
    if (p.mounted || d < 3.5) { horse.coming = false; save(); return 0; }
    const v = d > 12 ? 11 : 4, step = Math.min(d - 3, v * dt);
    at.x += dx / d * step; at.z += dz / d * step; horse.model.root.rotation.y = Math.atan2(dx, dz);
    return v;
}
// Eldrin's horse at home (2026-12-27): by day it grazes before its stable; at dusk, and when it rains or snows, it walks in
// and turns to look out. Left anywhere else, it stays where you left it.
function horseHome(dt) {
    const p = player.state, at = stats.flags.horse, S = world.current.spawns['outdoor:stall'], G = world.current.spawns['outdoor:paddock']; if (!S || !G || p.mounted || cart?.hitched || Math.hypot(at.x - G.x, at.z - G.z) > 8) return 0;
    const to = outdoors.shelter ? S : G, dx = to.x - at.x, dz = to.z - at.z, d = Math.hypot(dx, dz), go = d > 0.25 && Math.hypot(p.pos.x - at.x, p.pos.z - at.z) > 2.6;
    if (!go && (d > 0.25 || to === G)) return 0;
    const want = go ? Math.atan2(dx, dz) : S.facing, r = horse.model.root.rotation, df = ((want - r.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    r.y += Math.sign(df) * Math.min(Math.abs(df), dt * 1.6); if (!go) return Math.abs(df) > 0.05 ? 0.5 : 0;
    if (Math.abs(df) > 0.5) return 0.5;
    at.x += dx / d * Math.min(d, dt * 1.3); at.z += dz / d * Math.min(d, dt * 1.3); return 1.3;
}
function updateHorse(dt) {
    if (outdoorsT-- <= 0) { outdoorsT = 30; const c = clock(); outdoors.shelter = c.hour >= 20 || c.hour < 6 || !/^(clear|cloudy|overcast|fog|mist)/.test(c.weather); }
    if (world.id === 'eldoria') stables?.update(world.current, player.state.pos, dt);
    if (!horse.model) return;
    placeHorse();
    const p = player.state;
    if (p.dead && p.mounted) leaveMount();   /* (fallen from the saddle) */
    if (p.mounted && !p.mounted.kind) { horse.model.root.position.copy(p.pos); horse.model.root.rotation.y = p.facing; if (world.current.swimming?.(p.pos.x, p.pos.z)) toggleMount(false); }
    p.stillT = p.speed > 0.2 ? 0 : (p.stillT ?? 0) + dt;
    if (p.mounted && !p.mounted.kind) p.mounted.cart = !!cart?.hitched;   /* (a cart behind: wide turns, no steep ground, no jumps) */
    const run = horse.coming ? horseComing(dt) : horseHome(dt);
    cart?.update(world.current, dt, world.id === 'eldoria');
    horse.model.update(dt, p.mounted && !p.mounted.kind ? p.speed : run);
    roadfolk?.update(world.current, p.pos, dt, world.id === 'eldoria');
    underwater?.update(world.current, dt, world.id === 'eldoria');
    boatmen?.update(world.current, p.pos, dt, world.id === 'eldoria');
    let trim = null;
    if (p.mounted?.id === 'sailboat') {   /* (0.68 H6) sailing: the boat's speed by its point of sail; the sails trimmed; the vane */
        const wt = windTo(), off = Math.atan2(Math.sin(p.facing - wt), Math.cos(p.facing - wt)), pull = sailPull(off), d = Math.abs(off) * 180 / Math.PI;
        p.mounted.sailK = Math.max(0.12, pull * windK(clock().weather));
        trim = -Math.sign(off || 1) * (0.25 + 1.1 * (1 - Math.min(1, d / 150)));   /* (the sail out to leeward: far out running, close in close-hauled) */
        const rel = (wt - p.facing) * 180 / Math.PI;
        vane.style.display = 'block'; vane.innerHTML = `<div style="font-size:22px;transform:rotate(${(-rel).toFixed(0)}deg)">↑</div>${d < 40 ? 'Running before the wind' : d < 105 ? 'Wind abeam' : d < 138 ? 'Close-hauled' : 'In irons — bear away'}`;
    } else vane.style.display = 'none';
    for (const v of VESSELS) { if (!v.model) continue; placeBoat(v); const mine = p.mounted?.id === v.id; if (mine) { v.model.root.position.set(p.pos.x, vesselY(v, world.current, p.pos.x, p.pos.z), p.pos.z); v.model.root.rotation.y = p.facing; } v.model.update(dt, mine ? p.speed : 0, mine ? trim : null); }
}
/* (0.68 H6) the wind: its direction (where it blows TO) wanders with the clock; a storm blows harder, fog barely.
   A sail's pull by the point of sail: running 0.8, a broad reach 1.05, abeam 1, close-hauled 0.55, in irons (within
   ~40° of where it comes from) next to nothing. */
const windTo = () => { const t = (stats.gameMinutes ?? 0); return 2.2 + Math.sin(t / 700) * 1.6 + Math.sin(t / 233 + 1) * 0.7; };
const windK = w => (/storm|thunder/.test(w ?? '') ? 1.3 : /rain/.test(w ?? '') ? 1.1 : /fog|mist/.test(w ?? '') ? 0.6 : 1);
const SAIL = [[0, 0.8], [45, 1.0], [90, 1.0], [120, 0.85], [135, 0.55], [142, 0.15], [180, 0.12]];
function sailPull(off) { const d = Math.abs(off) * 180 / Math.PI; for (let i = 1; i < SAIL.length; i++) if (d <= SAIL[i][0]) { const [a, va] = SAIL[i - 1], [b, vb] = SAIL[i]; return va + (vb - va) * (d - a) / (b - a); } return 0.12; }
const vane = document.createElement('div'); vane.style.cssText = 'position:fixed;left:50%;top:19%;margin-left:-70px;width:140px;text-align:center;font:600 12px var(--font, serif);color:#e8f4f8;text-shadow:0 1px 2px #000;pointer-events:none;z-index:6;display:none';
document.body.append(vane);
let uwShown = false; const uw = document.createElement('div');
uw.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;background:radial-gradient(ellipse at 50% 40%, #2c8a9855, #0a3a44cc);opacity:0;transition:opacity .4s';
document.body.append(uw);
/* (0.68 H5) deeper is darker; and your breath, a thin bar while you dive */
const uwDark = document.createElement('div'); uwDark.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;background:#02161c;opacity:0';
const breathBar = document.createElement('div'); breathBar.style.cssText = 'position:fixed;left:50%;top:12%;width:160px;height:7px;margin-left:-80px;border-radius:4px;background:#0008;border:1px solid #9fd8e888;pointer-events:none;z-index:6;display:none';
const breathFill = document.createElement('div'); breathFill.style.cssText = 'height:100%;border-radius:3px;background:#9fe0f0;width:100%'; breathBar.append(breathFill);
document.body.append(uwDark, breathBar);
let fpShown = false;   // the camera's first-person view, last applied to the hero's body
let travel = null;
const questHooks = {};
questHooks.dismount = why => { if (!player?.state.mounted || player.state.mounted.kind) return; toggleMount(false); if (why === 'thrown') hud.message('Thrown from the saddle!'); };   /* (0.68 H2: a blow or your own attack puts you down) */
const player = createPlayer({ hooks: questHooks, name: HERO_NAME, stats, hero, cam, world, hud, fireballs, spellTuning: SPELL_TUNING,
    auraFx: sp => fireballs.blastAt(player.state.pos.clone(), sp, 1, 10, [], { cosmetic: true }),
    blinkFx: (from, to) => { sfx.cast(); for (const at of [from, to]) fireballs.blastAt(at.clone(), spellsAll.SPELLS.mana_dart, 1, 10, [], { cosmetic: true, small: true }); } });   // a self spell: its element bursts round the caster

// What Eldrin holds follows his equipment (amo's equip events).
const ITEMS = itemRules.ITEMS;
const handOf = id => id ? { type: id === 'claymore' ? 'claymore' : id === 'torch' ? 'torch' : weaponRules.typeOf(ITEMS[id]) === 'fists' && ITEMS[id]?.slot === 'offHand' ? 'shield' : weaponRules.typeOf(ITEMS[id]), accent: ITEMS[id]?.color, model: ITEMS[id]?.weaponModel ?? null, ...(['legendary', 'unique'].includes(ITEMS[id]?.rarity) ? { glow: ITEMS[id].rarity } : {}) } : null;   // the claymore has its own model (a greatsword in the rules)
// The torch (left hand): a warm flickering light that walks with you. It lives in every scene at zero strength so the
// number of lights never changes when you light it.
const torchLight = new THREE.PointLight(0xffa050, 0, 11, 1.5);
function updateTorch(t) {
    const lit = stats.equipment.offHand === 'torch' && !player.state.dead;
    const p = player.state.pos, f = player.state.facing;
    torchLight.position.set(p.x + Math.sin(f) * 0.3 + Math.cos(f) * 0.35, p.y + 1.7, p.z + Math.cos(f) * 0.3 - Math.sin(f) * 0.35);
    torchLight.intensity = lit ? 9 * (0.85 + Math.sin(t * 13) * 0.08 + Math.sin(t * 29.7) * 0.06) : 0;
}
const showWeapons = () => hero.setWeapons(handOf(stats.equipment.weapon) ?? false, handOf(stats.equipment.offHand));   // false: bare hands
// The campaign's Eldrin starts in his own coat with his staff (new games, and saves from before they were items).
if (!heroDef && !stats.flags?.eldrinKit) {
    (stats.flags ??= {}).eldrinKit = true;
    for (const [slot, id] of [['weapon', 'eldrin_staff'], ['body', 'eldrin_coat']]) {
        if (stats.equipment[slot]) continue;
        stats.addItem?.(id, 1) ?? stats.inventory.push({ id, count: 1 });
        stats.equipItem(id);   // amo's own equip: stats applied, the slot set, the hero re-dressed
    }
}
dressHero(); showWeapons();
stats.onEquipChange(slot => { if (slot !== 'weapon' && slot !== 'offHand') { dressHero(); showWeapons(); } });   /* (0.66: everything worn shows — arms, legs, feet, back, quiver, accessories, not just head and body) */
stats.onEquipChange(showWeapons);
// The class slot (touch: the old BLINK button; H; gamepad): what the Book or the book of Skills put on it
// (stats.flags.utilSpell) — a movement or seeing spell you know (spells.js utility), or one of your class's abilities
// open at your level (data/abilities.js: Charge, Battle Shout… for a warrior like Kael); else the first of them.
function thirdChoices() {
    const sp = Object.values(spellsAll.SPELLS).filter(s => s.utility && stats.spells?.[s.id] > 0).map(s => s.id);
    const ab = abilityData.abilitiesOf(abilityData.heroClass(stats)).filter(a => settings.god || stats.level >= a.level).map(a => a.id);
    return [...ab, ...sp];
}
// One class slot, four favourites (game/classSlot.js — the D-pad's directions on a gamepad, an arch on touch).
const classSlot = createClassSlot({ stats, hud, input, choices: thirdChoices, use: id => id === 'sprint' ? player.toggleSprint() : abilityData.ABILITIES[id] ? skills.useAbility(id) : player.castUtil(id) });
function thirdCurrent() { return classSlot.current(); }
function thirdUse() { return classSlot.useCurrent(); }
const skills = createSkills({ stats, player, hud, cam, world, archery: () => archery });
const archery = createArchery({ stats, player, hud, cam, world, loot });
const throwing = createThrowing({ stats, player, cam, world, hud });
// Working a node: the tool it needs comes out in the right hand (a pickaxe at the ore, the axe at the deadwood, the
// sickle at the reeds, the rod at the water), the hero turns to it and swings, cuts or casts — or kneels to pick by
// hand — then puts it away.
const TOOL_MODEL = { iron_pickaxe: 'pickaxe', steel_pickaxe: 'pickaxe', iron_axe: 'axe', steel_axe: 'axe', sickle: 'sickle', fishing_rod: 'rod' };
const TOOL_MOVE = { pickaxe: ['overhead', 0.75], axe: ['chop', 0.7], sickle: ['reap', 0.7], rod: ['castline', 1.4] };
let toolTimer = null;
function workNode(tool, type, at, hold = 1300, ready = false) {   /* ready: only take the tool out (a timed moment starts) */
    const model = TOOL_MODEL[tool];
    const p = player.state; p.facing = Math.atan2(at.x - p.pos.x, at.z - p.pos.z);
    player.addBuff('shaping', 900);
    if (model) {
        hero.setWeapons({ type: model }, handOf(stats.equipment.offHand));
        const [pose, dur] = TOOL_MOVE[model]; if (!ready) player.playMove(pose, dur, 'R');
        if (model !== 'rod' && !ready) setTimeout(() => { const stone = /mineral|silver|gems|crystal/.test(type); skills.vfx.burst(at.clone().setY(at.y + 0.4), stone ? 0xffe0a0 : 0xc8a070, 14, 2.5); skills.vfx.puff(at, 8, undefined, 0.6); sfx[stone ? 'parry' : 'hit']?.(); }, dur * 520);
        clearTimeout(toolTimer); toolTimer = setTimeout(showWeapons, hold);   /* (fishing: the rod stays out while you wait for a bite) */
    } else player.playMove('kneel', 1.1, 'R');   // kneel and pick (or skin)
}
const gathering = createGathering({ stats, hud, onFull: id => days?.makeRoom(id), onGather: (id, n) => { quests?.onGather(id, n); days?.gathered(id); net.shareProgress('gather', id, n); }, onWork: workNode, onWorkEnd: () => { clearTimeout(toolTimer); toolTimer = setTimeout(showWeapons, 700); } });
const chests = createChests({ stats, hud });
const mapView = createMapView({ stats, hud, quality });
const shop = createShop({ stats, hud, save: () => save() });
const quests = createQuests({ stats, hud });
const findGoal = createGoal({ stats, quests, player: player.state, days: () => days }), hints = createHints({ stats, input, player: player.state, cam, quests, goal: () => mapView.goal() }), goalMote = createGoalMote();   /* (0.71) the first hour: hints and the gold mark */
mapView.goal = () => (settings.goalMark === false ? null : findGoal(world.current, mapView.mapId));
registerSanctuaryQuests(stats);
STORY.hero = () => (!PROPHECY || stats.flags?.campaign_complete ? null : stats.level);   /* (the story's road follows him: bands.js) */
registerPrologueQuests(stats);   // chapters 1–2 (the study, the vision)
registerChapterQuests(stats);   // Eldoria's Prophecy, chapters 6–12   // game quests from the campaign spec, run by amo's quest manager as generated quests
const bountyBoard = createBountyBoard({ stats, hud, save: () => save() });
// Two-hand actions (Options): each hand's action button and the arch that cycles its favourites.
const hands = createHands({ stats, hud, input, isTouch: document.body.classList.contains('touch-mode') });
const comboPlay = createComboPlay({ stats, player, skills, hud, hands });   /* (0.65) a saved combo on a hand, one step per press */
hands.render();   /* (2026-12-06, the user: the old controls showed while a game loaded — the two-hand layout's class is set now, not on the first tick of play) */
// Spell targeting (aiming.js): hold a hand's button with a spell on it, a ring on the ground follows the finger /
// mouse / right stick; let go to cast there. A tap casts at once as before.
const aiming = createAiming({ camera, cam, input, getPlayer: () => player.state, getMap: () => world.current, PX, tuning: SPELL_TUNING });
const touchAt = { L: { x: 0, y: 0 }, R: { x: 0, y: 0 } }, mouseAt = { x: innerWidth / 2, y: innerHeight / 2 };
addEventListener('mousemove', e => { mouseAt.x = e.clientX; mouseAt.y = e.clientY; if (aiming.pending) aiming.move(e.clientX, e.clientY); });
hands.onAct = (side, kind, x, y) => {
    if (kind === 'move') { aiming.move(x, y); return; }
    if (kind === 'down') { touchAt[side] = { x, y }; input.press(`hand${side}:down:touch`); } else input.press(`hand${side}:up`);
};
function handDown(side, how, act) {
    const a = hands.current(side), wt = hands.handType(side);
    if (a === 'hit' && (wt === 'bow' || wt === 'crossbow') && archery.armed()) {   /* (2026-12-13) held: aim the arc; a tap shoots at once */
        const at = how === 'touch' ? touchAt[side] : mouseAt;
        if (aiming.downShot(side, how, at.x, at.y, archery.shotSpec())) return;
    }
    if (a?.startsWith('spell:')) {
        const at = how === 'touch' ? touchAt[side] : mouseAt;
        if (aiming.down(side, a.slice(6), stats.spells?.[a.slice(6)] ?? 1, how, at.x, at.y)) return;   // wait for the release
    }
    handAction(side, act);
}
function handUp(side, act) {
    player.holdHand(side, false);   /* (0.65) a charged hit lands on release */
    if (!aiming.pending || aiming.side !== side) return;
    const shot = aiming.shot, target = aiming.up(side), a = hands.current(side);
    if (shot) { player.endAim(); archery.shoot(target ? { at: target, draw: shot.drawOf(target.held) } : null); return; }   /* (the bow loosed: aimed, or a tap) */
    if (!a?.startsWith('spell:')) return;
    if (dualWandJoin(a.slice(6))) return;
    act.cast = true; act.castSpell = a.slice(6); act.castHand = side; act.castAt = target;   // target null: a tap, cast as usual
}
// A wand in each hand: casting the same spell with the other hand while the first is still taking shape overpowers it (player.overpower)
const dualWandJoin = spellId => hands.handType('L') === 'wand' && hands.handType('R') === 'wand' && player.overpower(spellId);
function handAction(side, act) {
    const t = hands.handType(side), a = hands.current(side);
    if (!t || !a) return;
    if (a === 'hit') {
        if ((t === 'bow' || t === 'crossbow') && archery.armed()) archery.shoot();
        else if (t === 'shield') player.raiseShield();   // raised for a moment: a perfect block if the blow lands at once
        else { act.strike = true; act.strikeType = t; act.strikeHand = side; player.holdHand(side, true); }   /* (0.65) held: it charges */
    } else if (a.startsWith('spell:')) { if (dualWandJoin(a.slice(6))) return; act.cast = true; act.castSpell = a.slice(6); act.castHand = side; }
    else if (a.startsWith('skill:')) skills.useId(a.slice(6), t, side);
    else if (a.startsWith('combo:')) comboPlay.press(side, a.slice(6));
}
let handsTick = 0, lavaTick = 0, shifting = false;
const book = createBook({ stats, hud, save: () => save(), hands, classSlot });
/* a trainer of the weapon at work, within a few metres: where secret combos are found (0.65 step 6) */
const trainerNear = weapon => { const m = world.current, pp = player.state.pos, t = m?.town?.nearestPerson?.(pp, 8); const n = t?.r?.npc; return n?.trains?.[weapon] != null && (!t.activity || t.activity === 'work') ? { name: n.name } : null; };
const comboBook = createComboBook({ stats, hud, hands, comboPlay, save: () => save(), trainerNear });   /* (0.65) the training page */
const skillBook = createBook({ stats, hud, save: () => save(), hands, classSlot, kind: 'skills', comboBook });
comboBook.onTry = () => skillBook.toggle(false);
const pause = createPause({ hud, save: () => save(), onOptions: () => options.toggle(true) });   // (Options from the pause menu: on a PC, Esc is the way in)
const codex = createCodex({ stats, hud, getPlace: () => world.current?.name ?? null });
// Writing up the codex: at a campfire or a table — it takes a while (a quarter hour a page, an hour at most).
function writeCodex() {
    const n = codex.writeUp();
    if (!n) { hud.message('Nothing new to write up'); return; }
    clockRules.advanceClock(stats, Math.min(60, 15 * n) * 1000);
    sfx.pageTurn?.(); hud.banner(`Codex — ${n} page${n > 1 ? 's' : ''} written up`); save();
}
const dropLoot = (table, at) => { const { loot: rest, skins } = tradeSkills.splitSkins(table ?? []); if (skins.length) gathering.addCarcass(at, skins); const n = loot.drop(rest, at); codex.dropped(loot.lastIds); return n; };   /* (0.63: hides and pelts are skinned off the carcass, not dropped) */
questHooks.onKill = (type, extra = {}) => { quests.onKill(type, { ...extra, mapId: world.current?.id ?? null }); codex.killed(type); };   // mapId: bounty kills count in their region only
const thaloriaBias = () => 'neutral';   // amo: Thaloria's currencyBias
const dialogue = createDialogue({
    stats, hud, day: () => clockRules.gameDay(stats.gameMinutes ?? 0), save: () => save(),
    onShop: npc => shop.openFor(npc, thaloriaBias()),
    onQuest: id => quests.start(id),
    onTalked: (npcId, name, start) => quests.afterTalk(npcId, name, start),
    onTeach: () => {},
});
stables = createStables({ stats, hud, dialogue, save: () => save(), buildHorse: o => horse.build?.(o) ?? null, isEldrin: () => PROPHECY, moreChoices: (at, id, hasHorse) => [...(hasHorse ? cart?.stableChoices(at) ?? [] : []), ...(roadfolk?.carterChoices({ id, gate: at }, stables.gates()) ?? [])], onHorseChanged: () => { setHorseLook(); if (horse.station) horse.station.title = stables.active()?.name ?? 'Your horse'; }, callHere: callHorse });
roadfolk = createRoadfolk({ stats, hud, dialogue, player, save: () => save(), buildHorse: o => horse.build?.(o) ?? null, saddleY: () => horse.saddle, townName: id => stables.townName(id) });   /* (0.68 H4) */
boatmen = createBoatmen({ stats, hud, dialogue, save: () => save(), onHire: at => { const f = (stats.flags.vessels ??= {}); f.hired_boat = { x: at.x, z: at.z }; if (hiredBoat.station) { const i = world.current.stations.indexOf(hiredBoat.station); if (i >= 0) world.current.stations.splice(i, 1); hiredBoat.station = null; } placeBoat(hiredBoat); } });   /* (0.68 H6) */
underwater = createUnderwater({ stats, hud, player, hurtPlayer: (d, from) => player.hurt(d, from), onSpots: () => gathering.setMap(world.current), sfx });   /* (0.68 H5) */
cart = createCart({ stats, hud, dialogue, chests, save: () => save(), horseRoot: () => horse.model?.root ?? null, horseName: () => stables.active()?.name ?? 'your horse', isMounted: () => !!player.state.mounted,
    onHitch: (on, at) => { if (on && at) { stats.flags.horse = { x: at.x, z: at.z }; horse.coming = false; if (horse.model) horse.model.root.rotation.y = at.facing; placeHorse(); } } });   /* (0.68 H3) */
let chapters = null;   // created below, once the world and the player exist
let prologue = null;   // chapters 1–2 (content/prologue.js), likewise

// The newcomer's first morning at the inn: the letter under the door, and a home.
function newcomerMorning() {
    stats.flags.newcomer = true;
    setTimeout(() => dialogue.start([
        { speaker: '', text: 'You arrived in Thaloria last night, soaked through, and took the last room at the inn. Morning now — grey light, the smell of bread from below.' },
        { speaker: '', text: 'A letter has been slipped under the door, sealed with the town\'s crest.' },
        { speaker: 'The letter', text: '"To the traveller in the east room. The fine house on the guild road has stood empty since its owner walked the East Road and did not come back. The council grants it to anyone who will answer the bounty board. Ask nothing more of us, and we will ask nothing more of you."' },
        { speaker: '', text: 'A heavy iron key is tucked inside. A house of your own — your home in Thaloria. (If you fall, you will wake there.)' },
    ], () => {
        stats.respawnPoint = { map: PLAYER_HOME, spawn: 'enter', label: 'Your house' };
        hud.banner('A house of your own');
        save();
    }), 1200);
}
const projTmp = new THREE.Vector3();
const project = (x, y, z) => { projTmp.set(x, y, z).project(camera); return { x: (projTmp.x * 0.5 + 0.5) * innerWidth, y: (-projTmp.y * 0.5 + 0.5) * innerHeight, visible: projTmp.z < 1 }; };
const scent = createScent({ stats, getMap: () => world.current, getPlayer: () => player.state });   // Mana Scent (game/scent.js)
questHooks.power = id => id === 'aetheric_tear' ? travel?.tear() : sight.use();   /* the Tear and the Sight, cast as spells (player.js tryCast) */
const sight = createSight({ stats, hud, getMap: () => world.current, getPlayer: () => player.state });   // Aether Sight, the active use (L)
travel = createTravel({
    stats, hud, world, player, mapView,
    warpOut: go => teleport.out(world.current.scene, go), warpIn: () => teleport.arrive(world.current.scene),   /* (the teleport's light: content/game/teleport.js) */ onAttune: id => quests.onAttune(id), interiors: Object.keys(interiorBuilders),
    allGates: () => [
        ...(world.maps.eldoria?.stamps?.find(st => st.id === 'outdoor')?.map.gates ?? world.maps.outdoor?.gates ?? []).map(g => ({ ...g, map: 'outdoor' })),
        ...EAST_ROAD_GATES.map(g => ({ ...g, map: 'east_road' })),
        ...Object.values(REGIONS).flatMap(r => (r.gates ?? []).map(g => ({ ...g, map: r.id }))),
        ...NYTHORIA_GATES,   // (Nythoria's monoliths: the Tear reaches the shadow world too)
    ],
});
const crossing = createCrossing({ stats, hud, dialogue, world, player, sight, day: () => clockRules.gameDay(stats.gameMinutes ?? 0), onTearToGate: () => travel.tear(true) });   // across the veil (game/crossing.js)
travel.beforeTear = () => crossing.tryOffer();
const campfire = createCampfire({
    stats, hud, onCraft: id => { quests?.onCook(id); days?.cooked(id); }, codexPending: () => codex.pending(), onWriteCodex: () => writeCodex(),
    onRest: () => { stats.health = stats.maxHealth; stats.mana = stats.maxMana; stats.vigor = stats.maxVigor; stats.vigorWinded = false; save(); },
});
hud.ui.prompt.style.pointerEvents = 'auto';   // touch: tap the prompt to gather
hud.ui.prompt.addEventListener('pointerdown', () => input.press('gather'));
showWeapons();

// ---------- saving ----------
function save() {
    const p = player.state;
    if (p.dead || !world.current) return false;
    const y = p.drift ? (world.current.groundAt?.(p.pos.x, p.pos.z, p.pos.y) ?? world.current.heightAt?.(p.pos.x, p.pos.z) ?? p.pos.y) : p.pos.y;   /* (in the Aether Drift: the ground under you, not the sky — 2026-12-06) */
    return saveGame(stats, { map: world.id, x: p.pos.x, y, z: p.pos.z, facing: p.facing });
}
setInterval(save, 20000);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

// ---------- loop ----------
// ---------- title screen ----------
// While it shows, Eldrin waits out of sight at the foot of his tower (enemies ignore him), the
// camera belongs to the title, and the vale's mood is on.
// Online (Phase 6): the hero as others see them — their worn look, weapon, name and level.
const net = createNet({ world, player, createCharacter, hud, fireballs, hurtSelf: (dmg, from) => player.hurt(dmg, from),
    buildMount: (kind, o = {}) => (kind === 'horse' ? horse.build?.(o) : kind === 'sailboat' ? horse.buildSailboat?.() : kind === 'boat' ? horse.buildBoat?.() : kind === 'cart' ? buildCart() : null) ?? null,   /* (0.68 H7: the others' mounts) */
    getMount: () => { const m = player.state.mounted; if (!m) return null; if (!m.kind) { const L = horseLook(); return ['h', L.coat, L.mane, cart?.hitched ? 1 : 0]; }
        return m.kind === 'boat' ? (m.id === 'sailboat' ? ['s'] : ['b', m.id]) : m.kind === 'wagon' ? ['w'] : m.kind === 'passenger' ? ['p', m.of, m.seat] : null; },
    getLook: heroLook, getWeapons: () => handOf(stats.equipment.weapon)?.type ?? 'fists', archery,
    getHands: () => [handOf(stats.equipment.weapon) ?? false, handOf(stats.equipment.offHand)], getHp: () => (stats.maxHealth ? Math.max(0, stats.health / stats.maxHealth) : 1),
    getName: () => settings.onlineName || HERO_NAME, getLevel: () => stats.level,
    mapName: id => String(id ?? '').replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase()),
    reviveSelf: () => player.raise(0.5), stats, onTraded: () => save(),
    onProgress: (kind, id, n) => (kind === 'gather' ? quests.onGather(id, n) : quests.onPickup(id)),   /* a party member's gather or pickup: our quests only */
    questOffer: { title: id => { const q = quests.manager.questDef(id); return q && q.type !== 'main' && !stats.questLog?.[id] ? q.title : null; }, accept: id => quests.start(id) }, onKill: (...a) => player.onKill(...a),
    giveLoot: (ids, at) => { if (at) dropLoot(ids.map(id => ({ id, chance: 1 })), at); else for (const id of ids) if (stats.addItem(id, 1)) hud.message(`+ ${ITEMS[id]?.name ?? id}`); } });
stats.onEquipChange(() => net.refresh());
let everyday = null;
questHooks.onCast = (origin, dir, spellId) => net.cast(origin, dir, spellId);
archery.onShot = (from, vel, type) => net.arrow(from, vel, type);
mapView.friends = () => net.friends();
quests.canShare = () => !!net.party; quests.onShare = id => net.shareQuest(id);   /* the party on the minimap and the world map */
// A spell rises a tier (or is discovered) through use: say so.
stats.onSpellEvent((id, lvl, isNew) => {
    const sp = spellsAll.SPELLS[id]; if (!sp || stats.flags?.godSpells?.includes(id)) return;
    hud.banner(isNew ? `New spell — ${sp.name}` : `${sp.name} — ${spellsAll.TIER_NAMES?.[lvl - 1] ?? `tier ${lvl}`}`);
    sfx.levelUp();
});
// The Options' Debug tab (2026-12-06, the user: "a debug menu in the options to set weather, time of day, and other
// things like this"): the hour, the clock stopped, the weather, a full heal, gold, a level, a jump to any place
const debugState = { freeze: false };
const debugApi = {
    get hour() { return clockRules.gameHour(stats.gameMinutes ?? clockRules.START_MINUTES); },
    setHour(h) { stats.gameMinutes = Math.floor((stats.gameMinutes ?? 0) / 1440) * 1440 + Math.round(h * 60); },
    get freeze() { return debugState.freeze; }, setFreeze(v) { debugState.freeze = !!v; },
    get weather() { return weatherOverride || null; }, setWeather(w) { weatherOverride = w || null; },
    WEATHERS: Object.entries(weatherRules.WEATHER),
    heal() { stats.health = stats.maxHealth; stats.mana = stats.maxMana; stats.vigor = stats.maxVigor; stats.vigorWinded = false; hud.message('Healed and rested.'); },
    gold(n) { stats.gold = (stats.gold ?? 0) + n; hud.message(`+${n} gold`); },
    levelUp() { stats.gainXp(Math.max(1, (stats.xpToNextLevel ?? 100) - (stats.xp ?? 0))); },
    places() { const w = world.current?.id === 'nythoria' ? world.current : world.maps?.eldoria; return Object.keys(w?.spawns ?? {}).filter(k => k.startsWith('place:')).map(k => [`${w.id}|${k}`, k.slice(6)]).sort((a, b) => a[1].localeCompare(b[1])); },   /* (every place of the lore: the world's place: spawns) */
    go(key) { const [mid, sp] = key.split('|'); world.enter(mid, sp); hud.banner(sp.slice(6)); },
};
const options = createOptions({ quality, debug: debugApi, onQuality: name => { save(); setQualityName(name); location.reload(); },
    onApply: (name, tw) => { save(); setQualityName(name); setTweaks(tw); location.reload(); },   /* a preset, then its tweaks (setQualityName clears them) */
    onMeasure: () => { options.toggle(false); hud.message('Measuring the look — stand still for about a minute.'); measureLook(perf).then(showMeasure); },
    onFps: v => perf.set(v), onOnline: v => (v ? net.connect() : net.disconnect()), onlineHero: () => ({ name: settings.onlineName || HERO_NAME, level: stats.level }) });
if (settings.online) net.connect();
if (settings.showFps) perf.set(true);
createPadNav();   // gamepad: D-pad / stick moves through any open menu, A presses, B backs out
// Save slots: a new journey goes into the active slot if it is empty, else the first empty one; when all
// three are full the slots screen asks which to replace.
let newKind = 'eldrin';
const CAMPAIGN_HEROES = { seraphina: { cast: seraphinaCast, classId: 'shadowblade', start: 'ravenspire' }, anya: { cast: anyaCast, classId: 'mage', start: 'ravenspire_east' } };   // A Tapestry of Souls
const beginNew = () => {
    const ch = CAMPAIGN_HEROES[newKind];
    if (ch) { try { localStorage.setItem('amo3d.newHero', JSON.stringify({ name: ch.cast.name, classId: ch.classId, look: ch.cast.look, start: ch.start, campaign: 'tapestry', id: ch.cast.id })); } catch { /* storage blocked */ } location.href = `${location.pathname}?new=1&play=1&hero=new`; return; }
    if (newKind === 'youth') { location.href = `${location.pathname}?new=1&play=1&story=youth`; return; }
    location.href = newKind === 'hero' ? 'forge.html?mode=create' : `${location.pathname}?new=1&play=1`;
};
const slots = createSlots({ onPlay: () => { location.href = `${location.pathname}?play=1`; }, onNew: () => { newKind = 'eldrin'; title?.showNewGame?.() ?? beginNew(); } });
function startNewJourney(kind) {
    newKind = kind;
    if (!hasSave(activeSlot())) return beginNew();   // the current save is empty: use it
    setActiveSlot(addSave()); beginNew();             // otherwise a new save at the end of the list — never overwrite
}
const activeInfo = slotInfo(activeSlot());
// Is the world round you ready to be shown? (its places streamed in, its shaders compiled) — the boot and the title's Continue
let warmFor = null, warmedFor = null;
function worldReady() {
    const m = world.current; if (!m) return false;
    if (warmFor !== m) { warmFor = m; Promise.resolve(renderer.compileAsync?.(m.scene, camera)).finally(() => { warmedFor = m; }); }
    const s = m.streamStats?.();
    return warmedFor === m && (!s || (s.queue === 0 && !s.placesPending));
}
var bootLogo = false;   /* (the loading logo is up: the world builds faster — tick) */
if (!SHOW_TITLE) {   // (2026-11-27, the user: "an animation that plays when we start the game and acts as a loading screen, then a fade to the game when it is ready") — the glowing sigil stays until the world round you is built, its shaders compiled and the frames steady
    const boot = document.getElementById('boot'), cap = document.createElement('div');
    cap.className = 'cap'; cap.textContent = 'Loading the world…'; cap.style.cssText = 'position:absolute;bottom:14%;left:0;right:0;text-align:center;font:16px Georgia,serif;letter-spacing:.2em;color:#cdb98a;opacity:.75';
    boot?.append(cap);
    bootLogo = true; const t0 = performance.now(); let last = t0, ok = 0, warmed = false, warming = false;
    const watch = () => {
        const now = performance.now(), frame = now - last; last = now;
        const m = world.current;
        if (m && !warming) { warming = true; Promise.resolve(renderer.compileAsync?.(m.scene, camera)).finally(() => { warmed = true; }); }
        const s = m?.streamStats?.(), good = m && warmed && (!s || (s.queue === 0 && !s.placesPending)) && frame < 70;   /* (2026-12-06, the user: the HUD over an empty world while loading — also wait for the places round you) */
        ok = good ? ok + 1 : 0;
        if ((ok >= 10 && now - t0 > 700) || now - t0 > 45000) { bootLogo = false; if (window.__bootOut) window.__bootOut(); else { document.body.classList.add('booted'); boot?.remove(); } }
        else requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
}   // no title screen (Play here, tests): the loading logo goes at once
// The title over the open world: the Eldoria's Prophecy cover — from the west cliff of the gorge, high, the river below,
// the Citadel on its cliff across it, the valley and the mountains behind; a slow drift (game/highRoadStory.js viewShot).
const coverFocus = new THREE.Vector3();
function titleFocus() {   // where the world streams and builds round while the title shows: the cover's foreground (or the old tower)
    if (title.holding) return player.state.pos;   /* (Continue, at black: round the hero — 2026-12-06, the world was ready round the tower, empty where you stood) */
    if (world.id !== 'eldoria') return title.focus;
    if (!TITLE_COVER) { const gl = world.current.stamps?.find(s2 => s2.id === 'outdoor'); if (gl) return coverFocus.copy(title.focus).add(gl.off); }
    return coverFocus.set(ROAD_VIEW.x, world.current.heightAt(ROAD_VIEW.x, ROAD_VIEW.z), ROAD_VIEW.z);
}
// The title swings round Eldrin's Tower (asked 2026-11-20) until the high road's view has been seen (TITLE_COVER).
const TITLE_COVER = titleViewUnlocked();   // (2026-12-28: the view over Thaloria, once seen from the high road's top — else the tower)
function coverShot(time, pos, look) {
    if (world.id !== 'eldoria') return false;
    if (!TITLE_COVER) {   // the tower's shot (title.js), moved to where the glade sits in the open world
        const gl = world.current.stamps?.find(s2 => s2.id === 'outdoor'); if (!gl) return false;
        const a = Math.sin(time * 0.045) * 0.75, p = vToWorld(Math.sin(a) * 33, -Math.cos(a) * 33);
        pos.set(p.x + gl.ox, ELDRIN_V.TY + 8 + Math.sin(time * 0.11) * 1.5 + gl.oy, p.z + gl.oz);
        look.set(ELDRIN_V.T.x + gl.ox, ELDRIN_V.TY + 9 + Math.sin(time * 0.07) * 1.2 + gl.oy, ELDRIN_V.T.z + gl.oz);
        return true;
    }
    viewShot(time, pos, look);
    return true;
}
const title = SHOW_TITLE ? createTitle({
    camera, hasSave: hadSave, quality, onOptions: () => options.toggle(true), onSlots: () => slots.toggle(true),
    coverShot: (time, pos, look) => coverShot(time, pos, look),
    continueLabel: activeInfo && !activeInfo.empty ? `CONTINUE — ${activeInfo.hero.toUpperCase()}, LV ${activeInfo.level}` : 'CONTINUE',
    onNewGame: kind => startNewJourney(kind), unlocked: id => storyDone(id),
    onStart: () => { player.state.dead = null; hero.root.visible = true; },
    ready: () => worldReady(),
}) : null;
let titleSpot = null;
if (title) {
    titleSpot = player.state.pos.clone();
    player.state.dead = { t: -1e9 };
    hero.root.visible = false;
}
// The game camera's own target, kept fresh during the title's fly-down.
const gameCam = {
    position: new THREE.Vector3(), get target() { return cam.target; },
    update(dt) { const save = camera.position.clone(); cam.update(dt, player.state.pos, 0, world.current.terrain ? world.current.heightAt : null); this.position.copy(camera.position); camera.position.copy(save); },
};

// The world clock (amo gameClock) and the weather (amo weatherAt over the forest table).
const GLADE_WEATHER = { id: 'thaloria_glade', biome: 'forest' };
const clockEl = document.createElement('div');
clockEl.className = 'hud';
clockEl.id = 'clock';
clockEl.style.cssText = 'right:18px;top:54px;font-size:calc(15px * var(--ui, 1));opacity:.85;letter-spacing:.05em';
document.body.append(clockEl);
let coordT = 0;
const coordEl = document.createElement('div');   // Options → Coordinates: placed under the minimap or the clock, whichever is lower
coordEl.className = 'hud'; coordEl.id = 'coords';
coordEl.style.cssText = 'right:18px;top:260px;font-size:calc(13px * var(--ui, 1));opacity:.85;letter-spacing:.04em;font-variant-numeric:tabular-nums;display:none';
document.body.append(coordEl);
let weatherOverride = params.get('weather');
// amo's weather is fixed by map and clock, so every new game (Day 0, 08:00) used to open in the same rain.
// Each save now carries its own weather seed (amo's table and spell lengths unchanged), and a new journey
// begins with three clear hours.
stats.flags ??= {};
if (stats.flags.weatherSeed == null) {
    stats.flags.weatherSeed = Math.floor(Math.random() * 1e6);
    stats.flags.clearUntil = (stats.gameMinutes ?? clockRules.START_MINUTES) + 180;
}
// The climate (2026-12-29): highs and lows drifting over the plane, from the save's seed (online: the server's). skyAt: the
// weather where you stand; the numbers go to engine/weatherNow.js, which every sky, cloud, blade and drop reads.
const climates = new Map(); const skyFrom = {}; let skyLast = null;
const climateOf = seed => { let c = climates.get(seed); if (!c) climates.set(seed, c = climateRules.createClimate({ seed: (seed | 0) + 1 })); return c; };
function skyAt(min, seed) {
    const m = world.current, P = player?.state?.pos ?? { x: 0, y: 0, z: 0 };
    const B = m.biomeAt?.(P.x, P.z), kind = B?.mix ? climateRules.climateOfMix(B.mix, m.plane === 'nythoria' ? 'umbral' : 'temperate') : { snow: 'snow', arid: 'arid', forest: 'forest', coast: 'coast' }[(m.weatherDef ?? GLADE_WEATHER).biome] ?? (m.plane === 'nythoria' ? 'umbral' : 'temperate');
    const v = climateOf(seed).at(P.x, P.z, m.stamps ? P.y : 20, kind, min);
    if (snowed('rain') === 'snow') { v.temp = Math.min(v.temp, -2); v.feels = Math.min(v.feels, -4); if (v.id === 'rain') v.id = 'snow'; else if (v.id === 'storm') v.id = 'snowstorm'; }   /* (a winter land, the snow of the peaks) */
    if (!sky0(min)) return v;
    return { ...v, id: 'clear', precip: 0, thunder: 0, fog: 0, cloud: Math.min(v.cloud, 0.4) };   /* (a new journey begins with three clear hours) */
}
const sky0 = min => min < (stats.flags.clearUntil ?? 0);
// A chest's seed (an id, or [id, qty] for a stack) fills it the first time it is opened.
// TESTING convenience — station.restock (Eldrin's chest, the fighting-style test kit): on every opening, a seed item
// found nowhere (not in this chest, the satchel or worn) is put back, so saves that opened the chest before get it too.
function seedChest(station) {
    if (!station.seed) return;
    const entries = station.seed.map(e => Array.isArray(e) ? { id: e[0], qty: e[1] } : { id: e, qty: 1 }).filter(e => ITEMS[e.id]);
    if (!stats.chestContents[station.key]) { stats.chestContents[station.key] = entries.map(e => ({ ...e })); return; }
    if (!station.restock) return;
    const box = stats.chestContents[station.key];
    const worn = new Set(Object.values(stats.equipment));
    for (const e of entries) {
        if (box.length >= 24) break;   // chest.js CHEST_SLOTS
        if (box.some(c => c.id === e.id) || stats.inventory.some(i => i.id === e.id) || worn.has(e.id)) continue;
        box.push({ ...e });
    }
}
// Where it is cold — a winter land, the snowy peaks — rain falls as snow and a storm is a snowstorm (looked up twice a
// second; 14 m of play, so walking along the snow's edge doesn't flicker)
let cold = false, coldNext = 0, coldMap = null;
function snowed(w) {
    const m = world.current, P = player?.state?.pos; if (!m?.coldAt || !P) return w;
    const now = performance.now(); if (now > coldNext || m !== coldMap) { coldNext = now + 500; coldMap = m; cold = m.coldAt(P.x, P.z, P.y) > (cold ? -14 : 0); }
    return cold ? (w === 'rain' ? 'snow' : w === 'storm' ? 'snowstorm' : w) : w;
}
function clock(min = stats.gameMinutes ?? clockRules.START_MINUTES) {
    // online (§3, 2026-11-26): the server's sky — everyone on it sees the same hour and weather (the save keeps its own clock)
    let sky = null; try { sky = net.worldSky(); } catch { /* (before the net exists) */ }
    if (sky) { min = sky.minutes; }
    if (!world.current?.terrain) { skyLast = null; return { minutes: min, hour: clockRules.gameHour(min), weather: 'clear', sky: null, voidMult: clockRules.isNight(min) ? clockRules.NIGHT_DAMAGE_MULT : 1 }; }
    const named = weatherOverride || AIR.weather || days?.weather() || (roadStory?.clearSky(player.state.pos, world.current) ? 'clear' : null), v = named ? null : skyAt(min, sky ? sky.seed : stats.flags.weatherSeed), felt = named ? snowed(named) : v.id;
    return { minutes: min, hour: clockRules.gameHour(min), weather: felt, sky: v ?? felt, voidMult: clockRules.isNight(min) ? clockRules.NIGHT_DAMAGE_MULT : 1 };
}

let companions = null, comfort = null, simT = 0, airSlow = 0;
const roofOver = (m, P) => { for (const st of m.stamps) if (st.built && st.map.roofAt) { const y = st.map.roofAt(P.x - st.ox, P.z - st.oz); if (y != null && y + st.oy > P.y + 1.5) return true; } return false; };
function tick(dt) {
    dt = hitStopScale(dt);   // a heavy blow holds the world a moment
    /* (the user's bow sheet, 05) a bow drawn in a jump: time slows (1.2 s of it a jump at most) */
    const hopNow = player.state.hop;
    if (!hopNow) airSlow = 0;
    else if (aiming.shot && !hopNow.roll && airSlow < 1.2) { airSlow += dt; dt *= 0.35; }
    simT += dt;
    /* (2026-12-13, the user's sword sheets) a back scabbard carried: the sword rides on the back, not the belt */
    const scab = stats.countItem('back_scabbard') > 0 ? 'back' : 'belt';
    if (model.scabbard && model.scabbard !== scab) model.setScabbard(scab);
    /* (2026-12-10, the user's S8: the land took minutes to build behind the title — 6 ms a frame at ~23 fps. While nobody
       plays (the title, the loading logo, a teleport's black) it builds 30 ms a frame) */
    if (world.current?.stamps) world.current.sliceMs = title?.active || world.busy || bootLogo ? 30 : undefined;
    if (title?.active) {
        input.poll(dt);   // drain input while the title owns the screen
        title.update(dt, gameCam);
        world.current.update(simT, dt, { ...clock((world.id === 'eldoria' && TITLE_COVER ? 17.9 : 19.4) * 60), weather: 'clear', player: { pos: titleFocus(), dead: true, speed: 0 }, camera, fx: world.current.fx ?? fireballs, hurtPlayer: () => false, floater: hud.floater, onKill: player.onKill, dropLoot: loot.drop });
        return;
    }
    const act = cinema.hold(roadStory.hold(input.poll(dt)));
    if (world.busy) { act.gather = act.strike = act.tear = false; act.hotbar = act.skill = act.classFav = -1; act.hand = act.hand.filter(h => !h.includes(':down')); }   /* (behind the black between two places nothing is picked, used or cast: 2026-12-29) */
    if (act.keys.includes('F2')) { save(); nextQuality(quality); location.reload(); return; }
    if (act.keys.includes('F3')) { settings.showFps = !settings.showFps; perf.set(settings.showFps); }   // the counters and the open world's readout together
    if (act.inventory) inventory.toggle();
    if (act.sheet) sheet.toggle();
    if (act.camCycle) cam.cycle();   // R3: first person, then three distances
    if (act.map) mapView.toggle();
    if (act.journal) quests.toggle();
    if (act.codex) codex.toggle();
    if (act.options) options.toggle(true);
    if (act.book) book.toggle(true);
    if (act.skillbook) skillBook.toggle(true);
    if (act.quit) pause.toggle(true);
    if (act.menu) gameMenu.toggle();
    if (act.blink) thirdUse();   /* the class slot (H / touch / pad): Blink-Step, Drift, Sight, Tear… or the class's abilities */
    if (act.shift && !player.state.dead) {   // the change: human ↔ wolf
        if (!WEREWOLF) hud.message('Only the Guardians of the Wild can take the wolf form.');
        else if (player.state.cast) { /* not mid-spell */ }
        else if (!shifting) {
            // The change takes a moment: doubled over and shaking, a burst of dark smoke and fur as the body turns,
            // then up again — with a roar as the wolf, a long breath as yourself. Rooted while it happens.
            const toWolf = !stats.flags.wolfForm;
            shifting = true; player.addBuff('shaping', 1100); player.playMove('change', 0.5, 'R'); sfx.growl?.();
            setTimeout(() => {
                stats.flags.wolfForm = toWolf;
                player.setWolf(toWolf); dressHero(); cam.kick?.(0.45);
                const P = player.state.pos;
                skills.vfx.puff(P, 34, toWolf ? [0.2, 0.17, 0.15] : [0.35, 0.33, 0.3], 1.2);
                skills.vfx.burst(P.clone().setY(P.y + 1.2), toWolf ? 0x8a6a4a : 0xd8d0c0, 30, 3.5, { up: 2.5, grav: 4 });
                skills.vfx.shock(P, 2.6, toWolf ? 0xb07040 : 0xe0d8c8);
                player.playMove(toWolf ? 'roar' : 'vanish', 0.6, 'R'); if (toWolf) sfx.roar?.();
                hud.message(toWolf ? 'You let the wolf out — faster, claws like knives; no spells in this shape. (V again to change back)' : 'You come back to yourself.');
                shifting = false;
            }, 500);
        }
    }
    if (act.chat) net.openChat();
    net.update(dt, camera);
    for (const h of world.current.hittables ?? []) if (h.engaged) codex.seen(h.kind === 'shadow' ? 'mirror_shade' : h.kind);
    const menuOpen = inventory.open || sheet.open || campfire.open || chests.open || mapView.open || travel.open || dialogue.open || shop.open || quests.open || codex.open || bountyBoard.open || options.open || book.open || skillBook.open || pause.open || gameMenu.isOpen || net.trading;
    goalMote.update(world.current, mapView.goal(), player.state.pos, !roadStory.on && !cinema.on);
    hints.update(dt, act, world.current, { menu: menuOpen, scene: roadStory.on || cinema.on || !!cine, mapOpen: mapView.open });
    if (menuOpen) { act.hotbar = -1; act.classFav = -1; act.skill = -1; act.tear = false; act.sight = false; act.strike = false; }   // the D-pad and buttons drive the menu, not the hotbar
    if (act.tear) travel.tear();
    if (act.classFav >= 0 && !player.state.dead) classSlot.useAt(act.classFav);   /* the D-pad: the class slot's four favourites */
    if (act.sight) sight.use();
    for (const c of act.cycle) if (c.startsWith('cycleC')) { if (c.endsWith(':up')) classSlot.padUp(); else if (!menuOpen && !player.state.dead) { if (c.startsWith('cycleCk')) classSlot.keyDown(); else classSlot.padDown(); } }   /* the class slot's favourites on the pad (D-pad →) */
    act.cycle = act.cycle.filter(c => !c.startsWith('cycleC'));
    classSlot.padTick();
    if (settings.hands && !menuOpen && !player.state.dead) {
        act.skill = -1;
        for (const c of act.cycle) {   // 'cycleL:down' (key), 'cycleL:pad', 'cycleL:up'
            const side = c[5], kind = c.slice(7);
            if (kind === 'up') hands.cycleUp(side); else hands.cycleDown(side, kind === 'pad' ? 'pad' : 'key');
        }
        if (hands.fanOpen) act.hotbar = -1;   // 1–3 pick in a key-held fan
        for (const h of act.hand) {   // 'handR:down:mouse' · 'handL:up'
            const [k, kind, how] = h.split(':'), side = k[4];
            if (kind === 'down') handDown(side, how, act); else handUp(side, act);
        }
        aiming.update(dt);
        if (aiming.shot && aiming.at) player.aimPose(aiming.shot.kind === 'crossbow' ? 'xbowaim' : 'bowdraw', aiming.shot.drawOf(aiming.held), aiming.at);
        { const m = world.current; if (m?.heightAt) drapeAll((x, z) => Math.max(m.groundAt ? m.groundAt(x, z) : m.heightAt(x, z), m.waterAt ? m.waterAt(x, z) : (m.mapInfo?.water ?? -Infinity))); }   // spell rings and marks on the relief
    }
    hands.update();
    if ((handsTick -= dt) <= 0) { handsTick = 0.1; hands.render(); classSlot.render(); const util = thirdCurrent(), def = util && (abilityData.ABILITIES[util] ?? spellsAll.SPELLS[util]); document.body.classList.toggle('blink-on', !!util); if (def && utilBtn && utilBtn.textContent !== (def.short ?? 'SPELL')) utilBtn.textContent = def.short ?? 'SPELL'; document.body.classList.toggle('wolf-on', WEREWOLF); player.setWolf(WEREWOLF && !!stats.flags?.wolfForm); }
    mapView.update(player.state, cam.yaw);
    if (world.current.lava != null && !player.state.dead && !settings.god && player.state.pos.y < world.current.lava + 0.35) {   // magma: it burns
        lavaTick -= dt; if (lavaTick <= 0) { lavaTick = 0.5; player.hurt(9, player.state.pos.clone()); hud.message('The magma burns!'); }
    }
    if (act.hotbar >= 0 && !player.state.dead) hotbar.use(act.hotbar);
    if (act.strike && archery.armed()) { archery.shoot(); act.strike = false; }   // a bow or crossbow shoots instead
    hotbar.update(dt);
    if (act.skill >= 0 && !inventory.open && !sheet.open) skills.use(act.skill);
    skills.update(dt);
    { const f = player.takePerfect(); if (f) { const h = (world.current.hittables ?? []).filter(x => x.alive).sort((a, b) => a.pos.distanceTo(f) - b.pos.distanceTo(f))[0]; if (h && h.pos.distanceTo(f) < 3) h.hit(1, player.state.pos, 0, player.lastCtx, { id: 'dazed', ms: 1500 }); } }   // a perfect block: the attacker reels
    dialogue.update(dt, camera, project);
    /* a story scene's own talk (Oren, the Hermit, Voraun…): whoever speaks and stands near takes the same camera. Asked once per talk */
    if (dialogue.open && !cine && !talkAsked && !cinema.on && !roadStory.on) { talkAsked = true; const pp = player.state.pos, names = new Set(dialogue.cast), is = n => n && [...names].some(c => c !== HERO_NAME && (n === c || n.startsWith(c + ',') || n === `The ${c}`)), m = world.current;
        const who = [...(m.hittables ?? []), ...(m.town?.people ?? [])].filter(h => h.pos && h.alive !== false && is(h.name ?? h.r?.npc?.name ?? h.npc?.name) && (h.scale ?? 1) < 1.35).map(h => [h, Math.hypot(h.pos.x - pp.x, h.pos.z - pp.z)]).filter(q => q[1] < 11).sort((a, b) => a[1] - b[1])[0]?.[0];
        if (who?.model?.root) cine = { person: who }; }
    if (!dialogue.open) talkAsked = false;
    if (cine && !dialogue.open) { cine = null; talkStage.end(); }   // the talk is over: the camera goes back
    if (cine) { if (!talkStage.on) talkStage.begin(cine.person); talkStage.update(dt, world.current, dialogue); }
    if (inventory.open || sheet.open || campfire.open || chests.open || mapView.open || travel.open || dialogue.open || shop.open || quests.open || codex.open || bountyBoard.open || options.open || book.open || skillBook.open || pause.open || gameMenu.isOpen || net.trading) { hud.update(dt, { stats, player: player.state, camera, spell: player.activeSpell() }); return; }   // paused
    const map = world.current;
    // Gathering: G / Enter / tap the prompt — and gamepad A next to a node (instead of a hop).
    const pp = player.state.pos;
    const fishFromBoat = player.state.mounted?.kind === 'boat' && gathering.nearType === 'fishing';   // in the boat by rising fish: G casts a line
    if (player.state.mounted?.kind === 'wagon' && act.gather) { roadfolk.carterMenu(); act.gather = false; }
    if (player.state.mounted?.kind === 'passenger' && act.gather) { net.stepOff(); act.gather = false; }   /* (0.68 H7: off another's boat or cart) */   /* (in the carter's wagon: speak to the carter) */
    if (player.state.mounted && act.gather && !fishFromBoat) { toggleMount(false); act.gather = false; }   // get down from the horse
    let station = (map.stations ?? []).filter(st => !st.hidden && Math.hypot(st.pos.x - pp.x, st.pos.z - pp.z) < 2.3 && (st.dive ? !!player.state.diving : Math.abs(st.pos.y - pp.y) < 1.6))   /* (a sunken chest: reached diving) */
        .reduce((b, st) => (!b || Math.hypot(st.pos.x - pp.x, st.pos.z - pp.z) < Math.hypot(b.pos.x - pp.x, b.pos.z - pp.z) ? st : b), null);   // the nearest, when two are close
    let person = days?.person?.(pp) ?? (map.town ? map.town.nearestPerson(pp) : null);
    const aloft = !!player.state.drift || !!player.state.dead;   /* (nor when fallen: a gate's menu opened then held the return) */   /* (in the Aether Drift you are light and smoke in the sky: no one to talk to, nothing to read or pick — 2026-12-10) */
    if (aloft || player.state.climb) { station = null; person = null; }
    // Whichever is closer wins: a person standing by a chest or sign is still someone to talk to.
    if (station && person) { if (Math.hypot(person.pos.x - pp.x, person.pos.z - pp.z) < Math.hypot(station.pos.x - pp.x, station.pos.z - pp.z)) station = null; else person = null; }
    player.state.lookAt = person && Math.hypot(person.pos.x - pp.x, person.pos.z - pp.z) < 5 ? person.pos : null;   /* (0.64: the hero's head turns to them) */
    const personName = person?.r.npc ? person.r.npc.name.replace(/^./, c => c.toUpperCase()) : null;
    const gatherPrompt = (g => (aloft ? null : g))(gathering.update(simT * 1000, player.state));   // (every frame: it also hides far nodes)
    /* fishing (0.63): while a line is out G works it; facing rising fish with a rod, G fishes even by the dock's boat
       or a person; otherwise a node closer than the station or person wins */
    { const np = gathering.nearPos, fa = player.state.facing ?? 0;
      const facingFish = gathering.nearType === 'fishing' && np && stats.countItem('fishing_rod') > 0 && Math.cos(Math.atan2(np.x - pp.x, np.z - pp.z) - fa) > 0.5;
      if (gatherPrompt && (gathering.fishing || gathering.busy || facingFish || gathering.nearDist < Math.min(station ? Math.hypot(station.pos.x - pp.x, station.pos.z - pp.z) : Infinity, person ? Math.hypot(person.pos.x - pp.x, person.pos.z - pp.z) : Infinity))) { station = null; person = null; } }
    const rideWith = !station && !person && !gatherPrompt ? net.rideOffer(pp) : null;   /* (0.68 H7: a seat in another's boat or cart) */
    const gatherText = fishFromBoat ? gatherPrompt : player.state.mounted ? (player.state.mounted.kind === 'boat' ? 'G — Step ashore' : player.state.mounted.kind === 'wagon' ? 'G — Speak to the carter' : player.state.mounted.kind === 'passenger' ? 'G — Step off' : 'G — Get down') : station ? STATION_PROMPT[station.mode] : person ? `G — Talk${personName ? ` to ${/^(Oren|Tavi|Elira|Master |Mother |Father |Brother |Sister |Old |The )/.test(personName) ? '' : 'the '}${personName}` : ''}` : gatherPrompt ?? (aloft ? null : rideWith ? `G — Ride with ${rideWith.name}` : whistleOk() ? WHISTLE_TEXT : null);
    if (gatherText && !player.state.dead && (act.gather || (act.hop && input.device === 'gamepad'))) {
        if (station?.mode === 'chest') { seedChest(station); chests.toggle(station.key, station.title); }
        else if (station?.mode === 'sign') { dialogue.start([{ speaker: '', text: station.text }]); quests.manager.onReadSign(station.id ?? null); station.onUse?.({ quests, stats }); }
        else if (station?.mode === 'gate') travel.useGate(station.key);
        else if (station?.ladder) player.climb(station.ladder);
        else if (station?.mode === 'portal') { const to = station.to; world.go(to, station.spawn ?? 'gate'); hud.banner(to === 'nythoria' ? 'Nythoria — the shadow world' : 'Eldoria'); }   // the Obsidian Gate: the same spot, the other world
        else if (station?.mode === 'board') bountyBoard.use({ key: station.key, place: station.place, regionDef: station.region === 'east_road' ? eastRoadMap.default : thaloriaMap.default });
        else if (station?.mode === 'desk') writeCodex();
        else if (station?.mode === 'mount') toggleMount(true);
        else if (station?.mode === 'stable') stables.use(station);
        else if (station?.mode === 'cart') cart.use();
        else if (station?.mode === 'boatman') boatmen.use(station);
        else if (station?.mode === 'boat') toggleBoat(true, station.vessel);
        else if (station?.mode === 'cairn') { stats.respawnPoint = { map: map.id, spawn: station.key }; hud.banner('A cairn — if you fall, you will come back here'); save(); }
        else if (station?.mode === 'bed' && days?.sleep()) { /* (the days in the glade) */ }
        else if (station?.mode === 'bed') {   // Eldrin's bed (2026-11-28): sleep until 7 in the morning, rested
            const m0 = stats.gameMinutes ?? clockRules.START_MINUTES, wake = Math.floor(m0 / 1440) * 1440 + 420 + (m0 % 1440 >= 390 ? 1440 : 0);
            stats.gameMinutes = wake; stats.health = stats.maxHealth; stats.mana = stats.maxMana; stats.vigor = stats.maxVigor; stats.vigorWinded = false; save();
            hud.banner('You sleep until morning — rested');
        }
        else if (station?.onUse) station.onUse({ hud, stats, save, quests });   // (a station with its own action: a dungeon's levers and rune stones — 2026-12-02)
        else if (station) campfire.toggle(station.mode);
        else if (person) { cine = { person }; if (person.r.onTalk) person.r.onTalk({ start: dialogue.start, quests, stats, hud, save, talk: () => dialogue.talk(person, clock()) }); else dialogue.talk(person, clock()); }   // onTalk: a map's own conversation (the Sanctuary)
        else if (!gatherPrompt && rideWith) net.board(rideWith.id);
        else if (!gatherPrompt && whistleOk()) whistle();
        else gathering.harvest(simT * 1000);
        act.hop = false;
    }
    let lift = 0;
    if (!debugState.freeze) clockRules.advanceClock(stats, dt * 1000);
    sight.update(dt); scent.update(dt);
    if (stats.spells) {   /* the Tear and the Sight are spells (Arcane): known as the abilities are — the Tear from the start, the Sight at its skill's level */
        if (!(stats.spells.aetheric_tear > 0)) stats.spells.aetheric_tear = 1;
        if (CUSTOM && stats.level >= 15 && !stats.flags.drift_codex_given) { stats.flags.drift_codex_given = true; stats.addItem?.('drift_codex', 1); hud.message('Among your things, a thin grey book that weighs nothing — the Drift-Codex.'); }   /* (a made hero: no Summit to cross — at level 15) */
        const as = stats.flags?.activeSpell; if (as && spellsAll.SPELLS[as]?.utility) { stats.flags.utilSpell = as; stats.flags.activeSpell = 'fireball'; }   /* (a class-slot spell on FIRE, from 0.56.2: moved to the class slot) */
        const bl = Math.min(3, stats.skills?.blink_step?.level ?? 0); if (bl > 0 && !(stats.spells.blink_step >= bl)) stats.spells.blink_step = bl;
        if (sight.level > 0 && !(stats.spells.aether_sight >= sight.level)) stats.spells.aether_sight = Math.min(3, sight.level);
    }
    document.body.classList.toggle('sight-on', sight.level > 0); document.body.classList.toggle('sight-cd', sight.cooldown > 0 || sight.active);   // the SIGHT button (touch)   // amo: one real minute = one game hour
    const now = clock(); if (now.sky) { if (skyLast && now.minutes - skyLast > 20) comfort.pass(now.minutes - skyLast); const sp = player.state.pos, far = Math.hypot(sp.x - (skyFrom.x ?? sp.x), sp.z - (skyFrom.z ?? sp.z)) > 150; skyFrom.x = sp.x; skyFrom.z = sp.z; stepWX(dt, now.sky, now.weather, far || !skyLast || Math.abs(now.minutes - skyLast) > 20); skyLast = now.minutes; }   /* (at once after a sleep or a journey) */
    everyday?.update(dt, map, world.id);
    comfort.update(dt, { outdoor: !!map.terrain, roof: map.stamps ? roofOver(map, player.state.pos) : false, swimming: !!map.swimming?.(player.state.pos.x, player.state.pos.z) && !player.state.mounted, hour: now.hour, fire: (map.stations ?? []).some(q => /^(cook|campfire|fire|brazier)$/.test(q.mode) && Math.hypot(q.pos.x - player.state.pos.x, q.pos.z - player.state.pos.z) < 4.5) });
    const ctx = { ...now, message: hud.message, attunedGates: stats.attunedGates, player: player.state, camera,
        flags: (stats.flags ??= {}), shake: a => cam.kick(a), customHero: CUSTOM, players: companions ? companions.targets(net.targets()) : net.targets(), hurtRemote: (id, dmg, from) => (companions?.owns(id) ? companions.hurt(id, dmg) : net.hurtRemote(id, dmg, from)),
        drainVigor: n => { stats.vigor = Math.max(0, stats.vigor - n); },
        onRetreat: () => { stats.flags.malphas_retreated = true; save(); }, map: world.current, coreOf,
        playerStatus: (id, ms) => player.addBuff(id, ms), dispelPlayer: () => player.dispelSelf(), fx: world.current.fx ?? fireballs, hurtPlayer: player.hurt, floater: hud.floater, onKill: player.onKill, dropLoot };
    if (world.id === 'eldoria') roadfolk?.rideStep(dt);
    net.passengerStep();   /* (carried in another's boat or cart) */   /* (the carter's wagon moves on, and you with it, before your step) */
    teleport.update(dt);
    if (!world.step(dt) && !teleport.leaving) lift = player.step(dt, act, ctx);   // (held still while the light takes you)
    const p = player.state;
    updateHorse(dt);
    cam.water = !p.mounted && !p.diving && !!map.swimming?.(p.pos.x, p.pos.z);   // swimming: the camera at the waterline
    if (player.state.diving) lift += player.state.diving.depth * 2;   // (cam.update halves lift: the camera dives with you)
    { const under = player.state.diving && camera.position.y < -2.05; if (under !== uwShown) { uwShown = under; uw.style.opacity = under ? 1 : 0; } }
    { const b = player.state.breath, dk = b ? Math.min(0.62, Math.max(0, -(player.state.diving?.depth ?? 0) - 2) * 0.05) : 0; uwDark.style.opacity = uwShown ? dk : 0;
      breathBar.style.display = b ? 'block' : 'none'; if (b) { const k = b.left / b.max; breathFill.style.width = `${Math.round(k * 100)}%`; breathFill.style.background = k < 0.25 ? '#f08a7a' : '#9fe0f0'; } }   // under water: a blue-green veil
    const camFloor = map.heightAt && !p.diving && map.mapInfo?.water != null ? (x, z) => (map.waterAt ? map.waterAt(x, z) : map.mapInfo.water) + 0.35 : null;   // (above the water's surface, unless you dive — only the camera's lowest point: the water never stands "in the way")
    cam.update(dt, p.pos, lift, map.heightAt ?? null, map.camBlockedAt ? (x, z, r, y) => map.camBlockedAt(x, z, y) : null, camFloor);   // the camera never sinks into the ground or the mountain, nor behind a wall
    days?.update(dt); cinema.update(dt, map);
    roadStory.update(dt, map, p);   /* the high road's top: the view and the title */
    if (cam.firstPerson !== fpShown) { fpShown = cam.firstPerson; hero.root.visible = !fpShown && !player.state.dead; }   // first person: Eldrin's own body out of the way
    const ceil = map.cameraCeiling?.(p.pos.x, p.pos.z, p.pos.y);   // under a cave roof: pull in below it
    if (ceil != null && camera.position.y > ceil) { const t = cam.target; camera.position.lerpVectors(t, camera.position, Math.max(0.2, (ceil - t.y) / (camera.position.y - t.y))); camera.lookAt(t); }
    setCut(camera.position, p.pos, !cam.firstPerson);
    if (gatherText && !hud.ui.prompt.textContent && (gatherText !== WHISTLE_TEXT || whistleHint(p))) { hud.ui.prompt.textContent = gatherText; hud.ui.prompt.style.opacity = 1; }
    if (map.levelName && !p.hop && p.vy === 0) {
        const lv = map.levelName(p.pos.y);
        if (lv !== lastLevel) { hud.banner(`${map.name} — ${lv}`); lastLevel = lv; }
    }
    /* (2026-12-06, the user: mobs come at you while "Loading the world…" still shows) behind the loading sigil the world
       lives on, but nothing sees you: its creatures get a ghost of you, as on the title screen */
    const booting = !document.body.classList.contains('booted');
    map.update(simT, dt, booting ? { ...ctx, player: { pos: p.pos, dead: true, speed: 0 }, hurtPlayer: () => false } : ctx);
    if (!map.streamStats) look.k = 0;   /* (indoors, a dungeon: none of the glade's look) */
    companions?.update(dt, map, camera);
    stepRim(dt, hero.root, map.hittables ?? [], p.pos);
    stepBeasts(dt, beastRoots(map), p.pos);
    if (!YOUTH) chapters?.update(dt, { ...ctx, t: simT });
    updateAmbience(dt, { outdoor: !booting && !!world.current?.terrain && !p.dead, umbral: map.plane === 'nythoria' || map.mood?.plane === 'nythoria', x: p.pos.x, y: p.pos.y, z: p.pos.z, hour: ctx.hour, weather: ctx.weather, wet: map.wading, swimming: !!map.swimming?.(p.pos.x, p.pos.z) });
    if (PROPHECY) prologue?.update(dt, { ...ctx, t: simT });
    updateEnemyMagic(dt, ctx);
    updateTorch(simT);   // enemy bolts in flight, their wards and the Void Aegis
    sweepPlates();
    fireballs.update(dt, map, map.hittables);
    loot.update(dt, player.state, map);
    archery.update(dt);
    throwing.update(dt);
    comboPlay.update(dt);
    travel.update(dt, map.fx ?? fireballs);
    crossing.update(dt, map.fx ?? fireballs);
    godSpells();
    // Shadow Veil: the hero half-vanishes while it lasts.
    { const veiled = player.state.veil > 0;
      if (veiled !== !!hero._veiled) {
        hero._veiled = veiled;
        hero.root.traverse(o => {
          if (!o.material) return;
          const m = o.material, u = m.userData;
          if (veiled) { u.veilT = m.transparent; u.veilO = m.opacity; m.transparent = true; m.opacity = 0.3; }
          else if (u.veilO !== undefined) { m.transparent = u.veilT; m.opacity = u.veilO; delete u.veilO; }
        });
      } }
    if (settings.god) { stats.health = stats.maxHealth; stats.mana = stats.maxMana; stats.vigor = stats.maxVigor; stats.vigorWinded = false; }   // god mode: endless
    // Footsteps: what is underfoot decides the sound.
    if (p.speed > 0.6 && !p.hop && !p.dead && p.vy === 0) sfx.step(map.weatherDef?.biome === 'snow' || map.id === 'the_summit' ? 'snow' : (map.terrain ? 'grass' : 'stone'), p.sprinting);
    hud.update(dt, { stats, player: p, camera, spell: player.activeSpell() });
    const c = clock();
    clockEl.textContent = `${clockRules.clockLabel(c.minutes)} · ${weatherRules.WEATHER[c.weather] ?? c.weather}${map.terrain ? ` · ${Math.round(WX.temp)}°` : ''}`;
    if (settings.showCoords) {   // Options → Coordinates: where you stand (x east, z south, height), metres
        const pp = player.state.pos;
        coordEl.textContent = `x ${Math.round(pp.x)} · z ${Math.round(pp.z)} · h ${Math.round(pp.y)}${world.id && world.id !== 'eldoria' ? ' · ' + world.id : ''}`;
        if ((coordT = (coordT ?? 0) - dt) <= 0) {   // (its place re-measured twice a second: the minimap and the clock move with the layout)
            coordT = 0.5; let b = clockEl.getBoundingClientRect().bottom; const mm = document.getElementById('minimap');
            const mr = mm?.getBoundingClientRect(); if (mr && mr.height > 0) b = Math.max(b, mr.bottom);
            coordEl.style.top = `${Math.round(b + 6)}px`;
        }
        coordEl.style.display = '';
    } else coordEl.style.display = 'none';
    if (archery.armed()) hud.ui.speed.textContent += `${hud.ui.speed.textContent ? ' · ' : ''}${archery.ready()} arrows ready (+${archery.spare()} in the satchel)`;
}

comfort = createComfort({ stats, hud, player });
companions = createCompanions({ player, stats, hud, coreOf, looks: { tavi: taviCast.look, elira: eliraCast.look }, online: () => net.targets().length > 1, allowed: m => !!(m?.terrain || m?.mapInfo?.dungeon) && document.body.classList.contains('booted') });
everyday = createEveryday({ player, hud, comfort, codex, onEvent: (k, d) => { days?.magic(k); questHooks.onEveryday?.(k, d); } });   /* (dry, move, still: game/everyday.js) */
questHooks.everyday = (sp, lvl) => everyday.cast(sp, lvl);
if (!YOUTH && (stats.flags.hero?.id ?? 'eldrin') === 'eldrin') for (const id of ['drying_wind', 'guiding_hand', 'stilling']) if (!(stats.spells?.[id] > 0)) stats.learnSpell(id);
talkStage = createTalkStage({ camera, player, body: () => model, hero: HERO_NAME, other: (name, at) => [...(companions?.list ?? []).map(c => ({ name: c.def.name, model: c.model, pos: c.pos, ok: c.shown && !c.down })), ...Object.values(days?.people ?? {}).map(c => ({ name: c.r.npc.name, model: c.model, pos: c.pos, ok: c.shown && c.map === world.current && !c.model.root.rotation.x }))].find(c => c.ok && c.name === name && Math.hypot(c.pos.x - at.x, c.pos.z - at.z) < 9) ?? null });
roadStory = createHighRoadStory({ stats, hud, camera, save: () => save(), active: PROPHECY });
addEventListener('pointerdown', () => { roadStory.tap(); cinema.tap(); });
cinema = createCinema({ camera, world, arms: on => { if (on) showWeapons(); else hero.setWeapons(null, null); } });
if (YOUTH) { registerYouth(stats); days = createYouth({ stats, hud, dialogue, quests, save: () => save(), player, world, cinema, looks: { sis: eliraCast.look, tavi: taviCast.look, sorel: sorelCast.look }, companions: () => companions, onChapter: () => finishStory('youth') }); }   /* (the end of what is written opens the Prophecy; the whole campaign's end, once all seven chapters are in) */
else if (PROPHECY && params.get('days') !== '0') { registerGladeDays(stats); days = createGladeDays({ stats, hud, dialogue, quests, save: () => save(), player, world, cinema, hands, everyday: () => everyday, onDone: () => prologue.enter(world.current, world.id) }); }
prologue = createPrologue({ stats, hud, dialogue, quests, save: () => save(), player, world, sfx, days, cinema });
chapters = createChapters({ stats, hud, dialogue, quests, save: () => save(), player, world, cam, cinema, relock: m => lockDoors(m, world.id) });
if (REGIONS[params.get('region')] || ['the_summit', 'thaloria', 'east_road', 'outdoor', 'sylvan_sanctuary', 'tower'].includes(params.get('region'))) world.enter(params.get('region'), 'start');   // the editor's "Play here"
else if (savedAt && world.maps && ['eldoria', 'nythoria', 'outdoor', 'tower', 'thaloria', 'east_road', 'the_summit', 'sylvan_sanctuary', 'citadel_library', 'forbidden_archive', 'youth_room', 'youth_class', ...Object.keys(DUNGEONS), ...Object.keys(interiorBuilders), ...Object.keys(REGIONS)].includes(savedAt.map)) world.enter(savedAt.map, null, savedAt);
else if (CUSTOM) {   // a hero of your own begins where they chose in the Forge (docs/3d/WORLD_PLAN.md): the Fields' village, the Shadow-Vale, or Thaloria's inn
    const where = heroDef.start ?? 'thaloria';
    if (where === 'fields') { stats.respawnPoint ??= { map: 'emerald_fields', spawn: 'village', label: "The Fields' village" }; world.enter('emerald_fields', 'village'); }
    else if (where === 'vale') { stats.respawnPoint ??= { map: 'nythoria', spawn: 'vale', label: 'The Shadow-Vale' }; world.enter('nythoria', 'vale'); }
    else if (where === 'ravenspire') { stats.respawnPoint ??= { map: 'nythoria', spawn: 'ravenspire', label: 'Ravenspire' }; world.enter('nythoria', 'ravenspire'); }   // Seraphina (A Tapestry of Souls)
    else if (where === 'ravenspire_east') { stats.respawnPoint ??= { map: 'nythoria', spawn: 'ravenspire_east', label: 'Near old Ravenspire' }; world.enter('nythoria', 'ravenspire_east'); }
    else if (where === 'rift') { stats.respawnPoint ??= { map: 'nythoria', spawn: 'place:The Great Rift', label: 'The Great Rift' }; world.enter('nythoria', 'place:The Great Rift'); }   // Anya: where Vorgos's tear cast her
    else world.enter('thaloria_inn', 'enter');   // wakes at the inn (the newcomer's story)
}
else if (YOUTH) world.enter('thaloria', 'youth_market');
else world.enter('outdoor', 'start');
{   /* a save made high in the air (in the drift, before 0.56.5): set down on the ground, not woken in the fog */
    const p = player.state, m = world.current;
    if (savedAt && m?.terrain && m.heightAt) { const g = m.groundAt?.(p.pos.x, p.pos.z, p.pos.y) ?? m.heightAt(p.pos.x, p.pos.z); if (p.pos.y > g + 12) { p.pos.y = g; p.vy = 0; p.fallFrom = null; } }
}
const loop = startLoop({ renderer, tick: dt => { perf.tickStart(); tick(dt); }, render: () => { perf.draw(() => renderer.render(world.current.scene, camera)); perf.frame(); } });

// Handle for headless checks.
window.__poc = {
    get everyday() { return everyday; }, get companions() { return companions; }, get cinema() { return cinema; }, get days() { return days; }, hands, get comfort() { return comfort; }, codex,
    climbTest: o => player.climb(o),
    look, setLook, fogCull, perf, measureLook: o => measureLook(perf, o),
    player: player.state, stats, input, cam, quality, save, skills, playerApi: player, quests,
    hints, get goal() { return mapView.goal(); },
    advance: s => loop.advance(s), renderer, camera, tickOnly: dt => tick(dt), showWeapons: () => showWeapons(), coreOf, debugMagic, get roadStory() { return roadStory; },
    hurtPlayer: player.hurt,
    mounts: { toggleMount: on => toggleMount(on), toggleBoat: (on, id) => toggleBoat(on, id), horse, VESSELS, get stables() { return stables; }, get cart() { return cart; }, get roadfolk() { return roadfolk; }, get underwater() { return underwater; }, get boatmen() { return boatmen; }, hiredBoat, net, dialogue },   /* (tests: riding and boats) */
    keys: input.keys,
    get maps() { return world.maps; },
    get map() { return world.current; },
    enterMap: (id, sp) => world.enter(id, sp),
    cast: () => input.press('cast'),
    setTime: h => { stats.gameMinutes = Math.floor((stats.gameMinutes ?? 0) / 1440) * 1440 + h * 60; },
    setWeather: w => { weatherOverride = w; },
    strike: () => input.press('strike'),
    hands, comboPlay, skillBook, comboBook, aiming, sight, scent, crossing, workNode, loot, inventory, sheet, hotbar, skills, archery, throwing, title, gathering, campfire, chests, mapView, travel, dialogue, shop, quests, codex, net, fireballs, aiming, options, slots, bountyBoard, SPELLS: spellsAll.SPELLS, player: player.state, playerApi: player,
};
