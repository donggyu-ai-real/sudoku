// v52.1 회귀 검사: node tests/v521.mjs
// ① 같은 판 반복 내공 ② 경기 분석(MATCH) ③ 완승 정의 통일
import fs from 'fs'; import vm from 'vm'; import path from 'path';
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const ctx={console,Math,JSON,Date}; vm.createContext(ctx);
for (const f of ['engine/core.js','engine/rules.js','duel/rival.js','duel/verdict.js','duel/cond.js','world/data.js','duel/bout.js','duel/match.js','world/visitors.js','world/train.js','world/growth.js','world/wardrobe.js'])
  vm.runInContext(fs.readFileSync(path.join(root,'src',f),'utf8').replace(/^if \(typeof module.*$/m,''),ctx);
const {GROW,VERDICT,MATCH,RIVAL,RULES,BOUT,SV}=ctx;
let ok=0,bad=0; const T=(n,c,i)=>{ if (c) ok++; else { bad++; console.log('✗',n,i===undefined?'':JSON.stringify(i)); } };
const bank=JSON.parse(fs.readFileSync(root+'/assets/daily/l2.json','utf8'));
const FIX=JSON.parse(fs.readFileSync(root+'/tests/fixtures/puzzles-l2.json','utf8')).map(x=>({puz:[...x.puz].map(Number),sol:[...x.sol].map(Number)}));

// ── ① GPT 재현: 노파 첫 승리 +8 → 재대결 패배 → 재대결 승리
{ let S=GROW.fresh(); const s=bank.p[0]; S.visit.wait=[{id:'v_tea',day:1,pi:0,puz:s.slice(0,81),sol:s.slice(81),seen:1}];
  const G=(win,score,o)=>Object.assign({kind:'visit',vid:'v_tea',mode:'race',sc:{total:score,grade:score>=90?'S':'A',time:40,acc:40,ind:20},v:{win,perfect:win,rival:{end:500}},sec:250,stalls:0,slips:0,subs:0,today:'2026-12-17',when:5},o||{});
  const run=g=>{ const n0=S.ng, r=GROW.game(S,g); S=r.S; return {d:S.ng-n0,ev:r.ev}; };
  T('노파 첫 승리 100점: 내공 +8년 (기존과 같음)',run(G(true,100)).d===8);
  const day0=S.day;
  let r=run(G(false,92,{rematch:1,today:'2026-12-18'}));
  T('방문록 재대결 패배 92점: 내공 0년 (수정 전 +3년)',r.d===0&&r.ev.some(e=>e.k==='samePuzzle'));
  T('재대결은 오늘 첫 판 보너스를 소비하지 않음',S.day===day0);
  r=run(G(true,100,{rematch:1,today:'2026-12-18'}));
  T('방문록 재대결 승리 100점: 내공 0년 (수정 전 +3년)',r.d===0);
  T('재대결도 기록은 갱신 (전적·최고)',S.visit.book.v_tea.tries===3&&S.visit.book.v_tea.wins===2&&S.visit.book.v_tea.best===100);
  r=run(Object.assign(G(true,80),{vid:'v_monk',kind:'foe',foe:'oneArm',today:'2026-12-18'}));
  T('다른 새 판은 그날 첫 판 보너스를 그대로 받음',r.ev.some(e=>e.k==='ng'&&/오늘 첫 판/.test(e.why)));
}
// ── ① 진 손님과 같은 판으로 거듭 겨루기
{ let S=GROW.fresh(); S.school='jeong'; S.sch.jeong.dan=1; const s=bank.p[1]; S.visit.wait=[{id:'v_monk',day:1,pi:1,puz:s.slice(0,81),sol:s.slice(81),seen:1}];
  const G=(win)=>({kind:'visit',vid:'v_monk',mode:'clean',sc:{total:100,grade:'S',time:40,acc:40,ind:20},v:{win,perfect:win,rival:{end:500}},sec:250,stalls:0,slips:0,subs:0,today:'d1',when:5});
  const g0=S.sch.jeong.goal; const n=[];
  for (let k=0;k<3;k++){ const n0=S.ng; S=GROW.game(S,G(false)).S; n.push(S.ng-n0); }
  T('같은 대기 판 1차 패배는 내공, 2·3차는 0 (수정 전 매번 +3)',n[0]>0&&n[1]===0&&n[2]===0,n);
  T('같은 판 반복은 문파 목표에 들어가지 않음',S.sch.jeong.goal-g0<=1,S.sch.jeong.goal-g0);
  const n0=S.ng, r=GROW.game(S,G(true));
  T('같은 판으로 처음 이기면 손님 첫 승리 3년만',r.S.ng-n0===3&&r.ev.some(e=>e.k==='visitFirst'));
  T('같은 판 반복도 공식 기록 아님·반복 표시',r.S.games.slice(-1)[0].official===false&&r.S.games.slice(-1)[0].same===1);
}
// ── ① 다른 방식 전수: 매번 새 판이면 판마다 기존 규칙, 보너스는 한 번
{ let S=GROW.fresh(); S.foes.oneArm={met:1,tries:1,wins:1,hist:[],firstWin:1,firstS:null,perfect:null,best:80};
  const sc={total:80,grade:'A',time:30,acc:30,ind:20}, G=(kind,o)=>Object.assign({kind,mode:'race',foe:'oneArm',tier:1,sc,v:{win:true,perfect:false,rival:{end:300}},sec:250,stalls:0,slips:1,subs:0,today:'x',when:1},o);
  let a=GROW.game(S,G('deep')); const b=GROW.game(a.S,G('deep',{today:'x'}));
  T('심화 같은 단계 다시: 새 판이라 완주·점수 내공은 있고 단계 보상은 없음',b.S.ng-a.S.ng===3&&!b.ev.some(e=>e.k==='deepClear'));
  const gh=GROW.game(S,G('ghost',{foe:null,today:'y'}));
  T('그림자: 0년·오늘 첫 판 소비 없음',gh.S.ng===S.ng&&gh.S.day===S.day);
}
// ── ③ 완승 정의 통일
{ const pz=FIX[4], par=RULES.parOf(pz.puz,2), pl=RIVAL.plan(pz.puz,{pace:2,tempo:[1,1,1],seed:3,sel:'plain'},par);
  const me=RIVAL.plan(pz.puz,{pace:.5,tempo:[1,1,1],seed:5,sel:'sweep'},par);
  const L=me.ticks.map(x=>({t:x.t,a:'p',i:x.i,d:x.d}));
  const clean=L.concat([{t:me.end,a:'end'}]);
  const i0=L[3].i, wrongD=pz.sol[i0]%9+1;
  const slip=L.slice(0,3).concat([{t:L[3].t-.5,a:'p',i:i0,d:wrongD}],L.slice(3)).concat([{t:me.end,a:'end'}]);
  for (const mode of ['race','zone','clean']){
    const a=VERDICT.judge(mode,pz.puz,pz.sol,clean,pl,{strict:true}), b=VERDICT.judge(mode,pz.puz,pz.sol,slip,pl,{strict:true});
    T(`완승 ${mode}: 틀린 숫자 없이 이기면 완승`,a.win&&a.perfect===true,[a.win,a.perfect]);
    T(`완승 ${mode}: 고쳐서 맞춰도 한 번 틀렸으면 승리지만 완승 아님`,b.win&&b.perfect===false&&b.slipList.length===1,[b.win,b.perfect]);
  }
  const lose=VERDICT.judge('race',pz.puz,pz.sol,clean,RIVAL.plan(pz.puz,{pace:.2,tempo:[1,1,1],seed:3,sel:'plain'},par),{});
  T('지면 완승 아님',!lose.win&&lose.perfect===false);
  const cf=VERDICT.judge('race',pz.puz,pz.sol,[{t:.5,a:'n',i:L[0].i,d:1}].concat(clean),pl,{cond:[{k:'noMemo'}]});
  T('조건 위반으로 지면 완승도 아님',!cf.win&&cf.perfect===false);
}
// ── ② 경기 분석 (MATCH)
{ const pz=FIX[6], em=pz.puz.map((v,i)=>v?-1:i).filter(i=>i>=0), N=em.length, par=RULES.parOf(pz.puz,2);
  // 그의 시간표: 1초에 1칸
  const his=t0=>({ticks:em.map((i,k)=>({t:t0+k,i,d:pz.sol[i]})),end:t0+N-1,boxAt:Array(9).fill(9999)});
  const myLog=times=>em.map((i,k)=>({t:times[k],a:'p',i,d:pz.sol[i]})).concat([{t:times[N-1]+.1,a:'end'}]);
  const A=(log,pl)=>{ const v=VERDICT.judge('race',pz.puz,pz.sol,log,pl,{}); return MATCH.analyze({mode:'race',puz:pz.puz,sol:pz.sol,log,plan:pl,v,opt:{},sec:log[log.length-1].t}); };
  // 그가 먼저 앞서고(처음 20칸 동안 내가 2초에 1칸) 내가 뒤에서 몰아쳐 추월
  const pl=his(1); const tt=em.map((_,k)=>k<20?2+2*k:40+(k-19)*.1);
  let a=A(myLog(tt),pl);
  T('추월승: 최초 선두는 그',a.lead.first==='him',a.lead);
  T('추월승: 마지막 역전은 나',a.lead.lastFlip&&a.lead.lastFlip.to==='me');
  T('추월승: 최대 열세 칸 수 기록',a.lead.maxBehind.n>=10,a.lead.maxBehind);
  T('추월승: 결정적 사건이 "처음부터 앞섰다"가 아님',a.win&&a.key&&a.key.k!=='wire'&&!/처음부터|내주지 않았다/.test(a.key.text),a.key);
  T('추월승: 사건 문장의 칸 수가 계산값과 같음',a.key.text.indexOf(String(a.lead.maxBehind.n))>=0,a.key.text);
  T('최종 시간 차이 = 그의 끝 − 내 끝',Math.abs(a.diff-(pl.end-(tt[N-1]+.1)))<.11,a.diff);
  T('승부 결정 시각 = 내가 끝낸 시각 (이긴 판)',a.decided.by==='me'&&Math.abs(a.decided.t-(tt[N-1]+.1))<.11,a.decided);
  // 처음부터 끝까지 앞섬
  a=A(myLog(em.map((_,k)=>.3+.5*k)),his(1));
  T('독주: 최초 선두 나, 선두 교체 없음, "내주지 않았다"',a.lead.first==='me'&&a.lead.changes.length===0&&a.key.k==='wire',a.key);
  // 순간적인 역전(3초 미만)은 교체로 세지 않음: 나와 그가 같은 속도로 가다가 내가 0.5초만 앞선다
  const pl2=his(0); const t2=em.map((_,k)=>k===15?14.6:k+0.4); // 15번째 칸만 잠깐 앞섬(그 다음 바로 다시 뒤)
  a=A(myLog(t2),pl2);
  T('3초 미만 앞섬은 선두 교체가 아님',a.lead.changes.length===0&&a.lead.first!=='me',a.lead);
  // 동점은 선두를 바꾸지 않음
  const pl3=his(0); const t3=em.map((_,k)=>k<10?k+.5:k); // 앞 10칸은 0.5초 늦음(그가 앞섬), 이후 같은 시각(동점)
  a=A(myLog(t3),pl3);
  T('동점 구간은 직전 선두 유지 (교체 없음)',a.lead.changes.length===0,a.lead);
  // 3분의 1 다툼 패배 시각
  const deep=BOUT.make({kind:'deep',id:'oneArm',tier:1},pz);
  const slow=RIVAL.plan(pz.puz,{tempo:[1.4,1,.7],pace:.7,seed:5,sel:'sweep'},deep.par);
  const L4=slow.ticks.map(x=>({t:x.t,a:'p',i:x.i,d:x.d})).concat([{t:slow.end,a:'end'}]);
  const v4=VERDICT.judge('race',pz.puz,pz.sol,L4,deep.plan,deep.opt);
  const a4=MATCH.analyze({mode:'race',puz:pz.puz,sol:pz.sol,log:L4,plan:deep.plan,v:v4,opt:deep.opt,sec:slow.end});
  T('3분의 1 패배: 결정 시각 = 그가 3분의 1에 닿은 시각',v4.cause==='mid'&&a4.decided.why==='mid'&&Math.abs(a4.decided.t-v4.mid.him)<.11&&a4.key.k==='mid');
  // 구역 소유 변화
  const fz=BOUT.make({kind:'foe',id:'ferry'},pz), mz=RIVAL.plan(pz.puz,{pace:fz.foe.pace*.98,tempo:[1,1,1],seed:5,sel:'focus',order:[0,1,2,3,4,5,6,7,8]},fz.par);
  const LZ=mz.ticks.map(x=>({t:x.t,a:'p',i:x.i,d:x.d})).concat([{t:mz.end,a:'end'}]);
  const vz=VERDICT.judge('zone',pz.puz,pz.sol,LZ,fz.plan,{strict:true}), az=MATCH.analyze({mode:'zone',puz:pz.puz,sol:pz.sol,log:LZ,plan:fz.plan,v:vz,opt:{},sec:mz.end});
  T('구역: 소유 변화 9번, 최종 수가 판정과 같음',az.zone.claims.length===9&&az.zone.final.me===vz.boxes.filter(b=>b.mine).length,az.zone.final);
  T('구역: 다섯째 구역 주인이 승패와 맞음',az.zone.fifth&&(az.zone.fifth.who==='me')===(az.zone.final.me>=5));
  T('구역: 다섯째 구역 시각 차 = |그의 구역 완료 − 내 구역 완료|',az.zone.fifth.gap===Math.round(Math.abs(fz.plan.boxAt[az.zone.fifth.b]-vz.r.at[az.zone.fifth.b])*10)/10,az.zone.fifth);
  // 조건 위반 시각
  const ct=MATCH.condTimes(pz.puz,pz.sol,[{t:3,a:'p',i:em[0],d:pz.sol[em[0]]},{t:7.2,a:'n',i:em[1],d:2}],[{k:'noMemo'}]);
  T('조건 위반 시각: 첫 메모 7.2초',ct.some(x=>x.k==='noMemo'&&x.t===7.2));
  // 저장 요약
  const br=MATCH.brief(a);
  T('저장 요약은 작다 (200바이트 이하)',JSON.stringify(br).length<200,JSON.stringify(br).length);
}
console.log(`\n통과 ${ok} · 실패 ${bad}`); process.exit(bad?1:0);
