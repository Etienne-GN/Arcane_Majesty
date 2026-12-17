// Shoulder wear.
import * as THREE from 'three';

// (0.66 Armoury I4) a pauldron on each worn side, on the upper arm so it rides the arm as it lifts: a domed cap, lames
// under it, and what sets the model apart — a rim, a ridge, flutes, spikes, engraving, a wing, scales, studs, fur.
function sides(ctx) { return [['L', 1], ['R', -1]].filter(([d]) => (ctx.sides ? ctx.sides.includes(d) : d === 'L')); }
function pauldron(ctx, o) {
    const metal = o.metal !== false, side = THREE.DoubleSide;
    const body = ctx.mat(ctx.colors.primary, metal ? { metalness: 0.45, roughness: 0.4, side } : { roughness: 0.85, side });
    const trim = ctx.mat(ctx.colors.trim, { metalness: 0.6, roughness: 0.35, side });
    const r = o.r ?? 0.105, D = Math.PI * (o.deep ?? 0.42), UP = new THREE.Vector3(0, 1, 0);
    const onCap = (cap, geo, m, b, a, lift = 0) => {   /* (a piece on the cap's dome at polar angle b, azimuth a, standing along its normal) */
        const n = new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a));
        const x = ctx.add(cap, geo, m, n.x * (r + lift), n.y * (r + lift), n.z * (r + lift)); x.quaternion.setFromUnitVectors(UP, n); return x;
    };
    const meridian = (cap, tube, m, ay) => { const t = ctx.add(cap, new THREE.TorusGeometry(r * 1.005, tube, 3, 10, 2 * D).rotateZ(Math.PI / 2 - D), m, 0, 0, 0); t.rotation.y = ay; };
    for (const [sd, sg] of sides(ctx)) {
        const up = ctx.arms[sd].upper, from = sg > 0 ? -0.35 : Math.PI - 0.35, len = Math.PI + 0.7;
        const cap = ctx.add(up, new THREE.SphereGeometry(r, 12, 6, 0, Math.PI * 2, 0, D), body, sg * 0.012, 0.035, 0);
        cap.scale.set(1, o.tall ?? 0.8, 1.08); cap.rotation.z = -sg * 0.5;
        if (o.rim) { const t = ctx.add(cap, new THREE.TorusGeometry(r * Math.sin(D), 0.009, 4, 16), trim, 0, r * Math.cos(D), 0); t.rotation.x = Math.PI / 2; }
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
            const lr = r * 0.88 + i * 0.006, y = -0.035 - i * 0.042;
            const l = ctx.add(up, new THREE.CylinderGeometry(lr, lr + 0.012, 0.046, 12, 1, true, from, len), body, sg * 0.006, y, 0); l.rotation.z = -sg * 0.18;
            if (o.rim !== false && metal) { const e = ctx.add(up, new THREE.CylinderGeometry(lr + 0.013, lr + 0.014, 0.008, 12, 1, true, from, len), trim, sg * 0.006, y - 0.025, 0); e.rotation.z = -sg * 0.18; }
        }
    }
}
// a mantle or collar over both shoulders: a ring of cloth, fur or mail round the neck falling over the shoulder tops
function mantle(ctx, o) {
    const side = THREE.DoubleSide, m = ctx.mat(ctx.colors.primary, o.mail ? { metalness: 0.6, roughness: 0.55, side } : { roughness: 0.95, side });
    const trim = ctx.mat(ctx.colors.trim, { metalness: o.mail ? 0.6 : 0.3, roughness: 0.5, side });
    const c = ctx.add(ctx.spine, new THREE.CylinderGeometry(o.top ?? 0.13, o.bot ?? 0.26, o.h ?? 0.14, 16, 1, true), m, 0, o.y ?? 0.54, -0.01); c.scale.z = 0.78;
    if (o.edge !== false) { const e = ctx.add(ctx.spine, new THREE.TorusGeometry(o.bot ?? 0.26, 0.009, 4, 18), trim, 0, (o.y ?? 0.54) - (o.h ?? 0.14) / 2, -0.01); e.rotation.x = Math.PI / 2; e.scale.y = 0.78; }
    if (o.stole) for (const s of [1, -1]) { const b = ctx.add(ctx.spine, new THREE.BoxGeometry(0.06, 0.5, 0.012), m, s * 0.09, 0.27, 0.15); b.rotation.z = s * 0.06;
        ctx.add(ctx.spine, new THREE.BoxGeometry(0.062, 0.014, 0.014), trim, s * 0.095, 0.03, 0.152); }
    if (o.cape) { const k = ctx.add(ctx.spine, new THREE.CylinderGeometry(0.25, 0.3, 0.22, 16, 1, true, Math.PI * 0.6, Math.PI * 0.8), m, 0, 0.4, -0.015); k.scale.z = 0.8; }
    if (o.clasp) ctx.add(ctx.spine, new THREE.SphereGeometry(0.022, 6, 4), trim, 0, (o.y ?? 0.54) - 0.03, 0.19);
}

