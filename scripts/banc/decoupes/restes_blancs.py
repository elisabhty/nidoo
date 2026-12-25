"""restes_blancs.py [voir|ecrire] [id…] : un bout du fond blanc d'origine resté collé à une chaussure blanche (blanc sur blanc), au pied d'un bébé, à un gilet
beige. En suivant le contour vers le dedans, le reste est plus clair et plus terne que ce qu'il borde : on coupe là, et la planche en calques avec."""
from chemins import *
import sys
from bords_calques import *
from PIL import ImageDraw
# où chercher, en plus des chaussures : (boîte, chute minimale, largeur maximale)
AUTRES={'f16':[((410,600,432,684),9,12)],'fa1':[((444,228,462,272),9,8)],'f13':[((180,346,196,372),8,7)]}
# à la main (la clarté étirée, à la loupe) : le vrai bord ; tout ce qui est du côté dit part
TRACES={'fa4':[('g',[(229.6,832.4),(229,836),(228.2,840),(227.2,844.5),(226.2,849),(225.5,853),(225.1,857),(225.1,861),(225.6,864.4),(227.2,867),(230,869),(234.5,870.8)])],
 'ga3':[('g',[(310.1,810.6),(309.9,820),(309.8,830),(309.4,836),(308.6,841),(308.1,847),(307.9,853),(308.2,858),(309.2,861),(311.6,863.3),(315,865.2)])],
 'gf5':[('g',[(311.3,823),(311.1,832),(311,840),(310.7,848),(310.7,855),(311.2,860),(312.5,863.6),(315,866)]),('d',[(298.4,826),(298.9,834),(299.1,842),(298.9,850),(298.3,856),(296.6,860.4),(293,862.8)])],
 'h03':[('g',[(307.9,821),(307.6,832),(307,841),(306.6,849),(306.6,856),(307.4,860),(309.6,862.8),(313,864.6)]),('d',[(292.9,814),(293.7,822),(294.1,830),(294.2,838),(294.2,846),(294,853),(293.2,858),(291.4,861.4),(288,863)])],
 'h18':[('d',[(290.4,824),(291.1,832),(291.5,838),(291.8,844),(291.9,850),(291.7,855),(290.9,859.6),(289.2,862.8),(286,865)])],
 'gf4':[('g',[(213.4,726.6),(213.6,731),(214,737),(215.4,750),(217.2,765),(219.2,780),(221.4,795),(223,804),(223.2,808)]),('d',[(386.4,725.6),(386.2,731),(385.6,737),(384.2,750),(382,765),(379.8,780),(378,795),(377,804),(377.2,808)])],
 'fi2':[('g',[(307.8,799),(306.8,805),(306.3,811),(306.1,817),(305.9,823),(305.7,830)])],
 'fi6':[('g',[(307.3,788),(308,794),(308.9,799),(309.5,803),(309,806),(308.2,809.6),(306.6,813),(305,816.4),(304.2,820)])],
 'f18':[('g',[(234,803.5),(231.5,807),(229.8,810),(228.8,814),(228,819),(226.6,823),(224.6,828),(222.6,833)])],
 'h05':[('g',[(222.4,802.6),(220,805),(217.8,807.6),(216.4,811),(215.4,816),(213.8,821)])],
 'f01':[('g',[(220.4,802.4),(219.2,805),(217.6,808.4),(215.9,811.6),(214.4,815),(212.6,819),(210,824)])],
 'f06':[('g',[(201,803),(199.2,805.6),(197.6,808.6),(196.2,812),(194.4,816),(192,820)])],
 'h16':[('g',[(311.2,806),(310.4,812),(309.7,818),(309.2,823),(309,829),(308.8,836),(308.2,842),(307.4,848),(307,854),(307,859),(307.7,862.6),(309.8,865),(313,866.7)])]}
