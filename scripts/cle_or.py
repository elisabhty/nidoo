# La clé d'or de Mochi, sortie de son dessin (public/art/accueil/panda-cle.webp) pour qu'il puisse la donner : redressée, la
# tige refaite là où ses doigts la cachaient, l'anneau et le panneton tels quels.
import cv2, numpy as np
im = cv2.imread('public/art/accueil/panda-cle.webp', cv2.IMREAD_UNCHANGED)
a = im[:, :, 3:].astype(np.float32) / 255
p = np.dstack([im[:, :, :3].astype(np.float32) * a, im[:, :, 3].astype(np.float32)])
E = 4
M = cv2.getRotationMatrix2D((280, 120), 24.6, E)
M[:, 2] += (80 * E - 280, 125 * E - 120)
r = np.clip(cv2.warpAffine(p, M, (180 * E, 230 * E), flags=cv2.INTER_CUBIC), 0, 255)
out = np.zeros_like(r)
# l'anneau, la bague et le haut de la tige : rien autour, on garde tout
out[215:556, 180:490] = r[215:556, 180:490]
out[455:556, 180:288] = 0  # un bout de sa joue
# le bas de la tige et le panneton : l'or seulement, sur la patte brune
bas = r[728:862, 300:450]
hsv = cv2.cvtColor(bas[:, :, :3].astype(np.uint8), cv2.COLOR_BGR2HSV)
m = ((hsv[:, :, 0] >= 14) & (hsv[:, :, 0] <= 36) & (hsv[:, :, 2] >= 112)).astype(np.uint8)
m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(m)
m = (lab == 1 + int(np.argmax(st[1:, 4]))).astype(np.float32)
m = cv2.GaussianBlur(m, (0, 0), 1.6)[:, :, None]
out[728:862, 300:450] = np.dstack([bas[:, :, :3] * m, 255 * m[:, :, 0]])
bas0 = out[728:862, 300:450].copy()
# la tige entre les deux : la dernière ligne nette, étirée jusqu'à la première ligne du bas
l0 = r[535:552, 308:392].mean(0)
g0 = np.where(l0[:, 3] > 128)[0]; x0, x1 = 308 + g0[0], 308 + g0[-1]
h = np.where(out[731, 300:384, 3] > 128)[0]; y0, y1 = 300 + h[0], 300 + h[-1]
for y in range(548, 756):
    t = np.clip((y - 556) / (730 - 556), 0, 1); d, f = x0 + (y0 - x0) * t, x1 + (y1 - x1) * t
    xs = np.arange(300, 400, dtype=np.float32); src = (xs - d) / (f - d) * (g0[-1] - g0[0]) + g0[0]
    ligne = cv2.remap(l0[None].astype(np.float32), src[None].astype(np.float32), np.zeros((1, 100), np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)[0]
    k = np.clip((y - 548) / 8, 0, 1)
    out[y, 300:400] = out[y, 300:400] * (1 - k) + ligne * k if y < 556 else ligne
    # le raccord avec le bas se fond
    if y >= 728: out[y, 300:400] = ligne * (756 - y) / 28 + bas0[y - 728, :100] * (y - 728) / 28
    if y >= 728: out[y, 374:400] = np.maximum(out[y, 374:400], bas0[y - 728, 74:100])
al = np.clip(out[:, :, 3:], 0, 255); c = np.where(al > 0, out[:, :, :3] * 255 / np.maximum(al, 1), 0)
z = np.dstack([np.clip(c, 0, 255), al]).astype(np.uint8)[205:870, 175:495]
z = cv2.resize(z, None, fx=.42, fy=.42, interpolation=cv2.INTER_AREA)
cv2.imwrite('public/art/accueil/cle-or.webp', z, [cv2.IMWRITE_WEBP_QUALITY, 92]); print(z.shape, x0, x1, y0, y1)
