# La maison endormie (Elisa, 22 déc. : l'arrivée « immersive ») : à partir des trois dessins de maison, la même la nuit, vitres
# éteintes, et chaque fenêtre allumée à part (ses carreaux aussi : dans la maison d'un proche, la mienne s'allume carreau par
# carreau). Écrit public/art/nuit/* et src/lib/maisonNuit.ts (où sont les fenêtres).
import cv2, numpy as np, json, os
T = 720; os.makedirs('public/art/nuit', exist_ok=True); infos = {}
def ecrire(nom, bgr, a, q=88): cv2.imwrite(f'public/art/nuit/{nom}.webp', np.dstack([np.clip(bgr, 0, 255), np.clip(a, 0, 255)]).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
for t in ('maison', 'appartement', 'chalet'):
    im = cv2.resize(cv2.imread(f'public/art/maison-{t}.webp', cv2.IMREAD_UNCHANGED), (T, T), interpolation=cv2.INTER_AREA)
    c = im[:, :, :3].astype(np.float32); a = im[:, :, 3].astype(np.float32); h, s, v = cv2.split(cv2.cvtColor(im[:, :, :3], cv2.COLOR_BGR2HSV))
    m = ((h >= 16) & (h <= 34) & (s > 62) & (v > 226) & (a > 250)).astype(np.uint8)
    m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    # les fenêtres : ce que ces taches jaunes entourent (leur centre, presque blanc, compris) ; pas les reflets du bas du mur
    g = cv2.dilate(m, np.ones((17, 17), np.uint8)); gn, glab, _, _ = cv2.connectedComponentsWithStats(g)
    fen, verre = [], np.zeros((T, T), np.float32)
    for k in range(1, gn):
        ys, xs = np.where((glab == k) & (m > 0))
        if len(xs) < 90 or ys.min() > 620: continue
        x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        z = c[y0:y1, x0:x1]; dedans = ((z[:, :, 1] > 196) & (z[:, :, 2] > 232)).astype(np.uint8)
        dedans = cv2.morphologyEx(dedans, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        # un bout de mur clair dans un coin n'est pas une vitre
        dn, dl, ds, _ = cv2.connectedComponentsWithStats(dedans); jaune = m[y0:y1, x0:x1] > 0
        for q in range(1, dn):
            if ds[q][4] < 60 or jaune[dl == q].mean() < .3: dedans[dl == q] = 0
        ys, xs = np.where(dedans); x0b, y0b, x1b, y1b = xs.min() + x0, ys.min() + y0, xs.max() + 1 + x0, ys.max() + 1 + y0
        verre[y0:y1, x0:x1] = np.maximum(verre[y0:y1, x0:x1], dedans); fen.append((x0b, y0b, x1b, y1b))
    vitres = cv2.GaussianBlur(cv2.dilate(verre, np.ones((3, 3), np.uint8)), (0, 0), 1.0)[:, :, None]
    # la nuit : tout s'assombrit et bleuit ; les vitres deviennent sombres, avec un reflet de ciel
    gris = c.mean(2, keepdims=True); nuit = (c * .72 + gris * .28) * np.array([.68, .43, .44], np.float32) + np.array([20, 5, 8], np.float32)
    yy = np.linspace(0, 1, T, dtype=np.float32)[:, None, None]
    eteinte = np.array([112, 50, 56], np.float32) * (1.12 - .35 * yy) + (gris - 200) * .10
    nuit = nuit * (1 - vitres) + eteinte * vitres
    ecrire(f'{t}', nuit, a)
    infos[t] = {'fenetres': []}
    ordre = sorted(range(len(fen)), key=lambda i: (-round(fen[i][1] / 60), fen[i][0]))
    j = 0
    for i in ordre:
        x0, y0, x1, y1 = fen[i]
        if x1 - x0 < 24: continue   # les fentes sur le côté : elles suivent les autres
        cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0)
        P = int(r * .95); bx0, by0, bx1, by1 = max(0, int(x0 - P)), max(0, int(y0 - P)), min(T, int(x1 + P)), min(T, int(y1 + P))
        X, Y = np.meshgrid(np.arange(bx0, bx1), np.arange(by0, by1)); dx = np.maximum(np.maximum(x0 - X, X - x1), 0); dy = np.maximum(np.maximum(y0 - Y, Y - y1), 0)
        d = np.sqrt(dx * dx + dy * dy) / P
        # la fenêtre et son cadre en plein, puis la lumière qui se perd sur le mur
        al = np.where(d < .2, 1, np.clip(1 - (d - .2) / .8, 0, 1) ** 1.9 * .8) * a[by0:by1, bx0:bx1]
        ecrire(f'{t}-{j}', c[by0:by1, bx0:bx1] * 1.02 + np.array([0, 4, 10], np.float32), al, 84)
        pc = lambda v: round(100 * v / T, 2)
        infos[t]['fenetres'].append({'x': pc(bx0), 'y': pc(by0), 'l': pc(bx1 - bx0), 'cx': pc(cx), 'cy': pc(cy), 'vitre': [round(100 * (x0 - bx0) / (bx1 - bx0), 1), round(100 * (y0 - by0) / (by1 - by0), 1), round(100 * (bx1 - x1) / (bx1 - bx0), 1), round(100 * (by1 - y1) / (by1 - by0), 1)]})
        j += 1
json.dump(infos, open('/tmp/maisons.json', 'w'))
with open('src/lib/maisonNuit.ts', 'w') as f:
    f.write('''// Écrit par scripts/maison_nuit.py : où sont les fenêtres de chaque maison, en pour cent de son dessin (celles d'en bas
// d'abord). `x y l` : le morceau d'image « allumée » (public/art/nuit/<maison>-<n>.webp) ; `cx cy` : le milieu de la vitre ;
// `vitre` : ses marges dans le morceau (gauche, haut, droite, bas).
import type { HouseType } from './types'

export type Fenetre = { x: number; y: number; l: number; cx: number; cy: number; vitre: readonly [number, number, number, number] }
export const FENETRES: Record<HouseType, readonly Fenetre[]> = {
''')
    for t, d in infos.items(): f.write(f"  {t}: [\n" + ''.join('    { ' + ', '.join(f'{k}: {json.dumps(v)}' for k, v in w.items()) + ' },\n' for w in d['fenetres']) + '  ],\n')
    f.write('}\n')
