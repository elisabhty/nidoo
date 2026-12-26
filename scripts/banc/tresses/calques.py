"""Les calques des trois : tête (cheveux, tresses, élastiques, visage) | haut avec ses bras et son cou // bas | chaussures.
Les tresses tombent DEVANT le haut : derrière elles, l'étoffe (et le bras) est reconstituée, avec son grain."""
import os; from pathlib import Path; ICI=Path(__file__).resolve().parent; TRAVAIL=os.environ.get('TRESSES','/tmp/decoupes/tresses'); os.makedirs(TRAVAIL+'/w/m',exist_ok=True); os.makedirs(TRAVAIL+'/petits',exist_ok=True); os.chdir(TRAVAIL)
from masques import *
from pymatting import estimate_foreground_ml
A=REP+'public/art/persos/hd/'
# l'épaule et la manche (ou le bras) que la tresse de gauche cache ; à droite, le reflet (axe 300)
EPAULE={'fi8':[(262,346),(236,352),(219,361),(206,374),(197,392),(191,414),(187,436),(181,450),(174,470),(168,492),(165,512),(212,512),(232,470),(262,450)],
 'fa7':[(262,306),(240,312),(222,320),(207,331),(195,346),(186,362),(180,378),(174,398),(166,430),(160,470),(262,475)],
 'f20':[(262,322),(238,328),(222,334),(207,342),(195,352),(187,361),(181.5,370),(176.5,384),(171,404),(165,434),(160,480),(262,472)]}
MANCHE={'fi8':[(183,428.5),(200,434.5),(216,440.5),(232,447)]}  # l'ourlet de sa manche courte : dessous, la peau
def fl(I,w,s): b=cv2.GaussianBlur(np.float32(w),(0,0),s); return np.dstack([cv2.GaussianBlur(np.float32(I[...,c]*w),(0,0),s) for c in range(I.shape[2])])/np.maximum(b,1e-4)[...,None]
def fond_(I,sur,trou,s0=5):
    """la couleur (sans grain) sous le trou, prolongée depuis ce qu'on voit"""
    o=fl(I,sur,s0); w=cv2.GaussianBlur(np.float32(sur),(0,0),s0); ix=nd.distance_transform_edt(w<.06,return_distances=False,return_indices=True); o=o[ix[0],ix[1]]; return np.dstack([cv2.GaussianBlur(np.float32(o[...,c]),(0,0),4) for c in range(3)])
