"""Emulate only the chrome.* transport. CDP events go to Chromium fixture pages."""
import json

async def setup(b, root, site, html):
    base = 'https://agent.test/'
    tabs = {}
    sessions = {}
    active = 1

    async def asset(route):
        path = (root / route.request.url.split('?')[0].removeprefix(base)).resolve()
        assert root in path.parents
        if path.suffix in ('.mjs', '.js'):
            await route.fulfill(path=path, content_type='text/javascript')
        else:
            await route.fulfill(path=path)
    await b.route(base + '**', asset)

    async def serve(route):
        await route.fulfill(content_type='text/html', body=html)
    await b.route(site + '**', serve)
    await b.add_init_script("\n    const listeners=[];\n    const runtime={id:'test',getURL:path=>'https://agent.test/'+path,\n      onMessage:{addListener:fn=>listeners.push(fn)},\n      sendMessage:async m=>m.type==='agent:stop'?relay('stop',m):{\n        settings:{enabled:true,otherSites:true,size:132},snapshot:{state:'idle',alerts:[]}}};\n    const storage={onChanged:{addListener(){}},local:{get:async()=>({}),set:async()=>{}}};\n    window.deliver=(m,s)=>{let out;for(const fn of listeners)fn(m,{id:'test',...s},v=>out=v);return out};\n    Object.assign(window.chrome,{runtime,storage,tabs:{\n      get:id=>relay('get',id),query:()=>relay('query'),create:opt=>relay('create',opt),\n      update:(id,opt)=>relay('update',id,opt),sendMessage:(id,m)=>relay('message',id,m)},\n      debugger:{attach:async()=>{},detach:async()=>{},sendCommand:(t,k,args)=>relay('cdp',t.tabId,k,args)}\n    });\n    ")
    groups = json.loads((root / 'manifest.json').read_text())['content_scripts']
    scripts = [f for group in groups if 'https://*/*' in group['matches'] for f in group['js']]

    async def load(p, url):
        await p.goto(url)
        for f in scripts:
            await p.add_script_tag(content=(root / f).read_text())

    def info(i):
        return dict(id=i, url=tabs[i].url, title='Loja', windowId=1, active=i == active, status='complete')

    async def relay(source, op, *args):
        nonlocal active
        if __import__('os').environ.get('TRACE'):
            print(op, str(args)[:130])
        if op == 'query':
            return [info(i) for i in tabs]
        if op == 'get':
            return info(args[0])
        if op == 'message':
            i, m = args
            return await tabs[i].evaluate("m=>deliver(m,{url:'https://agent.test/agent/index.html?tab=1',tab:{id:9}})", m)
        if op == 'cdp':
            i, key, params = args
            return await sessions[i].send(key, params)
        if op == 'stop':
            return await a.evaluate('m=>deliver(m,{tab:{id:1}})', args[0])
        if op == 'create':
            active = len(tabs) + 1
            tabs[active] = await b.new_page()
            sessions[active] = await b.new_cdp_session(tabs[active])
            await load(tabs[active], args[0]['url'])
            return info(active)
        if op == 'update':
            active, opt = args
            if 'url' in opt:
                await load(tabs[active], opt['url'])
            return info(active)
        raise AssertionError(op)
    await b.expose_binding('relay', relay)
    p = tabs[1] = b.pages[0]
    sessions[1] = await b.new_cdp_session(p)
    await load(p, site)
    a = await b.new_page()
    return (base, p, a)
