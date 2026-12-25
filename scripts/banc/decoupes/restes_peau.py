"""restes_peau.py [k] : ce qui a gardé l'ancienne peau. Compare ps (sa peau) et pq (la plus éloignée)."""
from chemins import *
import sys,re; 
from matte import *
from PIL import ImageDraw
apres=sys.argv[1] if len(sys.argv)>1 else 'pq'
ids=open(TRAVAIL+f'out/{apres}.ids').read().split(','); a=np.array(Image.open(TRAVAIL+'out/ps.png').convert('RGB')); b=np.array(Image.open(TRAVAIL+f'out/{apres}.png').convert('RGB')); ids0=open(TRAVAIL+'out/ps.ids').read().split(',')
def coupe(im,ids,i): j=ids.index(i); ch=im.shape[0]/(-(-len(ids)//8)); X0=(j%8)*600; Y0=int((j//8+1)*ch)-880; return im[Y0:Y0+880,X0:X0+600]
T=[]; S=[]
for i in ids:
    p,q=coupe(a,ids0,i),coupe(b,ids,i); Lp,Lq=lab(p),lab(q); dE=np.sqrt(((Lp-Lq)**2).sum(2)); m=np.array(Image.open(A+f'{i}-m.webp').convert('RGBA')); f=np.array(Image.open(A+f'{i}.webp').convert('RGBA'))
    pur=(m[...,0]>250)&(f[...,3]>250); sk=np.median(Lp[pur],0); d0=np.median(dE[pur])
    # proche de la peau d'à côté (l'ombre comprise : plus sombre, mais dans l'axe de sa couleur), et qui a changé bien moins qu'elle
    w=np.float32(pur); fl=lambda L: np.dstack([cv2.GaussianBlur(np.float32(L[...,c]*w),(0,0),9)/np.maximum(cv2.GaussianBlur(w,(0,0),9),1e-3) for c in range(3)]); Sk=fl(Lp); V=Lp/np.maximum(Lp[...,:1],8)-Sk/np.maximum(Sk[...,:1],8); axe=np.hypot(V[...,1],V[...,2]); tein=(axe<.085)&(Lp[...,0]>Sk[...,0]*.62)&(Lp[...,0]<Sk[...,0]+10)&(cv2.GaussianBlur(w,(0,0),9)>.004)
    r=tein&(dE<d0*.42)&(f[...,3]>200)&(m[...,2]<60)
    r=cv2.morphologyEx(np.uint8(r),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))>0; lb,n=ndimage.label(r); s=ndimage.sum(r,lb,range(1,n+1)); g=np.isin(lb,[k+1 for k in range(n) if s[k]>=6]); S.append((int(g.sum()),i)); o=q.copy(); o[g]=(255,0,255)
    t=Image.fromarray(np.hstack([o[60:470,40:560]])); ImageDraw.Draw(t).text((3,3),f'{i} {int(g.sum())}',fill='white',stroke_width=2,stroke_fill='black'); T.append((int(g.sum()),t))
S.sort(reverse=True); print(S); T.sort(key=lambda t:-t[0]); L=[t[1] for t in T if t[0]>30]; print(len(L))
for p in range(0,len(L),12):
    K=L[p:p+12]; N=Image.new('RGB',(4*474,3*376)); [N.paste(t.resize((470,371),Image.LANCZOS),((k%4)*474,(k//4)*376)) for k,t in enumerate(K)]; N.save(TRAVAIL+f'out/rp{p//12}.jpg',quality=90)
