// Interiors for the towns of the open world (2026-12-02, TODO §10, the user: "interiors for the new towns"): a building in a
// region file with "interior": "<kind>" gets a door on its front wall (engine/region.js) into a room made here — an inn, a
// house, a barracks, a shop or a chapel, sized from the building and furnished from its kind, seeded so it is always the
// same room. Each room is a plain interior def (content/interior.js builds it: a tile grid, named furniture, the way out on
// the near wall, chests and signs). Game-only places (origin: game).
const REGIONS = import.meta.glob('./regions/*.json', { eager: true, import: 'default' });

const rngOf = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// the furniture of each kind: [name, x, y] in the room's own cells (x from the left wall, y from the far wall; the way
// out is in the middle of the near wall). W and H are the room's inner size; place() keeps the door's path clear.
const KINDS = {
    inn: (W, H, r) => [
        ...Array.from({ length: Math.max(2, W - 4) }, (_, i) => ['rail_post_bar', 1 + i, 1]),   // the bar along the far wall
        ['barrel_cluster', W - 1, 1], ['barrel', W - 2, 1], ['shelf_bottles', 1, 0],
        ...[[2, 4], [W - 3, 4], [2, H - 3], [W - 3, H - 3]].flatMap(([x, y]) => [['table', x, y], ['chair', x - 1, y], ['chair', x + 1, y]]),
        ['fire_barrel', 0, Math.floor(H / 2)], ['rug_red', Math.floor(W / 2), Math.floor(H / 2)], ['lamp_stand_bright', W - 1, Math.floor(H / 2)],
        ['bed', W - 1, H - 2], ['banner', Math.floor(W / 2), 0],
    ],
    house: (W, H, r) => [
        ['bed', W - 1, 1], ['dresser', W - 2, 0], ['table', 2, 2], ['chair', 1, 2], ['chair', 3, 2], ['bookshelf', 1, 0],
        ['rug_orange', Math.floor(W / 2), Math.floor(H / 2)], ['lamp', W - 1, H - 2], [r() < 0.5 ? 'crate_cabbage' : 'crate_potato', 0, H - 2], ['potted_flower', 0, 1], ['sack', 1, H - 1],
    ],
    barracks: (W, H, r) => [
        ...Array.from({ length: Math.max(2, Math.floor((W - 1) / 2)) }, (_, i) => ['bed', 1 + i * 2, 1]),
        ['table', Math.floor(W / 2), Math.floor(H / 2)], ['bench', Math.floor(W / 2), Math.floor(H / 2) + 1], ['banner', 1, 0], ['banner', W - 2, 0],
        ['barrel', 0, H - 2], ['lamp_stand', W - 1, Math.floor(H / 2)], ['crate', W - 1, H - 2],
    ],
    shop: (W, H, r) => [
        ['shelf', 1, 0], ['shelf', 3, 0], ['cabinet', W - 2, 0], ['table', Math.floor(W / 2), 2], ['crate_tomato', 0, 3], ['crate_cabbage', 0, 4],
        ['sack', W - 1, 3], ['sack', W - 1, 4], ['barrel', W - 1, H - 2], ['lamp', 1, H - 2], ['rug_mint', Math.floor(W / 2), Math.floor(H / 2) + 1],
    ],
    chapel: (W, H, r) => [
        ['table_altar', Math.floor(W / 2), 1], ['lamp_stand_bright', Math.floor(W / 2) - 2, 1], ['lamp_stand_bright', Math.floor(W / 2) + 2, 1], ['banner', Math.floor(W / 2), 0],
        ...Array.from({ length: Math.max(1, Math.floor((H - 5) / 2)) }, (_, i) => [['bench_tall', Math.floor(W / 2) - 2, 3 + i * 2], ['bench_tall', Math.floor(W / 2) + 2, 3 + i * 2]]).flat(),
        ['potted_flower', 0, 1], ['potted_flower', W - 1, 1],
    ],
};
// (2026-12-05, autonomous run 2 — TODO §10 "townsfolk inside the new rooms") who keeps each room: villagers (actors/villagers.js)
// placed in the room's cells. A shop's wares follow its name (the tailor sells clothes, the smithy arms and armour…).
const shopCatalog = n => /tailor/i.test(n) ? 'tailor' : /smith|armour|armory|armoury/i.test(n) ? 'armourer' : /book|scriptor|exchange|guild/i.test(n) ? 'guild' : /harbour|map/i.test(n) ? 'cartographer' : undefined;
const LINES = {
    patron: [['Mind the stew. The cook has opinions.', 'They say the roads were safer once. They always say that.'], ['One more, then home. That was three ago.', 'Heard a wolf howl on the way in. Big one.'], ['I came for the quiet. Then the singing started.', 'Strangers bring news. Got any?']],
    resident: [['Wipe your boots. Mud everywhere this time of year.', 'We keep to ourselves here. Mostly.'], ['Lost? The door is behind you.', 'My mother built this house with her own hands. Don\'t touch the shelf.'], ['If you are selling something, I have no coin.', 'Nights have been colder. Something in the air.']],
    soldier: [['Bunks are for the watch. Move along unless you are signing on.', 'Keep your blade sharp and your boots dry. The rest is luck.'], ['Double shifts again. Something stirs out there.', 'We drill at dawn. You look like you could use it.']],
    chaplain: [['Sit a while. The quiet does more than words.', 'Light a candle for whoever you left behind.'], ['The roads are hard. This roof is not.', 'Even the old tales speak of rest between the battles.']],
    child: [['Are you a real adventurer? Do you have a sword? Can I see?'], ['Mum says I can\'t go past the well. I went past the well.']],
};
function roomPeople(id, b, kind, W, H, r, town) {
    const pick = arr => arr[Math.floor(r() * arr.length)], cell = (x, y) => [1 + Math.max(0, Math.min(W - 1, x)), 1 + Math.max(0, Math.min(H - 1, y))];
    const P = (name, role, [x, y], facing, extra = {}) => ({ name, role, gx: x, gy: y, facing, ...extra });
    const mid = Math.floor(W / 2), out = [];
    if (kind === 'inn') {
        out.push(P(b.name ? `Keeper of ${b.name.replace(/\s*\(.*\)$/, '')}` : 'Innkeeper', 'innkeeper', cell(mid, 0), 0, { greeting: `Welcome to ${b.name ? b.name.replace(/\s*\(.*\)$/, '') : 'the inn'}. A bed and a hot meal for the night — 8 gold.`, price: 8 }));
        out.push(P('Patron', 'villager', cell(3, 5), Math.PI / 2, { lines: pick(LINES.patron), wander: 1.5 }));
        if (W > 9) out.push(P('Traveller', 'villager', cell(W - 4, H - 3), -Math.PI / 2, { lines: pick(LINES.patron), archetype: 'peasant' }));
    } else if (kind === 'shop') {
        const cat = shopCatalog(b.name ?? '');
        out.push(P(b.name ? b.name.replace(/^The /, '').replace(/^./, c => c.toUpperCase()) : 'Shopkeeper', 'merchant', cell(mid, 1), 0, { catalog: cat, greeting: cat === 'tailor' ? 'Cloth, cut and sewn here. Try anything on — gently.' : cat === 'armourer' ? 'Steel and leather, honest work. What do you need?' : cat === 'guild' ? 'Manuals, scrolls, the wisdom of better fighters than either of us.' : cat === 'cartographer' ? 'Charts of the coast and the roads. Never travel blind.' : 'Have a look. Fair prices, mostly.' }));
    } else if (kind === 'barracks') {
        out.push(P('Soldier', 'soldier', cell(mid, Math.floor(H / 2) - 1), Math.PI, { lines: pick(LINES.soldier) }));
        if (W > 10) out.push(P('Off-duty soldier', 'guard', cell(2, H - 3), Math.PI / 2, { lines: pick(LINES.soldier), wander: 2 }));
    } else if (kind === 'chapel') {
        out.push(P('Chaplain', 'villager', cell(mid, 2), Math.PI, { archetype: 'mage', lines: pick(LINES.chaplain) }));
    } else {
        out.push(P(b.name ? `${b.name.replace(/^The /, '').replace(/^./, c => c.toUpperCase())}'s keeper` : `A resident of ${town}`, 'villager', cell(2, 3), Math.PI / 2, { lines: pick(LINES.resident), wander: 1.5 }));
        if (r() < 0.35) out.push(P('Child', 'child', cell(W - 3, H - 3), Math.PI, { archetype: 'child', lines: pick(LINES.child), wander: 2 }));
    }
    return out;
}

