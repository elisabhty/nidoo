"""Les dessins fixes des compagnons (public/art/pet-<espèce>.webp), au propre (Elisa, 22 déc. : « le détourage… on a
beaucoup de défauts ») :
- ce qui restait de leur ombre au sol (un voile gris-lavande sous la queue du renard, sous les pattes du hibou…), et
  la ligne déchiquetée sous leurs pattes : parties, le bas des pattes redevient rond ;
- le bord : lissé (il était en escalier), et de la couleur du pelage juste à l'intérieur (il était mêlé du blanc de la
  planche d'origine : un fil clair tout autour dès que le fond est sombre).
  python3 scripts/banc/animaux_propres.py [--ecrire]     # sans --ecrire : /tmp/t/banc/animaux-propres.png
À lancer une seule fois sur une image neuve ; relancé, il ne change presque rien."""
import sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent))
from detourage import plus_proche  # noqa: E402

ART = ICI.parents[1] / 'public/art'
ESPECES = ['chat', 'chien', 'hibou', 'koala', 'lapin', 'panda', 'pingouin', 'renard']
LUM = np.array([0.3, 0.59, 0.11], np.float32)


def el(n):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def plus_gros(m):
    n, etiq, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=4)
    return etiq == 1 + int(np.argmax(st[1:, 4])) if n > 2 else m


# où il en reste : x0, x1, y0, y1 (dans l'image de 400 px), et la saturation au-dessous de laquelle c'est de l'ombre
# (le pelage, à ces endroits, est franchement coloré)
OMBRES = {
    'chat': [(40, 119, 354, 392, 0.36), (119, 129, 372, 392, 0.25)],
    'chien': [(20, 90, 350, 392, 0.27), (320, 392, 350, 392, 0.27)],
    'hibou': [(60, 122, 352, 392, 0.44), (285, 340, 352, 392, 0.44)],
    'pingouin': [(70, 108, 360, 392, 0.46), (292, 330, 345, 392, 0.42)],
    'renard': [(50, 138, 350, 392, 0.37)],
    'panda': [(56, 92, 372, 392, 0.3), (312, 335, 372, 392, 0.3)],
}


# des pointes à raboter (un bout de fond resté accroché) : x0, x1, y0, y1
POINTES = {'koala': [(318, 345, 300, 336), (66, 100, 366, 392)]}


def ombre(c, a, espece):
    """Le reste d'ombre : pâle et presque gris, là où le pelage est coloré."""
    h, w = a.shape
    yy, xx = np.mgrid[0:h, 0:w]
    lum = c @ LUM
    sat = (c.max(-1) - c.min(-1)) / np.maximum(c.max(-1), 1)
    m = np.zeros((h, w), bool)
    for x0, x1, y0, y1, s in OMBRES.get(espece, []):
        m |= (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1) & (sat < s) & (lum > (52 if espece == 'panda' else 84)) & (a > 0)
    return cv2.dilate(m.astype(np.uint8), el(3)) > 0


def propre(im, espece):
    c = im[..., :3].astype(np.float32)
    a = im[..., 3].astype(np.float32)
    h, w = a.shape
    bas = np.nonzero(a.max(axis=1) > 128)[0][-1]
    # à 4 × : le contour se lisse mieux
    a = np.where(ombre(c, a, espece), 0, a)
    m = ~plus_gros(~plus_gros(a > 110))  # d'un seul tenant, et sans trou
    a = np.where(m, np.maximum(a, 255 * (cv2.erode(m.astype(np.uint8), el(3)) > 0)), a)
    g = cv2.resize(np.where(m, np.maximum(a, 0), np.minimum(a, 60)).astype(np.float32), (w * 4, h * 4), interpolation=cv2.INTER_CUBIC) / 255
    net = (cv2.GaussianBlur(g, (0, 0), 4.2) > 0.5).astype(np.uint8)
    # le bas : ce qui est mince (la ligne d'ombre, ses franges) part, le dessous des pattes s'arrondit
    y0 = (bas - 26) * 4
    b = np.pad(net[y0:], ((0, 60), (0, 0)))
    o = cv2.morphologyEx(b, cv2.MORPH_OPEN, el(29))
    o = cv2.morphologyEx(np.pad(o, 40), cv2.MORPH_CLOSE, el(13))[40:-40, 40:-40]
    r = 10 * 4
    net[y0 + r:] = o[r : net.shape[0] - y0]
    joint = net[y0 : y0 + r]
    joint &= np.maximum(o[:r], (np.arange(r) < r // 2).astype(np.uint8)[:, None])
    for x0, x1, py0, py1 in POINTES.get(espece, []):
        z = net[py0 * 4 : py1 * 4, x0 * 4 : x1 * 4]
        z &= cv2.morphologyEx(net, cv2.MORPH_OPEN, el(61))[py0 * 4 : py1 * 4, x0 * 4 : x1 * 4]
    net = plus_gros(net > 0).astype(np.float32)
    # rentré d'un demi-pixel : le mélange avec le blanc reste dehors
    d = cv2.GaussianBlur(net, (0, 0), 3.4)
    net = np.clip((d - 0.52) / 0.3, 0, 1)
    na = cv2.resize(net, (w, h), interpolation=cv2.INTER_AREA)
    # la couleur du bord : celle du pelage, juste à l'intérieur
    dedans = cv2.distanceTransform((na > 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    coeur = dedans > 3.2
    ref, _ = plus_proche(cv2.GaussianBlur(c, (0, 0), 0.8), coeur)
    ref = cv2.blur(ref, (3, 3))
    lc, lr = c @ LUM, ref @ LUM
    clair = np.clip((lc - lr - 3) / 14, 0, 1)
    k = np.clip((3.6 - dedans) / 1.8, 0, 1)
    k = np.maximum(clair * k, np.clip((1.3 - dedans) / 0.8, 0, 1))
    nc = c + (ref - c) * k[..., None]
    loin, _ = plus_proche(nc, na > 0.6)
    nc = np.where((na > 0.3)[..., None], nc, loin)
    out = np.dstack([np.clip(nc, 0, 255), na * 255]).round().astype(np.uint8)
    # loin du bord, rien : une image plus légère
    out[cv2.dilate((na > 0).astype(np.uint8), el(7)) == 0] = 0
    return out


if __name__ == '__main__':
    ecrire = '--ecrire' in sys.argv
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    P = Image.new('RGB', (4 * 500, 4 * 500))
    for i, e in enumerate(ESPECES):
        f = ART / f'pet-{e}.webp'
        im = np.asarray(Image.open(f).convert('RGBA'))
        n = propre(im, e)
        for j, v in enumerate((im, n)):
            q = Image.fromarray(v).resize((500, 500), Image.LANCZOS)
            fond = Image.new('RGB', (500, 500), (24, 22, 48) if i < 4 or True else (250, 246, 240))
            fond.paste(q, (0, 0), q)
            P.paste(fond, ((i % 4) * 500, (i // 4) * 1000 + j * 500))
        if ecrire:
            Image.fromarray(n).save(f, 'WEBP', quality=92, method=6, alpha_quality=100, exact=True)
            print(e, f.stat().st_size)
    P.save('/tmp/t/banc/animaux-propres.png')
