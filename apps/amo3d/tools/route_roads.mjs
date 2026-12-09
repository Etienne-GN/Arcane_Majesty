// The roads' courses (0.61 "The land", 2026-12-09, the user: "the roads are long straight lines in a star across the
// whole map, which makes no sense: they need detours and bends, and more relief along them — around hills and through
// valleys"): each long road routed like a real one, a least-cost path over the land as it would be without roads
// (eldoria.js routingGround): steep ground costs a lot, lower ground and valleys a little less, lakes and the sea are
// impassable (a river is crossed where it is cheapest: a bridge), places the road does not serve are gone round, and a
// slow noise bends it a little where the land is flat (no ruler lines across a plain). The path is then simplified;
// eldoria.js smooths it (Catmull-Rom) and grades it. Writes src/content/world/roads_routed.json.
// usage: node tools/route_roads.mjs [roadIndex…]   (default: the long roads)
import { createServer } from 'vite';
import { writeFileSync, readFileSync } from 'node:fs';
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
const OUT = new URL('../src/content/world/roads_routed.json', import.meta.url);
const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
try {
    const E = await vite.ssrLoadModule('/src/content/world/eldoria.js'), S = await vite.ssrLoadModule('/src/engine/stream.js'), { fbm } = await vite.ssrLoadModule('/src/engine/lib.js');
    const LAYOUT = JSON.parse(readFileSync(new URL('../src/content/world/eldoria_layout.json', import.meta.url), 'utf8'));
    E.eldoriaHeight(0, 0);   // (the rivers' profiles found from the land as it is, before any routing call)
    const stamps = E.makeStamps({ foliage: 0.3, shadows: false, particles: 0.5, fogFar: 0.75 }).filter(st => !st.overlay);
    const roads = LAYOUT.features.roads;
    const want = process.argv.slice(2).map(Number);
    const which = want.length ? want : roads.map((r, i) => i).filter(i => !/glade/.test(roads[i].what));   // (the glade's road winds with its own valley)
    // a road routed after another shares its bed where they go the same way (one road, not two side by side): the cells
    // a road took cost less to the next, the strip beside them more
    const TAKEN = new Map(), tk = (x, z) => `${Math.round(x / 20)},${Math.round(z / 20)}`;
    const takenAt = (x, z) => { let best = 9; const i0 = Math.round(x / 20), j0 = Math.round(z / 20); for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) if (TAKEN.has(`${i0 + di},${j0 + dj}`)) best = Math.min(best, Math.hypot(di, dj)); return best; };
    const out = JSON.parse(readFileSync(OUT, 'utf8'));
    const C = 20;   // grid cell (m)
    for (const ri of which) {
        const r = roads[ri], P = r.world, A = P[0], B = P.at(-1);
        // the stamps this road serves (any of its layout points in or by them): it may run through those
        const served = stamps.filter(st => P.some(([x, z]) => S.edgeDist(st, x, z) < 80));
        const others = stamps.filter(st => !served.includes(st));
        const xs = P.map(p => p[0]), zs = P.map(p => p[1]), M = 900;
        const x0 = Math.min(...xs) - M, z0 = Math.min(...zs) - M, nx = Math.ceil((Math.max(...xs) + M - x0) / C) + 1, nz = Math.ceil((Math.max(...zs) + M - z0) / C) + 1;
        const H = new Float32Array(nx * nz).fill(NaN), cost0 = new Float32Array(nx * nz).fill(NaN);
        const wx = i => x0 + i * C, wz = j => z0 + j * C;
        const hAt = k => { if (Number.isNaN(H[k])) H[k] = E.routingGround(wx(k % nx), wz((k / nx) | 0)); return H[k]; };
        // what a cell costs to stand on, whatever the way into it (per metre): water, places, low ground, the bends' noise
        const cellCost = k => {
            if (!Number.isNaN(cost0[k])) return cost0[k];
            const x = wx(k % nx), z = wz((k / nx) | 0), h = hAt(k);
            const nz_ = Math.max(0, Math.min(1, (fbm(x / 420 + 7.3, z / 420 - 2.1, 2) - 0.5) * 2.3 + 0.5));   // (fbm stretched to 0–1: the bends' blobs)
            let c = 0.6 + 1.0 * nz_ + 0.004 * Math.max(0, h);
            const t = takenAt(x, z); if (t <= 1) c *= 0.35; else if (t <= 3) c += 0.8;   // (on an earlier road: cheap; beside it: dearer)
            if (h < E.WATER + 0.4) c = E.riverDist(x, z) < 30 ? c + 14 : Infinity;   // a river: crossed (a bridge, ~300 m dearer); a lake or the sea: never
            else for (const st of others) if (x > st.X0 - 40 && x < st.X1 + 40 && z > st.Z0 - 40 && z < st.Z1 + 40 && S.edgeDist(st, x, z) < 30) { c = Infinity; break; }
            return (cost0[k] = c);
        };
        const kOf = ([x, z]) => Math.round((z - z0) / C) * nx + Math.round((x - x0) / C);
        const start = kOf(A), goal = kOf(B), gx = goal % nx, gz = (goal / nx) | 0;
        // A* (a binary heap of [f, k])
        const g = new Float32Array(nx * nz).fill(Infinity), from = new Int32Array(nx * nz).fill(-1), done = new Uint8Array(nx * nz);
        const heap = []; const push = (f, k) => { heap.push([f, k]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, rr = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (rr < heap.length && heap[rr][0] < heap[m][0]) m = rr; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
        const hx = k => Math.hypot((k % nx) - gx, ((k / nx) | 0) - gz) * C * 0.25;   // (the cheapest a metre can cost: on an earlier road)
        g[start] = 0; push(hx(start), start);
        const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [1, 2], [-2, 1], [-1, 2], [2, -1], [1, -2], [-2, -1], [-1, -2]];   // (16 ways: smoother courses)
        const t0 = Date.now();
        while (heap.length) {
            const [, k] = pop(); if (done[k]) continue; done[k] = 1; if (k === goal) break;
            const i = k % nx, j = (k / nx) | 0, ha = hAt(k);
            for (const [di, dj] of NB) {
                const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
                const n = jj * nx + ii; if (done[n]) continue;
                const cc = cellCost(n); if (cc === Infinity && n !== goal) continue;
                const L = Math.hypot(di, dj) * C, gr = Math.abs(hAt(n) - ha) / L;
                const step = L * (Math.min(cc, 40) + 60 * gr * gr + (gr > 0.1 ? 300 * (gr - 0.1) : 0));   // (gentle grades cheap, past 10% very dear)
                if (g[k] + step < g[n]) { g[n] = g[k] + step; from[n] = k; push(g[n] + hx(n), n); }
            }
        }
        if (from[goal] < 0 && goal !== start) { console.log(`road ${ri}: no way found (${r.what})`); continue; }
        let path = []; for (let k = goal; k >= 0; k = from[k]) path.push([wx(k % nx), wz((k / nx) | 0)]);
        path.reverse(); path[0] = A.slice(); path[path.length - 1] = B.slice();
        // simplified (Douglas–Peucker, 14 m), then eldoria.js's Catmull-Rom smooths it
        const dp = (pts, tol) => {
            if (pts.length < 3) return pts;
            const [ax, az] = pts[0], [bx, bz] = pts.at(-1), L = Math.hypot(bx - ax, bz - az) || 1; let md = 0, mi = 0;
            for (let i = 1; i < pts.length - 1; i++) { const d = Math.abs((bx - ax) * (az - pts[i][1]) - (ax - pts[i][0]) * (bz - az)) / L; if (d > md) { md = d; mi = i; } }
            return md > tol ? [...dp(pts.slice(0, mi + 1), tol).slice(0, -1), ...dp(pts.slice(mi), tol)] : [pts[0], pts.at(-1)];
        };
        const simple = dp(path, 14).map(([x, z]) => [Math.round(x), Math.round(z)]);
        let len = 0, straight = 0; for (let i = 1; i < path.length; i++) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
        for (let i = 1; i < P.length; i++) straight += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        out[r.what] = simple; for (const [x, z] of path) TAKEN.set(tk(x, z), 1);
        console.log(`road ${ri}: ${simple.length} points, ${Math.round(len)} m (the layout's ${Math.round(straight)} m), ${((Date.now() - t0) / 1000).toFixed(1)} s — ${r.what}`);
    }
    writeFileSync(OUT, JSON.stringify(out, null, 0).replace(/\],"/g, '],\n"') + '\n');
} finally { await vite.close(); }
