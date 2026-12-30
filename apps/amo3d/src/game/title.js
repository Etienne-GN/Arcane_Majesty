import { suspendAudio } from '../engine/sfx.js';
import { settings, onSettingChange } from '../engine/settings.js';
// Title screen & main menu (Phase 1.5). Rendered live: the camera drifts around Eldrin's tower in
// the vale's dusk mood, ARCANE MAJESTY rises in gold over the Arcane Majesty emblem, embers float up,
// and "Echoes of Stone" plays (it starts on the first key/tap — browsers block sound before that).
// Continue / New Game fly the camera down to Eldrin and hand over control.
import * as THREE from 'three';
import { checkForUpdate, openDownload, isPhone, VERSION, updateFrom } from './updates.js';
import { ELDRIN, toWorld } from '../content/eldrinVale.js';
import titleTrack from '../../media/title_echoes_of_stone.mp3?url';   // the master the user supplied
import sigilUrl from '../../media/title_sigil.webp?url';
import '@fontsource/im-fell-english-sc/400.css';   /* the album covers' lettering, for the title */

const VOLUME = 0.15;      // the title music plays at 15%
const PLAY_VOLUME = 0.01; // and stays at 1% once you are playing

// The emblem behind the title: the Arcane Majesty monogram, its ring and clouds (from the user's AM_LOGO.png, cut from
// its black ground and turned gold).
const SIGIL = `<img src="${sigilUrl}" alt="" draggable="false" style="width:100%;height:100%;object-fit:contain">`;

