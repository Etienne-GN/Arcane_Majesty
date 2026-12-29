// The refined look, tried in the glade first (2026-12-26, docs/3d/WORLD_LOOK_PLAN.md › The glade trial), then along its road to Thaloria: thirteen parts,
// each switched on its own and at once (Options › Graphics › Look; ?look=none | all | light,haze… for tests):
//   light   warm sun against cool shade, its own colours for dawn, noon, dusk and night
//   haze    the air between you and what is far: distance takes the sky's colour, warmer toward the sun
//   grass   blades round you (content/gladeGrass.js) and the wind in them, the trees and the bushes
//   rim     a soft edge of sky light on people and creatures (never on the land or the houses)
//   trees   finer crowns and trunks for the glade's trees (content/gladeTrees.js)
//   land    slopes and cliffs lit round, their steep faces layered rock (engine/landLook.js)
//   shade   a little sky light in the shadows, so what is dark keeps its colour
//   beasts  animals lit as round bodies (engine/softBeasts.js)
//   props   rounder logs, posts, rails, bales and standing stones (content/gladeProps.js)
//   wild    what lies on the open land: outcrops, stones, thickets, logs, ferns, clumps of trees (content/world/wildDress.js)
//   paths   roads and paths broken into the grass instead of blurred (engine/pathLook.js; the world's roads too, everywhere)
//   clouds  heaped clouds lit by the sun (engine/clouds.js; everywhere)
//   far     the mountains beyond the last tile, and summits clear of the mist (engine/farLand.js; everywhere)
//   water   depth, foam at the shore, slow swells and the sky on the lake and the stream (content/gladeWater.js)
// A part that is off costs nothing but a test of one uniform. look.k (0…1) is how far you are into the lands the look
// has reached (content/world/eldoria.js lookAt: all of Eldoria since 2026-12-26), 0 indoors.
// The shader pieces go into three's own chunks (fog, opaque) so every material has them; their uniforms are
// Float32Arrays, which three hands to each material as they are (one shared copy: written once a frame).
import { greyOf, fogOf, dustOf, WX } from './weatherNow.js';
import * as THREE from 'three';
import { settings, setSetting } from './settings.js';

export const LOOK_PARTS = [['light', 'Light and colour'], ['haze', 'Haze'], ['grass', 'Grass and wind'], ['rim', 'Edge light'], ['trees', 'Trees and bushes'], ['props', 'Logs, fences and stones'], ['wild', 'Rocks, logs and thickets'], ['land', 'Slopes and cliffs'], ['shade', 'Lighter shadows'], ['beasts', 'Animals'], ['water', 'Water'], ['paths', 'Roads and paths'], ['clouds', 'Clouds'], ['far', 'Distant mountains']];
const urlLook = (() => { try { return new URLSearchParams(location.search).get('look'); } catch { return null; } })();
let forced = urlLook == null ? null : Object.fromEntries(LOOK_PARTS.map(([id]) => [id, urlLook.split(',').includes(id) || urlLook === 'all']));
const key = id => 'look_' + id;
export const look = { k: 0, open: 0, grade: 1, lite: false, on: id => (forced ? forced[id] : settings[key(id)] ?? !((id === 'grass' || id === 'trees') && look.lite)) };   /* (low: the grass and the finer trees off until asked for) */
export function setLook(id, v) { if (forced) forced[id] = v; else setSetting(key(id), v); }
export function forceLook(parts) { forced = parts; }   /* (the measure: engine/lookMeasure.js; null gives the player's choice back) */
export const forcedLook = () => forced;

// ---------- the uniforms ----------
const HZ = new Float32Array(4), HZ_FAR = new Float32Array(4), HZ_AIR = new Float32Array(4), HZ_GLOW = new Float32Array(4), HZ_SUN = new Float32Array(4), RIM = new Float32Array(4), SHADE = new Float32Array(4), FAR = new Float32Array(4);
export const HZ_GLOW_LIN = new Float32Array(4);   // the glow for the sky dome (before tone mapping)
export const WIND = new Float32Array(4), EYE = new Float32Array(4);   // time, strength, direction x z · the player
const CUT = new Float32Array(4);   // the way from the camera to the hero, its length (setCut)
const UNI = { uHz: { value: HZ }, uHzFar: { value: HZ_FAR }, uHzAir: { value: HZ_AIR }, uHzGlow: { value: HZ_GLOW }, uHzSun: { value: HZ_SUN }, uRim: { value: RIM }, uShade: { value: SHADE }, uFar: { value: FAR }, uCut: { value: CUT } };
export const SKY_UNI = { uHz: { value: HZ }, uHzSun: { value: HZ_SUN }, uHzGL: { value: HZ_GLOW_LIN } };

