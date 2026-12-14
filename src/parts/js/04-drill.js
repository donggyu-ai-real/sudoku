  /* ================= 드릴 ================= */
  const DM={mix:"섞기",box:"박스 찾기",line:"줄 찾기",naked:"칸 숫자"};
  const D={mode:"mix",q:null,on:false,end:0,score:0,combo:0,maxCombo:0,wrong:0,qStart:0,times:[],lock:false,raf:0};
  const dCells=makeBoard($("dBoard"),dClick);
  for (let d=1; d<=9; d++){ const b=document.createElement("button"); b.innerHTML="<b>"+d+"</b><small></small>"; b.onclick=()=>dDigit(d); $("dKeys").appendChild(b); }
  const ri=n=>(Math.random()*n)|0;
  function genQ(type){
    if (type==="mix") type=["box","box","line","naked"][ri(4)];
    for (let t=0;t<60;t++){
      const r=SV.makeRaw(30+ri(8)), g=r.puz.slice(); let c=basicCands(g);
      const adv=ri(28);
      for (let k=0;k<adv;k++){ const s=SV.hiddenSingle(g,c,["box","row","col"])||SV.nakedSingle(g,c); if(!s) break; SV.applyStep(g,c,s); }
      c=basicCands(g);
      const pool=[];
      if (type==="box"||type==="line"){
        for (const u of UNITS){
          if ((type==="box")!==(u.t==="box")) continue;
          for (let d=1;d<=9;d++){
            if (u.cells.some(i=>g[i]===d)) continue;
            const cs=u.cells.filter(i=>!g[i]&&(c[i]&(1<<d)));
            const empties=u.cells.filter(i=>!g[i]).length;
            if (cs.length===1 && SV.pc(c[cs[0]])>=2 && empties>=3){
              if (type==="line" && UNITS[18+BOX(cs[0])].cells.filter(i=>!g[i]&&(c[i]&(1<<d))).length<2) continue;
              pool.push({type,g,unit:u,cell:cs[0],d});
            }
          }
        }
      } else {
        for (let i=0;i<81;i++){
          if (g[i]||SV.pc(c[i])!==1) continue;
          const d=digitsOf(c[i])[0];
          const hid=[ROW(i),9+COL(i),18+BOX(i)].some(k=>UNITS[k].cells.filter(j=>!g[j]&&(c[j]&(1<<d))).length===1);
          if (!hid) pool.push({type,g,cell:i,d});
        }
        if (!pool.length) for (let i=0;i<81;i++) if(!g[i]&&SV.pc(c[i])===1) pool.push({type,g,cell:i,d:digitsOf(c[i])[0]});
      }
      if (pool.length) return pool[ri(pool.length)];
    }
    return null;
  }
  function dShow(){
    const q=D.q, cls={};
    if (!q){ drawBoard(dCells,{g:new Array(81).fill(0)}); return; }
    if (q.unit) q.unit.cells.forEach(i=>cls[i]="area"); else cls[q.cell]="ring";
    if (q.done) cls[q.cell]=(q.unit?"":"ring ")+"good";
    const g=q.g.slice(); if(q.done) g[q.cell]=q.d;
    drawBoard(dCells,{g,given:q.g,cls,bad:null});
    $("dKeys").hidden = q.type!=="naked";
    $("dQ").innerHTML = q.type==="naked" ? "테두리 칸에 들어갈 숫자는?"
      : "노란 "+(q.unit.t==="box"?"박스":q.unit.t==="row"?"행":"열")+"에서 <span class='big'>"+q.d+"</span>의 자리는?";
  }
  function dNext(){ D.q=genQ(D.mode); D.qStart=performance.now(); D.lock=false; dShow(); }
  function dStart(){
    hideDVeil(); Object.assign(D,{on:true,score:0,combo:0,maxCombo:0,wrong:0,times:[],end:performance.now()+60000});
    dStats(); dNext(); cancelAnimationFrame(D.raf); dLoop();
  }
  function dLoop(){
    const left=Math.max(0,D.end-performance.now());
    $("dClock").classList.toggle("tst",!!D.test); $("dClock").textContent=D.test?"시험 "+Math.min(10,D.test.n+1)+" / 10":(left/1000).toFixed(1); $("dClock").classList.toggle("low",!D.test&&left<10000);
    if (!D.on) return;
    if (left<=0) return dFinish();
    if ($("vDrill").hidden){ D.on=false; dIdle("드릴이 멈췄어요. 다시 시작해 주세요."); return; }
    D.raf=requestAnimationFrame(dLoop);
  }
  function dStats(){
    $("dScore").textContent=D.score; $("dCombo").textContent=D.combo;
    $("dAvg").textContent=D.times.length?(D.times.reduce((a,b)=>a+b,0)/D.times.length/1000).toFixed(1)+"초":"–";
  }
  function dRight(){
    SFX.write();
    D.lock=true; D.q.done=true; D.score++; D.combo++; D.maxCombo=Math.max(D.maxCombo,D.combo);
    D.times.push(performance.now()-D.qStart); dStats(); dShow();
    if (D.test){ D.test.n++; D.test.ok++; D.test.times.push((performance.now()-D.qStart)/1000); if (D.test.n>=10){ D.on=false; cancelAnimationFrame(D.raf); return setTimeout(()=>testDone(D.test.k,D.test.ok,10,D.test.times),300); } }
    setTimeout(()=>{ if(D.on) dNext(); },260);
  }
  function dWrong(i,d){
    SFX.wrong();
    if (D.test){ D.lock=true; D.test.n++; D.test.times.push((performance.now()-D.qStart)/1000); if (D.test.n>=10){ D.on=false; cancelAnimationFrame(D.raf); setTimeout(()=>testDone(D.test.k,D.test.ok,10,D.test.times),400); } else setTimeout(()=>{ if(D.on) dNext(); },500); }
    D.wrong++; D.combo=0; if(!D.test) D.end-=2000; dStats();
    const q=D.q;
    if (i!=null){ const b=blocker(q.g,i,q.d); const c=dCells[b?b.cell:i]; c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); }
    else if (d){ const b=blocker(q.g,q.cell,d); if(b){ const c=dCells[b.cell]; c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); } }
  }
  function dClick(i){
    if (!D.on||D.lock||!D.q||D.q.type==="naked") return;
    if (i===D.q.cell) dRight(); else if (D.q.unit.cells.indexOf(i)>=0 && !D.q.g[i]) dWrong(i);
  }
  function dDigit(d){
    if (!D.on||D.lock||!D.q||D.q.type!=="naked") return;
    if (d===D.q.d) dRight(); else dWrong(null,d);
  }
  function dFinish(){
    D.on=false; cancelAnimationFrame(D.raf);
    const dr=rec.drill||{}; const r=dr[D.mode]||{best:0,plays:0,hist:[]};
    const avg=D.times.length?D.times.reduce((a,b)=>a+b,0)/D.times.length/1000:0;
    const isBest=D.score>r.best; r.plays++; if(isBest) r.best=D.score;
    r.hist=[{s:D.score,a:+avg.toFixed(1),w:D.wrong,c:D.maxCombo}].concat(r.hist||[]).slice(0,30);
    dr[D.mode]=r; rec.drill=dr; ST.set("rec",rec);
    const prev=r.hist[1];
    const cmp = prev ? (D.score>prev.s?"지난번보다 "+(D.score-prev.s)+"개 많아요.":D.score<prev.s?"지난번("+prev.s+"개)보다 적어요.":"지난번과 같아요.") : "첫 기록이에요.";
    $("dVeil").innerHTML='<div><h2>'+(isBest&&r.plays>1?"최고 기록 갱신":"끝!")+'</h2><p>'+DM[D.mode]+' · '+cmp+'</p>'+
      '<div class="stats"><div><b>'+D.score+'</b><span>정답</span></div><div><b>'+(avg?avg.toFixed(1)+"초":"–")+'</b><span>한 문제 평균</span></div><div><b>'+D.maxCombo+'</b><span>최대 콤보</span></div></div>'+
      '<p style="font-size:13.5px">'+dTip(avg)+'</p><div class="vbtns"><button class="btn ink" data-d="start">다시 하기 <small style="opacity:.6">Enter</small></button></div></div>';
    $("dVeil").classList.add("show"); renderDBest(); $("dKeys").hidden=true; $("dQ").textContent="";
    SFX.win(); missionEvent({type:"drill",score:D.score}); checkAch();
    try{ if (isMR() && MR.trainDay!==todayStr()){ MR.trainDay=todayStr(); MR.ng+=2; mrSave(); } }catch(e){}
  }
  function dTip(avg){
    if (!D.score) return "괜찮아요. 처음엔 숫자 하나가 지나가는 행과 열을 손가락으로 따라가듯 천천히 보세요.";
    if (D.wrong>=3) return "틀린 게 "+D.wrong+"번이에요. 속도보다 확인이 먼저예요. 누르기 전에 그 칸의 행·열을 한 번만 더 보세요.";
    if (avg>6) return "한 문제에 평균 "+avg.toFixed(1)+"초예요. 박스 하나에 영향을 주는 건 옆 박스 2개와 위아래 박스 2개뿐이에요. 그 네 곳만 보세요.";
    if (avg>3.5) return "좋은 속도예요. 평균 3초 안쪽이 되면 쉬움 퍼즐이 5분대로 들어와요.";
    return "아주 빨라요. 이 속도면 실전에서는 '어디를 볼지' 고르는 순서가 시간을 가를 거예요.";
  }
  function dIdle(msg){
    $("dVeil").innerHTML='<div><h2>60초 스피드 드릴</h2><p>'+(msg||DM[D.mode]+' 모드 · 준비되면 시작하세요')+'</p><div class="vbtns"><button class="btn ink" data-d="start">시작 <small style="opacity:.6">Enter</small></button></div></div>';
    $("dVeil").classList.add("show"); $("dClock").textContent="60.0"; $("dClock").classList.remove("low"); $("dKeys").hidden=true; $("dQ").textContent="";
  }
  function hideDVeil(){ $("dVeil").classList.remove("show"); }
  function renderDBest(){
    const dr=rec.drill||{};
    $("dBest").innerHTML='<div class="dbest">'+Object.keys(DM).map(k=>{ const r=dr[k]; const last=r&&r.hist&&r.hist[0];
      return '<span>'+DM[k]+'</span><b>'+(r?r.best+"개":"–")+'</b><small>'+(last?"최근 "+last.s+"개 · "+last.a+"초":"")+'</small>'; }).join("")+'</div>';
  }
  $("dVeil").addEventListener("click",e=>{ if(e.target.closest("[data-d=start]")) dStart(); });
  document.querySelectorAll("#dMode button").forEach(b=>b.onclick=()=>{
    D.mode=b.dataset.m; document.querySelectorAll("#dMode button").forEach(x=>x.classList.toggle("on",x===b));
    D.on=false; cancelAnimationFrame(D.raf); D.q=null; dShow(); dIdle();
  });
  function openDrill(mode){
    tab("Drill");
    if (mode){ const b=document.querySelector('#dMode button[data-m="'+mode+'"]'); if(b) b.click(); }
  }

