"""chevilles.py [id…] : la dernière étape des masques (tout.py). Entre l'ourlet et une chaussure blanche ou noire, un bout de cheville que le masque ne voyait pas ;
et le morceau rendu à la hanche de f09 (restes_blancs.py, COMBLER)."""
from chemins import *
import sys
from bords_calques import *
def chevilles(i,F,m):
    """entre l'ourlet et une chaussure blanche ou noire, un bout de cheville que le masque ne voyait pas : de la peau (elle change de teinte avec le reste)"""
    L=lab(np.float32(F[...,:3])); C=np.hypot(L[...,1],L[...,2]); h=np.degrees(np.arctan2(L[...,2],L[...,1])); z=m[...,2]; sh=(z>=34)&(z<46)&(F[...,3]>250); yy=np.mgrid[0:H,0:W][0]
    if sh.sum()<800 or np.mean(C[sh]>14)>.08: return m,0
    y0=np.percentile(np.nonzero(sh)[0],1); q=sh&(yy<y0+26)&(C>9)&(h>22)&(h<78); lb,n=ndimage.label(q,structure=np.ones((3,3))); coeur=ndimage.maximum(np.where(q,C,0),lb,range(1,n+1)) if n else []; k=ndimage.sum(q&(C>14),lb,range(1,n+1)) if n else []; q=np.isin(lb,[t+1 for t in range(n) if coeur[t]>19 and k[t]>5]); 
    if not q.any(): return m,0
    o=m.copy(); R=np.clip((C-8)/8,0,1)*255; o[...,0]=np.where(q,np.maximum(m[...,0],R),m[...,0]); o[...,1]=np.where(q,0,m[...,1]); o[...,2]=np.where(q&(R>128),0,m[...,2]); return o,int(q.sum())
COMBLES={'f09':(368,740,392,780,20)}
if __name__=='__main__':
    from ourlets import NUES
    for i in [a for a in sys.argv[1:] if a in IDS] or IDS:
        F=lis(A+f'{i}.webp'); m=lis(A+f'{i}-m.webp'); o,n=chevilles(i,F,m) if i not in NUES else (m,0)
        if i in COMBLES: x0,y0,x1,y1,b=COMBLES[i]; q=o[y0:y1,x0:x1]; z=(F[y0:y1,x0:x1,3]>127)&(q[...,2]==0)&(q[...,0]<128); o=o.copy(); q=o[y0:y1,x0:x1]; q[...,:3][z]=(0,0,b); q[...,3]=255; n+=int(z.sum())
        if n: Image.fromarray(o).save(A+f'{i}-m.webp','WEBP',lossless=True,quality=100,method=6,exact=True); print(i,n,end=' ')
    print()
