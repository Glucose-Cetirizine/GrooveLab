// The directory filters stable course IDs rather than rearranging the lesson table.
// Suggested orders, not placement tests. A user can start at any card.
const paths={
 first:['刚开始，不知道练什么','先分清向下和向上，再把重心从一只脚交给另一只脚。最后试着不看示范做完一个八拍。',[0,1,4,2,3]],
 steps:['一迈步律动就断','先让膝盖持续弹，再慢慢加脚步。卡住时退回前一节，看看脚落下的下一瞬间，身体还会不会弹回来。',[0,2,3,26,42]],
 time:['分不清正反拍','先把脚稳在数字上，再把手放到两拍之间。切分时不要把空出来的那一拍补上。',[34,0,36,37,38]],
 stiff:['上半身太僵','先让头、肩、胸、胯各自移动。练到身体波浪时，看胸和髋能不能先后经过同一个位置。',[12,14,16,17,18,11]],
 balance:['换脚总是站不稳','先区分承重脚和点地脚。点地的那一刻停一下，试试能不能马上抬起这只脚。',[9,20,5,22,32]],
 party:['想把基本功跳进音乐','先挑一个喜欢的手部动作，站稳后加重心。换一首歌，听同一个动作还能不能落在鼓上。',[2,44,49,50,48,53]]
};
let practicePath='';
const savedCourses=new Set();
try{for(const i of JSON.parse(localStorage.getItem('groove.saved.v1')||'[]'))if(Number.isInteger(i)&&catalog[i])savedCourses.add(i)}catch{}
function coursePicker(){
 pause();$('modal').classList.add('coursePicker');
 const done=new Set(log.map(l=>l.course));
 const groups={all:['全部'],...families,saved:['我的收藏']};
 const includes=(key,i)=>key==='all'||(key==='saved'?savedCourses.has(i):catalog[i][0]===key);
 const size=key=>catalog.filter((_,i)=>includes(key,i)).length;
 const strip=s=>s.toLowerCase().replace(/[\s·-]/g,'');
 let current='all';
 const groupsHtml=Object.keys(groups).map(key=>`<button data-group="${key}">${groups[key][0]}<small>${size(key)}</small></button>`).join('');
 dialog('基本功库',`<div class="courseFilters"><label>${icon('Search')}<input type="search" id="findCourse" placeholder="搜动作、部位或英文名" aria-label="搜索课程"></label><select id="pathFilter" aria-label="按问题练"><option value="">按问题练</option>${Object.entries(paths).map(([k,[label]])=>`<option value="${k}">${label}</option>`).join('')}</select><select id="levelFilter" aria-label="筛选难度">${levels.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></div>
  <div class="dirBody"><div class="families">${groupsHtml}</div><div class="results" tabindex="0" aria-label="课程列表"><div id="dirList"></div></div></div>
  <div class="dirFoot"><span id="matches" aria-live="polite"></span><span>★ 收藏常练的课 · 练过不等于掌握</span></div>`);
 const card=(i,step)=>{
  const [en,sub,,bpm]=courses[i],[group,cn,level]=catalog[i],saved=savedCourses.has(i);
  return `<article class="lessonCard ${i===course?'active':''}"><button data-course="${i}" title="${sub} · ${idx===localSlot?'本机音乐':songs[lessonTrack[i]][0]}" ${i===course?'aria-current="true"':''}>
    <b>${en}</b><span>${practicePath?two(step+1)+' · ':''}${cn}${done.has(i)?' · 练过':''}</span><small><i class="bars lv${level}" aria-hidden="true"><i></i><i></i><i></i></i>${levels[level]}<em></em>${bpm} BPM</small>
    </button><button class="star" data-save="${i}" aria-pressed="${saved}" title="${saved?'取消收藏':'收藏'} ${cn}" aria-label="${saved?'取消收藏':'收藏'} ${cn}">${saved?'★':'☆'}</button></article>`;
 };
 function render(reset=true){
  const term=strip($('findCourse').value),level=+$('levelFilter').value;
  let total=0,html='';
  if(practicePath){
   const [question,advice,ids]=paths[practicePath];total=ids.length;
   html=`<section class="pathPlan"><h3>${question}</h3><p>${advice}</p><div class="dirGrid">${ids.map(card).join('')}</div></section>`;
  }else for(const [key,[label,desc]] of Object.entries(families)){
   const list=[];
   catalog.forEach(([type,cn,l],i)=>{
    if(type!==key||!includes(current,i)||level&&l!==level)return;
    const [en,sub,,,steps]=courses[i];
    const terms=[cn,en,label,sub,...steps,...routines[i].slice(1,3).map(k=>phrases[k][0])];
    if(!term||terms.some(t=>strip(t).includes(term)))list.push(i);
   });
   if(list.length){total+=list.length;html+=`<section><h3>${label} <span>${desc}</span></h3><div class="dirGrid">${list.map(card).join('')}</div></section>`}
  }
  $('dirList').innerHTML=html||`<div class="noMatch">${current==='saved'&&!savedCourses.size?'还没收藏。点课程右上角的 ☆，下次直接来这里练。':'没有符合条件的课程，试试换个关键词。'}<button class="borderbtn" id="allCourses">看全部课程</button></div>`;
  if(reset)$('dirList').parentElement.scrollTop=0;
  $('matches').textContent=total+' 节课 · '+catalog.filter((_,i)=>done.has(i)&&!isDance(i)).length+' / '+(catalog.length-size('dance'))+' 项基本功有记录';
  all('[data-group]').forEach(btn=>{btn.setAttribute('aria-pressed',!practicePath&&btn.dataset.group===current);btn.querySelector('small').textContent=size(btn.dataset.group)});
 }
 function choose(group){practicePath=$('pathFilter').value='';current=group;$('findCourse').value='';$('levelFilter').value='0';render()}
 all('[data-group]').forEach(b=>b.onclick=()=>choose(b.dataset.group));
 $('pathFilter').value=practicePath;
 $('pathFilter').onchange=()=>{practicePath=$('pathFilter').value;current='all';$('findCourse').value='';$('levelFilter').value='0';render()};
 $('findCourse').oninput=$('levelFilter').onchange=()=>{practicePath=$('pathFilter').value='';render()};
 $('dirList').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='allCourses'){choose('all');return}
  if('save' in b.dataset){
   const i=+b.dataset.save;savedCourses.has(i)?savedCourses.delete(i):savedCourses.add(i);
   try{localStorage.setItem('groove.saved.v1',JSON.stringify([...savedCourses]))}catch{toast('浏览器未允许保存，收藏仅本次有效')}
   render(false);document.querySelector(`[data-save="${i}"]`)?.focus({preventScroll:true});return;
  }
  const i=+b.dataset.course;closeModal();pickCourse(i);if(idx!==localSlot)changeTrack(lessonTrack[i]);
 };
 render();
}
