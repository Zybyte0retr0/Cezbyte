/* Local DOM inspection only. Never reads credentials, network requests or other websites. */
(function(g){
 const isClaude=h=>h==='claude.ai'||h.endsWith('.claude.ai');
 const STOP=/^(?:stop|interrupt|cancel|abort|pause|parar|interromper|cancelar)(?:\s+(?:generating|generation|response|task|agent|run|session|streaming|execution|request|response generation|current task|resposta|geração|tarefa|sessão|execução|a execução))?[.!]?$/i;
 const THINK=/^(?:thinking|reasoning|planning|analyzing|reading|exploring|researching|pensando|raciocinando|planejando|analisando|lendo|explorando)(?:\b|…)/i;
 const MAKE=/^(?:creating|editing|writing|patching|updating|applying (?:patch|changes)|criando|editando|escrevendo|atualizando|aplicando)(?:\b|…)/i;
 const WORK=/^(?:working|running|in progress|processing|generating|executing|coding|building|testing|compiling|streaming|queued|starting|trabalhando|executando|em andamento|processando|programando|compilando|testando|gerando|na fila|iniciando)(?:\b|…)/i;
 const DONE=/^(?:completed|complete|finished|done|success|succeeded|task completed|concluíd[oa]|finalizad[oa]|sucesso)[.! ]*$/i;
 const FAIL=/\b(?:failed|failure|exception|traceback|fatal|permission denied|command not found|cannot find|não foi possível|falhou|falha|erro|error|exit (?:code|status)\s*[:=]?\s*[1-9]\d*)\b/i;
 const LINE=/^(?:\s*(?:error(?:\s+\w+)?\s*:|fatal\s*:|traceback \(most recent call last\)|npm ERR!|npm error\b|error\[[A-Z0-9]+\]|(?:\w+Error|\w+Exception)\s*:|exit(?:ed)? (?:with )?(?:code|status)\s*[:=]?\s*[1-9]\d*\b|command failed\b|build failed\b|test(?:s)? failed\b|erro\s*:|falha\s*:|permission denied\b|command not found\b))/im;
 const BENIGN=/^(?:no errors?|0 errors?|without errors?|sem erros?|nenhum erro|error resolved|fixed the error|exit (?:code|status)\s*[:=]?\s*0)\b/i;
 const norm=t=>String(t||'').trim().replace(/\s+/g,' ');
 const attr=(e,k)=>e.getAttribute(k)||'';
 const label=e=>norm(attr(e,'aria-label')||attr(e,'title')||e.textContent);
 const visible=e=>!!e&&e.getClientRects().length>0&&!e.closest('[hidden],[aria-hidden="true"]');
 const skip=e=>!!e.closest('nav,aside,[role="navigation"],textarea,[contenteditable="true"],[data-testid="user-message"],[data-message-author-role="user"]');
 const tag=e=>[attr(e,'data-status'),attr(e,'data-state'),attr(e,'data-testid'),attr(e,'data-tool-status')].join(' ');
 function classify(doc,codePage){
  const root=doc.querySelector('main,[role="main"]')||doc.body;
  const all=q=>Array.from(root.querySelectorAll(q)).filter(e=>visible(e)&&!skip(e));
  const controls=Array.from(doc.querySelectorAll('button,[role="button"]')).filter(e=>visible(e)&&!skip(e));
  const stopEl=controls.find(e=>!e.disabled&&(STOP.test(label(e))||/^(?:stop|interrupt|cancel)-(?:button|generating|generation|response|run|session|task|execution)(?:-button)?$/i.test(attr(e,'data-testid'))));
  const nodes=all('[role="status"],[role="alert"],[role="log"],[aria-live],[aria-busy="true"],[data-status],[data-state],[data-tool-status],[data-testid*="status" i],[data-testid*="error" i],[data-testid*="progress" i],[data-testid*="tool" i],[data-testid*="terminal" i],[data-testid*="thinking" i],[data-testid*="streaming" i],[data-testid*="activity" i],[data-testid*="loading" i],[aria-label*="thinking" i],[aria-label*="working" i],[aria-label*="running" i],[aria-label*="generating" i]');
  const errors=[];let activity='',done=false,stream=false;
  const add=(el,raw,explicit=false)=>{const t=norm(raw);if(!t||BENIGN.test(t))return;if(explicit||FAIL.test(t)||LINE.test(raw)){const line=String(raw).split('\n').find(x=>LINE.test(x))||t;errors.push({el,key:norm(line).slice(0,300)});}};
  for(const e of nodes){const t=label(e),id=attr(e,'data-testid'),raw=attr(e,'data-tool-status')||attr(e,'data-status')||attr(e,'data-state');const signal=raw||t;const tool=/tool|terminal|command|execution|build|test-result/i.test(id)||attr(e,'role')==='log';
   if((THINK.test(signal)||MAKE.test(signal)||WORK.test(signal))&&(raw||t.length<140)&&(!tool||raw||t.length<100))activity=signal;
   if(DONE.test(raw)||DONE.test(t))done=true;
   if(attr(e,'aria-busy')==='true'||/^(?:streaming|running|loading|in_progress|pending)$/i.test(raw)||/^(?:streaming-indicator|loading-indicator|typing-indicator|thinking-indicator|agent-working|running-indicator)$/i.test(id))stream=true;
   if(/^(?:error|failed|failure|errored)$/i.test(raw))add(e,t||raw,true);
   else if(attr(e,'role')==='alert'||/error|failure/i.test(id)){if(t.length<2500)add(e,t);}
   else if(tool&&LINE.test(e.innerText||e.textContent||''))add(e,e.innerText||e.textContent);
  }
  for(const e of all('[data-is-streaming="true"],[data-streaming="true"],[data-testid="streaming-indicator"]'))stream=true;
  // Claude Code often renders terminal output in ordinary <pre> or log blocks.
  if(codePage)for(const e of all('pre,[role="log"]').slice(-35)){const t=e.innerText||e.textContent||'';if(LINE.test(t)&&!e.closest('[data-testid="code-block"],[data-testid="user-message"],[data-message-author-role="user"]'))add(e,t);}
  // Compact visible status labels in the session UI (not prose in chat messages).
  if(codePage)for(const e of all('span,div,p').slice(-1800)){if(e.childElementCount>0)continue;const t=norm(e.textContent);if(!t||t.length>140||e.closest('pre,code,[data-testid="user-message"],[data-message-author-role="user"]'))continue;
   if(/^(?:working|running|thinking|coding|processing|planning|generating|executing|trabalhando|pensando|programando|executando|running (?:command|tests|tool)|writing (?:code|file)|editing (?:file|code)|creating (?:file|patch))(?:\s*[.…]+|\s*·\s*\d+\s*[smh]|\s*\(\d+\s*[smh]\))$/i.test(t))activity=t;
   if(/^(?:exit(?:ed)? (?:with )?(?:code|status)\s*[:=]?\s*[1-9]\d*|command failed|build failed|test(?:s)? failed|execução falhou)(?:\b|$)/i.test(t))add(e,t,true);
  }
  const active=!!stopEl||!!activity||stream;let state='idle';if(active){const recentAssistant=all('[data-message-author-role="assistant"],[data-testid="assistant-message"]').slice(-1)[0];const writingCode=!!(recentAssistant&&recentAssistant.querySelector('pre code,[data-testid="code-block"]'));state=MAKE.test(activity)?'making':THINK.test(activity)?'thinking':codePage||writingCode||WORK.test(activity)&&/cod|build|test|execut/i.test(activity)?'working':'thinking';}
  const unique=errors.filter((e,i,a)=>!a.some((o,j)=>i!==j&&((e.el===o.el&&j<i)||(e.el!==o.el&&e.el.contains(o.el)))));
  return {active,state,done,errors:unique,signal:stopEl?'stop-control':activity?'status':stream?'streaming':'none'};
 }
 function composer(doc){return Array.from(doc.querySelectorAll('textarea,[contenteditable="true"][role="textbox"],div.ProseMirror[contenteditable="true"],[data-testid*="composer"] [contenteditable="true"]')).filter(e=>visible(e)&&!e.disabled&&!e.readOnly&&!e.closest('nav,aside,[role="navigation"]')).find(e=>e.getAttribute('type')!=='password')||null;}
 function connection(doc,path){if(/^\/(login|signup|auth)(?:\/|$)/i.test(path)||doc.querySelector('input[type="password"],input[autocomplete="one-time-code"]'))return 'login';return composer(doc)?'ready':'unknown';}
 function draft(doc,text){const el=composer(doc);if(!el)return {ok:false,message:'Campo de mensagem não localizado. Abra uma conversa.'};if(typeof text!=='string'||!text.trim()||text.length>30000)return {ok:false,message:'Texto inválido.'};if((el.value||el.textContent||'').trim())return {ok:false,message:'Há um rascunho no Claude. Não substituí o texto.'};el.focus();if(el.tagName==='TEXTAREA'){const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;setter.call(el,text);el.dispatchEvent(new Event('input',{bubbles:true}));}else{if(!doc.execCommand('insertText',false,text))return {ok:false,message:'Não foi possível inserir o rascunho. Cole manualmente.'};}return {ok:true,message:'Rascunho inserido. Revise e envie pelo Claude.'};}
 g.CezDetect={classify,isClaude,connection,draft};
})(globalThis);
