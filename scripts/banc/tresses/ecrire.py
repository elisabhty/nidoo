"""Les ranger dans l'appli : images, premiers masques, et leurs lignes dans visages.ts, peaux.ts, persos.ts."""
import os; from pathlib import Path; ICI=Path(__file__).resolve().parent; TRAVAIL=os.environ.get('TRESSES','/tmp/decoupes/tresses'); os.makedirs(TRAVAIL+'/w/m',exist_ok=True); os.makedirs(TRAVAIL+'/petits',exist_ok=True); os.chdir(TRAVAIL)
import json,re,os,shutil,subprocess,numpy as np,cv2
from PIL import Image
import masques as M
from masques import *
A=REP+'public/art/persos/'; me=json.load(open(ICI/'meta.json')); vi=json.load(open(ICI/'visages-all.json')); IDS=('fi8','fa7','f20')
def garde(a,p,q=94): a=a.copy(); v_=a[...,3]==0; a[v_]=0; Image.fromarray(a).save(p,'WEBP',quality=q,method=6,alpha_quality=90)
def ajoute(fich,cle,ligne):
    s=open(REP+fich).read()
    if re.search(rf"^  {cle}: ",s,re.M): s=re.sub(rf"^  {cle}: .*$",lambda _:ligne,s,flags=re.M)
    else: i=s.rindex('\n}'); s=s[:i]+'\n'+ligne+s[i:]
    open(REP+fich,'w').write(s)
INFO={'fi8':("fille",2,'Deux tresses'),'fa7':('fille',1,'Longues tresses châtain'),'f20':('femme',0,'Deux tresses châtain')}
for i in IDS:
    f,m,yeux=faire(i); garde(f,A+f'hd/{i}.webp',84); shutil.copy(f'petits/{i}.webp',A+f'{i}.webp')
    Image.fromarray(np.dstack([m,np.full((H,W),255,np.uint8)])).save(REP+f'scripts/banc/sources/masques/{i}-m.webp','WEBP',lossless=True,method=6,exact=True); Image.fromarray(m).save(A+f'hd/{i}-m.webp','WEBP',lossless=True,method=6,exact=True)
    p=m[::2,::2]; 
    # la petite : rouge et vert adoucis, zones telles quelles
    p2=np.dstack([np.where(cv2.resize(np.float32(m[...,k]),(300,440),interpolation=cv2.INTER_AREA)>127,255,0) for k in (0,1)]+[p[...,2]]).astype(np.uint8); p2[...,2][(p2[...,0]>0)|(p2[...,1]>0)]=0; Image.fromarray(p2).save(A+f'{i}-m.webp','WEBP',lossless=True,method=6,exact=True)
    shutil.copy(ICI/f'{i}-v.webp',A+f'{i}-v.webp')
    L=lab(f[...,:3]); op=f[...,3]>200; sk=[round(float(v),1) for v in L[(m[...,0]>0)&op].mean(0)]; ha=[round(float(v),1) for v in L[(m[...,1]>0)&op].mean(0)]; v=vi[i]; v['e'][4]={'fi8':.0495,'fa7':.0455,'f20':.0465}[i]; ir=v['ir'][:3]
    ajoute('src/lib/visages.ts',i,f"  {i}: {{ e: {v['e']}, mo: {v['mo']}, no: {v['no']}, p: {v['p']}, sk: {sk}, ha: {ha}, ir: {ir}, bouche: true }},")
    ajoute('src/lib/peaux.ts',i,f"  {i}: [{{ t: 1, lab: [83.4, 7.8, 14.2], b: 0 }}, {{ t: 3, lab: [62.8, 15.0, 34.4], b: 2 }}, {{ t: 4, lab: [52.8, 21.6, 38.0], b: 3 }}, {{ t: 6, lab: [43.6, 21.4, 31.6], b: 4 }}, {{ t: 5, lab: [26.8, 14.2, 18.6], b: 4 }}],")
    q=me[i]; g,a,lbl=INFO[i]; s=open(REP+'src/lib/persos.ts').read(); lg=f"  {{ id: '{i}', g: '{g}', a: {a}, t: 1, c: 'brun', label: '{lbl}', m: [{q['t']}, {q['h']}, {q['x']}, {q['c']}, {q['w']}, {q['bx']}, {q['by']}, {q['bs']}] }},"
    if f"id: '{i}'" in s: s=re.sub(rf"^  \{{ id: '{i}'.*$",lambda _:lg,s,flags=re.M)
    else: j=s.index('\n]',s.index('export const PERSOS')); s=s[:j]+'\n'+lg+s[j:]
    open(REP+'src/lib/persos.ts','w').write(s); print(i,sk,ha)
