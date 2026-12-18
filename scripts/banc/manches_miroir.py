"""La manche droite de h14 (chemise blanche) et de fa2 (sous-pull blanc), mangée par le détourage sur le fond blanc
d'origine (Elisa, 18 déc. : « que les détourages soient parfaits ») : dans toutes leurs couleurs de peau, l'épaule et
le bord extérieur de la manche droite étaient rongés, en escalier. On les refait d'après la manche gauche, en miroir
autour de l'axe des poignets : seulement le côté extérieur de la manche (à partir de `DEPUIS` px de l'axe), sous le
menton et au-dessus du poignet, sans toucher à la main, aux cheveux ni à la barbe ; un raccord fondu sur 5 px.
Le masque (<id>-m.webp) suit, pour que les habits de la boutique se posent sur la nouvelle épaule.
  python3 scripts/banc/manches_miroir.py            # planche avant / après : /tmp/t/banc/manches.png
  python3 scripts/banc/manches_miroir.py --ecrire   # corrige les images (une seule fois)"""
import sys
from pathlib import Path
import numpy as np
import cv2
from scipy import ndimage
from PIL import Image
from commun import *

D = Path(__file__).resolve().parents[2] / 'public/art/persos'
# les bandes à refaire : (de la ligne, à la ligne, à partir de combien de px à droite de l'axe des poignets)
# h14 : le haut de l'épaule, rongé jusqu'au col ; puis le dehors de la manche jusqu'au poignet (la main est gardée).
# fa2 : sous le bas de son voile, le dehors de la manche jusqu'au poignet.
DEPUIS = {'h14': [(158, 197, 31), (197, 290, 44)], 'fa2': [(170, 292, 50)]}
RACCORD = 5
BOUCHER = {'fa2': [(192, 160, 222, 192)]}

def charger(nom):
    return np.array(Image.open(D / nom).convert('RGBA'))

def miroir(pid, im, m):
    mn = MAINS[pid]
    c = (mn[0] + mn[2]) / 2 * W
    out, mo = im.copy(), m.copy()
    peau = m[..., 0] > 128
    cheveux = m[..., 1] > 128
    haut = np.abs(m[..., 2].astype(int) - 10) <= 4
    for y0, y1, d in DEPUIS[pid]:
        for y in range(y0, y1):
            for x in range(int(c + d) - RACCORD, W):
                q = int(round(2 * c - x))
                if not 0 <= q < W:
                    continue
                if peau[y, x] or cheveux[y, x] or peau[y, q] or cheveux[y, q]:
                    continue
                # ce qui est en place et n'est pas le haut (la main d'une autre peau, la ceinture) reste
                if im[y, x, 3] >= 250 and not haut[y, x]:
                    continue
                w = min(1.0, max(0.0, (x - (c + d - RACCORD)) / RACCORD))
                a0, a1 = im[y, x, 3] / 255, im[y, q, 3] / 255
                a = a0 * (1 - w) + a1 * w
                if a > 1e-3:
                    out[y, x, :3] = np.clip((im[y, x, :3] * a0 * (1 - w) + im[y, q, :3] * a1 * w) / a + 0.5, 0, 255)
                out[y, x, 3] = int(round(a * 255))
                if w >= 0.5:
                    mo[y, x] = m[y, q]
    # fa2 : l'encoche entre la pointe de son voile et le haut de l'épaule (rien en face, le voile y couvre l'épaule)
    for x0, y0, x1, y1 in BOUCHER.get(pid, []):
        sil = out[y0:y1, x0:x1, 3] > 128
        plein = ndimage.binary_closing(np.pad(sil, 4, mode='edge'), structure=disque(4))[4:-4, 4:-4]
        trou = np.zeros((H, W), bool)
        trou[y0:y1, x0:x1] = plein & ~sil
        if trou.any():
            rgb = cv2.inpaint(np.ascontiguousarray(out[..., :3]), trou.astype(np.uint8) * 255, 3, cv2.INPAINT_TELEA)
            out[..., :3][trou] = rgb[trou]
            out[..., 3][trou] = 255
            mo[trou] = (0, 0, 10)
    return out, mo

def disque(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r

def cases(pid):
    return [f'{pid}.webp'] + [f'{pid}-t{t}.webp' for t in PEAUX.get(pid, [])]

if __name__ == '__main__':
    ecrire = '--ecrire' in sys.argv
    planche = []
    for pid in DEPUIS:
        m = np.array(Image.open(D / f'{pid}-m.webp').convert('RGB'))
        for nom in cases(pid):
            im = charger(nom)
            neuf, mo = miroir(pid, im, m)
            for x in (im, neuf):
                t = Image.new('RGBA', (W, H), (45, 40, 70, 255)); t.alpha_composite(Image.fromarray(x))
                planche.append(t.convert('RGB').crop((120, 110, 300, 330)))
            if ecrire:
                Image.fromarray(neuf).save(D / nom, 'WEBP', quality=92, method=6, exact=True)
        if ecrire:
            Image.fromarray(mo).save(D / f'{pid}-m.webp', 'WEBP', lossless=True, quality=100, method=6, exact=True)
    cw, ch = planche[0].size
    cols = 12
    o = Image.new('RGB', (cw * cols, ch * ((len(planche) + cols - 1) // cols)))
    for i, t in enumerate(planche):
        o.paste(t, ((i % cols) * cw, (i // cols) * ch))
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    o.save('/tmp/t/banc/manches.png')
    print('planche /tmp/t/banc/manches.png', '(écrit)' if ecrire else '')
