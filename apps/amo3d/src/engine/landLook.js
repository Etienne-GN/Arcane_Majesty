// The ground's slopes and cliffs (2026-12-26, the user: the look in the glade, "do 1-4"): the land was lit triangle by
// triangle and its colour smeared from corner to corner. Now it is lit as the round land it is, and what is steep is rock:
// broken into big flat faces as the glade's rocks are, meeting the grass along a ragged line. Pixels only — no triangle, no draw call.
// Options › Graphics › Look › Slopes and cliffs (look.js uLand.x, fading out with the glade; 0 = as it was).
// For the glade's own ground (after pathLook's groundLook) and the world's land round it.
import { LAND_UNI } from './look.js';
import { LITE } from './lib.js';

const PARS = `
varying vec3 vLn; varying vec3 vLv; varying vec3 vLp;
uniform vec4 uLand;
float lH( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1030 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float lN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( lH( i ), lH( i + vec2( 1, 0 ) ), f.x ), mix( lH( i + vec2( 0, 1 ) ), lH( i + vec2( 1, 1 ) ), f.x ), f.y ); }
/* the nearest of scattered points: three random numbers of its own */
vec3 lCell( vec2 p ) { vec2 i = floor( p ), f = fract( p ), id = i; float d = 9.0;
    for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 c = i + vec2( x, y ), o = vec2( x, y ) + vec2( lH( c ), lH( c + 17.3 ) ) - f; float e = dot( o, o ); if ( e < d ) { d = e; id = c; } }
    return vec3( lH( id + 3.1 ), lH( id + 7.7 ), lH( id + 11.9 ) ); }
`;
// noRock: a test on vLp (world place) where steep ground is built, not rock — a city's terraces
export function landLook(m, noRock = null) {
    const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey?.bind(m);
    m.onBeforeCompile = (sh, r) => {
        prev?.call(m, sh, r);
        Object.assign(sh.uniforms, LAND_UNI);
        sh.vertexShader = 'varying vec3 vLn; varying vec3 vLv; varying vec3 vLp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
            vLn = mat3( modelMatrix ) * normal; vLv = normalMatrix * normal; vLp = ( modelMatrix * vec4( position, 1.0 ) ).xyz;`);
        sh.fragmentShader = PARS + sh.fragmentShader
            .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
            float lRock = 0.0; vec3 lTilt = vec3( 0.0 );
            if ( uLand.x > 0.0 ) {
                vec3 ln = normalize( vLn ); float far = length( vViewPosition ), steep = 1.0 - ln.y;
                if ( steep > 0.12${noRock ? ` && ! ( ${noRock} )` : ''} ) {
                    float rag = steep > 0.5 ? 0.0 : ( lN( vLp.xz * 0.45 + vLp.y * 0.3 ) * 0.6 + lN( vLp.xz * 1.9 - vLp.y ) * 0.4 ) - 0.5, w = 0.02 + min( far, 200.0 ) * 0.0003;
                    lRock = smoothstep( 0.32 - w, 0.32 + w, steep + rag * 0.24 );
                    if ( lRock > 0.0 ) {
                        /* broken faces, as the glade's rocks: cells taller than wide, each its own tilt and tone; a second, larger set under them */
                        vec2 q = ( abs( ln.x ) > abs( ln.z ) ? vLp.zy + 31.0 : vLp.xy ) + ( lN( vLp.xz * 0.35 + vLp.y * 0.2 ) - 0.5 ) * 1.6;
                        ${LITE ? 'vec3 A = lCell( q * vec2( 0.3, 0.18 ) ), B = A;   /* (simple materials: one set of faces, half the work) */' : 'vec3 A = lCell( q * vec2( 0.42, 0.25 ) ), B = lCell( q * vec2( 0.13, 0.085 ) + 9.0 );'}
                        float near = 1.0 - smoothstep( 70.0, 190.0, far );
                        lTilt = vec3( A.x - 0.5, ( A.y - 0.5 ) * 0.8, A.z - 0.5 ) * 0.65 * near + vec3( B.x - 0.5, ( B.y - 0.5 ) * 0.7, B.z - 0.5 ) * 0.3;
                        float grey = dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) ), snow = smoothstep( 0.42, 0.7, grey );
                        float bed = lN( vec2( ( vLp.y + lN( vLp.xz * 0.06 ) * 9.0 ) * 0.3, 3.0 ) );   /* paler and darker layers */
                        vec3 rock = mix( vec3( 0.150, 0.135, 0.122 ), vec3( 0.250, 0.232, 0.205 ), 0.1 + bed * 0.5 + B.x * 0.2 + A.z * 0.15 );
                        rock *= 0.9 + 0.2 * mix( 0.5, A.y, near );
                        /* red canyons, sand and ash keep their own colour: only grass and grey ground turn to grey rock */
                        float hi = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), sat = 1.0 - min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ) / max( hi, 0.001 );
                        float own = max( smoothstep( 0.35, 0.6, sat ), 1.0 - smoothstep( 0.03, 0.08, grey ) ) * ( 1.0 - smoothstep( 1.02, 1.2, diffuseColor.g / max( diffuseColor.r, 0.001 ) ) );
                        rock = mix( rock, diffuseColor.rgb * ( 0.45 + 2.9 * dot( rock, vec3( 0.3, 0.59, 0.11 ) ) ), own );
                        rock = mix( rock, diffuseColor.rgb, 0.2 + snow * ( 0.3 + 0.48 * smoothstep( 0.3, 0.55, B.y * 0.8 + 0.72 - steep ) ) );   /* (snow holds on the broken faces' ledges, less where it is sheer) */
                        diffuseColor.rgb = mix( diffuseColor.rgb, rock, lRock * uLand.x );
                    }
                }
            }`)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
            if ( uLand.x > 0.0 ) {
                vec3 rn = normalize( vLv + ( viewMatrix * vec4( lTilt, 0.0 ) ).xyz * lRock * length( vLv ) );
                normal = normalize( mix( normal, rn, uLand.x * 0.94 ) );
            }`);
    };
    m.customProgramCacheKey = () => 'land|' + (noRock ?? '') + '|' + (prevKey?.() ?? '');
    return m;
}
