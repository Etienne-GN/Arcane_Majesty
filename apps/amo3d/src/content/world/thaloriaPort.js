// Thaloria's port (0.69 R5, the user's picture: docks and boats on the river): below the Lower Town, on the
// Silverrun's left bank, a stone wharf built out to the deep water, timber jetties off it, boats moored, a crane,
// bollards, cargo, and a covered wagon unloading. The wharf is land (portFill, eldoria.js worldHeights); the rest a
// world object (eldoria.js).
import * as THREE from 'three';
import { flat } from '../../engine/lib.js';
import { buildBoat, buildSailboat } from '../models/horse.js';
import { buildCart } from '../../game/cart.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Every mesh under root, in root's parent frame, its material's colour baked into vertex colours: one mesh, one draw
// (the moored boats and the wagon: ~60 parts drawn as one)
function mergeColoured(root) {
    root.updateMatrixWorld(true); const geos = [];
    root.traverse(o => {
        if (!o.isMesh || !o.visible) return;
        let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
        g.applyMatrix4(o.matrixWorld);
        const col = o.material.color ?? new THREE.Color(1, 1, 1), src = o.geometry.attributes.color, n = g.attributes.position.count, a = new Float32Array(n * 3);
        const srcN = src ? (o.geometry.index ? o.geometry.toNonIndexed().attributes.color : src) : null;
        for (let i = 0; i < n; i++) { if (srcN) a.set([srcN.getX(i) * col.r, srcN.getY(i) * col.g, srcN.getZ(i) * col.b], i * 3); else a.set([col.r, col.g, col.b], i * 3); }
        g.setAttribute('color', new THREE.BufferAttribute(a, 3)); geos.push(g);
    });
    const m = new THREE.Mesh(mergeGeometries(geos), flat(0xffffff, { vertexColors: true, side: THREE.DoubleSide })); m.geometry.computeVertexNormals(); m.castShadow = m.receiveShadow = true;
    return m;
}

const X0 = 1384, X1 = 1458, BACK = -1648, FRONT = -1630, TOP = 2.35, WATER = -2;   /* (world metres: the wharf's ends, its back on the bank, its face on the river; its top at the Lower Town's plain) */

// the wharf's fill: level with the plain out to its face, the ends easing back into the bank
export function portFill(h, x, z) {
    if (x < X0 - 10 || x > X1 + 10 || z < BACK - 4 || z > FRONT + 0.6) return h;
    const end = Math.min(x - X0, X1 - x), round = end < 6 ? 6 - Math.sqrt(Math.max(0, 36 - (6 - end) ** 2)) : 0;   /* (its corners rounded, 6 m) */
    if (z > FRONT + 0.4 - round || end < 0) return h;
    return Math.max(h, TOP);
}

