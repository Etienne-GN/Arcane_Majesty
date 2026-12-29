// The East Road — amo's "Thalorian Wilds" (data/maps/regions/east_road.js), 1 tile = 1 m: its tile grid
// (forest / open ground / the road) and pieces (the stream, stumps, bushes, flowers, rocks, the ruined
// wall, gargoyles), and its spawns — the Old Waystone (the Trader's rumour), the Shepherd's Lean-to with
// Oren (Odyssey's Dawn), journal-page chests (the Innkeeper's saddlebags), campfires, gathering, the
// East Road Monolith, void-stalkers. West exit: Thaloria's East Gate; east exit: the climb to the Summit.
import { seeThrough } from '../engine/look.js';
import { treeForm } from './treeForm.js';
import { OREN_ROAD } from './storyLooks.js';
import * as THREE from 'three';
import { wayLook } from '../engine/pathLook.js';
import { eastRoadMap, regionFormat } from '@rules';
import { flat, colliderAt, pushOut, fbm, mulberry32, collGrid, smoothstep } from '../engine/lib.js';
import EAST_FOREST from './world/biomes/east_forest.json';
import { createOutdoorShell } from '../engine/outdoor.js';
import { createNav } from '../engine/nav.js';
import { bakeStatic } from '../engine/batch.js';
import { buildArch } from '../engine/region.js';
import { treeKinds, treeLods } from './models/flora.js';
import { createBeasts, dailyRng } from './actors/beast.js';
import { buildMonolith } from '../game/travel.js';
import { gateSpawn } from '../engine/gates.js';
import { buildCampfire } from '../game/campfire.js';
import { buildChest } from '../game/chest.js';
import { createCharacter } from './models/character.js';

const D = eastRoadMap.default;
const W = D.width, H = D.height;
// Bigger (0.61, 2026-12-09, the user: "make the East Road bigger" — "the place itself grows so the whole roster fits
// inside"): amo's tile map drawn at SC metres a tile (190 × 160 m → ~304 × 256 m), every creature back inside it
export const EAST_ROAD_SCALE = 1.6;
const SC = EAST_ROAD_SCALE;
import DOORS from '../../../../packages/rules/src/data/maps/interiors/doors.json';
const HOLLOW_DOORS = DOORS.east_road ?? [];
export const EAST_ROAD_GATES = (D.spawns.riftGates ?? []).map(g => ({ id: g.id, label: g.label, x: (g.x - W / 2 + 0.5) * SC, z: (g.y - H / 2 + 0.5) * SC }));

// Spread out (2026-12-06): amo's 43 creatures in 190 × 160 m was a 2D map's crowd — 23 within 60 m of the middle, 5 fps on
// a phone. A post stays in the place when no kept one lies within 18 m (22 with the Pack-Leader; the Sentinel and the
// copse's pack always stay); the others (outer, in the place's local metres) haunt the forest round it (eldoria.js).
function splitPosts() {
    const all = D.spawns.enemies ?? [], must = e => e.type === 'corrupted_sentinel' || (e.type === 'void_stalker' && Math.hypot(e.x - 36, e.y - 111) < 16);
    const kept = all.filter(must), outer = [];
    for (const e of all) if (!must(e)) kept.push(e);   /* (0.61: the place grown — every post inside again; none haunt the forest round it) */
    return { kept, outer: outer.map(e => ({ type: e.type, x: (e.x - W / 2 + 0.5) * SC, z: (e.y - H / 2 + 0.5) * SC })) };
}
export const EAST_ROAD_OUTER = splitPosts().outer;

