// The Sculptor's settings (2026-12-19, SCULPTOR_REVIEW_PLAN S3, the user: "a settings menu for the Sculptor, at least the
// accent colour, and useful things"): kept on this device (localStorage), applied as the page opens.
import * as THREE from 'three';

const KEY = 'sculptor.settings', EDITOR_KEY = 'amo3d.sculptor.ui';
const DEFAULTS = { accent: '#8b7bff', ui: 1, leftHanded: false, stage: 'dark', grid: false, light: 1, askLeave: true, startLast: false };
export const ACCENTS = [['#8b7bff', 'Violet'], ['#4aa3ff', 'Blue'], ['#2fbf9f', 'Teal'], ['#6cc04a', 'Green'], ['#e0a030', 'Amber'], ['#ff7a45', 'Orange'], ['#ff6b8b', 'Pink'], ['#e05a5a', 'Red']];
const STAGES = { dark: [0x24272e, 0x343842, 'Dark'], night: [0x121318, 0x23252c, 'Night'], grey: [0x5a5e66, 0x6e727a, 'Grey'], light: [0xc8ccd4, 0xb4b8c0, 'Light'] };

export function loadSettings() { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { ...DEFAULTS }; } }
const keep = S => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* (private mode) */ } };

const mix = (a, b, t) => { const c = new THREE.Color(a).lerp(new THREE.Color(b), t); return `#${c.getHexString()}`; };
function applyAccent(c) {
    const r = document.documentElement.style;
    r.setProperty('--accent', c); r.setProperty('--gold', c); r.setProperty('--hi', mix(c, '#ffffff', 0.45)); r.setProperty('--on', mix(c, '#16171c', 0.62));
}
let uiStyle = null;
function applyUi(S) {
    uiStyle ??= document.head.appendChild(document.createElement('style'));
    /* the interface's size: the bars and panels only (never the 3D stage, so picking points stays true) */
    const z = S.ui !== 1 ? `#top, .sc-panel, #scMenu, #dressTab, .pe-bar, .pe-tools, .pe-panel, #scSettings { zoom: ${S.ui}; }` : '';
    /* left-handed: the tool palette on the right, the properties on the left */
    const lh = S.leftHanded ? '.pe-tools { left: auto !important; right: 8px; } .pe-panel { right: auto !important; left: 8px; }' : '';
    uiStyle.textContent = z + lh;
}

/** Applied as the page opens: { scene, floor, lights: [hemisphere, sun] }. */
export function applySettings(S, { scene, floor, lights }) {
    applyAccent(S.accent); applyUi(S);
    const st = STAGES[S.stage] ?? STAGES.dark;
    scene.background = new THREE.Color(st[0]); floor.material.color.setHex(st[1]); document.documentElement.style.setProperty('--stage', `#${new THREE.Color(st[0]).getHexString()}`);
    let grid = scene.getObjectByName('sculptorGrid');
    if (S.grid && !grid) { grid = new THREE.GridHelper(6, 24, 0x888888, 0x555555); grid.name = 'sculptorGrid'; grid.position.y = 0.002; grid.material.transparent = true; grid.material.opacity = 0.35; scene.add(grid); }
    if (grid) grid.visible = !!S.grid;
    lights.forEach(l => { l.userData.base ??= l.intensity; l.intensity = l.userData.base * S.light; });
}

