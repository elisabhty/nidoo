"""Panda et sa flamme, en vrai mouvement (Elisa, 5 déc. 2026 : « fais une vidéo… comme avec le chien, mais pour le
panda, de manière rigolote : une pour le jour allumé et une pour la série complète »).

Les vidéos sont faites sur ElevenLabs (Seedance) à partir de deux images sur fond vert uni, posées dans la branche
anim-refs : Panda les pattes vides (anim/panda-roux-depart.png) et Panda la flamme dans les pattes
(anim/panda-roux-flamme.png). Son dessin (public/art/porte-panda.webp) y est posé au même endroit, une boîte de
436 × 532 px à (294, 410) dans une image de 1024 px, la flamme à l'endroit où l'appli la dessine. La vidéo du jour va
des pattes vides à la flamme ; celle de la série complète part de la flamme et y revient.

Comme scripts/clip_compagnon.py (branche anim-compagnon), dont il reprend le détourage : le fond vert est retiré, l'image
recadrée au plus juste, et chaque image empilée (en haut ses couleurs, en bas sa transparence) dans une simple vidéo
H.264 que l'appli recompose en WebGL (components/clipPanda.tsx). Le fond est relu à chaque image : la vidéo le fonce un peu.

Puis trois autres (Elisa, 5 déc. : « Coucou de Panda, Jeu gagné, Bon appétit ») : coucou part de sa tête
(anim/panda-tete-coucou.png, public/art/stickers/panda-heureux.webp en 440 px à (292, 330)) et y revient ; victoire
part de Panda les pattes vides et y revient ; regal part de lui et finit ailleurs (la toque, la cuillère) : sa dernière
image, détourée, est gardée à part (public/art/panda-regal-fin.webp), posée comme la vidéo.

Et quatre de plus (Elisa, 6 déc.) : anniv (le chapeau et le gâteau), minuteur (la toque, la casserole et la cuillère),
photo (l'appareil photo) finissent ailleurs et gardent leur dernière image ; bienvenue (le câlin) revient sur son dessin.

Usage : python3 scripts/clip_panda.py <video.mp4> <jour|semaine|coucou|victoire|regal|anniv|bienvenue|minuteur|photo>
Écrit public/anim/panda-<nom>.mp4 et met à jour src/lib/clipsPanda.json.
"""

import json
import os
import subprocess
import sys

import numpy as np
from scipy import ndimage

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENTRE = 4  # lignes noires entre les couleurs et la transparence
# son dessin dans l'image de départ (1024 px) : gauche, haut, largeur, hauteur (Panda debout, ou sa tête pour coucou)
DESSINS = {'coucou': (292, 330, 440, 440)}
DESSIN = (294, 410, 436, 532)
# les vidéos qui ne reviennent pas sur son dessin : leur dernière image est gardée
FIN_A_PART = {'regal', 'anniv', 'minuteur', 'photo'}


def sonder(video):
    sortie = subprocess.run(
        ['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'json', video],
        check=True, capture_output=True, text=True,
    ).stdout
    s = json.loads(sortie)['streams'][0]
    n, d = s['r_frame_rate'].split('/')
    return s['width'], s['height'], float(n) / float(d)


def images(video, w, h):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'scale={w}:{h}:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    taille = w * h * 3
    while True:
        b = p.stdout.read(taille)
        if len(b) < taille:
            break
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3)
    p.stdout.close()
    p.wait()


def fond_de(rgb):
    f = rgb.astype(np.float32)
    bord = np.concatenate([f[:6].reshape(-1, 3), f[-6:].reshape(-1, 3), f[:, :6].reshape(-1, 3), f[:, -6:].reshape(-1, 3)])
    fond = np.median(bord, axis=0)
    return fond, *chroma(fond)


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



# la lueur des flammes sur le fond vert : une lumière orange ajoutée au vert, qui sortait vert olive et opaque (un
# anneau sale autour des flammes, sur le violet de l'écran). Ces pixels sont sur une droite entre le vert du fond et
# un orange (le rouge monte, le vert et le bleu bougent à peine) : on y lit la part de lueur, qui devient leur
# transparence, et leur couleur devient cet orange. Seulement pour ce qui touche le dehors (pas la fourrure éclairée
# par la flamme), et pas pour les pixels déjà bien orange (rouge ≥ 175)
def lueurs(brut, fond, c, a):
    d = np.array([255.0 - fond[0], 6.0, 13.0], np.float32)
    orange = fond + d
    t = ((brut - fond) @ d) / float(d @ d)
    ecart = np.linalg.norm(brut - (fond + t[..., None] * d), axis=-1)
    r0, g0, b0 = brut[..., 0], brut[..., 1], brut[..., 2]
    ligne = (ecart < 16) & (t > 0.02) & (t < 0.9) & (r0 < 175)
    verdatre = (g0 - np.maximum(r0, b0)) > 4
    zones, n = ndimage.label(ligne | verdatre)
    if not n:
        return c, a
    bord = np.unique(np.concatenate([zones[0], zones[-1], zones[:, 0], zones[:, -1]]))
    dehors = np.zeros(n + 1, bool)
    dehors[bord] = True
    dehors[0] = False
    lueur = ligne & dehors[zones]
    a = np.where(lueur, np.clip(t * 1.15, 0, 1), a)
    c = np.where(lueur[..., None], orange, c)
    return c, a


def mesurer(rgb):
    a = detourer(rgb, *fond_de(rgb))[1]
    ys, xs = np.nonzero(a > 0.06)
    return (xs.min(), xs.max() + 1, ys.min(), ys.max() + 1) if len(ys) else None


