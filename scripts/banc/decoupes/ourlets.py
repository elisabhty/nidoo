"""ourlets.py [voir|ecrire] [id…] : le bas du pantalon (ou de la jambe, de la chaussette, de la jupe) d'origine. Il gardait le bord de l'ancienne chaussure et des
miettes de son ombre, qu'on voyait avec une paire neuve. Ici : la vraie ligne de l'ourlet, suivie dans le dessin (étoffe au-dessus, autre chose au-dessous), et rien dessous."""
from chemins import *
import sys
from bords_calques import *
from PIL import ImageDraw
co=open(DEPOT+'src/lib/corps.ts').read(); CO={m[1]:[float(v) for v in m[2].split(',')] for m in re.finditer(r"(\w+): \[([^\]]+)\]",co) if m[2].count(',')>=7}
# relevés à la loupe : (x, y de l'ourlet), jambe de gauche puis de droite
A_LA_MAIN={'fi4':[[(212,782),(215,784.6),(219,785.6),(226,785.4),(228.6,782.4),(231,777),(236,773.2),(244,771.2),(253,770.8),(262,772),(270,775),(275,779.4),(277.8,784),(284,785.2),(293,783.4)],[(301,782.4),(304,784),(309,785.4),(318,785.2),(321,782.8),(324,776.8),(330,772.4),(338,770.6),(346,770.4),(355,771.4),(363,774.4),(368,779.4),(371,784.2),(376,784.8),(385,781)]],
 'gi7':[[(200,778),(204,783.4),(210,784.6),(214,782.6),(219,777.4),(226,772.4),(235,769),(246,767.3),(257,768.6),(267,772),(274,776.8),(279,781.6),(284,783.2),(290,782.8),(297,779)],[(303,778),(308,782.6),(314,784),(319,781.4),(325,777.6),(331,773),(340,769),(351,767),(362,766.6),(372,767.4),(383,769.7),(389,773.3),(394,778),(400,782),(408,779)]],
 'gm1':[[(196,797),(200,802),(206,805),(212,805.4),(222,804.6),(232,804.6),(244,805.6),(256,807),(268,808),(280,807.8),(288,806.2),(294,803.4),(299,798)],[(298,800),(304,804.6),(312,807.2),(322,808),(334,808),(345,806.6),(356,804.6),(368,803.8),(378,804.8),(387,806),(393,805.2),(398,802.4),(403,797)]],
 'fa4':[[(198,812),(201,820),(206,826),(212,829),(222,831),(229,831.4),(235,827.6),(243,823),(252,820.9),(262,820.2),(272,820.9),(282,823.6),(290,827),(297,830.8),(303,832),(308,830.4)],
 [(309,830),(313,829.8),(318,831.6),(323,831.6),(330,827.4),(338,822.6),(347,820.4),(357,819.6),(366,820.2),(375,822.4),(384,826.2),(391,830.2),(397,832.2),(404,831.8),(412,830),(419,826),(423,820),(426,810)]]}
def jambes(a2):
    """les colonnes de chaque jambe : [(xa,xb)]"""
    ys,xs=np.nonzero(a2>128); y1=ys.max(); bande=(a2[max(0,y1-34):y1-14]>128).sum(0); occ=bande>9; xx=np.nonzero(occ)[0]; xa,xb=xx.min(),xx.max(); mi=(xa+xb)//2; l=xb-xa; z=np.arange(mi-l//6,mi+l//6+1); trou=(a2[y1-26:y1-4,:]>128).mean(0)[z]
    vide=z[trou<.35]
    if len(vide): return [(xa,int(vide.min())-1),(int(vide.max())+1,xb)],y1
    fond=(a2[:y1+1]>128).sum(0)[z]; k=int(np.argmin(fond)); return ([(xa,int(z[k])),(int(z[k])+1,xb)] if fond[k]<fond.max()-4 else [(xa,xb)]),y1
