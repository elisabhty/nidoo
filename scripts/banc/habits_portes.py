#!/usr/bin/env python3
"""Les habits « portés » de la boutique (22 déc. 2026, Elisa : « ça ne fait pas encore très naturel […] génère des vêtements »).
Une seule poupée (la figurine f07, toute en vert vif) a été habillée quarante fois par ElevenLabs (Seedream 5.5), sans bouger
d'un pixel. On retire d'elle tout ce qui n'est pas l'habit : le vert (incrustation), sa tête, sa peau (mains, cou, jambes).
Reste l'habit tel qu'il tombe sur un corps, dans le repère de la toile 600x880 de f07 ; l'appli le pose sur chaque
personnage (src/lib/habille.ts), sur une peau à part (corps.webp), teintée à la sienne.

  python3 scripts/banc/habits_portes.py <dossier des planches> <poupees.png> [noms]
Écrit public/art/tenue/<nom>.webp et src/lib/couture.ts (la boîte de chacun dans la toile).
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd

sys.path.insert(0, str(Path(__file__).parent))
from commun import ART, RACINE  # noqa: E402

SORTIE = RACINE / 'public/art/tenue'
CW, CH = 768, 1024
E, OX, OY = 1.1, 54, 28  # de la toile 600x880 à la case
PLANCHES = {
    'hauts1': ['colroule', 'chemise', 'mariniere', 'torsade', 'sweat', 'gilet', 'losanges', 'polo'],
    'manteaux': ['manteau', 'trench', 'blazer', 'fourrure', 'bomber', 'chevrons', 'doudoune', 'perfecto'],
    'bas': ['jean', 'jupe', 'short', 'tonneau', 'cotele', 'satin', 'tailleur', 'minijupe'],
    'robes': ['robe', 'robemaille', 'velours', 'salopette', 'demizip', 'blouse', 'capuche', 'noel'],
    'chaussures': ['baskets', 'bottes', 'mocassins', 'babies', 'bottines', 'retro', 'sabots', 'cavalieres'],
}
BAS = PLANCHES['bas']
SOULIERS = PLANCHES['chaussures']
ROBES = ['robe', 'robemaille', 'velours', 'salopette']
VESTES = PLANCHES['manteaux']
# leurs photos de la boutique leur ressemblent déjà : on les garde
DEJA = ('jean', 'jupe', 'baskets', 'bottes', 'manteau', 'fourrure', 'blazer', 'trench', 'sweat', 'gilet', 'colroule', 'chemise', 'mariniere', 'torsade')
MAIN = {'colroule': 50, 'fourrure': 52, 'trench': 56, 'capuche': 52}


def lab(rgb):
    return cv2.cvtColor((np.clip(rgb, 0, 255) / 255).astype(np.float32), cv2.COLOR_RGB2LAB)


def lisse(m, s):
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), s)


class Poupee:
    """La poupée de départ : où sont sa tête, ses mains, son cou."""

    def __init__(self, f):
        p = np.array(Image.open(f).convert('RGB'))[:CH, :CW].astype(np.float32)
        self.rgb, self.lab = p, lab(p)
        mk = np.array(Image.open(ART / 'f07-m.webp').convert('RGB'))
        g = np.zeros((CH, CW, 3), np.uint8)
        r = cv2.resize(mk, (int(600 * E), int(880 * E)), interpolation=cv2.INTER_LINEAR)
        g[OY:OY + r.shape[0], OX:OX + r.shape[1]] = r[:CH - OY]
        fig = cv2.absdiff(p.astype(np.uint8), np.full_like(p, 252, np.uint8)).max(2) > 14
        vert = (p[..., 1] - p[..., [0, 2]].max(2)) / np.maximum(p[..., 1], 1) > 0.35
        y = np.arange(CH)[:, None]
        # tout ce qui n'est pas vert au-dessus du col : la tête (le cou se sépare plus bas)
        haut = fig & ~vert & (y < 420)
        n, et, st, _ = cv2.connectedComponentsWithStats(haut.astype(np.uint8))
        self.dessus = nd.binary_fill_holes(et == 1 + np.argmax(st[1:, 4]))
        # le menton : la courbe basse du visage, complétée derrière le cou
        rang = self.dessus.sum(1)
        self.cou = self._cou(rang)
        x0, x1, yj = self.cou
        d = self.dessus.copy()
        d[yj + 1:] = False
        bas = np.array([np.nonzero(d[:, x])[0].max() if d[:, x].any() else 0 for x in range(CW)])
        cx = (x0 + x1) / 2
        X = np.r_[np.arange(x0 - 62, x0 - 1), np.arange(x1 + 2, x1 + 63)]
        c = np.polyfit(X - cx, bas[X], 4)
        self.menton = np.polyval(c, np.arange(CW) - cx)
        for x in range(CW):
            if x0 - 4 <= x <= x1 + 4:
                d[int(self.menton[x]) + 1:, x] = False
        self.tete = garde_grand(d, 4000)
        self.mains = fig & ~vert & (y > 560) & (y < 760)
        self.peau_mains = np.median(self.lab[self.mains & (lisse(self.mains, 2) > 0.95)], axis=0)

    def _cou(self, rang):
        # là où la tête est la plus étroite, juste au-dessus du col
        ys = np.arange(330, 400)
        y = ys[np.argmin(np.where(rang[ys] > 20, rang[ys], 9999))]
        xs = np.nonzero(self.dessus[y])[0]
        return int(xs.min()), int(xs.max()), int(y)


def incruste(c):
    """Retirer le vert vif : l'opacité de ce qui n'en est pas, et la couleur sans reflet vert."""
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    t = (g - np.maximum(r, b)) / np.maximum(g, 12)
    # le vert de la poupée : t ≈ 0,8 (0,6 dans les ombres) ; la sauge de la jupe : 0,08
    v = np.clip((t - 0.16) / 0.38, 0, 1)
    v = v * (g > 26)
    o = c.copy()
    o[..., 1] = np.minimum(g, np.maximum(r, b) * 1.03 + 2) if False else np.where(t > 0.1, np.minimum(g, np.maximum(r, b) * 1.05), g)
    return 1 - v, o


def garde_grand(m, petit=250):
    n, et, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
    o = np.zeros_like(m, bool)
    for i in range(1, n):
        if st[i, 4] >= petit:
            o |= et == i
    return o


def prolonge(rgb, A, lignes, n, dx=0.0):
    """Prolonge l'étoffe vers le haut, derrière ce qui la cachait : `lignes[x]` = le premier pixel visible, `n` pixels de plus."""
    rgb, A = rgb.copy(), A.copy()
    for x in np.nonzero(lignes >= 0)[0]:
        y = int(lignes[x]) + 2
        for k in range(1, n + 3):
            s = y + min(k, 10 + (k % 7))
            if 0 <= y - k and s < CH and A[s, x] > 0.5:
                rgb[y - k, x] = rgb[s, x]
                A[y - k, x] = max(A[y - k, x], 1.0)
    return rgb, A