def empiler(args):
    rgb, cadre, fondu = args
    x0, x1, y0, y1 = cadre
    brut = rgb[y0:y1, x0:x1].astype(np.float32)
    fond, fcb, fcr = fond_de(rgb)
    c, a = detourer(brut, fond, fcb, fcr)
    c, a = lueurs(brut, fond, c, a)
    # la lueur des flammes et les étincelles, à moitié transparentes, gardaient un reflet vert olive (laid sur le
    # violet de l'écran) : là où le pixel est plus vert que rouge et bleu, c'est surtout du fond (il s'efface), et ce
    # qui reste perd son vert (une lueur orange reste orange)
    r0, g0, b0 = brut[..., 0], brut[..., 1], brut[..., 2]
    semi = a < 0.98
    vert = np.clip((g0 - np.maximum(r0, b0)) / 45, 0, 1)
    a = np.where(semi, a * (1 - vert), a)
    c[..., 1] = np.where(semi, np.minimum(c[..., 1], (c[..., 0] + c[..., 2]) / 2 + 12), c[..., 1])
    a = np.clip(flou(a, 1) * 1.02, 0, 1) * fondu
    c = etaler(c, a)
    ch, cw = a.shape
    pile = np.zeros((ch * 2 + ENTRE, cw, 3), np.uint8)
    pile[:ch] = np.clip(c, 0, 255).astype(np.uint8)
    pile[ch + ENTRE:] = (a * 255).astype(np.uint8)[..., None]
    return pile.tobytes()


def main():
    global DESSIN
    from concurrent.futures import ProcessPoolExecutor
    video, nom = sys.argv[1], sys.argv[2]
    DESSIN = DESSINS.get(nom, DESSIN)
    w0, h0, fps = sonder(video)
    # la taille de travail : son dessin à environ 3 fois sa taille à l'écran (200 px), pas plus que la vidéo
    e = min(1.0, float(os.environ.get('LARGEUR', '600')) / (DESSIN[2] * w0 / 1024))
    w, h = int(round(w0 * e / 2) * 2), int(round(h0 * e / 2) * 2)
    s = w / 1024

    with ProcessPoolExecutor(max_workers=os.cpu_count() or 2) as pool:
        boites = [b for b in pool.map(mesurer, images(video, w, h), chunksize=4) if b]
    marge = 6
    x0 = max(0, min(b[0] for b in boites) - marge)
    x1 = min(w, max(b[1] for b in boites) + marge)
    y0 = max(0, min(b[2] for b in boites) - marge)
    y1 = min(h, max(b[3] for b in boites) + marge)
    # son dessin tout entier reste dans le cadre (la fin se fond dans lui)
    x0, y0 = min(x0, int(DESSIN[0] * s)), min(y0, int(DESSIN[1] * s))
    x1, y1 = max(x1, int((DESSIN[0] + DESSIN[2]) * s) + 1), max(y1, int((DESSIN[1] + DESSIN[3]) * s) + 1)
    x1, y1 = min(w, x1), min(h, y1)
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

    sortie = os.path.join(RACINE, 'public', 'anim', f'panda-{nom}.mp4')
    os.makedirs(os.path.dirname(sortie), exist_ok=True)
    total = ch * 2 + ENTRE
    enc = subprocess.Popen(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{cw}x{total}', '-r', f'{fps}', '-i', '-',
         '-c:v', 'libx264', '-preset', 'slow', '-crf', os.environ.get('CRF', '27'), '-pix_fmt', 'yuv420p', '-profile:v', 'high',
         '-movflags', '+faststart', '-an', sortie],
        stdin=subprocess.PIPE,
    )
    n = 0
    cadre = (x0, x1, y0, y1)
    derniere = None
    with ProcessPoolExecutor(max_workers=os.cpu_count() or 2) as pool:
        for pile in pool.map(empiler, ((rgb, cadre, fondu) for rgb in images(video, w, h)), chunksize=2):
            enc.stdin.write(pile)
            derniere = pile
            n += 1
    enc.stdin.close()
    enc.wait()

    clip = {
        'src': f'anim/panda-{nom}.mp4',
        'w': cw,
        'h': ch,
        'entre': ENTRE,
        'fps': round(fps, 3),
        'images': n,
        # son dessin dans l'image de la vidéo : gauche, haut, largeur, hauteur, en proportion du cadre
        'dessin': [round((DESSIN[0] * s - x0) / cw, 4), round((DESSIN[1] * s - y0) / ch, 4), round(DESSIN[2] * s / cw, 4), round(DESSIN[3] * s / ch, 4)],
    }
    if nom in FIN_A_PART and derniere is not None:
        from PIL import Image
        pile = np.frombuffer(derniere, np.uint8).reshape(ch * 2 + ENTRE, cw, 3)
        rgba = np.dstack([pile[:ch], pile[ch + ENTRE:, :, 0]])
        fin = os.path.join('art', f'panda-{nom}-fin.webp')
        Image.fromarray(rgba, 'RGBA').save(os.path.join(RACINE, 'public', fin), quality=90, method=6, exact=False)
        clip['fin'] = fin
    chemin = os.path.join(RACINE, 'src', 'lib', 'clipsPanda.json')
    tous = json.load(open(chemin)) if os.path.exists(chemin) else {}
    tous[nom] = clip
    with open(chemin, 'w') as f:
        json.dump(tous, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print(f'{sortie} : {cw}×{ch}, {n} images à {fps:.2f} i/s, {os.path.getsize(sortie) // 1024} Ko')


if __name__ == '__main__':
    main()
