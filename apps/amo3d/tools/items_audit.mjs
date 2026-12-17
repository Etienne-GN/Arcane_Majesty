// node tools/items_audit.mjs — every wearable item checked against the 3D wardrobe (0.66 Raiment, the user: "all items
// have a 3d model, and when I equip them, they show up on the character"): an item that names a piece (`wear`) must name
// one that exists in its slot; an item with no `wear` only shows through the old name rules (head: hood/helm/hat; body:
// robe/tunic/armour/cloak) — anything else shows nothing. Lists what is missing; exits 1 if anything is.
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
const { items, weapons } = await vite.ssrLoadModule('@rules');
const { PART_CATALOG } = await vite.ssrLoadModule('/src/content/models/parts/index.js');
await vite.close();
const PART_OF = { head: 'headgear', body: 'torso', arms: 'arms', legs: 'legs', feet: 'feet', shoulders: 'shoulders', back: 'back', quiver: 'quiver', shirt: 'torso', trousers: 'legs' };
const legacy = (slot, it) => { const n = `${it.id} ${it.name}`.toLowerCase(); return slot === 'head' ? !!it.hatStyle || /cowl|hood|helm|hat|cap/.test(n) : slot === 'body' ? /robe|tunic|armou?r|mail|plate|hide|cloak/.test(n) : false; };
const rows = { ok: [], legacy: [], bad: [], none: [] };
for (const it of Object.values(items.ITEMS)) {
    const slot = it.slot; if (!slot || slot === 'weapon' || slot === 'offHand') continue;
    const part = it.wearSlot ?? PART_OF[slot];
    if (it.wear) { (part && PART_CATALOG[part]?.some(p => p.id === it.wear) ? rows.ok : rows.bad).push(`${slot.padEnd(9)} ${it.id} → ${part}:${it.wear}`); }
    else if (legacy(slot, it)) rows.legacy.push(`${slot.padEnd(9)} ${it.id} (${it.name})`);
    else rows.none.push(`${slot.padEnd(9)} ${it.id} (${it.name})`);
}
// The other way round: every piece that can be worn is some item (none, bare, ring2 and garment clones aside).
const { allBases, allJewelBases, NAMED } = (await import('../../../packages/rules/src/data/armoury.js'));   /* (0.66: the made pieces too, and each side's slot as its pair's) */
const madeDefs = [...allBases(), ...allJewelBases(), ...Object.keys(NAMED).map(k => `n.${k}`)].map(id => items.ITEMS[id]);
const worn = new Set([...Object.values(items.ITEMS), ...madeDefs].filter(it => it?.wear).map(it => `${it.wearSlot ?? PART_OF[it.slot]}:${it.wear}`));
const SIDE_OF = { shoulder_l: 'shoulders', shoulder_r: 'shoulders', arm_l: 'arms', arm_r: 'arms', wrist_l: 'wrist', wrist_r: 'wrist' };
for (const [slot, list] of Object.entries(PART_CATALOG)) {
    if (slot === 'ring2') continue;
    for (const p of list) if (!['none', 'bare'].includes(p.id) && !p.cloneOf && !worn.has(`${SIDE_OF[slot] ?? slot}:${p.id}`)) (rows.noItem ??= []).push(`${slot}:${p.id} (${p.label})`);
}
// Weapons and off-hand things: the kind they draw as must be one buildWeapon knows.
const { readFileSync } = await import('node:fs');
const drawn = new Set([...readFileSync(new URL('../src/content/models/weapons.js', import.meta.url), 'utf8').matchAll(/case '(\w+)'/g)].map(m => m[1]));
for (const it of Object.values(items.ITEMS)) {
    if (it.slot !== 'weapon' && it.slot !== 'offHand') continue;
    const t = it.slot === 'offHand' && !weapons.WEAPON_TYPES[it.weaponType] ? 'shield' : weapons.typeOf(it);
    if (it.id === 'torch' || drawn.has(t)) (rows.wpn ??= []).push(`${it.id} → ${t}`); else (rows.noWpn ??= []).push(`${it.slot.padEnd(9)} ${it.id} (${it.name}) → ${t}`);
}
// (0.66 Armoury I6) every weapon model the rules name is drawn: the list, and weapons.js's VARIANTS, agree
const { WEAPON_VARIANTS } = await import('../src/content/models/weaponList.js');
const varSrc = new Set([...readFileSync(new URL('../src/content/models/weapons.js', import.meta.url), 'utf8').matchAll(/^    '(\w+:\w+)': \(/gm)].map(m => m[1]));
const { armoury } = await (async () => { const v = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } }); const r = await v.ssrLoadModule('@rules'); await v.close(); return r; })();
const want = [...Object.entries(armoury.WEAPON_MODELS).flatMap(([t, ms]) => ms.slice(1).map(([m]) => `${t}:${m}`)), ...Object.entries(armoury.UNIQUE_WEAPONS).map(([id, u]) => `${weapons.typeOf(items.ITEMS[id])}:${u.model}`)];
for (const k of want) if (!varSrc.has(k) || !WEAPON_VARIANTS.includes(k)) (rows.noWpn ??= []).push(`model ${k} (not drawn or not listed)`);
for (const [k, label] of [['ok', 'shown (names a piece)'], ['legacy', 'shown only by the old name rules'], ['bad', 'names a piece that does not exist'], ['none', 'NOT SHOWN'], ['noItem', 'pieces with no item'], ['noWpn', 'weapons with no model']]) {
    const r = rows[k] ?? []; console.log(`\n${label}: ${r.length}`); for (const x of r) console.log('  ' + x);
}
console.log(`\nweapons drawn: ${rows.wpn?.length ?? 0}`);
process.exit(rows.bad.length || rows.none.length || rows.legacy.length || rows.noItem?.length || rows.noWpn?.length ? 1 : 0);
