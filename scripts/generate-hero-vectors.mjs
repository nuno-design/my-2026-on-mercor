import fs from 'node:fs';
import { DOMParser as XMLParser } from '@xmldom/xmldom';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { Color, SRGBColorSpace, Vector3 } from 'three';
import { settle } from '../src/lib/anatomy/motion.js';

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
const out = 'public/prototypes/hero-lotties'; fs.mkdirSync(out,{recursive:true});
const specs = [
  ['community-briefcase','Our year, together','Briefcase','Front flap opens slightly around its top hinge'],
  ['domain-expert','Your start','Domain expert','Expert rises and board lettering lifts'],
  ['project','Your field','Processor','Upper module lifts and controls respond'],
  ['growth','How you worked','Growth & achievement','Columns extend with rigid caps and fixed bases'],
  ['work-activity','Your credentials','Activity dashboard','Chart lifts and window controls pulse'],
  ['referrals','People you brought in','Referral cards','Five cards rise in a staggered wave'],
  ['earnings','Your rank','Piggy bank','Coin lifts, turns and settles toward the slot'],
];
const F=120, fps=30, fixed=k=>({a:0,k}), round=n=>+n.toFixed(2);
const color=s=>{const c=new Color().setStyle(s).getRGB(new Color(),SRGBColorSpace);return [c.r,c.g,c.b].map(round);};
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const pulse=(t,delay=0)=>smooth((t-delay)/.8)*(1-smooth((t-delay-1.4)/1));
function anim(fn){
 const values=Array.from({length:61},(_,i)=>fn(i*2/fps).map(round));
 if(values.every(v=>JSON.stringify(v)===JSON.stringify(values[0])))return fixed(values[0].length===1?values[0][0]:values[0]);
 return {a:1,k:values.map((s,i)=>({t:i*2,s,...(i<60?{o:{x:.333,y:.333},i:{x:.667,y:.667}}:{})})).filter((k,i,all)=>i===0||i===all.length-1||JSON.stringify(k.s)!==JSON.stringify(all[i-1].s)||JSON.stringify(k.s)!==JSON.stringify(all[i+1].s))};
}
const engagement=[];const spring={x:0,v:0};
for(let tick=0;tick<=240;tick++){
 const t=tick/60;settle(spring,+(t<1.8),tick===0?0:1/60,t<1.8?.14:.18);
 engagement.push(spring.x);
}
const gesture=(age,rise,fall)=>smooth(age/rise)*(1-smooth((age-rise)/fall));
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
 if(key==='community-briefcase')return i>=9&&i<=13?'flap':null;
 if(key==='domain-expert')return i>=34&&i<=39?'expert':i>=18&&i<=31?'lettering':null;
 if(key==='project')return (i>=18&&i<=51)||i===53||i===54?'lid':i>=68&&i<=71?'button'+Math.floor((i-68)/2):null;
 if(key==='growth')return i>=28&&i<=45?'column'+Math.floor((i-28)/6):null;
 if(key==='work-activity')return i===27||i===28||i>=32&&i<=35?'chart':i>=36&&i<=41?'control'+Math.floor((i-36)/2):null;
 if(key==='referrals'){for(const [n,a,z] of [[0,9,14],[1,17,22],[2,24,29],[3,32,37],[4,40,45]])if(i>=a&&i<=z)return 'card'+n;return null;}
 if(key==='earnings')return i===36||i===37?'coin':null;
}
function pose(key,a,t,b){
 let p=[0,0,0],s=[100,100,100],r=0;
 const n=Number(a?.match(/\d/)?.[0]||0),q=t===4?0:engagement[Math.round(t*60)];
 const tap=gesture(t,.32,.68)*q;
 // Original entrance spring and per-part timing, projected into a fixed view.
 if(a==='coin'){
   p[1]=-(24*q-12*tap);
   const u=Math.min(1,t/1.4),turn=u*u*u*(u*(u*6-15)+10)*2*Math.PI;
   s[0]=100; // Rotation is baked into projected cylinder paths, not scale.
   r=0;
 }
 else if(a?.startsWith('column')){} // Geometry extends; caps are never scaled.
 else if(a?.startsWith('card'))p[1]=-((n===2?34:6)*q+gesture(t-n*.12,.3,.6)*q*11);
 else if(a?.startsWith('control')){const press=gesture(t-n*.14,.24,.48)*q;p[0]=3.54*press;p[1]=2.04*press;}
 else if(a?.startsWith('button')){const press=gesture(t-n*.2,.26,.5)*q;p[0]=-2.83*press;p[1]=-1.63*press;}
 else if(a==='lid')p[1]=-24*q;
 else if(a==='chart'){p[0]=-8.49*q;p[1]=-4.9*q;}
 else if(a==='expert')p[1]=-(7*q-2*tap);
 else if(a==='lettering'){p[0]=-(8*q+3*tap)*.707;p[1]=-(8*q+3*tap)*.408;}
 else if(a==='case'){r=-1.5*q;p[1]=-3*q;}
 return {p,s,r};
}
// Project a small rotation around the sloped top seam. Every point on
// y = x / sqrt(3) + 2.5 stays fixed; the clasp shares the flap transform.
const flapFrames=[0,4,8,14,24,40,54,64,76,92,120];
function flapPoint(p,frame){
 const q=frame===120?0:engagement[frame*2];
 const angle=.12*q+.05*gesture(frame/fps,.32,.68)*q;
 const depth=p[1]-p[0]/Math.sqrt(3)-2.5;
 return [round(p[0]-.8660254*depth*Math.sin(angle)),round(p[1]+depth*(Math.cos(angle)-1+.5*Math.sin(angle)))];
}
function flapKeyframes(fn){return {a:1,k:flapFrames.map((t,j)=>({t,s:fn(t),...(j<flapFrames.length-1?{o:{x:.333,y:.333},i:{x:.667,y:.667}}:{})}))};}
function flapPath(path){
 return flapKeyframes(t=>{
  const v=path.v.map(p=>flapPoint(p,t));
  const tangent=list=>list.map((p,j)=>flapPoint([path.v[j][0]+p[0],path.v[j][1]+p[1]],t).map((n,c)=>round(n-v[j][c])));
  return [{v,i:tangent(path.i),o:tangent(path.o),c:path.c}];
 });
}
// Extend the vertical faces, preserving the isometric cap and base edges.
const columns=[{x:219.919,top:140.705,bottom:243.5,lift:18},{x:269.226,top:107.591,bottom:272.8,lift:26},{x:320.076,top:168.159,bottom:302.1,lift:22}];
function extendColumn(path,n,amount){
 const col=columns[n];
 const point=p=>{
   const base=col.bottom-Math.abs(p[0]-col.x)/Math.sqrt(3);
   const weight=Math.max(0,Math.min(1,(base-p[1])/(col.bottom-col.top)));
   return [p[0],round(p[1]-col.lift*amount*weight)];
 };
 const v=path.v.map(point);
 const tangent=(list)=>list.map((p,i)=>{
   const c=point([path.v[i][0]+p[0],path.v[i][1]+p[1]]);
   return [round(c[0]-v[i][0]),round(c[1]-v[i][1])];
 });
 return {v,i:tangent(path.i),o:tangent(path.o),c:path.c};
}
function columnPath(path,n){
 const raised=extendColumn(path,n,1);
 return {a:1,k:[
   {t:0,s:[path],o:{x:.15,y:.6},i:{x:.25,y:1}},
   {t:24,s:[raised],h:1},
   {t:54,s:[raised],o:{x:.4,y:0},i:{x:.2,y:1}},
   {t:84,s:[path]},
 ]};
}
// Orthographic cylinder projection matching the source piggy-bank model.
// Faces keep their circular 3D geometry; the rim has real, constant thickness.
const coinAngle=t=>{const u=Math.min(1,t/1.4);return u*u*u*(u*(u*6-15)+10)*2*Math.PI;};
function coinPoint(x,y,z,angle){
 const X=x*Math.cos(angle)-y*Math.sin(angle)-32;
 const Y=x*Math.sin(angle)+y*Math.cos(angle)+16.825;
 return [round(250+Math.sqrt(3)/2*(X+Y)),round(370+(X-Y)/2-(266+z))];
}
function capPath(side,angle){
 const k=.55228475,r=40.7;
 const points=[[r,0],[0,r],[-r,0],[0,-r]];
 const v=points.map(([x,z])=>coinPoint(x,side*6.825,z,angle));
 const tangents=[[0,r*k],[-r*k,0],[0,-r*k],[r*k,0]];
 return {v,i:points.map(([x,z],j)=>coinPoint(x-tangents[j][0],side*6.825,z-tangents[j][1],angle).map((n,c)=>round(n-v[j][c]))),o:points.map(([x,z],j)=>coinPoint(x+tangents[j][0],side*6.825,z+tangents[j][1],angle).map((n,c)=>round(n-v[j][c]))),c:true};
}
function coinHull(angle){
 const points=[];for(const side of [-1,1])for(let j=0;j<64;j++)points.push(coinPoint(40.7*Math.cos(j*Math.PI/32),side*6.825,40.7*Math.sin(j*Math.PI/32),angle));
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
 const turn=(a,b,c)=>cross([b[0]-a[0],b[1]-a[1]],[c[0]-a[0],c[1]-a[1]]);
 const lower=[],upper=[];
 for(const p of points){while(lower.length>=2&&turn(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p);}
 for(const p of [...points].reverse()){while(upper.length>=2&&turn(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p);}
 const hull=lower.slice(0,-1).concat(upper.slice(0,-1)),center=coinPoint(0,0,0,angle);
 const v=[];for(let j=0;j<40;j++){
   const d=[Math.cos(j*Math.PI/20),Math.sin(j*Math.PI/20)];let distance=Infinity;
   for(let i=0;i<hull.length;i++){
     const a=hull[i],b=hull[(i+1)%hull.length],q=[a[0]-center[0],a[1]-center[1]],e=[b[0]-a[0],b[1]-a[1]],den=cross(d,e);
     if(Math.abs(den)<1e-8)continue;
     const t=cross(q,e)/den,u=cross(q,d)/den;
     if(t>=0&&u>=-.0001&&u<=1.0001)distance=Math.min(distance,t);
   }
   if(!Number.isFinite(distance))throw Error('Coin silhouette intersection failed');
   v.push([round(center[0]+d[0]*distance),round(center[1]+d[1]*distance)]);
 }
 return {v,i:v.map(()=>[0,0]),o:v.map(()=>[0,0]),c:true};
}
function coinShapeAnimation(fn){return {a:1,k:Array.from({length:22},(_,i)=>({t:i*2,s:[fn(coinAngle(i*2/fps))],...(i<21?{o:{x:.333,y:.333},i:{x:.667,y:.667}}:{})}))};}
function coinGroups(){
 const transform=o=>({ty:'tr',p:fixed([0,0]),a:fixed([0,0]),s:fixed([100,100]),r:fixed(0),o});
 const fill=(top,bottom)=>({ty:'gf',o:fixed(100),g:{p:2,k:fixed([0,...top,1,...bottom])},s:fixed([210,30]),e:fixed([265,130]),t:1,r:1});
 const rim={ty:'gr',nm:'Projected cylinder rim',it:[{ty:'sh',ks:coinShapeAnimation(coinHull)},fill([.88,.88,1],[.53,.52,.94]),transform(fixed(100))]};
 const face=side=>{
   const visibility={a:1,k:Array.from({length:43},(_,frame)=>{const a=coinAngle(frame/fps),facing=-side*(Math.cos(a)+Math.sin(a));return {t:frame,s:[facing>0?100:0],h:1};})};
   return {ty:'gr',nm:side<0?'Coin front face':'Coin back face',it:[{ty:'sh',ks:coinShapeAnimation(a=>capPath(side,a))},fill([.63,.64,1],[.43,.42,.91]),{ty:'st',c:fixed([.75,.75,1,1]),o:fixed(100),w:fixed(.55),lc:2,lj:2},transform(visibility)]};
 };
 return [face(-1),face(1),rim];
}
function columnGradientPoint(point,n){
 const raised=[point[0],round(point[1]-columns[n].lift)];
 return {a:1,k:[
   {t:0,s:point,o:{x:.15,y:.6},i:{x:.25,y:1}},
   {t:24,s:raised,h:1},
   {t:54,s:raised,o:{x:.4,y:0},i:{x:.2,y:1}},
   {t:84,s:point},
 ]};
}
function paint(path,value,stroke,alpha,actorName){
 const st=path.userData.style;const g=path.userData.gradients[value.match(/^url\(#(.+)\)$/)?.[1]];
 const extra=stroke?{w:fixed(st.strokeWidth*(path.userData.node.hasAttribute('mask')?.5:1)),lc:2,lj:2,ml:4}:{r:st.fillRule==='evenodd'?2:1};
 if(!g)return {ty:stroke?'st':'fl',c:fixed([...color(value),1]),o:fixed(alpha*100),...extra};
 const pt=(x,y)=>{const v=new Vector3(x,y,1);if(g.gradientTransform)v.applyMatrix3(g.gradientTransform);v.applyMatrix3(path.userData.transform);return [round(v.x),round(v.y)];};
 const gradientPoint=p=>actorName==='flap'?flapKeyframes(t=>flapPoint(p,t)):actorName?.startsWith('column')?columnGradientPoint(p,Number(actorName.at(-1))):fixed(p);
 const stops=g.stops;const k=[...stops.flatMap(s=>[s.offset,...color(s.color)]),...stops.flatMap(s=>[s.offset,s.opacity])];
 return {ty:stroke?'gs':'gf',o:fixed(alpha*100),g:{p:stops.length,k:fixed(k)},s:gradientPoint(g.type==='radialGradient'?pt(g.cx,g.cy):pt(g.x1,g.y1)),e:gradientPoint(g.type==='radialGradient'?pt(g.cx+g.r,g.cy):pt(g.x2,g.y2)),t:g.type==='radialGradient'?2:1,h:fixed(0),a:fixed(0),...extra};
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
 const actorIds=Object.fromEntries(Object.keys(bounds).map((a,i)=>[a,1000+i]));
 const identity={o:fixed(100),a:fixed([0,0,0]),p:fixed([0,0,0]),s:fixed([100,100,100]),r:fixed(0)};
 // One shared transform per moving part; never duplicate its keyframes per contour.
 const parents=Object.entries(bounds).map(([a,box])=>{
   const y=a.startsWith('column')||a==='handle'?box[3]:a==='flap'?box[1]:(box[1]+box[3])/2;
   const anchor=[(box[0]+box[2])/2,y,0];
   return {ddd:0,ind:actorIds[a],ty:3,nm:a,sr:1,ks:{...identity,a:fixed(anchor),p:anim(t=>pose(key,a,t,box).p.map((v,j)=>v+anchor[j]+(j===1?pad:0))),s:anim(t=>pose(key,a,t,box).s),r:anim(t=>[pose(key,a,t,box).r])},ip:0,op:F+1,st:0};
 });
 const layers=[];
 for(const {path,i,opacity,a} of entries){
   if(key==='earnings'&&i===37)continue;
   if(key==='earnings'&&i===36){layers.push({ddd:0,ind:layers.length+1,ty:4,nm:'Projected 3D coin',sr:1,ks:identity,shapes:coinGroups().reverse(),ip:0,op:F+1,st:0,bm:0,parent:actorIds.coin});continue;}
   const st=path.userData.style;
   const items=path.subPaths.map(sub=>({ty:'sh',ks:a==='flap'?flapPath(pathData(sub)):a?.startsWith('column')?columnPath(pathData(sub),Number(a.at(-1))):fixed(pathData(sub))}));
   if(st.fill&&st.fill!=='none')items.push(paint(path,st.fill,false,opacity*st.fillOpacity,a));
   if(st.stroke&&st.stroke!=='none'&&st.strokeWidth>0)items.push(paint(path,st.stroke,true,opacity*st.strokeOpacity,a));
   items.push({ty:'tr',p:fixed([0,0]),a:fixed([0,0]),s:fixed([100,100]),r:fixed(0),o:fixed(100)});
   const parent=a?actorIds[a]:undefined;
   let l=layers.at(-1);
   // Merge only adjacent paths so the source's painter order is unchanged.
   if(!l||l.parent!==parent){l={ddd:0,ind:layers.length+1,ty:4,nm:a||'Stationary artwork',sr:1,ks:{...identity,p:fixed([0,a?0:pad,0])},shapes:[],ip:0,op:F+1,st:0,bm:0,...(parent?{parent}:{})};layers.push(l);}
   l.shapes.push({ty:'gr',nm:key==='earnings'&&[10,35].includes(i)?'Fixed coin slot':`Path ${i}`,it:items});
 }
 for(const l of layers)l.shapes.reverse();
 layers.reverse();layers.push(...parents);
 // Fit the full motion, including raised columns, within a 20-unit safe margin.
 let extent=0;
 for(const {a,b} of entries)for(let frame=0;frame<=120;frame+=2){
   const box=bounds[a]||b,anchor=[(box[0]+box[2])/2,a?.startsWith('column')||a==='handle'?box[3]:a==='flap'?box[1]:(box[1]+box[3])/2];
   const poseAt=a?pose(key,a,frame/fps,box):{p:[0,0],s:[100,100],r:0};
   const angle=poseAt.r*Math.PI/180;
   for(const x of [b[0],b[2]])for(const y of [b[1],b[3]]){
     const dx=(x-anchor[0])*poseAt.s[0]/100,dy=(y-anchor[1])*poseAt.s[1]/100;
     const px=anchor[0]+poseAt.p[0]+dx*Math.cos(angle)-dy*Math.sin(angle);
     const py=anchor[1]+pad+poseAt.p[1]+dx*Math.sin(angle)+dy*Math.cos(angle)-(a?.startsWith('column')?columns[Number(a.at(-1))].lift:0);
     extent=Math.max(extent,Math.abs(px-260),Math.abs(py-260));
   }
 }
 const framingScale=Math.min(1,240/extent);
 if(framingScale<1){
   for(const l of layers)if(!l.parent)l.parent=2000;
   layers.push({ddd:0,ind:2000,ty:3,nm:'Motion safe area',sr:1,ks:{...identity,a:fixed([260,260,0]),p:fixed([260,260,0]),s:fixed([round(framingScale*100),round(framingScale*100),100])},ip:0,op:F+1,st:0});
 }
 const data={v:'5.13.0',fr:fps,ip:0,op:F+1,w:520,h:520,nm:`Mercor — ${title}`,ddd:0,assets:[],layers,markers:[{tm:0,cm:'rest',dr:0},{tm:30,cm:'gesture',dr:0},{tm:120,cm:'rest-end',dr:0}]};
 const filename=`mercor-hero-${key}.json`;fs.writeFileSync(`${out}/${filename}`,JSON.stringify(data));
 manifest.push({key,section,title,motion,filename,bytes:fs.statSync(`${out}/${filename}`).size,layers:layers.length,animatedParts:Object.keys(bounds),format:'vector',audit:{noRasterAssets:true,slotStationary:key==='earnings'?entries.filter(e=>[10,35].includes(e.i)).every(e=>!e.a):null}});
 console.log(key, layers.length,'layers',Object.keys(bounds),Math.round(manifest.at(-1).bytes/1024)+' KiB');
}
fs.writeFileSync(`${out}/manifest.json`,JSON.stringify({width:520,height:520,fps,firstFrame:0,lastFrame:F,format:'vector',loop:false,illustrations:manifest},null,2));
