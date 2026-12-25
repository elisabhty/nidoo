"""cols_habits.py [voir|ecrire] [habit…] : l'encolure des vêtements de la boutique. La peau du cou y était un masque oui/non, tracé de travers (le polo
fonçait avec la peau, le col du chemisier gardait deux bouts de cou bruns, la capuche des franges). Ici : une part par pixel, et l'intérieur du col refait."""
from chemins import *
import sys
import numpy as np,cv2,os
from PIL import Image
from scipy import ndimage
from fraicheur import garde
T=DEPOT+'public/art/tenue/'; O0=TRAVAIL+'avant/tenue/'
lis=lambda p: np.array(Image.open(p).convert('RGBA'))
lab=lambda a: cv2.cvtColor(np.float32(a)/255,cv2.COLOR_RGB2LAB)
def rgb(L): return np.clip(cv2.cvtColor(np.float32(L),cv2.COLOR_LAB2RGB)*255,0,255)
def couv(P,h,w,z=8):
    """combien chaque pixel est couvert par le polygone (points au quart de pixel, centre du pixel = +0,5)"""
    g=np.zeros((h*z,w*z),np.uint8); cv2.fillPoly(g,[np.int32(np.round(np.array(P,float)*z))],255); return cv2.resize(g,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def courbe(P,n=14):
    """Catmull-Rom sur les points d'un bord"""
    P=[np.array(p,float) for p in P]; P=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; R=[]
    for a,b,c,d in zip(P,P[1:],P[2:],P[3:]):
        for t in np.arange(n)/n: R.append(tuple(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)))
    return R+[tuple(P[-2])]
G=lambda a,s: cv2.GaussianBlur(np.float32(a),(0,0),s)
def proche(I,sur,fl=0):
    ix=ndimage.distance_transform_edt(~sur,return_distances=False,return_indices=True); P=np.float32(I)[ix[0],ix[1]]; return np.dstack([G(P[...,c],fl) for c in range(3)]) if fl else P
# les bords, relevés à la loupe (px de l'image de l'habit) : la peau, du haut gauche au creux puis au haut droit
PEAU={
 'blouse':[[(121,3),(118,8.5),(114.5,14),(111.5,20),(110,26),(110.5,31),(113.5,36.5),(118,41.5),(124,46.5),(131,51.5),(138.5,56),(147,60.2)],[(149.5,60.2),(157,55.8),(164.5,51),(171,46),(177,40.5),(182,34.5),(185.3,29),(185.6,24),(183.5,18.5),(180.5,13),(177,8),(173,3)]],
 'losanges':[[(118.6,3),(118.6,20),(117.8,25),(115.4,29),(112.6,32)],[(112.6,32),(113.6,35),(117.5,40.5),(123,46),(130,51.5),(137.5,56.5),(143.5,61),(148,63.8)],[(149.5,63.8),(153,61),(159.5,56.5),(167,50.5),(173.5,44),(179,37.5),(182.8,31.5)],[(182.8,31.5),(180.4,29),(178.4,25),(177.6,20),(177.6,3)]],
 'polo':[[(118.4,3),(118.4,47.2)],[(118.4,47.2),(122.4,52.6),(127,57.6),(132,63),(136.5,69.5),(140,76),(142.5,83),(145,90),(146.6,95)],[(148,95),(150,88),(152.4,80),(155.8,72.4),(160.5,66),(166,60),(171.5,54),(177.8,46)],[(177.8,46),(177.8,3)]],
 'capuche':[[(130.6,14),(130.6,59.2)],[(130.6,59.2),(137,64),(144,69.3),(150.5,75),(156,80.6),(160,86)],[(161.6,86),(166.5,80.4),(172.5,74.8),(179.5,69),(185.5,63.4),(190.2,58.8)],[(190.2,58.8),(190.2,14)]],
 'demizip':[[(122.6,6),(122.6,45.4)],[(122.6,45.4),(126.4,47.4),(130.6,50.4),(133.2,55),(137,63),(141,71.5),(144.6,79.5),(147.4,86.4)],[(157.2,86.4),(160,79.5),(163.4,71),(167.2,62.6),(170.6,55),(173.4,51),(178.6,48),(183.4,46)],[(183.4,46),(183.4,6)]],
 'chemise':[[(118.6,3),(118.6,37),(117.4,41),(114.6,44.2)],[(114.6,44.2),(118,48.4),(122.6,53),(127.6,57.4),(131.6,62),(134.4,68),(137,76),(139.6,84),(142,91),(144,97)],[(150,97),(153,90),(156,82),(159,74),(161.6,68),(166,63),(171,57.6),(176,52),(180.4,46.6),(183.2,42.6)],[(183.2,42.6),(180.6,39.4),(178.6,35),(177.8,29),(177.8,3)]]}
