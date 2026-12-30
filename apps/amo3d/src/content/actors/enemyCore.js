import { scaleToLevel } from '../world/bands.js';
import { sfx } from '../../engine/sfx.js';
// Shared enemy core: everything an enemy does with amo's rules, apart from its body and its AI.
//   stats      — ENEMY_TYPES[type] (health, damage, speed, sight, attackRange, xpReward, lootTable)
//   hit        — affinities (fire etc.), statuses (STATUS_DEFS: dots, stuns, slows, damageTakenMult)
//   death      — XP (onKill) and the lootTable roll (dropLoot), then a respawn timer
//   nameplate  — name + health bar over its head while it is engaged or hurt
// Actors (wolf.js…) supply a model, an AI step and an animation, and call these.
import * as THREE from 'three';
import { enemies, enemyAffinities, statuses, elites as EL, tradeSkills, armoury } from '@rules';
// How long a slain creature's body lies: as long as its hides wait to be skinned (gathering.js addCarcass).
export const CORPSE_S = tradeSkills.CARCASS_S;
import { attachCaster } from './enemyMagic3d.js';
import { settings } from '../../engine/settings.js';
// A loot table rolled into item ids (online: the zone's host rolls once, the server shares them out).
export const rollIds = (table, rng = Math.random) => (table ?? []).filter(e => rng() < e.chance).map(e => e.id);

const { ENEMY_TYPES } = enemies;
const { affinityMult, affinityOf } = enemyAffinities;
const { STATUS_DEFS } = statuses;
export const PX = 32;

let plateLayer = null;
const PLATE_R = 30;   // a creature's name and health show within this of the camera (or once you have hit it)
const allPlates = [];
// On a map change: blank every plate (only the current map's actors update theirs).
export function hideAllPlates() { for (const p of allPlates) p.style.opacity = 0; }
// Once a frame, after the current map has updated: any plate whose creature did not update this frame (one
// left behind on another map) is hidden.
let plateFrame = 0;
export function sweepPlates() { for (const p of allPlates) if (p._f !== plateFrame && p.style.opacity !== '0') p.style.opacity = 0; plateFrame++; }
function plates() {
    if (!plateLayer) {
        plateLayer = document.createElement('div');
        plateLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden';
        document.body.append(plateLayer);
    }
    return plateLayer;
}
// Every living core by its position vector (the same Vector3 its actor moves): the style skills reach a creature's
// statuses and knockback through it (coreOf(h.pos)), whatever kind of body it has.
const registry = new WeakMap();
export const coreOf = pos => registry.get(pos) ?? null;
// Aether Sight is open (game/sight.js): what hides shows itself
export const SIGHT = { on: false };
export const registerCore = (pos, core) => registry.set(pos, core);   // an alias (the open world's stamped places: a creature seen at world coordinates)
export function setPlatesVisible(v) { if (plateLayer) plateLayer.style.display = v ? '' : 'none'; }

