#!/usr/bin/env python3
"""Les 82 figurines en haute définition, et les calques qui servent à les habiller (22 déc. 2026).
Part des découpes de hd_decoupe.py (planches 2K), remet la peau de chacune à sa couleur, range chaque pixel dans sa zone
(masque), puis sépare : la tête (cheveux, visage, bijoux — coupée au menton), son haut avec ses bras, son bas, ses chaussures.
Une fois habillée, la figurine garde sa tête et ses calques à elle ; le reste vient des habits portés (habits_portes.py).

  python3 scripts/banc/hd_personnages.py <découpes hd> [--ecrire] [ids]
Écrit public/art/persos/hd/<id>.webp (600x880), -m.webp (zones), -c.webp (quatre calques : tête | haut // bas | souliers),
et refait <id>.webp (300x440, pour les galeries) à partir d'eux.
"""
import re
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd

sys.path.insert(0, str(Path(__file__).parent))
from commun import ART, IDS, RACINE  # noqa: E402

W, H = 600, 880
SRC = (RACINE / 'src/lib/visages.ts').read_text()
SK = {a: [float(x) for x in b.split(',')] for a, b in re.findall(r"^\s+(\w+): \{.*?sk: \[([^\]]+)\]", SRC, re.M)}
YEUX = {a: ([float(x) for x in b.split(',')], [float(x) for x in c.split(',')]) for a, b, c in re.findall(r"^\s+(\w+): \{ e: \[([^\]]+)\], mo: \[([^\]]+)\]", SRC, re.M)}
PEAUX = {a: {int(t): [float(x) for x in l.split(',')] for t, l in re.findall(r"t: (\d), lab: \[([^\]]+)\]", b)} for a, b in re.findall(r"^\s+(\w+): \[(\{ t:.*)\],", (RACINE / 'src/lib/peaux.ts').read_text(), re.M)}
POIGNETS = {a: [float(x) for x in b.split(',')] for a, b in re.findall(r"^\s+(\w+): \[([^\]]+)\]", (RACINE / 'src/lib/mains.ts').read_text(), re.M)}
CORPS = {a: [float(x) for x in b.split(',')] for a, b in re.findall(r"^\s+(\w+): \[([^\]]+)\]", (RACINE / 'src/lib/corps.ts').read_text(), re.M)}
VOILES = ('f04', 'f16', 'gf4', 'fa2')
SEULS = ('f19', 'h19', 'fi7', 'gi7')  # générées une par une : pas de planche 2K
# les zones
RIEN, PEAU, CHEVEUX, IRIS, BOUCHE, SOURCIL, HAUT, BAS, JAMBES, SOULIERS, DIVERS = range(11)
CODE = {PEAU: (255, 0, 0), CHEVEUX: (0, 255, 0), IRIS: (0, 0, 255), BOUCHE: (0, 0, 170), SOURCIL: (0, 0, 85), HAUT: (0, 0, 10), BAS: (0, 0, 20), JAMBES: (0, 0, 30), SOULIERS: (0, 0, 38), DIVERS: (0, 0, 0)}


def menton(pid):
    e, mo = YEUX[pid]
    return mo[1] + ((e[2] - e[0]) * 300 / 440) * 0.42


def lisse(m, s):
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), s)


def vers_lab(rgb):
    return cv2.cvtColor((np.clip(rgb, 0, 255) / 255).astype(np.float32), cv2.COLOR_RGB2LAB)


def vers_rgb(lab):
    return np.clip(cv2.cvtColor(lab.astype(np.float32), cv2.COLOR_LAB2RGB) * 255, 0, 255)


def teindre(rgb, w, de, vers):
    """La peau d'une couleur à une autre, en gardant son relief et ses joues (même calcul que teindrePeau dans habille.ts)."""
    L = vers_lab(rgb)
    k = np.clip((vers[0] / de[0]) ** 0.75, 0.45, 1.35)
    o = np.dstack([vers[0] + (L[..., 0] - de[0]) * k, vers[1] + (L[..., 1] - de[1]) * 0.85, vers[2] + (L[..., 2] - de[2]) * 0.85])
    o = vers_rgb(o)
    return rgb * (1 - w[..., None]) + o * w[..., None]