def peau_de(L, ref, zone, a, seuil=8.5, petit=200):
    """La peau de la poupée dans cette zone : proche de sa couleur, d'un seul tenant, sans trou."""
    Ls = np.dstack([lisse(L[..., i], 1.3) for i in range(3)])
    d = np.sqrt(((Ls[..., 0] - ref[0]) * 0.42) ** 2 + (Ls[..., 1] - ref[1]) ** 2 + (Ls[..., 2] - ref[2]) ** 2)
    m = zone & (d < seuil) & (a > 0.4)
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    m = garde_grand(m, petit)
    return nd.binary_fill_holes(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))))


def tailler(nom, case, P):
    """(couleur, opacité, peau) de l'habit et de ce qu'on voit de peau autour (mains, cou), dans la case."""
    a = case[..., 3] / 255.0
    c0 = case[..., :3].astype(np.float32)
    y = np.arange(CH)[:, None] * np.ones((1, CW))
    X = np.ones((CH, 1)) * np.arange(CW)[None, :]
    A, c = incruste(c0)
    A = A * a
    vert = A < 0.5 * a
    L = lab(c)
    x0, x1, yj = P.cou
    mil = (x0 + x1) / 2
    jamb = np.array([74, 11, 27.0])
    tete = cv2.dilate(P.tete.astype(np.uint8), np.ones((3, 3))).astype(bool)
    peau = np.zeros((CH, CW), bool)
    if nom in SOULIERS or nom in BAS:
        # tout ce qui est au-dessus de l'ourlet du pull (ou du short) vert n'est pas le bas, ni les mains
        ou = np.array([np.nonzero(vert[:, x] & (a[:, x] > 0.5))[0].max() if (vert[:, x] & (a[:, x] > 0.5)).any() else -1 for x in range(CW)])
        for x in range(CW):
            if ou[x] > 0:
                A[:ou[x] + 1, x] = 0
        A[y < (560 if nom in BAS else 760)] = 0
        mains = peau_de(L, P.peau_mains, (np.abs(X - mil) > 78) & (y > 560) & (y < 740), a, 10)
        jambes = peau_de(L, jamb, (y > 640), a, 13, 500) if nom in SOULIERS or nom in ('jupe', 'short', 'satin', 'minijupe') else np.zeros_like(peau)
        if nom in ('sabots', 'retro'):
            jambes &= y < (881 if nom == 'sabots' else 890)
        s = lisse(cv2.dilate((mains | jambes).astype(np.uint8), np.ones((3, 3))), 0.8)
        A *= 1 - np.clip((s - 0.2) / 0.5, 0, 1)
        A *= garde_grand(A > 0.3, 400) | (cv2.dilate(garde_grand(A > 0.3, 400).astype(np.uint8), np.ones((3, 3))) > 0)
        if nom in SOULIERS:
            g = garde_grand(cv2.morphologyEx((A > 0.4).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5))), 900)
            A *= np.clip(lisse(cv2.dilate(g.astype(np.uint8), np.ones((5, 5))), 0.8) * 1.6 - 0.3, 0, 1)
            # rien au-dessus de l'ouverture de chaque chaussure (l'ombre de la jambe)
            for cote in (X < mil, X >= mil):
                l = ((A > 0.5) & cote).sum(1)
                y0 = np.nonzero(l > 0.55 * l.max())[0].min()
                A[(y < y0 - 9) & cote] = 0
        if nom in BAS:
            if nom in ('jupe', 'satin', 'minijupe'):
                A = ourlet_net(nom, A, L, y, peau_de(L, jamb, (y > 690) & (np.abs(X - mil) < 82), a, 13, 500))
            elif nom != 'short':
                A = sans_souliers(nom, c, L, A, y)
            if nom == 'tonneau':
                A[y > 904] = 0
            g = cv2.morphologyEx((A > 0.35).astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7)))
            g = garde_grand(g, 0.2 * g.sum())
            A *= np.clip(lisse(cv2.dilate(g.astype(np.uint8), np.ones((9, 9) if nom == 'short' else (5, 5))), 0.8) * 1.6 - 0.3, 0, 1)
            # la taille, cachée sous le pull : l'étoffe continue de 64 pixels vers le haut, un peu plus étroite
            haut = np.array([np.nonzero(A[:, x] > 0.6)[0].min() if (A[:, x] > 0.6).any() else -1 for x in range(CW)])
            ok = haut >= 0
            yt = int(np.median(haut[ok])) + 3
            xs = np.nonzero(A[yt + 3] > 0.5)[0]
            g0, d0 = xs.min(), xs.max()
            for k in range(1, 72):
                yy = yt - k
                s_ = yt + 1 + (k % 7 if (k // 7) % 2 == 0 else 7 - k % 7)
                r = 0.10 * min(1, k / 64)
                e = (d0 - g0) / 2 * (1 - r)
                m0 = (g0 + d0) / 2
                x = np.arange(CW)
                sx = np.clip(m0 + (x - m0) / (1 - r), g0 + 2, d0 - 2).astype(int)
                op = np.clip(e - np.abs(x - m0) + 0.5, 0, 1)
                nouv = A[yy] < 0.6
                c[yy, nouv] = c[s_, sx][nouv]
                A[yy] = np.where(nouv, op, A[yy])
        return c, A, peau
    # les mains : au bout des manches, de part et d'autre
    m = peau_de(L, P.peau_mains, (np.abs(X - mil) > 70) & (y > 590) & (y < 740), a, 8.5 if nom not in ('trench', 'fourrure', 'capuche') else 7.5, 350)
    for cote in (X < mil, X >= mil):
        g = m & cote
        n, et, st, _ = cv2.connectedComponentsWithStats(g.astype(np.uint8))
        if n < 2:
            continue
        bout = max(range(1, n), key=lambda i: st[i, 1] + st[i, 3] + (st[i, 4] > 500) * 40)
        g = et == bout
        fin = np.nonzero(g.any(1))[0].max()
        g &= y > fin - MAIN.get(nom, 62)
        # colonne par colonne, de la manchette au bout : tout ce qui n'est pas franchement une autre étoffe
        dm = np.sqrt(((L[..., 0] - P.peau_mains[0]) * 0.3) ** 2 + (L[..., 1] - P.peau_mains[1]) ** 2 + (L[..., 2] - P.peau_mains[2]) ** 2)
        g = cv2.morphologyEx(g.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))).astype(bool) & (dm < 24) & (a > 0.02)
        ligne_m = np.array([np.nonzero(g[:, x])[0].min() if g[:, x].any() else -1 for x in range(CW)])
        large = cv2.dilate(g.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))).astype(bool)
        g |= large & (dm < 20) & (a > 0.02) & (y > np.where(ligne_m > 0, ligne_m, fin - 40)[None, :] - 1)
        peau |= g
    # le cou et le décolleté, reliés au dessous du menton
    if nom != 'colroule':
        cou = np.median(L[yj - 4:yj + 6, x0 + 10:x1 - 10].reshape(-1, 3), axis=0)
        k = peau_de(L, cou, (y > P.menton[None, :] + 1) & (y < 480) & (np.abs(X - mil) < 52), a, 11, 60)
        n, et = cv2.connectedComponents(k.astype(np.uint8))
        pris = set(np.unique(et[yj:yj + 14, x0 + 6:x1 - 6])) - {0}
        if pris:
            peau |= np.isin(et, list(pris))
    # contre la main, un filet du vert de dessous : la clé y est plus sévère
    r_, g_, b_ = c0[..., 0], c0[..., 1], c0[..., 2]
    t_ = (g_ - np.maximum(r_, b_)) / np.maximum(g_, 12)
    presv = cv2.dilate((t_ > 0.45).astype(np.uint8), np.ones((13, 13))).astype(bool)
    A = np.where(presv & (t_ > 0.015), A * (1 - np.clip((t_ - 0.015) / 0.12, 0, 1)), A)
    A[tete] = 0
    A[(y > (900 if nom not in ROBES else 935))] = 0
    if nom in ROBES and nom != 'salopette':
        j = peau_de(L, jamb, (y > 740) & (np.abs(X - mil) < 82), a, 13, 500)
        s = lisse(cv2.dilate(j.astype(np.uint8), np.ones((3, 3))), 0.8)
        A *= 1 - np.clip((s - 0.2) / 0.5, 0, 1)
        A = ourlet_net(nom, A, L, y, j)
    if nom == 'salopette':
        A[(y > 882) & (cv2.blur(L[..., 2], (5, 5)) > -3)] = 0
        A[y > 916] = 0
    g = garde_grand(A > 0.35, 1200)
    # un fil gris de chaque côté du pantalon vert : le bord mêlé de vert, pas l'habit
    g = cv2.morphologyEx(g.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 5)))
    g = garde_grand(g, 1200)
    A *= np.clip(lisse(cv2.dilate(g.astype(np.uint8), np.ones((5, 5))), 0.8) * 1.6 - 0.3, 0, 1)
    # l'habit passe derrière la tête : il continue sous le menton et les joues
    ligne = np.full(CW, -1)
    for x in range(CW):
        q = np.nonzero(A[330:470, x] > 0.6)[0]
        if len(q) and tete[330 + q[0] - 4:330 + q[0] + 1, x].any():
            ligne[x] = 330 + q[0]
    c, A = prolonge(c, A, ligne, 26)
    # le bord de la main sous la manchette (dans l'ombre) est encore de la peau : sinon un filet clair y resterait
    dd = np.sqrt(((L[..., 0] - P.peau_mains[0]) * 0.28) ** 2 + (L[..., 1] - P.peau_mains[1]) ** 2 + (L[..., 2] - P.peau_mains[2]) ** 2)
    n_ = 3 if nom in ('trench', 'fourrure', 'capuche', 'colroule', 'polo') else 9
    peau = peau | (cv2.dilate(peau.astype(np.uint8), np.ones((n_, n_))).astype(bool) & (A > 0) & (dd < (11 if n_ == 9 else 7)))
    # la peau dans l'ombre de la manchette, plus orangée : reconnue à sa teinte, tout contre la main
    n_ = 7 if nom in ('losanges', 'bomber', 'manteau', 'robe', 'velours', 'robemaille', 'doudoune', 'torsade', 'demizip', 'salopette') else 17
    ombre = (L[..., 1] > 8.5) & (L[..., 1] < 27) & (L[..., 2] > 17) & (L[..., 2] < 50) & (L[..., 0] > 30) & (L[..., 0] < 84) & (y > 590)
    if nom in ('trench', 'fourrure'):
        ombre &= L[..., 1] > 10.5
    peau = peau | (cv2.dilate((peau & (y > 590)).astype(np.uint8), np.ones((n_, n_))).astype(bool) & ombre & (A > 0))
    # le revers clair du trench, la fausse fourrure crème : presque la couleur de la peau ; la manchette finit là
    if nom in ('trench', 'fourrure'):
        lim = np.where(X < mil, 652 + 0.1 * (X - 215), 657 - 0.19 * (X - 499)) if nom == 'trench' else 651
        peau &= ~((y > 560) & (y < lim))
    # le bord extérieur de la main (un reflet clair) : sous la manchette, jusqu'au bout de la rangée, c'est de la peau
    for cote, sens in ((X < mil, -1), (X >= mil, 1)):
        g = peau & cote & (y > 590)
        lar = g.sum(1)
        if not lar.any():
            continue
        for r in np.nonzero(lar > 0.45 * lar.max())[0]:
            xs = np.nonzero(g[r])[0]
            x = xs.min() if sens < 0 else xs.max()
            while 0 < x < CW - 1 and A[r, x + sens] > 0.02:
                x += sens
                peau[r, x] = True
            peau[r, xs.min():xs.max() + 1] |= A[r, xs.min():xs.max() + 1] > 0
    # sous un haut court, à côté des mains : un fil sombre du pantalon vert
    if nom not in ROBES + ['manteau', 'trench', 'blazer', 'fourrure', 'chevrons']:
        A[(y > (666 if nom in ('chemise', 'capuche') else 659)) & ~cv2.dilate(peau.astype(np.uint8), np.ones((3, 3))).astype(bool)] = 0
    pz = np.zeros_like(peau)
    for x in range(CW):
        if ligne[x] >= 0 and peau[min(CH - 1, ligne[x] + 4), x]:
            pz[ligne[x] - 26:ligne[x] + 5, x] = True
    return c, A, peau | pz


