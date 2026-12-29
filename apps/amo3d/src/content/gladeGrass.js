// Grass round you in the glade (2026-12-26, engine/look.js › grass): two fields of blades that follow the player, one draw
// each — a near one, dense, its blades curved; a far one, sparse and wide, a triangle a blade. Each field is a square of
// cells wrapped on itself: walking on, only the cells you come to are sown again (a few a frame), nothing else moves.
// Only the blades that grow are drawn: they lie packed in pages of 32, the last page moved into any gap (2026-12-27: two whole
// fields were drawn in the glade, most of their blades of no size).
// A blade stands on the ground as drawn (the terrain's own triangles, read from its grid: no height worked out again) and
// starts from the ground's own colour, so the field has no edge: it thins and shrinks into the painted grass.
// It grows where the ground is painted green: paths, sand and rock stay bare, and `clear` keeps buildings and beds free.
import * as THREE from 'three';
import { mulberry32, smoothstep } from '../engine/lib.js';
import { look, WIND, EYE, WIND_GLSL } from '../engine/look.js';
import { settings } from '../engine/settings.js';

// (the far field's reach is the player's: Options › Graphics › Grass distance, 40–75 m; its `per` is meant for the `r` written here
// and thins as it goes farther, its blades a little wider, so the count grows slower than the ground covered)
// r: reach (m) · cell: sown at once (m) · per: blades a m² · h, w: a blade's height and width (m)
const FIELDS = {
    low: [{ r: 9, cell: 3, per: 12, h: 0.34, w: 0.045, bend: true }, { r: 26, cell: 6, per: 3, h: 0.36, w: 0.11 }],
    medium: [{ r: 12, cell: 3, per: 20, h: 0.36, w: 0.04, bend: true }, { r: 36, cell: 6, per: 5, h: 0.38, w: 0.095 }],
    high: [{ r: 16, cell: 4, per: 32, h: 0.38, w: 0.036, bend: true }, { r: 52, cell: 8, per: 6.5, h: 0.4, w: 0.09 }],
};

function bladeGeometry(bend) {   // x −0.5…0.5 across, y 0…1 up
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bend ? [-0.5, 0, 0, 0.5, 0, 0, -0.36, 0.5, 0, 0.36, 0.5, 0, 0, 1, 0] : [-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0]), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(bend ? 15 : 9).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(bend ? [0, 1, 2, 2, 1, 3, 2, 3, 4] : [0, 1, 2]);
    return g;
}
function bladeMaterial(r, from) {   // from: the share of its reach where the first blades begin to shrink
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const reach = { value: r };
    m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, { uWind: { value: WIND }, uEye: { value: EYE }, uReach: reach, uFrom: { value: from } });
        sh.vertexShader = `attribute vec4 iPos; attribute vec4 iForm; attribute vec3 iCol; attribute vec2 iNor;
            uniform vec4 uEye; uniform float uReach; uniform float uFrom; varying vec3 vBlade;` + WIND_GLSL + sh.vertexShader
            .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize( vec3( iNor.x + sin( iForm.x ) * 0.18, 1.0, iNor.y + cos( iForm.x ) * 0.18 ) );')
            .replace('#include <begin_vertex>', `
                vec2 wp = ( modelMatrix * vec4( iPos.xyz, 1.0 ) ).xz;
                float far = distance( wp, uEye.xz ) / uReach;
                float grow = iPos.w * ( 1.0 - smoothstep( uFrom + ( 0.9 - uFrom ) * iForm.z, uFrom + 0.1 + ( 0.9 - uFrom ) * iForm.z, far ) );
                float y = position.y, bend = y * y * grow;
                vec2 side = vec2( cos( iForm.x ), - sin( iForm.x ) ), lean = vec2( sin( iForm.x ), cos( iForm.x ) ) * ( 0.25 + 0.4 * iForm.z );
                vec2 push = lean + lookWind( wp, 0.22 ) * 0.75;
                vec3 transformed = iPos.xyz + vec3( side.x * position.x * iForm.w * step( 0.001, grow ), y * grow * ( 1.0 - 0.18 * min( dot( push, push ), 1.6 ) * y ) - 0.02, side.y * position.x * iForm.w * step( 0.001, grow ) );
                transformed.xz += push * bend;
                vBlade = iCol * mix( vec3( 0.92 ), mix( vec3( 1.25, 1.32, 1.05 ), vec3( 1.75, 1.6, 1.1 ), iForm.y ), y * ( 1.0 - 0.6 * smoothstep( 0.4, 1.0, far ) ) );`);
        sh.fragmentShader = 'varying vec3 vBlade;\n' + sh.fragmentShader
            .replace('#include <color_fragment>', 'diffuseColor.rgb = vBlade;')
            .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;');   /* (lit as the ground is, whichever side shows) */
    };
    m.customProgramCacheKey = () => 'gladeGrass';
    return m;
}

