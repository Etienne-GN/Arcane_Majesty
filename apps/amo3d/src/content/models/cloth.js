// Hanging cloth (2026-12-16, the user: "capes are flat and go through the bodies … they should act like the whip"): a
// grid of points in the character's own space, falling under gravity and held to their lengths as the whip's lash is
// (character.js stepRope), its top row pinned to the body each frame, pushed out of the body's capsules (the torso, the
// hips, the legs, the upper arms) so it drapes over the back and the legs instead of passing through them. Running,
// the air lifts it out behind. One mesh, its positions rewritten each frame (a few dozen points: cheap).
import * as THREE from 'three';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _ab = new THREE.Vector3();

/**
 * spec: {
 *   pins(out[]): writes the top row's points (root space) — called every frame
 *   cols, rows, len (m, top to hem), flare (the hem's width / the top's), stiff (0..1, the bend's hold)
 *   colors: { top, body, hem } (css colours; hem: a band along the last row, optional)
 *   lift (how much the air raises it running: 1 a cape, 0.4 hair)
 * }
 * capsules(): [{ a, b, r }] in root space, read each frame (the body's)
 */
export function createCloth(root, spec, capsules) {
    const C = spec.cols, R = spec.rows, N = C * R, seg = spec.len / (R - 1);
    const p = Array.from({ length: N }, () => new THREE.Vector3()), q = Array.from({ length: N }, () => new THREE.Vector3());
    const top = Array.from({ length: C }, () => new THREE.Vector3());
    // the geometry: a grid, the colours by row (the hem a band of its own)
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), idx = [];
    const cTop = new THREE.Color(spec.colors.top ?? spec.colors.body), cBody = new THREE.Color(spec.colors.body), cHem = new THREE.Color(spec.colors.hem ?? spec.colors.body);
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const k = r * C + c, cc = r === 0 ? cTop : r === R - 1 ? cHem : cBody; col.set([cc.r, cc.g, cc.b], k * 3); }
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) { const a = r * C + c; idx.push(a, a + C, a + 1, a + 1, a + C, a + C + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: spec.rough ?? 0.9, side: THREE.DoubleSide }));
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.cloth = true;
    root.add(mesh);
    // rest lengths: down a column, across a row (wider toward the hem), and every other point down (the bend)
    const across = r => { spec.pins(top); return top[0].distanceTo(top[1]) * (1 + ((spec.flare ?? 1) - 1) * (r / (R - 1))); };
    const wide = Array.from({ length: R }, (_, r) => across(r));
    let init = false;
    function place() {   // hanging straight down from the pins, a little behind
        spec.pins(top);
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const k = r * C + c; p[k].copy(top[c]); p[k].y -= r * seg; p[k].z -= r * seg * 0.15; q[k].copy(p[k]); }
        init = true;
    }
    function collide(v) {
        for (const { a, b, r } of capsules()) {
            _ab.subVectors(b, a); const L2 = _ab.lengthSq() || 1e-9, t = Math.max(0, Math.min(1, _d.subVectors(v, a).dot(_ab) / L2));
            _a.copy(a).addScaledVector(_ab, t); _d.subVectors(v, _a); const D = _d.length();
            if (D < r) { if (D < 1e-6) _d.set(0, 0, -1); else _d.multiplyScalar(1 / D); v.copy(_a).addScaledVector(_d, r); }
        }
    }
    function link(i, j, L, w = 1) {
        _d.subVectors(p[j], p[i]); const D = _d.length() || 1e-6, k = ((D - L) / D) * 0.5 * w;
        const pi = i < C, pj = j < C;   /* (the top row is pinned) */
        if (pi && pj) return;
        if (pi) p[j].addScaledVector(_d, -2 * k); else if (pj) p[i].addScaledVector(_d, 2 * k); else { p[i].addScaledVector(_d, k); p[j].addScaledVector(_d, -k); }
    }
    return {
        mesh,
        step(dt, { amp = 0, run = 0, air = 0 } = {}) {
            if (!init) place();
            spec.pins(top);
            const h = Math.min(dt, 1 / 30), gy = -9.8 * h * h, back = -(amp * 0.6 + run * 1.6 + air * 1.2) * (spec.lift ?? 1) * h * h * 9.8;
            for (let c = 0; c < C; c++) { p[c].copy(top[c]); q[c].copy(top[c]); }
            for (let k = C; k < N; k++) {
                const r = (k / C) | 0;
                _d.subVectors(p[k], q[k]).multiplyScalar(0.96); q[k].copy(p[k]); p[k].add(_d); p[k].y += gy;
                p[k].z += back * (r / (R - 1));   /* (the air of running: the hem lifted most) */
                if (p[k].y < 0.02) { p[k].y = 0.02; q[k].x += (p[k].x - q[k].x) * 0.5; q[k].z += (p[k].z - q[k].z) * 0.5; }
            }
            const stiff = spec.stiff ?? 0.5;
            for (let it = 0; it < 6; it++) {
                for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
                    const k = r * C + c;
                    if (r < R - 1) link(k, k + C, seg);
                    if (c < C - 1) link(k, k + 1, wide[r]);
                    if (r < R - 2) link(k, k + 2 * C, seg * 2, stiff);
                }
                if (it % 2) for (let k = C; k < N; k++) collide(p[k]);   /* (every other pass, the last one included: half the tests) */
            }
            for (let k = 0; k < N; k++) pos.set([p[k].x, p[k].y, p[k].z], k * 3);
            geo.attributes.position.needsUpdate = true;
        },
        reset() { init = false; },
        dispose() { mesh.removeFromParent(); geo.dispose(); mesh.material.dispose(); },
    };
}

