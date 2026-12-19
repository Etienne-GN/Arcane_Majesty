// The world map, pre-rendered (user, 2026-11-21: "static zoom levels, pre-generated — it does not have to render
// in-game"). Run by tools/bake_map.mjs in the dev server's page: paints a world map's land at 1 px a metre in 512 m
// tiles (relief shading, shorelines, roads, biome washes, a contour every 10 m), shrinks them into the ½ and ⅛ px/m
// levels, and posts every tile to /api/mapbake → public/map/<id>/. The game's map view then only draws these images.
// Rebake after any change to the land: `npm run bake-map` (dev server up).
// Memory: the ½ px/m level is built a 1024 m block at a time (four fine tiles shrunk into one 512 px tile), never as one
// huge canvas; only the ⅛ level (1.4k px) is kept whole.
// (0.61, 2026-12-09, the user: "every place's chart goes INTO the bake") each place stamped into the world is drawn in
// too — its own roads and paving, buildings, walls and trees, cut to its rounded outline — and a 2 px/m level (256 m
// tiles, only where places are) keeps towns sharp on the minimap and the closest zoom. Nothing is painted in-game.
import { edgeDist } from '../engine/stream.js';
const PARCH = [232, 214, 170], INK = '#3a2a18';
const TM = 512;   // metres (and pixels) per tile at the finest level