// ground: { size, seg, H, C } — the terrain's grid (heights, colours) · clear(x, z): no grass there · edge: none past this radius
export function createGladeGrass({ scene, ground, clear, minY, edge, preset = 'high' }) {
    const { size, seg, H, C } = ground, step = size / seg, n = seg + 1, half = size / 2;
    const bare = new Uint8Array(n * n);   // (asked once a grid point, not once a blade)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) bare[j * n + i] = clear(i * step - half, j * step - half) ? 1 : 0;
    const limit = { inside: null };   /* (in the open world: up to the place's own outline, where the land's grass takes over — engine/stream.js) */
    function sample(x, z, Q) {   // the drawn triangle under a point: its height, slope and colour (false: nothing grows)
        if (limit.inside ? !limit.inside(x, z) : Math.hypot(x, z) >= edge) return false;
        const u = (x + half) / step, v = (z + half) / step, i = Math.floor(u), j = Math.floor(v);
        if (i < 0 || j < 0 || i >= seg || j >= seg) return false;
        const fx = u - i, fz = v - j, a = j * n + i, d = a + 1, b = a + n, e = b + 1;
        if (bare[a] || bare[b] || bare[d] || bare[e]) return false;
        const low = fx + fz < 1, p = low ? a : e, wx = low ? fx : 1 - fx, wz = low ? fz : 1 - fz, qx = low ? d : b, qz = low ? b : d;
        const w0 = 1 - wx - wz;
        Q.h = H[p] * w0 + H[qx] * wx + H[qz] * wz;
        const s = low ? 1 : -1; Q.nx = -s * (H[qx] - H[p]) / step; Q.nz = -s * (H[qz] - H[p]) / step;
        for (let ch = 0; ch < 3; ch++) Q['rgb'[ch]] = C[p * 3 + ch] * w0 + C[qx * 3 + ch] * wx + C[qz * 3 + ch] * wz;
        return Q.h > minY && Math.hypot(Q.nx, Q.nz) < 0.95;
    }
    return Object.assign(createGrass({ scene, sample, preset, within: (P, r) => Math.hypot(P.x, P.z) < (limit.inside ? half : edge) + r }), { limit });
}

