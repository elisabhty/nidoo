"""Premier masque des seize : rouge = peau, vert = cheveux, bleu = zone (mêmes codes que les autres)."""
import cv2,numpy as np,sys,re,os,json
from PIL import Image
from scipy import ndimage as nd
from decoupe import QUI
W,H=600,880; Y,X=np.mgrid[0:H,0:W]; REP=str(__import__('pathlib').Path(__file__).resolve().parents[3])+'/'; T=__import__('os').environ.get('BARBES','/tmp/decoupes/barbes/')  # (là où l'on travaille : rien dans le dépôt)
def lab(r): return cv2.cvtColor(np.float32(r)/255,cv2.COLOR_RGB2LAB)
EL=lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
er=lambda m,r: cv2.erode(np.uint8(m),EL(r),borderValue=1)>0
di=lambda m,r: cv2.dilate(np.uint8(m),EL(r))>0
ouv=lambda m,r: cv2.morphologyEx(np.uint8(m),cv2.MORPH_OPEN,EL(r))>0
fer=lambda m,r: cv2.morphologyEx(np.uint8(m),cv2.MORPH_CLOSE,EL(r))>0
def gros(m,k): l,n=nd.label(m,structure=np.ones((3,3))); s=nd.sum(m,l,range(1,n+1)) if n else []; return np.isin(l,[q+1 for q in range(n) if s[q]>=k])
def poly(P): q=np.zeros((H*4,W*4),np.uint8); cv2.fillPoly(q,[np.int32((np.array(P,float)+.5)*4)],255); return cv2.resize(q,(W,H),interpolation=cv2.INTER_AREA)/255.
def forme(P,L):
    if isinstance(P,dict) and 'c' in P: x,y,a,b=P['c']; return (((X-x)/a)**2+((Y-y)/b)**2<=1).astype(float)
    if isinstance(P,dict): return (poly(P['p'])>.5)*(L[...,2]>24)*(L[...,0]>38)*1.
    return poly(P)
COU={'b7':[(249,430),(251,434),(259.6,439),(279.8,448.5),(301,454.7),(331,448.5),(346,439),(351,434),(352,430)],'gm7':[(258,331),(261,335),(278,358),(302.6,381.7),(327.6,354),(341,336),(343,331)],'fi9':[(272,345),(271.7,354),(264.5,361.5),(270,369),(280,376),(303,383.5),(331,374),(340.5,366),(339.5,357),(331,351),(331,345)],'f21':[(276,285),(275,300),(270,311),(266,320),(275,329.6),(289.6,334.6),(306,335.8),(323,333),(334,325),(338.8,318),(333,306.7),(330,296),(330,285)],
 'fa8':[(275,280),(274,293),(267,306),(282,320),(298,336),(303,336),(318,322),(333,308),(331,293),(328,280)],
 'gi8':[(266,348),(265,358),(262.5,363),(271,372.5),(285,378),(302,380),(321,378),(334,371),(339.6,361),(338,348)],
 'gm8':[(266,318),(268,327),(285,345),(300,361),(316,345),(333,327),(336,318)],'gm9':[(267,328),(270,343),(284,361),(300,378),(316,361),(333,343),(335,328)],
 'gf9':[(268,335),(268,343),(262.5,354.6),(274,365),(299,368),(324,366),(337,357.5),(337,342),(335,335)],
 'b8':[(258,398),(262.5,406),(275,416),(289.6,422),(304,429),(321,422),(337.5,415),(349,406),(352,398)]}
BRAS={'gi8':[[(140,478),(165.5,477),(182.5,483),(197.5,488.7),(211.5,492.5),(210,497),(205.5,520),(202,543),(199.5,560),(203,570),(207,580),(180,600),(140,600)],[(460,470),(434,475),(417.5,482),(400,488.7),(388,491.5),(389,500),(392.7,517.5),(395.7,535),(398.9,550),(399.8,560),(396.5,570),(391.5,580),(420,600),(460,600)]],
 'gi9':[[(140,474),(163,475),(185,482),(208,488),(210,489),(207.5,505),(203.5,525),(200,547),(197.5,563),(199,575),(180,600),(140,600)],[(470,470),(440.5,474),(422.5,480),(399,487),(400.7,505),(403,525),(405.2,545),(406.4,557),(405,567.5),(400.5,576),(420,600),(470,600)]]}
