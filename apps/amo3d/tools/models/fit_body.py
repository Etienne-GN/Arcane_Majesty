#!/usr/bin/env python3
"""python3 tools/models/fit_body.py <points.json> <index> <spec> <out layer.json> — a body type's layer made by scaling
the base's rings (2026-12-09, the buffed and werewolf sheets): every ring (torso.1.<r>, arms.<side>.<r>, legs.<side>.<r>,
the hands arms.2/4, the feet legs.2/4) scaled about its own centre, by ring, width (x) and depth (z) apart; a limb's rings
can also be moved outward (broader shoulders carry the arms out). points.json: [{name: [x, y, z]}…] from the Sculptor's
__lab.points (rest positions, the base's layers applied). spec: buff_male | buff_female | wolf_male | wolf_female."""
import sys, json, re
from collections import defaultdict
pts = json.load(open(sys.argv[1]))[int(sys.argv[2])]
spec = sys.argv[3]

def lerp_table(tab, r):   # tab: [(ring, value)…] sorted; a ring between two listed takes the value between them
    if r <= tab[0][0]: return tab[0][1]
    for (a, va), (b, vb) in zip(tab, tab[1:]):
        if a <= r <= b: t = (r - a) / (b - a); return tuple(x + (y - x) * t for x, y in zip(va, vb)) if isinstance(va, tuple) else va + (vb - va) * t
    return tab[-1][1]

# torso rings: (ring, (width x, depth z)) — 0 neck … 2–6 shoulders and chest, 7–8 waist, 9–13 hips, 14 crotch
# arms rings: (ring, radial) — 0–1 shoulder cap, 2–5 deltoid/biceps, 6–7 elbow, 8–9 forearm, 10–15 wrist/hand
# legs rings: (ring, radial) — 0–5 thigh, 6–8 knee, 9–10 calf, 11–13 ankle
SPECS = {
    'buff_male': dict(
        torso=[(0, (1.10, 1.08)), (1, (1.12, 1.10)), (2, (1.08, 1.16)), (3, (1.13, 1.24)), (4, (1.12, 1.26)), (5, (1.12, 1.25)), (6, (1.13, 1.20)), (7, (1.02, 1.08)), (8, (0.96, 1.00)), (10, (0.99, 1.03)), (13, (1.03, 1.06)), (14, (1.03, 1.04))],
        arms=[(0, 1.08), (1, 1.15), (2, 1.24), (4, 1.24), (5, 1.20), (6, 1.10), (7, 1.10), (8, 1.22), (9, 1.18), (10, 1.08), (15, 1.06)],
        arm_out=0.016, hand=1.08,
        legs=[(0, 1.12), (2, 1.17), (5, 1.15), (6, 1.08), (8, 1.08), (9, 1.22), (10, 1.20), (11, 1.06), (13, 1.04)], foot=1.03),
    'buff_female': dict(
        torso=[(0, (1.12, 1.08)), (1, (1.16, 1.10)), (2, (1.10, 1.12)), (3, (1.10, 1.12)), (4, (1.08, 1.10)), (6, (1.08, 1.10)), (7, (1.02, 1.05)), (8, (0.97, 1.00)), (10, (1.00, 1.02)), (13, (1.02, 1.04)), (14, (1.02, 1.02))],
        arms=[(0, 1.14), (1, 1.18), (2, 1.24), (4, 1.24), (5, 1.18), (6, 1.10), (7, 1.08), (8, 1.18), (9, 1.16), (10, 1.06), (15, 1.04)],
        arm_out=0.014, hand=1.04,
        legs=[(0, 1.08), (2, 1.12), (5, 1.12), (6, 1.05), (8, 1.05), (9, 1.14), (10, 1.12), (11, 1.04), (13, 1.03)], foot=1.02),
}
# the werewolves: buffer still, the shoulders and arms most (a hulking upper body, long heavy forearms, big hands)
WOLF_LEGS = [(0, 1.12), (13, 1.1)]   # (the wolf's legs are built otherwise — the digitigrade shin: one even scale, no bands)
SPECS['wolf_male'] = dict(SPECS['buff_male'], legs=WOLF_LEGS,
    torso=[(0, (1.45, 1.35)), (1, (1.50, 1.38)), (2, (1.24, 1.30)), (3, (1.24, 1.36)), (4, (1.20, 1.36)), (5, (1.18, 1.32)), (6, (1.18, 1.26)), (7, (1.04, 1.10)), (8, (0.96, 1.00)), (10, (0.98, 1.02)), (13, (1.00, 1.04)), (14, (1.00, 1.02))],
    arms=[(0, 1.30), (1, 1.38), (2, 1.46), (4, 1.44), (5, 1.34), (6, 1.22), (7, 1.20), (8, 1.42), (9, 1.38), (10, 1.20), (15, 1.15)],
    arm_out=0.040, hand=1.30)
