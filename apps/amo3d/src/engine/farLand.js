// The far land (2026-12-27, the user: "the surrounding mountains still seems to be missing"): the world's high ground beyond the
// last tile, so that a range stands behind the Citadel as on the cover instead of a slab of fog cut where the tiles end.
// One coarse net (~21 m, the near land's own farthest detail) of all that rises over ~55 m, baked (tools/bake_far.mjs), in a few pieces. The camera sees 1,200 m:
// what is farther is drawn nearer along its own line of sight, so it looks the same, always behind the near land's own tiles.
// How the air takes it — low ground in the mist, summits clear — is in engine/look.js (setFar), for everything alike.
// Options › Graphics › Look › Distant mountains.
import * as THREE from 'three';
import { look, farAir } from './look.js';

const PIECE = 88, BACK = 1070, SEE = 1185;   // cells a side, a piece; drawn between these two distances: behind every tile there is, before the camera's end (1,200)
export function createFarLand(id, view, tile = 128) {   // view: how many tiles the near land reaches (engine/stream.js: a disc of them round the player's)
    const inner = (view - 1) * tile, uIn = { value: inner }, uNear = { value: new THREE.Vector4(0, 0, view - 0.6, tile) };   // the player's tile (its corner, m), the disc, a tile
    const group = new THREE.Group(); group.name = 'far land'; group.userData.dynamic = true; group.visible = false;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true });   /* (always: drawn after the sky's dome, which would cover it) */
    mat.userData.horizon = true; mat.userData.ownLook = true;
    mat.onBeforeCompile = sh => {
        sh.uniforms.uIn = uIn; sh.uniforms.uNear = uNear;
        sh.vertexShader = 'uniform float uIn; varying vec3 vRock; varying float vUp;\n' + sh.vertexShader.replace('#include <project_vertex>', `
            vRock = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vUp = normal.y;
            #include <project_vertex>
            float d3 = length( mvPosition.xyz ), d4 = ${BACK.toFixed(1)} + ${(SEE - BACK).toFixed(1)} * ( 1.0 - exp( - max( 0.0, d3 - uIn ) / 2600.0 ) );   /* (it stood in front of the farthest tiles: the Citadel's own peaks were hidden behind it) */
            gl_Position = projectionMatrix * vec4( mvPosition.xyz * ( d4 / d3 ), 1.0 );`);
        /* crags: a net this coarse is one smooth lump and its colour a mean of rock and snow — told apart again here: snow lies where it can,
           as much of it as the mean was pale; rock shows on what is steep; both roughened by gullies running down */
        sh.fragmentShader = `uniform vec4 uNear; varying vec3 vRock; varying float vUp;
            float rh( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1030 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
            float rn( vec2 p ) { vec2 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( rh( i ), rh( i + vec2( 1, 0 ) ), f.x ), mix( rh( i + vec2( 0, 1 ) ), rh( i + vec2( 1, 1 ) ), f.x ), f.y ); }
            float rockR = 0.5;\n` + sh.fragmentShader
            .replace('#include <color_fragment>', `#include <color_fragment>
            { float ra = 1.0 - abs( rn( vRock.xz * 0.017 + vRock.y * 0.004 ) * 2.0 - 1.0 ), rb = 1.0 - abs( rn( vRock.xz * 0.045 + vec2( vRock.y * 0.03, 7.0 - vRock.y * 0.02 ) ) * 2.0 - 1.0 );
              rockR = ra * 0.62 + rb * 0.38;
              float lum = dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) ), hi = smoothstep( 60.0, 130.0, vRock.y ), pale = smoothstep( 0.16, 0.6, lum ) * hi;
              float lie = vUp + ( rockR - 0.5 ) * 0.55, snow = smoothstep( 0.0, 0.1, lie - ( 1.05 - 0.62 * pale ) ) * step( 0.01, pale );
              vec3 rock = diffuseColor.rgb * mix( 1.0, mix( 0.5, 0.95, rockR ), hi );
              diffuseColor.rgb = mix( rock, vec3( 0.86, 0.89, 0.94 ), snow ); }`)
            .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
            { vec3 px = dFdx( - vViewPosition ), py = dFdy( - vViewPosition ), r1 = cross( py, normal ), r2 = cross( normal, px ); float dt = dot( px, r1 ), hg = 11.0 * smoothstep( 60.0, 130.0, vRock.y );
              vec3 gr = sign( dt ) * ( dFdx( rockR ) * hg * r1 + dFdy( rockR ) * hg * r2 ); normal = normalize( abs( dt ) * normal - gr ); }`)
            .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if ( length( floor( ( vRock.xz - uNear.xy ) / uNear.w ) ) <= uNear.z ) discard;   /* (the real land is there: this was a second, blunter mountain behind each) */');
    };
    mat.customProgramCacheKey = () => 'farLand';
    const pieces = [];
    const make = u => {
        const dv = new DataView(u.buffer, u.byteOffset), N = dv.getUint32(0, true), S = dv.getFloat32(4, true), half = (N - 1) * S / 2, C0 = 8 + N * N * 2, H = k => dv.getInt16(8 + k * 2, true), c = new THREE.Color();
        for (let pz = 0; pz < N - 1; pz += PIECE) for (let px = 0; px < N - 1; px += PIECE) {
            const at = new Map(), pos = [], col = [], idx = [], nor = [];
            const vert = (i, j) => { const k = j * N + i; let v = at.get(k); if (v !== undefined) return v; v = pos.length / 3; at.set(k, v);
                pos.push(i * S - half, H(k) / 10, j * S - half); c.setRGB(u[C0 + k] / 255, u[C0 + N * N + k] / 255, u[C0 + 2 * N * N + k] / 255); col.push(c.r, c.g, c.b);
                const g = (a, b) => { const q = H(Math.max(0, Math.min(N - 1, b)) * N + Math.max(0, Math.min(N - 1, a))); return q === -32768 ? H(k) / 10 : q / 10; }, nx = g(i - 1, j) - g(i + 1, j), nz = g(i, j - 1) - g(i, j + 1), l = Math.hypot(nx, 2 * S, nz); nor.push(nx / l, 2 * S / l, nz / l); return v; };
            for (let j = pz; j < Math.min(pz + PIECE, N - 1); j++) for (let i = px; i < Math.min(px + PIECE, N - 1); i++) {
                const q = [H(j * N + i), H(j * N + i + 1), H((j + 1) * N + i), H((j + 1) * N + i + 1)]; if (Math.min(...q) === -32768 || Math.max(...q) < 560) continue;
                const a = vert(i, j), b = vert(i + 1, j), d = vert(i, j + 1), e = vert(i + 1, j + 1);
                if (Math.abs(q[0] - q[3]) < Math.abs(q[1] - q[2])) idx.push(a, d, e, a, e, b); else idx.push(a, d, b, b, d, e);   /* (cut along the crest) */
            }
            if (!idx.length) continue;
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere();
            const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -5; m.userData.dynamic = true; group.add(m); pieces.push(m);
        }
    };
    fetch(`${import.meta.env?.BASE_URL ?? '/'}far/${id}.land?v=${import.meta.env?.VITE_APP_VERSION || 'dev'}`).then(r => { if (!r.ok) throw new Error(r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })
        .then(b => make(new Uint8Array(b))).catch(e => console.warn('[far land] not there:', e.message));
    let shown = 1, last = performance.now();
    const fr = new THREE.Frustum(), pv = new THREE.Matrix4();
    return { group, update(camera, P) {   /* which pieces are in view: the frustum's sides only (its far end is nearer than they are) */
        const now = performance.now(), dt = Math.min(0.2, (now - last) / 1000); last = now;
        shown += Math.max(-dt / 4, Math.min(dt / 4, farAir.clear - shown));   /* (the weather turns: four seconds to come or go) */
        mat.opacity = shown;
        group.visible = look.on('far') && pieces.length > 0 && shown > 0.01; if (!group.visible) return;
        uNear.value.x = Math.floor(P.x / tile) * tile; uNear.value.y = Math.floor(P.z / tile) * tile;   /* (the world's half is a whole number of tiles) */
        fr.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        for (const m of pieces) { const s = m.geometry.boundingSphere, d = Math.hypot(s.center.x - camera.position.x, s.center.z - camera.position.z); m.visible = d + s.radius > inner; for (let i = 0; i < 4 && m.visible; i++) if (fr.planes[i].distanceToPoint(s.center) < -s.radius - 60) m.visible = false; }
    } };
}
