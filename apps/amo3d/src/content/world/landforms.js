// The lands of Eldoria (2026-12-06, the user: "more reliefs, canyon zones and bigger mountains, rivers with waterfalls,
// big dense forests, a desertic area, a snowy area in the mountains with a village, a beachy/islands zone… clear distinct
// biomes like in WoW"). Each land here is a landform with its own character, added to eldoria.js's height function:
//   - the Frost Highlands: a high snowy country NW of the lake — two great terraces under a ring of peaks, a village on
//     the upper one, a river falling off both terraces to the lake;
//   - the Sand Wastes: dunes on the Duskmeet road, an oasis pool among palms;
//   - the Red Canyons: terraced mesas round the Sanguine Vaults cut by canyons (the roads and a river run on their floors);
//   - the Middle Range: a snow-tipped chain across the empty heart of the land, between the Crossroads and the coast.
// Highland rivers (rivers above the sea's level, which the world's water cannot fill) carry their own water: their
// surface follows the land downstream, never rising, so wherever the land drops off a cliff the river does too — a
// waterfall (eldoria.js draws the water and the falls from riverProfiles()). Unnamed lands; the names in comments are
// working names, pending the canon check (docs/3d/LORE_REVIEW.md).
import { fbm } from '../../engine/lib.js';

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const N = v => Math.max(0, Math.min(1, (v - 0.5) * 2.3 + 0.5));
function polyDistT(pts, x, z) {   // distance to a polyline, and the arc length at the nearest point
    let best = Infinity, bt = 0, acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, L = Math.sqrt(L2);
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
        if (d < best) { best = d; bt = acc + t * L; }
        acc += L;
    }
    return [best, bt];
}
function course(pts, step = 6) {   // a smooth curve (Catmull-Rom) through the points, every ~step m
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)], n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
        for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); }
    }
    out.push(pts[pts.length - 1]); return out;
}

// ---------- where they lie (world metres: x east, z south) ----------
export const HIGHLANDS = { x: -2700, z: -2150, R1: 560, R2: 860, R3: 1250 };   // upper terrace, lower terrace, the flanks' foot
export const VILLAGE = { x: -2560, z: -1990 };                                   // on the upper terrace, by its south-east lip
export const DESERT = { x: -1500, z: 1150, R: 760 };
export const OASIS = { x: -1290, z: 1390, r: 52 };
export const CANYON = { x: 300, z: 1450, R: 900 };
export const MIDDLE_RANGE = [[650, 380], [1150, 520], [1650, 720], [2150, 700], [2500, 560]];
const HL_PEAKS = [[-3150, -2500, 270, 420], [-2700, -2700, 300, 430], [-2250, -2600, 240, 360], [-3300, -2050, 230, 380], [-3050, -1650, 170, 300], [-1980, -2350, 190, 300]];   // [x, z, height, radius]
const UPPER = 86, LOWER = 44;   // the terraces' heights
// the way up: a road from the Crossroads past the lake's east side, up the lower terrace's ramp, into the village
export const VILLAGE_ROAD = [[-825, -82], [-1060, -700], [-1380, -1130], [-1760, -1500], [-2120, -1780], [-2400, -1930], [VILLAGE.x + 40, VILLAGE.z + 30]];
const ROAD_LEN = VILLAGE_ROAD.slice(1).map((p, i) => Math.hypot(p[0] - VILLAGE_ROAD[i][0], p[1] - VILLAGE_ROAD[i][1]));
const ROAD_A0 = ROAD_LEN.slice(0, 3).reduce((a, b) => a + b, 0) - 120, ROAD_A1 = ROAD_LEN.reduce((a, b) => a + b, 0) - 60;   // the climb: from a little before the foot (-1760, -1500) to the village's gate

