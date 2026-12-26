import numpy as np,json,sys
from etiquettes import Q
r={x['nom']:x for x in json.load(open('c.json'))}
M=np.load('maitre.npz'); E=np.load('eleve.npz'); W=np.load('mots.npz')
noms=[n for n in M.files if n in E.files]
print(len(noms))
X=np.stack([E[n].reshape(-1) for n in noms]); T=np.stack([M[n] for n in noms])
src=np.array([r[n]['src'] for n in noms])
Y={}
for q,(v,rep) in Q.items():
    s=T[:,0 if v=='p' else 1]@W[q].T; Y[q]=s; k=list(rep); a=s.argmax(1); d=np.sort(s,1); m=d[:,-1]-d[:,-2]
    print(q,{k[i]:int((a==i).sum()) for i in range(len(k))},'marge',np.round(np.quantile(m,[.1,.5,.9]),3))
np.savez('y.npz',X=X,noms=np.array(noms),src=src,**{'y_'+k:v for k,v in Y.items()})
