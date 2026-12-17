"""Real Chromium DOM and Canvas. Simulate the extension transport and snapshots."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root = Path(os.environ.get('EXTENSION_PATH', Path(__file__).resolve().parents[1]))
init = """(()=>{
  const since=Date.now()-4000;
  const duo={claude:{state:'working',since},codex:{state:'working',since}};
  const saved={position:{x:284,y:174}};
  const settings={size:132,enabled:true,otherSites:true};
  let snapshot={state:'working',busy:{...duo.codex,codex:true},duo,subagents:2};
  window.publish=patch=>{
    snapshot={...snapshot,...patch};
    receive({type:'CEZ_SNAPSHOT',snapshot},{id:'test'},()=>{});
  };
  Object.assign(chrome,{
    runtime:{id:'test',onMessage:{addListener:f=>window.receive=f},
      sendMessage:async m=>({snapshot,settings})},
    storage:{local:{get:async()=>saved,set:async v=>Object.assign(saved,v)},
      onChanged:{addListener:f=>window.changed=f}}
  });
  window.saved=saved;
})()"""

with sync_playwright() as w:
    browser=w.chromium.launch(headless=True,executable_path='/usr/bin/chromium')
    context=browser.new_context(viewport={'width':700,'height':480})
    context.set_default_timeout(3500)
    context.route('**/*',lambda r:r.fulfill(content_type='text/html',body='<body style="background:#17171c"><main></main></body>'))
    context.add_init_script(init)
    errors=[]
    def open_tab(url):
        page=context.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        scripts=['motion.js','mini-layout.js','content.js']
        if 'claude.ai' in url:
            scripts[:0]=['detector.js','limits.js','subagents.js']
        for file in scripts:
            page.add_script_tag(path=str(root/file))
        expect(page.locator('#companion')).to_be_visible()
        return page

    def check(page,primary,secondary,pair=False):
        page.bring_to_front()
        expect(page.locator('#tag')).to_have_text(primary)
        expect(page.locator('#peerLabel')).to_have_text(secondary)
        pet=page.locator('#pet').bounding_box()
        peer=page.locator('#companion').bounding_box()
        assert abs(peer['width']-63)<.01,peer
        if pair:
            assert pet['width']==peer['width'] and pet['y']==peer['y']
            assert 0<peer['x']-pet['x']-pet['width']<=8
        else:
            assert pet['width']==132
            assert page.locator('#companion').evaluate('e=>getComputedStyle(e).pointerEvents')=='none'
            page.wait_for_timeout(260)
            assert page.locator('#companion').bounding_box()!=peer
        expect(page.locator('#minis')).to_be_hidden()
        for selector in ['#peerCanvas','#mainCanvas']:
            assert page.locator(selector).evaluate("c=>c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3]>0")

    codex=open_tab('https://chatgpt.com/local/test?hostId=local')
    claude=open_tab('https://claude.ai/code/test')
    other=open_tab('https://example.org/')
    check(codex,'Codex','Claude')
    check(claude,'Claude','Codex')
    check(other,'Claude','Codex',True)
    check(codex,'Codex','Claude')
    codex.evaluate("history.pushState({},'', '/c/normal')")
    check(codex,'Claude','Codex',True)
    codex.evaluate("history.pushState({},'', '/codex/tasks/test')")
    check(codex,'Codex','Claude')
    print('PASS Claude, Codex local/web, rotating partner, other pages and SPA navigation')

    codex.emulate_media(reduced_motion='reduce')
    codex.wait_for_timeout(200)
    fixed=codex.locator('#companion').bounding_box()
    codex.wait_for_timeout(300)
    assert fixed==codex.locator('#companion').bounding_box()
    codex.evaluate("changed({size:{newValue:48}},'local')")
    expect(codex.locator('#pet')).to_have_css('width','48px')
    expect(codex.locator('#companion')).to_have_css('width','25px')
    codex.evaluate("changed({size:{newValue:132}},'local')")
    codex.evaluate("publish({duo:null,subagents:1,alert:{kind:'success',id:'done'}})")
    expect(codex.locator('#companion')).to_be_hidden()
    expect(codex.locator('#tag')).to_have_text('Codex · Programando')
    expect(codex.locator('#dot')).to_be_visible()
    expect(codex.locator('.mini')).to_be_visible()
    expect(codex.locator('#pet')).to_have_css('left','284px')
    expect(codex.locator('#pet')).to_have_css('top','174px')
    print('PASS reduced motion, resize, stop, pending completion, original position and miniagents')

    other.bring_to_front()
    peer=other.locator('#companion').bounding_box()
    other.mouse.move(peer['x']+30,peer['y']+30)
    other.mouse.down()
    other.mouse.move(450,180,steps=5)
    other.mouse.up()
    assert other.evaluate('saved.position.x')!=284
    check(other,'Claude','Codex',True)
    other.evaluate("window.cezAgentMode='inspecting'")
    expect(other.locator('#companion')).to_be_hidden()
    other.evaluate("window.cezAgentMode=null")
    expect(other.locator('#companion')).to_be_visible()
    print('PASS dragging the pair and returning from agent control')

    base='https://extension.test/'
    context.route(base+'**',lambda r:r.fulfill(path=root/r.request.url.removeprefix(base)))
    newtab=context.new_page()
    newtab.on('pageerror',lambda e:errors.append(str(e)))
    newtab.goto(base+'newtab/index.html')
    check(newtab,'Claude','Codex',True)
    panel=context.new_page()
    panel.on('pageerror',lambda e:errors.append(str(e)))
    panel.goto(base+'popup.html')
    expect(panel.locator('#status')).to_have_text('Claude e Codex ativos')
    assert not errors,errors
    print('PASS new tab pair and side panel status')
    browser.close()
