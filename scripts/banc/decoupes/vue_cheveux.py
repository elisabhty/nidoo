"""vue_cheveux.py <nom> <x sombre> <x clair> [bas] : chacun avec ses habits, cheveux teints à l'opposé des siens, à la taille native ; planches de 8."""
from chemins import *
import sys; 
from essai import *
from banc import IDS,CHEV
import numpy as np, re
from PIL import ImageDraw
A=DEPOT+'public/art/persos/hd/'
nom,xs,xc=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); bas=[a for a in sys.argv[4:] if not a.startswith('ids=')]; seuls=[a[4:].split(',') for a in sys.argv[4:] if a.startswith('ids=')]
s=open(DEPOT+'src/lib/visages.ts').read(); HA={m[1]:[float(v) for v in m[2].split(',')] for m in re.finditer(r"(\w+): \{[^{}]*?ha: \[([^\]]+)\]",s)}
ids=[i for i in IDS if i in HA and (not seuls or i in seuls[0])]
open(O+nom+'.ids','w').write(','.join(ids)); prep(); e=E(2); C=[]
for i in ids:
    clair=HA[i][0]>45; x=xs if clair else xc; C.append((i,tuple(bas),{'x':x} if x else {}))
fond='#6FA98A'
L=[{'a':banc.avatar(c[0],porte=c[1],**c[2]),'n':''} for c in C]; e.b.rendre(L,O+nom+'.png',w=300,cols=8,marge=.12,fond=fond,attente=280000,noms=False); im=Image.open(O+nom+'.png').convert('RGB'); ch=im.height/(-(-len(C)//8)); print(im.size,e.b.errs); e.fin()
T=[]
for j,c in enumerate(C):
    m=np.array(Image.open(A+c[0]+'-m.webp').convert('RGBA'))[...,1]>90; ys,xs_=np.nonzero(m); X0=(j%8)*600; Y0=int((j//8+1)*ch)-880
    a,b=max(0,ys.min()-14),min(880,ys.max()+16); q=im.crop((X0+max(0,xs_.min()-14),Y0+a,X0+min(600,xs_.max()+14),Y0+b)); z=min(470/q.width,560/q.height); q=q.resize((int(q.width*z),int(q.height*z)),Image.LANCZOS); t=Image.new('RGB',(470,560),(111,169,138)); t.paste(q,((470-q.width)//2,0)); ImageDraw.Draw(t).text((4,4),f"{c[0]} x{c[2].get('x',0)}",fill='white',stroke_width=2,stroke_fill='black'); T.append(t)
for p in range(0,len(T),8):
    N=Image.new('RGB',(4*474,2*564)); [N.paste(t,((k%4)*474,(k//4)*564)) for k,t in enumerate(T[p:p+8])]; N.save(O+f'{nom}{p//8}.jpg',quality=92)
print(len(T),'->',-(-len(T)//8),'planches')
