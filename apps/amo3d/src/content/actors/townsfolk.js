// Thaloria's people — amo's townsfolk (data/townsfolk: 41 residents, roles, homes, work, evenings,
// patrols, the named NPCs) with amo's schedules (systems/schedules.js whereAt: where each person is
// at any game minute, walking amo's routes). Positions are amo pixels on the city grid → metres here
// (1 tile = 32 px = 1 m). Looks come from the role (+ a stable hash of the resident). People near the
// player get the full character model; farther ones a cheap two-piece figure in their colours.
import { personLook, residentId } from '../people.js';
import * as THREE from 'three';
import { townsfolk as TF, schedules as SCH } from '@rules';
import { createCharacter } from '../models/character.js';
import { flat } from '../../engine/lib.js';

const NEAR = 24, FAR = 160;
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const pick = (arr, h, salt = 0) => arr[(h >>> salt) % arr.length];
const SKIN = ['#f1c9a5', '#e2b48f', '#c98f6a', '#a8704a', '#7a4e32'];
const HAIR = ['#1a1410', '#3a2418', '#5a3a22', '#8a5a2a', '#d9b25a', '#a8452a', '#8a8a8a'];

// (2026-12-06, TODO §4 "Townsfolk built from the archetypes and new parts") the new garments, by trade and rank — worn over
// the role's outfit (look.wear: one part per slot): aprons at the smithy, the inn and the stalls, vests and pouches on the
// traders, breeches and rope belts on the labourers, the sergeant's brigandine, gorgets and kettle hats on the watch,
// a vestment on the priest, gowns, amulets and capes on the nobility.
const C = c => ({ primary: c, dark: c, trim: '#b89a5a' });
function garmentsFor(r, h) {
    const W = {}, by = (k, n) => (h >>> k) % n;
    const id = r.id;
    if (id === 'smith') Object.assign(W, { torso: { id: 'apron', colors: C('#4a3424') }, legs: { id: 'breeches', colors: C('#3a3430') } });
    else if (id === 'innkeeper') Object.assign(W, { torso: { id: 'apron', colors: C('#d8d0c0') }, waist: { id: 'pouches', colors: C('#5a3a22') } });
    else if (id === 'alchemist') Object.assign(W, { torso: { id: 'apron', colors: C('#5a6a4a') }, neck: { id: 'amulet', colors: C('#8ad0c0') } });
    else if (id === 'thaloria_cartographer') Object.assign(W, { torso: { id: 'vest', colors: C('#3a4a5a') }, cape: { id: 'short_cape', colors: C('#5a4a3a') } });
    else if (id === 'sergeant') Object.assign(W, { torso: { id: 'brigandine', colors: C('#5a2a2a') }, neck: { id: 'gorget', colors: C('#9aa0a8') }, headgear: { id: 'kettle_hat', colors: C('#8a9098') }, waist: { id: 'tassets', colors: C('#8a9098') } });
    else if (id === 'lady') Object.assign(W, { torso: { id: 'gown', colors: C(pick(['#5a2a6a', '#2a3a6a', '#6a1a2a'], h, 4)) }, neck: { id: 'amulet', colors: C('#d8b84a') } });
    else if (id === 'lord') Object.assign(W, { cape: { id: 'short_cape', colors: C('#2a1a2a') }, neck: { id: 'amulet', colors: C('#d8b84a') } });
    else if (id === 'priest') Object.assign(W, { torso: { id: 'vestment', colors: C('#e8e0d0') } });
    else switch (r.role) {
        case 'merchant': W.waist = { id: 'pouches', colors: C('#5a3a22') }; if (by(6, 2)) W.torso = { id: by(8, 2) ? 'vest' : 'apron', colors: C(pick(['#6a4a2a', '#2a4a3a', '#d8d0c0'], h, 9)) }; break;
        case 'labourer': W.legs = { id: 'breeches', colors: C('#4a4038') }; W.waist = { id: 'rope_belt', colors: C('#a8905a') }; break;
        case 'guard': W.neck = { id: 'gorget', colors: C('#9aa0a8') }; if (by(5, 2)) { W.headgear = { id: 'kettle_hat', colors: C('#8a9098') }; W.waist = { id: 'tassets', colors: C('#8a9098') }; } break;
        case 'priest': W.waist = { id: 'rope_belt', colors: C('#c8b890') }; if (by(7, 2)) W.neck = { id: 'amulet', colors: C('#c8a050') }; break;
        case 'noble': if (by(4, 2)) W.cape = { id: by(6, 2) ? 'fur_cloak' : 'short_cape', colors: C(pick(['#3a2a1a', '#2a2a3a', '#4a1a1a'], h, 3)) }; break;
        case 'beggar': W.waist = { id: 'rope_belt', colors: C('#7a6a4a') }; break;
        case 'drunk': W.torso = { id: 'vest', colors: C('#5a3a22') }; break;
    }
    // and a finish on what they wear on top: the nobility's embroidery, the watch's studs, the poor's wear
    const fin = r.role === 'noble' ? (by(10, 2) ? 'embroidered' : 'trimmed') : r.role === 'guard' && by(11, 2) ? 'studded' : ['beggar', 'drunk', 'labourer'].includes(r.role) ? 'worn' : r.role === 'merchant' && by(12, 3) === 0 ? 'trimmed' : null;
    if (fin) W.finish = fin;
    return W;
}

