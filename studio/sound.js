
const songs=[
 ['Pocket Loop','Boom Bap',84,['1000010010100100','0010001000100010','1111111111111111','1000010010000100','1000001001000010'],[41,44,39,36]],
 ['Late Night','Lo-fi Hip Hop',76,['1000100110000100','0010001000100010','1011101110111101','1000100010001000','1000010000100100'],[38,43,41,36]],
 ['Step Aside','Funk Break',98,['1001010010010010','0010001000100010','1111011111110111','1001010010010010','0100100101001001'],[40,45,43,38]]
];
const tracks=['底鼓','军鼓','踩镲','贝斯','琴键'],colors=['#c0ff43','#ad9afa','#ffc277','#71d9cb','#96bfff'];
songs.push(...recordings);
let idx=3,bpm=84,volume=.70,pattern=songs[0][3].slice(),silenced=Array(5).fill(false),solo=-1,metro=false,gap=false,loop=false,rounds=4,guide=true,tab='train',pos=0,run=false,ready=true,t0=0,base=0,ac,master,bus,noise,delay,nextT,tickID,soundless=false,complete=false;
const nbeats=()=>isDance()?8:rounds*8, mod=(x,n)=>((x%n)+n)%n, idxAt=p=>Math.min(3,Math.floor(Math.max(p,0)/nbeats())), beatLen=()=>60/bpm;
function clock(){return ac?ac.currentTime:performance.now()/1000}
let pickup=0;
function locationNow(){if(!run)return pos;let beat=base+Math.max(0,clock()-t0)*bpm/60;return base<0&&beat>=0?beat+pickup:beat}
function voice(t,kind,hz,end,dur,amp,target=bus,attack=.002){let v=ac.createOscillator(),g=ac.createGain();v.type=kind;v.frequency.setValueAtTime(hz,t);if(hz!==end)v.frequency.exponentialRampToValueAtTime(end,t+dur*.56);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);v.connect(g).connect(target);v.start(t);v.stop(t+dur+.01)}
function hiss(t,hz,dur,amp,type){let n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=noise;f.type=type;f.frequency.value=hz;f.Q.value=.75;g.gain.setValueAtTime(amp,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);n.connect(f).connect(g).connect(bus);n.start(t,Math.random()*.2,dur)}
function openSound(){if(ac||soundless)return;try{ac=new (window.AudioContext||window.webkitAudioContext)();let comp=ac.createDynamicsCompressor();comp.threshold.value=-12;comp.knee.value=12;comp.ratio.value=5;comp.attack.value=.002;comp.release.value=.2;master=ac.createGain();master.gain.value=volume;master.connect(comp).connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1}catch(e){soundless=true;ac=null;toast('声音不可用，已切换到无声示范')}}
function clearBus(){drumBridge=false;recordJoin=0;if(recordSource){recordSource.stop(clock()+.05);recordSource=null}if(!ac||!bus)return;let g=bus;g.gain.setTargetAtTime(.00001,clock(),.009);setTimeout(()=>g.disconnect(),110);bus=null}
function playNote(beat,t){if(!ac||!bus)return;let i=mod(Math.round(beat*2),16);let inLab=tab==='music';if(!inLab&&!loop&&beat>=nbeats()*4)return;if(beat===-4)say(pickup?'step-'+(idxAt(pickup)===3&&!isDance()?'free':keyAt(idxAt(pickup))):'start-'+course,t);if(!inLab&&!loop&&beat>=0&&beat%nbeats()===nbeats()-4&&beat<3*nbeats()){let next=idxAt(beat)+1;say('step-'+(next===3&&!isDance()?'free':keyAt(next)),t)}if(beat<0){if(i%2===0)voice(t,'sine',i===8?1330:990,770,.115,.29);return}
 if(inLab&&gap&&Math.floor(beat/8)%3===2)return;
 const backing=idx>=3;
 if(backing){
  if(recordSource&&beat>=recordJoin){
   if(drumBridge){drumBridge=false;$('style').textContent=songs[idx][1]}
   if(metro&&i%2===0)voice(t,'sine',i===0?1650:1160,1000,.07,.24);
   return;
  }
  if(!drumBridge){drumBridge=true;$('style').textContent='鼓点伴奏中'}
 }
 const kit=backing?0:idx,yes=j=>backing?songs[kit][3][j][i]==='1':(solo===-1?!silenced[j]:solo===j)&&pattern[j][i]==='1';
 const note=songs[kit][4][mod(Math.floor(beat/2),4)],hz=440*2**((note-69)/12),swing=i%2?[.058,.087,.026][kit]*beatLen():0,ts=t+swing;
 if(metro&&i%2===0)voice(t,'sine',i===0?1650:1160,1000,.07,.24);
 if(yes(0)){voice(ts,'sine',155,44,.28,.92);voice(ts,'triangle',87,45,.26,.20);hiss(ts,1900,.028,.11,'bandpass')}
 if(yes(1)){hiss(ts,2300,.205,.64,'bandpass');hiss(ts+.011,6600,.151,.23,'highpass');voice(ts,'triangle',232,133,.175,.31);hiss(ts+.024,1150,.116,.19,'bandpass')}
 if(yes(2))hiss(ts,7850,i===15?.21:.094,i%2?.12:.205,'highpass');
 if(yes(3)){voice(ts,'sine',hz,hz,.70*beatLen(),.40,bus,.012);voice(ts,'triangle',hz*2,hz*2,.51*beatLen(),.14,bus,.015)}
 if(yes(4)){for(let d of [12,19,22,27]){let h=hz*2**(d/12);voice(ts,'sine',h,h,1.35*beatLen(),.083,bus,.014);voice(ts,'sine',h*2.003,h*2.003,.53*beatLen(),.021,bus,.006)}}
}
function schedule(){if(!run)return;let now=locationNow();if(now<0&&pickup>0&&now+.12*bpm/60>=0)now+=pickup;nextT=Math.max(nextT,Math.ceil((now-.09)*2));while(nextT/2<=now+.12*bpm/60){let p=nextT/2;if(base<0&&p>=0&&pickup>0&&p<pickup){nextT=pickup*2;continue}let local=base<0&&p>=0?p-pickup:p;playNote(p,Math.max(clock()+.002,t0+(local-base)*60/bpm));nextT++}}
function align(p,lead=.008){
 clearBus();base=pos=p;t0=clock()+lead;nextT=Math.ceil((p-.00001)*2);
 if(ac){
  bus=ac.createGain();bus.connect(master);
  if(run&&idx>=3){
   startRecord(idx,bus);
   // Give an already decoded track its promise turn before scheduling a drum bridge.
   queueMicrotask(schedule);return;
  }
 }
 schedule();
}
function pause(){if(!run)return;pos=locationNow();run=false;clearInterval(tickID);clearBus();if(loop&&tab==='train'&&pos>=0)pos=wrapPos(pos);updateButtons();draw()}
function toggle(){if(run){pause();return}if(tab!=='train'&&tab!=='music')return;openSound();if(ac)ac.resume().catch(()=>toast('请在浏览器中允许音频播放'));if(complete){pos=pickup=0;complete=false;ready=true;loop=false;anchor=0}run=true;align(ready&&tab==='train'?-4:pos,.04);ready=false;tickID=setInterval(schedule,26);updateButtons();frame()}
function setBpm(v){let p=locationNow();bpm=clamp(Math.round(v),50,135);if(run)align(p);$('bpm').textContent=bpm;updateSteps();draw()}

let coachOn=true;
function say(id,t){if(!coachOn||!bus||!ac||tab!=='train')return;
 const target=bus;decode(id,voiceFiles[id]).then(buf=>{if(target!==bus||!run||ac.currentTime>t+beatLen())return;const n=ac.createBufferSource();n.buffer=buf;n.playbackRate.value=Math.max(1,buf.duration/(beatLen()*4-.06));n.connect(target);n.start(Math.max(ac.currentTime,t+.012))}).catch(()=>{});
}
