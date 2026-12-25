"""eclats_reparer.py [ecrire] : des restes du fond blanc d'origine : au bord de la joue de b3, et en éclats entre des boucles (figurine et planche)."""
from chemins import *
import sys
from bords_calques import *
E='ecrire' in sys.argv; V=[]
def montre(i,a,b,bo):
    for q in (a,b):
        g=Image.new('RGBA',(q.shape[1],q.shape[0]),(111,169,138,255)); g.alpha_composite(Image.fromarray(q)); V.append(g.convert('RGB').crop(bo).resize((464,int(464*(bo[3]-bo[1])/(bo[2]-bo[0]))),Image.LANCZOS))
# b3 : le liseré clair au bord de la joue : la couleur du dedans, en miroir ; et sur la planche, le vrai contour de la figurine
def b3(f,c):
    f,c=f.copy(),c.copy(); t=c[:640,:600]; zone=np.zeros((640,600),bool); zone[352:412,395:462]=True; zone[352:412,138:205]=True
    w=cv2.GaussianBlur(np.float32(zone&(np.mgrid[0:640,0:600][0]>366)),(0,0),2.); a=f[:640,:,3]; t[...,3]=np.where(zone&(np.mgrid[0:640,0:600][0]>366)&(np.mgrid[0:640,0:600][0]<406),np.maximum(t[...,3],a),t[...,3])
    for bo in ((172,390,206,420),(392,384,426,414)):
        z_=poids(bo,3.); a_=np.float32(t[...,3])/255; t[...,3]=np.uint8(np.round(255*(a_*(1-z_)+lisser(a_,4.)*z_)))   # (une marche, là où la joue rejoint le menton)
    for q in (f[:640],t):
        g=np.float32(q[...,:3]); plein_=np.uint8(q[...,3]>127); d=cv2.distanceTransform(plein_,cv2.DIST_L2,5); gy,gx=np.gradient(cv2.GaussianBlur(d,(0,0),1.5)); n=np.maximum(np.hypot(gx,gy),1e-3); yy,xx=np.mgrid[0:640,0:600]; pas=np.clip(2*(7.5-d),0,15); X=np.float32(xx+gx/n*pas); Y=np.float32(yy+gy/n*pas); C=cv2.remap(g,X,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        L,Lc=lab(g),lab(C); k_=np.clip((L[...,0]-Lc[...,0]-2)/5,0,1)*(d<7.5)*w; k_=np.where(q[...,3]<250,np.maximum(k_,np.clip((3-d)/2,0,1)*w),k_); k_=cv2.dilate(np.float32(k_),np.ones((3,3)))*w; k_=cv2.GaussianBlur(k_,(0,0),.7); q[...,:3]=np.uint8(np.clip(np.round(g*(1-k_[...,None])+C*k_[...,None]),0,255))
    return f,c
# les éclats : (boîte, seuil) ; remplacés par les cheveux d'autour
ECL={'f19':[((78,392,182,502),17),((420,392,522,516),17)],'fi7':[((112,376,138,400),14)],'fi5':[((467,424,483,452),14)],'f15':[((146,442,162,462),12)],'fi6':[((388,350,412,374),16)]}
def eclats(i,q,m):
    """q : la figurine (ou la tête de la planche) ; m : son masque"""
    g=np.float32(q[...,:3]); h_=q.shape[0]; L=lab(g); ch=np.hypot(L[...,1],L[...,2]); op=q[...,3]>200; ha=(m[:h_,:,1]>60)&op; tot=np.zeros((h_,600),bool)
    for b,s_ in ECL[i]:
        z=np.zeros((h_,600),bool); z[b[1]:b[3],b[0]:b[2]]=True; ok=ha&z; w=cv2.GaussianBlur(np.float32(ha),(0,0),6); ml=cv2.GaussianBlur(np.float32(np.minimum(L[...,0],45)*ha),(0,0),6)/np.maximum(w,1e-3); e=ok&(L[...,0]>ml+s_)&(ch<28); lb,n=ndimage.label(e,structure=np.ones((3,3))); k_=ndimage.sum(e,lb,range(1,n+1)) if n else []; e=np.isin(lb,[a+1 for a in range(n) if 2<=k_[a]<=90]); tot|=e
    d=cv2.dilate(np.uint8(tot),EL(5))>0; d&=op&~((m[:h_,:,2]>=10)&(m[:h_,:,2]<45)&(m[:h_,:,1]<60)); 
    if not d.any(): return q,0
    sur=np.float32(ha&~cv2.dilate(np.uint8(d),EL(3)).astype(bool)&(m[:h_,:,1]>200)&(ch<22)&(L[...,0]<60)); fl=lambda v: cv2.GaussianBlur(np.float32(v),(0,0),2.2)+cv2.GaussianBlur(np.float32(v),(0,0),6)*.02; r=np.dstack([fl(g[...,c_]*sur) for c_ in range(3)])/np.maximum(fl(sur),1e-4)[...,None]; rg=np.random.default_rng(3); r=np.float32(r)+cv2.GaussianBlur(rg.normal(0,1,(h_,600)).astype(np.float32),(0,0),.8)[...,None]*5; k_=cv2.GaussianBlur(np.float32(d),(0,0),.8)[...,None]; o=q.copy(); o[...,:3]=np.uint8(np.clip(np.round(g*(1-k_)+r*k_),0,255)); return o,int(tot.sum())
if __name__=='__main__':
    if 'b3' in IDS: f,c=lis(TRAVAIL+'avant/b3.webp'),lis(A+'b3-c.webp'); f2,c2=b3(f,c); montre('b3',f,f2,(385,335,465,415)); montre('b3',c[:640,:600],c2[:640,:600],(385,335,465,415)); montre('b3',f,f2,(130,335,210,415)); montre('b3',c[:640,:600],c2[:640,:600],(130,335,210,415))
    if E and 'b3' in IDS: garde(A+'b3.webp',f2); garde(A+'b3-c.webp',c2)
    for i in [j for j in ECL if j in IDS]:
        f,c,m=lis(TRAVAIL+'avant/'+i+'.webp'),lis(A+i+'-c.webp'),lis(A+i+'-m.webp'); f2,n1=eclats(i,f,m); t2,n2=eclats(i,c[:640,:600],m); c2=c.copy(); c2[:640,:600]=t2; print(i,n1,n2)
        for b,_ in ECL[i]: bo=(b[0]-10,b[1]-10,b[0]-10+max(b[2]-b[0]+20,b[3]-b[1]+20),b[1]-10+max(b[2]-b[0]+20,b[3]-b[1]+20)); montre(i,f,f2,bo); montre(i,c[:640,:600],t2,bo)
        if E: garde(A+i+'.webp',f2); garde(A+i+'-c.webp',c2)
    if not V: sys.exit()
    h=max(v.height for v in V)+3; N=Image.new('RGB',(4*467,-(-len(V)//4)*h),(60,60,60)); [N.paste(v,((k%4)*467,(k//4)*h)) for k,v in enumerate(V)]; N.save(TRAVAIL+'out/er.jpg',quality=92); print(N.size)
