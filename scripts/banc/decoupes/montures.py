"""montures.py [id…] : la part de monture de chaque pixel, pour les 16 paires de lunettes. Un cercle se suit en le déroulant autour de son verre : ses deux
bords sont lisses, même là où un reflet a la couleur de la peau."""
from chemins import *
import sys,re
from matte import *
s=open(DEPOT+'src/lib/visages.ts').read(); V={m[1]:[float(v) for v in m[2].split(',')] for m in re.finditer(r"(\w+): \{[^{}]*?e: \[([^\]]+)\]",s)}
# dans les gros plans (×3) : verres (x, y, rayons), épaisseur (pixels de la figurine), pont (trois points, épaisseur)
LU={'f02':([(283,245,160,142),(735,236,157,141)],6,[(428,206),(500,190),(572,203)],10.5),'f08':([(214,197,126,99),(575,190,127,99)],4,[(341,163),(387,148),(440,160)],7),
'f15':([(217,186,128,125),(577,181,128,125)],3,[(347,153),(400,131),(448,150)],4),'f18':([(232,193,124,126),(583,191,126,126)],4,[(356,158),(405,137),(455,157)],5),
'gf1':([(261,214,147,140),(684,215,144,140)],4.7,[(406,213),(470,193),(537,208)],8),'gf2':([(279,322,112,46),(649,322,112,46)],2.6,[(389,294),(470,266),(540,294)],3),
'gf5':([(258,222,145,118),(658,219,148,118)],6,[(400,208),(455,188),(512,206)],8),'h04':([(225,190,135,122),(608,187,135,122)],4.5,[(356,157),(410,136),(470,154)],6.5),
'h06':([(231,189,133,103),(609,188,133,103)],4,[(362,140),(418,130),(475,140)],7),'h08':([(251,215,145,135),(661,213,145,134)],6.5,[(396,153),(460,142),(515,154)],10.5),
'h16':([(246,200,128,120),(622,200,128,120)],4.5,[(372,160),(433,136),(495,159)],5.5),'gm1':([(278,232,158,148),(733,232,157,148)],5.3,[(438,205),(505,191),(572,204)],8.5),
'gm4':([(252,221,148,124),(686,220,149,124)],5.5,[(405,186),(470,168),(535,182)],7),'gm6':([(254,211,140,122),(674,207,141,122)],2.8,[(393,185),(462,162),(530,180)],3.5),
'fa1':([(206,179,118,111),(541,177,117,111)],2.8,[(325,167),(372,138),(425,160)],3.5),'gi2':([(274,227,150,140),(707,224,150,140)],8,[(431,196),(490,168),(552,192)],10)}
GEO=('gf2','gm6','fa1','f18','f15','gf1','h16','gm1','gi2','h04')   # (écaille, or, ombre du nez : la couleur trompe, le tracé suffit)
CALES={}
NOIRES=('f08','h04','h06','gm4')
BRAS={'gf1':[([(162.5,229.5),(167,235),(172,239.5),(178,242),(184,242.5)],7.5),([(440.5,229),(436,234),(431,239),(424,241.5),(418,242)],7.5)]}
RONDS=('f15','f18','gf1','h16','gm1','fa1','gi2','f02','h08')
BRANCHES={'f02':[(75,120,150,240),(850,115,935,240)],'f08':[(51,90,100,175),(690,95,735,150)],'f15':[(48,139,97,163),(703,124,755,153)],'f18':[(62,128,113,171),(699,125,758,163)],'gf1':[],'gf2':[],
'gf5':[(66,100,137,176),(778,98,844,176)],'h04':[(27,112,98,156),(734,112,808,153)],'h06':[(36,110,112,152),(728,110,802,147)],'h08':[(38,98,123,167),(788,98,873,167)],'h16':[(52,127,127,173),(743,127,822,173)],'gm1':[(29,152,123,196),(874,159,983,206)],'gm4':[(23,128,107,187),(828,123,907,182)],
'gm6':[(31,145,116,180),(811,140,901,180),(372,214,402,246),(533,214,552,246)],'fa1':[(55,130,97,160),(652,119,692,163)],'gi2':[(47,147,123,199),(844,142,928,196)]}
def base(i):
    p=TRAVAIL+f'matte/{i}-m.webp'; return np.array(Image.open(p if os.path.exists(p) else SOURCES+f'masques/{i}-m.webp').convert('RGBA'))