def etiquettes(m):
    """Le masque 300x440 en zones, agrandi en douceur (la zone la plus présente à chaque pixel)."""
    r, g, b = m[..., 0] > 128, m[..., 1] > 128, m[..., 2].astype(int)
    z = np.zeros(m.shape[:2], np.uint8)
    for c, (lo, hi) in {HAUT: (5, 15), BAS: (15, 25), JAMBES: (25, 35), SOULIERS: (35, 41), SOURCIL: (60, 110), BOUCHE: (150, 190), IRIS: (230, 256)}.items():
        z[(b >= lo) & (b < hi)] = c
    z[r] = PEAU
    z[g] = CHEVEUX
    n, et, st, _ = cv2.connectedComponentsWithStats(g.astype(np.uint8))
    yeux = nd.binary_fill_holes(np.isin(z, [IRIS]))
    for i in range(1, n):
        if st[i, 4] < 60 and cv2.dilate((et == i).astype(np.uint8), np.ones((3, 3)))[yeux].any():
            z[et == i] = IRIS
    n = np.stack([lisse(cv2.resize((z == c).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC), 1.0) for c in range(DIVERS)])
    n[RIEN] *= 0.98
    return n.argmax(0).astype(np.uint8), n


def ranger(z, A, pid):
    """Les pixels sans zone : au corps, ils rejoignent la plus proche ; à la tête (lunettes, bijoux, blanc des yeux), DIVERS."""
    y = np.arange(H)[:, None] * np.ones((1, W))
    tete = y < menton(pid) * H + 6
    corps = np.isin(z, [HAUT, BAS, JAMBES, SOULIERS])
    libre = (z == RIEN) & (A > 8)
    j = nd.distance_transform_edt(~((z != RIEN) & (z != IRIS) & (z != BOUCHE) & (z != SOURCIL)), return_distances=False, return_indices=True)
    proche = z[j[0], j[1]]
    dt = nd.distance_transform_edt(~((z == PEAU) | (z == CHEVEUX)))
    o = z.copy()
    o[libre] = proche[libre]
    # au-dessus du menton, ce qui n'était rangé nulle part est un bijou, une monture, un noeud
    o[libre & tete & (dt < 60) & (nd.distance_transform_edt(~libre) >= 0)] = DIVERS
    # une boucle, une perle, une barrette prise pour un habit au milieu des cheveux
    for c in (HAUT,):
        n, et, st, _ = cv2.connectedComponentsWithStats((o == c).astype(np.uint8))
        if n > 2:
            g = 1 + np.argmax(st[1:, 4])
            for i in range(1, n):
                if i != g and st[i, 4] < 2600:
                    f = et == i
                    b = cv2.dilate(f.astype(np.uint8), np.ones((5, 5))).astype(bool) & ~f
                    if (o[b] == CHEVEUX).mean() > 0.25:
                        o[f] = DIVERS
    return o


def arc_menton(pid):
    """La courbe du menton (y pour chaque x) : le bas du visage, presque une ellipse."""
    e, mo = YEUX[pid]
    d = (e[2] - e[0]) * W
    cx = (mo[0] + (e[0] + e[2]) / 2) / 2 * W
    X = np.arange(W)
    yc = (menton(pid) + BAS_MENTON.get(pid, 0)) * H
    u = np.clip(np.abs(X - cx) / (1.45 * d), 0, 1)
    return yc - 0.62 * d * (1 - np.sqrt(1 - u ** 2)), cx, d


# le menton calculé d'après la bouche, corrigé à l'oeil quand il tombe trop haut ou trop bas (fraction de la toile)
BAS_MENTON = {}


def separer(rgb, A, S, R, r=4):
    """Le calque de la zone S (tout ce qui touche R en est séparé en douceur, couleurs démêlées)."""
    coeur = cv2.erode(S.astype(np.uint8), np.ones((5, 5))).astype(bool)
    autre = cv2.erode(R.astype(np.uint8), np.ones((5, 5))).astype(bool)

    def moyenne(m):
        w = lisse(m, 5) + 1e-5
        c = np.dstack([lisse(rgb[..., i] * m, 5) / w for i in range(3)])
        j = nd.distance_transform_edt(w < 0.02, return_distances=False, return_indices=True)
        return c[j[0], j[1]]
    if not coeur.any():
        return rgb, A * S
    s, t = moyenne(coeur), moyenne(autre) if autre.any() else np.zeros_like(rgb)
    bord = cv2.dilate(R.astype(np.uint8), np.ones((2 * r + 1,) * 2)).astype(bool) & cv2.dilate(S.astype(np.uint8), np.ones((2 * r + 1,) * 2)).astype(bool)
    v = s - t
    n = (v * v).sum(2)
    p = np.clip(((rgb - t) * v).sum(2) / np.maximum(n, 1), 0, 1)
    g = np.clip(lisse(S, 1.1) * 1.5 - 0.25, 0, 1)
    c = np.clip((np.sqrt(n) - 40) / 50, 0, 1)
    a = np.where(bord, c * np.clip(p * 1.15 - 0.08, 0, 1) * np.clip(lisse(S, 2.2) * 2.4 - 0.12, 0, 1) + (1 - c) * g, S.astype(float))
    # la couleur : la sienne, sans l'autre
    k = np.clip((1 - a) * 1.6, 0, 1)[..., None] * bord[..., None]
    return rgb * (1 - k) + s * k, a * A


