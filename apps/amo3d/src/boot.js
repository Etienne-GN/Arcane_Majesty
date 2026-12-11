// The game starts once the screen has settled. On Android the app opens while the phone may still be upright with its
// bars showing, then turns to landscape, full screen; the game's loading keeps the page busy, so the loading logo
// (index.html #boot) would stay where it was laid out — off centre — until the load ended. So: wait (Android only, at
// most 1.5 s, till it has expanded to full screen) for the window to stop changing size, let it lay out, then load the game.
const settle = () => new Promise(done => {
    if (!/Android/i.test(navigator.userAgent)) return done();
    const T0 = performance.now();
    let w = innerWidth, h = innerHeight, still = performance.now();
    const look = () => {
        const now = performance.now();
        if (innerWidth !== w || innerHeight !== h) { w = innerWidth; h = innerHeight; still = now; }
        if ((w > h && now - still > 300) || now - T0 > 1500) requestAnimationFrame(() => done());   /* one more frame: laid out */
        else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
});
settle().then(() => import('./main.js'));
