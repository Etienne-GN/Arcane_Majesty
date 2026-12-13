// The training session (0.65 Combat styles — the user, 2026-12-13): a page of the book of Skills where combos are built
// from step cards, tried, saved with a short name and put on a hand. Phone first: big buttons, a 3×3 pad of directions.
//   Left page: the combos saved for the weapon in hand (slots by a trainer's level), Edit / a hand / Delete.
//   Right page: the builder — the name, the steps as cards (tap one to take it out), the direction pad with Charged,
//   Step and Other hand, the skills, effects and casts that can be added, the cost, what is wrong, Try and Save.
import { combos as CB, styles as styleRules, styleData, spells as SP, thaloriaTown } from '@rules';
import { CASTABLE } from './fireball.js';

const { STYLE_SKILLS, STYLES } = styleData;
const { SPELLS } = SP;
const MAGIC = new Set(['staff', 'wand']);
/* who trains a weapon (a resident's npc.trains): 'the Sergeant in Thaloria' */
const TRAINERS = thaloriaTown.THALORIA_TOWN.residents.filter(r => r.npc?.trains).map(r => ({ name: r.npc.name, trains: r.npc.trains, town: 'Thaloria' }));
const PAD = [['diag_ul', '↖'], ['up', '↑'], ['diag_ur', '↗'], ['left', '←'], ['poke', '•'], ['right', '→'], ['diag_dl', '↙'], ['down', '↓'], ['diag_dr', '↘']];

export const COMBO_CSS = id => `
#${id} .cb-pad { display: grid; grid-template-columns: repeat(3, calc(44px * var(--ui, 1))); gap: 6px; margin: 6px 0; }
#${id} .cb-pad button, #${id} .cb-chip, #${id} .cb-tog { font: inherit; font-size: calc(15px * var(--ui, 1)); min-height: calc(40px * var(--ui, 1)); border-radius: 9px; border: 1px solid #b89a5a; background: #f6ecd2; color: #2a1e10; cursor: pointer; }
#${id} .cb-chip, #${id} .cb-tog { padding: 4px 10px; margin: 3px 4px 3px 0; min-height: calc(34px * var(--ui, 1)); }
#${id} .cb-tog.on { background: #6a4a1a; color: #fff4dc; }
#${id} .cb-steps { display: flex; flex-wrap: wrap; gap: 5px; margin: 6px 0; min-height: calc(36px * var(--ui, 1)); }
#${id} .cb-step { padding: 5px 9px; border-radius: 8px; background: #3a2a14; color: #fff4dc; font-size: calc(14px * var(--ui, 1)); cursor: pointer; }
#${id} .cb-step.effect { background: #6a2a1a; } #${id} .cb-step.cast { background: #2a3a6a; } #${id} .cb-step.skill { background: #2a4a2a; }
#${id} .cb-name { font: inherit; font-size: calc(16px * var(--ui, 1)); width: 12em; max-width: 100%; box-sizing: border-box; padding: 5px 8px; border-radius: 8px; border: 1px solid #b89a5a; background: #fffaf0; }
#${id} .cb-acts { display: flex; flex-wrap: wrap; gap: 6px; margin: 4px 0 8px; }
#${id} .cb-acts .btn { margin: 0; }
#${id} .cb-err { color: #8a2a1a; font-size: calc(13px * var(--ui, 1)); }
#${id} .cb-cost { font-size: calc(13px * var(--ui, 1)); color: #4a3a20; margin: 4px 0; }
`;

