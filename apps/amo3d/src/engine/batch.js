// Draw-call batching. Phones choke on hundreds of draw calls far sooner than on triangles, and
// a code-built world is made of many small meshes. Two passes:
//   bakeStatic(root) — merges every static mesh under `root` into one mesh per material (in world
//                      space). Mark anything that moves with userData.dynamic = true first.
//   bakeRig(root)    — for characters: merges the meshes that hang directly off the same joint
//                      (same material), so joints still animate but each joint draws once.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LITE } from './lib.js';

function normalised(geo, matrix, material) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    const keep = ['position', 'normal'];
    if (material.vertexColors) keep.push('color');
    if (material.map || material.isShaderMaterial) keep.push('uv');
    if (material.userData.keepAttrs) keep.push(...material.userData.keepAttrs);   /* (what its own shader reads) */
    for (const name of Object.keys(g.attributes)) if (!keep.includes(name)) g.deleteAttribute(name);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (keep.includes('uv') && !g.attributes.uv) return null;
    if (keep.includes('color') && !g.attributes.color) return null;
    g.morphAttributes = {};
    g.clearGroups();
    return g;
}

const movable = o => {
    for (let p = o; p; p = p.parent) if (p.userData.dynamic) return true;
    return false;
};

// splitBig(root): every static mesh wider than ~2·minR (a place's ground sheet: the glade's 80k triangles, the Summit's
// 72k) is cut into pieces by `size` m block of its triangles' middles, each piece with only the vertices it uses (no
// more memory than the sheet); a piece behind you or past the fog is not drawn (2026-12-06, docs/3d/PERF_BUDGET.md)
export function splitBig(root, size = 64, minR = 80, instSize = 192) { const it = splitBigSteps(root, size, minR, instSize); let r; while (!(r = it.next()).done); return r.value; }
// The same, yielding every few ms (2026-12-10: a town's spread trees and ground sheet were cut in one go)
export function* splitBigSteps(root, size = 64, minR = 80, instSize = 192) {
    let ty = performance.now(); const over = () => { if (performance.now() - ty < 4) return false; ty = performance.now(); return true; };
    root.updateMatrixWorld(true);
    const big = [];
    root.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.material.isShaderMaterial || o.morphTargetInfluences || o.children.length || movable(o)) return;
        const g = o.geometry; if (!g?.attributes?.position) return;
        if (!g.boundingSphere) g.computeBoundingSphere();
        if (g.boundingSphere.radius > minR && (g.index ? g.index.count : g.attributes.position.count) > 3000) big.push(o);
    });
    // instanced things spread over a whole place (the East Road's forest: thousands of trees in four meshes): split by
    // block the same way, each block its own InstancedMesh of the instances standing in it
    const spread = [];
    root.traverse(o => { if (o.isInstancedMesh && !o.userData.blocked && (o.count > 64 || o.userData.small) && !o.children.length && !movable(o)) spread.push(o); });   /* (blocked: already a block — a place split in its own frame is not split again in the world frame, where its blocks no longer line up: 0.61, the East Road cut in four, ~2x the draw calls) */
    const im4 = new THREE.Matrix4(), ip = new THREE.Vector3(), ic = new THREE.Color();
    for (const o of spread) {
        if (over()) yield 'split';
        const by = new Map();
        for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, im4); ip.setFromMatrixPosition(im4).applyMatrix4(o.matrixWorld);
            const bs = o.userData.small ? (LITE ? 128 : 64) : o.userData.tree ? (LITE ? 192 : 96) : instSize,   /* (simple preset — the S8, 2026-12-10: blocks twice as wide, a quarter of the draw calls for the same rocks and trees; other presets as they were) */ k = Math.floor(ip.x / bs) + ',' + Math.floor(ip.z / bs);   /* (bigger blocks: a draw call each; small things finer, drawn only near: stream.js st.small) */
            let l = by.get(k); if (!l) by.set(k, l = []); l.push(i);
        }
        if (by.size < 2) continue;
        for (const l of by.values()) {
            const m = new THREE.InstancedMesh(o.geometry, o.material, l.length);
            l.forEach((i, j) => { o.getMatrixAt(i, im4); m.setMatrixAt(j, im4); if (o.instanceColor) { o.getColorAt(i, ic); m.setColorAt(j, ic); } });
            m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale);
            m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.visible = o.visible;
            m.userData = { ...o.userData, blocked: true }; m.name = o.name;
            m.computeBoundingSphere();
            o.parent.add(m);
        }
        o.parent.remove(o);
    }
    const v = new THREE.Vector3();
    for (const o of big) {
        if (over()) yield 'split';
        const g = o.geometry, pos = g.attributes.position, n = g.index ? g.index.count : pos.count, idx = i => g.index ? g.index.getX(i) : i;
        const parts = new Map();
        for (let i = 0; i < n; i += 3) {
            const a = idx(i), b = idx(i + 1), c = idx(i + 2);
            v.set((pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3).applyMatrix4(o.matrixWorld);
            const k = Math.floor(v.x / size) + ',' + Math.floor(v.z / size);
            let l = parts.get(k); if (!l) parts.set(k, l = []); l.push(a, b, c);
        }
        if (parts.size < 2) continue;
        for (const l of parts.values()) {
            if (over()) yield 'split';
            // each piece its own compact vertices (only those it uses: the pieces together weigh what the sheet did)
            const pg = new THREE.BufferGeometry(), remap = new Map(), order = [];
            const li = l.map(i => { let j = remap.get(i); if (j === undefined) { j = order.length; remap.set(i, j); order.push(i); } return j; });
            for (const [name, at] of Object.entries(g.attributes)) {
                const sz = at.itemSize, arr = new at.array.constructor(order.length * sz);
                order.forEach((i, j) => { for (let k = 0; k < sz; k++) arr[j * sz + k] = at.array[i * sz + k]; });
                pg.setAttribute(name, new THREE.BufferAttribute(arr, sz, at.normalized));
            }
            pg.setIndex(order.length > 65535 ? new THREE.Uint32BufferAttribute(li, 1) : new THREE.Uint16BufferAttribute(li, 1));
            pg.computeBoundingSphere(); pg.computeBoundingBox();
            const m = new THREE.Mesh(pg, o.material);
            m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale);
            m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.visible = o.visible;
            m.userData = { ...o.userData }; m.name = o.name;
            o.parent.add(m);
        }
        o.parent.remove(o);
    }
    return big.length + spread.length;
}

