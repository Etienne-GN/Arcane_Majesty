// Villagers for region maps (the Crossroads, Port Silver, Iron Hollow, Duskmeet, Graywatch…): people built from the
// Forge's archetypes who stand at their post or stroll a little round it, and talk when you press G.
//   role 'merchant'  — opens the shop (npc.catalog: a CATALOGS key, e.g. 'armourer'; none = the general wares)
//   role 'innkeeper' — a room for the night (gold): health, mana and vigor restored, the clock to the next morning
//   anyone else      — one of their own lines (people[].lines), a different one each time
// Region JSON: "people": [{ "name", "role", "x", "z", "facing", "archetype", "colors", "wander", "lines", "catalog", "price" }]
import { personLook, villagerId } from '../people.js';
import * as THREE from 'three';
import { createCharacter, createCharacterSteps } from '../models/character.js';
import { ARCHETYPES } from '../models/archetypes.js';
import { gameClock as clockRules } from '@rules';

const ROLE_ARCH = { merchant: 'trader', innkeeper: 'civilian', guard: 'guard', soldier: 'soldier', miner: 'peasant', fisher: 'peasant', farmer: 'peasant', noble: 'noble', child: 'child', mage: 'mage' };

// (0.66 Raiment P6) the working folk in the new clothes too: a role's people take turns among these looks (unless one is named)
const ROLE_POOL = { villager: ['civilian', 'villager', 'peasant_f'], farmer: ['peasant', 'villager', 'peasant_f'], miner: ['peasant', 'blacksmith', 'blacksmith_f'], fisher: ['peasant', 'villager'], soldier: ['soldier', 'mercenary'] };
export function lookFor(p, i) {   // (the Forge's cast list reads it too)
    const pool = ROLE_POOL[p.role], A = ARCHETYPES[p.archetype ?? (pool ? pool[(i ?? 0) % pool.length] : ROLE_ARCH[p.role]) ?? 'civilian'] ?? ARCHETYPES.civilian;
    const base = JSON.parse(JSON.stringify(A.look ?? A));
    base.body = { ...(base.body ?? {}), ...(p.body ?? {}) };
    const skins = ['#e2b48f', '#c89a74', '#a8785a', '#f0c8a8', '#8a5e44'];
    if (!p.body?.skin) base.body.skin = skins[i % skins.length];
    for (const [slot, c] of Object.entries(p.colors ?? {})) if (base.parts?.[slot]) base.parts[slot].colors = { ...(base.parts[slot].colors ?? {}), ...c };
    if (p.hair) base.hair = { ...(base.hair ?? {}), ...p.hair };
    return base;
}

// Built a person at a time (engine/region.js yields between them: 59 bodies in one go were a 3 s hang on a PC when you
// came near New Ravenspire, 2026-12-10): the townsfolk list fills as they are made.
export function* createVillagersSteps(args) {
    const v = createVillagers({ ...args, defer: true });
    while (yield* v.addNextSteps()) yield 'villager';
    return v;
}

/* (0.69, a living world) the village day: the working folk walk home at night (to the door of the house nearest their
   post) and come back out in the morning — children at 20:00–7:00, the others 22:00–6:00, each a little apart. Guards,
   soldiers, innkeepers and merchants keep their posts. */
const GOES_HOME = { villager: [22, 6], farmer: [22, 6], miner: [22, 6], fisher: [21.5, 5.5], child: [20, 7] };
function doorOf(buildings, x, z) {
    let best = null, bd = 40;
    for (const b of buildings ?? []) {
        const c = Math.cos(-(b.ry ?? 0)), s = Math.sin(-(b.ry ?? 0)), lx = (x - b.x) * c - (z - b.z) * s, lz = (x - b.x) * s + (z - b.z) * c;
        const hw = (b.w ?? 6) / 2, hd = (b.d ?? 5) / 2, d = Math.hypot(Math.max(Math.abs(lx) - hw, 0), Math.max(Math.abs(lz) - hd, 0));
        if (d >= bd) continue;
        let px = Math.max(-hw, Math.min(hw, lx)), pz = Math.max(-hd, Math.min(hd, lz));
        if (Math.abs(lx) <= hw && Math.abs(lz) <= hd) { if (hw - Math.abs(lx) < hd - Math.abs(lz)) px = Math.sign(lx || 1) * hw; else pz = Math.sign(lz || 1) * hd; }
        const ox = Math.sign(px) * (Math.abs(px) >= hw - 1e-6 ? 0.5 : 0), oz = Math.sign(pz) * (Math.abs(pz) >= hd - 1e-6 ? 0.5 : 0);
        const wx = px + ox, wz = pz + oz, ci = Math.cos(b.ry ?? 0), si = Math.sin(b.ry ?? 0);
        bd = d; best = { x: b.x + wx * ci - wz * si, z: b.z + wx * si + wz * ci };
    }
    return best;
}
const inHours = (h, [a, b]) => a < b ? h >= a && h < b : h >= a || h < b;

