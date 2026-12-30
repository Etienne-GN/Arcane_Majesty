// Road strips (2026-12-13, the user: "make the roads look better — big squary semi-transparent blocks, I want roads
// defined"). The roads were only painted into the ground's vertex colours, a point every 2.7 m: soft brown blotches with
// no edge. Near you (the 3×3 tiles at full detail) each road is now a strip of its own laid on the ground mesh:
//   the bed — packed earth with faint wheel ruts, or cobbles near the towns — its edge wavering a little,
//   and grass each side, the two broken into each other pixel by pixel (pathLook.js; it was a blur a metre wide).
// It lies on the tile's triangles exactly (the same grid and diagonal as stream.js tileGeometryGen), lifted a few
// centimetres, depth-offset toward the camera. Farther tiles keep the painted colour (it reads fine from afar).
import * as THREE from 'three';
import { flat, mulberry32 } from './lib.js';
import { stripLook } from './pathLook.js';

const STEP = 2;            // a cross-section every 2 m along the road
const VERGE = 1.3;         // the verge's width each side (2026-12-13, the user: "a bit too much — an in-between": wider, softer)
const V_DIRT = 1 / 8, V_COBBLE = 1 / 2.4;   // texture repeats along: the earth every 8 m, the cobbles every 2.4 m (8 rows: 0.3 m each)

function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}
// Light detail on white (the vertex colour gives the hue): the edge columns white, a darker lip just inside them
function dirtTex() {
    return canvasTex(64, 256, (g, w, h) => {
        const r = mulberry32(17);
        g.fillStyle = '#ececec'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) { const v = 222 + Math.floor(r() * 33); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
        for (const u of [0.3, 0.7]) {   // the ruts: worn darker, a little wavy
            for (let y = 0; y < h; y++) { const x = u * w + Math.sin(y * 0.07) * 1.5, v = 214 + Math.floor(r() * 12); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x - 3, y, 6, 1); }
        }
        for (let i = 0; i < 40; i++) { const v = 190 + Math.floor(r() * 30); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(4 + r() * (w - 8), r() * h, 0.8 + r() * 1.4, 0, 7); g.fill(); }   // pebbles
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h);
    });
}
function cobbleTex() {
    return canvasTex(64, 64, (g, w, h) => {
        const r = mulberry32(29);
        g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, w, h);   // the joints
        for (let row = 0; row < 8; row++) {   // setts ~0.45 × 0.3 m (the strip is ~5.4 m across, 1.6 m a repeat)
            const y = row * (h / 8), off = row & 1 ? 3.5 : 0;
            for (let x = -off; x < w; x += 7) {
                const v = 222 + Math.floor(r() * 33), sw = 5.6 + r() * 1;
                g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.roundRect(x + 0.8, y + 0.8, sw, h / 8 - 1.6, 2); g.fill();
            }
        }
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h);
    });
}

