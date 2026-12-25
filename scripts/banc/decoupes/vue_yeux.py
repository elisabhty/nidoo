"""vue_yeux.py : la forme trouvée pour chaque œil, chez tous."""
from chemins import *
import sys
from peau_parts import *
T=[]; ids=[a for a in sys.argv[1:] if a in V] or [i for i in IDS if i in V]
for i in ids:
    o,f,_=fait(i); e=V[i]; dx=(e[2]-e[0])*W; r=int(dx*.40); v=sur_fond(f[...,:3],f[...,3])
    for k,E in enumerate(FORMES[i][:2]):
        cx,cy=int(e[k*2]*W),int(e[k*2+1]*H); x0,y0=max(0,cx-r),max(0,cy-r); q=cv2.resize(np.ascontiguousarray(v[y0:cy+r,x0:cx+r]),(230,230),interpolation=cv2.INTER_CUBIC).copy(); m3=cv2.resize(np.uint8(E)[y0:cy+r,x0:cx+r]*255,(230,230),interpolation=cv2.INTER_LINEAR); K,_=cv2.findContours(np.uint8(m3>127),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cv2.drawContours(q,K,-1,(0,255,60),1); cv2.putText(q,i,(4,16),0,.5,(255,255,0),2); T.append(q)
c=16
for p in range(0,len(T),c*8):
    L=T[p:p+c*8]; L+= [np.zeros((230,230,3),np.uint8)]*(-len(L)%c); N=np.vstack([np.hstack(L[k:k+c]) for k in range(0,len(L),c)]); im=Image.fromarray(N); im=im.resize((im.width//2,im.height//2),Image.LANCZOS); im.save(TRAVAIL+f'out/yeux{p//(c*8)}.jpg',quality=90); print(im.size)
