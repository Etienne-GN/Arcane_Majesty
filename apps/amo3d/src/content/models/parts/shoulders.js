// Shoulder wear.
import * as THREE from 'three';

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
    { id: 'none', label: 'None', build() {} },
];
