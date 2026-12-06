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
            const col = ctx.add(ctx.spine, new THREE.TorusGeometry(0.17, 0.06, 6, 16), fur, 0, 0.55, -0.01); col.rotation.x = Math.PI / 2; col.scale.set(1.1, 0.85, 1);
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
    { id: 'none', label: 'None', build() {} },
];
