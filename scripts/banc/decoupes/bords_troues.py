"""bords_troues.py [ecrire] : dans l'épaisseur du bord, des pixels à moitié transparents (un détourage qui avait mordu) : refermés, avec la couleur d'à côté."""
from chemins import *
import sys
from bords_calques import *
from PIL import ImageDraw
DOUX={'gi7','fi7','f19','h19'}
def repare(i,q,chv):
    """un trou : un pixel à moitié transparent, avec du plein plus à l'extérieur que lui (hors des cheveux, dont le bord est doux)"""
    a=q[...,3]; vide=a<70; large=cv2.dilate(cv2.morphologyEx(np.uint8(np.pad(vide,14,constant_values=True)),cv2.MORPH_OPEN,EL(13)),EL(5))[14:-14,14:-14]>0; lb,n_=ndimage.label(vide,structure=np.ones((3,3))); k=ndimage.sum(vide,lb,range(1,n_+1)); petit=np.isin(lb,[t+1 for t in range(n_) if k[t]<=7])
    # (un vrai jour, étroit : entre deux jambes, entre la main et la hanche ; on n'y touche pas)
    jour=cv2.dilate(np.uint8(vide&~large&~petit),EL(13))>0; bord=cv2.dilate(np.uint8(large&vide),EL(11))>0
    ferme=(a>60)|petit; d=cv2.distanceTransform(np.pad(np.uint8(ferme),1),cv2.DIST_L2,5)[1:-1,1:-1]; gy,gx=np.gradient(cv2.GaussianBlur(np.float32(d),(0,0),1.)); n=np.maximum(np.hypot(gx,gy),1e-3); yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]].astype(np.float32); plus=np.zeros(a.shape,np.float32)
    for k in (1,1.6,2.2): plus=np.maximum(plus,cv2.remap(np.float32(a),np.float32(xx-gx/n*k),np.float32(yy-gy/n*k),cv2.INTER_LINEAR))
    # ou un point clair, seul, sur le tout dernier pixel
    L=lab(np.float32(np.where(a[...,None]>0,q[...,:3],0))); sur=(d>=3.4)&(d<6)&(a>240); loin,ix=ndimage.distance_transform_edt(~sur,return_indices=True); chv=chv|(loin>6.5); In=np.dstack([cv2.GaussianBlur(np.float32(L[...,t][ix[0],ix[1]]),(0,0),1.5) for t in range(3)]); jure=(a>90)&(d<3)&(np.linalg.norm(L-In,axis=2)>11)&(L[...,0]>In[...,0]+4)
    z=ferme&(((a<232)&(plus>np.float32(a)+34))|petit|jure)&~chv&~jour&bord; lb,n_=ndimage.label(cv2.dilate(np.uint8(z),EL(5))>0); k=ndimage.sum(z,lb,range(1,n_+1)) if n_ else []; z&=np.isin(lb,[t+1 for t in range(n_) if k[t]>=3])
    if not z.any(): return q,z
    zo=np.clip(cv2.GaussianBlur(np.float32(cv2.dilate(np.uint8(z),EL(9))>0),(0,0),1.5)*1.6-.3,0,1)*(~chv)*(~jour); b=cv2.morphologyEx(np.pad(np.uint8(a>110),12),cv2.MORPH_CLOSE,EL(5))[12:-12,12:-12]; S=cv2.GaussianBlur(np.float32(b),(0,0),1.5); li=np.clip((S-.5)*2.5+.5,0,1); an=a/255.*(1-zo)+li*zo
    g=np.float32(q[...,:3]); Pg=np.clip(cv2.cvtColor(In,cv2.COLOR_LAB2RGB)*255,0,255); e=np.linalg.norm(L-In,axis=2); kc=np.where(a<150,1,np.where(d<3.4,np.clip((e-6)/5,0,1),0))*zo; o=q.copy(); o[...,:3]=np.uint8(np.round(np.where((an>0)[...,None],g*(1-kc[...,None])+Pg*kc[...,None],g))); o[...,3]=np.uint8(np.round(an*255)); return o,z
if __name__=='__main__':
    R=[]; T=[]
    for i in IDS:
        f=lis(A+f'{i}.webp'); m=lis(A+f'{i}-m.webp'); C=(cv2.dilate(np.uint8(m[...,1]>40),np.ones((5,5)))>0)|(cv2.dilate(np.uint8((m[...,2]>=47)&(m[...,2]<60)),EL(9))>0); C[int(np.nonzero((f[...,3]>128).any(1))[0].max())-22:]=True; o,z=repare(i,f,C); n=int(z.sum()); c=lis(A+f'{i}-c.webp'); c2=c.copy(); nc=0
        for x,y,yd in ((0,0,0),(600,0,240),(0,640,240),(600,640,240)):
            C2=np.zeros((640,600),bool); C2[:min(640,H-yd)]=C[yd:yd+640]; C2|=(x==600 and y==640)&(np.mgrid[0:640,0:600][0]<450); t,zc=repare(i,c[y:y+640,x:x+600],C2); c2[y:y+640,x:x+600]=t; nc+=int(zc.sum())
        if n or nc: R.append((n,nc,i))
        if n>2:
            lb,k=ndimage.label(cv2.dilate(np.uint8(z),EL(15))); 
            for s in ndimage.find_objects(lb)[:4]:
                cx,cy=(s[1].start+s[1].stop)//2,(s[0].start+s[0].stop)//2; r=max(16,(max(s[1].stop-s[1].start,s[0].stop-s[0].start))//2)
                for q in (f,o): g=Image.new('RGBA',(W,H),(60,37,144,255)); g.alpha_composite(Image.fromarray(q)); t=g.convert('RGB').crop((cx-r,cy-r,cx+r,cy+r)).resize((186,186),Image.LANCZOS); ImageDraw.Draw(t).text((3,3),f'{i} {cx},{cy}',fill='yellow',stroke_width=2,stroke_fill='black'); T.append(t)
        if 'ecrire' in sys.argv:
            if n: garde(A+f'{i}.webp',o)
            if nc: garde(A+f'{i}-c.webp',c2)
    R.sort(reverse=True); print(len(R),R[:40]); T=T[:100]
    if T: N=Image.new('RGB',(1890,-(-len(T)//10)*189)); [N.paste(u,((k%10)*189,(k//10)*189)) for k,u in enumerate(T)]; N.save(TRAVAIL+'out/tr.jpg',quality=92); print(N.size)
