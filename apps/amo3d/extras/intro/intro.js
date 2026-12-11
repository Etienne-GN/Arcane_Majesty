// The opening sequence, rendered once into extras/intro/intro.mp4 (extras/intro/render.mjs) — 2026-12-10, the user: a 5–7 s logo
// fly-by that plays while the game loads: a close pass left to right over the logo's centre, a top-down pass, then a
// splash that brings the whole logo in, ending where the title screen's logo sits (the video fades into the title).
// Deterministic: window.renderAt(t) draws the frame at t seconds (nothing depends on the previous frame).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import sigilUrl from '../../media/title_sigil.webp?url';

export const DURATION = 6.6;
const W = innerWidth, H = innerHeight, ASPECT = W / H;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.setClearColor(0x07060b);
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07060b);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.25;
const camera = new THREE.PerspectiveCamera(40, ASPECT, 0.01, 50);

// ---- the logo: flat on the ground (north = −z), in gold relief made from its own alpha ----
const img = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = sigilUrl; });
const LW = 2.258, LH = 2;   // (the image is 1024 × 907)
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const HW = 1024, HH = 907;
const hc = cv(HW, HH), hx = hc.getContext('2d');
hx.filter = 'blur(5px)'; hx.drawImage(img, 0, 0, HW, HH); hx.filter = 'none';
const hd = hx.getImageData(0, 0, HW, HH).data;
const h = new Float32Array(HW * HH); for (let i = 0; i < HW * HH; i++) h[i] = hd[i * 4 + 3] / 255;
const nc = cv(HW, HH), nx = nc.getContext('2d'), nd = nx.createImageData(HW, HH);
for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    const a = (xx, yy) => h[Math.min(HH - 1, Math.max(0, yy)) * HW + Math.min(HW - 1, Math.max(0, xx))];
    const dx = (a(x + 1, y) - a(x - 1, y)) * 3.2, dy = (a(x, y + 1) - a(x, y - 1)) * 3.2;
    const L = Math.hypot(dx, dy, 1), o = (y * HW + x) * 4;
    nd.data[o] = (-dx / L * 0.5 + 0.5) * 255; nd.data[o + 1] = (dy / L * 0.5 + 0.5) * 255; nd.data[o + 2] = (1 / L * 0.5 + 0.5) * 255; nd.data[o + 3] = 255;
}
nx.putImageData(nd, 0, 0);
const mapTex = new THREE.Texture(img); mapTex.colorSpace = THREE.SRGBColorSpace; mapTex.anisotropy = 8; mapTex.needsUpdate = true;
const heightTex = new THREE.CanvasTexture(hc), normalTex = new THREE.CanvasTexture(nc);
const logoMat = new THREE.MeshStandardMaterial({ map: mapTex, color: 0xffcf6a, metalness: 0.75, roughness: 0.32, alphaTest: 0.08, transparent: false,
    normalMap: normalTex, normalScale: new THREE.Vector2(1.4, 1.4), displacementMap: heightTex, displacementScale: 0.05,
    emissive: 0xffb347, emissiveMap: mapTex, emissiveIntensity: 0.04 });
const logo = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH, 600, 530).rotateX(-Math.PI / 2), logoMat);
scene.add(logo);
// a dark stone floor under it, barely there (catches the light, gives the close shots a ground)
const floorMat = new THREE.MeshStandardMaterial({ color: 0x0d0b12, roughness: 0.9, metalness: 0 });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), floorMat); floor.position.y = -0.002; scene.add(floor);
scene.fog = new THREE.FogExp2(0x07060b, 0.18);

scene.add(new THREE.AmbientLight(0x4a3a70, 0.6));
const sweep = new THREE.PointLight(0xffd8a0, 0.9, 1.4, 1.6); scene.add(sweep);
const key = new THREE.DirectionalLight(0xffe2b0, 0.6); key.position.set(-2, 1.2, 1.5); scene.add(key);
const rim = new THREE.DirectionalLight(0x9a7aff, 0.5); rim.position.set(2, 0.6, -2); scene.add(rim);

// ---- embers / dust: fixed seeds, positions are functions of t ----
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
const N = 1400, seeds = Array.from({ length: N }, () => [rnd() * 4 - 2, rnd() * 0.9, rnd() * 3.6 - 1.8, rnd(), rnd() * 6.28, 0.4 + rnd()]);
const pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(N * 3), pA = new Float32Array(N);
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('a', new THREE.BufferAttribute(pA, 1));
const pMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uSize: { value: 9 * H / 720 } },
    vertexShader: 'attribute float a; varying float vA; uniform float uSize; void main(){ vA=a; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=uSize*a/max(0.15,-mv.z); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5); float g=smoothstep(.5,0.,d); gl_FragColor=vec4(vec3(1.,.72,.35)*g*1.6, g*min(1.,vA)); }' });
