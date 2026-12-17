"""Load eight tabs together. Hold page loading and worker responses independently."""
import asyncio, json, os
from pathlib import Path
from playwright.async_api import async_playwright, expect

root = Path(os.environ.get('EXTENSION_PATH', Path(__file__).resolve().parents[1]))
manifest = json.loads((root/'manifest.json').read_text())
early = [s for s in manifest['content_scripts'] if s['run_at']=='document_start']
assert len(early)==2 and all('content.js' in s['js'] for s in early)
assert all('agent/page.js' not in s['js'] for s in early)
init = """(()=>{
  const saved={size:88,position:{x:145,y:210},enabled:location.pathname!='/off',
               otherSites:location.pathname!='/excluded'};
  window.pending=[];
  Object.assign(chrome,{
    runtime:{id:'test',onMessage:{addListener:f=>window.receive=f},
      sendMessage:m=>m.type==='CEZ_GET'?new Promise(r=>pending.push(r)):Promise.resolve({})},
    storage:{local:{get:async()=>saved},onChanged:{addListener(){}}}
  });
  window.switchTab=hidden=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:hidden});
    document.dispatchEvent(new Event('visibilitychange'));
  };
  if(location.pathname==='/5')switchTab(true);
  window.painted=()=>{
    const host=document.querySelector('#cezbyte-extension-root');
    const canvas=host?.shadowRoot.getElementById('mainCanvas');
    return canvas && canvas.getBoundingClientRect().width===88 &&
      getComputedStyle(canvas).visibility==='visible' &&
      canvas.getContext('2d').getImageData(canvas.width/2,canvas.height/2,1,1).data[3]>0;
  };
})();"""
for group in early:
    condition = "location.hostname==='claude.ai'" if 'detector.js' in group['js'] else "location.hostname==='tabs.test'"
    init += '\nif('+condition+'){\n'+'\n'.join((root/f).read_text() for f in group['js'])+'\n}'

async def test():
    async with async_playwright() as w:
        browser=await w.chromium.launch(executable_path='/usr/bin/chromium',headless=True)
        ctx=await browser.new_context(viewport={'width':850,'height':640})
        ctx.set_default_timeout(5000)
        await ctx.add_init_script(init)
        unblock=asyncio.Event()
        errors=[]
        async def serve(route):
            url=route.request.url
            if url.startswith('https://extension.test/'):
                return await route.fulfill(path=root/url.removeprefix('https://extension.test/'))
            if url.endswith('/slow.js'):
                await unblock.wait()
                return await route.fulfill(content_type='application/javascript',body='window.loaded=true')
            await route.fulfill(content_type='text/html',body='<body>Loading<script src="/slow.js"></script></body>')
        await ctx.route('**/*',serve)
        urls=['https://tabs.test/'+str(i) for i in range(6)]
        urls+=['https://claude.ai/code/test','https://extension.test/'+manifest['chrome_url_overrides']['newtab']]
        async def open_page(url):
            p=await ctx.new_page()
            p.on('pageerror',lambda e:errors.append(str(e)))
            await p.goto(url,wait_until='commit')
            return p
        pages=await asyncio.gather(*(open_page(u) for u in urls))
        try:
            background=pages[5]
            await background.wait_for_function("document.querySelector('#cezbyte-extension-root')?.style.visibility==='visible'")
            assert await background.evaluate('pending.length===0')
            await background.bring_to_front()
            await background.evaluate('switchTab(false)')
            await asyncio.gather(*(p.wait_for_function('window.painted?.()') for p in pages))
            for p in pages:
                assert await p.evaluate('pending.length')>=1
                box=await p.locator('#pet').bounding_box()
                assert (box['x'],box['y'])==(145,210)
            assert await pages[0].evaluate('document.readyState')=='loading'
            print('PASS eight concurrent tabs, saved size and position before worker or page finishes')
            for p in (pages[-1],pages[0],pages[-2],pages[0]):
                await p.bring_to_front()
                assert await p.evaluate("""()=>{
                  switchTab(true);switchTab(false);
                  return painted();
                }""")
                await p.evaluate("""()=>{
                  const busy={state:'working',codex:true,since:Date.now()};
                  receive({type:'CEZ_SNAPSHOT',snapshot:{state:'working',busy}},{id:'test'},()=>{});
                  pending.splice(0).reverse().forEach(reply=>reply({snapshot:{state:'idle'}}));
                }""")
                await expect(p.locator('#tag')).to_have_text('Codex · Programando')
                assert await p.evaluate('painted()')
                await expect(p.locator('#cezbyte-extension-root')).to_have_count(1)
            print('PASS instant return, delayed reads cannot replace a newer activity')
            for path in ('off','excluded'):
                p=await open_page('https://tabs.test/'+path)
                await p.wait_for_function("document.querySelector('#cezbyte-extension-root')?.hidden")
                await expect(p.locator('#pet')).to_be_hidden()
            print('PASS disabled and excluded tabs stay hidden')
        finally:
            unblock.set()
        await asyncio.gather(*(p.wait_for_load_state() for p in pages))
        assert not errors,errors
        await browser.close()

asyncio.run(test())
