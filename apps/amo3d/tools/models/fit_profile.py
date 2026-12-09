#!/usr/bin/env python3
"""python3 tools/models/fit_profile.py <subject> <sheet.jpg> — after shots.mjs <subject>: the sheet's figure and the
model's, front and side, measured at every height (as a fraction of the figure's height, soles 0 → top of the head 1):
the body's width (front) and depth (side) — the middle run of figure pixels — and each arm's and leg's width (front).
Prints sheet/model ratios per 2% of height: what tools/models/fit_body.py scales the rings by. (2026-12-09)"""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image
app = Path(__file__).resolve().parents[2]
subject, sheet = sys.argv[1], sys.argv[2]
D = app / 'tools/.out/models'
CROPS = {'front': (10, 95, 350, 585), 'side': (345, 95, 560, 585)}

def mask_sheet(im):
    a = np.asarray(im).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = np.array([59, 59, 59])   # the sheet's backdrop
    return np.abs(a - bg).sum(-1) > 40

def mask_shot(im):
    a = np.asarray(im).astype(int); return np.abs(a[..., 0] - a[..., 2]) > 14

def runs(row):
    idx = np.flatnonzero(row)
    if not len(idx): return []
    cut = np.flatnonzero(np.diff(idx) > 2)
    return [(idx[s], idx[e]) for s, e in zip(np.r_[0, cut + 1], np.r_[cut, len(idx) - 1])]

def profile(m):
    rows = np.flatnonzero(m.any(1)); top, bot = rows[0], rows[-1]; H = bot - top
    cols = np.flatnonzero(m.any(0)); mid = (cols[0] + cols[-1]) / 2
    out = {}
    for y in range(top, bot + 1):
        f = round((bot - y) / H, 2)
        rs = runs(m[y])
        if not rs: continue
        body = min(rs, key=lambda r: 0 if r[0] <= mid <= r[1] else min(abs(r[0] - mid), abs(r[1] - mid)))
        side = [r for r in rs if r is not body]
        out.setdefault(f, []).append(((body[1] - body[0]) / H, [(r[1] - r[0]) / H for r in side], len(rs)))
    return {f: (np.mean([v[0] for v in vs]), np.mean([np.mean(v[1]) if v[1] else 0 for v in vs]), max(v[2] for v in vs)) for f, vs in out.items()}

res = {}
for view, box in CROPS.items():
    s = profile(mask_sheet(Image.open(sheet).convert('RGB').crop(box)))
    m = profile(mask_shot(Image.open(D / f'{subject}_{view}.png').convert('RGB')))
    res[view] = {f: (s[f], m[f]) for f in sorted(s) if f in m}
print(f'{"h":>5} | front body  s/m  | limb s/m (n runs) | side depth s/m')
for f in sorted(res['front']):
    if round(f * 100) % 2: continue
    (sb, sl, sn), (mb, ml, mn) = res['front'][f]
    sd = res['side'].get(f)
    side = f'{sd[0][0]:.3f}/{sd[1][0]:.3f} = {sd[0][0] / sd[1][0]:.2f}' if sd and sd[1][0] else ''
    limb = f'{sl:.3f}/{ml:.3f} = {sl / ml:.2f} ({sn}/{mn})' if ml and sl else f'({sn}/{mn})'
    print(f'{f:5.2f} | {sb:.3f}/{mb:.3f} = {sb / mb:.2f} | {limb:24s} | {side}')
json.dump({v: {str(k): x for k, x in d.items()} for v, d in res.items()}, open(D / f'profile_{subject}.json', 'w'), default=float)
