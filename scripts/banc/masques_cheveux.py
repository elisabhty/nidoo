"""Les « cheveux » du masque qui sont en fait le haut de la figurine (et qui restaient donc sous tous les habits).

fa1 porte un sweat à capuche : le haut de sa capuche, de chaque côté du cou, était rangé dans les cheveux du masque.
Avec n'importe quel haut de la boutique, il en restait deux bosses kaki contre le cou (18 déc. 2026).

On ne devine rien pour les autres figurines : la liste dit où regarder (une boîte autour du cou) et à quoi on
reconnaît le haut (plus clair et moins roux que les cheveux, en Lab). Ce qui est sombre reste aux cheveux — l'ombre
sous la mâchoire a leur couleur — sauf ce qui se trouve pris entre deux morceaux du haut.

Et, sur toutes les figurines, les petits îlots de « cheveux » posés au milieu du haut (voir `ilots`).

  python3 scripts/banc/masques_cheveux.py            # montre ce qui changerait
  python3 scripts/banc/masques_cheveux.py --ecrire   # corrige public/art/persos/<id>-m.webp
"""
import sys
import numpy as np
from scipy import ndimage
from commun import image, masque, lab, ecrire_masque

# figurine : (x0, y0, x1, y1) de la boîte, a* maximal et L minimal du haut
CAS = {
    'fa1': dict(boite=(110, 150, 206, 180), a_max=4.0, l_min=30.0),
}
PETIT = 6  # un îlot plus petit ne compte pas


def corriger(pid, boite, a_max, l_min):
    im, mk, L = image(pid), masque(pid), None
    L = lab(im)
    cheveux = mk[..., 1] > 128
    haut = (mk[..., 2] >= 5) & (mk[..., 2] < 15) & (mk[..., 0] < 128) & ~cheveux
    x0, y0, x1, y1 = boite
    ici = np.zeros_like(cheveux)
    ici[y0:y1, x0:x1] = True
    cand = cheveux & ici & (im[..., 3] > 200) & (L[..., 1] < a_max) & (L[..., 0] > l_min)
    # seulement ce qui tient au haut (à deux pixels près), en îlots d'au moins PETIT pixels
    pres = ndimage.binary_dilation(haut, iterations=2)
    lab_, n = ndimage.label(cand, structure=np.ones((3, 3)))
    garde = np.zeros_like(cand)
    for i in range(1, n + 1):
        c = lab_ == i
        if c.sum() >= PETIT and (c & pres).any():
            garde |= c
    # … et ce qui reste pris entre eux et le haut (l'ombre d'un pli de la capuche, huit pixels au plus) : sinon ce bout
    # de « cheveux » resterait seul contre le cou, comme un point noir
    entre = ndimage.binary_closing(garde | (haut & ici), structure=np.ones((9, 9)))
    garde |= entre & cheveux & ici
    return mk, garde


def ilots(pid, mk=None):
    """Les petits îlots de « cheveux » posés sur son haut (au moins 45 % de leur tour, et presque pas de vide autour) :
    un trait de deux lignes en travers du pull de gm2 (resté d'une retouche de sa barbe), un reste de l'ombre de la
    capuche de fa1. Rangés dans les cheveux, ils repassaient devant tous les habits — un tiret blanc sur la poitrine."""
    mk = masque(pid) if mk is None else mk
    im = image(pid)
    cheveux = mk[..., 1] > 128
    haut = (mk[..., 2] >= 5) & (mk[..., 2] < 15) & (mk[..., 0] < 128) & ~cheveux
    lab_, n = ndimage.label(cheveux, structure=np.ones((3, 3)))
    garde = np.zeros_like(cheveux)
    for i in range(1, n + 1):
        c = lab_ == i
        if not 4 <= c.sum() <= 60:
            continue
        tour = ndimage.binary_dilation(c, iterations=2) & ~c
        if (tour & haut).sum() >= 0.45 * tour.sum() and (tour & (im[..., 3] < 40)).sum() <= 0.2 * tour.sum():
            garde |= c
    return garde


if __name__ == '__main__':
    from commun import IDS
    ecrire = '--ecrire' in sys.argv
    for pid in IDS:
        mk = masque(pid)
        garde = np.zeros(mk.shape[:2], bool)
        if pid in CAS:
            mk, garde = corriger(pid, **CAS[pid])
            mk = mk.copy()
            mk[garde] = (0, 0, 10)
        petits = ilots(pid, mk)
        if not garde.any() and not petits.any():
            continue
        print(f'{pid} : {int(garde.sum())} pixels de « cheveux » rendus à son haut, {int(petits.sum())} en petits îlots')
        if ecrire:
            mk = mk.copy()
            mk[petits] = (0, 0, 10)
            ecrire_masque(pid, mk)
            print('  écrit')
