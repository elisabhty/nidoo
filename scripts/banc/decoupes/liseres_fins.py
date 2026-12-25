"""liseres_fins.py : sur le tout dernier pixel du contour, un trait plus clair (ou d'une autre teinte) que ce qu'il borde, sur une certaine longueur."""
from chemins import *
import sys
from bords_calques import *
from PIL import ImageDraw
PLANS=((0,0,0),(600,0,240),(0,640,240),(600,640,240))
def traits(i,f,m,SE):
    """le masque des derniers pixels à reteinter, la couleur du dedans, et la liste"""
    a=f[...,3]; d=cv2.distanceTransform(np.pad(np.uint8(a>127),1),cv2.DIST_L2,5)[1:-1,1:-1]; L=lab(np.float32(np.where(a[...,None]>0,f[...,:3],0))); sur=(d>=3.4)&(d<5.5); loin,ix=ndimage.distance_transform_edt(~sur,return_indices=True); In=np.dstack([cv2.GaussianBlur(np.float32(L[...,k][ix[0],ix[1]]),(0,0),1.5) for k in range(3)])
    b=(a>150)&(d<1.6); e=L-In; dL=e[...,0]; de=np.hypot(e[...,1],e[...,2]); chv=(m[...,1]>90)|(cv2.dilate(np.uint8((m[...,2]>=47)&(m[...,2]<60)),EL(9))>0)|(loin>6.5);   # (ni un bijou, ni rien de trop fin pour avoir un dedans)
    z=b&~chv&((dL>SE)|((dL>5)&(de>12))); z2=cv2.dilate(np.uint8(z),np.ones((3,3)))>0; lb,n=ndimage.label(z2&(a>0)&(d<2.4),structure=np.ones((3,3))); o=np.zeros((H,W),bool); R=[]
    for j,s in enumerate(ndimage.find_objects(lb)):
        w=(lb[s]==j+1)&z[s]; k=int(w.sum()); h=max(s[0].stop-s[0].start,s[1].stop-s[1].start)
        if k<12 or h<11: continue
        o[s]|=lb[s]==j+1; R.append((k*float(np.clip(dL[s][w],0,40).mean()+de[s][w].mean()),k,i,s[1].start,s[0].start,s[1].stop,s[0].stop,round(float(dL[s][w].mean())),round(float(de[s][w].mean()))))
    # au bas d'une chaussure de couleur, dans les creux : un point clair, même tout petit
    ch=(m[...,2]>=34)&(m[...,2]<46)&(a>200)
    if ch.sum()>800 and np.median(L[...,0][ch])<78:
        ys=np.nonzero(ch.any(1))[0]; yy=np.mgrid[0:H,0:W][0]; dans=(d>=4.6)&(d<7.5); i2=ndimage.distance_transform_edt(~dans,return_distances=False,return_indices=True); I2=np.dstack([cv2.GaussianBlur(np.float32(L[...,k][i2[0],i2[1]]),(0,0),1.5) for k in range(3)]); pt=(yy>ys.max()-36)&(a>60)&(d<4.2)&(L[...,0]-I2[...,0]>9)&(np.hypot(L[...,1],L[...,2])<np.hypot(I2[...,1],I2[...,2])+2); z3=(cv2.dilate(np.uint8(pt),np.ones((3,3),np.uint8))>0)&(yy>ys.max()-36)&(a>0)&(d<4.4)
        if pt.sum()>3: In=np.where(z3[...,None],I2,In); dL=np.where(z3,np.maximum(dL,20),dL); o|=z3; R.append((float(pt.sum())*5,int(pt.sum()),i,int(np.nonzero(z3)[1].min()),int(np.nonzero(z3)[0].min()),int(np.nonzero(z3)[1].max()),int(np.nonzero(z3)[0].max()),9,9))
    P=np.clip(cv2.cvtColor(In,cv2.COLOR_LAB2RGB)*255,0,255); k=np.clip((np.maximum(dL,de)-2)/4,0,1)*o; k=np.where(o&(a<=150),1,k); return k,P,R
if __name__=='__main__':
    n=[x for x in sys.argv[1:] if x.replace('.','').isdigit()]; SE=float(n[0]) if n else 7; R=[]; ch=[]
    for i in [x for x in sys.argv[1:] if x in IDS] or IDS:
        f=lis(A+f'{i}.webp'); m=lis(A+f'{i}-m.webp'); k,P,r=traits(i,f,m,SE); R+=r
        if r and 'ecrire' in sys.argv:
            n_=f.copy(); n_[...,:3]=np.uint8(np.round(f[...,:3]*(1-k[...,None])+P*k[...,None])); garde(A+f'{i}.webp',n_); c=lis(A+f'{i}-c.webp'); ch.append(i)
            for x,y,yd in PLANS: h=min(640,H-yd); q=c[y:y+h,x:x+600]; w=(k[yd:yd+h]>.01)&(q[...,3]>0)&(np.abs(q[...,:3].astype(int)-f[yd:yd+h,:,:3]).max(-1)<20); q[...,:3]=np.where(w[...,None],n_[yd:yd+h,:,:3],q[...,:3])
            garde(A+f'{i}-c.webp',c)
    R.sort(reverse=True); print(len(R),'traits',len(ch)); T=[]
    for r in R[:120]:
        i,x0,y0,x1,y1=r[2:7]; cx,cy=(x0+x1)//2,(y0+y1)//2; q=max(16,min(40,max(x1-x0,y1-y0)*.55)); f=Image.open(A+f'{i}.webp').convert('RGBA'); g=Image.new('RGBA',f.size,(60,37,144,255)); g.alpha_composite(f); u=g.convert('RGB').crop((int(cx-q),int(cy-q),int(cx+q),int(cy+q))).resize((186,186),Image.BICUBIC); ImageDraw.Draw(u).text((3,3),f'{i} {cx},{cy}',fill='yellow',stroke_width=2,stroke_fill='black'); T.append(u)
    if T: N=Image.new('RGB',(1890,-(-len(T)//10)*189)); [N.paste(u,((k%10)*189,(k//10)*189)) for k,u in enumerate(T)]; N.save(TRAVAIL+'out/lf.jpg',quality=92)
