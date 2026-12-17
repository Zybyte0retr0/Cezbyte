(()=>{
  const $=id=>document.getElementById(id);
  const date=new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long'});
  const time=new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit'});
  function tick(){
    const now=new Date();
    $('clock').textContent=time.format(now);
    $('date').textContent=date.format(now);
    setTimeout(tick,60000-now.getTime()%60000);
  }
  tick();

  function stars(){
    const canvas=$('stars'),ctx=canvas.getContext('2d');
    canvas.width=innerWidth;
    canvas.height=innerHeight;
    let seed=175;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    ctx.fillStyle='#fff4d7';
    for(let i=0;i<canvas.width*canvas.height/3200;i++){
      const x=rand()*innerWidth,y=rand()*innerHeight;
      ctx.globalAlpha=(.12+rand()*.55)*(Math.abs(x-innerWidth/2)<260 ? .4 : 1);
      ctx.beginPath();
      ctx.arc(x,y,.35+rand()**4,0,Math.PI*2);
      ctx.fill();
    }
  }
  stars();
  window.addEventListener('resize',stars);

  // No autocomplete requests, external fonts or favicon lookups.
  function address(text){
    if(!text||/\s/.test(text))return null;
    try{
      const explicit=/^https?:\/\//i.test(text);
      const url=new URL(explicit?text:'https://'+text);
      if(url.username||url.password)return null;
      if(!explicit&&!url.hostname.includes('.')&&url.hostname!=='localhost')return null;
      return url.href;
    }catch{return null}
  }
  $('search').onsubmit=async e=>{
    e.preventDefault();
    const text=$('query').value.trim();
    if(!text)return;
    const url=address(text);
    if(url){location.assign(url);return}
    try{await chrome.search.query({text,disposition:'CURRENT_TAB'})}
    catch{$('message').textContent='Use a barra de endereço do navegador para pesquisar.'}
  };
  const defaults=[
    {name:'Codex',url:'https://chatgpt.com/codex'},
    {name:'Claude',url:'https://claude.ai/'},
    {name:'ChatGPT',url:'https://chatgpt.com/'},
  ];
  const icons=new Map([
    [defaults[0].url,'M4 6l6 6-6 6m9 0h7'],
    [defaults[1].url,'M12 2v20M2 12h20M5 5l14 14M5 19L19 5M3 8l18 8M3 16l18-8M8 3l8 18M8 21l8-18'],
    [defaults[2].url,'M21 11a9 9 0 0 1-13 8l-5 2 1-5a9 9 0 1 1 17-5M8 10h8M8 14h5'],
    ['add','M12 4v16M4 12h16']
  ]);
  const dialog=document.querySelector('dialog');
  let links=[],index=-1;
  function edit(i){
    index=i;
    const item=links[i];
    $('title').textContent=item?'Editar atalho':'Adicionar atalho';
    $('name').value=item?.name||'';
    $('address').value=item?.url||'';
    $('address').setCustomValidity('');
    $('remove').hidden=!item;
    dialog.showModal();
  }
  function render(items){
    links=items||defaults;
    $('links').replaceChildren();
    for(const [i,item] of [...links,null].entries()){
      const tile=document.createElement('div');
      tile.className='tile';
      const link=document.createElement(item?'a':'button');
      const name=item?.name||'Adicionar';
      link.title=name;
      if(item){
        const url=address(item.url);
        if(!url)continue;
        link.href=url;
      }else{
        link.className='add';
        link.onclick=()=>edit(-1);
      }
      const icon=document.createElement('span');
      icon.className='icon';
      icon.setAttribute('aria-hidden','true');
      const path=icons.get(item?.url||'add');
      if(path)icon.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
      else icon.textContent=Array.from(name)[0].toUpperCase();
      const label=document.createElement('small');
      label.textContent=name;
      link.append(icon,label);
      tile.append(link);
      if(item){
        const more=document.createElement('button');
        more.className='more';
        more.setAttribute('aria-label','Editar '+name);
        more.textContent='⋮';
        more.onclick=()=>edit(i);
        tile.append(more);
      }
      $('links').append(tile);
    }
  }
  async function save(items){
    await chrome.storage.local.set({newTabLinks:items});
    render(items);
    dialog.close();
  }
  $('cancel').onclick=()=>dialog.close();
  $('remove').onclick=()=>save(links.filter((_,i)=>i!==index));
  $('address').oninput=()=>$('address').setCustomValidity('');
  $('edit').onsubmit=e=>{
    e.preventDefault();
    const url=address($('address').value.trim());
    if(!url){
      $('address').setCustomValidity('Informe um endereço HTTP ou HTTPS válido.');
      $('address').reportValidity();
      return;
    }
    const items=links.slice();
    items[index<0?items.length:index]={name:$('name').value.trim()||new URL(url).hostname,url};
    save(items);
  };
  chrome.storage.local.get('newTabLinks').then(x=>render(x.newTabLinks));
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==='local'&&changes.newTabLinks)render(changes.newTabLinks.newValue);
  });
})();
