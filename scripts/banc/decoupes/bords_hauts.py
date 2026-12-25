"""bords_hauts.py [voir|ecrire] [id…] : le calque de son propre haut (et de son cou), là où ses cheveux le bordent : ses morceaux perdus reviennent
(le masque dit la part de tissu de chaque pixel), sans moustaches ni créneaux. On le voit sous une veste."""
from chemins import *
import sys
from bords_calques import *
# à la main : un doigt de joue resté entre le cou et l'ombre ; un trou de cheveux dans le tissu
OTER={'f10':[(329.5,284),(337,284),(337,297),(334.5,299),(330.5,296.5)],'fa3':[(337,276),(348,276),(346,289),(343.5,294),(340.5,292),(337.5,286)]}
TISSU={'f10':[(333,298.5),(338,300),(344,303),(344,311),(337,310),(334,304)]}
# à la main : le creux du col sous une barbe, repeint trop clair ou en marches : celui du dessin
DESSIN={'h05':[[(249,319),(256,313),(273,313),(273,334),(262,335),(254,328)],[(333,313),(345,313),(352,319),(347,327),(340,333),(333,334)]],
 'h14':[[(248,315),(277,319),(284,347),(272,347),(262,337),(252,328)],[(319,319),(336,317),(354,312),(354,327),(347,337),(330,347),(319,347)]]}
