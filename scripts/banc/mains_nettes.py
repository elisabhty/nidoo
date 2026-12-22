#!/usr/bin/env python3
"""Le bord des mains contre le bas : quelques pixels du pantalon (ou de l'ombre entre les deux) étaient rangés avec la main,
ou nulle part. Quand une jupe ou un short remplace ce bas, il en restait un trait rouge ou bleu le long des doigts
(Elisa, 22 déc. 2026). Un pixel collé au bas et plus proche de sa couleur que de la peau va avec le bas.

  python3 scripts/banc/mains_nettes.py [--ecrire]   aperçu : /tmp/t/banc/mains.png (vert : ce qui passe au bas)
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd

sys.path.insert(0, str(Path(__file__).parent))
from personnages_propres import IDS, ecrire_masque, image, masque  # noqa: E402


def lab(c):
    return cv2.cvtColor(c.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)


def trouve(im, mk):
    H, W = mk.shape[:2]
    a = im[..., 3] > 0
    r, g, b = mk[..., 0] >= 128, mk[..., 1] >= 128, mk[..., 2].astype(int)
    bas = (b >= 15) & (b < 25) & ~r & ~g & a
    peau = r & (im[..., 3] > 250)
    if bas.sum() < 200:
        return np.zeros((H, W), bool)
    L = lab(im[..., :3])
    z = np.zeros((H, W), bool)
    zone = np.zeros((H, W), bool)
    zone[int(0.58 * H) : int(0.8 * H)] = True
    main = peau & zone & (nd.distance_transform_edt(~bas) > 5)
    if main.sum() < 60:
        return z
    P = np.median(L[main], 0)
    for tour in range(5):
        pres = nd.binary_dilation(bas | z, iterations=1) & ~bas & ~z & a & zone & ~g & (r | (b < 5))
        # la couleur du bas, tout près
        w = nd.gaussian_filter((bas & (nd.distance_transform_edt(bas) > 1.5)).astype(np.float32), 5) + 1e-6
        m = np.dstack([nd.gaussian_filter(L[..., k] * (bas & (nd.distance_transform_edt(bas) > 1.5)), 5) / w for k in range(3)])
        poids = np.array([0.5, 1, 1])
        db = np.sqrt((((L - m) * poids) ** 2).sum(2))
        dp = np.sqrt((((L - P) * poids) ** 2).sum(2))
        n = pres & (db < dp * 0.75)
        if tour < 2:
            # le bord mêlé des deux, quand elles sont franchement différentes : à partir d'un tiers de bas
            v = (m - P) * poids
            t = (((L - P) * poids) * v).sum(2) / np.maximum((v * v).sum(2), 1)
            n |= pres & (t > 0.34) & (np.sqrt((v * v).sum(2)) > 32)
        if not n.any():
            break
        z |= n
    # un bord net : plus de pointillé (la majorité des voisins), ni d'îlot de peau perdu dans le bas
    b2 = bas | z
    deux = zone & (peau | b2 | (r & a)) & (nd.distance_transform_edt(~b2) < 5)
    for _ in range(3):
        v = cv2.blur(b2.astype(np.float32), (5, 5)) / np.maximum(cv2.blur((b2 | r & a).astype(np.float32), (5, 5)), 1e-6)
        b2 = np.where(deux & ~bas, v > 0.5, b2)
    q = r & a & ~b2 & zone
    et, n = nd.label(q)
    for k in range(1, n + 1):
        if (et == k).sum() < 60:
            b2 |= et == k
    return b2 & ~bas & (r | (b < 5)) & a & ~g


if __name__ == '__main__':
    cas = []
    for pid in IDS:
        im, mk = image(pid), masque(pid)
        z = trouve(im, mk)
        if z.sum() < 8:
            continue
        cas.append((pid, im, z))
        if '--ecrire' in sys.argv:
            m = mk.copy()
            m[z] = (0, 0, 20)
            ecrire_masque(pid, m)
    print([(p, int(z.sum())) for p, _, z in cas])
    n = max(1, len(cas))
    P = Image.new('RGB', (8 * 250, -(-n // 8) * 160), (24, 22, 48))
    for k, (pid, im, z) in enumerate(cas):
        v = im.copy()
        v[z] = (0, 255, 0, 255)
        q = Image.fromarray(v).crop((70, 255, 230, 355)).resize((250, 156), Image.NEAREST)
        P.paste(q, ((k % 8) * 250, (k // 8) * 160), q)
    P.save('/tmp/t/banc/mains.png')
