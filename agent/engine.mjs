import {web,validate,protectedText} from './policy.mjs';
import {plan} from './planner.mjs';

const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const remote=p=>['openai','anthropic'].includes(p);

export class Task {
  constructor(config,ui){
    this.config=config;
    this.ui=ui;
    this.id=crypto.randomUUID();
    this.tabs=new Map([[1,config.tab]]);
    this.tab=config.tab;
    this.allowed=new Set();
    this.abort=new AbortController();
    this.signal=this.abort.signal;
    this.history=[];
  }
  check(){this.signal.throwIfAborted()}
  stop(reason='Tarefa interrompida.'){
    if(!this.signal.aborted)this.abort.abort(Error(reason));
    this.release();
    this.detach();
  }
  async detach(){
    const target=this.target;
    this.target=null;
    if(target)await chrome.debugger.detach(target).catch(()=>{});
  }
  async ask(text,image){
    this.check();
    await this.ui.ask(text,this.signal,image);
    this.check();
  }
  async current(){
    this.check();
    const t=await chrome.tabs.get(this.tab);
    this.check();
    if(!t.active)throw Error('A aba de trabalho perdeu a seleção.');
    if(t.status!=='complete'||t.pendingUrl||t.url!==this.url)throw Error('A página mudou.');
    return t;
  }
  async page(op,action){
    this.check();
    const r=await chrome.tabs.sendMessage(this.tab,{type:'agent:page',id:this.id,op,action,
      url:this.url,doc:this.doc,still:this.still},{frameId:0});
    this.check();
    if(!r||r.error)throw Error(r?.error||'Página indisponível.');
    return r.data;
  }
  release(){
    clearInterval(this.pulse);
    this.doc=null;
    return chrome.tabs.sendMessage(this.tab,{type:'agent:page',id:this.id,op:'end'},{frameId:0}).catch(()=>{});
  }
  async observe(){
    for(let i=0;i<100;i++){
      this.check();
      const t=await chrome.tabs.get(this.tab);
      if(!t.active)throw Error('Selecione a aba de trabalho.');
      if(t.status!=='complete'||t.pendingUrl){await sleep(200);continue}
      const {origin}=web(t.url);
      this.url=t.url;
      this.doc=null;
      if(!this.allowed.has(origin)){
        const {provider}=this.config;
        const notice=remote(provider)?'O pedido, texto visível, nomes dos controles e histórico da tarefa serão enviados à API '+provider+'. Pode haver custos.':'Os dados da página serão processados localmente.';
        await this.ask('Permitir leitura e controle nesta tarefa?\n'+origin+'\n'+notice+'\nUse apenas páginas sem dados privados.');
        this.allowed.add(origin);
        this.ui.log('Autorizado · '+origin);
        continue;
      }
      try{
        const page=await this.page('observe');
        this.doc=page.doc;
        clearInterval(this.pulse);
        this.pulse=setInterval(()=>this.page('pulse').catch(()=>{}),4000);
        return page;
      }catch(e){
        if(!/Receiving end|connection|port closed|página mudou/i.test(e.message))throw e;
        if(i>=12)throw Error('Não foi possível acessar esta página. Recarregue a aba e verifique as permissões.');
        await sleep(250);
      }
    }
    throw Error('A página não terminou de carregar.');
  }
  async withDebugger(run){
    const target={tabId:this.tab};
    await this.current();
    await chrome.debugger.attach(target,'1.3');
    this.target=target;
    const send=(method,params)=>{
      this.check();
      return chrome.debugger.sendCommand(target,method,params);
    };
    try{
      await this.current();
      await this.page('check');
      return await run(send);
    }finally{await this.detach()}
  }
  async input(a,page){
    const t=await this.page('target',a);
    const point='('+t.x+', '+t.y+')';
    // All clicks and key presses are gated, including coordinates and disguised buttons.
    const safeSearch=a.action==='type'&&t.search&&this.config.goal.includes(a.text);
    if(a.action!=='move'&&!safeSearch){
      const details=[page.origin,a.action+' '+point,t.tag+' · '+t.label,t.href,
        a.text?'Inserir: '+a.text:a.key].filter(Boolean).join('\n');
      await this.ask('Autorizar uma ação? Confira se há envio ou transação.\n'+details);
    }
    await sleep(this.still?20:300);
    await this.withDebugger(async send=>{
      const xy={x:t.x,y:t.y};
      await send('Input.dispatchMouseEvent',{...xy,type:'mouseMoved'});
      await this.page('verify',a);
      if(a.action==='move')return;
      if(a.action==='type')return send('Input.insertText',{text:a.text});
      if(a.action==='key'){
        const code={Enter:13,Space:32,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40}[a.key];
        const key={key:a.key==='Space'?' ':a.key,code:a.key,windowsVirtualKeyCode:code};
        await send('Input.dispatchKeyEvent',{...key,type:'keyDown',text:a.key==='Enter'?'\r':a.key==='Space'?' ':''});
        return send('Input.dispatchKeyEvent',{...key,type:'keyUp'});
      }
      for(let i=1;i<=(a.action==='double'?2:1);i++){
        if(i===2)await this.page('verify',a);
        const event={...xy,button:'left',clickCount:i};
        await send('Input.dispatchMouseEvent',{...event,type:'mousePressed',buttons:1});
        await send('Input.dispatchMouseEvent',{...event,type:'mouseReleased',buttons:0});
      }
    });
  }
  async execute(a,page){
    await this.current();
    await this.page('check');
    switch(a.action){
      case 'wait':return sleep(800);
      case 'scroll':return this.page('scroll',a);
      case 'screenshot':{
        if(this.config.provider==='chrome')throw Error('O modelo local está em modo texto.');
        const {data}=await this.withDebugger(send=>send('Page.captureScreenshot',{format:'jpeg',quality:65,captureBeyondViewport:false}));
        this.check();
        if(remote(this.config.provider)){
          await this.ask('Enviar esta imagem para '+this.config.provider+'? Verifique dados pessoais e financeiros.',data);
          this.image=data;
        }else this.ui.image(data);
        return;
      }
      case 'navigate':
      case 'open':{
        if(a.action==='open'&&this.tabs.size>=5)throw Error('Limite de abas atingido.');
        await this.ask((a.action==='open'?'Abrir nova aba?':'Navegar nesta aba?')+'\n'+a.url);
        const t=await this.current();
        await this.release();
        this.check();
        if(a.action==='open'){
          const created=await chrome.tabs.create({windowId:t.windowId,url:a.url,active:true});
          this.tab=created.id;
          this.tabs.set(this.tabs.size+1,this.tab);
        }else await chrome.tabs.update(this.tab,{url:a.url});
        return;
      }
      case 'switch':
        await this.release();
        this.check();
        this.tab=this.tabs.get(a.tab);
        await chrome.tabs.update(this.tab,{active:true});
        return;
      default:return this.input(a,page);
    }
  }
  async run(){
    const {goal,provider}=this.config;
    if(protectedText(goal))throw Error('Remova dados sensíveis do pedido.');
    const timeout=setTimeout(()=>this.stop('Tempo máximo de cinco minutos.'),300000);
    let failures=0;
    try{
      const cfg=await chrome.storage.local.get({reduceMotion:false});
      this.still=cfg.reduceMotion;
      this.check();
      await chrome.tabs.update(this.tab,{active:true});
      for(let i=1;i<=24;i++){
        this.ui.state('Etapa '+i+' · Lendo a página…');
        const page=await this.observe();
        const tab=[...this.tabs].find(([,id])=>id===this.tab)[0];
        this.ui.state('Etapa '+i+' · Planejando…');
        const context={goal,page,tab,tabs:[...this.tabs.keys()],vision:remote(provider),history:this.history};
        let a;
        try{
          a=validate(await plan(this.config,context,this.image,this.signal),page,this.tabs);
          this.image=null;
          this.check();
          if(a.action==='done')return a.text;
          this.ui.state('Etapa '+i+' · '+a.action);
          await this.execute(a,page);
          this.check();
          this.history.push({tab,action:a,observed:page.text.slice(0,650)});
          this.ui.log('Aba '+tab+' · '+a.action);
          failures=0;
        }catch(e){
          this.check();
          if(provider==='local'||! /Alvo |página mudou|ação JSON|Comando inválido|Campo indisponível/i.test(e.message)||++failures>2)throw e;
          this.ui.log('Reavaliando · '+e.message);
          this.history.push({tab,error:e.message});
        }
        await sleep(550);
      }
      throw Error('Limite de 24 etapas atingido.');
    }finally{
      clearTimeout(timeout);
      await this.release();
      await this.detach();
    }
  }
}
