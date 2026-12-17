// 심화 비무·사범 시험 밸런스 (회귀 검사가 아님): node tools/deep-sim.mjs [새 퍼즐 수]
// 플레이어 모형: 맞는 숫자만 두는 논리 풀이. 속도는 '이 판 보통 풀이 시간'에 대한 배율 p (p×기준 시간에 끝남).
import {load,ENGINE,root} from './ctx.mjs'; import fs from 'fs';
const X=load(ENGINE.concat(process.argv[3]?[]:[]));
const {RULES,RIVAL,VERDICT,WORLD,BOUT,COND}=X;
const N=+(process.argv[2]||0);
const bank=JSON.parse(fs.readFileSync(root+'/tests/fixtures/puzzles-l2.json','utf8')).map(x=>({puz:[...x.puz].map(Number),sol:[...x.sol].map(Number)}))
  .concat(Array.from({length:N},()=>X.RULES.genLevel(2)));
const out=[]; const pct=(a,b)=>b?Math.round(100*a/b)+'%':'—';
const med=a=>{ const s=a.slice().sort((x,y)=>x-y); return s.length?s[Math.floor(s.length/2)]:null; };
out.push('# 심화 비무·사범 시험 밸런스',`- 퍼즐: 고정 40${N?' + 새 '+N:''} = ${bank.length}판`,'- 플레이어 모형은 틀리지 않고 메모 효과도 없다. 메모 없이·고치기 제한·완벽 조건이 사람에게 주는 어려움은 이 표에 나오지 않는다.','- p: 플레이어가 끝내는 시각 = 이 판 보통 풀이 시간 × p (작을수록 빠름)','');
const tiers=(id)=>WORLD.TIERS[id]?WORLD.TIERS[id]:EXTRA[id];
// v52-b 확정 전 후보값은 이 표에서 조정한다 (확정되면 data.js 로 옮김)
const EXTRA=globalThis.EXTRA||{};

// ── 추월전: 외팔 검객 기본·심화, 사범 시험(쾌검)
const SHAPES={'고른 걸음':[1,1,1],'늦게 붙는':[1.35,1,.75],'일찍 달리는':[.75,1,1.3]};
const PS=[.62,.66,.70,.74,.78,.82];
function raceRows(label,spec){
  const rows=[], meta={pace:null,mark:[]};
  for (const sh in SHAPES){
    const w=PS.map(()=>0);
    for (const pz of bank){
      const b=BOUT.make(spec,pz); if (!b) continue; meta.pace=b.foe.pace; meta.tempo=b.foe.tempo;
      if (sh==='고른 걸음') meta.mark.push(VERDICT.rivalMarks(b.plan)[0]/b.par);
      PS.forEach((p,k)=>{ const me=RIVAL.plan(pz.puz,{tempo:SHAPES[sh],pace:p,seed:5,sel:'sweep'},b.par);
        const L=me.ticks.map(x=>({t:x.t,a:'p',i:x.i,d:x.d})).concat([{t:me.end,a:'end'}]);
        if (VERDICT.judge('race',pz.puz,pz.sol,L,b.plan,b.opt).win) w[k]++; });
    }
    rows.push(`| ${label} | ${sh} | ${w.map(x=>pct(x,bank.length)).join(' | ')} |`);
  }
  return {rows,meta};
}
out.push('## 추월전','',`| 단계 | 플레이어 걸음 | ${PS.map(p=>'p='+p).join(' | ')} |`,`|---|---|${PS.map(()=>'---').join('|')}|`);
const RS=[['외팔 검객 (기본)',{kind:'foe',id:'oneArm'}],['외팔 1단 첫 기세',{kind:'deep',id:'oneArm',tier:1}],['외팔 2단 빈 소매',{kind:'deep',id:'oneArm',tier:2}],['외팔 3단 외팔의 끝',{kind:'deep',id:'oneArm',tier:3}],['사범 시험 (쾌검)',{kind:'exam',school:'kwae'}]];
const meta=[];
for (const [l,s] of RS){ const r=raceRows(l,s); out.push(...r.rows); meta.push([l,r.meta]); }
out.push('','| 단계 | 그가 끝내는 시각 (기준 시간 대비) | 걸음 [앞·가운데·뒤] | 처음 3분의 1 도달 (중앙) |','|---|---|---|---|');
for (const [l,m] of meta) out.push(`| ${l} | ×${m.pace} | ${JSON.stringify(m.tempo)} | ×${med(m.mark).toFixed(2)} |`);
out.push('');

