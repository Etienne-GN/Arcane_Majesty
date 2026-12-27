// The glade's finer water (2026-12-26, the user: "and the water too"): the lake and the pool clear at the edge and deep blue
// farther out, by the real depth of the bed under them; a thin line of foam that laps the shore; broad slow swells that calm
// down with distance (never the fine ripples of 0.69, which looked pixelated and showed from too far); the sky on it at a
// low angle. The stream runs in smooth threads. One texture lookup a pixel, no reflection drawn, no draw call more.
// Options › Graphics › Look › Water: uWater.x is how much of it shows (engine/look.js), 0 = the water as it was.
import * as THREE from 'three';
import { WATER_UNI } from '../engine/look.js';

const LO = -4, SPAN = 6;   // the bed's heights the texture holds: −4…+2 m, 2.4 cm a step
export function bedTexture({ size, seg, H }) {
    const n = seg + 1, D = new Uint8Array(n * n);
    for (let i = 0; i < n * n; i++) D[i] = Math.max(0, Math.min(255, Math.round((H[i] - LO) / SPAN * 255)));
    const t = new THREE.DataTexture(D, n, n, THREE.RedFormat, THREE.UnsignedByteType);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
    return { value: t, size, n };
}
export const BED_GLSL = bed => `
uniform sampler2D uBed;
float bedAt( vec2 p ) { vec2 u = ( p / ${bed.size.toFixed(1)} + 0.5 ) * ${((bed.n - 1) / bed.n).toFixed(6)} + ${(0.5 / bed.n).toFixed(6)}; return texture2D( uBed, u ).r * ${SPAN.toFixed(1)} + ${LO.toFixed(1)}; }
float wH( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1030 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float wN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
    return mix( mix( wH( i ), wH( i + vec2( 1, 0 ) ), f.x ), mix( wH( i + vec2( 0, 1 ) ), wH( i + vec2( 1, 1 ) ), f.x ), f.y ); }
`;
// level: the water's height; ox, oz: the sheet's own place in the glade (its vertices are round its middle)
export function lakeLook(m, bed, level, ox = 0, oz = 0) {
    m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, WATER_UNI, { uBed: bed });
        sh.vertexShader = 'varying vec2 vLk;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vLk = position.xz + vec2( ${ox.toFixed(3)}, ${oz.toFixed(3)} );`);
        sh.fragmentShader = 'varying vec2 vLk;\nuniform vec4 uWater; uniform vec4 uWatTop; uniform vec4 uWatLow;\n' + BED_GLSL(bed) + sh.fragmentShader
            .replace('#include <color_fragment>', `#include <color_fragment>
                float lkCalm = 0.0;
                if ( uWater.x > 0.0 ) {
                    float t = uWater.y, d = max( ${level.toFixed(3)} - bedAt( vLk ), 0.0 ), deep = 1.0 - exp( - d * 0.85 );
                    vec3 w = mix( vec3( 0.10, 0.30, 0.29 ), vec3( 0.010, 0.092, 0.175 ), deep );
                    w *= 0.92 + 0.16 * wN( vLk * 0.09 + t * 0.03 );
                    float lap = d - 0.10 - 0.05 * sin( t * 0.9 + wN( vLk * 0.35 ) * 7.0 );
                    float foam = smoothstep( 0.075, 0.0, abs( lap ) ) * smoothstep( 0.3, 0.7, wN( vLk * 1.6 + t * 0.12 ) ) * 0.6;
                    foam = max( foam, smoothstep( 0.05, 0.0, d ) * 0.35 );
                    w = mix( w, vec3( 0.78, 0.86, 0.86 ), foam );
                    float a = max( mix( 0.30, 0.93, deep ), foam ) * smoothstep( 0.0, 0.035, d );
                    diffuseColor = mix( diffuseColor, vec4( w, a ), uWater.x );
                    lkCalm = smoothstep( 45.0, 8.0, length( vViewPosition ) ) * smoothstep( 0.05, 0.6, d );
                }`)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
                if ( uWater.x > 0.0 ) {
                    float t = uWater.y; vec2 q = vLk + 1.6 * vec2( wN( vLk * 0.13 + t * 0.05 ), wN( vLk * 0.13 - t * 0.04 + 9.0 ) );
                    vec2 s = 0.030 * vec2( 0.86, 0.51 ) * cos( dot( q, vec2( 0.86, 0.51 ) ) * 1.1 - t * 1.0 )
                           + 0.026 * vec2( 0.35, 0.94 ) * cos( dot( q, vec2( 0.35, 0.94 ) ) * 1.9 - t * 1.4 )
                           + 0.020 * vec2( 0.97, -0.24 ) * cos( dot( q, vec2( 0.97, -0.24 ) ) * 3.1 - t * 1.9 );
                    normal = normalize( ( viewMatrix * vec4( - s.x * lkCalm * uWater.x, 1.0, - s.y * lkCalm * uWater.x, 0.0 ) ).xyz );
                }`)
            .replace('#include <opaque_fragment>', `
                if ( uWater.x > 0.0 ) {
                    vec3 V = normalize( vViewPosition ); float fr = pow( 1.0 - max( dot( normal, V ), 0.0 ), 5.0 );
                    float up = ( vec4( reflect( - V, normal ), 0.0 ) * viewMatrix ).y;
                    float f = min( 0.02 + 0.6 * fr, 0.36 ) * uWater.x * smoothstep( 0.0, 0.3, diffuseColor.a );
                    outgoingLight = mix( outgoingLight, mix( mix( uWatLow.rgb, uWatTop.rgb, 0.45 ), uWatTop.rgb, smoothstep( 0.0, 0.5, up ) ), f );
                    diffuseColor.a = max( diffuseColor.a, f );
                }
                #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `lake|${level}|${ox}|${oz}`;
    return m;
}
