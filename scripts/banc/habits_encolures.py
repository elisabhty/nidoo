"""L'encolure des hauts et des vestes « portés » (public/art/persos/hab-*.webp). Ils ont été dessinés sur une poupée :
dans le trou du col il restait, à demi transparents, des bouts sombres de l'intérieur du dos et de l'ombre de la poupée.
Sur un adulte, la tête et le cou passent devant ; sur un bébé (pas de cou, le menton au ras du col) on les voyait : des
miettes sombres sous le menton (Elisa, 18 déc. : « refais une passe »).
Dans le haut du milieu de l'image, ce qui est à demi transparent s'en va, sauf le pixel de bord collé au tissu, qui
prend la couleur du tissu voisin (un bord doux, sans liseré sombre).
  python3 scripts/banc/habits_encolures.py            # planche avant / après : /tmp/t/banc/encolures.png
  python3 scripts/banc/habits_encolures.py --ecrire   # écrit les images (une seule fois)"""
import sys
from pathlib import Path
import numpy as np
from scipy import ndimage
from PIL import Image

ART = Path(__file__).resolve().parents[2] / 'public/art/persos'
NOMS = ['chemise', 'sweat', 'torsade', 'gilet', 'mariniere', 'colroule', 'blazer', 'trench', 'fourrure', 'manteau']

def nettoyer(im):
    h, w = im.shape[:2]
    a = im[..., 3]
    plein = a >= 200
    zone = np.zeros((h, w), bool)
    zone[:int(h * 0.45), int(w * 0.25):int(w * 0.75)] = True
    semi = (a > 0) & ~plein & zone
    d, (iy, ix) = ndimage.distance_transform_edt(~plein, return_indices=True)
    out = im.copy()
    loin = semi & (d > 1.5)
    out[..., 3][loin] = 0
    pres = semi & ~loin
    out[..., :3][pres] = im[..., :3][iy[pres], ix[pres]]
    # ce qui reste de plein mais détaché du vêtement dans le trou (une miette) part aussi
    lab, k = ndimage.label(out[..., 3] > 0)
    if k > 1:
        t = ndimage.sum(out[..., 3] > 0, lab, range(1, k + 1))
        petit = np.isin(lab, [i + 1 for i, v in enumerate(t) if v < 0.002 * t.max()]) & zone
        out[..., 3][petit] = 0
    return out, int(loin.sum())

if __name__ == '__main__':
    ecrire = '--ecrire' in sys.argv
    tu = []
    for n in NOMS:
        f = ART / f'hab-{n}.webp'
        im = np.array(Image.open(f).convert('RGBA'))
        neuf, k = nettoyer(im)
        h, w = im.shape[:2]
        for x in (im, neuf):
            t = Image.new('RGBA', (w, h), (0, 170, 90, 255))
            t.alpha_composite(Image.fromarray(x))
            c = t.convert('RGB').crop((int(w * 0.28), 0, int(w * 0.72), int(h * 0.3)))
            tu.append(c.resize((300, int(c.height * 300 / c.width)), Image.LANCZOS))
        print(n, k, 'px retirés')
        if ecrire:
            Image.fromarray(neuf).save(f, 'WEBP', quality=92, method=6, exact=True)
    hm = max(t.height for t in tu)
    o = Image.new('RGB', (600 * 5, hm * 2), (0, 170, 90))
    for i in range(len(NOMS)):
        o.paste(tu[2 * i], ((i % 5) * 600, (i // 5) * hm))
        o.paste(tu[2 * i + 1], ((i % 5) * 600 + 300, (i // 5) * hm))
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    o.save('/tmp/t/banc/encolures.png')
    print('planche /tmp/t/banc/encolures.png', '(écrit)' if ecrire else '')
