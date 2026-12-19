"""Le détourage des figurines, repris d'un coup (Elisa, 18 déc. : « que les détourages soient parfaits », « refais une
passe »). Sur chaque image (la figurine et toutes ses peaux), en une seule écriture :
- les mains : leur anneau clair (mains_contour.py), et le masque qui le rend à la peau ; sous les mains, le fil du
  « haut » qui longeait le pantalon dans le masque est rendu au pantalon, et sous les hanches le bord de la silhouette
  resté sans zone est rendu à l'habit qu'il touche (--masques : seulement ces deux-là) ;
- le fond blanc resté entre les jambes et entre les chaussures (rangé « jambes couvertes » dans le masque, au milieu,
  ou simplement blanc entre deux jambes qui ne le sont pas) : transparent ;
- les bosses (un bloc du fond resté collé au contour : la jambe de fa2 — --bosses) ;
- les miettes détachées de la figurine (quelques pixels oubliés par le détourage) : retirées (--miettes : seulement ça) ;
- le liseré blanc du contour : les pixels du bord mêlés de blanc (plus clairs que la matière juste à l'intérieur, et
  sur la ligne qui mène au blanc) sont démélangés — leur opacité baisse, leur couleur redevient celle de la matière.
  Les chaussures, le blanc et les détails colorés du bord (perles, boucles d'oreilles) ne sont pas touchés.
  python3 scripts/banc/figurines_detourage.py [ids…]            # planches /tmp/t/banc/detourage-*.png
  python3 scripts/banc/figurines_detourage.py --ecrire          # écrit images et masques (une seule fois)
  python3 scripts/banc/figurines_detourage.py --tout --ecrire   # toute la passe depuis les images d'avant (git HEAD),
                                                                # en une seule écriture — c'est ce qui a été publié"""
import sys
from pathlib import Path
import numpy as np
import cv2
from scipy import ndimage
from PIL import Image
from commun import *
import mains_contour as mc

TROIS = np.ones((3, 3), bool)

def miettes(im, petit=40):
    """Ce qui n'est pas relié à la figurine s'en va : les îlots de moins de `petit` pixels (comptés là où l'image est
    franchement visible : un îlot relié au corps par un voile presque transparent est une miette quand même), avec leur
    voile."""
    a = im[..., 3] > 40
    lab_, k = ndimage.label(a, structure=TROIS)
    if k <= 1:
        return im, 0
    t = ndimage.sum(a, lab_, range(1, k + 1))
    garde = np.isin(lab_, [i + 1 for i, v in enumerate(t) if v > petit or v == t.max()])
    out = im.copy()
    retire = (a & ~garde) | ((im[..., 3] > 0) & ~a & ~ndimage.binary_dilation(garde, structure=TROIS, iterations=2))
    out[..., 3][retire] = 0
    return out, int((a & ~garde).sum())

def entre_jambes(pid, mk, im=None):
    """Où chercher le fond resté entre les jambes : les morceaux « jambes couvertes » du masque posés au milieu (jamais
    de vraies chaussettes : elles sont sous une jambe), et la bande de l'entre-jambes — là où l'image est transparente
    entre deux jambes (à 4 px près), des hanches aux semelles ; à défaut, 9 px de part et d'autre du milieu des pieds."""
    if pid not in CORPS:
        return None, None
    pl, wl, pr, wr, yb, bx, bw, hy = CORPS[pid]
    mid = (pl + pr) / 2 * W
    libre = (mk[..., 0] < 128) & (mk[..., 1] < 128)
    z = (mk[..., 2] == 30) & libre
    lab_, k = ndimage.label(z, structure=TROIS)
    morceaux = np.zeros((H, W), bool)
    for i in range(1, k + 1):
        c = lab_ == i
        ys, xs = np.where(c)
        if xs.min() > pl * W + 2 and xs.max() < pr * W - 2 and abs(xs.mean() - mid) < 0.05 * W and ys.min() > hy * H - 0.02 * H:
            morceaux |= c
    x0, x1 = int(mid - 9), int(mid + 10)
    if im is not None:
        a = im[..., 3]
        plein = a > 128
        g = np.maximum.accumulate(plein, axis=1)
        d = np.maximum.accumulate(plein[:, ::-1], axis=1)[:, ::-1]
        jour = (a < 40) & g & d
        jour[:int(hy * H + 0.02 * H)] = False
        jour[int(yb * H):] = False
        jour[:, :int(mid - 0.12 * W)] = False
        jour[:, int(mid + 0.12 * W):] = False
        xs = np.where(jour)[1]
        if len(xs) >= 20:
            x0, x1 = int(np.percentile(xs, 2)) - 4, int(np.percentile(xs, 98)) + 5
    bande = np.zeros((H, W), bool)
    bande[int(hy * H - 0.01 * H):, max(0, x0):x1] = True
    return morceaux, bande & libre

