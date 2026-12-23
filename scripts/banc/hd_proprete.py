#!/usr/bin/env python3
"""Le ménage des figurines HD (23 déc. 2026, Elisa : une tache claire sur la joue, des petits trous dans les cheveux, des
bouts blancs autour des chaussures). Pour chacune des 82 figurines (public/art/persos/hd) :

  1. la peau : les trous du masque (une joue rose, un reflet, la peau vue à travers des lunettes) redeviennent de la peau,
     et des sourcils que le masque avait oubliés redeviennent des sourcils ;
  2. les cheveux : les petits trous où l'on voyait le fond se remplissent de cheveux, et le filet clair du contour (reste
     du fond blanc) prend la couleur des mèches juste à côté ;
  3. les chaussures : les bouts du fond blanc restés autour, et entre les deux, s'en vont ; leur contour est repassé.

  python3 scripts/banc/hd_proprete.py [--ecrire] [id…]     (sans --ecrire : dans /tmp/t/prop, pour voir)
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ART = Path(__file__).resolve().parents[2] / 'public/art/persos/hd'
ATLAS_Y, LIGNE = 640, 690
rond = lambda r: np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r + 0.3


def lab(a):
    c = a[..., :3].astype(np.float64) / 255
    c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    x = c @ np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]]).T / np.array([.95047, 1, 1.08883])
    f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def moyenne(v, w, r):
    """La moyenne de v tout autour, là où w compte."""
    n = nd.gaussian_filter(w.astype(np.float64), r)
    s = np.stack([nd.gaussian_filter(v[..., c] * w, r) for c in range(v.shape[2])], -1)
    return s / np.maximum(n, 1e-6)[..., None], n


# des oreilles dans l'ombre des cheveux, que le masque avait rangées avec eux (elles devenaient rousses ou roses)
# (g, d : le côté de l'image)
OREILLES = dict(f03='gd', f05='gd', f09='gd', f11='g', f14='g', f15='g', f19='gd')


# un lobe si sombre que même sa teinte s'y perd : son contour, relevé à la main
LOBES = dict(f03=[(172, 287), (164, 290), (165, 295), (171, 300), (178, 302), (184, 302), (183, 291), (180, 285)])


def oreilles(a, m, L, cotes):
    """L'oreille est plus sombre que la joue, mais garde la couleur de la peau : c'est sa teinte qui la sépare des cheveux."""
    peau, plein = m[..., 0] > 128, a[..., 3] > 200
    chev, sure = (m[..., 1] > 128) & plein, nd.binary_erosion(peau, iterations=3)
    mh, mp = np.median(L[chev], 0), np.median(L[sure], 0)
    ax = (mp - mh)[1:]
    n2 = (ax ** 2).sum()
    S = cv2.GaussianBlur(L.astype(np.float32), (0, 0), 1.1)
    t = ((S[..., 1:] - mh[1:]) * ax).sum(-1) / n2
    travers = np.abs((S[..., 1] - mh[1]) * ax[1] - (S[..., 2] - mh[2]) * ax[0]) / np.sqrt(n2)
    d = nd.distance_transform_edt(~peau)
    seuil = max(.36, np.percentile(t[chev & (d > 40)], 99) + .04)
    q = nd.binary_opening(chev & (t > seuil) & (travers < 9) & (d < 26), np.ones((3, 3)))
    # de côté, à la hauteur des yeux ou juste dessous
    il, ni = nd.label(m[..., 2] > 230, np.ones((3, 3)))
    yeux = [(nd.center_of_mass(il == i), np.sqrt((il == i).sum() / np.pi)) for i in range(1, ni + 1) if (il == i).sum() > 200]
    r = max(y[1] for y in yeux)
    ym, xs = np.mean([y[0][0] for y in yeux]), [y[0][1] for y in yeux]
    mil, ecart = np.mean(xs), (max(xs) - min(xs)) / 2
    Y, X = np.mgrid[:q.shape[0], :q.shape[1]]
    q &= (Y > ym - 1.2 * r) & (Y < ym + 3.2 * r) & (np.abs(X - mil) > ecart + 1.1 * r)
    garde = np.zeros(q.shape, bool)
    for nom, cote in (('g', X < mil), ('d', X > mil)):
        if nom not in cotes:
            continue
        lb, k = nd.label(q & cote, np.ones((3, 3)))
        if not k:
            continue
        # le plus gros morceau, contre la peau (le reste : une créole)
        n = np.bincount(lb.ravel(), minlength=k + 1)
        n[0] = 0
        z = lb == n.argmax()
        if n.max() >= 60 and (z & (d < 3)).any():
            garde |= nd.binary_closing(z | peau, rond(3)) & chev & nd.binary_dilation(z, rond(3))
    return garde


def blancs(m, L):
    """Le blanc de l'œil que le masque avait pris pour de la peau : il devenait brun avec elle, par morceaux."""
    peau, iris = m[..., 0] > 128, m[..., 2] > 230
    q = np.zeros(peau.shape, bool)
    if not iris.any():
        return q
    d = nd.distance_transform_edt(~iris)
    pres, _ = moyenne(L, nd.binary_erosion(peau, iterations=3) & (d > 10), 9)
    vif = np.hypot(L[..., 1], L[..., 2])
    q = (d < 22) & (m[..., 0] > 40) & (vif < np.hypot(pres[..., 1], pres[..., 2]) * .62) & (L[..., 0] > pres[..., 0] - 4) & (L[..., 0] > 62)
    q = nd.binary_closing(q, np.ones((2, 2)))
    oeil = nd.binary_dilation((m[..., 0] <= 40) & (m[..., 1] < 128) & (d < 14))
    lb, k = nd.label(q, np.ones((3, 3)))
    if not k:
        return q
    t = np.asarray(nd.maximum(oeil, lb, np.arange(k + 1)))
    t[0] = 0
    return (t > 0)[lb]


