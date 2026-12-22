#!/usr/bin/env python3
"""Les hauts et les vestes de la boutique (public/art/persos/hab-*.webp), au propre (Elisa, 22 déc. 2026) :
- le trou du cou était découpé à la règle dans le dos du col : on voyait un cou carré. L'intérieur du col est maintenant
  un dessin à part, hab-<nom>-dos.webp, entier, posé DERRIÈRE la figurine : c'est son vrai cou qui passe devant ;
- le contour gardait un fil sombre et verdâtre du fond d'origine : chaque pixel du bord dont la couleur n'existe pas dans
  l'étoffe juste à côté est séparé en étoffe et fond (C = a·E + (1 − a)·F).

  python3 scripts/banc/habits_cols.py [noms]     planche avant / après : /tmp/t/banc/cols.png
  python3 scripts/banc/habits_cols.py --ecrire   écrit les images (une seule fois, sur les originales)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ART = Path(__file__).resolve().parents[2] / 'public/art/persos'
NOMS = sorted(f.stem[4:] for f in ART.glob('hab-*.webp') if not f.stem.endswith(('-ombre', '-dos')))
# l'encolure, tracée à la main sur chaque image (pixels) : le bord intérieur du devant du col, de la pointe gauche à la
# droite ; et le morceau du dos du col (x0, x1, hauteur) dont on reprend l'étoffe
COLS = {
    'torsade': ([(191, 4), (187, 11), (189, 21), (193, 30), (201, 40), (213, 49), (228, 55), (240, 58.5), (262, 58), (278, 53), (290, 46.5), (300, 37.5), (306, 28), (309, 18), (308, 10), (309, 4)], (208, 242, 27)),
    'sweat': ([(203, 4), (200, 11), (202, 20), (206, 28), (213, 36), (224, 43.5), (238, 49), (252, 51), (266, 52), (282, 50.5), (296, 45), (308, 38), (317, 31), (324, 22), (327, 13), (326, 4)], (203, 231, 22)),
    'chemise': ([(228, 4), (232, 14), (239, 34), (246, 50), (252, 62), (263, 80), (278, 97), (286, 106), (294, 112), (302, 122), (308, 134), (312, 143), (316, 136), (320, 124), (327, 113), (336, 108), (349, 94), (360, 76), (368, 63), (375, 50), (380, 36), (384, 18), (383, 4)], (240, 276, 54)),
    'gilet': ([(202, 4), (197, 12), (199, 26), (203, 38), (211, 50), (222, 60), (234, 67), (250, 73), (263, 72.5), (272, 74), (279, 78.5), (288, 75), (300, 70), (314, 61), (324, 51), (331, 41), (336, 29), (338, 18), (336, 9), (337, 4)], (216, 269, 25)),
    'mariniere': ([(216, 5), (213, 13), (217, 21), (226, 28), (240, 36.5), (258, 45), (276, 52), (296, 57), (318, 58.5), (342, 56), (364, 51), (384, 44), (402, 35), (416, 27), (426, 18), (428, 11), (427, 5)], (256, 299, 14)),
    'manteau': ([(187, 4), (180, 14), (181, 28), (187, 42), (196, 53), (206, 63), (213, 72), (217, 78.5), (224, 78), (230, 78.5), (236, 83.5), (243, 80), (246, 72), (253, 64), (262, 55), (270, 46), (276, 34), (278, 22), (277, 12), (276, 4)], (187, 225, 36)),
    'trench': ([(184, 3), (180, 14), (180, 45), (182.5, 58), (185.5, 66), (270, 66), (272.5, 56), (273.5, 45), (272.5, 30), (272, 3)], (180, 189, 34)),
}
FOND = np.array([14.0, 30.0, 20.0])


def bord(im):
    c = im[..., :3].astype(np.float32)
    a = im[..., 3].astype(np.float32) / 255
    plein = a > 0.02
    prof = nd.distance_transform_edt(np.pad(a > 0.5, 1))[1:-1, 1:-1]
    # le vert en trop, et les restes sombres du fond (dans l'encolure, sous le dos du col)
    trop = c[..., 1] - np.maximum(c[..., 0], c[..., 2])
    reste = (trop > 1.5) & (c.sum(2) < 210) & plein
    reste = nd.binary_dilation(nd.binary_opening(reste, iterations=1), iterations=2) & plein & ((c.sum(2) < 300))
    sur = (prof > 5) & ~reste
    if not sur.any():
        return im
    j = np.stack(nd.distance_transform_edt(~sur, return_distances=False, return_indices=True))
    # la distance à la couleur la plus proche parmi l'étoffe sûre des environs (9 px) : une rayure bleue reste une rayure
    H, W = a.shape
    ys, xs = np.nonzero(plein & ~sur)
    out, al = c.copy(), a.copy()
    for y, x in zip(ys, xs):
        y0, y1, x0, x1 = max(0, y - 9), min(H, y + 10), max(0, x - 9), min(W, x + 10)
        s = sur[y0:y1, x0:x1]
        E = c[y0:y1, x0:x1][s] if s.any() else c[j[0, y, x], j[1, y, x]][None]
        k = c[y, x]
        d = np.abs(E - k).sum(1)
        i = int(d.argmin())
        if d[i] < 40 and trop[y, x] < max(1.5, E[i][1] - max(E[i][0], E[i][2]) + 4):
            continue
        # de l'étoffe assombrie par le fond : quelle part ? (la teinte de l'étoffe la plus proche en direction)
        v = E - FOND
        t = np.clip(((k - FOND) * v).sum(1) / np.maximum((v * v).sum(1), 1), 0, 1)
        r = np.abs(k - (FOND + t[:, None] * v)).sum(1)
        q = int(r.argmin())
        out[y, x] = E[q]
        al[y, x] = a[y, x] * float(np.clip((t[q] - 0.12) / 0.7, 0, 1)) if v[q] @ v[q] > 60**2 else a[y, x]
    # pas de miettes, et un bord doux
    lab, n = nd.label(al > 0.35)
    if n > 1:
        t = nd.sum(al > 0.35, lab, range(1, n + 1))
        petit = np.isin(lab, [k + 1 for k in range(n) if t[k] < 40])
        al[petit] = 0
    doux = nd.gaussian_filter(al, 0.6)
    b = (al < 0.98) | (nd.minimum_filter(al, 3) < 0.6)
    al = np.where(b & plein, np.minimum(np.clip(doux * 1.08, 0, 1), np.maximum(al, doux)), al)
    return np.dstack([out, al * 255]).round().clip(0, 255).astype(np.uint8)


def separer(im, trace, bande):
    """L'habit sans l'intérieur de son col, et cet intérieur, entier : le dos du col, puis l'étoffe du dos, dans l'ombre."""
    H, W = im.shape[:2]
    S = 4
    m = Image.new('L', (W * S, H * S), 0)
    haut = [(trace[-1][0], -4), (trace[0][0], -4)]
    ImageDraw.Draw(m).polygon([((x + 0.5) * S, (y + 0.5) * S) for x, y in trace + haut], fill=255)
    trou = np.asarray(m.resize((W, H), Image.BOX)).astype(np.float32) / 255
    devant = im.copy()
    devant[..., 3] = (im[..., 3] * (1 - trou)).round().astype(np.uint8)
    # le bord du haut du dos du col : mesuré là où il existe, tendu d'un morceau à l'autre
    a = im[..., 3] > 128
    g, d = int(trace[0][0]) - 5, int(trace[-1][0]) + 5
    xs = np.arange(g, d + 1)
    lib = np.array([np.argmax(a[:, x]) if a[:40, x].any() else -1 for x in xs]).astype(float)
    lib[(xs > bande[1] - 1) & (lib > 30)] = -1
    ok = lib >= 0
    top = nd.gaussian_filter1d(np.interp(xs, xs[ok], lib[ok]), 2.0)
    x0, x1, h = bande
    motif = im[:, :, :3].astype(np.float32)
    dos = np.zeros((H, W, 4), np.float32)
    bas = max(y for _, y in trace)
    for x, t in zip(xs, top):
        u = (x - x0) % (2 * (x1 - x0 - 1))
        xm = x0 + (u if u < x1 - x0 else 2 * (x1 - x0 - 1) - u)
        tm = float(np.argmax(a[:, xm]))
        for y in range(int(t), int(bas) + 5):
            v = y - t
            # (plus bas que le dos du col : l'étoffe continue, en miroir)
            r = max(v, 0) if v < h - 4 else h - 4 - 0.5 * abs((v - h + 4 + h * 0.6) % (h * 1.2) - h * 0.6)
            ym = tm + 1 + r
            c = nd.map_coordinates(motif[:, xm], [[ym] * 3, [0, 1, 2]], order=1)
            f = 1 - 0.3 * np.clip((v - h * 0.55) / (h * 0.9), 0, 1)
            dos[y, x] = (*(c * f), 255 * np.clip(y - t + 0.5, 0, 1))
    # la teinte de l'étoffe (le fond d'origine verdissait l'ombre), et les ombres jamais plus sombres que sa moitié
    corps = motif[int(H * 0.4) : int(H * 0.8), int(W * 0.35) : int(W * 0.65)].reshape(-1, 3)
    corps = corps[corps.sum(1) >= np.median(corps.sum(1))].mean(0)
    lum = nd.gaussian_filter(dos[..., :3].mean(2), (0.6, 0.9))
    lum = np.maximum(lum, corps.mean() * 0.5)
    ton = (corps / corps.mean()) ** 1.7
    dos[..., :3] = lum[..., None] * ton / ton.mean()
    # il ne dépasse pas sous le devant (il est caché par lui de quelques pixels seulement)
    dedans = nd.binary_dilation(trou > 0.02, iterations=5)
    dos[..., 3] *= dedans
    return devant, dos.round().clip(0, 255).astype(np.uint8)


def propre(n):
    im = np.array(Image.open(ART / f'hab-{n}.webp').convert('RGBA'))
    if n not in COLS:
        return im, bord(im), None
    devant, dos = separer(im, *COLS[n])
    return im, bord(devant), dos


if __name__ == '__main__':
    noms = [n for n in sys.argv[1:] if n in NOMS] or NOMS
    w = 420
    P = Image.new('RGB', (w * min(5, len(noms)), 2 * 400 * -(-len(noms) // 5)), (26, 18, 83))
    for k, n in enumerate(noms):
        av, ap, dos = propre(n)
        q = Image.fromarray(ap)
        if dos is not None:
            q = Image.alpha_composite(Image.fromarray(dos), q)
        for l, v in enumerate((Image.fromarray(av), q)):
            v = v.copy()
            v.thumbnail((w - 10, 390))
            P.paste(v, ((k % 5) * w, ((k // 5) * 2 + l) * 400), v)
        if '--ecrire' in sys.argv:
            Image.fromarray(ap).save(ART / f'hab-{n}.webp', 'WEBP', quality=90, method=6, alpha_quality=100)
            if dos is not None:
                Image.fromarray(dos).save(ART / f'hab-{n}-dos.webp', 'WEBP', quality=88, method=6, alpha_quality=100)
        q.save(f'/tmp/t/banc/hab-{n}.png')
        Image.fromarray(ap).save(f'/tmp/t/banc/hab-{n}-devant.png')
    P.save('/tmp/t/banc/cols.png')
    print(noms)
