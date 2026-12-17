from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True)
    p=b.new_page()
    p.route('https://chatgpt.com/**',lambda r:r.fulfill(content_type='text/html',body='<main><pre><span role=status>Running</span></pre><div role=status>Completed</div></main>'))
    p.goto('https://chatgpt.com/c/test')
    p.evaluate("""()=>{window.reports=[];chrome.runtime={sendMessage:async m=>reports.push(m)}}""")
    p.add_script_tag(path=str(Path(__file__).resolve().parents[1]/'codex.js'))
    p.wait_for_timeout(500)
    assert p.evaluate('reports.length')==0
    p.evaluate("history.pushState({},'', '/codex/tasks/task_test')")
    def status(text):
        p.locator('div').evaluate('(el,t)=>el.textContent=t',text)
        p.wait_for_timeout(550)
        return p.evaluate('reports.at(-1)')
    assert status('Completed')['events']==[]
    assert status('Thinking')['state']=='thinking'
    assert status('Running')['state']=='working'
    assert status('Concluída')['events'][0]['kind']=='success'
    status('Working')
    assert status('Failed')['events'][0]['kind']=='error'
    status('Em andamento')
    assert status('Cancelada')['events']==[]
    p.evaluate("""document.querySelector('main').insertAdjacentHTML('beforeend','<button aria-label="Stop task"></button>')""")
    p.wait_for_function('reports.at(-1).active')
    p.locator('button').click()
    p.evaluate("document.querySelector('button').remove()")
    assert status('Completed')['events']==[]
    print('PASS Codex DOM states, no chat or code-block triggers, cancellation')
    p.evaluate("""()=>{
      history.pushState({},'', '/local/test?hostId=local');
      document.querySelector('main').innerHTML='<div data-message-author-role="assistant"><span>Comando executado</span></div>';
    }""")
    p.wait_for_timeout(700)
    assert not p.evaluate('reports.at(-1).active')
    p.evaluate("""document.querySelector('main div').insertAdjacentHTML('beforeend','<span>Comando executado</span>')""")
    p.wait_for_function("reports.at(-1).state==='working'",timeout=2500)
    p.evaluate("""document.body.insertAdjacentHTML('beforeend','<button aria-label="Parar de gerar"></button>')""")
    p.wait_for_timeout(600)
    p.evaluate("""document.querySelector('button').remove();document.querySelector('main').insertAdjacentHTML('beforeend','<div role=status>Completed</div>')""")
    p.wait_for_function("reports.at(-1).events[0]?.kind==='success'",timeout=2500)
    print('PASS local route, historical commands ignored, new command activates working, completion')
    b.close()
