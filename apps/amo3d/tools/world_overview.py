#!/usr/bin/env python3
"""Render tools/world_overview.mjs's dump as a shaded top-down map (north up). usage: world_overview.py <in.bin> <out.png>"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw

src, dst = sys.argv[1], sys.argv[2]
raw = open(src, 'rb').read()
hl = int(raw[:10]); meta = json.loads(raw[10:10 + hl]); o = 10 + hl
n = meta['n']
h = np.frombuffer(raw, np.float32, n * n, o).reshape(n, n); o += n * n * 4
col = np.frombuffer(raw, np.uint8, n * n * 3, o).reshape(n, n, 3).astype(np.float32); o += n * n * 3
WATER = -2
img = col.copy()
rock = np.array([118, 112, 104.]); snow = np.array([232, 236, 240.])
img[h > 45] = img[h > 45] * 0.4 + rock * 0.6
img[h > 95] = snow
gy, gx = np.gradient(h, meta['step'])
shade = np.clip(1.0 + (-gx - gy) * 0.9, 0.45, 1.5)
img = img * shade[..., None]
deep = np.clip((WATER - h) / 14, 0, 1)[..., None]
water = np.array([70, 120, 160.]) * (1 - deep) + np.array([24, 50, 90.]) * deep
img = np.where((h < WATER)[..., None], water, img)
im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
d = ImageDraw.Draw(im)
half, step = meta['half'], meta['step']
for s in meta['stamps']:
    px, pz = (s['x'] + half) / step, (s['z'] + half) / step
    d.ellipse([px - 2, pz - 2, px + 2, pz + 2], fill=(200, 30, 30))
    d.text((px + 3, pz - 5), s['id'], fill=(255, 255, 255))
for k in range(-5000, 5001, 1000):   # a 1 km grid
    p = (k + half) / step
    d.line([(p, 0), (p, n)], fill=(0, 0, 0), width=1); d.line([(0, p), (n, p)], fill=(0, 0, 0), width=1)
    d.text((p + 2, 2), str(k), fill=(255, 255, 0)); d.text((2, p + 2), str(k), fill=(255, 255, 0))
im = im.resize((n * 2, n * 2), Image.NEAREST)
im.save(dst)
print('saved', dst, 'max h', float(h.max()))
