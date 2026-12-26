"""Détourer les trois figurines « Deux tresses » de leur planche (planche.webp, ElevenLabs, 26 déc. 2026) et les mettre au format de l'appli : 600 × 880,
la tête un peu plus grande (celles de la maison le sont), le jour entre les jambes et sous les bras. Le modèle de détourage (ISNet, 178 Mo) n'est pas dans le dépôt."""
import os; from pathlib import Path; ICI=Path(__file__).resolve().parent; TRAVAIL=os.environ.get('TRESSES','/tmp/decoupes/tresses'); os.makedirs(TRAVAIL+'/w/m',exist_ok=True); os.makedirs(TRAVAIL+'/petits',exist_ok=True); os.chdir(TRAVAIL)
import cv2, numpy as np, onnxruntime as ort
from PIL import Image
from scipy import ndimage as nd
from pymatting import estimate_alpha_cf, estimate_foreground_ml
W,H=600,880
im=np.array(Image.open(ICI/'planche.webp').convert('RGB')); print(im.shape, im[:20].reshape(-1,3).mean(0), im[-20:].reshape(-1,3).mean(0))
so=ort.SessionOptions(); so.intra_op_num_threads=2; net=ort.InferenceSession(os.environ.get('ISNET','/home/claude/demo/modeles/isnet-general-use.onnx'),so,providers=['CPUExecutionProvider'])
def sil(rgb):
    h,w=rgb.shape[:2]; n=max(h,w); c=np.full((n,n,3),254,np.uint8); oy,ox=(n-h)//2,(n-w)//2; c[oy:oy+h,ox:ox+w]=rgb
    x=cv2.resize(c,(1024,1024),interpolation=cv2.INTER_AREA).astype(np.float32)/255-.5; o=net.run(None,{net.get_inputs()[0].name:x.transpose(2,0,1)[None]})[0].squeeze(); o=(o-o.min())/(o.max()-o.min()); return cv2.resize(o,(n,n),interpolation=cv2.INTER_CUBIC)[oy:oy+h,ox:ox+w].clip(0,1)
