/* 코치 분석 (v41 02-coach · 03-coach-deep 이식, 화면과 분리한 순수 계산).
   기록(R) 모양은 v41 lastReport 와 같다: {level,sec,mis,rev,hints,puz,sol(문자열),log,used,score,grade}
   log 사건: place(직접 둔 맞는 수, g=두기 전 맞는 숫자만 남긴 판, k=기법) · wrong(오답) · hplace(힌트) · aplace(자동 입력)
             erase · note · hint · fill · check · undo · peek
   비무 기록(v53 형식)은 fromDuel 로 같은 모양으로 바꾼다. */
var COACH=(function(){
  "use strict";
  const {ROW,COL,BOX,UNITS,PEERS,digitsOf,basicCands}=SV;
  const TECHN={box:"크로스해칭",line:"행·열 찾기",naked:"하나만 남은 칸",adv:"후보 정리 후 확정",chain:"가정 후 모순 확인",guess:"앱이 못 짚은 수",hint:"힌트",auto:"메모 자동 입력"};
  const ADVN={pointing:"포인팅",claim:"클레이밍",pair:"네이키드 페어",triple:"네이키드 트리플",hpair:"히든 페어·트리플",xwing:"X-Wing"};
  const TN={box:"박스",line:"줄",naked:"하나 남은 칸"};
  const BOXN=["왼쪽 위","가운데 위","오른쪽 위","왼쪽 가운데","정가운데","오른쪽 가운데","왼쪽 아래","가운데 아래","오른쪽 아래"];
  const DM={mix:"섞기",box:"박스 찾기",line:"줄 찾기",naked:"칸 숫자"};
  const LVN={1:"쉬움",2:"보통",3:"어려움",4:"고급",5:"전문가"};
  const hasB=d=>[0,1,3,6,7,8].indexOf(d)>=0;
  const iga=d=>d+(hasB(d)?"이":"가"), eul=d=>d+(hasB(d)?"을":"를"), eun=d=>d+(hasB(d)?"은":"는");
  const cellN=i=>(ROW(i)+1)+"행 "+(COL(i)+1)+"열";
  const unitN=u=>u.t==="row"?(u.n+1)+"행":u.t==="col"?(u.n+1)+"열":BOXN[u.n]+" 박스";
  const fmt=s=>{ s=Math.max(0,Math.round(s)); return String((s/60)|0).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); };
  const secTxt=t=>{ t=Math.round(t); return t<60?t+"초":Math.floor(t/60)+"분"+(t%60?" "+(t%60)+"초":""); };
  const parseG=s=>typeof s==="string"?s.split("").map(Number):s.slice();
  function josa(w,withB,noB,isRo){
    const ch=String(w).trim().slice(-1), code=ch.charCodeAt(0); let b;
    if (code>=0xAC00&&code<=0xD7A3){ const jong=(code-0xAC00)%28; b=jong!==0&&!(isRo&&jong===8); }
    else if (/[0-9]/.test(ch)) b=hasB(+ch)&&!(isRo&&[1,7,8].indexOf(+ch)>=0); else b=/[LMNRlmnr]$/.test(ch);
    return w+(b?withB:noB);
  }
  // 서술격 조사: 받침 있으면 '이다', 없으면 '다'. 끝의 괄호 설명은 건너뛰고 본다 ("연쇄 활용(45%)" → 활용이다)
  function cop(w){ const base=String(w).replace(/\s*\([^()]*\)\s*$/,""); return w+(josa(base,"이","")===base+"이"?"이다":"다"); }
  function blocker(g,i,d){ for (const p of PEERS[i]) if (g[p]===d) return {cell:p,w:ROW(p)===ROW(i)?"행":COL(p)===COL(i)?"열":"박스"}; return null; }

  /* ---- 수 분류 ---- */
  const bitsIn=(c,cells)=>cells.reduce((m,j)=>m|c[j],0);
  function xClaiming(g,c){
    for (let n=0;n<18;n++){ const u=UNITS[n];
      for (let d=1;d<=9;d++){ const b=1<<d;
        if (u.cells.some(i=>g[i]===d)) continue;
        const cs=u.cells.filter(i=>!g[i]&&(c[i]&b)); if (cs.length<2||!cs.every(i=>BOX(i)===BOX(cs[0]))) continue;
        const el=UNITS[18+BOX(cs[0])].cells.filter(i=>!g[i]&&(c[i]&b)&&cs.indexOf(i)<0);
        if (el.length) return {k:"claim",elims:el.map(i=>[i,d])};
      } }
    return null;
  }
  function xSubset(g,c){
    for (const u of UNITS){
      const em=u.cells.filter(i=>!g[i]);
      for (const size of [2,3]){
        if (em.length<=size) continue;
        const pick=(arr,k,st,acc,f)=>{ if (acc.length===k) return f(acc); for (let a=st;a<arr.length;a++){ const r=pick(arr,k,a+1,acc.concat(arr[a]),f); if (r) return r; } return null; };
        const nk=pick(em.filter(i=>SV.pc(c[i])<=size),size,0,[],cs=>{
          const m=bitsIn(c,cs); if (SV.pc(m)!==size) return null;
          const el=[]; em.forEach(i=>{ if (cs.indexOf(i)<0) digitsOf(c[i]&m).forEach(x=>el.push([i,x])); });
          return el.length?{k:size===2?"pair":"triple",elims:el}:null; });
        if (nk) return nk;
        const ds=[]; for (let d=1;d<=9;d++){ if (u.cells.some(i=>g[i]===d)) continue; const n=em.filter(i=>c[i]&(1<<d)).length; if (n>=2&&n<=size) ds.push(d); }
        const hd=pick(ds,size,0,[],dd=>{
          const m=dd.reduce((a,d)=>a|(1<<d),0), cs=em.filter(i=>c[i]&m); if (cs.length!==size) return null;
          const el=[]; cs.forEach(i=>digitsOf(c[i]&~m).forEach(x=>el.push([i,x])));
          return el.length?{k:"hpair",elims:el}:null; });
        if (hd) return hd;
      }
    }
    return null;
  }
  function breaks(g0,c0,i,x){
    const g=g0.slice(), c=c0.slice(), put=(j,v)=>{ g[j]=v; c[j]=0; PEERS[j].forEach(p=>c[p]&=~(1<<v)); };
    put(i,x);
    for (let n=0;n<81;n++){
      let moved=false;
      for (let j=0;j<81;j++) if (!g[j]){ if (!c[j]) return true; if (SV.pc(c[j])===1){ put(j,digitsOf(c[j])[0]); moved=true; } }
      for (const u of UNITS) for (let d=1;d<=9;d++){
        if (u.cells.some(j=>g[j]===d)) continue;
        const cs=u.cells.filter(j=>!g[j]&&(c[j]&(1<<d)));
        if (!cs.length) return true;
        if (cs.length===1){ put(cs[0],d); moved=true; }
      }
      for (const u of UNITS){ const seen={}; for (const j of u.cells) if (g[j]){ if (seen[g[j]]) return true; seen[g[j]]=1; } }
      if (!moved) return false;
    }
    return false;
  }
  function classify(g,i,d){
    const c=basicCands(g), bit=1<<d;
    if (!(c[i]&bit)) return {k:"guess"};
    const onlyHere=u=>u.cells.filter(j=>!g[j]&&(c[j]&bit)).length===1;
    if (onlyHere(UNITS[18+BOX(i)])) return {k:"box"};
    if (onlyHere(UNITS[ROW(i)])||onlyHere(UNITS[9+COL(i)])) return {k:"line"};
    if (SV.pc(c[i])===1) return {k:"naked"};
    const used=[];
    for (let n=0;n<60;n++){
      const s=SV.pointing(g,c)||xClaiming(g,c)||xSubset(g,c)||SV.xwing(g,c); if (!s) break;
      if (used.indexOf(s.k)<0) used.push(s.k);
      s.elims.forEach(([j,x])=>c[j]&=~(1<<x));
      if (!(c[i]&bit)) return {k:"guess"};
      if (SV.pc(c[i])===1||[UNITS[18+BOX(i)],UNITS[ROW(i)],UNITS[9+COL(i)]].some(onlyHere)) return {k:"adv",via:used.slice()};
    }
    if (digitsOf(c[i]).filter(x=>x!==d).every(x=>breaks(g,c,i,x))) return {k:"chain"};
    return {k:"guess"};
  }
  function firstMove(g){
    const c=basicCands(g), chain=[]; let s;
    for (let n=0;n<30;n++){ s=SV.nextStep(g,c); if (!s) return null; chain.push(s); if (s.k==="hidden"||s.k==="naked") break; SV.applyStep(g,c,s); }
    if (!s||(s.k!=="hidden"&&s.k!=="naked")) return null;
    const k=s.k==="naked"?"naked":s.unit.t==="box"?"box":"line";
    return {k:chain.length>1?"adv":k,base:k,step:s,chain,via:chain.filter(x=>x.elims).map(x=>x.k)};
  }
  function techName(m){ return m.k==="adv"?(m.via.map(v=>ADVN[v]).filter((v,j,a)=>a.indexOf(v)===j).join("·")||"고급 기법")+" 후 확정":TECHN[m.k]; }
  function stepText(s){
    if (s.k==="hidden"&&s.unit.t==="box") return {t:"크로스해칭",x:unitN(s.unit)+"에서 "+iga(s.d)+" 들어갈 수 있는 칸은 "+cellN(s.cell)+" 하나뿐이다."};
    if (s.k==="hidden") return {t:"행·열 찾기",x:unitN(s.unit)+"에서 "+iga(s.d)+" 들어갈 수 있는 칸은 "+cellN(s.cell)+" 하나뿐이다."};
    if (s.k==="naked") return {t:"하나만 남은 칸",x:cellN(s.cell)+"의 행·열·박스에 "+s.d+" 말고 모든 숫자가 있다."};
    const cs=[...new Set(s.elims.map(e=>e[0]))].map(cellN).join(", ");
    if (s.k==="pointing") return {t:"포인팅",x:unitN(s.box)+"에서 "+s.d+"의 후보가 모두 "+unitN(s.line)+"에 있다. 그래서 "+cs+"에서 후보 "+eul(s.d)+" 지울 수 있다."};
    if (s.k==="pair") return {t:"네이키드 페어",x:cellN(s.cells[0])+"과 "+cellN(s.cells[1])+"은 후보가 "+s.ds.join(", ")+"뿐이다. 두 숫자를 이 두 칸이 나눠 가지니 "+cs+"에서 지울 수 있다."};
    const b=s.base==="row"?"행":"열", o=s.base==="row"?"열":"행";
    return {t:"X-Wing",x:(s.lines[0]+1)+b+"과 "+(s.lines[1]+1)+b+"에서 "+s.d+"의 자리가 각각 두 칸뿐이고 같은 두 "+o+"에 있다. 그래서 "+cs+"에서 후보 "+eul(s.d)+" 지울 수 있다."};
  }
  function findContra(g){
    for (const u of UNITS){ const seen={}; for (const i of u.cells) if (g[i]){ if (seen[g[i]]!=null) return {k:"dup",u,d:g[i],cells:[seen[g[i]],i]}; seen[g[i]]=i; } }
    const c=basicCands(g);
    for (let i=0;i<81;i++) if (!g[i]&&!c[i]) return {k:"empty",i};
    for (const u of UNITS) for (let d=1;d<=9;d++){ if (u.cells.some(i=>g[i]===d)) continue; if (!u.cells.some(i=>!g[i]&&(c[i]&(1<<d)))) return {k:"nowhere",u,d}; }
    return null;
  }
  function oneMap(g){
    const m=new Array(81).fill(0);
    for (const u of UNITS){ const em=u.cells.filter(i=>!g[i]); if (em.length!==1) continue;
      const miss=[1,2,3,4,5,6,7,8,9].filter(d=>!u.cells.some(i=>g[i]===d)); if (miss.length===1) m[em[0]]=miss[0]; }
    return m;
  }

  /* ---- 리포트 분석 ---- */
  function singlesMap(g){
    const c=basicCands(g), m=new Map();
    for (const u of UNITS) for (let d=1;d<=9;d++){
      if (u.cells.some(i=>g[i]===d)) continue;
      const cs=u.cells.filter(i=>!g[i]&&(c[i]&(1<<d)));
      if (cs.length===1){ const key=cs[0]*10+d, t=u.t==="box"?"box":"line"; if (!m.has(key)||t==="box") m.set(key,t); }
    }
    for (let i=0;i<81;i++) if (!g[i]&&SV.pc(c[i])===1){ const d=digitsOf(c[i])[0], key=i*10+d; if (!m.has(key)) m.set(key,"naked"); }
    return m;
  }
  function analyze(R){
    const log=R.log||[], puz=parseG(R.puz), sol=parseG(R.sol);
    const moves=[]; let prev=0;
    log.forEach(e=>{
      if (e.a==="place"||e.a==="hplace"||e.a==="aplace"||e.a==="wrong"){
        const m=Object.assign({dt:Math.max(0,e.t-prev)},e);
        if (m.a==="place"&&m.g&&(m.k==="guess"||m.k==="adv")){ const r=classify(parseG(m.g),m.i,m.d); m.k=r.k; m.via=r.via; }
        moves.push(m); prev=e.t; }
      else if (e.a==="hint"||e.a==="fill") prev=e.t;
    });
    const places=moves.filter(m=>m.a==="place");
    const dts=places.map(m=>m.dt).sort((a,b)=>a-b), med=dts.length?dts[(dts.length/2)|0]:0;
    const thr=Math.max(R.level>=4?50:35,med*3);
    const stalls=moves.filter(m=>m.dt>=thr&&m.g).map(m=>{ const g=parseG(m.g); return {from:m.t-m.dt,to:m.t,dur:m.dt,m,avail:firstMove(g.slice()),g}; })
      .sort((a,b)=>b.dur-a.dur).slice(0,4).sort((a,b)=>a.from-b.from);
    const tech={};
    places.forEach(m=>{ const k=m.k||"box"; (tech[k]=tech[k]||{n:0,sum:0}); tech[k].n++; tech[k].sum+=m.dt; });
    const wrongs=moves.filter(m=>m.a==="wrong"&&m.g).map(m=>({m,b:blocker(parseG(m.g),m.i,m.d)}));
    const guesses=places.filter(m=>m.k==="guess"), fillE=log.find(e=>e.a==="fill");
    const total=R.sec||1, empty=puz.filter(v=>!v).length, half=places.length>>1;
    const avgA=half?places.slice(0,half).reduce((a,m)=>a+m.dt,0)/half:0;
    const avgB=places.length-half?places.slice(half).reduce((a,m)=>a+m.dt,0)/(places.length-half):0;
    return {moves,places,stalls,tech,wrongs,guesses,fillE,total,empty,avgA,avgB,thr,med,
      hplaces:moves.filter(m=>m.a==="hplace").length,notes:log.filter(e=>e.a==="note").length,nudges:(R.used&&R.used.coach)||0,puz,sol};
  }
  function deepAnalyze(R,A,hist){
    const mv=A.moves.filter(m=>m.g), S=mv.map(m=>singlesMap(parseG(m.g)));
    const startT=k=>k===0?0:mv[k-1].t, det=[];
    mv.forEach((m,k)=>{ if (m.a!=="place") return;
      const key=m.i*10+m.d; let j=-1; for (let x=0;x<=k;x++) if (S[x].has(key)){ j=x; break; }
      det.push({m,k,avail:j<0?null:startT(j),delay:j<0?null:Math.max(0,m.t-startT(j)),type:j<0?null:S[j].get(key),chain:j===k&&k>0,opts:S[k].size}); });
    const withD=det.filter(x=>x.delay!=null), avg=a=>a.length?a.reduce((p,q)=>p+q,0)/a.length:0;
    const avgDelay=avg(withD.map(x=>x.delay));
    const byDigit=[...Array(10)].map((_,d)=>{ const a=withD.filter(x=>x.m.d===d); return {n:a.length,av:avg(a.map(x=>x.delay))}; });
    const byBox=[...Array(9)].map((_,b)=>{ const a=withD.filter(x=>BOX(x.m.i)===b); return {n:a.length,av:avg(a.map(x=>x.delay))}; });
    const byType={}; withD.forEach(x=>{ const t=byType[x.type]=byType[x.type]||{n:0,d:0,dt:0}; t.n++; t.d+=x.delay; t.dt+=x.m.dt; });
    const pl=det.map(x=>x.m); let same=0,near=0,jump=0;
    for (let k=1;k<pl.length;k++){ const a=pl[k-1],b=pl[k]; if (a.d===b.d) same++; if (BOX(a.i)===BOX(b.i)||ROW(a.i)===ROW(b.i)||COL(a.i)===COL(b.i)) near++; jump+=Math.max(Math.abs(ROW(a.i)-ROW(b.i)),Math.abs(COL(a.i)-COL(b.i))); }
    const pairs=Math.max(1,pl.length-1), chainRate=det.length>1?det.filter(x=>x.chain).length/(det.length-1):0;
    const third=Math.max(1,Math.ceil(pl.length/3));
    const phases=[0,1,2].map(p=>{ const a=pl.slice(p*third,(p+1)*third); return {n:a.length,av:avg(a.map(x=>x.dt))}; });
    A.stalls.forEach(st=>{ const k=mv.indexOf(st.m); const o=k>=0?S[k].size:0; st.opts=o;
      st.list=k>=0?[...S[k].entries()].map(([key,t])=>({i:Math.floor(key/10),d:key%10,t})).sort((a,b)=>({box:0,line:1,naked:2}[a.t]-{box:0,line:1,naked:2}[b.t])||a.i-b.i):[];
      st.kind=o===0?"고급 기법 구간":o<=2?"고비형":"놓침형"; });
    const prof=SV.rateDetail(A.puz); let forced=0,steps=0,optSum=0;
    { const g=A.puz.slice(), c=basicCands(g);
      for (let n=0;n<200&&g.indexOf(0)>=0;n++){ const sm=singlesMap(g); if (sm.size){ steps++; optSum+=sm.size; if (sm.size===1) forced++; } const st=SV.nextStep(g,c); if (!st) break; SV.applyStep(g,c,st); } }
    const others=(hist||[]).filter(h=>h.l===R.level&&h.rid!==R.rid);
    const myAvg=others.length?avg(others.map(h=>h.t)):null;
    const clean=others.filter(h=>!h.h), myBest=clean.length?Math.min(...clean.map(h=>h.t)):null;
    const rank=others.length?others.filter(h=>h.t<R.sec).length+1:null;
    const dir={행:0,열:0,박스:0}; let rushed=0;
    A.wrongs.forEach(w=>{ if (w.b) dir[w.b.w]++; if (w.m.dt<=4) rushed++; });
    return {det,withD,avgDelay,byDigit,byBox,byType,same:same/pairs,near:near/pairs,jump:jump/pairs,chainRate,phases,prof,forced,steps,optAvg:steps?optSum/steps:0,myAvg,myBest,rank,nOthers:others.length,dir,rushed};
  }
  function summary(R,A,D){
    const out=[], lv=LVN[R.level], pc=D.prof.cnt, need=[];
    if (pc.naked) need.push("하나만 남은 칸 "+pc.naked+"번"); if (pc.pointing) need.push("포인팅 "+pc.pointing+"번"); if (pc.pair) need.push("네이키드 페어 "+pc.pair+"번"); if (pc.xwing) need.push("X-Wing "+pc.xwing+"번");
    out.push("이번 "+lv+" 판은 "+(need.length?josa(need.join(", "),"이","가")+" 필요한 판이었고, ":"크로스해칭과 행·열 찾기만으로 풀리는 판이었고, ")+"둘 수 있는 수가 하나뿐인 외길 구간이 "+D.forced+"번 있었다.");
    if (D.myAvg!=null){ const diff=R.sec-D.myAvg; out.push("기록은 "+fmt(R.sec)+". 내 "+lv+" 평균("+fmt(D.myAvg)+")보다 "+secTxt(Math.abs(diff))+" "+(diff<=0?"빨랐다":"느렸다")+(D.rank?" ("+(D.nOthers+1)+"판 중 "+D.rank+"번째)":"")+"."); }
    const strengths=[];
    if (D.chainRate>=.45) strengths.push("넣은 숫자 덕분에 새로 생긴 수를 바로 이어 두는 연쇄 활용("+Math.round(D.chainRate*100)+"%)");
    if (D.withD.length&&D.avgDelay<=15) strengths.push("풀 수 있게 된 수를 평균 "+Math.round(D.avgDelay)+"초 만에 찾아내는 발견 속도");
    if (!A.wrongs.length) strengths.push("실수 없는 정확도");
    if (strengths.length) out.push("가장 좋았던 것은 "+cop(strengths[0])+".");
    const dg=D.byDigit.map((x,d)=>({d,...x})).filter(x=>x.n>=2).sort((a,b)=>b.av-a.av)[0];
    const bx=D.byBox.map((x,b)=>({b,...x})).filter(x=>x.n>=2).sort((a,b)=>b.av-a.av)[0];
    if (dg&&dg.av>D.avgDelay*1.6&&dg.av>=20) out.push("시간이 가장 많이 샌 곳은 숫자 "+cop(dg.d)+". 풀 수 있게 된 뒤 찾기까지 평균 "+josa(secTxt(dg.av),"이","가")+" 걸렸다. 전체 평균("+secTxt(D.avgDelay)+")의 "+(dg.av/Math.max(1,D.avgDelay)).toFixed(1)+"배다.");
    else if (bx&&bx.av>D.avgDelay*1.6&&bx.av>=20) out.push("시간이 가장 많이 샌 곳은 "+BOXN[bx.b]+" 박스다. 거기서 풀 수 있는 수를 찾기까지 평균 "+josa(secTxt(bx.av),"이","가")+" 걸렸다.");
    const miss=A.stalls.filter(s=>s.kind==="놓침형").length, gobi=A.stalls.filter(s=>s.kind==="고비형").length;
    if (miss) out.push("길게 막힌 "+A.stalls.length+"번 중 "+miss+"번은 둘 수 있는 수가 3개 이상 있었는데 못 본 '놓침형'이었다. 실력보다 훑는 순서의 문제다.");
    else if (gobi) out.push("길게 막힌 구간은 둘 수 있는 수가 한두 개뿐인 '고비형'이었다. 이런 구간은 막히는 게 정상이고, 기법을 늘리면 줄어든다.");
    return out.join(" ");
  }
  // 처방: [제목, 설명, 버튼 라벨, 종류(drill|lesson), 값]
  function prescriptions(R,A,D){
    const out=[], tl=D.byType.line, tb=D.byType.box, tn=D.byType.naked;
    const miss=A.stalls.filter(s=>s.kind==="놓침형").length;
    const dg=D.byDigit.map((x,d)=>({d,...x})).filter(x=>x.n>=2).sort((a,b)=>b.av-a.av)[0];
    const careless=A.wrongs.filter(w=>w.b).length;
    if (miss) out.push(["훑는 순서를 고정한다","놓침형 막힘이 "+miss+"번 있었다. 막히면 숫자 1부터 9까지 차례로, 박스 9개를 빠짐없이 도는 순서를 지킨다. 60초 드릴 '박스 찾기'로 이 순서를 몸에 익힌다.","박스 찾기 드릴","drill","box"]);
    if (tl&&tb&&tl.n>=2&&tl.d/tl.n>(tb.d/tb.n)*1.6) out.push(["행·열 기준 훑기를 더한다","행·열 찾기로 풀리는 수는 발견까지 평균 "+josa(secTxt(tl.d/tl.n),"이","가")+" 걸렸다. 크로스해칭(평균 "+secTxt(tb.d/tb.n)+")보다 훨씬 늦다. 빈칸이 3~4개 남은 행과 열을 따로 보는 단계를 넣는다.","줄 찾기 드릴","drill","line"]);
    if (tn&&tn.n>=1&&(tn.d/tn.n)>=40) out.push(["'하나만 남은 칸' 세기를 빠르게","이 기법이 필요한 수는 발견까지 평균 "+josa(secTxt(tn.d/tn.n),"이","가")+" 걸렸다. 숫자가 6~7개 찬 행과 열이 만나는 빈칸부터 1~9를 센다.","칸 숫자 드릴","drill","naked"]);
    if (dg&&dg.av>D.avgDelay*1.6&&dg.av>=20) out.push(["이번 판은 "+dg.d+" 찾기가 가장 오래 걸렸다","숫자 "+iga(dg.d)+" 들어갈 칸을 찾는 데 평균 "+josa(secTxt(dg.av),"이","가")+" 걸렸다. 한 판 기록이라 약점이라고 단정하긴 이르다. 다음 판에서는 "+iga(dg.d)+" 들어갈 박스부터 한 번 본다.",null]);
    if (D.chainRate<.3&&D.det.length>8) out.push(["넣은 숫자 주변부터 본다","숫자를 넣은 뒤 그 덕분에 생긴 수를 바로 이어 둔 비율이 "+Math.round(D.chainRate*100)+"%다. 숫자 하나를 넣으면 그 칸의 행·열·박스에서 새로 풀리는 칸이 없는지 먼저 본다.",null]);
    if (careless) out.push(["넣기 전 "+(D.dir.열>=D.dir.행&&D.dir.열>=D.dir.박스?"열":D.dir.행>=D.dir.박스?"행":"박스")+" 확인","이미 있는 숫자와 겹친 실수가 "+careless+"번이다(행 "+D.dir.행+" · 열 "+D.dir.열+" · 박스 "+D.dir.박스+")."+(D.rushed?" 그중 "+D.rushed+"번은 직전 수 뒤 4초 안에 넣은 성급한 수였다.":"")+" 숫자를 넣기 직전에 가장 자주 놓친 방향을 한 번 더 본다.",null]);
    if (A.guesses.length>=3) out.push(["근거를 한 번 더 말해 본다","앱이 근거를 못 짚은 수가 "+A.guesses.length+"번이다. 직접 추론했다면 문제없다. '이 칸이어야 하는 이유'가 한 문장으로 안 나왔다면, 두 후보를 메모해 두고 다른 곳을 먼저 푼다.","포인팅 가르침","lesson","3"]);
    if (!out.length) out.push(["다음 난이도로",R.level<5?"이번 판은 흠잡을 데가 거의 없다. "+LVN[R.level+1]+"에서 새 기법이 필요한 순간을 만나 본다.":"이제 목표는 시간이다. 기준 시간의 60% 안에 들어오면 시간 점수가 만점이다.",null]);
    return out.slice(0,4);
  }
  function headline(A,R){
    const n=A.places.length, easy=(A.tech.box?A.tech.box.n:0)+(A.tech.line?A.tech.line.n:0);
    let h=fmt(R.sec)+" 동안 "+n+"수를 직접 뒀다"+(n?" (크로스해칭·행열 찾기 "+Math.round(easy/n*100)+"%)":"")+". ";
    h+=!A.stalls.length?"길게 막힌 구간 없이 고르게 풀었다.":"길게 막힌 구간이 "+A.stalls.length+"번 있었고, 가장 길었던 것은 "+cop(secTxt(Math.max(...A.stalls.map(s=>s.dur))))+".";
    return h;
  }
  function weakMode(A){
    const nk=A.stalls.filter(s=>s.avail&&s.avail.k==="naked").length, ez=A.stalls.filter(s=>s.avail&&(s.avail.k==="box"||s.avail.k==="line")).length;
    const tb=A.tech.box, tl=A.tech.line;
    if (nk&&nk>=ez) return "naked";
    if (ez) return tl&&tb&&tl.sum/tl.n>tb.sum/tb.n*1.5?"line":"box";
    return "mix";
  }
  function singleWhy(g,i,d,t){
    const has=cells=>cells.find(j=>g[j]===d);
    if (t==="naked") return {area:PEERS[i],keys:[],text:cellN(i)+"에는 "+d+"만 남는다. 같은 행·열·박스에 "+eul(d)+" 뺀 숫자가 다 있다."};
    let unit=t==="box"?UNITS[18+BOX(i)]:[UNITS[ROW(i)],UNITS[9+COL(i)]].find(u=>u.cells.filter(j=>!g[j]).every(j=>j===i||PEERS[j].some(p=>g[p]===d)));
    if (!unit) unit=UNITS[ROW(i)];
    const keys=new Set();
    unit.cells.forEach(j=>{ if (g[j]||j===i) return;
      const lines=unit.t==="box"?[UNITS[ROW(j)].cells,UNITS[9+COL(j)].cells]:[UNITS[18+BOX(j)].cells,unit.t==="row"?UNITS[9+COL(j)].cells:UNITS[ROW(j)].cells];
      for (const L of lines){ const b=has(L); if (b!=null){ keys.add(b); break; } } });
    const filled=unit.cells.filter(j=>g[j]).length;
    return {area:unit.cells,keys:[...keys],text:unitN(unit)+"의 빈칸 "+(9-filled)+"개 중 "+cellN(i)+"만 "+iga(d)+" 들어갈 수 있다. 표시한 "+d+"들이 나머지 칸을 막는다."};
  }
  function frames(R){
    const puz=parseG(R.puz), cur=puz.slice(), fr=[{val:cur.slice(),e:null}];
    (R.log||[]).forEach(e=>{ if (e.a==="place"||e.a==="hplace"||e.a==="aplace"||e.a==="wrong") cur[e.i]=e.d; else if (e.a==="erase") cur[e.i]=0; else return; fr.push({val:cur.slice(),e}); });
    return fr;
  }
  function text(R,A,D){
    const lines=["[풀이 기록] "+LVN[R.level]+" · "+fmt(R.sec)+" · 실수 "+R.mis+" · 힌트 "+R.hints+" · "+R.grade+" "+R.score+"점"];
    lines.push("기법별: "+Object.keys(A.tech).map(k=>TECHN[k]+" "+A.tech[k].n+"수(평균 "+fmt(A.tech[k].sum/A.tech[k].n)+")").join(", "));
    if (A.fillE) lines.push("후보 채우기 사용: "+fmt(A.fillE.t));
    A.stalls.forEach(s=>lines.push("막힘 "+fmt(s.from)+"~"+fmt(s.to)+": 그때 둘 수 있던 수 "+(s.list&&s.list.length?s.list.map(x=>cellN(x.i)+"="+x.d+"("+TN[x.t]+")").join(", "):(s.avail?techName(s.avail):"없음"))+" / 실제로 둔 수 "+cellN(s.m.i)+"="+s.m.d+(s.m.a==="wrong"?"(오답)":"")));
    A.wrongs.forEach(w=>lines.push("실수 "+fmt(w.m.t)+": "+cellN(w.m.i)+"에 "+w.m.d+" ("+(w.b?"같은 "+w.b.w+"에 이미 있음":"후보였지만 오답")+")"));
    lines.push("수 순서(시간 기법): "+A.moves.map(m=>fmt(m.t)+" "+(m.a==="wrong"?"X":m.a==="hplace"?"힌트":(TECHN[m.k]||""))).join(" / "));
    if (D){
      lines.push("발견 지연 평균 "+fmt(D.avgDelay)+" · 숫자별: "+[1,2,3,4,5,6,7,8,9].map(d=>d+"="+(D.byDigit[d].n?Math.round(D.byDigit[d].av)+"초":"-")).join(" "));
      lines.push("영역별(박스1~9): "+D.byBox.map((x,b)=>(b+1)+"="+(x.n?Math.round(x.av)+"초":"-")).join(" "));
      lines.push("연쇄 활용률 "+Math.round(D.chainRate*100)+"% · 같은 숫자 이어두기 "+Math.round(D.same*100)+"% · 입력 칸 사이 평균 거리 "+D.jump.toFixed(1)+"칸");
      lines.push("구간별 한 수당: 초반 "+Math.round(D.phases[0].av)+"초, 중반 "+Math.round(D.phases[1].av)+"초, 후반 "+Math.round(D.phases[2].av)+"초");
      lines.push("퍼즐 성격: 외길 구간 "+D.forced+"번, 평균 선택지 "+D.optAvg.toFixed(1)+"개, 필요 기법 "+JSON.stringify(D.prof.cnt));
      A.stalls.forEach(s=>lines.push("막힘 유형 "+fmt(s.from)+": "+s.kind+"(선택지 "+s.opts+"개)"));
    }
    lines.push("이 기록을 보고 내 풀이 습관을 코치해 줘.");
    return lines.join("\n");
  }
  /* v53 비무 기록 → v41 기록 모양. 맞는 수는 place(두기 전 맞는 숫자만 남긴 판으로 기법 분류), 틀린 수는 wrong.
     비무에는 힌트·도움이 없으므로 hints=0, used={} */
  function fromDuel(o){
    const puz=o.puz, sol=o.sol, g=puz.slice(), log=[];
    const good=()=>g.map((v,i)=>v===sol[i]?v:0).join("");
    (o.log||[]).forEach(e=>{
      if (e.a==="p"){ const before=good(); if (e.d===sol[e.i]){ const k=classify(before.split("").map(Number),e.i,e.d); log.push({t:Math.round(e.t),a:"place",i:e.i,d:e.d,g:before,k:k.k,via:k.via}); }
        else log.push({t:Math.round(e.t),a:"wrong",i:e.i,d:e.d,g:before}); g[e.i]=e.d; }
      else if (e.a==="e"){ g[e.i]=0; log.push({t:Math.round(e.t),a:"erase",i:e.i}); }
      else if (e.a==="n") log.push({t:Math.round(e.t),a:"note",i:e.i,d:e.d});
      else if (e.a==="sub"){ (e.bad||[]).forEach(i=>g[i]=0); log.push({t:Math.round(e.t),a:"check",k:"full"}); }
    });
    return {level:o.level||2,sec:Math.round(o.sec),mis:log.filter(e=>e.a==="wrong").length,rev:o.rev||0,hints:0,puz:puz.join(""),sol:sol.join(""),log,used:{},score:o.sc.total,grade:o.sc.grade,tm:o.sc.time,ac:o.sc.acc,ind:o.sc.ind};
  }
  /* 여러 판에 걸친 약점: 한 판만으로는 단정하지 않는다(v41 원칙). 3판 이상에서 반복될 때만 '약점'으로 부른다 */
  function weakness(list){
    const rs=list.filter(R=>R&&R.log&&R.puz&&R.sol).slice(0,12), n=rs.length;
    const out={n,tech:{},digit:Array(10).fill(0).map(()=>({n:0,sum:0,games:0})),box:Array(9).fill(0).map(()=>({n:0,sum:0,games:0})),dir:{행:0,열:0,박스:0},stall:{"놓침형":0,"고비형":0,"고급 기법 구간":0},wrong:0,rushed:0,modes:{},avgDelay:0,flags:[]};
    let dsum=0,dn=0;
    rs.forEach(R=>{
      const A=analyze(R), D=deepAnalyze(R,A,[]);
      Object.keys(D.byType).forEach(k=>{ const t=D.byType[k], o=out.tech[k]=out.tech[k]||{n:0,d:0,games:0}; o.n+=t.n; o.d+=t.d; o.games++; });
      const avgG=D.avgDelay;
      D.byDigit.forEach((x,d)=>{ if (!x.n) return; const o=out.digit[d]; o.n+=x.n; o.sum+=x.av*x.n; if (x.n>=2&&x.av>avgG*1.6&&x.av>=20) o.games++; });
      D.byBox.forEach((x,b)=>{ if (!x.n) return; const o=out.box[b]; o.n+=x.n; o.sum+=x.av*x.n; if (x.n>=2&&x.av>avgG*1.6&&x.av>=20) o.games++; });
      ["행","열","박스"].forEach(k=>out.dir[k]+=D.dir[k]); out.wrong+=A.wrongs.length; out.rushed+=D.rushed;
      A.stalls.forEach(s=>out.stall[s.kind]=(out.stall[s.kind]||0)+1);
      const wm=weakMode(A); out.modes[wm]=(out.modes[wm]||0)+1;
      D.withD.forEach(x=>{ dsum+=x.delay; dn++; });
    });
    out.avgDelay=dn?dsum/dn:0;
    if (n>=3){
      out.digit.forEach((o,d)=>{ if (d&&o.games>=3) out.flags.push({k:"digit",d,text:"숫자 "+iga(d)+" 들어갈 칸을 늦게 찾은 판이 "+n+"판 중 "+o.games+"판이다.",drill:"mix"}); });
      out.box.forEach((o,b)=>{ if (o.games>=3) out.flags.push({k:"box",b,text:BOXN[b]+" 박스에서 늦은 판이 "+n+"판 중 "+o.games+"판이다.",drill:"box"}); });
      const tl=out.tech.line, tb=out.tech.box, tn=out.tech.naked;
      if (tl&&tb&&tl.games>=3&&tl.d/tl.n>(tb.d/tb.n)*1.6) out.flags.push({k:"line",text:"행·열 찾기로 풀리는 수를 크로스해칭보다 평균 "+((tl.d/tl.n)/(tb.d/tb.n)).toFixed(1)+"배 늦게 찾는다 ("+tl.games+"판).",drill:"line",lesson:1});
      if (tn&&tn.games>=3&&tn.d/tn.n>=40) out.flags.push({k:"naked",text:"하나만 남은 칸이 필요한 수를 찾는 데 평균 "+josa(secTxt(tn.d/tn.n),"이","가")+" 걸린다 ("+tn.games+"판).",drill:"naked",lesson:2});
      if (out.stall["놓침형"]>=3) out.flags.push({k:"miss",text:"둘 수 있는 수가 3개 이상인데 오래 멈춘 '놓침형' 막힘이 "+out.stall["놓침형"]+"번이다.",drill:"box",lesson:0});
      const dirMax=Object.entries(out.dir).sort((a,b)=>b[1]-a[1])[0];
      if (dirMax[1]>=3) out.flags.push({k:"dir",text:"이미 같은 "+dirMax[0]+"에 있는 숫자를 넣은 실수가 "+dirMax[1]+"번이다. 넣기 전에 "+josa(dirMax[0],"을","를")+" 한 번 더 본다."});
    }
    return out;
  }
  return {TECHN,ADVN,TN,BOXN,DM,LVN,josa,iga,eul,eun,cellN,unitN,fmt,secTxt,parseG,blocker,classify,firstMove,techName,stepText,findContra,oneMap,
    singlesMap,analyze,deepAnalyze,summary,prescriptions,headline,weakMode,singleWhy,frames,text,fromDuel,weakness};
})();
if (typeof module!=="undefined") module.exports=COACH;
