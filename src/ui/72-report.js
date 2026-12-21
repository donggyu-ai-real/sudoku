/* 코치 분석 (v41 코치 리포트 이식). 결과 화면은 간결하게 두고, 자세한 분석은 여기서 본다.
   풀이 진행 · 기법별 속도 · 발견 지연 · 풀이 습관 · 막혔던 순간 · 실수 · 다음 판 처방 · 풀이 다시 보기 · 기록 복사 */
var REPORT=(function(){
  "use strict";
  const {esc,show}=UI, C=COACH;
  let REP=null, RP={frames:[],k:0,cells:null,timer:null}, miniCells=null;
  function mini(el){ const cs=[]; for (let i=0;i<81;i++){ const c=document.createElement("div"); el.appendChild(c); cs.push(c); } return cs; }
  function paint(cs,o){
    const {ROW,COL}=SV;
    for (let i=0;i<81;i++){
      const c=cs[i], v=o.g[i]; let k="c";
      if (COL(i)%3===2&&COL(i)<8) k+=" br"; if (ROW(i)%3===2&&ROW(i)<8) k+=" bb";
      if (v&&o.given&&o.given[i]) k+=" gv"; else if (v) k+=" us";
      if (o.cls&&o.cls[i]) k+=" "+o.cls[i];
      if (o.bad&&o.bad[i]) k+=" bad";
      c.className=k; c.textContent=v?v:(o.one&&o.one[i]?o.one[i]:""); if (!v&&o.one&&o.one[i]) c.classList.add("one");
    }
  }
  const fmt=C.fmt, sm=t=>'<small>'+t+'</small>';
  function open(R,o){
    o=o||{};
    if (!R||!R.log||!R.puz){ show("rep",'<div class="pad"><button class="back" data-back>기록</button><h1>코치 분석</h1><p class="sm">아직 분석할 판이 없다. 판을 끝까지 풀면 여기서 풀이 과정을 볼 수 있다.</p></div>',el=>{ el.querySelector("[data-back]").onclick=o.back||(()=>NAV.go("rec")); }); return; }
    const A=C.analyze(R), D=C.deepAnalyze(R,A,(LEG.rec.hist||[])); REP={R,A,D};
    const W=600,H=150,T=Math.max(R.sec,1),N=Math.max(A.empty,1);
    let pts=[[0,H]],cnt=0;
    A.moves.forEach(m=>{ if (m.a!=="wrong"){ pts.push([m.t/T*W,H-cnt/N*H]); cnt++; pts.push([m.t/T*W,H-cnt/N*H]); } });
    pts.push([W,H-cnt/N*H]);
    let svg='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none">';
    A.stalls.forEach(s=>{ svg+='<rect x="'+(s.from/T*W)+'" y="0" width="'+Math.max(2,s.dur/T*W)+'" height="'+H+'" class="st"/>'; });
    svg+='<polyline points="'+pts.map(p=>p.map(v=>v.toFixed(1)).join(",")).join(" ")+'" fill="none" stroke="#e2dbcf" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
    let dots=''; A.moves.forEach(m=>{ if (m.a==="wrong"||m.a==="hplace"||m.k==="guess") dots+='<i class="'+(m.a==="wrong"?"w":m.a==="hplace"?"h":"g")+'" style="left:calc('+(m.t/T*100)+'% - 5px)"></i>'; });
    const order=["box","line","naked","adv","chain","guess"], maxAvg=Math.max(1,...order.filter(k=>A.tech[k]).map(k=>A.tech[k].sum/A.tech[k].n));
    const techRows=order.filter(k=>A.tech[k]).map(k=>{ const t=A.tech[k], av=t.sum/t.n; return '<tr><td>'+C.TECHN[k]+'</td><td class="n">'+t.n+'수</td><td class="n">'+fmt(av)+'</td><td class="b"><span style="width:'+(av/maxAvg*100)+'%"></span></td></tr>'; }).join("");
    const mom=A.stalls.map((s,k)=>{
      const did=s.m.a==="wrong"?"결국 "+C.cellN(s.m.i)+"에 "+s.m.d+"(오답)":s.m.a==="hplace"?"힌트로 "+C.cellN(s.m.i)+"에 "+s.m.d:C.cellN(s.m.i)+"에 "+s.m.d+" ("+(C.TECHN[s.m.k]||"")+")";
      const av=s.list&&s.list.length?"그때 둘 수 있던 수: "+s.list.slice(0,6).map(x=>C.cellN(x.i)+"="+x.d+"("+C.TN[x.t]+")").join(", ")+(s.list.length>6?" 외 "+(s.list.length-6)+"개":""):s.avail?"그때 바로 둘 수 있던 수: "+C.techName(s.avail)+(s.avail.step?" → "+C.cellN(s.avail.step.cell)+"의 "+s.avail.step.d:""):"";
      return '<li data-m="'+k+'"><b>'+fmt(s.from)+' ~ '+fmt(s.to)+'</b> · '+fmt(s.dur)+' 멈춤 <span class="kt">'+s.kind+' · 선택지 '+s.opts+'개</span><small>'+av+'</small><small>'+did+'</small></li>'; }).join("");
    const wr=A.wrongs.slice(0,6).map(w=>'<tr><td class="n">'+fmt(w.m.t)+'</td><td>'+C.cellN(w.m.i)+'에 '+w.m.d+'</td><td>'+(w.b?"같은 "+w.b.w+"("+C.cellN(w.b.cell)+")에 이미 있던 숫자":"후보였지만 오답 · 정답은 "+A.sol[w.m.i])+'</td></tr>').join("");
    const rx=C.prescriptions(R,A,D).map(a=>'<li><b>'+esc(a[0])+'</b><p>'+esc(a[1])+'</p>'+(a[2]?'<button class="act" data-rx="'+a[3]+'" data-x="'+a[4]+'">'+esc(a[2])+'</button>':'')+'</li>').join("");
    const pc=D.prof.cnt;
    let deep='<div class="dchips"><div><b>'+(pc.hidden||0)+'</b><span>싱글로 풀리는 수</span></div><div><b>'+((pc.naked||0)+(pc.pointing||0)+(pc.pair||0)+(pc.xwing||0))+'</b><span>고급 판단이 필요한 수</span></div><div><b>'+D.forced+'</b><span>외길 구간</span></div><div><b>'+D.optAvg.toFixed(1)+'</b><span>평균 선택지 수</span></div>'+
      (D.myAvg!=null?'<div><b>'+fmt(D.myAvg)+'</b><span>내 '+C.LVN[R.level]+' 평균</span></div>':'')+(D.myBest!=null?'<div><b>'+fmt(D.myBest)+'</b><span>내 최단 기록</span></div>':'')+'</div>';
    let deep2='';
    if (D.withD.length){
      const mx=Math.max(1,...D.byDigit.slice(1).map(x=>x.av));
      deep2+='<h3>발견 지연 '+sm('· 풀 수 있게 된 순간부터 실제로 둔 순간까지')+'</h3><p class="sm">평균 <b>'+C.secTxt(D.avgDelay)+'</b>. 막대가 길수록 그 숫자를 늦게 찾았다.</p><div class="dg">'+
        [1,2,3,4,5,6,7,8,9].map(d=>{ const x=D.byDigit[d], hi=x.av>D.avgDelay*1.6&&x.av>=20; return '<div><i style="height:'+(x.n?Math.max(4,x.av/mx*100):0)+'%"'+(hi?' class="hi"':'')+'></i><b>'+d+'</b><small>'+(x.n?Math.round(x.av)+'초':'–')+'</small></div>'; }).join("")+'</div>';
      const bm=Math.max(1,...D.byBox.map(x=>x.av));
      deep2+='<div class="bh">'+D.byBox.map((x,b)=>'<div style="--a:'+(x.n?(.12+x.av/bm*.6).toFixed(2):0)+'" title="'+C.BOXN[b]+' 박스"><b>'+(x.n?Math.round(x.av)+'초':'–')+'</b></div>').join("")+'</div><p class="sm c">영역별 평균 발견 지연</p>';
      deep2+='<table class="tt"><thead><tr><th>기법</th><th class="n">수</th><th class="n">수 사이 간격</th><th class="n">발견 지연</th></tr></thead><tbody>'+["box","line","naked"].filter(k=>D.byType[k]).map(k=>{ const t=D.byType[k]; return '<tr><td>'+C.TECHN[k]+'</td><td class="n">'+t.n+'</td><td class="n">'+C.secTxt(t.dt/t.n)+'</td><td class="n">'+C.secTxt(t.d/t.n)+'</td></tr>'; }).join("")+'</tbody></table>';
    }
    const habit=(v,txt)=>'<div class="hab"><b>'+v+'</b><span>'+txt+'</span></div>';
    deep2+='<h3>풀이 습관</h3><div class="hbs">'+habit(Math.round(D.chainRate*100)+'%','<strong>연쇄 활용률</strong> 직전에 넣은 숫자 덕분에 생긴 수를 바로 이어 둔 비율')+habit(Math.round(D.same*100)+'%','<strong>같은 숫자로 이어 두기</strong> 높으면 숫자 기준으로 훑는 편')+habit(D.jump.toFixed(1)+'칸','<strong>입력 칸 사이 거리</strong> 짧을수록 주변부터 이어 푸는 편')+'</div>';
    const pm=Math.max(1,...D.phases.map(p=>p.av));
    deep2+='<h3>구간별 속도 '+sm('· 한 수당 평균 시간')+'</h3><div class="ph">'+["초반","중반","후반"].map((n,k)=>{ const p=D.phases[k]; return '<div><span>'+n+'</span><i><em style="width:'+(p.av/pm*100)+'%"></em></i><b>'+(p.n?Math.round(p.av)+'초':'–')+'</b></div>'; }).join("")+'</div>';
    const src=R.src==="duel"?"비무 · ":R.src==="practice"?"자유 연습 · ":"";
    show("rep",'<div class="pad"><button class="back" data-back>'+(o.label||"기록")+'</button><h1>코치 분석</h1><p class="k">'+src+C.LVN[R.level]+' · '+fmt(R.sec)+' · 실수 '+R.mis+' · 힌트 '+R.hints+(A.nudges?' · 코치 귀띔 '+A.nudges:'')+' · '+R.grade+' '+R.score+'점</p>'+
      '<p class="lead">'+esc(C.headline(A,R))+'</p><div class="coachbox"><p class="k">코치 총평</p><p>'+esc(C.summary(R,A,D))+'</p></div>'+deep+
      '<h3>풀이 진행</h3><div class="chart">'+svg+dots+'</div><div class="ax"><span>0:00</span><span>채운 칸 '+cnt+'/'+A.empty+'</span><span>'+fmt(R.sec)+'</span></div>'+
      '<div class="rlg"><span><i class="st"></i>길게 막힌 구간</span><span><i class="w"></i>실수</span><span><i class="g"></i>앱이 못 짚은 수</span><span><i class="h"></i>힌트로 둔 수</span></div>'+
      (techRows?'<h3>기법별</h3><table class="tt tb"><tbody>'+techRows+'</tbody></table>':'')+deep2+
      (mom?'<h3>막혔던 순간 '+sm('· 누르면 그때의 판을 보여 준다')+'</h3><div class="mo"><ol class="mol">'+mom+'</ol><div class="minib"><div class="mb" data-mini></div><p data-minip></p></div></div>':'')+
      (wr?'<h3>실수</h3>'+(A.wrongs.length?'<p class="sm">놓친 방향: 행 '+D.dir.행+' · 열 '+D.dir.열+' · 박스 '+D.dir.박스+(D.rushed?' · 직전 수 뒤 4초 안에 넣은 성급한 실수 '+D.rushed+'번':'')+'</p>':'')+'<table class="tt"><tbody>'+wr+'</tbody></table>':'')+
      '<h3>다음 판 처방</h3><ol class="rx">'+rx+'</ol>'+
      '<h3>풀이 다시 보기</h3><div class="rpw"><div class="mb" data-rpb></div><div class="rpc"><div class="ctl"><button class="act" data-rp="play">재생</button><button class="act" data-rp="prev">이전</button><button class="act" data-rp="next">다음</button></div><input type="range" data-rpr min="0" value="0"><p data-rpn></p></div></div>'+
      '<div class="rbtn"><button class="act" data-copy>기록 복사</button><span class="sm" data-copied></span></div><textarea data-ca hidden></textarea></div>',el=>{
      el.querySelector("[data-back]").onclick=o.back||(()=>NAV.go("rec"));
      if (A.stalls.length){ miniCells=mini(el.querySelector("[data-mini]")); moment(el,0); }
      el.querySelectorAll(".mol li").forEach(li=>li.onclick=()=>{ const k=+li.dataset.m, s=A.stalls[k]; if (li.classList.contains("on")&&s.list&&s.list.length) s.pick=((s.pick||0)+1)%s.list.length; moment(el,k); });
      RP.frames=C.frames(R); RP.k=0; RP.cells=mini(el.querySelector("[data-rpb]")); stop();
      const rr=el.querySelector("[data-rpr]"); rr.max=RP.frames.length-1; rr.oninput=()=>{ stop(); rp(el,+rr.value); }; rp(el,0);
      el.querySelectorAll("[data-rp]").forEach(b=>b.onclick=()=>{ const k=b.dataset.rp; if (k==="play") play(el); if (k==="prev"){ stop(); rp(el,Math.max(0,RP.k-1)); } if (k==="next"){ stop(); rp(el,Math.min(RP.frames.length-1,RP.k+1)); } });
      el.querySelectorAll("[data-rx]").forEach(b=>b.onclick=()=>{ if (b.dataset.rx==="drill") DRILL.open(b.dataset.x); else LEARN.open(+b.dataset.x||0); });
      el.querySelector("[data-copy]").onclick=()=>copy(el);
      UI.onLeave(stop);
    });
  }
  function moment(el,k){
    const s=REP.A.stalls[k]; if (!s) return;
    el.querySelectorAll(".mol li").forEach((li,j)=>li.classList.toggle("on",j===k));
    const cls={}, one=new Array(81).fill(0), L=s.list||[], pick=L[s.pick||0], P=el.querySelector("[data-minip]");
    L.forEach(x=>one[x.i]=x.d);
    if (pick){ const w=C.singleWhy(s.g,pick.i,pick.d,pick.t); w.area.forEach(i=>cls[i]="ar"); w.keys.forEach(i=>cls[i]="ky"); cls[pick.i]="tg";
      P.innerHTML='<b>그때 둘 수 있던 수 '+L.length+'개</b> · 누를 때마다 다음 수<br>'+((s.pick||0)+1)+'/'+L.length+' · '+C.cellN(pick.i)+'='+pick.d+' ('+C.TN[pick.t]+') — '+esc(w.text); }
    else if (s.avail&&s.avail.step){ const st=s.avail.step; (st.k==="hidden"?st.unit.cells:SV.PEERS[st.cell]).forEach(i=>cls[i]="ar"); cls[st.cell]="tg"; P.textContent="표시한 곳: "+(st.k==="hidden"?C.unitN(st.unit):C.cellN(st.cell)+"의 행·열·박스")+" · 테두리 칸에 "+st.d+" ("+C.techName(s.avail)+")"; }
    else P.textContent="";
    paint(miniCells,{g:s.g,given:REP.A.puz,cls,one:pick?one.map((d,i)=>i===pick.i?0:d):null});
  }
  function rp(el,k){
    const R=REP.R, f=RP.frames[k]; if (!f) return; RP.k=k; const rr=el.querySelector("[data-rpr]"); if (rr) rr.value=k;
    const sol=C.parseG(R.sol), puz=C.parseG(R.puz), cls={}; if (f.e&&f.e.i!=null) cls[f.e.i]="tg";
    paint(RP.cells,{g:f.val,given:puz,cls,bad:f.val.map((v,i)=>v&&v!==sol[i])});
    const e=f.e, n=el.querySelector("[data-rpn]"); if (!n) return;
    n.innerHTML=!e?"<b>0:00</b> · 시작 ("+(RP.frames.length-1)+"수)":"<b>"+fmt(e.t)+"</b> · "+k+"/"+(RP.frames.length-1)+"수<br>"+
      (e.a==="place"?C.cellN(e.i)+"에 "+e.d+" <span class='ftag'>"+(C.TECHN[e.k]||"")+"</span>":e.a==="hplace"?C.cellN(e.i)+"에 "+e.d+" <span class='ftag'>힌트</span>":e.a==="aplace"?C.cellN(e.i)+"에 "+e.d+" <span class='ftag'>메모 자동 입력</span>":e.a==="wrong"?"<span class='bad'>"+C.cellN(e.i)+"에 "+e.d+" (오답)</span>":C.cellN(e.i)+" 지움");
  }
  function stop(){ clearInterval(RP.timer); RP.timer=null; const b=document.querySelector('[data-rp="play"]'); if (b) b.textContent="재생"; }
  function play(el){ if (RP.timer) return stop(); if (RP.k>=RP.frames.length-1) rp(el,0); el.querySelector('[data-rp="play"]').textContent="멈춤"; RP.timer=setInterval(()=>{ if (RP.k>=RP.frames.length-1) return stop(); rp(el,RP.k+1); },420); }
  function copy(el){
    const t=C.text(REP.R,REP.A,REP.D), out=el.querySelector("[data-copied]"), ta=el.querySelector("[data-ca]");
    const done=()=>{ out.textContent="복사했다."; ta.hidden=true; };
    ta.hidden=false; ta.value=t; ta.select(); let ok=false; try{ ok=document.execCommand("copy"); }catch(_){}
    if (ok) done(); else { try{ navigator.clipboard.writeText(t).then(done,()=>{ out.textContent="자동 복사가 막혔다. 아래 글을 선택해서 복사한다."; }); }catch(_){ out.textContent="자동 복사가 막혔다. 아래 글을 선택해서 복사한다."; } }
  }
  // v53 비무(공식·손님·심화·시험) 기록을 코치 분석으로 연다
  function fromDuel(o,back){ open(Object.assign(C.fromDuel(o),{src:"duel"}),{back,label:"결과"}); }
  return {open,fromDuel,get REP(){ return REP; }};
})();
