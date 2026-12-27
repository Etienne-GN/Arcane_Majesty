// Softer animals (2026-12-26, the user: "do 1-4" — the boar looked very angular beside the new trees): the same bodies and the
// same triangles, lit as round flesh. A corner is smoothed only with the faces that turn less than ~65° from its own, so ears,
// hooves and jaws keep their edges. One animal at a time near you; Options › Graphics › Look › Animals turns them back.
// Which bodies: userData.beast (content/models/v2/creatures.js — wolf, horse, the animals, birds, deer, spiders).
import * as THREE from 'three';
import { look, forcedLook } from './look.js';

const CREASE = Math.cos(65 * Math.PI / 180), done = new WeakSet();
export function softNormals(geo, deg = 0) {   // (deg: a body's own limit — the horse keeps its planes)
    if (done.has(geo)) return; done.add(geo);
    const p = geo.attributes.position, n = p.count, F = new Float32Array(n), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), at = new Map(), crease = deg ? Math.cos(deg * Math.PI / 180) : CREASE;
    for (let i = 0; i < n; i += 3) {
        a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);   /* (its length: twice the face's area — a big face counts more) */
        F.set([b.x, b.y, b.z], i);
        for (let k = i; k < i + 3; k++) { const key = `${Math.round(p.getX(k) * 2000)},${Math.round(p.getY(k) * 2000)},${Math.round(p.getZ(k) * 2000)}`; const l = at.get(key); if (l) l.push(k); else at.set(key, [k]); }
    }
    const N = new Float32Array(n * 3), face = k => k - k % 3;
    for (const l of at.values()) for (const k of l) {
        const f = face(k), fx = F[f], fy = F[f + 1], fz = F[f + 2], fl = Math.hypot(fx, fy, fz) || 1; let x = 0, y = 0, z = 0;
        for (const j of l) { const g = face(j), gx = F[g], gy = F[g + 1], gz = F[g + 2], gl = Math.hypot(gx, gy, gz) || 1; if ((fx * gx + fy * gy + fz * gz) / (fl * gl) > crease) { x += gx; y += gy; z += gz; } }
        const s = Math.hypot(x, y, z) || 1; N[k * 3] = x / s; N[k * 3 + 1] = y / s; N[k * 3 + 2] = z / s;
    }
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
}
function dress(root, want) {
    let any = false;
    root.traverse(o => {
        if (!o.userData.beast || !!o.userData.soft === want) return;
        o.userData.soft = want; any = true;
        if (want) softNormals(o.geometry, o.userData.crease);
        for (const m of [].concat(o.material)) if ('flatShading' in m && !m.isMeshBasicMaterial) { m.flatShading = !want; m.needsUpdate = true; }
    });
    return any;
}
let t = 0;
export function stepBeasts(dt, roots, P) {
    if ((t -= dt) > 0) return; t = 0.15;
    const want = look.on('beasts'); if (want && look.k <= 0) return;
    const all = !!forcedLook();   /* (a test or the measure: everything at once) */
    for (const r of roots) if (r?.visible && Math.hypot(r.matrixWorld.elements[12] - P.x, r.matrixWorld.elements[14] - P.z) < 70 && dress(r, want) && !all) return;
}