# le vitiligo : une peau claire contre l'œil n'est pas son blanc
VITILIGO = ('f19', 'fi7', 'gi7', 'h19')


LUNETTES = ('f02', 'f08', 'f15', 'f18', 'fa1', 'gf1', 'gf2', 'gf5', 'gi2', 'gm1', 'gm4', 'gm6', 'h04', 'h06', 'h08', 'h16')


def sourcils(a, m, L, gris):
    """Les sourcils, trouvés dans l'image : un trait plein et arqué au-dessus de l'œil, d'une autre couleur que le front. Le
    masque en oubliait un sur deux, ou prenait le haut des lunettes à leur place."""
    plein, chev = a[..., 3] > 200, m[..., 1] > 128
    il, ni = nd.label(m[..., 2] > 230, np.ones((3, 3)))
    yeux = [(nd.center_of_mass(il == i), np.sqrt((il == i).sum() / np.pi)) for i in range(1, ni + 1) if (il == i).sum() > 200]
    trouves = []
    for (cy, cx), r in sorted(yeux, key=lambda y: -y[1])[:2]:
        r = max(r, 20)
        y0, y1, x0, x1 = max(0, int(cy - 3.9 * r)), int(cy - 1.1 * r), int(cx - 2.3 * r), int(cx + 2.3 * r)
        s = (slice(y0, y1), slice(x0, x1))
        P, pe = L[s], (m[..., 0][s] > 128) & ~chev[s]
        # le front, qui varie doucement
        med = np.median(P[pe] if pe.sum() > 50 else P.reshape(-1, 3), 0)
        ok = pe & (np.linalg.norm(P - med, axis=-1) < 14)
        if ok.sum() < 80:
            continue
        n = nd.gaussian_filter(ok.astype(float), r * .45) + 1e-4
        S = np.stack([nd.gaussian_filter(P[..., c] * ok, r * .45) for c in range(3)], -1) / n[..., None]
        S = np.where((n > .02)[..., None], S, med)
        D = np.stack([cv2.GaussianBlur(P[..., c].astype(np.float32), (0, 0), .8) for c in range(3)], -1) - S
        mieux = None
        # des sourcils gris ou blancs : c'est leur manque de couleur qui les sépare de la peau
        for g in ((1.5, 0) if gris else (0,)):
            E = np.maximum(np.sqrt((D ** 2 * [1, 1, .7]).sum(-1)), g * np.hypot(D[..., 1], D[..., 2]))
            for seuil in (11, 14, 18, 23, 29, 36):
                lb, _ = nd.label(nd.binary_opening((E > seuil) & ~chev[s] & plein[s], np.ones((2, 3))))
                for i, b in enumerate(nd.find_objects(lb), 1):
                    z = lb[b] == i
                    (h, w), ar = z.shape, z.sum()
                    if ar < .16 * r * r or not .75 * r <= w <= 3.1 * r or h > 1.4 * r or w < 1.25 * h:
                        continue
                    yc, xc = (c + q.start + o for c, q, o in zip(nd.center_of_mass(z), b, (y0, x0)))
                    if abs(xc - cx) > .95 * r or not 1.35 * r < cy - yc < 3.4 * r:
                        continue
                    if b[0].start <= 0 or b[0].stop >= y1 - y0 or b[1].start <= 0 or b[1].stop >= x1 - x0:
                        continue
                    if ar / (h * w) < .33 or ar / z.any(0).sum() < .14 * r:
                        continue
                    note = ar * (1 if seuil <= 18 else .9)
                    if mieux is None or note > mieux[0] * 1.25:
                        mieux = (note, b, z, E > seuil * .6)
            if mieux:
                break
        if mieux is None:
            continue
        f = np.zeros(E.shape, bool)
        f[mieux[1]] = mieux[2]
        k = rond(4) if gris else np.ones((3, 3))
        f = nd.binary_fill_holes(nd.binary_closing(np.pad(f, 8), k))[8:-8, 8:-8] & ~chev[s]
        if gris:
            # leurs brins clairs, tout autour
            f |= nd.binary_opening(nd.binary_dilation(f, rond(4)) & mieux[3], np.ones((3, 3))) & ~chev[s]
            f = nd.binary_fill_holes(nd.binary_closing(np.pad(f, 4), rond(2)))[4:-4, 4:-4] & ~chev[s]
        entier = np.zeros(plein.shape, bool)
        entier[s] = f
        trouves.append((s, entier, np.sqrt((D ** 2).sum(-1)) < 16))
    return trouves