// ── 정확성 비무: 제한 시간과 조건 비용
function cleanRow(label,spec){
  let ok=0, ratio=[], lim=null;
  for (const pz of bank){
    const b=BOUT.make(spec,pz); if (!b) continue; ok++; lim=b.foe.pace;
    const seal=b.opt.cond.filter(c=>c.k==='digitSeal');
    if (seal.length){ const a=RIVAL.plan(pz.puz,{pace:1,seed:5,sel:'plain'},b.par), c=RIVAL.plan(pz.puz,{pace:1,seed:5,sel:'plain',cond:seal},b.par); ratio.push(a.k/c.k); }
  }
  return `| ${label} | ×${lim} | ${pct(ok,bank.length)} | ${ratio.length?'×'+med(ratio).toFixed(2):'—'} |`;
}
out.push('## 정확성 비무','','| 단계 | 제한 (기준 시간 대비) | 조건을 만족하는 퍼즐 | 봉인 때문에 늘어나는 풀이 비용 (중앙) |','|---|---|---|---|');
out.push(cleanRow('검은 삿갓 (기본)',{kind:'foe',id:'blackHat'}));
if (tiers('blackHat')) for (let t=1;t<=3;t++) out.push(cleanRow('검은 삿갓 '+t+'단 '+tiers('blackHat')[t].n,{kind:'deep',id:'blackHat',tier:t}));
out.push(cleanRow('사범 시험 (정검)',{kind:'exam',school:'jeong'}),'');

// ── 구역전
const STRAT={'위쪽부터':{sel:'focus',order:[0,1,2,3,4,5,6,7,8]},'가까운 칸부터':{sel:'sweep'},'아래부터':{sel:'focus',order:[6,7,8,3,4,5,0,1,2]}};
function zoneRow(label,spec,extra){
  const res={};
  for (const k in STRAT) for (const f of [.9,1,1.1]){
    let w=0;
    for (const pz of bank){
      const par=RULES.parOf(pz.puz,2);
      let st=Object.assign({tempo:[1,1,1],seed:5},STRAT[k]);
      let declared=null;
      if (extra==='small'){ const em=b=>pz.puz.filter((v,i)=>!v&&X.SV.BOX(i)===b).length; declared=[0,1,2,3,4,5,6,7,8].filter(b=>em(b)>0).sort((a,b)=>em(a)-em(b)||a-b).slice(0,3); st={tempo:[1,1,1],seed:5,sel:'focus',order:declared.concat([0,1,2,3,4,5,6,7,8].filter(x=>declared.indexOf(x)<0))}; }
      if (extra==='declare'){ const pre=RIVAL.plan(pz.puz,Object.assign({pace:1},st),par); declared=pre.boxAt.map((t,b)=>[t,b]).filter(x=>x[0]>0).sort((a,b)=>a[0]-b[0]).slice(0,3).map(x=>x[1]); }
      const b=BOUT.make(Object.assign({declared},spec),pz); if (!b) continue;
      if (extra==='steal') st={tempo:[1,1,1],seed:5,sel:'focus',order:b.keep.boxes.concat([0,1,2,3,4,5,6,7,8].filter(x=>b.keep.boxes.indexOf(x)<0))};
      const me=RIVAL.plan(pz.puz,Object.assign({pace:WORLD.FOES.ferry.pace*f},st),par);
      const L=me.ticks.map(x=>({t:x.t,a:'p',i:x.i,d:x.d})).concat([{t:me.end,a:'end'}]);
      if (VERDICT.judge('zone',pz.puz,pz.sol,L,b.plan,Object.assign({strict:true},b.opt)).win) w++;
    }
    res[k+f]=w;
  }
  const nm=k=>extra==='steal'?'그의 구역부터':extra==='small'?'빈칸 적은 구역 셋을 골라 먼저':k;
  return Object.keys(STRAT).map(k=>`| ${label} | ${nm(k)} | ${pct(res[k+.9],bank.length)} | ${pct(res[k+1],bank.length)} | ${pct(res[k+1.1],bank.length)} |`).filter((x,i)=>(extra!=='steal'&&extra!=='small')||i===0);
}
out.push('## 구역전','','플레이어 속도는 기본 나루의 주인(×0.86) 기준.','','| 단계 | 플레이어 전략 | 10% 빠르게 | 같은 속도 | 10% 느리게 |','|---|---|---|---|---|');
out.push(...zoneRow('나루의 주인 (기본)',{kind:'foe',id:'ferry'}));
if (tiers('ferry')){
  out.push(...zoneRow('1단 '+tiers('ferry')[1].n,{kind:'deep',id:'ferry',tier:1}));
  out.push(...zoneRow('2단 '+tiers('ferry')[2].n+' (내가 먼저 끝낼 구역 셋을 고름)',{kind:'deep',id:'ferry',tier:2},'declare'));
  out.push(...zoneRow('2단 '+tiers('ferry')[2].n,{kind:'deep',id:'ferry',tier:2},'small'));
  out.push(...zoneRow('3단 '+tiers('ferry')[3].n,{kind:'deep',id:'ferry',tier:3}));
  out.push(...zoneRow('3단 '+tiers('ferry')[3].n,{kind:'deep',id:'ferry',tier:3},'steal'));
}
console.log(out.join('\n'));
