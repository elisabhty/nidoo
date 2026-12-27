"""Où un grain de beauté peut se poser sur chaque figurine : la peau nue de son visage, ni l'œil, ni le sourcil, ni la bouche, ni la barbe,
ni les cheveux. Écrit src/lib/grainsZones.ts (une grille de 26 x 21 cases par figurine, en bits). À relancer avec toute nouvelle figurine.
usage: python3 scripts/grains_personnages.py [planche.png]"""
import re,sys,base64,numpy as np,cv2
from pathlib import Path
from PIL import Image
R=Path(__file__).resolve().parents[1]; A=R/'public/art/persos/hd'; NX,NY,U0,W0,W1=26,21,1.2,-1.6,2.4
s=(R/'src/lib/visages.ts').read_text(); O={}; V={}
for i,c in re.findall(r'^  (\w+): (\{ e: .*\}),$',s,re.M):
    e,mo,no=[[float(v) for v in re.search(k+r': \[([^\]]+)\]',c)[1].split(',')] for k in ('e','mo','no')]
    lx,ly,rx,ry,r=e[0]*600,e[1]*880,e[2]*600,e[3]*880,e[4]*600; mx,my,mw=mo[0]*600,mo[1]*880,mo[2]*600; nx,ny=no[0]*600,no[1]*880
    d=np.hypot(rx-lx,ry-ly); ux,uy=(rx-lx)/d,(ry-ly)/d; ex,ey=(lx+rx)/2,(ly+ry)/2; bas=-(mx-ex)*uy+(my-ey)*ux
    m=np.array(Image.open(A/f'{i}-m.webp').convert('RGB')).astype(int); at=np.array(Image.open(A/f'{i}-c.webp').convert('RGBA'))[:640,:600,3]
    tete=np.zeros((880,600),bool); tete[:640]=at>200
    p=(m[...,0]>140)&(m[...,1]<50)&tete&~((m[...,2]>60)&(m[...,2]<240)); y,x=np.indices(p.shape)
    for cx,cy in ((lx,ly),(rx,ry)): p&=np.hypot(x-cx,y-cy)>r*1.32
    p&=~(((x-nx)/(d*.13))**2+((y-ny)/(d*.11))**2<1); p&=~(((x-mx)/(max(mw,d*.3)*.5+d*.07))**2+((y-my)/(d*.13))**2<1)
    p=cv2.erode(p.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)))==1
    n,l=cv2.connectedComponents(p.astype(np.uint8)); b=np.zeros((NY,NX),int)
    for j in range(NY):
        for k in range(NX):
            U=-U0+(k+.5)*2*U0/NX; W=W0+(j+.5)*(W1-W0)/NY
            if abs(U)>.98: continue
            X=ex+d*U*ux-bas*W*uy; Y=ey+d*U*uy+bas*W*ux; X,Y=int(round(X)),int(round(Y))
            if 0<=X<600 and 0<=Y<880: b[j,k]=p[Y,X]
    O[i]=base64.b64encode(np.packbits(b.ravel()).tobytes()).decode().rstrip('='); V[i]=(b,ex,ey,ux,uy,d,bas)
t='// Écrit par scripts/grains_personnages.py : la peau nue du visage de chaque figurine, sur une grille (src/lib/grains.ts).\nexport const ZONES: Record<string, string> = {\n'+''.join(f"  {i}: '{z}',\n" for i,z in O.items())+'}\n'
(R/'src/lib/grainsZones.ts').write_text(t); print(len(O),'figurines, cases par visage :',min((v[0].sum(),i) for i,v in V.items()),max((v[0].sum(),i) for i,v in V.items()),len(t))
if len(sys.argv)>1:
    T=150; ids=list(V); v=Image.new('RGB',(15*T,(len(ids)+14)//15*T),'white')
    for q,i in enumerate(ids):
        b,ex,ey,ux,uy,d,bas=V[i]; im=np.array(Image.open(A/f'{i}.webp').convert('RGBA')); g=(im[...,:3]*(im[...,3:]/255.)+255*(1-im[...,3:]/255.)).astype(np.uint8).copy()
        for j in range(NY):
            for k in range(NX):
                if b[j,k]: U=-U0+(k+.5)*2*U0/NX; W=W0+(j+.5)*(W1-W0)/NY; cv2.circle(g,(int(ex+d*U*ux-bas*W*uy),int(ey+d*U*uy+bas*W*ux)),2,(0,160,255),-1)
        c=int(d*1.35); g=cv2.copyMakeBorder(g,c,c,c,c,cv2.BORDER_CONSTANT,value=(255,255,255)); X,Y=int(ex)+c,int(ey+bas*.3)+c; v.paste(Image.fromarray(g[Y-c:Y+c,X-c:X+c]).resize((T,T),Image.LANCZOS),(q%15*T,q//15*T))
    v.save(sys.argv[1])