// A hanging chain of joints (2026-12-16: long hair, "as the whip"): bones nested from a pinned first one; a rope of points
// through them falls, swings and is pushed off the body's capsules (each point held `thick` out from them: the hair's
// volume lies behind its chain), then each bone is turned to point along its stretch of rope. tip: the last bone's end,
// in its own frame.
const _m = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _u = new THREE.Vector3(), _w = new THREE.Vector3(), _f = new THREE.Vector3();
export function createChain(root, bones, tip, { thick = 0.1, lift = 0.4, ref = null } = {}) {
    const n = bones.length, p = Array.from({ length: n + 1 }, () => new THREE.Vector3()), q = Array.from({ length: n + 1 }, () => new THREE.Vector3());
    const off = bones.map((b, k) => (k < n - 1 ? bones[k + 1].position.clone() : tip.clone())), L = off.map(o => o.length());
    let init = false;
    return {
        step(dt, caps, { run = 0, amp = 0, air = 0 } = {}, rootInv) {   /* (rootInv: the root's inverse, the matrices current — set by the character once a frame) */
            const wpos = (o, v) => v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(rootInv);
            if (!init) { for (let k = 0; k < n; k++) wpos(bones[k], p[k]); p[n].copy(tip).applyMatrix4(bones[n - 1].matrixWorld).applyMatrix4(rootInv); for (let k = 0; k <= n; k++) q[k].copy(p[k]); init = true; }
            wpos(bones[0], p[0]); q[0].copy(p[0]);
            // the body's back: its forward axis (ref: the spine, so a turned head does not swing it) turned to the root, flattened
            _f.set(0, 0, 1).transformDirection((ref ?? bones[0].parent).matrixWorld).transformDirection(rootInv); _f.y = 0; if (_f.lengthSq() < 1e-6) _f.set(0, 0, 1); _f.normalize();
            const h = Math.min(dt, 1 / 30), gy = -9.8 * h * h, back = (amp * 0.5 + run * 1.4 + air) * lift * 9.8 * h * h;
            for (let k = 1; k <= n; k++) { _d.subVectors(p[k], q[k]).multiplyScalar(0.94); q[k].copy(p[k]); p[k].add(_d); p[k].y += gy; p[k].addScaledVector(_f, -back * k / n); }
            for (let it = 0; it < 5; it++) {
                p[0].copy(q[0]);
                for (let k = 0; k < n; k++) { _d.subVectors(p[k + 1], p[k]); const D = _d.length() || 1e-6, c = (D - L[k]) / D; if (k === 0) p[1].addScaledVector(_d, -c); else { p[k].addScaledVector(_d, c * 0.5); p[k + 1].addScaledVector(_d, -c * 0.5); } }
                for (let k = 1; k <= n; k++) {   /* (the hair's inner side kept on the body's surface) */
                    _w.copy(p[k]).addScaledVector(_f, -thick * 0.6);
                    for (const { a, b, r } of caps) {
                        _ab.subVectors(b, a); const L2 = _ab.lengthSq() || 1e-9, t = Math.max(0, Math.min(1, _d.subVectors(_w, a).dot(_ab) / L2));
                        _a.copy(a).addScaledVector(_ab, t); _d.subVectors(_w, _a); const D = _d.length();
                        if (D < r) { if (D < 1e-6) _d.copy(_f).negate(); else _d.multiplyScalar(1 / D); _w.copy(_a).addScaledVector(_d, r); }
                    }
                    p[k].copy(_w).addScaledVector(_f, thick * 0.6);
                }
            }
            // each bone along its stretch
            for (let k = 0; k < n; k++) {
                const b = bones[k];
                _u.copy(off[k]).transformDirection(b.matrixWorld);   /* (its stretch now, in the world) */
                _w.subVectors(p[k + 1], p[k]); _w.transformDirection(root.matrixWorld);
                _q.setFromUnitVectors(_u, _w);
                b.matrixWorld.decompose(_m, _q2, _s); _q2.premultiply(_q);
                b.parent.matrixWorld.decompose(_m, _q, _s); b.quaternion.copy(_q.invert().multiply(_q2));
                b.updateMatrixWorld(true);   /* (its few joints below) */
            }
        },
        reset() { init = false; },
    };
}