// elite: { affixes, rareDrop } — amo's elites (data/elites.js): eliteStats (×2.5 health, ×1.4 damage, ×3 XP),
// a second loot roll and a rare regional drop, a gold nameplate; swift = permanently hastened, warded = a mana
// ward every 20 s, vampiric = heals 30% of what it deals (onDealt); arcane fires a bolt every 6 s at whoever it fights, thorned turns 15% of every blow back on the striker (amo's
// 3D creatures have no spell kits yet).
// The level of the land where a creature is made (the open world sets it while it builds a place or spawns wildlife: bands.js)
let levelCtx = null;
export function setLevelContext(fn) { levelCtx = fn; }
export function createEnemyCore({ type, name, pos, rng = Math.random, respawnS = 20, def = null, elite = null, levelled = true }) {   /* levelled: false — its own strength everywhere (Malphas) */
    const BASE0 = def ?? ENEMY_TYPES[type], land = levelled && BASE0 && levelCtx, home = { x: pos.x, z: pos.z }, L = land ? land(home.x, home.z) : null;
    const jit = L ? Math.round((rng() - 0.5) * 2) : 0, levelNow = () => Math.max(1, Math.min(50, land(home.x, home.z) + jit));
    const BASE = L ? scaleToLevel(BASE0, levelNow()) : BASE0;   // (±1 round the land's level)   // def: a creature amo keeps outside ENEMY_TYPES (its boss)
    const DEF = elite ? { ...BASE, ...EL.eliteStats({ health: BASE.health, damage: BASE.damage, xpReward: BASE.xpReward }) } : BASE;
    const family = affinityOf(type);
    const s = { hp: DEF.health, fx: {}, dead: false, deadT: 0, flash: 0, seen: false, engaged: false, by: new Set(), byMe: false };
    let lastCtx = null;

    const plate = document.createElement('div');
    plate.style.cssText = 'position:absolute;left:0;top:0;opacity:0;transition:opacity .3s;white-space:nowrap;text-align:center';
    const label = document.createElement('div');
    label.style.cssText = 'font:calc(15px * var(--ui, 1)) Georgia,serif;color:#f0e6d2;text-shadow:0 1px 3px #000;letter-spacing:.06em';
    const named = (elite?.boss ? (elite.affixes.length ? `${name} (${elite.affixes.map(a => EL.AFFIX_LABELS[a]).join(', ')})` : name) : elite ? `Elite ${name} — ${elite.affixes.map(a => EL.AFFIX_LABELS[a]).join(', ')}` : name) + (family.family ? ` · ${family.family[0].toUpperCase()}${family.family.slice(1)}` : '');
    const relabel = () => { label.textContent = DEF.level ? `Lv ${DEF.level} · ${named}` : named; }; relabel();
    if (elite) { label.style.color = '#ffd76a'; }
    const barBox = document.createElement('div');
    barBox.style.cssText = `width:${elite ? 130 : 100}px;height:6px;margin:3px auto 0;border:1px solid ${elite ? '#ffd76a' : '#eee6d288'};border-radius:4px;background:#0009;overflow:hidden`;
    const bar = document.createElement('div');
    bar.style.cssText = 'height:100%;width:100%;background:linear-gradient(90deg,#8a2a1a,#e06a4a)';
    barBox.append(bar);
    plate.append(label, barBox);
    plates().append(plate);
    allPlates.push(plate);

    // the land's level moved (the story's road follows the hero: bands.js): an unhurt creature, not yet fighting, takes it
    let fitT = rng();
    function refit(dt) {
        if (!L || (fitT -= dt) > 0) return; fitT = 1;
        if (s.engaged || s.hp !== DEF.health || net.puppet) return;
        const n = levelNow(); if (n === DEF.level) return;
        const B = scaleToLevel(BASE0, n); Object.assign(DEF, { level: n, health: B.health, damage: B.damage, xpReward: B.xpReward }, elite ? EL.eliteStats(B) : null);
        s.hp = DEF.health; relabel();
    }
    const fxMult = field => Object.keys(s.fx).reduce((m, id) => m * (STATUS_DEFS[id]?.[field] ?? 1), 1);
    const stunned = () => Object.keys(s.fx).some(id => STATUS_DEFS[id]?.stunned);

    function addStatus(id, ms) {
        const def = STATUS_DEFS[id];
        if (!def || family.immune.includes(id)) return;
        const cur = s.fx[id];
        s.fx[id] = { left: Math.max(cur?.left ?? 0, (ms ?? def.duration) / 1000), tick: cur?.tick ?? 0 };
    }

    // Online (Phase 6.3): the map's host runs this creature; everyone else holds a puppet (net.puppet) whose hits
    // go to the host (net.sendHit). (0.67 M3) On its death the host rolls the drops once and tells the server who
    // fought it (s.by, s.byMe); the server hands out XP — a share each to the fighters and their party near
    // (credit(k)) — and the drops by a Need / Greed / Pass roll.
    const net = { puppet: false, networked: false, sendHit: null, onDied: null, onKill: null };   /* onKill: the game's, for a creature not yet ticked (no ctx) */
    function reward(ctx, k = null) {   /* k: an online share of the XP (credit): XP only, the drops go by the roll */
        (ctx?.onKill ?? net.onKill)?.(Math.round(DEF.xpReward * (k ?? 1)), pos.clone().setY(pos.y + 1.6), type, { isElite: !!elite });
        if (k != null) return;
        ctx?.dropLoot?.(DEF.lootTable, pos.clone(), rng);
        if (elite) { ctx?.dropLoot?.(DEF.lootTable, pos.clone(), rng); if (elite.rareDrop) ctx?.dropLoot?.([{ id: elite.rareDrop, chance: 1 }], pos.clone(), rng); }
        const arm = armoury.armourDrop(DEF.level ?? 1, { elite: !!elite, rand: rng });   /* (0.66 Armoury: a rolled piece now and then; named ones from high elites) */
        if (arm.length) ctx?.dropLoot?.(arm, pos.clone(), rng);
    }
    function die(ctx) {
        if (s.dead) return;
        s.dead = true; s.deadT = 0; s.hp = 0; s.fx = {};
        if (!net.networked) reward(ctx);
        else net.onDied?.({ by: [...s.by], me: s.byMe, loot: [...rollIds(DEF.lootTable, rng), ...(elite ? [...rollIds(DEF.lootTable, rng), ...(elite.rareDrop ? [elite.rareDrop] : [])] : []), ...rollIds(armoury.armourDrop(DEF.level ?? 1, { elite: !!elite, rand: rng }), rng)] });
    }

    // element: the hit's element for amo's affinity table (fireballs pass burnMs → 'fire').
    function hit(dmg, from, burnMs, ctx = lastCtx, status = null, element = burnMs ? 'fire' : null, attacker = null) {
        if (s.dead) return 'handled';
        if (net.puppet) {   // not ours to run: the host applies it (and shows the true health)
            net.sendHit?.({ dmg, burnMs, status, element, from: from ? { x: from.x, y: from.y, z: from.z } : null });
            s.flash = 0.2; s.seen = true;
            return 'handled';
        }
        if (attacker) s.by.add(attacker); else s.byMe = true;
        if (elite?.affixes.includes('thorned') && !attacker && ctx?.hurtPlayer) {   // thorns: part of your blow comes back
            const back = Math.min(25, Math.max(1, Math.round(dmg * 0.15)));   // capped: a huge blow never kills you on the thorns
            if (from && Math.hypot(from.x - pos.x, from.z - pos.z) < 4) ctx.hurtPlayer(back, pos);
        }
        const many = s.by.size + (s.byMe ? 1 : 0), tough = elite && many > 1 ? 1 / (1 + 0.6 * (many - 1)) : 1;   /* (0.67) an elite or boss fought by several stands up to them */
        const amount = settings.god && !attacker ? 9999 : Math.max(1, Math.round(dmg * tough * (element ? affinityMult(type, element) : 1) * fxMult('damageTakenMult')));   // god mode: every blow of yours lands for 9999
        if (burnMs) addStatus('burning', burnMs);
        if (status) addStatus(status.id, status.ms);
        s.hp -= amount;
        s.flash = 0.2;
        sfx.hit();
        s.seen = true;
        ctx?.floater(pos.clone().setY(pos.y + 1.5), `${amount}${burnMs ? ' 🔥' : ''}`, '#ff8a4a');
        if (s.hp <= 0) die(ctx);
        return 'handled';
    }

    // Ticks statuses; returns true while the body should keep updating.
    function tick(dt, ctx) {
        lastCtx = ctx;
        s.flash = Math.max(0, s.flash - dt);
        if (s.dead) { s.deadT += dt; if (api.caster?.casting) api.caster.interrupt(); return false; }
        refit(dt);
        if (elite?.affixes.includes('arcane') && s.engaged && !net.puppet && (s.boltT = (s.boltT ?? 4) - dt) <= 0) {   // an arcane bolt at the player
            s.boltT = 6;
            const P = ctx.player.pos;
            if (!ctx.player.dead && Math.hypot(P.x - pos.x, P.z - pos.z) < 14) {
                ctx.fx?.fire?.emit?.({ x: pos.x, y: pos.y + 1.6, z: pos.z, vx: (P.x - pos.x) * 2, vy: 1, vz: (P.z - pos.z) * 2, life: 0.4, size: [0.5, 0.1], c0: [0.6, 0.4, 1, 1], c1: [0.3, 0.1, 1, 0] });
                ctx.floater?.(P.clone().setY(P.y + 2.4), 'arcane bolt', '#b89aff');
                ctx.hurtPlayer(Math.round(DEF.damage * 0.6), pos);
            }
        }
        if (elite) {
            if (elite.affixes.includes('swift') && !s.fx.hastened) s.fx.hastened = { left: Infinity, tick: 0 };
            if (elite.affixes.includes('warded') && (s.wardT = (s.wardT ?? 0) - dt) <= 0) { s.wardT = 20; addStatus('mana_ward'); }
        }
        for (const [id, f] of Object.entries(s.fx)) {
            const B = STATUS_DEFS[id];
            f.left -= dt;
            if (B?.regenAmt && s.hp < DEF.health) {   // Mend (enemy magic): health back over time
                f.regen = (f.regen ?? 0) + dt * 1000;
                while (f.regen >= (B.regenInterval ?? 1000)) { f.regen -= B.regenInterval ?? 1000; s.hp = Math.min(DEF.health, s.hp + B.regenAmt); }
            }
            if (B?.dotDmg) {
                f.tick += dt * 1000;
                if (f.tick >= B.dotInterval) {
                    f.tick -= B.dotInterval;
                    s.hp -= B.dotDmg;
                    ctx.floater(pos.clone().setY(pos.y + 1.4), `${B.dotDmg}`, `#${(B.tint ?? 0xffb070).toString(16).padStart(6, '0')}`);
                    if (s.hp <= 0) { die(ctx); return false; }
                }
            }
            if (f.left <= 0) delete s.fx[id];
        }
        if (s.push) {   // thrown back (a haymaker, a windmill): slides, stopped by walls
            const m = ctx.map, nx = pos.x + s.push.x * dt, nz = pos.z + s.push.z * dt;
            if (!m?.blockedAt || m.blockedAt(nx, nz, 0.4, pos.y) !== 'wall') { pos.x = nx; pos.z = nz; } else s.push.x = s.push.z = 0;
            const k = Math.exp(-dt * 7); s.push.x *= k; s.push.z *= k;
            if (Math.hypot(s.push.x, s.push.z) < 0.3) s.push = null;
        }
        if (api.caster) {   // enemy magic: its body is found once (for the height of its rings and bubbles)
            if (!api.caster.root) api.caster.root = (ctx.map?.hittables ?? []).find(h => h.pos === pos)?.root ?? null;
            api.caster.tick(dt, ctx);
        }
        if (s.fx.burning && rng() < dt * 25) ctx.fx.fire.emit({ x: pos.x + (rng() - 0.5) * 0.5, y: pos.y + 0.5 + rng() * 0.4, z: pos.z + (rng() - 0.5) * 0.5,
            vx: 0, vy: 1 + rng(), vz: 0, life: 0.45, size: [0.3, 0.05], c0: [1, 0.6, 0.15, 0.9], c1: [0.8, 0.15, 0.02, 0] });
        return true;
    }

    const tmp = new THREE.Vector3();
    function updatePlate(camera, height, hide = false) {
        plate._f = plateFrame;
        const near = s.byMe || camera.position.distanceToSquared(pos) < PLATE_R * PLATE_R;   /* (2026-12-06: a Mana-Scented East Road had 23 plates up at once, 5 fps on a phone) */
        const show = !hide && !s.dead && near && settings.healthBars !== false && (s.engaged || (s.seen && s.hp < DEF.health));
        if (!show) { if (plate.style.opacity !== '0') plate.style.opacity = 0; return; }   /* (nothing written while hidden: every write is a style pass) */
        tmp.set(pos.x, pos.y + height, pos.z).project(camera);
        const on = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
        plate.style.opacity = on ? 1 : 0;
        plate.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px, ${(-tmp.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -100%)`;
        bar.style.width = `${Math.max(0, s.hp / DEF.health) * 100}%`;
    }

    function revive() { Object.assign(s, { hp: DEF.health, fx: {}, dead: false, deadT: 0, seen: false, engaged: false, wardT: 0, by: new Set(), byMe: false }); }
    // A blow it landed: vampiric elites drink 30% of it back (amo Enemy).
    function onDealt(dmg) { if (elite?.affixes.includes('vampiric') && !s.dead) s.hp = Math.min(DEF.health, s.hp + Math.round(dmg * 0.3)); }

    // Knocked back from `from` with `power` (amo knock, px/s): heavier creatures (more health) go less far; a moment's stagger.
    function shove(from, power) {
        if (s.dead || net.puppet || !power) return;
        const dx = pos.x - from.x, dz = pos.z - from.z, d = Math.hypot(dx, dz) || 1;
        const v = (power / 32) * 2.4 * Math.min(1, Math.sqrt(60 / Math.max(60, DEF.health))) * (elite?.boss ? 0.25 : 1);
        s.push = { x: dx / d * v, z: dz / d * v };
        addStatus('staggered', 400);
    }
    // The tell (every creature that winds up a blow): drawn by enemyMagic3d as a red fan that fills until it strikes.
    function tell(on, heading, reach) { if (!on || s.dead) { s.tell = null; return; } if (!s.tell) s.tell = { t: 0 }; s.tell.heading = heading; s.tell.reach = reach; }
    const api = { DEF, s, hit, tick, die, addStatus, fxMult, stunned, updatePlate, revive, respawnS, elite, onDealt, net, reward, shove, pos, tell, get lastCtx() { return lastCtx; } };
    api.caster = attachCaster(api, type, pos, null, { boss: !!elite?.boss && !def });   // amo ENEMY_KITS; dungeon bosses raise the Void Aegis
    registry.set(pos, api);
    return api;
}
