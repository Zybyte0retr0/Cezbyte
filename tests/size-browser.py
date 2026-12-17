"""Chromium, painel e nova guia reais, transporte da extensão simulado."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect

root = Path(os.environ.get('EXTENSION_PATH', Path(__file__).resolve().parents[1]))
base = 'https://panel.test/'
with sync_playwright() as w:
    browser = w.chromium.launch(executable_path='/usr/bin/chromium', headless=True)
    ctx = browser.new_context()
    ctx.route(base+'**', lambda route: route.fulfill(path=root/route.request.url.removeprefix(base)))
    ctx.add_init_script("""(()=>{
      const listeners=[];
      const read=()=>Number(localStorage.size)||132;
      const notify=()=>listeners.forEach(fn=>fn({size:{newValue:read()}},'local'));
      addEventListener('storage',notify);
      Object.assign(chrome,{
        storage:{local:{get:async()=>({size:read()}), set:async v=>{localStorage.size=v.size;notify()}},
          onChanged:{addListener:fn=>listeners.push(fn)}},
        runtime:{id:'test',onMessage:{addListener(){}},sendMessage:async()=>({
          settings:{enabled:true,size:read(),otherSites:true},
          snapshot:{monitored:3,codexCount:1,state:'working',busy:{codex:true,state:'working'}}
        })}
      });
    })()""")
    errors=[]
    ctx.on('page',lambda p:p.on('pageerror',lambda e:errors.append(str(e))))
    tab=ctx.new_page()
    tab.goto(base+'newtab/index.html')
    panel=ctx.new_page()
    panel.set_viewport_size({'width':330,'height':340})
    panel.goto(base+'popup.html')
    pet=tab.locator('#pet')
    slider=panel.get_by_role('slider',name='Tamanho do mascote')
    def verify(px):
        expect(pet).to_have_css('width',str(px)+'px')
        expect(pet).to_have_css('height',str(px)+'px')
        expect(slider).to_have_value(str(px))
        expect(panel.locator('#pixels')).to_have_text(f'{px} px')
    verify(132)
    panel.click('#smaller')
    verify(128)
    slider.press('Home')
    verify(48)
    expect(panel.locator('#smaller')).to_be_disabled()
    tab.wait_for_function("""()=>{
      const s=document.getElementById('cezbyte-extension-root').shadowRoot;
      const t=s.getElementById('tag').getBoundingClientRect();
      return t.right<=innerWidth && t.bottom<=s.getElementById('pet').getBoundingClientRect().top
    }""",timeout=3000)
    panel.reload()
    verify(48)
    panel.click('#larger')
    verify(52)
    slider.press('End')
    verify(220)
    expect(panel.locator('#larger')).to_be_disabled()
    panel.click('#resetSize')
    verify(132)
    slider.evaluate("el=>{el.value=80;el.dispatchEvent(new Event('input'))}")
    verify(80)
    tab.reload()
    verify(80)
    if os.environ.get('PREVIEW'):
        panel.screenshot(path=os.environ['PREVIEW'])
    assert not errors,errors
    print('PASS tamanho ao vivo, limites, etiqueta, persistência, botões e restauração')
    browser.close()
