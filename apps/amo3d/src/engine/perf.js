// Performance overlay (F3 or ?perf=1): real frames per second from wall-clock time (not the
// clamped game dt), worst frame time, draw calls, triangles, and the quality preset.
export function createPerf(renderer, quality) {
    const el = document.createElement('div');
    // one slim bar, centred along the top between the health bars and the menu (it was a box over the menu, and a second bar)
    el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:6px;z-index:6;pointer-events:none;font:calc(11px * var(--ui, 1))/1.4 monospace;'
        + 'color:#cfe;background:#0008;padding:3px 9px;border-radius:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:70vw;display:none';
    document.body.append(el);
    let on = new URLSearchParams(location.search).get('perf') === '1';
    let frames = 0, acc = 0, worst = 0, last = performance.now(), fps = 0;
    // (2026-11-28, the user: "the web version struggles to get 30 fps on low, the phone does 60") — which renderer the browser
    // draws with (a software one — SwiftShader, llvmpipe… — means the graphics card is not used: the browser's hardware
    // acceleration is off or blocked) and how many pixels each frame draws
    const gpu = (() => { try { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch { return '?'; } })();
    const software = /swiftshader|llvmpipe|software|basic render|microsoft basic|softpipe/i.test(gpu);
    const shortGpu = gpu.replace(/^ANGLE \((.*)\)$/, '$1').replace(/Direct3D.*$|vs_\d.*$/i, '').replace(/\s+/g, ' ').trim().slice(0, 48);
    if (software) setTimeout(() => {
        const w = document.createElement('div');
        w.style.cssText = 'position:fixed;left:50%;top:40px;transform:translateX(-50%);z-index:60;max-width:min(560px,92vw);padding:10px 14px;font:14px Georgia,serif;color:#ffe;background:#5a1a10ee;border:1px solid #ffb08a;border-radius:8px;text-align:center';
        w.textContent = `Your browser is drawing the game without the graphics card (${shortGpu}), so it will be slow. Turn on hardware acceleration in the browser's settings (Chrome: chrome://settings/system; Firefox: Settings › Performance), then restart it.`;
        w.onclick = () => w.remove(); document.body.append(w); setTimeout(() => w.remove(), 20000);
    }, 3000);

    // The frame's cost (2026-12-26): the game's own work, and the graphics card's (its clock, where the browser gives it —
    // else, only while sampling, the draw timed until the card is done). Nothing is timed while the bar is off.
    const gl = renderer.getContext(), timer = gl.getExtension('EXT_disjoint_timer_query_webgl2'), waiting = [], px = new Uint8Array(4);
    let tick0 = 0, cpu = 0, gpuMs = null, cpuMs = 0, samp = null, prevT = 0;
    const smooth = (a, b) => (a == null ? b : a + (b - a) * 0.1);

    return {
        gpuMode: timer ? 'gpu' : 'sync',
        tickStart() { tick0 = performance.now(); },
        // draw(render): the frame drawn, timed when the bar is shown or a sample is being taken
        draw(render) {
            if (!on && !samp) { render(); return; }
            const S = samp, f = { gpu: null, cpu: 0, frame: 0, calls: 0, tris: 0 }; let q = null;
            if (timer && waiting.length < 8) { q = gl.createQuery(); gl.beginQuery(timer.TIME_ELAPSED_EXT, q); }
            const r0 = performance.now(); render();
            const now = performance.now(); f.cpu = cpu = now - tick0; f.frame = now - prevT; prevT = now;
            if (q) { gl.endQuery(timer.TIME_ELAPSED_EXT); waiting.push({ q, f, S }); }
            else if (!timer && S) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); f.gpu = performance.now() - r0; }
            f.calls = renderer.info.render.calls; f.tris = renderer.info.render.triangles; cpuMs = smooth(cpuMs, cpu);
            const done = (g, s2) => { if (s2 && samp === s2) { s2.got.push(g); if (s2.got.length >= s2.n) { samp = null; s2.done(s2.got); } } };
            const odd = timer && gl.getParameter(timer.GPU_DISJOINT_EXT);
            while (waiting.length && gl.getQueryParameter(waiting[0].q, gl.QUERY_RESULT_AVAILABLE)) {
                const w = waiting.shift(); if (!odd) { w.f.gpu = gl.getQueryParameter(w.q, gl.QUERY_RESULT) / 1e6; gpuMs = smooth(gpuMs, w.f.gpu); }
                gl.deleteQuery(w.q); done(w.f, w.S);
            }
            if (!q) done(f, S);
        },
        // the next n frames' costs: [{ gpu, cpu, frame, calls, tris }]
        sample(n) { return new Promise(res => { samp = { n, got: [], done: res }; }); },
        extra: null,   // () => more to show (the open world's streaming)
        toggle() { on = !on; },
        set(v) { on = !!v; },
        get fps() { return fps; },
        frame() {
            const now = performance.now(), ms = now - last;
            last = now;
            frames++; acc += ms; worst = Math.max(worst, ms);
            if (acc >= 1000) {
                fps = (frames * 1000) / acc;
                const info = renderer.info.render;
                const more = this.extra?.();
                const c = renderer.domElement, px = ((c.width * c.height) / 1e6).toFixed(1);
                el.textContent = `${fps.toFixed(0)} fps · worst ${worst.toFixed(0)} ms · game ${cpuMs.toFixed(1)} ms${gpuMs == null ? '' : ` · gpu ${gpuMs.toFixed(1)} ms`} · ${info.calls} draws · ${(info.triangles / 1000).toFixed(0)}k tris · ${quality.name} · ${c.width}×${c.height} (${px} MP) · ${software ? 'SOFTWARE ' : ''}${shortGpu}${more ? ' · ' + more : ''}`;;
                frames = 0; acc = 0; worst = 0;
            }
            el.style.display = on ? 'block' : 'none';
        },
    };
}
