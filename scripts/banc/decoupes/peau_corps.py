"""peau_corps.py : sous le menton, la part de peau (mains, bras, cou, ventre) démêlée de l'habit, au lieu d'un contour au pixel près."""
from chemins import *
import sys; 
from matte import *
def demeler(f,R,G,B,ymin,quel=''):
    op=f[...,3]>=8; ferme=f[...,3]>200; P=plein(f); L=lab(P); sk=(R>=250)&(G<6)&ferme; ot=(R<6)&(G<6)&(B!=50)&ferme; yy,xx=np.mgrid[0:H,0:W]; bas=yy>ymin; lb,n=ndimage.label(di(sk&bas,16)); RR=R.astype(float).copy(); fait=np.zeros((H,W),bool)
    dS=ndimage.distance_transform_edt(~sk); dT=ndimage.distance_transform_edt(sk); 
    for s in ndimage.find_objects(lb):
        if s is None: continue
        y0,y1,x0,x1=max(int(ymin),s[0].start-4),min(H,s[0].stop+4),max(0,s[1].start-4),min(W,s[1].stop+4); z=(slice(y0,y1),slice(x0,x1)); k=sk[z]
        if k.sum()<40: continue
        t=np.full(k.shape,.5); t[k&(dT[z]>2.2)]=1; t[ot[z]&(dS[z]>9)]=0; t[(G[z]>5)&(dS[z]>3)]=0; t[(B[z]==50)&(R[z]<250)]=0
        v=~op[z]
        if (t==1).sum()<30: t[k&(dT[z]>1.2)]=1
        if (t==1).sum()<20 or (t==0).sum()<20: continue
        ix=ndimage.distance_transform_edt((t==.5)|v,return_distances=False,return_indices=True); loin=v&(ndimage.distance_transform_edt(v)>2); t[loin]=t[ix[0],ix[1]][loin]
        I=cv2.GaussianBlur(P[z],(0,0),.5).astype(np.float64)/255; al=estimate_alpha_cf(I,t,laplacian_kwargs={'epsilon':1e-6}); al=np.clip((al-.04)/.92,0,1)
        # peau et habit presque de la même couleur : l'ancien contour en sait plus long
        Lz=np.float32(L[z]); mF,wF=local(Lz,np.float32(t==1)*np.float32(~v),6); mC,wC=local(Lz,np.float32(t==0)*np.float32(~v),6); e=np.linalg.norm((mF-mC)*[.7,1,1],axis=2); c=np.clip((e-14)/12,0,1)*(wF>.001)*(wC>.001); c=np.where((wF>.001)&(wC>.001),c,0); vieux=cv2.GaussianBlur(np.float32(R[z]/255.),(0,0),.7); al=al*c+vieux*(1-c)
        # l'ombre entre la main et le corps, plus sombre que l'une et que l'autre : elle suit la peau, sinon elle resterait claire autour d'une main foncée
        ombre=np.clip((np.minimum(mF[...,0],mC[...,0])-6-Lz[...,0])/8,0,1)*np.clip((7-dS[z])/2.5,0,1)*(wF>.001); teinte=np.degrees(np.arctan2(Lz[...,2],Lz[...,1])); chaud=np.clip((np.hypot(Lz[...,1],Lz[...,2])-9)/6,0,1)*(np.abs(teinte-np.degrees(np.arctan2(mF[...,2],mF[...,1])))<26); al=np.maximum(al,ombre*chaud)
        # un bord lisse, comme celui d'une main : pas de dents d'un pixel à l'autre
        vv=np.float32(~v); al=cv2.GaussianBlur(np.float32(al)*vv,(0,0),.9)/np.maximum(cv2.GaussianBlur(vv,(0,0),.9),1e-3)
        zone=(t==.5)&op[z]&(G[z]<6)&~((B[z]==50)); RR[z]=np.where(zone&~fait[z],al*255,RR[z]); fait[z]|=zone
    r=np.round(RR/8)*8; r=np.where(fait,np.where(RR>247,255,np.where(RR<6,0,np.clip(r,8,247))),R); return r.astype(int),fait
