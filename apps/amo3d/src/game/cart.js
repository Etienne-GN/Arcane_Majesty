// The cart (0.68 Mounts, H3, 2026-12-17): a two-wheeled charrette bought at a stable and hitched to your horse. It
// trails behind the horse on its shafts (a trailer: the axle follows the hitch at the shafts' length), so turns are
// wide, it will not climb steep ground, and the horse cannot jump with it. Its load is a big store of its own, opened
// beside it like a chest (stats.chestContents.cart). Unhitch it anywhere: it stays there (stats.flags.cart).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flat } from '../engine/lib.js';

export const CART_PRICE = 150;
const L = 2.7;          // (the hitch, behind the horse's middle, to the cart's axle)
const HITCH = 1.15;     // (the horse's middle to the hitch)
const R = 0.62;         // (the wheels' radius)

const box = (w, h, d, x, y, z, col, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); if (rx) g.rotateX(rx); g.translate(x, y, z);
    const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = 0.9 + ((i / 6 | 0) % 3) * 0.05; a.set([c.r * k, c.g * k, c.b * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };

/** The cart in its own frame: the axle at the origin (y = R above the ground), +z toward the horse. */
export function buildCart() {
    const wood = '#7a5636', dark = '#4a3220', iron = '#3a3a3e', parts = [];
    const bedY = R + 0.18;
    parts.push(box(1.5, 0.1, 2.3, 0, bedY, -0.15, wood));                           // (the bed)
    for (const sx of [-1, 1]) parts.push(box(0.08, 0.5, 2.3, sx * 0.75, bedY + 0.3, -0.15, wood));   // (the sides)
    parts.push(box(1.58, 0.5, 0.08, 0, bedY + 0.3, -1.3, wood), box(1.58, 0.36, 0.08, 0, bedY + 0.23, 1.0, wood));
    for (const sx of [-1, 1]) for (const z of [-1.25, -0.15, 0.95]) parts.push(box(0.1, 0.62, 0.1, sx * 0.78, bedY + 0.32, z, dark));   // (the stakes)
    parts.push(box(1.7, 0.12, 0.12, 0, R, 0, iron));                                 // (the axle)
    for (const sx of [-1, 1]) parts.push(box(0.09, 0.09, 2.5, sx * 0.5, bedY - 0.02, 2.05, dark, -0.06));   // (the shafts, to the horse)
    parts.push(box(1.1, 0.08, 0.08, 0, bedY + 0.02, 1.45, dark));                     // (a crossbar)
    parts.push(box(0.12, bedY - 0.05, 0.12, 0, (bedY - 0.05) / 2, -1.2, dark));       // (the prop at the back)
    const body = new THREE.Mesh(mergeGeometries(parts), flat(0xffffff, { vertexColors: true }));
    body.castShadow = body.receiveShadow = true;
    const g = new THREE.Group(); g.add(body);
    const wheels = [];
    for (const sx of [-1, 1]) {
        const wp = [], n = 10;
        const rim = new THREE.TorusGeometry(R - 0.04, 0.05, 4, 14).toNonIndexed(); rim.rotateY(Math.PI / 2);
        const c = new THREE.Color(dark), cnt = rim.attributes.position.count, a = new Float32Array(cnt * 3); for (let i = 0; i < cnt; i++) a.set([c.r, c.g, c.b], i * 3);
        rim.setAttribute('color', new THREE.BufferAttribute(a, 3)); rim.deleteAttribute('uv'); wp.push(rim);
        for (let k = 0; k < n / 2; k++) wp.push(box(0.05, 2 * R - 0.1, 0.05, 0, 0, 0, wood, (k / (n / 2)) * Math.PI));   // (the spokes)
        wp.push(box(0.16, 0.2, 0.2, 0, 0, 0, iron));                                   // (the hub)
        const w = new THREE.Mesh(mergeGeometries(wp.map(q => { q.deleteAttribute('normal'); q.computeVertexNormals(); return q; })), body.material);
        w.position.set(sx * 0.9, R, 0); w.castShadow = true; g.add(w); wheels.push(w);
    }
    return { root: g, wheels };
}

export function createCart({ stats, hud, save, dialogue, chests, horseRoot, horseName, isMounted, onHitch = () => {} }) {
    let model = null, scene = null, station = null;
    const C = () => stats.flags?.cart ?? null;
    const tmp = new THREE.Vector3();

    function place(m, c) {
        if (!model) model = buildCart();
        if (scene !== m.scene) { scene?.remove(model.root); m.scene.add(model.root); scene = m.scene; station = null; }
        if (!station) { station = { mode: 'cart', title: 'Your cart', pos: new THREE.Vector3() }; m.stations.push(station); }
        model.root.position.set(c.x, m.heightAt(c.x, c.z), c.z); model.root.rotation.y = c.yaw ?? 0;
    }
    /** Every frame in the open world: the cart where it was left, or trailing behind the horse. */
    function update(m, dt, inWorld) {
        const c = C();
        if (!c?.owned || !inWorld) { if (model) model.root.visible = false; return; }
        place(m, c); model.root.visible = true;
        if (c.hitched) {
            const hr = horseRoot(); if (!hr) return;
            const hy = hr.rotation.y, hx = hr.position.x - Math.sin(hy) * HITCH, hz = hr.position.z - Math.cos(hy) * HITCH;
            let dx = c.x - hx, dz = c.z - hz; const d = Math.hypot(dx, dz) || 1;
            if (d > L * 3) { dx = -Math.sin(hy) * L; dz = -Math.cos(hy) * L; } else { dx = dx / d * L; dz = dz / d * L; }   /* (the horse came from far: the cart is behind it) */
            const nx = hx + dx, nz = hz + dz, moved = Math.hypot(nx - c.x, nz - c.z), fwd = Math.sign((hx - c.x) * (nx - c.x) + (hz - c.z) * (nz - c.z)) || 1;
            c.x = nx; c.z = nz; c.yaw = Math.atan2(-dx, -dz);
            for (const w of model.wheels) w.rotation.x += fwd * moved / R;
            place(m, c);
            const ay = m.heightAt(c.x, c.z), ty = m.heightAt(hx, hz);
            model.root.rotation.x = 0; model.root.rotation.order = 'YXZ'; model.root.rotation.x = -Math.atan2(ty - ay, L) * 0.9;   /* (the shafts down to the horse's back) */
            const sx = Math.cos(c.yaw), sz = -Math.sin(c.yaw), lw = m.heightAt(c.x - sx * 0.9, c.z - sz * 0.9), rw = m.heightAt(c.x + sx * 0.9, c.z + sz * 0.9);
            model.root.rotation.z = Math.atan2(lw - rw, 1.8);
        } else {
            model.root.rotation.order = 'YXZ'; model.root.rotation.x = 0.06; model.root.rotation.z = 0;   /* (unhitched: resting on its prop) */
        }
        station.pos.copy(tmp.set(c.x, model.root.position.y, c.z));
    }

    function hitch() {
        const c = C(), hr = horseRoot(); if (!c || !hr) return;
        const d = Math.hypot(hr.position.x - c.x, hr.position.z - c.z);
        if (d > 14) { hud.message(`${horseName()} is too far — whistle for it first`); return; }
        c.hitched = true; onHitch(true, { x: c.x + Math.sin(c.yaw ?? 0) * (L + HITCH), z: c.z + Math.cos(c.yaw ?? 0) * (L + HITCH), facing: c.yaw ?? 0 });
        hud.banner(`${horseName()} is hitched to the cart`); save();
    }
    function unhitch() { const c = C(); if (!c) return; c.hitched = false; onHitch(false); hud.banner('The cart is unhitched — it stays here'); save(); }
    function use() {
        const c = C(); if (!c) return;
        dialogue.start([{ speaker: '', text: c.hitched ? `Your cart, hitched to ${horseName()}.` : 'Your cart.', choices: [
            { text: 'Open the load', onPick: () => setTimeout(() => chests.toggle('cart', 'The cart\'s load'), 0) },
            c.hitched ? { text: 'Unhitch it here', onPick: unhitch } : { text: `Hitch ${horseName()} to it`, onPick: hitch },
            { text: 'Leave it' }] }]);
    }
    /** The cart behind a horse standing at `at` (facing at.facing). */
    function placeBehind(at) { const c = C(), k = L + HITCH; if (!c) return; Object.assign(c, { x: at.x - Math.sin(at.facing) * k, z: at.z - Math.cos(at.facing) * k, yaw: at.facing }); }
    /** The stable master's lines about carts (stables.js asks). */
    function stableChoices(at) {   /* (at: outside the stable's gate, facing the road) */
        const c = C(), gold = stats.gold ?? 0;
        const bring = () => { stats.flags.cart = { ...(stats.flags.cart ?? {}), owned: true, hitched: true }; placeBehind(at); onHitch(true, at); };
        if (!c?.owned) return [{ text: `Buy a cart — ${CART_PRICE} gold`, onPick: () => {
            if (gold < CART_PRICE) { hud.message(`Not enough gold — ${CART_PRICE} needed`); return; }
            stats.gold -= CART_PRICE; bring(); hud.banner(`A cart — yours, hitched to ${horseName()}`); save(); } }];
        return [{ text: 'Have my cart brought here', onPick: () => { bring(); hud.banner(`Your cart waits by the gate, hitched to ${horseName()}`); save(); } }];
    }
    return { update, use, stableChoices, placeBehind, get hitched() { return !!C()?.owned && !!C()?.hitched; }, get model() { return model; }, unhitch };
}
