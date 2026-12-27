// Shoulder wear.
import * as THREE from 'three';
import { kit } from './hatKit.js';

// (0.66 Armoury I4) a pauldron on each worn side, on the upper arm so it rides the arm as it lifts: a domed cap, lames
// under it, and what sets the model apart — a rim, a ridge, flutes, spikes, engraving, a wing, scales, studs, fur.
function sides(ctx, both) { return [['L', 1], ['R', -1]].filter(([d]) => (ctx.sides ? ctx.sides.includes(d) : both || d === 'L')); }
function pauldron(ctx, o) {
    const metal = o.metal !== false, side = THREE.DoubleSide;
    const body = ctx.mat(ctx.colors.primary, metal ? { metalness: 0.45, roughness: 0.4, side, flatShading: false } : { roughness: 0.85, side, flatShading: false });
    const trim = ctx.mat(ctx.colors.trim, { metalness: 0.6, roughness: 0.35, side, flatShading: false });
    const r = o.r ?? 0.105, D = Math.PI * Math.max(0.5, o.deep ?? 0.5), UP = new THREE.Vector3(0, 1, 0);
    const onCap = (cap, geo, m, b, a, lift = 0) => {   /* (a piece on the cap's dome at polar angle b, azimuth a, standing along its normal) */
        const n = new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a));
        const x = ctx.add(cap, geo, m, n.x * (r + lift), n.y * (r + lift), n.z * (r + lift)); x.quaternion.setFromUnitVectors(UP, n); return x;
    };
    const meridian = (cap, tube, m, ay) => { const t = ctx.add(cap, new THREE.TorusGeometry(r * 1.005, tube, 3, 10, 2 * D).rotateZ(Math.PI / 2 - D), m, 0, 0, 0); t.rotation.y = ay; };
    for (const [sd, sg] of sides(ctx, o.both)) {
        const up = ctx.arms[sd].upper, from = sg > 0 ? -0.35 : Math.PI - 0.35, len = Math.PI + 0.7;
        const cap = ctx.add(up, new THREE.SphereGeometry(r, 16, 7, 0, Math.PI * 2, 0, D), body, sg * 0.004, -0.004, 0);
        cap.scale.set(1, Math.max(0.86, o.tall ?? 0.9), 1.08); cap.rotation.z = -sg * 0.3;
        if (o.rim) { const t = ctx.add(cap, new THREE.TorusGeometry(r * Math.sin(D), 0.0065, 5, 20), trim, 0, r * Math.cos(D), 0); t.rotation.x = Math.PI / 2; }
        if (o.ridge) meridian(cap, 0.016, trim, Math.PI / 2);
        if (o.flutes) for (let k = 0; k < 5; k++) meridian(cap, 0.011, k % 2 ? body : trim, k * Math.PI / 5);
        if (o.spikes) for (const [b, a] of [[0, 0], [0.6, Math.PI / 2], [0.6, -Math.PI / 2], [0.75, sg > 0 ? 0 : Math.PI]]) onCap(cap, new THREE.ConeGeometry(0.017, 0.085, 6).translate(0, 0.04, 0), trim, b, a);
        if (o.engrave) for (const b of [0.45, 0.9]) { const t = ctx.add(cap, new THREE.TorusGeometry(r * Math.sin(b) * 1.01, 0.004, 3, 16), trim, 0, r * Math.cos(b) * 1.01, 0); t.rotation.x = Math.PI / 2; }
        if (o.studs) for (let k = 0; k < 8; k++) onCap(cap, new THREE.SphereGeometry(0.016, 5, 3), trim, 0.95, k * Math.PI / 4);
        if (o.scales) for (const [b, nn] of [[0.35, 6], [0.72, 10], [1.08, 13]]) for (let k = 0; k < nn; k++)
            onCap(cap, new THREE.BoxGeometry(o.scales === 'lamellar' ? 0.022 : 0.034, 0.004, o.scales === 'lamellar' ? 0.05 : 0.036), k % 2 && o.scales === 'lamellar' ? trim : body, b, (k + (nn % 2) * 0.5) * 2 * Math.PI / nn, 0.003);
        if (o.wing) {   /* (a haute-piece: a flange standing up on the neck side) */
            const w = ctx.add(cap, new THREE.BoxGeometry(0.014, 0.12, 0.19), body, -sg * r * 0.6, r * 0.8, 0); w.rotation.z = sg * 0.2;
            const e = ctx.add(w, new THREE.BoxGeometry(0.02, 0.014, 0.195), trim, 0, 0.062, 0);
        }
        if (o.fur) { const f = ctx.add(cap, new THREE.TorusGeometry(r * Math.sin(D), 0.03, 5, 14), ctx.mat(ctx.colors.fur ?? '#8a7a64', { roughness: 1 }), 0, r * Math.cos(D), 0); f.rotation.x = Math.PI / 2; }
        const n = o.lames ?? 2;
        for (let i = 0; i < n; i++) {
            const lr = r * 0.95 - i * 0.004, y = -0.03 - i * 0.04;
            const l = ctx.add(up, new THREE.CylinderGeometry(lr, lr + 0.012, 0.046, 12, 1, true, from, len), body, sg * 0.006, y, 0); l.rotation.z = -sg * 0.18;
            if (o.rim !== false && metal) { const e = ctx.add(up, new THREE.CylinderGeometry(lr + 0.013, lr + 0.014, 0.008, 12, 1, true, from, len), trim, sg * 0.006, y - 0.025, 0); e.rotation.z = -sg * 0.18; }
        }
    }
}
// a mantle or collar over both shoulders: a ring of cloth, fur or mail round the neck falling over the shoulder tops
function mantle(ctx, o) {
    const K = kit(ctx), c = ctx.colors, r = o.r ?? 0.19;
    K.mantle(c.primary, { edge: c.trim, r: o.cape ? a => r + 0.05 * Math.max(0, -Math.cos(a * Math.PI / 180)) : r, rows: 6, seg: 30, lift: 0.014, rise: o.rise ?? 0.03, neck: 0.08, ...(o.mail ? K.mail(c.primary) : {}), kind: o.mail ? 'mail' : 'cloth' });
    if (o.stole) for (const s of [1, -1]) { const n = 9, X = (i, j) => { const y = ctx.neckAt(s * 40)[1] - 0.02 - 0.5 * j / n; return K.on(s * (27 - 3 * j / n) + (i - 0.5) * 18, y, 0.013); }; K.sheet(X, 1, n, (i, j) => (j === n - 1 ? c.trim : c.primary), { kind: 'cloth', on: 'spine' }); }
    if (o.clasp) K.ball(K.on(0, ctx.neckAt(0)[1] - 0.03, 0.02), 0.018, c.trim, { on: 'spine' });
    K.done();
}

