"""Le pull des compagnons sans bras (chat, chien, lapin, renard, panda, koala) : un pull sans manches, à leur largeur.
Jusqu'ici on montrait le milieu du pull (ses sept dixièmes, d'un trait droit de chaque côté) : un plastron plus étroit
que l'animal, avec au bord la couture sombre de l'emmanchure (Elisa, 18 déc. : « pareil pour les animaux »).
public/art/habit-pull-corps.webp est le même pull, sans ses manches, dont le tricot continue jusqu'aux bords de
l'image : on ne le découpe plus qu'à la forme du corps (pet-<espèce>-corps.webp), il en fait le tour.
- entre les deux emmanchures (XA, XB), rien ne change : le col, les torsades, l'écusson, le bord-côte ;
- à gauche, le tricot continue en miroir ; à droite, il reprend celui de gauche (pas le miroir : l'écusson à la patte,
  qui est à droite, s'y serait dédoublé) ; la jonction est fondue sur quelques pixels ;
- une ligne n'est prolongée que si le pull y arrive jusqu'à l'emmanchure (pas le col, plus étroit).
  python3 scripts/banc/pull_corps.py            # planche : /tmp/t/banc/pull-corps.png
  python3 scripts/banc/pull_corps.py --ecrire   # écrit public/art/habit-pull-corps.webp"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

ART = Path(__file__).resolve().parents[2] / 'public/art'
XA, XB = 92, 238      # à l'intérieur des emmanchures et de leur ombre (image de 320) ; l'écusson finit à 235
Y0 = 118              # la ligne des épaules : au-dessus, il n'y a que le col
YM = 150              # au-dessus de cette ligne, le tricot repris vient de plus bas (pas l'ombre ni les côtes du col)
FONDU = 6

def sans_manches(im):
    h, w = im.shape[:2]
    out = im.copy()
    # jusqu'où descend le bord-côte à l'emmanchure : la dernière ligne prolongée
    y1 = int(np.where(im[:, XA + 6, 3] > 200)[0].max())
    for y in range(Y0, y1 + 1):
        ys = y if y >= YM else min(h - 1, 2 * YM - y)             # d'où vient le tricot repris
        for x in range(XA - 1, -1, -1):
            out[y, x, :3] = im[ys, min(2 * XA - x, 176), :3]     # à gauche : en miroir (sans aller jusqu'à l'écusson)
            out[y, x, 3] = 255
        for x in range(XB + 1, w):
            out[y, x, :3] = im[ys, XA + (x - XB), :3]            # à droite : le tricot de gauche, repris
            out[y, x, 3] = 255
        for k in range(1, FONDU + 1):                            # les jonctions, fondues
            t = k / (FONDU + 1)
            out[y, XB + k, :3] = (out[y, XB + k, :3] * t + im[y, XB, :3] * (1 - t)).astype(np.uint8)
            if ys != y:
                out[y, XA - k, :3] = (out[y, XA - k, :3] * t + im[y, XA, :3] * (1 - t)).astype(np.uint8)
    # le haut et le bas du tricot prolongé : un bord adouci
    for cols in (slice(0, XA), slice(XB + 1, w)):
        out[Y0 - 1, cols, :3] = out[Y0, cols, :3]
        out[Y0 - 1, cols, 3] = 128
        out[y1 + 1, cols, :3] = out[y1, cols, :3]
        out[y1 + 1, cols, 3] = 128
        out[y1 + 2:, cols, 3] = 0
    # (au-dessus des épaules, hors du col, il ne reste rien des manches : elles commençaient plus bas)
    return out

if __name__ == '__main__':
    im = np.array(Image.open(ART / 'habit-pull.webp').convert('RGBA'))
    neuf = sans_manches(im)
    o = Image.new('RGB', (1280, 640), (124, 92, 255))
    for i, x in enumerate((im, neuf)):
        t = Image.new('RGBA', (320, 320), (124, 92, 255, 255))
        t.alpha_composite(Image.fromarray(x))
        o.paste(t.convert('RGB').resize((640, 640), Image.LANCZOS), (i * 640, 0))
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    o.save('/tmp/t/banc/pull-corps.png')
    if '--ecrire' in sys.argv:
        Image.fromarray(neuf).save(ART / 'habit-pull-corps.webp', 'WEBP', quality=92, method=6, exact=True)
        print('écrit public/art/habit-pull-corps.webp')
