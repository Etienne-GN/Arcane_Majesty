// The frame loop: one variable-step tick (clamped to 0..50 ms) and one render per frame.
// `advance(seconds)` runs the same tick in fixed 1/30 s steps without drawing — for headless
// tests, where software rendering is far too slow to play in real time.
import * as THREE from 'three';
import { settings } from './settings.js';

export function startLoop({ renderer, tick, render }) {
    const timer = new THREE.Timer();
    let lastDrawn = -1e9;
    renderer.setAnimationLoop(now => {
        // the 30 fps cap (Options › Graphics): a frame skipped whole — no tick, no draw — till 1/30 s has passed (a little
        // early is fine: the display's frames are ~16.7 ms apart, this keeps every second one; every fourth at 120 Hz)
        if (settings.fpsCap > 0 && now - lastDrawn < 1000 / settings.fpsCap - 4) return;
        lastDrawn = now;
        timer.update(now);
        const H = globalThis.__hitch;
        if (!H?.on) { tick(Math.max(0, Math.min(timer.getDelta(), 0.05))); render(); return; }   // the first delta can be negative
        // the hitch recorder (tools/hitch_probe.mjs): each frame's tick and render, what streamed in, shaders and buffers new
        if (!H.wrapped) { H.wrapped = true; for (const fn of ['render', 'compile']) { const f0 = renderer[fn].bind(renderer); renderer[fn] = (...a) => { const n = renderer.info.programs?.length ?? 0, r = f0(...a); const d = (renderer.info.programs?.length ?? 0) - n; if (d && H.inTick) H.ev.push(['progsrc', fn + '+' + d, (new Error().stack ?? '').split('\n').slice(2, 6).map(l => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\/src\//, '').replace(/\?t=\d+/, '')).join(' < ')]); return r; }; } }
        const t0 = performance.now(), gap = t0 - (H.last ?? t0);
        H.inTick = true; tick(Math.max(0, Math.min(timer.getDelta(), 0.05))); H.inTick = false;
        const t1 = performance.now(); render(); const t2 = performance.now(), inf = renderer.info;
        const pr = inf.programs?.length ?? 0, ge = inf.memory.geometries, tx = inf.memory.textures;
        H.frames.push({ f: H.n = (H.n ?? 0) + 1, gap: Math.round(gap), tick: +(t1 - t0).toFixed(1), render: +(t2 - t1).toFixed(1), prog: pr - (H.pr ?? pr), geo: ge - (H.ge ?? ge), tex: tx - (H.tx ?? tx), calls: inf.render.calls, ev: H.ev.splice(0) });
        if (pr > (H.pr ?? pr)) H.frames.at(-1).ev.push(['progs', inf.programs.slice(H.pr).map(p => (p.cacheKey ?? '').split(',')[0] + (/shapeClip/.test(p.cacheKey ?? '') ? '+clip' : '')).join(',')]);
        H.pr = pr; H.ge = ge; H.tx = tx; H.last = performance.now();
        if (H.frames.length > 4000) H.frames.shift();
    });
    return {
        advance(seconds) {
            for (let i = 0; i < Math.round(seconds * 30); i++) tick(1 / 30);
            return true;
        },
    };
}
