"""encoches.py : les entailles et les bouts détachés du contour, chez chaque figurine (entière). Planche out/enc<k>.jpg, triée."""
from chemins import *
import sys; 
from matte import *
from banc import IDS
from PIL import ImageDraw
def el(r): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
R=[]
for i in IDS:
    f=np.array(Image.open(A+f'{i}.webp').convert('RGBA')); a=np.uint8(f[...,3]>128); ferme=cv2.morphologyEx(a,cv2.MORPH_CLOSE,el(5)); ouvre=cv2.morphologyEx(a,cv2.MORPH_OPEN,el(1)); m=np.array(Image.open(A+f'{i}-m.webp').convert('RGBA')) if os.path.exists(A+f'{i}-m.webp') else None
    for nom,q in (('entaille',(ferme>0)&(a==0)),('épine',(a>0)&(ouvre==0))):
        lb,n=ndimage.label(q,structure=np.ones((3,3))); 
        if not n: continue
        s=ndimage.sum(q,lb,range(1,n+1)); ob=ndimage.find_objects(lb)
        for k in range(n):
            y,x=ob[k]; h,w=y.stop-y.start,x.stop-x.start; cy,cx=(y.start+y.stop)//2,(x.start+x.stop)//2
            if nom=='entaille' and (s[k]<26 or cy>560): continue
            if nom=='épine' and s[k]<9: continue
            # une entaille franche : profonde pour son ouverture
            R.append((float(s[k])/(1 if nom=='entaille' else .5),i,nom,cx,cy,int(s[k])))
    lb,n=ndimage.label(f[...,3]>8,structure=np.ones((3,3))); s=ndimage.sum(np.ones(lb.shape),lb,range(1,n+1))
    for k in range(n):
        if s[k]<2500: cy,cx=[int(v) for v in ndimage.center_of_mass(lb==k+1)]; R.append((500,i,'détaché',cx,cy,int(s[k])))
R.sort(reverse=True); print(len(R)); from collections import Counter; print(Counter(r[2] for r in R)); T=[]
for r in R[:int(sys.argv[1]) if len(sys.argv)>1 else 160]:
    _,i,nom,cx,cy,s=r; f=np.array(Image.open(A+f'{i}.webp').convert('RGBA')); x0,y0=max(0,min(600-56,cx-28)),max(0,min(880-56,cy-28)); q=sur_fond(f[...,:3],f[...,3])[y0:y0+56,x0:x0+56]; t=Image.fromarray(cv2.resize(q,(184,184),interpolation=cv2.INTER_CUBIC)); ImageDraw.Draw(t).text((2,2),f'{i} {cx},{cy} {nom[0]}{s}',fill='white',stroke_width=2,stroke_fill='black'); T.append(t)
for p in range(0,len(T),80):
    L=T[p:p+80]; N=Image.new('RGB',(10*187,-(-len(L)//10)*187)); [N.paste(t,((k%10)*187,(k//10)*187)) for k,t in enumerate(L)]; N.save(TRAVAIL+f'out/enc{p//80}.jpg',quality=88); print(N.size)