k=1920/1024
REGLE={'fi8':(1.04,320),'fa7':(1.09,264),'f20':(1.17,252)}  # la tête agrandie, et où est le menton (toile 880)
for nom,(x0,x1) in {'fi8':(92,356),'fa7':(376,640),'f20':(686,948)}.items():
    c=im[:,int(x0*k):int(x1*k)]; s=sil(c); 
    sur=cv2.erode((s>.95).astype(np.uint8),np.ones((9,9))); dehors=cv2.erode((s<.04).astype(np.uint8),np.ones((9,9)))
    # du blanc tout plat, loin de tout bord, est du fond ; de la laine blanche a du grain
    t=np.full(s.shape,.5); t[sur>0]=1; t[dehors>0]=0
    ys,xs=np.nonzero(s>.5); y0,y1=ys.min(),ys.max()+1; mil=(xs.min()+xs.max())/2; Y,X=np.mgrid[0:s.shape[0],0:s.shape[1]]
    # du blanc pur en dessous du haut (entre les bras et le corps, entre les jambes) : le fond, jamais l'habit
    h_=y1-y0; bornes={'fi8':(.44,.885),'fa7':(.40,.905),'f20':(.55,.905)}[nom]
    g=cv2.GaussianBlur(c,(0,0),.8).astype(int); blanc=(g.min(2)>=(240 if nom!='f20' else 246))&(g.max(2)-g.min(2)<(9 if nom!='f20' else 6))&(Y>y0+bornes[0]*h_)&(Y<y0+bornes[1]*h_)
    if nom=='fi8': blanc&=~((np.abs(X-mil)<92)&(Y<y0+.555*h_))&~(Y>y0+.868*h_)  # (son T-shirt et ses chaussettes sont blancs)
    lbl,nb=nd.label(blanc,structure=np.ones((3,3))); tb=nd.sum(blanc,lbl,range(1,nb+1)) if nb else []; blanc=np.isin(lbl,[q+1 for q in range(nb) if tb[q]>=6]); print(nom,'blanc',int(blanc.sum()))
    # une manche claire, au bord franc : pleine
    couette=(Y>y0+(.50 if nom=='fi8' else .455)*h_)&(Y<y0+.60*h_)&(np.abs(X-mil)>(120 if nom=='fi8' else 105))
    t[(s>.80)&(cv2.erode((s>.5).astype(np.uint8),np.ones((5,5)))>0)&(t==.5)&~(couette&(g.min(2)>150)&(nom!='f20'))]=1
    t[cv2.dilate(blanc.astype(np.uint8),np.ones((5,5)))>0]=.5; t[blanc]=0
    al=estimate_alpha_cf(c/255.,t,laplacian_kwargs={'epsilon':1e-6}); al=np.clip((al-.04)/.92,0,1); n,et,st,_=cv2.connectedComponentsWithStats((al>.2).astype(np.uint8)); g=1+np.argmax(st[1:,4]); al[et!=g]*=0
    F=estimate_foreground_ml(c/255.,al)
    ys,xs=np.nonzero(al>.5); y0,y1=ys.min(),ys.max()+1; e=864/(y1-y0); xm=(xs.min()+xs.max()+1)/2
    # l'axe du corps au milieu de la toile : le milieu des deux chaussures et du crâne
    haut=np.nonzero(al[y0:y0+int(.2*(y1-y0))]>.5)[1]; bas=np.nonzero(al[y1-60:y1]>.5)[1]; xm=((haut.min()+haut.max())/2+(bas.min()+bas.max())/2)/2
    k_,men=REGLE[nom]; p=np.dstack([F*al[...,None],al]).astype(np.float32); p=cv2.GaussianBlur(p,(0,0),.28/e)
    # la tête un peu plus grande, comme celles de l'appli ; du menton aux épaules, on passe en douceur à la taille du corps
    dm=8+(men-8)*k_; yy=np.arange(H,dtype=float); L=70
    corps=(872-dm)  # le reste, du menton aux semelles
    def pas(sb): r=np.clip((yy-dm)/L,0,1); r=r*r*(3-2*r); return k_*(1-r)+sb*r
    lo,hi=.5,1.2
    for _ in range(40):
        sb=(lo+hi)/2; tot=(1/pas(sb))[int(round(dm)):872].sum()
        if tot>872-men: lo=sb
        else: hi=sb
    inv=1/pas(sb); ys_=np.concatenate([[0],np.cumsum(inv)])[:H]; ys_=ys_-ys_[8]+8
    r=np.clip((yy-dm-6)/110,0,1); r=r*r*(3-2*r); sx=k_*(1-r)+1.0*r
    my=np.float32(np.repeat(((ys_-8)/e+y0)[:,None],W,1)); mx=np.float32((np.arange(W)[None]-W/2+.5)/sx[:,None]/e+xm-.5)
    q=cv2.remap(p,mx,my,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_CONSTANT,borderValue=0); a=np.clip(q[...,3],0,1); rgb=np.where(a[...,None]>.004,q[...,:3]/np.maximum(a[...,None],.004),0).clip(0,1); a[a<.02]=0; print('corps %.3f menton %.3f'%(sb,dm/880))
    o8=(rgb*255); mn=o8.min(2); mx_=o8.max(2); yy2,xx2=np.mgrid[0:H,0:W]; dx2=np.abs(xx2-300)
    # de minces jours blancs restés entre le bras, la main et la hanche, et tout en haut de l'entrejambe (relevés à la loupe)
    F={'fi8':[(214,484,229,514),(371,484,386,514),(196,548,204,566),(396,548,404,566)],'fa7':[(224,470,234,496),(368,470,378,496),(208,545,216,592),(384,545,392,592),(297,562,305,650)],'f20':[(214,540,224,585),(376,540,386,585),(296,556,306,582),(223,466,238,492),(364,466,379,492)]}[nom]
    bl=np.zeros((H,W))
    for x0_,y0_,x1_,y1_ in F:
        z=(slice(y0_,y1_),slice(x0_,x1_)); mil_=x0_>290 and x1_<310; v_=np.clip((mn[z]-(70 if mil_ else 138))/(50 if mil_ else 40),0,1)*((mx_-mn)[z]<(46 if mil_ else 44)); bl[z]=np.maximum(bl[z],v_)
    coeur=bl>.5; fil=bl>.05
    # au milieu, on voit au travers ; contre la hanche (un fil d'un pixel ou deux), l'ombre du bras le remplit
    cen=np.abs(xx2-300)<9; bouche=((bl>.12)&~cen)|(cen&(bl>.05)&(yy2<{'fa7':580,'f20':572}.get(nom,0))); bouche=cv2.dilate(bouche.astype(np.uint8),np.ones((3,3)))
    r8=np.uint8(np.round(rgb.clip(0,1)*255)); r8=cv2.inpaint(r8,bouche,3,cv2.INPAINT_TELEA); rgb=np.where((bouche>0)[...,None],r8/255.*np.where(cen,1,.86)[...,None],rgb)
    bl=np.where(cen&(bouche==0),bl,0); fil=bl>.05; a=a*(1-bl); a[a<.02]=0; ix=nd.distance_transform_edt(fil|(a<.5),return_distances=False,return_indices=True); rgb=np.where((fil&(a>0))[...,None],rgb[ix[0],ix[1]],rgb); print('fil',int(coeur.sum()))
    # un petit poil gris-blanc au bout d'une couette : la couleur de la mèche, pas celle du fond
    if nom=='fi8':
        L_=cv2.cvtColor(np.float32(rgb),cv2.COLOR_RGB2LAB)[...,0]; q_=(yy2>465)&(yy2<512)&(np.abs(xx2-300)>95)&(np.abs(xx2-300)<160)&(L_>58)&(np.hypot(*np.moveaxis(cv2.cvtColor(np.float32(rgb),cv2.COLOR_RGB2LAB)[...,1:],2,0))<20)&(a>0); a=np.where(q_,a*np.clip((82-L_)/26,0,1),a); ix=nd.distance_transform_edt(q_|(a<.6),return_distances=False,return_indices=True); rgb=np.where(q_[...,None],rgb[ix[0],ix[1]],rgb); print('poils',int(q_.sum()))
    # un peu de netteté rendue
    f=rgb+.45*(rgb-np.dstack([cv2.GaussianBlur(np.float32(rgb[...,i]),(0,0),1.3) for i in range(3)])); o=np.dstack([f.clip(0,1)*255,a*255]).round().astype(np.uint8); Image.fromarray(o).save(f'w/{nom}.png'); print(nom,'échelle %.3f'%e,(xs.min(),xs.max(),y0,y1),c.shape)
from PIL import Image as I
v=Image.new('RGB',(1800,880),(95,70,150)); [v.paste(Image.open(f'w/{n}.png'),(i*600,0),Image.open(f'w/{n}.png')) for i,n in enumerate(('fi8','fa7','f20'))]; v.save('w/vue.jpg',quality=92)
