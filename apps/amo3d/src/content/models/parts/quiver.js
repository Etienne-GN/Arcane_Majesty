// Quivers (0.66 Raiment): what the Quiver equipment slot puts on the back — over the left shoulder, where the drawing
// hand reaches for an arrow (the bow's own quiver sat there before: a bow with no quiver worn still brings that one).
import * as THREE from 'three';

function quiver({ len = 0.5, r = 0.055, shafts = 4, fur = false } = {}) {
    return (ctx) => {
        const q = new THREE.Group();
        q.position.set(0.12, 0.28, -0.17); q.rotation.set(-0.12, 0, -0.42);
        ctx.spine.add(q);
        const leather = ctx.mat(ctx.colors.primary, { roughness: 0.85 });
        ctx.add(q, new THREE.CylinderGeometry(r, r * 0.82, len, 7), leather);
        ctx.add(q, new THREE.CylinderGeometry(r * 1.1, r * 1.1, 0.035, 7), ctx.mat(ctx.colors.trim, { metalness: 0.5, roughness: 0.45 }), 0, len / 2, 0);
        ctx.add(q, new THREE.CylinderGeometry(r * 0.9, r * 0.75, 0.03, 7), ctx.mat(ctx.colors.trim, { metalness: 0.5, roughness: 0.45 }), 0, -len / 2, 0);
        if (fur) ctx.add(q, new THREE.CylinderGeometry(r * 1.25, r * 1.1, 0.07, 8), ctx.mat(ctx.colors.fur ?? '#8a7a64', { roughness: 1 }), 0, len / 2 - 0.06, 0);
        const fm = ctx.mat(ctx.colors.fletch ?? '#d8d0c0');
        for (let i = 0; i < shafts; i++) {
            const a = i * 2.4, x = Math.cos(a) * r * 0.45, z = Math.sin(a) * r * 0.45;
            const f = ctx.add(q, new THREE.BoxGeometry(0.025, 0.1, 0.004), fm, x, len / 2 + 0.07 + (i % 2) * 0.02, z); f.rotation.y = a;
        }
        const strap = ctx.add(ctx.spine, new THREE.BoxGeometry(0.03, 0.62, 0.02), leather, -0.02, 0.3, 0.155); strap.rotation.z = 0.55;
    };
}

export const QUIVER = [
    { id: 'quiver', label: 'Quiver', colors: { primary: '#8b5a2b', trim: '#6a4a2a' }, build: quiver({ shafts: 3 }) },
    { id: 'large_quiver', label: 'Large quiver', colors: { primary: '#6b4423', trim: '#b8a070' }, build: quiver({ r: 0.065, shafts: 6 }) },
    { id: 'hunters_quiver', label: "Hunter's quiver", colors: { primary: '#4a3018', trim: '#d4a84a', fur: '#8a7a64' }, build: quiver({ len: 0.56, r: 0.07, shafts: 9, fur: true }) },
    { id: 'none', label: 'None', build() {} },
];
