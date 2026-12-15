// Build the standalone file with Node.js. No remote dependencies are loaded by the player.
const fs = require('node:fs'), path=require('node:path');
const file = name=>path.join(__dirname,name);
const read = name=>fs.readFileSync(file(name),'utf8');
const pack = name=>fs.readFileSync(file('audio/'+name+'.mp3')).toString('base64');
const music=JSON.parse(read('tracks.json')).map(({id,title,style,bpm,counts,note,color})=>[title,style,bpm,null,null,counts,note,color,id,pack(id)]);
const js = ['const voiceFiles='+JSON.stringify(Object.fromEntries(fs.readdirSync(file('audio/voice')).filter(x=>x.endsWith('.mp3')).map(f=>[f.slice(0,-4),pack('voice/'+f.slice(0,-4))])))+';','const recordings='+JSON.stringify(music)+';',read('sound.js'),read('library.js'),read('lessons.js'),read('foundations.js'),read('scores.js'),read('ui.js'),read('directory.js'),read('study.js'),read('events.js')].join('\n');
const includes={TYPE:read('assets/fonts.css'),STYLE:['main','extra','studio','directory'].map(n=>read(n+'.css')).join('\n'),ICONS:read('assets/icons.js'),THREE:read('assets/three.min.js'),MODEL:read('model.js'),SOUND:'',JS:js};
const html=read('page.html').replace(/\/\*([A-Z]+)\*\//g,(_,key)=>includes[key]).replace('</body>',()=>read('assets/licenses.txt')+'</body>');
fs.writeFileSync(file('../docs/prototype/GrooveLab.html'),html);
