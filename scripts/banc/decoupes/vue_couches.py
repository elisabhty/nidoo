"""vue_couches.py sortie id:x0,y0,x1,y1… : figurine | tête (planche) | fond (cheveux derrière) | tête sur fond, en gros, avec une grille de 10 px."""
from chemins import *
import sys
import numpy as np
from PIL import Image,ImageDraw
A=DEPOT+'public/art/persos/hd/'; V=[]
def couches(i):
    c=Image.open(A+i+'-c.webp').convert('RGBA'); f=Image.open(A+i+'.webp').convert('RGBA'); t=Image.new('RGBA',(600,880)); t.paste(c.crop((0,0,600,640)),(0,0)); d=Image.new('RGBA',(600,880)); d.paste(c.crop((600,640,1200,1280)),(0,240)); u=d.copy(); u.alpha_composite(t); return f,t,d,u
if __name__=='__main__':
    for s in sys.argv[2:]:
        i,b=s.split(':')[:2]; b=[int(v) for v in b.split(',')]
        for q in couches(i):
            g=Image.new('RGBA',q.size,(111,169,138,255)); g.alpha_composite(q); w=460; z=w/(b[2]-b[0]); t=g.convert('RGB').crop(b).resize((w,int((b[3]-b[1])*z)),Image.NEAREST); d=ImageDraw.Draw(t)
            for x in range(-(-b[0]//10)*10,b[2],10): d.line([((x-b[0])*z,0),((x-b[0])*z,5 if x%50 else 14)],fill='yellow'); x%50==0 and d.text(((x-b[0])*z+2,14),str(x),fill='yellow')
            for y in range(-(-b[1]//10)*10,b[3],10): d.line([(0,(y-b[1])*z),(5 if y%50 else 14,(y-b[1])*z)],fill='yellow'); y%50==0 and d.text((16,(y-b[1])*z-5),str(y),fill='yellow')
            d.text((30,3),s,fill='white',stroke_width=2,stroke_fill='black'); V.append(t)
    h=max(v.height for v in V); N=Image.new('RGB',(4*464,-(-len(V)//4)*(h+4)),(60,60,60)); [N.paste(v,((k%4)*464,(k//4)*(h+4))) for k,v in enumerate(V)]; N.save(TRAVAIL+'out/'+sys.argv[1]+'.jpg',quality=93); print(N.size)