def cadre(i): e=V[i]; dx=(e[2]-e[0])*W; cx=(e[0]+e[2])/2*W; ye=(e[1]+e[3])/2*H; return int(cx-dx*1.25),int(ye-dx*.55),dx,(e[0]*W,e[1]*H,e[2]*W,e[3]*H)
def peau_autour(f,m,loin):
    L=lab(plein(f)); w=np.float32((m[...,0]>=250)&~loin&(f[...,3]>250)); g=lambda s: (np.dstack([cv2.GaussianBlur(np.float32(L[...,c]*w),(0,0),s) for c in range(3)]),cv2.GaussianBlur(w,(0,0),s))
    a,b=g(7); c,d=g(18); k=np.clip(b/.03,0,1)[...,None]; return L,a/np.maximum(b,1e-4)[...,None]*k+c/np.maximum(d,1e-4)[...,None]*(1-k)
PONTS={}
_g=lambda P: [(160+x/6,255+y/6) for x,y in P]
TOURS={'gf2':[(_g([(300,283),(380,277),(460,276),(560,281),(630,287),(668,300),(686,322),(682,352),(660,390),(620,422),(550,446),(460,460),(385,448),(325,418),(282,376),(256,332),(262,300),(300,283)]),3.),
 (_g([(1040,292),(1120,277),(1200,270),(1290,271),(1370,274),(1415,281),(1432,300),(1428,330),(1405,375),(1365,415),(1300,444),(1210,460),(1125,446),(1060,412),(1015,366),(992,328),(1003,305),(1040,292)]),3.),
 (_g([(62,75),(90,118),(130,168),(180,230),(232,292),(246,306)]),4.6),(_g([(1612,75),(1588,118),(1548,178),(1500,240),(1455,292),(1440,306)]),4.6)]}
def deux_sens(pr,ts,dedans,dehors,r0,sens):
    """le bord, cherché depuis la monture puis depuis la peau : un reflet trompe le premier, un sourcil tout proche le second. D'accord : leur milieu ; sinon, le plus près du tracé"""
    i0,i1=int(np.argmin(np.abs(ts-dedans))),int(np.argmin(np.abs(ts-dehors))); R=[]
    k=i0
    while k!=i1 and pr[k]>=.5: k+=sens
    if k!=i1: a,b=pr[k-sens],pr[k]; R.append(ts[k-sens]+sens*.25*(np.clip((a-.5)/max(a-b,1e-3),0,1) if a>b else 0))
    k=i1
    while k!=i0 and pr[k]<.5: k-=sens
    if k not in (i0,i1): a,b=pr[k],pr[k+sens]; R.append(ts[k]+sens*.25*(np.clip((a-.5)/max(a-b,1e-3),0,1) if a>b else 0))
    if not R: return r0
    if len(R)==2 and abs(R[0]-R[1])<.7: return (R[0]+R[1])/2
    return min(R,key=lambda v:abs(v-r0))
