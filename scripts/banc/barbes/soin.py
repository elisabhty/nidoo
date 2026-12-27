"""Petits restes blancs de la planche, au cou et au col : repeints avec ce qui les entoure."""
from masques import *
# (x0,y0,x1,y1, boucher les trous ?, clarté à partir de laquelle c'est un reste)
# des cheveux châtains : au bord, l'encre du papier les verdit ; ils gardent la teinte de ceux de derrière
f=np.array(Image.open(T+'w/h23.png')); L=lab(f[...,:3]); al=f[...,3]; d=nd.distance_transform_edt(al>100); ch=(Y<262)&(L[...,0]<62)&(al>0); w=np.float32(ch&(d>5)&(L[...,0]<45)&(L[...,1]>5)); b=cv2.GaussianBlur(w,(0,0),6)+1e-6; mi=np.dstack([cv2.GaussianBlur(L[...,k]*w,(0,0),6)/b for k in range(3)])
peau=nd.distance_transform_edt(~((L[...,0]>55)&(L[...,2]>22)&(d>3))); k=np.clip((7.5-d)/3,0,1)*ch*(b>1e-4)*(peau>4); cl=np.minimum(L[...,0],mi[...,0]+9); L2=np.dstack([L[...,0]+(cl-L[...,0])*k,L[...,1]+(mi[...,1]-L[...,1])*k,L[...,2]+(mi[...,2]-L[...,2])*k]); r=np.clip(cv2.cvtColor(np.float32(L2),cv2.COLOR_LAB2RGB)*255,0,255); f[...,:3]=np.where((k>0)[...,None],np.uint8(np.round(r)),f[...,:3]); Image.fromarray(f).save(T+'w/h23.png')
# le blanc du papier, resté dans la fente entre le bras et le corps : une ombre, comme dans un vrai pli. Et, dans des cheveux noirs, un éclat trop blanc
import io,contextlib
for i in QUI:
    with contextlib.redirect_stdout(io.StringIO()): f,m,o=faire(i)
    f=f.copy(); L=lab(f[...,:3]); C=np.hypot(L[...,1],L[...,2]); men=menton(i); pl=f[...,3]>60
    if i in ('h21','h22'):
        ch=(m[...,1]>127)&(L[...,0]>38); L2=L.copy(); L2[...,0]=np.where(ch,38+(L[...,0]-38)*.3,L[...,0]); r=np.clip(cv2.cvtColor(np.float32(L2),cv2.COLOR_LAB2RGB)*255,0,255); f[...,:3]=np.where(ch[...,None],np.uint8(r),f[...,:3])
    pe=(m[...,0]>127)&(Y>men+60)&(Y<.72*H)&(np.abs(X-300)>52); ha=(m[...,2]>=10)&(m[...,2]<34)
    z=m[...,2]*(m[...,0]<128)*(m[...,1]<128); man=(z==10)&(np.abs(X-300)>84); ba=(z>=16)&(z<34); l0=np.float32(np.where(pl,L[...,0],60)); th=l0-cv2.morphologyEx(l0,cv2.MORPH_OPEN,EL(4)); C0=np.hypot(L[...,1],L[...,2])
    fente=(di(pe,4)&di(ha,4))|(di(man,4)&di(ba,4)&(Y>o['hem']-30)); fente&=(np.abs(X-300)>62)&(Y>men+60)&(Y<700)&pl; tl=22 if i in ('h22','gm10') else 14
    k=fente&(L[...,0]>(60 if tl>20 else 46))&(C0<(14 if tl>20 else 22))&(th>tl); k=(k|(di(k,2)&fente&(th>tl*.5)&(C0<24)))
    if False: k|=fente&di(pe,3)&di(ha,3)&(L[...,0]>(48 if i[:2]=='gi' else 60))&(th>9)&(C0<(38 if i[:2]=='gi' else 24))
    if i=='h21': k&=(C0<7)&(L[...,0]>70)
    k=gros(k,3)
    if k.any():
        k=di(k,1)&pl; vide=(f[...,3]<250); ix=nd.distance_transform_edt(vide|k,return_distances=False,return_indices=True); src=np.where((vide&~k)[...,None],f[ix[0],ix[1],:3],f[...,:3]).astype(np.uint8); n=cv2.inpaint(src,np.uint8(k),3,cv2.INPAINT_TELEA); om=cv2.GaussianBlur(np.float32(k),(0,0),1.)[...,None]; q=np.float32(n)*(1-.45*om); f[...,:3]=np.where(k[...,None],np.uint8(q.clip(0,255)),f[...,:3]); f[...,3]=np.where(k&~vide,255,f[...,3])
    print(i,int(k.sum())); Image.fromarray(f).save(T+f'w/{i}.png')
# le liseré clair du papier, au bord des habits et de la peau : la teinte de ce qui est juste derrière
for i in QUI:
    with contextlib.redirect_stdout(io.StringIO()): f,m,o=faire(i)
    f=f.copy(); al=f[...,3]; d=nd.distance_transform_edt(al>127); L=lab(f[...,:3]); ch=m[...,1]>127; dedans=(d>4)&(d<10)&~ch; w=np.float32(dedans); b=cv2.GaussianBlur(w,(0,0),2.6); mi=np.dstack([cv2.GaussianBlur(np.float32(L[...,k])*w,(0,0),2.6) for k in range(3)])/np.maximum(b,1e-4)[...,None]
    k=(d<4.2)&(al>0)&~di(ch,2)&(b>.004)&(Y<.93*H); ec=L[...,0]-mi[...,0]; t=np.clip((ec-2)/7,0,1)*k*np.clip((4.6-d)/1.6,0,1); L2=L+(mi+np.dstack([np.clip(ec,-4,3),0*ec,0*ec])-L)*t[...,None]; r=np.clip(cv2.cvtColor(np.float32(L2),cv2.COLOR_LAB2RGB)*255,0,255); f[...,:3]=np.where((t>0)[...,None],np.uint8(np.round(r)),f[...,:3]); print(i,'liseré',int((t>.3).sum())); Image.fromarray(f).save(T+f'w/{i}.png')
