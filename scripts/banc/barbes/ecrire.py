"""Ranger les seize dans l'appli : images, premiers masques, et leurs lignes de déclaration."""
import json,re,shutil
from masques import *
A=REP+'public/art/persos/'; me=json.load(open(T+'meta.json'))
def garde(a,p,q): a=a.copy(); a[a[...,3]==0]=0; Image.fromarray(a).save(p,'WEBP',quality=q,method=6,alpha_quality=90)
def ajoute(fich,cle,ligne):
    s=open(REP+fich).read()
    if re.search(rf"^  {cle}: ",s,re.M): s=re.sub(rf"^  {cle}: .*$",lambda _:ligne,s,flags=re.M)
    else: i=s.rindex('\n}'); s=s[:i]+'\n'+ligne+s[i:]
    open(REP+fich,'w').write(s)
G={'h21':('homme',0,'Longue barbe noire'),'h22':('homme',0,'Longue barbe, cheveux ras'),'gm10':('homme',0,'Papi à la longue barbe'),'h23':('homme',0,'Moustache et bouc')}
T_={'h21':2,'h22':4,'gm10':3,'h23':2}; C_={'h21':'noir','h22':'noir','gm10':'gris','h23':'brun'}
PEAU={'h21':"{ t: 1, lab: [82.7, 9.0, 16.4], b: 0 }, { t: 2, lab: [78.6, 11.4, 25.0], b: 1 }, { t: 4, lab: [55.0, 21.0, 36.6], b: 3 }, { t: 6, lab: [44.6, 21.0, 31.0], b: 4 }, { t: 5, lab: [26.8, 13.8, 18.4], b: 4 }",
 'h22':"{ t: 1, lab: [79.0, 8.6, 15.6], b: 1 }, { t: 2, lab: [72.0, 12.0, 26.0], b: 2 }, { t: 3, lab: [57.0, 15.6, 34.6], b: 3 }, { t: 5, lab: [26.4, 14.0, 18.8], b: 4 }",
 'gm10':"{ t: 1, lab: [82.3, 7.9, 13.4], b: 0 }, { t: 2, lab: [77.4, 10.4, 23.4], b: 1 }, { t: 4, lab: [50.2, 20.6, 35.6], b: 3 }, { t: 6, lab: [40.6, 20.6, 29.6], b: 4 }, { t: 5, lab: [26.8, 13.8, 18.4], b: 4 }",
 'h23':"{ t: 1, lab: [83.4, 7.8, 14.2], b: 0 }, { t: 3, lab: [62.8, 15.0, 34.4], b: 2 }, { t: 4, lab: [52.8, 21.6, 38.0], b: 3 }, { t: 6, lab: [43.6, 21.4, 31.6], b: 4 }, { t: 5, lab: [26.8, 14.2, 18.6], b: 4 }"}
if __name__=='__main__':
    for i in QUI:
        f,m,info=faire(i); garde(f,A+f'hd/{i}.webp',84); shutil.copy(T+f'petits/{i}.webp',A+f'{i}.webp')
        Image.fromarray(np.dstack([m,np.full((H,W),255,np.uint8)])).save(REP+f'scripts/banc/sources/masques/{i}-m.webp','WEBP',lossless=True,method=6,exact=True); Image.fromarray(m).save(A+f'hd/{i}-m.webp','WEBP',lossless=True,method=6,exact=True)
        p=m[::2,::2]; p2=np.dstack([np.where(cv2.resize(np.float32(m[...,k]),(300,440),interpolation=cv2.INTER_AREA)>127,255,0) for k in (0,1)]+[p[...,2]]).astype(np.uint8); p2[...,2][(p2[...,0]>0)|(p2[...,1]>0)]=0; Image.fromarray(p2).save(A+f'{i}-m.webp','WEBP',lossless=True,method=6,exact=True)
        shutil.copy(T+f'out/{i}-v.webp',A+f'{i}-v.webp'); g,a,lbl=G[i]; v=VI[i]; s_=i[:2] in ('gf','gm')
        L=lab(f[...,:3]); op=f[...,3]>200; sk=[round(float(x),1) for x in L[(m[...,0]>0)&op].mean(0)]; ha=[round(float(x),1) for x in L[(m[...,1]>0)&op].mean(0)]; e=list(v['e']); e[4]=max(e[4],.0445); mo=v['mo']
        ajoute('src/lib/visages.ts',i,f"  {i}: {{ e: {e}, mo: {mo}, no: {v['no']}, p: {v['p']}, sk: {sk}, ha: {ha}, ir: {v['ir'][:3]}, bouche: false }},")
        t=T_[i]; ajoute('src/lib/peaux.ts',i,f"  {i}: [{PEAU[i]}],")
        q=me[i]; s=open(REP+'src/lib/persos.ts').read(); lg=f"  {{ id: '{i}', g: '{g}', a: {a}, t: {t}, c: '{C_[i]}', b: true,{' s: true,' if s_ else ''} label: '{lbl}', m: [{q['t']}, {q['h']}, {q['x']}, {q['c']}, {q['w']}, {q['bx']}, {q['by']}, {q['bs']}] }},"
        if f"id: '{i}'" in s: s=re.sub(rf"^  \{{ id: '{i}'.*$",lambda _:lg,s,flags=re.M)
        else: j=s.index('\n]',s.index('export const PERSOS')); s=s[:j]+'\n'+lg+s[j:]
        open(REP+'src/lib/persos.ts','w').write(s); print('  →',i,'t',t,sk,ha)
