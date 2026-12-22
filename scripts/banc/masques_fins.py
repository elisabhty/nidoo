#!/usr/bin/env python3
"""Le masque des cheveux, au pixel près (23 déc. 2026).

Les masques HD viennent des masques 300 px agrandis : à la lisière du front, autour d'un sourcil caché par la frange ou
dans l'ombre du cou, ils débordaient de quelques pixels. Tant que les cheveux gardaient leur couleur, rien ne se voyait ;
teints en rose, un bout de mèche restait noir, un filet de peau devenait mauve. Ici, chaque pixel de la lisière choisit
entre cheveux, peau et vêtement d'après les couleurs juste autour de lui, et un sourcil redevient un sourcil.

  python3 scripts/banc/masques_fins.py [id…]      (depuis les masques d'origine gardés par git : --depuis dossier)
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from hd_personnages import YEUX, menton, vers_lab, W, H  # noqa: E402

HD = Path(__file__).resolve().parents[2] / 'public/art/persos/hd'

# les sourcils qui touchent une mèche : leur dessin, relevé à la main (px HD)
SOURCILS = {
    'f05': [[(203, 253), (212, 243), (222, 234), (240, 229), (254, 232), (257, 236), (253, 240), (240, 238), (224, 244), (212, 250)]],
    'h06': [[(205, 191), (210, 179), (221, 171), (236, 166), (252, 167), (261, 171), (260, 179), (248, 180), (232, 182), (218, 186)],
            [(393, 191), (389, 179), (377, 171), (362, 166), (346, 167), (337, 171), (338, 179), (350, 180), (366, 182), (380, 186)]],
    'fi3': [[(197, 191), (205, 180), (214, 173), (228, 169), (243, 170), (248, 175), (246, 179), (235, 180), (222, 182), (209, 188)]],
}
# les figurines à revoir : au front (un sourcil pris pour des cheveux) et au cou (des cheveux pris pour le pull)
FRONT = {'f05', 'fi3', 'ga4', 'h03', 'gm1', 'gm3', 'gm5'}
COU = {'f01', 'f02', 'f10', 'fa3', 'fi2'}
# le reste, à la main : (boîte x0, y0, x1, y1 ; clarté et vivacité les plus hautes) → cheveux, ou → sourcil
MECHES = {  # le bout d'une tresse, une mèche derrière l'oreille, l'ombre des cheveux de chaque côté du cou
    'f01': [(176, 300, 268, 398, 46, 60), (336, 300, 428, 398, 46, 60)],
    'fa3': [(176, 330, 268, 394, 46, 60), (334, 330, 424, 394, 46, 60)],
    'fi2': [(160, 326, 266, 392, 34, 60), (336, 326, 436, 392, 34, 60)],
    'f10': [(172, 326, 266, 388, 44, 60), (336, 326, 432, 388, 44, 60)],
    'f11': [(376, 414, 432, 502, 36, 14), (196, 326, 262, 380, 20, 14), (330, 326, 376, 380, 20, 14)],
    'fi5': [(405, 404, 505, 505, 38, 17), (95, 400, 180, 505, 38, 17)],
    'f17': [(362, 250, 440, 284, 46, 20)],
}
TOUFFES = {'h12': [[(246, 274), (257, 260), (280, 256), (304, 258), (323, 257), (344, 262), (353, 276), (341, 269), (331, 270), (300, 266), (270, 271), (256, 274)]]}
ARCADES = {'gm4': [(188, 150, 254, 192, 72, 17), (336, 150, 402, 192, 72, 17)]}
# une joue sous des lunettes que le masque n'avait rangée nulle part (x0, y0, x1, y1 ; clarté la plus basse)
JOUES = {'f02': [(194, 298, 238, 330, 56), (368, 294, 408, 330, 56)]}
# sous une barbe, le col et le cou ne sont pas des cheveux (x0, y0, x1, y1 : ce qui y est « cheveux » n'en est pas)
# (creux : la barbe descend en arrondi, d'autant de pixels entre le bord et le milieu)
SOUS_BARBE = {'gm2': (225, 358, 375, 402, 15), 'h02': (240, 352, 360, 372, 7), 'h03': (222, 354, 378, 376, 9), 'h07': (250, 363, 350, 382, 4)}


def flou(a, s):
    return cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)


def rogne(m, r):
    return cv2.erode(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)).astype(bool)


def grossi(m, r):
    return cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)).astype(bool)


def modele(lab, coeur, s=11):
    """La couleur d'une matière autour de chaque pixel : sa moyenne, son écart, et si on en a vu tout près."""
    w = flou(coeur, s)
    glob = lab[coeur].mean(0) if coeur.any() else np.zeros(3)
    var0 = lab[coeur].var(0) if coeur.any() else np.ones(3)
    p = 0.004
    mu = np.dstack([(flou(lab[..., i] * coeur, s) + glob[i] * p) / (w + p) for i in range(3)])
    va = np.dstack([(flou(lab[..., i] ** 2 * coeur, s) + (var0[i] + glob[i] ** 2) * p) / (w + p) for i in range(3)]) - mu ** 2
    return mu, np.sqrt(np.maximum(va, 0) + np.array([16, 6, 6])), w


