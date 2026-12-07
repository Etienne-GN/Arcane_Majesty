// The class slot (2026-12-06, the user: "replacing the class slots by a single class slot like the right left hand but on
// controller mode it would be the dpads directions"): ONE slot holding up to four favourites — your class's abilities
// (data/abilities.js: Charge, Battle Shout…) and the movement and seeing spells (spells.js utility: Blink-Step, the Drift,
// the Sight, the Tear…).
//   Gamepad (2026-12-06, the user's layout): B uses the one shown; D-pad → the next (held: all four, the right stick
//     picks, let go); a strip by the hands shows the one on B and the next ones. (padmap.js; the D-pad's other directions: pins.)
//   Touch: the class button uses the one shown; the arch above it — tap: the next favourite; hold: all four, slide onto
//     one and let go (as a hand's arch).
//   Keys (2026-12-07, the user): Left Alt (or H) uses the one shown; T — tap: the next; hold: all four, pick with the
//     mouse (hover / click), the wheel or ← →, let go of T. The strip shows as with a gamepad (Alt on the one shown, T on the next).
// Favourites: stats.flags.classFavs (ids), the one shown: stats.flags.classSel; stats.flags.utilSpell follows the one
// shown (player.js castUtil and old saves read it). Set them in the Book (spells) and the book of Skills (abilities).
import { spells as SP, abilityData as AB } from '@rules';
import { iconSVG } from './spellIcons.js';

export const CLASS_FAVS = 4;
export const DIRS = ['↑', '→', '↓', '←'];
const HOLD_MS = 280;