PAS={'gi7','fi7','f19','h19'}   # (dessinés plus gros : leur bord est déjà franc)
# un morceau que l'ancien détourage avait mangé : (le contour à rendre, la zone du masque)
COMBLER={'f09':([(372,743),(383.8,743),(383.6,752),(383.3,760),(382.9,768),(382.5,776),(372,776)],20)}
def comble(i,f):
    """(l'image sans la morsure, où c'est neuf) : la matière d'à côté, en miroir du bord"""
    P,_=COMBLER[i]; g=np.zeros((H*8,W*8),np.uint8); cv2.fillPoly(g,[np.int32(np.round((np.array(P)+.5)*8))],255); al=cv2.resize(g,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255; a=np.float32(f[...,3])/255; n=(al>a+.02)&(a<.985); plein=(a>.985)&(cv2.distanceTransform(np.uint8(a>.985),cv2.DIST_L2,5)>2.2); d,ix=ndimage.distance_transform_edt(~plein,return_indices=True); yy,xx=np.mgrid[0:H,0:W]; my=np.clip(2*ix[0]-yy,0,H-1); mx=np.clip(2*ix[1]-xx,0,W-1); q=np.where(plein[my,mx][...,None],f[my,mx,:3],f[ix[0],ix[1],:3]); q=np.dstack([cv2.GaussianBlur(np.float32(q[...,t]),(0,0),.7) for t in range(3)]); o=f.copy(); z=n|((a<.985)&(al>.5)); o[...,:3]=np.where(z[...,None],np.uint8(np.round(q)),f[...,:3]); o[...,3]=np.uint8(np.round(np.maximum(a,al*(al>0))*255)); return o,(al>.5)&(a<.6)
def blanc(f):
    L=lab(np.float32(f[...,:3])); return cv2.GaussianBlur(np.float32(L[...,0]-.8*np.maximum(np.hypot(L[...,1],L[...,2])-6,0)),(0,0),.6)
def chemin(U,lam=1.15):
    """U[s,k] : ce qu'on gagne à couper à k (k=0 : rien) ; le meilleur chemin le long du contour, sans à-coup"""
    n,K=U.shape; c=np.zeros((n,K)); v=np.zeros((n,K),int); c[0]=np.where(np.arange(K)==0,0,-1e6); D=lam*np.abs(np.arange(K)[:,None]-np.arange(K)[None,:])
    for s_ in range(1,n): t=c[s_-1][:,None]-D; v[s_]=t.argmax(0); c[s_]=t.max(0)+U[s_]
    r=np.zeros(n,int); r[-1]=0
    for s_ in range(n-1,0,-1): r[s_-1]=v[s_,r[s_]]
    return r
def coupe(i,f,m):
    """(combien garder de chaque pixel, les morceaux de contour repris)"""
    a=f[...,3]; B=blanc(f); pl=np.uint8(a>127); ys,_=np.nonzero(pl[760:]); y1=760+ys.max() if len(ys) else 870
    zb=[]
    if i not in PAS:
        ha=(m[...,2]>=34)&(m[...,2]<46)&(a>127); Z=np.zeros((H,W),bool)
        if ha.sum()>800: yy_=np.nonzero(ha)[0]; Z[max(700,int(np.percentile(yy_,1))-8):y1-4]=True; zb.append((Z,4.,11,89.))
    # entre les deux pieds, au bas d'une chaussure de couleur : un coin de fond blanc dans le creux
    ha=(m[...,2]>=34)&(m[...,2]<46)&(a>200); 
    if ha.sum()>800 and i not in PAS:
        Lc=lab(np.float32(f[...,:3])); bas_=(a[835:866]>128).sum(0); xs_=np.nonzero(ha.any(0))[0]; mi=int((xs_.min()+xs_.max())//2); vide=[x for x in range(mi-40,mi+41) if bas_[x]<3]
        if vide and np.median(Lc[...,0][ha])<78: g0=int(np.mean(vide)); Z=np.zeros((H,W),bool); Z[y1-32:y1-1,g0-34:g0+34]=True; zb.append((Z,4.5,4,0.))
    for b,s_,l in AUTRES.get(i,[]): Z=np.zeros((H,W),bool); Z[b[1]:b[3],b[0]:b[2]]=True; zb.append((Z,s_*.6,l,0.))
    if not zb: return None,[]
    C,_=cv2.findContours(pl,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); garde_=np.ones((H,W),np.float32); R=[]; bi=lambda x,y: (np.clip(y.round().astype(int),0,H-1),np.clip(x.round().astype(int),0,W-1))
    for c in C:
        P=c[:,0].astype(np.float32); n=len(P)
        if n<60: continue
        lisse=lambda s_: np.stack([ndimage.gaussian_filter1d(P[:,k],s_,mode='wrap') for k in (0,1)],1)
        S=lisse(1.6); S5=lisse(5.); T=np.roll(S5,-3,0)-np.roll(S5,3,0); T/=np.maximum(np.linalg.norm(T,axis=1),1e-3)[:,None]; N=np.stack([-T[:,1],T[:,0]],1); t=S5+N*5; N=N if pl[bi(t[:,0],t[:,1])].mean()>.5 else -N
        for Z,seuil,lm,mini in zb:
            dans=Z[bi(P[:,0],P[:,1])]
            if dans.sum()<12 or dans.all(): continue
            r0=int(np.argmin(np.convolve(np.r_[dans,dans,dans].astype(float),np.ones(9),'same')[n:2*n])); o_=np.r_[np.arange(r0,n),np.arange(0,r0)]; S_,N_,da=S[o_],N[o_],dans[o_]
            K=lm+5; k=np.arange(K)+.5; X=np.float32(S_[:,0:1]+N_[:,0:1]*k); Y=np.float32(S_[:,1:2]+N_[:,1:2]*k); V=cv2.remap(B,X,Y,cv2.INTER_LINEAR); V=ndimage.uniform_filter1d(V,3,axis=0); Ad=cv2.remap(np.float32(a),X,Y,cv2.INTER_LINEAR)>190
            U=np.zeros((n,lm+1)); 
            for j_ in range(1,lm+1):
                d0=0 if j_<3 else 1; de=V[:,max(d0,j_-4):j_].mean(1); ap=V[:,j_:j_+3].mean(1); w=np.clip((de-mini)/5,0,1) if mini else 1.; U[:,j_]=np.clip(de-ap,-6,13)*w-seuil
                U[:,j_]=np.where(Ad[:,j_+1],U[:,j_],-20)
            U[~da,1:]=-50; e=chemin(U).astype(float); lb,z=ndimage.label(ndimage.binary_dilation(e>0,iterations=2)); ob=ndimage.find_objects(lb); g_=0
            for q in range(z):
                sl=ob[q][0]; gain=U[np.arange(sl.start,sl.stop),e[sl].astype(int)].sum(); larg=e[sl].max()
                if gain<34 or larg<1.5 or (mini and larg>=9) or (lm==4 and larg>=4): e[sl]=0
            if not (e>0).any(): continue
            w=ndimage.binary_dilation(e>0,iterations=5); D=S_+N_*e[:,None]; Dl=np.stack([ndimage.gaussian_filter1d(ndimage.median_filter(D[:,k_],7,mode='nearest'),2.6,mode='nearest') for k_ in (0,1)],1); u=np.clip(ndimage.gaussian_filter1d(np.float32(w),2.)*1.4-.2,0,1)[:,None]; D=S_*(1-u)+Dl*u
            g=np.zeros((H*4,W*4),np.uint8); O_=S_-N_*3.
            for j_ in np.nonzero(w)[0]:
                j2=min(n-1,j_+1); cv2.fillConvexPoly(g,cv2.convexHull(np.int32(np.round((np.array([O_[j_],D[j_],D[j2],O_[j2]])+.5)*4)))[:,0],255)
            part=cv2.resize(g,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255; garde_=np.minimum(garde_,1-part); lb,z=ndimage.label(e>0); R+=[(int(S_[s_[0]][:,0].mean()),int(S_[s_[0]][:,1].mean()),s_[0].stop-s_[0].start,int(e[s_[0]].max())) for s_ in ndimage.find_objects(lb)]
    from cols_habits import courbe
    for cote,L_ in TRACES.get(i,[]):
        Q=courbe(L_); dx=(14 if i=='fa4' else 6)*(-1 if cote=='g' else 1);   # (pas plus : l'autre chaussure est à dix pixels)
        g=np.zeros((H*8,W*8),np.uint8); cv2.fillPoly(g,[np.int32(np.round(np.array(Q+[(x+dx,y) for x,y in Q[::-1]])*8))],255); garde_=np.minimum(garde_,1-cv2.resize(g,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255); m_=L_[len(L_)//2]; R.append((int(m_[0]),int(m_[1]),len(Q),0))
    return (garde_ if R else None),R
def pose(q,G):
    """rogne l'image, et donne au nouveau bord la couleur du dedans"""
    a0=np.float32(q[...,3])/255; a1=a0*G; g=np.float32(q[...,:3]); touche=cv2.dilate(np.uint8(G<.98),EL(5))>0; sur=(a1>.97)&(cv2.distanceTransform(np.uint8(a1>.5),cv2.DIST_L2,5)>1.8); ix=ndimage.distance_transform_edt(~sur,return_distances=False,return_indices=True); P=g[ix[0],ix[1]]; k=touche&(a1>.004)&~sur&(cv2.distanceTransform(np.uint8(a1>.5),cv2.DIST_L2,5)<2.2); o=q.copy(); o[...,:3]=np.where(k[...,None],np.uint8(np.round(P)),q[...,:3]); o[...,3]=np.uint8(np.round(a1*255)); lb,n=ndimage.label(o[...,3]>8,structure=np.ones((3,3))); s=ndimage.sum(np.ones(lb.shape),lb,range(1,n+1)) if n else []; o[np.isin(lb,[z+1 for z in range(n) if s[z]<40]),3]=0; return o
if __name__=='__main__':
    ids=[a for a in sys.argv[1:] if a in IDS] or IDS; T=[]; ch=[]
    for i in ids:
        f=lis(A+f'{i}.webp'); m=lis(A+f'{i}-m.webp')
        if i in COMBLER and 'ecrire' in sys.argv:
            f,neuf=comble(i,f); garde(A+f'{i}.webp',f); c=lis(A+f'{i}-c.webp'); q=c[640:1280,:600]; w=neuf[240:]|((np.float32(f[240:,:,3])>q[...,3]+2)&cv2.dilate(np.uint8(neuf[240:]),np.ones((5,5),np.uint8)).astype(bool)); q[:]=np.where(w[...,None],f[240:],q); garde(A+f'{i}-c.webp',c); m[...,2]=np.where(neuf,COMBLER[i][1],m[...,2]); m[...,0]=np.where(neuf,0,m[...,0]); m[...,1]=np.where(neuf,0,m[...,1]); m[...,3]=255; Image.fromarray(m).save(A+f'{i}-m.webp','WEBP',lossless=True,quality=100,method=6,exact=True)
        G,R=coupe(i,f,m)
        if G is None: continue
        n=pose(f,G); ch.append(i); print(i,R)
        if 'ecrire' in sys.argv:
            garde(A+f'{i}.webp',n); c=lis(A+f'{i}-c.webp')
            for k,(x,y,yd) in enumerate(((0,0,0),(600,0,240),(0,640,240),(600,640,240))): t=np.zeros((H,W,4),np.uint8); h=min(640,H-yd); t[yd:yd+h]=c[y:y+h,x:x+600]; t2=pose(t,G); c[y:y+h,x:x+600]=np.where((G[yd:yd+h]<.98).any() ,t2[yd:yd+h],c[y:y+h,x:x+600])
            garde(A+f'{i}-c.webp',c)
        for x,y,l,e in R:
            for q in (f,n): g=Image.new('RGBA',(W,H),(60,37,144,255)); g.alpha_composite(Image.fromarray(q)); u=g.convert('RGB').crop((x-30,y-30,x+30,y+30)).resize((186,186),Image.LANCZOS); ImageDraw.Draw(u).text((3,3),f'{i} {x},{y}',fill='yellow',stroke_width=2,stroke_fill='black'); T.append(u)
    print(len(ch),' '.join(ch)); 
    for p in range(0,len(T),110): L_=T[p:p+110]; N_=Image.new('RGB',(1890,-(-len(L_)//10)*189)); [N_.paste(u,((k%10)*189,(k//10)*189)) for k,u in enumerate(L_)]; N_.save(TRAVAIL+f'out/rb{p//110}.jpg',quality=92); print(N_.size)
