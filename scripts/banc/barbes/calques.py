"""Les calques des seize : tête (cheveux, visage, bijoux) | haut avec ses bras et son cou // bas | chaussures (et, au-dessus de la ligne 690, les cheveux derrière les épaules)."""
from masques import *
from pymatting import estimate_foreground_ml
A=REP+'public/art/persos/hd/'; LI=690
TEN={a:[float(x) for x in q] for a,*q in re.findall(r"^\s+(\w+): \{ oh: ([\d.]+), om: ([\d.]+), ct: ([\d.]+)",open(REP+'src/lib/tenues.ts').read(),re.M)}
POI={a:[float(x) for x in b.split(',')] for a,b in re.findall(r"^\s+(\w+): \[([^\]]+)\]",open(REP+'src/lib/mains.ts').read(),re.M)}
COURTES=(); LONGUES=(); RIDEAU={}
# ce que sa barbe cache du haut : les épaules rejoignent l'encolure (à gauche ; à droite, le reflet, axe 300)
SOUS={'h21':[(196,346),(206,338),(222,327),(240,317),(256,309),(270,303),(284,310),(300,314)],'h22':[(196,342),(210,333),(226,322),(242,313),(256,306),(270,300),(284,307),(300,311)],'gm10':[(190,356),(206,345),(222,335),(240,325),(256,317),(270,311),(284,318),(300,322)]}
BAS={'h21':416,'h22':404,'gm10':424}
def fl(I,w,s): b=cv2.GaussianBlur(np.float32(w),(0,0),s); return np.dstack([cv2.GaussianBlur(np.float32(I[...,c]*w),(0,0),s) for c in range(I.shape[2])])/np.maximum(b,1e-4)[...,None]
def fond_(I,sur,s0=5):
    o=fl(I,sur,s0); w=cv2.GaussianBlur(np.float32(sur),(0,0),s0); ix=nd.distance_transform_edt(w<.06,return_distances=False,return_indices=True); o=o[ix[0],ix[1]]; return np.dstack([cv2.GaussianBlur(np.float32(o[...,c]),(0,0),4) for c in range(3)])
