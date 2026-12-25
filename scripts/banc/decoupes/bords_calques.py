"""bords_calques.py [voir|ecrire] [id…] : sur la planche en calques, là où l'ancien habit coupait une mèche, un voile, une tresse : trous bouchés, lambeaux ôtés,
bord doux ; et derrière les épaules, les cheveux du fond sans miettes ni jour."""
from chemins import *
import sys
from bords_mentons import *
EL=lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
# (boîte, σ du lissage, rayon du bouchage) relevés sur la planche de la tête
TETE={'f11':[((376,408,424,436),0,11)],'fa5':[((190,406,240,438),0,11)],
 'f13':[((392,396,428,426),2.6,15)],'fi2':[((148,398,186,424),2.2,11)],'fa4':[((426,374,446,398),1.8,9)],
 'f19':[((140,498,166,522),2.2,13),((446,478,470,506),1.8,13)],
 'fa2':[((164,350,192,374),2.8,0),((404,336,432,360),2.8,0)],'f04':[((432,384,458,412),2.6,0),((132,392,182,414),1.8,0)],
 'gf4':[((150,370,196,392),1.6,0)],'f16':[((172,344,192,362),1.6,0)]}
def poids(b,fl=2.):
    q=np.zeros((640,W),np.float32); q[b[1]:b[3],b[0]:b[2]]=1; return np.clip(cv2.GaussianBlur(q,(0,0),fl)*2-1,0,1)
def lisser(a,s): S=cv2.GaussianBlur(np.float32(a>.5),(0,0),s); return np.clip((S-.5)*s*2.507/1.5+.5,0,1)
def repeindre(g,a0,a1,z,prof=3,seuil=12):
    """les pixels neufs, et ceux du bord que l'habit avait teintés : la couleur du dedans"""
    sur=(a0>.95)&(cv2.distanceTransform(np.uint8(a0>.95),cv2.DIST_L2,5)>=prof); ix=ndimage.distance_transform_edt(~sur,return_distances=False,return_indices=True); P=g[ix[0],ix[1]]; Pf=np.dstack([cv2.GaussianBlur(np.float32(P[...,c]),(0,0),1.) for c in range(3)])
    e=np.linalg.norm(lab(np.float32(g))-lab(Pf),axis=2); bord=cv2.distanceTransform(np.uint8(a1>.5),cv2.DIST_L2,5)<2.6; k=np.where(a0<.95,1,np.where(bord,np.clip((e-seuil)/8,0,1),0))*z; return g*(1-k[...,None])+Pf*k[...,None]
def tete(i,t,f,m):
    for b,s,r in TETE.get(i,[]):
        z=poids(b); a0=np.float32(t[...,3])/255; a=a0.copy(); g=np.float32(t[...,:3])
        if r: b_=cv2.morphologyEx(np.uint8(a>.5),cv2.MORPH_CLOSE,EL(r)); a=np.where((b_>0)&(z>0),np.maximum(a,1),a)
        lb,n=ndimage.label(a>.5); k=ndimage.sum(np.ones(lb.shape),lb,range(1,n+1)) if n else []; a=np.where(np.isin(lb,[q+1 for q in range(n) if k[q]<60]),0,a)
        a1=lisser(a,s) if s else np.clip(cv2.GaussianBlur(np.float32(a),(0,0),.7),0,1); a1=np.where(a0>.95,a1 if s else a0,a1); a1=a0*(1-z)+a1*z
        g2=repeindre(g,a0,a1,z)
        t[...,:3]=np.uint8(np.clip(np.round(g2),0,255)); t[...,3]=np.uint8(np.round(a1*255))
def fond(i,fd,t,f,m):
    """fd : le calque du fond (640 lignes, sa ligne 0 est la 240e de la figurine)"""
    if (fd[:440,:,3]>128).sum()<200 or i in ('f04','f16','gf4','fa2','gf6'): return 0,None
    a0=np.zeros((880,W),np.float32); a0[240:]=np.float32(fd[...,3])/255; T=np.zeros((880,W),bool); T[:640]=(t[...,3]>128)&(m[:640,:,1]>90); F=f[...,3]>200
    chin=(MO[i][1]*H)+34; cx=MO[i][0]*W; yy,xx=np.mgrid[0:H,0:W]; zone=(yy>chin-34)&(yy<690)
    U=(a0>.5)|T; pl=cv2.morphologyEx(np.pad(np.uint8(U),20),cv2.MORPH_CLOSE,EL(19))[20:-20,20:-20]>0; trou=pl&~U&zone&(np.abs(xx-cx)<135)&(yy<chin+70)&F
    a=np.where(trou,1,a0); S=cv2.GaussianBlur(np.float32((a>.5)|T),(0,0),1.7); n=np.clip((S-.5)*2.6+.5,0,1); pres=ndimage.distance_transform_edt(~((a0>.3)|trou))<4
    dur=(cv2.morphologyEx(np.uint8(a0>.5),cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8))>0)   # son bord : lissé partout où il se voit (hors de la mèche de devant)
    z=(ndimage.distance_transform_edt(~(dur|trou))<4)&zone&pres&(yy<LIGNE_BAS(i)); a1=np.where(z,n,a0); a1=np.where(~F&(a0<.02),0,a1); a1=np.where(T&(a0>.5),1,a1)
    g=np.zeros((880,W,3),np.float32); g[240:]=np.float32(fd[...,:3]); src=(a0>.9)&~dur; ix=ndimage.distance_transform_edt(~src,return_distances=False,return_indices=True); P=g[ix[0],ix[1]]
    gT=np.zeros_like(g); gT[:640]=np.float32(t[...,:3]); sT=T&(ndimage.distance_transform_edt(T)>2.5); iT=ndimage.distance_transform_edt(~sT,return_distances=False,return_indices=True); dT=ndimage.distance_transform_edt(~sT); dS=ndimage.distance_transform_edt(~src); PT=gT[iT[0],iT[1]]; w=np.clip((dS-dT)/8+.5,0,1)[...,None]; P=P*(1-w)+PT*w; P=np.dstack([cv2.GaussianBlur(np.float32(P[...,c]),(0,0),1.6) for c in range(3)])
    neuf=(a0<.9)&(a1>.02); g=np.where(neuf[...,None],P,g); fd[...,:3]=np.uint8(np.clip(np.round(g[240:]),0,255)); fd[...,3]=np.uint8(np.round(a1[240:]*255)); return int(trou.sum()),z
def LIGNE_BAS(i): return 690
def corrige(i,c,f,m):
    c=c.copy(); t=c[:640,:600]; fd=c[640:1280,600:1200]; tete(i,t,f,m); n,_=fond(i,fd,t,f,m); return c,n
if __name__=='__main__':
    ids=[a for a in sys.argv[1:] if a in IDS] or IDS; R=[]
    for i in ids:
        c=lis(A+f'{i}-c.webp'); f=lis(A+f'{i}.webp'); m=lis(A+f'{i}-m.webp'); n,q=corrige(i,c,f,m); d=int((np.abs(n.astype(int)-c).max(2)>12).sum())
        if d: R.append((i,q,d))
        if d and 'ecrire' in sys.argv: garde(A+f'{i}-c.webp',n)
        elif d: Image.fromarray(n).save(TRAVAIL+f'bn_{i}.png')
    print(R)
