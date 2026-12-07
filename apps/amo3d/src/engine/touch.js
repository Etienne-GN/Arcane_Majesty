// On-screen controls for phones and tablets (Phase 7 rework). Shown on touch devices (or ?touch=1).
//   left half   — a floating joystick; push it past its ring to sprint
//   right half  — drag to turn the camera, pinch to zoom
//   bottom right — the action cluster under the right thumb: FIRE (big), HIT, HOP, BLINK and SIGHT once learned; style skills beside it
//   top left    — compact bars, then the hotbar (consumables)
//   top right   — the minimap (tap: world map), the clock, and one MENU button that opens a sheet of
//                 big tiles: Satchel, Hero, Map, Journal, Codex, Aetheric Tear
// Everything steps aside while a menu or a conversation is open.
const MODALS = '#inv.open,#sheet.open,#journal.open,#codex.open,#shop.open,#chest.open,#camp.open,#worldmap.open,#dlg.open,#travel.open,#tmenu.open,#bounty.open,#options.open,#book.open,#skillbook.open,#pause.open';

export function createTouchControls({ input, cam }) {
    const forced = new URLSearchParams(location.search).get('touch') === '1';
    if (!forced && !matchMedia('(pointer: coarse)').matches) return null;

    const u = v => `calc(${v}px * var(--ui, 1))`;
    const css = document.createElement('style');
    css.textContent = `
        #touch { position: fixed; inset: 0; z-index: 5; touch-action: none; user-select: none; -webkit-user-select: none; }
        #touch .stick { position: absolute; width: 132px; height: 132px; margin: -66px 0 0 -66px; border-radius: 50%;
            border: 2px solid #eee6d255; background: #0003; display: none; }
        #touch .stick.run { border-color: #8fd16a; box-shadow: 0 0 16px #8fd16a66; }
        #touch .knob { position: absolute; left: 50%; top: 50%; width: 54px; height: 54px; margin: -27px 0 0 -27px; border-radius: 50%; background: #eee6d2aa; }
        #touch .btn { position: absolute; border-radius: 50%; display: grid; place-items: center; color: #fff6e0;
            font: ${u(15)} Georgia, serif; letter-spacing: .08em; border: 2px solid #f3d88bcc; background: #0b0a10a8; box-shadow: 0 2px 8px #0008; }
        #touch .btn.on { background: #f3d88b66; transform: scale(.94); }
        #touch .fire { right: calc(20px + env(safe-area-inset-right, 0px)); bottom: 20px; width: 92px; height: 92px; font-size: ${u(16)};
            background: radial-gradient(circle at 50% 45%, #ffd27a 0, #ff7a20 32%, #7a1f08 72%, #2a0c04 100%); text-shadow: 0 1px 3px #000; }
        #touch .hit { right: calc(126px + env(safe-area-inset-right, 0px)); bottom: 22px; width: 68px; height: 68px; }
        #touch .hop { right: calc(30px + env(safe-area-inset-right, 0px)); bottom: 126px; width: 68px; height: 68px; }
        #touch .blink { display: none; right: calc(108px + env(safe-area-inset-right, 0px)); bottom: 134px; width: 58px; height: 58px; font-size: ${u(12)}; border-color: #9abaffcc; color: #dce8ff; }
        body.blink-on #touch .blink { display: grid; }
        #touch .wolf { display: none; right: calc(108px + env(safe-area-inset-right, 0px)); bottom: 200px; width: 58px; height: 58px; font-size: ${u(12)}; border-color: #e8a830cc; color: #ffe0a0; }
        body.wolf-on #touch .wolf { display: grid; }
        #touch .sight { display: none; right: calc(30px + env(safe-area-inset-right, 0px)); bottom: 206px; width: 58px; height: 58px; font-size: ${u(11)}; border-color: #b08affcc; color: #e8dcff; }   /* Aether Sight, once learned (body.sight-on) */
        /* (2026-12-06: the SIGHT button is retired — Aether Sight is a spell now, cast from FIRE or a favourite) */
        body.sight-cd #touch .sight { opacity: .45; }
        body.touch-mode.hands-on #touch .sight { right: calc(302px + env(safe-area-inset-right, 0px)); bottom: 24px; }   /* beside HOP, under the thumb */
        body.touch-mode.hands-on #touch .wolf { right: calc(232px + env(safe-area-inset-right, 0px)); bottom: 162px; }
        body.touch-mode.hands-on #touch .blink { right: calc(232px + env(safe-area-inset-right, 0px)); bottom: 96px; }
        #touch .menu { right: calc(132px + env(safe-area-inset-right, 0px)); top: 12px; width: 54px; height: 54px; border-radius: 14px; font-size: ${u(13)}; }
        /* The rest of the HUD, rearranged for a phone. */
        body.touch-mode #status { left: calc(12px + env(safe-area-inset-left, 0px)); top: 10px; bottom: auto; width: 200px; }
        body.touch-mode #status .label { margin-top: 3px; font-size: ${u(12)}; }
        body.touch-mode #status .bar { height: 8px; margin-top: 2px; }
        body.touch-mode #lvl, body.touch-mode #slot, body.touch-mode #slot-name { display: none; }
        body.touch-mode #statusfx { left: calc(12px + env(safe-area-inset-left, 0px)) !important; bottom: auto !important; top: 196px; }
        body.touch-mode #hotbar { top: 132px; left: calc(12px + env(safe-area-inset-left, 0px)); bottom: auto; transform: none; flex-direction: row; z-index: 6; }
        body.touch-mode #hotbar .hs { width: 46px; height: 46px; }
        body.touch-mode #hotbar .hs.empty { display: none; }   /* only slots with something in them */
        body.touch-mode #skills { top: auto; bottom: 26px; left: auto; right: calc(206px + env(safe-area-inset-right, 0px)); transform: none; z-index: 6; }
        body.touch-mode #skills .sk { width: 82px; padding: 8px 6px; }
        body.touch-mode #skills .sk.off { display: none; }
        body.touch-mode #skills .sk .key { display: none; }
        body.touch-mode #minimap { width: 108px; height: 108px; top: 12px; right: calc(12px + env(safe-area-inset-right, 0px)); z-index: 6; pointer-events: auto; }
        body.touch-mode #clock { right: calc(12px + env(safe-area-inset-right, 0px)) !important; top: 136px !important;   /* (clear of the minimap and its ring, which end at ~127 px) */ font-size: ${u(13)} !important; }
        body.touch-mode #banner { top: 18px; font-size: ${u(22)}; }
        body.touch-mode #msg { bottom: 132px; max-width: 60vw; text-align: center; }
        body.touch-mode #prompt { top: auto; bottom: 26%; z-index: 6; max-width: 56vw; font-size: ${u(15)}; text-align: center; padding: 8px 16px; border-radius: 22px; background: #0b0a10c8; border: 1px solid #f3d88b88; }
        body.modal-open #touch, body.modal-open #hotbar, body.modal-open #skills, body.modal-open #prompt { display: none !important; }`;
    document.head.append(css);

    const root = document.createElement('div');
    root.id = 'touch';
    root.innerHTML = '<div class="stick"><div class="knob"></div></div>'
        + '<div class="btn menu">MENU</div><div class="btn fire">FIRE</div><div class="btn hit">HIT</div><div class="btn hop">HOP</div><div class="btn blink">BLINK</div><div class="btn sight">SIGHT</div><div class="btn wolf">WOLF</div>';
    document.body.append(root);
    document.body.classList.add('touch-mode');
    const stick = root.querySelector('.stick'), knob = root.querySelector('.knob');

    const gm = createGameMenu({ input });   // (the menu sheet: its own piece — the gamepad's Start opens it too)

    const sticks = new Map();   // pointerId → { kind: 'move' | 'look', x0, y0, x, y }
    root.addEventListener('pointerdown', e => {
        if (e.target.closest('.btn')) return;
        // The minimap sits above this layer's corner: a tap there opens the world map.
        const mm = document.getElementById('minimap')?.getBoundingClientRect();
        if (mm && e.clientX >= mm.left && e.clientX <= mm.right && e.clientY >= mm.top && e.clientY <= mm.bottom) { input.press('map'); return; }
        root.setPointerCapture(e.pointerId);
        const kind = e.clientX < innerWidth / 2 ? 'move' : 'look';
        sticks.set(e.pointerId, { kind, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY });
        if (kind === 'move') {
            stick.style.display = 'block';
            stick.style.left = `${e.clientX}px`;
            stick.style.top = `${e.clientY}px`;
            knob.style.transform = '';
        }
        input.device = 'touch';
    });
    root.addEventListener('pointermove', e => {
        const s = sticks.get(e.pointerId);
        if (!s) return;
        if (s.kind === 'look') {
            cam.orbit(-(e.clientX - s.x) * 0.008, (e.clientY - s.y) * 0.005);   // turn speed / invert: settings, applied in cam.orbit
        } else {
            let dx = e.clientX - s.x0, dy = e.clientY - s.y0;
            const len = Math.hypot(dx, dy), max = 55;
            const run = len > max * 1.2;   // pushed past the ring: sprint
            if (len > max) { dx *= max / len; dy *= max / len; }
            knob.style.transform = `translate(${dx}px, ${dy}px)`;
            input.touch.x = dx / max;
            input.touch.y = -dy / max;
            input.touch.sprint = run;
            stick.classList.toggle('run', run);
        }
        s.x = e.clientX; s.y = e.clientY;
    });
    const release = s => { if (s.kind === 'move') { stick.style.display = 'none'; stick.classList.remove('run'); input.touch.x = 0; input.touch.y = 0; input.touch.sprint = false; } };
    const end = e => {
        const s = sticks.get(e.pointerId);
        if (!s) return;
        sticks.delete(e.pointerId);
        release(s);
    };
    root.addEventListener('pointerup', end);
    root.addEventListener('pointercancel', end);

    // Pinch to zoom.
    let pinch = null;
    root.addEventListener('touchmove', e => {
        if (e.touches.length !== 2) { pinch = null; return; }
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (pinch) cam.zoom(pinch / d);
        pinch = d;
    }, { passive: true });

    const button = (sel, onDown, onUp) => {
        const el = root.querySelector(sel);
        el.addEventListener('pointerdown', e => { e.stopPropagation(); el.classList.add('on'); onDown(); });
        const up = () => { el.classList.remove('on'); onUp?.(); };
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
        el.addEventListener('pointerleave', up);
    };
    button('.fire', () => input.press('cast'));
    button('.hop', () => input.press('hop'));
    button('.wolf', () => input.press('shift'));   // a werewolf hero's change (body.wolf-on)
    button('.blink', () => input.press('blink'));   // the class slot: Blink-Step, the Drift, the Sight, the Tear… (labelled by main.js)
    button('.sight', () => input.press('sight'));   // Aether Sight (game/sight.js)   // Blink-Step: its own button, shown once it is learned (body.blink-on)
    button('.hit', () => input.press('strike'));
    button('.menu', () => gm.open());

    // Step aside while a menu or a conversation is open (and let go of the stick).
    setInterval(() => {
        const modal = !!document.querySelector(MODALS);
        if (modal && !document.body.classList.contains('modal-open')) { for (const s of sticks.values()) release(s); sticks.clear(); }
        document.body.classList.toggle('modal-open', modal);
    }, 150);

    return root;
}

