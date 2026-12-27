// The outdoor shell every open-air map shares: sky dome, sun (with shadows that follow the player),
// hemisphere light, fog and weather, driven by the hour and weather in ctx (amo clock + weather) and
// tinted by the map's mood { fog, fogNear, fogFar, fogMix, light, nightFloor }.
import * as THREE from 'three';
import { skyState, createWeather } from './sky.js';
import { radialTexture } from './lib.js';
import { SKY_UNI, gradeLight, setHaze, setRim, setWater, setWind, look } from './look.js';

export function createOutdoorShell(scene, { quality, mood = {} }) {
    const M = mood;
    // Everything the shell adds is tagged, so the open world can lift a place's own content out of its scene (stamps).
    const shellAdd = (...os) => { for (const o of os) { o.userData.shell = true; scene.add(o); } };
    const horizon = new THREE.Color(M.fog ?? '#c9d6d4');
    scene.background = horizon.clone();
    scene.fog = new THREE.Fog(horizon.clone(), M.fogNear ?? 50, Math.min(quality.fogCap ?? Infinity, (M.fogFar ?? 200) * quality.fogFar));
    const sky = new THREE.Mesh(new THREE.SphereGeometry(450, 24, 12), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, ...SKY_UNI },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform vec4 uHz; uniform vec4 uHzSun; uniform vec4 uHzGL; varying vec3 vP;
            void main(){ float t = clamp(vP.y * 1.8 + 0.05, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(t, 0.8)), 1.0);
            if (uHz.x > 0.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, uHzGL.rgb, pow(max(dot(normalize(vP), uHzSun.xyz), 0.0), 6.0) * uHz.z);   /* (the haze's glow toward the sun: engine/look.js) */
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            }`,
    }));
    sky.renderOrder = -1;
    sky.userData.dynamic = true;
    shellAdd(sky);
    const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x5c4e36, 1);   /* (0.69: the ground bounce lighter, shade no longer near black) */
    shellAdd(hemi);
    const sun = new THREE.DirectionalLight(0xfff0d0, 2.5);
    const SR = quality.shadowRange ?? 48;
    sun.castShadow = quality.shadows;
    sun.shadow.mapSize.set(quality.shadowMap, quality.shadowMap);
    Object.assign(sun.shadow.camera, { left: -SR, right: SR, top: SR, bottom: -SR, near: 1, far: 320 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
    shellAdd(sun, sun.target);
    const weatherFx = createWeather(scene, quality);
    const moodFog = new THREE.Color(M.fog ?? '#c9d6d4'), fogCol = new THREE.Color();

    // The Umbral Plane's sky (mood.plane 'nythoria'): the eclipsed sun — a black disc in a silver corona — falling ash,
    // and crows wheeling overhead (mood.crows: how many, round mood.crowsAt).
    const umbral = M.plane === 'nythoria';
    let eclipse = null, ash = null, crows = null;
    if (umbral) {
        eclipse = new THREE.Group(); eclipse.userData.dynamic = true;
        const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture([[0, 'rgba(255,255,255,1)'], [0.32, 'rgba(235,240,255,0.95)'], [0.4, 'rgba(200,210,240,0.45)'], [0.6, 'rgba(170,180,220,0.12)'], [1, 'rgba(150,160,210,0)']], 128), color: 0xe8ecff, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
        corona.scale.setScalar(120);
        const disc = new THREE.Mesh(new THREE.CircleGeometry(20, 48), new THREE.MeshBasicMaterial({ color: 0x050508, fog: false, depthWrite: false, transparent: true, opacity: 1 }));
        disc.renderOrder = 1; corona.renderOrder = 0;
        eclipse.add(corona, disc); eclipse.renderOrder = -1;
        shellAdd(eclipse);
        const N = Math.round(700 * (quality.particles ?? 1)), BOX = 40, ap = new Float32Array(N * 3), seed = Float32Array.from({ length: N * 4 }, () => Math.random());
        const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(ap, 3));
        ash = { pts: new THREE.Points(ag, new THREE.PointsMaterial({ map: radialTexture([[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']], 32), color: 0xb0b0bc, size: 0.06, transparent: true, opacity: 0.8, depthWrite: false, alphaTest: 0.02 })), ap, seed, N, BOX };   // round flakes
        ash.pts.frustumCulled = false; ash.pts.userData.dynamic = true; shellAdd(ash.pts);
        const C = M.crows ?? 14;
        crows = { group: new THREE.Group(), list: [], at: M.crowsAt ?? { x: 0, z: 0 } };
        const wing = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0.12), new THREE.Vector3(0.55, 0.08, -0.05), new THREE.Vector3(0, 0, -0.12), new THREE.Vector3(0, 0, 0.12), new THREE.Vector3(0, 0, -0.12), new THREE.Vector3(-0.55, 0.08, -0.05)]);
        wing.computeVertexNormals();
        const cm = new THREE.MeshBasicMaterial({ color: 0x0a0a0e, side: THREE.DoubleSide });
        for (let i = 0; i < C; i++) { const b = new THREE.Mesh(wing, cm); b.scale.setScalar(1.2 + Math.random() * 0.8); crows.group.add(b); crows.list.push({ b, r: 18 + Math.random() * 30, h: 22 + Math.random() * 18, a: Math.random() * 6.28, w: (0.15 + Math.random() * 0.2) * (Math.random() < 0.5 ? 1 : -1), ph: Math.random() * 6 }); }
        crows.group.userData.dynamic = true; shellAdd(crows.group);
    }
    if (umbral) { hemi.color.setHex(0xb8bed4); hemi.groundColor.setHex(0x2a2830); }   // a cold, colourless light
    // Cumulus (0.69, the user's picture of Thaloria: "sunlit, fluffy cumulus"): heaped clouds round the horizon,
    // billboards on a ring that follows the camera like the dome, drifting slowly; lit by the hour (white by day, gold
    // at dusk, dark at night) and greyed by bad weather. Not on the Umbral Plane.
    let clouds = null;
    if (!umbral && M.clouds !== false) {
        const W = 256, H = 128, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2; const g = cv.getContext('2d');   /* four heaps in one texture (2 × 2) */
        for (let seed = 1; seed <= 4; seed++) {   /* a heap of soft lobes, a flatter, shaded base */
            const ox = ((seed - 1) % 2) * W, oy = ((seed - 1) >> 1) * H;
            let k = seed * 9301 + 49297; const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
            const lobes = []; for (let i = 0; i < 9; i++) { const u = 0.18 + rnd() * 0.64, r = 18 + rnd() * 26 * (1 - Math.abs(u - 0.5)); lobes.push([ox + u * W, oy + H * 0.72 - r * (0.5 + rnd() * 0.6), r]); }
            g.save(); g.beginPath(); g.rect(ox, oy, W, H); g.clip();
            for (const [pass, col] of [[0, 'rgba(170,180,195,1)'], [1, 'rgba(255,255,255,1)']]) for (const [x, y, r] of lobes) {
                const gr = g.createRadialGradient(x, y - pass * r * 0.18, r * 0.2, x, y, r * (pass ? 0.92 : 1.02)); gr.addColorStop(0, col); gr.addColorStop(0.75, col.replace(',1)', ',0.85)')); gr.addColorStop(1, col.replace(',1)', ',0)'));
                g.fillStyle = gr; g.beginPath(); g.arc(x, y - pass * r * 0.12, r * (pass ? 0.92 : 1.02), 0, Math.PI * 2); g.fill(); }
            g.restore();
        }
        const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
        const N = Math.round(8 + 8 * Math.min(1, quality.particles ?? 1)), pos = new Float32Array(N * 12), uv = new Float32Array(N * 8), idx = [];
        for (let i = 0; i < N; i++) { const u0 = (i % 2) * 0.5, v0 = ((i >> 1) % 2) * 0.5; uv.set([u0, 1 - v0 - 0.5, u0 + 0.5, 1 - v0 - 0.5, u0 + 0.5, 1 - v0, u0, 1 - v0], i * 8); const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0.95, side: THREE.DoubleSide }));
        mesh.frustumCulled = false; mesh.renderOrder = -1;
        clouds = { group: mesh, pos, list: Array.from({ length: N }, (_, i) => ({ w: 220 + ((i * 37) % 70) * 2.0, a: i / N * Math.PI * 2 + Math.sin(i * 5.1) * 0.15, el: 0.05 + ((i * 29) % 17) / 17 * 0.12, d: 1060 + ((i * 53) % 80) })) };   /* (out by the camera's far plane: the land stands in front of them) */
        clouds.group.userData.dynamic = true; shellAdd(clouds.group);
    }
    const cloudCol = new THREE.Color();
    let tt = 0;

    return {
        sun, hemi, sky,   // sky: the dome, for maps that tint it (the mountain's clouds)
        // The open world's biomes: the mood drifts with where you stand (fog colour, near/far, mix, light).
        setMood(m) { Object.assign(M, m); if (m.fog) moodFog.set(m.fog); },
        // Returns the sky state (for anything else that wants the hour: lamps, windows…).
        update(dt, ctx) {
            const S = skyState(ctx.hour ?? 9, ctx.weather ?? 'clear', M.plane ?? null);
            tt += dt;
            const lk = umbral ? 0 : gradeLight(S, ctx.hour ?? 9, ctx.weather ?? 'clear', hemi);   /* (the glade's own light: engine/look.js) */
            const flash = weatherFx.update(dt, S, ctx.weather ?? 'clear', ctx.camera, umbral);   // Nythoria: black rain, ash falls, violet storms
            const dim = M.light ?? 1;
            sun.color.copy(S.sun);
            sun.intensity = S.sunI * dim;
            hemi.intensity = Math.max(S.hemiI * (0.4 + 0.6 * dim), (M.nightFloor ?? 0) * S.night) + flash;   // never pitch black
            fogCol.copy(moodFog).multiplyScalar(umbral ? 0.35 + 0.75 * S.day : 0.25 + 0.75 * S.day);   // Nythoria: a grey by day, near black by night
            scene.fog.color.copy(S.bottom).lerp(fogCol, (M.fogMix ?? 0.6) * (1 - 0.7 * lk));
            scene.background.copy(scene.fog.color);
            scene.fog.far = Math.min(quality.fogCap ?? Infinity, (M.fogFar ?? 200) * quality.fogFar * S.fogMul);   /* (the land streams no farther: quality.view) */
            scene.fog.near = Math.min((M.fogNear ?? 50) * S.fogMul, scene.fog.far * 0.6);
            sky.material.uniforms.top.value.copy(S.top).lerp(fogCol, (M.fogMix ?? 0.6) * 0.5 * (1 - 0.8 * lk));
            sky.material.uniforms.bottom.value.copy(scene.fog.color);
            { const pp = ctx.player.pos; if (umbral) look.k = 0; setHaze(S, sky.material.uniforms.top.value, scene.fog.color, ctx.weather ?? 'clear'); setRim(S); setWater(dt, sky.material.uniforms.top.value, scene.fog.color); setWind(dt, ctx.weather ?? 'clear', pp.x, pp.y, pp.z); }
            sky.position.copy(ctx.camera.position);
            if (clouds) {   /* the ring round the camera, turning slowly with the wind; its colour from the sky */
                const c = ctx.camera.position, wet = ctx.weather === 'rain' || ctx.weather === 'storm' ? 1 : ctx.weather === 'fog' || ctx.weather === 'snow' ? 0.6 : 0;
                cloudCol.setRGB(1, 1, 1).lerp(S.sun, 0.35 * (1 - S.day) + 0.12).multiplyScalar(0.22 + 0.78 * Math.min(1, (S.day - 0.12) / 0.6)).lerp(scene.fog.color, 0.5 + 0.3 * wet);   /* (2026-12-20, the user: the clouds "jump to the eye": fewer, lower, hazier, fainter) */
                const m = clouds.group.material; m.color.copy(cloudCol); m.opacity = 0.55 - 0.15 * wet;
                clouds.list.forEach((q, i) => {   /* each quad faced to the camera (its right and up from where it stands) */
                    const a = q.a + tt * 0.0025, ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(q.el), x = c.x + ca * q.d * ce, y = c.y + Math.sin(q.el) * q.d, z = c.z + sa * q.d * ce, rx = -sa * q.w / 2, rz = ca * q.w / 2, h = q.w / 4;
                    clouds.pos.set([x - rx, y - h, z - rz, x + rx, y - h, z + rz, x + rx, y + h, z + rz, x - rx, y + h, z - rz], i * 12);
                });
                clouds.group.geometry.attributes.position.needsUpdate = true;
            }
            const texel = (2 * SR) / quality.shadowMap;
            sun.target.position.set(Math.round(ctx.player.pos.x / texel) * texel, ctx.player.pos.y, Math.round(ctx.player.pos.z / texel) * texel);
            sun.position.copy(sun.target.position).addScaledVector(S.dir.clone().normalize(), 140);
            if (umbral) {
                eclipse.position.copy(ctx.camera.position).addScaledVector(S.dir.clone().normalize(), 380);
                eclipse.lookAt(ctx.camera.position);
                eclipse.children[0].material.opacity = (0.85 + Math.sin(tt * 0.7) * 0.08) * (1 - 0.35 * S.night);
                eclipse.children[0].material.color.setRGB(1, 1, 1).lerp(new THREE.Color(0xc04050), S.night);   // the eclipsed moon: ringed in dull red
                eclipse.scale.setScalar(1 - 0.35 * S.night);
                ash.pts.material.size = 0.06 * (ctx.weather === 'snow' ? 2.2 : ctx.weather === 'storm' ? 1.5 : 1);   // ash storms
                const c = ctx.camera.position;
                for (let i = 0; i < ash.N; i++) {   // ash drifting down and sideways, round the camera
                    const sx = ash.seed[i * 4], sy = ash.seed[i * 4 + 1], sz = ash.seed[i * 4 + 2], sp = 0.25 + ash.seed[i * 4 + 3] * 0.5;
                    const y = ((sy * 24 - tt * sp) % 24 + 24) % 24;
                    ash.ap[i * 3] = c.x + (sx - 0.5) * ash.BOX + Math.sin(tt * 0.4 + i) * 0.8 + tt * 0.3 % ash.BOX * 0;
                    ash.ap[i * 3 + 1] = c.y - 6 + y;
                    ash.ap[i * 3 + 2] = c.z + (sz - 0.5) * ash.BOX + Math.cos(tt * 0.3 + i * 1.7) * 0.8;
                }
                ash.pts.geometry.attributes.position.needsUpdate = true;
                const base = ctx.player?.pos?.y ?? 0;
                for (const k of crows.list) {
                    k.a += k.w * dt;
                    const x = crows.at.x + Math.cos(k.a) * k.r, z = crows.at.z + Math.sin(k.a) * k.r;
                    k.b.position.set(x, base + k.h + Math.sin(tt * 0.5 + k.ph) * 2, z);
                    k.b.rotation.set(0, -k.a + (k.w > 0 ? 0 : Math.PI), 0);
                    k.b.scale.y = 1 + Math.sin(tt * 9 + k.ph) * 0.9;   // the wing-beat (the wings flex up and down)
                }
            }
            return S;
        },
    };
}
