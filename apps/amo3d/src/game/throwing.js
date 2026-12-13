// Throwing (0.64, the user 2026-12-12: "make throwing small rocks possible to distract enemies"): a thrown item (a small rock,
// items.js throwable) queued by its onUse (stats._throwQueue) leaves the hand as the throw's arm comes over, flies in an arc,
// and where it lands it clatters: every foe within EARSHOT that is not already fighting goes to look (its distract(point)).
import * as THREE from 'three';
import { sfx } from '../engine/sfx.js';

const SPEED = 15, LIFT = 4.5, GRAVITY = 12, EARSHOT = 12, THROW_S = 0.6, RELEASE = 0.42, LIE_S = 6;

export function createThrowing({ stats, player, cam, world, hud }) {
    const group = new THREE.Group();
    const geo = new THREE.DodecahedronGeometry(0.06, 0).scale(1, 0.7, 1);
    const mat = new THREE.MeshStandardMaterial({ color: 0x8a8580, flatShading: true });
    const stones = [];
    let pending = null, lastLanding = null;   /* (a throw begun: the stone leaves the hand at RELEASE of the throw) */

    function begin() {
        const p = player.state;
        const aim = cam.forward();
        p.facing = Math.atan2(aim.x, aim.z);
        player.playMove('throw', THROW_S, 'R');
        pending = { t: 0, aim: aim.clone() };
    }

    function release(aim) {
        const p = player.state;
        const side = new THREE.Vector3(Math.cos(p.facing), 0, -Math.sin(p.facing));   /* (the right hand's side) */
        const pos = p.pos.clone().setY(p.pos.y + 1.7).addScaledVector(side, -0.25).addScaledVector(aim, 0.3);
        const vel = new THREE.Vector3(aim.x, 0, aim.z).normalize().multiplyScalar(SPEED).setY(LIFT + aim.y * SPEED * 0.6);
        const mesh = new THREE.Mesh(geo, mat); mesh.position.copy(pos); mesh.castShadow = true; group.add(mesh);
        stones.push({ mesh, pos, vel, landed: 0, spin: new THREE.Vector3(Math.random() * 9, Math.random() * 9, 0) });
        sfx.whoosh?.();
    }

    function land(s) {
        const at = s.pos;
        lastLanding = { x: at.x, y: at.y, z: at.z, flew: s.flew };
        sfx.parry?.();
        let drawn = 0;
        for (const h of world.current.hittables ?? []) {
            if (!h.alive || h.engaged || !h.distract || Math.hypot(h.pos.x - at.x, h.pos.z - at.z) > EARSHOT) continue;
            h.distract({ x: at.x, z: at.z }); drawn++;
        }
        if (drawn) hud.message?.(drawn > 1 ? 'They turn toward the sound.' : 'It turns toward the sound.');
    }

    function update(dt) {
        if (world.current?.scene && group.parent !== world.current.scene) world.current.scene.add(group);   /* (in the map shown) */
        const p = player.state;
        if ((stats._throwQueue ?? 0) > 0 && !pending && !p.dead && !p.move && !p.strike && !p.cast && !p.mounted) { stats._throwQueue--; begin(); }
        if (p.dead) stats._throwQueue = 0;
        if (pending && (pending.t += dt / THROW_S) >= RELEASE) { release(pending.aim); pending = null; }
        const m = world.current;
        for (let i = stones.length - 1; i >= 0; i--) {
            const s = stones[i];
            if (s.landed) { if ((s.landed -= dt) <= 0) { group.remove(s.mesh); stones.splice(i, 1); } continue; }
            s.vel.y -= GRAVITY * dt;
            s.pos.addScaledVector(s.vel, dt); s.flew = (s.flew ?? 0) + dt;
            s.mesh.rotation.x += s.spin.x * dt; s.mesh.rotation.y += s.spin.y * dt;
            const g = m.groundAt ? m.groundAt(s.pos.x, s.pos.z, s.pos.y + 0.5) : m.heightAt(s.pos.x, s.pos.z);
            const wall = m.blockedAt?.(s.pos.x, s.pos.z, 0.05, s.pos.y) === 'wall';
            if (s.pos.y <= g + 0.04 || wall) { s.pos.y = Math.max(s.pos.y, g + 0.04); s.landed = LIE_S; land(s); }
            s.mesh.position.copy(s.pos);
        }
    }

    return { update, get busy() { return !!pending; }, get lastLanding() { return lastLanding; } };
}
