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
    return { displayName: b.name ? b.name.replace(/\s*\(.*\)$/, '') : `A house in ${town}`, tiles, sheetDecorations: [{ items }], portals: [{ x: doorX, y: GH - 1, label: `Outside` }], spawns: { chests, signs } };
}

// every building that asks for one, in every region: id → { def, region, door } (the region's door spawn: door:<id>)
export const TOWN_INTERIORS = {};
for (const def of Object.values(REGIONS)) (def?.buildings ?? []).forEach((b, i) => {
    if (!b?.interior) return;
    const id = `${def.id}_in_${i}`;
    TOWN_INTERIORS[id] = { def: makeRoom(id, b, b.interior, def.name ?? def.id), region: def.id };
});
export const townInteriorId = (regionId, i) => `${regionId}_in_${i}`;
