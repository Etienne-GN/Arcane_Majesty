// A top-down overview of the open world (no Chrome): the land's heights and each cell's ruling biome, sampled through
// the game's own terrain code in Node, written to a binary file that tools/world_overview.py renders as a shaded map.
// usage: node tools/world_overview.mjs <out.bin> [step_m=28]   |   node tools/world_overview.mjs --river <id>
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';
const noop = () => {};
const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : any, apply: () => any });
const ctx = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (w = 1, h = 1) => ({ data: new Uint8ClampedArray((w.width ?? w) * (h || 1) * 4), width: w, height: h }) : k === 'measureText' ? () => ({ width: 10 }) : k === 'canvas' ? { width: 1, height: 1 } : () => any, set: () => true });
const el = () => { const base = { style: new Proxy({ setProperty: noop, removeProperty: noop }, { get: (t, k) => t[k] ?? '', set: () => true }), getContext: () => ctx, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, dataset: {}, children: [], childNodes: [], width: 1, height: 1, offsetWidth: 1, offsetHeight: 1, toDataURL: () => '', getBoundingClientRect: () => ({ left: 0, top: 0, width: 1, height: 1, right: 1, bottom: 1 }) };
    return new Proxy(base, { get: (t, k) => k in t ? t[k] : (typeof k === 'string' ? (t[k] = (k.startsWith('on') || k === 'textContent' || k === 'innerHTML' || k === 'id' || k === 'className') ? '' : noop) : undefined), set: (t, k, v) => { t[k] = v; return true; } }); };
globalThis.window ??= globalThis; globalThis.document ??= { createElement: el, createElementNS: el, documentElement: el(), body: el(), head: el(), fonts: { load: () => Promise.resolve(), ready: Promise.resolve() }, getElementById: () => null, querySelector: () => null, addEventListener: noop };
globalThis.localStorage ??= { getItem: () => null, setItem: noop }; globalThis.matchMedia ??= () => ({ matches: false, addEventListener: noop });
globalThis.requestAnimationFrame ??= noop; globalThis.devicePixelRatio ??= 1; globalThis.innerWidth ??= 1280; globalThis.innerHeight ??= 720; globalThis.addEventListener ??= noop; globalThis.Image ??= class { set src(v) {} };
try { Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'node', maxTouchPoints: 0 }, configurable: true }); } catch {}
const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
try {
    const E = await vite.ssrLoadModule('/src/content/world/eldoria.js');
    const stamps = E.makeStamps({ foliage: 0.3, shadows: false, particles: 0.5, fogFar: 0.75 }), H = E.worldHeights(stamps), B = E.makeBiomes(stamps);
    if (process.argv[2] === '--river') { const R = E.highlandRivers()[process.argv[3]]; console.log(R.pts.filter((p, i) => i % 4 === 0).map(p => `${p[0].toFixed(0)},${p[1].toFixed(0)}:${p[2].toFixed(1)}`).join('  ')); process.exit(0); }   // (a river's surface along its course)
    const out = process.argv[2], step = +(process.argv[3] ?? 28), half = 5600, n = Math.floor(half * 2 / step);
    const hs = new Float32Array(n * n), cols = new Uint8Array(n * n * 3), ids = [], idOf = new Map(), bid = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = -half + (i + 0.5) * step, z = -half + (j + 0.5) * step, k = j * n + i;
        hs[k] = H(x, z);
        const b = B(x, z); cols.set([b.gA.r * 255, b.gA.g * 255, b.gA.b * 255].map(v => Math.max(0, Math.min(255, Math.round(v)))), k * 3);
        const id = b.biome?.id ?? '?'; if (!idOf.has(id)) { idOf.set(id, ids.length); ids.push(id); } bid[k] = idOf.get(id);
    }
    const head = Buffer.from(JSON.stringify({ n, step, half, ids, stamps: stamps.map(s => ({ id: s.id, x: s.cx, z: s.cz })) }) + '\n');
    writeFileSync(out, Buffer.concat([Buffer.from(String(head.length).padStart(10, '0')), head, Buffer.from(hs.buffer), Buffer.from(cols), Buffer.from(bid)]));
    for (const [id, R] of Object.entries(E.highlandRivers())) console.log('river', id, 'from', R.pts[0][2].toFixed(1), 'to', R.pts[R.pts.length - 1][2].toFixed(1), 'falls:', R.falls.map(f => `(${Math.round(R.pts[f.i0][0])},${Math.round(R.pts[f.i0][1])}) ${f.top.toFixed(0)}→${f.bottom.toFixed(0)}`).join('  '));
    console.log('wrote', out, n + '×' + n);
} finally { await vite.close(); }
