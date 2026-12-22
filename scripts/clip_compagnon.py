"""Les compagnons en vrai mouvement (Elisa, 12 déc. 2026 : « le personnage il réagit pas. Normalement, on a fait des
vidéos où le personnage il joue et tout… avec ElevenLabs »).

Les vidéos sont sur ElevenLabs, dans le flow « NIDOO — Moka animé » : une par compagnon (Seedance Mini, 960 px, 5 s), qui
part de son dessin assis sur fond vert et y revient — le chien remue tout le corps, tourne après sa queue et saute ; le
chat s'étire, s'ébroue et saute ; le lapin fait un bond tordu de joie ; etc.

Refait le 22 déc. (Elisa : « les animations des animaux quand ça bouge et le détourage… on a beaucoup de défauts ») :
- on part de la vidéo d'ORIGINE, pas de la version agrandie (Topaz, « plus net ») : dans les gestes rapides,
  l'agrandissement mêlait deux images — un panda violet et troué en plein saut, un hibou aux ailes vertes ;
- un nouveau détourage (scripts/detourage.py) : ni liseré clair, ni reflet vert, ni trou ;
- le reste d'ombre que le dessin de départ portait au sol est retiré tant que la vidéo le montre ;
- la teinte, qui dérive au fil de la vidéo, est ramenée en douceur à celle de son dessin.

Couleurs en haut et transparence en bas d'une simple vidéo H.264, recomposée en WebGL par components/clipPanda.tsx. Où
tombe son dessin (public/art/pet-<espèce>.webp) dans la vidéo : son image, recalée sur la première.

Usage : python3 scripts/clip_compagnon.py <video.mp4> <espèce>
Écrit public/anim/compagnon-<espèce>.mp4 et met à jour src/lib/clipsCompagnon.json.
"""

import json
import os
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from clip_panda import ENTRE, RACINE, images, sonder  # noqa: E402
from detourage import detourer, sans_ombre_au_sol  # noqa: E402

cv2.setNumThreads(1)
LUM = np.array([0.3, 0.59, 0.11], np.float32)
G = {}


def dessin(espece):
    return np.asarray(Image.open(os.path.join(RACINE, 'public', 'art', f'pet-{espece}.webp')).convert('RGBA')).astype(np.float32)


def recaler(espece, c0, a0):
    """Où son dessin tombe dans la première image : gauche, haut, côté (au quart de pixel, à la corrélation)."""
    d = dessin(espece)
    ys, xs = np.nonzero(d[..., 3] > 128)
    fy, fx = np.nonzero(a0 > 0.5)
    n = d.shape[0]
    cote = (fx.max() - fx.min() + 1) / (xs.max() - xs.min() + 1) * n
    x, y = (fx.min() + fx.max()) / 2 - cote * (xs.min() + xs.max() + 1) / 2 / n, fy.min() - cote * ys.min() / n
    vise = (c0 * a0[..., None]) @ LUM
    src = (d[..., :3] @ LUM) * d[..., 3] / 255
    h, w = a0.shape

    def ecart(p):
        m = np.array([[p[2] / n, 0, p[0]], [0, p[2] / n, p[1]]], np.float32)
        return float(np.abs(cv2.warpAffine(src, m, (w, h), flags=cv2.INTER_AREA) - vise).mean())

    p, e = [x, y, cote], None
    e = ecart(p)
    for pas in (6, 3, 1.5, 0.75, 0.35):
        bouge = True
        while bouge:
            bouge = False
            for i in range(3):
                for s in (-pas, pas):
                    q = list(p)
                    q[i] += s
                    if i == 2:  # la taille change autour du milieu, posé
                        q[0] -= s / 2
                        q[1] -= s * 0.95
                    v = ecart(q)
                    if v < e - 1e-6:
                        p, e, bouge = q, v, True
    return p, e


def init(etat):
    G.update(etat)


