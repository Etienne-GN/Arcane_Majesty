// Rings and wrist pieces (0.66 Raiment, the user: every item shows on the character when it is equipped): a ring on the
// right hand (slot ring) or the left (ring2, the second ring worn), a band round the left wrist. On the forearm's joint,
// at the hand.
import * as THREE from 'three';

const ringOn = (ctx, side) => {
    const metal = ctx.mat(ctx.colors.primary, { metalness: 0.6, roughness: 0.3 });
    const r = ctx.add(ctx.arms[side].fore, new THREE.TorusGeometry(0.016, 0.0045, 4, 10), metal, side === 'L' ? 0.012 : -0.012, -0.355, 0.012);
    r.rotation.set(Math.PI / 2, 0, 0);
    if (ctx.colors.gem) ctx.add(ctx.arms[side].fore, new THREE.OctahedronGeometry(0.007), ctx.mat(ctx.colors.gem, { emissive: ctx.colors.gem, emissiveIntensity: 0.4 }), side === 'L' ? 0.012 : -0.012, -0.355, 0.03);
};
// (0.66 Armoury I7) the made rings: a band, a signet, a gem ring — each a little different on the finger
const ringAt = (ctx, fn) => {
    const side = ctx.slot === 'ring2' ? 'L' : 'R', x = side === 'L' ? 0.012 : -0.012, fore = ctx.arms[side].fore;
    fn(fore, x, ctx.mat(ctx.colors.primary, { metalness: 0.7, roughness: 0.3 }));
};
const gemMat = (ctx, c) => ctx.mat(c, { emissive: c, emissiveIntensity: 0.5, roughness: 0.2 });   /* (ctx.mat: a v2 body keeps only the pieces' own materials) */
export const RING = [
    { id: 'ring', label: 'Ring', colors: { primary: '#c8a24a' }, build(ctx) { ringOn(ctx, ctx.slot === 'ring2' ? 'L' : 'R'); } },
    { id: 'band', label: 'Band', colors: { primary: '#c8ccd4' }, build(ctx) {   /* a broad plain band */
        ringAt(ctx, (fore, x, m) => { const r = ctx.add(fore, new THREE.CylinderGeometry(0.019, 0.019, 0.012, 10, 1, true), m, x, -0.355, 0.012); r.rotation.set(0, 0, Math.PI / 2); });
    } },
    { id: 'signet', label: 'Signet', colors: { primary: '#d4a84a', gem: '#e04040' }, build(ctx) {   /* a band with a flat seal on top, a stone in it */
        ringAt(ctx, (fore, x, m) => {
            const r = ctx.add(fore, new THREE.TorusGeometry(0.016, 0.005, 4, 10), m, x, -0.355, 0.012); r.rotation.set(Math.PI / 2, 0, 0);
            ctx.add(fore, new THREE.BoxGeometry(0.02, 0.006, 0.02), m, x, -0.355, 0.03);
            if (ctx.colors.gem) ctx.add(fore, new THREE.CylinderGeometry(0.006, 0.006, 0.003, 8).rotateX(Math.PI / 2), gemMat(ctx, ctx.colors.gem), x, -0.355, 0.035).rotation.x = Math.PI / 2;
        });
    } },
    { id: 'gem_ring', label: 'Gem ring', colors: { primary: '#d8e4f0', gem: '#4a8ae8' }, build(ctx) {   /* a thin band, a big stone in four claws */
        ringAt(ctx, (fore, x, m) => {
            const r = ctx.add(fore, new THREE.TorusGeometry(0.016, 0.0035, 4, 10), m, x, -0.355, 0.012); r.rotation.set(Math.PI / 2, 0, 0);
            ctx.add(fore, new THREE.OctahedronGeometry(0.011), gemMat(ctx, ctx.colors.gem ?? '#ffffff'), x, -0.355, 0.036);
            for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) ctx.add(fore, new THREE.BoxGeometry(0.002, 0.002, 0.01), m, x + dx * 0.006, -0.355 + dy * 0.006, 0.03);
        });
    } },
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
