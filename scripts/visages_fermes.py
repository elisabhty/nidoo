"""Le visage de chaque figurine sans ses yeux ni sa bouche, en vraie feutrine (Elisa, 26 déc. : « il y a quand même des défauts ») :
les attentions y dessinent des yeux fermés, un bisou, un grand sourire (src/lib/posesGestes.tsx).

Avant, la peau d'alentour s'étalait en rond sur chaque œil : trop lisse, on voyait le rond, et il restait des bouts de cils.
Ici, l'œil, son contour et ses cils s'en vont ; la couleur se prolonge depuis le bord, et le grain vient de la peau du même visage
(son front, ses joues), par petits morceaux qui se raccordent. Rien d'autre ne bouge : lunettes, sourcils, nez, taches de rousseur.

usage : python3 scripts/visages_fermes.py [dossier d'essai] [ids…]   (sans rien : public/art/persos/hd/<id>-f.webp et src/lib/visagesFermes.ts)
"""
import json, os, re, sys
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.sparse import csr_matrix
from scipy.sparse.linalg import spsolve

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
HD = os.path.join(R, 'public/art/persos/hd')
W, H = 600, 880
V = {m.group(1): json.loads('{"e":[%s],"mo":[%s],"no":[%s],"b":%s}' % (m.group(2), m.group(3), m.group(4), m.group(5)))
     for m in re.finditer(r'^  (\w+): \{ e: \[([^\]]+)\], mo: \[([^\]]+)\], no: \[([^\]]+)\].*bouche: (true|false)', open(os.path.join(R, 'src/lib/visages.ts')).read(), re.M)}
LUNETTES = set(re.findall(r"id: '(\w+)'[^}]*l: true", open(os.path.join(R, 'src/lib/persos.ts')).read()))
SOURIRES = {'f19', 'fi7', 'gi7', 'ga5', 'h17'}  # un sourire dessiné sur la peau, que lib/visages.ts ne sait pas remplacer
TACHES = {'f19', 'h19', 'fi7', 'gi7'}  # vitiligo : la couleur ne se mélange pas, elle suit le bord le plus proche


def lab(a):
    return cv2.cvtColor((a[..., :3] / 255).astype(np.float32), cv2.COLOR_RGB2LAB)


def couleur(rgb, trou, bon, net):
    """La couleur sous le trou : une membrane tendue entre ses bords (floutés, sans grain)."""
    k = nd.gaussian_filter(bon.astype(float), 4) + 1e-6
    base = np.dstack([nd.gaussian_filter(rgb[..., c] * bon, 4) / k for c in range(3)])
    if net:
        # deux couleurs de peau, chacune prolongée de son côté : elles se touchent, sans se mélanger
        l = lab(rgb)[..., 0]
        _, q, cen = cv2.kmeans(l[bon].reshape(-1, 1), 2, None, (3, 40, 0.1), 5, cv2.KMEANS_PP_CENTERS)
        clair = l > cen.mean()
        clair = nd.median_filter(clair.astype(np.uint8), 5) > 0
        _, (iy, ix) = nd.distance_transform_edt(~bon, return_indices=True)
        cote = nd.gaussian_filter(np.where(trou, clair[iy, ix], clair).astype(float), 6) > 0.5
        o = []
        for m in (~clair & bon, clair & bon):
            k = nd.gaussian_filter(m.astype(float), 5)
            b = np.dstack([nd.gaussian_filter(rgb[..., c] * m, 5) / (k + 1e-6) for c in range(3)])
            _, (jy, jx) = nd.distance_transform_edt(k < 0.12, return_indices=True)
            o.append(np.dstack([nd.gaussian_filter(b[jy, jx][..., c], 5) for c in range(3)]))
        f = nd.gaussian_filter(np.where(trou, cote, clair).astype(float), 0.9)[..., None]
        return o[0] * (1 - f) + o[1] * f
    ys, xs = np.where(trou)
    num = -np.ones(trou.shape, int)
    num[ys, xs] = np.arange(len(ys))
    li, co, va = [], [], []
    b = np.zeros((len(ys), 3))
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        yy, xx = ys + dy, xs + dx
        q = num[yy, xx]
        dedans = q >= 0
        li += list(np.where(dedans)[0]); co += list(q[dedans]); va += [-1.0] * int(dedans.sum())
        b[~dedans] += base[yy[~dedans], xx[~dedans]]
    n = len(ys)
    A = csr_matrix((va + [4.0] * n, (li + list(range(n)), co + list(range(n)))), shape=(n, n))
    o = base.copy()
    for c in range(3):
        o[ys, xs, c] = spsolve(A, b[:, c])
    return o


