// Waist wear: belts, sashes, pouches, tassets. (2026-12-27: laid on the dressed body — hatKit.js girdle — not round a stock cylinder)
import { kit } from './hatKit.js';

const Y = 0.058;   /* (the waist, over the seam of the skirt) */
const build = fn => ctx => { const K = kit(ctx); fn(K, ctx.colors, ctx); K.done(); };
const buckle = (K, c, w = 0.052, h = 0.056) => {   // a frame, its tongue
    const p = K.belt(0, 0.004), q = (x, y, z = 0.004) => [p[0] + x, p[1] + y, p[2] + z], R = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, s = Math.sin(a), k = Math.cos(a), e = v => Math.sign(v) * Math.pow(Math.abs(v), 0.5); R.push(q(e(s) * w / 2, e(k) * h / 2)); }
    K.cord(R, 0.0058, c, { kind: 'gold', on: 'spine', closed: true, seg: 5, from: q(0, 0) }); K.cord([q(-w / 2, 0, 0.007), q(w / 2 + 0.004, 0, 0.007)], 0.0036, c, { kind: 'gold', on: 'spine', seg: 4, from: q(0, 0, -0.1) });
};
const pouch = (K, c, a, { w = 0.082, h = 0.088, d = 0.044, drop = 0.052, clasp = '#b89a5a' } = {}) => {
    const p = K.belt(a, d * 0.42), P = [p[0], p[1] - drop, p[2]];
    K.box(P, a, [w, h, d], c); K.box([P[0], P[1] + h * 0.27, P[2]], a, [w * 1.07, h * 0.52, d * 1.12], c, { e: 0.5 });
    const s = Math.sin(a * Math.PI / 180), k = Math.cos(a * Math.PI / 180); K.ball([P[0] + s * d * 0.56, P[1] + h * 0.06, P[2] + k * d * 0.56], 0.0075, clasp, { on: 'spine' });
};
const tail = (K, c, a, len, w, { kind = 'cloth', sway = 0.02, trim = null } = {}) => {   // an end hanging from the knot, over the skirt
    const n = 5, X = (i, j) => { const t = j / n, b = a + (i / 2 - 0.5) * w * (1 + 0.3 * t) + sway * t * 60, y = Y - 0.01 - len * t, p = K.on(b, y, 0.014 + (i === 1 ? 0.005 : 0)); return p; };
    K.sheet(X, 2, n, (i, j) => (trim && j === n - 1 ? trim : c), { kind, on: 'spine' });
};