const BLOCK = 128;
export function bakeStatic(root) { const it = bakeStaticSteps(root); let r; while (!(r = it.next()).done); return r.value; }
// The same, yielding every few ms (engine/region.js: a place built as you come near; ~0.18 s in one go — 2026-12-10)
export function* bakeStaticSteps(root) {
    yield* splitBigSteps(root);
    let ty = performance.now();
    root.updateMatrixWorld(true);
    const buckets = new Map();
    root.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.visible) return;
        if (movable(o)) return;
        // (2026-12-06) and by 128 m block of where it stands: one mesh per material across a whole place (New Ravenspire:
        // its ground chunks glued back into a 410 m sheet, its houses into city-wide meshes) is drawn whole wherever you
        // look — blocks behind you or past the fog are not drawn
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
        const key = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}|${o.renderOrder}|${Math.floor(c.x / BLOCK)},${Math.floor(c.z / BLOCK)}`;
        if (!buckets.has(key)) buckets.set(key, { material: o.material, cast: o.castShadow, receive: o.receiveShadow, order: o.renderOrder, items: [] });
        buckets.get(key).items.push(o);
    });
    let before = 0, after = 0;
    for (const b of buckets.values()) {
        before += b.items.length;
        if (b.items.length < 2) { after += b.items.length; continue; }
        const geos = [];
        const taken = [];
        for (const o of b.items) {
            const g = normalised(o.geometry, o.matrixWorld, b.material);
            if (g) { geos.push(g); taken.push(o); }
        }
        if (geos.length < 2) { after += b.items.length; continue; }
        const merged = mergeGeometries(geos, false);
        if (!merged) { after += b.items.length; continue; }
        const mesh = new THREE.Mesh(merged, b.material);
        mesh.castShadow = b.cast;
        mesh.receiveShadow = b.receive;
        mesh.renderOrder = b.order;
        mesh.name = 'baked';
        if (taken.some(o => o.userData.ground)) mesh.userData.ground = true;   /* (a ground stays ground: stamping cuts it to the place's outline) */
        for (const o of taken) o.parent.remove(o);
        root.add(mesh);
        after += 1 + (b.items.length - taken.length);
        if (performance.now() - ty > 4) { yield 'bake'; ty = performance.now(); }
    }
    return { before, after };
}

export function bakeRig(root) {
    let before = 0, after = 0;
    const joints = [];
    root.traverse(o => { if (!o.isMesh) joints.push(o); });
    for (const joint of joints) {
        const buckets = new Map();
        for (const c of joint.children) {
            if (!c.isMesh || !c.visible || c.isInstancedMesh || c.children.length || (c.userData.keep && !c.userData.bake) || Array.isArray(c.material)) continue;   /* (bake: a static piece kept only for its mark — merged, the mark kept) */
            const key = `${c.material.uuid}|${c.castShadow}|${c.receiveShadow}|${!!c.userData.bake}`;
            if (!buckets.has(key)) buckets.set(key, []);
            buckets.get(key).push(c);
        }
        for (const list of buckets.values()) {
            before += list.length;
            if (list.length < 2) { after += list.length; continue; }
            const geos = [];
            for (const c of list) {
                c.updateMatrix();
                const g = normalised(c.geometry, c.matrix, c.material);
                if (g) geos.push(g);
            }
            if (geos.length !== list.length) { after += list.length; continue; }
            const mesh = new THREE.Mesh(mergeGeometries(geos, false), list[0].material);
            mesh.castShadow = list[0].castShadow;
            mesh.receiveShadow = list[0].receiveShadow;
            if (list[0].userData.bake) mesh.userData.v2 = mesh.userData.keep = true;
            for (const c of list) joint.remove(c);
            joint.add(mesh);
            after += 1;
        }
    }
    return { before, after };
}
