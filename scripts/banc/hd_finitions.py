#!/usr/bin/env python3
"""Les dernières retouches du détourage des figurines HD (25 déc. 2026, Elisa : « que ça soit découpé merveilleusement bien et
qu'on voie aucun défaut »). Les 82 figurines ont été regardées de près, bord par bord ; ici, ce qui restait :

  - des morsures dans du blanc sur fond blanc (la manche de fa2, la chaussette de fi6, une chaussure de gi2, gi3, gi6, ga5) :
    rebouchées d'après l'autre côté, avec la couleur de la matière d'à côté ;
  - des bouts du fond blanc : autour des chaussures de gi3, entre un bras et la hanche, entre les jambes, au bord d'une jupe ;
  - des petits trous fermés dans des cheveux, une boucle d'oreille, des lunettes : on voyait le décor à travers ;
  - les boucles de b2, blanchies par le fond : elles reprennent la couleur de ses cheveux ;
  - les miettes détachées du contour, sur toutes.
Chaque retouche est faite sur l'image, sur ses quatre calques (-c) et sur son masque (-m).

  python3 scripts/banc/hd_finitions.py <dossier>            les images refaites dans ce dossier, pour voir
  python3 scripts/banc/hd_finitions.py --ecrire             dans public/art/persos (une seule fois)
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ART = Path(__file__).resolve().parents[2] / 'public/art/persos/hd'
W, H, ATLAS_Y = 600, 880, 640
LUM = np.array([.299, .587, .114], np.float32)

# à reboucher : le contour que devrait avoir la forme (points de l'image de 600 x 880)
REMPLIR = {
    'fa2': [[(420, 520), (453, 520), (453.6, 530), (453, 540), (451, 546), (446, 550), (440, 552.5), (420, 553)]],
    'fi6': [[(350, 742), (376.5, 742), (377, 749), (376, 754), (374, 762), (371, 771), (367.5, 781), (366, 790), (365, 804), (350, 800)]],
    'gi3': [[(362, 805), (381, 805), (383, 812), (386, 821), (389.5, 830), (392.5, 838), (394.5, 847), (395, 853), (378, 853), (360, 825)]],
    'gi6': [[(366, 803), (380, 804), (382.5, 811), (386, 820), (389.5, 829), (392.5, 837), (394.5, 846), (395, 853), (378, 853), (362, 825)]],
    'gi2': [[(366, 804), (380, 806), (382.5, 813), (386, 822), (389.5, 830), (392.5, 838), (394.5, 847), (395, 853), (378, 853), (362, 825)]],
    'ga5': [[(385, 812), (401, 819), (404, 823), (407.5, 829), (410, 834), (412, 840), (413, 848), (396, 848), (384, 826)]],
}
# à effacer : un bout du fond blanc
EFFACER = {
    'gi3': [[(296, 800), (311, 811), (310, 826), (308.6, 840), (308.6, 852), (311.5, 861), (318, 868), (318, 880), (296, 880)],
            [(224, 872.2), (246, 872.6), (246, 880), (224, 880)], [(290.5, 811), (293.5, 832), (300, 832), (300, 811)]],
}
# un éclat clair dans une ombre (le fond entre un bras et la hanche) : (x, y, rayon) ; entre les jambes, c'est du vide : 1
ECLATS = {
    'h19': [(300, 627, 14, 1), (195, 566, 9), (193, 577, 5)],
    'gi7': [(302, 638, 11, 1), (206, 622, 8), (209, 588, 6), (397, 625, 8)],
    'f19': [(308, 620, 9, 1), (308, 589, 13), (462, 491, 8), (152, 509, 10), (163, 512, 7), (147, 492, 6), (406, 553, 9), (210, 553, 9), (163, 492, 6)],
    'f12': [(390, 505, 20), (210, 506, 20)],
    'fi7': [(161, 278, 10), (218, 470, 7)],
    'f07': [(304, 612, 16, 1)],
    'fa5': [(404, 566, 9), (199, 568, 10)],
    'fa4': [(408, 577, 8), (216, 578, 8)],
}
# un contour intérieur resté blanc : (x0, y0, x1, y1)
LISERES = {'gf4': [(280, 712, 320, 775)], 'gi3': [(212, 806, 224, 836)], 'gi6': [(212, 804, 224, 834)], 'gi2': [(212, 806, 222, 834)], 'h05': [(212, 800, 224, 822)]}
# le jour entre deux doigts : (x, y, rayon)
DOIGTS = {'fa5': [(404, 566, 7), (199, 568, 8)], 'fa4': [(408, 577, 6), (216, 578, 6)]}
# une créole si fine qu'elle était à moitié effacée : (x, y, largeur / 2, hauteur / 2, épaisseur, côté du trou de l'oreille)
BIJOUX = {'f12': [(188.3, 265.8, 16, 20.4, 4.7, 1), (411.3, 264.9, 16, 20, 4.7, -1)]}
MIETTE = 60  # px : en dessous, un morceau détaché du contour est une miette


def el(n):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def plus_proche(v, m):
    """la valeur du pixel de m le plus proche, partout"""
    d, et = cv2.distanceTransformWithLabels((~m).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(m)
    t = np.zeros((et.max() + 1, v.shape[2]), v.dtype)
    t[et[ys, xs]] = v[ys, xs]
    return t[et], d


def polygone(pts):
    """un polygone au bord doux, 0 à 1"""
    k = 16
    m = np.zeros((H * 4, W * 4), np.uint8)
    cv2.fillPoly(m, [np.round(np.array(pts) * 4 * k).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def remplir(a, pts):
    p = polygone(pts)
    al = a[..., 3] / 255
    nouveau = (p > al + .02)
    # la matière : celle du blanc d'à côté (ni la peau, ni l'ourlet, ni la semelle), prolongée, avec un peu de son grain
    c = a[..., :3]
    blanc = (al > .98) & (c.min(-1) > 205) & (c.max(-1) - c.min(-1) < 34)
    sur = cv2.erode(blanc.astype(np.uint8), el(5)) > 0
    z = cv2.dilate(nouveau.astype(np.uint8), el(5)) > 0
    y0, y1, x0, x1 = [f(v) for v in np.nonzero(z) for f in (lambda q: q.min() - 24, lambda q: q.max() + 24)]
    y0, x0, y1, x1 = max(0, y0), max(0, x0), min(H, y1), min(W, x1)
    s = np.clip(a[y0:y1, x0:x1, :3], 0, 255).astype(np.uint8)
    ref, _ = plus_proche(s.astype(np.float32), sur[y0:y1, x0:x1])
    s = np.where(((al[y0:y1, x0:x1] < .98) | z[y0:y1, x0:x1])[..., None], ref, s).astype(np.uint8)
    lisse = cv2.GaussianBlur(s, (0, 0), 3).astype(np.float32)
    grain = s.astype(np.float32) - cv2.GaussianBlur(s, (0, 0), 1.6).astype(np.float32)
    c = lisse + grain * .6
    f = cv2.GaussianBlur(z.astype(np.float32), (0, 0), 1.2)[y0:y1, x0:x1, None]
    # (l'ourlet, la main ou la semelle d'à côté ne changent pas)
    f = np.where(nouveau[y0:y1, x0:x1, None], 1, f * cv2.GaussianBlur((blanc | (al < .6)).astype(np.float32), (0, 0), .6)[y0:y1, x0:x1, None])
    a[y0:y1, x0:x1, :3] += (c - a[y0:y1, x0:x1, :3]) * f
    a[..., 3] = np.maximum(a[..., 3], p * 255)
    return nouveau


def effacer(a, pts):
    p = polygone(pts)
    a[..., 3] = np.minimum(a[..., 3], (1 - p) * 255)


def eclat(a, x, y, r, vide=False):
    """un éclat clair et fin, dans une ombre : l'ombre le recouvre ; entre deux jambes (vide), c'est le fond : il s'ouvre"""
    yy, xx = np.mgrid[0:H, 0:W]
    b = slice(max(0, y - r - 14), y + r + 15), slice(max(0, x - r - 14), x + r + 15)
    q = a[b]
    disque = np.hypot(xx - x, yy - y)[b] <= r
    l = q[..., :3] @ LUM
    l = np.where(q[..., 3] > 60, l, l[q[..., 3] > 200].min() if (q[..., 3] > 200).any() else 0).astype(np.float32)
    fin = l - cv2.morphologyEx(l, cv2.MORPH_OPEN, el(9))
    m = disque & (fin > 26) & (q[..., 3] > 20)
    # l'éclat visé, au milieu du disque : pas le grain du tissu autour
    n, et, st, ce = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
    d = np.hypot(xx - x, yy - y)[b]
    m = np.isin(et, [i for i in range(1, n) if d[et == i].min() < (4 if vide else r * .75) and st[i, 4] > 2])
    if not m.any():
        return 0
    f = cv2.dilate(m.astype(np.uint8), el(3)) > 0
    if vide:
        q[..., 3] *= 1 - np.clip(cv2.GaussianBlur(f.astype(np.float32), (0, 0), .7) * 1.25, 0, 1)
    # (ce qui reste au bord du vide n'a plus rien de clair)
    pris = (cv2.dilate(m.astype(np.uint8), el(5)) > 0) & (q[..., 3] > 0) if vide else f
    n = cv2.inpaint(np.clip(q[..., :3], 0, 255).astype(np.uint8), (pris | (q[..., 3] < 40)).astype(np.uint8), 4, cv2.INPAINT_TELEA).astype(np.float32)
    g = np.maximum(cv2.GaussianBlur(pris.astype(np.float32), (0, 0), .7), pris)[..., None]
    q[..., :3] += (np.minimum(n, q[..., :3] + 12) - q[..., :3]) * g
    return int(m.sum())


