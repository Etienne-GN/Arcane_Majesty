// Roads and paths that belong to the ground (2026-12-26, the user: "the road color and how it is splited from grass"): the
// earth used to fade into the grass through a metre-wide blur. Now each pixel is earth or grass, by its distance to the edge
// broken by noise: tongues of grass into the track, bare patches out of it, grass left standing between the ruts; the earth
// itself worn darker in the ruts, drier and paler in patches. Options › Graphics › Look › Roads and paths (engine/look.js
// uPath.x; 0 = as it was). For the world's strips (roadStrips.js) and the glade's own paths and beaches (a small mask texture).
import * as THREE from 'three';
import { PATH_UNI } from './look.js';

const NOISE = `
uniform vec4 uPath;
float pH( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1030 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float pN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( pH( i ), pH( i + vec2( 1, 0 ) ), f.x ), mix( pH( i + vec2( 0, 1 ) ), pH( i + vec2( 1, 1 ) ), f.x ), f.y ); }
/* how ragged the edge is at p, -1…1: broad bites, then tufts */
float pRag( vec2 p ) { return ( pN( p * 0.6 ) * 0.42 + pN( p * 1.9 + 7.0 ) * 0.3 + pN( p * 5.5 + 3.0 ) * 0.28 ) * 2.0 - 1.0; }
vec3 pEarth( vec3 c, vec2 p ) { float a = pN( p * 0.23 + 4.0 ), b = pN( p * 1.1 ), g = pN( p * 6.5 );
    c = mix( vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ), c, 0.86 );
    return c * ( 0.74 + 0.22 * a + 0.14 * b + 0.10 * g ); }
`;
const VERT = (decl, set) => sh => { sh.vertexShader = decl + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + set); };

// The strips' material: aBed (the earth's colour; w: 1 where another road meets it — there only its earth is drawn, no grass over the other's), aX (metres from the road's middle, its half-width there, its ruts' strength)
export function stripLook(m, cobble) {
    m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, PATH_UNI);
        VERT('attribute vec4 aBed; attribute vec3 aX; varying vec4 vBed; varying vec3 vX; varying vec2 vWp;\n', 'vBed = aBed; vX = aX; vWp = position.xz;')(sh);
        sh.fragmentShader = 'varying vec4 vBed; varying vec3 vX; varying vec2 vWp;\n' + NOISE + sh.fragmentShader
            .replace('#include <map_fragment>', '')
            .replace('#include <color_fragment>', `
                ${cobble ? `if ( vX.z < 0.999 ) { vec2 st = floor( vec2( vMapUv.x * 9.2 + mod( floor( vMapUv.y * 8.0 ), 2.0 ) * 0.5, vMapUv.y * 8.0 ) );   /* the stones end one by one, not on a line */
                    if ( vX.z < 0.12 + 0.8 * ( 0.55 * pH( st + 0.5 ) + 0.45 * pN( vWp * 0.7 ) ) || abs( vX.x ) > vX.y ) discard; }` : ''}
                vec3 tx = texture2D( map, vMapUv ).rgb, grass = vColor.rgb;
                float in0 = vX.y - abs( vX.x ), far = length( vViewPosition );
                vec3 was = mix( grass, mix( grass, vBed.rgb, 0.88 ) * tx, clamp( in0 / 1.3 + 1.0, 0.0, 1.0 ) );
                if ( uPath.x > 0.0 ) {
                    float w = 0.05 + far * 0.004, near = 1.0 - smoothstep( 35.0, 90.0, far ), rag = pRag( vWp );
                    float on = smoothstep( - w, w, in0 + rag * ${cobble ? '0.45' : '0.8'} + 0.1 );
                    ${cobble ? 'vec3 e = vBed.rgb * tx * ( 0.86 + 0.2 * pN( vWp * 0.3 ) );' : `
                    vec3 e = pEarth( vBed.rgb, vWp ) * mix( vec3( 1.0 ), tx, near * vX.z );
                    float wob = ( pN( vWp * 0.35 ) - 0.5 ) * 0.5, rut = abs( abs( vX.x + wob ) - 1.0 );
                    e *= 1.0 - 0.16 * near * vX.z * smoothstep( 0.42, 0.05, rut );
                    float mid = smoothstep( 0.62, 0.15, abs( vX.x + wob ) ) * smoothstep( 0.42, 0.6, pN( vWp * 0.16 + 20.0 ) );   /* grass between the ruts, in stretches */
                    on *= 1.0 - 0.9 * near * vX.z * smoothstep( 0.3, 0.0, vBed.w ) * smoothstep( - 0.12, 0.12, mid - 0.55 + rag * 0.75 );`}
                    if ( vBed.w > 0.5 && on * uPath.x < 0.5 ) discard;
                    float tuft = smoothstep( 0.55, 0.0, abs( in0 + rag * 0.85 ) );
                    vec3 gr = grass * ( 0.92 + 0.16 * pN( vWp * 2.3 ) ) * ( 1.0 - 0.14 * tuft * near );   /* (the grass a little darker where it ends: it stands above the earth) */
                    was = mix( was, mix( gr, e, on ), uPath.x );
                }
                diffuseColor.rgb *= was;`);
    };
    m.customProgramCacheKey = () => 'strip|' + !!cobble;
    return m;
}

