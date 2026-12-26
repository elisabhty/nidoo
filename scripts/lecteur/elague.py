import onnx,numpy as np
from onnx import numpy_helper as nh
m=onnx.load('PP-OCRv6_rec_tiny.onnx'); g=m.graph
car=[p.value for p in m.metadata_props if p.key=='character'][0].split('\n')
liste=['blank']+car+[' ']; print(len(liste))
garder="".join(chr(c) for c in range(33,127))+"ÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸÑÁÍÓÚàâäçéèêëîïôöùûüÿñáíóúãõåøæÆœŒß€£°«»“”‘’–—…·•★☆×½¼¾²³№→←✓✔√●○◆■□▪►▶"
ix=[0]+[i for i,c in enumerate(liste) if i and len(c)==1 and c in garder]+[len(liste)-1]
print(len(ix),'manquent:',[c for c in garder if c not in liste])
for n in list(g.node)[-6:]: print(n.op_type,n.input,n.output)
init={i.name:i for i in g.initializer}
for n in g.node:
    for a in n.input:
        if a in init and 6906 in init[a].dims:
            w=nh.to_array(init[a]); ax=w.shape.index(6906); w2=np.take(w,ix,axis=ax); print(n.op_type,a,w.shape,w2.shape); init[a].CopyFrom(nh.from_array(w2.copy(),a))
for o in g.output: o.type.tensor_type.shape.dim[2].dim_value=len(ix)
del g.value_info[:]
from onnx import helper
del m.metadata_props[:]
car2=[liste[i] for i in ix[1:-1]]
p=m.metadata_props.add(); p.key='character'; p.value='\n'.join(car2)
# les noeuds Identity ne servent à rien : on les retire
rep={}
keep=[]
outs={o.name for o in g.output}
for n in g.node:
    n.input[:]=[rep.get(a,a) for a in n.input]
    if n.op_type=='Identity' and n.output[0] not in outs: rep[n.output[0]]=n.input[0]
    else: keep.append(n)
del g.node[:]; g.node.extend(keep)
onnx.checker.check_model(m); onnx.save(m,'lettres.onnx')
import json; json.dump(''.join(car2),open('lettres.json','w'),ensure_ascii=False)
d=onnx.load('PP-OCRv6_det_tiny.onnx'); rep={}; keep=[]; outs={o.name for o in d.graph.output}
for n in d.graph.node:
    n.input[:]=[rep.get(a,a) for a in n.input]
    if n.op_type=='Identity' and n.output[0] not in outs: rep[n.output[0]]=n.input[0]
    else: keep.append(n)
del d.graph.node[:]; d.graph.node.extend(keep); onnx.checker.check_model(d); onnx.save(d,'lignes.onnx')
