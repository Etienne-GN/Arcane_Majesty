// The high road to Thaloria (2026-12-28, the user: "yes we need a new road to Thaloria"; plan agreed the same day): from
// the river road south of the bluff, over the Silverrun by a stone bridge, up through a cleft between dark crags — the
// Citadel hidden all the way — out on the bluff's crown, where the whole view opens at once (the cover's: the Citadel,
// its fall, the city, the river, the mountains), then down a ledge on the river's side and back along the cliff's foot
// to a second bridge and the Lower Town. Pure land (no three.js): read by eldoria.js after the river's channel.
import { fbm } from '../../engine/lib.js';
import { BLUFF } from './thaloriaGorge.js';

export const HIGH_ROAD = [[1583, -1168], [1548, -1186], [1520, -1196], [1500, -1196], [1400, -1196], [1340, -1215], [1290, -1265], [1288, -1325], [1330, -1372], [1395, -1400], [1428, -1445], [1425, -1495], [1402, -1522],
    [1350, -1512], [1290, -1502], [1225, -1496], [1165, -1502], [1148, -1520], [1168, -1537], [1215, -1539], [1280, -1539], [1325, -1537], [1345, -1540], [1352, -1549], [1352, -1560], [1352, -1632], [1352, -1645], [1356, -1658], [1370, -1666], [1395, -1666]];
export const VIEW = { x: 1402, z: -1522, h: BLUFF.top + 0.5, r: 13 };   // the top: where the view opens
export const ROCKFALL = { x: 1557, z: -1345 };   // on the river road, until the view has been seen

