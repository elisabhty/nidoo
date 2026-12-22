"""Le contour de Mochi dans ses 9 animations (public/anim/panda-*.mp4) et leurs dernières images (art/panda-*-fin.webp),
Elisa, 22 déc. 2026 : « le détourage… on a beaucoup de défauts ». Un fil vert olive en faisait le tour, et le fond vert se
reflétait sur ses joues blanches. On repart des animations déjà découpées (flammes et confettis compris, que la découpe
des compagnons, scripts/detourage.py, prendrait pour du fond) :
- le bord, un pixel plus près et lissé, prend la couleur de la fourrure juste à l'intérieur quand il est plus sombre ou
  plus vert qu'elle ;
- le blanc qui tirait sur le vert redevient blanc (jamais le jaune d'une flamme, bien plus rouge que vert).

Usage, une seule fois sur des animations neuves : python3 scripts/clips_panda_bords.py [noms…]
python3 scripts/clips_panda_bords.py <minuteur|photo> <video d'origine.mp4>"""
import json
import os
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from clip_panda import images, sonder  # noqa: E402
from detourage import detourer, plus_proche  # noqa: E402

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LUM = np.array([0.3, 0.59, 0.11], np.float32)
cv2.setNumThreads(1)


def vert(c):
    return c[..., 1] - (c[..., 0] + c[..., 2]) / 2