# des jambes nues : jusqu'où elles descendent, et la vivacité minimale de leur couleur (dessous, ce sont des chaussettes blanches)
JAMBES = dict(fi1=(650, 784, 11), fi2=(660, 768, 17), fi5=(660, 768, 21), fi6=(664, 768, 17), gi1=(722, 800, 16), gi4=(706, 790, 22))


def jambes(a, m, L, pid):
    """La peau des jambes, d'après sa teinte : des chaussettes blanches brunissaient avec elle, et une bordure restait claire."""
    y0, y1, vif = JAMBES[pid]
    Y, X = np.mgrid[:m.shape[0], :m.shape[1]]
    tete = nd.binary_erosion(m[..., 0] > 128, iterations=3) & (Y < 500)
    s = np.median(L[tete], 0)
    teinte = lambda v: np.degrees(np.arctan2(v[..., 2], v[..., 1]))
    D = np.stack([cv2.GaussianBlur(L[..., c].astype(np.float32), (0, 0), 1) for c in range(3)], -1)
    bande = (Y >= y0) & (Y < y1) & (X > 195) & (X < 405) & (a[..., 3] > 60)
    q = bande & (np.abs(teinte(D) - teinte(s)) < 15) & (np.hypot(D[..., 1], D[..., 2]) > vif)
    if pid == 'gi4':
        q &= D[..., 0] < 64  # son short est beige
    q = nd.binary_opening(q, np.ones((3, 3)))
    lb, k = nd.label(q)
    q = (np.bincount(lb.ravel()) > 900)[lb] & q if k else q
    q = nd.binary_closing(np.pad(q, 6), rond(4))[6:-6, 6:-6] & bande
    # leur bord éclairé est presque blanc : une jambe se remplit d'un bord à l'autre
    for y in range(y0, y1):
        lb, k = nd.label(bande[y])
        for i in range(1, k + 1):
            if q[y][lb == i].mean() > .6:
                q[y] |= lb == i
    return q, (m[..., 0] > 0) & (Y >= y0 - 10) & (X > 195) & (X < 405) & ~q


