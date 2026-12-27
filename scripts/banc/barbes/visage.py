import subprocess,json,shutil,sys,re,numpy as np,os
from masques import QUI,T,REP as R
HD=R+'public/art/persos/hd/'; IDS=[a for a in sys.argv[1:] if a in QUI] or list(QUI); os.makedirs(T+'fermes',exist_ok=True)
subprocess.run([sys.executable,R+'scripts/visages_fermes.py',T+'fermes',*IDS],check=True)
P=json.load(open(T+'fermes/places.json')); p=R+'src/lib/visagesFermes.ts'; s=open(p).read()
for i in IDS:
    shutil.copy(T+f'fermes/{i}-f.webp',HD); l=f"  {i}: {json.dumps(P[i])},"
    if re.search(rf"^  {i}: ",s,re.M): s=re.sub(rf"^  {i}: .*$",l,s,flags=re.M)
    else: j=s.rindex('\n}'); s=s[:j]+'\n'+l+s[j:]
open(p,'w').write(s)
sys.path.insert(0,R+'scripts/banc'); import hd_personnages as h; from pathlib import Path; from PIL import Image
h.PETITS=Path(R+'public/art/persos')
for i in IDS:
    f=np.array(Image.open(T+f'w/{i}.png')).astype(np.float32); m=np.array(Image.open(HD+f'{i}-m.webp').convert('RGB')); z=np.where(m[...,0]>240,h.PEAU,-1)
    v=h.sans_nez(i,f[...,:3],z); h.web(v,Path(HD+f'{i}-v.webp'),88); print(i,P[i],v.shape)
