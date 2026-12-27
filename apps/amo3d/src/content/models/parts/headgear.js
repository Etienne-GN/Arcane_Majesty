// Headgear: hoods, hats, helmets. Redrawn 2026-12-27 on hatKit.js: shells that follow the skull, real openings, turned edges.
import { kit, smooth, at, deg } from './hatKit.js';

const abs = Math.abs;
// the close helm: 14–18 mm off a bare head all round
const HELM = { top: 0.288, y0: 0.165, w: 0.109, f: 0.137, b: 0.124, n: 2.1, low: [[0.12, 0.112, 0.142, 0.126], [0.07, 0.112, 0.147, 0.122], [0.02, 0.107, 0.142, 0.112], [-0.03, 0.103, 0.132, 0.108]] };
const MAILN = { top: 0.3, y0: 0.17, w: 0.107, f: 0.132, b: 0.121, low: [[0.12, 0.11, 0.13, 0.123], [0.05, 0.106, 0.128, 0.118], [0.015, 0.1, 0.12, 0.11], [-0.015, 0.09, 0.098, 0.106], [-0.06, 0.096, 0.09, 0.112]] };
// mail hanging from a helm: under the chin and round the nape, then a mantle over the shoulders
function aventail(K, c, { r = 0.17, chin = -0.002, side = 0.075, open = 46 } = {}) {
    const top = a => chin + (side - chin) * smooth(open - 6, open + 10, abs(a)), M = K.mail(c);
    K.sheet((i, j) => { const a = -180 + 15 * i, y = top(a) + (-0.06 - top(a)) * j / 9; return at(MAILN, deg(a), y); }, 24, 9, c, { kind: 'mail', ...M });
    K.sheet((i, j) => { const a = -180 + 15 * i; return at(MAILN, deg(a), top(a), -0.007 * j); }, 24, 1, c, { kind: 'mail', shade: () => 0.6 });
    K.mantle(c, { r, neck: 0.08, rise: 0.03, ...M });
}
const spikes = (K, c, P, y, n, h, out, kind = 'gold') => {   // a crown's band: its top edge rising in points
    const seg = n * 4, X = (i, j) => { const a = i / seg * 360, t = 1 - abs((i % 4) / 2 - 1), top = 0.012 + h * Math.pow(t, 1.4) * (Math.floor(i / 4 + 0.5) % 2 ? 0.72 : 1); const p = P(a, y); return [p[0] * (1 + out + 0.05 * j * t), y - 0.017 + (0.017 + top) * j / 2, p[2] * (1 + out + 0.05 * j * t)]; };
    const G = K.sheet((i, j) => X(i % seg, j), seg, 2, c, { kind }); K.sheet((i, j) => { const p = X(i % seg, 2 - j); return [p[0] * 0.965, p[1], p[2] * 0.965]; }, seg, 2, c, { kind, shade: () => 0.7 });
    K.sheet((i, j) => { const p = G[i][2]; return j ? [p[0] * 0.965, p[1], p[2] * 0.965] : p; }, seg, 1, c, { kind });
    K.cord(G.slice(0, seg).map(g => g[0]), 0.005, c, { kind, closed: true, seg: 4 }); return G;
};
const HOOD = [[0.124, 0.092, 0.088, 0.118, 0.105], [0.09, 0.098, 0.107, 0.152, 0.122], [0.025, 0.104, 0.12, 0.176, 0.145], [-0.035, 0.108, 0.124, 0.178, 0.15], [-0.09, 0.108, 0.108, 0.155, 0.145], [-0.13, 0.102, 0.078, 0.112, 0.115], [-0.155, 0.094, 0.044, 0.066, 0.07], [-0.175, 0.078, 0.004, 0.005, 0.005]];
const COIF = [[0.122, 0.09, 0.084, 0.106, 0.094], [0.085, 0.096, 0.1, 0.146, 0.108], [0.03, 0.102, 0.108, 0.166, 0.125], [-0.03, 0.106, 0.109, 0.168, 0.135], [-0.08, 0.108, 0.094, 0.143, 0.135], [-0.112, 0.108, 0.06, 0.094, 0.1], [-0.126, 0.106, 0.004, 0.005, 0.005]];

