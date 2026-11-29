"""Découpe une figurine seule (fond blanc, en pied) -> toile 300x440 posée en bas, comme decoupe_personnages.py ;
les vides entre les jambes (du fond enfermé) sont retirés. usage: decoupe_personnage_seul.py image.jpg sortie.webp"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
W, H = im.size
rgb = np.array(im).astype(int)
mn, mx = rgb.min(axis=2), rgb.max(axis=2)
cand = (mn >= 238) & (mx - mn < 14)
lab, _ = ndimage.label(cand)
edge = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1]); edge.discard(0)
bg = np.isin(lab, list(edge))
fig = ~bg
holes = ndimage.binary_fill_holes(fig) & ~fig
hl, hn = ndimage.label(holes)
for i in range(1, hn + 1):
    m = hl == i
    if m.sum() < 60 or mn[m].mean() < 246:
        fig |= m
# les vides entre les jambes : du fond blanc enfermé (gros, très clair)
for i in set(np.unique(lab)) - edge - {0}:
    m = lab == i
    if m.sum() >= 100 and mn[m].mean() >= 245:
        fig &= ~ndimage.binary_dilation(m, iterations=1)
fl, fn = ndimage.label(fig)
sizes = ndimage.sum(fig, fl, range(1, fn + 1))
fig = np.isin(fl, [int(np.argmax(sizes)) + 1])
alpha = Image.fromarray((ndimage.binary_erosion(fig, iterations=1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.9))
rgba = im.convert('RGBA'); rgba.putalpha(alpha)
ys, xs = np.where(fig)
crop = rgba.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
CW, CH, PAD = 300, 440, 6
fw, fh = crop.size
k = min((CH - PAD) / fh, (CW - 4) / fw)
c2 = crop.resize((max(1, round(fw * k)), max(1, round(fh * k))), Image.LANCZOS)
canvas = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
canvas.alpha_composite(c2, ((CW - c2.width) // 2, CH - PAD // 2 - c2.height))
canvas.save(dst, quality=88, method=6)
print(dst, crop.size, 'k=%.3f' % k)