def lisere(a, b):
    """le filet blanc d'un bord : la couleur de la matière, trois pixels plus loin"""
    x0, y0, x1, y1 = b
    plein = a[..., 3] > 128
    d = cv2.distanceTransform(plein.astype(np.uint8), cv2.DIST_L2, 5)
    ref, _ = plus_proche(cv2.GaussianBlur(a[..., :3], (0, 0), .8), d > 5)
    l, lr = a[..., :3] @ LUM, ref @ LUM
    f = np.clip((l - lr - 6) / 14, 0, 1) * np.clip((6.5 - d) / 2, 0, 1)
    z = np.zeros((H, W), np.float32)
    z[y0:y1, x0:x1] = 1
    f *= cv2.GaussianBlur(z, (0, 0), 1.5)
    a[..., :3] += (ref - a[..., :3]) * f[..., None]


def boucles(a, m, haut):
    """les boucles blanchies par le fond (b2) : elles reprennent la teinte des cheveux, un peu plus claires qu'eux"""
    yy = np.mgrid[0:H, 0:W][0]
    lab = cv2.cvtColor((np.clip(a[..., :3], 0, 255) / 255).astype(np.float32), cv2.COLOR_RGB2LAB)
    chroma = np.hypot(lab[..., 1], lab[..., 2])
    # (le masque d'un bébé n'a pas de cheveux : ce qui est bien coloré, tout en haut)
    chev = (a[..., 3] > 240) & (yy < 95) & (chroma > 38)
    ref = np.median(lab[chev], 0)
    # tout ce qui est hors du visage : le bord des cheveux
    dedans = cv2.distanceTransform((a[..., 3] > 128).astype(np.uint8), cv2.DIST_L2, 5)
    zone = (yy < haut) & ((yy < 95) | (dedans < 16))
    zone = cv2.GaussianBlur(zone.astype(np.float32), (0, 0), 1.5)
    pale = np.clip((36 - chroma) / 14, 0, 1) * np.clip((lab[..., 0] - ref[0] - 2) / 10, 0, 1) * zone
    n = lab.copy()
    n[..., 0] = ref[0] + 7 + (lab[..., 0] - ref[0]) * .30
    n[..., 1], n[..., 2] = ref[1] * .95, ref[2] * 1.0
    # le voile gris au creux d'une boucle : du fond, pas des cheveux
    gris = (chroma < 24) & (a[..., 3] < 205) & (a[..., 3] > 0) & (yy < haut)
    gris = cv2.GaussianBlur(gris.astype(np.float32), (0, 0), .7)
    o = lab + (n - lab) * pale[..., None]
    a[..., :3] = np.clip(cv2.cvtColor(o.astype(np.float32), cv2.COLOR_LAB2RGB) * 255, 0, 255)
    a[..., 3] *= 1 - np.clip(gris * 1.15, 0, 1) * .92


