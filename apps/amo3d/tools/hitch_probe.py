#!/usr/bin/env python3
"""The hitch probe: drifts the player in real time toward big places and lists the worst frames, with what streamed in
during each (engine/loop.js + engine/stream.js record it when globalThis.__hitch.on).

usage: python3 tools/hitch_probe.py <outdir> [--places "new_ravenspire,duskmeet"] [--speed 14] [--from 650] [--q low]
                                         [--profile ms]   (one place: a CPU profile of the drift → <outdir>/cpu.json)
  needs the dev server on :5190; run it under the CPU cap (systemd-run --user --scope -p CPUQuota=400% nice -n 19 ...).
Headless renders in software: compare runs with each other, not with a phone. A frame's 'tick' (CPU: game + streaming)
is the reliable part; 'render' includes software rasterising, so watch its spikes (prog = shaders compiled that frame,
geo = new geometry buffers uploaded) rather than its level."""
import json, os, subprocess, sys

args = sys.argv[1:]
out = args[0]; os.makedirs(out, exist_ok=True)
opt = {args[i]: args[i + 1] for i in range(1, len(args) - 1, 2)}
places = opt.get('--places', 'new_ravenspire,duskmeet,port_silver,the_crossroads,citadel_plateau,graywatch').split(',')
speed, start, q = float(opt.get('--speed', 14)), float(opt.get('--from', 650)), opt.get('--q', 'low')

steps = [['nav', f'http://localhost:5190/?new=1&q={q}'], ['wait', 3500], ['eval', 'window.__poc.title.start?.()'], ['wait', 4000],
         ['eval', "(()=>{const P=window.__poc;P.enterMap('eldoria','start');document.body.classList.add('booted');document.getElementById('boot')?.remove();dispatchEvent(new PointerEvent('pointerdown'));return 'in'})()"]]   # (a tap, as a player's: the sound wakes now, not on the first footstep mid-drift)
for pid in places:
    js = """(async()=>{const P=window.__poc,M=P.map,st=M.stamps.find(s=>s.id==='%s');if(!st)return 'no %s';
const cx=(st.X0+st.X1)/2,cz=(st.Z0+st.Z1)/2,a=Math.atan2(-cz,-cx),R=%f+Math.max(st.X1-st.X0,st.Z1-st.Z0)/2,sp=%f;
const x0=cx+Math.cos(a)*R,z0=cz+Math.sin(a)*R;
const put=(x,z)=>{P.player.pos.set(x,M.heightAt(x,z)+0.1,z);if(P.player.vel)P.player.vel.set?.(0,0,0);P.player.hp=P.player.maxHp??100;};
put(x0,z0);P.cam.yaw=Math.atan2(x0-cx,z0-cz);
for(let i=0;i<900;i++){put(x0,z0);P.advance(0.1);const q=M.streamStats?.();if(i>=30&&q&&q.queue===0&&!q.placesPending)break;}
await new Promise(r=>setTimeout(r,1500));
const H=globalThis.__hitch={on:true,frames:[],ev:[]};
const T=(R-20)/sp,t0=performance.now();
await new Promise(done=>{const f=()=>{const t=(performance.now()-t0)/1000,k=Math.min(1,t/T);put(x0+(cx-x0)*k,z0+(cz-z0)*k);P.cam.yaw=Math.atan2(x0-cx,z0-cz);if(k<1)requestAnimationFrame(f);else done();};requestAnimationFrame(f);});
await new Promise(r=>setTimeout(r,2500));
H.on=false;const fr=H.frames,tot=x=>x.tick+x.render,s=[...fr].map(tot).sort((a,b)=>a-b),med=s[s.length>>1]??0;
const worst=[...fr].sort((a,b)=>tot(b)-tot(a)).slice(0,12);
return JSON.stringify({id:st.id,frames:fr.length,secs:+T.toFixed(1),median:+med.toFixed(1),p95:+(s[Math.floor(s.length*0.95)]??0).toFixed(1),max:+(s[s.length-1]??0).toFixed(1),built:st.built,buildMs:st.buildMs,stepFrames:st.stepFrames,stepMax:st.stepMax,worst,all:fr.map(x=>[x.f,x.tick,x.render,x.prog,x.geo,x.ev.map(e=>e.join(':')).join(' ')])});})()""" % (pid, pid, start, speed)
    if '--profile' in opt:   # a CPU profile over the whole drift (one place): <outdir>/cpu.json → tools/cpu_spikes.py
        steps += [['eval', "(window.__drift=%s,'started')" % js], ['profile', int(opt['--profile'])], ['eval', 'window.__drift']]
    else:
        steps += [['eval', js]]
r = subprocess.run(['node', 'tools/headless.mjs', out, json.dumps(steps)], cwd=os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   env={**os.environ, 'HL_MAX_MS': str(int(opt.get('--max', 900000)))}, capture_output=True, text=True)
open(os.path.join(out, 'raw.txt'), 'w').write(r.stdout + r.stderr)
res = []
for line in (r.stdout + r.stderr).split("\n"):
    if line.startswith('[eval] "{'):
        res.append(json.loads(json.loads(line[7:])))
    elif 'error' in line.lower() and 'favicon' not in line: print(line[:300])
json.dump(res, open(os.path.join(out, f'hitch_{q}.json'), 'w'))
for p in res:
    print(f"{p['id']:<18} {p['frames']:>4} frames in {p['secs']} s · median {p['median']} ms · p95 {p['p95']} · max {p['max']} · build {p['buildMs']} ms over {p['stepFrames']} frames, worst step {p['stepMax']}")
    for w in p['worst'][:6]:
        print(f"    #{w['f']:<4} tick {w['tick']:>7} render {w['render']:>7}  prog+{w['prog']} geo+{w['geo']} calls {w['calls']}  {' '.join(':'.join(map(str, e)) for e in w['ev'])[:160]}")
