// The clouds (2026-12-26, the user: "they look like Mario bros clouds lol"): heaped cumulus on flat bases round the sky and a
// few thin high streaks, from one picture (public/sky/clouds.webp, tools/bake_clouds.py). Its colours are not colours but how
// much light gets through from the right, from above and from the viewer's side, so the real sun lights them: white tops at
// noon, gold flanks at dusk, a bright rim when it is behind them, moonlit at night. Low ones melt into the horizon.
// Cards on a ring that follows the camera, turning slowly with the wind: one draw, ~40 triangles.
// Options › Graphics › Look › Clouds (everywhere, not the glade's lands only; off = a clear sky).
import { greyOf, fogOf, dustOf, WX } from './weatherNow.js';
import * as THREE from 'three';
import { look } from './look.js';

let tex = null;
const picture = () => { if (!tex) { tex = new THREE.TextureLoader().load(`${import.meta.env?.BASE_URL ?? '/'}sky/clouds.webp`, t => { t.userData.ready = true; }); tex.anisotropy = 2; } return tex; };

export function createClouds({ count = 1 } = {}) {
    const N = Math.round(9 + 9 * Math.min(1, count)), pos = new Float32Array(N * 12), uv = new Float32Array(N * 8), form = new Float32Array(N * 16), idx = [];
    let k = 7331; const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
    const list = Array.from({ length: N }, (_, i) => {
        const streak = i % 5 === 4, big = i % 5 === 1, turned = rnd() < 0.5;
        const el = streak ? 0.32 + rnd() * 0.2 : big ? 0.13 + rnd() * 0.08 : 0.055 + rnd() * 0.09;   /* (low and small far off, larger and higher nearer) */
        const w = streak ? 620 + rnd() * 260 : big ? 480 + rnd() * 170 : 210 + rnd() * 190;
        const pic = streak ? 6 + (i % 2) : Math.floor(rnd() * 6), u0 = (pic % 2) * 0.5 + 0.002, u1 = u0 + 0.496, v1 = 1 - (pic >> 1) * 0.25 - 0.002, v0 = v1 - 0.246, [a, b] = turned ? [u1, u0] : [u0, u1];
        uv.set([a, v0, b, v0, b, v1, a, v1], i * 8);
        const o = i * 4; idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
        return { a: (i + (rnd() - 0.5) * 0.7) / N * Math.PI * 2, el, w, d: 1060 + rnd() * 60, side: turned ? -1 : 1, thin: streak ? 0.55 : 1 };
    });
    const geo = new THREE.BufferGeometry(), aPos = new THREE.BufferAttribute(pos, 3), aForm = new THREE.BufferAttribute(form, 4);
    geo.setAttribute('position', aPos); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('form', aForm); geo.setIndex(idx);
    const U = { map: { value: picture() }, uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uAir: { value: new THREE.Color() }, uAmount: { value: 1 } };
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: U,
        /* form: the sun as the card sees it — to its right, over it, toward the viewer — and how thin the cloud is */
        vertexShader: `attribute vec4 form; varying vec2 vUv; varying vec4 vForm; varying float vEl;
            void main() { vUv = uv; vForm = form; vec3 d = position - cameraPosition; vEl = d.y / length( d.xz ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); gl_Position.z = gl_Position.w * 0.99999; }`   /* (as far as can be: a card 1 km off cut through the mountain behind Thaloria and flickered there; the sky's things are behind all land) */,
        fragmentShader: `uniform sampler2D map; uniform vec3 uLit; uniform vec3 uShade; uniform vec3 uAir; uniform float uAmount; varying vec2 vUv; varying vec4 vForm; varying float vEl;
            void main() {
                vec4 c = texture2D( map, vUv ); if ( c.a < 0.004 ) discard;
                vec3 s = max( vForm.xyz, 0.0 ); float away = max( - vForm.x, 0.0 ), behind = max( - vForm.z, 0.0 );
                float l = ( c.r * s.x + c.g * s.y + c.b * s.z + ( 0.35 - 0.3 * c.r + 0.3 * c.g ) * away + ( 1.0 - c.a ) * 0.9 * behind + 0.25 * c.g * behind ) / ( s.x + s.y + s.z + away + behind + 0.001 );
                l = smoothstep( 0.12, 0.95, l );
                vec3 col = mix( uShade * ( 0.86 + 0.28 * c.g ), uLit, l ) + uLit * pow( behind, 6.0 ) * ( 1.0 - c.a ) * 0.8;
                float low = 1.0 - smoothstep( 0.0, 0.2, vEl );
                gl_FragColor = vec4( mix( col, uAir, 0.12 + 0.55 * low ), c.a * vForm.w * uAmount * smoothstep( -0.015, 0.05, vEl ) );
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }`,
    }));
    mesh.frustumCulled = false; mesh.renderOrder = -1; mesh.userData.dynamic = true; mesh.name = 'clouds';
    const dir = new THREE.Vector3(), grey = new THREE.Color();
    let turn = 0;
    return {
        mesh,
        // S: the sky's state (engine/sky.js) · top, air: the dome's colours above and at the horizon
        update(dt, S, top, air, weather, cam) {
            mesh.visible = look.on('clouds') && !!tex.userData.ready;
            turn += dt * 0.0006 * Math.min(9, 1 + WX.wind); if (!mesh.visible) return;
            const wet = Math.min(1, greyOf(weather) * 1.5);
            dir.copy(S.dir).normalize();
            U.uAir.value.copy(air);
            const day = Math.min(1, Math.max(0, S.day));
            U.uLit.value.setRGB(1, 1, 1).lerp(S.sun, 0.3 + 0.55 * (1 - day)).multiplyScalar(0.2 + 1.25 * day).lerp(air, 0.65 * wet).multiplyScalar(1 - 0.22 * wet);
            U.uShade.value.copy(air).lerp(top, 0.3 - 0.12 * (1 - day)).multiplyScalar(0.92 + 0.14 * (1 - day) - 0.25 * wet); grey.setScalar((U.uShade.value.r + U.uShade.value.g + U.uShade.value.b) / 3); U.uShade.value.lerp(grey, 0.08 + 0.27 * day);
            U.uAmount.value = (0.62 + 0.3 * day) * (1 - 0.25 * wet) * (0.35 + 0.65 * Math.min(1, WX.cloud / 0.45)) * (1 - 0.95 * Math.max(fogOf(weather), dustOf(weather)));   /* (a high: a few; before the rain they gather) */
            list.forEach((q, i) => {   /* each card faces the camera: its right and up from where it stands */
                const a = q.a + turn, ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(q.el), se = Math.sin(q.el), x = cam.x + ca * q.d * ce, y = cam.y + se * q.d, z = cam.z + sa * q.d * ce, w = q.w / 2, h = q.w / 4;
                const ux = -ca * se * h, uy = ce * h, uz = -sa * se * h, rx = -sa * w, rz = ca * w;
                pos.set([x - rx - ux, y - uy, z - rz - uz, x + rx - ux, y - uy, z + rz - uz, x + rx + ux, y + uy, z + rz + uz, x - rx + ux, y + uy, z - rz + uz], i * 12);
                const f = [(dir.x * -sa + dir.z * ca) * q.side, dir.y * ce - (dir.x * ca + dir.z * sa) * se, -(dir.x * ca * ce + dir.y * se + dir.z * sa * ce), q.thin];
                for (let v = 0; v < 4; v++) form.set(f, i * 16 + v * 4);
            });
            aPos.needsUpdate = aForm.needsUpdate = true;
        },
    };
}
