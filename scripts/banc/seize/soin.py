"""Petits restes blancs de la planche, au cou et au col : repeints avec ce qui les entoure."""
from masques import *
# (x0,y0,x1,y1, boucher les trous ?, clarté à partir de laquelle c'est un reste)
R_={'fi9':[(327,345,342,357,1,40)],'gf7':[(232,317,254,333,1,46)],'ga7':[(331,330,339,337,0,86)],'fa8':[(290,325,316,331,0,66)],'f21':[(299,347,313,355,0,68)],'fi10':[(112,462,152,500,0,34),(446,466,484,502,0,34)],'gi8':[(352,26,380,52,0,34)]}
for i,z in R_.items():
    f=np.array(Image.open(T+f'w/{i}.png')); L=lab(f[...,:3]); C=np.hypot(L[...,1],L[...,2])
    for x0,y0,x1,y1,b,s in z:
        q=(X>=x0)&(X<x1)&(Y>=y0)&(Y<y1); k=q&((C<24)&(L[...,0]>s) if i not in('f21',) else (L[...,0]>s))
        if b: k|=q&(f[...,3]<250)
        k=di(k,1)&q; k&=(f[...,3]>0)|bool(b); src=f[...,:3].copy()
        # ce qui est transparent ne doit rien donner : on le remplit d'abord avec le voisin plein
        vide=(f[...,3]<250); ix=nd.distance_transform_edt(vide|k,return_distances=False,return_indices=True); src=np.where((vide&~k)[...,None],src[ix[0],ix[1]],src).astype(np.uint8); n=cv2.inpaint(src,np.uint8(k),3,cv2.INPAINT_TELEA); f[k,:3]=n[k]
        if b: f[k,3]=255
    Image.fromarray(f).save(T+f'w/{i}.png')
# une mèche perdue, sous l'oreille
f=np.array(Image.open(T+'w/fi9.png')); f[(X>=172)&(X<202)&(Y>=316)&(Y<352)]=0; f[(X>=202)&(X<213)&(Y>=333)&(Y<352)]=0; Image.fromarray(f).save(T+'w/fi9.png')
# le blanc du papier, resté dans la fente entre le bras et le corps : une ombre, comme dans un vrai pli. Et, dans des cheveux noirs, un éclat trop blanc
import io,contextlib
oh_={a:float(b)*H for a,b in re.findall(r"^\s+(\w+): \{ oh: ([\d.]+)",open(REP+'src/lib/tenues.ts').read(),re.M)}
for i in QUI:
    with contextlib.redirect_stdout(io.StringIO()): f,m,o=faire(i)
    f=f.copy(); L=lab(f[...,:3]); C=np.hypot(L[...,1],L[...,2]); men=menton(i); pl=f[...,3]>60
    if i[:2] not in ('gf','gm'):
        ch=(m[...,1]>127)&(L[...,0]>38); L2=L.copy(); L2[...,0]=np.where(ch,38+(L[...,0]-38)*.3,L[...,0]); r=np.clip(cv2.cvtColor(np.float32(L2),cv2.COLOR_LAB2RGB)*255,0,255); f[...,:3]=np.where(ch[...,None],np.uint8(r),f[...,:3])
    pe=(m[...,0]>127)&(Y>men+60)&(Y<.72*H)&(np.abs(X-300)>52); ha=(m[...,2]>=10)&(m[...,2]<34)
    z=m[...,2]*(m[...,0]<128)*(m[...,1]<128); man=(z==10)&(np.abs(X-300)>84); ba=(z>=16)&(z<34); l0=np.float32(np.where(pl,L[...,0],60)); th=l0-cv2.morphologyEx(l0,cv2.MORPH_OPEN,EL(4)); C0=np.hypot(L[...,1],L[...,2])
    fente=(di(pe,4)&di(ha,4))|(di(man,4)&di(ba,4)&(Y>oh_[i]-30)); fente&=(np.abs(X-300)>62)&(Y>men+60)&(Y<700)&pl; tl=22 if i in ('f21','fa8','gm7','ga7') else 14
    k=fente&(L[...,0]>(60 if tl>20 else 46))&(C0<(14 if tl>20 else 22))&(th>tl); k=(k|(di(k,2)&fente&(th>tl*.5)&(C0<24)))
    if i in ('gi8','gi9','gm9','b8'): k|=fente&di(pe,3)&di(ha,3)&(L[...,0]>(48 if i[:2]=='gi' else 60))&(th>9)&(C0<(38 if i[:2]=='gi' else 24))
    k=gros(k,3)
    if k.any():
        k=di(k,1)&pl; vide=(f[...,3]<250); ix=nd.distance_transform_edt(vide|k,return_distances=False,return_indices=True); src=np.where((vide&~k)[...,None],f[ix[0],ix[1],:3],f[...,:3]).astype(np.uint8); n=cv2.inpaint(src,np.uint8(k),3,cv2.INPAINT_TELEA); om=cv2.GaussianBlur(np.float32(k),(0,0),1.)[...,None]; q=np.float32(n)*(1-.45*om); f[...,:3]=np.where(k[...,None],np.uint8(q.clip(0,255)),f[...,:3]); f[...,3]=np.where(k&~vide,255,f[...,3])
    print(i,int(k.sum())); Image.fromarray(f).save(T+f'w/{i}.png')
# le liseré clair du papier, au bord des habits et de la peau : la teinte de ce qui est juste derrière
for i in QUI:
    with contextlib.redirect_stdout(io.StringIO()): f,m,o=faire(i)
    f=f.copy(); al=f[...,3]; d=nd.distance_transform_edt(al>127); L=lab(f[...,:3]); ch=m[...,1]>127; dedans=(d>4)&(d<10)&~ch; w=np.float32(dedans); b=cv2.GaussianBlur(w,(0,0),2.6); mi=np.dstack([cv2.GaussianBlur(np.float32(L[...,k])*w,(0,0),2.6) for k in range(3)])/np.maximum(b,1e-4)[...,None]
    k=(d<4.2)&(al>0)&~di(ch,2)&(b>.004)&(Y<.93*H); ec=L[...,0]-mi[...,0]; t=np.clip((ec-2)/7,0,1)*k*np.clip((4.6-d)/1.6,0,1); L2=L+(mi+np.dstack([np.clip(ec,-4,3),0*ec,0*ec])-L)*t[...,None]; r=np.clip(cv2.cvtColor(np.float32(L2),cv2.COLOR_LAB2RGB)*255,0,255); f[...,:3]=np.where((t>0)[...,None],np.uint8(np.round(r)),f[...,:3]); print(i,'liseré',int((t>.3).sum())); Image.fromarray(f).save(T+f'w/{i}.png')
