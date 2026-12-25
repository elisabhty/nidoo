from chemins import *
import sys; 
import re
from essai import *
from banc import IDS
prep()
s=open(DEPOT+'src/lib/visages.ts').read(); K={m[1]:[float(v) for v in m[2].split(',')] for m in re.finditer(r"(\w+): \{[^{}]*?sk: \[([^\]]+)\]",s)}
PX={}; b=open(DEPOT+'src/lib/peaux.ts').read()
for m in re.finditer(r"(\w+): \[((?:\{[^{}]*\},?\s*)+)\]",b): PX[m[1]]=[(int(t),[float(v) for v in l.split(',')]) for t,l in re.findall(r"t: (\d+), lab: \[([^\]]+)\]",m[2])]
nat='sienne' in sys.argv; C=[(i,(),{} if nat else {'q':max(PX[i],key=lambda q:abs(q[1][0]-K[i][0]))[0]}) for i in IDS if i in PX or nat]; e=E(2); nom='mn' if nat else 'mq'
mains(e,nom,C,cols=12,larg=88,haut=100,z=2,fond='#6FA98A',cote=None); e.fin()
im=Image.open(TRAVAIL+f'out/{nom}.jpg'); print(im.size); h=im.height//2+1; [im.crop((0,k*h,im.width,min(im.height,(k+1)*h))).save(TRAVAIL+f'out/{nom}{k}.jpg',quality=90) for k in range(2)]