def ruban(K,ep,L,fixe=None):
    """une bande ouverte (le pont) : le chemin le plus contrasté près de la courbe K, puis chaque bord là où la couleur devient celle de la peau"""
    K=np.asarray(K,float); d=np.hypot(*np.diff(K,axis=0).T); s_=np.concatenate([[0],np.cumsum(d)]); n=max(12,int(s_[-1]/.5)); u=np.linspace(0,s_[-1],n); C=np.stack([np.interp(u,s_,K[:,k]) for k in (0,1)],1); T=np.gradient(C,axis=0); T/=np.maximum(np.hypot(*T.T),1e-6)[:,None]; N=np.stack([-T[:,1],T[:,0]],1)
    ts=np.arange(-8,8.01,.25); X=np.float32(C[:,:1]+N[:,:1]*ts[None]); Y=np.float32(C[:,1:]+N[:,1:]*ts[None]); Q=np.dstack([cv2.remap(np.float32(L[...,q]),X,Y,cv2.INTER_LINEAR) for q in range(3)]); m=len(ts); hw=ep/2/.25; idx=np.arange(m); cum=np.concatenate([np.zeros((n,1,3)),np.cumsum(Q,1)],1)
    def moy(a,b): lo=np.clip(np.round(idx+a).astype(int),0,m-1); hi=np.clip(np.round(idx+b).astype(int)+1,1,m); return (cum[:,hi]-cum[:,lo])/np.maximum(hi-lo,1)[None,:,None]
    F,I,O=moy(-hw+1,hw-1),moy(-hw-10,-hw-3),moy(hw+3,hw+10); B=np.minimum(np.linalg.norm(F-I,axis=2),np.linalg.norm(F-O,axis=2)); B=np.minimum(cv2.blur(np.float32(B),(1,7)),45)-.5*ts[None]**2
    c=-B; Tt=c[0].copy(); G=np.zeros((n,m),int); pas=2
    for v in range(1,n):
        M=np.stack([np.roll(Tt,q)+abs(q)*1.2 for q in range(-pas,pas+1)])
        for h,q in enumerate(range(-pas,pas+1)):
            if q>0: M[h,:q]=1e9
            if q<0: M[h,q:]=1e9
        w=M.argmin(0); G[v]=w-pas; Tt=c[v]+M.min(0)
    k=int(Tt.argmin()); ch=np.zeros(n,int)
    for v in range(n-1,-1,-1): ch[v]=k; k=k-G[v][k] if v else k
    li=lambda r,a,b: ndimage.gaussian_filter1d(ndimage.median_filter(r,a,mode='nearest'),b,mode='nearest'); lb_=np.ones(n) if fixe is None else np.array([0. if fixe(x,y) else 1. for x,y in C]); lb_=ndimage.gaussian_filter1d(lb_,2.); mi=li(ts[ch]*lb_,9,3.)   # (devant un œil, la courbe relevée à la main)
    fen=lambda a,b: ((ts[None]>=a[:,None])&(ts[None]<=b[:,None])).astype(np.float32); mo=lambda w: ndimage.gaussian_filter1d((Q*w[...,None]).sum(1)/np.maximum(w.sum(1),1)[:,None],4,axis=0,mode='nearest')
    dm=max(ep/2-1.3,.6); Fc=mo(fen(mi-dm,mi+dm)); bords=[]
    for sens in (-1,1):
        r0=mi+sens*(ep/2); Sc=mo(fen(np.minimum(r0+sens*2.4,r0+sens*5),np.maximum(r0+sens*2.4,r0+sens*5))); v=Fc-Sc; n2=(v*v).sum(1); pr=((Q-Sc[:,None])*v[:,None]).sum(2)/np.maximum(n2,1)[:,None]; o=r0.copy()
        for q in range(n):
            o[q]=deux_sens(pr[q],ts,mi[q]+sens*ep*.2,r0[q]+sens*2.2,r0[q],sens)
        o=np.clip(o,r0-1.8,r0+1.8); w=np.clip((np.sqrt(n2)-9)/9,0,1); w=w*lb_; bords.append(li(o*w+r0*(1-w),15,3.))
    P=np.concatenate([C+N*bords[0][:,None],(C+N*bords[1][:,None])[::-1]]); g=np.zeros((H*8,W*8),np.uint8); cv2.fillPoly(g,[np.int32(np.round((P+.5)*8))],255); return cv2.resize(g,(W,H),interpolation=cv2.INTER_AREA)/255.
