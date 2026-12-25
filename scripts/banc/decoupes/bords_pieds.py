"""bords_pieds.py [ecrire] : autour des pieds de b3, un tour de peau resté clair (la couleur de sa version claire) : ramené à sa peau, relief gardé. Figurine et planche."""
from chemins import *
import sys
from bords_calques import *
def pieds(q,oy=0):
    o=q.copy(); f=np.float32(q[...,:3]); a=q[...,3]; L=lab(f); h_,w_=a.shape; yy,xx=np.mgrid[0:h_,0:w_]; yy=yy+oy; zone=(yy>818)&(a>8)&(L[...,1]>4)&(np.degrees(np.arctan2(L[...,2],L[...,1]))>38)&(np.degrees(np.arctan2(L[...,2],L[...,1]))<84); zone|=(yy>826)&(a>8)&(L[...,0]>78); n=0
    for x0,x1 in ((190,296),(300,408)):
        z=zone&(xx>=x0)&(xx<x1)&(a>200); d=cv2.distanceTransform(np.uint8((a>127)&(xx>=x0)&(xx<x1)),cv2.DIST_L2,5); C=np.hypot(L[...,1],L[...,2]); med=np.median(C[z&(d>13)]); sur=z&(C>med*.9)&(d>4)&(L[...,0]>38); w=cv2.GaussianBlur(np.float32(sur),(0,0),7)+1e-4*cv2.GaussianBlur(np.float32(sur),(0,0),20)+1e-7; S=np.dstack([(cv2.GaussianBlur(np.float32(L[...,k]*sur),(0,0),7)+1e-4*cv2.GaussianBlur(np.float32(L[...,k]*sur),(0,0),20))/w for k in range(3)]); CS=np.hypot(S[...,1],S[...,2])
        k=np.clip((CS*.93-C)/(CS*.22),0,1)*(zone&(xx>=x0)&(xx<x1)&(d<17)); k=cv2.GaussianBlur(np.float32(k),(0,0),1.1); k=np.where(d<2.2,cv2.dilate(k,np.ones((5,5))),k)
        wb=cv2.GaussianBlur(np.float32((k>.5)&(a>200)),(0,0),6)+1e-5; Lb=cv2.GaussianBlur(np.float32(L[...,0]*((k>.5)&(a>200))),(0,0),6)/wb; ombre=np.clip((d-1)/9,0,1); LN=np.dstack([S[...,0]*(.90+.09*ombre)+(L[...,0]-Lb)*.8,S[...,1]*1.0,S[...,2]*1.0]); LN[...,0]=np.minimum(LN[...,0],S[...,0]*1.05); LN[...,0]=np.where(L[...,0]<S[...,0]*.8,np.minimum(LN[...,0],L[...,0]),LN[...,0]); L=L*(1-k[...,None])+LN*k[...,None]; n+=int((k>.5).sum()); mm=(k>.02)
        o[...,:3]=np.where(mm[...,None],np.uint8(np.clip(np.round(cv2.cvtColor(np.float32(L),cv2.COLOR_LAB2RGB)*255),0,255)),o[...,:3])
    # le bord : sans miettes
    z=(yy>826)&(xx>=188)&(xx<410); b=cv2.morphologyEx(np.uint8(a>127),cv2.MORPH_OPEN,EL(5)); s_=cv2.GaussianBlur(np.float32(b),(0,0),1.1); al=np.clip((s_-.5)*2.6+.5,0,1); k=np.clip(cv2.GaussianBlur(np.float32(z),(0,0),1.5)*2-1,0,1); an=a/255.*(1-k)+np.minimum(al,1)*k; o2=repeindre(np.float32(o[...,:3]),a/255.,an,np.float32(z),2,14); o[...,:3]=np.uint8(np.clip(np.round(o2),0,255)); o[...,3]=np.uint8(np.round(an*255))
    return o,n
def jambes_gf4(q,oy=0):
    """le long du bord de ses jambes, une bande plus claire et plus terne (un ancien raccord) : la couleur du dedans, un peu plus sombre au bord"""
    o=q.copy(); a=q[...,3]; h_,w_=a.shape; yy,xx=np.mgrid[0:h_,0:w_]; yy=yy+oy
    for x0,x1,dehors in ((205,255,1),(345,395,-1)):
        z=(yy>727)&(yy<813)&(xx>=x0)&(xx<x1)&(a>0)
        for y in np.unique(np.nonzero(z)[0]):
            li=np.nonzero((a[y]>127)&(xx[y]>=x0-6)&(xx[y]<x1+6))[0]
            if len(li)<20: continue
            b=li.min() if dehors==1 else li.max(); hy=y+oy; k_=np.clip((hy-727)/5,0,1)*np.clip((813-hy)/5,0,1); ref=np.float32(q[max(0,y-2):y+3,(b+14 if dehors==1 else b-24):(b+25 if dehors==1 else b-13),:3]).mean((0,1))
            for d in range(-3,14):
                x=b+d*dehors
                if not a[y,x]: continue
                src=np.float32(q[y,b+(27-max(d,0))*dehors,:3]); r2=np.float32(q[max(0,y-2):y+3,b+14*dehors:b+28*dehors:dehors,:3]).mean((0,1)); c=(r2+(src-r2)*.6)*(.93+.07*np.clip(d/8,0,1)); t=k_*np.clip((13-d)/5,0,1); o[y,x,:3]=np.uint8(np.clip(np.round(q[y,x,:3]*(1-t)+c*t),0,255))
    return o
