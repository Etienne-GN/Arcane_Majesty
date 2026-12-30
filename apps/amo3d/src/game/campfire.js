// Crafting stations — campfire, hearth, alchemy cauldron, workbench. Cooking at the campfire is amo's cooking: the recipes a fire allows (stations.availableRecipes over COOKING_RECIPES,
// scroll-locked ones hidden until learned), ingredients consumed from the satchel, the cooking rank
// and, since 0.63, the trades: each recipe belongs to one (cooking, alchemy, smithing…) and asks a level of it; the
// level gives the double batch; making earns experience (rules tradeSkills.js, game/trades.js). Rest restores and saves.
// The fire itself is a small code-built model with flames, embers and light.
import * as THREE from 'three';
import { items as itemRules, stations as St, recipeScrolls, craftingRecipes } from '@rules';
import { flat } from '../engine/lib.js';
import { tradeGain, tradeRules as TR } from './trades.js';
import { createMoment, GRADE_SCORE } from './moment.js';
import { sfx } from '../engine/sfx.js';

const { ITEMS, COOKING_RECIPES, POTION_RECIPES } = itemRules;
const locked = recipeScrolls.isLocked;
// What each station makes (amo stations.js: a fire makes the simple dishes, the hearth everything
// cooked, the cauldron every potion; the workbench is amo's gear CRAFTING_RECIPES).
const MODES = {
    campfire:  { title: 'Campfire', verb: 'Cook', kind: 'cooking', rest: true, list: s => St.availableRecipes(COOKING_RECIPES, 'cooking', { station: null }, s.knownRecipes ?? [], locked) },
    hearth:    { title: 'The Hearth', verb: 'Cook', kind: 'cooking', list: s => St.availableRecipes(COOKING_RECIPES, 'cooking', { station: 'hearth', rank: 3 }, s.knownRecipes ?? [], locked) },   /* (every rank shown: the trade level locks them, 0.63) */
    alchemy:   { title: 'Alchemy', verb: 'Brew', kind: 'alchemy', list: s => St.availableRecipes(POTION_RECIPES, 'alchemy', { station: 'alchemy', rank: 3 }, s.knownRecipes ?? [], locked) },
    /* the trades' stations (0.63 S5): each makes its trade's recipes; the workbench (woodworking) also does the first
       steps of leather and cloth (tier 1), so the homestead can start everything; the small forge (homestead) tier 1 */
    workbench: { title: 'Workbench', verb: 'Craft', kind: null, trades: ['woodworking', 'leatherworking', 'tailoring'], list: () => byTrade(['woodworking']).concat(byTrade(['leatherworking', 'tailoring'], 1)) },
    forge:     { title: 'Forge and Anvil', verb: 'Forge', kind: null, trades: ['smithing'], list: () => byTrade(['smithing']) },
    small_forge: { title: 'Small Forge', verb: 'Forge', kind: null, trades: ['smithing'], list: () => byTrade(['smithing'], 1) },
    tanning:   { title: 'Tanning Rack', verb: 'Make', kind: null, trades: ['leatherworking'], list: () => byTrade(['leatherworking']) },
    loom:      { title: 'The Loom', verb: 'Make', kind: null, trades: ['tailoring'], list: () => byTrade(['tailoring']) },
    jeweller:  { title: "Jeweller's Bench", verb: 'Make', kind: null, trades: ['jewelcrafting'], list: () => byTrade(['jewelcrafting']) },
};
function byTrade(trades, maxTier = 9) { return craftingRecipes.CRAFTING_RECIPES.filter(r => trades.includes(TR.recipeTrade(r)) && (r.tier ?? 1) <= maxTier); }
export const STATION_PROMPT = {
    youth_satchel: 'G — Take your satchel', youth_candle: 'G — Ask the candle', youth_book: 'G — Look under the mat', youth_snare: 'G — Look at the snare', youth_shed: 'G — Look behind the crates',
    desk_study: 'G — Study', stargaze: 'G — Watch the stars', ladder_up: 'G — Climb up', ladder_down: 'G — Climb down',
    portal: 'G — Step through the Obsidian Gate',
    mount: 'G — Ride your horse',
    stable: 'G — Talk to the stable master',
    cart: 'G — Your cart',
    boatman: 'G — Talk to the boatman',
    boat: 'G — Board the boat',
    campfire: 'G — Cook or rest at the campfire', hearth: 'G — Cook at the hearth',
    bed: 'G — Sleep until morning', lever: 'G — Pull the lever', rune: 'G — Touch the rune stone', brazier: 'G — Light the brazier',
    alchemy: 'G — Brew at the cauldron', workbench: 'G — Craft at the workbench', forge: 'G — Work at the forge', small_forge: 'G — Work at the small forge', tanning: 'G — Work at the tanning rack', loom: 'G — Weave at the loom', jeweller: "G — Work at the jeweller's bench", chest: 'G — Open the chest', gate: 'G — Touch the monolith', sign: 'G — Read', cairn: 'G — Touch the cairn', shrine: 'G — Pray at the shrine', board: 'G — Read the bounty board', desk: 'G — Sit and write up the codex',
};
const CSS = `
#camp { position: fixed; inset: 0; z-index: 8; display: none; place-items: center; background: #05060acc;
    font-family: Georgia, 'Times New Roman', serif; color: #eee6d2; }
#camp.open { display: grid; }
#camp .panel { width: min(760px, 94vw); max-height: 90vh; overflow: auto; scrollbar-width: thin; scrollbar-color: #c8965a66 transparent; padding: 18px 22px; border: 1px solid #ff9a4a66;
    border-radius: 14px; background: linear-gradient(160deg, #24160fee, #0e0a08f2); box-shadow: 0 10px 40px #000a, 0 0 60px #ff7a2a22; }
#camp h2 { margin: 0 0 4px; font-weight: normal; letter-spacing: .14em; font-size: calc(24px * var(--ui, 1)); color: #ffc27a; }
#camp .meta { font-size: calc(15px * var(--ui, 1)); opacity: .75; margin-bottom: 12px; }
#camp .row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 10px; margin-bottom: 6px;
    border-radius: 8px; background: #ffffff0a; border: 1px solid #ffffff14; font-size: calc(16px * var(--ui, 1)); }
#camp .row.cant { opacity: .5; }
#camp .sub { font-size: calc(14px * var(--ui, 1)); opacity: .7; }
#camp .ok { color: #bfe6a0; } #camp .no { color: #ff9a8a; }
#camp button { font: calc(15px * var(--ui, 1)) Georgia, serif; color: #1b1406; background: #ffc27a; border: 0; border-radius: 7px; padding: 6px 14px; cursor: pointer; }
#camp button[disabled] { opacity: .4; cursor: default; }
#camp button.ghost { background: transparent; color: #eee6d2; border: 1px solid #eee6d255; }
#camp .top { display: flex; gap: 8px; float: right; }
#camp.busy .panel { opacity: .35; pointer-events: none; }`;

