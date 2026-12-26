"""Premier masque des trois figurines « Deux tresses » : rouge = peau, vert = cheveux, bleu = zone (mêmes codes que les autres)."""
import os; from pathlib import Path; ICI=Path(__file__).resolve().parent; TRAVAIL=os.environ.get('TRESSES','/tmp/decoupes/tresses'); os.makedirs(TRAVAIL+'/w/m',exist_ok=True); os.makedirs(TRAVAIL+'/petits',exist_ok=True); os.chdir(TRAVAIL)
import cv2,numpy as np,sys,re,os
from PIL import Image
from scipy import ndimage as nd
W,H=600,880; Y,X=np.mgrid[0:H,0:W]; REP=str(ICI.parents[2])+'/'
def lab(r): return cv2.cvtColor(np.float32(r)/255,cv2.COLOR_RGB2LAB)
EL=lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
er=lambda m,r: cv2.erode(np.uint8(m),EL(r),borderValue=1)>0
di=lambda m,r: cv2.dilate(np.uint8(m),EL(r))>0
def gros(m,k): l,n=nd.label(m,structure=np.ones((3,3))); s=nd.sum(m,l,range(1,n+1)) if n else []; return np.isin(l,[q+1 for q in range(n) if s[q]>=k])
def poly(P): q=np.zeros((H*4,W*4),np.uint8); cv2.fillPoly(q,[np.int32((np.array(P,float)+.5)*4)],255); return cv2.resize(q,(W,H),interpolation=cv2.INTER_AREA)/255.
def plein(f): ix=nd.distance_transform_edt(f[...,3]<200,return_distances=False,return_indices=True); return f[ix[0],ix[1],:3]
ELAST={'fi8':[[(165,432),(170,430.5),(178,430),(186,431),(193,433),(198,436),(199,441),(198,445),(198,450),(196,452),(188,450),(178,448.5),(168,449),(165,451),(164,447),(163.5,441),(163.5,435)],
 [(404,436),(412,434),(422,431.5),(430,431.5),(436,433),(439,437),(438.5,441),(439,447),(437,452),(430,450.5),(422,450.5),(413,452),(406,454),(404.5,448),(403.5,441)]],
 'fa7':[[(190,402.5),(196,401),(205,401),(213,402.5),(218,404.5),(219.5,409),(219,414),(217,418.5),(209,416.5),(200,416),(193,416.5),(190,417.5),(188,413),(187.7,407)],
 [(386,404),(391,401),(399,399.5),(406,400),(412,401.5),(414.5,405),(415,410),(413.5,415),(409,415),(402,415),(394,416),(388,418),(385.5,414),(385,409)]],
 'f20':[[(192,413.5),(198,412),(206,412),(214,413),(219.5,415.5),(221,420),(220.5,425),(218,429.5),(210,428),(202,427),(194,428),(191.5,426),(190,421),(190,416)],
 [(388,414),(394,411.5),(402,410),(410,410.5),(416,412),(418,416),(417.5,421),(416,425),(410,425),(402,425.5),(394,427),(389,429),(386.5,425),(386,419)]]}
NON={'fi8':[[(200.5,434),(232,446),(232,462),(210,470),(203,458),(198,452),(199.5,443)],[(403,434),(368,447),(370,462),(393,470),(401,458),(406,455.5),(403.5,446)]],
 'fa7':[[(226.5,425),(245,425),(245,470),(217,470),(224,460),(228.5,455),(226,444)],[(375,425),(355,425),(355,470),(384,470),(376,459),(375.5,452),(377,440)]],
 'f20':[[(229,440),(240,440),(240,467),(232,468),(226,482),(218,486),(219,478),(227,468),(228,458)],[(374,440),(362,440),(362,467),(371,468),(377,482),(384,486),(383,477),(378,470),(375.5,462)]]}
