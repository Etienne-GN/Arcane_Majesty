// Round shading on the same triangles: a corner is smoothed only with the faces that turn less than ~65° from its own, so real
// edges stay sharp. Used by the animals (softBeasts.js) and the characters lit round (models/v2/eldrin_new.js).
import * as THREE from 'three';

const CREASE = Math.cos(65 * Math.PI / 180), done = new WeakSet();
export function softNormals(geo) {
    if (done.has(geo)) return; done.add(geo);
    const p = geo.attributes.position, n = p.count, F = new Float32Array(n), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), at = new Map();
    for (let i = 0; i < n; i += 3) {
        a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);   /* (its length: twice the face's area — a big face counts more) */
        F.set([b.x, b.y, b.z], i);
        for (let k = i; k < i + 3; k++) { const key = `${Math.round(p.getX(k) * 2000)},${Math.round(p.getY(k) * 2000)},${Math.round(p.getZ(k) * 2000)}`; const l = at.get(key); if (l) l.push(k); else at.set(key, [k]); }
    }
    const N = new Float32Array(n * 3), face = k => k - k % 3;
    for (const l of at.values()) for (const k of l) {
        const f = face(k), fx = F[f], fy = F[f + 1], fz = F[f + 2], fl = Math.hypot(fx, fy, fz) || 1; let x = 0, y = 0, z = 0;
        for (const j of l) { const g = face(j), gx = F[g], gy = F[g + 1], gz = F[g + 2], gl = Math.hypot(gx, gy, gz) || 1; if ((fx * gx + fy * gy + fz * gz) / (fl * gl) > CREASE) { x += gx; y += gy; z += gz; } }
        const s = Math.hypot(x, y, z) || 1; N[k * 3] = x / s; N[k * 3 + 1] = y / s; N[k * 3 + 2] = z / s;
    }
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
}
