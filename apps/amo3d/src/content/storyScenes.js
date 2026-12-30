// Three scenes of Acts II and III (0.72), through game/cinema.js, after the book: the pulse (ch. 18), the weight of
// eternity (ch. 21), dawn's embrace (ch. 23). Each only shows: what the story remembers (flags, steps) is set by
// chapters.js, so a scene skipped or cut short loses nothing. No one is named that the book leaves unnamed.
import * as THREE from 'three';
import { VIEW } from './world/highRoad.js';
import { viewShot } from '../game/highRoadStory.js';
import { hold, free } from '../engine/sceneAir.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = k => { const v = Math.max(0, Math.min(1, k)); return v * v * (3 - 2 * v); };

export function createStoryScenes({ cinema, player, stats, world }) {
    const p = player.state;
    // a place's own coordinates → the world's (off: where the place lies in the open world, or null)
    const frameOf = (map, off) => ({ at: (x, z, up = 0) => { const v = V(x, map.heightAt(x, z) + up, z); return off ? v.add(off) : v; } });
    const stand = (F, x, z, facing) => { p.pos.copy(F.at(x, z)); p.vel?.set?.(0, 0, 0); p.facing = facing; };
    const head = (up = 1.6) => () => V(p.pos.x, p.pos.y + up, p.pos.z);

    /** The Heartstone taken: a plain stone, breathing, in a dark that closes round it (the book: a low black room).
     *  onDoor(): the man in the door, built for the last shot. */
    function pulse({ map, off, stone, light, onDoor, onEnd }) {
        const F = frameOf(map, off), S = F.at(0, -40, 1.93), beat = t => 0.5 + 0.5 * Math.sin(t * 2.1) ** 3;
        const mat = stone.material, I = light.intensity, C = light.color.clone(), D = light.distance; let t = 0;
        const plain = new THREE.MeshStandardMaterial({ color: 0x8d9a9e, roughness: 0.85, metalness: 0, flatShading: true, emissive: 0x9fc4d4, emissiveIntensity: 0.1 });
        stone.material = plain; light.color.set(0xc4dce6); light.distance = 16; light.position.y += 0.75;
        const N = 72, ringG = new THREE.RingGeometry(0.95, 1, N).rotateX(-Math.PI / 2), flat = ringG.attributes.position.array.slice();
        const ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0xbfd8e4, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide })); ring.frustumCulled = false; map.scene.add(ring);
        const spread = r => { const P = ringG.attributes.position; for (let i = 0; i < P.count; i++) { const x = flat[i * 3] * r, z = -40 + flat[i * 3 + 2] * r; P.setXYZ(i, x, map.heightAt(x, z) + 0.14, z); } P.needsUpdate = true; };   /* (it lies on the ground, whatever the ground does) */
        const breathe = (k, dt) => { t += dt; const b = beat(t); stone.visible = true; stone.scale.setScalar(1 + b * 0.07); plain.emissiveIntensity = 0.06 + b * 0.5; light.intensity = 5 + b * 14; };
        const dark = (k = 1, far = 13) => hold({ k, color: 0x07090d, near: 3, far, sun: 0.05, hemi: 0.28, weather: 'cloudy' });
        cinema.play({ shots: [
            { len: 8, text: 'You had expected a vault, and a light. It is a stone.', start: () => stand(F, 0, -37.9, Math.PI), step: (k, dt) => { breathe(k, dt); dark(ease(k * 2.5)); }, eye: [F.at(3.6, -34.6, 2.7), F.at(2.5, -36.2, 2.35)], look: F.at(0, -39.2, 1.7) },
            { len: 8, text: 'It is not shining. It is breathing.', step: breathe, eye: [F.at(1.5, -38.7, 2.3), F.at(1.0, -39.1, 2.2)], look: S },
            { len: 9, text: 'It reads you the way you read the strata: layer by layer, and without hurry.', step: breathe, eye: [F.at(-1.25, -41.7, 2.25), F.at(-0.95, -41.35, 2.15)], look: k => F.at(0.1, -39.2, 1.85) },
            { len: 9, text: 'For a while there are two rhythms, side by side in the dark. Then there is one.', step: (k, dt) => { breathe(k, dt); const r = (t * 0.33) % 1; spread(0.8 + r * 9); ring.material.opacity = 0.6 * (1 - r) * ease(k * 3); }, eye: [F.at(5, -34.5, 5), F.at(5.8, -35.2, 6)], look: F.at(0, -39.4, 0.9) },
            { len: 7, text: 'Nothing happens. The world does not end. That is the whole of the miracle.', step: (k, dt) => { breathe(k, dt); ring.material.opacity *= 0.96; }, eye: [F.at(1.5, -36.3, 1.75), F.at(1.8, -35.7, 1.8)], look: F.at(0, -39, 1.75) },
            { len: 7, text: 'Then the quiet behind you changes.', start: () => { onDoor?.(); p.facing = 0; }, step: (k, dt) => { breathe(k, dt); dark(1, 13 + ease(k * 1.4) * 17); }, eye: [F.at(-1.5, -40.6, 2.1), F.at(-1.25, -40.1, 2.0)], look: F.at(0.3, -30, 1.35) },
        ], onEnd: () => { free(); ring.parent?.remove(ring); ringG.dispose(); ring.material.dispose(); stone.scale.setScalar(1); stone.material = mat; plain.dispose(); light.color.copy(C); light.distance = D; light.position.y -= 0.75; light.intensity = I; onEnd?.(); } });
    }

    /** The grey: weather standing still. The air itself (engine/sceneAir.js): it hides the valley and leaves the two of them. */
    const makeGrey = () => ({ set k(v) { const e = ease(v); hold({ k: e, color: 0x59616b, near: 2.5, far: 19, sun: 0.5, hemi: 2.3, weather: 'cloudy' }); }, remove() { free(); } });
    const nightfall = () => { const now = stats.gameMinutes ?? 0, h = (now % 1440) / 60; if (h > 5 && h < 21.5) stats.gameMinutes = Math.floor(now / 1440) * 1440 + 21.5 * 60; };   /* (the book: midsummer, night, a pale moon) */
    const VZ = -47, HZ = -43.6;   // where he stands, and Eldrin before him: clear of the pedestal

    /** He comes: the grey over the valley, a man-shape in it. onCome() → his body, put in the grey. */
    function grey({ map, off, onCome, onEnd }) {
        const F = frameOf(map, off), G = makeGrey(); let him = null;
        cinema.play({ shots: [
            { len: 8, text: 'The colour goes out of the valley, all at once, like a sound stopping.', start: () => { nightfall(); stand(F, 0, HZ, Math.PI); }, step: k => { G.k = k * 1.2; }, eye: [F.at(6.5, -40, 4.2), F.at(4.4, -41, 2.8)], look: head(1.3) },
            { len: 8, text: 'It is not mist, and not the night. It is a storm of grey, standing still, and someone is in it.', start: () => { him = onCome(); him.root.visible = true; }, step: () => { G.k = 1; }, eye: [F.at(1.15, -41.5, 1.95), F.at(0.9, -42, 1.85)], look: F.at(0, VZ, 1.45) },
            { len: 7, text: 'You had seen an eye the size of the sky. This is a man\'s shape, with its hands loose at its sides. Vorgos.', step: () => { G.k = 1; }, eye: [F.at(-1.9, -44.2, 1.35), F.at(-1.5, -44.8, 1.5)], look: F.at(0, VZ, 1.5) },
        ], onEnd: () => { G.k = 1; if (!him) him = onCome(); him.root.visible = true; onEnd(G); } });
    }
    /** The condition, once he has refused to walk away. */
    function condition({ map, off, G, him, onEnd }) {
        const F = frameOf(map, off), still = () => { G.k = 1; };
        cinema.play({ shots: [
            { len: 8, text: '\u201cThat is the answer I needed, and the one I feared. Then hear the condition, keeper, all of it.\u201d', start: () => stand(F, 0, HZ, Math.PI), step: still, eye: [F.at(0.95, -44.3, 1.75), F.at(0.8, -44.7, 1.72)], look: F.at(0, VZ, 1.66) },
            { len: 8, text: '\u201cThe one who will need this Stone is not born. You will keep it until he comes.\u201d', step: still, eye: [F.at(-1.2, -45.5, 1.7), F.at(-1, -45.1, 1.68)], look: head(1.6) },
            { len: 7, text: '\u201cFour hundred years.\u201d', step: still, eye: [F.at(0.6, -45.7, 1.62), F.at(0.45, -45.95, 1.64)], look: F.at(0, VZ, 1.68) },
            { len: 9, text: '\u201cYour friends will die. Thaloria will change its streets, and its kings, and its name for you. You will remain.\u201d', step: still, eye: [F.at(5, -42, 4.6), F.at(6.4, -41.2, 6.4)], look: F.at(0, -45.2, 0.9) },
            { len: 7, text: '\u201cThen I will remain.\u201d', step: still, eye: [F.at(-0.85, -44.9, 1.66), F.at(-0.7, -44.75, 1.66)], look: head(1.62) },
            { len: 8, text: '\u201cThen you are the bridge, between what was lost and what may yet be saved. Go home. Draw the ward. Begin.\u201d', step: still, eye: [F.at(1.15, -42.1, 1.9), F.at(0.95, -42.6, 1.85)], look: F.at(0, VZ, 1.55) },
            { len: 9, text: 'The grey goes out of the air. He is gone, the way weather is gone.', step: k => { G.k = 1 - Math.max(0, k - 0.3) * 1.5; if (k > 0.3) him.root.visible = false; else him.root.visible = true; }, eye: [F.at(2.2, -41, 1.7), F.at(2.6, -40.2, 1.9)], look: k => F.at(0, VZ, 1.4 + ease(k) * 1.6) },
        ], onEnd: () => { G.remove(); him.root.visible = false; onEnd(); } });
    }

    /** The ward drawn, the years folding over Thaloria, an ordinary dawn, the title; then his hall again, a morning later. */
    function dawn({ map, onEnd }) {
        const C = map.sanctum ?? { x: 0, z: 0 }, t0 = stats.gameMinutes ?? 0, day = Math.floor(t0 / 1440) * 1440, home = { x: p.pos.x, y: p.pos.y, z: p.pos.z };
        const g = new THREE.Group(), blue = new THREE.MeshBasicMaterial({ color: 0x9cc8ff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
        for (const [a, b, n] of [[0.98, 1.02, 48], [0.7, 0.73, 4], [0.7, 0.73, 3], [0.36, 0.38, 32]]) g.add(new THREE.Mesh(new THREE.RingGeometry(a, b, n).rotateX(-Math.PI / 2), blue));
        const st = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), new THREE.MeshStandardMaterial({ color: 0x8d9a9e, roughness: 0.85, flatShading: true, emissive: 0x9fc4d4, emissiveIntensity: 0.3 })), l = new THREE.PointLight(0xa8d0ff, 0, 5, 1.6);
        st.position.y = 0.14; l.position.y = 0.6; g.add(st, l); g.position.set(C.x, 0.03, C.z); map.scene.add(g);
        const H = (x, z, up) => V(x, world.current.heightAt(x, z) + up, z), pos = V(0, 0, 0), look = V(0, 0, 0);
        const near = p.pos.x === C.x && p.pos.z === C.z ? 1 : Math.hypot(p.pos.x - C.x, p.pos.z - C.z) || 1, dx = (p.pos.x - C.x) / near, dz = (p.pos.z - C.z) / near;
        const setMin = m => { stats.gameMinutes = m; };
        const outside = () => { p.pos.set(VIEW.x, VIEW.h, VIEW.z); };
        let T = 0;
        cinema.play({ shots: [
            { len: 9, free: true, text: '\u201cI am the watcher, here and now.\u201d', start: () => { p.facing = Math.atan2(C.x - p.pos.x, C.z - p.pos.z); player.playMove('kneel', 9, 'R'); }, step: (k, dt) => { T += dt; blue.opacity = 0.9 * ease(k * 1.6); l.intensity = 5 * ease(k * 1.6) * (0.75 + 0.25 * Math.sin(T * 2.1)); },
                eye: k => V(C.x - dz * (1.5 - k * 0.3) - dx * 0.9, 1.5 - k * 0.3, C.z + dx * (1.5 - k * 0.3) - dz * 0.9), look: V(C.x + dx * 0.35, 0.55, C.z + dz * 0.35) },
            { len: 17, map: 'eldoria', spawn: 'place:Thaloria', text: 'The years fold. The city changes its streets, and its kings, and its name for him.', start: outside, step: k => { outside(); setMin(day + 1440 + 6 * 60 + k * 3 * 1440); }, eye: k => { viewShot(k * 17, pos, look); return pos; }, look: k => { viewShot(k * 17, pos, look); return look; } },
            { len: 11, map: 'eldoria', text: 'And then, one morning like the others, it is dawn. The seam holds. The one who needs the key is not yet born.', start: () => { hold({ k: 0, weather: 'clear' }); p.pos.copy(H(1984, -1350, 0)); }, step: k => setMin(day + 4 * 1440 + (5.4 + k * 1.5) * 60), eye: k => H(1984 - k * 10, -1350 - k * 9, 21 - k * 5), look: V(1915, 30, -1420) },
            { len: 11, map: 'eldoria', title: ["Eldoria's Prophecy", 'The vigil begins'], step: k => setMin(day + 4 * 1440 + (6.9 + k * 0.5) * 60), eye: k => H(1974 - k * 3, -1359 - k * 3, 16 + k * 3), look: k => V(1915, 30 + ease(k) * 26, -1420) },
        ], onEnd: () => {
            free(); setMin(day + 1440 + 7 * 60); g.parent?.remove(g);
            const back = () => { p.pos.set(home.x, home.y, home.z); onEnd?.(); };
            if (world.id === 'tower') back(); else world.go('tower', 'door', null, null, back);
        } });
    }
    return { pulse, grey, condition, dawn };
}