// the rivers that carry their own water (source → mouth); their surfaces come from the land (riverProfiles)
const RIVER_PTS = {
    highland: [[-2980, -2470], [-2860, -2250], [-2760, -2040], [-2700, -1820], [-2610, -1600], [-2520, -1420], [-2440, -1240], [-2330, -1060], [-2210, -900], [-2100, -760]],
    canyon: [[720, 770], [610, 930], [560, 1090], [520, 1260], [440, 1480], [350, 1760], [230, 2060], [110, 2380], [20, 2700], [-40, 3020]],   // (a spring on the northern mesas, across their tops in a small gorge, down their ledges, along the canyon to the sea)
};
export const RIVER_COURSES = Object.fromEntries(Object.entries(RIVER_PTS).map(([k, p]) => [k, course(p)]));
const RIVER_W = { highland: 7, canyon: 9 };
const RIVER_EXACT = {};   // (a river whose bed a place cuts itself, flat: its water lies 0.35 m deep on it, no trench or banks carved here)

const wob = (x, z, k, a) => 1 + a * (fbm(x * k + 17, z * k - 9, 2) - 0.5) * 2;
// a land's outline: lobes and bays round its middle (never a circle), as a distance scaled by the outline's radius there
const lobed = (L, x, z) => { const th = Math.atan2(z - L.z, x - L.x); return Math.hypot(x - L.x, z - L.z) / (1 + 0.17 * Math.sin(3 * th + L.x * 0.001) + 0.1 * Math.sin(5 * th + 1.3 + L.z * 0.001) + 0.05 * Math.sin(9 * th + 2.1)); };

