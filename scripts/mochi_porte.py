# Mochi devant la porte (Elisa, 25 déc. : « Mochi qui attend devant la porte, regarde sa montre et s'assoit sur les marches »,
# « Mochi à côté du personnage pour adoucir ce moment », « une enveloppe avec une petite horloge »). Une planche de six dessins
# (ElevenLabs, gpt-image-2.5, d'après public/art/accueil/panda-cle.webp), découpée en gardant l'échelle : la largeur de chaque
# dessin, dans une même unité, est écrite à la fin (à reporter dans ileNid.tsx).
# La deuxième (« je varierais davantage les interventions de Mochi ») : il écoute à la porte, bâille, offre un biscuit, dort,
# se réveille, lance des confettis.
# La troisième (« donner encore plus de personnalité à Mochi ») : il doute de sa clé, colle son oreille à la porte, tend son
# biscuit, sursaute, montre une étoile, se rapproche de moi, me serre dans ses bras, rit quand on le chatouille (4 × 2).
# Usage : python3 scripts/mochi_porte.py planche.png [ecoute,baille,biscuit,dort,reveil,confettis]
#         python3 scripts/mochi_porte.py planche.png doute,oreille,offre,sursaute,etoile,ami,calin,rire
import sys, cv2, numpy as np
im = cv2.imread(sys.argv[1], cv2.IMREAD_UNCHANGED).astype(np.float32); H, L = im.shape[:2]
# de dos, il tenait la clé à l'envers : on la retire en suivant sa patte ; la vraie (cle-or.webp) est posée dessous par l'appli
P = np.array([(-9, 110), (8, 80), (20, 66), (38, 61.5), (52, 62.5), (64, 66), (72, 73), (75, 80), (82.5, 87), (84.5, 98), (81.5, 108), (75, 116), (65, 145), (52, 170), (-9, 170)], np.float32) + (546, 737)
x0, y0, x1, y1 = 588, 737, 730, 905
z = np.zeros(((y1 - y0) * 8, (x1 - x0) * 8), np.uint8)
cv2.fillPoly(z, [np.round((P - (x0, y0)) * 8).astype(np.int32)], 255)
if len(sys.argv) < 3: im[y0:y1, x0:x1, 3] *= cv2.resize(z, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
NOMS = sys.argv[2].split(',') if len(sys.argv) > 2 else ['montre', 'assis', 'reve', 'tourne', 'coeur', 'horloge']
n, lab, st, _ = cv2.connectedComponentsWithStats((im[..., 3] > 24).astype(np.uint8))
gros = [k for k in range(1, n) if st[k, 4] > 20000]
assert len(gros) == len(NOMS), len(gros)
C = len(NOMS) // 2
for k in gros:
    x, y, l, h, _ = st[k]; col, lig = min(C - 1, int((x + l / 2) * C / L)), int((y + h / 2) * 2 / H); nom = NOMS[lig * C + col]
    x, y, l, h = x - 3, y - 3, l + 6, h + 4
    a = cv2.dilate((lab == k).astype(np.uint8), np.ones((5, 5), np.uint8))[y:y + h, x:x + l]
    c = im[y:y + h, x:x + l].copy(); c[..., 3] *= a
    # l'oreille contre la porte : la planche gardait un voile du mur, on l'enlève
    if nom == 'oreille': c[..., 3] = np.clip((c[..., 3] - 70) * 255 / 185, 0, 255)
    # réduit en « alpha prémultiplié » : pas de liseré
    e = 0.5 if nom == 'horloge' else 0.86; t = (round(l * e), round(h * e)); al = c[..., 3:] / 255
    p = cv2.resize(np.dstack([c[..., :3] * al, al]), t, interpolation=cv2.INTER_AREA)
    o = np.dstack([np.where(p[..., 3:] > 1e-3, p[..., :3] / np.maximum(p[..., 3:], 1e-3), 0), p[..., 3] * 255])
    f = f'public/art/accueil/{"horloge" if nom == "horloge" else "mochi-" + nom}.webp'
    cv2.imwrite(f, o.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90]); print(f, t, 'case', l, h)
