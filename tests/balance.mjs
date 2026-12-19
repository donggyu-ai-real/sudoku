// 구역전 밸런스 시뮬레이션 (회귀 검사가 아니다)
//   node tests/balance.mjs            고정 퍼즐 40개(tests/fixtures/puzzles-l2.json)
//   node tests/balance.mjs 200        새 보통 퍼즐 200개 (실행마다 달라진다)
// 논리 풀이 모형끼리의 결과다. 사람의 승률이 아니다. 모형은 맞는 숫자만 두고 지우지 않는다.
// 구역 소유는 게임과 같은 함수로 센다: VERDICT.replay(그 시각까지의 기록) → VERDICT.zoneLive.
// (v51 첫 판은 "각자 완성한 구역 수"를 비교해, 둘 다 끝낸 구역을 양쪽에 한 번씩 셌다. 그 계산은 버렸다.)
import fs from 'fs'; import vm from 'vm'; import path from 'path';
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const ctx={console,Math,JSON}; vm.createContext(ctx);
for (const f of ['engine/core.js','engine/rules.js','duel/rival.js','duel/verdict.js','world/data.js'])
  vm.runInContext(fs.readFileSync(path.join(root,'src',f),'utf8').replace(/^if \(typeof module.*$/m,''),ctx);
const {RULES,RIVAL,VERDICT,WORLD}=ctx;

const num=Number(process.argv[2]||0);
if (!Number.isInteger(num)||num<0) throw Error('퍼즐 수는 0 이상의 정수');
const bank=num?Array.from({length:num},()=>RULES.genLevel(2))
  :JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/puzzles-l2.json'),'utf8')).map(x=>({puz:[...x.puz].map(Number),sol:[...x.sol].map(Number)}));
const N=bank.length;
const P={'위쪽부터':{sel:'focus',order:[0,1,2,3,4,5,6,7,8]},'가까운 칸부터':{sel:'sweep'},'아무 데나':{sel:'plain'},'숫자 하나씩':{sel:'digit'},'아래부터':{sel:'focus',order:[6,7,8,3,4,5,0,1,2]}};
const SELS=['target','focus'];   // target = v51 나루의 주인, focus = v50.4
const pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'—';
const med=a=>{ if(!a.length) return null; const s=a.slice().sort((x,y)=>x-y); return s[Math.floor(s.length/2)]; };
const fr=x=>x===null?'—':Math.round(x*100)+'%';
const sec=x=>x===null?'—':Math.round(x)+'초';

// 한 판: 실제 게임과 같은 방식으로 시각별 소유를 계산
function live(puz,L,pl,t){
  const r=VERDICT.replay(puz,null,L.filter(e=>e.t<=t));
  const z=VERDICT.zoneLive(r.at,pl,t,r.lost); return [z.filter(x=>x===1).length,z.filter(x=>x===-1).length];
}
function oneGame(r,pl,strat,f){
  const par=RULES.parOf(r.puz,2);
  const me=RIVAL.plan(r.puz,Object.assign({tempo:[1,1,1],pace:pl.pace*f,seed:5},strat),par);
  const L=me.ticks.map(x=>({t:x.t,a:'p',i:x.i,d:x.d}));
  const v=VERDICT.judge('zone',r.puz,r.sol,L.concat([{t:me.end,a:'end'}]),pl,{strict:true});
  // 구역별 소유가 정해지는 시각: 내가 먼저면 내 완성 시각, 아니면 그의 완성 시각 (zoneLive와 같은 기준)
  const ev=v.r.at.map((t,b)=>{ const h=pl.boxAt[b]; return t!==null&&t<h?{t,who:1,b,gap:h-t}:{t:h,who:-1,b,gap:t===null?null:t-h}; }).sort((a,b)=>a.t-b.t);
  // 같은 시각의 사건을 묶어 실제로 화면에 존재한 상태만 본다
  const times=[...new Set(ev.map(e=>e.t))].sort((a,b)=>a-b);
  let s44=null, e44=null, fifth=null, decider=null;
  for (let k=0;k<times.length;k++){
    const [m,h]=live(r.puz,L,pl,times[k]);
    if (m===4&&h===4&&s44===null){ s44=times[k]; e44=times[k+1]!==undefined?times[k+1]:null; }
    if (fifth===null&&(m>=5||h>=5)){ fifth={t:times[k],who:m>=5?1:-1}; decider=ev.filter(e=>e.t===times[k]); }
  }
  const half=pl.end/2, [hm,hh]=live(r.puz,L,pl,half);
  return {win:v.win,mine:v.mine,behind:hm<hh,ahead:hm>hh,s44,e44,fifth,decider,end:pl.end};
}

const out=[];
out.push(`# 구역전 밸런스 시뮬레이션`,'',
`- 퍼즐: ${num?'새 보통 퍼즐 '+N+'개 (실행마다 달라짐)':'고정 보통 퍼즐 '+N+'개 (tests/fixtures/puzzles-l2.json)'}`,
`- 나루의 주인: target(v51)과 focus(v50.4)를 같은 퍼즐로 비교`,
`- 플레이어 모형: 맞는 숫자만 두고 지우지 않는 논리 풀이. 사람 기록이 아니다.`,
`- 구역 소유: VERDICT.replay + VERDICT.zoneLive (게임 화면과 같은 계산)`,
`- 시각은 그의 완주 시각을 100%로 둔 비율`,'');

// 1. 그의 구역 완성 분포 (현재 성향)
{ const F=WORLD.FOES.ferry, firsts=[],late=[],spread=[];
  for (const r of bank){ const pl=RIVAL.plan(r.puz,F,RULES.parOf(r.puz,2)), t=pl.boxAt.slice().sort((a,b)=>a-b);
    firsts.push(t[0]/pl.end); late.push(t.filter(x=>x>pl.end*.7).length); spread.push((t[8]-t[0])/pl.end); }
  out.push(`## 나루의 주인(${F.sel})의 구역 완성`,'',`| 지표 | 중앙값 |`,`|---|---|`,
    `| 첫 구역 완성 | ${fr(med(firsts))} |`,`| 첫→마지막 구역 폭 | ${fr(med(spread))} |`,`| 70% 이후에 완성하는 구역 수 | ${med(late)} |`,''); }

// 2. 승률 (속도별)
out.push(`## 승률`,'',`| 상대 성향 | 플레이어 모형 | 10% 빠르게 | 같은 속도 | 10% 느리게 |`,`|---|---|---|---|---|`);
const same={};
for (const sel of SELS){
  const F=Object.assign({},WORLD.FOES.ferry,{sel});
  const plans=bank.map(r=>RIVAL.plan(r.puz,F,RULES.parOf(r.puz,2)));
  for (const k in P){
    const w={}; for (const f of [0.9,1,1.1]){ const res=bank.map((r,i)=>oneGame(r,plans[i],P[k],f)); w[f]=res.filter(x=>x.win).length; if (f===1) same[sel+'|'+k]=res; }
    out.push(`| ${sel} | ${k} | ${pct(w[0.9],N)} | ${pct(w[1],N)} | ${pct(w[1.1],N)} |`);
  }
}
out.push('');

// 3. 역전과 접전 (같은 속도)
out.push(`## 역전과 접전 (같은 속도)`,'',
`- 중반 열세: 그의 완주 시각 50%에 화면의 소유 구역 수가 그보다 적음`,
`- 역전승(전체): 중반 열세였다가 이긴 판 / 전체 판`,
`- 역전승(열세 중): 중반 열세였다가 이긴 판 / 중반 열세 판`,
`- 4:4 도달: 화면에 실제로 4 대 4가 나타난 판 (마지막 두 구역이 같은 순간 정해진 판은 제외)`,
`- 4:4 유지: 4 대 4가 된 뒤 마지막 구역이 정해지기까지 (그의 완주 시각 대비 · 초)`,
`- 다섯째 구역: 어느 쪽이든 다섯째 구역을 가져가 승부가 정해진 시각`,
`- 결정 구역 시각 차이: 다섯째 구역에서 두 사람의 완성 시각 차이 (작을수록 아슬아슬)`,'',
`| 상대 | 플레이어 모형 | 승 | 중반 열세 | 역전승(전체) | 역전승(열세 중) | 중반 우세→패 | 5:4 승 | 4:5 패 | 4:4 도달 | 4:4 유지(중앙) | 다섯째 구역(중앙) | 결정 구역 차이(중앙) |`,
`|---|---|---|---|---|---|---|---|---|---|---|---|---|`);
for (const sel of SELS) for (const k in P){
  const R=same[sel+'|'+k];
  const win=R.filter(x=>x.win).length, behind=R.filter(x=>x.behind), flip=behind.filter(x=>x.win).length;
  const lostLead=R.filter(x=>x.ahead&&!x.win).length;
  const w54=R.filter(x=>x.mine===5).length, l45=R.filter(x=>x.mine===4).length;
  const t44=R.filter(x=>x.s44!==null);
  const hold=t44.filter(x=>x.e44!==null).map(x=>(x.e44-x.s44)/x.end), holdS=t44.filter(x=>x.e44!==null).map(x=>x.e44-x.s44);
  const fifth=R.filter(x=>x.fifth).map(x=>x.fifth.t/x.end);
  const dg=R.map(x=>x.decider&&x.decider.length===1&&x.decider[0].gap!==null?Math.abs(x.decider[0].gap):null).filter(x=>x!==null);
  out.push(`| ${sel} | ${k} | ${pct(win,N)} | ${behind.length} | ${flip} (${pct(flip,N)}) | ${pct(flip,behind.length)} | ${lostLead} | ${w54} | ${l45} | ${t44.length} (${pct(t44.length,N)}) | ${fr(med(hold))} · ${sec(med(holdS))} | ${fr(med(fifth))} | ${sec(med(dg))} |`);
}
out.push('','v51 첫 보고서의 "역전 2%"는 둘 다 끝낸 구역을 양쪽에 셌던 잘못된 중반 집계에서 나온 값이다. 이 표가 그 값을 대신한다.');
console.log(out.join('\n'));
