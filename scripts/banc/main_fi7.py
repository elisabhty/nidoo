#!/usr/bin/env python3
"""La main droite de fi7 (vitiligo, couettes) : sa peau pâle avait été prise pour de la robe. Son masque et ses calques
coupaient la main en deux (25 déc. 2026, en découpant les personnages pour les faire bouger : src/lib/membres.ts).
La main rejoint le calque du haut, avec le bras ; la robe reprend son bord dessous. À lancer une seule fois."""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HD = Path(__file__).resolve().parents[2] / 'public/art/persos/hd'
W, H, AY = 600, 880, 640
f = np.array(Image.open(HD / 'fi7.webp').convert('RGBA')).astype(np.float32)
m = np.array(Image.open(HD / 'fi7-m.webp').convert('RGB'))
at = np.array(Image.open(HD / 'fi7-c.webp').convert('RGBA'))
rgb, a = f[..., :3], f[..., 3]
# la robe est rose vif, la main crème ou caramel : on les sépare à la teinte, autour du poignet droit
y, x = np.mgrid[0:H, 0:W]
lab = cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2LAB).astype(int)
rose = (lab[..., 1] - 128 > 24) & (lab[..., 2] - 128 < 16)
zone = (x > 410) & (x < 475) & (y > 470) & (y < 626) & (a > 40)
main = (zone & ~rose).astype(np.uint8)
main = cv2.morphologyEx(cv2.morphologyEx(main, cv2.MORPH_OPEN, np.ones((3, 3))), cv2.MORPH_CLOSE, np.ones((7, 7)))
n, et, st, _ = cv2.connectedComponentsWithStats(main)
main = et == 1 + np.argmax(st[1:, 4])
main = cv2.morphologyEx(main.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9))).astype(bool) & (a > 40)
m[main] = (255, 0, 0)
doux = np.clip(cv2.GaussianBlur(main.astype(np.float32), (0, 0), 0.9) * 1.7 - 0.25, 0, 1)
# le calque du haut (en haut à droite de l'atlas, ses lignes 240 à 880) : la main entière
haut = at[0:AY, W:2 * W]
h = np.zeros((H, W, 4), np.float32); h[H - AY:] = haut
g = doux * (a / 255)
for c in range(3):
    h[..., c] = np.where(g > h[..., 3] / 255, rgb[..., c], h[..., c])
h[..., 3] = np.maximum(h[..., 3], g * 255)
at[0:AY, W:2 * W] = np.clip(h[H - AY:], 0, 255).astype(np.uint8)
# le calque du bas : sans la main ; le bord de la robe va droit de la taille à l'ourlet, comblé avec son étoffe
bas = at[AY:2 * AY, 0:W].astype(np.float32)
b = np.zeros((H, W, 4), np.float32); b[H - AY:] = bas
trou = cv2.dilate(main.astype(np.uint8), np.ones((9, 9))).astype(bool)
y0, x0, y1, x1 = 543, 414, 632, 436
for yy in range(y0, y1 + 1):
    bord = x0 + (x1 - x0) * (yy - y0) / (y1 - y0)
    xe = int(bord) - 6
    while xe > 300 and (trou[yy, xe] or b[yy, xe, 3] < 235):
        xe -= 1
    for xx in range(xe, 480):
        k = min(1, max(0, bord - xx + 0.5))
        if k <= 0:
            b[yy, xx, 3] = 0
            continue
        s = b[yy, max(0, 2 * xe - xx - 1)]
        t = 1 - 0.16 * (1 - min(1, max(0, (bord - xx) / 12)))
        b[yy, xx, :3] = s[:3] * t
        b[yy, xx, 3] = 255 * k
at[AY:2 * AY, 0:W] = np.clip(b[H - AY:], 0, 255).astype(np.uint8)
Image.fromarray(m).save(HD / 'fi7-m.webp', lossless=True)
Image.fromarray(at).save(HD / 'fi7-c.webp', quality=94, method=6, exact=True)
