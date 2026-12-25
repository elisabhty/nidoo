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
C = {a: [int(v) for v in b.split(',')] for a, b in re.findall(r"^\s+(\w+): \[([^\]]+)\]", (R / 'src/lib/couture.ts').read_text(), re.M)}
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


sortie, vues = [], []
for n in HAUTS:
    c, peau = charge(n)
    q = REGLES.get(n, {})
    g = q.get('g', BASE)
    d = q.get('d', [606 - v for v in g])
    a, b = pli(c, peau, *g, q.get('l', 10)), pli(c, peau, *d, q.get('l', 10))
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
