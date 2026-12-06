// The last of amo's ENEMY_TYPES given a 3D body (2026-12-05, autonomous run 2 — TODO §5 "~70 creature types still without
// a body"). Same contract as bodies2.js: { root, parts }, parts.kind choosing how beast.js animates it (brute · legs ·
// drift · hover), parts.eyes glowing brighter on the wind-up. The human-shaped ones stand on the v2 body (humanRig.js:
// shaped through the Male layer in the Sculptor); the odd shapes are built in code and shaped through their own
// mob_<type> layer (the Sculptor wraps them, as every mob).
//   skeleton_archer · scout · mirror_shade · rift_walker · soul_eater — men, or what was men
//   wisp · will_o_wisp · resonance_wisp · blizzard_sprite · shadow_sprite — lights that drift and sting
//   treant · vine_horror · bog_lurker · crystal_golem · void_spawn — brutes
//   runic_turret — a warded pillar that looses bolts; void_crawler — a scuttling thing of the Void
//   mushroom_walker · amanita_walker — mushrooms on legs
import * as THREE from 'three';
import { settings } from '../../engine/settings.js';
import { humanV2 } from './humanRig.js';

const flat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.8, ...o });
const glow = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });

export const NAMES3 = { skeleton_archer: 'Skeleton Archer', scout: 'Brigand Scout', mirror_shade: 'Mirror-Shade', rift_walker: 'Rift-Walker',
    soul_eater: 'Soul-Eater', wisp: 'Wisp', will_o_wisp: "Will-o'-Wisp", resonance_wisp: 'Resonance Wisp', blizzard_sprite: 'Blizzard Sprite',
    shadow_sprite: 'Shadow Sprite', treant: 'Treant', vine_horror: 'Vine Horror', bog_lurker: 'Bog Lurker', crystal_golem: 'Crystal Golem',
    void_spawn: 'Void-Spawn', runic_turret: 'Runic Turret', void_crawler: 'Void Crawler', mushroom_walker: 'Mushroom Walker', amanita_walker: 'Amanita Walker' };
// the nameplate's height for each
export const PLATE3 = { skeleton_archer: 2.3, scout: 2.2, mirror_shade: 2.4, rift_walker: 2.9, soul_eater: 2.6, wisp: 2.0, will_o_wisp: 2.0, resonance_wisp: 1.8,
    blizzard_sprite: 2.2, shadow_sprite: 2.1, treant: 4.0, vine_horror: 2.8, bog_lurker: 2.6, crystal_golem: 3.0, void_spawn: 2.4, runic_turret: 2.8,
    void_crawler: 1.1, mushroom_walker: 1.3, amanita_walker: 1.5 };
// what each looses from range (beast.js: a bolt that flies at you, the blow landing when it arrives) — colour, size
export const BOLTS = { skeleton_archer: { color: 0xd8c8a0, len: 0.7, w: 0.03, arrow: true }, runic_turret: { color: 0x6ab0ff, len: 0.4, w: 0.12 },
    blizzard_sprite: { color: 0xc8f0ff, len: 0.35, w: 0.14 }, shadow_sprite: { color: 0x9a4aff, len: 0.3, w: 0.1 } };

