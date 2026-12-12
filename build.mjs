import fs from 'node:fs';
const read=f=>fs.readFileSync(f,'utf8');
const seed=read('catalog.json'),defaults=read('contact.json');
const files=['index.html','shop.css','shop.js',...fs.readdirSync('assets').map(n=>'assets/'+n)];
const types={js:'text/javascript; charset=utf-8',css:'text/css',html:'text/html; charset=utf-8',png:'image/png',webp:'image/webp',svg:'image/svg+xml'};
let assets={};
for(const f of files)assets['/'+f]=[types[f.split('.').pop()],fs.readFileSync(f).toString('base64')];
fs.mkdirSync('dist/server',{recursive:true});
fs.mkdirSync('dist/.openai',{recursive:true});
fs.cpSync('drizzle','dist/.openai/drizzle',{recursive:true});
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
fs.writeFileSync('dist/server/index.js','const seed='+seed+',defaults='+defaults+',assets='+JSON.stringify(assets)+';\n'+read('backend.js'));
if(process.argv.includes('--preview')){
  const media=Object.fromEntries(Object.entries(assets).filter(([k])=>k.startsWith('/assets')).map(([k,[type,data]])=>[k.slice(1),'data:'+type+';base64,'+data]));
  const script='window.previewData='+JSON.stringify({products:JSON.parse(seed),shop:JSON.parse(defaults),media})+';\n'+read('shop.js');
  const html=read('index.html').replace('<link rel="stylesheet" href="shop.css">',()=>'<style>'+read('shop.css')+'</style>').replace('<script defer src="shop.js"></script>','').replace('</body>',()=>'<script>'+script+'</script></body>').replaceAll('href="assets/logo.png"','href="'+media['assets/logo.png']+'"');
  fs.writeFileSync('../outputs/Jupiter-Novels.html',html);
}