export const SHOULDERS = [
    { id: 'pauldron', label: 'Leather pauldron', colors: { primary: '#3e2416', trim: '#d4a84a' }, build(ctx) { pauldron(ctx, { metal: false, r: 0.1, lames: 2, rim: true }); } },
    { id: 'steel_pauldrons', label: 'Steel pauldrons', colors: { primary: '#9aa0a8', trim: '#d4a84a' }, build(ctx) { pauldron({ ...ctx, colors: { ...ctx.colors, primary: ctx.colors.steel ?? ctx.colors.primary } }, { both: true, r: 0.102, lames: 2, rim: true }); } },   // (the knight's and the paladin's)
    {
        id: 'fur_mantle', label: 'Fur mantle', colors: { primary: '#6a5a48', trim: '#c8b48a' },
        build(ctx) {   // a thick fur across the shoulders, its edge in tufts, clasped at the front
            const K = kit(ctx); K.mantle(ctx.colors.primary, { r: 0.2, rows: 5, seg: 40, kind: 'cloth', lift: 0.03, rise: 0.05, neck: 0.085, cut: i => (i % 2 ? 0.035 : 0), shade: (i, j) => 0.84 + 0.12 * ((i * 5 + j * 3) % 4) }); const p = K.on(0, ctx.neckAt(0)[1] - 0.035, 0.03); K.ball(p, 0.02, ctx.colors.trim, { on: 'spine' }); K.done();
        },
    },
    {
        id: 'bone_pauldron', label: 'Bone pauldron',
        colors: { primary: '#5a4636', trim: '#e0d6bc', dark: '#3e2416' },
        build(ctx) {   // (0.66 P1, the barbarian) on the left shoulder: a fur cap, a beast's skull on it, horns, a strap across
            const fur = ctx.mat(ctx.colors.primary, { roughness: 1 }), bone = ctx.mat(ctx.colors.trim, { roughness: 0.7 }), strap = ctx.mat(ctx.colors.dark, { roughness: 0.85 });
            const sd = ctx.sides?.[0] ?? 'L', g = sd === 'L' ? 1 : -1, up = ctx.arms[sd].upper;   /* (the left, unless worn on the right: mirrored) */
            const cap = ctx.add(up, new THREE.SphereGeometry(0.105, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.45), fur, g * 0.012, 0.03, 0); cap.scale.set(1.05, 0.85, 1.1); cap.rotation.z = -g * 0.5;
            const sk = ctx.add(up, new THREE.SphereGeometry(0.06, 8, 6), bone, g * 0.06, 0.07, 0.01); sk.scale.set(0.8, 0.75, 1.1);
            for (const s of [1, -1]) { const h = ctx.add(up, new THREE.ConeGeometry(0.018, 0.12, 6), bone, g * 0.07, 0.11, 0.01 + s * 0.04); h.rotation.set(s * 0.9, 0, -g * 0.5); }
            const st = ctx.add(ctx.spine, new THREE.BoxGeometry(0.035, 0.62, 0.02), strap, 0, 0.3, 0.155); st.rotation.z = -g * 0.62;
            const sb = ctx.add(ctx.spine, new THREE.BoxGeometry(0.035, 0.62, 0.02), strap, 0, 0.3, -0.155); sb.rotation.z = g * 0.62;
        },
    },
    { id: 'stole', label: 'Embroidered stole', colors: { primary: '#6a3a7a', trim: '#d4a84a' }, build(ctx) { mantle(ctx, { r: 0.13, stole: true }); } },
    { id: 'cloth_mantle', label: 'Mantle', colors: { primary: '#5a4a6a', trim: '#c8b48a' }, build(ctx) { mantle(ctx, { r: 0.21, clasp: true }); } },
    { id: 'shoulder_cape', label: 'Shoulder cape', colors: { primary: '#4a3a5a', trim: '#c8b48a' }, build(ctx) { mantle(ctx, { r: 0.2, cape: true, clasp: true }); } },
    { id: 'padded_shoulder', label: 'Padded shoulder', colors: { primary: '#b8a888', trim: '#6a5a48' }, build(ctx) { pauldron(ctx, { metal: false, r: 0.1, tall: 0.7, lames: 2, rim: false }); } },
    { id: 'double_pauldron', label: 'Layered pauldron', colors: { primary: '#5a3a22', trim: '#8a6a48' }, build(ctx) { pauldron(ctx, { metal: false, lames: 3, rim: true }); } },
    { id: 'studded_pauldron', label: 'Studded pauldron', colors: { primary: '#4e3220', trim: '#b8b0a0' }, build(ctx) { pauldron(ctx, { metal: false, lames: 1, studs: true, rim: true }); } },
    { id: 'fur_trim_pauldron', label: 'Fur-trimmed pauldron', colors: { primary: '#5a3a22', trim: '#8a6a48', fur: '#8a7a64' }, build(ctx) { pauldron(ctx, { metal: false, lames: 1, fur: true }); } },
    { id: 'mail_mantle', label: 'Mail mantle', colors: { primary: '#7a7f88', trim: '#5a5e66' }, build(ctx) { mantle(ctx, { mail: true, r: 0.21 }); } },
    { id: 'mail_spaulder', label: 'Mail spaulder', colors: { primary: '#7a7f88', trim: '#5a3520' }, build(ctx) { pauldron(ctx, { r: 0.1, tall: 0.7, lames: 2, rim: false }); } },
    { id: 'mail_collar', label: 'Mail collar', colors: { primary: '#7a7f88', trim: '#8a8e96' }, build(ctx) { mantle(ctx, { mail: true, r: 0.15, rise: 0.05 }); } },
    { id: 'scale_spaulder', label: 'Scale spaulder', colors: { primary: '#8a8e96', trim: '#6a6e76' }, build(ctx) { pauldron(ctx, { lames: 0, scales: 'scale', rim: true }); } },
    { id: 'rimmed_spaulder', label: 'Rimmed spaulder', colors: { primary: '#8a8e96', trim: '#c8a24a' }, build(ctx) { pauldron(ctx, { lames: 1, rim: true }); } },
    { id: 'lamellar_spaulder', label: 'Lamellar spaulder', colors: { primary: '#9aa0a8', trim: '#7a4a2a' }, build(ctx) { pauldron(ctx, { lames: 0, scales: 'lamellar', rim: true }); } },
    { id: 'round_pauldron', label: 'Round pauldron', colors: { primary: '#a9afb8', trim: '#c9a24a' }, build(ctx) { pauldron(ctx, { r: 0.115, deep: 0.5, tall: 0.95, lames: 1, rim: true }); } },
    { id: 'ridged_pauldron', label: 'Ridged pauldron', colors: { primary: '#a9afb8', trim: '#c9a24a' }, build(ctx) { pauldron(ctx, { lames: 2, rim: true, ridge: true }); } },
    { id: 'lame_pauldron', label: 'Layered lames', colors: { primary: '#a9afb8', trim: '#5c616a' }, build(ctx) { pauldron(ctx, { lames: 4, rim: true, tall: 0.7 }); } },
    { id: 'great_pauldron', label: 'Great pauldron', colors: { primary: '#a8acb4', trim: '#d4a84a' }, build(ctx) { pauldron(ctx, { r: 0.13, lames: 3, rim: true, ridge: true }); } },
    { id: 'spiked_pauldron', label: 'Spiked pauldron', colors: { primary: '#5a5e66', trim: '#a8acb4' }, build(ctx) { pauldron(ctx, { r: 0.125, lames: 3, rim: true, spikes: true }); } },
    { id: 'fluted_pauldron', label: 'Fluted pauldron', colors: { primary: '#b8bcc4', trim: '#d4a84a' }, build(ctx) { pauldron(ctx, { r: 0.125, lames: 3, rim: true, flutes: true }); } },
    { id: 'engraved_pauldron', label: 'Engraved pauldron', colors: { primary: '#a8acb4', trim: '#e8c050' }, build(ctx) { pauldron(ctx, { r: 0.125, lames: 3, rim: true, engrave: true }); } },
    { id: 'winged_pauldron', label: 'Winged pauldron', colors: { primary: '#a8acb4', trim: '#d4a84a' }, build(ctx) { pauldron(ctx, { r: 0.125, lames: 3, rim: true, wing: true }); } },
    { id: 'none', label: 'None', build() {} },
];
