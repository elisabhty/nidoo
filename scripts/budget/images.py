"""Les images des budgets (Elisa, 27 déc. : « genre budget vacances… on pourra créer des budgets »), au style des « picto-* ».
Une planche de 5 x 4 dessinée avec ElevenLabs (gpt-image-2.5-sunburst, 2240 x 1680, qualité haute, fond transparent ; picto-vacances,
picto-activite et picto-cadeau en modèles de style). Ce script la découpe en WebP carrés de 320 px, dans public/art/budget/.
usage: python3 images.py planche.png"""
import os, sys
import numpy as np, cv2
from PIL import Image
NOMS = ['tirelire', 'sapin', 'travaux', 'voiture', 'cartable', 'poussette', 'vetements', 'alliances', 'ballon', 'jardin',
        'carton', 'fauteuil', 'assiette', 'patte', 'plage', 'montagne', 'velo', 'valise', 'guitare', 'telephone']
COTE, PLEIN, COL, LIG = 320, 308, 5, 4
OU = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/art/budget'); os.makedirs(OU, exist_ok=True)
a = np.array(Image.open(sys.argv[1]).convert('RGBA')); H, W = a.shape[:2]
n, lab, st, _ = cv2.connectedComponentsWithStats((a[..., 3] > 60).astype(np.uint8), connectivity=8)
cases = {}
for i in range(1, n):
    x, y, w, h, s = st[i]
    if s > 300: cases.setdefault(min(LIG - 1, int((y + h / 2) * LIG / H)) * COL + min(COL - 1, int((x + w / 2) * COL / W)), []).append(i)
for k, nom in enumerate(NOMS):
    m = np.isin(lab, cases[k]).astype(np.uint8); ys, xs = np.where(m); g = 4
    x0, y0, x1, y1 = max(0, xs.min() - g), max(0, ys.min() - g), xs.max() + g + 1, ys.max() + g + 1
    z = a[y0:y1, x0:x1].astype(np.float32); pres = cv2.dilate(m[y0:y1, x0:x1], np.ones((5, 5), np.uint8))
    A = np.clip((z[..., 3] - 20) / 220, 0, 1) * pres; rgb = z[..., :3]
    h, w = A.shape; e = PLEIN / max(w, h); nw, nh = round(w * e), round(h * e)
    pm = cv2.resize(np.dstack([rgb * A[..., None], A * 255]), (nw, nh), interpolation=cv2.INTER_AREA)
    al = pm[..., 3:] / 255; o = np.dstack([np.clip(pm[..., :3] / np.maximum(al, 1e-3), 0, 255), pm[..., 3]])
    net = np.zeros((COTE, COTE, 4), np.float32); X, Y = (COTE - nw) // 2, (COTE - nh) // 2; net[Y:Y + nh, X:X + nw] = o
    Image.fromarray(net.round().astype(np.uint8), 'RGBA').save(os.path.join(OU, nom + '.webp'), 'WEBP', quality=86, alpha_quality=92, method=6)
    print(nom, w, h)
