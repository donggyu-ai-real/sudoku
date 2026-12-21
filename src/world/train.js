/* 사부 수련 (순수 함수) — 연속 수련.
   v51: 장면을 미리 뽑아 두지 않는다. 한 판 위에서 플레이어가 놓은 수가 그대로 남고, 다음 수는 바뀐 판에서 찾는다.
   - 같은 칸·같은 답은 한 번 놓이면 판에 남으므로 다시 낼 수 없다(반복 입력으로 통과 불가).
   - 그 순간 논리로 확정되는 칸(숨은 싱글·네이키드 싱글)이면 어느 것이든 인정한다.
   - kind 가 요구하는 국면이 아니면 사부가 쉬운 칸(숨은 싱글)을 대신 채워 그런 국면까지 판을 넘긴다(auto).
     그런 국면이 더 없으면 새 퍼즐로 넘어간다. 한 수련 안에서 쓴 퍼즐은 다시 쓰지 않는다.
   kind: any   아무 확정 칸
         deep  박스 숨은 싱글이 하나도 없는 국면 (행·열 또는 하나만 남은 칸)
         naked 숨은 싱글이 아예 없는 국면 (후보를 좁혀야만 함) — 심검 고급 국면 시험
         box   정한 구역 하나를 끝까지 채우기 — 구역 선점 연습 */
var TRAIN=(function(){
  "use strict";
  const {basicCands,BOX}=SV;
  const movesOf=g=>RIVAL.singles(g,basicCands(g));
  function fits(s,mv){
    if (!mv.length) return false;
    if (s.kind==="deep") return !mv.some(m=>m.k==="hb");
    if (s.kind==="naked") return mv.every(m=>m.k==="nk");
    if (s.kind==="box") return mv.some(m=>BOX(m.i)===s.box);
    return true;
  }
  const key=p=>p.join("");
  function rndOf(seed){ let x=(seed>>>0)||1; return ()=>((x=Math.imul(x^x>>>15,2246822507)+0x6d2b79f5>>>0)/4294967296); }
  /* 판을 요구 국면까지 넘긴다. 성공하면 true. 사부가 채운 칸은 s.auto 에 남는다 */
  function settle(s){
    s.auto=[];
    for (let guard=0; guard<90; guard++){
      if (s.g.indexOf(0)<0) return false;
      if (s.kind==="box" && s.g.every((v,i)=>BOX(i)!==s.box||v)) return false;
      const mv=movesOf(s.g);
      if (fits(s,mv)) return true;
      if (!mv.length) return false;   // 싱글이 없는 판(고급 기법 필요)은 수련에 쓰지 않는다
      // 사부가 대신 놓는 수: 구역 연습이면 구역 밖, 아니면 박스 숨은 싱글을 먼저
      let pool=s.kind==="box"?mv.filter(m=>BOX(m.i)!==s.box):mv.filter(m=>m.k==="hb");
      if (!pool.length) pool=mv.filter(m=>m.k!=="nk"); if (!pool.length) pool=mv;
      const m=pool[(s.rnd()*pool.length)|0]; s.g[m.i]=m.d; s.auto.push(m.i);
    }
    return false;
  }
  /* 새 퍼즐을 펼친다. 'any' 는 판의 1/4쯤 진행된 곳에서 시작해 너무 쉬운 첫 수를 피한다 */
  function load(s,gen){
    for (let t=0;t<12;t++){
      const pz=gen(); if (!pz || s.used.has(key(pz.puz))) continue;
      s.used.add(key(pz.puz)); s.puz=pz.puz; s.sol=pz.sol; s.g=pz.puz.slice(); s.mine=[];
      const empties=s.g.filter(v=>!v).length;
      if (s.kind==="any"){ for (let k=0;k<empties*.25;k++){ const mv=movesOf(s.g); if(!mv.length) break; const m=mv[(s.rnd()*mv.length)|0]; s.g[m.i]=m.d; } }
      if (s.kind==="box"){
        const cand=[0,1,2,3,4,5,6,7,8].filter(b=>{ const e=s.g.filter((v,i)=>BOX(i)===b&&!v).length; return e>=3&&e<=6; });
        if (!cand.length) continue;
        s.box=cand[(s.rnd()*cand.length)|0]; s.count=s.g.filter((v,i)=>BOX(i)===s.box&&!v).length;
      }
      s.fresh=true;
      if (settle(s)) return true;
    }
    return false;
  }
  function start(spec,gen,seed){
    const s={kind:spec.kind||"any",count:spec.count,n:0,done:false,used:new Set(),rnd:rndOf(seed||Date.now()),steps:[],box:null,auto:[],mine:[],puzzles:0};
    if (!load(s,gen)) { s.done=true; s.broken=true; } else s.puzzles=1;
    return s;
  }
  // 이 판에서 (i,d)가 지금 확정되는 수인가 (구역 연습이면 그 구역 안이어야 함)
  function check(s,i,d){
    if (!s||s.done||s.g[i]) return false;
    if (s.kind==="box" && BOX(i)!==s.box) return false;
    return movesOf(s.g).some(m=>m.i===i&&m.d===d);
  }
  // 맞힌 수를 판에 남기고 다음 국면으로. 국면이 더 없으면 새 퍼즐
  function apply(s,i,d,gen){
    const mv=movesOf(s.g), m=mv.find(x=>x.i===i&&x.d===d);
    s.steps.push({i,d,k:m?m.k:"?",kinds:[...new Set(mv.map(x=>x.k))],p:s.puzzles});
    s.g[i]=d; s.mine.push(i); s.n++; s.fresh=false;
    if (s.n>=s.count){ s.done=true; return s; }
    if (!settle(s)){ if (s.kind==="box"){ s.done=true; if (s.g.some((v,i)=>BOX(i)===s.box&&!v)) s.broken=true; return s; } if (load(s,gen)) s.puzzles++; else { s.done=true; s.broken=true; } }
    return s;
  }
  // 풀이 근거 한 줄 (실패 뒤나 맞힌 뒤에 보여준다)
  const iga=d=>d+([0,1,3,6,7,8].indexOf(d%10)>=0?"이":"가");   // 숫자 뒤 조사: 1(일)이 · 2(이)가
  function why(g,i,d){
    const m=movesOf(g).find(x=>x.i===i&&x.d===d); if (!m) return "";
    const r=(i/9|0)+1, c=i%9+1, b=BOX(i)+1;
    if (m.k==="hb") return b+"번 구역에서 "+iga(d)+" 들어갈 수 있는 칸은 여기 하나뿐이다.";
    if (m.k==="hl"){
      const rowOnly=SV.UNITS.some(u=>u.t==="row"&&u.cells.indexOf(i)>=0&&u.cells.filter(j=>!g[j]&&(basicCands(g)[j]&(1<<d))).length===1);
      return (rowOnly?r+"행":c+"열")+"에서 "+iga(d)+" 들어갈 수 있는 칸은 여기 하나뿐이다.";
    }
    return r+"행 "+c+"열은 같은 행·열·구역에 있는 숫자를 지우면 "+d+" 하나만 남는다.";
  }
  function pass(spec,sec,miss,done){ return done && sec<=spec.limit && miss<=spec.miss; }
  // 옛 이름 호환: 장면 하나(g)에서의 확정 수
  const movesOfScene=sc=>movesOf(sc.g);
  function valid(sc,i,d){ return !sc.g[i] && movesOf(sc.g).some(m=>m.i===i&&m.d===d); }
  return {start,check,apply,why,pass,movesOf:movesOfScene,moves:movesOf,valid,fits,settle,rndOf};
})();
