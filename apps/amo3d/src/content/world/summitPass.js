// The Summit's story on the open world's own mountain (2026-12-06, SUMMIT_PLAN.md stage 2): overlay places set on the
// massif as it stands (engine/stream.js st.overlay — no ground of their own):
//   'the_summit' — the Summit Pass: a ring of old stones on the ledge in the cleft, Malphas waiting in it (the quest
//     "Whisperer of Doubt" starts when you reach it: main.js placeStory), and north of it a gate of flame across the
//     road until he has fled (flag malphas_retreated). Its life reaches the whole road: the gusts on the exposed
//     ledges (warned first), which push you toward the drop.
//   'summit_cairn_N' — cairns along the road (a red flag on a pole): touch one and a fall brings you back there.
//     Gloom-Beaks over the exposed stretches, Frost-Shades by the snows, a Crag-Fiend on one ledge.
import * as THREE from 'three';
import { flat, colliderAt, pushOut, mulberry32 } from '../../engine/lib.js';
import { createBeasts } from '../actors/beast.js';
import { createMalphas } from '../actors/malphas.js';
import { settings } from '../../engine/settings.js';
import { trail, nearTrail, PASS, TRAIL_HALF } from './summit.js';

// the cairns: where along the road (0 = the Approach, 1 = the bridge), what lives near, a name for the map
const CAIRNS = [
    { f: 0.06, name: 'The Foot of the Road' },
    { f: 0.24, name: 'The Shelf of Sighs', beasts: ['gloom_beak', 2] },
    { f: 0.40, name: "The Widow's Ledge", beasts: ['crag_fiend', 1] },
    { f: 0.66, name: 'The Cloudbreak', beasts: ['frost_shade', 2] },
    { f: 0.82, name: 'The Long Traverse', beasts: ['gloom_beak', 3] },
    { f: 0.97, name: 'The Riverwatch' },
];

// an overlay place's map: its ground is the land's (H: the world's height), its frame at (ox, oz), oy 0
function overlayMap(id, name, ox, oz, H, quality) {
    const scene = new THREE.Group(), colliders = [];
    const map = {
        id, name, scene, colliders, triggers: [], stations: [], hittables: [], gatherSpots: [], gates: [], spawns: {}, quality,
        heightAt: (x, z) => H(x + ox, z + oz), groundAt: (x, z) => H(x + ox, z + oz),
        blockedAt(x, z, r, y = H(x + ox, z + oz)) { const c = colliderAt(colliders, x, z, r, y); return c ? c.kind : null; },
        resolve: (pos, r) => pushOut(colliders, pos, r),
        // the creatures keep to the road and its ledges (off it is the drop)
        passable: (x, z) => (nearTrail(x + ox, z + oz, 12)?.d ?? 99) < TRAIL_HALF + 3,
        mapInfo: { landmarks: [] },
    };
    return map;
}

function cairnMesh(rng) {
    const g = new THREE.Group();
    for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 - k * 0.08, 0), flat(0x7a7a82)); st.position.y = 0.3 + k * 0.46; st.rotation.y = k + rng(); st.castShadow = true; g.add(st); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 5), flat(0x4a3020)); pole.position.y = 2.2; g.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.34), flat(0xa3141f, { side: THREE.DoubleSide })); flag.position.set(0.3, 2.75, 0); g.add(flag);
    g.userData.flag = flag;
    return g;
}

