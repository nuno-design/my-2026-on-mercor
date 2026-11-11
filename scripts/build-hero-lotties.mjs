// Validate and package the lightweight vector hero exports.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const dir='public/prototypes/hero-lotties/';
const destination=process.argv[2]||'/Users/manan/Desktop/Mercor Personal Note Lottie/';
fs.mkdirSync(destination,{recursive:true});
const manifest=JSON.parse(fs.readFileSync(dir+'manifest.json'));
assert.equal(manifest.format,'vector','Run generate-hero-vectors.mjs before packaging.');
const descriptions={
 'community-briefcase':'Front flap opens slightly around its top hinge',
 'domain-expert':'Expert rises and board lettering lifts',
 project:'Upper module lifts and controls respond',
 growth:'Column sides extend while caps and bases retain their geometry',
 'work-activity':'Chart lifts and window controls pulse',
 referrals:'Cards pulse in sequence, with the center card raised',
 earnings:'Coin completes a full turn while the body and slot stay fixed',
};
for(const item of manifest.illustrations){
 item.motion=descriptions[item.key];
 const data=JSON.parse(fs.readFileSync(dir+item.filename));
 assert.equal(data.assets.length,0);
 assert(data.layers.every(l=>l.ty===3||l.ty===4));
 assert(!JSON.stringify(data).includes('data:image'));
 assert(item.bytes<100*1024,'Hero exceeds 100 KiB budget');
 const byId=new Map(data.layers.map(l=>[l.ind,l]));
 assert.equal(byId.size,data.layers.length);
 for(const layer of data.layers){
   const seen=new Set();let current=layer;
   while(current.parent){assert(!seen.has(current.ind));seen.add(current.ind);assert(byId.has(current.parent));current=byId.get(current.parent);}
 }
 if(item.key==='earnings'){
   const slotLayers=data.layers.filter(l=>l.shapes?.some(s=>s.nm==='Fixed coin slot'));
   assert.equal(slotLayers.flatMap(l=>l.shapes.filter(s=>s.nm==='Fixed coin slot')).length,2);
   for(let layer of slotLayers){while(layer){assert(Object.values(layer.ks).every(p=>p.a===0),'Slot inherits animation');layer=byId.get(layer.parent);}}
   assert.equal(item.audit.slotStationary,true);
   assert.deepEqual(data.layers.filter(l=>l.ty===3&&l.nm!=='Motion safe area').map(l=>l.nm),['coin']);
 }
 fs.copyFileSync(dir+item.filename,destination+item.filename);
 assert.deepEqual(fs.readFileSync(dir+item.filename),fs.readFileSync(destination+item.filename));
}
fs.writeFileSync(dir+'manifest.json',JSON.stringify(manifest,null,2));
fs.copyFileSync(dir+'manifest.json',destination+'hero-manifest.json');
fs.copyFileSync(dir+'HERO-README.txt',destination+'HERO-README.txt');
fs.copyFileSync('public/prototypes/letter-lottie/LOTTIE-LICENSE.txt',destination+'HERO-LOTTIE-LICENSE.txt');
const embedded=structuredClone(manifest);for(const item of embedded.illustrations)item.animationData=JSON.parse(fs.readFileSync(dir+item.filename));
let html=fs.readFileSync(dir+'index.html','utf8').replace('../letter-lottie/Inter-Regular.ttf','Inter-Regular.ttf');
const runtime=fs.readFileSync('public/prototypes/letter-lottie/lottie.min.js','utf8');
const js=fs.readFileSync(dir+'gallery.js','utf8').replace("await fetch('manifest.json').then(r=>r.json())",JSON.stringify(embedded)).replace('path:item.filename','animationData:item.animationData');
html=html.replace('<script src="../letter-lottie/lottie.min.js"></script><script type="module" src="gallery.js"></script>',`<script>${runtime.replaceAll('</script','<\\/script')}</script><script type="module">${js.replaceAll('</script','<\\/script')}</script>`);
html=html.replaceAll('../hero-lotties/index.html','hero-preview.html').replaceAll('../letter-lottie/index.html?mode=community','mercor-note-preview.html').replaceAll('../letter-lottie/index.html','personal-note-preview.html');
fs.writeFileSync(destination+'hero-preview.html',html);
console.log(`Verified and packaged seven vector Lotties and offline preview in ${destination}`);
