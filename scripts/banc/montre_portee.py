"""La montre, portée (public/art/persos/acc-montre.webp) : un bracelet de cuir qui fait le tour du poignet, le cadran
dessus (Elisa, 22 déc. 2026 : « on a beaucoup de défauts avec les habits »). L'image d'avant était la montre de la
boutique, vue de côté et refermée sur du vide. Le cuir et le cadran viennent de cette image-là (git : 9eeda5e).
  python3 scripts/banc/montre_portee.py"""
import io
import subprocess
from pathlib import Path
import numpy as np
import cv2
from PIL import Image

RACINE = Path(__file__).resolve().parents[2]
F = 'public/art/persos/acc-montre.webp'
im = np.asarray(Image.open(io.BytesIO(subprocess.run(['git', 'show', f'9eeda5e:{F}'], cwd=RACINE, capture_output=True, check=True).stdout)).convert('RGBA')).astype(np.float32)
W, H = 300, 190
# le cuir : un morceau du bracelet, tourné et répété en miroir
cuir = cv2.rotate(im[492:600, 88:204, :3], cv2.ROTATE_90_CLOCKWISE)
cuir = np.concatenate([cuir, cuir[:, ::-1], cuir, cuir[:, ::-1]], axis=1)[:, :W]
cuir = cv2.resize(cuir, (W, 116))
x = (np.arange(W) - W / 2) / (W / 2)
# rond comme un poignet : plus sombre aux deux bords, un peu plus clair au milieu ; et légèrement creusé
ombre = 1.08 - 0.5 * np.abs(x) ** 3
bande = np.zeros((H, W, 4), np.float32)
yy = np.mgrid[0:H, 0:W][0].astype(np.float32)
haut = (H - 116) / 2 + 8 * (1 - x**2) - 4
v = yy - haut[None]
mx = np.tile(np.arange(W, dtype=np.float32)[None], (H, 1))
bande[..., :3] = cv2.remap(cuir.astype(np.float32), mx, np.clip(v, 0, 115).astype(np.float32), cv2.INTER_LINEAR) * ombre[None, :, None]
bord = np.clip(np.minimum(v, 115 - v) / 9, 0, 1)
bande[..., :3] *= (0.72 + 0.28 * bord)[..., None]
bande[..., 3] = 255 * np.clip(np.minimum(v, 115 - v) + 0.5, 0, 1)
# les coins, arrondis
cx = np.clip((np.abs(mx - W / 2) - (W / 2 - 16)) / 16, 0, 1)
bande[..., 3] *= np.clip((1.02 - np.sqrt(cx**2 + (np.clip((np.abs(v - 57.5) - 40) / 18, 0, 1)) ** 2)) * 12, 0, 1)
# le cadran : l'ovale de la montre d'origine, remis rond, tourné comme on la porte
yy2, xx2 = np.mgrid[0:717, 0:514]
ov = np.clip((1 - np.sqrt(((xx2 - 145) / 141) ** 2 + ((yy2 - 326) / 151) ** 2)) * 60, 0, 1)
D = 178
c = im[175:477, 4:286].copy()
c[..., 3] = 255 * ov[175:477, 4:286]
c[..., :3] *= c[..., 3:] / 255
c = cv2.resize(c, (D, D), interpolation=cv2.INTER_AREA)
c[..., :3] = np.where(c[..., 3:] > 1, c[..., :3] * 255 / np.maximum(c[..., 3:], 1), 0)
x0, y0 = (W - D) // 2, (H - D) // 2
# son ombre sur le cuir
om = np.zeros((H, W), np.float32)
om[y0:y0 + D, x0:x0 + D] = c[..., 3] / 255
om = cv2.GaussianBlur(np.roll(om, 5, 0), (0, 0), 6) * 0.45
bande[..., :3] *= (1 - om)[..., None]
a = c[..., 3:] / 255
z = bande[y0:y0 + D, x0:x0 + D]
s = a + z[..., 3:] / 255 * (1 - a)
z[..., :3] = (c[..., :3] * a + z[..., :3] * z[..., 3:] / 255 * (1 - a)) / np.maximum(s, 1e-3)
z[..., 3:] = s * 255
Image.fromarray(np.clip(bande, 0, 255).round().astype(np.uint8)).save(RACINE / F, 'WEBP', quality=92, method=6, alpha_quality=100)

# le nœud, sans l'épingle à cheveux qui dépassait à droite (« ρ »)
F2 = 'public/art/persos/acc-noeud.webp'
n = np.asarray(Image.open(io.BytesIO(subprocess.run(['git', 'show', f'9eeda5e:{F2}'], cwd=RACINE, capture_output=True, check=True).stdout)).convert('RGBA')).copy()
n[:, 243:, 3] = 0
q = cv2.morphologyEx(np.pad((n[..., 3] > 128).astype(np.uint8), 20), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))[20:-20, 20:-20]
k, et, st, _ = cv2.connectedComponentsWithStats(q)
q = (et == 1 + int(np.argmax(st[1:, 4]))).astype(np.float32)
q = np.clip((cv2.GaussianBlur(q, (0, 0), 2) - 0.45) / 0.35, 0, 1)
n[..., 3] = np.minimum(n[..., 3], (q * 255).round()).astype(np.uint8)
Image.fromarray(n).save(RACINE / F2, 'WEBP', quality=92, method=6, alpha_quality=100, exact=True)
