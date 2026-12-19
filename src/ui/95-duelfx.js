/* v53 비무 연출. GPT 시안 naru53.js를 바탕으로 고친 판 (고친 점과 이유: docs/QA-v53.md).
   - 판정·점수·저장은 읽지도 쓰지도 않는다. 판 도중에는 'naru:duel' 사건(30-play.js)만 듣는다.
   - 판(#board)·숫자판 위에는 아무것도 올리지 않는다. 머리줄(.duel)의 상대 초상과 가는 선 하나뿐이다.
   - 상대 표정은 '지금 칸 수로 누가 앞서는가'를 따라가는 장식이다. 역전이 확정됐다는 뜻이 아니다. 문구는 쓰지 않는다.
   - 머리줄 테두리 빛남은 기존 flash(.duel.fx-*)가 맡는다. 여기서 또 빛내면 두 번 번쩍인다.
   - 움직임 줄이기: 선·등장 효과는 끄고, 표정 교체(그림 바꾸기)는 남긴다. */
var DUELFX=(function(){
  "use strict";
  const app=document.getElementById("app"); if (!app || app.dataset.duelfx) return null;
  app.dataset.duelfx="1";
  const calm=matchMedia("(prefers-reduced-motion: reduce)"), still=()=>calm.matches||!!(window.LEG&&(LEG.opts.fxlite||LEG.opts.office));  // v54: 설정의 움직임 줄이기·회사 모드도 같다
  const MOODY=["oneArm","blackHat","ferry","master"]; // 표정 원화가 있는 상대 (손님은 기본 초상만)
  const HOLD=600;      // 같은 상태가 이만큼 이어져야 표정을 바꾼다 (엎치락뒤치락에 얼굴이 깜빡이지 않게)
  const GAP=2600;      // 선 효과 최소 간격 (기존 flash 알림 길이와 같음)
  let foe=null, mood="base", focus=false, want=null, tm=0, lastLine=-1e9, quiet=0, decision=null, unhook=null;
  const anim=new Set();
  function fx(el,frames,ms,delay){
    if (!el || still() || !el.animate) return;
    const a=el.animate(frames,{duration:ms,delay:delay||0,easing:"cubic-bezier(.22,.7,.25,1)",fill:"backwards"});
    anim.add(a); a.onfinish=a.oncancel=()=>anim.delete(a);
  }
  function stop(){
    anim.forEach(a=>a.cancel()); anim.clear(); clearTimeout(tm); want=null;
    app.querySelectorAll(".n53-line").forEach(n=>n.remove());
    if (unhook){ unhook(); unhook=null; }
  }
  function setMood(m){
    if (!foe || MOODY.indexOf(foe)<0) return;
    if (focus && m!=="focus") return;            // 마지막 10칸·4 대 4 이후는 집중 얼굴로 고정
    want=m; clearTimeout(tm);
    const id=foe;
    tm=setTimeout(()=>{
      if (id!==foe || want!==m || mood===m) return;
      mood=m; app.querySelectorAll(".duel canvas.av.him").forEach(c=>ART.avatar(c,id,m));
    }, m==="focus"?0:HOLD);
  }
  function line(side){
    if (still()) return;
    const now=performance.now(); if (now<quiet || now-lastLine<GAP) return; lastLine=now;
    app.querySelectorAll(".duel").forEach(bar=>{
      if (!bar.offsetWidth) return;                // 모바일·PC 머리줄 중 보이는 것만
      const i=document.createElement("i"); i.className="n53-line"; i.setAttribute("aria-hidden","true");
      i.style.transformOrigin=side==="him"?"right":side==="me"?"left":"center";
      bar.appendChild(i); i.addEventListener("animationend",()=>i.remove(),{once:true});
    });
  }
  document.addEventListener("naru:duel",e=>{
    const d=e.detail||{};
    switch (d.k){
      case "start": stop(); foe=d.foe||null; mood="base"; focus=false; decision=null;
        if (MOODY.indexOf(foe)>=0) ["focus","ahead","behind"].forEach(m=>ART.img("fig/"+foe+"-av-"+m+".webp")); // 미리 받아 두어 교체 때 늦지 않게
        // 이어 풀기: 이미 지나간 사건(마지막 10칸 등)이 다시 알려져도 선은 긋지 않고 얼굴만 맞춘다
        if (d.resumed) quiet=performance.now()+1500; else { quiet=0; line(); } return;
      case "decided": decision=d; clearTimeout(tm); return;
      case "lead": if (d.to==="me") setMood("behind"); else if (d.to==="him") setMood("ahead"); return; // 동점은 그대로
      case "mid": setMood(d.who==="me"?"behind":"ahead"); return;
      case "hisEnd": setMood("ahead"); return;
      case "zone": if (d.me!==d.him) setMood(d.him>d.me?"ahead":"behind"); return;
      case "last10": case "tie44": focus=true; setMood("focus"); line(); return;
      case "five": line("me"); return;
    }
  });
  /* 결과 화면: 판정 → 상대 반응(인장) → 결정적 사건 → 보상. DOM은 처음부터 다 있고 보이는 시각만 늦춘다.
     버튼(.btns)은 늦추지 않는다. 한 번 누르거나 키를 누르면 남은 연출을 끝낸다. */
  function result(r){
    const d=decision; decision=null;
    if (d && (d.first || d.perfect)) r.classList.add("n53-prize");
    // 성장의 순간(#moment)이 결과를 덮고 있으면 순서 연출은 하지 않는다 (가려진 채 지나가거나, 닫힌 뒤 다시 깜빡이지 않게)
    if (still() || document.getElementById("moment")) return;
    const vs=r.querySelector(".vs");
    const reveal=(sel,t)=>r.querySelectorAll(sel).forEach((el,i)=>fx(el,[{opacity:0,translate:"0 7px"},{opacity:1,translate:"0 0"}],320,t+Math.min(i,3)*90));
    fx(vs,[{opacity:.35},{opacity:1}],260);
    reveal(".verdict",450); reveal(".pad > h1,.why",540); reveal(".keyev,.pmiss,.vstory",810); reveal(".rewards,.glines li,.sgoal",1080);
    const skip=()=>{ anim.forEach(a=>a.finish()); if (vs) vs.classList.add("on","n53-skip"); if (unhook){ unhook(); unhook=null; } };
    const kd=()=>skip();
    r.addEventListener("pointerdown",skip,{once:true,passive:true});
    document.addEventListener("keydown",kd,{once:true});
    unhook=()=>{ r.removeEventListener("pointerdown",skip); document.removeEventListener("keydown",kd); };
  }
  new MutationObserver(()=>{
    const r=app.querySelector(".scr.res");
    if (r){ stop(); foe=null; result(r); return; }
    if (!app.querySelector(".scr.play")){ stop(); foe=null; decision=null; }
  }).observe(app,{childList:true});
  calm.addEventListener && calm.addEventListener("change",()=>{ if (still()){ anim.forEach(a=>a.finish()); app.querySelectorAll(".n53-line").forEach(n=>n.remove()); } });
  return {get mood(){ return mood; }, get foe(){ return foe; }, get active(){ return anim.size; }, get pending(){ return want; }, HOLD, GAP};
})();
