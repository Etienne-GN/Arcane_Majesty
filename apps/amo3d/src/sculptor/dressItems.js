// The items a model can be dressed in, in the Sculptor's Outfit tab (docs/3d/SCULPTOR_DRESS_PLAN.md D1–D2, the user
// 2026-12-16: "choose a model, equip items on it, then choose among its equipped items which to edit"). An item put on
// is a part of the look, as the game puts it on (game/wardrobe.js wornLook): its part, its colours, its glow, the side
// asked for; the clothing it covers kept under it. The part keeps the item's id (`item`), so the Worn list names it.
import { items as itemRules, armoury as A, weapons as WP } from '@rules';
import { PART_CATALOG } from '../content/models/parts/index.js';
const PART_LABEL = new Map(Object.values(PART_CATALOG).flat().filter(p => p?.id && p.label).map(p => [p.id, p.label]));   /* (a plain part's own name: "Plate armour", not "armour") */
const plain = id => PART_LABEL.get(id) ?? id.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());

const { ITEMS } = itemRules;
const hex = c => `#${(c ?? 0x888888).toString(16).padStart(6, '0')}`;
const GLOWS = new Set(['epic', 'legendary', 'unique']);

/** Every item that shows on a body, at a tier (the made ones: one entry per model). → [{ id, name, cat, rarity }] */
export function catalogue(tier = 3) {
    const out = [], add = (id, cat) => { const d = ITEMS[id]; if (d) out.push({ id, name: d.name, cat, rarity: d.rarity ?? 'common' }); };
    for (const f of A.FAMILY_IDS) for (const s of A.ARMOUR_SLOTS) for (const m of A.MODELS[f][s]) add(A.baseId(f, s, m.id, tier), 'Armour');
    for (const s of ['shirt', 'trousers']) for (const m of A.CLOTHING[s]) add(A.clothId(s, m.id, tier), 'Clothing');
    for (const k of Object.keys(A.NAMED)) add(A.namedId(k), 'Named');
    for (const [t, ms] of Object.entries(A.WEAPON_MODELS)) for (const [m] of ms) add(A.weaponId(t, m, tier), 'Weapons');
    for (const k of Object.keys(A.NAMED_WEAPONS)) add(A.namedId(k), 'Named');
    for (const id of Object.keys(A.UNIQUE_WEAPONS)) add(id, 'Named');
    for (const [k, ms] of Object.entries(A.JEWELS)) for (const [m] of ms) add(A.jewelId(k, m, tier), 'Jewellery');
    for (const f of A.FAMILY_IDS) for (const [m] of A.CLOAKS) add(A.cloakId(f, m, tier), 'Cloaks');
    const made = new Set(out.map(o => o.id));
    for (const id of Object.keys(ITEMS)) {   /* the hand-made items (story pieces, old items): what shows */
        const d = ITEMS[id]; if (!d || made.has(id) || A.UNIQUE_WEAPONS[id]) continue;
        if (d.wear || d.slot === 'weapon' || (d.slot === 'offHand' && WP.typeOf({ ...d, slot: 'weapon' }) !== 'fists')) add(id, 'Other');
    }
    return out;
}

const CLOTHES = new Set([...A.CLOTHING.shirt, ...A.CLOTHING.trousers].map(m => m.wear).concat(['linen', 'peasant_shirt', 'tunic', 'trousers', 'linen_trousers', 'breeches', 'kilt', 'skirt', 'vest', 'doublet']));
const isArmour = e => !!(e?.item && A.FAMILIES[ITEMS[e.item]?.family]) || (!!e?.id && !CLOTHES.has(e.id) && e.id !== 'none' && e.id !== 'bare');
const UNDRESSED = { torso: { id: 'linen', colors: { primary: '#d8ccb0' } }, legs: { id: 'linen_trousers', colors: { primary: '#cfc2a4' } }, feet: { id: 'bare' }, arms: { id: 'bare' } };

/** Where an item goes on the look (a part slot), worn on `side` ('L' | 'R' | null: its own or the right). */
export function partOf(def, side = null) {
    if (!def) return null;
    if (def.slot === 'weapon' || def.slot === 'offHand') return side === 'L' || (def.slot === 'offHand') || WP.typeOf({ ...def, slot: 'weapon' }) === 'shield' && side !== 'R' ? 'left' : 'right';
    const L = side === 'L';
    if (def.slot === 'shoulders') return def.both ? 'shoulders' : L ? 'shoulder_l' : 'shoulder_r';
    if (def.slot === 'arms') return L ? 'arm_l' : 'arm_r';
    if (def.wearSlot === 'ring') return L ? 'ring2' : 'ring';
    if (def.wearSlot === 'wrist') return L ? 'wrist_l' : 'wrist_r';
    if (def.wearSlot) return def.wearSlot;
    return { shirt: 'torso', trousers: 'legs', body: 'torso', head: 'headgear', legs: 'legs', feet: 'feet', back: 'back', quiver: 'quiver', accessory: 'accessory' }[def.slot] ?? null;
}

