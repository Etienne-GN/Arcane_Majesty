// The Sculptor's Dress tab (2026-12-09, the Forge and the Sculptor made one workshop): a character on stage — a hero (its
// cast file) or anyone of the game (a villager, a resident, the story's people: their character layer, content/people/) —
// dressed live with the Forge's panels (../forge/dresser.js): body, body type, race, face, hair, every worn slot, colours.
// The model is rebuilt as you choose; Save writes the look into the character's file and keeps its sculpted points.
// A person's file keeps only what differs from the look the game gives them (their `base`), so the rest still follows the game.
import { normalizeLook } from '../content/models/look.js';
import { createDresser, DRESSER_CSS, el, textField } from '../forge/dresser.js';
import { catalogue, equip, takeOff, worn, partOf, ITEMS } from './dressItems.js';
import { PART_CATALOG } from '../content/models/parts/index.js';
import { ARCHETYPES, ARCHETYPE_ORDER } from '../content/models/archetypes.js';
import { armoury } from '@rules';

const clone = o => JSON.parse(JSON.stringify(o));
const plain = v => v && typeof v === 'object' && !Array.isArray(v);
/** What of b differs from a (objects compared key by key; anything else whole). */
export function lookDiff(a, b) {
    const out = {};
    for (const [k, v] of Object.entries(b ?? {})) {
        if (plain(v) && plain(a?.[k])) { const d = lookDiff(a[k], v); if (Object.keys(d).length) out[k] = d; }
        else if (plain(v) && !Object.keys(v).length && a?.[k] == null) continue;   // (an empty object where there was nothing)
        else if (JSON.stringify(v) !== JSON.stringify(a?.[k])) out[k] = v;
    }
    return out;
}

