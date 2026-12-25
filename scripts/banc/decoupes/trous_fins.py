"""trous_fins.py [ecrire] : les trous d'épingle (on voit le fond au travers d'une mèche) dans les figurines entières et la tête de leurs calques."""
from chemins import *
import sys; 
from matte import *
from banc import IDS
def trous(a,cheveux,maxi=40):
    """une piqûre (8 px au plus), ou un trou un peu plus grand s'il est au milieu des cheveux ; entre une main et la hanche, le jour est normal"""
    v=a[...,3]<215; lb,n=ndimage.label(v,structure=np.ones((3,3))); 
    if not n: return np.zeros(v.shape,bool),[]
    s=ndimage.sum(v,lb,range(1,n+1)); ob=ndimage.find_objects(lb); bon=[]
    for k in range(n):
        y,x=ob[k]
        if s[k]<=maxi and y.start>0 and x.start>0 and y.stop<a.shape[0] and x.stop<a.shape[1]:
            if s[k]>8:
                z=lb[y.start-1:y.stop+1,x.start-1:x.stop+1]==k+1; an=cv2.dilate(np.uint8(z),np.ones((3,3),np.uint8)).astype(bool)&~z
                if cheveux[y.start-1:y.stop+1,x.start-1:x.stop+1][an].mean()<.7: continue
            bon.append(k+1)
    return np.isin(lb,bon),[(int(s[b-1]),ob[b-1][1].start,ob[b-1][0].start) for b in bon]
def bouche(a,q):
    m=cv2.dilate(np.uint8(q),np.ones((3,3),np.uint8))*255; f=plein(a); f=cv2.inpaint(np.ascontiguousarray(f),m,2,cv2.INPAINT_TELEA); o=a.copy(); z=m>0; z&=cv2.dilate(np.uint8(q),np.ones((3,3),np.uint8))>0; o[z,:3]=f[z]; o[z&(a[...,3]>0)|q,3]=255; return o
if __name__=='__main__':
    E='ecrire' in sys.argv; tot=0
    for i in IDS:
        a=np.array(Image.open(A+f'{i}.webp').convert('RGBA')); ch=np.array(Image.open(A+f'{i}-m.webp').convert('RGBA'))[...,1]>90; q,L=trous(a,ch); c=np.array(Image.open(A+f'{i}-c.webp').convert('RGBA')); t=np.ascontiguousarray(c[:640,:600]); q2,L2=trous(t,ch[:640])
        gros=[x for x in L+L2 if x[0]>8]
        if gros: print(i,gros)
        tot+=len(L)+len(L2)
        if E and L: Image.fromarray(bouche(a,q)).save(A+f'{i}.webp','WEBP',lossless=False,quality=96,method=6,exact=True,alpha_quality=100)
        if E and L2: c[:640,:600]=bouche(t,q2); Image.fromarray(c).save(A+f'{i}-c.webp','WEBP',lossless=False,quality=96,method=6,exact=True,alpha_quality=100)
    print(tot,'trous')
