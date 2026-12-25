"""Une image .webp réenregistrée plusieurs fois perd la couleur de ses détails fins (la couleur y est gardée à demi-taille) : une créole dorée
devenait mauve. Ici on repart de l'original partout où l'image n'a pas vraiment changé, et on n'enregistre qu'une fois."""
from chemins import *
import sys; 
import numpy as np,cv2
from PIL import Image
LU=lambda a: .299*a[...,0]+.587*a[...,1]+.114*a[...,2]
def reprise(m,o,dy=9,dc=5.5,al=6):
    """m : l'image d'aujourd'hui ; o : l'original. Là où m ne diffère que par l'usure, o ; par plages entières (un pixel sur deux : du sable)."""
    M,O=np.float32(m[...,:3]),np.float32(o[...,:3]); plein=(m[...,3]>0)&(o[...,3]>0); w=np.float32(plein); b1=cv2.GaussianBlur(w,(0,0),1.6)+1e-4; dY=cv2.GaussianBlur(np.abs(LU(M)-LU(O))*w,(0,0),1.6)/b1
    LM,LO=[cv2.cvtColor(x/255,cv2.COLOR_RGB2LAB) for x in (M,O)]; b=cv2.GaussianBlur(w,(0,0),3)+1e-4; dC=np.sqrt(sum((cv2.GaussianBlur((LM[...,k]-LO[...,k])*w,(0,0),3)/b)**2 for k in (1,2)))
    ok=plein&(dY<dy)&(dC<dc)&(np.abs(m[...,3].astype(int)-o[...,3])<=al); non=np.uint8(plein&~ok); non=cv2.morphologyEx(non,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7))); non=cv2.dilate(non,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
    p=cv2.GaussianBlur(np.float32(1-non),(0,0),1.2)*w*(np.abs(m[...,3].astype(int)-o[...,3])<=al); r=m.copy(); r[...,:3]=np.uint8(np.clip(np.round(M*(1-p[...,None])+O*p[...,None]),0,255)); ok=p>.5; r[...,3]=np.where(p>.99,o[...,3],m[...,3]); return r,ok
def garde(p,a): Image.fromarray(a).save(p,'WEBP',lossless=False,quality=96,method=6,exact=True,alpha_quality=100,use_sharp_yuv=True)
lis=lambda p: np.array(Image.open(p).convert('RGBA'))
if __name__=='__main__':
    from banc import IDS
    A=DEPOT+'public/art/persos/hd/'; t=[]
    for i in IDS:
        m,o=lis(A+f'{i}.webp'),lis(TRAVAIL+f'origine_hd/{i}.webp'); r,ok=reprise(m,o); r,ok2=reprise(r,o,5,16); ok|=ok2; v=m[...,3]>0; t.append((round(100*(~ok&v).sum()/v.sum(),1),i)); 
        if 'ecrire' in sys.argv: garde(A+f'{i}.webp',r)
    t.sort(reverse=True); print('part vraiment changée (%)',t)
