// What each part of the look costs, on this device (2026-12-26, the user: "make sure everything we add is toggable, so we
// can see the load it brings"): Options › Graphics › Look › Measure. Standing where you are, the frame is timed with every
// part off, each part alone, and all of them; the picture is held still between them only by you standing still.
// Times are medians (the card's: the quarter mark), in ms: the graphics card's own clock where the browser gives it, else (the S8) the draw timed until
// the card is done — good to compare two rows, not a frame rate. A graphics card changes its own speed as it goes (one
// "all off" read 1.9 ms, the next 3.8), so each part is switched off, on, off, on… and compared with its own "off"s only.
import { LOOK_PARTS, look, forceLook, forcedLook } from './look.js';

const median = l => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
const low = l => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 2] : NaN; };   /* (the card's time: the quarter mark — a phone's slow frames are its clock, not the picture's work) */
let running = false;
export async function measureLook(perf, { settle = 200, frames = 14, turns = 3, warm = 2500 } = {}) {
    if (running || look.k < 0.5) return null;
    running = true;
    const was = forcedLook(), none = Object.fromEntries(LOOK_PARTS.map(([id]) => [id, false])), all = Object.fromEntries(LOOK_PARTS.map(([id]) => [id, true]));
    const block = async parts => { forceLook({ ...parts }); await new Promise(r => setTimeout(r, settle)); return perf.sample(frames); };
    const sum = got => ({ gpu: low(got.map(f => f.gpu).filter(v => v != null)), cpu: median(got.map(f => f.cpu)), calls: median(got.map(f => f.calls)), tris: median(got.map(f => f.tris)) });
    const rows = [], offs = [];
    try {
        forceLook({ ...all }); await new Promise(r => setTimeout(r, warm));   /* (the grass sown, every shader made) */
        for (const [label, parts] of [...LOOK_PARTS.map(([id, l]) => [l, { ...none, [id]: true }]), ['All of them', all]]) {
            const off = [], on = [];
            for (let i = 0; i < turns; i++) for (const s of i % 2 ? [1, 0] : [0, 1]) (s ? on : off).push(...await block(s ? parts : none));   /* (off on, on off…: a phone slowly changing its speed weighs on both alike) */
            offs.push(...off); const a = sum(off), b = sum(on);
            rows.push({ label, ...b, d: { gpu: b.gpu - a.gpu, cpu: b.cpu - a.cpu, calls: b.calls - a.calls, tris: b.tris - a.tris } });
        }
        rows.unshift({ label: 'All off', ...sum(offs), d: null });
    } finally { forceLook(was); running = false; }
    return { mode: perf.gpuMode, rows };
}

export function showMeasure(res) {
    document.getElementById('lookmeasure')?.remove();
    const box = document.createElement('div'); box.id = 'lookmeasure';
    box.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;padding:14px 18px;border:1px solid #f3d88b88;border-radius:12px;background:#14111af2;color:#eee6d2;font:calc(14px * var(--ui, 1)) Georgia,serif;max-width:94vw;max-height:90vh;overflow:auto';
    if (!res) box.textContent = 'Stand in the glade, or on its road to Thaloria, to measure it (tap to close).';
    else {
        const d = (x, dp) => { return Number.isFinite(x) ? ` (${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(dp)})` : ''; }, f = (v, dp) => (Number.isFinite(v) ? v.toFixed(dp) : '—');
        const t = document.createElement('table'); t.style.cssText = 'border-spacing:12px 4px';
        const row = (cells, head) => { const r = document.createElement('tr'); cells.forEach((x, i) => { const c = document.createElement(head ? 'th' : 'td'); c.textContent = x; c.style.cssText = `text-align:${i ? 'right' : 'left'};font-weight:normal;${head ? 'color:#f3d88b' : ''};white-space:nowrap`; r.append(c); }); t.append(r); };
        row(['', res.mode === 'gpu' ? 'Graphics card ms' : 'Draw ms (timed to the end)', 'Game + draw calls ms', 'Draws', 'Triangles'], true);
        for (const r of res.rows) row([r.label, f(r.gpu, 1) + (r.d ? d(r.d.gpu, 1) : ''), f(r.cpu, 1) + (r.d ? d(r.d.cpu, 1) : ''), f(r.calls, 0) + (r.d ? d(r.d.calls, 0) : ''), `${f(r.tris / 1000, 0)}k` + (r.d ? d(r.d.tris / 1000, 0) : '')]);
        const note = document.createElement('div'); note.style.cssText = 'opacity:.7;margin-top:6px'; note.textContent = 'In brackets: what it adds, against the same view without it. 60 fps leaves 16.7 ms a frame, 30 fps 33 ms. Tap to close.';
        box.append(t, note);
    }
    box.onclick = () => box.remove();
    document.body.append(box);
}
