"""Vitiligo (les figurines `v: true`) : les taches claires de la peau sont de la peau. L'anatomie les prend pour un
habit ou pour « autre » (sur les mains, le cou, les bras) ; on part de la peau trouvée et on gagne, de proche en proche,
les pixels voisins dont la couleur est celle d'un ton de cette peau (brun, tache claire lue sur le visage).
  python3 vitiligo_peau.py      # une seule fois, juste après anatomie.py (sur l'anatomie brute), avant
                                # masques_ecrire.py --ecrire et tenues_ecrire.py
Les jambes nues d'une figurine en robe (`ROBES`) deviennent de la peau, et sa robe se partage aux hanches."""
import sys
import numpy as np
from scipy import ndimage
from commun import *
import anatomie as an
yy, xx = np.mgrid[0:H, 0:W]

def tons(Lp, k=5, it=20):
    rng = np.random.default_rng(0)
    c = Lp[rng.choice(len(Lp), k, replace=False)]
    for _ in range(it):
        d = ((Lp[:, None] - c[None]) ** 2).sum(-1)
        g = d.argmin(1)
        c = np.array([Lp[g == i].mean(0) if (g == i).any() else c[i] for i in range(k)])
    return c

def corrige(pid, seuil=7.0, portee=14, jambes_nues=False, voir=False):
    z = an.anatomie(pid)
    im = image(pid); L = lab(im)
    S = z['peau'].copy()
    c = tons(L[ndimage.binary_erosion(S, iterations=1)])
    d = np.min([np.sqrt((((L - t) * np.array([0.5, 1, 1])) ** 2).sum(-1)) for t in c], axis=0)
    zone = z['haut'] | z['bas'] | z['autre'] | z['jambes']
    if jambes_nues:
        S |= z['bas'] | z['jambes']
    pres = ndimage.distance_transform_edt(~S) <= portee
    r = an.reperes(pid); v = VISAGES[pid]
    x1, y1, x2, y2, rr = v['e']
    yeux = (np.hypot(xx - x1 * W, yy - y1 * H) < rr * W * 1.45) | (np.hypot(xx - x2 * W, yy - y2 * H) < rr * W * 1.45)
    ch, ex, dd = r['ch'], r['ex'], r['d']
    visage = (yy < ch + 2) & (yy > r['ey'] - 1.2 * dd) & (np.abs(xx - ex) < dd * 1.25)
    cou = (yy >= ch - 2) & (yy < ch + 0.07 * H) & (np.abs(xx - ex) < dd * 0.9)
    clair = (L[..., 0] > 66) & (np.hypot(L[..., 1], L[..., 2]) < 40)
    # un col blanc, une chaussette blanche : plus blancs et moins colorés que la plus claire des taches
    blanc = (L[..., 0] > 84) & (np.hypot(L[..., 1], L[..., 2]) < 14) & ~visage
    cand = zone & pres & ~yeux & ((d < seuil) | (cou & (d < seuil * 1.7)) | (visage & clair & z['autre']))
    # la couleur des taches les plus claires (lue sur le visage) : on la cherche aussi sur les bras et les mains
    vis = visage & ~yeux & (z['autre'] | S)
    tache = vis & clair & (L[..., 0] > np.percentile(L[vis][:, 0], 85))
    if tache.sum() > 30:
        tc = np.median(L[tache], axis=0)
        dt = np.sqrt((((L - tc) * np.array([0.5, 1, 1])) ** 2).sum(-1))
        cand |= zone & pres & ~yeux & (yy > ch + 0.1 * H) & (dt < seuil)
    cand &= ~blanc
    # de proche en proche, à partir de la peau
    lab_, n = ndimage.label(cand | S, structure=np.ones((3, 3)))
    gagne = cand & np.isin(lab_, np.unique(lab_[S]))
    S2 = S | gagne
    # les petits trous qui restent dans la peau (une tache en entier)
    trous = ndimage.binary_fill_holes(S2) & ~S2 & zone & ~yeux
    tl, tn = ndimage.label(trous)
    if tn:
        tailles = ndimage.sum(trous, tl, range(1, tn + 1))
        S2 |= np.isin(tl, [i + 1 for i, s in enumerate(tailles) if s < 400])
    gagne = S2 & ~z['peau']
    return z, S2, gagne, c

ROBES = {'fi7'}

if __name__ == '__main__':
    import re
    src = (RACINE / 'src/lib/persos.ts').read_text(encoding='utf-8')
    for pid in re.findall(r"id: '(\w+)'[^}]*v: true", src):
        nues = pid in ROBES
        z, S2, gagne, _ = corrige(pid, jambes_nues=nues)
        z = dict(z)
        for k in ['cheveux', 'chaussures', 'haut', 'bas', 'jambes', 'autre', 'sourcils']:
            z[k] = z[k] & ~S2
        z['peau'] = S2 & ~z['iris'] & ~z['bouche']
        if nues:
            hy = an.reperes(pid)['hy']
            h = z['haut'] | z['bas']
            z['bas'], z['haut'], z['genre'] = h & (yy >= hy), h & (yy < hy), 'robe'
        np.savez_compressed(an.CACHE / f'{pid}.npz', **z)
        print(pid, int(gagne.sum()), 'pixels de peau en plus')
