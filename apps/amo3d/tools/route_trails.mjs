// The worn trails beyond the Divide (0.72, docs/3d/ACTS23_PLAN.md step 4): where feet would go from the Summit's trail to the
// Sanctuary, the Fire Gate, the Labyrinth and the Ruins. A least-cost path over the land as it stands (places and all): steep
// ground dear, a wall never, water never; a slow noise bends it. Not roads: the land is not cut for them (eldoria.js paints
// them, engine/roadStrips.js lays them narrow, livingRoads.js furnishes them). Writes src/content/world/trails_routed.json.
// usage: node tools/route_trails.mjs [out.json]
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';
const noop = () => {};
const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : any, apply: () => any });   // a gradient, a pattern… anything chainable
const ctx = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (w = 1, h = 1) => ({ data: new Uint8ClampedArray((w.width ?? w) * (h || 1) * 4), width: w, height: h }) : k === 'measureText' ? () => ({ width: 10 }) : k === 'canvas' ? { width: 1, height: 1 } : () => any, set: () => true });
// a stand-in element: any property is a no-op function unless listed (style, classList, sizes…)
const el = () => { const base = { style: new Proxy({ setProperty: noop, removeProperty: noop }, { get: (t, k) => t[k] ?? '' , set: () => true }), getContext: () => ctx, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, dataset: {}, children: [], childNodes: [], width: 1, height: 1, offsetWidth: 1, offsetHeight: 1, toDataURL: () => '', getBoundingClientRect: () => ({ left: 0, top: 0, width: 1, height: 1, right: 1, bottom: 1 }) };
    return new Proxy(base, { get: (t, k) => k in t ? t[k] : (typeof k === 'string' ? (t[k] = (k.startsWith('on') || k === 'textContent' || k === 'innerHTML' || k === 'id' || k === 'className') ? '' : noop) : undefined), set: (t, k, v) => { t[k] = v; return true; } }); };
