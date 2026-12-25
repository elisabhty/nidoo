# Mochi selon la situation (Elisa, 25 déc.) : ses vraies poses (public/art), et des objets modélisés à part (mochi_fiche.html,
# rendus un par un en PNG dans le dossier donné : env00 à env13, sceau, sablier, tel1, tel2, crayon, question).
# Usage, depuis la racine du dépôt : python3 scripts/mochi_fiche.py dossier/
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import numpy as np, cv2
A='public/art/'
R=lambda n:Image.open(f'{sys.argv[1]}/{n}.png').convert('RGBA')
def propre(M,d=3):
    a=M.getchannel('A').filter(ImageFilter.MinFilter(d)).filter(ImageFilter.GaussianBlur(.8)); M=M.copy(); M.putalpha(ImageChops.darker(a,M.getchannel('A'))); return M
def masque(M,polys,fl=1.1,S=4):
    m=Image.new('L',(M.width*S,M.height*S),0); d=ImageDraw.Draw(m)
    for q in polys: d.polygon([(u*S,v*S) for u,v in q],fill=255)
    return m.resize(M.size,Image.LANCZOS).filter(ImageFilter.GaussianBlur(fl))
def poser(o,e,x,y,corps=None,ombre=.42,dy=12,flou=9):
    """e posé en (x,y) avec son ombre sur le corps"""
    if ombre and corps is not None:
        om=Image.new('L',o.size,0); om.paste(e.getchannel('A'),(x+3,y+dy)); om=om.filter(ImageFilter.GaussianBlur(flou)).point(lambda v:int(v*ombre)); om=ImageChops.darker(om,corps.getchannel('A'))
        o.alpha_composite(Image.merge('RGBA',[Image.new('L',o.size,v) for v in (46,14,8)]+[om]))
    c=Image.new('RGBA',o.size,(0,0,0,0)); c.paste(e,(x,y)); o.alpha_composite(c)
def devant(o,M,m):
    h=M.copy(); h.putalpha(ImageChops.multiply(m,M.getchannel('A'))); o.alpha_composite(h)
def taille(e,w=None,h=None,rogne=True):
    if rogne: e=e.crop(e.getbbox())
    if w: h=round(e.height*w/e.width)
    else: w=round(e.width*h/e.height)
    return e.resize((w,h),Image.LANCZOS)
# ── Mochi debout, les pattes tendues ──
P=propre(Image.open(A+'porte-panda.webp').convert('RGBA'))
g1=[(206,470),(214,440),(236,416),(262,416),(276,432),(276,448),(290,462),(330,470),(376,478),(376,520),(330,540),(220,540)]
g2=[(392,478),(420,474),(470,462),(484,446),(486,428),(500,416),(530,420),(548,446),(556,470),(550,540),(430,540),(392,520)]
doigts=masque(P,[g1,g2])
out={}
b0=R('env00').getbbox(); LARG=224; k=LARG/(b0[2]-b0[0])
def enveloppe(n):
    e=R(n); e=e.resize((round(e.width*k),round(e.height*k)),Image.LANCZOS)
    x=round(382-(b0[0]+b0[2])/2*k); y=round(488-b0[3]*k)
    g=Image.new('RGBA',P.size,(0,0,0,0)); g.paste(e,(x,y)); o=P.copy(); poser(o,g,0,0,P); devant(o,P,doigts); return o
