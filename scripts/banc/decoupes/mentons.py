"""Où la tête des calques n'a plus la couleur de la figurine entière (elles devraient être identiques, sauf contre le col)."""
from chemins import *
import sys; 
from matte import *
from banc import IDS
import re
VS=open(DEPOT+'src/lib/visages.ts').read()
def chin(i):
    m=re.search(r"\b"+i+r": \{.*?\be: \[([^\]]+)\].*?\bmo: \[([^\]]+)\]",VS) or None
    if not m:
        m=re.search(r"\b"+i+r": \{(.*?)\}",VS); return None
    e=[float(v) for v in m[1].split(',')]; mo=[float(v) for v in m[2].split(',')]; return (mo[1]+(e[2]-e[0])*600/880*.42)*880   # R = CH/CW
if __name__=='__main__':
    D=sys.argv[1] if len(sys.argv)>1 else A; R=[]; T=[]
    for i in IDS:
        f=np.array(Image.open(A+f'{i}.webp').convert('RGBA')); c=np.array(Image.open(D+f'{i}-c.webp').convert('RGBA')); t=np.zeros((H,W,4),np.uint8); t[:640]=c[:640,:600]; ok=(f[...,3]>250)&(t[...,3]>250); Lf,Lt=lab(cv2.GaussianBlur(f[...,:3],(0,0),.7)),lab(cv2.GaussianBlur(t[...,:3],(0,0),.7)); d=np.sqrt(((Lf-Lt)**2).sum(2))*ok; q=d>8; n=int(q.sum()); y=chin(i); R.append((n,i,round(y) if y else None))
    R.sort(reverse=True); print(R[:40])
