#!/usr/bin/env python3
"""Draw node_world.mjs's region dump as a shaded top-down map (north up), with contours, the steep ground (slope > 1)
in red, and labelled points. usage: region_map.py <in.bin> <out.png> [name:x,z ...]"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
raw = open(sys.argv[1], 'rb').read(); m = json.loads(raw[:200]); n = (m['nz'], m['nx'])
h = np.frombuffer(raw, np.float32, n[0] * n[1], 200).reshape(n)
gy, gx = np.gradient(h, m['step']); slope = np.hypot(gx, gy)
shade = np.clip(1.0 + (-gx - gy) * 0.6, 0.35, 1.6)
base = np.interp(h, [-2, 20, 80, 200, 400, 800], [60, 110, 140, 170, 215, 250])
img = np.stack([base * shade] * 3, -1)
img[slope > 1.0] = img[slope > 1.0] * 0.5 + np.array([200, 40, 40.]) * 0.5
img[h < -2] = [60, 100, 150]
for c in range(50, 1000, 50): img[(np.abs(h - c) < 1.2 * m['step'] * np.maximum(slope, 0.05) / 2)] = [30, 30, 30] if c % 200 else [0, 0, 120]
im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)); scale = max(1, 900 // max(n)); im = im.resize((n[1] * scale, n[0] * scale), Image.NEAREST); d = ImageDraw.Draw(im)
for a in sys.argv[3:]:
    name, xz = a.split(':'); x, z = map(float, xz.split(',')); px, pz = (x - m['x0']) / m['step'] * scale, (z - m['z0']) / m['step'] * scale
    d.ellipse([px - 4, pz - 4, px + 4, pz + 4], fill=(255, 220, 0)); d.text((px + 6, pz - 6), name, fill=(255, 255, 0))
d.text((6, 6), f"x {m['x0']}..{m['x0'] + (n[1] - 1) * m['step']}  z {m['z0']}..  step {m['step']} m  contours 50 m (blue 200 m), red = slope > 1  max {h.max():.0f} m", fill=(255, 255, 255))
im.save(sys.argv[2]); print(sys.argv[2])
