// The land, baked (2026-12-10, the user's Galaxy S8 took minutes working the open world's ground out at start): every
// tile's heights and colours at the finest detail, worked out here once (dev server, tools/bake_land.mjs) and saved
// in public/land/<id>/ as gzipped blocks of 8×8 tiles; the game (engine/stream.js) reads them instead of working the land
// out. Rebake after any change to the land — the release protocol does it (docs/3d/RELEASES.md). Deterministic: the
// same land gives the same bytes, so git shows whether a rebake changed anything.
export async function bakeLand(map, id, log = () => {}) {
    const L = map.landBake; if (!L) throw new Error('no land to bake on this map');
    L.off(true);   // (the land worked out live, never read back from an older bake)
    const NB = Math.ceil(L.nt / L.bb), BTILE = (L.seg + 1) ** 2 * 5, t0 = performance.now();
    const post = (file, body) => fetch(`/api/landbake?file=${id}/${file}`, { method: 'POST', body }).then(r => { if (!r.ok) throw new Error(`post ${file}: ${r.status}`); });
    let n = 0, bytes = 0;
    for (let bz = 0; bz < NB; bz++) for (let bx = 0; bx < NB; bx++) {
        const block = new Uint8Array(L.bb * L.bb * BTILE);
        for (let j = 0; j < L.bb; j++) for (let i = 0; i < L.bb; i++) {
            const tx = bx * L.bb + i, tz = bz * L.bb + j;
            if (tx < L.nt && tz < L.nt) block.set(L.encodeTile(tx, tz), (j * L.bb + i) * BTILE);
        }
        const gzip = async u => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
        const gz = await gzip(block);
        await post(`b_${bx}_${bz}.land`, gz);
        // the block's trees: 64 offsets, then each tile's (engine/stream.js treeSlice)
        const parts = []; for (let j = 0; j < L.bb; j++) for (let i = 0; i < L.bb; i++) { const tx = bx * L.bb + i, tz = bz * L.bb + j; parts.push(tx < L.nt && tz < L.nt ? L.encodeTrees(tx, tz) : new Uint8Array(0)); }
        const head = L.bb * L.bb * 4, trees = new Uint8Array(head + parts.reduce((a, p) => a + p.length, 0)), dv = new DataView(trees.buffer);
        let off = head; parts.forEach((p, i) => { dv.setUint32(i * 4, off, true); trees.set(p, off); off += p.length; });
        const tgz = await gzip(trees);
        await post(`t_${bx}_${bz}.land`, tgz);
        bytes += gz.length + tgz.length; n++;
        log(`block ${n}/${NB * NB} (${bx},${bz}) ${(gz.length / 1024).toFixed(0)} KB · ${((performance.now() - t0) / 1000).toFixed(0)} s`);
        await new Promise(r => setTimeout(r, 0));
    }
    if (map.landMemo) await fetch(`/api/landbake?file=memo/${id}_memo.json`, { method: 'POST', body: JSON.stringify(map.landMemo) }).then(r => { if (!r.ok) throw new Error('memo: ' + r.status); });   // (src/content/world/baked/)
    await post('manifest.json', JSON.stringify({ seg: L.seg, bb: L.bb, nt: L.nt, tile: L.tile, blocks: NB * NB, bytes }, null, 1));
    L.off(false);
    return { blocks: n, bytes, s: Math.round((performance.now() - t0) / 1000) };
}
