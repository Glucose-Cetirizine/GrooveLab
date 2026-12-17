// Keep long decoded tracks out of the DOM and bound memory on phones.
const decoded=new Map();let recordSource=null,audition=null,previewKey=0;
const localSlot=songs.length;
// While fetching a full recording, use the local kit on the very same beat clock.
let drumBridge=false,recordJoin=0;
function decode(key,encoded){
 if(decoded.has(key))return decoded.get(key);
 if(typeof key==='number'){
  let keys=Array.from(decoded.keys()).filter(k=>typeof k==='number'&&k!==localSlot);
  if(keys.length>=2)decoded.delete(keys[0]);
 }
 const promise=readAudio(encoded).then(bytes=>ac.decodeAudioData(bytes));
 decoded.set(key,promise);
 promise.catch(()=>{if(decoded.get(key)===promise)decoded.delete(key)});
 return promise;
}
async function readAudio(source){
 if(source.startsWith('data:'))return Uint8Array.from(atob(source.slice(source.indexOf(',')+1)),c=>c.charCodeAt(0)).buffer;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),source.startsWith('./audio/voice/')?12000:45000);
 try{
  const response=await fetch(source,{signal:controller.signal});
  if(!response.ok)throw Error('Audio HTTP '+response.status);
  return await response.arrayBuffer();
 }finally{clearTimeout(timer)}
}
function startRecord(n,target){
 const rec=songs[n];decode(n,rec[9]).then(buffer=>{
  if(target!==bus||!run||n!==idx)return;
  const src=ac.createBufferSource();src.buffer=buffer;src.playbackRate.value=bpm/rec[2];
  const first=rec[10]||0,step=60/rec[2];src.loop=true;src.loopStart=first;src.loopEnd=Math.min(buffer.duration,first+rec[5]*step);
  let zero=base<0?t0-base*beatLen():t0;let when=Math.max(zero,clock()+.004);
  let pos=(base<0?pickup:base)+(when-zero)/beatLen();
  if(drumBridge){
   // Leave the scheduler's lookahead clear and bring the song in on count one.
   recordJoin=Math.ceil((pos+.30)/8)*8;
   when+=(recordJoin-pos)*beatLen();pos=recordJoin;
  }
  const trim=ac.createGain();trim.gain.value=n===localSlot?.66:1.04;src.connect(trim).connect(target);
  src.start(when,first+mod(pos,rec[5])*step);recordSource=src;
 }).catch(()=>{if(target===bus){changeTrack(0);toast('录音暂时无法播放，已切换到可编辑鼓组')}});
}
function stopPreview(){previewKey++;if(audition){audition.stop();audition=null}all('[data-preview]').forEach(b=>{b.innerHTML=icon('Play');b.classList.remove('on')})}
async function auditionSong(n,btn){
 const stop=btn.classList.contains('on');stopPreview();if(stop)return;
 const key=previewKey;openSound();if(!ac)return;ac.resume();btn.classList.add('on');btn.innerHTML=icon('Pause');
 try{const t=songs[n],buffer=await decode(n,t[9]);if(key!==previewKey||!$('modal').open)return;
  const src=ac.createBufferSource();src.buffer=buffer;src.connect(master);src.onended=()=>{if(key===previewKey)stopPreview()};src.start(0,t[10]||0,12);audition=src;
 }catch{if(key===previewKey){stopPreview();btn.textContent='重试'}}
}
function escapeText(s){let x=document.createElement('span');x.textContent=s;return x.innerHTML}
function library(live=run){
 pause();const lab=tab==='music';$('modal').classList.add('library');
 const ids=lab?[0,1,2]:[...songs.map((_,i)=>i).slice(3),0,1,2];
 const row=n=>{const t=songs[n];return '<div class="recordRow '+(n===idx?'currentSong':'')+'" style="--album:'+(t[7]||colors[n])+'">'+(n>=3?'<button class="listen" data-preview="'+n+'" title="试听 12 秒" aria-label="试听 '+escapeText(t[0]).replaceAll('"','&quot;')+'">'+icon('Play')+'</button>':'<div class="listen">'+icon('AudioLines')+'</div>')+'<button data-song="'+n+'"><span><b>'+escapeText(t[0])+'</b><small>'+t[1]+' · '+t[2]+' BPM</small></span><span class="recordNote">'+(t[6]||'可独听、静音和编辑节奏')+'</span>'+(idx===n?icon('Check'):icon('ChevronRight'))+'</button></div>'};
 dialog(lab?'可编辑鼓组':'跟练曲库','<div class="shelfHead"><label><input id="nativeSpeed" type="checkbox">用曲目原速</label><span>默认保持 '+bpm+' BPM</span>'+(!lab?'<button class="borderbtn" id="own">'+icon('FolderOpen')+'本地音乐</button>':'')+'</div>'+(!lab?'<p class="libNote">左边试听 12 秒，点歌名选用。录音变速会改变音高。</p>':'')+'<div class="albumList">'+ids.map(n=>(n===3?'<h3>录音选段　/　'+recordings.length+' 首</h3>':n===localSlot?'<h3>本次导入</h3>':n===0&&!lab?'<h3>可编辑鼓组　/　3 组</h3>':'')+row(n)).join('')+'</div>'+(!lab?'<p class="credits">录音：Kevin MacLeod（<a target="_blank" rel="noopener" href="https://incompetech.com/music/royalty-free/music.html">incompetech.com</a>） · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · 已截取、调音量并循环。<button id="sourceList">原曲与署名</button></p>':''));
 all('[data-song]').forEach(b=>b.onclick=()=>{stopPreview();let n=+b.dataset.song;changeTrack(n);if($('nativeSpeed').checked)setBpm(songs[n][2]);closeModal();if(live)toggle()});
 all('[data-preview]').forEach(b=>b.onclick=()=>auditionSong(+b.dataset.preview,b));
 if(!lab){bind('own',()=>{stopPreview();localMusic(live)});bind('sourceList',()=>{stopPreview();dialog('原曲与署名','<p>以下九首曲目的作者均为 Kevin MacLeod（incompetech.com）。根据 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> 使用。跟练版截取片段、调整音量并转码，播放时可变速与循环。</p>'+recordings.map(t=>'<a class="sourceRow" rel="noopener" target="_blank" href="https://incompetech.com/music/royalty-free/index.html?isrc='+t[8]+'">'+t[0]+' · '+t[8]+icon('ExternalLink')+'</a>').join('')+'<button class="primary" id="backMusic">返回曲库</button>');bind('backMusic',()=>library(live))})}
}
let localURL='',loadGeneration=0;
function cleanLocal(){loadGeneration++;if($('sample'))$('sample').pause();if(localURL)URL.revokeObjectURL(localURL);localURL=''}
function localMusic(live){
 dialog('用自己的音乐','<p>选择本机音频，不上传。适合节奏稳定的 4/4 拍歌曲。先试听，找到鼓点清楚的一段。</p><input id="myFile" type="file" accept="audio/*"><audio id="sample" controls></audio><div class="alignForm"><label>歌曲速度（BPM）<input type="number" id="myTempo" min="50" max="135" value="'+bpm+'"></label><button class="borderbtn" id="tap">跟着音乐点 4 下</button><label>第一拍（秒）<input id="myOffset" min="0" type="number" step="0.01" value="0"></label><button class="borderbtn" id="mark">用当前播放位置</button></div><p id="fileStatus">从设好的第一拍开始，按整组八拍循环。仅本次打开有效。</p><button id="applyFile" class="primary" disabled>使用这首歌</button>');
 const a=$('sample'),msg=$('fileStatus');let result=null,taps=[];
 $('myFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;cleanLocal();let version=loadGeneration;result=null;$('applyFile').disabled=true;if(f.size>35000000){msg.textContent='请选择 35 MB 以内的音频。';return}
  openSound();localURL=URL.createObjectURL(f);a.src=localURL;$('myOffset').value=0;taps=[];msg.textContent='正在准备音频…';
  try{let buf=await ac.decodeAudioData(await f.arrayBuffer());if(version!==loadGeneration)return;result={buf,name:f.name};msg.textContent='试听后设置速度和第一拍。速度不确定时，跟着鼓点点四下。';$('applyFile').disabled=false}catch{msg.textContent='浏览器无法解码这首歌，请换用 MP3 或 WAV。'}
 };
 bind('mark',()=>$('myOffset').value=a.currentTime.toFixed(2));bind('tap',()=>{const t=performance.now();if(t-taps.at(-1)>1600)taps=[];taps.push(t);if(taps.length>8)taps.shift();$('tap').textContent='已点 '+taps.length+' 下 · 继续';if(taps.length>=4)$('myTempo').value=clamp(Math.round(60000*(taps.length-1)/(t-taps[0])),50,135)});
 bind('applyFile',()=>{if(!result)return;let speed=Math.round(+$('myTempo').value),off=+$('myOffset').value;if(!Number.isFinite(speed+off)||speed<50||speed>135||off<0){msg.textContent='请填写 50–135 BPM，起点不能是负数。';return}let count=Math.floor((result.buf.duration-off)*speed/480)*8;if(count<8){msg.textContent='起点后不够八拍，请往前移。';return}
 songs[localSlot]=[result.name.replace(/\.[^.]+$/,''),'本机音乐',speed,null,null,count,'只保留在本次页面中。','#d8ffaa','local',null,off];decoded.set(localSlot,Promise.resolve(result.buf));changeTrack(localSlot);setBpm(speed);cleanLocal();closeModal();if(live)toggle()});
}
