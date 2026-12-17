/* Counts only explicit Claude task UI. No network, no chat prose, no task descriptions stored. */
(function(g){
 const norm=s=>String(s||'').replace(/[\s\u00a0]+/g,' ').trim();
 const header=/^(?:tarefas em segundo plano|background tasks|background agents|subagentes|subagents)(?:\s*\(\d+\))?$/i;
 const running=/^(?:em execução|em andamento|running|in progress|active|ativos?|ativas?)\s*[:·–-]?\s*\(?([\d]{1,3})\)?$/i;
 const direct=/^(?:(\d{1,3})\s+(?:background tasks?|subagents?|subagentes?|tarefas em segundo plano)\s+(?:running|active|em execução|ativ[oa]s?)|(?:background tasks?|subagents?|subagentes?|tarefas em segundo plano)\s*[:·–-]?\s*(\d{1,3})\s*(?:running|active|em execução|ativ[oa]s?))$/i;
 const selector='h1,h2,h3,h4,[role="heading"],[role="tab"],button,[aria-label],span,div,p';
 const excluded='pre,code,textarea,[contenteditable="true"],[data-testid="user-message"],[data-testid="assistant-message"],[data-message-author-role],#cezbyte-extension-root';
 const usable=e=>e&&e.getClientRects().length>0&&!e.closest('[hidden],[aria-hidden="true"],'+excluded);
 const labels=e=>{const text=String(e.textContent||'');return [norm(e.getAttribute('aria-label')),norm(e.getAttribute('title')),text.length<=130?norm(text):'',text.length<=130?norm(e.innerText):''].filter(x=>x&&x.length<=100);};
 function countIn(root){for(const e of [root,...root.querySelectorAll(selector)]){for(const s of labels(e)){const m=running.exec(s);if(m&&usable(e))return Number(m[1]);}}return null;}
 function scan(doc){const nodes=Array.from(doc.querySelectorAll(selector));for(const e of nodes){for(const s of labels(e)){const m=direct.exec(s);if(m&&usable(e))return Number(m[1]||m[2]);}}
  for(const e of nodes){if(!labels(e).some(s=>header.test(s))||!usable(e))continue;let p=e;for(let i=0;p&&i<9&&p!==doc.body&&p!==doc.documentElement;i++,p=p.parentElement){const count=countIn(p);if(count!==null)return count;}}
  return null;
 }
 g.CezSubagents={scan};
})(globalThis);
