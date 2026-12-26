import numpy as np,json,torch,pickle
from eleves import fit
E=np.load('eleve.npz'); M=np.load('maitre.npz'); r=json.load(open('c.json')); by={x['nom']:x for x in r}; EX=set(json.load(open('test.json')))
t=pickle.load(open('tetes.pkl','rb'))
f=lambda l,N:torch.tensor(np.stack([N[n].reshape(-1) for n in l]),dtype=torch.float32)
tr=[x['nom'] for x in r if x['src']=='ft']; va=[x['nom'] for x in r if x['src']=='fv']
mt=[n for n in tr if n in M.files]; s=[x['nom'] for x in r if x['src']=='sfhq' and x['nom'] not in EX and x['nom'] in M.files]; mv=[n for n in va if n in M.files]
print(len(mt),len(s),len(mv))
def tete(nom,cle,k,mots,l2m,l2):
    y=lambda l:torch.tensor([by[n][cle] for n in l]); on=lambda t:torch.nn.functional.one_hot(t,k).float()
    Fm=f(mt,M)*10; A,b=fit(Fm,on(y(mt)),k,l2m,it=100); p=torch.softmax(f(mv,M)*10@A.T+b,1); print(nom,'maître sur',len(mv),':',(p.argmax(1)==y(mv)).float().mean().item())
    P=torch.softmax(f(s,M)*10@A.T+b,1); Ps=torch.softmax(f(mt,M)*10@A.T+b,1)
    X=torch.cat([f(tr,E),f(s,E)])*10; Y=torch.cat([on(y(tr)),P]); w=torch.cat([torch.ones(len(tr)),torch.ones(len(s))*1.3])
    A,b=fit(X,Y,k,l2,it=100,w=w); e=torch.softmax(f(va,E)*10@A.T+b,1); print(nom,'élève sur',len(va),':',(e.argmax(1)==y(va)).float().mean().item()); t[nom]={'mots':mots,'w':(A*10).numpy(),'b':b.numpy()}
    q=torch.softmax(f(s,E)*10@A.T+b,1); print('  accord avec le maître sur les visages dessinés',(q.argmax(1)==P.argmax(1)).float().mean().item()); return e,y(va)
e,y=tete('style','genre',2,['homme','femme'],1e-3,3e-4); p=e.max(1).values
for s0 in (.8,.85,.9,.93): print('  sûr à',s0,':',(p>s0).float().mean().item(),'juste',((e.argmax(1)==y)[p>s0]).float().mean().item())
e,y=tete('age','age',9,[str(i) for i in range(9)],1e-3,3e-4)
C=torch.zeros(9,5)
for i,c in enumerate([(1,0),(1,0),(.2,.8),0,0,0,0,0,0]): pass
C[0,0]=C[1,0]=1; C[2,0]=.2; C[2,1]=.8; C[3,2]=1; C[4,2]=.5; C[4,3]=.5; C[5,3]=C[6,3]=1; C[7,4]=C[8,4]=1
pc=(e@C).argmax(1); vc=torch.tensor([[0,0,1,2,2,3,3,4,4][i] for i in y.tolist()]); conf=torch.zeros(5,5,dtype=int)
for a,b in zip(vc.tolist(),pc.tolist()): conf[a,b]+=1
print('tranches',(pc==vc).float().mean().item(),conf.tolist())
pickle.dump(t,open('tetes.pkl','wb'))
