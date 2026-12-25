"""vue_bras.py sortie habit [ids=…] : tout le monde bras levés, cadré sur les flancs"""
from chemins import *
import sys
from mouvement import *
from banc import avatar,IDS
from PIL import ImageDraw
nom,hs=sys.argv[1],sys.argv[2].split(','); seuls=[a[4:].split(',') for a in sys.argv[3:] if a.startswith('ids=')]; ids=seuls[0] if seuls else IDS; W_=int(([a[2:] for a in sys.argv[3:] if a.startswith('w=')] or ['206'])[0])
C=[(i,h) for h in hs for i in ids]; bas=lambda h: (h,) if h in('robe','robemaille','velours','salopette') else (h,'jean')
m=MA(1.6); m.jpg(nom,[{'a':avatar(i,bas(h)),'g':'etire','n':''} for i,h in C],(.35,),w=200,cols=8,marge=.1); m.fin()
im=Image.open(O+nom+'.jpg'); n=len(C); r=-(-n//8); w=im.width/8; h=im.height/r; V=[]
for k,(i,x) in enumerate(C):
    X=(k%8)*w; Y=(k//8)*h; t=im.crop((int(X+w*.18),int(Y+h*.42),int(X+w*.82),int(Y+h*.84))); t=t.resize((W_,int(t.height*W_/t.width)),Image.LANCZOS); ImageDraw.Draw(t).text((3,3),f'{i} {x}' if len(hs)>1 else i,fill='yellow',stroke_width=2,stroke_fill='black'); V.append(t)
c=1890//(W_+3); H=V[0].height+3; par=c*max(1,1500//H)
for p in range(0,len(V),par):
    L=V[p:p+par]; N=Image.new('RGB',(c*(W_+3),-(-len(L)//c)*H)); [N.paste(t,((k%c)*(W_+3),(k//c)*H)) for k,t in enumerate(L)]; N.save(O+f'{nom}_{p//par}.jpg',quality=92); print(N.size)
