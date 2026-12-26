import torch, json, numpy as np
from transformers import CLIPVisionModelWithProjection
m=CLIPVisionModelWithProjection.from_pretrained('tc8').eval()
print(sum(p.numel() for p in m.parameters())/1e6,'M')
class V(torch.nn.Module):
    def __init__(s): super().__init__(); s.m=m
    def forward(s,x): return s.m(pixel_values=x).image_embeds
x=torch.randn(1,3,224,224)
torch.onnx.export(V(),(x,),'vue.onnx',input_names=['x'],output_names=['e'],opset_version=17,dynamo=False)
from onnxruntime.quantization import quantize_dynamic, QuantType
quantize_dynamic('vue.onnx','vue8.onnx',weight_type=QuantType.QUInt8)
import onnxruntime as ort, os, time
a=ort.InferenceSession('vue.onnx'); b=ort.InferenceSession('vue8.onnx')
ea=a.run(None,{'x':x.numpy()})[0][0]; eb=b.run(None,{'x':x.numpy()})[0][0]
print(os.path.getsize('vue.onnx')/1e6,os.path.getsize('vue8.onnx')/1e6,ea.shape, ea@eb/np.linalg.norm(ea)/np.linalg.norm(eb))
t=time.time(); [a.run(None,{'x':x.numpy()}) for _ in range(20)]; print('f32',(time.time()-t)/20); t=time.time(); [b.run(None,{'x':x.numpy()}) for _ in range(20)]; print('int8',(time.time()-t)/20)
