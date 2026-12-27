"""Découpe les planches de plats en feutrine (fond transparent, 4 x 3) : un plat par fichier, son ombre douce posée dessous.
usage: decoupe.py [P01 P02…]"""
import sys,json,os
import numpy as np, cv2
from PIL import Image
T=os.environ.get('PLATS','/tmp/plats/'); S=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'planches.json'))); M=460; os.makedirs(T+'out',exist_ok=True)
COUPES={'P17':[(1714,1274),(1711,1286),(1708,1304),(1706,1326)]}  # deux plats qui se touchent : la ligne où les séparer
def plats(P,ids):
    a=np.array(Image.open(T+f'src/{P}.png').convert('RGBA')); H,W=a.shape[:2]; al=a[...,3]
    bon=(al>90).astype(np.uint8)
    if P in COUPES: cv2.polylines(bon,[np.array(COUPES[P])],False,0,3)
    n,lab,st,ce=cv2.connectedComponentsWithStats(bon,connectivity=4)
    # chaque morceau va au plat le plus proche : les gros font les plats, les miettes suivent
    gros=[i for i in range(1,n) if st[i,4]>25000]
    case={i:(min(2,int(ce[i][1]*3/H)),min(3,int(ce[i][0]*4/W))) for i in gros}
    for k,i in enumerate(ids):
        c=divmod(k,4); G=[g for g in gros if case[g]==c]
        if not G: print(P,i,'VIDE'); continue
        m=np.isin(lab,G); ys,xs=np.where(m); b=[xs.min(),ys.min(),xs.max(),ys.max()]
        for q in range(1,n):
            if q in G or st[q,4]<60: continue
            x,y,w,h=st[q,:4]
            if x>b[0]-14 and y>b[1]-14 and x+w<b[2]+14 and y+h<b[3]+14: m|=lab==q
        ys,xs=np.where(m); p=6; x0,y0,x1,y1=max(0,xs.min()-p),max(0,ys.min()-p),min(W,xs.max()+p+1),min(H,ys.max()+p+1)
        if min(xs.min(),ys.min(),W-1-xs.max(),H-1-ys.max())<2: print(P,i,'touche le bord')
        c_=a[y0:y1,x0:x1].astype(np.float32); m_=m[y0:y1,x0:x1].astype(np.uint8)
        if i=='EQ07': m_[:,:26][(c_[:,:26,2]-c_[:,:26,0])>6]=0; m_=cv2.morphologyEx(m_,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))  # (un éclat du plat d'à côté)
        k3=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)); pres=cv2.dilate(m_,k3)
        # l'intérieur est plein (une crème ou un riz blanc sortaient un peu transparents), le bord garde sa douceur
        cn,_=cv2.findContours(m_,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); plein=np.zeros_like(m_); cv2.drawContours(plein,cn,-1,1,-1)
        trous=(plein==1)&(cv2.morphologyEx(m_,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))==0); 
        A=np.clip((c_[...,3]-26)/(232-26),0,1)*pres; dedans=cv2.erode((plein&~trous).astype(np.uint8),k3)==1; A[dedans]=1
        rgb=c_[...,:3]; f=(A>.9).astype(np.float32); g=cv2.GaussianBlur(rgb*f[...,None],(0,0),2.2)/np.maximum(cv2.GaussianBlur(f,(0,0),2.2),1e-3)[...,None]
        rgb=np.where((A<.9)[...,None],g,rgb)
        h,w=A.shape; e=min(1,M/max(w,h)); nw,nh=round(w*e),round(h*e)
        pm=cv2.resize(np.dstack([rgb*A[...,None],A*255]),(nw,nh),interpolation=cv2.INTER_AREA); A2=pm[...,3]/255; rgb=pm[...,:3]/np.maximum(A2,1e-3)[...,None]
        # l'ombre : une ellipse douce, sous le bas du plat
        d=round(nw*.06); C=np.zeros((nh+d,nw),np.float32); mm=(A2>.5).astype(np.float32); ys_,xs_=np.where(mm>0); cx=(xs_.min()+xs_.max())/2
        # (la forme du plat elle-même, un peu plus étroite, glissée vers le bas : elle suit un plat posé de biais)
        M2=np.float32([[.9,0,cx*.1],[0,.94,nh*.06+nw*.034]]); C=cv2.warpAffine(mm,M2,(nw,nh+d)); C=cv2.GaussianBlur(C,(0,0),nw*.02)*.33; C[-3:]*=np.array([[.66],[.33],[0]],np.float32)
        A3=np.zeros((nh+d,nw),np.float32); A3[:nh]=A2; R=np.zeros((nh+d,nw,3),np.float32); R[:nh]=rgb
        o=A3+C*(1-A3); out=(R*A3[...,None]+np.array([58,38,66],np.float32)*(C*(1-A3))[...,None])/np.maximum(o,1e-3)[...,None]
        im=Image.fromarray(np.dstack([np.clip(out,0,255),o*255]).round().astype(np.uint8),'RGBA'); im.save(T+f'out/{i}.webp','WEBP',quality=80,alpha_quality=88,method=6)
for P in (sys.argv[1:] or sorted(S)):
    if os.path.exists(T+f'src/{P}.png'): plats(P,S[P])
