// Legwear, added over the bare legs.
import * as THREE from 'three';

const hose = (rTop, rBot, len) => new THREE.CylinderGeometry(rTop, rBot, len, 7).translate(0, -len / 2, 0);

export const LEGS = [
    {
        id: 'trousers', label: 'Trousers',
        colors: { primary: '#221c18', dark: '#221c18' },
        build(ctx) {
            const m = ctx.mat(ctx.colors.primary, { roughness: 0.9 });
            const dark = ctx.mat(ctx.colors.dark, { roughness: 0.9 });
            for (const side of ['L', 'R']) {
                const { thigh, shin } = ctx.legs[side];
                ctx.add(thigh, hose(0.092, 0.076, 0.45), m);
                ctx.add(shin, hose(0.076, 0.062, 0.45), m, 0, -0.002, 0);
                ctx.add(shin, new THREE.CylinderGeometry(0.078, 0.078, 0.025, 7), dark, 0, -0.42, 0);
            }
        },
    },
    {
        id: 'linen_trousers', label: 'Linen trousers',
        colors: { primary: '#cfc2a4', dark: '#9a8e74' },
        build(ctx) {
            const m = ctx.mat(ctx.colors.primary, { roughness: 0.95 });
            const dark = ctx.mat(ctx.colors.dark, { roughness: 0.95 });
            for (const side of ['L', 'R']) {
                const { thigh, shin } = ctx.legs[side];
                ctx.add(thigh, hose(0.092, 0.076, 0.45), m);
                ctx.add(shin, new THREE.CylinderGeometry(0.082, 0.078, 0.16, 7), m, 0, -0.06, 0);
                ctx.add(shin, new THREE.CylinderGeometry(0.084, 0.084, 0.02, 7), dark, 0, -0.14, 0);
            }
        },
    },
    {
        id: 'skirt', label: 'Skirt',
        colors: { primary: '#6a4a7a', trim: '#b89a5a' },
        build(ctx) {
            const m = ctx.mat(ctx.colors.primary, { side: THREE.DoubleSide, roughness: 0.9 });
            const trim = ctx.mat(ctx.colors.trim, { roughness: 0.7 });
            const g = new THREE.CylinderGeometry(0.17, 0.29, 0.42, 12, 1, true).translate(0, -0.21, 0);
            ctx.add(ctx.hips, g, m, 0, 0.02, 0);
            const hem = ctx.add(ctx.hips, new THREE.TorusGeometry(0.286, 0.012, 4, 16).rotateX(Math.PI / 2), trim, 0, -0.39, 0);
            hem.scale.z = 0.9;
        },
    },
    {
        id: 'breeches', label: 'Breeches',
        colors: { primary: '#4a3a2a', dark: '#2a2018', hose: '#c8bca0' },
        build(ctx) {   // full breeches buckled below the knee, pale hose under them
            const m = ctx.mat(ctx.colors.primary, { roughness: 0.85 }), dark = ctx.mat(ctx.colors.dark, { roughness: 0.8 }), hoseM = ctx.mat(ctx.colors.hose, { roughness: 0.95 });
            for (const side of ['L', 'R']) {
                const { thigh, shin } = ctx.legs[side];
                ctx.add(thigh, hose(0.1, 0.082, 0.45), m);
                ctx.add(shin, new THREE.CylinderGeometry(0.084, 0.078, 0.1, 7), m, 0, -0.03, 0);
                ctx.add(shin, new THREE.CylinderGeometry(0.081, 0.081, 0.022, 7), dark, 0, -0.085, 0);
                ctx.add(shin, hose(0.07, 0.058, 0.36), hoseM, 0, -0.09, 0);
            }
        },
    },
    {
        id: 'greaves', label: 'Greaves',
        colors: { primary: '#a8acb4', dark: '#2a2420' },
        build(ctx) {   // steel cuisses on the thighs, knee cops and shin greaves over dark trousers
            const steel = ctx.mat(ctx.colors.primary, { metalness: 0.8, roughness: 0.3 }), dark = ctx.mat(ctx.colors.dark, { roughness: 0.9 });
            for (const side of ['L', 'R']) {
                const { thigh, shin } = ctx.legs[side];
                ctx.add(thigh, hose(0.092, 0.076, 0.45), dark);
                const cu = ctx.add(thigh, hose(0.098, 0.082, 0.34), steel, 0, -0.04, 0.008); cu.scale.z = 1.06;
                const k = ctx.add(shin, new THREE.SphereGeometry(0.07, 8, 6), steel, 0, 0.0, 0.03); k.scale.set(1, 0.9, 0.8);
                ctx.add(shin, hose(0.082, 0.068, 0.38), steel, 0, -0.04, 0.004);
            }
        },
    },
    {
        id: 'kilt', label: 'Kilt',
        colors: { primary: '#2a4a3a', trim: '#8a2a20' },
        build(ctx) {   // a pleated wrap to the knee, a stripe at the hem
            const m = ctx.mat(ctx.colors.primary, { side: THREE.DoubleSide, roughness: 0.9 }), trim = ctx.mat(ctx.colors.trim, { roughness: 0.85 });
            ctx.add(ctx.hips, new THREE.CylinderGeometry(0.18, 0.25, 0.3, 16, 1, true).translate(0, -0.15, 0), m, 0, 0.02, 0);
            const hem = ctx.add(ctx.hips, new THREE.TorusGeometry(0.248, 0.01, 4, 16).rotateX(Math.PI / 2), trim, 0, -0.26, 0); hem.scale.z = 0.9;
        },
    },
    { id: 'none', label: 'None', build() {} },
];
