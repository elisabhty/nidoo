"""Le contour des mains. Autour de chaque main, le masque de la figurine rangeait un anneau d'un ou deux pixels dans
son haut (ou son bas) au lieu de sa peau — et cet anneau, dans l'image, est le liseré clair du détourage d'origine
(une ligne blanche entre la main et le pantalon, très visible sur les peaux foncées). Dès qu'on changeait de bas, il
restait seul : un pointillé blanc entre la jupe et la main (Elisa, 18 déc. : « refais une passe »).
- le masque (<id>-m.webp) : cet anneau devient de la peau — la main garde son contour devant les habits ;
- les images (toutes les peaux) : l'anneau, quand il est plus clair que la peau, prend la couleur de la peau voisine
  (un rien plus sombre) ; le bord à demi transparent de la main aussi (plus de blanc mêlé).
  python3 scripts/banc/mains_contour.py            # planche avant / après : /tmp/t/banc/mains.png
  python3 scripts/banc/mains_contour.py --ecrire   # écrit masques et images (une seule fois)
  python3 scripts/banc/mains_contour.py --completer [--ecrire]   # les mains dont le masque n'avait qu'un morceau (f06)"""
import sys
from pathlib import Path
import numpy as np
import cv2
from scipy import ndimage
from PIL import Image
from commun import *

TROIS = np.ones((3, 3), bool)
VOIR = ['f10-t5', 'h01-t5', 'f13', 'fa3', 'gm5', 'ga1']

def mains(mk):
    """Les mains (et les bras nus) d'après le masque : les morceaux de peau sur les côtés, à hauteur des hanches."""
    lab_, n = ndimage.label(mk[..., 0] > 128)
    res = []
    for i in range(1, n + 1):
        c = lab_ == i
        s = int(c.sum())
        if s < 100 or s > 5000:
            continue
        ys, xs = np.where(c)
        if not 0.48 * H < ys.mean() < 0.82 * H or abs(xs.mean() - W / 2) < 0.11 * W or ys.max() > 0.87 * H:
            continue
        res.append(c)
    return res

def ligne_claire(im, mk, c, autour):
    """Dans `autour`, la ligne claire du détourage : pâle, pas plus sombre que la peau de la main, et plus claire que
    l'habit juste derrière elle."""
    libre = (mk[..., 0] < 128) & (mk[..., 1] < 128)
    habit = libre & (mk[..., 2] >= 5) & (mk[..., 2] <= 40)
    LAB = lab(im)
    L, C = LAB[..., 0], np.hypot(LAB[..., 1], LAB[..., 2])
    a = im[..., 3]
    fond = ndimage.binary_erosion(c, structure=TROIS, iterations=3) & (a >= 250)
    if fond.sum() < 20:
        return np.zeros((H, W), bool)
    Ld = float(np.median(L[fond]))
    loin = habit & (a > 200) & ndimage.binary_dilation(c, structure=TROIS, iterations=9) & ~ndimage.binary_dilation(c, structure=TROIS, iterations=4)
    k = loin.astype(np.float32)
    n = cv2.blur(k, (11, 11))
    Lg = np.where(n > 0.02, cv2.blur(L * k, (11, 11)) / np.maximum(n, 1e-6), np.nan)
    return autour & libre & (a > 40) & (C < 20) & (L > Ld - 3) & (np.isnan(Lg) | (L > Lg + 8))

def anneau(mk, im):
    """L'anneau mal rangé autour des mains : de l'habit mince (moins de 5 px) collé à la main, sous le poignet ; le
    bord de la silhouette resté sans zone ; et la ligne claire du détourage."""
    r = np.zeros((H, W), bool)
    ms = mains(mk)
    libre = (mk[..., 0] < 128) & (mk[..., 1] < 128)
    a = im[..., 3]
    for c in ms:
        pres = ndimage.binary_dilation(c, structure=TROIS, iterations=3) & ~c
        haut = int(np.where(c.any(1))[0].min())
        ici = np.zeros((H, W), bool)
        for zone in (10, 20, 30):
            z = (mk[..., 2] == zone) & libre
            ici |= z & ~ndimage.binary_opening(z, structure=np.ones((5, 5), bool)) & pres
        ici |= (mk[..., 2] == 0) & libre & (a > 40) & ndimage.binary_dilation(c, structure=TROIS, iterations=2)
        ici |= ligne_claire(im, mk, c, pres)
        ici[:haut + 2] = False
        # seulement ce qui tient à la main
        lab_, n = ndimage.label(ici | c, structure=TROIS)
        tient = lab_ == lab_[c][0]
        r |= ici & tient
    return r, ms

