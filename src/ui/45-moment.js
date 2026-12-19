/* 성장의 순간: 경지 돌파·문파 승급을 짧은 장면 하나로 (1.5~2.5초, 누르면 바로 넘김).
   여러 일이 한꺼번에 일어나면 하나만: 지역 정복 > 경지 > 문파 단 > 일반 보상(장면 없음).
   지역 정복은 '강을 건넌다' 장면이 따로 있으므로 여기서는 띄우지 않는다. */
var MOMENT=(function(){
  "use strict";
  function pick(ev){
    if (ev.some(e=>e.k==="conq")) return null;
    const r=ev.filter(e=>e.k==="rank").pop(); if (r) return {k:"rank",r:r.r};
    const d=ev.filter(e=>e.k==="dan"&&e.dan>=2).pop(); if (d) return {k:"dan",school:d.school,dan:d.dan};
    return null;
  }
  function show(m){
    if (window.LEG&&LEG.opts.office) return;   // 회사 모드에서는 연출 화면을 띄우지 않는다
    const old=document.getElementById("moment"); if (old) old.remove();
    const calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
    let title, sub, line;
    if (m.k==="rank"){ title=WORLD.RANKS[m.r].n; line="경지에 올랐다"; const o=ROBES.find("rank"+m.r); sub=o?o.name+" 차림이 열렸다 · 행장에서 고를 수 있다":"내공 "+WORLD.ngTxt(UI.st.S.ng); }
    else { const s=WORLD.SCHOOLS[m.school], it=s.items[m.dan], o=ROBES.find(it); title=s.n+" "+m.dan+"단"; line=s.titles[m.dan]; sub=o?o.name+" 차림이 열렸다":WORLD.ITEMS[it].n+" · 명패 장식"; }
    const w=document.createElement("div"); w.id="moment"; w.className=m.k+(calm?" calm":""); w.setAttribute("data-skip","");
    w.innerHTML='<div class="mc"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="86"/></svg><canvas></canvas></div><p class="ml">'+line+'</p><h2>'+title+'</h2><p class="ms">'+sub+'</p><small>누르면 넘어간다</small>';
    document.body.appendChild(w);
    UI.portrait(w.querySelector("canvas"),UI.look(),{big:1,clear:1,who:"me",pose:"win"});
    requestAnimationFrame(()=>w.classList.add("on"));
    const off=()=>{ w.classList.remove("on"); setTimeout(()=>w.remove(),calm?0:250); };
    w.onclick=off; setTimeout(off,calm?1600:2400);
  }
  return {pick,show,after(R){ const m=pick(R.ev); if (m) show(m); },events(ev){ const m=pick(ev); if (m) show(m); }};
})();