def ourlet_net(nom, A, L, y, jambes):
    """Sous une jupe : l'ourlet. Colonne par colonne, la dernière ligne qui ressemble à l'étoffe plutôt qu'à la peau (même dans
    l'ombre), puis une courbe douce."""
    f = A > 0.5
    Ls = np.dstack([lisse(L[..., i], 1.0) for i in range(3)])
    q = np.nonzero(jambes.sum(0) > 12)[0]
    jx = np.zeros(CW, bool)
    jx[q.min() - 9:q.max() + 10] = True
    pleine = f[:, jx].sum(1) > 0.93 * jx.sum()
    yb = 660 + int(np.argmin(pleine[660:]))  # la fin des lignes pleines : l'ourlet, à quelques pixels près
    et = Ls[yb - 40:yb - 6][f[yb - 40:yb - 6]]
    k = cv2.kmeans(et[::7].astype(np.float32), 5, None, (3, 20, 0.5), 3, cv2.KMEANS_PP_CENTERS)[2]
    d_et = np.min([np.linalg.norm(Ls - v, axis=2) for v in k], axis=0)
    d_pe = np.min([np.linalg.norm(Ls - np.array(v, float), axis=2) for v in ((74, 11, 27), (58, 14, 28), (42, 15, 26), (30, 13, 20))], axis=0)
    fin = np.full(CW, np.nan)
    for x in np.nonzero(jx)[0]:
        r = yb - 12
        while r < yb + 30 and f[r, x] and d_et[r, x] < d_pe[r, x] + 1:
            r += 1
        fin[x] = r
    xs = np.nonzero(jx)[0]
    v = nd.median_filter(fin[xs], 15)
    for _ in range(3):
        c = np.polyfit((xs - xs.mean()) / 50, v, 2)
        e = v - np.polyval(c, (xs - xs.mean()) / 50)
        v = np.where(np.abs(e) > 5, np.polyval(c, (xs - xs.mean()) / 50), v)
    h = np.full(CW, 9999.0)
    h[xs] = 0.5 * nd.gaussian_filter1d(v, 5) + 0.5 * np.polyval(c, (xs - xs.mean()) / 50)
    o = np.clip(h[None, :] - y + 0.5, 0, 1)
    A = np.where(jx[None, :], A * o, A)
    A[int(yb + 45):] = 0
    return A