CHIGNON={'gf7':[(172,283),(173,300),(180,316),(197,332),(225,335),(233,329),(251,321),(262,318),(240,318),(215,306),(190,285)],
 'gf8':[(376,300),(392,294),(410,275),(416,268),(436,262),(448,275),(450,290),(445,305),(430,318),(405,325),(385,322),(370,318)]}
CTM={'gm10':803}
def plein(f): ix=nd.distance_transform_edt(f[...,3]<200,return_distances=False,return_indices=True); return f[ix[0],ix[1],:3]
VI=json.load(open(T+'visages-all.json'))
def menton(i): e,mo=VI[i]['e'],VI[i]['mo']; return (mo[1]+((e[2]-e[0])*300/440)*.42)*H
# jusqu'où descendent les cheveux, et où (rien : la tête seulement)
LONGS={}
BIJOU={}; SOURCIL={}; BRAS={}; CHIGNON={}
COU={'h23':[(256,322),(256,336),(258,345),(268,356),(285,370),(292,376),(308,376),(320,367),(335,355),(343,343),(344,322)]}
CHEMISE={'gm10':[(277,417),(284,420),(292,421),(303,420),(312,418),(323,416),(300,450)]}   # sous sa barbe blanche, un tee-shirt presque de la même couleur
# jusqu'où descend la barbe
POIGNET={'h21':564,'h22':560,'gm10':570,'h23':566}   # où s'arrêtent les manches
BARBE={'h21':402,'h22':392,'gm10':425,'h23':349}
def forme(P,L):
    if isinstance(P,dict) and 'c' in P: x,y,a,b=P['c']; return (((X-x)/a)**2+((Y-y)/b)**2<=1).astype(float)
    if isinstance(P,dict): return (poly(P['p'])>.5)*(L[...,2]>24)*(L[...,0]>38)*1.
    return poly(P)
COU={'b7':[(249,430),(251,434),(259.6,439),(279.8,448.5),(301,454.7),(331,448.5),(346,439),(351,434),(352,430)],'gm7':[(258,331),(261,335),(278,358),(302.6,381.7),(327.6,354),(341,336),(343,331)],'fi9':[(272,345),(271.7,354),(264.5,361.5),(270,369),(280,376),(303,383.5),(331,374),(340.5,366),(339.5,357),(331,351),(331,345)],'f21':[(276,285),(275,300),(270,311),(266,320),(275,329.6),(289.6,334.6),(306,335.8),(323,333),(334,325),(338.8,318),(333,306.7),(330,296),(330,285)],
 'fa8':[(275,280),(274,293),(267,306),(282,320),(298,336),(303,336),(318,322),(333,308),(331,293),(328,280)],
 'gi8':[(266,348),(265,358),(262.5,363),(271,372.5),(285,378),(302,380),(321,378),(334,371),(339.6,361),(338,348)],
 'gm8':[(266,318),(268,327),(285,345),(300,361),(316,345),(333,327),(336,318)],'gm9':[(267,328),(270,343),(284,361),(300,378),(316,361),(333,343),(335,328)],
 'gf9':[(268,335),(268,343),(262.5,354.6),(274,365),(299,368),(324,366),(337,357.5),(337,342),(335,335)],
 'b8':[(258,398),(262.5,406),(275,416),(289.6,422),(304,429),(321,422),(337.5,415),(349,406),(352,398)]}
