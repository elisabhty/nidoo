"""loupe_planche.py sortie planche id:x0,y0,x1,y1 … : agrandir des zones d'une planche faite avec ids=… (l'ordre est celui de IDS) ; ids lus dans out/<planche>.ids"""
from chemins import *
import sys; 
from PIL import Image,ImageDraw
def zo(sortie,L,cols=4,w=460):
    T=[]
    for s in L:
        pl,i,b=s.split(':'); ids=open(TRAVAIL+f'out/{pl}.ids').read().split(','); im=Image.open(TRAVAIL+f'out/{pl}.png').convert('RGB'); ch=im.height/(-(-len(ids)//8)); j=ids.index(i); X=(j%8)*600; Y=int((j//8+1)*ch)-880; x0,y0,x1,y1=map(int,b.split(','))
        t=im.crop((X+x0,Y+y0,X+x1,Y+y1)).resize((w,int((y1-y0)*w/(x1-x0))),Image.BICUBIC); ImageDraw.Draw(t).text((3,3),s,fill='white',stroke_width=2,stroke_fill='black'); T.append(t)
    R=[T[k:k+cols] for k in range(0,len(T),cols)]; N=Image.new('RGB',(cols*(w+5),sum(max(t.height for t in r)+5 for r in R)),(60,60,60)); y=0
    for r in R:
        for k,t in enumerate(r): N.paste(t,(k*(w+5),y))
        y+=max(t.height for t in r)+5
    N.save(TRAVAIL+f'out/{sortie}.jpg',quality=93); print(N.size)
if __name__=='__main__': zo(sys.argv[1],sys.argv[2:])
