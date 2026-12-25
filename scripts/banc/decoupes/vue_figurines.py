"""vue_figurines.py [sha] [calques] : tout ce qui a changé dans les figurines (ou dans leurs planches en calques) depuis ce commit, zone par zone : avant | après."""
from chemins import *
import sys,subprocess,io
from bords_calques import *
from PIL import ImageDraw
sha=sys.argv[1] if len(sys.argv)>1 else 'HEAD'; cal='calques' in sys.argv; T=[]; R=[]; N_=DEPOT
def vieux(i,s): return np.array(Image.open(io.BytesIO(subprocess.run(['git','-C',N_,'show',f'{sha}:public/art/persos/hd/{i}{s}.webp'],capture_output=True).stdout)).convert('RGBA'))
def fond(q): a=q[...,3:]/255.; return q[...,:3]*a+np.array([60,37,144])*(1-a)
for i in IDS:
    s='-c' if cal else ''; n=lis(A+f'{i}{s}.webp'); v=vieux(i,s); e=np.linalg.norm(lab(np.float32(fond(n)))-lab(np.float32(fond(v))),axis=2)>9; lb,k=ndimage.label(cv2.dilate(np.uint8(e),EL(13)))
    for j,o in enumerate(ndimage.find_objects(lb)):
        c=int((e[o]&(lb[o]==j+1)).sum())
        if c>=(14 if cal else 6): R.append((c,i,o,v,n))
R.sort(key=lambda t:-t[0]); print(len(R),'zones ;',[(c,i) for c,i,*_ in R[:12]])
for c,i,o,v,n in R[:480]:
    cx,cy=(o[1].start+o[1].stop)//2,(o[0].start+o[0].stop)//2; r=max(17,max(o[1].stop-o[1].start,o[0].stop-o[0].start)//2+3)
    for q in (v,n): t=Image.fromarray(np.uint8(fond(q))).crop((cx-r,cy-r,cx+r,cy+r)).resize((116,116),Image.LANCZOS); ImageDraw.Draw(t).text((2,2),f'{i} {cx},{cy}',fill='yellow',stroke_width=1,stroke_fill='black'); T.append(t)
for p in range(0,len(T),256): L_=T[p:p+256]; P=Image.new('RGB',(16*118,-(-len(L_)//16)*118)); [P.paste(u,((k%16)*118,(k//16)*118)) for k,u in enumerate(L_)]; P.save(TRAVAIL+f'out/cf{p//256}.jpg',quality=91); print(P.size)
