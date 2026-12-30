// The talk stage (2026-12-29, the user: "I want them to be face to face with Eldrin, zoom on them and make them look like
// they talk together"). While a conversation is open the game is paused, so this moves the two bodies itself: they turn to
// each other, breathe, and whoever speaks gestures (character.js talkPose). The camera cuts between them, always on the
// same side of the line that joins them, with a slow push in; the narrator's lines get both of them in the frame.
import * as THREE from 'three';

const CSS = 'body.talking > *:not(canvas):not(#dlg):not(#fade), body.talking #minimap { visibility: hidden !important; } body.talking #minimap * { visibility: hidden !important; }';
const STAFF_FREE = 1;   /* (frame()'s side on his left hand) */
const LENS = 34;   /* (a longer lens than the game's 55: a face, not a room) */
const sm = k => { const v = Math.max(0, Math.min(1, k)); return v * v * (3 - 2 * v); };
const turn = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

/** other(name, pos): someone else standing by who has a line of their own (a friend, a passer-by), or null. */
export function createTalkStage({ camera, body, player, hero = 'Eldrin', other = () => null }) {
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    const A = new THREE.Vector3(), B = new THREE.Vector3(), eye = new THREE.Vector3(), look = new THREE.Vector3(), from = new THREE.Vector3(), fromL = new THREE.Vector3(), v = new THREE.Vector3(), v2 = new THREE.Vector3();
    let on = null;

    const headOf = (model, pos, height, out) => { const h = model?.rig?.head; if (h) { h.getWorldPosition(out); out.y += 0.09; } else out.set(pos.x, pos.y + height * 0.8, pos.z); return out; };
    const free = (map, p) => !(map.camBlockedAt?.(p.x, p.z, p.y)) && p.y > (map.heightAt ? map.heightAt(p.x, p.z) : -1e9) + 0.25;

    function begin(person) {
        const P = player.state.pos, N = person.pos;
        let dx = P.x - N.x, dz = P.z - N.z, d = Math.hypot(dx, dz); if (d < 0.05) { dx = Math.sin(player.state.facing + Math.PI); dz = Math.cos(player.state.facing + Math.PI); d = 1; }
        const root = person.model?.root ?? null;
        on = { person, t: 0, line: -1, shotT: 0, side: 0, pull: 1, w: 0, fov: camera.fov, yaw: root?.rotation.y ?? 0, from: { x: P.x, z: P.z }, to: null, n: 0 };
        const want = 1.45;   /* (an arm's length and a half: nobody talks into a chest, nor from across a room) */
        if (d < want) on.to = { x: N.x + dx / d * want, z: N.z + dz / d * want };
        from.copy(camera.position); camera.getWorldDirection(fromL).multiplyScalar(3).add(from);
    }

    /* how much of the screen is free above the text box (0…1): the face is centred in that part */
    let open = 1, openT = 0;
    const box = () => { const e = document.getElementById('dlg'), r = e?.getBoundingClientRect(); open = r?.height ? Math.max(0.3, Math.min(1, r.top / innerHeight)) : 1; };
    /* what stands between a face and the camera: a door, a stall, a post. Asked once per shot (a ray through the place's meshes) */
    const ray = new THREE.Raycaster(), dir = new THREE.Vector3();
    const near = [], ball = new THREE.Sphere(), T2 = new THREE.Vector3(), p2 = new THREE.Vector3(), across = new THREE.Vector3();
    /* what could stand in the way, gathered once a talk: the solid meshes within ten metres */
    function gather(map, at) {
        near.length = 0; const mine = body().root, his = on.person.model?.root;
        const walk = o => {
            if (!o.visible || o === mine || o === his || o.userData?.dynamic) return;
            if (o.isMesh && !o.isSkinnedMesh && !o.material?.isShaderMaterial) {
                if (o.isInstancedMesh) near.push(o);
                else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (ball.distanceToPoint(at) < 10) near.push(o); }
            }
            for (const c of o.children) walk(c);
        };
        walk(map.scene);
    }
    function clear(T, p) {
        dir.subVectors(p, T); const far = dir.length(); dir.divideScalar(far || 1);
        ray.far = Math.max(0.05, far - 0.3); ray.camera = camera;
        /* both ways: a wall drawn on one side only (a hut's roof, a tent) is met from the camera's side, not from the face's */
        ray.set(v2.copy(T).addScaledVector(dir, 0.3), dir); const a = ray.intersectObjects(near, false)[0];
        ray.set(v2.copy(p), dir.negate()); const b = ray.intersectObjects(near, false).pop();
        return Math.min(a ? a.distance + 0.3 : Infinity, b ? far - b.distance : Infinity);
    }
    /* the face and a hand's breadth either side of it: a post must not cut it in two */
    function sight(map, T, p) {
        across.set(-(p.z - T.z), 0, p.x - T.x).normalize(); let m = clear(T, p);
        for (const o of [-0.17, 0.17]) m = Math.min(m, clear(T2.copy(T).addScaledVector(across, o), p2.copy(p).addScaledVector(across, o * 0.4)));
        return m;
    }

    /** The camera's place for this line. who: 'npc' | 'hero' | 'both'; close: 0 over the shoulder … 1 the face alone. */
    function frame(map, who, close, side, push) {
        const T = who === 'hero' ? A : B, O = who === 'hero' ? B : A;
        v.set(O.x - T.x, 0, O.z - T.z); const D = Math.max(0.6, v.length()); v.divideScalar(D);
        const rx = -v.z * side, rz = v.x * side;
        if (who === 'both') {
            const w = 2.5 + D * 0.7 - push * 0.2;
            const s = who === 'hero' ? -1 : 1;
            look.set((A.x + B.x) / 2, (A.y + B.y) / 2 - 0.2 - (1 - open) * 0.6, (A.z + B.z) / 2); eye.set(look.x + rx * s * w, look.y + 0.25, look.z + rz * s * w);
        } else {
            const far = 0.5 / open / 0.61;   /* (the whole head in the free part) */
            const out = Math.max(far, close ? 1.35 - push * 0.16 : Math.min(D, 1.9) + 0.8 - push * 0.12), wide = !close ? 0.66 : out > D - 0.35 ? Math.max(0.5, 0.62 * out / D) : 0.5;   /* (a tall box of choices sends the camera back past the other's shoulder: round it) */
            eye.set(T.x + v.x * out + rx * wide, T.y + (close ? 0.02 : Math.max(0.1, O.y - T.y + 0.08)), T.z + v.z * out + rz * wide);
            const dist = eye.distanceTo(T); look.set(T.x, T.y - (1 - open * 0.92) * Math.tan(LENS * Math.PI / 360) * dist, T.z);   /* (the face in the middle of what the text box leaves) */
        }
        /* a wall or the ground in the way: closer, until it is clear */
        for (let i = 0; i < 6 && !free(map, eye); i++) eye.lerp(look, 0.16);
        if (on.pull < 1) eye.lerpVectors(who === 'both' ? look : T, eye, on.pull);
    }

    function update(dt, map, dlg) {
        if (!on) return;
        const { person } = on, P = player.state.pos, model = person.model ?? null, mine = body();
        on.t += dt;
        if (on.to) {   /* a step back, if there is room */
            const k = sm(on.t / 0.7), x = on.from.x + (on.to.x - on.from.x) * k, z = on.from.z + (on.to.z - on.from.z) * k;
            if (map.blockedAt?.(x, z, 0.35, P.y) || (map.heightAt && !map.stations?.length && Math.abs(map.heightAt(x, z) - P.y) > 0.6)) on.to = null;
            else { P.x = x; P.z = z; if (k >= 1) on.to = null; }
        }
        const a = Math.atan2(person.pos.x - P.x, person.pos.z - P.z), k = 1 - Math.exp(-dt * 7);
        player.state.facing = turn(player.state.facing, a, k); mine.root.position.x = P.x; mine.root.position.z = P.z; mine.root.rotation.y = player.state.facing;
        const speaker = dlg.speaker, talking = dlg.typing, who = !speaker ? 'both' : speaker === hero ? 'hero' : 'npc', third = who === 'npc' ? (o => (o && o !== person && o.model !== model ? o : null))(other(speaker, person.pos)) : null;
        mine.update(dt, { speed: 0, sprinting: false, hopK: null, talk: { k: who === 'hero' && talking ? 1 : 0, w: 1 } });
        if (model) {
            model.root.rotation.y = turn(model.root.rotation.y, a + Math.PI, k); if (typeof person.facing === 'number') person.facing = model.root.rotation.y;
            model.update(dt, { speed: 0, sprinting: false, hopK: null, talk: { k: who === 'npc' && !third && talking ? 1 : 0, w: 1 } });
        }
        if (third) { const R = third.model.root; R.rotation.y = turn(R.rotation.y, Math.atan2(person.pos.x - third.pos.x, person.pos.z - third.pos.z), k * 0.5); third.model.update(dt, { speed: 0, sprinting: false, hopK: null, talk: { k: talking ? 1 : 0, w: 1 } }); R.updateMatrixWorld(true); }
        mine.root.updateMatrixWorld(true); model?.root.updateMatrixWorld(true);
        headOf(mine, P, 2, A); headOf(model, person.pos, person.height ?? 2.2, B);
        if (!on.side) {   /* on his left: the staff is in the right hand, and would stand before the other's face. The other side when this one is blocked (the staff put away meanwhile) */
            gather(map, B); box(); on.side = STAFF_FREE; const seen = s => { frame(map, 'npc', 0, s, 0); const a = sight(map, B, eye) / eye.distanceTo(B); frame(map, 'hero', 0, -s, 0); return Math.min(1, a) + Math.min(1, sight(map, A, eye) / eye.distanceTo(A)) * 0.6; };
            if (seen(STAFF_FREE) < 1.55 && seen(-STAFF_FREE) > seen(STAFF_FREE) + 0.2) { on.side = -STAFF_FREE; on.staff = mine.mounts?.R ?? null; if (on.staff) on.staff.visible = false; }
        }
        if (third) headOf(third.model, third.pos, third.height ?? 2.2, B);   /* (this line's face is theirs) */
        const asking = !!dlg.choosing;
        const cut = dlg.line !== on.line || who !== on.who; if (cut) { on.line = dlg.line; on.who = who; on.n++; on.shotT = 0; }
        on.shotT += dt; if (cut || (openT -= dt) < 0) { box(); openT = 0.25; }
        const side = who === 'hero' ? -on.side : on.side, close = third || on.n % 3 === 0 || dlg.choosing ? 1 : on.n === 1 ? 0 : on.n % 2;
        if (cut || asking !== on.asking) { on.asking = asking; on.pull = 1; frame(map, who, close, side, 0); const T = who === 'both' ? look : who === 'hero' ? A : B, L = eye.distanceTo(T), S = sight(map, T, eye); on.pull = S < L ? Math.max(0.3, (S - 0.12) / L) : 1; }
        frame(map, who, close, side, sm(on.shotT / 9));
        document.body.classList.add('talking');
        on.w = Math.min(1, on.w + dt / 0.8); const w = sm(on.w);   /* (the first shot eases in from the game's camera; the next ones cut) */
        camera.position.lerpVectors(from, eye, w); camera.lookAt(v.lerpVectors(fromL, look, w));
        const fov = on.fov + (LENS - on.fov) * w; if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    }

    function end() {
        if (!on) return;
        document.body.classList.remove('talking');
        camera.fov = on.fov; camera.updateProjectionMatrix();
        if (on.staff) on.staff.visible = true;
        const r = on.person.model?.root; if (r && typeof on.person.facing !== 'number') r.rotation.y = on.yaw;
        on = null;
    }
    return { begin, update, end, get on() { return !!on; } };
}
