// The scene player (0.71): a list of camera shots with captions and fades, the controls held, the screen cleared.
// play({ shots, onEnd }) — a shot: { len, eye: [from, to], look: [from, to] (world points, or functions of k), text,
// title: [large, small] (a card), map/spawn (cut to another map in the black first), start(), step(k, dt), fade: seconds of black at each end (0.5) }.
// A tap or a key after a second and a half asks to skip; a second one within three seconds does.
import * as THREE from 'three';

const CSS = `
body.cinema > *:not(canvas):not(#cinema):not(#fade), body.cinema #minimap, body.cinema #minimap * { visibility: hidden !important; }
#cinema { position: fixed; inset: 0; z-index: 18; pointer-events: none; opacity: 0; transition: opacity .5s; }
#cinema.on { opacity: 1; }
#cinema i { position: absolute; left: 0; right: 0; height: 9vh; background: #000; } #cinema i:first-child { top: 0; } #cinema i:nth-child(2) { bottom: 0; }
#cinema b { position: absolute; inset: 0; background: #000; opacity: 0; }
#cinema p { position: absolute; left: 12%; right: 12%; bottom: calc(9vh + 14px); margin: 0; text-align: center; font: italic clamp(17px, 2.3vw, 27px)/1.4 Georgia, serif; color: #f6ecd2; text-shadow: 0 1px 3px #000, 0 0 12px #000; opacity: 0; transition: opacity .7s; }
#cinema h1 { position: absolute; left: 0; right: 0; top: 24%; margin: 0; text-align: center; font: normal clamp(34px, 7.6vw, 92px)/1.1 'IM Fell English SC', 'Cinzel', Georgia, serif; letter-spacing: .08em; color: #f3d88b; text-shadow: 0 2px 3px #000, 0 0 26px #f3a84a77; opacity: 0; transition: opacity 2s; }
#cinema h1 span { display: block; margin-top: .5em; font: italic clamp(17px, 2.8vw, 32px) Georgia, serif; letter-spacing: .12em; color: #fff0cc; } #cinema h1.on { opacity: 1; }
#cinema p.on { opacity: 1; } #cinema small { position: absolute; right: 18px; bottom: 2.6vh; font: 14px Georgia, serif; color: #cfc4a6; opacity: 0; transition: opacity .3s; } #cinema small.on { opacity: 1; }`;

/** Runs `fn` once the game is really being played. With no save the world behind the title is already a new game: a scene begun there
 *  hides the menu and never moves on, a black screen for ever (a first install of 0.71.0; found 2026-12-30). */
export function whenPlaying(fn, wait = 50) { const go = () => (document.body.classList.contains('title-on') ? setTimeout(go, 200) : fn()); setTimeout(go, wait); }

export function createCinema({ camera, world, arms = () => {} }) {
    let run = null, el = null, black, cap, skip, card, tapped = false;
    const e = new THREE.Vector3(), l = new THREE.Vector3(), a = new THREE.Vector3();
    const at = (v, k, out) => { if (typeof v === 'function') return out.copy(v(k)); if (Array.isArray(v)) { const n = v[1] ?? v[0]; return out.copy(v[0]).lerp(a.copy(n), k); } return out.copy(v); };
    function build() {
        const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
        el = document.createElement('div'); el.id = 'cinema'; el.append(document.createElement('i'), document.createElement('i'));
        black = document.createElement('b'); cap = document.createElement('p'); skip = document.createElement('small'); skip.textContent = 'Once more to skip'; card = document.createElement('h1'); el.append(cap, card, black, skip); document.body.append(el);
    }
    function begin(i) {
        const s = run.shots[i]; run.i = i; run.t = 0; run.ready = false; run.wait = 0;
        cap.classList.remove('on'); card.classList.remove('on');
        if (s.map && world.id !== s.map) { run.going = true; world.go(s.map, s.spawn ?? 'start', null, null, () => { if (run) run.going = false; }); } else run.going = false;
    }
    function end() { const r = run; run = null; el.classList.remove('on'); skip.classList.remove('on'); cap.classList.remove('on'); card.classList.remove('on'); black.style.opacity = 0; document.body.classList.remove('cinema'); arms(true); r.onEnd?.(r.skipped); }
    return {
        get on() { return !!run; }, get shot() { return run?.i ?? -1; },
        play({ shots, onEnd }) { if (!el) build(); run = { shots, onEnd, T: 0, ask: -9 }; tapped = false; black.style.opacity = 1; el.classList.add('on'); document.body.classList.add('cinema'); arms(false); begin(0); },
        tap() { if (run) tapped = true; },
        /** On to the next shot (the test scripts). */
        next() { if (run?.ready) run.t = 1e3; },
        /** The controls while a scene plays: nothing gets through. */
        hold(act) {
            if (!run) return act;
            const hit = act.keys?.length || act.strike || act.hop || act.jump || act.gather || tapped; tapped = false;
            if (hit && run.T > 1.5) { if (run.T - run.ask < 3 && run.T - run.ask > 0.25) run.skipped = true; else if (run.T - run.ask >= 3) run.ask = run.T; }
            const o = {}; for (const k in act) { const v = act[k]; o[k] = Array.isArray(v) ? [] : typeof v === 'boolean' ? false : typeof v === 'number' ? (/^(hotbar|classFav|skill)$/.test(k) ? -1 : 0) : k === 'move' ? { x: 0, y: 0 } : v; }
            return o;
        },
        /** After the game's own camera. */
        update(dt, map) {
            if (!run) return;
            run.T += dt; skip.classList.toggle('on', run.T - run.ask < 3);
            if (run.going || world.busy) { black.style.opacity = 1; return; }
            if (run.skipped) return end();
            const s = run.shots[run.i];
            if (!run.ready) { run.ready = true; s.start?.(map); }
            run.t += dt; const k = Math.min(1, run.t / s.len), f = s.fade ?? 0.5;
            s.step?.(k, dt, map);
            at(s.eye, k, e); at(s.look, k, l);
            if (map.heightAt && !s.free) e.y = Math.max(e.y, map.heightAt(e.x, e.z) + 0.4);
            camera.position.copy(e); camera.up.set(0, 1, 0); camera.lookAt(l);
            black.style.opacity = f ? Math.max(0, 1 - run.t / f, 1 - (s.len - run.t) / f) : 0;
            if (s.text && cap.textContent !== s.text) cap.textContent = s.text;
            if (s.title && card.dataset.t !== s.title[0]) { card.dataset.t = s.title[0]; card.textContent = s.title[0]; const u = document.createElement('span'); u.textContent = s.title[1] ?? ''; card.append(u); }
            card.classList.toggle('on', !!s.title && run.t > 1 && run.t < s.len - 2);
            cap.classList.toggle('on', !!s.text && run.t > 0.7 && run.t < s.len - 0.9);
            if (run.t >= s.len) { if (run.i + 1 < run.shots.length) begin(run.i + 1); else end(); }
        },
    };
}
