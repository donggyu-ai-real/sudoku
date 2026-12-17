/* 낙관: 글자(한자 포함) 없이 붓 자국과 문양만. 원화(fx/seal-*.png)가 오면 그 그림으로 바뀐다.
   SEAL.html(종류, {on, perfect, small})
     종류: 1·2·3 (심화 단계), "kwae"·"jeong"·"sim" (문파), "v_…" (손님 인장)
   SEAL.load(root): 화면 안의 낙관 중 원화가 있는 것을 바꾼다 */
var SEAL=(function(){
  "use strict";
  const INK="#a8322b";
  // 붓 획 하나: 굵기가 변하는 곡선을 면으로 그린다
  function stroke(x1,y1,cx,cy,x2,y2,w){
    const dx=x2-x1, dy=y2-y1, L=Math.hypot(dx,dy)||1, nx=-dy/L*w, ny=dx/L*w;
    return '<path d="M'+(x1+nx*.3)+' '+(y1+ny*.3)+' Q'+(cx+nx)+' '+(cy+ny)+' '+(x2+nx*.15)+' '+(y2+ny*.15)+' L'+(x2-nx*.15)+' '+(y2-ny*.15)+' Q'+(cx-nx)+' '+(cy-ny)+' '+(x1-nx*.3)+' '+(y1-ny*.3)+'Z"/>';
  }
  const SHAPES={
    1:()=>stroke(18,70,46,40,80,26,7),
    2:()=>stroke(18,70,46,40,80,26,7)+stroke(24,26,52,52,78,76,6),
    3:()=>'<circle cx="50" cy="50" r="38" fill="none" stroke="'+INK+'" stroke-width="6" stroke-dasharray="210 30" transform="rotate(-70 50 50)"/>'+stroke(30,64,46,46,70,34,5)+stroke(34,36,50,50,66,66,4.5)+stroke(50,24,52,50,50,76,4),
    kwae:()=>stroke(16,80,40,52,84,18,8)+stroke(30,84,52,60,88,34,4),
    jeong:()=>stroke(50,14,53,50,50,86,8),
    sim:()=>'<circle cx="50" cy="50" r="36" fill="none" stroke="'+INK+'" stroke-width="5"/><circle cx="50" cy="50" r="20" fill="none" stroke="'+INK+'" stroke-width="5"/><circle cx="50" cy="50" r="5"/>'
  };
  // 손님 인장: 손님마다 다른 문양 (id 해시로 정한 획 묶음)
  function guest(id){
    let h=0; for (const c of id) h=(h*31+c.charCodeAt(0))>>>0;
    const a=(h%5)*12, b=((h>>3)%4)*10;
    return '<rect x="14" y="14" width="72" height="72" rx="6" fill="none" stroke="'+INK+'" stroke-width="5"/>'+stroke(24+a/3,74,44,46+b/4,76-a/4,28,5)+(h&1?stroke(30,30+b/2,52,50,72,72-a/3,4):'')+(h&2?'<circle cx="'+(34+a/2)+'" cy="'+(40+b/2)+'" r="5"/>':'');
  }
  function svg(k){ const body=typeof k==="string"&&k.startsWith("v_")?guest(k):(SHAPES[k]||SHAPES[1])(); return '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="'+INK+'">'+body+'</g></svg>'; }
  const file=k=>typeof k==="string"&&k.startsWith("v_")?"fx/seal-"+k+".png":"fx/seal-"+k+".png";
  function html(k,o){ o=o||{}; return '<span class="inkseal'+(o.on===false?' dim':'')+(o.perfect?' perfect':'')+(o.small?' sm':'')+'" data-seal="'+k+'">'+svg(k)+'</span>'; }
  function load(root){ (root||document).querySelectorAll("[data-seal]").forEach(el=>{ ART.img(file(el.dataset.seal)).then(im=>{ if (im){ el.innerHTML='<img alt="" src="'+im.src+'">'; el.classList.add("art"); } }); }); }
  return {html,svg,load,file};
})();
