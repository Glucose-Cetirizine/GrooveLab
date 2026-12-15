// The study player is local to the dialog. Its clock never advances the lesson.
const lessonTrack=[3,7,8,5,4,6,3,4];
function coursePicker(){
 pause();$('modal').classList.add('coursePicker');
 const card=(c,i)=>'<button class="choice '+(course===i?'active':'')+'" data-course="'+i+'"><span><b>'+c[0]+'</b><small>'+c[1]+'</small><small>'+c[3]+' BPM · '+(idx===localSlot?'本机音乐':songs[lessonTrack[i]][0])+'</small></span>'+icon(course===i?'Check':'ChevronRight')+'</button>';
 dialog('选一节课','<h3>元素训练 <span>先跟跳，再撤掉示范</span></h3><div class="courseGrid">'+courses.slice(0,6).map(card).join('')+'</div><h3>原创成品舞 <span>4 个八拍，连起来跳</span></h3><div class="courseGrid danceGrid">'+courses.slice(6).map((c,i)=>card(c,i+6)).join('')+'</div>');
 all('[data-course]').forEach(btn=>btn.onclick=()=>{let i=+btn.dataset.course;closeModal();pickCourse(i);if(idx!==localSlot)changeTrack(lessonTrack[i])});
}
let study=null,detailRenderer=null,studyRaf=0,narrator=null,studyTicks=true;
const studyCanvas=document.createElement('canvas');studyCanvas.setAttribute('aria-label','动作局部慢放');
const crops={full:'全身',hips:'髋膝',feet:'脚步',upper:'上身'};
function stopTalk(){if(narrator){narrator.pause();narrator=null}if($('talk'))$('talk').innerHTML=icon('Volume2')+'听讲解'}
function pauseStudy(){stopTalk();cancelAnimationFrame(studyRaf);if(study){study.play=false;playIcon()}}
function stopStudy(){pauseStudy();study=null}
function playIcon(){const b=$('studyGo');if(!b||!study)return;b.innerHTML=icon(study.play?'Pause':'Play');b.setAttribute('aria-label',study.play?'暂停示范':'播放示范')}
function speakDetail(){
 if(narrator){stopTalk();return}
 const a=narrator=new Audio('data:audio/mpeg;base64,'+voiceFiles['ex-'+keyAt(study.s)]);
 $('talk').innerHTML=icon('VolumeX')+'停讲解';a.onended=()=>{if(narrator===a)stopTalk()};
 a.play().catch(()=>{if(narrator===a){stopTalk();$('talk').textContent='重新播放'}});
}
function openStudy(){
 pause();let s=loop?anchor:idxAt(pos<0?pickup:pos);if(!isDance()&&s===3)s=2;
 $('modal').classList.add('studyMode');
 const tabs=courses[course][4].slice(0,isDance()?4:3).map((n,i)=>'<button data-part="'+i+'">'+(i+1)+' · '+n+'</button>').join('');
 const zoom=Object.entries(crops).map(([k,t])=>'<button data-zoom="'+k+'">'+t+'</button>').join('');
 const frames=Array.from({length:16},(_,i)=>'<button data-frame="'+i+'" aria-label="第 '+(Math.floor(i/2)+1)+' 拍'+(i%2?'后半拍':'')+'">'+(i%2?'&amp;':i/2+1)+'</button>').join('');
 dialog('难点拆解 · '+courses[course][0],
  '<div class="partList">'+tabs+'</div><div class="studyLayout"><div class="watch">'+
  '<div class="closeup"><div id="lens"></div><div id="pins"><i></i><i></i><i></i></div><div id="countBadge"></div><div id="balance"></div><div id="moment"></div><button id="pulseSound" title="慢放拍点声" aria-label="慢放拍点声"></button></div>'+
  '<div class="lensOptions"><div>'+zoom+'</div><div><button data-side="0">正面</button><button data-side="1">斜面</button><button data-side="2">侧面</button></div></div>'+
  '<div class="frames">'+frames+'</div><div class="playTools"><button id="studyGo"></button>'+[.25,.5,1].map(r=>'<button data-rate="'+r+'">'+r+'×</button>').join('')+'<button id="hard"></button></div></div>'+
  '<div class="notes"><div class="space"><span class="eyebrow">这一段看哪里</span><button id="talk"></button></div><h3 id="lessonFocus"></h3><div class="activeNote"><b id="instant"></b><p id="beatNote"></p></div>'+
  '<h4>容易出错</h4><p id="common"></p><h4>试着这样练</h4><p id="drill"></p><p id="joinNote"></p><p id="mirrorNote">正面按镜像跟跳，左右以你为准。点数字或 &amp;，停在任意半拍。</p><button class="primary" id="trainHere">回到本段跟练</button></div></div>');
 $('lens').append(studyCanvas);
 if(!detailRenderer&&dancer){try{detailRenderer=buildDancer(studyCanvas)}catch{}}
 if(!detailRenderer)$('lens').textContent='3D 不可用，请根据下方拍数阅读分解。';
 all('[data-part]').forEach(b=>b.onclick=()=>showPhrase(+b.dataset.part));
 for(const [attr,prop] of [['zoom','crop'],['side','side'],['rate','rate']]){
  all('[data-'+attr+']').forEach(b=>b.onclick=()=>{study[prop]=prop==='crop'?b.dataset[attr]:+b.dataset[attr];paintStudy()});
 }
 all('[data-frame]').forEach(b=>b.onclick=()=>{
  study.play=false;cancelAnimationFrame(studyRaf);playIcon();study.beat=+b.dataset.frame/2;
  const start=phraseAt(study.s)[2];if(study.beat<start||study.beat>=start+2)study.hard=false;paintStudy();
 });
 bind('hard',()=>{study.hard=!study.hard;study.beat=study.hard?phraseAt(study.s)[2]:0;study.time=performance.now();paintStudy()});
 function syncPulse(){const el=$('pulseSound');el.innerHTML=icon(studyTicks?'Volume2':'VolumeX')+'拍点';el.setAttribute('aria-pressed',studyTicks);el.classList.toggle('on',studyTicks)}
 syncPulse();bind('pulseSound',()=>{studyTicks=!studyTicks;if(studyTicks){openSound();ac?.resume()}syncPulse()});
 bind('studyGo',()=>{study.play=!study.play;playIcon();cancelAnimationFrame(studyRaf);if(study.play){if(studyTicks){openSound();ac?.resume()}study.lastTick=-1;study.time=performance.now();studyRaf=requestAnimationFrame(advanceStudy)}});
 bind('talk',speakDetail);
 bind('trainHere',()=>{let section=study.s;stopStudy();closeModal();jump(section);pickup=pos;ready=true;if(dancer)setView('model');toast('按播放，听四拍预备，从本段开始。')});
 showPhrase(s);
}
function showPhrase(s){
 const [title,crop,start,,mistake,drill]=phraseAt(s);stopTalk();cancelAnimationFrame(studyRaf);
 study={s,crop,beat:start,side:['rock','row'].includes(keyAt(s))?2:keyAt(s)==='heel'?1:0,play:false,rate:study?.rate||.5,hard:false};
 $('joinNote').hidden=!isDance();$('joinNote').textContent=isDance()?(s===3?'收尾：':'接下一段：')+handover[course][s]:'';
 $('lessonFocus').textContent=title;$('common').textContent=mistake;$('drill').textContent=drill;
 $('hard').innerHTML=icon('Repeat1')+'循环 '+(start+1)+'–'+(start+2)+' 拍';
 all('[data-frame]').forEach((b,i)=>b.classList.toggle('hardPair',i>=2*start&&i<2*start+4));
 playIcon();paintStudy();$('modal').scrollTop=0;
}
function advanceStudy(t){
 if(!study?.play)return;const from=study.hard?phraseAt(study.s)[2]:0;
 study.beat=from+mod(study.beat-from+(t-study.time)*bpm/60000*study.rate,study.hard?2:8);study.time=t;
 paintStudy();studyRaf=requestAnimationFrame(advanceStudy);
}
function markChoice(attr,value){all('[data-'+attr+']').forEach(b=>{const on=b.dataset[attr]===String(value);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
const handover={
 6:['第 8 拍收手，重量先留给左脚，下一拍右脚迈开。','左脚站牢，右脚点完就打开，下一拍换右脚承重。','右膝抬起后，把右脚直接往右落，双臂同时打开。','第 7 拍落定，第 8 拍保持。再从头跳时，两手向前推。'],
 7:['第 8 拍收肘，重心留给左脚，右脚跟准备点出。','左脚跟收回，左脚接住重量，让右脚能往右迈。','最后一次收手，双脚回到肩宽，把横移换成前后摇。','第 7 拍亮出右手，第 8 拍保持。再从头跳时，胸口带手前送。']
};
// Each entry describes one frozen half-beat, not an inferred assessment of the learner.
function countCue(key,f){
 const touch=['右脚踩实','左脚往里收','左脚轻点','左脚向左打开','左脚踩实','右脚往里收','右脚轻点','右脚向右打开'];
 const cues={
  down:['膝髋一起沉','回弹，膝盖别锁直'],up:['向上弹，脚跟贴地','膝盖松下来'],
  shift:['腰移向右','继续弹','右脚支撑','从中间经过','腰移向左','继续弹','左脚支撑','从中间经过'],
  upShift:['右侧上弹','右边放低','再弹一次','下沉换边','左侧上弹','左边放低','再弹一次','下沉换边'],
  sway:['向右沉','右侧回弹','再沉一次','经过中线','向左沉','左侧回弹','再沉一次','经过中线'],
  touch,upTouch:touch,reach:['向右踩，手推出','左脚收，手往回带','左点，收手','左脚打开','向左踩，手推出','右脚收，手往回带','右点，收手','右脚打开'],
  rock:['胸口前送','回中间','胸口收回','回中间'],row:['胸口带手前送','肘往回带','收胸拉肘','松开，准备前送'],
  push:['沉，双手推','弹，手往回带','沉，肘收回','弹，准备再推'],
  knee:['右脚接住','左脚离地','左膝提起','左脚往下落','左脚接住','右脚离地','右膝提起','右脚往下落'],
  drive:['右脚接住','左脚离地','左膝配右手','左脚往下落','左脚接住','右脚离地','右膝配左手','右脚往下落'],
  heel:['右跟点，鞋尖抬起','右脚收回来','双脚落稳','准备点左跟','左跟点，鞋尖抬起','左脚收回来','双脚落稳','准备点右跟'],
  freeze:[...touch,'回中间下沉','弹回来','再沉一次','双臂准备打开','打开，停！','保持','不补拍','保持到最后'],
  hit:['胸口带手前送','肘往回带','收胸拉肘','松开','胸口前送','肘往回带','收胸拉肘','准备短推','短推一次','手收回来','再推一次','手收回来','右手斜上打开','不补拍','保持','保持到最后']
 };
 const row=cues[key];return row[f%row.length];
}
function paintStudy(){
 if(!study||!$('modal').open)return;
 const {s,crop,beat,side,hard,rate}=study, f=Math.floor(beat*2), num=Math.floor(beat)+1, phrase=phraseAt(s),key=keyAt(s);
 if(study.play&&study.lastTick!==f){
  study.lastTick=f;
  if(studyTicks&&ac&&master&&beat-f*.5<.18){
   const accent=f%2===0;
   voice(clock()+.002,'sine',accent?(f===0?1510:1180):740,accent?940:580,.064,(accent?.22:.078)*(narrator?.48:1),master);
  }
 }
 const pose={...phrasePose(beat,s),yaw:views[side][1],crop};
 const body=detailRenderer?.(pose),support=body?.supporting||0;
 let points=[];
 if(body){
  const focusHands=['push','drive','reach','hit','row','freeze'].includes(key);
  if(crop==='feet'||crop==='full'&&key!=='freeze'&&key!=='hit')points=body.feet.map((pt,i)=>[pt,support!==0&&support!==i*2-1]);
  if(crop==='hips'||crop==='full')points.push([body.hips]);
  if(crop==='upper')points.push([body.upper]);
  if(focusHands&&(crop==='upper'||crop==='full'&&['freeze','hit'].includes(key)))points.push(...body.hand.map(pt=>[pt,true]));
 }
 all('#pins i').forEach((pin,i)=>{let item=points[i];pin.hidden=!item;if(item){const [[x,y],light]=item;pin.style.transform='translate('+x+'px,'+y+'px)';pin.classList.toggle('light',!!light)}});
 const status=[f,hard,rate,s,crop,side,support].join(':');if(status===study.status)return;study.status=status;
 markChoice('part',s);markChoice('frame',f);markChoice('side',side);markChoice('zoom',crop);markChoice('rate',rate);
 toggleClass('hard','on',hard);$('hard').setAttribute('aria-pressed',hard);
 const hold=(key==='freeze'||key==='hit')&&beat>=6;
 const weight=support===0?'双脚支撑':support>0?'重心偏右':'重心偏左';
 $('countBadge').textContent=num+(f%2?' &':'');$('balance').textContent=hold?'定住，不补拍':weight;
 $('moment').textContent=countCue(key,f);
 $('instant').textContent='第 '+num+' 拍'+(f%2?'后半拍':'')+'　·　'+(hold?'保持造型':(key.startsWith('up')?!(f%2):f%2)?'回弹':'下沉');
 $('beatNote').textContent=phrase[3][Math.floor(beat/2)];
}
