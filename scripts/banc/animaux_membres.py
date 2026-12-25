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
N = 400
# la mâchoire, d'un creux du cou à l'autre (pixels de l'image 400x400) ; les morceaux : contour, point de rotation, et la
# façon de bouger : « tourne » (autour du point) ou « plie » (la base ne bouge pas, le bout se couche)
ANIMAUX = {
    'chat': {
        'machoire': [(154, 237), (170, 240.5), (200, 243), (228, 243), (260, 239), (288, 231), (306, 223)],
        'oreilleG': ([(82, 30), (108, 32), (140, 46), (176, 61), (150, 88), (124, 112), (106, 130), (88, 104)], (141, 96)),
        'oreilleD': ([(256, 58), (282, 34), (312, 12), (334, 10), (346, 40), (344, 86), (338, 122), (312, 96), (284, 74)], (298, 90)),
        'queue': ([(40, 336), (44, 312), (68, 302), (100, 312), (117, 321), (121, 345), (124, 372), (90, 372), (58, 364)], (128, 352)),
        'bas': 359,
    },
    'chien': {
        'machoire': [(121, 220), (140, 226), (165, 230.5), (199, 232.5), (230, 230), (256, 223), (279, 212)],
        'oreilleG': ([(112, 44), (88, 50), (50, 92), (20, 140), (20, 192), (46, 216), (78, 216), (90, 198), (93, 160), (97, 110), (106, 76)], (104, 62)),
        'oreilleD': ([(272, 30), (300, 34), (340, 72), (378, 118), (380, 160), (362, 196), (336, 200), (316, 184), (308, 150), (301, 108), (288, 68)], (288, 48)),
        'queue': ([(38, 300), (42, 276), (60, 266), (80, 276), (88, 294), (72, 308), (60, 330), (44, 326)], (78, 318)),
        'bas': 324,
    },
    'lapin': {
        'machoire': [(137, 269), (155, 275), (175, 278.5), (198, 279.5), (222, 278), (246, 273), (267, 265)],
        'oreilleG': ([(90, 34), (98, 6), (126, 4), (156, 32), (174, 72), (182, 108), (160, 118), (136, 126), (114, 98), (94, 62)], (157, 118)),
        'oreilleD': ([(205, 112), (205, 70), (217, 28), (242, 2), (270, 2), (289, 32), (285, 76), (267, 123), (236, 115)], (237, 115)),
    },
    'renard': {
        'machoire': [(157, 243), (175, 247.5), (200, 250.5), (225, 250.5), (255, 247), (280, 241), (301, 234)],
        'oreilleG': ([(76, 50), (86, 24), (116, 24), (150, 42), (176, 61), (150, 92), (126, 118), (108, 144), (90, 112)], (142, 102)),
        'oreilleD': ([(252, 58), (270, 28), (300, 0), (334, 0), (347, 42), (342, 86), (333, 124), (308, 96), (282, 74)], (296, 90)),
        'queue': ([(34, 238), (60, 230), (94, 246), (130, 262), (152, 280), (140, 306), (132, 330), (112, 346), (112, 372), (80, 370), (50, 332), (38, 290)], (134, 338)),
        'bas': 361,
    },
    'panda': {
        'machoire': [(112, 227), (130, 235.5), (160, 243), (203, 246.5), (245, 243.5), (276, 235), (297, 224)],
        'oreilleG': ([(48, 60), (54, 24), (86, 4), (120, 8), (149, 34), (120, 62), (91, 106), (62, 92)], (112, 66)),
        'oreilleD': ([(255, 35), (286, 4), (322, 6), (352, 36), (354, 78), (322, 108), (294, 68)], (298, 66)),
    },
    'koala': {
        'machoire': [(113, 229), (130, 237), (160, 244), (198, 247.5), (235, 244.5), (265, 237), (288, 228)],
        'oreilleG': ([(134, 46), (108, 20), (80, 12), (44, 22), (12, 60), (4, 104), (18, 142), (46, 174), (78, 178), (92, 150), (100, 106), (114, 72)], (106, 108)),
        'oreilleD': ([(262, 46), (290, 22), (326, 12), (360, 26), (386, 62), (394, 98), (380, 140), (350, 174), (320, 176), (306, 148), (298, 106), (284, 72)], (292, 108)),
    },
    'pingouin': {
        'machoire': [(105, 202), (125, 208.5), (155, 214), (198, 216.5), (240, 214.5), (270, 208), (293, 201)],
        'aileG': ([(126, 206), (104, 208), (76, 240), (50, 284), (34, 312), (48, 326), (78, 318), (90, 300), (100, 272), (110, 240)], (116, 218)),
        'aileD': ([(272, 206), (294, 206), (322, 238), (348, 284), (360, 312), (344, 322), (318, 314), (306, 296), (298, 268), (288, 238)], (283, 218)),
        'flanc': 318,
    },
    'hibou': {
        'machoire': [(72, 204), (95, 214), (125, 223), (160, 230), (197, 232.5), (235, 230), (270, 223), (302, 214), (335, 203)],
        'aileG': ([(100, 206), (72, 204), (48, 236), (34, 272), (34, 308), (50, 340), (78, 362), (88, 336), (93, 292), (97, 250)], (86, 220)),
        'aileD': ([(300, 206), (330, 204), (356, 234), (368, 272), (366, 312), (346, 346), (322, 362), (312, 336), (306, 292), (302, 250)], (316, 220)),
        'flanc': 346,
    },
}
ORDRE = ['queue', 'corps', 'aileG', 'aileD', 'tete', 'dort', 'rit', 'oreilleG', 'oreilleD']
# ses yeux (centre x, y et rayon du noir, relevés sur chaque dessin : la tête est souvent un peu penchée)
YEUX = {
    'chat': [(182, 163.5, 20), (279, 151, 19)], 'chien': [(146, 138, 19.5), (254.5, 128.5, 19)], 'lapin': [(159, 209.5, 15.5), (244.5, 203, 15)],
    'renard': [(172.5, 171.5, 19.5), (272, 163, 19)], 'panda': [(152.7, 153, 17.5), (255, 153, 17)], 'koala': [(144, 160, 18.5), (254.5, 158.5, 18)],
    'pingouin': [(145, 132, 17), (252.5, 132.5, 16.5)], 'hibou': [(145, 139, 26), (259, 139, 25.5)],
}
# ses cils : bruns ; clairs sur les taches noires du panda
CILS = {'panda': (214, 200, 188)}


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


