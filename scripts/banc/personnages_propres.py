"""Le contour des 82 figurines, dans toutes leurs peaux, au propre (Elisa, 22 déc. 2026 : « le détourage des personnages
[n'est] pas optimal »). Elles avaient été découpées sur fond blanc, et il en restait, bien visible sur la maison de nuit :
- des miettes blanches entre les boucles, des pointes de cheveux blanchies : elles prennent la couleur des cheveux d'à
  côté (et le masque le sait : elles changent de couleur avec eux) ;
- un fil clair tout autour : le bord prend la couleur de la matière juste à l'intérieur ;
- des pantalons, des collants et des baskets blancs au bord déchiqueté : rebouchés et lissés ;
- des points blancs entre deux jambes ou deux chaussures sombres : transparents.
Les perles et les boucles d'oreilles ne sont pas touchées, ni les cheveux clairs.
  python3 scripts/banc/personnages_propres.py [ids…]            # /tmp/t/banc/propres-*.png, avant et après
  python3 scripts/banc/personnages_propres.py --ecrire          # toutes, une seule fois"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from commun import *
from detourage import plus_proche

cv2.setNumThreads(1)
CREOLES = {'gf6': [(90, 162), (210, 162)]}
LUM = np.array([0.3, 0.59, 0.11], np.float32)
E = 4


def el(n):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def comps(m, con=8):
    n, et, st, ce = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=con)
    return n, et, st


def propre(im, mk, pid):
    """L'image au propre, et où des pixels sont devenus des cheveux."""
    c = im[..., :3].astype(np.float32)
    a = im[..., 3].astype(np.float32)
    lum = c @ LUM
    sat = (c.max(-1) - c.min(-1)) / np.maximum(c.max(-1), 1)
    yy, xx = np.mgrid[0:H, 0:W]
    plein = a > 128
    dedans = cv2.distanceTransform(plein.astype(np.uint8), cv2.DIST_L2, 5)
    chev = (mk[..., 1] > 128) & plein
    neufs = np.zeros((H, W), bool)

    # le jour au milieu de grandes créoles, resté blanc
    for x, y in CREOLES.get(pid, []):
        n, et, st = comps(plein & (lum > 205) & (sat < 0.3), 4)
        if et[y, x]:
            a = np.where(cv2.dilate((et == et[y, x]).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0, 0, a)
    plein = a > 128

    # --- les cheveux : miettes et pointes blanches
    if chev.sum() < 200:  # un bébé, un crâne presque nu : ce qui est coloré, au-dessus des yeux
        chev = plein & (sat > 0.42) & (yy < (VISAGES[pid]['e'][1] - 0.05) * H) & (lum < 200)
        masque_cheveux = False
    else:
        masque_cheveux = True
    if chev.sum() > 200:
        lc = float(np.median(lum[chev]))
        sc = float(np.median(sat[chev]))
        autour = cv2.dilate(chev.astype(np.uint8), el(13)) > 0
        peau = (mk[..., 0] > 128) & (mk[..., 1] < 100)
        ecart = 34 if lc < 95 else 44 if lc < 130 else 30
        if lc < 186:
            blanc = autour & (a > 0) & (lum > lc + ecart) & (sat < max(0.32, sc * 0.62)) & (lum > 105) & (c[..., 0] - c[..., 1] < 34) & (dedans < 14)
            # la peau et les habits, eux, restent : seulement ce que le masque range dans les cheveux, ou nulle part au bord
            habit = (mk[..., 2] > 0) & (mk[..., 1] < 128) & (dedans > 3.5)
            # l'or d'une boucle d'oreille : bien plus coloré que du blanc
            dore = (sat > 0.42) & (c[..., 0] > c[..., 2] + 60) & (lum > lc + 25) & (sat > sc + 0.05) if lc < 110 else np.zeros((H, W), bool)
            dore = cv2.dilate(cv2.morphologyEx(dore.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)), np.ones((3, 3), np.uint8)) > 0
            n, et, st = comps(dore)
            bandeau = np.isin(et, [i for i in range(1, n) if st[i, 4] > 160])  # un bandeau, pas une boucle
            dore |= cv2.dilate(bandeau.astype(np.uint8), el(9)) > 0
            rose = cv2.dilate(((c[..., 0] - c[..., 1] > 40) & (sat > 0.16) & (lum > lc + 40) & (lc < 110)).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0  # un nœud rose
            dore |= rose & ~peau & (dedans > 3)
            blanc &= ~habit & ~(peau & (dedans > 2.5)) & ~dore
            n, et, st = comps(blanc)
            garde = np.zeros(n, bool)
            for i in range(1, n):
                z = et == i
                gros = cv2.morphologyEx(z.astype(np.uint8), cv2.MORPH_OPEN, el(5)).sum()
                w, h, t = st[i, 2], st[i, 3], st[i, 4]
                # une perle : ronde, pleine, à hauteur du visage, au bord des cheveux et de la peau
                if st[i, 1] + h / 2 > VISAGES[pid]['e'][1] * H and gros >= 20 and t < 190 and 0.55 < w / max(h, 1) < 1.8 and t / (w * h) > 0.55:
                    garde[i] = True
            blanc &= ~garde[et]
            perle = cv2.dilate(garde[et].astype(np.uint8) * (et > 0), el(5)) > 0
            blanc &= ~perle
            large = cv2.dilate(blanc.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
            large &= autour & (a > 0) & (lum > lc + ecart * 0.45) & ~perle & ~dore & ~habit & ~(peau & (dedans > 2.5))
            bon = chev & ~large & ~dore & (lum < lc + ecart * 0.8)
            if bon.sum() > 100:
                ref, d = plus_proche(cv2.GaussianBlur(c, (0, 0), 0.7), bon)
                k = cv2.GaussianBlur(large.astype(np.float32), (0, 0), 0.6)
                k = np.maximum(k, large) * (d < 14)
                if not masque_cheveux:  # un duvet clair : des mèches fines, pas une masse
                    k = k * 0.55
                    ref = ref * np.array([1.06, 1.0, 0.9], np.float32)
                grain = np.clip((lum - cv2.GaussianBlur(lum, (0, 0), 2)) * 0.12, -8, 8)[..., None]
                c = c + (np.clip(ref + grain, 0, 255) - c) * k[..., None]
                neufs = large & (d < 14) & ~chev & masque_cheveux
                lum = c @ LUM
                sat = (c.max(-1) - c.min(-1)) / np.maximum(c.max(-1), 1)

    # --- un bout de fond resté dans un creux (entre deux jambes, entre l'oreille et l'épaule…) : du blanc pur, tout petit,
    # qui touche le vide, au milieu de matières qui ne sont pas claires
    soulier = (mk[..., 2] == 38) & plein
    semelle = soulier.sum() > 60 and (lum[soulier] > 205).mean() > 0.04
    z = plein & (lum > 205) & (sat < 0.15)
    # un habit qui a lui-même du blanc (des rayures, une chemise) n'est pas du fond
    for v in (10, 20, 30):
        q = (mk[..., 2] == v) & plein & (dedans > 3)
        if q.sum() > 60 and (lum[q] > 200).mean() > 0.06:
            z &= ~(cv2.dilate(((mk[..., 2] == v) & plein).astype(np.uint8), el(3)) > 0)
    if semelle:
        z &= ~(cv2.dilate(soulier.astype(np.uint8), el(5)) > 0)
    n, et, st = comps(z)
    for i in range(1, n):
        if st[i, 4] > 110 or st[i, 4] < 5:
            continue
        x, y, w, h = st[i, :4]
        s0 = np.s_[max(0, y - 8) : y + h + 8, max(0, x - 8) : x + w + 8]
        m = (et[s0] == i).astype(np.uint8)
        if not (cv2.dilate(m, np.ones((3, 3), np.uint8)) > 0)[~plein[s0]].any():
            continue
        # un fil le long du bord n'est pas un creux : lui prendra la couleur de l'intérieur
        if dedans[s0][m > 0].max() < 2.1 and st[i, 4] / max(st[i, 2], st[i, 3]) < 2.2:
            continue
        t = (cv2.dilate(m, el(11)) > 0) & (cv2.dilate(m, el(5)) == 0) & plein[s0]
        if t.sum() > 8 and np.median(lum[s0][t]) < 182 and np.percentile(lum[s0][t], 80) < 205:
            a[s0] = np.where(cv2.dilate(m, np.ones((3, 3), np.uint8)) > 0, 0, a[s0])
    # de chaque côté du cou, entre la joue et l'épaule : même sur une peau claire, du blanc bien plus pâle qu'elle
    v = VISAGES[pid]
    ment = menton(pid) * H
    cxv = (v['e'][0] + v['e'][2]) / 2 * W
    pk = plein & (mk[..., 0] > 200) & (np.abs(yy - ment + 24) < 14)
    if pk.sum() > 50 and chev is not None:
        lp, sp = float(np.median(lum[pk])), float(np.median(sat[pk]))
        z = plein & (np.abs(yy - ment) < 20) & (np.abs(xx - cxv) > 0.055 * W) & (np.abs(xx - cxv) < 0.27 * W) & (lum > max(lp + 10, 216)) & (sat < min(0.24, sp * 0.8)) & (c[..., 0] >= c[..., 2])
        hautc = (mk[..., 2] == 10) & plein
        if hautc.sum() > 50 and np.median(lum[hautc]) > 188:
            z &= ~hautc
        n, et, st = comps(z)
        for i in range(1, n):
            x, y, w, h, t = st[i]
            if not 4 <= t <= 170 or w > 26 or h > 26:
                continue
            s0 = np.s_[max(0, y - 8) : y + h + 8, max(0, x - 8) : x + w + 8]
            m = (et[s0] == i).astype(np.uint8)
            if (cv2.dilate(m, np.ones((3, 3), np.uint8)) > 0)[~plein[s0]].any():
                a[s0] = np.where(cv2.dilate(m, np.ones((3, 3), np.uint8)) > 0, 0, a[s0])
    plein = a > 128

    # --- le contour, à 4 × : lissé, et rebouché là où la matière est blanche
    g = cv2.resize(a, (W * E, H * E), interpolation=cv2.INTER_CUBIC) / 255
    net = cv2.GaussianBlur(g, (0, 0), 2.6) > 0.5
    fort = cv2.GaussianBlur(g, (0, 0), 5.5) > 0.5
    # les pantalons, collants et chaussures clairs
    bas = np.isin(mk[..., 2], (20, 30, 38)) & (mk[..., 0] < 128) & (mk[..., 1] < 128) & plein
    clair = np.zeros((H, W), bool)
    for v in (20, 30, 38):
        q = bas & (mk[..., 2] == v)
        if q.sum() > 60 and np.median(lum[q]) > 178:
            clair |= q
    if clair.any():
        zone = cv2.resize(cv2.dilate(clair.astype(np.uint8), el(11)), (W * E, H * E), interpolation=cv2.INTER_NEAREST) > 0
        zone &= np.mgrid[0 : H * E, 0 : W * E][0] > (CORPS[pid][7] * H if pid in CORPS else 0.6 * H) * E
        p = np.pad(net.astype(np.uint8), 80)
        # une morsure est haute et mince : fermer de haut en bas, puis lisser
        p = cv2.morphologyEx(p, cv2.MORPH_CLOSE, np.ones((61, 1), np.uint8))
        p = cv2.morphologyEx(p, cv2.MORPH_OPEN, np.ones((25, 1), np.uint8))
        # une pointe (le coin d'une chaussure, un bout de pantalon le long de la main) s'en va
        p = cv2.morphologyEx(p, cv2.MORPH_OPEN, el(29))[80:-80, 80:-80]
        # sans refermer le jour entre les deux jambes
        jour = (cv2.GaussianBlur(g, (0, 0), 1.5) < 0.4) & (np.abs(np.mgrid[0 : H * E, 0 : W * E][1] / E - (CORPS[pid][0] + CORPS[pid][2]) / 2 * W) < 5) if pid in CORPS else np.zeros(net.shape, bool)
        p = (cv2.GaussianBlur(p.astype(np.float32), (0, 0), 6) > 0.5) & ~jour
        net = np.where(zone, p, net)
    cheveux4 = cv2.resize(cv2.dilate((chev | neufs).astype(np.uint8), el(5)), (W * E, H * E), interpolation=cv2.INTER_NEAREST) > 0
    net = np.where(cheveux4 | (clair.any() and np.zeros(net.shape, bool)), net, np.where(np.abs(fort.astype(int) - net) > 0, fort if not clair.any() else np.where(zone, net, fort), net))
    n, et, st = comps(net)
    net = np.isin(et, [i for i in range(1, n) if st[i, 4] > 45 * E * E])
    s = cv2.GaussianBlur(net.astype(np.float32), (0, 0), 2.4)
    na = cv2.resize(np.clip((s - 0.5) / 0.34, 0, 1), (W, H), interpolation=cv2.INTER_AREA)

    # --- la couleur : ce qui manquait (une morsure rebouchée) et le bord prennent celle de l'intérieur
    dn = cv2.distanceTransform((na > 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    sur = (dn > 2.6) & (dedans > 2.2)
    lisse = cv2.medianBlur(np.clip(c, 0, 255).astype(np.uint8), 3).astype(np.float32)
    ref, d = plus_proche(lisse, sur)
    lr = ref @ LUM
    clairb = np.clip((lum - lr - 6) / 18, 0, 1) * np.clip((3.2 - dn) / 1.4, 0, 1)
    vide = np.clip((200 - a) / 90, 0, 1)
    k = np.maximum(clairb, vide) * np.clip((9 - d) / 3, 0, 1)
    nc = c + (ref - c) * k[..., None]
    loin, _ = plus_proche(nc, na > 0.6)
    nc = np.where((na > 0.3)[..., None], nc, loin)
    out = np.dstack([np.clip(nc, 0, 255), na * 255]).round().astype(np.uint8)
    out[cv2.dilate((na > 0).astype(np.uint8), el(5)) == 0] = 0
    return retouches(pid, out), neufs & (na > 0.3)


# (Trois morsures du premier passage ont été rendues à la main depuis les originaux, contour lissé de même : le col blanc
# de fi7, l'épaule de b4, la manche de gm2.)
def retouches(pid, im):
    """À la main, là où le blanc du fond et le blanc du dessin se confondent."""
    H, W = im.shape[:2]
    S = 8
    trou = np.zeros((H * S, W * S), np.uint8)
    if pid == 'f05':  # le jour entre les jambes, et un paquet de fond à gauche de l'ourlet
        for p in ([(149.7, 370), (154.8, 370), (154.6, 400), (155.8, 404), (156.4, 441), (147, 441), (147.6, 404), (149.6, 400)], [(100, 372), (112, 372), (112, 401), (109, 408), (100, 408)]):
            cv2.fillPoly(trou, [np.int32([[(x) * S, (y) * S] for x, y in p])], 255)
    elif pid == 'f12':  # ses créoles d'argent étaient pleines
        c = im[..., :3].astype(int)
        blanc = ((c.min(2) > 212) & (im[..., 3] > 100)).astype(np.uint8)
        blanc[:120] = blanc[146:] = 0
        n, et, st, _ = cv2.connectedComponentsWithStats(blanc)
        z = np.isin(et, [i for i in range(1, n) if st[i, 4] > 30]).astype(np.uint8) * 255
        trou = cv2.resize(z, (W * S, H * S), interpolation=cv2.INTER_CUBIC)
    else:
        return im
    f = cv2.resize(cv2.GaussianBlur(trou, (0, 0), 2.5), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    out = im.copy()
    out[..., 3] = (im[..., 3] * (1 - np.clip(f * 1.15, 0, 1))).round().astype(np.uint8)
    return out


# Jambes nues, chaussettes blanches : le masque les rangeait avec son ancien bas, et une jupe de la boutique les retirait
# en mordant le haut des chaussures. Elles vont avec les chaussures.
CHAUSSETTES = ('fi1', 'fi2', 'fi6', 'gi1', 'gi4')


def une(args):
    pid, ecrire = args
    mk = masque(pid)
    b, neufs = propre(image(pid), mk, pid)
    if ecrire:
        Image.fromarray(b).save(ART / f'{pid}.webp', 'WEBP', quality=90, method=6, alpha_quality=100)
        for t in PEAUX.get(pid, []):
            f = ART / f'{pid}-t{t}.webp'
            if f.exists():
                v, _ = propre(image(pid, t), mk, pid)
                Image.fromarray(v).save(f, 'WEBP', quality=90, method=6, alpha_quality=100)
        if neufs.any() or pid in CHAUSSETTES:
            m2 = mk.copy()
            if pid in CHAUSSETTES:
                m2[(m2[..., 2] >= 25) & (m2[..., 2] < 35) & (m2[..., 0] < 128) & (m2[..., 1] < 128)] = (0, 0, 38)
            z = neufs & (mk[..., 0] < 128)
            m2[z] = (0, 255, 0)
            ecrire_masque(pid, m2)
    return pid, b, int(neufs.sum())


if __name__ == '__main__':
    ecrire = '--ecrire' in sys.argv
    ids = [i for i in sys.argv[1:] if i in PERSOS] or IDS
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    avant = {p: image(p) for p in ids}
    with ProcessPoolExecutor(2) as pool:
        res = list(pool.map(une, [(p, ecrire) for p in ids]))
    F = (24, 22, 48)
    for k in range(0, len(res), 6):
        P = Image.new('RGB', (6 * 390, 2 * 572), F)
        for j, (p, b, n) in enumerate(res[k : k + 6]):
            for l, v in enumerate((avant[p], b)):
                q = Image.fromarray(v).resize((390, 572), Image.LANCZOS)
                P.paste(q, (j * 390, l * 572), q)
        P.save(f'/tmp/t/banc/propres-{k // 6 + 1}.png')
    if len(res) > 12:
        for k in range(0, len(res), 28):
            P = Image.new('RGB', (7 * 300, 4 * 440), F)
            for j, (p, b, n) in enumerate(res[k : k + 28]):
                q = Image.fromarray(b)
                P.paste(q, ((j % 7) * 300, (j // 7) * 440), q)
            P.save(f'/tmp/t/banc/tous-{k // 28 + 1}.png')
    for k in range(0, len(res), 6):
        print(k // 6 + 1, [(p, n) for p, _, n in res[k : k + 6]])
