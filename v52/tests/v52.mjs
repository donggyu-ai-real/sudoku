// v52 회귀 검사 (순수 로직): node tests/v52.mjs
// 조건 엔진 · 비무 생성 · 심화 비무 · 판 저장. (방문객·그림자·사범 시험 검사는 단계마다 아래에 이어 붙는다)
import fs from 'fs'; import vm from 'vm'; import path from 'path';
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const mem={}; let quota=1e9;
const localStorage={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{ if (String(v).length>quota) { const e=new Error('QuotaExceededError'); e.name='QuotaExceededError'; throw e; } mem[k]=String(v); },removeItem:k=>{ delete mem[k]; }};
const ctx={console,Math,JSON,Date,localStorage}; vm.createContext(ctx);
const FILES=['engine/core.js','engine/rules.js','duel/rival.js','duel/verdict.js','duel/cond.js','duel/bout.js','duel/ghost.js','duel/review.js','world/data.js','world/train.js','world/growth.js','world/wardrobe.js','save/replays.js'];
for (const f of FILES){ const p=path.join(root,'src',f); if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p,'utf8').replace(/^if \(typeof module.*$/m,''),ctx); }
for (const f of fs.readdirSync(path.join(root,'src/world')).filter(f=>/^visitors.*\.js$/.test(f))) vm.runInContext(fs.readFileSync(path.join(root,'src/world',f),'utf8').replace(/^if \(typeof module.*$/m,''),ctx);
const {SV,RULES,RIVAL,VERDICT,COND,BOUT,WORLD,GROW,REPLAYS}=ctx;
let ok=0,bad=0; const T=(n,c,i)=>{ if (c) ok++; else { bad++; console.log('✗',n,i===undefined?'':i); } };
export {T};
const FIX=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/puzzles-l2.json'),'utf8')).map(x=>({puz:[...x.puz].map(Number),sol:[...x.sol].map(Number)}));
const P0=FIX[0]; const empt=P0.puz.map((v,i)=>v?-1:i).filter(i=>i>=0);
const wrong=i=>P0.sol[i]%9+1;

// ── 1. 고치기 세기: 지우기·덮어쓰기·되돌리기 모두 같은 '고치기'
{ const a=empt[0], b=empt[1], c=empt[2];
  const log=[{t:1,a:'p',i:a,d:wrong(a)},{t:2,a:'e',i:a},            // 지우기 1
             {t:3,a:'p',i:b,d:wrong(b)},{t:4,a:'p',i:b,d:P0.sol[b]}, // 덮어쓰기 2
             {t:5,a:'p',i:c,d:P0.sol[c]},{t:6,a:'e',i:c},            // 되돌리기로 지움(기록은 e) 3
             {t:7,a:'p',i:c,d:P0.sol[c]},                            // 되돌리기로 다시 채움: 세지 않음
             {t:8,a:'n',i:empt[3],d:4},{t:9,a:'n',i:empt[3],d:4}];   // 메모: 세지 않음
  const st=COND.walk(P0.puz,log);
  T('고치기: 지우기·덮어쓰기·되돌리기 3번',st.fixes===3,st.fixes);
  T('메모는 고치기가 아님',st.memos===2);
  const sub=[{t:1,a:'p',i:a,d:wrong(a)},{t:2,a:'sub',bad:[a]}];
  T('제출 뒤 규칙이 비운 칸은 고치기가 아님',COND.walk(P0.puz,sub).fixes===0);
}
// ── 2. 판 도중 막기 (우회 불가)
{ const a=empt[0], b=empt[1];
  const P={puz:P0.puz,g:P0.puz.slice(),log:[],cond:[{k:'fixMax',n:1}]};
  const put=(i,d)=>{ const was=P.g[i]; P.g[i]=d; P.log.push({t:P.log.length,a:d?'p':'e',i,d:d||undefined}); return was; };
  put(a,wrong(a)); put(a,0); // 고치기 1번 사용
  put(b,wrong(b));
  T('고치기 다 쓰면 지우기 막힘',!!COND.blocks(P,'erase',b));
  T('고치기 다 쓰면 덮어쓰기 막힘',!!COND.blocks(P,'place',b,P0.sol[b]));
  T('고치기 다 쓰면 되돌리기로 지우기 막힘',!!COND.blocks(P,'undo',b,0));
  T('빈칸에 새로 놓기는 허용',!COND.blocks(P,'place',empt[5],3));
  T('같은 숫자 다시 누르기(바뀌지 않음)는 고치기 아님',!COND.blocks(P,'place',b,P.g[b]));
  const M={puz:P0.puz,g:P0.puz.slice(),log:[],cond:[{k:'noMemo'}]};
  T('메모 없이: 메모 막힘',!!COND.blocks(M,'memo'));
  const top=empt.find(i=>SV.ROW(i)<3), low=empt.find(i=>SV.ROW(i)>=6);
  const R={puz:P0.puz,g:P0.puz.slice(),log:[],cond:[{k:'startRows',rows:[6,7,8],n:5}]};
  T('시작 줄: 다른 줄에 놓기 막힘',!!COND.blocks(R,'place',top,1));
  T('시작 줄: 지정 줄은 허용',!COND.blocks(R,'place',low,1));
  T('시작 줄: 되돌리기로 다른 줄 채우기도 막힘',!!COND.blocks(R,'undo',top,1));
  const S9={puz:P0.puz,g:P0.puz.slice(),log:[],cond:[{k:'digitSeal',d:9,n:20}]};
  T('봉인: 9 막힘',!!COND.blocks(S9,'place',empt[0],9));
  T('봉인: 다른 숫자 허용',!COND.blocks(S9,'place',empt[0],3));
  // 20칸을 채우면 열리고, 그 뒤 지워도 열린 채로
  const fill=empt.filter(i=>P0.sol[i]!==9).slice(0,20); fill.forEach((i,k)=>{ S9.g[i]=P0.sol[i]; S9.log.push({t:k,a:'p',i,d:P0.sol[i]}); });
  T('봉인: 20칸 뒤 열림',!COND.blocks(S9,'place',empt.find(i=>P0.sol[i]===9),9));
  S9.g[fill[0]]=0; S9.log.push({t:99,a:'e',i:fill[0]});
  T('봉인: 한 번 열리면 지워도 열림',!COND.blocks(S9,'place',empt.find(i=>P0.sol[i]===9),9));
  T('막기 판단은 정답을 보지 않음 (틀린 숫자도 같은 결과)',!COND.blocks(R,'place',low,wrong(low))===!COND.blocks(R,'place',low,P0.sol[low]));
}
// ── 3. 찍기 없는 경로 (고정 40)
{ const cour=FIX.filter(p=>!COND.feasible(p.puz,[{k:'startRows',rows:[6,7,8],n:5}]).ok).length;
  const smith=FIX.filter(p=>!COND.feasible(p.puz,[{k:'digitSeal',d:9,n:20}]).ok).length;
  T('파발꾼 조건: 고정 40 중 14판 막힘 (GPT 결과와 같음)',cour===14,cour);
  T('대장장이 조건: 고정 40 중 3판 막힘 (후보 지우기 허용)',smith===3,smith);
  T('조건 없음: 40판 모두 풀림',FIX.every(p=>COND.feasible(p.puz,[]).ok));
}
// ── 4. 비무 생성: 기본 상대는 v51과 같은 계획
for (const id of ['oneArm','blackHat','ferry']){
  const pz=FIX[3], b=BOUT.make({kind:'foe',id},pz), par=RULES.parOf(pz.puz,2), pl=RIVAL.plan(pz.puz,WORLD.FOES[id],par);
  T('BOUT 기본 '+id+' = v51 계획',JSON.stringify(b.plan.ticks)===JSON.stringify(pl.ticks)&&b.plan.end===pl.end&&!b.opt.cond.length&&!b.opt.mid);
}
// ── 5. 심화 기준: 일반 상대보다 빠른 단계 없음, 기준은 절대 배율
for (const id of ['oneArm','blackHat','ferry']) for (let t=1;t<=3;t++){
  const tp=Object.assign({},WORLD.FOES[id],WORLD.TIERS[id][t].foe||{});
  T(`심화 ${id} ${t}단: 끝내는 시각 배율 ≥ 기본 (${tp.pace} ≥ ${WORLD.FOES[id].pace})`,tp.pace>=WORLD.FOES[id].pace-1e-9);
  const pz=FIX[t], b=BOUT.pick({kind:'deep',id,tier:t,declared:[0,1,2]},(()=>{ let k=t; return ()=>FIX[(k++)%40]; })());
  T(`심화 ${id} ${t}단: 상대 끝 = 기준 × pace`,b&&Math.abs(b.plan.end-b.par*tp.pace)<0.01,b&&[b.plan.end,b.par,tp.pace]);
}
// ── 6. 중간 다툼 판정
{ const pz=FIX[2], par=RULES.parOf(pz.puz,2), b=BOUT.make({kind:'deep',id:'oneArm',tier:1},pz);
  const run=(tempo,pace)=>{ const me=RIVAL.plan(pz.puz,{tempo,pace,seed:5,sel:'sweep'},par); return VERDICT.judge('race',pz.puz,pz.sol,me.ticks.map(x=>({t:x.t,a:'p',i:x.i,d:x.d})).concat([{t:me.end,a:'end'}]),b.plan,b.opt); };
  const early=run([.75,1,1.3],.76), late=run([1.35,1,.75],.70);
  T('첫 기세: 일찍 달린 사람(그보다 늦게 끝나도 빠른 출발) 승',early.win,early.cause);
  T('첫 기세: 늦게 붙은 사람은 끝이 빨라도 3분의 1에서 짐',!late.win&&late.cause==='mid',late.cause);
  const base=VERDICT.judge('race',pz.puz,pz.sol,[{t:1,a:'end'}],b.plan,{});
  T('조건 없는 판정에는 mid·cond 필드가 없다(v51과 같음)',base.mid===undefined&&base.cond===undefined);
}
// ── 7. 성장: 심화 단계 열림·보상 한 번·공식 기록 제외
{ let S=GROW.fresh(); S.seen.r51=1;
  T('기본 상대를 이기기 전엔 심화 닫힘',GROW.deepOpen(S,'oneArm')===0);
  S.foes.oneArm={met:1,tries:1,wins:1,hist:[],firstWin:1,firstS:null,perfect:null,best:80};
  T('이긴 뒤 1단 열림',GROW.deepOpen(S,'oneArm')===1);
  const sc={total:80,grade:'A',time:30,acc:30,ind:20};
  const G=(t,win,when)=>({kind:'deep',tier:t,foe:'oneArm',mode:'race',sc,v:{win,rival:{end:250}},sec:300,stalls:0,slips:0,subs:0,today:'2026-12-17',when});
  let r=GROW.game(S,G(1,false,10)); S=r.S;
  T('진 판: 단계 그대로, 기본 상대 기록 그대로',GROW.deepOpen(S,'oneArm')===1&&S.foes.oneArm.tries===1);
  const ng0=S.ng; r=GROW.game(S,G(1,true,11)); S=r.S;
  T('1단 첫 승리: 2단 열림 + 보상 이벤트',GROW.deepOpen(S,'oneArm')===2&&r.ev.some(e=>e.k==='deepClear'&&e.tier===1));
  const got=S.ng-ng0; const ng1=S.ng; r=GROW.game(S,G(1,true,12)); S=r.S;
  T('1단 다시 이겨도 보상 없음 (첫 승리 몫만큼 덜 받음)',!r.ev.some(e=>e.k==='deepClear')&&got-(S.ng-ng1)===GROW.DEEP_NG[1],[got,S.ng-ng1]);
  T('심화 판은 공식 기록 아님',S.games.slice(-3).every(g=>g.official===false&&g.kind==='deep'));
  for (let t=2;t<=3;t++){ r=GROW.game(S,G(t,true,20+t)); S=r.S; }
  T('3단 첫 승리: 칭호',r.ev.some(e=>e.k==='title')&&S.deep.oneArm.title===1&&GROW.deepOpen(S,'oneArm')===3);
  T('심화 기록은 S.deep 에만',S.deep.oneArm.wins[1]===2&&S.foes.oneArm.wins===1);
  const v51=JSON.parse(JSON.stringify(S)); const back=GROW.sane(v51);
  T('저장 검사(sane)가 심화 기록을 지우지 않음',back.deep&&back.deep.oneArm.tier===3);
  const ghost=GROW.game(S,{kind:'ghost',mode:'race',sc,v:{win:true,rival:{end:250}},sec:200,stalls:0,slips:0,subs:0,today:'2026-12-18',when:99});
  T('그림자 대결: 내공 없음',ghost.S.ng===S.ng&&ghost.S.games.slice(-1)[0].official===false);
}
// ── 8. 판 저장: 압축·보관·실패
{ const log=[]; let t=0; const r=()=>Math.random();
  for (let k=0;k<110;k++){ t+=r()<.05?140+r()*200:r()*12; const i=empt[k%empt.length], a=r()<.12?'e':r()<.2?'n':'p'; log.push(a==='e'?{t:Math.round(t*10)/10,a,i}:{t:Math.round(t*10)/10,a,i,d:1+(k%9)}); }
  log.push({t:t+1,a:'sub',bad:[empt[0],empt[4]]}); log.push({t:t+2,a:'end'});
  const e=REPLAYS.enc(log), d=REPLAYS.dec(e);
  T('기록 압축 왕복 (긴 멈춤·제출 포함)',JSON.stringify(d.map(x=>[x.a,x.i,x.d,x.bad&&x.bad.join()]))===JSON.stringify(log.map(x=>[x.a,x.i,x.d,x.bad&&x.bad.join()]))&&d.every((x,k)=>Math.abs(x.t-Math.round(log[k].t*10)/10)<1e-6));
  const one=JSON.stringify({id:'r1',when:1,kind:'foe',mode:'race',foe:'oneArm',tier:0,vid:null,puz:'0'.repeat(81),log:e,sec:300,score:80,win:true}).length;
  T('한 판 크기 1KB 안쪽 (기록 112개)',one<1000,one);
  console.log('  판 저장 크기: 기록 '+log.length+'개 → '+e.length+'자, 한 판 '+one+'바이트');
  for (const k in mem) delete mem[k];
  const mk=(when,kind,foe,score)=>({id:'r'+when,when,kind,mode:'race',foe,tier:0,vid:null,puz:'0'.repeat(81),log:e,sec:300,score,win:true});
  for (let k=0;k<12;k++) REPLAYS.add(mk(k+1,'foe','oneArm',50+k%3));
  REPLAYS.add(mk(100,'foe','blackHat',40)); REPLAYS.add(mk(101,'deep','oneArm',60));
  let L=REPLAYS.load();
  T('보관: 최근 6판 + 상대별 최고, 16판 이하',L.length<=16&&L.filter(x=>x.when>=7).length>=6,L.length);
  T('보관: 상대·모드별 최고 판은 남음',L.some(x=>x.foe==='oneArm'&&x.kind==='foe'&&x.best)&&L.some(x=>x.foe==='blackHat'));
  T('보관: 바이트 상한',JSON.stringify(L).length<=REPLAYS.CAP_B);
  quota=one*3; const w=REPLAYS.add(mk(200,'foe','ferry',70)); quota=1e9;
  T('저장 공간이 모자라면 오래된 판부터 빼고 저장',w.ok&&w.kept&&REPLAYS.load().length<=3,w);
  quota=10; const w2=REPLAYS.add(mk(201,'foe','ferry',70)); quota=1e9;
  T('끝내 실패하면 false (진행 상태 키는 건드리지 않음)',!w2.kept&&!('sdk3-naru' in mem));
  mem[REPLAYS.K]='[{"id":"x"},'+JSON.stringify(mk(300,'foe','oneArm',1))+',{"id":"y","puz":"1","log":"zz","when":3}]';
  T('깨진 항목만 버리고 나머지를 읽음',REPLAYS.load().length===1);
  mem[REPLAYS.K]='{깨짐'; T('키 전체가 깨지면 빈 목록',REPLAYS.load().length===0);
}

// ── 9. v52-b: 검은 삿갓·나루의 주인 심화
{ const scr=pz=>({puz:pz.puz,sol:pz.sol.map(d=>d%9+1)}); // 정답표를 바꿔도 결과가 같아야 한다 = 정답을 보지 않는다
  let n=0, same=0;
  for (const pz of FIX){ const a=BOUT.make({kind:'deep',id:'blackHat',tier:2},pz), b=BOUT.make({kind:'deep',id:'blackHat',tier:2},scr(pz)); if (a){ n++; if (b&&JSON.stringify(a.opt.cond)===JSON.stringify(b.opt.cond)) same++; } }
  T('봉인 숫자: 정답표와 무관하게 문제로만 정함',n>0&&same===n,[n,same]);
  T('봉인 숫자: 고른 숫자로 찍기 없는 경로가 있는 판만',FIX.every(pz=>{ const b=BOUT.make({kind:'deep',id:'blackHat',tier:2},pz); return !b||COND.feasible(pz.puz,b.opt.cond).ok; }));
  T('봉인 숫자: 고정 40 중 쓸 수 있는 판',n>=36,n);
  let hs=0;
  for (const pz of FIX){ const a=BOUT.make({kind:'deep',id:'ferry',tier:3},pz), b=BOUT.make({kind:'deep',id:'ferry',tier:3},scr(pz));
    if (a&&b&&JSON.stringify(a.keep)===JSON.stringify(b.keep)&&a.keep.boxes.every(x=>pz.puz.filter((v,i)=>!v&&SV.BOX(i)===x).length>=4)&&JSON.stringify(a.plan.ticks)===JSON.stringify(b.plan.ticks)) hs++; }
  T('선포 구역: 문제로만 정하고(빈칸 4개 이상), 그의 계획도 정답표와 무관',hs===40,hs);
  const pz=FIX[7];
  T('맞수: 고른 구역이 없으면 판을 만들지 않음',BOUT.make({kind:'deep',id:'ferry',tier:2},pz)===null);
  const m=BOUT.make({kind:'deep',id:'ferry',tier:2,declared:[2,5,8]},pz);
  const firstBoxes=[...new Set(m.plan.ticks.map(t=>SV.BOX(t.i)))].slice(0,1);
  T('맞수: 그는 내가 고른 구역부터 노림',m.keep.who==='me'&&[2,5,8].indexOf(m.plan.boxAt.map((t,b)=>[t,b]).filter(x=>x[0]>0).sort((a,b)=>a[0]-b[0])[0][1])>=0);
  T('맞수: 끝내는 시각 = 기준 × 0.92',Math.abs(m.plan.end-m.par*.92)<.01);
  // 구역 지정 판정
  const par=m.par, me=RIVAL.plan(pz.puz,{pace:.6,tempo:[1,1,1],seed:5,sel:'focus',order:[2,5,8,0,1,3,4,6,7]},par);
  const L=me.ticks.map(x=>({t:x.t,a:'p',i:x.i,d:x.d})).concat([{t:me.end,a:'end'}]);
  const v=VERDICT.judge('zone',pz.puz,pz.sol,L,m.plan,Object.assign({strict:true},m.opt));
  const own=[2,5,8].filter(b=>v.boxes[b].mine).length;
  T('구역 지정: 판정이 실제 소유로 계산',(own>=2)===(v.cond.ok),[own,v.cond.ok]);
  let tested=false;
  for (const pc of [.8,.85,.9,.95]){ const mm=RIVAL.plan(pz.puz,{pace:pc,tempo:[1,1,1],seed:5,sel:'focus',order:[2,5,8,0,1,3,4,6,7]},par);
    const LL=mm.ticks.map(x=>({t:x.t,a:'p',i:x.i,d:x.d})).concat([{t:mm.end,a:'end'}]);
    const base=VERDICT.judge('zone',pz.puz,pz.sol,LL,m.plan,{strict:true}); const lostB=base.boxes.filter(x=>!x.mine).map(x=>x.b);
    if (base.win && lostB.length){ const v2=VERDICT.judge('zone',pz.puz,pz.sol,LL,m.plan,{strict:true,cond:[{k:'keepBoxes',boxes:[lostB[0],2,5],need:3}]});
      T('구역 지정: 다섯 구역을 가져도 지정 구역을 못 가지면 짐',!v2.win&&v2.cause==='cond',[pc,v2.cause]); tested=true; break; } }
  T('구역 지정 판정 검사가 실제로 돌았다',tested);
  T('숫자 조사: 7은 · 9는',COND.name({k:'digitSeal',d:7,n:20}).startsWith('숫자 7은')&&COND.name({k:'digitSeal',d:9,n:20}).startsWith('숫자 9는'));
  T('검은 삿갓 심화: 제한은 모두 기본과 같은 ×1.15',[1,2,3].every(t=>Object.assign({},WORLD.FOES.blackHat,WORLD.TIERS.blackHat[t].foe).pace===1.15));
}
export function done(){ console.log(`\n통과 ${ok} · 실패 ${bad}`); process.exit(bad?1:0); }
const more=path.join(root,'tests/v52-more.mjs');
if (!fs.existsSync(more)) done();
else { const m=await import(more); await m.run({ctx,T,FIX,root}); if (m.runD) await m.runD({ctx,T,FIX,root}); if (m.runE) await m.runE({ctx,T,FIX,root}); done(); }