def trous(a, m, n):
    """un petit trou fermé dans les cheveux, un bijou, des lunettes, entre deux doigts : on voyait le décor à travers. Entre
    un bras et la hanche, ou entre les jambes, le jour est vrai : il reste."""
    k, et, st, ce = cv2.connectedComponentsWithStats((a[..., 3] < 150).astype(np.uint8), connectivity=4)
    z = np.zeros((H, W), np.uint8)
    for i in range(1, k):
        x, y, w, h, s0 = st[i]
        if x == 0 or y == 0 or x + w == W or y + h == H or s0 > 90:
            continue
        ici = et == i
        autour = (cv2.dilate(ici.astype(np.uint8), el(9)) > 0) & ~ici & (a[..., 3] > 200)
        cheveux = (m[..., 1][autour] > 100).mean() if autour.any() else 0
        doigts = any(np.hypot(ce[i][0] - q[0], ce[i][1] - q[1]) < q[2] for q in DOIGTS.get(n, []))
        if y < 370 or cheveux > .3 or doigts:
            z[ici] = 1
    if not z.any():
        return 0
    g = cv2.dilate(z, el(5))
    c = cv2.inpaint(np.clip(a[..., :3], 0, 255).astype(np.uint8), (g | (a[..., 3] < 60).astype(np.uint8)), 3, cv2.INPAINT_TELEA).astype(np.float32)
    f = np.maximum(cv2.GaussianBlur(g.astype(np.float32), (0, 0), .8), z)[..., None]
    a[..., :3] += (c * .96 - a[..., :3]) * f
    a[..., 3] = np.where(g > 0, np.maximum(a[..., 3], np.where(z > 0, 255, np.minimum(255, a[..., 3] * 1.6))), a[..., 3])
    return int(z.sum())