export function buildThaloriaPort(H, addWall) {
    const g = new THREE.Group(), v = [], c = [];
    const STONE = new THREE.Color('#948a78'), CAP = new THREE.Color('#aaa18e'), PLANK = new THREE.Color('#7a5a3a'), PILE = new THREE.Color('#4a3622'), IRON = new THREE.Color('#2e2e32'), CLOTH = new THREE.Color('#d8cdb0'), CRATE = new THREE.Color('#8a6a44');
    const box3 = (x, y, z, w, h, d, ry, col, rx = 0) => { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(); if (rx) b.rotateX(rx); b.rotateY(ry); b.translate(x, y + h / 2, z); const p = b.attributes.position.array; for (let i = 0; i < p.length; i += 3) { v.push(p[i], p[i + 1], p[i + 2]); c.push(col.r, col.g, col.b); } };
    const cyl3 = (x, y, z, r, h, col, seg = 7) => { const b = new THREE.CylinderGeometry(r, r, h, seg).toNonIndexed(); b.translate(x, y + h / 2, z); const p = b.attributes.position.array; for (let i = 0; i < p.length; i += 3) { v.push(p[i], p[i + 1], p[i + 2]); c.push(col.r, col.g, col.b); } };
    // the face: ashlar from the bed up to the coping, its rounded ends
    for (let x = X0; x < X1; x += 2) {
        const bed = Math.min(H(x + 1, FRONT + 3), WATER - 1.5) - 1;
        box3(x + 1, bed, FRONT + 0.2, 2.05, TOP - bed, 0.8, 0, STONE);
        box3(x + 1, TOP, FRONT + 0.1, 2.05, 0.22, 1.1, 0, CAP);
    }
    addWall?.({ ax: X0, az: FRONT + 0.2, bx: X1, bz: FRONT + 0.2, r: 0.4, kind: 'wall', y0: TOP - 0.2, y1: TOP + 0.3, top: TOP + 0.3 });   /* (a kerb: nobody steps off by mistake; the jetties' stairs are the way down) */
    for (const ex of [X0, X1]) box3(ex, Math.min(H(ex, FRONT + 3), WATER - 1.5) - 1, FRONT - 2.5, 0.9, TOP - Math.min(H(ex, FRONT + 3), WATER - 1.5) + 1, 6, 0, STONE);
    // bollards along the coping
    for (let x = X0 + 5; x < X1 - 3; x += 9) { cyl3(x, TOP, FRONT - 0.5, 0.2, 0.55, IRON); cyl3(x, TOP + 0.55, FRONT - 0.5, 0.26, 0.08, IRON); }
    // three jetties out into the river: piles, a plank deck just above the water, stairs down from the wharf
    const JET = [1398, 1421, 1444], DECK = WATER + 0.9, LEN = 15;
    for (const jx of JET) {
        for (let k = 0; k * 3 <= LEN; k++) for (const sd of [-1, 1]) { const z = FRONT + 1 + k * 3, bed = H(jx + sd * 1.3, z) - 0.5; cyl3(jx + sd * 1.3, bed, z, 0.16, DECK + 0.7 - bed, PILE); }
        for (let z = FRONT + 0.6; z < FRONT + LEN + 1; z += 0.55) box3(jx, DECK, z, 2.9, 0.1, 0.48, 0, PLANK);
        for (const sd of [-1, 1]) box3(jx + sd * 1.4, DECK + 0.1, FRONT + 1 + LEN / 2, 0.14, 0.14, LEN, 0, PILE);
        for (let s = 0; s < 8; s++) { const y = TOP - (s + 1) * (TOP - DECK) / 8; box3(jx + 2.3, y, FRONT + 0.4 + s * 0.45, 1.1, 0.12, 0.45, 0, PLANK); }   /* (the stair down, beside the jetty) */
        addWall?.({ ax: jx - 1.5, az: FRONT + 0.8, bx: jx - 1.5, bz: FRONT + LEN + 1, r: 0.25, kind: 'wall', y0: WATER - 3, y1: DECK + 0.4, top: DECK + 0.4 });
    }
    // the crane: a timber post, a jib, a rope and a hook
    { const x = X0 + 30, z = FRONT - 2.2; box3(x, TOP, z, 0.5, 6.5, 0.5, 0, PILE); box3(x, TOP + 6.1, z + 2.2, 0.32, 0.32, 5, 0, PILE); box3(x, TOP + 3.2, z + 4.4, 0.04, 2.9, 0.04, 0, IRON); box3(x, TOP + 3.0, z + 4.4, 0.3, 0.25, 0.3, 0, IRON); box3(x, TOP + 4.2, z + 1.2, 0.2, 0.2, 2.4, 0, PILE, -0.8);
        addWall?.({ x, z, r: 0.5, kind: 'wall', y0: TOP - 1, y1: TOP + 6 }); }
    // cargo: crates and barrels in heaps on the wharf
    const rnd = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(7);
    for (const [hx, hz] of [[X0 + 12, FRONT - 4.5], [X0 + 37, FRONT - 6], [X0 + 55, FRONT - 3.8], [X0 + 66, FRONT - 7]]) {
        for (let i = 0; i < 6; i++) { const x = hx + (rnd() - 0.5) * 4, z = hz + (rnd() - 0.5) * 2.5; rnd() < 0.5 ? box3(x, TOP, z, 0.9, 0.8, 0.9, rnd() * 3, CRATE) : cyl3(x, TOP, z, 0.38, 0.95, PILE, 8); }
        box3(hx, TOP + 0.8, hz, 0.8, 0.7, 0.8, 0.4, CRATE);
        addWall?.({ x: hx, z: hz, r: 2.2, kind: 'wall', y0: TOP - 1, y1: TOP + 1.6 });
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, flat(0xffffff, { vertexColors: true })); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
    // the boats, moored: rowboats beside the jetties, two sailing boats off the wharf; they ride the water gently
    const fleet = new THREE.Group();
    const moor = (b, x, z, ry) => { b.root.position.set(x, WATER + 0.05, z); b.root.rotation.y = ry; b.update?.(0, 0); fleet.add(b.root); };
    moor(buildBoat(), JET[0] + 3.0, FRONT + 9, 0.05); moor(buildBoat(), JET[1] - 3.0, FRONT + 12, -0.08); moor(buildBoat(), JET[2] + 3.0, FRONT + 6, 0.1);
    moor(buildSailboat({ sail: 0xe8dcc0, trim: 0x8a3a2a }), JET[1] + 4.6, FRONT + 11, 0.02); moor(buildSailboat({ sail: 0xd8d0c0, trim: 0x2a4a6a }), X1 + 6, FRONT + 6, Math.PI / 2 + 0.1);
    const moored = mergeColoured(fleet); g.add(moored);
    moored.onBeforeRender = () => { const t = performance.now() / 1000; moored.position.y = Math.sin(t * 0.8) * 0.05; };   /* (they ride the water together, gently) */
    // the covered wagon on the wharf, unloading (its canvas on hoops over the cart's bed)
    { const W = buildCart(), x = X0 + 44, z = FRONT - 8, y = H(x, z); W.root.position.set(x, y, z); W.root.rotation.y = -Math.PI / 2 + 0.2;
      const canvas = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.4, 10, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: CLOTH, side: THREE.DoubleSide, flatShading: true }));
      canvas.rotation.x = Math.PI / 2; canvas.position.set(0, 1.05, -0.15); W.root.add(canvas); const wg = new THREE.Group(); wg.add(W.root); g.add(mergeColoured(wg));
      addWall?.({ x, z, r: 1.7, kind: 'wall', y0: y - 1, y1: y + 2.4 }); }
    return g;
}

