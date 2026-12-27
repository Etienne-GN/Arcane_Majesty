import * as THREE from 'three';
// Neck wear. (2026-12-27: chains, scarves and gorgets laid on the dressed body: hatKit.js loop, on, neckAt)
import { kit } from './hatKit.js';

const build = fn => ctx => { const K = kit(ctx); fn(K, ctx.colors, ctx); K.done(); };
const glow = (ctx, p, r, c, k = 0.7) => { const m = ctx.add(ctx.spine, new THREE.OctahedronGeometry(r, 1), ctx.mat(c, { emissive: c, emissiveIntensity: k, roughness: 0.25 }), ...p); return m; };   // a stone with its own light
const links = (K, y, c, r = 0.0045, o = {}) => { const L = K.loop(y, o); K.cord(L, r, c, { kind: 'gold', on: 'spine', closed: true, seg: 4, from: [0, 0.45, 0] }); return L[0]; };

export const NECK = [
    {
        id: 'scarf', label: 'Scarf', colors: { primary: '#7a2a2a', trim: '#c8a050' },
        build: build((K, c, ctx) => {   // two soft turns round the neck, an end lying on the breast
            for (const [dy, out, r] of [[0.004, 0.026, 0.021], [0.03, 0.014, 0.018]]) { const R = []; for (let i = 0; i < 22; i++) { const a = i / 22 * 360, b = ctx.neckAt(a, out); R.push([b[0], b[1] + dy + 0.006 * Math.sin(a * Math.PI / 60) - 0.012 * Math.max(0, Math.cos(a * Math.PI / 180)), b[2]]); } K.cord(R, r, c.primary, { kind: 'cloth', on: 'spine', closed: true, seg: 7, from: [0, 0.4, 0] }); }
            const top = ctx.neckAt(26, 0.036), n = 6, X = (i, j) => { const t = j / n, y = top[1] - 0.005 - 0.21 * t, a = 24 - 6 * t + (i / 2 - 0.5) * (13 + 5 * t), p = K.on(a, y, 0.012 + (i === 1 ? 0.006 : 0)), k = Math.min(1, t * 3); return [top[0] + (i / 2 - 0.5) * 0.04 + (p[0] - top[0] - (i / 2 - 0.5) * 0.04) * k, y, Math.max(p[2], top[2] * (1 - k) + p[2] * k)]; };
            K.sheet(X, 2, n, (i, j) => (j === n - 1 ? c.trim : c.primary), { kind: 'cloth', on: 'spine' });
        }),
    },
    { id: 'necklace', label: 'Necklace', colors: { primary: '#d4a84a', trim: '#7ff5e6' }, build: build((K, c, ctx) => { const p = links(K, 0.47, c.primary, 0.004); glow(ctx, [p[0], p[1] - 0.016, p[2] + 0.006], 0.016, c.trim, 0.6); }) },
    { id: 'amulet', label: 'Amulet', colors: { primary: '#d4a84a', trim: '#4ab8e8' }, build: build((K, c, ctx) => { const p = links(K, 0.4, c.primary); K.box([p[0], p[1] - 0.024, p[2] + 0.002], 0, [0.054, 0.054, 0.014], c.primary, { kind: 'gold', e: 0.95 }); glow(ctx, [p[0], p[1] - 0.024, p[2] + 0.009], 0.016, c.trim, 0.8); }) },
    {
        id: 'gorget', label: 'Gorget', colors: { primary: '#a8acb4', trim: '#d4a84a' },
        build: build((K, c, ctx) => {   // a steel collar round the throat, two lames spreading on the shoulders
            const S = (rows, col) => K.sheet((i, j) => { const a = i / 26 * 360, [o, h] = rows[j], b = ctx.neckAt(a, o), d = ctx.drape(b[0], b[2]); return [b[0], o < 0.02 ? b[1] + h : Math.max(b[1] - o * 0.9, Math.min(b[1], d)) + h + 0.016, b[2]]; }, 26, rows.length - 1, col, { on: 'spine' });
            S([[0.074, 0.0], [0.07, 0.012], [0.04, 0.018], [0.032, 0.008]], (i, j) => (j === 0 ? c.trim : c.primary)); S([[0.044, 0.018], [0.022, 0.022], [0.0135, 0.024], [0.0135, 0.042], [0.016, 0.048], [0.008, 0.046], [0.005, 0.0]], (i, j) => (j === 3 || j === 4 ? c.trim : c.primary));
        }),
    },
    { id: 'hood_down', label: 'Hood (down)', colors: { primary: '#3a4a2a' }, cowl: true, build() {} },   /* (v2/collar.js) */
    {
        id: 'beads', label: 'Prayer beads', colors: { primary: '#5a3a22', trim: '#c8a050' },
        build: build((K, c) => { const L = K.loop(0.34, { n: 34, out: 0.012 }); for (const p of L) K.ball(p, 0.012, c.primary, { kind: 'leather', on: 'spine' }); const p = L[0]; K.ball([p[0], p[1] - 0.02, p[2]], 0.017, c.primary, { kind: 'leather', on: 'spine' }); K.cord([[p[0], p[1] - 0.034, p[2]], [p[0], p[1] - 0.085, p[2] + 0.004]], [0.005, 0.015], c.trim, { kind: 'cloth', on: 'spine', seg: 6, from: [0, 0.3, 0] }); }),
    },
    // (0.66 Armoury I7) the made neck pieces: a pendant, a torc, a heavy chain
    { id: 'pendant', label: 'Pendant', colors: { primary: '#c8ccd4', gem: '#40d0e0' }, build: build((K, c, ctx) => { const p = links(K, 0.45, c.primary, 0.0033); K.ball([p[0], p[1] - 0.006, p[2]], 0.009, c.primary, { on: 'spine' }); glow(ctx, [p[0], p[1] - 0.026, p[2] + 0.004], 0.014, c.gem ?? '#ffffff', 0.6).scale.set(1, 1.5, 0.8); }) },
    {
        id: 'torc', label: 'Torc', colors: { primary: '#d4a84a' },
        build: build((K, c, ctx) => { const R = []; for (let i = 0; i <= 20; i++) { const b = ctx.neckAt(18 + i / 20 * 324, 0.02); R.push([b[0], b[1] + 0.012, b[2]]); } K.cord(R, 0.0105, c.primary, { kind: 'gold', on: 'spine', seg: 6, from: [0, 0.4, 0] }); for (const p of [R[0], R[20]]) K.ball(p, 0.017, c.primary, { on: 'spine' }); }),
    },
    {
        id: 'chain', label: 'Chain', colors: { primary: '#a8acb4', gem: '#40c060' },
        build: build((K, c, ctx) => { const L = K.loop(0.44, { n: 36, out: 0.01 }); L.forEach((p, i) => { const q = L[(i + 1) % L.length], a = Math.atan2(p[0], p[2]) * 180 / Math.PI; K.box([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], a, i % 2 ? [0.02, 0.013, 0.007] : [0.012, 0.018, 0.01], c.primary, { kind: 'steel', e: 0.8, seg: 6, rows: 4, tilt: Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2])) * Math.sign(q[0] - p[0] || 1) }); });
            const p = L[0]; K.box([p[0], p[1] - 0.026, p[2] + 0.002], 0, [0.044, 0.044, 0.011], c.primary, { kind: 'steel', e: 0.5, tilt: Math.PI / 4 }); if (c.gem) glow(ctx, [p[0], p[1] - 0.026, p[2] + 0.008], 0.01, c.gem, 0.5); }),
    },
    { id: 'none', label: 'None', build() {} },
];
