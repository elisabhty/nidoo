#!/usr/bin/env python3
"""Les huit compagnons en membres, pour qu'ils bougent (25 déc. 2026, Elisa : « faire bouger les animaux »).
Chacun était une seule image. On sépare sa tête (coupée le long de sa mâchoire), ses oreilles, sa queue ou ses ailes. Chaque
morceau continue un peu sous son voisin (son propre pelage, en miroir) : la tête se penche, la queue bat, l'aile s'ouvre
sans qu'un jour apparaisse. Au repos, les morceaux remis en place redonnent son dessin.
Ses yeux fermés sont peints dans son pelage (le poil d'à côté fondu à la place de l'œil, puis ses cils) : `dort`, et `rit`
quand on le caresse.

  python3 scripts/banc/animaux_membres.py [--planche]
écrit public/art/vie/<espèce>.webp (tous ses morceaux), <espèce>-pull.webp (son corps en pull) et src/lib/membresAnimaux.ts ;
--planche : /tmp/animaux.jpg, pour vérifier (au repos, puis tout levé).
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

R = Path(__file__).resolve().parents[2]
ART = R / 'public/art'
# les repères sont relevés sur l'image 400x400 d'origine ; les dessins sont maintenant deux fois plus fins (E), les morceaux aussi
E = 2
N = 400 * E
# la mâchoire, d'un creux du cou à l'autre (pixels de l'image 400x400) ; les morceaux : contour, point de rotation, et la
# façon de bouger : « tourne » (autour du point) ou « plie » (la base ne bouge pas, le bout se couche)
ANIMAUX = {
    'chat': {
        'machoire': [(154, 237), (170, 240.5), (200, 243), (228, 243), (260, 239), (288, 231), (306, 223)],
        'oreilleG': ([(82, 30), (108, 32), (140, 46), (176, 61), (150, 88), (124, 112), (106, 130), (88, 104)], (141, 96)),
        'oreilleD': ([(256.4, 50.6), (263, 43), (282, 30), (312, 10), (334, 8), (347, 40), (345, 86), (339.4, 120.5), (335.5, 121.5), (312, 96), (284, 74), (266, 64), (258.6, 57)], (298, 90)),
        'queue': ([(40, 336), (44, 312), (68, 302), (94, 306), (107, 314), (112.2, 319.5), (113.3, 324.5), (114.2, 330), (115.4, 336), (117.3, 341), (119, 346), (119.3, 351), (119.6, 355.5), (120.4, 360), (121.6, 364.5), (123.5, 370), (118, 376), (90, 376), (58, 368)], (128, 352)),
        'queuePull': ([(40, 336), (44, 312), (68, 302), (96, 306), (108, 314), (113, 319.5), (117, 321), (120, 323), (120.6, 326.5), (121.3, 330.5), (123, 334.5), (125.5, 338), (124.2, 342), (123.2, 347), (122.8, 352), (123.8, 357), (125.2, 362), (127.5, 366), (130.5, 370), (126, 378), (90, 378), (58, 368)], (128, 352)),
        'axe': (0.97, 0.26),
        'bas': 359,
    },
    'chien': {
        'machoire': [(121, 220), (140, 226), (165, 230.5), (199, 232.5), (230, 230), (256, 223), (279, 212)],
        'oreilleG': ([(112, 44), (88, 50), (50, 92), (20, 140), (20, 192), (46, 216), (78, 216), (90, 198), (93, 160), (97, 110), (106, 76)], (104, 62)),
        'oreilleD': ([(272, 30), (300, 34), (340, 72), (378, 118), (380, 160), (362, 196), (336, 200), (316, 184), (308, 150), (301, 108), (288, 68)], (288, 48)),
        'queue': ([(38, 300), (42, 276), (60, 266), (77, 275), (84.6, 287), (84, 291), (82.1, 295), (80.6, 299), (78.8, 302.6), (75.3, 304.6), (70.8, 307.7), (66.7, 311.7), (63.3, 316.3), (60.4, 322), (58.2, 327), (56.6, 331), (52, 335), (43, 329)], (78, 318)),
        'queuePull': ([(38, 300), (42, 276), (60, 264), (80, 270), (89, 280), (88.4, 285), (86.8, 288.4), (84.3, 292.3), (82, 296), (80.4, 299.6), (79.4, 303), (78.6, 306), (76.5, 309), (72.5, 311), (68, 314.4), (64, 318.3), (60.8, 322), (58.3, 326.3), (57, 330.5), (56, 335), (48, 338), (40, 326)], (78, 318)),
        'axe': (0.7, 0.71),
        'bas': 324,
    },
    'lapin': {
        'machoire': [(137, 269), (155, 275), (175, 278.5), (198, 279.5), (222, 278), (246, 273), (267, 265)],
        'oreilleG': ([(90, 34), (98, 6), (126, 4), (156, 32), (172, 66), (178, 92), (179.4, 108.5), (178, 111.3), (160, 119.5), (146, 128), (135.2, 135.3), (132, 134), (112, 104), (94, 66)], (157, 118)),
        'oreilleD': ([(208.4, 105), (207, 70), (217, 28), (242, 2), (270, 2), (289, 32), (285, 76), (262, 120), (258, 125.4), (255, 125.8), (236, 117), (214, 111.4), (209.2, 109.8)], (237, 115)),
    },
    'renard': {
        'machoire': [(157, 243), (175, 247.5), (200, 250.5), (225, 250.5), (255, 247), (280, 241), (301, 234)],
        'oreilleG': ([(76, 50), (86, 24), (116, 22), (150, 38), (170, 50), (179.4, 59.4), (180, 62), (172, 71), (150, 92), (126, 118), (110.4, 143), (107, 143), (90, 112)], (142, 102)),
        'oreilleD': ([(242, 53.4), (250, 46), (258, 39), (270, 28), (300, 0), (334, 0), (347, 42), (342, 86), (330, 120.5), (326.6, 121.4), (308, 96), (282, 75), (262, 66), (248, 60.4), (241.8, 56)], (296, 90)),
        'queue': ([(34, 238), (60, 230), (94, 246), (123, 262), (138, 279), (140.8, 285.5), (138.3, 290), (134.5, 294.5), (130.5, 299.5), (126.5, 305.5), (123, 311.5), (120.7, 317), (119.6, 322), (119.2, 328), (117.8, 332), (114.8, 336.5), (112.4, 341.5), (111.2, 347), (110.8, 353), (111.4, 359), (112.9, 365), (115, 370.5), (110, 376), (80, 372), (50, 332), (38, 290)], (134, 338)),
        'queuePull': ([(34, 238), (60, 226), (94, 242), (122, 258), (134, 272), (133, 277), (130.7, 281.7), (128, 286.5), (125.6, 291), (123.8, 296), (122, 301), (120.2, 306), (118.3, 310.3), (117, 315), (115.8, 320), (114.6, 325), (112.6, 328.6), (108.8, 331.6), (105.4, 336), (103.2, 341), (102, 347), (102.2, 353), (103.5, 359), (106, 364), (109, 368), (104, 374), (80, 372), (50, 332), (38, 290)], (134, 338)),
        'axe': (0.6, 0.8),
        'bas': 361,
    },
    'panda': {
        'noires': 1,
        'machoire': [(112, 227), (130, 235.5), (160, 243), (203, 246.5), (245, 243.5), (276, 235), (297, 224)],
        'oreilleG': ([(48, 60), (54, 24), (86, 4), (120, 8), (149, 34), (120, 62), (91, 106), (62, 92)], (112, 66)),
        'oreilleD': ([(255, 35), (286, 4), (322, 6), (352, 36), (354, 78), (322, 108), (294, 68)], (298, 66)),
    },
    'koala': {
        'machoire': [(113, 229), (130, 237), (160, 244), (198, 247.5), (235, 244.5), (265, 237), (288, 228)],
        'oreilleG': ([(140, 44), (132, 32), (120, 20), (108, 13), (80, 8), (44, 20), (10, 60), (2, 104), (16, 144), (44, 178), (76, 180), (80.4, 174), (92, 150), (100, 106), (114, 74), (130, 56), (139.4, 47.4)], (106, 108)),
        'oreilleD': ([(260.5, 44.4), (268, 33), (280, 22), (292, 14), (326, 6), (362, 20), (390, 60), (399, 98), (384, 142), (352, 179), (322, 180), (317.6, 174), (306, 148), (298, 106), (284, 72), (270, 57), (261, 47.6)], (292, 108)),
    },
    'pingouin': {
        'machoire': [(105, 202), (125, 208.5), (155, 214), (198, 216.5), (240, 214.5), (270, 208), (293, 201)],
        'aileG': ([(126, 206), (104, 208), (76, 240), (50, 284), (34, 312), (48, 326), (78, 318), (90, 300), (100, 272), (110, 240)], (116, 218)),
        'aileD': ([(272, 206), (294, 206), (322, 238), (348, 284), (360, 312), (344, 322), (318, 314), (306, 296), (298, 268), (288, 238)], (283, 218)),
        'flanc': 318,
        'epaule': 24,
    },
    'hibou': {
        'machoire': [(72, 204), (95, 214), (125, 223), (160, 230), (197, 232.5), (235, 230), (270, 223), (302, 214), (335, 203)],
        'aileG': ([(100, 206), (72, 204), (48, 236), (34, 272), (34, 308), (50, 340), (78, 362), (88, 336), (93, 292), (97, 250)], (86, 220)),
        'aileD': ([(300, 206), (330, 204), (356, 234), (368, 272), (366, 312), (346, 346), (322, 362), (312, 336), (306, 292), (302, 250)], (316, 220)),
        'flanc': 346,
    },
}
ORDRE = ['queue', 'corps', 'aileG', 'aileD', 'menton', 'oreilleG', 'oreilleD', 'tete', 'dort', 'rit']
# ses yeux (centre x, y et rayon du noir, relevés sur chaque dessin : la tête est souvent un peu penchée)
YEUX = {
    'chat': [(182, 163.5, 20), (279, 151, 19)], 'chien': [(146, 138, 19.5), (254.5, 128.5, 19)], 'lapin': [(159, 209.5, 15.5), (244.5, 203, 15)],
    'renard': [(172.5, 171.5, 19.5), (272, 163, 19)], 'panda': [(152.7, 153, 17.5), (255, 153, 17)], 'koala': [(144, 160, 18.5), (254.5, 158.5, 18)],
    'pingouin': [(145, 132, 17), (252.5, 132.5, 16.5)], 'hibou': [(145, 139, 26), (259, 139, 25.5)],
}
# ses cils : bruns ; clairs sur les taches noires du panda
CILS = {'panda': (214, 200, 188)}
for d_ in ANIMAUX.values():
    for k_, v_ in d_.items():
        d_[k_] = v_ if k_ in ('noires', 'axe') else v_ * E if isinstance(v_, int) else [(x * E, y * E) for x, y in v_] if k_ == 'machoire' else ([(x * E, y * E) for x, y in v_[0]], (v_[1][0] * E, v_[1][1] * E))
YEUX = {k_: [(x * E, y * E, r * E) for x, y, r in v_] for k_, v_ in YEUX.items()}


def carre(n):
    """Un pinceau de n pixels (de l'image 400x400) de côté."""
    return np.ones(((n - 1) * E + 1,) * 2, np.uint8)


def lisse(pts, ferme=True):
    """Le contour, arrondi (Catmull-Rom)."""
    p = np.array(pts, float)
    n = len(p)
    o = []
    for i in range(n if ferme else n - 1):
        a, b, c, d = (p[(i + k) % n] if ferme else p[min(max(i + k, 0), n - 1)] for k in (-1, 0, 1, 2))
        for t in np.linspace(0, 1, 12, endpoint=False):
            o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o if ferme else o + [p[-1]])