const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const LINE = (() => {   // the road's own smooth curve (eldoria.js curve()), with its length along it
    const p = HIGH_ROAD, out = []; let s = 0;
    for (let i = 0; i < p.length - 1; i++) {
        const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)], n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 8));
        for (let k = 0; k < n; k++) { const t = k / n, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t); out.push([f(0), f(1)]); }
    }
    out.push(p[p.length - 1]);
    return out.map((q, i) => { if (i) s += Math.hypot(q[0] - out[i - 1][0], q[1] - out[i - 1][1]); return [q[0], q[1], s]; });
})();
const along = (x, z) => { let b = LINE[0], d = Infinity; for (const q of LINE) { const e = Math.hypot(q[0] - x, q[1] - z); if (e < d) { d = e; b = q; } } return b[2]; };
const B1 = along(1408, -1196), TOP = along(VIEW.x, VIEW.z), B2 = along(1352, -1549), B3 = along(1352, -1642), B4 = along(1366, -1665);
// its two bridges, landing to landing: straight, on level ground at both ends (never where the water happens to begin)
export const HIGH_BRIDGES = [{ a: [1510, -1196], b: [1407, -1196] }, { a: [1352, -1549], b: [1352, -1643] }];
const UP0 = B1 + 14, UP1 = TOP - 26, DN0 = TOP + 16, DN1 = B2 - 24, H0 = 7.5, H1 = 6, H2 = 3.2, H3 = 2.2;
const HAIR = along(1148, -1520);   // the hairpin: the upper leg before it, the ledge after
export const bedAt = s => s <= UP0 ? H0 : s < UP1 ? H0 + (VIEW.h - H0) * (s - UP0) / (UP1 - UP0) : s <= DN0 ? VIEW.h : s < DN1 ? VIEW.h + (H1 - VIEW.h) * (s - DN0) / (DN1 - DN0) : s < B3 - 20 ? H1 : H2 + (H3 - H2) * sm(B3 + 2, B4, s);
const XB = [1100, 1470], ZB = [-1690, -1140];
function nearest(x, z, s0 = B1 - 10, s1 = B4) {
    let best = null;
    for (let i = 0; i < LINE.length - 1; i++) {
        const [ax, az, as] = LINE[i], [bx, bz, bs] = LINE[i + 1]; if (as < s0 || bs > s1 || (as > B2 + 4 && bs < B3 - 4)) continue;
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
        if (!best || d < best.d) best = { d, s: as + (bs - as) * t, x: ax + dx * t, z: az + dz * t };
    }
    return best;
}
const inside = (x, z) => x > XB[0] && x < XB[1] && z > ZB[0] && z < ZB[1];
// how strongly the cleft's crags stand at s: from past the bridge to just short of the top (the reveal)
const cragK = s => sm(UP0 + 25, UP0 + 85, s) * sm(TOP - 24, TOP - 52, s);
// the land with the road's own landform in it. river: { d, hw } of the main river there, or null
export function highRoadLand(x, z, h, river) {
    if (!inside(x, z)) return h;
    const wet = river ? sm(0, 5, river.d - river.hw) : 1; if (wet <= 0 && h < 0) return h;   // (the river keeps its bed; a bank above it comes down with the road's)
    const n = nearest(x, z); if (!n || n.d > 90) return h;
    const bed = bedAt(n.s), ck = cragK(n.s), e = Math.max(0, n.d - 6), north = n.s > B3 - 20, fade = north ? sm(14, 7, n.d) : sm(B1 - 9, B1 - 1, n.s);
    let g;
    if (north) g = bed + Math.max(-e * 0.6, Math.min(e * 0.8, h - bed));   // the landing under the Citadel, to the Lower Town's street
    else if (n.s < TOP) {   // the climb: a flat bed, a crag either side with a broken crest, its back falling to the land round it
        const crest = (13 + 9 * fbm(x * 0.035 + 7, z * 0.035 - 3, 2)) * ck, face = 5 + 3 * fbm(x * 0.06, z * 0.06 + 9, 2);
        const up = bed + crest * sm(0, face, e), back = up - Math.max(0, e - face - 5) * (0.75 + 0.5 * fbm(x * 0.045 - 4, z * 0.045, 2));
        g = e <= 0 ? bed : e < face + 5 ? Math.max(up, h * sm(3, face + 5, e)) : Math.max(back, h);
        if (ck < 1) { const cut = bed + e * 1.1, plain = Math.max(Math.min(h, cut), bed - e * 0.7); g = plain + (g - plain) * ck; }
    } else {   // the way down: a ledge — the cliff cut steep above it, open on the river's side
        const open = n.s > HAIR + 30 && z < n.z, cut = bed + Math.max(0, e - 1) * (open ? 0.12 : 2.4), fill = bed - Math.max(0, e - 1) * 1.1;
        g = e <= 0 ? bed : Math.max(fill, Math.min(h, cut));
        const u = nearest(x, z, TOP - 4, HAIR), l = nearest(x, z, HAIR, B2 + 4);   // between the two legs: one cliff from the ledge up to the road above
        if (u && l && e > 0 && (u.x - x) * (l.x - x) + (u.z - z) * (l.z - z) < 0) { const eu = Math.max(0, u.d - 6), el = Math.max(0, l.d - 6), k = el / (el + eu || 1), lo = bedAt(l.s), hi = bedAt(u.s); g = lo + (hi - lo) * sm(0.02, 0.9, k); }
    }
    { const v = Math.hypot(x - VIEW.x, z - VIEW.z), k = sm(VIEW.r + 9, VIEW.r - 3, v); g = g + (VIEW.h - g) * k * sm(-1548, -1536, z) ; }   // the lookout: level
    const lo = Math.min(h, g);   // (by the water the old cliff never stands above the road again)
    return h + (lo + (g - lo) * wet - h) * fade;
}
// nothing of the places' rings or the lumps may flatten it
export const highRoadForce = (x, z) => { if (!inside(x, z)) return 0; const n = nearest(x, z); return !n ? 0 : n.s > B3 - 20 ? (1 - sm(8, 15, n.d)) * sm(1368, 1362, x) : 1 - sm(34, 60, n.d); };
// its crags: dark, damp rock (the cleft) → true when painted
export function highRoadColor(x, z, slope, col) {
    if (!inside(x, z)) return false;
    const n = nearest(x, z); if (!n || n.d > 60 || n.s > TOP - 14 || cragK(n.s) < 0.05 || n.d < 6 || slope() < 0.6) return false;
    const t = fbm(x * 0.11, z * 0.11, 2); col.set(t > 0.56 ? '#5d5b56' : t > 0.44 ? '#4c4b49' : '#413f40');
    if (fbm(x * 0.2 + 3, z * 0.2, 2) > 0.62) col.set('#4a5638');   // moss
    return true;
}
// where the trees must not stand: the road, and the view's opening (from the lookout toward the Citadel and the city)
export function highRoadClear(x, z) {
    if (!inside(x, z)) return false;
    if (z < -1480 && z > -1580 && x > 1290 && x < 1465) { const dx = x - VIEW.x, dz = z - VIEW.z; if (Math.hypot(dx, dz) < 24 || dz < 0.18 * Math.abs(dx) + 4) return true; }
    const n = nearest(x, z); return !!n && n.d < 8;
}
// the stretch whose bed is this landform's own (from the first bridge's west end to the second's south end)
export const highRoadOwn = (x, z) => { if (!inside(x, z)) return false; const n = nearest(x, z); return !!n && n.d < 20 && ((n.s > B1 - 1 && n.s < B2 + 1) || (n.s > B3 - 1 && x < 1366)); };
// paved from the top on: the city's own road
export const highRoadPaved = (x, z) => { if (!inside(x, z)) return false; const n = nearest(x, z); return !!n && n.d < 12 && n.s > TOP - 40; };
export const highRoadLine = LINE, highRoadStops = { B1, TOP, B2, B3 };
