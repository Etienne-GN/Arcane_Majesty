# New Ravenspire's streets (0.71): the lore DB's "fortified capital of the Shadow Legion". On top of the plan
# (data/scripts/ravenspire_plan.py): slate walls one can read, the squares paved, the Legion's drill yard in the empty
# north-east, gardens of yew between the rows, and the furniture of streets where people live. Run it again freely: what it
# laid is marked "by": "dress" and is laid anew. python3 tools/ravenspire_dress.py → src/content/regions/new_ravenspire.json
import json, math, random
P = 'src/content/regions/new_ravenspire.json'; d = json.load(open(P)); R = random.Random(71)
for k in ('props', 'roads'): d[k] = [p for p in d[k] if p.get('by') != 'dress']
# (a city founded within living memory has no broken columns: yews and fires stand in their places round the square)
for i, p in enumerate(q for q in d['props'] if q['type'] == 'umbral_column' or q.get('was')): p['was'] = 'umbral_column'; p['type'] = 'brazier' if i % 2 else 'yew'; p.pop('len', None)
WALLS = ['#6d6878', '#625d6c', '#77717f', '#6a6270', '#7d7680', '#5e5a6a']; ROOFS = ['#322c42', '#3a3248', '#2e2a3c', '#4c2836', '#363046']
for i, b in enumerate(d['buildings']):
    r = random.Random(i * 7 + 3); b['wall'] = r.choice(WALLS); b['roof'] = r.choice(ROOFS); b['timber'] = '#3c3746'
    b.pop('banner', None)
    if r.random() < 0.16 or b.get('name') or max(b['w'], b['d']) > 13: b['banner'] = r.choice(['#6e1a2c', '#6e1a2c', '#3c2a66'])
    b['lantern'] = r.random() < 0.12
d['palette'].update(grassA='#48523c', grassB='#5a6244', paved='#6c6778', road='#5c545c', dirt='#5a4e46'); d['undergrowth'] = 0.6
road = lambda pts, w, kind='paved': d['roads'].append({'pts': [list(p) for p in pts], 'w': w, 'kind': kind, 'by': 'dress'})
road([(-6, 30), (6, 30)], 40); road([(0, 12), (0, -4)], 22)                     # the palace square, up to its court
road([(-34, 58), (-22, 62)], 30); road([(-50, 44), (-30, 56)], 9)               # the market
road([(-14, 44), (-22, 56)], 9); road([(-52, 28), (-20, 32)], 8); road([(30, 38), (18, 32)], 9)
road([(24, 22), (40, 10), (39, -12), (40, -40), (34, -64)], 6)                  # to the drill yard
road([(22, -84), (46, -84)], 46, 'road'); road([(28, -108), (24, -122), (16, -132)], 5, 'road')
def rect(b, x, z):
    c, s = math.cos(b.get('ry', 0)), math.sin(b.get('ry', 0)); dx, dz = x - b['x'], z - b['z']; u, v = dx * c - dz * s, dx * s + dz * c
    return math.hypot(max(0, abs(u) - b['w'] / 2), max(0, abs(v) - b['d'] / 2))
def seg(p, a, b):
    vx, vz = b[0] - a[0], b[1] - a[1]; L = vx * vx + vz * vz or 1; t = max(0, min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / L)); return math.hypot(p[0] - a[0] - vx * t, p[1] - a[1] - vz * t)
wall = lambda x, z: min(rect(b, x, z) for b in d['buildings'])
lane = lambda x, z: min(min(seg((x, z), a, b) for a, b in zip(r['pts'], r['pts'][1:])) - r['w'] / 2 for r in d['roads'])
KEEP = [(p['x'], p['z'], 2.6) for p in d['people']] + [(g['x'], g['z'], 7) for g in d['gates']] + [(s['x'], s['z'], 2) for s in d['signs']] + [(d['start']['x'], d['start']['z'], 8)]
def door(b): return b['x'] + math.sin(b.get('ry', 0)) * (b['d'] / 2 + 1), b['z'] + math.cos(b.get('ry', 0)) * (b['d'] / 2 + 1)
DOORS = [door(b) for b in d['buildings']]
def ok(x, z, m=1.0, dr=1.5):
    return math.hypot(x, z) < 145 and wall(x, z) > 0.15 and all(math.hypot(x - a, z - b) > r for a, b, r in KEEP) and all(math.hypot(x - p['x'], z - p['z']) > m + (3 if p['type'] in ('keep', 'umbral_spire', 'well', 'stall') else 0.6) for p in d['props'] if p['type'] != 'stone_wall') and all(math.hypot(x - a, z - b) > dr for a, b in DOORS)