export function createEastRoad({ quality, joins = [] }) {
    const scene = new THREE.Scene();
    const rng = mulberry32(77);
    const grid = regionFormat.decodeGrid(D.tiles, W, H);
    const wx = x => (x - W / 2 + 0.5) * SC, wz = y => (y - H / 2 + 0.5) * SC;
    const colliders = [], collNear = collGrid(colliders);   /* (looked up by grid cell: engine/lib.js) */
    const add = (c, y1 = 4) => colliders.push({ y0: -3, y1, ...c });
    const pieces = [];
    for (const [, ni, x, y] of D.deco) pieces.push({ n: D.names[ni], x, y });
    const water = new Set(pieces.filter(p => p.n.startsWith('water1')).map(p => `${p.x},${p.y}`));

    // ---------- the roads (2026-12-10, the user: "remove the square angle paths, make them more natural"): the 2D map's road
    // tiles traced into lines, their corners rounded into bends (Chaikin), a gentle meander laid over them (none near the
    // edges, where the world's roads come in) — a distance field the ground, its colour and the trees all read ----------
    const roadLines = (() => {
        // the road tiles (two wide, mostly) thinned to their centre lines (Zhang-Suen), then traced junction to junction
        const S = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) S[y * W + x] = grid[y][x] === 2 ? 1 : 0;
        const at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? S[y * W + x] : 0);
        for (let changed = true; changed;) { changed = false;
            for (const pass of [0, 1]) { const del = [];
                for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!S[y * W + x]) continue;
                    const n = [at(x, y - 1), at(x + 1, y - 1), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1), at(x - 1, y + 1), at(x - 1, y), at(x - 1, y - 1)];
                    const B = n.reduce((a2, v2) => a2 + v2, 0); if (B < 2 || B > 6) continue;
                    let A = 0; for (let i = 0; i < 8; i++) if (!n[i] && n[(i + 1) % 8]) A++; if (A !== 1) continue;
                    if (pass === 0 ? (n[0] * n[2] * n[4] || n[2] * n[4] * n[6]) : (n[0] * n[2] * n[6] || n[0] * n[4] * n[6])) continue;
                    del.push(y * W + x); }
                for (const k of del) S[k] = 0; if (del.length) changed = true; } }
        const isR = (x, y) => at(x, y) === 1, key = (x, y) => y * W + x, N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
        const deg = (x, y) => N8.reduce((a2, [dx, dy]) => a2 + (isR(x + dx, y + dy) ? 1 : 0), 0);
        const seen = new Set(), lines = [], edge = (a2, b2) => a2 < b2 ? a2 + ':' + b2 : b2 + ':' + a2;
        const walk = (x, y, dx, dy) => {   // from a tile along a neighbour till a junction or an end
            const pts = [[x, y]]; let px = x, py = y, cx = x + dx, cy = y + dy;
            for (;;) {
                if (seen.has(edge(key(px, py), key(cx, cy)))) return pts.length > 1 ? pts : null;
                seen.add(edge(key(px, py), key(cx, cy))); pts.push([cx, cy]);
                if (deg(cx, cy) !== 2) break;
                const nx = N8.map(([ex, ey]) => [cx + ex, cy + ey]).find(([qx, qy]) => isR(qx, qy) && !(qx === px && qy === py));
                if (!nx) break; px = cx; py = cy; [cx, cy] = nx;
            }
            return pts;
        };
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isR(x, y) && deg(x, y) !== 2) for (const [dx, dy] of N8) if (isR(x + dx, y + dy)) { const l = walk(x, y, dx, dy); if (l) lines.push(l); }
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isR(x, y)) for (const [dx, dy] of N8) if (isR(x + dx, y + dy) && !seen.has(edge(key(x, y), key(x + dx, y + dy)))) { const l = walk(x, y, dx, dy); if (l) lines.push(l); }   /* (loops) */
        const tip = ([x, y]) => deg(x, y) === 1 && x > 2 && y > 2 && x < W - 3 && y < H - 3;   /* (a spur left by the thinning — not a road's end at the edge) */
        for (let i = lines.length - 1; i >= 0; i--) if (lines[i].length < 5 && (tip(lines[i][0]) || tip(lines[i].at(-1)))) lines.splice(i, 1);
        // a corner's pixels touch diagonally and all read as junctions: the touching ones are one node (their middle); a line
        // within one node goes; through a node only two lines meet (a bend, not a fork) they are joined, so the bend is rounded
        const par = new Map(), find = k => { while (par.get(k) !== k) { par.set(k, par.get(par.get(k))); k = par.get(k); } return k; };
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isR(x, y) && deg(x, y) !== 2) par.set(key(x, y), key(x, y));
        for (const k of par.keys()) { const x = k % W, y = (k - x) / W; for (const [dx, dy] of N8) { const k2 = key(x + dx, y + dy); if (par.has(k2)) par.set(find(k), find(k2)); } }
        const cl = new Map(); for (const k of par.keys()) { const r = find(k), c = cl.get(r) ?? cl.set(r, { x: 0, y: 0, n: 0, lines: [] }).get(r), x = k % W; c.x += x; c.y += (k - x) / W; c.n++; }
        const nodeOf = ([x, y]) => (par.has(key(x, y)) ? cl.get(find(key(x, y))) : null);
        let L2 = [];
        for (const l of lines) {
            const a2 = nodeOf(l[0]), b2 = nodeOf(l.at(-1));
            if (a2 && a2 === b2 && l.length < 6) continue;
            const pts = l.slice(); if (a2) pts.unshift([a2.x / a2.n, a2.y / a2.n]); if (b2) pts.push([b2.x / b2.n, b2.y / b2.n]);
            const line = { pts, a: a2, b: b2 }; L2.push(line); a2?.lines.push(line); b2?.lines.push(line);
        }
        for (const c of cl.values()) {
            const ls = c.lines.filter(l => L2.includes(l)); if (ls.length !== 2 || ls[0] === ls[1]) continue;
            const [p1, p2] = ls, A = p1.b === c ? p1.pts : p1.pts.slice().reverse(), B = p2.a === c ? p2.pts : p2.pts.slice().reverse();
            const from = p1.b === c ? p1.a : p1.b, to = p2.a === c ? p2.b : p2.a;
            const joined = { pts: [...A, ...B.slice(1)], a: from, b: to };
            L2 = L2.filter(l => l !== p1 && l !== p2); L2.push(joined);
            for (const n of [from, to]) if (n) n.lines = n.lines.map(l => (l === p1 || l === p2 ? joined : l));
        }
        lines.length = 0; for (const l of L2) lines.push(l.pts);
        // each line resampled every tile, then smoothed by a wide moving average (its ends held: the junctions, the exits): the
        // 2D map's staircases become one easy slant, its corners wide bends
        const resample = P => { const out = [P[0]]; let carry = 0; for (let i = 0; i < P.length - 1; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], L = Math.hypot(bx - ax, by - ay); let t = 1 - carry; while (t <= L) { out.push([ax + (bx - ax) * t / L, ay + (by - ay) * t / L]); t += 1; } carry = L - (t - 1); } if (Math.hypot(out.at(-1)[0] - P.at(-1)[0], out.at(-1)[1] - P.at(-1)[1]) > 0.3) out.push(P.at(-1)); return out; };
        const smoothLine = (P, w, it) => { for (let k = 0; k < it; k++) { const Q = P.map(p2 => p2.slice()); for (let i = 1; i < P.length - 1; i++) { const r = Math.min(w, i, P.length - 1 - i); let sx = 0, sy = 0; for (let j = -r; j <= r; j++) { sx += P[i + j][0]; sy += P[i + j][1]; } Q[i] = [sx / (2 * r + 1), sy / (2 * r + 1)]; } P = Q; } return P; };
        return lines.map(l => smoothLine(resample(l), 9, 4).map(([x, y]) => [(x - W / 2 + 0.5) * SC, (y - H / 2 + 0.5) * SC]));
    })();
    const HW = W * SC / 2, HH = H * SC / 2;
    const warp = (px, pz) => { const e = smoothstep(8, 45, Math.min(HW - Math.abs(px), HH - Math.abs(pz))) * 10;   /* (a meander of up to ~8 m over ~80 m; none at the edges) */
        return [px + (fbm(px * 0.012 + 5.3, pz * 0.012, 2) - 0.5) * 2 * e, pz + (fbm(px * 0.012, pz * 0.012 + 11.7, 2) - 0.5) * 2 * e]; };
    // the distance to the nearest road (capped at RD m), on a 0.8 m grid
    const RD = 8, RG = 0.8, RW = Math.ceil(W * SC / RG) + 1, RH = Math.ceil(H * SC / RG) + 1;
    const distGrid = lines => { const rdist = new Float32Array(RW * RH).fill(RD);
    for (const P of lines) for (let i = 0; i < P.length - 1; i++) {
        const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9;
        const gx0 = Math.max(0, Math.floor((Math.min(ax, bx) - RD + HW) / RG)), gx1 = Math.min(RW - 1, Math.ceil((Math.max(ax, bx) + RD + HW) / RG));
        const gz0 = Math.max(0, Math.floor((Math.min(az, bz) - RD + HH) / RG)), gz1 = Math.min(RH - 1, Math.ceil((Math.max(az, bz) + RD + HH) / RG));
        for (let gz = gz0; gz <= gz1; gz++) for (let gx = gx0; gx <= gx1; gx++) {
            const px = gx * RG - HW, pz = gz * RG - HH, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2));
            const d = Math.hypot(px - ax - dx * t, pz - az - dz * t), k = gz * RW + gx; if (d < rdist[k]) rdist[k] = d;
        }
    } return rdist; };
    const rdist = distGrid(roadLines);
    const roadDist = (px, pz, rd = rdist) => { const [wx2, wz2] = warp(px, pz), fx = Math.max(0, Math.min(RW - 1.001, (wx2 + HW) / RG)), fz = Math.max(0, Math.min(RH - 1.001, (wz2 + HH) / RG)), x0 = Math.floor(fx), z0 = Math.floor(fz), u = fx - x0, v = fz - z0, R = (x, z) => rd[z * RW + x];
        return (R(x0, z0) * (1 - u) + R(x0 + 1, z0) * u) * (1 - v) + (R(x0, z0 + 1) * (1 - u) + R(x0 + 1, z0 + 1) * u) * v; };
    // (2026-12-26, the user: "2 roads don't align") the world's road comes in beside this place's own, not onto it: its line
    // (joins, in local metres) carried on inside until it meets one of ours, and our stub out to the edge there left as grass.
    // Paint and trees only: the ground's heights stay as they were.
    const links = []; let shown = roadLines;
    for (const C of joins) for (const dir of [1, -1]) {
        const P = dir > 0 ? C : C.slice().reverse(), inside = ([x, z]) => Math.abs(x) < HW - 1 && Math.abs(z) < HH - 1;
        const i0 = P.findIndex(inside); if (i0 < 1) continue;
        const line = [P[i0 - 1]]; let met = null;
        for (let i = i0; i < P.length && inside(P[i]) && !met; i++) {
            const [ax, az] = P[i - 1], [bx, bz] = P[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
            for (let k = 1; k <= n && !met; k++) { const p = [ax + (bx - ax) * k / n, az + (bz - az) * k / n]; if (inside(p) && roadDist(p[0], p[1]) < 0.6) met = p; }
            line.push(met ?? P[i]);
        }
        if (!met) continue;
        links.push(line);
        // our own line that ran out to the edge there: cut back to where they meet
        const m = warp(met[0], met[1]), e = P[i0], near = (L, q) => L.reduce((b, p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); return d < b.d ? { d, i } : b; }, { d: Infinity, i: 0 });
        shown = shown.map(L => { const at = near(L, m); if (at.d > 3) return L; const d0 = Math.hypot(L[0][0] - e[0], L[0][1] - e[1]), d1 = Math.hypot(L.at(-1)[0] - e[0], L.at(-1)[1] - e[1]); return Math.min(d0, d1) > 30 ? L : d0 < d1 ? L.slice(at.i) : L.slice(0, at.i + 1); });
    }
    const linkDist = (x, z) => { let d = Infinity; for (const L of links) for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], dx = L[i][0] - ax, dz = L[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-9))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };
    const paint = links.length ? distGrid(shown) : rdist, wayDist = (x, z) => Math.min(roadDist(x, z, paint), linkDist(x, z));
    const ROAD_W = 2.1;   /* (half its width: ~4 m of beaten earth) */

    // ---------- ground: a height per tile (water sunk), the roads levelled, blended ----------
    const tileH = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const t = grid[y][x];
        tileH[y * W + x] = water.has(`${x},${y}`) ? -1.5 : 0.4 + fbm(x * 0.05, y * 0.05, 3) * (t === 1 ? 3.2 : 1.6);
    }
    const tH = (x, y) => tileH[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
    function heightAt(px, pz) {
        const fx = px / SC + W / 2 - 0.5, fz = pz / SC + H / 2 - 0.5, x0 = Math.floor(fx), z0 = Math.floor(fz), u = fx - x0, v = fz - z0;
        const h = (tH(x0, z0) * (1 - u) + tH(x0 + 1, z0) * u) * (1 - v) + (tH(x0, z0 + 1) * (1 - u) + tH(x0 + 1, z0 + 1) * u) * v;
        if (h < 0) return h;   /* (the stream: a road fords it as it is) */
        const r = 1 - smoothstep(ROAD_W, ROAD_W + 2.5, roadDist(px, pz));
        return r > 0 ? h + (Math.min(h, 0.3) - h) * r : h;
    }
    const tileAt = (px, pz) => { const x = Math.floor(px / SC + W / 2), y = Math.floor(pz / SC + H / 2); return x >= 0 && y >= 0 && x < W && y < H ? grid[y][x] : 1; };
    const ground = new THREE.PlaneGeometry(W * SC, H * SC, W, H).rotateX(-Math.PI / 2);
    const gp = ground.attributes.position, gc = new Float32Array(gp.count * 3), gw = new Float32Array(gp.count * 2).fill(-2), col = new THREE.Color();
    // (2026-12-10: the land's own greens — the eastern forest's — not a pale frost: no ring where the place was set in)
    const C = { gA: new THREE.Color(EAST_FOREST.palette.grassA), gB: new THREE.Color(EAST_FOREST.palette.grassB), road: new THREE.Color(0x8a7a62), floor: new THREE.Color(0x4a5a34), bank: new THREE.Color(0x6a6250) };
    for (let i = 0; i < gp.count; i++) {   /* (2026-12-26: a colour a corner, the road drawn over it by its distance — pathLook.js wayLook — not a colour a triangle, whose steps showed) */
        const cx = gp.getX(i), cz = gp.getZ(i), h = heightAt(cx, cz);
        gw[i * 2] = Math.max(-2, Math.min(1.5, ROAD_W - wayDist(cx, cz)));
        if (h < -0.4) col.copy(C.bank);
        else { col.copy(C.gA).lerp(C.gB, fbm(cx * 0.02, cz * 0.02, 2)).lerp(C.floor, fbm(cx * 0.09 + 4, cz * 0.09, 3) * 0.45); }   /* (the forest floor: darker in patches; the verge worn) */
        gp.setY(i, h); gc.set([col.r, col.g, col.b], i * 3);
    }
    ground.setAttribute('color', new THREE.BufferAttribute(gc, 3)); ground.setAttribute('aWay', new THREE.BufferAttribute(gw, 2));
    ground.computeVertexNormals();
    const gm = new THREE.Mesh(ground, wayLook(flat(0xffffff, { vertexColors: true }), { a: 0x8a7a62, b: 0x8a7a62, ea: true, eb: true, ra: 0.75, rb: 0.75 }));
    gm.receiveShadow = gm.userData.ground = true;
    scene.add(gm);
    const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(W * SC, H * SC).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a6070, transparent: true, opacity: 0.85, roughness: 0.15, metalness: 0.2 }));
    waterPlane.position.y = -0.7;
    scene.add(waterPlane);

    // ---------- the forest: planted last (plantForest, below), round everything else ----------
    const K = treeKinds();
    const trees = [];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

    // ---------- small things: stumps, bushes, flowers, rocks, the ruined wall, gargoyles ----------
    const inst = (geo, color, list, place, collide = 0, small = true) => {
        if (!list.length) return null;
        const im = new THREE.InstancedMesh(geo, flat(0xffffff), list.length);
        list.forEach((p, i) => { place(p, i); im.setMatrixAt(i, m4); im.setColorAt(i, col.set(color).offsetHSL(0, 0, (rng() - 0.5) * 0.08)); if (collide) add({ x: wx(p.x), z: wz(p.y), r: collide, kind: 'hop' }, 0.6); });
        im.castShadow = true; im.receiveShadow = true; im.userData.small = small; scene.add(im);   /* (small: drawn only near — stream.js) */
        return im;
    };
    const at = (p, yOff = 0, scale = 1, rot = rng() * 6) => m4.compose(v.set(wx(p.x), heightAt(wx(p.x), wz(p.y)) + yOff, wz(p.y)), q.setFromAxisAngle(Y, rot), s.setScalar(scale));
    inst(new THREE.CylinderGeometry(0.25, 0.32, 0.4, 7).translate(0, 0.2, 0), 0x5a4030, pieces.filter(p => p.n === 'stump_small'), p => at(p, 0, 0.8 + rng() * 0.4), 0.3);
    const bushIm = inst(new THREE.IcosahedronGeometry(0.42, (quality.treeDetail ?? 2) === 0 ? 0 : 1).translate(0, 0.32, 0), 0x4a6a3a,   /* (low: as many bushes, 20 faces each) */ pieces.filter(p => p.n.startsWith('bush')), p => at(p, 0, 0.6 + rng() * 0.4)); if (bushIm) bushIm.userData.bush = 0.62;   /* (rounded with the trees: stream.js dressPlaceTrees) */
    inst(new THREE.OctahedronGeometry(0.08, 0).translate(0, 0.2, 0), 0xf2f0e6, pieces.filter(p => p.n.startsWith('flower')), p => at(p, 0, 1));
    inst(new THREE.DodecahedronGeometry(0.3, 0), 0x9a8a72, pieces.filter(p => p.n.startsWith('rock') || p.n.startsWith('rocks')), p => at(p, 0.1, p.n.includes('medium') ? 1.6 : 0.6 + rng() * 0.4));
    inst(new THREE.BoxGeometry(SC, 2.6, SC).translate(0, 1.1, 0), 0x7e7a72, pieces.filter(p => p.n === 'wall_stone_circular_gray'), p => at(p, 0, 1, 0), 0.6 * SC, false);   /* (a stone a tile: as wide as the tile, no gaps) */
    for (const g of pieces.filter(p => p.n.startsWith('gargoyle'))) {
        const st = new THREE.Group();
        const box = (w, h, d, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(0x7a7a7e)); o.position.y = y; o.castShadow = true; st.add(o); };
        box(0.9, 0.7, 0.9, 0.35); box(0.6, 0.8, 0.5, 1.1); box(0.45, 0.4, 0.45, 1.7);
        for (const sg of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 3), flat(0x6a6a6e)); w.position.set(sg * 0.45, 1.4, -0.1); w.rotation.z = -sg * 1.1; st.add(w); }
        st.position.set(wx(g.x), heightAt(wx(g.x), wz(g.y)), wz(g.y));
        scene.add(st);
        add({ x: wx(g.x), z: wz(g.y), r: 0.55, kind: 'wall' }, 2);
    }

    const map = {
        id: 'east_road', name: D.displayName ?? 'The East Road', scene, heightAt, terrain: true, colliders,
        camera: { maxDist: 22, pitch: 0.4, dist: 8.5 },
        groundAt: (x, z) => heightAt(x, z),
        // its grass (Look › Grass and wind): the drawn triangle under a point; none on the road or in the stream
        grassAt: (x, z, Q) => {
            const u = x / SC + W / 2, v = z / SC + H / 2, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= W || j >= H) return false;
            const fx = u - i, fz = v - j, n1 = W + 1, a = j * n1 + i, low = fx + fz < 1, p = low ? a : a + n1 + 1, qx = low ? a + 1 : a + n1, qz = low ? a + n1 : a + 1, wx = low ? fx : 1 - fx, wz = low ? fz : 1 - fz, w0 = 1 - wx - wz, s = low ? 1 : -1;
            if (gw[p * 2] * w0 + gw[qx * 2] * wx + gw[qz * 2] * wz > -0.25) return false;
            const at = k => gc[p * 3 + k] * w0 + gc[qx * 3 + k] * wx + gc[qz * 3 + k] * wz, h0 = gp.getY(p), hx = gp.getY(qx), hz = gp.getY(qz);
            Q.r = at(0); Q.g = at(1); Q.b = at(2); Q.h = h0 * w0 + hx * wx + hz * wz; Q.nx = -s * (hx - h0) / SC; Q.nz = -s * (hz - h0) / SC;
            return Q.h > 0 && Q.g >= Q.r * 1.2;
        },
        wading: (x, z) => heightAt(x, z) < -0.75,
        blockedAt(x, z, r, y = heightAt(x, z)) { const c = colliderAt(collNear(x, z, r), x, z, r, y); if (c) return c.kind; return heightAt(x, z) < -1.2 || Math.abs(x) > W * SC / 2 - 1 || Math.abs(z) > H * SC / 2 - 1 ? 'wall' : null; },
        resolve: (pos, r) => pushOut([...collNear(pos.x, pos.z, r + 1)], pos, r),
        passable: (x, z) => heightAt(x, z) >= -1.2 && Math.abs(x) <= W * SC / 2 - 1 && Math.abs(z) <= H * SC / 2 - 1,
        projectileHit(p) { if (p.y < heightAt(p.x, p.z) + 0.05) return 'ground'; const c = colliderAt(colliders, p.x, p.z, 0.15, p.y); return c && p.y >= c.y0 + 0.5 ? 'object' : null; },
        groundNormal(x, z) { const e = 0.3; return new THREE.Vector3(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); },
        triggers: [], spawns: {}, stations: [], hittables: [], gatherSpots: [], gates: [],
        weatherDef: { id: 'east_road', biome: 'temperate' },
    };

    // ---------- the way in and out ----------
    const veils = [];
    for (const pt of D.portals ?? []) {
        const x = wx(Math.min(W - 2, Math.max(1, pt.x))), z = wz(pt.y);
        const west = pt.targetMap === 'thaloria';
        veils.push(buildArch(scene, x, heightAt(x, z), z, west ? Math.PI / 2 : -Math.PI / 2));
        map.triggers.push({ x, z, r: 1.3, label: pt.label, to: pt.targetMap, spawn: west ? 'from_east_road' : 'from_east_road' });
        map.spawns[west ? 'from_thaloria' : 'from_summit'] = { x: x + (west ? 3.5 : -3.5), z, facing: west ? Math.PI / 2 : -Math.PI / 2 };
    }
    map.spawns.start = map.spawns.from_thaloria;
    // A fork south to the Crossroads (the Heartlands): an arch a few steps off the road, about halfway along.
    {
        let fork = null;
        for (let dx = 0; dx < 50 && !fork; dx++) for (const x of [Math.floor(W / 2) + dx, Math.floor(W / 2) - dx]) {
            const y = grid.findIndex(row => row[x] === 2); if (y < 0) continue;
            for (let off = 5; off < 12 && !fork; off++) if (grid[y + off]?.[x] === 0 && grid[y + off + 2]?.[x] === 0 && !water.has(`${x},${y + off}`)) fork = { x: wx(x), z: wz(y + off) };
            if (fork) break;
        }
        if (fork) {
            veils.push(buildArch(scene, fork.x, heightAt(fork.x, fork.z), fork.z, 0));
            map.triggers.push({ x: fork.x, z: fork.z, r: 1.3, label: 'The road south to the Crossroads', to: 'the_crossroads', spawn: 'from_east_road' });
            map.spawns.from_crossroads = { x: fork.x, z: fork.z - 3, facing: Math.PI };
        }
    }

    // ---------- places: waystone and lean-to (signs), chests, campfires, gathering, the monolith ----------
    for (const sg of D.spawns.signs ?? []) {
        const x = wx(sg.x), z = wz(sg.y), y = heightAt(x, z);
        const stone = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 0.35), flat(0x8a867e)); stone.position.set(x, y + 0.8, z); stone.castShadow = true; scene.add(stone);
        add({ x, z, r: 0.5, kind: 'wall' }, 1.8);
        map.stations.push({ mode: 'sign', id: sg.id, text: sg.text, pos: new THREE.Vector3(x, y, z + 0.9) });
    }
    (D.spawns.chests ?? []).forEach((c, i) => {
        const x = wx(c.x), z = wz(c.y), y = heightAt(x, z);
        buildChest(scene, x, y, z, 0);
        add({ x, z, r: 0.55, kind: 'wall' }, 1);
        map.stations.push({ mode: 'chest', key: `east_road_${i}`, title: 'A dropped satchel', seed: c.items ?? [], pos: new THREE.Vector3(x, y, z + 0.9) });
    });
    const fires = (D.spawns.campfires ?? []).map(c => {
        const x = wx(c.x), z = wz(c.y);
        const f = buildCampfire(scene, { x, z }, heightAt(x, z));
        map.stations.push({ mode: 'campfire', pos: f.pos });
        add({ x, z, r: 0.6, kind: 'hop' }, 0.6);
        return f;
    });
    for (const n of D.spawns.gatheringNodes ?? []) map.gatherSpots.push({ type: n.type, x: wx(n.x), z: wz(n.y), ...(n.yields ? { yields: n.yields } : {}) });
    map.gates = EAST_ROAD_GATES.map(g => ({ ...g }));
    const monoliths = map.gates.map(g => {
        add({ x: g.x, z: g.z, r: 0.55, kind: 'wall' }, 3.2);
        map.stations.push({ mode: 'gate', key: g.id, pos: new THREE.Vector3(g.x, heightAt(g.x, g.z), g.z) });
        map.spawns[`gate:${g.id}`] = gateSpawn(g, undefined, (x, z, r) => !colliderAt(colliders, x, z, r, heightAt(x, z) + 1));
        return { g, m: buildMonolith(scene, g, heightAt(g.x, g.z)) };
    });

    // ---------- the Hollow: a cave mouth in a rock outcrop (amo doors.json → east_road_cave) ----------
    for (const d of HOLLOW_DOORS) {
        const x = wx(d.x), z = wz(d.y), y = heightAt(x, z);
        // Face the open side (the walkable neighbour).
        const open = [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]].find(([dx, dy]) => grid[d.y + dy]?.[d.x + dx] !== 1) ?? [0, 1, 0];
        const face = open[2], fx = Math.sin(face), fz = Math.cos(face);
        const rock = flat(0x6a6660), dark = new THREE.MeshBasicMaterial({ color: 0x050506 });
        for (let k = 0; k < 9; k++) {
            const a = face + Math.PI + (k / 8 - 0.5) * 2.6, r = 1.6 + (k % 3) * 0.5;
            const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1 + (k % 4) * 0.35, 0), rock);
            b.position.set(x + Math.sin(a) * r - fx * 0.6, y + 0.6 + (k % 2) * 0.9, z + Math.cos(a) * r - fz * 0.6);
            b.rotation.set(k, k * 2, k * 0.5); b.castShadow = b.receiveShadow = true; scene.add(b);
            add({ x: b.position.x, z: b.position.z, r: 1.0, kind: 'wall' }, 3);
        }
        const top = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 0), rock); top.position.set(x - fx * 0.9, y + 2.6, z - fz * 0.9); top.castShadow = true; scene.add(top);
        const mouth = new THREE.Mesh(new THREE.CircleGeometry(1.0, 10), dark); mouth.scale.set(1, 1.3, 1); mouth.position.set(x + fx * 0.15, y + 1.1, z + fz * 0.15); mouth.rotation.y = face; scene.add(mouth);
        map.triggers.push({ x: x + fx * 0.6, z: z + fz * 0.6, r: 1.0, label: d.label, to: d.interior, spawn: 'enter' });
        map.spawns[`door:${d.interior}`] = { x: x + fx * 2.4, z: z + fz * 2.4, facing: face };
    }

    // ---------- void-stalkers ----------
    // ---------- creatures: amo's whole East Road roster — void-stalkers, root-wraiths, blight-ents, the sentinel ----------
    map.batch = bakeStatic(scene);
    const { kept } = splitPosts();
    for (const type of [...new Set(kept.map(e => e.type))]) {
        const posts = kept.filter(e => e.type === type).map(e => ({ x: wx(e.x), z: wz(e.y) }));
        map.hittables.push(...createBeasts({ scene, map, rng: dailyRng(`east_road:${type}`), type, posts, rareFrom: D }));   // elites: a new roll every day, the same for every player online
    }
    // Act I's boss (autonomous run 2, 2026-12-05): the book's ch. 4 — the shadow-touched pack that rings Eldrin's fire in the
    // Birch Copse, and its lead creature, "the largest, the one whose eyes burned greenest" (the copse's three stalkers are its pack)
    map.hittables.push(...createBeasts({ scene, map, rng: dailyRng('east_road:pack_leader'), type: 'void_stalker', posts: [{ x: wx(36), z: wz(111), boss: true, name: 'The Pack-Leader' }], rareFrom: D }));

    // ---------- Oren, the chronicler, at the shepherd's lean-to ----------
    map.people = [];
    for (const n of D.spawns.npcs ?? []) {
        const look = OREN_ROAD;
        const c = createCharacter(look);
        c.setWeapons({ type: 'staff', accent: 0x8a6a3a }, null);
        const x = wx(n.x), z = wz(n.y);
        c.root.position.set(x, heightAt(x, z), z);
        c.root.rotation.y = Math.PI / 2;
        scene.add(c.root);
        add({ x, z, r: 0.4, kind: 'wall' }, 2);
        map.people.push({ model: c, pos: c.root.position, height: 2.2, shown: true, activity: 'work', r: { id: n.id, role: 'merchant', npc: { id: n.id, name: n.name, dialogue: n.dialogue, afterDialogue: n.afterDialogue } } });
    }
    // A tiny "town" so talking finds Oren like any townsperson.
    map.town = {
        people: map.people,
        update: dt => { for (const p of map.people) p.model.update(dt, { speed: 0, sprinting: false, hopK: null }); },
        setVisible: () => {},
        nearestPerson(pos, within = 2.4) { let best = null, bd = within; for (const p of map.people) { const d = Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z); if (d < bd) { bd = d; best = p; } } return best; },
    };

    // ---------- the forest (2026-12-10, the user: "the tree spread evenly except on paths or in wet areas or on stones or rock
    // caps" — the 2D map's forest tiles made a dense patch in a round ring, the open tiles bare): one tree every ~4.8 m, the
    // eastern forest's own kinds and colours (the land's round it), none on the roads, in or by the stream, on the rocks
    // and stones, nor where something stands (camps, chests, stones, arches, the Hollow, the creatures' haunts) ----------
    function plantForest() {
        const keep = new Map(), KC = 8, put = (x, z, r) => { const k = Math.floor(x / KC) + ',' + Math.floor(z / KC); (keep.get(k) ?? keep.set(k, []).get(k)).push([x, z, r]); };
        for (const c of colliders) if (c.x !== undefined) put(c.x, c.z, (c.r ?? 0.5) + 1.6);
        for (const t of map.triggers) put(t.x, t.z, 4);
        for (const sp of Object.values(map.spawns)) put(sp.x, sp.z, 2.5);
        for (const st of map.stations) put(st.pos.x, st.pos.z, st.mode === 'campfire' ? 5 : 2.5);
        for (const g of map.gatherSpots) put(g.x, g.z, 1.5);
        for (const p of pieces) if (p.n.startsWith('rock')) put(wx(p.x), wz(p.y), p.n.includes('medium') ? 2.4 : 1.1);
        for (const h of map.hittables) if (h.pos) put(h.pos.x, h.pos.z, 4.5);   /* (room to fight where they haunt) */
        for (const p of map.people) put(p.pos.x, p.pos.z, 4);
        const kept = (x, z) => { const cx = Math.floor(x / KC), cz = Math.floor(z / KC); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) for (const [kx, kz, r] of keep.get((cx + dx) + ',' + (cz + dz)) ?? []) if (Math.hypot(x - kx, z - kz) < r) return true; return false; };
        const wet = (x, z) => { const tx = Math.floor(x / SC + W / 2), ty = Math.floor(z / SC + H / 2); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (water.has(`${tx + dx},${ty + dy}`)) return true; return heightAt(x, z) < -0.2; };
        const SP = 4.8, frng = mulberry32(4242);
        for (let z = -HH + SP / 2; z < HH; z += SP) for (let x = -HW + SP / 2; x < HW; x += SP) {
            const tx = x + (frng() - 0.5) * SP * 0.9, tz = z + (frng() - 0.5) * SP * 0.9, r = frng(), sz = frng(), rot = frng() * 6.28, tint = frng();
            if (Math.abs(tx) > HW - 0.5 || Math.abs(tz) > HH - 0.5) continue;
            if (roadDist(tx, tz) < ROAD_W + 1.4 || linkDist(tx, tz) < ROAD_W + 1.4 || wet(tx, tz) || kept(tx, tz)) continue;
            const kind = r < 0.48 ? 'pine' : r < 0.86 ? 'broad' : r < 0.92 ? 'birch' : 'dead';
            trees.push({ x: tx, z: tz, kind, s: 0.8 + sz * 0.6, rot, tint });
        }
        // amo's own bare trees in the open
        for (const p of pieces) if (p.n === 'tree_bare_branches' || p.n === 'tree_dead_bare_green') trees.push({ x: wx(p.x), z: wz(p.y), kind: 'dead', s: 0.7 + rng() * 0.4, rot: rng() * 6.28, tint: rng() });
        for (const kind of Object.keys(K)) {
            const list = trees.filter(t => t.kind === kind);
            if (!list.length) continue;
            const lite = (quality.treeDetail ?? 2) === 0, L = treeLods();   /* (low: as many trees, low-poly — docs/3d/PERF_BUDGET.md) */
            const trunks = new THREE.InstancedMesh(lite && L.LO_TRUNK[kind] ? L.LO_TRUNK[kind] : K[kind].trunk, flat(kind === 'dead' ? 0x4a4440 : K[kind].trunkColor), list.length);
            const crowns = kind === 'dead' ? null : new THREE.InstancedMesh(lite && L.LO[kind] ? L.LO[kind] : K[kind].crown, seeThrough(flat(0xffffff)), list.length);
            list.forEach((t, i) => {
                m4.compose(v.set(t.x, heightAt(t.x, t.z) - 0.1, t.z), q.setFromAxisAngle(Y, t.rot), s.set(t.s * treeForm(t.x, t.z, kind).w, t.s * treeForm(t.x, t.z, kind).h, t.s * treeForm(t.x, t.z, kind).w));
                trunks.setMatrixAt(i, m4);
                /* (the land's colours: stream.js tileFlora) */
                if (crowns) { crowns.setMatrixAt(i, m4); crowns.setColorAt(i, kind === 'pine' ? col.setHSL(0.33, 0.4, 0.18 + t.tint * 0.06) : kind === 'birch' ? col.setHSL(0.25 + t.tint * 0.03, 0.42, 0.38) : col.setHSL(0.25 + t.tint * 0.05, 0.45, 0.25)); }
                add({ x: t.x, z: t.z, r: K[kind].r * s.x, kind: 'wall' }, 5);
            });
            for (const im of [trunks, crowns]) if (im) { im.castShadow = im.receiveShadow = true; im.userData.tree = true; scene.add(im); }   /* (tree: 96 m blocks, near / far by block — stream.js treeLod) */
        }
    }
    plantForest();

    map.nav = createNav({ colliders, passable: map.passable, half: Math.max(W, H) / 2 + 4 });
    map.mapInfo = {
        half: Math.max(W, H) / 2 + 4, water: -0.75, ground: [138, 154, 122], trees: trees.filter((_, i) => i % 2 === 0).map(t => [t.x, t.z, t.kind === 'pine' ? 1 : 0]),
        landmarks: (D.spawns.landmarks ?? []).map(l => ({ name: l.name, x: wx(l.x), z: wz(l.y), icon: l.id.includes('monolith') ? 'stones' : l.id.includes('lean') ? 'fire' : 'stones' })),
    };
    const shell = createOutdoorShell(scene, { quality, mood: { fog: '#b8c4c8', fogNear: 40, fogFar: 180, fogMix: 0.4, light: 0.95, nightFloor: 0.42 } });
    map.update = (t, dt, ctx) => {
        shell.update(dt, ctx);
        for (const f of fires) f.update(t);
        for (const { g, m } of monoliths) m.update(t, (ctx.attunedGates ?? []).includes(g.id));
        for (const vl of veils) vl.material.opacity = 0.14 + Math.sin(t * 2) * 0.06;
        for (const h of map.hittables) h.update(dt, ctx);
        map.town.update(dt, ctx);
    };
    return map;
}
