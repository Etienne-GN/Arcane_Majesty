// The Citadel of Thaloria — the great library-palace on the cliff over the river, after the Eldoria's Prophecy cover
// (docs/3d/places/CITADEL.md). The shape: citadelShape.js; its base is at y = 0, the great door facing +z. The arches
// under its terrace belong to the land: content/world/eldoria.js (Fall 1).
import * as THREE from 'three';
import { citadelShape } from './citadelShape.js';
import { pickQuality } from '../../engine/quality.js';

const mats = {}, shapes = {};
// A shape's two meshes. `set`: its own materials — a place's are trimmed to its outline (stream.js shapeClip), and the
// arches under the terrace stand outside it.
export function citadelMeshes(shape, set = 'palace') {
    const { solid, glow } = mats[set] ??= {
        solid: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, flatShading: true, roughness: 0.88 }),
        glow: new THREE.MeshStandardMaterial({ color: 0xffd890, emissive: 0xffb050, emissiveIntensity: 1.1, roughness: 0.9 }),
    };
    const g = new THREE.Group(), a = new THREE.Mesh(shape.solid, solid), b = new THREE.Mesh(shape.glow, glow);
    a.castShadow = a.receiveShadow = true; g.add(a); if (shape.glow.attributes.position.count) g.add(b);
    return g;
}
export function buildCitadel() {
    const low = pickQuality().treeDetail === 0;
    return citadelMeshes(shapes[low] ??= citadelShape({ low }));
}
