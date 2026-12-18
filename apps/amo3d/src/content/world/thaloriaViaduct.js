// The Citadel's viaduct (0.69, the user's picture of Thaloria: the castle reached by viaducts): the road from the West
// Gate to the Citadel's terrace runs on a causeway of arcaded masonry — its flanks cut steep and faced in stone, blind
// arches between buttresses where it stands high, a parapet on each side.
import * as THREE from 'three';
import { flat } from '../../engine/lib.js';
import { RIDGE } from './thaloriaGorge.js';

const DECK = 7, FACE = 7.6, SLOPE = 30, BATTER = 3.5, START = 14, END_CUT = 22;   /* (the road's half-width; the masonry's face; the cut flank's fall, m per m; skip the gate's first and the terrace's last metres) */
const acc = (() => { let L = 0; return RIDGE.map((p, i) => (L += i ? Math.hypot(p[0] - RIDGE[i - 1][0], p[1] - RIDGE[i - 1][1]) : 0)); })();
const LEN = acc[acc.length - 1];
const box = [Math.min(...RIDGE.map(p => p[0])) - 40, Math.min(...RIDGE.map(p => p[1])) - 40, Math.max(...RIDGE.map(p => p[0])) + 40, Math.max(...RIDGE.map(p => p[1])) + 40];
function near(x, z) {   // → { d, i, t, s } the distance to the road's line, its segment, and the distance along it
    let best = null;
    for (let i = 0; i < RIDGE.length - 1; i++) {
        const [ax, az] = RIDGE[i], [bx, bz] = RIDGE[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        const d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (!best || d < best.d) best = { d, i, t, s: acc[i] + (acc[i + 1] - acc[i]) * t };
    }
    return best;
}
let deck = null;   /* the road's own height at each point of its line (the land as it stands before the cut) */
const deckAt = (H, i, t) => { deck ??= RIDGE.map(([x, z]) => H(x, z)); return deck[i] + (deck[i + 1] - deck[i]) * t; };
const inStretch = s => s > START && s < LEN - END_CUT;

// The flanks, cut steep beside the road (eldoria.js worldHeights: last, after the places and the roads)
export function viaductCut(h, x, z, H, roadD) {
    if (x < box[0] || x > box[2] || z < box[1] || z > box[3]) return h;
    const n = near(x, z); if (!n || n.d < FACE - 0.2 || n.d > 60 || !inStretch(n.s) || roadD(x, z) < 6) return h;
    const ease = Math.min(1, (n.s - START) / 12, (LEN - END_CUT - n.s) / 12);   /* (the ends ease into the land) */
    const [ax, az] = RIDGE[n.i], [bx, bz] = RIDGE[n.i + 1], L = Math.hypot(bx - ax, bz - az) || 1, px = ax + (bx - ax) * n.t, pz = az + (bz - az) * n.t;
    const ox = (x - px) / (n.d || 1), oz = (z - pz) / (n.d || 1), floor = Math.min(h, H(px + ox * 55, pz + oz * 55));   /* (down to the land beside the ridge, never below it) */
    const cut = Math.max(floor, Math.min(h, deckAt(H, n.i, n.t) - 0.4 - (n.d - FACE + 0.2) * SLOPE));
    const w = ease * (1 - Math.min(1, Math.max(0, (n.d - 35) / 25)));
    return h + (cut - h) * w;
}

// The masonry: the faces with their buttresses and blind arches, the parapets (colliders), the deck's kerbs
export function buildViaduct(H, addWall) {
    const g = new THREE.Group(), v = [], c = [];
    const STONE = new THREE.Color('#9a8f7e'), CAP = new THREE.Color('#b0a692'), DARK = new THREE.Color('#3a332c'), BUT = new THREE.Color('#8a7f6e');
    const quad = (a, b, cc, d, col) => { v.push(...a, ...b, ...cc, ...a, ...cc, ...d); for (let k = 0; k < 6; k++) c.push(col.r, col.g, col.b); };
    const box3 = (x, y, z, w, h, d, ry, col) => { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(); b.rotateY(ry); b.translate(x, y + h / 2, z); const p = b.attributes.position.array; for (let i = 0; i < p.length; i += 3) { v.push(p[i], p[i + 1], p[i + 2]); c.push(col.r, col.g, col.b); } };
    // points every 3.5 m along the line
    const pts = []; for (let s = START; s <= LEN - END_CUT; s += 3.5) {
        let i = 0; while (i < RIDGE.length - 2 && acc[i + 1] < s) i++;
        const t = (s - acc[i]) / (acc[i + 1] - acc[i] || 1), [ax, az] = RIDGE[i], [bx, bz] = RIDGE[i + 1], x = ax + (bx - ax) * t, z = az + (bz - az) * t, a = Math.atan2(bz - az, bx - ax);
        pts.push({ x, z, a, y: deckAt(H, i, t), s });
    }
    for (const sd of [1, -1]) {
        const at = (p, d) => [p.x - Math.sin(p.a) * d * sd, p.z + Math.cos(p.a) * d * sd];
        const foot = p => { const [x, z] = at(p, FACE + BATTER + 1); return Math.min(H(x, z), p.y) - 0.6; };   /* (where the cut meets the land) */
        for (let k = 0; k < pts.length - 1; k++) {
            const A = pts[k], B = pts[k + 1], [ax, az] = at(A, FACE), [bx, bz] = at(B, FACE), fa = foot(A), fb = foot(B), ta = A.y + 0.15, tb = B.y + 0.15;
            const f = sd > 0 ? (p, q, r, t2, col) => quad(p, q, r, t2, col) : (p, q, r, t2, col) => quad(p, t2, r, q, col);
            const [axb, azb] = at(A, FACE + BATTER), [bxb, bzb] = at(B, FACE + BATTER), ka = ta - Math.min(4, (ta - fa) * 0.4), kb = tb - Math.min(4, (tb - fb) * 0.4);
            f([ax, ka, az], [bx, kb, bz], [bx, tb, bz], [ax, ta, az], STONE);   /* the face: upright under the parapet (the arches)… */
            f([axb, fa, azb], [bxb, fb, bzb], [bx, kb, bz], [ax, ka, az], BUT);   /* …then battered out to its foot */
            const tall = Math.min(ta - fa, tb - fb);
            if (k % 2 === 0) {   /* a buttress every 7 m, and where it stands tall, a blind arch in the bay beside it */
                const [cx, cz] = at(A, FACE + 0.3), ka2 = ta - Math.min(4, (ta - fa) * 0.4); box3(cx, ka2 - 0.5, cz, 1.3, ta - ka2 + 0.2, 0.6, -A.a, BUT);   /* (a pier between the arches) */
                if (tall > 3.2 && k + 2 < pts.length) {
                    const C = pts[k + 2], [x1, z1] = at(A, FACE + 0.03), [x2, z2] = at(C, FACE + 0.03), fy = Math.max(ta - Math.min(4, (ta - fa) * 0.4), C.y + 0.15 - Math.min(4, (C.y + 0.15 - foot(C)) * 0.4)), top = Math.min(ta, C.y + 0.15) - 0.9, spring = top - Math.min(1.6, (top - fy) * 0.5);
                    const N = 7, L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L, m0 = 1.0, m1 = L - 1.0;   /* the arch's opening between the buttresses, a dark recess */
                    const P2 = (u, y) => [x1 + ux * u, y, z1 + uz * u];
                    let prev = null;
                    for (let j = 0; j <= N; j++) { const u = m0 + (m1 - m0) * j / N, y = spring + Math.sin(Math.PI * j / N) * (top - spring); const cur = [P2(u, fy + 0.2), P2(u, y)]; if (prev) f(prev[0], cur[0], cur[1], prev[1], DARK); prev = cur; }
                }
            }
        }
        // the parapet: a low wall on the face, its collider
        for (let k = 0; k < pts.length - 1; k++) {
            const A = pts[k], B = pts[k + 1], [ax, az] = at(A, FACE - 0.3), [bx, bz] = at(B, FACE - 0.3), L = Math.hypot(bx - ax, bz - az);
            box3((ax + bx) / 2, (A.y + B.y) / 2 - 0.1, (az + bz) / 2, L + 0.15, 1.05, 0.6, -Math.atan2(bz - az, bx - ax), CAP);
            addWall?.({ ax, az, bx, bz, r: 0.35, kind: 'wall', y0: Math.min(A.y, B.y) - 3, y1: Math.max(A.y, B.y) + 1, top: Math.max(A.y, B.y) + 1 });
        }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, flat(0xffffff, { vertexColors: true, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; g.add(m);
    return g;
}
