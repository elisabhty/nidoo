#!/usr/bin/env python3
"""Où se séparent la manche et le corps, sur chaque haut de la boutique (25 déc. 2026, pour faire bouger les bras).
Tous sont dessinés sur la même poupée (habits_portes.py) : le pli sombre entre la manche et le corps est toujours à peu
près au même endroit. On suit le chemin le plus sombre dans une bande étroite autour de lui, une fois pour toutes ;
habille.ts sait ensuite amener ces points sur le corps de chaque personnage.

  python3 scripts/banc/manches.py        écrit src/lib/manches.ts (et /tmp/manches.jpg pour vérifier d'un coup d'oeil)
"""
import re
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

R = Path(__file__).resolve().parents[2]
C = {a: [int(v) for v in b.split(',')] for a, b in re.findall(r"^\s+(\w+): \[([^\]]+)\]", (R / 'src/lib/couture.ts').read_text().split('MAIN_GAUCHE')[0], re.M)}
HAUTS = ['colroule', 'chemise', 'mariniere', 'torsade', 'sweat', 'gilet', 'losanges', 'polo', 'demizip', 'blouse', 'capuche', 'noel', 'robe', 'robemaille', 'velours', 'salopette', 'manteau', 'fourrure', 'trench', 'blazer', 'bomber', 'chevrons', 'doudoune', 'perfecto']
Y0, Y1, PAS = 418, 562, 18
# x attendu du pli gauche, à l'aisselle puis au poignet (le droit : en miroir, sauf s'il est donné) ; largeur de la bande
BASE = (218, 206)
REGLES = {
    'fourrure': {'g': (212, 203), 'd': (393, 404), 'l': 5}, 'blouse': {'g': (217, 206), 'd': (384, 399), 'l': 5},
    'robe': {'g': (213, 199), 'd': (389, 406), 'l': 5}, 'velours': {'g': (216, 196), 'l': 9},
    'manteau': {'g': (212, 199), 'd': (395, 408), 'l': 7}, 'doudoune': {'g': (212, 199), 'l': 8},
    'blazer': {'g': (212, 201), 'd': (396, 406), 'l': 7},
}


def charge(n):
    x0, y0, _, _, _ = C[n]
    c, s = Image.new('RGBA', (600, 880)), Image.new('RGB', (600, 880))
    c.paste(Image.open(R / f'public/art/tenue/{n}.webp').convert('RGBA'), (x0, y0))
    s.paste(Image.open(R / f'public/art/tenue/{n}-p.webp').convert('RGB'), (x0, y0))
    return np.array(c), np.array(s)[..., 0]


def pli(c, peau, xa, xb, large):
    L = cv2.GaussianBlur(cv2.cvtColor(c[..., :3], cv2.COLOR_RGB2GRAY).astype(np.float32), (3, 3), 0.8)
    moy = cv2.blur(L, (25, 5))
    n, m = Y1 - Y0 + 1, 2 * large + 1
    bord = [int(round(xa + (xb - xa) * j / (n - 1) - large)) for j in range(n)]
    cout, vient = np.zeros((n, m)), np.zeros((n, m), int)
    for j in range(n):
        for i in range(m):
            x, y = bord[j] + i, Y0 + j
            e = -2.2 if c[y, x, 3] < 90 else float(np.clip((L[y, x] - moy[y, x]) / 8, -2.2, 1))
            if peau[y, x] > 100:
                e = 1.6
            e += 0.004 * (i - large) ** 2
            if j:
                k = [(cout[j - 1, q] + 0.3 * abs(t), q) for t in (-1, 0, 1) for q in [i + bord[j] - bord[j - 1] + t] if 0 <= q < m]
                b = min(k) if k else (1e9, 0)
                cout[j, i], vient[j, i] = b[0] + e, b[1]
            else:
                cout[j, i] = e
    i, r = int(np.argmin(cout[-1])), [0] * n
    for j in range(n - 1, -1, -1):
        r[j] = bord[j] + i
        i = vient[j, i]
    return np.convolve(np.pad(r, (6, 6), 'edge'), np.ones(13) / 13, 'valid')


# Relevés à la loupe (25 déc., decoupes/coutures_vue.py) : du blanc sur du blanc, du velours noir dans ses plis, une poche qui touche la manche… le
# chemin le plus sombre suivait une côte de la manche, et un bout de manche restait sur la hanche quand le bras se levait.
MAIN = {
    'robe': ([226, 225, 224, 223, 221, 218, 214, 211, 208], [376, 378, 379, 381, 384, 387, 391, 394, 397]),
    'velours': ([229, 229, 228, 222, 217, 212, 207, 202, 198], [375, 375, 376, 381, 387, 392, 397, 402, 408]),
    'blouse': ([229, 230, 228, 226, 223, 219, 216, 215, 213], [378, 378, 380, 383, 386, 390, 393, 396, 397]),
    'fourrure': ([207, 207, 207, 205, 204, 203, 200, 197, 196], None),
    'perfecto': ([215, 216, 214, 214, 212, 211, 210, 210, 210], None),
    'colroule': ([224, 223, 220, 217, 212, 212, 212, 212, 216], None),
}

sortie, vues = [], []
for n in HAUTS:
    c, peau = charge(n)
    q = REGLES.get(n, {})
    g = q.get('g', BASE)
    d = q.get('d', [606 - v for v in g])
    a, b = pli(c, peau, *g, q.get('l', 10)), pli(c, peau, *d, q.get('l', 10))
    y = np.arange(Y1 - Y0 + 1)
    a, b = (np.interp(y, np.arange(9) * PAS, m) if m else v for m, v in zip(MAIN.get(n, (None, None)), (a, b)))
    pas = range(0, Y1 - Y0 + 1, PAS)
    sortie.append(f"  {n}: [[{', '.join(f'{a[j]:.0f}' for j in pas)}], [{', '.join(f'{b[j]:.0f}' for j in pas)}]],")
    v = Image.new('RGB', (600, 880), (143, 211, 165))
    im = Image.fromarray(c)
    v.paste(im, (0, 0), im)
    t = ImageDraw.Draw(v)
    for r in (a, b):
        t.line([(x, Y0 + j) for j, x in enumerate(r)], fill=(255, 0, 255), width=1)
    vues.append(v.crop((130, 300, 470, 620)))
S = Image.new('RGB', (8 * 340, 3 * 320))
for i, v in enumerate(vues):
    S.paste(v, ((i % 8) * 340, (i // 8) * 320))
S.save('/tmp/manches.jpg', quality=90)
(R / 'src/lib/manches.ts').write_text(f"""// Généré par scripts/banc/manches.py : où la manche se sépare du corps, sur chaque haut de la boutique (pixels de la toile
// 600x880 de la poupée qui les a tous essayés) : x du pli à gauche, puis à droite, tous les {PAS} pixels de y = {Y0} à y = {Y1}.
// La marionnette y coupe les bras (membres.ts).

export const PLIS = {{ y0: {Y0}, pas: {PAS} }}
export const MANCHES: Record<string, [number[], number[]]> = {{
""" + '\n'.join(sortie) + "\n}\n")
print(len(sortie), 'hauts')