globalThis.window ??= globalThis; globalThis.document ??= { createElement: el, createElementNS: el, documentElement: el(), body: el(), head: el(), fonts: { load: () => Promise.resolve(), ready: Promise.resolve() }, getElementById: () => null, querySelector: () => null, addEventListener: noop };
globalThis.localStorage ??= { getItem: () => null, setItem: noop }; globalThis.matchMedia ??= () => ({ matches: false, addEventListener: noop });
globalThis.requestAnimationFrame ??= noop; globalThis.devicePixelRatio ??= 1; globalThis.innerWidth ??= 1280; globalThis.innerHeight ??= 720; globalThis.addEventListener ??= noop; globalThis.Image ??= class { set src(v) {} };
try { Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'node', maxTouchPoints: 0 }, configurable: true }); } catch {}
const OUT = process.argv[2] ?? new URL('../src/content/world/trails_routed.json', import.meta.url);
const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
try {
    const E = await vite.ssrLoadModule('/src/content/world/eldoria.js'), S = await vite.ssrLoadModule('/src/engine/stream.js'), { fbm } = await vite.ssrLoadModule('/src/engine/lib.js');
    E.eldoriaHeight(0, 0);
    const stamps = E.makeStamps({ foliage: 0.3, shadows: false, particles: 0.5, fogFar: 0.75 }).filter(st => !st.overlay), land = E.worldHeights(stamps);
    const at = id => stamps.find(s => s.id === id), edge = (id, x, z, out = 14) => { const st = at(id), cx = st.ox, cz = st.oz, L = Math.hypot(x - cx, z - cz), ux = (x - cx) / L, uz = (z - cz) / L; let r = 20; while (S.edgeDist(st, cx + ux * r, cz + uz * r) < out && r < 400) r += 2; return [cx + ux * r, cz + uz * r]; };
    const c = id => [at(id).ox, at(id).oz], SAN = 'sylvan_sanctuary', FG = 'fire_gate', LAB = 'inferno_labyrinth', RU = 'ruins_of_eldoria', END = [3000, -2318];   // (END: the Summit's trail, at its foot)
    const LEGS = [['the Summit to the Sanctuary', END, edge(SAN, ...END, 2), [SAN]], ['the Sanctuary to the Fire Gate', edge(SAN, ...c(FG), 2), edge(FG, ...c(SAN), 2), [SAN, FG]],
        ['the Fire Gate to the Labyrinth', edge(FG, ...c(LAB), 2), edge(LAB, ...c(FG), 2), [FG, LAB]], ['the Labyrinth to the Ruins', edge(LAB, ...c(RU), 2), edge(RU, ...c(LAB), 2), [LAB, RU]]];
    const C = 8, out = {}, taken = new Set(), before = [];
    for (const [what, A, B] of LEGS) {
        const M = 260, x0 = Math.min(A[0], B[0]) - M, z0 = Math.min(A[1], B[1]) - M, nx = Math.ceil((Math.max(A[0], B[0]) + M - x0) / C) + 1, nz = Math.ceil((Math.max(A[1], B[1]) + M - z0) / C) + 1;
        const H = new Float32Array(nx * nz).fill(NaN), hAt = k => { if (Number.isNaN(H[k])) H[k] = land(x0 + (k % nx) * C, z0 + ((k / nx) | 0) * C); return H[k]; };
        const cost = k => { const x = x0 + (k % nx) * C, z = z0 + ((k / nx) | 0) * C; if (hAt(k) < E.WATER + 1) return Infinity; for (const st of stamps) if (x > st.X0 && x < st.X1 && z > st.Z0 && z < st.Z1 && S.edgeDist(st, x, z) < 0) return Infinity;
            const n = Math.max(0, Math.min(1, (fbm(x / 130 + 3.1, z / 130 - 7.7, 2) - 0.5) * 2.3 + 0.5)); return (0.6 + 1.1 * n) * (taken.has(Math.round(x / 16) + ',' + Math.round(z / 16)) ? 0.35 : 1); };
        const kOf = ([x, z]) => Math.round((z - z0) / C) * nx + Math.round((x - x0) / C), start = kOf(A), goal = kOf(B), gx = goal % nx, gz = (goal / nx) | 0;
        const g = new Float32Array(nx * nz).fill(Infinity), from = new Int32Array(nx * nz).fill(-1), done = new Uint8Array(nx * nz), Q = [];   // (a binary heap)
        const push = (f, k) => { Q.push([f, k]); let i = Q.length - 1; while (i) { const p = (i - 1) >> 1; if (Q[p][0] <= Q[i][0]) break; [Q[p], Q[i]] = [Q[i], Q[p]]; i = p; } };
        const pop = () => { const t = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < Q.length && Q[a][0] < Q[m][0]) m = a; if (b < Q.length && Q[b][0] < Q[m][0]) m = b; if (m === i) break; [Q[m], Q[i]] = [Q[i], Q[m]]; i = m; } } return t; };
        const hx = k => Math.hypot((k % nx) - gx, ((k / nx) | 0) - gz) * C * 0.21, NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [1, 2], [-2, 1], [-1, 2], [2, -1], [1, -2], [-2, -1], [-1, -2]];
        g[start] = 0; push(hx(start), start);
        while (Q.length) { const [, k] = pop(); if (done[k]) continue; done[k] = 1; if (k === goal) break; const i = k % nx, j = (k / nx) | 0;
            for (const [di, dj] of NB) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue; const n = jj * nx + ii; if (done[n]) continue; const cc = cost(n); if (cc === Infinity && n !== goal) continue;
                const L = Math.hypot(di, dj) * C, gr = Math.abs(hAt(n) - hAt(k)) / L; if (gr > 0.75) continue;   // (a wall)
                const v = g[k] + L * ((cc === Infinity ? 1 : cc) + 14 * gr * gr + (gr > 0.25 ? 40 * (gr - 0.25) : 0)); if (v < g[n]) { g[n] = v; from[n] = k; push(v + hx(n), n); } } }
        if (from[goal] < 0) { console.log('NO WAY', what, A.map(Math.round), B.map(Math.round)); continue; }
        const path = []; for (let k = goal; k >= 0; k = from[k]) path.push([x0 + (k % nx) * C, z0 + ((k / nx) | 0) * C]); path.reverse(); path[0] = A; path[path.length - 1] = B;
        { let cut = -1, on = null; path.forEach((p, i) => { for (const q of before) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < 20 && i < path.length * 0.8) { cut = i; if (i !== on?.i || d < on.d) on = { i, d, q }; } } }); if (cut > 2) path.splice(0, cut + 1, on.q); }   // (it leaves an earlier trail where it parts from it: a fork, not two lines side by side)
        before.push(...path);
        for (const [x, z] of path) taken.add(Math.round(x / 16) + ',' + Math.round(z / 16));
        const dp = (p, tol) => { if (p.length < 3) return p; const [ax, az] = p[0], [bx, bz] = p.at(-1), L = Math.hypot(bx - ax, bz - az) || 1; let md = 0, mi = 0; for (let i = 1; i < p.length - 1; i++) { const d = Math.abs((bx - ax) * (az - p[i][1]) - (ax - p[i][0]) * (bz - az)) / L; if (d > md) { md = d; mi = i; } } return md > tol ? [...dp(p.slice(0, mi + 1), tol).slice(0, -1), ...dp(p.slice(mi), tol)] : [p[0], p.at(-1)]; };
        out[what] = dp(path, 5).map(([x, z]) => [Math.round(x), Math.round(z)]);
        let len = 0, worst = 0, wa = null, over = 0; for (let i = 1; i < path.length; i++) { const L = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]), gr = Math.abs(land(...path[i]) - land(...path[i - 1])) / L; len += L; if (gr > 0.25) over += L; if (gr > worst) { worst = gr; wa = path[i].map(Math.round); } }
        console.log(what + ': ' + Math.round(len) + ' m (straight ' + Math.round(Math.hypot(A[0] - B[0], A[1] - B[1])) + '), steepest ' + Math.round(worst * 100) + '% at ' + wa + ', over 25%: ' + Math.round(over) + ' m, ' + out[what].length + ' points, from ' + A.map(Math.round) + ' to ' + B.map(Math.round));
        const e = []; for (let i = 0; i < path.length; i += Math.max(1, Math.floor(path.length / 14))) e.push(Math.round(land(...path[i]))); console.log('   heights ' + e.join(' '));
    }
    writeFileSync(OUT, JSON.stringify(out).replace(/\],"/g, '],\n"') + '\n');
} finally { await vite.close(); }
