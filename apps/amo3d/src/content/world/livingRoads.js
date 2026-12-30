// The living open world (0.71, docs/3d/LIVING_ROADS_PLAN.md; the user: "it feels empty, it feels not alive"): a rhythm
// along the roads of both planes — a small thing to notice about every 150 m, one worth stopping for every third, a
// landmark on the horizon every kilometre or so, quiet between them on purpose — and small discoveries off the roads.
// People have a reason to be there. Enemies are not laid here (the biomes' own and the camps are enough).
// The same every time (hashed from the place). Plain words only: no new lore names. Game-only (origin "game").
import * as THREE from 'three';
import { overlayMap, kit, mat, C } from './overlay.js';
import { mulberry32 } from '../../engine/lib.js';
import { createAnimals } from '../actors/animals.js';
import { createVillagers } from '../actors/villagers.js';
import { rockGeometry } from '../rockShapes.js';

const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const GREEN = new Set(['temperate_meadow', 'lush_vale', 'sylvan_spring', 'emerald_meadow', 'tended_country', 'lakeshore', 'marsh', 'coastland', 'deep_forest', 'whisper_forest', 'east_forest', 'oasis', 'sunward_isles']);
const DRY = new Set(['sand_waste', 'red_canyons', 'scarland_heath', 'ash_lands', 'inferno', 'rift_scar', 'ruined_moor']), COLD = new Set(['alpine', 'frost_highlands', 'divide_wilds', 'iron_hills']);
const kindOf = (id = '') => (id.startsWith('umbral') ? 'umbral' : GREEN.has(id) ? 'green' : DRY.has(id) ? 'dry' : COLD.has(id) ? 'cold' : 'green');