export function createComboBook({ stats, hud, hands, comboPlay, save, trainerNear = () => null }) {
    // (step 6) Built beside a trainer of the weapon, at work: a secret combo is found — "it feels natural, practise it"
    function atTrainer(combo) {
        const t = trainerNear(combo.weapon); if (!t) return;
        if (CB.discover(stats, combo)) { hud.banner(`${t.name}: "That one feels natural. Practise it — in real fights."`); save?.(); }
    }
    let draft = null, tog = { charged: false, lunge: false, other: false };
    const weapon = () => hands.handType('R') ?? 'fists';
    const off = () => hands.handType('L');
    function can() {
        const w = weapon(), lvl = stats.weaponLevel?.(w) ?? 0;
        const skills = new Set(Object.keys(STYLE_SKILLS).filter(id => STYLES[STYLE_SKILLS[id].style]?.weapon === w && styleRules.skillState(stats.styles, id, lvl, true) === 'ready'));
        const known = Object.keys(stats.spells ?? {}).filter(id => stats.spells[id] > 0 && SPELLS[id]);
        const elements = new Set(known.map(id => SPELLS[id].element));
        const magic = MAGIC.has(w) || MAGIC.has(off());
        const spells = new Set(magic ? known.filter(id => CASTABLE.includes(id) && !SPELLS[id].utility) : []);
        return { skills, spells, elements, offHand: off() && off() !== 'shield' ? off() : null };
    }
    const names = () => Object.fromEntries([...Object.entries(STYLE_SKILLS).map(([id, k]) => [id, k.name]), ...Object.entries(SPELLS).map(([id, s]) => [id, s.name])]);
    const costCtx = () => ({ weapon: weapon(), off: off(), pair: CB.pairOf(weapon(), off()), two: false, spellMana: id => { const m = SPELLS[id]?.manaCost; return Array.isArray(m) ? m[Math.max(0, (stats.spells?.[id] ?? 1) - 1)] ?? m[0] : m ?? 0; } });

    function pages(L, R, el, rerender) {
        const w = weapon(), lvl = CB.trainingOf(stats, w), mine = (stats.combos ?? []).filter(c => c.weapon === w);
        // ---- the left page: what is saved ----
        L.append(el('h2', null, 'Combos'));
        L.append(el('div', 'sub', `For the ${w} in your hand — ${mine.length} of ${CB.slotsAt(lvl)} saved, ${CB.stepsAt(lvl)} steps each (a trainer teaches more). One step per press, put on a hand like a spell.`));
        const pair = CB.PAIRS[CB.pairOf(w, off())];   /* (step 7) both weapons in hand */
        if (pair) L.append(el('div', 'sub', `✦ ${pair.name} — ${pair.blurb}`));
        const who = TRAINERS.filter(t => (t.trains[w] ?? 0) > lvl).map(t => `the ${t.name} in ${t.town}`);
        L.append(el('div', 'sub', lvl >= CB.MAX_LEVEL ? 'You have learned all the training there is.' : who.length ? `Training: ${who.join(', ')} (gold and time; cheaper once you have done them a service).` : 'No trainer you know teaches more of this weapon.'));
        for (const c of mine) {
            const row = el('div', 'e'), body = el('div', 'body');
            body.append(el('div', 't', c.name));
            const hid = CB.hiddenOf(c), hs = hid && stats.hiddenCombos?.[hid];   /* a secret found: its practice, then its effect */
            if (hs) body.append(el('div', 'sub', hs.revealed ? `✦ ${CB.HIDDEN[hid].name} — the last blow: ${CB.HIDDEN_EFFECTS[CB.HIDDEN[hid].effect].label.toLowerCase()}`
                : hs.practice >= CB.PRACTICE_NEEDED ? '✦ Practised — ask a trainer what it does' : `✦ Feels natural — practised ${hs.practice} / ${CB.PRACTICE_NEEDED} in fights`));
            const st = el('div', 'cb-steps'); for (const s of c.steps) st.append(el('span', `cb-step ${s.kind}`, CB.stepLabel(s, names()))); body.append(st);
            row.append(body);
            const acts = el('div', 'cb-acts'); body.append(acts);   /* the buttons under the name: a phone's page is narrow */
            const bt = (t, fn) => { const b = el('button', 'btn', t); b.onclick = fn; acts.append(b); };
            bt('Edit', () => { draft = JSON.parse(JSON.stringify(c)); rerender(); });
            for (const side of ['R', 'L']) if (hands.handType(side) === w) bt(side === 'R' ? 'Right hand' : 'Left hand', () => { const r = hands.equip(side, `combo:${c.id}`); hud.message(r === 'full' ? 'That hand has four actions — take one off in the Book first' : r ? `${c.name} — on the ${side === 'R' ? 'right' : 'left'} hand` : 'Not for this hand'); save?.(); rerender(); });
            bt('Delete', () => { CB.removeCombo(stats, c.id); save?.(); rerender(); });
            L.append(row);
        }
        if (!mine.length) L.append(el('div', 'hand', 'None yet — build one on the right.'));
        const nb = el('button', 'btn', '+ New combo'); nb.onclick = () => { draft = { name: '', weapon: w, steps: [] }; rerender(); }; L.append(nb);

        // ---- the right page: the builder ----
        if (!draft || draft.weapon !== w) draft = { name: '', weapon: w, steps: [] };
        const C = can();
        R.append(el('h2', null, draft.id ? 'Training — edit' : 'Training — a new combo'));
        const name = el('input', 'cb-name'); name.placeholder = 'A short name'; name.maxLength = 14; name.value = draft.name; name.oninput = () => { draft.name = name.value; };
        R.append(name);
        const steps = el('div', 'cb-steps');
        draft.steps.forEach((s, i) => { const b = el('span', `cb-step ${s.kind}`, `${i + 1}. ${CB.stepLabel(s, names())} ✕`); b.title = 'Take it out'; b.onclick = () => { draft.steps.splice(i, 1); rerender(); }; steps.append(b); });
        if (!draft.steps.length) steps.append(el('span', 'sub', 'Add steps below — they play one per press.'));
        R.append(steps);
        const add = s => { if (draft.steps.length >= CB.stepsAt(lvl)) return hud.message(`${CB.stepsAt(lvl)} steps at most — a trainer can teach you more`); draft.steps.push(s); rerender(); };
        // attacks: the pad and its toggles
        R.append(el('h3', null, 'A blow'));
        const togs = el('div');
        for (const [k, t] of [['charged', 'Charged'], ['lunge', 'Step forward'], ...(C.offHand ? [['other', 'Other hand']] : [])]) { const b = el('button', `cb-tog${tog[k] ? ' on' : ''}`, t); b.onclick = () => { tog[k] = !tog[k]; rerender(); }; togs.append(b); }
        R.append(togs);
        const pad = el('div', 'cb-pad');
        for (const [dir, g] of PAD) { const b = el('button', null, g); b.title = dir; b.onclick = () => add({ kind: 'attack', dir, hand: tog.other ? 'L' : 'R', charged: tog.charged, lunge: tog.lunge }); pad.append(b); }
        R.append(pad);
        const chips = (title, list, mk) => { if (!list.length) return; R.append(el('h3', null, title)); const d = el('div'); for (const [id, t] of list) { const b = el('button', 'cb-chip', t); b.onclick = () => add(mk(id)); d.append(b); } R.append(d); };
        chips('A skill', [...C.skills].map(id => [id, STYLE_SKILLS[id].name]), id => ({ kind: 'skill', id }));
        chips('An effect (on to the end, mana each second)', Object.entries(CB.EFFECTS).filter(([, e]) => C.elements.has(e.element)).map(([id, e]) => [id, e.label]), id => ({ kind: 'effect', id }));
        chips('A cast', [...C.spells].map(id => [id, SPELLS[id].name]), id => ({ kind: 'cast', id }));
        const cost = CB.comboCost(draft, costCtx());
        R.append(el('div', 'cb-cost', `Costs ${Math.round(cost.vigor)} Vigor${cost.mana ? `, ${Math.round(cost.mana)} mana` : ''}${cost.manaPerS ? `, ${cost.manaPerS} mana a second while an effect is on` : ''}.`));
        const errs = CB.validate(draft, { level: lvl, can: C });
        for (const e of errs.filter(e => !/name/.test(e) || draft.steps.length)) R.append(el('div', 'cb-err', e));
        const bar = el('div');
        const tb = el('button', 'btn', 'Try it'); tb.disabled = !draft.steps.length; tb.onclick = () => { atTrainer(draft); comboPlay.demo(draft); hud.message(`Trying ${draft.name || 'the combo'}…`); api.onTry?.(); };
        const sb = el('button', 'btn', 'Save'); sb.onclick = () => { draft.name = name.value; const r = CB.saveCombo(stats, draft, { can: C }); if (r.error) return hud.message(r.error); hud.banner(`${r.combo.name} — saved`); atTrainer(r.combo); draft = JSON.parse(JSON.stringify(r.combo)); save?.(); rerender(); };
        bar.append(tb, sb); R.append(bar);
    }
    const api = { pages, onTry: null };
    return api;
}