const CHESTS = { inn: ['roasted_rabbit', 'fresh_milk', 'health_potion'], house: ['potato', 'carrot', 'wild_berries'], barracks: ['health_potion', 'mineral_ore', 'basic_arrow'], shop: ['herb_tea', 'mana_potion', 'reed_fibre'], chapel: ['health_potion', 'moonpetal', 'ancient_scroll'] };

function makeRoom(id, b, kind, town) {
    const r = rngOf(hash(id));
    // inside bigger than outside (as every game has it), a little: 1.5 cells to the metre of the footprint, within reason
    const W = Math.max(8, Math.min(16, Math.round((b.w ?? 6) * 1.5))), H = Math.max(7, Math.min(13, Math.round((b.d ?? 5) * 1.5)));
    const GW = W + 2, GH = H + 2, tiles = Array.from({ length: GH }, (_, y) => Array.from({ length: GW }, (_, x) => (x === 0 || y === 0 || x === GW - 1 || y === GH - 1 ? 1 : 0)));
    const doorX = Math.floor(GW / 2), used = new Set();
    const items = [];
    for (const [name, x, y] of (KINDS[kind] ?? KINDS.house)(W, H, r)) {
        const gx = 1 + Math.max(0, Math.min(W - 1, x)), gy = 1 + Math.max(0, Math.min(H - 1, y));
        if (Math.abs(gx - doorX) <= 1 && gy >= GH - 4) continue;   // (the way in kept clear)
        const k = `${gx},${gy}`; if (used.has(k)) continue; used.add(k);
        items.push({ name, x: gx, y: gy });
    }
    let cx = 1, cy = GH - 2; while (used.has(`${cx},${cy}`) && cx < GW - 2) cx++;   // the chest: by the near wall, left of the door
    const chests = [{ x: cx, y: cy, items: CHESTS[kind] ?? CHESTS.house }];
    const signs = b.signText ? [{ x: GW - 2, y: GH - 2, text: b.signText }] : [];
    const people = b.noPeople ? [] : roomPeople(id, b, kind, W, H, r, town).filter(p => { const k = `${p.gx},${p.gy}`; if (used.has(k)) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1]]) { const k2 = `${p.gx + dx},${p.gy + dy}`; if (!used.has(k2) && p.gx + dx > 0 && p.gx + dx < GW - 1 && p.gy + dy > 0 && p.gy + dy < GH - 1) { p.gx += dx; p.gy += dy; used.add(k2); return true; } } return false; } used.add(k); return true; });
    return { displayName: b.name ? b.name.replace(/\s*\(.*\)$/, '') : `A house in ${town}`, tiles, sheetDecorations: [{ items }], portals: [{ x: doorX, y: GH - 1, label: `Outside` }], spawns: { chests, signs }, people };
}

// every building that asks for one, in every region: id → { def, region, door } (the region's door spawn: door:<id>)
export const TOWN_INTERIORS = {};
for (const def of Object.values(REGIONS)) (def?.buildings ?? []).forEach((b, i) => {
    if (!b?.interior) return;
    const id = `${def.id}_in_${i}`;
    TOWN_INTERIORS[id] = { def: makeRoom(id, b, b.interior, def.name ?? def.id), region: def.id };
});
export const townInteriorId = (regionId, i) => `${regionId}_in_${i}`;