def ligne_ourlet(F,a2,xa,xb):
    n=xb-xa+1; L=lab(np.float32(F[...,:3])); op=F[...,3]>128; bas=np.zeros(n)
    for j in range(n):
        q=np.nonzero(a2[700:,xa+j]>128)[0]; bas[j]=700+q.max() if len(q) else np.nan
    if np.isnan(bas).all(): return None
    ok=~np.isnan(bas); bas=np.interp(np.arange(n),np.nonzero(ok)[0],bas[ok]); m=min(41,n//2*2-1); yb=ndimage.median_filter(bas,15,mode='nearest'); yb=ndimage.gaussian_filter1d(yb,3,mode='nearest')
    ref=np.zeros((n,3)); 
    for j in range(n):
        R=[]
        for u in range(max(0,j-7),min(n,j+8)):
            y=int(yb[u]); q=slice(y-19,y-8); w=a2[q,xa+u]>250
            if w.any(): R.append(L[q,xa+u][w])
        ref[j]=np.median(np.concatenate(R),axis=0) if R else np.nan
    for c_ in range(3): v=ref[:,c_]; k=~np.isnan(v); ref[:,c_]=ndimage.gaussian_filter1d(np.interp(np.arange(n),np.nonzero(k)[0],v[k]),4,mode='nearest')
    H0,H1=15,7; Y=np.array([[int(round(yb[j]))-H0+k for k in range(H0+H1+1)] for j in range(n)]); X=(xa+np.arange(n))[:,None]
    def d(dy):
        y=np.clip(Y+dy,0,879); q=L[y,X]; e=q-ref[:,None,:]; dl=np.where(e[...,0]>0,e[...,0]*1.0,np.maximum(0,-e[...,0]-ref[:,None,0]*.16)*.9); v=np.minimum(30,np.sqrt(dl**2+(e[...,1]*1.3)**2+(e[...,2]*1.3)**2)); return np.where(op[y,X]&(a2[y,X]>60),v,30)
    S=(d(1)+d(2)+d(3))/3-(d(0)+d(-1)+d(-2)+d(-3)+d(-4))/5; S=np.apply_along_axis(lambda v: ndimage.uniform_filter1d(v,3,mode='nearest'),0,S)
    # le chemin le plus sûr, sans à-coup
    K=S.shape[1]; cout=-S.copy(); vient=np.zeros_like(cout,int); ya=Y[:,0]
    for j in range(1,n):
        dec=ya[j]-ya[j-1]; best=np.full(K,1e9); arg=np.zeros(K,int)
        for t in (-2,-1,0,1,2):
            k=np.arange(K)+dec+t; v=np.where((k>=0)&(k<K),cout[j-1,np.clip(k,0,K-1)]+1.6*abs(t)**1.3,1e9); m_=v<best; best=np.where(m_,v,best); arg=np.where(m_,np.clip(k,0,K-1),arg)
        cout[j]+=best; vient[j]=arg
    k=int(np.argmin(cout[-1])); r=np.zeros(n)
    for j in range(n-1,-1,-1): r[j]=Y[j,k]; k=vient[j,k]
    r=ndimage.gaussian_filter1d(ndimage.median_filter(r,9,mode='nearest'),2.6,mode='nearest')
    # un ourlet est une courbe simple : une petite patte au coin (un reste de chaussure de la même teinte) n'en est pas
    t=np.linspace(-1,1,n); w=np.ones(n); M_=np.vstack([np.ones(n),t,t*t]).T
    for _ in range(12): co_=np.linalg.lstsq(M_*w[:,None],r*w,rcond=None)[0]; e=r-M_@co_; w=np.sqrt(1/(1+(e/1.3)**2)*np.where(e>0,.6,1.))
    q_=M_@co_; creux=abs(co_[2])>5; r=q_+np.clip(r-q_,-3.5 if creux else -2.2,1.6 if creux else .8); return ndimage.gaussian_filter1d(r,2.,mode='nearest')
def ourlet(i,c,F):
    o=c.copy(); q=o[640:1280,:600]; p=o[640:1280,600:1200]; a2=np.zeros((880,600),np.uint8); a2[240:]=q[...,3]; J,y1=jambes(a2); J=[(int(L_[0][0]),int(L_[-1][0])) for L_ in A_LA_MAIN[i]] if i in A_LA_MAIN else J; a0=np.float32(a2)/255; an=a0.copy(); yy,xx=np.mgrid[0:880,0:600]; G_=np.zeros((880,600,3),np.float32); G_[240:]=np.float32(q[...,:3]); LI=[]; zone=np.zeros((880,600),bool)
    for xa,xb in J:
        r=ligne_ourlet(F,a2,xa,xb); LI.append((xa,xb,r));
        if r is not None and i in A_LA_MAIN: r=np.interp(np.arange(xa,xb+1)+.5,*zip(*A_LA_MAIN[i][0 if xa==J[0][0] else 1])); LI[-1]=(xa,xb,r)
        if r is None: continue
        col=slice(xa,xb+1); Yh=np.full(600,1e4); Yh[col]=r; Yh[max(0,xa-14):xa]=r[0]; Yh[xb+1:xb+15]=r[-1]; coupe=np.clip(Yh[None,:]+1.0-yy,0,1); lim=(J[0][1]+J[1][0]+1)/2 if len(J)>1 else None; ga=xa-14 if lim is None or xa==J[0][0] else max(xa-14,lim); dr=xb+14 if lim is None or xa!=J[0][0] else min(xb+14,lim-.5); dans=(xx>=ga)&(xx<=dr)&(yy>Yh[None,:]-24)
        Yh=Yh-{'gi7':2.4,'h19':1.6}.get(i,0); z=dans&(yy>Yh[None,:]-24); plein=(a0>.5)&(yy<=Yh[None,:]); b=np.uint8(plein&z); b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,EL(5)); b=np.where(yy<Yh[None,:]-10,np.uint8(a0>.5),cv2.morphologyEx(np.uint8((b>0)|((a0>.5)&(yy<Yh[None,:]-10))),cv2.MORPH_OPEN,EL(7))); S=cv2.GaussianBlur(np.float32(b),(0,0),1.25); s=np.clip((S-.5)*2.4+.5,0,1); k=np.clip((yy-(Yh[None,:]-13))/5,0,1)*dans; an=np.where(dans,an*(1-k)+np.minimum(s,1)*k,an); an=np.where(dans&(yy>Yh[None,:]+2),0,an); zone|=dans&(yy>Yh[None,:]-13)
    an=np.where((yy>y1-60)&~zone&(a0<.5)&(yy>700),np.where(cv2.dilate(np.uint8(zone),EL(3))>0,0,an),an)
    g2=repeindre(G_,np.where(an>.02,a0,0),an,np.float32(zone),3,11)
    # les trois derniers pixels avant l'ourlet : le blanc (ou le rouge) de la chaussure y bavait encore ; la couleur de l'étoffe juste au-dessus
    pr={'gi7':8,'h19':6,'f19':5}.get(i,4); la={'gi7':6.5,'h19':4.5,'f19':4.}.get(i,3.2)
    for xa,xb,r in LI:
        if r is None: continue
        Yh=np.interp(np.arange(600),np.arange(xa,xb+1),r-{'gi7':2.4,'h19':1.6}.get(i,0)); 
        for x in range(max(0,xa-4),min(600,xb+5)):
            y1_=int(np.ceil(Yh[x]))+2; ref=g2[max(0,y1_-pr-6):y1_-pr+1,x].mean(0)
            if a0[y1_-pr-3,x]<.9: continue
            for y in range(int(y1_-la-2),y1_+1):
                e=np.linalg.norm(lab(np.float32(g2[y:y+1,x:x+1]))-lab(np.float32(ref[None,None])),axis=2)[0,0]; k=np.clip((e-4)/5,0,1)*np.clip((y-(y1_-la-2))/1.5,0,1); g2[y,x]=g2[y,x]*(1-k)+g2[min(H-1,max(0,2*int(y1_-la-2)-y)),x]*k
    q[...,:3]=np.uint8(np.clip(np.round(g2[240:]),0,255)); q[...,3]=np.uint8(np.round(an[240:]*255))
    # sans rien dessous (ses propres chaussures), aucun jour : la chaussure monte jusque sous l'ourlet
    p3=np.zeros((880,600),np.float32); p3[240:]=np.float32(p[...,3])/255; jour=(F[...,3]>200)&(an+p3*(1-an)<.9)&(a0>.5)&(yy>690)&(yy>y1-45); return o,LI,int((np.abs(an-a0)>.3).sum()),jour
