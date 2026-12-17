"""Chromium UI test with a shared store standing in for extension APIs."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root=Path(os.environ.get('EXTENSION_PATH',Path(__file__).resolve().parents[1]))
manifest=json.loads((root/'manifest.json').read_text())
base='https://test.invalid/'
ntp=base+manifest['chrome_url_overrides']['newtab']
assert 'search' in manifest['permissions']
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True)
    b=browser.new_context(viewport={'width':1280,'height':800})
    b.set_default_timeout(4000)
    def asset(route):
        rel=route.request.url.removeprefix(base)
        if rel=='example':
            return route.fulfill(content_type='text/html',body='<body>Outra aba</body>')
        file=(root/rel).resolve()
        assert root in file.parents
        route.fulfill(path=file)
    b.route(base+'**',asset)
    b.add_init_script("""(()=>{
        const read=k=>JSON.parse(localStorage.getItem(k)||'null');
        window.events=[];
        const runtime={id:'test',onMessage:{addListener:f=>window.receive=f},
          sendMessage:async m=>{
            if(m.type==='CEZ_PET'){
              const pet=read('pet')||{};
              pet.input=m.at;
              if(m.pose){pet.pose=m.pose;pet.start=m.at}
              localStorage.setItem('pet',JSON.stringify(pet));
            }
            return {snapshot:read('snapshot')||{state:'idle'},pet:read('pet'),
              settings:{enabled:true,size:132,reduceMotion:false,otherSites:true}};
          }};
        Object.assign(chrome,{runtime,search:{query:async x=>window.queryArgs=x},
          storage:{local:{get:async()=>read('local')||{},set:async x=>localStorage.setItem('local',JSON.stringify({...read('local'),...x}))},
            onChanged:{addListener:f=>events.push(f)}}});
        let m;
        Object.defineProperty(window,'CezMotion',{get:()=>m,set:obj=>{
          m=obj;
          const draw=m.draw;
          m.draw=(ctx,params)=>{
            draw(ctx,params);
            if(ctx.canvas.id==='mainCanvas')window.frame=params;
          };
        }});
    })()""")
    errors=[]
    b.on('page',lambda p:p.on('pageerror',lambda e:errors.append(str(e))))
    a=b.new_page()
    a.goto(base+'example')
    for name in ['motion.js','mini-layout.js','content.js']:
        a.add_script_tag(path=str(root/name))
    expect(a.locator('#pet')).to_be_visible()
    a.mouse.move(1196,714)
    a.mouse.down()
    a.mouse.move(940,460,steps=5)
    a.mouse.up()
    a.wait_for_function("frame.mode==='landing'")
    pos=a.locator('#pet').bounding_box()
    a.wait_for_function("frame.mode==='idle'")
    a.mouse.down()
    a.wait_for_function("frame.mode==='heart'")
    a.mouse.up()
    a.wait_for_timeout(200)
    p=b.new_page()
    p.goto(ntp)
    p.wait_for_function("window.frame?.mode==='heart'")
    assert p.evaluate('frame.t')>.15
    assert p.locator('#pet').bounding_box()==pos
    p.wait_for_function("frame.mode==='idle'")
    p.set_viewport_size({'width':900,'height':650})
    scaled=p.locator('#pet').bounding_box()
    for axis,old,new in [('x',1280,900),('y',800,650)]:
        assert abs(scaled[axis]/(new-132)-pos[axis]/(old-132))<.001
    print('PASS shared position, relative resize, ongoing heart reaction and expiry')

    p.evaluate("""(()=>{
      localStorage.clear();
      localStorage.setItem('snapshot',JSON.stringify({state:'working',busy:{state:'working',codex:true,since:Date.now()-6500}}));
    })()""")
    p.set_viewport_size({'width':1280,'height':800})
    p.reload()
    p.wait_for_function("window.frame?.mode==='working'")
    assert p.evaluate('frame.t')>=6.5
    assert abs(p.evaluate('Date.now()/1000-frame.clock'))<.25
    expect(p.locator('#tag')).to_have_text('Codex · Programando')
    if os.environ.get('PREVIEW'):
        p.screenshot(path=os.environ['PREVIEW'])
    p.fill('#query','teste de busca')
    p.press('#query','Enter')
    assert p.evaluate('queryArgs')==dict(text='teste de busca',disposition='CURRENT_TAB')
    p.click('button.add')
    p.fill('#name','Site')
    p.fill('#address','javascript:alert(1)')
    p.click('.primary')
    expect(p.locator('dialog')).to_be_visible()
    p.fill('#address','example.org')
    p.click('.primary')
    p.reload()
    expect(p.get_by_role('link',name='Site')).to_have_attribute('href','https://example.org/')
    p.get_by_role('button',name='Editar Site').click()
    p.click('#remove')
    expect(p.get_by_role('link',name='Site')).to_have_count(0)
    p.set_viewport_size({'width':360,'height':640})
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.fill('#query',base+'example')
    p.press('#query','Enter')
    p.wait_for_url(base+'example')
    assert not errors,errors
    print('PASS task clock, new tab, search, URL, shortcut add/persist/remove, unsafe address blocked, narrow layout')
    browser.close()
