"""La couleur de la main qui caresse, pour chaque figurine (src/lib/teintesMains.ts).

Elisa, 27 déc. 2026 : « j'ai une main noire alors que je suis pas noire ». La main était choisie parmi cinq couleurs, d'après
la clarté moyenne de la peau : une peau caramel recevait la main brune. Ici, la peau du visage telle qu'on la voit, entre les
yeux et la bouche (sur le masque de la figurine, rouge = peau) : la main est teinte de cette couleur-là (lib/mainCaresse.ts).
Usage : python3 scripts/teintes_mains.py
"""
import re
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

RACINE = Path(__file__).resolve().parent.parent
D = RACINE / 'public/art/persos'


def lab(rgb):
    return cv2.cvtColor(np.float32(rgb).reshape(-1, 1, 3) / 255, cv2.COLOR_RGB2LAB)[:, 0]


lignes = []
for m in re.finditer(r"^  '?(\w+)'?: \{ e: \[([^\]]+)\], mo: \[([^\]]+)\]", (RACINE / 'src/lib/visages.ts').read_text(), re.M):
    pid, e, mo = m.group(1), [float(v) for v in m.group(2).split(',')], [float(v) for v in m.group(3).split(',')]
    im = np.array(Image.open(D / f'{pid}.webp').convert('RGBA'))
    mk = np.array(Image.open(D / f'{pid}-m.webp').convert('RGB').resize((im.shape[1], im.shape[0])))
    H, W = im.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    d = (e[2] - e[0]) * W
    zone = (yy > (e[1] - e[4] * 0.2) * H) & (yy < (mo[1] + 0.01) * H) & (xx > e[0] * W - d * 0.3) & (xx < e[2] * W + d * 0.3)
    zone &= (mk[..., 0] > 225) & (im[..., 3] > 250)
    p = lab(im[zone][:, :3])
    # la peau éclairée : ni l'ombre du nez et des lunettes, ni un reflet de laine
    bas, haut = np.percentile(p[:, 0], [35, 90])
    q = np.median(p[(p[:, 0] >= bas) & (p[:, 0] <= haut)], 0)
    lignes.append(f"  {pid}: [{q[0]:.1f}, {q[1]:.1f}, {q[2]:.1f}],")

mains = []
for n in range(1, 6):
    im = np.array(Image.open(RACINE / f'public/art/main-{n}.webp').convert('RGBA'))
    s = im[:, : int(im.shape[1] * 0.6)]
    q = np.median(lab(s[s[..., 3] > 250][:, :3]), 0)
    mains.append(f"[{q[0]:.1f}, {q[1]:.1f}, {q[2]:.1f}]")

(RACINE / 'src/lib/teintesMains.ts').write_text(
    "// La peau de chaque figurine telle qu'on la voit sur son visage (Lab), et celle des cinq mains en feutrine (public/art/main-1…5).\n"
    "// Écrit par scripts/teintes_mains.py ; lib/mainCaresse.ts s'en sert pour teindre la main qui caresse.\n\n"
    "type Lab = [number, number, number]\n"
    f"export const MAINS: Lab[] = [{', '.join(mains)}]\n"
    "export const TEINTES_MAINS: Record<string, Lab> = {\n" + '\n'.join(lignes) + "\n}\n")
print(len(lignes), 'figurines')
