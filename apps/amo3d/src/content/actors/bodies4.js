// The water's creatures (2026-12-06, TODO §5 "still to do: the water creatures, cave fish and shark"): bodies that swim.
// Same contract as bodies2/3.js — { root, parts } — with parts.kind 'swim': beast.js keeps them in deep water (map.swimming),
// at the surface's depth (parts.depth), their tail beating (parts.tail) and their body swaying; a shark hunts only what is
// in the water with it. Built in code, shaped in the Sculptor through their mob_<type> layer, as every mob.
//   shark — a grey hunter of the southern sea, its fin cutting the water
//   cave_fish — a small pale fish of still dark water, a faint glow along its flank; harmless
import * as THREE from 'three';

const flat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.6, ...o });

export const NAMES4 = { shark: 'Shark', cave_fish: 'Cave Fish' };
export const PLATE4 = { shark: 1.6, cave_fish: 0.9 };

// a fin: a flat triangle with a little thickness (nothing too thin)
function fin(pts, th, m) {
    const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.translate(0, 0, -th / 2);
    return new THREE.Mesh(g, m);
}

export function body4(type) {
    if (!NAMES4[type]) return null;
    const root = new THREE.Group(), parts = { kind: 'swim' };
    const add = (o, parent = root) => { o.castShadow = true; parent.add(o); return o; };
    const body = new THREE.Group(); root.add(body); parts.body = body;
    if (type === 'shark') {   // ~3 m: a torpedo, grey-blue above and pale below, a tall dorsal fin, a crescent tail
        const top = flat(0x5a6a78), belly = flat(0xd8dcd8), dark = flat(0x1a1a1e);
        const hull = add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), top), body); hull.scale.set(0.62, 0.58, 2.6);
        const under = add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), belly), body); under.scale.set(0.6, 0.56, 2.5);
        const snout = add(new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.7, 10).rotateX(Math.PI / 2), top), body); snout.position.set(0, -0.02, 1.48); snout.scale.y = 0.72;
        for (const s of [1, -1]) {
            add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), dark), body).position.set(s * 0.2, 0.06, 1.15);   // the eyes
            for (let g = 0; g < 4; g++) add(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.16, 0.025), dark), body).position.set(s * 0.29, -0.02, 0.78 - g * 0.08);   // the gills
            const pec = add(fin([[0, 0], [0.75, -0.42], [0.55, -0.48], [0, -0.18]], 0.04, top), body);   // the pectoral fins, out and back
            pec.position.set(s * 0.24, -0.16, 0.62); pec.rotation.set(0, s > 0 ? -Math.PI / 2 - 0.35 : Math.PI / 2 + 0.35, s * 0.45);
        }
        const dors = add(fin([[0, 0], [-0.25, 0.62], [-0.45, 0.6], [-0.6, 0]], 0.05, top), body); dors.position.set(0, 0.24, 0.32); dors.rotation.y = -Math.PI / 2;   // the dorsal fin
        add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.22), dark), body).position.set(0, -0.1, 1.38);   // the mouth
        // the tail: its own joint, beating side to side
        const tail = new THREE.Group(); tail.position.z = -1.2; body.add(tail); parts.tail = tail;
        const stem = add(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 8).rotateX(-Math.PI / 2), top), tail); stem.position.z = -0.3; stem.scale.y = 0.75;
        const fluke = add(fin([[0, 0], [-0.35, 0.72], [-0.48, 0.66], [-0.2, 0.05], [-0.4, -0.42], [-0.28, -0.44], [0, -0.05]], 0.04, top), tail);
        fluke.position.z = -0.55; fluke.rotation.y = -Math.PI / 2;
        parts.depth = 0.55;   // just under: the dorsal fin breaks the water
        parts.size = 1.5;
    } else {   // cave fish: ~0.4 m, pale and blind, a cold glow along the flank
        const pale = flat(0xc8d8e0, { emissive: 0x4a8aaa, emissiveIntensity: 0.35 }), lit = new THREE.MeshBasicMaterial({ color: 0x8ae0ff, toneMapped: false });
        const hull = add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), pale), body); hull.scale.set(0.7, 1, 2.1);
        for (const s of [1, -1]) add(new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.02, 0.26), lit), body).position.set(s * 0.068, 0.0, 0);   // the glowing line
        const dors = add(fin([[0, 0], [-0.05, 0.08], [-0.16, 0.06], [-0.2, 0]], 0.012, pale), body); dors.position.set(0, 0.08, 0.06); dors.rotation.y = -Math.PI / 2;
        const tail = new THREE.Group(); tail.position.z = -0.2; body.add(tail); parts.tail = tail;
        const fluke = add(fin([[0, 0], [-0.14, 0.1], [-0.11, 0], [-0.14, -0.1]], 0.012, pale), tail); fluke.rotation.y = -Math.PI / 2;
        parts.depth = 0.22;
        parts.size = 0.4;
    }
    // (beast.js lights parts.eyes on the wind-up; a fish's own eyes are dark, so the light is a hidden stand-in)
    parts.eyes = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), new THREE.MeshBasicMaterial({ color: 0x000000 })); parts.eyes.visible = false; root.add(parts.eyes);
    return { root, parts };
}
