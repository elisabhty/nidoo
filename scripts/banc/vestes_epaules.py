"""Le contour du haut de chaque veste « portée » (public/art/persos/hab-<nom>.webp) : les deux pointes de son col et,
de chaque pointe vers l'extérieur, la ligne de ses épaules — jusqu'au quart de sa largeur.

Sous une veste, on ne doit voir du haut porté dessous que ce qui est dans son encolure (entre les deux pointes du col),
sous cette ligne, et au milieu. Avant (18 déc. 2026), le haut était seulement coupé au quart et aux trois quarts de la
veste : ses épaules, plus hautes et plus larges que celles de la veste (une marinière sous un manteau, un gilet sous un
blazer), dépassaient de chaque côté du cou comme deux ailettes.

  python3 scripts/banc/vestes_epaules.py            # montre les contours
  python3 scripts/banc/vestes_epaules.py --ecrire   # écrit src/lib/epaules.ts
"""
import sys, os
import numpy as np
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.normpath(os.path.join(ICI, '..', '..'))
ART = os.path.join(RACINE, 'public', 'art', 'persos')
VESTES = ['manteau', 'fourrure', 'trench', 'blazer']
BORD = (0.25, 0.75)   # au-delà, le haut est de toute façon coupé (ses manches sont dans celles de la veste)
TOLERANCE = 1.2       # pixels de l'image : le contour est simplifié à cette précision


def simplifier(pts, tol):
    """Ramer-Douglas-Peucker."""
    if len(pts) < 3:
        return pts
    (x0, y0), (x1, y1) = pts[0], pts[-1]
    dx, dy = x1 - x0, y1 - y0
    n = (dx * dx + dy * dy) ** 0.5 or 1.0
    loin, ou = 0.0, 0
    for i in range(1, len(pts) - 1):
        d = abs(dy * (pts[i][0] - x0) - dx * (pts[i][1] - y0)) / n
        if d > loin:
            loin, ou = d, i
    if loin <= tol:
        return [pts[0], pts[-1]]
    return simplifier(pts[:ou + 1], tol)[:-1] + simplifier(pts[ou:], tol)


def contour(nom):
    im = Image.open(os.path.join(ART, f'hab-{nom}.webp')).convert('RGBA')
    a = np.array(im)[..., 3] > 128
    H, W = a.shape
    haut = np.where(a.any(axis=0), a.argmax(axis=0), H)
    cx = W // 2
    # les pointes du col : le point le plus haut de chaque côté du milieu (le plus proche du milieu, à égalité)
    g = max(range(int(W * 0.2), cx), key=lambda x: (-haut[x], x))
    d = min(range(cx, int(W * 0.8)), key=lambda x: (haut[x], x))
    xg, xd = int(round(W * BORD[0])), int(round(W * BORD[1]))
    gauche = [(x, int(haut[x])) for x in range(g, xg - 1, -1)]
    droite = [(x, int(haut[x])) for x in range(d, xd + 1)]
    f = lambda pts: [(round(x / W, 4), round(y / H, 4)) for x, y in simplifier(pts, TOLERANCE)]
    G, D = f(gauche), f(droite)
    G[-1] = (BORD[0], G[-1][1])
    D[-1] = (BORD[1], D[-1][1])
    return G, D, (W, H)


def ts(tables):
    lignes = [
        '// Écrit par scripts/banc/vestes_epaules.py --ecrire — ne pas modifier à la main.',
        '/** Le contour du haut de chaque veste portée (fractions de son image hab-<nom>.webp) : de chaque pointe de son col',
        ' *  vers l\'extérieur, la ligne de ses épaules, jusqu\'au quart de sa largeur — `g` vers la gauche, `d` vers la droite.',
        ' *  Un haut porté dessous n\'est visible qu\'entre les deux pointes, ou sous cette ligne (voir Character.tsx). */',
        'export type Epaules = { g: [number, number][]; d: [number, number][] }',
        'export const EPAULES: Record<string, Epaules> = {',
    ]
    for nom, (G, D, _) in tables.items():
        p = lambda pts: '[' + ', '.join(f'[{x:g}, {y:g}]' for x, y in pts) + ']'
        lignes.append(f'  {nom}: {{ g: {p(G)}, d: {p(D)} }},')
    lignes.append('}')
    return '\n'.join(lignes) + '\n'


if __name__ == '__main__':
    tables = {n: contour(n) for n in VESTES}
    for n, (G, D, (W, H)) in tables.items():
        print(f'{n} ({W}x{H}) : pointes à {G[0][0]:.3f} et {D[0][0]:.3f} ; {len(G)} + {len(D)} points ; épaules à {G[-1][1]:.3f} et {D[-1][1]:.3f} au quart')
    if '--ecrire' in sys.argv:
        chemin = os.path.join(RACINE, 'src', 'lib', 'epaules.ts')
        with open(chemin, 'w') as fh:
            fh.write(ts(tables))
        print('écrit', chemin)
