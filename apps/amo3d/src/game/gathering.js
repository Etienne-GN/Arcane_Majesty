// Gathering — amo's gathering.js: node types, tools, weighted yields with rare bonuses, regrow
// times. Each spot the map provides (map.gatherSpots: { type, x, z }) gets a small code-built model;
// near one, G / Enter / gamepad A / tapping the prompt harvests it into the satchel (rollHarvest),
// it thins out, and grows back after its regrowMs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gathering as G, items as itemRules } from '@rules';
import { flat } from '../engine/lib.js';
import { LITE } from '../engine/lib.js';
import { tradeGain, tradeRules as TR } from './trades.js';
import { createMoment, GRADE_SCORE } from './moment.js';

const { NODE_TYPES, resolveNode, rollHarvest } = G;
const { ITEMS } = itemRules;
const REACH = 1.8;

// Node materials, one per colour or kind, shared by every node (the fishing ripples keep their own: they fade apart).
const NODE_MAT = {}, nm = c => (NODE_MAT[c] ??= flat(c));
const once = make => { let m; return () => (m ??= make()); };
const SHINY = {
    ore: once(() => new THREE.MeshStandardMaterial({ color: 0xc8d4ff, metalness: 0.8, roughness: 0.3, flatShading: true })),
    silver: once(() => new THREE.MeshStandardMaterial({ color: 0xe8ecf4, metalness: 0.9, roughness: 0.25, flatShading: true })),
    gems: once(() => new THREE.MeshStandardMaterial({ color: 0xc8303a, emissive: 0x6a0a14, emissiveIntensity: 0.6, flatShading: true })),
    crystal: once(() => new THREE.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x6ac8ff, emissiveIntensity: 0.8, flatShading: true })),
    web: once(() => new THREE.MeshBasicMaterial({ color: 0xe8e8f0, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })),
};
// A node's still parts as one mesh (one more a shiny material): a herb was ten draws, each again in the shadows — in the
// glade ~40 nodes were 400 of the frame's ~1,000 draws (2026-12-26, measured on an S25 Ultra).
let nodeMat = null;
function mergeNode(g) {
    const by = new Map();
    for (const o of g.children) {
        const m = o.material; if (m.transparent) continue;
        const plain = !m.metalness && !(m.emissive?.getHex()) || m === NODE_MAT[m.color.getHex()], key = plain ? 'plain' : m;
        (by.get(key) ?? by.set(key, []).get(key)).push(o);
    }
    for (const [key, list] of by) {
        if (list.length < 2 && key !== 'plain') continue;
        const geos = list.map(o => {
            o.updateMatrix(); const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); q.deleteAttribute('uv');
            if (key === 'plain') { const n = q.attributes.position.count, c = o.material.color, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set([c.r, c.g, c.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
            return q;
        });
        const m = new THREE.Mesh(mergeGeometries(geos), key === 'plain' ? (nodeMat ??= flat(0xffffff, { vertexColors: true })) : key);
        m.userData.shades = true;
        for (const o of list) { g.remove(o); o.geometry.dispose(); }
        g.add(m);
    }
    return g;
}
const SHADE_M = 32;   // (and cast their shadow only this close)
function buildNode(type, rng) {
    const g = new THREE.Group();
    const add = (geo, m, x, y, z, s = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.setScalar(s); o.castShadow = true; g.add(o); return o; };
    const leaf = nm(0x4f8a3a), leaf2 = nm(0x6aa84a);
    switch (type) {
        case 'herb':
            for (let i = 0; i < 6; i++) add(new THREE.ConeGeometry(0.06, 0.35, 4), i % 2 ? leaf : leaf2, (rng() - 0.5) * 0.5, 0.15, (rng() - 0.5) * 0.5).rotation.set((rng() - 0.5) * 0.6, 0, (rng() - 0.5) * 0.6);
            for (let i = 0; i < 4; i++) add(new THREE.OctahedronGeometry(0.05), nm(0xf3f0d0), (rng() - 0.5) * 0.4, 0.34, (rng() - 0.5) * 0.4);
            break;
        case 'mushroom':
            for (let i = 0; i < 7; i++) {
                const a = (i / 7) * Math.PI * 2, x = Math.cos(a) * 0.4, z = Math.sin(a) * 0.4;
                add(new THREE.CylinderGeometry(0.025, 0.035, 0.14, 5), nm(0xeee0c8), x, 0.07, z);
                add(new THREE.SphereGeometry(0.08, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), nm(i % 3 ? 0xb8763a : 0xc03a2a), x, 0.13, z);
            }
            break;
        case 'berry':
            add(new THREE.IcosahedronGeometry(0.45, 2), nm(0x3f7a34), 0, 0.38, 0);
            for (let i = 0; i < 12; i++) { const a = rng() * 6.28, b = rng() * 1.2; add(new THREE.SphereGeometry(0.045, 5, 4), nm(0xc0283c), Math.cos(a) * Math.sin(b) * 0.46, 0.38 + Math.cos(b) * 0.4, Math.sin(a) * Math.sin(b) * 0.46); }
            break;
        case 'wood':
            for (let i = 0; i < 4; i++) { const l = add(new THREE.CylinderGeometry(0.1, 0.12, 1.1, 6), nm(0x6e4a2c), (i % 2) * 0.12 - 0.06, 0.12 + Math.floor(i / 2) * 0.2, (i - 1.5) * 0.12); l.rotation.z = Math.PI / 2; }
            break;
        case 'mineral':
            add(new THREE.DodecahedronGeometry(0.55, 0), nm(0x77736c), 0, 0.3, 0).scale.set(1.2, 0.8, 1);
            for (let i = 0; i < 6; i++) add(new THREE.OctahedronGeometry(0.07), SHINY.ore(), (rng() - 0.5) * 0.9, 0.3 + rng() * 0.3, (rng() - 0.5) * 0.7);
            break;
        case 'silver': case 'gems': {   /* (Harvest) a dark rock shot with silver threads, or with red crystals */
            add(new THREE.DodecahedronGeometry(0.55, 0), nm(type === 'silver' ? 0x4a4a52 : 0x6a5a56), 0, 0.3, 0).scale.set(1.2, 0.85, 1);
            const m = SHINY[type]();
            for (let i = 0; i < (type === 'silver' ? 8 : 5); i++) { const c = add(type === 'silver' ? new THREE.BoxGeometry(0.22, 0.03, 0.04) : new THREE.OctahedronGeometry(0.08), m, (rng() - 0.5) * 0.9, 0.25 + rng() * 0.4, (rng() - 0.5) * 0.7); c.rotation.set(rng() * 3, rng() * 3, rng() * 3); if (type === 'gems') c.scale.y = 1.8; }
            break;
        }
        case 'web': {   /* (Harvest) two dead stakes and a web strung between */
            for (const x of [-0.6, 0.6]) add(new THREE.CylinderGeometry(0.04, 0.06, 1.6, 5), nm(0x4a3a2a), x, 0.8, 0).rotation.z = x * 0.15;
            const w = new THREE.Mesh(new THREE.CircleGeometry(0.55, 8, 0, Math.PI * 2), SHINY.web()); w.position.set(0, 1.0, 0); g.add(w);
            for (let i = 0; i < 4; i++) { const t = add(new THREE.BoxGeometry(1.1, 0.008, 0.008), nm(0xf0f0f8), 0, 1.0, 0.01); t.rotation.z = i * Math.PI / 4; t.castShadow = false; }
            break;
        }
        case 'stones':   /* (0.64) a few smooth stones, to throw */
            for (let i = 0; i < 6; i++) add(new THREE.DodecahedronGeometry(0.07 + rng() * 0.05, 0), nm(i % 2 ? 0x8a8580 : 0x6f6a64), (rng() - 0.5) * 0.6, 0.05, (rng() - 0.5) * 0.6).scale.y = 0.6;
            break;
        case 'shallows':
            add(new THREE.CircleGeometry(0.8, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fd6e8, transparent: true, opacity: 0.3 }), 0, 0.02, 0);
            for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.06, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), nm(0x2a2a3a), (rng() - 0.5) * 1.0, 0.0, (rng() - 0.5) * 1.0).scale.set(1.4, 0.6, 1);
            break;
        case 'crystal':
            add(new THREE.DodecahedronGeometry(0.4, 0), nm(0x8a8e96), 0, 0.2, 0);
            for (let i = 0; i < 5; i++) { const c = add(new THREE.OctahedronGeometry(0.12), SHINY.crystal(), (rng() - 0.5) * 0.5, 0.45 + rng() * 0.2, (rng() - 0.5) * 0.5); c.scale.y = 2.2; c.rotation.z = (rng() - 0.5) * 0.6; }
            break;
        case 'fishing':   // rings spreading on the water where fish rise (animated below)
            for (let i = 0; i < 3; i++) { const r = add(new THREE.RingGeometry(0.3, 0.36, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.5, depthWrite: false }), 0, 0.03, 0); r.userData.ripple = i / 3; r.castShadow = false; }
            break;
        case 'seaweed':   /* (0.68 H5) kelp: tall ribbons swaying up from the floor */
            for (let i = 0; i < 9; i++) { const h = 1.4 + rng() * 1.8, r = add(new THREE.BoxGeometry(0.12, h, 0.02), nm(i % 3 ? 0x2f5a32 : 0x4a7a3a), (rng() - 0.5) * 1.2, h / 2, (rng() - 0.5) * 1.2); r.rotation.set((rng() - 0.5) * 0.4, rng() * 3, (rng() - 0.5) * 0.4); r.userData.sway = rng() * 6; }
            break;
        case 'oysters': case 'mussels': {   /* (0.68 H5) a rock crusted with shells */
            add(new THREE.DodecahedronGeometry(0.5, 0), nm(0x5a5a52), 0, 0.2, 0).scale.set(1.4, 0.6, 1.1);
            for (let i = 0; i < 12; i++) { const a = rng() * 6.28, r = 0.2 + rng() * 0.5; const o = add(new THREE.SphereGeometry(0.09, 6, 3), nm(type === 'oysters' ? 0xa8a090 : 0x26262e), Math.cos(a) * r, 0.42 - r * 0.3, Math.sin(a) * r); o.scale.set(1.5, 0.45, 1); o.rotation.y = a; }
            break;
        }
        case 'sea_iron':   /* (0.68 H5) a rock seamed with rust-red ore */
            add(new THREE.DodecahedronGeometry(0.6, 0), nm(0x4a4640), 0, 0.3, 0).scale.set(1.2, 0.8, 1);
            for (let i = 0; i < 7; i++) add(new THREE.OctahedronGeometry(0.09), nm(0x9a4a32), (rng() - 0.5) * 1.0, 0.3 + rng() * 0.3, (rng() - 0.5) * 0.8);
            break;
        case 'reeds':
            for (let i = 0; i < 14; i++) { const r = add(new THREE.ConeGeometry(0.025, 1.2 + rng() * 0.5, 3), nm(0x9aab5c), (rng() - 0.5) * 0.7, 0.6, (rng() - 0.5) * 0.7); r.rotation.set((rng() - 0.5) * 0.3, 0, (rng() - 0.5) * 0.3); }
            break;
    }
    return type === 'fishing' || type === 'seaweed' ? g : mergeNode(g);   /* (rings and kelp move part by part) */
}

