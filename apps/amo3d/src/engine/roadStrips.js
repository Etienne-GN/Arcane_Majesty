// Road strips (2026-12-13, the user: "make the roads look better — big squary semi-transparent blocks, I want roads
// defined"). The roads were only painted into the ground's vertex colours, a point every 2.7 m: soft brown blotches with
// no edge. Near you (the 3×3 tiles at full detail) each road is now a strip of its own laid on the ground mesh:
//   the bed — packed earth with faint wheel ruts, or cobbles near the towns — its edge wavering a little,
//   and a verge each side fading from trodden earth into the ground's own colour (softened the same day: "an in-between").
// It lies on the tile's triangles exactly (the same grid and diagonal as stream.js tileGeometryGen), lifted a few
// centimetres, depth-offset toward the camera. Farther tiles keep the painted colour (it reads fine from afar).
import * as THREE from 'three';
import { flat, mulberry32 } from './lib.js';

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
export function createRoadStrips({ curves, TILE, half, styleAt, skip, colourAt, hw = 2.7 }) {
    const mats = {
        dirt: flat(0xffffff, { vertexColors: true, map: dirtTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }),
        cobble: flat(0xffffff, { vertexColors: true, map: cobbleTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }),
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
    const byTile = new Map();
    roads.forEach((pts, ri) => pts.forEach(([x, z], pi) => {
        if (pi === pts.length - 1) return;
        const k = Math.floor((x + half) / TILE) * 8192 + Math.floor((z + half) / TILE);
        (byTile.get(k) ?? byTile.set(k, []).get(k)).push(ri, pi);
    }));

    const ground = new THREE.Color(), bed = new THREE.Color(), lip = new THREE.Color();
    // build(tx, tz, sample): sample(x, z, outColour) → the ground mesh's height there (and its colour) — any tile's, the
    // land's own past the built ones (a strip crosses into the next tile to meet its own there)
    function build(tx, tz, sample) {
        const list = byTile.get(tx * 8192 + tz); if (!list) return [];
        const out = { dirt: { p: [], c: [], uv: [], i: [] }, cobble: { p: [], c: [], uv: [], i: [] } };
        let prev = null;   // the last section laid: { ri, pi, buf, base }
        const section = (ri, pi) => {
            const pts = roads[ri], [x, z, s] = pts[pi], a = pts[Math.max(0, pi - 1)], b = pts[Math.min(pts.length - 1, pi + 1)];
            let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
            const nx = -dz, nz = dx;
            const h0 = sample(x, z, ground); if (h0 == null || skip(x, z, h0)) return null;
            return { x, z, s, nx, nz, style: styleAt(x, z) };
        };
        const lay = (sec, buf) => {   // its four vertices: verge, bed edge, bed edge, verge
            const base = buf.p.length / 3, V = sec.style === 'cobble' ? V_COBBLE : V_DIRT;
            sample(sec.x, sec.z, ground); colourAt(sec.x, sec.z, ground, bed);   // the bed's colour from the ground at its middle
            const wl = hw + 0.35 * Math.sin(sec.s * 0.11) + 0.2 * Math.sin(sec.s * 0.37 + 1), wr = hw + 0.35 * Math.sin(sec.s * 0.13 + 2) + 0.2 * Math.sin(sec.s * 0.29);   /* (the edge wavers a little: no ruler line) */
            for (const [o, u, edge] of [[-(wl + VERGE), -0.12, 2], [-wl, 0, 1], [wr, 1, 1], [wr + VERGE, 1.12, 2]]) {
                const x = sec.x + sec.nx * o, z = sec.z + sec.nz * o, h = sample(x, z, ground) ?? 0;
                if (edge === 2) { buf.c.push(ground.r, ground.g, ground.b); buf.p.push(x, h + 0.02, z); }
                else { lip.copy(bed).lerp(ground, 0.12); buf.c.push(lip.r, lip.g, lip.b); buf.p.push(x, h + 0.05, z); }
                buf.uv.push(u, sec.s * V);
            }
            return base;
        };
        for (let e = 0; e < list.length; e += 2) {
            const ri = list[e], pi = list[e + 1];
            const A = prev && prev.ri === ri && prev.pi === pi ? prev : (() => { const s = section(ri, pi); if (!s) return null; const buf = out[s.style]; return { ri, pi, buf, base: lay(s, buf), style: s.style }; })();
            prev = null;
            if (!A) continue;
            const s2 = section(ri, pi + 1); if (!s2) continue;
            if (s2.style !== A.style) s2.style = A.style;   // (a run keeps its style to its end: no gap where it changes)
            const buf = A.buf, b2 = lay(s2, buf), b1 = A.base;
            for (let q = 0; q < 3; q++) buf.i.push(b1 + q, b1 + q + 1, b2 + q, b1 + q + 1, b2 + q + 1, b2 + q);   /* (facing up: the sections run from the right side to the left) */
            prev = { ri, pi: pi + 1, buf, base: b2, style: A.style };
        }
        const meshes = [];
        for (const k of ['dirt', 'cobble']) {
            const b = out[k]; if (!b.i.length) continue;
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
            g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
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
