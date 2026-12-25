from chemins import *
import json,sys,os,numpy as np
from PIL import Image,ImageDraw
P=DEPOT+'public/'
R=json.load(open(TRAVAIL+'blancs.json')); vm=float(sys.argv[2]) if len(sys.argv)>2 else .36
L=[r for r in R if r[4]<vm and r[3]>=10*r[5]**2 and '/hd/' not in r[0]]
# une image avec beaucoup de candidats : blanche par nature ; garder les 3 plus grands
from collections import defaultdict
G=defaultdict(list); [G[r[0]].append(r) for r in L]
M=[]
for k,v in G.items(): v.sort(key=lambda r:-r[3]); M+=v[:4]
print(len(L),len(M),len(G)); i0=int(sys.argv[1]); M=M[i0:i0+112]; T=[]
for n,x,y,s,v,e in M:
    im=Image.open(P+n).convert('RGBA'); d=int(24*max(1,e)); bg=Image.new('RGBA',im.size,(63,37,144,255)); bg.alpha_composite(im); c=bg.convert('RGB').crop((x-d,y-d,x+d,y+d)).resize((150,150),Image.LANCZOS if e>1.5 else Image.NEAREST); D=ImageDraw.Draw(c); D.text((2,2),n[4:-5][-24:],fill='yellow',stroke_width=1,stroke_fill='black'); D.text((2,138),f'{x},{y} {s} {v}',fill='white',stroke_width=1,stroke_fill='black'); T.append(c)
c=14; r=max(1,(len(T)+c-1)//c); N=Image.new('RGB',(c*153,r*153)); [N.paste(t,((i%c)*153,(i//c)*153)) for i,t in enumerate(T)]; N.save(TRAVAIL+'out/vb.jpg',quality=92); print(N.size)
