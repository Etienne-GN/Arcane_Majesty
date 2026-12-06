// Overlay places' kit (engine/stream.js st.overlay — set on the land as it stands, no ground of their own): the map
// object they share, and the things a medieval road world is built of — houses, tents, palisades, fences, fields of
// crops, haystacks, a windmill, bridges, milestones, signposts, shrines, a gibbet, ruins, standing stones, a watchtower.
// Everything is placed in the place's own frame (x, z from its middle; y is the world's height: oy 0).
import * as THREE from 'three';
import { flat, colliderAt, pushOut } from '../../engine/lib.js';

const MATS = new Map();
export const mat = (c, extra) => { const k = c + (extra ? JSON.stringify(extra) : ''); if (!MATS.has(k)) MATS.set(k, flat(c, extra)); return MATS.get(k); };
export const C = {
    stone: 0x8a8478, darkStone: 0x6a665e, wood: 0x6a4e32, darkWood: 0x4a3420, plaster: 0xd8cbb0, thatch: 0xb89a58, slate: 0x4a4a52, tile: 0x9a4a32,
    canvas: 0xc8b898, canvas2: 0x8a6a48, canvas3: 0x6a7a5a, hay: 0xd0b060, iron: 0x3a3a40, red: 0x8a2a1a, cloth: 0x6a3a5a,
};

// The map object of an overlay place: its ground is the land's (H in world coordinates), its frame at (ox, oz), oy 0.
export function overlayMap(id, name, ox, oz, H, extra = {}) {
    const scene = new THREE.Group(), colliders = [];
    return {
        id, name, scene, colliders, triggers: [], stations: [], hittables: [], gatherSpots: [], gates: [], spawns: {},
        heightAt: (x, z) => H(x + ox, z + oz), groundAt: (x, z) => H(x + ox, z + oz),
        blockedAt(x, z, r, y = H(x + ox, z + oz)) { const c = colliderAt(colliders, x, z, r, y); return c ? c.kind : null; },
        resolve: (pos, r) => pushOut(colliders, pos, r),
        passable: () => true,
        mapInfo: { landmarks: [] },
        ...extra,
    };
}

