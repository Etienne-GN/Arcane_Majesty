// The animation lab (0.64, dev server only): the hero (Eldrin's look) on a plain floor, driven by character.js update()
// with any state, frame by frame, so a review sheet can show a motion beat by beat from a fixed camera.
//   __anim.weapons(main, off)  — types as the game's handOf gives them ('sword', 'axe', 'staff'…, false = bare hands)
//   __anim.pose(state, { warm, dt }) — update() warm seconds (dt steps) with that state (speed, strikeK, move…)
//   __anim.view(name)          — 'side' | 'front' | 'quarter' | 'back'
import * as THREE from 'three';
import { createCharacter } from '../content/models/character.js';
import eldrinCast from '../content/cast/eldrin.json';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9aa4a8);
const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 100);
scene.add(new THREE.HemisphereLight(0xffffff, 0x556070, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(3, 6, 4); sun.castShadow = true; scene.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x7d8a6a }));
floor.receiveShadow = true; scene.add(floor);
for (let i = -3; i <= 3; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.002, 8), new THREE.MeshBasicMaterial({ color: 0x5d6a4a })); l.position.set(i * 0.5, 0.001, 0); scene.add(l); }

const hero = createCharacter(eldrinCast.look);
hero.root.rotation.order = 'YXZ';
scene.add(hero.root);
const VIEWS = { side: [3.6, 1.1, 0], front: [0, 1.1, 3.6], quarter: [2.6, 1.3, 2.6], back: [0, 1.2, -3.6], left: [-3.6, 1.1, 0] };
let view = 'side';
function render() { const [x, y, z] = VIEWS[view]; camera.position.set(x, y, z); camera.lookAt(0, 0.95, 0); renderer.render(scene, camera); }

window.__anim = {
    weapons(main, off = null) { hero.setWeapons(main ? { type: main } : false, off ? { type: off } : null); render(); return 1; },
    pose(state, { warm = 0.6, dt = 1 / 60 } = {}) {
        for (let t = 0; t < warm; t += dt) hero.update(dt, { speed: 0, sprinting: false, hopK: null, ...state });
        render(); return 1;
    },
    // a motion in n frames: state(k) for k from 0 to 1, each frame stepped (dt) from the last
    view(name) { view = name; render(); return 1; },
    // a grid on one canvas: rows [{ label, view, main, off, frames: [state…], warm }] — each frame posed from the last
    // (warm seconds of the first state before it), drawn in its own tile; labels over the tiles
    sheet(rows, { tw = 170, th = 230 } = {}) {
        const cols = Math.max(...rows.map(r => r.frames.length));
        renderer.setSize(cols * tw, rows.length * th + 0); renderer.setScissorTest(true);
        camera.aspect = tw / th; camera.updateProjectionMatrix();
        document.querySelectorAll('.lab').forEach(e => e.remove());
        rows.forEach((r, i) => {
            hero.setWeapons(r.main ? { type: r.main } : false, r.off ? { type: r.off } : null);
            hero.update(1 / 60, { speed: 0, sprinting: false, hopK: null, ...r.frames[0], strikeK: null, move: null, castK: null });
            for (let t = 0; t < (r.warm ?? 0.8); t += 1 / 60) hero.update(1 / 60, { speed: 0, sprinting: false, hopK: null, ...r.frames[0], strikeK: null, move: null, castK: null });
            r.frames.forEach((st, j) => {
                for (let t = 0; t < (r.step ?? 1 / 60); t += 1 / 60) hero.update(1 / 60, { speed: 0, sprinting: false, hopK: null, ...st });
                const [x, y, z] = VIEWS[r.view ?? 'side']; camera.position.set(x, y, z); camera.lookAt(0, 0.95, 0);
                const yy = (rows.length - 1 - i) * th;
                renderer.setViewport(j * tw, yy, tw, th); renderer.setScissor(j * tw, yy, tw, th); renderer.render(scene, camera);
            });
            const lab = document.createElement('div'); lab.className = 'lab'; lab.textContent = r.label;
            lab.style.cssText = `position:fixed;left:4px;top:${i * th + 2}px;font:12px sans-serif;color:#111;background:#fff8;padding:1px 4px`;
            document.body.append(lab);
        });
        renderer.setScissorTest(false); return 1;
    },
    reset() { hero.root.rotation.set(0, 0, 0); return 1; },
};
render();
