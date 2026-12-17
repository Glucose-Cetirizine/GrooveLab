// The first response can animate every lesson even if the WebGL bundle never arrives.
function createDancer(canvas){
 if(window.THREE){try{return buildDancer(canvas)}catch{ /* WebGL may be disabled on this device. */ }}
 const ctx=canvas.getContext('2d');
 if(!ctx)throw Error('Canvas unavailable');
 canvas.dataset.renderer='canvas';
 canvas.setAttribute('aria-label',canvas.id?'可左右拖动旋转的轻量舞者':'动作局部慢放');
 return function(p){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const d=Math.min(devicePixelRatio||1,2),rig=joints(p),{center,span,top}=framing(w,h,p.crop||'main'),unit=h/span;
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);ctx.lineCap='round';ctx.lineJoin='round';
  const {sin,cos}=Math,cs=cos(p.yaw),sn=sin(p.yaw),tilt=Math.atan2(1.07,9);
  const xyz=(x,y,z)=>({x,y,z});
  // Apply local XYZ Euler rotations in the same order as the WebGL skeleton.
  function transform(origin,a){
   const cx=cos(a.x),sx=sin(a.x),cy=cos(a.y),sy=sin(a.y),cz=cos(a.z),sz=sin(a.z);
   return ({x,y,z})=>{
    const x1=x*cz-y*sz,y1=x*sz+y*cz,z2=z*cy-x1*sy;
    return xyz(origin.x+x1*cy+z*sy,origin.y+y1*cx-z2*sx,origin.z+y1*sx+z2*cx);
   };
  }
  function project({x,y,z}){
   const depth=z*cs-x*sn;
   return [w/2+unit*(x*cs+z*sn),h*top-unit*((y-center)*cos(tilt)-depth*sin(tilt)),depth];
  }
  const local=transform(rig.origin,rig.torso),neck=transform(xyz(p.headX||0,1.14,.10),rig.head);
  const chest=v=>project(local(v)),face=(x,y,z)=>chest(neck(xyz(x,y,z)));
  const layers=[];
  function stroke(a,b,width,color){
   ctx.strokeStyle=color;ctx.lineWidth=width*unit;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  }
  function oval(pt,x,y,color,angle=0){
   ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(pt[0],pt[1],x*unit,y*unit,angle,0,Math.PI*2);ctx.fill();
  }
  function limb(a,b,width,dark,light){
   stroke(a,b,width+.03,'#14151e');stroke(a,b,width,dark);
   const shift=v=>[v[0]-.036*unit,v[1]-.023*unit];stroke(shift(a),shift(b),width*.78,light);
  }
  const feet=[],hand=[],shoulder=[],waist=project(rig.origin);
  for(const j of rig.legs){
   const hip=project(j.hip),k=project(j.knee),ankle=project(j.ankle),shoe=transform(j.foot,j.angle);
   const foot=(y,z)=>project(shoe(xyz(0,y,z)));
   feet.push(foot(.16,.31));
   layers.push([Math.min(waist[2]-.04,(k[2]+ankle[2])/2),()=>{
    limb(hip,k,.46,'#333443','#545569');limb(k,ankle,.42,'#2a2b3b','#47485c');
    stroke(foot(.12,-.1),foot(.12,.37),.28,'#9699a6');stroke(foot(.18,-.1),foot(.18,.37),.29,'#fafaf5');
    stroke(foot(.22,0),foot(.22,.15),.12,'#b8bdc7');oval(foot(.24,-.06),.15,.075,'#171823');
   }]);
  }
  const collar=chest(xyz(0,.73,0)),hem=chest(xyz(0,.28,0)),logo=chest(xyz(0,.47,.39));
  layers.push([waist[2]+.015,()=>{
   stroke(waist,hem,.71,'#393a4b');stroke(hem,collar,.94,'#8dbd19');stroke(hem,collar,.86,'#bcfa37');
   if(logo[2]>waist[2])for(const i of [-1,0,1])stroke(chest(xyz(i*.069-.02,.43,.4)),chest(xyz(i*.069+.025,i?.55:.61,.4)),.037,'#20212a');
  }]);
  for(const j of rig.arms){
   const sh=chest(j.shoulder),e=chest(j.elbow),wrist=chest(j.wrist);
   shoulder.push(sh);hand.push(wrist);
   layers.push([(sh[2]+e[2])/2,()=>limb(sh,e,.37,'#8dbd19','#bdff38')]);
   layers.push([(e[2]+wrist[2])/2,()=>{
    limb(e,wrist,.315,'#84b415','#b4ef30');oval(wrist,.137,.17,'#20212d');oval(wrist,.083,.11,'#404154');
   }]);
  }
  const skull=face(0,.15,.01),front=face(0,.14,.35);
  layers.push([skull[2]+.06,()=>{
   oval(skull,.413,.427,'#13151d');
   if(front[2]>skull[2]){
    oval(face(0,.112,.09),.36,.27,'#080910');
    for(const s of [-1,1]){const eye=face(s*.123,.1,.34);if(eye[2]>skull[2])oval(eye,.026,.068,'#d1ff59')}
   }
   for(const s of [-1,1]){const ear=face(s*.39,.14,.01);if(ear[2]>=skull[2]-.04){oval(ear,.108,.175,'#242633');oval(ear,.073,.128,'#b8f337');oval(ear,.055,.104,'#171822')}}
   oval(face(0,.37,0),.399,.244,'#30323e');
   if(front[2]>=skull[2]-.14){
    stroke(face(-.33,.29,.28),face(.33,.29,.28),.076,'#4e5061');stroke(face(0,.29,.27),face(0,.29,.58),.081,'#4e5061');
    for(const i of [-1,0,1])stroke(face(i*.059,.38,.33),face(i*.059+.031,.47,.33),.022,'#fff');
   }
  }]);
  layers.sort((a,b)=>a[0]-b[0]);for(const [,draw] of layers)draw();
  return {feet,hand,shoulder,hips:chest(xyz(0,.1,.31)),upper:chest(xyz(0,.61,.42)),head:front,supporting:rig.supporting};
 };
}

function enhanceWeb(){
 const mode=document.querySelector('[data-view="model"]');
 mode.lastChild.nodeValue='轻量示范';
 // A canvas with a 2D context cannot acquire a WebGL context. Swap only on success.
 function upgrade(canvas){
  const next=canvas.cloneNode(false);
  try{
   const render=buildDancer(next);canvas.replaceWith(next);return {render,next};
  }catch{return null}
 }
 const script=document.createElement('script');script.src='./engine.js';script.async=true;
 script.onload=()=>{
  const main=upgrade($('avatar'));if(!main)return;
  dancer=main.render;camGrab=null;bindAvatar();mode.lastChild.nodeValue='3D 示范';
  main.next.setAttribute('aria-label','可左右拖动旋转的 3D 舞者');
  if(detailRenderer){
   const detail=upgrade(studyCanvas);
   if(detail){detailRenderer=detail.render;studyCanvas=detail.next}
  }
  draw();paintStudy();onboarding.refresh();
 };
 document.head.append(script);
 if('serviceWorker' in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
