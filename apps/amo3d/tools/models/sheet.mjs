// node tools/models/sheet.mjs <name> <subject> [subject…] — many Sculptor subjects in ONE headless Chrome, each shot from
// three-quarter and side (framed to its size), then a contact sheet: tools/.out/models/sheet_<name>.png (labelled).
// For a quick look over a batch of new creatures; the full five-side check per subject is still shots.mjs.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const app = fileURLToPath(new URL('../..', import.meta.url));
const out = `${app}/tools/.out/models`;
mkdirSync(out, { recursive: true });
const [name, ...subjects] = process.argv.slice(2);
if (!subjects.length) { console.log('usage: node tools/models/sheet.mjs <name> <subject> [subject…]'); process.exit(1); }
const frame = (yaw, pitch, k, head = false) => `(() => { const m = __lab_models[0]; if (!m) return 'none'; m.root.position.set(0, 0, 0); __lab.setYaw(${yaw});
  m.root.updateMatrixWorld(true); const b = new __THREE.Box3(); m.root.traverse(o => { let v = o.visible, q = o; while (v && (q = q.parent)) v = q.visible; if (o.isMesh && v && !o.isSprite) b.expandByObject(o); }); if (b.isEmpty()) b.setFromObject(m.root); const c = b.getCenter(new __THREE.Vector3()), s = b.getSize(new __THREE.Vector3()), big = Math.max(s.x, s.y, s.z);
  if (${head}) { c.y = b.max.y - ${+(process.env.SHEET_HEAD_DY ?? 0.14)}; } const d = ${head} ? ${+(process.env.SHEET_HEAD_D ?? 0.62)} : big * ${k}, p = ${pitch}; __lab.cam([c.x, c.y + Math.sin(p) * d, c.z + Math.cos(p) * d], [c.x, c.y, c.z]); return 1; })()`;
// SHEET_VIEWS=fqb (front, three-quarter, back, side: f q b s; default qs); SHEET_SIZE=WxH of a cell (default 320x240)
const VIEWS = { f: [0, 0.12, 1.9], q: [0.7, 0.2, 1.9], b: [Math.PI, 0.12, 1.9], s: [Math.PI / 2, 0.06, 1.9], h: [0.1, 0.1, 0, true], j: [0.9, 0.15, 0, true], k: [Math.PI + 0.3, 0.15, 0, true] }   /* (h j k: the head close, front / three-quarter / back) */, want = [...(process.env.SHEET_VIEWS ?? 'qs')].filter(v => VIEWS[v]);
const steps = [];
for (const sub of subjects) {
    let [sb, shp] = sub.split('@');   /* (look_x@male_fat: the look on that body type) */
    let lk = '';   /* (look:<name>: a look from the JSON file SHEET_LOOKS = { <name>: look }) */
    if (sb.startsWith('look:')) { lk = `&look=${encodeURIComponent(JSON.stringify(JSON.parse(readFileSync(process.env.SHEET_LOOKS, 'utf8'))[sb.slice(5)]))}`; sb = 'look_url'; }
    steps.push(['nav', `http://localhost:5190/sculptor.html?a=${sb}:new&b=base_male:new${shp ? `&shape=${shp}` : ''}${lk}`], ['wait', 3500],
        ['eval', `(() => { __lab.solo(0); __lab.setMode('idle'); for (const id of ['top', 'bar', 'labels', 'scLib', 'scPrev', 'scMenu', 'lnkGame', 'lnkForge']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } return 1; })()`]);
    for (const [v, [yaw, pitch, k, hd]] of want.map(v => [v, VIEWS[v]])) steps.push(['eval', frame(yaw, pitch, k, !!hd)], ['wait', 400], ['shot', `sh_${sub}_${v}`]);
}
const r = spawnSync('node', ['tools/headless.mjs', out, JSON.stringify(steps)], { cwd: app, encoding: 'utf8', maxBuffer: 64 << 20, env: { ...process.env, HL_W: process.env.SHEET_VIEWS ? '480' : '640', HL_H: process.env.SHEET_VIEWS ? '640' : '480', HL_MAX_MS: String(60000 + subjects.length * 12000) } });
process.stdout.write((r.stdout ?? '').split('\n').filter(l => /^\[error\]/.test(l) || /ERR|Error/.test(l)).slice(0, 30).join('\n') + '\n');
const py = spawnSync('python3', ['-c', `
import sys
from PIL import Image, ImageDraw
out, name, subs = sys.argv[1], sys.argv[2], sys.argv[3:]
import os
views = os.environ.get('SV', 'qs')
W, H = (240, 320) if os.environ.get('SHEET_VIEWS') else (320, 240)
cols = len(views) * (2 if len(views) < 4 else 1) if len(views) > 1 else 6
rows = (len(subs) * len(views) + cols - 1) // cols
img = Image.new('RGB', (cols * W, rows * H), (30, 30, 34))
d = ImageDraw.Draw(img)
i = 0
for s in subs:
    for v in views:
        try:
            t = Image.open(f'{out}/sh_{s}_{v}.png').convert('RGB').resize((W, H))
            img.paste(t, ((i % cols) * W, (i // cols) * H))
        except Exception as e:
            pass
        d.text(((i % cols) * W + 6, (i // cols) * H + 4), s, fill=(255, 255, 0))
        i += 1
img.save(f'{out}/sheet_{name}.png')
print(f'{out}/sheet_{name}.png')
`, out, name, ...subjects].concat([]), { encoding: 'utf8', env: { ...process.env, SV: want.join('') } });
process.stdout.write(py.stdout + (py.stderr ?? ''));
