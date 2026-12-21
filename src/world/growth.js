/* 성장 (순수 함수). 저장 상태 S 와 판 결과를 받아 새 상태와 일어난 일(ev)을 돌려준다.
   성장은 판을 쉽게 만들지 않는다. 내공은 꾸준함, 장비는 모습, 문파 단계는 수련 방식만 바꾼다. */
var GROW=(function(){
  "use strict";
  const W=WORLD;
  const jo=(w,a,b)=>{ const c=w.charCodeAt(w.length-1)-0xAC00; return w+(c>=0&&c<11172&&c%28?a:b); };
  function fresh(){
    return {v:2, ng:0, eq:Object.assign({},W.START), inv:Object.values(W.START), school:null,
      sch:{kwae:{dan:0,tr:0,goal:0},jeong:{dan:0,tr:0,goal:0},sim:{dan:0,tr:0,goal:0}},
      foes:{}, unlock:{}, master:{met:0}, solo:{n:0,best:null,firstS:0}, conq:0, next:null, games:[], day:"", seen:{}, opt:{reveal:1,strict:true}, deep:{}, exam:{}, visit:typeof VISIT!=="undefined"?VISIT.fresh():null, outfits:[], bossRule:2};
  }
  // 저장본 검사: 빠진 칸은 채우고, 모르는 값은 버린다
  /* 영구 기록: hist(최근 12판)는 보여주기용. 성취는 foes[id]의 firstWin·firstS·perfect·best 와 S.unlock 에 따로 남는다. */
  const FOE0={met:0,tries:0,wins:0,hist:[],firstWin:null,firstS:null,perfect:null,best:null};
  function sane(S){
    const f=fresh(); if (!S||(S.v!==1&&S.v!==2)) return f;
    if (S.bossRule===undefined){   // v54.1 이전 저장본: 예전 규칙(외팔 검객·검은 삿갓 격파·문파 2단 중 둘)으로 이미 열린 사람은 그대로 연다
      try{ const old=[beaten(S,"oneArm"),beaten(S,"blackHat"),Object.keys(S.sch||{}).some(k=>(S.sch[k]||{}).dan>=2)].filter(Boolean).length>=2;
        if (old){ S.unlock=S.unlock||{}; S.unlock.ferry=1; } }catch(e){}
      S.bossRule=2; }
    for (const k in f) if (S[k]===undefined) S[k]=f[k];
    for (const id in S.foes) S.foes[id]=Object.assign({},FOE0,S.foes[id]);
    if (S.v===1){ // v1 → v2: 남아 있는 기록에서 영구 성취를 되살린다 (12판 밖으로 밀려난 기록은 되살릴 수 없다)
      for (const id in S.foes){ const fo=S.foes[id];
        const w=fo.hist.find(h=>h.win), ws=fo.hist.find(h=>h.win&&h.grade==="S");
        if (fo.wins && fo.firstWin==null) fo.firstWin=w?w.t||1:1;
        if (ws && fo.firstS==null) fo.firstS=ws.t||1;
        if (id==="ferry" && S.conq && fo.firstWin==null) fo.firstWin=1;
        fo.hist.forEach(h=>{ if (fo.best==null||h.score>fo.best) fo.best=h.score; }); }
      S.v=2;
    }
    // v51: 구역 정보 기본값을 '다음 한 구역'으로 한 번 바꾼다(그 뒤엔 플레이어 설정 유지)
    S.seen=S.seen||{}; if (!S.seen.r51){ S.opt.reveal=1; S.seen.r51=1; }
    lockIn(S);
    for (const k in f.sch) S.sch[k]=Object.assign({dan:0,tr:0,goal:0},S.sch[k]||{});
    for (const s in W.START) if (!W.ITEMS[S.eq[s]] || W.ITEMS[S.eq[s]].s!==s) S.eq[s]=W.START[s];
    S.inv=S.inv.filter(id=>W.ITEMS[id]); return S;
  }
  const rankOf=ng=>{ let r=0; W.RANKS.forEach((x,i)=>{ if(ng>=x.ng) r=i; }); return r; };
  const foeSt=(S,id)=>S.foes[id]||(S.foes[id]=JSON.parse(JSON.stringify(FOE0)));
  const beaten=(S,id)=>!!(S.foes[id]&&(S.foes[id].wins||S.foes[id].firstWin));
  // 문파 2단은 어느 문파든 한 번 닿았으면 인정 (문파를 바꿔도 잃지 않는다)
  const anyDan2=S=>Object.keys(S.sch).some(k=>S.sch[k].dan>=2);
  // v54.1: 나루의 주인은 외팔 검객과 검은 삿갓을 모두 이긴 뒤에 열린다 (예전 '셋 중 둘' 규칙으로 이미 연 사람은 sane 에서 그대로 열어 둔다)
  function seals(S){ return [beaten(S,"oneArm"),beaten(S,"blackHat")]; }
  // 한 번 열린 상대는 영구히 열려 있다
  const bossOpen=S=>!!(S.unlock&&S.unlock.ferry) || !!S.conq || seals(S).every(Boolean);
  function lockIn(S){ S.unlock=S.unlock||{}; if (!S.unlock.ferry && bossOpen(S)) S.unlock.ferry=1; return S; }
  function give(S,id,ev,why){ if (!id||S.inv.indexOf(id)>=0) return; S.inv.push(id); ev.push({k:"item",id,why}); }
  function danCheck(S,ev){
    if (!S.school) return; const st=S.sch[S.school], sc=W.SCHOOLS[S.school];
    while (st.dan<3){ const need=W.DAN[st.dan+1]; if (st.tr<need.tr||st.goal<need.goal) break; st.dan++; ev.push({k:"dan",school:S.school,dan:st.dan}); give(S,sc.items[st.dan],ev,sc.n+" "+st.dan+"단"); }
  }
  function addNg(S,n,ev,why){ const r0=rankOf(S.ng); S.ng+=n; ev.push({k:"ng",n,why}); const r1=rankOf(S.ng); if (r1>r0) ev.push({k:"rank",r:r1}); }
  /* 판 하나를 마쳤을 때. g={mode, foe, sc, v, sec, stalls, slips, subs, today, puzKey} */
  /* v52 심화 비무: 단계는 순서대로 열린다. 열린 단계 = 깬 단계 + 1 (기본 상대를 이긴 뒤부터) */
  const DEEP0={tier:0,tries:[0,0,0,0],wins:[0,0,0,0],best:[null,null,null,null],first:[null,null,null,null],title:0};
  const deepSt=(S,id)=>{ S.deep=S.deep||{}; return S.deep[id]||(S.deep[id]=JSON.parse(JSON.stringify(DEEP0))); };
  const deepOpen=(S,id)=>beaten(S,id)&&W.TIERS[id]?Math.min(3,((S.deep&&S.deep[id]&&S.deep[id].tier)|0)+1):0;
  const DEEP_NG=[0,3,4,5];
  /* v52-e 사범 시험: 그 문파 3단 뒤. 처음 통과에 칭호·낙관·사범 차림·내공 5년. 세 문파를 모두 통과하면 사부의 이야기 */
  const EXAM_NG=5;
  const examOpen=(S,k)=>!!(S.sch&&S.sch[k]&&S.sch[k].dan>=3);
  const examSt=(S,k)=>{ S.exam=S.exam||{}; return S.exam[k]||(S.exam[k]={tries:0,pass:0,first:null,best:null}); };
  function examRecord(S,k,pass,score,when,ev){
    const e=examSt(S,k); e.tries++; let ng=0;
    if (score!=null && (e.best==null||score>e.best)) e.best=score;
    if (pass){ e.pass++;
      if (e.first==null){ e.first=when||1; ng=EXAM_NG; const X=W.EXAMS[k]; ev.push({k:"examPass",school:k,title:X.title});
        S.outfits=S.outfits||[]; if (S.outfits.indexOf(X.outfit)<0){ S.outfits.push(X.outfit); ev.push({k:"outfit",id:X.outfit,why:X.title}); }
        if (Object.keys(W.EXAMS).every(x=>S.exam[x]&&S.exam[x].first!=null) && !S.exam.all){ S.exam.all=1; ev.push({k:"examAll"}); } } }
    return ng;
  }
  /* 심검 국면 비무처럼 판이 아닌 시험의 결과 */
  function examSteps(S0,k,r){
    const S=JSON.parse(JSON.stringify(S0)), ev=[], ng=examRecord(S,k,r.pass,r.score,r.when,ev);
    if (ng) addNg(S,ng,ev,W.EXAMS[k].title+" 첫 통과 "+ng+"년");
    return {S,ev};
  }
  function game(S0,g){
    const S=JSON.parse(JSON.stringify(S0)), ev=[]; const open0=bossOpen(S);
    const kind=g.kind||(g.foe?"foe":"solo"), ghost=kind==="ghost";
    /* v52.1 같은 판 다시 풀기는 내공·오늘 첫 판·문파 목표에서 뺀다 (외운 판으로 반복 획득 방지)
       - 그림자(그때의 나), 방문록 재대결(rematch), 손님의 같은 대기 판을 두 번째 이후로 끝낸 판(repeat)
       기록(최고·전적·완승 인장)은 그대로 갱신한다. 손님 첫 승리 보상은 처음 이길 때 한 번 준다. */
    const wv=kind==="visit"&&!g.rematch&&S.visit?S.visit.wait.find(x=>x.id===g.vid):null;
    const repeat=kind==="visit"&&(!!g.rematch||!!(wv&&wv.plays));
    if (wv) wv.plays=(wv.plays|0)+1;
    const same=ghost||repeat;
    const parts=[]; let n=same?0:1; if (!same) parts.push("완주 1년");
    const perf=same?0:Math.round(g.sc.total/50); if (perf){ n+=perf; parts.push("점수 "+perf+"년"); }
    if (!same && S.day!==g.today){ S.day=g.today; n+=2; parts.push("오늘 첫 판 2년"); }
    if (repeat) ev.push({k:"samePuzzle",rematch:!!g.rematch});
    let firstWin=false;
    if (kind==="deep"){
      const d=deepSt(S,g.foe), t=g.tier; d.tries[t]++;
      if (g.v.win){ d.wins[t]++; if (d.best[t]==null||g.sc.total>d.best[t]) d.best[t]=g.sc.total;
        if (d.first[t]==null){ d.first[t]=g.when||Date.now(); if (t>d.tier) d.tier=t; n+=DEEP_NG[t]; parts.push("심화 "+t+"단 첫 승리 "+DEEP_NG[t]+"년"); ev.push({k:"deepClear",foe:g.foe,tier:t});
          if (t===3 && !d.title){ d.title=1; ev.push({k:"title",foe:g.foe,n:W.TITLES[g.foe]}); } } }
    } else if (kind==="exam"){
      const bonus=examRecord(S,g.school,!!g.v.win,g.sc.total,g.when,ev); if (bonus){ n+=bonus; parts.push(W.EXAMS[g.school].title+" 첫 통과 "+bonus+"년"); }
    } else if (kind==="visit"){
      const bonus=VISIT.result(S,g,ev); if (bonus){ n+=bonus; parts.push("손님 첫 승리 "+bonus+"년"); }
    } else if (kind==="foe"){
      const f=foeSt(S,g.foe); f.met=1; f.tries++;
      f.hist.push({t:g.when||0,win:!!g.v.win,score:g.sc.total,grade:g.sc.grade,key:keyOf(g)}); if (f.hist.length>12) f.hist.shift();
      if (f.best==null||g.sc.total>f.best) f.best=g.sc.total;
      if (g.v.win){ f.wins++; const t=g.when||Date.now();
        if (f.firstWin==null){ f.firstWin=t; firstWin=true; n+=3; parts.push("첫 승리 3년"); }
        if (g.sc.grade==="S" && f.firstS==null){ f.firstS=t; ev.push({k:"firstS",foe:g.foe}); }
        if (g.v.perfect && f.perfect==null){ f.perfect=t; ev.push({k:"perfect",foe:g.foe}); } }
    } else if (kind==="solo"){
      S.solo.n++; if (S.solo.best===null||g.sc.total>S.solo.best) S.solo.best=g.sc.total;
    }
    if (n) addNg(S,n,ev,parts.join(" · "));
    if (firstWin){ const fo=W.FOES[g.foe]; ev.push({k:"firstWin",foe:g.foe}); give(S,fo.reward,ev,fo.n+" 첫 승리"); }
    if (kind==="solo" && g.sc.grade==="S" && !S.solo.firstS){ S.solo.firstS=1; give(S,"h_black",ev,"객잔 마루 첫 S"); }
    if (!same && S.school && W.SCHOOLS[S.school].goal.test && W.SCHOOLS[S.school].goal.test(g.sc,{slips:g.slips,subs:g.subs,stalls:g.stalls})){ S.sch[S.school].goal++; ev.push({k:"goal",school:S.school,n:S.sch[S.school].goal}); }
    danCheck(S,ev);
    if (!open0 && bossOpen(S)) ev.push({k:"bossOpen"}); lockIn(S);
    if (kind==="foe" && g.foe==="ferry" && g.v.win && !S.conq){ S.conq=1; ev.push({k:"conq"}); }
    if (g.review){ S.reviews=(S.reviews||[]).filter(x=>x.id!==g.review.id); S.reviews.unshift(g.review); S.reviews=S.reviews.slice(0,6); }
    S.games.push({t:g.when||0,kind,tier:g.tier|0,vid:g.vid||null,mode:g.mode,foe:g.foe||null,sec:g.sec,score:g.sc.total,grade:g.sc.grade,time:g.sc.time,acc:g.sc.acc,ind:g.sc.ind,win:kind!=="solo"&&g.v?!!g.v.win:null,same:same?1:0,m:g.m||null,perfect:g.v&&g.v.perfect?1:0,cause:g.v?g.v.cause:null,key:keyOf(g),official:(kind==="solo"||kind==="foe")&&(g.mode==="solo"||g.mode==="race"||g.mode==="clean")});
    if (S.games.length>80) S.games.shift();
    return {S,ev};
  }
  // 상대별로 가장 와닿는 숫자 하나 (성장 이야기용)
  function keyOf(g){
    if (!g.v) return null;
    if (g.mode==="race") return {sec:Math.floor(g.sec),him:Math.floor(g.v.rival.end)};
    if (g.mode==="clean") return {perfect:g.v.perfect?1:0,slips:g.slips,sub:g.subs,sec:Math.floor(g.sec),lim:Math.floor(g.v.rival.end)};
    if (g.mode==="zone") return {mine:g.v.mine!=null?g.v.mine:(g.v.boxes?g.v.boxes.filter(b=>b.mine).length:0)};
    return null;
  }
  function training(S0,t){ // t={school, pass, sec, miss, exam}
    const S=JSON.parse(JSON.stringify(S0)), ev=[]; S.master.met=1;
    addNg(S,1,ev,t.exam?"시험 1년":"수련 1년");
    const open0=bossOpen(S);
    if (t.school && t.pass && t.exam){ S.sch[t.school].goal++; ev.push({k:"examPass",school:t.school,n:S.sch[t.school].goal}); }
    else if (t.school && t.pass){ S.sch[t.school].tr++; ev.push({k:"trPass",school:t.school}); }
    if (t.zone && t.pass){ S.prac=S.prac||{}; S.prac.zone=(S.prac.zone||0)+1; }
    danCheck(S,ev); if (!open0&&bossOpen(S)) ev.push({k:"bossOpen"}); lockIn(S);
    return {S,ev};
  }
  function choose(S0,school){
    const S=JSON.parse(JSON.stringify(S0)), ev=[]; const first=!S.school; S.school=school; S.master.met=1;
    if (S.sch[school].dan<1){ S.sch[school].dan=1; ev.push({k:"dan",school,dan:1}); }
    ev.push({k:first?"school":"schoolSwitch",school}); lockIn(S); return {S,ev};
  }
  /* 결과 화면의 다음 행동 (주 하나, 보조 하나). S 는 판을 반영한 뒤의 상태, g 는 판, ev 는 일어난 일.
     k: cross(강 건너기) place(장소로) foe(상대에게) train(사부에게) review(복기) again(같은 상대·새 판) home */
  function nextAfter(S,g,ev){
    const has=k=>ev.some(e=>e.k===k), f=g.foe?W.FOES[g.foe]:null, win=g.v&&g.v.win;
    const again={k:"again",foe:g.foe,t:f?(win?"기록 경신 도전":"다시 겨룬다"):"한 판 더"};
    const home={k:"home",t:"나루터 객잔으로"};
    if (g.kind==="exam") return win?{main:{k:"train",t:"사부에게"},sub:home}:{main:{k:"again",t:"다시 청한다"},sub:{k:"train",t:"사부에게"}};
    if (g.kind==="ghost") return {main:{k:"again",t:win?"한 번 더 그때의 나와":"다시 그때의 나와"},sub:{k:"rec",t:"기록으로"}};
    if (g.kind==="visit"){
      const ag={k:"again",vid:g.vid,rematch:g.rematch,t:win?"기록 경신 도전":"다시 겨룬다"};
      if (win) return {main:{k:"book",id:g.vid,t:"방문록을 펼친다"},sub:home};
      return {main:ag,sub:home};
    }
    if (g.kind==="deep"){
      const ag={k:"again",foe:g.foe,tier:g.tier,t:win?"이 단계 기록 경신":"다시 겨룬다"};
      if (win && g.tier<3 && deepOpen(S,g.foe)>g.tier) return {main:{k:"deep",foe:g.foe,tier:g.tier+1,t:"심화 "+(g.tier+1)+"단으로"},sub:ag};
      if (!win && g.review) return {main:{k:"review",id:g.review.id,t:"놓친 한 수 다시 풀기"},sub:ag};
      return {main:win?home:ag,sub:win?ag:home};
    }
    if (has("conq")) return {main:{k:"cross",t:"정복 장면"},sub:home};
    if (has("bossOpen")) return {main:{k:"foe",foe:"ferry",t:"선착장의 나루의 주인에게"},sub:again};
    if (S.school){ const my=S.sch[S.school], need=W.DAN[my.dan+1];
      if (need && my.goal>=need.goal && my.tr<need.tr) return {main:{k:"train",t:"사부에게 · 수련 "+(need.tr-my.tr)+"번 남음"},sub:again}; }
    if (f && win && ev.some(e=>e.k==="firstWin") && !f.boss){
      const nx=["oneArm","blackHat"].find(id=>id!==g.foe&&!beaten(S,id));
      if (nx) return {main:{k:"foe",foe:nx,t:W.FOES[nx].n+"에게"},sub:again};
      if (bossOpen(S)) return {main:{k:"foe",foe:"ferry",t:"선착장의 나루의 주인에게"},sub:again};
    }
    if (f && !win && g.review) return {main:{k:"review",id:g.review.id,t:"놓친 한 수 다시 풀기"},sub:again};
    return {main:again,sub:home};
  }
  /* 복기 결과: 공식 기록·내공·승률과 무관. 같은 국면을 반복해도 보상은 없다 */
  function reviewDone(S0,id,r){
    const S=JSON.parse(JSON.stringify(S0)), x=(S.reviews||[]).find(v=>v.id===id); if (!x) return S;
    x.tries=(x.tries||0)+1; if (r.ok && !r.peek){ x.cleared=1; if (x.best==null||r.sec<x.best) x.best=Math.round(r.sec); } if (r.peek) x.peeked=1;
    return S;
  }
  function equip(S0,id){ const S=JSON.parse(JSON.stringify(S0)), it=W.ITEMS[id]; if (it && S.inv.indexOf(id)>=0) S.eq[it.s]=id; return S; }
  const mastery=S=>["oneArm","blackHat","ferry"].filter(id=>S.foes[id]&&S.foes[id].firstS!=null).length;
  /* 정복 뒤 '지금' 추천: 언제나 바로 할 수 있는 것 하나.
     새로 온 손님(아직 안 겨룸)이 있으면 손님부터. 그다음 후보(S 점수 숙달·심화 비무·문파 성장·약점 복습)를 판마다 돌려 가며 권한다.
     후보가 없으면 자유 스도쿠. ctx.weak = 약점 복습에서 짚은 약점 수(화면 쪽에서 계산해 넘긴다) */
  function after(S,ctx){
    const V=S.visit&&S.visit.wait||[], fresh=V.find(x=>!x.plays);
    if (fresh && typeof VISIT!=="undefined" && VISIT.V[fresh.id]) return {k:"visit",id:fresh.id,t:jo(VISIT.V[fresh.id].n,"과","와")+" 겨룬다",s:"객잔에 손님이 와 있다. 손님은 며칠 기다리다 떠난다.",place:null};
    const c=[], m=mastery(S);
    const noS=["oneArm","blackHat","ferry"].find(id=>!(S.foes[id]&&S.foes[id].firstS!=null));
    if (noS){ const f=W.FOES[noS]; c.push({k:"foe",foe:noS,t:f.n+"에게 S 점수로 이긴다",s:"세 상대를 모두 S 점수로 이기면 나루터를 숙달한다 ("+m+"/3).",place:f.place}); }
    for (const id of ["oneArm","blackHat","ferry"]){ const t=(W.DEEP_LIVE||[]).indexOf(id)>=0?deepOpen(S,id):0; if (t>0 && !(S.deep&&S.deep[id]&&S.deep[id].first&&S.deep[id].first[t]!=null)){ const f=W.FOES[id]; c.push({k:"deep",foe:id,tier:t,t:f.n+" 심화 "+t+"단",s:"같은 상대가 조건을 걸고 다시 겨룬다. 첫 승리에 내공이 오른다.",place:f.place}); break; } }
    if (S.school && (S.sch[S.school].dan|0)<3){ const sc=W.SCHOOLS[S.school]; c.push({k:"dan",t:sc.n+" "+((S.sch[S.school].dan|0)+1)+"단에 오른다",s:"객잔 뒷방에서 남은 단 조건을 확인한다.",place:"back"}); }
    if (ctx.weak>0) c.push({k:"weak",t:"약점 복습",s:"최근 판에서 되풀이된 약점 "+ctx.weak+"가지를 드릴과 레슨으로 다진다.",place:null});
    if (!c.length) return {k:"free",t:"자유 스도쿠 한 판",s:"나루터의 상대는 모두 숙달했다. 강 건너 길은 다음 업데이트에서 열린다.",place:null};
    return c[(S.games||[]).length%c.length];
  }
  // 지금 하나 권하는 목표
  function goal(S,ctx){
    if (S.conq) return after(S,ctx||{});
    if (!S.master.met) return {k:"meet",t:"객잔 뒷방의 사부를 만난다",s:"수련 방식을 정하는 곳이다.",place:"back"};
    if (!S.school) return {k:"school",t:"사부에게 문파를 정한다",s:"쾌검 · 정검 · 심검 중 하나.",place:"back"};
    if (bossOpen(S)) return {k:"boss",t:"선착장의 나루의 주인에게 도전한다",s:"구역 다섯을 가져가면 강을 건넌다.",place:"pier"};
    // v51: 문파를 고른 직후의 첫 경험이 문파마다 다르다 (수련 → 대표 상대 / 심검은 수련 → 복기 또는 구역 연습)
    const my=S.sch[S.school];
    if (!my.tr) return {k:"train",t:W.SCHOOLS[S.school].train.n,s:W.SCHOOLS[S.school].first,place:"back"};
    if (S.school==="sim"){
      const rv=(S.reviews||[]).find(x=>!x.cleared);
      if (rv) return {k:"review",id:rv.id,t:"복기 비무",s:"지난 판에서 막혔던 국면을 다시 푼다.",place:"back"};
      if (!(S.prac&&S.prac.zone)) return {k:"zone",t:"구역 선점 연습",s:"사부가 정한 구역 하나를 끝까지 채운다.",place:"back"};
    }
    const pref=W.SCHOOLS[S.school].foe, order=[pref,"oneArm","blackHat"].filter((x,i,a)=>a.indexOf(x)===i&&x!=="ferry");
    for (const id of order) if (!beaten(S,id)){ const f=W.FOES[id]; return {k:"foe",foe:id,t:W.REGIONS.naru.places.find(p=>p.id===f.place).n+"의 "+f.n+"에게 "+jo(f.kind,"을","를")+" 청한다",s:f.fact.split(".")[0]+".",place:f.place}; }
    return {k:"dan",t:W.SCHOOLS[S.school].n+" 2단에 오른다",s:"객잔 뒷방에서 남은 단 조건을 확인한다.",place:"back"};
  }
  return {examOpen,examSt,examSteps,EXAM_NG,deepSt,deepOpen,DEEP_NG,nextAfter,reviewDone,jo,mastery,anyDan2,lockIn,fresh,sane,rankOf,foeSt,beaten,seals,bossOpen,game,training,choose,equip,goal};
})();