def prolonger(rgb, connu, fois=7):
    rgb = rgb.astype(np.float32).copy()
    k = connu.astype(np.float32)
    for _ in range(fois):
        s = cv2.blur(rgb * k[..., None], (3, 3))
        n = cv2.blur(k, (3, 3))
        neuf = (k < 0.5) & (n > 0.05)
        rgb[neuf] = s[neuf] / n[neuf][:, None]
        k = np.where(neuf, 1.0, k)
    return rgb, k > 0.5

def recolorer(im, r, ms, mk):
    """L'anneau et le bord de la main (2 px) prennent la couleur de la peau du milieu de la main, un rien plus sombre :
    l'anneau sauf s'il est nettement plus sombre (une ombre de contact reste), le bord s'il est plus clair. Au-dessus du
    poignet, le long du revers de la manche, la ligne claire prend la couleur de ce qui l'entoure."""
    out = im.copy()
    L = lab(im)[..., 0]
    a = im[..., 3]
    for c in ms:
        zone = ndimage.binary_dilation(c, structure=TROIS, iterations=5)
        fond = ndimage.binary_erosion(c, structure=TROIS, iterations=3) & (a >= 250)
        if fond.sum() < 20:
            continue
        F, ok = prolonger(im[..., :3], fond, fois=12)
        cible = np.clip(F * 0.96, 0, 255)
        Lc = lab(cible.astype(np.uint8))[..., 0]
        bord = c & ~ndimage.binary_erosion(c, structure=TROIS, iterations=2)
        change = zone & ok & (a > 0) & ((r & (L > Lc - 8)) | (bord & (L > Lc + 2)))
        out[..., :3][change] = (cible[change] + 0.5).astype(np.uint8)
        # la ligne claire au-dessus du poignet (pas de la peau : elle prend la couleur de ses voisins)
        autour = ndimage.binary_dilation(c, structure=np.ones((17, 7), bool)) & ~c & ~r
        pale = ligne_claire(im, mk, c, autour)
        if pale.any():
            G, ok2 = prolonger(out[..., :3], (a >= 250) & ~pale & ~ndimage.binary_dilation(pale, structure=TROIS) | change, fois=4)
            pale &= ok2
            out[..., :3][pale] = (G[pale] + 0.5).astype(np.uint8)
    return out

def completer(pid, mk, im):
    """Une main dont le masque n'a qu'un morceau (la main droite de f06 : sa moitié extérieure était rangée dans son
    pull — dès qu'elle changeait de haut, il lui restait un bout de main orange au bout de la manche). La peau du masque
    s'étend, dans la boîte de la main, à ce qui a la couleur de cette main plutôt que celle de la manche juste au-dessus.
    Rend le masque corrigé et le nombre de pixels rendus à la peau."""
    if pid not in MAINS:
        return mk, 0
    mn = MAINS[pid]
    lw = mn[4] * W
    LAB = lab(im)
    a = im[..., 3]
    out = mk.copy()
    total = 0
    for x, y in ((mn[0], mn[1]), (mn[2], mn[3])):
        cx, cy = x * W, y * H
        boite = np.zeros((H, W), bool)
        boite[int(cy - 0.3 * lw):int(cy + 1.5 * lw), int(cx - 0.9 * lw):int(cx + 0.9 * lw)] = True
        peau = (out[..., 0] > 128) & boite
        if peau.sum() >= 0.8 * 0.7 * lw * lw or peau.sum() < 20:
            continue                      # une main entière (ou introuvable) : rien à faire
        manche = np.zeros((H, W), bool)
        manche[int(cy - 1.6 * lw):int(cy - 0.5 * lw), int(cx - 0.9 * lw):int(cx + 0.9 * lw)] = True
        manche &= (out[..., 2] >= 5) & (out[..., 2] < 15) & (out[..., 0] < 128) & (out[..., 1] < 128) & (a > 250)
        if manche.sum() < 20:
            continue
        cp, cm = np.median(LAB[peau & (a > 250)], axis=0), np.median(LAB[manche], axis=0)
        dp = np.sqrt(((LAB - cp) ** 2 * (0.5, 1, 1)).sum(-1))
        dm = np.sqrt(((LAB - cm) ** 2 * (0.5, 1, 1)).sum(-1))
        cand = boite & (a > 40) & (out[..., 0] < 128) & (out[..., 1] < 128) & (out[..., 2] < 40) & (dp < dm) & (dp < 22)
        # seulement ce qui tient à la main déjà connue
        lab_, n = ndimage.label(cand | peau, structure=TROIS)
        ids = np.unique(lab_[peau])
        plus = cand & np.isin(lab_, ids[ids > 0])
        plus = ndimage.binary_closing(plus | peau, structure=TROIS, iterations=1) & boite & (a > 40) & (out[..., 1] < 128)
        # sans les pointes fines (le bord de la manche, mêlé de la couleur de la main)
        plus = ndimage.binary_opening(plus, structure=TROIS, iterations=2) & ~peau
        out[plus] = (255, 0, 0)
        total += int(plus.sum())
    return out, total

