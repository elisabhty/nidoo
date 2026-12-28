"""Les images des décos de « Notre maison » (src/lib/decos.ts) qui se fabriquent ici : ce qui tombe du ciel dans le widget (dans l'appli,
c'est du CSS : components/DecoMaison.tsx), la neige sur les toits, et les objets repris d'ailleurs dans l'appli.
Les arbres, les objets et les guirlandes (cerisier, citrouille, g-lampions…) viennent de deux planches dessinées le 28 déc.
    python3 scripts/decos_images.py        (Pillow, numpy)
"""
import glob, math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
O = f'{R}/public/art/decos/'
ouvrir = lambda n: Image.open(f'{R}/public/art/{n}.webp').convert('RGBA')


def garder(i, n, q=88):
    i.save(f'{O}{n}.webp', quality=q, method=6)


def reprendre(n, h, nom):
    i = ouvrir(n)
    i = i.crop(i.getbbox())
    garder(i.resize((round(i.width * h / i.height), h), Image.LANCZOS) if h < i.height else i, nom)


# ───── ce qui tombe ─────
FEUILLES = ['#E8833A', '#D9572B', '#F2B33D', '#B5532A', '#E9A23B']
PETALES = ['#F9C4D5', '#FDE6EE', '#F4A9C2', '#FFFFFF']
COEURS = ['#F29BB4', '#E5566D', '#F7BFD0']
CONFETTIS = ['#B7A1EC', '#F3B18A', '#A3D6B2', '#F0D078', '#EEA0BA', '#FFFFFF']
Q = 4  # dessiné quatre fois plus grand


def coeur(r):
    return [(r * 16 * math.sin(t) ** 3 / 16, -r * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16) for t in np.linspace(0, 2 * math.pi, 40)]


def feuille(r):  # un losange aux deux coins ronds, comme dans l'appli
    p = [(-r, -r)] + [(-r + 2 * r * math.sin(t), r - 2 * r * math.cos(t) * 1.0) for t in np.linspace(0, 0, 1)]
    a = [(r - 2 * r * math.cos(t), -r + 2 * r * math.sin(t)) for t in np.linspace(math.pi / 2, 0, 12)]
    b = [(-r + 2 * r * math.cos(t), r - 2 * r * math.sin(t)) for t in np.linspace(math.pi / 2, 0, 12)]
    return b + a


def forme(quoi, r, k):
    c = Image.new('RGBA', (int(r * 6 * Q), int(r * 6 * Q)), (255, 255, 255, 0))
    d, m = ImageDraw.Draw(c), r * 3 * Q
    poser = lambda pts, coul: d.polygon([(m + x * Q, m + y * Q) for x, y in pts], fill=coul)
    if quoi == 'neige':
        d.ellipse([m - r * Q, m - r * Q, m + r * Q, m + r * Q], fill=(255, 255, 255, 190 + k * 13 % 60))
    elif quoi == 'feuilles':
        poser(feuille(r), FEUILLES[k % 5])
    elif quoi == 'petales':
        d.ellipse([m - r * Q, m - r * 0.72 * Q, m + r * Q, m + r * 0.72 * Q], fill=PETALES[k % 4])
    elif quoi == 'coeurs':
        poser(coeur(r), COEURS[k % 3])
    elif quoi == 'confettis':
        d.rounded_rectangle([m - r * Q, m - r * 0.55 * Q, m + r * Q, m + r * 0.55 * Q], r * 0.25 * Q, fill=CONFETTIS[k % 6])
    else:  # un papillon : deux ailes, un corps
        coul = ['#F0893C', '#8E6FF0', '#EE8FAE'][k % 3]
        for s in (-1, 1):
            d.ellipse(sorted([m + s * r * 0.08 * Q, m + s * r * 1.15 * Q])[:1] + [m - r * Q] + sorted([m + s * r * 0.08 * Q, m + s * r * 1.15 * Q])[1:] + [m + r * 0.15 * Q], fill=coul)
            d.ellipse(sorted([m + s * r * 0.08 * Q, m + s * r * 0.85 * Q])[:1] + [m - r * 0.05 * Q] + sorted([m + s * r * 0.08 * Q, m + s * r * 0.85 * Q])[1:] + [m + r * 0.85 * Q], fill=coul)
        d.rounded_rectangle([m - r * 0.1 * Q, m - r * 0.8 * Q, m + r * 0.1 * Q, m + r * 0.7 * Q], r * 0.1 * Q, fill='#5B4632')
    angle = 0 if quoi == 'neige' else [-18, 14, -8][k % 3] if quoi in ('coeurs', 'papillons') else k * 47 % 180
    return c.rotate(angle, resample=Image.BICUBIC)


