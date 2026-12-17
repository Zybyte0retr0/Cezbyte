const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const box={};vm.createContext(box);vm.runInContext(fs.readFileSync(path.join(__dirname,'../mini-layout.js'),'utf8'),box);const L=box.CezMiniLayout;
const r=(left,top,width=132)=>({left,top,width,height:width,right:left+width,bottom:top+width});
const a=r(350,260),b=r(450,310),v=L.offset(a,330,360);const p=L.position(a,1000,800,0,2,v),q=L.position(b,1000,800,0,2,v);
assert.equal(p.x+p.d/2,330);assert.equal(p.y+p.d/2,360);assert.equal(q.x-p.x,100);assert.equal(q.y-p.y,50);
const large=r(350,260,200),s=L.position(large,1000,800,0,2,v);assert.ok(Math.abs((s.x+s.d/2-450)/200-v.x)<1e-9);
assert.equal(L.position(a,1000,800,0,6,v).x,p.x);assert.equal(L.position(a,1000,800,0,1,v).y,p.y);
for(const rect of [r(0,0),r(868,668),a])for(let i=0;i<6;i++)for(const v of [null,{x:2,y:0},{x:0,y:-2},{x:-2,y:0},{x:0,y:2}]){const k=L.position(rect,1000,800,i,6,v);assert.ok(k.x>=3&&k.y>=3&&k.x+k.d<=997&&k.y+k.d<=797);}
assert.ok(Math.abs(Math.hypot(...Object.values(L.offset(a,10000,10000)))-2)<1e-9);assert.equal(L.valid({x:Infinity,y:0}),false);assert.equal(L.keys.length,6);
console.log('PASS: relative position, independent slot, size scaling, count changes, viewport bounds and drag radius');
for(const [w,h] of [[320,480],[1366,768],[390,240],[240,320],[1920,1080]]){
 for(const size of [48,80,132,220]){
  for(const focus of [true,false]){
   const layout=L.duo(size,w,h,focus);
   const {d,peer,left,top,right,bottom}=layout;
   assert.ok(left<=right&&top<=bottom,JSON.stringify({w,h,size,layout}));
   assert.ok(focus ? d>peer : d===peer);
   for(let i=0;i<100;i++){
    const pt=L.companion(layout,i/10,false);
    const mid=pt.x+peer/2;
    const half=Math.max(28,peer/2);
    assert.ok(left+mid-half>=0&&right+mid+half<=w);
    assert.ok(top+pt.y>=0&&bottom+pt.y+peer+16<=h);
    assert.ok(Math.hypot(mid-d/2,pt.y+peer/2-d/2)>=(peer+d)/2);
   }
   assert.deepEqual(L.companion(layout,0,true),L.companion(layout,5,true));
  }
 }
}
console.log('PASS: orbit and caption bounds, small pair, sizes and reduced motion');