def fichiers(pid):
    return [f'{pid}.webp'] + [f'{pid}-t{t}.webp' for t in PEAUX.get(pid, [])]

if __name__ == '__main__':
    ecrire = '--ecrire' in sys.argv
    seuls = [a for a in sys.argv[1:] if not a.startswith('--')]
    ids = sorted(set(m.group(1) for m in (re.match(r'(\w+)-m\.webp$', f.name) for f in ART.glob('*-m.webp')) if m))
    planche, total = [], 0
    if '--completer' in sys.argv:
        # les mains dont le masque est incomplet : le masque, puis leur anneau et leur contour (images de la figurine)
        for pid in ids:
            mk0 = masque(pid)
            mk, n = completer(pid, mk0, image(pid))
            if not n:
                continue
            r, ms = anneau(mk, image(pid))
            print(' ', pid, n, 'px rendus à la main ;', int(r.sum()), 'px d’anneau')
            if ecrire:
                for nom in fichiers(pid):
                    im = np.array(Image.open(ART / nom).convert('RGBA'))
                    neuf = recolorer(im, r, ms, mk)
                    if (neuf != im).any():
                        Image.fromarray(neuf).save(ART / nom, 'WEBP', quality=93, method=6, exact=True)
                mk = mk.copy(); mk[r] = (255, 0, 0)
                Image.fromarray(mk).save(ART / f'{pid}-m.webp', 'WEBP', lossless=True, quality=100, method=6, exact=True)
            v = np.zeros((H, W, 3), np.uint8); v[mk0[..., 0] > 128] = (230, 180, 150); v[(mk[..., 0] > 128) & (mk0[..., 0] < 128)] = (255, 0, 160)
            Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
            Image.fromarray(v).crop((40, 250, 260, 350)).resize((880, 400), Image.NEAREST).save(f'/tmp/t/banc/main-{pid}.png')
        sys.exit(0)
    for pid in ids:
        if seuls and pid not in seuls:
            continue
        mk = masque(pid)
        r, ms = anneau(mk, image(pid))
        if len(ms) != 2:
            print(' ', pid, len(ms), 'mains trouvées')
        total += int(r.sum())
        for nom in fichiers(pid):
            im = np.array(Image.open(ART / nom).convert('RGBA'))
            neuf = recolorer(im, r, ms, mk)
            if ms and (nom.replace('.webp', '') in VOIR):
                for c in ms:
                    ys, xs = np.where(c)
                    x0, y0 = max(0, min(W - 52, int(xs.mean()) - 26)), max(0, min(H - 52, int(ys.mean()) - 22))
                    for x in (im, neuf):
                        t = Image.new('RGBA', (W, H), (45, 40, 70, 255))
                        t.alpha_composite(Image.fromarray(x))
                        planche.append(t.convert('RGB').crop((x0, y0, x0 + 52, y0 + 52)).resize((182, 182), Image.NEAREST))
            if ecrire and (neuf != im).any():
                Image.fromarray(neuf).save(ART / nom, 'WEBP', quality=92, method=6, exact=True)
        if ecrire and r.any():
            mk = mk.copy(); mk[r] = (255, 0, 0)
            Image.fromarray(mk).save(ART / f'{pid}-m.webp', 'WEBP', lossless=True, quality=100, method=6, exact=True)
    cols = 12
    o = Image.new('RGB', (182 * cols, 182 * ((len(planche) + cols - 1) // cols)))
    for i, t in enumerate(planche):
        o.paste(t, ((i % cols) * 182, (i // cols) * 182))
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    o.save('/tmp/t/banc/mains.png')
    print(len(ids), 'figurines ;', total, 'px d’anneau ; planche /tmp/t/banc/mains.png', '(écrit)' if ecrire else '')