const CSS = `
#dressTab { position: fixed; top: 0; right: 0; bottom: 0; width: 360px; z-index: 40; display: none; flex-direction: column;
  background: var(--panel); border-left: 1px solid var(--line2); color: var(--text); font: 13px var(--font); }
#dressTab.on { display: flex; }
#dressTab .dt-head { padding: 10px 12px 6px; border-bottom: 1px solid var(--line); }
#dressTab .dt-head b { display: block; letter-spacing: .12em; font-weight: normal; color: var(--hi); }
#dressTab .dt-body { flex: 1; overflow-y: auto; padding: 0 12px 12px; -webkit-overflow-scrolling: touch; }
#dressTab .dt-foot { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 12px; border-top: 1px solid var(--line); }
#dressTab textarea { width: 100%; box-sizing: border-box; }
#dressTab .dt-msg { flex-basis: 100%; font-size: 12px; opacity: .7; min-height: 1em; }
#dressTab .dt-row { display: flex; align-items: center; gap: 6px; padding: 5px 0; border-bottom: 1px solid var(--line); }
#dressTab .dt-row .nm { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#dressTab .dt-row .at { color: var(--dim); font-size: 11px; display: block; }
#dressTab .dt-row button { flex: none; font: 500 12px var(--font); height: 28px; padding: 0 9px; border-radius: 7px; border: 1px solid var(--line2); background: var(--btn); color: var(--text); cursor: pointer; }
#dressTab .dt-row button.go { background: var(--accent); border-color: var(--accent); color: #fff; }
#dressTab h2.dt-big { font-size: 15px; color: var(--hi); letter-spacing: .14em; margin-top: 18px; border-bottom: 1px solid var(--line2); padding-bottom: 4px; }
#dressTab details.dt-fine { margin-top: 12px; border-top: 1px solid var(--line); padding-top: 6px; }
#dressTab details.dt-fine summary { cursor: pointer; color: var(--dim); padding: 4px 0; }
#dressTab .dt-items { max-height: 340px; overflow-y: auto; -webkit-overflow-scrolling: touch; }
#dressTab .dt-tabs { position: sticky; top: 0; z-index: 2; display: flex; gap: 4px; padding: 8px 0; background: var(--panel); }
#dressTab .dt-tabs button { flex: 1; height: 32px; border-radius: 8px; border: 1px solid var(--line2); background: var(--btn); color: var(--dim); font: 500 13px var(--font); cursor: pointer; }
#dressTab .dt-tabs button.on { background: var(--on); border-color: var(--accent); color: #fff; }
#dressTab .dt-fig { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin: 8px 0; }
#dressTab .dt-slot { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-height: 48px; padding: 5px 7px; border-radius: 9px; border: 1px solid var(--line2);
  background: var(--btn); color: var(--dim); cursor: pointer; text-align: left; font: 12px var(--font); min-width: 0; }
#dressTab .dt-slot .at { font-size: 10px; letter-spacing: .06em; text-transform: uppercase; opacity: .75; }
#dressTab .dt-slot .nm { width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#dressTab .dt-slot.worn { color: var(--text); }
#dressTab .dt-slot.on { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent) inset; }
#dressTab .dt-card { margin: 6px 0; padding: 8px 10px; border-radius: 10px; background: var(--btn); border: 1px solid var(--line2); }
#dressTab .dt-card .at { color: var(--dim); font-size: 11px; }
#dressTab .dt-acts { display: flex; gap: 6px; margin-top: 6px; }
#dressTab .dt-acts button { font: 500 12px var(--font); height: 30px; padding: 0 12px; border-radius: 7px; border: 1px solid var(--line2); background: var(--panel); color: var(--text); cursor: pointer; }
#dressTab .dt-acts button.go { background: var(--accent); border-color: var(--accent); color: #fff; }
#dressTab .dt-row.cur .nm { opacity: .6; }
#dressTab .dt-tools { display: flex; gap: 6px; flex-wrap: wrap; margin: 6px 0; }
#dressTab .dt-tools input, #dressTab .dt-tools select { font: 13px var(--font); height: 30px; border-radius: 7px; border: 1px solid var(--line2); background: var(--btn); color: var(--text); padding: 0 8px; }
#dressTab .dt-tools input { flex: 1; min-width: 120px; }
@media (max-width: 700px) { #dressTab { top: auto; left: 0; width: auto; height: 52vh; border-left: 0; border-top: 1px solid var(--line2); } }
` + DRESSER_CSS + `
/* (2026-12-19, the user: the buttons don't follow the theme) the Forge's panels in the Sculptor's colours and accent */
#dressTab input[type=text], #dressTab input[type=search], #dressTab textarea, #dressTab select { font: 13px var(--font); background: var(--btn); color: var(--text); border: 1px solid var(--line2); border-radius: 7px; padding: 5px 8px; }
#dressTab input[type=range] { accent-color: var(--accent); }
#dressTab .chip { font: 12.5px var(--font); border-color: var(--line2); background: var(--btn); color: var(--dim); }
#dressTab .chip.on { border-color: var(--accent); background: var(--on); color: #fff; }
#dressTab .card { font-family: var(--font); background: var(--btn); color: var(--text); border-color: var(--line2); }
#dressTab .card.on { border-color: var(--accent); background: var(--on); }
#dressTab button.act { font: 500 13px var(--font); height: 32px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--line2); background: var(--btn); color: var(--text); }
#dressTab button.act.main { border-color: var(--accent); background: var(--accent); color: #fff; }
#dressTab .dt-head b { font-family: var(--font); }
#dressTab .dt-pick { display: flex; gap: 6px; margin-top: 6px; } #dressTab .dt-pick select { flex: 1; min-width: 0; height: 32px; }`;

/**
 * opts: { name, look: the look to start from (cast: the cast file's; a person: as the game dresses them),
 *         rebuild(look): put the model on stage dressed so, save(look, { name, lore }): Promise<{ ok }>, onClose(saved), bodyShapes(),
 *         identity: { name, lore, editable (a hero: name and lore saved with the look), why (else: where the name comes from),
 *                     notesId (the Library's npc notes id), onNew(name, look) (a new hero made from this look) } }
 */