const CSS = `
#titlescreen { position: fixed; inset: 0; z-index: 20; font-family: 'Cinzel', Georgia, 'Times New Roman', serif; color: #f3e2b0;
    background: radial-gradient(ellipse at 50% 55%, transparent 35%, #0a0610cc 100%), linear-gradient(180deg, #3a1a4a55, #ff8a3a22 55%, #10081888);
    transition: opacity 1.4s; overflow: hidden; user-select: none; }
#titlescreen.gone { opacity: 0; pointer-events: none; }
#titlescreen .sigil { position: absolute; left: 50%; top: 36%; width: min(66vh, 84vw); aspect-ratio: 1024 / 907; transform: translate(-50%, -50%);
    opacity: .3; animation: glow 7s ease-in-out infinite; filter: drop-shadow(0 0 10px #f3a84a88); pointer-events: none;
    transition: top .8s ease, width .8s ease; }
@keyframes glow { 50% { opacity: .42; filter: drop-shadow(0 0 22px #f3c86aaa); } }
#titlescreen.from-intro .sigil { top: 50%; }
#titlescreen.lit .sigil { transition: top 1.8s cubic-bezier(.45,0,.2,1), width .8s ease; }
#titlescreen h1 { position: absolute; left: 0; right: 0; top: 30%; margin: 0; text-align: center; font-weight: normal; font-family: 'IM Fell English SC', 'Cinzel', Georgia, serif;
    font-size: clamp(38px, 9vw, 108px); letter-spacing: .1em; text-indent: .1em;
    background: linear-gradient(180deg, #fff3c4 0%, #f3d88b 40%, #b8862e 75%, #6e4a14 100%); -webkit-background-clip: text; background-clip: text;
    color: transparent; filter: drop-shadow(0 2px 2px #000) drop-shadow(0 0 22px #f3a84a66);
    opacity: 0; transform: translateY(24px); transition: opacity 2.6s ease, transform 3s ease; }
#titlescreen.lit h1 { opacity: 1; transform: none; }
#titlescreen .sub { position: absolute; left: 0; right: 0; top: calc(30% + clamp(52px, 11vw, 128px)); text-align: center;
    letter-spacing: .5em; text-indent: .5em; font-size: clamp(11px, 1.6vw, 16px); color: #e8d6a8; opacity: 0; transition: opacity 2s 1.2s; }
#titlescreen.lit .sub { opacity: .85; }
#titlescreen .press { position: absolute; left: 0; right: 0; bottom: 18%; text-align: center; letter-spacing: .3em; font-size: calc(17px * var(--ui, 1));
    animation: breathe 2.4s ease-in-out infinite; }
@keyframes breathe { 50% { opacity: .35; } }
/* The menu (Phase 7 polish): Continue full width and gold, two even columns below, Credits as a quiet link. */
#titlescreen .menu { position: absolute; left: 50%; transform: translateX(-50%); bottom: 9%; width: min(560px, 90vw); display: none;
    grid-template-columns: 1fr 1fr; gap: 10px; }
#titlescreen.menu-on .menu { display: grid; }
#titlescreen.menu-on .press { display: none; }
#titlescreen .menu, #titlescreen .menu button { opacity: 1; visibility: visible; }
#titlescreen .menu button { padding: 12px 10px; font: calc(17px * var(--ui, 1)) Georgia, serif; letter-spacing: .2em; color: #f3e2b0; cursor: pointer;
    background: linear-gradient(180deg, #2a1c10d8, #120a06d8); border: 1px solid #f3d88b55; border-radius: 4px; transition: border-color .25s, box-shadow .25s, color .25s;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#titlescreen .menu button.primary { grid-column: 1 / -1; padding: 14px 10px; font-size: calc(19px * var(--ui, 1)); color: #1e1406;
    background: linear-gradient(180deg, #f6e3a4, #d2a64e); border-color: #fff0c0; box-shadow: 0 0 22px #f3a84a44; }
#titlescreen .menu button.link { grid-column: 1 / -1; justify-self: center; padding: 4px 14px; background: none; border: none; box-shadow: none;
    font-size: calc(14px * var(--ui, 1)); letter-spacing: .3em; color: #e8d6a8; opacity: .75; }
#titlescreen .menu button:hover, #titlescreen .menu button:focus { border-color: #f3d88b; box-shadow: 0 0 18px #f3a84a55; outline: none; color: #fff6d8; }
#titlescreen .menu button.primary:hover, #titlescreen .menu button.primary:focus { color: #1e1406; box-shadow: 0 0 28px #f3c84a88; }
#titlescreen .menu button.link:hover, #titlescreen .menu button.link:focus { box-shadow: none; opacity: 1; text-decoration: underline; }
/* With the menu up, the title glides to the top and shrinks so nothing overlaps. */
#titlescreen h1 { transition: opacity 2.6s ease, transform 3s ease, top .8s ease, font-size .8s ease; }
#titlescreen.menu-on h1 { top: 8%; font-size: clamp(28px, 5vw, 64px); }
#titlescreen.menu-on .sub { opacity: 0; }
#titlescreen.menu-on .sigil { top: 26%; width: min(36vh, 50vw); }
@media (min-height: 700px) and (min-aspect-ratio: 1/1) {   /* a tall desktop screen: one centred column */
    #titlescreen .menu { width: 340px; grid-template-columns: 1fr; bottom: 10%; }
}
@media (max-height: 560px) {   /* a phone on its side */
    #titlescreen.menu-on h1 { top: 5%; font-size: clamp(24px, 4.2vw, 44px); }
    #titlescreen .menu { bottom: 4%; width: min(520px, 62vw); gap: 7px; }
    #titlescreen .menu button { padding: 9px 8px; }
    #titlescreen .menu button.primary { padding: 10px 8px; }
    #titlescreen .panel { bottom: 4%; max-height: 80vh; overflow-y: auto; }
}
#titlescreen .panel { position: absolute; left: 50%; bottom: 12%; transform: translateX(-50%); width: min(520px, 90vw); padding: 18px 22px; display: none;
    background: #120a06e6; border: 1px solid #f3d88b66; border-radius: 6px; font: calc(16px * var(--ui, 1))/1.6 Georgia, serif; color: #eee6d2; text-align: center; }
#titlescreen .panel.on { display: block; }
#titlescreen .panel button { margin-top: 12px; }
/* New Game: the heroes side by side, then the hero's stories beside their face */
html body #titlescreen .panel.wide { width: min(800px, 94vw); box-sizing: border-box; }
#titlescreen .heroes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
html body #titlescreen .panel button.choice.hero { margin: 4px 0; padding: 8px; text-align: center; display: flex; flex-direction: column; align-items: center; }
html body #titlescreen .panel .hero .ct { font-size: calc(18px * var(--ui, 1)); }
html body #titlescreen:has(.panel.wide.on) h1 { opacity: 0; transition: none; }
#titlescreen .face { display: grid; place-items: center; width: 100%; aspect-ratio: 1; max-height: 38vh; box-sizing: border-box; background: #1c1420 center / cover no-repeat; border: 1px solid #f3d88b44; border-radius: 4px; font-size: 48px; color: #f3d88b88; }
#titlescreen .hero .face { margin-bottom: 6px; }
#titlescreen .stories { display: grid; grid-template-columns: minmax(110px, 28%) 1fr; gap: 16px; align-items: center; text-align: left; }
#titlescreen .cg { display: block; font-size: calc(12px * var(--ui, 1)); letter-spacing: .14em; color: #c8a870; }
html body #titlescreen .panel button.choice:disabled { opacity: .5; cursor: default; transform: none; box-shadow: none; }
@media (max-height: 560px) { html body #titlescreen .panel.wide { max-height: 92vh; padding: 10px 18px; } #titlescreen .hero .face { max-height: 30vh; } html body #titlescreen .panel.wide .back { margin-top: 6px; } }
@media (max-aspect-ratio: 1/1) { #titlescreen .heroes { grid-template-columns: 1fr 1fr; } #titlescreen .stories { grid-template-columns: 1fr; } #titlescreen .stories .face { width: 40%; margin: 0 auto; } }
#titlescreen .ember { position: absolute; bottom: -10px; width: 3px; height: 3px; border-radius: 50%; background: #ffb060; box-shadow: 0 0 6px #ff8a2a;
    animation: rise linear forwards; }
@keyframes rise { to { transform: translate(var(--dx), -105vh); opacity: 0; } }
body.title-on .hud, body.title-on #hotbar, body.title-on #skills, body.title-on #touch, body.title-on #hands, body.title-on #floaters { display: none !important; }`;