def pleins(a, m, n):
    """à l'intérieur (à plus de deux pixels de tout vide), rien n'est à demi transparent"""
    d = cv2.distanceTransform((a[..., 3] > 90).astype(np.uint8), cv2.DIST_L2, 5)
    a[..., 3] = np.where((d > 2.2) & (a[..., 3] < 254), 255, a[..., 3])
    for q in BIJOUX.get(n, []):
        creole(a, m, *q)


def creole(a, m, cx, cy, rx, ry, e, sens):
    """une petite créole d'argent, redessinée à sa place : le détourage avait pris son reflet blanc pour du fond"""
    k = 6
    x0, y0, w, h = int(cx - rx - 4), int(cy - ry - 4), int(2 * rx + 9), int(2 * ry + 9)
    yy, xx = (np.mgrid[0:h * k, 0:w * k] + .5) / k
    dx, dy = xx + x0 - cx, yy + y0 - cy
    ro = np.hypot(dx / rx, dy / ry)
    ri = np.hypot((dx - sens * .4) / (rx - e), (dy + .8) / (ry - e))
    # du bord extérieur (0) au bord intérieur (1)
    t = np.clip((1 - ro) / np.maximum((1 - ro) + (ri - 1), 1e-3), 0, 1)
    dedans = ((ro <= 1) & (ri >= 1)).astype(np.float32)
    ang = np.arctan2(dy, dx)
    clair = .84 + .16 * np.cos(ang - np.radians(-150 if sens > 0 else -30))
    teinte = np.stack([np.interp(t, [0, .22, .5, .78, 1], v) for v in ([126, 190, 250, 200, 118], [112, 184, 250, 194, 104], [106, 186, 252, 196, 98])], -1) * clair[..., None]
    # devant le lobe, du trou jusqu'à son bord ; ailleurs, derrière la peau
    p = np.dstack([teinte * dedans[..., None], dedans]).astype(np.float32)
    p = cv2.resize(p, (w, h), interpolation=cv2.INTER_AREA)
    al = p[..., 3]
    q = a[y0:y0 + h, x0:x0 + w]
    Y, X = np.mgrid[y0:y0 + h, x0:x0 + w]
    peau = (m[y0:y0 + h, x0:x0 + w, 0] > 128) & (q[..., 3] > 200)
    devant = (sens * (X - cx) < rx * .1) & (Y > cy - ry + 1.5)
    al = np.where(peau & ~devant, 0, al)
    # l'ancien fil s'en va
    contre = cv2.dilate(peau.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1) > 0  # (le bord doux de l'oreille reste)
    vieux = (q[..., 3] > 0) & ~contre & (np.hypot((X - cx) / (rx + 2), (Y - cy) / (ry + 2)) < 1)
    gris = (q[..., :3].max(-1) - q[..., :3].min(-1) < 50) & (q[..., :3].min(-1) > 60) & ~peau
    vieux |= gris & (np.hypot((X - cx) / (rx + 2), (Y - cy) / (ry + 2)) < 1)
    fa = np.where(vieux, 0, q[..., 3] / 255)
    c = np.where(al[..., None] > .01, p[..., :3] / np.maximum(p[..., 3:], .01), 0)
    s = al + fa * (1 - al)
    q[..., :3] = np.where(s[..., None] > .01, (c * al[..., None] + q[..., :3] * (fa * (1 - al))[..., None]) / np.maximum(s, .01)[..., None], q[..., :3])
    q[..., 3] = s * 255