def fond_entre_jambes(im, mk, morceaux, bande):
    """Les pixels à rendre transparents : les morceaux du milieu quand ils sont clairs ; dans la bande, ce qui est
    blanc et bien plus clair que l'habit où le masque le range (un pantalon blanc ne se distingue pas du fond : on n'y
    touche pas)."""
    rgb = im[..., :3].astype(int)
    mn, ch = rgb.min(-1), rgb.max(-1) - rgb.min(-1)
    a = im[..., 3]
    L = lab(im)[..., 0]
    retire = np.zeros((H, W), bool)
    lab_, k = ndimage.label(morceaux, structure=TROIS)
    for i in range(1, k + 1):
        c = (lab_ == i) & (a > 0)
        if c.sum() >= 6 and np.median(mn[c]) > 170 and np.median(ch[c]) < 30:
            retire |= c
    # la clarté de chaque habit (son haut, son bas) : le blanc du fond s'en détache d'au moins 15
    ref = {}
    for cls in (10, 20):
        z = (mk[..., 2] == cls) & (a > 250)
        if z.sum() > 200:
            ref[cls] = float(np.median(L[z]))
    if ref and min(ref.values()) < 80:
        blanc = np.zeros((H, W), bool)
        pale = np.zeros((H, W), bool)
        # (les « jambes couvertes » aussi : entre deux jambes en collant blanc, le fond est d'un blanc plus pur que le
        # collant, et la bande est étroite ; et dans les morceaux du milieu, le blanc part même si le morceau entier,
        # avec son ombre en haut, n'est pas clair — la bande blanche entre les jambes de gm1)
        for cls in (10, 20, 30, 0):
            Lr = ref.get(cls, ref.get(20, min(ref.values())))
            if Lr >= 80:
                continue
            ici = (bande | morceaux) & (a > 0) & (mk[..., 2] == cls)
            blanc |= ici & (mn > 205) & (ch < 24) & (L > Lr + 15)
            pale |= ici & (mn > 185) & (ch < 28) & (L > Lr + 8)
        # d'un seul tenant d'au moins 8 px (pas un reflet isolé)
        lab_, k = ndimage.label(blanc | retire, structure=TROIS)
        if k:
            t = ndimage.sum(blanc | retire, lab_, range(1, k + 1))
            retire |= blanc & np.isin(lab_, [j + 1 for j, v in enumerate(t) if v >= 8])
        # son pourtour gris clair
        for _ in range(2):
            retire |= pale & ndimage.binary_dilation(retire, structure=TROIS)
    return retire

def liseres(im, mk, autour=None):
    """Le bord mêlé de blanc : démélangé. `autour` : seulement là (sinon tout le contour, sauf les chaussures)."""
    rgb = im[..., :3].astype(np.float32)
    a = im[..., 3].astype(np.float32)
    vis = a > 8
    dist = cv2.distanceTransform(vis.astype(np.uint8), cv2.DIST_L2, 5)
    coeur = vis & (a >= 250) & (dist > 3)
    F, ok = mc.prolonger(rgb, coeur, fois=8)
    dF, dC = 255.0 - F, 255.0 - rgb
    den = (dF * dF).sum(-1)
    alpha = np.clip((dC * dF).sum(-1) / np.maximum(den, 1e-3), 0, 1)
    reste = np.sqrt(((dC - alpha[..., None] * dF) ** 2).sum(-1))
    Lc = lab(im)[..., 0]
    Lf = lab(np.clip(F, 0, 255).astype(np.uint8))[..., 0]
    chauss = ndimage.binary_dilation((mk[..., 2] >= 35) & (mk[..., 2] <= 40), structure=TROIS, iterations=3)
    # un vrai détail clair du bord (une boucle d'oreille blanche, un col) reste clair deux pixels plus loin : on le laisse ;
    # un pixel mêlé, lui, a tout près de lui la matière à sa vraie couleur
    plein = a >= 250
    Lmin = cv2.erode(np.where(plein, Lc, 200).astype(np.float32), np.ones((5, 5), np.uint8))
    mele = vis & ok & ~chauss & (den > 3 * 28.0 ** 2) & (reste < 30) & (Lc > Lf + 4) & (Lmin < Lf + 10)
    if autour is not None:
        mele &= autour
    out = im.copy()
    # le tour du bord (1,5 px) : son opacité est celle qui, sur fond blanc, redonne sa couleur
    bord = mele & (dist <= 1.6) & (alpha < 0.92)
    out[..., 3][bord] = np.clip(a[bord] * alpha[bord] + 0.5, 0, 255).astype(np.uint8)
    # et la couleur de tout pixel mêlé du bord (2,5 px) redevient celle de la matière
    teinte = mele & (dist <= 2.6) & ((alpha < 0.92) | (a < 250))
    out[..., :3][teinte] = np.clip(F[teinte] + 0.5, 0, 255).astype(np.uint8)
    return out

