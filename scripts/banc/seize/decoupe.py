"""Détourer les seize figurines (planches A à D) et les mettre au format de l'appli : 600 x 880, pieds en bas, tête en haut."""
import cv2,numpy as np,onnxruntime as ort,sys
from PIL import Image
from scipy import ndimage as nd
from pymatting import estimate_alpha_cf, estimate_foreground_ml
W,H=600,880
BO={'A':[(59,31,532,1231),(640,20,1055,1231),(1178,86,1592,1230),(1761,150,2172,1228)],'B':[(45,115,501,1206),(600,75,1053,1206),(1157,68,1619,1206),(1720,216,2191,1206)],
    'C':[(23,128,541,1204),(598,103,1050,1204),(1148,84,1622,1203),(1717,51,2195,1204)],'D':[(38,279,488,1214),(550,20,1040,1218),(1116,64,1642,1217),(1738,57,2205,1218)]}
QUI={'f21':'A1','h20':'A2','fa8':'A3','fi9':'A4','gi8':'B1','gf7':'B2','gm7':'B3','b7':'B4','fi10':'C1','gi9':'C2','gf8':'C3','gm8':'C4','b8':'D1','ga7':'D2','gf9':'D3','gm9':'D4'}
REGLE={'f21':(1.10,267),'h20':(1.15,278),'fa8':(1.07,267)}   # la tête un peu plus grande, comme celles de l'appli (combien, et où est le menton)
CLAIR={'gf8':'bas','ga7':'bas','gm8':'col'}   # une étoffe presque blanche : là, du blanc n'est pas forcément du fond
if __name__=='__main__':
    so=ort.SessionOptions(); so.intra_op_num_threads=2; net=ort.InferenceSession(__import__('os').environ.get('ISNET','/home/claude/demo/modeles/isnet-general-use.onnx'),so,providers=['CPUExecutionProvider'])
    def sil(rgb):
        h,w=rgb.shape[:2]; n=max(h,w); c=np.full((n,n,3),254,np.uint8); oy,ox=(n-h)//2,(n-w)//2; c[oy:oy+h,ox:ox+w]=rgb
        x=cv2.resize(c,(1024,1024),interpolation=cv2.INTER_AREA).astype(np.float32)/255-.5; o=net.run(None,{net.get_inputs()[0].name:x.transpose(2,0,1)[None]})[0].squeeze(); o=(o-o.min())/(o.max()-o.min()); return cv2.resize(o,(n,n),interpolation=cv2.INTER_CUBIC)[oy:oy+h,ox:ox+w].clip(0,1)
    P={s:np.array(Image.open(s+'.png').convert('RGB')) for s in 'ABCD'}
    for i in [a for a in sys.argv[1:] if a in QUI] or QUI:
        q=QUI[i]; b=BO[q[0]][int(q[1])-1]; im=P[q[0]]; x0,y0,x1,y1=max(0,b[0]-22),max(0,b[1]-20),min(2240,b[2]+22),min(1280,b[3]+24); c=im[y0:y1,x0:x1]; c=cv2.copyMakeBorder(c,30,30,30,30,cv2.BORDER_CONSTANT,value=(254,254,254)); s=sil(c); h_,w_=s.shape; Y,X=np.mgrid[0:h_,0:w_]
        s1=cv2.erode((s>.95).astype(np.uint8),np.ones((9,9))); s0=cv2.erode((s<.04).astype(np.uint8),np.ones((9,9))); t=np.full(s.shape,.5); t[s1>0]=1; t[s0>0]=0
        ys,xs=np.nonzero(s>.5); a0,a1=ys.min(),ys.max()+1; hh=a1-a0
        g=cv2.GaussianBlur(c,(0,0),.8).astype(int); blanc=(g.min(2)>=241)&(g.max(2)-g.min(2)<9)&(Y>a0+.30*hh)&(Y<a0+.905*hh)
        if CLAIR.get(i)=='bas': blanc&=(g.min(2)>=247)&(g.max(2)-g.min(2)<6)
        if CLAIR.get(i)=='col': blanc&=~((np.abs(X-w_/2)<70)&(Y<a0+.55*hh))
        # (les boutons, un col : pas le fond)
        l,n=nd.label(blanc,structure=np.ones((3,3))); k=nd.sum(blanc,l,range(1,n+1)) if n else []; fondlie=set(np.unique(l[(s<.3)&blanc])); blanc=np.isin(l,[z+1 for z in range(n) if k[z]>=14 and ((z+1) in fondlie or k[z]>120)])
        t[(s>.80)&(cv2.erode((s>.5).astype(np.uint8),np.ones((5,5)))>0)&(t==.5)&(g.min(2)<205)]=1
        t[cv2.dilate(blanc.astype(np.uint8),np.ones((5,5)))>0]=.5; t[blanc]=0
        al=estimate_alpha_cf(c/255.,t,laplacian_kwargs={'epsilon':1e-6}); al=np.clip((al-.04)/.92,0,1); n,et,st,_=cv2.connectedComponentsWithStats((al>.2).astype(np.uint8)); al[et!=1+np.argmax(st[1:,4])]=0
        F=estimate_foreground_ml(c/255.,al)
        # des cheveux noirs sur fond blanc : au bord, le gris d'un cheveu dit exactement combien il couvre le fond (sans quoi, un liseré blanc)
        Lc=cv2.cvtColor(np.float32(cv2.GaussianBlur(c,(0,0),2.)/255.),cv2.COLOR_RGB2LAB); coeur=cv2.erode((al>.95).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)))>0; ix=nd.distance_transform_edt(~coeur,return_distances=False,return_indices=True)
        noir=coeur&(Lc[...,0]<36)&(np.hypot(Lc[...,1],Lc[...,2])<15)&(Y<a0+.60*hh)
        if noir.sum()>9000 and i not in ('gf7','gm7','gf8','gm8','gf9','gm9'):
            l_,n_=nd.label(noir); noir=np.isin(l_,[z+1 for z,sl in enumerate(nd.find_objects(l_)) if sl[0].start<a0+.2*hh and (l_[sl]==z+1).sum()>300]); dn_=nd.distance_transform_edt(~noir); da_=nd.distance_transform_edt(~(coeur&(np.hypot(Lc[...,1],Lc[...,2])>=15))); zone=(dn_<50)&(dn_<da_+2); w=cv2.GaussianBlur(np.float32(noir),(0,0),9)+1e-5; Hc=np.dstack([cv2.GaussianBlur(np.float32(c[...,k]*noir),(0,0),9)/w for k in range(3)]); Hc=np.where((w>.02)[...,None],Hc,np.median(c[noir],0)).clip(8,60)
            f1=np.float32(c); cov=((250-f1)/(250-Hc)).mean(2); cov=np.clip((cov-.04)/.74,0,1); loin=nd.distance_transform_edt(al>.02); clair=(f1.min(2)>112)&(f1.max(2)-f1.min(2)<30)&zone&(loin<60); lc_,_=nd.label(((f1.min(2)>112)&(f1.max(2)-f1.min(2)<30))|(al<.02),structure=np.ones((3,3))); clair&=lc_==lc_[2,2]; clair=cv2.dilate(clair.astype(np.uint8),np.ones((7,7)))>0; loin=np.where(clair&zone,0,loin); dehors_=nd.distance_transform_edt(lc_!=lc_[2,2])<14; loin=np.where(dehors_,loin,99); a2=np.where(zone&(loin<14),np.minimum(cov,np.maximum(al,cov*(al>.01))),al); k_=np.clip((1-a2)*2.5,0,1)*zone*(loin<14)
            nu=(f1-(1-a2[...,None])*250)/np.maximum(a2[...,None],.15); nu=np.clip(nu,4,Hc+34); F=np.where(zone[...,None],np.where((loin<14)[...,None],(nu*(1-k_[...,None])+Hc*k_[...,None])/255.,F),F); al=a2; n,et,st,_=cv2.connectedComponentsWithStats((al>.12).astype(np.uint8)); al[et!=1+np.argmax(st[1:,4])]=0
        ys,xs=np.nonzero(al>.5); y0,y1=ys.min(),ys.max()+1; e=864/(y1-y0)
        bas=np.nonzero(al[y1-60:y1]>.5)[1]; haut=np.nonzero(al[y0+int(.18*hh):y0+int(.3*hh)]>.5)[1]; xm=(bas.min()+bas.max())/2
        if i not in ('fi9',): xm=(xm*2+(haut.min()+haut.max())/2)/3
        p=np.dstack([F*al[...,None],al]).astype(np.float32); p=cv2.GaussianBlur(p,(0,0),.28/e); M=np.float32([[e,0,W/2-xm*e],[0,e,8-y0*e]])
        r=cv2.warpAffine(p,M,(W,H),flags=cv2.INTER_LANCZOS4)
        if i in REGLE:
            k_,men=REGLE[i]; dm=8+(men-8)*k_; yv=np.arange(H,dtype=float); L=70
            def pas(sb): u=np.clip((yv-dm)/L,0,1); u=u*u*(3-2*u); return k_*(1-u)+sb*u
            lo,hi=.5,1.2
            for _ in range(40):
                sb=(lo+hi)/2
                if (1/pas(sb))[int(round(dm)):872].sum()>872-men: lo=sb
                else: hi=sb
            yo_=np.concatenate([[0],np.cumsum(1/pas(sb))])[:H]; yo_=yo_-yo_[8]+8; u=np.clip((yv-dm-6)/110,0,1); u=u*u*(3-2*u); sx=k_*(1-u)+u
            my=np.float32(np.repeat(((yo_-8)/e+y0)[:,None],W,1)); mx=np.float32((np.arange(W)[None]-W/2+.5)/sx[:,None]/e+xm-.5); r=cv2.remap(p,mx,my,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_CONSTANT,borderValue=0); print(i,'corps %.3f menton %.3f'%(sb,dm/880))
        a=np.clip(r[...,3],0,1); rgb=np.where(a[...,None]>.004,r[...,:3]/np.maximum(a[...,None],.004),0).clip(0,1); a[a<.02]=0
        # retouches à la loupe : la pointe d'une mèche, un jour dans une boucle, le tout haut de l'entrejambe
        yy,xx=np.mgrid[0:H,0:W]; mn=rgb.min(2)*255; ch=(rgb.max(2)-rgb.min(2))*255
        def ouvre(x0,y0,x1,y1,seuil,doux):
            global a,rgb
            z=(xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1); k=np.clip((mn-seuil)/doux,0,1)*(ch<44)*z; a=a*(1-k); fil=(k>.03); ix=nd.distance_transform_edt(fil|(a<.4),return_distances=False,return_indices=True); rgb=np.where(fil[...,None],rgb[ix[0],ix[1]],rgb)
        for w_ in {'fi9':[(178,292,206,345,42,45)]}.get(i,[]): ouvre(*w_)
        # l'entrejambe : là où le jour s'ouvre, et juste au-dessus
        bande=a[520:800,290:311]; ouv=np.nonzero(bande.min(1)<.4)[0]
        if len(ouv): yo=520+int(ouv[0]); xg=290+int(np.argmin(bande[min(ouv[0]+12,279)])); ouvre(xg-3,yo-26,xg+4,yo+70,95 if i not in ('gf8','ga7') else 175,60); print(i,'jour',yo,xg)
        f=rgb+.45*(rgb-np.dstack([cv2.GaussianBlur(np.float32(rgb[...,k]),(0,0),1.3) for k in range(3)])); o=np.dstack([f.clip(0,1)*255,a*255]).round().astype(np.uint8); Image.fromarray(o).save(f'w/{i}.png'); xs=np.nonzero((a>.1).any(0))[0]; print(i,'échelle %.3f'%e,'x',xs.min(),xs.max(),'blanc',int(blanc.sum()))
