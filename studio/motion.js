// Locate notable changes in a short local clip without uploading or retaining frames.
// These are review cues, not musical beats, pose labels or accuracy scores.
const reviewMotion = (() => {
  const panel = document.createElement('section');
  panel.className = 'motionReview';
  panel.innerHTML = `<div class="space"><b>画面变化分析</b><button class="borderbtn" id="scanClip">从当前处分析</button></div>
    <p id="motionStatus" role="status"></p><div id="motionCues"></div>
    <small>本机分析最多 12 秒。镜头晃动、光线变化也会影响结果，不能据此判断是否踩准鼓点。</small>`;
  $('replay').append(panel);
  const label = $('motionStatus'), cues = $('motionCues');
  let task;
  function clear() {
    task?.abort(); task = null;
    label.textContent = ''; cues.replaceChildren();
  }
  function seek(video, t, signal) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(fail, 5500);
      function finish() {
        clearTimeout(timer);
        signal.removeEventListener('abort', fail);
        video.onseeked = video.onerror = null;
      }
      function fail() { finish(); reject(Error('seek')); }
      video.onseeked = () => { finish(); resolve(); };
      video.onerror = fail;
      signal.addEventListener('abort', fail, {once:true});
      video.currentTime = t;
    });
  }
  async function scan(start) {
    clear();
    const url = activeURL;
    const length = Math.min(12, player.duration - start);
    if (!url || !Number.isFinite(length) || length < .6) {
      label.textContent = '请选一段至少还剩 0.6 秒的可播放视频。'; return;
    }
    task = new AbortController();
    const {signal} = task;
    const probe = document.createElement('video'), canvas = document.createElement('canvas');
    probe.playsInline = true; probe.muted = true; probe.preload = 'auto';
    canvas.width = 80; canvas.height = 60;
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    try {
      label.textContent = '正在本机分析…';
      probe.src = url;
      const points = [];
      let prev;
      for(let n=0;n/8<length-.025;n++) {
        const t=start+n/8+.01;
        await seek(probe,t,signal);
        if(signal.aborted)return;
        ctx.drawImage(probe,0,0,80,60);
        const pixels=ctx.getImageData(0,0,80,60).data;
        if(prev) {
          let delta=0;
          for(let i=0;i<pixels.length;i+=4) {
            const diff=Math.abs(pixels[i]-prev[i])+Math.abs(pixels[i+1]-prev[i+1])+Math.abs(pixels[i+2]-prev[i+2]);
            delta+=Math.max(0,diff-30);
          }
          points.push({t,delta:delta/4800});
        }
        prev=pixels;
        if(n%8===0)label.textContent=`正在本机分析 ${Math.floor(n/8)} / ${Math.ceil(length)} 秒`;
      }
      const picks=[];
      for(const point of points.sort((a,b)=>b.delta-a.delta)) {
        if(point.delta<1||picks.length>=5)break;
        if(picks.every(q=>Math.abs(q.t-point.t)>=.65))picks.push(point);
      }
      label.textContent=`${start.toFixed(1)} – ${(start+length).toFixed(1)} 秒 · `+(picks.length?'点时间，回看变化明显的位置':'未找到明显变化，请换一个片段。');
      for(const {t} of picks.sort((a,b)=>a.t-b.t)) {
        const button=document.createElement('button');
        button.textContent=t.toFixed(2)+' 秒'; button.className='borderbtn';
        button.onclick=()=>{
          if(signal.aborted||activeURL!==url)return;
          player.pause();resetAB();player.currentTime=t;
          for(const b of cues.children)b.classList.toggle('on',b===button);
        };
        cues.append(button);
      }
    } catch {
      if(!signal.aborted)label.textContent='分析未完成。可以换一段视频，或直接慢放。';
    } finally {probe.removeAttribute('src');probe.load();}
  }
  player.addEventListener('loadeddata',()=>{if(activeURL&&player.currentSrc===activeURL)scan(0)});
  $('scanClip').onclick=()=>scan(player.currentTime);
  window.addEventListener('pagehide',clear);
  return {clear};
})();
