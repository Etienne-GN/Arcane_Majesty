// A lighter shape for the shadow only (2026-12-29, the heavy views): the sun's shadow map drew every crown whole a second
// time — a quarter to half of a wooded view's triangles. The light shape's triangles are kept at the end of the same
// geometry, past what the picture draws; the shadow pass draws those instead. No more objects, no more draw calls.
import * as THREE from 'three';

/** geo (drawn) with lite (its shadow) behind it, drawn in a little so a crown is not shaded by its own stand-in. */
export function liteShadow(geo, lite, shrink = 0.9) {
    const a = geo.index ? geo.toNonIndexed() : geo, b = (lite.index ? lite.toNonIndexed() : lite.clone()), n = a.attributes.position.count, m = b.attributes.position.count, out = new THREE.BufferGeometry();
    b.computeBoundingBox(); const c = b.boundingBox.getCenter(new THREE.Vector3()); b.translate(-c.x, -c.y, -c.z).scale(shrink, shrink, shrink).translate(c.x, c.y, c.z);
    for (const [name, at] of Object.entries(a.attributes)) {
        const o = b.attributes[name], arr = new Float32Array((n + m) * at.itemSize); arr.set(at.array.subarray(0, n * at.itemSize)); if (o && o.itemSize === at.itemSize) arr.set(o.array.subarray(0, m * at.itemSize), n * at.itemSize);
        out.setAttribute(name, new THREE.BufferAttribute(arr, at.itemSize));
    }
    out.setDrawRange(0, n); out.userData = { ...geo.userData, shadowRange: [n, m] };
    return out;
}
const before = (r, o, cam, shadowCam, g) => { const s = g.userData.shadowRange; if (s) g.setDrawRange(s[0], s[1]); };
const after = (r, o, cam, shadowCam, g) => { const s = g.userData.shadowRange; if (s) g.setDrawRange(0, s[0]); };
THREE.InstancedMesh.prototype.onBeforeShadow = before; THREE.InstancedMesh.prototype.onAfterShadow = after;
