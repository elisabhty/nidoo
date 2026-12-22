#!/usr/bin/env python3
"""Les bottes et les baskets de la boutique, portées pour de vrai (Elisa, 22 déc. 2026) : elles étaient posées devant les
pieds, vides — on voyait leur ouverture, et le pantalon derrière. Le devant de chaque chaussure devient un dessin à part
(acc-<nom>-devant.webp, tout ce qui est sous le bord avant de l'ouverture) : la chaussure entière passe derrière la jambe,
son devant par-dessus, et la jambe entre dedans.

Et dans les masques : une miette d'habit perdue dans une chaussure (elle y faisait un trou quand une jupe retirait le
pantalon) redevient de la chaussure ; un pixel sans zone, au bord du bas ou des chaussures, va avec le plus ressemblant.

  python3 scripts/banc/chaussures_devant.py [--ecrire]
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator

sys.path.insert(0, str(Path(__file__).parent))
from personnages_propres import ART, IDS, ecrire_masque, image, masque  # noqa: E402

BORDS = {
    'basket': [(0, 40), (14, 42), (30, 47), (43, 50), (50, 43), (62, 38.5), (76, 37), (90, 38.5), (102, 44), (110, 50), (124, 46), (137, 42), (150, 40)],
    'botte': [(0, 17), (8, 19), (22, 24), (40, 30.5), (58, 33), (75, 33.5), (92, 32.5), (110, 28.5), (128, 22), (142, 18), (150, 17)],
}


def devant(n):
    im = np.array(Image.open(ART / f'acc-{n}.webp').convert('RGBA'))
    H, W = im.shape[:2]
    f = PchipInterpolator(*zip(*BORDS[n]))
    y = np.arange(H)[:, None] + 0.5
    im[..., 3] = (im[..., 3] * np.clip(y - f(np.arange(W) + 0.5)[None] + 0.5, 0, 1)).round().astype(np.uint8)
    # l'ombre de la jambe sur le bord : l'étoffe s'y enfonce un peu
    d = y - f(np.arange(W) + 0.5)[None]
    im[..., :3] = (im[..., :3] * (1 - 0.16 * np.exp(-np.clip(d, 0, None) / 3.5))[..., None]).round().astype(np.uint8)
    return im


def ranger(pid):
    im, mk = image(pid), masque(pid)
    H, W = mk.shape[:2]
    a = im[..., 3] > 40
    r, g, b = mk[..., 0] >= 128, mk[..., 1] >= 128, mk[..., 2].astype(int)
    libre = ~r & ~g & a
    ch = libre & (b >= 35) & (b <= 40)
    if ch.sum() < 60:
        return None, 0, 0
    haut = np.percentile(np.nonzero(ch)[0], 3)
    m = mk.copy()
    # les miettes d'habit dans la chaussure
    hab = libre & (b >= 5) & (b < 35)
    et, n = nd.label(hab, np.ones((3, 3)))
    miettes = 0
    for k, s in enumerate(nd.find_objects(et), 1):
        z = et == k
        if s[0].start > haut + 3 and z.sum() < 400:
            m[z] = (0, 0, 38)
            miettes += int(z.sum())
    # les pixels sans zone, du bas aux semelles
    L = cv2.cvtColor(im[..., :3].astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    rien = libre & (b < 5) & (np.arange(H)[:, None] > haut - 12)
    b2 = m[..., 2].astype(int)
    mieux = np.full((H, W), 1e9)
    prend = np.zeros((H, W), int)
    for v, z in ((20, libre & (b2 >= 15) & (b2 < 25)), (30, libre & (b2 >= 25) & (b2 < 35)), (38, libre & (b2 >= 35) & (b2 <= 40)), (-1, r & a)):
        if z.sum() < 30:
            continue
        w = nd.gaussian_filter(z.astype(np.float32), 3)
        c = np.dstack([nd.gaussian_filter(L[..., k] * z, 3) / np.maximum(w, 1e-6) for k in range(3)])
        d = np.where(w > 0.01, np.sqrt(((L - c) ** 2).sum(2)), 1e8)
        q = d < mieux
        mieux[q], prend[q] = d[q], v
    for v in (20, 30, 38):
        m[rien & (prend == v)] = (0, 0, v)
    m[rien & (prend == -1)] = (255, 0, 0)
    return m, miettes, int((rien & (prend != 0)).sum())


if __name__ == '__main__':
    ecrire = '--ecrire' in sys.argv
    for n in BORDS:
        d = Image.fromarray(devant(n))
        if ecrire:
            d.save(ART / f'acc-{n}-devant.webp', 'WEBP', quality=90, method=6, alpha_quality=100)
    out = []
    for pid in IDS:
        m, x, y = ranger(pid)
        if m is not None and x + y:
            out.append((pid, x, y))
            if ecrire:
                ecrire_masque(pid, m)
    print(out)
