import numpy as np,json,torch,random
from etiquettes import Q
torch.manual_seed(0)
z=np.load('y.npz'); noms=list(z['noms']); X=torch.tensor(z['X'],dtype=torch.float32); src=z['src']
V=json.load(open('vrai.json')); EXAMEN=set(json.load(open('test.json'))); ix={n:i for i,n in enumerate(noms)}
W=np.load('mots.npz'); M=np.load('maitre.npz')
TT=torch.tensor(np.stack([M[n] for n in noms]),dtype=torch.float32)  # n,2,768
lab=[n for n in V if n in ix]; print('étiquetés',len(lab))
def fit(F,Y,k,l2,pri=None,it=60,w=None):
    A=torch.zeros(k,F.shape[1],requires_grad=True); b=torch.zeros(k,requires_grad=True)
    o=torch.optim.LBFGS([A,b],max_iter=it,line_search_fn='strong_wolfe')
    def c():
        o.zero_grad(); lp=torch.log_softmax(F@A.T+b,1); L=-(Y*lp).sum(1); L=(L*w).mean() if w is not None else L.mean(); L=L+l2*(A**2).sum(); L.backward(); return L
    o.step(c); return A.detach(),b.detach()
resu={}; tetes={}
for q in ('cheveux','couvert','longueur','texture','coiffure','barbe','lunettes','teint'):
    rep=list(Q[q][1]) if q!='lunettes' else ['non','oui','soleil']
    if q=='teint': rep=['0','1','2','3','4']
    ids=[n for n in lab if V[n][q] is not None]; y=torch.tensor([rep.index(str(V[n][q])) for n in ids]); I=torch.tensor([ix[n] for n in ids])
    c=0 if Q[q][0]=='p' else 1
    # le maître, calé sur mes réponses : ses notes pour chaque mot, de près et de loin
    noms_q=[q]+(['soleil'] if q=='lunettes' else [])+(['couvert'] if q in('longueur','cheveux','coiffure','texture') else [])
    S=torch.cat([TT[:,d]@torch.tensor(W[k].T,dtype=torch.float32) for k in noms_q for d in (0,1)],1); S=(S-S.mean(0))/S.std(0)
    k=len(rep); on=lambda t:torch.nn.functional.one_hot(t,k).float()
    # poids : les réponses rares comptent davantage (racine)
    def poids(y): n=torch.bincount(y,minlength=k).clamp(min=1).float(); w=(1/n.sqrt())[y]; return w/w.mean()
    pli=torch.tensor([i%5 for i in np.random.RandomState(0).permutation(len(ids))])
    bon=0; pr=torch.zeros(len(ids),k)
    for f in range(5):
        a=pli!=f; A,b=fit(S[I[a]],on(y[a]),k,0.01,w=poids(y[a])); pr[~a]=torch.softmax(S[I[~a]]@A.T+b,1)
    A,b=fit(S[I],on(y),k,0.01,w=poids(y)); P=torch.softmax(S@A.T+b,1)
    if q in('longueur','cheveux','coiffure','texture'): pass
    # l'élève : les petits nombres du réseau du téléphone, sur toutes les photos sauf les miennes
    train=torch.tensor([i for i,n in enumerate(noms) if n not in V and n not in EXAMEN]); mu=X[train].mean(0)
    best=None
    for l2 in (3e-5,1e-4,3e-4):
        A2,b2=fit(X[train]*10,P[train],k,l2,it=80); e=torch.softmax(X[I]*10@A2.T+b2,1); ac=(e.argmax(1)==y).float().mean().item()
        if best is None or ac>best[0]: best=(ac,l2,A2,b2,e)
    ac,l2,A2,b2,e=best
    conf=torch.zeros(k,k,dtype=int); 
    for a,bb in zip(y.tolist(),e.argmax(1).tolist()): conf[a,bb]+=1
    print(f'{q}: maître {((pr.argmax(1)==y).float().mean()):.2f}  élève {ac:.2f} (l2 {l2})  n={len(ids)}',rep); print(conf.tolist())
    if q=='teint': print('  à un cran près',((e.argmax(1)-y).abs()<=1).float().mean().item(), 'moyenne pondérée',((e@torch.arange(5.)-y).abs()<=.8).float().mean().item())
    tetes[q]={'mots':rep,'w':(A2*10).numpy(),'b':b2.numpy()}
import pickle; pickle.dump(tetes,open('tetes.pkl','wb'))
