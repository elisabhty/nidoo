"""Le détourage des animaux filmés sur fond vert (Elisa, 22 déc. 2026 : « les animations des animaux quand ça bouge et le
détourage… on a beaucoup de défauts »).

L'ancien (clip_panda.detourer) jugeait chaque pixel à sa distance au vert : liseré clair tout autour, reflets verts sur
les oreilles, trous dans les ailes et dans le noir du panda. Ici, on raisonne en mélange : au bord, un pixel est un peu
d'animal et un peu de fond (C = a·F + (1 − a)·B).
  - B, le fond, est relu autour de chaque pixel (la vidéo le fonce par endroits, et y pose une ombre) ;
  - F, la fourrure, est celle qu'on trouve juste à l'intérieur, là où il n'y a plus de fond du tout ;
  - a, la part d'animal, vient de l'excès de vert : tout le fond en a, aucun animal n'en a.
Le bord prend donc la couleur de la fourrure d'à côté : ni vert, ni blanc. Le dedans est toujours plein.
"""

import cv2
import numpy as np

BANDE = 5  # px : l'épaisseur du bord dont la couleur est reprise de l'intérieur


def exces(c):
    """Ce que le vert a de plus que le plus fort des deux autres."""
    return c[..., 1] - np.maximum(c[..., 0], c[..., 2])


def moyenne_locale(c, m, rayon):
    """La couleur moyenne de ce qui est dans le masque, autour de chaque pixel."""
    k = (2 * rayon + 1, 2 * rayon + 1)
    p = cv2.blur(m, k)
    s = cv2.blur(c * m[..., None], k)
    return s, p


