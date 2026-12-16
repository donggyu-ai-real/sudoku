// 순수 모듈 검사: node tests/pure.mjs [v41 01-play.js 경로]
import fs from 'fs'; import vm from 'vm'; import path from 'path';
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const ctx={console,Math,JSON}; vm.createContext(ctx);
for (const f of ['engine/core.js','engine/rules.js','duel/rival.js','duel/verdict.js','world/data.js','world/train.js','world/growth.js'])
  vm.runInContext(fs.readFileSync(path.join(root,'src',f),'utf8').replace(/^if \(typeof module.*$/m,''),ctx,{filename:f});
const {SV,RULES,RIVAL,VERDICT,WORLD,TRAIN,GROW}=ctx;
let ok=0,bad=0; const T=(name,cond,info)=>{ if(cond){ok++;} else {bad++; console.log('✗',name,info||'');} };
const solve=p=>{ const g=p.slice(),c=SV.basicCands(g); while(g.includes(0)){ const s=SV.nextStep(g,c); if(!s) return null; SV.applyStep(g,c,s);} return g; };

// 1. 채점: v41 원본 scoreGame 과 같은가
const v41=process.argv[2];
if (v41 && fs.existsSync(v41)){
  const src=fs.readFileSync(v41,'utf8'); const a=src.indexOf('  function scoreGame(){'), b=src.indexOf('  function tipFor(');
  const c2={Math,P:null,MULT:{1:1,2:1,3:1,4:1,5:1},parNow:null}; vm.createContext(c2);
  vm.runInContext('function gradeOf(t){ return t>=95?"S":t>=85?"A":t>=70?"B":t>=55?"C":"D"; }\n'+src.slice(a,b),c2);
  let same=0,n=0;
  for (let k=0;k<3000;k++){
    const par=300+Math.floor(Math.random()*900), sec=Math.floor(Math.random()*par*2.4), rev=Math.floor(Math.random()*5)*(Math.random()<.5);
    const used={}; ['fill','auto','peek','pos','coach','chk','contra'].forEach(x=>{ if(Math.random()<.15) used[x]=1+Math.floor(Math.random()*6); });
    const hints=Math.random()<.2?Math.floor(Math.random()*7):0, casual=Math.random()<.1, mis=Math.floor(Math.random()*4);
    c2.P={sec,rev,used,hints,casual,mis,log:[],level:2}; c2.parNow=()=>par;
    const A=vm.runInContext('scoreGame()',c2), B=RULES.score({sec,par,rev,used,hints,casual,mis});
    n++; if (A.time===B.time&&A.acc===B.acc&&A.ind===B.ind&&A.total===B.total&&A.grade===B.grade&&JSON.stringify(A.cuts)===JSON.stringify(B.cuts)) same++;
  }
  T('v41 scoreGame 과 3000건 일치',same===n,same+'/'+n);
} else console.log('(v41 원본 경로가 없어 채점 대조는 건너뜀)');

// 2. 상대 기록: 정답과 같은 칸만 놓고, 결정적이며, 총합이 기준 시간 × pace
const bank=[]; for (let k=0;k<30;k++){ const r=RULES.genLevel(2); bank.push(r); }
let allOk=true, det=true, endOk=true, focusOk=0;
for (const r of bank){
  const par=RULES.parOf(r.puz,2);
  for (const id in WORLD.FOES){
    const f=WORLD.FOES[id], p1=RIVAL.plan(r.puz,f,par), p2=RIVAL.plan(r.puz,f,par);
    if (!p1.ok || p1.ticks.some(t=>r.sol[t.i]!==t.d) || p1.ticks.length!==r.puz.filter(v=>!v).length) allOk=false;
    if (JSON.stringify(p1)!==JSON.stringify(p2)) det=false;
    if (Math.abs(p1.end-par*f.pace)>0.01 || Math.abs(p1.ticks.at(-1).t-p1.end)>0.01) endOk=false;
    if (id==="ferry"){ const ord=[0,1,2,3,4,5,6,7,8].sort((a,b)=>p1.boxAt[a]-p1.boxAt[b]), rk=b=>ord.indexOf(b); if ((rk(6)+rk(7)+rk(8))<(rk(0)+rk(1)+rk(2))) focusOk++; }
  }
}
T('상대는 정답과 같은 숫자만, 빈칸 수만큼 놓는다',allOk);
T('같은 판 같은 상대 → 같은 기록',det);
T('상대 완주 시각 = 기준 시간 × pace',endOk);
T('나루의 주인은 아래 줄 구역을 위 줄보다 먼저 끝낸다 (30판 중 27판 이상)',focusOk>=27,focusOk);
// 외팔 검객: 초반이 빠르고 후반이 느리다
{ let early=0; for (const r of bank){ const par=RULES.parOf(r.puz,2), p=RIVAL.plan(r.puz,WORLD.FOES.oneArm,par), n=p.ticks.length, m=VERDICT.rivalMarks(p);
    const first=m[0]/(n/3), last=(m[2]-m[1])/(n-Math.ceil(n*2/3)); if (last>first*1.4) early++; }
  T('외팔 검객: 마지막 3분의 1 한 칸당 시간이 처음 3분의 1의 1.4배 이상 (30판 중 27 이상)',early>=27,early); }

// 3. 판정
const r0=bank[0], par0=RULES.parOf(r0.puz,2), emp=[...r0.puz.keys()].filter(i=>!r0.puz[i]);
const mkLog=(order,secs,wrongAt)=>{ const L=[]; order.forEach((i,k)=>{ L.push({t:secs*(k+1)/order.length,a:"p",i,d:wrongAt===k?(r0.sol[i]%9)+1:r0.sol[i]}); }); return L; };
{ const pl=RIVAL.plan(r0.puz,WORLD.FOES.oneArm,par0);
  const L=mkLog(emp,pl.end-1); L.push({t:pl.end-1,a:"end"});
  T('추월전: 1초 먼저 다 맞게 끝내면 승',VERDICT.judge("race",r0.puz,r0.sol,L,pl).win===true);
  const L2=mkLog(emp,pl.end); L2.push({t:pl.end,a:"end"});
  T('추월전: 같은 시각이면 패 (상대 우선)',VERDICT.judge("race",r0.puz,r0.sol,L2,pl).win===false);
  const L3=mkLog(emp,pl.end*.5,3); const bi=emp[3]; L3.push({t:pl.end*.5,a:"sub",bad:[bi]}); L3.push({t:pl.end*.55,a:"p",i:bi,d:r0.sol[bi]}); L3.push({t:pl.end*.55,a:"end"});
  const v3=VERDICT.judge("race",r0.puz,r0.sol,L3,pl); T('추월전: 제출 오답이 있으면 빨라도 패',v3.win===false&&v3.cause==="submit",v3.cause);
}
{ const pl=RIVAL.plan(r0.puz,WORLD.FOES.blackHat,par0);
  const L=mkLog(emp,pl.end*.9); L.push({t:pl.end*.9,a:"end"});
  T('정확성 비무: 고친 적 없이 시간 안이면 승',VERDICT.judge("clean",r0.puz,r0.sol,L,pl).win===true);
  T('정확성 비무: 고친 적이 없으면 완승',VERDICT.judge("clean",r0.puz,r0.sol,L,pl).perfect===true);
  const L2=mkLog(emp,pl.end*.8,5); const bi=emp[5]; L2.push({t:pl.end*.8,a:"p",i:bi,d:r0.sol[bi]}); L2.push({t:pl.end*.8,a:"end"});
  const v=VERDICT.judge("clean",r0.puz,r0.sol,L2,pl); T('정확성 비무: 스스로 고친 숫자 하나 → 승리지만 완승 아님',v.win===true&&v.perfect===false&&v.slips===1,JSON.stringify([v.win,v.perfect]));
  const L4=mkLog(emp,pl.end*1.05); L4.push({t:pl.end*1.05,a:"end"}); T('정확성 비무: 제한 시간을 넘기면 패',VERDICT.judge("clean",r0.puz,r0.sol,L4,pl).cause==="slow");
  const sc=RULES.score({sec:pl.end*.8,par:par0,rev:0,used:{},hints:0}); T('그 판의 점수 정확도는 30 그대로 (스스로 고친 오답 무감점)',sc.acc===30);
}
{ const pl=RIVAL.plan(r0.puz,WORLD.FOES.ferry,par0);
  const byTop=emp.slice().sort((a,b)=>SV.BOX(a)-SV.BOX(b)||a-b);
  // 사람 모형: 논리로 풀리는 칸만 놓되 고르는 성향만 다르다(같은 속도)
  const pr=(sel,order)=>{ let top=0,bot=0; for (const r of bank){ const par=RULES.parOf(r.puz,2), pl2=RIVAL.plan(r.puz,WORLD.FOES.ferry,par);
      const me=RIVAL.plan(r.puz,{sel,order,tempo:[1,1,1],pace:pl2.pace,seed:5},par); const L=me.ticks.map(t=>({t:t.t,a:"p",i:t.i,d:t.d})); L.push({t:me.end,a:"end"});
      top+=VERDICT.judge("zone",r.puz,r.sol,L,pl2,{strict:true}).win?1:0; } return top; };
  const wt=pr("focus",[0,1,2,3,4,5,6,7,8]), wp=pr("plain");
  T('구역전: 같은 속도라도 위쪽부터 가는 쪽이 아무 데나 푸는 쪽보다 훨씬 많이 이긴다 (30판 표본, 두 배 이상·5판 이상 차)',wt>=wp*2&&wt>=wp+5,wt+' vs '+wp);
  const L=mkLog(byTop,pl.end*.7,2); L.push({t:pl.end*.7,a:"sub",bad:[byTop[2]]}); L.push({t:pl.end*.72,a:"p",i:byTop[2],d:r0.sol[byTop[2]]}); L.push({t:pl.end*.72,a:"end"});
  T('구역전 기본: 제출 오답 → 패',VERDICT.judge("zone",r0.puz,r0.sol,L,pl,{strict:true}).cause==="submit");
  const v2=VERDICT.judge("zone",r0.puz,r0.sol,L,pl,{strict:false}); T('구역전 완화: 오답 칸이 있던 구역만 잃는다',v2.boxes[SV.BOX(byTop[2])].mine===false&&v2.boxes[SV.BOX(byTop[2])].lost===true);
  // 칸을 지웠다 다시 채우면 구역 시각이 늦게 바뀐다
  const L3=mkLog(byTop,pl.end*.5); const i0=byTop[0]; L3.push({t:pl.end*.6,a:"e",i:i0}); L3.push({t:pl.end*.99,a:"p",i:i0,d:r0.sol[i0]}); L3.push({t:pl.end*.99,a:"end"});
  const v3=VERDICT.judge("zone",r0.puz,r0.sol,L3,pl,{strict:true}); T('구역전: 고쳐 쓴 구역은 다시 채운 시각으로 판정',Math.abs(v3.boxes[SV.BOX(i0)].me-pl.end*.99)<1e-6);
}
// 4. 구역전 손익 계산 (보고용): 상대 대비 속도 f, 고르는 성향별 승리 판 수
{ const P={'위쪽부터':{sel:'focus',order:[0,1,2,3,4,5,6,7,8]},'가까운 칸부터':{sel:'sweep'},'아무 데나':{sel:'plain'},'아래부터':{sel:'focus',order:[6,7,8,3,4,5,0,1,2]}};
  for (const f of [0.9,1.0,1.1]){ const row=[]; for (const k in P){ let w=0; for (const r of bank){ const par=RULES.parOf(r.puz,2), pl=RIVAL.plan(r.puz,WORLD.FOES.ferry,par);
      const me=RIVAL.plan(r.puz,Object.assign({tempo:[1,1,1],pace:pl.pace*f,seed:5},P[k]),par); const L=me.ticks.map(t=>({t:t.t,a:"p",i:t.i,d:t.d})); L.push({t:me.end,a:"end"});
      w+=VERDICT.judge("zone",r.puz,r.sol,L,pl,{strict:true}).win?1:0; } row.push(k+' '+w+'/'+bank.length); }
    console.log('구역전 · 상대 시간의 '+Math.round(f*100)+'%: '+row.join(' · ')); } }

// 5. 수련 장면: 인정되는 수는 모두 정답과 같다, deep 장면엔 박스 숨은 싱글이 없다
{ let good=true, deepOk=true, cnt=0; for (const r of bank.slice(0,10)){ for (const kind of ['any','deep']){ const sc=TRAIN.scenes(r.puz,r.sol,6,kind);
    for (const s of sc){ cnt++; const mv=TRAIN.movesOf(s); if(!mv.length||mv.some(m=>r.sol[m.i]!==m.d)) good=false; if(kind==='deep'&&mv.some(m=>m.k==='hb')) deepOk=false;
      const m=mv[0]; if(!TRAIN.valid(s,m.i,m.d)) good=false; if(TRAIN.valid(s,m.i,(m.d%9)+1)) good=false; } } }
  T('수련 장면 '+cnt+'개: 확정 수는 정답과 같고 틀린 숫자는 인정 안 함',good);
  { let nk=0, okk=true; for (const r of bank.slice(0,10)){ const sc=TRAIN.scenes(r.puz,r.sol,3,'naked'); for (const s of sc){ nk++; const mv=TRAIN.movesOf(s); if (!mv.length||mv.some(m=>m.k!=='nk'||r.sol[m.i]!==m.d)) okk=false; } }
    T('고급 국면 시험 장면('+nk+'개): 숨은 싱글이 하나도 없고 네이키드 싱글만 있다',okk&&nk>=10,nk); } T('읽기 수련 장면엔 박스 숨은 싱글이 없다',deepOk); }

// 6. 성장
{ let S=GROW.fresh(); const today='2026-12-16';
  const g=(foe,mode,win,total,extra)=>Object.assign({mode,foe,sc:{total,grade:RULES.gradeOf(total),time:35,acc:30,ind:30},v:{win,cause:win?null:'slow',rival:{end:300},boxes:[],mine:win?5:3},sec:300,stalls:0,slips:0,subs:0,today},extra||{});
  let r=GROW.game(S,g('oneArm','race',false,82)); S=r.S; T('첫 판: 내공이 오르고 오늘 첫 판 보너스',r.ev.find(e=>e.k==='ng').n===1+2+2);
  r=GROW.game(S,g('oneArm','race',true,96)); S=r.S; T('외팔 검객 첫 승리 → 곧은 장검',S.inv.includes('s_long')&&r.ev.some(e=>e.k==='firstWin'));
  T('보스는 아직 닫혀 있다',!GROW.bossOpen(S));
  r=GROW.choose(S,'jeong'); S=r.S; T('문파 선택 → 1단',S.sch.jeong.dan===1&&S.school==='jeong');
  r=GROW.training(S,{school:'jeong',pass:true}); S=r.S; r=GROW.game(S,g(null,'solo',null,90,{v:{win:null}})); S=r.S;
  T('정검 2단: 수련 1 + 실전 목표 1 → 흰 매듭, 보스 열림',S.sch.jeong.dan===2&&S.inv.includes('b_knot')&&GROW.bossOpen(S)&&r.ev.some(e=>e.k==='bossOpen'));
  const before=S.eq.sword; S=GROW.equip(S,'s_long'); T('장착',S.eq.sword==='s_long'&&before==='s_iron');
  S=GROW.equip(S,'s_dark'); T('없는 장비는 장착 안 됨',S.eq.sword==='s_long');
  r=GROW.game(S,g('ferry','zone',true,88)); S=r.S; T('나루의 주인 승리 → 정복',S.conq===1&&r.ev.some(e=>e.k==='conq')&&S.inv.includes('r_red'));
  T('정복 뒤 목표는 갈림길',GROW.goal(S).k==='cross');
  T('저장본 검사: 깨진 장비 값 복구',GROW.sane(Object.assign(JSON.parse(JSON.stringify(S)),{eq:{hat:'xx',robe:'r_red',sword:'s_long',belt:'b_knot'}})).eq.hat==='h_torn');
  T('구역전 기록은 공식 기록이 아니다',S.games.find(x=>x.mode==='zone').official===false&&S.games.find(x=>x.mode==='race').official===true);
}
// 7. 회귀: GPT 검토에서 재현된 두 문제 + 데이터 이관
{ const today='2026-12-16';
  const G=(foe,mode,win,total,extra)=>Object.assign({mode,foe,sc:{total,grade:RULES.gradeOf(total),time:35,acc:30,ind:30},v:{win,cause:win?null:'slow',rival:{end:300},boxes:[],mine:win?5:3},sec:300,stalls:0,slips:0,subs:0,today,when:1000},extra||{});
  let S=GROW.fresh(); S=GROW.game(S,G('oneArm','race',true,99)).S;
  T('S 승리 → 숙달 1/3',GROW.mastery(S)===1);
  for (let k=0;k<12;k++) S=GROW.game(S,G('oneArm','race',false,70)).S;
  T('S 승리 뒤 12번 져서 최근 기록에서 밀려나도 숙달 1/3 유지',GROW.mastery(S)===1&&S.foes.oneArm.hist.every(h=>!h.win),GROW.mastery(S));
  T('최고 점수 영구 보존',S.foes.oneArm.best===99);
  S=GROW.choose(S,'jeong').S; S=GROW.training(S,{school:'jeong',pass:true}).S; S=GROW.game(S,G(null,'solo',null,90,{v:{win:null}})).S;
  T('외팔 승리 + 정검 2단 → 보스 열림',GROW.bossOpen(S)&&S.unlock.ferry===1);
  S=GROW.choose(S,'sim').S;
  T('심검 1단으로 바꿔도 보스 열림 유지',S.school==='sim'&&S.sch.sim.dan===1&&GROW.bossOpen(S));
  const raw=JSON.parse(JSON.stringify(S)); delete raw.unlock; raw.sch.jeong.dan=1;  // 저장본에서 해금 기록이 빠진 경우
  T('해금 기록이 없어도 조건 판정은 어느 문파든 2단을 본다',GROW.anyDan2(Object.assign(GROW.fresh(),{sch:{kwae:{dan:0},jeong:{dan:2},sim:{dan:1}}})));
  // 심검: 실전 판은 단 조건에 들어가지 않고, 고급 국면 시험만 들어간다
  let g2=GROW.game(S,G(null,'solo',null,99,{v:{win:null},stalls:0})).S; T('심검: 실전 판으로는 시험 횟수가 오르지 않는다',g2.sch.sim.goal===0);
  g2=GROW.training(g2,{school:'sim',pass:true,exam:true}).S; T('심검: 고급 국면 시험 통과 → 시험 횟수 1',g2.sch.sim.goal===1&&g2.sch.sim.tr===0);
  g2=GROW.training(g2,{school:'sim',pass:true}).S; T('심검: 읽기 수련 1 + 시험 1 → 2단 · 옥패',g2.sch.sim.dan===2&&g2.inv.includes('b_jade'));
  // 정확성 비무 완승 기록
  let S3=GROW.game(GROW.fresh(),G('blackHat','clean',true,96,{v:{win:true,perfect:false,rival:{end:300}},slips:1})).S;
  T('검은 삿갓 일반 승리: 장비는 받고 완승 기록은 없다',S3.inv.includes('h_veil')&&S3.foes.blackHat.perfect==null);
  const r3=GROW.game(S3,G('blackHat','clean',true,97,{v:{win:true,perfect:true,rival:{end:300}}}));
  T('검은 삿갓 완승: 따로 기록되고 알림',r3.S.foes.blackHat.perfect!=null&&r3.ev.some(e=>e.k==='perfect'));
  // v1 저장본 이관
  const v1={v:1,ng:20,eq:{hat:'h_torn',robe:'r_short',sword:'s_long',belt:'b_none'},inv:['h_torn','r_short','s_iron','b_none','s_long'],school:'sim',
    sch:{kwae:{dan:0,tr:0,goal:0},jeong:{dan:2,tr:1,goal:1},sim:{dan:1,tr:0,goal:2}},foes:{oneArm:{met:1,tries:3,wins:1,hist:[{t:5,win:true,score:97,grade:'S'},{t:6,win:false,score:80,grade:'B'}]}},
    master:{met:1},solo:{n:0,best:null,firstS:0},conq:0,next:null,games:[],day:'',seen:{intro:1},opt:{reveal:0,strict:true}};
  const m=GROW.sane(JSON.parse(JSON.stringify(v1)));
  T('v1 → v2 이관: 영구 S승리·첫 승리·최고 점수를 되살림',m.v===2&&m.foes.oneArm.firstS===5&&m.foes.oneArm.firstWin===5&&m.foes.oneArm.best===97);
  T('v1 → v2 이관: 조건이 찬 보스는 해금으로 저장',m.unlock.ferry===1&&GROW.bossOpen(m));
  T('v1 → v2 이관: 진행 값은 그대로',m.ng===20&&m.eq.sword==='s_long'&&m.sch.jeong.dan===2);
}
console.log(`\n통과 ${ok} · 실패 ${bad}`); process.exit(bad?1:0);
