// Rocks (2026-12-26, the user: "the shapes of the rocks is way too basic"): a stone is a ball cut by random planes, as a
// real one breaks — big flat faces, worn edges, a level seat in the ground — with moss where it faces the sky and a darker
// foot. Big ones have smaller stones broken off round their base. Everything merges into one mesh with vertex colours.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, smoothstep, LITE } from '../engine/lib.js';

const d = new THREE.Vector3(), col = new THREE.Color(), tint = new THREE.Color();

// One stone about 1 m in radius × s, its middle at the origin. tone: its colour; moss: 0 none … 1 thick.
export function rockGeometry(rng, { s = 1, tone = '#7f7a72', moss = 0.4, mossTone = '#56663a', squash = 0.92, detail = 2, cuts = 8 } = {}) {
    const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position;   /* (no index: each face has its own corners) */
    const planes = [];
    for (let i = 0; i < cuts; i++) {   // the breaks: evenly round the stone, each at its own depth
        const y = 1 - 1.35 * (i + 0.5) / cuts, a = i * 2.39996 + rng() * 1.6, r = Math.sqrt(1 - y * y);
        planes.push([new THREE.Vector3(Math.cos(a) * r, y + (rng() - 0.5) * 0.35, Math.sin(a) * r).normalize(), 0.5 + rng() * 0.45]);
    }
    planes.push([new THREE.Vector3((rng() - 0.5) * 1.3, 1, (rng() - 0.5) * 1.3).normalize(), 0.55 + rng() * 0.3]);   // a slanting top
    const sx = 1.05 + rng() * 0.35, sz = 0.85 + rng() * 0.3, sy = squash * (0.85 + rng() * 0.4), off = rng() * 90;
    for (let i = 0; i < p.count; i++) {
        d.fromBufferAttribute(p, i).normalize();
        const low = d.y;
        if (low < 0) { const h = Math.hypot(d.x, d.z) || 1, k = Math.min(1, h * 1.3) / h; d.set(d.x * k, 0, d.z * k); }   /* (below its middle its sides go straight down into the soil) */
        let r = 1.12;
        for (const [n, k] of planes) { const c = d.dot(n); if (c > 0.05) r = Math.min(r, k / c); }
        r *= 1 + (fbm(d.x * 2.3 + off, d.z * 2.3 + d.y * 3.1, 2) - 0.5) * 0.16;   // worn, not machined
        p.setXYZ(i, d.x * r * s * sx, (low < 0 ? Math.max(-0.5, low * 1.1) : d.y * r) * s * sy, d.z * r * s * sz);
    }
    g.rotateY(rng() * 6.283);
    g.deleteAttribute('uv'); g.computeVertexNormals();
    const n = g.attributes.normal, C = new Float32Array(p.count * 3), base = new THREE.Color(tone).multiplyScalar(0.88 + rng() * 0.24);
    tint.set(mossTone);
    for (let f = 0; f < p.count; f += 3) {
        const y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / (3 * s * sy), x = p.getX(f) / s, z = p.getZ(f) / s;
        col.copy(base).multiplyScalar((0.93 + rng() * 0.14) * (0.72 + 0.28 * smoothstep(-0.4, 0.25, y)));
        const m = moss * smoothstep(0.55, 0.95, n.getY(f)) * smoothstep(0.3, 0.6, fbm(x * 1.7 + off, z * 1.7, 2) + moss * 0.25);
        col.lerp(tint, m);
        for (let v = 0; v < 3; v++) C.set([col.r, col.g, col.b], (f + v) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return g;
}

// What blocks you (2026-12-26, the user: "rocks and collisions?" — every rock kept a plain circle whatever its shape): the
// outline of what stands more than `lip` out of the ground, as a capsule along its longer side, up to its real top.
// each(fn) hands over the points; null when nothing stands out.
const px = [], pz = [];
export function fitCollider(each, heightAt, lip = 0.25) {
    let top = -Infinity, low = Infinity; px.length = pz.length = 0;
    each((x, y, z) => { const g = heightAt(x, z); if (y < g + lip) return; px.push(x); pz.push(z); top = Math.max(top, y); low = Math.min(low, g); });
    if (px.length < 4) return null;
    let best = null;
    for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI, c = Math.cos(a), s = Math.sin(a); let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
        for (let k = 0; k < px.length; k++) { const u = px[k] * c + pz[k] * s, v = pz[k] * c - px[k] * s; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
        if (!best || (u1 - u0) * (v1 - v0) < best.area) best = { area: (u1 - u0) * (v1 - v0), c, s, u0, u1, v0, v1 };
    }
    let { c, s, u0, u1, v0, v1 } = best, A = (u1 - u0) / 2, B = (v1 - v0) / 2, um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
    const x = um * c - vm * s, z = um * s + vm * c; if (B > A) { [A, B] = [B, A]; [c, s] = [-s, c]; }
    if (B < 0.08) return null;   /* (only a tip out of the grass) */
    const out = { r: B, y0: low - 0.5, y1: top, high: top - low }, h = A - B;
    return h < 0.06 ? { ...out, x, z, r: (A + B) / 2 } : { ...out, ax: x - c * h, az: z - s * h, bx: x + c * h, bz: z + s * h };
}
const pointsOf = g => fn => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) fn(p.getX(i), p.getY(i), p.getZ(i)); };

// A rock set on the ground at (x, z): sunk to the lowest ground under it, so no side hangs in the air. add(collider): told of
// each of its stones that stands high enough to stop you (the first: the rock itself, `main`).
export function placeRock(out, rng, heightAt, x, z, s, opt = {}, add = null) {
    const seat = (x2, z2, r) => Math.min(heightAt(x2, z2), heightAt(x2 + r, z2), heightAt(x2 - r, z2), heightAt(x2, z2 + r), heightAt(x2, z2 - r));
    const put = (x2, z2, s2, detail, main = false) => { const g = rockGeometry(rng, { ...opt, s: s2, detail }).translate(x2, seat(x2, z2, s2 * 0.6) + s2 * 0.16, z2); out.push(g); const c = add && fitCollider(pointsOf(g), heightAt); if (c && c.high > 0.35) add(c, main); };
    put(x, z, s, s > 0.55 && !LITE ? 2 : 1, true);
    if (s > 0.65) for (let k = 0, a = rng() * 6.283, m = 1 + Math.floor(rng() * 2.6); k < m; k++, a += 1.6 + rng() * 2) {
        const r = s * (0.24 + rng() * 0.2);
        put(x + Math.cos(a) * s * 0.92, z + Math.sin(a) * s * 0.92, r, 1);
    }
}
export const mergeRocks = list => mergeGeometries(list);