export async function bakeWorldMap(map, id = map.id, log = () => {}, { limit = Infinity } = {}) {
    const info = map.mapInfo, half = info.half, N = Math.ceil(half * 2 / TM), N1 = Math.ceil(N / 2), SPAN = N * TM, x00 = -half, z00 = -half;
    const post = (file, body) => fetch(`/api/mapbake?file=${id}/${file}`, { method: 'POST', body }).then(r => { if (!r.ok) throw new Error(`post ${file}: ${r.status}`); });
    const L1 = document.createElement('canvas'); L1.width = L1.height = TM;
    const L0 = document.createElement('canvas'); L0.width = L0.height = SPAN / 8;
    const g1 = L1.getContext('2d'), g0 = L0.getContext('2d'); g1.imageSmoothingQuality = g0.imageSmoothingQuality = 'high';
    const tile = document.createElement('canvas'); tile.width = tile.height = TM;
    const gt = tile.getContext('2d'), img = gt.createImageData(TM, TM);
    const S = 2, G = TM / S + 1, H = new Float32Array(G * G), R = new Uint8Array(G * G), BG = 8, GB = TM / BG + 1, B = new Float32Array(GB * GB * 3), Bf = new Float32Array(GB * GB);
    const SNOW = info.snowH ?? 62, ROCK = info.rockH ?? 40, wl = info.water;
    const t0 = performance.now();
    let done = 0;
    // the places: every one built first (a lazy place has no chart until it is), then drawn over the land of each tile
    for (const st of info.stamps ?? []) if (!st.overlay && !st.built) map.ensureStamp?.(st.id);
    const places = (info.stamps ?? []).filter(st => !st.overlay && st.built && st.map?.mapInfo), mis = new Map(places.map(st => [st, st.map.mapInfo]));   /* (kept: a far place can unload while the bake runs) */
    const outline = st => { const pts = [];   // where edgeDist is 0, every 5° (as the map view cut them)
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 36) { let lo = 0, hi = Math.max(st.ha, st.hb) * 2; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (edgeDist(st, st.cx + Math.cos(a) * m, st.cz + Math.sin(a) * m) > 0) hi = m; else lo = m; } pts.push([st.cx + Math.cos(a) * lo, st.cz + Math.sin(a) * lo]); }
        return pts; };
    const touches = (st, X0, Z0, span) => !(st.X1 < X0 || st.X0 > X0 + span || st.Z1 < Z0 || st.Z0 > Z0 + span);
    function drawPlaces(ctx, X0, Z0, ppm, size) {
        const span = size / ppm, f = Math.max(0.6, ppm / 2);   // (marks a little smaller at 1 px/m than at 2)
        for (const st of places) {
            if (!touches(st, X0, Z0, span)) continue;
            const mi = mis.get(st), P = (x, z) => [(x + st.ox - X0) * ppm, (z + st.oz - Z0) * ppm];   // (a place's own metres → the tile's pixels)
            if (mi.groundAt) {   // its own ground: roads, paving, rock
                const a = Math.max(0, Math.floor((st.X0 - X0) * ppm)), b = Math.max(0, Math.floor((st.Z0 - Z0) * ppm)), c = Math.min(size, Math.ceil((st.X1 - X0) * ppm)), d = Math.min(size, Math.ceil((st.Z1 - Z0) * ppm));
                if (c > a && d > b) {
                    const im = ctx.getImageData(a, b, c - a, d - b);
                    for (let j = 0; j < d - b; j++) for (let i = 0; i < c - a; i++) {
                        const x = X0 + (a + i + 0.5) / ppm, z = Z0 + (b + j + 0.5) / ppm;
                        if (edgeDist(st, x, z) > 0) continue;
                        const gr = mi.groundAt(x - st.ox, z - st.oz), col = gr === 'rock' ? [74, 64, 54] : gr === 'road' ? [196, 172, 128] : gr === 'paved' ? [206, 200, 186] : null;
                        if (!col) continue;
                        const o = (j * (c - a) + i) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = im.data[o + k] * 0.15 + col[k] * 0.85;
                    }
                    ctx.putImageData(im, a, b);
                }
            }
            st.chartOutline ??= outline(st);
            ctx.save(); ctx.beginPath(); st.chartOutline.forEach(([x, z], i) => { const px = (x - X0) * ppm, pz = (z - Z0) * ppm; if (i) ctx.lineTo(px, pz); else ctx.moveTo(px, pz); }); ctx.closePath(); ctx.clip();
            for (const b of mi.buildings ?? []) {   // buildings: inked blocks, a roof wash and its ridge
                const [x0, z0] = P(b.x0, b.z0), [x1, z1] = P(b.x1, b.z1);
                ctx.fillStyle = 'rgba(150,92,62,0.75)'; ctx.fillRect(x0, z0, x1 - x0, z1 - z0);
                ctx.strokeStyle = INK; ctx.lineWidth = 1.4 * f; ctx.strokeRect(x0, z0, x1 - x0, z1 - z0);
                ctx.strokeStyle = 'rgba(58,42,24,0.45)'; ctx.lineWidth = 0.8 * f; ctx.beginPath();
                if (x1 - x0 > z1 - z0) { ctx.moveTo(x0, (z0 + z1) / 2); ctx.lineTo(x1, (z0 + z1) / 2); } else { ctx.moveTo((x0 + x1) / 2, z0); ctx.lineTo((x0 + x1) / 2, z1); }
                ctx.stroke();
            }
            ctx.fillStyle = '#5a4a3a';
            for (const [x, z] of mi.walls ?? []) { const [px, pz] = P(x, z); ctx.beginPath(); ctx.arc(px, pz, 0.62 * ppm + 0.4, 0, Math.PI * 2); ctx.fill(); }
            ctx.strokeStyle = '#3e4a26'; ctx.fillStyle = '#5a6a32'; ctx.lineWidth = 0.9 * f;   // trees: a little triangle for a pine, a round crown for a broadleaf
            for (const [x, z, pine] of mi.trees ?? []) {
                const [sx, sy] = P(x, z);
                if (sx < -4 || sy < -4 || sx > size + 4 || sy > size + 4) continue;
                ctx.beginPath();
                if (pine) { ctx.moveTo(sx, sy - 3 * f); ctx.lineTo(sx + 2.2 * f, sy + 2 * f); ctx.lineTo(sx - 2.2 * f, sy + 2 * f); ctx.closePath(); }
                else ctx.arc(sx, sy, 2.4 * f, 0, Math.PI * 2);
                ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
            }
            ctx.restore();
        }
    }
    const L3 = document.createElement('canvas'); L3.width = L3.height = TM;   // the 2 px/m level: 256 m a tile
    const g3 = L3.getContext('2d'); g3.imageSmoothingQuality = 'high';
    const sparse = [];

    function paintTile(ti, tj) {
        const X0 = x00 + ti * TM, Z0 = z00 + tj * TM;
        for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {   // heights and roads every 2 m
            const x = X0 + i * S, z = Z0 + j * S;
            H[j * G + i] = map.heightAt(x, z);
            R[j * G + i] = info.groundAt?.(x, z) === 'road' ? 1 : 0;
        }
        if (info.biomeAt) for (let j = 0; j < GB; j++) for (let i = 0; i < GB; i++) {   // the biome's wash every 8 m
            const b = info.biomeAt(X0 + i * BG, Z0 + j * BG), o = (j * GB + i) * 3;
            B[o] = b.gA.r * 255; B[o + 1] = b.gA.g * 255; B[o + 2] = b.gA.b * 255; Bf[j * GB + i] = 0.38 * Math.min(1, b.strength * 1.4 + 0.3);
        }
        const hAt = (px, pz) => {   // bilinear, in pixels within the tile
            const fx = Math.max(0, px / S), fz = Math.max(0, pz / S), i = Math.min(G - 2, Math.floor(fx)), j = Math.min(G - 2, Math.floor(fz)), u = fx - i, v = fz - j;
            return (H[j * G + i] * (1 - u) + H[j * G + i + 1] * u) * (1 - v) + (H[(j + 1) * G + i] * (1 - u) + H[(j + 1) * G + i + 1] * u) * v;
        };
        let seed = 7 + ti * 131 + tj * 977; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        for (let pz = 0; pz < TM; pz++) for (let px = 0; px < TM; px++) {
            const v = hAt(px + 0.5, pz + 0.5), vx = hAt(px + 1.5, pz + 0.5), vz = hAt(px + 0.5, pz + 1.5), vw = hAt(px - 0.5, pz + 0.5), vn = hAt(px + 0.5, pz - 0.5);
            const dx = vx - v, dz = vz - v, slope = Math.hypot(dx, dz);
            const road = R[Math.round(pz / S) * G + Math.round(px / S)];
            let col = road ? [196, 172, 128] : v < wl - 0.6 ? [120, 158, 176] : v < wl ? [150, 184, 190] : v < wl + 0.4 ? [222, 200, 150]
                : v > SNOW ? [240, 236, 226] : slope > 1.2 || v > ROCK ? [168, 152, 126] : [PARCH[0] * 0.8 + 24, PARCH[1] * 0.8 + 30, PARCH[2] * 0.8 + 16];
            if (info.biomeAt && !road && v >= wl + 0.4 && v <= SNOW) {   // the land washed with its biome's greens
                const fx = px / BG, fz = pz / BG, i = Math.min(GB - 2, Math.floor(fx)), j = Math.min(GB - 2, Math.floor(fz)), u = fx - i, w = fz - j;
                const mix = c => (B[(j * GB + i) * 3 + c] * (1 - u) + B[(j * GB + i + 1) * 3 + c] * u) * (1 - w) + (B[((j + 1) * GB + i) * 3 + c] * (1 - u) + B[((j + 1) * GB + i + 1) * 3 + c] * u) * w;
                const f = (Bf[j * GB + i] * (1 - u) + Bf[j * GB + i + 1] * u) * (1 - w) + (Bf[(j + 1) * GB + i] * (1 - u) + Bf[(j + 1) * GB + i + 1] * u) * w;
                col = [col[0] * (1 - f) + mix(0) * f, col[1] * (1 - f) + mix(1) * f, col[2] * (1 - f) + mix(2) * f];
            }
            const shade = 0.88 + 0.14 * Math.max(-1, Math.min(1, -(dx + dz) * 0.6));   // light from the north-west
            let ink = v >= wl && (vx < wl || vz < wl || vw < wl || vn < wl) ? 0.75 : 0;   // the shoreline
            if (v > wl && (Math.floor(v / 10) !== Math.floor(vx / 10) || Math.floor(v / 10) !== Math.floor(vz / 10))) ink = Math.max(ink, 0.2);   // a contour every 10 m
            const noise = (rnd() - 0.5) * 8, o = (pz * TM + px) * 4;
            for (let c = 0; c < 3; c++) img.data[o + c] = Math.max(0, Math.min(255, col[c] * shade + noise)) * (1 - ink) + [58, 42, 24][c] * ink;
            img.data[o + 3] = 255;
        }
        gt.putImageData(img, 0, 0);
    }

    for (let bj = 0; bj < N1; bj++) for (let bi = 0; bi < N1; bi++) {   // a 1024 m block: its four fine tiles, then its ½ px/m tile
        if (done >= limit) break;
        g1.fillStyle = `rgb(${PARCH.join(',')})`; g1.fillRect(0, 0, TM, TM);
        for (let q = 0; q < 4; q++) {
            const ti = bi * 2 + (q & 1), tj = bj * 2 + (q >> 1);
            if (ti >= N || tj >= N) continue;
            paintTile(ti, tj);
            const X0 = x00 + ti * TM, Z0 = z00 + tj * TM;
            for (let r = 0; r < 4; r++) {   // its quarters with a place in them: at 2 px/m (the land drawn up, the place sharp)
                const qi = ti * 2 + (r & 1), qj = tj * 2 + (r >> 1), QX = X0 + (r & 1) * TM / 2, QZ = Z0 + (r >> 1) * TM / 2;
                if (!places.some(st => touches(st, QX, QZ, TM / 2))) continue;
                g3.imageSmoothingEnabled = true; g3.drawImage(tile, (r & 1) * TM / 2, (r >> 1) * TM / 2, TM / 2, TM / 2, 0, 0, TM, TM);
                drawPlaces(g3, QX, QZ, 2, TM);
                await post(`3/${qi}_${qj}.webp`, L3.toDataURL('image/webp', 0.82)); sparse.push(`${qi}_${qj}`);
            }
            drawPlaces(gt, X0, Z0, 1, TM);
            await post(`2/${ti}_${tj}.webp`, tile.toDataURL('image/webp', 0.8));
            g1.drawImage(tile, (q & 1) * TM / 2, (q >> 1) * TM / 2, TM / 2, TM / 2);
            g0.drawImage(tile, ti * TM / 8, tj * TM / 8, TM / 8, TM / 8);
            if (++done % 20 === 0 || limit < 20) log(`${done}/${N * N} tiles, ${Math.round((performance.now() - t0) / 1000)} s`);
        }
        await post(`1/${bi}_${bj}.webp`, L1.toDataURL('image/webp', 0.8));
    }
    if (limit < Infinity) return null;
    await post('0.webp', L0.toDataURL('image/webp', 0.85));   // ⅛ px/m: one image of the whole world
    const manifest = { id, x0: x00, z0: z00, span: SPAN, levels: [{ ppm: 0.125, tile: SPAN, n: 1 }, { ppm: 0.5, tile: 2 * TM, n: N1 }, { ppm: 1, tile: TM, n: N }, { ppm: 2, tile: TM / 2, n: N * 2, sparse }], places: true, baked: new Date().toISOString() };
    await post('manifest.json', JSON.stringify(manifest));
    log(`done: ${N * N} + ${N1 * N1} + 1 tiles in ${Math.round((performance.now() - t0) / 1000)} s`);
    return manifest;
}
