"""cols_vestes.py [voir|ecrire] : le fond sombre du col d'une veste passe DERRIÈRE le cou (image <veste>-d.webp), d'un seul tenant ; devant, il ne reste que
le col, coupé net. Avant, deux bavures noires étaient collées sur le cou, et on voyait le jour entre lui et le col."""
from chemins import *
import sys
from cols_habits import *
# par veste : bord intérieur gauche et droit du col de devant (de haut en bas), les deux pointes du dos, le sommet de son arc, la couleur (Lab) de son fond
V={
 'manteau':dict(g=[(126.6,14),(126.6,24),(127,36),(126.8,48),(126.4,57),(126.6,66)],d=[(215,14),(214.4,24),(213.4,36),(213.6,47),(215,55),(215.4,66)],haut=[(118,19),(140,17.4),(169,16.8),(200,17.4),(224,19)],lab=(15,14,18)),
 'trench':dict(g=[(117.6,12),(117.6,30),(117.6,42),(118.4,50),(119.6,58)],d=[(202.6,12),(202.8,28),(202.4,40),(202.8,50),(202,58)],haut=[(113,15.6),(130,14),(158,13.2),(188,14),(206,15.8)],lab=(17,6,11)),
 'blazer':dict(g=[(124.4,12),(124.2,24),(123,38),(122,48),(122,60)],d=[(203.4,12),(204.6,26),(206,40),(206.8,50),(206.8,60)],haut=[(118,16),(138,14.4),(162,13.8),(190,14),(208,15)],lab=(4,.3,.4)),
 'fourrure':dict(g=[(140,14),(139.8,28),(138.6,44),(137.8,56),(138,66)],d=[(222.6,14),(220,28),(219.2,40),(221.4,50),(223.6,57),(224,66)],haut=[(132,19),(152,17.4),(180,16.8),(208,17.4),(228,19)],lab=(27,8,17)),
 'bomber':dict(g=[(118.8,11),(117.4,26),(117.8,38),(118.2,46),(118.8,54),(121,62)],d=[(199.6,11),(200.8,24),(200.4,38),(199,46),(198.4,52),(196,60)],haut=[(112,14.6),(132,13.2),(157,12.6),(184,13.2),(204,14.6)],lab=(5,4,2)),
 'perfecto':dict(g=[(113,12),(112.4,26),(110.8,40),(109.7,50),(109.4,62)],d=[(191,10),(193,22),(194.6,35),(195.6,46),(196,60)],haut=[(108,15.6),(124,13.6),(150,12.6),(178,12.2),(195,13.4)],lab=(4,1,.6)),
 'chevrons':dict(bas=[(94.6,27.6),(99,33.8),(105,38.8),(114,43.8),(122,47.4),(130,51),(138,53.9),(146,56.4)],bas2=[(200,52.8),(210,51),(219,48.8),(226,45.4),(232,41),(237,35.6),(243.6,28.6)],haut=[(94.6,28.4),(110,21.6),(126,15),(143,10.6),(158,8.6),(172.5,8),(187,8.6),(202,10.6),(218,15.4),(232,22),(243.6,28.8)],x=(143,202)),
 'doudoune':dict(bas=[(101.6,26.6),(106,31.8),(111,36.8),(118,40.8),(126,43.8),(134,45.8),(148,47.4)],bas2=[(201,46.4),(212,44.2),(220,41.8),(228,37.8),(234,33),(240.6,27)],haut=[(101.6,27.4),(114,20.6),(129,14.8),(145,10.6),(160,8.6),(174,8),(188,8.6),(203,10.6),(218,15),(230,20.6),(240.6,27.2)],x=(145,203))}