/** The look with the item put on (a copy). */
export function equip(look, id, side = null) {
    const def = ITEMS[id], at = partOf(def, side); if (!at) return look;
    const L = JSON.parse(JSON.stringify(look)); L.parts ??= {};
    if (/^base_/.test(L.v2 ?? '')) delete L.v2;   /* (the bare base body is a model of its own: dressed, it is the base the wardrobe dresses) */
    const glow = GLOWS.has(def.rarity) ? { glow: def.rarity } : {};
    if (at === 'right' || at === 'left') {
        const type = WP.typeOf({ ...def, slot: 'weapon' }), two = WP.WEAPON_TYPES[type]?.hands === 2;
        L.parts[at] = { id: id === 'claymore' ? 'claymore' : type, accent: hex(def.color), model: def.weaponModel ?? null, item: id, ...(GLOWS.has(def.rarity) && def.rarity !== 'epic' ? glow : {}) };
        if (two) L.parts[at === 'right' ? 'left' : 'right'] = { id: 'none' };
        else { const o = L.parts[at === 'right' ? 'left' : 'right']; if (o?.item && WP.WEAPON_TYPES[WP.typeOf({ ...ITEMS[o.item], slot: 'weapon' })]?.hands === 2) L.parts[at === 'right' ? 'left' : 'right'] = { id: 'none' }; }
        return L;
    }
    const entry = { id: def.wear, colors: { ...(def.wearColors ?? {}) }, item: id, ...glow }, cur = L.parts[at];
    if (at === 'shoulders') { delete L.parts.shoulder_l; delete L.parts.shoulder_r; }
    if (at === 'shoulder_l' || at === 'shoulder_r') { if (L.parts.shoulders?.item && ITEMS[L.parts.shoulders.item]?.both) L.parts.shoulders = { id: 'none' }; }
    const cloth = def.slot === 'shirt' || def.slot === 'trousers';
    if ((at === 'torso' || at === 'legs') && cloth && isArmour(cur)) { cur.under = { id: entry.id, colors: entry.colors, item: id }; return L; }   /* (clothing under the armour worn) */
    if ((at === 'torso' || at === 'legs') && !cloth && cur && !isArmour(cur) && cur.id !== 'none') entry.under = { id: cur.id, colors: { ...(cur.colors ?? {}) }, ...(cur.item ? { item: cur.item } : {}) };
    else if ((at === 'torso' || at === 'legs') && !cloth && cur?.under) entry.under = cur.under;
    if (def.dress) L.parts.legs = { id: 'none' };   /* (a dress or a gown fills the trousers too) */
    L.parts[at] = entry;
    return L;
}

/** The look with what is worn at `at` taken off (the clothing under it shows again). */
export function takeOff(look, at) {
    const L = JSON.parse(JSON.stringify(look)), cur = L.parts?.[at]; if (!cur) return L;
    L.parts[at] = cur.under ? { ...cur.under } : at === 'right' || at === 'left' ? { id: 'none' } : { ...(UNDRESSED[at] ?? { id: 'none' }) };
    return L;
}

const LABEL = { torso: 'Chest', legs: 'Legs', feet: 'Feet', arms: 'Arms', arm_l: 'Left arm', arm_r: 'Right arm', shoulders: 'Shoulders', shoulder_l: 'Left shoulder', shoulder_r: 'Right shoulder',
    headgear: 'Head', neck: 'Neck', waist: 'Waist', cape: 'Cape', back: 'Back', accessory: 'Accessory', ring: 'Ring (right)', ring2: 'Ring (left)', wrist: 'Wrist', wrist_l: 'Left wrist', wrist_r: 'Right wrist',
    quiver: 'Quiver', right: 'Right hand', left: 'Left hand' };
const GARMENT = new Set(['torso', 'legs', 'feet', 'arms', 'arm_l', 'arm_r']);
/** A model's look with nothing on (the start of an outfit on a base, a body type or a look). */
export function bare(look, slots) {
    const L = JSON.parse(JSON.stringify(look)); L.parts = { ...Object.fromEntries(slots.map(k => [k, { id: k === 'arms' || k === 'feet' ? 'bare' : 'none' }])), right: { id: 'none' }, left: { id: 'none' } };
    return L;
}
/** What is on the model: [{ at, label, id, name, item, kind: 'garment' | 'piece' | 'weapon', under }] — nothing, bare and the hands empty left out. */
export function worn(look) {
    const out = [];
    for (const [at, e] of Object.entries(look?.parts ?? {})) {
        if (!e?.id || e.id === 'none' || e.id === 'bare') continue;
        const kind = at === 'right' || at === 'left' ? 'weapon' : GARMENT.has(at) ? 'garment' : 'piece';
        out.push({ at, label: LABEL[at] ?? at, id: e.id, item: e.item ?? null, name: e.item ? ITEMS[e.item]?.name ?? e.item : plain(e.id), kind, model: e.model ?? null,
            under: e.under?.id ? { id: e.under.id, name: e.under.item ? ITEMS[e.under.item]?.name : plain(e.under.id) } : null });
    }
    const order = Object.keys(LABEL);
    return out.sort((a, b) => order.indexOf(a.at) - order.indexOf(b.at));
}
/** Does the item go on a side (shoulder, arm, wrist, ring, a one-handed weapon)? */
export function sided(id) {
    const d = ITEMS[id]; if (!d) return false;
    if (d.slot === 'weapon') return WP.WEAPON_TYPES[WP.typeOf(d)]?.hands !== 2;
    return (d.slot === 'shoulders' && !d.both) || d.slot === 'arms' || d.wearSlot === 'wrist' || d.wearSlot === 'ring';
}
export { ITEMS };
