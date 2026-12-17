// v52-c 이후 검사 (tests/v52.mjs 가 불러 실행한다)
import fs from 'fs';
export async function run({ctx,T,FIX,root}){
  const {VISIT,GROW,COND,BOUT,SV}=ctx;
  const bank=JSON.parse(fs.readFileSync(root+'/assets/daily/l2.json','utf8'));
  // ── 10. 퍼즐 묶음
  T('묶음 400판, 고정 판과 겹치지 않음',bank.p.length===400&&bank.p.every(s=>!FIX.some(f=>f.puz.join('')===s.slice(0,81))));
  T('묶음: 모든 판 해 하나 (표본 60)',bank.p.slice(0,60).every(s=>SV.countSolutions([...s.slice(0,81)].map(Number),2)===1));
  T('묶음: 답이 문제와 맞음 (주어진 칸 일치)',bank.p.every(s=>[...s.slice(0,81)].every((c,i)=>c==='0'||c===s[81+i])));
  for (const id of ['v_courier','v_smith']){ const c=VISIT.V[id].cond;
    T(`손님 ${id}: 적합 판 전부 찍기 없는 경로 있음`,bank.ok[id].every(i=>COND.feasible([...bank.p[i].slice(0,81)].map(Number),c).ok)); }
  T('손님마다 적합 판 200개 이상',VISIT.ROSTER.every(id=>bank.ok[id].length>=200),VISIT.ROSTER.map(id=>bank.ok[id].length));
  // ── 11. 날짜
  const D=(y,m,d)=>VISIT.dayNum(new Date(y,m-1,d,23,59));
  T('날짜 번호: 기준일 2027-01-01 = 0',VISIT.dayIdx(D(2027,1,1))===0);
  T('기준일 전 날짜: 음수',VISIT.dayIdx(D(2026,12,17))===-15);
  T('음수 나머지: ((x%n)+n)%n',VISIT.mod(-15,400)===385&&VISIT.mod(-400,400)===0&&VISIT.mod(-1,7)===6);
  T('같은 날 시각이 달라도 같은 번호',VISIT.dayNum(new Date(2026,11,17,0,1))===VISIT.dayNum(new Date(2026,11,17,23,59)));
  // ── 12. 대기 규칙
  let S=GROW.fresh(); const d0=D(2026,12,17);
  const arr=(S,d)=>VISIT.arrive(S,d,bank);
  let r=arr(S,d0); S=r.S;
  T('첫날: 첫 손님 도착 (찻잎 파는 노파)',r.ev.length===1&&S.visit.wait[0].id==='v_tea');
  r=arr(S,d0); T('같은 날 다시 켜도 한 명뿐',r.ev.length===0&&r.S.visit.wait.length===1);
  const puz0=S.visit.wait[0].puz;
  r=arr(S,d0+5); S=r.S; T('닷새 쉬고 와도 한 명만 (순서는 하루치만 진행)',r.ev.length===1&&S.visit.wait.length===2&&S.visit.q===2);
  T('기다리던 손님의 판은 그대로 (자정을 넘겨도)',S.visit.wait[0].puz===puz0);
  S=arr(S,d0+6).S; r=arr(S,d0+7);
  T('대기 셋이면 도착·순서 멈춤',S.visit.wait.length===3&&r.ev.length===0&&r.S.visit.q===3&&r.S.visit.day===d0+6);
  T('기다리는 손님은 사라지지 않음 (100일 뒤에도)',arr(S,d0+100).S.visit.wait.length===3);
  T('대기 중복 없음',new Set(S.visit.wait.map(w=>w.id)).size===3);
  // 나중에 → 다음 순서
  const out=S.visit.wait[1].id; S=VISIT.later(S,out);
  T('나중에: 대기에서 빠짐',S.visit.wait.length===2&&!S.visit.wait.some(w=>w.id===out));
  r=arr(S,d0+8); S=r.S;
  T('나중에 고른 손님이 다음 도착 (새 판)',r.ev[0]&&r.ev[0].id===out&&S.visit.wait.find(w=>w.id===out).puz!==undefined&&S.visit.used[out].length===2);
  // 판 결과: 진 손님은 같은 판, 이기면 방문록·보상 한 번
  const sc={total:70,grade:'B',time:28,acc:30,ind:12};
  const G=(vid,win,o)=>Object.assign({kind:'visit',vid,mode:'race',sc,v:{win,rival:{end:300}},sec:280,stalls:0,slips:o&&o.slips!=null?o.slips:1,subs:0,today:'d',when:1000},o||{});
  const tea=S.visit.wait.find(w=>w.id==='v_tea'), teaPuz=tea.puz;
  let g=GROW.game(S,G('v_tea',false)); S=g.S;
  T('진 손님: 대기에 남고 같은 판',S.visit.wait.find(w=>w.id==='v_tea').puz===teaPuz&&S.visit.book.v_tea.tries===1);
  const ng0=S.ng; g=GROW.game(S,G('v_tea',true)); S=g.S;
  T('첫 승리: 이야기 이벤트·대기에서 빠짐·내공 보너스',g.ev.some(e=>e.k==='visitFirst')&&!S.visit.wait.some(w=>w.id==='v_tea')&&S.visit.book.v_tea.first!=null);
  const gain1=S.ng-ng0;
  const again=GROW.game(S,G('v_tea',true,{rematch:1}));
  T('방문록 재대결: 보상 없음, 기록만',!again.ev.some(e=>e.k==='visitFirst')&&(again.S.ng-S.ng)===gain1-VISIT.FIRST_NG-0&&again.S.visit.book.v_tea.wins===2,[again.S.ng-S.ng,gain1]);
  T('새로고침해도 보상 중복 없음 (같은 결과를 다시 적용해도 첫 승리 표시가 막음)',!GROW.game(GROW.sane(JSON.parse(JSON.stringify(S))),G('v_tea',true,{rematch:1})).ev.some(e=>e.k==='visitFirst'));
  T('손님 판은 공식 기록 아님',S.games.slice(-2).every(x=>x.official===false&&x.kind==='visit'));
  g=GROW.game(S,G('v_monk',true,{slips:0,v:{win:true,perfect:true,rival:{end:300}}})); // v52.1: 완승은 판정(VERDICT)의 perfect를 그대로 쓴다

  T('완승(틀린 숫자 0): 인장 테두리',g.ev.some(e=>e.k==='visitPerfect')&&g.S.visit.book.v_monk.perfect===1);
  // 차림: 넷·여덟
  let Q=GROW.fresh(); const four=VISIT.ROSTER.slice(0,4);
  for (const id of four){ Q.visit.wait=[{id,day:1,puz:bank.p[0].slice(0,81),sol:bank.p[0].slice(81),seen:1}]; Q=GROW.game(Q,G(id,true)).S; }
  T('첫 승리 넷: 객잔 단골 차림',Q.outfits.indexOf('outfit_regular')>=0&&Q.outfits.indexOf('outfit_host')<0);
  for (const id of VISIT.ROSTER.slice(4)){ Q=GROW.game(Q,G(id,true)).S; }
  T('첫 승리 여덟: 객잔의 얼굴 차림, 중복 없음',Q.outfits.filter(x=>x.startsWith('outfit_')).length===2);
  T('차림은 장비 목록 밖(S.outfits) — 저장 검사가 지우지 않음',GROW.sane(JSON.parse(JSON.stringify(Q))).outfits.length===2);
  // 두 바퀴째: 못 이긴 손님 먼저
  let C=GROW.fresh(); C.visit.q=8; C.visit.book={v_tea:{wins:1,last:5},v_monk:{wins:0,last:9}};
  T('두 바퀴째: 아직 못 이긴 손님 먼저',VISIT.nextId(C.visit).id!=='v_tea');
  // 손님 퍼즐 배정은 정답을 보지 않음: 쌍둥이 구역은 문제로만
  const tw=bank.ok.v_twins[0], pz={puz:[...bank.p[tw].slice(0,81)].map(Number),sol:[...bank.p[tw].slice(81)].map(Number)};
  const b1=BOUT.make({kind:'visit',id:'v_twins'},pz), b2=BOUT.make({kind:'visit',id:'v_twins'},{puz:pz.puz,sol:pz.sol.map(d=>d%9+1)});
  T('쌍둥이: 지킬 구역·계획이 정답표와 무관',JSON.stringify(b1.keep)===JSON.stringify(b2.keep)&&JSON.stringify(b1.plan.ticks)===JSON.stringify(b2.plan.ticks));
  T('조건 있는 손님도 스스로 조건을 지킴 (파발꾼 첫 다섯 수)',(()=>{ const i=bank.ok.v_courier[0], p=[...bank.p[i].slice(0,81)].map(Number), b=BOUT.make({kind:'visit',id:'v_courier'},{puz:p,sol:[...bank.p[i].slice(81)].map(Number)}); return b.plan.ticks.slice(0,5).every(t=>SV.ROW(t.i)>=6); })());
}
export async function runD({ctx,T,FIX}){
  const {GHOST,RIVAL,VERDICT,REPLAYS,SV}=ctx;
  const pz=FIX[9], em=pz.puz.map((v,i)=>v?-1:i).filter(i=>i>=0);
  // 지난 판: 10칸 → 40초 멈춤 → 지웠다 다시 → 나머지, 끝
  const log=[]; let t=0;
  em.forEach((i,k)=>{ t+=k===10?40:3; if (k===15){ log.push({t,a:'p',i,d:pz.sol[i]%9+1}); t+=1; log.push({t,a:'e',i}); t+=1; } log.push({t,a:'p',i,d:pz.sol[i]}); });
  log.push({t:t+1,a:'end'});
  const pl=GHOST.fromLog(pz.puz,log);
  T('그림자: 끝 시각 = 그때 끝낸 시각',pl.end===t+1);
  T('그림자: 진행 칸 수는 지웠다 다시 채운 칸을 두 번 세지 않음',pl.ticks.length===em.length&&RIVAL.at(pl,pl.end)===em.length);
  T('그림자: 진행은 시간순으로 늘기만',pl.ticks.every((x,k)=>!k||x.t>=pl.ticks[k-1].t));
  const st=GHOST.stalls(pz.puz,log);
  T('막힘: 40초 멈춤 하나 (10칸째)',st.length===1&&st[0].filled===10&&Math.round(st[0].gap)===40,st.map(s=>[s.filled,s.gap]));
  const afk=log.map(e=>Object.assign({},e)); afk.forEach(e=>{ if (e.t>=40) e.t+=200; });
  T('자리 비움(메모·지우기 없이 150초 넘게)은 막힘에서 뺌',GHOST.stalls(pz.puz,afk).every(s=>s.gap<150));
  const memo=afk.slice(); memo.splice(10,0,{t:afk[9].t+100,a:'n',i:em[10],d:3});
  T('그 사이 메모를 했으면 막힘으로 침',GHOST.stalls(pz.puz,memo).some(s=>s.gap>150));
  // 이번 판: 같은 칸 수에서 5초
  const now=[]; t=0; em.forEach((i,k)=>{ t+=k===10?5:2; now.push({t,a:'p',i,d:pz.sol[i]}); }); now.push({t:t+1,a:'end'});
  const C=GHOST.compare(pz.puz,log,now);
  T('비교: 그때 10칸째 40초 → 이번 5초',C.length===1&&C[0].filled===10&&Math.round(C[0].then.gap)===40&&Math.round(C[0].now.gap)===5,JSON.stringify(C));
  T('비교: 그때 막힘을 푼 칸을 이번에 놓은 시각',C[0].cell.now!=null&&C[0].cell.i===em[10]);
  const v=VERDICT.judge('race',pz.puz,pz.sol,now,pl,{});
  T('그림자 추월전 판정: 더 빨리 끝내면 승',v.win);
  T('답 다시 구하기 (저장본엔 문제만)',FIX.slice(0,10).every(f=>GHOST.solve(f.puz).join('')===f.sol.join('')));
  const sp=GHOST.splits(pz.puz,now); T('구간 비교 값',sp.first>0&&sp.mid>0&&sp.last>0);
}
export async function runE({ctx,T,FIX}){
  const {GROW,WORLD,BOUT,RIVAL,RULES,TRAIN}=ctx;
  let S=GROW.fresh(); S.school='kwae'; S.sch.kwae.dan=2;
  T('사범 시험: 3단 전엔 닫힘',!GROW.examOpen(S,'kwae'));
  S.sch.kwae.dan=3; T('사범 시험: 3단에 열림',GROW.examOpen(S,'kwae'));
  S=GROW.choose?GROW.choose(S,'jeong').S:S; T('문파를 바꿔도 쾌검 시험은 열린 채',GROW.examOpen(S,'kwae')&&!GROW.examOpen(S,'jeong'));
  const sc={total:90,grade:'S',time:38,acc:30,ind:22};
  const G=(k,win)=>({kind:'exam',school:k,mode:WORLD.EXAMS[k].mode,sc,v:{win,rival:{end:250}},sec:240,stalls:0,slips:0,subs:0,today:'e',when:5});
  let r=GROW.game(S,G('kwae',false)); S=r.S; T('불합격: 보상 없음, 기록',!r.ev.some(e=>e.k==='examPass')&&S.exam.kwae.tries===1);
  r=GROW.game(S,G('kwae',true)); S=r.S;
  T('첫 통과: 칭호·사범 차림·보너스',r.ev.some(e=>e.k==='examPass'&&e.title==='쾌검 사범')&&S.outfits.indexOf('kwae4')>=0&&r.ev.some(e=>e.k==='ng'&&/사범 첫 통과/.test(e.why)));
  r=GROW.game(S,G('kwae',true)); T('다시 통과: 보상 없음',!r.ev.some(e=>e.k==='examPass')&&r.S.outfits.filter(x=>x==='kwae4').length===1); S=r.S;
  T('사범 시험 판은 공식 기록 아님',S.games.slice(-1)[0].official===false&&S.games.slice(-1)[0].kind==='exam');
  r=GROW.game(S,G('jeong',true)); S=r.S;
  const st=GROW.examSteps(S,'sim',{pass:true,score:60,when:9});
  T('세 문파 통과: 사부의 이야기 한 번',st.ev.some(e=>e.k==='examAll')&&st.S.exam.all===1&&st.S.outfits.indexOf('sim4')>=0);
  T('이야기는 다시 나오지 않음',!GROW.examSteps(st.S,'sim',{pass:true,score:60,when:10}).ev.some(e=>e.k==='examAll'));
  T('저장 검사가 시험 기록·사범 차림을 지우지 않음',GROW.sane(JSON.parse(JSON.stringify(st.S))).exam.sim.first!=null&&GROW.sane(JSON.parse(JSON.stringify(st.S))).outfits.indexOf('sim4')>=0);
  // 기준: 절대 배율
  const pz=FIX[11], b=BOUT.make({kind:'exam',school:'kwae'},pz);
  T('쾌검 시험: 사부 끝 = 기준 × 0.72, 3분의 1 다툼',Math.abs(b.plan.end-b.par*.72)<.01&&b.opt.mid===1&&b.who.id==='master');
  const j=BOUT.make({kind:'exam',school:'jeong'},pz);
  T('정검 시험: 제한 = 기준 × 1.00, 완벽 조건',Math.abs(j.plan.end-j.par*1.0)<.01&&j.opt.cond.some(c=>c.k==='perfect'));
  // 심검 국면 비무: 사부의 가상 시간 분포
  const F=WORLD.EXAMS.sim.foe, ss=[]; let q=0;
  for (let k=0;k<30;k++){ const s=TRAIN.start({kind:'deep',count:1},()=>FIX[(q++)%40],100+k); if (s.broken) continue; const par=RULES.parOf(s.puz,2), pl=RIVAL.plan(s.puz,F,par); ss.push(RIVAL.stepSec(s.g,F,pl,s.puz.filter(v=>!v).length)); }
  ss.sort((a,b)=>a-b); const md=ss[ss.length>>1];
  console.log('  심검 국면 비무 사부 가상 시간: 중앙 '+md+'초, 범위 '+ss[0]+'~'+ss[ss.length-1]+'초 ('+ss.length+'국면)');
  T('심검 시험: 사부의 가상 시간 중앙값 12~30초',md>=12&&md<=30,md);
  T('심검 시험 국면: 구역 숨은 싱글 없음 + 확정 수 있음',(()=>{ q=0; for (let k=0;k<10;k++){ const s=TRAIN.start({kind:'deep',count:1},()=>FIX[(q++)%40],300+k); if (s.broken) continue; const mv=TRAIN.moves(s.g); if (!mv.length||mv.some(m=>m.k==='hb')) return false; } return true; })());
}