// A place's painted paths: a mask over its ground — rgb: the ground as it would be without them, a: how far inside a path or
// a beach (0.5 = the edge, 4 m from 0 to 1). sandY: below this height the bare ground is sand.
export function pathMask(size, n, at) {
    const D = new Uint8Array(n * n * 4), c = new THREE.Color(), s = size / n;
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) {
        const inside = at((i + 0.5) * s - size / 2, (j + 0.5) * s - size / 2, c);
        D[k] = Math.sqrt(Math.min(1, c.r)) * 255; D[k + 1] = Math.sqrt(Math.min(1, c.g)) * 255; D[k + 2] = Math.sqrt(Math.min(1, c.b)) * 255;
        D[k + 3] = Math.max(0, Math.min(255, (0.5 + inside / 4) * 255));
    }
    const t = new THREE.DataTexture(D, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    return { value: t, size };
}
export function groundLook(m, mask, { sandY, sand, dirt, dirtOut = dirt, out = [1e6, 1e7] }) {   // (dirtOut: the earth out where the world's road takes over, between out[0] and out[1] metres from the middle)
    const v = c => `vec3( ${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)} )`;
    m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, PATH_UNI, { uMask: mask });
        VERT('varying vec3 vGp;\n', 'vGp = position;')(sh);
        sh.fragmentShader = 'varying vec3 vGp; uniform sampler2D uMask;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
            if ( uPath.x > 0.0 ) {
                vec4 k = texture2D( uMask, vGp.xz / ${mask.size.toFixed(1)} + 0.5 );
                float reach = smoothstep( 0.02, 0.2, k.a ) * uPath.x;
                if ( reach > 0.0 ) {
                    vec2 p = vGp.xz; float far = length( vViewPosition ), w = 0.05 + far * 0.004, in0 = ( k.a - 0.5 ) * 4.0, rag = pRag( p );
                    float sandy = smoothstep( ${(sandY + 0.25).toFixed(2)}, ${(sandY - 0.05).toFixed(2)}, vGp.y + rag * 0.12 );
                    float on = smoothstep( - w, w, in0 + rag * mix( 0.75, 0.5, sandy ) );
                    vec3 e = mix( pEarth( mix( ${v(dirt)}, ${v(dirtOut)}, smoothstep( ${out[0].toFixed(1)}, ${out[1].toFixed(1)}, length( p ) ) ), p ), ${v(sand)} * ( 0.86 + 0.12 * pN( p * 0.5 ) + 0.06 * pN( p * 6.0 ) ), sandy );
                    vec3 gr = k.rgb * k.rgb * ( 0.93 + 0.14 * pN( p * 2.3 ) ) * ( 1.0 - 0.14 * smoothstep( 0.5, 0.0, abs( in0 + rag * 0.75 ) ) );
                    diffuseColor.rgb = mix( diffuseColor.rgb, mix( gr, e, on ), reach );
                }
            }`);
    };
    m.userData.ownLook = true;
    const key = `paths|${sandY}`; m.customProgramCacheKey = () => key;
    return m;
}

// A place's own ways — its trails, streets and squares (2026-12-26): the ground's vertex colours are the ground without them;
// attribute aWay = metres inside the edge of its first and second kind of way (negative: outside, clamped). way: { a, b } the
// two colours, ea/eb whether each is beaten earth, ra/rb how ragged its edge. Uniform switch as above: 0 = a soft plain edge.
// Kept in userData.way (plain data) so a copy of the material can be given it again.
export function wayLook(m, way) {
    const v = h => { const c = new THREE.Color(h); return `vec3( ${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)} )`; }, f = x => x.toFixed(2);
    const stuff = (c, earth) => (earth ? `pEarth( ${v(c)}, vWp )` : `${v(c)} * ( 0.82 + 0.2 * pN( vWp * 0.3 ) + 0.14 * pN( vWp * 4.0 ) )`);
    m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, PATH_UNI);
        VERT('attribute vec2 aWay; varying vec2 vWay; varying vec2 vWp;\n', 'vWay = aWay; vWp = position.xz;')(sh);
        sh.fragmentShader = 'varying vec2 vWay; varying vec2 vWp;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
            float wm = max( vWay.x, vWay.y );
            if ( wm > - 1.4 ) {
                vec3 g0 = diffuseColor.rgb, was = mix( mix( g0, ${v(way.a)}, smoothstep( - 0.9, 0.5, vWay.x ) ), ${v(way.b)}, smoothstep( - 0.9, 0.5, vWay.y ) );
                if ( uPath.x > 0.0 ) {
                    float w = 0.05 + length( vViewPosition ) * 0.004, rag = pRag( vWp );
                    vec3 now = g0 * mix( 1.0, ( 0.93 + 0.14 * pN( vWp * 2.3 ) ) * ( 1.0 - 0.14 * smoothstep( 0.5, 0.0, abs( wm + rag * 0.6 ) ) ), smoothstep( - 1.4, - 0.9, wm ) );
                    float a = smoothstep( - w, w, vWay.x + rag * ${f(way.ra)} ), b = smoothstep( - w, w, vWay.y + rag * ${f(way.rb)} );
                    if ( a > 0.0 ) now = mix( now, ${stuff(way.a, way.ea)}, a );
                    if ( b > 0.0 ) now = mix( now, ${stuff(way.b, way.eb)}, b );
                    was = mix( was, now, uPath.x );
                }
                diffuseColor.rgb = was;
            }`);
    };
    m.userData.ownLook = true; m.userData.way = way; m.userData.keepAttrs = ['aWay'];
    const key = 'way|' + JSON.stringify(way); m.customProgramCacheKey = () => key;
    return m;
}
