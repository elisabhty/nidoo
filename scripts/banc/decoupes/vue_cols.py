"""vue_cols.py nom [ids=a,b] [habits=…] [boite=x0,y0,x1,y1] : l'encolure de chaque vêtement du haut, portée, en gros (out/<nom>N.jpg)."""
from chemins import *
import sys
from essai import *
from PIL import ImageDraw
P={a.split('=')[0]:a.split('=')[1] for a in sys.argv[2:] if '=' in a}; nom=sys.argv[1]
H=(P.get('habits') or 'colroule,chemise,mariniere,torsade,sweat,gilet,losanges,polo,demizip,blouse,capuche,noel,robe,robemaille,velours,salopette,manteau,trench,blazer,fourrure,bomber,chevrons,doudoune,perfecto').split(','); ids=(P.get('ids') or 'f07,h18').split(','); b=[int(v) for v in P.get('boite','195,262,405,412').split(',')]
C=[(i,h) for h in H for i in ids]; prep(); e=E(2); V={'manteau','trench','blazer','fourrure','bomber','chevrons','doudoune','perfecto'}; sous=P.get('sous','')
e.b.rendre([{'a':banc.avatar(i,porte=tuple(([sous] if sous and h in V else [])+[h])),'n':''} for i,h in C],O+nom+'.png',w=300,cols=8,marge=.12,fond='#6FA98A',attente=280000,noms=False); print(e.b.errs); e.fin()
im=Image.open(O+nom+'.png').convert('RGB'); ch=im.height/(-(-len(C)//8)); T=[]; w=int(P.get('w',466)); k_=1890//(w+3); hh=int((b[3]-b[1])*w/(b[2]-b[0]))
for j,(i,h) in enumerate(C):
    X=(j%8)*600; Y=int((j//8+1)*ch)-880; t=im.crop((X+b[0],Y+b[1],X+b[2],Y+b[3])).resize((w,hh),Image.LANCZOS); ImageDraw.Draw(t).text((3,3),f'{h} {i}',fill='yellow',stroke_width=2,stroke_fill='black'); T.append(t)
par=k_*max(1,1500//(hh+3))
for p in range(0,len(T),par):
    L=T[p:p+par]; N=Image.new('RGB',(k_*(w+3),-(-len(L)//k_)*(hh+3))); [N.paste(t,((k%k_)*(w+3),(k//k_)*(hh+3))) for k,t in enumerate(L)]; N.save(O+f'{nom}{p//par}.jpg',quality=93); print(N.size)
