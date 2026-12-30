// The rooms of Eldrin's Campaign (docs/3d/ELDRINS_CAMPAIGN_PLAY.md), chapter 1: the one room above a shop in the Lower
// Town where Eldrin and Elira live, and Master Sorel's classroom in the College. Game-only places (origin: game).
// Each is a plain room (interior.js) with its own things set in it afterwards.
import * as THREE from 'three';
import { flat } from '../engine/lib.js';
import { createInterior } from './interior.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const grid = (W, H) => Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1 ? 1 : 0)));
const def = (name, W, H, out, items) => ({ displayName: name, tiles: grid(W, H), sheetDecorations: [{ items: items.map(([n, x, y]) => ({ name: n, x, y })) }], portals: [{ x: Math.floor(W / 2), y: H - 1, label: out }], spawns: {} });
const add = (scene, geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };

/** A candle that can be out, lit, or melted down. */
export function buildCandle(scene, x, y, z, { lit = false, light = false } = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.15, 10).translate(0, 0.095, 0), flat(0xeee2c4)), dish = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.05, 0.022, 14).translate(0, 0.011, 0), flat(0x8a7448, { metalness: 0.4, roughness: 0.5 }));
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6).scale(1, 2.1, 1).translate(0, 0.215, 0), new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false })), L = light ? new THREE.PointLight(0xffb860, 0, 6, 1.6) : null;
    if (L) { L.position.set(0, 0.34, 0); g.add(L); }
    g.add(wax, dish, flame);
    const c = { g, lit, melted: false, set(on) { c.lit = on; flame.visible = on; if (L) L.intensity = on ? 5 : 0; }, melt() { c.melted = true; c.set(false); wax.scale.set(1.9, 0.18, 1.9); }, fresh() { c.melted = false; wax.scale.set(1, 1, 1); c.set(false); }, step(t) { if (c.lit) flame.scale.y = 1 + 0.14 * Math.sin(t * 11 + x * 5); } };
    c.set(lit); return c;
}
/** A door left ajar on a lit room, facing local +z. */
export function buildAjar(scene, x, y, z, ry) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    const oak = flat(0x4a321f), frame = flat(0x6a4a30), put = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = true; g.add(o); return o; };
    put(new THREE.PlaneGeometry(1.1, 2.15), new THREE.MeshBasicMaterial({ color: 0xffdca0 }), 0, 1.08, 0.02);
    for (const sx of [-0.63, 0.63]) put(new THREE.BoxGeometry(0.16, 2.3, 0.26), frame, sx, 1.15, 0.06);
    put(new THREE.BoxGeometry(1.5, 0.18, 0.3), frame, 0, 2.32, 0.06);
    const leaf = new THREE.Group(); leaf.position.set(-0.54, 0, 0.1); leaf.rotation.y = -1.05; g.add(leaf);
    const d = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.12, 0.07).translate(0.53, 1.06, 0), oak); d.castShadow = true; leaf.add(d);
    for (const h of [0.4, 1.7]) leaf.add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.07, 0.1).translate(0.42, h, 0), flat(0x2c2a2a)));
    return g;
}
/** Cellar doors, one leaf thrown open on a dark stair, facing local +z. */
export function buildHatch(scene, x, y, z, ry) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    const stone = flat(0x8a8478), oak = flat(0x5a3f28), iron = flat(0x2c2a2a), put = (geo, m, px, py, pz, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.rotation.set(rx, 0, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    for (const sx of [-0.95, 0.95]) put(new THREE.BoxGeometry(0.24, 0.42, 1.9), stone, sx, 0.15, 0);
    put(new THREE.BoxGeometry(2.14, 0.6, 0.24), stone, 0, 0.24, -0.9);
    put(new THREE.PlaneGeometry(1.66, 1.7), new THREE.MeshBasicMaterial({ color: 0x07080a }), 0, 0.2, 0, -Math.PI / 2 + 0.12);
    for (let i = 0; i < 3; i++) put(new THREE.BoxGeometry(1.62, 0.05, 0.3), flat([0x5c584f, 0x3c3a35, 0x1f1e1c][i]), 0, 0.27 - i * 0.012, 0.72 - i * 0.34);
    const shut = put(new THREE.BoxGeometry(0.84, 0.07, 1.8), oak, -0.43, 0.37, 0, 0.1); for (const dz of [-0.55, 0.55]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 0.09).translate(0, 0.045, dz), iron); shut.add(b); }
    put(new THREE.BoxGeometry(0.84, 0.07, 1.8), oak, 1.2, 0.52, 0, 0.06, -1.15);
    return g;
}
const window3 = (scene, x, y, z, ry, w, h, col, rim) => {   // a real opening's look: a lit pane, a deep frame, one mullion
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col })); g.add(pane);
    for (const [bw, bh, bx, by] of [[w + 0.16, 0.09, 0, h / 2], [w + 0.24, 0.1, 0, -h / 2], [0.09, h, -w / 2, 0], [0.09, h, w / 2, 0], [0.05, h, 0, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.14), rim); b.position.set(bx, by, 0.03); g.add(b); }
    return pane;
};

