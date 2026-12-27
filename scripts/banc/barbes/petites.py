import numpy as np,cv2
from PIL import Image
from decoupe import QUI
for i in QUI:
    im=np.array(Image.open(f'w/{i}.png')).astype(np.float32); im[...,:3]*=im[...,3:]/255; s=cv2.resize(im,(300,440),interpolation=cv2.INTER_AREA); s[...,:3]/=np.maximum(s[...,3:]/255,1e-3); s[s[...,3]<.5]=0; Image.fromarray(np.clip(s,0,255).round().astype(np.uint8)).save(f'petits/{i}.webp','WEBP',quality=88,method=6,alpha_quality=95)