def monture(i,details=False):
    verres,ep,pont,ep2=LU[i]; x0,y0,dx,(ex1,ey1,ex2,ey2)=cadre(i); f=np.array(Image.open(A+f'{i}.webp').convert('RGBA')); m=base(i); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    P=lambda q:(x0+q[0]/3,y0+q[1]/3); rough=np.zeros((H,W),bool); rq=dx*{'f08':.165,'h06':.165,'gf2':.165}.get(i,.20); oeil=(np.hypot(xx-ex1,yy-ey1)<rq)|(np.hypot(xx-ex2,yy-ey2)<rq)
    for v in verres:
        c=P(v); a,b=v[2]/3,v[3]/3; q=np.hypot((xx-c[0])/a,(yy-c[1])/b); rough|=np.abs(q-1)*min(a,b)<ep/2+7
    n=np.uint8(np.zeros((H,W))); cv2.polylines(n,[np.int32(np.round([P(q) for q in pont]))],False,1,int(ep2+9)); rough|=n>0
    sourcil=di((m[...,2]>=60)&(m[...,2]<110),2); L,S=peau_autour(f,m,rough|di(oeil,4)|sourcil|(m[...,1]>5)); cils=(np.hypot(xx-ex1,yy-ey1)<dx*.33)|(np.hypot(xx-ex2,yy-ey2)<dx*.33)
    # ce qui n'est pas la monture ne doit pas l'attirer : sourcils, cheveux et yeux prennent la couleur de la peau
    L=np.where((sourcil|oeil|((m[...,1]>5)&(m[...,2]!=50)))[...,None],S,L); D=np.float32(np.sqrt(((L-S)*np.array([.9,1,1]))**2@np.ones(3))); al=np.zeros((H,W),np.float32)
    for v in verres:
        c=P(v); a,b=v[2]/3,v[3]/3; th=np.radians(np.arange(0,360,1.)); rb=np.hypot(a*np.cos(th),b*np.sin(th)); ts=np.arange(-11,11.01,.25); R=(rb[:,None]+ts[None])/rb[:,None]
        X=np.float32(c[0]+a*np.cos(th)[:,None]*R); Y=np.float32(c[1]+b*np.sin(th)[:,None]*R); Z=cv2.remap(D,X,Y,cv2.INTER_LINEAR); mm=len(ts); hw=ep/2/.25; Q=[cv2.remap(np.float32(L[...,q]),X,Y,cv2.INTER_LINEAR) for q in range(3)]
        cum=[np.hstack([np.zeros((360,1)),np.cumsum(q,1)]) for q in Q]; idx=np.arange(mm); moy=lambda u,w: np.dstack([(q[:,np.clip(np.round(idx+w).astype(int)+1,1,mm)]-q[:,np.clip(np.round(idx+u).astype(int),0,mm-1)])/np.maximum(np.clip(np.round(idx+w).astype(int)+1,1,mm)-np.clip(np.round(idx+u).astype(int),0,mm-1),1) for q in cum])
        Fm,Im,Om=moy(-hw+1,hw-1),moy(-hw-12,-hw-4),moy(hw+4,hw+12); B=np.minimum(np.linalg.norm(Fm-Im,axis=2),np.linalg.norm(Fm-Om,axis=2)); B=np.minimum(cv2.blur(np.float32(B),(1,5)),42)-(.10 if i in ('f08','h06','gf5','gf2') else .35)*ts[None]**2
        # le chemin le plus « monture », sans saut d'un degré à l'autre
        C=-np.vstack([B,B,B]); n=C.shape[0]; T=C[0].copy(); G=np.zeros((n,mm),int); pas=3
        for u in range(1,n):
            M=np.stack([np.roll(T,q)+abs(q)*.9 for q in range(-pas,pas+1)]); 
            for h,q in enumerate(range(-pas,pas+1)):
                if q>0: M[h,:q]=1e9
                if q<0: M[h,q:]=1e9
            w=M.argmin(0); G[u]=w-pas; T=C[u]+M.min(0)
        p=int(T.argmin()); ch=np.zeros(n,int)
        for u in range(n-1,-1,-1): ch[u]=p; p=p-G[u][p] if u else p
        ch=ch[360:720]; rin,rout=np.zeros(360),np.zeros(360)
        for u in range(360):
            z=Z[u]; q=ch[u]; h=int(round((ep/2+2.2)/.25)); lo,hi=max(0,q-h),min(mm-1,q+h); pic=np.percentile(z[lo:hi+1],85); t=max(9,pic*.45); r=np.where(z[lo:hi+1]>t)[0]
            if len(r)<3: rin[u],rout[u]=ts[q]-ep/2,ts[q]+ep/2
            else: rin[u],rout[u]=ts[lo+r[0]]-.12,ts[lo+r[-1]]+.12
        lis=lambda r,k: ndimage.gaussian_filter1d(ndimage.median_filter(r,k,mode='wrap'),2.2,mode='wrap'); mi,la=lis(ts[ch],9),lis(rout-rin,41)
        if i in RONDS:   # un verre rond : l'ellipse qui passe au mieux par ce chemin (un reflet, une joue rose l'en écartaient)
            Rr=(rb+mi)/rb; pts=np.stack([c[0]+a*np.cos(th)*Rr,c[1]+b*np.sin(th)*Rr],1).astype(np.float32); ok=np.ones(360,bool)
            for _ in range(5):
                (ex,ey),(d1,d2),an=cv2.fitEllipse(pts[ok]); an=np.radians(an); dxy=pts-[ex,ey]; u=dxy[:,0]*np.cos(an)+dxy[:,1]*np.sin(an); w=-dxy[:,0]*np.sin(an)+dxy[:,1]*np.cos(an); q=np.hypot(u/(d1/2),w/(d2/2)); e=(q-1)*(d1+d2)/4; ok=np.abs(e)<max(.7,np.percentile(np.abs(e),70))
            # le rayon de cette ellipse dans chaque direction du verre
            di_=np.stack([a*np.cos(th),b*np.sin(th)],1)/rb[:,None]; o=np.array([c[0]-ex,c[1]-ey]); co,si=np.cos(an),np.sin(an); du=(di_[:,0]*co+di_[:,1]*si)/(d1/2); dw=(-di_[:,0]*si+di_[:,1]*co)/(d2/2); ou=(o[0]*co+o[1]*si)/(d1/2); ow=(-o[0]*si+o[1]*co)/(d2/2); A_,B_,C_=du*du+dw*dw,2*(du*ou+dw*ow),ou*ou+ow*ow-1; r=(-B_+np.sqrt(np.maximum(B_*B_-4*A_*C_,0)))/(2*A_); me=r-rb; tol=(2.5,4.) if i in ('f02','h08') else (.5,1.2); mi=me+lis(np.clip(mi-me,-tol[0],tol[0])*(np.abs(mi-me)<tol[1]),9)
        mi=mi; la=np.clip(la,ep*.85,ep*1.25)+.3; rin,rout=mi-la/2,mi+la/2
        # chaque bord, calé sur le dessin : là où la couleur passe de celle de la monture à celle de la peau juste à côté (ombre du nez, joue rose comprises)
        Lz=np.dstack(Q); lisA=lambda q,k: ndimage.gaussian_filter1d(q,k,axis=0,mode='wrap'); fen=lambda a_,b_: ((ts[None]>=a_[:,None])&(ts[None]<=b_[:,None])).astype(np.float32); moyf=lambda w: (Lz*w[...,None]).sum(1)/np.maximum(w.sum(1),1)[:,None]
        dm=max(ep/2-1.3,.55); F_=lisA(moyf(fen(mi-dm,mi+dm)),3.); Si=lisA(moyf(fen(rin-5.5,rin-2.6)),4.); So=lisA(moyf(fen(rout+2.6,rout+5.5)),4.)
        def cale(S_,sens,r0):
            v=F_-S_; n2=(v*v).sum(1); pr=((Lz-S_[:,None])*v[:,None]).sum(2)/np.maximum(n2,1)[:,None]; o=r0.copy(); sur_=np.sqrt(n2)
            for u in range(360):
                # (de la peau vers la monture : un reflet clair sur son bord en fait encore partie)
                o[u]=deux_sens(pr[u],ts,mi[u]+sens*ep*.2,r0[u]+sens*2.2,r0[u],sens)
            o=np.clip(o,r0-(1.9 if sens<0 else 1.7),r0+(1.7 if sens<0 else 1.9)); w=np.clip((sur_-10)/10,0,1); o=o*w+r0*(1-w); return ndimage.gaussian_filter1d(ndimage.median_filter(o,13,mode='wrap'),2.2,mode='wrap')
        cote_i,cote_o=cale(Si,-1,mi-la/2),cale(So,1,mi+la/2); CALES.setdefault(i,[]).append((float(np.mean(cote_i-(mi-la/2))),float(np.mean(cote_o-(mi+la/2)))))
        A0=np.degrees(np.arctan2((yy-c[1])/b,(xx-c[0])/a))%360; rp=np.interp(A0,np.arange(361),np.append(rb,rb[0])); t=np.hypot((xx-c[0]),(yy-c[1]))-rp; ri=np.interp(A0,np.arange(361),np.append(cote_i,cote_i[0])); ro=np.interp(A0,np.arange(361),np.append(cote_o,cote_o[0]))
        al=np.maximum(al,np.clip(np.minimum(t-ri,ro-t)+.5,0,1))
    if i in TOURS:
        al[:]=0
        for K_,e_ in TOURS[i]:
            K_=np.array(K_,float); ferme=np.hypot(*(K_[0]-K_[-1]))<3; u_=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(K_,axis=0).T))]); w_=np.linspace(0,u_[-1],int(u_[-1]*2)); C_=np.stack([np.interp(w_,u_,K_[:,k]) for k in (0,1)],1); C_=ndimage.gaussian_filter1d(C_,5,axis=0,mode='wrap' if ferme else 'nearest')
            if ferme: C_=np.concatenate([C_,C_[:24]])
            al=np.maximum(al,np.float32(ruban(C_,e_,L,lambda x,y: min(np.hypot(x-ex1,y-ey1),np.hypot(x-ex2,y-ey2))<dx*.235)))
    # le pont : une bande le long d'une courbe, resserrée sur ce qui n'a pas la couleur de la peau
    q0,q1,q2=[np.array(P(q)) for q in pont]; t=np.linspace(0,1,80)[:,None]; q1=2*q1-(q0+q2)/2; K=(1-t)**2*q0+2*t*(1-t)*q1+t*t*q2; d=np.min(np.hypot(xx[...,None]-K[None,None,:,0],yy[...,None]-K[None,None,:,1]),-1) if False else ndimage.distance_transform_edt(~(cv2.polylines(np.zeros((H,W),np.uint8),[np.int32(np.round(K))],False,1,1)>0)); bande=(d<ep2/2+3.5)&(xx>P(pont[0])[0]-3)&(xx<P(pont[2])[0]+3)
    z=ruban(K,ep2,L)*((xx>P(pont[0])[0]-4)&(xx<P(pont[2])[0]+4)); PONTS[i]=z; al=np.maximum(al,z)
    # là où sa couleur est franche, c'est elle qui dit le bord ; le tracé ne fait que l'encadrer
    # (l'œil et ses cils seulement : le haut d'une monture passe tout près d'eux)
    oeil=(np.hypot(xx-ex1,yy-ey1)<min(rq,dx*.195))|(np.hypot(xx-ex2,yy-ey2)<min(rq,dx*.195)); L=lab(plein(f)); L=np.where((sourcil|oeil|((m[...,1]>5)&(m[...,2]!=50)))[...,None],S,L); D=np.float32(np.sqrt(((L-S)*np.array([.9,1,1]))**2@np.ones(3)))
    franc=i not in GEO; dur=al>.5; geo=al.copy()
    if franc:
        g=cv2.GaussianBlur(np.float32(cv2.dilate(np.uint8(dur),np.ones((3,3)))),(0,0),.8); dedans=ndimage.distance_transform_edt(dur); dehors=ndimage.distance_transform_edt(~dur); pic=cv2.GaussianBlur(np.float32(D*dur),(0,0),5)/np.maximum(cv2.GaussianBlur(np.float32(dur),(0,0),5),1e-3); pic=np.maximum(pic,16); cw=np.float32(dedans>1); F=np.dstack([cv2.GaussianBlur(np.float32(L[...,c]*cw),(0,0),6) for c in range(3)])/np.maximum(cv2.GaussianBlur(cw,(0,0),6),1e-3)[...,None]; v=F-S; pr=((L-S)*v).sum(2)/np.maximum((v*v).sum(2),60)
        ac=np.clip((D/pic-.26)/.34,0,1)*(cv2.GaussianBlur(np.float32(dur),(0,0),5)>.01); dehor=np.minimum(ac,np.clip((pr-.38)/.34,0,1)); sur=(D>12)|(dedans>3) if i in ('f08','h04','h06','gm4','gi2','f02','h08','gm1','f18') else np.ones((H,W),bool); al=np.where(dehors>3,0,np.where((dedans>1.6)&sur,1,np.where(dur,np.maximum(ac,np.clip((pr-.2)/.4,0,1))*np.where(sur,1,np.clip((D-6)/8,0,1)),dehor))); lb,n=ndimage.label(al>.3,structure=np.ones((3,3))); z=ndimage.sum(np.ones(lb.shape),lb,range(1,n+1)); al=np.where(np.isin(lb,[k+1 for k in range(n) if z[k]<60]),0,al)
    if i=='gf5': g=(xx>x0+20)&(xx<x0+dx*2.5-6)&(yy>y0+30)&(yy<y0+dx*1.0)&~di(oeil&(L[...,0]<30),1); L2=lab(plein(f)); z=np.clip((L2[...,1]-np.minimum(S[...,1],24)-9)/13,0,1)*g*(L2[...,1]>28); lb,n=ndimage.label(z>.4); k=ndimage.sum(z>.4,lb,range(1,n+1)); z=np.where(di(np.isin(lb,[q+1 for q in range(n) if k[q]>900]),1),z,0); al=z
    if franc and i!='gf5':   # le tracé, et ce que la couleur y ajoute d'un seul tenant (les coins épais) : pas de miettes le long du bord
        plus=(al>.3)&(geo<.3); gros=cv2.morphologyEx(np.uint8(plus),cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); lb,n=ndimage.label(gros); k=ndimage.sum(gros,lb,range(1,n+1)) if n else []; gros=di(np.isin(lb,[q+1 for q in range(n) if k[q]>=30]),2); al=np.where(gros,np.maximum(al,geo),geo)
    # les branches
    for b in BRANCHES.get(i,[]):
        if len(b)==4 and not isinstance(b[0],tuple): q=(xx>=x0+b[0]/3)&(xx<=x0+b[2]/3)&(yy>=y0+b[1]/3)&(yy<=y0+b[3]/3)&(m[...,1]<=5)&~oeil&~sourcil; t=24 if franc else 13; z=np.clip((D-t*.6)/(t*.7),0,1)*q; lb,n=ndimage.label(z>.4,structure=np.ones((3,3))); touche=np.unique(lb[(di(al>.5,3)|((m[...,2]==50)))&(lb>0)]); z=np.where(np.isin(lb,touche[touche>0])|di(np.isin(lb,touche[touche>0]),1),z,0); f2=cv2.morphologyEx(np.uint8(z>.5),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))&q; al=np.maximum(al,np.maximum(z,cv2.GaussianBlur(np.float32(f2),(0,0),.5)*f2))
        else:
            g=np.zeros((H*8,W*8),np.uint8); *pts,la=b; cv2.polylines(g,[np.int32([[(x0+p[0]/3+.5)*8,(y0+p[1]/3+.5)*8] for p in pts])],False,255,int(la*8),cv2.LINE_AA); al=np.maximum(al,cv2.resize(g,(W,H),interpolation=cv2.INTER_AREA)/255.*(m[...,1]<=5))
    for K_,e_ in BRAS.get(i,[]): al=np.maximum(al,np.float32(ruban(np.array(K_,float),e_,L)))
    # un creux entre un coin et son anneau, le bas d'une monture noire à l'ombre d'une moustache : de sa couleur, tout contre elle
    L0=lab(plein(f)); du=al>.5; cw=np.float32(ndimage.distance_transform_edt(du)>1); fl_=lambda a,s: np.dstack([cv2.GaussianBlur(np.float32(a[...,c]*cw),(0,0),s) for c in range(3)])/np.maximum(cv2.GaussianBlur(cw,(0,0),s),1e-3)[...,None]; F=fl_(L0,6); v=F-S; pr=((L0-S)*v).sum(2)/np.maximum((v*v).sum(2),60)
    creux=(cv2.morphologyEx(np.uint8(du),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(21,21) if i in ('h08','f02') else (11,11)))>0)&~du&(pr>.55)&(m[...,1]<=5)&~oeil&~sourcil; al=np.where(creux,1,al)
    if i in NOIRES: n_=(L0[...,0]<25)&(np.hypot(L0[...,1],L0[...,2])<13)&(ndimage.distance_transform_edt(~du)<5)&~oeil&~sourcil&(m[...,1]<(200 if i=='gm4' else 6)); n_=cv2.morphologyEx(np.uint8(n_|du),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))>0; al=np.where(n_&~du,1,al)
    al=np.where(oeil&~dur,0,al); return (al,f,m,D,rough) if details else al
