"""Leur visage sans yeux ni bouche, et sans nez ni bouche."""
import os; from pathlib import Path; ICI=Path(__file__).resolve().parent; TRAVAIL=os.environ.get('TRESSES','/tmp/decoupes/tresses'); os.makedirs(TRAVAIL+'/w/m',exist_ok=True); os.makedirs(TRAVAIL+'/petits',exist_ok=True); os.chdir(TRAVAIL)
import subprocess,json,shutil,sys,re,numpy as np,os
R=str(ICI.parents[2])+'/'; HD=R+'public/art/persos/hd/'; IDS=['fi8','fa7','f20']; os.makedirs('fermes',exist_ok=True)
subprocess.run([sys.executable,R+'scripts/visages_fermes.py',TRAVAIL+'/fermes',*IDS],check=True)
P=json.load(open('fermes/places.json')); p=R+'src/lib/visagesFermes.ts'; s=open(p).read()
for i in IDS:
    shutil.copy(f'fermes/{i}-f.webp',HD); l=f"  {i}: {json.dumps(P[i])},"
    if re.search(rf"^  {i}: ",s,re.M): s=re.sub(rf"^  {i}: .*$",l,s,flags=re.M)
    else: j=s.rindex('\n}'); s=s[:j]+'\n'+l+s[j:]
open(p,'w').write(s)
sys.path.insert(0,R+'scripts/banc'); import hd_personnages as h; from pathlib import Path; from PIL import Image
h.PETITS=Path(R+'public/art/persos')
for i in IDS:
    f=np.array(Image.open(f'w/{i}.png')).astype(np.float32); m=np.array(Image.open(HD+f'{i}-m.webp').convert('RGB')); z=np.where(m[...,0]>240,h.PEAU,-1)
    v=h.sans_nez(i,f[...,:3],z); h.web(v,Path(HD+f'{i}-v.webp'),88); print(i,P[i],v.shape)
