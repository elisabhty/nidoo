#!/usr/bin/env python3
"""Le bas du visage des figurines sans cou (les bébés) : la mâchoire touche l'ancien col, et le masque rangeait
les deux coins où ils se rejoignent avec la peau (ou nulle part). Quand un habit de la boutique remplace l'ancien haut, le
visage s'arrêtait alors d'un trait droit, un coin de chaque côté (Elisa, 22 déc. 2026). On prolonge la courbe de la
mâchoire jusqu'au col (une ellipse) : ce qui en dépasse va avec l'ancien haut, et part avec lui.

  python3 scripts/banc/machoires.py            aperçu : /tmp/t/banc/machoires.png (rouge : ce qui passe à l'ancien haut)
  python3 scripts/banc/machoires.py --ecrire   écrit les masques
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
from personnages_propres import IDS, ecrire_masque, image, masque  # noqa: E402

LARGE = 0.105  # au-delà de cette demi-largeur (fraction de la toile), ce n'est pas un cou


def coins(im, mk):
    H, W = mk.shape[:2]
    a = im[..., 3] > 0
    r, g, b = mk[..., 0] >= 128, mk[..., 1] >= 128, mk[..., 2].astype(int)
    haut = (b >= 5) & (b < 15) & ~r & ~g
    face = (im[..., 3] > 40) & ~g & ~haut & (r | (b < 5) | (b > 40))
    ys, xs = np.nonzero(b > 40)
    c = int(round((xs.min() + xs.max()) / 2))
    bouche = ys.max()
    col = next(y for y in range(bouche, bouche + 70) if haut[y, c - 60 : c + 60].sum() >= 6)
    z = np.zeros((H, W), bool)
    for s in (-1, 1):
        demi = {}
        for y in range(bouche, col + 1):
            x = c
            while face[y, x + s]:
                x += s
            demi[y] = abs(x - c) + 0.5
        # le pincement : la mâchoire cesse de rentrer (elle s'élargit même : l'ombre du col)
        p = next((y for y in range(col - 14, col - 2) if demi[y] >= LARGE * W and demi[y + 2] >= demi[y] - 0.5), None)
        if p is None:
            continue
        # le menton se referme depuis un peu plus haut, jusqu'au col
        y0 = p - 6
        for y in range(y0, col + 2):
            lim = demi[y0] * np.sqrt(max(0, 1 - ((y - y0) / (col + 0.8 - y0)) ** 2.2))
            for k in range(int(np.ceil(max(lim, 0.055 * W))), int(demi[y0] + 6)):
                x = c + s * k
                if a[y, x] and not g[y, x] and not haut[y, x]:
                    z[y, x] = True
    return z


if __name__ == '__main__':
    cas = []
    for pid in [i for i in IDS if i[0] == 'b']:
        im, mk = image(pid), masque(pid)
        z = coins(im, mk)
        cas.append((pid, im, z))
        if '--ecrire' in sys.argv:
            m = mk.copy()
            m[z] = (0, 0, 10)
            ecrire_masque(pid, m)
    print([(p, int(z.sum())) for p, _, z in cas])
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    n = max(1, len(cas))
    P = Image.new('RGB', (4 * 500, -(-n // 4) * 375), (24, 22, 48))
    for k, (pid, im, z) in enumerate(cas):
        v = im.copy()
        v[z] = (255, 0, 0, 255)
        y = np.nonzero(z)[0].mean()
        q = Image.fromarray(v).crop((90, int(y) - 45, 210, int(y) + 45)).resize((500, 375), Image.NEAREST)
        P.paste(q, ((k % 4) * 500, (k // 4) * 375), q)
    P.save('/tmp/t/banc/machoires.png')