BRAS={'gi8':[[(140,478),(165.5,477),(182.5,483),(197.5,488.7),(211.5,492.5),(210,497),(205.5,520),(202,543),(199.5,560),(203,570),(207,580),(180,600),(140,600)],[(460,470),(434,475),(417.5,482),(400,488.7),(388,491.5),(389,500),(392.7,517.5),(395.7,535),(398.9,550),(399.8,560),(396.5,570),(391.5,580),(420,600),(460,600)]],
 'gi9':[[(140,474),(163,475),(185,482),(208,488),(210,489),(207.5,505),(203.5,525),(200,547),(197.5,563),(199,575),(180,600),(140,600)],[(470,470),(440.5,474),(422.5,480),(399,487),(400.7,505),(403,525),(405.2,545),(406.4,557),(405,567.5),(400.5,576),(420,600),(470,600)]]}
CHIGNON={'gf7':[(172,283),(173,300),(180,316),(197,332),(225,335),(233,329),(251,321),(262,318),(240,318),(215,306),(190,285)],
 'gf8':[(376,300),(392,294),(410,275),(416,268),(436,262),(448,275),(450,290),(445,305),(430,318),(405,325),(385,322),(370,318)]}
CTM={'gm10':803}
def plein(f): ix=nd.distance_transform_edt(f[...,3]<200,return_distances=False,return_indices=True); return f[ix[0],ix[1],:3]
VI=json.load(open(T+'visages-all.json'))
def menton(i): e,mo=VI[i]['e'],VI[i]['mo']; return (mo[1]+((e[2]-e[0])*300/440)*.42)*H
# jusqu'où descendent les cheveux, et où (rien : la tête seulement)
LONGS={'f21':(470,None),'fa8':(372,None),'fi9':(470,(334,500)),'fi10':(520,None),'gf7':(352,(120,235)),'gf8':(338,(365,480))}
BIJOU={'fi9':[{'p':[(276,40),(362,40),(362,80),(276,80)],'test':'jaune'}],
 'fi10':[[(157,105),(163,107),(164.5,110),(167,120),(170.5,130),(172,140),(170,148),(165,151.5),(160,152),(155,149),(151,141),(148,130),(147,121),(149,112),(152,107)],[(442,109),(447,110),(451,115),(453,123),(452,133),(449,143),(445,152),(441,155),(437,154),(433,149),(431,142),(431,137),(434,130),(437,121),(438,112)]],
 'gf8':[{'c':[174.5,265.5,9.8,10]},{'c':[427.5,260.5,9.8,10]}]}
# un sourcil noir sous une frange noire : relevé à la loupe
SOURCIL={'f21':[[(218,168),(223,158.5),(233,151),(246,148),(260,148),(264.5,152.5),(264,158.5),(253,159),(240,159.5),(228,163),(220,169)]],
 'h20':[[(208,187),(213,174),(223.5,166),(242,161),(263,162.5),(264.5,174),(249,176),(228.6,178.5),(216.7,182),(210,188)]],
 'fa8':[[(218,154.5),(225.5,146),(242,141.5),(258.5,140.5),(260.5,148.5),(245,150),(228.5,153)],[(339,142.5),(351,139),(367.5,142),(380,150.5),(382,155.5),(367.5,150.5),(351,148.5),(341,149)]],
 'fi9':[[(213,227),(222.5,213),(238,207),(259,207.5),(260.5,217),(242,218.5),(226.5,221.5),(217,227.5)],[(341,208),(357,206.5),(371,209),(381.5,216),(387.5,224.5),(370.5,218.5),(357,216),(342,216)]],
 'gi8':[[(199.5,213),(206.5,199),(220.5,190),(236,186.7),(251.5,188),(253.5,198),(236,200),(217.5,202),(205,208.5)]],
 'gi9':[[(203,204),(211,188),(225,179),(244.5,176.7),(255,179),(256,189),(236.5,189),(219.5,192),(207.5,201.5)]],
 'ga7':[[(224,183.5),(229.5,174.5),(242.6,170.7),(255.5,171.2),(262.5,178),(261.5,183),(248,182),(235.4,183)],[(341.5,182),(348.5,171.7),(361.7,169.5),(376.5,172.8),(388,182.5),(372.6,181.5),(358,180.5),(347,183)]]}