def combler(rgb, a, trous, x0=None):
    """Remplir (derrière une main, sous un ourlet) avec l'étoffe la plus proche, son grain compris."""
    plein = a > 0.9
    j = nd.distance_transform_edt(~plein, return_distances=False, return_indices=True)
    y, x = np.mgrid[0:H, 0:W]
    # symétrique par rapport au bord le plus proche : le grain continue au lieu de baver
    yy, xx = np.clip(2 * j[0] - y, 0, H - 1), np.clip(2 * j[1] - x, 0, W - 1)
    ok = plein[yy, xx]
    yy, xx = np.where(ok, yy, j[0]), np.where(ok, xx, j[1])
    o = rgb.copy()
    o[trous] = rgb[yy, xx][trous]
    return o


def propre(al, petit=260):
    """Sans les fils et les miettes."""
    g = cv2.morphologyEx((al > 0.4).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5)))
    n, et, st, _ = cv2.connectedComponentsWithStats(g)
    g = np.isin(et, [i for i in range(1, n) if st[i, 4] > petit])
    return al * np.clip(lisse(cv2.dilate(g.astype(np.uint8), np.ones((5, 5))), 0.8) * 1.6 - 0.3, 0, 1)


def derriere(pid, rgb, a, z, haut, tete):
    """Les cheveux longs passent derrière les épaules : là où son haut les cachait, ils continuent un peu.
    Sinon, sous un haut de la boutique aux épaules plus fines, un jour s'ouvrait entre les cheveux et l'habit.
    Ligne par ligne : la mèche se prolonge vers le cou, en miroir de ses propres pixels (jamais ceux de l'habit)."""
    _, cx, d = arc_menton(pid)
    g = (z == CHEVEUX) & (a > 0.9)
    c, r = rgb.copy(), np.zeros((H, W), bool)
    if pid in VOILES:
        return c, r.astype(float)
    coeur = cv2.erode(cv2.morphologyEx(g.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5))), np.ones((9, 9))).astype(bool)
    prof, fin, loin = np.zeros((H, W)), np.ones((H, W)), np.zeros((H, W))
    for cote in (-1, 1):
        bord = np.full(H, np.nan)
        for y in range(int((menton(pid) - 0.09) * H), H):
            v = np.nonzero(coeur[y])[0]
            v = v[(v - cx) * cote > 0.45 * d]
            if len(v) < 8:
                continue
            # du dehors vers le cou : la première mèche qui touche l'habit
            v = v[::-1] if cote > 0 else v
            f = np.nonzero(np.abs(np.diff(v)) > 14)[0]
            v = v[:f[0] + 1] if len(f) else v
            i = int(v[-1])
            if haut[y, int(np.clip(i - cote * 9, 0, W - 1))]:
                bord[y] = i
        ok = np.nonzero(~np.isnan(bord))[0]
        if len(ok) < 24:
            continue
        # une ligne manquée entre deux autres : à mi-chemin
        # (et un peu plus haut, sous la tête, pour que rien ne se voie à la jointure)
        lignes = np.arange(ok[0] - 16, ok[-1] + 1)
        pres = np.abs(lignes[:, None] - ok[None, :]).min(1) <= 24
        suite = cv2.GaussianBlur(np.interp(lignes, ok, bord[ok]).reshape(-1, 1), (1, 9), 2, borderType=cv2.BORDER_REPLICATE)[:, 0]
        for y, i in zip(lignes[pres], suite[pres].round().astype(int)):
            i = int(i)
            if not coeur[y, max(0, i - 3):i + 4].any():
                i = int(np.nonzero(coeur[y])[0][np.abs(np.nonzero(coeur[y])[0] - i).argmin()]) if coeur[y].any() else i
            w = np.nonzero(coeur[y])[0]
            w = w[(w - i) * cote >= 0]
            larg = max(6, min(46, int(np.abs(w - i).max()))) if len(w) else 6
            # jusqu'au cou à la hauteur du col ; plus bas, juste le bord de l'épaule
            cou = max(52, abs(i - cx) - 0.12 * d)
            t = np.clip((y - (menton(pid) + 0.09) * H) / (0.05 * H), 0, 1)
            n = np.arange(1, int(cou * (1 - t) + 52 * t) + 1)
            q = np.abs((n + larg) % (2 * larg) - larg)
            xs, src = i - cote * n, i + cote * q
            dedans = (xs >= 0) & (xs < W) & (src >= 0) & (src < W)
            xs, src, n = xs[dedans], src[dedans], n[dedans]
            c[y, xs] = rgb[y, src] * (1 - 0.55 * np.clip(n / 60, 0, 1))[:, None]
            r[y, xs] = True
            prof[y, xs] = n
            loin[y, xs] = n[-1] - n
            fin[y, xs] = min(1, (ok[-1] - y) / 14)
    if not r.any():
        return rgb, np.zeros((H, W))
    r = cv2.morphologyEx(r.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 3)))
    r = cv2.morphologyEx(r, cv2.MORPH_OPEN, np.ones((13, 5))).astype(bool)
    r &= cv2.dilate((haut | tete).astype(np.uint8), np.ones((3, 3))).astype(bool)
    j = nd.distance_transform_edt(prof == 0, return_distances=False, return_indices=True)
    c = np.where((r & (prof == 0))[..., None], c[j[0], j[1]], c)
    al = np.clip(lisse(r, 1.2) * 1.8 - 0.8, 0, 1) * np.clip(loin[j[0], j[1]] / 12, 0, 1) * fin[j[0], j[1]] * (a > 0.6)
    return c, al


