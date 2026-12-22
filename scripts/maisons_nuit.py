# Les maisons la nuit, pour « La maison s'éveille » (src/screens/Eveil.tsx) : chaque maison éteinte (public/art/nuit/),
# et ses fenêtres allumées à part, une par une (leur place est écrite dans src/lib/fenetres.ts). Ce sont les images de
# jour, teintées : rien n'est redessiné. Usage : python3 scripts/maisons_nuit.py
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

R = os.path.join(os.path.dirname(__file__), '..', 'public', 'art')
S = os.path.join(R, 'nuit')
os.makedirs(S, exist_ok=True)


def nuit(im, k=(0.40, 0.35, 0.66), plancher=(8, 5, 26)):
    a = np.asarray(im).astype(float)
    l = a[..., :3] @ [0.3, 0.59, 0.11]
    g = a[..., :3] * 0.62 + l[..., None] * 0.38
    a[..., :3] = np.clip(g * k + plancher, 0, 255)
    return Image.fromarray(a.astype('uint8'), 'RGBA')


# Les vitres, relevées sur les images (en % : gauche, haut, droite, bas, arrondi du haut) ; la lanterne, ses deux faces.
VITRES = {
    'maison-maison': [(32.4, 40.7, 41.4, 50.8, 2), (53.6, 40.7, 62.8, 50.8, 2), (20.4, 63.9, 33.8, 77.8, 2.6), (64.6, 63.9, 78, 77.8, 2.6)],
    'maison-appartement': [(34, 21.6, 45, 30.4, 2.4), (60, 21.5, 70.2, 33.3, 2), (34, 46.3, 45, 58, 2.4), (60, 46.3, 70.2, 57.8, 2), (31.2, 71.5, 40.4, 81.6, 1.6), (66, 71.5, 74.6, 81.6, 1.6)],
    'maison-chalet': [(35.8, 39, 44, 49, 3.6), (54, 39, 62.4, 49, 3.6), (60.8, 62.4, 71.6, 74.2, 3.4)],
    'deco-lanterne': [[(30, 36.4), (48.4, 39.4), (48.6, 61.6), (33.4, 58.6)], [(54.8, 40), (70.2, 35.8), (67.6, 59.6), (54.8, 61.6)]],
}


def masque(nom, L, H):
    """Les vitres de cette image, pleines (croisillons compris), avec leur haut arrondi."""
    g = Image.new('L', (L, H))
    d = ImageDraw.Draw(g)
    for v in VITRES[nom]:
        if isinstance(v, list):
            d.polygon([(x * L / 100, y * H / 100) for x, y in v], fill=255)
            continue
        x0, y0, x1, y1, r = v
        d.rounded_rectangle([x0 * L / 100, y0 * H / 100, x1 * L / 100, y1 * H / 100], r * L / 100, fill=255)
        d.rectangle([x0 * L / 100, (y0 + y1) / 2 * H / 100, x1 * L / 100, y1 * H / 100], fill=255)
    return np.asarray(g) > 0


for nom, taille in [('maison-maison', 700), ('maison-appartement', 700), ('maison-chalet', 700), ('deco-lanterne', 300)]:
    im = Image.open(f'{R}/{nom}.webp').convert('RGBA')
    if nom == 'deco-lanterne':
        # son halo de jour (un carré presque transparent) s'en va : la nuit, elle a le sien
        al = np.asarray(im)[..., 3]
        im.putalpha(Image.fromarray(np.where(al < 200, 0, al).astype('uint8')))
    L, H = im.size
    garde = masque(nom, L, H)
    # éteinte : la même, et ses vitres d'un bleu de nuit
    sombre = np.asarray(nuit(im)).astype(float)
    doux = np.asarray(Image.fromarray((garde * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(float)[..., None] / 255
    lum = (np.asarray(im)[..., :3].astype(float) @ [0.3, 0.59, 0.11])[..., None] / 255
    froid = np.array([58, 48, 122]) * (0.55 + lum * 0.55)
    sombre[..., :3] = sombre[..., :3] * (1 - doux) + froid * doux
    Image.fromarray(sombre.astype('uint8'), 'RGBA').resize((taille, taille), Image.LANCZOS).save(f'{S}/{nom}.webp', quality=86, method=6)
    # allumées : les vitres seules, avec leur halo sur le cadre
    al = Image.fromarray((ndimage.binary_dilation(garde, iterations=5) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(4))
    clair = im.copy()
    clair.putalpha(Image.fromarray(np.minimum(np.asarray(al), np.asarray(im)[..., 3])))
    clair.resize((taille, taille), Image.LANCZOS).save(f'{S}/{nom}-vitres.webp', quality=88, method=6)
nuit(Image.open(f'{R}/accueil/ile.webp').convert('RGBA'), (0.34, 0.36, 0.60)).save(f'{S}/ile.webp', quality=86, method=6)
for f in ('deco-arbre', 'deco-fleurs'):
    nuit(Image.open(f'{R}/{f}.webp').convert('RGBA')).save(f'{S}/{f}.webp', quality=84, method=6)
