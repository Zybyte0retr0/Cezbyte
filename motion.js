/* Cezbyte: independent Canvas renderer. Continuous geometry, no white mesh seams. */
(function(g){
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t;
const cache=new WeakMap();
function line(ctx,x1,y1,x2,y2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function ring(ctx,r,flat,ang,front,bright,phase,error){
 const ca=Math.cos(ang),sa=Math.sin(ang),point=(a,rad)=>[Math.cos(a)*rad*ca-Math.sin(a)*rad*flat*sa,Math.cos(a)*rad*sa+Math.sin(a)*rad*flat*ca];
 const start=front?0:Math.PI,end=start+Math.PI,w=bright?11:12;
 function shape(delta=0){ctx.beginPath();for(let i=0;i<=88;i++){let p=point(lerp(start,end,i/88),r+w/2+delta);i?ctx.lineTo(...p):ctx.moveTo(...p)}for(let i=88;i>=0;i--)ctx.lineTo(...point(lerp(start,end,i/88),r-w/2+delta));ctx.closePath()}
 const x=Math.cos(phase)*r,y=Math.sin(phase)*r*.65;const grad=ctx.createLinearGradient(-x,-y,x,y);
 if(bright){grad.addColorStop(0,error?'#b91f10':'#fff128');grad.addColorStop(.35,error?'#ff5727':'#ffc20a');grad.addColorStop(.65,'#ff6606');grad.addColorStop(1,'#f42105')}else{grad.addColorStop(0,'#111114');grad.addColorStop(.3,'#302d31');grad.addColorStop(.53,'#242328');grad.addColorStop(.82,'#101014');grad.addColorStop(1,'#08080b')}
 ctx.save();shape();ctx.fillStyle=grad;if(bright){ctx.shadowColor=error?'#ff2c10':'#ff980c';ctx.shadowBlur=front?7:5;}ctx.fill();ctx.shadowBlur=0;ctx.clip();
 // continuous material shading, not a wireframe or a collection of polygon edges
 const shade=ctx.createLinearGradient(0,-r,0,r);shade.addColorStop(0,'#ffb94a19');shade.addColorStop(.45,'#00000000');shade.addColorStop(1,'#00000048');ctx.fillStyle=shade;ctx.fillRect(-100,-100,200,200);ctx.restore();
}
function body(ctx,error){const rim=ctx.createRadialGradient(-12,-17,18,0,0,53);rim.addColorStop(0,'#39373c');rim.addColorStop(.44,'#252429');rim.addColorStop(.76,'#100f13');rim.addColorStop(.89,'#171014');rim.addColorStop(.96,error?'#6c190e':'#5e2507');rim.addColorStop(1,error?'#f04119':'#f5a128');ctx.beginPath();ctx.arc(0,0,53,0,TAU);ctx.fillStyle=rim;ctx.fill();ctx.save();ctx.clip();const light=ctx.createRadialGradient(-21,-29,0,-21,-29,31);light.addColorStop(0,'#77665038');light.addColorStop(.36,'#554d4930');light.addColorStop(1,'#00000000');ctx.fillStyle=light;ctx.fillRect(-53,-53,106,106);const warm=ctx.createRadialGradient(21,56,0,21,56,49);warm.addColorStop(0,'#ff780755');warm.addColorStop(1,'#ff5e0000');ctx.fillStyle=warm;ctx.fillRect(-53,-53,106,106);ctx.restore()}
function eye(ctx,x,y,open,blink,err,lookX,lookY){ctx.save();ctx.translate(x+lookX*11,y+lookY*10);ctx.scale(1+Math.sign(x)*lookX*.10,Math.max(.11,blink));ctx.fillStyle='#ffdc33';ctx.shadowColor='#ff9a09';ctx.shadowBlur=8;const w=13,h=8;ctx.beginPath();if(open>.04){ctx.ellipse(0,-open*1.4,lerp(w,5.8,open),lerp(2,9.5,open),err?x*.019:0,0,TAU);ctx.fill()}else{ctx.moveTo(-w,4);ctx.bezierCurveTo(-w,-11,w,-11,w,4);ctx.bezierCurveTo(w,6,4,-4,0,-4);ctx.bezierCurveTo(-4,-4,-w,6,-w,4);ctx.fill()}ctx.restore()}
function cube(ctx,c,opacity){ctx.save();ctx.globalAlpha=opacity;ctx.lineCap='round';ctx.lineJoin='round';const p=[];for(let i=0;i<16;i++){let x=i&1?1:-1,y=i&2?1:-1,z=i&4?1:-1,w=i&8?1:-1;const a=c*.85,b=c*.53;[x,w]=[x*Math.cos(a)-w*Math.sin(a),x*Math.sin(a)+w*Math.cos(a)];[y,z]=[y*Math.cos(b)-z*Math.sin(b),y*Math.sin(b)+z*Math.cos(b)];const q=2.9/(3.5-w)*3.2/(4.4-z);p.push([x*q*48,y*q*48,z])}ctx.shadowColor='#ff8508';ctx.shadowBlur=6;for(let i=0;i<16;i++)for(let j=0;j<4;j++){let k=i^(1<<j);if(i<k){ctx.strokeStyle=j===3?'#ff4d13':'#ffc02d';ctx.lineWidth=j===3?2:2.3;line(ctx,...p[i].slice(0,2),...p[k].slice(0,2))}}ctx.restore()}
function spark(ctx,x,y,size,alpha){ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#ffc32a';ctx.shadowColor='#ff9808';ctx.shadowBlur=5;ctx.beginPath();ctx.moveTo(x,y-size);ctx.quadraticCurveTo(x+1,y-1,x+size,y);ctx.quadraticCurveTo(x+1,y+1,x,y+size);ctx.quadraticCurveTo(x-1,y+1,x-size,y);ctx.quadraticCurveTo(x-1,y-1,x,y-size);ctx.fill();ctx.restore()}
function badge(ctx,x,y,kind,c){ctx.save();ctx.translate(x,y);ctx.scale(1+.045*Math.sin(c*4),1+.045*Math.sin(c*4));const col=kind==='error'?'#ff431d':'#ffc22c';ctx.strokeStyle=col;ctx.fillStyle='#241507ed';ctx.shadowColor=col;ctx.shadowBlur=6;ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(-11,-12,22,22,7);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle=col;ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(kind==='error'?'×':'!',0,-1);ctx.restore()}
function code(ctx,c,a){ctx.save();ctx.globalAlpha=a;ctx.translate(48,34+Math.sin(c*2)*1.7);ctx.rotate(-.12);ctx.fillStyle='#24170bea';ctx.strokeStyle='#d99525';ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(-25,-13,50,26,5);ctx.fill();ctx.stroke();ctx.strokeStyle='#61e6ff';ctx.lineWidth=2;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(-7,-5);ctx.lineTo(-13,0);ctx.lineTo(-7,5);ctx.moveTo(7,-5);ctx.lineTo(13,0);ctx.lineTo(7,5);ctx.moveTo(3,-7);ctx.lineTo(-3,7);ctx.stroke();ctx.globalAlpha*=.35+.65*(Math.sin(c*6)+1)/2;ctx.fillStyle='#61e6ff';ctx.fillRect(18,-4,2,8);ctx.restore()}
const WAKE_MS=2600, SLEEP_MS=90000;
// The stretch is a single, time-based pose, not a repeating loop. Smoothstep
// interpolation gives zero velocity at each pose boundary and a gentle rebound.
function wakePose(t,still=false){
 if(still)return {sx:1,sy:1,tilt:0,lift:0,spread:0,blink:1,open:0};
 const frames=[
 [0,1,1,0,0,0,.15,0],
 [.30,1.055,.92,-.025,2,-1,.23,0],
 [.95,.89,1.17,-.105,-4,2,.72,.32],
 [1.18,.89,1.17,-.105,-4,2,.94,.45],
 [1.72,1.035,.955,.035,1,0,1,.12],
 [2.02,1,1,0,0,0,1,0],
 [2.13,1,1,0,0,0,.12,0],
 [2.30,1,1,0,0,0,1,0],
 [2.60,1,1,0,0,0,1,0]];
 t=clamp(Number.isFinite(t)?t:0,0,WAKE_MS/1000);let i=1;while(i<frames.length-1&&t>frames[i][0])i++;const a=frames[i-1],b=frames[i],u=smooth((t-a[0])/(b[0]-a[0]));const v=a.slice(1).map((x,j)=>lerp(x,b[j+1],u));return {sx:v[0],sy:v[1],tilt:v[2],lift:v[3],spread:v[4],blink:v[5],open:v[6]};
}
function restMode(snapshot,{now,lastInput,wakeUntil=0,locating=false}){
 if(snapshot.alert||snapshot.state!=='idle')return snapshot.state;
 if(locating||snapshot.busy||snapshot.browserActive||snapshot.subagents>0)return 'idle';
 if(now<wakeUntil)return 'waking';return now-lastInput>=SLEEP_MS?'sleep':'idle';
}
// Expressões desenhadas no mesmo espaço de 192 px do mascote.
// As curvas usam segundos desde a mudança de pose, independentemente do FPS.
function pulse(t,start,peak,release,end){
 return smooth((t-start)/(peak-start))*(1-smooth((t-release)/(end-release)));
}
function pose(mode,t,still,direction){
 const v={tilt:0,lift:0,squeeze:0,spread:0,wink:0,love:0,focus:0,cheer:0};
 if(still){
   if(mode==='working')v.focus=1;
   return v;
 }
 switch(mode){
   case 'wink': {
     v.wink=pulse(t,.08,.23,.44,.68);
     v.tilt=-.14*pulse(t,0,.24,.36,.86);
     v.lift=-3*v.wink;
     break;
   }
   case 'heart':
     v.love=pulse(t,0,.18,1.02,1.36);
     v.squeeze=.055*v.love*Math.sin(t*12);
     v.lift=-5*v.love;
     v.tilt=.12*Math.sin(t*5)*v.love;
     break;
   case 'turbo':
     v.tilt=direction*.21;
     v.squeeze=.045*Math.abs(direction);
     v.spread=-3*Math.abs(direction);
     break;
   case 'landing':
     v.squeeze=.12*pulse(t,0,.08,.09,.22)-.065*pulse(t,.14,.26,.28,.52);
     v.lift=3*pulse(t,0,.08,.09,.2)-5*pulse(t,.15,.27,.29,.52);
     break;
   case 'thinking':
     v.tilt=-.12*Math.sin(t*2.4);
     break;
   case 'working':
     v.focus=smooth(t/.18);
     v.lift=.9*Math.sin(t*13);
     break;
   case 'inspecting':
     v.tilt=.1*Math.sin(t*3);
     break;
   case 'success':
     v.cheer=pulse(t,.04,.3,.6,1.16);
     v.squeeze=.09*pulse(t,0,.09,.1,.22)-.05*pulse(t,.11,.22,.28,.44)+.06*pulse(t,.46,.54,.57,.8);
     v.lift=-10*pulse(t,.1,.31,.35,.56)-4*pulse(t,.55,.68,.72,.95);
     v.spread=3*v.cheer;
     break;
   case 'error':
     v.tilt=.115*Math.sin(t*32)*pulse(t,0,.07,.24,.6);
     break;
   case 'notification':
     v.lift=-6*Math.abs(Math.sin(t*8))*pulse(t,0,.12,.42,.84);
     break;
 }
 return v;
}
function heart(ctx,x,y,size){
 ctx.save();ctx.translate(x,y);ctx.scale(size,size);
 ctx.shadowBlur=8;ctx.shadowColor='#ff4460';ctx.fillStyle='#ff607d';
 ctx.beginPath();ctx.moveTo(0,9);
 ctx.bezierCurveTo(-18,-4,-6,-13,0,-5);
 ctx.bezierCurveTo(6,-13,18,-4,0,9);
 ctx.fill();ctx.restore();
}
function expression(ctx,x,y,opening,blink,error,lookX,lookY,v,sleep){
 const wink=x>0?v.wink:0;
 if(v.love>.02){
   heart(ctx,x+lookX*7,y+lookY*6,1.15*v.love);
   if(v.love>=.99)return;
 }
 if(v.focus||wink||error||sleep>.1){
   ctx.save();
   ctx.translate(x+lookX*11,y+lookY*9);
   ctx.lineJoin='round';ctx.lineCap='round';
   ctx.shadowBlur=8;ctx.shadowColor=error?'#ff4700':'#ff9800';
   ctx.strokeStyle=error?'#ffad54':'#ffda39';ctx.lineWidth=4.5;
   const sign=Math.sign(x);
   if(error){
     ctx.beginPath();ctx.moveTo(sign*8,-7);ctx.lineTo(-sign*8,0);ctx.lineTo(sign*8,7);ctx.stroke();
   }else{
     const curve=-8+8*v.focus+14*sleep+14*wink;
     ctx.rotate(-sign*v.focus*.32);
     ctx.scale(1-.22*v.focus,blink);
     ctx.beginPath();ctx.moveTo(-11,-curve*.4);ctx.quadraticCurveTo(0,curve*1.5,11,-curve*.4);ctx.stroke();
   }
   ctx.restore();
 }else{
   ctx.save();ctx.globalAlpha*=1-v.love;
   eye(ctx,x,y,opening,blink,false,lookX,lookY);ctx.restore();
 }
}
function magnifier(ctx,c){
 const x=29+12*Math.sin(c*3),y=22+6*Math.cos(c*3);
 ctx.save();ctx.translate(x,y);ctx.lineCap='round';
 ctx.lineWidth=7;ctx.strokeStyle='#60dcfc';line(ctx,15,15,29,29);
 ctx.beginPath();ctx.arc(0,0,20,0,TAU);ctx.fillStyle='#124961ab';ctx.fill();
 ctx.lineWidth=3.5;ctx.stroke();
 ctx.beginPath();ctx.arc(0,0,14,3.4,4.55);ctx.strokeStyle='#c6faff';ctx.lineWidth=2;ctx.stroke();ctx.restore();
}
function check(ctx,t,still){
 const progress=still?1:smooth((t-.12)/.3);
 if(!progress)return;
 ctx.save();ctx.translate(55,-57);ctx.scale(progress,progress);
 ctx.shadowColor='#17261d';ctx.shadowBlur=6;ctx.lineCap='round';ctx.lineJoin='round';
 ctx.lineWidth=5;ctx.strokeStyle='#59f5b7';
 ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(-4,8);ctx.lineTo(13,-12);ctx.stroke();ctx.restore();
}
function accents(ctx,mode,v,t,c,still,direction){
 if(mode==='inspecting')magnifier(ctx,c);
 if(mode==='success'){
   check(ctx,t,still);
   if(v.cheer)for(let i=0;i<9;i++){
     const a=i*TAU/9+.21,r=54+31*smooth((t-.08)/.8);
     spark(ctx,Math.cos(a)*r,Math.sin(a)*r*.88,3+i%3,v.cheer);
   }
 }
 if(mode==='heart'||mode==='wink'){
   const strength=mode==='heart'?v.love:v.wink;
   spark(ctx,54,-53,7,strength);spark(ctx,69,-40,4,strength);
   if(v.love)spark(ctx,-60,42,6,v.love);
 }
 if(mode==='turbo'&&Math.abs(direction)>.15&&!still){
   ctx.save();ctx.scale(Math.sign(direction),1);ctx.globalAlpha=Math.abs(direction);
   ctx.lineCap='round';ctx.lineWidth=3;ctx.strokeStyle='#ffcb34';
   for(let i=-1;i<=1;i++){
     const x=-88+5*Math.cos(c*16+i);
     line(ctx,x,i*10,x+24-Math.abs(i)*7,i*10);
   }
   ctx.restore();
 }
 if((mode==='error'||mode==='notification')&&!still&&t<.9){
   ctx.save();ctx.globalAlpha=pulse(t,0,.08,.45,.9);ctx.translate(-52,-45);
   ctx.strokeStyle=mode==='error'?'#ff6435':'#ffdb34';ctx.lineCap='round';ctx.lineWidth=4;
   for(let i=0;i<3;i++){ctx.rotate(.52);line(ctx,-12,0,-21,0)}
   ctx.restore();
 }
}
function draw(ctx,{direction=0,mode='idle',t=0,clock=0,lookX=0,lookY=0,still=false}){const c=still?0:clock;let s=cache.get(ctx);if(!s){s={last:-Infinity,busy:0,sleep:0,open:0,error:0,make:0,code:0};cache.set(ctx,s)}const dt=c-s.last;s.last=c;const k=still||dt<0||dt>.25?1:1-Math.exp(-dt*7);const set=(n,v)=>s[n]=lerp(s[n],v,k);set('busy',['working','thinking','processing','making'].includes(mode)?1:0);set('sleep',mode==='sleep'?1:0);set('open',['surprise','error','thinking','inspecting','turbo'].includes(mode)?1:0);set('error',mode==='error'?1:0);set('make',mode==='making'?1:0);set('code',mode==='working'?1:0);const p=c*.55+s.busy*.36*Math.sin(c*2.2);const wake=mode==='waking'?wakePose(t,still):wakePose(WAKE_MS/1000,true);
 const v=pose(mode,t,still,direction);
 if(!still&&mode==='working'){lookX=.34*Math.sin(t*4.1);lookY=.15;}
 if(!still&&mode==='thinking'){lookX=.4*Math.sin(t*2.4);lookY=-.42;}
 if(!still&&mode==='inspecting'){lookX=.45*Math.sin(t*3);lookY=.38;}
 ctx.save();ctx.translate(96,96);ctx.translate(0,Math.sin(c*2.15)*(2.8+s.busy*1.4)*(1-s.sleep)+s.sleep*4+v.lift);ctx.rotate(Math.sin(c*1.25)*.035+v.tilt+lookX*.065);const breathe=1+Math.sin(c*2)*.014;ctx.translate(0,wake.lift);ctx.rotate(wake.tilt);ctx.scale(breathe*wake.sx*(1+v.squeeze),breathe*wake.sy*(1-v.squeeze));
 if(s.make>.01)cube(ctx,c,s.make);if(s.make<.99){ctx.save();ctx.globalAlpha=(1-s.make)*(1-s.sleep*.23);ctx.scale(1-s.make*.32,1-s.make*.32);const a=-.96+Math.sin(p*.77)*.13,b=.31+Math.sin(p*.68+1)*.12,flat1=.41+Math.sin(p*.65)*.10,flat2=.42+Math.sin(p*.72+1)*.11;
 ring(ctx,77+wake.spread+v.spread,flat1,a,false,false,p, false);ring(ctx,77+wake.spread+v.spread,flat2,b,false,true,p*.56+1.1,s.error>.5);body(ctx,s.error>.5);
 const blinkPhase=(c+1.3)%5.1,blink=still||mode==='heart'||mode==='wink'?1:1-.92*Math.exp(-(((blinkPhase-2.6)/.085)**2));const close=mode==='waking'?wake.blink:lerp(blink,1,s.sleep),opening=mode==='waking'?wake.open:s.open;
 for(const x of [-21,21])expression(ctx,x,4,opening,close,s.error>.5,lookX,lookY,v,s.sleep);
 ring(ctx,77+wake.spread+v.spread,flat2,b,true,true,p*.56+1.1,s.error>.5);ring(ctx,77+wake.spread+v.spread,flat1,a,true,false,p,false);ctx.restore()}
 if(s.code>.015)code(ctx,c,s.code);if(mode==='thinking'){for(let i=0;i<3;i++){ctx.globalAlpha=.35+.65*(Math.sin(c*4-i*.8)+1)/2;ctx.fillStyle='#ffcb32';ctx.beginPath();ctx.arc(30+i*11,-65+Math.sin(c*4-i)*2,2.6,0,TAU);ctx.fill()}ctx.globalAlpha=1}
 if(mode==='processing'){ctx.save();ctx.strokeStyle='#ffab22';ctx.lineWidth=3;ctx.lineCap='round';ctx.globalAlpha=.8;ctx.beginPath();ctx.arc(0,0,82,c*2,c*2+1.1);ctx.stroke();ctx.restore()}
 if(mode==='sleep'){ctx.fillStyle='#dca134';ctx.font='bold 12px system-ui';for(let i=0;i<3;i++){ctx.globalAlpha=.4+.5*(Math.sin(c*2-i)+1)/2;ctx.fillText('z',40+i*10,-48-i*9)}ctx.globalAlpha=1}
 if(mode==='error'||mode==='notification')badge(ctx,62,-57,mode,c);accents(ctx,mode,v,t,c,still,direction);
 if(mode==='surprise'){spark(ctx,57,-62,6,1);spark(ctx,73,-49,4,.8)}ctx.restore()}
 // Normalize the cursor vector; soften the turn near the mascot, preserve direction far away.
 function gaze(pointer,rect,enabled=true){if(!pointer||!enabled)return {x:0,y:0};const dx=pointer.x-rect.left-rect.width/2,dy=pointer.y-rect.top-rect.height/2,d=Math.hypot(dx,dy),scale=Math.max(d,Math.max(45,rect.width*.68));return {x:dx/scale,y:dy/scale};}
 // A click acknowledges an actual pending alert, never an active job.
 function clickAction(snapshot,locating=false){
   const a=snapshot?.alert;
   if(a&&!a.read&&['error','limit','success','notification'].includes(a.kind))return 'ack';
   if(locating)return 'stop-location';
   if(snapshot?.busy||snapshot?.browserActive||['working','thinking','making','processing'].includes(snapshot?.state))return 'ignore';
   return 'panel';
 }
 g.CezMotion={draw,pose,gaze,clickAction,wakePose,restMode,WAKE_MS,SLEEP_MS};
})(globalThis);
