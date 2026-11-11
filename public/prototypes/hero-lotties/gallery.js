const manifest=await fetch('manifest.json').then(r=>r.json());
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const animations=[];let playing=!reduced.matches,ready=0;const status=document.getElementById('status'),toggle=document.getElementById('toggle'),slider=document.getElementById('scrub'),frame=document.getElementById('frame');
function label(){toggle.textContent=playing?'Pause all':'Play all';}label();
for(const item of manifest.illustrations){
 const card=document.createElement('article');card.className='card';
 card.innerHTML=`<div class="art" role="img" aria-label="${item.title}"></div><div class="meta"><div><h2>${item.title}</h2><span class="badge">${Math.round(item.bytes/1024)} KB</span></div><a class="download" href="${item.filename}" download aria-label="Download ${item.title} JSON">JSON ↓</a></div>`;
 document.getElementById('gallery').append(card);
 const anim=lottie.loadAnimation({container:card.querySelector('.art'),renderer:'svg',autoplay:false,loop:false,path:item.filename});animations.push(anim);
 anim.addEventListener('DOMLoaded',()=>{ready++;if(ready===manifest.illustrations.length){status.textContent='';if(playing)animations.forEach(a=>a.play());}});
 anim.addEventListener('data_failed',()=>{status.textContent=`Could not render ${item.title}. Reload to retry.`;});
}
animations[0].addEventListener('complete',()=>{playing=false;label();});
animations[0].addEventListener('enterFrame',()=>{if(playing){slider.value=Math.round(animations[0].currentFrame);frame.value=slider.value;}});
toggle.onclick=()=>{playing=!playing;animations.forEach(a=>playing?(a.currentFrame>=120?a.goToAndPlay(0,true):a.play()):a.pause());label();};
document.getElementById('replay').onclick=()=>{playing=!reduced.matches;animations.forEach(a=>playing?a.goToAndPlay(0,true):a.goToAndStop(0,true));label();};
slider.oninput=()=>{playing=false;label();frame.value=slider.value;animations.forEach(a=>a.goToAndStop(Number(slider.value),true));};
reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;animations.forEach(a=>a.goToAndStop(0,true));label();}});

const overview=document.getElementById("overview");overview.onclick=()=>{const active=document.body.classList.toggle("overview");overview.setAttribute("aria-pressed",String(active));overview.textContent=active?"Comfortable view":"Compact view";};