def calques(pid, rgb, A, z):
    """tête, haut, bas, souliers — chacun (couleur, opacité)."""
    arc, cx, d = arc_menton(pid)
    y = np.arange(H)[:, None] * np.ones((1, W))
    x = np.ones((H, 1)) * np.arange(W)[None, :]
    lx, ly, rx, ry, _ = POIGNETS[pid]
    yw = max(ly, ry) * H
    a = A / 255.0
    vis = A > 100
    peau = z == PEAU
    # la tête
    face = peau & (((np.abs(x - cx) < 1.4 * d) & (y <= arc[None, :])) | (y < menton(pid) * H - 0.05 * H))
    tete = np.isin(z, [CHEVEUX, IRIS, BOUCHE, SOURCIL, DIVERS]) | face
    tete &= vis | (A > 0)
    # les pieds nus, le dessus du pied dans une sandale : avec les chaussures
    ct = CT[pid] * H
    n, et, st, _ = cv2.connectedComponentsWithStats((peau & ~tete).astype(np.uint8))
    bras = np.zeros((H, W), bool)
    for i in range(1, n):
        f = et == i
        if st[i, 1] < yw + 0.02 * H:
            bras |= f
    jambes = peau & ~tete & ~bras
    pieds = (z == SOULIERS) | (jambes & (y > ct - 4))
    jambes &= ~pieds
    haut = ((z == HAUT) | bras) & ~tete
    L = vers_lab(rgb)
    che, eto = [np.median(L[m & vis], axis=0) if (m & vis).any() else np.array([50, 0, 0.]) for m in (z == CHEVEUX, z == HAUT)]
    cheveu = np.linalg.norm(L - che, axis=2) < np.linalg.norm(L - eto, axis=2)
    n, et, st, _ = cv2.connectedComponentsWithStats(haut.astype(np.uint8))
    miettes = haut & ~np.isin(et, [i for i in range(1, n) if st[i, 4] > 900])
    haut &= ~miettes
    tete |= miettes & (y < menton(pid) * H + 20) & cheveu
    bas = np.isin(z, [BAS, JAMBES]) | jambes
    reste = vis & ~(tete | haut | bas | pieds)
    haut |= reste & (y < yw)
    bas |= reste & (y >= yw) & (y < ct)
    pieds |= reste & (y >= ct)
    ens = {'tete': tete, 'haut': haut, 'bas': bas, 'souliers': pieds}
    out = {}
    # la tête : devant tout le reste
    c, al = separer(rgb, a, tete, vis & ~tete)
    out['tete'] = (c, miettes_tete(al))
    # le haut : devant le bas ; il continue de quatre pixels sous la tête
    c, al = separer(rgb, a, haut, vis & (bas | pieds))
    sous = cv2.dilate(haut.astype(np.uint8), np.ones((9, 9))).astype(bool) & tete
    out['haut'] = (c, np.where(sous, a, al * (1 - (tete & ~sous))))
    out['derriere'] = derriere(pid, rgb, a, z, haut, tete)
    c, al = separer(rgb, a, pieds, vis & bas)
    out['souliers'] = (c, propre(al))
    # le bas, sans les mains, prolongé sous l'ourlet du haut
    long_ = OH[pid] * H + 0.004 * H - repere(pid) * H > 0.09 * H or G[pid] >= 1
    b = bas.copy()
    if long_:
        # une tunique, une robe, une grenouillère : elle reste, sous un haut de la boutique (sans ses manches)
        ym = int(yw + 0.055 * H)
        tr = np.nonzero((haut & ~bras)[ym])[0]
        if len(tr):
            b |= haut & ~bras & (y > yw - 0.03 * H) & (x >= tr.min() - 1) & (x <= tr.max() + 1)
    c, al = separer(rgb, a, b, vis & ~b & ~pieds)
    al = np.where(pieds & cv2.dilate(b.astype(np.uint8), np.ones((5, 5))).astype(bool), 0, al)
    b2 = al > 0.5
    # derrière les mains : d'un bord à l'autre, le côté continue tout droit
    plus = np.zeros((H, W), bool)
    lignes = [r for r in range(int(yw - 0.08 * H), int(min(H - 1, yw + 0.11 * H))) if b2[r].any()]
    if len(lignes) > 6:
        L = np.array([np.nonzero(b2[r])[0].min() for r in lignes], float)
        D = np.array([np.nonzero(b2[r])[0].max() for r in lignes], float)
        for cote, v in ((-1, L), (1, D)):
            contre = np.array([bras[r, int(np.clip(v[i] + cote * k, 0, W - 1))] for i, r in enumerate(lignes) for k in (3,)])
            if contre.any() and not contre.all():
                lib = np.nonzero(~contre)[0]
                v2 = np.interp(np.arange(len(lignes)), lib, v[lib])
                for i, r in enumerate(lignes):
                    if contre[i]:
                        if cote < 0 and v2[i] < v[i]:
                            plus[r, int(v2[i]):int(v[i]) + 2] = True
                        if cote > 0 and v2[i] > v[i]:
                            plus[r, int(v[i]) - 1:int(v2[i]) + 1] = True
    # au-dessus : 34 pixels de plus sous le haut
    hautb = np.array([np.nonzero(b2[:, k])[0].min() if b2[:, k].any() else -1 for k in range(W)])
    cols = np.nonzero((hautb >= 0) & (hautb < yw + 0.12 * H))[0]
    for k in cols:
        plus[max(0, hautb[k] - 34):hautb[k] + 2, k] = True
    c = combler(c, al, plus & (al < 0.95))
    al = propre(np.maximum(al, lisse(plus, 0.6) * (~pieds)), 700)
    out['bas'] = (c, al)
    return out, ens


