// The far land (src/engine/farLand.js): all the world's high ground, coarse, read from the baked land (public/land/<id>/)
// → public/far/<id>.land. Runs at the end of npm run bake-land; alone: node tools/bake_far.mjs (a second, no browser).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
const id = process.argv[2] ?? 'eldoria', root = fileURLToPath(new URL('../public/', import.meta.url)), dir = `${root}land/${id}/`;
const M = JSON.parse(readFileSync(dir + 'manifest.json')), BN = M.seg + 1, BT = BN * BN * 5, PER = 6, ST = M.seg / PER, N = M.nt * PER + 1, LOW = 52;   // PER cells a tile (~21 m); what lies lower than LOW is not kept
const cm = v => (v <= 30000 ? v : 30000 + (v - 30000) * 10);   // (stream.js packH: 10 cm a unit over 300 m)
const H = new Float32Array(N * N).fill(-999), C = new Uint8Array(N * N * 3), NB = Math.ceil(M.nt / M.bb);
for (let bz = 0; bz < NB; bz++) for (let bx = 0; bx < NB; bx++) {
    const u = gunzipSync(readFileSync(`${dir}b_${bx}_${bz}.land`)), dv = new DataView(u.buffer, u.byteOffset, u.length);
    for (let j = 0; j < M.bb; j++) for (let i = 0; i < M.bb; i++) {
        const tx = bx * M.bb + i, tz = bz * M.bb + j; if (tx >= M.nt || tz >= M.nt) continue;
        const o = (j * M.bb + i) * BT, h = new Int16Array(BN * BN), c = new Uint8Array(BN * BN * 3);
        for (let r = 0; r < BN; r++) for (let q = 0; q < BN; q++) { const k = r * BN + q; h[k] = (q ? h[k - 1] : r ? h[k - BN] : 0) + dv.getInt16(o + k * 2, true); for (let p = 0; p < 3; p++) c[k * 3 + p] = ((q ? c[(k - 1) * 3 + p] : r ? c[(k - BN) * 3 + p] : 0) + u[o + BN * BN * (2 + p) + k]) & 255; }
        for (let r = 0; r <= PER; r++) for (let q = 0; q <= PER; q++) {   /* its true height (the near land's far tiles have the same points: no jump where one takes over from the other); its colour, the mean round it */
            const R = r * ST, Q = q * ST, g = (tz * PER + r) * N + tx * PER + q; let n = 0; const s = [0, 0, 0];
            for (let a = Math.max(0, R - 6); a <= Math.min(BN - 1, R + 6); a += 2) for (let b = Math.max(0, Q - 6); b <= Math.min(BN - 1, Q + 6); b += 2) { const k = a * BN + b; n++; for (let p = 0; p < 3; p++) s[p] += c[k * 3 + p]; }
            const y = cm(h[R * BN + Q]) / 100; if (y > H[g]) { H[g] = y; for (let p = 0; p < 3; p++) C[g * 3 + p] = s[p] / n; }
        }
    }
}
const out = new Uint8Array(8 + N * N * 5), dv = new DataView(out.buffer); dv.setUint32(0, N, true); dv.setFloat32(4, M.tile / PER, true); let kept = 0;
for (let k = 0; k < N * N; k++) { const i = k % N, j = (k / N) | 0; let near = false; for (let b = -1; b <= 1 && !near; b++) for (let a = -1; a <= 1; a++) { const x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < N && z < N && H[z * N + x] > LOW) { near = true; break; } }
    if (!near) { dv.setInt16(8 + k * 2, -32768, true); continue; } kept++; dv.setInt16(8 + k * 2, Math.round(Math.max(-20, H[k]) * 10), true); for (let p = 0; p < 3; p++) out[8 + N * N * (2 + p) + k] = C[k * 3 + p] & 0xfc; }
const gz = gzipSync(out, { level: 9 }); mkdirSync(root + 'far', { recursive: true }); writeFileSync(`${root}far/${id}.land`, gz);
console.log(`far land: ${N}×${N}, ${kept} points kept, highest ${H.reduce((a, b) => Math.max(a, b)).toFixed(0)} m, ${(gz.length / 1024).toFixed(0)} KB`);