export function lookFor(r) {   // (the Forge's cast list reads it too)
    const l = lookOf(r), W = garmentsFor(r, hash(r.id)), fin = W.finish; delete W.finish; l.wear = W;
    if (fin) l.finish = fin;
    if (r.id === 'lady') { l.body = { ...(l.body ?? {}), preset: 'adult_female' }; l.facialHair = { style: 'none', color: l.hair.color }; }
    return l;
}
function lookOf(r) {
    const h = hash(r.id), hair = pick(HAIR, h, 3);
    const base = {
        skin: pick(SKIN, h), eyes: pick(['#5a7ab0', '#6a5a3a', '#4a8a5a', '#3a3a4a'], h, 7),
        hair: { style: pick(['short', 'tousled', 'long', 'ponytail', 'braids', 'bald'], h, 5), color: hair },
        facialHair: { style: r.role === 'child' ? 'none' : pick(['none', 'none', 'stubble', 'beard', 'moustache'], h, 9), color: hair },
        build: { height: 0.94 + ((h >>> 11) % 10) * 0.012, width: 0.92 + ((h >>> 13) % 10) * 0.02 },
    };
    const o = (style, coat, collar, extra = {}) => ({ ...base, outfit: { style, coat, collar, trim: '#b89a5a', vest: '#2a2420', shirt: '#d8d0c0', pants: '#3a3430', leather: '#5a3a22', leatherDark: '#3a2618' }, ...extra });
    switch (r.role) {
        case 'guard': return o('armour', '#2f4a7a', '#1f3050', { headgear: { type: 'helmet', color: '#9aa0a8' }, cape: true });
        case 'priest': return o('robe', '#e8e0d0', '#c8a050', { hood: (h & 1) === 1, hoodColor: '#e8e0d0' });
        case 'noble': return o('longcoat', pick(['#5a2a6a', '#2a4a3a', '#6a1a2a', '#2a3a6a'], h, 2), '#2a1a2a', { cape: (h & 2) === 2 });
        case 'child': {
            const l = o('tunic', pick(['#c86a3a', '#3a8ac8', '#6aa83a', '#c8a83a'], h, 2), '#5a3a22');
            // (2026-11-26: a boy or a girl; the child's height comes from the preset — the build's 0.68 shrank them twice)
            l.build = { height: 0.94 + ((h >>> 11) % 10) * 0.012, width: 1 };
            l.body = { preset: (h >>> 4) & 1 ? 'child_female' : 'child_male' };
            return l;
        }
        case 'beggar': return o('robe', '#5a4a3a', '#3a2a1a', { hood: true, hoodColor: '#4a3a2a' });
        case 'drunk': return o('tunic', '#7a5a3a', '#4a3a22');
        case 'merchant': return o('tunic', pick(['#8a5a2a', '#2a6a5a', '#6a2a2a', '#4a4a6a'], h, 2), '#3a2a1a');
        default: return o('tunic', pick(['#6a5a4a', '#5a5a52', '#4a5a3a'], h, 2), '#3a2a1a');
    }
}

