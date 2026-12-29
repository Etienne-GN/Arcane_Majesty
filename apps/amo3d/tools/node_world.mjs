// Browser-free checks of the open world's land (no rendering, no Chrome): loads the game's own terrain code through
// Vite in Node, with stand-ins for the few browser things it touches. usage: node tools/node_world.mjs <check> [args]
//   seams            ground jump across every place's edge (0.5 m in vs out) and the steepest 1 m step in the first 12 m
//   edge-trees       a place's own trees standing on its outline (they would be cut)
//   at x,z [x,z…]    the ground, and which places are near, at points
//   region x0,z0,x1,z1 step out.bin   the ground over a rectangle (tools/region_map.py draws it)
import { createServer } from 'vite';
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
const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
try {
    const E = await vite.ssrLoadModule('/src/content/world/eldoria.js'), S = await vite.ssrLoadModule('/src/engine/stream.js');
    const stamps = E.makeStamps({ foliage: 0.3, shadows: false, particles: 0.5, fogFar: 0.75 }), H = E.worldHeights(stamps), { edgeDist } = S;
    const [cmd, ...args] = process.argv.slice(2);
    if (cmd === 'walks') {   // the story's legs by road: metres, and the longest stretches with nothing beside the road (45 m)
        E.roadLife(stamps, H);   // (the wayside and the living roads join the list)
        const pts = [], adj = [], add = (a, b, w) => { adj[a].push([b, w]); adj[b].push([a, w]); };
        for (const c of E.ROAD_CURVES) { let prev = null, last = null; for (const [x, z] of c) { if (last && Math.hypot(x - last[0], z - last[1]) < 8 && c.at(-1)[0] !== x) continue; const i = pts.push([x, z]) - 1; adj[i] = []; if (prev != null) add(prev, i, Math.hypot(x - pts[prev][0], z - pts[prev][1])); prev = i; last = [x, z]; } }
        for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); if (d < 45) add(i, j, d); }
        const near = p => pts.reduce((b, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < b[1] ? [i, d] : b; }, [0, 1e9]);
        const route = (a, b) => { const D = new Array(pts.length).fill(1e9), F = [], [s0, da] = near(a), [t0, db] = near(b); D[s0] = 0; const Q = [[0, s0]]; while (Q.length) { Q.sort((x, y) => y[0] - x[0]); const [d, i] = Q.pop(); if (d > D[i]) continue; if (i === t0) break; for (const [j, w] of adj[i]) if (d + w < D[j]) { D[j] = d + w; F[j] = i; Q.push([D[j], j]); } } const L = []; for (let i = t0; i != null; i = F[i]) L.unshift(i); return { m: D[t0] + da + db, off: [da, db], line: L.map(i => pts[i]) }; };
        const at = id => { if (/^-?\d/.test(id)) return id.split(',').map(Number); const s = stamps.find(s => s.id === id); if (!s) throw new Error('no place ' + id + ': ' + stamps.map(s => s.id).filter(i => !/_\d/.test(i)).join(' ')); return [s.ox, s.oz]; };
        for (const leg of args) { const [a, b] = leg.split('>'), r = route(at(a), at(b)); if (r.m > 1e8) { console.log(leg, 'NO ROAD, nearest road points', near(at(a)), near(at(b)), pts[near(at(a))[0]], pts[near(at(b))[0]]); continue; }
            let s = 0; const marks = [0]; for (let k = 1; k < r.line.length; k++) { const [x, z] = r.line[k], [x0, z0] = r.line[k - 1]; s += Math.hypot(x - x0, z - z0); if (stamps.some(t => t.ha ? Math.hypot(Math.max(0, Math.abs(x - t.cx) - t.ha), Math.max(0, Math.abs(z - t.cz) - t.hb)) < 45 : Math.hypot(t.ox - x, t.oz - z) < 60)) marks.push(s); } marks.push(s);
            const gaps = marks.slice(1).map((m, i) => [m - marks[i], marks[i]]).sort((u, v) => v[0] - u[0]).slice(0, 3); console.log(`${leg} ${Math.round(r.m)} m; off road ${r.off.map(Math.round)}; empty ${gaps.map(g => Math.round(g[0]) + ' m at ' + Math.round(g[1])).join(', ')}`); if (gaps[0][0] > 400) { let q = 0; const P = []; for (let k = 1; k < r.line.length; k++) { q += Math.hypot(r.line[k][0] - r.line[k - 1][0], r.line[k][1] - r.line[k - 1][1]); if (q >= gaps[0][1] && q <= gaps[0][1] + gaps[0][0] + 1 && (!P.length || q - P.at(-1)[2] > 60)) P.push([Math.round(r.line[k][0]), Math.round(r.line[k][1]), Math.round(q)]); } console.log('   empty along', P.map(p => `${p[0]},${p[1]} (h ${Math.round(H(p[0], p[1]))}, river ${Math.round(E.riverDist(p[0], p[1]))})`).join('  ')); } }
    }
    if (cmd === 'nyth') {   // Nythoria's living roads (livingRoads.js, plane 'n')
        const L = await vite.ssrLoadModule('/src/content/world/livingRoads.js');
        const l = L.livingStamps({ H: E.eldoriaHeight, prepStamp: S.prepStamp, roads: E.ROAD_CURVES, existing: [], avoid: () => false, roadNear: E.roadNear, riverDist: E.riverDist, landAt: () => 'umbral_ash', WATER: E.WATER, plane: 'n', wilds: 70, half: 4300 }), by = {};
        for (const st of l) (by[st.id.split('_').slice(2, -2).join('_')] ??= []).push(`${Math.round(st.ox)},${Math.round(st.oz)}`);
        for (const [k, v] of Object.entries(by)) console.log(`${k.padEnd(16)} ${String(v.length).padStart(3)}  ${v.slice(0, 5).join('  ')}`);
    }
    if (cmd === 'biomes') {   // each biome as it lies on the map: its share, relief, year of weather, neighbours (docs/3d/BIOMES.md); 'biomes nythoria' for the other plane
        const nyth = args[0] === 'nythoria', C = await vite.ssrLoadModule('@rules').then(m => m.climate), clim = C.createClimate({ seed: 7 });
        const N = nyth ? await vite.ssrLoadModule('/src/content/world/nythoria.js').then(m => m.createNythoriaWorld({ quality: { foliage: 0.3, shadows: false, particles: 0.5, fogFar: 0.75, name: 'low' } })) : null;
        const at = nyth ? N.biomeAt : E.makeBiomes(stamps), G = nyth ? N.heightAt : H, st = 60, n = 140, ids = [], A = {}, P = {};
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
            const x = (i - n / 2) * st, z = (j - n / 2) * st, h = G(x, z); if (h < E.WATER + 0.5) continue;
            const b = at(x, z), id = b.biome.id, a = A[id] ??= { n: 0, h: [], g: [], pts: [] };
            a.n++; a.h.push(h); a.g.push(Math.hypot(G(x + 4, z) - h, G(x, z + 4) - h) / 4); if (a.n % 29 === 1) a.pts.push([x, z, h, C.climateOfMix(b.mix)]); ids[j * n + i] = id;
            for (const o of [ids[j * n + i - 1], ids[(j - 1) * n + i]]) if (o && o !== id) { const k = [o, id].sort().join(' + '); P[k] = (P[k] ?? 0) + st; }
        }
        const tot = Object.values(A).reduce((s, a) => s + a.n, 0), q = (l, f) => l.sort((a, b) => a - b)[Math.floor((l.length - 1) * f)];
        for (const [id, a] of Object.entries(A).sort((a, b) => b[1].n - a[1].n)) {
            let wet = 0, t = 0, snow = 0; const T = [];
            for (const [x, z, h, c] of a.pts) for (let m = 0; m < 96 * 1440; m += 487) { const w = clim.at(x, z, h, c, m); t++; T.push(w.temp); if (/rain|storm$/.test(w.id) && !/snow|sand/.test(w.id)) wet++; if (/snow/.test(w.id)) snow++; }
            console.log(`${id} | ${(a.n / tot * 100).toFixed(1)}% | ${q(a.h, 0.1).toFixed(0)}/${q(a.h, 0.5).toFixed(0)}/${q(a.h, 0.9).toFixed(0)} m | ${(q(a.g, 0.5) * 100).toFixed(0)}% / ${(q(a.g, 0.9) * 100).toFixed(0)}% | ${q(T, 0.05).toFixed(0)}..${q(T, 0.95).toFixed(0)} C | rain ${(wet / t * 100).toFixed(0)}% snow ${(snow / t * 100).toFixed(0)}%`);
        }
        for (const [k, v] of Object.entries(P).sort((a, b) => b[1] - a[1])) if (v >= 240) console.log(`next: ${k} ${v} m`);
    }
    if (cmd === 'wayside') {   // the roads' places (wayside.js): how many of each, and where
        const { added } = E.roadLife(stamps, H), by = {};
        for (const st of added) { const k = st.id.replace(/_\d.*$/, ''); (by[k] ??= []).push(`${Math.round(st.ox)},${Math.round(st.oz)}`); }
        for (const [k, v] of Object.entries(by)) console.log(`${k.padEnd(14)} ${String(v.length).padStart(3)}  ${v.slice(0, args[0] === 'all' ? 99 : 6).join('  ')}`);
    }
    if (cmd === 'roadwater') {   // where the roads run into water (wet stretches: a bridge or a ford wanted)
        E.ROAD_CURVES.forEach((c, ri) => {
            let run = null; const runs = [];
            for (let i = 0; i < c.length; i++) { const [x, z] = c[i], h = H(x, z), wet = h < -1.4; if (wet && !run) run = { i0: i, lo: h }; if (wet) run.lo = Math.min(run.lo, h); if (!wet && run) { runs.push({ ...run, i1: i - 1 }); run = null; } }
            if (run) runs.push({ ...run, i1: c.length - 1 });
            for (const r of runs) console.log(`road ${ri}: wet ${r.i0}..${r.i1} (${Math.round((r.i1 - r.i0 + 1) * 8)} m) from ${c[r.i0].map(Math.round)} to ${c[r.i1].map(Math.round)}, deepest ${r.lo.toFixed(1)}`);
        });
    }
    if (cmd === 'seams') for (const st of stamps) {
        let jump = { v: 0 }, step = { v: 0 };
        for (let a = 0; a < Math.PI * 2; a += 0.01) {
            const dx = Math.cos(a), dz = Math.sin(a); let lo = 0, hi = Math.max(st.ha, st.hb) * 2;
            for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (edgeDist(st, st.cx + dx * m, st.cz + dz * m) > 0) hi = m; else lo = m; }
            const e = (lo + hi) / 2, at = r => H(st.cx + dx * (e + r), st.cz + dz * (e + r)), p = r => `${Math.round(st.cx + dx * (e + r))},${Math.round(st.cz + dz * (e + r))}`;
            const j = Math.abs(at(0.5) - at(-0.5)); if (j > jump.v) jump = { v: j, at: p(0) };
            for (let r = 0; r < 12; r++) { const g = Math.abs(at(r + 1) - at(r)); if (g > step.v) step = { v: g, at: p(r) }; }
        }
        console.log(`${st.id.padEnd(20)} jump ${jump.v.toFixed(1).padStart(5)} m @${jump.at}   steepest 1 m step ${step.v.toFixed(1).padStart(5)} m @${step.at}`);
    }
    else if (cmd === 'near-roads') {   // the roads' points near a place: how far outside its edge (stables, wayside)
        const st = stamps.find(s => s.id === args[0]); let n = 0;
        E.ROAD_CURVES.forEach((c, ri) => { let lo = Infinity, at = null; for (const [x, z] of c) { const d = edgeDist(st, x, z); if (d < lo) { lo = d; at = [x, z]; } } if (lo < 600) { n++; console.log(`road ${ri}: nearest ${lo.toFixed(0)} m from the edge @${at.map(Math.round)}`); } });
        console.log(n, 'roads within 600 m');
    }
    else if (cmd === 'houses-roads') {   // (0.69, the user: "no houses in the roads in villages") every place's buildings against its own roads and the world's
        const fs = await import('node:fs'), segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
        const lineD = (x, z, pts) => { let m = Infinity; for (let i = 0; i < pts.length - 1; i++) m = Math.min(m, segD(x, z, pts[i], pts[i + 1])); return m; };
        let bad = 0;
        for (const st of stamps) {
            const f = `src/content/regions/${st.id}.json`; if (!fs.existsSync(f)) continue;
            const def = JSON.parse(fs.readFileSync(f, 'utf8')), roads = (def.roads ?? []).concat(def.path?.length ? [{ pts: def.path, w: 3 }] : []);
            for (const b of def.buildings ?? []) {
                const c = Math.cos(b.ry ?? 0), s2 = Math.sin(b.ry ?? 0), w = b.w ?? 6, d = b.d ?? 5, pts = [];
                for (let u = -0.5; u <= 0.5; u += 0.25) for (let v = -0.5; v <= 0.5; v += 0.25) pts.push([b.x + u * w * c + v * d * s2, b.z - u * w * s2 + v * d * c]);
                let own = Infinity; for (const r of roads) for (const [x, z] of pts) own = Math.min(own, lineD(x, z, r.pts) - (r.w ?? 4) / 2);
                let world = Infinity; for (const C of E.ROAD_CURVES) for (const [x, z] of pts) if (edgeDist(st, x + st.ox, z + st.oz) > -2) world = Math.min(world, lineD(x + st.ox, z + st.oz, C) - 4);   /* (inside a place its own ground is drawn: the world's road shows only at its edge) */
                if (own < -0.3 || world < -0.3) { bad++; console.log(`${st.id.padEnd(18)} house @${b.x},${b.z} ${w}x${d}${b.name ? ' (' + b.name + ')' : ''}  own road ${own.toFixed(1)}  world road ${world.toFixed(1)}`); }
            }
        }
        const { added } = E.roadLife(stamps, H);   // the roads' own places: an inn's house, a farmstead's house and barn, a lodge — none within reach of a road
        for (const st of added) { const r = /^inn_/.test(st.id) ? 9 : /^farm_/.test(st.id) ? 24 : /^(lodge|hut)_/.test(st.id) ? 5 : 0; if (!r) continue;
            let m = Infinity; for (const C of E.ROAD_CURVES) m = Math.min(m, lineD(st.ox, st.oz, C) - 4 - r); if (m < 0) { bad++; console.log(`${st.id.padEnd(18)} @${Math.round(st.ox)},${Math.round(st.oz)}  within ${(-m).toFixed(1)} m of a road`); } }
        console.log(`${bad} houses on roads`);
    }
    else if (cmd === 'river') { const [a, b] = (args[0] ?? '-1e9,1e9').split(',').map(Number); console.log(E.RIVER_COURSE.filter(([x]) => x >= a && x <= b).filter((_, i) => i % 6 === 0).map(([x, z]) => `${x.toFixed(0)},${z.toFixed(0)}`).join(' ')); }
    else if (cmd === 'trail') {   // the Summit's trail (summit.js): its length, and the steepest ground on it (the open world's limit is 1.1)
        const SU = await vite.ssrLoadModule('/src/content/world/summit.js'), T = SU.trail(); let L = 0, worst = { k: 0 }, n = 0;
        for (let i = 1; i < T.length; i++) L += Math.hypot(T[i][0] - T[i - 1][0], T[i][1] - T[i - 1][1]);
        for (const [x, z] of T) { const gx = (H(x + 1, z) - H(x - 1, z)) / 2, gz = (H(x, z + 1) - H(x, z - 1)) / 2, k = Math.hypot(gx, gz); if (k > 1.1) { n++; if (n % 4 === 1) console.log("  steep", k.toFixed(2), "@" + x.toFixed(0) + "," + z.toFixed(0), "ground", H(x, z).toFixed(1), "road", T.find(p => p[0] === x)[2].toFixed(1)); } if (k > worst.k) worst = { k, at: `${x.toFixed(0)},${z.toFixed(0)} h ${H(x, z).toFixed(1)}` }; }
        let g = { v: 0 }; for (let i = 3; i < T.length; i += 3) { const d = Math.hypot(T[i][0] - T[i - 3][0], T[i][1] - T[i - 3][1]), v = Math.abs(T[i][2] - T[i - 3][2]) / (d || 1); if (v > g.v) g = { v, at: `${T[i][0].toFixed(0)},${T[i][1].toFixed(0)}` }; }
        console.log(`grade: steepest ${(g.v * 100).toFixed(0)}% @${g.at}; ends at ${T.at(-1).map(v => v.toFixed(0)).join(',')} (road ${T.at(-1)[2].toFixed(1)}, ground ${H(T.at(-1)[0], T.at(-1)[1]).toFixed(1)}); the pass at ${T.reduce((b, p) => p[2] > b[2] ? p : b).map(v => v.toFixed(0)).join(',')}`);
        console.log(`trail ${L.toFixed(0)} m, ${T.length} points; steepest ground on it ${worst.k.toFixed(2)} @${worst.at}; points over 1.1: ${n}`);
    }
    else if (cmd === 'trailpts') { const T = (await vite.ssrLoadModule('/src/content/world/summit.js')).trail(); for (const f of args[0].split(',').map(Number)) { const i = Math.round(f * (T.length - 1)), j = Math.min(T.length - 1, i + 8); console.log(f, T[i].map(v => v.toFixed(1)).join(','), 'yaw', Math.atan2(-(T[j][0] - T[i][0]), -(T[j][1] - T[i][1])).toFixed(2)); } }
    else if (cmd === 'stamps') for (const st of stamps) console.log(`${st.id.padEnd(20)} x ${st.X0.toFixed(0)}..${st.X1.toFixed(0)}  z ${st.Z0.toFixed(0)}..${st.Z1.toFixed(0)}  oy ${(st.oy ?? 0).toFixed(1)}`);
    else if (cmd === 'region') {
        if (args[3] === 'raw') (await vite.ssrLoadModule('/src/content/world/summit.js')).CARVE.on = false;   // the Summit's massif before its way is cut   // region x0,z0,x1,z1 step out.bin: the ground (places included) as float32, for tools/region_map.py
        const [x0, z0, x1, z1] = args[0].split(',').map(Number), step = +args[1], nx = Math.floor((x1 - x0) / step) + 1, nz = Math.floor((z1 - z0) / step) + 1, a = new Float32Array(nx * nz);
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) a[j * nx + i] = H(x0 + i * step, z0 + j * step);
        const fs = await import('fs'); fs.writeFileSync(args[2], Buffer.concat([Buffer.from(JSON.stringify({ x0, z0, step, nx, nz }).padEnd(200)), Buffer.from(a.buffer)]));
        console.log('region', nx, 'x', nz);
    }
    else if (cmd === 'at') for (const a of args) { const [x, z] = a.split(',').map(Number); console.log(`${a}  ground ${H(x, z).toFixed(2)}  land ${E.eldoriaHeight(x, z).toFixed(2)}  near: ${stamps.map(s => [s.id, edgeDist(s, x, z)]).filter(q => q[1] < 150).map(q => `${q[0]} ${q[1].toFixed(0)}`).join(', ')}`); }
    else if (cmd === 'wading') for (const st of stamps) {   // inside each place: ground under the water but too shallow to swim (you and creatures walk there)
        const W = -2, SWIM = 1.35; let wade = 0, swim = 0, land = 0, ex = null;
        for (let x = st.X0; x < st.X1; x += 3) for (let z = st.Z0; z < st.Z1; z += 3) {
            if (edgeDist(st, x, z) > 0) continue; const h = H(x, z);
            if (h >= W) land++; else if (h > W - SWIM) { wade++; ex ??= `${Math.round(x)},${Math.round(z)}`; } else swim++;
        }
        if (wade + swim) console.log(`${st.id.padEnd(20)} wading ${String(wade * 9).padStart(6)} m²  swimming ${String(swim * 9).padStart(6)} m²  land ${land * 9} m²  e.g. ${ex}`);
    }
    else if (cmd === 'roads') E.ROAD_CURVES.forEach((c, ri) => {   // each road's steepest stretches (8 m), where, and the nearest place
        const g = []; for (let i = 0; i < c.length - 1; i++) { const [ax, az] = c[i], [bx, bz] = c[i + 1], L = Math.hypot(bx - ax, bz - az) || 1; g.push({ g: Math.abs(H(bx, bz) - H(ax, az)) / L, x: Math.round(ax), z: Math.round(az) }); }
        g.sort((a, b) => b.g - a.g); const top = g.slice(0, 3).map(q => { const n = stamps.map(s => [s.id, edgeDist(s, q.x, q.z)]).sort((a, b) => a[1] - b[1])[0]; return `${Math.round(q.g * 100)}% @${q.x},${q.z} (${n[0]} ${Math.round(n[1])} m)`; });
        console.log(`road ${ri} (${c.length} pts): ${top.join(' · ')}`);
        const outside = g.filter(q => stamps.every(st => edgeDist(st, q.x, q.z) > 2)).slice(0, 2).map(q => `${Math.round(q.g * 100)}% @${q.x},${q.z}`);   // (in a place the player walks its own streets)
        console.log(`        outside places: ${outside.join(' · ')}`);
    });
    else if (cmd === 'road') { const G0 = S.stampHeights(E.eldoriaHeight, stamps, 60); const ri = +args[0], c = E.ROAD_CURVES[ri], b = H.beds[ri], [i0, i1] = (args[1] ?? '0-40').split('-').map(Number);
        for (let i = i0; i <= Math.min(i1, c.length - 1); i++) { const [x, z] = c[i], nr = stamps.map(s => [s.id, edgeDist(s, x, z)]).sort((p, q) => p[1] - q[1])[0]; console.log(`${i} ${Math.round(x)},${Math.round(z)} bed ${b[i].toFixed(1)} placed ${G0(x, z).toFixed(1)} ground ${H(x, z).toFixed(1)} land ${E.eldoriaHeight(x, z).toFixed(1)} (${nr[0]} ${Math.round(nr[1])})`); } }
    else if (cmd === 'stampsat') for (const a of args) {   // every stamp whose blending reaches a point: its edge distance, blend, ring
        const [x, z] = a.split(',').map(Number);
        console.log(a, stamps.map(st => [st.id, Math.round(edgeDist(st, x, z)), st.blend, st.ringMax, st.blendUp]).filter(q => q[1] < (q[2] ?? 60) + (q[3] ?? 0) + 300).map(q => q.join(':')).join('  '));
        const all = S.stampHeights(E.eldoriaHeight, stamps, 60)(x, z), land = E.eldoriaHeight(x, z);
        console.log(`   placed ${all.toFixed(2)} land ${land.toFixed(2)}; raising it:`, stamps.map(st => [st.id, S.stampHeights(E.eldoriaHeight, [st], 60)(x, z) - land]).filter(q => Math.abs(q[1]) > 0.05).map(q => `${q[0]} ${q[1].toFixed(2)}`).join(', '));
    }
    else if (cmd === 'survey') {   // the whole land: lowland cliffs, isolated flooded pits, places in water
        const S2 = 16, out = { cliff: [], pit: [] }, inPlace = (x, z) => stamps.some(st => edgeDist(st, x, z) < 0);
        for (let x = -5500; x < 5500; x += S2) for (let z = -5500; z < 5500; z += S2) {
            const h = H(x, z); if (h < -6) continue;
            const gx = (H(x + 2, z) - H(x - 2, z)) / 4, gz = (H(x, z + 2) - H(x, z - 2)) / 4, g = Math.hypot(gx, gz);
            if (g > 1.2 && h < 40 && !inPlace(x, z)) out.cliff.push([x, z, +g.toFixed(1), +h.toFixed(0)]);
            if (h < -2.3 && h > -6 && !inPlace(x, z)) {   // under the water: a pit if the land rises all round within 40 m
                let rim = 0; for (let a = 0; a < 6.28; a += 0.785) { let m = h; for (let r = 4; r <= 40; r += 4) m = Math.max(m, H(x + Math.cos(a) * r, z + Math.sin(a) * r)); if (m > -1.5) rim++; }
                if (rim === 8) out.pit.push([x, z, +h.toFixed(1)]);
            }
        }
        const cl = (l, d = 60) => { const g = []; for (const p of l) { const q = g.find(c => Math.hypot(c[0] - p[0], c[1] - p[1]) < d); if (q) q[3]++; else g.push([p[0], p[1], p[2], 1]); } return g.sort((a, b) => b[3] - a[3]); };
        console.log('lowland cliffs (clusters, worst first):', JSON.stringify(cl(out.cliff).slice(0, 12)));
        console.log('isolated pits:', JSON.stringify(cl(out.pit).slice(0, 12)));
        const under = E.LAYOUT_PLACES?.() ?? []; console.log('places checked separately');
    }
    else if (cmd === 'river') {   // along the river's course: where it runs dry (the land above its water)
        const R = E.RIVER_COURSE; let dry = [];
        for (let i = 0; i < R.length; i++) { const [x, z] = R[i], h = H(x, z), l = E.eldoriaHeight(x, z); if (h > -2.2) dry.push(`${Math.round(x)},${Math.round(z)} ground ${h.toFixed(1)} land ${l.toFixed(1)}`); }
        console.log(R.length + ' points; dry: ' + dry.length); for (const d of dry.slice(0, 60)) console.log('  ' + d);
    }
    else if (cmd === 'isles') { const A = E.ARCHIPELAGO_ISLES; console.log('centre', Math.round(E.ARCHIPELAGO.x), Math.round(E.ARCHIPELAGO.z)); for (const I of A) console.log(`isle ${Math.round(I.x)},${Math.round(I.z)} r ${Math.round(I.r)} h ${I.h.toFixed(0)} ground@centre ${H(I.x, I.z).toFixed(1)}`); }
    else if (cmd === 'streets') {   // Thaloria's street graph: connected? and do routes stay on the streets?
        const T = await vite.ssrLoadModule('/src/content/thaloriaCity.js'); console.log(JSON.stringify(T.streetGraphStats()));
        let off = 0, n = 0, len = 0; const rnd = (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(7);
        for (let k = 0; k < 60; k++) { const p = T.route(-150 + rnd() * 300, -100 + rnd() * 350, -150 + rnd() * 300, -100 + rnd() * 350); for (let i = 0; i < p.length - 1; i++) for (let t = 0; t < 1; t += 0.25) { const x = p[i][0] + (p[i + 1][0] - p[i][0]) * t, z = p[i][1] + (p[i + 1][1] - p[i][1]) * t; n++; if (T.streetDist(x, z) > 1) off++; } len += p.length; }
        console.log(`60 random routes, ${len} waypoints; points off the streets (> 1 m beyond a street's edge): ${off}/${n}`);
    }
    else if (cmd === 'size') {   // the land: its area, what lies inside the mountain walls, its span
        const S2 = 25, wf = E.westFootAt ?? null; let land = 0, inside = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, isles = 0;
        for (let x = -5600; x < 5600; x += S2) for (let z = -5600; z < 5600; z += S2) {
            const h = H(x, z); if (h < -2) continue; land++;
            if (Math.hypot(x - E.ARCHIPELAGO.x, z - E.ARCHIPELAGO.z) < 1250) isles++;
            if (h < 60 && z > E.northFootOf(x) - 250 && x > E.westFootOf(z) - 250) { inside++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
        }
        const km2 = n => (n * S2 * S2 / 1e6).toFixed(1);
        console.log(`land in the world: ${km2(land)} km² · inside the mountain walls (below 60 m): ${km2(inside)} km² · of it the isles ${km2(isles)} km² · span inside the walls ${((x1 - x0) / 1000).toFixed(1)} km east–west × ${((z1 - z0) / 1000).toFixed(1)} km north–south`);
    }
    else if (cmd === 'nythoria') {   // build the Nythoria world (no rendering): its stations, spawns, places, a few heights
        console.error('loading…'); const N = await vite.ssrLoadModule('/src/content/world/nythoria.js'); console.error('loaded; creating…'); const w = N.createNythoriaWorld({ quality: { foliage: 0.3, shadows: false, particles: 0.5, fogFar: 0.75 } });
        console.log('stations', w.stations.map(s => s.mode + '→' + (s.to ?? '')).join(', '), '· spawns', Object.keys(w.spawns).slice(0, 12).join(', '), '· stamps', w.stamps.map(s => s.id).join(','), '· places', (w.mapInfo?.places ?? []).map(p => p.name).join(' / ')); process.exit(0);
    }
    else if (cmd === 'rect') { for (const st of stamps) if (!args[0] || st.id === args[0]) console.log(st.id, 'rect', JSON.stringify(st.rect), 'world x', Math.round(st.X0), '…', Math.round(st.X1), 'z', Math.round(st.Z0), '…', Math.round(st.Z1)); }
    else if (cmd === 'places') {   // each place on the map: a real map set in there, or only a marker
        const L = (await import('../src/content/world/eldoria_layout.json', { with: { type: 'json' } })).default;
        for (const p of L.places) { if (p.plane && p.plane !== 'Eldoria') continue; const [x, z] = p.world; const st = stamps.map(s => [s.id, edgeDist(s, x, z)]).sort((a, b) => a[1] - b[1])[0];
            console.log(`${(st[1] <= 0 ? 'BUILT  ' : 'MARKER ')} ${p.name.padEnd(44)} ${st[1] <= 0 ? '(in ' + st[0] + ')' : '(nearest place ' + st[0] + ', ' + Math.round(st[1]) + ' m)'}${p.origin ? '  [' + p.origin + ']' : ''}`); }
    }
    else console.log('checks: seams | wading | roads | road <i> [from-to] | survey | river | isles | streets | places | at x,z …');
} finally { await vite.close(); }