export const WAIST = [
    { id: 'belt', label: 'Belt', colors: { primary: '#5a3520', trim: '#d4a84a', dark: '#3e2416' }, build: build((K, c) => { K.girdle(Y, 0.024, c.primary); buckle(K, c.trim); }) },
    {
        id: 'sash', label: 'Sash', colors: { primary: '#241a3a', trim: '#d4a84a' },
        build: build((K, c) => {   // wound twice, knotted at the side, its ends hanging
            K.girdle(a => Y + 0.018 + 0.006 * Math.sin(a * Math.PI / 180), 0.022, c.primary, { kind: 'cloth', out: 0.012, round: 0.7 }); K.girdle(a => Y - 0.012 - 0.006 * Math.sin(a * Math.PI / 180), 0.022, c.primary, { kind: 'cloth', out: 0.01, round: 0.7 });
            K.box(K.belt(28, 0.01), 28, [0.05, 0.046, 0.034], c.primary, { kind: 'cloth', e: 0.8 }); tail(K, c.primary, 23, 0.26, 13, { sway: -0.03, trim: c.trim }); tail(K, c.primary, 35, 0.2, 12, { sway: 0.04, trim: c.trim });
        }),
    },
    {
        id: 'rope_belt', label: 'Rope belt', colors: { primary: '#b8a47a' },
        build: build((K, c) => {   // a cord twice round the waist, knotted, the ends hanging
            for (const dy of [0.012, -0.012]) { K.girdle(Y + dy, 0.004, c.primary, { kind: 'cloth', out: 0.002 }); const R = []; for (let i = 0; i < 40; i++) R.push(K.belt(i * 9, 0.004)); K.cord(R, 0.0105, c.primary, { kind: 'cloth', on: 'spine', closed: true, seg: 5, from: [0, Y, 0] }); }
            K.box(K.belt(24, 0.012), 24, [0.038, 0.044, 0.032], c.primary, { kind: 'cloth', e: 0.9 });
            for (const [a, l] of [[20, 0.24], [29, 0.2]]) { const R = []; for (let i = 0; i <= 5; i++) R.push(K.on(a + (a - 24) * i * 0.25, Y - 0.01 - l * i / 5, 0.012)); K.cord(R, [0.008, 0.008, 0.008, 0.008, 0.011, 0.007], c.primary, { kind: 'cloth', on: 'spine', seg: 5, from: [0, Y, 0] }); }
        }),
    },
    { id: 'pouches', label: 'Belt and pouches', colors: { primary: '#5a3520', trim: '#a8acb4', dark: '#3e2416' }, build: build((K, c) => { K.girdle(Y, 0.022, c.primary); buckle(K, c.trim, 0.046, 0.05); for (const a of [52, -56]) pouch(K, c.dark, a, { clasp: c.trim }); pouch(K, c.dark, 158, { w: 0.1, h: 0.075, clasp: c.trim }); }) },
    {
        id: 'tassets', label: 'Tassets', colors: { primary: '#a8acb4', trim: '#5a3520' },
        build: build((K, c) => {   // a sword belt, and over each thigh three curved lames hanging from it, edged in its leather
            for (const s of [1, -1]) for (let i = 2; i >= 0; i--) {
                const a0 = s * 12, a1 = s * 78, y0 = Y - 0.018 - i * 0.052, h = 0.064, X = (u, v, d = 0) => { const a = a0 + (a1 - a0) * u, y = y0 - h * v; return K.on(a, y, 0.02 + 0.006 * v + d - 0.006 * Math.pow(2 * u - 1, 2)); };
                K.sheet((p, q) => X(p / 7, q / 2), 7, 2, c.primary, { on: 'spine' }); K.sheet((p, q) => X(p / 7, 1 - q * 0.14, 0.002), 7, 1, c.trim, { kind: 'leather', on: 'spine' }); K.sheet((p, q) => X(p / 7, 1, q ? -0.014 : 0), 7, 1, c.primary, { on: 'spine', shade: () => 0.6 });
            }
            K.girdle(Y, 0.022, c.trim, { out: 0.02 }); buckle(K, c.primary, 0.046, 0.05);
        }),
    },
    {
        id: 'potion_belt', label: 'Potion belt', colors: { primary: '#4a3020', trim: '#a8acb4', dark: '#2a1a10' },
        build: build((K, c) => {   // loops of glass vials round the front, a pouch behind
            K.girdle(Y, 0.022, c.primary); buckle(K, c.trim, 0.044, 0.048);
            ['#3ab06a', '#c0402a', '#4a7ae8', '#d8b03a', '#9a4ad8'].forEach((col, i) => { const a = [-66, -46, -26, 26, 46][i], p = K.belt(a, 0.014); K.box([p[0], p[1] - 0.012, p[2]], a, [0.03, 0.066, 0.03], col, { kind: 'gold', e: 0.8 }); K.box([p[0], p[1] + 0.028, p[2]], a, [0.016, 0.024, 0.016], '#8a6a44', { e: 0.8, seg: 6, rows: 4 }); K.box([p[0], p[1] - 0.004, p[2]], a, [0.036, 0.014, 0.036], c.dark, { e: 0.8 }); });
            pouch(K, c.dark, 170, { w: 0.11, h: 0.085, d: 0.052 });
        }),
    },
    { id: 'none', label: 'None', build() {} },
];