def vue(ids,sortie='mon',z=3):
    T=[]
    for i in ids:
        al,f,m,D,ro=monture(i,True); x0,y0,dx,_=cadre(i); x0=max(0,x0); y0=max(0,y0); x1,y1=int(x0+dx*2.5),int(y0+dx*1.17); b=sur_fond(f[...,:3],f[...,3]).astype(float); g=cv2.resize(np.uint8(b)[y0:y1,x0:x1],None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC).copy(); al3=cv2.resize(np.float32(al)[y0:y1,x0:x1],None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC); K,_=cv2.findContours(np.uint8(al3>.5),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); cv2.drawContours(g,K,-1,(255,0,255),1); T.append(g)
        cv2.putText(T[-1],i,(4,16),0,.55,(255,255,0),2)
    h=max(t.shape[0] for t in T); w=max(t.shape[1] for t in T); T=[np.pad(t,((0,h-t.shape[0]+5),(0,w-t.shape[1]+5),(0,0))) for t in T]; c=2
    for p in range(0,len(T),4):
        L=T[p:p+4]+[np.zeros_like(T[0])]*(4-len(T[p:p+4])); Image.fromarray(np.vstack([np.hstack(L[:2]),np.hstack(L[2:])])).save(TRAVAIL+f'out/{sortie}{p//4}.jpg',quality=92)
if __name__=='__main__': vue([a for a in sys.argv[1:] if a in LU] or list(LU))
