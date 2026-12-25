"""Les petites figurines (300x440, l'accueil et l'installation), refaites d'après les grandes quand elles ont changé."""
from chemins import *
import sys; from banc import IDS
import numpy as np,cv2
from PIL import Image
A=DEPOT+'public/art/persos/'
FORCE=30; SUR=[a for a in sys.argv[1:]]
def reduit(i):
    im=np.array(Image.open(A+f'hd/{i}.webp').convert('RGBA')).astype(np.float32); im[...,:3]*=im[...,3:]/255; s=cv2.resize(im,(300,440),interpolation=cv2.INTER_AREA); s[...,:3]/=np.maximum(s[...,3:]/255,1e-3); return np.clip(s,0,255)
f=np.array((63,37,144),np.float32); c=lambda q:q[...,:3]*q[...,3:]/255+f*(1-q[...,3:]/255); L=[]
for i in IDS:
    s=reduit(i); p=np.array(Image.open(A+f'{i}.webp').convert('RGBA')).astype(np.float32)
    if (np.abs(c(s)-c(p)).max(-1)>FORCE).sum() or i in SUR: Image.fromarray(s.round().astype(np.uint8)).save(A+f'{i}.webp','WEBP',quality=94,method=6,alpha_quality=100,exact=True); L.append(i)
print(len(L),L)
