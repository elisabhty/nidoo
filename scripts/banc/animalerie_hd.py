#!/usr/bin/env python3
"""Les objets de l'animalerie en haute définition (23 déc. 2026, Elisa : « les coussins et tout des animaux, ils sont mal
découpés »). Ils venaient d'une planche de 1280 px pour seize objets (150 px chacun, agrandis deux fois) : des bords
grignotés et des miettes d'ombre dessous. La planche a été refaite à l'identique en 4K, déjà transparente (ElevenLabs,
flow « NIDOO · compagnon, potager et centre commercial », génération 05vym3xs8J2pLjelAAho) : ici, on range chaque objet à la
place exacte de l'ancien, dans une image deux fois plus grande.

  python3 scripts/banc/animalerie_hd.py planche.png [--ecrire]     planche de contrôle : /tmp/t/animalerie.png
"""
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd

RACINE = Path(__file__).resolve().parents[2]
ART = RACINE / 'public/art'
NOMS = ['lit-coussin', 'lit-niche', 'lit-panier', 'lit-arbre', 'shop-gamelle', 'jeu-balle', 'jeu-pelote', 'jeu-souris', 'jeu-os', 'jeu-plumeau',
        'habit-noeud-icone', 'habit-bandana-icone', 'habit-bonnet-icone', 'habit-pull-icone', 'shop-friandises']
AVANT = 'c19777a'  # la dernière version des anciennes images


def ancienne(nom):
    import io
    r = subprocess.run(['git', 'show', f'{AVANT}:public/art/{nom}.webp'], cwd=RACINE, capture_output=True, check=True)
    return Image.open(io.BytesIO(r.stdout)).convert('RGBA')


def labs(rgb):
    return cv2.cvtColor((np.clip(rgb, 0, 255) / 255).astype(np.float32), cv2.COLOR_RGB2LAB)


planche = np.array(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32)
a = planche[..., 3]
lab, n = nd.label(a > 40)
taille = nd.sum(a > 40, lab, range(1, n + 1))
gros = [i + 1 for i in range(n) if taille[i] > 20000]
assert len(gros) == 15, len(gros)
cen = {i: nd.center_of_mass(lab == i) for i in gros}
ordre = [i for r in range(3) for i in sorted([i for i in gros if int(cen[i][0] / (planche.shape[0] / 3)) == r], key=lambda i: cen[i][1])]
controle = []
for nom, i in zip(NOMS, ordre):
    zone = nd.binary_dilation(lab == i, iterations=6)
    ys, xs = np.nonzero(zone)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    p = planche[y0:y1, x0:x1].copy()
    al = np.where(zone[y0:y1, x0:x1], p[..., 3], 0)
    p[..., 3] = np.clip((al - 8) * 255 / (246 - 8), 0, 255)
    # réduit en couleurs prémultipliées (sinon le fond noir de la transparence borde l'objet)
    pre = np.dstack([p[..., :3] * (p[..., 3:] / 255), p[..., 3]])
    ys, xs = np.nonzero(p[..., 3] > 60)
    bx0, by0, bx1, by1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    v = ancienne(nom)
    va = np.array(v)[..., 3]
    vy, vx = np.nonzero(va > 128)
    w0, h0 = vx.max() + 1 - vx.min(), vy.max() + 1 - vy.min()
    s = 2 * min(w0 / (bx1 - bx0), h0 * 1.03 / (by1 - by0))
    W, H = v.width * 2, v.height * 2
    cx, bas = (vx.max() + 1 + vx.min()), 2 * (vy.max() + 1)
    canaux = []
    for c in range(4):
        im = Image.fromarray(pre[..., c])
        canaux.append(np.array(im.transform((W, H), Image.AFFINE, (1 / s, 0, (bx0 + bx1) / 2 - cx / s, 0, 1 / s, by1 - bas / s), Image.BICUBIC))
                      if s > 0.98 else np.array(im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)))
    q = np.dstack(canaux)
    if s <= 0.98:
        t = np.zeros((H, W, 4), np.float32)
        ox, oy = round(cx - (bx0 + bx1) / 2 * s), round(bas - by1 * s)
        gx, gy = max(0, ox), max(0, oy)
        h, w = min(H - gy, q.shape[0] - (gy - oy)), min(W - gx, q.shape[1] - (gx - ox))
        t[gy:gy + h, gx:gx + w] = q[gy - oy:gy - oy + h, gx - ox:gx - ox + w]
        q = t
    al = np.clip(q[..., 3], 0, 255)
    rgb = np.where(al[..., None] > 1, q[..., :3] / np.maximum(al[..., None], 1) * 255, 0)
    # la planche refaite est plus vive : on la ramène vers les tons d'avant (ceux des habits portés par l'animal)
    lab_, lv = labs(rgb), labs(np.array(v)[..., :3].astype(np.float32))
    mn, mv = lab_[al > 200], lv[va > 200]
    c = (np.hypot(*mv[:, 1:].mean(0)) / max(1, np.hypot(*mn[:, 1:].mean(0)))) ** 0.75
    lab_[..., 0] += 0.5 * (mv[:, 0].mean() - mn[:, 0].mean())
    lab_[..., 1:] *= min(1.0, c)
    rgb = cv2.cvtColor(lab_, cv2.COLOR_LAB2RGB) * 255
    out = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al]).round().astype(np.uint8))
    controle.append((v, out))
    if '--ecrire' in sys.argv:
        out.save(ART / f'{nom}.webp', quality=90, method=6, alpha_quality=100)
T = 300
P = Image.new('RGB', (T * 15 // 2 + T, T * 4), (90, 80, 120))
for k, (v, o) in enumerate(controle):
    for j, im in enumerate((v, o)):
        im = im.resize((T - 10, T - 10), Image.LANCZOS)
        P.paste(im, ((k % 8) * T, (k // 8) * 2 * T + j * T), im)
P.save('/tmp/t/animalerie.png')
