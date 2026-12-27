// The glade's dressing (2026-12-27, docs/3d/places/GLADE_SHOWCASE.md, skill game-art-direction): what tells the story of the
// place — the old gateposts at the pass, the wolves' den, the cave the lake leaves by, reeds and lilies, and the farmyard with its
// tool shed. Every solid thing goes through soft(): one merged mesh with the glade's other props, plain or round
// (Options › Graphics › Look › Logs, fences and stones).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flat, fbm, smoothstep, tuftGeometry } from '../engine/lib.js';
import { windy } from '../engine/look.js';
import { block, wood, post, planked, thatch, leafBall } from './gladeProps.js';
import { placeRock, mergeRocks } from './rockShapes.js';

const STONE = 0x76716a, OAK = 0x7a5634, DARK = 0x4a3220, IRON = 0x55585e, STRAW = 0xd8c070;

export function dressGlade({ scene, soft, addCollider, heightAt, toWorld, ang, rng, WATER, lakeEdge, outlet, den, gate, gateRy, shed, garden, dock, quality }) {
    // a round piece in a group, with a plain box of its own size for when the round shapes are off
    const box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3();
    const put = (g, geo, tone, x, y, z, rx = 0, ry = 0, rz = 0) => {
        geo.computeBoundingBox(); box.copy(geo.boundingBox); box.getSize(size); box.getCenter(mid);
        const m = new THREE.Mesh(new THREE.BoxGeometry(size.x * 0.92, size.y, size.z * 0.92).translate(mid.x, mid.y, mid.z), flat(tone));
        m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); soft(m, geo); return m;
    };
    const hoop = (r, w, arc, tone) => { const o = new THREE.TorusGeometry(r, w, 5, 12, arc).toNonIndexed(), c = new THREE.Color(tone); o.deleteAttribute('uv'); o.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: o.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3)); return o; };
    const group = (x, y, z, ry) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); return g; };
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffc070 });
    const lantern = (g, x, y, z) => {   // hung by its ring: iron cap and foot, the flame's glass between
        put(g, wood({ r0: 0.13, r1: 0.04, len: 0.12, sides: 8, wob: 0, bark: IRON }), IRON, x, y + 0.2, z); put(g, wood({ r0: 0.11, r1: 0.11, len: 0.05, sides: 8, wob: 0, bark: IRON }), IRON, x, y - 0.13, z);
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 6), glowMat); f.position.set(x, y + 0.02, z); g.add(f);
    };

    // ---------- the pass: two gateposts, one leaning, with what is left of a low wall ----------
    {
        const cx = Math.cos(gateRy), sz = -Math.sin(gateRy);
        for (const s of [-1, 1]) {
            const x = gate.x + cx * 2.7 * s, z = gate.z + sz * 2.7 * s, g = group(x, heightAt(x, z) - 0.15, z, gateRy);
            put(g, block(0.75, 2.4, 0.75, 0.14, STONE, { worn: 0.1, taper: 0.14, ny: 7, moss: 0.7 }), STONE, 0, 1.2, 0, 0, 0, s * 0.03);
            put(g, block(0.95, 0.26, 0.95, 0.1, 0x827c73, { worn: 0.08, moss: 0.9 }), STONE, -s * 0.05, 2.5, 0);
            for (const [d, h] of [[0.95, 0.75], [1.85, 0.45]]) put(g, block(0.95, h + 0.3, 0.6, 0.12, STONE, { worn: 0.16, moss: 0.8 }), STONE, s * d, h / 2, 0.04, 0, rng() * 0.2, 0);
            addCollider({ x, z, r: 0.45, kind: 'wall' }, 2.6);
            const wx = x + cx * 1.4 * s, wz = z + sz * 1.4 * s; addCollider({ ax: x + cx * 0.6 * s, az: z + sz * 0.6 * s, bx: wx + cx * 0.6 * s, bz: wz + sz * 0.6 * s, r: 0.28, kind: 'hop' }, 0.8);
            if (s > 0) { put(g, wood({ r0: 0.03, r1: 0.03, len: 0.6, sides: 6, wob: 0, bark: IRON }), IRON, -0.5, 2.15, 0, 0, 0, Math.PI / 2); lantern(g, -0.72, 1.85, 0); }
        }
    }

    // ---------- where the lake leaves: a low cave under the rim, dark inside ----------
    const rocks = [], hop = c => addCollider({ ...c, rock: true, kind: 'wall' });
    {
        // (one ring of broken rock let into the cliff's foot, the water going in under it; behind it only the dark)
        const { x, z } = outlet, arc = Math.PI * 1.36, g = new THREE.TorusGeometry(3.0, 1.45, 7, 13, arc).toNonIndexed(), p = g.attributes.position, C = new Float32Array(p.count * 3), v = new THREE.Vector3(), base = new THREE.Color(0x77726b), moss = new THREE.Color(0x56663a), c = new THREE.Color();
        g.deleteAttribute('uv'); g.rotateZ(-(arc - Math.PI) / 2);
        for (let i = 0; i < p.count; i++) {   /* (the same push for the same point: no crack opens) */
            v.fromBufferAttribute(p, i); const a = fbm(v.x * 0.55 + 31, v.y * 0.55 + v.z * 0.4, 2) - 0.5, d = fbm(v.y * 0.6 - 7, v.x * 0.5 + v.z * 0.6, 2) - 0.5, k = 1 + a * 0.75;
            p.setXYZ(i, v.x * k * 1.12 + d * 0.8, v.y * k * 0.94, v.z * 1.5 * (1 + d * 0.9));
        }
        g.computeVertexNormals();
        for (let i = 0; i < p.count; i += 3) { const l = 0.84 + 0.3 * rng(), y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3; c.copy(base).multiplyScalar(l * (y < 0 ? 0.72 : 1)).lerp(moss, smoothstep(0.5, 0.9, g.attributes.normal.getY(i)) * 0.7); for (let k = 0; k < 3; k++) C.set([c.r, c.g, c.b], (i + k) * 3); }
        g.setAttribute('color', new THREE.BufferAttribute(C, 3));
        const ring = new THREE.Mesh(g, flat(0xffffff, { vertexColors: true })); ring.position.set(x + 0.4, WATER - 0.2, z); ring.rotation.y = -Math.PI / 2; ring.castShadow = ring.receiveShadow = true; scene.add(ring);
        const dark = new THREE.Mesh(new THREE.CircleGeometry(3.4, 18), new THREE.MeshBasicMaterial({ color: 0x06090b })); dark.position.set(x - 0.35, WATER - 0.2, z); dark.rotation.y = -Math.PI / 2; scene.add(dark);
        for (const [dx, dz, s] of [[-3.2, 4.4, 0.6], [-3.6, -4.6, 0.55]]) placeRock(rocks, rng, heightAt, x + dx, z + dz, s, { tone: '#77726a', moss: 0.55 }, hop);
        addCollider({ ax: x + 0.4, az: z - 3.4, bx: x + 0.4, bz: z + 3.4, r: 0.5, kind: 'wall', y0: WATER - 4 }, 6);
    }

    // ---------- the wolves' den: a hollow under great stones, seen from afar; what they brought home before it ----------
    if (den) {
        const D = Math.hypot(den.x, den.z), ux = den.x / D, uz = den.z / D, at = (o, s) => [den.x + ux * o - uz * s, den.z + uz * o + ux * s];
        for (const [o, s, r] of [[5.6, 0, 2.5], [4.6, 3.0, 1.9], [4.4, -3.1, 2.1], [3.0, 4.6, 1.0], [2.4, -4.8, 0.8]]) placeRock(rocks, rng, heightAt, ...at(o, s), r, { tone: '#6c675f', moss: 0.35 }, hop);
        const [hx, hz] = at(3.55, 0), h = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 7), new THREE.MeshBasicMaterial({ color: 0x0a0806 })); h.scale.set(1, 0.95, 1); h.position.set(hx, heightAt(hx, hz) + 0.15, hz); scene.add(h);
        for (let i = 0; i < 9; i++) { const [bx, bz] = at(-0.6 + rng() * 2.6, (rng() - 0.5) * 5), g = group(bx, heightAt(bx, bz) + 0.03, bz, rng() * 6.28); put(g, wood({ r0: 0.04, r1: 0.03, len: 0.35 + rng() * 0.3, sides: 6, bev: 0.5, bark: 0xd8d0bc }), 0xd8d0bc, 0, 0, 0, 0, 0, Math.PI / 2); }
        const [kx, kz] = at(0.4, 1.5), k = group(kx, heightAt(kx, kz), kz, 2.2); put(k, block(0.2, 0.17, 0.36, 0.07, 0xd8d0bc, { worn: 0.1, taper: 0.2 }), 0xd8d0bc, 0, 0.08, 0);   // a deer's skull
    }
    if (rocks.length) { const m = new THREE.Mesh(mergeRocks(rocks), flat(0xffffff, { vertexColors: true })); m.castShadow = m.receiveShadow = true; scene.add(m); }

    // ---------- the lake's edge: reeds in the shallow end and the coves, lilies outside them ----------
    {
        const reeds = [], pads = [], many = quality.treeDetail === 0 ? 0.45 : 1;
        for (let i = 0; i < 16000 && reeds.length < 620 * many; i++) {
            const x = -30 + rng() * 110, z = -62 + rng() * 105, e = lakeEdge(x, z); if (e > 0.4 || e < -3.4) continue;
            if (Math.hypot(x - dock.ax, z - dock.az) < 8 || Math.hypot(x - outlet.x, z - outlet.z) < 7) continue;
            if (fbm(x * 0.09 + 4, z * 0.09 - 6, 2) < (z > 12 ? 0.4 : 0.6)) continue;
            reeds.push([x, z, 0.7 + rng() * 0.7]);
        }
        for (let i = 0; i < 9000 && pads.length < 130 * many; i++) {
            const x = -30 + rng() * 110, z = -62 + rng() * 105, e = lakeEdge(x, z); if (e > -2.6 || e < -7 || fbm(x * 0.11 + 21, z * 0.11 + 5, 2) < 0.58 || Math.hypot(x - dock.bx, z - dock.bz) < 9) continue;
            pads.push([x, z, 0.7 + rng() * 0.8]);
        }
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
        const stalk = mergeGeometries([0, 1, 2].map(i => tuftGeometry(0.045, 1.5 - i * 0.25, 0.7 - i * 0.12).rotateZ((i - 1) * 0.16).rotateY(i * 2.1).translate(Math.cos(i * 2.1) * 0.09, 0, Math.sin(i * 2.1) * 0.09)));
        const R = new THREE.InstancedMesh(stalk, windy(flat(0xffffff), 0.2, 1.5, 0.18), reeds.length);
        reeds.forEach(([x, z, s], i) => { m4.compose(v.set(x, Math.min(heightAt(x, z), WATER) - 0.05, z), q.setFromEuler(e3.set(0, rng() * 6.28, 0)), sc.set(s, s, s)); R.setMatrixAt(i, m4); R.setColorAt(i, c.setHSL(0.2 + rng() * 0.06, 0.42, 0.24 + rng() * 0.12)); });
        const leaf = new THREE.CircleGeometry(0.34, 9, 0.35, 5.6).rotateX(-Math.PI / 2), L = new THREE.InstancedMesh(leaf, flat(0xffffff, { side: THREE.DoubleSide }), pads.length);
        pads.forEach(([x, z, s], i) => { m4.compose(v.set(x, WATER + 0.02, z), q.setFromEuler(e3.set(0, rng() * 6.28, 0)), sc.setScalar(s)); L.setMatrixAt(i, m4); L.setColorAt(i, c.setHSL(0.28 + rng() * 0.05, 0.45, 0.25 + rng() * 0.1)); });
        R.receiveShadow = L.receiveShadow = true; R.userData.small = L.userData.small = true; scene.add(R, L);
    }

    // ---------- the farmyard ----------
    const farm = (u, v, ry = 0) => { const p = toWorld(u, v); return group(p.x, heightAt(p.x, p.z), p.z, ang + ry); };   // local +z = v, +x = −u
    const wall = (u0, v0, u1, v1, r = 0.15, h = 2.2, kind = 'wall') => { const a = toWorld(u0, v0), b = toWorld(u1, v1); addCollider({ ax: a.x, az: a.z, bx: b.x, bz: b.z, r, kind }, h); };
    const barrel = (g, x, z, h = 0.85) => { put(g, wood({ r0: 0.3, r1: 0.3, len: h, sides: 14, rings: 4, bev: 0.05, wob: 0.02, bark: 0x6e4a2c }), 0x6e4a2c, x, h / 2, z); for (const y of [0.18, h - 0.18]) put(g, wood({ r0: 0.325, r1: 0.325, len: 0.05, sides: 14, wob: 0, bark: IRON }), IRON, x, y, z); };
    {   // the tool shed: open to the yard, boards on three sides, a thatched roof falling to the back
        const g = group(shed.x, heightAt(shed.x, shed.z), shed.z, ang);
        for (const z of [-1.6, 1.6]) { put(g, post(0.17, 2.55, DARK), DARK, 1.0, 1.2, z); put(g, planked(2.0, 1.9, 0.09, OAK, 6), OAK, 0, 1.0, z); }
        put(g, planked(0.09, 1.85, 3.2, OAK, 6), OAK, -1.02, 1.0, 0);
        put(g, wood({ r0: 0.08, r1: 0.08, len: 3.7, sides: 8, bark: DARK }), DARK, 1.0, 2.42, 0, Math.PI / 2);
        put(g, thatch(4.1, 2.95, 0xa8874a, 4).rotateX(0.21).rotateY(-Math.PI / 2), 0xa8874a, 0.05, 2.25, 0);
        // on the back wall, each on its peg: rake, hoe, spade, scythe
        const haft = (z, len, lean = 0) => put(g, wood({ r0: 0.022, r1: 0.019, len, sides: 6, wob: 0.03, bark: 0x9a7a4c }), 0x9a7a4c, -0.9, 0.12 + len / 2, z, lean, 0, 0);
        haft(-1.2, 1.55); put(g, block(0.05, 0.05, 0.42, 0.015, 0x8a6a40), 0x8a6a40, -0.88, 1.68, -1.2); for (let i = 0; i < 6; i++) put(g, wood({ r0: 0.008, r1: 0.012, len: 0.1, sides: 5, wob: 0, bark: 0x8a6a40 }), 0x8a6a40, -0.88, 1.75, -1.39 + i * 0.076);
        haft(-0.75, 1.45); put(g, block(0.16, 0.03, 0.18, 0.012, IRON), IRON, -0.8, 1.56, -0.75, 0, 0, -0.35);
        haft(-0.3, 1.15); put(g, block(0.03, 0.34, 0.22, 0.012, IRON, { taper: 0.12 }), IRON, -0.88, 1.4, -0.3);
        haft(0.35, 1.6, 0.1); put(g, block(0.02, 0.1, 0.75, 0.009, 0x8a8e94, { taper: 0.1 }), 0x8a8e94, -0.86, 1.72, 0.62, 0.32, 0, 0);
        // the bench along the south side: pots and a trowel; sacks and a barrel at the other end
        put(g, block(1.5, 0.08, 0.5, 0.03, 0x8a6440, { worn: 0.03 }), 0x8a6440, 0, 0.82, -1.26); for (const x of [-0.65, 0.65]) put(g, post(0.09, 0.8, DARK), DARK, x, 0.4, -1.26);
        for (const [x, s] of [[-0.45, 1], [-0.2, 0.8], [0.05, 0.9]]) put(g, wood({ r0: 0.07 * s, r1: 0.1 * s, len: 0.17 * s, sides: 10, wob: 0.02, bark: 0xa8623c }), 0xa8623c, x, 0.86 + 0.085 * s, -1.28);
        put(g, block(0.46, 0.62, 0.38, 0.17, 0xb8a27a, { worn: 0.1 }), 0xb8a27a, -0.62, 0.3, 1.2, 0, 0.2, 0.06); put(g, block(0.44, 0.5, 0.36, 0.16, 0xa8926a, { worn: 0.1 }), 0xa8926a, -0.12, 0.24, 1.28, 0, -0.3, 0);
        barrel(g, 0.62, 1.18, 0.8);
        const u = -20.4, v = -9.2; wall(u + 1.02, v - 1.6, u + 1.02, v + 1.6); wall(u + 1, v - 1.6, u - 0.95, v - 1.6); wall(u + 1, v + 1.6, u - 0.95, v + 1.6); wall(u + 0.6, v - 1.2, u - 0.6, v - 1.2, 0.25, 0.9, 'hop');
    }
    {   // the horse's stable, at the back of his paddock: three walls and a deep thatch, open to the south where he grazes
        const u = -30.5, v = 5.6, g = farm(u, v), W = 4.6, D = 3.4, H = 2.5, pitch = 0.62, rise = Math.tan(pitch) * D / 2;
        for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [-1.4, -D / 2], [1.4, -D / 2]]) put(g, post(0.2, H + 0.5, DARK), DARK, x, H / 2 - 0.2, z);
        put(g, planked(W, H + 0.3, 0.1, OAK, 8), OAK, 0, H / 2 - 0.15, D / 2);
        for (const s of [-1, 1]) {
            put(g, planked(0.1, H + 0.3, D, OAK, 8), OAK, s * W / 2, H / 2 - 0.15, 0); put(g, planked(0.9, H + 0.3, 0.1, OAK, 8), OAK, s * 1.85, H / 2 - 0.15, -D / 2);
            for (let i = 0; i < 4; i++) put(g, block(0.1, 0.32, Math.max(0.3, D - (i + 0.4) * 0.3 * 2 / Math.tan(pitch)), 0.03, i % 2 ? 0x74502f : OAK), OAK, s * W / 2, H + 0.14 + i * 0.3, 0);   /* (the gables) */
            put(g, thatch(W + 0.9, D / 2 / Math.cos(pitch) + 0.65, 0xa8874a, 5), 0xa8874a, 0, H + rise + 0.12 - Math.sin(pitch) * (D / 4 / Math.cos(pitch) + 0.32), s * Math.cos(pitch) * (D / 4 / Math.cos(pitch) + 0.32), s * pitch);
        }
        put(g, wood({ r0: 0.2, r1: 0.2, len: W + 1.0, sides: 10, rings: 5, wob: 0.06, bark: 0x9a7a40 }), 0x9a7a40, 0, H + rise + 0.14, 0, 0, 0, Math.PI / 2);
        put(g, wood({ r0: 0.1, r1: 0.1, len: W + 0.3, sides: 8, bark: DARK }), DARK, 0, H + 0.02, -D / 2, 0, 0, Math.PI / 2);
        for (const s of [-1, 1]) put(g, wood({ r0: 0.055, r1: 0.055, len: 0.75, sides: 6, bark: DARK }), DARK, s * 1.17, H - 0.22, -D / 2, 0, 0, s * Math.PI / 4);   /* (braces at the door's corners) */
        // inside: deep straw, the hay rack on the back wall, his water; his halter and a shoe by the door
        put(g, block(W - 0.3, 0.2, D - 0.3, 0.09, STRAW, { worn: 0.03 }), STRAW, 0, 0.02, 0);
        for (const y of [1.0, 1.75]) put(g, wood({ r0: 0.045, r1: 0.045, len: 2.3, sides: 6, bark: DARK }), DARK, 0, y, y > 1.5 ? D / 2 - 0.55 : D / 2 - 0.2, 0, 0, Math.PI / 2);
        for (let i = 0; i < 8; i++) put(g, wood({ r0: 0.022, r1: 0.022, len: 0.86, sides: 5, bark: DARK }), DARK, -1.05 + i * 0.3, 1.37, D / 2 - 0.38, -0.43, 0, 0);
        put(g, block(2.1, 0.55, 0.34, 0.14, STRAW, { worn: 0.16 }), STRAW, 0, 1.6, D / 2 - 0.26);
        put(g, wood({ r0: 0.2, r1: 0.25, len: 0.42, sides: 12, bev: 0.05, wob: 0, bark: OAK }), OAK, 1.9, 0.3, 1.2); const wt = new THREE.Mesh(new THREE.CircleGeometry(0.21, 12).rotateX(-Math.PI / 2), flat(0x3a6a80, { roughness: 0.2 })); wt.position.set(1.9, 0.47, 1.2); g.add(wt);
        put(g, hoop(0.13, 0.028, Math.PI * 1.5, IRON).rotateZ(-Math.PI * 0.25), IRON, 0, H + 0.03, -D / 2 - 0.13);
        put(g, hoop(0.17, 0.02, Math.PI * 2, 0x5a3420), 0x5a3420, 1.85, 1.62, -D / 2 - 0.09); put(g, wood({ r0: 0.02, r1: 0.02, len: 0.12, sides: 5, bark: IRON }), IRON, 1.85, 1.79, -D / 2 - 0.1, Math.PI / 2);
        put(g, wood({ r0: 0.025, r1: 0.025, len: 0.4, sides: 6, wob: 0, bark: IRON }), IRON, -1.85, 2.1, -D / 2 - 0.22, Math.PI / 2); lantern(g, -1.85, 1.82, -D / 2 - 0.36);
        const a = u - W / 2, b = u + W / 2, c = v - D / 2, d = v + D / 2;
        wall(a, d, b, d); wall(a, c, a, d); wall(b, c, b, d); wall(a, c, a + 0.85, c); wall(b, c, b - 0.85, c);
    }
    {   // a barrow left in the yard, half full of hay
        const g = farm(-23.1, -11.0, 0.7);
        put(g, block(0.62, 0.3, 0.95, 0.06, OAK, { taper: -0.25 }), OAK, 0, 0.5, 0); put(g, block(0.6, 0.24, 0.85, 0.11, STRAW, { worn: 0.12 }), STRAW, 0, 0.68, 0);
        for (const s of [-1, 1]) { put(g, wood({ r0: 0.03, r1: 0.025, len: 1.75, sides: 6, bark: DARK }), DARK, s * 0.27, 0.44, -0.35, Math.PI / 2 - 0.1, 0, 0); put(g, post(0.06, 0.4, DARK), DARK, s * 0.25, 0.2, -0.45); }
        put(g, wood({ r0: 0.21, r1: 0.21, len: 0.07, sides: 14, wob: 0, bark: DARK }), DARK, 0, 0.21, 0.72, 0, 0, Math.PI / 2);
        const p = toWorld(-23.1, -11.0); addCollider({ x: p.x, z: p.z, r: 0.5, kind: 'hop' }, 0.8);
    }
    {   // by the garden's gate: the rain barrel and a pail; two straw hives in the quiet corner behind
        const g = farm(garden.u1 + 0.75, garden.v0 + 0.9); barrel(g, 0, 0); const w = new THREE.Mesh(new THREE.CircleGeometry(0.26, 12).rotateX(-Math.PI / 2), flat(0x3a6a80, { roughness: 0.2 })); w.position.y = 0.86; g.add(w);
        put(g, wood({ r0: 0.13, r1: 0.17, len: 0.3, sides: 12, bev: 0.05, wob: 0, bark: OAK }), OAK, -0.55, 0.15, 0.2);
        const p = toWorld(garden.u1 + 0.75, garden.v0 + 0.9); addCollider({ x: p.x, z: p.z, r: 0.36, kind: 'hop' }, 0.9);
        for (const v of [garden.v1 + 1.0, garden.v1 + 2.1]) { const h = farm(garden.u0 - 0.2, v); put(h, wood({ r0: 0.3, r1: 0.28, len: 0.45, sides: 12, bark: 0x6b4a2e, cut: 0xc39d6a }), 0x6b4a2e, 0, 0.22, 0);
            put(h, leafBall(0.29, 0xc8a85a).scale(1, 1.15, 1), 0xc8a85a, 0, 0.62, 0); for (const y of [0.55, 0.7, 0.83]) put(h, wood({ r0: 0.315 - (y - 0.5) * 0.45, r1: 0.29 - (y - 0.5) * 0.45, len: 0.05, sides: 14, wob: 0.02, bark: 0xb08e48 }), 0xb08e48, 0, y, 0);
            const q = toWorld(garden.u0 - 0.2, v); addCollider({ x: q.x, z: q.z, r: 0.35, kind: 'hop' }, 0.9); }
        // the scarecrow between the beds, in his old coat
        const c = farm((garden.u0 + garden.u1) / 2, (garden.v0 + garden.v1) / 2 + 1.2, Math.PI);
        put(c, wood({ r0: 0.04, r1: 0.035, len: 1.9, sides: 6, bark: 0x8a6a44 }), 0x8a6a44, 0, 0.95, 0); put(c, wood({ r0: 0.03, r1: 0.03, len: 1.35, sides: 6, bark: 0x8a6a44 }), 0x8a6a44, 0, 1.4, 0, 0, 0, Math.PI / 2 + 0.05);
        put(c, block(0.46, 0.75, 0.26, 0.1, 0x5a4a6a, { worn: 0.08, taper: -0.1 }), 0x5a4a6a, 0, 1.14, 0); for (const s of [-1, 1]) put(c, wood({ r0: 0.1, r1: 0.07, len: 0.48, sides: 8, bark: 0x5a4a6a }), 0x5a4a6a, s * 0.4, 1.39, 0, 0, 0, -s * Math.PI / 2);
        put(c, leafBall(0.15, 0xd2b878), 0xd2b878, 0, 1.72, 0); put(c, wood({ r0: 0.27, r1: 0.25, len: 0.04, sides: 14, wob: 0.04, bark: 0x7a6236 }), 0x7a6236, 0, 1.82, 0); put(c, wood({ r0: 0.14, r1: 0.09, len: 0.22, sides: 12, bark: 0x7a6236 }), 0x7a6236, 0, 1.94, 0);
    }
    {   // a lantern at the dock's end, to come home by
        const l = Math.hypot(dock.bx - dock.ax, dock.bz - dock.az), ux = (dock.bx - dock.ax) / l, uz = (dock.bz - dock.az) / l, g = group(dock.bx - ux * 0.35 + uz * 0.8, dock.y, dock.bz - uz * 0.35 - ux * 0.8, Math.atan2(ux, uz));
        put(g, post(0.12, 2.0, DARK), DARK, 0, 1.0, 0); put(g, wood({ r0: 0.03, r1: 0.03, len: 0.5, sides: 6, wob: 0, bark: DARK }), DARK, 0, 1.85, 0.2, Math.PI / 2, 0, 0); lantern(g, 0, 1.55, 0.38);
    }
}
