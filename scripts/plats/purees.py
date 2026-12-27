"""Les purées et compotes des bébés de moins d'un an : rien posé dessus (un morceau de pomme crue ou des petits pois entiers donneraient une
mauvaise idée). La surface lisse d'une autre purée (DV01, DV09) prend leur couleur et leur place, dans leur propre bol."""
import json,os,numpy as np,cv2
from PIL import Image
T=os.environ.get('PLATS','/tmp/plats/'); S=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'planches.json')))
def case(i):
    P=next(p for p,l in S.items() if i in l); k=S[P].index(i); a=Image.open(T+f'src/{P}.png').convert('RGBA'); w,h=a.width//4,a.height//3; return P,(k%4*w,k//4*h),np.array(a.crop((k%4*w,k//4*h,k%4*w+w,k//4*h+h)))
def ellipse(a):
    """L'intérieur : ce qui n'a pas la couleur du bol ; son ellipse."""
    lab=cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2LAB).astype(np.float32); al=a[...,3]>200; ys,xs=np.where(al); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max()
    b=lab[(np.indices(al.shape)[0]>y0+(y1-y0)*.82)&al]; m=np.median(b,0); d=np.hypot(lab[...,1]-m[1],lab[...,2]-m[2]); q=((d>14)&al).astype(np.uint8); q=cv2.morphologyEx(q,cv2.MORPH_OPEN,np.ones((9,9),np.uint8))
    n,l,st,_=cv2.connectedComponentsWithStats(q); g=1+int(np.argmax(st[1:,4])); c,_=cv2.findContours((l==g).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); return cv2.fitEllipse(cv2.convexHull(max(c,key=len)))
def lisser(i,src,miroir):
    P,(X,Y),a=case(i); _,_,b=case(src); e,f=ellipse(a),ellipse(b)
    # la surface de l'une, posée dans l'ellipse de l'autre
    (cx,cy),(d1,d2),_=e; (ux,uy),(g1,g2),_=f; sx,sy=d2/g2*(-1 if miroir else 1),d1/g1
    B=cv2.warpAffine(cv2.cvtColor(b[...,:3],cv2.COLOR_RGB2LAB).astype(np.float32),np.float32([[sx,0,cx-sx*ux],[0,sy,cy-sy*uy]]),(a.shape[1],a.shape[0]),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    A=cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2LAB).astype(np.float32); y,x=np.indices(A.shape[:2]).astype(np.float32); r=np.hypot((x-cx)/(d2/2),(y-cy)/(d1/2))
    # sa couleur : celle de sa purée, là où rien n'est posé (la couronne)
    c=(r>.62)&(r<.86); mA,mB=np.median(A[c],0),np.median(B[(r<.86)],0); sA=np.median(np.abs(A[c]-mA),0); sB=np.median(np.abs(B[r<.86]-mB),0)
    N=(B-mB)*np.clip(sA/np.maximum(sB,.5),.7,1.25)*np.float32([1,.3,.3])+mA; R=.99 if i=='DV12' else .9; w=np.clip((R-r)/(.1 if i=='DV12' else .16),0,1)[...,None]; w=w*w*(3-2*w); N=A*(1-w)+N*w
    a[...,:3]=cv2.cvtColor(np.clip(N,0,255).round().astype(np.uint8),cv2.COLOR_LAB2RGB); a[...,3][r<.9]=255; return P,(X,Y),a
if __name__=='__main__':
    im={}
    for i,src,mi in (('DV02','DV09',0),('DV03','DV01',1),('DV04','DV09',1),('DV05','DV01',0),('DV11','DV01',1),('DV12','DV09',0)):
        P,o,a=lisser(i,src,mi); im.setdefault(P,Image.open(T+f'src/{P}.png').convert('RGBA')).paste(Image.fromarray(a,'RGBA'),o)
    for P,v in im.items(): v.save(T+f'src/{P}.png',compress_level=1)
