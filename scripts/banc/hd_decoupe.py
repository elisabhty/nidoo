#!/usr/bin/env python3
"""Les figurines en haute définition (22 déc. 2026, Elisa : « ça ne fait pas encore très naturel »).
Elles étaient réduites à 300 px de large dès leur découpe, puis retouchées dix fois : les cheveux finissaient bordés d'un
aplat brun. On repart des planches d'origine (2K, générées avec ElevenLabs), recalées au pixel sur les figurines de l'appli
(mêmes repères, mêmes masques), à 600x880, avec un vrai détourage : chaque pixel du bord est séparé en laine et fond blanc
(C = a·L + (1 − a)·B), donc les boucles et les poils gardent leur transparence.

  python3 scripts/banc/hd_decoupe.py <dossier des planches> <sortie> [ids]
"""
import re
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd

sys.path.insert(0, str(Path(__file__).parent))
from commun import ART  # noqa: E402

PLANCHES = {'F1': ['f01', 'f02', 'f03', 'f04', 'f05', 'f06'], 'F2': ['f07', 'f08', 'f09', 'f10', 'f11', 'f12'], 'F3': ['f13', 'f14', 'f15', 'f16', 'f17', 'f18'],
            'S1': ['gf1', 'gf2', 'gf3', 'gf4', 'gf5', 'gf6'], 'H1': ['h01', 'h02', 'h03', 'h04', 'h05', 'h06'], 'H2': ['h07', 'h08', 'h09', 'h10', 'h11', 'h12'],
            'H3': ['h13', 'h14', 'h15', 'h16', 'h17', 'h18'], 'S2': ['gm1', 'gm2', 'gm3', 'gm4', 'gm5', 'gm6'], 'G1': ['fi1', 'fi2', 'fi3', 'fi4', 'fi5', 'fi6'],
            'G2': ['fa1', 'fa2', 'fa3', 'fa4', 'fa5', 'fa6'], 'B1': ['gi1', 'gi2', 'gi3', 'gi4', 'gi5', 'gi6'], 'B2': ['ga1', 'ga2', 'ga3', 'ga4', 'ga5', 'ga6'],
            'BB': ['b1', 'b2', 'b3', 'b4', 'b5', 'b6']}
OU = {i: (p, k) for p, l in PLANCHES.items() for k, i in enumerate(l)}
W, H = 600, 880
GLISSE = {'f13'}
CLAIR = {a: float(b) for a, b in re.findall(r"^\s+(\w+): \{.*?sk: \[([\d.]+)", (Path(__file__).resolve().parents[2] / 'src/lib/visages.ts').read_text(), re.M)}
YEUX = {a: [float(x) for x in b.split(',')] for a, b in re.findall(r"^\s+(\w+): \{ e: \[([^\]]+)\]", (Path(__file__).resolve().parents[2] / 'src/lib/visages.ts').read_text(), re.M)}


def cases(im):
    """Les six figurines d'une planche : (x0, y0, x1, y1), ligne par ligne."""
    m = im.min(2) < 236
    h, w = m.shape
    l = nd.uniform_filter1d(m.sum(1).astype(float), 5)
    y = int(h * 0.36 + np.argmin(l[int(h * 0.36):int(h * 0.62)]))  # le vide entre les deux lignes
    out = []
    for r0, r1 in ((0, y), (y, h)):
        col = nd.uniform_filter1d(m[r0:r1].sum(0).astype(float), 5)
        cx = [0] + [int(w * t + np.argmin(col[int(w * t):int(w * (t + 0.2))])) for t in (0.25, 0.55)] + [w]
        for c0, c1 in zip(cx, cx[1:]):
            n, et, st, _ = cv2.connectedComponentsWithStats(m[r0:r1, c0:c1].astype(np.uint8))
            g = [st[i] for i in range(1, n) if st[i, 4] > 300]
            out.append((c0 + min(q[0] for q in g), r0 + min(q[1] for q in g), c0 + max(q[0] + q[2] for q in g), r0 + max(q[1] + q[3] for q in g)))
    return out


