// Only observe Codex routes. Never read conversation bodies or send page text.
(()=>{
  const route=()=>/^\/(?:codex|local)(?:\/|$)/.test(location.pathname);
  const stop=/^(?:stop|cancel|interrupt|parar|cancelar|interromper)(?: (?:the |a )?(?:generation|generating|response|task|agent|run|execution|tarefa|execução|resposta|geração|agente))?$/i;
  const name=e=>(e.getAttribute('aria-label')||e.title||e.textContent||'').trim();
  const visible=e=>!e.closest('pre,code,[hidden],[aria-hidden=true],[data-message-author-role],nav,aside')&&
    e.getClientRects().length&&getComputedStyle(e).visibility==='visible';
  const isStop=e=>stop.test(name(e))||/^(stop|interrupt)(-generation|-turn|-task)?-button$/.test(e.dataset.testid||'')||
    /^(parar de gerar|parar resposta|interromper turno|stop streaming|stop generating response)$/i.test(name(e));
  let previousSteps=null, pulseUntil=0, stepOnly=false;
  function observe(now){
    const root=document.querySelector('main,[role=main]')||document.body;
    // Local Codex can render the composer outside main and commands inside assistant turns.
    const buttons=[...document.querySelectorAll('button,[role=button]')].filter(e=>
      !e.closest('pre,code,nav,aside,[hidden],[data-message-author-role=user]')&&e.getClientRects().length);
    const steps=new Set();
    for(const e of root.querySelectorAll('span,div,button,summary,[role=status]')){
      if(e.childElementCount||e.closest('pre,code,textarea,[contenteditable=true],[data-message-author-role=user],nav,aside,[hidden]'))continue;
      if(/^(comando executado|executou um comando|ran command|command executed|executando comando|running command)$/i.test(e.textContent.trim())&&e.getClientRects().length)
        steps.add(e);
    }
    if(previousSteps&&[...steps].some(e=>!previousSteps.has(e)))pulseUntil=now+20000;
    previousSteps=steps;
    if(buttons.some(e=>!e.disabled&&isStop(e)))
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
    return now<pulseUntil?'step':'idle';
  }
  let url='',mode='idle',quiet=0,last=0,cancelled=false,pending=false;
  function scan(){
    pending=false;
    if(!route()){url='';return}
    const now=Date.now();
    if(url!==location.href){
      url=location.href;previousSteps=null;pulseUntil=0;stepOnly=false;
      mode='idle';quiet=last=0;cancelled=false;
    }
    const status=observe(now), events=[];
    if(status==='step'){
      if(mode==='idle')stepOnly=true;
    }else if(status!=='idle'){
      pulseUntil=0;stepOnly=false;
    }
    const previous=mode;
    if(status==='step'||status==='working'||status==='thinking'){
      if(mode==='idle')cancelled=false;
      mode=status==='step'?'working':status;quiet=0;
    }else if(mode!=='idle'){
      if(status==='cancel')cancelled=true;
      if(!quiet)quiet=now;
      if(status!=='idle'||now-quiet>=5000){
        if(!cancelled&&!stepOnly)events.push({kind:status==='error'?'error':'success',target:crypto.randomUUID()});
        mode='idle';quiet=0;stepOnly=false;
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
    if(route()&&b&&isStop(b))cancelled=true;
  },true);
  new MutationObserver(()=>{if(route()||url)schedule()}).observe(document.body,{
    subtree:true,childList:true,characterData:true,attributes:true,
    attributeFilter:['aria-label','data-status','data-task-status','hidden','disabled']
  });
  setInterval(()=>{if(route()||url)schedule()},1800);
  document.addEventListener('visibilitychange',schedule);
  schedule();
})();