// remap(x, z) → [x, z]: their spots (amo's 2D tiles) moved into a rebuilt city; heightAt: its ground (they walk the hill).
export function createTownsfolk({ scene, W, H, resolve = null, mapId = 'thaloria', remap = null, heightAt = null, route = null }) {
    const town = TF.getTown('thaloria');
    const toX = px => px / 32 - W / 2, toZ = py => py / 32 - H / 2;
    const FACING = { down: 0, up: Math.PI, right: Math.PI / 2, left: -Math.PI / 2 };
    const labels = document.createElement('div');
    labels.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden';
    document.body.append(labels);

    const people = town.residents.map(r => {
        const raw = lookFor(r), look = personLook(residentId(r), raw);   /* (their own layer, if they have one: content/people.js) */
        // The far figure: a body and a head in the person's colours (two meshes) — from the game's own look (raw: the old fields)
        const far = new THREE.Group();
        const bodyH = 1.5 * raw.build.height;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * raw.build.width, 0.26 * raw.build.width, bodyH, 6).translate(0, bodyH / 2, 0), flat(raw.outfit.coat));
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5).translate(0, bodyH + 0.12, 0), flat(raw.hood ? (raw.hoodColor ?? raw.outfit.collar) : raw.skin));
        body.castShadow = true;
        far.add(body, head);
        far.visible = false;
        scene.add(far);
        let label = null;
        if (r.npc) {
            label = document.createElement('div');
            label.textContent = r.npc.name.replace(/^./, c => c.toUpperCase());
            label.style.cssText = 'position:absolute;left:0;top:0;font:calc(15px * var(--ui, 1)) Georgia,serif;color:#f3e2b0;text-shadow:0 1px 3px #000;opacity:0;transition:opacity .3s;white-space:nowrap';
            labels.append(label);
        }
        return { r, look, far, model: null, pos: new THREE.Vector3(), facing: 0, speed: 0, shown: false, label, height: bodyH + 0.5 };
    });

    function ensureModel(p) {
        if (p.model) return p.model;
        p.model = createCharacter(p.look);
        p.model.setWeapons(p.r.role === 'guard' ? { type: 'spear', accent: 0x2f4a7a } : { type: 'fists' }, null);
        p.model.root.rotation.order = 'YXZ';
        scene.add(p.model.root);
        return p.model;
    }

    const tmp = new THREE.Vector3();
    let off = 0;   /* (where the next frame's update starts, when the last one ran out of time) */
    return {
        people,
        update(dt, ctx) {
            const minutes = ctx.minutes ?? 600, P = ctx.player.pos;
            /* (2026-12-10: ~3 ms a frame at most — when the hour turns, a town's people all ask for new routes at once, ~25 ms
               in one frame; whoever is not reached waits a frame, and the next frame starts from them) */
            const t0 = performance.now(), n = people.length;
            for (let i = 0; i < n; i++) {
                if (i > 0 && performance.now() - t0 > 3) { off = (off + i) % n; break; }
                const p = people[(off + i) % n];
                const w = SCH.whereAt(p.r, minutes, town);
                const out = !w || w.mapId !== mapId || !w.visible;
                if (out) {
                    p.shown = false; p.far.visible = false;
                    if (p.model) p.model.root.visible = false;
                    if (p.label) p.label.style.opacity = 0;
                    continue;
                }
                let tx = toX(w.x), tz = toZ(w.y);
                if (remap) [tx, tz] = remap(tx, tz, w.moving);   // (walking: kept to the streets)
                if (w.moving && route && p.shown) {   // a real walk: along the streets to where the schedule will stop, at a walking pace
                    if (!p.path) {
                        let dest = w; for (let m = minutes + 1; m < minutes + 120; m++) { const w2 = SCH.whereAt(p.r, m, town); if (!w2 || w2.mapId !== mapId || !w2.visible || !w2.moving) { if (w2 && w2.mapId === mapId && w2.visible) dest = w2; break; } dest = w2; }
                        let [dx2, dz2] = [toX(dest.x), toZ(dest.y)]; if (remap) [dx2, dz2] = remap(dx2, dz2, false);
                        p.path = route(p.pos.x, p.pos.z, dx2, dz2); p.pathI = 0;
                    }
                    let step = 1.35 * dt;
                    while (step > 0 && p.pathI < p.path.length) {
                        const [qx, qz] = p.path[p.pathI], ddx = qx - p.pos.x, ddz = qz - p.pos.z, dd = Math.hypot(ddx, ddz);
                        if (dd <= step) { p.pos.x = qx; p.pos.z = qz; step -= dd; p.pathI++; } else { p.pos.x += ddx / dd * step; p.pos.z += ddz / dd * step; step = 0; }
                    }
                    if (Math.hypot(tx - p.pos.x, tz - p.pos.z) > 80) { p.pos.set(tx, 0, tz); p.path = null; }   // (far behind — a skip of time: there already)
                    const nx = p.pathI < p.path?.length ? p.path[p.pathI] : [p.pos.x, p.pos.z];
                    tx = nx[0]; tz = nx[1];
                } else if (!w.moving) p.path = null;
                if (!p.shown || (!p.path && Math.hypot(tx - p.pos.x, tz - p.pos.z) > 4)) p.pos.set(tx, 0, tz);   // appear / out of a door: no sliding
                // amo's spots sit on 2D tiles; a few fall inside our 3D houses' walls — step out of them.
                if (resolve) { resolve(p.pos, 0.3); }
                const dx = tx - p.pos.x, dz = tz - p.pos.z, d = Math.hypot(dx, dz);
                if (!p.path) { const k = Math.min(1, dt * 6); p.pos.x += dx * k; p.pos.z += dz * k; }   // (on a route the walk above moves them)
                const walking = p.path ? p.pathI < p.path.length : w.moving;
                p.speed += ((walking ? (p.path ? 1.35 : Math.min(3, d / Math.max(dt, 1e-3) * 0.3 + 1.6)) : 0) - p.speed) * Math.min(1, dt * 5);
                const want = walking && d > 0.01 ? Math.atan2(dx, dz) : typeof w.facing === 'number' ? w.facing : FACING[w.facing] ?? p.facing;
                const diff = ((((want - p.facing) + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
                p.facing += diff * Math.min(1, dt * 8);
                // Keep a body's width from the player (nobody walks through you).
                const px = p.pos.x - P.x, pz = p.pos.z - P.z, pd = Math.hypot(px, pz);
                if (pd < 0.75 && pd > 1e-3) { p.pos.x = P.x + (px / pd) * 0.75; p.pos.z = P.z + (pz / pd) * 0.75; }
                if (heightAt) p.pos.y = heightAt(p.pos.x, p.pos.z);
                p.shown = true;
                p.activity = w.activity;
                const dP = Math.hypot(p.pos.x - P.x, p.pos.z - P.z), near = dP < NEAR;
                p.far.visible = !near && dP < FAR;   // (beyond FAR: not drawn at all — a figure at 300 m is a pixel, and a draw call)
                if (!near) { p.far.position.copy(p.pos); p.far.rotation.y = p.facing; if (p.model) p.model.root.visible = false; }
                else {
                    const m = ensureModel(p);
                    m.root.visible = true;
                    m.root.position.copy(p.pos);
                    m.root.rotation.y = p.facing;
                    m.update(dt, { speed: p.speed, sprinting: false, hopK: null });
                }
                if (p.label) {
                    tmp.set(p.pos.x, p.pos.y + p.height, p.pos.z).project(ctx.camera);   // (above the head where they stand: the ground is not at 0 in the open world)
                    const close = Math.hypot(p.pos.x - P.x, p.pos.z - P.z) < 9 && tmp.z < 1;
                    p.label.style.opacity = close ? 1 : 0;
                    p.label.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px, ${(-tmp.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -100%)`;
                }
            }
        },
        setVisible(v) { labels.style.display = v ? '' : 'none'; },
        // Anyone close enough to talk to (named people first).
        nearestPerson(pos, within = 2.2) {
            let best = null, bd = within;
            for (const p of people) if (p.shown) { const d = Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) - (p.r.npc ? 0.4 : 0); if (d < bd) { bd = d; best = p; } }
            return best;
        },
        nearestNamed(pos, within = 2.4) {
            let best = null, bd = within;
            for (const p of people) if (p.shown && p.r.npc) { const d = Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z); if (d < bd) { bd = d; best = p; } }
            return best;
        },
    };
}
