// Time of day and weather for an outdoor scene. The hour comes from amo's gameClock (a 24-minute
// day), the weather from amo's weatherAt. skyState(hour, weatherId) gives every colour and light;
// createWeather draws stars, the moon, rain streaks and lightning.
import { greyOf, fogOf, dustOf, WX } from './weatherNow.js';
import * as THREE from 'three';

const C = h => new THREE.Color(h);
// Keyframes over the day: sky top, sky bottom (= horizon and fog), sun colour, sun and ambient strength.
const KEYS = [
    { h: 0,    top: C(0x070a1a), bottom: C(0x1a2238), sun: C(0x8aa0d0), sunI: 0.5, hemiI: 0.42 },
    { h: 4.6,  top: C(0x0a0d22), bottom: C(0x23263f), sun: C(0x8aa0d0), sunI: 0.5, hemiI: 0.42 },
    { h: 5.6,  top: C(0x2a2a52), bottom: C(0x8a6a7a), sun: C(0xff9a70), sunI: 0.7,  hemiI: 0.5 },
    { h: 6.6,  top: C(0x4a6aa8), bottom: C(0xf0b88a), sun: C(0xffb880), sunI: 1.6,  hemiI: 1.0 },
    { h: 9,    top: C(0x3d6ca8), bottom: C(0xc9d6d4), sun: C(0xfff0d0), sunI: 2.6,  hemiI: 1.4 },
    { h: 17,   top: C(0x3d6ca8), bottom: C(0xc9d6d4), sun: C(0xfff0d0), sunI: 2.6,  hemiI: 1.4 },
    { h: 19,   top: C(0x52589a), bottom: C(0xf0a066), sun: C(0xff9a50), sunI: 1.8,  hemiI: 1.0 },
    { h: 20.4, top: C(0x2a2050), bottom: C(0x8a4a5a), sun: C(0xb070a0), sunI: 0.7,  hemiI: 0.5 },
    { h: 21.6, top: C(0x0b0e24), bottom: C(0x262a44), sun: C(0x8aa0d0), sunI: 0.5, hemiI: 0.42 },
    { h: 24,   top: C(0x070a1a), bottom: C(0x1a2238), sun: C(0x8aa0d0), sunI: 0.5, hemiI: 0.42 },
];
const GREY = C(0x7d848c), DUST = C(0xc49a62);

// The Umbral Plane (Nythoria — DB: "the Umbral Plane of shadow and silence"): no true day, a sun forever eclipsed — a
// black disc in a silver corona — high in a grey sky; the light breathes a little over the hours, never warm.
// Nythoria (2026-11-22: "its own day/night cycle with weather; the day a bit lighter to contrast with the night, keep the
// mood; the moon eclipsed too"): by day the eclipsed sun crosses the sky — a cold grey light, never bright; at night the
// eclipsed moon, ringed in dull red, and a much darker land. Its weather: ash storms (black rain, violet lightning).
function umbralState(hour, weather = 'clear') {
    const arc = Math.PI * (hour - 6) / 12, el = Math.sin(arc), d = Math.max(0, Math.min(1, (el + 0.2) / 0.4));
    const s = {
        top: C(0x08080c).lerp(C(0x2a2c38), d), bottom: C(0x1c1820).lerp(C(0x62646f), d),
        sun: C(0x9a7080).lerp(C(0xc8d0e8), d), sunI: 0.3 + 2.3 * d, hemiI: 0.34 + 1.5 * d, fogMul: 1,   /* (0.71: at midday you see the land; it was dusk at 13:00) */
        day: 0.12 + 0.6 * d, night: 1 - d,
        dir: el > -0.05 ? new THREE.Vector3(Math.cos(arc) * 50, Math.max(0.25, el) * 48 + 12, -42) : new THREE.Vector3(36, 46, -34),   // the eclipsed sun by day, the eclipsed moon by night
    };
    const wet = Math.min(0.8, greyOf(weather));
    if (wet > 0.01) { s.top.lerp(C(0x101014), wet * 0.6); s.bottom.multiplyScalar(1 - 0.35 * wet); s.sunI *= 1 - 0.5 * wet; s.hemiI *= 1 - 0.2 * wet; s.fogMul = 1 - 0.45 * wet; }
    return s;
}