// curves: [[x, z]…] per road (already smooth); styleAt(x, z) → 'cobble' | 'dirt'; skip(x, z, h) → true where no strip
// (inside a place, on water); colourAt(x, z, ground, out) → the bed's colour for that ground.
// plainAt(x, z) → 0…1: how far its ruts and stones have faded there (it meets a place's own path, which has none)
export function createRoadStrips({ curves, TILE, half, styleAt, skip, colourAt, plainAt = () => 0, hw = 2.7, narrow = false })   /* (narrow: a footpath — its soft edge close, its wavering small) */ {
    const mats = {
        dirt: stripLook(flat(0xffffff, { vertexColors: true, map: dirtTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), false),
        cobble: stripLook(flat(0xffffff, { vertexColors: true, map: cobbleTex(), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 }), true),
    };
    // the roads as points every ≤ 2 m with their distance along; and by tile, the runs of points in it
    const roads = curves.map(c => {
        const pts = [];
        let s = 0;
        for (let i = 0; i < c.length - 1; i++) {
            const [ax, az] = c[i], [bx, bz] = c[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / STEP));
            for (let k = 0; k < n; k++) pts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n, s + L * k / n]);
            s += L;
        }
        const e = c[c.length - 1]; pts.push([e[0], e[1], s]);
        return pts;
    });
    // near another road (within 14 m): there a strip stays narrow, or its grass would cover the other's earth
    const cells = new Map(), ck = (x, z) => Math.floor(x / 14) * 65536 + Math.floor(z / 14);
    roads.forEach((pts, ri) => pts.forEach(([x, z]) => { const k = ck(x, z); let s = cells.get(k); if (!s) cells.set(k, s = []); s.push(ri, x, z); }));
    const crossing = (ri, x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const s = cells.get(ck(x + i * 14, z + j * 14)); if (s) for (let q = 0; q < s.length; q += 3) if (s[q] !== ri && Math.hypot(s[q + 1] - x, s[q + 2] - z) < 14) return true; } return false; };
    const byTile = new Map();
    roads.forEach((pts, ri) => pts.forEach(([x, z], pi) => {
        if (pi === pts.length - 1) return;
        const k = Math.floor((x + half) / TILE) * 8192 + Math.floor((z + half) / TILE);
        (byTile.get(k) ?? byTile.set(k, []).get(k)).push(ri, pi);
    }));

    // how paved each point is: 0 earth, 1 cobbles, and in between over the last 9 m of cobbles before the earth begins
    const paves = [], FADE = 9;
    function paveOf(ri) {
        if (paves[ri]) return paves[ri];
        const pts = roads[ri], on = pts.map(([x, z]) => styleAt(x, z) === 'cobble'), P = new Float32Array(pts.length); let from = -1e9;
        for (let i = 0; i < pts.length; i++) { if (!on[i]) { from = pts[i][2]; continue; } P[i] = Math.min(1, (pts[i][2] - from) / FADE); }
        from = 1e9; for (let i = pts.length - 1; i >= 0; i--) { if (!on[i]) { from = pts[i][2]; continue; } P[i] = Math.min(P[i], (from - pts[i][2]) / FADE); }
        return (paves[ri] = P);
    }
    const ground = new THREE.Color(), bed = new THREE.Color(), gl = new THREE.Color(), gr = new THREE.Color(), near = new THREE.Color();
    // build(tx, tz, sample): sample(x, z, outColour) → the ground mesh's height there (and its colour) — any tile's, the
    // land's own past the built ones (a strip crosses into the next tile to meet its own there)
    function build(tx, tz, sample) {
        const list = byTile.get(tx * 8192 + tz); if (!list) return [];
        const out = { dirt: { p: [], c: [], b: [], x: [], uv: [], i: [] }, cobble: { p: [], c: [], b: [], x: [], uv: [], i: [] } };
        const section = (ri, pi) => {
            const pts = roads[ri], [x, z, s] = pts[pi], a = pts[Math.max(0, pi - 1)], b = pts[Math.min(pts.length - 1, pi + 1)];
            let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
            const nx = -dz, nz = dx;
            const h0 = sample(x, z, ground); if (h0 == null || skip(x, z, h0)) return null;
            return { x, z, s, nx, nz, ri, pave: paveOf(ri)[pi] };
        };
        const lay = (sec, style) => {   // its six vertices: the tile's own ground, the grass, bed edge, bed edge, the grass, the ground
            const buf = out[style], base = buf.p.length / 3, V = style === 'cobble' ? V_COBBLE : V_DIRT, lift = style === 'cobble' && sec.pave < 1 ? 0.015 : 0;
            sample(sec.x, sec.z, ground); colourAt(sec.x, sec.z, ground, bed, style);   // the bed's colour from the ground at its middle
            const wv = narrow ? 0.45 : 1, wl = hw + wv * (0.35 * Math.sin(sec.s * 0.11) + 0.2 * Math.sin(sec.s * 0.37 + 1)), wr = hw + wv * (0.35 * Math.sin(sec.s * 0.13 + 2) + 0.2 * Math.sin(sec.s * 0.29));   /* (the edge wavers a little: no ruler line) */
            /* the grass beside it, taken 9 m out: nearer, the ground is painted with the road's earth (a point every 2.7 m), a wide
               blur that the strip's outer bands cover */
            const wide = !narrow && !crossing(sec.ri, sec.x, sec.z), side = (c, o) => { if (!wide || sample(sec.x + sec.nx * o, sec.z + sec.nz * o, c) == null) sample(sec.x + sec.nx * Math.sign(o) * (hw + VERGE), sec.z + sec.nz * Math.sign(o) * (hw + VERGE), c); };
            side(gl, -9.2); side(gr, 9.2);
            /* (in a narrow pass 9 m out is the rock wall: the greener ground at the road's own side, then) */
            if (wide) for (const [c, o] of [[gl, -4.4], [gr, 4.4]]) if (sample(sec.x + sec.nx * o, sec.z + sec.nz * o, near) != null && near.g / Math.max(near.r, 0.001) > 1.08 * c.g / Math.max(c.r, 0.001)) c.copy(near);
            const plain = plainAt(sec.x, sec.z);
            const e1 = wide ? 1.7 : 0.7, e2 = wide ? 3.8 : VERGE;
            for (const [o, u, edge] of [[-(wl + e2), -0.12, 2], [-(wl + e1), -0.06, 1], [-wl, 0, 0], [wr, 1, 0], [wr + e1, 1.06, 1], [wr + e2, 1.12, 2]]) {
                const x = sec.x + sec.nx * o, z = sec.z + sec.nz * o, h = sample(x, z, ground) ?? 0, c = edge === 2 ? ground : o < 0 ? gl : gr;
                buf.c.push(c.r, c.g, c.b); buf.b.push(bed.r, bed.g, bed.b, wide ? 0 : 1); buf.x.push(o < 0 ? -hw - (-o - wl) : hw + (o - wr), hw, style === 'cobble' ? sec.pave : 1 - plain);
                buf.p.push(x, h + (edge === 2 ? 0.02 : 0.05) + lift, z); buf.uv.push(u, sec.s * V);
            }
            return base;
        };
        /* a stretch is earth, or cobbles, or — where one gives way to the other — both: the stones thin out over the earth (pathLook.js) */
        let last = null;   // the section the next stretch starts from: { ri, pi, sec, base: { dirt, cobble } }
        for (let e = 0; e < list.length; e += 2) {
            const ri = list[e], pi = list[e + 1];
            const A = last && last.ri === ri && last.pi === pi ? last : (() => { const sec = section(ri, pi); return sec && { ri, pi, sec, base: {} }; })();
            last = null;
            if (!A) continue;
            const sec = section(ri, pi + 1); if (!sec) continue;
            const B = { ri, pi: pi + 1, sec, base: {} };
            for (const k of ['dirt', 'cobble']) {
                if (k === 'dirt' ? A.sec.pave >= 1 && sec.pave >= 1 : A.sec.pave <= 0 && sec.pave <= 0) continue;
                const b1 = A.base[k] ?? lay(A.sec, k), b2 = B.base[k] = lay(sec, k), buf = out[k];
                for (let q = 0; q < 5; q++) buf.i.push(b1 + q, b1 + q + 1, b2 + q, b1 + q + 1, b2 + q + 1, b2 + q);   /* (facing up: the sections run from the right side to the left) */
            }
            last = B;
        }
        const meshes = [];
        for (const k of ['dirt', 'cobble']) {
            const b = out[k]; if (!b.i.length) continue;
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
            g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
            g.setAttribute('aBed', new THREE.Float32BufferAttribute(b.b, 4));
            g.setAttribute('aX', new THREE.Float32BufferAttribute(b.x, 3));
            g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
            g.setIndex(b.i); g.computeVertexNormals(); g.computeBoundingSphere();
            const m = new THREE.Mesh(g, mats[k]); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.dynamic = true;
            meshes.push(m);
        }
        return meshes;
    }
    return { build };
}

