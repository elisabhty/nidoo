"""Les Mochi des catégories (Elisa, 2 janv. : « des icônes du panda Mochi avec une tonne de vêtements, un peu humoristique ») : découpe une
planche ElevenLabs à fond transparent (grille 3 x 3, ou 2 x 2) en carrés de 256 px, dans public/art/mochi.
usage : python3 scripts/mochis_planche.py planche.png nom1,nom2,…,nom9   (« - » : rien dans cette case)"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

T, MARGE = 256, 4
src, noms = sys.argv[1], sys.argv[2].split(',')
N = {9: 3, 4: 2}[len(noms)]  # 3 x 3, ou 2 x 2
im = np.array(Image.open(src).convert('RGBA')).astype(np.float32)
H, W = im.shape[:2]
im[..., 3] = np.where(im[..., 3] < 14, 0, im[..., 3])
# chaque morceau (le panda, une étincelle, un confetti) va dans la case où il est le plus
lab, n = ndimage.label(im[..., 3] > 40)
cases = np.minimum(np.arange(H) * N // H, N - 1)[:, None] * N + np.minimum(np.arange(W) * N // W, N - 1)[None, :]
compte = np.zeros((n + 1, N * N))
np.add.at(compte, (lab.ravel(), np.broadcast_to(cases, (H, W)).ravel()), 1)
case_de, taille = compte.argmax(1), compte.sum(1)
sortie = os.path.join(os.path.dirname(__file__), '..', 'public', 'art', 'mochi')
os.makedirs(sortie, exist_ok=True)
for k, nom in enumerate(noms):
    if nom == '-':
        continue
    l = [i for i in range(1, n + 1) if case_de[i] == k and taille[i] > (W / 1024) ** 2 * 14]
    m = np.isin(lab, l)
    proche = ndimage.binary_dilation(m, iterations=max(2, W // 400))
    a = im[..., 3] * proche
    ys, xs = np.where(m)
    y0, y1, x0, x1 = max(0, ys.min() - 2), min(H, ys.max() + 3), max(0, xs.min() - 2), min(W, xs.max() + 3)
    c = np.dstack([im[y0:y1, x0:x1, :3] * (a[y0:y1, x0:x1, None] / 255), a[y0:y1, x0:x1]])  # prémultiplié : pas de liseré sombre
    plans = [Image.fromarray(c[..., i], 'F') for i in range(4)]
    e = (T - 2 * MARGE) / max(c.shape[:2])
    d = (max(1, round(c.shape[1] * e)), max(1, round(c.shape[0] * e)))
    r = np.dstack([np.array(p.resize(d, Image.LANCZOS)) for p in plans])
    al = np.clip(r[..., 3:], 0, 255)
    rgb = np.clip(np.where(al > 0, r[..., :3] * 255 / np.maximum(al, 1), 0), 0, 255)
    im2 = Image.fromarray(np.dstack([rgb, al]).round().astype(np.uint8), 'RGBA')
    t = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    t.paste(im2, ((T - d[0]) // 2, (T - d[1]) // 2))
    t.save(os.path.join(sortie, f'{nom}.webp'), quality=86, method=6, exact=False)
print('ok', len([x for x in noms if x != '-']))
