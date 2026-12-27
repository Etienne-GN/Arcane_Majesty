// The glade's crater (2026-12-27, the user: "the edges would need to be higher and steeper to have snow, and it would make
// sense since the glade is like in the bed of an ancient volcano"): one broken old volcano. Its wall stands tall and snowy
// behind Eldrin's tower, drops to bare cliffs at the sides, and lies low and wooded in the south, where the road leaves.
// One function for the glade's own map (glade.js) and the world round it (world/eldoria.js), so their edges are one wall.
// x, z: metres from the glade's middle; the answer: metres above its floor.
import { fbm, smoothstep } from '../engine/lib.js';

export const CRATER_FLOOR = 18.44;   // the floor's height in the world (the glade's stamp sits there)
const HIGH = -0.35;                  // the tallest side's bearing (radians from north, east positive): behind the tower
const FOOT = 72;                     // where the wall starts, inside

export function craterCrest(a) {   // the crest's height above the floor on a bearing
    const k = (1 + Math.cos(a - HIGH)) / 2, cx = Math.sin(a) * 3, cz = Math.cos(a) * 3;
    const teeth = (fbm(cx * 1.6 + 60, cz * 1.6 - 14, 3) - 0.5) * 2;
    return 26 + 172 * Math.pow(k, 1.7) + teeth * (8 + 30 * k);
}

export function craterWall(x, z) {
    const d = Math.hypot(x, z); if (d <= FOOT) return 0;
    const a = Math.atan2(x, -z), top = craterCrest(a), n = fbm(x * 0.05, z * 0.05);
    const R = 146 + top * 0.12 + (fbm(Math.sin(a) * 4 + 9, Math.cos(a) * 4 + 3, 2) - 0.5) * 34;   // the crest wanders
    let h;
    if (d < R) {   // inside: a cliff, a broken shelf, a second cliff to the crest
        // (buttresses stand forward and gullies run back: the foot of each cliff wanders by up to ~14 m)
        const rib = 1 - Math.abs(2 * fbm(x * 0.024 + 21, z * 0.024 - 8, 3) - 1), off = ((n - 0.5) * 0.12 + (rib - 0.72) * 0.42) * smoothstep(FOOT, FOOT + 16, d);
        const t = (d - FOOT) / (R - FOOT), lo = Math.max(0, t + off), hi = Math.max(0, t + off * 0.7);
        const sh = 0.52 - 0.28 * smoothstep(50, 150, top);   /* (the first cliff ~30–40 m everywhere: the tall side's height is in its second wall, seen above it) */
        h = top * (sh * smoothstep(0.02, 0.24, lo) + 0.08 * smoothstep(0.24, 0.46, t) + (0.92 - sh) * smoothstep(0.38, 1.02, hi)) * (0.86 + 0.28 * n);
    } else {   // outside: ridges and gullies falling away, steep first
        const t = smoothstep(0, 1, (d - R) / (150 + top * 1.6));
        h = (top * (0.86 + 0.28 * n) + CRATER_FLOOR) * Math.pow(1 - t, 1.35) * (1 - 0.22 * t * Math.abs(Math.sin(a * 9 + n * 5))) - CRATER_FLOOR;
    }
    // the pass: the road's way out, south
    const notch = smoothstep(18, 6, Math.abs(x + 16)) * smoothstep(52, 70, z) * (1 - smoothstep(125, 165, d));
    return h * (h > 0 ? 1 - 0.92 * notch : 1);
}
