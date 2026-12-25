from chemins import *
import sys,random; 
from mouvement import *
import banc
from banc import IDS,avatar
H=['colroule','chemise','mariniere','torsade','sweat','gilet','losanges','polo','demizip','blouse','capuche','noel']; B=['jupe','short','jean','tonneau','cotele','satin','tailleur','minijupe']; V=['manteau','fourrure','trench','blazer','bomber','chevrons','doudoune','perfecto']; R=['robe','robemaille','velours','salopette']; S=['bottes','baskets','mocassins','babies','bottines','retro','sabots','cavalieres']; T=['bonnet','casquette','paille','fleurs','couronne','noeud']
def tenue(i,k,rnd):
    fem=i[0]=='f' or i[:2] in('fi','fa') or i[:2]=='gf'; bebe=i[0]=='b'
    q=rnd.random(); L=[]
    if q<.42: L=[rnd.choice(H),rnd.choice(B if fem else ['short','jean','cotele','tailleur','jean'])]
    elif q<.72: L=[rnd.choice(V)]+([rnd.choice(B if fem else ['jean','cotele','tailleur'])] if rnd.random()<.6 else [])
    elif q<.9 and fem: L=[rnd.choice(R)]
    elif q<.9: L=['salopette']
    else: L=[rnd.choice(H)]
    if rnd.random()<.6: L.append(rnd.choice(S))
    if rnd.random()<.4: L.append(rnd.choice(T if fem else ['bonnet','casquette','paille']))
    if rnd.random()<.25: L.append('echarpe')
    if rnd.random()<.2: L.append('lunettes')
    if rnd.random()<.15: L.append('montre')
    return tuple(L)
if __name__=='__main__':
    nom=sys.argv[1]; graine=int(sys.argv[2]); a,b=int(sys.argv[3]),int(sys.argv[4]); t=float(sys.argv[5]) if len(sys.argv)>5 else .3
    rnd=random.Random(graine); G=['joie','coucou','danse','etire','applaudit','courage']; C=[]
    for j,i in enumerate(IDS):
        p=tenue(i,j,rnd); g=G[(j+graine)%len(G)]; C.append({'a':avatar(i,p),'g':g,'n':f"{i} {'+'.join(p)} {g}"})
    m=MA(1.4); m.jpg(nom,C[a:b],(t,),w=220,cols=7,marge=.16); m.fin()