def centres(x, k=4):
    x = np.float32(x[:: max(1, len(x) // 6000)])
    cv2.setRNGSeed(4)
    _, q, c = cv2.kmeans(x, k, None, (3, 30, 0.1), 2, cv2.KMEANS_PP_CENTERS)
    return c, np.bincount(q.ravel(), minlength=k) / len(x)


def affiner(pid, m, a, bande=9):
    rgb, A = a[..., :3].astype(np.float32), a[..., 3]
    lab = vers_lab(rgb)
    che, peau, b = m[..., 1] > 128, m[..., 0] > 128, m[..., 2].astype(int)
    haut = (b >= 5) & (b < 15) & ~che & ~peau
    if che.sum() < 400:
        return None
    ok = A > 235
    coeurs = [rogne(che, 6) & ok, rogne(peau, 5) & ok, rogne(haut, 5) & ok]
    if coeurs[0].sum() < 200 or coeurs[1].sum() < 200:
        return None
    # les couleurs de chaque matière (quatre tons), sans celles qui sont en fait d'une autre (un bout de mèche rangé
    # avec le pull, un col rangé avec les cheveux)
    tons = [centres(lab[c]) if c.sum() > 80 else (np.zeros((0, 3)), np.zeros(0)) for c in coeurs]
    bons = []
    for i, (c, n) in enumerate(tons):
        gar = [k for k in range(len(c)) if not any(
            np.linalg.norm(c[k] - tons[j][0][l]) < 13 and tons[j][1][l] > n[k] * 1.6
            for j in range(3) if j != i for l in range(len(tons[j][0])))]
        bons.append(c[gar] if gar else c)
    if not len(bons[0]) or not len(bons[1]):
        return None
    # des cheveux presque couleur de peau (châtain clair) : la lisière du front était bonne, on ne revoit que le cou
    proches = min(np.linalg.norm(x - y) for x in bons[0] for y in bons[1]) < 9
    loin = [np.min([np.linalg.norm(lab - c, axis=2) for c in q], 0) if len(q) else np.full(A.shape, 99.) for q in bons]
    cc, cp, ch = [c & (loin[i] <= np.min([loin[j] for j in range(3) if j != i], 0)) for i, c in enumerate(coeurs)]
    D = []
    for c in (cc, cp, ch):
        mu, sd, w = modele(lab, c)
        d = np.sqrt((((lab - mu) / sd) ** 2).sum(2))
        d[w < 0.004] = 9
        D.append(flou(np.minimum(d, 9), 0.9))
    D = np.stack(D)
    yy, xx = np.mgrid[0:H, 0:W]
    bas = menton(pid) * H
    # un vêtement ne remonte pas sur le visage, et ne pousse pas loin de là où il était
    D[2][(yy < bas - 6) | ~grossi(haut, 16)] = 9
    qui = D.argmin(0)  # 0 cheveux, 1 peau, 2 haut
    e, _ = YEUX[pid]
    r = e[4] * W
    # la lisière des cheveux, sauf les yeux, la bouche, les sourcils déjà marqués et le vide
    # (au cou, dans l'ombre, le masque s'est trompé de plus loin)
    cou = (pid in COU) & (yy > bas - 14) & (yy < bas + 44) & (np.abs(xx - (e[0] + e[2]) / 2 * W) < 1.6 * (e[2] - e[0]) * W)
    lis = ((grossi(che, bande) & ~rogne(che, bande) & (not proches)) | (cou & grossi(che, 34))) & (A > 60) & (b < 60)
    for cx, cy in ((e[0] * W, e[1] * H), (e[2] * W, e[3] * H)):
        lis &= np.hypot((xx - cx) / (r * 1.55), (yy - cy) / (r * 1.4)) > 1
    if pid not in FRONT:
        lis &= cou
    d = (e[2] - e[0]) * W
    front = np.zeros_like(cou)
    for cx, cy in ((e[0] * W, e[1] * H), (e[2] * W, e[3] * H)):
        front |= (np.abs(xx - cx) < d * 0.5) & (yy > cy - d * 0.95) & (yy < cy - d * 0.2)
    lis &= front | cou
    # une monture, une boucle, une perle (rien dans le masque) : on n'y touche pas, sauf dans l'ombre du cou
    lis &= che | peau | cou
    # au cou, seul un vêtement mal rangé redevient des cheveux ; sa peau reste sa peau
    lis &= ~cou | (che & ~grossi(peau, 7)) | (~peau & ~grossi(peau, 3))
    # une barbe se mêle à la peau : sa lisière était bonne, on ne revoit que ce qui est au-dessus des yeux
    bx, by = _[0] * W, _[1] * H
    if (che & (np.hypot((xx - bx) / 60, (yy - by - 28) / 26) < 1)).sum() > 500:
        lis &= yy < (e[1] + e[3]) / 2 * H
    franc = np.sort(D, 0)
    lis &= (franc[1] - franc[0]) > 0.35
    # un bijou, une monture, un noeud : loin de tout, on n'y touche pas
    lis &= franc[0] < 4.5
    nc, np_, nh = che.copy(), peau.copy(), haut.copy()
    nc[lis], np_[lis], nh[lis] = qui[lis] == 0, qui[lis] == 1, qui[lis] == 2
    return nc, np_, nh, lis, cou


def ecrire(pid, m, a, dest):
    lab = vers_lab(a[..., :3].astype(np.float32))
    vif = np.hypot(lab[..., 1], lab[..., 2])
    nc, np_, nh = m[..., 1] > 128, m[..., 0] > 128, (m[..., 2] >= 5) & (m[..., 2] < 15)
    nh &= ~nc & ~np_
    lis = cou = sour = np.zeros_like(nc)
    b = m[..., 2].copy()
    if pid in FRONT | COU:
        nc, np_, nh, lis, cou = affiner(pid, m, a)
    if pid in FRONT:
        # un sourcil avalé par les cheveux : une petite tache sombre au-dessus d'un oeil, détachée de la chevelure
        e, _ = YEUX[pid]
        n, et, st, ce = cv2.connectedComponentsWithStats(nc.astype(np.uint8))
        grand = 1 + int(np.argmax(st[1:, 4]))
        sour = np.zeros_like(nc)
        d = (e[2] - e[0]) * W
        for i in range(1, n):
            x, y = ce[i]
            if i != grand and st[i, 4] < d * d * 0.12 and any(abs(x - cx) < d * 0.42 and -0.85 * d < y - cy < -0.22 * d for cx, cy in ((e[0] * W, e[1] * H), (e[2] * W, e[3] * H))):
                sour |= et == i
    for pol in SOURCILS.get(pid, []):
        q = np.zeros(nc.shape, np.uint8)
        cv2.fillPoly(q, [np.array(pol, np.int32)], 1)
        sour = sour | (q > 0)

    def boite(x0, y0, x1, y1, L, c):
        q = np.zeros_like(nc)
        q[y0:y1, x0:x1] = True
        q &= (lab[..., 0] < L) & (vif < c) & (a[..., 3] > 50) & (b < 60)
        return cv2.morphologyEx(q.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)).astype(bool) & (a[..., 3] > 50)
    for q in ARCADES.get(pid, []):
        f = boite(*q)
        n, et, st, _ = cv2.connectedComponentsWithStats(f.astype(np.uint8))
        for i in range(1, n):
            if st[i, 4] > 120:
                sour = sour | (et == i)
    plus = np.zeros_like(nc)
    for q in MECHES.get(pid, []):
        # (sans la peau, ni le bleu d'une bretelle)
        f = boite(*q) & ((lab[..., 2] > 2) | (lab[..., 0] < 20))
        plus |= f & ~np_
        # le trait sombre entre sa joue et ses cheveux, sur une peau claire
        if pid in ('f01', 'fa3', 'f10'):
            plus |= f & grossi(nc | plus, 7)
    for pol in TOUFFES.get(pid, []):
        q = np.zeros(nc.shape, np.uint8)
        cv2.fillPoly(q, [np.array(pol, np.int32)], 1)
        plus |= q > 0
    moins = np.zeros_like(nc)
    if pid in SOUS_BARBE:
        x0, y0, x1, y1, creux = SOUS_BARBE[pid]
        yy, xx = np.mgrid[0:H, 0:W]
        u = (xx - (x0 + x1) / 2) / ((x1 - x0) / 2)
        moins = nc & (np.abs(u) < 1) & (yy >= y0 - creux * u ** 2) & (yy < y1)
    tour = grossi(sour, 1) & ~sour & nc
    nc = (nc | plus) & ~sour & ~tour & ~moins
    joue = np.zeros_like(nc)
    for x0, y0, x1, y1, L in JOUES.get(pid, []):
        joue[y0:y1, x0:x1] = (lab[y0:y1, x0:x1, 0] > L) & ~nc[y0:y1, x0:x1]
    # ce qui n'est plus des cheveux : la peau, ou le col, d'après la couleur
    est_peau = (vif > 24) if pid in SOUS_BARBE else np.zeros_like(nc)
    np_ = (np_ | joue | tour | (moins & est_peau)) & ~sour & ~plus
    nh = (nh | (moins & ~est_peau)) & ~plus & ~sour
    # à la lisière du front, les cheveux gardent trois pixels de marge sur la peau : la teinture y démêle elle-même les deux
    marge = grossi(nc, 3) & ~nc & np_ & ~cou & grossi(lis, 3) & ~grossi(sour, 3)
    nc |= marge
    np_ &= ~marge
    touche = lis | sour | tour | marge | plus | moins | joue
    if not touche.any():
        return None
    o = m.copy()
    b[touche & (nc | np_)] = 0
    b[touche & nh] = 10
    b[sour] = 85
    pres = grossi(touche, 1)
    o[..., 0] = np.where(pres, np.clip(flou(np_, 0.7) * 255, 0, 255), m[..., 0])
    o[..., 1] = np.where(pres, np.clip(flou(nc, 0.7) * 255, 0, 255), m[..., 1])
    o[..., 2] = np.where(touche, b, m[..., 2])
    o[..., 3] = 255
    Image.fromarray(o.astype(np.uint8)).save(dest, 'WEBP', lossless=True, method=6)
    return int((np.abs(o[..., 1].astype(int) - m[..., 1]) > 128).sum()), int(sour.sum())


if __name__ == '__main__':
    arg = sys.argv[1:]
    src = HD
    if '--depuis' in arg:
        src = Path(arg.pop(arg.index('--depuis') + 1))
        arg.remove('--depuis')
    for pid in arg or sorted(YEUX):
        f = src / f'{pid}-m.webp'
        if f.exists():
            m = np.array(Image.open(f).convert('RGBA'))
            a = np.array(Image.open(HD / f'{pid}.webp').convert('RGBA'))
            r = ecrire(pid, m, a, HD / f'{pid}-m.webp')
            if r:
                print(pid, r)
