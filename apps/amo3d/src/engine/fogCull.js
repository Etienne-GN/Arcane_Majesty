// What the fog hides whole is not drawn (2026-12-26: from the glade, Thaloria's harbour, boats and lower streets were ~140 draws
// of nothing but fog colour). A thing is left out when all of it lies past the fog's far end along the view and it does not
// rise above the horizon: a mountain or the Citadel keeps its pale outline against the sky. It asks inside three's own
// "is it in view?" test, so nothing is hidden or shown by hand, and it follows the weather's fog by itself.
// Only for the game's own renderer (installFogCull), only while it draws a scene with a fog; unfogged materials are never left out,
// nor the land itself (material.userData.horizon: its far edge is the horizon's own line).
import * as THREE from 'three';

export const fogCull = { on: true, skipped: 0 };
const RISE = 0.035;   // (how far above eye level, over its distance, a thing may reach and still be left out: ~2°)
let active = false, far = 0;
const eye = new THREE.Vector3(), dir = new THREE.Vector3(), s = new THREE.Sphere();
const fogged = m => (Array.isArray(m) ? m.every(fogged) : m?.fog === true && !m.userData.horizon);

const inView = THREE.Frustum.prototype.intersectsObject;
THREE.Frustum.prototype.intersectsObject = function (o) {
    if (!inView.call(this, o)) return false;
    if (!active || !fogged(o.material)) return true;
    const b = o.boundingSphere ?? o.geometry?.boundingSphere; if (!b) return true;
    s.copy(b).applyMatrix4(o.matrixWorld);
    const x = s.center.x - eye.x, y = s.center.y - eye.y, z = s.center.z - eye.z;
    if (x * dir.x + y * dir.y + z * dir.z - s.radius < far) return true;
    const own = !o.isInstancedMesh && !o.isSkinnedMesh; if (own && !o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox, top = own ? bb.max.y * o.matrixWorld.elements[5] + o.matrixWorld.elements[13] - eye.y : y + s.radius;   /* (a wide low sheet: its box tells its height, its sphere does not; the world's pieces stand upright) */
    if (top > RISE * Math.hypot(x, z)) return true;
    fogCull.skipped++;
    return false;
};
export function installFogCull(renderer) {
    const render = renderer.render.bind(renderer);
    renderer.render = (scene, camera) => {
        active = fogCull.on && !!scene.fog?.isFog && !!camera.isPerspectiveCamera; fogCull.skipped = 0;
        if (active) { camera.updateMatrixWorld(); far = scene.fog.far + 2; eye.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(dir); }
        try { render(scene, camera); } finally { active = false; }
    };
}