def refait(n,im,ip):
    h,w=im.shape[:2]; a=np.float32(im[...,3])/255; I=np.float32(im[...,:3]); I=np.where((a>.97)[...,None],I,proche(I,a>.97)); L=lab(I); yy,xx=np.mgrid[0:h,0:w]; M=PEAU[n]; g,d=M[0],M[-1]; c=couv([q for m in M for q in courbe(m)],h,w); cx=(g[0][0]+d[-1][0])/2
    bas=int(max(p[1] for p in g)); ch=np.hypot(L[...,1],L[...,2]); out=im.copy()
    # la peau : la sienne au milieu ; au-delà, prolongée en miroir, et l'ombre du col à son bord
    gx,dx=(g[1][0] if n in('polo','capuche','demizip','losanges','chemise') else 119.5),(d[-2][0] if n in('polo','capuche','demizip','losanges','chemise') else 176.5)
    ma=4; X=np.float32(np.where(xx<gx+ma,2*(gx+ma)-xx,np.where(xx>dx-ma,2*(dx-ma)-xx,xx))); K=cv2.remap(I,X,np.float32(yy),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    # là où le dessin d'origine y mettait déjà du tissu (le V), la peau d'au-dessus
    sain=(c>.98)&(ndimage.distance_transform_edt(c>.5)>3)&(xx>gx+ma-1)&(xx<dx-ma+1); K2=proche(I,sain,1.2); de=ndimage.distance_transform_edt(c>.5); kk=np.clip((3.2-de)/1.4,0,1)[...,None]; K=np.where(sain[...,None],K,K*(1-kk)+K2*kk) if n!='chemise' else K*(1-kk)+K2*kk
    # l'ombre portée du col sur la peau : douce, plus marquée sur les côtés
    f=c>.5; D=ndimage.distance_transform_edt(np.pad(f,((40,0),(0,0)),mode='edge'))[40:]; cote=np.clip((np.abs(xx-cx)-20)/12,0,1); om=1-(.10+.20*cote)*np.exp(-np.maximum(D-.5,0)/3.4)
    LK=lab(K); LK[...,0]*=om; LK[...,1:]*=(1+(1-om)*.25)[...,None]; K=rgb(LK)
    # le tissu : le sien, sans la couleur du cou sur son bord
    loin=(c<.01)&(a>.95); V=I.copy(); return c,K,V,a,loin,L,ch,yy,xx,cx
def interieur(V,z,teinte,yy,xx,bord,rg):
    """l'intérieur d'un col, dans l'ombre : `teinte` (L,a,b) au bord du tissu de devant, plus sombre vers le cou et vers le haut"""
    n_=G(rg.normal(0,1,z.shape),.8)*3; f=np.clip(bord/12,0,1); Lz=np.dstack([teinte[0]*(1-.38*f)+n_*(teinte[0]/90),np.full(z.shape,teinte[1]),np.full(z.shape,teinte[2])]); return np.where(z[...,None]>0,V*(1-z[...,None])+rgb(Lz)*z[...,None],V)
def fait(n):
    im=lis(O0+n+'.webp'); ip=np.array(Image.open(O0+n+'-p.webp').convert('RGBA')); h,w=im.shape[:2]; rg=np.random.default_rng(7)
    if n not in PEAU: return doux(n,im,ip)
    c,K,V,a,loin,L,ch,yy,xx,cx=refait(n,im,ip); a1=a.copy(); hue=np.degrees(np.arctan2(L[...,2],L[...,1]))
    if n=='blouse':
        # le tissu près du cou, bruni par l'ancien : le blanc du col, un peu dans l'ombre
        z=(yy<48)&(np.abs(xx-cx)<52)&(c<.99)&(a>.02); sale=z&((ch>9)|(L[...,0]<74)); sale=ndimage.binary_dilation(sale,iterations=2)&z; ok=(a>.95)&(c<.01)&~sale&(ch<9)&(L[...,0]>78)&(yy<62); P=proche(V,ok,1.6); lp=lab(P); dd=ndimage.distance_transform_edt(c<.5); lp[...,0]*=1-.10*np.exp(-dd/3.); P=rgb(lp); pres_=np.clip((13-dd)/7,0,1); k=np.maximum(np.clip(G(sale,1.),0,1)*pres_,np.where(sale&(dd<5),1,0))*(a>.02); V=V*(1-k[...,None])+P*k[...,None]
        # le haut du col : une ligne nette, comme en bas
        a1=np.where((yy<16)&(c<.5),np.clip(G(a>.5,1.4)*2.4-.7,0,1),a)
    elif n=='losanges':
        # au-dessus du col, seulement le cou (deux bouts de cou d'avant y restaient)
        hc=(yy<32)&(np.abs(xx-cx)<40); dehors=hc&(c<.5)&(ch>11)&(L[...,0]<88); dehors=ndimage.binary_dilation(dehors,iterations=1)&hc&(c<.5)&~((L[...,0]>80)&(ch<9)); col=(a>.5)&~dehors; a1=np.where((yy<34)&(np.abs(xx-cx)<46),np.clip(G(col&(c<.5),1.1)*2.6-.8,0,1)*(c<.98),a); a1=np.where((yy<34)&(np.abs(xx-cx)<46),np.maximum(np.minimum(a1,a),c*np.where(yy>3.5,1,a)),a)
        z=(yy<66)&(np.abs(xx-cx)<44)&(c<.99); sale=z&(ch>10)&(L[...,0]<90)&(hue<100)&(ndimage.distance_transform_edt(c<.5)<6); ok=(a>.95)&(c<.01)&~ndimage.binary_dilation(sale,iterations=1)&(ch<9)&(L[...,0]>78); P=proche(V,ok,1.2); k=np.where(ndimage.binary_dilation(sale,iterations=1)&z,1,0); V=np.where(k[...,None]>0,P,V)
    elif n in('polo','chemise'):
        # l'intérieur du col : le sien, sans le trait clair qui le barrait
        z=(yy<50)&(c<.6)&(xx>100)&(xx<196); ld=L.copy(); dedans=z&(np.abs(xx-cx)<47)&(((ch>30)&(L[...,0]<70)&(hue>35)&(hue<88)) if n=='polo' else ((L[...,0]<45)&(ch<30))); dedans=ndimage.binary_closing(np.pad(dedans,6),np.ones((7,7)))[6:-6,6:-6]&z&(a>.5)
        if n=='polo':
            sB=G(dedans,.8); src=dedans&(ndimage.distance_transform_edt(dedans)>1.5)&~((yy>20)&(yy<33)); P=np.dstack([cv2.GaussianBlur(V[...,q]*np.float32(src),(0,0),sigmaX=1.4,sigmaY=6)/np.maximum(cv2.GaussianBlur(np.float32(src),(0,0),sigmaX=1.4,sigmaY=6),1e-3) for q in range(3)]); ww=cv2.GaussianBlur(np.float32(src),(0,0),sigmaX=1.4,sigmaY=6); k=np.clip(sB*1.3,0,1)*np.clip(ww*30,0,1)*np.clip((np.minimum(yy-16,37-yy))/4,0,1); V=V*(1-k[...,None])+P*k[...,None]
        if n=='chemise': dn=ndimage.distance_transform_edt(c<.5); src=dedans&(dn>3.6); k=np.where((yy<43)&(c<.99)&(dn<=3.6)&(np.abs(xx-cx)<40),1,0); V=np.where(k[...,None]>0,proche(V,src,.6),V)
        # la peau d'avant, laissée au bord du tissu
        sale=(c<.99)&(ndimage.distance_transform_edt(c<.5)<3.5)&(yy>36); ok=(a>.95)&(c<.01)&(ndimage.distance_transform_edt(c<.01)>3); P=proche(V,ok,.8); e=np.linalg.norm(lab(V)-lab(P),axis=2); k=np.where(sale,np.clip((e-8)/8,0,1),0); k=np.where((c>.01)&(c<.99),1,k); V=V*(1-k[...,None])+P*k[...,None]
    elif n=='capuche':
        # l'intérieur de la capuche : ses plis, mais dans le ton du tissu (il était brun, avec des franges)
        r0=33; mir=np.where(yy<r0,np.clip(np.round(r0+(r0-yy)*.35).astype(int),0,h-1),yy); W_=np.clip((74-np.abs(xx-cx))/8,0,1)*np.clip((r0+2-yy)/4,0,1); V2=V[mir,xx]; V=V*(1-W_[...,None])+V2*W_[...,None]; LV=lab(V); cv=np.hypot(LV[...,1],LV[...,2]); z=np.clip((cv-19)/9,0,1)*np.clip((74-LV[...,0])/12,0,1)*(yy<66)*(c<.99)*(np.abs(xx-cx)<80); z=np.clip(G(z,.8)*1.15,0,1); LN=LV.copy(); LN[...,0]=32+LV[...,0]*.6; t_=np.clip(23./np.maximum(cv,1),0,1); LN[...,1]*=t_*.85; LN[...,2]*=t_; LV=LV*(1-z[...,None])+LN*z[...,None]; zi=ndimage.binary_erosion(np.pad(z>.5,4,mode='edge'),iterations=2)[4:-4,4:-4]&(yy<60); w_=G(z>.5,3.)+1e-4; fl=np.dstack([G(LV[...,q]*(z>.5),3.) for q in range(3)])/w_[...,None]; kz=G(zi,1.2)[...,None]; LV=LV*(1-kz)+fl*kz; V=rgb(LV); dn=ndimage.distance_transform_edt(c<.5); src=(c<.01)&(dn>3.4)&(a>.9); k=np.where((dn<=3.4)&(c<.99)&(yy<61),1,0); V=np.where(k[...,None]>0,proche(V,src,.6),V); z=np.where(yy<62,1,0)*np.where(cv>19,1,0)*np.where(LV[...,0]<74,1,0)
        sale=(c<.99)&(ndimage.distance_transform_edt(c<.5)<3)&(z<.1); ok=(a>.95)&(c<.01)&(ndimage.distance_transform_edt(c<.01)>2.5)&(z<.02)&(ch<24); P=proche(V,ok,.8); k=np.where(sale&(ch>24),1,0); V=np.where(k[...,None]>0,P,V)
    elif n=='demizip':
        z=(yy<46)&(c<.6)&(a>.5)&(np.abs(xx-cx)<62)&(L[...,0]<16); fr=(yy<25)&(np.abs(xx-cx)<52)&(c<.6)&(a>.5); z=ndimage.binary_closing(np.pad(z|fr,8),np.ones((9,9)))[8:-8,8:-8]&(c<.6)&(a>.5); z=np.clip(G(z,1.)*1.6-.3,0,1); dv=ndimage.distance_transform_edt(z>.5); V=interieur(V,z,(15,26,14),yy,xx,dv,rg)
        sale=(c<.99)&(ndimage.distance_transform_edt(c<.5)<3)&(yy<48); ok=(a>.95)&(c<.01)&(ndimage.distance_transform_edt(c<.01)>3); P=proche(V,ok,.8); k=np.where(sale,1,0); V=np.where(k[...,None]>0,P,V)
    c=np.minimum(c,np.where(yy<3.5,a,1)); o=K*c[...,None]+V*(1-c[...,None]); at=np.clip(np.maximum(a1,c),0,1); at=np.where(yy<4,np.minimum(at,np.maximum(a,0)),at); out=np.dstack([np.clip(np.round(o),0,255),np.round(at*255)]).astype(np.uint8); mains=doux(n,im,ip)[1]; return out,np.where(yy>110,mains,np.uint8(np.round(c*255)))   # (le reste du masque : ses mains)
def doux(n,im,ip):
    """un pull : le même dessin, mais chaque pixel du bord sait combien il est de la peau (la couleur le dit)"""
    I=np.float32(im[...,:3]); a=im[...,3]>200; m=ip[...,0]>127; dm,dd=ndimage.distance_transform_edt(m),ndimage.distance_transform_edt(~m); S=proche(I,m&(dm>3)&a,1.5); V=proche(I,~m&(dd>3)&a,1.5); e=S-V; n2=(e*e).sum(2); t=np.clip(((I-V)*e).sum(2)/np.maximum(n2,1),0,1); bord=(dm<=3)&(dd<=3)&a; bord=((m&(dm<=3))|(~m&(dd<=3)))&a&(ndimage.distance_transform_edt(~(~m&a))<5)
    s=n2/(n2+45.**2); g=G(m,.7); c=np.where(bord,t*s+g*(1-s),np.float32(m)); c=np.where(~(im[...,3]>8),0,c); c=np.where(m&(dm>3),1,np.where(~m&(dd>3),0,c)); return None,np.uint8(np.round(np.clip(c,0,1)*255))
TOUS=['blouse','losanges','polo','capuche','demizip','chemise','colroule','mariniere','torsade','sweat','gilet','noel','robe','robemaille','velours','salopette']
if __name__=='__main__':
    ids=[q for q in sys.argv[1:] if q in TOUS] or TOUS
    for n in ids:
        o,p=fait(n); D=T if 'ecrire' in sys.argv else TRAVAIL+'tenue/'; os.makedirs(D,exist_ok=True)
        if o is not None: garde(D+n+'.webp',o)
        Image.fromarray(np.dstack([p,p,p])).save(D+n+'-p.webp','WEBP',lossless=True,quality=100,method=6); print(n,os.path.getsize(D+n+'-p.webp'),end=' | ')
