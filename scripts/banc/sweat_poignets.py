"""Les poignets du sweat gris (public/art/persos/hab-sweat.webp) : l'intérieur de la manche, qu'on aperçoit au bout du
poignet, était à demi transparent, avec un vrai trou au milieu du poignet gauche. Sur la plupart des figurines la main
passe devant ; sur un bébé (bras courts, la main plus haut) on voyait le fond à travers la manche — un petit ovale clair
au bout du poignet (18 déc. 2026).

L'intérieur des deux poignets devient plein : sombre, comme le dedans d'une manche.

  python3 scripts/banc/sweat_poignets.py            # planche avant / après : /tmp/t/banc/sweat-poignets.png
  python3 scripts/banc/sweat_poignets.py --ecrire   # écrit l'image
"""
import sys
from pathlib import Path
import numpy as np
from scipy import ndimage
from PIL import Image

ART = Path(__file__).resolve().parents[2] / 'public/art/persos'
BORD = 3.5  # à moins de tant de pixels du dehors, c'est le bord doux du vêtement : on n'y touche pas
GRIS = (78.0, 80.0, 86.0)


def remplir(im):
    """im : RGBA uint8. Renvoie l'image corrigée et le nombre de pixels rendus pleins."""
    h, w = im.shape[:2]
    a = im[..., 3]
    out = im.astype(np.float32)
    # le dehors : le transparent qui touche le bord de l'image
    lab, _ = ndimage.label(a < 10)
    bords = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    dehors = np.isin(lab, list(bords))
    dist = ndimage.distance_transform_edt(~dehors)
    total = 0
    for x0, x1 in ((0, 0.17), (0.83, 1)):
        boite = np.zeros((h, w), bool)
        boite[int(h * 0.9):, int(w * x0):int(w * x1)] = True
        # l'intérieur de la manche : ce qui n'est pas plein, à l'écart du bord — et le trou lui-même
        dedans = boite & (a < 200) & ~dehors & (dist > BORD)
        lab2, k = ndimage.label(dedans, structure=np.ones((3, 3)))
        if not k:
            continue
        t = ndimage.sum(dedans, lab2, range(1, k + 1))
        dedans = np.isin(lab2, [i + 1 for i, v in enumerate(t) if v >= 20])
        if not dedans.any():
            continue
        # sa couleur : celle de ses pixels déjà un peu visibles (le sombre du dedans de la manche)
        vus = dedans & (a >= 60)
        if vus.any():
            px = out[..., :3][vus]
            lum = px @ np.array([0.3, 0.59, 0.11])
            sombre = px[lum <= np.median(lum)].mean(axis=0)  # la moitié la plus sombre : pas un rond gris au milieu
        else:
            sombre = np.array([40.0, 42.0, 46.0])
        for c in range(3):
            v = np.where(a >= 60, out[..., c], sombre[c])
            # un gris sombre plutôt qu'un noir : le dedans d'une manche grise, pas un trou
            out[..., c] = np.where(dedans, v * 0.5 + GRIS[c] * 0.5, out[..., c])
        # plein au milieu, et le bord de la zone adouci sur un pixel et demi
        plein = np.clip((dist - BORD) / 1.5, 0, 1) * 255
        out[..., 3] = np.where(dedans, np.maximum(a, plein), out[..., 3])
        total += int(dedans.sum())
    return np.clip(out, 0, 255).astype(np.uint8), total


if __name__ == '__main__':
    f = ART / 'hab-sweat.webp'
    im = np.array(Image.open(f).convert('RGBA'))
    neuf, n = remplir(im)
    print(n, 'pixels rendus pleins')
    h, w = im.shape[:2]
    tu = []
    for x in (im, neuf):
        for b in ((0, int(h * 0.88), int(w * 0.18), h), (int(w * 0.82), int(h * 0.88), w, h)):
            t = Image.new('RGBA', (w, h), (124, 92, 255, 255))
            t.alpha_composite(Image.fromarray(x))
            c = t.convert('RGB').crop(b)
            tu.append(c.resize((c.width * 6, c.height * 6), Image.NEAREST))
    o = Image.new('RGB', (sum(t.width for t in tu) + 8 * 3, max(t.height for t in tu)), (255, 255, 255))
    x = 0
    for t in tu:
        o.paste(t, (x, 0))
        x += t.width + 8
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    o.save('/tmp/t/banc/sweat-poignets.png')
    print('planche /tmp/t/banc/sweat-poignets.png')
    if '--ecrire' in sys.argv:
        Image.fromarray(neuf).save(f, 'WEBP', quality=92, method=6, exact=True)
        print('écrit', f)