SPECS['wolf_female'] = dict(SPECS['buff_female'], legs=WOLF_LEGS,
    torso=[(0, (1.30, 1.22)), (1, (1.34, 1.24)), (2, (1.16, 1.18)), (3, (1.15, 1.18)), (4, (1.12, 1.14)), (6, (1.12, 1.14)), (7, (1.02, 1.06)), (8, (0.96, 1.00)), (10, (0.99, 1.02)), (13, (1.01, 1.03)), (14, (1.01, 1.02))],
    arms=[(0, 1.18), (1, 1.24), (2, 1.30), (4, 1.30), (5, 1.22), (6, 1.14), (7, 1.12), (8, 1.28), (9, 1.24), (10, 1.12), (15, 1.10)],
    arm_out=0.022, hand=1.20)
S = SPECS[spec]

rings = defaultdict(list)
for k, p in pts.items():
    m = re.match(r'^(torso\.1|arms\.[1-4]|legs\.[1-4])\.(\d+)\.[^.]+$', k)
    if m: rings[(m.group(1), int(m.group(2)))].append(k)
cent = {r: [sum(pts[k][i] for k in ks) / len(ks) for i in range(3)] for r, ks in rings.items()}
out = {}
for (grp, r), ks in rings.items():
    c = cent[(grp, r)]
    if grp == 'torso.1': sx, sz = lerp_table(S['torso'], r); dx_out = 0
    elif grp in ('arms.1', 'arms.3'): sx = sz = lerp_table(S['arms'], r); dx_out = S['arm_out']
    elif grp in ('arms.2', 'arms.4'): sx = sz = S['hand']; dx_out = S['arm_out']
    elif grp in ('legs.1', 'legs.3'): sx = sz = lerp_table(S['legs'], r); dx_out = 0
    else: sx = sz = S['foot']; dx_out = 0
    side = 1 if c[0] > 0 else -1
    for k in ks:
        p = pts[k]; dx = (p[0] - c[0]) * (sx - 1) + side * dx_out; dz = (p[2] - c[2]) * (sz - 1)
        # the hands scale about the wrist, not their own small rings (the fingers keep their spacing)
        if abs(dx) > 1e-5 or abs(dz) > 1e-5: out[k] = [round(dx, 5), 0, round(dz, 5)]
# the hands: whole, about the wrist (arms.<s>.15's centre), so the palm and the fingers grow together
for s, h in (('1', '2'), ('3', '4')):
    w = cent.get((f'arms.{s}', 15))
    if not w: continue
    for k, p in pts.items():
        if re.match(rf'^arms\.{h}(\.|$)', k):
            side = 1 if w[0] > 0 else -1
            out[k] = [round((p[0] - w[0]) * (S['hand'] - 1) + side * S['arm_out'], 5), round((p[1] - w[1]) * (S['hand'] - 1), 5), round((p[2] - w[2]) * (S['hand'] - 1), 5)]
# the werewolf's claws (base.js section 'claws'): moved as the hand on their side
for k, p in pts.items():
    if not k.startswith('claws.'): continue
    s_ = '1' if p[0] > 0 else '3'; w = cent.get((f'arms.{s_}', 15))
    if not w: continue
    side = 1 if w[0] > 0 else -1
    out[k] = [round((p[0] - w[0]) * (S['hand'] - 1) + side * S['arm_out'], 5), round((p[1] - w[1]) * (S['hand'] - 1), 5), round((p[2] - w[2]) * (S['hand'] - 1), 5)]
json.dump(out, open(sys.argv[4], 'w'), indent=0)
print(f'{spec}: {len(out)} points moved → {sys.argv[4]}')
