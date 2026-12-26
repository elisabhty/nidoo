"""Où tombe l'ombre de chaque compagnon pendant sa vidéo (26 déc. 2026) : on lit la transparence de la vidéo, dix fois par
seconde. Pour chaque instant : le milieu du bas de son corps (en largeurs de lui, par rapport à là où il est assis), sa
largeur (1 : assis), à quelle hauteur il est du sol, et de combien le haut de sa tête est monté (sa bulle suit). Écrit src/lib/ombresCompagnon.json, lu par components/jeuCompagnon.tsx.
À relancer après scripts/clip_compagnon.py : python3 scripts/banc/ombres_compagnons.py"""
import json, os
import cv2
import numpy as np

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
PAS = 0.1
clips = json.load(open(os.path.join(RACINE, 'src/lib/clipsCompagnon.json')))
sortie = {}
for espece, c in clips.items():
    v = cv2.VideoCapture(os.path.join(RACINE, 'public', c['src']))
    alphas = []
    while True:
        ok, f = v.read()
        if not ok:
            break
        alphas.append(f[c['h'] + c['entre']:c['h'] * 2 + c['entre'], :, 2] > 128)
    u = c['dessin'][2] * c['w']
    mesures = []
    for k in range(int(len(alphas) / c['fps'] / PAS) + 1):
        a = alphas[min(len(alphas) - 1, round(k * PAS * c['fps']))]
        ys, xs = np.where(a)
        bas = np.percentile(ys, 99.7)
        # la queue levée et les oreilles ne comptent pas : le bas du corps, sur 45 % de sa hauteur
        q = xs[ys > bas - 0.45 * (bas - ys.min())]
        g, d = np.percentile(q, [2, 98])
        # le haut de sa tête : au-dessus du milieu du corps, sans la queue levée sur le côté
        colonne = ys[np.abs(xs - np.median(xs)) < 0.16 * u]
        mesures.append([(g + d) / 2 / u, (d - g) / u, bas / u, np.percentile(colonne, 0.5) / u])
    m = np.array(mesures)
    m = np.stack([np.convolve(np.pad(m[:, i], 1, mode='edge'), [0.25, 0.5, 0.25], 'valid') for i in range(4)], 1)
    sol = np.median(m[:6, 2])
    tete = m[0, 3]
    sortie[espece] = [[round(float(x - m[0, 0]), 2), round(float(l / m[0, 1]), 2), round(float(max(0, sol - y)), 2), round(float(max(0, tete - h)), 2)] for x, l, y, h in m]
    print(espece, len(m), 'plus haut', max(r[2] for r in sortie[espece]), 'écart', min(r[0] for r in sortie[espece]), max(r[0] for r in sortie[espece]))
with open(os.path.join(RACINE, 'src/lib/ombresCompagnon.json'), 'w') as f:
    f.write('{\n' + ',\n'.join(f'  "{e}": {json.dumps(l, separators=(",", ":"))}' for e, l in sortie.items()) + '\n}\n')
