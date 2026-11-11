// Local-only receiver for frames rendered by the browser export page.
import fs from 'node:fs';
import http from 'node:http';
const dir='public/prototypes/hero-lotties/';
const manifest=JSON.parse(fs.readFileSync(dir+'manifest.json'));
const cache=new Map();
const fixed=k=>({a:0,k});
const server=http.createServer(async(req,res)=>{
 res.setHeader('Access-Control-Allow-Origin','http://localhost:5188');
 res.setHeader('Access-Control-Allow-Headers','Content-Type');
 if(req.method==='OPTIONS'){res.end();return;}
 if(req.method!=='POST'||req.url!=='/frame'){res.writeHead(404).end();return;}
 try{
 let body='';for await(const c of req){body+=c;if(body.length>5e6)throw Error('Frame too large');}
 const {key,frame,png,audit}=JSON.parse(body);const item=manifest.illustrations.find(x=>x.key===key);
 if(!item||!Number.isInteger(frame)||frame<0||frame>120||!png.startsWith('data:image/png;base64,'))throw Error('Invalid frame');
 if(!cache.has(key))cache.set(key,[]);const list=cache.get(key);list[frame]=png;
 if(frame===120){
 if(list.length!==121||list.some(x=>!x))throw Error('Missing frames');
 const assets=[],layers=[];const ids=new Map();
 for(let i=0;i<list.length;i++){
 let id=ids.get(list[i]);if(!id){id=`frame_${i}`;ids.set(list[i],id);assets.push({id,w:600,h:600,u:'',p:list[i],e:1});}
 layers.push({ddd:0,ind:i+1,ty:2,nm:`Original 3D render ${i}`,refId:id,sr:1,ks:{o:fixed(100),r:fixed(0),p:fixed([0,0,0]),a:fixed([0,0,0]),s:fixed([100,100,100])},ip:i,op:i+1,st:0,bm:0});
 }
 const data={v:'5.13.0',fr:30,ip:0,op:121,w:600,h:600,nm:`Mercor — ${item.title} — original 3D motion`,ddd:0,assets,layers:layers.reverse(),markers:[{tm:0,cm:'entrance-start',dr:0},{tm:54,cm:'entrance-release',dr:0},{tm:120,cm:'idle-hold',dr:0}]};
 fs.writeFileSync(dir+item.filename,JSON.stringify(data));item.bytes=fs.statSync(dir+item.filename).size;item.layers=121;item.format='embedded-png-sequence';item.audit=audit;delete item.animatedParts;
 fs.writeFileSync(dir+'manifest.json',JSON.stringify({...manifest,width:600,height:600,format:'original-3d-rendered',loop:false},null,2));cache.delete(key);
 console.log(`${key}: saved ${(item.bytes/1048576).toFixed(1)} MiB; ${JSON.stringify(audit)}`);
 }
 res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true}));
 }catch(e){res.writeHead(400).end(String(e));console.error(e);}
});
server.listen(5191,'127.0.0.1',()=>console.log('Frame receiver: http://127.0.0.1:5191'));
