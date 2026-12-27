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
G={'f21':('femme',0,'Longs cheveux noirs'),'h20':('homme',0,'Cheveux noirs, mèche sur le côté'),'fa8':('fille',1,'Cheveux noirs à frange légère'),'fi9':('fille',2,'Queue de cheval haute'),'gi8':('garcon',2,'Cheveux noirs en bataille'),
 'gf7':('femme',0,'Mamie au chignon bas'),'gm7':('homme',0,'Papi à la mèche blanche'),'b7':('bebe',3,'Petit épi noir'),'fi10':('fille',2,'Longues boucles, barrettes'),'gi9':('garcon',2,'Cheveux noirs ondulés'),'gf8':('femme',0,'Mamie à la tunique rose'),
 'gm8':('homme',0,'Papi à la moustache blanche'),'b8':('bebe',3,'Mèches noires ondulées'),'ga7':('garcon',1,'Raie au milieu'),'gf9':('femme',0,'Mamie aux boucles argentées'),'gm9':('homme',0,'Papi aux cheveux gris')}
RAYON={0:.0445,1:.0445,2:.0475,3:.055}
if __name__=='__main__':
    for i in QUI:
        f,m,info=faire(i); garde(f,A+f'hd/{i}.webp',84); shutil.copy(T+f'petits/{i}.webp',A+f'{i}.webp')
        Image.fromarray(np.dstack([m,np.full((H,W),255,np.uint8)])).save(REP+f'scripts/banc/sources/masques/{i}-m.webp','WEBP',lossless=True,method=6,exact=True); Image.fromarray(m).save(A+f'hd/{i}-m.webp','WEBP',lossless=True,method=6,exact=True)
        p=m[::2,::2]; p2=np.dstack([np.where(cv2.resize(np.float32(m[...,k]),(300,440),interpolation=cv2.INTER_AREA)>127,255,0) for k in (0,1)]+[p[...,2]]).astype(np.uint8); p2[...,2][(p2[...,0]>0)|(p2[...,1]>0)]=0; Image.fromarray(p2).save(A+f'{i}-m.webp','WEBP',lossless=True,method=6,exact=True)
        shutil.copy(T+f'out/{i}-v.webp',A+f'{i}-v.webp'); g,a,lbl=G[i]; v=VI[i]; s_=i[:2] in ('gf','gm')
        L=lab(f[...,:3]); op=f[...,3]>200; sk=[round(float(x),1) for x in L[(m[...,0]>0)&op].mean(0)]; ha=[round(float(x),1) for x in L[(m[...,1]>0)&op].mean(0)]; e=list(v['e']); e[4]=max(e[4],RAYON[a]); mo=v['mo'] if i!='gm8' else [round((e[0]+e[2])/2,4),0.3135,.0573]
        ajoute('src/lib/visages.ts',i,f"  {i}: {{ e: {e}, mo: {mo}, no: {v['no']}, p: {v['p']}, sk: {sk}, ha: {ha}, ir: {v['ir'][:3]}, bouche: {'false' if i=='gm8' else 'true'} }},")
        clair=sk[0]>70; t=1 if clair else 2 if sk[0]>=63 else 3
        ajoute('src/lib/peaux.ts',i,f"  {i}: ["+("{ t: 1, lab: [83.6, 7.9, 14.8], b: 0 }, { t: 3, lab: [57.4, 14.7, 34.1], b: 3 }, { t: 6, lab: [44.9, 20.3, 31.6], b: 4 }, { t: 5, lab: [27.4, 14.5, 19.4], b: 4 }" if clair else "{ t: 1, lab: [82.3, 7.9, 13.4], b: 0 }, { t: 2, lab: [77.4, 10.4, 23.4], b: 1 }, { t: 4, lab: [50.2, 20.6, 35.6], b: 3 }, { t: 6, lab: [40.6, 20.6, 29.6], b: 4 }, { t: 5, lab: [26.8, 13.8, 18.4], b: 4 }")+"],")
        q=me[i]; s=open(REP+'src/lib/persos.ts').read(); lg=f"  {{ id: '{i}', g: '{g}', a: {a}, t: {t}, c: '{'gris' if s_ else 'noir'}',{' b: true,' if i=='gm8' else ''}{' s: true,' if s_ else ''} label: '{lbl}', m: [{q['t']}, {q['h']}, {q['x']}, {q['c']}, {q['w']}, {q['bx']}, {q['by']}, {q['bs']}] }},"
        if f"id: '{i}'" in s: s=re.sub(rf"^  \{{ id: '{i}'.*$",lambda _:lg,s,flags=re.M)
        else: j=s.index('\n]',s.index('export const PERSOS')); s=s[:j]+'\n'+lg+s[j:]
        open(REP+'src/lib/persos.ts','w').write(s); print('  →',i,'t',t,sk,ha)