def lisiere(a, m, L):
    """Les mains, les bras, le cou : leur dernier rang de pixels, contre une manche, était resté à l'habit, et faisait un filet
    clair autour d'une main devenue foncée. La lumière change la clarté, pas le mélange de rouge, vert et bleu : chaque pixel
    va donc à celui des deux, la peau ou le tissu d'à côté, dont il a le même mélange."""
    Y = np.arange(m.shape[0])[:, None]
    peau, plein = m[..., 0] > 128, a[..., 3] > 60
    corps = peau & (Y > 330)
    if not corps.any():
        return corps
    C = np.stack([cv2.GaussianBlur(a[..., c].astype(np.float32), (0, 0), .7) for c in range(3)], -1)
    dp = nd.distance_transform_edt(~peau)
    libre = plein & ~peau & (m[..., 1] < 40) & (m[..., 2] < 60) & (Y > 330)
    S, ns = moyenne(C, nd.binary_erosion(corps, iterations=3), 11)
    T, nt = moyenne(C, libre & (dp > 6) & (dp < 30), 8)
    angle = lambda u, v: np.degrees(np.arccos(np.clip((u * v).sum(-1) / np.maximum(np.linalg.norm(u, axis=-1) * np.linalg.norm(v, axis=-1), 1e-3), -1, 1)))
    aS, aT, ST = angle(C, S), angle(C, T), angle(S, T)
    clair = C.sum(-1) / np.maximum(S.sum(-1), 1)
    bon = libre & (ns > 1e-4) & (clair > .3) & (clair < 1.22) & ((nt < 1e-4) | ((ST > 5) & (aS < aT * .7)))
    q = nd.binary_propagation(corps, mask=corps | (bon & (aS < 7.5) & (dp <= 6))) & ~peau
    q = nd.binary_opening(np.pad(q | peau, 4, mode='edge'), rond(3))[4:-4, 4:-4] & q
    return (nd.binary_closing(np.pad(q | peau, 4), rond(2))[4:-4, 4:-4] & libre & (dp <= 7)) | q


