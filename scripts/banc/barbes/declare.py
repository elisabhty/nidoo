"""Tenues, traits, relevés à la main : ce que l'appli et le banc doivent savoir des seize."""
import re; from masques import *; from ecrire import ajoute
A=REP+'public/art/persos/hd/'
for i in QUI:
    m=np.array(Image.open(REP+f'scripts/banc/sources/masques/{i}-m.webp').convert('RGB')).astype(int); z=np.where((m[...,0]<128)&(m[...,1]<128),m[...,2],0)
    mi=[q.min() for x in range(236,365) if len(q:=np.nonzero(z[:,x]==20)[0])] if i not in UNE else [UNE[i]*H]; s=[q.min() for x in [*range(240,280),*range(320,360)] if len(q:=np.nonzero(z[:,x]==38)[0])]
    oh=(np.percentile(mi,85)+1)/H; om=np.percentile(mi,6)/H; ct=min(s)/H; print(i,round(oh,4),round(om,4),round(ct,4))
    ajoute('src/lib/tenues.ts',i,f"  {i}: {{ oh: {oh:.4f}, om: {om:.4f}, ct: {ct:.4f}, g: {1 if i in UNE else 0}, jl: null }},")
TR={'h21':"['court', 'boucle', 'libre', 'longue']",'h22':"['ras', 'crepu', 'libre', 'longue']",'h23':"['court', 'ondule', 'libre', 'courte']",'gm10':"['court', 'crepu', 'libre', 'longue']"}
p=REP+'src/lib/presentation.ts'; s=open(p).read()
for i,a in (('h21','h20'),('h22','h21'),('h23','h22'),('gm10','gm9')):
    if re.search(rf"\b{i}: \['",s): continue
    s,n=re.subn(rf"(\b{a}: \[[^\]]+\],)",rf"\1 {i}: {TR[i]},",s,count=1); assert n,(i,a)
open(p,'w').write(s)
p=REP+'scripts/banc/decoupes/parts_ecrire.py'; s=open(p).read()
if "'gm10'" not in s:
    a=" # (et la barbe de h12, au milieu de ses cheveux longs"; assert a in s
    s=s.replace(a," # (les longues barbes de h21, h22 et gm10, posées sur le pull ; le bouc de h23)\n 'h21':([(100,236),(500,236),(500,430),(100,430)],236,237),'h22':([(100,232),(500,232),(500,430),(100,430)],232,233),'gm10':([(100,250),(500,250),(500,440),(100,440)],250,251),'h23':([(240,252),(360,252),(360,352),(240,352)],252,253),\n"+a,1); open(p,'w').write(s)

p=REP+'scripts/banc/decoupes/zones_cheveux.py'; s=open(p).read(); j=s.find(" # (les longues barbes"); s=s if j<0 else s[:j].rstrip('\n')+'\n}\n'
NON={'h21':[[(275,269),(288,271),(300,269),(312,271),(326,269),(335,273),(336,283),(328,293),(320,294),(312,286),(302,285),(292,286),(288,294),(276,291),(268,283),(267,274)]],
 'h22':[[(272,256),(284,258),(296,256),(312,258),(330,256),(337,260),(336,268),(330,277),(318,279),(312,273),(300,272),(290,273),(284,279),(272,278),(264,270),(264,261)]],
 'h23':[[(272,281),(284,281),(296,277),(306,277),(316,281),(328,281),(337,284),(338,294),(332,306),(318,308),(313,300),(306,296),(294,296),(288,300),(284,308),(270,308),(262,298),(262,286)],[(260,336),(264,339),(270,343),(270,352),(262,347)],[(340,336),(336,339),(330,343),(330,352),(338,347)]],'gm10':CHEMISE['gm10'] and [CHEMISE['gm10']]}
L=" # (les longues barbes de h21, h22 et gm10, le bouc de h23 : la bouche au milieu, le cou à côté ; le tee-shirt blanc sous une barbe blanche)\n"+''.join(f" '{i}':{{'non':{v!r}}},\n" for i,v in NON.items())
j=s.rindex('\n}'); open(p,'w').write(s[:j]+'\n'+L.rstrip('\n')+s[j:])
p=REP+'scripts/banc/decoupes/parts_ecrire.py'; s=open(p).read()
if "'h23':[0,1,2]" not in s: s=s.replace("'ga7':[0,1,2,3]}","'ga7':[0,1,2,3],'h21':[0],'h22':[0],'h23':[0,1,2]}",1); open(p,'w').write(s)
