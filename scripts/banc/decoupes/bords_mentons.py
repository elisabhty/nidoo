"""bords_mentons.py [voir|ecrire] [id…] : le bas du menton et de la barbe, sur la planche de la tête. L'ancien col y avait laissé des piquants, des chevilles
de cou et des pixels à sa couleur : la ligne du bas devient une courbe, lissée sur la vraie (médiane puis gauss), bord doux, couleur de l'intérieur."""
from chemins import *
import sys
from matte import *

from banc import IDS
from fraicheur import garde
import re,os
if os.environ.get('SEULS'): IDS=[i for i in IDS if i in os.environ['SEULS'].split()]   # (bords_tout.sh fi2 fi6 : ceux-là seulement)
s=open(DEPOT+'src/lib/persos.ts').read(); ME={m[1]:[float(v) for v in m[2].split(',')] for m in re.finditer(r"id: '(\w+)'.*?m: \[([^\]]+)\]",s)}
v=open(DEPOT+'src/lib/visages.ts').read(); MO={m[1]:[float(x) for x in m[2].split(',')] for m in re.finditer(r"(\w+): \{[^{}]*?mo: \[([^\]]+)\]",v)}
lis=lambda p: np.array(Image.open(p).convert('RGBA'))
def ligne(i,c,large=150):
    """la dernière ligne pleine sous la bouche, colonne par colonne, tant qu'elle ne saute pas"""
    a=c[:640,:600,3]>127; cx=int(MO[i][0]*W); y0=int(MO[i][1]*H)+4; Y={}
    def bas(x):
        q=np.where(~a[y0:,x])[0]; return y0+int(q[0]) if len(q) and a[y0,x] else None
    for sens in (1,-1):
        p=None
        for k in range(0,large):
            x=cx+sens*k; y=bas(x)
            if y is None: break
            if p is not None and y-p>9 and k>30: break   # (une mèche qui descend le long de la joue)
            Y[x]=y; p=y if p is None else min(p+3,y) if y>p else y
    xs=np.array(sorted(Y)); return xs,np.array([Y[x] for x in xs],float)
def lisse(y,med=31,sg=6):
    n=len(y); p=np.pad(y,med,mode='reflect',reflect_type='odd'); return ndimage.gaussian_filter1d(ndimage.median_filter(p,med),sg)[med:med+n]
BARBE={'h02','h03','h05','h07','h09','h12','h14','h15','gm2','gm4','gm5'}
def barbe_h12(c):
    """sa barbe entre deux rideaux de cheveux : son contour, relevé à la loupe ; dessous, plus rien (ses cheveux du fond, son cou)"""
    from parts_ecrire import DEVANT
    n=c.copy(); t=n[:640,:600]; g=np.zeros((640*8,600*8),np.uint8); cv2.fillPoly(g,[np.int32(np.round(np.array(DEVANT['h12'][0])*8))],255); k=cv2.resize(g,(600,640),interpolation=cv2.INTER_AREA).astype(np.float32)/255; yy,xx=np.mgrid[0:640,0:600]; z=np.clip((74-np.abs(xx-300))/6,0,1)*(yy>300); gr=np.float32(t[...,:3]); sur=(t[...,3]>250)&(k>.99)&(ndimage.distance_transform_edt(k>.5)>3); ix=ndimage.distance_transform_edt(~sur,return_distances=False,return_indices=True); P=gr[ix[0],ix[1]]; q=(z>0)&(k>.02)&(ndimage.distance_transform_edt(k>.5)<=3)&((t[...,3]<250)|(k<.99)); t[...,:3]=np.where(q[...,None],P,gr).astype(np.uint8); a=t[...,3]/255.; t[...,3]=np.uint8(np.round(255*np.where((yy>300)&(z>0),a*(1-z)+k*z,a))); return n
