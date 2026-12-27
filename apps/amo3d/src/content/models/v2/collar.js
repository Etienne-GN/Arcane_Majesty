// The collars (2026-12-27, the user: clothes "a must"; nothing had one: the cloth stopped at the neck like paint). Each is laid
// on the shoulders as they are dressed (hatKit.js measures: drape) and merged into the body's mesh: no draw call of its own.
//   fold  a shirt's collar, turned down, open at the throat    stand  a coat's upright collar    band  a rolled neckline
//   gorget  steel lames round the neck                         mail   rows of rings at the neck  cowl  a hood let down on the back
import * as THREE from 'three';
import { createSkin } from './skin.js';
import { softNormals } from '../../../engine/softNormals.js';
import { measures } from '../parts/hatKit.js';

const D = Math.PI / 180, dark = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Headgear that comes down on the shoulders: no collar shows under it. */
const MANTLED = new Set(['hood', 'ranger_hood', 'cowl', 'coif', 'coif_circlet', 'bascinet', 'visored_bascinet', 'great_helm', 'crowned_helm', 'nasal_helm', 'spangenhelm', 'horned_helm']);

export function collarMesh({ root, spine, head }, mesh, neck, { kind, col, trim }, hat) {
    if (!kind || !neck || MANTLED.has(hat)) return null;
    const fit = measures([mesh], head, spine, null), q = new THREE.Vector3(), list = [], W = [[spine, 1]];
    root.updateMatrixWorld(true);
    const over = (x, z) => { spine.worldToLocal(root.localToWorld(q.set(x, neck.y, z))); q.y = fit.drape(q.x, q.z); return root.worldToLocal(spine.localToWorld(q)).y; };   /* (the shoulders' height, in the root's frame) */
    let id = 0;
    const R0 = neck.at(0), base = [];
    for (let i = 0; i < 72; i++) { const a = i * 5 * D, x = Math.sin(a) * (R0.rx + 0.012), z = R0.z + Math.cos(a) * (R0.rz + 0.012); base.push(Math.min(neck.y, Math.max(neck.y - 0.05, over(x, z)))); }
    const foot = a => { const f = ((a % 360) + 360) % 360 / 5, i = Math.floor(f); let s0 = 0; for (let k = -2; k <= 3; k++) s0 += base[(i + k + 72) % 72] / 6; return s0; };   /* (where the neck comes out of the clothes, evened out) */
    // a sheet between angles a0…a1 (0 the throat), n columns; row(a) → [[off the neck, height, colour factor, on the neck?]…]:
    // a point on the neck stands at a height over its foot, any other over the shoulders under it
    const sheet = (a0, a1, n, c, row) => {
        const G = [];
        for (let i = 0; i <= n; i++) {
            const a = a0 + (a1 - a0) * i / n, s = Math.sin(a * D), k = Math.cos(a * D), b = foot(a);
            G.push(row(a).map(([off, h, f = 1, on = false]) => {
                const y = b + h, r = neck.at(Math.max(-0.01, Math.min(0.05, on ? y - neck.y : 0))), x = s * (r.rx + off), z = r.z + k * (r.rz + off);
                return { v: { p: new THREE.Vector3(x, on ? y : Math.min(Math.max(over(x, z), b - off * (k > 0.3 ? 0.75 : 1.6)) + h, b + 0.03), z), w: W, t: `collar.${id++}` }, f };
            }));
        }
        for (let i = 0; i < n; i++) for (let j = 0; j + 1 < G[i].length; j++) {
            const A = G[i][j], B = G[i][j + 1], C = G[i + 1][j + 1], E = G[i + 1][j], cc = dark(typeof c === 'function' ? c(i, j) : c, B.f);
            list.push([A.v, B.v, C.v, cc], [A.v, C.v, E.v, cc]);
        }
    };
    const N = true, away = a => Math.min(((a % 360) + 360) % 360, 360 - ((a % 360) + 360) % 360);
    if (kind === 'fold') {   // open at the throat, a point at each side
        sheet(12, 348, 22, col, a => { const f = away(a), pt = 0.026 * (1 - ss(14, 44, f)), up = 0.014 + 0.014 * ss(20, 100, f);
            return [[0.003, -0.008, 0.55, N], [0.004, up, 0.75, N], [0.009, up + 0.004, 1, N], [0.02, up * 0.6, 1.05, N], [0.034 + pt, 0.012], [0.033 + pt, 0.003, 0.6]]; });
    } else if (kind === 'stand') {
        sheet(9, 351, 22, (i, j) => (trim && j === 2 ? trim : col), a => { const up = 0.024 + 0.012 * ss(20, 120, away(a)); return [[0.026, 0.004, 0.8], [0.014, 0.012, 0.95, N], [0.011, up - 0.006, 1, N], [0.012, up, 1, N], [0.005, up, 0.75, N], [0.004, -0.004, 0.5, N]]; });
    } else if (kind === 'band') {
        sheet(0, 360, 24, col, () => [[0.024, 0.003, 0.75], [0.022, 0.011, 1], [0.012, 0.014, 1.05, N], [0.004, 0.01, 0.85, N], [0.002, -0.006, 0.55, N]]);
    } else if (kind === 'gorget') {
        const T = trim ?? col;
        sheet(0, 360, 26, (i, j) => (j === 0 ? T : col), a => { const w = 0.046 + 0.014 * Math.max(0, Math.cos(a * D)); return [[w + 0.003, 0.002, 0.8], [w, 0.012, 1], [0.024, 0.017, 1], [0.016, 0.012, 0.62]]; });
        sheet(0, 360, 26, (i, j) => (j >= 1 && j < 3 ? T : col), () => [[0.022, 0.008, 0.9, N], [0.013, 0.02, 1, N], [0.013, 0.028, 1, N], [0.008, 0.028, 1, N], [0.004, -0.006, 0.5, N]]);
    } else if (kind === 'mail') {
        sheet(0, 360, 26, col, () => [[0.04, 0.003, 0.7], [0.038, 0.01, 1.05], [0.026, 0.013, 0.86], [0.014, 0.016, 1.05, N], [0.009, 0.026, 0.86, N], [0.003, 0.022, 0.6, N]]);
    } else if (kind === 'cowl') {   // the hood down: a thick soft fold round the neck, falling in a bag behind the shoulders
        sheet(0, 360, 28, col, a => {
            const b = ss(70, 180, away(a)), fd = 0.005 * Math.sin(a * D * 7);
            return [[0.004, -0.006, 0.45, N], [0.007, 0.022 + 0.018 * b, 0.7, N], [0.022 + fd, 0.034 + 0.022 * b, 1.05, N], [0.044 + 0.022 * b + fd, 0.022 + 0.018 * b, 1, N], [0.054 + 0.04 * b + fd, 0.004 - 0.035 * b, 0.95, N], [0.05 + 0.036 * b + fd, -0.016 - 0.1 * b, 0.85, N], [0.034 + 0.01 * b, -0.02 - 0.13 * b, 0.6, N]];
        });
    }
    const sk = createSkin(root, [spine], {}); sk.section('collar'); sk.faces(list);
    const m = sk.build(); softNormals(m.geometry); m.name = 'v2_collar'; return m;
}
