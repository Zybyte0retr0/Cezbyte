import {Task} from './engine.mjs';
import {web} from './policy.mjs';

const $=id=>document.getElementById(id);
let task;
const defaults={openai:'gpt-4.1-mini',anthropic:'claude-sonnet-4-6'};
function provider(){
  const name=$('provider').value;
  const api=Object.hasOwn(defaults,name);
  $('credentials').hidden=!api;
  $('key').required=$('model').required=api;
  $('key').value='';
  $('model').value=defaults[name]||'';
  $('privacy').textContent=api?'API paga. O provedor recebe conteúdo das páginas autorizadas. A assinatura do chat não inclui a API.':
    name==='local'?'Em uma página com busca, tente “pesquise café”. Para várias ações, use “role 500; leia”.':'Experimental. Requer o modelo do Chrome, que pode precisar de download. Prefira comandos em inglês.';
  $('goal').placeholder=name==='local'?'role 500; leia':'Pesquise cafés em grãos e compare os preços por quilo.';
}
async function refresh(){
  const sel=$('tab');
  const desired=Number(sel.value||new URLSearchParams(location.search).get('tab'));
  const tabs=(await chrome.tabs.query({})).filter(t=>{
    try{return !!web(t.url)}catch{return false}
  });
  sel.replaceChildren(new Option('Selecione uma aba',''));
  for(const t of tabs)sel.add(new Option(web(t.url).host+' · '+t.title,t.id));
  const pick=tabs.find(t=>t.id===desired)||tabs.find(t=>t.active)||tabs[0];
  if(pick)sel.value=pick.id;
}
function ask(text,signal,image){
  return new Promise((resolve,reject)=>{
    const box=$('permission');
    const finish=()=>{
      signal.removeEventListener('abort',cancel);
      box.hidden=true;
      $('preview').removeAttribute('src');
      $('allow').onclick=$('deny').onclick=null;
    };
    const cancel=()=>{finish();reject(signal.reason||Error('Autorização recusada.'))};
    signal.addEventListener('abort',cancel,{once:true});
    $('request').textContent=text;
    $('preview').hidden=!image;
    if(image)$('preview').src='data:image/jpeg;base64,'+image;
    $('allow').onclick=()=>{finish();resolve()};
    $('deny').onclick=cancel;
    box.hidden=false;
    box.scrollIntoView({block:'center'});
    $('deny').focus({preventScroll:true});
  });
}
function log(text){
  const item=document.createElement('li');
  item.textContent=new Date().toLocaleTimeString()+' · '+text;
  $('log').prepend(item);
  if($('log').children.length>100)$('log').lastChild.remove();
}
const state=text=>$('state').textContent=text;
function image(data){
  $('shot').src='data:image/jpeg;base64,'+data;
  $('shot').hidden=false;
}
function stop(){task?.stop()}
$('stop').onclick=stop;
addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
addEventListener('pagehide',stop);
chrome.runtime.onMessage.addListener((m,s)=>{
  if(m.type==='agent:stop'&&s.id===chrome.runtime.id&&
    (!s.tab||s.tab.id===task?.tab&&m.id===task.id))stop();
});
$('provider').onchange=provider;
$('refresh').onclick=refresh;
$('task').onsubmit=async e=>{
  e.preventDefault();
  if(task||!$('goal').value.trim())return;
  const config={goal:$('goal').value.trim(),tab:Number($('tab').value),provider:$('provider').value,
    key:$('key').value.trim(),model:$('model').value.trim()};
  $('fields').disabled=true;
  $('stop').disabled=false;
  $('answer').textContent='';
  $('shot').hidden=true;
  $('shot').removeAttribute('src');
  try{
    await navigator.locks.request('cezbyte-agent',{ifAvailable:true},async lock=>{
      if(!lock)throw Error('Outra janela já está executando uma tarefa.');
      // When opened from Options, keep consent controls visible while the target tab is active.
      const self=await chrome.tabs.getCurrent?.();
      if(self&&self.windowId===(await chrome.tabs.get(config.tab)).windowId){
        await chrome.windows.create({tabId:self.id,type:'popup',width:430,height:745});
      }
      task=new Task(config,{state,ask,log,image});
      const answer=await task.run();
      state('Tarefa finalizada');
      $('answer').textContent=answer;
      log('Finalizada');
    });
  }catch(err){
    state('Tarefa encerrada');
    $('answer').textContent=task?.signal.reason?.message||err.message;
    log('Interrompida');
  }finally{
    task=null;
    $('fields').disabled=false;
    $('stop').disabled=true;
  }
};
provider();
refresh();