# (rayon en points d'image : trois par point d'écran ; combien, en moyen et en petit)
CHUTES = {'neige': ([2.6, 3.2, 4, 5, 6.4], 46, 26), 'petales': ([7, 8.5, 10], 22, 13), 'feuilles': ([8, 9.5, 11], 17, 10), 'coeurs': ([9, 11, 14], 17, 10), 'confettis': ([7, 8, 10], 34, 19), 'papillons': ([17, 20], 3, 2)}
for quoi, (rayons, n, petit) in CHUTES.items():
    for nom, w, h, combien, graine in ((quoi, 1092, 510, n, 7), (quoi + '-petit', 510, 510, petit, 11)):
        random.seed(graine)
        toile, places, k = Image.new('RGBA', (w, h), (255, 255, 255, 0)), [], 0
        ecart = min(70, 0.62 * math.sqrt(w * h * 0.7 / combien))
        places_fixes = {'papillons': [(0.36, 0.27), (0.66, 0.2), (0.9, 0.5)], 'papillons-petit': [(0.2, 0.34), (0.86, 0.5)]}.get(nom)
        while len(places) < combien:
            x, y = (places_fixes[len(places)][0] * w, places_fixes[len(places)][1] * h) if places_fixes else (random.uniform(0, w), random.uniform(0, h * 0.74))
            # (le nom de la maison, en haut, reste net)
            if not places_fixes and (any((x - a) ** 2 + (y - b) ** 2 < ecart ** 2 for a, b in places)):
                continue
            places.append((x, y))
            f = forme(quoi, random.choice(rayons), k)
            f = f.resize((f.width // Q, f.height // Q), Image.LANCZOS)
            toile.alpha_composite(f, (max(0, min(w - f.width, round(x - f.width / 2))), max(0, min(h - f.height, round(y - f.height / 2)))))
            k += 1
        garder(toile, 'c-' + nom)

# ───── la neige sur les toits : une couche qui suit le haut du toit, au bord arrondi ─────
hasard = np.random.default_rng(12)


def grain(h, w, k):
    a = np.asarray(Image.fromarray(np.uint8(np.clip(hasard.normal(0, 1, (h, w)) * 40 + 128, 0, 255))).filter(ImageFilter.GaussianBlur(k)), np.float32)
    return (a - a.mean()) / max(1e-3, a.std())


HAUT = 14  # la neige dépasse un peu au-dessus du toit : l'image a cette marge en plus, en haut
for m in ('maison', 'appartement'):
    s = Image.open(glob.glob(f'{R}/ios/App/NidooWidgets/Assets.xcassets/maison-{m}.imageset/*.png')[0]).convert('RGBA')
    a = np.asarray(s).astype(np.float32)
    H, W = a.shape[:2]
    plein = a[..., 3] > 140
    haut = np.where(plein.any(0), plein.argmax(0), -1)
    ok = (haut >= 0) & (haut < H * (0.6 if m == 'maison' else 0.1))
    xs = np.where(ok)[0]
    ok &= (np.arange(W) > xs.min() + 9) & (np.arange(W) < xs.max() - 9)
    x = np.arange(W)
    y0 = np.where(ok, haut, 0).astype(np.float32) + HAUT
    ep = (23 if m == 'maison' else 17) + 6 * np.sin(x / 17.0) + 4 * np.sin(x / 7.3 + 1) + 2 * np.sin(x / 41.0)
    d = np.mgrid[0:H + HAUT, 0:W].astype(np.float32)[0] - y0[None]
    M = np.clip(ep[None] - d + 0.5, 0, 1) * np.clip(d + 6, 0, 1) * ok[None]
    M = np.asarray(Image.fromarray(np.uint8(M * 255)).filter(ImageFilter.GaussianBlur(3.2)), np.float32) / 255
    M = np.clip((M - 0.42) * 5, 0, 1)
    ombre = np.clip(1 - (ep[None] - d) / 9, 0, 1)
    c = np.stack([250 - 24 * ombre, 248 - 26 * ombre, 253 - 12 * ombre], -1) + 3.2 * grain(H + HAUT, W, 0.8)[..., None] + 2.5 * grain(H + HAUT, W, 4)[..., None]
    garder(Image.fromarray(np.dstack([np.clip(c, 0, 255), M * 255]).astype(np.uint8), 'RGBA'), f'noel-toit-{m}', 90)
    print(m, 'hauteur', round((H + HAUT) / H, 4))

# ───── repris de l'appli ─────
for n, h, nom in (('avent-sapin', 330, 'noel-sapin'), ('deco-guirlande', 162, 'noel-guirlande'), ('deco-arbre', 380, 'oranger'), ('avent-cadeau', 160, 'cadeau'), ('courses/buches-bois', 120, 'buches'),
                  ('courses/fleurs', 120, 'bouquet'), ('budget/jardin', 200, 'arrosoir'), ('budget/guitare', 220, 'guitare'), ('budget/plage', 260, 'parasol'), ('budget/cartable', 200, 'cartable')):
    reprendre(n, h, nom)
