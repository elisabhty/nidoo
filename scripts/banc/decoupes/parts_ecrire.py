"""parts_ecrire.py [ecrire] [id…] : les masques HD avec la part de cheveux de chaque pixel (vert), le reste à sa matière (rouge : peau ; bleu : zone)."""
from chemins import *
import sys
from matte_tous import *
from zones_cheveux import Z
import shutil
M0=SOURCES+'masques/'   # les masques d'avant, une fois pour toutes
if not os.path.isdir(M0):
    os.makedirs(M0)
    for i in IDS: shutil.copy(A+f'{i}-m.webp',M0)
# des « non » qui sont de la peau (les autres sont un habit)
PEAU={'b2':[0,1],'h05':[0],'f05':[0],'f14':[0],'f19':[0,1],'f07':[0],'f18':[0,1],'fi7':[0],'fa1':[0,1],'fa6':[0,1],'h10':[0],'ga1':[0,1],'gm4':[0],'fi8':[0,1],'fa8':[0],'fi9':[0],'b8':[0],'ga7':[0,1,2,3],'h21':[0],'h22':[0],'h23':[0,1,2]}
# un peu de peau entre la moustache et la bouche, posé en « net »
PEAU_NET={'h09':[1],'h11':[1]}
BOUCHE={'h02','h03','h09','h11','h12','h15'}
# une tresse posée sur l'épaule, dès la tempe (un col haut, une capuche passent derrière elle) : (polygone, y où elle commence à passer devant, y où elle y est)
DEVANT={'f11':([(338,190),(470,190),(450,520),(352,520)],190,191),'fa5':([(130,180),(252,180),(262,270),(262,520),(150,520)],180,181),
 # (les deux tresses de fi8, fa7 et f20 : tout ce qui descend sous l'oreille)
 'fi8':([(100,284),(500,284),(500,530),(100,530)],284,285),'fa7':([(100,242),(500,242),(500,490),(100,490)],242,243),'f20':([(100,254),(500,254),(500,500),(100,500)],254,255),
 # (les longues barbes de h21, h22 et gm10, posées sur le pull ; le bouc de h23)
 'h21':([(100,236),(500,236),(500,430),(100,430)],236,237),'h22':([(100,232),(500,232),(500,430),(100,430)],232,233),'gm10':([(100,250),(500,250),(500,440),(100,440)],250,251),'h23':([(240,252),(360,252),(360,352),(240,352)],252,253),
 # (et la barbe de h12, au milieu de ses cheveux longs : elle est devant, eux passent derrière un col)
 'h12':([(188,240),(188,262),(194,275),(199,287),(206,298),(215,308),(226,317),(240,325),(258,331),(278,334.5),(300,335.5),(320,334.5),(340,329.5),(358,322),(372,314),(385,304),(394,293),(400,282),(404,272),(408,262),(408,240)],200,201)}
