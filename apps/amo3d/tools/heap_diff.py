#!/usr/bin/env python3
"""Compare two heap snapshots (tools/headless.mjs ["heap", name]): what grew, by constructor.

    python3 tools/heap_diff.py before.heapsnapshot after.heapsnapshot [top]

Prints each snapshot's total, then the constructors whose self size grew the most (MB, count). Typed arrays' backing
stores show as 'system / JSArrayBufferData' or under 'ArrayBuffer'.
"""
import json, sys, collections


def load(path):
    s = json.load(open(path))
    meta = s['snapshot']['meta']
    f = meta['node_fields']
    types = meta['node_types'][0]
    nf = len(f)
    it, iname, isz = f.index('type'), f.index('name'), f.index('self_size')
    nodes, strings = s['nodes'], s['strings']
    agg = collections.defaultdict(lambda: [0, 0])
    total = 0
    for i in range(0, len(nodes), nf):
        t = types[nodes[i + it]]
        sz = nodes[i + isz]
        total += sz
        name = strings[nodes[i + iname]] if t in ('object', 'native', 'closure', 'hidden', 'synthetic') else t
        if t == 'closure': name = 'closure ' + name
        k = (t, name[:80])
        agg[k][0] += sz
        agg[k][1] += 1
    return total, agg


def main():
    a, b = sys.argv[1], sys.argv[2]
    top = int(sys.argv[3]) if len(sys.argv) > 3 else 30
    ta, A = load(a)
    tb, B = load(b)
    print(f'before {ta / 1e6:.1f} MB · after {tb / 1e6:.1f} MB · grew {(tb - ta) / 1e6:+.1f} MB')
    rows = []
    for k in set(A) | set(B):
        sa, ca = A.get(k, [0, 0])
        sb, cb = B.get(k, [0, 0])
        rows.append((sb - sa, cb - ca, sb, k))
    rows.sort(reverse=True)
    for d, dc, sb, (t, n) in rows[:top]:
        print(f'{d / 1e6:+8.2f} MB {dc:+8d}  (now {sb / 1e6:7.2f} MB)  {t:9s} {n}')


if __name__ == '__main__':
    main()