def bords(c8, a):
    c = c8.astype(np.float32)
    # le blanc et le crème verdis : le vert ramené au milieu du rouge et du bleu
    k = np.clip((c[..., 1] - c[..., 0] + 14) / 12, 0, 1)
    c[..., 1] -= k * np.maximum(vert(c) - 7, 0)
    # `a` est ce que l'appli en fera (son passage de 0,03 à 0,97 compris)
    dedans = cv2.distanceTransform((a > 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    coeur = dedans > 4.5
    if coeur.sum() > 50:
        med = cv2.medianBlur(np.clip(c, 0, 255).astype(np.uint8), 9).astype(np.float32)
        ref, dist = plus_proche(med, coeur)
        ref = cv2.blur(ref, (3, 3))
        sombre = np.clip((ref @ LUM - c @ LUM - 8) / 18, 0, 1)
        vv = np.clip((vert(c) - vert(ref) - 4) / 10, 0, 1)
        w = np.maximum(np.maximum(sombre, vv) * np.clip((5 - dedans) / 1.5, 0, 1), np.clip((1.8 - dedans) / 0.8, 0, 1))
        c += (ref - c) * (w * np.clip((10 - dist) / 2, 0, 1))[..., None]
    a = np.clip((cv2.GaussianBlur(a, (0, 0), 0.9) - 0.5) / 0.42, 0, 1) if coeur.any() else a
    vu = a > 0.6
    if vu.any():
        loin, _ = plus_proche(c, vu)
        c = np.where((a > 0.3)[..., None], c, cv2.blur(loin, (5, 5)))
    return np.clip(c, 0, 255).astype(np.uint8), a


def metal(c, a):
    """L'appareil photo et la casserole reflétaient le fond vert : la découpe y a fait des trous. Un trou entouré de gris
    est rebouché (un vrai jour, entre un bras et le corps, est entouré de fourrure)."""
    n, etiq, st, _ = cv2.connectedComponentsWithStats((a < 0.6).astype(np.uint8), connectivity=4)
    h, w = a.shape
    for i in range(1, n):
        x, y, lw, lh, t = st[i]
        if t < 4 or t > 6000 or x == 0 or y == 0 or x + lw >= w or y + lh >= h:
            continue
        y0, y1, x0, x1 = max(0, y - 8), y + lh + 8, max(0, x - 8), x + lw + 8
        trou = (etiq[y0:y1, x0:x1] == i).astype(np.uint8)
        tour = (cv2.dilate(trou, np.ones((11, 11), np.uint8)) > 0) & (cv2.dilate(trou, np.ones((5, 5), np.uint8)) == 0) & (a[y0:y1, x0:x1] > 0.9)
        if tour.sum() < 8:
            continue
        p = c[y0:y1, x0:x1][tour].astype(np.float32)
        if ((p.max(-1) - p.min(-1)) / np.maximum(p.max(-1), 1)).mean() > 0.24 or p.mean() > 225:
            continue
        z = cv2.dilate(trou, np.ones((5, 5), np.uint8))
        c[y0:y1, x0:x1] = cv2.inpaint(c[y0:y1, x0:x1].copy(), z, 4, cv2.INPAINT_TELEA)
        a[y0:y1, x0:x1][z > 0] = 1
    return c, a


def une(args):
    pile, h, w, e = args
    b = np.frombuffer(pile, np.uint8).reshape(2 * h + e, w, 3)
    a = np.clip((b[h + e :, :, 1].astype(np.float32) / 255 - 0.03) / 0.94, 0, 1)
    haut, a = metal(b[:h].copy(), a.copy())
    fin = a.copy()
    # ce qui est petit et loin de lui (étincelles, confettis) garde sa découpe
    n, etiq, st, _ = cv2.connectedComponentsWithStats((a > 0.3).astype(np.uint8), connectivity=8)
    petits = np.zeros((h, w), bool)
    if n > 2:
        ok = st[:, 4] < 400
        ok[0] = False
        petits = cv2.dilate(ok[etiq].astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    c2, a2 = bords(haut, a)
    a2 = np.where(petits, fin, a2)
    c2 = np.where(petits[..., None], haut, c2)
    p = np.zeros_like(b)
    p[:h] = c2
    p[h + e :] = (a2 * 255).round().astype(np.uint8)[..., None]
    return p.tobytes()


def une_origine(args):
    rgb, metal = args
    return detourer(rgb, metal=metal)


def reprendre(nom, video):
    """La casserole et l'appareil photo, à moitié mangés par l'ancienne découpe : cette animation-là est redécoupée depuis
    sa vidéo d'origine (flow ElevenLabs « NIDOO — Panda et la flamme du jour », 960 px), au même endroit et à la même
    taille que l'ancienne (les pages qui la posent n'ont rien à changer)."""
    fiches = json.load(open(os.path.join(RACINE, 'src/lib/clipsPanda.json')))
    f = fiches[nom]
    w, h, e = f['w'], f['h'], f['entre']
    chemin = os.path.join(RACINE, 'public', f['src'])
    vw, vh, fps = sonder(video)
    with ProcessPoolExecutor(2) as pool:
        tous = list(pool.map(une_origine, ((x, True if nom == 'minuteur' else 'petit') for x in images(video, vw, vh)), chunksize=4))
    # l'ancienne première image, calée sur la nouvelle : l'échelle et le décalage du cadre
    b = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', chemin, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                                     capture_output=True, check=True).stdout, np.uint8).reshape(2 * h + e, w, 3)
    va = b[h + e :, :, 1].astype(np.float32) / 255
    na = tous[0][1].astype(np.float32)
    meilleur = None
    for ech in np.arange(0.84, 1.16, 0.0025):
        g = cv2.resize(na, None, fx=ech, fy=ech, interpolation=cv2.INTER_AREA)
        ys, xs = np.nonzero(g > 0.5)
        oy, ox = np.nonzero(va > 0.5)
        x, y = round((ox.min() + ox.max()) / 2 - (xs.min() + xs.max()) / 2), oy.max() - ys.max()
        for ddx in (-2, -1, 0, 1, 2):
            for ddy in (-3, -2, -1, 0, 1, 2):
                t = cv2.warpAffine(g, np.array([[1, 0, x + ddx], [0, 1, y + ddy]], np.float32), (w, h))
                d = float(np.abs(t - va).mean())
                if meilleur is None or d < meilleur[0]:
                    meilleur = (d, ech, x + ddx, y + ddy)
    d, ech, dx, dy = meilleur
    m = np.array([[ech, 0, dx], [0, ech, dy]], np.float32)
    neuf = chemin + '.neuf.mp4'
    enc = subprocess.Popen(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{2 * h + e}', '-r', str(f['fps']), '-i', '-', '-c:v', 'libx264',
         '-preset', 'slow', '-crf', os.environ.get('CRF', '26'), '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', '-an', neuf],
        stdin=subprocess.PIPE)
    for i, (c, a) in enumerate(tous):
        p = np.zeros((2 * h + e, w, 3), np.uint8)
        k = np.clip((c[..., 1] - c[..., 0] + 14) / 12, 0, 1)
        c[..., 1] -= k * np.maximum(vert(c) - 6, 0)
        p[:h] = cv2.warpAffine(np.clip(c, 0, 255).astype(np.uint8), m, (w, h), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
        al = np.clip(cv2.warpAffine(a.astype(np.float32), m, (w, h), flags=cv2.INTER_AREA), 0, 1)
        p[h + e :] = (al * 255).round().astype(np.uint8)[..., None]
        enc.stdin.write(p.tobytes())
        if i == len(tous) - 1 and f.get('fin'):
            Image.fromarray(np.dstack([p[:h], p[h + e :, :, 1]])).save(os.path.join(RACINE, 'public', f['fin']), 'WEBP', quality=90, method=6, alpha_quality=100)
    enc.stdin.close()
    enc.wait()
    os.replace(neuf, chemin)
    print(nom, f'écart {d:.4f}, échelle {ech:.3f}, décalage {dx},{dy}', os.path.getsize(chemin) // 1024, 'Ko')


def main():
    if len(sys.argv) == 3 and sys.argv[2].endswith('.mp4'):
        return reprendre(sys.argv[1], sys.argv[2])
    fiches = json.load(open(os.path.join(RACINE, 'src/lib/clipsPanda.json')))
    for nom in sys.argv[1:] or list(fiches):
        f = fiches[nom]
        chemin = os.path.join(RACINE, 'public', f['src'])
        w, h, e = f['w'], f['h'], f['entre']
        H = 2 * h + e
        brut = subprocess.run(['ffmpeg', '-v', 'error', '-i', chemin, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
        t = H * w * 3
        n = len(brut) // t
        neuf = chemin + '.neuf.mp4'
        enc = subprocess.Popen(
            ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{H}', '-r', str(f['fps']), '-i', '-', '-c:v', 'libx264',
             '-preset', 'slow', '-crf', os.environ.get('CRF', '25'), '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', '-an', neuf],
            stdin=subprocess.PIPE)
        with ProcessPoolExecutor(2) as pool:
            for p in pool.map(une, ((brut[i * t : (i + 1) * t], h, w, e) for i in range(n)), chunksize=4):
                enc.stdin.write(p)
        enc.stdin.close()
        enc.wait()
        avant = os.path.getsize(chemin)
        os.replace(neuf, chemin)
        if f.get('fin'):
            q = os.path.join(RACINE, 'public', f['fin'])
            im = np.asarray(Image.open(q).convert('RGBA'))
            c, a = metal(im[..., :3].copy(), im[..., 3].astype(np.float32) / 255)
            c, a = bords(c, a)
            Image.fromarray(np.dstack([c, (a * 255).round().astype(np.uint8)])).save(q, 'WEBP', quality=90, method=6, alpha_quality=100)
        print(nom, n, 'images', avant // 1024, '->', os.path.getsize(chemin) // 1024, 'Ko', flush=True)


if __name__ == '__main__':
    main()
