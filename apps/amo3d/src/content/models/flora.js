// Tree models shared by every outdoor region: pine, broadleaf (oak / maple by colour), birch, and a
// dead tree for dark woods. Each kind is a trunk + a crown geometry, drawn instanced.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let cache = null;
export function treeKinds() {
    if (cache) return cache;
    cache = {
        pine: {
            trunk: new THREE.CylinderGeometry(0.16, 0.26, 2.0, 6).translate(0, 1.0, 0), trunkColor: 0x5a3d26, r: 0.3,
            crown: mergeGeometries([
                new THREE.ConeGeometry(1.5, 2.4, 7).translate(0, 2.4, 0),
                new THREE.ConeGeometry(1.15, 2.0, 7).translate(0, 3.5, 0),
                new THREE.ConeGeometry(0.75, 1.7, 7).translate(0, 4.5, 0),
            ]),
        },
        broad: {
            trunk: mergeGeometries([
                new THREE.CylinderGeometry(0.2, 0.34, 2.8, 7).translate(0, 1.4, 0),
                new THREE.CylinderGeometry(0.07, 0.13, 1.5, 5).rotateZ(-0.9).translate(0.55, 2.5, 0),
                new THREE.CylinderGeometry(0.06, 0.11, 1.2, 5).rotateX(0.85).translate(0, 2.6, 0.45),
            ]), trunkColor: 0x5e4630, r: 0.38,
            crown: mergeGeometries([
                new THREE.IcosahedronGeometry(1.75, 1).translate(0, 3.7, 0),
                new THREE.IcosahedronGeometry(1.25, 1).translate(1.3, 3.2, 0.2),
                new THREE.IcosahedronGeometry(1.2, 1).translate(-1.1, 3.3, 0.6),
                new THREE.IcosahedronGeometry(1.0, 1).translate(0.1, 4.7, 0.2),
            ]),
        },
        birch: {
            trunk: new THREE.CylinderGeometry(0.09, 0.15, 4.4, 6).translate(0, 2.2, 0), trunkColor: 0xe8e4da, r: 0.2,
            crown: mergeGeometries([
                new THREE.IcosahedronGeometry(0.95, 0).scale(0.85, 1.35, 0.85).translate(0, 3.7, 0),
                new THREE.IcosahedronGeometry(0.75, 0).scale(0.9, 1.3, 0.9).translate(0.45, 4.5, 0.2),
                new THREE.IcosahedronGeometry(0.6, 0).translate(-0.2, 4.9, -0.1),
            ]),
        },
        dead: {
            trunk: mergeGeometries([
                new THREE.CylinderGeometry(0.12, 0.3, 4.2, 6).translate(0, 2.1, 0),
                new THREE.CylinderGeometry(0.04, 0.09, 1.6, 4).rotateZ(-1.0).translate(0.6, 3.0, 0),
                new THREE.CylinderGeometry(0.04, 0.08, 1.3, 4).rotateZ(0.9).translate(-0.5, 3.4, 0.1),
                new THREE.CylinderGeometry(0.03, 0.07, 1.1, 4).rotateX(0.9).translate(0, 3.7, 0.4),
            ]), trunkColor: 0x3a3430, r: 0.3,
            crown: new THREE.BufferGeometry(),
        },
        // (2026-12-06, the user: "a beachy/islands zone with sands and banana trees", "a desertic area") the tropical
        // isles' coconut palm and banana plant, and the desert's cactus (its "trunk" is the whole plant, no crown)
        palm: (() => {
            const segs = [], n = 6;
            let x = 0, y = 0, tilt = 0.06;
            for (let i = 0; i < n; i++) {   // a slender trunk, leaning and curving as it rises
                const len = 1.25, r0 = 0.2 - i * 0.018, r1 = r0 - 0.018;
                segs.push(new THREE.CylinderGeometry(r1, r0, len, 6).rotateZ(-tilt).translate(x + Math.sin(tilt) * len / 2, y + Math.cos(tilt) * len / 2, 0));
                x += Math.sin(tilt) * len; y += Math.cos(tilt) * len; tilt += 0.05;
            }
            const top = [x, y];
            const fronds = [];
            for (let k = 0; k < 8; k++) {   // fronds: a rising inner half and a drooping outer half each, fanned round the top
                const a = k / 8 * Math.PI * 2 + (k % 2) * 0.2;
                const inner = new THREE.BoxGeometry(1.6, 0.05, 0.62).translate(0.8, 0, 0).rotateZ(0.32).rotateY(a).translate(top[0], top[1], 0);
                const outer = new THREE.BoxGeometry(1.7, 0.05, 0.5).translate(0.85, 0, 0).rotateZ(-0.55).translate(1.5, 0.5, 0).rotateY(a).translate(top[0], top[1], 0);
                fronds.push(inner, outer);
            }
            for (let k = 0; k < 3; k++) fronds.push(new THREE.IcosahedronGeometry(0.16, 0).translate(top[0] + Math.cos(k * 2.1) * 0.22, top[1] - 0.25, Math.sin(k * 2.1) * 0.22));   // coconuts
            return { trunk: mergeGeometries(segs), trunkColor: 0x8a6e4a, r: 0.28, crown: mergeGeometries(fronds.map(g => { g.deleteAttribute('uv'); return g; }).map(g => g.index ? g.toNonIndexed() : g)) };
        })(),
        banana: (() => {
            const leaves = [];
            for (let k = 0; k < 7; k++) {   // broad paddle leaves arching out from the top of a short pseudo-stem
                const a = k / 7 * Math.PI * 2 + k * 0.4, up = 0.5 + (k % 3) * 0.25;
                leaves.push(new THREE.BoxGeometry(1.9, 0.04, 0.7).translate(0.95, 0, 0).rotateZ(up).rotateY(a).translate(0, 2.3, 0));
                leaves.push(new THREE.BoxGeometry(1.2, 0.04, 0.6).translate(0.6, 0, 0).rotateZ(up - 0.9).translate(Math.cos(up) * 1.85, Math.sin(up) * 1.85, 0).rotateY(a).translate(0, 2.3, 0));
            }
            leaves.push(new THREE.CylinderGeometry(0.16, 0.08, 0.6, 6).translate(0.35, 1.95, 0));   // a hanging bunch
            return {
                trunk: mergeGeometries([new THREE.CylinderGeometry(0.17, 0.24, 2.4, 7).translate(0, 1.2, 0), new THREE.CylinderGeometry(0.1, 0.14, 1.6, 6).rotateZ(0.25).translate(0.55, 0.8, 0.3)]), trunkColor: 0x6e7a3e, r: 0.3,
                crown: mergeGeometries(leaves.map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; })),
            };
        })(),
        // (2026-12-06, the user: "tropical zones should not have round trees, only palm trees and bushes") a low tropical
        // shrub: blades fanned up and out from the ground, no trunk to speak of
        bush: (() => {
            const blades = [];
            for (let k = 0; k < 11; k++) {
                const a = k / 11 * Math.PI * 2 + k * 0.7, up = 0.55 + (k % 4) * 0.18, len = 0.9 + (k % 3) * 0.3;
                blades.push(new THREE.BoxGeometry(len, 0.04, 0.32).translate(len / 2, 0, 0).rotateZ(up).rotateY(a).translate(0, 0.12, 0));
                blades.push(new THREE.BoxGeometry(len * 0.55, 0.04, 0.26).translate(len * 0.27, 0, 0).rotateZ(up - 0.8).translate(Math.cos(up) * len, Math.sin(up) * len, 0).rotateY(a).translate(0, 0.12, 0));
            }
            return { trunk: new THREE.CylinderGeometry(0.06, 0.09, 0.3, 5).translate(0, 0.15, 0), trunkColor: 0x5a6a30, r: 0.15,
                crown: mergeGeometries(blades.map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; })) };
        })(),
        cactus: {
            trunk: mergeGeometries([
                new THREE.CylinderGeometry(0.3, 0.36, 3.6, 8).translate(0, 1.8, 0), new THREE.SphereGeometry(0.3, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 3.6, 0),
                new THREE.CylinderGeometry(0.17, 0.17, 0.7, 7).rotateZ(Math.PI / 2).translate(0.6, 1.6, 0), new THREE.CylinderGeometry(0.17, 0.19, 1.3, 7).translate(0.92, 2.2, 0), new THREE.SphereGeometry(0.17, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2).translate(0.92, 2.85, 0),
                new THREE.CylinderGeometry(0.15, 0.15, 0.6, 7).rotateZ(Math.PI / 2).translate(-0.55, 2.2, 0), new THREE.CylinderGeometry(0.15, 0.17, 0.9, 7).translate(-0.82, 2.6, 0), new THREE.SphereGeometry(0.15, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2).translate(-0.82, 3.05, 0),
            ].map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; })), trunkColor: 0x4e7a3a, r: 0.4,
            crown: new THREE.BufferGeometry(),
        },
    };
    return cache;
}

