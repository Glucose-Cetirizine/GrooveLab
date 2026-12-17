
function buildDancer(canvas){
 const T=THREE, PI=Math.PI, V=(x,y,z)=>new T.Vector3(x,y,z), up=V(0,1,0);
 const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'}); renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
 canvas.dataset.renderer='webgl';
 const scene=new T.Scene(), cam=new T.OrthographicCamera(-3,3,2,-2,.05,50);cam.position.set(0,2.9,9);cam.lookAt(0,1.83,0);
 function group(p,x=0,y=0,z=0){const m=new T.Group();m.position.set(x,y,z);p.add(m);return m}
 function mat(c,r=.72,m=.06){return new T.MeshStandardMaterial({color:c,roughness:r,metalness:m})}
 const ink=mat(0x151622),blk=mat(0x090a10,.44,.25),visor=mat(0x060711,.20,.42),grey=mat(0x333443),pant=mat(0x323343,.92),patch=mat(0x474859),seam=mat(0x1e202d),lime=mat(0xb1f725,.68),fold=mat(0x78a80d),light=mat(0xeeeeeb),shade=mat(0xb6b7c0),chrome=mat(0x909aae,.33,.68),rubber=mat(0x101117),led=new T.MeshBasicMaterial({color:0xd0ff51}),milk=new T.MeshBasicMaterial({color:0xffffff});
 function add(p,g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m); o.position.set(x,y,z);p.add(o);return o}
 const sphere=new T.SphereGeometry(1,34,22),cube=new T.BoxGeometry(1,1,1);
 function ball(p,m,x,y,z,w,h=w,d=w){let s=add(p,sphere,m,x,y,z);s.scale.set(w,h,d);return s}
 function box(p,m,x,y,z,w,h,d){let s=add(p,cube,m,x,y,z);s.scale.set(w,h,d);return s}
 function tube(p,m,r,h,x,y,z){return add(p,new T.CylinderGeometry(r,r,h,32),m,x,y,z)}
 function lathe(p,m,points,sx=1,sz=1){let a=add(p,new T.LatheGeometry(points.map(([y,x])=>new T.Vector2(x,y)),44),m);a.scale.set(sx,1,sz);return a}
 function ring(p,m,x,y,z,r,t,sx=1,sz=1){let s=add(p,new T.TorusGeometry(r,t,9,44),m,x,y,z);s.rotation.x=PI/2;s.scale.set(sx,sz,1);return s}
 function wire(p,m,r,points){let curve=new T.CatmullRomCurve3(points.map(x=>V(...x)));return add(p,new T.TubeGeometry(curve,20,r,7,false),m)}
 function logo(p,x,y,z,size,color){let o=group(p,x,y,z);o.rotation.z=-.12;for(let i=-1;i<=1;i++){let h=size*(i===0?1:.7);box(o,color,i*size*.34,0,0,size*.205,h,size*.05).rotation.z=-.34}return o}
 let root=group(scene),torso=group(root),head=group(torso,0,1.14,.10);
 // Oversized hoodie with a ribbed waistband, layered hood and hanging cords.
 ball(torso,seam,0,.02,0,.465,.239,.325);
 lathe(torso,light,[[-.053,0],[-.05,.48],[.045,.49],[.08,.42],[.08,0]],1,.74);
 lathe(torso,lime,[[0,0],[.012,.48],[.067,.49],[.109,.53],[.19,.52],[.21,.505],[.38,.492],[.59,.534],[.71,.557],[.795,.493],[.87,.32],[.92,.15],[.92,0]],1,.738);
 ring(torso,fold,0,.062,0,.477,.012,1,.747);ring(torso,lime,0,.106,0,.521,.012,1,.744);
 ball(torso,fold,0,.793,-.17,.50,.245,.367);ball(torso,lime,0,.85,-.19,.51,.23,.38);ring(torso,lime,0,.92,-.098,.34,.109,1.05,1.04);
 ball(torso,ink,0,.98,.04,.21,.25,.21);
 logo(torso,0,.544,.396,.181,ink);wire(torso,fold,.007,[[-.32,.25,.294],[-.216,.374,.334],[0,.385,.365],[.216,.374,.334],[.32,.25,.294]]);
 for(let s of [-1,1]){wire(torso,ink,.012,[[.1*s,.882,.26],[.14*s,.726,.391],[.146*s,.62,.39],[.155*s,.48-(s>0?.067:0),.366]]);ball(torso,blk,.155*s,.48-(s>0?.067:0),.364,.018,.036,.018)}
 // A face shield, over-ear headphones and a street cap.
 ball(head,ink,0,.15,.01,.37,.392,.358);ball(head,visor,0,.108,.065,.378,.313,.355);
 for(let s of [-1,1]){let ear=group(head,s*.366,.14,.006);ear.rotation.z=PI/2; tube(ear,rubber,.182,.128,0,0,0);tube(ear,chrome,.166,.116,0,-s*.033,0);tube(ear,ink,.142,.136,0,-s*.041,0);ring(ear,lime,0,-s*.11,0,.107,.009);
 let eye=group(head,s*.127,.104,.394);eye.rotation.y=s*.34;ball(eye,led,0,0,0,.026,.066,.015);ball(eye,milk,-.004,.02,.008,.012,.027,.009)}
 let cap=group(head,0,.28,0);cap.rotation.set(.068,-.15,-.10);
 lathe(cap,ink,[[-.01,0],[0,.412],[.09,.412],[.17,.394],[.245,.348],[.305,.262],[.34,.155],[.35,0]],1,1.01);
 ring(cap,grey,0,.028,0,.408,.008);ball(cap,blk,0,.008,.38,.409,.036,.305);ball(cap,grey,0,.018,.38,.404,.031,.300);ball(cap,grey,0,.353,0,.044,.023,.044);logo(cap,0,.16,.40,.135,light).rotation.x=-.24;
 for(let s of [-1,1]){wire(cap,grey,.006,[[0,.35,0],[s*.21,.29,.175],[s*.311,.148,.25],[s*.325,.02,.255]])}
 const legs=[],arms=[];
 for(let s of [-1,1]){
 let thigh=group(root),shin=group(root),foot=group(root);
 lathe(thigh,pant,[[0,0],[.006,.206],[.12,.25],[.32,.277],[.65,.27],[.93,.258],[1,.195],[1,0]],1,1.02);
 ball(thigh,pant,0,.09,0,.25,.265,.249);let pocket=group(thigh,.21*s,.53,.04);pocket.rotation.y=-s*.45;box(pocket,seam,0,0,0,.136,.355,.325);box(pocket,patch,s*.02,.025,0,.134,.30,.313);box(pocket,grey,s*.04,.135,0,.12,.11,.352);box(pocket,lime,.106*s,.136,0,.01,.029,.119);
 lathe(shin,pant,[[0,0],[0,.192],[.07,.222],[.17,.242],[.46,.253],[.68,.255],[.73,.273],[.81,.234],[.86,.265],[.932,.26],[.97,.212],[1,.197],[1,0]],1,1.025);
 ball(shin,pant,0,.012,0,.248,.217,.25);
 ring(shin,seam,0,.94,0,.236,.018,1,1.045);ring(shin,grey,0,.84,0,.234,.014,1,1.06).rotation.z=.1*s;
 // Layered sneakers.
 let sole=lathe(foot,light,[[.012,0],[.015,.185],[.047,.217],[.114,.22],[.14,.194],[.145,0]],1,1.88);sole.position.z=.117;let base=lathe(foot,rubber,[[.002,0],[.006,.192],[.025,.214],[.036,.214],[.036,0]],1,1.88);base.position.z=.117;
 ball(foot,light,0,.139,.19,.209,.126,.316);ball(foot,shade,0,.17,.016,.206,.153,.228);ball(foot,ink,0,.209,.18,.164,.108,.183);ball(foot,light,0,.158,.362,.174,.067,.139);ball(foot,lime,0,.134,-.167,.186,.085,.109);
 for(let i=0;i<3;i++)box(foot,light,0,.292-i*.025,.243+i*.043,.205,.022,.026).rotation.x=.44;
 for(let t of [-1,1]){wire(foot,grey,.023,[[t*.197,.169,-.008],[t*.20,.146,.114],[t*.181,.174,.25]]);box(foot,blk,t*.211,.085,.047,.013,.042,.127)}
 legs.push({s,thigh,shin,foot});
 let upper=group(torso),lower=group(torso),hand=group(torso);
 lathe(upper,lime,[[0,0],[0,.18],[.18,.211],[.45,.221],[.75,.213],[.91,.2],[1,.19],[1,0]]);ball(upper,lime,0,.09,0,.205,.356,.207);
 ball(lower,lime,0,.02,0,.204,.265,.199);
 lathe(lower,lime,[[0,0],[0,.191],[.24,.201],[.46,.212],[.67,.194],[.73,.20],[.85,.165],[.875,.134],[.98,.133],[1,.121],[1,0]]);ring(lower,fold,0,.87,0,.137,.009);ball(hand,ink,0,-.102,.01,.132,.164,.127);ball(hand,grey,-.10*s,-.07,.075,.064,.10,.057);for(let i=0;i<3;i++)ball(hand,ink,(i-1)*.068,-.203,.025,.045,.077,.063);
 arms.push({s,upper,lower,hand})}
 function lightAt(c,n,x,y,z){let l=new T.DirectionalLight(c,n);l.position.set(x,y,z);scene.add(l)}
 scene.add(new T.HemisphereLight(0xf7fbff,0xb6acbb,1.54)); lightAt(0xfffde0,2.25,-4,6,3);lightAt(0xc3bbff,1.1,5,3,1);lightAt(0xd1ff79,3.15,2,5,-4);
 function link(o,a,b){let d=V(b.x-a.x,b.y-a.y,b.z-a.z);o.position.copy(a);o.scale.y=d.length();o.quaternion.setFromUnitVectors(V(0,-1,0),d.normalize());o.rotateX(PI)}
 let ww=0,hh=0,lastCrop='';
 return function(p){let w=canvas.clientWidth,h=canvas.clientHeight;if (!w||!h)return;
 const crop=p.crop||'main';
 if(ww!==w||hh!==h||lastCrop!==crop){renderer.setSize(w,h,false);ww=w;hh=h;lastCrop=crop;
  const {center,span,top}=framing(w,h,crop);cam.position.set(0,center+1.07,9);cam.lookAt(0,center,0);
  cam.left=-span*w/h/2;cam.right=-cam.left;cam.top=span*top;cam.bottom=cam.top-span;cam.updateProjectionMatrix()}
 const rig=joints(p);
 root.rotation.y=p.yaw;
 torso.position.copy(rig.origin);torso.rotation.set(rig.torso.x,rig.torso.y,rig.torso.z);
 head.position.x=p.headX||0;head.rotation.set(rig.head.x,rig.head.y,rig.head.z);
 for(const [i,{thigh,shin,foot}] of legs.entries()){
  const j=rig.legs[i];foot.position.copy(j.foot);foot.rotation.set(j.angle.x,j.angle.y,j.angle.z);
  link(thigh,j.hip,j.knee);link(shin,j.knee,j.ankle);
 }
 for(const [i,{s,upper,lower,hand}] of arms.entries()){
  const j=rig.arms[i];link(upper,j.shoulder,j.elbow);link(lower,j.elbow,j.wrist);
  hand.position.copy(j.wrist);hand.rotation.x=-.31-p.dip*.4;hand.rotation.z=-s*.174;
 }
 renderer.render(scene,cam);
 if(crop!=='main'){
  const supporting=rig.supporting;
  function project(obj,dx,dy,dz){const pt=obj.localToWorld(V(dx,dy,dz)).project(cam);return [(1+pt.x)*.5*w,(1-pt.y)*.5*h]}
  return {supporting,head:project(head,0,.16,.4),shoulder:arms.map(a=>project(a.upper,0,0,.1)),feet:legs.map(l=>project(l.foot,0,.16,.31)),hips:project(torso,0,.1,.31),upper:project(torso,0,.61,.42),hand:arms.map(a=>project(a.hand,0,0,0))};
 }
 }
}
