// 순수 모듈 검사: node tests/pure.mjs [v41 01-play.js 경로]
import fs from 'fs'; import vm from 'vm'; import path from 'path';
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const ctx={console,Math,JSON}; vm.createContext(ctx);
for (const f of ['engine/core.js','engine/rules.js','duel/rival.js','duel/verdict.js','duel/review.js','world/data.js','world/train.js','world/growth.js'])
  vm.runInContext(fs.readFileSync(path.join(root,'src',f),'utf8').replace(/^if \(typeof module.*$/m,''),ctx,{filename:f});
const {SV,RULES,RIVAL,VERDICT,WORLD,TRAIN,GROW,REVIEW}=ctx;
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
// 회귀 검사는 고정 퍼즐로 (실행할 때마다 같은 결과). 밸런스 분석은 tests/balance.mjs 가 새 퍼즐로 따로 한다.
const FIX=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/puzzles-l2.json'),'utf8')).map(x=>({puz:[...x.puz].map(Number),sol:[...x.sol].map(Number)}));
const bank=FIX.slice(0,30);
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
// 5. 연속 수련 (v51): 놓은 수가 판에 남고, 같은 칸·답 반복으로 통과할 수 없다
{ let fi=0; const gen=()=>{ const r=FIX[fi++%FIX.length]; return {puz:r.puz.slice(),sol:r.sol.slice()}; };
  const run=(spec,seed)=>{ const s=TRAIN.start(spec,gen,seed); const seen=new Set(); let ok=true, kindOk=true, guard=0;
    while(!s.done && guard++<100){ const mv=TRAIN.moves(s.g).filter(m=>spec.kind!=='box'||SV.BOX(m.i)===s.box); if(!mv.length){ok=false;break;}
      if (!TRAIN.fits(s,TRAIN.moves(s.g))) kindOk=false;
      const m=mv[0]; if (s.sol[m.i]!==m.d) ok=false; if (seen.has(m.i+':'+m.d+':'+s.puzzles)) ok=false; seen.add(m.i+':'+m.d+':'+s.puzzles);
      if(!TRAIN.check(s,m.i,m.d)) ok=false; const p=s.puzzles; TRAIN.apply(s,m.i,m.d,gen); if (s.puzzles===p && TRAIN.check(s,m.i,m.d)) ok=false; }
    return {s,ok,kindOk}; };
  for (const [kind,count] of [['any',6],['deep',6],['naked',3]]){ let ok=0,kd=0,full=0,distinct=0,N=60;
    for (let k=0;k<N;k++){ const r=run({kind,count},k+1); ok+=r.ok; kd+=r.kindOk; full+=(r.s.n===count&&!r.s.broken);
      distinct+=new Set(r.s.steps.map(x=>x.p+':'+x.i)).size===r.s.steps.length; }
    T('연속 수련('+kind+') 60회: 인정한 수는 모두 정답·같은 칸 재출제 없음',ok===N&&distinct===N,ok+'/'+distinct);
    T('연속 수련('+kind+') 60회: 매 단계가 요구 국면',kd===N,kd);
    T('연속 수련('+kind+') 60회: 끝까지 진행됨(필요하면 새 퍼즐로)',full===N,full); }
  // 악용 재현: 같은 칸·같은 답을 여섯 번 — 첫 번째만 인정
  { const s=TRAIN.start({kind:'any',count:6},gen,7); const m=TRAIN.moves(s.g)[0]; let acc=0; for (let k=0;k<6;k++){ if (TRAIN.check(s,m.i,m.d)){ acc++; TRAIN.apply(s,m.i,m.d,gen); } }
    T('같은 칸·같은 답 6번 입력 → 1번만 인정',acc===1&&s.n===1,acc); }
  // 오답·이미 찬 칸·논리로 확정되지 않는 칸은 인정하지 않는다
  { const s=TRAIN.start({kind:'any',count:6},gen,9); const m=TRAIN.moves(s.g)[0]; const notyet=[...Array(81).keys()].find(i=>!s.g[i]&&!TRAIN.moves(s.g).some(x=>x.i===i));
    T('틀린 숫자·채워진 칸·아직 확정되지 않은 칸은 불인정',!TRAIN.check(s,m.i,(m.d%9)+1)&&!TRAIN.check(s,s.g.findIndex(v=>v),1)&&(notyet==null||!TRAIN.check(s,notyet,s.sol[notyet]))); }
  // 구역 선점 연습: 그 구역만, 끝까지
  { let ok=0; for (let k=0;k<30;k++){ const r=run({kind:'box',count:9},k+3); const outside=TRAIN.moves(r.s.g).find(m=>SV.BOX(m.i)!==r.s.box);
      if (r.ok && r.s.done && !r.s.broken && r.s.g.every((v,i)=>SV.BOX(i)!==r.s.box||v)) ok++; }
    T('구역 선점 연습 30회: 정한 구역을 논리로 끝까지 채움',ok===30,ok); }
  { const s=TRAIN.start({kind:'box',count:9},gen,5); const out=TRAIN.moves(s.g).find(m=>SV.BOX(m.i)!==s.box); T('구역 연습: 구역 밖의 확정 칸은 불인정',!out||!TRAIN.check(s,out.i,out.d)); }
  { const s=TRAIN.start({kind:'deep',count:6},gen,11); const m=TRAIN.moves(s.g)[0]; T('풀이 근거 문장',TRAIN.why(s.g,m.i,m.d).length>8); }
}

// 5b. 복기 비무 국면 찾기 (v51)
{ const r=FIX[3], pl=RIVAL.plan(r.puz,{sel:'plain',tempo:[1,1,1],pace:1,seed:2},480); const ord=pl.ticks.map(t=>t.i);
  const mk=(gapAt,gap,opt)=>{ opt=opt||{}; const L=[]; let t=0; ord.forEach((i,k)=>{ t+= (k===gapAt?gap:5); if (k===gapAt&&opt.notes) for(let n=0;n<opt.notes;n++) L.push({t:t-gap+n+1,a:'n',i,d:1});
      if (k===gapAt-1&&opt.wrong){ const j=ord[k]; L.push({t,a:'p',i:j,d:(r.sol[j]%9)+1}); return; } L.push({t,a:'p',i,d:r.sol[i]}); }); L.push({t,a:'end'}); return L; };
  const f1=REVIEW.find(r.puz,r.sol,mk(20,47));
  T('복기: 47초 막힌 곳을 찾는다',f1.length===1&&f1[0].gap===47&&f1[0].moves>0);
  const st=f1[0]; const mv=TRAIN.moves(st.g); T('복기: 그 국면의 확정 수는 모두 정답, 여러 개면 모두 인정',mv.every(m=>r.sol[m.i]===m.d)&&mv.every(m=>REVIEW.check(st.g,m.i,m.d))&&!REVIEW.check(st.g,mv[0].i,(mv[0].d%9)+1));
  T('복기: 원래 내가 놓은 답은 국면에 들어가지 않는다(그 칸은 비어 있음)',st.g[ord[20]]===0);
  T('복기: 앞서 틀린 숫자가 남은 국면은 제외',REVIEW.find(r.puz,r.sol,mk(20,47,{wrong:true})).length===0);
  T('복기: 200초 동안 아무 활동 없음 → 자리 비움으로 제외',REVIEW.find(r.puz,r.sol,mk(20,200)).length===0);
  T('복기: 200초라도 메모를 했으면 고민으로 보고 포함',REVIEW.find(r.puz,r.sol,mk(20,200,{notes:3})).length===1);
  T('복기: 20초 이하 간격은 후보가 아님',REVIEW.find(r.puz,r.sol,mk(20,20)).length===0);
  const sec=RIVAL.stepSec(st.g,WORLD.FOES.ferry,RIVAL.plan(r.puz,WORLD.FOES.ferry,480),r.puz.filter(v=>!v).length); T('복기: 상대 가상 기록(초)',sec>0&&sec<120,sec);
  let S=GROW.fresh(); S.reviews=[{id:'x',g:'',tries:0,cleared:0}]; const S2=GROW.reviewDone(S,'x',{ok:true,sec:12});
  T('복기: 결과는 내공·기록과 무관, 국면에만 표시',S2.ng===0&&S2.games.length===0&&S2.reviews[0].cleared===1&&S2.reviews[0].best===12);
  const S3=GROW.reviewDone(S,'x',{ok:true,sec:5,peek:true}); T('복기: 풀이 근거를 보고 찾으면 완료로 치지 않음',S3.reviews[0].cleared===0);
}

// 6. 성장
{ let S=GROW.fresh(); const today='2026-12-16';
  const g=(foe,mode,win,total,extra)=>Object.assign({mode,foe,sc:{total,grade:RULES.gradeOf(total),time:35,acc:30,ind:30},v:{win,cause:win?null:'slow',rival:{end:300},boxes:[],mine:win?5:3},sec:300,stalls:0,slips:0,subs:0,today},extra||{});
  let r=GROW.game(S,g('oneArm','race',false,82)); S=r.S; T('첫 판: 내공이 오르고 오늘 첫 판 보너스',r.ev.find(e=>e.k==='ng').n===1+2+2);
  r=GROW.game(S,g('oneArm','race',true,96)); S=r.S; T('외팔 검객 첫 승리 → 곧은 장검',S.inv.includes('s_long')&&r.ev.some(e=>e.k==='firstWin'));
  T('보스는 아직 닫혀 있다',!GROW.bossOpen(S));
  r=GROW.choose(S,'jeong'); S=r.S; T('문파 선택 → 1단',S.sch.jeong.dan===1&&S.school==='jeong');
  r=GROW.training(S,{school:'jeong',pass:true}); S=r.S; r=GROW.game(S,g(null,'solo',null,90,{v:{win:null}})); S=r.S;
  T('정검 2단: 수련 1 + 실전 목표 1 → 흰 매듭 (v54.1: 보스는 아직 닫힘)',S.sch.jeong.dan===2&&S.inv.includes('b_knot')&&!GROW.bossOpen(S));
  r=GROW.game(S,g('blackHat','clean',true,90)); S=r.S; T('v54.1: 두 상대를 모두 이기면 보스 열림',GROW.bossOpen(S)&&r.ev.some(e=>e.k==='bossOpen'));
  const before=S.eq.sword; S=GROW.equip(S,'s_long'); T('장착',S.eq.sword==='s_long'&&before==='s_iron');
  S=GROW.equip(S,'s_dark'); T('없는 장비는 장착 안 됨',S.eq.sword==='s_long');
  r=GROW.game(S,g('ferry','zone',true,88)); S=r.S; T('나루의 주인 승리 → 정복',S.conq===1&&r.ev.some(e=>e.k==='conq')&&S.inv.includes('r_red'));
  T('v54.1 정복 뒤 목표: 갈림길이 아니라 실행할 수 있는 추천',GROW.goal(S).k!=='cross'&&['foe','deep','dan','weak','free','visit'].includes(GROW.goal(S).k),GROW.goal(S).k);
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
  T('v54.1: 외팔 승리 + 정검 2단만으로는 보스 닫힘',!GROW.bossOpen(S));
  { const old=JSON.parse(JSON.stringify(S)); delete old.bossRule; delete old.unlock; const M=GROW.sane(old); T('v54.1 이전 저장본(외팔 + 2단)은 예전 규칙대로 열린 채 유지',GROW.bossOpen(M)&&M.unlock.ferry===1&&M.bossRule===2); }
  S=GROW.game(S,G('blackHat','clean',true,90)).S;
  T('외팔 + 검은 삿갓 승리 → 보스 열림',GROW.bossOpen(S)&&S.unlock.ferry===1);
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

// v51 C1 · B1: 문파별 첫 경험과 결과 화면의 다음 행동
{ const pre=k=>{ let S=GROW.fresh(); S=GROW.choose(S,k).S; return S; };
  for (const [k,foe] of [['kwae','oneArm'],['jeong','blackHat']]){ let S=pre(k);
    T(`C1 ${k}: 첫 목표는 문파 수련`,GROW.goal(S).k==='train');
    S=GROW.training(S,{school:k,pass:true}).S; const g=GROW.goal(S);
    T(`C1 ${k}: 수련 뒤 대표 상대 ${foe}`,g.k==='foe'&&g.foe===foe,JSON.stringify(g)); }
  let S=pre('sim'); S=GROW.training(S,{school:'sim',pass:true}).S;
  T('C1 sim: 복기할 판이 없으면 구역 선점 연습',GROW.goal(S).k==='zone');
  S=GROW.training(S,{school:'sim',pass:true,zone:true}).S; T('C1 sim: 구역 연습 통과 뒤 상대로',GROW.goal(S).k==='foe');
  let S2=pre('sim'); S2=GROW.training(S2,{school:'sim',pass:true}).S; S2.reviews=[{id:'q',tries:0,cleared:0}];
  T('C1 sim: 복기할 판이 있으면 복기 비무',GROW.goal(S2).k==='review'&&GROW.goal(S2).id==='q');
  // 문파를 바꿔도 단·보상·해금 유지
  let A=pre('jeong'); A.sch.jeong.dan=2; A.inv.push('b_knot'); A.unlock.ferry=1; A=GROW.choose(A,'kwae').S;
  T('문파 전환: 이전 단·보상·보스 해금 유지',A.sch.jeong.dan===2&&A.inv.includes('b_knot')&&GROW.bossOpen(A)&&A.school==='kwae');
  A=GROW.choose(A,'jeong').S; T('문파 복귀: 단 그대로',A.sch.jeong.dan===2);
  // 다음 행동
  const G=(foe,win,o)=>Object.assign({foe,v:{win}},o||{});
  let N=GROW.nextAfter(GROW.fresh(),G('ferry',true),[{k:'conq'}]); T('B1 정복 → 강을 건넌다',N.main.k==='cross');
  N=GROW.nextAfter(GROW.fresh(),G('blackHat',true),[{k:'bossOpen'},{k:'firstWin'}]); T('B1 보스 열림 → 선착장',N.main.k==='foe'&&N.main.foe==='ferry');
  N=GROW.nextAfter(GROW.fresh(),G('oneArm',true),[{k:'firstWin'}]); T('B1 첫 승리 → 다음 상대',N.main.k==='foe'&&N.main.foe==='blackHat'&&N.sub.k==='again');
  N=GROW.nextAfter(GROW.fresh(),G('oneArm',false,{review:{id:'r'}}),[]); T('B1 복기 거리가 있는 패배 → 놓친 한 수',N.main.k==='review'&&N.sub.k==='again');
  N=GROW.nextAfter(GROW.fresh(),G('oneArm',false),[]); T('B1 그냥 패배 → 다시 겨룬다',N.main.k==='again'&&N.main.t==='다시 겨룬다');
  let B=pre('jeong'); B.sch.jeong.goal=1; N=GROW.nextAfter(B,G('oneArm',true),[]); T('B1 수련만 남음 → 사부에게',N.main.k==='train');
  let C=GROW.fresh(); N=GROW.nextAfter(C,G('oneArm',true),[]); T('B1 재대결 승리 → 기록 경신',N.main.k==='again'&&N.main.t==='기록 경신');
}

// 구역 소유 회귀 사례 (GPT 검산): 고정 퍼즐 6번, 가까운 칸부터 모형, 그의 절반 시점
// 각자 완성한 구역 수로 세면 3:3이지만, 먼저 완성한 쪽이 갖는 실제 화면은 1:2다.
{ const r=FIX[5], par=RULES.parOf(r.puz,2), pl=RIVAL.plan(r.puz,WORLD.FOES.ferry,par);
  const me=RIVAL.plan(r.puz,{tempo:[1,1,1],pace:pl.pace,seed:5,sel:'sweep'},par);
  const L=me.ticks.map(x=>({t:x.t,a:'p',i:x.i,d:x.d})), t=pl.end/2;
  const at=VERDICT.replay(r.puz,null,L.filter(e=>e.t<=t)).at, z=VERDICT.zoneLive(at,pl,t,[]);
  const a=at.filter(x=>x!==null&&x<=t).length, b=pl.boxAt.filter(x=>x<=t).length;
  T('구역 소유: 단순 완성 수는 3:3',a===3&&b===3,a+':'+b);
  T('구역 소유: 실제 화면은 1:2 (먼저 끝낸 쪽 소유)',z.filter(x=>x===1).length===1&&z.filter(x=>x===-1).length===2,JSON.stringify(z));
}
console.log(`\n통과 ${ok} · 실패 ${bad}`); process.exit(bad?1:0);
