// Shared helpers: materials, rng, procedural textures, colliders, particles.
import { pickQuality } from './quality.js';
import * as THREE from 'three';

// ---------- noise ----------
function hash(ix, iz) {
    let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
}
const smooth = t => t * t * (3 - 2 * t);
function vnoise(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const u = smooth(x - ix), v = smooth(z - iz);
    const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z, oct = 5) {
    let s = 0, amp = 0.5, f = 1, norm = 0;
    for (let i = 0; i < oct; i++) { s += amp * vnoise(x * f, z * f); norm += amp; f *= 2; amp *= 0.5; }
    return s / norm;
}
export const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };


// On the low preset (phones) the flat-shaded surfaces are Lambert, not PBR: the same colours and facets for a fraction
// of the cost per pixel (2026-11-22: ~2400 of them in the glade and in Thaloria). PBR-only options are left out.
export const LITE = (() => { try { return !!pickQuality().lite; } catch { return false; } })();   // simple materials (Options › Graphics)
// the small decorations' density (flowers, grass tufts, ferns, lupins): 0 none … 1 full (quality.decor; an old saved true/false reads as 1/0)
export const DECOR = (() => { try { const d = pickQuality().decor; return d === true ? 1 : d === false ? 0 : Math.max(0, Math.min(1, +(d ?? 1))); } catch { return 1; } })();
export const NO_DECOR = DECOR <= 0;   // none at all
export const flat = (color, extra = {}) => {
    if (!LITE) return new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, ...extra });
    const { roughness, metalness, envMapIntensity, ...rest } = extra; void roughness; void metalness; void envMapIntensity;
    return new THREE.MeshLambertMaterial({ color, flatShading: true, ...rest });
};

/* A grass tuft / fern: a three-sided cone whose normals lean up, drawn smooth, so its side away from the sun reads as
   grass in shade, not a black spike (2026-12-18). */
export function tuftGeometry(r, h, y) {
    const g = new THREE.ConeGeometry(r, h, 3).translate(0, y, 0);
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) {
        const x = n.getX(i) * 0.35, ny = n.getY(i) * 0.35 + 0.65, z = n.getZ(i) * 0.35, l = Math.hypot(x, ny, z) || 1;
        n.setXYZ(i, x / l, ny / l, z / l);
    }
    return g;
}
export const tuftMaterial = () => flat(0xffffff, { flatShading: false });

/* A tuft of real blades (2026-12-28, in place of the cones, which read as spikes): a few thin blades bending outward from
   one root, `r` how far they spread, `h` how tall. Lit as the ground is, whichever side shows. */
