// What costs the GPU, by group (2026-12-10, the S8 pass: pixel load). Evaluated in the page (tools/headless.mjs "eval"):
// each frame's GPU time (EXT_disjoint_timer_query_webgl2), then every group of drawn things hidden in turn — by kind,
// material, transparency, name — and what the frame saves without it. Also the frame at half the pixels (how much of it
// is pixels at all). Returns { base, halfRes, groups: [[key, count, savedMs]] } sorted by what they cost.
(async () => {
    const r = __poc.renderer, gl = r.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const base = r.render.bind(r), pend = [], got = [], px = new Uint8Array(4);
    let depth = 0;
    r.render = (s, c) => {
        if (depth) return base(s, c);
        if (!ext) {   /* (no GPU timers — the S8: the render timed until the GPU is done, one pixel read back; includes sending the draws) */
            depth++; const t0 = performance.now();
            try { base(s, c); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } finally { got.push(performance.now() - t0); depth--; }
            return;
        }
        depth++; const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
        try { base(s, c); } finally { gl.endQuery(ext.TIME_ELAPSED_EXT); pend.push(q); depth--; }
        while (pend.length && gl.getQueryParameter(pend[0], gl.QUERY_RESULT_AVAILABLE)) { const p = pend.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) got.push(gl.getQueryParameter(p, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(p); }
    };
    const frame = () => new Promise(res => requestAnimationFrame(res));
    const measure = async (n = 24) => { for (let i = 0; i < 6; i++) await frame(); got.length = 0; while (got.length < n) await frame(); const s = got.slice().sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
    const scene = __poc.map.scene;
    const groups = new Map();
    scene.traverseVisible(o => {
        if (!(o.isMesh || o.isPoints || o.isSprite || o.isLine)) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        const kind = o.isPoints ? 'points' : o.isSprite ? 'sprite' : o.isLine ? 'line' : o.isInstancedMesh ? 'inst' : 'mesh';
        const nm = (o.name || m?.name || o.parent?.name || '').replace(/[0-9_]+$/, '').slice(0, 24);
        const key = kind + '·' + (m?.type?.replace('Material', '') ?? '?') + (m?.transparent ? '·T' : '') + (m?.depthWrite === false ? '·noZ' : '') + (m?.blending === 2 ? '·add' : '') + (m?.side === 2 ? '·2s' : '') + ' ' + nm;   /* (no template literals: systemd-run eats ${…} in arguments) */
        (groups.get(key) ?? groups.set(key, []).get(key)).push(o);
    });
    const all = await measure(40);
    const pr = r.getPixelRatio(); r.setPixelRatio(pr * Math.SQRT1_2); const half = await measure(30); r.setPixelRatio(pr);
    const out = [];
    for (const [key, list] of groups) {
        const masks = list.map(o => o.layers.mask); for (const o of list) o.layers.set(31);
        const t = await measure(16);
        list.forEach((o, i) => { o.layers.mask = masks[i]; });
        out.push([key, list.length, +(all - t).toFixed(3)]);
    }
    r.render = base;
    out.sort((a, b) => b[2] - a[2]);
    const cam = __poc.camera.position;
    return { mode: ext ? 'gpu' : 'sync', at: [Math.round(cam.x), Math.round(cam.z)], base: +all.toFixed(3), halfPixels: +half.toFixed(3), calls: r.info.render.calls, groups: out.slice(0, 18) };
})()