let installed = false;
export function installLook() {   // (the game only, before anything is drawn)
    if (installed) return; installed = true;
    for (const id of ['lambert', 'standard', 'physical', 'phong', 'basic', 'toon', 'points', 'sprite', 'dashed']) if (THREE.ShaderLib[id]) Object.assign(THREE.ShaderLib[id].uniforms, UNI);
    const C = THREE.ShaderChunk;
    C.fog_pars_vertex += '\n#ifdef USE_FOG\n varying vec3 vHzDir;\n#endif\n';
    C.fog_vertex += '\n#ifdef USE_FOG\n vHzDir = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz;\n#endif\n';
    C.fog_pars_fragment += '\n#ifdef USE_FOG\n varying vec3 vHzDir;\n uniform vec4 uHz; uniform vec4 uHzFar; uniform vec4 uHzAir; uniform vec4 uHzGlow; uniform vec4 uHzSun; uniform vec4 uFar;\n#endif\n';
    /* uFar: what stands high comes out of the mist (setFar) — amount, how far the air reaches, the heights it begins and ends at
       uHz: amount, density per metre, the sun's glow. Near things keep their colours; what is far goes to the air's blue, then to the horizon's own colour */
    C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `
        float up = 0.0;
        if ( uFar.x > 0.0 ) {
            up = uFar.x * smoothstep( uFar.z, uFar.w, cameraPosition.y + vHzDir.y );
            fogFactor = min( fogFactor, mix( fogFactor, 1.0 - exp( - length( vHzDir ) / uFar.y ), up ) );
        }
        if ( uHz.x > 0.0 ) {
            float hd = length( vHzDir );
            float hg = pow( max( dot( vHzDir / max( hd, 0.001 ), uHzSun.xyz ), 0.0 ), 6.0 ) * uHz.z;
            float ha = ( 1.0 - exp( - max( hd - 25.0, 0.0 ) * uHz.y ) ) * uHz.x * ( 1.0 - 0.75 * up );
            gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( uHzAir.rgb, uHzGlow.rgb, hg ), ha );
            gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( mix( fogColor, uHzFar.rgb, uHz.w ), uHzGlow.rgb, hg ), fogFactor );
        } else gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );`);
    /* a crown between the camera and the hero thins to a sieve round him (2026-12-29: with trees of every size, the small ones hid him) */
    C.fog_pars_fragment += '\n#if defined( LOOK_CUT ) && defined( USE_FOG )\n uniform vec4 uCut;\n#endif\n';
    C.clipping_planes_fragment = `
#if defined( LOOK_CUT ) && defined( USE_FOG )
    if ( uCut.w > 0.0 ) {
        float cutA = dot( vHzDir, uCut.xyz );
        if ( cutA < uCut.w ) {
            float cutR = length( vHzDir - uCut.xyz * max( cutA, 0.0 ) ), cutK = 0.94 * ( 1.0 - smoothstep( 1.1, 2.3, cutR / ( 0.3 + 0.7 * clamp( cutA / uCut.w, 0.0, 1.0 ) ) ) );
            if ( cutK > fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard;
        }
    }
#endif
` + C.clipping_planes_fragment;
    C.normal_pars_fragment += '\n#ifdef LOOK_RIM\n uniform vec4 uRim;\n#endif\n';
    /* the shadows' own light: only where a surface is dark, more for a dark colour (which the tone curve crushes to black) */
    C.normal_pars_fragment += '\n#if defined( LAMBERT ) || defined( STANDARD )\n uniform vec4 uShade;\n#endif\n';
    C.opaque_fragment = `
#if defined( LAMBERT ) || defined( STANDARD )
    if ( uShade.w > 0.0 ) {
        vec3 lw = vec3( 0.3, 0.59, 0.11 );
        outgoingLight += uShade.rgb * uShade.w * diffuseColor.rgb / sqrt( dot( diffuseColor.rgb, lw ) + 0.004 ) * exp( - 9.0 * dot( outgoingLight, lw ) );
    }
#endif
#ifdef LOOK_RIM
    if ( uRim.w > 0.0 ) {
        float rf = smoothstep( 0.5, 1.0, 1.0 - max( dot( normal, normalize( vViewPosition ) ), 0.0 ) );
        float ru = 0.55 + 0.45 * dot( normal, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
        outgoingLight += uRim.rgb * uRim.w * rf * ru * ( 0.12 + diffuseColor.rgb );
    }
#endif
` + C.opaque_fragment;
}

