// Character models v2 (2026-11-22 POC; reference: docs/3d/characters/reference_v2.jpg): one continuous, faceted,
// flat-coloured skinned mesh per character instead of stacked primitives. It is bent by the same joints the classic
// model animates (hips, spine, head, arms, legs — plain Groups used as bones), so every animation keeps working.
// createSkin(root, bones): build lofted tubes and sheets in the rig's rest pose (root-local), each vertex weighted to
// one or two joints, then .build() → a THREE.SkinnedMesh added to root.
import * as THREE from 'three';
import { LITE } from '../../../engine/lib.js';

// edits (optional): { "x,y,z" (a point's generated position, root-local, 4 decimals): [x, y, z] } — positions moved by hand
// in Blender (docs/3d/characters/BLENDER.md); every generated point keeps its key so the edits find it again.
const PK = new WeakMap();   // (a point's key while it stays where it was: skin.js vert)
export const pointKey = p => `${p.x.toFixed(4)},${p.y.toFixed(4)},${p.z.toFixed(4)}`;
// share (optional): (p) → an edited position or null — for points with no edit of their own (the female head takes
// the male's head edits this way: base.js)
// Structural keys (2026-11-26, the character layers — docs/3d/characters/LAYERS_PLAN.md): besides its position key, every
// point gets a key from where it sits in the build — its section (sk.section('head')), the shape it belongs to within the
// section, its ring and its place on the ring ('head.3.2.4') — the same on every body whatever its proportions. Points that
// touch share the key of the first one made (as the position keys always did). dry: map the points (position key →
// { t: structural key, p, bone, derived }) and build no mesh — buildBase's first pass.
// topo: the Sculptor's added and removed points and turned lines, in order — ['flip', tA, tB] turns the line between two triangles; [['add', tA, tB] (a new point halfway along the edge between
// the points tA and tB, keyed addKey(tA, tB); unmoved, it stays halfway between them as they are shaped) | ['remove', tA, tB]
// (tA merged into its neighbour tB: the faces between them go)], by structural key; applied to the faces once made.
export const addKey = (a, b) => { const s = [a, b].sort().join('|'); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return `add.${h.toString(16).padStart(8, '0')}`; };
// Painted faces (2026-11-27, the user: "find a way for me to paint the models, like the fox's tail tips"): a layer's
// "@paint" — { 'tA|tB|tC' (the face's three structural keys, sorted): '#hex' } — recolours those faces after the build.
// The colours before it are kept as the geometry's colorBase (the Sculptor shows the points in them).
export const faceKey = ts => [...ts].sort().join('|');
export function applyPaint(mesh, paint) {
    const geo = mesh?.geometry, col = geo?.attributes?.color, keys = mesh?.userData?.editKeys, pts = mesh?.userData?.points;
    if (!col || !keys || !pts) return;
    if (!geo.attributes.colorBase) geo.setAttribute('colorBase', col.clone());
    else col.copy(geo.attributes.colorBase);   // (painted again from the plain colours)
    mesh.userData.paint = paint && typeof paint === 'object' ? { ...paint } : {};
    const n = Object.keys(mesh.userData.paint).length; if (!n) { col.needsUpdate = true; return; }
    const c = new THREE.Color();
    for (let v = 0; v + 2 < keys.length; v += 3) {
        const ts = [keys[v], keys[v + 1], keys[v + 2]].map(k => pts.get(k)?.t); if (ts.some(t => !t)) continue;
        const hex = mesh.userData.paint[faceKey(ts)]; if (!hex) continue;
        c.set(hex); for (let j = 0; j < 3; j++) col.setXYZ(v + j, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
}
const PAINT_RE = /^#[0-9a-f]{6}$/i;
// the "@paint" of layers, merged in stack order (a later layer's face over an earlier one's; null clears it)
// Turned faces (2026-12-14, the user: "a triangle renders on the wrong face, can I fix it myself"): a layer's "@facing" —
// ['tA|tB|tC'…] (faceKey) — faces turned round (their corners' order reversed) after the build; listed twice up the stack,
// turned back. Applied to the mesh as it stands (a live rebuild: only the faces whose state changed are turned).
export function stackFacing(layers) { const on = new Set(); for (const L of layers) { const F = L?.['@facing']; if (Array.isArray(F)) for (const k of F) { if (typeof k !== 'string') continue; if (on.has(k)) on.delete(k); else on.add(k); } } return on; }
export function applyFacing(mesh, want) {
    const geo = mesh?.geometry, keys = mesh?.userData?.editKeys, pts = mesh?.userData?.points; if (!geo || !keys || !pts || geo.index) return;
    const have = mesh.userData.facing ?? new Set(), target = want instanceof Set ? want : new Set(want ?? []);
    if (!have.size && !target.size) return;
    const attrs = Object.values(geo.attributes); let n = 0;
    for (let v = 0; v + 2 < keys.length; v += 3) {
        const ts = [keys[v], keys[v + 1], keys[v + 2]].map(k => pts.get(k)?.t); if (ts.some(t => !t)) continue;
        const k = faceKey(ts); if (have.has(k) === target.has(k)) continue;
        for (const A of attrs) { const s = A.itemSize, a = A.array; for (let j = 0; j < s; j++) { const t = a[(v + 1) * s + j]; a[(v + 1) * s + j] = a[(v + 2) * s + j]; a[(v + 2) * s + j] = t; } A.needsUpdate = true; }
        const t = keys[v + 1]; keys[v + 1] = keys[v + 2]; keys[v + 2] = t; n++;
    }
    mesh.userData.facing = new Set(target);
    if (n) geo.computeVertexNormals();
}
export function stackPaint(layers) { const out = {}; for (const L of layers) { const P = L?.['@paint']; if (P && typeof P === 'object') for (const [k, v] of Object.entries(P)) { if (v === null) delete out[k]; else if (PAINT_RE.test(v)) out[k] = v; } } return out; }
// Cloth colours (2026-12-02, the user: every garment editable on its own): an outfit may colour a face with cloth(hex, slot,
// under) — the garment's colour, which garment it is (1 torso, 2 legs, 3 feet, 4 arms) and the plain colour under it. The
// mesh keeps both per vertex (clothSlot, clothUnder), so the garment can be lifted off as a piece of its own (base.js
// garmentShells) and the body under it shown plain.
export function cloth(hex, slot, under) { const c = new THREE.Color(hex); c.slot = slot; c.under = new THREE.Color(under ?? hex); return c; }
const C3 = v => (v?.isColor && v.slot != null ? v : new THREE.Color(typeof v === 'function' ? v(0) : v));   // (a cloth colour as it is; anything else read as a colour)
export function createSkin(root, bones, { edits = null, share = null, dry = false, topo = null } = {}) {
    root.updateMatrixWorld(true);
    let sect = 'body', calls = 0;
    const pts = new Map();   // position key → { t, p, bone, derived } (the first point made at that position)
    let shown = null;   /* (2026-12-17, the user: legs and feet apart in the Sculptor's switches) a part shown on its own, keys unchanged */
    const section = name => { sect = name; calls = 0; shown = null; };
    const shownAs = name => { shown = name; };
    const tag = (o, t) => { if (o && !o.t) o.t = t; return o; };
    const index = new Map(bones.map((b, i) => [b, i]));
    const at = (group, x = 0, y = 0, z = 0) => root.worldToLocal(group.localToWorld(new THREE.Vector3(x, y, z)));
    const lists = { front: { pos: [], col: [], si: [], sw: [], key: [], cs: [], cu: [] }, double: { pos: [], col: [], si: [], sw: [], key: [], cs: [], cu: [] }, glow: { pos: [], col: [], si: [], sw: [], key: [], cs: [], cu: [] } };   // (glow: an object's glowing parts — points like the rest, drawn unlit: 2026-12-09)
    let anyCloth = false;
    const tmp = new THREE.Color(), WN = new WeakMap();
    const Ct = v => { const c = C3(v); tmp.copy(c); return c; };   // (as tmp.set(v).clone() did: tmp keeps the last flat colour — a ring coloured round itself caps in it)
    function vert(L, p, w, c, key = null, t = null, p0 = null, show = null) {   /* p0: a derived point's position before any edit (its rest — the layers' offsets are measured from it) */   // key: a derived point's own stable key (its position may follow other points' edits)
        // (2026-12-10: a point is met by ~6 faces — its key kept on it while it stays put, its weights read once: half a villager's build was here)
        let k = key; if (k == null) { const m = PK.get(p); if (m && m.x === p.x && m.y === p.y && m.z === p.z) k = m.k; else { k = pointKey(p); PK.set(p, { x: p.x, y: p.y, z: p.z, k }); } }
        const q = edits?.[k] ?? share?.(p);
        const wl = (typeof w === 'function' ? w() : w);
        let W = WN.get(wl); if (!W) {   /* (a weight list read once: its bones' indices, weights summed to 1, the main bone — most lists are a ring's, met by every point on it) */
            const ws = wl.slice(0, 4), s = ws.reduce((a, [, v]) => a + v, 0) || 1; let bi = 0, bw = -1; for (const [b, v] of wl) if (v > bw) { bw = v; bi = index.get(b) ?? 0; }
            W = { si: [0, 1, 2, 3].map(i => (ws[i] ? index.get(ws[i][0]) ?? 0 : 0)), sw: [0, 1, 2, 3].map(i => (ws[i] ? ws[i][1] / s : 0)), bi }; WN.set(wl, W); }
        if (!pts.has(k)) pts.set(k, { t: t ?? `${sect}.${calls}.?${pts.size}`, p: (p0 ?? p).clone(), bone: W.bi, derived: !!key, ...((show ?? shown) ? { show: show ?? shown } : {}) });
        L.key.push(k); if (q) L.pos.push(q[0], q[1], q[2]); else L.pos.push(p.x, p.y, p.z); L.col.push(c.r, c.g, c.b);
        if (c.slot) { anyCloth = true; L.cs.push(c.slot); L.cu.push(c.under.r, c.under.g, c.under.b); } else { L.cs.push(0); L.cu.push(c.r, c.g, c.b); }
        L.si.push(W.si[0], W.si[1], W.si[2], W.si[3]); L.sw.push(W.sw[0], W.sw[1], W.sw[2], W.sw[3]);
    }
    // (2026-11-27, the user: "the horse's legs render inside out in the Sculptor — make sure it is solved everywhere"):
    // a loft's or a tube's faces are turned by where they lie, not by the order the rings were given — away from the
    // centre of their rings (toward it for an inward loft: a cape's lining). Rings going up and every tube were inside
    // out (drawn double-sided in the game, it hid; the Sculptor shows front faces only).
    const _n = new THREE.Vector3(), _e = new THREE.Vector3(), _m = new THREE.Vector3();
    function triOut(mat, a, b, c, color, centre, out = true) {
        const n = _n.subVectors(b.p, a.p).cross(_e.subVectors(c.p, a.p));   /* (scratch vectors: two new ones a face) */
        const m = _m.addVectors(a.p, b.p).add(c.p).multiplyScalar(1 / 3).sub(centre);
        if ((n.dot(m) < 0) === out) tri(mat, a, c, b, color); else tri(mat, a, b, c, color);
    }
    function tri(mat, a, b, c, color) { const L = lists[mat]; vert(L, a.p, a.w, color, a.key, a.t, a.p0, a.show); vert(L, b.p, b.w, color, b.key, b.t, b.p0, b.show); vert(L, c.p, c.w, color, c.key, c.t, c.p0, c.show); }
    // A loft: rings [{ c: Vector3, rx, rz, w: [[bone, weight]…] or (θ) => […], col, dy?(θ) }], θ = 0 at the front (+z).
    // opts: seg (sides), from/to (an open sheet between two angles), mat ('front' | 'double'), inward (faces inward),
    // axis 'y' (rings horizontal, the default) or 'z' (rings upright, for feet), shade(k 0…1 down the loft) → colour factor.
    function loft(rings, { seg = 8, from = 0, to = Math.PI * 2, mat = 'front', inward = false, axis = 'y', cap = false, capStart = false } = {}) {
        if (rings[0].pts) { seg = rings[0].pts.length; from = 0; to = Math.PI * 2; }   // hand-placed rings: their own point count, closed
        const closed = to - from >= Math.PI * 2 - 1e-6, n = closed ? seg : seg + 1;
        const ring = r => r.pts ? r.pts.map(([px, pz, py = 0]) => ({ p: new THREE.Vector3(r.c.x + px, r.c.y + py, r.c.z + pz), w: typeof r.w === 'function' ? r.w(Math.atan2(px, pz), px) : r.w })) : Array.from({ length: n }, (_, i) => {
            const th = from + (to - from) * (i / seg), s = Math.sin(th), co = Math.cos(th);
            if (r.shape) { const [ox, oz] = r.shape(th); return { p: new THREE.Vector3(r.c.x + ox, r.c.y + (r.dy ? r.dy(th) : 0), r.c.z + oz), w: typeof r.w === 'function' ? r.w(th) : r.w }; }   // a shaped outline (anatomy)
            const p = axis === 'y' ? new THREE.Vector3(r.c.x + s * r.rx, r.c.y + (r.dy ? r.dy(th) : 0), r.c.z + co * r.rz)
                : new THREE.Vector3(r.c.x + s * r.rx, r.c.y + co * r.rz, r.c.z + (r.dy ? r.dy(th) : 0));
            return { p, w: typeof r.w === 'function' ? r.w(th) : r.w };
        });
        const R = rings.map(ring), id = `${sect}.${++calls}`;
        R.forEach((row, k) => row.forEach((o, i) => { tag(o, `${id}.${k}.${i}`); if (rings[k].show) o.show = rings[k].show; }));   /* (a ring's own part in the Sculptor's switches: the hand at an arm's end) */
        for (let k = 0; k < rings.length - 1; k++) {
            const A = R[k], B = R[k + 1], colOf = rings[k].col, flatCol = typeof colOf === 'function' ? null : Ct(colOf);
            for (let i = 0; i < seg; i++) {
                const j = closed ? (i + 1) % n : i + 1, a = A[i], b = A[j], c = B[j], d = B[i];
                // a ring's colour may vary round it (a coat open over a shirt): col(θ) at the face's middle
                const col = flatCol ?? C3(colOf(Math.atan2((a.p.x + b.p.x) / 2 - rings[k].c.x, (a.p.z + b.p.z) / 2 - rings[k].c.z)));
                const mid = rings[k].c.clone().add(rings[k + 1].c).multiplyScalar(0.5);   // (the faces turned away from their rings' centre: see triOut)
                triOut(mat, a, d, c, col, mid, !inward); triOut(mat, a, c, b, col, mid, !inward);
            }
        }
        if (capStart) {   // close the first ring too (a dome's top, a heel's back)
            const first = R[0], cr = rings[0], c = { p: cr.c.clone(), w: typeof cr.w === 'function' ? cr.w(0) : cr.w, t: `${id}.c0` }, col = typeof cr.col === 'function' ? tmp.clone() : Ct(cr.col);   /* (a ring coloured round itself: its cap as before) */
            const inside = (rings[1] ?? rings[0]).c;   // (the cap faces away from the next ring: out of the shape)
            for (let i = 0; i < seg; i++) { const j = (i + 1) % n; triOut(mat, first[j], c, first[i], col, inside, !inward); }
        }
        if (cap) {   // close the last ring with a fan
            const last = R.at(-1), cr = rings.at(-1), c = { p: cr.c.clone(), w: typeof cr.w === 'function' ? cr.w(0) : cr.w, t: `${id}.c1`, show: cr.show }, col = typeof cr.col === 'function' ? tmp.clone() : Ct(cr.col);
            const inside = (rings.at(-2) ?? rings.at(-1)).c;
            for (let i = 0; i < seg; i++) { const j = (i + 1) % n; triOut(mat, last[i], c, last[j], col, inside, !inward); }
        }
    }
    // A tube along any path (a ponytail, a strap): points [{ c: Vector3, r, rz?, w, col }], rings square to the path.
    function tube(P, { seg = 7, mat = 'front', cap = true } = {}) {
        const up = new THREE.Vector3(1, 0, 0), R = [], id = `${sect}.${++calls}`;
        for (let k = 0; k < P.length; k++) {
            const a = P[Math.max(0, k - 1)].c, b = P[Math.min(P.length - 1, k + 1)].c, t = b.clone().sub(a).normalize();
            const u = up.clone().sub(t.clone().multiplyScalar(up.dot(t))).normalize(), v = t.clone().cross(u).normalize();
            R.push(Array.from({ length: seg }, (_, i) => { const th = (i / seg) * Math.PI * 2; return { p: P[k].c.clone().addScaledVector(u, Math.cos(th) * P[k].r).addScaledVector(v, Math.sin(th) * (P[k].rz ?? P[k].r)), w: P[k].w, t: `${id}.${k}.${i}` }; }));
        }
        for (let k = 0; k < P.length - 1; k++) {
            const A = R[k], B = R[k + 1], col = Ct(P[k].col);
            const mid = P[k].c.clone().add(P[k + 1].c).multiplyScalar(0.5);
            for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; triOut(mat, A[i], B[i], B[j], col, mid); triOut(mat, A[i], B[j], A[j], col, mid); }
        }
        if (cap) { const last = R.at(-1), c = { p: P.at(-1).c.clone(), w: P.at(-1).w, t: `${id}.c1` }, col = Ct(P.at(-1).col), inside = (P.at(-2) ?? P.at(-1)).c; for (let i = 0; i < seg; i++) triOut(mat, last[i], c, last[(i + 1) % seg], col, inside); }
    }
    // Hand-authored faces: polygons of {p, w} points (fan-triangulated), turned to face away from `centre` (a convex-ish part
    // such as a head: no winding to get wrong). Coplanar points make one clean flat plane.
    function poly(points, col, centre) {
        const c = C3(col), id = `${sect}.${++calls}`;
        points.forEach((o, i) => tag(o, `${id}.${i}`));
        for (let i = 1; i < points.length - 1; i++) {
            let a = points[0], b = points[i], d = points[i + 1];
            const n = b.p.clone().sub(a.p).cross(d.p.clone().sub(a.p)), m = a.p.clone().add(b.p).add(d.p).multiplyScalar(1 / 3).sub(centre);
            if (n.dot(m) < 0) [b, d] = [d, b];
            tri('front', a, b, d, c);
        }
    }
    // ---- the added and removed points (topo) ----
    const rec = (L, i) => ({ pos: L.pos.slice(i * 3, i * 3 + 3), col: L.col.slice(i * 3, i * 3 + 3), si: L.si.slice(i * 4, i * 4 + 4), sw: L.sw.slice(i * 4, i * 4 + 4), key: L.key[i], cs: L.cs[i], cu: L.cu.slice(i * 3, i * 3 + 3) });
    // each face (three vertices) → the faces it becomes. With `match` (keys → bool), only the faces it picks go through fn;
    // the rest are copied as they are, and a list with none is left untouched (2026-12-10: every topo op rebuilt every
    // list vertex by vertex — ~0.2 s a villager, 3 s for New Ravenspire's townsfolk)
    function rewrite(L, fn, match = null) {
        const K = L.key, n = K.length;
        if (match) { let any = false; for (let i = 0; i < n; i += 3) if (match(K[i], K[i + 1], K[i + 2])) { any = true; break; } if (!any) return; }
        const out = { pos: [], col: [], si: [], sw: [], key: [], cs: [], cu: [] };
        const raw = v => { for (let c = 0; c < 3; c++) { out.pos.push(L.pos[v * 3 + c]); out.col.push(L.col[v * 3 + c]); out.cu.push(L.cu[v * 3 + c]); } for (let c = 0; c < 4; c++) { out.si.push(L.si[v * 4 + c]); out.sw.push(L.sw[v * 4 + c]); } out.key.push(K[v]); out.cs.push(L.cs[v]); };
        for (let i = 0; i < n; i += 3) {
            if (match && !match(K[i], K[i + 1], K[i + 2])) { raw(i); raw(i + 1); raw(i + 2); continue; }
            for (const tr of fn([rec(L, i), rec(L, i + 1), rec(L, i + 2)])) for (const v of tr) { out.pos.push(...v.pos); out.col.push(...v.col); out.si.push(...v.si); out.sw.push(...v.sw); out.key.push(v.key); out.cs.push(v.cs); out.cu.push(...v.cu); }
        }
        Object.assign(L, out);
    }
    // The topo ops on the faces in place (2026-12-10: each op used to copy every list whole — ~0.2 s a villager): each list
    // as slots of triangles (a slot is a face as it was, holding the faces it became, in order) and an index from a point's
    // key to the slots using it; flattened back once at the end, in the same order as before.
    function applyTopo() {
        const byT = new Map(); for (const [k, r] of pts) byT.set(r.t, k);
        const S = {};
        // (2026-12-10, perf: a slot is made into vertex records only when an op touches it — most faces never are — and the
        // lists are rewritten only if any was; the same faces, in the same order)
        const load = () => { for (const [nm, L] of Object.entries(lists)) { const ix = new Map(), n = L.key.length / 3; for (let i = 0; i < L.key.length; i++) { const k = L.key[i]; (ix.get(k) ?? ix.set(k, new Set()).get(k)).add((i / 3) | 0); } S[nm] = { slots: new Array(n).fill(null), ix, L, dirty: false }; } };
        const get = (T, si) => T.slots[si] ?? (T.slots[si] = [[rec(T.L, si * 3), rec(T.L, si * 3 + 1), rec(T.L, si * 3 + 2)]]);
        const flush = () => { for (const [nm, L] of Object.entries(lists)) { const T = S[nm]; if (!T.dirty) continue; const out = { pos: [], col: [], si: [], sw: [], key: [], cs: [], cu: [] };
            for (let s2 = 0; s2 < T.slots.length; s2++) { const sl = T.slots[s2];
                if (!sl) { for (let i = s2 * 3; i < s2 * 3 + 3; i++) { out.pos.push(L.pos[i * 3], L.pos[i * 3 + 1], L.pos[i * 3 + 2]); out.col.push(L.col[i * 3], L.col[i * 3 + 1], L.col[i * 3 + 2]); out.si.push(L.si[i * 4], L.si[i * 4 + 1], L.si[i * 4 + 2], L.si[i * 4 + 3]); out.sw.push(L.sw[i * 4], L.sw[i * 4 + 1], L.sw[i * 4 + 2], L.sw[i * 4 + 3]); out.key.push(L.key[i]); out.cs.push(L.cs[i]); out.cu.push(L.cu[i * 3], L.cu[i * 3 + 1], L.cu[i * 3 + 2]); } continue; }
                for (const tr of sl) for (const v of tr) { out.pos.push(v.pos[0], v.pos[1], v.pos[2]); out.col.push(v.col[0], v.col[1], v.col[2]); out.si.push(v.si[0], v.si[1], v.si[2], v.si[3]); out.sw.push(v.sw[0], v.sw[1], v.sw[2], v.sw[3]); out.key.push(v.key); out.cs.push(v.cs); out.cu.push(v.cu[0], v.cu[1], v.cu[2]); } }
            Object.assign(L, out); } };
        const setSlot = (T, si, tris) => { T.dirty = true; for (const tr of get(T, si)) for (const v of tr) T.ix.get(v.key)?.delete(si); T.slots[si] = tris; for (const tr of tris) for (const v of tr) (T.ix.get(v.key) ?? T.ix.set(v.key, new Set()).get(v.key)).add(si); };
        load();
        for (const op of topo ?? []) {
            if (!Array.isArray(op)) continue;
            const [kind, tA, tB] = op, ka = byT.get(tA), kb = byT.get(tB); if (!ka || !kb || ka === kb) continue;
            if (kind === 'add') {
                const t = addKey(tA, tB); if (byT.has(t)) continue;
                const ra = pts.get(ka), rb = pts.get(kb), pm = ra.p.clone().add(rb.p).multiplyScalar(0.5), km = pointKey(pm); if (pts.has(km)) continue;
                pts.set(km, { t, p: pm, bone: ra.bone, derived: false }); byT.set(t, km);
                const q = edits?.[km];   // (moved by a layer: where the layer puts it, like any point; else halfway, as the ends are shaped)
                const split = tr => {
                    for (let i = 0; i < 3; i++) {
                        const j = (i + 1) % 3, o = (i + 2) % 3, a = tr[i], b = tr[j];
                        if (!((a.key === ka && b.key === kb) || (a.key === kb && b.key === ka))) continue;
                        const w = new Map(); for (const v of [a, b]) for (let n = 0; n < 4; n++) if (v.sw[n]) w.set(v.si[n], (w.get(v.si[n]) ?? 0) + v.sw[n] / 2);
                        const ws = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = ws.reduce((x, [, v]) => x + v, 0) || 1;
                        const m = { pos: q ? [q[0], q[1], q[2]] : a.pos.map((v, n) => (v + b.pos[n]) / 2), col: a.col, cs: a.cs, cu: a.cu, si: [0, 1, 2, 3].map(n => ws[n]?.[0] ?? 0), sw: [0, 1, 2, 3].map(n => (ws[n]?.[1] ?? 0) / sum), key: km };
                        return [[a, m, tr[o]], [m, b, tr[o]]];
                    }
                    return [tr];
                };
                for (const T of Object.values(S)) {
                    const A = T.ix.get(ka), B = T.ix.get(kb); if (!A?.size || !B?.size) continue;
                    for (const si of [...A].filter(x => B.has(x))) { const tris = []; for (const tr of get(T, si)) tris.push(...split(tr)); setSlot(T, si, tris); }
                }
            } else if (kind === 'flip') {   // (2026-11-27) turn the line tA–tB between its two triangles to join their other two corners
                for (const T of Object.values(S)) {
                    const A = T.ix.get(ka), B = T.ix.get(kb); if (!A?.size || !B?.size) continue;
                    const hits = []; for (const si of [...A].filter(x => B.has(x)).sort((x, y) => x - y)) get(T, si).forEach((tr, ti) => { if (tr.some(v => v.key === ka) && tr.some(v => v.key === kb)) hits.push([si, ti]); });
                    if (hits.length !== 2) continue;   // (not a line between two faces of this list: nothing to turn)
                    const T1 = get(T, hits[0][0])[hits[0][1]], T2 = get(T, hits[1][0])[hits[1][1]];
                    const rot = (Tr, x, y) => { for (let r = 0; r < 3; r++) { const t = [Tr[r], Tr[(r + 1) % 3], Tr[(r + 2) % 3]]; if (t[0].key === x && t[1].key === y) return t; } return null; };
                    let t1 = rot(T1, ka, kb), t2 = t1 && rot(T2, kb, ka); if (!t1 || !t2) { t1 = rot(T1, kb, ka); t2 = t1 && rot(T2, ka, kb); }
                    if (!t1 || !t2) continue;
                    const [a, b, c] = t1, d = t2[2];   // (a→b→c and b→a→d: the quad a, d, b, c — its other diagonal c–d, the faces kept turned outward)
                    for (const [[si, ti], tri] of [[hits[0], [a, d, c]], [hits[1], [d, b, c]]]) { const tris = get(T, si).slice(); tris[ti] = tri; setSlot(T, si, tris); }
                }
            } else if (kind === 'remove') {
                let to = null;
                for (const T of Object.values(S)) { const B = T.ix.get(kb); if (!B?.size) continue; const si = Math.min(...B); for (const tr of get(T, si)) { to = tr.find(v => v.key === kb); if (to) break; } if (to) { to = { ...to }; break; } }
                if (!to) continue;
                for (const T of Object.values(S)) {
                    const A = T.ix.get(ka); if (!A?.size) continue;
                    for (const si of [...A]) {
                        const tris = [];
                        for (const tr of get(T, si)) { if (!tr.some(v => v.key === ka)) { tris.push(tr); continue; } if (tr.some(v => v.key === kb)) continue; tris.push(tr.map(v => v.key === ka ? { ...to, col: v.col, cs: v.cs, cu: v.cu } : v)); }
                        setSlot(T, si, tris);
                    }
                }
                pts.delete(ka); byT.delete(tA);
            }
        }
        flush();
    }
    function build() {
        if (topo?.length) applyTopo();
        if (dry) return { points: pts };   // (the first pass: the map only)
        const geo = new THREE.BufferGeometry(), all = { pos: [], col: [], si: [], sw: [], key: [], cs: [], cu: [] };
        const groups = [];
        let glowStart = null;
        for (const [m, key] of [['front', 0], ['double', 1], ['glow', 2]]) {
            const L = lists[m], start = all.pos.length / 3; if (m === 'glow') glowStart = start;
            for (const k of Object.keys(all)) all[k] = all[k].concat(L[k]);   /* (concat: a spread of a whole list was a sixth of a villager's build) */
            groups.push([start, L.pos.length / 3, key]);
        }
        geo.setAttribute('position', new THREE.Float32BufferAttribute(all.pos, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(all.col, 3));
        geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(all.si, 4));
        geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(all.sw, 4));
        if (anyCloth) { geo.setAttribute('clothSlot', new THREE.Float32BufferAttribute(all.cs, 1)); geo.setAttribute('clothUnder', new THREE.Float32BufferAttribute(all.cu, 3)); }
        for (const [s, c, m] of groups) if (c) geo.addGroup(s, c, m);
        geo.computeVertexNormals();
        const Mat = LITE ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial, extra = LITE ? {} : { roughness: 0.85, metalness: 0.05 };
        const mats = [new Mat({ vertexColors: true, flatShading: true, ...extra }), new Mat({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, ...extra }), ];
        const glowN = lists.glow.pos.length; if (glowN) mats.push(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));   // (only an object with glowing parts: a creature's hit flash reads every material's emissive)
        /* low: one double-sided material, one draw (2026-12-06: two groups = two draws for every creature and person; a single
           material draws the whole geometry, its groups ignored) */
        const mesh = new THREE.SkinnedMesh(geo, LITE ? (glowN ? [mats[1], mats[1], mats[2]] : mats[1]) : mats);
        mesh.castShadow = mesh.receiveShadow = true; mesh.userData.keep = mesh.userData.v2 = true;
        root.add(mesh); root.updateMatrixWorld(true);
        mesh.bind(new THREE.Skeleton(bones));
        /* culled by its rest pose's sphere, grown so a swing, a lunge or a wing never leaves it (2026-12-06: drawn always, every
           creature within reach cost its draws behind the camera too — the East Road's 36 creatures, 72 draws) */
        /* (bound in its rest pose: the geometry's own sphere — a skinned mesh's computeBoundingSphere poses every vertex through its bones) */
        geo.computeBoundingSphere(); mesh.boundingSphere = geo.boundingSphere.clone(); mesh.boundingSphere.radius = mesh.boundingSphere.radius * 1.6 + 0.3; mesh.frustumCulled = true;
        mesh.userData.editKeys = all.key; if (glowN) mesh.userData.glowStart = glowStart;   // (where the glowing faces begin: props.js shapedProp)   // (per vertex: the point's generated key — the Blender round trip)
        mesh.userData.points = pts;   // (position key → structural key, rest position, bone: the layers)
        return mesh;
    }
    // A point that is not drawn but that drawn points are derived from (the chin's old corner, under its rounded tip): mapped
    // with its own structural key, so the layers can move it — and what follows it follows.
    function note(o, t) { const k = pointKey(o.p); if (!pts.has(k)) { const wl = typeof o.w === 'function' ? o.w() : o.w; let bi = 0, bw = -1; for (const [b, v] of wl ?? []) if (v > bw) { bw = v; bi = index.get(b) ?? 0; } pts.set(k, { t, p: o.p.clone(), bone: bi, derived: false }); } return o; }
    // Ready-made faces (2026-11-28, LIBRARY_PLAN phase 3 — props and weapons in the Sculptor): [[a, b, c, colour]…], each
    // corner { p, w, t } with its own structural key t, kept as given (already turned outward by the model they come from)
    function faces(list) { for (const [a, b, c, col, glow] of list) tri(glow ? 'glow' : 'double', a, b, c, Ct(col)); }
    // (2026-12-16) live(): the points made so far where they stand, the layers' edits applied — the hanging cloth measures the body by it
    const live = () => { const o = []; for (const [k, v] of pts) { const q = edits?.[k]; o.push({ t: v.t, bone: v.bone, p: q ? new THREE.Vector3(q[0], q[1], q[2]) : v.p }); } return o; };
    return { at, loft, tube, poly, faces, build, section, shownAs, note, live, get points() { return pts; } };
}