def fond_local(f, sur):
    """Le vert du fond en chaque point, relu sur le fond sûr le plus proche (à un quart de taille : il est lisse)."""
    h, w = sur.shape
    q = (max(1, w // 4), max(1, h // 4))
    c = cv2.resize(f, q, interpolation=cv2.INTER_AREA)
    m = cv2.erode(cv2.resize(sur.astype(np.float32), q, interpolation=cv2.INTER_AREA), np.ones((3, 3)))
    m = (m > 0.99).astype(np.float32)
    tout = np.median(f[sur], axis=0) if sur.any() else np.array([10, 140, 60], np.float32)
    s, p = moyenne_locale(c, m, 5)
    s2, p2 = moyenne_locale(c, m, 24)
    large = (s2 + tout * 0.02) / (p2 + 0.02)[..., None]
    pres = (s + large * 0.05) / (p + 0.05)[..., None]
    return cv2.resize(pres.astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)


def plus_proche(c, m):
    """En chaque point, la couleur du pixel le plus proche dans le masque, et sa distance."""
    d, etiq = cv2.distanceTransformWithLabels((~m).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(m)
    table = np.zeros((etiq.max() + 1, 3), np.float32)
    table[etiq[ys, xs]] = c[ys, xs]
    return table[etiq], d


def detourer(rgb, garde_liseré=0.2, metal=False):
    """Les couleurs (étendues sous le transparent) et la part d'animal (0 à 1) d'une image sur fond vert. `metal` : il
    tient un objet en métal, qui reflète le fond ('petit' : un appareil photo ; True : une casserole, bombée)."""
    f = rgb.astype(np.float32)
    e = exces(f)
    part = e / np.maximum(f[..., 1], 1)
    sur_fond = (part > 0.36) & (e > 18)
    b = fond_local(f, sur_fond)
    eb = np.maximum(exces(b), 14)
    a = np.clip(1 - e / eb, 0, 1)
    # l'ombre au sol et les traînées du fond : plus sombres, mais aussi vertes que lui, à proportion
    a[sur_fond] = np.minimum(a[sur_fond], np.clip(1 - part[sur_fond] / np.maximum(exces(b) / np.maximum(b[..., 1], 1), 0.3)[sur_fond], 0, 1))

    flash = False
    if metal == 'petit' and (cv2.erode((f.min(-1) > 236).astype(np.uint8), np.ones((9, 9), np.uint8))).any():
        metal, flash = False, True  # le flash : son halo à demi vert ressemble à du métal
    if metal:
        # gris une fois son vert retiré, et nettement moins vert que le fond : du métal, plein, et remis au gris
        pn = part / np.maximum(exces(b) / np.maximum(b[..., 1], 1), 0.3)
        gris = (pn > 0.02) & (pn < 0.66) & (np.abs(f[..., 0] - f[..., 2]) < 30) & (f[..., 1] > 50)
        gris = cv2.morphologyEx(gris.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        n, etiq, st, _ = cv2.connectedComponentsWithStats(gris, connectivity=8)
        gros = st[:, 4] > 420
        gros[0] = False
        # avec ce qui en est tout près et reflète plus fort encore, dans la même forme ronde (le bas d'une casserole)
        objet = cv2.morphologyEx(np.pad((gros[etiq] | ((e < 6) & (np.abs(f[..., 0] - f[..., 2]) < 26) & (f[..., 1] > 60) & (f[..., 1] < 215))).astype(np.uint8), 60), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        objet = cv2.morphologyEx(objet, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (51, 51)))[60:-60, 60:-60] > 0
        lu = f @ np.array([0.3, 0.59, 0.11], np.float32)
        # l'éclat d'une étoile qui brille a, lui aussi, un halo à demi vert : ce n'est pas du métal
        n, et2, s2, _ = cv2.connectedComponentsWithStats((lu > 222).astype(np.uint8), connectivity=8)
        halo = np.zeros(a.shape, bool)
        fond_pres = cv2.blur((pn > 0.6).astype(np.float32), (51, 51))
        for i in range(1, n):
            if 4 < s2[i, 4] < 400:
                y, x = int(s2[i, 1] + s2[i, 3] / 2), int(s2[i, 0] + s2[i, 2] / 2)
                if fond_pres[y, x] > 0.3:
                    rond = np.zeros(a.shape, np.uint8)
                    cv2.circle(rond, (x, y), 46, 1, -1)
                    halo |= rond > 0
        # une casserole est bombée : ce qui la complète est dans l'enveloppe de son corps (sans ses poignées)
        objet &= ~halo
        corps = np.zeros(a.shape, np.uint8) if metal == 'petit' else cv2.morphologyEx(objet.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)))
        bouts = ((st[:, 4] > 24)[etiq] & (etiq > 0) & ~halo).astype(np.uint8)
        dedans_env = np.zeros(a.shape, bool)
        coque = np.zeros(a.shape, bool)
        for ctr in cv2.findContours(corps, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
            if cv2.contourArea(ctr) > 2400:
                enveloppe = np.zeros_like(corps)
                cv2.fillConvexPoly(enveloppe, cv2.convexHull(ctr), 1)
                pres = cv2.dilate(enveloppe, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (141, 41))) & bouts
                yc = int(ctr[:, 0, 1].mean())
                pres[: yc + 12] = 0
                ys, xs = np.nonzero(pres | enveloppe)
                cv2.fillConvexPoly(enveloppe, cv2.convexHull(np.stack([xs, ys], 1).astype(np.int32)), 1)
                dedans_env |= enveloppe > 0
                if lu[(enveloppe > 0) & (corps > 0)].mean() < 175:  # du métal (pas la toque blanche) : plein, même là où
                    coque |= cv2.erode(enveloppe, np.ones((7, 7), np.uint8)) > 0  # il est aussi vert que le fond
        objet |= dedans_env
        gris = (gros[etiq] & (~halo | dedans_env)) | (objet & (cv2.blur(pn, (3, 3)) < 0.9) & (pn > 0.05) & (np.abs(f[..., 0] - f[..., 2]) < 44))
        gris = cv2.morphologyEx(np.pad(gris.astype(np.uint8), 8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))[8:-8, 8:-8] > 0
        n, etiq, st, _ = cv2.connectedComponentsWithStats(gris.astype(np.uint8), connectivity=8)
        gros = st[:, 4] > 420
        gros[0] = False
        gris = gros[etiq]
        vif = coque & (pn > 0.3) & (f[..., 0] < 110)
        gris |= vif
        f = np.where(vif[..., None], lu[..., None] * np.array([0.98, 1, 1.03], np.float32), f)
        a = np.where(gris, 1, a).astype(np.float32)
        f[..., 1] = np.where(gris, np.minimum(f[..., 1], (f[..., 0] + f[..., 2]) / 2 + 2), f[..., 1])
        rgb = np.clip(f, 0, 255).astype(np.uint8)
        e = np.where(gris, 0, e)
        part = np.where(gris, 0, part)

    # le dedans : tout ce qui n'a pas de vert. Un reflet vert entouré par l'animal en fait partie (un vrai jour entre
    # une aile et le corps est, lui, aussi vert que le fond)
    plein = a > 0.6
    n, etiq, st, _ = cv2.connectedComponentsWithStats((~plein).astype(np.uint8), connectivity=4)
    if n > 1:
        vert_max = np.zeros(n, np.float32)
        part_n = np.clip(part / np.maximum(exces(b) / np.maximum(b[..., 1], 1), 0.3), 0, 2)
        np.maximum.at(vert_max, etiq.ravel(), cv2.blur(part_n, (3, 3)).ravel())
        h, w = a.shape
        touche = (st[:, 0] == 0) | (st[:, 1] == 0) | (st[:, 0] + st[:, 2] >= w) | (st[:, 1] + st[:, 3] >= h)
        bouche = ~touche & (vert_max < 0.5)
        bouche[0] = False
        trous = bouche[etiq] & ~plein
        a[trous] = 1
        plein |= trous
    # un seul animal : ce qui flotte loin de lui (une poussière, un bout de traînée) part
    n, etiq, st, _ = cv2.connectedComponentsWithStats(plein.astype(np.uint8), connectivity=8)
    if n > 1:
        gros = 1 + int(np.argmax(st[1:, 4]))
        corps = cv2.dilate((etiq == gros).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
        a = a * corps
        plein &= corps > 0

    # la couleur : au bord, celle de la fourrure juste à l'intérieur
    dedans = cv2.distanceTransform((a > 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    coeur = (dedans > BANDE) & (a > 0.97)
    if coeur.sum() < 50:
        return f, a
    # (médiane : un creux sombre entre deux touffes n'y compte pas)
    lisse = cv2.medianBlur(rgb, 15).astype(np.float32)
    lisse[..., 1] = np.minimum(lisse[..., 1], np.maximum(lisse[..., 0], lisse[..., 2]) + 2)
    ref, dist = plus_proche(lisse, coeur)
    ref = cv2.blur(ref, (5, 5))
    # la part d'animal, revue avec la vraie couleur de la fourrure (l'orange et le crème ont un vert en moins)
    ef = np.minimum(exces(ref), 4)
    a2 = np.clip((eb - e) / np.maximum(eb - ef, 10), 0, 1)
    bord = (dedans <= BANDE) & (a > 0)
    a = np.where(bord & ~(plein & (dedans > 3)), np.minimum(a, a2 * 1.04), a)
    # entre les pointes d'une fourrure claire, le fond paraît gris foncé (la vidéo garde moins bien la couleur que la
    # lumière) : l'excès de vert ne le voit plus, la distance entre la fourrure et le fond, si. Un trait franchement
    # plus sombre que le fond (une truffe de profil, une griffe) est à lui, et reste
    lum3 = np.array([0.3, 0.59, 0.11], np.float32)
    v = ref - b
    ap = np.clip(((f - b) * v).sum(-1) / np.maximum((v * v).sum(-1), 1), 0, 1)
    lb, lf, l0 = b @ lum3, ref @ lum3, f @ lum3
    poids = np.clip((lf - lb - 15) / 30, 0, 1) * np.clip((l0 - lb + 38) / 16, 0, 1) * np.clip((7.5 - dedans) / 2, 0, 1) * (dist < 30)
    a = np.where(a > 0, a + (np.minimum(a, np.clip(ap * 1.2, 0, 1)) - a) * poids, a)
    # démêler, puis ramener ce qui est plus clair que la fourrure (le liseré) vers elle
    am = np.maximum(a, 0.35)[..., None]
    c = np.clip((f - (1 - am) * b) / am, 0, 255)
    c = np.where((a > 0.985)[..., None], f, c)
    lc = c @ np.array([0.3, 0.59, 0.11], np.float32)
    lr = ref @ np.array([0.3, 0.59, 0.11], np.float32)
    # une partie fine (une griffe, une plume, une moustache) n'a pas de « dedans » : loin de lui, elle garde sa couleur
    proche = np.clip((BANDE + 7 - dist) / 4, 0, 1)
    pres_du_bord = np.clip((BANDE + 0.5 - dedans) / 2.5, 0, 1)
    clair = np.clip((lc - lr - 4) / 18, 0, 1)
    # plus sombre que la fourrure, tout au bord : le vert du fond resté dans un creux, pas une ombre à elle
    moyen = np.clip((l0 - lb + 10) / 14, 0, 1) * np.clip((6 - dedans) / 1.5, 0, 1)
    sombre = np.clip((lr - lc - 6) / 14, 0, 1) * np.maximum(np.clip((3 - dedans) / 1.5, 0, 1) * np.clip((l0 - lb + 45) / 20, 0, 1), moyen)
    verdi = np.clip((e - ef - 5) / 12, 0, 1)
    creux = np.clip((lr - lc - 18) / 16, 0, 1) * np.clip((l0 - lb + 10) / 14, 0, 1) * np.clip((9.5 - dedans) / 2, 0, 1) * np.clip((lf - 150) / 20, 0, 1)
    sombre = np.maximum(sombre, creux)
    peu_sur = np.maximum(np.clip((0.985 - a) / 0.09, 0, 1), verdi)
    # les touffes d'une queue s'éloignent du dedans : leurs pointes, mêlées de fond, prennent sa couleur jusqu'à 26 px
    touffe = np.clip((26 - dist) / 6, 0, 1)
    k = np.maximum(clair * (1 - garde_liseré) * proche, peu_sur * touffe) * pres_du_bord
    k = np.maximum(k, sombre * touffe)
    c = c + (ref - c) * k[..., None]
    # un point presque noir au bord d'une fourrure claire (un creux entre deux touffes, pas une griffe : trop petit) :
    # il prend la couleur de la fourrure
    noir = ((l0 < lb - 8) & (dedans < 8) & (a > 0) & (lf > 165)).astype(np.uint8)
    n, etiq, st, _ = cv2.connectedComponentsWithStats(noir, connectivity=8)
    if n > 1:
        petit = st[:, 4] < 70
        petit[0] = False
        voile = cv2.GaussianBlur(cv2.dilate(petit[etiq].astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1)
        c = c + (ref - c) * (voile * (dist < 34))[..., None]
    # plus un reste de vert : jamais au-dessus du plus fort du rouge et du bleu
    c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]))
    # … et, tout au bord, jamais plus vert que la fourrure d'à côté (un creux y restait couleur olive)
    vr = np.maximum(ref[..., 1] - (ref[..., 0] + ref[..., 2]) / 2, 0) + 3
    c[..., 1] = np.where(dedans < 6, np.minimum(c[..., 1], (c[..., 0] + c[..., 2]) / 2 + vr), c[..., 1])
    if flash:  # l'éclat autour de lui : de la lumière blanche, pas du gris
        loin_de_lui = np.clip((dist - 9) / 6, 0, 1) * np.clip((0.98 - a) / 0.1, 0, 1)
        c = c + (255 - c) * loin_de_lui[..., None]
        a = a * (1 - 0.35 * loin_de_lui)
    # le bord, un demi-pixel plus près et lissé : ni frange à moitié transparente, ni escalier
    a = cv2.GaussianBlur(a.astype(np.float32), (0, 0), 0.9)
    a = np.clip((a - 0.36) / 0.5, 0, 1)
    # sous le transparent, la couleur du bord continue (l'encodage et l'agrandissement n'y mêlent rien d'autre)
    vu = a > 0.6
    if vu.any():
        loin, _ = plus_proche(c, vu)
        loin = cv2.blur(loin, (7, 7))
        c = np.where((a > 0.35)[..., None], c, loin)
    return c, a


def sans_ombre_au_sol(a, sol, haut=46, epais=11):
    """Au ras du sol, ce qui est mince et couché (un reste d'ombre sous les pattes) part ; les pattes, épaisses, restent."""
    ys = np.nonzero(a.max(axis=1) > 0.5)[0]
    if not len(ys) or ys[-1] < sol - 24:
        return a
    h = a.shape[0]
    y0 = max(0, ys[-1] - haut)
    bas = a[y0:].astype(np.float32)
    ouvert = cv2.morphologyEx(np.pad(bas, ((0, epais), (0, 0))), cv2.MORPH_OPEN, np.ones((epais, 1), np.uint8))[: h - y0]
    ouvert = cv2.morphologyEx(ouvert, cv2.MORPH_OPEN, np.ones((1, 7), np.uint8))
    ouvert = np.minimum(bas, cv2.GaussianBlur(cv2.dilate(ouvert, np.ones((3, 3), np.uint8)), (0, 0), 0.7))
    r = np.clip((np.arange(h - y0) - 6) / 10, 0, 1)[:, None]
    sortie = a.copy()
    sortie[y0:] = bas * (1 - r) + ouvert * r
    return sortie
