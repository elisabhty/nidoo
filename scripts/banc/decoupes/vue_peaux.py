"""vue_peaux.py <nom> <loin|clair|fonce> [xSombre xClair] [ids=…] [habits…] : chacun avec une autre peau (la plus éloignée de la sienne, la plus claire ou la plus foncée)."""
from chemins import *
import sys
from essai import *
from banc import IDS
import numpy as np, re
from PIL import ImageDraw
A=DEPOT+'public/art/persos/hd/'
nom,quoi=sys.argv[1:3]; R=[a for a in sys.argv[3:] if not a.startswith('ids=')]; seuls=[a[4:].split(',') for a in sys.argv[3:] if a.startswith('ids=')]; xs=[int(a) for a in R if a.isdigit()]; bas=[a for a in R if not a.isdigit()]
s=open(DEPOT+'src/lib/visages.ts').read(); K={m[1]:[float(v) for v in m[2].split(',')] for m in re.finditer(r"(\w+): \{[^{}]*?sk: \[([^\]]+)\]",s)}; HA={m[1]:[float(v) for v in m[2].split(',')] for m in re.finditer(r"(\w+): \{[^{}]*?ha: \[([^\]]+)\]",s)}
PX={}; b=open(DEPOT+'src/lib/peaux.ts').read()
for m in re.finditer(r"(\w+): \[((?:\{[^{}]*\},?\s*)+)\]",b): PX[m[1]]=[(int(t),[float(v) for v in l.split(',')]) for t,l in re.findall(r"t: (\d+), lab: \[([^\]]+)\]",m[2])]
ids=[i for i in IDS if i in K and PX.get(i) and (not seuls or i in seuls[0])]; print(len(ids)); C=[]
for i in ids:
    L=PX[i]; 
    if quoi=='sienne': C.append((i,tuple(bas),{})); continue
    t=max(L,key=lambda q:abs(q[1][0]-K[i][0])) if quoi=='loin' else (max(L,key=lambda q:q[1][0]) if quoi=='clair' else min(L,key=lambda q:q[1][0])); d={'q':t[0]}
    if len(xs)==2: x=xs[0] if HA.get(i,[50])[0]>45 else xs[1]; d.update({'x':x} if x else {})
    C.append((i,tuple(bas),d))
open(O+nom+'.ids','w').write(','.join(ids)); prep(); e=E(2); fond='#6FA98A'
e.b.rendre([{'a':banc.avatar(c[0],porte=c[1],**c[2]),'n':''} for c in C],O+nom+'.png',w=300,cols=8,marge=.12,fond=fond,attente=280000,noms=False); im=Image.open(O+nom+'.png').convert('RGB'); ch=im.height/(-(-len(C)//8)); print(im.size,e.b.errs); e.fin(); T=[]
for j,c in enumerate(C):
    X0=(j%8)*600; Y0=int((j//8+1)*ch)-880; q=im.crop((X0+30,Y0,X0+570,Y0+560)).resize((470,487),Image.LANCZOS); ImageDraw.Draw(q).text((4,4),f"{c[0]} q{c[2].get('q',0)}",fill='white',stroke_width=2,stroke_fill='black'); T.append(q)
for p in range(0,len(T),12):
    N=Image.new('RGB',(4*474,3*491)); [N.paste(t,((k%4)*474,(k//4)*491)) for k,t in enumerate(T[p:p+12])]; N.save(O+f'{nom}{p//12}.jpg',quality=92)
print(len(T),'->',-(-len(T)//12),'planches')