const SHOW_M = LITE ? 60 : 90;   // nodes are drawn only this close (small things: no one sees a herb at 200 m)
export function createGathering({ stats, hud, onGather, onWork = null, onWorkEnd = null, onFull = null }) {
    let nodes = [], scene = null, nearest = null;
    const rng = Math.random;

    // Fishing (0.63, Trades): G casts the line, a float sits on the water; when it dips (a bite: "!", a buzz on phones)
    // G again within BITE_MS pulls the fish in. Too soon scares the fish off for a while; too late, it gets away (cast
    // again). Walking off puts the rod away.
    const BITE_MS = 900, WAIT_MIN = 2500, WAIT_MAX = 7000;
    let fish = null;   /* { n, phase: 'wait' | 'bite', biteAt, biteEnd, at, bob, line } */
    const lineMat = new THREE.LineBasicMaterial({ color: 0xece6d6, transparent: true, opacity: 0.75 });
    let bobModel = null, lineModel = null;   /* built once, put out and taken in each cast */
    function makeBob() {
        if (bobModel) return bobModel;
        const g = bobModel = new THREE.Group();
        const lo = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), flat(0xd8362a));
        const hi = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), flat(0xf4f0e4));
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 4), flat(0x2a2014)); stem.position.y = 0.1;
        g.add(lo, hi, stem); return g;
    }
    function castLine(n, now, player) {
        const bob = makeBob(); bob.position.copy(n.pos); scene.add(bob);
        const line = lineModel ??= new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3)), lineMat);
        line.frustumCulled = false; scene.add(line);
        fish = { n, phase: 'wait', biteAt: now + WAIT_MIN + rng() * (WAIT_MAX - WAIT_MIN), at: player ? { x: player.pos.x, z: player.pos.z } : null, bob, line };
        onWork?.('fishing_rod', 'fishing', n.pos, WAIT_MAX + BITE_MS + 4000);   /* the rod stays out while you wait */
        hud.message('You cast the line — wait for the float to dip');
    }
    function endFishing(msg) {
        if (!fish) return;
        fish.bob.parent?.remove(fish.bob);
        fish.line.parent?.remove(fish.line);
        fish = null; onWorkEnd?.();
        if (msg) hud.message(msg);
    }
    function pull(now) {
        const n = fish.n;
        if (fish.phase === 'bite') { endFishing(); onWork?.('fishing_rod', 'fishing', n.pos, 1000); give(n, now); }
        else { endFishing('Too soon — the fish scattered'); n.readyAt = now + 12000; }
    }
    let lastPlayer = null;

    // The timed moment (0.63 S2): picking — one tap as the glint crosses the mark (careful picking: more, rarer);
    // the pickaxe and the axe — three strikes, each on the mark (perfect strikes crack out a bonus, and the node breaks
    // apart). The mark widens with the trade's level.
    const STRIKE_TYPES = new Set(['mineral', 'crystal', 'wood', 'chopping', 'silver', 'gems']);
    const moment = createMoment();
    let work = null;   /* { n, tool } while a moment runs */
    function startMoment(n, tool, now) {
        const trade = TR.nodeTrade(n.def.type), lv = trade ? TR.tradeLevel(stats, trade) : 1, ws = TR.windowScale(lv), strikes = STRIKE_TYPES.has(n.def.type);
        const label = n.def.type === 'carcass' ? 'Carcass' : resolveNode(n.def).type.label, skin = n.def.type === 'carcass';
        work = { n, tool };
        if (strikes) onWork?.(tool, n.def.type, n.pos, 4000, true);   /* (the tool comes out, no blow yet) */
        moment.start({
            title: strikes ? `${label} — strike on the mark` : skin ? 'Skinning — one clean cut' : `${label} — pick as it glints`,
            strikes: strikes ? 3 : 1, zone: (strikes ? 0.17 : 0.2) * ws, speed: strikes ? 1.25 : 1.05,
            onStrike: (i, g) => { if (strikes) { onWork?.(tool, n.def.type, n.pos, 1500); if (g === 'perfect') chipsAt(n, 4); } },
            onDone: grades => {
                work = null;
                if (skin) { onWork?.(null, 'carcass', n.pos); skinIt(n, grades[0]); return; }
                const score = grades.reduce((a, g) => a + GRADE_SCORE[g], 0) / grades.length;   /* 0..1 */
                if (!strikes) onWork?.(tool, n.def.type, n.pos);
                const perfect = grades.filter(g => g === 'perfect').length;
                const extra = strikes ? (perfect >= 3 ? 2 : perfect >= 2 ? 1 : 0) : (perfect ? 1 : 0);
                if (strikes) chipsAt(n, 6 + perfect * 3);
                if (extra) hud.floater(n.pos.clone().setY(n.pos.y + 1.6), perfect >= 3 ? 'Flawless!' : 'Perfect!', '#ffe27a');
                give(n, now, 0.6 + score * 0.9, { extra, rare: 1 + perfect * 0.25 });
            },
        });
    }

    // Carcasses (0.63 S3): a slain beast's hides and pelts wait on its body for CARCASS_S seconds (main.js dropLoot).
    function addCarcass(at, skins) {
        if (!scene) return;
        const mesh = new THREE.Group(); mesh.position.set(at.x, at.y, at.z); scene.add(mesh);
        const n = { def: { type: 'carcass' }, skins, mesh, pos: mesh.position, readyAt: 0, until: lastNow + TR.CARCASS_S * 1000 };
        nodes.push(n);
    }
    function dropNode(n) { n.mesh.parent?.remove(n.mesh); nodes = nodes.filter(o => o !== n); if (nearest === n) nearest = null; }
    function skinIt(n, grade) {
        const lv = TR.tradeLevel(stats, 'skinning'), got = TR.skinRoll(n.skins, grade, lv, rng, owns('skinning_knife'));
        tradeGain(stats, hud, 'skinning', TR.GATHER_XP * (grade === 'perfect' ? 1.5 : grade === 'good' ? 1 : 0.6));
        if (grade === 'perfect') hud.floater(n.pos.clone().setY(n.pos.y + 1.6), 'Clean cut!', '#ffe27a');
        else if (grade === 'miss') hud.message(got.length ? 'A ragged cut' : 'The hide tore — nothing worth keeping');
        stash(n, got);
        dropNode(n);
    }

    // Chips flying off a struck node (ore, crystal, wood), falling and fading.
    const chipGeo = new THREE.DodecahedronGeometry(0.07, 0), chipMat = {}, chips = [];
    const CHIP_COLOR = { mineral: 0x77736c, crystal: 0xbfe8ff, wood: 0x8a5e36, chopping: 0x8a5e36, silver: 0xd8dce4, gems: 0xc8303a };
    function chipsAt(n, k) {
        if (!scene) return;
        const c = CHIP_COLOR[n.def.type] ?? 0x888888, mat = chipMat[c] ??= flat(c);
        for (let i = 0; i < k; i++) {
            const o = new THREE.Mesh(chipGeo, mat), a = rng() * 6.28, sp = 1.5 + rng() * 2;
            o.position.set(n.pos.x, n.pos.y + 0.45, n.pos.z); o.scale.setScalar(0.6 + rng() * 0.9);
            scene.add(o); chips.push({ o, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 2 + rng() * 2.5, t: 0, floor: n.pos.y });
        }
    }
    let lastNow = 0;
    function chipTick(now) {
        const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000)); lastNow = now;
        for (let i = chips.length - 1; i >= 0; i--) {
            const c = chips[i]; c.t += dt; c.vy -= 9 * dt;
            c.o.position.x += c.vx * dt; c.o.position.z += c.vz * dt; c.o.position.y = Math.max(c.floor + 0.04, c.o.position.y + c.vy * dt);
            if (c.o.position.y <= c.floor + 0.04) { c.vx *= 0.8; c.vz *= 0.8; }
            c.o.rotation.x += dt * 6; c.o.scale.multiplyScalar(c.t > 0.8 ? 0.9 : 1);
            if (c.t > 1.3) { c.o.parent?.remove(c.o); chips.splice(i, 1); }
        }
    }

    // 2026-12-10: called again each time an open-world place is built — it rebuilt every node of the world (~21 ms a
    // place); now the nodes of spots already placed stay, only the new spots get one
    // (2026-12-10) and a place's new nodes join the scene three a frame (Whisper-Wood's 26, ~11 parts each: 276 buffers sent to
    // the graphics card in the frame it finished, a ~25 ms hitch); a new map's all at once (it arrives behind the black)
    let bySpot = new Map(), waiting = [];
    function setMap(map) {
        const spots = map.gatherSpots ?? [], keep = new Set(spots), next = new Map(), fresh = map.scene !== scene;
        if (fresh) { endFishing(); if (work) { moment.cancel(); work = null; } }
        if (fresh) { for (const n of nodes) n.mesh.parent?.remove(n.mesh); nodes = []; bySpot = new Map(); waiting = []; }
        else for (const [sp, n] of bySpot) if (!keep.has(sp)) n.mesh.parent?.remove(n.mesh); else next.set(sp, n);
        nodes = [...next.values(), ...(fresh ? [] : nodes.filter(n => n.until))]; bySpot = next;   /* (carcasses stay while the world streams) */
        scene = map.scene;
        for (const spot of spots) {
            if (bySpot.has(spot)) continue;
            const mesh = buildNode(spot.type, rng);
            const y = map.groundAt(spot.x, spot.z, 1e3), wl = map.waterAt?.(spot.x, spot.z) ?? map.waterLevel ?? -1.2;
            mesh.position.set(spot.x, spot.type === 'shallows' ? Math.max(y, wl) : spot.type === 'fishing' ? wl : y, spot.z);
            mesh.rotation.y = rng() * 6.28;
            if (fresh) scene.add(mesh); else waiting.push([mesh, spot]);
            const node = { def: { type: spot.type, ...(spot.yields ? { yields: spot.yields } : {}) }, mesh, pos: mesh.position, readyAt: 0, dive: !!NODE_TYPES[spot.type]?.dive };
            nodes.push(node); bySpot.set(spot, node);
        }
    }

    const owns = id => stats.countItem(id) > 0 || Object.values(stats.equipment).includes(id);
    const hasTool = id => !id || owns(id) || (TR.BETTER_TOOL[id] && owns(TR.BETTER_TOOL[id]));   /* (a steel tool does an iron one's work) */
    const better = tool => !!tool && (owns(TR.BETTER_TOOL[tool] ?? '') || Object.values(TR.BETTER_TOOL).includes(tool));

    function harvest(now) {
        if (fish) { pull(now); return true; }
        if (moment.active) { moment.press(now); return true; }
        const n = nearest;
        if (!n || now < n.readyAt) return false;
        const { type, tool } = n.def.type === 'carcass' ? { type: null, tool: null } : resolveNode(n.def);
        if (!hasTool(tool)) { hud.message(`${type.label}: needs the ${ITEMS[tool]?.name ?? tool}`); return false; }
        if (n.def.type === 'carcass') { startMoment(n, null, now); return true; }
        if (n.def.type === 'fishing') { castLine(n, now, lastPlayer); return true; }
        startMoment(n, tool, now);   // the timed moment; the hero takes out the tool and works the node (main.js)
        return true;
    }
    // Into the satchel, a floater for each; one message when it is full.
    function stash(n, got) {
        let full = false;
        for (const { id, qty } of got) {
            if (stats.addItem(id, qty) || (onFull?.(id) && stats.addItem(id, qty))) { onGather?.(id, qty); hud.floater(n.pos.clone().setY(n.pos.y + 1.2), `+${qty} ${ITEMS[id]?.name ?? id}`, '#bfe6a0'); }
            else full = true;
        }
        if (full) hud.message('Your satchel is full');
    }
    function give(n, now, xpMult = 1, bonus = { extra: 0, rare: 1 }) {
        const { type, tool } = resolveNode(n.def);
        const trade = TR.nodeTrade(n.def.type), lv = trade ? TR.tradeLevel(stats, trade) : 1;   /* (0.63: a practised hand gets more, and rarer) */
        const steel = better(tool);   /* (Harvest: a steel tool finds more and rarer) */
        const got = rollHarvest(n.def, rng, { extraRolls: (rng() < TR.extraRollChance(lv) + (steel ? TR.BETTER_EXTRA : 0) ? 1 : 0) + bonus.extra, rareMult: TR.rareMult(lv) * bonus.rare * (steel ? TR.BETTER_RARE : 1) });
        if (trade) tradeGain(stats, hud, trade, TR.GATHER_XP * xpMult);
        stash(n, got);
        n.readyAt = now + type.regrowMs;
    }

    // The float and the line, each frame while fishing; returns the prompt then.
    function fishTick(now, player) {
        const f = fish, n = f.n;
        if (!f.bob.parent || (f.at && Math.hypot(player.pos.x - f.at.x, player.pos.z - f.at.z) > 1.2)) { endFishing(f.bob.parent ? 'You reel in the line' : null); return null; }
        if (f.phase === 'wait' && now >= f.biteAt) {
            f.phase = 'bite'; f.biteEnd = now + BITE_MS * TR.windowScale(TR.tradeLevel(stats, 'fishing'));   /* (wider as you practise) */
            hud.floater(n.pos.clone().setY(n.pos.y + 0.6), '!', '#ffd84a');
            try { navigator.vibrate?.(70); } catch { /* not every browser */ }
        }
        if (f.phase === 'bite' && now > f.biteEnd) { endFishing('It got away — cast again'); n.readyAt = now + 2500; return null; }
        const y = n.pos.y + (f.phase === 'bite' ? -0.07 + Math.sin(now / 40) * 0.035 : 0.02 + Math.sin(now / 380) * 0.012);
        f.bob.position.set(n.pos.x, y, n.pos.z);
        const fa = player.facing ?? 0, P = f.line.geometry.attributes.position;
        P.setXYZ(0, player.pos.x + Math.sin(fa) * 1.5, player.pos.y + 2.3, player.pos.z + Math.cos(fa) * 1.5);   /* (about where the rod's tip is) */
        P.setXYZ(1, n.pos.x, y + 0.16, n.pos.z); P.needsUpdate = true;
        return f.phase === 'bite' ? 'G — Pull!' : 'Waiting for a bite… (G reels in)';
    }

    function update(now, player) {
        lastPlayer = player;
        moment.update(now); chipTick(now);
        if (work && Math.hypot(work.n.pos.x - player.pos.x, work.n.pos.z - player.pos.z) > REACH + 1) { moment.cancel(); work = null; onWorkEnd?.(); hud.message('You leave it be'); }
        for (let k = 0; k < 3 && waiting.length; k++) { const [m, sp] = waiting.shift(); if (bySpot.get(sp)?.mesh === m && scene) scene.add(m); }   /* (a place's new nodes, three a frame) */
        nearest = null;
        let best = Infinity;
        for (let i = nodes.length - 1; i >= 0; i--) if (nodes[i].until && now > nodes[i].until && work?.n !== nodes[i]) dropNode(nodes[i]);   /* (carcasses left too long) */
        for (const n of nodes) {
            const d = Math.hypot(n.pos.x - player.pos.x, n.pos.z - player.pos.z), reach = n.def.type === 'fishing' ? 3.4 : REACH;   // (a line reaches further than a hand)
            n.mesh.visible = d < SHOW_M;   // (2026-11-25: every node of the open world was drawn, ~1,000 draw calls of reeds and herbs km away)
            if (!n.mesh.visible) continue;
            const sh = d < SHADE_M; if (n.shade !== sh) { n.shade = sh; for (const c of n.mesh.children) if (c.userData.shades || c.userData.sway !== undefined) c.castShadow = sh; }
            const ready = now >= n.readyAt;
            if (n.dive) { if (n.mesh.children[0]?.userData.sway !== undefined) for (const c of n.mesh.children) c.rotation.z = Math.sin(now / 900 + c.userData.sway) * 0.18; if (!player.diving) continue; }   /* (under water: kelp sways; reached only diving) */
            const k = ready ? 1 : 0.35;   // harvested nodes thin out until they regrow
            n.mesh.scale.y += (k - n.mesh.scale.y) * 0.1;
            if (n.mesh.children[0]?.userData.ripple !== undefined) for (const c of n.mesh.children) { const k = ((now / 2200 + c.userData.ripple) % 1); c.scale.setScalar(0.6 + k * 2.2); c.material.opacity = ready ? 0.55 * (1 - k) : 0; }
            if (ready && d < reach && d < best) { best = d; nearest = n; }
        }
        if (fish) { const pr = fishTick(now, player); if (pr) return pr; }
        if (work) return 'G — now!';
        if (!nearest) return null;
        if (nearest.def.type === 'carcass') return 'G — Skin';
        const { type, tool } = resolveNode(nearest.def);
        return `G — Gather ${type.label}${tool && !hasTool(tool) ? ` (needs ${ITEMS[tool]?.name ?? tool})` : ''}`;
    }

    return { setMap, harvest, update, addCarcass, get fishing() { return fish?.phase ?? null; }, get busy() { return !!work; }, get nearPos() { return nearest?.pos ?? null; }, get nearDist() { return nearest && lastPlayer ? Math.hypot(nearest.pos.x - lastPlayer.pos.x, nearest.pos.z - lastPlayer.pos.z) : Infinity; }, get near() { return !!nearest; }, get nearType() { return nearest?.def.type ?? null; }, get count() { return nodes.length; } };
}