export function body3(type) {
    if (!NAMES3[type]) return null;
    const root = new THREE.Group(), parts = {};
    const add = (geo, m, x = 0, y = 0, z = 0, parent = root) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
    const v2 = settings.charModels === 'new';
    // a man's rig with a v2 body (classic models: the same rig dressed in boxes), arms ready to strike
    const man = ({ scale = 1, skin, cloth, tune = null }) => {
        if (v2) { const R = humanV2({ scale, skin, cloth, tune }); root.add(R.root); return R; }
        const R = humanV2Classic(scale, skin, cloth); root.add(R.root); return R;
    };

    if (type === 'skeleton_archer') {   // bones of the old wars, a ragged hood, a bow of black yew; two pale lights in the skull
        const bone = '#d8d0b8', R = man({ scale: 1.0, skin: bone, cloth: '#3a3430' });
        const dark = flat(0x2a2622), bow = flat(0x2a1e16), boneM = flat(0xd8d0b8);
        for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.3 - i * 0.02, 0.022, 0.02), dark, 0, 0.4 - i * 0.065, 0.135, R.spine);   // the gaps between the ribs
        add(new THREE.BoxGeometry(0.03, 0.3, 0.02), boneM, 0, 0.3, 0.14, R.spine);   // the breastbone
        for (const s of [1, -1]) add(new THREE.BoxGeometry(0.04, 0.035, 0.02), dark, s * 0.045, 0.16, 0.105, R.head);   // the sockets
        hoodOn(add, R.head, 0x3a3430);
        R.body.scale.x *= 0.82; R.body.scale.z *= 0.8;   // (bones: narrower than a living man)
        const b = new THREE.Group(); b.position.set(0, -0.28, 0.05); R.arms.R.fore.add(b);   // the bow, held out in the left hand
        add(new THREE.TorusGeometry(0.5, 0.02, 4, 12, Math.PI * 0.9).rotateZ(Math.PI / 2 + 0.15), bow, 0, 0, 0, b).rotation.y = Math.PI / 2;
        add(new THREE.CylinderGeometry(0.004, 0.004, 0.96, 3), flat(0xb8b0a0), 0, 0, -0.02, b);   // its string
        parts.eyes = add(new THREE.BoxGeometry(0.1, 0.02, 0.02), glow(0xbfe8ff), 0, 0.16, 0.11, R.head);
        brute(parts, R);
    } else if (type === 'scout') {   // a brigand of the roads: a green hood and leathers, a short blade, a buckler
        const R = man({ scale: 1.0, skin: '#c89a7a', cloth: '#3a4a2e' });
        const leather = flat(0x5a4230), green = flat(0x3a4a2e, { side: THREE.DoubleSide }), steel = flat(0x9a9a96);
        hoodOn(add, R.head, 0x3a4a2e); void green;
        add(new THREE.CylinderGeometry(0.19, 0.21, 0.36, 9), leather, 0, 0.28, 0, R.spine);   // the jerkin
        add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 9), flat(0x2a2018), 0, 0.06, 0, R.spine);   // its belt
        const blade = add(new THREE.BoxGeometry(0.04, 0.55, 0.08), steel, 0, -0.5, 0.18, R.arms.L.fore); blade.rotation.x = 1.25;
        add(new THREE.BoxGeometry(0.14, 0.03, 0.04), flat(0x2a2018), 0, -0.3, 0.04, R.arms.L.fore);
        add(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 10).rotateZ(Math.PI / 2), leather, -0.06, -0.24, 0, R.arms.R.fore);   // the buckler
        parts.eyes = add(new THREE.BoxGeometry(0.01, 0.01, 0.01), glow(0x000000), 0, 0.15, 0.1, R.head); parts.eyes.visible = false;
        brute(parts, R);
    } else if (type === 'mirror_shade') {   // a figure of dark glass that wears your shape: silver-violet, half there, cracked bright
        const M = new THREE.MeshStandardMaterial({ color: 0x8a8ab8, emissive: 0x4a3a8a, emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.2, transparent: true, opacity: 0.6, flatShading: true, depthWrite: false });
        parts.mat = M;
        const R = man({ scale: 1.05, skin: '#8a8ab8', cloth: '#5a5a8a' });
        R.root.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(() => M) : M; });
        const crack = glow(0xd8c8ff);
        for (const [x, y, r] of [[0.06, 0.35, 0.5], [-0.08, 0.22, -0.7], [0.02, 0.48, 1.4]]) add(new THREE.BoxGeometry(0.012, 0.16, 0.012), crack, x, y, 0.15, R.spine).rotation.z = r;
        parts.eyes = add(new THREE.BoxGeometry(0.1, 0.02, 0.02), glow(0xe8e0ff), 0, 0.15, 0.11, R.head);
        brute(parts, R); parts.kind = 'drift';
    } else if (type === 'rift_walker') {   // something that came through the Rift wearing a man's length: void-dark, seamed with violet light, shards circling it
        const R = man({ scale: 1.25, skin: '#1e1830', cloth: '#120e1c', tune: r => { for (const s of ['L', 'R']) r.arms[s].fore.position.y = -0.36; } });
        const seam = glow(0xb06aff), shard = flat(0x2a2040, { emissive: 0x6a2aaa, emissiveIntensity: 0.8 });
        for (const [x, y, r] of [[0.05, 0.4, 0.3], [-0.07, 0.25, -0.4], [0.0, 0.12, 0.1], [0.09, 0.52, 1.2]]) add(new THREE.BoxGeometry(0.015, 0.22, 0.015), seam, x, y, 0.15, R.spine).rotation.z = r;
        parts.spin = new THREE.Group(); parts.spin.position.y = 0.4; R.spine.add(parts.spin);
        for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, o = add(new THREE.OctahedronGeometry(0.07, 0), shard, Math.cos(a) * 0.5, Math.sin(k * 1.7) * 0.15, Math.sin(a) * 0.5, parts.spin); o.scale.y = 2.2; }
        parts.eyes = add(new THREE.BoxGeometry(0.11, 0.025, 0.02), glow(0xd08aff), 0, 0.16, 0.11, R.head);
        brute(parts, R); parts.spinAlways = true;
    } else if (type === 'soul_eater') {   // a gaunt grey thing, stooped, its arms too long, a jaw that opens on a cold green glow
        const R = man({ scale: 1.15, skin: '#7a8478', cloth: '#2a2e28', tune: r => { r.spine.rotation.x = 0.35; r.head.rotation.x = -0.3; for (const s of ['L', 'R']) r.arms[s].fore.position.y = -0.4; } });
        const maw = glow(0x8aff9a), dark = flat(0x1a1e18);
        add(new THREE.BoxGeometry(0.12, 0.05, 0.03), maw, 0, 0.03, 0.115, R.head);   // the open maw
        for (let i = 0; i < 5; i++) add(new THREE.ConeGeometry(0.03, 0.1, 4), dark, 0, 0.42 - i * 0.07, -0.13, R.spine).rotation.x = -1.2;   // the spine's knuckles
        for (const s of ['L', 'R']) for (let k = -1; k <= 1; k++) { const cl = add(new THREE.ConeGeometry(0.012, 0.16, 4).rotateX(Math.PI).translate(0, -0.08, 0), dark, k * 0.025, -0.42, 0.02, R.arms[s].fore); cl.rotation.x = 0.3; }   // claws
        parts.eyes = add(new THREE.BoxGeometry(0.1, 0.02, 0.02), glow(0x8aff9a), 0, 0.16, 0.11, R.head);
        brute(parts, R);
    } else if (['wisp', 'will_o_wisp', 'resonance_wisp', 'blizzard_sprite', 'shadow_sprite'].includes(type)) {
        // a light that drifts at head height: a bright core in a soft halo, motes circling it, a thin tail of light below
        const C = { wisp: [0xcc4fff, 0xe8b0ff], will_o_wisp: [0x22ffaa, 0xb0ffe0], resonance_wisp: [0xffffaa, 0xffffff], blizzard_sprite: [0xcceeff, 0xffffff], shadow_sprite: [0x6a2a99, 0xc890ff] }[type];
        const k = type === 'resonance_wisp' ? 0.7 : type === 'blizzard_sprite' ? 1.2 : 1;
        const orb = new THREE.Group(); orb.position.y = 1.3; root.add(orb);
        const halo = new THREE.MeshStandardMaterial({ color: C[0], emissive: C[0], emissiveIntensity: 1.2, transparent: true, opacity: 0.35, depthWrite: false, flatShading: true });
        parts.mat = halo;
        add(new THREE.IcosahedronGeometry(0.28 * k, 1), halo, 0, 0, 0, orb);
        parts.eyes = add(new THREE.IcosahedronGeometry(0.12 * k, 1), glow(C[1]), 0, 0, 0, orb);
        add(new THREE.ConeGeometry(0.1 * k, 0.6 * k, 6).rotateX(Math.PI), halo, 0, -0.42 * k, 0, orb);   // the tail of light
        parts.spin = new THREE.Group(); orb.add(parts.spin);
        const mote = glow(C[1]);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(type === 'blizzard_sprite' ? new THREE.OctahedronGeometry(0.05, 0) : new THREE.SphereGeometry(0.03, 4, 3), mote, Math.cos(a) * 0.45 * k, Math.sin(i * 2.1) * 0.15, Math.sin(a) * 0.45 * k, parts.spin); }
        if (type === 'shadow_sprite') for (const s of [1, -1]) { const w = add(new THREE.ConeGeometry(0.12, 0.5, 4), flat(0x2a1440, { emissive: 0x3a1a5a, emissiveIntensity: 0.6 }), s * 0.32, 0.05, -0.05, orb); w.rotation.z = s * 1.9; }   // little dark wings
        parts.kind = 'hover';
    } else if (type === 'treant') {   // an old guardian tree walking: a bark-ridged trunk on two root-legs, branch arms, a crown of leaves, amber eyes
        const bark = flat(0x5e4a36), dark = flat(0x3e3024), leaf = flat(0x4a7a34), leaf2 = flat(0x3a6a2a);
        add(new THREE.CylinderGeometry(0.48, 0.62, 2.0, 8), bark, 0, 1.75, 0);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new THREE.BoxGeometry(0.08, 1.8, 0.12), dark, Math.cos(a) * 0.54, 1.75, Math.sin(a) * 0.54).rotation.y = -a; }   // the bark's ridges
        for (const s of [1, -1]) { const L = add(new THREE.CylinderGeometry(0.22, 0.34, 0.9, 6), bark, s * 0.3, 0.45, 0); L.rotation.z = s * 0.12; add(new THREE.ConeGeometry(0.3, 0.5, 5), dark, s * 0.38, 0.12, 0.18).rotation.x = 1.4; }   // root-legs and feet
        for (const [x, y, z, r, m] of [[0, 3.2, 0, 1.0, leaf], [-0.65, 2.9, 0.2, 0.7, leaf2], [0.7, 3.0, -0.15, 0.75, leaf2], [0.1, 3.7, -0.2, 0.6, leaf]]) add(new THREE.IcosahedronGeometry(r, 0), m, x, y, z);
        for (const s of [1, -1]) {
            const arm = new THREE.Group(); arm.position.set(s * 0.55, 2.45, 0); root.add(arm);
            const a = add(new THREE.CylinderGeometry(0.11, 0.18, 1.4, 6), bark, s * 0.25, -0.6, 0.1, arm); a.rotation.z = s * 0.35;
            for (let f = -1; f <= 1; f++) { const t = add(new THREE.ConeGeometry(0.06, 0.45, 4), dark, s * 0.5 + f * 0.08, -1.35, 0.15 + f * 0.05, arm); t.rotation.x = Math.PI; }   // twig fingers
            add(new THREE.IcosahedronGeometry(0.28, 0), leaf2, s * 0.15, -0.2, -0.1, arm);
            parts[s > 0 ? 'armL' : 'armR'] = arm;
        }
        add(new THREE.BoxGeometry(0.5, 0.08, 0.06), dark, 0, 2.38, 0.5);   // the brow
        parts.eyes = add(new THREE.BoxGeometry(0.36, 0.06, 0.03), glow(0xffc040), 0, 2.28, 0.52);
        parts.kind = 'brute';
    } else if (type === 'vine_horror') {   // a heap of strangling vine, thorned, many lashing tendrils, a sick yellow eye in its heart
        const vine = flat(0x2a5a22), dark = flat(0x1a3a14), thorn = flat(0x8a7a4a);
        for (let i = 0; i < 9; i++) { const a = i * 2.4, t = add(new THREE.TorusGeometry(0.5 - i * 0.03, 0.1, 5, 10), i % 2 ? vine : dark, 0, 0.5 + i * 0.16, 0); t.rotation.set(Math.PI / 2 + Math.sin(a) * 0.5, Math.cos(a) * 0.5, a); }
        for (let i = 0; i < 10; i++) { const a = i * 0.63, th = add(new THREE.ConeGeometry(0.03, 0.18, 4), thorn, Math.cos(a) * 0.55, 0.7 + (i % 4) * 0.3, Math.sin(a) * 0.55); th.rotation.set(Math.sin(a), 0, -Math.cos(a) * 1.4); }
        for (const s of [1, -1]) {
            const arm = new THREE.Group(); arm.position.set(s * 0.45, 1.7, 0.2); root.add(arm);
            let prev = arm;
            for (let k = 0; k < 4; k++) { const seg = new THREE.Group(); seg.position.y = k ? -0.32 : 0; seg.rotation.z = s * 0.15; prev.add(seg); add(new THREE.CylinderGeometry(0.07 - k * 0.012, 0.08 - k * 0.012, 0.34, 5), k % 2 ? dark : vine, 0, -0.16, 0, seg); prev = seg; }
            add(new THREE.ConeGeometry(0.05, 0.25, 4), thorn, 0, -0.42, 0, prev).rotation.x = Math.PI;
            parts[s > 0 ? 'armL' : 'armR'] = arm;
        }
        parts.eyes = add(new THREE.SphereGeometry(0.13, 8, 6), glow(0xe0e040), 0, 1.3, 0.42);
        parts.kind = 'brute';
    } else if (type === 'bog_lurker') {   // a hunched shape of mud and weed that rises from the bog: a broad back, long dripping arms, eyes like marsh-lights
        const mud = flat(0x3a4a2a), weed = flat(0x4a6a2a), dark = flat(0x2a3220);
        const b = add(new THREE.SphereGeometry(0.75, 9, 7), mud, 0, 1.05, -0.05); b.scale.set(1.1, 0.95, 0.9);
        add(new THREE.SphereGeometry(0.34, 8, 6), mud, 0, 1.45, 0.55);   // the head, low and forward
        for (let i = 0; i < 8; i++) { const a = i * 0.8, w = add(new THREE.ConeGeometry(0.06, 0.5, 4), weed, Math.cos(a) * 0.6, 1.4 + Math.sin(i) * 0.2, Math.sin(a) * 0.5 - 0.1); w.rotation.set(Math.PI + Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4); }   // weed hanging off it
        for (const s of [1, -1]) {
            const arm = new THREE.Group(); arm.position.set(s * 0.72, 1.35, 0.25); root.add(arm);
            add(new THREE.CylinderGeometry(0.13, 0.19, 1.2, 6), mud, 0, -0.55, 0, arm);
            add(new THREE.SphereGeometry(0.2, 6, 5), dark, 0, -1.2, 0.05, arm);
            parts[s > 0 ? 'armL' : 'armR'] = arm;
            add(new THREE.CylinderGeometry(0.18, 0.22, 0.6, 6), mud, s * 0.35, 0.3, -0.1);
        }
        parts.eyes = add(new THREE.BoxGeometry(0.32, 0.05, 0.02), glow(0xa8ff6a), 0, 1.52, 0.86);
        parts.kind = 'brute';
    } else if (type === 'crystal_golem') {   // a giant of living crystal: blue-white shards on a dark stone core, glowing from inside
        const stone = flat(0x3a3e4a), cry = new THREE.MeshStandardMaterial({ color: 0x8ad0ff, emissive: 0x2a6aaa, emissiveIntensity: 0.7, flatShading: true, roughness: 0.25, metalness: 0.1 });
        const t = add(new THREE.DodecahedronGeometry(0.7, 0), stone, 0, 1.45, 0); t.scale.set(1.15, 1.0, 0.85);
        add(new THREE.DodecahedronGeometry(0.3, 0), stone, 0, 2.25, 0.15);
        for (let i = 0; i < 9; i++) { const a = i * 0.9, c = add(new THREE.OctahedronGeometry(0.16 + (i % 3) * 0.05, 0), cry, Math.cos(a) * 0.55, 1.6 + Math.sin(i * 1.3) * 0.45, Math.sin(a) * 0.4 - 0.15); c.scale.y = 2.4; c.rotation.set(Math.sin(a) * 0.6, a, Math.cos(a) * 0.6); }
        for (const s of [1, -1]) {
            const arm = new THREE.Group(); arm.position.set(s * 0.85, 1.85, 0); root.add(arm);
            add(new THREE.DodecahedronGeometry(0.34, 0), stone, 0, -0.5, 0, arm);
            const fist = add(new THREE.OctahedronGeometry(0.4, 0), cry, 0, -1.05, 0.08, arm); fist.scale.set(1, 1.3, 1);
            parts[s > 0 ? 'armL' : 'armR'] = arm;
            add(new THREE.CylinderGeometry(0.26, 0.3, 0.8, 6), stone, s * 0.36, 0.4, 0);
        }
        parts.eyes = add(new THREE.BoxGeometry(0.3, 0.05, 0.02), glow(0xbfeaff), 0, 2.3, 0.44);
        parts.kind = 'brute';
    } else if (type === 'void_spawn') {   // a knot of the Void given flesh: a violet-black mass, a ring of eyes, two lashing limbs
        const M = flat(0x2a1a3a, { emissive: 0x2a0a4a, emissiveIntensity: 0.4 }), dark = flat(0x140a1e), eye = glow(0xd08aff);
        const b = add(new THREE.IcosahedronGeometry(0.62, 1), M, 0, 1.05, 0); b.scale.set(1, 1.1, 0.95);
        for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, t = add(new THREE.ConeGeometry(0.12, 0.8, 5), dark, Math.cos(a) * 0.5, 0.3, Math.sin(a) * 0.5); t.rotation.set(Math.sin(a) * 0.8 + Math.PI, 0, -Math.cos(a) * 0.8); }
        for (let k = 0; k < 5; k++) { const a = -0.8 + k * 0.4; add(new THREE.SphereGeometry(0.05, 5, 4), eye, Math.sin(a) * 0.55, 1.25 + Math.cos(k * 2) * 0.08, Math.cos(a) * 0.55); }
        for (const s of [1, -1]) {
            const arm = new THREE.Group(); arm.position.set(s * 0.58, 1.3, 0.1); root.add(arm);
            add(new THREE.CylinderGeometry(0.07, 0.14, 1.1, 6), M, 0, -0.5, 0.05, arm);
            add(new THREE.ConeGeometry(0.09, 0.4, 5), dark, 0, -1.2, 0.08, arm).rotation.x = Math.PI;
            parts[s > 0 ? 'armL' : 'armR'] = arm;
        }
        parts.eyes = add(new THREE.SphereGeometry(0.13, 8, 6), eye, 0, 1.3, 0.56);
        parts.kind = 'brute';
    } else if (type === 'runic_turret') {   // an old ward of the Keepers: a carved pillar, a runed ring turning round a blue stone that looses bolts
        const stone = flat(0x6a6a72), dark = flat(0x44444c), rune = glow(0x6ab0ff);
        add(new THREE.CylinderGeometry(0.55, 0.7, 0.35, 8), dark, 0, 0.17, 0);
        add(new THREE.CylinderGeometry(0.32, 0.42, 1.5, 8), stone, 0, 1.05, 0);
        for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.06, 0.25, 0.02), rune, Math.sin(i * Math.PI / 2) * 0.37, 0.9 + (i % 2) * 0.3, Math.cos(i * Math.PI / 2) * 0.37).rotation.y = i * Math.PI / 2;
        parts.spin = new THREE.Group(); parts.spin.position.y = 2.15; root.add(parts.spin);
        add(new THREE.TorusGeometry(0.5, 0.05, 5, 16).rotateX(Math.PI / 2), dark, 0, 0, 0, parts.spin);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new THREE.BoxGeometry(0.09, 0.09, 0.02), rune, Math.cos(a) * 0.5, 0.06, Math.sin(a) * 0.5, parts.spin).rotation.y = -a; }
        parts.eyes = add(new THREE.OctahedronGeometry(0.2, 0), glow(0x9ad0ff), 0, 2.15, 0);
        parts.kind = 'hover'; parts.fixed = true;
    } else if (type === 'void_crawler') {   // a low violet-black crawler of the Void, six legs, a split maw, eyes in a row
        const M = flat(0x2a1a3a, { emissive: 0x200a3a, emissiveIntensity: 0.4 }), dark = flat(0x140a1e);
        const b = add(new THREE.SphereGeometry(0.32, 8, 6), M, 0, 0.38, -0.1); b.scale.set(1, 0.6, 1.5);
        add(new THREE.SphereGeometry(0.18, 7, 5), M, 0, 0.38, 0.38).scale.set(1.1, 0.75, 1);
        for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(0.04, 0.16, 4), dark, 0, 0.58 - Math.abs(i - 1.5) * 0.02, 0.2 - i * 0.15).rotation.x = -0.5;
        parts.legs = [];
        for (let i = 0; i < 6; i++) {
            const s = i % 2 ? 1 : -1, row = Math.floor(i / 2), leg = new THREE.Group(); leg.position.set(s * 0.22, 0.38, 0.22 - row * 0.24); root.add(leg);
            const up = add(new THREE.CylinderGeometry(0.025, 0.035, 0.36, 4), M, s * 0.14, 0.08, 0, leg); up.rotation.z = -s * 1.1;
            const dn = add(new THREE.CylinderGeometry(0.015, 0.025, 0.42, 4), dark, s * 0.34, -0.18, 0, leg); dn.rotation.z = s * 0.3;
            leg.rotation.y = s * (row - 1) * -0.4; parts.legs.push(leg);
        }
        parts.eyes = add(new THREE.BoxGeometry(0.2, 0.03, 0.02), glow(0xd08aff), 0, 0.44, 0.55);
        parts.kind = 'legs';
    } else if (type === 'mushroom_walker' || type === 'amanita_walker') {   // a mushroom on two stubby legs: a broad cap (the amanita red, white-spotted), a pale stem with two little eyes, spores puffing
        const red = type === 'amanita_walker', capM = flat(red ? 0xc83a2a : 0x9a7a52), stem = flat(0xe8e0cc), gill = flat(0xc8bca0), spot = flat(0xf4f0e8), k = red ? 1.15 : 1;
        add(new THREE.CylinderGeometry(0.2 * k, 0.26 * k, 0.55 * k, 8), stem, 0, 0.5 * k, 0);
        const cap = add(new THREE.SphereGeometry(0.5 * k, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), capM, 0, 0.75 * k, 0); cap.scale.y = 0.65;
        add(new THREE.CylinderGeometry(0.5 * k, 0.5 * k, 0.03, 10), gill, 0, 0.75 * k, 0);
        if (red) for (let i = 0; i < 8; i++) { const a = i * 0.8, r = 0.18 + (i % 3) * 0.1; add(new THREE.SphereGeometry(0.05, 5, 4), spot, Math.cos(a) * r * k, (0.75 + 0.32 * Math.sqrt(1 - (r / 0.5) ** 2) * 0.65 * 1.4) * k, Math.sin(a) * r * k); }
        else for (let i = 0; i < 5; i++) { const a = i * 1.3; add(new THREE.SphereGeometry(0.06, 5, 4), flat(0x7a5a3a), Math.cos(a) * 0.25, 0.92, Math.sin(a) * 0.25); }
        for (const s of [1, -1]) add(new THREE.CylinderGeometry(0.07 * k, 0.09 * k, 0.25 * k, 6), stem, s * 0.12 * k, 0.12 * k, 0);
        for (const s of [1, -1]) {   // little arms
            const arm = new THREE.Group(); arm.position.set(s * 0.24 * k, 0.55 * k, 0); root.add(arm);
            add(new THREE.CylinderGeometry(0.035, 0.045, 0.28 * k, 5), stem, 0, -0.13 * k, 0, arm);
            parts[s > 0 ? 'armL' : 'armR'] = arm;
        }
        parts.eyes = add(new THREE.BoxGeometry(0.16 * k, 0.04, 0.02), glow(red ? 0xffe060 : 0x2a1a10), 0, 0.6 * k, 0.24 * k);
        parts.kind = 'brute';
    }
    return { root, parts };
}

