// Dressing a character (2026-12-09, the Forge and the Sculptor made one workshop): the panels that change a look — the
// body (preset, body type, race, height, build, skin), the face, the hair, every worn slot's item, colours and finish, the
// hands — with archetypes and randomize. Shared by the Forge's in-game hero creator (forge.html?mode=create) and the
// Sculptor's Dress tab. It knows nothing of the page: it reads and changes ctx.look() in place and calls
// ctx.changed(full) after — full: the slot list or the panel must be drawn again too.
import * as THREE from 'three';
import { BODY_PRESETS, RACES, HANDHELD, HAND_ITEM, PART_SLOTS, normalizeLook } from '../content/models/look.js';
import { PART_CATALOG, partDef } from '../content/models/parts/index.js';
import { HAIR_STYLES, FACIAL_STYLES } from '../content/models/parts/hair.js';
import { FINISHES } from '../content/models/v2/wardrobe.js';
import { ARCHETYPES, ARCHETYPE_ORDER } from '../content/models/archetypes.js';
import { BODY_TYPES, sexOfPreset } from '../content/models/v2/bodyTypes.js';

export const SLOT_LABELS = {
    body: 'Body', face: 'Face', hair: 'Hair', facialHair: 'Facial hair',
    torso: 'Torso', legs: 'Legs', feet: 'Feet', arms: 'Arms', shoulders: 'Shoulders',
    waist: 'Waist', neck: 'Neck', headgear: 'Headgear', cape: 'Cape', back: 'Back',
    accessory: 'Accessory', ring: 'Ring', ring2: 'Second ring', wrist: 'Wrist', quiver: 'Quiver', left: 'Left hand', right: 'Right hand',
};
export const RAIL_GROUPS = [
    ['Body', ['body', 'face', 'hair', 'facialHair']],
    ['Worn', ['headgear', 'torso', 'legs', 'feet', 'arms', 'shoulders', 'waist', 'neck', 'cape', 'back', 'quiver', 'accessory', 'ring', 'wrist']],
    ['Hands', ['left', 'right']],
];
const COLOR_LABELS = { primary: 'Main', collar: 'Collar', trim: 'Trim', vest: 'Vest', shirt: 'Shirt', leather: 'Leather', steel: 'Steel', dark: 'Dark', sleeve: 'Sleeve', accent: 'Accent', fur: 'Fur', mail: 'Mail', fletch: 'Fletching' };
const HAND_TILE = { staff: '#6b4a2b', wand: '#6b4a2b', sword: '#c9d3e0', greatsword: '#c9d3e0', claymore: '#c9d3e0', dagger: '#c9d3e0', axe: '#8d99a6', mace: '#8d99a6', spear: '#8d99a6', halberd: '#8d99a6', bo: '#6b4a2b', bow: '#6b4a2b', crossbow: '#6b4a2b', shield: '#8f2630' };
export const title = s => (s ? s[0].toUpperCase() + s.slice(1).replace(/_/g, ' ') : '');

// ---------- small DOM helpers ----------
export const el = (tag, attrs = {}, text) => { const e = document.createElement(tag); Object.assign(e, attrs); if (text != null) e.textContent = text; return e; };
export function chipRow(pairs, getActive, onPick) {
    const wrap = el('div', { className: 'chips' });
    const draw = () => { wrap.textContent = ''; for (const [value, label] of pairs) { const c = el('span', { className: `chip${getActive() === value ? ' on' : ''}` }, label); c.onclick = () => { onPick(value); draw(); }; wrap.append(c); } };
    draw(); return wrap;
}
export function colorField(label, value, onInput) { const l = el('label', {}, label), i = el('input', { type: 'color', value }); i.oninput = () => onInput(i.value); l.append(i); return l; }
export function textField(label, value, onInput) { const l = el('label', {}, label), i = el('input', { type: 'text', value: value ?? '' }); i.oninput = () => onInput(i.value); l.append(i); return l; }
export function slider(label, value, min, max, onInput) { const l = el('label', {}, label), i = el('input', { type: 'range', min, max, step: 0.01, value }); i.oninput = () => onInput(Number(i.value)); l.append(i); return l; }

/**
 * ctx: { look() → the look (changed in place), changed(full), slot() / setSlot(id): the slot shown,
 *        bodyShapes(): the Library's body clones [{ id, name, body: { sex } }] (optional) }
 */