scene.add(new THREE.Points(pGeo, pMat));
// the burst: embers thrown out from the centre at the splash
const B = 500, bSeeds = Array.from({ length: B }, () => [rnd() * 6.28, 0.6 + rnd() * 2.2, rnd() * 0.5, rnd()]);
const bGeo = new THREE.BufferGeometry(), bPos = new Float32Array(B * 3), bA = new Float32Array(B);
bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3)); bGeo.setAttribute('a', new THREE.BufferAttribute(bA, 1));
scene.add(new THREE.Points(bGeo, pMat));
// the shockwave ring
const ringMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uO: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 vUv; uniform float uO; void main(){ float r=length(vUv-.5)*2.; float g=exp(-pow((r-.92)*14.,2.))+.25*exp(-pow((r-.8)*5.,2.)); gl_FragColor=vec4(vec3(1.,.8,.5)*g*uO*2., g*uO); }' });
const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), ringMat); ring.position.y = 0.06; scene.add(ring);
// a black veil in front of the camera for the cuts
const veilMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false });
const veil = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), veilMat); veil.renderOrder = 99; camera.add(veil); veil.position.z = -0.05; scene.add(camera);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.45, 0.5, 0.9); composer.addPass(bloom);
composer.addPass(new OutputPass());

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => x * x * (3 - 2 * x), easeOut = x => 1 - (1 - x) ** 3;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const v = new THREE.Vector3(), look = new THREE.Vector3();

// the last frame: the logo centred, at the title screen's size — width min(66vh, 84vw); the title's logo starts there and
// rises to its place as the name comes (the logo gives the centre to the title: game/title.js)
const titleW = Math.min(0.66 * H, 0.84 * W), endVisW = LW * W / titleW, endVisH = endVisW / ASPECT;
const endFov = 40, endH = endVisH / 2 / Math.tan(THREE.MathUtils.degToRad(endFov / 2)), endOff = 0;

window.renderAt = t => {
    let fade = 0, glow = 0.04, exposure = 1;
    if (t < 2.3) {   // 1 — the close pass, low over the logo's middle, left to right
        const k = ease(seg(t, 0, 2.3)), x = -0.95 + 1.75 * k;
        camera.fov = 38; camera.up.set(0, 1, 0);
        camera.position.set(x, 0.17, 0.62);
        look.set(x + 0.35, -0.04, 0.05);
        sweep.position.set(x + 0.15, 0.22, 0.25);
        fade = Math.max(1 - seg(t, 0, 0.5), seg(t, 2.05, 2.3));
    } else if (t < 4.3) {   // 2 — the top-down pass: straight above, from the spire's tip toward the centre, turning a little
        const k = ease(seg(t, 2.3, 4.3)), z = -1.05 + 1.0 * k, a = -0.25 + 0.3 * k;
        camera.fov = 40; camera.up.set(Math.sin(a), 0, -Math.cos(a));
        camera.position.set(0.02, 0.72 - 0.12 * k, z);
        look.set(0.02, 0, z - 0.001);
        sweep.position.set(0.5 - 1.0 * k, 0.3, z + 0.2);
        fade = Math.max(1 - seg(t, 2.3, 2.55), seg(t, 4.12, 4.3) * 0.0);
    } else {   // 3 — the splash: from the centre the camera rises, the light bursts out, the whole logo; it ends as the title's
        const k = easeOut(seg(t, 4.3, 6.0)), hgt = 0.35 + (endH - 0.35) * k;
        camera.fov = endFov; camera.up.set(0, 0, -1);
        camera.position.set(0, hgt, endOff * k + 0.0001);
        look.set(0, 0, endOff * k);
        sweep.position.set(0, 0.25 + k, 0.1);
        const burst = seg(t, 4.3, 4.55), settle = seg(t, 4.55, 6.2);
        glow = 0.04 + 0.6 * burst * (1 - ease(settle)) + 0.16 * ease(settle);
        exposure = 1 + 0.35 * burst * (1 - ease(settle));
        fade = 0;
    }
    scene.fog.density = 0.42 * (1 - seg(t, 4.3, 4.9));   /* (the floor's far edge hidden in the close shots; clear for the whole logo) */
    camera.updateProjectionMatrix(); camera.lookAt(look);
    logoMat.emissiveIntensity = glow; renderer.toneMappingExposure = exposure; veilMat.opacity = fade;
    // dust: a slow drift; brighter near the light
    for (let i = 0; i < N; i++) {
        const [x, y, z, ph, w, s] = seeds[i];
        pPos[i * 3] = x + Math.sin(t * 0.3 * s + w) * 0.08; pPos[i * 3 + 1] = (y + t * 0.05 * s) % 0.9 + 0.01; pPos[i * 3 + 2] = z + Math.cos(t * 0.25 * s + w) * 0.08;
        pA[i] = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2 * s + ph * 6.28))) * s;
    }
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.a.needsUpdate = true;
    const bt = t - 4.3;
    for (let i = 0; i < B; i++) {
        const [a, sp, up, ph] = bSeeds[i], r = bt > 0 ? sp * (1 - Math.exp(-bt * 2.2)) : 0;
        bPos[i * 3] = Math.cos(a) * r; bPos[i * 3 + 1] = 0.05 + up * Math.sin(Math.min(Math.PI, bt * 1.4)); bPos[i * 3 + 2] = Math.sin(a) * r;
        bA[i] = bt > 0 ? Math.max(0, 1.6 * (1 - bt / (1.4 + ph))) : 0;
    }
    bGeo.attributes.position.needsUpdate = true; bGeo.attributes.a.needsUpdate = true;
    const rt = seg(t, 4.3, 5.4); ring.scale.setScalar(0.2 + 6 * easeOut(rt)); ringMat.uniforms.uO.value = t > 4.3 ? (1 - rt) ** 1.5 : 0;
    composer.render();
    return true;
};
window.introReady = true;
