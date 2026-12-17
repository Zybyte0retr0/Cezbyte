"""Test actual pointer events and canvas poses with extension messaging simulated."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root = Path(os.environ.get('EXTENSION_PATH', Path(__file__).resolve().parents[1]))
with sync_playwright() as w:
    browser = w.chromium.launch(executable_path='/usr/bin/chromium', headless=True)
    page = browser.new_page(viewport={'width': 850, 'height': 650})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(3000)
    page.set_content('<body>Área de teste</body>')
    page.evaluate("""()=>{
      window.calls=[];
      window.saved={position:{x:300,y:240}};
      window.snapshot={state:'idle',alerts:[]};
      window.chrome={
        runtime:{id:'test',sendMessage:async m=>{
          calls.push(m.type);
          return {snapshot,settings:{enabled:true,otherSites:true,size:132,reduceMotion:false}};
        },onMessage:{addListener:f=>window.receive=f}},
        storage:{local:{get:async()=>saved,set:async v=>Object.assign(saved,v)},onChanged:{addListener(){}}}
      };
      window.publish=(state,alert=null)=>{
        window.snapshot={state,alert,alerts:[]};
        receive({type:'CEZ_SNAPSHOT',snapshot},{id:'test'},()=>{});
      };
    }""")
    page.add_script_tag(path=str(root/'motion.js'))
    page.evaluate("""()=>{
      const draw=CezMotion.draw;
      CezMotion.draw=(ctx,params)=>{
        draw(ctx,params);
        if(ctx.canvas.id==='mainCanvas')window.rendered=params;
      };
    }""")
    for f in ['mini-layout.js','content.js']:
        page.add_script_tag(path=str(root/f))

    def pose(name):
        page.wait_for_function('name=>window.rendered?.mode===name',arg=name)

    pet = page.locator('#pet')
    panel = page.locator('#panel')
    mouse = page.mouse
    pose('idle')
    mouse.move(366,306)
    pose('wink')
    for x in [400,328,400,328]:
        mouse.move(x,306,steps=4)
    assert page.evaluate("rendered.mode!=='heart'")
    pose('idle')
    mouse.move(100,100)
    mouse.move(330,306)
    for x in [402,330,402,330]:
        mouse.move(x,306,steps=4)
    pose('heart')
    expect(panel).to_be_hidden()
    page.evaluate("publish('working')")
    pose('working')
    mouse.click(366,306)
    expect(panel).to_be_hidden()
    page.evaluate("publish('idle')")
    pose('idle')
    mouse.down()
    pose('heart')
    mouse.up()
    expect(panel).to_be_hidden()
    pose('idle')
    mouse.click(366,306)
    expect(panel).to_be_visible()
    mouse.click(366,306)
    expect(panel).to_be_hidden()
    print('PASS hover, strokes, activity priority, hold without opening panel, normal click')

    mouse.down()
    mouse.move(550,365,steps=7)
    pose('turbo')
    page.wait_for_function('rendered.direction>0.02')
    mouse.up()
    pose('landing')
    pose('idle')
    assert page.evaluate('saved.position') == {'x':484,'y':299}
    assert pet.bounding_box()['x']==484
    mouse.down()
    mouse.move(480,345,steps=3)
    pose('turbo')
    page.evaluate("document.getElementById('cezbyte-extension-root').shadowRoot.getElementById('pet').releasePointerCapture(1)")
    mouse.move(479,345)
    mouse.up()
    pose('idle')
    assert pet.bounding_box()['x']==484
    mouse.move(550,365)
    mouse.down()
    page.evaluate("publish('success',{kind:'success',id:'a1',read:false})")
    pose('success')
    mouse.up()
    assert 'CEZ_OPEN' not in page.evaluate('calls')
    mouse.click(550,365)
    assert page.evaluate("calls.filter(t=>t==='CEZ_OPEN').length")==1
    print('PASS drag, rebound, cancel, alert arriving during gesture and explicit acknowledgement')

    page.evaluate("publish('idle')")
    page.emulate_media(reduced_motion='reduce')
    mouse.move(100,100)
    mouse.move(550,365)
    page.wait_for_function('rendered.still')
    pose('idle')
    for mode in ('working','thinking','error','success','sleep'):
        page.evaluate('state=>publish(state)',mode)
        pose(mode)
        assert page.evaluate('rendered.still')
    assert not errors,errors
    print('PASS reduced motion and no browser errors')
    browser.close()
