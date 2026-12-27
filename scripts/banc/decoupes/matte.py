"""La part de cheveux de chaque pixel (matting en forme close), à partir du masque actuel.  matte.py id… → matte/<id>.png + planche out/mt_<id>.jpg"""
from chemins import *
import sys, json, os; 
import numpy as np, cv2, warnings; warnings.filterwarnings('ignore')
from PIL import Image
from scipy import ndimage
from pymatting import estimate_alpha_cf
from pymatting.preconditioner import ichol
A=DEPOT+'public/art/persos/hd/'
W,H=600,880
EL=lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
er=lambda m,r: cv2.erode(m.astype(np.uint8),EL(r),borderValue=1).astype(bool)
di=lambda m,r: cv2.dilate(m.astype(np.uint8),EL(r)).astype(bool)
def lab(rgb): return cv2.cvtColor(np.float32(rgb)/255,cv2.COLOR_RGB2LAB)
def charge(i,avant=None):
    # (les masques d'avant : ceux de l'appli sont faits d'après ce calcul)
    f=np.array(Image.open((avant or A)+f'{i}.webp').convert('RGBA')); m=np.array(Image.open((avant or SOURCES+'masques/')+f'{i}-m.webp').convert('RGBA')); return f,m
def plein(f):
    """les couleurs du bord prolongées dans le vide"""
    v=f[...,3]<200; ix=ndimage.distance_transform_edt(v,return_distances=False,return_indices=True); return f[ix[0],ix[1],:3]
def local(L,m,s):
    w=cv2.GaussianBlur(np.float32(m),(0,0),s); mu=np.dstack([cv2.GaussianBlur(L[...,c]*m,(0,0),s) for c in range(3)])/np.maximum(w,1e-4)[...,None]; return mu,w
def etiquettes(f,m,X):
    """les cheveux du masque ; tout contre le vide, un pixel suit ceux qui sont juste derrière lui (le masque s'y arrête souvent trop tôt)"""
    plein_=f[...,3]>=128; hair=(m[...,1]>128)&plein_; hair=(hair|X['oui'])&~X['non']
    d=ndimage.distance_transform_edt(plein_); noyau=(d>4)&(hair|(m[...,0]>128)|(m[...,2]>=5)) ; bord=plein_&(d<=4)
    dn,ix=ndimage.distance_transform_edt(~noyau,return_indices=True); prox=bord&(dn<8)
    # une mèche fine n'a pas de cœur : elle garde son étiquette
    hair=np.where(prox&~X['non']&~X['oui'],hair[ix[0],ix[1]]|(hair&(dn>5)),hair); return hair&plein_
def contraste(L,hair,peau):
    a,b=L[er(hair,4)],L[er(peau,4)]; return float(np.linalg.norm((np.median(a,0)-np.median(b,0))*[.8,1,1])) if len(a) and len(b) else 99.
def trimap(i,f,m,X,R=7,r=3):
    """0 : sûrement pas des cheveux ; 1 : sûrement des cheveux ; .5 : à démêler"""
    z=m[...,2]; brow=((z>=60)&(z<110)&~di(X['sourcil'],14))|X['sourcil']; trait=di(z>=110,1); non=X['non']&~X['sourcil']; oui=X['oui']; L=lab(plein(f)); H0=etiquettes(f,m,X)&~((trait|di(brow,1))&~oui)
    ext=~(f[...,3]>=128); ix=ndimage.distance_transform_edt(ext,return_distances=False,return_indices=True); Hp=H0[ix[0],ix[1]]
    nc=X['non_coeur']&~X['sourcil']; fg=er(Hp,r)|(oui&~non); bg=~di(Hp,R)|nc|trait
    c=contraste(L,H0&~ext,(m[...,0]>128)&~ext)
    if c>26:   # des mèches oubliées par le masque : de la couleur des cheveux d'à côté bien plus que de celle du reste
        muH,wH=local(L,er(Hp,4)&~ext,9); reste=~di(Hp,6)&~ext&~non&~trait; muB,wB=local(L,reste,9)
        dH=np.linalg.norm((L-muH)*[.8,1,1],axis=2); dB=np.linalg.norm((L-muB)*[.8,1,1],axis=2)
        brin=(dH<dB*.8)&(wH>.004)&~ext&~non&~trait&di(Hp,X.get('loin',22)); bg&=~di(brin,3)|nc|trait
    if c>30:   # entre deux mèches d'une frange noire, le front : l'ancien masque l'avait rangé avec elles
        muS,wS=local(L,er((m[...,0]>128)&~di(Hp,3)&~ext,2),16); muF,wF=local(L,er(Hp,3)&~ext,16); dS=np.linalg.norm((L-muS)*[.8,1,1],axis=2); dF=np.linalg.norm((L-muF)*[.8,1,1],axis=2)
        fente=fg&~oui&~ext&(wS>.0015)&(dS<dF*.62)&(dS<26); fente=cv2.morphologyEx(np.uint8(fente),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))>0; fg&=~di(fente,2); X['fentes']=fente
    bg=(bg&~X['doute'])|nc|trait; fg&=~X['doute']|oui
    # un sourcil se démêle avec ce qui l'entoure, puis on l'en retire (noir contre une mèche noire, il passait pour de la peau et la mèche aussi)
    prox=di(Hp,3)&di(brow,2); bg&=~prox; fg&=~(di(brow,1)&~oui)
    t=np.full(H0.shape,.5); t[bg]=0; t[fg]=1
    return t,L,ext,ix,c