def pol(P): g=np.zeros((880*4,600*4),np.uint8); cv2.fillPoly(g,[np.int32(np.round(np.array(P)*4))],255); return cv2.resize(g,(600,880),interpolation=cv2.INTER_AREA)[240:]>127
def haut(i,c,f,m):
    o=c.copy(); q=o[:640,600:1200]; a0=np.float32(q[...,3])/255; g=np.float32(q[...,:3]); F=f[240:]; M=m[240:]; yy,xx=np.mgrid[240:880,0:600]; cx=MO[i][0]*W; tete=np.zeros((640,600),np.float32); tete[:400]=np.float32(c[240:640,:600,3])/255
    # le menton, colonne par colonne : le bas de la peau du visage
    vis=(tete>.5)&(M[...,0]>120); bas=np.where(vis.any(0),640-np.argmax(vis[::-1],axis=0)+240,0); ch=bas[int(cx)-20:int(cx)+20].max()
    if not ch: return o,0
    bande=(yy>ch-16)&(yy<ch+92)&(np.abs(xx-cx)<165); w=np.clip(cv2.GaussianBlur(np.float32(bande),(0,0),3.)*2-1,0,1)
    tissu=(F[...,3]>200)&~vis&(((M[...,2]>=10)&(M[...,2]<46))|(M[...,0]>0)|(M[...,2]==50))&(yy>np.where(bas>0,bas,ch)-1); part=np.where(tissu,1-M[...,1]/255.,0)*(bande); part=np.where(part<.25,0,part)
    lb,n=ndimage.label((part>.5)|(a0>.5)); tenus=np.unique(lb[(a0>.5)&(yy>ch+20)]); part=np.where(np.isin(lb,tenus[tenus>0]),part,0)
    a=np.maximum(a0,part)
    # le cou : sa largeur, mesurée juste sous le menton ; au-delà, un bout de joue resté là (un crochet clair) s'en va
    peau=(M[...,0]>120)&tissu; L=[]
    for y_ in range(int(ch)+5,int(ch)+14):
        r_=peau[y_-240]; xc=int(cx); 
        if y_-240>=640 or not r_[xc-3:xc+4].any(): continue
        xl=xc
        while xl>1 and (r_[xl-1] or r_[xl-2]): xl-=1
        xr=xc
        while xr<597 and (r_[xr+1] or r_[xr+2]): xr+=1
        L.append((xl,xr))
    if L:
        xl,xr=np.median([q_[0] for q_ in L]),np.median([q_[1] for q_ in L])
        if 36<xr-xl<130:
            C=lab(g); teinte=np.median(C[(yy>ch+4)&(yy<ch+12)&(np.abs(xx-cx)<18)&(a0>.9)],axis=0) if ((yy>ch+4)&(yy<ch+12)&(np.abs(xx-cx)<18)&(a0>.9)).sum()>20 else None
            if teinte is not None: hors=(yy<ch+11)&((xx<xl-1)|(xx>xr+1))&(np.abs(xx-cx)<100)&~((M[...,2]>=10)&(M[...,2]<46)&(M[...,1]<90)&tissu)&(np.abs(np.degrees(np.arctan2(C[...,2],C[...,1])-np.arctan2(teinte[2],teinte[1])))<28)&(np.hypot(C[...,1],C[...,2])>9)&(C[...,0]>teinte[0]*.45); a=np.where(hors,0,a)
    if i in OTER: a=np.where(pol(OTER[i]),0,a)
    b=cv2.morphologyEx(np.uint8(a>.5),cv2.MORPH_CLOSE,EL(5)); b2=cv2.morphologyEx(b,cv2.MORPH_OPEN,EL(9)); cou=(np.abs(xx-cx)<46)&(yy>ch-16); b=np.where(cou,b,b2)*(~pol(OTER[i]) if i in OTER else 1); lb,n=ndimage.label(b); k=ndimage.sum(np.ones(lb.shape),lb,range(1,n+1)) if n else []; b=np.where(np.isin(lb,[z+1 for z in range(n) if k[z]>900]),1,0)
    S=cv2.GaussianBlur(np.float32(b),(0,0),1.35); s=np.clip((S-.5)*2.25+.5,0,1); an=a0*(1-w)+s*w; an=np.where(F[...,3]<128,np.minimum(an,np.maximum(a0,F[...,3]/255.)),an)
    an=np.where((yy<ch+6)&(S<.25),0,an)   # (ni moustache)
    # la couleur : celle du dessin partout où il n'y a pas un cheveu mêlé ; sinon la sienne ; au bord, celle d'à côté
    sur=(a0>.97)&(cv2.distanceTransform(np.uint8(a0>.97),cv2.DIST_L2,5)>1.6); vrai=(part>.97)&(cv2.erode(np.uint8(part>.97),np.ones((3,3)))>0); base=np.where(vrai[...,None],np.float32(F[...,:3]),g); sur&=~((part<=.97)&(part>.02)&tissu); ok=sur|vrai; ok&=~pol(TISSU[i]) if i in TISSU else True; ix=ndimage.distance_transform_edt(~ok,return_distances=False,return_indices=True); P=base[ix[0],ix[1]]; P=np.dstack([cv2.GaussianBlur(np.float32(P[...,k_]),(0,0),.7) for k_ in range(3)]); z=(w>.05); gn=np.where((ok&z)[...,None],base,np.where(z[...,None],P,g)); gn=g*(1-w[...,None])+gn*w[...,None]
    if i=='gm4':   # l'encolure peinte sous sa barbe, en escalier
        me=np.float32(cv2.medianBlur(np.ascontiguousarray(np.uint8(np.clip(np.round(gn),0,255))),7)); kz=cv2.GaussianBlur(np.float32((yy>346)&(yy<376)&(np.abs(xx-300)<26)),(0,0),2.)[...,None]; gn=gn*(1-kz)+me*kz
    # des points clairs entre le cou et le tissu (un reste du fond, plus clair que l'un et que l'autre) : la médiane d'autour
    LG=lab(np.float32(np.clip(gn,0,255))); G8=np.uint8(np.clip(np.round(LG[...,0]*2.55),0,255)); med=cv2.medianBlur(np.ascontiguousarray(G8),11)/2.55; mx=cv2.dilate(np.uint8(med*2.55),np.ones((9,9)))/2.55
    pe=(M[...,0]>200)&~vis&(an>.5); ti=(M[...,2]>=10)&(M[...,2]<46)&(an>.5); lis_=(cv2.dilate(np.uint8(pe),EL(9))>0)&(cv2.dilate(np.uint8(ti),EL(9))>0)&(yy>ch+4)&(yy<ch+70)&(np.abs(xx-cx)<75)
    pts=lis_&(LG[...,0]>mx+5)&(LG[...,0]>med+12)&(an>.4); 
    if pts.any(): pd_=cv2.GaussianBlur(np.float32(cv2.dilate(np.uint8(pts),np.ones((3,3)))),(0,0),.5)[...,None]; Mb=np.float32(cv2.medianBlur(np.ascontiguousarray(np.uint8(np.clip(np.round(gn),0,255))),9)); gn=gn*(1-pd_)+Mb*pd_
    # au creux entre le cou et le tissu, le calque s'était éclairci (l'ombre et le noir des cheveux ôtés) : l'ombre du dessin revient
    LF=lab(np.float32(F[...,:3])); cr=lis_&(LG[...,0]>LF[...,0]+9)&(an>.4)&(F[...,3]>200)&(i not in BARBE);   # (sous une barbe, c'est elle qui fait noir)
    kc=np.clip(cv2.GaussianBlur(np.float32(cv2.morphologyEx(np.uint8(cr),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))),(0,0),.6)*1.3,0,1)*lis_; gn=gn*(1-kc[...,None])+np.float32(F[...,:3])*kc[...,None]
    haut.points=int(pts.sum()+cr.sum())
    for P_ in DESSIN.get(i,[]): kd=np.clip(cv2.GaussianBlur(np.float32(pol(P_)),(0,0),1.1),0,1)[...,None]; gn=gn*(1-kd)+np.float32(F[...,:3])*kd
    q[...,:3]=np.uint8(np.clip(np.round(gn),0,255)); q[...,3]=np.uint8(np.round(np.clip(an,0,1)*255)); return o,int((np.abs(an-a0)>.3).sum())
if __name__=='__main__':
    ids=[a for a in sys.argv[1:] if a in IDS] or IDS; R=[]
    for i in ids:
        if i not in MO: continue
        c=lis(A+f'{i}-c.webp'); f=lis(A+f'{i}.webp'); m=lis(A+f'{i}-m.webp'); n,d=haut(i,c,f,m); R.append((d,i)); T_=globals().setdefault('PTS',[]); T_.append((haut.points,i)) if haut.points else None
        if 'ecrire' in sys.argv: garde(A+f'{i}-c.webp',n)
        else: Image.fromarray(n).save(TRAVAIL+f'hp_{i}.png')
    print('points clairs :',sorted(globals().get('PTS',[]),reverse=True)); R.sort(reverse=True); print(R)
