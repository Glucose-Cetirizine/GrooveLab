// Movement channels are in dancer-local coordinates. Positive x is the learner's
// right in the front mirror view. Each score repeats on the lesson's beat clock.
function scorePose(ex,b){
 const {id,extra:X,family}=ex,q=mod(b,8),pi=Math.PI, tau=2*pi;
 const c=Math.cos(pi*q),d=Math.cos(pi*q/2),s=Math.sin(pi*q/2),pulse=.5+.5*Math.cos(tau*q),
  even=.5+.5*c, odd=1-even,lead=.5+.5*d, other=1-lead;
 // The values are target positions at consecutive half beats (or at a chosen subdivision).
 function curve(values,rate=2,delay=0){
  const pos=mod((q-delay)*rate,values.length),i=Math.floor(pos),u=.5-.5*Math.cos(pi*(pos-i));
  return values[i]*(1-u)+values[(i+1)%values.length]*u;
 }
 const h=(...values)=>curve(values), beats=(...values)=>curve(values,1);
 const A=amps[amp][1],p={dip:.10+.78*A*pulse,shift:0,move:0,lift:0,side:1,yaw,flow:.35*Math.sin(tau*q),rock:0,delta:0,knee:0,heel:0,push:0,open:0,punch:0,reach:0,finish:0};
 // Foot coordinates: lateral offset, height above the floor, forward offset, turn, pitch.
 function foot(sign,x=0,y=0,z=0,turn=0,pitch=0){
  const k=sign>0?'right':'left';p[k+'X']=x;p[k+'Y']=y;p[k+'Z']=z;p[k+'Turn']=turn;p[k+'Pitch']=pitch;
 }
 function sideways(sign,width=.38){p.shift=sign;p.travelX=sign*width}
 const sway=h(1,1,1,0,-1,-1,-1,0);
 const lateral=h(1,.5,0,-.5,-1,-.5,0,.5);
 if(family==='isolate'){
  p.still=1;p.dip=.34;p.flow=0;
  if(X&&!['shoulderRoll','hipCircle','chest'].includes(id))p.dip=.17+.54*A*pulse;
 }
 switch(id){
  case 'doubleDip':p.dip=.12+A*h(.9,.16,.48,0);if(X)p.shift=sway;break;
  case 'pendulum':p.shift=c;if(X)p.armX=-.52*c;break;
  case 'skate':{
   const weight=h(1,1,.65,0,-1,-1,-.65,0);p.shift=weight;p.turn=.24*weight;
   for(const a of [-1,1]){const t=curve([0,1,.45,0,0,0,0,0],2,a>0?2:0);foot(a,-a*.46*t,.11*t,-.72*t,0,.24*t)}
   if(X)p.punch=-.91*weight;break;
  }
  case 'bodyRoll':p.dip=.18+A*h(.05,0,.16,.39,.75,.46,.21,.11);p.chestZ=.29*h(.35,1,0,-.45,-.25,0,0,0);p.hipZ=.29*h(0,0,.34,1,.55,0,0,0);p.lean=-.21*s+.11*d;if(X){p.push=.8*lead;p.armY=.22*lead}break;
  case 'nod':p.nod=.30*pulse;p.signal=pulse;break;
  case 'headSlide':p.headX=.167*h(1,1,0,0,-1,-1,0,0);p.signal=.5+p.headX*2.5;break;
  case 'shoulder':p.shoulders=.17*c;p.liftBoth=.17*pulse;p.signal=.5+.46*c;break;
  case 'shoulderRoll':p.liftBoth=.17*Math.sin(pi*q)+.08;p.shoulderZ=.24*c;if(X)p.dip=.14+.6*A*h(.3,0,.35,1);p.signal=.5-.45*Math.sin(pi*q);break;
  case 'chest':p.chestZ=.2*c;p.lean=.11*c;p.signal=.5+.45*c;if(X){p.open=.43*even;p.push=.47*odd;p.hug=.29*odd}break;
  case 'rib':p.chestX=.245*h(1,1,0,0,-1,-1,0,0);p.signal=.5+1.8*p.chestX;break;
  case 'hips':p.hipX=.266*h(1,.8,0,0,-1,-.8,0,0);p.chestX=-p.hipX;p.signal=.5+p.hipX*1.6;break;
  case 'hipCircle':p.hipX=.235*d;p.hipZ=.19*s*(X&&q>=4?-1:1);p.chestX=-p.hipX;p.chestZ=-p.hipZ;p.signal=.5+1.82*p.hipX;break;
  case 'heelDig':case 'toeTap':case 'cross':case 'backStep':case 'monastery':{
   const dir=h(1,.52,0,0,-1,-.52,0,0),t=Math.abs(dir);p.shift=id==='backStep'?dir:-dir;
   for(const a of [-1,1]){
    const k=Math.max(0,dir*a),rise=curve([0,1,0,0,0,0,0,.8],2,a<0?2:0);
    if(id==='heelDig')foot(a,0,.055*k+.09*rise,.57*k,0,-.35*k);
    if(id==='toeTap')foot(a,a*.41*k,.179*k+.074*rise,0,.25*a*k,.38*k);
    if(id==='cross')foot(a,-a*1.04*k,.196*rise,.72*(k+rise*.48),-a*.43*k);
    if(id==='backStep')foot(a,0,.13*rise,-.66*k);
    if(id==='monastery')foot(a,a*.24*k,.095*rise+.06*k,.21*k,a*(.53*k-.53*rise),.13*k);
   }
   if(id==='cross')p.travelX=dir*.29;
   if(id==='backStep')p.travelZ=-.25*t;
   if(X){if(id==='heelDig')p.punch=-dir;if(id==='toeTap')p.open=t*.65;if(id==='cross')p.turn=.37*dir;if(id==='backStep')p.push=.88*(1-t);if(id==='monastery')p.turn=.47*dir}
   break;
  }
  case 'kick':case 'steve':case 'ballChange':{
   const ball=id==='ballChange',steve=id==='steve';p.shift=ball?h(-1,1,-1,.95,1,-1,1,-.95):h(-1,-1,.7,1,1,1,-.7,-1);
   for(const a of [-1,1]){
    const k=(...v)=>curve(v,2,a<0?2:0);
    if(steve)foot(a,.21*a*k(0,1,0,0,0,0,0,0),k(.55,.33,0,0,0,0,0,.16),k(.39,-.53,0,0,0,0,0,.14),0,k(.1,.44,0,0,0,0,0,0));
    else foot(a,0,k(.28,ball?0:.38,0,0,0,0,0,.35),k(.84,ball?-.12:.24,0,0,0,0,0,.27),0,k(-.19,.13,0,0,0,0,0,.22));
   }
   if(X){if(ball)p.turn=-.36*d*even;else p.punch=-d;if(steve)p.open=.55*odd*(1-pulse)}break;
  }
  case 'vStep':case 'walk':{
   const v=id==='vStep',r=beats(1,1,0,0),l=beats(0,1,1,0);
   foot(1,v?.25*r:0,.14*h(0,0,0,1),r*.68-.34);foot(-1,v?-.25*l:0,.14*h(0,1,0,0),l*.68-.34);
   p.travelZ=.31*(r+l-1);p.shift=c*.78;if(X){if(v)p.open=.91*(r+l)*.5;else p.punch=-c*.85}break;
  }
  case 'heelToe':for(const a of [-1,1]){const toe=Math.max(0,-a*c),heel=Math.max(0,a*c);foot(a,-.095*c,.15*toe+.06*heel,0,c*.45-a*.14,.33*toe-.39*heel)}p.dip=.36+.28*A*pulse;if(X)p.shift=c*.9;break;
  case 'vine':{
   // The trailing shoe passes behind the support before the lead foot opens again.
   const rx=beats(-.24,-.24,.68,.68,.68,-.64,-.12,-.12),lx=beats(-.68,.64,.12,.12,.24,.24,-.68,-.68);
   foot(1,rx,.16*h(0,0,0,1,0,0,0,0,0,1,0,1,0,1,0,1),-.69*h(0,0,0,0,0,0,0,0,0,.92,1,.92,0,0,0,0));
   foot(-1,lx,.16*h(0,1,0,1,0,1,0,1,0,0,0,1,0,0,0,0),-.69*h(0,.92,1,.92,0,0,0,0,0,0,0,0,0,0,0,0));
   p.travelX=.5*(rx+lx);p.shift=beats(1,-1,1,1,-1,1,-1,-1)*.62;
   if(X){p.push=even;p.reach=even*(q<4?1:-1)}break;
  }
  case 'slide':case 'bart':{
   const glide=id==='slide', l=h(-.61,glide?-.18:.05,.13,-.26,-.61,-.61,-.61,-.61),r=h(.61,.61,.61,.61,.61,glide?.18:-.05,-.13,.26);
   foot(1,r,glide?0:.13*h(0,0,0,0,0,0,0,1));foot(-1,l,glide?0:.13*h(0,0,0,1,0,0,0,0));
   p.shift=sway;p.travelX=(r+l)*.46;p.lean=glide?0:.16*even;
   if(X){p.reach=glide?curve([1,0,-1,0],1,.5):d;p.push=Math.abs(p.reach);p.armX=.24*p.reach}break;
  }
  case 'pivot':p.yaw+=pi/2*h(.48,.77,1,.86,.48,.22,0,.22);foot(1,0,.17*h(0,0,0,1),0,.34*d);foot(-1,0,.17*h(0,1,0,0),0,-.34*d);p.shift=c*.64;if(X)p.push=beats(.3,1,.3,0);break;
  case 'box':{
   const z=beats(1,1,0,0),x=h(1,1,1,.5,0,0,0,.5);
   foot(1,-1.02*x,.18*h(0,0,0,1),.77*z+.33*h(0,0,0,1),-.36*x);foot(-1,0,.14*h(0,1,0,0),-.42*beats(0,1,1,0));p.travelX=-.52*x;p.shift=.62*c;if(X)p.turn=-.45*x;break;
  }
  case 'pas':{
   for(const a of [-1,1]){
    const k=(...v)=>curve(v,2,a<0?2:0);
    foot(a,-a*k(.99,.99,.24,.24,.24,-.13,-.13,.31),k(0,0,0,0,.13,0,0,.17),k(-.73,-.73,.37,.37,.37,0,0,-.5));
   }
   p.travelX=-.43*h(1,1,0,0,-1,-1,0,0);p.shift=h(1,-1,1,1,-1,1,-1,-1)*.62;
   if(X){p.push=odd;p.reach=s*.62}break;
  }
  case 'half':p.dip=.1+.86*A*even;if(X)p.shift=d;break;
  case 'fast':p.dip=.16+.48*A*(.5+.5*Math.cos(2*tau*q));if(X)p.push=even;break;
  case 'backbeat':p.dip=.11+A*pulse*(.32+.57*odd);if(X){p.armY=.5-.66*odd*pulse;p.push=.37}break;
  case 'off':p.dip=.12+.56*A*pulse;if(X)p.punch=Math.sin(pi*q)*(1-pulse);else p.push=1-pulse;break;
  case 'sync':{const hit=h(1,0,.18,1,0,0,1,0);p.dip=.12+.78*A*hit;if(X)p.push=hit;break}
  case 'stop':{
   const freeze=mod(q,4)>=2;if(freeze){p.flow=0;p.dip=.1+.78*A;p.finish=1}if(X)p.open=h(0,0,0,0,1,1,1,1);break;
  }
  case 'levels':{const low=beats(0,0,1,1);p.dip=.13+.44*low+.39*A*pulse;if(X)p.open=.68*(1-low);break}
  case 'swing':{const t=mod(q,1),w=t<2/3?t*.75:.5+(t-2/3)*1.5;p.dip=.1+.82*A*(.5+.5*Math.cos(tau*w));if(X)p.turn=-.33*c;break}
  case 'runner':case 'rabbit':{
   const run=id==='runner';
   for(const a of [-1,1]){
    const k=(...v)=>curve(v,2,a<0?1:0);
    if(run)foot(a,-.105*a,k(0,0,0,.51),k(.52,-.04,-.57,.24),-.17*a,k(0,0,0,.2));
    else foot(a,-.058*a,k(.32,.41,0,0),k(-.66,.31,.18,-.11),0,k(.63,.19,0,0));
   }
   p.shift=run?.88*h(1,1,-1,-1):.88*h(-1,-1,1,1);p.lean=run?.08:-.13;
   if(X){if(run)p.punch=-.94*h(.55,-1,-.55,1);else p.push=pulse}break;
  }
  case 'cabbage':p.push=.59;p.armX=.58*c;p.armZ=.38*Math.sin(pi*q);p.hug=.13;if(X)p.shift=c;break;
  case 'reebok':p.push=pulse;p.reach=pulse*sway;p.turn=.42*p.reach;if(X){p.shift=-.8*sway;for(const a of [-1,1]){const t=Math.max(0,a*p.reach);foot(a,a*.32*t,.09*t,0,0,.19*t)}}break;
  case 'dougie':p.shift=lateral;p.tilt=-.15*lateral;p.turn=.48*h(.38,1,0,0,-.38,-1,0,0);if(X)p.brush=h(.7,1,0,0,-.7,-1,0,0);break;
  case 'wop':p.armX=.57*c;p.armY=.35;p.push=.36;p.turn=.35*c;if(X){p.tilt=.21*c;p.shift=-.67*c}break;
  case 'smurf':p.punch=c;if(X)p.rock=pulse*1.4-.66;break;
  case 'biz':p.shift=h(1,1,-.25,0,-1,-1,.25,0);for(const a of [-1,1])foot(a,a*.29*Math.max(0,a*d),.29*Math.max(0,-a*s)*(1-pulse),0);if(X)p.waveArm=d;break;
  case 'prep':p.turn=.48*c;p.lean=-.22*pulse;if(X){p.armX=.46*c;p.push=.38;p.armY=.28}break;
 }
 return p;
}
