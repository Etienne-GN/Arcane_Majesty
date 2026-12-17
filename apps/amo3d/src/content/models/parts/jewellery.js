// Rings and wrist pieces (0.66 Raiment, the user: every item shows on the character when it is equipped): a ring on the
// right hand (slot ring) or the left (ring2, the second ring worn), a band round the left wrist. On the forearm's joint,
// at the hand.
import * as THREE from 'three';

const ringOn = (ctx, side) => {
    const metal = ctx.mat(ctx.colors.primary, { metalness: 0.6, roughness: 0.3 });
    const r = ctx.add(ctx.arms[side].fore, new THREE.TorusGeometry(0.016, 0.0045, 4, 10), metal, side === 'L' ? 0.012 : -0.012, -0.355, 0.012);
    r.rotation.set(Math.PI / 2, 0, 0);
    if (ctx.colors.gem) ctx.add(ctx.arms[side].fore, new THREE.OctahedronGeometry(0.007), new THREE.MeshStandardMaterial({ color: ctx.colors.gem, emissive: ctx.colors.gem, emissiveIntensity: 0.4 }), side === 'L' ? 0.012 : -0.012, -0.355, 0.03);
};
export const RING = [
    { id: 'ring', label: 'Ring', colors: { primary: '#c8a24a' }, build(ctx) { ringOn(ctx, ctx.slot === 'ring2' ? 'L' : 'R'); } },
    { id: 'none', label: 'None', build() {} },
];
export const WRIST = [
    {
        id: 'bracer', label: 'Wrist bracer', colors: { primary: '#6a4a2a', trim: '#c8a24a' },
        build(ctx) {   // a carved band round the wrist (the left, unless worn on the right), gilt at its edges
            const m = ctx.mat(ctx.colors.primary, { roughness: 0.7 }), g = ctx.mat(ctx.colors.trim, { metalness: 0.6, roughness: 0.35 }), fore = ctx.arms[ctx.sides?.[0] ?? 'L'].fore;
            ctx.add(fore, new THREE.CylinderGeometry(0.044, 0.04, 0.08, 8), m, 0, -0.24, 0);
            for (const y of [-0.2, -0.28]) { const t = ctx.add(fore, new THREE.TorusGeometry(0.043, 0.005, 4, 10), g, 0, y, 0); t.rotation.x = Math.PI / 2; }
        },
    },
    { id: 'none', label: 'None', build() {} },
];
