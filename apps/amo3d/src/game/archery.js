// Archery — amo C5 rules: with a bow or crossbow in hand, the strike button shoots (held: aimed along a real arc — see
// GRAVITY below; a tap: at the nearest foe ahead). Each shot takes
// one arrow/bolt off the quiver (PlayerStats.takeAmmo), flies with a little drop, and deals amo's
// ranged damage: (8 + 1.5×STR + INT ± a little) × weapon dmgMult × mastery bonus × the ammo's mult.
// Arrows that hit are counted on the enemy (recordHit); about a third come back when it dies
// (ammoBack). Out of a fight for 3 s, the quiver refills from the satchel (refillQuiver).
import * as THREE from 'three';
import { ammo as A, weapons as weaponRules, mastery as M, items as itemRules, statuses } from '@rules';

const { AMMO, REFILL_MS, recordHit, ammoBack } = A;
const { WEAPON_TYPES, typeOf } = weaponRules;
const { STATUS_DEFS } = statuses;
// (2026-12-13, the user: "bow and crossbow need an aim and a projectile / gravity mechanic") real arcs: g = 9.8. A
// weapon's reach R (its range, 3D tuning) is what a full draw carries at 45° × 1.3: v = √(1.3·R·g). A bow's speed grows
// with the draw (55% → 100% over DRAW_S held); a crossbow is always wound, a little faster. Held, the shot goes at the
// angle that lands it on the aim ring (the low arc); a tap aims itself at the nearest foe ahead, else along the camera.
const GRAVITY = 9.8, DRAW_S = 0.8;

