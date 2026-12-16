// Cloaks and capes.
import * as THREE from 'three';

export const CAPE = [
    {
        id: 'travelling_cloak', label: 'Travelling cloak',
        colors: { primary: '#2a1a2a', trim: '#d4a84a' },
        build(ctx) {
            const cloth = ctx.mat(ctx.colors.primary, { side: THREE.DoubleSide, roughness: 0.9 });
            const gold = ctx.mat(ctx.colors.trim, { metalness: 0.7, roughness: 0.35 });
            const cape = new THREE.Group();
            cape.position.set(0, 0.56, -0.17);
            ctx.spine.add(cape);
            const g = new THREE.PlaneGeometry(0.52, 1.15, 2, 6).translate(0, -0.575, 0);
            ctx.add(cape, g, cloth);
            ctx.add(cape, new THREE.BoxGeometry(0.5, 0.04, 0.03), gold, 0, 0, 0.01);
            ctx.onUpdate(({ t, amp, run, air }) => {
                cape.rotation.x = 0.06 + amp * 0.3 + run * 0.45 + air * 0.4 + Math.sin(t * 2.7) * 0.03;
            });
        },
    },
    {
        id: 'fur_cloak', label: 'Fur cloak',
        colors: { primary: '#4a3a2e', trim: '#8a7a64' },
        build(ctx) {   // a heavy cloak with a thick fur collar round the shoulders
            const cloth = ctx.mat(ctx.colors.primary, { side: THREE.DoubleSide, roughness: 0.95 }), fur = ctx.mat(ctx.colors.trim, { roughness: 1 });
            const cape = new THREE.Group(); cape.position.set(0, 0.55, -0.17); ctx.spine.add(cape);
            ctx.add(cape, new THREE.PlaneGeometry(0.6, 1.2, 2, 6).translate(0, -0.6, 0), cloth);
            const col = ctx.add(ctx.spine, new THREE.TorusGeometry(0.165, 0.04, 6, 16), fur, 0, 0.54, -0.015); col.rotation.x = Math.PI / 2; col.scale.set(1.08, 0.8, 1);   /* (lighter: 2026-12-16, the lord read as a ruff) */
            ctx.onUpdate(({ t, amp, run, air }) => { cape.rotation.x = 0.05 + amp * 0.22 + run * 0.32 + air * 0.3 + Math.sin(t * 2.2) * 0.02; });
        },
    },
    {
        id: 'short_cape', label: 'Short cape',
        colors: { primary: '#8a1a24', trim: '#d4a84a' },
        build(ctx) {   // a half cape to the waist, pinned on one shoulder
            const cloth = ctx.mat(ctx.colors.primary, { side: THREE.DoubleSide, roughness: 0.85 }), gold = ctx.mat(ctx.colors.trim, { metalness: 0.7, roughness: 0.35 });
            const cape = new THREE.Group(); cape.position.set(0, 0.57, -0.16); ctx.spine.add(cape);
            ctx.add(cape, new THREE.PlaneGeometry(0.5, 0.6, 2, 3).translate(0, -0.3, 0), cloth);
            ctx.add(ctx.spine, new THREE.CylinderGeometry(0.025, 0.025, 0.012, 10).rotateX(Math.PI / 2), gold, 0.15, 0.53, 0.12);
            ctx.onUpdate(({ t, amp, run, air }) => { cape.rotation.x = 0.08 + amp * 0.35 + run * 0.55 + air * 0.45 + Math.sin(t * 3.1) * 0.03; });
        },
    },
    {
        id: 'hooded_cloak', label: 'Hooded cloak',
        colors: { primary: '#3a4a2a', trim: '#8a6a44' },
        build(ctx) {   // (0.66 P1, the ranger, the hunter) a long cloak, its hood down on the shoulders, a clasp at the throat
            const cloth = ctx.mat(ctx.colors.primary, { side: THREE.DoubleSide, roughness: 0.92 }), clasp = ctx.mat(ctx.colors.trim, { metalness: 0.5, roughness: 0.4 });
            const cape = new THREE.Group(); cape.position.set(0, 0.55, -0.17); ctx.spine.add(cape);
            ctx.add(cape, new THREE.PlaneGeometry(0.56, 1.18, 2, 6).translate(0, -0.59, 0), cloth);
            const hood = ctx.add(ctx.spine, new THREE.SphereGeometry(0.13, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), cloth, 0, 0.5, -0.17); hood.rotation.x = -2.2; hood.scale.set(1.05, 0.75, 0.55);
            const cowl = ctx.add(ctx.spine, new THREE.TorusGeometry(0.11, 0.04, 6, 14).rotateX(Math.PI / 2), cloth, 0, 0.555, -0.01); cowl.scale.set(1.15, 1, 1);
            ctx.add(ctx.spine, new THREE.CylinderGeometry(0.022, 0.022, 0.012, 8).rotateX(Math.PI / 2), clasp, 0, 0.53, 0.12);
            ctx.onUpdate(({ t, amp, run, air }) => { cape.rotation.x = 0.06 + amp * 0.28 + run * 0.42 + air * 0.38 + Math.sin(t * 2.6) * 0.03; });
        },
    },
    { id: 'none', label: 'None', build() {} },
];
