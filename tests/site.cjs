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
 await p.goto(url);await p.waitForFunction(()=>window.THREE && document.querySelector('#avatar').dataset.renderer==='webgl');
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
 await p.goto(url);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await context.setOffline(true);await p.reload({waitUntil:'domcontentloaded'});
 await p.click('#go');await p.waitForFunction(()=>run && idx<3);
 assert.equal(await p.locator('#steps button').count(),4);assert.deepEqual(errors,[]);
});
