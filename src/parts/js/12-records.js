  /* ================= 기록 ================= */
  function renderRec(){
    if ($("mrRecTop")) $("mrRecTop").innerHTML = isMR() ? mrRecTop() : "";
    if (isMR()) return renderRecMr();
    const levels=[1,2,3,4,5].map(l=>Object.assign({n:0,clean:0,best:0,sum:0,top:0,pts:0},rec[l]||{}));
    const totalPts=levels.reduce((a,r)=>a+r.pts,0), totalN=levels.reduce((a,r)=>a+r.n,0);
    const hist=rec.hist||[];
    const avg = hist.length ? Math.round(hist.reduce((a,h)=>a+h.s,0)/hist.length) : 0;
    let h=growthBlock();
    h+='<div class="rec-total"><div><b>'+totalPts.toLocaleString()+'</b><span>누적 포인트</span></div><div><b>'+totalN+'</b><span>완성한 퍼즐</span></div><div><b>'+(hist.length?avg:"–")+'</b><span>최근 '+hist.length+'판 평균 점수</span></div><div><b>'+streak()+'일</b><span>오늘의 퍼즐 연속</span></div></div>';
    h+='<div class="rec">'+levels.map((r,k)=>{ const l=k+1;
      return '<div class="card"><h3>'+LVN[l]+'</h3><div class="sub">'+TECHSUB[l]+' · 기준 '+fmt(PAR[l])+' · ×'+MULT[l]+'</div><dl>'+
        '<dt>완성</dt><dd>'+r.n+'판</dd><dt>최고 점수</dt><dd>'+(r.top?r.top+" ("+gradeOf(r.top)+")":"–")+'</dd>'+
        '<dt>최단 기록</dt><dd>'+(r.best?fmt(r.best):"–")+'</dd><dt>평균 시간</dt><dd>'+(r.n?fmt(Math.round(r.sum/r.n)):"–")+'</dd>'+
        '<dt>힌트·실수 없이</dt><dd>'+r.clean+'판</dd></dl></div>'; }).join("")+'</div>';
    const dr=rec.drill||{};
    if (Object.keys(dr).length) h+='<div class="card grow"><h3>스피드 드릴</h3><div class="dbest" style="margin-top:10px">'+Object.keys(DM).map(k=>{ const r=dr[k]; if(!r) return ""; const hs=r.hist||[];
      const recent=hs.slice(0,5), avgR=recent.length?recent.reduce((a,x)=>a+x.s,0)/recent.length:0;
      return '<span>'+DM[k]+' · '+r.plays+'회</span><b>최고 '+r.best+'개</b><small>최근 5회 평균 '+avgR.toFixed(1)+'개</small>'; }).join("")+'</div></div>';
    h+='<div class="card rec-list"><h3>최근 기록</h3>'+(hist.length?
      '<div style="overflow-x:auto"><table><thead><tr><th>날짜</th><th>난이도</th><th class="n">시간</th><th class="n">실수</th><th class="n">힌트</th><th>등급</th><th class="n">점수</th></tr></thead><tbody>'+
      hist.slice(0,15).map(x=>'<tr><td>'+x.d+'</td><td>'+LVN[x.l]+(x.daily?" · 오늘의 퍼즐":"")+'</td><td class="n">'+fmt(x.t)+'</td><td class="n">'+x.m+'</td><td class="n">'+x.h+'</td><td><span class="gb g-'+x.g+'">'+x.g+'</span></td><td class="n">'+x.s+'</td></tr>').join("")+
      '</tbody></table></div>' : '<p class="muted">아직 완성한 퍼즐이 없어요.</p>')+'</div>';
    h+='<div class="card score-rule"><h3>점수 계산 방법</h3><ul>'+
      '<li><b>시간 40점</b> · 난이도별 기준 시간의 60% 안에 풀면 만점, 기준의 2배를 넘기면 5점</li>'+
      '<li><b>실전이 기본</b> · 종이 스도쿠처럼 틀린 숫자 표시, 강조, 남은 개수가 없어요. 이런 도움은 연습 모드에서 쓸 수 있어요</li>'+
      '<li><b>정확도 30점</b> · 실전에서는 종이 스도쿠처럼 풀 때 오답을 따지지 않아요. 칸을 다 채웠는데 틀린 숫자가 있으면 그때 표시하고 지우며 한 개에 −8이에요. 스스로 찾아 고친 오답은 감점이 없어요. 연습 모드에서는 오답이 바로 보이고 한 번에 −8이에요</li>'+
      '<li><b>혼자 힘으로 30점</b> · 도움 기능 사용만 봐요. 힌트 한 번 −6, 코치 귀띔 한 번 −2(최대 −12), 칸 후보 보기 한 번 −2(최대 −10), 숫자 위치 보기 −8, 점검(있는지만 −2 · 모순 짚기 −3 · 틀린 숫자 지우기는 정확도에서 한 개 −8). 후보 채우기와 메모 자동 입력은 연습 모드 전용이에요</li>'+
      '<li>한 가지 행동은 한 항목에서만 깎여요. 틀린 숫자 바로 표시는 감점이 없어요.</li>'+
      '<li><b>등급</b> · S 95점 이상, A 85, B 70, C 55, 그 아래 D</li>'+
      '<li><b>레이팅</b> · 판마다 실력치 = 난이도 기본값(쉬움 800, 보통 1000, 어려움 1200, 고급 1450, 전문가 1700) + (점수 − 70) × 6. 레이팅은 실력치 쪽으로 조금씩 움직여요. 처음 몇 판은 크게, 판이 쌓이면 천천히 움직여요. 쉬운 난이도만 잘 풀어서는 일정 이상 오르지 않아요.</li>'+
      '<li><b>등급</b> · 입문 ~799, 초급 800~, 중급 950~, 상급 1150~, 고수 1350~, 마스터 1550~</li>'+
      '<li><b>포인트</b> · 점수 × 난이도 배율(쉬움 10, 보통 12, 어려움 15, 고급 22, 전문가 30)</li></ul></div>';
    $("rec").innerHTML=h;
    $("rec").querySelectorAll("[data-gx]").forEach(b=>b.onclick=()=>{ GX.lv=+b.dataset.gx; renderRec(); });
    $("rec").querySelectorAll("#gLv button").forEach(b=>b.onclick=()=>{ GV.lv=b.dataset.g; renderRec(); });
    $("rec").querySelectorAll("#gMt button").forEach(b=>b.onclick=()=>{ GV.mt=b.dataset.g; renderRec(); });
  }
  function renderRecMr(){
    const levels=[1,2,3,4,5].map(l=>Object.assign({n:0,clean:0,best:0,sum:0,top:0},rec[l]||{}));
    const sl=MR.recL||mainLevel(), all=!!MR.recAll, gs=(all?MR.games:MR.games.filter(x=>x.l===sl)).slice(0,20), dt=t=>{ const d=new Date(t); return (d.getMonth()+1)+"월 "+d.getDate()+"일 "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); };
    let h='<div class="rfilt"><button data-rall="0"'+(all?'':' class="on"')+'>'+LVN[sl]+'</button><button data-rall="1"'+(all?' class="on"':'')+'>전체</button></div><div class="mframe glist">'+(gs.length?gs.map(g=>{ const f=foeById(g.foe), ok=!!g.rid;
      return '<button class="gi'+(ok?'':' nr')+'"'+(ok?' data-rid="'+g.rid+'"':' disabled')+'><span class="w">'+(f?f.n:LVN[g.l])+'</span><span class="s"><i class="g-'+g.g+'">'+g.g+'</i> · '+g.s+'점</span><span class="d">'+dt(g.ts)+' · '+LVN[g.l]+'</span><span class="t">'+(opts.hideTime?'':fmt(g.t))+'</span></button>'; }).join("")
      :'<p class="muted" style="padding:12px 0">'+(all?'아직 실전 기록이 없어요.':LVN[sl]+' 실전 기록이 아직 없어요.')+'</p>')+'</div>';
    h+='<details class="mdet"><summary>상세 통계</summary><div class="dgrid2">'+levels.map((r,k)=>'<div class="mframe"><p class="h sf">'+LVN[k+1]+'</p><p><span>완성</span><b>'+r.n+'판</b></p><p><span>최고 점수</span><b>'+(r.top||"–")+'</b></p><p><span>최단 기록</span><b>'+(r.best?fmt(r.best):"–")+'</b></p><p><span>평균 시간</span><b>'+(r.n?fmt(Math.round(r.sum/r.n)):"–")+'</b></p></div>').join("")+'</div>';
    const dr=rec.drill||{};
    if (Object.keys(dr).length) h+='<div class="mframe dd"><p class="h sf">60초 훈련 최고</p>'+Object.keys(DM).map(k=>{ const r=dr[k]; return r?'<p><span>'+DM[k]+' · '+r.plays+'회</span><b>최고 '+r.best+'개</b></p>':""; }).join("")+'</div>';
    h+='</details>';
    $("rec").innerHTML=h;
  }
  const GV={lv:"all",mt:"s"};
  function growChart(hist){
    const list=hist.filter(x=>GV.lv==="all"||String(x.l)===GV.lv).slice(0,30).reverse();
    if (list.length<2) return '<p class="gnote">판이 두 개 이상 쌓이면 추이가 그려져요.</p>';
    const rel = GV.mt==="t" && GV.lv==="all";
    const val = x => GV.mt==="s" ? x.s : rel ? x.t/PAR[x.l]*100 : x.t/60;
    const vs=list.map(val);
    let lo, hi;
    if (GV.mt==="s"){ lo=0; hi=100; }
    else { lo=0; hi=Math.max(...vs)*1.15; if(rel) hi=Math.max(hi,120); }
    const W=600,H=170, X=k=>list.length===1?W/2:k/(list.length-1)*W, Y=v=>H-(v-lo)/(hi-lo)*H;
    const ticks=[0,.25,.5,.75,1].map(f=>lo+(hi-lo)*f);
    const lab = v => GV.mt==="s" ? Math.round(v) : rel ? Math.round(v)+"%" : (v<10?v.toFixed(1):Math.round(v))+"분";
    let g='<div class="gchart">'+ticks.map(v=>'<div class="gl" style="top:'+(Y(v)/H*100)+'%"></div><div class="yl" style="top:'+(Y(v)/H*100)+'%">'+lab(v)+'</div>').join("");
    if (GV.mt==="t" && GV.lv!=="all") g+='<div class="gl" style="top:'+(Y(PAR[+GV.lv]/60)/H*100)+'%;border-top:1.5px solid var(--seal)"></div>';
    if (rel) g+='<div class="gl" style="top:'+(Y(100)/H*100)+'%;border-top:1.5px solid var(--seal)"></div>';
    g+='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none"><polyline fill="none" stroke="var(--ink)" stroke-width="2" vector-effect="non-scaling-stroke" points="'+vs.map((v,k)=>X(k).toFixed(1)+","+Y(v).toFixed(1)).join(" ")+'"/></svg>';
    const LC={1:"#3d7a52",2:"#2a9d8f",3:"#2f5d9e",4:"#c8371e",5:"#7a7f87"};
    list.forEach((x,k)=>{ g+='<i title="'+x.d+' '+LVN[x.l]+' '+lab(vs[k])+'" style="position:absolute;left:calc('+(X(k)/W*100)+'% - 5px);top:calc('+(Y(vs[k])/H*100)+'% - 5px);width:10px;height:10px;border-radius:50%;background:'+LC[x.l]+';border:2px solid var(--card)"></i>'; });
    g+='</div>';
    const n=Math.min(5,list.length>>1), a=vs.slice(-n), b=vs.slice(-2*n,-n);
    const av=arr=>arr.reduce((p,q)=>p+q,0)/arr.length;
    let note='';
    if (n>=2){
      const d=av(a)-av(b), better = GV.mt==="s" ? d>0 : d<0;
      note = '최근 '+n+'판 평균 <b>'+lab(av(a))+'</b> · 그 전 '+n+'판보다 '+(Math.abs(d)<0.5?"비슷해요":(better?"좋아졌어요":"아쉬워요")+' ('+(d>0?"+":"−")+(GV.mt==="s"?Math.abs(d).toFixed(1)+"점":rel?Math.abs(d).toFixed(0)+"%p":Math.abs(d*60).toFixed(0)+"초")+')');
    }
    const legend = GV.lv==="all" ? ' <span style="margin-left:8px">'+[1,2,3,4,5].map(l=>'<i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:'+LC[l]+';margin:0 4px 0 8px"></i>'+LVN[l]).join("")+'</span>' : '';
    const ref = GV.mt==="t" ? (rel?" · 빨간 선은 난이도별 기준 시간(100%)":" · 빨간 선은 기준 시간 "+fmt(PAR[+GV.lv])) : "";
    return g+'<p class="gnote">'+(note||"판이 더 쌓이면 이전과 비교해 드려요.")+ref+legend+'</p>';
  }
  $("bLastRep").onclick=()=>openReport(ST.get("lastReport",null));
  $("bExport").onclick=()=>{
    const data={app:"sudoku",v:9,at:new Date().toISOString(),rec,learned,opts,lastReport:ST.get("lastReport",null)};
    const blob=new Blob([JSON.stringify(data)],{type:"application/json"});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob);
    a.download="sudoku-record-"+todayStr()+".json"; document.body.appendChild(a); a.click();
    setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500);
  };
  $("bImport").onclick=()=>$("importFile").click();
  $("importFile").onchange=e=>{
    const f=e.target.files[0]; if(!f) return;
    const rd=new FileReader();
    rd.onload=()=>{
      try{
        const d=JSON.parse(rd.result);
        if (d.app!=="sudoku"||typeof d.rec!=="object") throw 0;
        rec=d.rec; ST.set("rec",rec);
        if (Array.isArray(d.learned)){ learned=d.learned; ST.set("learned",learned); }
        if (d.lastReport) ST.set("lastReport",d.lastReport);
        renderRec(); toc(); renderDaily(); renderChip(); ensureCnt(); checkAch(true); applySkin();
        alertRec("기록을 불러왔어요.");
      }catch(_){ alertRec("이 파일은 기록 파일이 아니에요."); }
      e.target.value="";
    };
    rd.readAsText(f);
  };
  function alertRec(t){ const p=document.querySelector(".rec-foot"); let m=document.getElementById("recMsg"); if(!m){ m=document.createElement("span"); m.id="recMsg"; m.style.cssText="margin-left:10px;color:var(--okink);font-weight:700"; p.appendChild(m); } m.textContent=t; }
  $("bClear").onclick=()=>{ rec={lv5:1}; ST.set("rec",rec); renderRec(); renderChip(); };