// ---------- pieces ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const sign = (map, K, x, z, text, extra = {}) => map.stations.push({ mode: 'sign', text, pos: V(x, K.H(x, z), z), ...extra });
const glow = new Map(); const lit = c => { if (!glow.has(c)) glow.set(c, new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); return glow.get(c); };
export function rock(K, rng, x, z, s, tone = '#7d776e', moss = 0.3) { const o = K.put(rockGeometry(rng, { s, tone, moss, squash: 0.85 }), ROCK(), x, K.H(x, z) - s * 0.18, z, rng() * 6.28); K.post(x, z, s * 0.75, K.H(x, z) - 1, K.H(x, z) + s * 0.9); return o; }
let rockMat = null; const ROCK = () => (rockMat ??= new THREE.MeshLambertMaterial({ vertexColors: true }));
export function cairn(K, rng, x, z, n = 6, tone) { let y = K.H(x, z) - 0.1; for (let i = 0; i < n; i++) { const r = 0.55 * (1 - i / (n + 1.5)); const o = K.put(new THREE.IcosahedronGeometry(r, 1), mat(tone ?? (i % 2 ? C.stone : C.darkStone)), x + (rng() - 0.5) * 0.12, y + r * 0.42, z + (rng() - 0.5) * 0.12, rng() * 6); o.scale.y = 0.55; y += r * 0.72; } K.post(x, z, 0.55, y - 3, y); }
function wheel(K, x, y, z, ry, tilt = 0) { const o = K.put(new THREE.TorusGeometry(0.52, 0.06, 5, 16), mat(C.darkWood), x, y, z, ry); o.rotation.order = 'YXZ'; o.rotation.x = tilt; for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.05), mat(C.wood)); s.rotation.z = i * Math.PI / 3; o.add(s); } }
/** A cart; broken: one wheel off, down on its corner. */
function cart(K, x, z, ry, broken) {
    const y = K.H(x, z), g = new THREE.Group(); g.position.set(x, y + 0.62, z); g.rotation.order = 'YXZ'; g.rotation.y = ry; if (broken) { g.rotation.z = 0.2; g.position.y -= 0.14; }
    const b = (w, h, d, px, py, pz, m = C.wood) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(m)); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; g.add(o); };
    b(1.5, 0.12, 2.6, 0, 0, 0); for (const s of [-1, 1]) { b(0.08, 0.5, 2.6, s * 0.75, 0.28, 0); b(0.09, 0.09, 1.9, s * 0.45, -0.02, 2.1, C.darkWood); } b(1.5, 0.5, 0.08, 0, 0.28, -1.28); b(1.9, 0.1, 0.1, 0, -0.1, -0.3, C.iron);
    b(0.7, 0.55, 0.7, -0.3, 0.33, -0.6, C.darkWood); b(0.55, 0.45, 0.8, 0.35, 0.28, 0.35, C.canvas);
    K.g.add(g); const c = Math.cos(ry), s = Math.sin(ry);
    wheel(K, x + c * 0.95 - s * 0.3, y + 0.5, z - s * 0.95 - c * 0.3, ry + Math.PI / 2);
    if (broken) wheel(K, x - c * 1.7, y + 0.1, z + s * 1.7, ry, -Math.PI / 2 + 0.12); else wheel(K, x - c * 0.95 - s * 0.3, y + 0.5, z + s * 0.95 - c * 0.3, ry + Math.PI / 2);
    K.post(x, z, 1.25, y - 1, y + 1.4);
}
function grave(K, x, z, ry, fresh) { const y = K.H(x, z); const m = K.put(new THREE.SphereGeometry(0.8, 9, 5, 0, 6.3, 0, 1.4), mat(fresh ? 0x5a4632 : 0x5d6a3c), x + Math.sin(ry) * 0.9, y - 0.12, z + Math.cos(ry) * 0.9, ry); m.scale.set(0.62, 0.35, 1.25); const s = K.box(C.stone, x, y - 0.2, z, 0.62, 1.05, 0.16, ry); s.rotation.x = -0.08; K.put(new THREE.CylinderGeometry(0.31, 0.31, 0.16, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), mat(C.stone), x, y + 0.84, z, ry); }
function deadTree(K, rng, x, z, h, col) { const y = K.H(x, z); const t = K.put(new THREE.CylinderGeometry(h * 0.03, h * 0.075, h, 7), mat(col), x, y + h / 2 - 0.2, z, 0); t.rotation.z = (rng() - 0.5) * 0.16; for (let i = 0; i < 7; i++) { const a = rng() * 6.28, l = h * (0.2 + rng() * 0.22), u = 0.45 + rng() * 0.5, b = K.put(new THREE.CylinderGeometry(h * 0.008, h * 0.028, l, 5).translate(0, l / 2, 0), mat(col), x, y + h * u, z); b.rotation.set(0, a, 0.75 + rng() * 0.5, 'YXZ'); } K.post(x, z, h * 0.075 + 0.15, y - 1, y + h); }
function greatTree(K, rng, x, z, h, leaf, bark) {   // an old oak: a short thick bole, five limbs you can see, a crown wider than it is high
    const y = K.H(x, z), m = mat(bark); K.put(new THREE.CylinderGeometry(h * 0.055, h * 0.085, h * 0.36, 10), m, x, y + h * 0.16, z);
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + rng() * 0.5, o = K.put(new THREE.ConeGeometry(h * 0.04, h * 0.2, 6), m, x + Math.cos(a) * h * 0.085, y + h * 0.03, z + Math.sin(a) * h * 0.085); o.rotation.set(Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0); }
    const blob = (a, r, u, s) => { const o = K.put(new THREE.IcosahedronGeometry(h * s, 2), mat(leaf[Math.floor(rng() * leaf.length)]), x + Math.cos(a) * h * r, y + h * u, z + Math.sin(a) * h * r, rng() * 6); o.scale.set(1.12, 0.74, 1.12); };
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + rng() * 0.6, len = h * (0.3 + rng() * 0.1), t = 0.75 + rng() * 0.3, b = K.put(new THREE.CylinderGeometry(h * 0.014, h * 0.04, len, 7).translate(0, len / 2, 0), m, x, y + h * 0.31, z); b.rotation.set(0, -a, -t, 'YXZ');
        const r = Math.sin(t) * len / h, u = 0.31 + Math.cos(t) * len / h; blob(a, r + 0.03, u + 0.04, 0.15 + rng() * 0.03); blob(a + 0.55, r + 0.08, u - 0.01, 0.11 + rng() * 0.03); blob(a + 0.3, r * 0.55, u + 0.17, 0.14 + rng() * 0.03); }
    blob(0, 0, 0.72, 0.17); K.post(x, z, h * 0.085, y - 2, y + h * 0.4);
}
const flicker = (map, flame) => { const u = map.update; map.update = (t, dt, ctx) => { u?.(t, dt, ctx); flame.scale.y = 1 + Math.sin(t * 11) * 0.12 + Math.sin(t * 7.3) * 0.08; }; };
/** People at a scene; favour: { need: [id, n], ask, thanks, give: [id, n] } asked once, kept in the save. */
function people(map, rng, defs, key) {
    map.town = createVillagers({ scene: map.scene, map, rng, people: defs });
    defs.forEach((d, i) => { const f = d.favour; if (!f) return; const r = map.town.people[i]?.r; if (!r) return; const plain = r.onTalk;
        r.onTalk = api => { const F = (api.stats.flags ??= {}), k = `favour_${key}`; if (F[k]) return plain(api); const has = api.stats.countItem(f.need[0]) >= f.need[1];
            api.start([{ speaker: d.name, text: f.ask, choices: [...(has ? [{ text: f.yes, onPick: () => { api.stats.removeItem(f.need[0], f.need[1]); api.stats.addItem(f.give[0], f.give[1]); F[k] = 1; api.stats.gainXp?.(25); api.save?.(); }, next: [{ speaker: d.name, text: f.thanks }] }] : []), { text: has ? 'Not now' : f.no ?? 'I have none with me' }] }]); }; });
    const u = map.update; map.update = (t, dt, ctx) => { u?.(t, dt, ctx); map.town.update(dt, ctx); };
}
function beasts(map, rng, type, posts) { try { map.hittables.push(...createAnimals({ scene: map.scene, map, rng, type, posts })); } catch (e) { console.warn('[living roads]', type, e); } }   /* (the world updates a place's hittables itself) */
const pick = (rng, l) => l[Math.floor(rng() * l.length)];
const at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];

