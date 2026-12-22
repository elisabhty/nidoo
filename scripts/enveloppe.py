# L'enveloppe de l'invitation, en calques (Elisa, 22 déc. : « améliorer les pages […] pour que ce soit immersif »).
# Deux images du même pli (fermé, puis ouvert et vide) deviennent cinq calques, tous dans le même cadre carré : le dos et le
# rabat levé, la poche de devant, le rabat fermé, le sceau. La maison passe entre le dos et la poche.
# Usage : python3 scripts/enveloppe.py ferme.png ouvert.png
import sys
import cv2
import numpy as np

SORTIE = 'public/art/accueil/pli/'
COTE = 840
lire = lambda p: cv2.imread(p, cv2.IMREAD_UNCHANGED).astype(np.float32)
ferme, ouvert = lire(sys.argv[1]), lire(sys.argv[2])
N = ouvert.shape[0]
CHARNIERE = 446  # la ligne où le rabat s'articule, dans l'image ouverte

def boite(im):
    y, x = np.where(im[..., 3] > 128)
    return x.min(), x.max(), y.min(), y.max()

def lisse(v, a, b):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def ecrire(nom, bgr, alpha):
    im = np.dstack([bgr, alpha])
    # réduire en « alpha prémultiplié » : pas de liseré autour des bords
    a = im[..., 3:4] / 255
    p = cv2.resize(np.dstack([im[..., :3] * a, a]), (COTE, COTE), interpolation=cv2.INTER_AREA)
    c = np.where(p[..., 3:4] > 1e-3, p[..., :3] / np.maximum(p[..., 3:4], 1e-3), 0)
    out = np.dstack([c, p[..., 3] * 255]).clip(0, 255).astype(np.uint8)
    cv2.imwrite(SORTIE + nom + '.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 84])

# ——— l'enveloppe ouverte : le dos (et le rabat levé), puis la poche de devant (tout ce qui est crème sous la charnière)
b, r, a = ouvert[..., 0], ouvert[..., 2], ouvert[..., 3]
y = np.arange(N)[:, None]
creme = lisse(cv2.GaussianBlur(r - b, (0, 0), 1.1), -6, 14)
# le liseré crème du rabat levé ne descend pas dans la poche
# (les reflets presque blancs des coutures ne sont pas des trous : on garde le contour, rempli)
plate = ((creme > 0.5) & (y >= CHARNIERE - 1) & (a > 128)).astype(np.uint8)
tours, _ = cv2.findContours(plate, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
plate[:] = 0
cv2.drawContours(plate, [max(tours, key=cv2.contourArea)], -1, 1, -1)
# les bords de feutrine sont lissés : pas d'escalier
poche = lisse(cv2.GaussianBlur(plate.astype(np.float32), (0, 0), 4), 0.5, 0.78)
haut = ouvert.copy(); haut[CHARNIERE + 1:, :, 3] = 0
bas = ouvert.copy(); bas[:CHARNIERE - 1, :, 3] = 0
ecrire('rabat-leve', haut[..., :3], haut[..., 3])
ecrire('dos', bas[..., :3], bas[..., 3])
# le bord de la poche garde sa couleur crème (pas de violet dans l'antialiasing)
plein = cv2.inpaint(ouvert[..., :3].astype(np.uint8), ((creme < 0.97) & (creme > 0.0)).astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA).astype(np.float32)
loin = cv2.erode(plate, np.ones((9, 9), np.uint8))
bord = ((creme < 0.97) & (loin == 0))[..., None]
ecrire('poche', np.where(bord, plein, ouvert[..., :3]), poche * 255)

# ——— l'enveloppe fermée, ramenée sur l'ouverte
x0, x1, y0, y1 = boite(ferme)
corps = bas[..., 3]
ys, xs = np.where(corps > 128)
X0, X1, Y0, Y1 = xs.min(), xs.max(), CHARNIERE, ys.max()
M = np.array([[(X1 - X0) / (x1 - x0), 0, 0], [0, (Y1 - Y0) / (y1 - y0), 0]], np.float32)
M[0, 2] = X0 - M[0, 0] * x0
M[1, 2] = Y0 - M[1, 1] * y0
f = cv2.warpAffine(ferme, M, (N, N), flags=cv2.INTER_AREA)
fb, fg, fr = f[..., 0], f[..., 1], f[..., 2]
# le sceau, son nœud et la clé : tout ce qui est vraiment coloré, au milieu
mx, mn = f[..., :3].max(2), f[..., :3].min(2)
sat = (mx - mn) / np.maximum(mx, 1)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
zone = (abs(xx - 512) < 128) & (yy > CHARNIERE + 110)
cx, cy = M[0, 0] * 640 + M[0, 2], M[1, 1] * 319 + M[1, 2]
rx, ry = M[0, 0] * 118, M[1, 1] * 118
rond = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
vif = (cv2.GaussianBlur(sat, (0, 0), 1.0) > 0.36) & (rond > 0.9)
cire = (rond < 0.93) | ((fb - fr > -2) & (rond < 1.12))
m = ((vif | cire) & zone & (f[..., 3] > 200)).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
n, lab, st, _ = cv2.connectedComponentsWithStats(m)
garde = np.isin(lab, [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 900]).astype(np.uint8)
# le trou du cœur de la clé et les boucles du nœud restent des trous ; ailleurs on bouche
cont, h = cv2.findContours(garde, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
for c, hh in zip(cont, h[0]):
    if hh[3] >= 0 and cv2.contourArea(c) < 160: cv2.drawContours(garde, [c], -1, 1, -1)
masque = cv2.GaussianBlur(cv2.erode(garde, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.0)
ecrire('sceau', f[..., :3], masque * 255)

# le rabat : ses deux bords, suivis colonne par colonne (juste au-dessus de l'ombre), et une pointe arrondie sous le sceau
lum = cv2.GaussianBlur(f[..., :3].mean(2), (0, 0), 1.6)
gy = cv2.Sobel(lum, cv2.CV_32F, 0, 1, ksize=5)
def bord_du_rabat(xa, xb, ya, yb):
    pts = []
    for x in range(xa, xb, 3):
        e = ya + (yb - ya) * (x - xa) / (xb - xa)
        lo, hi = int(e - 20), int(e + 20)
        pts.append((x, lo + int(np.argmin(gy[lo:hi, x]))))
    p = np.array(pts, np.float32)
    k = np.polyfit(p[:, 0], p[:, 1], 2)
    for _ in range(3):
        d = abs(np.polyval(k, p[:, 0]) - p[:, 1]); p = p[d < max(3, 1.6 * d.mean())]; k = np.polyfit(p[:, 0], p[:, 1], 2)
    return k
def vers(x, y): return M[0, 0] * x + M[0, 2], M[1, 1] * y + M[1, 2]
(gx0, gy0), (gx1, gy1) = vers(150, 145), vers(500, 408)
(dx0, dy0), (dx1, dy1) = vers(780, 410), vers(1130, 145)
kg, kd = bord_du_rabat(int(gx0), int(gx1), gy0, gy1), bord_du_rabat(int(dx0), int(dx1), dy0, dy1)
cols = np.arange(N, dtype=np.float32)
yg, yd = np.polyval(kg, cols), np.polyval(kd, cols)
# au-delà de ce qu'on voit, on prolonge tout droit
for k, y_, sens, bx in ((kg, yg, 1, gx1), (kd, yd, -1, dx0)):
    pente = 2 * k[0] * bx + k[1]
    q = cols > bx if sens > 0 else cols < bx
    y_[q] = np.polyval(k, bx) + pente * (cols[q] - bx)
# la pointe : les deux bords se rejoignent en arrondi (minimum doux)
dou = 34.0
limite = -dou * np.logaddexp(-yg / dou, -yd / dou)
# les coins du haut : la silhouette de l'enveloppe
dedans = lisse(limite[None, :] - yy, -0.9, 0.9) * (f[..., 3] / 255)
dedans *= lisse(yy, CHARNIERE - 1.5, CHARNIERE + 0.5)
# dans les coins, le rabat est arrondi : il s'arrête avant le bord de l'enveloppe
rg, rd = X0 + 14, X1 - 14
dedans *= lisse(xx, rg - 1, rg + 1) * lisse(-xx, -rd - 1, -rd + 1)
# sous le sceau : la feutrine continue
trou = cv2.dilate(garde, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61)))
sous = cv2.inpaint(cv2.resize(f[..., :3], (N // 2, N // 2), interpolation=cv2.INTER_AREA).clip(0, 255).astype(np.uint8), cv2.resize(trou, (N // 2, N // 2), interpolation=cv2.INTER_NEAREST) * 255, 7, cv2.INPAINT_TELEA)
ref = f[CHARNIERE + 60:CHARNIERE + 130, 380:640, :3].reshape(-1, 3).mean(0)
sous = cv2.resize(sous, (N, N), interpolation=cv2.INTER_CUBIC).astype(np.float32)
sous = cv2.GaussianBlur(sous, (0, 0), 9) * 0.35 + ref * 0.65
grain = f[CHARNIERE + 30:CHARNIERE + 130, 360:660, :3]; grain = grain - cv2.GaussianBlur(grain, (0, 0), 6)
grain = np.tile(grain, (12, 5, 1))[:N, :N]
t = cv2.GaussianBlur(trou.astype(np.float32), (0, 0), 5)[..., None]
rab = f[..., :3] * (1 - t) + (sous + grain) * t
# un peu d'épaisseur : le bord bas du rabat prend l'ombre
epais = lisse(limite[None, :] - yy, 0, 13)[..., None]
rab = np.where(yy[..., None] > CHARNIERE + 40, rab * (0.93 + 0.07 * epais), rab)
ecrire('rabat', rab, dedans * 255)
print('charnière', CHARNIERE / N, 'corps', X0 / N, X1 / N, Y1 / N, 'sceau', [v / N for v in cv2.boundingRect(garde)])