def net(i,c,f):
    if i=='h12': return barbe_h12(c),99,1.
    """la planche corrigée, et combien de colonnes ont bougé"""
    xs,y=ligne(i,c); m=np.array(Image.open(A+f'{i}-m.webp').convert('RGBA'))[:640]; barbe=i in BARBE
    if len(xs)<50: return c,0,0
    n=c.copy(); t=n[:640,:600]; fd=n[640:1280,600:1200]; a0=t[...,3].copy()/255.; F=f[...,3]; bon=np.ones(len(xs),bool); y1=y.copy(); filet=[]
    if not barbe:   # la peau du menton, sans le filet de cheveux ou d'ombre qui pend dessous (il passe derrière)
        for k_,(x,q) in enumerate(zip(xs,y)):
            q=int(q); r=m[max(0,q-40):q,x,0]>=110; 
            if not r.any(): bon[k_]=False; continue
            yk=max(0,q-40)+int(np.where(r)[0][-1])+1; h=q-yk
            if h>10: bon[k_]=False
            elif h>1: y1[k_]=yk; filet.append((x,yk+1,q))
            else: y1[k_]=q
        if bon.sum()<30: return c,0,0
        # d'un seul tenant, autour de la bouche
        lb,_=ndimage.label(bon); mi=int(np.argmin(np.abs(xs-MO[i][0]*W))); bon&=lb==lb[mi] if lb[mi] else False
        if bon.sum()<30: return c,0,0
        y1=np.interp(xs,xs[bon],y1[bon])
    ys=lisse(y1,31 if barbe else 25,6 if barbe else 5)
    coupe=np.array([F[min(639,int(q)+4),x]>200 for x,q in zip(xs,ys)])&bon; coupe=ndimage.binary_opening(coupe,np.ones(7)) if coupe.sum()>7 else coupe
    if barbe and coupe.any(): coupe=ndimage.binary_dilation(ndimage.binary_closing(coupe,np.ones(41)),np.ones(33))   # (un piquant à chaque bout)
    ecart=np.abs(y-ys); w=np.float32(coupe&(ecart>(.75 if barbe else .95))); w=ndimage.grey_dilation(w,9); w=np.float32(coupe) if barbe else w*coupe; w=np.clip(ndimage.gaussian_filter1d(w,2.),0,1)*(coupe if not barbe else 1)
    # (là où pend un filet de cheveux, le contour de la joue est déjà le bon, chaque pixel sait sa part de peau : on n'y repeint rien)
    ff=np.zeros(len(xs)); ff[np.searchsorted(xs,[q[0] for q in filet])]=1 if filet else 0; w=w*(1-np.clip(ndimage.gaussian_filter1d(ndimage.grey_dilation(ff,3),1.2)*1.3,0,1)) if filet else w
    yy=np.arange(640)[:,None]; L=lab(np.float32(t[...,:3])); g0=t.copy()
    na=np.clip(ys[None,:]+.5-yy,0,1); pres=(yy>ys[None,:]-9)&(yy<ys[None,:]+16); ww=np.where(pres,w[None,:],0); A1=a0[:,xs]*(1-ww)+na*ww
    # la couleur du bord : celle de l'intérieur, en miroir à 3 px de la ligne
    g=np.float32(t[...,:3]); d=ys[None,:]-yy; pr=8. if i=='gm4' else 3.2; mir=np.clip(np.round(ys[None,:]-pr-(pr-d)).astype(int),0,639); C=g[mir,xs[None,:]]; kc=np.clip((pr+.4-d)/1.6,0,1)*(ww>0)*w[None,:]   # (sous la barbe de gm4, l'ombre du cou monte plus haut)
    if not barbe: 
        q=np.linalg.norm(L[:,xs]-lab(C),axis=2); kc=kc*np.where(a0[:,xs]>.95,np.clip((q-10)/10,0,1),1)   # (un menton garde son ombre)
    kc=np.where(d<-1.2,0,kc)   # (sous la ligne, rien à repeindre : aux deux bouts, où le lissage s'éteint, on voyait un fil clair)
    G=g[:,xs]*(1-kc[...,None])+C*kc[...,None]; t[:,xs,3]=np.uint8(np.round(np.clip(A1,0,1)*255)); t[:,xs,:3]=np.uint8(np.round(G))
    for x,ya,yb in filet:   # le filet ôté : derrière, s'il n'y a rien ; au bord, la part de peau reste
        for yy_ in range(max(0,ya-4),yb+1):
            r_,g_=int(m[yy_,x,0]),int(m[yy_,x,1]); part=r_/(r_+g_) if r_+g_>8 and yy_<ya+3 else 0.
            if part>.97: continue
            if yy_>=240 and fd[yy_-240,x,3]<200 and g0[yy_,x,3]>=128 and g_>100: fd[yy_-240,x]=(*g0[yy_,x,:3],255)
            t[yy_,x,3]=np.uint8(round(int(g0[yy_,x,3])*part))
    return n,int((w>.3).sum())+len(filet),float((ecart*coupe).max())
if __name__=='__main__':
    ids=[a for a in sys.argv[1:] if a in IDS] or IDS; T=[]
    for i in ids:
        c=lis(A+f'{i}-c.webp'); f=lis(A+f'{i}.webp'); n,k_,e=net(i,c,f)
        if not k_: continue
        T.append((i,k_,round(e,1))); 
        if 'ecrire' in sys.argv:
            garde(A+f'{i}-c.webp',n)
        else: Image.fromarray(n).save(TRAVAIL+f'mn_{i}.png')
    print(len(T),T)
