const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const box={};vm.createContext(box);vm.runInContext(fs.readFileSync(path.join(__dirname,'../motion.js'),'utf8'),box);const action=box.CezMotion.clickAction;
for(const state of ['working','thinking','making','processing']){
 const snapshot={state,alert:null};for(let i=0;i<20;i++)assert.equal(action(snapshot),'ignore');assert.equal(snapshot.state,state);
 for(const kind of ['error','limit','success','notification'])assert.equal(action({...snapshot,alert:{kind,read:false}}),'ack');
 assert.equal(action({...snapshot,alert:{kind:'error',read:true}}),'ignore');
}
assert.equal(action({state:'idle',busy:{state:'working'}}),'ignore');assert.equal(action({state:'idle',browserActive:true}),'ignore');assert.equal(action({state:'idle'}),'panel');assert.equal(action({state:'working'},true),'stop-location');assert.equal(action({state:'error',alert:{kind:'error'}},true),'ack');
console.log('PASS: active states ignore repeated clicks, pending alerts are acknowledged, idle panel and error location are independent');
