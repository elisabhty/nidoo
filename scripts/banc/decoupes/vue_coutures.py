"""vue_coutures.py sortie [habits] : la couture relevée (rose) sur chaque haut, à gauche et à droite, ×5"""
from chemins import *
import sys,re
import numpy as np
from PIL import Image,ImageDraw
R=DEPOT; s=open(R+'src/lib/manches.ts').read(); M={m[1]:[[float(v) for v in m[2].split(',')],[float(v) for v in m[3].split(',')]] for m in re.finditer(r"^  (\w+): \[\[([^\]]+)\], \[([^\]]+)\]\]",s,re.M)}
C={a:[int(v) for v in b.split(',')] for a,b in re.findall(r"^\s+(\w+): \[([^\]]+)\]",open(R+'src/lib/couture.ts').read().split('MAIN_GAUCHE')[0],re.M)}
hs=sys.argv[2].split(',') if len(sys.argv)>2 else list(M); V=[]
for n in hs:
    x0,y0=C[n][:2]; c=Image.new('RGBA',(600,880),(143,211,165,255)); c.alpha_composite(Image.open(R+f'public/art/tenue/{n}.webp').convert('RGBA'),(x0,y0)); c=c.convert('RGB').point(lambda v:int(255*(v/255)**.7))
    for k,b in ((0,(176,400,246,580)),(1,(360,400,430,580))):
        z=3.3; t=c.crop(b).resize((int(70*z),int(180*z)),Image.LANCZOS); d=ImageDraw.Draw(t); P=[((x+.5-b[0])*z,(418+18*j+.5-b[1])*z) for j,x in enumerate(M[n][k])]; d.line(P,fill=(255,0,255),width=1); d.text((3,3),n,fill='yellow',stroke_width=2,stroke_fill='black'); V.append(t)
w,h=V[0].size; w+=3; h+=3; c_=1900//w; 
for p in range(0,len(V),c_*2):
    L=V[p:p+c_*2]; N=Image.new('RGB',(c_*w,2*h)); [N.paste(t,((k%c_)*w,(k//c_)*h)) for k,t in enumerate(L)]; N.save(TRAVAIL+f'out/{sys.argv[1]}{p//(c_*2)}.jpg',quality=92); print(N.size)
