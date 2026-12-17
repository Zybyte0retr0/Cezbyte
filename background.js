const defaults={enabled:true,otherSites:true,notifications:true,size:132,reduceMotion:false};
const STORE='cezStateV4', LIMIT_STORE='cezLimitRemindersV1', LIMIT_ALARM='cez-limit-';let chain=Promise.resolve();
const state=()=>chrome.storage.session.get(STORE).then(x=>x[STORE]||{tabs:{},alerts:[]});
const settings=()=>chrome.storage.local.get(defaults);
const isClaude=url=>{try{const u=new URL(url),h=u.hostname;return u.protocol==='https:'&&(h==='claude.ai'||h.endsWith('.claude.ai'))}catch{return false}};
const isCodex=url=>{try{const u=new URL(url);return u.origin==='https://chatgpt.com'&&/^\/(?:codex|local)(?:\/|$)/.test(u.pathname)}catch{return false}};
// Keep a separate clock for each service. Multiple conversations from
// one provider still produce a single mascot, even on the new-tab page.
function snapshot(s){
  const now=Date.now();
  const tabs=Object.values(s.tabs).filter(t=>now-t.at<(t.source==='browser'?15000:180000));
  const active=tabs.filter(t=>t.active).sort((a,b)=>
    Number(a.source==='browser')-Number(b.source==='browser')||b.at-a.at);
  const busy=active[0];
  function activity(matches){
    const tasks=active.filter(t=>t.source!=='browser'&&matches(t.url));
    const task=tasks.find(t=>t.state==='working')||tasks[0];
    return task?{state:task.state,since:task.since||task.at}:null;
  }
  const claude=activity(isClaude),codex=activity(isCodex);
  const duo=claude&&codex?{claude,codex}:null;
  const alert=s.alerts.find(a=>!a.read&&a.kind==='error')||
    s.alerts.find(a=>!a.read&&a.kind==='limit')||s.alerts.find(a=>!a.read);
  const bridgeActive=!!(s.bridge&&s.bridge.until>now);
  const taskCounts=new Map();
  for(const t of tabs){
    if(isClaude(t.url)&&Number.isInteger(t.subagents)){
      const key=t.url.split('#')[0];
      taskCounts.set(key,Math.max(taskCounts.get(key)||0,t.subagents));
    }
  }
  const subagents=[...taskCounts.values()].reduce((a,b)=>a+b,0);
  // An unread completion stays clickable without masking the other running task.
  const state=alert?.kind==='error'?'error':alert?.kind==='limit'?'notification':
    busy?.state||(alert?.kind==='success'?'success':bridgeActive?'processing':'idle');
  return {
    duo,subagents,subagentsKnown:taskCounts.size>0,state,alert:alert||null,
    limits:s.limits||[],alerts:s.alerts.slice(0,20),codexCount:tabs.filter(t=>t.codex).length,
    sessions:tabs.filter(t=>!t.codex).map(t=>({
      tabId:t.tabId,connection:t.connection||'unknown',active:t.active,state:t.state,
      subagents:t.subagents??null,code:new URL(t.url).pathname.startsWith('/code')
    })),
    monitored:tabs.length,browserActive:bridgeActive||tabs.some(t=>t.source==='browser'&&t.active),
    busy:busy||null
  };
}
async function publish(s){
 const snap=snapshot(s);
 if(snap.state!=='idle'&&s.pet){s.pet.pose='cancel';s.pet.start=Date.now();s.pet.wake=0}
 await chrome.storage.session.set({[STORE]:s});
 chrome.runtime.sendMessage?.({type:'CEZ_SNAPSHOT',snapshot:snap}).catch(()=>{});
 const unread=s.alerts.filter(a=>!a.read).length;await chrome.action.setBadgeText({text:unread?String(Math.min(unread,99)):snap.busy?'•':''});await chrome.action.setBadgeBackgroundColor({color:snap.state==='error'?'#c82b26':'#e89a18'});const tabs=await chrome.tabs.query({});await Promise.allSettled(tabs.map(t=>chrome.tabs.sendMessage(t.id,{type:'CEZ_SNAPSHOT',snapshot:snap})));return snap;}
