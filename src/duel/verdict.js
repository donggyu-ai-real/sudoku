/* 판정 (순수 함수). 화면이 아니라 플레이 기록(log)만 보고 정한다.
   log 한 줄: {t:초, a:"p"|"e"|"sub"|"end", i, d, bad:[칸]}
     p   숫자 놓기(덮어쓰기 포함)   e  지우기
     sub 칸을 다 채웠는데 틀린 칸이 있었던 제출(v41과 같이 그 칸은 지워지고 −8)
     end 다 맞게 끝냄
   판정은 점수(RULES.score)와 따로다.
   정확성 비무: 제출 오답 없이 제한 안이면 승, 틀린 숫자를 한 번도 놓지 않았으면 완승(perfect). 점수는 v41 그대로 매기고, 승패는 아래 규칙으로만 정한다. */
var VERDICT=(function(){
  "use strict";
  const {BOX}=SV;
  // 기록을 다시 돌려서 필요한 값을 모두 뽑는다
  function replay(puz,sol,log){
    const g=puz.slice(), at=Array(9).fill(null), fullAt=[]; let slips=[], subs=[], end=null, filled=puz.filter(v=>v).length;
    const empties=81-filled, marks=[Math.ceil(empties/3),Math.ceil(empties*2/3),empties], markAt=[null,null,null];
    for (let b=0;b<9;b++) if (puz.every((v,i)=>BOX(i)!==b||v)) at[b]=0;
    const lost=new Set();
    for (const e of log){
      if (e.a==="p"||e.a==="e"){
        const was=g[e.i]; g[e.i]=e.a==="p"?e.d:0;
        if (!was && g[e.i]) filled++; if (was && !g[e.i]) filled--;
        if (e.a==="p" && sol && e.d!==sol[e.i]) slips.push({t:e.t,i:e.i,d:e.d});
        const b=BOX(e.i); at[b]=g.every((v,i)=>BOX(i)!==b||v)?e.t:null;
        const n=filled-(81-empties); marks.forEach((m,k)=>{ if(markAt[k]===null && n>=m) markAt[k]=e.t; });
      } else if (e.a==="sub"){
        subs.push({t:e.t,bad:e.bad.slice()});
        for (const i of e.bad){ g[i]=0; filled--; lost.add(BOX(i)); const b=BOX(i); at[b]=null; }
      } else if (e.a==="end") end=e.t;
    }
    return {g,at,slips,subs,end,markAt,lost:[...lost]};
  }
  // 상대 기록에서 같은 진행 지점(1/3, 2/3, 끝)에 닿은 시각
  function rivalMarks(plan){
    const n=plan.ticks.length, m=[Math.ceil(n/3),Math.ceil(n*2/3),n];
    return m.map(k=>k?plan.ticks[k-1].t:0);
  }
  /* mode: race 추월전 | clean 정확성 비무 | zone 구역전
     opt.strict(구역전): true면 제출 오답 한 번에 패배, false면 그 칸이 있던 구역만 잃는다 */
  /* v52: 기본 판정 뒤에 조건과 중간 다툼을 덧붙인다. opt.cond/opt.mid 가 없으면 v51과 같은 결과 */
  function judge(mode,puz,sol,log,plan,opt){
    const out=base(mode,puz,sol,log,plan,opt); opt=opt||{};
    if (mode==="race" && opt.mid){
      const mine=out.r.markAt[0], his=out.rival.marks[0];
      out.mid={me:mine,him:his,ok:mine!==null&&mine<his};
      if (out.win && !out.mid.ok){ out.win=false; out.cause="mid"; }
    }
    if (opt.cond && opt.cond.length && typeof COND!=="undefined"){
      const c=COND.check(opt.cond,puz,sol,log,out); out.cond=c;
      if (out.win && !c.ok){ out.win=false; out.cause="cond"; }
      if (mode==="clean" && c.ok===false) out.perfect=false;
    }
    // v52.1 완승: 모든 방식에서 같은 정의 — 이기고, 틀린 숫자를 한 번도 놓지 않음(직접 고친 것 포함). 점수·등급과는 따로
    if (mode!=="clean") out.perfect=!!out.win && !!out.r && out.r.slips.length===0;
    out.slipList=out.r?out.r.slips.map(x=>({i:x.i,d:x.d,t:x.t})):[];
    if (!out.win) out.perfect=false;
    return out;
  }
  function base(mode,puz,sol,log,plan,opt){
    opt=opt||{}; const r=replay(puz,sol,log), out={mode,win:false,cause:null,r,rival:{end:plan.end,marks:rivalMarks(plan),boxAt:plan.boxAt}};
    const firstSub=r.subs[0]||null;
    if (mode==="race"){
      if (firstSub && firstSub.t<plan.end){ out.cause="submit"; out.at=firstSub.t; return out; }
      if (r.end===null){ out.cause="unfinished"; return out; }
      if (firstSub){ out.cause="slow"; out.gap=r.end-plan.end; return out; }
      out.win=r.end<plan.end; out.gap=r.end-plan.end; if(!out.win) out.cause="slow"; return out;
    }
    if (mode==="clean"){
      out.slips=r.slips.length; out.limit=plan.end;
      if (firstSub){ out.cause="submit"; return out; }
      if (r.end===null){ out.cause="unfinished"; return out; }
      if (r.end>plan.end){ out.cause="slow"; out.gap=r.end-plan.end; return out; }
      // 일반 승리: 제출 오답 없이 제한 안. 완승: 틀린 숫자를 한 번도 놓지 않음(스스로 고친 것 포함)
      out.win=true; out.perfect=r.slips.length===0; return out;
    }
    if (mode==="zone"){
      if (firstSub && opt.strict!==false){ out.cause="submit"; out.boxes=zoneBoxes(r,plan); return out; }
      if (r.end===null){ out.cause="unfinished"; return out; }
      out.boxes=zoneBoxes(r,plan); const n=out.boxes.filter(x=>x.mine).length; out.mine=n;
      out.win=n>=5; if(!out.win) out.cause="zones"; return out;
    }
    out.win=null; return out;
  }
  // 구역마다: 내가 마지막으로 채운 시각 < 상대가 끝낸 시각이면 내 것. 같은 초면 상대 것. 제출 오답이 있던 구역은 잃는다.
  function zoneBoxes(r,plan){
    return r.at.map((t,b)=>({b, me:t, him:plan.boxAt[b], lost:r.lost.indexOf(b)>=0, mine:r.lost.indexOf(b)<0 && t!==null && t<plan.boxAt[b]}));
  }
  // 플레이 중 구역 상태(정답 여부와 무관): 1 선점 · -1 상대 · 0 미정
  function zoneLive(at,plan,sec,lost){
    return at.map((t,b)=>{ if (lost&&lost.indexOf(b)>=0) return -1; const h=plan.boxAt[b];
      if (t!==null && t<h) return 1; if (h<=sec) return -1; return 0; });
  }
  return {replay,judge,zoneLive,rivalMarks};
})();