export function createDressTab() {
    const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
    const root = el('div', { id: 'dressTab', className: 'dz' });
    const head = el('div', { className: 'dt-head' }), body = el('div', { className: 'dt-body' }), foot = el('div', { className: 'dt-foot' });
    root.append(head, body, foot); document.body.append(root);
    let O = null, look = null, slot = 'body', dirty = false, timer = 0;
    const msg = el('div', { className: 'dt-msg' });
    const rebuildSoon = () => { clearTimeout(timer); timer = setTimeout(() => O?.rebuild(normalizeLook(clone(look))), 90); };
    const dresser = createDresser({
        look: () => look,
        changed: full => { dirty = true; msg.textContent = 'Not saved yet.'; rebuildSoon(); if (full) draw(); },
        slot: () => slot, setSlot: s => { slot = s; draw(); },
        bodyShapes: () => O?.bodyShapes?.() ?? [],
    });
    let ident = null, notes = null;   // (the name and lore being edited; the character's notes for Claude)
    function identity() {
        const frag = document.createDocumentFragment(), I = O.identity ?? {};
        frag.append(el('h2', {}, 'Who'));
        if (I.editable) {
            frag.append(textField('Name', ident.name, v => { ident.name = v; dirty = true; msg.textContent = 'Not saved yet.'; }));
            const ta = el('textarea', { rows: 4, value: ident.lore ?? '', placeholder: 'Who they are, in a few lines' }); ta.oninput = () => { ident.lore = ta.value; dirty = true; msg.textContent = 'Not saved yet.'; };
            frag.append(el('div', { className: 'hint' }, 'Lore'), ta);
        } else frag.append(el('div', {}, ident.name), el('div', { className: 'hint' }, I.why ?? ''));
        if (I.onDelete) {   /* (a preset taken away; New character and Save as a preset: in the footer) */
            const row = el('div', { className: 'row' });
            if (I.onDelete) {
                const b = el('button', { type: 'button', className: 'act' }, I.deleteLabel ?? 'Delete');
                b.onclick = async () => { if (!confirm(`${I.deleteLabel ?? 'Delete'}: "${ident.name}"? Its townsfolk wear the civilian's look instead. (git keeps the file's history)`)) return; msg.textContent = 'Taking it away…'; const r = await I.onDelete().catch(e => ({ ok: false, error: e.message })); if (!r?.ok) msg.textContent = `Not done: ${r?.error ?? 'refused'}`; };
                row.append(b);
            }
            frag.append(row);
        }
        if (I.notesId) {   // notes for Claude (the Library's: content/npc_notes — "process the NPC notes")
            frag.append(el('h2', {}, 'Notes for Claude'));
            const list = el('div');
            const drawNotes = () => { list.replaceChildren(); for (const [i, n] of (notes?.notes ?? []).entries()) {
                const d = el('div', { className: 'note' }); d.style.cssText = `opacity:${n.status === 'done' ? 0.55 : 1};margin:6px 0;border-left:2px solid ${n.status === 'done' ? '#7a9a5a' : 'var(--accent)'};padding-left:8px`;
                d.append(el('div', {}, n.text)); if (n.reply) d.append(el('div', { className: 'hint' }, `↳ ${n.reply}`));
                const x = el('a', { href: '#' }, 'delete'); x.style.cssText = 'font-size:11px;color:var(--dim)'; x.onclick = ev => { ev.preventDefault(); notes.notes.splice(i, 1); saveNotes(); drawNotes(); }; d.append(x); list.append(d);
            } };
            const ta = el('textarea', { rows: 2, placeholder: 'What you want changed — Claude reads these' });
            const add = el('button', { type: 'button', className: 'act' }, 'Add the note');
            add.onclick = () => { const text = ta.value.trim(); if (!text) return; (notes ??= { id: I.notesId, name: ident.name, notes: [] }).notes.push({ text, at: new Date().toISOString(), status: 'open' }); ta.value = ''; saveNotes(); drawNotes(); };
            frag.append(list, ta, add); drawNotes();
        }
        return frag;
    }
    async function saveNotes() { const r = await fetch('/api/npcnotes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(notes) }).catch(() => null); msg.textContent = r?.ok ? 'Note saved.' : 'The note was not saved.'; }
    // (2026-12-19, SCULPTOR_REVIEW_PLAN S2, the user: "an interface similar to the satchel that shows me all equipped parts, and
    // when I click one I can edit the part, or replace it by another from a list of the parts that can be used in that slot")
    let find = '', tier = 3, CAT = null, pick = 'torso';
    const setLook = lk => { look = normalizeLook(lk); dirty = true; msg.textContent = 'Not saved yet.'; rebuildSoon(); draw(); };
    const TILES = [   /* [tile, label, the look's slots it shows (first worn wins), the side an item goes on] */
        ['shoulder_r', 'Right shoulder', ['shoulder_r', 'shoulders'], 'R'], ['headgear', 'Head', ['headgear']], ['shoulder_l', 'Left shoulder', ['shoulder_l', 'shoulders'], 'L'],
        ['right', 'Right hand', ['right'], 'R'], ['neck', 'Neck', ['neck']], ['left', 'Left hand', ['left'], 'L'],
        ['arms', 'Arms', ['arms', 'arm_r', 'arm_l'], 'R'], ['torso', 'Chest', ['torso']], ['wrist', 'Wrist', ['wrist', 'wrist_r', 'wrist_l'], 'R'],
        ['ring', 'Ring (right)', ['ring'], 'R'], ['waist', 'Waist', ['waist']], ['ring2', 'Ring (left)', ['ring2'], 'L'],
        ['accessory', 'Face', ['accessory']], ['legs', 'Legs', ['legs']], ['quiver', 'Quiver', ['quiver']],
        ['back', 'Back', ['back']], ['feet', 'Feet', ['feet']], ['cape', 'Cape', ['cape']],
    ];
    const wornAt = T => { const list = worn(look); for (const k of T[2]) { const w = list.find(x => x.at === k); if (w) return w; } return null; };
    /* (2026-12-19, the user: "a menu of saved presets in the dressing room") an outfit preset — every look saved (the roles,
       the ones made here with Save as a preset) — put on this character: its clothes and what it holds, the body kept */
    function presets() {
        const row = el('div', { className: 'dt-tools' }), sel = el('select');
        sel.append(el('option', { value: '' }, 'Outfit preset…'));
        for (const id of [...ARCHETYPE_ORDER].sort((a, b) => ARCHETYPES[a].label.localeCompare(ARCHETYPES[b].label))) sel.append(el('option', { value: id }, ARCHETYPES[id].label));
        sel.title = 'Put a saved outfit on this character (the body stays)';
        sel.onchange = () => { const A = ARCHETYPES[sel.value]; if (!A) return; const L = clone(look); L.parts = clone(normalizeLook(clone(A.look)).parts ?? {}); setLook(L); msg.textContent = `${A.label}'s outfit put on — not saved yet.`; };
        sel.style.flex = '1'; row.append(sel); return row;
    }
    function figure() {
        const g = el('div', { className: 'dt-fig' });
        for (const T of TILES) {
            const w = wornAt(T), b = el('button', { type: 'button', className: `dt-slot${w ? ' worn' : ''}${pick === T[0] ? ' on' : ''}` });
            const nm = el('span', { className: 'nm' }, w ? w.name : '—'); const r = w?.item && ITEMS[w.item]?.rarity; if (r && r !== 'common') nm.style.color = armoury.RARITY_COLOR[r];
            b.append(el('span', { className: 'at' }, T[1]), nm); b.onclick = () => { pick = T[0]; find = ''; draw(); };
            g.append(b);
        }
        return g;
    }
    function slotPanel() {
        const T = TILES.find(t => t[0] === pick) ?? TILES[7], w = wornAt(T), frag = document.createDocumentFragment();
        const card = el('div', { className: 'dt-card' });
        card.append(el('div', { className: 'at' }, T[1]), el('b', {}, w ? w.name : 'Nothing'), ...(w?.under ? [el('div', { className: 'hint' }, `over ${w.under.name}`)] : []));
        const acts = el('div', { className: 'dt-acts' });
        if (w && O?.editPiece) { const e = el('button', { type: 'button', className: 'go' }, 'Edit'); e.title = w.kind === 'garment' ? 'Shape it where it is worn' : 'Shape it on its own (the outfit is kept)'; e.onclick = () => O.editPiece(w, normalizeLook(clone(look)), dirty); acts.append(e); }
        if (w) { const x = el('button', { type: 'button' }, 'Take off'); x.onclick = () => setLook(takeOff(look, w.at)); acts.append(x); }
        card.append(acts); frag.append(card);
        /* Replace: every part that goes in this slot — the game's items, then the plain parts */
        frag.append(el('h2', {}, w ? 'Replace with' : 'Put on'));
        CAT ??= catalogue(tier);
        const tools = el('div', { className: 'dt-tools' }), q = el('input', { type: 'search', placeholder: `Find a ${T[1].toLowerCase()} part…`, value: find });
        const ts = el('select'); for (let k = 1; k <= 5; k++) ts.append(el('option', { value: k, selected: k === tier }, `Tier ${k}`)); ts.title = 'The material of the made items (their colours and names)';
        tools.append(q, ts); frag.append(tools);
        const box = el('div', { className: 'dt-items' }); frag.append(box);
        const items = CAT.filter(o => T[2].includes(partOf(ITEMS[o.id], T[3] ?? null)));
        const pk = T[2].find(k => (PART_CATALOG[k] ?? []).length), plainParts = pk ? PART_CATALOG[pk].filter(d => d?.id && !['none', 'bare'].includes(d.id)).map(d => ({ part: d, name: d.label ?? d.id })) : [];
        const fill = () => {
            const words = find.toLowerCase().split(/\s+/).filter(Boolean), ok = t => words.every(x => t.toLowerCase().includes(x));
            box.replaceChildren();
            const row = (name, sub, color, fn, on) => { const r = el('div', { className: `dt-row${on ? ' cur' : ''}` }), nm = el('div', { className: 'nm' }), t = el('span', {}, name); if (color) t.style.color = color; nm.append(el('span', { className: 'at' }, sub), t); r.append(nm); const b = el('button', { type: 'button' }, on ? 'Worn' : w ? 'Replace' : 'Put on'); b.disabled = !!on; b.onclick = fn; r.append(b); box.append(r); };
            const hitI = items.filter(o => ok(o.name)), hitP = plainParts.filter(o => ok(o.name));
            for (const o of hitI.slice(0, 150)) row(o.name, o.cat, o.rarity !== 'common' ? armoury.RARITY_COLOR[o.rarity] : null, () => setLook(equip(look, o.id, T[3] ?? null)), w?.item === o.id);
            for (const o of hitP) row(o.name, 'Plain part', null, () => { const L = clone(look); L.parts ??= {}; L.parts[w?.at ?? pk] = { id: o.part.id, ...(o.part.colors ? { colors: { ...o.part.colors } } : {}) }; setLook(L); }, !w?.item && w?.id === o.part.id);
            if (!hitI.length && !hitP.length) box.append(el('div', { className: 'hint' }, 'Nothing for this slot by that name.'));
        };
        q.oninput = () => { find = q.value; fill(); }; ts.onchange = () => { tier = +ts.value; CAT = catalogue(tier); draw(); };
        fill();
        return frag;
    }
    const BODY_SLOTS = ['body', 'face', 'hair', 'facialHair']; let fineOpen = true, tab = 'gear';
    function draw() {
        const top = body.scrollTop;
        /* (2026-12-17, the user: "as if there were two menus for the same thing") one way to dress — Body (body, face, hair),
           then Clothes (what is worn, the items to put on); the Forge's slot panels (colours, pieces with no item) folded under Clothes */
        const bodySlot = BODY_SLOTS.includes(slot);
        const fine = el('details', { className: 'dt-fine', open: !bodySlot });
        fine.append(el('summary', {}, 'Colours and fine details, slot by slot'), dresser.slotChips(['Worn', 'Hands']), ...(bodySlot ? [] : [dresser.slotSection()]));
        fine.ontoggle = () => { fineOpen = fine.open; };
        if (!bodySlot) fine.open = fineOpen;
        /* (2026-12-19) three tabs, what is worn first: Equipped (the figure and its slot), Body (body, face, hair), Who */
        const tabs = el('div', { className: 'dt-tabs' });
        for (const [k, t] of [['gear', 'Equipped'], ['body', 'Body'], ['who', 'Who']]) { const b = el('button', { type: 'button', className: k === tab ? 'on' : '' }, t); b.onclick = () => { tab = k; if (k === 'body' && !BODY_SLOTS.includes(slot)) slot = 'body'; draw(); body.scrollTop = 0; }; tabs.append(b); }
        const page = tab === 'who' ? [identity()]
            : tab === 'body' ? [(() => { const r = el('div', { className: 'dt-tools' }), b = el('button', { type: 'button', className: 'act' }, 'Randomize'); b.onclick = () => { dresser.randomize(new Set()); dirty = true; rebuildSoon(); draw(); }; r.append(b); return r; })(), dresser.slotChips(['Body']), ...(bodySlot ? [dresser.slotSection()] : []), el('h2', {}, 'Start from an archetype'), dresser.archetypeChips(lk => { look = { ...lk, sculpt: look.sculpt }; })]
            : [presets(), figure(), slotPanel(), fine];
        body.replaceChildren(tabs, ...page);
        body.scrollTop = top;
    }
    const btn = (t, fn, cls = '') => { const b = el('button', { type: 'button', className: `act ${cls}` }, t); b.onclick = fn; foot.append(b); return b; };
    btn('Save', async () => {
        if (!O.save) { msg.textContent = 'This model has no file of its own: keep the outfit with Who › Save as a new character.'; return; }
        msg.textContent = 'Saving…';
        const r = await O.save(normalizeLook(clone(look)), { ...ident }).catch(e => ({ ok: false, error: e.message }));
        if (r?.ok) { dirty = false; msg.textContent = 'Saved.'; } else msg.textContent = `Not saved: ${r?.error ?? r?.status ?? 'refused'}`;
    }, 'main');
    /* (2026-12-19) a new character, or this outfit as a preset, straight from the footer */
    btn('New character…', async () => { const I = O?.identity ?? {}; if (!I.onNew) { msg.textContent = 'A new character can\'t be made from this one.'; return; }
        const name = prompt('The new character\'s name:', ident?.name ? `${ident.name} (copy)` : ''); if (!name?.trim()) return; msg.textContent = 'Making the new character…';
        const r = await I.onNew(name.trim(), normalizeLook(clone(look))).catch(e => ({ ok: false, error: e.message })); if (r && r.ok === false) msg.textContent = `Not made: ${r.error ?? 'refused'}`; });
    btn('Save as a preset…', async () => { const I = O?.identity ?? {}; if (!I.onNewRole) { msg.textContent = 'Presets can\'t be saved from here.'; return; }
        const name = prompt('The preset\'s name (a look the townsfolk can wear too):', ''); if (!name?.trim()) return; msg.textContent = 'Saving the preset…';
        const r = await I.onNewRole(name.trim(), normalizeLook(clone(look))).catch(e => ({ ok: false, error: e.message })); if (r && r.ok === false) msg.textContent = `Not saved: ${r.error ?? 'refused'}`; });
    btn('Undo changes', () => { look = normalizeLook(clone(O.look)); dirty = false; msg.textContent = ''; rebuildSoon(); draw(); });
    const closeBtn = btn('Close', () => { if (dirty && !confirm('Close without saving the dress?')) return; close(); });
    foot.append(msg);
    function close() { const o = O; root.classList.remove('on'); O = null; o?.onClose?.(!dirty); }
    return {
        async open(opts) { O = opts; look = normalizeLook(clone(opts.resume ?? opts.look)); slot = 'body'; tab = 'gear'; dirty = !!opts.resumeDirty; msg.textContent = dirty ? 'Not saved yet.' : '';
            ident = { name: opts.identity?.name ?? opts.name, lore: opts.identity?.lore ?? '' }; notes = null;
            if (opts.identity?.notesId) notes = (await fetch('/api/npcnotes').then(r => r.json()).catch(() => [])).find(n => n.id === opts.identity.notesId) ?? null;
            head.replaceChildren(el('b', {}, `DRESS — ${String(opts.name).toUpperCase()}`), el('div', { className: 'hint' }, opts.hint ?? ''));
            /* (2026-12-19, the user: "nowhere to select another existing character") every character, by class */
            if (opts.characters?.length) {
                const row = el('div', { className: 'dt-pick' }), sel = el('select'); sel.title = 'Another character: the heroes, the cast, the looks';
                const groups = {}; for (const c of opts.characters) (groups[c.c] ??= []).push(c);
                for (const [g, list] of Object.entries(groups)) { const og = document.createElement('optgroup'); og.label = g; for (const c of list) og.append(el('option', { value: c.v, selected: c.v === opts.current }, c.t)); sel.append(og); }
                sel.onchange = () => { if (dirty && !confirm('Leave this character without saving?')) { sel.value = opts.current; return; } dirty = false; opts.onPick?.(sel.value); };
                row.append(sel); head.append(row);
            }
            closeBtn.style.display = opts.noClose ? 'none' : '';
            draw(); root.classList.add('on'); },
        get on() { return !!O; },
        say(t) { msg.textContent = t; },
        get look() { return look; },
        close,
    };
}