// Birds over Thaloria (0.69 R5): a few flocks wheeling high over the city and the river, wings beating, now and then
// gliding. One mesh per flock (the wings' vertices moved), drawn only within sight.
function buildFlocks(defs, reanchor) {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x2a2a30, side: THREE.DoubleSide });
    const flocks = defs.map((d, f) => {
        const n = d.n, pos = new Float32Array(n * 9), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; g.add(m);
        return { ...d, m, pos, ph: f * 1.7, birds: Array.from({ length: n }, (_, i) => ({ dx: (Math.sin(i * 12.9) * 0.5) * 9, dz: (Math.cos(i * 7.3) * 0.5) * 9, dy: Math.sin(i * 3.1) * 2, fl: i * 0.9 })) };
    });
    flocks[0].m.onBeforeRender = (r, sc, cam) => {
        const t = performance.now() / 1000;
        for (const F of flocks) {
            reanchor?.(F, cam.position);
            const a = F.ph + t * F.w, x0 = F.ox + Math.cos(a) * F.r, z0 = F.oz + Math.sin(a) * F.r, hx = -Math.sin(a) * Math.sign(F.w), hz = Math.cos(a) * Math.sign(F.w), px = -hz, pz = hx;
            F.birds.forEach((b, i) => {
                const glide = Math.sin(t * 0.4 + b.fl) > 0.3, flap = glide ? 0.15 : Math.sin(t * 9 + b.fl * 3), x = x0 + b.dx, y = F.h + b.dy + Math.sin(t * 0.7 + b.fl) * 1.5, z = z0 + b.dz, s = 0.55, k = i * 9;
                F.pos.set([x + hx * s * 0.6, y, z + hz * s * 0.6, x + px * s * 1.4 - hx * s * 0.2, y + flap * s * 0.9, z + pz * s * 1.4 - hz * s * 0.2, x - px * s * 1.4 - hx * s * 0.2, y + flap * s * 0.9, z - pz * s * 1.4 - hz * s * 0.2], k);
            });
            F.m.geometry.attributes.position.needsUpdate = true;
        }
    };
    return g;
}
export function buildCityBirds(cx, cz, baseY) {
    return buildFlocks([0, 1, 2, 3].map(f => ({ n: 5 + f * 2, r: 60 + f * 35, h: baseY + 45 + f * 12, w: (f % 2 ? -1 : 1) * (0.12 - f * 0.015), ox: cx + (f - 1.5) * 40, oz: cz + 80 - f * 30 })));
}
/** (0.69, the living world) birds over the open land anywhere: three small flocks circling somewhere near you; a flock
    that falls far behind (> 420 m, past seeing) settles again 150–320 m away, over the ground there. */
export function buildWildBirds(heightAt, skip) {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return buildFlocks([0, 1, 2].map(f => ({ n: 4 + f * 2, r: 50 + f * 30, h: -999, w: (f % 2 ? -1 : 1) * (0.1 - f * 0.015), ox: 1e9, oz: 1e9 })), (F, cam) => {
        if (Math.hypot(F.ox - cam.x, F.oz - cam.z) < 420) return;
        const a = rnd() * Math.PI * 2, d = 150 + rnd() * 170, x = cam.x + Math.cos(a) * d, z = cam.z + Math.sin(a) * d;
        F.ox = x; F.oz = z; F.h = skip?.(x, z) ? -999 : Math.max(heightAt(x, z), -2) + 30 + rnd() * 25;
    });
}
