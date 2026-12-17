// Both renderers use the same joint coordinates, framing and half-beat poses.
function framing(w,h,crop){
  const narrow=w<610&&!inClass;
  const frame={main:[1.83,narrow?4.98:4.61,3.8],full:[1.83,4.42,3.65],feet:[.94,2.53,2.86],hips:[1.53,2.40,2.8],upper:[2.32,2.82,3.52]}[crop];
  return {center:frame[0],span:Math.max(frame[1],frame[2]*h/w),top:crop==='main'&&narrow?.535:.5};
}
function joints(p){
 const V=(x,y,z)=>({x,y,z});
 function mix(a,b,t){a.x+=(b.x-a.x)*t;a.y+=(b.y-a.y)*t;a.z+=(b.z-a.z)*t;return a}
 const {dip,shift,move,lift,side,flow,rock,delta,knee,heel,push,open,punch,reach,asymmetric}=p;

 const y=1.99-.339*dip-.051*Math.abs(shift),x=.29*shift+.255*move+(p.travelX||0)+(p.hipX||0);
 const zBase=-.156*dip+.16*rock+(p.travelZ||0)+(p.hipZ||0),natural=p.still?0:1;
 const origin=V(x+.35*(p.chestX||0),y,zBase+.35*(p.chestZ||0));
 const torso=V(.055+.144*dip*natural+rock*.19+(p.lean||0)+(p.chestZ||0)*.81,.03+shift*.17+reach*.22+(p.turn||0),-.045*natural-.048*shift+.026*flow+(p.tilt||0)-(p.chestX||0)*.81);
 const head=V(-.035+flow*.063-rock*.074+(p.nod||0)-(p.chestZ||0)*.81,.1-.16*shift-(p.turn||0)*.6,.037*natural+.047*flow+(p.chestX||0)*.81);
 const legs=[],arms=[];
 for(const s of [-1,1]){let step=s===side?lift:0,raise=s===side?knee:0,tap=s===side?heel:0;
  let fx=s*(.47+delta)+.57*move+(s===side?s*.06*lift:0),fz=s*.065+.08*step+.37*raise+.51*tap;
  const key=s>0?'right':'left',dy=p[key+'Y']||0;
  fx+=p[key+'X']||0;fz+=p[key+'Z']||0;
  const foot=V(fx,.119*step+.58*raise+.048*tap+dy,fz);
  const angle=V(-step*.09+raise*.20-tap*.34+(p[key+'Pitch']||0),s*.22-.045*shift+(p[key+'Turn']||0),0);
  let hip=V(x+s*.254,y+.066,zBase+.013*dip),a=V(fx,.26+foot.y,fz),k=mix({...hip},a,.514);
  const d2=(hip.x-a.x)**2+(hip.y-a.y)**2+(hip.z-a.z)**2;
  let z=Math.sqrt(Math.max(.018,.87*.87-d2*.25));k.z+=z*.965;k.x+=s*(.065+.126*dip);k.y+=dip*.028+.215*raise+.38*dy;
  legs.push({hip,knee:k,ankle:a,foot,angle});
 }
 for(const s of [-1,1]){let turn=(1+s*shift)*.5;let ext=asymmetric&&s<0?0:open, thrust=Math.max(0,s*punch),back=Math.max(0,-s*punch);
  let sh=V(s*.483,.70,0),e=V(s*(.685+.123*dip+.27*ext),.20+.08*dip+s*.087*flow+.31*push+.32*thrust+.48*ext,-.022+.157*dip+s*.058+.36*push+.34*thrust-.22*back),
  w=V(s*(.604-.145*dip+s*.038*flow+.72*ext-.13*push)+.37*reach,-.266+.197*dip+turn*.13+s*.083*flow+.72*push+.86*thrust+1.30*ext,.228+.298*dip+.063*s-.18*s*shift+.58*push+.32*thrust-.56*back-.17*ext);
  const rise=(p.liftBoth||0)+s*(p.shoulders||0),forward=p.shoulderZ||0;
  sh.y+=rise;sh.z+=forward;e.y+=rise;e.z+=forward;w.y+=rise;w.z+=forward;
  w.x+=(p.armX||0)-s*(p.hug||0);e.x+=.58*(p.armX||0);w.z+=p.armZ||0;e.z+=.55*(p.armZ||0);
  w.y+=p.armY||0;e.y+=.48*(p.armY||0);
  const brush=Math.max(0,s*(p.brush||0)),sweep=Math.max(0,s*(p.waveArm||0));
  mix(w,V(s*.46,1.48,.29),brush);mix(e,V(s*.92,.96,.31),brush);
  mix(w,V(s*1.29,1.19,.29),sweep);mix(e,V(s*.98,.74,.32),sweep);
  arms.push({shoulder:sh,elbow:e,wrist:w});
 }
 return {origin,torso,head,legs,arms,supporting:shift>.25?1:shift<-.25?-1:0};
}
