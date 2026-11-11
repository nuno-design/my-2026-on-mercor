"""Share stationary pixels; retain exact RGBA frames at composition resolution."""
import json,base64,io,pathlib
import numpy as np
from PIL import Image
root=pathlib.Path('public/prototypes/hero-lotties')
manifest=json.loads((root/'manifest.json').read_text())
reference=pathlib.Path('.artifacts/hero-lottie-reference');reference.mkdir(parents=True,exist_ok=True)
def uri(im):
 out=io.BytesIO();im.save(out,format='PNG',optimize=True)
 return 'data:image/png;base64,'+base64.b64encode(out.getvalue()).decode()
for item in manifest['illustrations']:
 path=root/item['filename'];data=json.loads(path.read_text())
 if data.get('meta',{}).get('stationaryPixelsShared'):continue
 images={a['id']:Image.open(io.BytesIO(base64.b64decode(a['p'].split(',')[1]))).convert('RGBA') for a in data['assets']}
 first=images['frame_0'];arr=np.array(first);changed=np.zeros(arr.shape[:2],dtype=bool)
 for im in images.values():changed|=np.any(np.array(im)!=arr,axis=2)
 yy,xx=np.where(changed);box=(max(0,int(xx.min())-4),max(0,int(yy.min())-4),min(600,int(xx.max())+5),min(600,int(yy.max())+5))
 x,y,x2,y2=box;static=first.copy();static.paste((0,0,0,0),box)
 # Lossless reconstruction checks every frame, including the fixed slot.
 for layer in data['layers']:
  im=images[layer['refId']];crop=im.crop(box);rebuild=static.copy();rebuild.paste(crop,(x,y))
  assert np.array_equal(np.array(rebuild),np.array(im))
  if layer['ip'] in [0,21,54,120]:im.save(reference/f"{item['key']}-{layer['ip']}.png")
  layer['ks']['p']['k']=[x,y,0]
 for a in data['assets']:
  a.update(w=x2-x,h=y2-y,p=uri(images[a['id']].crop(box)))
 data['assets'].append({'id':'stationary','w':600,'h':600,'u':'','p':uri(static),'e':1})
 base=json.loads(json.dumps(data['layers'][-1]));base.update(ind=122,nm='Stationary original artwork',refId='stationary',ip=0,op=121);base['ks']['p']['k']=[0,0,0];data['layers'].append(base)
 data['meta']={'stationaryPixelsShared':True,'pixelExactReconstruction':True,'motionBounds':box}
 path.write_text(json.dumps(data,separators=(',',':')))
 item.update(bytes=path.stat().st_size,layers=122,format='embedded-png-sequence-with-static-base',motionBounds=box)
 item['audit']['pixelExactReconstruction']=True
 print(item['key'],box,round(item['bytes']/1048576,2),'MiB')
(root/'manifest.json').write_text(json.dumps(manifest,indent=2))
