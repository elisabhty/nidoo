"""compact.py planche [x0,y0,x1,y1] : les têtes d'une planche, serrées (out/<planche>_c0.jpg…)."""
from chemins import *
import sys
from PIL import Image,ImageDraw
O=TRAVAIL+'out/'; pl=sys.argv[1]; b=[int(v) for v in (sys.argv[2] if len(sys.argv)>2 else '70,30,530,370').split(',')]
LA=int(sys.argv[3]) if len(sys.argv)>3 else 267; PAS=LA+3; COL=1890//PAS; PAR=COL*max(1,int(1500//((b[3]-b[1])*LA/(b[2]-b[0])+3))); ids=open(O+pl+'.ids').read().split(','); im=Image.open(O+pl+'.png').convert('RGB'); ch=im.height/(-(-len(ids)//8)); T=[]
for j,i in enumerate(ids):
    X=(j%8)*600; Y=int((j//8+1)*ch)-880; w=int(sys.argv[3]) if len(sys.argv)>3 else 267; t=im.crop((X+b[0],Y+b[1],X+b[2],Y+b[3])).resize((w,int((b[3]-b[1])*w/(b[2]-b[0]))),Image.LANCZOS); ImageDraw.Draw(t).text((3,3),i,fill='white',stroke_width=2,stroke_fill='black'); T.append(t)
h=T[0].height+3
for p in range(0,len(T),PAR):
    L=T[p:p+PAR]; N=Image.new('RGB',(COL*(PAS),-(-len(L)//COL)*h)); [N.paste(t,((k%COL)*PAS,(k//COL)*h)) for k,t in enumerate(L)]; N.save(O+f'{pl}_c{p//PAR}.jpg',quality=92); print(N.size)
