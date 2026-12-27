"""Tenues, traits, relevés à la main : ce que l'appli et le banc doivent savoir des seize."""
import re; from masques import *; from ecrire import ajoute
A=REP+'public/art/persos/hd/'
for i in QUI:
    m=np.array(Image.open(REP+f'scripts/banc/sources/masques/{i}-m.webp').convert('RGB')).astype(int); z=np.where((m[...,0]<128)&(m[...,1]<128),m[...,2],0)
    mi=[q.min() for x in range(236,365) if len(q:=np.nonzero(z[:,x]==20)[0])] if i not in UNE else [UNE[i]*H]; s=[q.min() for x in [*range(240,280),*range(320,360)] if len(q:=np.nonzero(z[:,x]==38)[0])]
    oh=(np.percentile(mi,85)+1)/H; om=np.percentile(mi,6)/H; ct=min(s)/H; print(i,round(oh,4),round(om,4),round(ct,4))
    ajoute('src/lib/tenues.ts',i,f"  {i}: {{ oh: {oh:.4f}, om: {om:.4f}, ct: {ct:.4f}, g: {1 if i in UNE else 0}, jl: null }},")
# deux teints trop proches l'un de l'autre pour les plus foncés des bruns
p=REP+'src/lib/peaux.ts'; s=open(p).read()
for i in ('f21','h20','fa8','fi9'): s=re.sub(rf"^(  {i}: .*?), \{{ t: 4, lab: \[50\.2, 20\.6, 35\.6\], b: 3 \}}",r"\1",s,flags=re.M)
open(p,'w').write(s)
TR={'f21':"['long', 'raide', 'libre']",'h20':"['court', 'raide', 'libre']",'fa8':"['milong', 'raide', 'frange']",'fi9':"['long', 'raide', 'queue']",'gi8':"['court', 'raide', 'libre']",'gf7':"['long', 'raide', 'attache']",'gm7':"['court', 'raide', 'libre']",
 'fi10':"['long', 'ondule', 'libre']",'gi9':"['court', 'ondule', 'libre']",'gf8':"['long', 'raide', 'attache']",'gm8':"['court', 'raide', 'libre', 'moustache']",'ga7':"['court', 'raide', 'libre']",'gf9':"['court', 'boucle', 'libre']",'gm9':"['court', 'raide', 'libre']"}
p=REP+'src/lib/presentation.ts'; s=open(p).read()
APRES={'f21':'f20','h20':'h19','fa8':'fa7','fi9':'fi8','fi10':'fi9','gi8':'gi7','gi9':'gi8','gf7':None,'gf8':'gf7','gf9':'gf8','gm7':'gm6','gm8':'gm7','gm9':'gm8','ga7':'ga6'}
for i in ('f21','h20','fa8','fi9','fi10','gi8','gi9','gf7','gf8','gf9','gm7','gm8','gm9','ga7'):
    if re.search(rf"\b{i}: \['",s): continue
    a=APRES[i] or [g for g in ('gf6','gf5') if re.search(rf"\b{g}: \['",s)][0]
    s,n=re.subn(rf"(\b{a}: \[[^\]]+\],)",rf"\1 {i}: {TR[i]},",s,count=1); assert n,(i,a)
open(p,'w').write(s)
# les mèches fines d'une frange noire : de la couleur des cheveux, le front entre elles
FRANGE={'fa8':[[(232,132),(250,105),(275,80),(300,66),(330,72),(352,95),(372,125),(384,140),(366,138),(350,136),(337,139),(340,158),(262,158),(262,139),(240,138)]],
 'fi9':[[(222,204),(240,175),(262,150),(300,138),(335,145),(355,165),(375,195),(384,206),(371,205),(357,203),(340,205),(339,224),(262,224),(261,205),(240,204)]],
 'b8':[[(198,170),(205,150),(225,135),(270,130),(340,130),(372,130),(350,155),(330,172),(300,184),(255,180),(232,165),(215,160)]],
 'ga7':[[(196,202),(215,187),(232,186),(246,185),(236,200),(222,208),(200,210)],[(366,184),(390,186),(404,205),(385,203),(372,197)],[(232,130),(262,130),(261,169),(242,168),(232,172)],[(342,130),(378,130),(378,168),(362,167),(344,170)]]}
p=REP+'scripts/banc/decoupes/zones_cheveux.py'; s=open(p).read(); j=s.find(" # (les seize"); s=s if j<0 else s[:j].rstrip('\n')+'\n}\n'
if True:
    L=" # (les seize d'Asie du Sud-Est, d'Inde et d'Extrême-Orient, 27 déc. : sourcils noirs sous une frange noire, élastique, barrettes, boucles d'oreilles)\n"
    d={}
    for i,v in SOURCIL.items(): d.setdefault(i,{})['sourcil']=v
    for i,v in BIJOU.items(): d.setdefault(i,{})['net']=v
    for i,v in FRANGE.items(): d.setdefault(i,{}).update(oui=[{'p':q,'test':'noir'} for q in v],doute=v,non=[{'p':q,'test':'front clair' if i=='ga7' else 'front'} for q in v])
    for i,v in d.items(): L+=f" '{i}':{v!r},\n"
    j=s.rindex('\n}'); open(p,'w').write(s[:j]+'\n'+L.rstrip('\n')+s[j:])
