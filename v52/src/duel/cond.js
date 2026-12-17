/* 비무 조건 (순수 함수). 판정은 '무엇을 했는가'(메모·고치기·둔 위치·숫자 키)만 본다.
   맞고 틀림은 판 도중에 쓰지 않는다. 끝난 뒤의 '완벽'(perfect) 조건만 정답과 비교한다.

   조건 모양
     {k:"noMemo"}                          메모 없이
     {k:"fixMax", n}                        고치기 n번까지 (0이면 한 번도 못 고침)
     {k:"startRows", rows:[6,7,8], n:5}     처음 n번 새로 놓는 숫자는 그 줄 안에
     {k:"digitSeal", d:9, n:20}             숫자 d는 다른 숫자 n칸을 채운 뒤에야
     {k:"keepBoxes", boxes:[a,b,c], need:2} 구역전: 그 구역 중 need개 이상을 내 것으로
     {k:"perfect"}                          틀린 숫자를 한 번도 놓지 않음 (끝난 뒤 판정)

   '고치기' 정의: 내가 놓아 둔 숫자가 사라지거나 다른 숫자로 바뀐 순간 한 번.
     지우기, 다른 숫자로 덮어쓰기, 놓은 숫자를 되돌리기로 없애기 모두 같다.
     제출 뒤 틀린 칸이 비워지는 것(sub)은 규칙이 한 일이라 세지 않는다. 메모 지우기도 세지 않는다. */
