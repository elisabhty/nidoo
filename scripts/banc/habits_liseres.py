"""Le liseré blanc des habits de la boutique (public/art/persos/acc-*.webp, posés sur la figurine, et leurs icônes
public/art/mode-*.webp), et les compagnons. Ils avaient été détourés sur fond blanc en ne retirant que le blanc pur : le bord gardait,
opaque, le mélange de l'habit et du fond — un fil blanc autour du pull, des points blancs sur les manches, des miettes
blanches le long du jean, visibles dès que l'habit passe sur un fond foncé, la main ou les cheveux (Elisa, 18 déc. :
« que les détourages soient parfaits »).
- redétourés comme la garde-robe des compagnons (habits_icones.py) : l'habit remis sur blanc, grossi, passé dans rembg
  (isnet-general-use, alpha matting), ramené à sa taille ; on ne garde que ce qui était déjà dans l'habit (l'encolure
  évidée reste évidée), sans les miettes détachées, et la couleur du bord est celle de l'habit juste à côté ;
- la marinière (rayures blanches jusqu'au bord, que rembg prend pour du fond) : son bord est démélangé — la couleur
  prolongée de l'intérieur, et l'opacité qui, sur fond blanc, redonne la couleur d'origine ;
- le bonnet : le petit bout blanc collé au pompon (un reste du fond) part aussi.
L'image garde sa taille et l'habit sa place (les poses de Character.tsx en dépendent).
  pip install rembg onnxruntime
  python3 scripts/banc/habits_liseres.py            # planche avant / après : /tmp/t/banc/liseres.png
  python3 scripts/banc/habits_liseres.py --ecrire   # écrit les images (une seule fois : ensuite elles sont propres)"""
import sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image
from scipy import ndimage

ART = Path(__file__).resolve().parents[2] / 'public/art'
PORTES = ['blazer', 'chemise', 'colroule', 'fourrure', 'gilet', 'jean', 'jupe', 'mariniere', 'montre', 'robe', 'short',
          'sweat', 'torsade', 'trench', 'bonnet']
ICONES = PORTES + ['casquette', 'couronne', 'echarpe', 'fleurs', 'lunettes', 'noeud', 'paille', 'boucles', 'manteau',
                   'bottes', 'baskets']
DEMELANGER = {'mariniere'}
# les huit compagnons (public/art/pet-*.webp) : le même fil clair tout autour (le bord de l'oreille du panda, la tête
# du pingouin, l'oreille du chien) — leur fourrure duveteuse se démélange, sans rien redétourer (leurs repères,
# lib/animaux.ts, et leur masque pet-*-corps restent justes)
COMPAGNONS = ['chat', 'chien', 'lapin', 'renard', 'panda', 'koala', 'hibou', 'pingouin']
# le fond blanc enfermé dans l'objet (l'intérieur de la couronne de fleurs, du bracelet de la montre, de la pince du nœud) :
# il restait blanc, et sur le poignet la montre portait une tache blanche
TROUS = {'fleurs', 'montre', 'noeud'}

def fichiers():
    for n in PORTES:
        yield n, ART / 'persos' / f'acc-{n}.webp'
    for n in ICONES:
        yield n, ART / f'mode-{n}.webp'
    for n in COMPAGNONS:
        yield f'pet-{n}', ART / f'pet-{n}.webp'

_session = None
def rembg(rgb: Image.Image) -> np.ndarray:
    global _session
    from rembg import new_session, remove
    _session = _session or new_session('isnet-general-use')
    r = remove(rgb, session=_session, alpha_matting=True, alpha_matting_foreground_threshold=240,
               alpha_matting_background_threshold=15, alpha_matting_erode_size=6)
    return np.asarray(r.convert('RGBA'))

def reduire(r: np.ndarray, w: int, h: int) -> np.ndarray:
    """Ramène une image détourée à sa taille sans halo (couleurs prémultipliées)."""
    a = r[..., 3:4].astype(np.float32) / 255
    pre = np.concatenate([r[..., :3].astype(np.float32) * a, a * 255], -1)
    return cv2.resize(pre, (w, h), interpolation=cv2.INTER_AREA)

