"""Le givre des blocs de glace (public/art/glace.webp, src/index.css .rdv-grand::before) : des veines fines, comme dans un vrai
glaçon, blanches d'un côté, violettes de l'autre. À refaire : python3 scripts/glace.py"""
import cv2
import numpy as np

L, H, G = 760, 350, 2
rng = np.random.default_rng(12)
def bruit(pas):
    n = cv2.resize(rng.random((H * G // pas + 3, L * G // pas + 3)).astype(np.float32), None, fx=pas, fy=pas, interpolation=cv2.INTER_CUBIC)
    return n[: H * G, : L * G]
# des plaques (Voronoï) aux bords tordus : leurs frontières sont les fêlures
yy, xx = np.mgrid[0 : H * G, 0 : L * G].astype(np.float32)
# (presque droites : la glace casse net ; trop courbes, on dirait du marbre)
xx += (bruit(150) - 0.5) * 46 + (bruit(20) - 0.5) * 7
yy += (bruit(150) - 0.5) * 46 + (bruit(20) - 0.5) * 7
def felures(n, large):
    p = rng.random((n, 2)) * [L * G * 1.2, H * G * 1.2] - [L * G * 0.1, H * G * 0.1]
    a = np.full(xx.shape, 1e9, np.float32); b = a.copy()
    for x, y in p:
        d = np.sqrt((xx - x) ** 2 + ((yy - y) * 1.5) ** 2)
        b = np.where(d < a, a, np.minimum(b, d)); a = np.minimum(a, d)
    return np.exp(-((b - a) / large) ** 2)
v = felures(13, 3.6) * 0.95 + felures(40, 2.2) * 0.4 * np.clip((bruit(110) - 0.5) * 5, 0, 1)
v *= np.clip((bruit(150) - 0.25) * 1.8, 0.06, 1)  # par endroits, elles s'effacent
# elles partent des coins ; derrière les mots, presque rien
u, w = np.meshgrid(np.linspace(0, 1, L * G, dtype=np.float32), np.linspace(0, 1, H * G, dtype=np.float32))
v *= np.clip(0.1 + 1.25 * np.maximum((u - 0.5) * 2, 0) + 0.8 * np.maximum((w - 0.55) * 2.2, 0), 0, 1)
halo = cv2.GaussianBlur(v, (0, 0), 14)
# la lumière accroche un bord de la fêlure, l'ombre violette l'autre
ombre = np.roll(cv2.GaussianBlur(v, (0, 0), 1.6), (4, 3), (0, 1))
clair = np.clip(v * 1.0 + halo * 1.1, 0, 1); sombre = np.clip(ombre * 0.5 - v * 0.3, 0, 1)
alpha = clair + sombre * (1 - clair)
part = (clair / np.maximum(alpha, 1e-4))[..., None]
teinte = part * np.array([255, 255, 255]) + (1 - part) * np.array([222, 128, 142])  # (bleu, vert, rouge)
im = np.dstack([teinte, alpha * 255]).astype(np.float32)
im = cv2.resize(im, (L, H), interpolation=cv2.INTER_AREA)
cv2.imwrite('public/art/glace.webp', np.clip(im, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 62])