// The land before the highland rivers carve it: h is the land the rest of eldoria.js made here; roadD the distance to the
// nearest road. Returns the new height.
export function shapeLands(h, x, z, roadD) {
    // --- the Frost Highlands: the lower terrace, the upper one, the ring of peaks over them (open to the south-east) ---
    { const d = Math.hypot(x - HIGHLANDS.x, (z - HIGHLANDS.z) * 1.08);
      if (d < HIGHLANDS.R3 + 200) {
          const w = wob(x, z, 0.0022, 0.16) + (fbm(x * 0.028 + 5, z * 0.028 - 3, 2) - 0.5) * 0.07, d1 = d / (HIGHLANDS.R1 * w), d2 = d / (HIGHLANDS.R2 * w);   // (the cliffs' line wanders: buttresses and gullies, not a wall)
          const rug = 0.75 + 0.5 * Math.pow(1 - Math.abs(fbm(x * 0.005 + 3, z * 0.005 - 71, 3) * 2 - 1), 2);
          // terraces: cliffs where each ends (a steep band ~40 m wide), gentle ground on top, a little swell
          let t = 14 + (LOWER - 14) * smooth(1.025, 0.995, d2) + (UPPER - LOWER) * smooth(1.03, 0.995, d1);   // (cliffs ~25 m wide)
          t += (fbm(x * 0.008, z * 0.008, 3) - 0.5) * 8 * smooth(1.1, 0.9, d2);
          t += Math.pow(N(fbm(x * 0.006 + 51, z * 0.006 - 8, 3)), 2.5) * 22 * smooth(0.95, 0.7, d1) * smooth(140, 260, Math.hypot(x - VILLAGE.x, z - VILLAGE.z));   // knolls and drifts on the upper terrace (the village's ground kept level)
          // the way up: the road climbs at an even grade from the foot to the village, cut into the cliffs and built up over
          // the drops (a corridor ~50 m wide each side, easing out)
          const [dRd, aRd] = polyDistT(VILLAGE_ROAD, x, z);
          if (dRd < 70) { const ramp = 14 + (UPPER - 14) * Math.max(0, Math.min(1, (aRd - ROAD_A0) / (ROAD_A1 - ROAD_A0))); t = t + (ramp - t) * smooth(70, 22, dRd); }
          // the peaks, and saddles between them (a ring north and west; the south-east stays open)
          let pk = 0;
          for (const [px, pz, ph, pr] of HL_PEAKS) { const dp = Math.hypot(x - px, z - pz); if (dp < pr) pk = Math.max(pk, ph * Math.pow(1 - dp / pr, 1.5) * rug); }
          t = Math.max(t, t * 0.3 + pk);
          // just below the lower cliff the land is the highlands' own foot (so the cliff stands clear of the hills round about);
          // further out the flanks ease into the land
          const own = smooth(HIGHLANDS.R2 * 1.45, HIGHLANDS.R2 * 1.1, d * (1 / wob(x, z, 0.0022, 0.16))), k = smooth(HIGHLANDS.R3 + 200, HIGHLANDS.R3 - 150, d);
          h = h + (Math.max(h, t) - h) * k; h = h + (t - h) * own;
      } }
    // --- the Middle Range: a craggy chain, snow on its summits; it eases off near the roads ---
    { const [d, along] = polyDistT(MIDDLE_RANGE, x, z);
      if (d < 520) {
          const rug = 0.7 + 0.6 * Math.pow(1 - Math.abs(fbm(x * 0.006 + 41, z * 0.006 + 7, 3) * 2 - 1), 2);
          const crest = 70 + 85 * Math.pow(N(fbm(along * 0.004 + 3, 1.7, 2)), 1.3);   // summits and saddles along it
          const r = crest * Math.exp(-Math.pow(d / 200, 2)) * rug * smooth(40, 180, roadD);
          h = Math.max(h, h * 0.5 + r);
      } }
    // --- the Sand Wastes: dunes in long crescents, a few sandstone buttes, the oasis pool ---
    { const d = lobed(DESERT, x, z);
      if (d < DESERT.R + 120) {
          const k = smooth(DESERT.R + 120, DESERT.R - 140, d * wob(x, z, 0.003, 0.12));
          const u = (x * 0.8 + z * 0.6) * 0.016 + fbm(x * 0.004, z * 0.004, 2) * 7, ph = u - Math.floor(u);
          const dune = ph < 0.72 ? smooth(0, 0.72, ph) : smooth(1, 0.72, ph) ** 0.6;   // a long windward slope, a short steep lee face
          const field = N(fbm(x * 0.0028 + 9, z * 0.0028 - 4, 2));   // big dunes in places, flat pans in others
          let t = 7 + 10 * N(fbm(x * 0.0012 + 2, z * 0.0012, 2)) + dune * (2 + 9 * field) * smooth(16, 60, roadD);
          const b = fbm(x * 0.006 - 13, z * 0.006 + 29, 2);   // buttes: flat-topped rocks standing out of the sand
          if (b > 0.68 && roadD > 50) t = Math.max(t, 7 + 26 * smooth(0.68, 0.72, b));
          const dO = Math.hypot(x - OASIS.x, z - OASIS.z);
          if (dO < OASIS.r * 3) t = t + (Math.min(t, -3.6 + Math.max(0, dO - OASIS.r * 0.6) * 0.14) - t) * smooth(OASIS.r * 3, OASIS.r * 1.2, dO);   // the pool (the world's water fills it)
          h = h + (t - h) * k;
      } }
    // --- the Red Canyons: mesas of banded rock, terraced; canyons wander between them and along the roads ---
    { const d = lobed(CANYON, x, z);
      if (d < CANYON.R + 160) {
          const k = smooth(CANYON.R + 160, CANYON.R - 80, d * wob(x, z, 0.003, 0.14));
          const c = 1 - Math.abs(fbm(x * 0.0034 + 77, z * 0.0034 - 21, 3) * 2 - 1);   // 1 along the canyons' lines
          let m = smooth(0.84, 0.74, c) * smooth(18, 60, roadD);   // 1 on a mesa, 0 in a canyon (and along the roads)
          const [dr, along] = polyDistT(RIVER_PTS.canyon, x, z); if (along > 380) m *= smooth(20, 60, dr); else m = Math.max(m, smooth(120, 60, dr));   // (the mesa top round the spring stays whole)   // the river's canyon (above, it runs in its own small gorge across the mesa top)
          const dv = Math.hypot(x - (-275), z - 1842); m *= smooth(50, 120, dv);   // the Vaults' gatehouse: on the canyon floor below a wall
          const spire = fbm(x * 0.03 + 5, z * 0.03 - 5, 2); if (spire > 0.74 && roadD > 30 && dr > 30) m = Math.max(m, smooth(0.74, 0.78, spire));   // needles of rock left standing in the canyons
          const top = 62 + (fbm(x * 0.004 + 1, z * 0.004, 2) - 0.5) * 16, floor = 8 + (fbm(x * 0.01, z * 0.01, 2) - 0.5) * 3;
          const steps = 4, f = m * steps, i = Math.floor(f), terr = (i + smooth(0.55, 0.95, f - i)) / steps;   // ledges: walls and shelves
          const t = floor + (top - floor) * terr;
          h = h + (t - h) * k;
      } }
    return h;
}

