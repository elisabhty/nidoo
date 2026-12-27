"""Découpe les planches d'images de courses (fond transparent, 6 x 5) en WebP carrés de 120 px, comme les autres.
usage: COURSES=/tmp/courses python3 decoupe.py [C1 C2…]   (planches dans $COURSES/src, images dans $COURSES/out)"""
import os, sys
import numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from planches import P
T = os.environ.get('COURSES', '/tmp/courses') + '/'; os.makedirs(T + 'out', exist_ok=True)
COTE, PLEIN = 120, 114
def planche(p):
    a = np.array(Image.open(T + f'src/{p}.png').convert('RGBA')); H, W = a.shape[:2]; al = a[..., 3]
    n, lab, st, ce = cv2.connectedComponentsWithStats((al > 60).astype(np.uint8), connectivity=8)
    gros = [i for i in range(1, n) if st[i, 4] > 1500]
    case = {}
    for i in gros:
        x, y, w, h = st[i, :4]; case.setdefault((min(4, int((y + h / 2) * 5 / H)), min(5, int((x + w / 2) * 6 / W))), []).append(i)
    for k, (nom, _) in enumerate(P[p]):
        c = divmod(k, 6); G = case.get(c)
        if not G: print(p, nom, 'VIDE'); continue
        m = np.isin(lab, G); ys, xs = np.where(m); b = [xs.min(), ys.min(), xs.max(), ys.max()]
        # les miettes (grains, sucre, bulles) suivent l'objet le plus proche
        for q in range(1, n):
            if q in G or q in gros or st[q, 4] < 25: continue
            x, y, w, h = st[q, :4]
            if x > b[0] - 12 and y > b[1] - 12 and x + w < b[2] + 12 and y + h < b[3] + 12: m |= lab == q
        ys, xs = np.where(m); g = 5; x0, y0, x1, y1 = max(0, xs.min() - g), max(0, ys.min() - g), min(W, xs.max() + g + 1), min(H, ys.max() + g + 1)
        if b[2] - b[0] > W / 6 * 1.06 or b[3] - b[1] > H / 5 * 1.06 or min(b[0], b[1], W - 1 - b[2], H - 1 - b[3]) < 2: print(p, nom, 'déborde', b)
        z = a[y0:y1, x0:x1].astype(np.float32); mz = m[y0:y1, x0:x1].astype(np.uint8)
        k5 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)); pres = cv2.dilate(mz, k5)
        A = np.clip((z[..., 3] - 26) / (236 - 26), 0, 1) * pres
        # l'intérieur est plein, même un verre ou une crème un peu transparents ; les vrais trous (une anse, un anneau) restent ouverts
        cn, _ = cv2.findContours(cv2.morphologyEx(mz, cv2.MORPH_CLOSE, k5), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        dedans = cv2.erode(cv2.morphologyEx(mz, cv2.MORPH_CLOSE, k5), k5) == 1
        verre = dedans & (A < .97)
        rgb = z[..., :3]
        if verre.any():  # posé sur du blanc : c'est ce qu'on voit à travers
            v = A[..., None]; rgb = np.where(verre[..., None], rgb * v + 252 * (1 - v), rgb); A = np.where(verre, 1, A)
        f = (A > .9).astype(np.float32); flou = cv2.GaussianBlur(rgb * f[..., None], (0, 0), 2) / np.maximum(cv2.GaussianBlur(f, (0, 0), 2), 1e-3)[..., None]
        rgb = np.where((A < .9)[..., None], flou, rgb)
        h, w = A.shape; e = PLEIN / max(w, h); nw, nh = max(1, round(w * e)), max(1, round(h * e))
        pm = cv2.resize(np.dstack([rgb * A[..., None], A * 255]), (nw, nh), interpolation=cv2.INTER_AREA)
        A2 = pm[..., 3:] / 255; o = np.dstack([np.clip(pm[..., :3] / np.maximum(A2, 1e-3), 0, 255), pm[..., 3]])
        net = np.zeros((COTE, COTE, 4), np.float32); X, Y = (COTE - nw) // 2, (COTE - nh) // 2; net[Y:Y + nh, X:X + nw] = o
        Image.fromarray(net.round().astype(np.uint8), 'RGBA').save(T + f'out/{nom}.webp', 'WEBP', quality=84, alpha_quality=92, method=6)
for p in sys.argv[1:] or sorted(P):
    if os.path.exists(T + f'src/{p}.png'): planche(p)
