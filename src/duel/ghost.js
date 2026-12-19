/* v52-d 과거의 나와 대결 (순수 함수).
   - 그림자 = 저장된 판 기록 그대로. 놓고 지운 순서와 시간을 따른다.
     추월전 진행은 '그 시각까지 한 번이라도 채웠던 칸 수의 최댓값'으로 센다(지웠다 다시 채운 칸을 두 번 세지 않게).
   - 비교의 중심은 막혔던 순간: 그때 몇 칸째에서 얼마나 멈췄고, 이번엔 같은 칸 수에서 얼마나 걸렸는가.
   - 같은 퍼즐을 다시 푸는 것이라 공식 실력 평가·내공에서 뺀다. */
var GHOST=(function(){
  "use strict";
  const MIN=25, AFK=150;
  // 기록을 따라가며 시각별 채운 칸 수
  function track(puz,log){
    const g=puz.slice(), out=[]; let n=0;
    for (const e of log){
      if (e.a==="p"){ if (!g[e.i]) n++; g[e.i]=e.d; }
      else if (e.a==="e"){ if (g[e.i]) n--; g[e.i]=0; }
      else if (e.a==="sub"){ for (const i of e.bad){ if (g[i]) n--; g[i]=0; } }
      else continue;
      out.push({t:e.t,n,e});
    }
    return out;
  }
  /* RIVAL.plan 과 같은 모양: 추월전 판정·머리줄이 그대로 돈다 */
  function fromLog(puz,log){
    const tr=track(puz,log), ticks=[]; let mx=0;
    for (const s of tr) if (s.n>mx){ mx=s.n; ticks.push({t:s.t,i:s.e.i,d:s.e.d,k:"ghost"}); }
    const end=(log.find(e=>e.a==="end")||log[log.length-1]).t;
    return {ok:true,ticks,boxAt:Array(9).fill(null),end,pace:1,par:null,k:1,ghost:1};
  }
  /* 막힘: 다음 숫자를 놓기까지 MIN초 이상. 그 사이 메모·지우기 없이 AFK초를 넘기면 자리 비움으로 뺀다 */
  function stalls(puz,log){
    const tr=track(puz,log), out=[]; let last=0, lastN=0, act=0;
    for (const e of log){
      if (e.a==="n"||e.a==="e"){ act=1; continue; }
      if (e.a!=="p") continue;
      const gap=e.t-last;
      if (gap>=MIN && !(gap>AFK && !act)) out.push({at:last,gap,filled:lastN,next:{i:e.i,d:e.d,t:e.t}});
      last=e.t; act=0; const s=tr.find(x=>x.e===e); lastN=s?s.n:lastN;
    }
    return out.sort((a,b)=>b.gap-a.gap);
  }
  /* 그때의 막힘마다 이번 판의 같은 자리 */
  function compare(puz,past,now){
    const P=stalls(puz,past).slice(0,3), tr=track(puz,now);
    return P.map(s=>{
      const k=tr.findIndex(x=>x.n>=s.filled&&(s.filled>0||true)), reach=k>=0?tr[k].t:null;
      let gapNow=null; if (k>=0){ const nx=tr.slice(k+1).find(x=>x.e.a==="p"); if (nx) gapNow=nx.t-tr[k].t; }
      const cell=now.find(e=>e.a==="p"&&e.i===s.next.i&&e.d===s.next.d);
      return {filled:s.filled,then:{at:s.at,gap:s.gap},now:{at:reach,gap:gapNow},cell:{i:s.next.i,d:s.next.d,then:s.next.t,now:cell?cell.t:null}};
    });
  }
  /* 구간 비교: 처음 20칸 / 가운데 / 마지막 10칸에 걸린 시간 */
  function splits(puz,log){
    const tr=track(puz,log), empt=puz.filter(v=>!v).length, at=n=>{ const x=tr.find(s=>s.n>=n); return x?x.t:null; };
    const end=(log.find(e=>e.a==="end")||{}).t, a=at(Math.min(20,empt)), b=at(Math.max(0,empt-10));
    return {first:a,mid:a!=null&&b!=null?b-a:null,last:b!=null&&end!=null?end-b:null,end};
  }
  /* 저장본은 문제만 있다. 답은 다시 풀어서 구한다(기법 풀이 → 안 되면 백트래킹) */
  function solve(puz){
    const g=puz.slice(), c=SV.basicCands(g); let guard=0;
    while (g.indexOf(0)>=0 && guard++<700){ const s=SV.nextStep(g,c); if (!s) break; SV.applyStep(g,c,s); }
    if (g.indexOf(0)<0) return g;
    const h=g.slice();
    const bt=()=>{ let best=-1,bm=0,bc=10; for (let i=0;i<81;i++){ if (h[i]) continue; const m=SV.candOf(h,i), n=SV.pc(m); if (!n) return false; if (n<bc){ bc=n; best=i; bm=m; } }
      if (best<0) return true; for (const d of SV.digitsOf(bm)){ h[best]=d; if (bt()) return true; } h[best]=0; return false; };
    return bt()?h:null;
  }
  return {MIN,AFK,track,fromLog,stalls,compare,splits,solve};
})();
if (typeof module!=="undefined") module.exports=GHOST;
