// The high road's story side (2026-12-28; the road itself: content/world/highRoad.js). Eldrin's first trip to Thaloria:
// a rockfall has closed the river road, so he climbs by the old high road — and at its top the whole view opens: the
// camera leaves him for a moment, the game's name comes up over the Citadel (the user: "like they do in the ffvii games").
// From then on the river road is clear, and the title screen shows this view. Not for a hero of your own (no rockfall).
import * as THREE from 'three';
import { mulberry32, flat } from '../engine/lib.js';
import { placeRock, mergeRocks } from '../content/rockShapes.js';
import { fallenLog } from '../content/gladeProps.js';
import { VIEW, ROCKFALL } from '../content/world/highRoad.js';
import { edgeDist } from '../engine/stream.js';

const KEY = 'amo3d_title_view';   // the title screen's view, unlocked on this device
export const titleViewUnlocked = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const EYE = new THREE.Vector3(VIEW.x + 5, VIEW.h + 7.5, VIEW.z + 1), LOOK = new THREE.Vector3(1296, 50, -1668);
// the album cover's framing (2026-12-28, chosen by the user): out over the river, looking west — the Citadel right of the middle
// over its fall, the ship on the water, the mountains behind. The rest of the cover (crags, mist, clouds, lettering) comes later.
const COVER_EYE = new THREE.Vector3(1372, 44, -1572), COVER_LOOK = new THREE.Vector3(1215, 62, -1650);
/** The cover's view, slowly drifting (the title screen's shot, and where the scene ends). */
export function viewShot(time, pos, look) {
    const a = Math.sin(time * 0.05);
    pos.set(COVER_EYE.x + a * 3, COVER_EYE.y + Math.sin(time * 0.09) * 0.7, COVER_EYE.z + a * 1.5); look.set(COVER_LOOK.x + a * 4, COVER_LOOK.y, COVER_LOOK.z);
}

const CSS = `
body.view-scene > *:not(canvas):not(#viewtitle):not(#fade) { visibility: hidden !important; }
#viewtitle { position: fixed; inset: 0; z-index: 19; pointer-events: none; text-align: center; opacity: 0; transition: opacity 2.2s ease; background: radial-gradient(ellipse at 50% 30%, #0a061055, transparent 60%); }
#viewtitle.on { opacity: 1; }
#viewtitle h1 { position: absolute; left: 0; right: 0; top: 12%; margin: 0; font-weight: normal; font-family: 'IM Fell English SC', 'Cinzel', Georgia, serif; font-size: clamp(38px, 9vw, 108px); letter-spacing: .1em; text-indent: .1em;
    background: linear-gradient(180deg, #fff3c4 0%, #f3d88b 40%, #b8862e 75%, #6e4a14 100%); -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 2px 2px #000) drop-shadow(0 0 22px #f3a84a66); }
#viewtitle p { position: absolute; left: 0; right: 0; top: calc(12% + clamp(56px, 12vw, 140px)); margin: 0; font: italic clamp(18px, 3vw, 34px) Georgia, serif; letter-spacing: .12em; color: #fff0cc; text-shadow: 0 2px 6px #000; }`;