T_ = re.findall(r"^\s+(\w+): \{ oh: ([\d.]+), om: ([\d.]+), ct: ([\d.]+), g: (\d)", (RACINE / 'src/lib/tenues.ts').read_text(), re.M)
OH = {a: float(b) for a, b, *_ in T_}
CT = {a: float(d) for a, b, c, d, e in T_}
G = {a: int(e) for a, b, c, d, e in T_}


def repere(pid):
    """Où tombe l'ourlet des hauts de la boutique sur cette figurine (d'après ses poignets, comme dans habille.ts)."""
    lx, ly, rx, ry, _ = POIGNETS[pid]
    m = menton(pid)
    return m + ((ly + ry) / 2 - m) * (0.62 - M0) / (P0 - M0)


M0, P0 = menton('f07'), (POIGNETS['f07'][1] + POIGNETS['f07'][3]) / 2


def poids_peau(rgb, z, de):
    """Combien chaque pixel est de la peau (pour la teindre) : la zone, et autour des traits du visage, ce qui y ressemble."""
    w = lisse(z == PEAU, 0.8)
    L = vers_lab(rgb)
    ds = np.linalg.norm((L - np.array(de)) * [0.6, 1, 1], axis=2)
    pres = cv2.dilate((z == PEAU).astype(np.uint8), np.ones((9, 9))).astype(bool)
    w = np.where(z == BOUCHE, 1, w)
    for c in (SOURCIL, DIVERS, IRIS):
        m = z == c
        if not m.any():
            continue
        g = cv2.erode(m.astype(np.uint8), np.ones((3, 3))).astype(bool)
        ref = np.median(L[g if g.any() else m], axis=0)
        db = np.linalg.norm((L - ref) * [0.6, 1, 1], axis=2)
        w = np.where(m & pres, np.clip((db ** 2 / (db ** 2 + ds ** 2 + 1) - 0.45) / 0.3, 0, 1) * np.clip(1.6 - ds / 22, 0, 1), np.where(m, 0, w))
    return np.clip(w, 0, 1)


