/* 수련 · 약점 복습. v41 약점 분석(여러 판에 걸친 발견 지연·실수 방향·막힘 유형)과 v53 복기 비무를 한 곳에 모은다.
   한 판만으로 약점이라 부르지 않는다: 최근 판 3판 이상에서 반복될 때만 '약점'으로 짚는다.
   사부 수련 화면에 있던 복기 비무 목록은 여기로 옮겼다(중복 메뉴 정리). */
var WEAK=(function(){
  "use strict";
  const {esc,show,st,fmt}=UI, C=COACH;
  function open(){
    const reps=LEG.reps(), W=C.weakness(reps), S=st.S, RV=(S.reviews||[]);
    let h='<div class="pad"><button class="back" data-back>수련</button><h1>약점 복습</h1><p class="sm">최근 공식 풀이 '+W.n+'판(자유 스도쿠 실전·공식 비무)을 함께 본다. 3판 이상에서 반복된 것만 약점으로 짚는다.</p>';
    if (W.n<3) h+='<div class="note">아직 '+W.n+'판뿐이다. 3판 이상 쌓이면 반복되는 약점을 짚는다.</div>';
    else if (!W.flags.length) h+='<div class="note">최근 '+W.n+'판에서 반복되는 약점은 보이지 않는다. 다음 난이도로 넘어가도 된다.</div>';
    else h+='<h3>반복되는 약점</h3><ol class="rx">'+W.flags.map((f,k)=>'<li><p>'+esc(f.text)+'</p>'+(f.drill?'<button class="act" data-dr="'+f.drill+'">'+C.DM[f.drill]+' 드릴</button>':'')+(f.lesson!=null?' <button class="act" data-ls="'+f.lesson+'">'+LEARN.LESSONS[f.lesson].m+' 가르침</button>':'')+'</li>').join("")+'</ol>';
    if (W.n){
      const dg=W.digit.map((o,d)=>({d,av:o.n?o.sum/o.n:0,n:o.n})), mx=Math.max(1,...dg.slice(1).map(x=>x.av));
      h+='<h3>숫자별 평균 발견 지연 <small>· 최근 '+W.n+'판</small></h3><div class="dg">'+dg.slice(1).map(x=>'<div><i style="height:'+(x.n?Math.max(4,x.av/mx*100):0)+'%"'+(x.av>W.avgDelay*1.6&&x.av>=20?' class="hi"':'')+'></i><b>'+x.d+'</b><small>'+(x.n?Math.round(x.av)+'초':'–')+'</small></div>').join("")+'</div>';
      const bx=W.box.map(o=>o.n?o.sum/o.n:0), bm=Math.max(1,...bx);
      h+='<div class="bh">'+bx.map((v,b)=>'<div style="--a:'+(v?(.12+v/bm*.6).toFixed(2):0)+'"><b>'+(v?Math.round(v)+'초':'–')+'</b></div>').join("")+'</div><p class="sm c">박스별 평균 발견 지연</p>';
      const tk=["box","line","naked"].filter(k=>W.tech[k]);
      if (tk.length) h+='<table class="tt"><thead><tr><th>기법</th><th class="n">판</th><th class="n">수</th><th class="n">평균 발견 지연</th></tr></thead><tbody>'+tk.map(k=>{ const t=W.tech[k]; return '<tr><td>'+C.TECHN[k]+'</td><td class="n">'+t.games+'</td><td class="n">'+t.n+'</td><td class="n">'+C.secTxt(t.d/t.n)+'</td></tr>'; }).join("")+'</tbody></table>';
      h+='<div class="dchips"><div><b>'+W.wrong+'</b><span>실수 (행 '+W.dir.행+' · 열 '+W.dir.열+' · 박스 '+W.dir.박스+')</span></div><div><b>'+W.stall["놓침형"]+'</b><span>놓침형 막힘</span></div><div><b>'+W.stall["고비형"]+'</b><span>고비형 막힘</span></div><div><b>'+(W.stall["고급 기법 구간"]||0)+'</b><span>고급 기법 구간</span></div></div>';
    }
    h+='<h3>복기 비무 <small>· 오래 막혔던 국면을 다시 푼다</small></h3>'+(RV.length?RV.map(x=>'<button class="hrow'+(x.cleared?' done':'')+'" data-rv="'+x.id+'"><div><b>'+fmt(x.at)+' · '+esc(x.foe&&WORLD.FOES[x.foe]?WORLD.FOES[x.foe].n:x.who||'혼자 풀기')+'</b><small>'+x.gap+'초 막힘'+(x.best!=null?' · 최고 '+fmt(x.best):'')+'</small></div><span>'+(x.cleared?'풀었다':'다시 푼다')+'</span></button>').join(""):'<p class="sm">비무나 혼자 풀기에서 오래 막힌 국면이 생기면 여기에 남는다.</p>');
    h+='<h3>최근 판 코치 분석</h3>'+(reps.length?'<div class="hlist">'+reps.slice(0,5).map(r=>'<button class="hrow" data-rid="'+r.rid+'"><div><b>'+LEG.LVN[r.level]+' · '+r.grade+' '+r.score+'점</b><small>'+(r.src==="duel"?'비무':'자유 스도쿠')+' · '+fmt(r.sec)+' · 실수 '+r.mis+'</small></div><span>분석</span></button>').join("")+'</div>':'<p class="sm">아직 없다.</p>')+'</div>';
    show("hubs weak",h,el=>{
      el.querySelector("[data-back]").onclick=()=>NAV.go("su");
      el.querySelectorAll("[data-dr]").forEach(b=>b.onclick=()=>DRILL.open(b.dataset.dr));
      el.querySelectorAll("[data-ls]").forEach(b=>b.onclick=()=>LEARN.open(+b.dataset.ls));
      el.querySelectorAll("[data-rv]").forEach(b=>b.onclick=()=>TRAINUI.review((st.S.reviews||[]).find(x=>x.id===b.dataset.rv)));
      el.querySelectorAll("[data-rid]").forEach(b=>b.onclick=()=>REPORT.open(LEG.repById(+b.dataset.rid),{back:open,label:"약점 복습"}));
    });
  }
  return {open};
})();
