"""peau_parts.py [ecrire] [id…] : après parts_ecrire.py, la part de PEAU (rouge) de chaque pixel de la tête : montures et sourcils ont de vrais bords, les oreilles, le
cou et le front entre deux mèches ne gardent plus de trous. Le bleu dit la matière du reste (50 : monture ou bijou, 85 : sourcil)."""
from chemins import *
import sys,re,shutil
from montures import *
from peau_corps import demeler
from banc import IDS
ps=open(DEPOT+'src/lib/persos.ts').read(); M={}
for q in re.finditer(r"id: '(\w+)'.*?m: \[([^\]]+)\]",ps): M[q[1]]=[float(x) for x in q[2].split(',')]
def boite(P): q=np.zeros((H,W),np.uint8); cv2.fillPoly(q,[np.int32(np.round(P))],1); return q>0
from releves_peau import PEAU,PAS,RIEN,BIJOU,CHEVEU,SANS_BORD
AJOUTS={}
FORMES={}
TROUS={}
OEIL={'f02':[(231.5,256,28.5,27.5),(371.5,253,28.3,28)]}   # (peau très pâle : le blanc de l'œil ne s'en distingue pas)
AVANT={}
def fl(a,w,s): b=cv2.GaussianBlur(w,(0,0),s); return np.dstack([cv2.GaussianBlur(np.float32(a[...,c]*w),(0,0),s) for c in range(3)])/np.maximum(b,1e-4)[...,None],b
def sourcils(f,m,R,G,B,quel=None):
    """leurs bords : la part de chacun entre la couleur de la peau et la leur"""
    z=(B>=60)&(B<110)&(f[...,3]>200)
    if not z.any(): return R,B
    lb,n=ndimage.label(z,structure=np.ones((3,3))); k=ndimage.sum(z,lb,range(1,n+1)); ce=[ndimage.center_of_mass(lb==q+1)[1] for q in range(n)]; ga=[q+1 for q in range(n) if ce[q]<W/2]; dr=[q+1 for q in range(n) if ce[q]>=W/2]; tient=[max(g,key=lambda q:k[q-1]) for g in (ga,dr) if g]; tient+=[q+1 for q in range(n) if k[q]>{'fi6':20}.get(quel,220)]; mie=z&~np.isin(lb,tient); R=np.where(mie&(G<100),255-G,R); B=np.where(mie,0,B); z&=~mie   # (une miette de sourcil n'en est pas un)
    L=lab(plein(f)); d=ndimage.distance_transform_edt(z); dh=ndimage.distance_transform_edt(~z); pur=np.float32((R>=250)&(G<6)&(dh>3.5)&(f[...,3]>250)); S,w=fl(L,pur,6); coeur=np.float32(z&(d>2.2)); 
    if coeur.sum()<30: coeur=np.float32(z&(d>1.2))
    F,wf=fl(L,coeur,5); v=F-S; n2=(v*v).sum(2); t=((L-S)*v).sum(2)/np.maximum(n2,40); al=np.clip((t-.12)/.62,0,1); geo=np.clip(.5+np.where(z,d-.5,.5-dh)/1.6,0,1); k=np.clip((np.sqrt(n2)-14)/14,0,1); al=al*k+geo*(1-k); al=np.where(d>2.4,1,np.where(dh>3.2,0,al)); al=np.where((w<.004)|(wf<.002),geo,al); al=np.where((G>=6)&(dh>2.3),np.where(z,1,0),al)
    ch=np.hypot(L[...,1],L[...,2]); pr_=z&(d>4)
    if pr_.any() and np.median(ch[pr_])<.62*np.median(ch[(pur>0)&(dh<14)]) and np.median(L[...,0][pr_])>38:
        c2=np.float32(z&(d>4.5)); F2,w2=fl(L,c2,7); v2=F2-S; t2=((L-S)*v2*np.array([.35,1,1])).sum(2)/np.maximum((v2*v2*np.array([.35,1,1])).sum(2),30); t2=cv2.medianBlur(np.float32(t2),3); a2=np.clip((t2-.2)/.5,0,1); ferme=cv2.morphologyEx(np.uint8(a2>.5),cv2.MORPH_CLOSE,EL(4)); lb,n=ndimage.label(ferme); k=ndimage.sum(ferme,lb,range(1,n+1)) if n else []; corps=np.isin(lb,[q+1 for q in range(n) if k[q]>150]); di_=ndimage.distance_transform_edt(corps); al=np.where((w2>.002)&(w>.002),np.where(di_>2.5,1,np.where(di(corps,2),a2,0)),al)
    zone=di(z,3)&((G<6)|z)&((B==0)|z)&~((R<6)&~z)&~di(G>=100,2);   # (contre une mèche, le sourcil va jusqu'à elle : entre les deux, il n'y a pas de peau)
    lb,n=ndimage.label((al>.25)&zone,structure=np.ones((3,3))); s=ndimage.sum(np.ones(lb.shape),lb,range(1,n+1)) if n else []; mie=np.isin(lb,[q+1 for q in range(n) if s[q]<60]); al=np.where(mie,0,al)
    r=np.round(255*(1-al)/8)*8; R=np.where(zone,np.where(al<.03,255,np.where(al>.97,0,np.clip(r,8,247))),R); B=np.where(zone,np.where(al>=.03,85,0),B)
    # son bord, là où le masque y voyait un reste de mèche : une part de sourcil, pas de cheveux (teints, il en restait un filet rose)
    co=np.clip((t-.12)/.62,0,1); rim=di((B==85)&(R<130),1)&~((B==85)&(R<130))&(G>0)&(G<250)&(co>.12)&(np.sqrt(n2)>18); contre=di(G>=200,3); G[rim]=0; R=np.where(rim,np.where(contre,0,np.clip(np.round(255*(1-co)/8)*8,0,247)),R); B=np.where(rim,85,B); return R,B