def semelles_gi7(q,oy=0):
    """sous ses semelles, un morceau de l'ombre du sol : la couleur de la semelle"""
    o=q.copy(); a=q[...,3]; h_,w_=a.shape; L=lab(np.float32(q[...,:3]))[...,0]; yy=np.mgrid[0:h_,0:w_][0]+oy; z=(yy>856)&(a>8)&(L<84); z=cv2.dilate(np.uint8(z),EL(5))>0; z&=(yy>856)&(a>8); r=np.float32(q[...,:3]).copy()
    for x in np.nonzero(z.any(0))[0]:
        ys=np.nonzero(z[:,x])[0]; y0=ys.min(); ref=np.float32(q[max(0,y0-6):y0-1,x,:3]).mean(0); n=len(ys)
        for y in range(y0,h_):
            if a[y,x]>8: r[y,x]=ref*(1-.10*np.clip((y-y0)/8,0,1))
    r=np.dstack([cv2.GaussianBlur(r[...,k],(0,0),sigmaX=2.2,sigmaY=.6) for k in range(3)]); k=cv2.GaussianBlur(np.float32(z),(0,0),1.)[...,None]; k=np.where(z[...,None],np.maximum(k,.98),k*(a[...,None]>8)); o[...,:3]=np.uint8(np.clip(np.round(q[...,:3]*(1-k)+r*k),0,255)); return o
def poussieres(q,oy=0):
    """au ras des pieds, un voile presque transparent que rien ne touche"""
    a=q[...,3]; yy=np.mgrid[0:a.shape[0],0:a.shape[1]][0]+oy; d=ndimage.distance_transform_edt(a<=170); z=(yy>800)&(a>0)&(a<110)&(d>2.3); o=q.copy(); o[z,3]=0; return o,int(z.sum())
if __name__=='__main__':
    if 'b3' in IDS:
        f=lis(A+'b3.webp'); c=lis(A+'b3-c.webp'); f2,n=pieds(f); c2=c.copy(); p,n2=pieds(c[640:1280,600:1200],240); c2[640:1280,600:1200]=p; b,n3=pieds(c[640:1280,:600],240); print(n,n2,n3)
        V=[]
        for q,oy in ((f,0),(f2,0),(c[640:1280,600:1200],240),(p,240)): g=Image.new('RGBA',(q.shape[1],q.shape[0]),(60,37,144,255)); g.alpha_composite(Image.fromarray(q)); V.append(g.convert('RGB').crop((186,812-oy,414,878-oy)).resize((930,269),Image.LANCZOS))
        N=Image.new('RGB',(1863,2*272)); [N.paste(v,((k%2)*933,(k//2)*272)) for k,v in enumerate(V)]; N.save(TRAVAIL+'out/b3p.jpg',quality=93)
        if 'ecrire' in sys.argv: garde(A+'b3.webp',f2); garde(A+'b3-c.webp',c2)

    if 'gf4' in IDS:
        f=lis(A+'gf4.webp'); c=lis(A+'gf4-c.webp'); f2=jambes_gf4(f); c2=c.copy(); c2[640:1280,:600]=jambes_gf4(c[640:1280,:600],240)
        V=[]
        for q,oy in ((f,0),(f2,0),(c[640:1280,:600],240),(c2[640:1280,:600],240)): g=Image.new('RGBA',(q.shape[1],q.shape[0]),(60,37,144,255)); g.alpha_composite(Image.fromarray(q)); V.append(g.convert('RGB').crop((190,715-oy,410,830-oy)).resize((930,486),Image.LANCZOS))
        N=Image.new('RGB',(1863,2*489)); [N.paste(v,((k%2)*933,(k//2)*489)) for k,v in enumerate(V)]; N.save(TRAVAIL+'out/gf4p.jpg',quality=93)
        if 'ecrire' in sys.argv: garde(A+'gf4.webp',f2); garde(A+'gf4-c.webp',c2)

    if 'gi7' in IDS:
        f=lis(A+'gi7.webp'); c=lis(A+'gi7-c.webp'); f2=semelles_gi7(f); c2=c.copy(); c2[640:1280,600:1200]=semelles_gi7(c[640:1280,600:1200],240)
        V=[]
        for q,oy in ((f,0),(f2,0)): g=Image.new('RGBA',(q.shape[1],q.shape[0]),(60,37,144,255)); g.alpha_composite(Image.fromarray(q)); V.append(g.convert('RGB').crop((185,830,415,880)).resize((930,202),Image.LANCZOS))
        N=Image.new('RGB',(1863,205)); [N.paste(v,(k*933,0)) for k,v in enumerate(V)]; N.save(TRAVAIL+'out/gi7p.jpg',quality=93)
        if 'ecrire' in sys.argv: garde(A+'gi7.webp',f2); garde(A+'gi7-c.webp',c2)
    P=[]
    for i in IDS:
        f=lis(A+f'{i}.webp'); f2,n=poussieres(f)
        if n:
            P.append((n,i)); c=lis(A+f'{i}-c.webp'); q,_=poussieres(c[640:1280,600:1200],240); c[640:1280,600:1200]=q
            if 'ecrire' in sys.argv: garde(A+f'{i}.webp',f2); garde(A+f'{i}-c.webp',c)
    print('voiles',sorted(P,reverse=True)[:20])
