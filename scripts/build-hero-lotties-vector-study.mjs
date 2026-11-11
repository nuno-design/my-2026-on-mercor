import fs from 'node:fs';
import { DOMParser as XMLParser } from '@xmldom/xmldom';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { Color, SRGBColorSpace, Vector3 } from 'three';

// Expand shared SVG contours before importing the original vector artwork.
globalThis.DOMParser = class {
  parseFromString(source, type) {
    const doc = new XMLParser().parseFromString(source, type);
    const refs = new Map(Array.from(doc.getElementsByTagName('*')).filter(n => n.hasAttribute('id')).map(n => [n.getAttribute('id'), n]));
    for (const n of Array.from(doc.getElementsByTagName('use'))) {
      const original = refs.get((n.getAttribute('href') || n.getAttribute('xlink:href')).slice(1));
      if (!original) throw new Error('Missing SVG reference');
      const clone = original.cloneNode(true); clone.removeAttribute('id');
      for (const a of Array.from(n.attributes)) if (!['href','xlink:href'].includes(a.name)) clone.setAttribute(a.name,a.value);
      n.parentNode.replaceChild(clone,n);
    }
    const visit = n => { n.querySelectorAll = q => Array.from(n.getElementsByTagName('*')).filter(e => q.split(',').map(s=>s.trim()).includes(e.nodeName)); for(const c of Array.from(n.childNodes || [])) if(c.nodeType===1)visit(c); };
    visit(doc); return doc;
  }
};
const out = '.artifacts/hero-vector-study'; fs.mkdirSync(out,{recursive:true});
const specs = [
  ['community-briefcase','Our year, together','Briefcase','Handle lifts and clasp opens'],
  ['domain-expert','Your start','Domain expert','Expert rises and board lettering lifts'],
  ['project','Your field','Processor','Upper module lifts and controls respond'],
  ['growth','How you worked','Growth & achievement','Three columns extend in sequence'],
  ['work-activity','Your credentials','Activity dashboard','Chart lifts and window controls pulse'],
  ['referrals','People you brought in','Referral cards','Five cards rise in a staggered wave'],
  ['earnings','Your rank','Piggy bank','Coin lifts, turns and settles toward the slot'],
];
const F=120, fps=30, fixed=k=>({a:0,k}), round=n=>+n.toFixed(3);
const color=s=>{const c=new Color().setStyle(s).getRGB(new Color(),SRGBColorSpace);return [c.r,c.g,c.b].map(round);};
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const pulse=(t,delay=0)=>smooth((t-delay)/.8)*(1-smooth((t-delay-1.4)/1));
function anim(fn){return {a:1,k:Array.from({length:61},(_,i)=>({t:i*2,s:fn(i*2/fps),...(i<60?{o:{x:.333,y:.333},i:{x:.667,y:.667}}:{})}))};}
function pathData(sub){
 const v=[],ii=[],oo=[];const add=p=>{v.push([round(p.x),round(p.y)]);ii.push([0,0]);oo.push([0,0]);};
 for(const c of sub.curves){if(!v.length)add(c.getPoint(0));const start=v.at(-1);let c1,c2,end;
  if(c.isCubicBezierCurve){c1=c.v1;c2=c.v2;end=c.v3;}
  else if(c.isQuadraticBezierCurve){end=c.v2;c1={x:c.v0.x+2/3*(c.v1.x-c.v0.x),y:c.v0.y+2/3*(c.v1.y-c.v0.y)};c2={x:end.x+2/3*(c.v1.x-end.x),y:end.y+2/3*(c.v1.y-end.y)};}
  else if(c.isLineCurve){add(c.v2);continue;}
  else {for(let i=1;i<=32;i++)add(c.getPoint(i/32));continue;}
  oo[oo.length-1]=[round(c1.x-start[0]),round(c1.y-start[1])];add(end);ii[ii.length-1]=[round(c2.x-end.x),round(c2.y-end.y)];
 }
 let closed=sub.autoClose;
 if(v.length>1&&Math.hypot(v[0][0]-v.at(-1)[0],v[0][1]-v.at(-1)[1])<.01){ii[0]=ii.pop();oo.pop();v.pop();closed=true;}
 return {v,i:ii,o:oo,c:!!closed};
}
function actor(key,i,b){
 if(key==='community-briefcase')return i>=16&&i<=17?'handle':i>=9&&i<=13?'flap':null;
 if(key==='domain-expert')return i>=34&&i<=39?'expert':i>=18&&i<=31?'lettering':null;
 if(key==='project')return (i>=18&&i<=51)||i===53||i===54?'lid':i>=68&&i<=71?'button':null;
 if(key==='growth')return i>=28&&i<=45?'column'+Math.floor((i-28)/6):null;
 if(key==='work-activity')return i===27||i===28||i>=32&&i<=35?'chart':i>=36&&i<=41?'control'+Math.floor((i-36)/2):null;
 if(key==='referrals'){for(const [n,a,z] of [[0,9,14],[1,17,22],[2,24,29],[3,32,37],[4,40,45]])if(i>=a&&i<=z)return 'card'+n;return null;}
 if(key==='earnings')return b[3]<185&&b[1]<145?'coin':null;
}
function pose(key,a,t,b){let p=[0,0,0],s=[100,100,100],r=0;const n=Number(a?.match(/\d/)?.[0]||0),q=pulse(t,n*.12);
 if(a==='coin'){p[1]=-24*q;s[0]=100*(1-.88*Math.sin(Math.PI*smooth((t-.3)/1.4))**2);}
 else if(a?.startsWith('column'))s[1]=100+(20+n*10)*q;
 else if(a?.startsWith('card'))p[1]=-(14+(n===2?12:0))*q;
 else if(a?.startsWith('control')||a==='button'){p[0]=2*pulse(t,n*.16);p[1]=3*pulse(t,n*.16);}
 else if(a==='lid')p[1]=-24*q;
 else if(a==='chart'){p[0]=-7*q;p[1]=-10*q;}
 else if(a==='expert')p[1]=-8*q;
 else if(a==='lettering'){p[0]=-4*q;p[1]=-4*q;}
 else if(a==='handle'){r=-5*q;p[1]=-3*q;}
 else if(a==='flap'){s[1]=100-5*q;p[1]=-2*q;}
 return {p,s,r};}
