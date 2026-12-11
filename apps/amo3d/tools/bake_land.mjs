// Bake the open world's land (src/game/landbake.js) into public/land/eldoria/ — run after any change to the land, with
// the dev server up: npm run bake-land   (a few minutes; the blocks ship with the game; same land → same bytes, so
// `git status public/land` tells whether anything changed)
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
const js = `(async()=>{const P=window.__poc;P.enterMap('eldoria','outdoor:start');const {bakeLand}=await import('/src/game/landbake.js');const m=await bakeLand(P.map,'eldoria',s=>console.log('[bake] '+s));return JSON.stringify(m)})()`;
const steps = [['nav', 'http://localhost:5190/?new=1'], ['wait', 3500], ['eval', 'window.__poc.title.start?.()'], ['wait', 4000], ['eval', js]];
const r = spawnSync('node', [here + 'headless.mjs', here + '.out/bake', JSON.stringify(steps)], { stdio: 'inherit', env: { ...process.env, HL_MAX_MS: process.env.HL_MAX_MS ?? '2400000' } });
process.exit(r.status ?? 1);