// ---------- the scenes: [lands, reach, build(K, map, rng, o)] — o.road: the angle toward the road (or null), o.key, o.land ----------
const NOTES = ['A page under a stone: "Third night. The rain got into the flour. We go back in the morning, whatever Hob says."', 'A page, much folded: "If you find the dog, he answers to Biscuit. He will follow anyone with cheese."', 'Scratched on a board: "WATER GOOD. DON\'T TRUST THE CROWS."', 'A tally cut into a log: nineteen strokes, then a drawing of a house.', 'A child\'s drawing under a pebble: three people, one horse, and a very large sun.'];
const NAMES = ['Here lies Maud Fenn. She walked this road forty years and never once complained of it.', 'Tam Oakley, carter. The horse went home by itself.', 'No name: only a carved bird, and fresh flowers.', 'Two names, worn to nothing, on one stone.', 'Bram, a good dog.'];
export const SMALL = {
    cairn: ['green dry cold umbral', 5, (K, m, r, o) => { cairn(K, r, 0, 0, 5 + Math.floor(r() * 3), o.land === 'umbral' ? 0x3a3644 : null); }],
    old_wall: ['green cold umbral', 8, (K, m, r, o) => { const [x, z] = at(o.road + 1.57, 5); K.ruinWall(-x, -z, x * 0.6, z * 0.6, 1.3); rock(K, r, x * 0.9, z * 0.9, 0.5); }],
    lost_wheel: ['green dry', 4, (K, m, r) => { wheel(K, 0, K.H(0, 0) + 0.46, 0, r() * 6, -0.25); K.crate(0.9, 0.5, r() * 3, 0.6); }],
    seat: ['green cold', 5, (K, m, r, o) => { const [x, z] = at(o.road, 0.6); K.log(x, z, o.road + 1.57); rock(K, r, 1.8, -0.6, 0.45); sign(m, K, x, z, 'A log worn smooth in the middle. A good many people have sat here and looked at the same hills.'); }],
    lone_grave: ['green dry cold umbral', 5, (K, m, r, o) => { grave(K, 0, 0, o.road, r() < 0.3); const [x, z] = at(o.road, 0.9); sign(m, K, x, z, pick(r, NAMES)); }],
    crow_fence: ['green dry umbral', 9, (K, m, r, o) => { const [x, z] = at(o.road + 1.57, 4); K.fence([[-x, -z], [x, z]], 1); beasts(m, r, 'crow', [0, 1, 2, 3].map(i => ({ x: x * (i / 2 - 0.7), z: z * (i / 2 - 0.7) }))); }],
    boulders: ['green dry cold umbral', 7, (K, m, r, o) => { const t = { umbral: '#3f3b4a', dry: '#8f6f52' }[o.land]; for (let i = 0; i < 4; i++) { const [x, z] = at(i * 1.7 + r(), 1.2 + i * 0.7); rock(K, r, x, z, 1.5 - i * 0.28, t, o.land === 'green' ? 0.5 : 0); } }],
    beehives: ['green', 6, (K, m, r, o) => { for (let i = 0; i < 3; i++) { const [x, z] = at(o.road + 1.57, (i - 1) * 1.7), y = K.H(x, z); K.box(C.darkWood, x, y, z, 0.8, 0.5, 0.6, o.road); for (let k = 0; k < 4; k++) K.put(new THREE.CylinderGeometry(0.34 - k * 0.075, 0.38 - k * 0.07, 0.17, 10), mat(C.hay), x, y + 0.58 + k * 0.16, z); } }],
    spring: ['green cold', 6, (K, m, r) => { const y = K.H(0, 0); for (let i = 0; i < 8; i++) { const [x, z] = at(i * 0.785, 1.05); rock(K, r, x, z, 0.38, '#7d776e', 0.7); } K.put(new THREE.CircleGeometry(0.95, 16).rotateX(-Math.PI / 2), mat(0x5f9fb0, { roughness: 0.1 }), 0, y + 0.3, 0, 0, false); m.stations.push({ mode: 'sign', text: 'A spring, ringed with stones by someone who will never be thanked. The water is very cold. You feel better for it.', pos: V(0, y, 1.4), onUse: ({ stats }) => { stats.vigor = stats.maxVigor; stats.health = Math.min(stats.maxHealth, stats.health + stats.maxHealth * 0.1); } }); }],
    bones: ['dry umbral cold', 7, (K, m, r) => { const y = K.H(0, 0); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const o = K.put(new THREE.TorusGeometry(0.75 - Math.abs(i - 2.5) * 0.09, 0.05, 5, 8, 2.1), mat(0xd9d0ba), s * 0.12, y + 0.05, i * 0.45 - 1.2, 0); o.rotation.z = s > 0 ? -0.35 : Math.PI - 1.75; } K.put(new THREE.IcosahedronGeometry(0.36, 1), mat(0xd9d0ba), 0, y + 0.25, 2.1).scale.set(0.75, 0.7, 1.3); }],
    dead_tree: ['dry umbral cold', 5, (K, m, r, o) => deadTree(K, r, 0, 0, 5 + r() * 3, o.land === 'umbral' ? 0x1c1922 : 0x6a5a48)],
    lantern: ['umbral', 4, (K, m) => { const y = K.H(0, 0); K.box(0x1c1922, 0, y - 0.3, 0, 0.16, 2.9, 0.16); K.box(0x1c1922, 0.35, y + 2.45, 0, 0.8, 0.1, 0.1); K.put(new THREE.OctahedronGeometry(0.2, 0), lit(0xb49af0), 0.65, y + 2.1, 0, 0, false); }],
};
const STOP = {
    broken_cart: ['green dry', 10, (K, m, r, o) => { cart(K, 0, 0, o.road + 1.57, true); const [x, z] = at(o.road, 2.6); people(m, r, [{ name: 'Wagoner', role: 'villager', archetype: 'peasant', x, z, facing: o.road + Math.PI, lines: ['Axle first, then the wheel. In that order, for my sins.', 'She will roll again. Thank you, traveller. Mind the ruts.'],
        favour: { need: ['wood', 2], ask: 'A wheel off and not a stick of sound timber on me. You would not have two lengths of wood to spare?', yes: 'Give him two lengths of wood', no: 'I have no wood with me', thanks: 'That will do it, and more. Take this: it was going to market, and you have better manners than the market.', give: ['health_potion', 1] } }], o.key); }],
    hunter: ['green cold', 10, (K, m, r, o) => { const [tx, tz] = at(o.road + Math.PI, 3.4); K.tent(tx, tz, o.road, C.canvas2); flicker(m, K.fire(0, 0)); m.stations.push({ mode: 'campfire', pos: V(1.2, K.H(1.2, 0), 0) }); const [lx, lz] = at(o.road + 1.57, 2.1); K.log(lx, lz, o.road); for (const s of [-1, 1]) K.box(C.wood, tx * 0.2 + 3.3, K.H(3.3, s), s * 0.8, 0.1, 1.7, 0.1); const y = K.H(3.3, 0); K.box(C.canvas2, tx * 0.2 + 3.3, y + 0.5, 0, 0.05, 1.0, 1.3);
        people(m, r, [{ name: 'Hunter', role: 'villager', archetype: 'peasant', x: lx, z: lz + 0.8, facing: o.road + 3.6, lines: ['Sit, if you are going to stand there. The fire does not charge.', 'Deer come down at dusk. Walk at them slowly and they let you get closer than you would think.', 'If the birds go up all at once, stop walking.'] }], o.key); }],
    pilgrim: ['green dry cold', 7, (K, m, r, o) => { K.shrine(0, 0, o.road); for (let i = 0; i < 3; i++) K.put(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 6), lit(0xffd890), (i - 1) * 0.3, K.H(0, 1) + 0.08, 0, 0, false); const [x, z] = at(o.road, 1.9); people(m, r, [{ name: 'Pilgrim', role: 'villager', x, z, facing: o.road + Math.PI, lines: ['I am walking until I stop being angry. It has been two hundred miles. It is a good road.', 'One candle for the ones ahead, one for the ones behind. The third is for whoever asks.'] }], o.key); }],
    shepherd: ['green cold', 18, (K, m, r, o) => { beasts(m, r, r() < 0.75 ? 'sheep' : 'goat', [0, 1, 2, 3, 4].map(i => { const [x, z] = at(i * 1.3, 4 + r() * 5); return { x, z, pen: { x: 0, z: 0, r: 14 } }; })); const [x, z] = at(o.road, 6); rock(K, r, 0, 0, 0.9, '#7d776e', 0.5); people(m, r, [{ name: 'Shepherd', role: 'farmer', x, z, facing: o.road, wander: 4, lines: ['Count them for me, would you? I get to four and one of them moves.', 'Wolves keep to the woods by day. By day.'] }], o.key); }],
    tinker: ['green dry cold', 10, (K, m, r, o) => { cart(K, 0, 0, o.road + 1.3, false); const [x, z] = at(o.road, 2.5); K.crate(x + 1.4, z, 0.4, 0.7); K.crate(x - 1.5, z, 1.1, 0.55); people(m, r, [{ name: 'Tinker', role: 'merchant', archetype: 'trader', x, z, facing: o.road, greeting: 'Pots, pins, rope, a thing I cannot name. Look as long as you like; looking is how it starts.' }], o.key); }],
    patrol: ['green dry cold', 7, (K, m, r, o) => { const y = K.H(0, 0); K.box(C.darkWood, 0, y - 0.2, 0, 0.1, 3.4, 0.1); K.box(C.red, 0, y + 2.1, 0.45, 0.04, 0.9, 0.85); const P = [at(o.road + 0.6, 2.2), at(o.road - 0.6, 2.2)]; people(m, r, P.map(([x, z], i) => ({ name: 'Road-Guard', role: 'guard', x, z, facing: o.road + (i ? 0.5 : -0.5), lines: i ? ['Keep to the road after dark. The road is ours. The rest is a matter of opinion.'] : ['Quiet, today. I do not like saying it aloud.', 'There are camps in the hills. They watch for people who walk alone.'] })), o.key); }],
    camp_note: ['green dry cold umbral', 9, (K, m, r, o) => { K.tent(...at(o.road + Math.PI, 2.6), o.road + 0.3, o.land === 'umbral' ? 0x3a3448 : C.canvas); for (let i = 0; i < 7; i++) { const [x, z] = at(i * 0.9, 0.7); rock(K, r, x, z, 0.2, '#5b564e', 0); } K.log(...at(o.road + 1.4, 1.8), o.road); const [x, z] = at(o.road, 1.3); sign(m, K, x, z, `A cold fire, a tent someone meant to come back to. ${pick(r, NOTES)}`); }],
    old_well: ['green dry', 7, (K, m, r, o) => { const y = K.H(0, 0); K.put(new THREE.CylinderGeometry(1.05, 1.15, 0.95, 14, 1, true), mat(C.stone, { side: THREE.DoubleSide }), 0, y + 0.4, 0); K.put(new THREE.CircleGeometry(1.0, 14).rotateX(-Math.PI / 2), mat(0x10181c), 0, y + 0.25, 0, 0, false); for (const s of [-1, 1]) K.box(C.wood, s * 1.0, y, 0, 0.12, 2.3, 0.12); K.prism(C.thatch, 0, y + 2.25, 0, 1.8, 2.8, 0.7, Math.PI / 2); K.post(0, 0, 1.2, y - 1, y + 1.1); m.gatherSpots.push({ type: 'well', x: 1.5, z: 0 }); }],
    ghost_lights: ['umbral', 9, (K, m, r) => { const L = []; for (let i = 0; i < 6; i++) { const [x, z] = at(i * 1.05, 2 + r() * 2.5), o = K.put(new THREE.OctahedronGeometry(0.09, 0), lit(0xc9b4ff), x, K.H(x, z) + 1, z, 0, false); o.userData.dynamic = true; L.push([o, x, z, r() * 6]); } cairn(K, r, 0, 0, 7, 0x3a3644); sign(m, K, 0, 1.3, 'Seven black stones, and lights that keep a polite distance. They turn when you turn.'); m.update = t => { for (const [o, x, z, p] of L) o.position.set(x + Math.sin(t * 0.5 + p) * 0.7, K.H(x, z) + 1 + Math.sin(t * 0.9 + p) * 0.35, z + Math.cos(t * 0.4 + p) * 0.7); }; }],
    exile: ['umbral', 9, (K, m, r, o) => { K.tent(...at(o.road + Math.PI, 3), o.road, 0x3a3448); const f = K.fire(0, 0); f.material = lit(0x9a86e8); flicker(m, f); m.stations.push({ mode: 'campfire', pos: V(1.2, K.H(1.2, 0), 0) }); const [x, z] = at(o.road + 1.57, 1.9); people(m, r, [{ name: 'Exile', role: 'villager', x, z, facing: o.road + 3.4, lines: ['The fire burns violet here. It still boils water. You learn to ask for less.', 'You smell of sunlight. Do not worry, it fades.', 'If something in the dark knows your name, that is only manners. Do not answer.'] }], o.key); }],
};
const MARK = {
    great_tree: ['green', 16, (K, m, r) => greatTree(K, r, 0, 0, 24 + r() * 6, [0x5d8a3c, 0x6b9a45, 0x4f7a34], 0x5a432e)],
    leaning_tower: ['green dry cold umbral', 12, (K, m, r, o) => { const c = o.land === 'umbral' ? 0x35313f : C.stone, y = K.H(0, 0), n = 7; for (let i = 0; i < n; i++) { const h = 2.3, t = K.put(new THREE.CylinderGeometry(3.0 - i * 0.12, 3.12 - i * 0.12, h, 12, 1, i === n - 1, i === n - 1 ? 0.5 : 0, i === n - 1 ? 4.2 : 6.284), mat(c, { side: THREE.DoubleSide }), i * 0.16, y + h * (i + 0.42), 0); t.rotation.z = -0.07; } K.post(0, 0, 3.2, y - 2, y + 15); for (let i = 0; i < 5; i++) { const [x, z] = at(i * 1.2 + r(), 4.5 + r() * 3); rock(K, r, x, z, 0.6 + r() * 0.7, o.land === 'umbral' ? '#3a3644' : '#857f75', 0.3); } sign(m, K, ...at(o.road ?? 0, 4.2), 'A watchtower from some older map. The stair ends at the third turn. Someone has kept the doorstep swept.'); }],
    arch: ['dry cold umbral', 14, (K, m, r, o) => { const t = o.land === 'umbral' ? '#35313f' : o.land === 'dry' ? '#a0714c' : '#7f7a72'; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const g = K.put(rockGeometry(r, { s: 2.5 - i * 0.18, tone: t, moss: 0, squash: 1.1 }), ROCK(), s * (5.6 - i * i * 0.28), K.H(s * 5.6, 0) + i * 2.4 - 0.6, 0, r() * 6); void g; } const top = K.put(rockGeometry(r, { s: 2.6, tone: t, moss: 0, squash: 0.55 }), ROCK(), 0, (K.H(5.6, 0) + K.H(-5.6, 0)) / 2 + 11.2, 0); top.scale.x = 1.7; for (const s of [-1, 1]) K.post(s * 5.4, 0, 2.3, K.H(s * 5.4, 0) - 2, K.H(s * 5.4, 0) + 12); }],
    stone_giant: ['green dry cold umbral', 12, (K, m, r, o) => { const c = o.land === 'umbral' ? 0x3a3644 : 0x807a70, d = o.land === 'umbral' ? 0x2b2833 : 0x67625a, y = K.H(0, 0) - 1.4, f = o.road ?? 0;
        const G = new THREE.Group(); G.position.set(0, y, 0); G.rotation.set(-0.05, f, 0.09, 'YXZ'); K.g.add(G);
        const b = (top, bot, h, sz, x, yy, z, rx = 0, rz = 0, col = c) => { const o2 = new THREE.Mesh(new THREE.CylinderGeometry(top, bot, h, 6).rotateY(Math.PI / 6), mat(col)); o2.scale.z = sz; o2.position.set(x, yy, z); o2.rotation.set(rx, 0, rz); o2.castShadow = o2.receiveShadow = true; G.add(o2); };
        b(2.5, 1.75, 4.2, 0.6, 0, 3.0, 0); b(1.75, 2.45, 0.9, 0.62, 0, 5.5, 0); b(1.9, 1.95, 0.5, 0.72, 0, 1.9, 0, 0, 0, d);   /* chest, shoulders, belt */
        b(0.8, 1.05, 0.6, 0.9, 0, 6.0, 0.1); b(1.08, 0.78, 2.1, 1.0, 0, 7.2, 0.3, 0.14); b(1.17, 1.17, 0.3, 1.05, 0, 7.75, 0.4, 0.14, 0, d); b(0.2, 0.32, 0.75, 1, 0, 7.15, 1.2, -0.2); b(0.85, 1.12, 0.4, 1, 0, 8.4, 0.15, 0.14, 0, d);   /* neck, long face, brow, nose, a band on the head */
        b(0.62, 0.5, 2.7, 1, 2.5, 4.0, 0.15, 0, 0.12); b(0.48, 0.42, 2.4, 1, 2.0, 2.4, 1.3, -1.15, 0.2); b(0.62, 0.7, 0.9, 1, -2.3, 5.0, 0, 0, -0.35);   /* one arm across him; the other gone at the shoulder */
        K.post(0, 0, 2.3, y, y + 8.4); for (const [x, z, q] of [[-3.4, 1.2, 0.9], [-2.7, 2.6, 0.5], [2.9, -2.0, 0.6]]) rock(K, r, x, z, q, o.land === 'umbral' ? '#3a3644' : '#7d776e', 0.4); sign(m, K, ...at(f, 3.4), 'A stone figure, sunk to the waist. One arm is gone. The face has worn down to patience.'); }],
};
const WILDS = {   // off the roads: found, not passed
    hollow_ring: ['green cold umbral', 12, (K, m, r) => { for (let i = 0; i < 9; i++) { const [x, z] = at(i * 0.698, 5); K.stone(x, z, 1.2 + r() * 1.3, i * 0.698); } sign(m, K, 0, 0, 'Nine stones, and no birdsong inside them. Outside them, again, birdsong.'); }],
    forgotten_chest: ['green dry cold umbral', 10, (K, m, r, o) => { K.ruinWall(-4, -3, 3, -3, 2.2); K.ruinWall(-4, -3, -4, 3, 1.7); const pos = K.chest(-2.4, -1.6, 0.6); m.stations.push({ mode: 'chest', key: `wilds_${o.key}`, title: 'A forgotten chest', pos, seed: [[pick(r, ['health_potion', 'mana_potion', 'antidote']), 1 + Math.floor(r() * 2)], [pick(r, ['silver_ring', 'wool_scarf', 'leather_gloves', 'rabbit_foot']), 1]] }); }],
    big_bones: ['dry cold umbral', 14, (K, m, r) => { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const o = K.put(new THREE.TorusGeometry(2.7 - Math.abs(i - 3) * 0.33, 0.17, 6, 10, 1.9), mat(0xcfc6ae), s * 0.3, K.H(0, i * 1.5 - 4.5) - 0.2, i * 1.5 - 4.5); o.rotation.z = s > 0 ? -0.2 : Math.PI - 1.7; } const h = K.put(new THREE.IcosahedronGeometry(1.2, 1), mat(0xd6cdb6), 0, K.H(0, 7.5) + 0.7, 7.5); h.scale.set(0.8, 0.75, 1.5); }],
    fallen_tree: ['green cold', 9, (K, m, r) => { const y = K.H(0, 0); const t = K.put(new THREE.CylinderGeometry(0.55, 0.9, 10, 10), mat(0x5a432e), 0, y + 0.6, 0, r() * 3); t.rotation.order = 'YXZ'; t.rotation.z = Math.PI / 2; const c = Math.cos(t.rotation.y), s = Math.sin(t.rotation.y); K.wallSeg(-c * 4.8, s * 4.8, c * 4.8, -s * 4.8, y - 1, y + 1.3, 0.7); beasts(m, r, 'squirrel', [{ x: 2, z: 2 }, { x: -2, z: 2.5 }]); }],
    hermit_garden: ['green', 11, (K, m, r) => { K.crops(0, 0, 5, 5, 0, 'cabbage'); K.fence([[-3.4, -3.4], [3.4, -3.4], [3.4, 3.4], [-3.4, 3.4]], 2); K.scarecrow(0, -2.6, 0); sign(m, K, 0, 4.2, 'A tended garden, miles from any door. The gate has a note: "Take one. Leave the snails."'); m.gatherSpots.push({ type: 'garden', x: 1.2, z: 2.2 }); }],
    herd: ['green cold dry umbral', 22, (K, m, r, o) => { beasts(m, r, { green: 'elk', cold: 'goat', dry: 'llama', umbral: 'dark_deer_doe' }[o.land], [0, 1, 2, 3, 4].map(i => { const [x, z] = at(i * 1.26, 3 + r() * 7); return { x, z }; })); }],
    lone_rock: ['dry cold umbral green', 9, (K, m, r, o) => { const t = o.land === 'umbral' ? '#35313f' : o.land === 'dry' ? '#a0714c' : '#7a756c'; rock(K, r, 0, 0, 4.2, t, o.land === 'green' ? 0.5 : 0); rock(K, r, 4.2, 1.6, 1.5, t, 0.2); cairn(K, r, -4.4, 1.2, 4); }],
};
WILDS.lone_grave = SMALL.lone_grave; WILDS.spring = SMALL.spring; WILDS.dead_tree = SMALL.dead_tree;