def nettoyer(pid, im, mk, r, ms, morceaux, bande):
    out = mc.recolorer(im, r, ms, mk) if ms else im.copy()
    retire = None
    if morceaux is not None:
        retire = fond_entre_jambes(out, mk, morceaux, bande)
        if retire.sum() >= 8:
            out[..., 3][retire] = 0
        else:
            retire = None
    out, _ = miettes(out)
    out = liseres(out, mk)
    return out, retire

_ten = (RACINE / 'src/lib/tenues.ts').read_text(encoding='utf-8')
OURLET = {m.group(1): float(m.group(2)) for m in re.finditer(r"(\w+): \{ oh: ([\d.]+)", _ten)}

def haut_sous_les_mains(pid, mk):
    """Dans le masque, le « haut » filait en un fil d'un ou deux pixels le long du pantalon, sous les mains (le bord de
    la silhouette rangé dans le mauvais habit) : quand on changeait de bas, ce fil restait seul, un trait qui pendait
    sous la main. Sous son ourlet et sous le haut des mains, le haut mince (moins de 5 px) est rendu à l'habit voisin."""
    libre = (mk[..., 0] < 128) & (mk[..., 1] < 128)
    ms = mc.mains(mk)
    haut_main = min(int(np.where(c.any(1))[0].min()) for c in ms) if ms else int(0.62 * H)
    z = (mk[..., 2] == 10) & libre
    mince = z & ~ndimage.binary_opening(z, structure=np.ones((5, 5), bool))
    mince[:max(int(OURLET.get(pid, 0.65) * H), haut_main) + 3] = False
    if not mince.any():
        return mk, 0
    autres = libre & (mk[..., 2] >= 15) & (mk[..., 2] <= 40)
    d, (iy, ix) = ndimage.distance_transform_edt(~autres, return_indices=True)
    out = mk.copy()
    pres = mince & (d <= 5)
    out[pres] = mk[iy[pres], ix[pres]]
    out[mince & ~pres] = (0, 0, 0)
    return out, int(mince.sum())

def bord_des_jambes(pid, mk, im):
    """Sous les hanches, le bord de la silhouette resté sans zone dans le masque (un fil de deux ou trois pixels le long
    d'une jambe — celle de fa2) : quand son bas s'en allait, ce fil restait seul, un trait blanc à côté de la jambe nue.
    Il est rendu à l'habit qu'il touche (bas, jambes couvertes ou chaussures)."""
    if pid not in CORPS:
        return mk, 0
    a = im[..., 3]
    zero = (mk.sum(-1) == 0) & (a >= 40)
    zero[:int(CORPS[pid][7] * H)] = False
    mince = zero & ~ndimage.binary_opening(zero, structure=np.ones((5, 5), bool))
    habits = (mk[..., 0] < 128) & (mk[..., 1] < 128) & (mk[..., 2] >= 15) & (mk[..., 2] <= 40)
    d, (iy, ix) = ndimage.distance_transform_edt(~habits, return_indices=True)
    pres = mince & (d <= 3.5)
    out = mk.copy()
    out[pres] = mk[iy[pres], ix[pres]]
    return out, int(pres.sum())

# Les bosses : un bloc du fond blanc resté collé au contour (fa2 : 5 px de large le long de sa jambe gauche, sur 22
# lignes). (première ligne, dernière ligne, première colonne, l'opacité que le contour a juste au-dessus, colonne par
# colonne) : la bosse reprend ce profil.
BOSSES = {'fa2': [(381, 403, 99, [0, 0, 0, 2, 28, 111, 210])]}

def sans_bosses(pid, im):
    out = im.copy()
    for y0, y1, x0, profil in BOSSES.get(pid, []):
        p = np.array(profil, np.uint8)
        out[y0:y1 + 1, x0:x0 + len(p), 3] = np.minimum(out[y0:y1 + 1, x0:x0 + len(p), 3], p[None, :])
    return out

def fichiers(pid):
    return [f'{pid}.webp'] + [f'{pid}-t{t}.webp' for t in PEAUX.get(pid, [])]

