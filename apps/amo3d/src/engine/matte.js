// Matte materials drawn as Lambert (2026-12-10, the S8 pass: fewer distinct shaders, less work a pixel).
// Most of the game's MeshStandardMaterials are matte — flat-shaded walls, roofs, creatures, props (roughness 0.85–1, no
// metal): drawn by the standard shader they look all but the same as Lambert, cost more a pixel, and each set of flags
// is one more shader to compile. A matte standard material is turned into a Lambert IN PLACE when its mesh joins a scene
// (the same object: code that keeps it and changes it later — windows lit at dusk, a glow that pulses — still works).
// Shiny ones (water, metal: roughness < 0.5, metalness > 0.15, an env map) keep the standard shader.
import * as THREE from 'three';

const LAMBERT = THREE.MeshLambertMaterial.prototype;
export function toLambert(m) {
    if (!m?.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.userData.keepStandard) return;
    if (m.roughness < 0.5 || m.metalness > 0.15 || m.envMap || m.roughnessMap || m.metalnessMap) return;
    delete m.isMeshStandardMaterial; delete m.roughness; delete m.metalness; delete m.roughnessMap; delete m.metalnessMap;
    m.defines = m.defines && 'LOOK_CUT' in m.defines ? { LOOK_CUT: '' } : {};   /* (a crown stays one the hero is seen through) */
    Object.setPrototypeOf(m, LAMBERT);
    m.isMeshLambertMaterial = true; m.type = 'MeshLambertMaterial';
    m.specularMap = null; m.combine = THREE.MultiplyOperation; m.reflectivity = 1; m.refractionRatio = 0.98;
    m.needsUpdate = true;
}
const visit = o => { const m = o.material; if (!m) return; if (Array.isArray(m)) for (let i = 0; i < m.length; i++) toLambert(m[i]); else toLambert(m); };

let installed = false;
export function installMatte() {   // (the game only: the Sculptor keeps its materials)
    if (installed) return; installed = true;
    const baseAdd = THREE.Object3D.prototype.add;
    THREE.Object3D.prototype.add = function (...objs) {
        const r = baseAdd.apply(this, objs);
        for (let i = 0; i < objs.length; i++) { const o = objs[i]; if (o?.isObject3D) { if (o.children.length) o.traverse(visit); else visit(o); } }
        return r;
    };
}
