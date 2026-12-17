// Isolated world. No window messages, page scripts, cookie or field-value reads.
(() => {
  const root = document.getElementById('cezbyte-extension-root')?.shadowRoot;
  if (!root) return;
  const pet = root.getElementById('pet');
  const style = document.createElement('style');
  style.textContent = `
    :host(.piloting) #pet {
      pointer-events:none!important; width:min(64px,var(--pet-size,64px))!important; height:min(64px,var(--pet-size,64px))!important;
      left:var(--pilot-x)!important; top:var(--pilot-y)!important;
      transition:left .25s ease-out,top .25s ease-out,width .18s,height .18s;
    }
    :host(.piloting) #minis,:host(.piloting) #panel,:host(.piloting) #tag,
    :host(.piloting) #highlight {display:none!important}
    #pilot-pointer{position:fixed;left:0;top:0;pointer-events:none;width:17px;height:22px;
      transition:transform .25s ease-out;filter:drop-shadow(0 1px 2px #000)}
    #pilot-pointer::before{content:"";position:absolute;inset:0;background:#ffcb43;
      clip-path:polygon(0 0,100% 65%,56% 65%,34% 100%)}
    :host(.pilot-still) #pet,:host(.pilot-still) #pilot-pointer{transition:none}
    :host(.piloting) #pet::after{content:"IA";position:absolute;bottom:0;right:0;
      color:#161616;background:#ffca46;font:bold 10px system-ui;border-radius:6px;padding:2px 5px}
  `;
  const pointer = document.createElement('div');
  pointer.id='pilot-pointer';
  pointer.hidden=true;
  root.append(style,pointer);
  const host=root.host;
  let owner, timer, refs=new Map(), lastTarget;
  const doc=crypto.randomUUID?.() || Math.random().toString(36);
  const interactive='a[href],button,input,textarea,select,[role=button],[role=link],[contenteditable=true],[role=checkbox],[role=tab],[tabindex="0"]';
  const blocked='input[type=password],input[type=file],input[autocomplete*=password],input[autocomplete*=cc-],input[autocomplete=one-time-code],iframe,object,embed';
  const sensitive=/senha|password|passcode|token|api.key|security.code|cvv|cvc|cart[aã]o|card.number|credit.card|iban|pix|one.time|\botp\b|\bcpf\b|bank.account|routing.number/i;
  const scrub=s=>s.replace(/(?:\d[ -]?){9,}|[\w.+-]+@[\w.-]+|[\w-]{30,}/g,'[oculto]');
  function visible(e) {
    return !!e?.isConnected && !e.closest('[hidden],[inert],[aria-hidden=true],#cezbyte-extension-root') &&
      e.checkVisibility?.({opacityProperty:true,visibilityProperty:true,checkOpacity:true,checkVisibilityCSS:true})!==false &&
      !!e.getClientRects().length && getComputedStyle(e).visibility==='visible';
  }
  function label(e) {
    const ids=e.getAttribute('aria-labelledby')?.split(/\s+/).slice(0,5)||[];
    const named=ids.map(id=>document.getElementById(id)?.innerText).filter(Boolean).join(' ');
    const caption=e.isContentEditable||e.matches('textarea,input,select,[role=textbox]')?'':e.innerText;
    return (named || e.getAttribute('aria-label') || e.labels?.[0]?.innerText ||
      e.getAttribute('placeholder') || caption || e.title || e.name || '').trim().replace(/\s+/g,' ').slice(0,120);
  }
  function secret(e) {
    return e.matches(blocked) || sensitive.test([label(e),e.id,e.name,e.autocomplete].join(' '));
  }
  function protect() {
    if ([...document.querySelectorAll('input,textarea,[contenteditable=true]')].some(e=>visible(e)&&secret(e)))
      throw Error('Há um campo protegido nesta página. Continue manualmente.');
  }
  // Reduced accessibility tree. Only expose structure, labels and control
  // references, never field values or attributes containing raw HTML.
  function hierarchy(){
    const nodes=[],parents=new Map(),byNode=new Map();
    for(const [ref,{e}] of refs)byNode.set(e,ref);
    const semantics='main,nav,form,section,article,header,footer,aside,fieldset,h1,h2,h3,h4,h5,h6,[role]';
    for(const e of document.querySelectorAll(semantics+','+interactive)){
      if(nodes.length>=180)break;
      const ref=byNode.get(e);
      if(!ref&&(!e.matches(semantics)||!visible(e)||e.matches('input,textarea,select,[contenteditable],[role=textbox]')))continue;
      let parent=e.parentElement;
      while(parent&&!parents.has(parent))parent=parent.parentElement;
      const role=e.getAttribute('role')||e.localName;
      const name=e.matches('h1,h2,h3,h4,h5,h6,[role=heading]')?label(e):e.getAttribute('aria-label');
      parents.set(e,nodes.length);
      nodes.push({parent:parents.get(parent),role,ref,name:!ref&&name?scrub(name.slice(0,100)):undefined});
    }
    return nodes;
  }
  function observe() {
    refs.clear();
    const elements=[];
    for(const e of document.querySelectorAll(interactive)) {
      if(elements.length>=100)break;
      if(!visible(e)||secret(e)||e.disabled||e.getAttribute('aria-disabled')==='true')continue;
      const r=e.getBoundingClientRect();
      const ref='e'+(refs.size+1);
      refs.set(ref,{e,label:label(e),href:e.href});
      elements.push({ref,role:e.getAttribute('role')||(e.matches('button')?'button':e.matches('a')?'link':e.type||e.localName),
        label:scrub(label(e)),visible:r.bottom>0&&r.top<innerHeight,checked:e.checked});
    }
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    let text='',n,count=0;
    while(text.length<4500 && ++count<12000 && (n=walker.nextNode())) {
      const e=n.parentElement;
      if(!n.data.trim()||!e||e.closest('script,style,noscript,textarea,select,[contenteditable]')||!visible(e)) continue;
      const range=new Range();
      range.selectNodeContents(n);
      const r=range.getBoundingClientRect();
      if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)continue;
      const line=n.data.trim().slice(0,1500);
      text+=(sensitive.test(line)?'[protegido]':scrub(line))+'\n';
    }
    return {doc,origin:location.origin,title:scrub(document.title.slice(0,120)),width:innerWidth,height:innerHeight,scrollY,text,elements,tree:hierarchy()};
  }
  function move(x,y,mode) {
    globalThis.cezAgentMode=mode;
    host.style.setProperty('--pilot-x',Math.max(0,Math.min(innerWidth-64,x+(x>innerWidth-90?-73:14)))+'px');
    host.style.setProperty('--pilot-y',Math.max(0,Math.min(innerHeight-64,y-35))+'px');
    pointer.style.transform='translate('+x+'px,'+y+'px)';
  }
  function start(id,still) {
    if(!owner){
      const r=pet.getBoundingClientRect();
      move(r.left,r.top,'thinking');
      host.classList.add('piloting');
      host.classList.toggle('pilot-still',still||matchMedia('(prefers-reduced-motion: reduce)').matches);
      pointer.hidden=false;
    }
    owner=id;
    clearTimeout(timer);
    timer=setTimeout(end,15000);
  }
  function end() {
    clearTimeout(timer);
    owner=null;
    globalThis.cezAgentMode=null;
    pointer.hidden=true;
    host.classList.remove('piloting','pilot-still');
    host.style.removeProperty('--pilot-x');
    host.style.removeProperty('--pilot-y');
    refs.clear();
    lastTarget=null;
  }
  addEventListener('keydown',e=>{
    if(e.isTrusted&&e.key==='Escape'&&owner){
      chrome.runtime.sendMessage({type:'agent:stop',id:owner}).catch(()=>{});
      end();
    }
  },true);
  addEventListener('pagehide',end);
  function target(a,verify) {
    let {x,y}=a;
    const record=refs.get(a.ref);
    if(a.ref){
      const e=record?.e;
      if(!record||!visible(e)||record.label!==label(e)||record.href!==e.href)throw Error('Alvo alterado.');
      if(!verify)e.scrollIntoView({block:'center',behavior:'instant'});
      const r=e.getBoundingClientRect();
      x=Math.floor(r.left+r.width/2);
      y=Math.floor(r.top+r.height/2);
    }
    const hit=document.elementFromPoint(x,y);
    const e=hit?.closest(interactive)||hit;
    if(!visible(e)||secret(e)||e.disabled||e.getAttribute('aria-disabled')==='true'||
      (record && e!==record.e) || hit.closest('iframe,#cezbyte-extension-root'))throw Error('Alvo inacessível ou coberto.');
    const field=e.matches('input[type=text],input:not([type]),input[type=search],input[type=email],input[type=url],textarea,[contenteditable=true]');
    if(a.action==='type'&&(!field||e.readOnly))throw Error('Campo indisponível.');
    const result={x,y,label:label(e),tag:e.localName,href:e.href||'',search:field&&
      (e.type==='search'||e.getAttribute('role')==='searchbox'||/^(pesquis|busca|search)/i.test(label(e)))};
    if(verify){
      if(lastTarget?.e!==e||lastTarget.details!==JSON.stringify(result))throw Error('Alvo mudou. Ação cancelada.');
      if(a.action==='type'||a.action==='key'){
        e.focus({preventScroll:true});
        if(document.activeElement!==e)throw Error('Foco indisponível.');
        if(a.action==='type'){
          if(e.select)e.select();
          else{
            const range=document.createRange();
            range.selectNodeContents(e);
            const selection=getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
          }
        }
      }
    }else{
      lastTarget={e,details:JSON.stringify(result)};
      move(x,y,a.action==='type'?'working':'processing');
    }
    return result;
  }
  function handle(m) {
    if(m.op==='end'){if(owner===m.id)end();return true;}
    if(m.url!==location.href||(m.doc&&m.doc!==doc))throw Error('A página mudou.');
    if(m.op==='observe'){
      protect();
      start(m.id,m.still);
      globalThis.cezAgentMode='inspecting';
      return observe();
    }
    if(owner!==m.id)throw Error('Controle interrompido.');
    start(m.id,m.still);
    if(m.op==='pulse')return true;
    protect();
    if(m.op==='scroll'){
      move(Math.round(innerWidth*.6),Math.round(innerHeight*.6),'processing');
      window.scrollBy({top:m.action.pixels,behavior:'instant'});
      return true;
    }
    if(m.op==='target'||m.op==='verify')return target(m.action,m.op==='verify');
    if(m.op==='check')return true;
    throw Error('Operação inválida.');
  }
  chrome.runtime.onMessage.addListener((m,s,reply)=>{
    if(m?.type!=='agent:page'||s.id!==chrome.runtime.id||
      s.url?.split('?')[0]!==chrome.runtime.getURL('agent/index.html'))return;
    try{reply({data:handle(m)})}catch(e){reply({error:e.message})}
  });
})();
