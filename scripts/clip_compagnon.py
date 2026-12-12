"""Les compagnons en vrai mouvement (Elisa, 12 déc. 2026 : « le personnage il réagit pas. Normalement, on a fait des
vidéos où le personnage il joue et tout… avec ElevenLabs »).

Les vidéos sont sur ElevenLabs, dans le flow « NIDOO — Moka animé » : une par compagnon (Seedance Mini, puis Topaz
« plus net », 1920 px, 5 s), qui part de son dessin assis sur fond vert et y revient — le chien remue tout le corps,
tourne après sa queue et saute ; le chat s'étire, s'ébroue et saute ; le lapin fait un bond tordu de joie ; etc.

Même détourage que scripts/clip_panda.py (le fond vert retiré, l'image recadrée au plus juste, couleurs en haut et
transparence en bas d'une simple vidéo H.264, recomposée en WebGL par components/clipPanda.tsx). Où tombe son dessin
(public/art/pet-<espèce>.webp) dans la vidéo : on cale la boîte de ce qu'il a d'opaque sur celle de la 1re image.

Usage : python3 scripts/clip_compagnon.py <video.mp4> <espèce>
Écrit public/anim/compagnon-<espèce>.mp4 et met à jour src/lib/clipsCompagnon.json.
"""

import json
import os
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from clip_panda import ENTRE, RACINE, detourer, etaler, flou, fond_de, images, mesurer, sonder  # noqa: E402


VERT_DESSIN = 0.0
# la couleur moyenne de sa fourrure dans la 1re image (son vrai dessin) : la vidéo dérive ensuite (le koala gris, le
# panda et le pingouin blancs virent au rose-lavande), chaque image y est ramenée
REF = None


def vert_du_dessin(espece):
    """Le vert habituel de son dessin, sur le milieu du rouge et du bleu (son museau blanc, sa fourrure crème)."""
    im = np.asarray(Image.open(os.path.join(RACINE, 'public', 'art', f'pet-{espece}.webp')).convert('RGBA')).astype(np.float32)
    m = im[..., 3] > 200
    v = im[..., 1][m] - (im[..., 0][m] + im[..., 2][m]) / 2
    return float(max(0.0, np.percentile(v, 90)))


def init(v, ref):
    global VERT_DESSIN, REF
    VERT_DESSIN, REF = v, ref


def moyenne(c, a):
    # sur ce qu'il a de clair (le noir du panda ou du pingouin ne dit rien de la teinte)
    lum = c[..., 0] * 0.3 + c[..., 1] * 0.59 + c[..., 2] * 0.11
    m = a > 0.9
    if m.sum() < 50:
        return None
    m &= lum >= np.percentile(lum[m], 45)
    return np.array([np.mean(c[..., i][m]) for i in range(3)], np.float32)


def empiler(args):
    rgb, cadre, fondu = args
    x0, x1, y0, y1 = cadre
    brut = rgb[y0:y1, x0:x1].astype(np.float32)
    fond, fcb, fcr = fond_de(rgb)
    c, a = detourer(brut, fond, fcb, fcr)
    # le flou de mouvement à moitié transparent garde un reflet vert : là où il domine, c'est surtout du fond
    r0, g0, b0 = brut[..., 0], brut[..., 1], brut[..., 2]
    semi = a < 0.98
    vert = np.clip((g0 - np.maximum(r0, b0)) / 45, 0, 1)
    a = np.where(semi, a * (1 - vert), a)
    c[..., 1] = np.where(semi, np.minimum(c[..., 1], (c[..., 0] + c[..., 2]) / 2 + 12), c[..., 1])
    # quand il bouge vite (une oreille qui vole), le flou mêle sa fourrure au fond et sort vert olive, opaque : près
    # de ses bords, un pixel plus vert que rouge et bleu s'efface d'autant, et perd son vert. Aucun compagnon n'est vert
    bord = ndimage.binary_dilation(a < 0.5, iterations=14)
    exces = brut[..., 1] - np.maximum(brut[..., 0], brut[..., 2])
    a = np.where(bord, a * (1 - np.clip((exces - 10) / 30, 0, 1)), a)
    if REF is not None:
        moy = moyenne(c, a)
        if moy is not None:
            c = c * np.clip(REF / np.maximum(moy, 1), 0.8, 1.25)
    c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]))
    # la vidéo teinte aussi de vert le dedans de ses oreilles et le haut de sa tête : au-delà du vert que porte son
    # dessin (VERT_DESSIN, mesuré une fois), l'excès de vert sur le milieu du rouge et du bleu est retiré
    c[..., 1] = np.minimum(c[..., 1], (c[..., 0] + c[..., 2]) / 2 + VERT_DESSIN + 8)
    a = np.clip(flou(a, 1) * 1.02, 0, 1) * fondu
    c = etaler(c, a)
    ch, cw = a.shape
    pile = np.zeros((ch * 2 + ENTRE, cw, 3), np.uint8)
    pile[:ch] = np.clip(c, 0, 255).astype(np.uint8)
    pile[ch + ENTRE:] = (a * 255).astype(np.uint8)[..., None]
    return pile.tobytes()