/** Lay both planes' scenes. roads: curves [[x, z]…]; existing: stamps already there; avoid(x, z, m); landAt(x, z) → biome id; size: half the world. */
export function livingStamps({ H, prepStamp, roads, existing, avoid, roadNear, riverDist, landAt, WATER = -2, half = 5400, plane = 'e', wilds = 90, omit = [], off0 = 7.5, first = 90 })   /* (omit: scenes that make no sense here; off0: how far off the path a small one stands) */ {
    const out = [], B = 128, grid = new Map(), mine = new Map(), key = (i, j) => i * 4096 + j;
    const put = (x, z, r) => { const k = key(Math.floor(x / B), Math.floor(z / B)); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push([x, z, r]); };
    const free = (x, z, r, gap) => { const R = Math.ceil((gap + 90) / B), i = Math.floor(x / B), j = Math.floor(z / B); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (const [px, pz, pr] of grid.get(key(i + a, j + b)) ?? []) if (Math.hypot(px - x, pz - z) < pr + r + gap) return false; return true; };
    for (const st of existing) if (st.overlay) put(st.cx, st.cz, Math.max(st.ha, st.hb));
    const level = (x, z, r, max) => { const h = H(x, z); if (h < WATER + 1.2) return false; for (let a = 0; a < 6; a++) { const v = H(x + Math.cos(a * 1.047) * r, z + Math.sin(a * 1.047) * r); if (v < WATER + 0.7 || Math.abs(v - h) > max) return false; } return true; };
    const last = [];   // the last few kinds laid: never the same thing twice in a row
    function lay(table, x, z, road, seed, gap = 30) {
        const land = kindOf(landAt(x, z)), names = Object.keys(table).filter(n => table[n][0].split(' ').includes(land) && !last.includes(n) && !omit.includes(n)); if (!names.length) return false;
        const n = names[Math.floor(hash(seed * 1.7, x * 0.13) * names.length)], [, r, build] = table[n];
        if (!free(x, z, r, gap) || !level(x, z, r * 0.7, 0.5 + r * 0.24)) return false;
        const id = `live_${plane}_${n}_${Math.round(x)}_${Math.round(z)}`, rng0 = Math.floor(hash(x, z) * 1e6), R = r + 3;
        put(x, z, r); { const k = key(Math.floor(x / B), Math.floor(z / B)); let l = mine.get(k); if (!l) mine.set(k, l = []); l.push([x, z, r]); } last.push(n); if (last.length > 5) last.shift();
        out.push(prepStamp({ id, overlay: true, silent: true, heightAt: (lx, lz) => H(lx + x, lz + z), ox: x, oy: 0, oz: z, rect: [-R, -R, R, R], wake: 130, round: 2.2, wobble: 0.05,
            make: () => { const map = overlayMap(id, '', x, z, H), rng = mulberry32(rng0); try { build(kit(map), map, rng, { road: road ?? rng() * 6.28, key: `${plane}${Math.round(x)}_${Math.round(z)}`, land }); } catch (e) { console.warn('[living roads]', id, e); } return map; } }));
        return true;
    }
    roads.forEach((c, ri) => {
        let s = 0, next = first + hash(ri, 3.3) * 60, slot = Math.floor(hash(ri, 7.1) * 3), mark = 500;
        for (let i = 1; i < c.length - 1; i++) {
            s += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
            if (s < next) continue;
            const dx = c[i + 1][0] - c[i - 1][0], dz = c[i + 1][1] - c[i - 1][1], L = Math.hypot(dx, dz) || 1, sd = hash(i, ri) < 0.5 ? 1 : -1, stop = slot % 3 === 2; let ok = false;
            for (const sg of [sd, -sd]) { const nx = -dz / L * sg, nz = dx / L * sg, tab = stop ? STOP : SMALL, off = stop ? 13 : off0 + hash(ri, i) * 3, x = c[i][0] + nx * off, z = c[i][1] + nz * off;
                if (!avoid(x, z, 35) && roadNear(x, z) > off * 0.7 && riverDist(x, z) > 18 && lay(tab, x, z, Math.atan2(-nx, -nz), s + ri, 28)) { ok = true; break; } }
            next = s + (ok ? 125 + hash(i * 3.1, ri) * 60 : 24); if (ok) slot++;
            if (s > mark) for (const sg of [sd, -sd]) for (const off of [75, 105, 140]) { const x = c[i][0] - dz / L * sg * off, z = c[i][1] + dx / L * sg * off;
                if (s > mark && !avoid(x, z, 90) && roadNear(x, z) > 45 && H(x, z) > H(c[i][0], c[i][1]) - 3 && lay(MARK, x, z, Math.atan2(c[i][0] - x, c[i][1] - z), s * 1.3, 25)) mark = s + 850; }
        }
    });
    let n = 0; const G = 380;   // the land between the roads
    for (let k = 0; k < 900 && n < wilds; k++) {
        const u = (k * 0.7548777) % 1, v = (k * 0.5698403) % 1, x = (u * 2 - 1) * half, z = (v * 2 - 1) * half;
        const rn = roadNear(x, z); if (rn < 110 || rn > 1500 || avoid(x, z, 90) || H(x, z) > 150 || riverDist(x, z) < 25) continue;
        if (free(x, z, 12, G * 0.5) && lay(k % 9 === 4 ? MARK : WILDS, x, z, null, k, 60)) n++;
    }
    out.near = (x, z) => { const i = Math.floor(x / B), j = Math.floor(z / B); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const c of mine.get(key(i + a, j + b)) ?? []) if (Math.hypot(c[0] - x, c[1] - z) < c[2] + 1.5) return true; return false; };   /* no tree through a camp */
    return out;
}