export function createHighRoadStory({ stats, hud, camera, save, active }) {
    const flags = () => (stats.flags ??= {});
    let builtOn = null, rocks = null, wall = null, told = 0, run = null, el = null, seen = false;   /* (seen: this session — the sky stays clear until he has walked on) */
    const from = new THREE.Vector3(), fromQ = new THREE.Quaternion(), p = new THREE.Vector3(), l = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    // closed until the view has been seen — but never for someone who had been to Thaloria before this road was made
    const closed = () => active && !flags().high_road_view && !flags()['visited:thaloria'];

    function build(map) {
        builtOn = map;
        const H = map.heightAt, rng = mulberry32(28122026), out = [], c = new THREE.Vector2(ROCKFALL.x, ROCKFALL.z);
        // from the mountain's foot to the water: great blocks on the road, smaller ones spilled round them
        let x0 = c.x, x1 = c.x; while (x0 > c.x - 90 && H(x0, c.y) > -1.2) x0 -= 1; while (x1 < c.x + 90 && H(x1 + 2, c.y) - H(x1, c.y) < 2.6) x1 += 1;
        for (let x = x0 + 1; x < x1 + 8; x += 2.6) { const k = 1 - Math.min(1, Math.abs(x - c.x) / 60); placeRock(out, rng, H, x + rng(), c.y + (rng() - 0.5) * 5, 1.7 + rng() * 1.3 + k * 1.2, { tone: '#77726a', moss: 0.12 }); }
        for (let i = 0; i < 26; i++) placeRock(out, rng, H, x0 + 4 + rng() * (x1 - x0), c.y + (rng() - 0.5) * 20, 0.35 + rng() * 0.7, { tone: '#7f7a72', moss: 0.05 });
        rocks = new THREE.Mesh(mergeRocks(out), flat(0xffffff, { vertexColors: true })); rocks.castShadow = rocks.receiveShadow = true; rocks.name = 'rockfall'; map.scene.add(rocks);
        wall = { ax: x0 - 6, az: c.y, bx: x1 + 14, bz: c.y, r: 2.4, kind: 'wall', y0: -12, y1: 60 }; map.addWall(wall);
    }
    // The only road (0.71, the user: "make the road we need to take the only road, to make sure player goes there"): until the
    // view has been seen, the town's other ways in lie under rocks and fallen trees, and off the roads he turns back at 45 m
    // from its edge. Arriving any other way (a monolith, a boat's fare) is never undone: only a step across the line is.
    const SHUT = [[1620, -2010], [1520, -1665], [1144, -1839], [1149, -1800], [1148, -1747]];
    let piles = null, pilesOn = null, out = null, said = 0;
    function shutWays(map) {
        pilesOn = map; const H = map.heightAt, rng = mulberry32(29122026), all = new THREE.Group(), barkMat = flat(0xffffff, { vertexColors: true, flatShading: false });
        for (const [cx, cz] of SHUT) {
            const L = [], g = new THREE.Group(); g.userData.at = [cx, cz]; all.add(g);   /* (one group a place: only the near ones drawn) */
            const T = map.stamps.find(s => s.id === 'thaloria'), a = Math.atan2(cx - T.cx, cz - T.cz), nx = Math.cos(a), nz = -Math.sin(a);   /* (across the way into town) */
            for (let i = -4; i <= 4; i++) placeRock(L, rng, H, cx + nx * i * 1.9 + rng(), cz + nz * i * 1.9 + rng(), 1.9 - Math.abs(i) * 0.24 + rng() * 0.6, { tone: '#77726a', moss: 0.2 });
            for (let i = 0; i < 9; i++) placeRock(L, rng, H, cx + (rng() - 0.5) * 18, cz + (rng() - 0.5) * 18, 0.3 + rng() * 0.5, { tone: '#7f7a72', moss: 0.1 });
            /* the trees that came down with it: long trunks, each lying on the ground it has (never out over a drop) */
            for (const [o, tilt, k] of [[-1.5, 0.12, 0], [1.8, -0.2, 1]]) {
                const mx = cx + Math.sin(a) * (2.6 + o), mz = cz + Math.cos(a) * (2.6 + o), ux = Math.cos(a + tilt), uz = -Math.sin(a + tilt), h0 = H(mx, mz);
                let half = 5.6; while (half > 2.4 && Math.max(...[-1, 1].map(q => Math.abs(H(mx + ux * half * q, mz + uz * half * q) - h0))) > half * 0.42) half -= 0.4;
                const A = new THREE.Vector3(mx - ux * half, H(mx - ux * half, mz - uz * half) + 0.75, mz - uz * half), B = new THREE.Vector3(mx + ux * half, H(mx + ux * half, mz + uz * half) + 0.95 + k * 0.35, mz + uz * half);
                const mid = Math.max(0, h0 + 0.8 - (A.y + B.y) / 2), t = new THREE.Mesh(fallenLog(A.distanceTo(B)), barkMat);
                t.position.copy(A).lerp(B, 0.5); t.position.y += mid; t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); t.scale.set(1.5, 1, 1.5); t.castShadow = t.receiveShadow = true; g.add(t);
            }
            const m = new THREE.Mesh(mergeRocks(L), flat(0xffffff, { vertexColors: true })); m.castShadow = m.receiveShadow = true; g.add(m);
        }
        all.name = 'shut_ways'; piles = all; map.scene.add(all);
    }
    function onlyRoad(dt, map, player) {
        if (!closed()) { if (piles) { piles.parent?.remove(piles); piles = null; } out = null; return; }
        said -= dt; const x = player.pos.x, z = player.pos.z, far = Math.hypot(x - 1370, z + 1840);
        if (far > 900) { out = null; return; }
        if (pilesOn !== map) shutWays(map);
        for (const g of piles?.children ?? []) g.visible = Math.hypot(x - g.userData.at[0], z - g.userData.at[1]) < 300;
        const d = Math.min(...map.stamps.filter(s => s.id === 'thaloria' || s.id === 'thaloria_lower' || s.id === 'citadel_plateau').map(s => edgeDist(s, x, z)));
        if (d > 45) { out = { x, z }; return; }
        if (!out || Math.hypot(out.x - x, out.z - z) > 12) return;   /* (carried here, not walked) */
        player.pos.x = out.x; player.pos.z = out.z;
        if (said <= 0) { said = 14; hud.message('Rocks and fallen trees: every way in has come down in the storms. Only the old high road is left, over the stone bridge, south of the river.'); }
    }
    function open() { if (rocks) rocks.visible = false; if (wall) { wall.y0 = wall.y1 = -9999; } }

    function start() {
        run = { t: 0 }; from.copy(camera.position); fromQ.copy(camera.quaternion);
        if (!el) { const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); el = document.createElement('div'); el.id = 'viewtitle'; const h = document.createElement('h1'), s = document.createElement('p'); h.textContent = 'Arcane Majesty'; s.textContent = "Eldoria's Prophecy"; el.append(h, s); document.body.append(el); }
        document.body.classList.add('title-on', 'view-scene');
        flags().high_road_view = true; try { localStorage.setItem(KEY, '1'); } catch { /* no storage: the title keeps the tower */ }
        open(); save();
    }
    function end() { run = null; seen = true; el?.classList.remove('on'); document.body.classList.remove('title-on', 'view-scene'); hud.message('The road goes down to the Lower Town. The title screen now opens on this view.'); }

    const near = (pos, r) => Math.hypot(pos.x - VIEW.x, pos.z - VIEW.z) < r;
    return {
        get on() { return !!run; },
        /** Clear weather for the first view (asked by main's clock). */
        clearSky(pos, map) { return !!(active && map?.stamps && (run || ((seen || !flags().high_road_view) && near(pos, 260)))); },
        /** The controls held while the scene plays; a tap or a key after two seconds ends it early. */
        hold(act) {
            if (!run) return act;
            if (run.t > 2 && run.t < 15 && (act.keys?.length || act.strike || act.hop || act.jump || run.tap)) run.t = 15;
            const o = {}; for (const k in act) { const v = act[k]; o[k] = Array.isArray(v) ? [] : typeof v === 'boolean' ? false : typeof v === 'number' ? (/^(hotbar|classFav|skill)$/.test(k) ? -1 : 0) : k === 'move' ? { x: 0, y: 0 } : v; }
            return o;
        },
        /** After the game's own camera: the rockfall, the trigger, and the scene's camera. */
        update(dt, map, player) {
            if (!active || !map?.stamps || map.id === 'nythoria' || !map.spawns?.['place:Thaloria'] && !map.stamps.some(s => s.id === 'thaloria')) return;
            if (closed() && builtOn !== map && Math.hypot(player.pos.x - ROCKFALL.x, player.pos.z - ROCKFALL.z) < 420) build(map);
            if (rocks?.visible && !closed()) open();
            onlyRoad(dt, map, player);
            if (rocks?.visible && (told -= dt) <= 0 && Math.hypot(player.pos.x - ROCKFALL.x, player.pos.z - ROCKFALL.z) < 24) { told = 25; hud.message('A rockfall has closed the river road. The old high road still goes to Thaloria: back a little way, over the stone bridge.'); }
            if (!run && !flags().high_road_view && !player.dead && near(player.pos, 11) && Math.abs(player.pos.y - VIEW.h) < 6) start();
            if (!run) return;
            run.t += dt; const t = run.t, s = k => { const v = Math.max(0, Math.min(1, k)); return v * v * (3 - 2 * v); };
            const w = s((t - 4) / 4.4); viewShot(t, p, l); p.lerpVectors(EYE, p, w); l.lerpVectors(LOOK, l, w); m4.lookAt(p, l, camera.up); q.setFromRotationMatrix(m4);   // the whole view with the city, then out over the river to the cover's framing
            const k = s(t / 3.4) * (1 - s((t - 15.4) / 1.8));   // out to the view, a long look, back over his shoulder
            if (t < 15.4) { camera.position.lerpVectors(from, p, k); camera.quaternion.slerpQuaternions(fromQ, q, k); }
            else { camera.position.lerp(p, k); camera.quaternion.slerp(q, k); }   // (the game's camera, already placed this frame, taking over)
            camera.position.y = Math.max(camera.position.y, map.heightAt(camera.position.x, camera.position.z) + 2.5 * k);   /* (never through the hill) */
            el.classList.toggle('on', t > 7.4 && t < 14.2);
            if (t > 17.3) end();
        },
        tap() { if (run) run.tap = true; },
    };
}