// The game's menu sheet (touch MENU, the gamepad's Start — 2026-12-06): Satchel, Hero, Map, Journal, Codex, Spellbook,
// Skills, Chat, Options, Quit… each tile presses its action. One per page, made by the first caller.
let gameMenu = null;
export function createGameMenu({ input }) {
    if (gameMenu) return gameMenu;
    const u = v => `calc(${v}px * var(--ui, 1))`;
    const css = document.createElement('style');
    // (2026-12-06, the user: "big rectangles, not styled like any other menu — make it nice, reorder it the logical way") —
    // a themed panel (game/theme.js: wood, the gold ring, IM Fell): the hero's things, the world's, then a row of small ones
    css.textContent = `
        #tmenu { position: fixed; inset: 0; z-index: 9; display: none; place-items: center; }
        #tmenu.open { display: grid; }
        #tmenu .panel { width: min(760px, 94vw); padding: 14px 18px 14px !important; }
        #tmenu .head { font-family: 'IM Fell English', Georgia, serif; font-size: ${u(24)}; letter-spacing: .22em; color: var(--th-gold-hi, #f3d88b); text-align: center; margin: -40px 50px 4px; }
        #tmenu .groups { display: flex; gap: 18px; justify-content: center; flex-wrap: wrap; }
        #tmenu .group { flex: 1 1 auto; min-width: 0; }
        #tmenu .pg { font-family: 'IM Fell English', Georgia, serif; font-size: ${u(13)}; letter-spacing: .3em; color: #c8a870; margin: 8px 0 6px; display: flex; align-items: center; gap: 10px; text-transform: uppercase; }
        #tmenu .pg::before, #tmenu .pg::after { content: ''; flex: 1; height: 1px; background: linear-gradient(90deg, transparent, #c8963a99, transparent); }
        #tmenu .tiles { display: flex; gap: 8px; justify-content: center; }
        #tmenu button.tile { width: ${u(92)}; padding: 10px 4px 8px !important; display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer; }
        #tmenu button.tile svg { width: ${u(30)}; height: ${u(30)}; fill: none; stroke: #e8c878; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
        #tmenu button.tile .l { font-size: ${u(16)}; }
        #tmenu button.tile small { font-family: Georgia, serif; font-style: italic; font-size: ${u(11)}; color: #d8c8a4; opacity: .85; line-height: 1.15; }
        #tmenu .foot { display: flex; gap: 8px; justify-content: center; margin-top: 12px; flex-wrap: wrap; }
        #tmenu .foot button { padding: 6px 18px !important; letter-spacing: .12em; cursor: pointer; }
        #tmenu .foot button.resume { padding: 6px 30px !important; border-color: var(--th-gold-hi, #f3d88b) !important; color: #fff4d8 !important; background: linear-gradient(180deg, #6a4a22, #3e2a14) !important; }
        @media (max-height: 480px) { #tmenu .panel { padding: 10px 14px 10px !important; } #tmenu .pg { margin: 4px 0 4px; } #tmenu button.tile { padding: 7px 4px 6px !important; } #tmenu .foot { margin-top: 8px; } }
`;
    document.head.append(css);
    const sheet = document.createElement('div');
    sheet.id = 'tmenu';
    const I = {   // small gold line icons, one look
        inventory: '<path d="M7 9h10l1.2 11H5.8z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/><path d="M9.5 13h5"/>',
        sheet: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/>',
        book: '<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/><path d="M8 9.5l.6 1.2 1.3.2-1 .9.3 1.3L8 12.5l-1.2.6.3-1.3-1-.9 1.3-.2z"/>',
        skillbook: '<path d="M5 19L17 7"/><path d="M15 5l4 4"/><path d="M19 19L7 7"/><path d="M9 5L5 9"/><path d="M4 18l2 2"/><path d="M20 18l-2 2"/>',
        map: '<path d="M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2z"/><path d="M9 4.5v13"/><path d="M15 6.5v13"/>',
        journal: '<path d="M7 4h10v16H7z"/><path d="M7 4c-1.5 0-2 1-2 2s.5 2 2 2"/><path d="M10 9h5M10 12h5M10 15h3"/>',
        codex: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M5 18a2 2 0 0 1 2-2h12"/><path d="M9 10c1-1.5 2-2 3-2s2 .5 3 2c-1 1.5-2 2-3 2s-2-.5-3-2z"/><circle cx="12" cy="10" r=".8"/>',
    };
    const groups = [['The Hero', [['inventory', 'Satchel', 'items · gear'], ['sheet', 'Hero', 'attributes'], ['book', 'Spellbook', 'spells'], ['skillbook', 'Skills', 'masteries · styles']]],
        ['The World', [['map', 'Map', 'the lands'], ['journal', 'Journal', 'quests'], ['codex', 'Codex', 'creatures · places']]]];
    const go = action => e => { e.stopPropagation(); if (performance.now() - openedAt < 300) return; sheet.classList.remove('open'); if (action !== 'resume') input.press(action); };
    const panel = document.createElement('div'); panel.className = 'panel';
    const close = document.createElement('button'); close.className = 'close'; close.setAttribute('aria-label', 'Close'); close.addEventListener('click', go('resume'));
    const head = document.createElement('div'); head.className = 'head'; head.textContent = 'MENU';
    const wrap = document.createElement('div'); wrap.className = 'groups';
    for (const [title, tiles] of groups) {
        const g = document.createElement('div'); g.className = 'group';
        const pg = document.createElement('div'); pg.className = 'pg'; pg.textContent = title;
        const row = document.createElement('div'); row.className = 'tiles';
        for (const [action, label, sub] of tiles) {
            const b = document.createElement('button'); b.className = 'tile';
            b.innerHTML = `<svg viewBox="0 0 24 24">${I[action]}</svg><span class="l">${label}</span><small>${sub}</small>`;
            b.addEventListener('click', go(action)); row.append(b);
        }
        g.append(pg, row); wrap.append(g);
    }
    const foot = document.createElement('div'); foot.className = 'foot';
    for (const [action, label] of [['resume', 'Resume'], ['options', 'Options'], ['chat', 'Chat'], ['quit', 'Quit']]) {
        const b = document.createElement('button'); b.textContent = label; if (action === 'resume') b.className = 'resume';
        b.addEventListener('click', go(action)); foot.append(b);
    }
    panel.append(close, head, wrap, foot);
    sheet.append(panel);
    // Close on a tap of the backdrop — but not the click that follows the very tap that opened it.
    let openedAt = 0;
    sheet.addEventListener('click', e => { if (e.target === sheet && performance.now() - openedAt > 400) sheet.classList.remove('open'); });
    document.body.append(sheet);
    // Escape closes it too — the pad's B and Android's back send Escape (2026-12-06, the user: "in the big menu where
    // Satchel is I can't resume": nothing closed it but a tap on the backdrop, and the MENU button hides while it is open)
    addEventListener('keydown', e => { if (e.code === 'Escape' && sheet.classList.contains('open')) sheet.classList.remove('open'); });

    gameMenu = { open() { openedAt = performance.now(); sheet.classList.add('open'); }, close() { sheet.classList.remove('open'); }, toggle() { if (sheet.classList.contains('open')) this.close(); else this.open(); }, get isOpen() { return sheet.classList.contains('open'); } };
    return gameMenu;
}
