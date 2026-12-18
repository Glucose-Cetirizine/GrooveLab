const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../dist');

async function fixture(t,options={}){
 const html=fs.readFileSync(path.join(root,'index.html'));
 assert.ok(html.length<1500000,'No embedded music or narration in the online build');
 const requests=[];
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');requests.push(url.pathname);
  if(url.pathname==='/GrooveLab/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html)}
  if(/^\/GrooveLab\/(engine|sw)\.js$/.test(url.pathname)){
   res.setHeader('Content-Type','application/javascript');return res.end(fs.readFileSync(path.join(root,path.basename(url.pathname))));
  }
  if(/^\/GrooveLab\/audio\/(voice\/)?[\w-]+\.mp3$/.test(url.pathname)){
   res.setHeader('Content-Type','audio/mpeg');return res.end(fs.readFileSync(path.join(root,url.pathname.slice('/GrooveLab/'.length))));
  }
  res.writeHead(404).end();
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>server.close());
 const origin=`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({headless:true,executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 t.after(()=>browser.close());
 const context=await browser.newContext({viewport:{width:375,height:812},...options});
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
 return {p,context,errors,requests,url:origin+'/GrooveLab/'};
}

test('public trial: nested path, lazy audio, phone layout, private feedback and optional issue draft',async t=>{
 const {p,errors,requests,url}=await fixture(t);
 await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.copied=text}}));
 await p.goto(url);await p.click('#skipWelcome');await p.waitForFunction(()=>window.THREE && document.querySelector('#avatar').dataset.renderer==='webgl');
 assert.deepEqual(requests.filter(r=>r.endsWith('.mp3')),[]);
 for(const width of [320,375,390,768,910,1024,1120,1366,375]){
  await p.setViewportSize({width,height:812});
  const fits=await p.evaluate(()=>{
   const [a,b,c]=['.brand','nav','.tools'].map(q=>document.querySelector(q).getBoundingClientRect());
   return a.right<=c.left+1&&c.right<=innerWidth+1&&(innerWidth<=760||(b.right<=c.left+1&&a.right<=b.left+1));
  });assert.ok(fits,'header overlap at '+width);
 }
 await p.click('#go');await p.waitForFunction(()=>recordSource?.buffer.duration>10);
 assert.ok(requests.includes('/GrooveLab/audio/voice/start-0.mp3'));
 assert.equal(requests.filter(x=>/\/audio\/US.+mp3/.test(x)).length,1);
 await p.evaluate(()=>jump(1));
 assert.ok(await p.evaluate(()=>!!recordSource&&!drumBridge), 'Jumping within a decoded track should not restart fallback drums');
 await p.click('#feedback');assert.equal(await p.evaluate(()=>run),false);
 const count=requests.length;
 await p.fill('#suggestion','第 2 拍看不清 <左脚> & 右脚');await p.click('#copyFeedback');
 const text=await p.evaluate(()=>window.copied);
 assert.match(text,/Down Bounce/);assert.match(text,/第 2 拍看不清 <左脚> & 右脚/);
 assert.equal(requests.length,count);assert.equal(await p.locator('#suggestion').inputValue(),'第 2 拍看不清 <左脚> & 右脚');
 const issue=new URL(await p.locator('#issueFeedback').getAttribute('href'));
 assert.equal(issue.origin+issue.pathname,'https://github.com/Ouillon-Works/GrooveLab/issues/new');assert.equal(issue.searchParams.get('body'),text);
 await p.click('#x');await p.click('#detail');await p.click('#talk');await p.waitForFunction(()=>narrator?.currentTime>.05);
 assert.equal(await p.evaluate(()=>study.s),1);
 assert.ok(requests.some(x=>x.includes('/audio/voice/ex-shift.mp3')));assert.deepEqual(errors,[]);
});


test('mobile entry stays small enough to learn before WebGL or audio arrives',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'));
 assert.ok(require('node:zlib').gzipSync(html).length<100000,'Keep first interactive response below 100 KB gzip');
});

test('slow connection: immediate demonstration, real drum notes, then load 3D and music without resetting',async t=>{
 const {p,errors,url}=await fixture(t,{serviceWorkers:'block'});
 const waiting=[];
 await p.route(/(engine\.js|US[\w]+\.mp3)/,route=>{waiting.push(route)});
 await p.addInitScript(()=>{
  const create=AudioContext.prototype.createOscillator;window.drumNotes=0;
  AudioContext.prototype.createOscillator=function(...args){
   const note=create.apply(this,args),start=note.start;
   note.start=function(...args){if(this.type==='triangle')window.drumNotes++;return start.apply(this,args)};return note;
  };
 });
 await p.goto(url+'#running-man/2/1.5',{waitUntil:'domcontentloaded'});
 assert.equal(await p.isVisible('#welcome'),false);
 assert.equal(await p.getAttribute('#avatar','data-renderer'),'canvas');
 assert.ok(await p.evaluate(()=>study.beat===.5 && study.s===1 && !!detailRenderer));
 await p.click('[data-frame="4"]');assert.equal(await p.evaluate(()=>study.beat),2);
 await p.click('#x');await p.click('#go');await p.waitForFunction(()=>locationNow()>.8);
 assert.ok(await p.evaluate(()=>drumNotes>0 && !recordSource));assert.equal(waiting.length,2);
 const before=await p.evaluate(()=>[course,locationNow()]);await Promise.all(waiting.map(r=>r.continue()));
 await p.waitForFunction(()=>recordSource && $('avatar').dataset.renderer==='webgl');
 assert.ok(await p.evaluate(([c,pos])=>run&&course===c&&locationNow()>=pos,before));
 assert.ok(await p.evaluate(()=>recordJoin%8===0));
 await p.waitForFunction(()=>!drumBridge && locationNow()>=recordJoin);
 await p.click('#detail');assert.equal(await p.evaluate(()=>studyCanvas.dataset.renderer),'webgl');
 assert.deepEqual(errors,[]);
});

test('after the first visit, the home page and beats reopen without a connection',async t=>{
 const {p,url,context,errors}=await fixture(t);
 await p.goto(url);await p.click('#skipWelcome');await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await context.setOffline(true);await p.reload({waitUntil:'domcontentloaded'});
 await p.click('#go');await p.waitForFunction(()=>run && idx<3);
 assert.equal(await p.locator('#steps button').count(),4);assert.deepEqual(errors,[]);
});

test('welcome: quiet first visit, skip, revisit, about, keyboard and teacher links',async t=>{
 const {p,url,requests,errors}=await fixture(t,{reducedMotion:'reduce'});
 await p.goto(url);
 await p.waitForSelector('#startup',{state:'detached'});
 assert.ok(await p.isVisible('#welcome'));
 assert.match(await p.innerText('#welcome'),/好好生活/);
 assert.ok(await p.isVisible('#welcome #avatar'));
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1366,768]]){
  await p.setViewportSize({width,height});
  assert.ok(await p.evaluate(()=>$('welcome').scrollWidth<=$('welcome').clientWidth+1));
  assert.ok(await p.evaluate(()=>$('welcomeNext').getBoundingClientRect().bottom<=innerHeight),'entry action visible at '+width);
 }
 await p.keyboard.press('ArrowRight');assert.equal(await p.evaluate(()=>prevStep),0);
 assert.equal(requests.filter(x=>x.endsWith('.mp3')).length,0);
 await p.click('#skipWelcome');await p.reload();assert.ok(!await p.isVisible('#welcome'));
 await p.click('#help');await p.click('#aboutUs');await p.waitForSelector('#welcome[open]');
 await p.keyboard.press('Escape');await p.waitForSelector('#stage #avatar');
 await p.click('#help');await p.click('#aboutUs');await p.goto(url+'#running-man/2/1.5');
 await p.waitForSelector('[data-frame="1"].on');
 assert.ok(await p.evaluate(()=>!$('welcome').open && !run && study.beat===.5));assert.deepEqual(errors,[]);
});

test('guided practice: multiple needs, one real eight, half-beat, chosen path, independent practice and finish',async t=>{
 const {p,url,errors}=await fixture(t,{hasTouch:true,isMobile:true,serviceWorkers:'block'});
 await p.route('**/engine.js',r=>r.abort());await p.goto(url);
 await p.waitForSelector('#startup',{state:'detached'});
 assert.ok(await p.isVisible('#welcomeNext'));
 await p.tap('#welcomeNext');await welcomePage(p,'1');
 await p.tap('[data-need="steps"]');await p.tap('[data-need="solo"]');
 await p.tap('#welcomeNext');await welcomePage(p,'2');
 await p.tap('[data-role="beginner"]');await p.tap('#welcomeBack');await welcomePage(p,'1');
 assert.equal(await p.locator('[data-need][aria-pressed=true]').count(),2);
 await p.tap('#welcomeNext');await welcomePage(p,'2');await p.tap('#welcomeNext');await settled(p);
 assert.ok(await p.isVisible('#stage #avatar'));assert.ok(await p.isVisible('#tour'));
 assert.ok(await p.evaluate(()=>!run && practicePath==='steps'));
 const seen=[];
 while(await p.isVisible('#tour')){
  const key=await p.getAttribute('#tour','data-tip');seen.push(key);assert.ok(seen.length<=10);
  assert.ok(await p.evaluate(()=>{
   const a=document.querySelector('.guided').getBoundingClientRect(),b=$('tour').getBoundingClientRect();
   return a.top>=0 && a.bottom<=innerHeight+1 && (a.bottom<=b.top||a.top>=b.bottom||a.right<=b.left||a.left>=b.right) && b.right<=innerWidth+1;
  }),'coach must not cover '+key);
  if(key==='go'){
   assert.ok(await p.evaluate(()=>$('tour').getBoundingClientRect().top>$('beats').getBoundingClientRect().bottom),'full dancer and beat strip remain visible');
   await p.tap('#go');await p.waitForFunction(()=>run);await p.evaluate(()=>align(7.65));
   await p.waitForFunction(()=>!run);assert.equal(await p.evaluate(()=>log.length),0);
  }
  if(key==='detail'){
   await p.tap('#detail');await p.tap('[data-frame="1"]');assert.equal(await p.evaluate(()=>study.beat),.5);await p.tap('#x');
  }
  if(key==='selectLesson'){
   await p.tap('#selectLesson');assert.equal(await p.inputValue('#pathFilter'),'steps');await p.tap('[data-course="2"]');
  }
  if(key==='solo'){await p.tap('[data-step="3"]');assert.ok(await p.isVisible('#veil'));assert.ok(await p.isVisible('#go.guided'))}
  await p.tap('#tourNext');
 }
 for(const key of ['go','detail','selectLesson','solo'])assert.ok(seen.includes(key),key);
 assert.ok(!await p.evaluate(()=>run));await p.tap('#beginPractice');await p.waitForFunction(()=>run);
 assert.ok(await p.evaluate(()=>course===2 && prevStep===0 && log.length===0));
 await p.reload();assert.ok(!await p.isVisible('#welcome'));assert.ok(!await p.isVisible('#tour'));
 await p.tap('#help');await p.tap('#restartGuide');await settled(p);assert.equal(await p.locator('[data-need][aria-pressed=true]').count(),2);
 await p.tap('#welcomeNext');await welcomePage(p,'2');await p.tap('[data-role="teacher"]');await p.tap('#welcomeNext');await settled(p);
 assert.equal(await p.getAttribute('#tour','data-tip'),'teach');await p.tap('#teach');await p.tap('#x');await p.tap('#leaveTour');
 assert.ok(!await p.isVisible('#tour'));assert.deepEqual(errors,[]);
});

test('welcome is optional when storage is unavailable',async t=>{
 const {p,url,errors}=await fixture(t);
 await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('unavailable')}}));
 await p.goto(url);await p.waitForSelector('#skipWelcome');assert.ok(await p.isVisible('#skipWelcome'));await p.click('#skipWelcome');
 await p.click('#go');await p.waitForFunction(()=>run);assert.deepEqual(errors,[]);
});

test('all six concerns: tempo, music, review, persistent priorities and cancellation',async t=>{
 const {p,url,errors}=await fixture(t,{viewport:{width:320,height:568},serviceWorkers:'block'});
 await p.route('**/engine.js',r=>r.abort());await p.goto(url);await p.click('#welcomeNext');
 for(const key of ['steps','beat','solo','look','song','film'])await p.click(`[data-need="${key}"]`);
 await p.click('#welcomeNext');await p.click('[data-role="exam"]');await p.click('#welcomeNext');await settled(p);
 assert.equal(await p.evaluate(()=>practicePath),'steps');
 const visited=[];
 while(await p.isVisible('#tour')){
  const key=await p.getAttribute('#tour','data-tip');visited.push(key);assert.ok(visited.length<=10);
  if(key==='speed'){await p.click('#speed');await p.click('[data-b="75"]');await p.click('#ok');assert.equal(await p.textContent('#bpm'),'75')}
  if(key==='track'){await p.click('#track');await p.click('[data-song="4"]');assert.equal(await p.textContent('#bpm'),'75')}
  if(key==='review'){await p.click('[data-tab="review"]');assert.ok(await p.isVisible('#openVid'))}
  await p.click('#tourNext');
 }
 assert.ok(visited.includes('speed')&&visited.includes('track')&&visited.includes('review'));
 await p.reload();await p.click('#help');await p.click('#restartGuide');await p.click('#welcomeNext');await p.click('#welcomeNext');await settled(p);
 assert.equal(await p.evaluate(()=>practicePath),'steps');
 await p.goto(url+'#night-shift/4/5.5');await p.waitForSelector('[data-frame="9"].on');
 assert.ok(await p.evaluate(()=>!run && $('tour').hidden && !document.querySelector('.guided')));assert.deepEqual(errors,[]);
});

test('startup gates the complete first frame and does not wait on optional WebGL',async t=>{
 const {p,url,errors}=await fixture(t,{serviceWorkers:'block',reducedMotion:'reduce'});
 await p.addInitScript(()=>{
  const pending=new Promise(resolve=>window.releaseFonts=resolve);
  Object.defineProperty(document.fonts,'ready',{get:()=>pending});
 });
 await p.route('**/engine.js',r=>r.abort());
 await p.goto(url);
 assert.ok(await p.isVisible('#startup'));
 assert.ok(!await p.isVisible('#welcome'));
 assert.ok(!await p.isVisible('#app'));
 assert.ok(await p.evaluate(()=>document.querySelector('#welcome').open));
 await p.evaluate(()=>window.releaseFonts());
 await p.waitForSelector('#startup',{state:'detached'});
 assert.ok(await p.isVisible('#welcome #avatar'));
 assert.equal(await p.evaluate(()=>document.activeElement.id),'welcomeTitle');
 await p.click('#skipWelcome');
 assert.equal(await p.locator('footer').count(),0);
 assert.ok(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
 await p.click('#help');
 assert.match(await p.innerText('#content'),/键盘快捷键/);
 assert.deepEqual(await p.locator('#content kbd').allTextContents(),['Space','←','→','F']);
 assert.deepEqual(errors,[]);
});

test('startup failure unlocks a reload action, including during a modal welcome',async t=>{
 const {p,url}=await fixture(t,{serviceWorkers:'block'});
 await p.addInitScript(()=>{
  Object.defineProperty(document.fonts,'ready',{get:()=>new Promise(()=>{})});
  const schedule=window.setTimeout;
  window.setTimeout=(fn,delay,...args)=>{
   if(delay===12000) window.expireStartup=fn;
   return schedule(fn,delay,...args);
  };
 });
 await p.goto(url);
 await p.evaluate(()=>window.expireStartup());
 assert.equal(await p.getAttribute('html','data-startup'),'failed');
 assert.ok(await p.isVisible('#startRetry'));
 assert.equal(await p.locator('dialog[open]').count(),0);
 assert.equal(await p.evaluate(()=>document.activeElement.id),'startRetry');
});

test('without JavaScript show only the recovery message and reload link',async t=>{
 const {p,url}=await fixture(t,{javaScriptEnabled:false});
 await p.goto(url);
 assert.match(await p.innerText('#startup'),/请启用 JavaScript/);
 assert.ok(await p.isVisible('#startup noscript a'));
 assert.ok(!await p.isVisible('#app'));
});

async function welcomePage(p,page){
 // Legacy WebViews slide the pane with two Web Animations, without a root
 // view-transition flag. Check the actual destination and the incoming pane.
 await p.waitForFunction(expected=>document.querySelector('#welcome').dataset.page===expected &&
  !document.querySelector('#welcome .entryShell').getAnimations().some(a=>a.playState==='running'),
  page,{timeout:4000});
 await settled(p);
}
async function settled(p){
 await p.waitForFunction(()=>!document.documentElement.hasAttribute('data-groove-slide'));
}
for (const mode of ['motion','reduce','fallback']) test('guide replay and practice handoff: '+mode, async t=>{
 const {p,url,errors}=await fixture(t,{reducedMotion:mode==='reduce'?'reduce':'no-preference',serviceWorkers:'block'});
 if(mode==='fallback')await p.addInitScript(()=>Object.defineProperty(document,'startViewTransition',{value:undefined}));
 await p.route('**/engine.js',r=>r.abort());
 await p.goto(url);
 await p.click('#skipWelcome');await p.click('#help');
 const transition=async(id,dir)=>{
  const direction=await p.evaluate(id=>{
   const b=document.getElementById(id);
   b.click();if(id==='welcomeNext')b.click();
   return document.documentElement.dataset.grooveSlide||'none';
  },id);
  assert.equal(direction,mode==='reduce'?'none':dir);
  await settled(p);
  assert.equal(await p.locator('.guideCurtain').count(),0);
 };
 await transition('restartGuide','back');
 assert.equal(await p.getAttribute('#welcome','data-page'),'1');
 await p.click('#welcomeNext');
 await welcomePage(p,'2');
 assert.equal(await p.getAttribute('#welcome','data-page'),'2');
 await transition('welcomeNext','next');
 assert.ok(!await p.isVisible('#welcome'));
 assert.equal(await p.getAttribute('#tour','data-tip'),'stage');
 assert.ok(await p.isVisible('#coachSpot'));
 assert.equal(await p.evaluate(()=>document.activeElement.id),'tipTitle');
 assert.equal(await p.locator('footer').count(),0);
 await p.click('#tourNext');assert.equal(await p.getAttribute('#tour','data-tip'),'lesson');
 assert.deepEqual(errors,[]);
});
