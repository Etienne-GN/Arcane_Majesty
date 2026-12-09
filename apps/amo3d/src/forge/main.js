// The Forge — a character creator for Arcane Majesty built from the game's own part library.
// Left rail: every slot. Centre: the live game model on a turntable. Right: the items and colours
// for the selected slot, role archetypes, body presets, preview poses and save/export controls.
import * as THREE from 'three';
import { createCharacter } from '../content/models/character.js';
import { settings, setSetting } from '../engine/settings.js';
import { BODY_PRESETS, DEFAULT_LOOK, HAND_ITEM, handSpec, normalizeLook } from '../content/models/look.js';
import { partDef } from '../content/models/parts/index.js';
import { talents as talentRules } from '@rules';
import { createDresser, SLOT_LABELS, RAIL_GROUPS, el, chipRow, textField, title } from './dresser.js';

// ?mode=create: the in-game creator — make your own hero (name, class, look) and begin a game. (2026-12-09: that is all the
// Forge is now — dressing any character, the cast and the villagers, happens in the Sculptor's Dress tab, opened from the
// Library; the dressing panels are shared: dresser.js. An old link without the mode goes to the Library.)
const CREATE = true;
if (new URLSearchParams(location.search).get('mode') !== 'create') location.replace(`library.html${location.hash}`);
const { CLASSES } = talentRules;

// ---------- scene ----------
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
stage.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x15111a);
scene.fog = new THREE.Fog(0x15111a, 8, 18);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x2a1e14, 1.1));
const key = new THREE.DirectionalLight(0xfff0d8, 2.6);
key.position.set(2.5, 4, 3);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.bias = -0.0006;
key.shadow.normalBias = 0.03;
Object.assign(key.shadow.camera, { left: -2, right: 2, top: 3, bottom: -1 });
scene.add(key);
const rim = new THREE.DirectionalLight(0x9a7aff, 1.6);
rim.position.set(-3, 2.5, -3);
scene.add(rim);
const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.16, 40), new THREE.MeshStandardMaterial({ color: 0x2a2430, roughness: 0.6 }));
plinth.position.y = -0.08;
plinth.receiveShadow = true;
scene.add(plinth);
const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 0.97, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf3d88b, transparent: true, opacity: 0.6 }));
ring.position.y = 0.005;
scene.add(ring);