export function bladeTuft(r = 0.16, h = 0.42, blades = 6) {
    const pos = [], nor = [], idx = [];
    for (let i = 0; i < blades; i++) {
        const a = i * 2.39996 + 0.4, ca = Math.cos(a), sa = Math.sin(a), k = 0.68 + ((i * 0.618) % 1) * 0.42, H = h * k, R = r * (0.65 + ((i * 0.37) % 1) * 0.7), w = 0.017 + h * 0.022, b = pos.length / 3;
        const put = (out, y, side) => { pos.push(ca * out - sa * side, y, sa * out + ca * side); nor.push(ca * 0.3, 0.954, sa * 0.3); };
        put(0.02, -0.05, -w); put(0.02, -0.05, w); put(R * 0.4, H * 0.62, -w * 0.72); put(R * 0.4, H * 0.62, w * 0.72); put(R, H, 0);
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    return g;
}
export function bladeMaterial() {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;'); };
    m.customProgramCacheKey = () => 'bladeTuft';
    return m;
}

export function mulberry32(seed) {
    return () => {
        seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function shadows(obj, cast = true, receive = true) {
    obj.traverse(o => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
    return obj;
}

// Radial gradient drawn on a canvas — glow sprites and scorch marks, no image files.
export function radialTexture(stops, size = 128) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [at, color] of stops) grad.addColorStop(at, color);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

// Give every face of a geometry its own shade — reads as stone blocks / planks.
export function faceShade(geo, colors, rng, groupSize = 2) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    const col = new THREE.Color();
    for (let f = 0; f < n / 3; f++) {
        if (f % groupSize === 0) col.set(colors[Math.floor(rng() * colors.length)]).multiplyScalar(0.88 + rng() * 0.24);
        for (let v = 0; v < 3; v++) arr.set([col.r, col.g, col.b], (f * 3 + v) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    g.computeVertexNormals();
    return g;
}

// Free the geometry of a tree of objects leaving the world for good (despawned wildlife…): the GPU buffers go with it
// (2026-12-06: flying the Aether Drift spawned and dropped animals by the dozen — their meshes piled up). Materials are
// left alone: they are shared, and freeing one would recompile its shader the next time it is drawn (a hitch).
export function disposeGeometries(o) { o?.traverse?.(c => { if (c.geometry && !c.isInstancedMesh) c.geometry.dispose(); if (c.isSkinnedMesh) c.skeleton?.dispose(); }); }   // (+ a skinned body's bone texture)

// ---------- colliders ----------
// Circle {x,z,r} or segment {ax,az,bx,bz,r}; kind 'wall' | 'hop'; vertical span [y0, y1].
export function overlap(c, x, z, r) {
    if (c.ax !== undefined) {
        const dx = c.bx - c.ax, dz = c.bz - c.az;
        const t = Math.max(0, Math.min(1, ((x - c.ax) * dx + (z - c.az) * dz) / (dx * dx + dz * dz)));
        const px = c.ax + dx * t, pz = c.az + dz * t;
        const ox = x - px, oz = z - pz, d2 = ox * ox + oz * oz, rr = c.r + r;
        return d2 < rr * rr ? hit(ox, oz, d2, rr) : null;
    }
    const ox = x - c.x, oz = z - c.z, d2 = ox * ox + oz * oz, rr = c.r + r;
    return d2 < rr * rr ? hit(ox, oz, d2, rr) : null;
}
/* (one result reused: callers read it at once — a fresh object per touch was ~15 MB/s of garbage; 2026-12-10) */
const HIT = { ox: 0, oz: 0, d: 0, rr: 0 };
function hit(ox, oz, d2, rr) { HIT.ox = ox; HIT.oz = oz; HIT.d = Math.sqrt(d2); HIT.rr = rr; return HIT; }
const spans = (c, y) => y >= c.y0 - 0.3 && y <= c.y1;

// A map's colliders by grid cell (2026-12-06: the East Road's creatures checked every one of its thousands of trees,
// every frame — a 38 ms tick). near(x, z, r) gives those that may touch a circle there; the grid is rebuilt when the
// list grows or shrinks (circles { x, z, r } and capsules { ax, az, bx, bz, r })
export function collGrid(list, cell = 8) {
    let n = -1, grid = null, q = 0;
    const build = () => {
        grid = new Map(); n = list.length;
        for (const c of list) {
            const r = c.r ?? 0.5, x0 = (c.ax !== undefined ? Math.min(c.ax, c.bx) : c.x) - r, x1 = (c.ax !== undefined ? Math.max(c.ax, c.bx) : c.x) + r,
                z0 = (c.ax !== undefined ? Math.min(c.az, c.bz) : c.z) - r, z1 = (c.ax !== undefined ? Math.max(c.az, c.bz) : c.z) + r;
            for (let i = Math.floor(x0 / cell); i <= Math.floor(x1 / cell); i++) for (let j = Math.floor(z0 / cell); j <= Math.floor(z1 / cell); j++) {
                const k = i * 73856093 ^ j * 19349663; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(c);
            }
        }
    };
    const out = [];
    return function near(x, z, r = 0) {
        if (list.length !== n) build();
        out.length = 0; q++;
        for (let i = Math.floor((x - r) / cell); i <= Math.floor((x + r) / cell); i++) for (let j = Math.floor((z - r) / cell); j <= Math.floor((z + r) / cell); j++) {
            const l = grid.get(i * 73856093 ^ j * 19349663); if (!l) continue;
            for (const c of l) if (c._gq !== q) { c._gq = q; out.push(c); }
        }
        return out;
    };
}

export function colliderAt(colliders, x, z, r, y) {
    for (let i = 0; i < colliders.length; i++) { const c = colliders[i]; if (spans(c, y) && overlap(c, x, z, r)) return c; }   /* (indexed: no iterator per call) */
    return null;
}

export function pushOut(colliders, pos, r) {
    for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (!spans(c, pos.y)) continue;
        const o = overlap(c, pos.x, pos.z, r);
        if (!o || o.d < 1e-6) continue;
        pos.x += (o.ox / o.d) * (o.rr - o.d);
        pos.z += (o.oz / o.d) * (o.rr - o.d);
    }
}

// ---------- particles ----------
// One draw call per system; per-particle size, colour and alpha; additive or normal blending.
export class Particles {
    constructor(max, { additive = true } = {}) {
        this.max = max;
        this.list = [];
        const geo = new THREE.BufferGeometry();
        this.pos = new Float32Array(max * 3);
        this.size = new Float32Array(max);
        this.color = new Float32Array(max * 4);
        geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
        geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
        geo.setAttribute('aColor', new THREE.BufferAttribute(this.color, 4));
        this.geo = geo;
        this.points = new THREE.Points(geo, new THREE.ShaderMaterial({
            transparent: true, depthWrite: false,
            blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
            uniforms: { uViewH: { value: innerHeight } },
            vertexShader: `attribute float aSize; attribute vec4 aColor; varying vec4 vColor; uniform float uViewH;
                void main(){ vColor = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = aSize * projectionMatrix[1][1] * uViewH * 0.5 / -mv.z;
                gl_Position = projectionMatrix * mv; }`,
            fragmentShader: `varying vec4 vColor;
                void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d);
                gl_FragColor = vec4(vColor.rgb, vColor.a * a); }`,
        }));
        this.points.frustumCulled = false;
        this.points.renderOrder = 5;
    }

    // p: {x,y,z, vx,vy,vz, life, size:[a,b], c0:[r,g,b,a], c1:[r,g,b,a], grav, drag}
    emit(p) {
        if (this.list.length >= this.max) this.list.shift();
        p.age = 0;
        this.list.push(p);
    }

    update(dt) {
        this.points.material.uniforms.uViewH.value = innerHeight;
        let n = 0;
        const L = this.list; let w = 0;   /* (the living kept in place: a new list every frame was garbage — 2026-12-10) */
        for (let r = 0; r < L.length; r++) { const p = L[r]; if ((p.age += dt) < p.life) L[w++] = p; }
        L.length = w;
        if (!w) { if (this._was !== 0) { this._was = 0; this.geo.setDrawRange(0, 0); } return; }   /* (nothing alive: nothing to send) */
        this._was = w;
        for (let r = 0; r < w; r++) {
            const p = L[r], k = p.age / p.life;
            p.vy -= (p.grav ?? 0) * dt;
            const drag = Math.exp(-(p.drag ?? 0) * dt);
            p.vx *= drag; p.vy *= drag; p.vz *= drag;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            this.pos[n * 3] = p.x; this.pos[n * 3 + 1] = p.y; this.pos[n * 3 + 2] = p.z;
            this.size[n] = p.size[0] + (p.size[1] - p.size[0]) * k;
            for (let i = 0; i < 4; i++) this.color[n * 4 + i] = p.c0[i] + (p.c1[i] - p.c0[i]) * k;
            n++;
        }
        this.geo.setDrawRange(0, n);
        const at = this.geo.attributes; at.position.needsUpdate = true; at.aSize.needsUpdate = true; at.aColor.needsUpdate = true;
    }
}