def moyenne(c, a):
    """Sa teinte : la moyenne de ce qu'il a de clair (le noir du panda n'en dit rien)."""
    lum = c @ LUM
    m = a > 0.95
    m &= lum >= np.percentile(lum[m], 45)
    return c[m].mean(axis=0)


def un(rgb):
    c, a = detourer(rgb)
    a = sans_ombre_au_sol(a.astype(np.float32), G['sol'])
    if G.get('reste') is not None:
        ecart = np.abs(cv2.blur(rgb, (3, 3)).astype(np.float32) - G['flou0']).max(axis=-1)
        # morceau par morceau : encore là presque tout entier, il part d'un bloc (et ses bords avec) ; sinon l'animal
        # est passé dessus, et seul ce qui n'a vraiment pas changé s'en va
        if G['pale'] is not None:  # le hibou, tout brun et jaune : ce qui est pâle sous ses pattes n'est pas à lui
            f = cv2.blur(rgb, (3, 3)).astype(np.float32)
            haut, bas = f.max(axis=-1), f.min(axis=-1)
            pale = G['pale'] & ((haut - bas) / np.maximum(haut, 1) < 0.33) & (haut > 104)
            pale = cv2.dilate(pale.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
            a = np.where(pale & G['pale'], 0, a).astype(np.float32)
            net = cv2.morphologyEx(a, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
            a = np.where(G['pale'], np.minimum(a, cv2.GaussianBlur(net, (0, 0), 0.8)), a)
        for zone, autour in G['reste']:
            if (ecart[zone] < 34).mean() > 0.72:
                a = np.where(zone & (ecart < 70), 0, a).astype(np.float32)
                net = cv2.morphologyEx(a, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
                a = np.where(autour, np.minimum(a, cv2.GaussianBlur(net, (0, 0), 0.8)), a)
            elif (ecart[zone] < 20).mean() > 0.3:
                a = np.where(zone & (ecart < 20), 0, a).astype(np.float32)
    a = np.where(a < 0.02, 0, a)
    ys, xs = np.nonzero(a > 0.5)
    return np.clip(c, 0, 255).astype(np.uint8), (a * 255).round().astype(np.uint8), moyenne(c, a), (xs.min(), xs.max() + 1, ys.min(), ys.max() + 1)


def main():
    video, espece = sys.argv[1], sys.argv[2]
    w, h, fps = sonder(video)
    premiere = next(images(video, w, h))
    c0, a0 = detourer(premiere)
    sol = int(np.nonzero(a0.max(axis=1) > 0.5)[0][-1])
    a0 = sans_ombre_au_sol(a0.astype(np.float32), sol)
    (dx, dy, cote), e = recaler(espece, c0, a0)
    # le reste d'ombre du dessin de départ : ce que la première image a de plus que son dessin, mis au propre depuis
    d = dessin(espece)
    m = np.array([[cote / 400, 0, dx], [0, cote / 400, dy]], np.float32)
    propre = cv2.warpAffine(d[..., 3], m, (w, h), flags=cv2.INTER_LINEAR) / 255
    reste = (a0 > 0.1) & (cv2.dilate(propre, np.ones((3, 3))) < 0.5)
    reste = cv2.dilate(cv2.morphologyEx(reste.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), np.ones((9, 9), np.uint8)) > 0
    reste &= propre < 0.6
    reste[: int(sol - 80)] = False
    n, etiq, st, _ = cv2.connectedComponentsWithStats(reste.astype(np.uint8), connectivity=8)
    zones = [etiq == i for i in range(1, n) if st[i, 4] > 30]
    zones = [(z, cv2.dilate(z.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0) for z in zones]
    pale = cv2.dilate(reste.astype(np.uint8), np.ones((15, 25), np.uint8)) > 0 if espece == 'hibou' else None
    etat = {'sol': sol, 'reste': zones or None, 'pale': pale, 'flou0': cv2.blur(premiere, (3, 3)).astype(np.float32)}
    with ProcessPoolExecutor(max_workers=os.cpu_count() or 2, initializer=init, initargs=(etat,)) as pool:
        tous = list(pool.map(un, images(video, w, h), chunksize=4))

    # la teinte : ramenée à celle de la première image, sans à-coup (lissée sur un tiers de seconde)
    t = np.array([x[2] for x in tous])
    g = np.clip(t[0] / np.maximum(t, 1), 0.86, 1.16)
    g = cv2.GaussianBlur(g.astype(np.float32), (1, 17), sigmaX=0.1, sigmaY=3.5, borderType=cv2.BORDER_REPLICATE)
    d3 = d[d[..., 3] > 200]
    vert = max(0.0, float(np.percentile(d3[:, 1] - (d3[:, 0] + d3[:, 2]) / 2, 90)))

    b = np.array([x[3] for x in tous])
    marge = 8
    x0, x1 = max(0, min(b[:, 0].min() - marge, int(dx))), min(w, max(b[:, 1].max() + marge, int(dx + cote) + 1))
    y0, y1 = max(0, min(b[:, 2].min() - marge, int(dy))), min(h, max(b[:, 3].max() + marge, int(dy + cote) + 1))
    x1 -= (x1 - x0) % 2
    y1 -= (y1 - y0) % 2
    cw, ch = int(x1 - x0), int(y1 - y0)
    # s'il touche le bord de la vidéo d'origine, il s'y fond au lieu d'être coupé net
    fondu = np.ones((ch, cw), np.float32)
    r = np.linspace(0, 1, 12, dtype=np.float32)
    if y0 == 0:
        fondu[:12] *= r[:, None]
    if x0 == 0:
        fondu[:, :12] *= r[None, :]
    if x1 >= w - 1:
        fondu[:, -12:] *= r[None, ::-1]

    sortie = os.path.join(RACINE, 'public', 'anim', f'compagnon-{espece}.mp4')
    enc = subprocess.Popen(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{cw}x{ch * 2 + ENTRE}', '-r', f'{fps}', '-i', '-',
         '-c:v', 'libx264', '-preset', 'slow', '-crf', os.environ.get('CRF', '25'), '-pix_fmt', 'yuv420p', '-profile:v', 'high',
         '-movflags', '+faststart', '-an', sortie],
        stdin=subprocess.PIPE,
    )
    for i, (c, a, _, _) in enumerate(tous):
        c = c[y0:y1, x0:x1].astype(np.float32) * g[i]
        c[..., 1] = np.minimum(c[..., 1], np.minimum(np.maximum(c[..., 0], c[..., 2]), (c[..., 0] + c[..., 2]) / 2 + vert + 6))
        pile = np.zeros((ch * 2 + ENTRE, cw, 3), np.uint8)
        pile[:ch] = np.clip(c, 0, 255).astype(np.uint8)
        pile[ch + ENTRE :] = (a[y0:y1, x0:x1] * fondu).astype(np.uint8)[..., None]
        enc.stdin.write(pile.tobytes())
    enc.stdin.close()
    enc.wait()

    clip = {
        'src': f'anim/compagnon-{espece}.mp4', 'w': cw, 'h': ch, 'entre': ENTRE, 'fps': round(fps, 3), 'images': len(tous),
        'dessin': [round((dx - x0) / cw, 4), round((dy - y0) / ch, 4), round(cote / cw, 4), round(cote / ch, 4)],
    }
    chemin = os.path.join(RACINE, 'src', 'lib', 'clipsCompagnon.json')
    fiches = json.load(open(chemin)) if os.path.exists(chemin) else {}
    fiches[espece] = clip
    with open(chemin, 'w') as f:
        json.dump(dict(sorted(fiches.items())), f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print(f'{espece} : {cw}×{ch}, {len(tous)} images, {os.path.getsize(sortie) // 1024} Ko ; calage {e:.2f} ; teinte {g.min():.2f}–{g.max():.2f} ; reste {int(reste.sum())} px ; {clip["dessin"]}')


if __name__ == '__main__':
    main()