export function createYouthRoom() {
    // 6 x 5 m: a bed, a mat, a table by the window, a shelf with two cups
    const map = createInterior({ id: 'youth_room', def: def('The room above the shop', 8, 7, 'Down to the street', [['wood_floor', 0, 0], ['plaster_wall', 0, 0], ['bed', 6, 2], ['table', 2, 1], ['chair', 2, 2], ['shelf', 4, 1], ['sack', 1, 5]]), exitTo: { map: 'thaloria_lower', spawn: 'youth_room' } });
    const S = map.scene, wood = flat(0x6a4a30), dark = flat(0x4a321f), clay = flat(0x9a5f42), W2 = 4, H2 = 3.5, at = (gx, gy) => [gx - W2 + 0.5, gy - H2 + 0.5];
    { const [x, z] = at(1.2, 3.6); add(S, new THREE.BoxGeometry(0.85, 0.1, 1.8), flat(0x8a7a5a), x, 0.05, z); add(S, new THREE.BoxGeometry(0.87, 0.07, 1.15), flat(0x5a3f52), x, 0.13, z + 0.3); add(S, new THREE.SphereGeometry(0.2, 10, 7).scale(1.3, 0.45, 0.8), flat(0xcfc3a4), x, 0.16, z - 0.68); map.matAt = V(x, 0, z); }
    { const [x, z] = at(4, 1); for (const [dx, c] of [[-0.18, clay], [0.14, flat(0x6d7f86)]]) add(S, new THREE.CylinderGeometry(0.055, 0.042, 0.1, 12), c, x + dx, 1.76, z - 0.2); }   // two cups
    const [tx, tz] = at(2, 1); map.table = V(tx, 0, tz);
    [[0.3, 0.1, 0x5a2a2a], [0.31, 0.12, 0x2a3f5a], [0.28, 0.1, 0x3f4f2a]].forEach(([w, a, c], i) => add(S, new THREE.BoxGeometry(w, 0.055, 0.22), flat(c), tx + 0.28, 0.81 + i * 0.056, tz - 0.18, a + i * 0.5));
    map.candle = buildCandle(S, tx - 0.22, 0.78, tz - 0.05, { lit: true, light: true });
    map.pane = window3(S, tx, 1.75, -H2 + 1.02, 0, 0.9, 0.95, 0x6f86a8, dark);
    { const bag = add(S, new THREE.SphereGeometry(0.2, 12, 9).scale(1.1, 0.85, 0.6), flat(0x6b472c), tx - 0.05, 0.19, tz + 1.75, 0.5); const flap = new THREE.Mesh(new THREE.SphereGeometry(0.205, 12, 6, 0, 6.3, 0, 1.45).scale(1.12, 0.87, 0.64), wood); bag.add(flap); map.satchel = bag; }
    const U = map.update; map.update = (t, dt, ctx) => { U(t, dt, ctx); map.candle.step(t); };
    { const [x, z] = at(4.2, 3.4); map.spawns.bed = { x, z, facing: Math.PI }; }   // beside the bed, facing the table
    map.camera = { maxDist: 7, pitch: 0.8, dist: 5.5 };
    return map;
}

export function createYouthClass() {
    // 14 x 11 m: three rows of long desks before the master's table, a candle at each place, tall windows
    const desks = []; for (const y of [5, 7, 9]) for (const x of [3, 4, 6, 9, 11, 12]) desks.push([x, y]);
    const map = createInterior({ id: 'youth_class', def: def("Master Sorel's class", 16, 13, 'Back to the Great Library', [['stone_floor', 0, 0], ['stone_wall', 0, 0], ['bookshelf', 1, 1], ['bookshelf', 2, 1], ['bookshelf', 13, 1], ['bookshelf', 14, 1], ['table', 7, 2], ['table', 8, 2], ...desks.flatMap(([x, y]) => [['table', x, y], ['chair', x, y + 1]])]), exitTo: { map: 'citadel_library', spawn: 'youth_class' } });
    const S = map.scene, at = (gx, gy) => [gx - 7.5, gy - 6], stone = flat(0xa39c8c), rim = flat(0x6f685a);
    map.places = desks.map(([gx, gy], i) => { const [x, z] = at(gx, gy); return { x, z, sit: V(x, 0, z + 0.95), candle: buildCandle(S, x, 0.78, z - 0.1, { light: i === 8 }) }; });
    map.mine = map.places[8]; map.eliras = map.places[2]; map.tavis = map.places[9];   /* (his: the second row; hers: the first, in the middle; Tavi's beside him) */
    { const [x, z] = at(7.5, 1.1); map.master = V(x, 0, z + 0.1); }
    for (const x of [-4.5, -1.5, 1.5, 4.5]) window3(S, x, 2.0, -4.98, 0, 0.9, 1.5, 0xf3dfa8, rim);
    for (const sx of [-6.3, 6.3]) for (const z of [-3.2, 0.4, 4]) add(S, new THREE.CylinderGeometry(0.2, 0.27, 2.5, 12), stone, sx, 1.25, z);
    map.camera = { maxDist: 10, pitch: 0.75, dist: 7.5 };
    const U = map.update; map.update = (t, dt, ctx) => { U(t, dt, ctx); for (const p of map.places) p.candle.step(t); };
    return map;
}
