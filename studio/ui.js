
'use strict';
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),two=x=>String(x).padStart(2,'0');
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[n]+'</svg>';
const bind=(id,f)=>$(id).addEventListener('click',f),toggleClass=(id,c,v)=>$(id).classList.toggle(c,v);
all('[data-i]').forEach(n=>n.outerHTML=icon(n.dataset.i));
const courses=[
 ['Down Bounce','加上脚步，律动不断','BOUNCE',84,['原地弹动','左右移重心','加入脚步','撤掉示范'],['每拍轻轻往下坐一点，拍子之间弹回来。别蹲太深，肩膀松下来。','继续弹，重心慢慢从左脚换到右脚。换边时别突然站直。','一拍迈一小步，下一拍另一只脚轻点。先把步幅缩小，保留起伏。','保持刚才的脚步。只听伴奏，试试能不能自己跳完这一段。']],
 ['Up Bounce','让回弹落在正拍上','BOUNCE',78,['找到上拍','换边回弹','小步跟进','撤掉示范'],['数字拍向上弹，半拍之间沉下来。幅度小一点，不用跳离地面。','上弹的时机不变，左右换重心。头和肩自然跟着走。','试着一边向侧面迈步，一边让上弹落在拍上。脚步小一点。','不看提示。心里继续数拍，听听自己能不能保持向上的重音。']],
 ['Side Groove','换重心时，保持起伏','GROOVE',90,['原地找拍','左右摆动','两侧点步','撤掉示范'],['先做轻轻的起伏。双脚踩稳，不用刻意把动作做大。','重心移向一侧再回来。上身跟着重心走，保持下沉和回弹。','重心放到支撑脚上，另一只脚轻点。先慢慢换边，别急着跨大步。','保持左右摆动，离开示范自己来。一乱就把步子收小。']]
];
courses.push(...additions);
courses.forEach((c,i)=>{if(!c[5])c[5]=routines[i].map((k,s)=>s===3&&!isDance(i)?'保持刚才的动作，跟着鼓点再来一轮。乱了就把手臂动作先拿掉。':phrases[k][5])});
const views=[['正面',0],['斜前方',-.48],['侧面',-Math.PI/2],['背面',Math.PI]],amps=[['小幅',.52],['标准',1],['大幅',1.24]];
let course=0,yaw=-.48,amp=1,view='model',dancer,anchor=0,raf=0,prevStep=-1,prevMark='',camGrab=null,activeURL=null,from=null,to=null,tipTimer=0,lastLevel=.7,inClass=false,log=[];
try{log=JSON.parse(localStorage.getItem('groove.review.v1')||'[]');if(!Array.isArray(log))log=[]}catch{}
const wrapPos=p=>anchor*nbeats()+mod(p-anchor*nbeats(),nbeats());
function toast(v){$('toast').textContent=v;$('toast').hidden=false;clearTimeout(tipTimer);tipTimer=setTimeout(()=>$('toast').hidden=true,2600)}
function dialog(title,html){$('modalTitle').textContent=title;$('content').innerHTML=html;if(!$('modal').open)$('modal').showModal()}
function closeModal(){$('modal').close()}
bind('x',closeModal);$('modal').addEventListener('click',e=>{if(e.target===$('modal')){let r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}});
function options(title,list,sel,f,lead=''){dialog(title,lead+list.map(([n,m],i)=>'<button class="choice '+(sel===i?'active':'')+'" data-choiceid="'+i+'"><span><b>'+n+'</b>'+(m?'<small>'+m+'</small>':'')+'</span>'+icon(i===sel?'Check':'ChevronRight')+'</button>').join(''));all('[data-choiceid]').forEach((el,i)=>el.onclick=()=>{closeModal();f(i)})}
function updateButtons(){let b=$('go');b.innerHTML=icon(run?'Pause':'Play');b.setAttribute('aria-label',run?'暂停':tab==='music'?'播放伴奏':'开始跟练');b.title=run?'暂停':'开始播放';b.classList.toggle('playing',run);toggleClass('repeat','on',loop);toggleClass('clicker','on',metro);$('guide').innerHTML=icon(guide?'Eye':'EyeOff')+'<span>数拍</span>';$('repeat').setAttribute('aria-pressed',loop);$('guide').setAttribute('aria-pressed',guide);$('clicker').setAttribute('aria-pressed',metro);$('repeat').hidden=tab==='music';$('trackName').textContent=songs[idx][0];$('style').textContent=drumBridge?'鼓点伴奏中':songs[idx][1];$('musicBtn').textContent=tab==='music'?'换鼓组':'换音乐';$('track').title=songs[idx][0]+' · '+$('musicBtn').textContent;$('track').style.setProperty('--album',songs[idx][7]||colors[idx]);$('prev').title=tab==='music'?'上一首':'上一段';$('prev').setAttribute('aria-label',$('prev').title);$('next').title=tab==='music'?'下一首':'下一段';$('next').setAttribute('aria-label',$('next').title);$('gap').classList.toggle('on',gap);$('bpm').textContent=bpm;prevMark=''}
function updateSteps(){let c=courses[course];$('kind').textContent=families[catalog[course][0]][0];$('sequenceTitle').textContent=isDance()?'连跳 · 4 × 8 拍':'跟练步骤';$('title').textContent=c[0];$('title').classList.toggle('longName',c[0].length>12);$('sub').textContent=c[1];$('word').textContent=c[2];$('duration').textContent='共 4 段 · '+Math.round((4*nbeats()+4)*60/bpm)+' 秒';$('steps').innerHTML=c[4].map((s,j)=>'<button class="step" data-step="'+j+'"><em>'+two(j+1)+'</em><strong>'+s+'</strong><span>'+rounds+' × 8 拍</span><div></div></button>').join('');all('.step').forEach((n,i)=>n.onclick=()=>jump(i));prevStep=-1;prevMark=''}
function jump(i){i=mod(i,4);pickup=0;anchor=i;complete=false;ready=!run;pos=i*nbeats();if(run)align(pos,.04);else pickup=pos;prevMark='';draw()}
function pickCourse(i,groups){
 pause();course=i;pos=anchor=pickup=0;loop=false;complete=false;ready=true;guide=true;
 rounds=isDance()?1:(groups||4);setBpm(courses[i][3]);camera(exercises[keyAt(1)]?.angle??(i===4?2:i===0?1:0));
 if(dancer)setView('model');updateButtons();draw();
}
function setView(n){if(n==='human'){human();return} if(!dancer&&n==='model'){toast('此设备无法打开 3D，改用律动轨迹');n='wave'}view=n;all('[data-view]').forEach(b=>b.classList.toggle('on',b.dataset.view===view));$('stage').classList.toggle('wave',view==='wave');prevMark='';draw()}
const refs=[['BV15x411Z7A4',40,'正拍下沉怎么做','Bobylien舞蹈教室 · 00:40'],['BV1dx411o7GS',1,'正拍上弹怎么做','Bobylien舞蹈教室 · 00:01'],['BV1qPkkYbEzq',0,'弹动与移动分解','KILIN蓝精灵'],['BV1ecSxBHEsY',0,'Bounce 加简单脚步','Zingogogo · 从 0 开始学 HipHop 02'],['BV15x411Z7A4',539,'下沉时的常见问题','Bobylien舞蹈教室 · 08:59'],['BV1dx411o7GS',335,'上弹时的常见问题','Bobylien舞蹈教室 · 05:35'],['BV1A9UVBeEn1',0,'入门弹动练习','Zingogogo · 从 0 开始学 HipHop 01']];
let stopReference=()=>{};
function watchReference(frame,link){
 stopReference();
 let ready=false;
 const fallback=()=>{
  if(!frame.isConnected||!$('modal').open)return;
  link.classList.add('videoFallback');
  link.setAttribute('aria-label','去 B 站看原视频');
  link.textContent='去 B 站看 ↗';
 };
 const timer=setTimeout(()=>{if(!ready)fallback()},8000);
 frame.onload=()=>{ready=true;clearTimeout(timer)};
 frame.onerror=fallback;
 window.addEventListener('offline',fallback);
 stopReference=()=>{
  clearTimeout(timer);frame.onload=frame.onerror=null;
  window.removeEventListener('offline',fallback);
  link.classList.remove('videoFallback');link.innerHTML=icon('ExternalLink');
  link.setAttribute('aria-label','打开原视频');stopReference=()=>{};
 };
 if(!navigator.onLine)fallback();
}
function human(){pause();let step=loop?anchor:idxAt(pos<0?pickup:pos);let picks=(course===0?[[0,4,6],[2,0,3],[3,2,4],[3,6,0]]:course===1?[[1,5,2],[2,1,5],[2,1,3],[1,5,2]]:[[2,6,0],[2,3,6],[3,2,0],[2,3,6]])[step];let v=picks.map(k=>refs[k]);dialog('真人参考 · B站 · '+courses[course][4][step],'<div id="teacherPlayer" hidden></div>'+v.map(([id,t,name,by],i)=>'<div class="reference"><button class="choice" data-ref="'+i+'"><span><b>'+name+'</b><small>'+by+'</small></span>'+icon('Play')+'</button><a title="打开 B 站原视频" class="icon" href="https://www.bilibili.com/video/'+id+'/?t='+t+'" target="_blank" rel="noopener noreferrer" aria-label="打开原视频">'+icon('ExternalLink')+'</a></div>').join('')+'<button class="primary" id="comeBack">回到跟练</button>');bind('comeBack',closeModal);all('[data-ref]').forEach((b,i)=>b.onclick=()=>{let [id,t]=v[i];$('teacherPlayer').hidden=false;$('modal').classList.add('watching');$('teacherPlayer').innerHTML='<iframe title="真人教学" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="no-referrer" src="https://player.bilibili.com/player.html?bvid='+id+'&t='+t+'&autoplay=1&danmaku=0"></iframe>';watchReference($('teacherPlayer').firstElementChild,b.nextElementSibling);all('[data-ref]').forEach(a=>a.classList.toggle('active',a===b));$('modal').scrollTop=0})}
$('modal').addEventListener('close',()=>{stopReference();if($('teacherPlayer'))$('teacherPlayer').replaceChildren();$('modal').classList.remove('watching')});
function motion(b,s){
 const pose=phrasePose(b,s), tail=mod(b,nbeats())-nbeats()+.5;
 if(!loop&&s<3&&tail>0){
  const next=phrasePose(0,s+1),weight=Math.sin(tail*Math.PI)**2;
  for(const k of new Set([...Object.keys(pose),...Object.keys(next)])){
   if(['side','yaw','finish','asymmetric','signal','still'].includes(k))continue;
   pose[k]=(pose[k]||0)+((next[k]||0)-(pose[k]||0))*weight;
  }
  if(next.heel>0&&pose.knee===0)pose.side=next.side;
 }
 return pose;
}
function wave(b){let c=$('curve'),ctx=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight,r=Math.min(devicePixelRatio||1,2);if(!w||!h)return;if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,w,h);let cw=w/(w<530?3.5:5),cx=w*.46,y=t=>{const p=phrasePose(t,idxAt(b));return h*(.475+((p.signal??p.dip)-.52)*.38)};ctx.font='600 14px Barlow,Microsoft YaHei';ctx.textAlign='center';for(let i=Math.floor(b)-3;i<b+4;i++){let x=cx+(i-b)*cw;ctx.strokeStyle='#ffffff22';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,h*.23);ctx.lineTo(x,h*.735);ctx.stroke();ctx.fillStyle='#e5e6ec';ctx.fillText(mod(i,8)+1,x,h*.79);ctx.fillStyle='#ffffff88';ctx.fillText('&',x+cw/2,h*.79)}ctx.beginPath();for(let x=0;x<w;x+=2){ctx.lineTo(x,y(b+(x-cx)/cw))}let grad=ctx.createLinearGradient(0,0,w,0);grad.addColorStop(0,'#c0ff4377');grad.addColorStop(.46,'#c0ff43');grad.addColorStop(.461,'#c9d2e699');grad.addColorStop(1,'#c9d2e645');ctx.strokeStyle=grad;ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#c0ff43';ctx.shadowBlur=27;ctx.shadowColor=ctx.fillStyle;ctx.beginPath();ctx.arc(cx,y(b),12,0,2*Math.PI);ctx.fill();ctx.shadowBlur=0;ctx.fillText(course===1?'正拍上弹':exercises[keyAt(idxAt(b))]?(phrasePose(b,idxAt(b)).signal!=null?'局部动作轨迹':'身体起伏'):'正拍下沉',cx,h*.26-12)}
function draw(){if($('welcome').open||tab!=='train'&&tab!=='music')return;let lab=tab==='music',raw=locationNow(),count=raw<-.001&&raw>=-4.5,preCount=raw<0;
 if(run&&!lab&&onboarding.finishEight(raw))return;
 if(run&&!lab&&!loop&&raw>=4*nbeats()){endSession();return}
 let b=raw<0?pickup:raw;if(loop&&!lab)b=wrapPos(b);let s=idxAt(b),k=Math.floor(b)%8,r=Math.floor(b/8)%rounds,free=!lab&&!isDance()&&s===3,quiet=lab&&gap&&Math.floor(b/8)%3===2,masked=free||quiet||!guide;
 if(!lab){let showModel=view==='model'&&!free;$('avatar').hidden=!showModel;$('curve').hidden=showModel||free;$('hud').hidden=!showModel;$('amp').hidden=free;$('hint').hidden=run||free||!showModel;$('veil').hidden=!free;toggleClass('stage','veiled',free);$('pre').hidden=!preCount;if(preCount)$('pre').textContent=Math.ceil(Math.min(4,-raw));let p=motion(b,s);if(!free){if(showModel&&dancer)dancer(p);else wave(b)}$('pulse').style.opacity=free?'0':(.25+.71*p.dip).toFixed(2);
 if(prevStep!==s){prevStep=s;all('.step').forEach((n,i)=>{n.classList.toggle('on',s===i);n.setAttribute('aria-current',s===i?'step':'false');n.querySelector('em').innerHTML=i===s?icon('AudioLines'):two(i+1);n.querySelector('div').style.width='0%'});$('advice').textContent=courses[course][5][s];$('bigCue').textContent=courses[course][4][s]}
 let bar=$('steps').children[s].lastElementChild;bar.style.width=(b%nbeats())*100/nbeats()+'%';$('miniCue').textContent=free||preCount?'':inClass?(guide?k+1:''):courses[course][4][s];}
 let key=[lab,s,k,r,masked,preCount,quiet,Math.floor(2*b)%16].join(':');if(prevMark!==key){prevMark=key;$('round').textContent=masked?'—':lab?'∞':two(isDance()?s+1:r+1);$('total').textContent=masked?'':lab?' 循环':isDance()?' / 04 段':' / '+two(rounds)+' 组';toggleClass('beats','free',masked||preCount);Array.from($('beats').children).forEach((n,i)=>n.className=i===k?'on':i<k?'past':'');if(lab){let a=Math.floor(b*2)%16;all('.cell.current').forEach(n=>n.classList.remove('current'));if(!masked)all('[data-col="'+a+'"]').forEach(n=>n.classList.add('current'));$('mixhint').textContent=quiet?'先别停，自己再数八拍。':gap?'听两组八拍，下一组鼓声会消失。':'S 独听一轨。开启「消失的八拍」后，每两组有声练习接一组静音。'}}}
