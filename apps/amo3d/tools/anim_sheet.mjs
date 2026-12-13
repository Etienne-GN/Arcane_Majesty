// node tools/anim_sheet.mjs <name> '<rows json>' [subject] — an animation review sheet (0.64): the Sculptor's subject
// (default eldrin) alone, each row an animation held at `frames` moments through it, seen from `view`; one PNG,
// tools/.out/anim/<name>.png, rows labelled. A row: { anim, weapon?, off?, view? ('side'|'front'|'quarter'|'back'), frames? (n),
// from? to? (the part of the loop), n? (the loop's count: a combo's second blow), pre? (JS run first: a tuning override) }.
// Under the CPU cap, one Chrome: systemd-run --user --scope -q -p CPUQuota=400% nice -n 19 node tools/anim_sheet.mjs …
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const app = fileURLToPath(new URL('..', import.meta.url));
const [name, rowsJson, subject = 'eldrin'] = process.argv.slice(2);
if (!name || !rowsJson) { console.log("usage: node tools/anim_sheet.mjs <name> '[{\"anim\":\"strike\",\"weapon\":\"sword\"}]' [subject]"); process.exit(1); }
const rows = JSON.parse(rowsJson), out = `${app}/tools/.out/anim`, tmp = `${out}/_${name}`;
mkdirSync(tmp, { recursive: true });
const VIEW = { side: [-4.6, 1.05, 0], front: [0, 1.05, 4.6], quarter: [-3.3, 1.3, 3.3], back: [0, 1.2, -4.6], left: [4.6, 1.05, 0] };   /* (side: the right hand's side, the weapon's) */
const steps = [['nav', `http://localhost:5190/sculptor.html?a=${subject}:new&b=base_male:new`], ['wait', 6000],
    ['eval', "(() => { __lab.solo(0); for (const id of ['top', 'bar', 'labels', 'lnkGame', 'lnkForge']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } return 1; })()"]];
rows.forEach((r, i) => {
    const n = r.frames ?? 6, from = r.from ?? 0, to = r.to ?? 0.95, sc = r.scale ?? 1, [x, y, z] = VIEW[r.view ?? 'side'].map(v => v * sc);   /* (scale: a big creature — the camera further off and higher) */
    for (let j = 0; j < n; j++) {
        const k = from + (to - from) * (n === 1 ? 0 : j / (n - 1));
        steps.push(['eval', `(() => { ${r.pre ?? ''}; __lab.setYaw(0); __lab.anim(${JSON.stringify(r.anim)}, { k: ${k}, n: ${r.n ?? 0}${r.weapon !== undefined ? `, weapon: ${JSON.stringify(r.weapon)}, off: ${JSON.stringify(r.off ?? '')}` : ''} }); __lab.cam([${x}, ${y}, ${z}], [0, ${0.9 * sc}, 0]); return 1; })()`], ['wait', 250], ['shot', `r${i}_f${j}`]);
    }
});
const env = { ...process.env, HL_W: '300', HL_H: '400' };
const r = spawnSync('node', ['tools/headless.mjs', tmp, JSON.stringify(steps)], { cwd: app, encoding: 'utf8', maxBuffer: 64 << 20, env });
const errs = (r.stdout ?? '').split('\n').filter(l => /^\[error\]|ERR|Uncaught/.test(l));
if (errs.length) console.log(errs.join('\n'));
const labels = rows.map(r => `${r.anim}${r.weapon ? ` · ${r.weapon}` : ''}${r.off ? ` + ${r.off}` : ''}${r.view ? ` · ${r.view}` : ''}${r.n ? ` · #${r.n + 1}` : ''}`);
const py = `
import json, sys
from PIL import Image, ImageDraw
rows = json.loads(sys.argv[1]); tmp, dst = sys.argv[2], sys.argv[3]
labels = json.loads(sys.argv[4])
W, H = 300, 400
cols = max(r.get('frames', 6) for r in rows)
sheet = Image.new('RGB', (cols * W, len(rows) * H), (40, 40, 40))
d = ImageDraw.Draw(sheet)
for i, r in enumerate(rows):
    for j in range(r.get('frames', 6)):
        try: sheet.paste(Image.open(f'{tmp}/r{i}_f{j}.png').convert('RGB').resize((W, H)), (j * W, i * H))
        except Exception as e: pass
    d.rectangle([0, i * H, 8 + 7 * len(labels[i]), i * H + 16], fill=(255, 255, 255))
    d.text((4, i * H + 2), labels[i], fill=(0, 0, 0))
sheet.save(dst)
print(dst)
`;
const p = spawnSync('python3', ['-c', py, JSON.stringify(rows), tmp, `${out}/${name}.png`, JSON.stringify(labels)], { encoding: 'utf8' });
process.stdout.write(p.stdout + (p.stderr ?? ''));
rmSync(tmp, { recursive: true, force: true });