// The height (and colour) of a tile's ground mesh at (x, z): its grid's triangles (a, c, b) and (b, c, d), the
// diagonal from (i + 1, j) to (i, j + 1) — as tileGeometryGen lays them. null outside the tile.
export function tileSampler(geo, x0, z0, seg, step) {
    const pos = geo.attributes.position.array, col = geo.attributes.color.array, n = seg + 1;
    return (x, z, out) => {
        const fu = (x - x0) / step, fv = (z - z0) / step;
        if (fu < 0 || fv < 0 || fu > seg || fv > seg) return null;
        const i = Math.min(seg - 1, Math.floor(fu)), j = Math.min(seg - 1, Math.floor(fv)), u = fu - i, v = fv - j;
        const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
        let w;   // [vertex, weight] ×3
        if (u + v <= 1) w = [[a, 1 - u - v], [b, u], [c, v]];
        else w = [[d, u + v - 1], [c, 1 - u], [b, 1 - v]];
        let h = 0, r = 0, g = 0, bl = 0;
        for (const [k, f] of w) { h += pos[k * 3 + 1] * f; r += col[k * 3] * f; g += col[k * 3 + 1] * f; bl += col[k * 3 + 2] * f; }
        out?.setRGB(r, g, bl);
        return h;
    };
}