export function createDresser(ctx) {
    const L = () => ctx.look();
    const partList = slot => (slot === 'left' || slot === 'right' ? HANDHELD : PART_CATALOG[slot] ?? []);
    const currentId = slot => L().parts[slot]?.id ?? 'none';
    const currentItem = slot => {
        const lk = L();
        if (slot === 'body') return `${RACES[lk.body.race]?.label ?? 'Human'} · ${BODY_PRESETS[lk.body.preset]?.label ?? 'Adult'}`;
        if (slot === 'face') return 'Eyes';
        if (slot === 'hair') return title(lk.hair.style);
        if (slot === 'facialHair') return title(lk.facialHair.style);
        if (slot === 'left' || slot === 'right') return HAND_ITEM[currentId(slot)]?.label ?? 'None';
        return partDef(slot, currentId(slot))?.label ?? 'None';
    };
    function selectItem(slot, item) {
        if (!item) return;
        const lk = L(); lk.parts[slot] = { id: item.id };
        if (item.colors) lk.parts[slot].colors = { ...item.colors };
        if ((slot === 'left' || slot === 'right') && item.id !== 'none') lk.parts[slot].accent = '#7ff5e6';
        ctx.changed(true);
    }
    function setColor(slot, key, value) {
        const lk = L();
        if (slot === 'left' || slot === 'right') lk.parts[slot].accent = value;
        else { const part = lk.parts[slot] ??= {}; part.colors = { ...(part.colors ?? {}), [key]: value }; }
        ctx.changed(false);
    }
    function bodySection() {
        const frag = document.createDocumentFragment(), lk = L();
        frag.append(el('h2', { id: 'slot-heading' }, 'Body'));
        const presets = Object.keys(BODY_PRESETS).filter(id => !BODY_PRESETS[id].legacy || lk.body.preset === id).map(id => [id, BODY_PRESETS[id].label]);
        frag.append(chipRow(presets, () => lk.body.preset, id => { lk.body.preset = id; if (lk.body.shape && !types().some(([t]) => t === lk.body.shape)) delete lk.body.shape; ctx.changed(true); }));
        // the body type (2026-12-09): the base, then this, then the character's own
        const types = () => [...BODY_TYPES.filter(([, , sx]) => sx === sexOfPreset(lk.body.preset)).map(([id, name]) => [id, name]), ...(ctx.bodyShapes?.() ?? []).filter(c => (c.body?.sex ?? sexOfPreset(c.body?.preset)) === sexOfPreset(lk.body.preset)).map(c => [c.id, c.name])];
        frag.append(el('h2', {}, 'Body type'));
        frag.append(chipRow([['', 'The base'], ...types()], () => lk.body.shape ?? '', id => { if (id) lk.body.shape = id; else delete lk.body.shape; ctx.changed(true); }));
        frag.append(el('h2', {}, 'Race'));
        frag.append(chipRow(Object.keys(RACES).map(id => [id, RACES[id].label]), () => lk.body.race ?? 'human', id => {   // a race brings its colours (still changeable)
            const R = RACES[id]; lk.body.race = id; lk.body.skin = R.skin; lk.face = { ...(lk.face ?? {}), eyes: R.eyes }; lk.hair = { ...(lk.hair ?? {}), color: R.hair }; ctx.changed(true);
        }));
        if (RACES[lk.body.race]?.lore) frag.append(el('div', { className: 'hint' }, RACES[lk.body.race].lore));
        if (lk.body.race === 'werewolf') frag.append(chipRow([['human', 'Human form'], ['wolf', 'Wolf form']], () => (lk.body.wolf ? 'wolf' : 'human'), v => { lk.body.wolf = v === 'wolf'; ctx.changed(true); }));   // preview only
        frag.append(slider('Height', lk.body.height, 0.85, 1.15, v => { lk.body.height = v; ctx.changed(false); }));
        frag.append(slider('Build', lk.body.width, 0.85, 1.2, v => { lk.body.width = v; ctx.changed(false); }));
        frag.append(colorField('Skin', lk.body.skin, v => { lk.body.skin = v; ctx.changed(false); }));
        return frag;
    }
    function faceSection() {
        const frag = document.createDocumentFragment(), F = L().face;
        frag.append(el('h2', { id: 'slot-heading' }, 'Face'));
        frag.append(colorField('Eye colour', F.eyes, v => { F.eyes = v; ctx.changed(false); }));
        const row = (label, pairs, key, dflt) => { frag.append(el('div', { className: 'hint' }, label)); frag.append(chipRow(pairs, () => F[key] ?? dflt, v => { F[key] = v; ctx.changed(false); })); };
        row('Brows', [['normal', 'Normal'], ['thick', 'Thick'], ['thin', 'Thin'], ['none', 'None']], 'brows', 'normal');
        row('Scar', [['none', 'None'], ['eye', 'Over the eye'], ['cheek', 'Cheek'], ['lip', 'Lip'], ['cross', 'Crossed']], 'scar', 'none');
        row('Age', [['none', 'Smooth'], ['lines', 'Lined'], ['deep', 'Weathered']], 'age', 'none');
        frag.append(el('div', { className: 'hint' }, 'Eyes'));
        frag.append(chipRow([['plain', 'Plain'], ['glow', 'Glowing']], () => (F.eyeGlow ? 'glow' : 'plain'), v => { F.eyeGlow = v === 'glow'; ctx.changed(false); }));
        return frag;
    }
    function hairSection(key, heading, styles) {
        const frag = document.createDocumentFragment(), H = L()[key];
        frag.append(el('h2', { id: 'slot-heading' }, heading));
        frag.append(chipRow(styles.map(s => [s, title(s)]), () => H.style, v => { H.style = v; ctx.changed(true); }));
        frag.append(colorField('Colour', H.color, v => { H.color = v; ctx.changed(false); }));
        return frag;
    }
    function itemGrid(slot) {
        const grid = el('div', { className: 'grid' }), lk = L();
        for (const item of partList(slot)) {
            const selected = currentId(slot) === item.id;
            const card = el('button', { className: `card${selected ? ' on' : ''}`, type: 'button' });
            const tile = el('span', { className: `tile${item.id === 'none' ? ' none' : ''}` });
            if (item.id !== 'none') tile.style.background = selected ? (lk.parts[slot]?.colors?.primary ?? lk.parts[slot]?.accent ?? HAND_TILE[item.id] ?? '#3a3342') : (item.colors?.primary ?? HAND_TILE[item.id] ?? '#3a3342');
            const label = el('span', { className: 'label' }, item.label);
            if (item.id !== 'none' && (item.colors || HAND_TILE[item.id])) label.append(el('span', { className: 'meta' }, item.colors ? 'cloth' : 'weapon'));
            card.append(tile, label); card.onclick = () => selectItem(slot, item); grid.append(card);
        }
        return grid;
    }
    function colorSection(slot) {
        const part = L().parts[slot] ?? {};
        if (slot === 'left' || slot === 'right') {
            if (!part.id || part.id === 'none') return null;
            const frag = document.createDocumentFragment(); frag.append(el('h3', {}, 'Colour'), colorField('Accent', part.accent ?? '#7ff5e6', v => setColor(slot, 'accent', v))); return frag;
        }
        const item = partDef(slot, part.id), keys = Object.keys({ ...(item?.colors ?? {}), ...(part.colors ?? {}) });
        if (!keys.length) return null;
        const frag = document.createDocumentFragment(), wrap = el('div', { className: 'swatches' });
        frag.append(el('h3', {}, 'Colours'));
        for (const k of keys) { const value = part.colors?.[k] ?? item?.colors?.[k]; if (value) wrap.append(colorField(COLOR_LABELS[k] ?? title(k), value, v => setColor(slot, k, v))); }
        frag.append(wrap); return frag;
    }
    /** The panel of the slot shown (ctx.slot()). */
    function slotSection() {
        const frag = document.createDocumentFragment(), s = ctx.slot(), lk = L();
        if (s === 'body') { frag.append(bodySection()); return frag; }
        if (s === 'face') { frag.append(faceSection()); return frag; }
        if (s === 'hair') { frag.append(hairSection('hair', 'Hair', HAIR_STYLES)); return frag; }
        if (s === 'facialHair') { frag.append(hairSection('facialHair', 'Facial hair', FACIAL_STYLES)); return frag; }
        frag.append(el('h2', { id: 'slot-heading' }, SLOT_LABELS[s]));
        frag.append(itemGrid(s));
        const colors = colorSection(s); if (colors) frag.append(colors);
        if (s === 'torso' && lk.parts.torso?.id && lk.parts.torso.id !== 'none') {   // the garment's finish (the new bodies)
            frag.append(el('h3', {}, 'Finish'));
            frag.append(chipRow(FINISHES.map(f => [f, title(f)]), () => lk.parts.torso.finish ?? 'plain', v => { lk.parts.torso.finish = v; ctx.changed(false); }));
        }
        if (s === 'left' || s === 'right') frag.append(el('div', { className: 'note' }, 'Both hands use the same catalogue. A shield rides the forearm and can go in either hand.'));
        return frag;
    }
    /** The slots as chips by group (a phone's compact list — the Sculptor's Dress tab), each with what it holds. */
    function slotChips(only = null) {   /* (only: the groups to show — the Sculptor's Dress tab splits Body from what is worn) */
        const frag = document.createDocumentFragment();
        for (const [group, slots] of RAIL_GROUPS) {
            if (only && !only.includes(group)) continue;
            if (only?.length !== 1) frag.append(el('h3', {}, group));
            const wrap = el('div', { className: 'chips' });
            for (const s of slots) { const c = el('span', { className: `chip${ctx.slot() === s ? ' on' : ''}`, title: currentItem(s) }, SLOT_LABELS[s]); c.onclick = () => ctx.setSlot(s); wrap.append(c); }
            frag.append(wrap);
        }
        return frag;
    }
    function archetypeChips(onLoad) {
        return chipRow(ARCHETYPE_ORDER.map(id => [id, ARCHETYPES[id].label]), () => '', id => { const a = ARCHETYPES[id]; if (!a) return; const lk = normalizeLook(JSON.parse(JSON.stringify(a.look))); onLoad(lk, a); ctx.changed(true); });
    }
    return { slotSection, slotChips, currentItem, selectItem, archetypeChips, randomize: locks => randomize(L(), locks) };
}

