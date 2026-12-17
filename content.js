(function mount(){
 if(window.top!==window||document.getElementById('cezbyte-extension-root'))return;
 // At document_start the parser may not have created the body yet.
 if(!document.body&&document.readyState==='loading'){
   const observer=new MutationObserver(ready);
   function ready(){
     if(!document.body&&document.readyState==='loading')return;
     observer.disconnect();
     document.removeEventListener('DOMContentLoaded',ready);
     mount();
   }
   observer.observe(document,{childList:true,subtree:true});
   document.addEventListener('DOMContentLoaded',ready);
   return;
 }
 const claude=location.protocol==='https:'&&(location.hostname==='claude.ai'||location.hostname.endsWith('.claude.ai')), runtime=chrome.runtime;
 const call=(msg)=>runtime.sendMessage(msg).catch(()=>null);
 let cfg={enabled:true,otherSites:true,notifications:true,size:132,reduceMotion:false},snap={state:'idle',alert:null,alerts:[]},route=location.href, lastState='idle', baseline=new WeakMap(), targets=new Map(), initial=true, seenErrors=new Set(), failedRun=false, cancelled=false, busySince=0, quietSince=0, sentActive=false, sentMode='idle',lastReport=0, sentSubagents=null, sequence=0, queued=false, lastInput=Date.now(),wakeUntil=0,orbit=null;
 const session=Math.random().toString(36).slice(2,10);const uid=()=>session+'-'+(++sequence);
 const host=document.createElement('div');host.id='cezbyte-extension-root';host.style.cssText='all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;visibility:hidden;';document.documentElement.append(host);
 const shadow=host.attachShadow({mode:'open'});shadow.innerHTML=`<style>
 :host{all:initial} *{box-sizing:border-box} #pet{position:fixed;right:18px;bottom:20px;width:132px;height:132px;pointer-events:auto;touch-action:none;cursor:grab;user-select:none;outline:none;filter:drop-shadow(0 7px 9px #0006)} #pet:active{cursor:grabbing} #pet:focus-visible{outline:2px solid #ffcd47;border-radius:24px} canvas{width:100%;height:100%;display:block;pointer-events:none} #tag{position:absolute;bottom:0;left:50%;transform:translateX(clamp(calc(4px - var(--center,50vw)), -50%, calc(100vw - var(--center,50vw) - 100% - 4px)));width:max-content;max-width:calc(100vw - 8px);white-space:nowrap;background:#141414ed;border:1px solid #ffffff22;border-radius:999px;padding:5px 9px;color:#ffd477;font:600 10px/1.1 system-ui,sans-serif;pointer-events:none;box-shadow:0 4px 18px #0003} #dot{position:absolute;top:3%;right:7%;border:1px solid #8e2516;background:#b92c16;color:#ffd76b;border-radius:50%;width:23px;height:23px;display:grid;place-items:center;font:800 14px system-ui;pointer-events:none} [hidden]{display:none!important} #panel{position:fixed;width:270px;max-width:calc(100vw - 16px);background:#151515;color:#f3f1ec;border:1px solid #ffffff25;border-radius:18px;padding:14px;box-shadow:0 14px 55px #0007;pointer-events:auto;font:13px/1.45 system-ui,sans-serif;backdrop-filter:none} #panel header{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px} #panel strong{font-size:17px;letter-spacing:-.5px} #panel small{display:block;color:#a5a5a5;margin:7px 0 0} button{font:600 12px system-ui;border:1px solid #ffffff20;border-radius:9px;background:#282828;color:#fff;padding:9px 10px;cursor:pointer} button:hover{background:#383838} #close{padding:4px 8px} #highlight{position:fixed;pointer-events:none;border:2px solid #ff493d;border-radius:10px;box-shadow:0 0 0 5px #ff493d35,0 0 23px #ff493d88} #minis{position:fixed;inset:0;pointer-events:none;overflow:visible} .mini{position:absolute;pointer-events:auto;touch-action:none;cursor:grab;user-select:none;outline:none;filter:drop-shadow(0 3px 5px #0006);animation:mini-in .24s ease-out both} .mini:active{cursor:grabbing}.mini:focus-visible{outline:2px solid #ffcd47;border-radius:14px}.mini canvas{width:100%;height:100%} .mini-more{position:absolute;background:#17120a;color:#ffd477;border:1px solid #8c641e;border-radius:999px;padding:3px 7px;font:600 11px system-ui;white-space:nowrap;pointer-events:none} @keyframes mini-in{from{opacity:0;scale:.7}to{opacity:1;scale:1}} @media(prefers-reduced-motion:reduce){.mini{animation:none}} #toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);max-width:80vw;background:#181818;color:#fff;border:1px solid #ffcf55;border-radius:10px;padding:10px 15px;font:13px system-ui;pointer-events:none} #companion{position:absolute;top:0;left:0;pointer-events:none;will-change:transform}
 #pet.paired #companion{pointer-events:auto}
 #pet.duo #tag,#peerLabel{
   position:absolute;top:calc(100% - 3px);bottom:auto!important;left:50%;
   transform:translateX(-50%);padding:2px 6px;border-radius:20px;
   font:650 10px/13px system-ui,sans-serif;white-space:nowrap;
   background:#121319f5;color:var(--ink);border:1px solid var(--line);
   box-shadow:0 2px 6px #0004;pointer-events:none
 }
 [data-provider=codex]{--ink:#86edff;--line:#46cde277}
 [data-provider=claude]{--ink:#ffc282;--line:#ff984e88}
 #pet.duo #dot{right:0;top:0;width:16px;height:16px;font-size:11px}
 </style>
 <div id="highlight" hidden></div><div id="pet" role="button" tabindex="0" aria-label="Abrir Cezbyte"><canvas id="mainCanvas" width="192" height="192"></canvas><span id="tag" hidden></span><span id="dot" hidden>!</span><div id="companion" aria-hidden="true" hidden><canvas id="peerCanvas" width="192" height="192"></canvas><span id="peerLabel"></span></div></div><div id="minis" role="group" aria-label="Mini Cezbytes"></div><section id="panel" hidden><header><strong>Cezbyte<span style="color:#ffcc51">.</span></strong><button id="close" aria-label="Fechar">×</button></header><div id="info" role="status"></div><small id="detail"></small></section><div id="toast" hidden role="status"></div>`;
 const $=id=>shadow.getElementById(id),pet=$('pet'),panel=$('panel'),can=$('mainCanvas'),ctx=can.getContext('2d');
 let lookX=0,lookY=0,pointer=null,opening=false; const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const labels={idle:'Em repouso',working:'Programando',thinking:'Pensando',making:'Criando arquivos',processing:'No navegador',inspecting:'Investigando',notification:'Limite · confira a renovação',heart:'Carinho',surprise:'Surpreso',error:'Erro detectado',success:'Concluído',sleep:'Dormindo',waking:'Despertando'};
 let pos=null,viewport=null,drag=null,toastTimer;const toast=t=>{ $('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200);};
 const companion=$('companion'),peerCtx=$('peerCanvas').getContext('2d');
 const names={claude:'Claude',codex:'Codex'};
 let duo=null;
 function focusProvider(){
   if(!snap.duo||orbit||globalThis.cezAgentMode)return null;
   if(claude)return 'claude';
   if(location.origin==='https://chatgpt.com'&&/^\/(?:codex|local)(?:\/|$)/.test(location.pathname))return 'codex';
   return 'pair';
 }
 function place(x,y){
   const s=cfg.size;
   const {left,top,right,bottom}=duo||{left:0,top:0,right:innerWidth-s,bottom:innerHeight-s};
   pet.style.left=Math.max(left,Math.min(right,x))+'px';
   pet.style.top=Math.max(top,Math.min(bottom,y))+'px';
   pet.style.right=pet.style.bottom='auto';
 }
 function resetPlace(){
   if(!duo&&!pos){
     pet.style.left=pet.style.top='auto';
     pet.style.right='18px';pet.style.bottom='20px';
     return;
   }
   const left=duo?.left||0,top=duo?.top||0;
   const right=duo?.right??(innerWidth-cfg.size),bottom=duo?.bottom??(innerHeight-cfg.size);
   const scale=(n,lo,hi,old)=>old>0?lo+n*Math.max(0,hi-lo)/old:n;
   place(pos?scale(pos.x,left,right,viewport?.w):right-12,
         pos?scale(pos.y,top,bottom,viewport?.h):bottom-10);
 }
 function syncLayout(focus=focusProvider()){
   const main=focus==='codex'?'codex':'claude';
   const peer=main==='claude'?'codex':'claude';
   const layout=focus?CezMiniLayout.duo(cfg.size,innerWidth,innerHeight,focus!=='pair'):null;
   duo=layout?{...layout,focus,main,other:peer}:null;
   pet.classList.toggle('duo',!!duo);
   pet.classList.toggle('paired',!!duo&&!duo.circle);
   companion.hidden=!duo;
   $('minis').hidden=!!duo;
   pet.style.setProperty('--pet-size',cfg.size+'px');
   pet.style.width=pet.style.height=(duo?.d||cfg.size)+'px';
   if(duo){
     pet.dataset.provider=main;
     companion.dataset.provider=peer;
     companion.style.width=companion.style.height=duo.peer+'px';
     $('peerLabel').textContent=names[peer];
   }else{
     delete pet.dataset.provider;
   }
   if(!orbit&&!drag)resetPlace();
 }
 function apply(){
   host.hidden=!cfg.enabled||(!claude&&location.protocol!=='chrome-extension:'&&!cfg.otherSites&&
     !(location.origin==='https://chatgpt.com'&&/^\/(?:codex|local)(?:\/|$)/.test(location.pathname)));
   host.style.display=host.hidden?'none':'block';
   syncLayout();
   if(host.hidden)panel.hidden=true;
 }
 function paintPeer(wall,still){
   const task=snap.duo[duo.other];
   const point=CezMiniLayout.companion(duo,clock,still);
   companion.style.transform='translate3d('+point.x+'px,'+point.y+'px,0)';
   peerCtx.clearRect(0,0,192,192);
   CezMotion.draw(peerCtx,{mode:task.state,t:Math.max(0,wall-task.since)/1000,clock:clock+.38,still});
 }
 let miniNodes=[],miniMore=null,miniCount=-1,lastMiniPaint=0,miniPositions=Object.create(null);
 const miniKeys=CezMiniLayout.keys;
 function miniPlace(node,r){const v=CezMiniLayout.position(r,innerWidth,innerHeight,node.index,miniNodes.length,miniPositions[miniKeys[node.index]]);node.box.style.width=node.box.style.height=v.d+'px';node.box.style.left=v.x+'px';node.box.style.top=v.y+'px';return v;}
 function saveMini(node){const key=miniKeys[node.index];chrome.storage.local.set({[key]:miniPositions[key]}).catch(()=>toast('Não foi possível salvar a posição.'));}
 function createMini(index){const box=document.createElement('div');box.className='mini';box.tabIndex=0;box.setAttribute('role','button');box.setAttribute('aria-label',`Mini Cezbyte ${index+1}: arraste ou use as setas para posicionar`);box.title='Arraste para posicionar';const canvas=document.createElement('canvas');canvas.width=canvas.height=128;box.append(canvas);$('minis').append(box);const node={box,index,ctx:canvas.getContext('2d'),gesture:null};
 const stop=e=>{e.stopPropagation();e.preventDefault();};
 box.addEventListener('pointerdown',e=>{if(e.button!==0||node.gesture)return;stop(e);const r=box.getBoundingClientRect();node.gesture={id:e.pointerId,x:e.clientX,y:e.clientY,grabX:e.clientX-r.left-r.width/2,grabY:e.clientY-r.top-r.height/2,moved:false,previous:miniPositions[miniKeys[index]]};box.setPointerCapture(e.pointerId);});
 box.addEventListener('pointermove',e=>{const g=node.gesture;if(!g||g.id!==e.pointerId)return;stop(e);if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>3)g.moved=true;if(!g.moved)return;const r=pet.getBoundingClientRect(),d=CezMiniLayout.size(r),x=Math.max(d/2+3,Math.min(innerWidth-d/2-3,e.clientX-g.grabX)),y=Math.max(d/2+3,Math.min(innerHeight-d/2-3,e.clientY-g.grabY));miniPositions[miniKeys[index]]=CezMiniLayout.offset(r,x,y);miniPlace(node,r);});
 function end(e,commit){const g=node.gesture;if(!g||g.id!==e.pointerId)return;stop(e);node.gesture=null;if(g.moved){if(commit)saveMini(node);else{miniPositions[miniKeys[index]]=g.previous;miniPlace(node,pet.getBoundingClientRect());}}if(box.hasPointerCapture(e.pointerId))box.releasePointerCapture(e.pointerId);}
 box.addEventListener('pointerup',e=>end(e,true));box.addEventListener('pointercancel',e=>end(e,false));box.addEventListener('lostpointercapture',e=>end(e,false));box.addEventListener('click',stop);box.addEventListener('keydown',e=>{const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!delta)return;stop(e);const r=pet.getBoundingClientRect(),v=miniPlace(node,r),step=e.shiftKey?20:6;miniPositions[miniKeys[index]]=CezMiniLayout.offset(r,v.x+v.d/2+delta[0]*step,v.y+v.d/2+delta[1]*step);miniPlace(node,r);saveMini(node);});return node;}
 function syncMinis(){const n=Math.max(0,Math.floor(Number(snap.subagents)||0));if(n===miniCount)return;miniCount=n;const wanted=Math.min(n,6);while(miniNodes.length>wanted){const node=miniNodes.pop();if(node.gesture)miniPositions[miniKeys[node.index]]=node.gesture.previous;node.gesture=null;node.box.remove();}while(miniNodes.length<wanted)miniNodes.push(createMini(miniNodes.length));if(n>6){if(!miniMore){miniMore=document.createElement('span');miniMore.className='mini-more';$('minis').append(miniMore);}miniMore.textContent='+'+(n-6);}else if(miniMore){miniMore.remove();miniMore=null;}}
 function paintMinis(now,r,still){if(!miniNodes.length)return;const paint=now-lastMiniPaint>=32;if(paint)lastMiniPaint=now;for(const node of miniNodes){miniPlace(node,r);if(!paint)continue;const {ctx,index:i}=node;ctx.setTransform(128/192,0,0,128/192,0,0);ctx.clearRect(0,0,192,192);CezMotion.draw(ctx,{mode:'working',t:clock+i*.38,clock:clock+i*.38,still});}if(miniMore){miniMore.style.left=Math.max(3,Math.min(innerWidth-45,r.right-40))+'px';miniMore.style.top=Math.max(3,Math.min(innerHeight-22,r.top-24))+'px';}}
 function updateUI(){
   const focus=focusProvider();
   if((duo?.focus??null)!==focus)syncLayout(focus);
   syncMinis();
   const a=snap.alert,mode=modeNow();
   const running=snap.busy&&mode===snap.busy.state;
   const tag=$('tag');
   tag.hidden=mode==='idle'||mode==='sleep';
   const codex=running?snap.busy.codex:a?.codex;
   tag.textContent=duo?names[duo.main]:(codex?'Codex · ':'')+(labels[mode]||'Cezbyte');
   $('dot').hidden=!(a&&(duo||running));
   $('info').textContent=labels[mode]||'Cezbyte';
   $('detail').textContent=a?(a.kind==='error'?'Há um erro na sessão monitorada. Clique para localizar a mensagem.':a.kind==='limit'?'O horário de renovação informado pelo Claude chegou. Confira seu limite.':a.codex?'O Codex encerrou uma atividade.':'O Claude concluiu uma atividade.'):snap.limits?.length?`Próxima renovação prevista: ${new Date(snap.limits[0].at).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}.`:snap.monitored?`${snap.monitored} aba(s) monitorada(s).`:snap.browserActive?'Claude Code usando a ponte local.':'Abra uma sessão no Claude ou Codex para começar.';
   if(snap.subagents>0)$('detail').textContent+=` · ${snap.subagents} tarefa(s) em segundo plano em execução.`;
   const description=duo?Object.keys(names).map(k=>names[k]+' · '+labels[snap.duo[k].state]).join(', '):'Cezbyte';
   const action=a?(a.kind==='error'?'localizar erro e marcar como lido':a.kind==='limit'?'reconhecer aviso de limite':'reconhecer conclusão'):(CezMotion.clickAction(snap,!!orbit)==='ignore'?'atividade em andamento':'mostrar status');
   pet.setAttribute('aria-label',description+' — '+action);
 }
 function modeNow(){if(globalThis.cezAgentMode)return globalThis.cezAgentMode;if(duo&&snap.duo)return snap.duo[duo.main].state;const now=Date.now();if(snap.alert||snap.state!=='idle'||orbit||snap.busy||snap.browserActive||snap.subagents>0)wakeUntil=0;return CezMotion.restMode(snap,{now,lastInput,wakeUntil,locating:!!orbit});}
 function openPanel(){updateUI();const r=pet.getBoundingClientRect();panel.hidden=false;const w=panel.offsetWidth,h=panel.offsetHeight;panel.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';panel.style.top=Math.max(8,Math.min(innerHeight-h-8,r.top-h-8))+'px';}
 function stopOrbit(){orbit=null;$('highlight').hidden=true;resetPlace();} async function openAlert(){const a=snap.alert;if(!a||opening||CezMotion.clickAction(snap)!=='ack')return;opening=true;panel.hidden=true;try{const r=await call({type:'CEZ_OPEN',id:a.id});if(r?.snapshot){snap=r.snapshot;updateUI();}if(r?.message)toast(r.message);else if(!r)toast('Não foi possível reconhecer o alerta. Tente novamente.');}finally{opening=false;}}
 function activatePet(){switch(CezMotion.clickAction(snap,!!orbit)){case 'ack':if(orbit)stopOrbit();openAlert();break;case 'stop-location':stopOrbit();break;case 'panel':panel.hidden?openPanel():panel.hidden=true;break;case 'ignore':break;}}
 // Hover, stroking and holding are separate gestures. Only a finished
 // gesture is shared. Press, drag, focus and pointer tracking stay local.
 const durations={wink:860,heart:1360,landing:520};
 const holdMs=750;
 let reaction=null,lastWink=0,stroke=null,hover=null,lean=0;
 let lastShared=0,lastReaction=0,hasInput=false;
 function canPlay(base=modeNow()){
   return !cfg.reduceMotion&&!reduced.matches&&!orbit&&!snap.busy&&!snap.alert&&
     !snap.browserActive&&!snap.subagents&&base==='idle';
 }
 function sendPet(at,pose,wake=false){
   lastShared=at;
   call({type:'CEZ_PET',at,pose,wake});
 }
 function syncPet(shared){
   if(!shared)return;
   if(!hasInput||shared.input>lastInput)lastInput=shared.input;
   lastShared=Math.max(lastShared,shared.input);
   hasInput=true;
   if(shared.wake)wakeUntil=Math.max(wakeUntil,shared.wake+CezMotion.WAKE_MS);
   if(!shared.start||shared.start<=lastReaction)return;
   lastReaction=shared.start;
   if(shared.pose==='wink')lastWink=shared.start;
   const until=shared.start+durations[shared.pose];
   reaction=until>Date.now()&&canPlay()&&!drag?{name:shared.pose,start:shared.start,until}:null;
   hover=stroke=null;
 }
 function react(name){
   const start=Date.now();
   lastReaction=start;
   if(name==='wink')lastWink=start;
   reaction={name,start,until:start+durations[name]};
   hover=stroke=null;
   sendPet(start,name);
 }
 function visualMode(now,base){
   const wall=Date.now();
   if(!canPlay(base)){
     if(drag)drag.play=false;
     reaction=stroke=hover=null;
     return base;
   }
   if(drag?.moved)return 'turbo';
   if(reaction&&wall<reaction.until)return reaction.name;
   reaction=null;
   if(drag?.play&&!drag.held&&now-drag.start>=holdMs){
     drag.held=true;
     react('heart');
   }else if(hover&&now>=hover.due&&!drag){
     hover=null;
     if(wall-lastWink>=3200)react('wink');
   }
   return reaction?.name||base;
 }
 function greet(e){
   if(!canPlay()||drag||reaction||document.hidden)return;
   hover={x:e.clientX,y:e.clientY,due:performance.now()+450};
 }
 pet.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&!e.buttons)greet(e)});
 pet.addEventListener('pointerleave',()=>{stroke=hover=null});
 pet.addEventListener('focus',e=>{if(pet.matches(':focus-visible'))greet(e)});
 pet.addEventListener('blur',()=>{hover=null});
 function petting(e){
   if(e.buttons||!e.isPrimary||!canPlay()||reaction)return;
   if(hover&&Math.hypot(e.clientX-hover.x,e.clientY-hover.y)>6)greet(e);
   const now=performance.now();
   if(!stroke||now-stroke.start>1600){
     stroke={start:now,x:e.clientX,sign:0,turns:0};
     return;
   }
   const dx=e.clientX-stroke.x;
   if(Math.abs(dx)<Math.max(18,cfg.size*.25))return;
   const sign=Math.sign(dx);
   if(stroke.sign&&stroke.sign!==sign){stroke.turns++;hover=null;}
   stroke.sign=sign;
   stroke.x=e.clientX;
   if(stroke.turns>=3)react('heart');
 }
 pet.addEventListener('pointerdown',e=>{
   if(e.button!==0||drag||!e.isPrimary)return;
   e.stopPropagation();
   const r=pet.getBoundingClientRect(),now=performance.now();
   stroke=hover=null;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top,moved:false,
     start:now,lastX:e.clientX,lastMove:now,velocity:0,play:canPlay(),alertId:snap.alert?.id};
   pet.setPointerCapture(e.pointerId);
 });
 pet.addEventListener('pointermove',e=>{
   if(!drag)return petting(e);
   if(e.pointerId!==drag.id)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(Math.hypot(dx,dy)>5)drag.moved=true;
   if(!drag.moved)return;
   const now=performance.now();
   drag.velocity=Math.tanh((e.clientX-drag.lastX)/Math.max(8,now-drag.lastMove)*1.5);
   drag.lastMove=now;
   drag.lastX=e.clientX;
   if(reaction){lastReaction=Date.now();sendPet(lastReaction,'cancel');reaction=null;}
   orbit=null;
   $('highlight').hidden=true;
   place(drag.left+dx,drag.top+dy);
 });
 pet.addEventListener('pointerup',e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const gesture=drag;
   drag=null;
   if(gesture.moved){
     const r=pet.getBoundingClientRect();
     pos={x:r.left-(duo?.left||0),y:r.top-(duo?.top||0)};
     viewport=duo?{w:duo.right-duo.left,h:duo.bottom-duo.top}:
       {w:innerWidth-cfg.size,h:innerHeight-cfg.size};
     chrome.storage.local.set({position:pos,positionViewport:viewport});
     panel.hidden=true;
     if(canPlay())react('landing');
   }else if(!gesture.held&&gesture.alertId===snap.alert?.id){
     activatePet();
   }
 });
 function cancelDrag(e){
   if(!drag||drag.id!==e.pointerId)return;
   if(drag.moved)resetPlace();
   drag=null;
   reaction=null;
 }
 pet.addEventListener('pointercancel',cancelDrag);
 pet.addEventListener('lostpointercapture',cancelDrag);
 pet.addEventListener('keydown',e=>{
   if(e.key==='Enter'||e.key===' '){
     e.preventDefault();
     if(!e.repeat)activatePet();
   }
 });
 $('close').onclick=()=>panel.hidden=true;
 window.addEventListener('resize',()=>{syncLayout();panel.hidden=true});
 function activity(){
   if(document.hidden||host.hidden)return;
   const now=Date.now(),sleeping=modeNow()==='sleep';
   lastInput=now;
   hasInput=true;
   if(sleeping){wakeUntil=now+CezMotion.WAKE_MS;updateUI();}
   if(sleeping||now-lastShared>=10000)sendPet(now,undefined,sleeping);
 }
 window.addEventListener('pointermove',e=>{activity();pointer={x:e.clientX,y:e.clientY};},{passive:true});
 window.addEventListener('keydown',activity,{passive:true});
 window.addEventListener('pointerdown',activity,{passive:true,capture:true});
 document.documentElement.addEventListener('pointerleave',()=>{pointer=null;},{passive:true});
 function unfocus(){
   pointer=stroke=hover=null;
   lookX=lookY=0;
   if(drag)cancelDrag({pointerId:drag.id});
   if(hasInput&&lastInput>lastShared)sendPet(lastInput);
 }
 window.addEventListener('blur',unfocus);
 function elapsed(mode,wall,now){
   if(duo)return Math.max(0,wall-snap.duo[duo.main].since)/1000;
   if(mode===reaction?.name)return (wall-reaction.start)/1000;
   if(mode==='waking')return (wall-wakeUntil+CezMotion.WAKE_MS)/1000;
   const since=mode===snap.busy?.state?snap.busy.since:
     ['notification','success','error'].includes(mode)?snap.alert?.at:null;
   return since?Math.max(0,wall-since)/1000:(now-modeStart)/1000;
 }
 let limitScanAt=0,lastLimitSignature='',lastConnection='',lastPaint=0,modeStart=performance.now(),clock=0;
 // Keep the status readable without covering a compact mascot or clipping at an edge.
 function placeTag(r){
   const tag=$('tag');
   if(tag.hidden)return;
   const center=(r.left+r.width/2)+'px';
   const bottom=r.width>=116?'0px':r.top>=30?'100%':'-24px';
   if(tag.style.bottom!==bottom)tag.style.bottom=bottom;
   if(tag.style.getPropertyValue('--center')!==center)tag.style.setProperty('--center',center);
 }
 function draw(now){if(!host.hidden&&host.style.visibility==='visible'&&!document.hidden&&now-lastPaint>=15){const dt=Math.min(.08,(now-lastPaint)/1000);lastPaint=now;const wall=Date.now();clock=wall/1000;
 if((duo?.focus??null)!==focusProvider())updateUI();
 const base=modeNow();
 const mode=visualMode(now,base);
 const speed=drag?.moved?drag.velocity*Math.exp(-Math.max(0,now-drag.lastMove)/110):0;
 lean+=(speed-lean)*(1-Math.exp(-dt*18));
 if(mode!==lastState){lastState=mode;modeStart=now;updateUI();}const still=cfg.reduceMotion||reduced.matches;const r=pet.getBoundingClientRect();if(!duo)placeTag(r);const gaze=CezMotion.gaze(pointer,r,mode==='idle'&&!drag&&!orbit&&!still);const k=1-Math.exp(-dt*10);lookX+=(gaze.x-lookX)*k;lookY+=(gaze.y-lookY)*k;if(still){lookX=0;lookY=0;}const px=Math.min(512,Math.max(192,Math.round(r.width*devicePixelRatio*1.5)));if(can.width!==px){can.width=can.height=px;}ctx.setTransform(px/192,0,0,px/192,0,0);ctx.clearRect(0,0,192,192);CezMotion.draw(ctx,{mode,t:elapsed(mode,wall,now),clock,lookX,lookY,still,direction:lean});if(duo)paintPeer(wall,still);else paintMinis(now,r,still);
 if(orbit){if(orbit.start===null)orbit.start=now;const elapsed=now-orbit.start;if(elapsed>6500||!orbit.el.isConnected){stopOrbit();}else{const r=orbit.el.getBoundingClientRect(),h=$('highlight');h.style.left=r.left+'px';h.style.top=r.top+'px';h.style.width=r.width+'px';h.style.height=r.height+'px';const a=elapsed/1000*1.7,s=cfg.size;if(!still){const u=Math.min(1,elapsed/850),ease=u*u*u*(10+u*(-15+6*u));const x=r.left+r.width/2+Math.cos(a)*(r.width/2+s*.28)-s/2,y=r.top+r.height/2+Math.sin(a)*(r.height/2+s*.2)-s/2;place(orbit.from.left+(x-orbit.from.left)*ease,orbit.from.top+(y-orbit.from.top)*ease);}}}}requestAnimationFrame(draw);}
 requestAnimationFrame(draw);
 function focusTarget(msg){if(msg.kind!=='error'){toast('Atividade concluída.');return {located:false};}const entry=targets.get(msg.target);let el=entry?.el;if(!el?.isConnected&&entry){el=CezDetect.classify(document,location.pathname.startsWith('/code')).errors.find(x=>x.key===entry.key)?.el;}if(!el){toast('Não encontrei mais o aviso nesta página.');return {located:false};}el.scrollIntoView({behavior:cfg.reduceMotion?'instant':'smooth',block:'center'});setTimeout(()=>{if(!el.isConnected)return;orbit={el,start:null,from:pet.getBoundingClientRect()};$('highlight').hidden=false;panel.hidden=true;toast('Erro localizado pelo Cezbyte.');},450);return {located:true};}
 runtime.onMessage.addListener((m,s,reply)=>{if(s.id!==runtime.id||s.tab)return;if(m.type==='CEZ_PET_SYNC'){syncPet(m.pet);reply({ok:true});}else if(m.type==='CEZ_SNAPSHOT'){snap=m.snapshot;updateUI();reply({ok:true});}else if(m.type==='CEZ_FOCUS'){reply(claude?focusTarget(m):{located:false});}else if(m.type==='CEZ_DRAFT_TEXT'){reply(claude&&m.url===location.href?CezDetect.draft(document,m.text):{ok:false,message:'Sessão diferente.'});}});
 chrome.storage.onChanged.addListener((changes,area)=>{if(area!=='local')return;for(const k of Object.keys(cfg))if(changes[k])cfg[k]=changes[k].newValue;if(changes.position){pos=changes.position.newValue||null;viewport=changes.positionViewport?.newValue||null;}for(const key of miniKeys){if(changes[key]){const node=miniNodes[miniKeys.indexOf(key)];if(!node?.gesture)miniPositions[key]=changes[key].newValue;}}if(changes.enabled?.newValue){initial=true;busySince=quietSince=0;lastReport=0;sentSubagents=null;seenErrors.clear();}apply();});
 // Local preferences are enough to draw. A busy worker must not block the
 // first frame or clear the previous one when the tab becomes visible again.
 let currentLoad=0,requestId=0;
 async function restoreLocal(){
   const id=++currentLoad;
   const local=await chrome.storage.local.get([...Object.keys(cfg),'position','positionViewport',...miniKeys]);
   if(id!==currentLoad)return;
   for(const key of Object.keys(cfg))if(key in local)cfg[key]=local[key];
   if(!drag){pos=local.position||null;viewport=local.positionViewport||null;}
   for(const key of miniKeys)if(!miniNodes[miniKeys.indexOf(key)]?.gesture)miniPositions[key]=local[key];
   apply();
   updateUI();
   host.style.visibility='visible';
 }
 async function refreshActivity(){
   if(document.hidden)return;
   const id=++requestId,previous=snap;
   const result=await call({type:'CEZ_GET'});
   if(id!==requestId||!result?.snapshot)return;
   // A newer broadcast can arrive before a pending read resolves.
   if(snap===previous)snap=result.snapshot;
   syncPet(result.pet);
   updateUI();
 }
 restoreLocal();
 refreshActivity();
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden)unfocus();
   else refreshActivity();
 });
 window.addEventListener('pageshow',e=>{
   if(e.persisted){restoreLocal();refreshActivity();}
 });
 async function scan(){queued=false;if(!claude||!cfg.enabled)return;const now=Date.now();if(route!==location.href){route=location.href;baseline=new WeakMap();seenErrors.clear();failedRun=false;targets.clear();initial=true;busySince=quietSince=0;sentActive=false;sentMode='idle';lastReport=0;sentSubagents=null;}
 const r=CezDetect.classify(document,location.pathname.startsWith('/code'));const connection=CezDetect.connection(document,location.pathname);const subagents=connection==='login'?null:CezSubagents.scan(document);if(connection==='login'){r.active=false;busySince=quietSince=0;r.errors=[];}if(connection!=='login'&&now-limitScanAt>=4000){limitScanAt=now;const limits=CezLimits.scan(document,now);const signature=limits.map(x=>x.kind+'|'+x.key).join(';');if(limits.length&&signature!==lastLimitSignature){const res=await call({type:'CEZ_LIMIT_REPORT',limits});if(res?.snapshot){snap=res.snapshot;updateUI();lastLimitSignature=signature;}}else if(!limits.length)lastLimitSignature='';}const events=[];const currentErrors=new Set(r.errors.map(e=>e.key));if(r.active&&!busySince){failedRun=false;cancelled=false;}for(const e of r.errors){baseline.set(e.el,e.key);if(!initial&&!seenErrors.has(e.key)){failedRun=true;const id=uid();targets.set(id,e);if(targets.size>100)targets.delete(targets.keys().next().value);events.push({kind:'error',target:id});}seenErrors.add(e.key);}seenErrors=currentErrors;
 if(r.active){if(!busySince)busySince=now;quietSince=0;}else if(busySince){if(!quietSince)quietSince=now;if(now-quietSince>=4000){if(quietSince-busySince>=900&&!failedRun&&!cancelled)events.push({kind:'success',target:uid()});busySince=0;quietSince=0;}}
 const active=!!busySince,mode=active?(r.active?r.state:sentMode==='idle'?'thinking':sentMode):'idle';const wasInitial=initial;initial=false;if(wasInitial||events.length||active!==sentActive||mode!==sentMode||connection!==lastConnection||subagents!==sentSubagents||now-lastReport>30000){sentActive=active;sentMode=mode;lastReport=now;lastConnection=connection;sentSubagents=subagents;const res=await call({type:'CEZ_REPORT',active,state:mode,connection,subagents,events});if(res?.snapshot){snap=res.snapshot;updateUI();}}}
 setInterval(refreshActivity,10000);
 if(location.origin==='https://chatgpt.com')setInterval(()=>{if(route!==location.href){route=location.href;apply();updateUI()}},1000);
 function monitorClaude(){document.addEventListener('click',e=>{const b=e.target.closest?.('button,[role=button]');if(b&&busySince&&/^(stop|interrupt|cancel|parar|interromper|cancelar)(?:\b|$)/i.test(b.getAttribute('aria-label')||b.getAttribute('title')||b.textContent||''))cancelled=true;},true);const schedule=()=>{if(!queued){queued=true;setTimeout(scan,350)}};new MutationObserver(m=>{if(m.some(x=>x.target!==host&&!host.contains(x.target)))schedule()}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','aria-live','aria-busy','data-status','data-state','data-is-streaming','data-streaming','data-testid','data-tool-status','disabled','hidden','class']});setInterval(schedule,1800);document.addEventListener('visibilitychange',schedule);schedule();}
 if(claude){
   if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',monitorClaude,{once:true});
   else monitorClaude();
 }
})();
