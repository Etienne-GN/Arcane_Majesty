#!/usr/bin/env python3
"""Frame-cost survey of the open world: every place (or the ones named), on a preset, against the phone budget.

usage: python3 tools/perf_survey.py <outdir> [--q low] [--places "New Ravenspire,Duskmeet"] [--at x,z]
  needs the dev server on :5190. Run it under the CPU cap (systemd-run --user --scope -p CPUQuota=400% nice -n 19 ...).

At each place the player is set down at its marker, the land round it streamed in, and the frame measured looking
four ways (N, E, S, W): triangles, draw calls, the game tick and the render (headless swiftshader: compare ms between
runs, not with a phone). The worst of the four is kept, with the heaviest single meshes in view and their owner (the
stamp they belong to, or 'world'). Flags:
  TRIS   over 400k triangles (the low preset's budget — docs/3d/PERF_BUDGET.md)
  CALLS  over 350 draw calls
  MESH   one mesh over 60k triangles: drawn whole whenever any of it is in view (chunk it — engine/region.js terrain)
  TICK   game tick over 12 ms
Writes <outdir>/perf_<q>.json and prints one line per place, the flagged ones first.
"""
import json, os, subprocess, sys

args = sys.argv[1:]
if not args:
    print(__doc__); sys.exit(1)
out = os.path.abspath(args[0])
opt = {args[i]: args[i + 1] for i in range(1, len(args) - 1, 2)}
os.makedirs(out, exist_ok=True)
q = opt.get('--q', 'low')
only = [p.strip() for p in opt['--places'].split(',')] if '--places' in opt else None

# one place: go, stream, look four ways, keep the worst
measure = r"""(name)=>{const P=__poc,M=P.map,r=P.renderer,cam=P.camera;
const sp=name.startsWith('@')?(()=>{const [x,z]=name.slice(1).split(',').map(Number);return {x,z}})():M.spawns['place:'+name];if(!sp)return {name,err:'no spawn'};
P.player.pos.set(sp.x,M.heightAt(sp.x,sp.z),sp.z);
for(let i=0;i<800;i++){P.advance(0.1);const s=M.streamStats?.();if(i>30&&(!s||(s.queue===0&&!s.placesPending)))break;}
const g=M.groundAt?.(sp.x,sp.z,M.heightAt(sp.x,sp.z)+50);if(g!=null)P.player.pos.y=g;
let worst=null;
for(const [dir,yaw] of [['N',0],['E',-Math.PI/2],['S',Math.PI],['W',Math.PI/2]]){
 P.cam.yaw=yaw;P.cam.firstPerson=false;for(let i=0;i<6;i++)P.advance(0.05);
 let t0=performance.now();for(let i=0;i<10;i++)P.tickOnly(1/30);const tick=(performance.now()-t0)/10;
 r.info.autoReset=false;r.info.reset();t0=performance.now();r.render(M.scene,cam);const rt=performance.now()-t0;const inf=r.info.render;r.info.autoReset=true;
 const v={dir,tris:inf.triangles,calls:inf.calls,tick:+tick.toFixed(1),render:+rt.toFixed(1)};
 if(!worst||v.tris>worst.tris)worst=v;}
P.cam.yaw=Math.PI;P.advance(0.05);
const big=[];const own=o=>{for(let p=o;p;p=p.parent)if(p.name&&p.name.startsWith('stamp:'))return p.name.slice(6);return 'world'};
M.scene.traverse(o=>{if(!o.isMesh||!o.geometry)return;let vis=true;for(let p=o;p;p=p.parent)if(!p.visible){vis=false;break}if(!vis)return;
 const gi=o.geometry,n=(gi.index?gi.index.count:gi.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
 if(n>30000)big.push([own(o)+(o.isInstancedMesh?'/inst':'')+(o.userData.ground?'/ground':''),Math.round(n)]);});
big.sort((a,b)=>b[1]-a[1]);
const s=M.streamStats?.()||{};
return {name,...worst,heap:Math.round((performance.memory?.usedJSHeapSize||0)/1e6),built:s.stampsBuilt,big:big.slice(0,4)};}"""

names = only
if not names:
    names_js = "Object.keys(__poc.map.spawns).filter(k=>k.startsWith('place:')).map(k=>k.slice(6))"
else:
    names_js = json.dumps(names)
if '--at' in opt:
    names_js = json.dumps(['@' + opt['--at']])

steps = [["nav", f"http://localhost:5190/?play=1&q={q}"], ["wait", 30000],
         ["eval", f"(()=>{{window._m={measure};window._names={names_js};window._res=[];return window._names.length}})()"]]
# one place per eval (a long eval would stall the page): enough steps for every place
for i in range(len(names) if names else 40):
    steps.append(["eval", f"(()=>{{const n=window._names[{i}];if(!n)return 'done';const r=window._m(n);window._res.push(r);return JSON.stringify(r)}})()"])
res = subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'headless.mjs'), out, json.dumps(steps)],
                     cwd=os.path.dirname(os.path.dirname(os.path.abspath(__file__))), capture_output=True, text=True, timeout=3000,
                     env={**os.environ, 'HL_W': '915', 'HL_H': '412', 'HL_MAX_MS': '2900000'})
rows = []
for line in res.stdout.splitlines():
    if line.startswith('[error]'): print(line)
    if not line.startswith('[eval] "{'): continue
    rows.append(json.loads(json.loads(line[7:])))
def flags(r):
    f = []
    if r.get('tris', 0) > 400000: f.append('TRIS')
    if r.get('calls', 0) > 350: f.append('CALLS')
    if any(n > 60000 for _, n in r.get('big', [])): f.append('MESH')
    if r.get('tick', 0) > 12: f.append('TICK')
    return f
for r in rows: r['flags'] = flags(r)
json.dump(rows, open(os.path.join(out, f'perf_{q}.json'), 'w'), indent=1)
rows.sort(key=lambda r: (-len(r['flags']), -r.get('tris', 0)))
for r in rows:
    if 'err' in r: print(f"{r['name']:<32} {r['err']}"); continue
    print(f"{r['name']:<32} {r['tris']:>7} tris {r['calls']:>4} calls  tick {r['tick']:>5} ms  render {r['render']:>5} ms  "
          f"[{r['dir']}] {' '.join(r['flags']) or 'ok'}  {' · '.join(f'{o} {n // 1000}k' for o, n in r['big'])}")
print(f"{len(rows)} places · {sum(1 for r in rows if r.get('flags'))} flagged · {os.path.join(out, f'perf_{q}.json')}")
