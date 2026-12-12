// Crafting stations of the trades (0.63 S5): small code-built models — the forge, the anvil, the tanning rack, the loom,
// the jeweller's bench, the workbench. buildCraftStation(kind) → a Group standing on y = 0, facing +z (the side you
// work from). Flat colours (they batch); the forge's coals glow (emissive, no light: a light per station costs).
import * as THREE from 'three';
import { flat } from '../engine/lib.js';

const WOOD = 0x6e4a2c, DARK = 0x3a2818, STONE = 0x77736c, IRON = 0x3c3f45;
const MAT = {}, mat = c => (typeof c === 'number' ? (MAT[c] ??= flat(c)) : c);   /* one material per colour, shared */
function put(g, geo, c, x, y, z) { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }
function box(g, w, h, d, c, x, y, z, ry = 0) {
    const m = put(g, new THREE.BoxGeometry(w, h, d), c, x, y, z); m.rotation.y = ry; m.receiveShadow = true; return m;
}
const cyl = (g, r0, r1, h, c, x, y, z, seg = 7) => put(g, new THREE.CylinderGeometry(r0, r1, h, seg), c, x, y, z);
const HIDE = new THREE.MeshStandardMaterial({ color: 0x9a6a3e, side: THREE.DoubleSide, flatShading: true });
const GEM = {}, gem = c => (GEM[c] ??= new THREE.MeshStandardMaterial({ color: c, metalness: 0.3, roughness: 0.2, flatShading: true }));
const glow = new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff5a10, emissiveIntensity: 1.6, flatShading: true });

