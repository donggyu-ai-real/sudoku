/* 복기 비무 (순수 함수): 플레이 기록에서 실제로 오래 막혔던 국면을 찾는다.
   - 두 번의 숫자 놓기 사이가 MIN초 이상 벌어진 곳.
   - 그 순간 판에 놓인 내 숫자가 모두 맞아야 한다(오답 때문에 모순된 판은 제외).
   - 그 판에 논리로 확정되는 칸(싱글)이 하나 이상 있어야 한다(고급 기법이 필요한 곳은 제외).
   - AFK초가 넘는데 그동안 메모·지우기가 한 번도 없었다면 자리 비움으로 보고 제외.
     (화면을 떠나 있던 시간은 판 시계가 멈춰 있어 애초에 들어오지 않는다.)
   원래 내가 놓은 답이나 정답 칸은 저장하지 않는다. 판(g)만 남긴다. */
var REVIEW=(function(){
  "use strict";
  const MIN=25, AFK=150;
  function find(puz,sol,log){
    const g=puz.slice(), out=[]; let last=0, act=0;
    for (const e of log){
      if (e.a==="n"||e.a==="e"){ act++; if (e.a==="e") g[e.i]=0; continue; }
      if (e.a==="sub"){ (e.bad||[]).forEach(i=>g[i]=0); last=e.t; act=0; continue; }
      if (e.a!=="p") continue;
      const gap=e.t-last;
      if (gap>=MIN && !(gap>AFK && act===0)){
        const ok=g.every((v,i)=>!v||v===sol[i]), mv=RIVAL.singles(g,SV.basicCands(g));
        if (ok && mv.length && g.indexOf(0)>=0) out.push({at:last,gap,g:g.slice(),act,moves:mv.length});
      }
      g[e.i]=e.d; last=e.t; act=0;
    }
    return out.sort((a,b)=>b.gap-a.gap);
  }
  const idOf=g=>{ let h=2166136261>>>0; for (const v of g){ h^=v; h=Math.imul(h,16777619)>>>0; } return h.toString(36); };
  // 판정: 이 국면에서 (i,d)가 지금 확정되는 수인가
  const check=(g,i,d)=>!g[i]&&RIVAL.singles(g,SV.basicCands(g)).some(m=>m.i===i&&m.d===d);
  return {find,idOf,check,MIN,AFK};
})();
