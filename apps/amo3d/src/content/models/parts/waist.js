// Waist wear: belts, sashes, nothing.
import * as THREE from 'three';

export const WAIST = [
    {
        id: 'belt', label: 'Belt',
        colors: { primary: '#5a3520', trim: '#d4a84a', dark: '#3e2416' },
        build(ctx) {
            const leather = ctx.mat(ctx.colors.primary, { roughness: 0.8 });
            const gold = ctx.mat(ctx.colors.trim, { metalness: 0.7, roughness: 0.35 });
            const dark = ctx.mat(ctx.colors.dark, { roughness: 0.8 });
            ctx.add(ctx.spine, new THREE.CylinderGeometry(0.192, 0.19, 0.08, 10), leather, 0, 0.02, 0);
            ctx.add(ctx.spine, new THREE.BoxGeometry(0.075, 0.075, 0.02), gold, 0, 0.02, 0.148);
            ctx.add(ctx.spine, new THREE.BoxGeometry(0.045, 0.045, 0.022), dark, 0, 0.02, 0.15);
        },
    },
    {
        id: 'sash', label: 'Sash',
        colors: { primary: '#241a3a', trim: '#d4a84a' },
        build(ctx) {
            const cloth = ctx.mat(ctx.colors.primary, { roughness: 0.9 });
            ctx.add(ctx.spine, new THREE.CylinderGeometry(0.192, 0.19, 0.11, 10), cloth, 0, 0.02, 0);
            const tail = ctx.add(ctx.spine, new THREE.BoxGeometry(0.06, 0.3, 0.015), cloth, 0.08, -0.12, 0.17);
            tail.rotation.z = 0.08;
        },
    },
    {
        id: 'rope_belt', label: 'Rope belt',
        colors: { primary: '#b8a47a' },
        build(ctx) {   // a cord twice round the waist, knotted at the side, the ends hanging
            const rope = ctx.mat(ctx.colors.primary, { roughness: 0.95 });
            for (const y of [0.0, 0.035]) ctx.add(ctx.spine, new THREE.TorusGeometry(0.19, 0.012, 5, 18).rotateX(Math.PI / 2), rope, 0, y, 0);
            ctx.add(ctx.spine, new THREE.SphereGeometry(0.024, 6, 5), rope, 0.12, 0.015, 0.14);
            for (const dx of [0.11, 0.135]) ctx.add(ctx.spine, new THREE.CylinderGeometry(0.008, 0.008, 0.26, 4), rope, dx, -0.12, 0.15);
        },
    },
    {
        id: 'pouches', label: 'Belt and pouches',
        colors: { primary: '#5a3520', trim: '#a8acb4', dark: '#3e2416' },
        build(ctx) {   // a belt with pouches at both hips and a small one behind
            const leather = ctx.mat(ctx.colors.primary, { roughness: 0.8 }), dark = ctx.mat(ctx.colors.dark, { roughness: 0.8 }), buckle = ctx.mat(ctx.colors.trim, { metalness: 0.7, roughness: 0.35 });
            ctx.add(ctx.spine, new THREE.CylinderGeometry(0.192, 0.19, 0.07, 10), leather, 0, 0.02, 0);
            ctx.add(ctx.spine, new THREE.BoxGeometry(0.06, 0.06, 0.02), buckle, 0, 0.02, 0.148);
            for (const [x, z, ry] of [[0.17, 0.06, 1.2], [-0.17, 0.06, -1.2], [0.06, -0.15, Math.PI]]) {
                const p = ctx.add(ctx.spine, new THREE.BoxGeometry(0.09, 0.1, 0.05), dark, x, -0.04, z); p.rotation.y = ry;
                const f = ctx.add(ctx.spine, new THREE.BoxGeometry(0.095, 0.04, 0.055), leather, x, 0.0, z); f.rotation.y = ry;
            }
        },
    },
    {
        id: 'tassets', label: 'Tassets',
        colors: { primary: '#a8acb4', trim: '#5a3520' },
        build(ctx) {   // (0.66) a sword belt, and over each thigh three curved lames hanging from it, edged in its leather
            const steel = ctx.mat(ctx.colors.primary, { metalness: 0.3, roughness: 0.45, side: THREE.DoubleSide }), leather = ctx.mat(ctx.colors.trim, { roughness: 0.8 });
            ctx.add(ctx.spine, new THREE.CylinderGeometry(0.195, 0.192, 0.05, 12), leather, 0, 0.02, 0);
            for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
                const r = (0.205 + i * 0.01) * (/female/.test(ctx.look?.body?.preset ?? '') ? 1.14 : 1), th = s > 0 ? 0.25 : -0.25 - 1.05;   /* (her hips are wider) */
                ctx.add(ctx.hips, new THREE.CylinderGeometry(r, r + 0.018, 0.07, 8, 1, true, th, 1.05), steel, 0, -0.035 - i * 0.058, 0);
                ctx.add(ctx.hips, new THREE.CylinderGeometry(r + 0.019, r + 0.02, 0.008, 8, 1, true, th, 1.05), leather, 0, -0.07 - i * 0.058, 0);
            }
        },
    },
    {
        id: 'potion_belt', label: 'Potion belt',
        colors: { primary: '#4a3020', trim: '#a8acb4', dark: '#2a1a10' },
        build(ctx) {   // (0.66 P1, the alchemist) a belt with loops of glass vials round the front, a pouch behind
            const leather = ctx.mat(ctx.colors.primary, { roughness: 0.8 }), metal = ctx.mat(ctx.colors.trim, { metalness: 0.6, roughness: 0.4 }), cork = ctx.mat('#8a6a44');
            ctx.add(ctx.spine, new THREE.CylinderGeometry(0.192, 0.19, 0.06, 12), leather, 0, 0.02, 0);
            ctx.add(ctx.spine, new THREE.BoxGeometry(0.05, 0.05, 0.02), metal, 0, 0.02, 0.15);
            ['#3ab06a', '#c0402a', '#4a7ae8', '#d8b03a', '#9a4ad8'].forEach((col, i) => {
                const a = (i - 2) * 0.42 + (i >= 2 ? 0.5 : -0.5), x = Math.sin(a) * 0.2, z = Math.cos(a) * 0.19;
                const glass = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.2, transparent: true, opacity: 0.85 });
                ctx.add(ctx.spine, new THREE.CylinderGeometry(0.016, 0.02, 0.07, 6), glass, x, 0.0, z);
                ctx.add(ctx.spine, new THREE.CylinderGeometry(0.009, 0.009, 0.02, 5), cork, x, 0.045, z);
            });
            ctx.add(ctx.spine, new THREE.BoxGeometry(0.12, 0.1, 0.06), ctx.mat(ctx.colors.dark, { roughness: 0.85 }), 0, -0.03, -0.18);
        },
    },
    { id: 'none', label: 'None', build() {} },
];
