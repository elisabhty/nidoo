"""matte_tous.py [id…] : la part de cheveux de tous, en parallèle ; planches du résultat teint (out/mq0.jpg…)."""
from chemins import *
import sys
from multiprocessing import Pool
from matte import *
from PIL import ImageDraw
import re
s=open(DEPOT+'src/lib/visages.ts').read(); HA={m[1]:[float(v) for v in m[2].split(',')] for m in re.finditer(r"(\w+): \{[^{}]*?ha: \[([^\]]+)\]",s)}
TOUS={**HA,'ga5':[50,0,0],'h05':[12,0,0],'b1':[80,0,0],'b2':[60,0,0]}   # (ces quatre-là ne se teignent pas, mais leur peau change)

from banc import IDS
def un(i):
    f,m,t,al=matte(i); Image.fromarray(np.uint8(np.round(al*255))).save(TRAVAIL+f'matte/{i}.png')
    clair=TOUS[i][0]>45; h=(al>.05)&(f[...,3]>0); ys,xs=np.nonzero(h); b=(slice(max(0,ys.min()-6),min(H,ys.max()+16)),slice(max(0,xs.min()-6),min(W,xs.max()+7)))
    d=teindre(f,al,16 if clair else 86,(2,3) if clair else (0,5)); q=sur_fond(d,f[...,3])[b]; return i,q
if __name__=='__main__':
    ids=[a for a in sys.argv[1:] if a in TOUS] or [i for i in IDS if i in TOUS]; nom=[a[4:] for a in sys.argv[1:] if a.startswith('nom=')] or ['mq']
    with Pool(2) as p: R=p.map(un,ids,chunksize=1)
    T=[]; CW,CH_=630,640
    for i,q in R:
        z=min(CW/q.shape[1],CH_/q.shape[0]); q=cv2.resize(q,(int(q.shape[1]*z),int(q.shape[0]*z)),interpolation=cv2.INTER_CUBIC); t=Image.new('RGB',(CW,CH_),(111,169,138)); t.paste(Image.fromarray(q),((CW-q.shape[1])//2,0)); ImageDraw.Draw(t).text((5,5),i,fill='white',stroke_width=2,stroke_fill='black'); T.append(t)
    for p in range(0,len(T),6):
        N=Image.new('RGB',(3*(CW+4),2*(CH_+4))); [N.paste(t,((k%3)*(CW+4),(k//3)*(CH_+4))) for k,t in enumerate(T[p:p+6])]; N.save(TRAVAIL+f'out/{nom[0]}{p//6}.jpg',quality=91)
    print(len(T),'planches',-(-len(T)//6))