// sample(x, z, Q): the ground there into Q { h, nx, nz, r, g, b }, false where nothing grows · within(P, r): any grass within r of you ·
// ready(x, z): the ground there is built (a cell waits for it) — the glade's own ground, or the open land's (engine/stream.js)
const PAGE = 32;
export function createGrass({ scene, sample, within, ready = null, preset = 'high', own = false }) {
    const Q = { h: 0, nx: 0, nz: 0, r: 0, g: 0, b: 0 };
    const group = new THREE.Group(); group.name = 'gladeGrass'; group.userData.dynamic = true;
    const wanted = () => Math.max(40, Math.min(75, +settings.grassR || 60));
    const build = R => (FIELDS[preset] ?? FIELDS.high).map((F0, fi) => {
        const thin = fi ? Math.min(1, Math.sqrt(F0.r / R)) : 1, F = fi ? { ...F0, r: R, per: F0.per * thin, w: F0.w / Math.sqrt(thin) } : F0;
        const N = Math.ceil((2 * F.r) / F.cell) + 1, each = Math.round(F.per * F.cell * F.cell), most = Math.ceil(each / PAGE), total = N * N * most * PAGE, geo = bladeGeometry(F.bend);
        const at = (name, sz) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(total * sz), sz); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, b); return b; };
        const A = { pos: at('iPos', 4), form: at('iForm', 4), col: at('iCol', 3), nor: at('iNor', 2) };
        geo.instanceCount = 0;
        const mesh = new THREE.Mesh(geo, bladeMaterial(F.r, fi ? 0.7 : 0.55)); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.userData.dynamic = true; mesh.visible = false;
        group.add(mesh);
        const slots = new Array(N * N).fill(null), held = Array.from({ length: N * N }, () => []), owner = [];   /* held[slot]: its pages; owner[page]: the slot that has it */
        const sent = page => { for (const b of Object.values(A)) { b.addUpdateRange(page * PAGE * b.itemSize, PAGE * b.itemSize); b.needsUpdate = true; } };
        const drawn = () => { geo.instanceCount = owner.length * PAGE; mesh.visible = owner.length > 0; };
        function free(slot) {
            for (const page of held[slot].splice(0).sort((a, b) => b - a)) {   /* (from the last: a page never moves into one about to go) */
                const last = owner.length - 1, who = owner.pop(); if (page === last) continue;
                for (const b of Object.values(A)) b.array.copyWithin(page * PAGE * b.itemSize, last * PAGE * b.itemSize, (last + 1) * PAGE * b.itemSize);
                owner[page] = who; held[who][held[who].indexOf(last)] = page; sent(page);
            }
            slots[slot] = null; drawn();
        }
        function sow(cx, cz, slot) {
            const rng = mulberry32(cx * 73856093 ^ cz * 19349663 ^ (fi * 977 + 5));
            free(slot); let k = 0, room = 0;
            for (let i = 0; i < each; i++) {
                const x = (cx + rng()) * F.cell, z = (cz + rng()) * F.cell, rot = rng() * 6.283, tint = rng(), rank = rng(), size2 = rng(), keep = rng();
                let hh = 0;
                if (sample(x, z, Q)) {
                    const green = own ? Q.k ?? 1 : smoothstep(1.2, 1.6, Q.g / Math.max(0.001, Q.r));
                    if (keep < green) hh = F.h * (0.55 + 0.75 * size2) * (0.6 + 0.4 * green);
                }
                if (!hh) continue;
                if (!room) { k = owner.length * PAGE; held[slot].push(owner.length); owner.push(slot); room = PAGE; }
                A.pos.array.set([x, Q.h, z, hh], k * 4);
                A.form.array.set([rot, tint, rank, F.w * (0.75 + 0.5 * size2)], k * 4);
                A.col.array.set([Q.r, Q.g, Q.b], k * 3); A.nor.array.set([Q.nx, Q.nz], k * 2);
                k++; room--;
            }
            for (; room; room--, k++) A.pos.array.fill(0, k * 4, k * 4 + 4);
            for (const page of held[slot]) sent(page);
            drawn();
        }
        return { F, N, slots, sow, free, mesh, get blades() { return geo.instanceCount; }, get tris() { return geo.instanceCount * (F.bend ? 3 : 1); } };
    });
    let reachNow = wanted(), asked = reachNow, since = 0, fields = build(reachNow);
    function follow() {   // the slider moved: sown again once it rests
        const w = wanted(); if (w !== asked) { asked = w; since = performance.now(); }
        if (asked === reachNow || performance.now() - since < 300) return;
        for (const f of fields) { group.remove(f.mesh); f.mesh.geometry.dispose(); f.mesh.material.dispose(); }
        reachNow = asked; fields = build(reachNow);
    }
    scene.add(group);
    return {
        group, get stats() { return fields.map(f => ({ r: f.F.r, blades: f.blades, tris: f.tris })); },
        update(P) {   // P: the player, in the glade's own coordinates
            follow();
            const on = look.on('grass') && look.k > 0 && within(P, fields[1].F.r);
            group.visible = on; if (!on) return on;
            const t0 = performance.now();
            for (const f of fields) {
                const { F, N, slots } = f, x0 = Math.round(P.x / F.cell - N / 2), z0 = Math.round(P.z / F.cell - N / 2), mod = v => ((v % N) + N) % N;
                for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
                    const cx = x0 + i, cz = z0 + j, s = mod(cz) * N + mod(cx), k = cx * 4096 + cz;
                    const nx = Math.max(0, cx * F.cell - P.x, P.x - (cx + 1) * F.cell), nz = Math.max(0, cz * F.cell - P.z, P.z - (cz + 1) * F.cell);
                    if (nx * nx + nz * nz > F.r * F.r) { if (slots[s] !== null) f.free(s); continue; }   /* (the corners of the square are out of reach) */
                    if (slots[s] === k || (ready && !(ready(cx * F.cell, cz * F.cell) && ready((cx + 1) * F.cell, (cz + 1) * F.cell)))) continue;
                    if (performance.now() - t0 > 2) return on;   /* (the rest next frame) */
                    f.sow(cx, cz, s); slots[s] = k;
                }
            }
            return on;
        },
    };
}
