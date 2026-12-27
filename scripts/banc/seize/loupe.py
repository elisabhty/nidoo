import sys; from masques import *
from PIL import ImageDraw
def grille(items,out,z=None,pas=10,cols=3,larg=640):
    T_=[]
    for i,(x0,y0,x1,y1) in items:
        s=larg/(x1-x0); p=Image.open(T+f'w/{i}.png').crop((x0,y0,x1,y1)).resize((larg,int((y1-y0)*s)),Image.LANCZOS); q=Image.new('RGB',p.size,(95,70,150)); q.paste(p,(0,0),p); d=ImageDraw.Draw(q)
        for g in range((x0//pas+1)*pas,x1,pas): d.line([((g-x0)*s,0),((g-x0)*s,q.height)],fill=(0,220,220) if g%50 else (255,255,0),width=1); (g%20==0) and d.text(((g-x0)*s+2,2),str(g),fill='white',stroke_width=1,stroke_fill='black')
        for g in range((y0//pas+1)*pas,y1,pas): d.line([(0,(g-y0)*s),(q.width,(g-y0)*s)],fill=(0,220,220) if g%50 else (255,255,0),width=1); (g%20==0) and d.text((2,(g-y0)*s+2),str(g),fill='white',stroke_width=1,stroke_fill='black')
        d.text((larg//2,4),i,fill='yellow',stroke_width=2,stroke_fill='black'); T_.append(q)
    h=max(t.height for t in T_); v=Image.new('RGB',(cols*(larg+6),-(-len(T_)//cols)*(h+6))); [v.paste(t,(k%cols*(larg+6),k//cols*(h+6))) for k,t in enumerate(T_)]; v.save(out,quality=90)
if __name__=='__main__':
    B=[]
    for i in ('f21','h20','fa8','fi9','gi8','gi9','ga7','gf7','gf9'):
        e=VI[i]['e']; dy=(e[2]-e[0])*W; ex=(e[0]+e[2])/2*W; ey=(e[1]+e[3])/2*H; B.append((i,(int(ex-dy*.98),int(ey-dy*.78),int(ex+dy*.98),int(ey-dy*.02))))
    grille(B,T+'w/sourcils.jpg')