def boite_dessin(espece):
    """Ce qu'il a d'opaque dans son dessin carré : gauche, haut, droite, bas, en proportion."""
    a = np.asarray(Image.open(os.path.join(RACINE, 'public', 'art', f'pet-{espece}.webp')).convert('RGBA'))[..., 3]
    ys, xs = np.nonzero(a > 20)
    n = a.shape[0]
    return xs.min() / n, ys.min() / n, (xs.max() + 1) / n, (ys.max() + 1) / n


def main():
    video, espece = sys.argv[1], sys.argv[2]
    w0, h0, fps = sonder(video)
    largeur = float(os.environ.get('LARGEUR', '900'))
    e = min(1.0, largeur / w0)
    w, h = int(round(w0 * e / 2) * 2), int(round(h0 * e / 2) * 2)

    with ProcessPoolExecutor(max_workers=os.cpu_count() or 2) as pool:
        boites = [b for b in pool.map(mesurer, images(video, w, h), chunksize=4) if b]
    premiere = boites[0]
    marge = 6
    x0 = max(0, min(b[0] for b in boites) - marge)
    x1 = min(w, max(b[1] for b in boites) + marge)
    y0 = max(0, min(b[2] for b in boites) - marge)
    y1 = min(h, max(b[3] for b in boites) + marge)

    # son dessin dans la vidéo : la boîte opaque de pet-<espèce>.webp posée sur celle de la 1re image
    fx0, fy0, fx1, fy1 = boite_dessin(espece)
    bx0, bx1, by0, by1 = premiere
    cote = ((bx1 - bx0) / (fx1 - fx0) + (by1 - by0) / (fy1 - fy0)) / 2
    dx, dy = (bx0 + bx1) / 2 - cote * (fx0 + fx1) / 2, by1 - cote * fy1
    # son dessin tout entier reste dans le cadre (la fin se fond dans lui)
    x0, y0 = max(0, min(x0, int(dx))), max(0, min(y0, int(dy)))
    x1, y1 = min(w, max(x1, int(dx + cote) + 1)), min(h, max(y1, int(dy + cote) + 1))
    if (x1 - x0) % 2:
        x1 = x1 + 1 if x1 < w else x1 - 1
    if (y1 - y0) % 2:
        y1 = y1 + 1 if y1 < h else y1 - 1
    cw, ch = int(x1 - x0), int(y1 - y0)

    fondu = np.ones((ch, cw), np.float32)
    rampe = np.linspace(0, 1, 14, dtype=np.float32)
    if y0 == 0:
        fondu[:14] *= rampe[:, None]
    if y1 == h:
        fondu[-14:] *= rampe[::-1, None]
    if x0 == 0:
        fondu[:, :14] *= rampe[None, :]
    if x1 == w:
        fondu[:, -14:] *= rampe[None, ::-1]

    sortie = os.path.join(RACINE, 'public', 'anim', f'compagnon-{espece}.mp4')
    total = ch * 2 + ENTRE
    enc = subprocess.Popen(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{cw}x{total}', '-r', f'{fps}', '-i', '-',
         '-c:v', 'libx264', '-preset', 'slow', '-crf', os.environ.get('CRF', '28'), '-pix_fmt', 'yuv420p', '-profile:v', 'high',
         '-movflags', '+faststart', '-an', sortie],
        stdin=subprocess.PIPE,
    )
    n = 0
    cadre = (x0, x1, y0, y1)
    rgb0 = next(images(video, w, h))
    brut0 = rgb0[y0:y1, x0:x1].astype(np.float32)
    c0, a0 = detourer(brut0, *fond_de(rgb0))
    ref = moyenne(c0, a0)
    with ProcessPoolExecutor(max_workers=os.cpu_count() or 2, initializer=init, initargs=(vert_du_dessin(espece), ref)) as pool:
        for pile in pool.map(empiler, ((rgb, cadre, fondu) for rgb in images(video, w, h)), chunksize=2):
            enc.stdin.write(pile)
            n += 1
    enc.stdin.close()
    enc.wait()

    clip = {
        'src': f'anim/compagnon-{espece}.mp4',
        'w': cw,
        'h': ch,
        'entre': ENTRE,
        'fps': round(fps, 3),
        'images': n,
        'dessin': [round((dx - x0) / cw, 4), round((dy - y0) / ch, 4), round(cote / cw, 4), round(cote / ch, 4)],
    }
    chemin = os.path.join(RACINE, 'src', 'lib', 'clipsCompagnon.json')
    tous = json.load(open(chemin)) if os.path.exists(chemin) else {}
    tous[espece] = clip
    with open(chemin, 'w') as f:
        json.dump(dict(sorted(tous.items())), f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print(f'{sortie} : {cw}×{ch}, {n} images, {os.path.getsize(sortie) // 1024} Ko')


if __name__ == '__main__':
    main()
