// Neck wear.
import * as THREE from 'three';

export const NECK = [
    {
        id: 'scarf', label: 'Scarf',
        colors: { primary: '#7a2a2a', trim: '#c8a050' },
        build(ctx) {
            const cloth = ctx.mat(ctx.colors.primary, { roughness: 0.95 });
            const trim = ctx.mat(ctx.colors.trim, { roughness: 0.8 });
            const ring = ctx.add(ctx.spine, new THREE.TorusGeometry(0.075, 0.022, 5, 12).rotateX(Math.PI / 2), cloth, 0, 0.58, 0);
            ring.scale.z = 0.9;
            const tail = ctx.add(ctx.spine, new THREE.BoxGeometry(0.055, 0.2, 0.018), cloth, 0.055, 0.47, 0.12);
            tail.rotation.z = -0.12;
            ctx.add(ctx.spine, new THREE.BoxGeometry(0.058, 0.02, 0.022), trim, 0.055, 0.38, 0.12);
        },
    },
    {
        id: 'necklace', label: 'Necklace',
        colors: { primary: '#d4a84a', trim: '#7ff5e6' },
        build(ctx) {
            const gold = ctx.mat(ctx.colors.primary, { metalness: 0.8, roughness: 0.3 });
            const gem = new THREE.MeshStandardMaterial({ color: ctx.colors.trim, emissive: ctx.colors.trim, emissiveIntensity: 0.6, roughness: 0.25 });
            const chain = ctx.add(ctx.spine, new THREE.TorusGeometry(0.065, 0.005, 4, 14).rotateX(Math.PI / 2), gold, 0, 0.55, 0.025);
            chain.scale.z = 0.75;
            ctx.add(ctx.spine, new THREE.OctahedronGeometry(0.022), gem, 0, 0.49, 0.085);
        },
    },
    {
        id: 'amulet', label: 'Amulet',
        colors: { primary: '#d4a84a', trim: '#4ab8e8' },
        build(ctx) {   // a long chain with a glowing stone set in gold on the breast
            const gold = ctx.mat(ctx.colors.primary, { metalness: 0.85, roughness: 0.25 });
            const chain = ctx.add(ctx.spine, new THREE.TorusGeometry(0.12, 0.005, 4, 18, Math.PI), gold, 0, 0.5, 0.06); chain.rotation.set(Math.PI / 2 + 0.9, 0, 0);
            ctx.add(ctx.spine, new THREE.CylinderGeometry(0.03, 0.03, 0.012, 10).rotateX(Math.PI / 2), gold, 0, 0.36, 0.17);
            ctx.add(ctx.spine, new THREE.SphereGeometry(0.019, 8, 6), new THREE.MeshStandardMaterial({ color: ctx.colors.trim, emissive: ctx.colors.trim, emissiveIntensity: 0.8 }), 0, 0.36, 0.18);
        },
    },
    {
        id: 'gorget', label: 'Gorget',
        colors: { primary: '#a8acb4', trim: '#d4a84a' },
        build(ctx) {   // a steel collar round the throat, flaring over the top of the chest
            const steel = ctx.mat(ctx.colors.primary, { side: THREE.DoubleSide, metalness: 0.8, roughness: 0.3 }), trim = ctx.mat(ctx.colors.trim, { metalness: 0.75, roughness: 0.3 });
            const c = ctx.add(ctx.spine, new THREE.CylinderGeometry(0.085, 0.2, 0.12, 14, 1, true), steel, 0, 0.53, 0); c.scale.z = 0.82;
            const r = ctx.add(ctx.spine, new THREE.TorusGeometry(0.2, 0.008, 4, 18).rotateX(Math.PI / 2), trim, 0, 0.47, 0); r.scale.y = 0.82;
        },
    },
    {
        id: 'hood_down', label: 'Hood (down)',
        colors: { primary: '#3a4a2a' },
        build(ctx) {   // (0.66 P1) a hood let down: a cowl round the neck, its crown lying on the shoulders behind
            const m = ctx.mat(ctx.colors.primary, { side: THREE.DoubleSide, roughness: 0.95 });
            const cowl = ctx.add(ctx.spine, new THREE.TorusGeometry(0.11, 0.045, 6, 14).rotateX(Math.PI / 2), m, 0, 0.555, -0.01); cowl.scale.set(1.15, 1, 1);
            const hood = ctx.add(ctx.spine, new THREE.SphereGeometry(0.13, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), m, 0, 0.5, -0.15); hood.rotation.x = -2.2; hood.scale.set(1, 0.75, 0.55);
            const tip = ctx.add(ctx.spine, new THREE.ConeGeometry(0.06, 0.16, 6), m, 0, 0.36, -0.19); tip.rotation.x = Math.PI - 0.15;
        },
    },
    {
        id: 'beads', label: 'Prayer beads',
        colors: { primary: '#5a3a22', trim: '#c8a050' },
        build(ctx) {   // (0.66 P1, the monk) a long loop of wooden beads, a tassel at the breast
            const wood = ctx.mat(ctx.colors.primary, { roughness: 0.6 });
            for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, y = 0.53 - (1 + Math.cos(a)) * 0.08 * (Math.cos(a) > 0 ? 0 : 0) - Math.max(0, Math.cos(a)) * 0.15;
                ctx.add(ctx.spine, new THREE.SphereGeometry(0.014, 5, 4), wood, Math.sin(a) * 0.13, y, 0.02 + Math.cos(a) * 0.15); }
            ctx.add(ctx.spine, new THREE.SphereGeometry(0.02, 6, 5), wood, 0, 0.36, 0.17);
            ctx.add(ctx.spine, new THREE.ConeGeometry(0.018, 0.06, 6), ctx.mat(ctx.colors.trim, { roughness: 0.9 }), 0, 0.31, 0.17);
        },
    },
    { id: 'none', label: 'None', build() {} },
];
