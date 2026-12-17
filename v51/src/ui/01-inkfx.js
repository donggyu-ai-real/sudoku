// Decorative marks share the exact art frame with the clickable map.
const SKYFX=(()=>{
 function badge(s){
   const k=s.eq.belt,n=WORLD.ITEMS[k]?.n
   return !n||k==='b_none'?'':'<i class="badge '+k+'">'+n+'</i>'
 }
 function mount(box,kind){
   const wide=kind==='w',layer=document.createElement("div")
   layer.className="weather";layer.setAttribute("aria-hidden","true")
   const points=wide?[[17.6,49.6],[23.2,50],[31,50],[38,54]]:[[17,45],[49,44],[18,25],[58,64]]
   let out=points.map(([x,y],i)=>'<i class="ember" style="left:'+x+'%;top:'+y+'%;animation-delay:-'+i*.72+'s"></i>').join('')
   out+='<i class="fog" style="top:'+(wide?25:30)+'%"></i>'
   for(let i=1;i<=22;i++){
     // PC: 오른쪽 34%는 정보 패널이 덮으므로 패널 왼쪽의 강물(뒤쪽 강줄기, 배 옆 수면)에 둔다
     const x=wide?50+(i*29%14):54+(i*7%10),y=wide?(i<=12?35+i*.9:74+(i-12)*1.1):36+i*.62
     out+='<i class="ripple" style="left:'+x+'%;top:'+y+'%;width:'+(i%5+1)+'%;animation-delay:-'+i*.41+'s"></i>'
   }
   out+='<svg class="grass" viewBox="0 0 120 120" fill="none" stroke="#151316" stroke-linecap="round">'
   for(let i=0;i<10;i++){
     const x=i*6-20,tx=x+11+(i*17%48),ty=20+(i*37%64)
     out+='<path stroke-width="1.8" d="M'+x+' 123 Q'+x+' 64 '+tx+' '+ty+'"/><path stroke-width="4" d="M'+tx+' '+ty+' l8 -8"/>'
   }
   layer.innerHTML=out+'</svg>';box.appendChild(layer)
 }
 return {mount,badge}
})()
