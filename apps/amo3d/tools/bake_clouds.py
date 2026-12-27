#!/usr/bin/env python3
"""The sky's clouds (engine/clouds.js): python3 tools/bake_clouds.py [out.webp]   (~1 min)
Eight clouds, each a small volume of vapour — heaped lobes on a flat base, their edges worn by noise — with the light that
gets through it worked out from four sides. One 1024 x 1024 picture: 2 columns x 4 rows; the last two are thin high streaks.
R: lit from the right, G: from above, B: from the viewer's side, A: how thick it is. (From the left = the picture turned round.)"""
import sys, os
import numpy as np
from PIL import Image
W, H, D = 512, 256, 128

def noise(rng, power, aniso=(1, 1, 1)):
    f = [np.fft.fftfreq(n) * n for n in (H, D)] + [np.fft.rfftfreq(W) * W]
    k = np.sqrt((f[0][:, None, None] * aniso[1] * 2) ** 2 + (f[1][None, :, None] * aniso[2] * 4) ** 2 + (f[2][None, None, :] * aniso[0]) ** 2)
    k[0, 0, 0] = 1
    a = np.fft.rfftn(rng.standard_normal((H, D, W), dtype=np.float32)) * (k ** -power) * (k > 3)
    n = np.fft.irfftn(a, s=(H, D, W), axes=(0, 1, 2)).astype(np.float32)
    return n / n.std()

def heap(rng, wide):
    """lobes: x, y (up), z, r in units of the picture's height"""
    L = []; n = 5 + int(rng.integers(0, 3))
    peak = rng.uniform(-0.25, 0.25) * wide
    for i in range(n):   # the body, along the base
        x = (i / (n - 1) - 0.5) * 2 * wide; t = max(0, 1 - abs(x - peak) / (1.25 * wide)); r = 0.10 + 0.15 * t * rng.uniform(0.8, 1.15)
        L.append((x, 0.2 + r * 0.45, rng.uniform(-0.06, 0.06), r))
    for x, y, z, r in list(L):   # heads heaped on it
        for _ in range(3):
            a = rng.uniform(0.35, 2.8); q = r * rng.uniform(0.4, 0.68); L.append((x + np.cos(a) * r * 0.85, y + np.sin(a) * r * 0.85, z + rng.uniform(-0.6, 0.6) * r, q))
    return L

def cloud(seed, streak=False):
    rng = np.random.default_rng(seed)
    y = (1 - (np.arange(H) + 0.5) / H)[:, None, None]; z = (((np.arange(D) + 0.5) / D - 0.5) * 1.0)[None, :, None]; x = (((np.arange(W) + 0.5) / W - 0.5) * 2)[None, None, :]
    if streak:
        n = noise(rng, 1.6, (4.5, 0.7, 1)); bend = 0.5 + 0.07 * np.sin(x * 2.4 + seed)
        body = np.exp(-((y - bend) / 0.13) ** 2) * np.clip(1 - np.abs(x) / 0.92, 0, 1) ** 0.8 * np.exp(-(z / 0.2) ** 2)
        d = np.clip(body * 1.5 + n * 0.3 * body ** 0.5 - 0.55, 0, 1) * 0.12
    else:
        f = np.full((H, D, W), -9, np.float32)
        for lx, ly, lz, r in heap(rng, rng.uniform(0.42, 0.62)):
            f = np.maximum(f, (1 - np.sqrt((x - lx) ** 2 + ((y - ly) * 1.08) ** 2 + (z - lz) ** 2) / r) * (r / 0.2) ** 0.5)
        big, fine = noise(rng, 2.1), noise(rng, 1.75)
        f = f + 0.12 * big + 0.085 * fine
        base = np.clip((y - 0.185 - 0.012 * big) / 0.05, 0, 1)   # a flat, soft base
        d = np.clip(f * 5, 0, 1) * base
    edge = np.clip(np.minimum((1 - np.abs(x)) / 0.05, np.minimum(y, 1 - y) / 0.04), 0, 1); d = (d * edge).astype(np.float32)
    s = 30 / H   # how much a step through full cloud stops
    T = lambda a: np.exp(-a * s * 0.42) * 0.72 + np.exp(-a * s * 0.07) * 0.28   # (what comes straight through, and what is scattered on)
    top = np.cumsum(d, 0); right = np.cumsum(d[:, :, ::-1], 2)[:, :, ::-1]; front = np.cumsum(d, 1)
    seen = np.exp(-(front - d) * s * 1.6); a = 1 - np.exp(-d * s * 1.6); w = seen * a; al = w.sum(1)
    out = [np.where(al > 1e-4, (w * T(l)).sum(1) / np.maximum(al, 1e-4), 0) for l in (right * 0.7 + top * 0.3, top, front * 0.75 + top * 0.25)]
    return np.stack(out + [al], -1)

def bleed(im):   # the colour carried out under the clear parts, so no dark rim shows when it is drawn small
    c, a = im[..., :3] * im[..., 3:], im[..., 3:].copy(); r, ra = c.copy(), a.copy()
    for k in (1, 2, 4, 8, 16, 32):
        for ax in (0, 1): r = r + np.roll(r, k, ax) * 0.5 + np.roll(r, -k, ax) * 0.5; ra = ra + np.roll(ra, k, ax) * 0.5 + np.roll(ra, -k, ax) * 0.5
        m = ra.max() + 1e-9; r /= m; ra /= m
    far = r / np.maximum(ra, 1e-7); t = np.clip(im[..., 3:] * 12, 0, 1)
    im[..., :3] = im[..., :3] * t + far * (1 - t); return im

sheet = np.zeros((H * 4, W * 2, 4), np.float32)
for i, sd in enumerate([11, 23, 37, 41, 59, 67, 71, 83]):
    sheet[(i // 2) * H:(i // 2 + 1) * H, (i % 2) * W:(i % 2 + 1) * W] = bleed(cloud(sd, i >= 6))
    print(i, 'thick', round(float(sheet[(i // 2) * H:(i // 2 + 1) * H, (i % 2) * W:(i % 2 + 1) * W, 3].mean()), 3), flush=True)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../public/sky/clouds.webp')
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
Image.fromarray((np.clip(sheet, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(out, quality=88, alpha_quality=90, method=6, exact=True)
print(out, os.path.getsize(out) // 1024, 'KB')