function greatHelm(K, { steel, trim, P, cross = true, rivets = true }) {   // a barrel helm: the brow plate, the slit you see the eyes through, the face plate
    K.shell(P, steel, { bottom: a => (abs(a) < 64 ? 0.146 : -0.035), cuts: [-64, 64], seg: 26, rows: 8, rim: { r: 0.0045 } });
    K.plate(P, steel, { a0: -66, a1: 66, y0: a => -0.04 - 0.012 * (1 - abs(a) / 66), y1: 0.115, out: a => 0.005 + 0.008 * (1 - abs(a) / 66), nu: 12, nv: 5 });
    if (cross) { K.plate(P, trim, { a0: -5, a1: 5, y0: -0.035, y1: 0.225, out: (a, y) => (y < 0.146 ? 0.0175 : 0.006), nu: 2, nv: 8, kind: 'gold' }); for (const s of [1, -1]) for (const [y0, y1, o] of [[0.146, 0.158, 0.007], [0.103, 0.115, 0.0155]]) K.plate(P, trim, { a0: s > 0 ? 5 : -60, a1: s > 0 ? 60 : -5, y0, y1, out: a => o - 0.007 * (y0 < 0.13 ? abs(a) / 62 : 0), nu: 6, nv: 1, kind: 'gold' }); }
    if (rivets) for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const a = s * (18 + (i % 3) * 10), y = 0.07 - Math.floor(i / 3) * 0.028; K.plate(P, '#0b0b0d', { a0: a - 1.6, a1: a + 1.6, y0: y - 0.007, y1: y + 0.007, out: 0.0145 - 0.008 * abs(a) / 66, nu: 1, nv: 1, edge: 0 }); }
}
const BARREL = { top: 0.302, y0: 0.215, w: 0.115, f: 0.143, b: 0.13, n: 3.6, low: [[0.14, 0.119, 0.148, 0.134], [0.06, 0.119, 0.15, 0.13], [0.0, 0.114, 0.146, 0.122], [-0.05, 0.112, 0.14, 0.12]] };

