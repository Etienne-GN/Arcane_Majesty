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
import { LAYERS, layerListeners } from './base.js';
import { LITE } from '../../../engine/lib.js';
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
    // the glowing parts numbered after the others (a layer saved before they were points keeps every key): points too, drawn
    // unlit (2026-12-09, the user: "I wanna be able to edit the purple shits on props")
    const glowing = keep.map(o => ({ o, n: n++, glow: true }));
    return { parts: [...parts, ...glowing], keep: glowing };
}
function facesOf(parts, bone) {
    const out = [], v = new THREE.Vector3(), c = new THREE.Color();
    for (const { o, n, glow } of parts) {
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
                out.push([tri[0], tri[1], tri[2], c.getHex(), !!glow]);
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
    // the glowing pieces as they were made (their own materials: a crystal's pulse in the game) — not on the stage, where the
    // mesh draws them; shapedProp puts them back, at the points' places
    for (const { o } of keep) { const m = o.matrixWorld.clone(); o.removeFromParent(); o.matrix.copy(m); o.matrix.decompose(o.position, o.quaternion, o.scale); }
    if (out?.mesh) { out.mesh.userData.prop = true; out.mesh.userData.partNames = names; }   // (the Sculptor's Parts switches: each piece by its name, where it has one)
    return { root, mesh: out?.mesh ?? null, glows: keep };
}
// the game: the object as its layer shapes it — one plain mesh (batched like any prop) plus its glowing parts; untouched
// (the very same group) while its layer is empty
// (2026-12-10, perf: a town's guards and smiths carry the same few weapons — each was shaped from scratch, an eighth of a
// villager's build): the shaped result kept by its layer and a signature of the pieces it is made from (their shapes,
// places and colours), and copied — its geometry and materials cloned, so a hit's flash on one never shows on another
const SHAPED = new Map();
const sigOf = (layer, group) => { const parts = [layer, LAYERS[layer]]; group.traverse(o => { if (o === group) return; parts.push(o.type, o.geometry?.type ?? '', o.geometry?.parameters ?? null, [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z, o.scale.x, o.scale.y, o.scale.z], [].concat(o.material ?? []).map(m => [m.type, m.color?.getHex(), m.emissive?.getHex(), m.emissiveIntensity, m.opacity, m.side, m.flatShading])); }); return JSON.stringify(parts, (k, v) => (k === 'uuid' ? undefined : v)); };   /* (a Shape carries a fresh id: left out) */
export function shapedProp(layer, group) {
    const L = LAYERS[layer]; if (!L || !Object.keys(L).length) return group;
    const P = group.position.clone(), R = group.rotation.clone(), S = group.scale.clone();
    const make = () => { const c = group.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.set(1, 1, 1); return c; };   // (clones share the materials: a weapon's crystal still glows with it)
    let sig = null; try { sig = sigOf(layer, group); } catch { sig = null; }
    const hit = sig && SHAPED.get(sig);
    if (hit) {   // (a copy of the same weapon shaped before; its glowing pieces take the caller's own materials — a crystal's pulse)
        const out = new THREE.Group(); out.position.copy(P); out.rotation.copy(R); out.scale.copy(S);
        const plain = new THREE.Mesh(hit.geometry.clone(), Array.isArray(hit.material) ? hit.material.map(m => m.clone()) : hit.material.clone());
        plain.castShadow = plain.receiveShadow = true; out.add(plain);
        const kids = []; group.traverse(o => kids.push(o));
        for (const gw of hit.glows) { const k = kids[gw.i]; if (!k) continue; const o = new THREE.Mesh(gw.geometry.clone(), k.material); o.name = k.name; o.castShadow = k.castShadow; o.receiveShadow = k.receiveShadow; Object.assign(o.userData, k.userData); o.matrix.copy(gw.matrix); o.matrix.decompose(o.position, o.quaternion, o.scale); out.add(o); }
        for (const o of [...group.children]) if (!o.isMesh) out.add(o);
        Object.assign(out.userData, group.userData);
        return out;
    }
    let madeList = null; const make2 = () => { const c = make(); madeList = []; c.traverse(o => madeList.push(o)); return c; };   /* (the last copy made is the one kept: its pieces' order, as the caller's) */
    const { mesh, glows: gl } = buildPropLayered(layer, make2);
    if (!mesh) return group;
    const out = new THREE.Group(); out.position.copy(P); out.rotation.copy(R); out.scale.copy(S);
    const gs = mesh.userData.glowStart; if (gs != null) mesh.geometry.setDrawRange(0, gs);   // (the glowing faces: drawn by their own pieces below)
    const plain = new THREE.Mesh(mesh.geometry, gs != null && Array.isArray(mesh.material) ? mesh.material.slice(0, 2) : mesh.material); plain.castShadow = plain.receiveShadow = true; out.add(plain);
    if (gs != null && gl.length) {   // each glowing piece, its own material kept, its vertices where the layer put its points
        const pos = mesh.geometry.attributes.position, keys = mesh.userData.editKeys ?? [], pm = mesh.userData.points, at = new Map();
        for (let v = gs; v < pos.count; v++) { const t = pm?.get(keys[v])?.t; if (t?.startsWith('prop.')) at.set(t, [pos.getX(v), pos.getY(v), pos.getZ(v)]); }
        for (const { o, n } of gl) {
            const g = o.geometry.clone(), p = g.attributes.position, back = o.matrix.clone().invert(), q = new THREE.Vector3();
            for (let vi = 0; vi < p.count; vi++) { const w = at.get(`prop.${n}.${vi}`); if (w) { q.set(w[0], w[1], w[2]).applyMatrix4(back); p.setXYZ(vi, q.x, q.y, q.z); } }
            g.computeVertexNormals(); g.computeBoundingSphere(); o.geometry = g; out.add(o);
        }
    } else for (const { o } of gl) out.add(o);
    for (const o of [...group.children]) if (!o.isMesh) out.add(o);   // (a weapon's tip and the like: the very objects the caller holds)
    Object.assign(out.userData, group.userData);
    if (sig && madeList) { const glows = gl.map(({ o }) => ({ i: madeList.indexOf(o), geometry: o.geometry.clone(), matrix: o.matrix.clone() }));
        if (glows.every(g => g.i >= 0)) { if (SHAPED.size > 64) SHAPED.clear(); SHAPED.set(sig, { geometry: plain.geometry.clone(), material: Array.isArray(plain.material) ? plain.material.map(m => m.clone()) : plain.material.clone(), glows }); } }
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
// (2026-12-02, the user: "I want to add or remove points, or paint things, and have them show in the game"): a layer that
// adds or removes points or paints faces rebuilds the pieces from the Sculptor's own build of them — each of its triangles
// goes back to the piece its corners came from ('prop.<piece>.…'), in that piece's own frame, on that piece's own joint
// (so it still moves with it), in the painted colours. Built once per layer and seating, copied for each one built after.
const REBUILT = new Map();
layerListeners.add(name => { for (const k of [...REBUILT.keys()]) if (k.startsWith(`${name}|`)) REBUILT.delete(k); });
let pieceMat = null;
const vcMat = () => (pieceMat ??= new (LITE ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial)({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, ...(LITE ? {} : { roughness: 0.85, metalness: 0.05 }) }));
function rebuildPieces(layer, parts, frames) {
    const sig = `${layer}|${parts.length}|` + frames.map(m => m.elements.map(x => x.toFixed(3)).join(',')).join(';');
    let built = REBUILT.get(sig);
    if (!built) {
        const make = () => { const g = new THREE.Group(); parts.forEach((o, n) => { const c = new THREE.Mesh(o.geometry, o.material); frames[n].decompose(c.position, c.quaternion, c.scale); g.add(c); }); return g; };
        const { mesh } = buildPropLayered(layer, make);
        if (!mesh) return false;
        const pos = mesh.geometry.attributes.position, col = mesh.geometry.attributes.color, keys = mesh.userData.editKeys ?? [], pm = mesh.userData.points;
        const per = parts.map(() => ({ p: [], c: [] }));
        let owner = 0;
        for (let v = 0; v + 2 < Math.min(pos.count, mesh.userData.glowStart ?? Infinity); v += 3) {   /* (a piece's glowing faces stay its own glowing mesh) */
            for (let j = 0; j < 3; j++) { const t = pm?.get(keys[v + j])?.t; if (t?.startsWith('prop.')) { const n = +t.split('.')[1]; if (n >= 0 && n < parts.length) { owner = n; break; } } }   // (an added point has a key of its own: its face goes with a corner that has a piece)
            const back = frames[owner].clone().invert(), q = new THREE.Vector3();
            for (let j = 0; j < 3; j++) { q.fromBufferAttribute(pos, v + j).applyMatrix4(back); per[owner].p.push(q.x, q.y, q.z); per[owner].c.push(col.getX(v + j), col.getY(v + j), col.getZ(v + j)); }
        }
        mesh.geometry.dispose();
        built = per.map(({ p, c }) => { if (!p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; });
        if (REBUILT.size > 200) REBUILT.clear();
        REBUILT.set(sig, built);
    }
    const empty = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([], 3)); return g; };   // (a piece whose every face was removed: nothing left to draw)
    const mat = vcMat().clone();   // (one per thing built: a mob's hit flash tints its own material, not every mob's)
    parts.forEach((o, n) => { o.geometry = built[n] ? built[n].clone() : empty(); o.material = mat; });   // (its own copy: a palette recolours the colours in place)
    return true;
}
export function shapeInPlace(layer, root, list = null) {
    const L = layer && LAYERS[layer]; if (!L) return false;
    const reshapes = (Array.isArray(L['@topo']) && L['@topo'].length) || (L['@paint'] && Object.keys(L['@paint']).length);
    if (!reshapes && !Object.keys(L).some(k => k[0] !== '@')) return false;
    root.updateMatrixWorld(true);
    if (reshapes) { const inv0 = root.matrixWorld.clone().invert(), parts0 = pieceList(root, list); return rebuildPieces(layer, parts0, parts0.map(o => inv0.clone().multiply(o.matrixWorld))); }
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