def fait_v(n):
    im=lis(O0+n+'.webp'); h,w=im.shape[:2]; I=np.float32(im[...,:3]); a=np.float32(im[...,3])/255; I=np.where((a>.6)[...,None],I,proche(I,a>.6)); q=V[n]; yy,xx=np.mgrid[0:h,0:w]; rg=np.random.default_rng(11)
    if 'g' in q:
        g,d=courbe(q['g']),courbe(q['d']); y0=q['g'][-1][1]; mil=couv(g+[(p[0],p[1]) for p in d[::-1]],h,w)   # entre les deux bords
        a1=a*(1-mil*np.clip((y0-2-yy)/3,0,1)); S=G(a1>.5,1.15); lis_=np.clip((S-.5)*1.95+.5,0,1); cx=(q['g'][0][0]+q['d'][0][0])/2; dedans=np.clip((62-np.abs(xx-cx))/6,0,1)*np.clip((yy-8)/3,0,1)*np.clip((h-60-yy)/20,0,1); bord=ndimage.distance_transform_edt(~(cv2.morphologyEx(np.uint8(a1>.5),cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8))>0))<3; ouvert=ndimage.binary_fill_holes((a1>.5))|(yy>h-70); 
        # seulement l'ouverture : le bord qui regarde vers le milieu
        gx=cv2.Sobel(G(a1,1.5),cv2.CV_32F,1,0); vers=np.where(xx<cx,gx<-.05,gx>.05); k=dedans*bord*G(vers,1.)*1.6; k=np.clip(k,0,1); a1=a1*(1-k)+lis_*k
        haut_=courbe(q['haut']); xg=min(p[0] for p in q['g'])-7; xd=max(p[0] for p in q['d'])+7; D=couv(haut_+[(xd,y0-4),(xg,y0-4)],h,w); D=np.minimum(D,np.where((xx+.5>xg)&(xx+.5<xd),1,0)); n_=G(rg.normal(0,1,(h,w)),.9)*2.2
        u=np.clip(np.minimum(xx-xg,xd-xx)/22,0,1); Lz=np.dstack([q['lab'][0]*(1.18-.36*u)+n_*q['lab'][0]/28,np.full((h,w),q['lab'][1]),np.full((h,w),q['lab'][2])]); C=rgb(Lz)
    else:
        x0,x1=q['x']; b1,b2=courbe(q['bas']),courbe(q['bas2']); H_=courbe(q['haut']); D0=couv(H_+[(p[0],p[1]) for p in b2[::-1]]+[(p[0],p[1]) for p in b1[::-1]],h,w)   # tout l'intérieur, du bord de devant à l'arc du haut
        pan=D0*np.where((xx<x0)|(xx>=x1),1,0); a1=a*(1-np.where((xx<x0+1)|(xx>=x1-1),D0,0)); S=G(a1>.5,.9); k=np.clip(G(ndimage.distance_transform_edt(~(cv2.morphologyEx(np.uint8(a1>.5),cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8))>0))<2,.6),0,1)*np.where((yy<70)&(xx>q['haut'][0][0]+2)&(xx<q['haut'][-1][0]-2),1,0); a1=a1*(1-k)+np.clip((S-.5)*2.3+.5,0,1)*k
        # le milieu : les deux pans, continués en miroir, qui se rejoignent
        XG=np.float32(2*x0-1.5-xx); XD=np.float32(2*x1+.5-xx); m=(x0+x1)/2; Y=np.float32(yy); src=np.where((pan>.97)[...,None],I,proche(I,(pan>.97)&(ndimage.distance_transform_edt(pan>.5)>2))); Cg=cv2.remap(np.float32(src),XG,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); Cd=cv2.remap(np.float32(src),XD,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); t=np.clip((xx-m)/16+.5,0,1)[...,None]; C=np.where((xx<x0)[...,None],src,np.where((xx>=x1)[...,None],src,Cg*(1-t)+Cd*t)); om=1-.22*np.exp(-((xx-m)/26.)**2); LC=lab(C); LC[...,0]*=om; C=rgb(LC)
        bas_=couv(H_+[(q['bas2'][-1][0],62),(q['bas'][0][0],62)],h,w); D=np.where(yy<62,bas_,0)*np.where(yy<58,1,np.clip((62-yy)/4,0,1)); D=np.where((D0>.5)|(a>.5)|((xx>=x0)&(xx<x1)),D,0)
        D=np.minimum(D,np.where(yy<np.interp(xx,[p[0] for p in q['bas']]+[p[0] for p in q['bas2']],[p[1]+5 for p in q['bas']]+[p[1]+5 for p in q['bas2']]),1,0))
    if 'bas' in q: a1=np.where((yy<np.interp(xx,[p[0] for p in q['bas']]+[p[0] for p in q['bas2']],[p[1]-3 for p in q['bas']]+[p[1]-3 for p in q['bas2']]))&(xx>q['bas'][0][0]+4)&(xx<q['bas2'][-1][0]-4),0,a1)
    lb,m_=ndimage.label(a1>.02); k_=ndimage.sum(np.ones(lb.shape),lb,range(1,m_+1)); a1=np.where(np.isin(lb,[z_+1 for z_ in range(m_) if k_[z_]<150]),0,a1)   # (ni filet, ni miette)
    # les couleurs du bord coupé : pas de fond clair qui traîne
    o=np.dstack([np.clip(np.round(I),0,255),np.round(np.clip(a1,0,1)*255)]).astype(np.uint8); dd=np.dstack([np.clip(np.round(C),0,255),np.round(np.clip(D,0,1)*255)]).astype(np.uint8); dd[dd[...,3]==0,:3]=0; return o,dd
if __name__=='__main__':
    D_=T if 'ecrire' in sys.argv else TRAVAIL+'tenue/'; os.makedirs(D_,exist_ok=True)
    for n in V:
        o,d=fait_v(n); garde(D_+n+'.webp',o); p_=doux(n,lis(O0+n+'.webp'),np.array(Image.open(O0+n+'-p.webp').convert('RGBA')))[1]; Image.fromarray(np.dstack([p_,p_,p_])).save(D_+n+'-p.webp','WEBP',lossless=True,quality=100,method=6); Image.fromarray(d).save(D_+n+'-d.webp','WEBP',quality=92,method=6,alpha_quality=100,use_sharp_yuv=True); print(n,os.path.getsize(D_+n+'-d.webp'),end=' | ')