def recaler(planche, boite, base):
    """La transformation (toile 300x440 -> planche) qui superpose la figurine de la planche à celle de l'appli."""
    ys, xs = np.nonzero(base[..., 3] > 128)
    x0, y0, x1, y1 = boite
    s0 = (y1 - y0) / (ys.max() + 1 - ys.min())
    f = base[..., :3].astype(np.float32) * (base[..., 3:] / 255) + 255 * (1 - base[..., 3:] / 255)
    g0 = cv2.cvtColor(f.astype(np.uint8), cv2.COLOR_RGB2GRAY)
    g1 = cv2.cvtColor(cv2.GaussianBlur(planche, (0, 0), 0.5 * s0), cv2.COLOR_RGB2GRAY)
    # d'abord un gabarit à plusieurs échelles (une queue de cheval décale la boîte), puis l'affinage au centième de pixel
    ma = int(60 * s0)
    X0, Y0, X1, Y1 = max(0, x0 - ma), max(0, y0 - ma), min(g1.shape[1], x1 + ma), min(g1.shape[0], y1 + ma)
    best = (-1, None)
    for k in np.arange(0.92, 1.081, 0.02):
        s = s0 * k
        z = cv2.resize(g1[Y0:Y1, X0:X1], None, fx=1 / s, fy=1 / s, interpolation=cv2.INTER_AREA)
        z = cv2.copyMakeBorder(z, 60, 60, 60, 60, cv2.BORDER_CONSTANT, value=253)
        r = cv2.matchTemplate(z, g0[4:436, 30:270], cv2.TM_CCOEFF_NORMED)
        _, v, _, (px, py) = cv2.minMaxLoc(r)
        if v > best[0]:
            best = (v, np.array([[s, 0, X0 + (px - 60 - 30) * s], [0, s, Y0 + (py - 60 - 4) * s]], np.float32))
    M = best[1]
    try:
        cc, M = cv2.findTransformECC(g0.astype(np.float32), g1.astype(np.float32), M, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-7), None, 5)
    except cv2.error:
        cc = 0
    return M, cc


