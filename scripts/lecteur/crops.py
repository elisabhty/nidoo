import cv2, numpy as np, glob, io, os, json, pyarrow.parquet as pq, random
from multiprocessing import Pool
os.makedirs('c',exist_ok=True)
def visages(img,det):
    h,w=img.shape[:2]; k=min(1,480/max(h,w)); p=cv2.resize(img,(int(w*k),int(h*k)))
    det.setInputSize((p.shape[1],p.shape[0])); _,f=det.detect(p)
    return [] if f is None else [x/np.r_[[k]*14,1] for x in f]
def carre(img,cx,cy,c,t=224):
    x0,y0=cx-c/2,cy-c/2; M=np.float32([[t/c,0,-x0*t/c],[0,t/c,-y0*t/c]])
    src=img
    if c>2*t: src=cv2.GaussianBlur(img,(0,0),c/t*0.4)
    return cv2.warpAffine(src,M,(t,t),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def deux(img,f):
    x,y,w,h=f[:4]; cx=x+w/2
    return carre(img,cx,y+h*.5,h*1.35), carre(img,cx,y+h*.62,h*2.5)
det=None
def un(a):
    global det
    if det is None: cv2.setNumThreads(1); det=cv2.FaceDetectorYN.create('yunet.onnx','',(320,320),0.6,0.3,50)
    nom,data,meta=a
    img=cv2.imread(data) if isinstance(data,str) else cv2.imdecode(np.frombuffer(data,np.uint8),1)
    if img is None: return None
    fs=visages(img,det)
    if not fs: return None
    fs.sort(key=lambda f:-f[2]*f[3]); f=fs[0]
    p,g=deux(img,f)
    cv2.imwrite(f'c/{nom}-p.jpg',p,[1,92]); cv2.imwrite(f'c/{nom}-g.jpg',g,[1,92])
    return dict(nom=nom,n=sum(1 for q in fs if q[3]>.4*f[3]),boite=[float(v) for v in f],taille=img.shape[:2],**meta)
def taches():
    for p in sorted(glob.glob('sfhq/*.jpg')): yield ('s-'+os.path.basename(p)[:-4],p,{'src':'sfhq'})
    for fic,src,N in (('ff_tr0.parquet','ft',5000),('ff_val.parquet','fv',1500)):
        t=pq.read_table(fic); n=t.num_rows; idx=random.Random(1).sample(range(n),N); 
        im,ag,ge=t['image'],t['age'],t['gender']
        for i in idx: yield (f'{src}-{i}',im[i].as_py()['bytes'],{'src':src,'age':ag[i].as_py(),'genre':ge[i].as_py()})
if __name__=='__main__':
    with Pool(2) as p: r=[x for x in p.imap(un,taches(),chunksize=16) if x]
    json.dump(r,open('c.json','w')); print(len(r)); import collections; print(collections.Counter(x['src'] for x in r), collections.Counter(min(3,x['n']) for x in r), r[-1])