def fait(i):
    f=np.array(Image.open(A+f'{i}.webp').convert('RGBA')); m=np.array(Image.open(M0+f'{i}-m.webp').convert('RGBA')); L=lab(plein(f)); X=zones(i,L); z=Z.get(i,{})
    al=np.float32(Image.open(TRAVAIL+f'matte/{i}.png'))/255; op=f[...,3]>=8; al=np.where(op,al,0)
    # hors de la figurine et tout près du bord : la part du pixel plein le plus proche
    R=m[...,0].astype(int).copy(); B=m[...,2].astype(int).copy(); connu=(m[...,1]<=90)&op; vieux=(B>=60)&(B<110)&di(X['sourcil'],14)&~X['sourcil']; R[vieux]=255; B[vieux]=0
    for n,P in enumerate(z.get('non',[])):
        q=dessin(P,L)
        if n in PEAU.get(i,[]): R[q]=255; B[q]=0
        else: R[q]=0; B[q]=10
        connu|=q
    bij=np.zeros((H,W),bool)
    for n,P in enumerate(z.get('net',[])):
        q=couvert(P)>.5 if not(isinstance(P,dict) and 'test' in P) else dessin(P,L)
        if n in PEAU_NET.get(i,[]): R[q]=255; B[q]=0
        elif i in BOUCHE: R[q]=255; B[q]=0   # la bouche suit la peau, comme chez les autres
        else: R[q]=0; B[q]=50; bij|=di(q,1+z.get('bord',2))
        connu|=q
    bz=(B>=60)&(B<110); fin=bz&~cv2.morphologyEx(bz.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8)).astype(bool); R[fin]=255; B[fin]=0; bz&=~fin; lb,n=ndimage.label(bz,structure=np.ones((3,3)))   # une miette de sourcil, loin de lui
    if n: s=ndimage.sum(bz,lb,range(1,n+1)); mie=np.isin(lb,[k+1 for k in range(n) if s[k]<60]); R[mie]=255; B[mie]=0
    S0=(B>=60)&(B<110)&~di(X['sourcil'],14)&di(al>.55,3); S=di(S0,2)&di(al>.55,2)&(al<.9)&(al>.02)&~X['non']&(B<60); R[S]=0; B[S]=85; al=np.where(S,0,al)
    if i=='gf5': R[207:215,372:400]=255; B[207:215,372:400]=0   # des reflets de la monture
    if i=='gm3': R[186:190,350:370]=255; B[186:190,350:370]=0   # un petit épi sous le sourcil
    if X['sourcil'].any():
        # (contre une mèche, son bord aussi : entre les deux, un fil gardait l'ancienne couleur)
        S=X['sourcil']|(di(X['sourcil'],2)&~X['non']&(di(al>.55,2))&(al<.9)); R[S]=0; B[S]=85; al=np.where(S,0,al); connu|=S
    # un pixel qui était rangé avec les cheveux et qui n'en est pas (ou pas tout à fait) : la matière connue la plus proche
    sur=connu&(al<.3); ix=ndimage.distance_transform_edt(~sur,return_distances=False,return_indices=True); flou_=~connu&(al<.985); R[flou_]=R[ix[0],ix[1]][flou_]; B[flou_]=B[ix[0],ix[1]][flou_]
    G=np.round(al*255/8)*8; G=np.clip(G,0,255); G[al>.985]=255; G[al<.02]=0
    r=np.round(R*(1-al)); r=np.round(r/8)*8; r[(al<.02)&(R>=250)]=255; r=np.clip(r,0,255)
    b=np.where(G>90,0,B); b=np.where(bij&(G>0)&(G<255),50,b); r=np.where(bij&(G>0)&(G<255)&(B==50),0,r)   # contre une monture, une perle : il garde sa part
    if i in DEVANT:
        P,ya,yb=DEVANT[i]; q=dessin(P); yy=np.mgrid[0:H,0:W][0]; v=np.round(9*np.clip((yy-ya)/(yb-ya),0,1)); b=np.where((G>90)&q,v,b)
    o=np.dstack([r,G,b,np.full((H,W),255)]).astype(np.uint8); o[~op,:3]=0; return i,o,m,al,f
if __name__=='__main__':
    ids=[a for a in sys.argv[1:] if a in TOUS] or [i for i in IDS if i in TOUS]; t0=t1=0
    for i in ids:
        i,o,m,al,f=fait(i); p=A+f'{i}-m.webp'; Image.fromarray(o).save(TRAVAIL+f'matte/{i}-m.webp','WEBP',lossless=True,quality=100,method=6,exact=True); t1+=os.path.getsize(TRAVAIL+f'matte/{i}-m.webp'); t0+=os.path.getsize(M0+f'{i}-m.webp')
        if 'ecrire' in sys.argv: shutil.copy(TRAVAIL+f'matte/{i}-m.webp',p)
    print(len(ids),'masques',round(t0/1024),'→',round(t1/1024),'Ko')