def mil_(g, d):
    return (g + d) / 2


def sans_souliers(nom, c, L, A, y):
    """Le pantalon sans les chaussures de la poupée : on apprend la couleur de l'étoffe à mi-jambe, celle des souliers en bas."""
    et = L[(A > 0.9) & (y > 800) & (y < 880)]
    so = L[(A > 0.9) & (y > 955)]
    if len(so) < 50:
        return A
    f = np.ones(3) * [0.8, 1, 1]
    Ls = np.dstack([lisse(L[..., i], 1.6) for i in range(3)])

    def loin(v):
        k = cv2.kmeans(v.astype(np.float32), 3, None, (3, 20, 0.5), 3, cv2.KMEANS_PP_CENTERS)[2]
        return np.min([np.linalg.norm((Ls - q) * f, axis=2) for q in k], axis=0)
    dedans = loin(et) < loin(so)
    dedans |= y < 875
    m = (dedans & (A > 0.4)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    m = garde_grand(m, 2500)
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    # l'ourlet : colonne par colonne, une seule fin, lissée
    s = lisse(m, 1.2)
    return np.where(y > 870, A * np.clip((s - 0.35) / 0.3, 0, 1), A)


def jambes_nues(case, P):
    """Les jambes nues de la poupée (celles qu'elle a dans ses ballerines), prolongées vers le haut sous une jupe."""
    a = case[..., 3] / 255.0
    c = case[..., :3].astype(np.float32)
    A, c = incruste(c)
    L = lab(c)
    y = np.arange(CH)[:, None] * np.ones((1, CW))
    X = np.ones((CH, 1)) * np.arange(CW)[None, :]
    mil = (P.cou[0] + P.cou[1]) / 2
    m = peau_de(L, np.array([74, 11, 27.0]), (y > 712) & (np.abs(X - mil) < 84), a, 14, 120)
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    # sous la bride de la ballerine, le pied continue
    m |= cv2.morphologyEx((m & (y > 860)).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((41, 5))).astype(bool)
    # l'entrejambe n'est pas de la peau
    m = m.astype(bool) & (a > 0.5)
    # chaque jambe : deux bords bien droits, sans la bride ni l'ombre de la chaussure ; la peau continue en miroir
    haut, fin = 726, int(np.nonzero(m)[0].max())
    bride = m & (L[..., 1] > 30) & (y > 820)
    net = int(np.nonzero(bride.sum(1) > 6)[0].min()) - 9 if bride.any() else fin
    lignes = np.arange(haut, net)
    al = np.zeros((CH, CW))
    src = c.copy()
    plein = cv2.erode(m.astype(np.uint8), np.ones((1, 9))).astype(bool)
    Y = np.arange(haut - 150, fin + 1)
    for cote in (X < mil, X > mil):
        f = plein & cote
        g = np.array([np.nonzero(f[r])[0].min() - 4 for r in lignes])
        d = np.array([np.nonzero(f[r])[0].max() + 4 for r in lignes])
        pg, pd = np.polyfit(lignes, g, 2), np.polyfit(lignes, d, 2)
        for r in Y:
            u = np.clip(r, haut, net + 14)
            gx, dx = np.polyval(pg, u) + 0.5, np.polyval(pd, u) - 0.5
            k = r
            if k >= net:
                k = 2 * net - 1 - k
            while not haut <= k < net:
                k = 2 * haut - k if k < haut else 2 * net - 1 - k
            v = np.nonzero(f[k])[0]
            x0, x1 = int(gx) - 1, int(dx) + 2
            xs = np.arange(x0, x1 + 1)
            c[r, xs] = src[k, np.clip(xs, v.min() + 1, v.max() - 1)]
            al[r, xs] = np.maximum(al[r, xs], np.clip(xs - gx + 0.5, 0, 1) * np.clip(dx - xs + 0.5, 0, 1))
    return c, al


def poser(rgb, A):
    """De la case à la toile 600x880 de f07 (couleurs prémultipliées, réduites proprement)."""
    M = np.array([[1 / E, 0, -OX / E], [0, 1 / E, -OY / E]], np.float32)
    p = np.dstack([rgb * A[..., None], A * 255]).astype(np.float32)
    p = cv2.GaussianBlur(p, (0, 0), 0.32)
    p = cv2.warpAffine(p, M, (600, 880), flags=cv2.INTER_CUBIC)
    al = np.clip(p[..., 3:] / 255, 0, 1)
    c = np.where(al > 0.004, p[..., :3] / np.maximum(al, 0.004), 0)
    return np.dstack([np.clip(c, 0, 255), al * 255]).round().astype(np.uint8)


def boite(al):
    ys, xs = np.nonzero(al > 3)
    return max(0, xs.min() - 1), max(0, ys.min() - 1), min(600, xs.max() + 2), min(880, ys.max() + 2)


def icone(nom, c, A, pe):
    """L'habit seul, pour la boutique (public/art/mode-<nom>.webp, 320x320) : sans les mains ni le cou, l'intérieur du col
    dans l'ombre, comme sur un mannequin invisible."""
    A = A.copy()
    c = c.copy()
    y = np.arange(CH)[:, None] * np.ones((1, CW))
    if pe is not None and pe.any():
        s = np.clip(lisse(cv2.dilate(pe.astype(np.uint8), np.ones((3, 3))), 0.8) * 1.5 - 0.25, 0, 1)
        cou = pe & (y < 520)
        A = A * (1 - s)
        if cou.any():
            # l'encolure : de haut en haut du col, un creux sombre de la couleur de l'étoffe
            xs = np.nonzero(cou.any(0))[0]
            etoffe = np.median(c[(A > 0.95) & (y < 520)], axis=0)
            col = np.array([np.nonzero(A[372:520, x] > 0.6)[0].min() + 372 if (A[372:520, x] > 0.6).any() else -1 for x in range(CW)])
            g, d = xs.min() - 6, xs.max() + 6
            yg = np.nonzero(A[:, max(0, g - 8):g + 4].max(1) > 0.6)[0].min()
            yd = np.nonzero(A[:, d - 4:d + 8].max(1) > 0.6)[0].min()
            sommet = max(yg, yd, 374) + 4
            mil = (g + d) / 2
            ray = (d - g) / 2
            for x in range(g - 4, d + 5):
                t = np.clip((x - mil) / ray, -1, 1)
                haut = sommet + 5 * (1 - t * t)
                # le dos du col : un croissant ; devant, le vêtement le recouvre
                creux = sommet + 16 + 26 * (1 - t * t)
                for r in range(int(haut), int(creux) + 1):
                    if A[r, x] > 0.97 and r > sommet + 10:
                        break
                    k = np.clip((r - haut) / 34, 0, 1)
                    f = etoffe * (0.7 - 0.3 * k)
                    bord = np.clip(creux - r, 0, 1) if r > creux - 1 else 1
                    c[r, x] = c[r, x] * A[r, x] + f * (1 - A[r, x])
                    A[r, x] = max(A[r, x], bord)
            A[y < max(yg, yd, 374) - 3] *= 0 if nom not in ('colroule', 'doudoune', 'chevrons', 'manteau', 'fourrure', 'capuche', 'demizip') else 1
        # la nuque prolongée derrière la tête ne sert à rien ici
        A[y < 366] = 0
    if nom in BAS:
        yt = np.nonzero((A > 0.6).sum(1) > 60)[0].min()
        A[y < yt + 60] = 0
        # une ceinture cousue dans la même étoffe, un peu bombée, et sa doublure sombre derrière
        xs = np.nonzero(A[yt + 66] > 0.6)[0]
        g, d = xs.min() + 2, xs.max() - 2
        src_c, src_A = c.copy(), A.copy()
        for x in range(g, d + 1):
            t = (x - (g + d) / 2) / ((d - g) / 2)
            y0 = yt + 62 + 8 * (1 - t * t)
            for r in range(int(y0) - 9, int(y0) + 22):
                k = r - y0
                e = src_c[min(CH - 1, int(yt + 84 + (r % 9))), x]
                if k < 0:
                    if t * t < 0.97 and k > -8 * (1 - t * t) - 1:
                        c[r, x], A[r, x] = e * 0.42, 1.0
                    else:
                        A[r, x] = 0
                elif k < 19:
                    f = 1.05 - 0.22 * max(0, 1 - k / 3) - 0.12 * max(0, (k - 14) / 5) - 0.1 * t ** 4
                    c[r, x], A[r, x] = np.clip(e * f, 0, 255), 1.0
                elif k < 21:
                    c[r, x] = src_c[r, x] * 0.62
        A[:, :g] = np.where(y[:, :g] < yt + 84, 0, A[:, :g])
        A[:, d + 1:] = np.where(y[:, d + 1:] < yt + 84, 0, A[:, d + 1:])
    g_ = garde_grand(cv2.morphologyEx((A > 0.4).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5))), 500)
    A = A * np.clip(lisse(cv2.dilate(g_.astype(np.uint8), np.ones((5, 5))), 0.8) * 1.6 - 0.3, 0, 1)
    o = np.dstack([c, A * 255]).clip(0, 255).astype(np.uint8)
    b = np.argwhere(A > 0.05)
    (y0, x0), (y1, x1) = b.min(0), b.max(0) + 1
    im = Image.fromarray(o[y0:y1, x0:x1])
    e = min(284 / im.width, 284 / im.height, 1.75)
    p = np.array(im).astype(np.float32)
    p[..., :3] *= p[..., 3:] / 255
    w, h = round(im.width * e), round(im.height * e)
    p = cv2.resize(p, (w, h), interpolation=cv2.INTER_AREA if e < 1 else cv2.INTER_CUBIC)
    p[..., :3] = np.where(p[..., 3:] > 1, p[..., :3] / np.maximum(p[..., 3:] / 255, 0.004), 0)
    q = np.zeros((320, 320, 4), np.uint8)
    ox, oy = (320 - w) // 2, (320 - h) // 2
    q[oy:oy + h, ox:ox + w] = p.clip(0, 255).round()
    Image.fromarray(q).save(RACINE / f'public/art/mode-{nom}.webp', 'WEBP', quality=88, method=6, alpha_quality=95)