// Where a land paints its own ground (eldoria.js groundColor): [colour hex, weight 0…1] or null. The weight fades over a
// wide band at a land's edge (a few hundred metres), broken into patches — sand drifting into the grass, snow lying in
// hollows before it thins out, red dust on the meadow — so one land gives way to the next as country does, with no line.
// (2026-12-06, the user: distinct lands, "not a hard line delimiting biomes")
const patchy = (k, x, z) => k <= 0 ? 0 : k >= 1 ? 1 : smooth(0.15, 0.85, k + (fbm(x * 0.018 + 33, z * 0.018 - 61, 3) - 0.5) * 0.5);
export function landColor(x, z, h, slopeOf) {   // (slopeOf(): the ground's slope here, measured only when a land needs it)
    let sl = null; const slope0 = () => (sl ??= slopeOf());
    { const d = Math.hypot(x - HIGHLANDS.x, (z - HIGHLANDS.z) * 1.08);
      if (d < HIGHLANDS.R3 + 200 && h > 8) {   // snow over the highlands, bare rock on their cliffs
          const n = fbm(x * 0.05, z * 0.05, 2), k = patchy(smooth(HIGHLANDS.R3 + 200, HIGHLANDS.R2 * 1.05, d) * smooth(8, 26, h), x, z);
          if (k > 0) {
              if (slope0() > 0.9) { const band = Math.floor((h + n * 4) / 6) % 3; return [['#6e7078', '#5e6068', '#7a7a80'][band], Math.max(k, smooth(HIGHLANDS.R2 * 1.25, HIGHLANDS.R2, d))]; }   // the cliffs: bands of grey rock
              return [h > 160 ? '#f4f6f8' : n > 0.62 ? '#dfe6ee' : n > 0.4 ? '#eef2f6' : '#e6ecf2', k];
          }
      } }
    { const [d] = polyDistT(MIDDLE_RANGE, x, z);
      if (d < 420 && h > 60) { const nz = fbm(x * 0.03, z * 0.03, 2) * 12; if (h > 108 + nz) return ['#e8ecf0', 1]; if (h > 78 + nz || slope0() > 0.9) return [h > 92 + nz ? '#6c6862' : '#7c766c', 1]; } }
    { const d = lobed(DESERT, x, z);
      if (d < DESERT.R + 140) {
          const n = fbm(x * 0.04, z * 0.04, 2), k = patchy(smooth(DESERT.R + 140, DESERT.R - 260, d * wob(x, z, 0.003, 0.12)), x, z);
          if (k > 0) {
              if (Math.hypot(x - OASIS.x, z - OASIS.z) < OASIS.r * 2.2 && h > -1) return [n > 0.5 ? '#6e8a3e' : '#5e7a34', k];   // the oasis' green ring
              if (h > 24 && slope0() > 0.6) return ['#b0703e', k];   // the buttes' faces
              return [n > 0.6 ? '#e2c48a' : n > 0.35 ? '#d8b87c' : '#cfae70', k];
          }
      } }
    { const d = lobed(CANYON, x, z);
      if (d < CANYON.R + 140) {
          const n = fbm(x * 0.05, z * 0.05, 2), k = patchy(smooth(CANYON.R + 140, CANYON.R - 220, d * wob(x, z, 0.003, 0.14)), x, z);
          if (k > 0) {
              if (slope0() > 0.55) { const band = Math.floor((h + n * 3) / 4.5) % 4; return [['#a4502e', '#c06a3a', '#8e4428', '#b88050'][band], Math.max(k, 0.7)]; }   // the walls: bands of red, ochre and rust
              return [h > 30 ? (n > 0.5 ? '#b67a4a' : '#a86e44') : (n > 0.55 ? '#c49060' : '#b88456'), k];   // the mesa tops; the canyons' dusty floors
          }
      } }
    return null;
}