async function notify(a){const cfg=await settings();if(!cfg.enabled||!cfg.notifications)return;try{await chrome.notifications.create(a.id,{type:'basic',iconUrl:'assets/icon128.png',title:a.codex?(a.kind==='error'?'Codex · Erro na tarefa':'Codex · Atividade encerrada'):a.kind==='error'?'Cezbyte · Erro detectado':a.kind==='limit'?'Cezbyte · Horário de renovação chegou':'Cezbyte · Atividade concluída',message:a.codex?'Clique para voltar à tarefa no Codex.':a.kind==='error'?'Clique para abrir o Claude e localizar o aviso.':a.kind==='limit'?'O horário informado pelo Claude chegou. Confira se seu limite foi renovado.':'O Claude encerrou uma atividade monitorada. Clique para voltar.',priority:1});}catch(e){console.warn('Cezbyte notification:',e)}}
async function focus(s,a){if(a?.kind==='limit'){a.read=true;await chrome.notifications.clear(a.id).catch(()=>{});const updated=await publish(s);return {ok:true,snapshot:updated,message:'Horário de renovação atingido. Confira o limite em Configurações > Uso do Claude.'};}if(!a)return {ok:false,message:'Nenhum alerta para abrir.'};let tab;try{tab=await chrome.tabs.get(a.tabId)}catch{};if(!tab||!(a.codex?isCodex:isClaude)(tab.url||a.url)){a.read=true;await chrome.notifications.clear(a.id).catch(()=>{});return {ok:false,snapshot:await publish(s),message:'A aba original não está mais aberta.'}};if(tab.url&&tab.url!==a.url){a.read=true;await chrome.notifications.clear(a.id).catch(()=>{});return {ok:false,snapshot:await publish(s),message:'A sessão mudou. Abra a conversa original pelo histórico.'}};let located=false,opened=false;try{await chrome.windows.update(tab.windowId,{focused:true});await chrome.tabs.update(tab.id,{active:true});opened=true;const r=await chrome.tabs.sendMessage(tab.id,{type:'CEZ_FOCUS',kind:a.kind,target:a.target});located=!!r?.located}catch{};a.read=true;await chrome.notifications.clear(a.id).catch(()=>{});const updated=await publish(s);return {ok:true,located,snapshot:updated,message:a.codex&&opened?'Aba do Codex aberta.':located?'Aviso localizado.':!opened?'Alerta reconhecido; não foi possível abrir a aba.':a.kind==='error'?'Aba aberta; a mensagem pode ter mudado ou saído da página.':'Aba do Claude aberta.'};}

const validKinds=['session','weekly','weekly-opus','weekly-sonnet','weekly-fable','usage'];
const loadLimits=async()=>{const x=await chrome.storage.local.get(LIMIT_STORE);return x[LIMIT_STORE]||{};};
const saveLimits=x=>chrome.storage.local.set({[LIMIT_STORE]:x});
const pendingLimits=x=>Object.values(x).filter(r=>!r.fired).map(({kind,at})=>({kind,at})).sort((a,b)=>a.at-b.at);
async function trackLimits(s,rows){const all=await loadLimits();let changed=false;const now=Date.now();for(const r of (Array.isArray(rows)?rows:[]).slice(0,6)){if(!validKinds.includes(r.kind)||typeof r.key!=='string'||r.key.length>300||!Number.isFinite(r.at)||r.at<=now||r.at-now>8*86400000)continue;const old=all[r.kind];if(old&&(old.key===r.key&&((old.fired&&now-old.at<(r.kind.startsWith('weekly')?86400000:300000))||Math.abs(old.at-r.at)<120000)||!old.fired&&Math.abs(old.at-r.at)<120000))continue;all[r.kind]={kind:r.kind,at:r.at,key:r.key,fired:false};await chrome.alarms.create(LIMIT_ALARM+r.kind,{when:r.at});changed=true;}if(changed)await saveLimits(all);s.limits=pendingLimits(all);return changed;}
async function restoreLimits(){const all=await loadLimits(),s=await state(),cfg=await settings();if(cfg.enabled===false)return;const now=Date.now();let changed=false;for(const r of Object.values(all)){if(r.fired)continue;if(r.at>now){await chrome.alarms.create(LIMIT_ALARM+r.kind,{when:r.at});continue;}r.fired=true;changed=true;const a={id:'cez-limit-'+r.kind+'-'+r.at,kind:'limit',scope:r.kind,at:now,read:false};if(!s.alerts.some(x=>x.id===a.id)){s.alerts.unshift(a);s.alerts=s.alerts.slice(0,50);await notify(a);}}if(changed)await saveLimits(all);s.limits=pendingLimits(all);await publish(s);}
function queueLimits(){chain=chain.catch(()=>{}).then(restoreLimits).catch(console.warn);}
chrome.alarms?.onAlarm.addListener(a=>{if(a.name.startsWith(LIMIT_ALARM))queueLimits()});
chrome.runtime.onStartup?.addListener(queueLimits);chrome.runtime.onInstalled?.addListener(queueLimits);