// (2026-12-06) lighter trees for the lower graphics presets (quality.treeDetail): as many trees, fewer faces —
// MID: a single crown (the open world's trees a tile away; every region tree on low), LO: a few-faced crown, LO_TRUNK: a plain trunk
let lods = null;
export function treeLods() {
    if (lods) return lods;
    const noUV = g => { g.deleteAttribute('uv'); return g; };
    lods = {
        MID: { pine: mergeGeometries([new THREE.ConeGeometry(1.5, 2.6, 6).translate(0, 2.6, 0), new THREE.ConeGeometry(1.0, 2.2, 6).translate(0, 4.0, 0)].map(noUV)), broad: noUV(new THREE.IcosahedronGeometry(2.0, 1).translate(0, 3.7, 0)), birch: noUV(new THREE.IcosahedronGeometry(1.5, 1).scale(1, 1.4, 1).translate(0, 4.0, 0)) },
        LO: { pine: mergeGeometries([new THREE.ConeGeometry(1.5, 2.6, 5).translate(0, 2.6, 0), new THREE.ConeGeometry(1.0, 2.2, 5).translate(0, 4.0, 0)].map(noUV)),
            broad: mergeGeometries([new THREE.IcosahedronGeometry(1.9, 0).translate(0, 3.7, 0), new THREE.IcosahedronGeometry(1.2, 0).translate(0.9, 3.3, 0.3)].map(noUV)),
            birch: noUV(new THREE.IcosahedronGeometry(1.5, 0).scale(1, 1.4, 1).translate(0, 4.0, 0)) },
        // far: a handful of faces — a place's trees beyond TREE_NEAR (engine/stream.js), seen through the fog
        FAR: { pine: noUV(new THREE.ConeGeometry(1.5, 5.0, 5, 1, true).translate(0, 3.0, 0)), broad: noUV(new THREE.OctahedronGeometry(2.0).scale(1, 0.9, 1).translate(0, 3.7, 0)),
            birch: noUV(new THREE.OctahedronGeometry(1.5).scale(1, 1.4, 1).translate(0, 4.0, 0)) },
        LO_TRUNK: { pine: noUV(new THREE.CylinderGeometry(0.16, 0.26, 2.0, 4, 1, true).translate(0, 1.0, 0)), broad: noUV(new THREE.CylinderGeometry(0.2, 0.34, 2.8, 5, 1, true).translate(0, 1.4, 0)), birch: noUV(new THREE.CylinderGeometry(0.09, 0.15, 4.4, 4, 1, true).translate(0, 2.2, 0)) },
    };
    return lods;
}
