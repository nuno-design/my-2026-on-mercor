import fs from 'node:fs';
const root='public/prototypes/letter-lottie/';
const dest='/Users/manan/Desktop/Mercor Personal Note Lottie/';
const runtime=fs.readFileSync(root+'lottie.min.js','utf8');
const font=fs.readFileSync(root+'Inter-Regular.ttf').toString('base64');
for(const community of [false,true]){
 const note=fs.readFileSync(root+(community?'community-note.json':'personal-note.json'),'utf8');
 const geometry=fs.readFileSync(root+(community?'community-geometry.json':'geometry.json'),'utf8');
 const animation=fs.readFileSync(root+(community?'mercor-community-note.json':'mercor-letter.json'),'utf8');
 let html=fs.readFileSync(root+'index.html','utf8').replace("url('Inter-Regular.ttf')",`url('data:font/ttf;base64,${font}')`);
 let js=fs.readFileSync(root+'preview.js','utf8').replace("new URLSearchParams(location.search).get('mode') === 'community'",String(community));
 js=js.replace(/fetch\(community \? 'community-note.json' : 'personal-note.json'\)\.then\([^\n]+/,`Promise.resolve(${note.replaceAll('\n','')}),`);
 js=js.replace(/fetch\(community \? 'community-geometry.json' : 'geometry.json'\)\.then\([^\n]+/,`Promise.resolve(${geometry.replaceAll('\n','')}),`);
 js=js.replace("path: community ? 'mercor-community-note.json' : 'mercor-letter.json?v=dynamic-greeting'",`animationData: ${animation}`);
 js=js.replace("a.href.includes('mode=community')","a.href.includes('mercor-note-preview.html')");
 html=html.replace('<script src="lottie.min.js"></script><script type="module" src="preview.js"></script>',`<script>${runtime.replaceAll('</script','<\\/script')}</script><script type="module">${js.replaceAll('</script','<\\/script')}</script>`);
 html=html.replaceAll('../hero-lotties/index.html','hero-preview.html').replaceAll('../letter-lottie/index.html?mode=community','mercor-note-preview.html').replaceAll('../letter-lottie/index.html','personal-note-preview.html').replaceAll('mercor-letter.json','mercor-personal-note.json');
 fs.writeFileSync(dest+(community?'mercor-note-preview.html':'personal-note-preview.html'),html);
}
console.log('Updated standalone personal and Mercor note previews.');
