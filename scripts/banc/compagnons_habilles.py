"""Le bonnet et le pull des compagnons, vraiment portés (Elisa, 22 déc. 2026 : « on a beaucoup de défauts avec les habits
des personnages et animaux »). Avant : une seule image de bonnet (avec ses propres oreilles, en plus de celles de
l'animal) et un pull plat découpé à la forme de chacun. Maintenant les huit compagnons ont été redessinés d'un coup, tous
habillés (sources/compagnons-habilles.webp, flow ElevenLabs « NIDOO — Compagnons habillés »), d'après leurs propres
dessins ; on en tire, recalé sur chaque dessin (public/art/pet-<espèce>.webp) :
- public/art/habit-bonnet-<espèce>.webp : son bonnet, à sa taille, d'où sortent ses oreilles, avec son ombre sur le front
  (sources/compagnons-habilles-bonnets.png dit où il est : Segment Anything) ;
- public/art/pet-<espèce>-pull.webp : lui, en pull — sa tête est toujours celle de son dessin, au pixel près (ses yeux qui
  clignent tombent juste) ; son corps, ses pattes et sa queue sont ceux du dessin habillé ;
- src/lib/bonnets.ts : où se pose chaque bonnet.
  python3 scripts/banc/compagnons_habilles.py            # /tmp/t/banc/habilles.png
  python3 scripts/banc/compagnons_habilles.py --ecrire"""
import sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent))
from detourage import plus_proche  # noqa: E402

RACINE = ICI.parents[1]
ART = RACINE / 'public/art'
ESPECES = ['chat', 'chien', 'lapin', 'renard', 'panda', 'koala', 'pingouin', 'hibou']  # dans l'ordre de la planche (4 × 2)
N = 400
QUEUE_DU_RENARD = 116  # px : à gauche de ça, dans son dessin, sous les yeux, c'est sa queue
POMPON = -0.15  # le plus haut où monte un bonnet au-dessus du dessin : au-delà, il se tasse un peu (sinon l'animal rapetisse trop)
HAUT = 120  # px de plus au-dessus du dessin : le pompon dépasse


def gris(im):
    a = im[..., 3:] / 255
    return cv2.cvtColor((im[..., :3] * a + 128 * (1 - a)).astype(np.uint8), cv2.COLOR_RGB2GRAY)


def caler(c, d, m1, m2):
    """La transformation (échelle, rotation, décalage) qui pose la planche sur le dessin, d'après les mêmes points."""
    det = cv2.SIFT_create(6000, contrastThreshold=0.006)
    k1, d1 = det.detectAndCompute(gris(c), m1.astype(np.uint8))
    k2, d2 = det.detectAndCompute(gris(d), m2.astype(np.uint8))
    p = [q[0] for q in cv2.BFMatcher().knnMatch(d1, d2, k=2) if q[0].distance < 0.85 * q[1].distance]
    a, b = np.float32([k1[q.queryIdx].pt for q in p]), np.float32([k2[q.trainIdx].pt for q in p])
    M, ok = cv2.estimateAffinePartial2D(a, b, method=cv2.RANSAC, ransacReprojThreshold=5, maxIters=20000, confidence=0.999)
    return M, int(ok.sum()), float(np.linalg.norm((M[:, :2] @ a[ok.ravel() == 1].T).T + M[:, 2] - b[ok.ravel() == 1], axis=1).mean())


def porter(im, M, h, dy=0):
    """L'image (couleurs pré-multipliées, pour des bords propres) dans le cadre du dessin."""
    T = M.copy()
    T[1, 2] += dy
    f = im.astype(np.float32)
    f[..., :3] *= f[..., 3:] / 255
    o = cv2.warpAffine(f, T, (N, h), flags=cv2.INTER_AREA if np.hypot(*T[0, :2]) < 1 else cv2.INTER_CUBIC)
    a = np.clip(o[..., 3:], 0, 255)
    o[..., :3] = np.where(a > 1, o[..., :3] * 255 / np.maximum(a, 1), 0)
    return np.dstack([np.clip(o[..., :3], 0, 255), a])


def poser(dessous, dessus):
    """dessus sur dessous (transparences comprises)."""
    a, b = dessus[..., 3:] / 255, dessous[..., 3:] / 255
    s = a + b * (1 - a)
    c = (dessus[..., :3] * a + dessous[..., :3] * b * (1 - a)) / np.maximum(s, 1e-4)
    return np.dstack([c, s * 255])