def masque(pts, S=4):
    m = np.zeros((N * S, N * S), np.uint8)
    cv2.fillPoly(m, [np.round(lisse(pts) * S).astype(np.int32)], 255, cv2.LINE_AA)
    return cv2.resize(m, (N, N), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def ligne(pts):
    """La hauteur de la mâchoire pour chaque colonne (prolongée à plat au-dehors)."""
    c = lisse(pts, False)
    return np.interp(np.arange(N) + 0.5, c[:, 0], c[:, 1])


def sans_fils(p, r=3):
    """Sans les traits plus fins que 2r pixels (un bord d'oreille resté sur le crâne, une plume)."""
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    k2 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 5, 2 * r + 5))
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
    t[y, x, 3] = np.maximum(p[y, x, 3], 255 * np.clip((r - D) / 2, 0, 1))
    return t


def sous_le_menton(rgb, a, m, d):
    """Le corps continue sous la tête : un cou arrondi, d'un creux à l'autre, dans son propre pelage (en miroir, sans l'ombre
    collée à la mâchoire). Rend ses couleurs et ce qu'il couvre."""
    S = 4
    x0, x1 = d['machoire'][0][0] - 2, d['machoire'][-1][0] + 2
    mil, demi = (x0 + x1) / 2, (x1 - x0) / 2
    H = min(40, demi * 0.45)
    X = (np.arange(N * S) + 0.5) / S
    # (en pente depuis le creux du cou : la tête se penche, on voit un cou, pas une marche)
    haut = H * (1 - np.exp(-1.15 * np.clip(demi - np.abs(X - mil), 0, None) / H))
    base = np.interp(X, np.arange(N) + 0.5, m)
    Y = ((np.arange(N * S) + 0.5) / S)[:, None]
    w = ((Y > base - haut) & (Y < base + 3) & (np.abs(X - mil) < demi)).astype(np.float32)
    w = cv2.resize(w, (N, N), interpolation=cv2.INTER_AREA)
    c = rgb.copy()
    # d'où vient le poil de chaque colonne : la sienne, ou la plus proche où il y a un corps dessous
    bons = [x for x in range(N) if a[min(N - 1, int(m[x]) + 10):min(N, int(m[x]) + 36), x].min(initial=1) > 0.9]
    for x in np.nonzero(w.max(0) > 0)[0]:
        g = min(bons, key=lambda b: abs(b - x))
        for y in np.nonzero(w[:, x] > 0)[0]:
            t = int(m[x]) + 1 - y
            if t < 0:
                continue
            u = t % 52
            s = min(N - 1, int(m[g]) + 9 + (u if u < 26 else 51 - u))
            c[y, x] = rgb[s, g] * (0.88 + 0.08 * min(1, t / 22))
    return c, w