def masque(a, m, pid=''):
    """1. la peau et les sourcils."""
    m = m.copy()
    R, G, B = (m[..., i].astype(int) for i in range(3))
    plein = a[..., 3] > 200
    L = lab(a)
    peau, chev, iris = R > 128, G > 128, B > 230
    loin = nd.distance_transform_edt(~iris) if iris.any() else np.full(peau.shape, 999.)
    sure = nd.binary_erosion(peau, iterations=3)
    pres, n = moyenne(L, sure, 9)
    vide = plein & ~peau & ~chev & (B < 10)
    # un anneau à demi coché autour d'un trou : rien d'autre que de la peau à côté
    autre = plein & (chev | (B >= 10) | (vide & (np.abs(L - pres).max(-1) > 14)))
    # (coupé au ras de l'œil : un bout de joue y tenait par un fil, et restait clair comme une larme)
    lb, k = nd.label(vide & (loin > 10), np.ones((3, 3)))
    ajoute = np.zeros(peau.shape, bool)
    for i, s in enumerate(nd.find_objects(lb), 1):
        s = tuple(slice(max(0, q.start - 3), q.stop + 3) for q in s)
        z = lb[s] == i
        if not 2 < z.sum() < 1600:
            continue
        tour = nd.binary_dilation(z, iterations=2) & ~z & plein[s]
        if peau[s][tour].mean() < .6:
            continue
        e = np.sqrt((((L - pres)[s]) ** 2 * [1, 1, .8]).sum(-1))
        ajoute[s] |= z & (e < 14.5) & (loin[s] > 9) & (n[s] > .02)
    ajoute = nd.binary_opening(ajoute, np.ones((2, 2))) | (ajoute & nd.binary_erosion(peau | ajoute, iterations=1))
    # un bout de peau rangé dans les cheveux (le lobe d'une oreille qui dépasse d'une mèche)
    hc, _ = moyenne(L, nd.binary_erosion(chev & plein, iterations=4), 12)
    if chev.any() and peau.any():
        mh, mp = np.median(L[chev & plein], 0), np.median(L[sure], 0) if sure.any() else np.median(L[peau], 0)
        if np.linalg.norm(mh - mp) > 30:
            ax = pres - hc
            t = ((L - hc) * ax).sum(-1) / np.maximum((ax ** 2).sum(-1), 1)
            travers = np.linalg.norm(L - hc - t[..., None] * ax, axis=-1)
            q = chev & plein & (t > .62) & (travers < 14) & nd.binary_dilation(peau, iterations=12) & (n > .001)
            q = nd.binary_closing(q, np.ones((3, 3))) & chev & plein
            lb2, k2 = nd.label(q, np.ones((3, 3)))
            t2 = np.bincount(lb2.ravel())
            t2[0] = 0
            ep = nd.distance_transform_edt(np.pad(q, 1))[1:-1, 1:-1]
            gros = nd.maximum(ep, lb2, np.arange(k2 + 1)) if k2 else np.zeros(1)
            ajoute |= ((t2 >= 18) & (np.asarray(gros) >= 2))[lb2]
    if pid in OREILLES:
        ajoute |= oreilles(a, m, L, OREILLES[pid])
    if pid in LOBES:
        z = np.zeros(peau.shape, np.uint8)
        cv2.fillPoly(z, [np.array(LOBES[pid])], 1)
        ajoute |= (z > 0) & chev & plein
    # les sourcils oubliés : sombres, au-dessus d'un œil
    sour = np.zeros(peau.shape, bool)
    il, ni = nd.label(iris, np.ones((3, 3)))
    yeux = [(nd.center_of_mass(il == i), (il == i).sum()) for i in range(1, ni + 1)]
    yeux = [(c, np.sqrt(s / np.pi)) for c, s in yeux if s > 200]
    for i, s in enumerate(nd.find_objects(lb), 1):
        z = lb[s] == i
        ar = z.sum()
        if not 30 < ar < 1000:
            continue
        cy, cx = nd.center_of_mass(z)
        cy, cx = cy + s[0].start, cx + s[1].start
        d = np.median((L - pres)[s][z], 0)[0]
        haut, large = z.shape
        if d < -11 and large > haut * 1.15 and any(1.15 * r < y0 - cy < 3.4 * r and abs(x0 - cx) < 1.5 * r for (y0, x0), r in yeux) and (B[s][z] < 10).all():
            tour = nd.binary_dilation(np.pad(z, 2), iterations=2)[2:-2, 2:-2] & ~z
            if peau[s][tour].mean() > .55:
                sour[s] |= z
    sour &= ~ajoute
    m[ajoute] = (255, 0, 0)
    m[sour] = (0, 0, 85)
    # plus d'entre-deux au milieu de la peau
    demi = (m[..., 0] > 0) & (m[..., 0] < 255) & ~nd.binary_dilation(plein & (m[..., 0] < 128) & ((m[..., 1] > 40) | (m[..., 2] >= 10) | (autre & ~ajoute)), iterations=2) & plein
    m[demi] = (255, 0, 0)
    if pid not in VITILIGO:
        m[blancs(m, L)] = 0
    for s, q, front in sourcils(a, m, L, pid[:2] in ('gm', 'gf')):
        if pid == 'gm1':
            # blancs sur une peau très claire : leur contour, relevé à la main
            z = np.zeros(q.shape, np.uint8)
            for c in ([(252, 126), (240, 123), (220, 125), (202, 134), (190, 149), (196, 155), (210, 152), (228, 146), (244, 145), (252, 139)],
                      [(340, 126), (352, 123), (372, 125), (392, 134), (404, 148), (398, 154), (384, 150), (366, 144), (350, 144), (340, 138)]):
                cv2.fillPoly(z, [np.array(c)], 1)
            q = nd.binary_dilation(z > 0, rond(2))
        # l'ancien tracé redevient du front, une monture de lunettes ou le bout d'une mèche
        vieux = (m[..., 2][s] >= 60) & (m[..., 2][s] < 110) & ~q[s]
        m[s][vieux & front] = (255, 0, 0)
        reste = vieux & ~front
        if pid in LUNETTES or not chev.any():
            m[s][reste] = 0
        else:
            mh, mp = np.median(L[chev & plein], 0), np.median(L[sure], 0)
            meche = np.linalg.norm(L[s] - mh, axis=-1) < np.linalg.norm(L[s] - mp, axis=-1) * .8
            m[s][reste & meche] = (0, 255, 0)
            m[s][reste & ~meche] = (255, 0, 0)
        m[q] = (0, 0, 85)
    m[lisiere(a, m, L)] = (255, 0, 0)
    if pid == 'h11':
        # ses avant-bras, sous les manches retroussées
        Y, X = np.mgrid[:m.shape[0], :m.shape[1]]
        teinte, vif = np.degrees(np.arctan2(L[..., 2], L[..., 1])), np.hypot(L[..., 1], L[..., 2])
        bras = plein & (Y > 500) & (Y < 600) & ((X < 215) | (X > 385)) & (teinte > 45) & (teinte < 80) & (vif > 22)
        m[nd.binary_closing(nd.binary_opening(bras, rond(2)), rond(3)) & plein & (m[..., 0] < 128)] = (255, 0, 0)
    demi = (m[..., 0] > 0) & (m[..., 0] < 255) & plein & ~nd.binary_dilation(plein & (m[..., 0] == 0), iterations=1)
    m[demi] = (255, 0, 0)
    if pid in JAMBES:
        q, faux = jambes(a, m, L, pid)
        m[faux] = 0
        m[q] = (255, 0, 0)
    if pid == 'gf6':
        # le haut de son turban passait pour de la peau : il pâlissait avec elle
        lb3, k3 = nd.label(m[..., 0] > 40)
        for i, z in enumerate(nd.find_objects(lb3), 1):
            if z[0].stop < 230 and (lb3[z] == i).sum() > 1500:
                m[z][lb3[z] == i] = 0
    if pid in ('gf4', 'f04'):
        # le bonnet noir sous le voile reste noir
        m[plein & (m[..., 0] < 40) & (m[..., 1] < 40) & (m[..., 2] < 5) & (L[..., 0] < 30) & (np.arange(m.shape[0])[:, None] < 170)] = (0, 0, 6)
    if pid == 'h10':
        # ses tempes en dégradé, à personne : aux cheveux ou à la peau, selon leur couleur
        X, Y = np.arange(m.shape[1])[None], np.arange(m.shape[0])[:, None]
        zone = plein & (Y > 110) & (Y < 215) & ((X < 175) | (X > 425)) & (m[..., 1] < 128) & (m[..., 2] < 5)
        clair = cv2.GaussianBlur(L[..., 0].astype(np.float32), (0, 0), 2)
        vrai = nd.binary_dilation(m[..., 1] > 128, iterations=30)
        m[zone & vrai & (clair < 36)] = (0, 255, 0)
        m[zone & vrai & (clair >= 36)] = (255, 0, 0)
    return m, ajoute, sour