def masque(pts, S=2):
    m = np.zeros((N * S, N * S), np.uint8)
    cv2.fillPoly(m, [np.round(lisse(pts) * S).astype(np.int32)], 255, cv2.LINE_AA)
    return cv2.resize(m, (N, N), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def ligne(pts):
    """La hauteur de la mâchoire pour chaque colonne (prolongée à plat au-dehors)."""
    c = lisse(pts, False)
    return np.interp(np.arange(N) + 0.5, c[:, 0], c[:, 1])


def sans_fils(p, r=3):
    """Sans les traits plus fins que 2r pixels (un bord d'oreille resté sur le crâne, une plume)."""
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r * E + 1,) * 2)
    k2 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * (r + 2) * E + 1,) * 2)
    garde = cv2.dilate(cv2.erode((p[..., 3] > 110).astype(np.uint8), k), k2)
    n, et, st, _ = cv2.connectedComponentsWithStats(garde)
    if n > 1:
        garde = (et == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    p[..., 3] *= garde
    return p


def sous(p, zone, r=16, marge=0, force=0.96, bande=99, interdit=None):
    """Le morceau continue de `r` pixels dans `zone` (là où un voisin le couvre au repos) : son propre pelage, en miroir de
    part et d'autre du bord (dans une `bande` de tant de pixels, répétée). `marge` : on repart d'un peu plus loin que le
    bord, où traîne l'ombre du voisin ; `interdit` : ce qu'on ne copie pas (une patte orange)."""
    r, marge, bande = r * E, marge * E, bande * E
    plein = (p[..., 3] > 200) & ~zone
    if marge:
        plein &= cv2.dilate(zone.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * marge + 1,) * 2)) == 0
    if interdit is not None:
        plein &= ~interdit
    plein = plein.astype(np.uint8)
    dist, lab = cv2.distanceTransformWithLabels(1 - plein, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(plein)
    ou = np.zeros((lab.max() + 1, 2), int)
    ou[lab[ys, xs]] = np.stack([ys, xs], 1)
    r += marge
    y, x = np.nonzero(zone & (dist > 0) & (dist < r))
    q = ou[lab[y, x]]
    D = dist[y, x]
    # en miroir, puis de nouveau vers le bord, puis en miroir…
    D2 = np.abs((D + bande) % (2 * bande) - bande)
    f = (D2 / np.maximum(D, 1e-3))[:, None]
    m = np.round(q + (q - np.stack([y, x], 1)) * f).astype(int)
    sy, sx = np.clip(m[:, 0], 0, N - 1), np.clip(m[:, 1], 0, N - 1)
    ok = plein[sy, sx] > 0
    sy, sx = np.where(ok, sy, q[:, 0]), np.where(ok, sx, q[:, 1])
    t = p.copy()
    t[y, x, :3] = p[sy, sx, :3] * force
    t[y, x, 3] = np.maximum(p[y, x, 3], 255 * np.clip((r - D) / (2 * E), 0, 1))
    return t


def doux(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def voile(but, dessous, mini=None, tol=0):
    """Ce qu'il faut poser sur `dessous` pour retrouver `but` au repos : la couleur la moins couvrante possible (une ombre, quelques
    poils). `mini` : l'opacité à garder au moins ; `tol` : un écart qu'on laisse passer. Rend la couleur et l'opacité."""
    haut = (but - dessous - tol) / np.maximum(255 - dessous, 1)
    bas = (dessous - but - tol) / np.maximum(dessous, 1)
    al = np.maximum(haut, bas).max(-1)
    al = np.where(np.abs(but - dessous).max(-1) < 2.5, 0, np.clip(al, 0, 1))
    if mini is not None:
        al = np.maximum(al, mini)
    c = np.where(al[..., None] > 1e-3, (but - (1 - al[..., None]) * dessous) / np.maximum(al[..., None], 1e-3), but)
    return np.clip(c, 0, 255), al


def sous_le_menton(rgb, a, m, bord, d):
    """Le corps continue sous la tête : un cou arrondi, d'un creux à l'autre, dans son propre pelage (en miroir, repris assez bas
    pour être sans l'ombre du menton ni les poils qui en dépassent). Rend ses couleurs, ce qu'il couvre, et jusqu'où le pelage
    est refait sous le menton (0 : rien, 1 : tout) : cette ombre, ces poils, c'est la tête qui les porte."""
    S = 2
    x0, x1 = d['machoire'][0][0] - 2 * E, d['machoire'][-1][0] + 2 * E
    # (d'un bord à l'autre du corps, juste sous la mâchoire)
    la = [x for x in range(int(x0), int(x1) + 1) if a[int(bord[x]) + 1:int(bord[x]) + 1 + 2 * E, x].min() > 0.6]
    x0, x1 = max(x0, la[0]), min(x1, la[-1] + 1)
    mil, demi = (x0 + x1) / 2, (x1 - x0) / 2
    H = min(40 * E, demi * 0.45)
    X = (np.arange(N * S) + 0.5) / S
    # (en pente depuis le creux du cou : la tête se penche, on voit un cou, pas une marche)
    haut = H * (1 - np.exp(-1.15 * np.clip(demi - np.abs(X - mil), 0, None) / H))
    base = np.interp(X, np.arange(N) + 0.5, m)
    Y = ((np.arange(N * S) + 0.5) / S)[:, None]
    w = ((Y > base - haut) & (Y < base + 3 * E) & (np.abs(X - mil) < demi)).astype(np.float32)
    w = cv2.resize(w, (N, N), interpolation=cv2.INTER_AREA)
    c = rgb.copy()
    refait = np.zeros((N, N), np.float32)
    # d'où vient le poil de chaque colonne : la sienne, ou la plus proche où il y a un corps dessous
    bons = [x for x in range(N) if a[min(N - 1, int(m[x]) + 14 * E):min(N, int(m[x]) + 40 * E), x].min(initial=1) > 0.9]
    y = np.arange(N)
    for x in range(int(x0), min(N, int(x1) + 1)):
        # (aux épaules du pingouin, le noir de ses ailes continue : pas de blanc entre l'aile et la tête)
        e = d.get('epaule', 0)
        bout = min(x - x0, x1 - x)
        vers = x if bout >= e else (x0 if x - x0 < x1 - x else x1) + (1 if x - x0 < x1 - x else -1) * (0.25 * e + 0.3 * bout)
        g = min(bons, key=lambda b: abs(b - vers))
        # la hauteur refaite sous le menton, nulle dans les creux du cou
        K = 12 * E * float(doux(min(x - x0, x1 - x) / (16 * E)))
        s0 = bord[x] + K
        t = s0 - y
        ys = np.nonzero((t > 0) & ((w[:, x] > 0) | (y >= bord[x] - 2)))[0]
        if not len(ys):
            continue
        u = t[ys] % (52 * E)
        u = np.where(u < 26 * E, u, 52 * E - 1 - u)
        src = np.clip(bord[g] + 12 * E + u, 0, N - 1)
        i0 = np.minimum(src.astype(int), N - 2)
        f = (src - i0)[:, None]
        v = rgb[i0, g] * (1 - f) + rgb[i0 + 1, g] * f
        # un peu à l'ombre, de plus en plus haut
        v = v * (1 - 0.12 * np.clip((bord[x] - ys) / (22 * E), 0, 1))[:, None]
        r = doux((s0 - ys) / max(K, 1e-3)) if K > 1 else (ys < bord[x]).astype(np.float32)
        r = np.where(ys < bord[x], 1, r) * a[ys, x]
        c[ys, x] = v * r[:, None] + rgb[ys, x] * (1 - r[:, None])
        refait[ys, x] = r
    # d'une colonne à l'autre, le raccord ne fait pas de rayures
    flou = cv2.GaussianBlur(c, (5, 1), 1.1)
    c = np.where((refait > 0.02)[..., None], flou, c)
    return c, w, refait


def yeux_fermes(im, n):
    """Ses yeux fermés, peints dans son pelage : à la place de chaque œil, le poil le plus uni du voisinage, fondu dans les
    couleurs d'autour ; puis ses cils, arrondis vers le bas (`dort`) ou vers le haut (`rit`), dans l'axe de sa tête."""
    rgb, a = im[..., :3].copy(), im[..., 3]
    rgb[a < 30] = np.median(rgb[a > 250], 0)
    yeux = YEUX[n]
    pente = np.arctan2(yeux[1][1] - yeux[0][1], yeux[1][0] - yeux[0][0])
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) + 0.5
    # l'œil, son liseré clair et l'ombre autour
    B = E * (10 if n == 'hibou' else 5 if n == 'panda' else 6.5)
    interdit = (a < 250) | np.any([(xx - x) ** 2 + (yy - y) ** 2 < (r + B + E) ** 2 for x, y, r in yeux], 0)
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    fond = rgb.copy()
    for x, y, r in yeux:
        cx, cy, Q = int(round(x)), int(round(y)), r + B
        H = int(np.ceil(Q)) + 3 * E
        loin = np.hypot(xx - x, yy - y)
        autour = (loin > Q + E) & (loin < Q + 5 * E) & (a > 250)
        ici = np.median(lab[autour], 0)
        rond = (xx[:2 * H, :2 * H] - H) ** 2 + (yy[:2 * H, :2 * H] - H) ** 2 < (Q + 2 * E) ** 2
        mieux = None
        for v in range(H, N - H, 2 * E):
            for u in range(H, N - H, 2 * E):
                dd = np.hypot(u - cx, v - cy)
                if dd > 130 * E or interdit[v - H:v + H, u - H:u + H][rond].any():
                    continue
                g = lab[v - H:v + H, u - H:u + H][rond]
                note = g.std(0).sum() * 1.8 + np.abs(g.mean(0) - ici).sum() * 0.5 + 0.03 / E * dd
                if mieux is None or note < mieux[0]:
                    mieux = (note, v, u)
        k = np.zeros((N, N), np.uint8)
        cv2.circle(k, (cx, cy), int(round(Q)), 255, -1)
        lisse_ = cv2.GaussianBlur(cv2.inpaint(fond, k, 4 * E, cv2.INPAINT_TELEA), (0, 0), 2.2 * E).astype(np.float32)
        # le grain du poil (sans sa couleur ni ses rayures), pris sur le meilleur endroit
        if mieux:
            _, v, u = mieux
            poil = rgb[v - H:v + H, u - H:u + H].astype(np.float32)
            grain = np.zeros((N, N, 3), np.float32)
            grain[cy - H:cy + H, cx - H:cx + H] = poil - cv2.GaussianBlur(poil, (0, 0), 3 * E)
        else:
            t = rgb.astype(np.float32)
            grain = np.roll(t - cv2.GaussianBlur(t, (0, 0), 3 * E), (int(-2.2 * r), 0), (0, 1))
        if n == 'panda':
            # l'œil est au bord de sa tache noire : elle le recouvre en entier
            noir = (lab[..., 0] < 60) & (loin > Q + E) & (loin < Q + 16 * E)
            lisse_ = np.broadcast_to(np.median(rgb[noir], 0).astype(np.float32), rgb.shape)
            grain = grain * 0.8
        if n == 'hibou':
            # ses plumes ont trop de relief pour une paupière
            grain = grain * 0.4
        w = np.clip(Q + E - loin, 0, 3 * E)[..., None] / (3 * E)
        fond = np.clip(fond * (1 - w) + np.clip(lisse_ + grain, 0, 255) * w, 0, 255).astype(np.uint8)
    S = 3
    o = {}
    for nom in ('dort', 'rit'):
        c = fond.astype(np.float32)
        trait = np.zeros((N * S, N * S), np.uint8)
        al = np.zeros((N, N), np.float32)
        for x, y, r in yeux:
            t = np.linspace(-1, 1, 41)
            L, bas = r * 1.0, r * 0.5
            lx = t * L
            ly = r * 0.25 + ((1 - t ** 2) * bas - bas / 2 if nom == 'dort' else bas * 0.35 - (1 - t ** 2) * bas * 1.2)
            pts = np.stack([x + lx * np.cos(pente) - ly * np.sin(pente), y + lx * np.sin(pente) + ly * np.cos(pente)], 1)
            for i in range(40):
                # plus fin aux deux bouts
                ep = r * 0.2 * (0.5 + 0.5 * np.sqrt(max(0, 1 - ((i - 19.5) / 20) ** 2)))
                cv2.line(trait, tuple(np.round(pts[i] * S).astype(int).tolist()), tuple(np.round(pts[i + 1] * S).astype(int).tolist()), 255, max(1, int(round(ep * S))), cv2.LINE_AA)
            al = np.maximum(al, np.clip(r + B + 1.5 * E - np.hypot(xx - x, yy - y), 0, 2.5 * E) / (2.5 * E))
        w = cv2.resize(trait, (N, N), interpolation=cv2.INTER_AREA).astype(np.float32)[..., None] / 255
        # la paupière, un peu bombée : une ombre douce sous les cils
        ombre = np.roll(cv2.GaussianBlur(w[..., 0], (0, 0), 3.2 * E), 2 * E, 0)[..., None]
        if n not in CILS:
            c = c * (1 - 0.3 * np.clip(ombre * 1.3, 0, 1))
        c = c * (1 - 0.9 * w) + np.array(CILS.get(n, (58, 41, 33)), np.float32) * 0.9 * w
        o[nom] = np.dstack([c, al * a.astype(np.float32)])
    return o


def prolonge(p, u, pas=10, fois=4):
    """La queue continue tout droit, dans l'axe `u` : son propre dessin (sans la patte ni son ombre), glissé de `pas` en `pas`."""
    n = p.copy()
    n[..., :3] *= n[..., 3:] / 255
    f = n.copy()
    for k in range(1, fois + 1):
        q = cv2.warpAffine(n, np.float32([[1, 0, u[0] * pas * E * k], [0, 1, u[1] * pas * E * k]]), (N, N), flags=cv2.INTER_LINEAR)
        f = f + q * (1 - f[..., 3:] / 255)
    f[..., :3] /= np.maximum(f[..., 3:] / 255, 1e-3)
    return np.clip(f, 0, 255)


def derriere(t, o, zone, rgb, a, la, axe=None):
    """L'oreille est derrière sa tête, la queue derrière son corps (`t`), et continue dessous dans son propre pelage : qu'elle se
    couche ou se dresse, sa base suit, sans jour ni bosse. Les poils de `t` qui débordent sur elle restent à `t`. `la` : où
    elle peut se glisser (pas plus bas que la mâchoire, pour une oreille) ; `axe` : dans quel sens continue une queue."""
    B = 7 * E
    tt = t[..., 3] / 255
    crane = (zone < 0.5) & (tt > 0.05) & la
    dist = cv2.distanceTransform((~crane).astype(np.uint8), cv2.DIST_L2, 5)
    bande = (zone >= 0.5) & (dist < B) & (a > 0.9)
    loin = cv2.distanceTransform((zone < 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    dehors = cv2.distanceTransform((a > 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    dessous = (zone < 0.5) & (loin < 26 * E) & (cv2.erode((tt > 0.98).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) & la
    # (près du contour, la pièce glissée dessous s'amincit : quand l'oreille s'ouvre, elle fait une pente douce, pas une marche)
    if axe is None:
        dessous &= loin < 0.75 * np.maximum(0, dehors - 1.5 * E)
    # (tout contre la couture aussi, là où le bord du crâne est à demi transparent)
    dessous |= (zone < 0.5) & (loin < np.minimum(2.5 * E, 0.8 * np.maximum(0, dehors - 0.5 * E))) & (a > 0.9) & la
    couture = (zone > 0.004) & (zone < 0.996) & (a > 0.9)
    p = o.copy()
    p[..., 3] = np.where(zone > 0.5, a * 255, 0)
    vraie = p.copy()
    if axe is None:
        p = sous(p, bande | dessous | couture, 26 + 7, 0, 1, 24)
    else:
        # une queue continue tout droit : son bord du haut aussi
        vraie[..., 3] *= np.clip((dist - B) / (3 * E), 0, 1)
        q = prolonge(vraie, axe)
        couture = couture & ((q[..., 3] > 128) | (zone > 0.5))
        f = q[..., 3:] / 255
        q[..., :3] = q[..., :3] * f + np.where((zone > 0.5)[..., None], rgb, q[..., :3]) * (1 - f)
        p = np.where((bande | dessous | couture)[..., None], q, p)
    r = np.where(bande, doux(1 - dist / B), 1)[..., None]
    c = np.where((bande & ~couture)[..., None], p[..., :3] * r + rgb * (1 - r), p[..., :3])
    al = np.where(bande | couture, np.maximum(p[..., 3], a * 255 * (zone > 0.5)), np.where(dessous, p[..., 3], a * zone * 255))
    if axe is not None:
        al = np.where(bande & ~couture, a * 255, np.where(dessous | couture, al, a * 255 * (zone > 0.5)))
    z = (bande | couture) & (al > 200)
    mini = np.where(z, np.minimum(tt, 1), 0)
    col, v = voile(rgb, c, mini, 9)
    v = np.where(z, np.clip(v * 1.4, 0, 1), v)
    col = np.where((v > 1e-3)[..., None], np.clip((rgb - (1 - v[..., None]) * c) / np.maximum(v[..., None], 1e-3), 0, 255), rgb)
    col = np.where((mini > 0.02)[..., None], rgb, col)
    # le bord même du crâne (du corps) reste opaque
    franc = cv2.morphologyEx(((tt > 0.98) & z).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (4 * E + 1,) * 2))
    franc = (franc > 0) & z
    # l'ombre et les poils qu'il pose sur la pièce s'effacent vers le contour : là, quand elle s'écarte, ils seraient en l'air
    v = np.minimum(v, 1.2 * cv2.GaussianBlur(v.astype(np.float32), (0, 0), 1.2 * E))
    v = np.maximum(v * doux((dehors - 2 * E) / (8 * E)), mini)
    _, et = cv2.connectedComponents(((v > 0.12) | (tt > 0.5)).astype(np.uint8))
    v = np.where((et == et[(tt > 0.98) & (et > 0)][0]) | (tt > 0.02), v, 0)
    v = np.where(franc, 1, v)
    col = np.where(franc[..., None], rgb, col)
    t = t.copy()
    t[..., :3] = np.where((z & (v > 0))[..., None], col, t[..., :3])
    t[..., 3] = np.where(z, v, tt) * 255
    return t, np.dstack([np.where((zone > 0.5)[..., None] & ~(bande | couture)[..., None], rgb, c), al])


def decouper(im, d, avec_tete=True):
    rgb, a = im[..., :3].astype(np.float32), im[..., 3].astype(np.float32) / 255
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) + 0.5
    m = ligne(d['machoire'])
    x0, x1 = d['machoire'][0][0], d['machoire'][-1][0]
    # la tête emporte le bord de son menton (un peu plus bas, entre les deux creux du cou) : il ne reste pas sur le corps
    bord = m + 2.6 * E * np.clip(np.minimum(np.arange(N) - x0, x1 - np.arange(N)) / (8 * E), 0, 1)
    tete = np.clip(bord[None, :] - yy + 0.8, 0, 1)
    reste = np.ones((N, N), np.float32)
    o, zones = {}, {}
    for k in ('oreilleG', 'oreilleD', 'queue', 'aileG', 'aileD'):
        if k not in d:
            continue
        w = masque(d[k][0])
        # une aile, une queue : sous la mâchoire seulement
        if k in ('queue', 'aileG', 'aileD'):
            w = w * (1 - (tete if k != 'queue' else tete * (xx > x0 - 2 * E)))
        if d.get('noires') and k.startswith('oreille'):
            # (ses oreilles sont noires, son crâne blanc : la couture suit exactement la limite des deux)
            noir = (cv2.cvtColor(im[..., :3], cv2.COLOR_RGB2GRAY) < 112).astype(np.float32)
            noir = cv2.morphologyEx(cv2.morphologyEx(noir, cv2.MORPH_CLOSE, carre(6)), cv2.MORPH_OPEN, carre(6))
            # (au-dehors, la couleur du bord le plus proche : un liseré du crâne ne part pas avec l'oreille)
            _, lab = cv2.distanceTransformWithLabels((a < 0.9).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
            val = np.zeros(lab.max() + 1, np.float32)
            val[lab[a >= 0.9]] = noir[a >= 0.9]
            w = w * np.clip((cv2.GaussianBlur(val[lab], (0, 0), 1.6 * E) - 0.5) * 3 + 0.5, 0, 1)
        if k.startswith('oreille'):
            # (un poil de l'oreille hors de son contour : trop fin pour être du crâne, il part avec elle)
            crane = ((a > 0.04) & (w < 0.5) & (yy < m[None, :])).astype(np.uint8)
            plein_ = cv2.dilate(cv2.morphologyEx((crane & (a > 0.6)).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (6 * E + 1,) * 2)), np.ones((3, 3), np.uint8))
            pres = cv2.dilate((w > 0.5).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (10 * E + 1,) * 2))
            w = np.where((crane > 0) & (plein_ == 0) & (pres > 0), 1, w)
        zones[k] = w
        o[k] = sans_fils(np.dstack([rgb, a * w * 255]), 2)
        reste *= 1 - w
    c, w, refait = sous_le_menton(rgb, a, m, bord, d)
    if avec_tete:
        t = sans_fils(np.dstack([rgb, a * tete * np.where(reste < 1, reste, 1) * 255]), 4)
        for k in ('oreilleG', 'oreilleD'):
            if k in d:
                t, o[k] = derriere(t, o[k], zones[k], rgb, a, yy < m[None, :])
        o['tete'] = t
    # sous son menton : l'ombre et les poils qu'il pose sur son corps (sur son pull), une bande à part qui suit la tête
    z = (refait > 0) & (yy > bord[None, :] - 2) & (a > 0.5)
    _, al = voile(rgb, c, None, 6)
    al = np.where(z, np.clip(al * 1.3, 0, 1), al)
    al = np.minimum(al, 1.15 * cv2.GaussianBlur(al.astype(np.float32), (0, 0), 0.9 * E))
    col = np.where((al > 1e-3)[..., None], np.clip((rgb - (1 - al[..., None]) * c) / np.maximum(al[..., None], 1e-3), 0, 255), rgb)
    al = al * doux((cv2.distanceTransform((a > 0.5).astype(np.uint8), cv2.DIST_L2, 5) - E) / (6 * E))
    o['menton'] = np.dstack([col, np.where(z, al * a, 0) * 255])
    # (au repos, sa tête le cache tout entier)
    w = w * ((a * tete > 0.9) | (yy > bord[None, :] - 1.5))
    w = w * (a > 0.5)
    ca = a * (1 - np.clip(bord[None, :] - yy - 0.2, 0, 1)) * reste
    dessous = ((yy < bord[None, :]) | (refait > 0))[..., None]
    corps = np.dstack([np.where(dessous, c, rgb), np.maximum(ca, w * (yy < bord[None, :] + 1)) * 255])
    corps = sans_fils(corps, 3)
    # sous une aile, son flanc continue : les mêmes plumes, un peu à l'ombre
    pattes = (rgb[..., 0] > 190) & (rgb[..., 0] - rgb[..., 2] > 90)
    for k in ('aileG', 'aileD'):
        if k in d:
            flanc = ((corps[..., 3] > 200) & ~pattes & (yy > m[None, :] + 4 * E) & (yy < d['flanc']) & (zones[k] < 0.02)).astype(np.uint8)
            loin = cv2.distanceTransform(1 - flanc, cv2.DIST_L2, 5)
            z = (zones[k] > 0.02) & (a > 0.9) & (yy < d['flanc'] + 4 * E) & (yy > m[None, :])
            # (il s'affine vers le bas)
            w = np.where(z, np.clip((13 * E * np.clip((d['flanc'] + 6 * E - yy) / (46 * E), 0, 1) ** 0.7 - loin) / (2 * E), 0, 1), 0)[..., None]
            seul = 1 - corps[..., 3:] / 255
            corps[..., :3] = np.where(z[..., None], corps[..., :3] * (1 - seul) + rgb * 0.8 * seul, corps[..., :3])
            corps[..., 3:] = np.maximum(corps[..., 3:], w * 255)
    o['corps'] = corps
    if 'queue' in o:
        o['corps'], o['queue'] = derriere(corps, o['queue'], zones['queue'], rgb, a, yy < d['bas'] + 6 * E, d['axe'])
    return o


def lire(nom):
    im = Image.open(ART / f'{nom}.webp').convert('RGBA')
    return np.array(im if im.size == (N, N) else im.resize((N, N), Image.LANCZOS))


def boite(p):
    ys, xs = np.nonzero(p[..., 3] > 5)
    return max(0, int(xs.min()) - 2), max(0, int(ys.min()) - 2), min(N, int(xs.max()) + 3), min(N, int(ys.max()) + 3)


def ranger(morceaux, pivots, nom):
    G, L = 4, 800 * E
    x = y = G
    haut = 0
    pl = np.zeros((1200 * E, L, 4), np.uint8)
    pieces = {}
    for k in sorted(morceaux, key=lambda k: -(boite(morceaux[k])[3] - boite(morceaux[k])[1])):
        a, b, c, d = boite(morceaux[k])
        w, h = c - a, d - b
        if x + w + G > L:
            x, y, haut = G, y + haut + G, 0
        pl[y:y + h, x:x + w] = np.clip(morceaux[k][b:d, a:c], 0, 255).astype(np.uint8)
        px, py = pivots[k]
        pieces[k] = dict(sx=x, sy=y, sw=w, sh=h, l=round(a / N, 5), t=round(b / N, 5), w=round(w / N, 5), h=round(h / N, 5), px=round(px / N, 4), py=round(py / N, 4))
        x += w + G
        haut = max(haut, h)
    pl = pl[:y + haut + G]
    (ART / 'vie').mkdir(exist_ok=True)
    Image.fromarray(pl).save(ART / f'vie/{nom}.webp', quality=90, method=6, alpha_quality=100, exact=True)
    return pieces


def tourne(p, piv, deg, dx=0, dy=0):
    m = cv2.getRotationMatrix2D(piv, -deg, 1)
    m[:, 2] += (dx, dy)
    q = p.copy()
    q[..., :3] *= q[..., 3:] / 255
    q = cv2.warpAffine(q, m, (N, N), flags=cv2.INTER_LINEAR)
    return q


def poser(fond, p, pre=False):
    a = p[..., 3:] / 255
    return p[..., :3] * (1 if pre else a) + fond * (1 - a)


sortie, vues, ecarts = {}, [], {}
for n, d in ANIMAUX.items():
    im = lire(f'pet-{n}')
    o = decouper(im, d)
    o |= yeux_fermes(im, n)
    m = d['machoire']
    cou = ((m[0][0] + m[-1][0]) / 2, max(p[1] for p in m) - 8 * E)
    piv = {k: d[k][1] for k in o if k in d}
    piv |= {'tete': cou, 'menton': cou, 'dort': cou, 'rit': cou, 'corps': (N / 2, N * 0.95)}
    pieces = ranger(o, piv, n)
    pull = decouper(lire(f'pet-{n}-pull'), {k: v for k, v in d.items() if not k.startswith('aile')} | ({'queue': d['queuePull']} if 'queuePull' in d else {}), False)
    pp = ranger({k: pull[k] for k in ('corps', 'menton')}, piv, f'{n}-pull')
    sortie[n] = {'pieces': pieces, 'pull': pp['corps'], 'mentonPull': pp['menton']}
    # au repos : le même dessin ?
    f0 = np.full((N, N, 3), (190, 222, 200), np.float32)
    f = f0.copy()
    for k in ORDRE:
        if k in o and k not in ('dort', 'rit'):
            f = poser(f, o[k])
    v = poser(f0, im.astype(np.float32))
    ecarts[n] = round(float(np.abs(f - v).max(2).mean()), 2)
    g = f0.copy()
    A = {'tete': 7, 'menton': 7, 'dort': 7, 'rit': 7, 'queue': 14, 'aileG': 38 if n != 'hibou' else 20, 'aileD': -38 if n != 'hibou' else -20}
    for k in ORDRE:
        if k not in o or k == ('rit' if len(vues) % 2 else 'dort'):
            continue
        p = o[k]
        if k.startswith('oreille'):
            s = tourne(p, piv[k], -9 if k == 'oreilleG' else 9)
            s2 = s.copy()
            s2 = tourne(np.dstack([s[..., :3] / np.maximum(s[..., 3:] / 255, 1e-3), s[..., 3]]), cou, 7)
            g = poser(g, s2, True)
        else:
            g = poser(g, tourne(p, piv[k], A.get(k, 0)), True)
    vues.append(np.hstack([v, f, g]))
print('écart moyen au repos (sur 255) :', ecarts)
if '--planche' in sys.argv:
    Image.fromarray(np.clip(np.vstack([np.hstack(vues[i:i + 2]) for i in range(0, 8, 2)]), 0, 255).astype(np.uint8)).save('/tmp/animaux.jpg', quality=90)
lignes = []
for n, v in sortie.items():
    lignes.append(f'  {n}: {{')
    for k in ORDRE:
        if k in v['pieces']:
            lignes.append(f"    {k}: {json.dumps(v['pieces'][k]).replace(chr(34), '')},")
    for k in ('pull', 'mentonPull'):
        lignes.append(f"    {k}: {json.dumps(v[k]).replace(chr(34), '')},")
    lignes.append('  },')
(R / 'src/lib/membresAnimaux.ts').write_text("""// Généré par scripts/banc/animaux_membres.py : les morceaux de chaque compagnon (public/art/vie/<espèce>.webp) : leur
// rectangle dans la planche (pixels), leur place dans son image carrée et le point autour duquel ils tournent (fractions).
// `menton` : l'ombre et les poils de son menton, sur son corps ; `dort`, `rit` : ses yeux fermés, à poser sur sa tête. `pull`,
// `mentonPull` : son corps en pull (public/art/vie/<espèce>-pull.webp).
import type { Piece } from './marionnettes'

export type MembreAnimal = 'queue' | 'corps' | 'aileG' | 'aileD' | 'menton' | 'tete' | 'dort' | 'rit' | 'oreilleG' | 'oreilleD'
export const MEMBRES_ANIMAUX: Record<string, Partial<Record<MembreAnimal | 'pull' | 'mentonPull', Piece>>> = {
""" + '\n'.join(lignes) + '\n}\n')
