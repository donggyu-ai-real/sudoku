// 오늘의 방문객 퍼즐 묶음 생성·검증: node tools/daily.mjs [판 수=400]
//   → assets/daily/l2.json (저장소에 고정, build.py 가 번들에 넣는다)
//   → docs/qa/visitor-puzzles.md (손님별 적합 판 수와 제외 사유)
// 한 번 만들면 다시 돌리지 않는다(지난 날짜의 판이 바뀌지 않게). 검증만 다시 하려면 --check
import {load,ENGINE,root} from './ctx.mjs'; import fs from 'fs';
const X=load(ENGINE); const {SV,RULES,RIVAL,VERDICT,COND,BOUT,VISIT}=X;
const N=+(process.argv.find(a=>/^\d+$/.test(a))||400), CHECK=process.argv.includes('--check');
const out=root+'/assets/daily/l2.json';
const fixed=new Set(JSON.parse(fs.readFileSync(root+'/tests/fixtures/puzzles-l2.json','utf8')).map(x=>x.puz));
const str=a=>a.join('');
// 공통 검증: 해 하나, 찍기 없이(기법 풀이) 끝까지, 난이도 2, v41 체감 난이도 범위
function common(puz,sol){
  const why=[];
  if (SV.countSolutions(puz.slice(),2)!==1) why.push('해가 하나가 아님');
  const r=SV.rateDetail(puz); if (r.lv!==2) why.push('난이도 판정 '+r.lv);
  const e=RULES.hEffort(puz).cost, band=RULES.EFF[2]; if (e<band.lo||e>band.hi) why.push('체감 난이도 '+e.toFixed(1));
  const g=puz.slice(), c=SV.basicCands(g); let guard=0; while (g.indexOf(0)>=0&&guard++<700){ const s=SV.nextStep(g,c); if (!s) break; SV.applyStep(g,c,s); }
  if (g.indexOf(0)>=0) why.push('찍기 없이 안 풀림'); else if (str(g)!==str(sol)) why.push('풀이와 답이 다름');
  if (fixed.has(str(puz))) why.push('검사용 고정 판과 같음');
  return why;
}
// 손님별 적합성: 이유 목록(비면 적합)
function fit(id,pz){
  const v=VISIT.V[id], why=[];
  const b=BOUT.make({kind:'visit',id},pz);
  if (!b){ why.push(id==='v_twins'?'지킬 구역(빈칸 4개 이상) 셋이 없음':'조건으로 찍기 없는 경로 없음'); return why; }
  if (!b.plan.ok) why.push('손님 자신이 조건을 지키며 끝까지 못 풂');
  if (id==='v_courier'){ const f=COND.feasible(pz.puz,b.opt.cond); if (f.first<2) why.push('첫 수에 고를 칸이 '+f.first+'개'); }
  if (id==='v_twins'){
    const st={tempo:[1,1,1],seed:5,sel:'focus',order:b.keep.boxes.concat([0,1,2,3,4,5,6,7,8].filter(x=>b.keep.boxes.indexOf(x)<0))};
    const me=RIVAL.plan(pz.puz,Object.assign({pace:b.foe.pace*.95},st),b.par);
    const L=me.ticks.map(x=>({t:x.t,a:'p',i:x.i,d:x.d})).concat([{t:me.end,a:'end'}]);
    if (!VERDICT.judge('zone',pz.puz,pz.sol,L,b.plan,Object.assign({strict:true},b.opt)).win) why.push('그들의 구역을 노리는 모형이 5% 빨라도 짐');
  }
  return why;
}
let bank;
if (CHECK || fs.existsSync(out)){
  bank=JSON.parse(fs.readFileSync(out,'utf8'));
  if (!CHECK){ console.log('이미 있음: '+out+' (다시 만들지 않음. 검증만: --check)'); }
} else {
  const seen=new Set(), p=[]; let tries=0, rej={};
  while (p.length<N && tries<N*6){ tries++;
    const r=RULES.genLevel(2), k=str(r.puz); if (seen.has(k)) { rej['중복']=(rej['중복']||0)+1; continue; } seen.add(k);
    const w=common(r.puz,r.sol); if (w.length){ w.forEach(x=>rej[x]=(rej[x]||0)+1); continue; }
    p.push(k+str(r.sol)); if (p.length%50===0) console.error(p.length);
  }
  bank={v:1,n:p.length,made:'2026-12-17',p,gen:{tries,rej}};
}
// 검증과 손님별 표
const ok={}, rej={}; for (const id of VISIT.ROSTER){ ok[id]=[]; rej[id]={}; }
let commonBad=0;
bank.p.forEach((s,i)=>{
  const pz={puz:[...s.slice(0,81)].map(Number),sol:[...s.slice(81)].map(Number)};
  if (common(pz.puz,pz.sol).length){ commonBad++; return; }
  for (const id of VISIT.ROSTER){ const w=fit(id,pz); if (w.length) w.forEach(x=>rej[id][x]=(rej[id][x]||0)+1); else ok[id].push(i); }
});
bank.ok=ok;
fs.mkdirSync(root+'/assets/daily',{recursive:true});
fs.writeFileSync(out,JSON.stringify(bank));
const md=['# 오늘의 방문객 퍼즐 검증','',`- 묶음: ${bank.n}판 (assets/daily/l2.json, ${bank.made} 생성, 고정)`,
  bank.gen?`- 만들 때 버린 판: ${bank.gen.tries-bank.n}판 / ${bank.gen.tries}판 시도 — `+Object.entries(bank.gen.rej).map(([k,v])=>k+' '+v).join(', '):'',
  `- 공통 검증(해 하나 · 찍기 없이 풀림 · 난이도 2 · v41 체감 난이도 59~66 · 검사용 고정 판과 다름): ${bank.n-commonBad}/${bank.n} 통과`,
  '- 손님 조건 검증은 docs/V52-CONTENT.md 4절. 조건 판정과 막기는 정답을 보지 않는다(위치·행동·채운 칸 수).','',
  '| 손님 | 조건 | 적합한 판 | 제외 | 제외 사유 |','|---|---|---|---|---|'];
for (const id of VISIT.ROSTER){ const v=VISIT.V[id]; const c=v.cond.map(c=>COND.name(c)).concat(v.hide?['구역 정보 비공개']:[]).join(' · ')||'없음';
  md.push(`| ${v.n} | ${c} | ${ok[id].length} | ${bank.n-ok[id].length} | ${Object.entries(rej[id]).map(([k,n])=>k+' '+n).join(', ')||'—'} |`); }
md.push('','적합한 판이 아닌 판은 그 손님에게 내지 않는다. 게임도 손님을 배정할 때 조건 경로를 한 번 더 검증한다.');
fs.writeFileSync(root+'/docs/qa/visitor-puzzles.md',md.filter(x=>x!=='').join('\n').replace('\n| 손님','\n\n| 손님')+'\n');
console.log(md.join('\n'));
