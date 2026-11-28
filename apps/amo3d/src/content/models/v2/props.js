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

const glows = m => m?.isMeshBasicMaterial || m?.isShaderMaterial || (m?.emissive && m.emissiveIntensity > 0.05 && m.emissive.getHex() !== 0);
const sizeOf = L => (Array.isArray(L?.['@size']) && L['@size'].length === 3 && L['@size'].every(n => Number.isFinite(n) && n > 0.05 && n < 20) ? L['@size'] : null);
export const PROP_LAYER = /^(prop|weapon|tree|house)_[a-z0-9_]+$/;

function gather(group, size) {
    if (size) group.scale.set(size[0], size[1], size[2]);
    group.updateMatrixWorld(true);
    const parts = [], keep = [];
    let n = 0;
    group.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || !o.visible) return;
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
    let keep = [];
    const gen = ({ edits = null, dry = false, topo = null } = {}) => {
        const group = make(), G = gather(group, sizeOf(LAYERS[layer]));
        root.updateMatrixWorld(true);
        const sk = createSkin(root, [bone], { edits, dry, topo }); sk.section('prop');
        sk.faces(facesOf(G.parts, bone));
        if (dry) return { points: sk.build().points, bones: [bone] };
        keep = G.keep;
        return { mesh: sk.build() };
    };
    const out = buildLayered(root, layer, gen, layer);
    for (const o of keep) { const m = o.matrixWorld.clone(); o.removeFromParent(); o.matrix.copy(m); o.matrix.decompose(o.position, o.quaternion, o.scale); root.add(o); }
    if (out?.mesh) out.mesh.userData.prop = true;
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
