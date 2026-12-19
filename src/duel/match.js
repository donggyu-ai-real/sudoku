/* v52.1 경기 분석 (순수 함수). 실제 입력 기록과 상대 시간표만으로 사건을 계산한다.
   기록에 없는 사건이나 원인을 만들지 않는다: 모든 문장은 아래 숫자에서 나온다.

   진행 칸 수
     나  : 그 시각에 판에 채워져 있는 내 숫자 수 (지우면 줄고, 제출 뒤 규칙이 비우면 준다). 맞고 틀림은 보지 않는다.
     그  : 상대 시간표에서 그 시각까지 놓은 수 (RIVAL.at 과 같음)
   선두 규칙
     - 차이 1칸 이상이면 앞선 쪽. 동점(0)은 선두를 바꾸지 않는다(직전 선두 유지).
     - 새 선두가 HOLD초(3초) 동안 끊기지 않고 앞서야 '선두 교체'로 친다. 판이 그 전에 끝나면 끝난 시각까지 앞섰을 때 인정.
       → 한두 수 사이의 순간적인 엎치락뒤치락은 교체로 세지 않는다.
     - 최초 선두 = 처음으로 위 조건을 채운 쪽. 아무도 못 채우면 null(내내 대등).
   최대 열세·우세는 순간값(HOLD 없음)이다. */
