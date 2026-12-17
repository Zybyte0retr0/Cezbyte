// Only observe Codex routes. Never read conversation bodies or send page text.
(()=>{
  const route=()=>/^\/codex(?:\/|$)/.test(location.pathname);
  const stop=/^(?:stop|cancel|interrupt|parar|cancelar|interromper)(?: (?:the |a )?(?:generation|generating|response|task|agent|run|execution|tarefa|execução|resposta|geração|agente))?$/i;
  const name=e=>(e.getAttribute('aria-label')||e.title||e.textContent||'').trim();
  const visible=e=>!e.closest('pre,code,[hidden],[aria-hidden=true],[data-message-author-role],nav,aside')&&
    e.getClientRects().length&&getComputedStyle(e).visibility==='visible';
  function observe(){
    const root=document.querySelector('main,[role=main]')||document.body;
    const buttons=[...root.querySelectorAll('button,[role=button]')].filter(visible);
    if(buttons.some(e=>!e.disabled&&(stop.test(name(e))||e.dataset.testid==='stop-button')))
      return 'working';
    const nodes=root.querySelectorAll('[role=status],[role=alert],[aria-live=polite],[data-task-status],[data-testid*="status"],[data-testid*="progress"],[data-status]');
    for(const e of [...nodes].reverse()){
      if(!visible(e))continue;
      const text=(e.dataset.taskStatus||e.dataset.status||name(e)).trim().toLowerCase();
      if(/^(cancelled|canceled|interrupted|stopped|cancelad[ao]|interrompid[ao])\b/.test(text))return 'cancel';
      if(/^(failed|task failed|error|erro|falhou|falha na tarefa)(?:$|[: .])/.test(text))return 'error';
      if(/^(done|completed|finished|concluíd[ao]|finalizad[ao])(?:$|[ .])/.test(text))return 'done';
      if(/^(thinking|planning|queued|starting|pensando|planejando|na fila|iniciando)(?:$|[ .…])/.test(text))return 'thinking';
      if(/^(in_progress|in progress|running|working|coding|executando|programando|trabalhando|em andamento|em execução)(?:$|[ .…])/.test(text))return 'working';
    }
    return 'idle';
  }
  let url='',mode='idle',quiet=0,last=0,cancelled=false,pending=false;
  function scan(){
    pending=false;
    if(!route()){url='';return}
    const now=Date.now();
    if(url!==location.href){
      url=location.href;
      mode='idle';quiet=last=0;cancelled=false;
    }
    const status=observe(), events=[];
    const previous=mode;
    if(status==='working'||status==='thinking'){
      if(mode==='idle')cancelled=false;
      mode=status;quiet=0;
    }else if(mode!=='idle'){
      if(status==='cancel')cancelled=true;
      if(!quiet)quiet=now;
      if(status!=='idle'||now-quiet>=5000){
        if(!cancelled)events.push({kind:status==='error'?'error':'success',target:crypto.randomUUID()});
        mode='idle';quiet=0;
      }
    }
    if(previous===mode&&last&&now-last<30000)return;
    last=now;
    chrome.runtime.sendMessage({type:'CEZ_CODEX',active:mode!=='idle',state:mode,events}).catch(()=>{last=0});
  }
  function schedule(){
    if(!pending){pending=true;setTimeout(scan,300)}
  }
  document.addEventListener('click',ev=>{
    const b=ev.target.closest?.('button,[role=button]');
    if(route()&&b&&(stop.test(name(b))||b.dataset.testid==='stop-button'))cancelled=true;
  },true);
  new MutationObserver(()=>{if(route()||url)schedule()}).observe(document.body,{
    subtree:true,childList:true,characterData:true,attributes:true,
    attributeFilter:['aria-label','data-status','data-task-status','hidden','disabled']
  });
  setInterval(()=>{if(route()||url)schedule()},1800);
  document.addEventListener('visibilitychange',schedule);
  schedule();
})();