// ---------- light and colour: the day's colours in the glade ----------
const c = h => new THREE.Color(h);
const KEYS = [
    { h: 0, top: c(0x081234), bottom: c(0x1c3560), sun: c(0x90b4ff), sunI: 0.85, hemiI: 0.78, sky: c(0x7898ea), gnd: c(0x2c3844) },
    { h: 4.6, top: c(0x0c1638), bottom: c(0x2a3a66), sun: c(0x90b4ff), sunI: 0.8, hemiI: 0.78, sky: c(0x7898ea), gnd: c(0x2c3844) },
    { h: 5.6, top: c(0x36468c), bottom: c(0xd08a98), sun: c(0xffa088), sunI: 0.9, hemiI: 0.7, sky: c(0xa8a4e8), gnd: c(0x5a4a48) },
    { h: 6.6, top: c(0x5490d4), bottom: c(0xffd4a0), sun: c(0xffc080), sunI: 2.3, hemiI: 1.05, sky: c(0xa8c0f8), gnd: c(0x6e6440) },
    { h: 9, top: c(0x2f82d6), bottom: c(0xc2e4ec), sun: c(0xffe6b8), sunI: 3.1, hemiI: 1.3, sky: c(0xa4c8ff), gnd: c(0x707a44) },
    { h: 12, top: c(0x2678d0), bottom: c(0xc6e8f0), sun: c(0xfff0d4), sunI: 3.3, hemiI: 1.35, sky: c(0xa8ccff), gnd: c(0x747c48) },
    { h: 16.5, top: c(0x347ecc), bottom: c(0xe8e2c0), sun: c(0xffd898), sunI: 3.1, hemiI: 1.25, sky: c(0xa4c0ff), gnd: c(0x7a7040) },
    { h: 18.7, top: c(0x4c68b8), bottom: c(0xffb468), sun: c(0xff9c50), sunI: 2.5, hemiI: 1.05, sky: c(0xa4a4f0), gnd: c(0x705038) },
    { h: 20.4, top: c(0x2c2a74), bottom: c(0xa8567c), sun: c(0xc880c0), sunI: 0.9, hemiI: 0.7, sky: c(0x8c84e0), gnd: c(0x40304a) },
    { h: 21.6, top: c(0x0c1640), bottom: c(0x283c6c), sun: c(0x90b4ff), sunI: 0.85, hemiI: 0.78, sky: c(0x7898ea), gnd: c(0x2c3844) },
    { h: 24, top: c(0x081234), bottom: c(0x1c3560), sun: c(0x90b4ff), sunI: 0.85, hemiI: 0.78, sky: c(0x7898ea), gnd: c(0x2c3844) },
];
const G = { top: c(0), bottom: c(0), sun: c(0), sky: c(0), gnd: c(0) }, grey = c(0x7d848c);
const HEMI_SKY = c(0xbfd8ff), HEMI_GND = c(0x5c4e36);
const wetness = w => Math.max(greyOf(w), 0.4 * fogOf(w), 0.5 * dustOf(w));
// S (engine/sky.js skyState) taken toward the glade's own day; bad weather greys it as it greys the world's
export function gradeLight(S, hour, weather, hemi) {
    const k = look.on('light') ? look.k * look.grade : 0;   /* (grade: a grim or a snowy land keeps its own day — biomes/*.json mood.grade) */
    hemi.color.copy(HEMI_SKY); hemi.groundColor.copy(HEMI_GND);
    if (k <= 0) return 0;
    let i = 0; while (i < KEYS.length - 2 && hour >= KEYS[i + 1].h) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = (hour - a.h) / (b.h - a.h), wet = wetness(weather), kk = k * (1 - 0.75 * wet) * (1 - 0.8 * dustOf(weather));
    for (const n of ['top', 'bottom', 'sun', 'sky', 'gnd']) G[n].copy(a[n]).lerp(b[n], t);
    S.top.lerp(G.top, kk); S.bottom.lerp(G.bottom, kk); S.sun.lerp(G.sun, kk);
    S.sunI += (a.sunI + (b.sunI - a.sunI) * t - S.sunI) * kk; S.hemiI += (a.hemiI + (b.hemiI - a.hemiI) * t - S.hemiI) * kk;
    hemi.color.lerp(G.sky, kk); hemi.groundColor.lerp(G.gnd, kk);
    return kk;
}