frames=[enveloppe(f'env{i:02d}') for i in range(14)]
out['enveloppe']=frames[0]
o=P.copy(); e=taille(R('sablier'),h=168); poser(o,e,383-e.width//2,482-e.height,P,.5); devant(o,P,doigts); out['sablier']=o
o=P.copy()
for n,x in(('tel1',300),('tel2',466)):
    e=taille(R(n),h=170); poser(o,e,x-e.width//2,484-e.height,P,.45)
devant(o,P,doigts); out['telephones']=o
# ── les pattes sur le cœur : il referme l'enveloppe ──
C=propre(Image.open(A+'accueil/mochi-coeur.webp').convert('RGBA'),1); o=C.copy(); e=taille(R('sceau'),w=206); e=e.rotate(4,Image.BICUBIC,expand=True)
poser(o,e,231-e.width//2,292,C,.42,9,7)
pattes=masque(C,[[(98,300),(112,276),(160,268),(190,264),(214,270),(222,276),(236,270),(262,266),(284,276),(330,286),(352,310),(350,336),(326,356),(290,362),(258,352),(228,322),(212,334),(180,358),(140,362),(108,350),(96,326)]],1)
devant(o,C,pattes); out['referme']=o
# ── il réfléchit : la clé contre lui, un point d'interrogation ──
V0=Image.open(A+'accueil/mochi-reve.webp').convert('RGBA'); n=np.array(V0)
# sa bouche : plus un sourire, une petite moue
z=np.zeros(n.shape[:2],np.uint8); lum=n[...,:3].max(2); r=(slice(220,252),slice(219,298)); z[r]=(lum[r]<205).astype(np.uint8)*255; z[220:229,232:266]=0
z=cv2.dilate(z,np.ones((3,3),np.uint8)); n[...,:3]=cv2.inpaint(n[...,:3],z,4,cv2.INPAINT_TELEA)
V1=Image.fromarray(n); S=8; t=Image.new('RGBA',(V1.width*S,V1.height*S),(0,0,0,0)); d=ImageDraw.Draw(t)
pts=[(241+i*.25, 242.5-.30*(i*.25)+2.0*np.sin(i*.25/27*2*np.pi)) for i in range(109)]
for u,v in pts: d.ellipse([(u-.95)*S,(v-.95)*S,(u+.95)*S,(v+.95)*S],fill=(62,26,20,255))
V1.alpha_composite(t.resize(V1.size,Image.LANCZOS))
V=Image.new('RGBA',(460,515),(0,0,0,0)); V.paste(V1,(0,0)); o=V.copy()
cle=taille(Image.open(A+'accueil/cle-or.webp').convert('RGBA'),h=150).rotate(-38,Image.BICUBIC,expand=True)
poser(o,cle,236-cle.width//2,356-cle.height//2,V,.4,8,6)
q=taille(R('question'),h=96); poser(o,q,392,18); out['perplexe']=o
# ── un crayon à la place de la clé ──
K=Image.open(A+'accueil/panda-cle.webp').convert('RGBA'); n=np.array(K)
n[:281,519:,3]=0
hsv=cv2.cvtColor(n[...,:3],cv2.COLOR_RGB2HSV); r=(slice(281,416),slice(500,566)); z=np.zeros(n.shape[:2],np.uint8)
z[r]=((n[r][...,0]>118)&(n[r][...,1]>84)).astype(np.uint8)*255; z=cv2.dilate(z,np.ones((7,7),np.uint8)); n[...,:3]=cv2.inpaint(n[...,:3],z,5,cv2.INPAINT_TELEA)
K1=Image.fromarray(n); W=Image.new('RGBA',(700,704),(0,0,0,0)); W.paste(K1,(0,0)); o=W.copy()
cr=taille(R('crayon'),h=292).rotate(-21.7,Image.BICUBIC,expand=True); poser(o,cr,546-cr.width//2,300-cr.height//2,W,.5,7,6)
Z=lambda l:[(470+(X-850)/2.5,90+Y/2.5) for X,Y in l]
devant(o,W,masque(W,[Z([(1066,522),(1092,497),(1130,488),(1175,520),(1196,600),(1186,670),(1130,722),(1064,694),(1027,655),(1036,612),(1031,582),(1050,552)])],.9)); out['crayon']=o
def ecrire(o,nom,h,marge=None,q=88):
    """h : la hauteur du dessin ; marge : la hauteur du cadre (les pieds en bas), la même partout pour que la page ne saute pas"""
    a=np.array(o).astype(np.float32); al=a[...,3:]/255; t=(round(o.width*h/o.height),h)
    p=cv2.resize(np.dstack([a[...,:3]*al,al]),t,interpolation=cv2.INTER_AREA); e=np.dstack([np.where(p[...,3:]>1e-3,p[...,:3]/np.maximum(p[...,3:],1e-3),0),p[...,3]*255]).clip(0,255).round().astype(np.uint8)
    e=Image.fromarray(e)
    if marge: f=Image.new('RGBA',(e.width,marge),(0,0,0,0)); f.paste(e,(0,marge-e.height)); e=f
    if nom: e.save(A+'accueil/mochi-'+nom+'.webp',quality=q,method=6)
    return e
if __name__=='__main__':
    for n,h in (('enveloppe',560),('sablier',560),('telephones',560),('referme',536),('perplexe',515)): ecrire(out[n],n,h,560)
    ecrire(out['crayon'],'crayon',400)
    # il ouvre l'enveloppe : seulement ce qui bouge, côte à côte (lib : src/partage/main.tsx, OUVRE)
    X,Y,L,H=170,150,216,222; b=Image.new('RGB',(L*len(frames),H)); base=ecrire(frames[0],None,560)
    for i,o in enumerate(frames):
        e=ecrire(o,None,560); d=np.abs(np.array(e).astype(int)-np.array(base).astype(int)); d[Y:Y+H,X:X+L]=0; print(i,'dehors',d.max(),end=' ')
        z=e.crop((X,Y,X+L,Y+H)); print('alpha',np.array(z)[...,3].min()); b.paste(z.convert('RGB'),(i*L,0))
    b.save(A+'accueil/mochi-ouvre.webp',quality=86,method=6)
