# chaque image du film, une à une : la part de l'écran presque blanche, et l'écart avec l'écran d'avant le départ
import subprocess,sys,numpy as np,glob,os
from PIL import Image
d=os.path.expanduser('~/film'); W,H=201,437
for f in sorted(glob.glob(d+'/*.mov')):
    n=os.path.basename(f)[:-4]
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'fps=60,scale={W}:{H}','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    v=np.frombuffer(r,np.uint8).reshape(-1,H,W,3); print(n,len(v),'images')
    m=v.reshape(len(v),-1,3).astype(int); uni=m.std(axis=(1,2)); blanc=(m.min(axis=2)>236).mean(axis=1)*100
    dif=np.r_[0,np.abs(np.diff(m.mean(axis=2),axis=0)).mean(axis=1)]
    with open(f'{d}/{n}.txt','w') as o:
        for i in range(len(v)): o.write(f'{i/60:.3f} blanc {blanc[i]:.0f} ecart {dif[i]:.1f} contraste {uni[i]:.0f}\n')
    # planche : les images où quelque chose change
    k=[i for i in range(1,len(v)) if dif[i]>1.2][-110:]
    if k:
        n_=22; L=-(-len(k)//n_); B=Image.new('RGB',(n_*(100+3),L*(218+3)))
        for j,i in enumerate(k): B.paste(Image.fromarray(v[i]).resize((100,218)),((j%n_)*103,(j//n_)*221))
        B.save(f'{d}/{n}.png'); open(f'{d}/{n}-planche.txt','w').write(' '.join(f'{i/60:.2f}' for i in k))