UNE={}
def bas_visage(i,f,m,P):
    """la ligne du menton, d'une joue à l'autre : lue contre le vide (ou ses cheveux) sur les côtés, contre le cou au milieu, et suivie entre les deux là où un col la touche"""
    from scipy.interpolate import PchipInterpolator
    R=m[...,0]>127; G=m[...,1]>127; al=f[...,3]>127; men=menton(i); e=VI[i]['e']; mo=VI[i]['mo']; d=(e[2]-e[0])*W; cx=(mo[0]+(e[0]+e[2])/2)/2*W; c=np.arange(W)
    L=cv2.GaussianBlur(lab(P)[...,0],(0,0),1.2); el=men-.62*d*(1-np.sqrt(1-np.clip(np.abs(c-cx)/(1.45*d),0,1)**2)); ys=[]; xs=np.arange(int(cx-22),int(cx+23))
    for x in xs: y0=int(el[x]); s_=L[y0-14:y0+16,x]; ys.append(y0-14+int(np.argmin(np.diff(s_)))+1)
    dl=float(np.median(np.array(ys)-el[xs])); pts={x:el[x]+dl for x in xs}
    for x in range(int(cx-1.25*d),int(cx+1.25*d)):
        if abs(x-cx)<34: continue
        q=np.nonzero(R[int(men-70):int(men+8),x])[0]
        if not len(q): continue
        y=int(men-70)+q.max()
        if y<men+3 and not al[y+2:y+5,x].any() or (y<men-2 and G[y+2:y+5,x].all()): pts[x]=y+.5
    k=np.array(sorted(pts)); v=np.array([pts[x] for x in k]); keep=np.ones(len(k),bool)
    # (la courbe ne fait que descendre vers le milieu)
    for a in (-1,1):
        o=np.argsort((k-cx)*a); lim=-1e9
        for q in o[::-1]:
            if (k[q]-cx)*a<24: break
            if v[q]<lim-1.5: keep[q]=False
            lim=max(lim,v[q])
    k,v=k[keep],v[keep]; g=PchipInterpolator(k,v)(np.clip(c,k.min(),k.max())); vis=np.zeros(W,bool); vis[k]=True; return g,vis,dl