def grain(I,src):
    x0,y0,x1,y1=src; h=I-np.dstack([cv2.GaussianBlur(np.float32(I[...,c]),(0,0),4.5) for c in range(3)]); w,hh=x1-x0,y1-y0; tri=lambda v,n: np.where((v//n)%2==0,v%n,n-1-v%n); return h[y0+tri(Y,hh),x0+tri(X,w)]
def garde(a,p,q=94): a=a.copy(); a[a[...,3]==0]=0; Image.fromarray(a).save(p,'WEBP',quality=q,method=6,alpha_quality=90)
def carre(z,w,h,y0,y1,x0=235,x1=365):
    """un rectangle d'étoffe bien net, sans bouton"""
    b=(-1,None)
    for y in range(int(y0),int(y1)-h,6):
        for x in range(x0,x1-w,5):
            q=z[y:y+h,x:x+w].mean()
            if q>b[0]: b=(q,(x,y,x+w,y+h))
    return b[1]
def rideau(i,P,G,al,men):
    """ses cheveux continuent derrière ses épaules : le reflet de ceux qu'on voit, à l'ombre"""
    r=RIDEAU[i]; bas_=np.interp(np.arange(W),*zip(*r['y'])); x0,x1=r['x']; dev=(G>.97)&(al>.97); dev=er(gros(dev,400),2); y0=int(men-24); im=np.zeros((H,W,3),np.float32); ok=np.zeros((H,W),bool); e=np.zeros((H,W),np.float32)
    cx=300; bg=np.full(H,np.nan); bd_=np.full(H,np.nan)
    for y in range(y0,min(LI,int(bas_.max())+4)):
        q=np.nonzero(dev[y])[0]; g=q[q<cx-34]; d=q[q>cx+34]
        if len(g)>5: bg[y]=g.max()
        if len(d)>5: bd_[y]=d.min()
    P2=np.where(dev[...,None],P,fl(P,dev,3)).astype(np.float32); yy=np.float32(Y)
    for cote,b in ((1,bg),(-1,bd_)):
        k=np.nonzero(~np.isnan(b))[0]
        if not len(k): continue
        b=nd.gaussian_filter1d(np.interp(np.arange(H),k,b[k]),4); d=(X-b[:,None])*cote; larg=34.; t=np.mod(d,2*larg); t=np.where(t>larg,2*larg-t,t); src=np.float32(b[:,None]-cote*(t+1)); q=np.dstack([cv2.remap(P2[...,c],src,np.float32(np.minimum(yy,k.max()-2)),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE) for c in range(3)])
        u=d>=-3
        if not np.isnan(bg).all() and not np.isnan(bd_).all(): u&=((X<=cx) if cote>0 else (X>cx))
        im=np.where((u&~ok)[...,None],q,im); e=np.where(u&~ok,d,e); ok|=u
    f=1-.42*np.clip(e/30,0,1); im=im*f[...,None]; ok&=(X>=x0)&(X<=x1)&(Y>=y0)&(Y<=bas_[None]); 
    # il ne dépasse jamais la silhouette de la figurine
    ok&=er(al>.5,1); a=cv2.GaussianBlur(np.float32(ok),(0,0),.9)*al; a[LI:]=0; return im,a
def faire(i,vue=True):
    f=np.array(Image.open(T+f'w/{i}.png')); m=np.array(Image.open(A+f'{i}-m.webp').convert('RGB')).astype(np.float32); al=f[...,3]/255.; P=np.float32(plein(f)); R,G,B=m[...,0]/255,m[...,1]/255,m[...,2]; men=menton(i); e=VI[i]['e']; mo=VI[i]['mo']; bij=np.where((B>=46)&(B<56),1.,0); G=np.where(bij>0,0,G)
    B0=np.where((R<.5)&(G<.5),B,0); d=(e[2]-e[0])*W; cx=(mo[0]+(e[0]+e[2])/2)/2*W; u=np.clip(np.abs(np.arange(W)-cx)/(1.45*d),0,1); lx,_,rx,_,lw=POI[i]; yw=max(POI[i][1],POI[i][3]); oh=TEN[i][0]*H; ct=TEN[i][2]*H
    # le menton : sous une longue barbe, on ne le voit pas ; sous un bouc, une ligne douce d'une joue à l'autre
    long_=i in SOUS; x0,x1=(256,344) if i=='h23' else (270,330); info=f'{i} menton {men:.0f}'; dl=0; xs=np.arange(x0,x1+1)
    arc=np.where((np.arange(W)>=x0-4)&(np.arange(W)<=x1+4),338-12.*((np.arange(W)-300)/48.)**2,men+60) if i=='h23' else np.full(W,men+60.); visage=cv2.GaussianBlur(np.float32(np.clip(arc[None]-Y+.5,0,1)),(0,0),.6)*(Y<men+12)
    oeil=(B>=80)|((R<.02)&(G<.02)&(B==0)&(Y<men-20)&(al>.9)); face=np.clip(R+oeil,0,1)*(visage if i=='h23' else np.float32(Y<men+24)); tete=np.clip(np.maximum(G,bij)+face,0,1); tete=np.where((G>.02)&(Y<540),np.maximum(tete,G),tete); tete=np.where((Y<men-22)&(al>.02)&~((B0>=9.5)&(B0<16)),1,tete); tete=np.where(Y>540,0,tete)
    F,_=estimate_foreground_ml(P.astype(np.float64)/255,tete.astype(np.float64),return_background=True); F=np.where((tete>.02)[...,None],F,P/255); at=tete*al
    pur=(tete>.97)&(al>.97); near=fl(P,pur,1.8)/255; bz=(Y>men-26)&(G>.02)&(R<.3); k=(np.clip((.985-tete)/.25,0,1)*bz)[...,None]; F=F*(1-k)+near*k; # le bord du menton : la couleur de sa joue, jamais celle du col ; une ligne nette
    joue=(R>.97)&(G<.02)&(Y<arc[None]-1)&(al>.97)&(Y>men-70); dj=nd.distance_transform_edt(er(joue|((G>.5)),1)); bas_j=(Y>men-24)&(R>.02)&(G<.35); k=(np.clip((dj+1.5)/3,0,1)*bas_j)[...,None]; F=F*(1-k)+fl(P,er(joue,3),2.2)/255*k
    op_=ouv((at>.5)&(G<.35),6); at=np.where(bas_j&(Y>men-16),at*np.clip(cv2.GaussianBlur(np.float32(di(op_|(G>.3),1)),(0,0),.8)*1.6,0,1),at)
    if i=='h23': at=np.where(Y>330,at*np.clip(44.5-np.abs(X-300),0,1),at)   # (contre le cou, une mèche perdue)
    at*=di(gros(at>.5,300),2); Tt=np.dstack([F*255,at*255])
    # le haut
    zh=(B0>=9.5)&(B0<16); peau=(R>.5); bras=peau&(Y>men+60)&(Y<(yw+.09)*H)&(np.abs(X-300)>52); couz=peau&(Y>men-26)&(Y<men+80)&(np.abs(X-300)<66)&~bras
    vu=(zh|bras|couz)&(tete<.03)&(al>.9); zb0=(B0>=16)&(B0<34); contre=di(bras,3)&((B>=16)&(B<34)|(zb0)); torse=zh&(Y>=.75*yw*H) if i in LONGUES else np.zeros_like(zh)
    a_=np.where(tete<.03,(R*(bras|di(bras,3))+couz+zh).clip(0,1),(1-tete)*(di(zh|bras|couz,2)))*al; a_=np.where(contre,R*al,a_)
    # dessous, l'étoffe continue sous les cheveux et sous la joue
    if long_: q=SOUS[i]; pan=poly(q+[(600-x,y) for x,y in q[::-1]]+[(600-q[0][0]+12,BAS[i]+8),(q[0][0]-12,BAS[i]+8)])>.5; pan&=(G>.02)|(R>.02); couz&=False
    et=zh|bras; sj=(R>.5)&(tete>.5)&(Y<men+14); haut_=cv2.dilate(np.uint8(ouv(et,2)),np.ones((11,1),np.uint8),anchor=(0,4))>0; de=nd.distance_transform_edt(~ouv(et,2)); mx=np.zeros((H,W)); 
    for sd in (X<300,X>=300):
        q=np.nonzero(((G>.5)&sd&di(et,3)&(Y>men+20)).any(1))[0]; mx=np.where(sd,4.2*np.clip(((q.max() if len(q) else 0)-Y)/46.,0,1),mx)
    cote_=(de<=np.where(Y>men+6,mx,4))&~sj; sous=((haut_&sj&(not long_))|cote_)&(tete>.02)&(Y>men-22)
    if long_: sous|=pan&(tete>.02)
    # (un bord net et lisse : ni ailette ni escalier)
    un=ouv(et,1)|ouv(et|sous,7); pte=(np.abs(X-300)>70)&(Y>men+30)&(Y<yw*H-14)&(i in RIDEAU); un=np.where(pte,ouv(un,9),un); ds=cv2.GaussianBlur(np.float32(un),(0,0),1.5); ds=np.clip((ds-.5)*2.2+.5,0,1); a_=np.where((tete>.02)&(Y>men-22),np.maximum(np.where(tete<.5,a_,0),ds*al),a_); haut_cou=np.clip(np.minimum(X-x0+1,x1-X+1),0,1.)*(Y>men-26)*(Y<men+30)*(not long_); a_=np.maximum(a_,np.where(Y<arc[None]+3,haut_cou,0))
    if i=='h23': cn=(np.abs(X-300)<=49)&(Y>men-26)&(Y<352)&~zh&((Y<329)|(np.abs(X-300)<44.5)); col=(np.abs(X-300)>=44.5)&(np.abs(X-300)<58)&(Y>=329)&(Y<352)&~er(zh,1); a_=np.where(cn|col,1.,a_)
    src=carre(zh&(np.abs(X-300)>16),44,60,men+66,oh-4) or (240,int(men+70),284,int(men+130)); neuf=fond_(P,vu&zh&~di(tete>.3,6))+grain(P,src)
    if i in COURTES: nb=fond_(P,vu&bras&~di(tete>.3,4))+grain(P,carre(bras,20,40,men+80,yw*H,180,420)); dz,db=nd.distance_transform_edt(~(zh&vu)),nd.distance_transform_edt(~(bras&vu)); neuf=np.where((db<dz)[...,None],nb,neuf)
    ncou=fond_(P,vu&couz&er(couz,2),4)*.97+grain(P,(224,264,248,296) if i=='h23' else (272,int(men)-32,328,int(men)-12))*.8; neuf=np.where(((not long_)&(Y<(men+30 if i!='h23' else 352))&(np.abs(X-(x0+x1)/2)<(x1-x0)/2+4)&((Y<arc[None]+4)|((i=='h23')&(G>.02))))[...,None],ncou,neuf)
    w=np.clip(tete/.06,0,1)*(Y>men-30); w=np.maximum(w,cv2.GaussianBlur(np.float32(di((G>.3)&(Y>men-20),3)&(zh|bras)),(0,0),.8)); w=np.maximum(w,(Y<arc[None]+1.5)*(np.abs(X-(x0+x1)/2)<(x1-x0)/2+3)); w=np.where((G>.02)&(Y>men-26)&(Y<540),1,w)[...,None]; clair=er((zh&(tete<.02)&(R<.02)&(al>.9))|(couz&(tete<.02)&(R>.98)),1); w=np.where(((Y<men+16)&(Y>men-26)&(np.abs(X-300)<125)&~di(clair,1))[...,None],1,w)
    HA=P*(1-w)+neuf*w
    if i=='h23': k=cv2.GaussianBlur(np.float32(cn&((G>.02)|(Y<340)|(np.abs(X-300)>43))),(0,0),.7)[...,None]; HA=HA*(1-k)+ncou*k; k=cv2.GaussianBlur(np.float32(col),(0,0),.6)[...,None]; ec=fond_(P,er(zh,2)&(Y<380)&(np.abs(X-300)>50),3)*.8; HA=HA*(1-k)+ec*k
    kb=(np.clip((1-R)*1.6,0,1)*contre)[...,None]; HA=HA*(1-kb)+fl(P,vu&bras,2.5)*kb
    # le bord d'un bras contre le fond : sa couleur à lui
    if i not in LONGUES:
        bd=di(zh,3)&di(zb0,3)&(R<.03)&(tete<.03); cH=fl(P,zh&~di(zb0,4)&(al>.95),5); cB=fl(P,zb0&~di(zh,4)&(al>.95),5); LH_,LB_,LP=lab(cH.clip(0,255)),lab(cB.clip(0,255)),lab(P); q=np.array([.7,1.,1.4]); v_=(LH_-LB_)*q; t_=(((LP-LB_)*q)*v_).sum(2)/np.maximum((v_*v_).sum(2),20); t_=np.clip((t_-.25)/.55,0,1); dq=nd.distance_transform_edt(zh)-nd.distance_transform_edt(~zh); t_=np.where(dq>2.2,1,np.where(dq<-2.2,0,t_)); t_=cv2.GaussianBlur(np.float32(t_),(0,0),.5)
        a_=np.where(bd,t_*al,a_); kc=(np.clip((1-t_)*1.5,0,1)*bd)[...,None]; HA=HA*(1-kc)+cH*kc
    a_=np.where(pte&~di(un,1),0,a_); a_*=di(gros(a_>.5,600),2); HA=np.dstack([HA,a_*255])
    # le bas : il monte sous le haut, et continue derrière les mains
    zb=zb0.copy(); 
    if i in LONGUES:
        ym=int((yw+.055)*H); q=np.nonzero(((zh|zb0)&~bras)[ym]&(al[ym]>.5))[0]; g0,d0=q.min(),q.max(); zb|=zh&(Y>(yw-.03)*H)&(X>=g0-1)&(X<=d0+1)&~di(bras,3)
    chev=peau&(Y>ct-60)&(np.abs(X-300)<110)&(Y<ct-3); ab=np.where(zb|chev,1.,0)*al; ab=np.where(contre,(1-R)*al,ab); vb=(ab>.97)&~di(bras,3)&(R<.02)&~chev
    if i not in LONGUES: ab=np.where(bd,np.maximum(ab,al*(dq<3)),ab)
    y1=np.nonzero((zb&(np.abs(X-300)<60)).any(1))[0].min(); plus=np.zeros((H,W),bool); lig=np.arange(y1+3,int((yw+.09)*H)+8); g_=np.array([np.nonzero(zb[y]&(al[y]>.5))[0].min() for y in lig],float); d_=np.array([np.nonzero(zb[y]&(al[y]>.5))[0].max() for y in lig],float)
    for s_,v in ((-1,g_),(1,d_)):
        tou=np.array([any((bras|(zh&(Y>y1+3)&(np.abs(X-300)>60)))[y,max(0,min(W-1,int(v[n]+s_*k)))] for k in (3,5)) for n,y in enumerate(lig)]); vv=np.interp(lig,lig[~tou],v[~tou]) if (~tou).sum()>3 else v; v2=np.where(tou,np.maximum(vv,v) if s_>0 else np.minimum(vv,v),v); mx_=np.clip((lig-y1-2)/40*7,0,7) if i not in LONGUES else 9.; v2=nd.gaussian_filter1d(np.clip(v2,v-mx_,v+mx_),3,mode='nearest')
        for n,y in enumerate(lig): xx=(int(round(v2[n])),int(round(v[n]))); plus[y,min(xx):max(xx)+1]=True
    for x in range(int(g_[0])-1,int(d_[0])+2):
        q=np.nonzero(zb[:y1+60,x]&(al[:y1+60,x]>.5))[0]
        if len(q) and i not in LONGUES: plus[max(0,q.min()-34):q.min()+3,x]=True
    dd=nd.distance_transform_edt(zb); cb=carre(zb&(np.abs(X-300)>14)&(~zh if i!='gf8' else zh),40,70,y1+20,y1+170) or (238,640,278,710); nb=fond_(P,er(vb&zb,4))+grain(P,cb)
    if i in LONGUES: lat=np.maximum(np.clip((g0+20-X)/8,0,1),np.clip((X-d0+20)/8,0,1))*(Y<ym+6); wb=np.maximum(lat,(plus&(ab<.97)|di(bras,3)&zb)*1.)
    else: wb=(plus&(ab<.97))|di(zh,4)&(zb|bd)|di(zh|bras,4)&zb|plus&di(zh,5)
    wb=cv2.GaussianBlur(np.float32(wb),(0,0),.7); wb=np.where(~zb,1,np.clip(wb*1.6,0,1))*(~chev)*(Y<ct-30); wb=wb[...,None]; BA=nb*wb+P*(1-wb); ab=np.maximum(ab,cv2.GaussianBlur(np.float32(plus),(0,0),.6)*(Y>y1-34))
    # la hanche : d'une ligne, sans crochet au bord de l'ourlet
    if i not in LONGUES:
        r0,r1=y1-14,y1+30; lim=lambda r: (np.nonzero(ab[r]>.5)[0].min(),np.nonzero(ab[r]>.5)[0].max()); (a0,b0),(a1,b1)=lim(r0),lim(r1)
        for r in range(r0,r1+1): t=(r-r0)/(r1-r0); ga,dr=a0+(a1-a0)*t,b0+(b1-b0)*t; ab[r]*=np.clip(np.arange(W)-ga+1.2,0,1)*np.clip(dr+1.2-np.arange(W),0,1)
    # la cheville descend dans la chaussure
    if chev.sum()>60:
        ys_=int(ct); q=(chev[ys_-10:ys_-4]).sum(0)>=4; q=nd.binary_opening(q,iterations=2); ext=np.zeros((H,W)); ext[ys_-5:ys_+16]=q[None]; ext=cv2.GaussianBlur(np.float32(ext),(0,0),.7); npe=fond_(P,er(chev,1),3); t=((Y>ys_-6)*(ext>0))[...,None]; BA=np.where(t,npe,BA); ab=np.where(Y>ys_-6,np.maximum(ext,ab*(~di((B0>=34)&(B0<46),1))),ab)
    un=cv2.morphologyEx(np.uint8(ab>.5),cv2.MORPH_CLOSE,EL(3))>0; un&=(Y<620)&(np.abs(X-300)>12)|(Y<y1+10); trou_=un&(ab<.95)&er(un,1); BA=np.where(trou_[...,None],nb,BA); ab=np.where(trou_,1,ab); op_=ouv(ab>.5,4); hz=(Y<y1+60); ab=np.where(hz,ab*di(op_,1),ab); ab=ab*di(gros(ab>.5,900),2); BA=np.dstack([BA,ab*255])
    # les chaussures (et le dessus du pied)
    zs=(B0>=34)&(B0<46); pied=peau&(Y>=ct-4)&(np.abs(X-300)<110); aso=np.where(zs|pied|((R>0)&(Y>=ct-4)),1.,0)*al*(Y>LI); ourl=di(zb0,2)&zs; SO=np.where(ourl[...,None],fl(P,zs&~di(zb0,4),3.),P); 
    if i in RIDEAU: rc,ra=rideau(i,P,G,al,men); SO=np.where((Y<LI)[...,None],rc,SO); aso=np.where(Y<LI,ra,aso)
    SO=np.dstack([SO,aso*255])
    at_=np.zeros((1280,1200,4),np.uint8); u8=lambda a: np.uint8(np.clip(np.round(a),0,255)); at_[:640,:600]=u8(Tt)[:640]; at_[:640,600:]=u8(HA)[240:]; at_[640:,:600]=u8(BA)[240:]; at_[640:,600:]=u8(SO)[240:]; p=[int((u8(q)[z,:,3]>40).sum()) for q,z in ((Tt,slice(640,880)),(HA,slice(0,240)),(BA,slice(0,240)),(SO,slice(0,240)))]; print(info,'perdu',p)
    garde(at_,A+f'{i}-c.webp',80); Image.fromarray(at_).save(T+f'w/{i}-c.png'); return at_
if __name__=='__main__':
    I=[a for a in sys.argv[1:] if a in QUI] or list(QUI); n=4; v=Image.new('RGB',(n*600,-(-len(I)//n)*640),(95,70,150))
    for k,i in enumerate(I): p=Image.fromarray(faire(i)).resize((600,640),Image.LANCZOS); v.paste(p,(k%n*600,k//n*640),p)
    v.save(T+'w/atlas.jpg',quality=90)
