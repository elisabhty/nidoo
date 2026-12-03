"""Les paupières des compagnons (components/pet.tsx) : pour chaque œil, la couleur du pelage juste au-dessus
(la médiane d'un croissant entre 1,2 et 1,7 rayon, au-dessus du centre), et sa teinte plus sombre (le bas de la
paupière). Le rayon de chaque œil a été relevé à la main (contour sombre compris) sur public/art/pet-<espèce>.webp.

    python3 scripts/banc/paupieres.py   → imprime le tableau à coller dans src/lib/paupieres.ts
"""
import math
import numpy as np
from PIL import Image

# rayon de l'œil en pixels (image de 400), d'après les cercles de contrôle
RAYON = {'chat': 25, 'chien': 23, 'lapin': 19.5, 'renard': 23.5, 'panda': 20, 'koala': 21, 'pingouin': 20, 'hibou': 29}
A = {  # repris de src/lib/animaux.ts : milieu des yeux (ex, ey) et leur écart (d)
    'chat': (0.573, 0.394, 0.226), 'chien': (0.497, 0.334, 0.258), 'lapin': (0.501, 0.515, 0.206), 'renard': (0.552, 0.418, 0.235),
    'panda': (0.502, 0.365, 0.263), 'koala': (0.496, 0.400, 0.261), 'pingouin': (0.494, 0.331, 0.266), 'hibou': (0.501, 0.348, 0.265),
}


def hexa(c):
    return '#%02X%02X%02X' % tuple(int(round(max(0, min(255, v)))) for v in c)


for k, (ex, ey, d) in A.items():
    im = np.array(Image.open(f'public/art/pet-{k}.webp').convert('RGBA')).astype(float)
    n = im.shape[0]
    r = RAYON[k]
    couleurs = []
    for sx in (-1, 1):
        cx, cy = (ex + sx * d / 2) * n, ey * n
        pts = []
        for a in range(200, 341, 4):
            for f in np.arange(1.2, 1.71, 0.05):
                x = cx + math.cos(math.radians(a)) * r * f
                y = cy + math.sin(math.radians(a)) * r * f
                p = im[int(round(y)), int(round(x))]
                if p[3] > 200:
                    pts.append(p[:3])
        couleurs.append(np.median(np.array(pts), axis=0))
    c = np.mean(couleurs, axis=0)
    print(f"  {k}: {{ r: {r / n:.4f}, haut: '{hexa(c * 1.02)}', bas: '{hexa(c * 0.92)}' }},")