const DEFS = [
    ['hood', 'Hood', { primary: '#241c4a' }, (K, c) => { K.hood(HOOD, c.primary); K.mantle(c.primary, { r: 0.165, kind: 'cloth', rise: 0.045, neck: 0.085 }); }],
    ['wide_hat', 'Wide-brim hat', { primary: '#3a2a1a', trim: '#d4a84a' }, (K, c) => {   // a felt hat: a dented crown, a brim dipping before and behind
        const P = { top: 0.375, y0: 0.2, w: 0.121, f: 0.133, b: 0.146, n: 4.2, lean: -0.012 };
        K.shell(P, c.primary, { bottom: () => 0.2, kind: 'cloth', lip: 0, rows: 9, warp: (p, a, y) => { const t = smooth(0.29, 0.375, y); return [p[0] * (1 - 0.18 * t), p[1] - 0.034 * t * Math.exp(-((p[0] / 0.034) ** 2)), p[2] * (1 - 0.1 * t)]; } });
        K.brim(P, c.primary, { y: 0.204, w: 0.255, f: 0.262, b: 0.262, yOut: a => 0.199 + 0.034 * Math.sin(deg(a)) ** 2 - 0.016 * Math.cos(deg(a)) ** 2 + 0.005 * Math.sin(deg(a * 3 + 40)), thick: 0.009 });
        K.sheet((i, j) => at(P, deg(-180 + i * 15), 0.205 + 0.026 * j, 0.003 + (j === 1 ? 0.001 : 0)), 24, 1, c.trim, { kind: 'leather' }); K.cord(Array.from({ length: 24 }, (_, i) => at(P, deg(i * 15), 0.232, 0.003)), 0.003, c.trim, { closed: true, seg: 4, kind: 'leather' });
    }],
    ['wizard_hat', 'Wizard hat', { primary: '#2a2350', trim: '#ffcf6a' }, (K, c, ctx) => {   // a tall soft cone, crumpled, its tip fallen back
        const P = { top: 0.64, y0: 0.2, w: 0.124, f: 0.136, b: 0.15, n: 1.15 };
        const bend = (p, a, y) => { const t = Math.max(0, (y - 0.3) / 0.34), k = 1 + 0.07 * Math.sin(y * 62 + Math.sin(deg(a)) * 1.6) * smooth(0.24, 0.32, y); return [p[0] * k + 0.05 * t * t, p[1] - 0.12 * t * t, p[2] * k - 0.03 * t - 0.16 * t * t]; };
        K.shell(P, c.primary, { bottom: () => 0.2, kind: 'cloth', lip: 0, rows: 16, seg: 18, warp: bend });
        K.brim(P, c.primary, { y: 0.204, w: 0.285, f: 0.262, b: 0.29, yOut: a => 0.186 + 0.02 * Math.sin(deg(a * 3 + 60)) + 0.022 * Math.sin(deg(a)) ** 2, thick: 0.009, seg: 30 });
        const band = ctx.darker(c.primary, 0.5); K.sheet((i, j) => bend(at(P, deg(-180 + i * 15), 0.206 + 0.034 * j, 0.004), 0, 0.206), 24, 1, band, { kind: 'leather' });
        for (const s of [0.205, 0.241]) K.cord(Array.from({ length: 24 }, (_, i) => at(P, deg(i * 15), s, 0.004)), 0.0032, c.trim, { closed: true, seg: 4, kind: 'gold' });
        const star = ctx.mat(0xffe6a0, { emissive: c.trim, emissiveIntensity: 1.6, roughness: 0.4 });
        for (const [a, y] of [[14, 0.3], [-52, 0.35], [70, 0.38], [-128, 0.31], [150, 0.36], [-12, 0.42]]) { const p = bend(at(P, deg(a), y, 0.004), a, y); ctx.add(ctx.head, starGeo(ctx, a), star, ...p); }
    }],
    ['helmet', 'Helmet', { primary: '#9aa0a8', trim: '#6a7078' }, (K, c) => {   // a soldier's open helm: a brow band, a nasal, cheek plates, a neck guard
        K.shell(HELM, c.primary, { bottom: a => (abs(a) < 47 ? 0.172 : abs(a) < 80 ? 0.018 + 0.03 * smooth(62, 80, abs(a)) : 0.048 - 0.035 * smooth(95, 140, abs(a))), cuts: [-47, 47], rim: { c: c.trim, r: 0.006 } });
        K.plate(HELM, c.trim, { a0: -47, a1: 47, y0: 0.17, y1: 0.194, out: 0.006, nu: 8, nv: 1 }); K.plate(HELM, c.trim, { a0: -5.5, a1: 5.5, y0: a => 0.078 + abs(a) * 0.001, y1: 0.19, out: 0.009, nu: 2, nv: 4 });
        for (const s of [0, 180]) K.rib(HELM, s, 0.19, 0.288, 0.009, 0.009, c.trim);
    }],
    ['circlet', 'Circlet', { primary: '#e8c878', trim: '#7ff5e6' }, (K, c, ctx) => {   // a thin gold band laid on the hair, dipping to a gem on the brow
        const y = a => 0.206 - 0.016 * Math.exp(-((a / 26) ** 2)); K.cord(K.ring(y, 0.004, { seg: 32 }).slice(0, -1), 0.0058, c.primary, { closed: true, kind: 'gold', seg: 5, flat: 0.7 });
        for (const s of [1, -1]) K.cord([[0, 0.012], [7, 0.02], [14, 0.012], [20, 0.002]].map(([a, d]) => { const q = K.ring(y(a) + d, 0.005, { from: s * a, to: s * a + 0.01, seg: 1 })[0]; return q; }), 0.003, c.primary, { kind: 'gold', seg: 4 });
        gem(K, ctx, c, K.ring(0.19, 0.011, { from: 0, to: 0.01, seg: 1 })[0], 0.0125, 0.9);
    }],
    ['crown', 'Crown', { primary: '#e8c050', trim: '#c8203a' }, (K, c, ctx) => {
        const y = 0.222, R = K.ring(y, 0.006, { from: 0, to: 360, seg: 40 }), P = a => R[Math.round(a / 9) % 40]; spikes(K, c.primary, P, y, 10, 0.055, 0.01);
        K.cord(R.slice(0, -1).map(p => [p[0] * 1.02, y + 0.008, p[2] * 1.02]), 0.003, c.primary, { closed: true, kind: 'gold', seg: 4 });
        for (let i = 0; i < 5; i++) { const p = P(i * 72); gem(K, ctx, c, [p[0] * 1.03, y - 0.004, p[2] * 1.03], i ? 0.009 : 0.013, 0.5); }
    }],
    ['coif', 'Mail coif', { primary: '#8a8e96' }, (K, c) => { K.hood(COIF, c.primary, { ...K.mail(c.primary), kind: 'mail', roll: 0.0055, fold: 0.0015, side: 0.85 }); K.mantle(c.primary, { r: 0.205, neck: 0.075, rise: 0.05, rim: 0.005, ...K.mail(c.primary) }); }],
    ['great_helm', 'Great helm', { primary: '#a8acb4', trim: '#d4a84a' }, (K, c) => greatHelm(K, { steel: c.primary, trim: c.trim, P: BARREL })],
    ['feathered_cap', 'Feathered cap', { primary: '#2a5a3a', trim: '#e8e0d0' }, (K, c, ctx) => {   // a hunter's cap: a low crown, a beak before, the brim turned up, a long feather
        const P = { top: 0.325, y0: 0.2, w: 0.121, f: 0.134, b: 0.147, n: 2.5, lean: -0.02 };
        K.shell(P, c.primary, { bottom: () => 0.2, kind: 'cloth', lip: 0, rows: 7, warp: (p, a, y) => [p[0], p[1] - 0.012 * smooth(0.27, 0.325, y) * Math.exp(-((p[0] / 0.04) ** 2)), p[2]] });
        K.brim(P, c.primary, { y: 0.203, w: 0.152, f: 0.235, b: 0.182, yOut: a => 0.246 - 0.052 * smooth(70, 12, abs(a)) + 0.012 * smooth(120, 180, abs(a)), thick: 0.008, edge: ctx.darker(c.primary, 0.75) });
        const q = [[-0.123, 0.225, 0.03], [-0.142, 0.285, -0.01], [-0.15, 0.335, -0.07], [-0.148, 0.365, -0.14], [-0.138, 0.372, -0.21], [-0.124, 0.352, -0.268]], w = [0.004, 0.017, 0.024, 0.025, 0.018, 0.002];
        for (const s of [1, -1]) K.sheet((i, j) => { const p = q[i], W = w[i] * j; return [p[0] - s * W * 0.35, p[1] + s * W * 0.95, p[2] - W * 0.5]; }, 5, 1, c.trim, { kind: 'cloth', shade: i => (i % 2 ? 0.92 : 1) }); K.cord(q, 0.0022, ctx.darker(c.trim, 0.8), { kind: 'cloth', seg: 4 });
    }],
    ['kettle_hat', 'Kettle hat', { primary: '#8a8e96', trim: '#5a3520' }, (K, c) => {   // the watchman's iron hat: a keeled bowl, a broad sloping brim, a chin strap
        const P = { ...HELM, top: 0.3, y0: 0.178, w: 0.114, f: 0.14, b: 0.128, n: 2 }; K.shell(P, c.primary, { bottom: () => 0.178, lip: 0 });
        K.brim(P, c.primary, { y: 0.18, w: 0.19, f: 0.218, b: 0.205, yOut: () => 0.142, kind: 'steel', thick: 0.006, sag: 0.85, edge: c.primary }); K.cord(Array.from({ length: 24 }, (_, i) => at(P, deg(i * 15), 0.184, 0.002)), 0.005, c.primary, { closed: true, seg: 4 });
        for (const s of [0, 180]) K.rib(P, s, 0.19, 0.3, 0.007, 0.007, c.primary); K.strap(c.trim, { y: 0.16 });
    }],
    ['veil', 'Veil', { primary: '#e8e2d4', trim: '#d4a84a' }, (K, c) => {   // a light veil from the hairline, falling behind to the shoulders, a thin band over it
        const P = { top: 0.279, y0: 0.19, w: 0.1, f: 0.117, b: 0.119, n: 2.1, low: [[0.12, 0.111, 0.12, 0.126], [0.04, 0.114, 0.11, 0.128], [-0.03, 0.128, 0.1, 0.142], [-0.18, 0.178, 0.1, 0.178]] };
        K.shell(P, c.primary, { bottom: a => (abs(a) < 54 ? 0.212 : abs(a) < 100 ? -0.008 - 0.02 * smooth(56, 100, abs(a)) : -0.028 - 0.15 * smooth(100, 135, abs(a))), cuts: [-54, 54], seg: 32, rows: 11, kind: 'cloth', lip: 0.004, warp: (p, a, y) => { const k = 1 + 0.045 * Math.sin(deg(a * 11)) * smooth(0.14, -0.12, y); return [p[0] * k, p[1], p[2] * k]; } });
        K.cord(Array.from({ length: 28 }, (_, i) => at(P, deg(i / 28 * 360), 0.222 - 0.006 * Math.cos(i / 28 * Math.PI * 2), 0.003)), 0.0048, c.trim, { closed: true, kind: 'gold', seg: 4 });
    }],
    ['goggles', 'Goggles', { primary: '#3e2416', trim: '#b08a4a', glass: '#7ac8c0' }, (K, c, ctx) => {   // pushed up on the brow, the strap round the hair
        K.cord(K.ring(a => 0.2 + 0.012 * Math.cos(deg(a)), 0.003, { seg: 28 }).slice(0, -1), 0.011, c.primary, { closed: true, kind: 'leather', seg: 6, flat: 0.32 });
        const glass = ctx.mat(c.glass, { emissive: c.glass, emissiveIntensity: 0.25, roughness: 0.1, metalness: 0.3, flatShading: false });
        for (const s of [1, -1]) { const a = s * 21, q = K.ring(0.214, 0.006, { from: a, to: a + 0.01, seg: 1 })[0], n = norm([Math.sin(deg(a)) * 0.8, 0.42, 1]), p = k => [q[0] + n[0] * k, q[1] + n[1] * k, q[2] + n[2] * k];
            K.cord([p(-0.006), p(0.004), p(0.016), p(0.022)], [0.031, 0.033, 0.03, 0.03], c.trim, { kind: 'gold', seg: 10, from: [0, 9, 0] }); K.cord([p(0.0205), p(0.0225), p(0.024)], [0.031, 0.031, 0.0255], c.primary, { kind: 'leather', seg: 10, from: [0, 9, 0] });
            const g = lens(ctx, 0.0265, n); ctx.add(ctx.head, g, glass, ...p(0.0225)); }
        const m = K.ring(0.216, 0.012, { from: -7, to: 7, seg: 2 }); K.cord(m, 0.005, c.trim, { kind: 'gold', seg: 5 });
    }],
    ['cowl', 'Cowl and mask', { primary: '#2a2438', trim: '#1a1622' }, (K, c) => {   // a deep hood, a cloth mask over the nose and mouth
        K.hood(HOOD.map(([z, m, w, u, l], i) => [z + (i < 2 ? 0.022 : 0), m, w * 1.02, u * 1.02, l]), c.primary, { lining: 0.35 }); K.mantle(c.primary, { r: 0.18, kind: 'cloth', rise: 0.045, neck: 0.085 });
        const M = { top: 0.2, y0: 0.12, w: 0.1, f: 0.1335, b: 0.11, low: [[0.085, 0.1, 0.147, 0.11], [0.05, 0.097, 0.13, 0.11], [0.015, 0.09, 0.122, 0.11], [-0.03, 0.075, 0.09, 0.11]] };
        K.plate(M, c.trim, { a0: -86, a1: 86, y0: -0.03, y1: a => 0.112 - 0.014 * smooth(0, 30, abs(a)), out: a => 0.0015 * Math.sin(deg(a * 6)) - 0.004 * smooth(6, 26, abs(a)), nu: 16, nv: 5, kind: 'cloth' });
    }],
    ['leather_cap', 'Leather cap', { primary: '#5a3a22', trim: '#3e2416' }, (K, c) => {   // boiled leather in panels, ear flaps, a strap
        const P = { ...HELM, top: 0.281, w: 0.105, f: 0.131, b: 0.119, low: [[0.12, 0.107, 0.134, 0.119], [0.04, 0.103, 0.13, 0.112]] };
        K.shell(P, c.primary, { bottom: a => (abs(a) < 58 ? 0.176 : 0.176 - 0.115 * smooth(58, 78, abs(a)) * smooth(142, 112, abs(a)) - 0.05 * smooth(112, 150, abs(a))), kind: 'leather', rim: { c: c.trim, r: 0.0045 }, seg: 30 });
        for (const a of [0, 60, 120, 180, -120, -60]) K.rib(P, a, 0.18, 0.281, 0.0045, 0.004, c.trim, { kind: 'leather' }); K.ball([0, 0.282, 0], 0.011, c.trim, { kind: 'leather', sy: 0.55 });
        K.strap(c.trim, { y: 0.08 });
    }],
    ['fur_hat', 'Fur hat', { primary: '#6a5a48', trim: '#3e2a1a' }, (K, c) => {   // a felt crown in a thick ragged roll of fur
        const P = { top: 0.345, y0: 0.2, w: 0.112, f: 0.13, b: 0.122, n: 2.6 }, N = 30; K.shell(P, c.trim, { bottom: () => 0.2, kind: 'cloth', lip: 0, rows: 7, seg: 20 });
        const rnd = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return s - Math.floor(s); };
        K.sheet((i, j) => { const I = i % N, J = j % 7, t = J / 7 * Math.PI * 2, r = 0.034 * (0.8 + 0.42 * rnd(I, J)), a = deg(I / N * 360 + (rnd(J, I) - 0.5) * 6), p = at(P, a, 0.2, 0.008 + Math.cos(t) * r); return [p[0], 0.197 + Math.sin(t) * r * 1.12 + 0.01 * abs(Math.cos(a)), p[2]]; }, N, 7, c.primary, { kind: 'cloth', shade: (i, j) => 0.82 + 0.34 * rnd(i + 5, j) });
    }],
    ['ranger_hood', 'Ranger’s hood', { primary: '#3a4a2a', trim: '#2a2a1e' }, (K, c) => {   // a hood with a long tail, a short dagged cape
        K.hood([...HOOD.slice(0, -2), [-0.165, 0.09, 0.05, 0.07, 0.072], [-0.205, 0.066, 0.026, 0.032, 0.034], [-0.235, 0.03, 0.004, 0.005, 0.005]], c.primary);
        K.mantle(c.primary, { r: a => 0.235 + 0.02 * abs(Math.cos(deg(a))), rows: 7, seg: 28, kind: 'cloth', rise: 0.045, neck: 0.085, cut: i => (i % 2 ? 0.028 : 0) });
        K.ball([0, -0.028, 0.098], 0.012, c.trim, { kind: 'leather', sz: 0.5 });
    }],
    ['nasal_helm', 'Nasal helm', { primary: '#8a8e96', trim: '#5a3520', mail: '#7a7f88' }, (K, c) => {   // a cone of steel, a bar down the nose, mail behind
        const P = { ...HELM, top: 0.338, n: 1.5 }; K.shell(P, c.primary, { bottom: () => 0.168, rows: 8 });
        K.sheet((i, j) => at(P, deg(-180 + i * 15), 0.166 + [0, 0.002, 0.02, 0.022][j], [0, 0.006, 0.006, 0][j]), 24, 3, c.trim, { kind: 'leather' }); for (let i = 0; i < 12; i++) K.ball(at(P, deg(i * 30 + 15), 0.177, 0.007), 0.0042, c.primary, { kind: 'steel' });
        K.plate(P, c.primary, { a0: -5.5, a1: 5.5, y0: 0.074, y1: 0.2, out: (a, y) => 0.009 - 0.0004 * abs(a) * abs(a) / 6, nu: 2, nv: 4 }); aventail(K, c.mail ?? c.primary, { side: 0.166, open: 52 });
    }],
    ['spangenhelm', 'Spangenhelm', { primary: '#8a8e96', trim: '#c8a24a', mail: '#7a7f88' }, (K, c) => {   // plates joined by gilt bands, spectacles round the eyes, mail
        const P = { ...HELM, top: 0.318, n: 1.8 }; K.shell(P, c.primary, { bottom: () => 0.168, rows: 8 }); for (let i = 0; i < 6; i++) K.rib(P, i * 60, 0.18, 0.318, 0.0085, 0.005, c.trim, { kind: 'gold' });
        K.sheet((i, j) => at(P, deg(-180 + i * 15), 0.166 + [0, 0.002, 0.022, 0.024][j], [0, 0.006, 0.006, 0][j]), 24, 3, c.trim, { kind: 'gold' }); K.ball([0, 0.322, 0], 0.012, c.trim, { sy: 1.3 });
        K.plate(P, c.trim, { a0: -5, a1: 5, y0: 0.08, y1: 0.18, out: 0.009, nu: 2, nv: 3, kind: 'gold' });
        for (const s of [1, -1]) K.cord(Array.from({ length: 9 }, (_, i) => { const t = i / 8 * Math.PI, a = s * (24 - 20 * Math.cos(t)); return at(P, deg(a), 0.166 - 0.062 * Math.sin(t), 0.004); }), 0.0055, c.trim, { kind: 'gold', seg: 5 });
        aventail(K, c.mail ?? c.primary, { side: 0.166, open: 54 });
    }],
    ['coif_circlet', 'Coif and circlet', { primary: '#8a8e96', trim: '#d4a84a' }, (K, c, ctx) => {
        DEFS.find(d => d[0] === 'coif')[3](K, c, ctx); const p = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, q = Math.cos(a); p.push([Math.sin(a) * 0.107, 0.212 - 0.004 * q, q > 0 ? q * 0.118 : q * 0.121 - 0.002]); } K.cord(p, 0.0085, c.trim, { closed: true, kind: 'gold', seg: 5, flat: 0.6 });
        gem(K, ctx, { trim: '#c8203a' }, [0, 0.208, 0.126], 0.01, 0.5);
    }],
    ['sallet', 'Sallet', { primary: '#a9afb8', trim: '#5c616a' }, (K, c) => {   // a smooth bowl sweeping back into a tail, a slit over the visor, the chin bare
        const P = { ...HELM, top: 0.294, low: [[0.13, 0.112, 0.143, 0.132], [0.08, 0.116, 0.148, 0.152], [0.035, 0.12, 0.148, 0.2]] };
        K.shell(P, c.primary, { bottom: a => (abs(a) < 66 ? 0.146 : 0.07 - 0.04 * smooth(80, 160, abs(a))), cuts: [-66, 66], rows: 9, rim: { r: 0.005 } });
        K.plate(P, c.primary, { a0: -72, a1: 72, y0: a => 0.052 + 0.02 * smooth(30, 72, abs(a)), y1: 0.116, out: a => 0.005 + 0.014 * Math.exp(-((a / 20) ** 2)), nu: 14, nv: 4 }); for (const s of [0, 180]) K.rib(P, s, 0.19, 0.294, 0.007, 0.008, c.primary);
        for (const s of [1, -1]) K.ball(at(P, deg(s * 74), 0.125, 0.006), 0.011, c.trim, { kind: 'steel' });
    }],
    ['barbute', 'Barbute', { primary: '#a9afb8', trim: '#5c616a' }, (K, c) => {   // down to the jaw in one piece, a T opening for the eyes and mouth
        const P = { ...HELM, top: 0.3, n: 1.9 }, r = { c: c.trim, r: 0.005 }; K.shell(P, c.primary, { bottom: a => (abs(a) < 45 ? 0.15 : -0.03), cuts: [-45, 45], rows: 9, rim: r });
        for (const s of [1, -1]) { const e = s > 0 ? [10, 46] : [-46, -10]; K.plate(P, c.primary, { a0: e[0], a1: e[1], y0: -0.03, y1: a => 0.112 + 0.006 * smooth(46, 20, abs(a)), out: 0.001, nu: 5, nv: 5, edge: 0.009 }); const L = []; for (let j = 0; j <= 5; j++) L.push(at(P, deg(s * 10), -0.03 + 0.1475 * j / 5, 0.002)); for (let j = 1; j <= 5; j++) L.push(at(P, deg(s * (10 + 35 * j / 5)), 0.1175 - 0.0055 * j / 5, 0.002)); K.cord(L, 0.005, c.trim, { seg: 4 }); }
        for (const s of [0, 180]) K.rib(P, s, 0.17, 0.3, 0.006, 0.009, c.primary);
    }],
    ['morion', 'Morion', { primary: '#a9afb8', trim: '#c9a24a' }, (K, c) => {   // a tall comb, the brim swept up to points before and behind
        const P = { ...HELM, top: 0.305, y0: 0.18, w: 0.112, f: 0.138, b: 0.128, n: 2 }; K.shell(P, c.primary, { bottom: () => 0.18, lip: 0 });
        const X = (i, j) => { const t = -1 + i / 8, z = t * 0.125, h = 0.05 * Math.pow(Math.max(0, 1 - t * t), 0.7), base = 0.18 + 0.123 * Math.sqrt(Math.max(0, 1 - (t * 0.93) ** 2)), k = [0, 0.85, 1, 0.85, 0][j]; return [[0.011, 0.005, 0, -0.005, -0.011][j], base - 0.006 + h * k, z * (1 + 0.1 * k * abs(t)) + 0.004]; };
        K.sheet(X, 16, 4, c.primary); K.cord(Array.from({ length: 17 }, (_, i) => X(i, 2)), 0.0036, c.trim, { kind: 'gold', seg: 4 });
        K.brim(P, c.primary, { y: 0.182, w: 0.158, f: 0.24, b: 0.23, yOut: a => 0.142 + 0.085 * Math.pow(abs(Math.cos(deg(a))), 5), kind: 'steel', thick: 0.006, sag: 0.7, edge: c.trim, seg: 32 }); K.cord(Array.from({ length: 24 }, (_, i) => at(P, deg(i * 15), 0.187, 0.002)), 0.005, c.trim, { closed: true, seg: 4, kind: 'gold' }); K.strap('#4a3020', { y: 0.16 });
    }],
    ['bascinet', 'Open bascinet', { primary: '#a9afb8', trim: '#5c616a', mail: '#7a7f88' }, (K, c) => bascinet(K, c, 0.176)],
    ['visored_bascinet', 'Visored bascinet', { primary: '#a8acb4', trim: '#d4a84a', mail: '#727982' }, (K, c) => {   // the hound's snout: you see the eyes through the slit
        bascinet(K, c, 0.148); const s = (a, y) => 0.006 + 0.095 * Math.pow(Math.max(0, 1 - abs(a) / 58), 1.7) * smooth(0.13, 0.075, y) * smooth(-0.05, 0.05, y);
        K.plate(HELM, c.primary, { a0: -70, a1: 70, y0: a => -0.03 + 0.03 * smooth(20, 70, abs(a)), y1: 0.117, out: s, nu: 18, nv: 8 }); K.plate(HELM, c.primary, { a0: -72, a1: 72, y0: 0.144, y1: a => 0.176 - 0.02 * smooth(30, 72, abs(a)), out: a => 0.007 + 0.006 * Math.exp(-((a / 16) ** 2)), nu: 12, nv: 2 });
        for (const q of [1, -1]) { for (let i = 0; i < 6; i++) { const a = q * (13 + (i % 3) * 7), y = 0.072 - Math.floor(i / 3) * 0.026; K.plate(HELM, '#0b0b0d', { a0: a - 1.5, a1: a + 1.5, y0: y - 0.006, y1: y + 0.006, out: (x, z) => s(x, z) + 0.0015, nu: 1, nv: 1, edge: 0 }); } K.ball(at(HELM, deg(q * 76), 0.142, 0.009), 0.0135, c.trim); }
    }],
    ['armet', 'Armet', { primary: '#b8bcc4', trim: '#d4a84a' }, (K, c) => {   // closed and close to the head: a comb, a pointed visor, a gilt collar
        const P = { ...HELM, low: [[0.12, 0.113, 0.143, 0.128], [0.06, 0.11, 0.146, 0.118], [0.01, 0.1, 0.13, 0.1], [-0.02, 0.1, 0.122, 0.102], [-0.045, 0.115, 0.13, 0.118]] }, o = (a, y) => 0.005 + 0.034 * Math.pow(Math.max(0, 1 - abs(a) / 62), 1.5) * smooth(0.13, 0.095, y) * smooth(-0.02, 0.07, y);
        K.shell(P, c.primary, { bottom: a => (abs(a) < 64 ? 0.146 : -0.045), cuts: [-64, 64], rows: 10 }); K.plate(P, c.primary, { a0: -72, a1: 72, y0: -0.045, y1: a => 0.119, out: o, nu: 16, nv: 9 });
        K.plate(P, c.primary, { a0: -74, a1: 74, y0: 0.143, y1: a => 0.182 - 0.02 * smooth(30, 74, abs(a)), out: 0.006, nu: 12, nv: 2 }); K.cord(Array.from({ length: 28 }, (_, i) => at(P, deg(i / 28 * 360), -0.045, abs(i / 28 * 360 - 180) > 110 ? 0.005 : 0.001)), 0.0075, c.trim, { closed: true, kind: 'gold', seg: 5 });
        const X = (i, j) => { const t = -1 + i / 6, y = P.y0 + 0.123 * Math.sqrt(Math.max(0, 1 - (t * 0.92) ** 2)), k = [0, 1, 1, 0][j]; return [[0.009, 0.003, -0.003, -0.009][j], y - 0.004 + 0.022 * k * (1 - t * t), t * 0.128]; }; K.sheet(X, 12, 3, c.primary);
        for (const s of [1, -1]) K.ball(at(P, deg(s * 78), 0.14, 0.007), 0.014, c.trim); K.cord(Array.from({ length: 9 }, (_, i) => at(P, deg(-68 + i * 17), 0.119, o(-68 + i * 17, 0.119) + 0.001)), 0.0035, c.trim, { kind: 'gold', seg: 4 });
    }],
    ['horned_helm', 'Horned helm', { primary: '#5a5e66', trim: '#e0d6bc' }, (K, c, ctx) => {   // a dark round-topped barrel, two bull's horns out of steel sockets
        greatHelm(K, { steel: c.primary, trim: ctx.darker(c.primary, 0.7), P: { ...BARREL, n: 2.5, top: 0.31 } });
        for (const s of [1, -1]) { const q = [[0.1, 0.212, 0], [0.145, 0.222, 0.004], [0.188, 0.244, 0.012], [0.218, 0.284, 0.022], [0.228, 0.332, 0.032], [0.215, 0.378, 0.044]].map(([x, y, z]) => [s * x, y, z]); K.cord(q, [0.034, 0.031, 0.026, 0.02, 0.012, 0.002], c.trim, { kind: 'leather', seg: 8, from: [0, 0.4, 0] }); K.cord(q.slice(0, 2), [0.043, 0.036], c.primary, { seg: 8, from: [0, 0.4, 0] }); }
    }],
    ['crowned_helm', 'Crowned helm', { primary: '#b8bcc4', trim: '#e8c050' }, (K, c, ctx) => {
        greatHelm(K, { steel: c.primary, trim: c.trim, P: BARREL }); const P = a => at(BARREL, deg(a), 0.236); spikes(K, c.trim, P, 0.236, 10, 0.058, 0.05);
        for (let i = 0; i < 5; i++) { const p = P(i * 72); gem(K, ctx, { trim: '#c8203a' }, [p[0] * 1.09, 0.235, p[2] * 1.09], 0.009, 0.5); }
    }],
];
function bascinet(K, c, brow) {   // a pointed bowl set back, the face framed down to the jaw, mail hung from its edge
    const P = { ...HELM, top: 0.336, n: 1.62, lean: -0.035 }; K.shell(P, c.primary, { bottom: a => (abs(a) < 50 ? brow : 0.03 - 0.012 * smooth(100, 150, abs(a))), cuts: [-50, 50], rows: 10, rim: { c: c.trim, r: 0.0055 } });
    aventail(K, c.mail ?? c.primary, { side: 0.05, open: 52, r: 0.185 });
}
import * as THREE from 'three';
const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const lens = (ctx, r, n) => new THREE.SphereGeometry(r, 10, 3, 0, Math.PI * 2, 0, 0.6).scale(1.7, 1, 1.7).translate(0, -r * 0.9, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n)));
const starGeo = (ctx, a) => new THREE.OctahedronGeometry(0.011, 0).scale(1, 1.3, 0.45).rotateY(deg(a));
const gem = (K, ctx, c, p, r, glow) => { ctx.add(ctx.head, new THREE.OctahedronGeometry(r, 0).scale(1, 1.35, 0.7), ctx.mat(c.trim, { emissive: c.trim, emissiveIntensity: glow, metalness: 0.3 }), ...p); };

export const HEADGEAR = [
    ...DEFS.map(([id, label, colors, draw]) => ({ id, label, colors, build(ctx) { const K = kit(ctx); draw(K, ctx.colors, ctx); K.done(); } })),
    { id: 'none', label: 'None', build() {} },
];
