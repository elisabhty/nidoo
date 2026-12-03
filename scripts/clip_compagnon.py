"""Un vrai mouvement pour le compagnon (Elisa, 3 décembre 2026 : « il court, il se relève, il saute »).

Le dessin du compagnon est une image fixe : pour qu'il bouge vraiment, on anime son dessin en vidéo (Seedance, sur
ElevenLabs), sur un fond vert uni, en partant de sa pose assise et en y revenant à la fin. Ce script prend cette
vidéo et en fait ce que l'appli sait jouer par-dessus n'importe quel décor :

- le fond vert est retiré (distance de couleur au vert du fond, puis on « démélange » les bords de la fourrure et on
  enlève le reflet vert) ;
- l'image est recadrée au plus juste autour de tout ce qu'il parcourt ;
- chaque image est empilée : en haut ses couleurs, en bas sa transparence en gris, séparées de quelques lignes noires.
  L'appli recompose les deux (components/clipCompagnon.tsx, en WebGL) : une simple vidéo H.264, que l'iPhone lit
  partout, bien plus légère qu'une image animée transparente ;
- on note pour chaque image où sont ses pattes, pour que son ombre sur l'herbe le suive ;
- on note où tombe son dessin fixe dans la vidéo, pour que la vidéo commence et finisse exactement sur lui.

Usage : python3 scripts/clip_compagnon.py <video.mp4> <espèce> [<nom du geste>]
Écrit public/anim/<espèce>-<geste>.mp4 et met à jour src/lib/clipsCompagnon.json.
"""

import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENTRE = 4  # lignes noires entre les couleurs et la transparence


def sonder(video):
    sortie = subprocess.run(
        ['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'json', video],
        check=True, capture_output=True, text=True,
    ).stdout
    s = json.loads(sortie)['streams'][0]
    n, d = s['r_frame_rate'].split('/')
    return s['width'], s['height'], float(n) / float(d)


def images(video, w, h, combien=None, echelle=None):
    """Les images de la vidéo, en w×h (ramenées à cette taille si echelle)."""
    filtre = ['-vf', f'scale={w}:{h}:flags=lanczos'] if echelle else []
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', video] + (['-frames:v', str(combien)] if combien else []) + filtre + ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    taille = w * h * 3
    while True:
        b = p.stdout.read(taille)
        if len(b) < taille:
            break
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3)
    p.stdout.close()
    p.wait()


def chroma(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b
    cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
    return cb, cr


def flou(a, rayon):
    """Flou boîte séparable (numpy seul)."""
    if rayon < 1:
        return a
    k = 2 * rayon + 1
    p = np.pad(a, ((rayon, rayon), (rayon, rayon)) + ((0, 0),) * (a.ndim - 2), mode='edge')
    c = np.cumsum(p, axis=0)
    c = np.concatenate([c[k - 1:k], c[k:] - c[:-k]], axis=0) / k
    c = np.cumsum(c, axis=1)
    return np.concatenate([c[:, k - 1:k], c[:, k:] - c[:, :-k]], axis=1) / k


def detourer(rgb, fond, fond_cb, fond_cr):
    f = rgb.astype(np.float32)
    cb, cr = chroma(f)
    d = np.sqrt((cb - fond_cb) ** 2 + (cr - fond_cr) ** 2)
    a = np.clip((d - 16) / (46 - 16), 0, 1)
    # les ombres que la vidéo dessine sur le fond (Elisa, 3 déc. : « des ombres bizarres derrière lui ») : un vert
    # plus sombre, que la distance au vert du fond garde à moitié. On juge aussi à la part de vert : tout ce qui est
    # nettement plus vert que rouge et bleu, clair ou sombre, est du fond (le noir de sa fourrure n'a pas d'excès de
    # vert, et reste)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    exces = g - np.maximum(r, b)
    part = exces / np.maximum(g, 1)
    fond_vert = np.clip((part - 0.12) / 0.22, 0, 1) * np.clip((exces - 8) / 24, 0, 1)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    lum_fond = 0.299 * fond[0] + 0.587 * fond[1] + 0.114 * fond[2]
    # … mais seulement autour de lui (Elisa, 3 déc. : « les ombres floues, parfois elles sont les mêmes sur le
    # visage », le pingouin) : sur sa tête noire et brillante, le reflet du fond vert fait des taches vert sombre. Une
    # zone vert sombre entourée par l'animal fait partie de lui : elle reste, et perd seulement son reflet vert. Ne
    # part que ce qui touche le bord de l'image (le fond et ses ombres), ou un trou d'un vert aussi clair que le fond
    # (l'espace entre une aile et le corps)
    sombre = (fond_vert > 0.5) & (a > 0.5)
    candidat = (a < 0.5) | sombre
    zones, n = ndimage.label(candidat)
    if n:
        bord = np.unique(np.concatenate([zones[0], zones[-1], zones[:, 0], zones[:, -1]]))
        clair = ndimage.mean(lum, zones, index=np.arange(1, n + 1)) > lum_fond * 0.7
        dehors = np.zeros(n + 1, bool)
        dehors[bord] = True
        dehors[1:] |= clair
        dehors[0] = False
        dedans = candidat & ~dehors[zones]
        # avec son pourtour flou (sinon un anneau à moitié transparent)
        dedans = ndimage.binary_dilation(dedans, iterations=8) & ~(candidat & dehors[zones])
    else:
        dedans = np.zeros_like(candidat)
    a = np.where(dedans, 1.0, np.minimum(a, 1 - fond_vert))
    a[a < 0.04] = 0
    # bords : on retire la part de vert mélangée à la fourrure (là où le fond n'est pas dans l'ombre)
    m = (a > 0.12) & (a < 0.98) & (lum > lum_fond * 0.75) & ~dedans
    c = f.copy()
    c[m] = (f[m] - (1 - a[m, None]) * fond) / a[m, None]
    c = np.clip(c, 0, 255)
    # reflet vert : le vert ne dépasse jamais le plus fort du rouge et du bleu ; sur lui, entre les deux
    c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]) + 4)
    c[..., 1] = np.where(dedans, np.minimum(c[..., 1], (c[..., 0] + c[..., 2]) / 2 + 3), c[..., 1])
    return c, a