// A hand-placed ring: half its outline on the +x side, from the front centre (x = 0, z > 0) round to the back centre
// (x = 0, z < 0); mirrored to the −x side. Every ring of one loft must have the same number of points.
export function ringPts(half) {
    const out = [...half];
    for (let i = half.length - 2; i >= 1; i--) out.push([-half[i][0], half[i][1], half[i][2] ?? 0]);   // (a third value: that point's own height offset)
    return out;   // front centre, +x side…, back centre, −x side… (θ increasing: the loft's own direction)
}
// An anatomical ring outline: half-width w, depth to the front df and to the back db, plus radial bumps
// [{ th, amp, wd }] (a pectoral, a shoulder blade, a calf…). θ = 0 at the front, +π/2 toward +x.
export function profile(w, df, db, bumps = []) {
    return th => {
        const s = Math.sin(th), c = Math.cos(th);
        let x = s * w, z = c * (c > 0 ? df : db);
        for (const b of bumps) { let d = th - b.th; d = Math.atan2(Math.sin(d), Math.cos(d)); const k = b.amp * Math.exp(-((d / b.wd) ** 2)); x += s * k; z += c * k; }
        return [x, z];
    };
}
// Weight helpers: a blend from bone a to bone b as t goes 0 → 1.
export const blend = (a, b, t) => (t <= 0 ? [[a, 1]] : t >= 1 ? [[b, 1]] : [[a, 1 - t], [b, t]]);
export const lerpV = (a, b, t) => a.clone().lerp(b, t);

// Moved points (absolute rest positions, by position key — what the point editor and the Blender import produce) → a layer
// ({ structural key: offset in its bone's frame }), for a built body mesh: the offsets from the body as generated (no layer).
export function layerFromPositions(mesh, positions) {
    const pts = mesh.userData.points, out = {}, bindInv = mesh.bindMatrix.clone().invert(), M = new THREE.Matrix3(), d = new THREE.Vector3();
    const frames = mesh.skeleton.boneInverses.map(bi => new THREE.Matrix3().setFromMatrix4(bindInv.clone().multiply(bi.clone().invert())).invert());
    for (const [k, q] of Object.entries(positions)) {
        const r = pts?.get(k); if (!r) continue;
        d.set(q[0] - r.p.x, q[1] - r.p.y, q[2] - r.p.z);
        if (d.lengthSq() < 1e-12) continue;
        M.copy(frames[r.bone]); d.applyMatrix3(M);
        out[r.t] = [+d.x.toFixed(6), +d.y.toFixed(6), +d.z.toFixed(6)];
    }
    return out;
}