def coulisser(rgb, base, W0=300, H0=440):
    """Pour une figurine dont la tête ne tombe pas tout à fait au même endroit que dans l'appli (f13) : un glissement doux."""
    f = base[..., :3].astype(np.float32) * (base[..., 3:] / 255) + 255 * (1 - base[..., 3:] / 255)
    g0 = cv2.cvtColor(f.astype(np.uint8), cv2.COLOR_RGB2GRAY)
    g1 = cv2.cvtColor(cv2.resize(rgb, (W0, H0), interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2GRAY)
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    fl = None
    for _ in range(3):
        fl = dis.calc(g0, g1, fl)
        w = cv2.GaussianBlur((base[..., 3] > 128).astype(np.float32), (0, 0), 14) + 1e-3
        fl = np.dstack([cv2.GaussianBlur(fl[..., i] * (base[..., 3] > 128), (0, 0), 14) / w for i in (0, 1)]).astype(np.float32)
    return cv2.resize(fl, (W, H), interpolation=cv2.INTER_CUBIC) * 2


def prelever(planche, M, flot=None, blanc=255):
    """La planche ramenée sur la toile 600x880 (M va de la toile 300x440 vers la planche)."""
    M2 = M.copy()
    M2[:, :2] *= 0.5
    M2[:, 2] += M[:, 0] * -0.25 + M[:, 1] * -0.25
    e = float(np.hypot(M2[0, 0], M2[1, 0]))
    src = cv2.GaussianBlur(planche, (0, 0), 0.35 * e) if e > 1.15 else planche
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    if flot is not None:
        x, y = x + flot[..., 0], y + flot[..., 1]
    return cv2.remap(src, M2[0, 0] * x + M2[0, 1] * y + M2[0, 2], M2[1, 0] * x + M2[1, 1] * y + M2[1, 2], cv2.INTER_LANCZOS4, borderValue=(blanc,) * 3)


_net = None


def silhouette(rgb):
    """Le détourage d'ISNet (modèle ouvert, rembg) : il voit entre les jambes, sous les mèches, une basket blanche sur du blanc."""
    global _net
    import onnxruntime as ort
    if _net is None:
        so = ort.SessionOptions()
        so.intra_op_num_threads = 2
        so.enable_cpu_mem_arena = False
        _net = ort.InferenceSession(ISNET, so, providers=['CPUExecutionProvider'])
    h, w = rgb.shape[:2]
    n = max(h, w)
    c = np.full((n, n, 3), np.median(rgb[:4].reshape(-1, 3), 0), np.uint8)
    oy, ox = (n - h) // 2, (n - w) // 2
    c[oy:oy + h, ox:ox + w] = rgb
    x = cv2.resize(c, (1024, 1024), interpolation=cv2.INTER_AREA if n > 1024 else cv2.INTER_CUBIC).astype(np.float32) / 255 - 0.5
    o = _net.run(None, {_net.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0].squeeze()
    o = (o - o.min()) / (o.max() - o.min())
    return cv2.resize(o, (n, n), interpolation=cv2.INTER_CUBIC)[oy:oy + h, ox:ox + w].clip(0, 1)


ISNET = '/home/claude/demo/modeles/isnet-general-use.onnx'


def detourer(rgb, sil, base, mk, yeux=None):
    """rgb : la figurine sur fond blanc (600x880) ; sil : sa silhouette vue par ISNet, au même endroit."""
    c = rgb.astype(np.float32)
    n, et, st, _ = cv2.connectedComponentsWithStats((mk[..., 1] > 128).astype(np.uint8))
    vrais = np.isin(et, [i for i in range(1, n) if st[i, 4] > 150])  # (des miettes de « cheveux » traînent dans les yeux)
    ch = cv2.resize(vrais.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR) > 0.35
    if yeux:
        yy, xx = np.mgrid[0:H, 0:W]
        for ex, ey in ((yeux[0], yeux[1]), (yeux[2], yeux[3])):
            oeil = (xx - ex * W) ** 2 + (yy - ey * H) ** 2 < (yeux[4] * W * 1.7) ** 2
            ch &= ~oeil
            sil = np.where(oeil, 1, sil)  # (le modèle hésite parfois sur un oeil noir, au milieu d'un visage)
    a0 = np.clip((sil - 0.08) / 0.84, 0, 1)
    b0 = np.median(c[(sil < 0.01)], axis=0)
    ecart = np.abs(c - b0).max(2)
    # une chaussure blanche mal vue : l'ancien contour la rend, là où l'image n'est pas du blanc tout plat
    vieux = cv2.GaussianBlur(cv2.resize(base[..., 3].astype(np.float32) / 255, (W, H), interpolation=cv2.INTER_CUBIC), (0, 0), 1)
    pied = cv2.resize(((mk[..., 2] > 34) & (mk[..., 2] < 41)).astype(np.float32), (W, H)) > 0.5
    a0 = np.where(pied & (vieux > 0.95) & (cv2.blur(ecart, (7, 7)) > 3.5), 1, a0)
    # un t-shirt blanc sous un gilet, pris pour le fond : l'habit, loin de tout bord, est plein
    habit = cv2.resize(((mk[..., 2] > 4) & (mk[..., 2] < 15) & (mk[..., 0] < 128)).astype(np.uint8), (W, H), interpolation=cv2.INTER_NEAREST)
    a0 = np.where(cv2.erode(cv2.morphologyEx(habit, cv2.MORPH_CLOSE, np.ones((9, 9))), np.ones((25, 25))).astype(bool), 1, a0)
    sur = cv2.erode((a0 > 0.93).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))).astype(bool)
    # la couleur de la laine, prise au coeur le plus proche, lissée
    w = sur.astype(np.float32)
    k = cv2.GaussianBlur(w, (0, 0), 2.5) + 1e-4
    L = np.dstack([cv2.GaussianBlur(c[..., i] * w, (0, 0), 2.5) / k for i in range(3)])
    j = nd.distance_transform_edt(~sur, return_distances=False, return_indices=True)
    L = np.where((k > 0.05)[..., None], L, L[j[0], j[1]])
    v = b0 - L
    a = ((b0 - c) * v).sum(2) / np.maximum((v * v).sum(2), 1)
    a = np.clip(a * 1.08 - 0.05, 0, 1)
    # peu de contraste avec le fond (laine blanche) : la silhouette seule, un peu raidie
    p = np.clip((np.sqrt((v * v).sum(2)) - 60) / 80, 0, 1)
    net = np.clip((a0 - 0.3) / 0.4, 0, 1)
    proche = cv2.dilate((a0 > 0.12).astype(np.uint8), np.ones((3, 3))).astype(bool)
    # au bord, la laine claire ou une ombre : jamais plus que ce que voit la silhouette, à deux pixels près
    borne = np.clip(cv2.GaussianBlur(cv2.dilate(a0.astype(np.float32), np.ones((3, 3))), (0, 0), 0.8) * 1.15, 0, 1)
    A = np.where(sur, 1.0, np.where(proche, p * np.minimum(a, borne) + (1 - p) * net, 0))
    A[A < 0.06] = 0
    # les cheveux foncés : le fond clair se voit encore entre les boucles, enfermé, et chaque mèche du bord en est cernée
    sombre = np.dstack([cv2.erode(cv2.GaussianBlur(c[..., i], (0, 0), 1), np.ones((9, 9))) for i in range(3)])
    sombre = np.dstack([cv2.GaussianBlur(np.minimum(sombre[..., i], L[..., i]), (0, 0), 5) for i in range(3)])
    # la distance au dehors, boucles bouchées
    plein = cv2.morphologyEx((A > 0.3).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    prof = cv2.distanceTransform(plein, cv2.DIST_L2, 5)
    fonce = np.clip((150 - sombre.max(2)) / 50, 0, 1) * ch
    pres = np.clip((34 - prof) / 12, 0, 1) * fonce
    v = 255 - sombre
    ac = ((255 - c) * v).sum(2) / (v * v).sum(2)
    # un reflet (brun, peu clair) reste de la laine ; seul ce qui tend vers le blanc devient transparent
    ac = np.clip((ac - 0.2) / 0.48, 0, 1)
    A = np.where(pres > 0, np.minimum(A, 1 - pres * (1 - ac)), A)
    lave = pres * np.clip((c.min(2) - sombre.max(2) - 45) / 60, 0, 1)
    # tout au bord, plus sévère : c'est lui qui dessinait un fil gris clair autour des cheveux
    lave = np.maximum(lave, fonce * np.clip((9 - prof) / 6, 0, 1) * np.clip((c.min(2) - sombre.max(2) - 14) / 36, 0, 1))
    c = c * (1 - lave[..., None]) + (sombre * 0.8 + L * 0.2) * lave[..., None]
    # la couleur démêlée du blanc
    F = (c - (1 - A[..., None]) * b0) / np.maximum(A[..., None], 0.08)
    m = np.clip((A - 0.25) / 0.5, 0, 1)[..., None]
    F = np.where(A[..., None] >= 0.995, c, m * np.clip(F, 0, 255) + (1 - m) * L)
    F = F * (1 - pres[..., None]) + c * pres[..., None]
    # pas de poussières
    n, et, st, _ = cv2.connectedComponentsWithStats((A > 0.15).astype(np.uint8), connectivity=8)
    for i in range(1, n):
        if st[i, 4] < 160:
            A[et == i] = 0
    return np.dstack([F, A * 255]).round().clip(0, 255).astype(np.uint8)


if __name__ == '__main__':
    src, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    qui = [i for i in sys.argv[3:]] or list(OU)
    sortie.mkdir(parents=True, exist_ok=True)
    memo = {}
    for ton in ('p2', 'pbrune'):
        for pid in qui:
            pl, k = OU[pid]
            f = src / f'{pl}-{ton}.png'
            if not f.exists() or ton != ('p2' if CLAIR[pid] > 60 else 'pbrune'):
                continue
            if f not in memo:
                memo.clear()
                im = np.array(Image.open(f).convert('RGB'))
                memo[f] = (im, cases(im))
            im, bo = memo[f]
            base = np.array(Image.open(ART / f'{pid}.webp').convert('RGBA'))
            mk = np.array(Image.open(ART / f'{pid}-m.webp').convert('RGB'))
            M, cc = recaler(im, bo[k], base)
            x0, y0, x1, y1 = (int(t) for t in bo[k])
            x0, y0, x1, y1 = max(0, x0 - 24), max(0, y0 - 24), min(im.shape[1], x1 + 24), min(im.shape[0], y1 + 24)
            sil = np.zeros(im.shape[:2], np.float32)
            garde = sortie / f'{pid}-{ton}-sil.npy'
            if not garde.exists():
                np.save(garde, (silhouette(im[y0:y1, x0:x1]) * 65535).astype(np.uint16))
            sil[y0:y1, x0:x1] = np.load(garde) / 65535
            flot = None
            if pid in GLISSE:
                q = bo[k]
                ys, xs = np.nonzero(base[..., 3] > 128)
                e = (q[3] - q[1]) / (ys.max() + 1 - ys.min())
                M = np.array([[e, 0, (q[0] + q[2]) / 2 - e * (xs.min() + xs.max() + 1) / 2], [0, e, q[1] - e * ys.min()]], np.float32)
                flot = coulisser(prelever(im, M), base)
            o = detourer(prelever(im, M, flot), prelever(sil, M, flot, 0), base, mk, YEUX.get(pid))
            Image.fromarray(o).save(sortie / f'{pid}-{ton}.png', compress_level=1)
            print(pid, ton, round(float(cc), 4), np.round(M[:, :2], 3).tolist())
