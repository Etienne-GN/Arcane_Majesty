// Options (O / touch MENU → Options / the title's OPTIONS): graphics quality, music volume, text size, camera
// sensitivity and invert, FPS counter, and the controls for keyboard, touch and gamepad.
import { settings, setSetting } from '../engine/settings.js';
import { checkForUpdate, openDownload, latestKnown, lastError, VERSION, BUILD, when, updateFrom, setUpdateFrom, updateServer, setUpdateServer } from './updates.js';
import { PRESETS, getTweaks, setTweaks } from '../engine/quality.js';
import { LOOK_PARTS, look, setLook } from '../engine/look.js';
import { ACTIONS, HOLD_MS, mapFor, modeOf, bind, resetMap, padCapture, label as padLabel } from '../engine/padmap.js';

export function createOptions({ quality, onQuality, onApply, onFps, onOnline, onMeasure = null, onlineHero = null, debug = null }) {
    const css = document.createElement('style');
    css.textContent = `
#options { position: fixed; inset: 0; z-index: 25; display: none; place-items: center; background: #05060acc; font-family: Georgia, serif; color: #eee6d2; }
#options.open { display: grid; }
#options .panel { width: min(640px, 94vw); max-height: 90vh; overflow: auto; padding: 18px 22px; border: 1px solid #f3d88b66; border-radius: 14px; background: linear-gradient(160deg, #1c1824f4, #0d0b12f8); }
#options h2 { margin: 0 0 8px; font-weight: normal; letter-spacing: .16em; color: #f3d88b; font-size: calc(24px * var(--ui, 1)); }
#options h3 { margin: 16px 0 8px; font-weight: normal; font-size: calc(14px * var(--ui, 1)); letter-spacing: .12em; text-transform: uppercase; opacity: .7; }
#options .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid #ffffff10; font-size: calc(16px * var(--ui, 1)); }
#options .seg { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
#options .seg button, #options .close { font: calc(15px * var(--ui, 1)) Georgia, serif; padding: 8px 14px; border-radius: 8px; border: 1px solid #eee6d244; background: #ffffff0a; color: #eee6d2; cursor: pointer; }
#options .seg button.on { border-color: #f3d88b; background: #f3d88b33; color: #fff3d0; }
#options input[type=range] { width: min(220px, 40vw); accent-color: #f3d88b; }
#options .val { min-width: 3.5em; text-align: right; opacity: .8; font-size: calc(15px * var(--ui, 1)); }
#options .note { font-size: calc(14px * var(--ui, 1)); opacity: .65; margin-top: 4px; }
#options .keys { display: grid; grid-template-columns: auto 1fr; gap: 4px 14px; font-size: calc(15px * var(--ui, 1)); }
#options .keys b { color: #f3d88b; font-weight: normal; white-space: nowrap; }
#options .close { float: right; }
#options .tabs { display: flex; gap: 4px; flex-wrap: wrap; margin: 4px 0 10px; border-bottom: 1px solid #c8963a55; padding-bottom: 8px; }
#options .tabs button { font: calc(15px * var(--ui, 1)) 'IM Fell English', Georgia, serif; padding: 7px 13px; border-radius: 9px 9px 0 0; }
#options .pending { margin: 12px 0 2px; padding: 10px 12px; border: 1px dashed #c8963a99; border-radius: 9px; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: calc(15px * var(--ui, 1)); }`;
    document.head.append(css);
    const root = document.createElement('div');
    root.id = 'options';
    document.body.append(root);
    const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    const touch = () => document.body.classList.contains('touch-mode');

    function seg(label, choices, current, pick) {
        const row = el('div', 'row'), s = el('div', 'seg');
        row.append(el('span', null, label), s);
        for (const [value, text] of choices) {
            const b = el('button', value === current ? 'on' : '', text);
            b.onclick = () => { pick(value); render(); };
            s.append(b);
        }
        return row;
    }
    function slider(label, key, min, max, step, fmt) {
        const row = el('div', 'row'), wrap = el('div', 'seg'), r = el('input'), v = el('span', 'val', fmt(settings[key]));
        Object.assign(r, { type: 'range', min, max, step, value: settings[key] });
        r.oninput = () => { setSetting(key, +r.value); v.textContent = fmt(+r.value); };
        wrap.append(r, v);
        row.append(el('span', null, label), wrap);
        return row;
    }

    // the graphics tweaks being edited (applied on reload); the preset they sit on
    let tw = getTweaks(), preset = quality.preset ?? quality.name, dirty = false;
    const cur = k => (k in tw ? tw[k] : PRESETS[preset][k]);
    const tweak = patch => { for (const [k, v] of Object.entries(patch)) { if (v === PRESETS[preset][k]) delete tw[k]; else tw[k] = v; } dirty = true; };
    const TABS = [['graphics', 'Graphics'], ['display', 'Display'], ['sound', 'Sound'], ['gameplay', 'Gameplay'], ['camera', 'Camera'], ['online', 'Online'], ['controls', 'Controls'], ['about', 'About'], ['debug', 'Debug']];
    let tab = (() => { try { return localStorage.getItem('amo3d.optTab') || 'graphics'; } catch { return 'graphics'; } })();

    function render() {
        root.textContent = '';
        const p = el('div', 'panel');
        const close = el('button', 'close', 'Close ✕'); close.onclick = () => toggle(false);
        p.append(close, el('h2', null, 'Options'));
        const bar = el('div', 'tabs');
        for (const [id, label] of TABS) { const b = el('button', id === tab ? 'on' : '', label); b.onclick = () => { tab = id; try { localStorage.setItem('amo3d.optTab', id); } catch { /* storage blocked */ } render(); }; bar.append(b); }
        p.append(bar);
        const T = id => tab === id;

        if (T('graphics')) {
            const custom = Object.keys(tw).length > 0;
            p.append(seg('Preset', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], custom ? null : preset, v => { preset = v; tw = {}; dirty = true; }));
            p.append(el('div', 'note', custom ? `Custom — based on ${PRESETS[preset].name}. Pick a preset to reset every setting below.` : 'A preset sets everything below; change any one of them to make it your own.'));
            p.append(el('h3', null, 'Detail'));
            p.append(seg('Resolution', [[0.75, 'Low'], [1, 'Normal'], [1.25, 'Clear'], [1.5, 'Sharp'], [2, 'Sharpest']], (r => r <= 0.85 ? 0.75 : r <= 1.12 ? 1 : r <= 1.37 ? 1.25 : r <= 1.75 ? 1.5 : 2)(+cur('pixelRatio')), v => tweak({ pixelRatio: v })));
            p.append(seg('View distance', [[0.6, 'Short'], [0.8, 'Medium'], [1, 'Far'], [1.3, 'Farthest']], cur('fogFar') <= 0.65 ? 0.6 : cur('fogFar') <= 0.85 ? 0.8 : cur('fogFar') <= 1.05 ? 1 : 1.3, v => tweak({ fogFar: v, ...(v <= 0.6 ? { view: 4, fogCap: 480, placeR: 480 } : v <= 0.8 ? { view: 5, fogCap: 620, placeR: 620 } : { view: 6, fogCap: null, placeR: null }) })));   /* (the land streams as far as the fog lets you see) */
            /* (2026-12-10: was "Vegetation" (foliage) — it showed Full on low, yet only thinned the glade's bushes; what low really lowers is the trees' detail) */
            p.append(seg('Tree detail', [[0, 'Simple'], [1, 'Plain'], [2, 'Detailed']], cur('treeDetail') ?? 2, v => tweak({ treeDetail: v })));
            p.append(el('div', 'note', 'Every tree stays — the woods keep their look; lower detail draws them with fewer faces.'));
            { const d = cur('decor'), dn = d === true ? 1 : d === false ? 0 : +d; p.append(seg('Flowers & grass', [[0, 'None'], [0.35, 'Few'], [0.65, 'Some'], [1, 'Full']], dn <= 0 ? 0 : dn <= 0.45 ? 0.35 : dn <= 0.8 ? 0.65 : 1, v => tweak({ decor: v }))); }
            p.append(el('div', 'note', 'Flowers, grass tufts and little plants.'));
            p.append(el('h3', null, 'Light and shadow'));
            const sh = !cur('shadows') ? 'off' : cur('shadowMap') <= 1024 ? 'low' : cur('shadowMap') <= 2048 ? 'medium' : 'high';
            p.append(seg('Shadows', [['off', 'Off'], ['low', 'Soft'], ['medium', 'Precise'], ['high', 'Very precise']], sh, v => tweak(v === 'off' ? { shadows: false } : { shadows: true, shadowMap: { low: 1024, medium: 2048, high: 4096 }[v], shadowRange: { low: 40, medium: 48, high: 72 }[v] })));
            p.append(seg('Lamps lit at once', [[4, '4'], [6, '6'], [8, '8'], [12, '12']], cur('lights'), v => tweak({ lights: v })));
            p.append(seg('Materials', [[true, 'Simple'], [false, 'Detailed']], !!cur('lite'), v => tweak({ lite: v })));
            p.append(seg('Smooth edges', [[false, 'Off'], [true, 'On']], !!cur('antialias'), v => tweak({ antialias: v })));
            p.append(el('h3', null, 'Look (the glade and its road to Thaloria)'));   /* (2026-12-26: engine/look.js; each at once, no reload) */
            for (const [id, label] of LOOK_PARTS) {
                p.append(seg(label, [[false, 'Off'], [true, 'On']], look.on(id), v => setLook(id, v)));
                if (id === 'grass') p.append(slider('Grass distance', 'grassR', 40, 75, 5, v => `${v < 50 ? 'Low' : v < 60 ? 'Medium' : v < 70 ? 'High' : 'Very high'} · ${v} m`));   /* (2026-12-27, the user: "it seemed too close at some moments") */
            }
            { const row = el('div', 'row'), s2 = el('div', 'seg'), b = el('button', null, 'Measure'); b.onclick = () => onMeasure?.(); s2.append(b); row.append(el('span', null, 'What each one costs here'), s2); p.append(row); }
            p.append(el('div', 'note', 'Seen in the glade and along its road to Thaloria for now. Applies at once. Measure times each one alone, for about a minute — stand still.'));
            p.append(el('h3', null, 'Frame rate'));
            p.append(seg('Frame rate', [[0, 'As fast as it can'], [30, '30 fps']], settings.fpsCap === 30 ? 30 : 0, v => setSetting('fpsCap', v)));
            p.append(el('div', 'note', '30 fps: steadier on a slower phone, and cooler, and the battery lasts longer. Applies at once.'));
            p.append(el('h3', null, 'Effects'));
            p.append(seg('Particles in the air', [[0.3, 'Few'], [0.6, 'Some'], [1, 'Many']], cur('particles') <= 0.4 ? 0.3 : cur('particles') <= 0.85 ? 0.6 : 1, v => tweak({ particles: v })));
            p.append(el('div', 'note', 'Rain, snow, ash, motes and embers.'));
            if (dirty) {
                const box = el('div', 'pending'), go = el('button', null, 'Apply (reloads)');
                box.append(el('span', null, 'Graphics changes apply after a reload — your progress is saved first.'), go);
                go.onclick = () => { setTweaks(tw); onApply ? onApply(preset, tw) : onQuality(preset); };
                p.append(box);
            }
        }
        if (T('display')) {
        p.append(seg('Text size', [[1, 'Normal'], [1.15, 'Large'], [1.3, 'Larger']], settings.textSize, v => setSetting('textSize', v)));
        p.append(seg('Companions (trial)', [['off', 'None'], ['tavi', 'Tavi'], ['elira', 'Elira'], ['both', 'Both']], settings.companions ?? 'off', v => setSetting('companions', v)));   /* (2026-12-30: tried in today's world, game/companions.js) */
        p.append(seg('Creature health bars', [[true, 'Shown'], [false, 'Hidden']], settings.healthBars !== false, v => setSetting('healthBars', v)));   /* (names and health over creatures: enemyCore.js) */
        p.append(seg('Coordinates', [[false, 'Hidden'], [true, 'Shown']], settings.showCoords, v => setSetting('showCoords', v)));
        p.append(seg('Frames per second', [[false, 'Hidden'], [true, 'Shown']], settings.showFps, v => { setSetting('showFps', v); onFps?.(v); }));

        }
        if (T('sound')) {
        p.append(slider('Music', 'music', 0, 1, 0.05, v => `${Math.round(v * 100)}%`));
        p.append(slider('Effects', 'sfx', 0, 1, 0.05, v => `${Math.round(v * 100)}%`));

        }
        if (T('gameplay')) {
        p.append(seg('Fireball aim', [['camera', 'Where I look'], ['facing', 'Where Eldrin faces']], settings.aim ?? 'camera', v => setSetting('aim', v)));
        p.append(seg('Timed moments (trades)', [[true, 'On'], [false, 'Off — always "good"']], settings.moments !== false, v => setSetting('moments', v)));   /* (Harvest: the timing bar can be skipped) */
        p.append(seg('Two-hand actions', [[true, 'On'], [false, 'Off (classic)']], settings.hands !== false, v => setSetting('hands', v)));
        p.append(seg('God mode (testing)', [[false, 'Off'], [true, 'On']], !!settings.god, v => setSetting('god', v)));
        p.append(el('div', 'note', 'God mode: no damage, endless mana and Vigor, every blow lands for 9999, falls don\'t hurt, and boss gates open (the world map can travel anywhere). Quests are left as they are.'));

        }
        if (T('camera')) {
        p.append(seg('Minimap', [[false, 'Turns with the camera'], [true, 'North up']], !!settings.miniNorth, v => setSetting('miniNorth', v)));
        p.append(slider('Turn speed', 'camSens', 0.4, 2, 0.1, v => `${v.toFixed(1)}×`));
        p.append(seg('Vertical', [[false, 'Normal'], [true, 'Inverted']], settings.invertY, v => setSetting('invertY', v)));

        }
        if (T('online')) {
        const field = (label, key, ph) => {
            const row = el('div', 'row'), inp = el('input');
            Object.assign(inp, { type: 'text', value: settings[key] ?? '', placeholder: ph, maxLength: 60 });
            inp.style.cssText = 'width:min(240px,46vw);padding:7px 9px;font:inherit;color:#fff;background:#0b0a10;border:1px solid #eee6d244;border-radius:7px';
            inp.onchange = () => setSetting(key, inp.value.trim());
            row.append(el('span', null, label), inp);
            return row;
        };
        // who goes online: the hero of the save being played (change it on the title's Saves screen)
        { const h = onlineHero?.(); if (h) p.append(el('div', 'note', `You appear online as ${h.name}${h.level ? `, level ${h.level}` : ''} — the hero of the save you are playing (pick another on the title screen, Saves).`)); }
        p.append(field('Your name', 'onlineName', 'your hero\'s name'));
        // The servers (2026-11-26, §3 6.4): a list of your own, each asked how many are on it and how fast it answers;
        // pick one to play on. An address with https:// (or a page served over https) connects securely (wss).
        const here = `${location.hostname || 'localhost'}:3003`;
        const servers = () => { const l = Array.isArray(settings.servers) ? settings.servers.filter(x => typeof x === 'string' && x.trim()) : []; if (!l.length) l.push(settings.server || here); if (settings.server && !l.includes(settings.server)) l.unshift(settings.server); return [...new Set(l)].slice(0, 12); };
        const list = el('div'); list.style.cssText = 'display:flex;flex-direction:column;gap:6px;margin:6px 0';
        const urlOf = a => (/^https?:\/\//.test(a) ? a : `${location.protocol === 'https:' && !globalThis.Capacitor?.isNativePlatform?.() ? 'https' : 'http'}://${a}`).replace(/\/$/, '');
        const drawServers = () => {
            list.textContent = '';
            for (const a of servers()) {
                const row = el('div', 'row'), cur = (settings.server || here) === a;
                const name = el('span', null, `${cur ? '● ' : ''}${a}`); name.style.cssText = `flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;${cur ? 'color:#f3d88b' : ''}`;
                const st = el('span', null, '…'); st.style.cssText = 'opacity:.75;margin:0 8px;white-space:nowrap';
                const t0 = performance.now();
                fetch(`${urlOf(a)}/status`, { signal: AbortSignal.timeout?.(4000) }).then(r => r.json()).then(j => { st.textContent = `${j.players} online · ${Math.round(performance.now() - t0)} ms`; st.style.color = '#9fe0a0'; }).catch(() => { st.textContent = 'no answer'; st.style.color = '#ff9a8a'; });
                const use = el('button', null, cur ? 'In use' : 'Use'); use.disabled = cur;
                use.onclick = () => { setSetting('server', a); if (settings.online) { onOnline?.(false); onOnline?.(true); } drawServers(); };
                const del = el('button', null, '✕'); del.title = 'Remove from the list';
                del.onclick = () => { setSetting('servers', servers().filter(x => x !== a)); if (cur) setSetting('server', ''); drawServers(); };
                row.append(name, st, use, del); list.append(row);
            }
            const add = el('div', 'row'), inp = el('input');
            Object.assign(inp, { type: 'text', placeholder: 'add a server: address:port or https://…', maxLength: 80 });
            inp.style.cssText = 'flex:1;padding:7px 9px;font:inherit;color:#fff;background:#0b0a10;border:1px solid #eee6d244;border-radius:7px';
            const addB = el('button', null, 'Add');
            addB.onclick = () => { const v = inp.value.trim(); if (!v) return; setSetting('servers', [...servers(), v]); drawServers(); };
            add.append(inp, addB); list.append(add);
            // (0.67) Find a game server on this network: the usual home subnets asked for /status on :3003, a few at a time.
            const find = el('div', 'row'), fb = el('button', null, 'Find servers on this network'), fs = el('span', null, '');
            fs.style.cssText = 'opacity:.75;margin-left:8px';
            fb.onclick = async () => {
                fb.disabled = true; let found = 0;
                const hosts = ['192.168.0', '192.168.1', '10.0.0'].flatMap(n => Array.from({ length: 254 }, (_, i) => `${n}.${i + 1}:3003`));
                for (let k = 0; k < hosts.length; k += 48) {
                    fs.textContent = `asking ${k}/${hosts.length}…`;
                    await Promise.all(hosts.slice(k, k + 48).map(a => fetch(`${urlOf(a)}/status`, { signal: AbortSignal.timeout?.(1200) }).then(r => r.json()).then(j => {
                        if (typeof j?.players !== 'number' || servers().includes(a)) return;
                        found++; setSetting('servers', [...servers(), a]);
                    }).catch(() => {})));
                }
                fs.textContent = found ? `${found} found` : 'none found'; fb.disabled = false; drawServers();
            };
            find.append(fb, fs); list.append(find);
        };
        const h3 = el('div', 'note', 'Servers'); h3.style.cssText = 'margin-top:8px;letter-spacing:.12em;text-transform:uppercase;opacity:.75';
        p.append(h3, list); drawServers();
        p.append(seg('Play online', [[false, 'Off'], [true, 'On']], !!settings.online, v => { setSetting('online', v); onOnline?.(v); }));
        p.append(el('div', 'note', 'Everyone on the same server sees each other, and the same sky. The server runs on a PC (systemctl --user start amo3d-server, or npm run server); on a phone, Find servers on this network adds it.'));

        }
        if (T('debug') && debug) {   // (2026-12-06) for testing: the hour, the weather, a heal, gold, a level, a jump anywhere
            p.append(el('h3', null, 'Time'));
            const h = debug.hour;
            p.append(seg('Time of day', [[6, 'Dawn'], [9, 'Morning'], [12, 'Noon'], [17, 'Afternoon'], [20, 'Dusk'], [0, 'Midnight']], [6, 9, 12, 17, 20, 0].find(x => Math.abs(x - h) < 0.5) ?? null, v => debug.setHour(v)));
            { const row = el('div', 'row'), wrap = el('div', 'seg'), r = el('input'), v = el('span', 'val', `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`);
              Object.assign(r, { type: 'range', min: 0, max: 23.75, step: 0.25, value: h });
              r.oninput = () => { debug.setHour(+r.value); v.textContent = `${String(Math.floor(+r.value)).padStart(2, '0')}:${String(Math.round((+r.value % 1) * 60)).padStart(2, '0')}`; };
              wrap.append(r, v); row.append(el('span', null, 'Hour'), wrap); p.append(row); }
            p.append(seg('Clock', [[false, 'Running'], [true, 'Stopped']], debug.freeze, v => debug.setFreeze(v)));
            p.append(el('h3', null, 'Weather'));
            p.append(seg('Weather', [[null, 'Natural'], ...debug.WEATHERS], debug.weather, v => debug.setWeather(v)));
            p.append(el('h3', null, 'Hero'));
            p.append(seg('God mode', [[false, 'Off'], [true, 'On']], !!settings.god, v => setSetting('god', v)));
            { const row = el('div', 'row'), s2 = el('div', 'seg');
              for (const [t, fn] of [['Full heal', () => debug.heal()], ['+100 gold', () => debug.gold(100)], ['+1000 gold', () => debug.gold(1000)], ['Level up', () => debug.levelUp()]]) { const b = el('button', null, t); b.onclick = () => { fn(); render(); }; s2.append(b); }
              row.append(el('span', null, 'Give'), s2); p.append(row); }
            p.append(el('h3', null, 'Readouts'));
            p.append(seg('FPS and counters', [[false, 'Off'], [true, 'On']], !!settings.showFps, v => { setSetting('showFps', v); onFps?.(v); }));
            p.append(seg('Coordinates', [[false, 'Off'], [true, 'On']], !!settings.showCoords, v => setSetting('showCoords', v)));
            const pl = debug.places();
            if (pl.length) {
                p.append(el('h3', null, 'Go to'));
                const grid = el('div', 'seg'); grid.style.cssText = 'flex-wrap:wrap;gap:6px';
                for (const [id, name] of pl) { const b = el('button', null, name); b.onclick = () => { toggle(false); debug.go(id); }; grid.append(b); }
                p.append(grid);
            }
        }
        if (T('about')) {
        // The app's version, and the newest release on GitHub (CI builds it from a tag; the download installs over this one).
        p.append(el('h3', null, 'Version'));
        const ver = el('div', 'note', `This is ${VERSION === 'dev' ? 'a test build' : `version ${VERSION}`}, built ${when(BUILD)}.`);
        const chk = el('button', null, 'Check for updates');
        chk.style.cssText = 'margin: 4px 0 8px; padding: 8px 14px; border-radius: 8px; font: inherit; cursor: pointer;';
        const check = async () => {
            const srv = updateFrom() === 'server'; ver.textContent = srv ? `Asking ${updateServer()}…` : 'Asking GitHub…';
            const u = await checkForUpdate({ force: true });
            if (u) { ver.textContent = u.title ? `${u.title}.` : `Version ${u.version} is available.`; chk.textContent = u.title ? 'Download it' : `Download version ${u.version}`; chk.onclick = () => openDownload(u); }
            else ver.textContent = lastError() ? (srv ? `The server: ${lastError()}.` : `Could not reach GitHub (${lastError()}).`) : `You have the newest version${latestKnown() ? ` (${latestKnown()})` : ''}.`;
        };
        chk.onclick = check;
        const from = el('div');
        const drawFrom = () => {
            from.textContent = '';
            from.append(seg('Updates come from', [['github', 'GitHub'], ['server', 'My server']], updateFrom(), v => { setUpdateFrom(v); render(); }));
            if (updateFrom() !== 'server') { from.append(el('div', 'note', 'The finished versions, for everyone.')); return; }
            const row = el('div', 'row'), inp = el('input');
            Object.assign(inp, { type: 'text', value: updateServer(), maxLength: 80, spellcheck: false, autocapitalize: 'off' });
            inp.style.cssText = 'flex:1;min-width:0;padding:7px 9px;font:inherit;color:#fff;background:#0b0a10;border:1px solid #eee6d244;border-radius:7px';
            inp.onchange = () => { setUpdateServer(inp.value); inp.value = updateServer(); chk.textContent = 'Check for updates'; chk.onclick = check; };
            row.append(el('span', null, 'Server address'), inp);
            from.append(row, el('div', 'note', 'The newest build on your PC: same Wi-Fi, game server running.'));
        };
        drawFrom();
        p.append(ver, from, chk);
        }
        if (T('controls')) {
        p.append(seg('Next step (gold mark)', [[true, 'Shown'], [false, 'Hidden']], settings.goalMark !== false, v => setSetting('goalMark', v)));
        p.append(seg('First hints', [[true, 'Shown'], [false, 'Hidden']], settings.hints !== false, v => setSetting('hints', v)));   /* (0.71: the controls taught as a new hero needs them — game/actOne.js) */
        const keys = el('div', 'keys');
        const rows = touch() ? [
            ['Left half', 'move — push past the ring to sprint'], ['Right half', 'drag to turn the camera, pinch to zoom'],
            ['CAST / HIT / HOP', 'your spell, strike, hop (hop through a swing to dodge it)'], ['Double-tap HOP', 'Blink-Step (once learned)'], ['Skills', 'beside the action buttons, once learned'],
            ['MENU', 'satchel, hero, map, journal, codex, book, Aetheric Tear, chat, options, quit'], ['Back button', 'pause · save · quit'], ['Minimap', 'tap for the world map'], ['Prompt', 'tap it to talk, open, gather'],
        ] : [
            ['WASD', 'move'], ['Shift', 'sprint'], ['Space', 'hop (through a swing to dodge it)'], ['F / right-click', 'fireball'], ['Click / R', 'strike'],
            ['1–4', 'hotbar'], ['Z X V', 'style skills'], ['G', 'talk, open, gather'], ['I / Tab', 'satchel'], ['C', 'character'], ['M', 'map'],
            ['J', 'journal'], ['K', 'codex'], ['Y', 'Aetheric Tear'], ['L', 'Aether Sight'], ['O', 'options'], ['B', 'the Book: skills, spells, styles'], ['Esc', 'pause · save · quit'], ['Enter', 'chat (online)'], ['Left Alt / H', 'the class slot: use the one shown'], ['T', 'class slot: tap — the next · hold — choose (mouse, wheel or ← →)'], ['F1', 'controls card'], ['Drag mouse / wheel', 'turn / zoom the camera'], ['Q / E', 'turn the camera'],
            ['Gamepad', 'left stick move, right stick camera; every button is listed (and remappable) below'],
        ];
        for (const [k, d] of rows) keys.append(el('b', null, k), el('span', null, d));
        p.append(keys);
        // The gamepad's buttons, remappable (engine/padmap.js): select an action, press its new button (hold it for a
        // held binding). A button another action uses swaps the two.
        const mode = modeOf(settings.hands !== false), M = mapFor(mode);
        p.append(el('h3', null, `Gamepad buttons — ${mode === 'hands' ? 'two-hand actions' : 'classic controls'}`));
        p.append(el('div', 'note', padMsg || 'Select an action, then press its new button on the gamepad. Hold the button to make it a held binding (it then fires after half a second; the same button\'s tap fires on release). A button already in use is taken over (the other action gets this one\'s old button when it can).'));
        for (const a of ACTIONS[mode]) {
            const row = el('div', 'row'), btn = el('button', null, padWait === a.id ? 'Press a button…' : (M[a.id] ?? []).map(padLabel).join(' · ') || '—');
            btn.style.cssText = 'min-width:150px;padding:6px 12px;border-radius:8px;font:inherit;cursor:pointer;' + (padWait === a.id ? 'outline:2px solid #f3d88b' : '');
            btn.onclick = () => (padWait === a.id ? stopCapture('') : startCapture(mode, a));
            row.append(el('span', null, a.label), btn);
            p.append(row);
        }
        const reset = el('button', null, 'Reset to defaults');
        reset.style.cssText = 'margin:8px 0;padding:8px 14px;border-radius:8px;font:inherit;cursor:pointer';
        reset.onclick = () => { resetMap(mode); padMsg = 'The default buttons are back.'; render(); };
        p.append(reset);
        }
        root.append(p);
    }
    // Waiting for a gamepad button (the mapping screen): every button released first, then the first one pressed;
    // held past HOLD_MS it is a held binding. Gameplay and menu navigation leave the pad alone meanwhile.
    let padWait = null, padMsg = '', padRaf = 0;
    function stopCapture(msg) { padWait = null; padCapture.on = false; clearTimeout(padRaf); padMsg = msg; render(); }
    function startCapture(mode, a) {
        clearTimeout(padRaf); padWait = a.id; padCapture.on = true; padMsg = `Press the new button for “${a.label}” (hold it for a held binding) — or select it again to cancel.`; render();
        let clear = false, down = null; const t0 = performance.now();
        const step = () => {
            const pad = [...(navigator.getGamepads?.() ?? [])].find(q => q && q.connected);
            const pressedNow = pad ? pad.buttons.map((x, i) => (x.pressed ? i : -1)).filter(i => i >= 0) : [];
            if (!clear) { if (!pressedNow.length) clear = true; }
            else if (down == null) { if (pressedNow.length) down = { b: pressedNow[0], t: performance.now() }; }
            else {
                const held = performance.now() - down.t;
                if (!pressedNow.includes(down.b) || held > HOLD_MS + 50) {
                    const binding = { b: down.b, hold: held > HOLD_MS }, other = bind(mode, a.id, binding);
                    const otherLabel = other ? ACTIONS[mode].find(x => x.id === other)?.label : null;
                    // (a held button must be let go before the game reads it again: wait for the release, then hand the pad back)
                    const finish = () => { const pd = [...(navigator.getGamepads?.() ?? [])].find(q => q && q.connected); if (pd?.buttons[down.b]?.pressed) { padRaf = setTimeout(finish, 16); return; }
                        stopCapture(`${a.label}: ${padLabel(binding)}${otherLabel ? ` — taken from ${otherLabel}, which now has: ${(mapFor(mode)[other] ?? []).map(padLabel).join(' · ') || 'no button'}` : ''}.`); };
                    finish(); return;
                }
            }
            if (performance.now() - t0 > 10000) return stopCapture(pad ? 'No button pressed — nothing changed.' : 'No gamepad found — connect one and press any button first.');
            padRaf = setTimeout(step, 16);   // (a timer, not a frame callback: browsers throttle those)
        };
        padRaf = setTimeout(step, 16);
    }
    function toggle(on = !root.classList.contains('open')) {
        root.classList.toggle('open', on);
        if (!on && padWait) stopCapture('');
        if (on) { tw = getTweaks(); preset = quality.preset ?? quality.name; dirty = false; render(); }
    }
    addEventListener('keydown', e => {
        if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName) && e.code !== 'Escape') return;
        if (e.code === 'KeyO' && !document.body.classList.contains('title-on')) toggle();
        else if (e.code === 'Escape' && root.classList.contains('open')) toggle(false);
    });
    return { toggle, get open() { return root.classList.contains('open'); } };
}
