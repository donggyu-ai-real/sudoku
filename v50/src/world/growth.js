/* 성장 (순수 함수). 저장 상태 S 와 판 결과를 받아 새 상태와 일어난 일(ev)을 돌려준다.
   성장은 판을 쉽게 만들지 않는다. 내공은 꾸준함, 장비는 모습, 문파 단계는 수련 방식만 바꾼다. */
var GROW=(function(){
  "use strict";
  const W=WORLD;
  const jo=(w,a,b)=>{ const c=w.charCodeAt(w.length-1)-0xAC00; return w+(c>=0&&c<11172&&c%28?a:b); };
  function fresh(){
    return {v:2, ng:0, eq:Object.assign({},W.START), inv:Object.values(W.START), school:null,
      sch:{kwae:{dan:0,tr:0,goal:0},jeong:{dan:0,tr:0,goal:0},sim:{dan:0,tr:0,goal:0}},
      foes:{}, unlock:{}, master:{met:0}, solo:{n:0,best:null,firstS:0}, conq:0, next:null, games:[], day:"", seen:{}, opt:{reveal:0,strict:true}};
  }
  // 저장본 검사: 빠진 칸은 채우고, 모르는 값은 버린다
  /* 영구 기록: hist(최근 12판)는 보여주기용. 성취는 foes[id]의 firstWin·firstS·perfect·best 와 S.unlock 에 따로 남는다. */
  const FOE0={met:0,tries:0,wins:0,hist:[],firstWin:null,firstS:null,perfect:null,best:null};
  function sane(S){
    const f=fresh(); if (!S||(S.v!==1&&S.v!==2)) return f;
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
  function seals(S){ return [beaten(S,"oneArm"),beaten(S,"blackHat"),anyDan2(S)]; }
  // 한 번 열린 상대는 영구히 열려 있다
  const bossOpen=S=>!!(S.unlock&&S.unlock.ferry) || !!S.conq || seals(S).filter(Boolean).length>=W.REGIONS.naru.bossNeed;
  function lockIn(S){ S.unlock=S.unlock||{}; if (!S.unlock.ferry && bossOpen(S)) S.unlock.ferry=1; return S; }
  function give(S,id,ev,why){ if (!id||S.inv.indexOf(id)>=0) return; S.inv.push(id); ev.push({k:"item",id,why}); }
  function danCheck(S,ev){
    if (!S.school) return; const st=S.sch[S.school], sc=W.SCHOOLS[S.school];
    while (st.dan<3){ const need=W.DAN[st.dan+1]; if (st.tr<need.tr||st.goal<need.goal) break; st.dan++; ev.push({k:"dan",school:S.school,dan:st.dan}); give(S,sc.items[st.dan],ev,sc.n+" "+st.dan+"단"); }
  }
  function addNg(S,n,ev,why){ const r0=rankOf(S.ng); S.ng+=n; ev.push({k:"ng",n,why}); const r1=rankOf(S.ng); if (r1>r0) ev.push({k:"rank",r:r1}); }
  /* 판 하나를 마쳤을 때. g={mode, foe, sc, v, sec, stalls, slips, subs, today, puzKey} */
  function game(S0,g){
    const S=JSON.parse(JSON.stringify(S0)), ev=[]; const open0=bossOpen(S);
    const parts=[]; let n=1; parts.push("완주 1년");
    const perf=Math.round(g.sc.total/50); if (perf){ n+=perf; parts.push("점수 "+perf+"년"); }
    if (S.day!==g.today){ S.day=g.today; n+=2; parts.push("오늘 첫 판 2년"); }
    let firstWin=false;
    if (g.foe){
      const f=foeSt(S,g.foe); f.met=1; f.tries++;
      f.hist.push({t:g.when||0,win:!!g.v.win,score:g.sc.total,grade:g.sc.grade,key:keyOf(g)}); if (f.hist.length>12) f.hist.shift();
      if (f.best==null||g.sc.total>f.best) f.best=g.sc.total;
      if (g.v.win){ f.wins++; const t=g.when||Date.now();
        if (f.firstWin==null){ f.firstWin=t; firstWin=true; n+=3; parts.push("첫 승리 3년"); }
        if (g.sc.grade==="S" && f.firstS==null){ f.firstS=t; ev.push({k:"firstS",foe:g.foe}); }
        if (g.v.perfect && f.perfect==null){ f.perfect=t; ev.push({k:"perfect",foe:g.foe}); } }
    } else {
      S.solo.n++; if (S.solo.best===null||g.sc.total>S.solo.best) S.solo.best=g.sc.total;
    }
    addNg(S,n,ev,parts.join(" · "));
    if (firstWin){ const fo=W.FOES[g.foe]; ev.push({k:"firstWin",foe:g.foe}); give(S,fo.reward,ev,fo.n+" 첫 승리"); }
    if (!g.foe && g.sc.grade==="S" && !S.solo.firstS){ S.solo.firstS=1; give(S,"h_black",ev,"객잔 마루 첫 S"); }
    if (S.school && W.SCHOOLS[S.school].goal.test && W.SCHOOLS[S.school].goal.test(g.sc,{slips:g.slips,subs:g.subs,stalls:g.stalls})){ S.sch[S.school].goal++; ev.push({k:"goal",school:S.school,n:S.sch[S.school].goal}); }
    danCheck(S,ev);
    if (!open0 && bossOpen(S)) ev.push({k:"bossOpen"}); lockIn(S);
    if (g.foe==="ferry" && g.v.win && !S.conq){ S.conq=1; ev.push({k:"conq"}); }
    S.games.push({t:g.when||0,mode:g.mode,foe:g.foe||null,sec:g.sec,score:g.sc.total,grade:g.sc.grade,time:g.sc.time,acc:g.sc.acc,ind:g.sc.ind,win:g.foe?!!g.v.win:null,perfect:g.v&&g.v.perfect?1:0,cause:g.v?g.v.cause:null,key:keyOf(g),official:g.mode==="solo"||g.mode==="race"||g.mode==="clean"});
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
    danCheck(S,ev); if (!open0&&bossOpen(S)) ev.push({k:"bossOpen"}); lockIn(S);
    return {S,ev};
  }
  function choose(S0,school){
    const S=JSON.parse(JSON.stringify(S0)), ev=[]; const first=!S.school; S.school=school; S.master.met=1;
    if (S.sch[school].dan<1){ S.sch[school].dan=1; ev.push({k:"dan",school,dan:1}); }
    ev.push({k:first?"school":"schoolSwitch",school}); lockIn(S); return {S,ev};
  }
  function equip(S0,id){ const S=JSON.parse(JSON.stringify(S0)), it=W.ITEMS[id]; if (it && S.inv.indexOf(id)>=0) S.eq[it.s]=id; return S; }
  const mastery=S=>["oneArm","blackHat","ferry"].filter(id=>S.foes[id]&&S.foes[id].firstS!=null).length;
  // 지금 하나 권하는 목표
  function goal(S){
    if (S.conq && !S.next) return {k:"cross",t:"나루를 건넌다",s:"갈림길에서 다음 길을 고른다.",place:"pier"};
    if (S.conq){ const m=mastery(S); return {k:"master",t:m===3?"나루터 객잔 숙달":"나루터 숙달 ("+m+"/3)",s:m===3?"세 상대를 모두 S로 이겼다. 갈림길의 다른 길이 기다린다.":"세 상대를 모두 S 점수로 이기면 이 지역을 숙달한다.",place:null}; }
    if (!S.master.met) return {k:"meet",t:"객잔 뒷방의 사부를 만난다",s:"수련 방식을 정하는 곳이다.",place:"back"};
    if (!S.school) return {k:"school",t:"사부에게 문파를 정한다",s:"쾌검 · 정검 · 심검 중 하나.",place:"back"};
    if (bossOpen(S)) return {k:"boss",t:"선착장의 나루의 주인에게 도전한다",s:"구역 다섯을 가져가면 강을 건넌다.",place:"pier"};
    const pref=W.SCHOOLS[S.school].foe, order=[pref,"oneArm","blackHat"].filter((x,i,a)=>a.indexOf(x)===i&&x!=="ferry");
    for (const id of order) if (!beaten(S,id)){ const f=W.FOES[id]; return {k:"foe",foe:id,t:W.REGIONS.naru.places.find(p=>p.id===f.place).n+"의 "+f.n+"에게 "+jo(f.kind,"을","를")+" 청한다",s:f.fact.split(".")[0]+".",place:f.place}; }
    return {k:"dan",t:W.SCHOOLS[S.school].n+" 2단에 오른다",s:"객잔 뒷방에서 남은 단 조건을 확인한다.",place:"back"};
  }
  return {jo,mastery,anyDan2,lockIn,fresh,sane,rankOf,foeSt,beaten,seals,bossOpen,game,training,choose,equip,goal};
})();