def meches(pid, z, L, A):
    """Des cheveux rangés avec l'habit (dans l'ombre, le long du col) : à leur couleur, reliés aux cheveux."""
    f = [L * [0.7, 1, 1]][0]
    g = (z == CHEVEUX) & (A > 200)
    if pid == 'fi5':  # le bout de ses tresses, à droite, et ses perles
        x = np.arange(W)[None, :]
        y = np.arange(H)[:, None]
        haut = np.median(f[(z == HAUT) & (np.abs(x - 300) < 60)], axis=0)
        z = np.where((z == HAUT) & (np.abs(x - 300) > 105) & (np.linalg.norm(f - haut, axis=2) > 26), DIVERS, z)
    if g.sum() < 4000 or pid in VOILES:
        return z
    che = np.median(f[g], axis=0)
    h = (z == HAUT) & (A > 200)
    pres = cv2.dilate(g.astype(np.uint8), np.ones((71, 71))).astype(bool)
    et = np.median(f[h & ~pres], axis=0) if (h & ~pres).any() else np.median(f[h], axis=0)
    if np.linalg.norm(che - et) < 32:
        return z
    c = h & pres & (np.linalg.norm(f - che, axis=2) < 0.55 * np.linalg.norm(f - et, axis=2)) & (np.linalg.norm(f - che, axis=2) < 24)
    c = cv2.morphologyEx(c.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3)))
    n, e, st, _ = cv2.connectedComponentsWithStats(c)
    voisin = cv2.dilate(g.astype(np.uint8), np.ones((5, 5))).astype(bool)
    o = z.copy()
    for i in range(1, n):
        if st[i, 4] > 40 and (voisin & (e == i)).any():
            o[e == i] = CHEVEUX
    return o


def restes(pid, z, L, A):
    """L'inverse : un bout de l'habit rangé avec les cheveux (le liseré le long d'une tresse)."""
    if pid in ('fi2', 'fi5') or pid in VOILES:
        return z
    y = np.arange(H)[:, None]
    g, h = (z == CHEVEUX) & (A > 200), (z == HAUT) & (A > 200)
    if g.sum() < 4000 or not h.any():
        return z
    che, et = np.median(L[g], axis=0), np.median(L[h], axis=0)
    if np.linalg.norm((che - et)[1:]) < 16:
        return z
    c = np.isin(z, (CHEVEUX, DIVERS)) & (y > (menton(pid) - 0.035) * H) & (np.linalg.norm((L - et)[..., 1:], axis=2) < 0.6 * np.linalg.norm((L - che)[..., 1:], axis=2)) & (np.linalg.norm(L - et, axis=2) < np.linalg.norm(L - che, axis=2)) & (np.linalg.norm(L[..., 1:], axis=2) > 7)
    c &= cv2.dilate((~np.isin(z, (CHEVEUX, DIVERS))).astype(np.uint8), np.ones((25, 25))).astype(bool)
    return np.where(c, HAUT, z)


def miettes_tete(al):
    """Sans les points détachés de la tête."""
    n, et, st, _ = cv2.connectedComponentsWithStats((al > 0.25).astype(np.uint8))
    g = np.isin(et, [i for i in range(1, n) if st[i, 4] > 220])
    return al * np.clip(lisse(cv2.dilate(g.astype(np.uint8), np.ones((5, 5))), 0.8) * 1.6 - 0.3, 0, 1)