// ---------- haze ----------
// The dome is tone mapped and the fog is not (three mixes it in last): the haze's far colour is the horizon as the dome
// shows it, so the farthest land melts into the sky instead of standing against it.
const out = { r: 0, g: 0, b: 0 }, fit = v => { const p = v * (v + 0.0245786) - 0.000090537, q = v * (0.983729 * v + 0.432951) + 0.238081; return Math.min(1, Math.max(0, p / q)); };
const tmp = c(0);
function shown(col, exposure, arr) {   // (three's ACESFilmicToneMapping, for one colour)
    const e = exposure / 0.6, r = col.r * e, g = col.g * e, b = col.b * e;
    const x = fit(0.59719 * r + 0.35458 * g + 0.04823 * b), y = fit(0.076 * r + 0.90834 * g + 0.01566 * b), z = fit(0.0284 * r + 0.13383 * g + 0.83777 * b);
    const cl = v => Math.min(1, Math.max(0, v));
    tmp.setRGB(cl(1.60475 * x - 0.53108 * y - 0.07367 * z), cl(-0.10208 * x + 1.10813 * y - 0.00605 * z), cl(-0.00327 * x - 0.07276 * y + 1.07602 * z)).getRGB(out, THREE.SRGBColorSpace);
    arr[0] = out.r; arr[1] = out.g; arr[2] = out.b;
}
const air = c(0), glow = c(0), dir = new THREE.Vector3();
/** No haze at all: a place under a sky of its own (the vision). */
export function noHaze() { HZ[0] = HZ[2] = HZ[3] = 0; FAR[0] = 0; }
export function setHaze(S, top, bottom, weather, exposure = 1.05) {
    const k = look.on('haze') ? look.k : 0, wet = wetness(weather);
    HZ[0] = 0.85 * k; HZ[1] = (0.0062 - 0.0041 * look.open) * (1 + wet) * (1 + 5 * fogOf(weather) + 4 * dustOf(weather)); HZ[2] = (0.15 + 0.6 * S.day) * (1 - wet) * k; HZ[3] = k;
    if (k <= 0) return;
    dir.copy(S.dir).normalize(); HZ_SUN[0] = dir.x; HZ_SUN[1] = dir.y; HZ_SUN[2] = dir.z;
    air.copy(bottom).lerp(top, 0.62);   // (what is a few hundred metres off: bluer than the horizon behind it)
    glow.copy(bottom).lerp(S.sun, 0.6);
    shown(bottom, exposure, HZ_FAR); shown(air, exposure, HZ_AIR); shown(glow, exposure, HZ_GLOW);
    HZ_GLOW_LIN[0] = glow.r; HZ_GLOW_LIN[1] = glow.g; HZ_GLOW_LIN[2] = glow.b;
}

// ---------- the far land: high ground (and the Citadel's spire) stands clear of the mist the low land sinks in ----------
export const farAir = { clear: 1 };   // how much of the far land shows through the weather (engine/farLand.js: it melts into the sky)
export function setFar(weather, on) {
    const F = fogOf(weather), w0 = wetness(weather), wet = w0 + (1 - w0) * F;
    farAir.clear = (1 - 0.75 * w0) * (1 - F);
    FAR[0] = on && look.on('far') ? Math.max(0.45, 1 - 1.15 * w0) * (1 - F) : 0; FAR[1] = 2600 - 900 * wet;   /* (in the rain a dim shape: gone all to the mist's colour it was a white cut-out on the sky) */
    FAR[2] = 38; FAR[3] = 135;
}

// ---------- water ----------
const WAT = new Float32Array(4), WAT_TOP = new Float32Array(4), WAT_LOW = new Float32Array(4);   // amount, time · the sky over it, high and low
export const WATER_UNI = { uWater: { value: WAT }, uWatTop: { value: WAT_TOP }, uWatLow: { value: WAT_LOW } };
const PATH = new Float32Array(4), LAND = new Float32Array(4);
export const LAND_UNI = { uLand: { value: LAND } };
export const PATH_UNI = { uPath: { value: PATH } };
export function setWater(dt, top, bottom) {
    LAND[0] = look.on('land') ? look.k : 0;
    PATH[0] = look.on('paths') ? 1 : 0;   /* (every road, not the glade's only) */
    WAT[0] = look.on('water') ? look.k : 0; WAT[1] = (WAT[1] + dt) % 3600;
    WAT_TOP[0] = top.r; WAT_TOP[1] = top.g; WAT_TOP[2] = top.b; WAT_LOW[0] = bottom.r; WAT_LOW[1] = bottom.g; WAT_LOW[2] = bottom.b;
}

