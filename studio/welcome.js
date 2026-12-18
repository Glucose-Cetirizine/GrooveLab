// The welcome screen borrows the live renderer. No second WebGL context or audio clock.
const onboarding=(()=>{
 const screen=$('welcome'),tour=$('tour'),store='groove.welcome.v1';
 const needs={
  beat:['能听见鼓点，身体却跟不上','first','go'],steps:['一迈步，律动就断了','steps','detail'],
  solo:['跟着会跳，自己跳就乱','first','solo'],song:['换一首歌就跟不上','party','track'],
  look:['看不清动作的细节','first','detail'],film:['拍了视频，不知道怎么看','first','review']
 };
 const roles={
  beginner:['零基础爱好者','从下沉和回弹开始','first','stage go detail selectLesson'],
  dancer:['有基础的舞者','拆动作，换音乐练','party','go detail track selectLesson solo'],
  exam:['艺考生','控速、独立练习和复盘','time','go speed detail selectLesson solo review'],
  teacher:['舞蹈老师','分段讲解与课堂示范','steps','teach detail speed selectLesson go'],
  free:['自由练习','自己挑动作和伴奏','','selectLesson track go']
 };
 let role='beginner',selected=[],seen=false;
 try{
  const saved=JSON.parse(localStorage.getItem(store));
  if(saved){seen=true;if(Object.hasOwn(roles,saved.role))role=saved.role;
   if(Array.isArray(saved.selected))selected=[...new Set(saved.selected.filter(k=>typeof k==='string'&&Object.hasOwn(needs,k)))]}
 }catch{}
 function remember(){
  seen=true;try{localStorage.setItem(store,JSON.stringify({role,selected}))}catch{}
 }
 let page=0,moving=false,animation=0,lastFrame=0;
 function preview(t=0){
  if(!screen.open||page!==0||!dancer)return;
  if(!t||t-lastFrame>=40){
   if(t)lastFrame=t;
   const pose=scorePose({id:'reebok',extra:true},lastFrame/750+.35);
   pose.yaw=-.36;pose.crop='full';dancer(pose);
  }
  if(moving)animation=requestAnimationFrame(preview);
 }
 function motionMode(play){
  moving=play;cancelAnimationFrame(animation);
  $('motionSwitch').innerHTML=icon(play?'Pause':'Play');
  $('motionSwitch').setAttribute('aria-label',play?'暂停舞者':'播放舞者');
  preview();
 }
 bind('motionSwitch',()=>motionMode(!moving));
 function introPage(n){
  page=n;screen.dataset.page=n;
  $('introText').hidden=$('introArt').hidden=n!==0;
  $('entryChoices').hidden=n===0;$('welcomeBack').hidden=n===0;
  $('skipWelcome').innerHTML=(seen?'返回训练馆':'跳过，直接练习')+icon('ChevronRight');
  $('welcomeLabel').textContent=['OUILLON WORKS　/　我们的理念','可多选　/　按第一项选择推荐路线','练习方式　/　以后可以再选'][n];
  $('welcomeTitle').innerHTML=['<span>好好生活，</span><br>是一种值得学习的能力。','练舞时，哪里最让你犯难？','今天，想怎么练？'][n];
  $('welcomeNext').innerHTML=['开启我的律动之旅','下一步，选练习方式','开始使用引导'][n]+icon('ChevronRight');
  $('welcomeProgress').innerHTML=two(n+1)+'<span>'+[0,1,2].map(i=>'<i class="'+(i<=n?'lit':'')+'"></i>').join('')+'</span>03';
  const choices=$('entryChoices');choices.replaceChildren();
  if(!n){
   $('motionSwitch').hidden=!dancer;
   if(dancer){$('introStage').append($('avatar'));$('avatar').hidden=false;motionMode(!matchMedia('(prefers-reduced-motion: reduce)').matches)}
  }else{
   cancelAnimationFrame(animation);
   const multi=n===1;
   for(const [key,[name,desc]] of Object.entries(multi?needs:roles)){
    const btn=document.createElement('button');btn.dataset[multi?'need':'role']=key;
    btn.innerHTML='<span>'+name+(multi?'':'<small>'+desc+'</small>')+'</span><i>'+icon('Check')+'</i>';
    btn.setAttribute('aria-pressed',multi?selected.includes(key):role===key);
    btn.onclick=()=>{
     if(multi){selected=selected.includes(key)?selected.filter(k=>k!==key):[...selected,key]}
     else{role=key;for(const b of choices.children)b.setAttribute('aria-pressed',false)}
     btn.setAttribute('aria-pressed',!multi||selected.includes(key));
    };
    choices.append(btn);
   }
  }
  screen.scrollTop=0;$('welcomeTitle').focus({preventScroll:true});
 }
 function show(n){
  const open=()=>{
   if($('modal').open)closeModal();
   screen.showModal();introPage(n);
  };
  // First launch already has the startup cover. Only a replay needs a transition.
  if($('modal').open)handoff(open,'back');else open();
 }
 function dismiss(){
  cancelAnimationFrame(animation);
  if($('introStage').contains($('avatar')))$('stage').insertBefore($('avatar'),$('curve'));
  screen.close();draw();
 }
 function skip(){if(switching||!screen.open)return;remember();dismiss()}
 screen.oncancel=e=>{e.preventDefault();skip()};bind('skipWelcome',skip);
 let switching=false;
 // A dialog lives in the top layer. Capture both the dialog and the practice
 // surface together so the dancer, cutout and coach card arrive in one frame.
 async function handoff(render,direction){
  if(switching)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){render();return}
  switching=true;
  const root=document.documentElement;
  root.dataset.grooveSlide=direction;
  let committed=false;
  const commit=()=>{if(!committed){committed=true;render()}};
  try{
   if(document.startViewTransition){
    const transition=document.startViewTransition(commit);
    transition.ready.catch(()=>{}); // OS or browser can skip snapshots.
    await transition.finished;
   }else{
    // Older WebViews: a temporary top-layer cover bridges the dialog swap.
    const cover=document.createElement('dialog');
    cover.className='guideCurtain';cover.setAttribute('aria-hidden','true');
    cover.oncancel=e=>e.preventDefault();
    document.body.append(cover);
    try{
     cover.showModal();
     const offset=direction==='back'?'-100%':'100%';
     const play=(a,b)=>cover.animate([{transform:'translateY('+a+')'},{transform:'translateY('+b+')'}],
       {duration:175,easing:'cubic-bezier(.4,0,.15,1)'}).finished;
     await play(offset,'0%');
     cover.close();commit();cover.showModal();
     await play('0%',direction==='back'?'100%':'-100%');
    }finally{cover.close();cover.remove()}
   }
  }catch(e){
   if(!committed)commit();else console.error(e);
  }finally{
   delete root.dataset.grooveSlide;
   switching=false;
   if(screen.open)$('welcomeTitle').focus({preventScroll:true});
   else if(!tour.hidden){locate();$('tipTitle').focus({preventScroll:true})}
  }
 }
 window.addEventListener('keydown',e=>{
  if(switching&&['Enter','Space','Escape','ArrowLeft','ArrowRight','KeyF'].includes(e.code)){
   e.preventDefault();e.stopImmediatePropagation();
  }
 },true);
 function slide(n){
  if(switching||n<0||n>2)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){introPage(n);return}
  const dir=n>page?1:-1;
  switching=true;
  const render=()=>{if(screen.open)introPage(n)};
  const done=()=>{$('welcomeNext').disabled=false;if(screen.open)$('welcomeTitle').focus({preventScroll:true});switching=false;delete document.documentElement.dataset.grooveSlide};
  if(document.startViewTransition){
   $('welcomeNext').disabled=true;
   document.documentElement.dataset.grooveSlide=dir>0?'next':'back';
   const change=document.startViewTransition(render);
   change.finished.then(done,done);
  }else{
   const pane=screen.querySelector('.entryShell');
   const play=(a,b)=>pane.animate([{transform:'translateY('+a+'vh)'},{transform:'translateY('+b+'vh)'}],{duration:175,easing:a?'ease-out':'ease-in'}).finished;
   play(0,-100*dir).then(()=>{render();return play(100*dir,0)}).then(done,done);
  }
 }
 bind('welcomeBack',()=>slide(page-1));
 bind('welcomeNext',()=>{if(switching)return;if(!screen.open)return;if(page<2)slide(page+1);else handoff(()=>{if(screen.open)start()},'next')});

 // Each step points to an existing control. The controls and their dialogs stay live.
 const tips={
  lesson:['.lesson','选动作，分段练','在基本功库换动作。点跟练步骤，单独练最难的一段。'],
  stage:['#stage','示范区 · 先看身体怎么弹','左右拖动舞者，转到侧面。看腰带的位置，别只盯着脚。'],
  go:['#go','跟着跳一个八拍','底部可调速、循环。点播放，听四拍预备。数到 1 往下沉，数到 2 之前弹回来。练完八拍会停。'],
  detail:['#detail','看清两拍之间的动作','点「难点拆解」，依次点 1、&、2。切到髋膝，看身体什么时候弹回来。'],
  speed:['#speed','给自己慢一点的速度','点 BPM，试试 75。能稳稳跟上，再用加号一点点提速。'],
  track:['#track','换首歌，保持同样的速度','点曲名，试听另一首歌。先不选「用曲目原速」，听听同一个动作落在哪儿。'],
  selectLesson:['#selectLesson','选一节基本功','点「基本功库」挑一节课。可以搜动作，也可以点星标收藏。'],
  solo:['[data-step="3"]','把目光从屏幕移开','点第四段「撤掉示范」，再点播放。没有舞者和数字，你还找得到下一轮的 1 吗？'],
  review:['[data-tab="review"]','看看哪一拍乱了','从本机选择视频，点分析出的时间，慢放看看换脚时膝盖有没有突然站直。每次最多分析 12 秒。画面变化不代表踩错拍，视频不上传。'],
  teach:['#teach','给全班多留几轮','点「课堂设置」，调整每段组数或打开单段循环。先练同一段，再用大屏带全班跳。']
 };
 let order=[],step=0,highlight=null,soloReady=false;
 function start(){
  remember();dismiss();route('train');pickCourse(0);
  const primary=selected[0];practicePath=primary?needs[primary][1]:roles[role][2];
  const base=roles[role][3].split(' ');
  if(role==='beginner')base.splice(1,0,'lesson');
  order=[...new Set([...base,...selected.map(k=>needs[k][2])])];
  if(selected.includes('song')&&!order.includes('speed'))order.splice(order.indexOf('track'),0,'speed');
  if(order.includes('solo')){order=order.filter(k=>k!=='solo');order.push('solo')}
  step=0;tour.hidden=false;present();
 }
 const spot=document.createElement('div');
 spot.id='coachSpot';spot.setAttribute('aria-hidden','true');tour.before(spot);
 function shade(){
  if(tour.hidden||!highlight)return;
  const box=(tour.dataset.tip==='go'?$('deck'):highlight).getBoundingClientRect();
  Object.assign(spot.style,{top:box.top-3+'px',left:box.left-3+'px',width:box.width+6+'px',height:box.height+6+'px'});
 }
 window.addEventListener('scroll',shade,{passive:true});
 new ResizeObserver(shade).observe($('stage'));
 function locate(){
  positionTip();shade();
 }
 function positionTip(){
  if(tour.hidden||$('modal').open||inClass)return;
  const key=soloReady?'go':order[step];
  highlight?.classList.remove('guided');highlight=document.querySelector(tips[key][0]);
  highlight.classList.add('guided');
  const mobile=innerWidth<=760,gap=14,w=tour.offsetWidth,h=tour.offsetHeight;
  // Leave all eight beats and the dancer visible during the sample. On phones the
  // practice controls sit below the dancer, not alongside it as on a laptop.
  if(key==='go'||key==='stage'){
   const stage=$('stage'),deck=$('deck');
   if(mobile){
    const bottom=(key==='go'?deck:stage).getBoundingClientRect().bottom;
    window.scrollBy(0,Math.max(bottom+h+2*gap-innerHeight,stage.getBoundingClientRect().top-gap));
    tour.style.left=(innerWidth-w)/2+'px';tour.style.top=Math.max(gap,innerHeight-h-gap)+'px';
   }else{
    stage.scrollIntoView({block:'start',behavior:'instant'});
    const lesson=document.querySelector('.lesson').getBoundingClientRect();
    tour.style.left=(lesson.left+(lesson.width-w)/2)+'px';
    tour.style.top=clamp(lesson.bottom-h-24,gap,innerHeight-h-gap)+'px';
   }
   return;
  }
  highlight.scrollIntoView({block:'center',behavior:'instant'});
  const a=highlight.getBoundingClientRect();
  if(key==='lesson'&&mobile){
   highlight.scrollIntoView({behavior:'instant',block:'end'});
   const top=highlight.getBoundingClientRect().top;
   tour.style.left=(innerWidth-w)/2+'px';tour.style.top=Math.max(gap,top-h-gap)+'px';return;
  }
  const side=!mobile&&Math.max(a.left,innerWidth-a.right)>w+gap*2;
  const x=side?(a.left>innerWidth-a.right?a.left-w-gap:a.right+gap):clamp((a.left+a.right-w)/2,gap,innerWidth-w-gap);
  const y=side?(a.top+a.bottom-h)/2:['detail','review','teach'].includes(key)?innerHeight-h-gap:a.top>h+2*gap?a.top-h-gap:a.bottom+gap;
  tour.style.left=x+'px';tour.style.top=clamp(y,gap,innerHeight-h-gap)+'px';
 }
 function present(){
  pause();player.pause();route('train');
  const key=order[step],val=tips[key];tour.dataset.tip=key;soloReady=false;
  let title=val[1],text=val[2];
  if(key==='go'){jump(0);if(course!==0)text='点播放，听四拍预备。跟着示范做「'+courses[course][4][0]+'」，练完八拍会停。'}
  if(key==='stage'&&!dancer)text='观察轨迹。数字拍下沉，两个数字之间弹回来。';
  if(key==='detail'&&selected.includes('look'))text='点「难点拆解」，选一个部位，点 0.25× 慢放。再点 &，看清两拍之间的动作。';
  if(key==='detail'&&selected.includes('steps')&&!isDance()){
   jump(1);title='换重心时，律动别断';text='点「难点拆解」，切到髋膝。依次点 1、&、2，看看换边时膝盖怎么弹回来。';
  }
  if(key==='selectLesson'&&practicePath)text='点「基本功库」，已选好「'+paths[practicePath][0]+'」路线。选一课试试，想看全部动作就切回「全部」。';
  if(key==='solo'&&isDance()){title='试试最后一个八拍';text='点第四段，跟着音乐把结尾跳稳。成品舞保留示范，基本功的第四段才会撤掉示范。'}
  $('tipCount').textContent=roles[role][0]+'　'+two(step+1)+' / '+two(order.length);
  $('tipTitle').textContent=title;$('tipText').textContent=text;
  $('tourBack').disabled=!step;$('tourNext').innerHTML=(step===order.length-1?'完成引导':'下一步')+icon('ChevronRight');
  $('tipTitle').focus({preventScroll:true});locate();
 }
 function leave(){
  if(screen.open)dismiss();
  if(tour.hidden)return;
  pause();tour.hidden=true;highlight?.classList.remove('guided');highlight=null;
 }
 function finish(){
  pause();player.pause();leave();route('train');jump(0);
  dialog('从第一个八拍开始','<p>学会一个动作，可能要反复练很多次。今天，先跟着喜欢的音乐跳完一个八拍。</p><p><strong>'+courses[course][0]+' · '+bpm+' BPM</strong><br>'+courses[course][5][0]+'</p><button id="beginPractice" class="primary">开始我的第一次训练 '+icon('Play')+'</button><button id="chooseAgain" class="borderbtn">去基本功库选课</button>');
  bind('beginPractice',()=>{closeModal();window.scrollTo(0,0);toggle()});bind('chooseAgain',coursePicker);
 }
 function finishEight(beat){
  if(tour.hidden||beat<pickup+8)return false;
  pause();jump(idxAt(pickup));
  if(order[step]==='go'||soloReady){$('tipText').textContent='这次跟上了吗？点播放再试一遍，或者继续下一步。';locate()}
  return true;
 }
 bind('tourNext',()=>{if(step===order.length-1)finish();else{step++;present()}});
 bind('tourBack',()=>{if(step>0){step--;present()}});bind('leaveTour',leave);
 $('steps').addEventListener('click',e=>{
  if(tour.hidden||order[step]!=='solo'||!e.target.closest('[data-step="3"]'))return;
  soloReady=true;$('tipText').textContent='点播放，听完四拍预备，自己跳一个八拍。';locate();
 });
 $('tabs').addEventListener('click',e=>{
  if(tour.hidden||!e.target.closest('button'))return;
  if(order[step]==='review'&&tab==='review')locate();else leave();
 });
 $('modal').addEventListener('close',locate);
 window.addEventListener('resize',()=>{if(screen.open&&!moving)preview();locate()});
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal').open&&!tour.hidden)leave()});
 return {enter(){if(!seen)show(0)},show,leave,finishEight,refresh(){if(screen.open){cancelAnimationFrame(animation);preview()}}};
})();