// Session-only timing. Store no pointer path, keystrokes or page content.
async function sharePet(s,msg,sender){
  if(sender.frameId>0||!sender.tab)return {ok:false};
  const now=Date.now();
  if(!Number.isFinite(msg.at)||msg.at>now+500||msg.at<now-90000)return {ok:false};
  const pet=s.pet||{};
  pet.input=Math.max(pet.input||0,msg.at);
  if(msg.wake)pet.wake=Math.max(pet.wake||0,msg.at);
  if(['heart','wink','landing','cancel'].includes(msg.pose)&&msg.at>=(pet.start||0)){
    pet.pose=msg.pose;
    pet.start=msg.at;
  }
  s.pet=pet;
  await chrome.storage.session.set({[STORE]:s});
  if(msg.pose||msg.wake){
    const update={type:'CEZ_PET_SYNC',pet};
    const tabs=await chrome.tabs.query({active:true});
    await Promise.allSettled(tabs.filter(t=>t.id!==sender.tab.id).map(t=>chrome.tabs.sendMessage(t.id,update)));
    // Extension documents (including New Tab) receive runtime messages.
    chrome.runtime.sendMessage?.(update).catch(()=>{});
  }
  return {ok:true};
}
async function handle(msg,sender){const s=await state();const tab=sender.tab;switch(msg.type){
 case 'CEZ_BRIDGE_ACTIVITY':{if(tab||sender.url!==chrome.runtime.getURL('popup.html'))return {ok:false};s.bridge=msg.active?{until:Date.now()+100000}:null;return {snapshot:await publish(s)};}
 case 'CEZ_PET':return sharePet(s,msg,sender);
 case 'CEZ_GET':
   if(!s.pet){
     s.pet={input:Date.now()};
     await chrome.storage.session.set({[STORE]:s});
   }
   s.limits=pendingLimits(await loadLimits());
   return {snapshot:snapshot(s),settings:await settings(),pet:s.pet};
 case 'CEZ_LIMIT_REPORT':{if(!tab||sender.frameId>0||!isClaude(tab.url)||!isClaude(sender.url||tab.url)||!(await settings()).enabled)return {ok:false};const changed=await trackLimits(s,msg.limits);return {snapshot:changed?await publish(s):snapshot(s)};}
 case 'CEZ_CODEX':
 case 'CEZ_REPORT':{const codex=msg.type==='CEZ_CODEX';
 const allowed=codex?isCodex:isClaude;
 if(!tab||sender.frameId>0||!allowed(tab.url)||!allowed(sender.url||tab.url))return {ok:false};const cfg=await settings();if(!cfg.enabled)return {ok:false};const old=s.tabs[tab.id];const t={codex,tabId:tab.id,url:sender.url||tab.url,active:!!msg.active,subagents:Number.isInteger(msg.subagents)&&msg.subagents>=0&&msg.subagents<=999?msg.subagents:null,connection:['ready','login','unknown'].includes(msg.connection)?msg.connection:'unknown',state:['idle','thinking','working','making'].includes(msg.state)?msg.state:'idle',at:Date.now()};t.since=old?.state===t.state&&old.url===t.url?(old.since||old.at):t.at;
 s.tabs[tab.id]=t;let changed=!old||old.active!==t.active||old.state!==t.state||old.url!==t.url||old.connection!==t.connection||old.subagents!==t.subagents;for(const evt of (Array.isArray(msg.events)?msg.events:[]).slice(0,8)){if(!['error','success'].includes(evt.kind)||typeof evt.target!=='string'||evt.target.length>100)continue;const id=`cez-${tab.id}-${evt.target}`;if(s.alerts.some(a=>a.id===id))continue;const a={codex,id,kind:evt.kind,tabId:tab.id,url:t.url,target:evt.target,at:Date.now(),read:false};s.alerts.unshift(a);s.alerts=s.alerts.slice(0,50);changed=true;await notify(a)}if(changed)return {snapshot:await publish(s)};await chrome.storage.session.set({[STORE]:s});return {snapshot:snapshot(s)};}
 case 'CEZ_OPEN':{const a=s.alerts.find(a=>!a.read&&a.id===msg.id)||(!msg.id?s.alerts.find(a=>!a.read):null);if(!a)return {ok:false,snapshot:snapshot(s)};return focus(s,a);}
 case 'CEZ_CLEAR':for(const a of s.alerts){a.read=true;await chrome.notifications.clear(a.id).catch(()=>{})}return {snapshot:await publish(s)};
 case 'CEZ_OPEN_CLAUDE':{const code=msg.code!==false;const list=await chrome.tabs.query({url:['https://claude.ai/*','https://*.claude.ai/*']});const found=list.find(t=>t.id===msg.tabId)||list.find(t=>{try{return new URL(t.url).pathname.startsWith('/code')===code}catch{return false}});if(found){await chrome.windows.update(found.windowId,{focused:true});await chrome.tabs.update(found.id,{active:true})}else await chrome.tabs.create({url:code?'https://claude.ai/code':'https://claude.ai/new'});return {ok:true};}
 case 'CEZ_DRAFT':{if(sender.tab)return {ok:false,message:'Use o painel do Cezbyte.'};if(typeof msg.text!=='string'||!msg.text.trim()||msg.text.length>30000)return {ok:false,message:'Texto inválido.'};const t=s.tabs[msg.tabId];if(!t||!isClaude(t.url))return {ok:false,message:'Selecione uma sessão monitorada.'};let tab;try{tab=await chrome.tabs.get(t.tabId)}catch{};if(!tab||tab.url!==t.url)return {ok:false,message:'A sessão mudou. Atualize a lista.'};await chrome.windows.update(tab.windowId,{focused:true});await chrome.tabs.update(tab.id,{active:true});try{return await chrome.tabs.sendMessage(tab.id,{type:'CEZ_DRAFT_TEXT',text:msg.text,url:t.url})}catch{return {ok:false,message:'Atualize a aba do Claude e tente novamente.'}}}
 default:return {ok:false};}}