def lisiere(pid, rgb, A, z):
    """Le long de l'habit, un pixel mêlé (ou l'ombre des cheveux dessus) : sa part de cheveux, pour la teindre avec eux.
    Sinon, des cheveux noirs passés au blond gardaient un filet noir sur les épaules."""
    g, h = (z == CHEVEUX) & (A > 200), np.isin(z, (HAUT, BAS)) & (A > 200)
    if g.sum() < 4000 or pid in VOILES:
        return np.zeros((H, W))
    L = vers_lab(rgb)
    bande = h & cv2.dilate(g.astype(np.uint8), np.ones((13, 13))).astype(bool)

    def moyenne(m):
        w = lisse(m, 6) + 1e-5
        c = np.dstack([lisse(L[..., i] * m, 6) / w for i in range(3)])
        j = nd.distance_transform_edt(w < 0.02, return_distances=False, return_indices=True)
        return c[j[0], j[1]]
    s = moyenne(g & cv2.dilate(h.astype(np.uint8), np.ones((9, 9))).astype(bool))
    t = moyenne(h & ~cv2.dilate(g.astype(np.uint8), np.ones((17, 17))).astype(bool))
    v = s - t
    n = (v * v).sum(2)
    p = np.clip(((L - t) * v).sum(2) / np.maximum(n, 1), 0, 1)
    return np.where(bande & (np.sqrt(n) > 14), np.clip((p - 0.3) / 0.5, 0, 1), 0) * 1.0


def charger(pid, dossier):
    if pid in SEULS:
        im = Image.open(ART / f'{pid}.webp').convert('RGBA')
        o = np.array(im.resize((W, H), Image.LANCZOS)).astype(np.float32)
        f = lisse(o[..., 0], 1.6), lisse(o[..., 1], 1.6), lisse(o[..., 2], 1.6)
        o[..., :3] = np.clip(o[..., :3] + 0.6 * (o[..., :3] - np.dstack(f)), 0, 255)
        return o
    ton = 'p2' if SK[pid][0] > 60 else 'pbrune'
    return np.array(Image.open(Path(dossier) / f'{pid}-{ton}.png')).astype(np.float32)


def faire(pid, dossier):
    o = charger(pid, dossier)
    A = o[..., 3]
    mk = np.array(Image.open(ART / f'{pid}-m.webp').convert('RGB'))
    z, _ = etiquettes(mk)
    z = ranger(z, A, pid)
    L = vers_lab(o[..., :3])
    z = restes(pid, meches(pid, z, L, A), L, A)
    y = np.arange(H)[:, None]
    vis = (z == PEAU) & (y < menton(pid) * H - 10) & (A > 250)
    de = np.median(L[vis], axis=0)
    wp = poids_peau(o[..., :3], z, de)
    rgb = o[..., :3] if pid in SEULS else teindre(o[..., :3], wp, de, SK[pid])
    c, ens = calques(pid, rgb, A, z)
    return rgb, A, z, c, wp


def sans_nez(pid, rgb, z):
    """Le milieu du visage sans son nez ni sa bouche (<id>-v.webp, 300 px), à la taille HD, avec le grain de sa joue."""
    f = PETITS / f'{pid}-v.webp'
    if not f.exists():
        return None
    px, py = [int(v) for v in re.search(rf"^\s+{pid}: \{{.*?p: \[(\d+), (\d+)\]", SRC, re.M).groups()]
    v = np.array(Image.open(f).convert('RGBA')).astype(np.float32)
    h, w = v.shape[0] * 2, v.shape[1] * 2
    v = cv2.resize(v, (w, h), interpolation=cv2.INTER_CUBIC)
    bas = np.dstack([lisse(v[..., i], 2.2) for i in range(3)])
    grain = rgb - np.dstack([lisse(rgb[..., i], 2.6) for i in range(3)])
    x0, y0 = px * 2, py * 2
    peau = cv2.erode((z == PEAU).astype(np.uint8), np.ones((5, 5)))
    meilleur = (-1, None)
    for dy in range(-260, 90, 10):
        for dx in (-150, -110, -80, 0, 80, 110, 150):
            a, b = y0 + dy, x0 + dx
            if a < 0 or b < 0 or a + h > H or b + w > W:
                continue
            q = peau[a:a + h, b:b + w].mean() - 0.0004 * abs(dy)
            if q > meilleur[0]:
                meilleur = (q, (a, b))
    a, b = meilleur[1]
    g = grain[a:a + h, b:b + w] * peau[a:a + h, b:b + w][..., None]
    return np.dstack([bas + g, v[..., 3]]).clip(0, 255).round().astype(np.uint8)


