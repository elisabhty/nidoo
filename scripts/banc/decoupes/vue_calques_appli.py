"""vue_calques_appli.py id habits : les calques de la marionnette, tels que l'appli les fait (dessous avant la découpe, puis chaque membre)"""
from chemins import *
import sys,base64,io
from mouvement import *; from banc import avatar
from PIL import Image,ImageDraw
i=sys.argv[1]; p=tuple(x for x in sys.argv[2].split(',') if x); m=MA(1)
R=m.pg.evaluate("""async (a) => {
  const H=await import('/src/lib/habille.ts'), M=await import('/src/lib/marionnettes.ts'), B=await import('/src/lib/membres.ts'), L=await import('/src/lib/look.ts'), P=await import('/src/lib/persos.ts')
  const look=(L.lookOf||L.decodeLook)(a), pe=P.persoOf(look)
  const u=(d,w=600,h=880)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d),w,h),0,0);return c.toDataURL()}
  const c=await H.calquesDe(pe,look), o={}
  for (const k of ['jambes','pieds','bas','haut']) if(c[k]) o[k]=u(c[k])
  const e=M.entreeDe(pe,look,c); o.dessous=u(e.dessous); o.info=JSON.stringify([e.milieu,e.hanches,e.jambesNues,e.poignets,e.short])
  const ms=await B.demembrer(e); o.dessousApres=u(e.dessous)
  for (const [k,v] of Object.entries(ms)) { const t=v.d||v.p||v.pixels; o['m_'+k]=JSON.stringify(Object.fromEntries(Object.entries(v).filter(([q,x])=>typeof x==='number'))) }
  return o }""",avatar(i,p)); m.fin(); T=[]
for k,v in R.items():
    if v.startswith('data:'):
        im=Image.open(io.BytesIO(base64.b64decode(v.split(',')[1]))).convert('RGBA'); g=Image.new('RGBA',im.size,(111,169,138,255)); g.alpha_composite(im); t=g.convert('RGB').crop((100,560,500,760)).resize((620,310)); ImageDraw.Draw(t).text((3,3),k,fill='yellow',stroke_width=2,stroke_fill='black'); T.append(t)
    else: print(k,v)
N=Image.new("RGB",(3*623,-(-len(T)//3)*313)); [N.paste(t,((k%3)*623,(k//3)*313)) for k,t in enumerate(T)]; N.save(O+'cl.jpg',quality=92); print(N.size)
