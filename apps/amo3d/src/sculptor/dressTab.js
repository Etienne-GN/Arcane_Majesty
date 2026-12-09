// The Sculptor's Dress tab (2026-12-09, the Forge and the Sculptor made one workshop): a character on stage — a hero (its
// cast file) or anyone of the game (a villager, a resident, the story's people: their character layer, content/people/) —
// dressed live with the Forge's panels (../forge/dresser.js): body, body type, race, face, hair, every worn slot, colours.
// The model is rebuilt as you choose; Save writes the look into the character's file and keeps its sculpted points.
// A person's file keeps only what differs from the look the game gives them (their `base`), so the rest still follows the game.
import { normalizeLook } from '../content/models/look.js';
import { createDresser, DRESSER_CSS, el } from '../forge/dresser.js';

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
  background: #120a06ee; border-left: 1px solid #f3d88b44; color: #eee6d2; font: 14px Georgia, serif; }
#dressTab.on { display: flex; }
#dressTab .dt-head { padding: 10px 12px 6px; border-bottom: 1px solid #f3d88b22; }
#dressTab .dt-head b { display: block; letter-spacing: .12em; font-weight: normal; color: #f3d88b; }
#dressTab .dt-body { flex: 1; overflow-y: auto; padding: 0 12px 12px; -webkit-overflow-scrolling: touch; }
#dressTab .dt-foot { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 12px; border-top: 1px solid #f3d88b22; }
#dressTab .dt-msg { flex-basis: 100%; font-size: 12px; opacity: .7; min-height: 1em; }
@media (max-width: 700px) { #dressTab { top: auto; left: 0; width: auto; height: 52vh; border-left: 0; border-top: 1px solid #f3d88b44; } }
` + DRESSER_CSS;

/**
 * opts: { name, look: the look to start from (cast: the cast file's; a person: as the game dresses them),
 *         rebuild(look): put the model on stage dressed so, save(look): Promise<{ ok }>, onClose(saved), bodyShapes() }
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
    function draw() {
        const top = body.scrollTop;
        body.replaceChildren(el('h2', {}, 'What to change'), dresser.slotChips(), el('h2', { id: 'slot-heading' }), dresser.slotSection(),
            el('h2', {}, 'Start from an archetype'), dresser.archetypeChips(lk => { look = { ...lk, sculpt: look.sculpt }; }));
        body.scrollTop = top;
    }
    const btn = (t, fn, cls = '') => { const b = el('button', { type: 'button', className: `act ${cls}` }, t); b.onclick = fn; foot.append(b); return b; };
    btn('Save', async () => {
        msg.textContent = 'Saving…';
        const r = await O.save(normalizeLook(clone(look))).catch(e => ({ ok: false, error: e.message }));
        if (r?.ok) { dirty = false; msg.textContent = 'Saved.'; } else msg.textContent = `Not saved: ${r?.error ?? r?.status ?? 'refused'}`;
    }, 'main');
    btn('Randomize', () => { dresser.randomize(new Set()); dirty = true; rebuildSoon(); draw(); });
    btn('Undo changes', () => { look = normalizeLook(clone(O.look)); dirty = false; msg.textContent = ''; rebuildSoon(); draw(); });
    btn('Close', () => { if (dirty && !confirm('Close without saving the dress?')) return; close(); });
    foot.append(msg);
    function close() { const o = O; root.classList.remove('on'); O = null; o?.onClose?.(!dirty); }
    return {
        open(opts) { O = opts; look = normalizeLook(clone(opts.look)); slot = 'body'; dirty = false; msg.textContent = '';
            head.replaceChildren(el('b', {}, `DRESS — ${String(opts.name).toUpperCase()}`), el('div', { className: 'hint' }, opts.hint ?? ''));
            draw(); root.classList.add('on'); },
        get on() { return !!O; },
        get look() { return look; },
        close,
    };
}