ATLAS_Y = 640
LIGNE = 690  # la case des chaussures : au-dessus, ce qui passe derrière les épaules
PETITS = Path('/home/claude/demo/habits/petits')  # les images 300x440 d'avant


def web(a, f, q=84, qa=92):
    Image.fromarray(a).save(f, 'WEBP', quality=q, method=6, alpha_quality=qa)


if __name__ == '__main__':
    dossier = sys.argv[1]
    ecrire = '--ecrire' in sys.argv
    qui = [i for i in sys.argv[2:] if i in SK] or IDS
    vue = Path('/home/claude/demo/tenues/vue')
    vue.mkdir(exist_ok=True)
    HD = ART / 'hd'
    HD.mkdir(exist_ok=True)
    for pid in qui:
        rgb, A, z, c, wp = faire(pid, dossier)
        rgba = np.dstack([rgb, A]).clip(0, 255).round().astype(np.uint8)
        F = np.array([150, 60, 200.0])
        t = [np.dstack([rgb, A])] + [np.dstack([c[k][0], c[k][1] * 255]) for k in ('tete', 'haut', 'bas', 'souliers')]
        v = [x[..., :3] * x[..., 3:] / 255 + F * (1 - x[..., 3:] / 255) for x in t]
        Image.fromarray(np.hstack(v).clip(0, 255).astype(np.uint8)).resize((1500, 440), Image.LANCZOS).save(vue / f'{pid}.jpg', quality=88)
        if not ecrire:
            continue
        if '--calques' not in sys.argv:
            web(rgba, HD / f'{pid}.webp')
        m = np.zeros((H, W, 3), np.uint8)
        for k, v in CODE.items():
            m[z == k] = v
        m[..., 0] = (wp * 255 / 15).round().astype(np.uint8) * 15  # (seize paliers : assez fin, et trois fois plus léger)
        m[..., 1] = np.maximum(m[..., 1], (lisiere(pid, rgb, A, z) * 255 / 15).round().astype(np.uint8) * 15)
        m[A < 3] = 0
        Image.fromarray(m).save(HD / f'{pid}-m.webp', 'WEBP', lossless=True, method=6)
        at = np.zeros((2 * ATLAS_Y, 2 * W, 4), np.uint8)
        for n, k in enumerate(('tete', 'haut', 'bas', 'souliers')):
            x = np.dstack([c[k][0], np.clip(c[k][1], 0, 1) * 255]).clip(0, 255).round().astype(np.uint8)
            perdu = x[ATLAS_Y:, :, 3] if n == 0 else x[:H - ATLAS_Y, :, 3]
            if (perdu > 60).sum() > 40:
                print('  dépasse de l\'atlas :', pid, k, int((perdu > 60).sum()))
            y0 = 0 if n == 0 else H - ATLAS_Y
            if n == 3:  # au-dessus des chaussures, dans la même case : ce qui passe derrière les épaules
                q = np.dstack([c['derriere'][0], np.clip(c['derriere'][1], 0, 1) * 255]).clip(0, 255).round().astype(np.uint8)
                if (q[LIGNE:, :, 3] > 60).sum() + (x[:LIGNE, :, 3] > 60).sum() > 20:
                    print('  derrière / souliers se mêlent :', pid)
                x[:LIGNE] = q[:LIGNE]
            at[(n // 2) * ATLAS_Y:(n // 2 + 1) * ATLAS_Y, (n % 2) * W:(n % 2 + 1) * W] = x[y0:y0 + ATLAS_Y]
        web(at, HD / f'{pid}-c.webp', 82)
        if '--calques' in sys.argv:
            continue
        v = sans_nez(pid, rgb, z)
        if v is not None:
            web(v, HD / f'{pid}-v.webp', 88)
        # les petites (galerie, vignettes) : les mêmes, réduites
        def petit(c3):
            p = np.dstack([c3 * A[..., None] / 255, A]).astype(np.float32)
            p = cv2.resize(p, (300, 440), interpolation=cv2.INTER_AREA)
            return np.dstack([np.where(p[..., 3:] > 1, p[..., :3] / np.maximum(p[..., 3:] / 255, 0.004), 0), p[..., 3:]]).clip(0, 255).round().astype(np.uint8)
        web(petit(rgb), ART / f'{pid}.webp', 86)
    print('fait')