function paint(path,value,stroke,alpha){
 const st=path.userData.style;const g=path.userData.gradients[value.match(/^url\(#(.+)\)$/)?.[1]];
 const extra=stroke?{w:fixed(st.strokeWidth*(path.userData.node.hasAttribute('mask')?.5:1)),lc:2,lj:2,ml:4}:{r:st.fillRule==='evenodd'?2:1};
 if(!g)return {ty:stroke?'st':'fl',c:fixed([...color(value),1]),o:fixed(alpha*100),...extra};
 const pt=(x,y)=>{const v=new Vector3(x,y,1);if(g.gradientTransform)v.applyMatrix3(g.gradientTransform);v.applyMatrix3(path.userData.transform);return [round(v.x),round(v.y)];};
 const stops=g.stops;const k=[...stops.flatMap(s=>[s.offset,...color(s.color)]),...stops.flatMap(s=>[s.offset,s.opacity])];
 return {ty:stroke?'gs':'gf',o:fixed(alpha*100),g:{p:stops.length,k:fixed(k)},s:fixed(g.type==='radialGradient'?pt(g.cx,g.cy):pt(g.x1,g.y1)),e:fixed(g.type==='radialGradient'?pt(g.cx+g.r,g.cy):pt(g.x2,g.y2)),t:g.type==='radialGradient'?2:1,h:fixed(0),a:fixed(0),...extra};
}
const manifest=[];
for(const [key,section,title,motion] of specs){
 const {paths,xml}=new SVGLoader().parse(fs.readFileSync(`assets/art-${key}.svg`,'utf8'));
 const vb=xml.getAttribute('viewBox').split(/\s+/).map(Number);const pad=(520-vb[3])/2;
 const entries=[];const bounds={};
 paths.forEach((path,i)=>{
   const node=path.userData.node;let opacity=1,blur=false;
   for(let n=node;n?.nodeType===1;n=n.parentNode){if(['defs','mask','clipPath'].includes(n.nodeName))return;if(n.hasAttribute('opacity'))opacity*=Number(n.getAttribute('opacity'));if(n.hasAttribute('filter'))blur=true;}
   // Blurred SVG shadows are replaced with portable translucent vector fills.
   if(blur)opacity*=.14;
   const pts=path.subPaths.flatMap(s=>s.getPoints(12));if(!pts.length)return;
   const b=[Math.min(...pts.map(p=>p.x)),Math.min(...pts.map(p=>p.y)),Math.max(...pts.map(p=>p.x)),Math.max(...pts.map(p=>p.y))];
   const a=actor(key,i,b);if(a){const old=bounds[a]||b;bounds[a]=[Math.min(old[0],b[0]),Math.min(old[1],b[1]),Math.max(old[2],b[2]),Math.max(old[3],b[3])];}
   entries.push({path,i,opacity,b,a});
 });
 if(process.argv.includes('--inspect')&&key==='earnings')console.log(entries.map(e=>({i:e.i,b:e.b.map(round),a:e.a})));
 const layers=entries.map(({path,i,opacity,b,a})=>{
  const box=bounds[a]||b,anchor=[(box[0]+box[2])/2,a?.startsWith('column')?box[3]:(box[1]+box[3])/2,0];
  const st=path.userData.style;const shapes=path.subPaths.map(sub=>({ty:'sh',ks:fixed(pathData(sub)),nm:'Original vector contour'}));
  if(st.fill&&st.fill!=='none')shapes.push(paint(path,st.fill,false,opacity*st.fillOpacity));
  if(st.stroke&&st.stroke!=='none'&&st.strokeWidth>0)shapes.push(paint(path,st.stroke,true,opacity*st.strokeOpacity));
  return {ddd:0,ind:i+1,ty:4,nm:`${a||'Fixed artwork'} / ${i}`,sr:1,ks:{o:fixed(100),a:fixed(anchor),p:a?anim(t=>pose(key,a,t,box).p.map((v,j)=>round(v+anchor[j]+(j===1?pad:0)))):fixed([anchor[0],anchor[1]+pad,0]),s:a?anim(t=>pose(key,a,t,box).s):fixed([100,100,100]),r:a?anim(t=>[pose(key,a,t,box).r]):fixed(0)},shapes,ip:0,op:F+1,st:0,bm:0};
 }).reverse();
 const data={v:'5.13.0',fr:fps,ip:0,op:F+1,w:520,h:520,nm:`Mercor — ${title}`,ddd:0,assets:[],layers,markers:[{tm:0,cm:'rest',dr:0},{tm:30,cm:'gesture',dr:0},{tm:120,cm:'rest-end',dr:0}]};
 const filename=`mercor-hero-${key}.json`;fs.writeFileSync(`${out}/${filename}`,JSON.stringify(data));
 manifest.push({key,section,title,motion,filename,bytes:fs.statSync(`${out}/${filename}`).size,layers:layers.length,animatedParts:Object.keys(bounds)});
 console.log(key, layers.length,'layers',Object.keys(bounds),Math.round(manifest.at(-1).bytes/1024)+' KiB');
}
fs.writeFileSync(`${out}/manifest.json`,JSON.stringify({width:520,height:520,fps,firstFrame:0,lastFrame:F,illustrations:manifest},null,2));
