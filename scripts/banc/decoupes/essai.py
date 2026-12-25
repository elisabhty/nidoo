from chemins import *
import sys; 
import banc
from PIL import Image
O=TRAVAIL+'out/'
def prep(): print('construit',banc.construire())
class E:
    def __init__(s,ech=2): s.b=banc.Banc(echelle=ech)
    def serie(s,nom,cases,cols=6,w=208,fond='#160E2C',marge=.12,buste=False):
        """cases : (perso, (habits…), {champs})"""
        L=[]
        for c in cases:
            pid,porte=c[0],c[1]; ch=c[2] if len(c)>2 else {}; L.append({'a':banc.avatar(pid,porte=porte,**ch),'n':pid+' '+'+'.join(porte)})
        s.b.rendre(L,O+nom+'.png',w=w,cols=cols,marge=marge,fond=fond,attente=120000,buste=buste); im=Image.open(O+nom+'.png').convert('RGB'); im.save(O+nom+'.jpg',quality=92); print(nom,im.size,s.b.errs)
    def fin(s): s.b.fermer()
import json as _j, re as _r
def _menton():
    s=open(DEPOT+'src/lib/persos.ts').read(); o={}
    for m in _r.finditer(r"id: '(\w+)'.*?m: \[([^\]]+)\]",s): o[m[1]]=[float(x) for x in m[2].split(',')]
    return o
def cous(e,nom,cases,cols=5,larg=230,haut=150,dy=-.045,z=2,fond='#160E2C'):
    """rendu à la taille native, recadré autour du cou de chacun"""
    import os
    M=_menton(); L=[]; T=[]
    for c in cases: L.append({'a':banc.avatar(c[0],porte=c[1],**(c[2] if len(c)>2 else {})),'n':''})
    e.b.rendre(L,O+nom+'.png',w=300,cols=6,marge=.12,fond=fond,attente=180000,noms=False); im=Image.open(O+nom+'.png').convert('RGB'); cw=600; ch=im.height/(-(-len(cases)//6))
    from PIL import ImageDraw
    for i,c in enumerate(cases):
        t,h,x,_=M[c[0]][:4]; X=(i%6)*cw+x*600; Y0=(i//6)*ch+(ch-880)  # la figurine est calée en bas
        s=open(DEPOT+'src/lib/visages.ts').read() if False else None
        Y=Y0+(t+h*.97)*880; b=(int(X-larg/2),int(Y-haut/2+dy*880),int(X+larg/2),int(Y+haut/2+dy*880)); p=im.crop(b).resize((larg*z,haut*z),Image.LANCZOS); ImageDraw.Draw(p).text((5,haut*z-14),c[0]+' '+'+'.join(c[1]),fill=(255,255,255)); T.append(p)
    N=Image.new('RGB',(cols*(larg*z+6),-(-len(T)//cols)*(haut*z+6)),(90,90,100))
    for i,p in enumerate(T): N.paste(p,((i%cols)*(larg*z+6),(i//cols)*(haut*z+6)))
    N.save(O+nom+'.jpg',quality=90); print(nom,N.size,e.b.errs)
def pieds(e,nom,cases,cols=4,larg=260,haut=230,z=2,fond='#160E2C',bas=6):
    L=[{'a':banc.avatar(c[0],porte=c[1],**(c[2] if len(c)>2 else {})),'n':''} for c in cases]; e.b.rendre(L,O+nom+'.png',w=300,cols=6,marge=.12,fond=fond,attente=180000,noms=False); im=Image.open(O+nom+'.png').convert('RGB'); ch=im.height/(-(-len(cases)//6)); T=[]
    from PIL import ImageDraw
    for i,c in enumerate(cases):
        X=(i%6)*600+300; Y=int(((i//6)+1)*ch)-bas; p=im.crop((X-larg//2,Y-haut,X+larg//2,Y)).resize((larg*z,haut*z),Image.LANCZOS); ImageDraw.Draw(p).text((5,4),c[0]+' '+'+'.join(c[1]),fill=(255,255,255)); T.append(p)
    N=Image.new('RGB',(cols*(larg*z+6),-(-len(T)//cols)*(haut*z+6)),(90,90,100))
    for i,p in enumerate(T): N.paste(p,((i%cols)*(larg*z+6),(i//cols)*(haut*z+6)))
    N.save(O+nom+'.jpg',quality=90); print(nom,N.size,e.b.errs)
def mains(e,nom,cases,cols=8,larg=110,haut=110,z=3,fond='#160E2C',cote=0):
    M={m[1]:[float(x) for x in m[2].split(',')] for m in _r.finditer(r"(\w+): \[([^\]]+)\]",open(DEPOT+'src/lib/mains.ts').read())}
    L=[{'a':banc.avatar(c[0],porte=c[1],**(c[2] if len(c)>2 else {})),'n':''} for c in cases]; e.b.rendre(L,O+nom+'.png',w=300,cols=6,marge=.12,fond=fond,attente=180000,noms=False); im=Image.open(O+nom+'.png').convert('RGB'); ch=im.height/(-(-len(cases)//6)); T=[]
    from PIL import ImageDraw
    for i,c in enumerate(cases):
        for k in ((0,2) if cote is None else (cote*2,)):
            x=(i%6)*600+M[c[0]][k]*600; y=int((i//6+1)*ch)-880+M[c[0]][k+1]*880+20; p=im.crop((int(x-larg/2),int(y-haut/2),int(x+larg/2),int(y+haut/2))).resize((larg*z,haut*z),Image.LANCZOS); ImageDraw.Draw(p).text((4,haut*z-13),c[0]+' '+'+'.join(c[1]),fill=(255,255,255)); T.append(p)
    N=Image.new('RGB',(cols*(larg*z+6),-(-len(T)//cols)*(haut*z+6)),(90,90,100))
    for i,p in enumerate(T): N.paste(p,((i%cols)*(larg*z+6),(i//cols)*(haut*z+6)))
    N.save(O+nom+'.jpg',quality=90); print(nom,N.size,e.b.errs)