def couleur_du_bord(im, alpha):
    """La couleur des pixels du bord : celle de l'habit plein le plus proche (plus de blanc mêlé)."""
    rgb = im[..., :3].copy()
    coeur = ndimage.binary_erosion((alpha > 245) & (im[..., 3] > 245), iterations=1)
    if not coeur.any():
        return rgb
    _, (iy, ix) = ndimage.distance_transform_edt(~coeur, return_indices=True)
    bord = ~coeur
    rgb[bord] = rgb[iy[bord], ix[bord]]
    return rgb

def redetourer(im):
    h, w = im.shape[:2]
    blanc = Image.new('RGBA', (w, h), (255, 255, 255, 255))
    blanc.alpha_composite(Image.fromarray(im))
    f = 1024 / max(w, h)
    pre = reduire(rembg(blanc.convert('RGB').resize((int(w * f), int(h * f)), Image.LANCZOS)), w, h)
    alpha = np.minimum(pre[..., 3], im[..., 3].astype(np.float32))
    plein = alpha > 127
    lab, k = ndimage.label(plein)
    if k > 1:                                   # les miettes détachées partent
        t = ndimage.sum(plein, lab, range(1, k + 1))
        garde = np.isin(lab, [i + 1 for i, v in enumerate(t) if v >= max(40, 0.01 * t.max())])
        alpha = np.where(ndimage.binary_dilation(garde, iterations=2), alpha, 0)
    alpha = np.clip(alpha + 0.5, 0, 255).astype(np.uint8)
    return np.dstack([couleur_du_bord(im, alpha), alpha])

def prolonger(rgb, connu, fois=8):
    rgb = rgb.astype(np.float32).copy()
    k = connu.astype(np.float32)
    for _ in range(fois):
        s = cv2.blur(rgb * k[..., None], (3, 3))
        n = cv2.blur(k, (3, 3))
        neuf = (k < 0.5) & (n > 0.05)
        rgb[neuf] = s[neuf] / n[neuf][:, None]
        k = np.where(neuf, 1.0, k)
    return rgb, k > 0.5

def demelanger(im):
    rgb = im[..., :3].astype(np.float32)
    a = im[..., 3].astype(np.float32)
    vis = a > 8
    dist = cv2.distanceTransform(vis.astype(np.uint8), cv2.DIST_L2, 5)
    coeur = vis & (a >= 250) & (dist > 3)
    F, ok = prolonger(rgb, coeur)
    bord = vis & ~coeur & ok
    dF, dC = 255.0 - F, 255.0 - rgb
    den = (dF * dF).sum(-1)
    alpha = np.clip((dC * dF).sum(-1) / np.maximum(den, 1e-3), 0, 1)
    alpha = np.where(dist > 1.6, np.maximum(alpha, 0.85), alpha)
    alpha = np.where(den > 3 * 28.0 ** 2, alpha, 1.0)
    out = im.copy()
    out[..., :3][bord] = np.clip(F[bord] + 0.5, 0, 255).astype(np.uint8)
    out[..., 3] = np.where(bord, np.clip(a * alpha + 0.5, 0, 255), a).astype(np.uint8)
    return out

def pompon(im):
    """Le bonnet : ce qui dépasse du pompon arrondi (un reste de fond collé) — une ouverture du haut de l'image ;
    et sous le revers, le voile rose (l'ombre portée du bonnet sur le fond blanc d'origine) part."""
    a = im[..., 3] > 8
    h = im.shape[0]
    haut = np.zeros_like(a); haut[: int(h * 0.42)] = True
    r = 6
    y, x = np.mgrid[-r:r + 1, -r:r + 1]
    ouvert = ndimage.binary_opening(a, structure=(x * x + y * y <= r * r))
    retire = haut & a & ~ndimage.binary_dilation(ouvert, iterations=1)
    lab, k = ndimage.label(retire)
    out = im.copy()
    if k:
        t = ndimage.sum(retire, lab, range(1, k + 1))
        gros = np.isin(lab, [i + 1 for i, v in enumerate(t) if v >= 12])
        zone = ndimage.binary_dilation(gros, iterations=2) & haut & ~ouvert
        out[..., 3][zone] = 0
    # le reste du bout de fond collé au pompon, à demi transparent après le détourage : ce qui est pâle et à plus de
    # 2 px de la laine pleine s'en va
    plein = out[..., 3] >= 200
    loin_du_plein = ndimage.distance_transform_edt(~plein) > 2
    out[..., 3][(out[..., 3] < 150) & loin_du_plein] = 0
    al = out[..., 3].astype(np.float32)
    for x in range(out.shape[1]):
        ys = np.where(al[:, x] > 220)[0]
        if len(ys):
            y = ys.max()
            d = np.arange(out.shape[0] - y - 1, dtype=np.float32) + 1
            al[y + 1:, x] *= np.clip(1 - d / 2.5, 0, 1)
    out[..., 3] = al.astype(np.uint8)
    return out

