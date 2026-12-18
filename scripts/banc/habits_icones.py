"""La garde-robe du compagnon, bien détourée (Elisa, 18 déc. : « il reste la garde-robe à bien détourer »).

Les quatre habits (public/art/habit-*.webp) avaient été découpés au plus juste de leur ombre (habits_animaux.py, par
GrabCut) : un bord en escalier, et par endroits le liseré clair du fond blanc d'origine. On les redétoure :
- d'après leur image d'origine sur fond blanc (git : 987f4f6, avant le nettoyage), grossie trois fois et passée dans
  un modèle de détourage (rembg, isnet-general-use, avec « alpha matting ») : un bord doux, de vraies couleurs au bord ;
- sans leur ombre : on ne garde que ce qui est dans l'habit déjà nettoyé (un pixel de marge, adoucie) ;
- l'habit reste à sa place dans son image de 320, là où lib/habitsAnimaux.ts (OBJET) le pose sur l'animal ;
- et son icône pour les boutiques : l'habit seul, recadré et centré dans un carré (public/art/habit-*-icone.webp),
  comme les coussins et les jouets ; avant, la boutique montrait l'image entière, l'habit petit et tout en bas.
  pip install rembg onnxruntime
  python3 scripts/banc/habits_icones.py            # planche de contrôle : /tmp/t/banc/habits-icones.png
  python3 scripts/banc/habits_icones.py --ecrire   # écrit les images (une seule fois : ensuite, l’habit nettoyé est celui-ci)
"""
import io
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

RACINE = Path(__file__).resolve().parents[2]
ART = RACINE / 'public/art'
ORIGINE = '987f4f6'   # les habits sur fond blanc, avec leur ombre, avant habits_animaux.py
HABITS = ['noeud', 'bandana', 'bonnet', 'pull']
MARGE = 0.07   # autour de l'habit, dans son icône


def origine(n: str) -> Image.Image:
    octets = subprocess.run(['git', 'show', f'{ORIGINE}:public/art/habit-{n}.webp'], cwd=RACINE, capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(octets)).convert('RGBA')


def reduire(rgba: np.ndarray, taille: int) -> np.ndarray:
    """Réduit une image détourée sans halo : couleurs prémultipliées par leur opacité."""
    a = rgba[..., 3:4].astype(np.float32) / 255
    pre = np.concatenate([rgba[..., :3].astype(np.float32) * a, a * 255], axis=-1)
    pre = cv2.resize(pre, (taille, taille), interpolation=cv2.INTER_AREA)
    al = pre[..., 3:4]
    rgb = np.where(al > 0.5, pre[..., :3] * 255 / np.maximum(al, 1e-3), 0)
    return np.dstack([np.clip(rgb, 0, 255), np.clip(al[..., 0], 0, 255)]).astype(np.uint8)


def doux(masque: np.ndarray) -> np.ndarray:
    """Un masque net, au contour anticrénelé (vu quatre fois plus grand, adouci, ramené)."""
    h, w = masque.shape
    g = cv2.resize(masque.astype(np.uint8) * 255, (w * 4, h * 4), interpolation=cv2.INTER_LINEAR)
    g = np.where(cv2.GaussianBlur(g, (0, 0), 2.4) > 127, 255, 0).astype(np.uint8)
    return cv2.resize(g, (w, h), interpolation=cv2.INTER_AREA)


def redetourer(n: str, session) -> np.ndarray:
    from rembg import remove
    o = origine(n)
    blanc = Image.new('RGBA', o.size, (255, 255, 255, 255))
    blanc.alpha_composite(o)
    grand = blanc.convert('RGB').resize((960, 960), Image.LANCZOS)
    r = remove(grand, session=session, alpha_matting=True, alpha_matting_foreground_threshold=240,
               alpha_matting_background_threshold=15, alpha_matting_erode_size=6)
    r = reduire(np.asarray(r.convert('RGBA')), 320)
    # sans son ombre : seulement ce qui est dans l'habit déjà nettoyé, un pixel de marge
    net = np.asarray(Image.open(ART / f'habit-{n}.webp').convert('RGBA'))[..., 3] > 127
    borne = doux(ndimage.binary_dilation(ndimage.binary_fill_holes(net), iterations=1))
    alpha = np.minimum(r[..., 3], borne)
    # un seul morceau (une miette de fond détachée part) ; sans trous
    plein = alpha > 127
    lab, k = ndimage.label(plein)
    if k > 1:
        garde = lab == 1 + int(np.argmax(ndimage.sum(plein, lab, range(1, k + 1))))
        alpha = np.where(ndimage.binary_dilation(garde, iterations=2), alpha, 0).astype(np.uint8)
    # la couleur du bord : celle de l'habit juste à côté (plus de blanc mêlé dans les pixels à demi transparents)
    rgb = r[..., :3].copy()
    coeur = alpha > 245
    _, (iy, ix) = ndimage.distance_transform_edt(~coeur, return_indices=True)
    bord = ~coeur
    rgb[bord] = rgb[iy[bord], ix[bord]]
    return np.dstack([rgb, alpha]).astype(np.uint8)


def icone(im: np.ndarray) -> np.ndarray:
    ys, xs = np.where(im[..., 3] > 8)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    objet = im[y0:y1, x0:x1]
    cote = int(round(max(x1 - x0, y1 - y0) * (1 + 2 * MARGE)))
    toile = np.zeros((cote, cote, 4), np.uint8)
    ox, oy = (cote - (x1 - x0)) // 2, (cote - (y1 - y0)) // 2
    toile[oy:oy + (y1 - y0), ox:ox + (x1 - x0)] = objet
    return toile


def planche(lignes):
    out = Image.new('RGB', (3 * 330, len(lignes) * 330), 'white')
    for r, ligne in enumerate(lignes):
        for c, x in enumerate(ligne):
            fond = Image.new('RGBA', (320, 320), (34, 30, 52, 255))
            t = Image.fromarray(x)
            if t.size != (320, 320):
                t = Image.fromarray(reduire(np.asarray(t), 320)) if t.size[0] > 320 else t.resize((320, 320), Image.LANCZOS)
            fond.alpha_composite(t)
            out.paste(fond.convert('RGB'), (c * 330, r * 330))
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    out.save('/tmp/t/banc/habits-icones.png')


def main():
    from rembg import new_session
    ecrire = '--ecrire' in sys.argv
    session = new_session('isnet-general-use')
    lignes, sorties = [], []
    for n in HABITS:
        avant = np.asarray(Image.open(ART / f'habit-{n}.webp').convert('RGBA'))
        net = redetourer(n, session)
        ic = icone(net)
        lignes.append((avant, net, ic))
        sorties.append((n, net, ic))
    planche(lignes)
    if ecrire:
        for n, net, ic in sorties:
            Image.fromarray(net).save(ART / f'habit-{n}.webp', 'WEBP', quality=92, method=6, exact=False)
            Image.fromarray(ic).save(ART / f'habit-{n}-icone.webp', 'WEBP', quality=92, method=6)
            print('écrit', f'habit-{n}.webp', f'habit-{n}-icone.webp', ic.shape[:2])


if __name__ == '__main__':
    main()