var MATCH=(function(){
  "use strict";
  const HOLD=3;
  const r1=x=>Math.round(x*10)/10;
  // 내 진행: 기록의 각 시각에 채워진 칸 수
  function mine(puz,log){
    const g=puz.slice(), out=[{t:0,n:0}]; let n=0;
    for (const e of log){
      if (e.a==="p"){ if (!g[e.i]) n++; g[e.i]=e.d; }
      else if (e.a==="e"){ if (g[e.i]) n--; g[e.i]=0; }
      else if (e.a==="sub"){ for (const i of e.bad){ if (g[i]) n--; g[i]=0; } }
      else continue;
      out.push({t:e.t,n});
    }
    return out;
  }
  const at=(arr,t)=>{ let v=0; for (const x of arr){ if (x.t<=t) v=x.n; else break; } return v; };
  function race(puz,log,plan,end){
    const M=mine(puz,log), H=[{t:0,n:0}].concat(plan.ticks.map((x,k)=>({t:x.t,n:k+1})));
    const T=[...new Set(M.map(x=>x.t).concat(H.map(x=>x.t)).filter(t=>t<=end).concat([end]))].sort((a,b)=>a-b);
    const S=T.map(t=>({t,me:at(M,t),him:at(H,t)}));
    let maxB={n:0,t:null}, maxA={n:0,t:null};
    for (const s of S){ const d=s.me-s.him; if (-d>maxB.n) maxB={n:-d,t:s.t}; if (d>maxA.n) maxA={n:d,t:s.t}; }
    // 같은 쪽이 앞선 연속 구간(동점·역전에서 끊김)마다 길이를 재고, HOLD초 이상(또는 경기 끝까지)이면 선두로 인정
    const side=s=>s.me>s.him?"me":s.me<s.him?"him":null;
    const segs=[]; let st=null;
    for (let k=0;k<S.length;k++){ const sd=side(S[k]);
      if (st && st.side!==sd){ st.to=S[k].t; segs.push(st); st=null; }
      if (!st && sd) st={side:sd,from:S[k].t}; }
    if (st){ st.to=end; st.toEnd=1; segs.push(st); }
    const changes=[]; let cur=null;
    for (const g of segs){ if (g.side===cur) continue; if (g.to-g.from>=HOLD || g.toEnd){ changes.push({t:r1(g.from),to:g.side}); cur=g.side; } }
    return {samples:S,first:changes.length?changes[0].to:null,firstAt:changes.length?changes[0].t:null,
      changes:changes.slice(1),maxBehind:{n:maxB.n,t:maxB.t!=null?r1(maxB.t):null},maxAhead:{n:maxA.n,t:maxA.t!=null?r1(maxA.t):null},
      lastFlip:changes.length>1?changes[changes.length-1]:null,leader:cur};
  }
  // 구역 소유 변화: 구역마다 먼저 끝낸 쪽 (VERDICT.zoneLive 와 같은 기준)
  function zone(puz,log,plan,v){
    const myAt=v.r.at, ev=[];
    for (let b=0;b<9;b++){ const m=myAt[b], h=plan.boxAt[b];
      if (m!==null&&m<h) ev.push({t:r1(m),b,who:"me"}); else if (h!=null) ev.push({t:r1(h),b,who:"him"}); }
    ev.sort((a,b)=>a.t-b.t);
    let me=0, him=0, tie44=null, fifth=null; const steps=[];
    for (const e of ev){ e.who==="me"?me++:him++; steps.push({t:e.t,b:e.b,who:e.who,me,him});
      if (me===4&&him===4&&tie44===null) tie44=e.t; if (fifth===null&&(me===5||him===5)){ const m=myAt[e.b], h=plan.boxAt[e.b]; fifth={t:e.t,b:e.b,who:me===5?"me":"him",gap:m!=null&&h!=null?r1(Math.abs(h-m)):null}; } }
    return {claims:steps,tie44,fifth,final:{me,him}};
  }
  // 조건을 처음 어긴 시각 (판 도중 막히는 조건은 보통 없다. 끝난 뒤 판정 조건과 완승용)
  function condTimes(puz,sol,log,cond){
    const out=[]; if (!cond) cond=[];
    const g=puz.slice(); let fixes=0, news=0;
    for (const e of log){
      if (e.a==="n"){ if (cond.some(c=>c.k==="noMemo") && !out.some(x=>x.k==="noMemo")) out.push({k:"noMemo",t:r1(e.t)}); continue; }
      if (e.a!=="p"&&e.a!=="e") { if (e.a==="sub") for (const i of e.bad) g[i]=0; continue; }
      const was=g[e.i];
      if (was && (e.a==="e"||e.d!==was)){ fixes++; const c=cond.find(c=>c.k==="fixMax"); if (c && fixes===c.n+1) out.push({k:"fixMax",t:r1(e.t)}); }
      if (e.a==="p"){ if (!was){ news++; const c=cond.find(c=>c.k==="startRows"); if (c && news<=c.n && c.rows.indexOf(SV.ROW(e.i))<0 && !out.some(x=>x.k==="startRows")) out.push({k:"startRows",t:r1(e.t)}); }
        if (sol && e.d!==sol[e.i] && !out.some(x=>x.k==="slip")) out.push({k:"slip",t:r1(e.t),i:e.i,d:e.d}); g[e.i]=e.d; }
      else g[e.i]=0;
    }
    return out;
  }
  /* 승부가 정해진 시각과 이유 */
  function decided(mode,v,plan,myEnd,log){
    const sub=log.find(e=>e.a==="sub"&&e.bad&&e.bad.length);
    if (v.cause==="mid") return {t:r1(v.mid.him),by:"him",why:"mid"};
    if (v.cause==="submit"&&sub) return {t:r1(sub.t),by:"him",why:"submit"};
    if (v.cause==="cond") return {t:r1(myEnd),by:"him",why:"cond"};
    if (mode==="race") return v.win?{t:r1(myEnd),by:"me",why:"finish"}:{t:r1(Math.min(plan.end,myEnd)),by:"him",why:"finish"};
    if (mode==="clean") return v.win?{t:r1(myEnd),by:"me",why:"finish"}:{t:r1(Math.min(v.limit||plan.end,myEnd)),by:"him",why:myEnd>(v.limit||plan.end)?"limit":"finish"};
    return null;
  }
  const mmss=s=>{ s=Math.max(0,Math.round(s)); return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); };
  /* 가장 의미 있는 사건 하나 — 계산한 숫자만으로 문장을 만든다 */
  function key(A){
    const L=A.lead, d=A.diff, Z=A.zone;
    if (A.mode==="zone" && Z){
      if (Z.tie44!=null && Z.fifth) return {k:"zone44",text:"4 대 4에서 다섯째 구역을 "+(Z.fifth.who==="me"?"내가":"그가")+" "+mmss(Z.fifth.t)+"에 가져갔다"};
      if (Z.fifth) return {k:"zone5",text:"구역 "+Z.final.me+" 대 "+Z.final.him+". 다섯째 구역은 "+(Z.fifth.who==="me"?"내가":"그가")+" "+mmss(Z.fifth.t)+"에 가져갔다"};
      return {k:"zone",text:"구역 "+Z.final.me+" 대 "+Z.final.him};
    }
    if (A.decided && A.decided.why==="mid") return {k:"mid",text:"그가 "+mmss(A.decided.t)+"에 3분의 1 지점에 먼저 닿았다"};
    if (A.decided && A.decided.why==="submit") return {k:"submit",text:mmss(A.decided.t)+"에 제출한 답에 틀린 칸이 있었다"};
    if (A.mode==="race" && L){
      if (A.win && L.maxBehind.n>=3 && L.lastFlip && L.lastFlip.to==="me") return {k:"comeback",text:"최대 "+L.maxBehind.n+"칸 뒤졌다가 "+mmss(L.lastFlip.t)+"에 앞섰다"};
      if (!A.win && L.maxAhead.n>=3 && L.lastFlip && L.lastFlip.to==="him") return {k:"overtaken",text:"한때 "+L.maxAhead.n+"칸 앞섰지만 "+mmss(L.lastFlip.t)+"에 역전당했다"};
      if (L.changes.length>=2) return {k:"swing",text:"선두가 "+(L.changes.length+1)+"번 바뀌었다. 마지막은 "+mmss(L.lastFlip.t)+(L.lastFlip.to==="me"?", 내가 앞섰다":", 그가 앞섰다")};
      if (A.win && L.first==="me" && L.changes.length===0) return {k:"wire",text:"한 번도 선두를 내주지 않았다"+(L.maxAhead.n?" (최대 "+L.maxAhead.n+"칸 차)":"")};
      if (A.win && L.first==="him" && L.lastFlip) return {k:"pass",text:mmss(L.lastFlip.t)+"에 그를 앞질렀다 (최대 "+L.maxBehind.n+"칸 뒤짐)"};
      if (d!=null && Math.abs(d)<10) return {k:"close",text:(d>0?Math.round(d)+"초 먼저":Math.round(-d)+"초 늦게")+" 끝냈다"};
      if (!A.win && L.maxBehind.n) return {k:"behind",text:"최대 "+L.maxBehind.n+"칸 뒤졌다. "+Math.round(-d)+"초 늦게 끝냈다"};
    }
    if (A.mode==="clean"){
      const s=A.cond.find(x=>x.k==="slip");
      if (A.win && !A.perfect && s) return {k:"slip",text:"처음 틀린 숫자를 놓은 때는 "+mmss(s.t)};
      if (A.decided && A.decided.why==="limit") return {k:"limit",text:"제한보다 "+Math.round(A.myEnd-(A.limit))+"초 늦었다"};
      if (A.win) return {k:"margin",text:"제한을 "+Math.round(A.limit-A.myEnd)+"초 남기고 끝냈다"};
    }
    return null;
  }
  /* 전체 분석. R: {mode, puz, sol, log, plan, v, opt} */
  function analyze(R){
    const v=R.v, end=R.sec!=null?R.sec:(v.r&&v.r.end)||0;
    const A={mode:R.mode,win:!!v.win,perfect:!!v.perfect,myEnd:r1(end),hisEnd:R.plan?r1(R.plan.end):null,limit:v.limit||null};
    A.diff=R.plan?r1(R.plan.end-end):null;
    A.lead=R.plan&&R.mode!=="zone"?race(R.puz,R.log,R.plan,Math.max(end,0)):null;
    A.zone=R.mode==="zone"&&v.r?zone(R.puz,R.log,R.plan,v):null;
    A.cond=condTimes(R.puz,R.sol,R.log,(R.opt&&R.opt.cond)||[]);
    A.decided=R.plan?decided(R.mode,v,R.plan,end,R.log):null;
    A.key=key(A);
    if (A.lead) delete A.lead.samples;
    return A;
  }
  // 저장용 요약 (S.games 항목 m): 다음 비무의 '지난번' 표시에 쓴다
  function brief(A){
    const L=A.lead||{}, Z=A.zone;
    return {fl:L.first||null,ch:L.changes?L.changes.length:0,mb:L.maxBehind?L.maxBehind.n:0,ma:L.maxAhead?L.maxAhead.n:0,
      lf:L.lastFlip?L.lastFlip.t:null,df:A.diff,dt:A.decided?A.decided.t:null,dw:A.decided?A.decided.why:null,
      z:Z?[Z.final.me,Z.final.him]:null,z5:Z&&Z.fifth?Z.fifth.t:null,z5d:Z&&Z.fifth?Z.fifth.gap:null,k:A.key?A.key.k:null};
  }
  return {HOLD,analyze,brief,mine,race,zone,condTimes,key};
})();
if (typeof module!=="undefined") module.exports=MATCH;