/** The Settings panel; onChange(S) re-applies. getUnsaved(): the editor's unsaved moves (for Ask before leaving). */
export function createSettingsPanel({ el, onChange, getUnsaved }) {
    const S = loadSettings();
    addEventListener('beforeunload', e => { if (S.askLeave && getUnsaved() > 0) { e.preventDefault(); e.returnValue = ''; } });
    const css = document.createElement('style');
    css.textContent = `#scSettings { position: fixed; top: 62px; right: 12px; width: 300px; max-height: calc(100% - 74px); overflow-y: auto; z-index: 45; display: none; padding: 6px 14px 14px;
  background: var(--panel); border: 1px solid var(--line2); border-radius: 14px; color: var(--text); font: 13px var(--font); box-shadow: 0 12px 30px #0008; }
#scSettings.on { display: block; }
#scSettings h3 { margin: 12px 0 6px; font: 600 10px var(--font); letter-spacing: .16em; color: var(--hi); text-transform: uppercase; }
#scSettings .ss-sw { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
#scSettings .ss-sw button { width: 30px; height: 30px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; }
#scSettings .ss-sw button.on { border-color: #fff; }
#scSettings .ss-sw input[type=color] { width: 34px; height: 30px; border: 0; background: none; padding: 0; cursor: pointer; }
#scSettings .ss-seg { display: flex; border: 1px solid var(--line2); border-radius: 8px; overflow: hidden; }
#scSettings .ss-seg button { flex: 1; height: 30px; border: 0; background: var(--btn); color: var(--dim); font: 12px var(--font); cursor: pointer; }
#scSettings .ss-seg button.on { background: var(--on); color: #fff; }
#scSettings label.ss-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 0; cursor: pointer; }
#scSettings input[type=range] { width: 100%; accent-color: var(--accent); }
#scSettings .ss-hint { font-size: 11px; color: var(--dim); }
@media (max-width: 760px) { #scSettings { top: auto; left: 0; right: 0; bottom: 0; width: auto; max-height: 78vh; border-radius: 16px 16px 0 0; } }`;
    document.head.append(css);
    const box = el('div', '', document.body); box.id = 'scSettings';
    const set = (k, v) => { S[k] = v; keep(S); onChange(S); draw(); };
    const seg = (parent, opts, cur, fn) => { const g = el('div', 'ss-seg', parent); for (const [v, t] of opts) { const b = el('button', v === cur ? 'on' : '', g); b.textContent = t; b.onclick = () => fn(v); } };
    const check = (parent, label, k, hint) => { const r = el('label', 'ss-row', parent); const t = el('span', '', r); t.textContent = label; const c = el('input', '', r); c.type = 'checkbox'; c.checked = !!S[k]; c.onchange = () => set(k, c.checked); if (hint) { const h = el('div', 'ss-hint', parent); h.textContent = hint; } };
    const editorPrefs = () => { try { return JSON.parse(localStorage.getItem(EDITOR_KEY) ?? '{}'); } catch { return {}; } };
    function draw() {
        box.replaceChildren();
        const head = el('h3', '', box); head.textContent = 'Accent colour';
        const sw = el('div', 'ss-sw', box);
        for (const [c, n] of ACCENTS) { const b = el('button', S.accent === c ? 'on' : '', sw); b.style.background = c; b.title = n; b.onclick = () => set('accent', c); }
        const pick = el('input', '', sw); pick.type = 'color'; pick.value = S.accent; pick.title = 'Any colour'; pick.onchange = () => set('accent', pick.value);
        el('h3', '', box).textContent = 'Interface';
        seg(box, [[0.85, 'Small'], [1, 'Normal'], [1.15, 'Large'], [1.3, 'Larger']], S.ui, v => set('ui', v));
        check(box, 'Left-handed (tools on the right)', 'leftHanded');
        el('h3', '', box).textContent = 'Stage';
        seg(box, Object.entries(STAGES).map(([k, v]) => [k, v[2]]), S.stage, v => set('stage', v));
        check(box, 'Floor grid', 'grid');
        const lr = el('label', 'ss-row', box); el('span', '', lr).textContent = `Light ${Math.round(S.light * 100)}%`;
        const rg = el('input', '', box); rg.type = 'range'; rg.min = 0.5; rg.max = 1.6; rg.step = 0.05; rg.value = S.light; rg.oninput = () => { S.light = +rg.value; keep(S); onChange(S); lr.firstChild.textContent = `Light ${Math.round(S.light * 100)}%`; };
        el('h3', '', box).textContent = 'Editing';
        { const r = el('label', 'ss-row', box); el('span', '', r).textContent = 'Mirror left and right'; const c = el('input', '', r); c.type = 'checkbox'; c.checked = editorPrefs().mirror !== false;
          c.onchange = () => { const p = editorPrefs(); p.mirror = c.checked; try { localStorage.setItem(EDITOR_KEY, JSON.stringify(p)); } catch { /* */ } };
          el('div', 'ss-hint', box).textContent = 'Taken as the editor opens (its Show › Mirror switch changes it too).'; }
        check(box, 'Ask before leaving with unsaved moves', 'askLeave');
        el('h3', '', box).textContent = 'Start';
        check(box, 'Open on the last model', 'startLast', 'Without it, the Sculptor opens on the bases.');
        const rs = el('button', 'sc-b', box); rs.style.marginTop = '12px'; rs.textContent = 'Back to the defaults'; rs.onclick = () => { Object.assign(S, DEFAULTS); keep(S); onChange(S); draw(); };
    }
    draw();
    return { el: box, toggle(on = !box.classList.contains('on')) { box.classList.toggle('on', on); }, S };
}

/** Where the Sculptor last was (Open on the last model). */
export function rememberLast(search) { try { localStorage.setItem('sculptor.last', search); } catch { /* */ } }
export function lastPlace() { try { return localStorage.getItem('sculptor.last'); } catch { return null; } }
