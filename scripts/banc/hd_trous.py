#!/usr/bin/env python3
"""Deux jours restés dans les figurines HD (23 déc. 2026) : on voyait le fond entre le cou de f02 et son tee-shirt, et
entre le serre-tête de fi3 et ses cheveux. Le tee-shirt monte jusqu'au cou, et les cheveux rejoignent le serre-tête.
  python3 scripts/banc/hd_trous.py          (une seule fois ; refait aussi la petite image des galeries)
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ART = Path(__file__).resolve().parents[2] / 'public/art/persos'


def ouvrir(n):
    return np.array(Image.open(ART / 'hd' / n).convert('RGBA')).astype(np.float32)


def garder(a, n):
    Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8)).save(ART / n, quality=92, method=6, alpha_quality=100, exact=True)


# le trou : transparent, enfermé par la silhouette, dans la zone donnée
def trou(a, y0, y1, x0, x1):
    m = np.zeros(a.shape[:2], bool)
    al = a[..., 3]
    dehors = nd.binary_dilation(~nd.binary_fill_holes(al > 30), iterations=3)
    m[y0:y1, x0:x1] = (al[y0:y1, x0:x1] < 252)
    return m & ~dehors


a, c = ouvrir('f02.webp'), ouvrir('f02-c.webp')
m = trou(a, 372, 412, 250, 356)
ys, xs = np.nonzero(m)
bas = {x: ys[xs == x].max() for x in np.unique(xs)}
for x, yb in bas.items():
    for y in ys[xs == x]:
        src = a[min(yb + 3 + (yb - y), 879), np.clip(x, 280, 328)]
        haut_ = ys[xs == x].min()
        a[y, x, :3] = src[:3] * (0.9 + 0.1 * min(1, (y - haut_) / 9))
        a[y, x, 3] = 255
        c[y - 240, 600 + x] = a[y, x]
garder(a, 'hd/f02.webp')
garder(c, 'hd/f02-c.webp')

b, d = ouvrir('fi3.webp'), ouvrir('fi3-c.webp')
m = trou(b, 20, 240, 90, 480)
b[m, 3] = 255
d[:640, :600][m[:640]] = b[:640][m[:640]]
garder(b, 'hd/fi3.webp')
garder(d, 'hd/fi3-c.webp')
for n, im in (('f02', a), ('fi3', b)):
    p = np.dstack([im[..., :3] * im[..., 3:] / 255, im[..., 3]])
    q = np.dstack([np.array(Image.fromarray(p[..., k]).resize((300, 440), Image.LANCZOS)) for k in range(4)])
    al = np.clip(q[..., 3:], 0, 255)
    garder(np.dstack([np.where(al > 1, q[..., :3] / np.maximum(al, 1) * 255, 0), al]), f'{n}.webp')
print('trous fermés :', len(bas), int(m.sum()))
