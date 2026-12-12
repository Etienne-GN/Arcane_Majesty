// The timed moment (0.63, Trades): one widget for every trade's moment of skill. A bar under the prompt, a glint
// sweeping across it, a mark somewhere on it; tap (G / Enter / gamepad A / the bar itself) as the glint crosses the
// mark. Dead centre is "perfect", inside the mark "good", outside it "miss". Several strikes for some trades (three
// for the pickaxe and the axe), the mark moving after each. Not tapping counts as a miss after a few sweeps.
// The mark widens with the trade's level (tradeSkills.windowScale).
// One bar for the whole game (createMoment returns the same one). Gathering drives it with the game's clock
// (update(now)); a station's menu pauses the game, so there it runs on its own (start({ raf: true })).
// onDone(grades, sides): each strike's grade and side — 'early' (before the mark) or 'late' (after it, or no tap).
import { sfx } from '../engine/sfx.js';
import { settings } from '../engine/settings.js';

const CSS = `
#moment { position: fixed; left: 50%; top: calc(58% + 34px); transform: translateX(-50%); width: min(300px, 70vw); pointer-events: none;
  opacity: 0; transition: opacity .15s; z-index: 9; touch-action: none; user-select: none; }
#moment.on { opacity: 1; pointer-events: auto; }   /* (hidden, it must not eat taps on the panels and the game under it) */
#moment .t { text-align: center; font-size: calc(13px * var(--ui, 1)); letter-spacing: .1em; color: #e9dcb4; margin-bottom: 5px; text-shadow: 0 1px 2px #000; }
#moment .bar { position: relative; height: 16px; border-radius: 8px; background: rgba(12,10,8,.72); border: 1px solid rgba(240,220,170,.35); overflow: hidden; }
#moment .mark { position: absolute; top: 0; bottom: 0; background: rgba(240,200,90,.35); border-left: 1px solid rgba(255,220,120,.7); border-right: 1px solid rgba(255,220,120,.7); }
#moment .core { position: absolute; top: 0; bottom: 0; background: rgba(255,236,160,.6); }
#moment .glint { position: absolute; top: -3px; bottom: -3px; width: 4px; margin-left: -2px; border-radius: 2px; background: #fff; box-shadow: 0 0 8px 2px rgba(255,250,220,.9); }
#moment .pips { display: flex; gap: 6px; justify-content: center; margin-top: 6px; }
#moment .pip { width: 9px; height: 9px; border-radius: 50%; border: 1px solid rgba(240,220,170,.6); }
#moment .pip.perfect { background: #ffe27a; box-shadow: 0 0 6px #ffd84a; } #moment .pip.good { background: #c8b890; } #moment .pip.miss { background: #6a3a30; }
#moment.flash-perfect .bar { box-shadow: 0 0 12px 3px rgba(255,220,110,.8); } #moment.flash-miss .bar { box-shadow: 0 0 10px 2px rgba(200,70,50,.7); }
`;

export const GRADE_SCORE = { perfect: 1, good: 0.5, miss: 0 };

let the = null;
export function createMoment() { return the ??= makeMoment(); }
function makeMoment() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    const el = document.createElement('div'); el.id = 'moment';
    el.innerHTML = '<div class="t"></div><div class="bar"><div class="mark"><div class="core"></div></div><div class="glint"></div></div><div class="pips"></div>';
    document.body.append(el);
    const $t = el.querySelector('.t'), $mark = el.querySelector('.mark'), $core = el.querySelector('.core'), $glint = el.querySelector('.glint'), $pips = el.querySelector('.pips');
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); api.press(); });

    let m = null;   /* { strikes, zone, speed, at, center, grades, onStrike, onDone, t0, lastNow, flashT } */
    let lastNow = 0;

    function place() { m.center = m.zone / 2 + 0.05 + Math.random() * (0.9 - m.zone); m.t0 = m.lastNow; layout(); }
    function layout() {
        $mark.style.left = `${(m.center - m.zone / 2) * 100}%`; $mark.style.width = `${m.zone * 100}%`;
        const core = m.zone * 0.36; $core.style.left = `${(m.zone - core) / 2 / m.zone * 100}%`; $core.style.width = `${core / m.zone * 100}%`;
        $pips.innerHTML = Array.from({ length: m.strikes }, (_, i) => `<span class="pip ${m.grades[i] ?? ''}"></span>`).join('');
    }
    /* the glint ping-pongs 0 → 1 → 0; a sweep (one way) lasts 1/speed seconds; it starts from the left */
    const glintAt = now => { const p = ((now - m.t0) / 1000) * m.speed, k = p % 2; return k < 1 ? k : 2 - k; };

    function strike(grade, side) {
        m.grades.push(grade); m.sides.push(side);
        if (grade === 'perfect') sfx.perfect?.(); else if (grade === 'good') sfx.good?.(); else sfx.miss?.();
        el.classList.remove('flash-perfect', 'flash-miss'); void el.offsetWidth;
        if (grade !== 'good') el.classList.add(`flash-${grade}`);
        m.onStrike?.(m.grades.length - 1, grade);
        if (m.grades.length >= m.strikes) { const done = m.onDone, g = m.grades, sd = m.sides; layout(); finish(); done?.(g, sd); }
        else place();
    }
    function finish() { m = null; setTimeout(() => { if (!m) el.classList.remove('on'); }, 260); }

    function frame() { if (!m?.raf) return; api.update(performance.now(), true); requestAnimationFrame(frame); }
    const api = {
        /* start({ title, strikes = 1, zone = 0.18 (a fraction of the bar), speed = 1.15 (sweeps a second), onStrike, onDone }) */
        start({ title = '', strikes = 1, zone = 0.18, speed = 1.15, onStrike = null, onDone = null, raf = false }) {
            if (settings.moments === false) {   /* (the option is off: every strike is "good", nothing shown) */
                const g = Array(strikes).fill('good');
                g.forEach((_, i) => onStrike?.(i, 'good')); onDone?.(g, g.map(() => 'early'));
                return;
            }
            if (raf) lastNow = performance.now();
            m = { strikes, zone: Math.min(0.6, zone), speed, grades: [], sides: [], onStrike, onDone, lastNow, raf };
            $t.textContent = title; place(); el.classList.add('on');
            if (raf) requestAnimationFrame(frame);
        },
        /* the tap; true when a moment took it */
        press(now = lastNow) {
            if (!m) return false;
            if (m.raf) now = performance.now();
            m.lastNow = now;
            const g = glintAt(now), d = Math.abs(g - m.center), right = ((now - m.t0) / 1000 * m.speed) % 2 < 1;
            strike(d <= m.zone * 0.18 ? 'perfect' : d <= m.zone / 2 ? 'good' : 'miss', (right ? g < m.center : g > m.center) ? 'early' : 'late');
            return true;
        },
        update(now, own = false) {
            if (m?.raf && !own) return;   /* (on its own clock) */
            lastNow = now;
            if (!m) return;
            m.lastNow = now;
            $glint.style.left = `${glintAt(now) * 100}%`;
            if ((now - m.t0) / 1000 * m.speed > 3) strike('miss', 'late');   /* (three sweeps without a tap) */
        },
        cancel() { if (m) finish(); },
        get active() { return !!m; },
    };
    return api;
}