def cheveux(a, m):
    """2. les trous et le filet clair."""
    a, m = a.copy(), m.copy()
    al = a[..., 3]
    ch = m[..., 1] > 128
    lb, k = nd.label(al < 200)
    dehors = set(np.unique(np.r_[lb[0], lb[-1], lb[:, 0], lb[:, -1]]))
    trous = np.zeros(al.shape, bool)
    for i, s in enumerate(nd.find_objects(lb), 1):
        if i in dehors:
            continue
        s = tuple(slice(max(0, q.start - 3), q.stop + 3) for q in s)
        z = lb[s] == i
        tour = nd.binary_dilation(z, iterations=2) & ~z
        if z.sum() <= 145 and ch[s][tour].mean() > .8 or z.sum() <= 12 and al[s][tour].min() > 150:
            trous[s] |= z
    # une fente étroite au bord des mèches
    plein = (al > 128) | trous
    fente = nd.binary_closing(np.pad(plein, 6), rond(2))[6:-6, 6:-6] & ~plein & nd.binary_dilation(ch, iterations=2) & (nd.uniform_filter(ch.astype(float), 9) > .5)
    trous |= fente
    zone = nd.binary_dilation(trous, rond(3)) & (ch | trous | (al < 200)) & (plein | trous)
    if zone.any():
        rgb = cv2.inpaint(a[..., :3].astype(np.uint8), zone.astype(np.uint8), 4, cv2.INPAINT_TELEA)
        a[zone, :3] = rgb[zone]
        a[trous, 3] = 255
        a[zone & (al < 255), 3] = 255
        m[trous & nd.binary_dilation(ch, iterations=4)] = (0, 255, 0)
    # le filet clair : plus clair que les mèches juste derrière lui
    al = a[..., 3]
    ch = (m[..., 1] > 128) & (al > 8)
    prof = nd.distance_transform_edt(al > 128)
    L = lab(a)
    fond = ch & (prof > 4) & (al > 250)
    pres, n = moyenne(L, fond, 5)
    e = L[..., 0] - pres[..., 0]
    bord = ch & (prof < 3.6) & (n > .01) & ((e > 4) | (prof < 1.5))
    f = np.clip((3.8 - prof) / 1.6, 0, 1) * np.clip((e - 2) / 5, 0, 1) * bord
    f = np.maximum(f, .6 * bord * (prof < 1.5) * (e > 0))
    rgb, _ = moyenne(a[..., :3].astype(np.float64), fond, 4)
    a[..., :3] = a[..., :3] + (rgb - a[..., :3]) * f[..., None]
    return a, m, trous, f


