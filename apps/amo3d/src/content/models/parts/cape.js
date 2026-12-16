// Cloaks and capes.
import * as THREE from 'three';

export const CAPE = [
    {
        id: 'travelling_cloak', label: 'Travelling cloak',
        colors: { primary: '#2a1a2a', trim: '#d4a84a' },
        build(ctx) {
            ctx.cloth({ cols: 7, rows: 10, len: 1.15, flare: 1.3, colors: { top: ctx.colors.trim, body: ctx.colors.primary, hem: ctx.colors.primary }, stiff: 0.5 });   /* (2026-12-16: cloth, as the whip — cloth.js) */
        },
    },
    {
        id: 'fur_cloak', label: 'Fur cloak',
        colors: { primary: '#4a3a2e', trim: '#8a7a64' },
        build(ctx) {   // a heavy cloak with a thick fur collar round the shoulders
            const fur = ctx.mat(ctx.colors.trim, { roughness: 1 });
            ctx.cloth({ cols: 7, rows: 10, len: 1.2, flare: 1.35, width: 0.95, colors: { top: ctx.colors.trim, body: ctx.colors.primary }, stiff: 0.6, rough: 0.95 });   /* (heavier: stiffer) */
            const col = ctx.add(ctx.spine, new THREE.TorusGeometry(0.165, 0.04, 6, 16), fur, 0, 0.54, -0.015); col.rotation.x = Math.PI / 2; col.scale.set(1.08, 0.8, 1);   /* (lighter: 2026-12-16, the lord read as a ruff) */
        },
    },
    {
        id: 'short_cape', label: 'Short cape',
        colors: { primary: '#8a1a24', trim: '#d4a84a' },
        build(ctx) {   // a half cape to the waist, pinned on one shoulder
            const gold = ctx.mat(ctx.colors.trim, { metalness: 0.7, roughness: 0.35 });
            ctx.cloth({ cols: 6, rows: 6, len: 0.6, flare: 1.2, colors: { top: ctx.colors.trim, body: ctx.colors.primary }, stiff: 0.4, rough: 0.85 });
            ctx.add(ctx.spine, new THREE.CylinderGeometry(0.025, 0.025, 0.012, 10).rotateX(Math.PI / 2), gold, 0.15, 0.53, 0.12);
        },
    },
    {
        id: 'hooded_cloak', label: 'Hooded cloak',
        colors: { primary: '#3a4a2a', trim: '#8a6a44' },
        build(ctx) {   // (0.66 P1, the ranger, the hunter) a long cloak, its hood down on the shoulders, a clasp at the throat
            const cloth = ctx.mat(ctx.colors.primary, { side: THREE.DoubleSide, roughness: 0.92 }), clasp = ctx.mat(ctx.colors.trim, { metalness: 0.5, roughness: 0.4 });
            ctx.cloth({ cols: 7, rows: 10, len: 1.18, flare: 1.3, width: 0.95, colors: { body: ctx.colors.primary }, stiff: 0.5, rough: 0.92 });
            const hood = ctx.add(ctx.spine, new THREE.SphereGeometry(0.13, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), cloth, 0, 0.5, -0.17); hood.rotation.x = -2.2; hood.scale.set(1.05, 0.75, 0.55);
            const cowl = ctx.add(ctx.spine, new THREE.TorusGeometry(0.11, 0.04, 6, 14).rotateX(Math.PI / 2), cloth, 0, 0.555, -0.01); cowl.scale.set(1.15, 1, 1);
            ctx.add(ctx.spine, new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8).rotateX(Math.PI / 2), clasp, 0, 0.53, 0.12);
        },
    },
    { id: 'none', label: 'None', build() {} },
];
