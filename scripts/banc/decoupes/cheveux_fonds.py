"""cheveux_fonds.py [ecrire] [id…] : les calques de la tête et des cheveux de derrière, d'après la part de cheveux de chaque pixel.
 - la tête ne garde ni col ni ombre de l'ancien haut (ils restaient noirs à côté d'une tresse teinte) ;
 - derrière les épaules, les cheveux vont jusqu'où vont ceux de devant, sans marche ni trou (f13, fa1), et de la même teinte (f01, fa3)."""
from chemins import *
import sys; 
from matte_tous import *
C0=TRAVAIL+'hd_calques_avant/'
def cellules(i):
    c=np.array(Image.open(C0+f'{i}-c.webp').convert('RGBA')); t=np.zeros((H,W,4),np.uint8); t[:640]=c[:640,:600]; g=np.zeros((H,W,4),np.uint8); g[240:]=c[640:,600:]; b=g.copy(); g[690:]=0; b[:690]=0; return c,t,g,b
def moyenne(rgb,w,s): w=np.float32(w); return np.dstack([cv2.GaussianBlur(np.float32(rgb[...,k])*w,(0,0),s) for k in range(3)])/np.maximum(cv2.GaussianBlur(w,(0,0),s),1e-3)[...,None]
from mentons import chin
from fraicheur import reprise,garde,lis
from trous_fins import trous,bouche
MENTON={i:(chin(i) or 360) for i in IDS}
def tete_nette(i,t):
    al=np.float32(Image.open(TRAVAIL+f'matte/{i}.png'))/255; m=np.array(Image.open(TRAVAIL+f'matte/{i}-m.webp').convert('RGBA')); f=np.array(Image.open(A+f'{i}.webp').convert('RGBA'))
    yy_,xx_=np.mgrid[0:H,0:W]; X=zones(i); B=m[...,2]; habit=(m[...,0]<8)&(((B>=6)&(B<45))|((m[...,1]>8)&(B<10)&(m[...,1]<250)))&(f[...,3]>100)&(t[...,3]>0); habit|=(i in ('f11','fa5'))&(B==50)&(X['couvert']<.5)&(al<.92)&(t[...,3]>0); habit|=(m[...,0]>8)&(yy_>MENTON[i]+16)&(np.abs(xx_-300)>70)&(t[...,3]>0); part=np.clip((al-.05)/.87,0,1); part=np.where(habit&(yy_>MENTON[i]-26),part,1)
    n=t.copy(); pur=(al>.97)&(t[...,3]>200); q=moyenne(t,pur,2.2)+0; n[...,:3]=np.uint8(np.clip(np.round(t[...,:3]*part[...,None]+q*(1-part[...,None])),0,255)); n[...,3]=np.uint8(np.round(t[...,3]*part))
    # la couleur de l'ancien haut avait déteint sur le bord des mèches (un liseré rouge au bout des tresses de f06)
    ha=(m[...,0]<8)&(B>=6)&(B<45)&(f[...,3]>100)&(al<.5); dh=ndimage.distance_transform_edt(~ha); loin=(dh>8)&(al>.97)&(t[...,3]>200); L=lab(n[...,:3]); w=np.float32(loin); mab=[cv2.GaussianBlur(L[...,k]*w,(0,0),7)/np.maximum(cv2.GaussianBlur(w,(0,0),7),1e-3) for k in (1,2)]; k2=np.clip((9-dh)/5,0,1)*(al>.6)*(cv2.GaussianBlur(w,(0,0),7)>.02)*(np.mgrid[0:H,0:W][0]>MENTON[i]-16)
    if k2.any(): L[...,1]+=(mab[0]-L[...,1])*k2; L[...,2]+=(mab[1]-L[...,2])*k2; z=k2>0; v=np.clip(np.round(cv2.cvtColor(L,cv2.COLOR_LAB2RGB)*255),0,255).astype(np.uint8); n[z,:3]=v[z]
    return n,int((t[...,3].astype(int)-n[...,3]>60).sum())
def miroir(i,t,g,cote,poly,ombre=.62,larg=46):
    """prolonger les cheveux derrière l'épaule : le reflet de ceux de devant, de plus en plus à l'ombre. poly : jusqu'où ils vont ; cote : +1 si le corps est à droite d'eux"""
    q=np.zeros((H,W),np.uint8); cv2.fillPoly(q,[np.int32(poly)],1); al=np.float32(Image.open(TRAVAIL+f'matte/{i}.png'))/255; dev=(t[...,3]>230)&(al>.95); bord=np.full(H,-1.)
    for y in range(min(p[1] for p in poly)-4,max(p[1] for p in poly)+5):
        xs=np.nonzero(q[min(max(y,0),H-1)]&1)[0]
        l=np.nonzero(dev[y])[0]
        if not len(xs) or not len(l): continue
        l=l[(l<=xs.max()+3)&(l>=xs.min()-3)] if False else l
        # le bord intérieur des cheveux de devant : le pixel de cheveux le plus proche du corps, dans la zone
        c=[x for x in l if q[y,x]]
        bord[y]=(max(c) if cote>0 else min(c)) if c else -1
    ok=np.nonzero(bord>=0)[0]; bord=np.interp(np.arange(H),ok,bord[ok]); bord=ndimage.gaussian_filter1d(bord,5); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); e=(xx-bord[:,None])*cote; src=np.float32(bord[:,None]-cote*(np.minimum(e,larg*1.)+2)); P=np.where((t[...,3]>230)[...,None],t[...,:3],moyenne(t,dev,5)).astype(np.float32)
    im=np.dstack([cv2.remap(np.float32(P[...,k]),src,yy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE) for k in range(3)]); im=cv2.GaussianBlur(np.float32(im),(0,0),.8); f=1-(1-ombre)*np.clip(e/26,0,1); im=im*f[...,None]*np.array([1,.97,.93])**np.clip(e/26,0,1)[...,None]
    z=(q>0)&(e>-7); a=cv2.GaussianBlur(np.float32(z),(0,0),.7); o=g.copy(); ga=o[...,3:]/255.; za=a[...,None]; o[...,:3]=np.uint8(np.clip(np.where(za>0,im*za+o[...,:3]*(1-za),o[...,:3]),0,255)); o[...,3]=np.uint8(np.round(255*np.maximum(a,o[...,3]/255.*(~(ndimage.binary_dilation(z,iterations=2))|(q>0))))); return o