// ---------- randomize ----------
const pick = a => a[Math.floor(Math.random() * a.length)];
const hsl = (h, s, l) => `#${new THREE.Color().setHSL((h + 1) % 1, s, l).getHexString()}`;
const shade = (hex, f) => `#${new THREE.Color(hex).multiplyScalar(f).getHexString()}`;
export function randomize(look, locks = new Set()) {
    const SKIN = ['#f1c9a5', '#e2b48f', '#c98f6a', '#a8704a', '#7a4e32', '#5a3a26'];
    const HAIR = ['#1a1410', '#3a2418', '#5a3a22', '#8a5a2a', '#d9b25a', '#a8452a', '#8a8a8a', '#e8e4da'];
    const EYES = ['#5ab8f0', '#4fd06a', '#8a6a3a', '#3a5a8a', '#9a7a4a', '#7a3ac0'];
    const LEATHER = ['#5a3520', '#6e4a2c', '#3a2a1a', '#4a2e1c'];
    const CLOTH = ['#8f2630', '#283a5e', '#3d5136', '#4a2450', '#6a5a4a', '#7a4a2a', '#2a4a4a', '#5a4a6a'];
    const TRIM = ['#d4a84a', '#c8ccd4', '#b87333', '#c9a84e'];
    const hue = Math.random();
    if (!locks.has('body')) {
        look.body.preset = pick(['adult_male', 'adult_male', 'adult_female', 'adult_female', 'child_male', 'child_female', 'elder_male', 'elder_female']);
        look.body.height = +(0.95 + Math.random() * 0.1).toFixed(2); look.body.width = +(0.95 + Math.random() * 0.1).toFixed(2); look.body.skin = pick(SKIN);
        delete look.body.shape;
    }
    if (!locks.has('face')) look.face.eyes = pick(EYES);
    if (!locks.has('hair')) { look.hair.style = pick(HAIR_STYLES); look.hair.color = pick(HAIR); }
    if (!locks.has('facialHair')) { look.facialHair.style = pick(FACIAL_STYLES); look.facialHair.color = look.hair.color; }
    const noneChance = { headgear: 0.45, cape: 0.55, back: 0.35, accessory: 0.6, neck: 0.4, shoulders: 0.15 };
    for (const slot of PART_SLOTS) {
        if (slot === 'left' || slot === 'right' || locks.has(slot)) continue;
        const list = PART_CATALOG[slot], none = Math.random() < (noneChance[slot] ?? 0.03);
        const item = none ? list.find(i => i.id === 'none') : pick(list.filter(i => i.id !== 'none'));
        const entry = { id: item.id };
        if (item.colors) {
            entry.colors = { ...item.colors };
            if (slot === 'torso') { entry.colors.primary = hsl(hue + Math.random() * 0.12, 0.4 + Math.random() * 0.2, 0.2 + Math.random() * 0.14); entry.colors.collar = shade(entry.colors.primary, 0.55); if (entry.colors.sleeve) entry.colors.sleeve = entry.colors.primary; }
            if (slot === 'legs' && item.id === 'skirt') entry.colors.primary = pick(CLOTH);
            if (slot === 'feet') entry.colors.primary = pick(LEATHER);
            if (slot === 'waist') entry.colors.primary = item.id === 'sash' ? pick(CLOTH) : pick(LEATHER);
            if (slot === 'back') entry.colors.primary = pick(LEATHER);
            if (slot === 'shoulders') entry.colors.primary = item.id === 'steel_pauldrons' ? pick(['#8d99a6', '#7a808a', '#5a6070']) : pick(LEATHER);
            if (slot === 'arms') { entry.colors.sleeve = look.parts.torso?.colors?.primary ?? pick(CLOTH); entry.colors.primary = pick(LEATHER); }
            if (entry.colors.trim && !['headgear', 'accessory', 'neck'].includes(slot)) entry.colors.trim = pick(TRIM);
            if (slot === 'headgear' && item.id === 'wizard_hat') entry.colors.trim = '#ffcf6a';
        }
        look.parts[slot] = entry;
    }
    if (!locks.has('right')) { const weapons = HANDHELD.filter(i => !['none', 'shield'].includes(i.id)); look.parts.right = { id: pick(weapons).id, accent: hsl(hue, 0.6, 0.75) }; }
    if (!locks.has('left')) { const id = pick(['none', 'none', 'shield', 'shield', 'dagger', 'sword']); look.parts.left = id === 'none' ? { id } : { id, accent: hsl(hue + 0.5, 0.5, 0.6) }; }
}

