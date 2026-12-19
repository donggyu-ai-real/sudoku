/* 상대의 가상 풀이 기록 (순수 함수).
   - 정답표를 보지 않는다. 지금 판에서 논리로 확정되는 칸(숨은 싱글·네이키드 싱글)만 놓는다.
     싱글이 없으면 v41 core 의 nextStep(포인팅·페어·X-Wing)으로 후보를 지우고 그 시간도 든다.
   - 여러 칸이 동시에 확정될 때 무엇을 먼저 놓을지는 상대의 성향(sel)이 정한다. 동점은 판+상대 해시로 고정.
   - 한 수의 비용 = 기법 비용 × 진행 구간 템포 × ±15% 고정 흔들림. 마지막에 총합이 '기준 시간 × pace'가 되도록 맞춘다.
   - 같은 판, 같은 상대면 언제나 같은 기록. 재도전이나 패배 횟수로 몰래 바뀌지 않는다. */
var RIVAL=(function(){
  "use strict";
  const {BOX,ROW,COL,UNITS,digitsOf,basicCands,pc}=SV;
  function h32(){ let h=2166136261>>>0; for (const x of arguments){ h^=(x|0); h=Math.imul(h,16777619)>>>0; } h^=h>>>15; h=Math.imul(h,2246822507)>>>0; h^=h>>>13; h=Math.imul(h,3266489909)>>>0; h^=h>>>16; return h>>>0; }
  const KCOST={hb:1, hl:1.6, nk:2.3, pointing:4, pair:6, xwing:9};
  function singles(g,c){
    const m=new Map();
    for (const u of UNITS) for (let d=1;d<=9;d++){
      if (u.cells.some(i=>g[i]===d)) continue;
      const cs=u.cells.filter(i=>!g[i]&&(c[i]&(1<<d)));
      if (cs.length!==1) continue;
      const key=cs[0]*10+d, k=u.t==="box"?"hb":"hl", o=m.get(key);
      if (!o || (o.k!=="hb" && k==="hb")) m.set(key,{i:cs[0],d,k});
    }
    for (let i=0;i<81;i++) if (!g[i] && pc(c[i])===1){ const d=digitsOf(c[i])[0], key=i*10+d; if (!m.has(key)) m.set(key,{i,d,k:"nk"}); }
    return [...m.values()];
  }
  // 성향별 고르기. st: 상대가 지금까지 들고 다니는 상태
  const SEL={
    // 손이 가는 대로 가까운 칸부터 쓸어 간다. 박스 안 숨은 싱글을 먼저 본다.
    sweep(opts,st,salt){
      const near=o=>st.last<0?0:Math.abs(ROW(o.i)-ROW(st.last))+Math.abs(COL(o.i)-COL(st.last));
      return pick(opts,o=>(o.k==="hb"?0:o.k==="hl"?6:10)+near(o),salt);
    },
    // 숫자 하나를 정하고 그 숫자를 다 놓을 때까지 따라간다.
    digit(opts,st,salt){
      if (!opts.some(o=>o.d===st.dg)){ const cnt={}; opts.forEach(o=>cnt[o.d]=(cnt[o.d]||0)+1); st.dg=+Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]||a-b)[0]; }
      return pick(opts,o=>(o.d===st.dg?0:20)+(o.k==="hb"?0:o.k==="hl"?1:2),salt);
    },
    // 정해 둔 구역 순서대로 구역을 끝내러 간다.
    focus(opts,st,salt,g){
      const rank=b=>{ const r=st.order.indexOf(b); return r<0?9:r; };
      const open=st.order.filter(b=>g.some((v,i)=>!v&&BOX(i)===b));
      const cur=open[0];
      return pick(opts,o=>(BOX(o.i)===cur?0:10+rank(BOX(o.i))*3)+(o.k==="hb"?0:1),salt);
    },
    /* v51: 목표 구역을 정하고, 그 구역 안의 확정 칸을 먼저, 없으면 그 구역의 빈칸 후보를 지워 주는 수를 먼저 놓는다.
       고르는 대상은 언제나 지금 확정되는 칸뿐이다(정답표를 보지 않음). */
    target(opts,st,salt,g){
      const open=st.order.filter(b=>g.some((v,i)=>!v&&BOX(i)===b)), cur=open[0];
      if (cur===undefined) return pick(opts,()=>0,salt);
      const c=basicCands(g), empt=[]; for (let i=0;i<81;i++) if (!g[i]&&BOX(i)===cur) empt.push(i);
      const help=o=>empt.reduce((n,j)=>n+((ROW(j)===ROW(o.i)||COL(j)===COL(o.i))&&(c[j]&(1<<o.d))?1:0),0);
      const rank=b=>{ const r=st.order.indexOf(b); return r<0?9:r; };
      return pick(opts,o=>BOX(o.i)===cur?(o.k==="hb"?0:1):(help(o)>0?4-Math.min(2,help(o)):12+rank(BOX(o.i))*2),salt);
    },
    plain(opts,st,salt){ return pick(opts,()=>0,salt); }
  };
  function pick(opts,cost,salt){
    let best=null,bc=1e9,bh=0;
    for (const o of opts){ const c=cost(o), h=h32(salt,o.i,o.d); if (c<bc||(c===bc&&h<bh)){ best=o; bc=c; bh=h; } }
    return best;
  }
  // tempo: [초반, 중반, 후반] 배율. 진행률 0→1 사이를 직선으로 잇는다.
  function tempoAt(tp,f){ return f<.5 ? tp[0]+(tp[1]-tp[0])*(f/.5) : tp[1]+(tp[2]-tp[1])*((f-.5)/.5); }
  function plan(puz,foe,par){
    const g=puz.slice(), c=basicCands(g), empties=puz.filter(v=>!v).length;
    const seedP=puz.reduce((a,d,i)=>h32(a,d,i),7), salt0=h32(seedP,foe.seed||1);
    const st={last:-1,dg:0,order:(foe.order||[4,0,1,2,3,5,6,7,8]).slice()};
    const allow=foe.cond&&foe.cond.length&&typeof COND!=="undefined"?COND.allowFn(foe.cond,puz):null;
    const raw=[]; let placed=0, guard=0;
    while (g.indexOf(0)>=0 && guard++<400){
      const all=singles(g,c), opts=allow?all.filter(o=>allow(o.i,o.d,placed,g)):all, f=placed/empties, tm=tempoAt(foe.tempo||[1,1,1],f), jit=.85+.3*(h32(salt0,guard)/4294967296);
      if (!opts.length){
        // v52: 조건 때문에 놓을 수 없으면 후보만 지운다 (조건이 없으면 v51과 같은 경로)
        const s=allow?[SV.pointing,SV.nakedPair,SV.xwing].reduce((r,fn)=>r||fn(g,c),null):SV.nextStep(g,c); if (!s) break;
        SV.applyStep(g,c,s); raw.push({cost:(KCOST[s.k]||5)*tm*jit, k:s.k, i:-1, d:0}); continue;
      }
      const o=(SEL[foe.sel]||SEL.plain)(opts,st,h32(salt0,placed),g);
      const scarce=opts.length<=2?.9:0;
      SV.applyStep(g,c,{k:"naked",cell:o.i,d:o.d}); st.last=o.i; placed++;
      raw.push({cost:(KCOST[o.k]+scarce)*tm*jit, k:o.k, i:o.i, d:o.d});
    }
    const ok=g.indexOf(0)<0, sum=raw.reduce((a,r)=>a+r.cost,0), end=par*foe.pace, k=end/sum;
    let t=0; const ticks=[], boxAt=Array(9).fill(null), left=Array(9).fill(0);
    puz.forEach((v,i)=>{ if(!v) left[BOX(i)]++; });
    for (const r of raw){ t+=r.cost*k; if (r.i<0) continue; const tt=Math.round(t*1000)/1000; ticks.push({t:tt,i:r.i,d:r.d,k:r.k}); const b=BOX(r.i); if(--left[b]===0) boxAt[b]=tt; }
    left.forEach((n,b)=>{ if(n===0&&boxAt[b]===null) boxAt[b]=0; }); // 처음부터 찬 구역
    return {ok, ticks, boxAt, end:Math.round(end*1000)/1000, pace:foe.pace, par, k};
  }
  // sec 초에 상대가 몇 칸을 채웠나 / 어떤 구역을 끝냈나
  /* 복기용: 이 국면에서 상대가 다음 확정 칸을 찾는 데 드는 가상 시간(초). 같은 비용 모형, 가장 쉬운 수 기준 */
  function stepSec(g,foe,pl,empties){
    const opts=singles(g,basicCands(g)); if (!opts.length||!pl||!pl.k) return null;
    const left=g.filter(v=>!v).length, f=empties?1-left/empties:.5, tm=tempoAt(foe.tempo||[1,1,1],f);
    const cost=Math.min(...opts.map(o=>KCOST[o.k]))+(opts.length<=2?.9:0);
    return Math.max(1,Math.round(cost*tm*pl.k));
  }
  function at(pl,sec){ let n=0; while(n<pl.ticks.length && pl.ticks[n].t<=sec) n++; return n; }
  function boxesDone(pl,sec){ return pl.boxAt.map(t=>t!==null&&t<=sec); }
  return {plan,at,boxesDone,singles,h32,tempoAt,stepSec};
})();