def chaussures(a, m):
    """3. le fond blanc autour des chaussures."""
    a = a.copy()
    al = a[..., 3]
    B = m[..., 2]
    sou = B == 38
    if (sou.sum(1) > 20).sum() < 8:
        return a, np.zeros(al.shape, bool)
    y0 = np.where(sou.sum(1) > 20)[0].min()
    mn = a[..., :3].min(-1)
    clair = (mn[nd.binary_erosion(sou & (al > 200), iterations=6)] > 200).mean() > .12
    S = al > 128
    libre = ~np.isin(B, (20, 30)) & (m[..., 0] < 128) & (m[..., 1] < 128)
    zone = np.zeros(al.shape, bool)
    zone[max(0, y0 - 40):] = True
    zone &= libre
    T = S.copy()
    if not clair:
        # une chaussure foncée : le fond resté autour est clair et gris
        gris = a[..., :3].max(-1) - mn
        passe = zone & S & (mn >= 118) & (gris < 26)
        vu = nd.binary_propagation(nd.binary_dilation(~S) & passe, mask=passe) & (nd.distance_transform_edt(S) < 16)
        T &= ~vu
    # du blanc pur accroché aux jambes (entre celles de gf4, un grand morceau) : il n'est ni à la peau ni à un bas coloré
    jambes = np.isin(B, (20, 30)) & (al > 200)
    dessous = np.ones(al.shape, bool)
    dessous[:int(.6 * al.shape[0])] = False
    if jambes.any() and np.percentile(mn[jambes & dessous], 80) < 225:
        pur = (jambes | libre) & dessous & S & (mn >= 236) & (B != 38)
        vu = nd.binary_propagation(nd.binary_dilation(~S, iterations=2) & pur, mask=pur)
        vu = nd.binary_dilation(vu, iterations=2) & (mn > 205) & dessous & (B != 38)
        T &= ~vu
        zone |= nd.binary_dilation(vu, iterations=2) & dessous & (m[..., 0] < 128)
        libre |= zone
    # le pont entre les deux chaussures : l'écart juste au-dessus continue jusqu'au sol
    bas = np.where(T.any(1))[0].max()
    xs = np.where(sou.any(0))[0]
    mil = (xs.min() + xs.max()) // 2
    ecart = []
    for y in range(y0, bas + 1):
        v = ~T[y, mil - 45:mil + 46]
        lb, k = nd.label(v)
        if not k:
            ecart.append(None)
            continue
        c = [np.where(lb == q)[0] for q in range(1, k + 1)]
        c = min(c, key=lambda q: abs(q.mean() - 45))
        ecart.append((mil - 45 + c[0], mil - 45 + c[-1]) if len(c) >= 3 and abs(c.mean() - 45) < 22 else None)
    coupe = np.zeros(al.shape, bool)
    ouvert = [q for q, e in enumerate(ecart) if e]
    if len(ouvert) > 14:
        # la dernière ligne ouverte avant que le pont ne ferme tout (un pont laisse parfois un jour dessous)
        ferme = next((q for q in range(ouvert[6], len(ecart)) if ecart[q] is None), None)
        if ferme and ferme > 14:
            ref = [ecart[q] for q in range(max(0, ferme - 20), max(1, ferme - 9)) if ecart[q]]
            if ref:
                g, d = np.median([e[0] for e in ref]), np.median([e[1] for e in ref])
                g, d = (g, d) if d - g >= 5 else ((g + d) / 2 - 2.5, (g + d) / 2 + 2.5)
                for q in range(max(0, ferme - 12), len(ecart)):
                    # (les semelles s'arrondissent un peu en bas)
                    o = 5 * np.clip((q - len(ecart) + 9) / 9, 0, 1) ** 2
                    coupe[y0 + q, int(round(g - o)):int(round(d + o)) + 1] = True
                coupe &= zone
                T &= ~coupe
    T2 = nd.binary_opening(np.pad(T, 8), rond(4))[8:-8, 8:-8] | (T & ~zone)
    T2 = nd.binary_closing(np.pad(T2, 12), rond(4))[12:-12, 12:-12] & (T | (nd.binary_closing(np.pad(T, 12), rond(3))[12:-12, 12:-12] & S))
    T2 &= ~coupe
    lb, k = nd.label(T2)
    if k > 1:
        t = np.bincount(lb.ravel())
        T2 &= (t >= 60)[lb]
    # le contour repassé, sans dents
    x = np.pad(T2.astype(np.float64), 4, mode='edge')
    lisse = nd.gaussian_filter(x, 2.3)[4:-4, 4:-4]
    neuf = np.clip((lisse - .5) * 4.2 + .5, 0, 1) * 255
    contour = nd.binary_dilation(T2, iterations=3)
    dz = zone & (nd.distance_transform_edt(zone) > 1.5)
    na = np.where(dz, np.where(contour, neuf, 0), np.where(T2 | ~zone, al, 0))
    # là où le contour repassé dépasse l'ancien, la couleur de la chaussure juste à côté
    manque = dz & (na > al)
    if manque.any():
        rgb, _ = moyenne(a[..., :3].astype(np.float64), sou & T2 & (al > 245) & (nd.distance_transform_edt(T2) > 2), 2.5)
        t = (np.clip((na - al) / 255, 0, 1) * manque)[..., None]
        a[..., :3] = a[..., :3] * (1 - t) + rgb * t
    ote = al.astype(int) - na > 60
    a[..., 3] = na
    return a, ote


