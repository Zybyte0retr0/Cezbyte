// Positions are offsets from the main mascot center, in units of its size.
(function(root){
 const keys=Array.from({length:6},(_,i)=>'miniPosition'+i);
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(Math.max(lo,hi),n));
 function valid(v){return !!v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Math.hypot(v.x,v.y)<=2.001;}
 function offset(r,x,y){const s=Math.max(1,r.width),dx=(x-r.left-r.width/2)/s,dy=(y-r.top-r.height/2)/s,k=Math.min(1,2/Math.max(.001,Math.hypot(dx,dy)));return {x:dx*k,y:dy*k};}
 function size(r){return Math.max(32,Math.min(64,r.width*.39));}
 function position(r,vw,vh,i,n,v){const d=size(r),gap=3,step=d+gap,cols=Math.min(3,Math.max(1,n)),rows=Math.ceil(n/cols),above=r.top>=rows*step+6||r.top>vh-r.bottom;
 const startX=clamp(r.left+(r.width-cols*step+gap)/2,3,vw-cols*step+gap-3),startY=above?r.top-rows*step-5:r.bottom+5;
 const x=valid(v)?r.left+r.width/2+v.x*r.width-d/2:startX+(i%cols)*step;
 const y=valid(v)?r.top+r.height/2+v.y*r.width-d/2:startY+Math.floor(i/cols)*step;
 return {x:clamp(x,3,vw-d-3),y:clamp(y,3,vh-d-3),d};}
 root.CezMiniLayout={keys,valid,offset,position,size};
})(globalThis);
