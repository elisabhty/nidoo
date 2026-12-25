"""flancs.py [voir|ecrire] [id…] : le bord du bas (pantalon, jupe) derrière la main et sous le haut : au repos on ne le voit pas, mais dès que le bras se lève, si.
Il gardait des dents, un liseré de main, une marche. Ici une ligne lisse, qui passe exactement par ce que la figurine montre déjà ; ce qu'on voit ne bouge pas."""
from chemins import *
import sys
from bords_calques import *
from PIL import ImageDraw
ma=open(DEPOT+'src/lib/mains.ts').read(); MA_={m[1]:[float(v) for v in m[2].split(',')] for m in re.finditer(r"(\w+): \[([^\]]+)\]",ma) if m[2].count(',')>=4}
def lisse(e,w,lam):
    """la ligne la plus lisse qui suit e (w : la confiance de chaque ligne)"""
    n=len(e); D=np.diff(np.eye(n),2,axis=0); P=lam*D.T@D; z=e.copy(); r=np.ones(n)
    for _ in range(14): W_=np.where(w>20,w,w*r); z=np.linalg.solve(np.diag(W_)+P,W_*e); r=1/(1+((e-z)/1.6)**2)
    return z
def flanc(i,p,F,m):
    """p : le bas, dans la toile 600x880 ; renvoie (le bas refait, ce qui a bougé)"""
    M=MA_[i]; o=p.copy(); a=np.float32(p[...,3])/255; f=F[...,3]>128; zb=(m[...,2]>=16)&(m[...,2]<34); tot=0
    occ=(a>.5).sum(1); yh=int(max(M[1],M[3])*880); yb=int(min(860,yh+M[4]*600*1.9+26)); ref=np.median(occ[yh-6:yh+30]); 
    lignes=np.nonzero(occ>ref*.78)[0]; lignes=lignes[(lignes>240)&(lignes<yb)]; 
    if len(lignes)<40: return o,0
    y0=int(lignes.min())+1
    for sens in (1,-1):
        X=(lambda x: x) if sens>0 else (lambda x: 599-x); A=a[:,::sens]; Fa=f[:,::sens]; Z=zb[:,::sens]; G=np.float32(p[:,::sens,:3]).copy(); ys=np.arange(y0,yb); e=np.zeros(len(ys)); w=np.ones(len(ys))
        for k,y in enumerate(ys):
            q=np.nonzero((A[y,:-6]>.5)&(A[y,3:-3]>.5)&(A[y,6:]>.5))[0]
            if not len(q): e[k]=np.nan; continue
            x=q[0]; e[k]=x+1-min(1,max(0,A[y,x]))-(A[y,x-1] if x>0 else 0)+.0
            if not Fa[y,max(0,x-3)] and not Fa[y,max(0,x-2)] and Z[y,min(599,x+2)] and Fa[y,min(599,x+2)]: w[k]=60
        if np.isnan(e).all(): continue
        ok=~np.isnan(e); e=np.interp(ys,ys[ok],e[ok])
        # une jupe, un short : jusqu'à son ourlet, pas plus bas (après, c'est la jambe)
        saut=[k for k in range(max(0,yh-60-y0),len(ys)-4) if e[k+4]-e[k]>6]
        if saut: n_=max(12,saut[0]-3); ys,e,w=ys[:n_],e[:n_],w[:n_]
        fin_=int(ys[-1])+1; w[-10:]=60; z=lisse(e,w,260.); z=np.where(w>20,e*.75+z*.25,z); t=np.clip((fin_-ys)/12.,0,1); z=z*t+e*(1-t)
        # la couleur : ce qui est neuf, et ce qui jure tout au bord
        for k,y in enumerate(ys):
            xs=np.arange(max(0,int(min(z[k],e[k]))-6),int(max(z[k],e[k]))+12); al=np.clip(xs+1-z[k],0,1); av=A[y,xs]; dedans=int(np.ceil(max(z[k],e[k])))+9
            R=G[max(0,y-2):y+3,dedans:dedans+9][A[max(0,y-2):y+3,dedans:dedans+9]>.95]
            if len(R)<8: continue
            r=R.mean(0); lr=lab(np.float32(r[None,None]))[0,0]; mi=np.clip(2*dedans-xs-1,0,599); src=G[y,mi]; src=r+(src-r)*.8; om=1-.13*(1-np.clip((xs-z[k])/9,0,1)); src=src*om[:,None]
            L=lab(np.float32(G[y:y+1,xs]))[0]; jure=np.maximum(np.clip((np.hypot(L[:,1]-lr[1],L[:,2]-lr[2])-7)/6,0,1),np.clip((lr[0]*.72-L[:,0])/8,0,1)); jure=np.maximum(jure,np.clip((L[:,0]-lr[0]-12)/8,0,1))*np.clip((z[k]+8-xs)/3,0,1)
            if w[k]>20: jure=jure*0
            t_=np.where(av<.9,1,jure)[:,None]; t_=np.where((w[k]>20)&(av[:,None]>.02),0,t_); col=G[y,xs]*(1-t_)+src*t_; keep=(xs<e[k]+14); nx=X(xs); o[y,nx,:3]=np.where(((al>0)&keep)[:,None],np.uint8(np.clip(np.round(col),0,255)),o[y,nx,:3]); na=np.where(xs<max(z[k],e[k])+2,al if w[k]<=20 else np.where(np.abs(z[k]-e[k])<.35,av,al),av); o[y,nx,3]=np.uint8(np.round(np.where(xs<max(z[k],e[k])+2,na,av)*255)); tot+=int((np.abs(na-av)>.4).sum())
            o[y,X(np.arange(0,max(0,int(min(z[k],e[k]))-6))),3]=0
    return o,tot
if __name__=='__main__':
    ids=[a for a in sys.argv[1:] if a in IDS] or IDS; T=[]; R=[]
    for i in ids:
        c=lis(A+f'{i}-c.webp'); F=lis(A+f'{i}.webp'); m=lis(A+f'{i}-m.webp'); p=np.zeros((H,W,4),np.uint8); p[240:]=c[640:1280,:600]; o,n=flanc(i,p,F,m); R.append((n,i))
        if 'ecrire' in sys.argv: c[640:1280,:600]=o[240:]; garde(A+f'{i}-c.webp',c)
        else:
            M=MA_[i]; cy=int((M[1]+M[3])/2*880); b=(110,cy-50,490,cy+110)
            for q in (p,o): g=Image.new('RGBA',(600,880),(60,37,144,255)); g.alpha_composite(Image.fromarray(q)); t=g.convert('RGB').crop(b).resize((311,131),Image.LANCZOS); ImageDraw.Draw(t).text((3,3),i,fill='yellow',stroke_width=2,stroke_fill='black'); T.append(t)
    R.sort(reverse=True); print(R[:24])
    for k0 in range(0,len(T),84): L_=T[k0:k0+84]; N=Image.new('RGB',(6*314,-(-len(L_)//6)*134)); [N.paste(t,((k%6)*314,(k//6)*134)) for k,t in enumerate(L_)]; N.save(TRAVAIL+f'out/fl{k0//84}.jpg',quality=93); print(N.size)
