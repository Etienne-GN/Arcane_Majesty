// The Sculptor's Dress tab (2026-12-09, the Forge and the Sculptor made one workshop): a character on stage — a hero (its
// cast file) or anyone of the game (a villager, a resident, the story's people: their character layer, content/people/) —
// dressed live with the Forge's panels (../forge/dresser.js): body, body type, race, face, hair, every worn slot, colours.
// The model is rebuilt as you choose; Save writes the look into the character's file and keeps its sculpted points.
// A person's file keeps only what differs from the look the game gives them (their `base`), so the rest still follows the game.
import { normalizeLook } from '../content/models/look.js';
import { createDresser, DRESSER_CSS, el, textField } from '../forge/dresser.js';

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
@media (max-width: 700px) { #dressTab { top: auto; left: 0; width: auto; height: 52vh; border-left: 0; border-top: 1px solid var(--line2); } }
` + DRESSER_CSS;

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
        if (I.onNew) {
            const row = el('div', { className: 'row' }), b = el('button', { type: 'button', className: 'act' }, '⧉ Save as a new character…');
            b.title = 'A new hero (cast file) with this look — the one you are dressing stays as it is';
            b.onclick = async () => { const name = prompt('The new character\'s name:', `${ident.name} (copy)`); if (!name) return; msg.textContent = 'Making the new character…'; const r = await I.onNew(name, normalizeLook(clone(look))).catch(e => ({ ok: false, error: e.message })); if (!r?.ok) msg.textContent = `Not made: ${r?.error ?? 'refused'}`; };
            row.append(b); frag.append(row);
        }
        if (I.notesId) {   // notes for Claude (the Library's: content/npc_notes — "process the NPC notes")
            frag.append(el('h2', {}, 'Notes for Claude'));
            const list = el('div');
            const drawNotes = () => { list.replaceChildren(); for (const [i, n] of (notes?.notes ?? []).entries()) {
                const d = el('div', { className: 'note' }); d.style.cssText = `opacity:${n.status === 'done' ? 0.55 : 1};margin:6px 0;border-left:2px solid ${n.status === 'done' ? '#7a9a5a' : '#8b7bff'};padding-left:8px`;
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
    function draw() {
        const top = body.scrollTop;
        body.replaceChildren(identity(), el('h2', {}, 'What to change'), dresser.slotChips(), el('h2', { id: 'slot-heading' }), dresser.slotSection(),
            el('h2', {}, 'Start from an archetype'), dresser.archetypeChips(lk => { look = { ...lk, sculpt: look.sculpt }; }));
        body.scrollTop = top;
    }
    const btn = (t, fn, cls = '') => { const b = el('button', { type: 'button', className: `act ${cls}` }, t); b.onclick = fn; foot.append(b); return b; };
    btn('Save', async () => {
        msg.textContent = 'Saving…';
        const r = await O.save(normalizeLook(clone(look)), { ...ident }).catch(e => ({ ok: false, error: e.message }));
        if (r?.ok) { dirty = false; msg.textContent = 'Saved.'; } else msg.textContent = `Not saved: ${r?.error ?? r?.status ?? 'refused'}`;
    }, 'main');
    btn('Randomize', () => { dresser.randomize(new Set()); dirty = true; rebuildSoon(); draw(); });
    btn('Undo changes', () => { look = normalizeLook(clone(O.look)); dirty = false; msg.textContent = ''; rebuildSoon(); draw(); });
    btn('Close', () => { if (dirty && !confirm('Close without saving the dress?')) return; close(); });
    foot.append(msg);
    function close() { const o = O; root.classList.remove('on'); O = null; o?.onClose?.(!dirty); }
    return {
        async open(opts) { O = opts; look = normalizeLook(clone(opts.look)); slot = 'body'; dirty = false; msg.textContent = '';
            ident = { name: opts.identity?.name ?? opts.name, lore: opts.identity?.lore ?? '' }; notes = null;
            if (opts.identity?.notesId) notes = (await fetch('/api/npcnotes').then(r => r.json()).catch(() => [])).find(n => n.id === opts.identity.notesId) ?? null;
            head.replaceChildren(el('b', {}, `DRESS — ${String(opts.name).toUpperCase()}`), el('div', { className: 'hint' }, opts.hint ?? ''));
            draw(); root.classList.add('on'); },
        get on() { return !!O; },
        get look() { return look; },
        close,
    };
}