def faire(n):
    a0 = np.array(Image.open(ART / f'{n}.webp').convert('RGBA'))
    m0 = np.array(Image.open(ART / f'{n}-m.webp').convert('RGB'))
    m, peau, sour = masque(a0, m0, n)
    a, m, trous, filet = cheveux(a0.astype(np.float32), m)
    a, ote = chaussures(a, m)
    if n == 'f03':
        # un éclat du fond blanc, collé à sa basket gauche
        z = np.zeros(m.shape[:2], np.uint8)
        cv2.fillPoly(z, [np.array([(204, 800), (220, 801), (220, 805), (217, 813), (214, 821), (211, 828), (204, 828)])], 255, cv2.LINE_AA)
        a[..., 3] *= 1 - z / 255
    a = np.clip(a, 0, 255).round().astype(np.uint8)
    return a0, a, m, trous, dict(peau=int(peau.sum()), sourcils=int(sour.sum()), trous=int(trous.sum()), filet=int((filet > .3).sum()), chaussures=int(ote.sum()))


def calques(n, a0, a, m, trous):
    """Les mêmes corrections dans les quatre calques (tête, haut, bas, chaussures et cheveux de derrière)."""
    c = np.array(Image.open(ART / f'{n}-c.webp').convert('RGBA')).astype(np.float32)
    H, W = a.shape[:2]
    da = a[..., 3].astype(np.float32) - a0[..., 3]
    dc = np.abs(a[..., :3].astype(np.float32) - a0[..., :3]).max(-1) > 2
    vivant = (np.abs(da) > 2) | dc
    for k in range(4):
        x0, ya = (k % 2) * W, 0 if k < 2 else ATLAS_Y
        y1 = min(H, ATLAS_Y) if k < 2 else H
        y0 = 0 if k < 2 else H - ATLAS_Y
        l = c[ya:ya + y1 - y0, x0:x0 + W]
        v, n1, o1 = vivant[y0:y1], a[y0:y1].astype(np.float32), a0[y0:y1].astype(np.float32)
        # seulement ce que ce calque montrait déjà tel quel (ailleurs, il cache quelque chose sous un autre)
        meme = (np.abs(l[..., :3] - o1[..., :3]).max(-1) < 26) & (l[..., 3] > 0)
        z = v & (meme | (l[..., 3] < 8) & (n1[..., 3] > o1[..., 3]) & nd.binary_dilation(l[..., 3] > 128, iterations=4))
        if k == 0:
            z |= trous[y0:y1] & nd.binary_dilation(l[..., 3] > 128, iterations=6)
        elif k in (1, 2):
            z &= n1[..., 3] < o1[..., 3]
        f = np.where(o1[..., 3] > 8, n1[..., 3] / np.maximum(o1[..., 3], 1), 1)
        plus = n1[..., 3] > l[..., 3]
        l[..., 3] = np.where(z, np.where(plus & (n1[..., 3] >= o1[..., 3]), n1[..., 3], l[..., 3] * np.minimum(f, 1)), l[..., 3])
        l[..., :3] = np.where(z[..., None], n1[..., :3], l[..., :3])
    return np.clip(c, 0, 255).round().astype(np.uint8)


if __name__ == '__main__':
    ecrire = '--ecrire' in sys.argv
    ids = [x for x in sys.argv[1:] if not x.startswith('--')] or sorted(f.stem for f in ART.glob('*.webp') if '-' not in f.stem)
    out = Path('/tmp/t/prop')
    out.mkdir(parents=True, exist_ok=True)
    for n in ids:
        a0, a, m, trous, s = faire(n)
        c = calques(n, a0, a, m, trous)
        print(n, s, flush=True)
        if not ecrire:
            Image.fromarray(a).save(out / f'{n}.png')
            Image.fromarray(m).save(out / f'{n}-m.png')
            Image.fromarray(c).save(out / f'{n}-c.png')
            continue
        o = dict(quality=93, method=6, alpha_quality=100, exact=True)
        Image.fromarray(a).save(ART / f'{n}.webp', **o)
        Image.fromarray(c).save(ART / f'{n}-c.webp', **o)
        Image.fromarray(m).save(ART / f'{n}-m.webp', lossless=True, method=6)
        Image.fromarray(a).resize((300, 440), Image.LANCZOS).save(ART.parent / f'{n}.webp', **o)