var COND=(function(){
  "use strict";
  const {ROW,BOX,basicCands}=SV;
  // 숫자 뒤 조사(일·삼·육·칠·팔 → 은, 이·사·오·구 → 는)
  const TOPIC=["","은","는","은","는","는","은","은","은","는"];
  const NAME={
    noMemo:c=>"메모 없이",
    fixMax:c=>c.n?"고치기 "+c.n+"번까지":"한 번도 고치지 않고",
    startRows:c=>"처음 "+c.n+"수는 "+rowsName(c.rows),
    digitSeal:c=>"숫자 "+c.d+(c.d==="auto"?"":TOPIC[c.d])+" 다른 칸 "+c.n+"개를 채운 뒤에",
    keepBoxes:c=>(c.boxes==="mine"?"내가 고른":c.boxes==="his"?"그가 선포한":"표시한")+" 구역 셋 중 "+c.need+"곳 이상",
    perfect:c=>"틀린 숫자를 한 번도 놓지 않고"
  };
  function rowsName(r){ const s=r.slice().sort(), top=s[0]===0, bot=s[s.length-1]===8;
    return (bot&&s.length===3&&s[0]===6)?"아래 세 줄에":(top&&s.length===3&&s[2]===2)?"위 세 줄에":(s.map(x=>x+1).join("·")+"행에"); }
  const name=c=>(NAME[c.k]||(()=>c.k))(c);

  /* 기록을 따라가며 상태를 센다. 판 도중에도, 끝난 뒤에도 같은 함수 */
  function walk(puz,log){
    const g=puz.slice(), st={fixes:0,memos:0,news:[],sealUnl:{},filledMax:0,sealEarly:[],placed:0};
    for (const e of log||[]){
      if (e.a==="n"){ st.memos++; continue; }
      if (e.a==="sub"){ for (const i of e.bad) g[i]=0; continue; }
      if (e.a!=="p"&&e.a!=="e") continue;
      const was=g[e.i];
      if (was && (e.a==="e"||e.d!==was)) st.fixes++;
      if (e.a==="p"){ if (!was) st.news.push({i:e.i,d:e.d,t:e.t}); g[e.i]=e.d; } else g[e.i]=0;
    }
    st.g=g; return st;
  }
  // 숫자 d를 뺀, 내가 채운 칸 수 (지금 판 기준)
  const filledExcept=(puz,g,d)=>{ let n=0; for (let i=0;i<81;i++) if (!puz[i]&&g[i]&&g[i]!==d) n++; return n; };
  // 봉인 숫자가 열렸는가: 기록 중 한 번이라도 조건을 채웠으면 열린 채로 둔다
  function sealOpen(puz,log,c){
    const g=puz.slice(); if (filledExcept(puz,g,c.d)>=c.n) return true;
    for (const e of log||[]){
      if (e.a==="p") g[e.i]=e.d; else if (e.a==="e") g[e.i]=0; else if (e.a==="sub") for (const i of e.bad) g[i]=0; else continue;
      if (filledExcept(puz,g,c.d)>=c.n) return true;
    }
    return false;
  }

  /* 판 도중: 이 행동을 막아야 하면 이유, 아니면 null.
     act: "memo" | "place"(i,d) | "erase"(i) | "undo"(i, 되돌린 뒤 값 v)
     P: {puz, g, log, cond} */
  function blocks(P,act,i,d){
    const C=P.cond||[]; if (!C.length) return null;
    const st=walk(P.puz,P.log);
    for (const c of C){
      if (c.k==="noMemo" && act==="memo") return "이 비무는 메모 없이 한다";
      if (c.k==="fixMax"){
        const removes=(act==="erase"&&P.g[i])||(act==="place"&&P.g[i]&&P.g[i]!==d)||(act==="undo"&&P.g[i]&&P.g[i]!==d);
        if (removes && st.fixes>=c.n) return c.n?"고치기 "+c.n+"번을 다 썼다":"이 비무는 한 번 놓은 숫자를 고칠 수 없다";
      }
      if (c.k==="startRows" && (act==="place"||act==="undo") && d && !P.g[i] && st.news.length<c.n && c.rows.indexOf(ROW(i))<0)
        return "처음 "+c.n+"수는 "+rowsName(c.rows)+" 둔다 ("+(c.n-st.news.length)+"수 남음)";
      if (c.k==="digitSeal" && (act==="place"||act==="undo") && d===c.d && !sealOpen(P.puz,P.log,c))
        return "숫자 "+c.d+TOPIC[c.d]+" 다른 칸 "+c.n+"개를 채운 뒤에 쓸 수 있다 (지금 "+filledExcept(P.puz,P.g,c.d)+"칸)";
    }
    return null;
  }
  /* 판 도중 머리줄에 보일 짧은 상태 */
  function status(P){
    const C=P.cond||[]; if (!C.length) return "";
    const st=walk(P.puz,P.log), out=[];
    for (const c of C){
      if (c.k==="noMemo") out.push("메모 없이");
      if (c.k==="fixMax") out.push(c.n?"고치기 "+Math.max(0,c.n-st.fixes)+"번 남음":"고치기 없음");
      if (c.k==="startRows" && st.news.length<c.n) out.push(rowsName(c.rows).replace("에","")+" "+(c.n-st.news.length)+"수 더");
      if (c.k==="digitSeal") out.push(sealOpen(P.puz,P.log,c)?c.d+" 열림":c.d+" 봉인 "+filledExcept(P.puz,P.g,c.d)+"/"+c.n);
      if (c.k==="keepBoxes") out.push("표시 구역 중 "+c.need+"곳 필요");
      if (c.k==="perfect") out.push("틀린 숫자 없이");
    }
    return out.join(" · ");
  }
  /* 끝난 뒤: 조건을 지켰는가. v는 VERDICT.judge 결과(구역 소유, slips 등) */
  function check(C,puz,sol,log,v){
    const fails=[]; if (!C||!C.length) return {ok:true,fails};
    const st=walk(puz,log);
    for (const c of C){
      if (c.k==="noMemo" && st.memos) fails.push({c,why:"메모 "+st.memos+"번"});
      if (c.k==="fixMax" && st.fixes>c.n) fails.push({c,why:"고치기 "+st.fixes+"번"});
      if (c.k==="startRows"){ const bad=st.news.slice(0,c.n).filter(x=>c.rows.indexOf(ROW(x.i))<0); if (bad.length) fails.push({c,why:"줄 밖에 먼저 둔 수 "+bad.length}); }
      if (c.k==="digitSeal"){
        const g=puz.slice(); let early=0;
        for (const e of log){ if (e.a==="p"){ if (e.d===c.d && filledExcept(puz,g,c.d)<c.n && !sealOpenAt(puz,log,c,e)) early++; g[e.i]=e.d; } else if (e.a==="e") g[e.i]=0; else if (e.a==="sub") for (const i of e.bad) g[i]=0; }
        if (early) fails.push({c,why:"봉인 전에 놓은 "+c.d+" "+early+"번"});
      }
      if (c.k==="keepBoxes"){ const own=v&&v.boxes?c.boxes.filter(b=>v.boxes[b]&&v.boxes[b].mine).length:0; if (own<c.need) fails.push({c,why:"표시 구역 "+own+"곳"}); }
      if (c.k==="perfect" && sol){ const slips=log.filter(e=>e.a==="p"&&e.d!==sol[e.i]).length; if (slips) fails.push({c,why:"틀린 숫자 "+slips+"번"}); }
    }
    return {ok:!fails.length,fails};
  }
  function sealOpenAt(puz,log,c,stop){ const k=log.indexOf(stop); return sealOpen(puz,log.slice(0,k),c); }

  /* 퍼즐이 이 조건으로 '찍기 없이' 풀리는가.
     같은 기법 묶음(싱글, 포인팅, 네이키드 페어, X-Wing)으로, 조건이 막는 칸에는 숫자를 놓지 않고 후보만 지운다.
     맞는 숫자를 놓거나 후보를 지우면 정보가 늘기만 하므로(단조), 가능한 수를 모두 써 보는 이 닫힘 계산이
     모든 순서를 탐색한 결과와 같다. 막히면 그 조건으로는 논리 경로가 없다. */
  /* 상대·시뮬레이션용: (칸, 숫자, 지금까지 새로 놓은 수, 판) → 놓아도 되는가 */
  function allowFn(C,puz){
    return (i,d,news,g)=>{
      for (const k of C){
        if (k.k==="startRows" && news<k.n && k.rows.indexOf(ROW(i))<0) return false;
        if (k.k==="digitSeal" && d===k.d && filledExcept(puz,g,k.d)<k.n) return false;
      }
      return true;
    };
  }
  function feasible(puz,C){
    const g=puz.slice(), c=basicCands(g);
    const ok=(i,d,news)=>{
      for (const k of C||[]){
        if (k.k==="startRows" && news<k.n && k.rows.indexOf(ROW(i))<0) return false;
        if (k.k==="digitSeal" && d===k.d && filledExcept(puz,g,k.d)<k.n) return false;
      }
      return true;
    };
    const elim=[SV.pointing,SV.nakedPair,SV.xwing];
    let news=0, guard=0, first=null;
    while (g.indexOf(0)>=0 && guard++<900){
      const opts=RIVAL.singles(g,c).filter(o=>ok(o.i,o.d,news));
      if (first===null) first=opts.length;
      if (opts.length){ const o=opts[0]; SV.applyStep(g,c,{k:"naked",cell:o.i,d:o.d}); news++; continue; }
      let s=null; for (const f of elim){ s=f(g,c); if (s) break; }
      if (!s) return {ok:false,stuck:news,first};
      SV.applyStep(g,c,s);
    }
    return {ok:g.indexOf(0)<0,stuck:null,first};
  }
  return {name,walk,blocks,status,check,feasible,allowFn,rowsName,sealOpen};
})();
if (typeof module!=="undefined") module.exports=COND;