/** The dressing panel's look, for a page that does not have the Forge's own stylesheet (the Sculptor). */
export const DRESSER_CSS = `
.dz h2 { font-weight: normal; font-size: 12px; letter-spacing: .16em; text-transform: uppercase; opacity: .65; margin: 14px 0 6px; }
.dz h3 { font-weight: normal; font-size: 11px; letter-spacing: .18em; text-transform: uppercase; opacity: .45; margin: 10px 0 4px 2px; }
.dz label { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 14px; margin: 6px 0; }
.dz input[type=text], .dz textarea, .dz select { font: 14px Georgia, serif; background: #1a1410; color: #eee6d2; border: 1px solid #f3d88b55; border-radius: 4px; padding: 5px; }
.dz textarea { width: 100%; box-sizing: border-box; }
.dz input[type=range] { flex: 1; accent-color: #f3d88b; }
.dz .chips { display: flex; flex-wrap: wrap; gap: 6px; }
.dz .chip { padding: 6px 10px; border-radius: 14px; border: 1px solid #eee6d244; font-size: 13px; cursor: pointer; background: #0006; user-select: none; }
.dz .chip.on { border-color: #f3d88b; background: #f3d88b26; color: #fff4d0; }
.dz .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.dz .card { position: relative; display: flex; align-items: center; gap: 8px; padding: 6px; text-align: left; background: #0005; color: #eee6d2; border: 1px solid #ffffff14; border-radius: 7px; overflow: hidden; font: 13px Georgia, serif; cursor: pointer; }
.dz .card.on { border-color: #f3d88b; background: #f3d88b1c; }
.dz .tile { width: 26px; height: 26px; border-radius: 5px; flex: 0 0 auto; border: 1px solid #0006; background: #3a3342; }
.dz .tile.none { background: repeating-linear-gradient(45deg, #2a2530, #2a2530 4px, #332d3a 4px, #332d3a 8px); }
.dz .card .meta { font-size: 10px; opacity: .45; display: block; }
.dz .swatches { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 10px; margin-top: 6px; }
.dz .swatches label { margin: 0; font-size: 12px; }
.dz input[type=color] { width: 38px; height: 26px; }
.dz .note, .dz .hint { font-size: 12px; opacity: .6; line-height: 1.5; }
.dz .row { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.dz button.act { font: 14px Georgia, serif; padding: 7px 12px; border-radius: 8px; border: 1px solid #c8963a88; background: #2e1e12; color: #f1e4c4; cursor: pointer; }
.dz button.act.main { border-color: #f3d88b; background: #8a6a2a; }
`;
