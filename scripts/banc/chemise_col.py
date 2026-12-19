"""Le col de la chemise rayée (public/art/persos/hab-chemise.webp) : derrière la pointe gauche, l'intérieur du dos du col
était dans l'ombre — un pavé gris sombre, coupé droit à l'encolure, fini par une bande presque noire. Sur les figurines
on ne voyait que lui : un petit carré sombre au coin du col, contre le cou (18 déc. 2026). À droite, le même intérieur
est clair, avec juste une encoche sombre en bas.

L'intérieur sombre est éclairci (il garde ses rayures), et son bord du bas s'efface sur trois pixels.

  python3 scripts/banc/chemise_col.py            # planche avant / après : /tmp/t/banc/chemise-col.png
  python3 scripts/banc/chemise_col.py --ecrire   # écrit l'image
"""
import sys
from pathlib import Path
import numpy as np
from scipy import ndimage
from PIL import Image

ART = Path(__file__).resolve().parents[2] / 'public/art/persos'
SOMBRE = 135    # luminance sous laquelle un pixel de l'intérieur du col est « dans l'ombre »


def eclaircir(im):
    """im : RGBA uint8. Renvoie l'image corrigée et le nombre de pixels éclaircis."""
    h, w = im.shape[:2]
    out = im.astype(np.float32)
    a = im[..., 3]
    lum = im[..., :3] @ np.array([0.3, 0.59, 0.11])
    total = 0
    for x0, x1 in ((0.36, 0.455), (0.545, 0.64)):
        boite = np.zeros((h, w), bool)
        boite[:int(h * 0.125), int(w * x0):int(w * x1)] = True
        # le bas de l'intérieur du col : la dernière ligne pleine le long de l'encolure (le trou du cou est au milieu)
        cols = np.where((a[:int(h * 0.125)] > 200).any(axis=0) & boite.any(axis=0))[0]
        bord = cols.max() if x0 < 0.5 else cols.min()
        ys = np.where(a[:int(h * 0.125), bord] > 200)[0]
        if not len(ys):
            continue
        bas = int(ys.max())
        boite[bas + 1:] = False
        sombre = boite & (a > 40) & (lum < SOMBRE)
        lab, k = ndimage.label(sombre, structure=np.ones((3, 3)))
        if not k:
            continue
        t = ndimage.sum(sombre, lab, range(1, k + 1))
        pan = np.isin(lab, [i + 1 for i, v in enumerate(t) if v >= 12])
        # tout le panneau (pas seulement ses pixels les plus sombres : sinon ceux d'à côté, à peine plus clairs,
        # deviendraient les plus sombres et traceraient un feston) : l'enveloppe de l'ombre, élargie de deux pixels
        pan = ndimage.binary_fill_holes(ndimage.binary_closing(pan, structure=np.ones((9, 9))))
        pan = ndimage.binary_dilation(pan, iterations=3) & boite & (a > 0) & (lum < 215)
        poids = np.clip(ndimage.gaussian_filter(pan.astype(np.float32), 1.2) * 1.6, 0, 1) * (a > 0) * boite
        # une courbe douce : le plus sombre remonte beaucoup, le clair à peine (60 → 150, 135 → 184, 200 → 213)
        cible = np.where(lum < 220, 150 + (lum - 60) * 0.45, lum)
        f = np.where(lum < 250, (255 - cible) / np.maximum(255 - lum, 1), 1)
        f = 1 - (1 - np.clip(f, 0, 1)) * poids
        for c in range(3):
            out[..., c] = 255 - (255 - out[..., c]) * f
        # le bord du bas s'efface sur trois pixels (là où il n'y a rien dessous)
        for x in np.where(pan.any(axis=0))[0]:
            yy = np.where(pan[:, x])[0]
            yb = int(yy.max())
            if yb + 1 < h and a[yb + 1, x] > 40:
                continue
            for i, k_ in enumerate((0.3, 0.55, 0.8)):
                if yb - i >= 0:
                    out[yb - i, x, 3] *= k_
        total += int(pan.sum())
    return np.clip(out, 0, 255).astype(np.uint8), total


if __name__ == '__main__':
    f = ART / 'hab-chemise.webp'
    im = np.array(Image.open(f).convert('RGBA'))
    neuf, n = eclaircir(im)
    print(n, 'pixels éclaircis')
    h, w = im.shape[:2]
    tu = []
    for x in (im, neuf):
        t = Image.new('RGBA', (w, h), (124, 92, 255, 255))
        t.alpha_composite(Image.fromarray(x))
        c = t.convert('RGB').crop((int(w * 0.3), 0, int(w * 0.7), int(h * 0.2)))
        tu.append(c.resize((c.width * 4, c.height * 4), Image.NEAREST))
    o = Image.new('RGB', (tu[0].width * 2 + 8, tu[0].height), (255, 255, 255))
    o.paste(tu[0], (0, 0))
    o.paste(tu[1], (tu[0].width + 8, 0))
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    o.save('/tmp/t/banc/chemise-col.png')
    print('planche /tmp/t/banc/chemise-col.png')
    if '--ecrire' in sys.argv:
        Image.fromarray(neuf).save(f, 'WEBP', quality=92, method=6, exact=True)
        print('écrit', f)
