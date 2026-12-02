// Props and weapons in the Sculptor (2026-11-28, LIBRARY_PLAN phase 3 — "points + sliders"): a code-built object (a barrel,
// a fence, a sword…) turned into one skinned mesh on a single bone, each point keyed by where it is built (the part's order
// in the object, its vertex), so the Sculptor moves, adds, removes, fuses and paints them as on a body — saved in the
// object's own layer (models/v2/layers/<prop_x | weapon_x | tree_x | house_x>.json). Its sizes: the layer's "@size"
// [width, height, depth] (sliders in the Sculptor). Glowing parts (emissive or unlit materials: a lamp's flame, a staff's
// crystal) are kept as they are, beside the mesh.
// buildPropLayered(layer, make) → { root, mesh } for the Sculptor and the Library · shapedProp(layer, group) → the group
// as its layer shapes it, plain meshes (the game: zero cost while the layer is empty).
import * as THREE from 'three';
import { createSkin } from './skin.js';
import { buildLayered } from './creatures.js';
import { LAYERS } from './base.js';
import { pointKey } from './skin.js';

const glows = m => m?.isMeshBasicMaterial || m?.isShaderMaterial || (m?.emissive && m.emissiveIntensity > 0.05 && m.emissive.getHex() !== 0);
const sizeOf = L => (Array.isArray(L?.['@size']) && L['@size'].length === 3 && L['@size'].every(n => Number.isFinite(n) && n > 0.05 && n < 20) ? L['@size'] : null);
export const PROP_LAYER = /^(prop|weapon|tree|house)_[a-z0-9_]+$/;

const editable = o => o.isMesh && !o.isInstancedMesh && o.visible && !o.userData.editSex;   // (a v2 body inside: edited by its own layer, not wrapped)
function gather(group, size) {
    if (size) group.scale.set(size[0], size[1], size[2]);
    group.updateMatrixWorld(true);
    const parts = [], keep = [];
    let n = 0;
    group.traverse(o => {
        if (!editable(o)) return;
        const mats = [].concat(o.material);
        if (mats.some(glows)) { keep.push(o); return; }
        parts.push({ o, n: n++ });
    });
    return { parts, keep };
}
function facesOf(parts, bone) {
    const out = [], v = new THREE.Vector3(), c = new THREE.Color();
    for (const { o, n } of parts) {
        const g = o.geometry, pos = g.attributes.position, idx = g.index, col = g.attributes.color, mats = [].concat(o.material);
        const count = idx ? idx.count : pos.count, groups = g.groups?.length ? g.groups : [{ start: 0, count, materialIndex: 0 }];
        for (const gr of groups) {
            const m = mats[gr.materialIndex ?? 0] ?? mats[0];
            for (let i = gr.start; i < gr.start + gr.count; i += 3) {
                const tri = [0, 1, 2].map(j => {
                    const vi = idx ? idx.getX(i + j) : i + j;
                    v.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld);
                    return { p: v.clone(), w: [[bone, 1]], t: `prop.${n}.${vi}`, vi };
                });
                if (col) c.setRGB(col.getX(tri[0].vi), col.getY(tri[0].vi), col.getZ(tri[0].vi)); else c.copy(m?.color ?? c.set(0xcccccc));
                out.push([tri[0], tri[1], tri[2], c.getHex()]);
            }
        }
    }
    return out;
}
export function buildPropLayered(layer, make) {
    const root = new THREE.Group(), bone = new THREE.Bone(); root.add(bone);
    let keep = [], names = [];
    const gen = ({ edits = null, dry = false, topo = null } = {}) => {
        const group = make(), G = gather(group, sizeOf(LAYERS[layer]));
        root.updateMatrixWorld(true);
        const sk = createSkin(root, [bone], { edits, dry, topo }); sk.section('prop');
        sk.faces(facesOf(G.parts, bone));
        if (dry) return { points: sk.build().points, bones: [bone] };
        keep = G.keep; names = G.parts.map(({ o }) => (o.name || o.parent?.name || '').replace(/[_-]+/g, ' ').trim());
        return { mesh: sk.build() };
    };
    const out = buildLayered(root, layer, gen, layer);
    for (const o of keep) { const m = o.matrixWorld.clone(); o.removeFromParent(); o.matrix.copy(m); o.matrix.decompose(o.position, o.quaternion, o.scale); root.add(o); }
    if (out?.mesh) { out.mesh.userData.prop = true; out.mesh.userData.partNames = names; }   // (the Sculptor's Parts switches: each piece by its name, where it has one)
    return { root, mesh: out?.mesh ?? null };
}
// the game: the object as its layer shapes it — one plain mesh (batched like any prop) plus its glowing parts; untouched
// (the very same group) while its layer is empty
export function shapedProp(layer, group) {
    const L = LAYERS[layer]; if (!L || !Object.keys(L).length) return group;
    const P = group.position.clone(), R = group.rotation.clone(), S = group.scale.clone();
    const make = () => { const c = group.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.set(1, 1, 1); return c; };   // (clones share the materials: a weapon's crystal still glows with it)
    const { root, mesh } = buildPropLayered(layer, make);
    if (!mesh) return group;
    const out = new THREE.Group(); out.position.copy(P); out.rotation.copy(R); out.scale.copy(S);
    const plain = new THREE.Mesh(mesh.geometry, mesh.material); plain.castShadow = plain.receiveShadow = true; out.add(plain);
    for (const o of [...root.children]) if (o !== mesh && o.isMesh) out.add(o);
    for (const o of [...group.children]) if (!o.isMesh) out.add(o);   // (a weapon's tip and the like: the very objects the caller holds)
    Object.assign(out.userData, group.userData);
    return out;
}