export function createVillagers({ scene, map, people: defs, rng = Math.random, defer = false, buildings = null }) {
    const people = [];
    const lookOf = (d, i) => personLook(villagerId(map.id, defs, i), lookFor(d, i));   /* (their own layer, if they have one: content/people.js) */
    const makePerson = (d, i, model = createCharacter(lookOf(d, i))) => {
        const y = map.heightAt(d.x, d.z);
        model.root.position.set(d.x, y, d.z);
        model.root.rotation.y = d.facing ?? 0;
        scene.add(model.root);
        const id = `${map.id}_${d.name.toLowerCase().replace(/[^a-z]+/g, '_')}`;
        const npc = { id, name: d.name, isShop: d.role === 'merchant', catalog: d.catalog, dialogue: [{ speaker: d.name, text: d.greeting ?? (d.lines?.[0] ?? 'Welcome.') }] };
        const person = {
            model, pos: model.root.position, height: 2.2, shown: true, activity: 'work',
            home: { x: d.x, z: d.z, facing: d.facing ?? 0 }, wander: d.wander ?? 0, target: null, wait: rng() * 4, line: 0,
            night: GOES_HOME[d.role ?? 'villager'] && !d.catalog ? { hours: GOES_HOME[d.role ?? 'villager'].map(h => h + (rng() - 0.5) * 1.2), door: doorOf(buildings, d.x, d.z), state: 'out' } : null,
            r: { id, role: d.role ?? 'villager', npc },
        };
        // Quests first, whatever the role: talking counts for 'talk' steps, and a quest this person gives is offered
        // (2026-11-25: villagers' own conversations skipped the quest hook, so their quests were never offered)
        const questTalk = api => {
            const M = api.quests?.manager;
            if (!M) return false;
            M.onTalk(id);
            const q = M.offerFor(id, () => true);
            if (!q) return false;
            api.start([{ speaker: d.name, text: q.offer ?? q.description, choices: [{ text: `Accept — ${q.title}`, startQuest: q.id }, { text: 'Not now.' }] }]);
            return true;
        };
        if (d.role === 'innkeeper') person.r.onTalk = api => { if (!questTalk(api)) innTalk(api, d); };
        else if (d.role === 'merchant') person.r.onTalk = api => { if (!questTalk(api)) api.talk?.(); };
        else person.r.onTalk = api => { if (questTalk(api)) return; const L = d.lines?.length ? d.lines : ['Good day.']; api.start([{ speaker: d.name, text: L[person.line++ % L.length] }]); };
        return person;
    };
    let next = 0;
    const addNext = () => { if (next >= defs.length) return false; people.push(makePerson(defs[next], next)); next++; return true; };
    function* addNextSteps() { if (next >= defs.length) return false; const i = next++; const model = yield* createCharacterSteps(lookOf(defs[i], i)); people.push(makePerson(defs[i], i, model)); return true; }   // (a person over a few steps: their body's faces, its build, its clothes)
    if (!defer) while (addNext());

    function innTalk(api, d) {
        const price = d.price ?? 8, s = api.stats;
        api.start([{ speaker: d.name, text: d.greeting ?? `A bed and a hot meal for the night — ${price} gold.`, choices: [
            { text: `Take a room (${price} gold)`, onPick: () => {
                if ((s.gold ?? 0) < price) { api.hud.message(`You need ${price} gold for a room.`); return; }
                s.gold -= price;
                const now = s.gameMinutes ?? 0, h = clockRules.gameHour(now), toMorning = ((7 - h + 24) % 24 || 24) * 60;
                clockRules.advanceClock(s, toMorning * 60 * 1000 / clockRules.MINUTES_PER_REAL_SECOND / 60);
                s.health = s.maxHealth; s.mana = s.maxMana; if (s.maxVigor) s.vigor = s.maxVigor;
                api.hud.banner('You sleep through to the morning — rested');
                api.save?.();
            } },
            { text: 'Not tonight' },
        ] }]);
    }

    return {
        people, addNext, addNextSteps,
        update(dt, ctx = null) {
            const me = ctx?.player?.pos;
            for (const p of people) {
                // (2026-12-06, New Ravenspire at 11 fps on a Note 10+: 59 people, 232 draws of belts, buckles and blades) far
                // from you, a new body's small rigid pieces (its gear) are hidden — a few pixels each, one draw each — and
                // past 120 m it stops moving its limbs
                const d = me ? Math.hypot(p.pos.x - me.x, p.pos.z - me.z) : 0;
                if (p.gear === undefined) { p.gear = []; let skinned = false; p.model.root.traverse(o => { if (o.isSkinnedMesh) skinned = true; }); if (skinned) p.model.root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.visible) p.gear.push(o); });   /* (only what shows: a hidden stand-in stays hidden) */ p.gearOn = true; }
                const gearOn = d < 30;
                if (gearOn !== p.gearOn && p.gear.length) { p.gearOn = gearOn; for (const o of p.gear) o.visible = gearOn; }
                let speed = 0;
                const N = p.night, h = ctx?.hour;
                if (N?.door && h != null) {
                    const night = inHours(h, N.hours);
                    if (night && N.state === 'out') { N.state = 'going'; p.target = { ...N.door }; }
                    else if (!night && N.state !== 'out') { if (N.state === 'in') { p.pos.set(N.door.x, map.heightAt(N.door.x, N.door.z), N.door.z); p.model.root.visible = p.shown = true; } N.state = 'out'; p.target = { x: p.home.x, z: p.home.z }; }
                    if (N.state === 'in') continue;
                    if (N.state === 'going' && !p.target) { N.state = 'in'; p.model.root.visible = p.shown = false; continue; }
                }
                if (p.target && N && N.state !== 'out' || p.target && p.wander <= 0) {   /* (the walk home and back: no wandering on the way) */
                    const dx = p.target.x - p.pos.x, dz = p.target.z - p.pos.z, dd = Math.hypot(dx, dz);
                    if (dd < 0.4 || map.blockedAt(p.pos.x + dx / dd * 0.4, p.pos.z + dz / dd * 0.4, 0.3) === 'wall') { if (dd >= 0.4 && N?.state === 'out') p.pos.set(p.target.x, map.heightAt(p.target.x, p.target.z), p.target.z); p.target = null; if (!N || N.state === 'out') p.model.root.rotation.y = p.home.facing; }
                    else { speed = 1.2; p.pos.x += dx / dd * speed * dt; p.pos.z += dz / dd * speed * dt; p.model.root.rotation.y = Math.atan2(dx, dz); p.pos.y = map.heightAt(p.pos.x, p.pos.z); }
                } else if (p.wander > 0) {
                    if (!p.target && (p.wait -= dt) <= 0) { const a = rng() * 6.28, r = rng() * p.wander; p.target = { x: p.home.x + Math.cos(a) * r, z: p.home.z + Math.sin(a) * r }; }
                    if (p.target) {
                        const dx = p.target.x - p.pos.x, dz = p.target.z - p.pos.z, d = Math.hypot(dx, dz);
                        if (d < 0.3 || map.blockedAt(p.pos.x + dx / d * 0.4, p.pos.z + dz / d * 0.4, 0.3) === 'wall') { p.target = null; p.wait = 3 + rng() * 6; }
                        else { speed = 1.1; p.pos.x += dx / d * speed * dt; p.pos.z += dz / d * speed * dt; p.model.root.rotation.y = Math.atan2(dx, dz); p.pos.y = map.heightAt(p.pos.x, p.pos.z); }
                    }
                }
                if (d < 120) p.model.update(dt, { speed, sprinting: false, hopK: null });
            }
        },
        setVisible(v) { for (const p of people) p.model.root.visible = v; },
        nearestPerson(pos, within = 2.6) { let best = null, bd = within; for (const p of people) { if (p.shown === false) continue; const d = Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z); if (d < bd) { bd = d; best = p; } } return best; },
    };
}
