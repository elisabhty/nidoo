# La porte qui s'ouvre (Elisa, 25 déc. : « Mochi tourne la clé, la porte s'ouvre, les proches apparaissent ») : le battant de
# chaque maison, découpé dans son dessin de jour, et l'entrée chaude qu'on voit derrière. Écrit public/art/nuit/porte-*.webp,
# public/art/nuit/entree-*.webp et src/lib/maisonPorte.ts (où elle est, de quel côté elle tourne).
# Usage : python3 scripts/porte_maison.py
import cv2, numpy as np
# en % du dessin : gauche, droite, haut de l'arche, bas, hauteur de l'arrondi ; la poignée est de l'autre côté de la charnière
P = {'maison': (41.35, 56.35, 65.7, 88.7, 8.4, 'gauche'), 'appartement': (47.45, 58.9, 73.35, 91.3, 8.0, 'gauche'), 'chalet': (36.75, 51.1, 63.55, 85.35, 8.9, 'droite')}
# la poignée (x, y), et la marche où Mochi s'assoit (y)
POIGNEE = {'maison': (53.4, 77.8), 'appartement': (57, 83), 'chalet': (39.2, 75.4)}; MARCHE = {'maison': 91, 'appartement': 94.5, 'chalet': 88}
F, lignes = 4, []
for t, (g, d, h, b, ry, ch) in P.items():
    im = cv2.imread(f'public/art/maison-{t}.webp', cv2.IMREAD_UNCHANGED); N = im.shape[0]; u = N / 100
    x0, y0, x1, y1 = int(g * u) - 2, int(h * u) - 2, int(np.ceil(d * u)) + 2, int(np.ceil(b * u)) + 1
    H, L = y1 - y0, x1 - x0
    yy, xx = (np.mgrid[0:H * F, 0:L * F] + .5) / F; xx += x0; yy += y0
    cx, rx = (g + d) / 2 * u, (d - g) / 2 * u; cy = (h + ry) * u
    dans = (np.abs(xx - cx) <= rx) & (yy <= b * u) & ((yy >= cy) | (((xx - cx) / rx) ** 2 + ((yy - cy) / (ry * u)) ** 2 <= 1))
    a = cv2.resize(dans.astype(np.float32), (L, H), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'public/art/nuit/porte-{t}.webp', np.dstack([im[y0:y1, x0:x1, :3], (a * 255).astype(np.uint8)]), [cv2.IMWRITE_WEBP_QUALITY, 92])
    # le même battant, la nuit : il s'entrouvre avant que la maison s'allume
    n = cv2.resize(cv2.imread(f'public/art/nuit/{t}.webp', cv2.IMREAD_UNCHANGED), (N, N), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'public/art/nuit/porte-{t}-nuit.webp', np.dstack([n[y0:y1, x0:x1, :3], (a * 255).astype(np.uint8)]), [cv2.IMWRITE_WEBP_QUALITY, 92])
    # l'entrée : une lumière de lampe au fond, le parquet, l'ombre de l'encadrement sur ses bords
    v, w = (np.mgrid[0:H, 0:L][0] + .5) / H, (np.mgrid[0:H, 0:L][1] + .5) / L
    lampe = np.exp(-(((w - .5) / .5) ** 2 + ((v - .5) / .42) ** 2))[..., None]
    c = np.array([92, 160, 236], np.float32) * (1 - lampe) + np.array([214, 243, 255], np.float32) * lampe
    sol = np.clip((v - .84) / .05, 0, 1)[..., None]; c = c * (1 - sol) + (np.array([88, 138, 206], np.float32) + lampe * 46) * sol
    bord = np.clip(cv2.distanceTransform((a > .5).astype(np.uint8), cv2.DIST_L2, 5) / (L * .13), 0, 1)[..., None]
    c *= .72 + .28 * bord ** .7
    cv2.imwrite(f'public/art/nuit/entree-{t}.webp', np.dstack([c.clip(0, 255), a * 255]).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
    lignes.append(f"  {t}: {{ x: {x0 / u:.2f}, y: {y0 / u:.2f}, l: {L / u:.2f}, h: {H / u:.2f}, charniere: '{ch}', poignee: [{POIGNEE[t][0]}, {POIGNEE[t][1]}], marche: {MARCHE[t]} }},")
open('src/lib/maisonPorte.ts', 'w').write("""// Écrit par scripts/porte_maison.py : où est la porte de chaque maison, en pour cent de son dessin (carré), et de quel côté
// elle tourne. Le battant : public/art/nuit/porte-<maison>.webp ; l'entrée derrière lui : entree-<maison>.webp.
import type { HouseType } from './types'

export type Porte = { x: number; y: number; l: number; h: number; charniere: 'gauche' | 'droite'; /** la poignée */ poignee: readonly [number, number]; /** la marche devant elle */ marche: number }
export const PORTES: Record<HouseType, Porte> = {
""" + '\n'.join(lignes) + '\n}\n')
# la clé couchée, l'anneau à gauche et les dents en avant : elle entre dans la serrure
from PIL import Image
Image.open('public/art/accueil/cle-or.webp').convert('RGBA').rotate(90, expand=True).resize((372, 179), Image.LANCZOS).save('public/art/accueil/cle-couchee.webp', quality=90)
