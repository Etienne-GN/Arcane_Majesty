import { sfx } from '../engine/sfx.js';
import { lungeAt, LUNGE_M } from '../content/models/strikes.js';
import { settings } from '../engine/settings.js';
// The player: an amo character sheet (PlayerStats) driving a 3D body. Movement, Vigor, sprint
// and hop come from amo's movementRules; the fireball from amo's SPELLS; getting hurt uses amo's
// 800 ms invulnerability and the hop's i-frames.
import * as THREE from 'three';
import { movementRules, weapons, mastery, items as itemRules, styles as styleRules, statuses, combos as combosRules, armoury } from '@rules';

const { STATUS_DEFS } = statuses;
import { FIREBALL, CASTABLE, isBolt } from './fireball.js';
import { INCANT } from './spectacle.js';
import { coreOf } from '../content/actors/enemyCore.js';
import { hitStop } from '../engine/hitstop.js';
import { spells as spellRules } from '@rules';
import { regenK, xpK } from './outsider.js';

const { MOVE, tickVigor, canSprint, spendHop, moveSpeed, hopLanding, BLOW, blowCost, spendBlow } = movementRules;
const { WEAPON_TYPES, typeOf } = weapons;
const STRIKE_TIME = 0.32, STRIKE_HIT = 0.42;
/* (0.65) a hit held: the wind-up stops here and charges (0.15 s held before it counts — a quick tap is not slowed) */
const CHARGE_AT = STRIKE_HIT - 0.1, CHARGE_GRACE = 0.15, CHARGE_HOLD_MAX = 1.6;
// The weapon in the main hand (Eldrin's own staff when it is empty); bows bash like fists until archery.
const strikeType = stats => {
    const id = stats.equipment.weapon;
    if (!id) return 'staff';
    const t = typeOf(itemRules.ITEMS[id]);
    return t === 'bow' || t === 'crossbow' ? 'fists' : t;
};
const reachOf = type => (WEAPON_TYPES[type].reach / 32) * 2 + 0.4;   // 3D tuning, like the fireball's range
// Combos: blows struck one after another (within COMBO_S of the last) chain; the second comes back the other way,
// the third is the weapon's finisher — its own move (models/character.js poses), harder, and it throws them back.
// With a weapon in each hand the finisher is a cross-cut with both.
const COMBO_S = 0.75;
const FINISHER = {
    sword: { pose: 'riposte', dur: 0.45, hitAt: 0.42 }, claymore: { pose: 'cleave', dur: 0.6, hitAt: 0.5 }, greatsword: { pose: 'cleave', dur: 0.6, hitAt: 0.5 }, battleaxe: { pose: 'cleave', dur: 0.65, hitAt: 0.52 },
    dagger: { pose: 'stab', dur: 0.4, hitAt: 0.4 }, axe: { pose: 'chop', dur: 0.55, hitAt: 0.42 }, mace: { pose: 'overhead', dur: 0.6, hitAt: 0.52 },
    spear: { pose: 'riposte', dur: 0.5, hitAt: 0.42, reach: 1.25 }, halberd: { pose: 'cleave', dur: 0.6, hitAt: 0.5 }, bo: { pose: 'spinhigh', dur: 0.5, hitAt: 0.5, spin: 1, around: true },
    staff: { pose: 'overhead', dur: 0.55, hitAt: 0.52 }, fists: { pose: 'haymaker', dur: 0.55, hitAt: 0.52 },
    dual: { pose: 'cross', dur: 0.55, hitAt: 0.5 },
};

export const PX = 32;                          // amo pixels per metre (a 16 px tile = 0.5 m)
const PLAYER_R = 0.35;
const HOP_LIFT_M = (MOVE.HOP_LIFT / PX) * 2.5; // the sprite's 10 px lift, exaggerated to read in 3D
const GRAVITY = 22;
const CAST_TIME = 0.45, CAST_RELEASE = 0.38;
const INVINCIBLE_S = 0.8;                      // amo's Player.INVINCIBLE_DURATION (800 ms)