def trous(im):
    """Le blanc pur enfermé dans l'objet (plus de 120 px d'un seul tenant) devient transparent, bord fondu."""
    rgb = im[..., :3].astype(int)
    a = im[..., 3]
    blanc = (rgb.min(-1) > 236) & ((rgb.max(-1) - rgb.min(-1)) < 16) & (a > 100)
    lab, k = ndimage.label(blanc)
    if not k:
        return im
    t = ndimage.sum(blanc, lab, range(1, k + 1))
    trou = np.isin(lab, [i + 1 for i, v in enumerate(t) if v > 120])
    if not trou.any():
        return im
    # son pourtour encore blanchâtre (le fond mêlé à l'objet), jusqu'à 4 px du trou
    pale = (rgb.min(-1) > 205) & ((rgb.max(-1) - rgb.min(-1)) < 24)
    for _ in range(4):
        trou = trou | (ndimage.binary_dilation(trou) & pale)
    # le pourtour du trou : le mélange de l'objet et du blanc, démélangé comme un bord
    autour = ndimage.binary_dilation(trou, iterations=2) & ~trou
    out = im.copy()
    out[..., 3][trou] = 0
    F, _ = prolonger(rgb.astype(np.float32), (a > 245) & ~ndimage.binary_dilation(trou, iterations=3))
    dF, dC = 255.0 - F, 255.0 - rgb
    al = np.clip((dC * dF).sum(-1) / np.maximum((dF * dF).sum(-1), 1e-3), 0, 1)
    out[..., 3][autour] = np.clip(a[autour] * al[autour] + 0.5, 0, 255).astype(np.uint8)
    out[..., :3][autour] = np.clip(F[autour] + 0.5, 0, 255).astype(np.uint8)
    return out

def nettoyer(nom, im):
    if nom in DEMELANGER or nom.startswith('pet-'):
        return demelanger(im)
    neuf = redetourer(im)
    if nom == 'bonnet':
        neuf = pompon(neuf)
    if nom in TROUS:
        neuf = trous(neuf)
    return neuf

def sur_fond(im, fond=(45, 40, 70), cote=250):
    x = Image.fromarray(im)
    x = x.crop(x.getbbox())
    s = (cote - 8) / max(x.size)
    x = x.resize((max(1, int(x.width * s)), max(1, int(x.height * s))), Image.LANCZOS)
    t = Image.new('RGBA', (cote, cote), fond + (255,))
    t.alpha_composite(x, ((cote - x.width) // 2, (cote - x.height) // 2))
    return t.convert('RGB')

if __name__ == '__main__':
    ecrire = '--ecrire' in sys.argv
    seuls = [a for a in sys.argv[1:] if not a.startswith('--')]
    paires = []
    for nom, f in fichiers():
        if seuls and nom not in seuls:
            continue
        im = np.array(Image.open(f).convert('RGBA'))
        neuf = nettoyer(nom, im)
        paires.append((sur_fond(im), sur_fond(neuf)))
        if ecrire:
            Image.fromarray(neuf).save(f, 'WEBP', quality=92, method=6, exact=True)
            print('écrit', f.relative_to(ART))
    cols = 8
    o = Image.new('RGB', (250 * cols, 500 * ((len(paires) + cols - 1) // cols)))
    for i, (av, ap) in enumerate(paires):
        x, y = (i % cols) * 250, (i // cols) * 500
        o.paste(av, (x, y)); o.paste(ap, (x, y + 250))
    Path('/tmp/t/banc').mkdir(parents=True, exist_ok=True)
    o.save('/tmp/t/banc/liseres.png')
    print(len(paires), 'images ; planche /tmp/t/banc/liseres.png')