TESTS={'rouge':lambda L:(L[...,1]>26)&(L[...,0]>20),'jaune':lambda L:(L[...,2]>24)&(L[...,0]>38),'rose':lambda L:(L[...,1]>9)&(L[...,0]>38),'vif':lambda L:(np.hypot(L[...,1],L[...,2])>12)&(L[...,0]>32)|(L[...,0]>62),'noir':lambda L:L[...,0]<33,'front':lambda L:(L[...,0]>47)&(L[...,2]>16),'front clair':lambda L:(L[...,0]>62)&(L[...,2]>10)}
def dessin(P,L=None):
    q=np.zeros((H,W),np.uint8); z=lambda p: np.int32(np.round((np.array(p,float)+0)*16))
    if isinstance(P,dict):
        if 'l' in P:   # un trait : ses points à moins de e/2
            g=np.zeros((H*4,W*4),np.uint8); cv2.polylines(g,[np.int32(np.round((np.array(P['l'],float)+.5)*4))],False,255,max(1,int(round(P['e']*4))),cv2.LINE_8); return cv2.resize(g,(W,H),interpolation=cv2.INTER_AREA)>110
        if 'c' in P: x,y,rx,ry=P['c']; yy,xx=np.mgrid[0:H,0:W]; return ((xx-x)/rx)**2+((yy-y)/ry)**2<=1
        cv2.fillPoly(q,[z(P['p'])],1,cv2.LINE_8,4); q=q>0
        if 'test' in P:
            Ls=np.dstack([cv2.GaussianBlur(L[...,c],(0,0),1.) for c in range(3)]); q&=TESTS[P['test']](Ls); lb,n=ndimage.label(q); 
            if n: s=ndimage.sum(q,lb,range(1,n+1)); q=np.isin(lb,[k+1 for k in range(n) if s[k]>=(6 if P['test'][:5]=='front' else 30)])
            if P['test'] not in ('noir','front','front clair'): q=ndimage.binary_fill_holes(q)   # (entre deux mèches d'une frange noire, le front reste le front)
        return q
    cv2.fillPoly(q,[z(P)],1,cv2.LINE_8,4); return q>0