def grain(I,sur,trou,src):
    """le grain de l'étoffe, pris dans un rectangle bien net (x0,y0,x1,y1), en miroir au besoin"""
    x0,y0,x1,y1=src; h=I-np.dstack([cv2.GaussianBlur(np.float32(I[...,c]),(0,0),4.5) for c in range(3)]); w,hh=x1-x0,y1-y0; tri=lambda v,n: np.where((v//n)%2==0,v%n,n-1-v%n); return h[y0+tri(Y,hh),x0+tri(X,w)]
def garde(a,p,q=94): a=a.copy(); v_=a[...,3]==0; a[v_]=0; Image.fromarray(a).save(p,'WEBP',quality=q,method=6,alpha_quality=90)
MEN={'fi8':.3806,'fa7':.3262,'f20':.3392}; POI={'fi8':(.2939,.7008,.65,.0733),'fa7':(.3150,.6825,.6236,.075),'f20':(.3064,.6939,.6305,.0733)}
for i in ('fi8','fa7','f20'):
    f=np.array(Image.open(f'w/{i}.png')); m=np.array(Image.open(A+f'{i}-m.webp').convert('RGB')).astype(np.float32); al=f[...,3]/255.; P=np.float32(plein(f)); R,G,B=m[...,0]/255,m[...,1]/255,m[...,2]; men=MEN[i]*H; e=[l for l in open(REP+'src/lib/visages.ts') if l.startswith(f'  {i}:')][0]; e=[float(v) for v in re.search(r'e: \[([^\]]+)',e)[1].split(',')]; mo=[float(v) for v in re.search(r'mo: \[([^\]]+)',[l for l in open(REP+'src/lib/visages.ts') if l.startswith(f'  {i}:')][0])[1].split(',')]
    d=(e[2]-e[0])*W; cx=(mo[0]+(e[0]+e[2])/2)/2*W; u=np.clip(np.abs(np.arange(W)-cx)/(1.45*d),0,1)
    # le menton : la ligne sombre entre le visage et le cou, cherchée près de l'ellipse calculée
    L=lab(P)[...,0]; Ls=cv2.GaussianBlur(L,(0,0),1.2); el=men-.62*d*(1-np.sqrt(1-u**2)); arc=el.copy(); rg=[np.nonzero((al[y]>.5)&(R[y]>.5)&(np.abs(np.arange(W)-300)<60)&(B[y]<1))[0] for y in range(int(men)+2,int(men)+16)]; rg=[q for q in rg if len(q)>20]; cou=min(rg,key=lambda q:q.max()-q.min()); xs=np.arange(cou.min(),cou.max()+1); ys=[]
    for x in xs:
        y0=int(el[x]); s=Ls[y0-14:y0+16,x]; g=np.diff(s); k=int(np.argmin(g)); ys.append(y0-14+k+1)
    dl=float(np.median((np.array(ys)-el[xs])[len(xs)//4:-len(xs)//4])); print(i,'menton calculé',round(men),'écart lu',round(dl,1),'cou',xs[0],xs[-1])
    lu=el+dl; dedans=(np.arange(W)>=xs[0]-6)&(np.arange(W)<=xs[-1]+6); arc=np.where(dedans,lu,men+60)
    visage=cv2.GaussianBlur(np.float32(np.clip(arc[None]-Y+.5,0,1)),(0,0),.6)*(Y<men+12)
    tie=np.max([poly(p) for p in ELAST[i]],0); oeil=(B>=85)|((R<.02)&(G<.02)&(B==0)&(Y<men-20)); face=np.clip(R+np.where((B>=60),1,0)+oeil,0,1)*visage
    tete=np.clip(np.maximum(G,tie)+face,0,1); tete=np.where((Y<men-22)&(al>.02),1,tete); tete=np.where(Y>540,0,tete)
    # les couleurs démêlées au bord des tresses : la mèche d'un côté, l'étoffe de l'autre
    F,Bk=estimate_foreground_ml(P.astype(np.float64)/255,tete.astype(np.float64),return_background=True); F=np.where((tete>.02)[...,None],F,P/255); at=tete*al
    # un bord de mèche : la teinte de ses voisines pleines
    pur=(tete>.97)&(al>.97); near=fl(P,pur,1.6)/255; bz=(Y>men-6)&(np.abs(X-300)>56); k=(np.clip((.985-tete)/.25,0,1)*bz)[...,None]; F=F*(1-k)+near*k; ts=np.clip((tete-.22)/.60,0,1); dur=gros(tete>.6,400); ts*=di(dur,2); at=np.where(bz,ts*al,at)
    at*=di(gros(at>.5,300),2); T=np.dstack([F*255,at*255])
    # le haut
    gau=poly(EPAULE[i]); ep=np.maximum(gau,gau[:,::-1]); zh=((B>=9.5)&(B<16)&(R<.5)); peau=(R>.5)
    lx,rx,yw,lw=POI[i]; bras=peau&(Y>men+60)&(Y<(yw+.09)*H)&((X<(lx+lw*.9)*W)|(X>(rx-lw*.9)*W)) if i=='fi8' else peau&(Y>men+60)&(Y<(yw+.09)*H)&(np.abs(X-300)>70)
    if i=='fi8': bras=peau&(Y>men+60)&(Y<(yw+.09)*H)
    couz=peau&(Y>men-26)&(Y<men+60)&(np.abs(X-300)<70)
    vu=(zh|bras|couz)&(tete<.03)&(al>.9)
    a_=np.where((tete<.03),(np.clip(R,0,1)*(bras|di(bras,3))+couz+zh).clip(0,1),0)*al
    # part de peau des mains contre la jupe ou le pantalon
    contre=di(bras,3)&(B>=16)&(B<34); a_=np.where(contre,R*al,a_)
    cache=(ep>0)&(tete>.0)&(Y<520); sous=np.where(cache,ep,0); a_=np.maximum(a_,sous); a_=np.where((tete>.02)&~(ep>0)&(Y>men+4),np.maximum(a_,(1-tete)*al*(di(zh|bras,3))),a_)
    # le cou monte derrière le menton
    x0,x1=xs[0],xs[-1]; haut_cou=np.clip(np.minimum(X-x0+1,x1-X+1),0,1.)*(Y>men-26)*(Y<men+30); a_=np.maximum(a_,np.where(Y<arc[None]+3,haut_cou,0))
    src={'fi8':(262,392,338,470),'fa7':(250,350,350,450),'f20':(262,360,338,455)}[i]; sp=(235,700,280,750) if i=='fi8' else None
    vh=vu&zh; loin=~di(tete>.3,11); col=fond_(P,vh&loin&(np.abs(X-300)>30),cache,13); gr=grain(P,vh,cache,src); 
    # loin du bord, la teinte de l'étoffe en pleine lumière (contre la tresse, elle est à son ombre)
    cst=np.zeros_like(P)
    for q_ in (X<300,X>=300): cst[q_]=np.median(P[vh&loin&q_&(np.abs(X-300)>(40 if i=='fi8' else 75))],0)
    kd=np.exp(-nd.distance_transform_edt(~vh)/5.)[...,None]; neuf=cst+(fond_(P,vh,cache)-cst)*kd+gr
    if i=='fi8':
        pts=np.array(MANCHE[i],float); yl=np.interp(np.minimum(np.arange(W),599-np.arange(W)),pts[:,0],pts[:,1],left=pts[0,1],right=pts[-1,1]); manche=Y<yl[None]; vb=vu&bras; csb=np.median(P[vb&loin&(Y>520)],0); kb_=np.exp(-nd.distance_transform_edt(~vb)/5.)[...,None]; nb=csb+(fond_(P,vb,cache)-csb)*kb_+grain(P,vb,cache,sp); t=cv2.GaussianBlur(np.float32(manche),(0,0),.7)[...,None]; ombre=1-.22*np.exp(-np.clip(Y-yl[None],0,None)/7.)*(Y>=yl[None]); neuf=neuf*t+nb*ombre[...,None]*(1-t)
    ncou=fond_(P,vu&couz,cache)*.97+grain(P,couz,cache,(280,int(men)+8,320,int(men)+26)); neuf=np.where(((Y<men+30)&(np.abs(X-300)<(x1-x0)/2+4)&(Y<arc[None]+4))[...,None],ncou,neuf)
    w=np.clip((tete-.0)/.06,0,1); w=np.maximum(w,(Y<arc[None]+1.5)*(np.abs(X-300)<(x1-x0)/2+3))[...,None]; HA=P*(1-w)+neuf*w
    # contre la jupe : la main garde sa couleur, pas celle de l'étoffe
    kb=(np.clip((1-R)*1.6,0,1)*contre)[...,None]; HA=HA*(1-kb)+fl(P,vu&bras,2.5)*kb
    # une manche, un bras : bien plus sombre que le reste, c'est l'ombre de la tresse (bras levé, elle faisait une tache)
    base_=np.where(((R>.5)|(cache&~manche))[...,None],csb,cst) if i=='fi8' else cst
    LH1=lab(HA.clip(0,255)); lo=cv2.GaussianBlur(np.float32(LH1[...,0]),(0,0),4.); lb0=lab(np.float32(base_).clip(0,255)); dt_=nd.distance_transform_edt(tete<.3); pres_=np.clip((34-dt_)/14,0,1)*(np.abs(X-300)>66)*np.clip((men+225-Y)/20,0,1)
    pres_=cv2.GaussianBlur(np.float32(pres_),(0,0),2.)*((a_>.4)&(zh|bras|(cache&(ep>.5)))); cible_=lb0[...,0]-3; monte=np.clip(cible_-lo,0,30)*pres_*.85; k_=np.clip(monte/np.maximum(cible_-lo,1),0,1); LH1[...,0]+=monte
    for q in (1,2): lq=cv2.GaussianBlur(np.float32(LH1[...,q]),(0,0),4.); LH1[...,q]+=(lb0[...,q]-lq)*k_
    HA=np.where((pres_>.01)[...,None],np.clip(cv2.cvtColor(np.float32(LH1),cv2.COLOR_LAB2RGB)*255,0,255),HA)
    # le bord entre son haut et son bas : la part de chacun
    zb0=(B>=16)&(B<34)&(R<.5); bd=di(zh,3)&di(zb0,3)&(R<.03)&(tete<.03); cH=fl(P,zh&~di(zb0,4)&(al>.95),5); cB=fl(P,zb0&~di(zh,4)&(al>.95),5); LH_,LB_,LP=lab(cH.clip(0,255)),lab(cB.clip(0,255)),lab(P); v_=(LH_-LB_)*np.array([.7,1.,1.4]); t_=(((LP-LB_)*np.array([.7,1.,1.4]))*v_).sum(2)/np.maximum((v_*v_).sum(2),20); t_=np.clip((t_-.25)/.55,0,1); t_=cv2.GaussianBlur(np.float32(t_),(0,0),.5)
    a_=np.where(bd,t_*al,a_); kc=(np.clip((1-t_)*1.5,0,1)*bd)[...,None]; HA=HA*(1-kc)+cH*kc
    # d'un seul tenant : aucun jour entre ce qu'on voit et ce qu'on reconstitue
    un=((a_>.6)|(cache&(ep>.5))); un=cv2.morphologyEx(np.uint8(un),cv2.MORPH_CLOSE,EL(3))>0; un&=~bd|(t_>.5); a_=np.maximum(a_,np.float32(er(un,1)&~(di(zb0,2)&~di(tete>.02,3))))
    vide=(a_>.5)&~((vu)|(w[...,0]>.5)|bd|contre); HA=np.where(vide[...,None],neuf,HA)
    a_*=di(gros(a_>.5,600),2); HA=np.dstack([HA,a_*255])
    # le bas (et ses jambes nues) : il monte sous le haut, et continue derrière les mains
    zb=(B>=16)&(B<34); jam=peau&(Y>620); ab=np.where(zb|jam,1.,0)*al; ab=np.where(contre,(1-R)*al,ab); vb=(ab>.97)&~di(bras,2)&~di(tete>.05,1)&(R<.02)
    y1=np.nonzero((zb&(np.abs(X-300)<60)).any(1))[0].min(); plus=np.zeros((H,W),bool)
    lig=range(y1+3,int((yw+.09)*H)+8); g_=[];d_=[]
    for y in lig: q=np.nonzero(zb[y]&(al[y]>.5))[0]; g_.append(q.min()); d_.append(q.max())
    g_=np.array(g_,float); d_=np.array(d_,float); ly=np.array(list(lig)); lib=[]
    for s_,v in ((-1,g_),(1,d_)):
        tou=np.array([ (bras|((tete>.3)|(zh&(Y>y1+3))))[y,max(0,min(W-1,int(v[n]+s_*4)))] for n,y in enumerate(ly)]); lib.append(~tou)
        if (~tou).sum()>3: deg=1; vv=np.interp(ly,ly[~tou],v[~tou]); v2=np.where(tou,np.maximum(vv,v) if s_>0 else np.minimum(vv,v),v); 
        else: v2=v
        # la hanche : ce que la main cache suit une ligne douce, au plus 7 pixels plus loin que ce qu'on voit
        mx_=np.clip((ly-y1-6)/40*7,0,7); v2=nd.gaussian_filter1d(np.clip(v2,v-mx_,v+mx_),3,mode='nearest')
        for n,y in enumerate(ly): xx=(int(round(v2[n])),int(round(v[n]))); plus[y,min(xx):max(xx)+1]=True
    for x in range(int(g_[0])-1,int(d_[0])+2):
        q=np.nonzero(zb[:y1+60,x]&(al[:y1+60,x]>.5))[0]
        if len(q): plus[max(0,q.min()-34):q.min()+3,x]=True
    srcb={'fi8':(238,560,290,640),'fa7':(235,600,290,690),'f20':(235,600,290,690)}[i]; nb=fond_(P,er(vb&zb,4),plus)+grain(P,vb,plus,srcb); wb=((plus&(ab<.97))|di(zh|bras,2)&zb)[...,None]; BA=np.where(wb,nb,P); ab=np.maximum(ab,cv2.GaussianBlur(np.float32(plus),(0,0),.6)*(Y>y1-34)); 
    if i=='fi8':
        # la jambe descend dans la chaussette
        ys_=int(.8682*H); q=(al[ys_-8]>.9)&(R[ys_-8]>.9); ext=np.zeros((H,W)); ext[ys_-4:ys_+26]=q[None]; ext=cv2.GaussianBlur(np.float32(ext),(0,0),.7); npe=fond_(P,jam&(R>.98)&(Y<ys_-4),ext>0)+grain(P,jam,ext>0,(235,700,280,750)); t=((Y>ys_-5)*(ext>0))[...,None]; BA=np.where(t,npe,BA); ab=np.where(Y>ys_-5,ext,ab)
    un=cv2.morphologyEx(np.uint8(ab>.5),cv2.MORPH_CLOSE,EL(3))>0; un&=(Y<620)&(np.abs(X-300)>12)|(Y<y1+10); trou_=un&(ab<.95)&er(un,1); BA=np.where(trou_[...,None],nb,BA); ab=np.where(trou_,1,ab)
    ab=ab*di(gros(ab>.5,900),2); BA=np.dstack([BA,ab*255])
    # les chaussures
    zs=(B>=34)&(B<46); aso=np.where(zs,1-R*(i=='fi8'),0)*al; aso=np.where(Y<LI,0,aso) if (LI:=690) else aso; kS=(np.clip(R*1.5,0,1)*zs*(i=='fi8'))[...,None]; SO=P*(1-kS)+fl(P,zs&(R<.02),2.5)*kS
    ourl=di(zb,2)&zs; SO=np.where((ourl&(i!='fi8'))[...,None],fl(P,zs&~di(zb,4),3.),SO); SO=np.dstack([SO,aso*255])
    at_=np.zeros((1280,1200,4),np.uint8); u8=lambda a: np.uint8(np.clip(np.round(a),0,255))
    at_[:640,:600]=u8(T)[:640]; at_[:640,600:]=u8(HA)[240:]; at_[640:,:600]=u8(BA)[240:]; s_=u8(SO); s_[:690]=0; at_[640:,600:]=s_[240:]; print('  perdu',int((u8(T)[640:,:,3]>40).sum()),int((u8(HA)[:240,:,3]>40).sum()),int((u8(BA)[:240,:,3]>40).sum()))
    garde(at_,A+f'{i}-c.webp',80); Image.fromarray(at_).save(f'w/{i}-c.png')
v=Image.new('RGB',(3600,1280),(95,70,150))
for k,i in enumerate(('fi8','fa7','f20')): p=Image.open(f'w/{i}-c.png'); v.paste(p,(k*1200,0),p)
v.resize((1980,704),Image.LANCZOS).save('w/atlas.jpg',quality=92)
