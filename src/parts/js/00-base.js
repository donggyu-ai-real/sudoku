{
  "use strict";
  const {ROW,COL,BOX,UNITS,PEERS,digitsOf,basicCands} = SV;
  const $ = id => document.getElementById(id);
  const LVN = {1:"쉬움",2:"보통",3:"어려움",4:"고급",5:"전문가"};
  const NEED = {
    1:"숫자 38개. <b>크로스해칭</b>과 <b>행·열 찾기</b>만으로 끝까지 풀려요.",
    2:"숫자 34개. <b>하나만 남은 칸</b>이 1~3번 필요해요. 새 기법에 익숙해지는 단계예요.",
    3:"숫자 30개. 단서가 적어서 <b>하나만 남은 칸</b>과 <b>행·열 찾기</b>를 자주 섞어 써야 해요.",
    4:"숫자 26개. <b>포인팅</b>이나 <b>네이키드 페어</b>가 필요해요. 막히면 후보를 적어 보세요.",
    5:"<b>X-Wing</b>이 꼭 필요한 퍼즐이에요."
  };
  const TECHSUB = {1:"크로스해칭",2:"하나만 남은 칸 입문",3:"하나만 남은 칸",4:"포인팅 · 페어",5:"X-Wing"};
  // 단계별 생성 조건: 판정 등급(r), 남길 숫자(c), '하나만 남은 칸' 최대 횟수(maxN)
  const LVCFG = {1:{r:1,c:38},2:{r:2,c:34,maxN:3},3:{r:2,c:30},4:{r:3,c:26}};
  // 사람 기준 체감 난이도: 박스 크로스해칭부터 보는 사람이 얼마나 돌아가야 하나
  function hEffort(puz){
    const g=puz.slice(); let cost=0, hard=0;
    for (let it=0; it<81; it++){
      if (g.every(v=>v)) break;
      const c=basicCands(g), box=[], line=[], nak=[];
      for (const u of UNITS) for (let d=1;d<=9;d++){
        if (u.cells.some(i=>g[i]===d)) continue;
        const cs=u.cells.filter(i=>!g[i]&&(c[i]&(1<<d)));
        if (cs.length===1) (u.t==="box"?box:line).push([cs[0],d]);
      }
      for (let i=0;i<81;i++) if(!g[i]&&SV.pc(c[i])===1) nak.push([i,digitsOf(c[i])[0]]);
      const uniq=new Set([...box,...line,...nak].map(x=>x[0]*10+x[1])).size;
      let mv;
      if (box.length){ cost+=1; mv=box[0]; }
      else if (line.length){ cost+=3; hard++; mv=line[0]; }
      else if (nak.length){ cost+=4; hard++; mv=nak[0]; }
      else return {cost:cost+40, hard:hard+5};
      if (uniq<=2) cost+=1.5;
      g[mv[0]]=mv[1];
    }
    return {cost, hard};
  }
  const EFF={2:{lo:59,hi:66,med:63},3:{lo:67,hi:74,med:70.5}};
  let effCache={k:"",v:null};
  function effNow(){ const k=P.puz?P.puz.join(""):""; if(effCache.k!==k) effCache={k,v:P.puz?hEffort(P.puz):null}; return effCache.v; }
  function parNow(){
    const e=EFF[P.level], v=effNow();
    if (!e||!v) return PAR[P.level];
    return Math.round(PAR[P.level]*Math.max(.9,Math.min(1.15,v.cost/e.med)));
  }
  function effLabel(){
    const e=EFF[P.level], v=effNow(); if(!e||!v) return "";
    const t = v.cost<e.lo ? "무난한 편" : v.cost>e.hi ? "빡빡한 편" : "평균";
    return " · 이번 판 체감 난이도 <b>"+t+"</b>"+(parNow()!==PAR[P.level]?" (기준 시간 "+fmt(parNow())+")":"");
  }
  function genLevel(L){
    if (L===5){ const p=transform(XWING_BANK[(Math.random()*XWING_BANK.length)|0]); return {puz:p,sol:solveLogic(p)}; }
    const cf=LVCFG[L], band=EFF[L]; let best=null, near=null, nd=1e9, got=0;
    for (let t=0;t<900;t++){
      const r=SV.makeRaw(cf.c), d=SV.rateDetail(r.puz);
      if (d.lv===cf.r && (!cf.maxN || d.cnt.naked<=cf.maxN)){
        if (!band) return r;
        const e=hEffort(r.puz).cost; got++;
        if (e>=band.lo && e<=band.hi) return r;
        if (Math.abs(e-band.med)<nd){ nd=Math.abs(e-band.med); near=r; }
        if (got>=12) return near;
        continue;
      }
      if (d.lv && d.lv<=cf.r && (!best || d.lv>best.lv)) best=Object.assign({lv:d.lv},r);
    }
    return near||best;
  }

  /* ---------- 저장 ---------- */
  // 새 시작: 이전 기록을 한 번만 지움 (설정은 남김)
  try{
    if (!localStorage.getItem("sdk2-fresh31")){
      Object.keys(localStorage).filter(k=>k.indexOf("sdk2-")===0 && k!=="sdk2-opts").forEach(k=>localStorage.removeItem(k));
      try{ const o=JSON.parse(localStorage.getItem("sdk2-opts")||"{}"); o.skin="murim"; localStorage.setItem("sdk2-opts",JSON.stringify(o)); }catch(e){}
      localStorage.setItem("sdk2-fresh31","1");
    }
  }catch(e){}
  const ST = {
    get(k,d){ try{ const v=localStorage.getItem("sdk2-"+k); return v?JSON.parse(v):d; }catch(e){ return d; } },
    set(k,v){ try{ localStorage.setItem("sdk2-"+k,JSON.stringify(v)); }catch(e){} try{ window.__sdkChanged && window.__sdkChanged(k); }catch(e){} },
    del(k){ try{ localStorage.removeItem("sdk2-"+k); }catch(e){} }
  };
  const opts = Object.assign({pos:false, err:true, peer:true, coach:true, dfirst:false, autoone:true, one:true, office:false, sound:true, casual:false, skin:"note"}, ST.get("opts",{}));
  let rec = ST.get("rec",{});
  (function migrate(){
    if (rec.lv5) return;
    const sh = l => l>=2 ? l+1 : l;
    if (Object.keys(rec).length){
      for (const k of [4,3,2]) if (rec[k]){ rec[k+1]=rec[k]; delete rec[k]; }
      (rec.hist||[]).forEach(h=>h.l=sh(h.l));
    }
    rec.lv5=1; ST.set("rec",rec);
    const lr=ST.get("lastReport",null); if (lr){ lr.level=sh(lr.level); ST.set("lastReport",lr); }
    const g=ST.get("game",null); if (g && !g.lv5){ g.level=sh(g.level); g.lv5=1; ST.set("game",g); }
  })();
  let learned = ST.get("learned",[]);

  /* ---------- 한국어 ---------- */
  const hasB = d => [0,1,3,6,7,8].indexOf(d)>=0;
  const iga = d => d+(hasB(d)?"이":"가");
  const eul = d => d+(hasB(d)?"을":"를");
  const eun = d => d+(hasB(d)?"은":"는");
  const BOXN = ["왼쪽 위","가운데 위","오른쪽 위","왼쪽 가운데","정가운데","오른쪽 가운데","왼쪽 아래","가운데 아래","오른쪽 아래"];
  const cellN = i => (ROW(i)+1)+"행 "+(COL(i)+1)+"열";
  const unitN = u => u.t==="row" ? (u.n+1)+"행" : u.t==="col" ? (u.n+1)+"열" : BOXN[u.n]+" 박스";
  const fmt = s => String((s/60)|0).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
  const parse = s => s.split("").map(Number);
  function shuffle(a){ for(let i=a.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]];} return a; }
  function blocker(g,i,d){
    for (const p of PEERS[i]) if (g[p]===d) return {cell:p, w: ROW(p)===ROW(i)?"행":COL(p)===COL(i)?"열":"박스"};
    return null;
  }

  /* ---------- 보드 ---------- */
  function makeBoard(el,onClick){
    const cells=[];
    for (let i=0;i<81;i++){ const c=document.createElement("div"); c.addEventListener("click",()=>onClick(i)); el.appendChild(c); cells.push(c); }
    return cells;
  }
  function drawBoard(cells,o){
    for (let i=0;i<81;i++){
      const c=cells[i], v=o.g[i];
      let k="cell r"+ROW(i)+" c"+COL(i);
      if (v && o.given && !o.given[i]) k+=" usr";
      if (v && o.bad && o.bad[i]) k+=" bad";
      if (o.cls && o.cls[i]) k+=" "+o.cls[i];
      if (o.pop===i) k+=" pop";
      if (o.fx && o.fx.has(i)){ k+=" sweep"; c.style.setProperty("--d",o.fx.get(i)+"ms"); }
      c.className=k;
      if (v){ const f=c.firstChild; if (!f || f.className!=="v" || c.textContent!==String(v)) c.innerHTML='<span class="v">'+v+'</span>'; continue; }
      if (o.one && o.one[i]){ const h='<span class="one">'+o.one[i]+'</span>'; if (c.innerHTML!==h) c.innerHTML=h; continue; }
      let m=o.notes?o.notes[i]:0;
      if (m instanceof Set){ let t=0; m.forEach(d=>t|=1<<d); m=t; }
      if (!m){ c.textContent=""; continue; }
      let h='<div class="nt">';
      for (let d=1;d<=9;d++){
        if (!(m&(1<<d))){ h+="<span></span>"; continue; }
        const sc = o.strike&&o.strike[i]&&o.strike[i].has(d) ? "k" : o.focus&&o.focus.has(d) ? "f" : "";
        h+='<span class="'+sc+'">'+d+"</span>";
      }
      c.innerHTML=h+"</div>";
    }
  }