def couvert(P):
    g=np.zeros((H*4,W*4),np.uint8); z4=lambda p: np.int32(np.round((np.array(p,float)+.5)*4))
    if isinstance(P,dict) and 'l' in P: cv2.polylines(g,[z4(P['l'])],False,255,max(1,int(round(P['e']*4))),cv2.LINE_8)
    elif isinstance(P,dict) and 'c' in P: x,y,rx,ry=P['c']; cv2.ellipse(g,(int(round((x+.5)*4)),int(round((y+.5)*4))),(int(round(rx*4)),int(round(ry*4))),0,0,360,255,-1)
    else: cv2.fillPoly(g,[z4(P['p'] if isinstance(P,dict) else P)],255)
    return cv2.resize(g,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def zones(i,L=None):
    from zones_cheveux import Z
    z=Z.get(i,{}); o={'loin':z.get('loin',22),'voile':z.get('voile',[]),'degrade':z.get('degrade',[]),'anneau':z.get('anneau',False),'lisse':z.get('lisse',[]),'bord':z.get('bord',2)}
    if L is None: L=lab(plein(charge(i)[0]))
    for k in ('net','non','oui','doute','sourcil'):
        q=np.zeros((H,W),bool); c=np.zeros((H,W),bool)
        for P in z.get(k,[]):
            d=dessin(P,L); q|=d; c|=er(d,1) if isinstance(P,dict) and 'test' in P else d
        o[k]=q; o[k+'_coeur']=c
    o['franc']=o['net']; c=np.zeros((H,W),np.float32)   # leur bord, franc : combien chaque pixel en est couvert
    for P in z.get('net',[]):
        if isinstance(P,dict) and 'test' in P: g=cv2.resize(np.float32(dessin(P,L)),(W*4,H*4),interpolation=cv2.INTER_LINEAR); g=cv2.GaussianBlur(g,(0,0),3.2); d=cv2.resize(np.float32(g>.5),(W,H),interpolation=cv2.INTER_AREA)
        else: d=couvert(P)
        c=np.maximum(c,d)
    o['couvert']=c; c=np.zeros((H,W),np.float32)
    for P in z.get('sourcil',[]): c=np.maximum(c,cv2.GaussianBlur(couvert(P),(0,0),.7))
    o['couvert_sourcil']=c
    for k in ('net','sourcil'): o['non']|=o[k]; o['non_coeur']|=o[k+'_coeur']
    return o
def lab2(f,t,ext,X,m,Iq): return local(Iq,(t==1)&~ext&~di(X['franc'],2)&(m[...,1]>128),9)[0]
def matte(i,avant=None):
    f,m=charge(i,avant); X=zones(i); t,L,ext,ix,c=trimap(i,f,m,X); eps=1e-6 if c>40 else 1e-5 if c>26 else 6e-5
    ys,xs=np.nonzero(t>0); y0,y1,x0,x1=max(0,ys.min()-6),min(H,ys.max()+7),max(0,xs.min()-6),min(W,xs.max()+7)
    I=plein(f); I=I if c>40 else cv2.GaussianBlur(I,(0,0),.7 if c>26 else 1.1); I=I[y0:y1,x0:x1].astype(np.float64)/255
    al=estimate_alpha_cf(I,t[y0:y1,x0:x1].astype(np.float64),laplacian_kwargs={'epsilon':eps},preconditioner=lambda A: ichol(A,discard_threshold=1e-3))
    o=np.zeros((H,W)); o[y0:y1,x0:x1]=al; o=np.clip((o-.03)/.94,0,1)
    if c>26:   # là où un pixel a déjà presque la couleur de la peau (ou de l'habit) d'à côté, il n'a pas tant de cheveux que ça
        Iq=np.float32(cv2.GaussianBlur(plein(f),(0,0),.7)); inc=(t>0)&(t<1); mF,wF=local(Iq,(t==1)&~ext,5); sk=(t==0)&~ext&~X['non_coeur']&(m[...,2]<60); mS,wS=local(Iq,sk,5)
        bon0=inc&(wF>.01)&(wS>.01); d0=mF-mS; n20=(d0*d0).sum(2); p00=((Iq-mS)*d0).sum(2)/np.maximum(n20,1)
        if c>40:   # (au fond d'une fente, la peau la plus proche est loin)
            m2,w2=local(Iq,sk&(m[...,0]>128),18); k=np.clip(wS/.02,0,1)[...,None]; mS=np.where((w2>.0015)[...,None],mS*k+m2*(1-k),mS); wS=np.where(w2>.0015,np.maximum(wS,.02),wS); m2,w2=local(Iq,(t==1)&~ext,18); k=np.clip(wF/.02,0,1)[...,None]; mF=np.where((w2>.0015)[...,None],mF*k+m2*(1-k),mF); wF=np.where(w2>.0015,np.maximum(wF,.02),wF)
        d=mF-mS; n2=(d*d).sum(2); p=((Iq-mS)*d).sum(2)/np.maximum(n2,1); p=np.float32(np.clip(p,-.2,1.2)); fr=n2/(n2+110.**2); p=p*fr+cv2.GaussianBlur(p,(0,0),1.1)*(1-fr); sur=cv2.GaussianBlur(np.float32(n2/(n2+45.**2)),(0,0),1.); bon=inc&(wF>.01)&(wS>.01); o=np.where(bon,o*(1-sur)+np.minimum(o,np.clip(p+.13,0,1))*sur,o)
        # presque la couleur des cheveux d'à côté, là où tout les oppose (noir contre une joue claire) : c'en est
        p0=p00; up=np.clip((p0-.76)/.14,0,1)*np.clip((n20-85.**2)/(40.**2),0,1)*bon0; o=o+(np.maximum(o,np.clip(p0,0,1))-o)*up
        md=cv2.medianBlur(np.uint8(np.round(np.clip(o,0,1)*255)),3)/255.; o=np.where(inc,md,o)
    for v in X['degrade']:   # une tempe rasée en dégradé : entre la couleur des cheveux et celle de la peau
        q=cv2.GaussianBlur(np.float32(dessin(v['p'])),(0,0),1.5); Iq=cv2.GaussianBlur(np.float32(f[...,:3]),(0,0),2.2)
        a,b=[np.median(np.float32(f[...,:3])[y0_:y1_,x0_:x1_].reshape(-1,3),0) for x0_,y0_,x1_,y1_ in (v['h'],v['s'])]; e=a-b; p=np.clip(((Iq-b)@e)/float(e@e),0,1); o=o*(1-q)+cv2.GaussianBlur(np.float32(p),(0,0),1.2)*q
    # noir sur noir (une tresse et son ombre), rien ne dit où passe le bord : on l'adoucit
    if X['non'].any():
        G=cv2.GaussianBlur(np.float32(L[...,0]),(0,0),1.); gx=cv2.Sobel(G,cv2.CV_32F,1,0)/8; gy=cv2.Sobel(G,cv2.CV_32F,0,1)/8; plat=np.exp(-((np.hypot(gx,gy))/1.6)**2)*np.float32(di(X['non']&~X['franc'],5)&~di(X['franc'],3)); plat=cv2.GaussianBlur(plat,(0,0),1.); o=o*(1-plat)+cv2.GaussianBlur(np.float32(o),(0,0),1.3)*plat
    z=m[...,2]; bz=((z>=60)&(z<110)&~di(X['sourcil'],14))|X['sourcil']; s=cv2.GaussianBlur(np.float32(di(bz,1)),(0,0),.8); o=o*(1-np.clip(s*1.15,0,1))
    if X['franc'].any():   # autour d'une branche, d'une perle… posée dans les cheveux : des cheveux jusqu'à son bord
        plein_=f[...,3]>=128; tout=((m[...,1]>128)|X['franc']|X['oui'])&~(X['non']&~X['franc'])&plein_; tout=er(tout[ix[0],ix[1]],3); pres=di(X['franc'],6)&tout
        # là où l'objet et les cheveux ont des couleurs bien différentes, c'est la couleur du pixel qui dit combien il en est couvert
        Iq=np.float32(plein(f)); dn=X['couvert']; coeur=(dn>.97)&er(dn>.97,1); coeur=coeur if coeur.sum()>40 else dn>.9; mN,wN=local(Iq,coeur,3); mH,wH=local(Iq,(t==1)&~ext&~di(X['franc'],2)&(m[...,1]>128),5)
        d=mN-mH; n2=(d*d).sum(2); p=np.clip(((Iq-mH)*d).sum(2)/np.maximum(n2,1),0,1); s=n2/(n2+(28. if X['anneau'] else 70.)**2)*(wN>.004)*(wH>.004); bord=di(X['franc'],X['bord'])&~er(X['franc'],2); g0=dn.copy(); dn=np.where(bord,dn*(1-s)+p*s,dn); dn=np.where((g0>.8)&~((p<.88)&bord&(X['anneau']=='bande')),np.maximum(dn,1),dn) if X['anneau'] else dn; X['couvert']=dn
        o=np.where(pres,1-dn,o)
        o=np.where(X['franc']&~tout,np.minimum(o,1-X['couvert']),o)
        if X['anneau']:   # une boucle à cheval entre l'oreille et les cheveux : autour d'elle, chaque pixel suit sa couleur
            peau=(m[...,0]>128)&~di(X['franc'],2)&(f[...,3]>200); mP,wP=local(Iq,peau,4); mP=np.where((wP>.01)[...,None],mP,Iq[peau].mean(0)); zo=di(X['franc'],6)&~pres&(f[...,3]>=128); e=np.where((wH>.002)[...,None],mH,lab2(f,t,ext,X,m,Iq))-mP; n3=(e*e).sum(2); h=((Iq-mP)*e).sum(2)/np.maximum(n3,1); h=np.where(X['oui'],1,np.clip((h-.45)/.4,0,1)); h=np.where(X['non']&~X['franc'],0,h); mH2,wH2=local(Iq,(t==1)&~ext&~di(X['franc'],2)&(m[...,1]>128),9); va=np.float32(zo&(dn<.12)&(wH2>.002))
            hb=cv2.GaussianBlur(np.float32(h)*va,(0,0),.6)/np.maximum(cv2.GaussianBlur(va,(0,0),.6),1e-3); hl=cv2.GaussianBlur(np.float32(h)*va,(0,0),2.)/np.maximum(cv2.GaussianBlur(va,(0,0),2.),1e-3); o=np.where(zo,(1-dn)*np.where(va>0,hb,hl),o)
    for P in X['lisse']:   # un bord que la couleur ne tranche pas : on le lisse
        q=cv2.GaussianBlur(np.float32(dessin(P)),(0,0),1.2); o=o*(1-q)+cv2.GaussianBlur(np.float32(o),(0,0),1.5)*q
    for v in X['voile']:   # une tempe dégradée
        q=cv2.GaussianBlur(np.float32(dessin(v['p'])),(0,0),1.6); yy=np.mgrid[0:H,0:W][0]; (ya,yb),(aa,ab)=v['y'],v['a']; g=aa+(ab-aa)*np.clip((yy-ya)/(yb-ya),0,1); o=o*(1-q)+g*q
    return f,m,t,o
def teindre(f,al,L0,ab,k=.8,F=None):
    """un essai rapide : la couleur des cheveux d'à côté ramenée à L0 ; I + α (T(F) − F)"""
    I=np.float32(plein(f)); sur=np.float32((al>.97)&(f[...,3]>200)); Ls=lab(I); mu=[Ls[...,c][sur>0].mean() for c in range(3)]
    w=cv2.GaussianBlur(sur,(0,0),3)+1e-3*cv2.GaussianBlur(sur,(0,0),14)+1e-7; F=np.dstack([(cv2.GaussianBlur(I[...,c]*sur,(0,0),3)+1e-3*cv2.GaussianBlur(I[...,c]*sur,(0,0),14))/w for c in range(3)]); F=np.where((al>.97)[...,None],I,F)
    LF=lab(F); T=np.dstack([np.clip(L0+(LF[...,0]-mu[0])*k,3,97),np.full(al.shape,ab[0]),np.full(al.shape,ab[1])]).astype(np.float32); T=cv2.cvtColor(T,cv2.COLOR_LAB2RGB)*255
    return np.uint8(np.clip(I+al[...,None]*(T-F),0,255))
def sur_fond(rgb,a,c=(111,169,138)): q=a[...,None]/255.; return np.uint8(rgb*q+np.array(c)*(1-q))
def planche(i,f,m,t,al,nom=None):
    h=(m[...,1]>90)|(al>.05); ys,xs=np.nonzero(h&(f[...,3]>0)); b=(slice(max(0,ys.min()-10),min(H,ys.max()+14)),slice(max(0,xs.min()-10),min(W,xs.max()+10)))
    clair=lab(plein(f))[...,0][(al>.9)&(f[...,3]>200)].mean()>45
    d=teindre(f,al,16 if clair else 86,(2,3) if clair else (0,5))
    v=[sur_fond(f[...,:3],f[...,3]),np.uint8(np.dstack([t*255]*3)),np.uint8(np.dstack([al*255]*3)),sur_fond(d,f[...,3])]
    q=[p[b] for p in v]; h0=q[0].shape[0]; w0=q[0].shape[1]; z=min(940/w0,900/h0)
    q=[cv2.resize(p,(int(w0*z),int(h0*z)),interpolation=cv2.INTER_CUBIC) for p in q]; Image.fromarray(np.vstack([np.hstack(q[:2]),np.hstack(q[2:])])).save(TRAVAIL+f'out/mt_{nom or i}.jpg',quality=90)
if __name__=='__main__':
    import time
    for i in sys.argv[1:]:
        t0=time.time(); f,m,t,al=matte(i); Image.fromarray(np.uint8(np.round(al*255))).save(TRAVAIL+f'matte/{i}.png'); planche(i,f,m,t,al); print(i,round(time.time()-t0,1),'s')