function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// Turntable: drag to turn, wheel to zoom.
const view = { yaw: 0.5, pitch: 0.12, dist: 6.2, spin: true };
let drag = null;
// (a phone, 2026-11-26: two fingers pinch to zoom; the canvas keeps the touches — no page scroll or browser zoom)
const fingers = new Map(); let pinch = null;
renderer.domElement.style.touchAction = 'none';
renderer.domElement.addEventListener('pointerdown', e => {
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) { const [a, b] = [...fingers.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), dist: view.dist }; drag = null; return; }
    drag = { x: e.clientX, y: e.clientY }; view.spin = false; renderer.domElement.setPointerCapture(e.pointerId);
});
const lift = e => { fingers.delete(e.pointerId); if (fingers.size < 2) pinch = null; drag = null; };
renderer.domElement.addEventListener('pointerup', lift); renderer.domElement.addEventListener('pointercancel', lift);
renderer.domElement.addEventListener('pointermove', e => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && fingers.size === 2) { const [a, b] = [...fingers.values()]; view.dist = Math.max(1.6, Math.min(8, pinch.dist * pinch.d / Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])))); return; }
    if (!drag) return;
    view.yaw -= (e.clientX - drag.x) * 0.008;
    view.pitch = Math.max(-0.2, Math.min(0.8, view.pitch + (e.clientY - drag.y) * 0.004));
    drag = { x: e.clientX, y: e.clientY };
});
renderer.domElement.addEventListener('wheel', e => { e.preventDefault(); view.dist = Math.max(1.6, Math.min(8, view.dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });

// ---------- the character being made ----------
const clone = o => JSON.parse(JSON.stringify(o));
let def = { name: '', classId: 'mage', look: clone(DEFAULT_LOOK) };
let model = null, pose = 'idle', previewHand = 'R', selectedSlot = 'body';
const locks = new Set();

function disposeModel() {
    if (!model) return;
    scene.remove(model.root);
    model.root.traverse(o => { if (!o.isMesh) return; o.geometry?.dispose(); for (const m of [].concat(o.material)) m?.dispose?.(); });
    model = null;
}
function rebuild() {
    def.look = normalizeLook(def.look);
    disposeModel();
    model = createCharacter(def.look);
    model.setWeapons(handSpec(def.look.parts.right), handSpec(def.look.parts.left));
    model.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(model.root);
}
const rail = document.getElementById('slots'), box = document.getElementById('controls'), statusEl = () => document.getElementById('status');
const dresser = createDresser({ look: () => def.look, changed: full => { rebuild(); if (full) { renderRail(); renderSide(); } }, slot: () => selectedSlot, setSlot: s => { selectedSlot = s; renderRail(); renderSide(); } });

// ---------- rail ----------
function renderRail() {
    const top = rail.scrollTop;
    rail.textContent = '';
    for (const [group, slots] of RAIL_GROUPS) {
        rail.append(el('h3', {}, group));
        for (const slot of slots) {
            const row = el('div', { className: 'slotrow' });
            const button = el('button', { className: `slot${selectedSlot === slot ? ' active' : ''}`, type: 'button' });
            button.append(el('span', { className: 'name' }, SLOT_LABELS[slot]), el('span', { className: 'item' }, dresser.currentItem(slot)));
            button.onclick = () => {
                selectedSlot = slot; renderRail(); renderSide();
                const h = box.querySelector('#slot-heading'); if (h) box.scrollTop += h.getBoundingClientRect().top - box.getBoundingClientRect().top - 8;
            };
            const lock = el('button', { className: `lock${locks.has(slot) ? ' on' : ''}`, type: 'button', title: 'Lock this slot when randomizing' }, 'L');
            lock.onclick = e => { e.stopPropagation(); locks.has(slot) ? locks.delete(slot) : locks.add(slot); lock.classList.toggle('on', locks.has(slot)); };
            row.append(button, lock); rail.append(row);
        }
    }
    rail.scrollTop = top;
}

// ---------- side ----------
function identitySection() {
    const frag = document.createDocumentFragment();
    frag.append(el('h2', {}, 'Your hero'), textField('Name', def.name, v => { def.name = v; }), el('h2', {}, 'Class'));
    const blurb = el('div', { className: 'note' });
    const showBlurb = () => { const c = CLASSES[def.classId] ?? CLASSES.mage; blurb.textContent = `${c.blurb} Gifted: ${Object.entries(c.talents).filter(([, v]) => v === 'gifted').map(([k]) => title(k)).join(', ')}.`; };
    frag.append(chipRow(Object.keys(CLASSES).map(id => [id, CLASSES[id].name]), () => def.classId, v => { def.classId = v; showBlurb(); }), blurb);
    showBlurb();
    frag.append(el('h2', {}, 'Start from an archetype'), dresser.archetypeChips((lk, a) => { def.look = lk; if (!def.name.trim()) def.name = a.name; }));
    return frag;
}
function previewSection() {
    const frag = document.createDocumentFragment(), VIEWS = { front: 0, side: Math.PI / 2, back: Math.PI };
    frag.append(el('h2', {}, 'Preview'));
    frag.append(chipRow([['front', 'Front'], ['side', 'Side'], ['back', 'Back'], ['spin', 'Spin']], () => (view.spin ? 'spin' : ''), v => { if (v === 'spin') { view.spin = true; return; } view.spin = false; view.yaw = VIEWS[v]; }));
    frag.append(chipRow([['idle', 'Idle'], ['walk', 'Walk'], ['run', 'Run'], ['cast', 'Cast'], ['strike', 'Strike']], () => pose, v => { pose = v; }));
    frag.append(chipRow([['R', 'Right hand'], ['L', 'Left hand']], () => previewHand, v => { previewHand = v; }));
    return frag;
}
function actionsSection() {
    const frag = document.createDocumentFragment();
    frag.append(el('h2', {}, 'Ready?'));
    const row = el('div', { className: 'row' });
    const rnd = el('button', { type: 'button' }, 'Randomize'); rnd.onclick = () => { dresser.randomize(locks); rebuild(); renderRail(); renderSide(); };
    frag.append(el('h3', {}, 'Where you begin'));   // (docs/3d/WORLD_PLAN.md: a free choice; the other world is the harder road)
    frag.append(chipRow([['fields', 'The Emerald Fields — Eldoria'], ['vale', 'The Shadow-Vale — Nythoria'], ['thaloria', "Thaloria's inn"]], () => def.start ?? 'fields', v => { def.start = v; }));
    const go = el('button', { className: 'main', type: 'button' }, 'Begin your journey');
    go.onclick = () => {
        if (!def.name.trim()) { const s = statusEl(); if (s) s.textContent = 'Give your hero a name first.'; return; }
        try { localStorage.setItem('amo3d.newHero', JSON.stringify({ name: def.name.trim(), classId: def.classId, look: normalizeLook(def.look), start: def.start ?? 'fields' })); } catch { /* storage blocked */ }
        location.href = 'index.html?new=1&play=1&hero=new';
    };
    const back = el('button', { type: 'button' }, 'Back'); back.onclick = () => { location.href = 'index.html'; };
    row.append(rnd, go, back); frag.append(row, el('div', { id: 'status' }));
    return frag;
}
function renderSide() {
    const top = box.scrollTop;
    box.textContent = '';
    box.append(identitySection(), dresser.slotSection(), previewSection(), actionsSection());
    box.scrollTop = top;
}

// ---------- loop ----------
const timer = new THREE.Timer();
let t = 0;
renderer.setAnimationLoop(now => {
    timer.update(now);
    const dt = Math.max(0, Math.min(timer.getDelta(), 0.05));
    t += dt;
    if (view.spin) view.yaw += dt * 0.25;
    const cyc = (t % 1.2) / 1.2;
    const P = {
        idle: { speed: 0 }, walk: { speed: 2.2 }, run: { speed: 6, sprinting: true },
        cast: { speed: 0, castK: cyc }, strike: { speed: 0, strikeK: cyc },
    }[pose];
    model?.update(dt, { sprinting: false, hopK: null, ...P, castHand: previewHand, strikeHand: previewHand });
    const preset = BODY_PRESETS[def.look.body.preset] ?? BODY_PRESETS.adult_male;
    const focusY = 1.05 * preset.height * (def.look.body.height ?? 1);
    camera.position.set(Math.sin(view.yaw) * Math.cos(view.pitch) * view.dist, focusY + 0.1 + Math.sin(view.pitch) * view.dist, Math.cos(view.yaw) * Math.cos(view.pitch) * view.dist);
    camera.lookAt(0, focusY, 0);
    renderer.render(scene, camera);
});

document.getElementById('forge-sub').textContent = 'Make your hero';
rebuild();
renderRail();
renderSide();
function modelBounds() {
    if (!model) return null;
    const box = new THREE.Box3().setFromObject(model.root);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
        const v = new THREE.Vector3(x, y, z).project(camera);
        minX = Math.min(minX, (v.x * 0.5 + 0.5) * stage.clientWidth);
        maxX = Math.max(maxX, (v.x * 0.5 + 0.5) * stage.clientWidth);
        minY = Math.min(minY, (-v.y * 0.5 + 0.5) * stage.clientHeight);
        maxY = Math.max(maxY, (-v.y * 0.5 + 0.5) * stage.clientHeight);
    }
    return { minX, minY, maxX, maxY, w: stage.clientWidth, h: stage.clientHeight, world: box.getSize(new THREE.Vector3()).toArray() };
}

window.__forge = {
    get def() { return def; },
    get model() { return model; },
    rebuild,
    bounds: modelBounds,
    randomize: () => { dresser.randomize(locks); rebuild(); renderRail(); renderSide(); },
    setSlot: id => { selectedSlot = id; renderRail(); renderSide(); },
    setPart: (slot, id) => { const item = (slot === 'left' || slot === 'right') ? HAND_ITEM[id] : partDef(slot, id); if (item) dresser.selectItem(slot, item); },
    setPose: id => { pose = id; },
    setView: opts => Object.assign(view, opts),
    look: () => normalizeLook(def.look),
};

// Back to the game (the title's Workshop opens this page).
// the model the preview is built on: Classic, or New (v2: the shaped bodies, the clothes translated — v2/wardrobe.js);
// the same setting as Options › Display › Character models
{ const b = document.createElement('button'); const label = () => { b.textContent = `Model: ${settings.charModels === 'new' ? 'New' : 'Classic'}`; };
    b.style.cssText = 'position:absolute;left:96px;top:10px;z-index:5;padding:5px 10px;font:14px Georgia,serif;color:#f3e2b0;background:#120a06d8;border:1px solid #f3d88b66;border-radius:4px;cursor:pointer';
    b.onclick = () => { setSetting('charModels', settings.charModels === 'new' ? 'classic' : 'new'); label(); rebuild(); }; label();
    (document.getElementById('stage') ?? document.body).append(b); }
{ const a = document.createElement('a'); a.href = 'index.html'; a.textContent = '← Game'; a.style.cssText = 'position:absolute;left:10px;top:10px;z-index:5;padding:5px 10px;font:14px Georgia,serif;color:#f3e2b0;background:#120a06d8;border:1px solid #f3d88b66;border-radius:4px;text-decoration:none'; (document.getElementById('stage') ?? document.body).append(a); }   // inside the model view: clear of the rail on any layout
