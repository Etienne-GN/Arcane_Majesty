#!/usr/bin/env python3
"""Where the time goes under one function, in a CPU profile — once a culprit is known (cpu_spikes.py, or a slow step in
the hitch probe: 'villager', 'r397'…), what inside it costs.

usage: python3 tools/cpu_under.py <cpu.json> <functionName> [lines=25]
  Counts only samples with <functionName> on the stack; prints the self time (where the CPU actually was) and the
  inclusive time (on the stack at all) of every function under it. E.g. `createCharacter` showed skin.js's per-vertex
  weight normalising and the topo copies (2026-12-10).
"""
import collections
import json
import sys

p = json.load(open(sys.argv[1]))
root = sys.argv[2]
L = int(sys.argv[3]) if len(sys.argv) > 3 else 25
nodes = {n['id']: n for n in p['nodes']}
par = {}
for n in p['nodes']:
    for c in n.get('children', []):
        par[c] = n['id']


def chain(i):
    out = []
    while i in nodes:
        f = nodes[i]['callFrame']
        out.append(f"{f['functionName'] or '(anon)'}:{f['url'].split('/')[-1].split('?')[0]}:{f['lineNumber'] + 1}")
        i = par.get(i)
    return out


self_t, incl, tot = collections.Counter(), collections.Counter(), 0
for nid, c in collections.Counter(p['samples']).items():
    names = chain(nid)
    if not any(n.startswith(root + ':') for n in names):
        continue
    tot += c
    self_t[names[0]] += c
    for n in set(names):
        incl[n] += c
if not tot:
    sys.exit(f'no sample under {root}')
print('samples under', root, tot)
print('-- self')
for k, v in self_t.most_common(L):
    print(f"{v * 100 / tot:5.1f}% {k}")
print('-- inclusive')
for k, v in incl.most_common(L + 15):
    print(f"{v * 100 / tot:5.1f}% {k}")