def put(t, x, z, ry=0.0, m=1.0, dr=1.5, **o):
    if ok(x, z, m, dr): d['props'].append({'type': t, 'x': round(x, 1), 'z': round(z, 1), 'ry': round(ry, 3), 'by': 'dress', **o}); return True
# the squares: standards and fires round them, benches, clipped yew
for i in range(12):
    a = i / 12 * math.tau + 0.13; put('banner' if i % 2 else 'brazier', 21.5 * math.cos(a), 30 + 19 * math.sin(a), math.pi / 2 - a + math.pi, 1.6)
for x in (-9, 9):
    for z in (8, 2): put('hedge', x, z, math.pi / 2, 1, len=4)
for a in (0.6, 1.5, 2.6, 3.9, 5.2): put('brazier', -28 + 17 * math.cos(a), 60 + 15 * math.sin(a), 0, 1.6)
for x, z in ((-40, 66), (-38, 52), (-18, 70), (-16, 60)): put(R.choice(['crate', 'barrel', 'cart']), x, z, R.random() * 6, 1.2); put('crate', x + 1.1, z + 0.5, R.random(), 0.3)
# the Legion's yard: a beaten drill ground, figures to strike, racks, tents in two rows, standards
for i in range(6): put('dummy', 16 + i * 6, -98, 0, 1)
for x in (14, 54): put('rack', x, -92, math.pi / 2 if x > 30 else -math.pi / 2, 1)
for i in range(6): put('tent', 13 + i * 8, -114 if i not in (1, 2) else -117, 0, 2.4)
for i in range(5): put('tent', 66, -100 + i * 8, -math.pi / 2, 2.4)
for x, z in ((12, -62), (56, -62), (12, -106), (58, -106)): put('banner', x, z, 0, 1.4); put('brazier', x + 2.4, z, 0, 1)
for x, z, r in ((22, -60, 0), (48, -60, 0), (62, -72, math.pi / 2), (8, -80, math.pi / 2), (8, -92, math.pi / 2)): put('fence', x, z, r, 1, len=9)
for x, z in ((60, -58), (6, -70), (72, -110)): put('cart', x, z, R.random() * 6, 1.4); put('crate', x + 2.2, z, 0.4, 0.5); put('barrel', x + 2.6, z + 1.2, 0, 0.4)
# along the streets: what stands against a house's wall
for r in d['roads'][:]:
    if r.get('by') == 'dress' or len(r['pts']) < 2: continue
    run = 4.0
    for (ax, az), (bx, bz) in zip(r['pts'], r['pts'][1:]):
        L = math.hypot(bx - ax, bz - az) or 1; run += L
        if run < 8: continue
        run = 0; side = R.choice((-1, 1)); nx, nz = -(bz - az) / L * side, (bx - ax) / L * side
        for off in [r['w'] / 2 + q * 0.3 for q in range(0, 9)]:
            x, z = ax + nx * off, az + nz * off; w = wall(x, z)
            if 0.45 < w < 0.95:
                t = R.choices(['barrel', 'crate', 'bench', 'hedge', 'brazier', 'banner'], [5, 5, 4, 3, 1, 1])[0]
                if put(t, x, z, math.atan2(-nx, -nz), 1.2, 1.7, **({'len': 1.8} if t == 'hedge' else {})) and t in ('barrel', 'crate') and R.random() < 0.6: put(R.choice(['barrel', 'crate']), x + (bx - ax) / L * 0.95, z + (bz - az) / L * 0.95, R.random(), 0.2, 1.5)
                break
# the ground left between the rows: yews and hedges, gardens gone a little wild
n = 0
for _ in range(9000):
    if n >= 95: break
    x, z = R.uniform(-140, 140), R.uniform(-140, 140)
    if wall(x, z) > 2.4 and lane(x, z) > 2.2 and not (4 < x < 74 and -122 < z < -56) and math.hypot(x, z + 18) > 34 and ok(x, z, 3.4, 3): n += bool(put(R.choices(['yew', 'hedge'], [3, 1])[0], x, z, R.random() * 6.28, 3.4, 3, **({'scale': round(R.uniform(0.75, 1.35), 2)})))
json.dump(d, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter; print(Counter(p['type'] for p in d['props'] if p.get('by') == 'dress'))
