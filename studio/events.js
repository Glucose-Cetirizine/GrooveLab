
function mixer(){let cols=Array.from({length:16},(_,i)=>i);$('beatTitle').textContent=songs[idx][0];$('mix').innerHTML='<div class="mixer"><div></div>'+cols.map(i=>'<span class="cell" data-col="'+i+'">'+(i%2?'&':i/2+1)+'</span>').join('')+'</div>'+tracks.map((n,j)=>'<div style="--track:'+colors[j]+'" class="mixer '+((solo===-1?silenced[j]:solo!==j)?'muted':'')+'"><div><button class="mixName" data-tog="'+j+'" aria-label="切换'+n+'">'+icon('Volume2')+n+'</button><button data-solo="'+j+'" class="solo '+(j===solo?'on':'')+'" aria-label="独听'+n+'" title="独听">S</button></div>'+cols.map(i=>'<button class="cell '+(pattern[j][i]==='1'?'lit':'')+'" data-r="'+j+'" data-col="'+i+'" aria-pressed="'+(pattern[j][i]==='1')+'" aria-label="'+n+' 第'+(i/2+1)+'拍"></button>').join('')+'</div>').join('');prevMark='';draw()}
$('mix').onclick=e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset;if('solo' in d){solo=solo===+d.solo?-1:+d.solo}else if('tog' in d){solo=-1;silenced[d.tog]=!silenced[d.tog]}else{let s=pattern[d.r].split('');s[d.col]=s[d.col]==='1'?'0':'1';pattern[d.r]=s.join('')}mixer()};
function selectSound(n){
 idx=mod(n,songs.length);if(idx<3)pattern=songs[idx][3].slice();silenced.fill(false);solo=-1;
}
function changeTrack(n){
 const current=locationNow();selectSound(n);if(run)align(current);updateButtons();if(tab==='music')mixer();draw();
}
bind('resetBeat',()=>changeTrack(idx));bind('gap',()=>{gap=!gap;updateButtons();draw()});bind('back',()=>route('train'));
let trainingPos=0,trainingReady=true;
function route(n){if(n===tab)return;let was=tab,live=run;let beat=locationNow();if(was==='train'){trainingPos=beat>=0?(loop?wrapPos(beat):beat):pickup;trainingReady=ready||beat<0}if(n==='history'||n==='review'){pause()}$('video').pause();tab=n;
 const pages=all('.page');
 if ($('tour').hidden && !$('welcome').open && !document.documentElement.dataset.grooveSlide) {
  $(n).dataset.arrival=pages.indexOf($(n))<pages.indexOf($(was))?'back':'forward';
 } else delete $(n).dataset.arrival;
 pages.forEach(p=>p.hidden=p.id!==n);$('deck').hidden=n==='review'||n==='history';all('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===n));if(n==='train'){pos=trainingPos;ready=trainingReady;if(live&&beat>=0){let now=mod(beat,8);pos=Math.floor(Math.max(0,pos)/8)*8+now;ready=false;align(pos)}}if(n==='music'){if(idx>=3){selectSound(0);toast('录音不能分轨，已切换到可编辑鼓组。')}complete=false;pos=live?mod(Math.max(0,beat),8):0;ready=false;if(live)align(pos);mixer()}if(n==='history')historyList();updateButtons();prevStep=-1;draw();window.scrollTo({top:0,behavior:'instant'})}
all('#tabs button').forEach(b=>b.onclick=()=>route(b.dataset.tab));all('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
bind('selectLesson',coursePicker);bind('detail',openStudy);bind('track',()=>library());
bind('go',toggle);function stepBy(n){if(tab==='music'){changeTrack(mod(idx+n,3));return}let p=locationNow();jump((loop?anchor:idxAt(p<0?pickup:p))+n)}bind('prev',()=>stepBy(-1));bind('next',()=>stepBy(1));
bind('repeat',()=>{let p=locationNow();if(!loop){anchor=idxAt(p<0?pickup:p);loop=true}else{if(p>=0){let a=wrapPos(p);if(run)align(a);else pos=a}loop=false}updateButtons();draw();toast(loop?'已循环：'+courses[course][4][anchor]:'按顺序继续练习')});
bind('guide',()=>{guide=!guide;updateButtons();draw();toast(guide?(isDance()?'已开启数拍':'已开启数拍，独立段仍会隐藏'):'已关闭数拍提示')});bind('clicker',()=>{metro=!metro;updateButtons();toast(metro?'节拍器已打开':'节拍器已关闭')});
bind('slower',()=>setBpm(bpm-2));bind('faster',()=>setBpm(bpm+2));bind('speed',()=>{dialog('调节速度','<div class="speedNum"><b id="bpmNum">'+bpm+'</b> BPM</div><input id="bpmSlider" type="range" min="50" max="135" value="'+bpm+'" aria-label="速度"><div class="options">'+[65,75,84,95,110].map(n=>'<button class="borderbtn" data-b="'+n+'">'+n+'</button>').join('')+'</div><button class="primary" id="ok">完成</button>');let slider=$('bpmSlider');function repaint(){slider.style.setProperty('--value',(+slider.value-50)/.85+'%');$('bpmNum').textContent=slider.value}slider.oninput=()=>{setBpm(+slider.value);repaint()};all('[data-b]').forEach(b=>b.onclick=()=>{slider.value=b.dataset.b;slider.oninput()});repaint();bind('ok',closeModal)});
function gain(n){volume=n;if(n>0)lastLevel=n;if(master)master.gain.setTargetAtTime(volume,clock(),.01);$('vol').value=n*100;$('vol').style.setProperty('--value',n*100+'%');$('mute').innerHTML=icon(n?'Volume2':'VolumeX')}
$('vol').oninput=e=>gain(e.target.value/100);bind('mute',()=>gain(volume?0:lastLevel));
function camera(i){yaw=views[i][1];$('angle').textContent=views[i][0];draw()}
bind('rotate',()=>options('选择观察角度',views.map(v=>[v[0]]),views.findIndex(v=>v[1]===yaw),camera));bind('resetCam',()=>camera(1));
bind('amp',()=>options('动作幅度',amps.map((a,i)=>[a[0],['把动作做小，先保持连贯。','观察下沉和回弹的时间。','放大示范，方便看清变化。'][i]]),amp,i=>{amp=i;$('ampText').textContent=amps[amp][0];draw()}));
function bindAvatar(){
$('avatar').onpointerdown=e=>{camGrab=[e.clientX,yaw];$('avatar').setPointerCapture(e.pointerId)};$('avatar').onpointermove=e=>{if(!camGrab)return;yaw=camGrab[1]+(e.clientX-camGrab[0])*.013;$('angle').textContent='自由视角';if(!run)draw()};$('avatar').onlostpointercapture=()=>camGrab=null;
}
bindAvatar();
function classMode(v){inClass=v;document.body.classList.toggle('big',v);$('focus').innerHTML=icon(v?'Minimize':'Maximize');$('focus').setAttribute('aria-label',v?'退出全屏':'全屏跟练');$('focus').title=$('focus').getAttribute('aria-label');if(v&&document.documentElement.requestFullscreen){document.documentElement.requestFullscreen().catch(()=>{})}else if(!v&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});draw()}
bind('focus',()=>classMode(!inClass));document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&inClass)classMode(false)});
bind('teach',()=>{dialog('课堂设置',(isDance()?'<p>成品舞每段固定一个八拍。想多练几次，可以打开单段循环。</p>':'<p>每段练几个八拍？改变组数后从当前段开头重新开始。</p><div class="options">'+[2,4,8,16].map(n=>'<button class="borderbtn '+(n===rounds?'on':'')+'" data-round="'+n+'">'+n+' 组</button>').join('')+'</div>')+'<button id="coach" class="choice"><b>中文换段提示</b><span>'+(coachOn?'开':'关')+'</span></button><button id="soloStep" class="choice"><b>单段循环</b><span>'+(loop?'开':'关')+'</span></button><button id="classCount" class="choice"><b>屏幕数拍</b><span>'+(guide?'开':'关')+'</span></button><p>大屏只保留示范、当前口令与播放控制。撤掉示范时，数拍也会一起消失。</p><button id="fullClass" class="primary">进入大屏跟练</button>');all('[data-round]').forEach(b=>b.onclick=()=>{let p=tab==='train'?locationNow():trainingPos;let s=loop?anchor:idxAt(p<0?pickup:p);rounds=+b.dataset.round;anchor=s;trainingPos=s*nbeats();updateSteps();if(tab==='train')jump(s);all('[data-round]').forEach(v=>v.classList.toggle('on',v===b))});bind('coach',()=>{coachOn=!coachOn;$('coach').lastElementChild.textContent=coachOn?'开':'关'});bind('soloStep',()=>{if(tab!=='train')route('train');$('repeat').click();$('soloStep').lastElementChild.textContent=loop?'开':'关'});bind('classCount',()=>{$('guide').click();$('classCount').lastElementChild.textContent=guide?'开':'关'});bind('fullClass',()=>{closeModal();route('train');classMode(true)})});
bind('help',()=>{onboarding.leave();pause();player.pause();dialog('使用指南','<div class="options"><button id="restartGuide" class="primary">使用引导</button><button id="aboutUs" class="borderbtn">关于我们</button></div><p><strong>01　点「基本功库」。</strong> 按部位、步型或中英文名查找，点星标收藏。单练一个元素，最后一段会撤掉示范。选原创成品舞，四段会连成 32 拍，示范一直保留。</p><p><strong>02　看不清就点「难点拆解」。</strong> 点数字或 &amp; 定格。切换局部视角，听讲解，再循环最难的两拍。正面按镜像跟跳，左右以你为准。</p><p><strong>03　换音乐。</strong> 点底部曲名，可试听录音、导入自己的音乐或改用鼓组。点 BPM 调速。音乐实验室只编辑合成鼓组。</p><p>虚拟示范用于观察节奏与动作顺序，细节请和老师核对。真人参考需要联网。在「视频复盘」导入录像，点时间回看变化明显的地方，设起点和终点循环慢放。录像只在本机处理，不自动评分。</p><p><strong>键盘快捷键</strong><br><kbd>Space</kbd> 播放 / 暂停　<kbd>←</kbd><kbd>→</kbd> 切换段落　<kbd>F</kbd> 全屏跟练</p><button id="gotIt" class="primary">知道了</button>');bind('gotIt',closeModal);bind('restartGuide',()=>onboarding.show(1));bind('aboutUs',()=>onboarding.show(0))});
function persist(){try{localStorage.setItem('groove.review.v1',JSON.stringify(log))}catch{toast('浏览器未允许保存，仅本次有效')}}
function historyList(){$('clear').hidden=!log.length;$('loglist').innerHTML=log.length?log.map((l,j)=>'<div class="log space"><div><h3>'+courses[l.course][0]+' · '+l.bpm+' BPM</h3><p>'+new Date(l.at).toLocaleString('zh-CN',{hour12:false})+'　'+(l.idx===localSlot?'本机音乐':songs[l.idx]?.[0]||'伴奏')+'　'+((isDance(l.course)?['换段跟不上','结尾没停住','这轮跟得上']:['动作接不上','撤掉示范会乱','这轮跟得上'])[l.result]||'未自评')+'</p></div><button class="borderbtn" data-again="'+j+'">'+(l.result===0?'从第二段练':l.result===1?'重练最后一段':'再练一次')+'</button></div>').join(''):'<div class="blank">'+icon('ChartNoAxesCombined')+'<h2>还没有训练记录</h2><p>跟练到最后一段，再记下你最想改善的地方。记录只保存在当前浏览器。</p><button id="firstRun" class="primary">去律动训练</button></div>';if(!log.length)bind('firstRun',()=>route('train'));all('[data-again]').forEach(b=>b.onclick=()=>{let e=log[b.dataset.again];route('train');pickCourse(e.course,e.rounds);changeTrack(e.idx<localSlot?e.idx:3);if(e.idx===localSlot)toast('上次使用的是本机音乐，请重新导入。');setBpm(isDance()&&e.result===0?e.bpm-8:e.bpm);if(e.result===0||e.result===1)jump(e.result===0?1:3)})}
bind('clear',()=>{dialog('清空本机训练记录？','<p>清空后无法恢复。不会改动你的视频文件。</p><button class="primary" id="yesClear">确认清空</button>');bind('yesClear',()=>{log=[];persist();historyList();closeModal()})});
const player=$('video');function resetAB(){from=to=null;$('from').textContent='设起点';$('to').textContent='设终点'}function unload(){reviewMotion.clear();player.pause();player.removeAttribute('src');player.load();if(activeURL)URL.revokeObjectURL(activeURL);activeURL=null;resetAB()}
function loadMovie(){unload();let f=$('file').files[+$('files').value];if(!f)return;activeURL=URL.createObjectURL(f);player.src=activeURL;player.playbackRate=+$('rate').value;$('replay').hidden=false;$('emptyVid').hidden=true}
for(let id of ['pick','openVid'])bind(id,()=>$('file').click());$('file').onchange=e=>{if(!e.target.files.length)return;$('files').replaceChildren(...Array.from(e.target.files,(f,i)=>new Option(f.name,i)));loadMovie()};$('files').onchange=loadMovie;player.onerror=()=>{if(activeURL)toast('无法解码，请换用浏览器支持的视频格式')};$('rate').onchange=e=>player.playbackRate=+e.target.value;bind('mirror',()=>{let v=$('mirror').classList.toggle('on');player.style.transform=v?'scaleX(-1)':''});bind('from',()=>{resetAB();from=player.currentTime;$('from').textContent='起 '+from.toFixed(2)+'s'});bind('to',()=>{if(from===null||player.currentTime<=from+.15){toast('请先设起点，再拖动到更晚的位置');return}to=player.currentTime;$('to').textContent='止 '+to.toFixed(2)+'s';player.currentTime=from;player.play().catch(()=>{})});player.ontimeupdate=()=>{if(to!==null&&player.currentTime>=to)player.currentTime=from};player.onended=()=>{if(to!==null){player.currentTime=from;player.play().catch(()=>{})}};bind('unloop',resetAB);bind('closeVid',()=>{unload();$('file').value='';$('files').replaceChildren();$('emptyVid').hidden=false;$('replay').hidden=true});
window.addEventListener('keydown',e=>{if($('modal').open||$('welcome').open||e.target.closest('#tour')||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,video')||!['train','music'].includes(tab))return;if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle()}else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();stepBy(e.code==='ArrowLeft'?-1:1)}else if(e.code==='KeyF'&&tab==='train'){classMode(!inClass)}else if(e.key==='Escape'&&inClass){classMode(false)}});
$('modal').addEventListener('close',()=>{
 if($('modal').open)return;
 stopPreview();cleanLocal();stopStudy();$('modal').classList.remove('library','studyMode','coursePicker');$('content').replaceChildren();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();player.pause();stopPreview();$('sample')?.pause();pauseStudy()}});window.addEventListener('resize',()=>requestAnimationFrame(()=>{draw();paintStudy()}));
$('beats').innerHTML=Array.from({length:8},(_,i)=>'<span>'+(i+1)+'</span>').join('');try{dancer=createDancer($('avatar'))}catch(e){view='wave';console.info('使用轨迹模式：3D 不可用。')}
updateSteps();updateButtons();setView(view);if(!dancer)toast('此设备没有开启 3D 加速，已切换到轨迹模式');

// A teacher can link to a lesson, section and count. Never autoplay from a link.
function followLessonLink(){
 const [slug,part,count]=location.hash.slice(1).split('/');
 const i=courses.findIndex(c=>c[0].toLowerCase().replaceAll(' ','-')===slug);
 if(i<0)return;
 onboarding.leave();
 if($('modal').open){$('modal').close();$('modal').addEventListener('close',followLessonLink,{once:true});return true}
 route('train');pickCourse(i);if(idx!==localSlot)changeTrack(lessonTrack[i]);
 if(!/^[1-4]$/.test(part))return true;
 jump(+part-1);
 if(!/^[1-8](?:[.]5)?$/.test(count)||(!isDance()&&part==='4'))return true;
 openStudy();const frame=2*(Number(count)-1);document.querySelector('[data-frame="'+frame+'"]').click();return true;
}
window.addEventListener('hashchange',followLessonLink);if(!followLessonLink())onboarding.enter();