# Jambes nues, chaussettes, collants : là, pas d'ourlet, la chaussure passe devant la jambe (JAMBES_NUES, habille.ts). Le haut de chacune, relevé à la loupe.
TIGES={
 'gi1':[[(214,803),(223.4,800.3),(226,801.6),(228.4,802.4),(229,797.8),(231.6,790.9),(238.7,788),(250.4,787.4),(262.3,788.4),(269.6,791.7),(271.8,796.8),(272.2,802),(276.6,802.3),(282.7,801.2),(290,801)],
        [(300,801),(308.3,799.9),(310.5,801.6),(314,802.2),(319,802.2),(320,796.8),(322.6,791.7),(329.7,788.4),(341,787.4),(352,788.8),(359.4,792.3),(361,798.9),(363.5,800.7),(367.6,800),(376,802)]],
 'gi4':[[(220,797),(229.3,796.2),(232,797.4),(234.9,797.4),(235.4,794.4),(237.7,789.7),(244.3,784.9),(255.5,783.3),(267.8,784.4),(275.8,788.6),(278.2,793.7),(278.5,797),(284,797.4),(289.3,796.2),(297,797)],
        [(307,797),(315.6,796.4),(318.5,797.4),(325.6,797.6),(326.2,795.4),(328.2,791),(334.2,786),(345.5,783.3),(357.8,784.4),(366.8,788.6),(370.2,793.7),(371.2,796.4),(375.1,796),(384,798)]],
 'fi1':[[(220,786),(229,785.2),(232.6,786),(235.3,783.6),(238.7,780),(246.2,776.8),(258,775.4),(271,776.3),(279.6,779.7),(283.7,784),(285,788.8),(290.3,789.6),(296.8,788.4),(304,788)],
        [(306,789),(314,788.6),(317.2,789.2),(326.6,789.2),(327.5,786),(330,781.4),(337.6,777.4),(349.5,775.4),(362.4,776.5),(372,780.1),(377.4,783.8),(381.7,785.1),(390,787)]],
 'fi2':[[(213,790),(223,789.6),(232.4,789.6),(233,787.4),(235,784),(241.3,780.7),(253,780),(266,780.8),(273.4,785),(276.6,789.6),(278.4,792.2),(285.4,792.6),(292.9,790.4),(302,790)],
        [(302,791),(311.2,790.3),(317.6,790.7),(326,792.2),(327.5,789),(331.6,785),(339.1,781.3),(352,780),(365,781.3),(372.4,785),(375.6,789),(379.4,789.4),(384.3,791.6),(393,795)]],
 'fi5':[[(214,786),(223.7,784),(227.6,783),(230.4,785.8),(232.2,783.6),(235.5,779.2),(243,776.3),(256,775),(268.8,775.8),(277.4,779.2),(281.2,784.8),(283,786.2),(288.2,785.6),(290.8,782.8),(295.7,784),(303,787)],
        [(302,785),(308.6,782.4),(311.6,782.6),(313.1,785),(317.6,786),(318.5,783.6),(322.6,779.2),(331.2,775.8),(344,775),(357,775.8),(366.7,778.6),(371,782.8),(373,784.6),(375.6,782.8),(379.6,785.1),(388,789)]],
 'fi6':[[(217,810),(226.9,804.5),(231,802.2),(239.2,798.5),(249.4,796.5),(261.6,796.6),(271.9,799.8),(279,804.5),(283.1,808.5),(286.2,811),(290.3,811.6),(298,816)],
        [(301,808),(306.4,805),(308.2,808.4),(309.7,811.4),(311.2,810.2),(314.8,806.4),(320.9,801.7),(331.2,797.6),(343.4,796.4),(353.7,797.8),(361.8,801.7),(367,804.6),(377,811)]],
 'fi7':[[(205,787),(214.4,784.4),(220.7,784.6),(230.2,780.9),(240.6,779.1),(255.3,778.7),(270,779.8),(279.4,782.5),(285.7,783.6),(294,787)],
        [(306,787),(316.1,784),(321.4,784.6),(330.8,780.4),(343.4,778.7),(358,778.7),(372.7,780.4),(380,782.5),(384.2,783.7),(394,787)]],
 # (un collant, un legging étroit : pareil)
 'fa1':[[(254,802),(263.6,800.4),(265.6,800.6),(267.2,801.6),(268.4,799.4),(270.8,795.6),(274.7,793.7),(284.4,792.7),(294,792.7),(301.8,793.9),(305.2,797.1),(307.2,801.4),(309.5,802.4),(311.5,802),(318,803)],
        [(328,803),(336.3,802.2),(339.8,802.8),(341.8,801.4),(343.6,798),(346.5,795.1),(351.3,793.5),(360,792.9),(369.7,792.9),(376.5,794),(379.9,796.1),(381.8,799),(383,801),(384.6,800.2),(394,803)]],
 'fi4':[[(208,786),(219,785.8),(226,785.8),(228.5,782.8),(231,777.3),(236,773.6),(244,771.6),(253,771.2),(262,772.4),(270,775.4),(275,779.8),(277.6,784.8),(284,785.6),(291,785),(299,787)],
        [(302,787),(308,785.6),(318,785.6),(321,783.4),(324,777.2),(330,772.8),(338,771),(346,770.8),(355,771.8),(363,774.8),(368,779.8),(371,784.8),(376,785.2),(380,784.8),(390,787)]],
 'gf4':[[(208,813),(219.6,809),(223.2,808.4),(224.8,810.6),(226,815),(229,816),(250,815.8),(270,815.6),(280,815.4),(284.6,814),(286.6,811.2),(288.4,811.6),(297,816)],
        [(302,816),(310.6,811),(312.8,810.6),(314.4,813.6),(316.6,816.8),(322,817.6),(332,817),(345,816.2),(360,815.8),(374,815.8),(376.4,814.4),(377.2,810.8),(380,810.6),(392,815)]],
 # (des ballerines : le dessus du pied est avec elles)
 'gf1':[[(218,811),(231,810.6),(245,811),(280,810.6),(294.4,809),(300,809)],[(301,810),(308.7,810),(324,811),(358,811.4),(373,811.8),(384,812)]]}
