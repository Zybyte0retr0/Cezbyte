"""Real MV3 and CDP, isolated test pages, intercepted provider responses."""
import json, os, tempfile
from pathlib import Path
from playwright.async_api import async_playwright, expect
ROOT = Path(os.environ.get('EXTENSION_PATH', Path(__file__).resolve().parents[1]))
site = 'https://cez.test/'
html = '<!doctype html><html lang=pt><title>Loja</title>\n<body style="height:2700px;margin:0">\n<h1>Loja</h1>\n<input type=search aria-label=Buscar onkeydown="if(event.key===\'Enter\')result.innerText=\'Buscou \'+this.value">\n<button id=go onclick="this.textContent=\'Pronto\'">Aplicar</button>\n<div id=result>Nada</div>\n<button style="position:fixed;top:300px;left:100px;width:120px;height:60px" id=counter aria-label="Contador"\nonclick="this.textContent=Number(this.textContent)+1">0</button>\n<p style="margin-top:550px">Café a R$ 10</p>\n</body></html>'
harness = bool(os.environ.get('CEZ_HARNESS'))

async def main(w, profile):
    b = await w.chromium.launch_persistent_context(profile, executable_path='/usr/bin/chromium', headless=True, ignore_default_args=['--disable-extensions'], args=['--no-sandbox'] if harness else [f'--disable-extensions-except={ROOT}', f'--load-extension={ROOT}', '--no-sandbox'])
    b.set_default_timeout(6000)
    errors = []

    def monitor(p):
        p.on('pageerror', lambda e: errors.append(str(e)))
    b.on('page', monitor)
    if harness:
        from chromium_harness import setup
        base, p, a = await setup(b, ROOT, site, html)
        t = 1
        monitor(p)
        print('Simulated chrome.* transport, real CDP')
    else:
        sw = b.service_workers[0] if b.service_workers else await b.wait_for_event('serviceworker')
        base = sw.url.removesuffix('background.js')
        print('MV3', sw.url, await sw.evaluate('chrome.runtime.getManifest().version'))
        assert await sw.evaluate('chrome.runtime.getManifest().version') == '6.5.1'

        async def serve(route):
            await route.fulfill(content_type='text/html', body=html)
        await b.route(site + '**', serve)
        p = b.pages[0]
        monitor(p)
        await p.goto(site)
    pet = p.locator('#pet')
    await expect(pet).to_be_visible()
    box = await pet.bounding_box()
    assert box['width'] == 132
    if not harness:
        t = await sw.evaluate("async()=> (await chrome.tabs.query({active:true})).find(t=>t.url.startsWith('https://cez.test')).id")
        assert await sw.evaluate('async()=> (await chrome.sidePanel.getOptions({})).path') == 'popup.html'
    panel = await b.new_page()
    await panel.goto(base + 'popup.html')
    await expect(panel.locator('#status')).not_to_have_text('Conectando…')
    await expect(panel.locator('section')).to_have_count(1)
    await expect(panel.get_by_role('slider',name='Tamanho do mascote')).to_have_value('132')
    await expect(panel.locator('textarea,select')).to_have_count(0)
    await panel.close()
    print('PASS side panel document, settings and mascot')
    if harness:
        await a.goto(base + 'agent/index.html?tab=1')
    else:
        await sw.evaluate("id=>chrome.windows.create({type:'popup',url:chrome.runtime.getURL('agent/index.html?tab='+id)})", t)
        a = next((q for q in b.pages if 'agent/index' in q.url), None) or await b.wait_for_event('page')
    await a.wait_for_load_state()
    await expect(a.locator('#tab')).to_have_value(str(t))

    async def start(goal):
        await a.fill('#goal', goal)
        await a.locator('form button.primary').evaluate('e=>e.click()')
        await allow('Permitir leitura')

    async def allow(label):
        try:
            await expect(a.locator('#request')).to_contain_text(label)
            await a.locator('#allow').evaluate('e=>e.click()')
        except Exception:
            print(await a.locator('body').inner_text(), errors)
            raise

    async def done(result='Sequência executada'):
        try:
            await expect(a.locator('#answer')).to_contain_text(result, timeout=10000)
        except Exception:
            print(await a.locator('body').inner_text(), errors)
            raise
    await start('digite café em Buscar; enter em Buscar; clique em Aplicar; clique duas vezes em 150,330; role 500; capture')
    await expect(a.locator('#request')).to_contain_text('Enter')
    await expect(p.locator('input')).to_have_value('café')
    # Wait for the CSS transition before measuring the final size and position.
    await expect(pet).to_have_css('width', '64px')
    assert (await pet.bounding_box())['x'] < box['x'] - 100
    await expect(p.locator('#pilot-pointer')).to_be_visible()
    await allow('Enter')
    await allow('Aplicar')
    await allow('double')
    await done()
    assert await p.evaluate('scrollY') == 500
    await expect(p.locator('#go')).to_have_text('Pronto')
    await expect(p.locator('#counter')).to_have_text('2')
    await expect(p.locator('#result')).to_have_text('Buscou café')
    assert await a.locator('#shot').evaluate('e=>e.naturalWidth') > 0
    assert await pet.bounding_box() == box
    await expect(p.locator('#pilot-pointer')).to_be_hidden()
    print('PASS CDP typing, key, click, coordinates, double click, scroll, screenshot, mascot motion and reset')
    await start('nova aba ' + site + 'two; aguarde; aba 1; abra ' + site + 'three; leia')
    await allow('Abrir nova aba')
    await allow('Navegar nesta aba')
    await done('Loja')
    assert p.url == site + 'three'
    assert any((q.url == site + 'two' for q in b.pages))
    print('PASS create, switch, navigate, read')
    await start('aguarde; clique em Aplicar')
    await expect(p.locator('#pilot-pointer')).to_be_visible()
    await p.keyboard.press('Escape')
    await done('interrompida')
    await expect(p.locator('#go')).to_have_text('Aplicar')
    await start('clique em Aplicar')
    await expect(a.locator('#request')).to_contain_text('Aplicar')
    await a.locator('#stop').evaluate('e=>e.click()')
    await done('interrompida')
    await expect(p.locator('#go')).to_have_text('Aplicar')
    print('PASS Escape in tab and emergency button')
    await start('pesquise cacau')
    await allow('Enter')
    await done('Buscou cacau')
    await start('clique em Aplicar')
    await expect(a.locator('#request')).to_contain_text('Aplicar')
    await p.locator('#go').evaluate("el=>el.textContent='Excluir'")
    await a.click('#allow')
    await done('Alvo alterado')
    await expect(p.locator('#go')).to_have_text('Excluir')
    await p.locator('#go').evaluate("el=>el.textContent='Aplicar'")
    print('PASS simple search and stale target rejection')
    calls = []

    async def mock(route):
        body = route.request.post_data_json
        calls.append(body)
        if 'input' in body:
            context = json.loads(body['input'][0]['content'][0]['text'])
            assert any(node.get('ref')=='e2' for node in context['page']['tree'])
            if not context['history']:
                action = {'action':'eval','script':'forbidden'}
            elif len(context['history'])==1:
                assert 'error' in context['history'][0]
                action = {'action': 'click', 'ref': 'e2'}
            else:
                assert 'Pronto' in context['page']['text']
                action = {'action': 'done', 'text': 'Aplicado com sucesso'}
            data = {'output': [{'content': [{'type': 'output_text', 'text': json.dumps(action)}]}]}
        else:
            action = {'action': 'screenshot'} if len(body['messages'][0]['content']) == 1 else {'action': 'done', 'text': 'Imagem recebida'}
            data = {'content': [{'type': 'text', 'text': json.dumps(action)}]}
        await route.fulfill(json=data)
    for provider, url in [('openai', 'https://api.openai.com/v1/responses'), ('anthropic', 'https://api.anthropic.com/v1/messages')]:
        await b.route(url, mock)
        await a.select_option('#provider', provider)
        await a.fill('#key', 'mock-only')
        await start('Aplique o filtro' if provider == 'openai' else 'Analise a imagem')
        if provider == 'openai':
            await allow('Aplicar')
            await done('Aplicado com sucesso')
        else:
            await allow('Enviar esta imagem')
            await done('Imagem recebida')
    assert len(calls) == 5
    if not harness:
        assert 'mock-only' not in str(await sw.evaluate('chrome.storage.local.get(null)'))
    print('PASS simulated OpenAI and Anthropic responses, observation loop, visual consent')
    await p.evaluate("()=>document.body.insertAdjacentHTML('afterbegin','<input type=password>')")
    await start('Leia a página')
    await done('campo protegido')
    assert len(calls) == 5
    assert not errors, errors
    print('PASS protected field blocked before API call')
    await b.close()
import asyncio

async def test():
    with tempfile.TemporaryDirectory() as profile:
        async with async_playwright() as w:
            await main(w, profile)
asyncio.run(test())
