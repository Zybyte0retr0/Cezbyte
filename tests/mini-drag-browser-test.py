from playwright.sync_api import sync_playwright
from pathlib import Path
p=Path(__file__).resolve().parent.parent
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1000,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('<body><h1>Outra aba</h1></body>')
 page.evaluate('''()=>{window.calls=[];window.saved={position:{x:400,y:350}};window.snapshot={state:'working',alert:{kind:'error',id:'test'},alerts:[],monitored:2,subagents:2};window.chrome={runtime:{id:'cez',sendMessage:async m=>{calls.push(m);return {snapshot,settings:{enabled:true,otherSites:true,notifications:true,size:132,reduceMotion:false}}},onMessage:{addListener:f=>window.receive=f}},storage:{local:{get:async()=>saved,set:async v=>{Object.assign(saved,v)}},onChanged:{addListener:f=>window.change=f}}}}''')
 for f in ['motion.js','mini-layout.js','content.js']:page.add_script_tag(path=str(p/f))
 page.wait_for_timeout(350);mini=page.locator('.mini').first;second=page.locator('.mini').nth(1);pet=page.locator('#pet');r=mini.bounding_box();r2=second.bounding_box();pr=pet.bounding_box()
 page.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2);page.mouse.down();page.mouse.move(325,430,steps=10);page.mouse.up();page.wait_for_timeout(200)
 after=mini.bounding_box();assert abs(after['x']+after['width']/2-325)<2,after;assert abs(after['y']+after['height']/2-430)<2,after
 assert second.bounding_box()==r2;assert pet.bounding_box()==pr;assert page.evaluate('!!saved.miniPosition0');assert not page.evaluate("calls.some(m=>m.type==='CEZ_OPEN')")
 page.evaluate("()=>{snapshot={...snapshot,subagents:0};receive({type:'CEZ_SNAPSHOT',snapshot},{id:'cez'},()=>{})}");page.wait_for_timeout(80);assert page.locator('.mini').count()==0
 page.evaluate("()=>{snapshot={...snapshot,subagents:2};receive({type:'CEZ_SNAPSHOT',snapshot},{id:'cez'},()=>{})}");page.wait_for_timeout(350);assert abs(mini.bounding_box()['x']-after['x'])<1
 page.evaluate("()=>change({position:{newValue:{x:500,y:400}}},'local')");page.wait_for_timeout(150);q=mini.bounding_box();assert abs(q['x']-after['x']-100)<1;assert abs(q['y']-after['y']-50)<1
 assert not errors,errors
 print('PASS: actual DOM pointer drag, slot isolation, no alert acknowledgement, reappearance and main movement');b.close()
