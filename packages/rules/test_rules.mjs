// The rules boundary holds: everything in index.js imports in plain Node (no browser, no
// Phaser, no Three.js), and nothing in its import graph reaches for an engine package.
// Run: node packages/rules/test_rules.mjs
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
let failed = 0;
const check = (ok, msg) => { if (!ok) { failed++; console.error('  ✗', msg); } };

// 1. It all loads without a DOM.
const rules = await import('./index.js');
const names = Object.keys(rules);
check(names.length >= 50, `expected the full rules surface, got ${names.length} modules`);
for (const n of names) check(Object.keys(rules[n]).length > 0, `${n} exports nothing`);

// 2. No engine package anywhere in the import graph.
const FORBIDDEN = /from\s+['"](phaser|three|socket\.io-client)['"]/;
const seen = new Set();
function walk(file) {
    if (seen.has(file)) return;
    seen.add(file);
    const src = readFileSync(file, 'utf8');
    check(!FORBIDDEN.test(src), `${file.replace(resolve(here, '../..') + '/', '')} imports an engine package`);
    for (const m of src.matchAll(/(?:import|export)[^'"]*?from\s+['"](\.[^'"]+)['"]/g)) walk(resolve(dirname(file), m[1]));
}
walk(resolve(here, 'index.js'));

// 3. The pieces the 3D client relies on are where it expects them.
check(typeof rules.PlayerStats.PlayerStats === 'function', 'PlayerStats class');
check(typeof rules.movementRules.hopLanding === 'function', 'movementRules.hopLanding');
{ const M = rules.movementRules, s = { vigor: 100, maxVigor: 100 };
  check(M.blowCost('sword') === 5 && M.blowCost('sword', 1) === 15 && M.blowCost('greatsword', 1, true) === 22.5 && M.blowCost('dagger') === 3.5, 'blowCost: tap, charged, two-handed, light');
  check(M.spendBlow(s, 15) && s.vigor === 85, 'spendBlow spends');
  s.vigor = 4; check(M.spendBlow(s, 15) && s.vigor === 0 && s.vigorWinded, 'spendBlow: the last of it, then winded');
  check(!M.spendBlow(s, 5), 'spendBlow: winded → a weaker blow'); }
{ const C = rules.combos, st = {};
  const can = { skills: new Set(['cleave']), spells: new Set(['fireball']), elements: new Set(['fire']), offHand: null };
  const combo = { name: 'Down-up', weapon: 'sword', steps: [{ kind: 'attack', dir: 'down', hand: 'R' }, { kind: 'effect', id: 'fire' }, { kind: 'attack', dir: 'up', hand: 'R', charged: true }] };
  check(C.validate(combo, { level: 0, can }).length === 0, 'combos: a valid 3-step combo');
  check(C.validate({ ...combo, steps: [...combo.steps, combo.steps[0]] }, { level: 0, can }).some(e => /At most 3/.test(e)), 'combos: untrained → 3 steps');
  check(C.validate({ ...combo, steps: [{ kind: 'effect', id: 'ice' }] }, { can }).length >= 2, 'combos: ice unknown, no blow');
  { const t = { gold: 100, gameMinutes: 0, questLog: { q1: { status: 'completed' }, q2: { status: 'active' } } }, Q = { q1: { giver: 'smith' }, q2: { giver: 'smith' } };
    const rel = C.relationOf(t, 'smith', Q), c = C.trainCheck(t, 'mace', 4, rel), r = C.train(t, 'mace', 4, rel);
    check(rel === 1 && c.price === 34 && !r.reason && t.gold === 66 && t.gameMinutes === 60 && C.trainingOf(t, 'mace') === 1, 'combos: a training session (one quest done: 15% off, an hour)');
    t.comboTraining.mace = 4; check(C.trainCheck(t, 'mace', 4).reason === 'cap', 'combos: a trainer teaches up to his cap'); }
  { const t = {}, cb = { weapon: 'mace', steps: [{ kind: 'attack', dir: 'up', charged: true }, { kind: 'effect', id: 'fire' }, { kind: 'attack', dir: 'down', charged: true, lunge: true }] };
    check(C.hiddenOf(cb) === 'bell_ringer' && C.discover(t, cb) === 'bell_ringer' && C.discover(t, cb) === null, 'combos: a secret found once (effects between blows ignored)');
    let ready = false; for (let i = 0; i < C.PRACTICE_NEEDED; i++) ready = C.practise(t, cb);
    check(ready && !C.hiddenEffect(t, cb) && C.readyToReveal(t, 'mace')[0] === 'bell_ringer' && C.reveal(t, 'bell_ringer').status === 'knocked_out' && C.hiddenEffect(t, cb)?.ms === 4500, 'combos: practised, then revealed'); }
  { const atk = h => ({ kind: 'attack', dir: 'right', hand: h }), cb = { steps: [atk('R'), atk('L'), atk('L')] };
    check(C.pairOf('wand', 'sword') === 'grey' && C.pairOf('dagger', 'dagger') === 'twin_fangs' && C.pairOf('sword', 'axe') === null, 'combos: pairs either way round');
    const plain = C.comboCost(cb, { weapon: 'dagger', off: 'dagger' }).vigor, twin = C.comboCost(cb, { weapon: 'dagger', off: 'dagger', pair: 'twin_fangs' }).vigor;
    check(Math.abs(twin - plain * (2 + 0.75) / 3) < 1e-9 && C.pairBonus(C.PAIRS.grey, { kind: 'cast' }, atk('R')).dmg === 0.25, 'combos: a pair\'s alternation and the Grey\'s blow after a cast'); }
  check(C.stepsAt(4) === 7 && C.slotsAt(0) === 1 && C.slotsAt(4) === 3 && C.slotsAt(10) === 7, 'combos: steps and slots by training');
  const r1 = C.saveCombo(st, combo, { can }); check(r1.combo && st.combos.length === 1, 'combos: saved');
  check(C.saveCombo(st, { ...combo, name: 'Again' }, { can }).error, 'combos: one slot untrained');
  check(C.saveCombo(st, { ...r1.combo, name: 'Renamed' }, { can }).combo && st.combos[0].name === 'Renamed', 'combos: re-saved in place');
  const c = C.comboCost(combo, { weapon: 'sword' }); check(c.vigor === 20 && c.manaPerS === 3, 'combos: cost 5 + 15 Vigor, fire 3 mana/s');
  const run = C.startRun(st.combos[0]); C.nextStep(run); const s2 = C.nextStep(run); const s3 = C.nextStep(run);
  check(s2.kind === 'effect' && run.effects.has('fire') && s3.charged && run.done && !C.nextStep(run), 'combos: one step per press, the effect stays on');
  const b = C.effectBonus(run.effects); check(Math.abs(b.dmg - 1.15) < 1e-9 && b.statuses[0] === 'burning', 'combos: fire on the blows'); }
check(!!rules.spells.SPELLS.fireball, 'spells.SPELLS.fireball');
check(!!rules.enemies.ENEMY_TYPES.mirror_shade, 'enemies.ENEMY_TYPES.mirror_shade');
check(typeof rules.enemyAffinities.affinityMult === 'function', 'enemyAffinities.affinityMult');
check(!!rules.statuses.STATUS_DEFS.burning, 'statuses.STATUS_DEFS.burning');
check(typeof rules.SaveManager.SaveManager.save === 'function', 'SaveManager.save');

// 4. Skinning (0.63): hides leave the loot table; a perfect cut always takes them.
{ const T = rules.tradeSkills, { loot, skins } = T.splitSkins([{ id: 'deer_meat', chance: 0.8 }, { id: 'deer_hide', chance: 0.5 }]);
  check(loot.length === 1 && skins.length === 1 && skins[0].id === 'deer_hide', 'tradeSkills.splitSkins');
  check(T.skinRoll(skins, 'perfect', 1, () => 0.99).length === 1, 'tradeSkills.skinRoll perfect');
  check(T.skinRoll(skins, 'miss', 1, () => 0.99).length === 0, 'tradeSkills.skinRoll miss'); }

// 5. The Armoury (0.66): made ids resolve, rolls are stable, armour and drawbacks, proficiency, old saves' clothing.
{ const A = rules.armoury, { ITEMS } = rules.items, P = rules.PlayerStats.PlayerStats;
  check(A.allBases().length === 6 * 25 * 5 + 15 * 5 && A.allBases().every(id => ITEMS[id]?.name), 'every base resolves');
  const r = A.rollId('a.leather.body.hooded_jerkin.3', 'rare', 'abc12');
  check(ITEMS[r].rarity === 'rare' && JSON.stringify(ITEMS[r].stats) === JSON.stringify(A.resolveItem(r).stats) && / of the /.test(ITEMS[r].name), 'a roll: rare, stable, a suffix');
  check(ITEMS['a.nope.body.x.1'] === undefined && !('a.nope.body.x.1' in ITEMS) && !Object.keys(ITEMS).includes(A.allBases()[0]), 'bad ids: nothing; made ids not listed');
  check(A.suffixFor({ speed: 0.03 }) === 'of the Hare' && A.suffixFor({ armour: 8, stamina: 2 }) === 'of the Bear' && A.suffixFor({ intelligence: 3 }) === 'of the Owl', 'suffixes fit the stats');
  const eq = Object.fromEntries(A.ARMOUR_SLOTS.map(s => [s, `a.heavy_plate.${s}.${A.MODELS.heavy_plate[s][0].id}.4`]));
  const g1 = A.gearMods(eq, ITEMS), g10 = A.gearMods(eq, ITEMS, () => 10);
  check(g1.armour > 100 && g1.speedMult < 0.95 && g1.castMult > 1.2 && g10.armour > g1.armour && g10.castMult < 1.05, 'heavy plate: armour, drawbacks; proficiency 10 lifts them');
  check(A.afterArmour(30, g1.armour, 20) < 30 && A.afterArmour(30, 0, 20) === 30, 'armour cuts damage');
  check(ITEMS.linen_shirt.slot === 'shirt' && ITEMS.wool_trousers.slot === 'trousers' && ITEMS.plate_cuirass.family === 'heavy_plate' && ITEMS.plate_cuirass.armour > 0, 'hand-made items classified');
  const st = new P(); st.equipment.body = 'linen_shirt'; st.equipment.legs = 'wool_trousers'; st.sortClothing();
  check(st.equipment.shirt === 'linen_shirt' && st.equipment.trousers === 'wool_trousers' && !st.equipment.body && !st.equipment.legs, 'an old save: clothing to its slots');
  st.addItem('peasant_dress', 1); st.equipItem('peasant_dress');
  check(st.equipment.shirt === 'peasant_dress' && !st.equipment.trousers, 'a dress fills the trousers slot');
  st.addItem(r, 1); st.equipItem(r); check(st.equipment.body === r && st.gear().armour >= ITEMS[r].armour, 'a rolled piece worn');
  st.setTalents({}); for (let i = 0; i < 2000; i++) st.gainArmourPoints('hit');
  check(st.armourLevel('leather') === 3, 'proficiency capped untrained at 3');
  st.gold = 10000; const t = A.trainArmour(st, 'leather', 6); check(!t.reason && st.armourLevel('leather') === 4, 'a trainer raises the ceiling');
  const s2 = new P(); s2.equipment.shoulders = 'steel_pauldrons'; s2.equipment.wrist = 'heartwood_bracer'; s2.sortClothing();
  check(s2.equipment.shoulderL === 'steel_pauldrons' && s2.equipment.wristL === 'heartwood_bracer' && !('shoulders' in s2.equipment), 'an old save: shoulders and wrist to the left');
  for (const id of ['a.light_plate.shoulders.round.2', 'a.heavy_plate.shoulders.spiked.3', 'a.leather.arms.bracers.1']) s2.addItem(id, 1);
  s2.equipItem('a.light_plate.shoulders.round.2', 'R'); s2.equipItem('a.leather.arms.bracers.1');
  check(s2.equipment.shoulderR === 'a.light_plate.shoulders.round.2' && s2.equipment.armL === 'a.leather.arms.bracers.1', 'a side asked for, the free side');
  s2.addItem('a.cloth.shoulders.mantle_fur.2', 1); s2.equipItem('a.cloth.shoulders.mantle_fur.2');
  check(s2.equipment.shoulderL === 'a.cloth.shoulders.mantle_fur.2' && !s2.equipment.shoulderR, 'a mantle covers both shoulders');
  check(ITEMS['a.light_plate.shoulders.round.2'].armour * 2 <= A.armourOf('light_plate', 'shoulders', 2, 'common', true) + 1, 'one side: half the armour');
  const named = Object.keys(A.NAMED).map(A.namedId);
  check(named.length === 30 && named.every(id => ITEMS[id]?.named && ITEMS[id].effect && (ITEMS[id].rarity === 'epic' || ITEMS[id].rarity === 'legendary')), 'the 30 named pieces resolve, with their effect');
  for (const f of A.FAMILY_IDS) check(named.filter(id => ITEMS[id].family === f && ITEMS[id].rarity === 'epic').length === 4 && named.filter(id => ITEMS[id].family === f && ITEMS[id].rarity === 'legendary').length === 2, `${f}: 4 Epic, 2 Legendary`);
  const plain = A.gearMods({ body: 'a.heavy_plate.body.engraved.5' }, ITEMS, () => 10), crys = A.gearMods({ body: 'n.crystal_plate' }, ITEMS, () => 10);
  check(crys.armour > plain.armour * 1.1, 'a named effect: +10% armour');
  check(A.gearMods({ feet: 'n.long_road' }, ITEMS, () => 10).vigorMult < 1, 'a named effect: less Vigor');
  let rolls = 0; for (let i = 0; i < 400; i++) rolls += A.armourDrop(25, { rand: Math.random }).length;
  const e = A.armourDrop(45, { elite: true, rand: () => 0 });
  check(rolls > 5 && rolls < 60 && e.length === 4 && ITEMS[e[0].id]?.tier === 5 && ITEMS[e[1].id]?.made && ITEMS[e[2].id]?.slot === 'weapon' && ITEMS[e[3].id]?.rarity === 'legendary', 'armour drops: now and then; a high elite, a named one');
  check(rules.items.ARMOURER_CATALOG.some(e => e.id.startsWith('a.mail.')) && rules.items.TAILOR_CATALOG.some(e => e.id.startsWith('c.')) && rules.items.TAILOR_CATALOG.every(e => ITEMS[e.id]), 'shops sell the bases and clothing');
  /* I6 weapons: every made base resolves, rolls add lines, Uniques and the new Legendaries */
  const wb = A.allWeaponBases();
  check(wb.length === 195 && wb.every(id => ITEMS[id]?.slot === 'weapon' && ITEMS[id].weaponType && ITEMS[id].weaponModel), 'weapons: 195 made bases resolve');
  const wr = ITEMS['w.sword.broad.3~r123'];
  check(wr?.rarity === 'rare' && wr.enchant && Object.keys(wr.stats).length >= 2 && ITEMS['w.sword.broad.3~r123'].name === wr.name, 'weapons: a rare roll — more lines, an enchant, the same every time');
  check(Object.entries(A.UNIQUE_WEAPONS).every(([id, u]) => ITEMS[id]?.rarity === 'unique' && ITEMS[id].weaponModel === u.model && ITEMS[id].effect), 'weapons: the 8 old legendaries are Uniques with their own model');
  check(Object.keys(A.NAMED_WEAPONS).every(k => ITEMS[`n.${k}`]?.rarity === 'legendary' && ITEMS[`n.${k}`].slot === 'weapon' && ITEMS[`n.${k}`].mods), 'weapons: the 8 new Legendaries resolve');
  check(A.gearMods({ weapon: 'dagger_of_the_void' }, ITEMS).crit >= 0.08, 'weapons: a Unique effect counts');
  let lw = 0; for (let i = 0; i < 50; i++) lw += ITEMS[A.lootWeapon(3)]?.slot === 'weapon' ? 1 : 0;
  check(lw === 50 && rules.items.MERCHANT_CATALOG.some(e => e.id.startsWith('w.')), 'weapons: loot rolls resolve; the merchant sells them');
  /* I7 jewellery and cloaks */
  const jb = A.allJewelBases();
  check(jb.length === 130 && jb.every(id => ITEMS[id]?.wear && ITEMS[id].wearSlot && Object.keys(ITEMS[id].stats).length === 1), 'jewellery and cloaks: 130 bases resolve');
  const rr = ITEMS['j.ring.signet.3~rq1'];
  check(rr?.rarity === 'rare' && Object.keys(rr.stats).length + (rr.armour ? 1 : 0) === 3 && rr.slot === 'accessory' && rr.wearSlot === 'ring', 'jewellery: a rare roll, three lines, a ring');
  check(ITEMS['k.mail.hooded_cloak.2']?.slot === 'back' && !ITEMS['k.mail.hooded_cloak.2'].family, 'cloaks: on the back, no armour family (no drawback)');
  let lj = 0; for (let i = 0; i < 60; i++) lj += ITEMS[A.lootJewel(2)]?.made ? 1 : 0;
  check(lj === 60 && rules.items.MERCHANT_CATALOG.some(e => e.id.startsWith('j.')) && rules.items.TAILOR_CATALOG.some(e => e.id.startsWith('k.')), 'jewellery and cloaks: loot resolves; sold by the merchant and the tailor'); }

console.log(failed ? `rules: ${failed} problem(s)` : `rules: ${names.length} modules, ${seen.size} files, engine-free ✓`);
process.exit(failed ? 1 : 0);