def meme_teinte(i,t,g):
    """un fond trop gris : la teinte des creux de ses cheveux, un relief plus discret"""
    al=np.float32(Image.open(TRAVAIL+f'matte/{i}.png'))/255; Lt=lab(t[...,:3]); pur=(al>.97)&(t[...,3]>230); L=Lt[...,0][pur]; seuil=np.percentile(L,[2,40]); X=np.linspace(seuil[0],seuil[1],7); ab=[[np.median(Lt[...,k][pur][np.abs(L-x)<3.5]) for x in X] for k in (1,2)]
    Lg=lab(g[...,:3]); a=g[...,3]>0; doux=moyenne(np.dstack([Lg[...,0]]*3),a,9)[...,0]; cible=seuil[0]+(seuil[1]-seuil[0])*.42; yy,xx=np.mgrid[0:H,0:W]; dev=(t[...,3]>200)&(al>.9); d=ndimage.distance_transform_edt(~dev); lm=moyenne(np.dstack([Lt[...,0]]*3),pur&(Lt[...,0]<seuil[1]),12)[...,0]; lm=np.where(lm>5,lm,cible); n=lm*np.exp(-(d/16.)**2)+cible*(1-np.exp(-(d/16.)**2)); n=n+(Lg[...,0]-doux)*.45; o=np.dstack([n,np.interp(n,X,ab[0]),np.interp(n,X,ab[1])]).astype(np.float32); o=np.clip(cv2.cvtColor(o,cv2.COLOR_LAB2RGB)*255,0,255); r=g.copy(); r[...,:3]=np.where(a[...,None],np.uint8(np.round(o)),g[...,:3]); return r
MIROIR={'f13':(-1,[(392,268),(330,282),(326,318),(336,346),(350,370),(364,392),(378,408),(390,413),(402,415),(413,411),(416,380),(404,320)]),
        'fa1':(1,[(196,268),(262,276),(282,318),(270,352),(250,382),(236,412),(222,440),(208,451),(197,451),(188,436),(188,380),(190,320)]),
        'fa5':(1,[(196,262),(262,264),(264,300),(252,316),(236,330),(200,330)])}
TEINTE=('f01','fa3')
def fait(i):
    c,t,g,b=cellules(i); f=lis(A+f'{i}.webp'); h=np.zeros((H,W,4),np.uint8); h[240:]=c[:640,600:]; p=np.zeros((H,W,4),np.uint8); p[240:]=c[640:,:600]
    # chaque calque reprend les couleurs de la figurine entière, là où on le voit
    t,h,p,b=[reprise(x,f,14,7)[0] for x in (t,h,p,b)]
    m=np.array(Image.open(A+f'{i}-m.webp').convert('RGBA')); bij=(m[...,2]==50)&(f[...,3]>250)&(t[...,3]>200); t[bij,:3]=f[bij,:3]
    haut_=(np.mgrid[0:H,0:W][0]<MENTON[i]-18)&(f[...,3]>250)&(t[...,3]>250)&(ndimage.distance_transform_edt(t[...,3]>250)>3); t[haut_,:3]=f[haut_,:3]
    n,k=tete_nette(i,t) if i in HA else (t,0)
    if i in TEINTE: g=meme_teinte(i,t,g)
    if i in MIROIR: g=miroir(i,n,g,*MIROIR[i])
    lb,q=ndimage.label(g[...,3]>20)
    if q:
        s=ndimage.sum(np.ones(lb.shape),lb,range(1,q+1)); mie=np.isin(lb,[j+1 for j in range(q) if s[j]<300]); g[mie]=0
    q,L=trous(n[:640],m[:640,:,1]>90)
    if L: n[:640]=bouche(np.ascontiguousarray(n[:640]),q)
    o=c.copy(); o[:640,:600]=n[:640]; o[:640,600:]=h[240:]; o[640:,:600]=p[240:]; z=b.copy(); z[:690]=g[:690]; o[640:,600:]=z[240:]; return c,o,t,n,g,k
if __name__=='__main__':
    ids=[a for a in sys.argv[1:] if a in IDS] or IDS; r=[]
    for i in ids:
        c,o,t,n,g,k=fait(i); r.append((i,k))
        if 'ecrire' in sys.argv: garde(A+f'{i}-c.webp',o)
    print([x for x in r if x[1]>25])