export function createClassSlot({ stats, hud, input, choices, use }) {
    const flags = () => (stats.flags ??= {});
    const defOf = id => AB.ABILITIES[id] ?? SP.SPELLS[id] ?? null;
    function favs() {
        const ok = new Set(choices()), f = flags();
        const first = !f.classFavs;
        let list = first ? [...new Set([f.utilSpell].filter(id => id && ok.has(id)))] : f.classFavs.filter(id => ok.has(id));   // (first time: what was on the old slot first)
        // Something newly learned or opened (a level's ability, a spell) goes on by itself while there is room.
        const seen = new Set(f.classSeen ?? []);
        for (const id of ok) if (!seen.has(id)) { if (list.length < CLASS_FAVS && !list.includes(id)) list.push(id); seen.add(id); }
        if (seen.size !== (f.classSeen?.length ?? -1)) f.classSeen = [...seen];
        if (!list.length && ok.size) list = [...ok].slice(0, CLASS_FAVS);
        if (!f.classFavs || list.length !== f.classFavs.length || list.some((id, k) => f.classFavs[k] !== id)) f.classFavs = list.slice(0, CLASS_FAVS);
        return f.classFavs;
    }
    const selOf = () => { const n = favs().length; return n ? ((flags().classSel ?? 0) % n + n) % n : 0; };
    function current() { const l = favs(), id = l[selOf()] ?? null; if (id) flags().utilSpell = id; return id; }
    function select(k) { flags().classSel = k; current(); render(true); }
    function useCurrent() {
        const id = current();
        if (!id) return hud.message('Nothing on the class slot yet — your class\'s abilities (book of Skills) or a spell like Blink-Step (the Book)');
        return use(id);
    }
    function useAt(k) {   // a D-pad direction
        const id = favs()[k];
        if (!id) return hud.message(`Nothing on D-pad ${DIRS[k]} — add class abilities and movement spells to the class slot (books of Skills and Spells)`);
        if (k !== selOf()) select(k);
        return use(id);
    }
    function step(d) { const n = favs().length; if (n < 2) return hud.message('Add favourites to the class slot in the books (Skills, Spells)'); select((selOf() + d + n) % n); }
    const isFav = id => favs().includes(id);
    const dirOf = id => { const i = favs().indexOf(id); return i >= 0 ? DIRS[i] : null; };
    // From the books: add (and show it), or take off. Full: it takes the place of the one shown.
    function add(id) {
        const l = favs(), d = defOf(id);
        if (l.includes(id)) { select(l.indexOf(id)); return true; }
        if (l.length >= CLASS_FAVS) { const i = selOf(), old = defOf(l[i]); l[i] = id; hud.message(`${d?.name ?? id} takes the place of ${old?.name ?? l[i]}`); select(i); return true; }
        l.push(id); select(l.length - 1);
        return true;
    }
    function remove(id) {
        const l = favs(), i = l.indexOf(id); if (i < 0) return false;
        l.splice(i, 1); flags().classSel = Math.min(selOf(), Math.max(0, l.length - 1)); current(); render(true);
        return true;
    }

    // ---- what it looks like ----
    const short = id => defOf(id)?.short ?? defOf(id)?.name ?? '';
    function glyph(id, grey = false) {
        const d = defOf(id); if (!d) return '';
        if (SP.SPELLS[id]) return iconSVG(d, { locked: grey });
        const s = short(id).slice(0, 6);
        return `<svg viewBox="0 0 24 24" class="sicon"><circle cx="12" cy="12" r="11.3" fill="${grey ? '#2a2620' : '#3a2a4a'}" stroke="${grey ? '#6a6050' : '#c8a8f0'}"/><text x="12" y="13.6" text-anchor="middle" font-family="Georgia, serif" font-size="${s.length > 4 ? 4.6 : 5.6}" fill="${grey ? '#a89c84' : '#f4ecff'}" letter-spacing=".2">${s}</text></svg>`;
    }
    const css = document.createElement('style');
    css.textContent = `
#cslot { position: fixed; inset: auto 0 0 auto; width: 0; height: 0; z-index: 6; pointer-events: none; font-family: Georgia, serif; }
body.modal-open #cslot { display: none; }
#cslot .arch { position: fixed; display: none; pointer-events: auto; touch-action: none; place-items: center; box-sizing: border-box; border: 2px solid #9abaff88; border-bottom: 0; border-radius: 999px 999px 0 0; background: #0b0a1088; cursor: pointer;
  right: calc(105px + env(safe-area-inset-right, 0px)); bottom: 196px; width: 64px; height: 32px; }
body.touch-mode.blink-on #cslot .arch { display: grid; }
body.touch-mode.hands-on #cslot .arch { right: calc(229px + env(safe-area-inset-right, 0px)); bottom: 158px; }
#cslot .arch .row { display: flex; gap: 4px; align-items: center; margin-top: 3px; } #cslot .arch .n1 { width: 22px; height: 22px; } #cslot .arch .n2 { width: 16px; height: 16px; opacity: .7; }
#cslot .sicon { width: 100%; height: 100%; display: block; }
#cslot .arch.on { background: #9abaff44; } #cslot .arch.flash { animation: cflash .25s; } @keyframes cflash { from { background: #9abaff88; } }
#cslot .fan { position: fixed; display: none; gap: 8px; pointer-events: none; right: calc(80px + env(safe-area-inset-right, 0px)); bottom: 240px; }
body.touch-mode.hands-on #cslot .fan { right: calc(200px + env(safe-area-inset-right, 0px)); bottom: 200px; }
#cslot .fan.open { display: flex; }
#cslot .fan .fi { position: relative; width: 54px; height: 54px; border-radius: 50%; border: 2px solid #9abaff99; background: #0b0a10d8; box-shadow: 0 2px 10px #000a; transition: transform .08s; }
#cslot .fan .fi .nm { position: absolute; left: 50%; top: 100%; transform: translateX(-50%); white-space: nowrap; font-size: calc(11px * var(--ui, 1)); color: #eef2ff; text-shadow: 0 1px 3px #000; }
#cslot .fan .fi.hl { transform: scale(1.2); border-color: #cfe0ff; box-shadow: 0 0 14px #9abaffaa; } #cslot .fan .fi.cur { border-color: #f3d88b; }
/* the gamepad's strip (2026-12-06, the new layout): the one on B, then the next ones — D-pad → steps, held: all four */
#cslot .cross { position: fixed; display: none; right: calc(236px + env(safe-area-inset-right, 0px)); bottom: 22px; align-items: center; gap: 6px; }
body.pad-on #cslot .cross, body.kb-on #cslot .cross { display: flex; } body.touch-mode #cslot .cross { display: none; }
body.kb-on #cslot .fan { right: 236px; bottom: 96px; } body.kb-on #cslot .fan .fi { pointer-events: auto; cursor: pointer; }
#cslot .cross .d { position: relative; width: 30px; height: 30px; border-radius: 50%; border: 2px solid #9abaff66; background: #0b0a10b0; box-sizing: border-box; display: grid; place-items: center; opacity: .75; }
#cslot .cross .d.cur { width: 46px; height: 46px; border-color: #f3d88b; box-shadow: 0 0 10px #f3d88b66; opacity: 1; }
#cslot .cross .d .k { position: absolute; bottom: -14px; font: bold 12px Georgia, serif; color: #f3d88b; text-shadow: 0 1px 2px #000, 0 0 3px #000; white-space: nowrap; }
#cslot .cross .d.on { transform: scale(.9); background: #9abaff55; }`;
    document.head.append(css);
    const root = document.createElement('div'); root.id = 'cslot'; document.body.append(root);
    const arch = document.createElement('div'); arch.className = 'arch'; root.append(arch);
    const fanEl = document.createElement('div'); fanEl.className = 'fan'; root.append(fanEl);
    const cross = document.createElement('div'); cross.className = 'cross'; root.append(cross);

    // the arch: tap — next; hold — the fan (slide onto one, let go)
    let press = null, fan = null;
    arch.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); try { arch.setPointerCapture(e.pointerId); } catch { /* synthetic */ } arch.classList.add('on'); press = { at: performance.now() }; });
    arch.addEventListener('pointermove', e => { if (fan) aim(e.clientX, e.clientY); });
    const up = () => { arch.classList.remove('on'); if (!press) return; press = null; if (fan) { const k = fan.pick; closeFan(); if (k >= 0) select(k); } else step(1); };
    arch.addEventListener('pointerup', up); arch.addEventListener('pointercancel', up);
    function openFan() {
        const l = favs(); if (l.length < 2) { press = null; return hud.message('Add favourites to the class slot in the books (Skills, Spells)'); }
        fanEl.innerHTML = l.map((id, k) => `<div class="fi${k === selOf() ? ' cur' : ''}">${glyph(id)}<span class="nm">${short(id)}</span></div>`).join('');
        fanEl.classList.add('open'); fan = { pick: -1, items: [...fanEl.children] };
    }
    function aim(x, y) {
        let best = -1, bd = 60;
        fan.items.forEach((e, k) => { const r = e.getBoundingClientRect(), d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)); if (d < bd) { bd = d; best = k; } });
        fan.pick = best; fan.items.forEach((e, k) => e.classList.toggle('hl', k === best));
    }
    function closeFan() { fan = null; fanEl.classList.remove('open'); fanEl.textContent = ''; }
    // the gamepad (D-pad → by default, engine/padmap.js cycleC): tap — the next; hold — all four, the right stick picks, let go
    function padDown() { press = { at: performance.now(), how: 'pad' }; }
    // the keyboard (T): tap — the next; hold — all four; pick with the mouse, the wheel or ← →; let go of T
    function keyDown() { press = { at: performance.now(), how: 'key' }; }
    function hl(k) { if (!fan) return; const n = fan.items.length; fan.pick = ((k % n) + n) % n; fan.items.forEach((e, j) => e.classList.toggle('hl', j === fan.pick)); }
    addEventListener('wheel', e => { if (press?.how !== 'key' || !fan) return; e.preventDefault(); e.stopImmediatePropagation(); hl(fan.pick + (e.deltaY > 0 ? 1 : -1)); }, { capture: true, passive: false });
    addEventListener('keydown', e => { if (press?.how !== 'key' || !fan || !/^Arrow(Left|Right)$/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); hl(fan.pick + (e.code === 'ArrowRight' ? 1 : -1)); }, { capture: true });
    fanEl.addEventListener('pointerover', e => { const k = fan?.items.indexOf(e.target.closest('.fi')); if (k >= 0) hl(k); });
    fanEl.addEventListener('click', e => { const k = fan?.items.indexOf(e.target.closest('.fi')); if (k >= 0) { press = null; closeFan(); select(k); } });
    function padUp() { const wasFan = !!fan; up(); if (wasFan && input) { input.fan.open = false; input.fan.x = input.fan.y = 0; } }
    function padTick() {
        if (press?.how === 'key') { if (!fan && performance.now() - press.at > HOLD_MS) { openFan(); if (fan) hl(selOf()); } return; }
        if (press?.how !== 'pad') return;
        if (!fan && performance.now() - press.at > HOLD_MS) { openFan(); if (fan && input) { input.fan.open = true; input.fan.x = input.fan.y = 0; } }
        if (fan && input && Math.hypot(input.fan.x, input.fan.y) > 0.4) { const n = fan.items.length, k = Math.max(0, Math.min(n - 1, Math.round((input.fan.x + 1) / 2 * (n - 1)))); fan.pick = k; fan.items.forEach((e, j) => e.classList.toggle('hl', j === k)); }
    }

    let last = '', flashT = 0;
    function render(flash = false) {
        if (press && !fan && performance.now() - press.at > HOLD_MS) openFan();
        document.body.classList.toggle('pad-on', input?.device === 'gamepad'); document.body.classList.toggle('kb-on', input?.device !== 'gamepad' && !document.body.classList.contains('touch-mode'));
        const kb = document.body.classList.contains('kb-on');
        const l = favs(), i = selOf(), state = l.join(',') + '|' + i + (kb ? 'k' : 'p');
        if (state === last && !flash) return;
        last = state;
        const n1 = l.length > 1 ? l[(i + 1) % l.length] : null, n2 = l.length > 2 ? l[(i + 2) % l.length] : null;
        arch.innerHTML = `<div class="row">${n1 ? `<span class="n1">${glyph(n1)}</span>` : ''}${n2 ? `<span class="n2">${glyph(n2, true)}</span>` : ''}${!n1 ? '<span style="color:#9abaff88;font-size:12px">—</span>' : ''}</div>`;
        arch.title = n1 ? `Next: ${defOf(n1)?.name} — tap: next · hold: all` : 'Add favourites in the books (Skills, Spells)';
        cross.innerHTML = l.length ? l.map((_, k) => l[(i + k) % l.length]).map((id, k) => `<div class="d${k === 0 ? ' cur' : ''}" title="${k === 0 ? `${kb ? 'Left Alt' : 'B'}: ${defOf(id)?.name}` : `Next: ${defOf(id)?.name} (${kb ? 'T' : 'D-pad →'})`}">${glyph(id)}${k === 0 ? `<span class="k">${kb ? 'Alt' : 'B'}</span>` : k === 1 ? `<span class="k">${kb ? 'T' : '→'}</span>` : ''}</div>`).join('') : '';
        if (flash) { arch.classList.remove('flash'); void arch.offsetWidth; arch.classList.add('flash'); clearTimeout(flashT); }
    }
    function pulse(k) { const d = cross.children[0]; if (!d) return; d.classList.add('on'); setTimeout(() => d.classList.remove('on'), 140); }

    return { favs, current, useCurrent, padDown, padUp, keyDown, padTick, useAt: k => { pulse(k); return useAt(k); }, step, isFav, dirOf, add, remove, render, glyph, get count() { return favs().length; } };
}