// The things that keep their own meshes in the game (2026-12-02, SCULPTOR_EVERYTHING_PLAN steps 4–5: the mobs not on a v2
// body, the hair styles, beards, ears and every Forge part): shaped in the Sculptor as a wrapped object (wrapForSculptor →
// buildPropLayered, keys 'prop.<piece>.<vertex>'), and in the game their layer is replayed onto the original meshes where
// they stand (shapeInPlace), so they stay on their joints and keep their animation. The points are welded as the Sculptor
// welds them (by position, the first corner met in the same face order names the point). In place, a layer's moved points
// land; its added or removed points and its paint show in the Sculptor and the Library only (for now).
// (a list given — a character's piece: its meshes whatever their visibility now; a v2 body hides its classic meshes for a
// moment while it is built)
const inList = o => o.isMesh && !o.isInstancedMesh && !o.userData.editSex;
const pieceList = (root, list) => (list ? list.filter(inList) : (() => { const out = []; root.traverse(o => { if (editable(o)) out.push(o); }); return out; })()).filter(o => ![].concat(o.material).some(glows));
// the Sculptor: the pieces as one group, each at its place in the root's frame (the root at the origin, unturned, unscaled —
// as the game has it when it shapes them)
export function wrapForSculptor(root, list = null) {
    root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1); root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(), g = new THREE.Group();
    // (every piece in order, the glowing ones too: buildPropLayered keeps those beside and numbers only the others — the
    // same numbering as pieceList's in the game)
    const all = list ?? (() => { const out = []; root.traverse(o => out.push(o)); return out; })();
    for (const o of all) { if (!(list ? inList(o) : editable(o))) continue; const c = new THREE.Mesh(o.geometry, o.material); c.name = o.name || o.parent?.name || ''; inv.clone().multiply(o.matrixWorld).decompose(c.position, c.quaternion, c.scale); g.add(c); }
    return g;
}
export function shapeInPlace(layer, root, list = null) {
    const L = layer && LAYERS[layer]; if (!L) return false;
    if (!Object.keys(L).some(k => k[0] !== '@')) return false;
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(), parts = pieceList(root, list), v = new THREE.Vector3(), own = new Map(), shared = new Map();
    const frames = parts.map(o => inv.clone().multiply(o.matrixWorld));
    // pass 1: which key names each welded point (facesOf's order) — within each mesh by its own vertex positions (they never
    // change, wherever the piece is seated on this body), and across meshes by position in the root's frame (a fallback: two
    // pieces welded where they touch, as the Sculptor welds them)
    parts.forEach((o, n) => {
        const g = o.geometry, pos = g.attributes.position, idx = g.index, count = idx ? idx.count : pos.count, groups = g.groups?.length ? g.groups : [{ start: 0, count }];
        for (const gr of groups) for (let i = gr.start; i < gr.start + gr.count; i++) {
            const vi = idx ? idx.getX(i) : i, t = `prop.${n}.${vi}`; v.fromBufferAttribute(pos, vi);
            const lk = `${n}|${pointKey(v)}`; if (!own.has(lk)) own.set(lk, t);
            const wk = pointKey(v.applyMatrix4(frames[n])); if (!shared.has(wk)) shared.set(wk, t);
        }
    });
    let moved = 0;
    parts.forEach((o, n) => {   // pass 2: each vertex moved by its point's offset (the root's frame → the mesh's own)
        const g = o.geometry.clone(), pos = g.attributes.position, back = new THREE.Matrix3().setFromMatrix4(frames[n]).invert(), d = new THREE.Vector3();
        let any = false;
        for (let vi = 0; vi < pos.count; vi++) {
            v.fromBufferAttribute(pos, vi);
            const off = L[own.get(`${n}|${pointKey(v)}`)] ?? L[shared.get(pointKey(v.applyMatrix4(frames[n])))];
            if (!Array.isArray(off)) continue;
            d.set(off[0], off[1], off[2]).applyMatrix3(back);
            pos.setXYZ(vi, pos.getX(vi) + d.x, pos.getY(vi) + d.y, pos.getZ(vi) + d.z); any = true; moved++;
        }
        if (any) { pos.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); o.geometry = g; }   // (its own copy: geometries are shared between instances)
    });
    return moved > 0;
}
