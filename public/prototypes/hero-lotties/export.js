import * as THREE from '/node_modules/three/build/three.module.js';
import { GLTFLoader } from '/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { bindIllustrationMechanisms } from '/src/components/illustrationMechanisms.js';
import { settle } from '/src/lib/anatomy/motion.js';
const status=document.getElementById('status'),log=document.getElementById('log');
document.getElementById('start').onclick=async()=>{
 document.getElementById('start').disabled=true;
 try{
 const manifest=await fetch('manifest.json').then(r=>r.json());
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setSize(600,600);renderer.setPixelRatio(1);renderer.setClearColor(0xffffff,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.toneMappingExposure=1;document.getElementById('render').append(renderer.domElement);
 for(const [index,item] of manifest.illustrations.entries()){
 const kind=item.key==='earnings'?'piggy-bank':item.key;
 const model=(await new GLTFLoader().loadAsync(`/assets/models/mercor-${kind}.glb`)).scene;
 const mechanisms=bindIllustrationMechanisms(model,kind);
 const scene=new THREE.Scene();const blenderFrame=new THREE.Group(),group=new THREE.Group(),exportedFrame=new THREE.Group();
 blenderFrame.rotation.x=-Math.PI/2;exportedFrame.rotation.x=Math.PI/2;exportedFrame.add(model);group.add(exportedFrame);blenderFrame.add(group);scene.add(blenderFrame);
 const target=kind==='piggy-bank'?[.057735,1.1,-.057735]:[0,1.4,0];
 const viewHeight=5.2*Math.sqrt(2/3)*1.16;
 const camera=new THREE.OrthographicCamera(-viewHeight/2,viewHeight/2,viewHeight/2,-viewHeight/2,.1,40);
 camera.position.set(target[0]+6,target[1]+6,target[2]+6);camera.lookAt(...target);
 const hover={x:0,v:0};let phase=0,clock=0;const slotMatrices=[];let slot=null;
 model.traverse(n=>{if(/coin.slot/i.test(n.name.replaceAll('_',' ')))slot=n;});
 // Fixed 60 Hz simulation, sampled at 30 fps. Same entrance activation,
 // spring, idle phase and gesture mechanism as createIllustrationScene.
 for(let tick=0;tick<=240;tick++){
 const dt=tick===0?0:1/60;const engaged=clock<1.8;
 settle(hover,+engaged,dt,engaged?.14:.18,false);
 clock+=dt;phase=(phase+dt*Math.PI/4*(1+hover.x*.25))%(2*Math.PI);
 mechanisms.update({engagement:Math.max(hover.x,.12*(1-Math.cos(phase))),activity:hover.x,engaged,delta:dt,x:0,y:0,age:clock%3.6,calm:false});
 model.updateMatrixWorld(true);
 if(slot)slotMatrices.push(slot.matrixWorld.toArray());
 if(tick%2)continue;
 const frame=tick/2;renderer.render(scene,camera);
 const png=renderer.domElement.toDataURL('image/png');
 const audit={mechanisms:mechanisms.count,slotFound:!!slot,slotStationary:slot?slotMatrices.every(m=>m.every((v,i)=>Math.abs(v-slotMatrices[0][i])<1e-10)):null,source:'illustrationMechanisms.js + illustrationScene.js camera and entrance timing'};
 const response=await fetch('http://127.0.0.1:5191/frame',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:item.key,frame,png,audit})});
 if(!response.ok)throw Error(await response.text());
 status.textContent=`${index+1}/7 · ${item.title} · frame ${frame}/120`;
 if(frame%10===0)await new Promise(requestAnimationFrame);
 }
 log.textContent+=`${item.title}: 121 frames rendered with ${mechanisms.count} original mechanisms${slot?' · slot remains fixed':''}\n`;
 const geometries=new Set(),materials=new Set();model.traverse(n=>{if(n.isMesh){geometries.add(n.geometry);(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>materials.add(m));}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
 }
 renderer.dispose();status.textContent='Complete — seven original-motion Lotties exported.';
 }catch(e){status.textContent=`Export failed: ${e.message}`;console.error(e);document.getElementById('start').disabled=false;}
};
