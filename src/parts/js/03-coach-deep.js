  /* ================= 전문 코치 분석 ================= */
  // 판(g)에서 지금 바로 '싱글'로 확정할 수 있는 모든 (칸, 숫자)와 그 기법
  function singlesMap(g){
    const c=basicCands(g), m=new Map();
    for (const u of UNITS) for (let d=1;d<=9;d++){
      if (u.cells.some(i=>g[i]===d)) continue;
      const cs=u.cells.filter(i=>!g[i]&&(c[i]&(1<<d)));
      if (cs.length===1){ const key=cs[0]*10+d, t=u.t==="box"?"box":"line"; if(!m.has(key)||t==="box") m.set(key,t); }
    }
    for (let i=0;i<81;i++) if (!g[i] && SV.pc(c[i])===1){ const d=digitsOf(c[i])[0], key=i*10+d; if(!m.has(key)) m.set(key,"naked"); }
    return m;
  }
  const BOXS=["왼쪽 위","가운데 위","오른쪽 위","왼쪽 가운데","정가운데","오른쪽 가운데","왼쪽 아래","가운데 아래","오른쪽 아래"];
  function deepAnalyze(R,A){
    const mv=A.moves.filter(m=>m.g);                 // 판 상태가 기록된 수들
    const S=mv.map(m=>singlesMap(parseG(m.g)));      // 각 수 직전에 가능했던 싱글들
    const startT=k=>k===0?0:mv[k-1].t;
    const det=[];                                    // 직접 둔 정답 수의 상세
    mv.forEach((m,k)=>{
      if (m.a!=="place") return;
      const key=m.i*10+m.d; let j=-1;
      for (let x=0;x<=k;x++) if (S[x].has(key)){ j=x; break; }
      det.push({m,k,avail:j<0?null:startT(j),delay:j<0?null:Math.max(0,m.t-startT(j)),type:j<0?null:S[j].get(key),chain:j===k&&k>0,opts:S[k].size});
    });
    const withD=det.filter(x=>x.delay!=null);
    const avg=a=>a.length?a.reduce((p,q)=>p+q,0)/a.length:0;
    const avgDelay=avg(withD.map(x=>x.delay));
    const byDigit=[...Array(10)].map((_,d)=>{ const a=withD.filter(x=>x.m.d===d); return {n:a.length,av:avg(a.map(x=>x.delay))}; });
    const byBox=[...Array(9)].map((_,b)=>{ const a=withD.filter(x=>BOX(x.m.i)===b); return {n:a.length,av:avg(a.map(x=>x.delay))}; });
    const byType={}; withD.forEach(x=>{ const t=byType[x.type]=byType[x.type]||{n:0,d:0,dt:0}; t.n++; t.d+=x.delay; t.dt+=x.m.dt; });
    // 습관
    const pl=det.map(x=>x.m);
    let same=0, near=0, jump=0;
    for (let k=1;k<pl.length;k++){
      const a=pl[k-1], b=pl[k];
      if (a.d===b.d) same++;
      if (BOX(a.i)===BOX(b.i)||ROW(a.i)===ROW(b.i)||COL(a.i)===COL(b.i)) near++;
      jump+=Math.max(Math.abs(ROW(a.i)-ROW(b.i)),Math.abs(COL(a.i)-COL(b.i)));
    }
    const pairs=Math.max(1,pl.length-1);
    const chainRate=det.length>1?det.filter(x=>x.chain).length/(det.length-1):0;
    // 구간별 속도
    const third=Math.max(1,Math.ceil(pl.length/3));
    const phases=[0,1,2].map(p=>{ const a=pl.slice(p*third,(p+1)*third); return {n:a.length,av:avg(a.map(x=>x.dt))}; });
    // 막힘 유형
    const idxOf=m=>mv.indexOf(m);
    A.stalls.forEach(st=>{ const k=idxOf(st.m); const o=k>=0?S[k].size:0; st.opts=o;
      st.list = k>=0 ? [...S[k].entries()].map(([key,t])=>({i:Math.floor(key/10),d:key%10,t})).sort((a,b)=>({box:0,line:1,naked:2}[a.t]-{box:0,line:1,naked:2}[b.t])||a.i-b.i) : []; st.kind = o===0?"고급 기법 구간":o<=2?"고비형":"놓침형"; });
    // 퍼즐 성격 (모범 풀이 경로)
    const prof=SV.rateDetail(A.puz);
    let forced=0, steps=0, optSum=0;
    { const g=A.puz.slice(), c=basicCands(g);
      for (let n=0;n<200 && g.indexOf(0)>=0;n++){
        const sm=singlesMap(g);
        if (sm.size){ steps++; optSum+=sm.size; if(sm.size===1) forced++; }
        const st=SV.nextStep(g,c); if(!st) break; SV.applyStep(g,c,st);
      } }
    // 내 기록과 비교
    const others=(rec.hist||[]).slice(1).filter(h=>h.l===R.level);
    const myAvg=others.length?avg(others.map(h=>h.t)):null;
    const myBest=others.filter(h=>!h.h).length?Math.min(...others.filter(h=>!h.h).map(h=>h.t)):null;
    const rank=others.length?others.filter(h=>h.t<R.sec).length+1:null;
    // 실수 분석
    const dir={행:0,열:0,박스:0}; let rushed=0;
    A.wrongs.forEach(w=>{ if(w.b) dir[w.b.w]++; if (w.m.dt<=4) rushed++; });
    return {det,withD,avgDelay,byDigit,byBox,byType,same:same/pairs,near:near/pairs,jump:jump/pairs,chainRate,phases,
            prof,forced,steps,optAvg:steps?optSum/steps:0,myAvg,myBest,rank,nOthers:others.length,dir,rushed};
  }
  function coachSummary(R,A,D){
    const out=[];
    const lv=LVN[R.level];
    const pc=D.prof.cnt, need=[];
    if (pc.naked) need.push("하나만 남은 칸 "+pc.naked+"번");
    if (pc.pointing) need.push("포인팅 "+pc.pointing+"번");
    if (pc.pair) need.push("네이키드 페어 "+pc.pair+"번");
    if (pc.xwing) need.push("X-Wing "+pc.xwing+"번");
    out.push("이번 "+lv+" 퍼즐은 "+(need.length?need.join(", ")+"이 필요한 판이었고, ":"크로스해칭과 행·열 찾기만으로 풀리는 판이었고, ")+
      "둘 수 있는 수가 하나뿐인 외길 구간이 "+D.forced+"번 있었어요.");
    if (D.myAvg!=null){
      const diff=R.sec-D.myAvg;
      out.push("기록은 "+fmt(R.sec)+"로, 내 "+lv+" 평균("+fmt(Math.round(D.myAvg))+")보다 "+secTxt(Math.round(Math.abs(diff)))+" "+(diff<=0?"빨랐어요":"느렸어요")+(D.rank?" ("+(D.nOthers+1)+"판 중 "+D.rank+"번째)":"")+".");
    }
    // 강점
    const strengths=[];
    if (D.chainRate>=.45) strengths.push("넣은 숫자 덕분에 새로 생긴 수를 바로 이어서 두는 연쇄 활용("+Math.round(D.chainRate*100)+"%)");
    if (D.withD.length && D.avgDelay<=15) strengths.push("풀 수 있게 된 수를 평균 "+Math.round(D.avgDelay)+"초 만에 찾아내는 발견 속도");
    if (!A.wrongs.length) strengths.push("실수 없는 정확도");
    if (strengths.length) out.push("가장 좋았던 건 "+strengths[0]+"예요.");
    // 약점: 시간이 가장 많이 샌 곳
    const dg=D.byDigit.map((x,d)=>({d,...x})).filter(x=>x.n>=2).sort((a,b)=>b.av-a.av)[0];
    const bx=D.byBox.map((x,b)=>({b,...x})).filter(x=>x.n>=2).sort((a,b)=>b.av-a.av)[0];
    if (dg && dg.av>D.avgDelay*1.6 && dg.av>=20) out.push("시간이 가장 많이 샌 곳은 숫자 "+dg.d+(hasB(dg.d)?"이에요.":"예요.")+" 풀 수 있게 된 뒤 찾기까지 평균 "+secTxt(Math.round(dg.av))+"가 걸려서, 전체 평균("+secTxt(Math.round(D.avgDelay))+")의 "+(dg.av/Math.max(1,D.avgDelay)).toFixed(1)+"배예요.");
    else if (bx && bx.av>D.avgDelay*1.6 && bx.av>=20) out.push("시간이 가장 많이 샌 곳은 "+BOXS[bx.b]+" 박스예요. 거기서 풀 수 있는 수를 찾기까지 평균 "+secTxt(Math.round(bx.av))+"가 걸렸어요.");
    const miss=A.stalls.filter(s=>s.kind==="놓침형").length, gobi=A.stalls.filter(s=>s.kind==="고비형").length;
    if (miss) out.push("길게 막힌 "+A.stalls.length+"번 중 "+miss+"번은 둘 수 있는 수가 3개 이상 있었는데 못 본 '놓침형'이었어요. 실력보다 훑는 순서의 문제예요.");
    else if (gobi) out.push("길게 막힌 구간은 둘 수 있는 수가 한두 개뿐인 '고비형'이었어요. 이런 구간은 막히는 게 정상이고, 기법을 늘리면 줄어들어요.");
    return out.join(" ");
  }
  function prescriptions(R,A,D){
    const out=[]; // [제목, 설명, 버튼라벨, data-p, data-x]
    const tl=D.byType.line, tb=D.byType.box, tn=D.byType.naked;
    const miss=A.stalls.filter(s=>s.kind==="놓침형").length;
    const dg=D.byDigit.map((x,d)=>({d,...x})).filter(x=>x.n>=2).sort((a,b)=>b.av-a.av)[0];
    const careless=A.wrongs.filter(w=>w.b).length;
    if (miss) out.push(["훑는 순서를 고정하세요","놓침형 막힘이 "+miss+"번 있었어요. 막히면 숫자 1부터 9까지 차례로, 박스 9개를 빠짐없이 도는 순서를 지키세요. 60초 드릴 '박스 찾기'로 이 순서를 몸에 익히면 좋아요.","박스 찾기 드릴","drill","box"]);
    if (tl && tb && tl.n>=2 && tl.d/tl.n > (tb.d/tb.n)*1.6) out.push(["행·열 기준 스캔을 추가하세요","행·열 찾기로 풀리는 수는 발견까지 평균 "+secTxt(Math.round(tl.d/tl.n))+"가 걸렸어요. 크로스해칭(평균 "+secTxt(Math.round(tb.d/tb.n))+")보다 훨씬 늦어요. 박스만 보는 습관 때문이에요. 빈칸이 3~4개 남은 행과 열을 따로 확인하는 단계를 넣으세요.","줄 찾기 드릴","drill","line"]);
    if (tn && tn.n>=1 && (tn.d/tn.n)>=40) out.push(["'하나만 남은 칸' 세기를 빠르게","이 기법이 필요한 수는 발견까지 평균 "+secTxt(Math.round(tn.d/tn.n))+"가 걸렸어요. 숫자가 6~7개 찬 행과 열이 만나는 빈칸부터 1~9를 세는 연습을 하세요.","칸 숫자 드릴","drill","naked"]);
    if (dg && dg.av>D.avgDelay*1.6 && dg.av>=20) out.push(["이번 판은 "+dg.d+" 찾기가 가장 오래 걸렸어요","숫자 "+dg.d+"이(가) 들어갈 칸을 찾는 데 평균 "+secTxt(Math.round(dg.av))+"가 걸렸어요. 한 판 기록이라 약점이라고 단정하긴 이르고, 다음 판에서는 "+dg.d+"이(가) 들어갈 박스부터 한 번 확인해 보세요.".replace(/(\d)이\(가\)/g,(m,d)=>iga(+d)),null]);
    if (D.chainRate<.3 && D.det.length>8) out.push(["넣은 숫자 주변부터 보세요","숫자를 넣은 뒤 그 덕분에 생긴 수를 바로 이어 둔 비율이 "+Math.round(D.chainRate*100)+"%예요. 숫자 하나를 넣으면 그 칸의 행·열·박스에서 새로 풀리는 칸이 없는지 먼저 확인하세요.",null]);
    if (careless) out.push(["넣기 전 "+(D.dir.열>=D.dir.행&&D.dir.열>=D.dir.박스?"열":D.dir.행>=D.dir.박스?"행":"박스")+" 확인","이미 있는 숫자와 겹친 실수가 "+careless+"번이에요(행 "+D.dir.행+" · 열 "+D.dir.열+" · 박스 "+D.dir.박스+")."+(D.rushed?" 그중 "+D.rushed+"번은 직전 수 이후 4초 안에 넣은 성급한 수였어요.":"")+" 숫자를 넣기 직전에 가장 자주 놓친 방향을 한 번만 더 보세요.",null]);
    if (A.guesses.length>=3) out.push(["근거 한 번 더 말해 보기","앱이 근거를 못 짚은 수가 "+A.guesses.length+"번이에요. 직접 추론했다면 문제없어요. 다만 '이 칸이어야 하는 이유'가 한 문장으로 안 나왔다면, 두 후보를 메모해 두고 다른 곳을 먼저 풀어 보세요.","포인팅 레슨","lesson","3"]);
    if (!out.length) out.push(["다음 난이도로", R.level<5 ? "이번 판은 흠잡을 데가 거의 없어요. "+LVN[R.level+1]+"에서 새 기법이 필요한 순간을 만나 보세요." : "이제 목표는 시간이에요. 기준 시간의 60% 안에 들어오면 시간 점수가 만점이에요.",null]);
    return out.slice(0,isMR()?1:4);
  }
  const shT=v=>{ v=Math.round(v); return v<60?v+'초':Math.floor(v/60)+'분 '+String(v%60).padStart(2,'0')+'초'; };
  const shS=v=>{ v=Math.round(v); return v<60?v+'s':Math.floor(v/60)+':'+String(v%60).padStart(2,'0'); };
  function deepHtml(R,A,D){
    const sm='<small style="font-weight:500;color:var(--soft);font-size:12px">';
    let h='<div class="coachbox"><div class="cb-k">코치 총평</div><p>'+coachSummary(R,A,D)+'</p></div>';
    // 이 판의 성격 + 내 기록 비교
    const pc=D.prof.cnt;
    h+='<div class="dchips">'+
      '<div><b>'+(pc.hidden||0)+'</b><span>싱글로 풀리는 수</span></div>'+
      '<div><b>'+((pc.naked||0)+(pc.pointing||0)+(pc.pair||0)+(pc.xwing||0))+'</b><span>고급 판단이 필요한 수</span></div>'+
      '<div><b>'+D.forced+'</b><span>외길 구간</span></div>'+
      '<div><b>'+D.optAvg.toFixed(1)+'</b><span>평균 선택지 수</span></div>'+
      (D.myAvg!=null?'<div><b>'+fmt(Math.round(D.myAvg))+'</b><span>내 '+LVN[R.level]+' 평균</span></div>':'')+
      (D.myBest!=null?'<div><b>'+fmt(D.myBest)+'</b><span>내 최단 기록</span></div>':'')+'</div>';
    return h;
  }
  function deepHtml2(R,A,D){
    const sm='<small style="font-weight:500;color:var(--soft);font-size:12px">';
    let h='';
    if (D.withD.length){
      const mx=Math.max(1,...D.byDigit.slice(1).map(x=>x.av));
      h+='<h3>발견 지연 '+sm+'· 풀 수 있게 된 순간부터 실제로 둔 순간까지</small></h3>'+
        '<p class="cap">평균 <b style="color:var(--ink)">'+shT(D.avgDelay)+'</b>. 막대가 길수록 그 숫자를 늦게 찾았다는 뜻이에요.</p>'+
        '<div class="dg">'+[1,2,3,4,5,6,7,8,9].map(d=>{ const x=D.byDigit[d], hi=x.av>D.avgDelay*1.6&&x.av>=20;
          return '<div title="숫자 '+d+' · '+x.n+'수 · 평균 '+fmt(Math.round(x.av))+'"><i style="height:'+(x.n?Math.max(4,x.av/mx*100):0)+'%;'+(hi?'background:var(--seal)':'')+'"></i><b>'+d+'</b><small>'+(x.n?shS(x.av):'–')+'</small></div>'; }).join("")+'</div>';
      const bm=Math.max(1,...D.byBox.map(x=>x.av));
      h+='<div class="dgrow"><div><div class="bh">'+D.byBox.map((x,b)=>'<div style="background:'+(x.n?'color-mix(in srgb,var(--seal) '+Math.round(15+x.av/bm*70)+'%,var(--card))':'var(--peer)')+'" title="'+BOXS[b]+' 박스 · '+x.n+'수"><b>'+(x.n?shS(x.av):"–")+'</b></div>').join("")+'</div><p class="cap" style="text-align:center;margin-top:6px">영역별 평균 발견 지연</p></div>';
      const tr=["box","line","naked"].filter(k=>D.byType[k]).map(k=>{ const t=D.byType[k]; return '<tr><td>'+TECHN[k]+'</td><td class="n">'+t.n+'수</td><td class="n">'+shT(t.dt/t.n)+'</td><td class="n">'+shT(t.d/t.n)+'</td></tr>'; }).join("");
      h+='<div><table class="tt"><thead><tr><th>기법</th><th class="n">수</th><th class="n">수 사이 간격</th><th class="n">발견 지연</th></tr></thead><tbody>'+tr+'</tbody></table>'+
        '<p class="cap" style="margin-top:8px">발견 지연이 긴 기법이 지금 실력의 병목이에요.</p></div></div>';
    }
    // 풀이 습관
    const habit=(v,good,txt)=>'<div class="hb"><b class="'+(good?"up":"")+'">'+v+'</b><span>'+txt+'</span></div>';
    h+='<h3>풀이 습관</h3><div class="hbs">'+
      habit(Math.round(D.chainRate*100)+'%',D.chainRate>=.45,'<strong>연쇄 활용률</strong> 직전에 넣은 숫자 덕분에 생긴 수를 바로 이어 둔 비율. 높을수록 효율적이에요')+
      habit(Math.round(D.same*100)+'%',false,'<strong>같은 숫자로 이어 두기</strong> 직전과 같은 숫자를 이어서 둔 비율. 높으면 숫자 기준으로 훑는 스타일이에요')+
      habit(D.jump.toFixed(1)+'칸',D.jump<=3.5,'<strong>입력 칸 사이 거리</strong> 연달아 넣은 두 칸 사이의 평균 거리. 짧을수록 주변부터 이어 푸는 스타일이에요')+'</div>';
    // 구간별 속도
    const pm=Math.max(1,...D.phases.map(p=>p.av));
    h+='<h3>구간별 속도 '+sm+'· 한 수당 평균 시간</small></h3><div class="ph">'+["초반","중반","후반"].map((n,k)=>{ const p=D.phases[k];
      return '<div><span>'+n+'</span><i><em style="width:'+(p.av/pm*100)+'%"></em></i><b>'+(p.n?Math.round(p.av)+'초':'–')+'</b></div>'; }).join("")+'</div>';
    return h;
  }
  /* ---- 리포트 분석 ---- */
  function analyze(R){
    const log=R.log||[], puz=parseG(R.puz), sol=parseG(R.sol);
    const moves=[]; let prev=0;
    log.forEach(e=>{
      if (e.a==="place"||e.a==="hplace"||e.a==="aplace"||e.a==="wrong"){
        const m=Object.assign({dt:Math.max(0,e.t-prev)},e);
        if (m.a==="place" && m.g && (m.k==="guess"||m.k==="adv")){ const r=classify(parseG(m.g),m.i,m.d); m.k=r.k; m.via=r.via; }   // 예전 기록도 새 분류로
        moves.push(m); prev=e.t; }
      else if (e.a==="hint"||e.a==="fill"){ prev=e.t; }
    });
    const places=moves.filter(m=>m.a==="place");
    const dts=places.map(m=>m.dt).sort((a,b)=>a-b);
    const med=dts.length?dts[(dts.length/2)|0]:0;
    const thr=Math.max(R.level>=4?50:35, med*3);
    const stalls=moves.filter(m=>m.dt>=thr).map(m=>{
      const g=parseG(m.g); return {from:m.t-m.dt,to:m.t,dur:m.dt,m,avail:firstMove(g.slice()),g};
    }).sort((a,b)=>b.dur-a.dur).slice(0,4).sort((a,b)=>a.from-b.from);
    const tech={};
    places.forEach(m=>{ const k=m.k||"box"; (tech[k]=tech[k]||{n:0,sum:0}); tech[k].n++; tech[k].sum+=m.dt; });
    const wrongs=moves.filter(m=>m.a==="wrong").map(m=>{ const g=parseG(m.g), b=blocker(g,m.i,m.d); return {m,b}; });
    const guesses=places.filter(m=>m.k==="guess");
    const fillE=log.find(e=>e.a==="fill");
    const total=R.sec||1, empty=puz.filter(v=>!v).length;
    const half=places.length>>1;
    const avgA=half?places.slice(0,half).reduce((a,m)=>a+m.dt,0)/half:0;
    const avgB=places.length-half?places.slice(half).reduce((a,m)=>a+m.dt,0)/(places.length-half):0;
    return {moves,places,stalls,tech,wrongs,guesses,fillE,total,empty,avgA,avgB,thr,med,
            hplaces:moves.filter(m=>m.a==="hplace").length, notes:log.filter(e=>e.a==="note").length,
            nudges:(R.used&&R.used.coach)||0, puz, sol};
  }
  function advice(A,R){
    const out=[];
    const easyStalls=A.stalls.filter(s=>s.avail&&(s.avail.k==="box"||s.avail.k==="line"));
    const nakedStalls=A.stalls.filter(s=>s.avail&&s.avail.k==="naked");
    const advStalls=A.stalls.filter(s=>s.avail&&s.avail.k==="adv");
    const careless=A.wrongs.filter(w=>w.b);
    if (A.guesses.length) out.push(["앱이 근거를 못 짚은 수가 "+A.guesses.length+"번 있어요.","앱은 싱글·포인팅·클레이밍·페어·트리플·X-Wing과 짧은 가정-모순까지 확인해요. 그 밖의 추론을 직접 썼다면 괜찮고, 점수에도 반영하지 않아요."]);
    if (careless.length) out.push(["이미 같은 줄에 있는 숫자를 넣은 실수가 "+careless.length+"번이에요.","실력보다 확인 습관 문제예요. 숫자를 넣기 직전에 그 칸의 행, 열, 박스를 1초씩만 훑어보세요. 이것만 고쳐도 정확도 점수가 바로 올라가요."]);
    if (easyStalls.length) out.push(["막혔던 "+A.stalls.length+"번 중 "+easyStalls.length+"번은 크로스해칭으로 바로 풀리는 곳이 있었어요.","어려운 기법이 아니라 훑는 순서의 문제예요. 막히면 숫자 1부터 9까지 하나씩 정해서 박스 9개를 차례로 보세요. 빠뜨리는 곳 없이 돌면 쉬운 수는 놓치지 않아요."]);
    if (nakedStalls.length) out.push(["'하나만 남은 칸'이 필요한 순간에 "+nakedStalls.length+"번 오래 멈췄어요.","크로스해칭으로 더 안 보이면 방법을 바꿀 타이밍이에요. 숫자가 6~7개 찬 행과 열이 만나는 빈칸을 골라 1부터 9까지 세어 보세요."]);
    if (advStalls.length) out.push(["후보를 정리해야 풀리는 고비에서 "+advStalls.length+"번 막혔어요.","이때는 두 칸으로 좁혀진 숫자를 메모해 두면 포인팅이 보여요. 기법 배우기 탭의 포인팅·네이키드 페어 예제를 한 번씩 풀어 보세요."]);
    const tb=A.tech.box, tn=A.tech.naked;
    if (tb&&tn&&tb.n>=2&&tn.n>=2&&tn.sum/tn.n>2*(tb.sum/tb.n)) out.push(["'하나만 남은 칸'으로 푼 수가 평균 "+fmt(Math.round(tn.sum/tn.n))+"로, 크로스해칭("+fmt(Math.round(tb.sum/tb.n))+")보다 훨씬 느려요.","이 기법이 지금 실력의 병목이에요. 기법 배우기 탭의 '하나만 남은 칸' 예제 5개를 연달아 풀면서 세는 속도를 올려 보세요."]);
    if (A.fillE && A.places.length && A.places.filter(m=>m.t<A.fillE.t).length < A.empty*0.3)
      out.push(["후보 채우기를 "+fmt(A.fillE.t)+"에 썼어요. 빈칸 "+A.empty+"개 중 "+A.places.filter(m=>m.t<A.fillE.t).length+"개만 채운 초반이었어요.","후보를 다 채우면 판이 숫자로 빽빽해져서 크로스해칭 같은 큰 그림이 안 보여요. 크로스해칭으로 풀 수 있는 만큼 먼저 풀고, 정말 막혔을 때 쓰세요. 쓰지 않으면 8점을 지킬 수 있어요."]);
    if (A.avgB>A.avgA*1.7 && A.places.length>10) out.push(["후반에 한 수당 시간이 "+Math.round(A.avgB)+"초로, 초반("+Math.round(A.avgA)+"초)보다 많이 느려졌어요.","남은 칸이 적을수록 '하나만 남은 칸'이 잘 통해요. 후반에는 숫자를 정하고 찾기보다 빈칸을 정하고 숫자를 세는 쪽으로 바꿔 보세요."]);
    else if (A.avgA>A.avgB*1.7 && A.places.length>10) out.push(["초반 출발이 느려요. 첫 절반은 한 수당 "+Math.round(A.avgA)+"초, 뒷 절반은 "+Math.round(A.avgB)+"초였어요.","처음엔 판에 가장 많이 나온 숫자부터 훑으세요. 남은 자리가 적어서 첫 수가 빨리 나와요."]);
    if (A.hplaces>=3) out.push(["힌트로 넣은 수가 "+A.hplaces+"개예요.","힌트를 누르기 전에 1분만 더 찾아보고, 힌트를 봤다면 정답을 넣기 전에 설명을 읽고 왜 그 칸인지 직접 확인하세요."]);
    if (!out.length) out.push(["거의 흠잡을 데가 없는 판이었어요.", R.level<5 ? LVN[R.level+1]+" 난이도로 올라가서 새 기법이 필요한 순간을 만나 보세요." : "이제 목표는 시간이에요. 기준 시간의 60% 안에 들어오면 시간 점수가 만점이에요."]);
    return out.slice(0,isMR()?1:4);
  }
  function headline(A,R){
    const n=A.places.length, easy=(A.tech.box?A.tech.box.n:0)+(A.tech.line?A.tech.line.n:0);
    let h=fmt(R.sec)+" 동안 "+n+"수를 직접 뒀어요";
    if (n) h+=" (크로스해칭·행열 찾기 "+Math.round(easy/n*100)+"%)";
    h+=". ";
    if (!A.stalls.length) h+="길게 막힌 구간 없이 고르게 풀었어요.";
    else h+="길게 막힌 구간이 "+A.stalls.length+"번 있었고, 가장 길었던 건 "+fmt(Math.max(...A.stalls.map(s=>s.dur)))+"예요.";
    return h;
  }

  /* ---- 리포트 화면 ---- */
  let REP=null;
  function openReport(R){
    if (!R || !R.log){ $("repBody").innerHTML='<h2>코치 리포트</h2><p class="muted">아직 분석할 판이 없어요. 퍼즐을 한 판 끝까지 풀면 여기에서 풀이 과정을 볼 수 있어요.</p><div class="rep-btns"><button class="btn ink" data-p="close">닫기</button></div>'; $("report").hidden=false; return; }
    const A=analyze(R); const D=deepAnalyze(R,A); REP={R,A,D};
    const W=600,H=150, T=Math.max(R.sec,1), N=Math.max(A.empty,1);
    let pts=[[0,H]], cnt=0;
    A.moves.forEach(m=>{ if(m.a!=="wrong"){ pts.push([m.t/T*W,H-cnt/N*H]); cnt++; pts.push([m.t/T*W,H-cnt/N*H]); } });
    pts.push([W,H-cnt/N*H]);
    let svg='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none">';
    A.stalls.forEach(s=>{ svg+='<rect x="'+(s.from/T*W)+'" y="0" width="'+Math.max(2,s.dur/T*W)+'" height="'+H+'" fill="var(--hi)" opacity=".75"/>'; });
    svg+='<polyline points="'+pts.map(p=>p.map(v=>v.toFixed(1)).join(",")).join(" ")+'" fill="none" stroke="var(--ink)" stroke-width="2" vector-effect="non-scaling-stroke"/>';
    svg+='</svg>';
    let dots='';
    A.moves.forEach(m=>{ if(m.a==="wrong"||m.a==="hplace"||m.k==="guess"){
      const col = m.a==="wrong"?"var(--red)":m.a==="hplace"?"var(--pencil)":"#b8860b";
      dots+='<i style="position:absolute;left:calc('+(m.t/T*100)+'% - 5px);bottom:-5px;width:10px;height:10px;border-radius:50%;background:'+col+';border:2px solid var(--card)"></i>'; } });

    const order=["box","line","naked","adv","chain","guess"];
    const maxAvg=Math.max(1,...order.filter(k=>A.tech[k]).map(k=>A.tech[k].sum/A.tech[k].n));
    const techRows=order.filter(k=>A.tech[k]).map(k=>{ const t=A.tech[k], av=t.sum/t.n;
      return '<tr><td>'+TECHN[k]+'</td><td class="n">'+t.n+'수</td><td class="n">'+fmt(Math.round(av))+'</td><td class="b"><span style="width:'+(av/maxAvg*100)+'%;'+(k==="guess"?"background:#b8860b":"")+'"></span></td></tr>'; }).join("");

    const mom=A.stalls.map((s,k)=>{
      const did = s.m.a==="wrong" ? "결국 "+cellN(s.m.i)+"에 "+s.m.d+"(오답)" : s.m.a==="hplace" ? "힌트로 "+cellN(s.m.i)+"에 "+s.m.d : cellN(s.m.i)+"에 "+s.m.d+" ("+(TECHN[s.m.k]||"")+")";
      const av = s.list&&s.list.length ? "그때 둘 수 있던 수: "+s.list.slice(0,6).map(x=>cellN(x.i)+"="+x.d+"("+TN[x.t]+")").join(", ")+(s.list.length>6?" 외 "+(s.list.length-6)+"개":"") : s.avail ? "그때 바로 둘 수 있던 수: "+techName(s.avail)+(s.avail.step?" → "+cellN(s.avail.step.cell)+"의 "+s.avail.step.d:"") : "";
      return '<li data-m="'+k+'"><b>'+fmt(s.from)+' ~ '+fmt(s.to)+'</b> · '+fmt(s.dur)+' 멈춤 <span class="kt k-'+(s.kind==="놓침형"?"miss":s.kind==="고비형"?"gobi":"adv")+'">'+s.kind+' · 선택지 '+s.opts+'개</span><small>'+av+'</small><small>'+did+'</small></li>'; }).join("");

    const wr=A.wrongs.slice(0,6).map(w=>'<tr><td class="n">'+fmt(w.m.t)+'</td><td>'+cellN(w.m.i)+'에 '+w.m.d+'</td><td>'+(w.b?"같은 "+w.b.w+"("+cellN(w.b.cell)+")에 이미 있던 숫자":"후보였지만 오답 · 정답은 "+A.sol[w.m.i])+'</td></tr>').join("");
    const adv=prescriptions(R,A,D).map(a=>'<li><b>'+a[0]+'</b>'+a[1]+(a[2]?'<button class="btn" data-p="'+a[3]+'" data-x="'+a[4]+'">'+a[2]+'</button>':'')+'</li>').join("");
    const wsum = A.wrongs.length ? '<p class="cap">놓친 방향: 행 '+D.dir.행+' · 열 '+D.dir.열+' · 박스 '+D.dir.박스+(D.rushed?' · 직전 수 이후 4초 안에 넣은 성급한 실수 '+D.rushed+'번':'')+'</p>' : '';

    $("repBody").innerHTML=
      '<h2>코치 리포트</h2><div class="k">'+LVN[R.level]+' · '+fmt(R.sec)+' · 실수 '+R.mis+' · 힌트 '+R.hints+(A.nudges?' · 코치 귀띔 '+A.nudges:'')+' · '+R.grade+' 등급 '+R.score+'점</div>'+
      '<p class="lead">'+headline(A,R)+'</p>'+deepHtml(R,A,D)+
      '<h3>풀이 진행</h3><div class="chart">'+svg+dots+'</div><div class="ax"><span>0:00</span><span>채운 칸 '+cnt+'/'+A.empty+'</span><span>'+fmt(R.sec)+'</span></div>'+
      '<div class="lg"><span><i style="background:var(--hi);border-radius:2px"></i>길게 막힌 구간</span><span><i style="background:var(--red)"></i>실수</span><span><i style="background:#b8860b"></i>앱이 못 짚은 수</span><span><i style="background:var(--pencil)"></i>힌트로 둔 수</span></div>'+
      deepHtml2(R,A,D)+
      (mom?'<h3>막혔던 순간 <small style="font-weight:500;color:var(--soft);font-size:12px">· 누르면 그때의 판을 보여줘요</small></h3><div class="mo"><ol id="moList">'+mom+'</ol><div class="mini" id="mini"><div class="board" id="miniB"></div><p id="miniP"></p></div></div>':'')+
      (wr?'<h3>실수 분석</h3>'+wsum+'<table class="tt"><tbody>'+wr+'</tbody></table>':'')+
      '<h3>다음 판 처방</h3><ol class="adv rx">'+adv+'</ol>'+
      '<h3>풀이 다시 보기</h3><div class="rp"><div class="mini"><div class="board" id="rpB"></div></div><div><div class="ctl"><button class="btn ink" data-p="play" id="rpPlay">재생</button><button class="btn" data-p="prev" aria-label="이전 수">이전</button><button class="btn" data-p="next" aria-label="다음 수">다음</button></div><input type="range" id="rpR" min="0" value="0"><div class="now" id="rpNow"></div></div></div>'+
      '<div class="rep-btns"><button class="btn ink" data-p="new">새 퍼즐</button><button class="btn" data-p="drill">약점 드릴 · '+DM[weakMode(A)]+'</button><button class="btn" data-p="copy">기록 복사</button><button class="btn" data-p="close">닫기</button><span class="copied" id="copied"></span></div>'+
      '<textarea id="copyArea" hidden></textarea>';
    $("report").hidden=false;
    if (A.stalls.length){ miniCells=makeBoard($("miniB"),()=>{}); showMoment(0); }
    RP.frames=rpFrames(R); RP.k=0; RP.cells=makeBoard($("rpB"),()=>{}); stopRp();
    $("rpR").max=RP.frames.length-1; $("rpR").oninput=()=>{ stopRp(); rpShow(+$("rpR").value); }; rpShow(0);
  }
  let miniCells=null;
  const TN={box:"박스",line:"줄",naked:"하나 남은 칸"};
  function singleWhy(g,i,d,t){
    const has=(cells)=>cells.find(j=>g[j]===d);
    if (t==="naked"){
      return {area:PEERS[i], keys:[], text:cellN(i)+"에는 "+d+"만 남아요. 같은 행·열·박스에 1~9 중 "+d+"를 뺀 숫자가 다 있어요."};
    }
    let unit = t==="box" ? UNITS[18+BOX(i)] : [UNITS[ROW(i)],UNITS[9+COL(i)]].find(u=>u.cells.filter(j=>!g[j]).every(j=>j===i || PEERS[j].some(p=>g[p]===d)));
    if (!unit) unit=UNITS[ROW(i)];
    const keys=new Set();
    unit.cells.forEach(j=>{ if (g[j]||j===i) return;
      const lines = unit.t==="box" ? [UNITS[ROW(j)].cells,UNITS[9+COL(j)].cells] : [UNITS[18+BOX(j)].cells, unit.t==="row"?UNITS[9+COL(j)].cells:UNITS[ROW(j)].cells];
      for (const L of lines){ const b=has(L); if (b!=null){ keys.add(b); break; } }
    });
    const filled=unit.cells.filter(j=>g[j]).length;
    return {area:unit.cells, keys:[...keys], text:unitN(unit)+"의 빈칸 "+(9-filled)+"개 중 "+cellN(i)+"만 "+iga(d)+" 들어갈 수 있어요. 색칠한 "+d+"들이 나머지 칸을 막고 있어요."};
  }
  function showMoment(k){
    const s=REP.A.stalls[k]; if(!s) return;
    document.querySelectorAll("#moList li").forEach((li,j)=>li.classList.toggle("on",j===k));
    const cls={}, one=new Array(81).fill(0), bad=new Set();
    const giv=REP.A.puz, L=s.list||[], pick=L[s.pick||0];
    L.forEach(x=>one[x.i]=x.d);
    if (pick){
      const w=singleWhy(s.g,pick.i,pick.d,pick.t);
      w.area.forEach(i=>cls[i]="area"); w.keys.forEach(i=>cls[i]="key"); cls[pick.i]="tgt ring";
      $("miniP").innerHTML='<b>그때 둘 수 있던 수 '+L.length+'개</b> (연한 숫자) · 누를 때마다 다음 수<br>'+((s.pick||0)+1)+'/'+L.length+' · '+cellN(pick.i)+'='+pick.d+' ('+TN[pick.t]+') — '+w.text;
    } else if (s.avail && s.avail.step){
      const st=s.avail.step;
      (st.k==="hidden"?st.unit.cells:PEERS[st.cell]).forEach(i=>cls[i]="area");
      cls[st.cell]="tgt ring";
      $("miniP").textContent="노란 곳: "+(st.k==="hidden"?unitN(st.unit):cellN(st.cell)+"의 행·열·박스")+" · 테두리 칸에 "+st.d+" ("+techName(s.avail)+")";
    } else $("miniP").textContent="";
    drawBoard(miniCells,{g:s.g,given:giv,cls,one:pick?one.map((d,i)=>i===pick.i?0:d):null});
  }
  function reportText(){
    const {R,A}=REP;
    const lines=["[풀이 기록] "+LVN[R.level]+" · "+fmt(R.sec)+" · 실수 "+R.mis+" · 힌트 "+R.hints+" · "+R.grade+" "+R.score+"점"];
    lines.push("기법별: "+Object.keys(A.tech).map(k=>TECHN[k]+" "+A.tech[k].n+"수(평균 "+fmt(Math.round(A.tech[k].sum/A.tech[k].n))+")").join(", "));
    if (A.fillE) lines.push("후보 채우기 사용: "+fmt(A.fillE.t));
    A.stalls.forEach(s=>lines.push("막힘 "+fmt(s.from)+"~"+fmt(s.to)+": 그때 둘 수 있던 수 "+(s.list&&s.list.length?s.list.map(x=>cellN(x.i)+"="+x.d+"("+TN[x.t]+")").join(", "):(s.avail?techName(s.avail):"없음"))+" / 실제로 둔 수 "+cellN(s.m.i)+"="+s.m.d+(s.m.a==="wrong"?"(오답)":"")));
    A.wrongs.forEach(w=>lines.push("실수 "+fmt(w.m.t)+": "+cellN(w.m.i)+"에 "+w.m.d+" ("+(w.b?"같은 "+w.b.w+"에 이미 있음":"후보였지만 오답")+")"));
    lines.push("수 순서(시간 기법): "+A.moves.map(m=>fmt(m.t)+" "+(m.a==="wrong"?"X":m.a==="hplace"?"힌트":(TECHN[m.k]||""))).join(" / "));
    const D=REP.D;
    if (D){
      lines.push("발견 지연 평균 "+fmt(Math.round(D.avgDelay))+" · 숫자별: "+[1,2,3,4,5,6,7,8,9].map(d=>d+"="+(D.byDigit[d].n?Math.round(D.byDigit[d].av)+"초":"-")).join(" "));
      lines.push("영역별(박스1~9): "+D.byBox.map((x,b)=>(b+1)+"="+(x.n?Math.round(x.av)+"초":"-")).join(" "));
      lines.push("연쇄 활용률 "+Math.round(D.chainRate*100)+"% · 같은 숫자 이어두기 "+Math.round(D.same*100)+"% · 입력 칸 사이 평균 거리 "+D.jump.toFixed(1)+"칸");
      lines.push("구간별 한 수당: 초반 "+Math.round(D.phases[0].av)+"초, 중반 "+Math.round(D.phases[1].av)+"초, 후반 "+Math.round(D.phases[2].av)+"초");
      lines.push("퍼즐 성격: 외길 구간 "+D.forced+"번, 평균 선택지 "+D.optAvg.toFixed(1)+"개, 필요 기법 "+JSON.stringify(D.prof.cnt));
      A.stalls.forEach(s=>lines.push("막힘 유형 "+fmt(s.from)+": "+s.kind+"(선택지 "+s.opts+"개)"));
    }
    lines.push("이 기록을 보고 내 풀이 습관을 코치해 줘.");
    return lines.join("\n");
  }
  let REPFROM=null;
  function closeReport(){ stopRp(); $("report").hidden=true; if (REPFROM==="result" && P.over){ $("result").hidden=false; } REPFROM=null; }
  function weakMode(A){
    const nk=A.stalls.filter(s=>s.avail&&s.avail.k==="naked").length, ez=A.stalls.filter(s=>s.avail&&(s.avail.k==="box"||s.avail.k==="line")).length;
    const tb=A.tech.box, tl=A.tech.line;
    if (nk && nk>=ez) return "naked";
    if (ez) return tl&&tb&&tl.sum/tl.n>tb.sum/tb.n*1.5 ? "line" : "box";
    return "mix";
  }
  const RP={frames:[],k:0,cells:null,timer:null};
  function rpFrames(R){
    const puz=parseG(R.puz), cur=puz.slice(), fr=[{val:cur.slice(),e:null}];
    (R.log||[]).forEach(e=>{
      if (e.a==="place"||e.a==="hplace"||e.a==="aplace"||e.a==="wrong") cur[e.i]=e.d;
      else if (e.a==="erase") cur[e.i]=0; else return;
      fr.push({val:cur.slice(),e});
    });
    return fr;
  }
  function rpShow(k){
    const R=REP.R, f=RP.frames[k]; if(!f) return; RP.k=k; $("rpR").value=k;
    const sol=parseG(R.sol), puz=parseG(R.puz), cls={};
    if (f.e && f.e.i!=null) cls[f.e.i]="ring";
    drawBoard(RP.cells,{g:f.val,given:puz,cls,bad:f.val.map((v,i)=>v&&v!==sol[i])});
    const e=f.e;
    $("rpNow").innerHTML = !e ? "<b>0:00</b> · 시작 ("+(RP.frames.length-1)+"수)" :
      "<b>"+fmt(e.t)+"</b> · "+k+"/"+(RP.frames.length-1)+"수<br>"+
      (e.a==="place" ? cellN(e.i)+"에 "+e.d+" <span class='tag'>"+(TECHN[e.k]||"")+"</span>"
       : e.a==="hplace" ? cellN(e.i)+"에 "+e.d+" <span class='tag'>힌트</span>"
       : e.a==="aplace" ? cellN(e.i)+"에 "+e.d+" <span class='tag'>메모 자동 입력</span>"
       : e.a==="wrong" ? "<span style='color:var(--red)'>"+cellN(e.i)+"에 "+e.d+" (오답)</span>"
       : cellN(e.i)+" 지움");
  }
  function stopRp(){ clearInterval(RP.timer); RP.timer=null; const b=$("rpPlay"); if(b) b.textContent="재생"; }
  function playRp(){
    if (RP.timer) return stopRp();
    if (RP.k>=RP.frames.length-1) rpShow(0);
    $("rpPlay").textContent="멈춤";
    RP.timer=setInterval(()=>{ if(RP.k>=RP.frames.length-1) return stopRp(); rpShow(RP.k+1); },420);
  }
  $("report").addEventListener("click",e=>{
    if (e.target===$("report")) return closeReport();
    const li=e.target.closest("#moList li"); if (li){ const k=+li.dataset.m, s=REP.A.stalls[k]; if (li.classList.contains("on") && s.list && s.list.length) s.pick=((s.pick||0)+1)%s.list.length; return showMoment(k); }
    if (e.target.closest("#mini")){ const k=[...document.querySelectorAll("#moList li")].findIndex(x=>x.classList.contains("on")), s=REP.A.stalls[k]; if (s&&s.list&&s.list.length){ s.pick=((s.pick||0)+1)%s.list.length; return showMoment(k); } }
    const a=e.target.closest("[data-p]"); if(!a) return;
    const k=a.dataset.p;
    if (k==="close") closeReport();
    if (k==="new"){ REPFROM=null; closeReport(); tab("Play"); newGame(); }
    if (k==="play") playRp();
    if (k==="prev"){ stopRp(); rpShow(Math.max(0,RP.k-1)); }
    if (k==="next"){ stopRp(); rpShow(Math.min(RP.frames.length-1,RP.k+1)); }
    if (k==="drill"){ const m=a.dataset.x||weakMode(REP.A); REPFROM=null; closeReport(); openDrill(m); }
    if (k==="lesson"){ closeReport(); tab("Learn"); open(+a.dataset.x||0); }
    if (k==="copy"){
      const t=reportText(), done=()=>{ $("copied").textContent="복사했어요."; };
      const ta=$("copyArea"); ta.hidden=false; ta.value=t; ta.select();
      let ok=false; try{ ok=document.execCommand("copy"); }catch(_){}
      if (ok){ ta.hidden=true; done(); }
      else { try{ navigator.clipboard.writeText(t).then(()=>{ ta.hidden=true; done(); },()=>{ $("copied").textContent="자동 복사가 막혔어요. 아래 글을 선택해서 복사하세요."; }); }
             catch(_){ $("copied").textContent="자동 복사가 막혔어요. 아래 글을 선택해서 복사하세요."; } }
    }
  });


