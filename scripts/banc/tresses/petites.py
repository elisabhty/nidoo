"""Les mêmes en 300 × 440, pour les galeries."""
import os; from pathlib import Path; ICI=Path(__file__).resolve().parent; TRAVAIL=os.environ.get('TRESSES','/tmp/decoupes/tresses'); os.makedirs(TRAVAIL+'/w/m',exist_ok=True); os.makedirs(TRAVAIL+'/petits',exist_ok=True); os.chdir(TRAVAIL)
import numpy as np,cv2
from PIL import Image
for i in ('fi8','fa7','f20'):
    im=np.array(Image.open(f'w/{i}.png')).astype(np.float32); im[...,:3]*=im[...,3:]/255; s=cv2.resize(im,(300,440),interpolation=cv2.INTER_AREA); s[...,:3]/=np.maximum(s[...,3:]/255,1e-3); Image.fromarray(np.clip(s,0,255).round().astype(np.uint8)).save(f'petits/{i}.webp','WEBP',quality=88,method=6,alpha_quality=100,exact=True)
