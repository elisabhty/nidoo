"""L'ombre du biscuit porte-bonheur, dans ses images (comme jeu-biscuit-panda-ombre.webp).

Un drop-shadow en CSS sur une image animée se coupait net au bord de l'image sur l'iPhone : on voyait son rectangle
(Elisa, 25 déc. : « le fond est visible du biscuit »). Ici, l'ombre est peinte une fois pour toutes, avec une marge
transparente assez grande, la même des deux côtés : le biscuit garde sa place et son centre (src/components/biscuits.css).
Usage : python3 scripts/biscuits_ombre.py
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ART = Path(__file__).resolve().parent.parent / 'public/art'
BRUN = (120, 50, 10)


def ombrer(im: Image.Image, mx: int, my: int, bas: int, flou: float, force: float) -> Image.Image:
    fond = Image.new('RGBA', (im.width + 2 * mx, im.height + 2 * my))
    pose = fond.copy()
    pose.paste(im, (mx, my))
    a = Image.new('L', fond.size)
    a.paste(im.getchannel('A'), (mx, my + bas))
    a = np.asarray(a.filter(ImageFilter.GaussianBlur(flou))).astype(float) * force
    ombre = Image.new('RGBA', fond.size, BRUN + (0,))
    ombre.putalpha(Image.fromarray(np.round(a).astype('uint8')))
    return Image.alpha_composite(ombre, pose)


def garder(im: Image.Image, nom: str) -> None:
    im.save(ART / nom, quality=90, alpha_quality=100, method=6, exact=False)
    print(nom, im.size, (ART / nom).stat().st_size // 1024, 'Ko')


# entier et fendu, à la même place l'un que l'autre (à l'écran : 14 px plus bas, flou de 9 px)
for nom in ('jeu-biscuit', 'jeu-biscuit-fendu'):
    garder(ombrer(Image.open(ART / f'{nom}.webp').convert('RGBA'), 56, 84, 28, 18, 0.26), f'{nom}-ombre.webp')
# les deux moitiés, chacune avec son ombre entière (découpées en CSS, elles la coupaient)
ouvert = Image.open(ART / 'jeu-biscuit-ouvert.webp').convert('RGBA')
for cote, (x0, x1) in {'gauche': (0, 350), 'droite': (350, ouvert.width)}.items():
    moitie = Image.new('RGBA', ouvert.size)
    moitie.paste(ouvert.crop((x0, 0, x1, ouvert.height)), (x0, 0))
    garder(ombrer(moitie, 48, 72, 23, 15.6, 0.22), f'jeu-biscuit-{cote}-ombre.webp')