def bijoux(f,R,G,B):
    """le bord d'un bonnet, d'une boucle d'oreille contre la peau : un pixel de chaque côté est un mélange"""
    z=(B==50)&(R<6)&(f[...,3]>200); p=(R>=250)&(G<6)&(f[...,3]>200); r=z&di(p,2)&(G<6); q=p&di(z,2); R=np.where(r,64,R); R=np.where(q,208,R); return R,np.where(q,50,B)
def fait(i):
    f=np.array(Image.open(A+f'{i}.webp').convert('RGBA')); m=base(i); av=np.array(Image.open(SOURCES+f'masques/{i}-m.webp').convert('RGBA')); R,G,B=[m[...,c].astype(int).copy() for c in range(3)]; op=f[...,3]>=8; yy,xx=np.mgrid[0:H,0:W]; L=lab(plein(f)); e=V[i]; dx=(e[2]-e[0])*W; ye=(e[1]+e[3])/2*H; oeil=(np.hypot(xx-e[0]*W,yy-e[1]*H)<dx*.36)|(np.hypot(xx-e[2]*W,yy-e[3]*H)<dx*.36)
    # l'œil : jamais touché par une retouche de tempe
    q=oeil&(av[...,0]<100)&(av[...,1]<100)&(G<100); R[q]=av[...,0][q]; B[q]=av[...,2][q]
    # au-dessus du menton, tout ce qui a la couleur de la peau d'à côté, ombre comprise, en est (le tour d'un œil derrière un verre, le creux d'une oreille)
    if i in M and i!='gf6':
        t0,h0=M[i][0]*H,M[i][1]*H; chin=t0+h0*.97; pur=np.float32((R>=250)&(f[...,3]>250)); S,w=fl(L,pur,9); X=L/np.maximum(L[...,:1],8)-S/np.maximum(S[...,:1],8); ax=np.hypot(X[...,1],X[...,2]); coeur=(np.hypot(xx-e[0]*W,yy-e[1]*H)<dx*.25)|(np.hypot(xx-e[2]*W,yy-e[3]*H)<dx*.25)
        z=(R<120)&(G<120)&(B==0)&op&(yy<chin-3)&~coeur&(w>.004)&(ax<.14)&(L[...,0]>S[...,0]*.40)&(L[...,0]<S[...,0]+12)&(np.hypot(L[...,1],L[...,2])>np.hypot(S[...,1],S[...,2])*.55); z=cv2.morphologyEx(np.uint8(z),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))>0; z&=(R<120)&(G<120)&(B==0)&~coeur&(yy<chin-3); lb,n=ndimage.label(z); k=ndimage.sum(z,lb,range(1,n+1)) if n else []; z&=~np.isin(lb,[q+1 for q in range(n) if k[q]<5]) if n else False
        R=np.where(z,255-G,R)
        # le cou : ce que l'ancien masque donnait à l'habit et qui a la couleur de la peau, pas celle du tissu
        hab=(B>=10)&(B<46)&op; cou=pur*((yy>chin-10)&(yy<chin+75)); 
        if cou.sum()>60:
            S2,w2=fl(L,np.float32(cou),16); lo=np.float32(hab&(ndimage.distance_transform_edt(cou<.5)>14)&(yy<chin+130)); C2,wc=fl(L,lo,22); X=lambda P: P[...,1:]/np.maximum(P[...,:1],7); ds=np.linalg.norm(X(L)-X(S2),axis=2); dt=np.linalg.norm(X(L)-X(C2),axis=2); sep=np.linalg.norm(X(S2)-X(C2),axis=2); z=hab&(yy>chin-12)&(yy<chin+62)&(w2>.002)&(wc>.0005)&(sep>.22)&(ds<dt*.55)&(ds<.30)&(L[...,0]>4)&(G<100); z|=(di(z,1)&hab&(L[...,0]<9)&(ds<dt)); z=cv2.morphologyEx(np.uint8(z),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))>0; z=cv2.morphologyEx(np.uint8(z),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0; z&=hab; lb,n=ndimage.label(z|(cou>0)); ok=np.unique(lb[cou>0]); z&=np.isin(lb,ok[ok>0]); z&=ndimage.distance_transform_edt(cou<.5)<{'h02':28,'gi4':34,'gm5':20}.get(i,8); R=np.where(z,255-G,R); B=np.where(z,0,B)
    pu=(R>=250)&(f[...,3]>250)&(yy>330); hab=(B>=10)&(B<46)&op&(yy>330)
    if pu.sum()>60:
        S2,w2=fl(L,np.float32(pu),12); lo=np.float32(hab&(ndimage.distance_transform_edt(~pu)>12)); C2,wc=fl(L,lo,16); X=lambda P: P[...,1:]/np.maximum(P[...,:1],7); ds=np.linalg.norm(X(L)-X(S2),axis=2); dt=np.linalg.norm(X(L)-X(C2),axis=2); sep=np.linalg.norm(X(S2)-X(C2),axis=2); z=hab&(w2>.004)&(wc>.0005)&(sep>.34)&(ds<dt*.45)&(ds<.24)&(L[...,0]>12)&(ndimage.distance_transform_edt(~pu)<13); z=cv2.morphologyEx(np.uint8(z),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0; lb,n=ndimage.label(z|pu); ok=np.unique(lb[pu]); z&=np.isin(lb,ok[ok>0]); lb,n=ndimage.label(z); k=ndimage.sum(z,lb,range(1,n+1)) if n else []; z&=np.isin(lb,[q+1 for q in range(n) if k[q]>=24]); AJOUTS[i]=z; R=np.where(z,255-G,R); B=np.where(z,0,B)
    # ce qui est de la peau (oreille, cou, front entre deux mèches), ou n'en est pas
    for P in PEAU.get(i,[]):
        q=P if callable(P) else None; z=boite(P[0]) if not callable(P) else P(f,L,R,G,B); t=P[1] if not callable(P) and len(P)>1 else {}
        if 'L' in t: z&=(L[...,0]>=t['L'][0])&(L[...,0]<=t['L'][1])
        if 'teinte' in t: h=np.degrees(np.arctan2(L[...,2],L[...,1])); z&=(h>=t['teinte'][0])&(h<=t['teinte'][1])
        if 'vif' in t: z&=np.hypot(L[...,1],L[...,2])>=t['vif']
        if not t.get('cheveux'): z&=G<100
        else: G[z]=0
        z&=op&~((B>=60)&(B<110))&~oeil if not t.get('tout') else op
        R[z]=255-G[z]; B[z]=np.where(B[z]==50,50,0) if not t.get('tout') else 0
    if i in M and i not in SANS_BORD:   # le contour : un filet clair au bord d'une oreille ou d'une joue est encore de la peau
        chin=(M[i][0]+M[i][1]*.97)*H; dv=ndimage.distance_transform_edt(f[...,3]>60); z=(R<120)&(G<120)&(B==0)&op&(dv<7)&(yy<chin+3)&di((R>=250)&(dv>2),7)&~di((B>=10)&(B<50),2)&~oeil; R=np.where(z,255-G,R)
    for P in CHEVEU.get(i,[]): z=boite(P)&op; R[z]=0; G[z]=255; B[z]=0
    for P in RIEN.get(i,[]): z=boite(P[0])&op; R[z]=0; G[z]=0; B[z]=P[1]
    for P in BIJOU.get(i,[]): z=boite(P)&op; R[z]=0; G[z]=0; B[z]=50
    R,B=sourcils(f,m,R,G,B,i)
    if i in LU:
        al=cv2.GaussianBlur(np.float32(monture(i)),(0,0),.75); fort=(al>.5)&(G<150); G[fort]=0; z=(al>.03)&(G<6)   # (le bord du dessin est doux, sa part aussi)
        r=np.clip(np.round(255*(1-al)/8)*8,8,247); R=np.where(z,np.where(al>.97,0,r),R); B=np.where(z,50,B); z=(G<6)&(al<=.03)&(R<100)&(B==0)&di(al>.3,5)&~oeil; R=np.where(z,255,R)
        # l'ancien relevé débordait du tracé : ce qui en reste est de la peau (à l'ombre), ou une mèche si elle est noire et sans couleur
        z=(B==50)&(G>=6)&(G<250)&(al<=.03)&di(al>.3,9)&(di((R>=250)&(G<6),3)|(i in ('gm4','gm1'))); R=np.where(z,255-G,R); B=np.where(z,0,B)
        z=(B==50)&(G<6)&(al<=.03)&(R<130)&di(al>.3,8); ch_=np.hypot(L[...,1],L[...,2]); noir_=z&(ch_<7)&(L[...,0]<30)&di(G>200,6); R=np.where(z,np.where(noir_,0,255),R); G=np.where(noir_,255,G); B=np.where(z,0,B)   # (ce que l'ancien masque appelait monture et n'en est pas)
    if i in M: AVANT[i]=R.copy(); R,_=demeler(f,R,G,B,(M[i][0]+M[i][1]*.97)*H-4,i); B=np.where((B>=10)&(B<50)&(R>=250),0,B)
    FORMES[i]=[]
    # le tour des yeux et les cils : entre la peau et le noir de l'œil, une part (un filet orangé restait autour de l'œil, et des cils en escalier)
    pur=np.float32((R>=250)&(G<6)&(f[...,3]>250)&~oeil); S,w=fl(L,pur,8); w3=cv2.GaussianBlur(pur,(0,0),28); S3=np.dstack([cv2.GaussianBlur(np.float32(L[...,c]*pur),(0,0),28) for c in range(3)])/np.maximum(w3,1e-7)[...,None]; k_=np.clip(w/.02,0,1)[...,None]; S=S*k_+S3*(1-k_); w=np.maximum(w,np.where(w3>1e-4,.01,0)); chr_=np.hypot(L[...,1],L[...,2]);   # (au milieu de l'œil, la peau la plus proche est loin)
    chS=np.hypot(S[...,1],S[...,2]); fr=di((B==50)&(R<200),1); so=(B>=60)&(B<110)
    for cx_,cy_ in ((e[0]*W,e[1]*H),(e[2]*W,e[3]*H)):
        d_=np.hypot(xx-cx_,yy-cy_); pres=d_<dx*.30; noir=pres&((L[...,0]<S[...,0]*.42)|((chr_<chS*.5)&(L[...,0]>S[...,0]*.62))); no=cv2.morphologyEx(np.uint8(noir),cv2.MORPH_OPEN,EL(3)); lb,n=ndimage.label(no); c=lb[int(round(cy_)),int(round(cx_))]
        if not c: k=ndimage.sum(no,lb,range(1,n+1)) if n else []; c=int(np.argmax(k))+1 if n else 0
        if not c: continue
        # l'iris, plus le blanc qui le borde ; un œil est une forme pleine et ronde
        E=ndimage.binary_fill_holes(lb==c); bl=cv2.morphologyEx(np.uint8(pres&(chr_<np.maximum(chS*.62,9))&(L[...,0]>np.maximum(S[...,0]*.72,42))),cv2.MORPH_OPEN,np.ones((2,2),np.uint8)); lb,n=ndimage.label(bl); ok=np.unique(lb[di(E,3)&(lb>0)]); k=ndimage.sum(bl,lb,range(1,n+1)) if n else []; bl=np.isin(lb,[q for q in ok if k[q-1]>25]); bl|=cv2.morphologyEx(np.uint8((av[...,0]<100)&(av[...,1]<100)&(av[...,2]!=50)&(d_<dx*.2)&~fr&~so),cv2.MORPH_OPEN,EL(3))>0; P_=np.argwhere(E|bl)[:,::-1].astype(np.int32); g_=np.zeros((H,W),np.uint8); cv2.fillConvexPoly(g_,cv2.convexHull(P_),1); E=g_>0
        # puis jusqu'au trait sombre qui le cerne : entre le blanc et lui, un pixel beige n'est pas de la peau
        LS=np.float32(L[...,0]/np.maximum(S[...,0],8)); my,mx=[float(v) for v in ndimage.center_of_mass(E)]; th=np.radians(np.arange(360.)); rs=np.arange(0,dx*.42,.25,dtype=np.float32); X_=np.float32(mx+np.cos(th)[:,None]*rs[None]); Y_=np.float32(my+np.sin(th)[:,None]*rs[None]); PE=cv2.remap(np.float32(E),X_,Y_,cv2.INTER_LINEAR)>.5; PL=cv2.remap(LS,X_,Y_,cv2.INTER_LINEAR); bord_=np.array([rs[np.where(q)[0][-1]] if q.any() else 0 for q in PE]); rm=bord_.copy()
        for u in range(360):
            q=np.where((rs>=bord_[u]-1)&(rs<=bord_[u]+4.5))[0]
            if len(q): v=PL[u,q]; k=int(v.argmin()); rm[u]=rs[q[k]] if v[k]<.88 else bord_[u]
        rm=ndimage.gaussian_filter1d(ndimage.median_filter(rm,31,mode='wrap'),3,mode='wrap'); an_=np.degrees(np.arctan2(yy-my,xx-mx))%360; E=np.hypot(xx-mx,yy-my)<np.interp(an_,np.arange(361),np.append(rm,rm[0]))+.2; 
        if i in OEIL: ex_,ey_,ax_,ay_=OEIL[i][0 if cx_<W/2 else 1]; E=np.hypot((xx-ex_)/ax_,(yy-ey_)/ay_)<1
        R=np.where(E&~fr&(G<6)&(B!=50),0,R)
        z=(d_<dx*.42)&~E&~fr&~so&(G<6)&op&(w>.003)&(B!=50)&((B<60)|(B>=110)); p_=np.clip((L[...,0]/np.maximum(S[...,0],8)-.32)/.38,0,1); p_=np.where(p_>.97,1,p_); r=np.where(p_>=1,255,np.clip(np.round(p_*255/8)*8,0,247)); mont=z&(r<255)&(ndimage.distance_transform_edt(~((B==50)&(R<200)))<ndimage.distance_transform_edt(~E))&(ndimage.distance_transform_edt(~((B==50)&(R<200)))<4); R=np.where(z,r,R); B=np.where(z,np.where(mont,50,0),B); FORMES[i].append(E)
    # le bord d'une monture, d'un sourcil : jamais « tout l'un ou tout l'autre » (l'appli lit la part dans la couleur du pixel)
    if i not in LU: R,B=bijoux(f,R,G,B)
    z=(B>=60)&(B<110)&(R<6)&(G<6); R=np.where(z&di((R>=250)&(G<6),1),16,R)
    # des cheveux pour une part, et rien pour le reste : le reste est ce qu'il y a de plus près
    mi=(G>=6)&(G<250)&(R+G<236)&(B==0)&op; dS=ndimage.distance_transform_edt(~((R>=250)&(G<6))); dO=ndimage.distance_transform_edt(~((R<6)&(G<6)&op)); z=mi&(dS<=dO+1)&(dS<26); R=np.where(z,255-G,R)
    # plus un seul trou d'un pixel (ni peau, ni cheveux, ni rien) : il prend la matière de ses voisins
    E_=np.zeros((H,W),bool)
    for q in FORMES[i]: E_|=di(q,1)
    tr=(R<6)&(G<6)&(B==0)&op&~E_; lb,n=ndimage.label(tr,structure=np.ones((3,3))); k=ndimage.sum(tr,lb,range(1,n+1)) if n else []; tr=np.isin(lb,[q+1 for q in range(n) if k[q]<40]); TROUS[i]=int(tr.sum())
    for _ in range(8):
        if not tr.any(): break
        ys,xs=np.nonzero(tr&di(~tr&op,1)); fini=[]
        for y,x in zip(ys,xs):
            v=(slice(max(0,y-1),y+2),slice(max(0,x-1),x+2)); g=~tr[v]&op[v]
            if g.sum()<2: continue
            b_=B[v][g]; r_=np.sort(R[v][g]); g_=np.sort(G[v][g]); c=85 if (b_==85).sum()>1 else 50 if (b_==50).sum()>1 else int(np.bincount(b_).argmax()); fini.append((y,x,int(r_[len(r_)//2]),int(g_[len(g_)//2]),c))
        if not fini: break
        for y,x,r1,g1,b1 in fini: R[y,x]=r1; G[y,x]=g1; B[y,x]=0 if r1>=250 or g1>=250 else b1; tr[y,x]=False
    o=np.dstack([R,G,B,np.full((H,W),255)]); o=np.clip(o,0,255).astype(np.uint8); o[~op,:3]=0; return o,f,m
def vue(ids,nom='mp',cols=4,lig=4,w=470):
    T=[]
    for i in ids:
        o,f,_=fait(i); e=V[i]; cx=(e[0]+e[2])/2*W; ye=(e[1]+e[3])/2*H; x0,x1=int(max(0,cx-215)),int(min(W,cx+215)); y0,y1=int(max(0,ye-175)),int(ye+190); b=sur_fond(f[...,:3],f[...,3]).astype(float)*.62+40; r,g,z=[o[...,c]/255. for c in range(3)]; c=b.copy(); c=c*(1-.45*r[...,None])+np.array([60,230,90])*.45*r[...,None]; c=c*(1-.45*g[...,None])+np.array([255,40,200])*.45*g[...,None]; s=((o[...,2]>=60)&(o[...,2]<110)); c[s]=c[s]*.45+np.array([255,230,0])*.55*(1-r[s])[:,None]+c[s]*.55*r[s][:,None]; s=o[...,2]==50; c[s]=c[s]*.45+np.array([0,220,255])*.55*(1-r[s])[:,None]+c[s]*.55*r[s][:,None]; q=np.uint8(np.clip(c,0,255))[y0:y1,x0:x1]; t=Image.fromarray(q); t=t.resize((w,int(t.height*w/t.width)),Image.LANCZOS); ImageDraw.Draw(t).text((3,3),i,fill='white',stroke_width=2,stroke_fill='black'); T.append(t)
    h=max(t.height for t in T); n=cols*lig
    for p in range(0,len(T),n):
        N=Image.new('RGB',(cols*(w+4),lig*(h+4))); [N.paste(t,((k%cols)*(w+4),(k//cols)*(h+4))) for k,t in enumerate(T[p:p+n])]; N.save(TRAVAIL+f'out/{nom}{p//n}.jpg',quality=90)
    print(len(T),-(-len(T)//n))
from PIL import ImageDraw
if __name__=='__main__':
    ids=[a for a in sys.argv[1:] if a in V] or [i for i in IDS if i in V]
    if 'ecrire' in sys.argv:
        k=0
        for i in ids: o,f,_=fait(i); Image.fromarray(o).save(A+f'{i}-m.webp','WEBP',lossless=True,quality=100,method=6,exact=True); k+=os.path.getsize(A+f'{i}-m.webp')
        print(len(ids),'masques',k//1024,'Ko')
    if 'vue' in sys.argv: vue(ids)
