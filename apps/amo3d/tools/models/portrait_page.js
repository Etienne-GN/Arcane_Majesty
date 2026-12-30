// The page side of portrait.mjs: draws characters in several views on one canvas, with the game's own light and shading.
import * as THREE from 'three';
import { createCharacter } from '/src/content/models/character.js';
export async function sheet(looks, views, W, H, cols) {
    document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#59636c;overflow:hidden';
    const rows = Math.ceil(views.length / cols), cw = W / cols, ch = H / rows;
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setScissorTest(true); document.body.append(r.domElement);
    const errs = [], chars = {};
    for (const [k, look] of Object.entries(looks)) try { const c = createCharacter(look); c.root.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); chars[k] = c; } catch (e) { errs.push(`${k}: ${e.stack.slice(0, 400)}`); }
    let tris = {};
    for (const [i, v] of views.entries()) {
        const c = chars[v.who]; if (!c) continue;
        const sc = new THREE.Scene(); sc.background = new THREE.Color('#59636c'); sc.add(new THREE.HemisphereLight(0xdfeaff, 0x6a6258, 1.5));
        const sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.position.set(-2.2, 4, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 2.2, bottom: -0.4 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sc.add(sun);
        const fl = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6d7a5a })); fl.receiveShadow = true; sc.add(fl);
        sc.add(c.root); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0);
        const P = { speed: 0, sprinting: false, hopK: null, ...(v.pose ?? {}) }, n = v.n ?? 40; for (let f = 0; f < n; f++) c.update(1 / 30, P);
        c.root.updateMatrixWorld(true);
        const a = v.yaw ?? 0, p = v.pitch ?? 0.06, d = v.dist ?? 4.6, t = v.at ?? [0, 0.92, 0], fov = v.fov ?? 25;
        const cam = new THREE.PerspectiveCamera(fov, cw / ch, 0.05, 50); cam.position.set(t[0] + Math.sin(a) * Math.cos(p) * d, t[1] + Math.sin(p) * d, t[2] + Math.cos(a) * Math.cos(p) * d); cam.lookAt(...t);
        const x = (i % cols) * cw, y = H - (Math.floor(i / cols) + 1) * ch; r.setViewport(x, y, cw, ch); r.setScissor(x, y, cw, ch); r.render(sc, cam); tris[v.who] ??= r.info.render.triangles;
    }
    return JSON.stringify({ errs, tris });
}
