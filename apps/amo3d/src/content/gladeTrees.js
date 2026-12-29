// The glade's finer trees (2026-12-26, the user: "work on the trees a bit, don't make them too heavy — they are already very
// nice"): the same trees where they stood, the leafy ones rounder. Broad crowns are clumps of
// uneven leaf masses instead of clean balls; pines are tiers of drooping boughs with a ragged hem; trunks spread at the foot;
// birches have their marks. The shade is painted in: dark in the heart and underneath, light and warmer on top.
// A crown changes shape by swapping the mesh's geometry (Options › Graphics › Look › Trees and bushes): no draw call more, nothing to reload.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32, fbm, smoothstep } from '../engine/lib.js';
import { wildTreeShapes } from './wildTrees.js';
import { liteShadow } from '../engine/liteShadow.js';

const bare = g => { const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('uv'); return o; };
export const white = g => { const o = g.index ? g.toNonIndexed() : g.clone(); o.deleteAttribute('uv'); o.computeVertexNormals(); o.setAttribute('color', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count * 3).fill(1), 3)); return o; };
// paint(g, f): a colour for each face from its middle (x, y, z) and its number
function paint(g, f) {
    const p = g.attributes.position, C = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 3) {
        const c = f((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, i / 3);
        for (let v = 0; v < 3; v++) C.set(c, (i + v) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals();
    return g;
}
export const leafLight = (rng, l) => { const k = l * (0.93 + rng() * 0.14); return [k * (0.92 + 0.12 * l), k, k * (1.06 - 0.16 * l)]; };   // (bluer in the shade, warmer in the light)

// A leaf mass: a ball pushed in and out a little, flatter underneath. Lit mostly as the ball it is, a little by its facets
// (2026-12-26, the user: the leafy trees and the bushes "a bit rounder"): the roundness costs no triangle.
const ROUND = 0.72;
function clump(rng, r, detail, x, y, z, sy = 0.86) {
    const g = bare(new THREE.IcosahedronGeometry(1, detail)), p = g.attributes.position, off = rng() * 80;
    for (let i = 0; i < p.count; i++) {
        const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = r * (0.92 + 0.17 * fbm(a * 1.7 + off, c * 1.7 + b * 2.1 - off, 2));
        p.setXYZ(i, a * k, b * k * (b < 0 ? sy * 0.72 : sy), c * k);
    }
    g.computeVertexNormals();
    const n = g.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) / sy, p.getZ(i)).normalize().multiplyScalar(ROUND); n.setXYZ(i, ...v.set(v.x + n.getX(i) * (1 - ROUND), v.y + n.getY(i) * (1 - ROUND), v.z + n.getZ(i) * (1 - ROUND)).normalize().toArray()); }
    g.userData.ball = { x, y, z, r, sy };
    return g.rotateY(rng() * 6.28).translate(x, y, z);
}
// The faces buried in a neighbouring leaf mass are left out: nobody sees them. (0.84: well inside its bumps and flat facets)
function unburied(list) {
    const inBall = (b, x, y, z) => Math.hypot(x - b.x, (y - b.y) / (b.sy * (y < b.y ? 0.72 : 1)), z - b.z) < b.r * 0.84;
    return list.map(g => {
        const p = g.attributes.position, n = g.attributes.normal, P = [], N = [];
        for (let i = 0; i < p.count; i += 3) {
            if (list.some(o => o !== g && [0, 1, 2].every(k => inBall(o.userData.ball, p.getX(i + k), p.getY(i + k), p.getZ(i + k))))) continue;
            for (let k = i; k < i + 3; k++) { P.push(p.getX(k), p.getY(k), p.getZ(k)); N.push(n.getX(k), n.getY(k), n.getZ(k)); }
        }
        const o = new THREE.BufferGeometry();
        o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        return o;
    });
}
function crownOf(rng, list, cy, H) {
    const g = mergeGeometries(unburied(list)), p = g.attributes.position, C = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {   // (shaded point by point: no face stands out)
        const x = p.getX(i), y = p.getY(i) - cy, z = p.getZ(i), up = smoothstep(-H, H, y), out = Math.min(1, Math.hypot(x, z, y * 0.8) / (H * 1.35)), l = 0.5 + 0.48 * up + 0.24 * out * out;
        C.set([l * (0.92 + 0.12 * l), l, l * (1.06 - 0.16 * l)], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return g;
}
function broad(rng) {
    const list = [clump(rng, 1.75, 2, 0, 3.75, 0), clump(rng, 1.25, 1, 1.25, 3.2, 0.25), clump(rng, 1.2, 1, -1.1, 3.35, 0.6), clump(rng, 1.1, 1, 0.2, 3.15, -1.2), clump(rng, 1.0, 1, 0.1, 4.75, 0.2)];
    for (const [a, y, d, r] of [[0.9, 4.2, 1.35, 0.62], [3.6, 4.1, 1.4, 0.6], [2.0, 2.75, 1.75, 0.55]])
        list.push(clump(rng, r * 1.12, 1, Math.cos(a) * d, y, Math.sin(a) * d));
    return crownOf(rng, list, 3.6, 1.7);
}
function birch(rng) {
    const list = [clump(rng, 0.95, 1, 0, 3.7, 0, 1.3)];
    for (const [a, y, d, r] of [[0.4, 4.5, 0.42, 0.72], [2.8, 3.1, 0.5, 0.72], [4.6, 3.9, 0.6, 0.6], [1.6, 3.2, 0.55, 0.55], [3.6, 4.95, 0.2, 0.62]]) list.push(clump(rng, r * 1.12, 0, Math.cos(a) * d, y, Math.sin(a) * d, 1.2));
    return crownOf(rng, list, 3.9, 1.4);
}
function bush(rng) {
    return crownOf(rng, [clump(rng, 0.7, 1, 0, 0.42, 0, 0.9), clump(rng, 0.52, 1, 0.5, 0.34, 0.2, 0.9), clump(rng, 0.46, 1, -0.36, 0.3, 0.38, 0.9)], 0.4, 0.62);
}
export const bushShapes = (old, inst = false) => { const g = bush(mulberry32(612)); return [white(old), inst ? liteShadow(g, crownOf(mulberry32(7), [clump(mulberry32(7), 0.72, 0, 0, 0.42, 0, 0.9), clump(mulberry32(8), 0.5, 0, 0.5, 0.34, 0.2, 0.9)], 0.4, 0.62)) : g]; };   // (inst: drawn in instances, with its light shadow)
// A pine: tiers of boughs — each a skirt of points hanging out and down, with its own underside
function pine(rng) {
    const P = [], T = [[1.55, 1.25, 1.75], [1.28, 2.15, 1.6], [0.98, 3.05, 1.45], [0.64, 3.9, 1.5]], N = 7;   // (radius, hem height, height of the tier)
    for (const [r, y0, h] of T) {
        const turn = rng() * 6.28, rim = [];
        for (let i = 0; i < N * 2; i++) { const a = turn + i * Math.PI / N + (rng() - 0.5) * 0.14, tip = i % 2 === 0, d = r * (tip ? 1 + rng() * 0.16 : 0.72 + rng() * 0.08); rim.push([Math.cos(a) * d, y0 + (tip ? -0.12 - rng() * 0.16 : 0.16), Math.sin(a) * d]); }
        const top = [0, y0 + h, 0], under = [0, y0 + 0.42, 0];
        for (let i = 0; i < rim.length; i++) { const a = rim[i], b = rim[(i + 1) % rim.length]; P.push(...top, ...b, ...a, ...under, ...a, ...b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    return paint(g, (x, y, z, f) => leafLight(rng, (f & 1) ? 0.5 : 0.68 + 0.36 * smoothstep(1.3, 4.9, y)));
}
function trunk(rng, r0, r1, H, sides, { roots = 0, marks = false, limbs = [] } = {}) {
    const g = bare(new THREE.CylinderGeometry(r1, r0, H, sides, marks ? 9 : 1, true).translate(0, H / 2, 0)), list = [g, ...limbs.map(bare)];
    for (let i = 0; i < roots; i++) { const a = i / roots * 6.283 + rng() * 0.6; list.push(bare(new THREE.ConeGeometry(r0 * 0.6, r0 * 3.2, 3, 1, true).rotateZ(0.42).translate(r0 * 1.05, r0 * 1.1, 0).rotateY(a))); }
    return paint(mergeGeometries(list), (x, y) => { const k = marks && y > 0.4 && rng() < 0.2 ? 0.28 : 0.72 + 0.32 * smoothstep(0, H * 0.6, y) + (rng() - 0.5) * 0.1; return [k, k, k]; });
}

// A birch's trunk (2026-12-27, the user: the birches' bark needs work): white bark, its thin dark lines lying across it and
// going part of the way round, a few black scars where boughs fell, the foot dark, cracked and spreading.
function birchTrunk(rng, H = 4.4, sides = 9) {
    const P = [], N = [], C = [], ys = [0, 0.16, 0.42, 0.8, 2.4, H], TAU = 6.2832;
    const rad = y => 0.155 - 0.075 * y / H + 0.1 * Math.exp(-y * 6), at = (a, y, out = 0) => { const w = 1 + 0.35 * Math.exp(-y * 5) * Math.sin(a * 3 + 1), r = rad(y) * w + out; return [Math.cos(a) * r + 0.05 * Math.sin(y / H * 3.14), y, Math.sin(a) * r]; };
    const pt = (a, y, k, out) => { P.push(...at(a, y, out)); N.push(Math.cos(a), 0.05, Math.sin(a)); C.push(...k); };
    const bark = (a, y) => { const old = 1 - smoothstep(0.12, 0.75, y + 0.16 * Math.sin(a * 4 + 2)), l = 0.95 + 0.09 * fbm(a * 1.3 + 5, y * 1.1, 2); return [l * (1 - 0.66 * old), l * (0.985 - 0.67 * old), l * (0.95 - 0.67 * old)]; };
    for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i < sides; i++) {
        const a = i / sides * TAU, b = (i + 1) / sides * TAU, lo = ys[j], hi = ys[j + 1];
        for (const [q, y] of [[a, lo], [a, hi], [b, hi], [a, lo], [b, hi], [b, lo]]) pt(q, y, bark(q, y));
    }
    // a mark: a sliver lying on the bark, pointed at both ends (n pieces round the trunk, so that it follows it)
    const mark = (a, y, span, h, k, drop = 0) => {
        const n = Math.max(2, Math.ceil(span / 0.5)), th = t => h * Math.sin(Math.PI * t) ** 0.6, lift = 0.007;
        for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, p = a + (t - 0.5) * span, q = a + (u - 0.5) * span, d = v => drop * Math.abs(v - 0.5) * 2;
            for (const [w, v, s] of [[p, t, -1], [p, t, 1], [q, u, 1], [p, t, -1], [q, u, 1], [q, u, -1]]) pt(w, y - d(v) + s * th(v) / 2, k, lift); }
    };
    for (let y = 0.7; y < H - 0.5; y += 0.1 + rng() * 0.16) { const l = 0.2 + rng() * 0.2; mark(rng() * TAU, y, 0.45 + rng() * 1.2, 0.014 + rng() * 0.024, [l, l * 0.94, l * 0.88]); }
    for (let i = 0; i < 5; i++) { const y = 0.9 + i * 0.62 + rng() * 0.3, a = i * 2.4 + rng(); mark(a, y, 0.95, 0.1 + rng() * 0.05, [0.13, 0.12, 0.11], 0.07); }   /* (the scars: a brow with its ends down) */
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return g;
}

// What each casts (engine/liteShadow.js): two skirts, two or three plain masses, a plain stem
let LITE = null;
const lite = k => (LITE ??= (() => { const r = mulberry32(29), ball = (...a) => clump(r, a[0], 0, ...a.slice(1)); return {
    pine: skirts(r, [[1.5, 1.35, 2.4], [1.0, 3.0, 2.3]], 4),
    broad: crownOf(r, [ball(1.85, 0, 3.8, 0), ball(1.3, 1.1, 3.25, 0.3), ball(1.25, -1.0, 3.3, 0.5)], 3.6, 1.7),
    birch: crownOf(r, [ball(1.0, 0.05, 4.3, 0, 1.25), ball(0.88, -0.2, 3.3, 0.2, 1.1)], 3.9, 1.4),
    stem: bare(new THREE.CylinderGeometry(0.12, 0.18, 4.2, 5, 1, true).translate(0, 2.1, 0)),
}; })())[k];
// { pine | broad | birch: { trunk: [plain, fine], crown: [plain, fine] } } — plain: the shapes given, whitened (one material draws both)
export function gladeTreeShapes(old) {
    const rng = mulberry32(20261226), limb = (r0, r1, l, rz, ry, x, y, z) => new THREE.CylinderGeometry(r0, r1, l, 4, 1, true).rotateZ(rz).rotateY(ry).translate(x, y, z);
    const fine = {
        pine: { trunk: trunk(rng, 0.27, 0.15, 2.0, 6, { roots: 3 }), crown: pine(rng) },
        broad: { trunk: trunk(rng, 0.36, 0.2, 2.8, 7, { roots: 4, limbs: [limb(0.07, 0.13, 1.5, -0.9, 0, 0.55, 2.5, 0), limb(0.07, 0.12, 1.3, 0.8, 2, 0.19, 2.45, 0.42), limb(0.06, 0.11, 1.2, 0.85, 4.4, 0.1, 2.6, -0.4)] }), crown: broad(rng) },
        birch: { trunk: birchTrunk(rng), crown: birch(rng) },
    };
    for (const k of Object.keys(fine)) fine[k].crown = liteShadow(fine[k].crown, lite(k)); fine.birch.trunk = liteShadow(fine.birch.trunk, lite('stem'), 1);
    return Object.fromEntries(Object.entries(old).map(([k, o]) => [k, { trunk: [white(o.trunk), fine[k].trunk], crown: [white(o.crown), fine[k].crown], far: o.far && white(o.far) }]));
}

// The open land's trees in the same hand (engine/stream.js): on your own tile the glade's; a tile away one or three leaf masses,
// far one, each shaded and lit as a ball — about as many triangles as the plain ones they stand in for. low: Low's plainer set.
// → { pine | broad | birch: { own, mid, far: { trunk: [plain, fine], crown: [plain, fine] } } }
function skirts(rng, tiers, N, under = true) {
    const P = [];
    for (const [r, y0, h] of tiers) {
        const turn = rng() * 6.28, rim = [];
        for (let i = 0; i < N * 2; i++) { const a = turn + i * Math.PI / N, tip = i % 2 === 0, d = r * (tip ? 1.08 : 0.76); rim.push([Math.cos(a) * d, y0 + (tip ? -0.18 : 0.14), Math.sin(a) * d]); }
        for (let i = 0; i < rim.length; i++) { const a = rim[i], b = rim[(i + 1) % rim.length]; P.push(0, y0 + h, 0, ...b, ...a); if (under) P.push(0, y0 + 0.4, 0, ...a, ...b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    return paint(g, (x, y, z, f) => leafLight(rng, under && (f & 1) ? 0.5 : 0.68 + 0.36 * smoothstep(1.3, 4.9, y)));
}
export function worldTreeShapes({ K, MID, LO, LO_TRUNK, CHEAP, detail }) {
    const kinds = ['pine', 'broad', 'birch'], low = detail === 0, rng = mulberry32(612);
    const plainOwn = k => ({ trunk: low ? LO_TRUNK[k] : K[k].trunk, crown: low ? MID[k] : K[k].crown });
    const G = gladeTreeShapes(Object.fromEntries(kinds.map(k => [k, plainOwn(k)])));
    const mid = {
        pine: skirts(rng, [[1.5, 1.3, 2.0], [1.1, 2.5, 1.9], [0.7, 3.7, 1.7]], 5),
        broad: crownOf(rng, [clump(rng, 1.8, 1, 0, 3.8, 0), clump(rng, 1.25, 1, 1.15, 3.25, 0.3), clump(rng, 1.2, 0, -1.05, 3.3, 0.5)], 3.6, 1.7),
        birch: crownOf(rng, [clump(rng, 1.0, 1, 0.05, 4.3, 0, 1.25), clump(rng, 0.85, 0, -0.2, 3.3, 0.2, 1.1)], 3.9, 1.4),
    };
    const dense = {   /* for a deep wood, where a thousand stand near you */
        pine: skirts(rng, [[1.45, 1.6, 2.5], [0.95, 3.2, 2.4]], 5),
        broad: crownOf(rng, [clump(rng, 1.9, 1, 0, 3.75, 0), clump(rng, 1.2, 0, 1.0, 3.2, 0.3)], 3.6, 1.7),
        birch: crownOf(rng, [clump(rng, 1.15, 1, 0.05, 4.1, 0, 1.3)], 3.9, 1.4),
    };
    for (const set of [mid, dense]) for (const k of ['broad', 'pine', 'birch']) if (set[k].attributes.position.count > lite(k).attributes.position.count * 1.3) set[k] = liteShadow(set[k], lite(k));
    const far = {
        pine: skirts(rng, [[1.5, 1.4, 2.6], [0.95, 3.0, 2.4]], 4, false),
        broad: crownOf(rng, [clump(rng, 2.05, 0, 0, 3.7, 0)], 3.6, 1.7),
        birch: crownOf(rng, [clump(rng, 1.45, 0, 0, 4.0, 0, 1.25)], 3.9, 1.4),
    };
    return { ...wildTreeShapes({ K, CHEAP, detail, white }), ...Object.fromEntries(kinds.map(k => {
        const plainTrunk = white(low || (detail === 1) ? LO_TRUNK[k] : K[k].trunk);
        return [k, {
            own: low ? { trunk: G[k].trunk, crown: [G[k].crown[0], mid[k]] } : G[k],
            mid: { trunk: [plainTrunk, plainTrunk], crown: [white(low ? LO[k] : MID[k]), low ? far[k] : mid[k]] },
            dense: { trunk: white(LO_TRUNK[k]), crown: low ? far[k] : dense[k] },
            far: { crown: [white(CHEAP[k === 'birch' ? 'broad' : k]), far[k]] },
        }];
    })) };
}
// The trees on a cliff (the Citadel's: content/world/eldoria.js): a pine with its trunk in one mesh, a round shrub → [plain, fine]
export function cliffShapes(pineOld, shrubOld) {
    const rng = mulberry32(99), t = paint(bare(new THREE.CylinderGeometry(0.12, 0.17, 1.5, 6, 1, true).translate(0, 0.7, 0)), () => [1.5, 0.75, 0.6]);
    const s = crownOf(rng, [clump(rng, 1.0, 1, 0, 0.5, 0, 0.85), clump(rng, 0.72, 1, 0.75, 0.38, 0.25, 0.85), clump(rng, 0.68, 0, -0.6, 0.35, -0.4, 0.85)], 0.5, 0.8);
    return { pine: [white(pineOld), mergeGeometries([t, skirts(rng, [[1.12, 1.0, 1.7], [0.86, 2.0, 1.5], [0.55, 3.0, 1.4]], 5)])], shrub: [white(shrubOld), s] };
}