def yeux_fermes(im, n):
    """Ses yeux fermés, peints dans son pelage : à la place de chaque œil, le poil le plus uni du voisinage, fondu dans les
    couleurs d'autour ; puis ses cils, arrondis vers le bas (`dort`) ou vers le haut (`rit`), dans l'axe de sa tête."""
    rgb, a = im[..., :3].copy(), im[..., 3]
    rgb[a < 30] = np.median(rgb[a > 250], 0)
    yeux = YEUX[n]
    pente = np.arctan2(yeux[1][1] - yeux[0][1], yeux[1][0] - yeux[0][0])
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) + 0.5
    # l'œil, son liseré clair et l'ombre autour
    B = 10 if n == 'hibou' else 5 if n == 'panda' else 6.5
    interdit = (a < 250) | np.any([(xx - x) ** 2 + (yy - y) ** 2 < (r + B + 1) ** 2 for x, y, r in yeux], 0)
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    fond = rgb.copy()
    for x, y, r in yeux:
        cx, cy, Q = int(round(x)), int(round(y)), r + B
        H = int(np.ceil(Q)) + 3
        loin = np.hypot(xx - x, yy - y)
        autour = (loin > Q + 1) & (loin < Q + 5) & (a > 250)
        ici = np.median(lab[autour], 0)
        rond = (xx[:2 * H, :2 * H] - H) ** 2 + (yy[:2 * H, :2 * H] - H) ** 2 < (Q + 2) ** 2
        mieux = None
        for v in range(H, N - H, 2):
            for u in range(H, N - H, 2):
                dd = np.hypot(u - cx, v - cy)
                if dd > 130 or interdit[v - H:v + H, u - H:u + H][rond].any():
                    continue
                g = lab[v - H:v + H, u - H:u + H][rond]
                note = g.std(0).sum() * 1.8 + np.abs(g.mean(0) - ici).sum() * 0.5 + 0.03 * dd
                if mieux is None or note < mieux[0]:
                    mieux = (note, v, u)
        k = np.zeros((N, N), np.uint8)
        cv2.circle(k, (cx, cy), int(round(Q)), 255, -1)
        lisse_ = cv2.GaussianBlur(cv2.inpaint(fond, k, 4, cv2.INPAINT_TELEA), (0, 0), 2.2).astype(np.float32)
        # le grain du poil (sans sa couleur ni ses rayures), pris sur le meilleur endroit
        if mieux:
            _, v, u = mieux
            carre = rgb[v - H:v + H, u - H:u + H].astype(np.float32)
            grain = np.zeros((N, N, 3), np.float32)
            grain[cy - H:cy + H, cx - H:cx + H] = carre - cv2.GaussianBlur(carre, (0, 0), 3)
        else:
            t = rgb.astype(np.float32)
            grain = np.roll(t - cv2.GaussianBlur(t, (0, 0), 3), (int(-2.2 * r), 0), (0, 1))
        if n == 'panda':
            # l'œil est au bord de sa tache noire : elle le recouvre en entier
            noir = (lab[..., 0] < 60) & (loin > Q + 1) & (loin < Q + 16)
            lisse_ = np.broadcast_to(np.median(rgb[noir], 0).astype(np.float32), rgb.shape)
            grain = grain * 0.8
        w = np.clip(Q + 1 - loin, 0, 3)[..., None] / 3
        fond = np.clip(fond * (1 - w) + np.clip(lisse_ + grain, 0, 255) * w, 0, 255).astype(np.uint8)
    S = 6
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
            al = np.maximum(al, np.clip(r + B + 1.5 - np.hypot(xx - x, yy - y), 0, 2.5) / 2.5)
        w = cv2.resize(trait, (N, N), interpolation=cv2.INTER_AREA).astype(np.float32)[..., None] / 255
        # la paupière, un peu bombée : une ombre douce sous les cils
        ombre = np.roll(cv2.GaussianBlur(w[..., 0], (0, 0), 3.2), 2, 0)[..., None]
        if n not in CILS:
            c = c * (1 - 0.3 * np.clip(ombre * 1.3, 0, 1))
        c = c * (1 - 0.9 * w) + np.array(CILS.get(n, (58, 41, 33)), np.float32) * 0.9 * w
        o[nom] = np.dstack([c, al * a.astype(np.float32)])
    return o


