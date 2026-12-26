import pickle,json,gzip,numpy as np
t=pickle.load(open('/tmp/perso/tetes.pkl','rb')); o={}
for k,v in t.items():
    w=np.array(v['w']); w=w-w.mean(0); b=np.array(v['b']); b=b-b.mean()
    o[k]={'mots':v['mots'],'w':[[round(float(x),2) for x in l] for l in w],'b':[round(float(x),3) for x in b]}
s=json.dumps(o,separators=(',',':')); open('/tmp/perso/tetes.json','w').write(s); g=gzip.compress(s.encode(),9,mtime=0); open('/home/claude/nidoo/public/lecteur/tetes.json.bin','wb').write(g); print(len(s),len(g),{k:(len(v['mots'])) for k,v in o.items()})