// a builder bound to one place: everything it adds goes into the place's scene and colliders
export function kit(map) {
    const g = map.scene, cs = map.colliders, H = (x, z) => map.heightAt(x, z);
    const put = (geo, m, x, y, z, ry = 0, shadow = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = shadow; o.receiveShadow = true; g.add(o); return o; };
    const box = (m, x, y, z, w, h, d, ry = 0) => put(new THREE.BoxGeometry(w, h, d), mat(m), x, y + h / 2, z, ry);
    const rot = (lx, lz, ry) => [lx * Math.cos(ry) + lz * Math.sin(ry), -lx * Math.sin(ry) + lz * Math.cos(ry)];
    const wallSeg = (ax, az, bx, bz, y0, y1, r = 0.2) => cs.push({ ax, az, bx, bz, r, kind: 'wall', y0, y1 });
    const post = (x, z, r, y0, y1) => cs.push({ x, z, r, kind: 'wall', y0, y1 });
    // a ridge roof as a prism: span w (across the ridge), length d (along it), rise
    function prism(m, x, y, z, w, d, rise, ry = 0) {
        const geo = new THREE.BufferGeometry(), hw = w / 2, hd = d / 2;
        const v = [-hw, 0, -hd, hw, 0, -hd, 0, rise, -hd, -hw, 0, hd, hw, 0, hd, 0, rise, hd];
        geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex([0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4, 0, 1, 4, 0, 4, 3]);
        const ng = geo.toNonIndexed(); ng.computeVertexNormals();
        return put(ng, mat(m), x, y, z, ry);
    }
    // the lowest ground under a footprint (a plinth fills down to it)
    const lowUnder = (x, z, w, d, ry) => { let lo = Infinity; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const [px, pz] = rot(a * w / 2, b * d / 2, ry); lo = Math.min(lo, H(x + px, z + pz)); } return lo; };
    const highUnder = (x, z, w, d, ry) => { let hi = -Infinity; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const [px, pz] = rot(a * w / 2, b * d / 2, ry); hi = Math.max(hi, H(x + px, z + pz)); } return hi; };
    function footprintWalls(x, z, w, d, ry, y0, y1) {
        const k = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => { const [px, pz] = rot(a, b, ry); return [x + px, z + pz]; });
        for (let i = 0; i < 4; i++) { const [ax, az] = k[i], [bx, bz] = k[(i + 1) % 4]; cs.push({ ax, az, bx, bz, r: 0.2, kind: 'wall', y0, y1, top: y1 }); }
    }
    return {
        g, H, box, prism, rot, wallSeg, post, put,
        // a house: stone plinth, walls, a door on its front (+z local), a ridge roof; floors: storeys
        house(x, z, ry, { w = 7, d = 5.5, storeys = 1, wall = C.plaster, roof = C.thatch, base = C.stone, chimney = true } = {}) {
            const y = highUnder(x, z, w, d, ry), lo = lowUnder(x, z, w, d, ry), FH = 2.8, top = storeys * FH, rise = Math.min(w, d) * 0.55;
            if (y - lo > 0.1) box(base, x, lo - 0.2, z, w + 0.2, y - lo + 0.2, d + 0.2, ry);
            box(base, x, y, z, w, 0.9, d, ry); box(wall, x, y + 0.9, z, w - 0.1, top - 0.9, d - 0.1, ry);
            const along = w >= d; prism(roof, x, y + top, z, (along ? d : w) + 0.7, (along ? w : d) + 0.5, rise, ry + (along ? Math.PI / 2 : 0));
            const [dx, dz] = rot(0, d / 2 + 0.02, ry); box(C.darkWood, x + dx, y, z + dz, 1.1, 2.0, 0.08, ry);
            for (const s of [-1, 1]) { const [wx, wz] = rot(s * w * 0.3, d / 2 + 0.03, ry); box(C.darkWood, x + wx, y + 1.3, z + wz, 0.8, 0.8, 0.06, ry); }
            if (chimney) { const [cx, cz] = rot(w * 0.3, -d * 0.1, ry); box(C.stone, x + cx, y + top, z + cz, 0.7, rise * 0.9 + 0.8, 0.7, ry); }
            footprintWalls(x, z, w, d, ry, lo - 1, y + top + rise);
            return { y, top: y + top + rise, door: [x + rot(0, d / 2 + 1.2, ry)[0], z + rot(0, d / 2 + 1.2, ry)[1]] };
        },
        // a barn: tall, a big door, a steep roof
        barn(x, z, ry, { w = 9, d = 7 } = {}) {
            const y = highUnder(x, z, w, d, ry), lo = lowUnder(x, z, w, d, ry);
            if (y - lo > 0.1) box(C.stone, x, lo - 0.2, z, w + 0.2, y - lo + 0.2, d + 0.2, ry);
            box(C.darkWood, x, y, z, w, 4.2, d, ry); prism(C.thatch, x, y + 4.2, z, d + 0.8, w + 0.6, 3.6, ry + Math.PI / 2);
            const [dx, dz] = rot(0, d / 2 + 0.03, ry); box(0x3a2814, x + dx, y, z + dz, 3, 3.2, 0.08, ry);
            footprintWalls(x, z, w, d, ry, lo - 1, y + 7.8);
        },
        // an A-frame tent of canvas
        tent(x, z, ry, color = C.canvas, s = 1) {
            const y = H(x, z); prism(color, x, y, z, 2.8 * s, 3.6 * s, 2.1 * s, ry);
            post(x, z, 1.5 * s, y - 1, y + 2.1 * s);
        },
        // a campfire: a ring of stones, logs, a flame that flickers (returned)
        fire(x, z) {
            const y = H(x, z);
            for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; put(new THREE.DodecahedronGeometry(0.22, 0), mat(C.darkStone), x + Math.cos(a) * 0.75, y + 0.1, z + Math.sin(a) * 0.75, a, false); }
            for (let k = 0; k < 3; k++) { const o = put(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 5), mat(C.darkWood), x, y + 0.15, z, 0, false); o.rotation.set(Math.PI / 2, 0, k * 1.05); }
            const flame = put(new THREE.ConeGeometry(0.35, 1.0, 6), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85 }), x, y + 0.55, z, 0, false);
            flame.userData.dynamic = true;
            return flame;
        },
        // a ring of sharpened stakes with a gap (gapA: the angle it faces), r: radius
        palisade(r, gapA, gapW = 0.45, hgt = 3) {
            const n = Math.round(Math.PI * 2 * r / 0.55), geo = new THREE.CylinderGeometry(0.16, 0.2, hgt, 5), tip = new THREE.ConeGeometry(0.2, 0.5, 5);
            const im = new THREE.InstancedMesh(geo, mat(C.darkWood), n), it = new THREE.InstancedMesh(tip, mat(C.darkWood), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1);
            let k = 0, seg = null;
            const ang = a => Math.abs(Math.atan2(Math.sin(a - gapA), Math.cos(a - gapA)));
            for (let i = 0; i < n; i++) {
                const a = i / n * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
                if (ang(a) < gapW) { if (seg) { wallSeg(seg[0], seg[1], seg[2], seg[3], seg[4] - 1, seg[4] + hgt); seg = null; } continue; }
                const y = H(x, z) - 0.4, hh = hgt * (0.9 + ((i * 7) % 5) * 0.04);
                M.compose(new THREE.Vector3(x, y + hh / 2, z), q, sc.set(1, hh / hgt, 1)); im.setMatrixAt(k, M);
                M.compose(new THREE.Vector3(x, y + hh + 0.25, z), q, sc.set(1, 1, 1)); it.setMatrixAt(k, M); k++;
                if (!seg) seg = [x, z, x, z, y]; else { seg[2] = x; seg[3] = z; seg[4] = Math.min(seg[4], y); }
                if (i % 6 === 5) { wallSeg(seg[0], seg[1], seg[2], seg[3], seg[4] - 1, seg[4] + hgt + 0.4); seg = [x, z, x, z, y]; }
            }
            if (seg) wallSeg(seg[0], seg[1], seg[2], seg[3], seg[4] - 1, seg[4] + hgt);
            im.count = it.count = k; im.castShadow = true; g.add(im, it);
        },
        // a split-rail fence along a closed polygon (local points), a gap at gapAt (index of the side) — low: walkers hop it? no: a wall
        fence(pts, gapSide = -1) {
            for (let i = 0; i < pts.length; i++) {
                const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.5)), ry = Math.atan2(bx - ax, bz - az);
                const gap = i === gapSide;
                for (let k = 0; k <= n; k++) { const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (gap && t > 0.38 && t < 0.62) continue; box(C.wood, x, H(x, z) - 0.2, z, 0.14, 1.35, 0.14); }
                const parts = gap ? [[0, 0.4], [0.6, 1]] : [[0, 1]];
                for (const [t0, t1] of parts) {
                    const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, l = Math.hypot(x1 - x0, z1 - z0), y = H(mx, mz);
                    for (const hy of [0.45, 0.95]) box(C.wood, mx, y + hy, mz, 0.08, 0.1, l, ry);
                    wallSeg(x0, z0, x1, z1, y - 1, y + 1.2, 0.15);
                }
            }
        },
        // crops in rows over a rectangle (local middle x, z; w across the rows, d along; ry): wheat, cabbages, or bare tilth
        crops(x, z, w, d, ry, kind = 'wheat') {
            if (kind === 'tilled') return;
            const rows = Math.floor(w / 1.4), per = Math.floor(d / (kind === 'wheat' ? 0.7 : 1.1)), n = rows * per;
            const geo = kind === 'wheat' ? new THREE.ConeGeometry(0.28, 1.0, 4) : new THREE.IcosahedronGeometry(0.32, 0);
            const im = new THREE.InstancedMesh(geo, mat(kind === 'wheat' ? 0xd0b050 : kind === 'barley' ? 0xb8b060 : 0x5a8a3a), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
            let k = 0;
            for (let i = 0; i < rows; i++) for (let j = 0; j < per; j++) {
                const lx = -w / 2 + 0.7 + i * 1.4, lz = -d / 2 + 0.5 + j * (d - 1) / Math.max(1, per - 1), [px, pz] = rot(lx, lz, ry), wx = x + px, wz = z + pz;
                const sz = 0.8 + ((i * 13 + j * 7) % 5) * 0.08;
                M.compose(new THREE.Vector3(wx, H(wx, wz) + (kind === 'wheat' ? 0.45 : 0.2) * sz, wz), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (i + j) * 0.7), s.set(sz, sz, sz)); im.setMatrixAt(k++, M);
            }
            im.count = k; g.add(im);
        },
        haystack(x, z) { const y = H(x, z); put(new THREE.CylinderGeometry(1.1, 1.3, 1.4, 8), mat(C.hay), x, y + 0.7, z); put(new THREE.ConeGeometry(1.15, 1.1, 8), mat(C.hay), x, y + 1.95, z); post(x, z, 1.2, y - 1, y + 2.5); },
        scarecrow(x, z, ry) { const y = H(x, z); box(C.darkWood, x, y, z, 0.12, 2.2, 0.12, ry); box(C.darkWood, x, y + 1.6, z, 1.5, 0.1, 0.1, ry); box(C.cloth, x, y + 1.0, z, 0.7, 0.75, 0.3, ry); put(new THREE.SphereGeometry(0.22, 6, 4), mat(C.hay), x, y + 2.05, z); put(new THREE.ConeGeometry(0.4, 0.35, 8), mat(C.darkWood), x, y + 2.3, z); },
        // a windmill: a round stone tower, a cap, four sails that turn (returned)
        windmill(x, z, ry) {
            const y = lowUnder(x, z, 4, 4, 0);
            put(new THREE.CylinderGeometry(2.0, 2.6, 9, 10), mat(C.plaster), x, y + 4.5, z); put(new THREE.ConeGeometry(2.4, 2.6, 10), mat(C.thatch), x, y + 10.3, z);
            post(x, z, 2.6, y - 1, y + 11.5);
            const hub = new THREE.Group(), [hx, hz] = rot(0, 2.4, ry); hub.position.set(x + hx, y + 8.6, z + hz); hub.rotation.y = ry;
            for (let k = 0; k < 4; k++) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 7, 0.12), mat(C.darkWood)); arm.position.y = 3.5; const sail = new THREE.Mesh(new THREE.BoxGeometry(1.3, 5.5, 0.05), mat(C.canvas)); sail.position.set(0.75, 4, 0); const a = new THREE.Group(); a.add(arm, sail); a.rotation.z = k * Math.PI / 2; hub.add(a); }
            hub.userData.dynamic = true; g.add(hub);
            return hub;
        },
        // a waystone: a squat rounded stone with a carved face toward the road
        milestone(x, z, ry) { const y = H(x, z); box(C.stone, x, y - 0.3, z, 0.6, 1.3, 0.35, ry); put(new THREE.CylinderGeometry(0.3, 0.3, 0.35, 8, 1, false, 0, Math.PI), mat(C.stone), x, y + 1.0, z, ry).rotation.z = Math.PI / 2; post(x, z, 0.4, y - 1, y + 1.2); },
        // a signpost: a post, an arm per way (angles in world terms)
        signpost(x, z, arms) {
            const y = H(x, z); box(C.wood, x, y - 0.3, z, 0.16, 3.0, 0.16); post(x, z, 0.25, y - 1, y + 2.7);
            arms.forEach((a, k) => { const [px, pz] = [Math.sin(a) * 0.55, Math.cos(a) * 0.55]; box(C.plaster, x + px, y + 2.1 - k * 0.32, z + pz, 0.08, 0.24, 1.1, a); });
        },
        // a wayside shrine: a stone niche with a little roof, a candle
        shrine(x, z, ry) {
            const y = H(x, z); box(C.stone, x, y - 0.3, z, 1.0, 1.9, 0.7, ry); prism(C.slate, x, y + 1.6, z, 1.3, 1.0, 0.5, ry + Math.PI / 2);
            const [cx, cz] = rot(0, 0.37, ry); box(0x2a2620, x + cx, y + 0.6, z + cz, 0.55, 0.7, 0.04, ry);
            const c = put(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 5), new THREE.MeshBasicMaterial({ color: 0xffd890 }), x + cx * 1.05, y + 0.72, z + cz * 1.05, 0, false); c.userData.dynamic = true;
            post(x, z, 0.7, y - 1, y + 2.2);
        },
        // a gibbet: a post, an arm, a cage hanging
        gibbet(x, z, ry) {
            const y = H(x, z); box(C.darkWood, x, y - 0.3, z, 0.25, 4.6, 0.25, ry); const [ax, az] = rot(0.8, 0, ry); box(C.darkWood, x + ax, y + 4.0, z + az, 1.8, 0.18, 0.18, ry);
            const [cx, cz] = rot(1.5, 0, ry); const cage = put(new THREE.CylinderGeometry(0.45, 0.45, 1.6, 6, 1, true), new THREE.MeshStandardMaterial({ color: C.iron, wireframe: true }), x + cx, y + 2.6, z + cz, ry); cage.userData.dynamic = true;
            post(x, z, 0.3, y - 1, y + 4.4);
            return cage;
        },
        // a stone bridge along a straight run (local a → b), its deck from ha to hb with a little arch; returns deckAt(x, z)
        bridge(ax, az, ha, bx, bz, hb, W = 4.4) {
            const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az), n = Math.max(2, Math.ceil(L / 4));
            const deckH = t => ha + (hb - ha) * t + Math.sin(Math.PI * t) * Math.min(2.2, L * 0.04);
            for (let k = 0; k < n; k++) {
                const t0 = k / n, t1 = (k + 1) / n, tm = (t0 + t1) / 2, x = ax + (bx - ax) * tm, z = az + (bz - az) * tm, y = deckH(tm);
                box(C.stone, x, y - 0.5, z, W, 0.5, L / n + 0.05, ry);
                for (const s of [-1, 1]) { const [px, pz] = rot(s * (W / 2 - 0.15), 0, ry); box(C.darkStone, x + px, y, z + pz, 0.3, 0.75, L / n + 0.05, ry); }
                if (k % 3 === 1 && k < n - 1) { const gy = H(x, z); if (y - gy > 1.5) box(C.darkStone, x, gy - 1.5, z, W * 0.7, y - gy + 1.0, 1.4, ry); }
            }
            for (const s of [-1, 1]) { const [px, pz] = rot(s * (W / 2 - 0.15), 0, ry); wallSeg(ax + px, az + pz, bx + px, bz + pz, Math.min(ha, hb) - 6, Math.max(ha, hb) + 3.5, 0.2); }
            return (x, z) => {
                const dx = bx - ax, dz = bz - az, t = ((x - ax) * dx + (z - az) * dz) / (L * L); if (t < -0.02 || t > 1.02) return null;
                const lat = Math.abs((x - ax) * dz - (z - az) * dx) / L; return lat <= W / 2 ? deckH(Math.max(0, Math.min(1, t))) : null;
            };
        },
        // a standing stone, a broken wall, a watchtower
        stone(x, z, hgt, ry) { const y = H(x, z); const o = box(0x7a7880, x, y - 0.5, z, 0.9, hgt + 0.5, 0.6, ry); o.rotation.z = (Math.sin(x * 3.1 + z) * 0.08); post(x, z, 0.55, y - 1, y + hgt); },
        ruinWall(ax, az, bx, bz, hgt) {
            const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.6));
            for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, h = hgt * (0.3 + 0.7 * Math.abs(Math.sin(k * 1.7 + ax))); box(C.darkStone, x, H(x, z) - 0.3, z, 0.8, h + 0.3, L / n + 0.02, ry); }
            wallSeg(ax, az, bx, bz, H(ax, az) - 1, H(ax, az) + hgt, 0.45);
        },
        watchtower(x, z, ry) {
            const y = lowUnder(x, z, 4, 4, ry);
            for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [px, pz] = rot(a * 1.6, b * 1.6, ry); box(C.darkWood, x + px, y - 0.3, z + pz, 0.3, 8.3, 0.3, ry); post(x + px, z + pz, 0.3, y - 1, y + 8); }
            box(C.wood, x, y + 6.0, z, 4.2, 0.25, 4.2, ry); for (const s of [-1, 1]) { box(C.wood, x + rot(s * 2.05, 0, ry)[0], y + 6.25, z + rot(s * 2.05, 0, ry)[1], 0.12, 1.0, 4.2, ry); box(C.wood, x + rot(0, s * 2.05, ry)[0], y + 6.25, z + rot(0, s * 2.05, ry)[1], 4.2, 1.0, 0.12, ry); }
            prism(C.thatch, x, y + 8.0, z, 4.8, 4.8, 1.6, ry);
        },
        chest(x, z, ry) { const y = H(x, z); box(C.darkWood, x, y, z, 1.0, 0.6, 0.65, ry); box(C.iron, x, y + 0.6, z, 1.02, 0.08, 0.67, ry); post(x, z, 0.6, y - 1, y + 0.8); return new THREE.Vector3(x + rot(0, 0.9, ry)[0], y, z + rot(0, 0.9, ry)[1]); },
        crate(x, z, ry, s = 0.8) { const y = H(x, z); box(C.wood, x, y, z, s, s, s, ry); },
        log(x, z, ry) { const y = H(x, z); const o = put(new THREE.CylinderGeometry(0.25, 0.25, 2.2, 6), mat(C.darkWood), x, y + 0.25, z, ry); o.rotation.z = Math.PI / 2; },
    };
}
