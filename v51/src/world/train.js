/* 사부 수련 "한 수 찾기" (순수 함수). 복기 비무와 같은 틀: 판 중간 장면에서 지금 확정되는 칸을 찾는다.
   정답은 하나가 아니다. 그 순간 논리로 확정되는 칸(숨은 싱글·네이키드 싱글)이면 어느 것이든 인정한다. */
var TRAIN=(function(){
  "use strict";
  const {basicCands}=SV;
  /* 문제 하나를 논리로 풀어 가며 중간 장면을 뽑는다.
     kind: any   아무 장면
           deep  박스 숨은 싱글이 하나도 없는 장면 (행·열이나 하나만 남은 칸으로 찾아야 함)
           naked 숨은 싱글이 아예 없는 장면 (후보를 좁혀 하나만 남는 칸을 찾아야만 함) — 심검 고급 국면 시험
     naked 는 숨은 싱글을 먼저 쓰며 나아가야 그런 장면에 닿는다. 보통 난이도 30판에서 판마다 평균 1.2번, 모든 판에 한 번 이상 있었다. */
  function scenes(puz,sol,count,kind,rnd){
    rnd=rnd||Math.random;
    const out=[], g=puz.slice(), c=basicCands(g), empties=puz.filter(v=>!v).length;
    const states=[];
    let guard=0;
    while (g.indexOf(0)>=0 && guard++<200){
      const opts=RIVAL.singles(g,c);
      if (!opts.length){ const s=SV.nextStep(g,c); if(!s) break; SV.applyStep(g,c,s); continue; }
      const filled=empties-g.filter(v=>!v).length;
      const vis=RIVAL.singles(g,basicCands(g));
      if (kind==="naked"){ if (vis.length && vis.every(o=>o.k==="nk")) states.push({g:g.slice(),n:vis.length}); }
      else if (filled>empties*.15 && filled<empties*.85){
        const deep=!vis.some(o=>o.k==="hb");
        if (vis.length && (kind!=="deep"||deep)) states.push({g:g.slice(),n:vis.length});
      }
      const hid=opts.filter(o=>o.k!=="nk"), pool=kind==="naked"&&hid.length?hid:opts;
      const o=pool[(rnd()*pool.length)|0];
      SV.applyStep(g,c,{k:"naked",cell:o.i,d:o.d});
    }
    // 고르게 퍼진 장면을 고른다
    if (!states.length) return out;
    const step=Math.max(1,Math.floor(states.length/count));
    for (let k=0;k<states.length && out.length<count;k+=step) out.push({g:states[k].g, puz, sol});
    return out;
  }
  // 이 장면에서 (i,d)가 지금 확정되는 수인가
  function valid(scene,i,d){
    if (scene.g[i]) return false;
    const c=basicCands(scene.g);
    return RIVAL.singles(scene.g,c).some(o=>o.i===i&&o.d===d);
  }
  function movesOf(scene){ return RIVAL.singles(scene.g,basicCands(scene.g)); }
  // 수련 결과 판정
  function pass(spec,sec,miss,done){ return done && sec<=spec.limit && miss<=spec.miss; }
  return {scenes,valid,movesOf,pass};
})();