def decouper(im, d, avec_tete=True):
    rgb, a = im[..., :3].astype(np.float32), im[..., 3].astype(np.float32) / 255
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) + 0.5
    m = ligne(d['machoire'])
    x0, x1 = d['machoire'][0][0], d['machoire'][-1][0]
    # la tête emporte le bord de son menton (un peu plus bas, entre les deux creux du cou) : il ne reste pas sur le corps
    bord = m + 2.6 * np.clip(np.minimum(np.arange(N) - x0, x1 - np.arange(N)) / 8, 0, 1)
    tete = np.clip(bord[None, :] - yy + 0.8, 0, 1)
    reste = np.ones((N, N), np.float32)
    o, zones = {}, {}
    for k in ('oreilleG', 'oreilleD', 'queue', 'aileG', 'aileD'):
        if k not in d:
            continue
        w = masque(d[k][0])
        # une aile, une queue : sous la mâchoire seulement
        if k in ('queue', 'aileG', 'aileD'):
            w = w * (1 - tete)
        zones[k] = w
        o[k] = sans_fils(np.dstack([rgb, a * w * 255]), 2)
        reste *= 1 - w
    if avec_tete:
        t = sans_fils(np.dstack([rgb, a * tete * np.where(reste < 1, reste, 1) * 255]), 4)
        # le crâne continue sous chaque oreille : quand elle se couche, pas de jour à sa base
        for k in ('oreilleG', 'oreilleD'):
            if k in d:
                t = sous(t, (zones[k] > 0.02) & (a > 0.9) & (yy < m[None, :]), 15, 3)
        o['tete'] = t
    c, w = sous_le_menton(rgb, a, m, d)
    # (au repos, sa tête le cache tout entier)
    w = w * ((a * tete > 0.9) | (yy > bord[None, :] - 1.5))
    w = w * (a > 0.5)
    ca = a * (1 - np.clip(bord[None, :] - yy - 0.2, 0, 1)) * reste
    dessous = (yy < bord[None, :])[..., None]
    corps = np.dstack([np.where(dessous, c, rgb), np.maximum(ca, w * (yy < bord[None, :] + 1)) * 255])
    corps = sans_fils(corps, 3)
    # sous une aile, son flanc continue : les mêmes plumes, un peu à l'ombre
    pattes = (rgb[..., 0] > 190) & (rgb[..., 0] - rgb[..., 2] > 90)
    for k in ('aileG', 'aileD'):
        if k in d:
            flanc = ((corps[..., 3] > 200) & ~pattes & (yy > m[None, :] + 4) & (yy < d['flanc']) & (zones[k] < 0.02)).astype(np.uint8)
            loin = cv2.distanceTransform(1 - flanc, cv2.DIST_L2, 5)
            z = (zones[k] > 0.02) & (a > 0.9) & (yy < d['flanc'] + 4) & (yy > m[None, :])
            # (il s'affine vers le bas)
            w = np.where(z, np.clip((13 * np.clip((d['flanc'] + 6 - yy) / 46, 0, 1) ** 0.7 - loin) / 2, 0, 1), 0)[..., None]
            seul = 1 - corps[..., 3:] / 255
            corps[..., :3] = np.where(z[..., None], corps[..., :3] * (1 - seul) + rgb * 0.8 * seul, corps[..., :3])
            corps[..., 3:] = np.maximum(corps[..., 3:], w * 255)
    o['corps'] = corps
    if 'queue' in o:
        # la queue continue derrière lui
        # (à deux pixels au moins de son contour : sinon un liseré sombre le suivrait)
        dedans = cv2.erode((corps[..., 3] > 250).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        couture = (zones['queue'] > 0.02) & (cv2.erode((a > 0.95).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0)
        pres = cv2.dilate(couture.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
        fond_ = cv2.erode((a > 0.95).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        o['queue'] = sous(o['queue'], (dedans | couture | (pres & fond_)) & (zones['queue'] < 0.98) & (yy < d['bas']), 18, 1, 0.9)
        # (sur la couture même, ses vraies couleurs : au repos, rien ne se voit)
        o['queue'][couture, :3] = rgb[couture]
    return o


def boite(p):
    ys, xs = np.nonzero(p[..., 3] > 5)
    return max(0, int(xs.min()) - 2), max(0, int(ys.min()) - 2), min(N, int(xs.max()) + 3), min(N, int(ys.max()) + 3)


def ranger(morceaux, pivots, nom):
    G, L = 4, 800
    x = y = G
    haut = 0
    pl = np.zeros((1200, L, 4), np.uint8)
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
    im = np.array(Image.open(ART / f'pet-{n}.webp').convert('RGBA'))
    o = decouper(im, d)
    o |= yeux_fermes(im, n)
    m = d['machoire']
    cou = ((m[0][0] + m[-1][0]) / 2, max(p[1] for p in m) - 8)
    piv = {k: d[k][1] for k in o if k in d}
    piv |= {'tete': cou, 'dort': cou, 'rit': cou, 'corps': (N / 2, N * 0.95)}
    pieces = ranger(o, piv, n)
    pull = decouper(np.array(Image.open(ART / f'pet-{n}-pull.webp').convert('RGBA')), {k: v for k, v in d.items() if not k.startswith('aile')}, False)
    pp = ranger({'corps': pull['corps']}, piv, f'{n}-pull')
    sortie[n] = {'pieces': pieces, 'pull': pp['corps']}
    # au repos : le même dessin ?
    f0 = np.full((N, N, 3), (190, 222, 200), np.float32)
    f = f0.copy()
    for k in ORDRE:
        if k in o and k not in ('dort', 'rit'):
            f = poser(f, o[k])
    v = poser(f0, im.astype(np.float32))
    ecarts[n] = round(float(np.abs(f - v).max(2).mean()), 2)
    g = f0.copy()
    A = {'tete': 7, 'dort': 7, 'rit': 7, 'queue': 14, 'aileG': 38 if n != 'hibou' else 20, 'aileD': -38 if n != 'hibou' else -20}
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
    lignes.append(f"    pull: {json.dumps(v['pull']).replace(chr(34), '')},")
    lignes.append('  },')
(R / 'src/lib/membresAnimaux.ts').write_text("""// Généré par scripts/banc/animaux_membres.py : les morceaux de chaque compagnon (public/art/vie/<espèce>.webp) : leur
// rectangle dans la planche (pixels), leur place dans son image carrée et le point autour duquel ils tournent (fractions).
// `dort`, `rit` : ses yeux fermés, à poser sur sa tête. `pull` : son corps en pull (public/art/vie/<espèce>-pull.webp).
import type { Piece } from './marionnettes'

export type MembreAnimal = 'queue' | 'corps' | 'aileG' | 'aileD' | 'tete' | 'dort' | 'rit' | 'oreilleG' | 'oreilleD'
export const MEMBRES_ANIMAUX: Record<string, Partial<Record<MembreAnimal | 'pull', Piece>>> = {
""" + '\n'.join(lignes) + '\n}\n')