export function buildCampfire(scene, at, groundY) {
    const g = new THREE.Group();
    g.position.set(at.x, groundY, at.z);
    for (let i = 0; i < 9; i++) {   // ring of stones
        const a = (i / 9) * Math.PI * 2;
        const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), flat(0x77736c));
        st.position.set(Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55);
        st.castShadow = true;
        g.add(st);
    }
    for (let i = 0; i < 4; i++) {   // crossed logs
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.8, 6), flat(0x4a301c));
        l.position.y = 0.12;
        l.rotation.set(Math.PI / 2 - 0.25, (i / 4) * Math.PI, 0);
        g.add(l);
    }
    const flames = [0xffc04a, 0xff7a1a, 0xffa030].map((c, i) => {
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.16 - i * 0.03, 0.6, 6), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, toneMapped: false }));
        f.position.set((i - 1) * 0.08, 0.38, (i % 2) * 0.06);
        g.add(f);
        return f;
    });
    const light = new THREE.PointLight(0xff9a40, 18, 12, 1.6);
    light.position.set(0, 0.9, 0);
    g.add(light);
    g.userData.dynamic = true;   // flames animate: keep out of static batching
    scene.add(g);
    return {
        pos: g.position,
        update(t, day = 0) {   // day 0…1: by daylight a fire barely lights the ground
            flames.forEach((f, i) => { f.scale.set(1, 0.75 + Math.abs(Math.sin(t * (7 + i * 2) + i)) * 0.6, 1); });
            light.intensity = 18 * (1 - 0.72 * day) * (1 + Math.sin(t * 9) * 0.1 + Math.sin(t * 23) * 0.08);
        },
    };
}