if __name__ == '__main__':
    src, P = Path(sys.argv[1]), Poupee(sys.argv[2])
    SORTIE.mkdir(exist_ok=True)
    B = {}
    for pl, noms in PLANCHES.items():
        I = np.array(Image.open(src / f'{pl}.png').convert('RGBA'))
        for i, nom in enumerate(noms):
            r, q = divmod(i, 4)
            case = I[r * CH:(r + 1) * CH, q * CW:(q + 1) * CW]
            for n, (c, A, pe) in ([(nom, tailler(nom, case, P))] + ([('jambes', (*jambes_nues(case, P), None))] if nom == 'babies' else [])):
                if n != 'jambes' and n not in DEJA:
                    icone(n, c, A, pe)
                o = poser(c, A)
                b = boite(o[..., 3])
                Image.fromarray(o[b[1]:b[3], b[0]:b[2]]).save(SORTIE / f'{n}.webp', 'WEBP', quality=88, method=6, alpha_quality=95)
                B[n] = [int(v) for v in b] + [0]
                if pe is not None and pe.any():
                    # la peau visible (mains, cou), à part : elle prend la couleur du personnage
                    w = np.clip(lisse(pe, 0.7), 0, 1)
                    w = cv2.warpAffine(w, np.array([[1 / E, 0, -OX / E], [0, 1 / E, -OY / E]], np.float32), (600, 880), flags=cv2.INTER_LINEAR)
                    w = (np.clip(w, 0, 1) * 255).round().astype(np.uint8)[b[1]:b[3], b[0]:b[2]]
                    Image.fromarray(np.dstack([w] * 3)).save(SORTIE / f'{n}-p.webp', 'WEBP', lossless=True, method=6)
                    B[n][4] = 1
    pm, L = P.peau_mains, []
    (RACINE / 'src/lib/couture.ts').write_text(
        "// Généré par scripts/banc/habits_portes.py : la boîte de chaque habit porté (public/art/tenue/<nom>.webp) dans la toile\n"
        "// 600x880 de la poupée qui les a tous essayés (f07) : gauche, haut, droite, bas ; puis 1 si on voit sa peau autour\n"
        "// (mains, cou : <nom>-p.webp dit où), à teindre à celle du personnage.\n\n"
        f"export const PEAU_POUPEE: [number, number, number] = [{pm[0]:.1f}, {pm[1]:.1f}, {pm[2]:.1f}]\n\n"
        "export const COUTURE: Record<string, [number, number, number, number, 0 | 1]> = {\n"
        + ''.join(f"  {n}: [{', '.join(map(str, b))}],\n" for n, b in B.items()) + '}\n')