def faire(i):
    f=np.array(Image.open(T+f'w/{i}.png')); P=plein(f); G=np.dstack([cv2.GaussianBlur(P[...,k],(0,0),1.5) for k in range(3)]); L=lab(G); Lf=lab(P); C=np.hypot(L[...,1],L[...,2]); op=f[...,3]>=8; men=menton(i); v=VI[i]; e=v['e']; mo=v['mo']
    ex,ey,dy=(e[0]+e[2])/2*W,(e[1]+e[3])/2*H,(e[2]-e[0])*W
    med=lambda x0,y0,x1,y1: np.median(P[int(y0):int(y1),int(x0):int(x1)].reshape(-1,3),0)
    sk=med(ex-dy*.16,ey+dy*.02,ex+dy*.16,ey+dy*.2); 
    # la couleur du haut de sa tête
    top=np.nonzero(op[:,300])[0].min(); ch=med(270,top+14,330,top+46) if i!='fi9' else med(250,100,330,130)
    torse=med(225,455,285,515); jambe=med(250,680,280,730); pied=med(250,850,285,866)
    def proto(c,ks): return [np.clip(np.array(c)*k,0,255) for k in ks]
    PR={'P':proto(sk,(1.12,1,.86,.72,.58,.46)),'C':proto(ch,(1.25,1,.8,.6)),'H':proto(torse,(1.15,1,.8,.6,.42)),'B':proto(jambe,(1.15,1,.8,.6,.42)),'S':proto(pied,(1.1,1,.8,.6))}
    def dist(k): 
        o=np.full((H,W),1e9)
        for c in PR[k]: l=lab(np.float32(c)[None,None])[0,0]; d=(L-l)*np.array([.45,1.,1.]); o=np.minimum(o,(d*d).sum(2))
        return np.sqrt(o)
    dP,dC,dH,dB,dS=[dist(k) for k in 'PCHBS']; dx=np.abs(X-300); d3=np.array([dP,dC,dH,dB,dS])
    # l'ourlet du haut : la première ligne, au milieu, qui ressemble plus au bas
    mil=slice(272,329); r=np.median(dB[:,mil],1)<np.median(dH[:,mil],1); 
    if i in UNE: hem=int(UNE[i]*H)
    else: q=[y for y in range(500,760) if r[y:y+8].all()]; hem=q[0] if q else 600
    if i=='gm7': hem-=0
    # le haut des chaussures, jambe par jambe
    cts=[]
    for x0,x1 in ((235,290),(312,367)):
        q=[y for y in range(760,850) if (np.median(dS[y:y+6,x0:x1],1)<np.median(dB[y:y+6,x0:x1],1)).all()]; cts.append(q[0] if q else 805)
    ct=min(cts)
    ymax,bx=LONGS.get(i,(int(men-4),None))
    che=op&(dC<dP)&(Y<ymax); 
    if i not in LONGS or i in ('gf7','gf8'): che&=(Y<men-2)|(bx is not None)&(X>=(bx or (0,0))[0])&(X<=(bx or (0,0))[1])
    hz=(Y>men-4); che&=~(hz&((dH<dC)|(dx<34)|((dB<dC)&(Y>hem-20)))); 
    if bx is not None: che&=(Y<men-4)|((X>=bx[0])&(X<=bx[1]))
    if i[:2] in ('gf','gm'): che&=(C<20)&(L[...,0]>30)
    else: che&=(L[...,0]<44)
    # la barbe : des cheveux jusque sur le pull
    Cf=np.hypot(Lf[...,1],Lf[...,2]); yb=BARBE[i]
    if i=='gm10': che=op&(Y<yb)&(C<22)&(L[...,0]>48)&(dC<dP)&(dC<dH)
    elif i=='h23': che=op&(Y<yb)&(L[...,0]<47)&(dC<dP)&((Y<men-26)|(dC<dH))&~((Y>324)&(dx>50))&~((Y>333)&(dx>37)); che|=op&(Y<215)&(L[...,0]<60)&(L[...,2]<27)&(nd.distance_transform_edt(op)<12)
    else: che=op&(Y<yb)&(L[...,0]<(27 if i=='h22' else 40))&(C<20)&(dC<dP)&(dC<dH)
    if i in CHEMISE: che&=~(poly(CHEMISE[i])>.5)
    srcl=np.zeros((H,W),bool)
    for p in SOURCIL.get(i,[]): srcl|=poly(p)>.5
    che&=~srcl
    # yeux, sourcils et bouche : au milieu du visage, ce ne sont pas des mèches
    n,et,st,ce=cv2.connectedComponentsWithStats(np.uint8(che)); garde=np.zeros_like(che)
    for q in range(1,n):
        x,y,w,hh,a=st[q]
        if a<200: continue
        if y>ey-dy*.62 and y+hh<ey+dy*.30 and abs(ce[q][0]-ex)<dy*.85 and a<dy*dy*.7: continue
        if a<700 and not(y<ey-dy*.9): continue
        garde|=et==q
    che=fer(garde,2); trou,nt=nd.label(op&~che); s=nd.sum(np.ones((H,W)),trou,range(1,nt+1)); che|=np.isin(trou,[q+1 for q in range(nt) if s[q]<260]); che&=op&~srcl
    if i=='gm8': che&=~((Y>ey-dy*.75)&(Y<ey+dy*.3)&(np.abs(X-ex)<dy*.80)); che|=(X>238)&(X<366)&(Y>240)&(Y<288)&(L[...,0]>52)&(C<24)
    # la peau
    pe=op&~che&(dP<np.minimum(dH,np.minimum(dB,dS)))&(dP<16); pe&=~((Y>men+(74 if i=='gf8' else 58))&(dx<60)&(Y<hem-6)&(i not in UNE)); 
    if i in UNE: pe&=~((Y>men+24)&(dx<80)); pe&=~(Y>ct-60)
    else: pe&=~((Y>hem+4)&(dx<72)&(Y<ct-14))
    pe&=~((Y>=.69*H)&(Y<ct-16)&(dx<95)); pe=gros(ouv(pe,2),130)
    pe&=~((Y>men+(52 if i=='h23' else 2))&(Y<POIGNET[i])); pe&=~((Y>=men-4)&(Y<POIGNET[i])&(dx>62)); pe&=(Y<700)
    tete=np.zeros((H,W),bool); l,_=nd.label(pe&(Y<men+4)); k=l[int(ey+dy*.3),int(ex)]
    if not k: k=np.bincount(l[int(ey):int(men),int(ex-40):int(ex+40)].ravel())[1:].argmax()+1
    tete=nd.binary_fill_holes(fer(l==k,4))&~che&(Y<men+4); pe|=tete; haute=op&~che&~pe&(Y<men-8); pe|=haute&(C>14); che|=haute&(C<=14)&~srcl
    if i in COU:
        c_=poly(COU[i])>.5; zc=(Y>men-4)&(Y<men+62)&(dx<76); pe=np.where(zc,(c_|(tete&(Y<men+3)))&op&~che,pe)>0; che&=~(zc&(dx<42))
    if i in ('gm8','b8'): cl=(Y>men-16)&(Y<men+4)&(dx>26)&(dx<120)&(L[...,0]>(70 if i=='gm8' else 72))&((C<20) if i=='gm8' else (L[...,1]<9)); cl=gros(ouv(cl,1),12); pe&=~cl; tete&=~cl
    for q in BRAS.get(i,[]): pe|=(poly(q)>.5)&op&~che
    if i in CHIGNON: c_=(poly(CHIGNON[i])>.5)&op&~(tete&(dP<9)); che|=c_&~((dH<dC-6)&(C>16)); pe&=~che
    noir=tete&(Lf[...,0]<32); l,n=nd.label(ouv(noir,6)); s=nd.sum(np.ones((H,W)),l,range(1,n+1)); o2=np.argsort(s)[-2:]+1; yeux=[]; ir=np.zeros((H,W),bool); bl=ir.copy()
    for q in sorted(o2,key=lambda q:nd.center_of_mass(l==q)[1]):
        pl=nd.binary_fill_holes(l==q); cy,cx=nd.center_of_mass(pl); rr=np.sqrt(pl.sum()/np.pi); yeux.append((cx,cy,rr)); d=np.hypot(X-cx,Y-cy); ir|=(d<rr+1.5)&(Lf[...,0]<45); bl|=(d<rr*1.42)&(np.hypot(Lf[...,1],Lf[...,2])<16)&(Lf[...,0]>60)
    oeil=nd.binary_fill_holes(fer(ir|bl,3)); oeil&=~((np.hypot(L[...,1],L[...,2])>17)&(L[...,0]>36)&~ir); oeil=ouv(oeil,2); Lm=np.median(Lf[tete&~di(oeil,6)],0); so=np.zeros((H,W),bool)
    for cx,cy,rr in yeux:
        b=(tete|((i[:2] in('gm','gf'))&(np.abs(X-cx)<dy*.32)&op))&(np.abs(X-cx)<dy*.34)&(Y>cy-dy*.66)&(Y<cy-rr*1.35)
        if i[:2] in ('gf','gm'): b&=(np.hypot(L[...,1],L[...,2])<.62*np.hypot(Lm[1],Lm[2]))&~che
        else: b&=(L[...,0]<Lm[0]-15)
        b=gros(ouv(b,1),70); l,n=nd.label(b,structure=np.ones((3,3)))
        if n: s=nd.sum(np.ones((H,W)),l,range(1,n+1)); b=l==(int(np.argmax(s))+1)
        so|=di(b,1)&~di(che,1) if not (srcl&(np.abs(X-cx)<dy*.34)).any() else False
    so|=srcl
    bo=tete&(np.abs(X-ex)<dy*.27)&(Y>ey+dy*.30)&(Y<ey+dy*.74)&(L[...,0]<Lm[0]-14)
    l,n=nd.label(bo,structure=np.ones((3,3)))
    if n: s=nd.sum(np.ones((H,W)),l,range(1,n+1)); bo=l==(int(np.argmax(s))+1)
    bo&=False
    reste=op&~che&~pe; z=np.zeros((H,W),int); z[reste]=np.where(Y[reste]<hem,10,np.where(Y[reste]<ct,20,38))
    if i not in UNE:
        b_=reste&(np.abs(Y-hem)<34)&(dx<118); hb=fer(ouv(b_&(dH<dB),2),3); z[b_]=np.where((hb&(Y<hem+30))[b_],10,20) if i!='gm7' else np.where(Y[b_]<hem,10,20)
        # (les manches descendent plus bas que l'ourlet)
        z[reste&(Y>=hem)&(Y<men+300)&(dH<dB)&(dx>62)&(Y<.69*H)]=10
    q=(Y>POIGNET[i]+3)&(Y<700)&(dx>92)&(z==10); pe|=q; z[q]=0
    if i in CTM: ct=CTM[i]; z[reste&(z>=20)]=np.where(Y[reste&(z>=20)]>=ct,38,20); z[reste&(Y>=804)&(L[...,0]>90)&(i=='ga7')]=38
    b_=reste&(np.abs(Y-ct)<30)&(i not in CTM); sb=ouv(b_&(dS<dB),2); z[b_]=np.where((sb|(Y>ct+24))[b_],38,20)
    bij=np.zeros((H,W))
    for p in BIJOU.get(i,[]): bij=np.maximum(bij,forme(p,L))
    if i=='fi9': bij=nd.binary_fill_holes(fer(bij>.5,2)).astype(float)
    k20=gros(z==20,1500); z[(z==20)&~k20]=10
    mat=np.where(pe,1,np.where(che,2,z)); mat=np.where((bij>=.5)&op,50,mat); ok=np.zeros((H,W),bool)
    for c in (1,2,10,20,38,50): q=mat==c; ok|=(gros(ouv(q,2),60) if c not in (2,50) else q)
    ok|=tete; ix=nd.distance_transform_edt(~(ok&op),return_distances=False,return_indices=True); mat=np.where(op,mat[ix[0],ix[1]],0); pe=mat==1; che=mat==2
    m=np.zeros((H,W,3),np.uint8); m[...,0]=pe*255; m[...,1]=che*255; m[...,2]=np.where(mat>2,mat,0); m[oeil&~ir]=0; m[ir]=(0,0,255); m[so]=(0,0,85); m[bo]=(0,0,170); m[~op]=0
    print(i,'ourlet',hem,'chaussures',cts,'menton',round(men),'sourcils',int(so.sum()),'bouche',int(bo.sum()),'cheveux',int(che.sum()),'peau',int(pe.sum())); return f,m,dict(hem=hem,ct=ct,yeux=yeux,men=men)
def couleurs(f,m):
    c=np.zeros((H,W,3),np.uint8); r=m[...,0:1]/255.; g=m[...,1:2]/255.; z=m[...,2]; q=np.full((H,W,3),255.)
    for a,b in ((10,(90,140,255)),(20,(20,50,140)),(30,(0,200,200)),(38,(240,240,90)),(50,(255,60,200)),(85,(120,40,0)),(170,(255,0,0)),(255,(0,0,0))): q[z==a]=b
    o=r*np.array([255,170,120])+g*np.array([60,170,60])+np.clip(1-r-g,0,1)*q; o[f[...,3]<8]=0; return np.uint8(o.clip(0,255))
if __name__=='__main__':
    ids=[a for a in sys.argv[1:] if a in QUI] or list(QUI); v=Image.new('RGB',(8*245,2*360))
    for k,i in enumerate(ids): f,m,_=faire(i); Image.fromarray(m).save(T+f'w/m/{i}-m.png'); v.paste(Image.fromarray(couleurs(f,m)).resize((245,360)),(k%8*245,k//8*360))
    v.save(T+'w/masq.png')