const angleDiff = (a, b) => ((((b - a) + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI;

export function createPlayer({ hooks = {}, name = 'Eldrin', stats, hero, cam, world, hud, fireballs, spellTuning, auraFx = null, blinkFx = null }) {
    const p = {
        pos: new THREE.Vector3(), vy: 0, facing: 0, hop: null, cast: null, speed: 0, sprinting: false,
        invuln: 0, knock: new THREE.Vector3(), sinceHurt: 99, dead: null, strike: null, held: { L: false, R: false }, strikeCd: 0, spin: null, shot: null,
        buffs: {},   // statusId → { left (s), tick (ms) } — amo STATUS_DEFS buffs
    };
    hero.root.rotation.order = 'YXZ';
    const baseSpeed = () => 100 + stats.attributes.agility * 4;   // px/s — amo's Player.js
    const dir = new THREE.Vector3(), tryPos = new THREE.Vector3(), tmp = new THREE.Vector3(), tmpV = new THREE.Vector3();
    let triggerLock = false;
    let lastCtx = null;
    const echoes = [];   // Echo (Quickcast): spells that happen again a moment later

    // ---- buffs (amo STATUS_DEFS fields: damageTakenMult, statsMult, swingMult, speedMult, manaRegen) ----
    const buffMult = field => Object.keys(p.buffs).reduce((m, id) => m * (STATUS_DEFS[id]?.[field] ?? 1), 1);
    function addBuff(id, ms) { p.buffs[id] = { left: ms / 1000, tick: 0 }; }
    function tickBuffs(dt) {
        for (const [id, b] of Object.entries(p.buffs)) {
            b.left -= dt;
            const def = STATUS_DEFS[id];
            if (def?.regenAmt) {   // regen: health back over time
                b.regenT = (b.regenT ?? 0) + dt * 1000;
                while (b.regenT >= (def.regenInterval ?? 1000)) { b.regenT -= def.regenInterval ?? 1000; stats.health = Math.min(stats.maxHealth, stats.health + def.regenAmt); }
            }
            if (def?.manaRegen) {
                b.tick += dt * 1000;
                while (b.tick >= (def.regenInterval ?? 1000)) { b.tick -= def.regenInterval ?? 1000; stats.mana = Math.min(stats.maxMana, stats.mana + def.manaRegen); }
            }
            if (b.left <= 0) delete p.buffs[id];
        }
        if (p.veil > 0) p.veil -= dt;
        if (p.riposteT > 0) p.riposteT -= dt;
        if (p.circle) {   // the arcane circle: mana back while you stand in it
            p.circle.left -= dt;
            if (Math.hypot(p.pos.x - p.circle.x, p.pos.z - p.circle.z) < 2.5) stats.mana = Math.min(stats.maxMana, stats.mana + 5 * dt);
            if (p.circle.left <= 0) p.circle = null;
        }
    }

    const map = () => world.current;
    const blockedPx = (px, py) => map().blockedAt(px / PX, py / PX, PLAYER_R, p.pos.y);   // amo's blockedAt(x, y), pixels

    function place(sp) {
        const m = map();
        p.pos.set(sp.x, sp.y ?? m.groundAt(sp.x, sp.z, 1e3), sp.z);
        p.climb = null;
        Object.assign(p, { vy: 0, hop: null, cast: null, facing: sp.facing ?? 0 });
        m.scene.add(hero.root);
        triggerLock = true;
    }

    function hurt(dmg, from) {
        if (p.dead) return false;
        if (settings.god) return false;   // god mode (Options): nothing hurts
        if (p.hop && (p.hop.roll || p.hop.t * MOVE.HOP_MS < MOVE.HOP_IFRAME_MS)) {   // amo's hop i-frames: a dodge (a roll: all the way)
            hud.floater(p.pos.clone().setY(p.pos.y + 2.1), 'Dodged', '#9fd0ff');
            return false;
        }
        if (p.invuln > 0) return false;
        // The shield raised (tap the shield hand): from the front, a perfect block in its first quarter-second
        // (nothing gets through, the attacker reels), then 70% of the blow stopped.
        if (p.block && ((from.x - p.pos.x) * Math.sin(p.facing) + (from.z - p.pos.z) * Math.cos(p.facing)) > 0) {
            if (p.block.t < 0.25) { hitStop(0.06); p.invuln = 0.3; hud.floater(p.pos.clone().setY(p.pos.y + 2.1), 'Perfect block!', '#f3d88b'); p.block.perfect = from; sfx.parry?.(); return false; }
            dmg = Math.max(1, Math.round(dmg * 0.3)); hud.floater(p.pos.clone().setY(p.pos.y + 2.1), 'Blocked', '#d8d0bc');
        }
        const front = ((from.x - p.pos.x) * Math.sin(p.facing) + (from.z - p.pos.z) * Math.cos(p.facing)) > 0;
        const far = Math.hypot(from.x - p.pos.x, from.z - p.pos.z) > 3.5;   // an arrow, a bolt, a spell — not a blow
        // Perfect Block (Bulwark): for a moment every blow does nothing and the attacker reels.
        if (p.buffs.perfect_block) {
            p.invuln = 0.3; p.perfectFrom = far ? null : from; sfx.parry?.(); cam.kick(0.1);
            hud.floater(p.pos.clone().setY(p.pos.y + 2.1), 'Perfect block!', '#f3d88b');
            return false;
        }
        // Deflect Arrows (Spinning Staff): the staff whirls — nothing from far away gets through.
        if (p.buffs.deflecting && far) { p.invuln = 0.15; hud.floater(p.pos.clone().setY(p.pos.y + 2.1), 'Deflected', '#cfe8b0'); sfx.parry?.(); return false; }
        // Parry: the next blow from the front does nothing, the attacker is dazed, and a Riposte hits harder.
        if (p.buffs.parrying && front) {
            delete p.buffs.parrying;
            p.invuln = 0.3; p.riposteT = 2; p.perfectFrom = far ? null : from; hitStop(0.06);
            hud.floater(p.pos.clone().setY(p.pos.y + 2.1), 'Parried', '#f3d88b');
            sfx.parry?.(); cam.kick(0.1);
            return false;
        }
        // Shield Wall (Bulwark): from the front, blows do almost nothing.
        if (p.buffs.shield_wall && front) { dmg = Math.max(1, Math.round(dmg * 0.15)); hud.floater(p.pos.clone().setY(p.pos.y + 2.4), 'Shield wall', '#aab8e0'); }
        // amo Player.takeDamage: Arcane Ward (10%/lv) + Stone Skin (8/14/20%), together at most 75%; then Mana-Shield.
        const wardRed = (stats.skills?.arcane_ward?.level ?? 0) * 0.10, skinRed = stats.spells?.stone_skin ? ([0.08, 0.14, 0.2][stats.spells.stone_skin - 1] ?? 0.08) : 0;
        dmg = Math.max(1, Math.round(dmg * buffMult('damageTakenMult') * (1 - Math.min(0.75, wardRed + skinRed))));
        const shieldLv = stats.skills?.mana_shield?.level ?? 0;
        if (shieldLv > 0 && stats.mana > 0) {   // 30/50/70% of the blow paid with mana, 2 mana a point
            const take = Math.min(Math.floor(dmg * [0.3, 0.5, 0.7][shieldLv - 1]), Math.floor(stats.mana / 2));
            stats.mana -= take * 2; dmg -= take;
            if (take > 0) hud.floater(p.pos.clone().setY(p.pos.y + 2.4), `shield −${take}`, '#6aa8f0');
            if (dmg <= 0) { p.invuln = INVINCIBLE_S; return false; }
        }
        if (p.ward > 0) {   // Aetheric Ward soaks the blow, then breaks
            const soak = Math.min(p.ward, dmg); p.ward -= soak; dmg -= soak;
            hud.floater(p.pos.clone().setY(p.pos.y + 2.1), `ward −${soak}`, '#9ab8ff');
            if (p.ward <= 0) { delete p.buffs.warded; hud.message('Your Aetheric Ward breaks.'); }
            if (dmg <= 0) { p.invuln = 0.3; return false; }
        }
        { const g = stats.gear?.(); if (g?.armour) dmg = armoury.afterArmour(dmg, g.armour, stats.level); stats.gainArmourPoints?.('hit'); }   /* (0.66 Armoury: armour, and the armour learns) */
        stats.health = Math.max(0, stats.health - dmg);
        if (p.mounted && !p.mounted.kind) hooks.dismount?.('thrown');   /* (0.68 H2: a blow puts you down beside the horse) */
        p.invuln = INVINCIBLE_S;
        p.sinceHurt = 0;
        { const lx = (from.x - p.pos.x) * Math.cos(p.facing) - (from.z - p.pos.z) * Math.sin(p.facing), d = Math.hypot(from.x - p.pos.x, from.z - p.pos.z) || 1; p.hurtSide = Math.max(-1, Math.min(1, lx / d)); }   /* (0.64: the flinch turns away from it) */
        p.knock.set(p.pos.x - from.x, 0, p.pos.z - from.z).normalize().multiplyScalar(6);
        cam.kick(0.18);
        hud.hurt();
        hud.floater(p.pos.clone().setY(p.pos.y + 2.1), `-${dmg}`, '#ff5050');
        if (stats.health <= 0) {
            p.dead = { t: 0 };
            p.cast = null; p.hop = null;
            hud.message(`${name} falls…`);
            hud.gameOver?.(name, stats.respawnPoint?.label);
        }
        return true;
    }

    function onKill(xp, at, type, extra = {}) {
        if (type) hooks.onKill?.(type, extra);
        const before = stats.level;
        xp = Math.round(xp * xpK());   // (+10% for an Outlander: game/outsider.js)
        stats.gainXp(xp);   // amo's PlayerStats: levels, skill and attribute points
        hud.floater(at, `+${xp} XP`, '#c9b6ff');
        if (stats.level > before) { hud.banner(`Level ${stats.level}`); sfx.levelUp(); } else sfx.kill();
    }

    // Raised where you fell by a party member (online, 0.67 M3): half your health, nothing else reset.
    function raise(k = 0.5) {
        if (!p.dead) return;
        p.dead = null; p.reviveWait = null;
        hero.root.rotation.x = 0;
        stats.health = Math.max(1, Math.round(stats.maxHealth * k));
    }
    function revive() {
        p.dead = null;
        hero.root.rotation.x = 0;
        stats.health = stats.maxHealth;
        stats.mana = stats.maxMana;
        stats.vigor = stats.maxVigor;
        stats.vigorWinded = false;
        for (const h of world.maps.outdoor?.hittables ?? []) h.reset?.();
    }

    // Spells on yourself (amo Player: barkskin, mends, ward, veil, tempest step, cleanse, arcane circle…).
    const BAD = new Set(['burning', 'poison', 'cold', 'frozen', 'shocked', 'wet', 'dried', 'dirty', 'silenced', 'entangled', 'cursed', 'void_tainted', 'marked', 'hushed', 'dazed', 'crippled', 'sundered', 'bleeding', 'snared']);
    function castSelf(sp, lvl) {
        if (sp.everyday && hooks.everyday?.(sp, lvl)) return;   /* (game/everyday.js) */
        const st = sp.applyStatus, pos = p.pos.clone().setY(p.pos.y + 2.2);
        if (sp.id === 'aetheric_ward') { p.ward = [25, 45, 70][lvl - 1] ?? 25; addBuff('warded', 1e9); hud.floater(pos, `ward ${p.ward}`, '#9ab8ff'); }
        else if (sp.id === 'shadow_veil') { p.veil = (sp.duration?.[lvl - 1] ?? 2000) / 1000 + (stats.skills?.shadow_step?.level ?? 0);   // + Shadow Step
            hud.floater(pos, 'veiled', '#c8a8ff'); }
        else if (sp.id === 'tempest_step') { const d = ([80, 110, 145][lvl - 1] ?? 80) / PX; const tx = p.pos.x + Math.sin(p.facing) * d, tz = p.pos.z + Math.cos(p.facing) * d; if (!map().blockedAt(tx, tz, PLAYER_R, p.pos.y)) { p.pos.x = tx; p.pos.z = tz; } addBuff('blessed', st?.duration ?? 4000); }
        else if (sp.id === 'aether_drift') startDrift(lvl);
        else if (sp.id === 'cleanse') { let n = 0; for (const id of Object.keys(p.buffs)) if (BAD.has(id)) { delete p.buffs[id]; n++; } hud.floater(pos, n ? `cleansed ${n}` : 'cleansed', '#e8f4ff'); }
        else if (sp.id === 'arcane_circle') { p.circle = { x: p.pos.x, z: p.pos.z, left: (sp.duration?.[lvl - 1] ?? 60000) / 1000 }; hud.floater(pos, 'arcane circle', '#c8a8ff'); }
        else if (st) { addBuff(st.id, st.duration > 0 ? st.duration : 30000); hud.floater(pos, STATUS_DEFS[st.id]?.label ?? st.id, '#9fe0a0'); }
        auraFx?.(sp);
    }
    // Aether Drift (2026-12-06, the user: "fly … in a smoke form … Eldrin turns into a small light smoke form … faster than
    // blinking … controlled by looking and moving"): Eldrin becomes a small drift of pale light-smoke. He flies where the
    // camera looks while you move (look up to climb, down to dive; sideways input slides), sprint for more speed; mana drains
    // each second (not in god mode). Casting it again — or running dry — sets him gently down where he is.
    let driftFx = null;
    const driftFxs = {};   // one per look: 'light' (Aurorian / Eldorian magic: Eldrin) and 'shadow' (Nythorian: Seraphina, a Shadowblade)
    // (2026-12-06, the user) a light drift is a bright wisp — the brighter in Nythoria's dark, where it shows from far; a
    // shadow drift is a smoky shade — subtle in Nythoria, plain to see in Eldoria's daylight
    const driftStyle = () => { const h = stats.flags?.hero; return h && (h.classId === 'shadowblade' || h.id === 'seraphina' || h.campaign === 'tapestry' && h.classId === 'shadowblade') ? 'shadow' : 'light'; };
    const inNythoria = () => (world.id ?? map()?.id ?? '').startsWith('nythoria');
    function makeDriftFx(style = 'light') {
        if (style === 'shadow') return makeShadowFx();
        const g = new THREE.Group(), N = 56;
        const add = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshBasicMaterial({ color: 0xf2f6ff, fog: true }));
        const halo = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshBasicMaterial({ color: 0x8aa0d0, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: true }));
        const wisps = [0, 1, 2].map(() => { const w = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), add.clone()); w.material.color.setRGB(0.55, 0.65, 0.9); g.add(w); return w; });
        const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), add, N);
        puffs.instanceMatrix.setUsage(THREE.DynamicDrawUsage); puffs.frustumCulled = false;
        const P = Array.from({ length: N }, () => ({ x: 0, y: -999, z: 0, age: 9, life: 1, vy: 0 }));
        for (let i = 0; i < N; i++) { puffs.setColorAt(i, new THREE.Color(0, 0, 0)); }
        g.add(core, halo); g.renderOrder = 4;
        const holder = new THREE.Group(); holder.add(g, puffs); holder.renderOrder = 4; puffs.renderOrder = 4;   /* (after the world's water, a big transparent sheet: it was drawn over the trail — 2026-12-06, the user's shots over the gorge) */
        return { style: 'light', holder, g, core, halo, wisps, puffs, P, next: 0, spawnT: 0, m4: new THREE.Matrix4(), c: new THREE.Color() };
    }
    function makeShadowFx() {   // a smoky shade: dark, drawn over the world (not added to its light)
        const g = new THREE.Group(), N = 56;
        const dark = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false, fog: true });
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), dark(0x120a1c)); core.material.opacity = 0.85;
        const halo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), dark(0x2a1838)); halo.material.opacity = 0.3;
        const wisps = [0, 1, 2].map(() => { const w = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), dark(0x3a2050)); g.add(w); return w; });
        const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), dark(0xffffff), N);
        puffs.material.opacity = 0.42; puffs.instanceMatrix.setUsage(THREE.DynamicDrawUsage); puffs.frustumCulled = false;
        const P = Array.from({ length: N }, () => ({ x: 0, y: -999, z: 0, age: 9, life: 1, vy: 0 }));
        for (let i = 0; i < N; i++) puffs.setColorAt(i, new THREE.Color(0.1, 0.07, 0.14));
        g.add(core, halo); g.renderOrder = 4;
        const holder = new THREE.Group(); holder.add(g, puffs); holder.renderOrder = 4; puffs.renderOrder = 4;   /* (after the world's water, a big transparent sheet: it was drawn over the trail — 2026-12-06, the user's shots over the gorge) */
        return { style: 'shadow', holder, g, core, halo, wisps, puffs, P, next: 0, spawnT: 0, m4: new THREE.Matrix4(), c: new THREE.Color() };
    }
    function startDrift(lvl) {
        const sp = spellRules.SPELLS.aether_drift;
        const style = driftStyle();
        if (driftFx && driftFx.style !== style) { driftFx.holder.parent?.remove(driftFx.holder); }
        driftFx = driftFxs[style] ??= makeDriftFx(style);
        const sc = hero.root.parent ?? map().scene;   // (in the world you are in now — it once stayed in Eldoria's, unseen in Nythoria)
        if (driftFx.holder.parent !== sc) sc.add(driftFx.holder);
        driftFx.holder.visible = true;
        p.drift = { lvl, speed: sp.flySpeed[lvl - 1] ?? 26, drain: sp.drainPerSec[lvl - 1] ?? 7, vel: new THREE.Vector3(0, 6, 0), t: 0, landing: false };
        p.strike = null; p.move = null; p.hop = null; p.vy = 0; p.fallFrom = null;
        hero.root.visible = false;
        hud.message('Aether Drift — look where you want to go and move; cast it again to take shape');
    }
    function endDrift(why = null) {
        if (!p.drift || p.drift.landing) return;
        p.drift.landing = true;
        p.drift.landTo = !onRoof(p.pos) && enclosedAt(p.pos.x, p.pos.z) ? openGround(p.pos.x, p.pos.z) : null;   // (over a house you land on its roof; over a tower or a hall with no roof to stand on, come down in the street, not shut in a room)
        if (why) hud.message(why);
    }
    // Shut in by walls here (inside a house, a tower, a closed yard)? — walls close round the spot on nearly every side.
    // (2026-12-06, the user: landing a drift in Thaloria without looking, "I end up stuck inside buildings")
    function onRoof(pos) { const m = map(); return !!m.groundAt && m.groundAt(pos.x, pos.z, pos.y) > m.heightAt(pos.x, pos.z) + 1.5; }
    function enclosedAt(x, z) {
        const m = map(); if (!m.solidAt) return false;
        const y = m.heightAt(x, z) + 1;
        if (m.solidAt(x, z, 0.45, y)) return true;
        let hits = 0;
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, cx = Math.cos(a), cz = Math.sin(a); for (let s = 0.6; s <= 18; s += 0.6) if (m.solidAt(x + cx * s, z + cz * s, 0.35, y)) { hits++; break; } }
        return hits >= 7;
    }
    function openGround(x, z) {   // the nearest ground you can stand on in the open (a street, a yard with a way out), within 40 m
        const m = map();
        for (let r = 2; r <= 40; r += 2) for (let k = 0; k < 16; k++) {
            const a = (k / 16 + r * 0.013) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
            if (m.swimming?.(px, pz) || (m.slopeAt && m.slopeAt(px, pz).k > (m.maxSlope ?? Infinity))) continue;
            if (!enclosedAt(px, pz)) return { x: px, z: pz };
        }
        return null;
    }
    function driftFxStep(dt, speed) {
        const F = driftFx, d = p.drift; if (!F) return;
        const t = d ? d.t : 0, cx = p.pos.x, cy = p.pos.y + 1.0, cz = p.pos.z;
        F.g.position.set(cx, cy + Math.sin(t * 3.1) * 0.06, cz);
        const nyth = inNythoria(), shade = F.style === 'shadow';
        const loud = shade ? (nyth ? 0.45 : 1) : (nyth ? 1.6 : 1);   // a light in the dark, a shade in the light: what shows
        F.halo.scale.setScalar((1 + Math.sin(t * 5.3) * 0.12) * (shade ? 1 : nyth ? 1.8 : 1));
        if (shade) { F.halo.material.opacity = 0.3 * loud; F.puffs.material.opacity = 0.42 * loud; F.core.material.opacity = 0.85 * Math.min(1, loud + 0.2); }
        else F.halo.material.opacity = nyth ? 0.6 : 0.35;
        F.wisps.forEach((w, i) => { const a = t * (2.4 + i * 0.7) + i * 2.1, r = 0.32 + 0.08 * Math.sin(t * 2 + i); w.position.set(Math.cos(a) * r, Math.sin(t * 1.7 + i * 1.3) * 0.18, Math.sin(a) * r); });
        // the smoke it leaves behind: puffs that swell, rise a little and fade (more of them, the faster it goes)
        F.spawnT -= dt;
        F.g.visible = !!p.drift;
        if (!p.drift) F.spawnT = 0;
        while (p.drift && F.spawnT <= 0) {
            F.spawnT += speed > 3 ? 0.018 : 0.07;
            const q = F.P[F.next]; F.next = (F.next + 1) % F.P.length;
            q.x = cx + (Math.random() - 0.5) * 0.25; q.y = cy + (Math.random() - 0.5) * 0.2; q.z = cz + (Math.random() - 0.5) * 0.25;
            q.age = 0; q.life = 0.7 + Math.random() * 0.7; q.vy = 0.3 + Math.random() * 0.4; q.s0 = 0.12 + Math.random() * 0.1;
        }
        F.P.forEach((q, i) => {
            q.age += dt; const k = Math.min(1, q.age / q.life);
            q.y += q.vy * dt;
            const sc = k >= 1 ? 0.0001 : shade ? (q.s0 ?? 0.15) + Math.sin(k * Math.PI) * 0.5 : (q.s0 ?? 0.15) + k * 0.55;   // (smoke swells then thins away)
            F.m4.makeScale(sc, sc, sc).setPosition(q.x, q.y, q.z); F.puffs.setMatrixAt(i, F.m4);
            if (shade) F.puffs.setColorAt(i, F.c.setRGB(0.1, 0.07, 0.14));
            else { const a = k >= 1 ? 0 : (1 - k) * (1 - k) * 0.55 * loud; F.puffs.setColorAt(i, F.c.setRGB(0.62 * a, 0.7 * a, 0.85 * a)); }
        });
        F.puffs.instanceMatrix.needsUpdate = true; if (F.puffs.instanceColor) F.puffs.instanceColor.needsUpdate = true;
    }
    function driftStep(dt, act) {
        const d = p.drift, m = map();
        d.t += dt;
        if (!d.landing) stats.addManaScent?.(20 * dt);   // (loud: the drift reeks of magic — it outruns the scent's fading (12/s) and climbs to the top in a long flight; 2026-12-06, the user)
        if (!d.landing && !settings.god) { stats.mana -= d.drain * dt; if (stats.mana <= 0) { stats.mana = 0; endDrift('The drift thins — it sets you down'); } }
        const ground = x => Math.max(m.terrain && m.groundAt ? m.groundAt(x.x, x.z, x.y) : m.heightAt(x.x, x.z), m.mapInfo?.water ?? -Infinity);   /* (the open world's groundAt: decks and roofs too — the drift glides over a roof and lands on it) */
        if (d.landing && d.landTo) {   // over a house: drift on (through its walls, as smoke) to the street first, at this height
            const dx = d.landTo.x - p.pos.x, dz = d.landTo.z - p.pos.z, D = Math.hypot(dx, dz), sp = Math.min(14, D * 3 + 2);
            if (D < 0.5) d.landTo = null; else { d.vel.set(dx / D * sp, Math.max(0, d.vel.y * 0.9), dz / D * sp); }
        }
        if (d.landing && !d.landTo) {   // settling: down to the ground where you are, slowing, then the body again
            d.vel.x *= Math.exp(-dt * 4); d.vel.z *= Math.exp(-dt * 4); d.vel.y = -Math.min(22, 4 + (p.pos.y - ground(p.pos)) * 2);
        } else if (!d.landing) {
            // where you look while you move: the camera's heading, tilted by its pitch (a third-person camera rests looking a
            // little down — that counts as level)
            const yaw = cam.yaw, pitch = cam.pitch - (cam.firstPerson ? 0 : 0.32);
            const fx = -Math.sin(yaw), fz = -Math.cos(yaw), cp = Math.cos(pitch), up = -Math.sin(pitch) * 1.25;
            const my = act.move.y, mx = act.move.x, push = Math.min(1, Math.hypot(mx, my));
            const want = tmp.set(fx * cp * my - fz * mx, up * my, fz * cp * my + fx * mx);
            if (want.lengthSq() > 1e-4) want.normalize().multiplyScalar(d.speed * push * (act.sprint ? 1.35 : 1));
            if (act.hop) want.y += d.speed * 0.5;   // (jump: rise straight up)
            d.vel.lerp(want, 1 - Math.exp(-dt * (want.lengthSq() > 1 ? 3.2 : 2.2)));
            if (want.lengthSq() < 1) d.vel.y += Math.sin(d.t * 2) * 0.4 * dt;   // hovering, it bobs
        }
        const nx = p.pos.x + d.vel.x * dt, nz = p.pos.z + d.vel.z * dt, half = (m.mapInfo?.half ?? 5000) - 40;
        const blocked = (m.solidAt ? m.solidAt(nx, nz, 0.25, p.pos.y + 1) : m.blockedAt?.(nx, nz, 0.25, p.pos.y + 1) === 'wall') ? 'wall' : null;   // (smoke slips through the trees and over the roofs, not through walls)
        const steps = Math.ceil(Math.hypot(nx - p.pos.x, nz - p.pos.z) / 0.7);   // (swept: fast and at a low frame rate it must not slip through a thin barrier)
        let barred = false; for (let i = 1; i <= steps && !barred; i++) barred = !!m.barrierAt?.(p.pos.x + (nx - p.pos.x) * i / steps, p.pos.z + (nz - p.pos.z) * i / steps, 0.4);
        if (barred && !d.landing) { d.vel.x = 0; d.vel.z = 0; endDrift('The Aether thickens here — the drift will not carry you on. You take shape.'); }   // (a restriction, not an invisible wall: a story place not yet open sets you down — 2026-12-06, the user)
        if ((blocked !== 'wall' || d.landTo) && !barred && Math.abs(nx) < half && Math.abs(nz) < half) { p.pos.x = nx; p.pos.z = nz; } else { d.vel.x *= -0.2; d.vel.z *= -0.2; }
        p.pos.y += d.vel.y * dt;
        const g = ground(p.pos);
        if (p.pos.y < g + (d.landing ? 0 : 0.6)) { p.pos.y = g + (d.landing ? 0 : 0.6); if (d.vel.y < 0) d.vel.y = 0; }
        p.pos.y = Math.min(p.pos.y, g + 260, 700);   // (the Aether thins out high up)
        const hs = Math.hypot(d.vel.x, d.vel.z);
        if (hs > 0.5) p.facing = Math.atan2(d.vel.x, d.vel.z);
        p.speed = 0; p.sprinting = false;
        driftFxStep(dt, Math.hypot(hs, d.vel.y));
        hero.root.position.copy(p.pos);
        if (d.landing && p.pos.y <= g + 0.02) {   // down: the body again
            p.drift = null; p.vy = 0; p.fallFrom = null; p.pos.y = g;
            hero.root.visible = true; hero.root.position.copy(p.pos);
            if (driftFx) { driftFx.g.visible = false; setTimeout(() => { if (!p.drift && driftFx) driftFx.holder.visible = false; }, 1200); }   // (the last smoke fades out)
            p.invuln = Math.max(p.invuln, 0.4);
            stats.addManaScent?.(45);   // landing: a burst of it — everything near smells where you came down
            blinkFx?.(p.pos.clone().setY(p.pos.y + 0.6), p.pos.clone().setY(p.pos.y + 1.4));
        }
        return 0;
    }

    // Blink-Step (amo skill, H / the touch BLINK button / gamepad B in two-hand mode, Back): an aether dash where you face — 8 mana,
    // 60 / 80 / 105 px; blocked by walls (it stops at the last clear spot); a blink of invulnerability.
    function blink() {
        const lv = stats.skills?.blink_step?.level ?? 0;
        if (p.dead || p.cast) return false;
        if (!lv) { hud.message('Blink-Step not yet learned — the book of Skills (N)'); return false; }
        if (stats.manaExhausted) { hud.message('Too exhausted to Blink-Step'); return false; }
        if (stats.mana < 8) { hud.message('Not enough mana'); return false; }
        const dist = ([60, 80, 105][lv - 1] ?? 60) / PX, from = p.pos.clone();
        let d = 0;
        for (let k = 0.25; k <= dist; k += 0.25) {
            const x = from.x + Math.sin(p.facing) * k, z = from.z + Math.cos(p.facing) * k;
            if (map().blockedAt(x, z, PLAYER_R, p.pos.y) || (map().stepBlocked && map().stepBlocked(x, z, p.pos.y))) break;
            d = k;
        }
        if (d < 0.5) { hud.message('No room to blink'); return false; }
        stats.mana -= 8;
        p.pos.x = from.x + Math.sin(p.facing) * d; p.pos.z = from.z + Math.cos(p.facing) * d;
        if (map().groundAt) p.pos.y = map().groundAt(p.pos.x, p.pos.z, p.pos.y + 0.5);
        p.invuln = Math.max(p.invuln, 0.25); p.knock.set(0, 0, 0);
        blinkFx?.(from, p.pos.clone());
        return true;
    }
    // The class slot (touch: the old BLINK button; keys: H): the movement and seeing spells (utility: true) — the
    // one chosen in the Book (stats.flags.utilSpell), else the first one known.
    const UTILITY = Object.values(spellRules.SPELLS).filter(s => s.utility).map(s => s.id);
    function utilSpell() {
        const id = stats.flags?.utilSpell;
        if (id && stats.spells?.[id] > 0 && UTILITY.includes(id)) return id;
        return UTILITY.find(u => stats.spells?.[u] > 0) ?? null;
    }
    function toggleSprint() {
        p.sprintOn = !p.sprintOn;
        hud.message(p.sprintOn ? 'Sprint — faster, draining Vigor (use it again to stop)' : 'Sprint off');
        return true;
    }
    function castUtil(id0 = null) {
        const id = id0 ?? utilSpell();
        if (!id) return hud.message('No spell on the class slot yet — Blink-Step, the Sight, the Tear… (the Book)');
        return tryCast(id);
    }
    function activeSpell() {
        const id = stats.flags?.activeSpell;
        return CASTABLE.includes(id) && spellRules.SPELLS[id] ? spellRules.SPELLS[id] : FIREBALL;
    }
    // Dual-wand overpower: with a wand in each hand, the other hand casting the same spell while the first is still
    // taking shape (before it is released) joins it — one bolt or blast at 2.2× power, bigger, for 60% more mana.
    function overpower(spellId) {
        const c = p.cast;
        if (!c || c.fired || c.power || c.spell?.id !== spellId || c.spell.targetingType === 'self') return false;
        const extra = Math.round(stats.getSpellManaCost(spellId) * 0.6 * buffMult('manaCostMult'));
        if (stats.mana < extra) return false;
        stats.mana -= extra; stats.addManaScent?.(extra * 2); c.power = 2.2; c.dur *= 1.15;   // (a breath longer to fuse the two)
        hud.banner(`Overpower — ${c.spell.name}`); cam?.kick?.(0.25);
        return true;
    }
    function tryCast(spellId = null, hand = null, target = null) {
        if (p.drift) {   // in the drift: casting it again takes shape again; nothing else can be cast by smoke
            if ((spellId ?? activeSpell().id) === 'aether_drift') endDrift();
            else hud.message('Smoke cannot cast — cast Aether Drift again to take shape');
            return;
        }
        if (p.cast) return;
        if (p.wolf) return hud.message('In wolf form you cannot cast — change back first (V).');
        if (p.buffs.silenced) return hud.message('You are silenced — no spell will take shape.');
        // The spell on the cast button: chosen in the Book (stats.flags.activeSpell), the Fireball by default.
        const sp = spellId && CASTABLE.includes(spellId) && spellRules.SPELLS[spellId] ? spellRules.SPELLS[spellId] : activeSpell();
        if (!stats.spells?.[sp.id]) return hud.message(`You don't know ${sp.name} yet`);
        if (sp.minLevel && stats.level < sp.minLevel && !settings.god) return hud.message(`${sp.name} needs level ${sp.minLevel}`);
        if (sp.id === 'blink_step') return blink();
        if (sp.id === 'aetheric_tear' || sp.id === 'aether_sight') return hooks.power?.(sp.id);   // (their own rules: travel.js, sight.js)
        if (sp.id === 'aether_drift' && !settings.god && !stats.flags?.hero && stats.questLog?.main_whisperer_of_doubt?.status !== 'completed') return hud.message('The drift will not come yet — not before the Summit is crossed');   // (the story: no flying past its early road)
        if (sp.id === 'aether_drift' && (!map().terrain || p.mounted || p.wolf || p.diving)) return hud.message(p.mounted ? 'Dismount first' : 'The drift needs open sky');
        if (!stats.canCastSpell(sp.id)) return hud.message(`${sp.name} is not ready`);
        const cost = Math.round(stats.getSpellManaCost(sp.id) * buffMult('manaCostMult'));   // Overload: dearer
        if (stats.mana < cost) return hud.message('Not enough mana');
        stats.mana -= cost;
        stats.addManaScent?.(cost * 1.2);   // magic leaves a scent predators follow (game/scent.js)
        stats.startSpellCooldown(sp.id);
        // Options → Aim: where the camera looks, or where Eldrin faces.
        // A held, aimed cast (aiming.js) faces its target.
        const toT = target ? new THREE.Vector3(target.x - p.pos.x, 0, target.z - p.pos.z) : null;
        const aim = toT && toT.lengthSq() > 0.01 ? toT.normalize() : settings.aim === 'facing' ? new THREE.Vector3(Math.sin(p.facing), 0, Math.cos(p.facing)) : cam.forward();
        // The big spells take an incantation: longer, rooted, the staff raised to the sky (Master takes a little longer).
        const tier = Math.max(1, stats.spells[sp.id] ?? 1), incant = INCANT.has(sp.id);
        const cm = stats.gear?.().castMult ?? 1;   /* (0.66: armour you are not trained in slows the casting) */
        p.cast = { t: 0, fired: false, aim, spell: sp, incant, hand: hand ?? 'R', dur: (incant ? 1.25 + 0.15 * (tier - 1) : CAST_TIME) * cm, release: (incant ? 0.8 : CAST_RELEASE) * cm, target: target ? target.clone() : null };
        p.facing = Math.atan2(aim.x, aim.z);
    }

    // Staff strike: amo's melee damage (8 + 2×STR ± a little, × the weapon's dmgMult × mastery bonus),
    // hits everything in a frontal arc; each hit teaches the staff (amo's hitGain, gainWeaponPoints).
    // A finisher (fin) hits harder, reaches a little farther (spear) or all around (bo), and throws them back; every
    // blow makes them flinch (a small knock).
    function strikeHits(ctx, type = p.strike.type, fin = null, cb = null) {   /* cb (0.65): a combo's blow { charge, weak, effects } */
        const m = map();
        const fx = Math.sin(p.facing), fz = Math.cos(p.facing);
        const ch = cb ? cb.charge : !fin ? p.strike?.charge ?? 0 : 0, weak = cb ? cb.weak : !fin && !!p.strike?.weak;   /* (0.65) a charged blow, a winded one */
        const fxB = combosRules.effectBonus(cb?.effects), fxId = cb?.effects?.find(e => combosRules.EFFECTS[e]?.onHit);   /* (0.65) a combo's effects on the blade */
        const W = WEAPON_TYPES[type], reach = reachOf(type) * (fin?.reach ?? 1) + (fin ? 0.3 : 0) + BLOW.CHARGE_REACH * ch;
        let any = false;
        const hitList = [];
        for (const h of m.hittables ?? []) {
            if (!h.alive) continue;
            const dx = h.pos.x - p.pos.x, dz = h.pos.z - p.pos.z, d = Math.hypot(dx, dz);
            if (d > reach || d < 1e-4 || (!fin?.around && (dx * fx + dz * fz) / d < 0.35) || Math.abs(h.pos.y - p.pos.y) > 1.5) continue;
            hitList.push(h);
            const lvl = stats.weaponLevel(type);
            // amo CombatManager: base + Basic Strike (+3/lv) + Power Slash (+6/lv); a crit (8% + 1.2%/AGI + Keen Eye 5%/lv) hits ×1.6
            const sk = id => stats.skills?.[id]?.level ?? 0;
            const base = 8 + stats.attributes.strength * 2 + Math.floor(Math.random() * 6) - 2 + sk('basic_strike') * 3 + sk('power_slash') * 6;
            const crit = Math.random() < 0.08 + stats.attributes.agility * 0.012 + sk('keen_eye') * 0.05 + (stats.gear?.().crit ?? 0);
            const dmg = Math.max(1, Math.floor(base * W.dmgMult * mastery.levelDamageMult(lvl) * buffMult('statsMult') * (crit ? 1.6 : 1) * (p.wolf ? 1.8 : 1) * (p.buffs.vanished ? 2 : 1) * (fin ? 1.6 : 1) * (1 + BLOW.CHARGE_DMG * ch) * (weak ? BLOW.WINDED_HIT : 1) * fxB.dmg * (cb?.mult ?? 1)));   // claws; out of a Vanish, double; a finisher
            if (crit) hud.floater(h.pos.clone().setY(h.pos.y + 2.3), 'Critical!', '#ffd76a');
            h.hit(dmg, p.pos, 0, ctx, cb?.status ?? (fxId ? { id: combosRules.EFFECTS[fxId].status, ms: 4000 } : null), fxId ? combosRules.EFFECTS[fxId].element : null);   /* a secret combo's effect first */
            if (h.alive) coreOf(h.pos)?.shove(p.pos, fin ? 230 : 45 + 140 * ch);   // they flinch; a finisher throws them
            const killed = !h.alive;
            if (h.kind === 'deer') hud.floater(h.pos.clone().setY(h.pos.y + 1.9), `${dmg}`, '#ffe0a0');
            const before = lvl, after = stats.gainWeaponPoints(type, mastery.hitGain(killed));
            if (killed) {   // a kill also practises the weapon's current style (amo C3)
                const sid = styleRules.practising(stats.styles, type);
                if (sid) {
                    const was = styleRules.knowsStyle(stats.styles, sid);
                    styleRules.practiceGain(stats.styles, sid, mastery.hitGain(true));
                    if (!was && styleRules.knowsStyle(stats.styles, sid)) hud.banner('A fighting style learned');
                }
            }
            if (after > before) hud.banner(`${W.label} mastery ${after}`);
            any = true;
        }
        if (any) cb?.onHit?.();   /* (0.65) a combo's run landed: practice */
        if (any) { cam.kick(fin ? 0.22 : 0.08 + 0.12 * ch); if (ch > 0.5 && !fin) hitStop(0.05); if (p.buffs.vanished) { delete p.buffs.vanished; p.veil = 0; } }
        if (fin) { api.onFinisher?.(type, fin, hitList); if (any) hitStop(0.07); }
    }

    function passable(x, z) {
        const m = map();
        return m.passable ? m.passable(x, z, p.pos.y) : true;
    }

    // On a ladder (2026-12-27, Eldrin's Tower): to its foot (or its head), hand over hand along it, off at the other end.
    // o: { x, z, facing, yA, yB, up, to: { x, y, z } }
    const CLIMB = 2.7;   // m/s
    function climb(o) {
        if (p.dead || p.mounted || p.drift || p.climb) return;
        p.climb = { ...o, stage: 0, t: 0, from: p.pos.clone(), f0: p.facing };
        Object.assign(p, { strike: null, strikeBuf: null, move: null, cast: null, hop: null, block: null, vy: 0, fallFrom: null, speed: 0, sprinting: false });
    }
    function climbStep(dt) {
        const c = p.climb, y0 = c.up ? c.yA : c.yB, y1 = c.up ? c.yB : c.yA, mix = (a, b, k) => a + (b - a) * k, soft = k => k * k * (3 - 2 * k);
        c.t += dt;
        if (c.stage === 0) { const k = Math.min(1, c.t / 0.35), e = soft(k), turn = Math.atan2(Math.sin(c.facing - c.f0), Math.cos(c.facing - c.f0)); p.pos.set(mix(c.from.x, c.x, e), y0, mix(c.from.z, c.z, e)); p.facing = c.f0 + turn * e; if (k >= 1) { c.stage = 1; c.t = 0; } }
        else if (c.stage === 1) { const k = Math.min(1, c.t * CLIMB / Math.abs(y1 - y0)); p.pos.set(c.x, mix(y0, y1, k), c.z); if (k >= 1) { c.stage = 2; c.t = 0; } }
        else { const e = soft(Math.min(1, c.t / 0.35)); p.pos.set(mix(c.x, c.to.x, e), c.to.y, mix(c.z, c.to.z, e)); }
        hero.root.position.copy(p.pos); hero.root.rotation.y = p.facing;
        hero.update(dt, { speed: c.stage === 2 ? 1.5 : 0, climb: c.stage === 2 ? null : { y: p.pos.y } });
        if (c.stage === 2 && c.t >= 0.35) p.climb = null;
        return 0;
    }

    function step(dt, act, ctx) {
        const m = map();
        lastCtx = ctx;
        p.strikeCd = Math.max(0, p.strikeCd - dt);
        tickBuffs(dt);
        for (let i = echoes.length - 1; i >= 0; i--) if ((echoes[i].t -= dt) <= 0) { const e = echoes.splice(i, 1)[0]; if (!p.dead) e.fn(); }
        const ms = dt * 1000;
        p.invuln = Math.max(0, p.invuln - dt);
        p.sinceHurt += dt;
        if (p.dead) {
            p.dead.t += dt;
            hero.root.rotation.x = -Math.min(1, p.dead.t / 0.6) * Math.PI / 2 * 0.95;
            hero.root.position.y = p.pos.y + 0.12 * Math.min(1, p.dead.t / 0.6);
            if (p.dead.t > (p.reviveWait ?? 3.6)) world.go(stats.respawnPoint?.map ?? 'outdoor', stats.respawnPoint?.spawn ?? 'start', revive);   // back at the last gate
            return 0;
        }
        // Out of a fight for a while, Eldrin catches his breath (POC rule).
        if (p.sinceHurt > 6 && !(m.hittables ?? []).some(h => h.engaged)) stats.health = Math.min(stats.maxHealth, stats.health + 4 * regenK() * dt);   // (slower for an Outlander: game/outsider.js)

        const fwd = cam.forward();
        dir.set(fwd.x * act.move.y - fwd.z * act.move.x, 0, fwd.z * act.move.y + fwd.x * act.move.x);
        const push = Math.min(1, dir.length());
        const moving = push > 0.05;
        if (moving) dir.normalize();

        /* (the user, 2026-12-13) running is free; the Sprint skill (a toggle on the class slot) is a bit faster and drains
           Vigor — winded, it is a plain run until Vigor is back */
        const free = moving && !p.hop && !p.cast;
        const horse = p.mounted && !p.mounted.kind ? p.mounted : null, wagon = p.mounted?.kind === 'wagon' || p.mounted?.kind === 'passenger';   /* (carried: a carter's bench, or a seat in another's boat or cart — 0.68 H7) */
        p.fast = !horse && !!p.sprintOn && free && canSprint(stats);
        p.sprinting = (act.sprint || p.fast || (horse && p.sprintOn)) && free;
        tickVigor(stats, ms, p.fast);
        if (horse) {   /* (0.68 H2) a canter by default; Sprint gallops on the horse's own wind (its breed's stamina, s), not your Vigor */
            const max = horse.stamina ?? 40; horse.wind ??= max;
            horse.galloping = p.sprinting && !horse.blown;
            horse.wind = Math.max(0, Math.min(max, horse.wind + (horse.galloping ? -1 : 0.5) * dt));
            if (horse.wind <= 0 && !horse.blown) { horse.blown = true; hud.message('Your horse is blown — easy for a while'); }
            if (horse.blown && horse.wind > max * 0.3) horse.blown = false;
        }
        stats.tickMana(ms);
        stats.tickSpellCooldowns(ms);

        if ((act.strike || act.cast) && horse) hooks.dismount?.('fight');   /* (0.68 H2: dismount to fight — the user's choice) */
        if (act.cast) tryCast(act.castSpell, act.castHand, act.castAt);
        if (p.climb) return climbStep(dt);
        if (p.drift) return driftStep(dt, act);
        if (driftFx?.holder.visible) driftFxStep(dt, 0);   // (the smoke left behind fades out)
        p.comboT = Math.max(0, (p.comboT ?? 0) - dt);
        // A press made while the last blow is still recovering is kept a moment, so a quick tap-tap-tap makes a combo.
        if (act.strike) p.strikeBuf = { t: 0.35, type: act.strikeType, hand: act.strikeHand };
        if (p.strikeBuf && (p.strikeBuf.t -= dt) <= 0) p.strikeBuf = null;
        if (p.strikeBuf && !p.strike && !p.move && !p.cast && p.strikeCd <= 0 && !p.hop) {
            const sb = p.strikeBuf; p.strikeBuf = null;
            act = { ...act, strikeType: sb.type, strikeHand: sb.hand };
            const type = act.strikeType ? (act.strikeType === 'bow' || act.strikeType === 'crossbow' || act.strikeType === 'shield' ? 'fists' : act.strikeType) : strikeType(stats);
            const offId = stats.equipment.offHand, offT = offId ? typeOf(itemRules.ITEMS[offId]) : null;
            const dual = !p.wolf && WEAPON_TYPES[type]?.hands !== 2 && offT && WEAPON_TYPES[offT] && !['shield', 'fists', 'bow', 'crossbow'].includes(offT) && !['fists', 'wand', 'staff'].includes(type);
            p.combo = p.comboT > 0 && (p.combo ?? 0) < 3 ? (p.combo ?? 0) + 1 : 1;
            const swingK = buffMult('swingMult'), cdS = ((WEAPON_TYPES[type].cooldown / 1000) * mastery.levelCooldownMult(stats.weaponLevel(type)) + STRIKE_TIME * 0.6) * swingK;
            const F = p.combo === 3 && !p.wolf ? FINISHER[dual ? 'dual' : type] : null;
            if (F) {   // the third blow: the finisher (0.65: half a charge's Vigor)
                if (!spendBlow(stats, blowCost(type, 0.5, WEAPON_TYPES[type]?.hands === 2))) { /* winded: it still goes */ }
                p.move = { id: F.pose, t: 0, dur: F.dur * swingK, hand: act.strikeHand ?? 'R', hitAt: F.hitAt, fin: F, strikeType: type, hit: false };
                if (F.spin) p.spin = { t: 0, dur: F.dur * swingK, turns: F.spin };
                p.combo = 0; p.comboT = 0;
                sfx.whoosh?.();
                p.strikeCd = F.dur * swingK + 0.1;
            } else {
                // With two weapons, the plain strike key alternates hands; the second blow comes back the other way.
                const hand = act.strikeHand ?? (dual && p.combo === 2 ? 'L' : 'R');
                const sType = hand === 'L' && dual ? offT : type, two = WEAPON_TYPES[sType]?.hands === 2;
                /* (0.65) a blow costs Vigor; winded, it still goes — slower and weaker. Held, it charges (below). */
                const weak = !spendBlow(stats, blowCost(sType, 0, two));
                p.strike = { t: 0, hit: false, type: sType, thrust: WEAPON_TYPES[sType].anim === 'thrust', hand, combo: p.combo, held: !!p.held[hand] && !weak, heldT: 0, charge: 0, two, weak };
                sfx.swing();
                p.strikeCd = cdS * (weak ? BLOW.WINDED_SWING : 1);
            }
        }
        if (p.strike) {
            const S = p.strike;
            /* (0.65) held: the wind-up stops before the blow and charges — harder, farther, more Vigor; let go (or out of
               breath, or held long past full) and it lands */
            if (S.held && !S.hit && S.t >= CHARGE_AT) {
                S.heldT += dt;
                const want = Math.min(1, Math.max(0, (S.heldT - CHARGE_GRACE) / BLOW.CHARGE_S)), dc = want - S.charge;
                if (dc > 0) { if (spendBlow(stats, (blowCost(S.type, 1, S.two) - blowCost(S.type, 0, S.two)) * dc)) S.charge = want; else S.held = false; }
                if (!p.held[S.hand] || S.heldT > BLOW.CHARGE_S + CHARGE_GRACE + CHARGE_HOLD_MAX) S.held = false;
                if (S.held) { S.t = CHARGE_AT; S.shake = S.charge > 0.2 ? Math.sin(S.heldT * 70) * 0.012 * S.charge : 0; }
                else { S.shake = 0; if (S.charge > 0.95) hud.floater(p.pos.clone().setY(p.pos.y + 2.2), 'Charged!', '#ffd76a'); }
            }
            if (!S.held) S.t += dt / STRIKE_TIME; else if (S.t < CHARGE_AT) S.t = Math.min(CHARGE_AT, S.t + dt / STRIKE_TIME);   /* (held: up to the top of the wind-up, then it waits) */
            if (p.strike.t > 0.3 && p.strike.t < 0.62 && hero.bladeWorld && !p.strike.thrust && ['sword', 'greatsword', 'claymore', 'battleaxe', 'dagger', 'axe', 'mace', 'halberd'].includes(p.strike.type)) {   // the cut leaves a streak behind the blade
                hero.root.updateMatrixWorld(true);
                const a = new THREE.Vector3(), b = new THREE.Vector3();
                if (hero.bladeWorld(p.strike.hand ?? 'R', a, b)) fireballs.slash?.(a.lerp(b, 0.3), b);
            }
            if (!p.strike.hit && p.strike.t >= STRIKE_HIT) { p.strike.hit = true; strikeHits(ctx); }
            if (p.strike.t >= 1) { p.strike = null; p.comboT = COMBO_S; }
        }
        if (p.cast) {
            const c = p.cast;
            c.t += dt / c.dur;
            if (c.incant && !c.fired) {   // still aiming while you chant; motes gather into the staff
                if (settings.aim !== 'facing' && !c.target) c.aim = cam.forward();
                hero.root.updateMatrixWorld(true);
                fireballs.channel?.(c.spell, p.pos, hero.crystalWorld(new THREE.Vector3(), c.hand), c.t / c.release, dt);
            }
            p.facing += angleDiff(p.facing, Math.atan2(c.aim.x, c.aim.z)) * Math.min(1, dt * 20);
            if (!c.fired && c.t >= c.release) {
                c.fired = true;
                hero.root.updateMatrixWorld(true);
                const origin = hero.crystalWorld(new THREE.Vector3(), c.hand);
                // Aim to land at the end of its range (a targeted_aoe spell in amo).
                const sp = c.spell ?? FIREBALL, lvl = Math.max(1, stats.spells?.[sp.id] ?? 1);
                const range = ((sp.range?.[lvl - 1] ?? 200) / PX) * spellTuning.rangeMult;
                sfx.cast();
                if (sp.targetingType === 'self') { castSelf(sp, lvl); hooks.onCast?.(origin, tmp.set(0, 0, 0), sp.id); }
                else if (!isBolt(sp)) {   // an area spell lands where you aim — or on the enemy nearest your aim, within range
                    const fx = c.aim.x, fz = c.aim.z;
                    let best = null, bs = Infinity;
                    for (const h of map().hittables ?? []) {
                        if (!h.alive || h.kind === 'deer') continue;
                        const dx = h.pos.x - p.pos.x, dz = h.pos.z - p.pos.z, d = Math.hypot(dx, dz);
                        if (d > range || d < 0.5) continue;
                        const off = 1 - (dx * fx + dz * fz) / d;   // 0 = dead ahead
                        if (off < 0.35 && off * 10 + d * 0.1 < bs) { bs = off * 10 + d * 0.1; best = h; }
                    }
                    if (sp.id === 'drying_wind') hooks.everyday?.(sp, lvl);
                    const at = c.target ? c.target.clone() : best ? best.pos.clone() : p.pos.clone().add(new THREE.Vector3(fx, 0, fz).multiplyScalar(range * 0.85));
                    at.y = map().groundAt ? map().groundAt(at.x, at.z, at.y + 3) : (map().heightAt?.(at.x, at.z) ?? at.y);
                    fireballs.blastAt(at, sp, lvl, stats.attributes.intelligence, map().hittables ?? [], { dir: new THREE.Vector3(fx, 0, fz), from: p.pos.clone(), mult: c.power ?? 1 });
                    if (p.buffs.echoing) { const d = new THREE.Vector3(fx, 0, fz), fr = p.pos.clone(); echoes.push({ t: 0.45, fn: () => fireballs.blastAt(at, sp, lvl, stats.attributes.intelligence, map().hittables ?? [], { dir: d, from: fr, mult: 0.5 }) }); }
                    hooks.onCast?.(at, tmp.set(0, 0, 0), sp.id);
                }
                else {
                // An area spell lands at the end of its range; a bolt flies level, at chest height.
                if (c.target) tmp.set(c.target.x - origin.x, c.target.y + (sp.targetingType === 'targeted_aoe' ? 0 : 1.1) - origin.y, c.target.z - origin.z).normalize();   // straight at the ring
                else if (sp.targetingType === 'targeted_aoe') tmp.copy(c.aim).setY(-(origin.y - p.pos.y) / range).normalize();
                else tmp.copy(c.aim).setY(-(origin.y - p.pos.y - 1.1) / range).normalize();
                fireballs.cast(origin, tmp, lvl, stats.attributes.intelligence, { spell: sp, mult: c.power ?? 1 });
                hooks.onCast?.(origin, tmp, sp.id);   // online: the others see it
                if (p.buffs.echoing) { const o = origin.clone(), d = tmp.clone(); echoes.push({ t: 0.35, fn: () => fireballs.cast(o, d, lvl, stats.attributes.intelligence, { spell: sp, mult: 0.5 }) }); }
                }
            }
            if (c.t >= 1) p.cast = null;
        }

        // Diving (Phase 13): in deep water the hop dives under (and surfaces again); 15 s of breath, then it hurts.
        const swimNow = !p.mounted && !!m.swimming?.(p.pos.x, p.pos.z);
        if (!swimNow) p.diving = null;
        if (swimNow && act.hop) { p.diving = p.diving ? null : { t: 0, depth: 0 }; act.hop = false; }
        /* (0.68 H5) breath: 15 s, +2 s a Swimming level (practice: time spent under, up to +30 s), +60 s on a
           Water-Breathing potion (stats.waterBreath, seconds left); the dive goes down to the floor, 14 m at most */
        if (stats.waterBreath > 0) stats.waterBreath = Math.max(0, stats.waterBreath - dt);
        const flags = (stats.flags ??= {}), swimLv = Math.min(15, Math.floor(Math.sqrt((flags.swimT ?? 0) / 20)));
        const breathMax = 15 + swimLv * 2 + (stats.waterBreath > 0 ? 60 : 0);
        if (p.diving) {
            p.diving.t += dt;
            const floor = m.heightAt(p.pos.x, p.pos.z) + 0.6, want = Math.max(floor - p.pos.y, -14);
            p.diving.depth += (want - p.diving.depth) * Math.min(1, dt * 1.5);
            flags.swimT = (flags.swimT ?? 0) + dt;
            const lv2 = Math.min(15, Math.floor(Math.sqrt(flags.swimT / 20))); if (lv2 > swimLv) hud?.message?.(`Swimming ${lv2} — you hold your breath longer (${15 + lv2 * 2} s)`);
            if (p.diving.t > breathMax && Math.floor(p.diving.t) !== Math.floor(p.diving.t - dt)) { stats.health = Math.max(0, stats.health - 6); hud?.message?.('Out of breath — surface! (Space)'); }
        }
        p.breath = p.diving ? { left: Math.max(0, breathMax - p.diving.t), max: breathMax } : null;
        if (act.hop && !p.hop && !wagon && (horse ? !horse.cart : spendHop(stats))) {   /* (0.68 H2: the horse jumps, not you — no Vigor) */
            const hd = moving ? dir.clone() : new THREE.Vector3(Math.sin(p.facing), 0, Math.cos(p.facing));
            // In a fight (something hunting you within 7 m), a hop with the stick held is a dodge roll: low, a little
            // longer, untouchable all the way.
            const roll = moving && !p.wolf && !horse && (m.hittables ?? []).some(h => h.alive && h.engaged && Math.hypot(h.pos.x - p.pos.x, h.pos.z - p.pos.z) < 7);
            const distPx = hopLanding({ x: p.pos.x * PX, y: p.pos.z * PX }, { x: hd.x, y: hd.z }, blockedPx) * (roll ? 1.15 : 1);
            const toP = p.pos.clone().addScaledVector(hd, distPx / PX);
            if (roll && blockedPx(toP.x * PX, toP.z * PX)) toP.copy(p.pos).addScaledVector(hd, distPx / 1.15 / PX);
            sfx.hop();
            p.hop = { t: 0, from: p.pos.clone(), to: toP, baseY: p.pos.y, roll };
            p.strike = null; p.move = null;
            p.facing = Math.atan2(hd.x, hd.z);
        }

        let lift = 0;
        if (p.hop) {
            const h = p.hop;
            /* (2026-12-13, the user's sword sheets 07: a jump attack) a hit pressed in a hop with a melee weapon: the blade
               raised point-down, driven into the ground as you land — a blow all round you, a finisher's weight */
            if (p.strikeBuf && !h.roll && !h.plunge && !p.wolf) {
                const pt = p.strikeBuf.type ?? strikeType(stats);
                if (WEAPON_TYPES[pt] && !['fists', 'bow', 'crossbow', 'shield', 'wand', 'staff'].includes(pt)) { h.plunge = pt; p.strikeBuf = null; sfx.swing(); }
            }
            h.t = Math.min(1, h.t + ms / MOVE.HOP_MS);
            p.pos.x = h.from.x + (h.to.x - h.from.x) * h.t;
            p.pos.z = h.from.z + (h.to.z - h.from.z) * h.t;
            const g = m.groundAt(p.pos.x, p.pos.z, h.baseY);
            if (g !== null && g >= h.baseY - 0.6) h.baseY = g;
            p.pos.y = h.baseY;
            lift = Math.sin(Math.PI * h.t) * HOP_LIFT_M * (h.roll ? 0.15 : 1);
            p.speed = Math.hypot(h.to.x - h.from.x, h.to.z - h.from.z) / (MOVE.HOP_MS / 1000);
            if (h.t >= 1) {
                if (h.plunge) {
                    const two = WEAPON_TYPES[h.plunge]?.hands === 2;
                    spendBlow(stats, blowCost(h.plunge, 0.5, two));
                    strikeHits(ctx, h.plunge, { around: true, reach: two ? 1.1 : 0.9 });
                    sfx.whoosh?.();
                    fireballs.blastAt?.(p.pos.clone(), { element: 'earth' }, 1, 0, [], { small: true });   /* (dust thrown up where the blade goes in) */
                    if (two) sfx.boom?.();
                    p.strikeCd = 0.35;
                }
                p.hop = null;
            }
        } else {
            // In the air (a fall, off a ledge or a roof): you keep the way you were going, and steer only a little
            const airborne = p.vy !== 0 && !p.slide && !p.mounted;
            p.airV ??= new THREE.Vector3();
            if (moving || (airborne && p.airV.lengthSq() > 0.01)) {
                const wading = !!m.wading?.(p.pos.x, p.pos.z);
                const swimming = !!m.swimming?.(p.pos.x, p.pos.z);   // deep water: a slow swim, no sprint
                // Analog sticks walk slower when pushed less; full tilt = amo's speed.
                const speed = (moveSpeed(baseSpeed(), stats.fatigueFraction, swimming ? 0.42 : wading ? 0.6 : 1, swimming || horse ? false : p.fast ? 'fast' : p.sprinting) / PX) * (p.cast ? (p.cast.incant && !p.cast.fired ? 0 : 0.45) : 1) * Math.max(0.35, push) * buffMult('speedMult') * (stats.gear?.().speedMult ?? 1) * (p.wolf ? 1.3 : 1) * (wagon ? 0 : p.mounted?.kind === 'boat' ? (p.mounted.speed ?? 1.9 / 0.42) * (p.mounted.sailK ?? 1) : p.mounted && !swimming ? (p.mounted.gallop ?? 2.4) * (p.mounted.galloping ? 1 : 0.7) * (p.mounted.cart ? 0.8 : 1) : 1);   // (a boat: rowing, faster than swimming)   // the wolf form runs faster; on horseback, far faster
                const heavyLand = p.landing?.heavy && p.landing.k < 0.7 ? 0.25 : 1;   /* (a heavy landing: a moment to get up) */
                const want = moving ? tmpV.copy(dir).multiplyScalar(speed * heavyLand) : tmpV.set(0, 0, 0);
                if (airborne) { if (moving) p.airV.lerp(want, Math.min(1, dt * 1.4)); else p.airV.multiplyScalar(Math.exp(-dt * 0.3)); } else p.airV.copy(want);   /* (no stick in the air: the way you were going carries on) */
                tryPos.copy(p.pos).addScaledVector(p.airV, dt);
                if (p.mounted?.kind === 'boat' && !m.swimming?.(tryPos.x, tryPos.z)) tryPos.copy(p.pos);   // a boat stays on deep water
                if (horse && !airborne) {   /* (0.68 H2) the horse refuses deep water and a cliff (up or down) */
                    const step = Math.hypot(tryPos.x - p.pos.x, tryPos.z - p.pos.z), gnd = (x, z) => (m.groundAt ? m.groundAt(x, z, p.pos.y + 1) : m.heightAt(x, z)), h0 = gnd(p.pos.x, p.pos.z), h1 = gnd(tryPos.x, tryPos.z);
                    const deep = !!m.swimming?.(tryPos.x, tryPos.z) && h1 <= m.heightAt(tryPos.x, tryPos.z) + 0.05;   /* (a bridge's deck is not deep water) */
                    p.refuseT = Math.max(0, (p.refuseT ?? 0) - dt);
                    if (deep || (step > 1e-4 && Math.abs(h1 - h0) / step > (horse.cart ? 0.45 : 1.1))) { tryPos.copy(p.pos); if (!p.refuseT) { hud.message(deep ? 'Your horse will not go into deep water' : (horse.cart ? 'Too steep with the cart' : 'Too steep for your horse')); p.refuseT = 3; } }
                }
                m.resolve(tryPos, PLAYER_R);
                if (!passable(tryPos.x, tryPos.z)) {
                    if (passable(tryPos.x, p.pos.z)) tryPos.z = p.pos.z;
                    else if (passable(p.pos.x, tryPos.z)) tryPos.x = p.pos.x;
                    else tryPos.copy(p.pos);
                }
                p.speed = Math.hypot(tryPos.x - p.pos.x, tryPos.z - p.pos.z) / dt;
                p.pos.x = tryPos.x; p.pos.z = tryPos.z;
                if (!p.cast && moving && !wagon) p.facing += angleDiff(p.facing, Math.atan2(dir.x, dir.z)) * Math.min(1, dt * (airborne ? 3 : horse?.cart ? 2 : 12));   /* (a cart behind: wide turns) */
            } else { p.speed = 0; p.airV.set(0, 0, 0); }

            // Knockback from a hit, and never inside an enemy.
            if (p.knock.lengthSq() > 0.01) {
                tryPos.copy(p.pos).addScaledVector(p.knock, dt);
                m.resolve(tryPos, PLAYER_R);
                if (passable(tryPos.x, tryPos.z)) { p.pos.x = tryPos.x; p.pos.z = tryPos.z; }
                p.knock.multiplyScalar(Math.exp(-dt * 9));
            }
            for (const h of m.hittables ?? []) {
                if (h.kind === 'deer' || !h.alive) continue;
                const dx = p.pos.x - h.pos.x, dz = p.pos.z - h.pos.z, d = Math.hypot(dx, dz);
                if (d < 0.8 && d > 1e-4) { p.pos.x = h.pos.x + (dx / d) * 0.8; p.pos.z = h.pos.z + (dz / d) * 0.8; }
            }

            // Ground: terrain snaps; indoors, step up small ledges and fall down stair wells.
            // Walking down a slope steps down (up to 0.4 m); anything more is a fall — and on maps with
            // fallDamage (the mountain), a long fall hurts or kills.
            // On a too-steep face (the mountain) you slide down it; the whole drop counts as a fall.
            const land = (g, slid = false) => {
                let drop = ((p.fallFrom ?? g) - g) * (slid ? 0.45 : 1), rollTo = null;   /* (a slide down scree hurts less than a fall through the air) */
                p.fallFrom = null;
                // the landing, by height: a soft crouch; from higher, running, a roll that takes some of it; standing, a heavy landing
                if (!slid && drop > 1.6) {
                    const rolled = drop > 4 && drop < 22 && p.airV.length() > 2.2 && !p.mounted;
                    if (rolled) { const to = p.pos.clone().addScaledVector(p.airV, 0.5); if (!blockedPx(to.x * PX, to.z * PX)) rollTo = to; drop -= 3; }
                    else p.landing = { k: 0, dur: drop > 4 ? 0.85 : 0.4, heavy: drop > 4 };
                    if (drop > 4) { sfx.hop?.(); cam?.kick?.(Math.min(0.5, drop * 0.025)); }
                    if (drop > 4) hud.message(rolled ? 'You roll with the fall' : drop > 10 ? 'A brutal landing' : 'A hard landing');
                }
                if (m.fallDamage && drop > 4 && !settings.god) {
                    const dmg = drop >= 22 ? stats.maxHealth * 2 : Math.round((drop - 4) * stats.maxHealth / 18);
                    p.invuln = 0;
                    hurt(dmg, { x: p.pos.x + 0.01, z: p.pos.z });
                    p.knock.set(0, 0, 0);
                    if (stats.health <= 0) hud.message('The mountain takes him…');
                }
                if (rollTo && stats.health > 0) p.hop = { t: 0, from: p.pos.clone(), to: rollTo, baseY: g, roll: true };   /* (after the hurt: a roll is untouchable) */
            };
            const sl = m.slopeAt && (!m.terrain || m.maxSlope < Infinity) && !p.mounted && !m.swimming?.(p.pos.x, p.pos.z) ? m.slopeAt(p.pos.x, p.pos.z) : null;   /* (the open world too: its unclimbable horns — stream.js slopeAt) */
            if (sl && sl.k > m.maxSlope && p.vy === 0) {
                if (p.fallFrom == null) { p.fallFrom = p.pos.y; hud.message('You slip!'); }
                p.slide = Math.min(14, (p.slide ?? 3) + dt * 18);
                const bx = p.pos.x, bz = p.pos.z, by = p.pos.y;
                p.pos.x += sl.dx * p.slide * dt; p.pos.z += sl.dz * p.slide * dt;
                p.pos.y = m.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.6);
                p.speed = p.slide;
                // Sliding into a pocket (no real progress): stop, and land where you are.
                p.slideStall = Math.hypot(p.pos.x - bx, p.pos.y - by, p.pos.z - bz) < 0.02 ? (p.slideStall ?? 0) + dt : 0;
                if (p.slideStall > 0.4) { p.slideStall = 0; p.slide = 0; land(p.pos.y, true); }
            } else {
            if (p.slide) { p.slide = 0; if (p.vy === 0) land(p.pos.y, true); }
            const g = m.groundAt(p.pos.x, p.pos.z, p.pos.y);
            if ((m.terrain && g >= p.pos.y - (p.vy === 0 ? 1.2 : 0.05)) || (g !== null && g >= p.pos.y - (p.vy === 0 ? 0.4 : 0.05))) { p.pos.y = g; p.vy = 0; }   /* (the open world too: off a roof's edge you fall, not snap to the street) */
            else {
                if (p.vy === 0 && p.fallFrom == null) p.fallFrom = p.pos.y;
                p.vy -= GRAVITY * dt;
                p.pos.y += p.vy * dt;
                if (g !== null && p.pos.y <= g) { p.pos.y = g; p.vy = 0; land(g); }
            }
            }
            if (p.pos.y < -60) place(m.spawns[Object.keys(m.spawns)[0]]);
        }

        hero.root.position.copy(p.pos);
        hero.root.position.y += lift + (p.mounted ? p.mounted.saddle - 0.55 : 0) + (p.diving ? p.diving.depth : 0);   // in the saddle (seated: the hips drop to it); under water when diving
        if (p.spin) { p.spin.t += dt / (p.spin.dur ?? 0.4); if (p.spin.t >= 1) p.spin = null; }
        if (p.move) {
            const t0 = p.move.t; p.move.t += dt / p.move.dur;
            if (p.move.lunge) {   /* (0.64) an attack with a step forward: the hero travels with the blow (not through a wall) */
                const d = (lungeAt(Math.min(1, p.move.t)) - lungeAt(t0)) * LUNGE_M * p.move.lunge, nx = p.pos.x + Math.sin(p.facing) * d, nz = p.pos.z + Math.cos(p.facing) * d;
                if (d > 0 && !blockedPx(nx * PX, nz * PX)) { const mm = map(); p.pos.x = nx; p.pos.z = nz; p.pos.y = mm.groundAt ? mm.groundAt(nx, nz, p.pos.y + 0.4) : mm.heightAt(nx, nz); }
            }
            if ((p.move.fin || p.move.cb) && !p.move.hit && p.move.t >= p.move.hitAt) { p.move.hit = true; strikeHits(ctx, p.move.strikeType, p.move.fin ?? null, p.move.cb ?? null); }
            if (p.move.t >= 1) p.move = null;
        }
        if (p.block) { p.block.t += dt; if (p.block.t > 0.9) p.block = null; }
        p.blockCd = Math.max(0, (p.blockCd ?? 0) - dt);
        if (p.shot) { p.shot.t += dt / 0.3; if (p.shot.t >= 1) p.shot = null; }
        hero.root.rotation.y = p.facing + (p.spin ? p.spin.t * Math.PI * 2 * (p.spin.turns ?? 1) : 0);
        if (p.landing) { p.landing.k += dt / p.landing.dur; if (p.landing.k >= 1) p.landing = null; }
        hero.update(dt, { look: p.lookAt ?? null, hurtK: p.sinceHurt < 0.4 && !p.dead ? p.sinceHurt / 0.4 : null, hurtSide: p.hurtSide ?? 0, limp: !p.dead && stats.health < stats.maxHealth * 0.25 ? 1 : 0, swim: swimNow ? { moving: p.speed > 0.3, dive: !!p.diving } : null, fallV: p.hop || p.drift ? 0 : p.vy, landing: p.landing ? { k: p.landing.k, heavy: p.landing.heavy } : null, seated: !!p.mounted, speed: p.mounted ? 0 : p.speed, sprinting: p.sprinting, hopK: p.hop && !p.hop.roll ? p.hop.t : null, rollK: p.hop?.roll ? p.hop.t : null, castK: p.cast ? p.cast.t : p.shot ? p.shot.t : null, incant: !!p.cast?.incant, castHand: p.cast?.hand ?? 'R', strikeK: p.strike ? p.strike.t + (p.strike.shake ?? 0) : null, thrust: !!p.strike?.thrust, strikeHand: p.strike?.hand ?? 'R', strikeCombo: p.strike?.combo ?? 1, blockK: p.block ? Math.min(1, p.block.t / 0.12) : null, move: p.move ? { id: p.move.id, k: p.move.t, hand: p.move.hand, lunge: p.move.lunge ?? 0 } : null, plunge: !!p.hop?.plunge });

        // Doors.
        let nearLabel = null, inside = false;
        for (const t of m.triggers) {
            if (t.yMin !== undefined && (p.pos.y < t.yMin || p.pos.y > t.yMax)) continue;
            const d = Math.hypot(p.pos.x - t.x, p.pos.z - t.z);
            if (d < t.r + 3) nearLabel = t.label;
            if (d < t.r) {
                inside = true;
                if (!triggerLock && t.to) { sfx.door(); world.go(t.to, t.spawn); }
            }
        }
        if (!inside) triggerLock = false;
        hud.prompt(nearLabel);
        return lift;
    }

    const api = {
        onFinisher: null,   // (type, finisher, hits) — skills.js shows it
        setWolf(on) { p.wolf = !!on; },
        state: p, place, step, hurt, onKill, revive, raise, addBuff, activeSpell, blink, utilSpell, castUtil, toggleSprint,
        statsMult: () => buffMult('statsMult'),
        playStrike: () => { p.strike = { t: 0, hit: true, type: 'staff', thrust: false }; },
        playSpin: () => { p.spin = { t: 0 }; },
        holdHand(side, on) { p.held[side] = !!on; },
        /* (0.65) a combo's blow: an attack from the library (strikes.js), its hit landing at hitAt with the combo's charge
           and effects — o = { aid, hand, dur, lunge, charge, weak, effects, type } */
        climb,
        comboBlow(o) { if (p.dead) return false; p.move = { id: `atk:${o.aid}`, t: 0, dur: o.dur, hand: o.hand, lunge: o.lunge ? 1 : 0, hitAt: o.charge ? 0.55 : 0.42, cb: { charge: o.charge, weak: o.weak, effects: o.effects, mult: o.mult ?? 1, status: o.status ?? null, onHit: o.onHit ?? null }, strikeType: o.type, hit: false }; p.strike = null; sfx.swing(); return true; },
        get busy() { return !!(p.move || p.cast || p.strike || p.hop || p.dead); },
        castNow: (id, hand) => tryCast(id, hand, null),   /* (0.65) a combo's cast */   /* (0.65) a hand's button held (a charged hit) */
        /* (2026-12-13) aiming a bow / crossbow: its pose held (k = the draw), turned toward the aim */
        aimPose(id, draw, at) { if (p.dead) return; if (p.move?.id !== id) p.move = { id, t: 0, dur: 1e6, hand: 'R', lunge: 0 }; p.move.t = Math.min(0.99, draw); p.strike = null; if (at) p.facing = Math.atan2(at.x - p.pos.x, at.z - p.pos.z); },
        endAim() { if (p.move?.id === 'bowdraw' || p.move?.id === 'xbowaim') p.move = null; },
        playMove(id, dur = 0.6, hand = 'R', lunge = 0) { p.move = { id, t: 0, dur, hand, lunge }; p.strike = null; },   // a style skill's own pose (character.js move)
        spinFor(sec, turns = 1) { p.spin = { t: 0, dur: sec, turns }; },
        overpower,
        raiseShield() { if (p.dead || p.cast || p.block || (p.blockCd ?? 0) > 0) return false; p.block = { t: 0 }; p.blockCd = 1.2; return true; },
        takePerfect() { const f = p.block?.perfect ?? p.perfectFrom; if (p.block) p.block.perfect = null; p.perfectFrom = null; return f ?? null; },
        buffMult,
        // Unweave (enemy magic): your magical buffs torn away — wards, blessings, swiftness. Returns how many.
        dispelSelf() { let n = 0; for (const id of Object.keys(p.buffs)) { const d = STATUS_DEFS[id]; if (d?.magical && d.buff) { delete p.buffs[id]; n++; } } if (p.ward > 0) { p.ward = 0; n++; } return n; },
        // Vanish: your next hit does double damage (and the shadows let go of you).
        consumeVanish() { if (!p.buffs.vanished) return 1; delete p.buffs.vanished; p.veil = 0; return 2; },
        consumeRiposte() { if (!(p.riposteT > 0)) return false; p.riposteT = 0; return true; },
        playShot: () => { p.shot = { t: 0 }; },
        get lastCtx() { return lastCtx; },
    };
    return api;
}
