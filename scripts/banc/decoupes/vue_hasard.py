"""vue_hasard.py sortie graine [geste] : tout le monde avec une tenue au hasard de la boutique, à l'arrêt ou en plein geste"""
from chemins import *
import sys,random
from mouvement import *; from banc import avatar,IDS
from PIL import ImageDraw
n,g=sys.argv[1],int(sys.argv[2]); ge=sys.argv[3] if len(sys.argv)>3 else None; r=random.Random(g)
H_=['colroule','chemise','mariniere','torsade','sweat','gilet','losanges','polo','demizip','blouse','capuche','noel']; B=['jupe','minijupe','jean','tailleur','satin','cotele','tonneau','short']; R=['robe','robemaille','velours','salopette']; V=['blazer','bomber','chevrons','doudoune','fourrure','manteau','perfecto','trench']; S=['baskets','bottes','mocassins','babies','bottines','retro','sabots','cavalieres']
def tenue():
    k=r.random(); o=[]
    if k<.22: o.append(r.choice(R))
    else:
        if r.random()<.6: o.append(r.choice(H_))
        if r.random()<.6: o.append(r.choice(B))
    if r.random()<.3: o.append(r.choice(V))
    if r.random()<.6: o.append(r.choice(S))
    return tuple(o)
C=[(i,tenue()) for i in IDS]; m=MA(1.6); G=['joie','etire','coucou','applaudit','courage','danse'] if ge=='tous' else [ge or 'joie']
m.jpg(n,[{'a':avatar(i,p),'g':G[k%len(G)],'n':''} for k,(i,p) in enumerate(C)],((0,.01,.02,.03,.04,.05,.45) if ge else (0,)),w=200,cols=12,marge=.1); m.fin()
im=Image.open(O+n+(".45".join(["-0",".png"]) if ge else ".jpg")).convert("RGB"); w=im.width/12; L=-(-len(C)//12); h=im.height/L; T=[]
for k,(i,p) in enumerate(C):
    X=(k%12)*w; Y=(k//12)*h; t=im.crop((int(X),int(Y),int(X+w),int(Y+h))); s=310/t.width; t=t.resize((310,int(t.height*s)),Image.LANCZOS); ImageDraw.Draw(t).text((3,3),i+' '+','.join(p),fill='yellow',stroke_width=2,stroke_fill='black'); T.append(t)
hh=T[0].height+3
for q in range(0,len(T),24): Z=T[q:q+24]; N=Image.new('RGB',(6*313,-(-len(Z)//6)*hh)); [N.paste(t,((k%6)*313,(k//6)*hh)) for k,t in enumerate(Z)]; N.save(O+f'{n}_{q//24}.jpg',quality=90); print(N.size)
