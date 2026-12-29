// World map and minimap — a hand-drawn chart. The map is painted once per place from the terrain, like an old
// survey: parchment land (tinted by the region's ground), watercolour water with an inked shoreline, sand, hatched
// rock and pale snow, and every tree inked as a little symbol. Unexplored ground is blank parchment (amo's fog of
// war, fog.js, 0.5 m tiles, saved in stats.explored).
//   World map (M / MENU → Map / tap the minimap): a leather frame, the place's name, a compass rose and a scale
//   bar; drawn icons for places, exits (labelled with where they lead), campfires, boards, cairns…; drag or one
//   finger to pan, wheel or pinch to zoom; tap a place (or anywhere) to set a waypoint, tap it again to clear.
//   Minimap: a bronze ring with N on the rim, turning with the camera (Options → Minimap: north up instead);
//   the icons, creatures, the waypoint — or an arrow on the rim with the distance when it is off the edge.
import { edgeDist } from '../engine/stream.js';
import '@fontsource/im-fell-english/400.css';
import { fog as F } from '@rules';
import { settings } from '../engine/settings.js';
const VERSION_Q = import.meta.env.VITE_APP_VERSION || 'dev';   /* (in the URL of the files that keep their name between versions: no cache serves an old one) */

let TILE = 0.5;               // metres per amo tile (per map: mapInfo.tileM — the open world charts its fog coarser)
const REVEAL_M = 34;          // you see far in 3D: reveal this many metres around you
let PX_PER_M = 2;             // map art resolution (per map: mapInfo.pxPerM — the open world is painted coarse, its places laid on top)
const MINI_R = 40;            // metres shown around you on the minimap
const PARCH = [228, 211, 168], INK = '#3a2a18';
const STATION = { campfire: 'fire', hearth: 'hearth', alchemy: 'flask', workbench: 'saw', board: 'board', gate: 'stones', cairn: 'cairn',
    forge: 'anvil', small_forge: 'anvil', tanning: 'hide', loom: 'loom', jeweller: 'gem' };   /* (Harvest: the trades' stations) */
const STATION_NAME = { forge: 'Forge and Anvil', small_forge: 'Small Forge', tanning: 'Tanning Rack', loom: 'Loom', jeweller: "Jeweller's Bench", workbench: 'Workbench', alchemy: 'Cauldron', hearth: 'Hearth', campfire: 'Campfire' };

// Small drawn icons, centred on 0,0, about 2·s across.
function icon(g, kind, x, y, s, col = INK) {
    g.save(); g.translate(x, y); g.lineWidth = Math.max(1.2, s * 0.18); g.strokeStyle = col; g.fillStyle = col; g.lineJoin = 'round'; g.lineCap = 'round';
    const P = (pts, fill = false) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a * s, b * s) : g.moveTo(a * s, b * s))); fill ? g.fill() : g.stroke(); };
    switch (kind) {
        case 'tower': P([[-0.5, 1], [-0.45, -0.6], [-0.6, -0.6], [-0.6, -1], [-0.3, -1], [-0.3, -0.8], [0, -0.8], [0, -1], [0.3, -1], [0.3, -0.8], [0.6, -0.8], [0.6, -0.6], [0.45, -0.6], [0.5, 1], [-0.5, 1]]); break;
        case 'stones': for (const dx of [-0.6, 0, 0.6]) P([[dx - 0.22, 0.9], [dx - 0.2, -0.5 - (dx ? 0 : 0.3)], [dx + 0.2, -0.5 - (dx ? 0 : 0.3)], [dx + 0.22, 0.9]], true); break;
        case 'water': for (const dy of [-0.35, 0.35]) { g.beginPath(); g.moveTo(-0.9 * s, dy * s); g.quadraticCurveTo(-0.45 * s, (dy - 0.4) * s, 0, dy * s); g.quadraticCurveTo(0.45 * s, (dy + 0.4) * s, 0.9 * s, dy * s); g.stroke(); } break;
        case 'fire': g.fillStyle = '#b8401a'; P([[0, -1], [0.55, 0.1], [0.4, 0.8], [0, 1], [-0.4, 0.8], [-0.55, 0.1], [-0.15, -0.3]], true); g.fillStyle = '#f0b040'; P([[0, -0.2], [0.25, 0.4], [0, 0.85], [-0.25, 0.4]], true); break;
        case 'den': P([[0, -1], [1, 0.85], [-1, 0.85], [0, -1]]); P([[0, -0.35], [0, 0.3]]); g.beginPath(); g.arc(0, 0.6 * s, s * 0.08, 0, Math.PI * 2); g.fill(); break;
        case 'door': g.fillRect(-0.45 * s, -0.7 * s, 0.9 * s, 1.5 * s); g.fillStyle = '#e4d3a8'; g.beginPath(); g.arc(0.2 * s, 0.15 * s, 0.1 * s, 0, Math.PI * 2); g.fill(); break;
        case 'gate': case 'exit': g.beginPath(); g.moveTo(-0.7 * s, s); g.lineTo(-0.7 * s, -0.2 * s); g.arc(0, -0.2 * s, 0.7 * s, Math.PI, 0); g.lineTo(0.7 * s, s); g.stroke(); break;
        case 'hearth': g.beginPath(); g.arc(0, 0.1 * s, 0.75 * s, 0, Math.PI); g.lineTo(-0.75 * s, 0.1 * s); g.fill(); P([[-0.3, -0.2], [-0.2, -0.9]]); P([[0.25, -0.2], [0.35, -0.9]]); break;
        case 'flask': P([[-0.2, -1], [0.2, -1], [0.2, -0.3], [0.7, 0.8], [-0.7, 0.8], [-0.2, -0.3], [-0.2, -1]]); break;
        case 'anvil': P([[-0.9, -0.3], [0.9, -0.3], [0.5, 0.1], [0.3, 0.1], [0.4, 0.8], [-0.4, 0.8], [-0.3, 0.1], [-0.6, 0.1]], true); break;
        case 'saw': P([[-0.9, -0.2], [0.7, -0.2], [0.9, 0.3], [-0.9, 0.3], [-0.9, -0.2]], true); P([[-0.6, 0.3], [-0.6, 0.9]]); P([[0.6, 0.3], [0.6, 0.9]]); break;
        case 'hide': P([[-0.6, -0.9], [0, -0.7], [0.6, -0.9], [0.8, 0], [0.5, 0.9], [0, 0.7], [-0.5, 0.9], [-0.8, 0], [-0.6, -0.9]], true); break;
        case 'loom': g.strokeRect(-0.75 * s, -0.9 * s, 1.5 * s, 1.8 * s); for (const dx of [-0.35, 0, 0.35]) P([[dx, -0.9], [dx, 0.9]]); break;
        case 'gem': P([[-0.7, -0.3], [-0.35, -0.8], [0.35, -0.8], [0.7, -0.3], [0, 0.9], [-0.7, -0.3]], true); break;
        case 'board': g.strokeRect(-0.8 * s, -0.8 * s, 1.6 * s, 1.2 * s); P([[-0.4, -0.4], [0.4, -0.4]]); P([[-0.4, 0], [0.2, 0]]); P([[-0.5, 0.4], [-0.5, 1]]); P([[0.5, 0.4], [0.5, 1]]); break;
        case 'cairn': for (const [w, y0] of [[0.8, 0.9], [0.6, 0.35], [0.4, -0.15], [0.22, -0.6]]) { g.beginPath(); g.ellipse(0, y0 * s, w * s, 0.22 * s, 0, 0, Math.PI * 2); g.fill(); } break;
        case 'house': P([[-0.8, 0], [0, -0.85], [0.8, 0], [0.6, 0], [0.6, 0.9], [-0.6, 0.9], [-0.6, 0], [-0.8, 0]], true); break;
        case 'pin': g.fillStyle = '#b8301a'; g.beginPath(); g.arc(0, -0.55 * s, 0.5 * s, 0, Math.PI * 2); g.fill(); P([[-0.35, -0.3], [0, 1], [0.35, -0.3]], true); g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(0, -0.55 * s, 0.2 * s, 0, Math.PI * 2); g.fill(); break;
        default: g.beginPath(); g.arc(0, 0, 0.45 * s, 0, Math.PI * 2); g.fill();
    }
    g.restore();
}

