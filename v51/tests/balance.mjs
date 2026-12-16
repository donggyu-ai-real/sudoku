// 밸런스 시뮬레이션 (회귀 검사가 아니다): node tests/balance.mjs [퍼즐 수=200] [sel=focus]
// 새 퍼즐을 만들어 나루의 주인 구역전을 분석한다. 결과는 매번 조금씩 달라지며, 사람의 승률이 아니라 논리 풀이 모형의 결과다.
import fs from 'fs'; import vm from 'vm'; import path from 'path';
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const ctx={console,Math,JSON}; vm.createContext(ctx);
for (const f of ['engine/core.js','engine/rules.js','duel/rival.js','duel/verdict.js','world/data.js'])
  vm.runInContext(fs.readFileSync(path.join(root,'src',f),'utf8').replace(/^if \(typeof module.*$/m,''),ctx);
const {SV,RULES,RIVAL,VERDICT,WORLD}=ctx;
const N=+(process.argv[2]||200), sel=process.argv[3]||WORLD.FOES.ferry.sel;
const F=Object.assign({},WORLD.FOES.ferry,{sel});
const q=(a,p)=>{ const s=a.slice().sort((x,y)=>x-y); return s[Math.min(s.length-1,Math.floor(p*s.length))]; };
const pct=x=>(x*100).toFixed(0)+'%';
const P={'위쪽부터':{sel:'focus',order:[0,1,2,3,4,5,6,7,8]},'가까운 칸부터':{sel:'sweep'},'아무 데나':{sel:'plain'},'숫자 하나씩':{sel:'digit'},'아래부터(그와 같은 순서)':{sel:'focus',order:[6,7,8,3,4,5,0,1,2]}};
const firsts=[],gaps=[],late=[],spreads=[],winsBy={},mineBy={},boxRank=Array(9).fill(0); let comeback=0, contested=0;
for (const k in P){ winsBy[k]={0.9:0,1:0,1.1:0}; mineBy[k]=[]; }
for (let n=0;n<N;n++){
  const r=RULES.genLevel(2), par=RULES.parOf(r.puz,2), pl=RIVAL.plan(r.puz,F,par);
  const t=pl.boxAt.slice().sort((a,b)=>a-b), end=pl.end;
  firsts.push(t[0]/end); gaps.push((t[1]-t[0])/end); late.push(t.filter(x=>x>end*.7).length); spreads.push((t[8]-t[0])/end);
  [...pl.boxAt.keys()].sort((a,b)=>pl.boxAt[a]-pl.boxAt[b]).forEach((b,i)=>boxRank[b]+=i/N);
  for (const k in P) for (const f of [0.9,1,1.1]){
    const me=RIVAL.plan(r.puz,Object.assign({tempo:[1,1,1],pace:pl.pace*f,seed:5},P[k]),par);
    const L=me.ticks.map(x=>({t:x.t,a:'p',i:x.i,d:x.d})); L.push({t:me.end,a:'end'});
    const v=VERDICT.judge('zone',r.puz,r.sol,L,pl,{strict:true});
    if (v.win) winsBy[k][f]++; if (f===1) mineBy[k].push(v.mine);
    if (f===1 && k==='가까운 칸부터'){ // 같은 실력에서 역전: 중간(그의 50% 시점)에 지고 있다가 이긴 경우
      const half=end*.5, meAt=v.r.at.filter(x=>x!==null&&x<=half).length, him=pl.boxAt.filter(x=>x<=half).length;
      if (meAt<him && v.win) comeback++; if (Math.abs(v.mine-(9-v.mine))<=1) contested++; }
  }
}
const out=[];
out.push(`# 구역전 밸런스 시뮬레이션 (나루의 주인, 성향 ${sel}, 새 퍼즐 ${N}개)`,'',
`시간은 그의 완주 시각을 1로 둔 비율.`,'',
`| 지표 | 중앙값 | 10% | 90% |`,`|---|---|---|---|`,
`| 첫 구역 완성 | ${pct(q(firsts,.5))} | ${pct(q(firsts,.1))} | ${pct(q(firsts,.9))} |`,
`| 첫→둘째 구역 간격 | ${pct(q(gaps,.5))} | ${pct(q(gaps,.1))} | ${pct(q(gaps,.9))} |`,
`| 첫→마지막 구역 폭 | ${pct(q(spreads,.5))} | ${pct(q(spreads,.1))} | ${pct(q(spreads,.9))} |`,
`| 70% 이후에 끝내는 구역 수 | ${q(late,.5)} | ${q(late,.1)} | ${q(late,.9)} |`,'',
`구역별 평균 완성 순위(0=가장 먼저): ${boxRank.map((x,b)=>(b+1)+'번 '+x.toFixed(1)).join(' · ')}`,'',
`| 고르는 성향 | 10% 빠르게 | 같은 속도 | 10% 느리게 | 같은 속도에서 가져간 구역(중앙값) |`,`|---|---|---|---|---|`);
for (const k in P) out.push(`| ${k} | ${pct(winsBy[k][0.9]/N)} | ${pct(winsBy[k][1]/N)} | ${pct(winsBy[k][1.1]/N)} | ${q(mineBy[k],.5)} |`);
out.push('',`같은 속도·가까운 칸부터: 그의 절반 시점에 구역 수가 뒤졌다가 이긴 판 ${pct(comeback/N)}, 4:5 또는 5:4 접전 ${pct(contested/N)}`);
console.log(out.join('\n'));