export function createCampfire({ stats, hud, onRest, onCraft, codexPending = () => 0, onWriteCodex = null }) {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.append(style);
    const root = document.createElement('div');
    root.id = 'camp';
    document.body.append(root);
    let open = false, mode = 'campfire';
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

    const needs = r => r.ingredients ?? [r.input].flat().map(id => ({ id, qty: 1 }));   /* (the feasts list several inputs: one of each) */
    /* trades (0.63): each recipe belongs to a trade and asks a level of it */
    const tradeOf = r => MODES[mode].kind ?? TR.recipeTrade(r);
    const levelOk = r => TR.canMake(stats, r, tradeOf(r));
    const tierOf = r => r.tier ?? TR.rankOfLevel(TR.recipeLevel(r));
    const canCook = r => levelOk(r) && needs(r).every(n => stats.countItem(n.id) >= n.qty);

    // Cooking and brewing (0.63 S6): the timed moment — take it off the fire / stir as it turns. Perfect: one more and
    // 1.5× xp; good: as it was; a miss before the mark: undercooked / a thin brew (made, half the xp); after it, or no
    // tap: charred / a murky brew (lost, a little xp — you learn from it). The ingredients go into the pot first.
    const moment = createMoment();
    const QUALITY = {
        cooking: { title: 'take it off the fire', perfect: 'done to a turn', early: 'undercooked', late: 'charred — ruined' },
        alchemy: { title: 'stir as it turns', perfect: 'a clear brew', early: 'a thin brew', late: 'a murky brew — ruined' },
    };
    function cook(r) {
        if (moment.active) { moment.press(); return; }   /* (the pad's A on the same button taps the bar) */
        if (!canCook(r)) return;
        const M = MODES[mode];
        for (const n of needs(r)) stats.removeItem(n.id, n.qty);
        const trade = tradeOf(r), lv = TR.tradeLevel(stats, trade), Q = QUALITY[M.kind];
        if (!Q) { work(r, M, trade, lv); return; }
        root.classList.add('busy');
        moment.start({ title: `${r.label} — ${Q.title}`, raf: true, zone: 0.22 * TR.windowScale(lv), speed: 0.9,
            onDone: ([g], [side]) => { root.classList.remove('busy'); make(r, M, trade, lv, g === 'miss' ? side : g, Q); } });
    }
    // The making moments (0.63 S7): a few strikes on the bar — hammer blows at the forge, stitches at the rack and the loom,
    // settings at the jeweller's bench, cuts at the workbench; a material (smelting, tanning, weaving) takes one.
    // All perfect: a worked material gives one more; a piece of gear wastes nothing (half the ingredients back).
    // Mostly missed: rough work (made, half the xp). Gear is never lost.
    const WORK = {
        smithing: [3, 'strike while it glows'], leatherworking: [3, 'stitch on the mark'], tailoring: [3, 'stitch on the mark'],
        jewelcrafting: [2, 'set the stone true'], woodworking: [3, 'cut to the line'],
    };
    const MATERIAL_VERB = { smithing: 'pour as it runs clear', leatherworking: 'scrape it clean', tailoring: 'beat the weft' };
    function work(r, M, trade, lv) {
        const mat = r.category === 'material', [n, verb] = mat ? [1, MATERIAL_VERB[trade] ?? 'on the mark'] : (WORK[trade] ?? [2, 'on the mark']);
        root.classList.add('busy');
        moment.start({ title: `${r.label} — ${verb}`, raf: true, strikes: n, zone: 0.2 * TR.windowScale(lv), speed: 1.0,
            onStrike: () => (trade === 'smithing' ? sfx.parry : trade === 'woodworking' ? sfx.hit : sfx.hop)?.(),
            onDone: grades => {
                root.classList.remove('busy');
                const score = grades.reduce((a, g) => a + GRADE_SCORE[g], 0) / grades.length;
                const flawless = grades.every(g => g === 'perfect'), rough = score < 0.34;
                if (flawless && !mat) for (const it of needs(r)) { const back = Math.floor(it.qty / 2); if (back) stats.addItem(it.id, back); }
                make(r, M, trade, lv, flawless ? 'perfect' : 'good', null, {
                    extra: flawless && mat ? 1 : 0, xp: 0.5 + score,
                    note: flawless ? (mat ? ' — a fine batch' : ' — masterwork, nothing wasted') : rough ? ' — rough work' : '' });
            } });
    }
    function make(r, M, trade, lv, q, Q = null, w = null) {
        const lost = q === 'late', bonus = !lost && Math.random() < TR.doubleChance(lv);
        const qty = lost ? 0 : (r.makes ?? 1) * (bonus ? 2 : 1) + (w ? w.extra : q === 'perfect' ? 1 : 0);
        if (qty && !stats.addItem(r.output, qty)) hud.message('Your satchel is full');
        if (M.kind && !lost) {
            stats.craftCounts = { cooking: 0, alchemy: 0, ...(stats.craftCounts ?? {}) };
            stats.craftCounts[M.kind]++;
        }
        tradeGain(stats, hud, trade, TR.makeXp(tierOf(r)) * (w ? w.xp : ({ perfect: 1.5, good: 1, early: 0.5, late: 0.3 })[q]));
        if (!lost) onCraft?.(r.output);
        const note = w ? w.note : Q && q !== 'good' ? ` — ${Q[q]}` : '';
        hud.message(`${r.label}${note}${bonus ? ' · a double batch' : ''}${qty > 1 && !bonus && (w ? w.extra : q === 'perfect') ? ` (×${qty})` : ''}`);
        render();
    }

    function render() {
        root.textContent = '';
        const panel = el('div', 'panel');
        const top = el('div', 'top');
        const M = MODES[mode];
        if (M.rest) {
            const rest = el('button', null, 'Rest by the fire');
            rest.onclick = () => { onRest(); hud.message('You rest. Health, mana and Vigor return. Game saved.'); render(); };
            top.append(rest);
            const n = codexPending();   // notes on creatures met, to write up in the codex by the fire
            if (n && onWriteCodex) { const w = el('button', null, `Write up the codex (${n} page${n > 1 ? 's' : ''})`); w.onclick = () => { onWriteCodex(); render(); }; top.append(w); }
        }
        const close = el('button', 'close', 'Close ✕');
        close.onclick = () => toggle();
        top.append(close);
        const lvText = t => { const p = TR.progressOf(stats.trades?.[t] ?? 0); return `${TR.TRADES[t].label} ${p.level}${p.need ? ` · ${p.need - p.into} to the next` : ''}`; };
        const meta = M.kind ? lvText(M.kind) : (M.trades ?? []).map(lvText).join(' · ');
        panel.append(top, el('h2', null, M.title), el('div', 'meta', meta));
        const list = M.list(stats);
        const can = new Map(list.map(r => [r, canCook(r)]));
        const sorted = [...list].sort((a, b) => Number(can.get(b)) - Number(can.get(a)));
        for (const r of sorted) {
            const row = el('div', `row${can.get(r) ? '' : ' cant'}`);
            const left = el('div');
            left.append(el('div', null, r.label));
            const sub = el('div', 'sub');
            needs(r).forEach((n, i) => {
                if (i) sub.append(document.createTextNode(' · '));
                const have = stats.countItem(n.id);
                sub.append(el('span', have >= n.qty ? 'ok' : 'no', `${ITEMS[n.id]?.name ?? n.id} ${have}/${n.qty}`));
            });
            const desc = ITEMS[r.output]?.description;
            const need = TR.recipeLevel(r), t = tradeOf(r);
            if (!M.kind || need > 1) { if (sub.childNodes.length) sub.append(document.createTextNode(' · ')); sub.append(el('span', levelOk(r) ? 'ok' : 'no', `${TR.TRADES[t].label} ${need}`)); }
            left.append(sub);
            if (desc) left.append(el('div', 'sub', desc));
            const b = el('button', null, M.verb);
            b.disabled = !can.get(r);
            b.onclick = () => cook(r);
            row.append(left, b);
            panel.append(row);
        }
        root.append(panel);
    }

    function toggle(m) {
        if (m && !open) mode = m;
        open = !open;
        root.classList.toggle('open', open);
        if (open) render();
    }
    addEventListener('keydown', e => {
        if (open && moment.active && ['KeyG', 'Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); moment.press(); return; }   /* (the game is paused here: the bar takes its keys) */
        if (open && e.code === 'Escape' && !moment.active) toggle();
    }, true);
    return { toggle, get open() { return open; } };
}
