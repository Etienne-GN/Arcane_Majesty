# The opening video (kept for later)

The 5–7 s logo video that opened the game until 0.62.1. On phones it was replaced (0.62.2) by the CSS golden-dust logo in
`index.html` (#boot), because Android's WebView showed its grey play icon before the video started.

Kept here — outside `media/`, `public/` and `src/`, so it is not built into the APK — for a PC version or another use later.

- `intro.mp4` — the rendered video
- `intro.html` + `intro.js` — the scene it was drawn from (three.js)
- `render.mjs` — renders it again: dev server up, then `node extras/intro/render.mjs`
