/* 화면 공통: 상태 · 화면 전환 · 알림 · 시계 */
var UI=(function(){
  "use strict";
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const app=()=>document.getElementById("app");
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const fmt=s=>{ s=Math.max(0,Math.floor(s)); return String((s/60)|0).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); };
  const jo=GROW.jo;
  const today=()=>{ const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
  // 시계: 테스트가 skew 로 시간을 앞당길 수 있다
  const CLK={skew:0, now(){ return performance.now()+this.skew; }};
  let S=STORE.load();
  const st={get S(){ return S; }, set(n){ S=n; STORE.save(S); syncLook(); }};
  // v41 lookOfMe 와 같은 모양
  function lookOf(eq,rank){ const I=WORLD.ITEMS; eq=eq||S.eq; return {hat:I[eq.hat].v,robe:I[eq.robe].v,weapon:I[eq.sword].v,belt:I[eq.belt].v,rank:rank==null?GROW.rankOf(S.ng):rank}; }
  function syncLook(){ INK.setLook(()=>lookOf()); INK.setDone(r=>r===2&&!!S.conq); }
  syncLook();
  let cur=null, leave=null;
  function show(name,html,after){
    if (leave){ try{ leave(); }catch(e){} leave=null; }
    toastOff(); sheetOff(); cur=name; const a=app(); a.className=""; a.innerHTML='<section class="scr '+name+'">'+html+'</section>'; window.scrollTo(0,0);
    document.body.dataset.scr=name; pcbg(name); nav(name);
    try{ NAV.sync(name); a.querySelectorAll("button.back,[data-home]").forEach(b=>{ if (b.textContent==="나루터 객잔") b.textContent=NAV.label(); }); }catch(e){}
    if (after) after(a.firstChild);
  }
  const onLeave=f=>{ leave=f; };
  /* 휴대폰 뒤로 가기: 지역 화면 위에 한 칸만 쌓는다. 뒤로 가면 지역 화면, 판 중이면 그만둘지 묻는다(90-main). */
  let skipPop=false;
  function nav(name){
    try{
      const sub=history.state&&history.state.v50==="sub";
      if (name!=="reg" && name!=="cq-intro" && !sub) history.pushState({v50:"sub"},"");
      if (name==="reg" && sub){ skipPop=true; history.back(); }
    }catch(e){}
  }
  const popSkip=()=>{ if (skipPop){ skipPop=false; return true; } return false; };
  function veil(html,btns){
    const v=document.getElementById("veil"); v.innerHTML='<div class="bx">'+html+'<div class="vb">'+btns.map((b,k)=>'<button class="act '+(b.main?"main":"")+'" data-k="'+k+'">'+b.t+'</button>').join("")+'</div></div>'; v.hidden=false;
    v.querySelectorAll("[data-k]").forEach(e=>e.onclick=()=>{ v.hidden=true; const b=btns[+e.dataset.k]; b.f&&b.f(); });
    v.querySelectorAll(".vb .act").forEach((e,i)=>{ if(i) e.style.marginTop="10px"; }); v.querySelector(".vb").style.marginTop="18px";
  }
  let tT=0;
  /* 알림: 입력을 막지 않는다(pointer-events:none, 화면 위쪽). 같은 글은 겹쳐 띄우지 않고 시간만 늘린다. 화면이 바뀌면 지운다 */
  /* 아래에서 올라오는 정보창. 바깥을 누르거나 화면이 바뀌면 닫힌다 */
  function sheet(html,after){
    sheetOff(); const w=document.createElement("div"); w.id="sheet"; w.innerHTML='<div class="sb" data-off></div><div class="sp" role="dialog"><button class="sx" data-off aria-label="닫기">닫기</button>'+html+'</div>';
    document.body.appendChild(w); w.querySelectorAll("[data-off]").forEach(x=>x.onclick=sheetOff); requestAnimationFrame(()=>w.classList.add("on"));
    if (after) after(w.querySelector(".sp"));
  }
  function sheetOff(){ const w=document.getElementById("sheet"); if (w) w.remove(); }
  let tLast="";
  // 오늘 날짜 번호 (기기 지역 날짜). dayShift 는 검사용(__v50.days)으로만 바뀐다
  let dayShift=0; const day=()=>VISIT.dayNum(new Date(Date.now()+dayShift*864e5));
  function toast(t,ms){ if (window.LEG&&LEG.opts.office) return; const e=document.getElementById("toast"); if (!(t===tLast&&!e.hidden)){ e.innerHTML=t; tLast=t; } e.hidden=false; clearTimeout(tT); tT=setTimeout(()=>{ e.hidden=true; tLast=""; },ms||2400); }
  function toastOff(){ const e=document.getElementById("toast"); if (e){ e.hidden=true; tLast=""; clearTimeout(tT); } }
  // PC 뒤 배경: 넓은 화면에서 지역 화면 말고는 흐린 강 풍경을 깐다
  let PCB=null;
  function pcbg(name){
    const wide=matchMedia("(min-width:1000px)").matches, el=document.getElementById("pcbg");
    const on=wide && name!=="reg" && name!=="cq";
    el.style.cssText=on?"display:block;position:fixed;inset:0;z-index:-1;opacity:.28;filter:blur(2px)":"display:none";
    if (on){ if(!PCB){ el.firstChild.style.cssText="width:100%;height:100%;display:block"; PCB=INK.mrScene(el.firstChild,"bg"); PCB.set({region:2}); } PCB.redraw(); }
  }
  // 원화가 있으면 원화, 없거나 못 읽으면 코드 그림 (ART.portrait)
  function portrait(cv,lk,o){ requestAnimationFrame(()=>ART.portrait(cv,lk,o||{})); }
  const seal=(t,c)=>'<span class="seal '+(c||"")+'">'+t+'</span>';
  return {day,set dayShift(n){dayShift=n;},get dayShift(){return dayShift;},sheet,sheetOff,popSkip,$,$$,esc,fmt,jo,today,CLK,st,look:lookOf,syncLook,show,onLeave,veil,toast,portrait,seal,get cur(){return cur;}};
})();