// ---------- the highland rivers ----------
// A river's surface along its course: the land's height (minus a little) taken downstream as a running minimum, so it
// never flows uphill — where the land falls away the river falls with it. Each sample: [x, z, surface]; falls: the places
// where the surface drops more than 3 m within a few metres (a waterfall: top, bottom).
let PROFILES = null;
export function riverProfiles(baseH) {
    if (PROFILES) return PROFILES;
    PROFILES = {};
    for (const [id, pts] of Object.entries(RIVER_COURSES)) {
        let s = Infinity; const prof = [];
        for (const [x, z] of pts) {
            const g = RIVER_EXACT[id] ? baseH(x, z) : Math.min(baseH(x, z), baseH(x + 4, z), baseH(x - 4, z), baseH(x, z + 4), baseH(x, z - 4));
            s = Math.min(s, RIVER_EXACT[id] ? g + 0.35 : g - 1.2);
            prof.push([x, z, Math.max(-2.2, s)]);
        }
        // smooth the gentle stretches (not the falls): a few passes of a running mean held under the running minimum
        for (let pass = 0; pass < 3; pass++) for (let i = 1; i < prof.length - 1; i++) { const a = prof[i - 1][2], b = prof[i][2], c = prof[i + 1][2]; if (a - c < 3) prof[i][2] = Math.min(a, Math.max(c, (a + 2 * b + c) / 4)); }
        const falls = [];
        for (let i = 1; i < prof.length; i++) {
            const drop = prof[i - 1][2] - prof[i][2];
            if (drop > 3) { const f = falls[falls.length - 1]; if (f && f.i1 >= i - 2) { f.i1 = i; f.bottom = prof[i][2]; } else falls.push({ i0: i - 1, i1: i, top: prof[i - 1][2], bottom: prof[i][2] }); }
        }
        PROFILES[id] = { pts: prof, falls, w: RIVER_W[id] };
    }
    return PROFILES;
}
// a coarse grid of each river's samples (a point's nearest river sample, fast)
const GRID = new Map(), CELL = 48;
let gridOf = null;
function buildGrid(P) {
    for (const [id, R] of Object.entries(P)) R.pts.forEach((p, i) => { const k = Math.floor(p[0] / CELL) + ',' + Math.floor(p[1] / CELL); let a = GRID.get(k); if (!a) GRID.set(k, a = []); a.push([id, i]); });
    gridOf = P;
}
export function nearestRiver(P, x, z, reach = 70) {
    if (gridOf !== P) buildGrid(P);
    let best = null, bd = reach;
    const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL), n = Math.ceil(reach / CELL);
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) for (const [id, k] of GRID.get(i + ',' + j) ?? []) {
        const R = P[id], a = R.pts[k], b = R.pts[Math.min(R.pts.length - 1, k + 1)];
        const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
        const d = Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
        if (d < bd) { bd = d; best = { id, k, t, d, s: a[2] + (b[2] - a[2]) * t, w: R.w }; }
    }
    return best;
}
// carve a river's bed and banks into the land: the bed ~1.1 m under the surface across its width, banks rising beyond
export function carveRivers(P, h, x, z) {
    const r = nearestRiver(P, x, z, 60);
    if (!r || r.s < -2.1 || RIVER_EXACT[r.id]) return h;
    const w = r.w * (0.85 + 0.3 * fbm(x * 0.02, z * 0.02, 2)), bed = r.s - 1.1;
    if (r.d < w) return Math.min(h, bed + (r.d / w) ** 2 * 0.9);
    return Math.min(h, r.s - 0.2 + (r.d - w) * 0.42);   // its banks, sloping gently up out of the water
}
