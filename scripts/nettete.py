# Les images de l'arrivée, plus fines (Elisa, 23 déc. : « clé très floue ») : la caméra s'approche de la maison, et sur un
# iPhone (trois points par point) la clé et la façade étaient agrandies deux fois. On les redessine deux ou quatre fois plus
# grandes avec Real-ESRGAN (realesr-general-x4v3, sur le processeur, rien à payer), le contour à part.
#   python3 scripts/nettete.py <dossier où est realesr-general-x4v3.pth>
# À relancer après scripts/cle_or.py ou scripts/maison_nuit.py (jamais deux fois de suite : une image déjà grande est laissée).
import sys, glob, cv2, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from PIL import Image
torch.set_num_threads(2)
class Reseau(nn.Module):
    def __init__(s, n=32, nf=64, k=4):
        super().__init__(); b = [nn.Conv2d(3, nf, 3, 1, 1), nn.PReLU(nf)]
        for _ in range(n): b += [nn.Conv2d(nf, nf, 3, 1, 1), nn.PReLU(nf)]
        s.body = nn.ModuleList(b + [nn.Conv2d(nf, 3 * k * k, 3, 1, 1)]); s.up = nn.PixelShuffle(k); s.k = k
    def forward(s, x):
        o = x
        for c in s.body: o = c(o)
        return s.up(o) + F.interpolate(x, scale_factor=s.k, mode='nearest')
d = torch.load(sys.argv[1] + '/realesr-general-x4v3.pth', map_location='cpu', weights_only=True)
net = Reseau(); net.load_state_dict(d.get('params_ema', d.get('params', d))); net.eval()
@torch.inference_mode()
def monter(im): return (net(torch.from_numpy(im.astype(np.float32) / 255).permute(2, 0, 1)[None])[0].permute(1, 2, 0).clamp(0, 1).numpy() * 255).astype(np.float32)
def fine(f, fois, doux=False, q=88, limite=0, laine=1.15, bord=.6):
    im = np.array(Image.open(f).convert('RGBA')).astype(np.float32); h, l = im.shape[:2]
    if limite and max(h, l) > limite: return print('déjà fait', f)
    a = im[..., 3:] / 255; P = 12
    # la couleur se prolonge sous la transparence : pas de bord sombre autour du dessin
    k = cv2.GaussianBlur(im[..., :3] * a, (0, 0), 3); g = cv2.GaussianBlur(a[..., 0], (0, 0), 3)[..., None]
    c = np.where(a > bord, im[..., :3], np.where(g > 1e-3, k / np.maximum(g, 1e-3), im[..., :3]))
    c = cv2.copyMakeBorder(np.clip(c, 0, 255).astype(np.uint8), P, P, P, P, cv2.BORDER_REPLICATE)
    al = cv2.copyMakeBorder(im[..., 3].astype(np.uint8), P, P, P, P, cv2.BORDER_CONSTANT)
    o = monter(c); L, H = al.shape[1] * 4, al.shape[0] * 4
    if doux: A = cv2.resize(al, (L, H), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    else: A = np.clip((cv2.GaussianBlur(monter(np.dstack([al] * 3))[..., 0], (0, 0), 1.6) - 128) * 1.9 + 128, 0, 255)
    # le réseau lisse la feutrine comme du plastique : on lui rend le grain du dessin
    if laine:
        b = cv2.resize(c, (o.shape[1], o.shape[0]), interpolation=cv2.INTER_CUBIC).astype(np.float32)
        gr = b - cv2.GaussianBlur(b, (0, 0), 7); mou = b - cv2.GaussianBlur(b, (0, 0), 20)
        # pas sur les arêtes : elles sont déjà nettes
        ar = np.abs(cv2.GaussianBlur(mou, (0, 0), 5)).max(2, keepdims=True); o = o + laine * gr * np.clip(1 - (ar - 5) / 16, 0, 1)
    r = np.dstack([o, A])[P * 4:-P * 4, P * 4:-P * 4]
    if fois != 4: r = cv2.resize(r, (round(l * fois), round(h * fois)), interpolation=cv2.INTER_AREA)
    Image.fromarray(np.clip(r + .5, 0, 255).astype(np.uint8)).save(f, 'WEBP', quality=q, alpha_quality=92, method=6); print(f, r.shape[1::-1])
if __name__ == '__main__':
    fine('public/art/accueil/cle-or.webp', 4, limite=300, laine=0, bord=.97)
    for t in ('maison', 'appartement', 'chalet'):
        fine(f'public/art/nuit/{t}.webp', 2, limite=720)
        for f in sorted(glob.glob(f'public/art/nuit/{t}-[0-9].webp')): fine(f, 2, doux=True, limite=300)
    fine('public/art/accueil/ile.webp', 2, limite=1000)
    for x in ('deco-arbre', 'deco-fleurs'): fine(f'public/art/{x}.webp', 2, limite=400)
    fine('public/art/accueil/panda-cle.webp', 2, limite=352)
    # le jardin la nuit, tout prêt : l'arrivée faisait la nuit avec un filtre animé sur ces trois dessins, lourd pour l'iPhone
    # (et il plantait le moteur de Safari sous Linux). Le même calcul que brightness(.42) saturate(.7) hue-rotate(18deg).
    import math
    lum = np.array([.213, .715, .072]); sat = lambda k: np.outer(np.ones(3), lum * (1 - k)) + k * np.eye(3); co, si = math.cos(math.radians(18)), math.sin(math.radians(18))
    teinte = np.array([[.213 + co * .787 - si * .213, .715 - co * .715 - si * .715, .072 - co * .072 + si * .928], [.213 - co * .213 + si * .143, .715 + co * .285 + si * .140, .072 - co * .072 - si * .283], [.213 - co * .213 - si * .787, .715 - co * .715 + si * .715, .072 + co * .928 + si * .072]])
    M = teinte @ sat(.7) * .42
    for f, n in (('accueil/ile', 'ile'), ('deco-arbre', 'arbre'), ('deco-fleurs', 'fleurs')):
        im = np.array(Image.open(f'public/art/{f}.webp').convert('RGBA')).astype(np.float32); im[..., :3] = im[..., :3] @ M.T.astype(np.float32)
        Image.fromarray(np.clip(im + .5, 0, 255).astype(np.uint8)).save(f'public/art/nuit/jardin-{n}.webp', 'WEBP', quality=84, alpha_quality=92, method=6)