// ---------- wind ----------
export const windOn = () => look.on('grass') && look.k > 0;
let blow = 0.5;
export function setWind(dt, weather, x, y, z) {
    const want = Math.min(1.9, 0.28 + 0.11 * WX.wind);   /* (its direction stays: turning it would make every wave of grass jump) */
    blow += (want - blow) * Math.min(1, dt * 0.4);
    WIND[0] = (WIND[0] + dt * (0.7 + 0.5 * blow)) % 6283.1853; WIND[1] = windOn() ? blow * look.k : 0; WIND[2] = 0.86; WIND[3] = 0.51;
    EYE[0] = x; EYE[1] = y; EYE[2] = z;
}
// The same gusts for grass, bushes and trees: long waves that travel over the land, a flutter on top. p: world x z → metres
export const WIND_GLSL = `
uniform vec4 uWind;
vec2 lookWind( vec2 p, float flutter ) {
    float along = dot( p, uWind.zw ), across = dot( p, vec2( - uWind.w, uWind.z ) );
    float gust = 0.5 + 0.5 * sin( along * 0.11 - uWind.x * 1.6 + 1.3 * sin( across * 0.06 + uWind.x * 0.25 ) );
    float fl = sin( along * 0.9 + across * 1.7 - uWind.x * 5.0 ) * flutter;
    return uWind.zw * ( 0.25 + 0.9 * gust * gust + fl ) * uWind.y;
}
`;
// A plant's material that leans with the wind: from y0 (still) to y1 (its full lean, amp metres), heights of its own mesh
export function windy(m, y0, y1, amp) {
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
        prev?.call(m, sh, r);
        sh.uniforms.uWind = { value: WIND };
        sh.vertexShader = WIND_GLSL + sh.vertexShader.replace('#include <project_vertex>', `
            vec4 mvPosition = vec4( transformed, 1.0 );
            #ifdef USE_INSTANCING
                mvPosition = instanceMatrix * mvPosition;
            #endif
            if ( uWind.y > 0.0 ) mvPosition.xz += lookWind( ( modelMatrix * mvPosition ).xz, 0.18 ) * smoothstep( ${y0.toFixed(2)}, ${y1.toFixed(2)}, position.y ) * ${amp.toFixed(3)};
            mvPosition = modelViewMatrix * mvPosition;
            gl_Position = projectionMatrix * mvPosition;`);
    };
    m.customProgramCacheKey = () => `windy|${y0}|${y1}|${amp}`;
    return m;
}

// ---------- crowns the hero is seen through ----------
export function seeThrough(m) { m.defines = { ...(m.defines ?? {}), LOOK_CUT: '' }; return m; }
export function setCut(cam, P, on = true) {
    const x = P.x - cam.x, y = P.y + 1.1 - cam.y, z = P.z - cam.z, d = Math.hypot(x, y, z);
    CUT[3] = on && d > 1.6 && d < 40 ? d - 0.7 : 0; CUT[0] = x / (d || 1); CUT[1] = y / (d || 1); CUT[2] = z / (d || 1);
}

// ---------- the edge light ----------
const rimC = c(0), shadeC = c(0);
export function setRim(S) {
    SHADE[3] = look.on('shade') ? look.k * (0.022 + 0.05 * S.day) : 0;
    if (SHADE[3] > 0) { shadeC.copy(S.top).lerp(S.sun, 0.55); const m = Math.max(shadeC.r, shadeC.g, shadeC.b, 0.001); SHADE[0] = shadeC.r / m; SHADE[1] = shadeC.g / m; SHADE[2] = shadeC.b / m; }
    const k = look.on('rim') ? look.k : 0;
    RIM[3] = k * (0.35 + 0.75 * S.day);
    if (k <= 0) return;
    rimC.copy(S.bottom).lerp(S.sun, 0.45); RIM[0] = rimC.r; RIM[1] = rimC.g; RIM[2] = rimC.b;
}
const tag = o => {
    for (const m of [].concat(o.material ?? [])) {
        if (!(m.isMeshLambertMaterial || m.isMeshStandardMaterial) || m.transparent || m.defines?.LOOK_RIM !== undefined) continue;
        m.defines = { ...(m.defines ?? {}), LOOK_RIM: '' }; m.needsUpdate = true;
    }
};
let rimT = 0, rimI = 0;
export function stepRim(dt, hero, hittables, P) {   // (one body a time, a few a second: a new shader never comes in a crowd)
    if (!look.on('rim') || look.k <= 0 || (rimT -= dt) > 0) return;
    rimT = 0.12;
    if (hero && rimI % 6 === 0) { rimI++; hero.traverse(tag); return; }
    for (let n = 0; n < 12 && hittables.length; n++) {
        const h = hittables[rimI++ % hittables.length], r = h.root;
        if (r?.visible && Math.hypot(h.pos.x - P.x, h.pos.z - P.z) < 60) { r.traverse(tag); return; }
    }
}
