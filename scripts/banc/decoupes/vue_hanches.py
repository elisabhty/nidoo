"""vue_hanches.py sortie habit[,habit] : les hanches de tout le monde, bras levés"""
from chemins import *
import sys
from mouvement import *; from banc import avatar,IDS
from PIL import ImageDraw
n=sys.argv[1]; p=tuple(x for x in sys.argv[2].split(',') if x); m=MA(1.6); m.jpg(n,[{'a':avatar(i,p),'g':'etire','n':''} for i in IDS],(.45,),w=200,cols=8,marge=.1); m.fin()
im=Image.open(O+n+'.jpg'); w=im.width/8; L=-(-len(IDS)//8); h=im.height/L; V=[]
for k,i in enumerate(IDS):
    X=(k%8)*w; Y=(k//8)*h; t=im.crop((int(X+w*.16),int(Y+h*.5),int(X+w*.84),int(Y+h*.79))); t=t.resize((233,int(t.height*233/t.width)),Image.LANCZOS); ImageDraw.Draw(t).text((3,3),i,fill='yellow',stroke_width=2,stroke_fill='black'); V.append(t)
H=V[0].height+3; N=Image.new('RGB',(8*236,L*H)); [N.paste(t,((k%8)*236,(k//8)*H)) for k,t in enumerate(V)]; N.save(O+n+'_h.jpg',quality=92); print(N.size)