export function createMapView({ stats, hud, quality = null }) {
    const css = document.createElement('style');
    css.textContent = `
#minimap { position: fixed; right: 18px; top: 78px; width: 170px; height: 170px; border-radius: 50%; overflow: hidden; z-index: 4; pointer-events: auto;
    box-shadow: 0 0 0 3px #6a4a22, 0 0 0 5px #c8963a, 0 0 0 7px #3a2410, 0 5px 16px #000b; cursor: pointer; }
#minimap:hover { box-shadow: 0 0 0 3px #8a6a32, 0 0 0 5px #f3d88b, 0 0 0 7px #3a2410, 0 5px 16px #000b; }
#worldmap { position: fixed; inset: 0; z-index: 9; display: none; place-items: center; background: #05060ad8; font-family: 'IM Fell English', Georgia, serif; color: #f1e4c8; }
#worldmap.open { display: grid; }
#worldmap .frame { position: relative; display: flex; flex-direction: column; width: min(1040px, 96vw); height: min(680px, calc(100vh - 20px)); box-sizing: border-box; padding: 10px 12px 10px;
    border-radius: 14px; background: linear-gradient(135deg, #4a2c18, #2e1a0c); box-shadow: 0 12px 40px #000c, inset 0 0 0 2px #8a5a2a, inset 0 0 0 5px #2a140a, inset 0 0 0 6px #b08040; }
#worldmap .bar { flex: none; min-height: calc(36px * var(--ui, 1)); box-sizing: border-box; display: flex; align-items: center; gap: 10px; padding: 0 46px 8px 6px; flex-wrap: wrap; }
#worldmap h2 { margin: 0; line-height: 1.25; font-weight: normal; font-size: calc(24px * var(--ui, 1)); color: #f3d88b; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#worldmap .bar button { font: calc(14px * var(--ui, 1)) 'IM Fell English', Georgia, serif; padding: 5px 11px; border-radius: 12px; border: 1px solid #c8965a77; background: #0004; color: #f1e4c8; cursor: pointer; }
#worldmap .wp { font-family: 'IM Fell English', Georgia, serif; font-style: italic; font-size: calc(15px * var(--ui, 1)); color: #f3d88b; }
#worldmap .stage { position: relative; flex: 1; min-height: 0; border-radius: 6px; overflow: hidden; box-shadow: inset 0 0 0 2px #2a140a; background: rgb(${PARCH.join(',')}); touch-action: none; cursor: grab; }
#worldmap canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
#worldmap .close { position: absolute; right: 8px; top: 6px; width: 40px; height: 40px; border-radius: 50%; border: 0; cursor: pointer; color: #f4d8b0; font: bold 16px Georgia, serif;
    background: radial-gradient(circle at 40% 35%, #b8342a, #6a1410); box-shadow: 0 2px 6px #000a; z-index: 2; }
#worldmap .hint { flex: none; font-family: 'IM Fell English', Georgia, serif; font-style: italic; font-size: calc(14px * var(--ui, 1)); color: #d8c09a; padding: 6px 6px 0; }
#worldmap .tear { display: none; align-items: center; gap: 8px; flex: 2; min-width: 0; }
#worldmap.tearing .tear { display: flex; }
#worldmap.tearing .bar > .norm { display: none; }
#worldmap .tear .sel { flex: 1; min-width: 0; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-family: 'IM Fell English', Georgia, serif; font-size: calc(16px * var(--ui, 1)); color: #cfe0ff; }
#worldmap .tear button { min-width: calc(40px * var(--ui, 1)); border-color: #6a9aff88 !important; color: #dbe6ff !important; }
#worldmap .tear button.go { background: #2a3a7a !important; padding-left: 16px; padding-right: 16px; }
body.title-on #minimap { display: none; }
@media (max-height: 480px) { #worldmap .frame { padding: 6px 8px; } #worldmap .bar { padding-bottom: 4px; } #worldmap h2 { font-size: calc(19px * var(--ui, 1)); } #worldmap .hint { display: none; } #worldmap .bar button { padding: 7px 13px; } }`;
    document.head.append(css);
    const mini = document.createElement('canvas');
    mini.id = 'minimap'; mini.width = 340; mini.height = 340;
    document.body.append(mini);
    mini.title = 'Open the map (M)';
    mini.addEventListener('click', e => { e.stopPropagation(); toggle(); });   // click the minimap: the world map (touch taps it too)

    const overlay = document.createElement('div'); overlay.id = 'worldmap';
    const frame = document.createElement('div'); frame.className = 'frame';
    const bar = document.createElement('div'); bar.className = 'bar';
    const title = document.createElement('h2');
    const wpLabel = document.createElement('span'); wpLabel.className = 'wp';
    const btn = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.onclick = e => { e.stopPropagation(); fn(); }; return b; };
    const centreBtn = btn('Centre on me', () => { view.follow = true; view.zoom = levelAt(Math.max(view.zoom, fitZoom() * 2.2)); draw(); });
    const fitBtn = btn('Whole map', () => { view.follow = false; view.zoom = fitZoom(); view.cx = view.cz = 0; draw(); });
    const outBtn = btn('−', () => { zoomStep(-1); draw(); }), inBtn = btn('+', () => { zoomStep(1); draw(); });
    const clearBtn = btn('Clear waypoint', () => { setWaypoint(null); draw(); });
    for (const b of [wpLabel, clearBtn, centreBtn, fitBtn]) b.classList.add('norm');   /* (− + stay: the Tear zooms too) */
    // the Aetheric Tear on the map (2026-12-06, the user): ◀ ▶ through your attuned gates, Tear to go; at its higher tier
    // (Spatial Attunement, or god mode) tap anywhere you have seen to set the target
    const tearBar = document.createElement('div'); tearBar.className = 'tear';
    const selLabel = document.createElement('span'); selLabel.className = 'sel';
    const prevBtn = btn('◀', () => tearStep(-1)), nextBtn = btn('▶', () => tearStep(1)), goBtn = btn('Tear ✦', () => tearGo()), listBtn = btn('List', () => { const T = tearMode; closeTear(); T?.onList?.(); });
    goBtn.className = 'go';
    tearBar.append(prevBtn, selLabel, nextBtn, goBtn, listBtn);
    bar.append(title, tearBar, wpLabel, clearBtn, centreBtn, fitBtn, outBtn, inBtn);
    const stage = document.createElement('div'); stage.className = 'stage';
    const big = document.createElement('canvas'); stage.append(big);
    const close = document.createElement('button'); close.className = 'close'; close.textContent = '✕'; close.onclick = () => toggle();
    const hint = document.createElement('div'); hint.className = 'hint';
    hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Drag to look around, pinch to zoom, tap a place to set a waypoint.' : 'Drag to look around, wheel to zoom, click a place to set a waypoint · M or Esc to close.';
    frame.append(bar, stage, hint, close); overlay.append(frame);
    overlay.addEventListener('pointerdown', e => { if (e.target === overlay) toggle(); });
    document.body.append(overlay);

    let drawRaf = 0, art = null, fog = null, mapRef = null, mapId = null, open = false, lastPlayer = null, tearMode = null;
    const view = { cx: 0, cz: 0, zoom: 1, follow: false };

    // ---- the baked chart (public/map/<id>/, made by tools/bake_map.mjs): image tiles, only drawn — never painted here ----
    const BASE = import.meta.env.BASE_URL ?? '/', baked = { id: null, m: null, imgs: new Map() };
    function loadBaked(id, onFail) {
        baked.id = id; baked.m = null; baked.imgs.clear();
        fetch(`${BASE}map/${id}/manifest.json?v=${VERSION_Q}`).then(r => r.ok ? r.json() : null).then(m => { if (baked.id !== id) return; if (m) { baked.m = m; if (open) draw(); } else onFail(); }).catch(() => baked.id === id && onFail());
    }
    function bimg(path) {   // a tile, loaded the first time it is wanted (at most ~60 kept: a phone's memory)
        let im = baked.imgs.get(path);
        if (!im) {
            im = new Image(); im.decoding = 'async'; im.onload = () => { im.ready = true; if (open) draw(); };
            im.src = `${BASE}map/${baked.id}/${path}?v=${VERSION_Q}`; baked.imgs.set(path, im);
            if (baked.imgs.size > 60) for (const [k] of baked.imgs) { if (k !== '0.webp') { baked.imgs.delete(k); break; } }
        } else { baked.imgs.delete(path); baked.imgs.set(path, im); }   // (most recently used last)
        return im.ready ? im : null;
    }
    // worldToScreen(x, z) → [sx, sy]; k: screen px per metre; (x0, z0)–(x1, z1): the world seen
    function drawBaked(g, scr, k, x0, z0, x1, z1) {
        const m = baked.m; if (!m) return;
        const base = bimg('0.webp'); if (base) { const [sx, sy] = scr(m.x0, m.z0); g.drawImage(base, sx, sy, m.span * k, m.span * k); }
        const lvl = k > 0.7 ? 2 : k > 0.16 ? 1 : 0; if (!lvl) return;
        drawLevel(g, scr, k, x0, z0, x1, z1, lvl);
        if (k > 1.3 && m.levels[3]) drawLevel(g, scr, k, x0, z0, x1, z1, 3);   // the places at 2 px/m, over the land (only where there are some)
    }
    function drawLevel(g, scr, k, x0, z0, x1, z1, lvl) {
        const m = baked.m, L = m.levels[lvl], has = L.sparse ? (L.set ??= new Set(L.sparse)) : null, i0 = Math.max(0, Math.floor((x0 - m.x0) / L.tile)), i1 = Math.min(L.n - 1, Math.floor((x1 - m.x0) / L.tile));
        const j0 = Math.max(0, Math.floor((z0 - m.z0) / L.tile)), j1 = Math.min(L.n - 1, Math.floor((z1 - m.z0) / L.tile));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
            if (has && !has.has(`${i}_${j}`)) continue;
            const im = bimg(`${lvl}/${i}_${j}.webp`); if (!im) continue;
            const [sx, sy] = scr(m.x0 + i * L.tile, m.z0 + j * L.tile);
            g.drawImage(im, sx, sy, L.tile * k + 0.6, L.tile * k + 0.6);
        }
    }

    // ---- the chart, painted once per place ----
    const ashInk = (c, wet) => { if (wet) return [46, 42, 62]; const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return [l * 0.74, l * 0.7, l * 0.86]; };   /* Nythoria's chart: ash and violet, its waters black */
    function paint(map, PX_PER_M = map.mapInfo.pxPerM ?? 2) {
        const info = map.mapInfo, half = info.half, size = Math.round(half * 2 * PX_PER_M);
        const c = document.createElement('canvas'); c.width = c.height = size;
        const g = c.getContext('2d'), img = g.createImageData(size, size), H = new Float32Array(size * size);
        // A world's chart is large: painted progressively after you arrive (rows a slice at a time), not all at load.
        const progressive = half > 400;
        const sampleRow = py => { for (let px = 0; px < size; px++) H[py * size + px] = map.heightAt(px / PX_PER_M - half, py / PX_PER_M - half); };
        // a world's chart samples every other row and column and fills the rest between them (a quarter of the work)
        const heightRow = py => {
            if (!progressive) return sampleRow(py);
            if (py % 2) return;   // odd rows: filled when the next even row is done
            for (let px = 0; px < size; px += 2) H[py * size + px] = map.heightAt(px / PX_PER_M - half, py / PX_PER_M - half);
            for (let px = 1; px < size; px += 2) H[py * size + px] = (H[py * size + px - 1] + H[py * size + Math.min(size - 1, px + 1) - ((px + 1) >= size ? 1 : 0)]) / 2;
            if (py >= 2) for (let px = 0; px < size; px++) H[(py - 1) * size + px] = (H[(py - 2) * size + px] + H[py * size + px]) / 2;
        };
        if (!progressive) for (let py = 0; py < size; py++) heightRow(py);
        const SNOW = info.snowH ?? 17, ROCK = info.rockH ?? 6;
        const kind = h => h < info.water - 0.6 ? 0 : h < info.water ? 1 : h < info.water + 0.35 ? 2 : h > SNOW ? 5 : h > ROCK ? 4 : 3;
        const tint = info.ground ? info.ground.map((v, i) => PARCH[i] * 0.72 + v * 0.28) : [PARCH[0] * 0.8 + 120 * 0.2, PARCH[1] * 0.8 + 150 * 0.2, PARCH[2] * 0.8 + 80 * 0.2];
        let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        const paintRow = py => { for (let px = 0; px < size; px++) {
            const h = H[py * size + px], k = kind(h);
            const gr = info.groundAt?.(px / PX_PER_M - half, py / PX_PER_M - half);   // a map's own ground: roads, paving
            let col = gr === 'rock' ? [74, 64, 54] : gr === 'road' ? [196, 172, 128] : gr === 'paved' ? [206, 200, 186] : k === 0 ? [120, 158, 176] : k === 1 ? [150, 184, 190] : k === 2 ? [222, 200, 150] : k === 5 ? [240, 236, 226] : k === 4 ? [176, 160, 132] : tint;
            if (info.biomeAt && (k === 3 || k === 4) && !gr) {   // a world's lands tinted by their biome (a wash of its greens over the parchment)
                const b = info.biomeAt(px / PX_PER_M - half, py / PX_PER_M - half), bc = b.gA, f = 0.38 * Math.min(1, b.strength * 1.4 + 0.3);
                col = [col[0] * (1 - f) + bc.r * 255 * f, col[1] * (1 - f) + bc.g * 255 * f, col[2] * (1 - f) + bc.b * 255 * f];
            }
            if (info.umbral) col = ashInk(col, k <= 1);
            const hx = H[py * size + Math.max(0, px - 1)], hy = H[Math.max(0, py - 1) * size + px];
            const shade = 0.9 + 0.1 * Math.max(-1, Math.min(1, ((hx - h) + (hy - h)) * 0.5));
            let ink = 0;
            if (k >= 2) {   // the shoreline in ink, where land meets water
                const n = [H[py * size + Math.min(size - 1, px + 1)], hx, H[Math.min(size - 1, py + 1) * size + px], hy];
                if (n.some(v => kind(v) <= 1)) ink = 0.8;
            }
            if (k === 4 && (px + py) % 5 === 0) ink = Math.max(ink, 0.35);   // hatched rock
            const noise = (rnd() - 0.5) * 12, i = (py * size + px) * 4;
            for (let j = 0; j < 3; j++) img.data[i + j] = Math.max(0, Math.min(255, col[j] * shade + noise)) * (1 - ink) + [58, 42, 24][j] * ink;
            img.data[i + 3] = 255;
        } };
        if (progressive) {
            g.fillStyle = `rgb(${PARCH.join(',')})`; g.fillRect(0, 0, size, size);
            let row = 0; heightRow(0); heightRow(2);
            const slice = () => {   // ~10 ms of rows, then yield to the game
                const t0 = performance.now(), from = row;
                while (row < size && performance.now() - t0 < 12) { if (row + 3 < size) heightRow(row + 3); paintRow(row); row++; }
                g.putImageData(img, 0, 0, 0, from, size, row - from);
                if (open) draw();
                if (row < size) setTimeout(slice, 16);
            };
            setTimeout(slice, 400);
            return { canvas: c, half, size, stamps: [] };
        }
        for (let py = 0; py < size; py++) paintRow(py);
        g.putImageData(img, 0, 0);
        // Buildings as inked blocks with a roof wash, and the city wall as a heavy inked line of stones.
        const P = v => (v + half) * PX_PER_M;
        for (const b of info.buildings ?? []) {
            g.fillStyle = 'rgba(150,92,62,0.75)'; g.fillRect(P(b.x0), P(b.z0), (b.x1 - b.x0) * PX_PER_M, (b.z1 - b.z0) * PX_PER_M);
            g.strokeStyle = INK; g.lineWidth = 1.4; g.strokeRect(P(b.x0), P(b.z0), (b.x1 - b.x0) * PX_PER_M, (b.z1 - b.z0) * PX_PER_M);
            g.strokeStyle = 'rgba(58,42,24,0.45)'; g.lineWidth = 0.8; g.beginPath();
            if (b.x1 - b.x0 > b.z1 - b.z0) { g.moveTo(P(b.x0), P((b.z0 + b.z1) / 2)); g.lineTo(P(b.x1), P((b.z0 + b.z1) / 2)); } else { g.moveTo(P((b.x0 + b.x1) / 2), P(b.z0)); g.lineTo(P((b.x0 + b.x1) / 2), P(b.z1)); }
            g.stroke();   // the roof ridge
        }
        g.fillStyle = '#5a4a3a';
        for (const [x, z] of info.walls ?? []) { g.beginPath(); g.arc(P(x), P(z), 0.62 * PX_PER_M + 0.4, 0, Math.PI * 2); g.fill(); }
        // Trees, inked: a little triangle for a pine, a round crown for a broadleaf.
        g.strokeStyle = '#3e4a26'; g.fillStyle = '#5a6a32'; g.lineWidth = 0.9;
        for (const [x, z, pine] of info.trees ?? []) {
            const sx = (x + half) * PX_PER_M, sy = (z + half) * PX_PER_M;
            g.beginPath();
            if (pine) { g.moveTo(sx, sy - 3); g.lineTo(sx + 2.2, sy + 2); g.lineTo(sx - 2.2, sy + 2); g.closePath(); }
            else g.arc(sx, sy, 2.4, 0, Math.PI * 2);
            g.globalAlpha = 0.55; g.fill(); g.globalAlpha = 1; g.stroke();
        }
        // The open world: each stamped place's own chart, laid over the coarse land inside its footprint.
        const stamps = (info.stamps ?? []).filter(st => st.built && !st.overlay && st.map.mapInfo).map(st => ({ st, art: paint(st.map) }));
        return { canvas: c, half, size, stamps };
    }
    // A place's outline as world points (where edgeDist is 0, every 5°)
    function outlineOf(st) {
        const pts = [];
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 36) { let lo = 0, hi = Math.max(st.ha, st.hb) * 2; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (edgeDist(st, st.cx + Math.cos(a) * m, st.cz + Math.sin(a) * m) > 0) hi = m; else lo = m; } pts.push([st.cx + Math.cos(a) * lo, st.cz + Math.sin(a) * lo]); }
        return pts;
    }
    // Draw the stamped places' charts: worldToScreen(x, z) → [sx, sy], k = screen px per metre.
    function drawStamps(g, worldToScreen, k) {
        if (art.baked) return;   // (0.61: a baked world carries its places in its tiles — nothing painted in-game)
        for (const st of mapRef?.mapInfo?.stamps ?? []) if (st.built && !st.overlay && st.map.mapInfo && !art.stamps.some(a => a.st === st)) { art.stamps.push({ st, art: paint(st.map) }); break; }   // a place built since (as you came near) — one a frame
        for (const { st, art: a } of art.stamps ?? []) {
            const ppm = st.map.mapInfo.pxPerM ?? 2, [sx, sy] = worldToScreen(st.X0, st.Z0);
            st.outline ??= outlineOf(st);   // cut to the place's own rounded outline (not its chart's whole rectangle, its blank parchment and all)
            g.save(); g.beginPath(); st.outline.forEach(([x, z], i) => { const [px, py] = worldToScreen(x, z); if (i) g.lineTo(px, py); else g.moveTo(px, py); }); g.closePath(); g.clip();
            g.drawImage(a.canvas, (st.rect[0] + a.half) * ppm, (st.rect[1] + a.half) * ppm, (st.rect[2] - st.rect[0]) * ppm, (st.rect[3] - st.rect[1]) * ppm, sx, sy, (st.X1 - st.X0) * k, (st.Z1 - st.Z0) * k);
            g.restore();
        }
    }
    function fogFor(map, id) {
        const tiles = (map.mapInfo.half * 2) / TILE;
        stats.explored ??= {};
        return F.decodeFog(stats.explored[id], tiles, tiles);
    }
    // The fog as one small image (a pixel per fog cell) of blank parchment, scaled up with smoothing.
    let fogImg = null, godShown = false, fogData = null, fogEnc = 0;
    // (2026-12-10) newly seen cells only: the whole fog image (and its save string) was rebuilt each time a cell was
    // uncovered — every few steps on the road, ~2% of the game's time
    function revealCells(cells) {
        if (!fogImg || !fogData || fogImg.width !== fog.cw) { refreshFog(); return; }
        let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
        for (const [x, z] of cells) { fogData.data[(z * fog.cw + x) * 4 + 3] = 0; x0 = Math.min(x0, x); y0 = Math.min(y0, z); x1 = Math.max(x1, x); y1 = Math.max(y1, z); }
        if (x1 >= 0) fogImg.getContext('2d').putImageData(fogData, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    }
    function refreshFog() {
        fogImg ??= document.createElement('canvas');
        fogImg.width = fog.cw; fogImg.height = fog.ch;
        const g = fogImg.getContext('2d'), img = fogData = g.createImageData(fog.cw, fog.ch);
        for (let z = 0; z < fog.ch; z++) for (let x = 0; x < fog.cw; x++) {
            const i = (z * fog.cw + x) * 4;
            img.data[i] = PARCH[0] - 10; img.data[i + 1] = PARCH[1] - 12; img.data[i + 2] = PARCH[2] - 14;
            img.data[i + 3] = settings.god || F.isCellExplored(fog, x, z) ? 0 : 246;   // god mode: the whole map uncovered
        }
        g.putImageData(img, 0, 0);
    }
    const cellM = () => F.FOG_CELL * TILE;
    const seenAt = (x, z) => !fog || settings.god || F.isCellExplored(fog, Math.floor((x + art.half) / cellM()), Math.floor((z + art.half) / cellM()));

    // Everything worth a mark: landmarks, exits (named after where they go), stations.
    function markers() {
        const out = [];   // tier: 0 world (shown from afar), 1 region, 2 local (only zoomed in)
        for (const p of mapRef.mapInfo.places ?? []) out.push({ x: p.x, z: p.z, name: p.name, icon: 'stones', always: true, label: true, tier: 0, big: true });
        for (const l of mapRef.mapInfo.landmarks ?? []) out.push({ x: l.x, z: l.z, name: l.name, icon: /house/i.test(l.name) ? 'house' : l.icon ?? 'dot', always: l.always, label: true, tier: mapRef.mapInfo.places ? 1 : 0 });
        for (const t of mapRef.triggers ?? []) {
            if (!t.to || !t.label) continue;
            const door = t.spawn === 'enter', generic = /^(an? |the )?(house|home|door|building)$/i.test(t.label.replace(/^→\s*/, ''));
            if (door) out.push({ x: t.x, z: t.z, name: t.label, icon: 'door', label: !generic, small: true, tier: 2 });   // a way into a building
            else out.push({ x: t.x, z: t.z, name: t.label.startsWith('→') ? t.label : `→ ${t.label.replace(/^(To |The road to )/i, '')}`, icon: 'exit', label: true, tier: 1 });
        }
        for (const s of mapRef.stations ?? []) if (STATION[s.mode] && s.pos) out.push({ x: s.pos.x, z: s.pos.z, name: s.title ?? STATION_NAME[s.mode] ?? s.mode, icon: STATION[s.mode], label: false, tier: 2 });
        return out;
    }

    // ---- waypoint (one per place, saved) ----
    const wps = () => ((stats.flags ??= {}).waypoints ??= {});
    const waypoint = () => wps()[mapId] ?? null;
    function setWaypoint(w) { if (w) wps()[mapId] = w; else delete wps()[mapId]; wpLabel.textContent = w ? `⚑ ${w.name}` : ''; clearBtn.style.display = w ? '' : 'none'; }

    function setMap(map, id) {
        if (fogEnc && fog && mapId) { stats.explored[mapId] = F.encodeFog(fog); fogEnc = 0; }   // (the last cells seen before leaving)
        mapRef = map; mapId = id;
        mini.style.display = map.mapInfo ? '' : 'none';
        if (!map.mapInfo) { art = null; fog = null; return; }
        TILE = map.mapInfo.tileM ?? 0.5; PX_PER_M = map.mapInfo.pxPerM ?? 2;
        if (!art || art.map !== map) {
            if (map.mapInfo.baked) {   // a world: its baked tiles (painted the old way only if they are missing)
                art = { canvas: null, half: map.mapInfo.half, size: 0, stamps: [], map, baked: true };
                loadBaked(map.mapInfo.baked, () => { if (art?.map === map) { art = { ...paint(map), map }; if (open) draw(); } });
            } else art = { ...paint(map), map };
        }
        fog = fogFor(map, id);
        refreshFog();
        title.textContent = map.name;
        setWaypoint(waypoint());
        view.cx = view.cz = 0; view.zoom = 0; view.follow = false;
    }

    // ---- drawing helpers ----
    function arrow(g, x, y, angle, size) {   // angle: canvas radians the arrow points along
        g.save(); g.translate(x, y); g.rotate(angle + Math.PI / 2);
        g.fillStyle = '#b8301a'; g.strokeStyle = '#fff4dc'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, -size); g.lineTo(size * 0.7, size * 0.8); g.lineTo(0, size * 0.35); g.lineTo(-size * 0.7, size * 0.8); g.closePath();
        g.stroke(); g.fill(); g.restore();
    }
    function star(g, x, y, s) {
        g.save(); g.translate(x, y); g.fillStyle = '#e8b02c'; g.strokeStyle = '#4a2c08'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.beginPath();
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? s * 0.42 : s * 1.1; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        g.closePath(); g.stroke(); g.fill(); g.restore();
    }
    const facingAngle = facing => Math.atan2(Math.cos(facing), Math.sin(facing));   // world facing → canvas angle (north up, z down)
    function label(g, text, x, y, px) {
        g.font = `${px}px 'IM Fell English', Georgia, serif`; g.textAlign = 'center'; g.lineJoin = 'round';
        g.lineWidth = Math.max(3, px * 0.28); g.strokeStyle = 'rgba(240,226,190,0.92)'; g.strokeText(text, x, y);
        g.fillStyle = '#3a2410'; g.fillText(text, x, y);
    }

    // ---- detail round you (a world's chart is coarse): 128 m squares at 1 px/m, painted a few rows a frame ----
    const DCELL = 128, detail = new Map();
    let detailFor = null;
    // (rings: how many cells out from (px, pz); budget: samples this call. Returns true while cells are still being painted.)
    function detailStep(px, pz, rings = 1, budget = 1300, keep = 3) {
        const info = mapRef.mapInfo; if (!info?.detail) return false;
        if (detailFor !== mapRef) { detail.clear(); detailFor = mapRef; }
        const cx = Math.floor(px / DCELL), cz = Math.floor(pz / DCELL);
        let pending = false;
        for (let r = 0; r <= rings; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
            if (budget <= 0) { pending = true; continue; }
            const k = `${cx + dx},${cz + dz}`;
            let d = detail.get(k);
            if (!d) { const c = document.createElement('canvas'); c.width = c.height = DCELL; d = { x0: (cx + dx) * DCELL, z0: (cz + dz) * DCELL, c, row: 0, H: new Float32Array((DCELL + 1) * (DCELL + 1)), img: c.getContext('2d').createImageData(DCELL, DCELL) }; detail.set(k, d); }
            while (d.row < DCELL && budget > 0) { paintRow(d, info); budget -= DCELL * 2; }
            if (d.row < DCELL) pending = true;
        }
        if (detail.size > 90) for (const [k, d] of detail) if (Math.abs(d.x0 / DCELL - cx) > keep + 1 || Math.abs(d.z0 / DCELL - cz) > keep + 1) detail.delete(k);
        return pending;
    }
    function paintRow(d, info) {
        const y = d.row, W = DCELL, H = d.H, h = (i, j) => H[j * (W + 1) + i];
        if (y === 0) for (let i = 0; i <= W; i++) H[i] = mapRef.heightAt(d.x0 + i, d.z0);
        for (let i = 0; i <= W; i++) H[(y + 1) * (W + 1) + i] = mapRef.heightAt(d.x0 + i, d.z0 + y + 1);
        const SNOW = info.snowH ?? 17, ROCK = info.rockH ?? 6, wl = info.water;
        for (let i = 0; i < W; i++) {
            const v = h(i, y + 1), dx = h(i + 1, y + 1) - v, dz = h(i, y + 1) - h(i, y), slope = Math.hypot(dx, dz);
            const gr = info.groundAt?.(d.x0 + i, d.z0 + y);
            let col = gr === 'road' ? [196, 172, 128] : v < wl - 0.6 ? [120, 158, 176] : v < wl ? [150, 184, 190] : v < wl + 0.5 ? [222, 200, 150]
                : v > SNOW ? [240, 236, 226] : slope > 1.2 || v > ROCK ? [150, 138, 118] : [PARCH[0] * 0.8 + 24, PARCH[1] * 0.8 + 30, PARCH[2] * 0.8 + 16];
            if (info.umbral) col = ashInk(col, v < wl);
            const shade = 0.88 + 0.14 * Math.max(-1, Math.min(1, -(dx + dz) * 0.6));   // light from the north-west
            let ink = (v >= wl && (h(i + 1, y + 1) < wl || h(i, y) < wl)) ? 0.75 : 0;   // the shoreline in ink
            if (Math.floor(v / 10) !== Math.floor(h(i + 1, y + 1) / 10) || Math.floor(v / 10) !== Math.floor(h(i, y) / 10)) ink = Math.max(ink, 0.22);   // a contour every 10 m
            const o = (y * W + i) * 4;
            for (let j = 0; j < 3; j++) d.img.data[o + j] = Math.max(0, Math.min(255, col[j] * shade)) * (1 - ink) + [58, 42, 24][j] * ink;
            d.img.data[o + 3] = 255;
        }
        d.row++;
        if (d.row === DCELL || d.row % 16 === 0) d.c.getContext('2d').putImageData(d.img, 0, 0);
    }
    function drawDetail(g, worldToScreen, k, x0, z0, x1, z1) {
        for (const d of detail.values()) {
            if (!d.row || d.x0 > x1 || d.x0 + DCELL < x0 || d.z0 > z1 || d.z0 + DCELL < z0) continue;
            const [sx, sy] = worldToScreen(d.x0, d.z0);
            g.drawImage(d.c, 0, 0, DCELL, d.row, sx, sy, DCELL * k, d.row * k);
        }
        if (!mapRef.treesIn) return;   // the trees standing round you
        g.fillStyle = 'rgba(70,90,40,0.75)';
        for (const [x, z, pine] of mapRef.treesIn(x0, z0, x1, z1)) { const [sx, sy] = worldToScreen(x, z); g.beginPath(); g.arc(sx, sy, pine ? 1.6 : 2.2, 0, Math.PI * 2); g.fill(); }
    }

    // ---- minimap ----
    function update(player, camYaw) {
        lastPlayer = player;
        if (!fog || !art) return;
        const tiles = x => (x + art.half) / TILE;
        { const nu = F.revealAround(fog, tiles(player.pos.x), tiles(player.pos.z), REVEAL_M / TILE); if (nu.length) { fogEnc ||= performance.now(); if (!settings.god) revealCells(nu); } }
        if (fogEnc && performance.now() - fogEnc > 2000) { fogEnc = 0; stats.explored[mapId] = F.encodeFog(fog); }   // (the save's copy, at most every 2 s)
        if (!!settings.god !== godShown) { godShown = !!settings.god; refreshFog(); }   // god mode switched: uncover / cover again
        const g = mini.getContext('2d'), S = mini.width, c = S / 2, scale = S / (MINI_R * 2);
        const look = Math.atan2(-Math.cos(camYaw), -Math.sin(camYaw));   // the camera's forward on the north-up chart
        const rot = settings.miniNorth ? 0 : -Math.PI / 2 - look;        // turn the chart so the camera looks up
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = `rgb(${PARCH.join(',')})`; g.fillRect(0, 0, S, S);
        g.save(); g.translate(c, c); g.rotate(rot); g.translate(-c, -c);
        const ox = player.pos.x - MINI_R * 1.45, oz = player.pos.z - MINI_R * 1.45, span = MINI_R * 2 * 1.45;   // a little extra so corners stay filled when turned
        const sOff = (c - MINI_R * 1.45 * scale);
        if (art.baked) drawBaked(g, (x, z) => [sOff + (x - ox) * scale, sOff + (z - oz) * scale], scale, ox, oz, ox + span, oz + span);
        else { g.drawImage(art.canvas, (ox + art.half) * PX_PER_M, (oz + art.half) * PX_PER_M, span * PX_PER_M, span * PX_PER_M, sOff, sOff, span * scale, span * scale); detailStep(player.pos.x, player.pos.z, 1, quality?.mapBudget ?? 1300); }
        drawDetail(g, (x, z) => [sOff + (x - ox) * scale, sOff + (z - oz) * scale], scale, ox, oz, ox + span, oz + span);
        drawStamps(g, (x, z) => [sOff + (x - ox) * scale, sOff + (z - oz) * scale], scale);
        g.imageSmoothingEnabled = true;
        g.drawImage(fogImg, (ox + art.half) / cellM(), (oz + art.half) / cellM(), span / cellM(), span / cellM(), sOff, sOff, span * scale, span * scale);
        const scr = (x, z) => [c + (x - player.pos.x) * scale, c + (z - player.pos.z) * scale];
        for (const m of markers()) {
            if (!m.always && !seenAt(m.x, m.z)) continue;
            const [sx, sy] = scr(m.x, m.z);
            if (Math.hypot(sx - c, sy - c) > c * 1.05) continue;
            g.save(); g.translate(sx, sy); g.rotate(-rot); icon(g, m.icon, 0, 0, 9); g.restore();
        }
        for (const h of mapRef.hittables ?? []) {
            if (!h.alive || !seenAt(h.pos.x, h.pos.z)) continue;
            const [sx, sy] = scr(h.pos.x, h.pos.z);
            g.fillStyle = h.kind === 'deer' ? '#8a6a3a' : h.engaged ? '#d82a1a' : '#a8402a';
            g.beginPath(); g.arc(sx, sy, h.kind === 'deer' ? 4 : 5.5, 0, Math.PI * 2); g.fill();
        }
        g.restore();
        // The party (online): a blue dot, on the rim when further than the minimap shows.
        for (const f of api.friends()) {
            const dx = f.x - player.pos.x, dz = f.z - player.pos.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx) + rot, r = Math.min(d * scale, c - 14);
            friendDot(g, c + Math.cos(a) * r, c + Math.sin(a) * r, d * scale > c - 14 ? 6 : 8);
        }
        // The waypoint: its pin, or an arrow on the rim with the distance.
        const w = waypoint();
        if (w) {
            const dx = w.x - player.pos.x, dz = w.z - player.pos.z, d = Math.hypot(dx, dz);
            const a = Math.atan2(dz, dx) + rot;
            if (d * scale < c - 18) { icon(g, 'pin', c + Math.cos(a) * d * scale, c + Math.sin(a) * d * scale, 13); }
            else {
                const rx = c + Math.cos(a) * (c - 20), ry = c + Math.sin(a) * (c - 20);
                g.save(); g.translate(rx, ry); g.rotate(a + Math.PI / 2); g.fillStyle = '#b8301a'; g.strokeStyle = '#fff4dc'; g.lineWidth = 2;
                g.beginPath(); g.moveTo(0, -14); g.lineTo(10, 6); g.lineTo(-10, 6); g.closePath(); g.stroke(); g.fill(); g.restore();
                label(g, `${Math.round(d)} m`, c + Math.cos(a) * (c - 48), c + Math.sin(a) * (c - 48) + 7, 22);
            }
        }
        // The story's next step: a gold star, on the rim with the distance when it is further (0.71, game/actOne.js).
        const go = api.goal?.();
        if (go) {
            const dx = go.x - player.pos.x, dz = go.z - player.pos.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx) + rot, far = d * scale > c - 22, r = far ? c - 20 : d * scale, x = c + Math.cos(a) * r, y = c + Math.sin(a) * r;
            star(g, x, y, far ? 13 : 15);
            if (far) label(g, `${Math.round(d)} m`, c + Math.cos(a) * (c - 50), c + Math.sin(a) * (c - 50) + 7, 22);
        }
        // The camera's view and you.
        g.fillStyle = 'rgba(120,70,20,0.16)';
        g.beginPath(); g.moveTo(c, c); g.arc(c, c, S * 0.36, look + rot - 0.5, look + rot + 0.5); g.closePath(); g.fill();
        arrow(g, c, c, facingAngle(player.facing) + rot, 15);
        // N on the rim.
        const na = -Math.PI / 2 + rot;
        label(g, 'N', c + Math.cos(na) * (c - 22), c + Math.sin(na) * (c - 22) + 9, 30);
        if (open) draw();
    }

    // ---- the world map ----
    const maxZoom = () => Math.max(fitZoom() * 12, 8);   // down to street level (8 px a metre)
    // A baked world's map has fixed zoom levels (2026-11-21, the user: "static zoom levels, pre-generated — it does not have
    // to render in-game"): the whole map, then ¼ ½ 1 2 px a metre, drawn from the baked ⅛ ½ 1 px/m images; wheel, pinch
    // and − + step between them. A map without baked tiles (a region, an interior) zooms freely.
    // (2026-12-10, the user: "the full map is very zoomed out and the next level too zoomed in") even steps, about 1.6× each,
    // from the whole map to 2 px a metre — the baked tiles draw at any scale, so the steps need no levels of their own.
    const levels = () => { if (!art?.baked) return null; const f = fitZoom(), n = Math.max(1, Math.round(Math.log(2 / f) / Math.log(1.6))), r = Math.pow(2 / f, 1 / n); return Array.from({ length: n + 1 }, (_, i) => f * r ** i); };
    function zoomStep(d) {
        const L = levels(); view.zoom ||= fitZoom();
        if (!L) { view.zoom = Math.max(fitZoom() * 0.8, Math.min(maxZoom(), view.zoom * (d > 0 ? 1.6 : 1 / 1.6))); return; }
        let i = L.reduce((b, v, k) => Math.abs(Math.log(v / view.zoom)) < Math.abs(Math.log(L[b] / view.zoom)) ? k : b, 0);
        i = Math.max(0, Math.min(L.length - 1, i + d)); view.zoom = L[i];
    }
    const levelAt = want => { const L = levels(); return L ? L.reduce((b, v) => Math.abs(Math.log(v / want)) < Math.abs(Math.log(b / want)) ? v : b, L[0]) : want; };
    const fitZoom = () => { const r = stage.getBoundingClientRect(); return Math.min(r.width, r.height) / (art.half * 2) * 0.96; };
    function draw() {
        if (!art || !open) return;
        const r = stage.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
        if (big.width !== Math.round(r.width * dpr) || big.height !== Math.round(r.height * dpr)) { big.width = Math.round(r.width * dpr); big.height = Math.round(r.height * dpr); }
        const g = big.getContext('2d'), W = r.width, Hh = r.height;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!view.zoom) view.zoom = fitZoom();
        if (view.follow && lastPlayer) { view.cx = lastPlayer.pos.x; view.cz = lastPlayer.pos.z; }
        const z = view.zoom, half = art.half;
        const scr = (x, zz) => [W / 2 + (x - view.cx) * z, Hh / 2 + (zz - view.cz) * z];
        g.fillStyle = `rgb(${PARCH.join(',')})`; g.fillRect(0, 0, W, Hh);
        const [x0, y0] = scr(-half, -half);
        if (art.baked) { g.imageSmoothingEnabled = z < 1.5; const [wx0, wz0] = [view.cx - W / 2 / z, view.cz - Hh / 2 / z]; drawBaked(g, scr, z, wx0, wz0, wx0 + W / z, wz0 + Hh / z); }   /* (only the baked images: nothing painted in-game) */
        else { g.imageSmoothingEnabled = z < PX_PER_M * 1.5; g.drawImage(art.canvas, x0, y0, half * 2 * z, half * 2 * z); }
        if (art.baked) { /* (the baked tiles carry the detail) */ }
        else if (z > 0.35 && art.half > 400) {   // zoomed in on a world: the land in detail where you look (painted a few cells a frame)
            const [wx0, wz0] = [view.cx - W / 2 / z, view.cz - Hh / 2 / z], rings = Math.min(5, Math.ceil(Math.max(W, Hh) / z / DCELL / 2) + 1);
            if (detailStep(view.cx, view.cz, rings, 9000, rings + 1)) { cancelAnimationFrame(drawRaf); drawRaf = requestAnimationFrame(draw); }
            drawDetail(g, scr, z, wx0, wz0, wx0 + W / z, wz0 + Hh / z);
        } else if (z > 0.6) { const [wx0, wz0] = [view.cx - W / 2 / z, view.cz - Hh / 2 / z]; drawDetail(g, scr, z, wx0, wz0, wx0 + W / z, wz0 + Hh / z); }
        drawStamps(g, scr, z);
        g.imageSmoothingEnabled = true;
        g.drawImage(fogImg, x0, y0, half * 2 * z, half * 2 * z);
        // an inked border round the charted land
        g.strokeStyle = 'rgba(58,42,24,0.5)'; g.lineWidth = 2; g.strokeRect(x0, y0, half * 2 * z, half * 2 * z);
        const iconPx = Math.max(6, Math.min(10, z * 1.6)), textPx = Math.max(12, Math.min(17, 10 + z * 1.2));
        const placed = [];   // labels already written, so names never pile up on each other
        const world = art.half > 400, tierMax = !world ? 2 : z < 0.12 ? 0 : z < 1.2 ? 1 : 2;   // a world's map shows more the closer you look
        const clash = (x, y, w, h) => placed.some(p => Math.abs(p.x - x) < (p.w + w) / 2 && Math.abs(p.y - y) < Math.max(h, p.h ?? h));
        const next = tearMode ? null : api.goal?.(); if (next) { const [sx, sy] = scr(next.x, next.z), w = next.name.split(' (')[0].length * 8.6; placed.push({ x: sx, y: sy + 32, w, h: 18 }, { x: sx, y: sy + 4, w: 24, h: 18 }); }   /* (the next step's own words first: nothing is written over them) */
        for (const m of markers().sort((a, b) => (a.tier ?? 0) - (b.tier ?? 0) || (a.small ? 1 : 0) - (b.small ? 1 : 0))) {
            if ((m.tier ?? 0) > tierMax) continue;
            if (!m.always && !seenAt(m.x, m.z)) continue;
            const [sx, sy] = scr(m.x, m.z), ip = m.small ? iconPx * 0.7 : iconPx;
            icon(g, m.icon, sx, sy, ip);
            if (!m.label) continue;
            const ly = sy - ip - 5, tp = m.big && world ? textPx * 1.15 : m.small ? textPx * 0.85 : textPx, w = m.name.length * tp * 0.5;
            if (clash(sx, ly, w, tp)) continue;
            placed.push({ x: sx, y: ly, w });
            label(g, m.name, sx, ly, tp);
        }
        if (world && z < 0.2) for (const b of mapRef.mapInfo.biomeLabels ?? []) {   // from afar: the lands by their biome, in faint italic, where there is room
            const [sx, sy] = scr(b.x, b.z), px = Math.round(13 + 6 * (0.2 - z) / 0.2), w = b.name.length * px * 0.5; if (clash(sx, sy + 22, w, px)) continue;
            placed.push({ x: sx, y: sy + 22, w }); g.font = `italic ${px}px 'IM Fell English', Georgia, serif`; g.textAlign = 'center'; g.fillStyle = 'rgba(58,42,24,0.55)'; g.fillText(b.name, sx, sy + 22);
        }
        for (const h of mapRef.hittables ?? []) {
            if (!h.alive || !seenAt(h.pos.x, h.pos.z)) continue;
            const [sx, sy] = scr(h.pos.x, h.pos.z);
            g.fillStyle = h.kind === 'deer' ? '#8a6a3a' : h.engaged ? '#d82a1a' : '#a8402a';
            g.beginPath(); g.arc(sx, sy, 3.2, 0, Math.PI * 2); g.fill();
        }
        const w = waypoint();
        if (w) { const [sx, sy] = scr(w.x, w.z); icon(g, 'pin', sx, sy - 6, 12); }
        if (tearMode) {   // the Tear's choices: every attuned gate on this map a blue ring, the chosen one bright; a free target a cross
            const T = tearMode, pulse = 0.6 + Math.sin(performance.now() / 260) * 0.25;
            T.points.forEach((p, i) => { if (!p.here) return; const [sx, sy] = scr(p.x, p.z), on = !T.target && i === T.idx;
                g.strokeStyle = on ? `rgba(120,170,255,${pulse})` : 'rgba(90,130,230,0.55)'; g.lineWidth = on ? 3 : 2;
                g.beginPath(); g.arc(sx, sy, on ? 13 : 8, 0, Math.PI * 2); g.stroke(); if (on) { g.beginPath(); g.arc(sx, sy, 20, 0, Math.PI * 2); g.stroke(); } });
            if (T.target) { const [sx, sy] = scr(T.target.x, T.target.z); g.strokeStyle = `rgba(140,180,255,${pulse + 0.2})`; g.lineWidth = 2.5;
                g.beginPath(); g.arc(sx, sy, 12, 0, Math.PI * 2); g.moveTo(sx - 20, sy); g.lineTo(sx - 6, sy); g.moveTo(sx + 6, sy); g.lineTo(sx + 20, sy); g.moveTo(sx, sy - 20); g.lineTo(sx, sy - 6); g.moveTo(sx, sy + 6); g.lineTo(sx, sy + 20); g.stroke(); }
            cancelAnimationFrame(drawRaf); drawRaf = requestAnimationFrame(draw);   /* (the ring pulses) */
        }
        { const go = api.goal?.(); if (go) { const [sx, sy] = scr(go.x, go.z); star(g, sx, sy, 13); label(g, go.name.split(' (')[0], sx, sy + 32, 17); } }   /* the story's next step */
        for (const f of api.friends()) { const [fx, fy] = scr(f.x, f.z); friendDot(g, fx, fy, 7); label(g, f.name, fx, fy - 12, 18); }   /* the party (online) */
        if (lastPlayer) { const [px, py] = scr(lastPlayer.pos.x, lastPlayer.pos.z); arrow(g, px, py, facingAngle(lastPlayer.facing), 12); }
        compass(g, W - 52, Hh - 56, 34);
        scaleBar(g, 18, Hh - 22, z);
    }
    function compass(g, x, y, s) {
        g.save(); g.translate(x, y); g.globalAlpha = 0.85;
        g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, s * 0.8, 0, Math.PI * 2); g.stroke();
        for (let i = 0; i < 4; i++) {
            g.rotate(Math.PI / 2);
            g.fillStyle = i === 3 ? '#b8301a' : INK;
            g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.18, 0); g.lineTo(-s * 0.18, 0); g.closePath(); g.fill();
        }
        g.globalAlpha = 1; g.restore();
        label(g, 'N', x, y - s - 6, 15);
    }
    function scaleBar(g, x, y, z) {
        const nice = [5, 10, 20, 25, 50, 100, 200].find(m => m * z > 60) ?? 200, w = nice * z;
        g.fillStyle = INK; g.fillRect(x, y, w, 3); g.fillRect(x, y - 5, 2, 8); g.fillRect(x + w - 2, y - 5, 2, 8);
        g.fillStyle = '#f1e4c8'; g.fillRect(x + w / 2, y, w / 2 - 2, 3);
        label(g, `${nice} m`, x + w / 2, y - 8, 13);
    }

    // ---- panning, zooming, waypoints ----
    const ptrs = new Map(); let pinch = null, moved = 0;
    stage.addEventListener('pointerdown', e => { try { stage.setPointerCapture(e.pointerId); } catch { /* synthetic */ } ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; pinch = null; });
    stage.addEventListener('pointermove', e => {
        const p = ptrs.get(e.pointerId); if (!p) return;
        if (ptrs.size === 2) {
            const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
            p.x = e.clientX; p.y = e.clientY;
            const d2 = Math.hypot(...(([q, w]) => [q.x - w.x, q.y - w.y])([...ptrs.values()]));
            if (levels()) { if (!pinch) pinch = d2; else if (d2 / pinch > 1.35 || d2 / pinch < 0.74) { zoomStep(d2 > pinch ? 1 : -1); pinch = d2; draw(); } }   /* (fixed levels: a pinch steps) */
            else { if (pinch) { view.zoom = Math.max(fitZoom() * 0.8, Math.min(maxZoom(), view.zoom * d2 / pinch)); draw(); } pinch = d2; }
            void d; moved += 10; return;
        }
        const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
        p.x = e.clientX; p.y = e.clientY;
        if (moved > 6) { view.follow = false; view.cx -= dx / view.zoom; view.cz -= dy / view.zoom; draw(); }
    });
    stage.addEventListener('pointerup', e => {
        const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); pinch = null;
        if (!p || moved > 6 || !art) return;
        // A tap: the nearest mark within reach becomes the waypoint (tap the waypoint again to clear it).
        const r = stage.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
        const wx = view.cx + (mx - r.width / 2) / view.zoom, wz = view.cz + (my - r.height / 2) / view.zoom;
        if (tearMode) {   // the Tear: a gate's ring picks it; at the higher tier, anywhere you have seen is the target
            const T = tearMode, i = T.points.findIndex(p => p.here && Math.hypot((p.x - wx) * view.zoom, (p.z - wz) * view.zoom) < 26);
            if (i >= 0) tearSelect(i);
            else if (!T.free) hud.message('Choose an attuned gate — ◀ ▶ or tap its ring');
            else if (!seenAt(wx, wz)) hud.message('The Tear needs ground you have seen');
            else { T.target = { x: wx, z: wz }; selLabel.textContent = '✛ A spot of your choosing'; draw(); }
            return;
        }
        const w = waypoint();
        if (w && Math.hypot((w.x - wx) * view.zoom, (w.z - wz) * view.zoom) < 22) { setWaypoint(null); draw(); return; }
        let best = null, bd = 26;
        for (const m of markers()) { if (!m.always && !seenAt(m.x, m.z)) continue; const d = Math.hypot((m.x - wx) * view.zoom, (m.z - wz) * view.zoom); if (d < bd) { bd = d; best = m; } }
        setWaypoint(best ? { x: best.x, z: best.z, name: best.name } : { x: wx, z: wz, name: 'A marked spot' });
        hud.message(best ? `Waypoint: ${best.name}` : 'Waypoint set');
        draw();
    });
    stage.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); pinch = null; });
    let wheelT = 0;
    stage.addEventListener('wheel', e => { e.preventDefault(); if (levels()) { const now = performance.now(); if (now - wheelT < 180) return; wheelT = now; zoomStep(e.deltaY > 0 ? -1 : 1); } else view.zoom = Math.max(fitZoom() * 0.8, Math.min(maxZoom(), view.zoom * (e.deltaY > 0 ? 0.88 : 1.14))); draw(); }, { passive: false });

    function tearSelect(i) {
        const T = tearMode; if (!T?.points.length) return;
        T.idx = (i + T.points.length) % T.points.length; T.target = null;
        const p = T.points[T.idx];
        selLabel.textContent = `✦ ${p.label}${p.here || p.label.includes(p.where ?? '(') ? '' : ` (${p.where ?? 'elsewhere'})`}`;
        if (p.here) { view.follow = false; view.cx = p.x; view.cz = p.z; view.zoom = levelAt(Math.max(view.zoom || 0, fitZoom() * 2.2)); }
        draw();
    }
    const tearStep = d => { if (tearMode?.points.length) tearSelect(tearMode.target ? tearMode.idx : tearMode.idx + d); };
    function tearGo() {
        const T = tearMode; if (!T) return;
        const pick = T.target ? { free: true, x: T.target.x, z: T.target.z, label: 'A spot of your choosing' } : T.points[T.idx];
        if (!pick) return hud.message(T.free ? 'Tap the map where to tear' : 'No attuned gate yet');
        closeTear(); T.onPick(pick);
    }
    function closeTear() { tearMode = null; overlay.classList.remove('tearing'); title.textContent = mapRef?.name ?? title.textContent; if (open) toggle(); }
    // openTear({ title, points: [{ label, x, z, here, where }…], free, onPick(pick), onList }) → false when there is no map here
    function openTear(o) {
        if (!art) return false;
        tearMode = { ...o, idx: 0, target: null };
        overlay.classList.add('tearing'); title.textContent = o.title;
        if (!open) toggle();
        const here = o.points.findIndex(p => p.here);
        if (o.points.length) tearSelect(Math.max(0, here)); else { selLabel.textContent = o.free ? 'Tap the map where to tear' : 'No attuned gate yet'; view.follow = true; draw(); }
        return true;
    }
    function toggle() {
        if (!art) return hud.message('No map indoors');
        if (open && tearMode) { tearMode = null; overlay.classList.remove('tearing'); title.textContent = mapRef?.name ?? title.textContent; }   /* (closing: the Tear is called off) */
        open = !open;
        overlay.classList.toggle('open', open);
        if (open) { if (!view.zoom && art) { view.follow = true; requestAnimationFrame(() => { view.zoom = levelAt(fitZoom() * 2.6); draw(); }); } else requestAnimationFrame(draw); }
    }
    addEventListener('keydown', e => {
        if (open && tearMode && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); tearStep(e.code === 'ArrowLeft' ? -1 : 1); }
        else if (open && tearMode && e.code === 'Enter') tearGo();
        else if (e.code === 'KeyM') toggle();
        else if (open && e.code === 'Escape') toggle();
    });
    addEventListener('resize', () => { if (open) draw(); });
    function friendDot(g, x, y, r) { g.fillStyle = '#3a8ee8'; g.strokeStyle = '#fff4dc'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke(); }
    const api = { friends: () => [],   /* set by the game when online: party members on this map, { x, z, name } */
        setMap, update, toggle, openTear, tearStep, tearGo, get tearing() { return !!tearMode; }, get open() { return open; }, get mapId() { return mapId; }, get waypoint() { return waypoint(); } };
    return api;
}