// coverShot(time, outPos, outLook) → true: the open world's shot (the Eldoria's Prophecy cover — the Citadel over the gorge).
export function createTitle({ camera, hasSave, quality, onStart, onNewGame, onQuality, onOptions, onSlots, continueLabel = 'CONTINUE', coverShot = null, ready = null, unlocked = () => true }) {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.append(style);
    const root = document.createElement('div');
    root.id = 'titlescreen';
    const sigil = document.createElement('div'); sigil.className = 'sigil'; sigil.innerHTML = SIGIL;   // static markup
    const h1 = document.createElement('h1'); h1.textContent = 'Arcane Majesty';   /* small caps: tall A and M, as on the covers */
    const sub = document.createElement('div'); sub.className = 'sub'; sub.textContent = '';   // no subtitle: Eldoria's Prophecy is a campaign (chosen in New Game), not the game's name
    const press = document.createElement('div'); press.className = 'press'; press.textContent = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).get('touch') === '1' ? 'TAP TO BEGIN' : 'PRESS ANY KEY';
    const menu = document.createElement('div'); menu.className = 'menu';
    const panel = document.createElement('div'); panel.className = 'panel';
    root.append(sigil, h1, press, menu, panel);
    document.body.append(root);
    document.body.classList.add('title-on');   // the game HUD waits until you play
    let booting = false;   /* (the loading screen still up: no key or tap wakes the menu under it — a Continue then would be lost when it lifts) */
    if (document.getElementById('boot') && window.__bootOut) {   /* the loading logo (index.html) is centred: the title's starts there, and rises as the name comes */
        root.classList.add('from-intro');
        booting = true;
        let ok = 0, last = performance.now();
        const T0 = last;   /* (a device never smooth ten frames running: the loading screen lifts after 45 s anyway, as in main.js) */
        const smooth = () => { const now = performance.now(); ok = now - last < 70 ? ok + 1 : 0; last = now; if (ok >= 10 || now - T0 > 45000) window.__bootOut(); else requestAnimationFrame(smooth); };   /* (the title drawn smoothly ten frames running: the loading screen may lift) */
        requestAnimationFrame(smooth);
        addEventListener('boot-out', () => { booting = false; root.classList.add('lit'); setTimeout(() => root.classList.remove('from-intro'), 500); }, { once: true });
    } else { document.body.classList.add('booted'); document.getElementById('boot')?.remove(); requestAnimationFrame(() => root.classList.add('lit')); }

    const music = new Audio(titleTrack);
    onSettingChange(k => { if (k !== 'music') return; music.volume = (stage === 'flying' || !active ? PLAY_VOLUME : VOLUME) * settings.music; });
    music.loop = true;
    // In the background (the app switched away, the phone locked) the music stops; back, it plays on where it was.
    let bgPlaying = false;
    const toBackground = hidden => { if (hidden) { bgPlaying = !music.paused; music.pause(); suspendAudio(true); } else { suspendAudio(false); if (bgPlaying) music.play().catch(() => {}); } };
    document.addEventListener('visibilitychange', () => toBackground(document.hidden));
    if (window.Capacitor?.isNativePlatform?.()) import('@capacitor/app').then(({ App }) => { App.addListener('pause', () => toBackground(true)); App.addListener('resume', () => toBackground(false)); });
    music.volume = 0;
    let active = true, stage = 'press', t = 0, flight = null;

    const button = (label, fn, disabled = false) => {
        const b = document.createElement('button');
        b.textContent = label;
        b.disabled = disabled;
        b.onclick = fn;
        menu.append(b);
        return b;
    };
    function showPanel(lines) {
        panel.textContent = '';
        for (const l of lines) { const p = document.createElement('div'); p.textContent = l; panel.append(p); }
        const back = document.createElement('button');
        back.textContent = 'BACK';
        back.style.cssText = 'padding:7px 20px;font:calc(15px * var(--ui, 1)) Georgia,serif;letter-spacing:.15em;color:#f3e2b0;background:#2a1c10;border:1px solid #f3d88b66;cursor:pointer';
        back.onclick = () => { panel.classList.remove('on', 'wide'); menu.style.display = ''; };
        panel.append(back);
        panel.classList.add('on');
        menu.style.display = 'none';
    }
    // New Game (2026-12-30, the user): first who you play, then that hero's stories: the origin story first, the others locked
    // until it is finished. An origin not written yet cannot be played, so it locks nothing.
    const HEROES = [
        { id: 'eldrin', name: 'Eldrin', sub: 'The mage of Thaloria', stories: [
            { id: 'youth', origin: true, title: "Eldrin's Campaign", sub: 'The College, a sister, a friend, and a master nobody trusts. (Chapter one)' },
            { id: 'eldrin', title: "Eldoria's Prophecy", sub: 'Fifteen years later: the vision, the road, the Heartstone', needs: 'youth' }] },
        { id: 'seraphina', name: 'Seraphina', sub: 'The Queen of Carnage', stories: [
            { origin: true, title: "Seraphina's Campaign", soon: true },
            { id: 'seraphina', title: 'A Tapestry of Souls', sub: 'The Great Darkness, from near Ravenspire in Nythoria' }] },
        { id: 'anya', name: 'Anya', sub: 'The Void-Echo', stories: [
            { origin: true, title: "Anya's Campaign", soon: true },
            { id: 'anya', title: 'A Tapestry of Souls', sub: 'The Great Darkness, from near Ravenspire in Nythoria' }] },
    ];
    const face = id => `<span class="face"${id ? ` style="background-image:url(./portraits/hero_${id}.webp)"` : ''}>${id ? '' : '+'}</span>`;
    const open = (heading, wide) => {
        panel.textContent = ''; panel.classList.toggle('wide', !!wide);
        const h = document.createElement('div'); h.className = 'ph'; h.textContent = heading; panel.append(h);
        panel.classList.add('on'); menu.style.display = 'none'; panel.scrollTop = 0;
    };
    const backTo = fn => { const b = document.createElement('button'); b.className = 'back'; b.textContent = 'BACK'; b.onclick = fn; panel.append(b); };
    function showNewGame() {
        open('WHO WILL YOU PLAY?', true);
        const row = document.createElement('div'); row.className = 'heroes'; panel.append(row);
        const card = (name, sub, id, fn) => {
            const b = document.createElement('button'); b.className = 'choice hero';
            b.innerHTML = `${face(id)}<span class="ct"></span><span class="cs"></span>`;
            b.querySelector('.ct').textContent = name; b.querySelector('.cs').textContent = sub; b.onclick = fn; row.append(b); return b;
        };
        const first = HEROES.map(h => card(h.name, h.sub, h.id, () => showStories(h)))[0];
        card('Your Own Hero', 'Made in the Forge', null, () => onNewGame('hero'));
        backTo(() => { panel.classList.remove('on', 'wide'); menu.style.display = ''; });
        first.focus();
    }
    function showStories(h) {
        open(h.name.toUpperCase(), true);
        const box = document.createElement('div'); box.className = 'stories'; box.innerHTML = `${face(h.id)}<div class="list"></div>`; panel.append(box);
        const list = box.lastChild; let first = null;
        for (const s of h.stories) {
            const shut = s.soon || (s.needs && !unlocked(s.needs));
            const b = document.createElement('button'); b.className = 'choice'; b.disabled = !!shut;
            b.innerHTML = '<span class="cg"></span><span class="ct"></span><span class="cs"></span>';
            b.querySelector('.cg').textContent = s.soon ? 'Origin story · still to be written' : s.origin ? 'Origin story' : shut ? 'Locked' : 'Campaign';
            b.querySelector('.ct').textContent = s.title;
            b.querySelector('.cs').textContent = s.soon ? '' : shut ? `Finish ${h.stories.find(o => o.id === s.needs).title} to unlock it` : s.sub;
            b.onclick = () => onNewGame(s.id); list.append(b); if (!shut) first ??= b;
        }
        backTo(() => showNewGame());
        first?.focus();
    }
    const cont = button(continueLabel, () => start(), !hasSave);
    cont.classList.add('primary');
    const newGame = button('NEW GAME', () => showNewGame());
    if (!hasSave) newGame.classList.add('primary');   // nothing to continue: New Game is the main action
    button('SAVES', () => onSlots?.());
    // The Workshop: the makers' pages — the Forge (heroes, and every NPC of the game to look at and leave notes on),
    // the Bestiary (every creature, with notes), the Land Editor (the regions). Notes and edits save only through the
    // dev server (npm run dev on the PC); on a phone the pages open to look.
    function showWorkshop() {
        panel.textContent = '';
        const head = document.createElement('div'); head.textContent = 'THE WORKSHOP'; head.style.cssText = 'letter-spacing:.3em;margin-bottom:10px;color:#f3d88b';
        panel.append(head);
        // The Sculptor and the Land Editor are makers' tools for the dev server only (npm run dev): never in a build
        // (phone, desktop) — vite.config.js leaves their pages out of the build too.
        const pages = [['THE LIBRARY', 'Every creature, person, object and item — by class, with notes; dress anyone, shape anything', 'library.html']];   /* (the Forge: the hero creator only now, opened by New game — 2026-12-09) */
        if (import.meta.env.DEV) pages.push(['THE SCULPTOR', 'The models and the characters: bodies, layers, sculpted by hand — and dressed', 'sculptor.html'], ['THE LAND EDITOR', 'The regions: paint, place, test', 'editor.html']);
        for (const [label, sub, href] of pages) {
            const b = document.createElement('button');
            b.innerHTML = `${label}<br><small style="letter-spacing:.05em;opacity:.75;font-size:.72em">${sub}</small>`;
            b.style.cssText = 'display:block;width:100%;margin:6px 0;padding:9px 10px;font:calc(16px * var(--ui, 1)) Georgia,serif;letter-spacing:.18em;color:#f3e2b0;background:linear-gradient(180deg,#2a1c10d8,#120a06d8);border:1px solid #f3d88b55;border-radius:4px;cursor:pointer';
            b.onclick = () => { location.href = href; };
            panel.append(b);
        }
        if (isPhone()) { const n = document.createElement('div'); n.textContent = 'Notes and edits save only from the dev server on the PC.'; n.style.cssText = 'opacity:.7;font-size:.85em;margin-top:6px'; panel.append(n); }
        const back = document.createElement('button'); back.textContent = 'BACK';
        back.style.cssText = 'margin-top:10px;padding:7px 20px;font:calc(15px * var(--ui, 1)) Georgia,serif;letter-spacing:.15em;color:#f3e2b0;background:#2a1c10;border:1px solid #f3d88b66;cursor:pointer';
        back.onclick = () => { panel.classList.remove('on', 'wide'); menu.style.display = ''; };
        panel.append(back);
        panel.classList.add('on'); menu.style.display = 'none';
        panel.querySelector('button')?.focus();
    }
    button('WORKSHOP', () => showWorkshop());
    button('OPTIONS', () => onOptions?.());
    const credits = button('CREDITS', () => showPanel(['ARCANE MAJESTY', 'A world told first in music — the albums are the canon.', ' ',
        'CREATED, DIRECTED AND PRODUCED BY', 'Etienne Gagne Nadeau', 'Thomas Gagne', ' ',
        'PROMPTS', 'Etienne Gagne Nadeau', ' ',
        'MUSIC', 'Eldoria\'s Prophecy — "Echoes of Stone"', 'Made with Suno', ' ',
        'BUILT WITH', 'Claude (Anthropic) — code written from the directors\' prompts', 'Three.js · Vite · Capacitor', ' ',
        'Every model, effect and landscape here is built in code: no borrowed art.']));
    credits.classList.add('link');
    const howto = button('HOW TO PLAY', () => { location.href = 'manual.html'; });   // the player's manual (manual.html)
    howto.classList.add('link');
    // A newer release on GitHub (phone builds made by CI only): offer it under the menu.
    if (isPhone() && (VERSION !== 'dev' || updateFrom() === 'server')) checkForUpdate().then(u => {
        if (!u) return;
        const up = button(u.title ? 'UPDATE — NEW BUILD' : `UPDATE — VERSION ${u.version}`, () => openDownload(u));
        up.classList.add('link'); up.style.color = '#ffd76a';
    });
    if (!hasSave) cont.style.display = 'none';   // no save yet: no Continue at all

    function wake() {
        if (stage !== 'press' || booting) return;
        stage = 'menu';
        root.classList.add('menu-on');
        // the tap (or key) that woke the menu only shows it: its click, landing on the button now under the finger, is swallowed
        const until = performance.now() + 500, eat = e => { if (performance.now() < until) { e.stopPropagation(); e.preventDefault(); } else removeEventListener('click', eat, true); };
        addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 600);
        music.play().catch(() => {});
        (hasSave ? cont : menu.children[1]).focus();
    }
    addEventListener('keydown', wake);
    addEventListener('pointerdown', wake);
    addEventListener('gamepadconnected', wake);

    // Embers drifting past.
    const emberTimer = setInterval(() => {
        if (!active) return;
        const e = document.createElement('div');
        e.className = 'ember';
        e.style.left = `${Math.random() * 100}%`;
        e.style.setProperty('--dx', `${(Math.random() - 0.5) * 160}px`);
        e.style.animationDuration = `${7 + Math.random() * 7}s`;
        root.append(e);
        setTimeout(() => e.remove(), 15000);
    }, 260);

    let fade = null;
    function start() {
        if (stage === 'flying') return;
        stage = 'flying';
        root.classList.add('gone');
        flight = { t: 0, ok: 0, after: 0 };
        fade ??= Object.assign(document.createElement('div'), { id: 'titlefade' });
        fade.style.cssText = 'position:fixed;inset:0;background:#07060b;opacity:0;pointer-events:none;z-index:40;display:grid;place-items:center';
        /* (2026-12-06, the user: Continue before the world was loaded showed an empty world, the old buttons, no logo) — at
           black, the loading sigil until the world round you is ready; the HUD hidden and the creatures blind till then */
        fade.innerHTML = '<div style="text-align:center"><img src="./media/title_sigil.webp" alt="" style="width:min(52vh,70vw);opacity:.9;filter:drop-shadow(0 0 18px #c9a2ff55)"><div style="margin-top:3vh;font:16px Georgia,serif;letter-spacing:.2em;color:#cdb98a;opacity:.75">Loading the world…</div></div>';
        document.getElementById('boot')?.remove();   /* (the loading screen, if still fading out: un-booted it would come back over the fade) */
        document.body.classList.remove('booted');
        document.body.append(fade);
    }

    // The cinematic: a slow eased swing around the tower, looking up at it.
    const T = ELDRIN.T, look = new THREE.Vector3();
    function shot(time, out) {
        if (coverShot?.(time, out, look)) return out;
        const a = Math.sin(time * 0.045) * 0.75;   // swing back and forth across the vale
        const p = toWorld(Math.sin(a) * 40, -Math.cos(a) * 40);
        out.set(p.x, ELDRIN.TY + 13 + Math.sin(time * 0.11) * 1.5, p.z);
        look.set(T.x, ELDRIN.TY + 16 + Math.sin(time * 0.07) * 1.2, T.z);
        return out;
    }

    // Returns true while the title owns the camera.
    function update(dt, gameCamera) {
        if (!active) return false;
        t += dt;
        if (stage !== 'flying') {
            shot(t, camera.position);
            camera.lookAt(look);
            if (stage === 'menu') music.volume = Math.min(VOLUME * settings.music, music.volume + dt * 0.25);
            return true;
        }
        // A fade to black and back on Eldrin (asked 2026-11-21: in the open world the camera's flight from the tower
        // swept across the land) — the title's shot drifts on while it darkens; at black the game camera takes over.
        const OUT = 0.4, HOLD = 0.53;
        // at black: hold (the sigil) until the world is ready ten frames running, then Eldrin, ten frames of play, the fade-in
        const holding = flight.t >= OUT && !document.body.classList.contains('booted');
        if (holding) {
            flight.t = OUT;
            flight.ok = !ready || ready() ? flight.ok + 1 : 0;
            if (flight.ok >= 10 && !flight.started) { flight.started = true; document.body.classList.remove('title-on'); onStart(); gameCamera.update(dt); }   // Eldrin appears (still behind the black)
            if (flight.started && ++flight.after >= 10) document.body.classList.add('booted');   // the HUD, then the fade-in
        } else flight.t += dt / 1.5;
        const k = Math.min(1, flight.t);
        const img = fade.firstChild; if (img) img.style.opacity = holding ? '1' : '0';
        gameCamera.update(dt);   // keeps the game camera's target fresh
        if (k < OUT) { shot(t, camera.position); camera.lookAt(look); }
        else if (flight.started) { camera.position.copy(gameCamera.position); camera.lookAt(gameCamera.target); }
        fade.style.opacity = String(k < OUT ? k / OUT : k < HOLD ? 1 : 1 - (k - HOLD) / (1 - HOLD));
        music.volume = Math.max(PLAY_VOLUME, VOLUME * (1 - k)) * settings.music;
        if (k >= 1) {
            active = false;
            clearInterval(emberTimer);
            removeEventListener('keydown', wake);
            removeEventListener('pointerdown', wake);
            setTimeout(() => root.remove(), 1500); fade?.remove();
        }
        return true;
    }

    // Where the world's mood and shadows centre while the title shows: the foot of the tower.
    const fp = toWorld(0, -9);
    const focus = new THREE.Vector3(fp.x, ELDRIN.TY, fp.z);
    return { update, get active() { return active; }, get holding() { return stage === 'flying' && !!flight && flight.t >= 0.4; }, start, wake, music, focus, showNewGame };   /* (holding: at black, the world loads round the hero) */
}