def une(i, e, planche, bonnets):
    y, x = (i // 4) * 512, (i % 4) * 512
    c = planche[y : y + 512, x : x + 512].copy()
    bo = bonnets[y : y + 512, x : x + 512]
    d = np.asarray(Image.open(ART / f'pet-{e}.webp').convert('RGBA')).astype(np.float32)
    # le reste d'ombre au sol de la planche (à demi transparent, gris) : parti
    r, g, b, a = [c[..., k].astype(np.float32) for k in range(4)]
    tricot = ((g - r > 6) & (g - b > 4) & (a > 200)).astype(np.uint8)
    tricot = cv2.morphologyEx(tricot, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, et, st, _ = cv2.connectedComponentsWithStats(tricot)
    tricot = et == 1 + int(np.argmax(st[1:, 4]))
    ys, xs = np.nonzero(tricot)
    # le visage : entre le bonnet et le col
    visage = np.zeros((512, 512), bool)
    visage[: ys.min() + 25] = True
    visage &= ~(cv2.dilate(bo.astype(np.uint8), np.ones((9, 9))) > 0) & ~tricot & (a > 200)
    M, n_ok, err = caler(c, d, visage, np.ones((N, N), bool))
    print(f'{e}: {n_ok} points, {err:.2f} px, échelle {np.hypot(*M[0, :2]):.3f}, rotation {np.degrees(np.arctan2(M[1, 0], M[0, 0])):.2f}')

    # --- le bonnet
    h = c.astype(np.float32).copy()
    bo2 = np.pad(bo.astype(np.uint8), 20)
    bo2 = cv2.morphologyEx(cv2.morphologyEx(bo2, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))[20:-20, 20:-20]
    mb = cv2.GaussianBlur(bo2.astype(np.float32), (0, 0), 1.0)
    mb = np.clip((mb - 0.42) / 0.4, 0, 1)
    dedans = cv2.distanceTransform((mb > 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    ref, _ = plus_proche(cv2.GaussianBlur(h[..., :3], (0, 0), 0.8), dedans > 3)
    k = np.clip((3 - dedans) / 2, 0, 1)[..., None]
    h[..., :3] = h[..., :3] * (1 - k) + ref * k
    h[..., 3] = np.minimum(h[..., 3], mb * 255)
    H = porter(h, M, N + HAUT, HAUT)
    # son ombre, sur le front seulement
    om = cv2.GaussianBlur(np.roll(H[..., 3], 5, axis=0), (0, 0), 4) * 0.42
    sil = np.zeros((N + HAUT, N), np.float32)
    sil[HAUT:] = d[..., 3] / 255
    mil = np.nonzero(H[..., 3].max(axis=1) > 128)[0]
    om *= sil * np.clip((np.arange(N + HAUT) - (mil[0] + (mil[-1] - mil[0]) * 0.45)) / 20, 0, 1)[:, None]
    O = np.dstack([np.full((N + HAUT, N, 3), (58, 34, 26), np.float32), om])
    H = poser(O, H)

    # --- le pull
    G = porter(c, M, N)
    T = cv2.warpAffine(tricot.astype(np.float32), M, (N, N)) > 0.5
    B = cv2.warpAffine(cv2.dilate(bo.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32), M, (N, N)) > 0.2
    G[..., 3] = np.where(B, 0, G[..., 3])
    # la ligne du col : au-dessus, sa tête (son dessin) ; au-dessous, la planche
    ys, xs = np.nonzero(T)
    x0, x1 = xs.min(), xs.max()
    L = np.full(N, np.nan, np.float32)
    for q in range(x0, x1 + 1):
        z = np.nonzero(T[:, q])[0]
        if len(z):
            L[q] = z[0]
    col = np.nanpercentile(L, 30)
    # le col : la partie haute ; à côté (épaules, ailes, queue), la hauteur du bord du col
    hautcol = np.where(np.abs(L - col) < 34, L, np.nan)
    ix = np.nonzero(~np.isnan(hautcol))[0]
    g0, g1 = ix[0], ix[-1]
    L2 = np.interp(np.arange(N), ix, hautcol[ix])
    L2[:g0], L2[g1 + 1 :] = hautcol[g0], hautcol[g1]
    L2 = cv2.blur(cv2.medianBlur(L2.astype(np.float32)[None], 5), (9, 1))[0]
    yy = np.mgrid[0:N, 0:N][0]
    tete = np.clip((L2[None] + 1.5 - yy) / 2 + 0.5, 0, 1)
    sous = np.clip((yy - L2[None] + 9) / 2, 0, 1)  # la planche monte de quelques pixels sous la tête : pas de jour
    if e == 'renard':  # sa queue monte plus haut que le col : celle de la planche, tout entière (sinon une couture)
        queue = np.mgrid[0:N, 0:N][1] < QUEUE_DU_RENARD
        tete, sous = np.where(queue & (yy > 200), 0, tete), np.where(queue & (yy > 200), 1, sous)
    D = d.copy()
    D[..., 3] *= tete
    G[..., 3] *= sous
    n, et, st, _ = cv2.connectedComponentsWithStats((G[..., 3] > 30).astype(np.uint8))
    G[..., 3] = np.where(np.isin(et, [k for k in range(1, n) if st[k, 4] > 300]), G[..., 3], 0)
    # une ombre légère du menton sur le col
    om = cv2.GaussianBlur(np.roll(D[..., 3], 5, axis=0), (0, 0), 3.5) * 0.30 * (G[..., 3] / 255) * (yy < L2[None] + 22)
    P = poser(poser(G, np.dstack([np.full((N, N, 3), (30, 44, 34), np.float32), om])), D)
    # le sol : une ligne nette
    P[..., 3] = np.where(P[..., 3] < 8, 0, P[..., 3])
    return H, P, d


def main():
    ecrire = '--ecrire' in sys.argv
    planche = np.asarray(Image.open(ICI / 'sources/compagnons-habilles.webp').convert('RGBA'))
    bonnets = np.asarray(Image.open(ICI / 'sources/compagnons-habilles-bonnets.png').convert('L')) > 128
    F = (24, 22, 48)
    vue = Image.new('RGB', (4 * 520, 4 * 520), F)
    boites = {}
    for i, e in enumerate(ESPECES):
        H, P, d = une(i, e, planche, bonnets)
        z = H[..., 3] > 4
        ys, xs = np.nonzero(z)
        x0, x1, y0, y1 = max(0, xs.min() - 1), min(N, xs.max() + 2), max(0, ys.min() - 1), min(N + HAUT, ys.max() + 2)
        boites[e] = [round(v / N, 4) for v in (x0, y0 - HAUT, x1 - x0, y1 - y0)]
        l, t0, bw, bh = [float(v) for v in boites[e]]
        t1 = max(t0, POMPON)
        boites[e] = [l, round(t1, 4), bw, round(bh - (t1 - t0), 4)]
        t = lambda q: Image.fromarray(np.clip(q, 0, 255).round().astype(np.uint8))
        if ecrire:
            t(H[y0:y1, x0:x1]).save(ART / f'habit-bonnet-{e}.webp', 'WEBP', quality=90, method=6, alpha_quality=100)
            t(P).save(ART / f'pet-{e}-pull.webp', 'WEBP', quality=90, method=6, alpha_quality=100)
        a = np.zeros((N + HAUT, N, 4), np.float32)
        a[HAUT:] = d
        a = t(poser(a, H))
        vue.paste(a, ((i % 4) * 520 + 60, (i // 4) * 1040), a)
        b = t(P)
        vue.paste(b, ((i % 4) * 520 + 60, (i // 4) * 1040 + 520 + 110), b)
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    vue.save('/tmp/t/banc/habilles.png')
    print(boites)
    if ecrire:
        lignes = '\n'.join(f"  {e}: {{ l: {b[0]}, t: {b[1]}, w: {b[2]}, h: {b[3]} }}," for e, b in boites.items())
        (RACINE / 'src/lib/bonnets.ts').write_text(
            "// Généré par scripts/banc/compagnons_habilles.py : où se pose le bonnet de chaque compagnon\n"
            "// (public/art/habit-bonnet-<espèce>.webp), en fractions de son dessin carré. t est négatif : le pompon dépasse.\n\n"
            "export const BONNETS: Record<string, { l: number; t: number; w: number; h: number }> = {\n" + lignes + "\n}\n", encoding='utf-8')


main()
