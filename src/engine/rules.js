/* 채점·기준 시간·문제 생성: v41 00-base.js / 01-play.js 의 식을 그대로 옮김.
   바뀐 점은 전역 P 대신 값을 인자로 받는 것뿐. tests/pure.mjs 가 v41 원본 함수와 결과를 대조한다. */
var RULES=(function(){
  "use strict";
  const {UNITS,digitsOf,basicCands}=SV;
  const PAR={1:360,2:480,3:600,4:900,5:1320};
  const LVCFG={1:{r:1,c:38},2:{r:2,c:34,maxN:3},3:{r:2,c:30},4:{r:3,c:26}};
  const EFF={2:{lo:59,hi:66,med:63},3:{lo:67,hi:74,med:70.5}};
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
  // v41 parNow(): 체감 난이도로 기준 시간을 0.9~1.15배 조정
  function parOf(puz,L){
    const e=EFF[L]; if (!e||!puz) return PAR[L];
    const v=hEffort(puz);
    return Math.round(PAR[L]*Math.max(.9,Math.min(1.15,v.cost/e.med)));
  }
  function genLevel(L){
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
  function gradeOf(t){ return t>=95?"S":t>=85?"A":t>=70?"B":t>=55?"C":"D"; }
  // v41 scoreGame()과 같은 식. s={sec,par,rev,mis,casual,hints,used}
  function score(s){
    const par=s.par, r=s.sec/par;
    const time = r<=0.6 ? 40 : r>=2 ? 5 : Math.round(40-(r-0.6)/1.4*35);
    const pen = s.casual ? s.mis : (s.rev||0);
    const acc = Math.max(0,30-pen*8);
    const u=s.used||{}, cuts=[];
    let ind=30;
    if (s.hints){ const c=Math.min(30,s.hints*6); ind-=c; cuts.push("힌트 "+s.hints+"번 −"+c); }
    if (u.fill){ ind-=8; cuts.push("후보 채우기 −8"); }
    if (u.auto){ const c=Math.min(10,u.auto); ind-=c; cuts.push("메모 자동 입력 "+u.auto+"번 −"+c); }
    if (u.peek){ const c=Math.min(10,u.peek*2); ind-=c; cuts.push("칸 후보 보기 "+u.peek+"번 −"+c); }
    if (u.pos){ ind-=8; cuts.push("숫자 위치 보기 −8"); }
    if (u.coach){ const c=Math.min(12,u.coach*2); ind-=c; cuts.push("코치 귀띔 "+u.coach+"번 −"+c); }
    if (u.chk){ const c=Math.min(6,u.chk*2); ind-=c; cuts.push("틀린 게 있는지 확인 "+u.chk+"번 −"+c); }
    if (u.contra){ const c=Math.min(9,u.contra*3); ind-=c; cuts.push("모순 짚어주기 "+u.contra+"번 −"+c); }
    ind=Math.max(0,ind);
    const total=time+acc+ind;
    return {time,acc,ind,total,grade:gradeOf(total),par,cuts};
  }
  // 점수 35(시간)를 받으려면 기준 시간의 몇 배 안에 끝내야 하나: 역산용
  const secForTime=(par,pts)=>par*(0.6+(40-pts+0.5)/35*1.4);
  /* v54.1 기록 인정 기준 (자유 스도쿠·비무 공통): 사람 손으로 보기 어려운 입력은 공식 기록·레이팅·내공에서 뺀다.
     ms: 숫자를 놓은 시각들(밀리초), sec: 걸린 시간, par: 기준 시간.
     놓은 수가 15개 이상이고, 연달은 입력의 80% 이상이 0.6초 안이고, 전체가 기준 시간의 4분의 1도 안 걸렸을 때만 뺀다.
     빠르게 잘 푸는 판(한 칸 1초 남짓, 기준 시간 절반)은 걸리지 않는다. */
  function hollow(ms,sec,par){
    if (!ms||ms.length<15||!par) return false;
    let fast=0; for (let k=1;k<ms.length;k++) if (ms[k]-ms[k-1]<600) fast++;
    return fast/(ms.length-1)>=.8 && sec<par*.25;
  }
  return {PAR,LVCFG,EFF,hEffort,parOf,genLevel,gradeOf,score,secForTime,hollow};
})();