// Tabs opened together can share one in-flight read. Any queued write
// changes the tail of the queue, so subsequent reads see the new state.
let pendingGet=null;
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(!msg||typeof msg.type!=='string'||!msg.type.startsWith('CEZ_')||
    ['CEZ_SNAPSHOT','CEZ_PET_SYNC'].includes(msg.type))return;
  const read=msg.type==='CEZ_GET';
  if(!read||chain!==pendingGet){
    chain=chain.catch(()=>{}).then(()=>handle(msg,sender));
    if(read){
      const current=pendingGet=chain;
      const clear=()=>{if(pendingGet===current)pendingGet=null;};
      current.then(clear,clear);
    }
  }
  chain.then(reply,e=>reply({ok:false,message:String(e)}));
  return true;
});
chrome.notifications.onClicked.addListener(id=>{chain=chain.catch(()=>{}).then(async()=>{const s=await state();await focus(s,s.alerts.find(a=>a.id===id))})});
chrome.tabs.onRemoved.addListener(id=>{chain=chain.catch(()=>{}).then(async()=>{const s=await state();delete s.tabs[id];delete s.tabs['browser-'+id];await publish(s)})});
chrome.tabs.onUpdated.addListener((id,change)=>{if(change.url){chain=chain.catch(()=>{}).then(async()=>{const s=await state();if(s.tabs['browser-'+id]||(s.tabs[id]&&s.tabs[id].url!==change.url)){delete s.tabs[id];delete s.tabs['browser-'+id];await publish(s)}})}});
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes.enabled?.newValue===true)queueLimits();if(area==='local'&&changes.enabled?.newValue===false){chain=chain.catch(()=>{}).then(async()=>{const s=await state();s.tabs={};s.bridge=null;for(const a of s.alerts)a.read=true;await publish(s)})}});

function setupPanel(){chrome.sidePanel?.setPanelBehavior({openPanelOnActionClick:true}).catch(console.warn)}
chrome.runtime.onInstalled?.addListener(setupPanel);chrome.runtime.onStartup?.addListener(setupPanel);setupPanel();

// Independent command window. The original side panel keeps its own lifecycle.
chrome.commands?.onCommand.addListener(async (command, tab) => {
  if (command === 'stop-agent') {
    await chrome.runtime.sendMessage({type:'agent:stop'}).catch(()=>{});
    return;
  }
  if (command !== 'open-agent') return;
  const base = chrome.runtime.getURL('agent/index.html');
  const existing = (await chrome.tabs.query({})).find(t => t.url?.split('?')[0] === base);
  if (existing) {
    await chrome.tabs.update(existing.id,{active:true});
    await chrome.windows.update(existing.windowId,{focused:true});
    return;
  }
  await chrome.windows.create({url:base+'?tab='+tab?.id, type:'popup', width:430, height:745});
});
