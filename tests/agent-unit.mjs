import test from 'node:test';
import assert from 'node:assert/strict';
import {web,validate,protectedText} from '../agent/policy.mjs';
import {simple,parse,requestFor} from '../agent/planner.mjs';
const page={width:640,height:480,elements:[{ref:'e1',role:'search',label:'Pesquisa'}],text:'Resultados'};
const check=a=>validate(a,page,new Map([[1,7]]));
test('URLs sem credenciais, esquemas ou tokens indevidos',()=>{
  for(const value of ['file:///etc','javascript:alert(0)','chrome://settings','http://outside.test','https://x:y@site.test','https://site.test/?token=test'])assert.throws(()=>web(value));
  assert.equal(web('https://site.test/').host,'site.test');
});
test('rejeita ações desconhecidas, referências inválidas e campos extras',()=>{
  for(const a of [{action:'eval'},{action:'constructor'},{action:'click',ref:'e9'},{action:'click',ref:'e1',code:'foo'},
    {action:'switch',tab:7},{action:'type',ref:'e1',text:'a\nb'},{action:'key',ref:'e1',key:'Control'}])assert.throws(()=>check(a));
});
test('limites da janela e rolagem',()=>{
  assert.throws(()=>check({action:'click',x:640,y:10}));
  assert.throws(()=>check({action:'scroll',pixels:-2501}));
  assert.throws(()=>check({action:'move',x:-1,y:0}));
  check({action:'double',x:639,y:479});
});
test('proteção antes de digitação',()=>{
  for(const text of ['senha: exemplo','0000 0000 0000 0000','sk-xxxxxxxxxxxxxxxx']){
    assert.ok(protectedText(text));
    assert.throws(()=>check({action:'type',ref:'e1',text}));
  }
});
test('pesquisa local observa e encerra',()=>{
  const goal='pesquise café';
  assert.equal(check(simple(goal,page,0)).text,'café');
  assert.equal(check(simple(goal,page,1)).key,'Enter');
  assert.equal(check(simple(goal,page,2)).text,page.text);
  assert.throws(()=>simple(goal,{elements:[]},0));
});
test('recusa ação ambígua e JSON inválido',()=>{
  assert.throws(()=>simple('clique em Pesquisa',{elements:page.elements.concat(page.elements)},0));
  assert.throws(()=>parse('execute agora'));
  assert.equal(check(parse('{"action":"wait"}')).action,'wait');
});
test('APIs fixas, chave só no cabeçalho e sem armazenamento OpenAI',()=>{
  for(const p of ['openai','anthropic']){
    const r=requestFor(p,'model','mock-key','prompt','image');
    assert.equal(new URL(r.url).host,'api.'+p+'.com');
    assert.ok(!JSON.stringify(r.body).includes('mock-key'));
    if(p==='openai')assert.equal(r.body.store,false);
  }
  assert.throws(()=>requestFor('unknown'));
});
