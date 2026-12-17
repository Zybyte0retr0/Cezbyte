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
 // Margins reserve the full path and both captions. Dragging stores a
 // fraction of this available area so mode changes never overwrite position.
 function duo(size,vw,vh,focus){
   const small=Math.round(clamp(size*.48,32,78));
   // Reserve two peer diameters, with extra space for the names and outer edges.
   const big=Math.min(size,Math.floor((vh-72)/2.1),Math.floor((vw-28)/2.1),vw-140);
   const circle=!!focus&&big>=48;
   const d=circle?big:Math.min(small,Math.floor(Math.max(64,vw-16)/2));
   const peer=circle?Math.min(small,Math.round(d*.52)):d;
   const halfLabel=28;
   const span=Math.max(d,halfLabel*2);
   const gap=span+6;
   const rx=d/2+Math.max(peer/2,halfLabel)+8;
   const ry=(d+peer)/2+22;
   const marginX=circle?rx+Math.max(halfLabel,peer/2)-d/2+5:(span-d)/2+5;
   const marginY=circle?ry+peer/2-d/2+4:4;
   const left=marginX,top=marginY;
   const right=vw-d-marginX-(circle?0:gap);
   const bottom=vh-d-marginY-18;
   return {d,peer,circle,left,top,right,bottom,rx,ry,gap};
 }
 function companion(layout,clock,still){
   if(!layout.circle)return {x:layout.gap,y:0};
   const angle=still?Math.PI*1.24:clock*(2*Math.PI/10);
   const offset=(layout.d-layout.peer)/2;
   return {x:offset+layout.rx*Math.cos(angle),y:offset+layout.ry*Math.sin(angle)};
 }
 root.CezMiniLayout={duo,companion,keys,valid,offset,position,size};
})(globalThis);