export function summitStamps({ quality, H, prepStamp }) {
    const T = trail(); if (!T.length) return [];
    const out = [], rng = mulberry32(950);
    const at = f => T[Math.min(T.length - 1, Math.max(0, Math.round(f * (T.length - 1))))];
    // the trail's side: which way is down (for a cairn on the shelf, a gust's push)
    const downhill = (x, z) => { const gx = H(x + 2, z) - H(x - 2, z), gz = H(x, z + 2) - H(x, z - 2), L = Math.hypot(gx, gz) || 1; return [-gx / L, -gz / L]; };

    // ---- the cairns ----
    CAIRNS.forEach((C, k) => {
        const [cx, cz, ch] = at(C.f), id = `summit_cairn_${k}`;
        const st = prepStamp({ id, overlay: true, silent: true, heightAt: (x, z) => H(x + cx, z + cz), ox: cx, oy: 0, oz: cz, rect: [-24, -24, 24, 24], wake: 260,
            make: () => {
                const map = overlayMap(id, C.name, cx, cz, H, quality), r = mulberry32(k * 31 + 7);
                // the cairn stands on the road's inner edge (the bank side), out of the way
                const [dx, dz] = downhill(cx, cz), px = -dx * (TRAIL_HALF - 0.6), pz = -dz * (TRAIL_HALF - 0.6);
                const m = cairnMesh(r); m.position.set(px, H(cx + px, cz + pz), pz); map.scene.add(m);
                map.colliders.push({ x: px, z: pz, r: 0.5, kind: 'wall', y0: -999, y1: 999 });
                const key = `${id}:cairn`;
                map.stations.push({ mode: 'cairn', key, pos: new THREE.Vector3(px + dx * 1.2, H(cx + px + dx * 1.2, cz + pz + dz * 1.2), pz + dz * 1.2) });
                map.spawns.cairn = { x: 0, z: 0, y: ch, facing: 0 };
                map.mapInfo.landmarks.push({ name: C.name, x: 0, z: 0, icon: 'stones' });
                if (C.beasts) {   // along the road a little way on
                    const [type, n] = C.beasts, i0 = Math.round(C.f * (T.length - 1)), posts = [];
                    for (let j = 0; j < n; j++) { const q = T[Math.min(T.length - 1, i0 + 4 + j * 4)]; posts.push({ x: q[0] - cx, z: q[1] - cz }); }
                    map.hittables.push(...createBeasts({ scene: map.scene, map, rng: r, type, posts }));
                }
                let ft = r() * 10;
                map.update = (t, dt, ctx) => { ft += dt; m.userData.flag.rotation.y = Math.sin(ft * 3) * 0.35; for (const h of map.hittables) h.update(dt, ctx); };
                return map;
            } });
        out.push(st);
    });

    // ---- the Summit Pass ----
    const P = PASS, pi = nearTrail(P.x, P.z, 60)?.i ?? 0, G = T[Math.min(T.length - 1, pi + 16)], G0 = T[Math.min(T.length - 1, pi + 15)];
    const st = prepStamp({ id: 'the_summit', overlay: true, heightAt: (x, z) => H(x + P.x, z + P.z), ox: P.x, oy: 0, oz: P.z, rect: [-70, -70, 70, 70], wake: 2600,
        make: () => {
            const map = overlayMap('the_summit', 'The Summit Pass', P.x, P.z, H, quality), r = mulberry32(77);
            // the ring of old stones on the ledge
            for (let k = 0; k < 7; k++) {
                const a = (k / 7) * Math.PI * 2 + 0.3, x = Math.cos(a) * 9, z = Math.sin(a) * 9, hgt = 2.6 + r() * 1.4;
                const s = new THREE.Mesh(new THREE.BoxGeometry(0.9, hgt, 0.55), flat(0x6a6870)); s.position.set(x, H(x + P.x, z + P.z) + hgt / 2 - 0.3, z); s.rotation.set((r() - 0.5) * 0.12, a, (r() - 0.5) * 0.12); s.castShadow = true;
                map.scene.add(s); map.colliders.push({ x, z, r: 0.55, kind: 'wall', y0: -999, y1: 999 });
            }
            const y0 = H(P.x, P.z);
            const malphas = createMalphas({ scene: map.scene, map, at: { x: 0, y: y0, z: 0 }, rng: r });
            map.hittables.push(malphas); map.malphas = malphas;
            map.trail = T; map.passIndex = pi;   // (tools and tests: the road in world coordinates)
            map.spawns.start = { x: (T[Math.max(0, pi - 12)][0] - P.x), z: (T[Math.max(0, pi - 12)][1] - P.z), y: T[Math.max(0, pi - 12)][2], facing: 0 };   // (old saves on the old mountain: just below the pass)
            map.spawns.enter = map.spawns.start;
            map.mapInfo.landmarks.push({ name: 'The Summit Pass', x: 0, z: 0, icon: 'tower' });
            // the gate of flame across the road north of the pass, until Malphas has fled
            const gx = G[0] - P.x, gz = G[1] - P.z, ax = G[0] - G0[0], az = G[1] - G0[1], L = Math.hypot(ax, az) || 1, nx = -az / L, nz = ax / L, W = TRAIL_HALF + 7;
            const wall = { ax: gx + nx * W, az: gz + nz * W, bx: gx - nx * W, bz: gz - nz * W, r: 0.8, kind: 'wall', y0: -999, y1: 999, barrier: true };
            const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
            const veil = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 7, 12, 3), flameMat);
            veil.position.set(gx, G[2] + 3.2, gz); veil.rotation.y = Math.atan2(nx, nz) + Math.PI / 2; veil.userData.dynamic = true; veil.renderOrder = 3;
            map.scene.add(veil);
            const gate = { open: null };
            st.tick = ctx => {
                const open = settings.god || !!ctx.flags?.malphas_retreated;
                if (open === gate.open) return; gate.open = open;
                const i = map.colliders.indexOf(wall);
                if (open && i >= 0) map.colliders.splice(i, 1); if (!open && i < 0) map.colliders.push(wall);
                veil.visible = !open;
            };
            // the gusts: on an exposed ledge high up (a drop beside the road), the wind rises — warned — and pushes
            let gustT = 9, gust = 0, warned = false, pushDir = null;
            const exposedAt = (x, z) => {
                const n = nearTrail(x, z, 8); if (!n || n.d > TRAIL_HALF + 1.5 || n.h < 110) return null;
                const [dx, dz] = downhill(x, z); return H(x + dx * 12, z + dz * 12) < n.h - 14 ? [dx, dz] : null;
            };
            map.update = (t, dt, ctx) => {
                veil.material.opacity = 0.5 + Math.sin(t * 6) * 0.12 + Math.sin(t * 13.7) * 0.06; veil.scale.y = 1 + Math.sin(t * 4.3) * 0.05;
                const pl = ctx.player, wx = pl.pos.x + P.x, wz = pl.pos.z + P.z;
                const ex = !pl.dead && !pl.drift ? exposedAt(wx, wz) : null;
                gustT -= dt;
                if (gustT < 1.6 && !warned && ex) { warned = true; ctx.message?.('The wind rises — brace yourself…'); }
                if (gustT <= 0) { gust = 2.4; gustT = 13 + Math.random() * 9; warned = false; pushDir = ex; }
                if (gust > 0) {
                    gust -= dt;
                    const d = exposedAt(wx, wz) ?? null;
                    if (d && pushDir && !pl.hop) { const k = Math.sin(Math.min(1, gust / 2.4) * Math.PI) * 2.6; pl.knock.set(d[0] * k, 0, d[1] * k); }
                }
                for (const h of map.hittables) h.update(dt, ctx);
            };
            return map;
        } });
    out.push(st);
    return out;
}
