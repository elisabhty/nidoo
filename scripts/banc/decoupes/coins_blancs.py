from chemins import *
import numpy as np,cv2,glob,os,sys
from PIL import Image,ImageDraw
P=DEPOT+'public/'
R=[]; tot=0
for p in sorted(glob.glob(P+'**/*.webp',recursive=True)+glob.glob(P+'**/*.png',recursive=True)):
    r=os.path.relpath(p,P)
    if '-m.webp' in r or '/vie/' in r or 'maj/' in r: continue
    try: I=Image.open(p)
    except Exception: continue
    if getattr(I,'n_frames',1)>1: continue
    if I.mode not in('RGBA','LA','P') and 'transparency' not in I.info: continue
    I=I.convert('RGBA'); im=np.array(I).astype(np.float32); a=im[...,3]; c=im[...,:3]
    if (a<20).mean()<.01: continue
    tot+=1; e=max(1,max(I.size)/800); k=int(6*e)*2+1
    pres=cv2.dilate((a<40).astype(np.uint8),np.ones((k,k),np.uint8))>0
    b=(c.min(-1)>222)&(c.max(-1)-c.min(-1)<22)&(a>110)&pres
    if not b.any(): continue
    K=int(20*e)*2+1
    f=cv2.blur(((c.min(-1)>200)&(a>200)).astype(np.float32),(K,K))/np.maximum(cv2.blur((a>200).astype(np.float32),(K,K)),.05)
    b&=f<.30
    n,et,st,ce=cv2.connectedComponentsWithStats(cv2.dilate(b.astype(np.uint8),np.ones((3,3),np.uint8)))
    for q in range(1,n):
        s=st[q,4]
        if s<9: continue
        # dans un creux : le transparent proche est entouré (peu de transparent autour)
        x,y=int(ce[q][0]),int(ce[q][1]); d=int(9*e); z=a[max(0,y-d):y+d+1,max(0,x-d):x+d+1]; v=(z<40).mean()
        R.append((r,x,y,int(s),round(float(v),2),e))
print('images',tot,'candidats',len(R),'dans',len({r[0] for r in R}))
import json; json.dump(R,open(TRAVAIL+'blancs.json','w'))
from collections import Counter
print(Counter(os.path.dirname(r[0]) for r in R).most_common(20))