SOUL={'fi8':764,'fa7':790,'f20':795}
def faire(i,vue=True):
    f=np.array(Image.open(f'w/{i}.png')); P=plein(f); G=np.dstack([cv2.GaussianBlur(P[...,k],(0,0),1.3) for k in range(3)]); L=lab(G); Lf=lab(P); C=np.hypot(L[...,1],L[...,2]); h=np.degrees(np.arctan2(L[...,2],L[...,1])); op=f[...,3]>=8; men={'fi8':.378,'fa7':.326,'f20':.333}[i]*H
    el=np.max([poly(p) for p in ELAST[i]],0); ecou=men+190 if i=='fi8' else men+200
    che=op&(L[...,0]<60)&(h>30)&(h<78)&(C>5)|(op&(L[...,0]<26)&(Y<men+190)); che&=(Y<ecou)&(el<.5)
    G2=lab(np.dstack([cv2.GaussianBlur(P[...,k],(0,0),2.6) for k in range(3)])); C2=np.hypot(G2[...,1],G2[...,2]); dx=np.abs(X-300)
    # une oreille à l'ombre, le cou : plus clairs et plus orangés que les cheveux
    peau_=(G2[...,0]>51)&(C2>30.5)&(Y>150)&(Y<men+2)&(dx>90)&(dx<165)
    peau_=gros(cv2.morphologyEx(np.uint8(peau_),cv2.MORPH_OPEN,EL(5))>0,500); che&=~peau_; che&=~((Y>men)&(dx<62))
    che&=np.max([poly(p) for p in NON[i]],0)<.5
    # la couette, sous l'élastique
    (xa,xb,ya,yb)={'fi8':(142,208,448,512),'fa7':(170,229,415,467),'f20':(174,234,426,480)}[i]; cou_=((X>=xa)&(X<=xb))|((X>=600-xb)&(X<=600-xa)); che&=~((Y>ya)&~(cou_&(Y<=yb)))
    if i=='f20': che&=~((Y>men+60)&(L[...,0]>52))
    b_=(Y>ya); che=np.where(b_,cv2.morphologyEx(np.uint8(che&(L[...,0]<57)),cv2.MORPH_OPEN,EL(3))>0,che)
    # le visage : rien n'y est des cheveux (yeux, cils, sourcils, bouche)
    n,et,st,ce=cv2.connectedComponentsWithStats(np.uint8(che)); garde=np.zeros_like(che)
    for q in range(1,n):
        x,y,w,hh,a=st[q]
        if a<260: continue
        if y>40 and y+hh<men and 180<ce[q][0]<420 and a<9000: continue   # un œil, un sourcil
        garde|=et==q
    che=cv2.morphologyEx(np.uint8(garde),cv2.MORPH_CLOSE,EL(3))>0
    # un reflet dans une mèche est encore des cheveux ; le visage, lui, est un grand trou
    trou,nt=nd.label(op&~che&(el<.5)); s=nd.sum(np.ones((H,W)),trou,range(1,nt+1)); che|=np.isin(trou,[q+1 for q in range(nt) if s[q]<700]); che&=op
    pe=op&~che&(el<.5)&(L[...,0]>45)&(h>40)&(h<80)&(C>16)&(C<52)&(Lf[...,1]>4)
    if i=='f20': pe&=(Y<700)
    hab=op&~che&(el<.5)&(Y>men-6)
    pe=gros(cv2.morphologyEx(np.uint8(pe),cv2.MORPH_OPEN,EL(2))>0,400); 
    if i!='fi8': pe&=~((Y>men+48)&(Y<535))
    # le visage entier, trous bouchés
    tete=np.zeros((H,W),bool); l,_=nd.label(pe&(Y<men+4)); k=l[int(men-40),300]; tete=nd.binary_fill_holes(cv2.morphologyEx(np.uint8(l==k),cv2.MORPH_CLOSE,EL(4))>0)&~che&(Y<men+4)
    pe|=tete; pe&=~((Y>SOUL[i]-4)&(C<16))
    # les yeux : l'iris (noir), son blanc ; les sourcils ; le trait de la bouche
    noir=tete&(Lf[...,0]<30); l,n=nd.label(cv2.morphologyEx(np.uint8(noir),cv2.MORPH_OPEN,EL(6))>0); s=nd.sum(np.ones((H,W)),l,range(1,n+1)); o2=np.argsort(s)[-2:]+1; yeux=[]
    ir=np.zeros((H,W),bool); bl=np.zeros((H,W),bool)
    for q in sorted(o2,key=lambda q:nd.center_of_mass(l==q)[1]):
        cy,cx=nd.center_of_mass(nd.binary_fill_holes(l==q)); r=np.sqrt(nd.binary_fill_holes(l==q).sum()/np.pi); yeux.append((cx,cy,r)); d=np.hypot(X-cx,Y-cy)
        ir|=(d<r+1.5)&(Lf[...,0]<45); bl|=(d<r*1.42)&(np.hypot(Lf[...,1],Lf[...,2])<14)&(Lf[...,0]>62)
    oeil=nd.binary_fill_holes(cv2.morphologyEx(np.uint8(ir|bl),cv2.MORPH_CLOSE,EL(3))>0)
    dy=yeux[1][0]-yeux[0][0]; ey=(yeux[0][1]+yeux[1][1])/2; ex=(yeux[0][0]+yeux[1][0])/2
    so=np.zeros((H,W),bool); Lm=np.median(Lf[tete&~di(oeil,6)],0)
    for cx,cy,r in yeux:
        b=tete&(np.abs(X-cx)<dy*.30)&(Y>cy-dy*.62)&(Y<cy-r*1.35)&(L[...,0]<Lm[0]-13); b=gros(cv2.morphologyEx(np.uint8(b),cv2.MORPH_OPEN,EL(1))>0,90)
        l,n=nd.label(b)
        if n: s=nd.sum(np.ones((H,W)),l,range(1,n+1)); b=l==(int(np.argmax(s))+1)
        so|=di(b,1)
    bo=tete&(np.abs(X-ex)<dy*.25)&(Y>ey+dy*.30)&(Y<ey+dy*.72)&(L[...,0]<Lm[0]-15); bo=gros(bo,30)
    m=np.zeros((H,W,3),np.uint8); m[...,0][pe&op]=255; m[...,1][che]=255; m[...,0][che]=0
    bas=op&~che&~pe&(L[...,2]<-4)&(Y>men+90)&(Y<SOUL[i]+22); bas=cv2.morphologyEx(np.uint8(bas),cv2.MORPH_CLOSE,EL(5))>0
    z=np.zeros((H,W),int); reste=op&~che&~pe; z[reste]=np.where(Y[reste]<men+175,10,20); z[reste&bas]=20; 
    # une couture, un bouton : avec l'étoffe qui l'entoure
    l,n=nd.label(reste&~bas&(Y>men+60)&(Y<SOUL[i]))
    for q in range(1,n+1):
        c=l==q
        if c.sum()<500: b_=di(c,2)&~c&reste; z[c]=20 if (bas&b_).sum()>b_.sum()*.5 else 10
        else: z[c]=10
    z[reste&(Y>=SOUL[i])&~bas]=38; z[reste&bas]=20; z[el>=.5]=50; m[el>=.5,:2]=0
    z[(pe|che)&(el<.5)]=0
    # un filet trop fin pour être une étoffe : à ce qui est juste à côté (le bras, la jupe, la couette)
    mat=np.where(m[...,0]>0,1,np.where(m[...,1]>0,2,z)); ok=np.zeros((H,W),bool)
    for c in (1,2,10,20,38,50): q=mat==c; ok|=q&(cv2.morphologyEx(np.uint8(q),cv2.MORPH_OPEN,EL(3 if c==10 else 2))>0) if c!=50 else q
    if i=='fi8': ok&=~((mat==10)&(Y>492))
    ix=nd.distance_transform_edt(~(ok&op),return_distances=False,return_indices=True); mat=np.where(op,mat[ix[0],ix[1]],0)
    if i=='f20': mat=np.where((mat==10)&(Lf[...,0]<55)&(Y>men+150),20,mat) if False else mat
    if i=='f20': mat=np.where((mat==10)&(Lf[...,0]<55)&(Y>men+150)&di(bas,3),20,mat)
    pe=mat==1; che=mat==2; m[...,0]=pe*255; m[...,1]=che*255; z=np.where(mat>2,mat,0); m[...,2]=z
    m[oeil&~ir]=0; m[ir]=(0,0,255); m[so]=(0,0,85); m[bo]=(0,0,170); m[~op]=0
    print(i,'yeux',[tuple(round(v,1) for v in q) for q in yeux],'sourcils',int(so.sum()),'bouche',int(bo.sum()),'peau',int((m[...,0]>0).sum()),'cheveux',int((m[...,1]>0).sum()))
    return f,m,yeux
if __name__=='__main__':
    v=Image.new('RGB',(1800,880))
    for k,i in enumerate(('fi8','fa7','f20')):
        f,m,_=faire(i); os.makedirs('w/m',exist_ok=True); Image.fromarray(m).save(f'w/m/{i}-m.png')
        c=np.zeros((H,W,3),np.uint8); c[m[...,0]>0]=(255,170,120); c[m[...,1]>0]=(60,170,60); z=m[...,2]
        for a,b in ((10,(90,140,255)),(20,(20,50,140)),(38,(240,240,90)),(50,(255,60,200)),(85,(120,40,0)),(170,(255,0,0)),(255,(0,0,0))): c[z==a]=b
        c[(f[...,3]>=8)&(m.sum(2)==0)]=(255,255,255); v.paste(Image.fromarray(c),(k*600,0))
    v.save('w/masq.png')
