import torch,json,cv2,numpy as np,random,time
from transformers import AutoModel
torch.set_num_threads(2)
m=AutoModel.from_pretrained('google/siglip2-base-patch16-224').eval()
r=json.load(open('c.json')); S=[x['nom'] for x in r if x['src']=='sfhq']; T=[x['nom'] for x in r if x['src']=='ft']; V=[x['nom'] for x in r if x['src']=='fv']
random.Random(0).shuffle(T); noms=S+V[:250]+T[:1500]
out={}
def lot(fs):
    x=np.stack([cv2.cvtColor(cv2.imread(f),4)/127.5-1 for f in fs]).transpose(0,3,1,2)
    with torch.inference_mode(): 
        e=m.get_image_features(pixel_values=torch.tensor(x,dtype=torch.float32)); e=getattr(e,'pooler_output',e)
    return (e/e.norm(dim=-1,keepdim=True)).numpy()
t=time.time()
for i in range(0,len(noms),16):
    b=noms[i:i+16]; p=lot([f'c/{n}-p.jpg' for n in b]); g=lot([f'c/{n}-g.jpg' for n in b])
    for n,a,c in zip(b,p,g): out[n]=np.stack([a,c])
    if i%320==0: np.savez('maitre.npz',**out); print(i,len(noms),round(time.time()-t),flush=True)
np.savez('maitre.npz',**out); print('FINI',flush=True)