def grain(relief, trou, source, rng, T=22, pas=13):
    """Le grain de la feutrine sous le trou : des carreaux pris ailleurs sur le même visage, choisis pour se raccorder."""
    h, w = trou.shape
    o = np.where(trou[..., None], 0, relief)
    su = (~trou).astype(np.float32)
    # les endroits d'où l'on peut prendre un carreau entier
    ok = nd.uniform_filter(source.astype(np.float32), T, origin=-(T // 2) if T % 2 else -(T // 2) + 0) > 0.995
    ok = np.zeros_like(ok)
    I = np.pad(np.cumsum(np.cumsum(source.astype(int), 0), 1), ((1, 0), (1, 0)))
    for t in (T, 18, 14, 11):
        S = I[t:, t:] - I[:-t, t:] - I[t:, :-t] + I[:-t, :-t]
        yy, xx = np.where(S == t * t)
        if len(yy) > 60: break
    T = t; pas = max(6, int(T * 0.6))
    coins = np.stack([yy, xx], 1); pris = []
    ys, xs = np.where(trou)
    bord = np.minimum(np.arange(T) + 1, np.arange(T)[::-1] + 1)
    force = float(np.median(np.stack([relief[a:a + T, b:b + T] for a, b in coins[::max(1, len(coins) // 200)]]).std((1, 2)).mean(-1)))
    fen = np.minimum(np.minimum.outer(bord, bord) / 12.0, 1.0).astype(np.float32)[..., None]
    for y in range(ys.min() - T // 3, ys.max() + 1, pas):
        for x in range(xs.min() - T // 3, xs.max() + 1, pas):
            y0, x0 = min(max(y, 0), h - T), min(max(x, 0), w - T)
            m = trou[y0:y0 + T, x0:x0 + T]
            if not m.any(): continue
            la, ps = o[y0:y0 + T, x0:x0 + T], su[y0:y0 + T, x0:x0 + T]
            ch = coins[rng.choice(len(coins), min(500, len(coins)), replace=False)]
            C = np.stack([relief[a:a + T, b:b + T] for a, b in ch])
            e = (((C - la) ** 2).sum(-1) * ps).sum((1, 2)) / (ps.sum() + 1) if ps.sum() > 8 else rng.random(len(ch))
            # (sans cette règle, il choisissait toujours les coins les plus lisses)
            e = e + 6 * np.abs(C.std((1, 2)).mean(-1) - force) ** 2
            for a, b in pris: e = e + 60 * np.exp(-((ch[:, 0] - a) ** 2 + (ch[:, 1] - b) ** 2) / 60)
            i = np.argmin(e); q = C[i]
            pris.append(ch[i])
            # là où rien n'est encore posé, le carreau ; ailleurs, on passe de l'un à l'autre
            f = np.where(ps[..., None] < 0.01, 1.0, fen) * m[..., None]
            o[y0:y0 + T, x0:x0 + T] = la * (1 - f) + q * f
            su[y0:y0 + T, x0:x0 + T] = np.maximum(ps, m)
    return np.where(trou[..., None], o * np.clip(force / (o[trou].std(0).mean() + 1e-3), 1, 1.6), o)


MAMIE = [(62, 118.3, 118, 118.9), (189, 119.2, 246, 117.0)]


def branches(neuf):
    """Mamie : le haut de ses demi-lunes passait devant ses yeux ; il est refait, d'une branche à l'autre."""
    k = 8
    def trait(large, haut):
        g = np.zeros((neuf.shape[0] * k, neuf.shape[1] * k), np.uint8)
        for ga, gy, da, dy in MAMIE:
            q = np.array([[(ga + (da - ga) * t + 0.5) * 8 * k, (gy + (dy - gy) * t - 0.9 * np.sin(np.pi * t) - haut + 0.5) * 8 * k] for t in np.linspace(0, 1, 40)])
            cv2.polylines(g, [q.round().astype(np.int32)], False, 255, int(large * k), cv2.LINE_AA, 3)
        return cv2.resize(g, None, fx=1 / k, fy=1 / k, interpolation=cv2.INTER_AREA)[..., None] / 255
    o = neuf * (1 - 0.14 * np.roll(trait(2.6, 0), 2, 0))
    for large, haut, rvb, f in ((3.0, 0, (126, 96, 66), 1), (1.9, 0.25, (176, 148, 116), 1), (0.6, 0.6, (212, 192, 164), 0.7)):
        m = trait(large, haut) * f
        o = o * (1 - m) + np.array(rvb, float) * m
    return o


def faire(pid):
    v = V[pid]
    im = np.array(Image.open(f'{HD}/{pid}.webp').convert('RGBA')).astype(np.float32)
    ms = np.array(Image.open(f'{HD}/{pid}-m.webp').convert('RGB'))
    e = v['e']
    E = [(e[0] * W, e[1] * H), (e[2] * W, e[3] * H)]
    r, d = e[4] * W, (e[2] - e[0]) * W
    mx, my = v['mo'][0] * W, v['mo'][1] * H
    x0, x1 = int(E[0][0] - d * 0.75), int(E[1][0] + d * 0.75)
    y0, y1 = int(min(E[0][1], E[1][1]) - d * 0.75), int(my + d * 0.5)
    a = im[y0:y1, x0:x1]; peau = ms[y0:y1, x0:x1, 0].astype(np.float32); chev = ms[y0:y1, x0:x1, 1]
    monture = (np.abs(ms[y0:y1, x0:x1, 2].astype(int) - 50) < 6) if pid in LUNETTES else np.zeros(peau.shape, bool)
    # (une monture est grande : un cil pris pour elle n'en est pas une)
    n, k = nd.label(nd.binary_closing(monture, iterations=1), structure=np.ones((3, 3)))
    if k: monture = np.isin(n, [i for i in range(1, k + 1) if (n == i).sum() > 150])
    rgb = a[..., :3]; L = lab(a)
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    E = [(ex - x0, ey - y0) for ex, ey in E]; mx -= x0; my -= y0
    vraie = (peau > 235) & (a[..., 3] > 250) & (chev < 40)
    # la peau sûre : loin des yeux, proche de la teinte d'ensemble
    dist = [np.hypot(xx - ex, yy - ey) / r for ex, ey in E]
    pres = np.minimum(*dist)
    ref = np.median(L[vraie & (pres > 1.5)], 0)
    kb = nd.gaussian_filter((vraie & (pres > 1.45)).astype(float), 11) + 1e-4
    doux = np.dstack([nd.gaussian_filter(L[..., c] * (vraie & (pres > 1.45)), 11) / kb for c in range(3)])
    ecart = L - doux
    # (une mèche est grande ; ce que le masque prend pour un cheveu, tout petit, est un cil)
    n, k = nd.label(chev > 90)
    meche = np.isin(n, [i for i in range(1, k + 1) if (n == i).sum() > 260])
    # ── les yeux
    trou = np.zeros(vraie.shape, bool); sourire = None
    loin = 1.7 if pid in LUNETTES else 1.6 if pid in TACHES else 1.95
    # les sourcils, bien plus épais qu'un cil : on n'y touche pas
    gros = nd.binary_opening(ecart[..., 0] < -5.5, iterations=2)
    for (ex, ey), di in zip(E, dist):
        autour = monture & (di < 3)
        verre = np.percentile(di[autour], 8 if pid in ('f08', 'gf5') else 22) * (0.88 if pid in ('f08', 'gf5') else 0.86) if autour.sum() > 50 else 1.02
        sombre = (ecart[..., 0] < -5.5) | (ecart[..., 0] > 6) & (di < 1.5) | (ecart[..., 2] < -9) & (di < 1.65)  # (le blanc de l'œil n'a pas la couleur de la peau)
        coeur = di < (1.32 if pid in TACHES or pid == 'gf2' else 1.1)
        if pid in TACHES: sombre = (L[..., 0] < 22) | (np.hypot(L[..., 1], L[..., 2]) < 9) & (di < 1.6)
        n, k = nd.label(gros & (di > 1.28) & (yy < ey - r * 1.05))
        sourcil = np.zeros_like(trou)
        for i in range(1, k + 1):
            if (n == i).sum() > 40 and di[n == i].mean() > (max(1.5, verre) if pid in LUNETTES else 1.5) and np.ptp(xx[n == i]) > r * 0.9: sourcil |= n == i
        sourcil = nd.binary_dilation(sourcil, iterations=2) & ((di > verre) | (pid not in LUNETTES))
        z = ~sourcil & (~monture | (di < verre)) & ((yy < ey + r * 0.4) | (pid != 'gf2')) & (di < loin) & (yy > ey - r * 1.75) & (yy < ey + r * 1.4) & ~(meche & (di > 1.25))
        zone = nd.binary_propagation(coeur, mask=(sombre & z) | coeur, structure=np.ones((3, 3)))
        # un cil détaché de l'œil : sombre, tout fin, juste autour
        n, k = nd.label(sombre & z & ~zone & (di < 1.75) & ((ecart[..., 0] < -9) | (ecart[..., 0] > 7) & (ecart[..., 2] < -8)), structure=np.ones((3, 3)))
        for i in range(1, k + 1):
            if (n == i).sum() < 90: zone |= n == i
        zone = (nd.binary_dilation(zone, iterations=2 if pid in TACHES else 3) | (di < 1.2)) & ~sourcil
        trou |= zone & ~(monture & (di > verre) & (pid != 'gf2'))
    # ── la bouche : le trait du sourire, pas l'ombre du nez
    if v['b'] or pid in SOURIRES:
        # (son milieu est sous le nez : dans lib/visages.ts, un sourire coupé en deux n'a que sa moitié)
        mx = v['no'][0] * W - x0
        z = (np.abs(xx - mx) < d * (0.2 if pid == 'gf2' else 0.24)) & (np.abs(yy - my) < d * 0.15) & ~nd.binary_dilation(monture, iterations=2)
        trait = z & (ecart[..., 0] < -7)
        n, k = nd.label(trait, structure=np.ones((3, 3)))
        # (un sourire en deux ou trois bouts : tous ceux qui sont à sa hauteur)
        q = np.zeros_like(trait)
        for i in range(1, k + 1):
            if (n == i).sum() >= 3 and (yy[n == i].max() > my - d * 0.03 or abs(xx[n == i].mean() - mx) > d * 0.09 and (n == i).sum() < 90): q |= n == i
        trou |= nd.binary_dilation(q, iterations=3)
        if q.any(): sourire = [(xx[q].min() + xx[q].max()) / 2 + x0, np.median(yy[q & (np.abs(xx - mx) < d * 0.06)]) + y0 if (q & (np.abs(xx - mx) < d * 0.06)).any() else yy[q].max() + y0]
    if pid == 'gf2':
        # le haut de ses verres est refait d'un crochet à l'autre, pas seulement devant l'œil : sans raccord
        for ga, gy, da, dy in MAMIE: trou |= (xx > ga + 2) & (xx < da - 2) & (np.abs(yy - (gy + (dy - gy) * (xx - ga) / (da - ga) - 0.9)) < 3.4)
    trou &= a[..., 3] > 250
    net = vraie & ~trou
    bon = net if pid in TACHES else net & (np.abs(ecart[..., 0]) < 14)
    fond = couleur(rgb, trou, bon, pid in TACHES)
    relief = np.where(bon[..., None], rgb - fond, 0)
    # le grain se prend loin des contours, là où la peau est unie
    visage = nd.binary_erosion(nd.binary_closing(vraie | trou, iterations=3), iterations=9)
    source = nd.binary_erosion(bon & ((np.abs(relief).max(-1) < 22) if pid in TACHES else (np.abs(ecart[..., 1]) < 9)), iterations=1) & visage
    g = grain(relief.astype(np.float32), trou, source, np.random.default_rng(7))
    neuf = np.clip(fond + g, 0, 255)
    if monture.any() and pid != 'gf2':
        monture = monture & ~trou
        # contre une monture, le bord reste fondu, comme sur la photo
        _, (iy, ix) = nd.distance_transform_edt(~monture, return_indices=True)
        fa = np.clip(nd.gaussian_filter(monture.astype(float), 1.0) * 1.25, 0, 1)[..., None]
        neuf = neuf * (1 - fa) + rgb[iy, ix] * fa
    if pid == 'gf2': neuf = branches(neuf)
    al = np.clip(nd.gaussian_filter(nd.binary_dilation(trou, iterations=1).astype(float), 1.0) * 1.6 - 0.3, 0, 1)
    al = np.where(trou, np.maximum(al, 0.999), al) * (a[..., 3] > 250)
    # (au bord du trou, le nouveau ne remplace que de la peau)
    al = np.where(~trou & ~vraie, 0, al)
    plein = np.where(trou[..., None], neuf, rgb)
    # hors du trou, l'image garde ses vraies couleurs : le bord se fond
    y, x = np.where(al > 0.01)
    b = (max(0, x.min() - 1), max(0, y.min() - 1), x.max() + 2, y.max() + 2)
    o = np.dstack([plein, al * 255])[b[1]:b[3], b[0]:b[2]]
    return Image.fromarray(o.round().clip(0, 255).astype(np.uint8), 'RGBA'), (x0 + b[0], y0 + b[1]), sourire


if __name__ == '__main__':
    essai = sys.argv[1] if len(sys.argv) > 1 else None
    ids = sys.argv[2:] or list(V)
    P = {}
    for pid in ids:
        im, (x, y), m = faire(pid)
        P[pid] = [int(x), int(y)] + ([round(float(m[0]) / W, 4), round(float(m[1]) / H, 4)] if m else [])
        im.save(f'{essai or HD}/{pid}-f.webp', quality=92, method=6, exact=True)
    if essai: json.dump(P, open(f'{essai}/places.json', 'w'))
    else:
        open(os.path.join(R, 'src/lib/visagesFermes.ts'), 'w').write('// Le visage sans yeux ni bouche de chaque figurine (scripts/visages_fermes.py) : où il se pose, en pixels de sa photo 600 × 880,\n// et le bas de son sourire quand il est effacé lui aussi (en fractions de la toile).\nexport const FERMES: Record<string, [number, number] | [number, number, number, number]> = {\n' + ''.join(f'  {k}: {q},\n' for k, q in P.items()) + '}\n')
    print(len(P), sum(os.path.getsize(f'{essai or HD}/{k}-f.webp') for k in P) // 1024, 'Ko')