const BUILD = {
    forge(g) {   /* a stone hearth, glowing coals, a hood and chimney; bellows on the side */
        box(g, 1.6, 0.9, 1.1, STONE, 0, 0.45, 0);
        box(g, 1.2, 0.08, 0.7, glow, 0, 0.92, 0.05);
        for (const [x, z] of [[-0.3, 0], [0.2, 0.15], [0.35, -0.1]]) box(g, 0.18, 0.1, 0.16, 0x2a2420, x, 0.98, z, x * 3);
        box(g, 1.7, 0.12, 1.2, 0x5e5a54, 0, 1.95, -0.1);
        const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.8, 0.7, 4, 1).rotateY(Math.PI / 4), mat(0x5e5a54)); hood.position.set(0, 2.35, -0.1); hood.scale.set(1, 1, 0.75); g.add(hood);
        box(g, 0.4, 1.4, 0.4, STONE, 0, 3.3, -0.1);
        for (const x of [-0.75, 0.75]) box(g, 0.14, 1.1, 0.14, DARK, x, 1.45, 0.45);
        box(g, 0.5, 0.18, 0.32, 0x6a4428, 1.05, 0.75, 0.1, 0.3); box(g, 0.3, 0.05, 0.05, DARK, 1.35, 0.78, 0.1, 0.3);   /* bellows */
    },
    anvil(g) {   /* an anvil on a stump, a hammer, a quench tub */
        cyl(g, 0.32, 0.36, 0.55, WOOD, 0, 0.27, 0);
        box(g, 0.28, 0.16, 0.22, IRON, 0, 0.62, 0); box(g, 0.62, 0.16, 0.26, IRON, 0.05, 0.78, 0);
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 6).rotateZ(-Math.PI / 2), mat(IRON)); horn.position.set(0.5, 0.79, 0); g.add(horn);
        box(g, 0.05, 0.05, 0.32, DARK, -0.1, 0.89, 0.1, 0.4); box(g, 0.12, 0.08, 0.08, IRON, -0.16, 0.89, -0.02, 0.4);
        cyl(g, 0.3, 0.26, 0.4, 0x5a3a20, -0.85, 0.2, 0.2, 9); box(g, 0.48, 0.02, 0.48, 0x3a5a6a, -0.85, 0.39, 0.2);
    },
    tanning(g) {   /* a frame with a hide stretched on cords, a scraping beam, a tub */
        for (const x of [-0.9, 0.9]) box(g, 0.12, 2.0, 0.12, WOOD, x, 1.0, -0.2);
        box(g, 2.0, 0.1, 0.1, WOOD, 0, 1.95, -0.2); box(g, 2.0, 0.1, 0.1, WOOD, 0, 0.35, -0.2);
        const hide = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-0.6, -0.55], [-0.7, 0], [-0.55, 0.6], [0, 0.7], [0.55, 0.6], [0.7, 0], [0.6, -0.55], [0, -0.65]].map(([x, y]) => new THREE.Vector2(x, y)))), HIDE);
        hide.position.set(0, 1.15, -0.18); g.add(hide);
        for (const [a, b] of [[[-0.9, 1.7], [-0.55, 1.7]], [[0.9, 1.7], [0.55, 1.7]], [[-0.9, 0.6], [-0.6, 0.6]], [[0.9, 0.6], [0.6, 0.6]]]) box(g, Math.abs(a[0] - b[0]), 0.02, 0.02, 0xd8cca8, (a[0] + b[0]) / 2, a[1], -0.19);
        const beam = box(g, 0.2, 0.2, 1.2, WOOD, 0.6, 0.45, 0.65); beam.rotation.x = 0.4;
        cyl(g, 0.32, 0.28, 0.45, 0x5a3a20, -0.7, 0.22, 0.6, 9); box(g, 0.5, 0.02, 0.5, 0x6a5a3a, -0.7, 0.43, 0.6);
    },
    loom(g) {   /* an upright loom: frame, warp threads, the cloth woven so far, a bench */
        for (const x of [-0.75, 0.75]) { box(g, 0.1, 1.9, 0.1, WOOD, x, 0.95, -0.3); box(g, 0.1, 0.9, 0.1, WOOD, x, 0.45, 0.3); box(g, 0.1, 0.1, 0.7, WOOD, x, 0.9, 0); }
        box(g, 1.6, 0.1, 0.12, DARK, 0, 1.85, -0.3); box(g, 1.6, 0.12, 0.12, DARK, 0, 0.9, 0.3);
        for (let i = 0; i < 14; i++) box(g, 0.012, 0.95, 0.012, 0xe8e0c8, -0.65 + i * 0.1, 1.38, -0.12);
        box(g, 1.34, 0.4, 0.02, 0xc8a46a, 0, 1.0, -0.1);
        box(g, 1.4, 0.06, 0.08, WOOD, 0, 1.15, -0.06);
        box(g, 1.0, 0.08, 0.3, WOOD, 0, 0.45, 0.85); for (const x of [-0.4, 0.4]) box(g, 0.08, 0.42, 0.08, DARK, x, 0.21, 0.85);
    },
    jeweller(g) {   /* a low bench, a lamp, a velvet tray with a few stones, a small anvil */
        box(g, 1.4, 0.08, 0.7, WOOD, 0, 0.85, 0); for (const [x, z] of [[-0.62, -0.28], [0.62, -0.28], [-0.62, 0.28], [0.62, 0.28]]) box(g, 0.08, 0.85, 0.08, DARK, x, 0.42, z);
        box(g, 0.5, 0.03, 0.32, 0x5a1a2a, -0.25, 0.905, 0.05);
        [[0xc8303a, -0.38, 0.0], [0x3a7ac8, -0.25, 0.1], [0x3ac87a, -0.15, -0.02], [0xe8e0ff, -0.3, -0.06]].forEach(([c, x, z]) => { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), gem(c)); s.position.set(x, 0.94, z); g.add(s); });
        box(g, 0.14, 0.08, 0.1, IRON, 0.35, 0.93, 0.05);
        cyl(g, 0.02, 0.02, 0.5, IRON, 0.55, 1.12, -0.2, 5); box(g, 0.16, 0.1, 0.12, 0xe0c060, 0.5, 1.38, -0.12);
        box(g, 0.5, 0.35, 0.3, DARK, 0.2, 1.06, -0.22);
    },
    workbench(g) {   /* a heavy bench with a vise, planks, a saw and a bow stave */
        box(g, 1.8, 0.12, 0.8, WOOD, 0, 0.88, 0); for (const [x, z] of [[-0.8, -0.32], [0.8, -0.32], [-0.8, 0.32], [0.8, 0.32]]) box(g, 0.12, 0.85, 0.12, DARK, x, 0.42, z);
        box(g, 1.6, 0.06, 0.6, WOOD, 0, 0.2, 0);
        box(g, 0.2, 0.18, 0.16, IRON, 0.75, 1.0, 0.3);
        box(g, 0.9, 0.04, 0.16, 0xa07a4a, -0.3, 0.96, -0.1, 0.1);
        box(g, 0.5, 0.02, 0.12, 0xb8bcc4, 0.2, 0.95, 0.15, -0.3);
        const stave = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.025, 4, 12, Math.PI * 0.7), mat(0x8a5e36)); stave.position.set(-0.2, 1.5, -0.38); stave.rotation.z = Math.PI * 0.15; g.add(stave);
    },
};
export function buildCraftStation(kind) {
    const g = new THREE.Group(); BUILD[kind]?.(g); g.userData.station = kind; return g;
}
