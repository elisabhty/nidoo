"""loupe_masque.py sortie id:x0,y0,x1,y1 … : la figurine et la carte des matières côte à côte, avec des repères tous les 10 pixels."""
from chemins import *
import sys; 
from peau_parts import *
from PIL import ImageDraw,ImageFont
F=ImageFont.load_default(10)
def carte(o,b):
    r,g,z=[o[...,c]/255. for c in range(3)]; c=b.astype(float)*.62+40; c=c*(1-.45*r[...,None])+np.array([60,230,90])*.45*r[...,None]; c=c*(1-.45*g[...,None])+np.array([255,40,200])*.45*g[...,None]; s=((o[...,2]>=60)&(o[...,2]<110)); c[s]=c[s]*.45+np.array([255,230,0])*.55; s=o[...,2]==50; c[s]=c[s]*.45+np.array([0,220,255])*.55; s=(o[...,2]>=10)&(o[...,2]<50); c[s]=c[s]*.75+np.array([60,60,255])*.25; return np.uint8(np.clip(c,0,255))
def grille(L,sortie,w=460,cols=2,cache={}):
    T=[]
    for s in L:
        i,b=s.split(':'); x0,y0,x1,y1=map(int,b.split(',')); 
        if i not in cache: cache[i]=fait(i)
        o,f,_=cache[i]; v=sur_fond(f[...,:3],f[...,3]); z=w/(x1-x0); P=[]
        for q,inter in ((v,cv2.INTER_CUBIC),(carte(o,v),cv2.INTER_NEAREST)):
            t=Image.fromarray(cv2.resize(np.ascontiguousarray(q[y0:y1,x0:x1]),(w,int((y1-y0)*z)),interpolation=inter)); d=ImageDraw.Draw(t)
            for x in range(-(-x0//10)*10,x1,10): d.line([((x-x0)*z,0),((x-x0)*z,5 if x%50 else 9)],fill='yellow'); (x%20==0) and d.text(((x-x0)*z-8,9),str(x),fill='yellow',font=F,stroke_width=1,stroke_fill='black')
            for y in range(-(-y0//10)*10,y1,10): d.line([(0,(y-y0)*z),(5,(y-y0)*z)],fill='yellow'); (y%20==0) and d.text((7,(y-y0)*z-6),str(y),fill='yellow',font=F,stroke_width=1,stroke_fill='black')
            P.append(np.array(t))
        t=Image.fromarray(np.hstack(P)); ImageDraw.Draw(t).text((40,24),i,fill='white',stroke_width=2,stroke_fill='black'); T.append(t)
    R=[T[k:k+cols] for k in range(0,len(T),cols)]; N=Image.new('RGB',(cols*(2*w+6),sum(max(t.height for t in r)+6 for r in R)),(60,60,60)); y=0
    for r in R:
        for k,t in enumerate(r): N.paste(t,(k*(2*w+6),y))
        y+=max(t.height for t in r)+6
    N.save(TRAVAIL+f'out/{sortie}.jpg',quality=92); print(sortie,N.size)
if __name__=='__main__': grille(sys.argv[2:],sys.argv[1])