export function skyState(hour, weather = 'clear', plane = null) {
    if (plane === 'nythoria') return umbralState(hour, weather);
    let i = 0;
    while (i < KEYS.length - 2 && hour >= KEYS[i + 1].h) i++;
    const a = KEYS[i], b = KEYS[i + 1], k = (hour - a.h) / (b.h - a.h);
    const s = {
        top: a.top.clone().lerp(b.top, k), bottom: a.bottom.clone().lerp(b.bottom, k), sun: a.sun.clone().lerp(b.sun, k),
        sunI: a.sunI + (b.sunI - a.sunI) * k, hemiI: a.hemiI + (b.hemiI - a.hemiI) * k, fogMul: 1,
    };
    // The sun climbs from 6:00 to 18:00; at night the light comes from a high, fixed moon.
    const arc = Math.PI * (hour - 6) / 12, el = Math.sin(arc);
    s.day = Math.max(0, Math.min(1, (el + 0.15) / 0.35));
    s.dir = el > 0.05
        ? new THREE.Vector3(Math.cos(arc) * 55, el * 60 + 6, 25)
        : new THREE.Vector3(-30, 55, -35);
    s.night = 1 - s.day;
    const wet = greyOf(weather);
    { const D = dustOf(weather); if (D > 0.01) { s.top.lerp(DUST, 0.55 * D * s.day); s.bottom.lerp(DUST, 0.8 * D * s.day); s.sunI *= 1 - 0.35 * D; s.fogMul *= 1 - 0.84 * D; } }   /* (a sandstorm: the air itself is sand) */
    { const F = fogOf(weather); if (F > 0.01) s.fogMul *= 1 - 0.9 * F; }
    if (wet > 0.01) {
        const lum = (s.bottom.r + s.bottom.g + s.bottom.b) / 3;
        s.top.lerp(GREY.clone().multiplyScalar(lum * 1.1), wet);
        s.bottom.lerp(GREY.clone().multiplyScalar(lum * 1.2), wet);
        s.sunI *= 1 - 0.6 * wet;
        s.hemiI *= 1 - 0.25 * wet;
        s.fogMul *= 1 - 0.5 * wet;
    }
    return s;
}

