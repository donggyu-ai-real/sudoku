/* 기록 탭. 실력 통계 · 비무 전적 · 코치 분석 · 과거의 나 · 풀이 기록 조회.
   기록의 종류를 섞지 않는다:
     공식 기록 — 자유 스도쿠 실전, 혼자 풀기, 기본 상대 추월전·정확성 비무 (레이팅·실력 통계에 들어간다)
     방문객 기록 — 오늘의 방문객과 겨룬 판 (첫 판)
     재대결 — 방문록에서 그때 그 판으로, 또는 진 손님의 같은 판으로 다시 겨룬 판
     구역전 전적 — 나루의 주인과의 구역전 / 연습 기록 — 심화·사범 시험 (공식 기록과 따로) / 과거의 나
   자유 연습 판은 어디에도 남지 않는다(v41 규칙). */
var STATS=(function(){
  "use strict";
  const {esc,show,st,fmt}=UI, C=COACH;
  const SRC={free:"자유 스도쿠",duel:"공식 비무"};
  const srcOf=h=>h.k?SRC[h.k]||h.k:"이전 기록";
  const when=t=>new Date(t).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"});
  /* ---- 비무 판 분류 ---- */
  function cat(g){
    if (g.kind==="ghost") return "past";
    if (g.kind==="visit") return g.same?"re":"visit";
    if (g.kind==="deep"||g.kind==="exam") return "prac";
    if (g.mode==="zone") return "zone";   // 나루의 주인과의 구역전: 연습이 아니라 구역전 전적으로 따로 센다
    return g.official?"off":"prac";
  }
  const CATN={off:"공식",zone:"구역전",visit:"방문객",re:"재대결",prac:"연습",past:"과거의 나"};
  const MN={solo:"혼자 풀기",race:"추월전",clean:"정확성 비무",zone:"구역전"};
  const KN={deep:"심화",exam:"사범 시험"};
  function gname(g){ return g.kind==="visit"&&g.vid&&VISIT.V[g.vid]?VISIT.V[g.vid].n:g.kind==="ghost"?"그때의 나":g.kind==="exam"?"객잔의 사부":g.foe&&WORLD.FOES[g.foe]?WORLD.FOES[g.foe].n:""; }

  /* ---- 기록 탭 첫 화면 ---- */
  function hub(){
    const R=LEG.rating(), H=LEG.rec.hist||[], S=st.S, G=S.games||[];
    const t=R.hist.length?LEG.tierOf(R.r):null;
    const n=[1,2,3,4,5].reduce((a,l)=>a+((LEG.rec[l]||{}).n||0),0);
    show("hub-rec hub",'<div class="pad"><h1>기록</h1><div class="sumrow"><div><b>'+(t?R.r:"–")+'</b><span>'+(t?(LEG.ratingState().prov?'레이팅 · 측정 중 '+LEG.ratingState().n+'/'+LEG.PROV:t.name+' · 레이팅'):'레이팅 (첫 공식 판 뒤)')+'</span></div><div><b>'+n+'</b><span>공식 풀이</span></div><div><b>'+G.filter(g=>cat(g)==="off"&&g.win===true).length+'</b><span>공식 비무 승</span></div></div>'+
      '<div class="hlist">'+
      row("skill","실력 통계","난이도별 실력 변화 · 등급 분포 · 평균 시간 · 최고 기록 · 레이팅 · 오답과 약점")+
      row("duels","비무 전적","공식 · 구역전 · 방문객 · 재대결 · 연습을 나눠 본다 · "+G.length+"판")+
      row("coach","코치 분석","최근 "+LEG.reps().length+"판의 풀이 과정 분석")+
      row("past","과거의 나","입력 기록이 남은 판으로 그때의 나와 다시 겨룬다")+
      row("hist","풀이 기록 조회","예전 숫자 노트 기록을 포함한 공식 풀이 "+H.length+"판")+
      '</div></div>',el=>{
      el.querySelectorAll("[data-h]").forEach(b=>b.onclick=()=>({skill,duels,coach:coachList,past,hist:history})[b.dataset.h]());
    });
  }
  const row=(k,t,s)=>'<button class="hrow" data-h="'+k+'"><div><b>'+t+'</b><small>'+s+'</small></div><span>›</span></button>';
  const back=el=>{ const b=el.querySelector("[data-back]"); if (b) b.onclick=()=>NAV.go("rec"); };

  /* ---- 실력 통계 ---- */
  let LV="all";
  function svgLine(vals,o){
    if (vals.length<2) return '<p class="sm">판이 두 개 이상 쌓이면 추이가 그려진다.</p>';
    const W=600,H=150, lo=o.lo!=null?o.lo:Math.min(...vals)*.95, hi=o.hi!=null?o.hi:Math.max(...vals)*1.05, X=k=>k/(vals.length-1)*W, Y=v=>H-(v-lo)/((hi-lo)||1)*H;
    return '<div class="chart line"><svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none">'+(o.ref!=null?'<line x1="0" x2="'+W+'" y1="'+Y(o.ref)+'" y2="'+Y(o.ref)+'" class="ref"/>':'')+'<polyline fill="none" stroke="#e2dbcf" stroke-width="2" vector-effect="non-scaling-stroke" points="'+vals.map((v,k)=>X(k).toFixed(1)+","+Y(v).toFixed(1)).join(" ")+'"/></svg><span class="yl t">'+o.lab(hi)+'</span><span class="yl b">'+o.lab(lo)+'</span></div>';
  }
  function skill(){
    const R=LEG.rating(), H0=LEG.rec.hist||[], H=H0.filter(h=>LV==="all"||String(h.l)===LV);
    const levels=[1,2,3,4,5].map(l=>Object.assign({n:0,clean:0,best:0,sum:0,top:0,pts:0},LEG.rec[l]||{}));
    const t=R.hist.length?LEG.tierOf(R.r):null, wk=Date.now()-7*864e5, i0=R.hist.findIndex(h=>h.t&&h.t>=wk);
    const wd=i0<0?null:R.r-(i0>0?R.hist[i0-1].r:R.hist[i0].p);
    const gd={S:0,A:0,B:0,C:0,D:0}; H.forEach(h=>{ if (gd[h.g]!=null) gd[h.g]++; }); const gmax=Math.max(1,...Object.values(gd));
    const recent=H.slice(0,30).reverse();
    const avgS=H.length?Math.round(H.reduce((a,h)=>a+h.s,0)/H.length):null;
    const W=C.weakness(LEG.reps());
    let h='<div class="pad"><button class="back" data-back>기록</button><h1>실력 통계</h1>';
    h+='<h3>레이팅</h3>'+(t&&LEG.ratingState().prov?'<p class="sm">초기 측정 중이다 ('+LEG.ratingState().n+'/'+LEG.PROV+'판). 공식 판이 '+LEG.PROV+'판 쌓이면 등급이 자리 잡는다.</p>':'')+(t?'<div class="sumrow"><div><b>'+R.r+'</b><span>'+(LEG.ratingState().prov?'측정 중':t.name)+(t.next&&!LEG.ratingState().prov?' · '+t.next[1]+'까지 '+(t.next[0]-R.r):'')+'</span></div><div><b>'+R.peak+'</b><span>최고 레이팅</span></div><div><b>'+(wd==null?'–':(wd>=0?'+':'−')+Math.abs(wd))+'</b><span>최근 7일</span></div></div>'+svgLine(R.hist.slice(-60).map(x=>x.r),{lab:v=>Math.round(v)}):'<p class="sm">공식 판을 하나 끝내면 레이팅을 잰다.</p>');
    h+='<div class="seg" data-lv>'+[["all","전체"],["1","쉬움"],["2","보통"],["3","어려움"],["4","고급"],["5","전문가"]].map(x=>'<button data-v="'+x[0]+'" class="'+(LV===x[0]?"on":"")+'">'+x[1]+'</button>').join("")+'</div>';
    h+='<h3>실력 변화 <small>· 최근 30판 점수'+(LV==="all"?'':' · '+LEG.LVN[+LV])+'</small></h3>'+svgLine(recent.map(x=>x.s),{lo:0,hi:100,lab:v=>Math.round(v)});
    if (LV!=="all") h+='<h3>풀이 시간 <small>· 붉은 선은 기준 시간 '+fmt(LEG.PAR[+LV])+'</small></h3>'+svgLine(recent.map(x=>x.t/60),{lo:0,ref:LEG.PAR[+LV]/60,lab:v=>v.toFixed(1)+"분"});
    h+='<h3>등급 분포 <small>· '+H.length+'판'+(avgS!=null?' · 평균 '+avgS+'점':'')+'</small></h3><div class="gdist">'+Object.keys(gd).map(g=>'<div><b>'+g+'</b><i><em style="width:'+(gd[g]/gmax*100)+'%"></em></i><span>'+gd[g]+'</span></div>').join("")+'</div>';
    h+='<h3>난이도별</h3><div class="lvgrid">'+levels.map((r,k)=>'<div class="lvc"><p><b>'+LEG.LVN[k+1]+'</b><small>'+LEG.TECHSUB[k+1]+'</small></p><dl><dt>완성</dt><dd>'+r.n+'판</dd><dt>최고 점수</dt><dd>'+(r.top?r.top+' ('+RULES.gradeOf(r.top)+')':'–')+'</dd><dt>최단 기록</dt><dd>'+(r.best?fmt(r.best):'–')+'</dd><dt>평균 시간</dt><dd>'+(r.n?fmt(r.sum/r.n):'–')+'</dd><dt>기준 시간</dt><dd>'+fmt(LEG.PAR[k+1])+'</dd><dt>힌트·실수 없이</dt><dd>'+r.clean+'판</dd></dl></div>').join("")+'</div>';
    h+='<h3>오답과 약점 <small>· 최근 '+W.n+'판</small></h3>'+(W.n?'<div class="dchips"><div><b>'+W.wrong+'</b><span>오답 (행 '+W.dir.행+' · 열 '+W.dir.열+' · 박스 '+W.dir.박스+')</span></div><div><b>'+W.rushed+'</b><span>4초 안에 넣은 성급한 오답</span></div><div><b>'+W.stall["놓침형"]+'</b><span>놓침형 막힘</span></div></div>'+(W.flags.length?'<ul class="flags">'+W.flags.map(f=>'<li>'+esc(f.text)+'</li>').join("")+'</ul>':'<p class="sm">'+(W.n<3?'3판 이상 쌓이면 반복되는 약점을 짚는다.':'반복되는 약점은 아직 없다.')+'</p>')+'<button class="act" data-weak>약점 복습으로</button>':'<p class="sm">공식 판을 풀면 쌓인다.</p>');
    const dr=LEG.rec.drill||{};
    if (Object.keys(dr).length) h+='<h3>60초 드릴</h3><div class="dbest">'+Object.keys(C.DM).map(k=>{ const r=dr[k]; if (!r) return ""; const hs=(r.hist||[]).slice(0,5), av=hs.length?hs.reduce((a,x)=>a+x.s,0)/hs.length:0; return '<div><span>'+C.DM[k]+' · '+r.plays+'회</span><b>최고 '+r.best+'개</b><small>최근 5회 평균 '+av.toFixed(1)+'개</small></div>'; }).join("")+'</div>';
    h+='<details class="more"><summary>점수 계산 방법</summary><ul class="rule"><li>시간 40점: 기준 시간의 60% 안에 풀면 만점, 기준의 2배를 넘기면 5점</li><li>정확도 30점: 다 채웠을 때나 점검으로 드러난 오답 한 개에 −8. 스스로 찾아 고친 오답은 감점 없음</li><li>혼자 힘으로 30점: 힌트 −6, 코치 귀띔 −2(최대 −12), 칸 후보 보기 −2(최대 −10), 점검(있는지만 −2 · 모순 짚기 −3)</li><li>등급: S 95 · A 85 · B 70 · C 55 · 그 아래 D</li><li>레이팅: 판마다 실력치 = 난이도 기본값(쉬움 800 · 보통 1000 · 어려움 1200 · 고급 1450 · 전문가 1700) + (점수 − 70) × 6. 레이팅은 실력치 쪽으로 조금씩 움직인다</li><li>단계: 입문 ~799 · 초급 800 · 중급 950 · 상급 1150 · 고수 1350 · 마스터 1550</li></ul></details></div>';
    show("hubs skill",h,el=>{ back(el); el.querySelectorAll("[data-lv] [data-v]").forEach(b=>b.onclick=()=>{ LV=b.dataset.v; skill(); }); const w=el.querySelector("[data-weak]"); if (w) w.onclick=()=>WEAK.open(); });
  }

  /* ---- 비무 전적 ---- */
  let DF="all";
  function duels(){
    const G=(st.S.games||[]).slice().reverse(), list=G.filter(g=>DF==="all"||cat(g)===DF);
    const cnt=k=>G.filter(g=>cat(g)===k).length;
    const fs=Object.keys(WORLD.FOES).map(id=>{ const f=st.S.foes[id]; return f&&f.tries?'<div><b>'+esc(WORLD.FOES[id].n)+'</b><span>'+f.wins+'승 '+(f.tries-f.wins)+'패'+(f.best!=null?' · 최고 '+f.best:'')+'</span></div>':""; }).join("");
    show("hubs duels",'<div class="pad"><button class="back" data-back>기록</button><h1>비무 전적</h1>'+(fs?'<div class="foes">'+fs+'</div>':'')+
      '<div class="seg" data-df>'+[["all","전체 "+G.length],["off","공식 "+cnt("off")],["visit","방문객 "+cnt("visit")],["zone","구역전 "+cnt("zone")],["re","재대결 "+cnt("re")],["prac","연습 "+cnt("prac")]].map(x=>'<button data-v="'+x[0]+'" class="'+(DF===x[0]?"on":"")+'">'+x[1]+'</button>').join("")+'</div>'+
      '<p class="sm">공식 기록만 레이팅·실력 통계에 들어간다. 구역전·방문객·재대결·연습(심화·사범 시험)·과거의 나는 따로 센다.</p>'+
      (list.length?list.map(g=>{ const c=cat(g); return '<div class="gl"><b><span class="ctag c-'+c+'">'+CATN[c]+'</span>'+(g.kind&&KN[g.kind]?KN[g.kind]+(g.tier?" "+g.tier+"단":"")+" · ":"")+(gname(g)?esc(gname(g))+" · ":"")+MN[g.mode]+(g.win===true?" · 승":g.win===false?" · 패":"")+(g.perfect?" · 완승":"")+'</b><span class="r">'+g.score+' '+g.grade+'</span><span class="s">'+(g.t?when(g.t):"")+' · '+fmt(g.sec)+'</span></div>'; }).join(""):'<p class="sm">이 종류의 판은 아직 없다.</p>')+'</div>',el=>{
      back(el); el.querySelectorAll("[data-df] [data-v]").forEach(b=>b.onclick=()=>{ DF=b.dataset.v; duels(); });
    });
  }
  /* ---- 과거의 나 ---- */
  function past(){
    const RP=REPLAYS.load().filter(r=>r.kind!=="ghost");
    show("hubs past",'<div class="pad"><button class="back" data-back>기록</button><h1>과거의 나</h1><p class="sm">끝까지 둔 비무는 입력 기록과 함께 남는다(최근 '+REPLAYS.RECENT+'판과 상대별 최고 판). 같은 판을 다시 푸는 것이라 공식 기록·내공에 들어가지 않는다.</p>'+
      (RP.length?RP.map(r=>{ const nm=r.kind==="visit"&&r.vid&&VISIT.V[r.vid]?VISIT.V[r.vid].n:r.foe&&WORLD.FOES[r.foe]?WORLD.FOES[r.foe].n:"혼자 풀기";
        return '<div class="gl rp"><b>'+esc(nm)+(r.kind==="deep"?' 심화 '+r.tier+'단':'')+(r.win===true?' · 승':r.win===false?' · 패':'')+'</b><span class="r">'+fmt(r.sec)+' · '+r.score+'점</span><span class="s">'+when(r.when)+(r.best?' · 최고':'')+'</span><button class="act" data-ghost="'+r.id+'">그때의 나와</button></div>'; }).join(""):'<p class="sm">아직 남은 판이 없다.</p>')+'</div>',el=>{
      back(el); el.querySelectorAll("[data-ghost]").forEach(b=>b.onclick=()=>PLACE.ghost(b.dataset.ghost));
    });
  }
  /* ---- 코치 분석 목록 ---- */
  function coachList(){
    const reps=LEG.reps(), last=LEG.get("lastReport",null);
    const items=(last&&!reps.some(r=>r.rid===last.rid)?[last]:[]).concat(reps);
    show("hubs coachl",'<div class="pad"><button class="back" data-back>기록</button><h1>코치 분석</h1><p class="sm">최근 공식 풀이 30판과 마지막 자유 연습 한 판을 분석한다. 풀이 진행, 기법별 속도, 막혔던 순간, 실수, 다음 판 처방, 풀이 다시 보기, 기록 복사.</p>'+
      (items.length?'<div class="hlist">'+items.map(r=>'<button class="hrow" data-rid="'+r.rid+'"><div><b>'+LEG.LVN[r.level]+' · '+r.grade+' '+r.score+'점</b><small>'+(r.src==="duel"?'공식 비무':r.src==="practice"?'자유 연습':'자유 스도쿠')+(r.foe?' · '+esc(r.foe):'')+' · '+fmt(r.sec)+' · 실수 '+r.mis+' · 힌트 '+r.hints+(r.rid?' · '+when(r.rid):'')+'</small></div><span>›</span></button>').join("")+'</div>':'<p class="sm">아직 분석할 판이 없다.</p>')+'</div>',el=>{
      back(el); el.querySelectorAll("[data-rid]").forEach(b=>b.onclick=()=>REPORT.open(LEG.repById(+b.dataset.rid),{back:coachList,label:"코치 분석"}));
    });
  }
  /* ---- 풀이 기록 조회 ---- */
  let HF="all", HL="all", HN=40;
  function history(){
    const H=(LEG.rec.hist||[]).filter(h=>(HF==="all"||(HF==="old"?!h.k:h.k===HF))&&(HL==="all"||String(h.l)===HL));
    show("hubs histv",'<div class="pad"><button class="back" data-back>기록</button><h1>풀이 기록 조회</h1><p class="sm">예전 숫자 노트에서 쌓은 기록도 그대로 있다. 최근 400판까지 남는다.</p>'+
      '<div class="seg" data-hf>'+[["all","전체"],["free","자유 스도쿠"],["duel","공식 비무"],["old","이전 기록"]].map(x=>'<button data-v="'+x[0]+'" class="'+(HF===x[0]?"on":"")+'">'+x[1]+'</button>').join("")+'</div>'+
      '<div class="seg" data-hl>'+[["all","전체"],["1","쉬움"],["2","보통"],["3","어려움"],["4","고급"],["5","전문가"]].map(x=>'<button data-v="'+x[0]+'" class="'+(HL===x[0]?"on":"")+'">'+x[1]+'</button>').join("")+'</div>'+
      (H.length?'<table class="tt hist"><thead><tr><th>날짜</th><th>난이도</th><th class="n">시간</th><th class="n">실수</th><th class="n">힌트</th><th>등급</th><th class="n">점수</th></tr></thead><tbody>'+H.slice(0,HN).map(x=>'<tr'+(x.rid&&LEG.repById(x.rid)?' data-rid="'+x.rid+'"':'')+'><td>'+esc(x.d||"")+'<small>'+srcOf(x)+(x.daily?' · 오늘의 퍼즐':'')+'</small></td><td>'+LEG.LVN[x.l]+'</td><td class="n">'+fmt(x.t)+'</td><td class="n">'+x.m+'</td><td class="n">'+x.h+'</td><td><span class="gb g-'+x.g+'">'+x.g+'</span></td><td class="n">'+x.s+'</td></tr>').join("")+'</tbody></table>'+(H.length>HN?'<button class="act" data-more>더 보기 ('+(H.length-HN)+'판)</button>':''):'<p class="sm">이 조건의 기록이 없다.</p>')+
      '<h3>백업</h3><p class="sm">기록 파일로 내보내고 다시 가져올 수 있다. 예전 숫자 노트에서 내보낸 파일도 읽는다.</p><div class="lbtn"><button class="act" data-exp>기록 내보내기</button><button class="act" data-imp>기록 가져오기</button></div><input type="file" accept="application/json,.json" data-file hidden></div>',el=>{
      back(el);
      el.querySelectorAll("[data-hf] [data-v]").forEach(b=>b.onclick=()=>{ HF=b.dataset.v; HN=40; history(); });
      el.querySelectorAll("[data-hl] [data-v]").forEach(b=>b.onclick=()=>{ HL=b.dataset.v; HN=40; history(); });
      const m=el.querySelector("[data-more]"); if (m) m.onclick=()=>{ HN+=60; history(); };
      el.querySelectorAll("tr[data-rid]").forEach(r=>r.onclick=()=>REPORT.open(LEG.repById(+r.dataset.rid),{back:history,label:"풀이 기록"}));
      el.querySelector("[data-exp]").onclick=exportFile;
      const f=el.querySelector("[data-file]"); el.querySelector("[data-imp]").onclick=()=>f.click();
      f.onchange=e=>importFile(e.target.files[0],()=>history());
    });
  }
  function exportFile(){
    const blob=new Blob([JSON.stringify(LEG.exportData())],{type:"application/json"}), a=document.createElement("a");
    a.href=URL.createObjectURL(blob); a.download="sudoku-record-"+LEG.today()+".json"; document.body.appendChild(a); a.click();
    setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500);
  }
  function importFile(f,done){
    if (!f) return; const rd=new FileReader();
    rd.onload=()=>{ try{ LEG.importData(JSON.parse(rd.result)); LEG.reload(); UI.st.set(STORE.load()); UI.toast("기록을 불러왔다. 지금 기록은 자동 백업에 남겼다."); done&&done(); }catch(e){ UI.toast(e&&e.keep?e.message:"이 파일은 기록 파일이 아니다.",4000); } };
    rd.readAsText(f);
  }
  return {hub,skill,duels,past,coachList,history,cat,exportFile,importFile};
})();
