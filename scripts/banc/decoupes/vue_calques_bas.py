"""vue_calques_bas.py sortie [ids] : bas | chaussures | les deux ensemble (d'après « ourlets.py voir », lancé avant)"""
from chemins import *
import sys
from ourlets import *
ids=sys.argv[2].split(',') if len(sys.argv)>2 else IDS; T=[]
for i in ids:
    c=lis(TRAVAIL+f'ou_{i}.png'); q,p=c[640:1280,:600],c[640:1280,600:1200].copy(); p[:450]=0; ys,xs=np.nonzero(p[...,3]>127); m=int((xs.min()+xs.max())//2); y1=ys.max(); b=(m-116,y1-100,m+116,y1+4)
    for L_ in ((q,),(p,),((q,p) if i in NUES else (p,q))):
        g=Image.new('RGBA',(600,640),(60,37,144,255)); [g.alpha_composite(Image.fromarray(l)) for l in L_]; t=g.convert('RGB').crop(b).resize((623,278),Image.LANCZOS); ImageDraw.Draw(t).text((3,3),i,fill='yellow',stroke_width=2,stroke_fill='black'); T.append(t)
for p in range(0,len(T),24): L_=T[p:p+24]; N=Image.new("RGB",(3*626,-(-len(L_)//3)*281)); [N.paste(t,((k%3)*626,(k//3)*281)) for k,t in enumerate(L_)]; N.save(TRAVAIL+f'out/{sys.argv[1]}{p//24}.jpg',quality=92); print(N.size)
