"""Le contour des chaussures blanches. Détourées sur le fond blanc d'origine, elles ont un bord en escalier, avec de
petites pointes et de petites encoches (1 à 3 px) — Elisa, 18 déc. : « que les détourages soient parfaits », « refais une
passe ». On les polit, sans les redessiner :
- la silhouette de chaque chaussure (le masque dit où elles sont) est fermée puis ouverte (rayon 2 px : les encoches se
  comblent, les pointes partent), son contour lissé, puis anticrénelé ;
- ce qui est comblé prend la couleur de la chaussure voisine ; le reste de l'image n'est pas touché (ni le bas du
  pantalon, ni la jambe) ; le masque suit (les pixels comblés sont des chaussures).
Seulement les chaussures claires : les autres (cuir, sandales) ont été bien détourées, et leurs détails fins y perdraient.
  python3 scripts/banc/chaussures_contour.py [ids…]     # planche avant / après : /tmp/t/banc/chaussures.png
  python3 scripts/banc/chaussures_contour.py --ecrire   # écrit images et masques (une seule fois)"""
import sys
from pathlib import Path
import numpy as np
import cv2
from scipy import ndimage
from PIL import Image
from commun import *
import mains_contour as mc

def disque(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r

def claires(im, mk):
    z = (mk[..., 2] >= 35) & (mk[..., 2] <= 40) & (mk[..., 0] < 128) & (mk[..., 1] < 128) & (im[..., 3] > 250)
    if z.sum() < 200:
        return False
    L = lab(im)
    return float(np.median(L[..., 0][z])) > 80 and float(np.median(np.hypot(L[..., 1], L[..., 2])[z])) < 12

def polir(im, mk):
    """L'image aux chaussures polies, et les pixels devenus chaussure."""
    a = im[..., 3]
    ch = (mk[..., 2] >= 35) & (mk[..., 2] <= 40) & (mk[..., 0] < 128) & (mk[..., 1] < 128)
    if ch.sum() < 200:
        return im, np.zeros((H, W), bool)
    haut = int(np.where(ch.any(1))[0].min())
    # une chaussette blanche qui touche la chaussure (les « jambes couvertes » du masque, à sa hauteur) se polit avec elle :
    # c'est souvent un reste du fond blanc, une barre qui dépasse à côté de la cheville
    LAB = lab(im)
    blanc = (LAB[..., 0] > 80) & (np.hypot(LAB[..., 1], LAB[..., 2]) < 12)
    chaussette = (mk[..., 2] == 30) & (mk[..., 0] < 128) & (mk[..., 1] < 128) & blanc
    chaussette[:haut - 6] = False
    lab_, n = ndimage.label(chaussette | ch)
    ids_ = np.unique(lab_[ch])
    ch = ch | (chaussette & np.isin(lab_, ids_[ids_ > 0]))
    haut = int(np.where(ch.any(1))[0].min())
    # où l'on travaille : autour des chaussures (5 px), jamais au-dessus d'elles, jamais sur ce qui est un autre habit
    # ou de la peau (le bas du pantalon, une cheville)
    autres = (a > 128) & ~ch & (mk.sum(-1) > 0)
    zone = ndimage.binary_dilation(ch, structure=disque(5)) & ~ndimage.binary_dilation(autres, structure=disque(1))
    zone[:haut] = False
    # (à partir d'une opacité de 60 : dans les autres couleurs de peau, les chaussures reprises sur la figurine de départ
    # ont un pourtour à demi transparent, qui est bien de la chaussure — à 128, elles rétrécissaient)
    sil = a > 60
    # la silhouette vue par les chaussures seules (le pantalon, au-dessus, compte comme plein : pas d'encoche à la jonction)
    plein = sil.copy()
    s = ndimage.binary_closing(np.pad(plein, 4), structure=disque(2))[4:-4, 4:-4]
    s = ndimage.binary_opening(np.pad(s, 4, constant_values=False), structure=disque(3))[4:-4, 4:-4] | (sil & ~zone)
    # le contour lissé et anticrénelé : vu 4 fois plus grand, adouci, seuillé, ramené
    g = cv2.resize(s.astype(np.uint8) * 255, (W * 4, H * 4), interpolation=cv2.INTER_LINEAR)
    g = np.where(cv2.GaussianBlur(g, (0, 0), 3.2) > 127, 255, 0).astype(np.uint8)
    doux = cv2.resize(g, (W, H), interpolation=cv2.INTER_AREA)
    out = im.copy()
    al = np.where(zone, doux, a).astype(np.uint8)
    # la couleur de ce qui est comblé : celle de la chaussure d'à côté
    F, ok = mc.prolonger(im[..., :3], ch & (a > 250), fois=6)
    comble = zone & (al > a) & ok
    out[..., :3][comble] = np.clip(F[comble] + 0.5, 0, 255).astype(np.uint8)
    al = np.where(zone & (al > a) & ~ok, a, al)
    out[..., 3] = al
    return out, comble & (al > 128) & ~(a > 128)

def fichiers(pid):
    return [f'{pid}.webp'] + [f'{pid}-t{t}.webp' for t in PEAUX.get(pid, [])]

if __name__ == '__main__':
    ecrire = '--ecrire' in sys.argv
    seuls = [x for x in sys.argv[1:] if not x.startswith('--')]
    ids = sorted(set(m.group(1) for m in (re.match(r'(\w+)-m\.webp$', f.name) for f in ART.glob('*-m.webp')) if m))
    tu, nb = [], 0
    for pid in ids:
        if seuls and pid not in seuls:
            continue
        mk = masque(pid)
        base = image(pid)
        if not claires(base, mk):
            continue
        mk2 = mk.copy()
        for nom in fichiers(pid):
            im = np.array(Image.open(ART / nom).convert('RGBA'))
            neuf, plus = polir(im, mk)
            if nom == f'{pid}.webp':
                mk2[plus] = (0, 0, 38)
                for x in (im, neuf):
                    t = Image.new('RGBA', (W, H), (124, 92, 255, 255))
                    t.alpha_composite(Image.fromarray(x))
                    tu.append(t.convert('RGB').crop((85, 378, 215, 440)).resize((390, 186), Image.NEAREST))
            if ecrire and (neuf != im).any():
                Image.fromarray(neuf).save(ART / nom, 'WEBP', quality=95, method=6, exact=True)
                nb += 1
        if ecrire and (mk2 != mk).any():
            Image.fromarray(mk2).save(ART / f'{pid}-m.webp', 'WEBP', lossless=True, quality=100, method=6, exact=True)
    cols = 6
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    for k in range(0, len(tu), 36):
        lot = tu[k:k + 36]
        o = Image.new('RGB', (260 * cols, 124 * ((len(lot) + cols - 1) // cols)), (124, 92, 255))
        for i, t in enumerate(lot):
            o.paste(t.resize((260, 124), Image.NEAREST), ((i % cols) * 260, (i // cols) * 124))
        o.save(f'/tmp/t/banc/chaussures-{k // 36}.png')
    print(len(tu) // 2, 'figurines aux chaussures claires ;', nb, 'images écrites' if ecrire else '(rien d’écrit)')