// Snow (2026-12-26, the user: "I want snow falling in winter regions instead of rain"): soft flakes hanging in the air of the
// land — you walk through them — drifting down, driven sideways in a snowstorm. Moved on the graphics card; one draw.
function createSnow(count) {
    const BOX = 34, g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(count * 4);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < count; i++) seed.set([Math.random() * BOX, Math.random() * BOX, Math.random() * BOX, Math.random()], i * 4);
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = count;
    const U = { uCam: { value: new THREE.Vector3() }, uDrift: { value: new THREE.Vector3() }, uT: { value: 0 }, uK: { value: 0 }, uCol: { value: new THREE.Color(1, 1, 1) } };
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms: U, transparent: true, depthWrite: false,
        vertexShader: `attribute vec4 seed; uniform vec3 uCam, uDrift; uniform float uT; varying vec2 vC; varying float vA;
            void main() {
                vec3 s = seed.xyz + uDrift * (0.75 + 0.5 * seed.w); s.xz += 0.45 * vec2(sin(uT * (0.7 + seed.w) + seed.w * 40.0), cos(uT * (0.6 + seed.w) + seed.w * 71.0));
                vec3 d = mod(s - uCam, ${BOX}.0) - ${BOX / 2}.0; vec4 mv = viewMatrix * vec4(uCam + d, 1.0); float r = length(d);
                vA = smoothstep(0.8, 2.5, r) * smoothstep(${BOX / 2}.0, ${BOX / 2 - 5}.0, r); vC = position.xy;
                mv.xy += position.xy * (0.026 + 0.04 * seed.w * seed.w) * (1.0 + r * 0.05); gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: 'uniform float uK; uniform vec3 uCol; varying vec2 vC; varying float vA; void main() { float a = smoothstep(1.0, 0.35, length(vC)) * vA * uK; if (a < 0.01) discard; gl_FragColor = vec4(uCol, a); }',
    }));
    mesh.frustumCulled = false; mesh.name = 'snow'; mesh.visible = false;
    let k = 0, blow = 0;
    return {
        mesh,
        update(dt, on, storm, day, cam) {
            k += (on - k) * Math.min(1, dt * 0.7); blow += ((storm ? 1 : 0) - blow) * Math.min(1, dt * 0.5); mesh.visible = k > 0.01; if (!mesh.visible) return;
            U.uT.value += dt; U.uK.value = k; U.uCam.value.copy(cam); U.uCol.value.setRGB(0.6 + 0.4 * day, 0.66 + 0.34 * day, 0.8 + 0.2 * day); g.instanceCount = Math.round(count * (0.5 + 0.5 * blow));
            U.uDrift.value.x += dt * (0.7 + 7 * blow); U.uDrift.value.y -= dt * (1.3 + 1.9 * blow); U.uDrift.value.z += dt * (0.3 + 2 * blow);
        },
    };
}

export function createWeather(scene, quality = { particles: 1 }) {
    const group = new THREE.Group();
    group.userData.dynamic = true;
    group.userData.shell = true; scene.add(group);

    // Stars on a dome, fading in at night; a pale moon.
    const N = 700, sp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
        const a = Math.random() * Math.PI * 2, e = Math.acos(1 - Math.random() * 0.95);
        sp.set([Math.sin(e) * Math.cos(a) * 400, Math.cos(e) * 400, Math.sin(e) * Math.sin(a) * 400], i * 3);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    stars.renderOrder = -1;
    group.add(stars);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe8ecff, fog: false, transparent: true, opacity: 0 }));
    group.add(moon);

    // Rain: streaks in a box that follows the camera.
    const R = Math.round(1800 * (quality.particles ?? 1)), BOX = 36;
    const rp = new Float32Array(R * 6), seed = new Float32Array(R * 3);
    for (let i = 0; i < R; i++) seed.set([Math.random() * BOX - BOX / 2, Math.random() * 24, Math.random() * BOX - BOX / 2], i * 3);
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xaab8c8, transparent: true, opacity: 0 }));
    rain.frustumCulled = false;
    group.add(rain);

    const flakes = createSnow(Math.round(9000 * (quality.particles ?? 1))); group.add(flakes.mesh);

    let flash = 0, nextFlash = 6, t = 0;
    return {
        // Returns extra ambient light from lightning (0 most of the time).
        update(dt, s, weather, camera, umbral = false) {   // umbral: Nythoria — black rain, ash for snow, no plain moon
            t += dt;
            stars.position.copy(camera.position);
            stars.material.opacity = Math.max(0, s.night - 1.1 * Math.min(1, WX.cloud * 0.5 + WX.grey)) * 0.9;
            moon.position.copy(camera.position).add(new THREE.Vector3(-150, 260, -170));
            moon.material.opacity = umbral ? 0 : stars.material.opacity;
            const falls = weather === 'snow' || weather === 'snowstorm', snow = falls && umbral;   /* (Nythoria's ash falls as before; snow has its own flakes) */
            flakes.update(dt, umbral ? 0 : Math.min(1, WX.fall * 1.15) * WX.snow, weather === 'snowstorm', s.day, camera.position);
            const wet = WX.fall * (umbral ? (snow ? 0.9 : 0.8) : 0.8 * (1 - WX.snow));
            rain.material.color.setHex(umbral ? (snow ? 0x7a7880 : 0x4a4856) : snow ? 0xffffff : 0xaab8c8);
            rain.material.opacity = wet;   /* (eased already: weatherNow.js) */
            rain.visible = rain.material.opacity > 0.01;
            if (rain.visible) {
                const fall = (snow ? 2.6 : weather === 'storm' ? 26 : 19) * t, slant = snow ? 0.05 : weather === 'storm' ? 0.35 : 0.12, len = snow ? 0.07 : 0.7;
                for (let i = 0; i < R; i++) {
                    const drift = snow ? Math.sin(t * 0.8 + i) * 0.6 + t * 0.9 : 0;
                    const x = seed[i * 3] + camera.position.x + drift, z = seed[i * 3 + 2] + camera.position.z;
                    const y = camera.position.y + 14 - ((seed[i * 3 + 1] + fall) % 24);
                    rp.set([x, y, z, x + slant, y - len, z], i * 6);
                }
                rainGeo.attributes.position.needsUpdate = true;
            }
            if (weather === 'storm') {
                nextFlash -= dt;
                if (nextFlash <= 0) { flash = 1; nextFlash = 4 + Math.random() * 9; }
            }
            flash = Math.max(0, flash - dt * 3.5);
            return flash > 0 ? (flash > 0.6 || flash < 0.3 ? flash * 2.5 : 0) : 0;
        },
    };
}