// a cloth hood over the head, open at the face, falling to the shoulders behind (a cone of cloth under a rounded crown)
function hoodOn(add, head, color) {
    const M = flat(color, { side: THREE.DoubleSide });
    const crown = add(new THREE.SphereGeometry(0.15, 10, 7, Math.PI / 2 + 0.9, Math.PI * 2 - 1.8, 0, Math.PI * 0.55), M, 0, 0.15, -0.015, head); crown.scale.set(1.06, 1.06, 1.12);
    const fall = add(new THREE.CylinderGeometry(0.158, 0.19, 0.17, 10, 1, true, Math.PI / 2 + 0.9, Math.PI * 2 - 1.8), M, 0, 0.065, -0.025, head); fall.scale.z = 1.12;   // down round the neck and the back of the head
    return crown;
}

// the arms beast.js raises and brings down; the v2 legs walk (parts.walk)
function brute(parts, R) { parts.armL = R.arms.L.upper; parts.armR = R.arms.R.upper; parts.walk = R; parts.kind = 'brute'; }

// Classic models (Options › Character models: Classic): the same rig dressed in boxes and cylinders, coloured as the v2 one
function humanV2Classic(scale, skin, cloth) {
    const rig = { root: new THREE.Group() };
    const body = new THREE.Group(); body.scale.setScalar(scale); rig.root.add(body);
    const S = flat(new THREE.Color(skin)), C = flat(new THREE.Color(cloth));
    const hips = new THREE.Group(); hips.position.y = 0.97; body.add(hips);
    const legs = {};
    for (const [side, x] of [['L', 0.11], ['R', -0.11]]) {
        const thigh = new THREE.Group(); thigh.position.set(x, -0.03, 0); hips.add(thigh);
        thigh.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.46, 6).translate(0, -0.23, 0), C), { castShadow: true }));
        const shin = new THREE.Group(); shin.position.y = -0.46; thigh.add(shin);
        shin.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.48, 6).translate(0, -0.24, 0), S), { castShadow: true }));
        legs[side] = { thigh, shin };
    }
    const spine = new THREE.Group(); spine.position.y = 0.07; hips.add(spine);
    spine.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.55, 8).translate(0, 0.28, 0), C), { castShadow: true }));
    const head = new THREE.Group(); head.position.y = 0.62; spine.add(head);
    head.add(Object.assign(new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6).translate(0, 0.14, 0), S), { castShadow: true }));
    const arms = {};
    for (const [side, x] of [['L', 0.22], ['R', -0.22]]) {
        const upper = new THREE.Group(); upper.position.set(x, 0.5, 0); spine.add(upper);
        upper.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.31, 6).translate(0, -0.15, 0), S), { castShadow: true }));
        const fore = new THREE.Group(); fore.position.y = -0.31; upper.add(fore);
        fore.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.3, 6).translate(0, -0.15, 0), S), { castShadow: true }));
        arms[side] = { upper, fore };
    }
    return Object.assign(rig, { body, hips, spine, head, arms, legs });
}
