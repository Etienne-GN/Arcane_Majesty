#!/usr/bin/env python3
"""The longest busy runs in a CPU profile, and what was running in them — for a hitch that carries no label in the
hitch probe (no step, no tail, no shader compile: something outside the place-building steps took the frame).

usage: python3 tools/cpu_spikes.py <cpu.json> [runs=3] [lines=28]
  <cpu.json>: a Chrome CPU profile — headless.mjs writes one with the step ["profile", ms] (see docs/3d/PERF_BUDGET.md,
  "Hunting stutters"). A "run" is a stretch of samples with no idle between them: one long frame, usually. For each of
  the longest runs it prints the share of its samples each function was on the stack for (inclusive time), so the
  culprit reads from the top: the frame loop, then the system, then the function that took the time.
"""
import collections
import json
import sys

p = json.load(open(sys.argv[1]))
N = int(sys.argv[2]) if len(sys.argv) > 2 else 3
L = int(sys.argv[3]) if len(sys.argv) > 3 else 28
nodes = {n['id']: n for n in p['nodes']}
par = {}
for n in p['nodes']:
    for c in n.get('children', []):
        par[c] = n['id']


def nm(i):
    f = nodes[i]['callFrame']
    return f"{f['functionName'] or '(anon)'}:{f['url'].split('/')[-1].split('?')[0]}:{f['lineNumber'] + 1}"


idle = {i for i, n in nodes.items() if n['callFrame']['functionName'] in ('(idle)', '(program)', '(garbage collector)')}
gc = {i for i, n in nodes.items() if n['callFrame']['functionName'] == '(garbage collector)'}
t, runs, cur = 0, [], None
for s, d in zip(p['samples'], p['timeDeltas']):
    t += d
    if s not in idle or s in gc:   # (a garbage collection inside a frame counts as busy)
        if cur is None:
            cur = [t, t, []]
        cur[1] = t
        cur[2].append(s)
    elif cur:
        runs.append(cur)
        cur = None
runs.sort(key=lambda r: r[1] - r[0], reverse=True)
for r in runs[:N]:
    print('run', round((r[1] - r[0]) / 1000, 1), 'ms ·', len(r[2]), 'samples')
    incl = collections.Counter()
    for s in r[2]:
        i, seen = s, set()
        while i in nodes:
            k = nm(i)
            if k not in seen:
                incl[k] += 1
                seen.add(k)
            i = par.get(i)
    for k, v in incl.most_common(L):
        print(f"   {v * 100 / len(r[2]):5.1f}% {k}")