def etaler(c, a):
    """Les couleurs débordent un peu dans le transparent : pas de liseré sombre au bord une fois recomposé."""
    poids = a[..., None]
    somme = np.zeros_like(c)
    total = np.zeros_like(poids)
    for r in (2, 6, 14):
        somme += flou(c * poids, r)
        total += flou(poids, r)
    deborde = somme / np.maximum(total, 1e-4)
    return np.where(poids > 0, c, deborde)


def boite_fixe(espece):
    im = Image.open(os.path.join(RACINE, 'public', 'art', f'pet-{espece}.webp')).convert('RGBA')
    a = np.asarray(im)[..., 3]
    ys, xs = np.nonzero(a > 128)
    return im.width, xs.min(), xs.max() + 1, ys.min(), ys.max() + 1


def mesurer(args):
    """1er passage, pour une image : où il est, et où sont ses pattes."""
    rgb, fond, fond_cb, fond_cr = args
    a = detourer(rgb, fond, fond_cb, fond_cr)[1]
    plein = a > 0.5
    lignes = np.nonzero(plein.sum(axis=1) >= 3)[0]
    ys, xs = np.nonzero(a > 0.06)
    boite = (xs.min(), xs.max() + 1, ys.min(), ys.max() + 1) if len(ys) else None
    if len(lignes) == 0:
        return boite, None, None
    bas, haut = lignes.max() + 1, lignes.min()
    zone = plein[max(haut, bas - max(4, (bas - haut) // 6)):bas]
    cols = np.nonzero(zone.any(axis=0))[0]
    vy, vx = np.nonzero(plein)
    return boite, ((cols.min() + cols.max() + 1) / 2, bas), (vx.min(), vx.max() + 1, vy.min(), vy.max() + 1)


def empiler(args):
    """2e passage, pour une image : couleurs en haut, transparence en bas."""
    rgb, fond, fond_cb, fond_cr, cadre, fondu = args
    x0, x1, y0, y1 = cadre
    c, a = detourer(rgb[y0:y1, x0:x1], fond, fond_cb, fond_cr)
    a = np.clip(flou(a, 1) * 1.02, 0, 1) * fondu
    c = etaler(c, a)
    ch, cw = a.shape
    pile = np.zeros((ch * 2 + ENTRE, cw, 3), np.uint8)
    pile[:ch] = np.clip(c, 0, 255).astype(np.uint8)
    pile[ch + ENTRE:] = (a * 255).astype(np.uint8)[..., None]
    return pile.tobytes()


def main():
    from concurrent.futures import ProcessPoolExecutor
    video, espece = sys.argv[1], sys.argv[2]
    geste = sys.argv[3] if len(sys.argv) > 3 else 'joie'
    # taille visée de son dessin fixe dans la vidéo, en pixels : à peu près sa taille à l'écran (×3)
    cote = int(os.environ.get('COTE', '660'))
    w0, h0, fps = sonder(video)
    taille, sx0, sx1, sy0, sy1 = boite_fixe(espece)

    # le fond, et l'échelle de travail (les vidéos agrandies font 1920 px : bien plus que l'écran)
    premiere = next(images(video, w0, h0, 1)).astype(np.float32)
    bord = np.concatenate([premiere[:8].reshape(-1, 3), premiere[-8:].reshape(-1, 3), premiere[:, :8].reshape(-1, 3), premiere[:, -8:].reshape(-1, 3)])
    fond = np.median(bord, axis=0)
    fond_cb, fond_cr = chroma(fond)
    _, _, b0 = mesurer((premiere.astype(np.uint8), fond, fond_cb, fond_cr))
    e = min(1.0, cote / (taille * (b0[3] - b0[2]) / (sy1 - sy0)))
    w, h = int(round(w0 * e / 2) * 2), int(round(h0 * e / 2) * 2)
    reduit = (w, h) != (w0, h0)

    # 1er passage : tout ce qu'il parcourt, et ses pattes
    with ProcessPoolExecutor(max_workers=os.cpu_count() or 2) as pool:
        mesures = list(pool.map(mesurer, ((rgb, fond, fond_cb, fond_cr) for rgb in images(video, w, h, echelle=reduit)), chunksize=4))
    boites = [m[0] for m in mesures if m[0]]
    marge = 6
    x0 = max(0, min(b[0] for b in boites) - marge)
    x1 = min(w, max(b[1] for b in boites) + marge)
    y0 = max(0, min(b[2] for b in boites) - marge)
    y1 = min(h, max(b[3] for b in boites) + marge)
    if (x1 - x0) % 2:
        x1 = x1 + 1 if x1 < w else x1 - 1
    if (y1 - y0) % 2:
        y1 = y1 + 1 if y1 < h else y1 - 1
    cw, ch = int(x1 - x0), int(y1 - y0)

    # s'il touche un bord de la vidéo (un saut trop haut), il s'y efface en douceur au lieu d'être coupé net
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

    # où tombe son dessin fixe : on cale la 1re image sur lui (même hauteur, même centre, mêmes pattes)
    vx0, vx1, vy0, vy1 = mesures[0][2]
    k = (vy1 - vy0) / (sy1 - sy0)
    rx = (vx0 + vx1) / 2 - x0 - (sx0 + sx1) / 2 * k
    ry = vy1 - y0 - sy1 * k
    rt = taille * k

    # ses pattes, image par image (pour son ombre)
    pattes = []
    for m in mesures:
        p = m[1]
        if p is None:
            pattes.append(pattes[-1] if pattes else [0.5, 1.0])
            continue
        pattes.append([round(float((p[0] - x0) / cw), 4), round(float((p[1] - y0) / ch), 4)])

    # 2e passage : les images empilées, encodées en H.264
    sortie = os.path.join(RACINE, 'public', 'anim', f'{espece}-{geste}.mp4')
    os.makedirs(os.path.dirname(sortie), exist_ok=True)
    total = ch * 2 + ENTRE
    enc = subprocess.Popen(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{cw}x{total}', '-r', f'{fps}', '-i', '-',
         '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
         '-movflags', '+faststart', '-an', sortie],
        stdin=subprocess.PIPE,
    )
    n = 0
    cadre = (x0, x1, y0, y1)
    with ProcessPoolExecutor(max_workers=os.cpu_count() or 2) as pool:
        for pile in pool.map(empiler, ((rgb, fond, fond_cb, fond_cr, cadre, fondu) for rgb in images(video, w, h, echelle=reduit)), chunksize=2):
            enc.stdin.write(pile)
            n += 1
    enc.stdin.close()
    enc.wait()

    clip = {
        'src': f'anim/{espece}-{geste}.mp4',
        'w': cw,
        'h': ch,
        'entre': ENTRE,
        'fps': round(fps, 3),
        'images': n,
        # le dessin fixe (carré) dans l'image de la vidéo : gauche, haut, côté, en proportion de la vidéo
        'fixe': [round(float(rx / cw), 4), round(float(ry / ch), 4), round(float(rt / cw), 4), round(float(rt / ch), 4)],
        'pattes': pattes,
    }
    chemin = os.path.join(RACINE, 'src', 'lib', 'clipsCompagnon.json')
    tous = json.load(open(chemin)) if os.path.exists(chemin) else {}
    tous.setdefault(espece, {})[geste] = clip
    with open(chemin, 'w') as f:
        json.dump(tous, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print(f'{sortie} : {cw}×{ch}, {n} images à {fps:.2f} i/s, {os.path.getsize(sortie) // 1024} Ko')


if __name__ == '__main__':
    main()
