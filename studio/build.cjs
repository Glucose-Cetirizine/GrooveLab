// Both builds use the same player. Only the offline file embeds MP3s.
const fs=require('node:fs'),path=require('node:path');
const file=name=>path.join(__dirname,name);
const read=name=>fs.readFileSync(file(name),'utf8');
const dist=file('../dist'),web=process.argv.includes('--web');
const voices=fs.readdirSync(file('audio/voice')).filter(f=>f.endsWith('.mp3')).sort();
const tracks=JSON.parse(read('tracks.json'));
const scripts=['sound','library','lessons','foundations','scores','ui','directory','study','welcome','events','feedback','motion'].map(s=>read(s+'.js')).join('\n');
const fonts=read('assets/fonts.css');
const engine='!'+read('assets/three.min.js');
const renderer=[read('joints.js'),read('model.js'),web?read('quick.js'):'const createDancer=buildDancer;'].join('\n');
// Keep the brand typeface in the first response; use system text fonts on the web.
const display=web?fonts.split('\n')[0].replace(/base64,[^)]+/,'base64,'+fs.readFileSync(file('assets/display.woff2')).toString('base64')):fonts;
const includes={STARTUP:read('startup.js'),TYPE:display,STYLE:['main','extra','studio','directory','feedback','welcome','motion'].map(n=>read(n+'.css')).join('\n'),ICONS:read('assets/icons.js'),MODEL:renderer,SOUND:''};
function render(pack){
 const music=tracks.map(({id,title,style,bpm,counts,note,color})=>[title,style,bpm,null,null,counts,note,color,id,pack(id)]);
 const voice=Object.fromEntries(voices.map(f=>[f.slice(0,-4),pack('voice/'+f.slice(0,-4))]));
 const js=`const voiceFiles=${JSON.stringify(voice)};\nconst recordings=${JSON.stringify(music)};\n${scripts}\n${web?'enhanceWeb();':''}`;
 return read('page.html').replace('<!--ENGINE-->',()=>web?'':'<script>'+engine+'</script>').replace(/\/\*([A-Z]+)\*\//g,(_,key)=>key==='JS'?js:includes[key]).replace('</body>',()=>read('assets/licenses.txt')+'</body>');
}
if(web){
 fs.mkdirSync(path.join(dist,'audio/voice'),{recursive:true});
 const html=render(name=>{
  const rel='audio/'+name+'.mp3';
  fs.copyFileSync(file(rel),path.join(dist,rel));
  return './'+rel;
 });
 fs.writeFileSync(path.join(dist,'index.html'),html);
 fs.writeFileSync(path.join(dist,'engine.js'),engine);
 fs.copyFileSync(file('sw.js'),path.join(dist,'sw.js'));
 fs.writeFileSync(path.join(dist,'.nojekyll'),'');
 fs.copyFileSync(file('audio/credits.md'),path.join(dist,'audio/credits.md'));
}else{
 const html=render(name=>'data:audio/mpeg;base64,'+fs.readFileSync(file('audio/'+name+'.mp3')).toString('base64'));
 fs.writeFileSync(file('../docs/prototype/GrooveLab.html'),html);
}