export function createArchery({ stats, player, hud, cam, world, loot }) {
    const group = new THREE.Group();
    const shafts = [];
    const shaftGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.75, 4).rotateX(Math.PI / 2);
    const headGeo = new THREE.ConeGeometry(0.025, 0.08, 4).rotateX(Math.PI / 2).translate(0, 0, 0.41);
    const fletchGeo = new THREE.BoxGeometry(0.06, 0.002, 0.1).translate(0, 0, -0.33);
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a44, flatShading: true });
    const steel = new THREE.MeshStandardMaterial({ color: 0xbfc4cc, metalness: 0.7, roughness: 0.3, flatShading: true });
    const feather = new THREE.MeshStandardMaterial({ color: 0xeeeeee, side: THREE.DoubleSide });
    let cd = 0, calm = 0;

    const weaponType = () => typeOf(itemRules.ITEMS[stats.equipment.weapon]);
    const armed = () => !!WEAPON_TYPES[weaponType()]?.ammo;
    const rangedMult = () => Object.keys(player.state.buffs).reduce((m, id) => m * (STATUS_DEFS[id]?.rangedMult ?? 1), 1);

    function makeArrow(kind) {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(shaftGeo, wood), new THREE.Mesh(headGeo, steel));
        const f = new THREE.Mesh(fletchGeo, feather);
        g.add(f, f.clone().rotateZ(Math.PI / 2));
        return g;
    }

    // ---- the arc ----
    const tmpAim = new THREE.Vector3();
    const reachOf = type => (WEAPON_TYPES[type].range / 32) * 6;   /* (twice the old 3D tuning: a bow ~28 m, ~36 m at 45° full drawn — 14 m was a sling's reach) */
    const speedOf = (type, draw) => Math.sqrt(1.3 * reachOf(type) * GRAVITY) * (type === 'crossbow' ? 1.1 : 0.55 + 0.45 * draw);
    const muzzle = () => { const p = player.state, f = cam.forward(); return p.pos.clone().setY(p.pos.y + 1.45).add(tmpAim.set(f.x, 0, f.z).normalize().multiplyScalar(0.5)); };
    // the velocity that carries a shot from `from` to `to` at speed v (the low arc; out of reach: 45°, as far as it goes)
    function solve(from, to, v) {
        const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1e-3, dy = to.y - from.y, g = GRAVITY;
        const disc = v ** 4 - g * (g * d * d + 2 * dy * v * v);
        const th = disc < 0 ? Math.PI / 4 : Math.atan2(v * v - Math.sqrt(disc), g * d);
        return new THREE.Vector3(dx / d * Math.cos(th) * v, Math.sin(th) * v, dz / d * Math.cos(th) * v);
    }
    // a tap: the nearest foe ahead within reach (its chest), else null
    function autoTarget(type, from, v) {
        const f = cam.forward(), fl = Math.hypot(f.x, f.z) || 1, R = (v * v) / GRAVITY;
        let best = null, bd = Infinity;
        for (const h of world.current.hittables ?? []) {
            if (!h.alive) continue;
            const dx = h.pos.x - from.x, dz = h.pos.z - from.z, d = Math.hypot(dx, dz);
            if (d > R * 0.95 || d < 1 || (dx * f.x + dz * f.z) / (d * fl) < 0.8) continue;
            if (d < bd) { bd = d; best = h; }
        }
        return best ? best.pos.clone().setY(best.pos.y + 1.0) : null;
    }
    // the aim's preview (aiming.js): the arc from the bow to `to` with the draw `held` seconds gives — points every ~0.6 m
    // until it meets the ground (land: where); reach: how far it can go now
    function shotSpec() {
        const type = weaponType(), drawOf = held => (type === 'crossbow' ? 1 : Math.min(1, held / DRAW_S));
        return {
            kind: type, drawOf,
            reach: held => (speedOf(type, drawOf(held)) ** 2) / GRAVITY,
            arc(to, held, groundY, out) {
                const from = muzzle(), vel = solve(from, to, speedOf(type, drawOf(held))), q = from.clone();
                out.length = 0; let land = null;
                for (let i = 0; i < 400; i++) {
                    const dt = 0.6 / Math.max(5, vel.length());
                    vel.y -= GRAVITY * dt; q.addScaledVector(vel, dt);
                    out.push(q.x, q.y, q.z);
                    if (q.y < groundY(q.x, q.z, q.y)) { land = q.clone(); break; }
                }
                return land;
            },
        };
    }

    // opts: at (a point to land on: an aimed shot), draw (0..1, a bow's pull) — and for style skills: mult, rangeMult,
    // status { id, ms }, pierce — a skill shot ignores the bow's own cooldown
    function shoot(opts = null) {
        const p = player.state;
        if (!armed() || (cd > 0 && !opts) || p.dead || p.cast) return false;
        const type = weaponType(), W = WEAPON_TYPES[type];
        let id = stats.takeAmmo(W.ammo);
        if (!id && stats.refillQuiver(W.ammo)) id = stats.takeAmmo(W.ammo);
        if (!id) { hud.message(W.ammo === 'bolt' ? 'Out of bolts' : 'Out of arrows'); return false; }
        cd = (W.cooldown / 1000) * M.levelCooldownMult(stats.weaponLevel(type));
        const draw = type === 'crossbow' ? 1 : Math.max(0, Math.min(1, opts?.draw ?? 0.8)), v = speedOf(type, draw) * (opts?.rangeMult ? 1.15 : 1);
        const from = muzzle(), target = opts?.at ?? autoTarget(type, from, v);
        const vel = target ? solve(from, target, v) : (() => { const f = cam.forward(); return new THREE.Vector3(f.x, Math.max(-0.3, f.y + 0.08), f.z).normalize().multiplyScalar(v); })();
        const aim = tmpAim.set(vel.x, 0, vel.z).normalize();
        p.facing = Math.atan2(aim.x, aim.z);
        // The bow: loosed from full draw, then the hand back to the quiver, nocked and drawn again (0.64); the crossbow kicks, is cranked, a new bolt set.
        if (type === 'crossbow') player.playMove('xbow', Math.max(0.5, cd), 'R'); else player.playMove(opts ? 'loose' : 'bowshot', opts ? 0.45 : Math.max(0.65, cd), 'R');
        const mesh = makeArrow(AMMO[id]?.type);
        mesh.position.copy(from);
        group.add(mesh);
        const range = reachOf(type) * 4 * (opts?.rangeMult ?? 1);   /* (a safety: the arc ends on the ground first) */
        if (opts) mesh.scale.setScalar(1.25);
        shafts.push({ id, type, mesh, pos: from, vel, travelled: 0, range, stuck: 0, opts, struck: new Set(), power: type === 'crossbow' ? 1 : 0.6 + 0.4 * draw });
        api.onShot?.(from, vel, type);   /* online: the others see it fly */
        return true;
    }

    function damage(id, type) {
        const W = WEAPON_TYPES[type];
        const base = 8 + stats.attributes.strength * 1.5 + stats.attributes.intelligence * 1.0 + Math.floor(Math.random() * 6) - 2;
        return Math.max(1, Math.floor(base * W.dmgMult * M.levelDamageMult(stats.weaponLevel(type)) * (AMMO[id]?.mult ?? 1) * rangedMult()));
    }

    const tmp = new THREE.Vector3();
    function update(dt) {
        cd = Math.max(0, cd - dt);
        const m = world.current;
        // Quiver refills after a while out of the fight.
        calm = (m.hittables ?? []).some(h => h.engaged) ? 0 : calm + dt * 1000;
        if (calm > REFILL_MS && armed()) { stats.refillQuiver(WEAPON_TYPES[weaponType()].ammo); calm = 0; }

        for (let i = shafts.length - 1; i >= 0; i--) {
            const s = shafts[i];
            if (s.stuck) {   // sticking in the ground for a moment
                s.stuck -= dt;
                if (s.stuck <= 0) { group.remove(s.mesh); shafts.splice(i, 1); }
                continue;
            }
            const steps = 4;
            let done = false;
            for (let k = 0; k < steps && !done; k++) {
                s.vel.y -= GRAVITY * dt / steps;
                tmp.copy(s.vel).multiplyScalar(dt / steps);
                s.pos.add(tmp);
                s.travelled += tmp.length();
                for (const h of s.ghost ? [] : m.hittables ?? []) {   /* another player's arrow: seen, harmless (their own game hits) */
                    if (!h.alive || s.struck.has(h) || Math.hypot(h.pos.x - s.pos.x, h.pos.z - s.pos.z) > 0.5 || s.pos.y < h.pos.y || s.pos.y > h.pos.y + 2.1) continue;
                    const dmg = Math.max(1, Math.round(damage(s.id, s.type) * (s.opts?.mult ?? 1) * s.power));   /* (a half-drawn bow hits softer) */
                    h.hit(dmg, player.state.pos, 0, player.lastCtx, s.opts?.status ?? (AMMO[s.id]?.status ? { id: AMMO[s.id].status } : null));
                    s.struck.add(h);
                    if (h.kind === 'deer') hud.floater(h.pos.clone().setY(h.pos.y + 1.9), `${dmg}`, '#ffe0a0');
                    const killed = !h.alive;
                    recordHit(h, s.id, killed);
                    stats.gainWeaponPoints(s.type, M.hitGain(killed));
                    if (killed) for (const back of ammoBack(h._ammoIn, h._blownUp)) {
                        for (let n = 0; n < back.qty; n++) loot.drop([{ id: back.id, chance: 1 }], h.pos);
                        h._ammoIn = null;
                    }
                    if (s.opts?.pierce) continue;   // through, to the next in the row
                    group.remove(s.mesh); shafts.splice(i, 1);
                    done = true;
                    break;
                }
                if (done) break;
                if (m.projectileHit(s.pos) || s.travelled > s.range) { s.stuck = 6; done = true; }
            }
            if (shafts[i] === s) {
                s.mesh.position.copy(s.pos);
                if (!s.stuck) s.mesh.lookAt(tmp.copy(s.pos).add(s.vel));
            }
        }
    }

    // Another player's arrow (online): flies and sticks like ours, hits nothing.
    function ghost(from, vel, type = 'bow') {
        const mesh = makeArrow(null);
        mesh.position.copy(from);
        group.add(mesh);
        shafts.push({ ghost: true, type, mesh, pos: from.clone(), vel: vel.clone(), travelled: 0, range: 400, stuck: 0, opts: null, struck: new Set(), power: 0 });
    }
    const api = {
        armed, shoot, update, shotSpec, ghost, onShot: null,
        setScene(scene) { scene.add(group); },
        ready: () => (armed() ? stats.readyAmmo(WEAPON_TYPES[weaponType()].ammo) : null),
        spare: () => (armed() ? stats.spareAmmo(WEAPON_TYPES[weaponType()].ammo) : null),
    };
    return api;
}