function frame(){cancelAnimationFrame(raf);draw();if(run)raf=requestAnimationFrame(frame)}
function endSession(){run=false;clearInterval(tickID);clearBus();pos=pickup=0;anchor=0;ready=true;complete=true;updateButtons();draw();if(inClass)classMode(false);let entry={course,idx,bpm,at:Date.now(),result:-1,rounds};log.unshift(entry);log=log.slice(0,80);persist();options('这一轮，哪里最难？',isDance()?[['换段跟不上','先从第二段开始，把速度降 8 BPM。'],['结尾没停住','回到最后八拍，看清第 7 拍的定格。'],['这轮跟得上','换一首音乐，再连跳 32 拍。']]:[['动作接不上','从第二段「'+courses[course][4][1]+'」开始，先拿掉附加动作。'],['不看示范就会乱','同样的速度，再试一次独立段。'],['这轮跟得上','换一段伴奏，看看能不能继续保持。']],-1,i=>{entry.result=i;persist();if(i===2){changeTrack((idx+1)%localSlot);pickCourse(course,entry.rounds);setBpm(entry.bpm)}else {if(isDance()&&i===0)setBpm(entry.bpm-8);jump(i===0?1:3)}toast('已记录感受，按播放开始下一轮')},'<p>已走完这次练习。根据自己的感受选一项，安排下一轮。</p>')}