def miettes(a, k=MIETTE):
    n, et, st, _ = cv2.connectedComponentsWithStats((a[..., 3] > 10).astype(np.uint8), connectivity=8)
    if n < 3:
        return 0
    gros = st[1:, 4].max()
    p = [i for i in range(1, n) if st[i, 4] < min(k, gros * .02)]
    z = cv2.dilate(np.isin(et, p).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    a[..., 3][z & (np.isin(et, p) | (et == 0))] = 0
    return len(p)


def calques(c, a0, a):
    """les mêmes retouches sur les quatre calques : partout où un calque montrait déjà l'image telle quelle"""
    c = c.astype(np.float32)
    da = a[..., 3] - a0[..., 3]
    change = (np.abs(da) > 1) | (np.abs(a[..., :3] - a0[..., :3]).max(-1) > 1.5) & (a[..., 3] > 0)
    neuf = change & (a0[..., 3] < 40) & (a[..., 3] > a0[..., 3] + 8)
    pris = np.zeros((H, W), bool)
    for k in (3, 2, 1, 0):
        x0, ya = (k % 2) * W, 0 if k < 2 else ATLAS_Y
        y0 = 0 if k == 0 else H - ATLAS_Y
        l = c[ya:ya + ATLAS_Y, x0:x0 + W]
        s = slice(y0, y0 + ATLAS_Y)
        v, n1, o1 = change[s], a[s], a0[s]
        meme = (np.abs(l[..., :3] - o1[..., :3]).max(-1) < 30) & (l[..., 3] > 0)
        pres = cv2.dilate((meme & (l[..., 3] > 128)).astype(np.uint8), el(31 if k else 5)) > 0
        ajout = neuf[s] & pres & (l[..., 3] < 40) & ~pris[s]
        # les pixels à moitié pleins au bord d'une retouche
        ajout |= v & (n1[..., 3] > o1[..., 3] + 4) & ~pris[s] & pres & (l[..., 3] < n1[..., 3])
        pris[s] |= ajout
        z = v & meme & ~ajout
        l[..., :3] = np.where((z | ajout)[..., None], n1[..., :3], l[..., :3])
        moins = np.where(o1[..., 3] > 4, np.minimum(1, n1[..., 3] / np.maximum(o1[..., 3], 1)), 1)
        l[..., 3] = np.where(ajout, np.maximum(l[..., 3], n1[..., 3]), np.where(v & (n1[..., 3] < o1[..., 3]), l[..., 3] * moins, l[..., 3]))
    return np.clip(c, 0, 255).round().astype(np.uint8)


def faire(n):
    a0 = np.array(Image.open(ART / f'{n}.webp').convert('RGBA')).astype(np.float32)
    m = np.array(Image.open(ART / f'{n}-m.webp').convert('RGB'))
    a = a0.copy()
    s = {}
    neuf = np.zeros((H, W), bool)
    for p in EFFACER.get(n, []):
        effacer(a, p)
    for p in REMPLIR.get(n, []):
        neuf |= remplir(a, p)
    for q in ECLATS.get(n, []):
        s['éclats'] = s.get('éclats', 0) + eclat(a, *q)
    for b in LISERES.get(n, []):
        lisere(a, b)
    if n == 'b2':
        boucles(a, m, 330)
    s['trous'] = trous(a, m, n)
    pleins(a, m, n)
    s['miettes'] = miettes(a)
    neuf |= (a[..., 3] > 200) & (a0[..., 3] < 60)
    # le masque : un pixel nouveau prend la zone de son voisin
    if neuf.any():
        connu = (a0[..., 3] > 200) & ~neuf
        z, _ = plus_proche(m, connu)
        m = np.where((neuf & (a[..., 3] > 0))[..., None], z, m)
    m = np.where((a[..., 3] < 1)[..., None], 0, m).astype(np.uint8)
    c = calques(np.array(Image.open(ART / f'{n}-c.webp').convert('RGBA')), a0, a)
    return a0, np.clip(a, 0, 255).round().astype(np.uint8), m, c, s


def main():
    ecrire = '--ecrire' in sys.argv
    args = [x for x in sys.argv[1:] if not x.startswith('--')]
    ids = sorted(f.stem for f in ART.glob('*.webp') if '-' not in f.stem)
    cibles = set(REMPLIR) | set(EFFACER) | set(ECLATS) | set(LISERES) | {'b2'}
    for n in ids:
        a0, a, m, c, s = faire(n)
        # rien de visible à retoucher : ses images ne changent pas (les téléphones n'ont pas à les reprendre)
        if n not in cibles and s['miettes'] < 6 and s['trous'] < 3:
            continue
        print(n, s, flush=True)
        o = dict(quality=93, method=6, alpha_quality=100, exact=True)
        if ecrire:
            Image.fromarray(a).save(ART / f'{n}.webp', **o)
            Image.fromarray(c).save(ART / f'{n}-c.webp', **o)
            Image.fromarray(m).save(ART / f'{n}-m.webp', lossless=True, method=6)
            Image.fromarray(a).resize((300, 440), Image.LANCZOS).save(ART.parent / f'{n}.webp', **o)
        else:
            d = Path(args[0])
            d.mkdir(parents=True, exist_ok=True)
            for q, k in ((a, ''), (c, '-c'), (m, '-m')):
                Image.fromarray(q).save(d / f'{n}{k}.png', compress_level=1)


if __name__ == '__main__':
    main()
