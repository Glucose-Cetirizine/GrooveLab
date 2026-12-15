const {test} = require('node:test');
const assert = require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {chromium}=require('playwright-core');
const file=pathToFileURL(path.resolve(__dirname,'../docs/prototype/GrooveLab.html')).href;
async function check(t,fn){
 const browser=await chromium.launch({headless:true,executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 t.after(()=>browser.close());const p=await browser.newPage({viewport:{width:1280,height:720}});const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);await p.goto(file);await fn(p);assert.deepEqual(errors,[]);
}
test('recordings, preview, count-in, speed, and return from mixer',t=>check(t,async p=>{
 assert.ok(await p.evaluate(()=>songs.length>=9));await p.click('#track');assert.ok(await p.locator('[data-song]').count()>=9);
 await p.click('[data-preview="4"]');await p.waitForFunction(()=>audition?.buffer.duration>10);await p.click('[data-song="4"]');await p.click('#go');await p.waitForFunction(()=>recordSource?.buffer.duration>10);assert.equal(await p.evaluate(()=>idx),4);
 const state=await p.evaluate(async()=>{align(13.25);let a=locationNow();setBpm(72);await decoded.get(idx);return [Math.abs(a-locationNow())<.09,recordSource.playbackRate.value,72/songs[idx][2]]});assert.ok(state[0]);assert.ok(Math.abs(state[1]-state[2])<.001);
 await p.click('[data-tab=music]');assert.ok(await p.evaluate(()=>idx<3));await p.click('[data-solo="0"]');await p.click('#back');assert.equal(await p.evaluate(()=>idx),0);
}));
test('two continuous dances, eight-count steps, close-up, half-beat scrub and hard-loop',t=>check(t,async p=>{
 assert.ok(await p.evaluate(()=>courses.length>=8));await p.click('#selectLesson');await p.click('[data-course="6"]');assert.equal(await p.evaluate(()=>nbeats()),8);
 await p.click('[data-step="3"]');assert.ok(await p.isVisible('#avatar'));assert.ok(!await p.isVisible('#veil'));await p.click('#detail');await p.click('[data-zoom="feet"]');await p.click('[data-frame="5"]');assert.equal(await p.evaluate(()=>study.beat),2.5);await p.click('#pulseSound');assert.equal(await p.getAttribute('#pulseSound','aria-pressed'),'false');await p.click('#pulseSound');await p.click('#hard');await p.click('[data-rate="0.25"]');await p.click('#studyGo');await p.waitForTimeout(420);assert.ok(await p.evaluate(()=>study.play&&study.rate===.25&&study.hard&&study.lastTick>=0&&study.beat>=6&&study.beat<8));await p.click('#trainHere');await p.click('#go');await p.waitForFunction(()=>locationNow()>=24);assert.equal(await p.evaluate(()=>prevStep),3);
}));
test('small screen, element lesson and independent practice still work',t=>check(t,async p=>{
 await p.setViewportSize({width:375,height:812});assert.equal(await p.locator('#detail').count(),1);await p.click('#detail');assert.ok(await p.evaluate(()=>$('modal').scrollWidth<=$('modal').clientWidth+1));await p.click('#x');await p.click('[data-step="3"]');assert.ok(await p.isVisible('#veil'));await p.click('[data-step="1"]');assert.ok(await p.isVisible('#avatar'));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
}));
test('all audio excerpts cover whole eights, narration plays, and beats land in both directions',t=>check(t,async p=>{
 const stats=await p.evaluate(async()=>{
  openSound();let result=[];
  for(let i=3;i<localSlot;i++){
   const song=songs[i],b=await decode(i,song[9]);result.push([song[0],b.duration-song[5]*60/song[2],song[5]%8]);
  }
  return result;
 });
 assert.equal(stats.length,9);for(const [title,drift,odd] of stats){assert.ok(Math.abs(drift)<.08,title+' '+drift);assert.equal(odd,0)}
 await p.click('#detail');await p.click('#talk');await p.waitForFunction(()=>narrator?.currentTime>.05);await p.click('#x');await p.waitForFunction(()=>!study&&!narrator);
 assert.ok(await p.evaluate(()=>{for(let n=0;n<=1;n++){
   course=n;for(let beat=0;beat<8;beat++){let d=phrasePose(beat,0).dip-phrasePose(beat+.5,0).dip;if((n===0?d:-d)<.7)return false}
  }return true}));
}));
test('original combinations keep four sections, hold the final shape and allow a replay',t=>check(t,async p=>{
 for(let dance of [6,7]){
  await p.click('#selectLesson');await p.click('[data-course="'+dance+'"]');
  assert.deepEqual(await p.evaluate(()=>{let phases=[];for(let i=0;i<32;i++)phases.push(idxAt(i));return [phases.join(''),phrasePose(30,3).finish,phrasePose(31.5,3).finish,rounds]}),['00000000111111112222222233333333',1,1,1]);
  await p.click('#teach');assert.equal(await p.locator('[data-round]').count(),0);await p.click('#x');
  await p.click('#go');await p.evaluate(()=>align(31.7));await p.waitForSelector('[data-choiceid="1"]');await p.click('[data-choiceid="1"]');
  assert.deepEqual(await p.evaluate(()=>[run,prevStep,pos,log[0].result]),[false,3,24,1]);
 }
}));
test('manual local audio alignment, preview and history after page reload',t=>check(t,async p=>{
 await p.click('#track');await p.click('#own');await p.setInputFiles('#myFile',path.resolve(__dirname,'../studio/audio/USUAN1100413.mp3'));
 await p.waitForFunction(()=>!$('applyFile').disabled);await p.fill('#myTempo','90');await p.fill('#myOffset','2.5');await p.click('#applyFile');await p.click('#go');await p.waitForFunction(()=>recordSource?.loopStart===2.5);
 assert.deepEqual(await p.evaluate(()=>[bpm,idx===localSlot,songs[idx][5]%8]),[90,true,0]);await p.evaluate(()=>align(4*nbeats()));await p.waitForSelector('[data-choiceid="2"]');await p.click('[data-choiceid="2"]');
 await p.reload();await p.click('[data-tab="history"]');await p.click('[data-again="0"]');assert.equal(await p.evaluate(()=>idx),3);
}));
test('teaching links open a specified half-beat without playing music',t=>check(t,async p=>{
 await p.goto(file+'#pocket-walk/2/2');await p.waitForSelector('[data-frame="2"].on');assert.deepEqual(await p.evaluate(()=>[course,study.s,study.beat,study.crop,study.play,run]),[6,1,1,'feet',false,false]);
 await p.goto(file+'#night-shift/4/5.5');await p.waitForSelector('[data-frame="9"].on');assert.equal(await p.textContent('#moment'),'手收回来');
}));
