"""Mochi photographe, pour le widget « Photos et dessins » (Elisa, 25 déc. : « l'avatar de Mochi, on voit son contour »).

L'ancien venait d'une vidéo sur fond vert : bord crénelé, reflets verts. Celui-ci est fait de vrais dessins de Nidoo, déjà
nets : Mochi assis qui tient un biscuit (public/art/accueil/mochi-biscuit.webp) et l'appareil photo lilas (picto-photo.webp),
posé à la place du biscuit, sous ses pattes. Le clin d'œil : son œil fermé de « mochi-confettis », à la même place.
Usage, depuis la racine du dépôt : python3 scripts/mochi_photographe.py
Écrit public/art/mochi-photo.webp et public/art/mochi-photo-clin.webp (à la même taille, au pixel près).
"""
import cv2
import numpy as np

A = 'public/art/'


def lire(f):
    return cv2.imread(A + f, cv2.IMREAD_UNCHANGED)


M = lire('accueil/mochi-biscuit.webp')
H, L = M.shape[:2]
rgb = M[..., :3].astype(np.float32)

# ───── Ses pattes, qui passent devant l'appareil : leur contour, relevé sur le dessin ─────
GAUCHE = [(150, 338), (155, 335), (160, 331), (165, 328), (170, 326.2), (175, 325.6), (180, 327), (184, 330.5), (185.3, 335), (184.8, 340.5), (190, 343.5), (195, 347.8),
          (198, 353), (199, 359), (202.8, 364), (204.8, 370), (205.2, 376), (203.8, 382), (203.2, 388), (203.6, 392), (202.4, 397), (199, 401), (194, 404.6),
          (187, 407.4), (178, 409), (168, 409.4), (155, 407.5), (140, 403), (120, 395), (110, 370), (120, 345)]
DROITE = [(312.4, 329), (314.4, 326), (318.3, 323.8), (324, 322.6), (330, 323.4), (336, 326), (342, 330), (349, 334), (360, 340), (380, 350), (385, 370), (375, 392),
          (360, 400), (345, 405.4), (330, 407.4), (320, 406.6), (310, 403.4), (303.4, 398.6), (299.6, 393), (299, 386), (299, 381), (296, 375), (295.5, 369), (297.4, 363.4),
          (301, 359.5), (300, 354), (301.5, 349), (305.4, 344.4), (311, 341.4), (313.8, 340), (312, 335)]
Z = 8
g = np.zeros((H * Z, L * Z), np.uint8)
for q in (GAUCHE, DROITE):
    cv2.fillPoly(g, [np.round((np.float32(q) + 0.5) * Z).astype(np.int32)], 255)
g = cv2.GaussianBlur(g, (0, 0), Z * 0.9)
g = np.clip((g.astype(np.float32) - 88) * 255 / 80, 0, 255)
pattes = cv2.resize(g, (L, H), interpolation=cv2.INTER_AREA) / 255

# ───── L'appareil, à la place du biscuit ─────
C = lire('picto-photo.webp')
LARGE, X, Y = 178, 250, 349
ca = C.astype(np.float32)
a = ca[..., 3:] / 255
x0, y0, x1, y1 = 6, 25, 314, 294
e = LARGE / (x1 - x0)
m = cv2.getRotationMatrix2D(((x0 + x1) / 2, (y0 + y1) / 2), -1.5, e)
m[0, 2] += X - (x0 + x1) / 2
m[1, 2] += Y - (y0 + y1) / 2
pre = np.dstack([ca[..., :3] * a, a])
S = 3
m3 = m * S
gros = cv2.warpAffine(pre, m3, (L * S, H * S), flags=cv2.INTER_LINEAR)
app = cv2.resize(gros, (L, H), interpolation=cv2.INTER_AREA)
aa = app[..., 3:]


def poser(fond, premul, alpha):
    return fond * (1 - alpha) + premul


def ombre(fond, alpha, dy, flou, force, corps):
    o = cv2.GaussianBlur(np.roll(alpha, dy, 0), (0, 0), flou) * force * corps
    return fond * (1 - o[..., None]) + np.array([14, 26, 62], np.float32) * o[..., None]


corps = M[..., 3].astype(np.float32) / 255
o = ombre(rgb, aa[..., 0], 7, 6, 0.5, corps)
o = poser(o, app[..., :3], aa)
# l'ombre de ses pattes sur l'appareil, puis ses pattes
o = ombre(o, pattes, 3, 4, 0.42, np.maximum(corps, aa[..., 0]))
o = o * (1 - pattes[..., None]) + rgb * pattes[..., None]
al = np.maximum(corps, aa[..., 0])
ouvert = np.dstack([o, al * 255]).clip(0, 255).astype(np.uint8)

# ───── Le clin d'œil : l'œil fermé, copié en fondant la fourrure autour ─────
F = lire('accueil/mochi-confettis.webp')
DX, DY = -9, 35
src = cv2.warpAffine(F[..., :3], np.float32([[1, 0, DX], [0, 1, DY]]), (L, H), borderMode=cv2.BORDER_REPLICATE)
mk = np.zeros((H, L), np.uint8)
cv2.ellipse(mk, (308, 172), (39, 32), 0, 0, 360, 255, -1)
xs, ys = np.where(mk.any(0))[0], np.where(mk.any(1))[0]
centre = (int((xs[0] + xs[-1] + 1) // 2), int((ys[0] + ys[-1] + 1) // 2))
f = cv2.seamlessClone(src, ouvert[..., :3], mk, centre, cv2.NORMAL_CLONE)
clin = np.dstack([f, ouvert[..., 3]])

for nom, im in (('mochi-photo', ouvert), ('mochi-photo-clin', clin)):
    cv2.imwrite(f'{A}{nom}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 92])
    print(nom, im.shape)
