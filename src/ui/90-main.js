/* 시작 · 이어 풀기 · 테스트 훅 */
(function(){
  "use strict";
  const {st,veil}=UI;
  function boot(){
    try{ SETTINGS.applyAll(); }catch(e){}
    try{ SYNC.init(); }catch(e){}
    const fg=FREE.load();
    if (fg && fg.puz && !fg.over && !STORE.loadGame()){
      NAV.go("kang");
      veil('<h2>풀던 판이 있다</h2><p>자유 스도쿠 · '+LEG.LVN[fg.level]+(fg.casual?' · 자유 연습':' · 실전')+' · '+UI.fmt(fg.ms/1000)+'까지 풀었다. 시간은 멈춰 있었다.</p>',[{t:"이어서 푼다",main:1,f:()=>{ NAV.cur="su"; FREE.resume(fg); }},{t:"나중에"}]);
      return;
    }
    const g=STORE.loadGame();
    if (g && g.puz && !g.over){
      NAV.go("kang");
      veil('<h2>풀던 판이 있다</h2><p>'+(g.who||g.foe?GROW.jo((g.who||WORLD.FOES[g.foe]).n,"과","와")+"의 비무":"혼자 풀기")+' · '+UI.fmt(g.ms/1000)+'까지 풀었다. 시간은 멈춰 있었다.</p>',[{t:"이어서 푼다",main:1,f:()=>PLAY.resume(g)},{t:"버린다",f:()=>STORE.clearGame()}]);
      return;
    }
    if (!st.S.seen.intro) INTRO.show(); else NAV.go("kang");
  }
  addEventListener("popstate",()=>{
    if (UI.popSkip()) return;
    const v=document.getElementById("veil");
    if (PLAY.P && !PLAY.P.over && UI.cur==="play"){ try{ history.pushState({v50:"sub"},""); }catch(e){} if (v.hidden) PLAY.quit(); return; }
    if (FREE.F && !FREE.F.over && UI.cur==="play"){ try{ history.pushState({v50:"sub"},""); }catch(e){} if (v.hidden) FREE.quit(); return; }
    v.hidden=true; const top=/^(reg|hub-)/.test(UI.cur||""); if (top) NAV.go("kang"); else NAV.home();
  });
  // 자동 검증용. 화면 버튼은 실제로 누르고, 숫자 입력만 이 훅으로 빠르게 넣는다.
  window.__v50={
    get S(){ return st.S; }, get P(){ return PLAY.P; }, get T(){ return TRAINUI.T; },
    adv(sec){ UI.CLK.skew+=sec*1000; },
    nextPuzzle(p){ PLAY.forced=p; },
    gen(L){ return RULES.genLevel(L||2); },
    // 판을 채운다. order: 칸 순서(없으면 상대 성향 없는 논리 순서), total: 걸릴 초, wrong: 틀리게 놓았다가 고칠 칸 수, sub: 틀린 채로 제출할 칸 수
    fill(o){ o=o||{}; const P=PLAY.P, emp=[]; for (let i=0;i<81;i++) if(!P.g[i]) emp.push(i);
      let ord=o.order||(o.sel?RIVAL.plan(P.puz,{sel:o.sel,order:o.boxOrder,tempo:[1,1,1],pace:1,seed:3},P.par).ticks.map(t=>t.i):emp); ord=ord.filter(i=>!P.g[i]); if (o.count) ord=ord.slice(0,o.count);
      const per=(o.total||300)/ord.length;
      ord.forEach((i,k)=>{ UI.CLK.skew+=per*1000; PLAY.select(i);
        if (k<(o.wrong||0)){ PLAY.press(P.sol[i]%9+1); PLAY.press(P.sol[i]); }
        else if (k>=ord.length-(o.sub||0)) PLAY.press(P.sol[i]%9+1);
        else PLAY.press(P.sol[i]); });
    },
    fixRest(sec){ const P=PLAY.P; if (!P) return; const per=(sec||10)/Math.max(1,P.g.filter(v=>!v).length); for (let i=0;i<81;i++) if(!P.g[i]){ UI.CLK.skew+=per*1000; PLAY.select(i); PLAY.press(P.sol[i]); } },
    trainSolve(miss){ const T=TRAINUI.T; let m=miss||0, guard=0; while (T && !T.over && !T.s.done && guard++<200){ const s=T.s, mv=TRAIN.moves(s.g).filter(x=>s.kind!=="box"||SV.BOX(x.i)===s.box)[0];
      if (m>0){ const bad=[...Array(81).keys()].find(i=>!s.g[i]&&!TRAIN.moves(s.g).some(x=>x.i===i)); if (bad!=null){ TRAINUI.select(bad); TRAINUI.pick(1); m--; if (T.over) break; continue; } }
      if (!mv) break; UI.CLK.skew+=5000; TRAINUI.select(mv.i); TRAINUI.pick(mv.d); } },
    days(n){ UI.dayShift=n; },
    // v54 자유 스도쿠: 판을 채운다(order 없으면 빈칸 순서). total: 걸릴 초, wrong: 틀리게 놓았다가 고칠 칸 수, sub: 틀린 채로 둘 칸 수
    get F(){ return FREE.F; },
    ffill(o){ o=o||{}; const F=FREE.F, emp=[]; for (let i=0;i<81;i++) if(!F.val[i]) emp.push(i); let ord=(o.order||emp).filter(i=>!F.val[i]); if (o.count) ord=ord.slice(0,o.count);
      const per=(o.total||300)/Math.max(1,ord.length);
      ord.forEach((i,k)=>{ if (!FREE.F) return; UI.CLK.skew+=per*1000; FREE.select(i);
        if (k<(o.wrong||0)){ FREE.press(F.sol[i]%9+1); FREE.press(F.sol[i]); }
        else if (k>=ord.length-(o.sub||0)) FREE.press(F.sol[i]%9+1);
        else FREE.press(F.sol[i]); }); },
    reset(){ STORE.reset(); st.set(GROW.fresh()); }
  };
  boot();
})();
