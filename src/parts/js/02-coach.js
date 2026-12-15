  /* ================= 코치 ================= */
  const TECHN = {box:"크로스해칭", line:"행·열 찾기", naked:"하나만 남은 칸", adv:"후보 정리 후 확정", chain:"가정 후 모순 확인", guess:"앱이 못 짚은 수", hint:"힌트", auto:"메모 자동 입력"};
  const ADVN = {pointing:"포인팅", claim:"클레이밍", pair:"네이키드 페어", triple:"네이키드 트리플", hpair:"히든 페어·트리플", xwing:"X-Wing"};
  // 단어 끝 받침에 따라 조사 고르기 (로/으로는 ㄹ받침이면 '로')
  function josa(w,withB,noB,isRo){
    const ch=w.trim().slice(-1), code=ch.charCodeAt(0);
    let b;
    if (code>=0xAC00&&code<=0xD7A3){ const jong=(code-0xAC00)%28; b=jong!==0 && !(isRo&&jong===8); }
    else if (/[0-9]/.test(ch)) b=hasB(+ch) && !(isRo && [1,7,8].indexOf(+ch)>=0); else b=/[LMNRlmnr]$/.test(ch);
    return w+(b?withB:noB);
  }
  const secTxt = t => t<60 ? t+"초" : Math.floor(t/60)+"분"+(t%60?" "+(t%60)+"초":"");
  const goodStr = () => P.val.map((v,i)=>v===P.sol[i]?v:0).join("");
  function logEv(a,i,d,g,extra){
    const e={t:P.sec,a,ms:Date.now()}; if(i!=null) e.i=i; if(d!=null) e.d=d; if(g) e.g=g; if(extra) Object.assign(e,extra);
    P.log.push(e); if (P.log.length>1500) P.log.shift();
    P.last=P.sec; P.nudge=0;
  }
  // 그 순간의 판(g)에서 i칸의 d가 어떤 기법으로 확정되는지
  /* ---- 수 분류용 추가 기법: 사람이 흔히 쓰는데 생성기에는 없는 것들 ---- */
  const bitsIn = (c,cells) => cells.reduce((m,j)=>m|c[j],0);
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
        // 네이키드: 칸 size개의 후보 합이 숫자 size개
        const pick=(arr,k,st,acc,f)=>{ if(acc.length===k) return f(acc); for(let a=st;a<arr.length;a++){ const r=pick(arr,k,a+1,acc.concat(arr[a]),f); if(r) return r; } return null; };
        const nk=pick(em.filter(i=>SV.pc(c[i])<=size),size,0,[],cs=>{
          const m=bitsIn(c,cs); if (SV.pc(m)!==size) return null;
          const el=[]; em.forEach(i=>{ if(cs.indexOf(i)<0) digitsOf(c[i]&m).forEach(x=>el.push([i,x])); });
          return el.length?{k:size===2?"pair":"triple",elims:el}:null; });
        if (nk) return nk;
        // 히든: 숫자 size개가 칸 size개에만
        const ds=[]; for(let d=1;d<=9;d++){ if(u.cells.some(i=>g[i]===d)) continue; const n=em.filter(i=>c[i]&(1<<d)).length; if(n>=2&&n<=size) ds.push(d); }
        const hd=pick(ds,size,0,[],dd=>{
          const m=dd.reduce((a,d)=>a|(1<<d),0), cs=em.filter(i=>c[i]&m); if (cs.length!==size) return null;
          const el=[]; cs.forEach(i=>digitsOf(c[i]&~m).forEach(x=>el.push([i,x])));
          return el.length?{k:"hpair",elims:el}:null; });
        if (hd) return hd;
      }
    }
    return null;
  }
  // 가정해 보고 모순이 나는지: 다른 후보를 넣으면 싱글만으로 판이 깨지는지
  function breaks(g0,c0,i,x){
    const g=g0.slice(), c=c0.slice(), put=(j,v)=>{ g[j]=v; c[j]=0; PEERS[j].forEach(p=>c[p]&=~(1<<v)); };
    put(i,x);
    for (let n=0;n<81;n++){
      let moved=false;
      for (let j=0;j<81;j++) if(!g[j]){ if(!c[j]) return true; if(SV.pc(c[j])===1){ put(j,digitsOf(c[j])[0]); moved=true; } }
      for (const u of UNITS) for (let d=1;d<=9;d++){
        if (u.cells.some(j=>g[j]===d)) continue;
        const cs=u.cells.filter(j=>!g[j]&&(c[j]&(1<<d)));
        if (!cs.length) return true;
        if (cs.length===1){ put(cs[0],d); moved=true; }
      }
      for (const u of UNITS){ const seen={}; for(const j of u.cells) if(g[j]){ if(seen[g[j]]) return true; seen[g[j]]=1; } }
      if (!moved) return false;
    }
    return false;
  }
  function classify(g,i,d){
    const c=basicCands(g), bit=1<<d;
    if (!(c[i]&bit)) return {k:"guess"};
    const onlyHere = u => u.cells.filter(j=>!g[j]&&(c[j]&bit)).length===1;
    if (onlyHere(UNITS[18+BOX(i)])) return {k:"box"};
    if (onlyHere(UNITS[ROW(i)])||onlyHere(UNITS[9+COL(i)])) return {k:"line"};
    if (SV.pc(c[i])===1) return {k:"naked"};
    const used=[];
    for (let n=0;n<60;n++){
      const s=SV.pointing(g,c)||xClaiming(g,c)||xSubset(g,c)||SV.xwing(g,c); if(!s) break;
      if (used.indexOf(s.k)<0) used.push(s.k);
      s.elims.forEach(([j,x])=>c[j]&=~(1<<x));
      if (!(c[i]&bit)) return {k:"guess"};
      if (SV.pc(c[i])===1 || [UNITS[18+BOX(i)],UNITS[ROW(i)],UNITS[9+COL(i)]].some(onlyHere)) return {k:"adv",via:used.slice()};
    }
    if (digitsOf(c[i]).filter(x=>x!==d).every(x=>breaks(g,c,i,x))) return {k:"chain"};
    return {k:"guess"};
  }
  // 그 순간 가장 쉬운 다음 수
  function firstMove(g){
    const c=basicCands(g), chain=[]; let s;
    for (let n=0;n<30;n++){ s=SV.nextStep(g,c); if(!s) return null; chain.push(s); if(s.k==="hidden"||s.k==="naked") break; SV.applyStep(g,c,s); }
    if (!s || (s.k!=="hidden"&&s.k!=="naked")) return null;
    const k = s.k==="naked" ? "naked" : s.unit.t==="box" ? "box" : "line";
    return {k: chain.length>1 ? "adv" : k, base:k, step:s, chain, via:chain.filter(x=>x.elims).map(x=>x.k)};
  }
  const parseG = str => str.split("").map(Number);
  function techName(m){ return m.k==="adv" ? (m.via.map(v=>ADVN[v]).filter((v,j,a)=>a.indexOf(v)===j).join("·")||"고급 기법")+" 후 확정" : TECHN[m.k]; }

  /* ---- 실시간 알림 ---- */
  let coachTimer=null;
  function coachSay(html,tone,ms){
    if (!opts.coach) return;
    const b=$("coach"); b.className="coach"+(tone?" "+tone:""); $("coachTx").innerHTML=html; b.hidden=false;
    clearTimeout(coachTimer); if (ms) coachTimer=setTimeout(coachHide,ms);
  }
  function coachHide(){ clearTimeout(coachTimer); const b=$("coach"); if(b) b.hidden=true; }
  $("coachX").onclick=coachHide;

  function coachMistake(i,d,before){
    const g=parseG(before), b=blocker(g,i,d);
    if (b) coachSay("<b>"+cellN(i)+"에 "+eun(d)+" 안 돼요.</b> 같은 "+b.w+"("+cellN(b.cell)+")에 이미 "+iga(d)+" 있어요.<small>넣기 전에 행·열·박스를 한 번씩만 훑어보는 습관을 들이면 이런 실수는 거의 사라져요.</small>","warn",9000);
    else coachSay("<b>"+eun(d)+" 이 칸의 후보였지만 정답이 아니에요.</b><small>확신이 없으면 숫자 대신 메모로 두 후보를 적어 두세요. 실수 한 번이 8점이에요.</small>","warn",9000);
  }
  function coachPlaced(i,d,before){
    if (P.viaHint){ logEv("hplace",i,d,before,{k:"hint"}); coachHide(); return; }
    if (P.viaAuto){ logEv("aplace",i,d,before,{k:"auto"}); return; }
    const m=classify(parseG(before),i,d);
    logEv("place",i,d,before,{k:m.k,via:m.via});
    if (!P.casual) return;
    if (m.k==="guess"){
      coachSay("<b>앱이 아는 기법으로는 근거를 못 짚은 수예요.</b><small>직접 따져서 넣었다면 괜찮아요. 감으로 넣었다면, 후보 두 개를 메모해 두고 하나를 지울 근거를 먼저 찾아보세요.</small>","",7000);
    } else if ((m.k==="naked"||m.k==="adv") && !P.firsts[m.k]){
      P.firsts[m.k]=1;
      coachSay(m.k==="naked" ? "<b>좋아요, '하나만 남은 칸'을 찾아냈어요.</b><small>크로스해칭으로 막히면 숫자가 많이 찬 행·열·박스가 겹치는 칸을 이렇게 세어 보세요.</small>"
                             : "<b>"+josa(techName(m),"으로","로",true)+" 풀었어요.</b><small>후보를 정리해야만 보이는 수예요. 이번 판의 고비를 넘었어요.</small>","good",7000);
    } else coachHide();
  }
  function coachTick(){
    if (!opts.coach || P.over || !P.log) return;
    const idle=P.sec-P.last;
    const t1 = P.level>=4 ? 75 : 50, t2 = t1+45;
    if ((idle===t1 && P.nudge===0) || (idle===t2 && P.nudge===1)){
      const m=firstMove(parseG(goodStr()));
      if (!m) return;
      P.nudge++; P.used.coach++; save();
      const s=m.step;
      if (P.nudge===1){
        const tip = m.k==="box" ? "숫자 하나를 정해 박스 9개를 차례로 훑어보세요."
                  : m.k==="line" ? "박스 말고 빈칸이 적은 행이나 열을 기준으로 보세요."
                  : m.k==="naked" ? "숫자가 많이 찬 행·열·박스가 겹치는 빈칸을 골라 1부터 9까지 세어 보세요."
                  : "후보를 적어 둔 다음 "+m.via.map(v=>ADVN[v]).filter((v,j,a)=>a.indexOf(v)===j).join(", ")+" 모양을 찾아보세요.";
        coachSay("<b>"+secTxt(idle)+"째 멈춰 있어요. 지금은 "+"'"+techName(m)+"'"+josa(techName(m),"으로","로",true).slice(techName(m).length)+" 풀리는 곳이 있어요.</b><small>"+tip+" (귀띔 −2점)</small>","",0);
      } else {
        const where = m.base==="naked" ? BOXN[BOX(s.cell)]+" 박스 쪽" : unitN(s.unit);
        coachSay("<b>조금 더 구체적으로: "+josa(where,"을","를")+" 보세요.</b><small>"+(m.base==="naked"?"그 박스 안에 후보가 하나뿐인 칸이 있어요.":"거기서 "+iga(s.d)+" 들어갈 자리가 하나뿐이에요.")+" (귀띔 −2점)</small>","",0);
      }
    }
  }


