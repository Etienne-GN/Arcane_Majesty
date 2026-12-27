// The glade's props, rounder (2026-12-26, the user: "the props like the big log in the ground needs rounder shapes too"):
// logs with bark, worn ends and their rings, round posts and rails, a stump with its roots, soft bales, weathered standing
// stones. Each takes the place of a plain shape exactly where that one stood (its collider is untouched).
// propMeshes() merges them all, plain and round, into a mesh per 96 m block; Options › Graphics › Look › Props swaps the
// geometry, as the trees do (content/gladeTrees.js): nothing to reload.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32, fbm, smoothstep, flat, LITE } from '../engine/lib.js';

const BARK = new THREE.Color('#6b4a2e'), CUT = new THREE.Color('#c39d6a'), MOSS = new THREE.Color('#5f7a34');
const rng = mulberry32(612026);
const finish = g => { const o = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(o.attributes)) if (!['position', 'normal', 'color'].includes(a)) o.deleteAttribute(a); o.clearGroups(); return o; };

// A round piece of wood along y, its middle at the origin like a CylinderGeometry: r0 at the foot, r1 at the top.
// ends: worn over; cut: the colour of the sawn wood (null: the bark's own, for a post); moss grows on its local +x side.
export function wood({ r0, r1, len, sides = 8, rings = 1, bev = 0.12, wob = 0.05, bend = 0, flare = 0, bark = BARK, cut = null, moss = 0 }) {
    if (LITE) sides = Math.max(5, Math.ceil(sides * 0.7));
    bark = new THREE.Color(bark); cut = cut && new THREE.Color(cut);
    const off = rng() * 60, P = [], C = [], I = [], col = new THREE.Color(), prof = [], b = Math.min(r0, r1) * bev * 2;
    prof.push([-len / 2, 0.84]);
    for (let i = 0; i <= rings; i++) prof.push([-len / 2 + b + (len - 2 * b) * i / rings, 1]);
    prof.push([len / 2, 0.84]);
    const at = (y, k, i) => {
        const t = y / len + 0.5, a = i / sides * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        let r = (r0 + (r1 - r0) * t) * k * (1 + wob * 2 * (fbm(ca * 1.4 + off, sa * 1.4 + y * 0.9, 2) - 0.5) * 2);
        if (flare) r *= 1 + flare * Math.pow(1 - t, 3) * (0.6 + 0.8 * Math.max(0, Math.sin(a * 4 + off)));
        return [ca * r + bend * Math.sin(t * Math.PI) - bend * 0.5, y, sa * r];
    };
    prof.forEach(([y, k], j) => {
        for (let i = 0; i < sides; i++) {
            P.push(...at(y, k, i));
            col.copy(bark).multiplyScalar(0.84 + 0.32 * fbm(i * 2.7 + off, y * 1.3, 2) + (i % 2 ? 0.07 : -0.05));
            if (moss) col.lerp(MOSS, moss * smoothstep(0.35, 0.95, Math.cos(i / sides * 6.283)) * smoothstep(0.35, 0.6, fbm(y * 1.1 + off, i * 0.3, 2)));
            C.push(col.r, col.g, col.b);
            if (j) { const n = (i + 1) % sides, p = (j - 1) * sides, q = j * sides; I.push(p + i, q + i, q + n, p + i, q + n, p + n); }
        }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    // the two ends: sawn wood with a darker ring, or a plain top
    const EP = [], EC = [], EN = [];
    for (const s of [-1, 1]) {
        const y = s * len / 2, mid = at(y, 0, 0), k = cut ? [0.84, 0.56, 0.5, 0] : [0.84, 0];
        const tone = cut ? [0.8, 1, 0.78, 0.92] : [0.95, 1.05];
        for (let q = 0; q + 1 < k.length; q++) for (let i = 0; i < sides; i++) {
            const n = (i + 1) % sides, A = at(y, k[q], i), B = at(y, k[q], n), D = k[q + 1] ? at(y, k[q + 1], i) : mid, E = at(y, k[q + 1], n);
            const tri = (u, v, w, tu, tv, tw) => { for (const [p, t] of s > 0 ? [[u, tu], [w, tw], [v, tv]] : [[u, tu], [v, tv], [w, tw]]) { EP.push(...p); EN.push(0, s, 0); col.copy(cut ?? bark).multiplyScalar(t); EC.push(col.r, col.g, col.b); } };
            tri(A, B, D, tone[q], tone[q], tone[q + 1]);
            if (k[q + 1]) tri(B, E, D, tone[q], tone[q + 1], tone[q + 1]);
        }
    }
    const e = new THREE.BufferGeometry();
    e.setAttribute('position', new THREE.Float32BufferAttribute(EP, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(EN, 3)); e.setAttribute('color', new THREE.Float32BufferAttribute(EC, 3));
    return mergeGeometries([finish(g), e]);
}

// The big log lying in the grass (its local +x is up): a slight bend, moss, the stubs of two branches
export function fallenLog(len) {
    const list = [wood({ r0: 0.35, r1: 0.29, len, sides: 14, rings: 7, bev: 0.09, wob: 0.09, bend: 0.07, cut: CUT, moss: 0.85, bark: '#675544' })];
    for (const [t, a, l] of [[0.24, 0.9, 0.34], [-0.2, -1.0, 0.26]]) list.push(wood({ r0: 0.1, r1: 0.065, len: l, sides: 7, cut: CUT }).translate(0, l / 2, 0).rotateZ(-1.15).translate(0.22, 0, 0).rotateY(a).translate(0, t * len, 0));
    return mergeGeometries(list);
}
export const stump = () => wood({ r0: 0.44, r1: 0.38, len: 0.55, sides: 14, rings: 3, bev: 0.05, flare: 0.3, cut: CUT });
export const billet = (r, len) => wood({ r0: r * 1.04, r1: r * 0.97, len, sides: 8, wob: 0.08, bev: 0.08, cut: CUT });
// Half a billet, split: the round side bark, the flat one pale
export function split(r, len) {
    const g = wood({ r0: r, r1: r, len, sides: 10, wob: 0.05, bev: 0.08, cut: CUT }), p = g.attributes.position, c = g.attributes.color, n = g.attributes.normal;
    for (let i = 0; i < p.count; i += 3) {
        if ([0, 1, 2].every(k => p.getX(i + k) <= 0.001)) for (let k = i; k < i + 3; k++) { c.setXYZ(k, CUT.r, CUT.g, CUT.b); if (Math.abs(n.getY(k)) < 0.99) n.setXYZ(k, -1, 0, 0); }
        for (let k = i; k < i + 3; k++) if (p.getX(k) < 0) p.setX(k, 0);
    }
    return g;
}
export const post = (w, h, tone) => wood({ r0: w * 0.6, r1: w * 0.52, len: h, sides: 7, bev: 0.35, wob: 0.06, bark: tone });
export const rail = (len, tone) => wood({ r0: 0.056, r1: 0.048, len: len + 0.1, sides: 5, bev: 0.25, wob: 0.07, bark: tone }).rotateX(Math.PI / 2);

// A block with its edges worn round by r; worn: how uneven its faces are; taper: narrower at the top
export function block(w, h, d, r, tone, { worn = 0, taper = 0, ny = 3, moss = 0 } = {}) {
    const g = new THREE.BoxGeometry(1, 1, 1, 3, ny, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2], v = new THREE.Vector3(), q = new THREE.Vector3();
    const off = rng() * 60, base = new THREE.Color(tone), col = new THREE.Color(), C = [];
    const map = (t, half, seg) => { const i = Math.round((t + 0.5) * seg); return i === 0 ? -half : i === seg ? half : i === 1 ? r - half : i === seg - 1 ? half - r : (half - r) * 2 * ((i - 1) / (seg - 2) - 0.5); };
    for (let i = 0; i < p.count; i++) {
        v.set(map(p.getX(i), H[0], 3), map(p.getY(i), H[1], ny), map(p.getZ(i), H[2], 3));
        q.set(...v.toArray().map((x, k) => Math.max(r - H[k], Math.min(H[k] - r, x))));
        v.sub(q).normalize(); n.setXYZ(i, v.x, v.y, v.z);
        const up = v.y; v.multiplyScalar(r).add(q);
        const t = v.y / h + 0.5, f = fbm(v.x * 1.6 + off, v.y * 1.4 + v.z * 1.9, 2);
        const k = (1 - taper * t) * (1 + worn * (fbm(v.y * 1.3 + off, v.x + v.z * 1.7, 2) - 0.5) * 2);
        p.setXYZ(i, v.x * k, v.y + (up > 0 ? worn * (f - 0.5) * w : 0), v.z * k);
        col.copy(base).multiplyScalar(0.86 + 0.28 * f);
        if (moss) col.lerp(MOSS, moss * smoothstep(0.3, 0.9, up) * smoothstep(0.3, 0.6, f));
        C.push(col.r, col.g, col.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return finish(g);
}
// A box of level boards, each a little proud of the next and its own shade of the wood
export function planked(w, h, d, tone, n = 5) {
    const list = [], c = new THREE.Color(tone), bh = h / n;
    for (let i = 0; i < n; i++) { const k = 0.82 + rng() * 0.34, o = (rng() - 0.5) * 0.05; list.push(block(w + o, bh * 1.04, d + o, 0.03, c.clone().multiplyScalar(k)).translate(0, -h / 2 + bh * (i + 0.5), 0)); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) list.push(post(0.13, h + 0.06, 0x4a3220).translate(x * w / 2, 0, z * d / 2));
    return mergeGeometries(list);
}
// A slope of a straw roof (w along x, d down the slope): thick, its courses overlapping
export function thatch(w, d, tone, n = 3) {
    const list = [], c = new THREE.Color(tone);
    for (let i = 0; i < n; i++) list.push(block(w + (rng() - 0.5) * 0.08, 0.15, d / n * 1.35, 0.065, c.clone().multiplyScalar(0.84 + rng() * 0.3), { worn: 0.03 }).rotateX((rng() - 0.5) * 0.04).translate(0, 0.02 + (i % 2) * 0.035, (i + 0.5) * d / n - d / 2));
    return mergeGeometries(list);
}
export const fireStone = r => block(r * 2.1, r * 1.5, r * 1.7, r * 0.6, 0x77736c, { worn: 0.2 }).rotateY(rng() * 6.28);
export const archStone = m => { const p = m.geometry.parameters; return m.geometry.type === 'BoxGeometry' && block(p.width * 1.04, p.height, p.depth * 1.04, 0.15, 0x76716a, { worn: 0.09, ny: p.height > 1 ? 7 : 3, moss: 0.6 }); };
// A cabbage or a clump of leaves
export function leafBall(r, tone) {
    const g = finish(new THREE.IcosahedronGeometry(r, 1)), p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(tone), C = [], v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); const l = 0.72 + 0.32 * (v.y * 0.5 + 0.5) + 0.1 * Math.sin(Math.atan2(v.z, v.x) * 5); C.push(c.r * l, c.g * l, c.b * l); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return g;
}

// The plain shape as it was: its faces, each in its material's colour
function plain(mesh) {
    const src = mesh.geometry, g = src.index ? src.toNonIndexed() : src.clone(), mats = [mesh.material].flat(), n = g.attributes.position.count, C = new Float32Array(n * 3);
    const groups = mats.length > 1 && src.groups.length ? src.groups : [{ start: 0, count: n, materialIndex: 0 }];
    for (const { start, count, materialIndex } of groups) { const c = mats[materialIndex].color; for (let i = start; i < Math.min(n, start + count); i++) C.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals();
    return finish(g);
}

// props: [mesh, round geometry] pairs, already placed in the scene. They leave it for the meshes returned, one a block
// (added after the glade's own merging, so that they stay apart).
export function propMeshes(scene, props) {
    scene.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(scene.matrixWorld).invert(), m4 = new THREE.Matrix4(), blocks = new Map(), out = [];
    for (const [mesh, round] of props) {
        m4.multiplyMatrices(inv, mesh.matrixWorld);
        const key = Math.floor(m4.elements[12] / 96) + ',' + Math.floor(m4.elements[14] / 96);
        const B = blocks.get(key) ?? blocks.set(key, [[], []]).get(key);
        B[0].push(plain(mesh).applyMatrix4(m4)); B[1].push(round.applyMatrix4(m4));
        mesh.parent.remove(mesh);
    }
    for (const B of blocks.values()) {
        const mat = flat(0xffffff, { vertexColors: true, flatShading: false }); mat.userData.ownLook = true;   /* (kept out of the place's merging: its geometry is swapped) */
        const shape = B.map(l => mergeGeometries(l)), m = new THREE.Mesh(shape[0], mat);
        m.userData.propShape = shape; m.castShadow = m.receiveShadow = true; out.push(m);
    }
    return out;
}