export const SHOULDERS = [
    {
        id: 'pauldron', label: 'Leather pauldron',
        colors: { primary: '#3e2416', trim: '#d4a84a' },
        build(ctx) {
            const leather = ctx.mat(ctx.colors.primary, { roughness: 0.8 });
            const gold = ctx.mat(ctx.colors.trim, { metalness: 0.7, roughness: 0.35 });
            for (const sd of ctx.sides ?? ['L']) {   /* (one shoulder: the left, unless worn on the right) */
                const sg = sd === 'L' ? 1 : -1;
                const pauldron = ctx.add(ctx.spine, new THREE.SphereGeometry(0.1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), leather, sg * 0.24, 0.53, 0);
                pauldron.scale.set(1, 0.7, 1.1);
                ctx.add(ctx.spine, new THREE.TorusGeometry(0.06, 0.012, 4, 10), gold, sg * 0.25, 0.55, 0.05);
            }
        },
    },
    {
        id: 'steel_pauldrons', label: 'Steel pauldrons',
        colors: { primary: '#9aa0a8', trim: '#d4a84a' },
        build(ctx) {   // (0.66 Raiment, after the user's sheet: the knight's and the paladin's) a domed cap over each shoulder and
            // two lames below it, each edged in gold — on the upper arm, so they ride it as it lifts
            const steel = ctx.mat(ctx.colors.primary, { metalness: 0.3, roughness: 0.45, side: THREE.DoubleSide });
            const gold = ctx.mat(ctx.colors.trim, { metalness: 0.5, roughness: 0.35, side: THREE.DoubleSide });
            for (const [sd, sg] of [['L', 1], ['R', -1]].filter(([d]) => !ctx.sides || ctx.sides.includes(d))) {
                const up = ctx.arms[sd].upper, from = sg > 0 ? -0.35 : Math.PI - 0.35, len = Math.PI + 0.7;
                const cap = ctx.add(up, new THREE.SphereGeometry(0.105, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.4), steel, sg * 0.012, 0.035, 0); cap.scale.set(1, 0.8, 1.08); cap.rotation.z = -sg * 0.5;
                const rimC = ctx.add(up, new THREE.TorusGeometry(0.1, 0.009, 4, 14), gold, sg * 0.048, 0.008, 0); rimC.rotation.set(Math.PI / 2, -sg * 0.5, 0); rimC.scale.set(1, 1.08, 1);
                for (let i = 0; i < 2; i++) {
                    const r = 0.092 + i * 0.006, y = -0.035 - i * 0.042;
                    const l = ctx.add(up, new THREE.CylinderGeometry(r, r + 0.012, 0.046, 12, 1, true, from, len), steel, sg * 0.006, y, 0); l.rotation.z = -sg * 0.18;
                    const e = ctx.add(up, new THREE.CylinderGeometry(r + 0.013, r + 0.014, 0.008, 12, 1, true, from, len), gold, sg * 0.006, y - 0.025, 0); e.rotation.z = -sg * 0.18;
                }
            }
        },
    },
    {
        id: 'fur_mantle', label: 'Fur mantle',
        colors: { primary: '#6a5a48', trim: '#c8b48a' },
        build(ctx) {   // a thick fur collar across the shoulders, clasped at the front
            const fur = ctx.mat(ctx.colors.primary, { roughness: 1 });
            const m = ctx.add(ctx.spine, new THREE.TorusGeometry(0.2, 0.075, 6, 16), fur, 0, 0.55, -0.01); m.rotation.x = Math.PI / 2; m.scale.set(1.25, 1, 1);
            ctx.add(ctx.spine, new THREE.SphereGeometry(0.025, 6, 4), ctx.mat(ctx.colors.trim, { metalness: 0.7 }), 0, 0.53, 0.18);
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
    { id: 'stole', label: 'Embroidered stole', colors: { primary: '#6a3a7a', trim: '#d4a84a' }, build(ctx) { mantle(ctx, { h: 0.1, y: 0.56, stole: true }); } },
    { id: 'cloth_mantle', label: 'Mantle', colors: { primary: '#5a4a6a', trim: '#c8b48a' }, build(ctx) { mantle(ctx, { bot: 0.29, h: 0.18, clasp: true }); } },
    { id: 'shoulder_cape', label: 'Shoulder cape', colors: { primary: '#4a3a5a', trim: '#c8b48a' }, build(ctx) { mantle(ctx, { bot: 0.28, h: 0.16, cape: true, clasp: true }); } },
    { id: 'padded_shoulder', label: 'Padded shoulder', colors: { primary: '#b8a888', trim: '#6a5a48' }, build(ctx) { pauldron(ctx, { metal: false, r: 0.1, tall: 0.7, lames: 2, rim: false }); } },
    { id: 'double_pauldron', label: 'Layered pauldron', colors: { primary: '#5a3a22', trim: '#8a6a48' }, build(ctx) { pauldron(ctx, { metal: false, lames: 3, rim: true }); } },
    { id: 'studded_pauldron', label: 'Studded pauldron', colors: { primary: '#4e3220', trim: '#b8b0a0' }, build(ctx) { pauldron(ctx, { metal: false, lames: 1, studs: true, rim: true }); } },
    { id: 'fur_trim_pauldron', label: 'Fur-trimmed pauldron', colors: { primary: '#5a3a22', trim: '#8a6a48', fur: '#8a7a64' }, build(ctx) { pauldron(ctx, { metal: false, lames: 1, fur: true }); } },
    { id: 'mail_mantle', label: 'Mail mantle', colors: { primary: '#7a7f88', trim: '#5a5e66' }, build(ctx) { mantle(ctx, { mail: true, bot: 0.29, h: 0.2, y: 0.52 }); } },
    { id: 'mail_spaulder', label: 'Mail spaulder', colors: { primary: '#7a7f88', trim: '#5a3520' }, build(ctx) { pauldron(ctx, { r: 0.1, tall: 0.7, lames: 2, rim: false }); } },
    { id: 'mail_collar', label: 'Mail collar', colors: { primary: '#7a7f88', trim: '#8a8e96' }, build(ctx) { mantle(ctx, { mail: true, top: 0.1, bot: 0.22, h: 0.16, y: 0.6 }); } },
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