NUES=tuple(TIGES)
def masque_sous(L_,mid=301.):
    """au-dessous de cette ligne (jusqu'en bas), à un huitième de pixel"""
    from cols_habits import courbe
    Q=list(courbe(L_)); gauche=Q[len(Q)//2][0]<mid; Q=[(140 if gauche else mid,Q[0][1])]+Q+[(mid-.1 if gauche else 460,Q[-1][1])]; g=np.zeros((H*8,W*8),np.uint8); cv2.fillPoly(g,[np.int32(np.round((np.array(Q+[(Q[-1][0],H-1),(Q[0][0],H-1)])+.5)*8))],255); return cv2.resize(g,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def pose_calque(o,bas,pieds,y0):
    for (g,a),x in ((bas,0),(pieds,600)):
        q=o[640:1280,x:x+600]; t=np.zeros((640,600),bool); t[y0-240:]=True;
        if x: q[450:max(450,y0-240),:,3]=0
        al=np.uint8(np.round(np.clip(a[240:],0,1)*255)); q[...,:3]=np.where((t&(al>0))[...,None],np.uint8(np.clip(np.round(g[240:]),0,255)),q[...,:3]); q[...,3]=np.where(t,al,q[...,3])
def separe_nues(i,c,F,m):
    """la chaussure devant, la jambe derrière, qui continue dedans"""
    o=c.copy(); f=np.float32(F[...,3])/255; g=np.float32(F[...,:3]); yy,xx=np.mgrid[0:H,0:W]; dev=np.zeros((H,W),np.float32)
    mid=(TIGES[i][0][-1][0]+TIGES[i][1][0][0])/2
    for L_ in TIGES[i]: dev=np.maximum(dev,masque_sous(L_,mid))
    ys=[y for L_ in TIGES[i] for _,y in L_]; zh=(m[...,2]>=8)&(m[...,2]<16)&(F[...,3]>60); lh=np.nonzero(zh.sum(1)>2)[0]; y0=int(np.clip(lh.max()+4 if len(lh) else 700,700,min(ys)-14))
    # la chaussure
    d=cv2.distanceTransform(np.uint8(dev>.5),cv2.DIST_L2,5); sur=(d>1.8)&(f>.95); ix=ndimage.distance_transform_edt(~sur,return_distances=False,return_indices=True); P=g[ix[0],ix[1]]; pg=np.where(((dev>0)&(d<1.9)&(f>.9))[...,None],P,g); pa=dev*f
    # la jambe, jusque dans la chaussure
    a2=np.zeros((H,W),np.float32); a2[240:]=np.float32(c[640:1280,:600,3])/255; g2=np.zeros((H,W,3),np.float32); g2[240:]=np.float32(c[640:1280,:600,:3]); haut=np.full(W,-1)
    for x in range(W):
        q=np.nonzero(dev[:,x]>.02)[0]
        if len(q): haut[x]=q[0]
    qg=np.where((yy>=y0)[...,None],g,g2); qa=np.where(yy>=y0,f,a2); rec={'fi7':10,'fi4':8,'gi4':5}.get(i,4); S=np.zeros((W,3)); Sa=np.zeros(W)
    for x in range(W):
        if haut[x]>0: y=haut[x]-rec; S[x]=g[max(0,y-2):y+1,x].mean(0); Sa[x]=min(f[haut[x]-3,x],f[haut[x]-8,x])
    k=np.arange(W); ok=Sa>.9
    if ok.any(): near=ndimage.distance_transform_edt(~ok,return_distances=False,return_indices=True)[0]; S=S[near]; So=np.stack([ndimage.gaussian_filter1d(S[:,t],2.2,mode='nearest') for t in range(3)],1); So=np.where(np.abs(near-k)[:,None]<9,So,S)
    pres=ndimage.distance_transform_edt(dev<.02)
    for x in range(W):
        h=haut[x]
        if h<0: continue
        for y in range(h-12,H):
            n=y-h
            if n<0:
                if n>-7: qa[y,x]=min(qa[y,x],Sa[x] if n>-5 else max(Sa[x],qa[y,x]*(-n-4)/3.))
                u=np.clip((rec-pres[y,x])/2.,0,1)
                if u>0: qg[y,x]=qg[y,x]*(1-u)+So[x]*u
            else: qg[y,x]=So[x]*(.985-.004*min(n,20)); qa[y,x]=Sa[x]*np.clip((min(58,846-h)-n)/4,0,1)
    pose_calque(o,(qg,qa),(pg,pa),y0); return o
def separe(i,c,F,m,LI):
    """le bas a son ourlet (LI) ; la chaussure est tout ce qui est dessous, et monte un peu derrière lui"""
    o=c.copy(); f=np.float32(F[...,3])/255; g=np.float32(F[...,:3]); yy,xx=np.mgrid[0:H,0:W]; a2=np.zeros((H,W),np.float32); a2[240:]=np.float32(c[640:1280,:600,3])/255; z=m[...,2]
    X_=[]; R_=[]
    for xa,xb,r in LI:
        if r is not None: X_+=list(range(xa,xb+1)); R_+=list(r)
    Yh=np.interp(np.arange(W),X_,R_)[None,:]; etoffe=(z>=16)&(z<28); main=(z>=8)&(z<16)
    # (l'étoffe d'après la carte des matières, tant qu'on est près de l'ourlet ; plus bas, tout est à la chaussure)
    ch=(f>.5)&(yy>Yh-9)&~main&(~etoffe|(yy>Yh+(1.2 if i in A_LA_MAIN else 7)))&(a2<.5); ch|=(f>.5)&(yy>Yh+12); ch=cv2.morphologyEx(np.uint8(ch),cv2.MORPH_OPEN,EL(9)); lb,n=ndimage.label(ch); k=ndimage.sum(ch,lb,range(1,n+1)); ch=np.isin(lb,[t+1 for t in range(n) if k[t]>700])
    ch&=cv2.dilate(np.uint8(cv2.erode(np.uint8(ch),EL(9))),EL(9))>0
    # derrière l'ourlet : chaque colonne de la chaussure monte jusqu'à lui, et quatre pixels de plus
    h=ch.copy()
    for x in range(W):
        q=np.nonzero(ch[:,x])[0]
        # (seulement si rien ne les sépare : au coin de l'ourlet, le tissu dépasse à côté de la chaussure, pas au-dessus)
        if len(q) and q[0]<Yh[0,x]+14 and (f[int(max(0,min(q[0],Yh[0,x]-1))):q[0]+1,x]>.6).all() and (np.nonzero(f[q[0]:,x]>.5)[0].size>24): h[int(max(0,min(q[0],Yh[0,x]-3))):q[0]+1,x]=True
    h&=f>.5; h=cv2.morphologyEx(np.uint8(h),cv2.MORPH_OPEN,EL(9))>0
    dehors=(f<=.5)&(cv2.dilate(np.uint8(h),EL(7))>0)&(yy>Yh-3); S=cv2.GaussianBlur(np.float32(h|dehors),(0,0),1.1); s=np.clip((S-.5)*2.4+.5,0,1); pa=s*np.where(cv2.dilate(np.uint8(h),EL(5))>0,f,0)
    pres=ndimage.distance_transform_edt(~((a2>.4)|(etoffe&(yy<=Yh+(1.2 if i in A_LA_MAIN else 7))))); sur=ch&(f>.95)&(pres>1.7); ix=ndimage.distance_transform_edt(~sur,return_distances=False,return_indices=True); P=g[ix[0],ix[1]]; P=np.dstack([cv2.GaussianBlur(np.float32(P[...,t]),(0,0),.7) for t in range(3)]); cache=(yy<Yh+.5)&(a2>.5); peau=(m[...,0]>128)[ix[0],ix[1]]
    for cl in (True,False): w=np.float32(peau==cl); wb=cv2.GaussianBlur(w,(0,0),sigmaX=5,sigmaY=1.)+1e-6; Pl=np.dstack([cv2.GaussianBlur(np.float32(P[...,t]*w),(0,0),sigmaX=5,sigmaY=1.)/wb for t in range(3)]); P=np.where((cache&(peau==cl))[...,None],Pl,P)
    pg=np.where((sur|((f<=.95)&(pres>3)))[...,None],g,P)
    # le reflet et l'ombre de l'ancien pantalon sur le haut de la chaussure (blanche ou noire : sans teinte à elle)
    L=lab(np.float32(pg)); loin=(pa>.9)&(yy>Yh+14)&~peau; nette=loin.sum()>800; ref=[np.median(L[...,t][loin]) for t in range(3)] if nette else [0,99,99]; clair=np.percentile(L[...,0][loin],35) if nette else 0; sobre=nette and np.mean(np.hypot(L[...,1],L[...,2])[loin]>14)<.08; k_=np.clip((12-(yy-Yh))/7,0,1)*(pa>0)*(~peau)
    if sobre or i=='gi7':
        if i=='gi7': rouge=loin&(L[...,1]>30); ref=[np.median(L[...,t][rouge]) for t in range(3)]; clair=ref[0]; k_=k_*np.clip((12-L[...,2])/10,0,1)*(L[...,0]<60)
        L=np.dstack([np.where(L[...,0]<clair*.86,L[...,0]+(clair*.86-L[...,0])*.8*k_,L[...,0]),L[...,1]+(ref[1]-L[...,1])*.9*k_,L[...,2]+(ref[2]-L[...,2])*.9*k_]); q=cv2.cvtColor(np.float32(L),cv2.COLOR_LAB2RGB)*255; pg=np.where((k_>.01)[...,None],np.clip(q,0,255),pg)
    # l'ombre de l'ancien ourlet, sur la cheville ou le cuir : avec une jupe ou un short, c'était une bande sombre ; la clarté de ce qui est juste dessous
    t_=yy-Yh; L=lab(np.float32(np.clip(pg,0,255))); f_=lambda v,sx: cv2.GaussianBlur(np.float32(v),(0,0),sigmaX=sx,sigmaY=.01)
    for cl in (True,False):
        q=(pa>.6)&(peau==cl); r_=q&(t_>=8)&(t_<=14); n_=r_.sum(0); 
        if n_.max()<3: continue
        n1=f_(np.float32(n_)[None],4.)+f_(np.float32(n_)[None],14.)*.02+1e-6; R_=[((f_(np.float32((L[...,k]*r_).sum(0))[None],4.)+f_(np.float32((L[...,k]*r_).sum(0))[None],14.)*.02)/n1)[0] for k in range(3)]; ok=n1[0]>.05
        k_=np.clip((8.5-t_)/6,0,1)*q*ok[None,:]; man=np.maximum(0,R_[0][None,:]*(.93+.03*np.clip(t_/8,0,1))-L[...,0]); fo=np.clip(man/6,0,1); L[...,0]+=man*k_*.9; L[...,1]+=(R_[1][None,:]-L[...,1])*k_*fo*.8; L[...,2]+=(R_[2][None,:]-L[...,2])*k_*fo*.8
        if cl: Rm=np.dstack([np.broadcast_to(R_[k][None,:],(H,W)) for k in range(3)]); e_=np.clip((np.linalg.norm(L-Rm,axis=2)-9)/5,0,1)*k_*(L[...,0]>Rm[...,0]-4); L+=(Rm-L)*e_[...,None]*.9   # (et ses miettes)
    q=np.clip(cv2.cvtColor(np.float32(L),cv2.COLOR_LAB2RGB)*255,0,255); pg=np.where(((t_<9)&(pa>.6))[...,None],q,pg)
    y0=int(Yh.min())-14; b=np.zeros((H,W,3),np.float32); b[240:]=np.float32(c[640:1280,:600,:3]); pose_calque(o,(b,a2),(pg,pa),max(690,y0)); return o
def ensemble(i,n):
    """ses propres vêtements, l'un sur l'autre (comme dans l'appli)"""
    B_=np.zeros((H,W,4),np.float32); B_[240:]=np.float32(n[640:1280,:600]); C_=np.zeros((H,W,4),np.float32); C_[240:]=np.float32(n[640:1280,600:1200]); C_[:690]=0; X_,Y_=(B_,C_) if i in NUES else (C_,B_); al=Y_[...,3:]/255; ab=X_[...,3:]/255*(1-al); t_=al+ab; return np.dstack([(Y_[...,:3]*al+X_[...,:3]*ab)/np.maximum(t_,1e-3),t_*255])
from chevilles import chevilles
if __name__=='__main__':
    ids=[a for a in sys.argv[1:] if a in IDS] or IDS; R=[]; T=[]; CH=[]
    for i in ids:
        c=lis(A+f'{i}-c.webp'); F=lis(A+f'{i}.webp'); m=lis(A+f'{i}-m.webp')
        m2,nc=chevilles(i,F,m) if i not in NUES else (m,0)
        if nc: m=m2; CH.append((i,nc)); Image.fromarray(m).save(A+f'{i}-m.webp','WEBP',lossless=True,quality=100,method=6,exact=True) if 'ecrire' in sys.argv else None
        if i in NUES: n=separe_nues(i,c,F,m); LI=[(L_[0][0],L_[-1][0],np.array([y for _,y in L_])) for L_ in TIGES[i]]
        else: n,LI,d,_=ourlet(i,c,F); n=separe(i,n,F,m,LI)
        mix=ensemble(i,n); yb=min(float(l[2].min()) for l in LI if l[2] is not None); zv=(np.mgrid[0:H,0:W][0]>yb-12)&(F[...,3]>250); e=np.abs(mix[...,:3]-F[...,:3]).max(-1); R.append((int(((mix[...,3]<237)&zv).sum()),i,int(((e>40)&zv).sum())))
        if 'ecrire' in sys.argv: garde(A+f'{i}-c.webp',n)
        else: Image.fromarray(n).save(TRAVAIL+f'ou_{i}.png')
        y1=max(int(l[2].max()) for l in LI if l[2] is not None); b=(170,y1-54,430,y1+16)
        for w in (c,n):
            im=Image.fromarray(w).crop((0,640,600,1280)); g=Image.new('RGBA',(600,880),(60,37,144,255)); g.alpha_composite(im,(0,240)); t=g.convert('RGB').crop(b).resize((466,125),Image.LANCZOS); ImageDraw.Draw(t).text((3,3),i,fill='yellow',stroke_width=2,stroke_fill='black'); T.append(t)
    print('chevilles :',CH); print('jours (px) :',sorted(R,reverse=True)[:40]); h=128
    for p in range(0,len(T),44): L_=T[p:p+44]; N=Image.new('RGB',(4*469,-(-len(L_)//4)*h)); [N.paste(t,((k%4)*469,(k//4)*h)) for k,t in enumerate(L_)]; N.save(TRAVAIL+f'out/ou{p//44}.jpg',quality=92)
    print(-(-len(T)//44))