def vue(x, boite, ech, fond=(124, 92, 255)):
    t = Image.new('RGBA', (W, H), fond + (255,))
    t.alpha_composite(Image.fromarray(x))
    c = t.convert('RGB').crop(boite)
    return c.resize((int(c.width * ech), int(c.height * ech)), Image.LANCZOS)

if __name__ == '__main__':
    ecrire = '--ecrire' in sys.argv
    seuls = [a for a in sys.argv[1:] if not a.startswith('--')]
    ids = sorted(set(m.group(1) for m in (re.match(r'(\w+)-m\.webp$', f.name) for f in ART.glob('*-m.webp')) if m))
    if '--tout' in sys.argv:
        # Toute la passe d'un coup, depuis les images d'avant (git : HEAD), pour ne les réécrire qu'une fois : les mains,
        # l'entre-jambes, les bosses, les miettes, le liseré, puis les chaussures claires (chaussures_contour.py).
        # Les masques, eux, sont déjà à jour (écrits par les étapes une à une).
        import io, subprocess
        import chaussures_contour as cc
        def avant(nom):
            o = subprocess.run(['git', 'show', f'HEAD:public/art/persos/{nom}'], cwd=RACINE, capture_output=True, check=True).stdout
            return Image.open(io.BytesIO(o))
        nb = 0
        for pid in ids:
            if seuls and pid not in seuls:
                continue
            mk0 = np.array(avant(f'{pid}-m.webp').convert('RGB'))
            base0 = np.array(avant(f'{pid}.webp').convert('RGBA'))
            mkc, _ = mc.completer(pid, mk0, base0)
            r, ms = mc.anneau(mkc, base0)
            morceaux, bande = entre_jambes(pid, mk0, base0)
            clair = cc.claires(base0, mk0)
            for nom in fichiers(pid):
                im = np.array(avant(nom).convert('RGBA'))
                out = mc.recolorer(im, r, ms, mkc) if ms else im.copy()
                if morceaux is not None:
                    retire = fond_entre_jambes(out, mk0, morceaux, bande)
                    if retire.sum() >= 8:
                        out[..., 3][retire] = 0
                        if nom == f'{pid}.webp' and ecrire:
                            mk = masque(pid)
                            if mk[retire].any():
                                mk = mk.copy(); mk[retire] = (0, 0, 0)
                                Image.fromarray(mk).save(ART / f'{pid}-m.webp', 'WEBP', lossless=True, quality=100, method=6, exact=True)
                out = sans_bosses(pid, out)
                out, _ = miettes(out)
                out = liseres(out, mk0)
                if clair:
                    out, plus = cc.polir(out, mk0)
                    if nom == f'{pid}.webp' and ecrire and plus.any():
                        mk = masque(pid)
                        if (mk[plus] != (0, 0, 38)).any():
                            mk = mk.copy(); mk[plus] = (0, 0, 38)
                            Image.fromarray(mk).save(ART / f'{pid}-m.webp', 'WEBP', lossless=True, quality=100, method=6, exact=True)
                out, _ = miettes(out)          # celles que le liseré ou le polissage ont détachées
                if ecrire:
                    Image.fromarray(out).save(ART / nom, 'WEBP', quality=93, method=6, exact=True)
                    nb += 1
        print(nb, 'images écrites' if ecrire else '(rien d’écrit)')
        sys.exit(0)
    if '--entre-jambes' in sys.argv:
        # seulement le fond resté entre les jambes, sur les images telles qu'elles sont (les zones viennent des masques
        # et des images d'avant, git HEAD) : pour compléter une passe sans tout réécrire
        import io, subprocess
        def avant(nom):
            o = subprocess.run(['git', 'show', f'HEAD:public/art/persos/{nom}'], cwd=RACINE, capture_output=True, check=True).stdout
            return Image.open(io.BytesIO(o))
        nb = tot = 0
        for pid in ids:
            if seuls and pid not in seuls:
                continue
            mk0 = np.array(avant(f'{pid}-m.webp').convert('RGB'))
            base0 = np.array(avant(f'{pid}.webp').convert('RGBA'))
            morceaux, bande = entre_jambes(pid, mk0, base0)
            if morceaux is None:
                continue
            for nom in fichiers(pid):
                im = np.array(Image.open(ART / nom).convert('RGBA'))
                retire = fond_entre_jambes(im, mk0, morceaux, bande) & (im[..., 3] > 0)
                if retire.sum() < 3:
                    continue
                out = im.copy()
                out[..., 3][retire] = 0
                out, _ = miettes(out)
                nb += 1
                tot += int(retire.sum())
                if ecrire:
                    Image.fromarray(out).save(ART / nom, 'WEBP', quality=95, method=6, exact=True)
                    if nom == f'{pid}.webp':
                        mk = masque(pid)
                        if mk[retire].any():
                            mk = mk.copy(); mk[retire] = (0, 0, 0)
                            Image.fromarray(mk).save(ART / f'{pid}-m.webp', 'WEBP', lossless=True, quality=100, method=6, exact=True)
        print(nb, 'images ;', tot, 'px de fond entre les jambes', '(écrit)' if ecrire else '')
        sys.exit(0)
    if '--bosses' in sys.argv:
        for pid in BOSSES:
            for nom in fichiers(pid):
                im = np.array(Image.open(ART / nom).convert('RGBA'))
                neuf = sans_bosses(pid, im)
                print(' ', nom, int((neuf != im).sum()), 'valeurs changées')
                if ecrire and (neuf != im).any():
                    Image.fromarray(neuf).save(ART / nom, 'WEBP', quality=95, method=6, exact=True)
        sys.exit(0)
    if '--miettes' in sys.argv:
        # seulement les miettes détachées (toutes les images des figurines)
        nb = tot = 0
        for pid in ids:
            for nom in fichiers(pid):
                im = np.array(Image.open(ART / nom).convert('RGBA'))
                neuf, n = miettes(im)
                if n:
                    nb += 1
                    tot += n
                    if ecrire:
                        Image.fromarray(neuf).save(ART / nom, 'WEBP', quality=95, method=6, exact=True)
        print(nb, 'images ;', tot, 'px de miettes', '(écrit)' if ecrire else '')
        sys.exit(0)
    if '--masques' in sys.argv:
        # seulement les masques (le fil du haut sous les mains) : les images ne sont pas réécrites
        tot = 0
        for pid in ids:
            mk = masque(pid)
            mk2, n = haut_sous_les_mains(pid, mk)
            mk2, n2 = bord_des_jambes(pid, mk2, image(pid))
            n += n2
            tot += n
            if n:
                Image.fromarray(mk2).save(ART / f'{pid}-m.webp', 'WEBP', lossless=True, quality=100, method=6, exact=True)
        print(len(ids), 'masques ;', tot, 'px rendus à l’habit voisin')
        sys.exit(0)
    planches = {'tete': [], 'pieds': []}
    nb = 0
    for pid in ids:
        if seuls and pid not in seuls:
            continue
        mk = masque(pid)
        base = image(pid)
        r, ms = mc.anneau(mk, base)
        morceaux, bande = entre_jambes(pid, mk, base)
        mk2 = mk.copy()
        mk2[r] = (255, 0, 0)
        mk2, _ = haut_sous_les_mains(pid, mk2)
        mk2, _ = bord_des_jambes(pid, mk2, base)
        for nom in fichiers(pid):
            im = np.array(Image.open(ART / nom).convert('RGBA'))
            neuf, retire = nettoyer(pid, im, mk, r, ms, morceaux, bande)
            if nom == f'{pid}.webp':
                if retire is not None:
                    mk2[retire] = (0, 0, 0)
                planches['tete'].append((pid, vue(im, (60, 0, 240, 150), 1.0), vue(neuf, (60, 0, 240, 150), 1.0)))
                planches['pieds'].append((pid, vue(im, (90, 300, 210, 440), 1.0), vue(neuf, (90, 300, 210, 440), 1.0)))
            if ecrire and (neuf != im).any():
                Image.fromarray(neuf).save(ART / nom, 'WEBP', quality=93, method=6, exact=True)
                nb += 1
        if ecrire and (mk2 != mk).any():
            Image.fromarray(mk2).save(ART / f'{pid}-m.webp', 'WEBP', lossless=True, quality=100, method=6, exact=True)
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    for nom, tu in planches.items():
        if not tu:
            continue
        cw, ch = tu[0][1].size
        cols = 7
        for k in range(0, len(tu), 42):
            lot = tu[k:k + 42]
            o = Image.new('RGB', (cw * 2 * cols, ch * ((len(lot) + cols - 1) // cols)), (124, 92, 255))
            for i, (pid, av, ap) in enumerate(lot):
                o.paste(av, ((i % cols) * cw * 2, (i // cols) * ch))
                o.paste(ap, ((i % cols) * cw * 2 + cw, (i // cols) * ch))
            o.save(f'/tmp/t/banc/detourage-{nom}-{k // 42}.png')
    print(len(planches['tete']), 'figurines ;', nb, 'images écrites' if ecrire else '(rien d’écrit)')
