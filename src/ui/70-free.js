/* 수련 · 자유 스도쿠 (v41 자유 스도쿠 이식).
   - 쉬움~전문가 5단계. 상대 없이 편하게 푼다.
   - 실전: 점수(v41 식)·레이팅·풀이 기록(sdk2-rec)에 남고, 내공은 '혼자 풀기'와 같은 규칙으로 받는다.
   - 자유 연습: 기록·레이팅·내공에 남지 않는다. 틀린 숫자 바로 표시, 남은 개수, 숫자 위치 보기, 후보 채우기, 메모 자동 입력을 쓸 수 있다.
   - 실전에서는 숫자를 넣는 순간 맞고 틀림을 어떤 방식으로도 드러내지 않는다. 칸을 다 채웠을 때나 점검을 눌렀을 때만 알린다.
   - 스스로 고친 오답은 감점하지 않는다. 다 채웠을 때나 점검으로 드러난 오답(rev)만 한 개 −8. */
var FREE=(function(){
  "use strict";
  const {ROW,COL,BOX,UNITS,PEERS,basicCands,digitsOf}=SV;
  const {esc,fmt,show,st,veil,toast,CLK,onLeave}=UI;
  const C=COACH, KG="sdk3-free-game", GRACE=2000;
  let F=null, cells=[], tick=0, pendT=0, aqT=0, forced=null;
  const O=()=>LEG.opts, prac=()=>!!(F&&F.casual);
  const rd=()=>{ try{ return JSON.parse(localStorage.getItem(KG)||"null"); }catch(e){ return null; } };
  function save(){ if (!F||F.over) return; try{ const o=Object.assign({},F,{ms:msNow(),run:false,plan:null,pend:null}); localStorage.setItem(KG,JSON.stringify(o)); }catch(e){} }
  function clear(){ try{ localStorage.removeItem(KG); }catch(e){} }
  const msNow=()=>F?F.ms+(F.run?CLK.now()-F.t0:0):0;
  const sec=()=>Math.floor(msNow()/1000);
  function begin(){ if (F&&!F.run&&!F.over){ F.run=true; F.t0=CLK.now(); } }
  function halt(){ if (F&&F.run){ F.ms+=CLK.now()-F.t0; F.run=false; save(); } }

  /* ---- 판 만들기 ---- */
  function shuffle(a){ for (let i=a.length-1;i>0;i--){ const j=(Math.random()*(i+1))|0; [a[i],a[j]]=[a[j],a[i]]; } return a; }
  function transform(s){
    const g=s.split("").map(Number), perm=[0,...shuffle([1,2,3,4,5,6,7,8,9])];
    const idx=()=>{ const o=[]; shuffle([0,1,2]).forEach(b=>shuffle([0,1,2]).forEach(r=>o.push(b*3+r))); return o; };
    const rs=idx(), cs=idx(), tr=Math.random()<.5, out=new Array(81);
    for (let r=0;r<9;r++) for (let c=0;c<9;c++){ const v=g[rs[r]*9+cs[c]]; out[(tr?c:r)*9+(tr?r:c)]=v?perm[v]:0; }
    return out;
  }
  function solveLogic(p){ const g=p.slice(), c=basicCands(g); for (let n=0;n<700&&g.indexOf(0)>=0;n++){ const s=SV.nextStep(g,c); if (!s) break; SV.applyStep(g,c,s); } return g; }
  function gen(L){
    if (forced){ const f=forced; forced=null; return f; }
    if (L===5){ const p=transform(XWING_BANK[(Math.random()*XWING_BANK.length)|0]); return {puz:p,sol:solveLogic(p)}; }
    return RULES.genLevel(L);
  }
  const parOf=()=>RULES.parOf(F.puz,F.level);

  /* ---- 기록 ---- */
  function logEv(a,i,d,g,extra){
    const e={t:sec(),a,ms:Math.round(CLK.now())}; if (i!=null) e.i=i; if (d!=null) e.d=d; if (g) e.g=g; if (extra) Object.assign(e,extra);
    F.log.push(e); if (F.log.length>1500) F.log.shift(); F.last=sec(); F.nudge=0;
  }
  const goodStr=()=>F.val.map((v,i)=>v===F.sol[i]?v:0).join("");
  function snap(list){ F.hist.push(list.map(i=>[i,F.val[i],F.notes[i]])); if (F.hist.length>300) F.hist.shift(); }

  /* ---- 시작 ---- */
  function start(level,casual){
    level=+level||2; const r=gen(level);
    F={level,casual:!!casual,puz:r.puz.slice(),sol:r.sol.slice(),val:r.puz.slice(),notes:Array(81).fill(0),sel:-1,fd:0,note:false,mis:0,hints:0,used:{fill:0,pos:false,coach:0},
      ms:0,run:false,t0:0,over:false,log:[],last:0,nudge:0,firsts:{},wn:{},rev:0,hist:[],plan:null,pend:null,showErr:false,typo:0,when:Date.now()};
    render(); begin(); save();
  }
  function resume(g){ F=g; F.run=false; F.hist=[]; F.plan=null; F.pend=null; render(); begin(); }
  function quit(force){
    const go=()=>{ F.over=true; clear(); clearTimeout(pendT); F=null; NAV.home(); };
    if (force===true) return go();
    halt();
    veil('<h2>판을 접을까</h2><p>지금 그만두면 이 판은 기록에 남지 않는다. 나중에 이어서 풀 수도 있다.</p>',[{t:"계속 푼다",main:1,f:()=>begin()},{t:"나중에 이어서",f:()=>{ save(); F=null; NAV.home(); }},{t:"버린다",f:go}]);
  }

  /* ---- 입력 ---- */
  function select(i){
    if (!F||F.over) return;
    if (O().dfirst && F.fd && !F.puz[i] && F.val[i]!==F.fd){ F.sel=i; press(F.fd); if (F&&!F.over){ F.sel=-1; draw(); } return; }
    F.sel=i; if (F.val[i]) F.fd=F.val[i]; draw();
  }
  function press(d){
    if (!F||F.over||!F.run) return;
    const i=F.sel;
    if (i<0||F.puz[i]){ F.fd=F.fd===d?0:d; if (i>=0&&F.puz[i]) F.sel=-1; draw(); return; }
    if (F.note){
      if (F.val[i]) return;
      snap([i]); const had=F.notes[i]&(1<<d); F.notes[i]^=1<<d; if (had && SV.pc(F.notes[i])===1) flagAuto(i);
      logEv("note",i,d); SFX.note(); F.plan=null; save(); draw(); return;
    }
    if (F.val[i]===d) return;
    if (F.pend){ if (F.pend.i===i) cancelPend(); else judgeWrong(); }
    const before=goodStr();
    snap([i,...PEERS[i]]);
    F.val[i]=d; F.notes[i]=0; F.fd=d;
    F.wn[i]={d,c:PEERS[i].filter(p=>!F.val[p]&&(F.notes[p]&(1<<d)))};
    if (d!==F.sol[i]){
      // 오타 유예: 2초 안에 지우거나 바꾸면 실수로 치지 않는다. 실전에서는 그동안도, 그 뒤에도 표시하지 않는다
      F.pend={i,d,before}; clearTimeout(pendT); pendT=setTimeout(judgeWrong,GRACE);
      if (!prac()){ PEERS[i].forEach(p=>F.notes[p]&=~(1<<d)); logEv("enter",i,d); }
      SFX.write();
    } else {
      PEERS[i].forEach(p=>{ if ((F.notes[p]&(1<<d)) ){ F.notes[p]&=~(1<<d); if (SV.pc(F.notes[p])===1&&!F.val[p]) flagAuto(p); } });
      placed(i,d,before); SFX.write();
    }
    F.plan=null; save(); draw(); checkEnd();
  }
  function placed(i,d,before){
    if (F.viaHint){ logEv("hplace",i,d,before,{k:"hint"}); return; }
    if (F.viaAuto){ logEv("aplace",i,d,before,{k:"auto"}); return; }
    const m=C.classify(before.split("").map(Number),i,d);
    logEv("place",i,d,before,{k:m.k,via:m.via});
    if (!prac()||!O().coach) return;
    if (m.k==="guess") coach("<b>앱이 아는 기법으로는 근거를 못 짚은 수다.</b><small>직접 따져서 넣었다면 괜찮다. 감으로 넣었다면 후보 두 개를 메모해 두고 하나를 지울 근거를 먼저 찾는다.</small>",7000);
    else if ((m.k==="naked"||m.k==="adv")&&!F.firsts[m.k]){ F.firsts[m.k]=1;
      coach(m.k==="naked"?"<b>'하나만 남은 칸'을 찾아냈다.</b><small>크로스해칭으로 막히면 숫자가 많이 찬 행·열·박스가 겹치는 칸을 이렇게 센다.</small>":"<b>"+C.josa(C.techName(m),"으로","로",true)+" 풀었다.</b><small>후보를 정리해야만 보이는 수다. 이번 판의 고비를 넘었다.</small>",7000); }
  }
  function judgeWrong(){
    const p=F&&F.pend; if (!p) return;
    clearTimeout(pendT); F.pend=null;
    if (F.over||F.val[p.i]!==p.d) return;
    F.mis++; logEv("wrong",p.i,p.d,p.before);
    if (prac()){ flashCell(p.i); const b=C.blocker(p.before.split("").map(Number),p.i,p.d);
      if (O().coach) coach(b?"<b>"+C.cellN(p.i)+"에 "+C.eun(p.d)+" 안 된다.</b> 같은 "+b.w+"("+C.cellN(b.cell)+")에 이미 "+C.iga(p.d)+" 있다.":"<b>"+C.eun(p.d)+" 이 칸의 후보였지만 정답이 아니다.</b><small>확신이 없으면 숫자 대신 메모로 두 후보를 적어 둔다.</small>",8000);
      SFX.wrong(); }
    save(); draw();
  }
  function cancelPend(){ if (!F.pend) return; clearTimeout(pendT); F.pend=null; F.typo++; }
  function erase(){
    if (!F||F.over||!F.run) return; const i=F.sel; if (i<0||F.puz[i]) return;
    if (!F.val[i]&&!F.notes[i]) return;
    if (F.pend&&F.pend.i===i) cancelPend();
    const w=F.val[i]&&F.wn[i]&&F.wn[i].d===F.val[i]?F.wn[i].c.filter(p=>!F.val[p]):[];
    snap([i,...w]); const d0=F.val[i]; F.val[i]=0; F.notes[i]=0; w.forEach(p=>F.notes[p]|=1<<d0); delete F.wn[i];
    logEv("erase",i); F.plan=null; save(); draw();
  }
  function undo(){
    if (!F||F.over||!F.run) return; const h=F.hist.pop(); if (!h) return;
    h.forEach(([i,v,n])=>{ F.val[i]=v; F.notes[i]=n; }); logEv("undo");
    if (F.pend&&F.val[F.pend.i]!==F.pend.d) cancelPend();
    F.sel=h[0][0]; F.plan=null; save(); draw();
  }
  function toggleNote(){ if (!F) return; F.note=!F.note; draw(); }
  /* 메모가 하나 남으면 자동 입력 (자유 연습 + 설정) */
  function flagAuto(i){ if (!O().autoone||!prac()||F.over) return; F.aq=F.aq||[]; if (F.aq.indexOf(i)<0) F.aq.push(i); clearTimeout(aqT); aqT=setTimeout(runAuto,180); }
  function runAuto(){
    if (!F||!O().autoone||!prac()||F.over||!F.run){ if (F) F.aq=[]; return; }
    while (F.aq&&F.aq.length){
      const i=F.aq.shift();
      if (!F.val[i]&&!F.puz[i]&&SV.pc(F.notes[i])===1){
        const d=digitsOf(F.notes[i])[0], sel=F.sel, fd=F.fd, note=F.note;
        F.sel=i; F.note=false; F.viaAuto=true; press(d); if (!F) return;
        F.viaAuto=false; F.note=note; F.sel=sel===i?-1:sel; F.fd=fd; F.used.auto=(F.used.auto||0)+1; save(); draw();
        if (F.aq.length){ clearTimeout(aqT); aqT=setTimeout(runAuto,180); }
        return;
      }
    }
  }
  /* 칸 후보 보기(실전, 한 번 −2) · 후보 채우기(연습) */
  function peek(){
    if (!F||F.over||!F.run) return; const i=F.sel;
    if (i<0||F.puz[i]||(F.val[i]&&F.val[i]===F.sol[i])){ coach("<b>후보를 볼 빈칸을 먼저 고른다.</b><small>칸 하나의 후보만 보여 준다. 한 번에 2점이 깎인다. 전체 후보 채우기는 자유 연습에서 쓸 수 있다.</small>",4500); return; }
    const g=F.val.map((v,k)=>v===F.sol[k]?v:0), c=basicCands(g);
    snap([i]); F.val[i]=0; F.notes[i]=c[i]&0x3FE; F.used.peek=(F.used.peek||0)+1; logEv("peek",i); SFX.note(); F.plan=null; save(); draw();
  }
  function fillCands(){
    if (!F||F.over||!F.run) return;
    const g=F.val.map((v,i)=>v===F.sol[i]?v:0), c=basicCands(g);
    snap([...Array(81).keys()]); F.used.fill=(F.used.fill||0)+1; logEv("fill");
    for (let i=0;i<81;i++) if (!F.val[i]){ F.notes[i]=c[i]&0x3FE; if (SV.pc(F.notes[i])===1) flagAuto(i); }
    save(); draw();
  }
  /* ---- 점검 ---- */
  const wrongCells=()=>{ const w=[]; for (let i=0;i<81;i++) if (F.val[i]&&F.val[i]!==F.sol[i]) w.push(i); return w; };
  function costIf(k){ const a=scoreNow().total, u=Object.assign({},F.used); F.used[k]=(F.used[k]||0)+1; const b=scoreNow().total; F.used=u; return a-b; }
  function openCheck(msg){
    if (!F||F.over||!F.run) return; if (F.pend) judgeWrong();
    const cost=k=>prac()?"":" · −"+costIf(k);
    veil('<h2>판 점검</h2><p>'+(msg||"어디서 꼬였는지 모를 때 쓴다.")+'</p>',[
      {t:"모순 짚어 주기"+cost("contra"),main:1,f:()=>doCheck("contra")},
      ...(msg?[]:[{t:"틀린 게 있는지만"+cost("chk"),f:()=>doCheck("chk")}]),
      {t:"틀린 숫자 지우기"+(prac()?"":" · 한 개 −8"),f:()=>doCheck("fix")},
      {t:"닫기"}]);
    const v=document.getElementById("veil"), p=v.querySelector(".bx>p");
    if (p) p.insertAdjacentHTML("afterend",'<p class="sm">모순 짚어 주기는 겹친 숫자나 들어갈 숫자가 없는 칸을 하나 보여 준다. 모순이 아직 없으면 감점이 없다. 틀린 숫자 지우기는 몇 개를 지울지 누르기 전에는 알 수 없다.</p>');
  }
  function doCheck(k){
    const w=wrongCells(), ch=n=>{ if (!prac()) F.used[n]=(F.used[n]||0)+1; logEv("check",null,null,null,{k:n}); };
    if (k==="chk"){
      ch("chk");
      if (!w.length) coach("<b>지금까지 넣은 숫자는 모두 맞다.</b><small>막힌 건 실수 때문이 아니다. 아직 안 쓴 기법이 필요한 자리일 수 있다.</small>",7000,1);
      else { const ts=F.log.filter(e=>(e.a==="enter"||e.a==="place")&&w.indexOf(e.i)>=0&&F.val[e.i]===e.d).map(e=>e.t), t0=ts.length?Math.min(...ts):null;
        coach("<b>틀린 숫자가 "+w.length+"개 있다.</b><small>"+(t0!=null?"가장 먼저 틀린 것은 "+fmt(t0)+"쯤 넣은 숫자다. ":"")+"그 뒤에 그 숫자를 근거로 넣은 수도 의심한다.</small>",9000,1); }
    }
    if (k==="contra"){
      const c=C.findContra(F.val);
      if (!c){ logEv("check",null,null,null,{k:"contra0"}); coach(w.length?"<b>아직 겉으로 드러난 모순은 없다.</b><small>점수는 그대로다.</small>":"<b>모순이 없다. 넣은 숫자도 다 맞다.</b><small>점수는 그대로다.</small>",8000,1); save(); draw(); return; }
      ch("contra"); let cl,hot=[],msg;
      if (c.k==="dup"){ cl=c.u.cells; hot=c.cells; msg="<b>"+C.unitN(c.u)+"에 "+C.iga(c.d)+" 두 번 들어가 있다.</b><small>둘 중 하나는 틀렸다.</small>"; }
      else if (c.k==="empty"){ cl=PEERS[c.i]; hot=[c.i]; msg="<b>"+C.cellN(c.i)+"에는 1~9 중 들어갈 숫자가 없다.</b><small>이 칸의 행·열·박스에 있는 숫자 중 하나가 틀렸다.</small>"; }
      else { cl=c.u.cells; msg="<b>"+C.unitN(c.u)+"에 "+C.iga(c.d)+" 들어갈 자리가 없다.</b><small>막고 있는 "+c.d+" 중 하나가 틀렸다.</small>"; }
      F.plan={contra:{cells:cl,hot}}; F.sel=-1; coach(msg,0,1);
    }
    if (k==="fix"){
      if (!w.length){ coach("<b>틀린 숫자가 없다.</b><small>점수는 그대로다.</small>",7000,1); logEv("check",null,null,null,{k:"fix0"}); save(); draw(); return; }
      logEv("check",null,null,null,{k:"fix"}); eraseWrong(w);
      coach("<b>틀린 숫자 "+w.length+"개를 지웠다."+(prac()?"":" (−"+w.length*8+")")+"</b><small>지운 칸을 잠깐 표시해 둔다. 그 숫자 때문에 지워진 메모는 되살렸다.</small>",7000,1);
    }
    save(); draw();
  }
  function eraseWrong(w){
    if (!prac()) F.rev=(F.rev||0)+w.length;
    const back=new Set(); w.forEach(i=>{ const r=F.wn[i]; if (r&&r.d===F.val[i]) r.c.forEach(p=>back.add(p)); });
    snap([...w,...back]);
    w.forEach(i=>{ const d=F.val[i]; F.val[i]=0; F.notes[i]=0; const r=F.wn[i]; if (r&&r.d===d) r.c.forEach(p=>{ if (!F.val[p]&&w.indexOf(p)<0) F.notes[p]|=1<<d; }); delete F.wn[i]; });
    F.plan={contra:{cells:[],hot:w}}; F.sel=-1;
  }
  /* ---- 힌트 ---- */
  function hint(){
    if (!F||F.over||!F.run) return; if (F.pend) judgeWrong();
    const w=wrongCells();
    if (w.length && !prac() && !F.showErr){ F.used.chk=(F.used.chk||0)+1; logEv("check",null,null,null,{k:"hint"}); save(); return openCheck("틀린 숫자가 있어서 다음 수를 계산할 수 없다. 여기까지 알려 준 것으로 −2다."); }
    if (w.length){ F.plan={wrong:w}; draw(); return coach("<b>틀린 숫자가 "+w.length+"개 있다.</b><small>"+w.slice(0,4).map(C.cellN).join(", ")+(w.length>4?" 외":"")+". 먼저 지우고 다시 누른다.</small>",8000,1); }
    const g=F.val.slice(), c=basicCands(g), steps=[]; let s;
    for (let n=0;n<30;n++){ s=SV.nextStep(g,c); if (!s) break; steps.push(s); if (s.k==="hidden"||s.k==="naked") break; SV.applyStep(g,c,s); }
    if (!s) return coach("<b>이 판은 여기서 다루는 기법으로는 다음 수를 찾지 못했다.</b>",6000,1);
    F.hints++; logEv("hint",s.cell,s.d,F.val.join("")); F.plan={steps,place:s}; F.sel=-1; save(); draw();
    UI.sheet('<div class="fhint"><p class="k">힌트 · '+esc(C.stepText(s).t)+(prac()||F.hints>5?'':' · −6')+'</p>'+(steps.length>1?'<p class="sm">후보를 먼저 정리해야 다음 수가 보이는 판이다.</p>':'')+
      '<ol>'+steps.map(st=>'<li>'+esc(C.stepText(st).x)+' <span class="ftag">'+esc(C.stepText(st).t)+'</span></li>').join("")+'</ol><button class="act main" data-apply>이 수를 넣는다</button></div>',
      el=>{ el.querySelector("[data-apply]").onclick=()=>{ UI.sheetOff(); applyHint(); }; });
  }
  function applyHint(){ if (!F||!F.plan||!F.plan.place) return; const s=F.plan.place; F.sel=s.cell; const n=F.note; F.note=false; F.viaHint=true; press(s.d); if (!F) return; F.viaHint=false; F.note=n; draw(); }

  /* ---- 코치 귀띔 (멈춰 있을 때) ---- */
  let coachT=0;
  function coach(html,ms,always){
    if (!always && !O().coach) return;
    const b=document.querySelector(".fcoach"); if (!b) return;
    b.innerHTML=html+'<button class="x" aria-label="닫기">닫기</button>'; b.hidden=false; b.querySelector(".x").onclick=()=>{ b.hidden=true; };
    clearTimeout(coachT); if (ms) coachT=setTimeout(()=>{ b.hidden=true; },ms);
  }
  function coachTick(){
    if (!O().coach||!F||F.over||!F.run) return;
    const idle=sec()-F.last, t1=F.level>=4?75:50, t2=t1+45;
    if ((idle===t1&&F.nudge===0)||(idle===t2&&F.nudge===1)){
      const m=C.firstMove(goodStr().split("").map(Number)); if (!m) return;
      F.nudge++; F.used.coach=(F.used.coach||0)+1; save();
      const s=m.step;
      if (F.nudge===1){
        const tip=m.k==="box"?"숫자 하나를 정해 박스 9개를 차례로 훑는다.":m.k==="line"?"박스 말고 빈칸이 적은 행이나 열을 기준으로 본다.":m.k==="naked"?"숫자가 많이 찬 행·열·박스가 겹치는 빈칸을 골라 1부터 9까지 센다.":"후보를 적어 둔 다음 "+m.via.map(v=>C.ADVN[v]).filter((v,j,a)=>a.indexOf(v)===j).join(", ")+" 모양을 찾는다.";
        coach("<b>"+C.secTxt(idle)+"째 멈춰 있다. 지금은 '"+C.techName(m)+"'"+C.josa(C.techName(m),"으로","로",true).slice(C.techName(m).length)+" 풀리는 곳이 있다.</b><small>"+tip+(prac()?"":" (귀띔 −2점)")+"</small>",0);
      } else {
        const where=m.base==="naked"?C.BOXN[BOX(s.cell)]+" 박스 쪽":C.unitN(s.unit);
        coach("<b>조금 더 구체적으로: "+C.josa(where,"을","를")+" 본다.</b><small>"+(m.base==="naked"?"그 박스 안에 후보가 하나뿐인 칸이 있다.":"거기서 "+C.iga(s.d)+" 들어갈 자리가 하나뿐이다.")+(prac()?"":" (귀띔 −2점)")+"</small>",0);
      }
    }
  }

  /* ---- 점수 · 끝 ---- */
  const scoreNow=()=>RULES.score({sec:sec(),par:parOf(),rev:F.rev,mis:F.mis,casual:prac(),hints:F.hints,used:F.used});
  const hollow=()=>RULES.hollow(F.log.filter(e=>(e.a==="place"||e.a==="enter"||e.a==="wrong")&&e.ms).map(e=>e.ms),sec(),parOf());
  function checkEnd(){
    if (!F||F.val.indexOf(0)>=0) return;
    const w=wrongCells();
    if (w.length){
      if (!prac()){
        if (F.pend) judgeWrong();
        logEv("check",null,null,null,{k:"full"}); eraseWrong(w); save(); draw();
        halt(); veil('<h2>아직 끝나지 않았다</h2><p>칸은 다 찼는데 틀린 숫자가 '+w.length+'개 있었다. 그 칸을 비웠다. 한 개에 −8점.</p><p class="sm">그 숫자 때문에 지워진 메모는 되살렸다.</p>',[{t:"이어서 푼다",main:1,f:()=>{ begin(); draw(); }}]);
      }
      return;
    }
    clearTimeout(pendT); F.pend=null; halt(); F.over=true; F.sel=-1; F.fd=0;
    const sc=scoreNow(), t=sec();
    clear(); SFX.win();
    const base={level:F.level,sec:t,mis:F.mis,rev:F.rev,hints:F.hints,used:F.used,sc,puz:F.puz.join(""),sol:F.sol.join(""),log:F.log};
    let rec=null, res=null, voided=false, R=null;
    if (prac()){ R=LEG.practice(base); }
    else if (hollow()){ voided=true; R=LEG.practice(base); }
    else {
      rec=LEG.record(Object.assign({src:"free"},base)); R=LEG.repById(rec.rid);
      const g={kind:"solo",tier:0,mode:"solo",foe:null,sc,v:{win:null},sec:t,stalls:F.log.filter((e,k,a)=>k&&(e.a==="place")&&e.t-a[k-1].t>20).length,slips:F.mis,subs:F.rev?1:0,today:UI.today(),when:F.when,level:F.level};
      try{ res=GROW.game(st.S,g); st.set(res.S); }catch(e){ res=null; }
    }
    const done=F; F=null;
    result({done,sc,rec,res,voided,R});
  }
  function bar(label,val,max,detail){ return '<div class="fbar"><div><span>'+label+'</span><b>'+val+'<small> / '+max+'</small></b></div><i><em style="width:'+(val/max*100)+'%"></em></i><p>'+detail+'</p></div>'; }
  function rateLine(rt,level){
    if (!rt) return "";
    const t=LEG.tierOf(rt.after), tb=rt.before==null?null:LEG.tierOf(rt.before), d=rt.before==null?null:rt.after-rt.before, up=tb&&t.i>tb.i;
    const cap=LEG.LBASE[level]+180;
    const note=up?"<b>"+C.josa(t.name,"으로","로",true)+" 올라갔다.</b>":t.next&&cap<t.next[0]&&level<5?"이 난이도로 낼 수 있는 실력치는 최대 "+cap+"이다. "+t.next[1]+"("+t.next[0]+")로 가려면 "+LEG.LVN[level+1]+" 이상을 푼다.":"이번 판 실력치 "+rt.p;
    if (rt.prov) return '<div class="frate"><span class="tier">측정 중</span> 레이팅 '+(rt.before==null?'<b>'+rt.after+'</b>':rt.before+' → <b>'+rt.after+'</b>')+' · '+rt.n+'/'+LEG.PROV+'판<p>공식 판이 '+LEG.PROV+'판 쌓일 때까지는 한 판마다 크게 움직인다.</p></div>';
    return '<div class="frate"><span class="tier">'+t.name+'</span> 레이팅 '+(rt.before==null?'<b>'+rt.after+'</b> 첫 측정':rt.before+' → <b>'+rt.after+'</b> ('+(d>=0?'+':'−')+Math.abs(d)+')')+'<p>'+note+'</p></div>';
  }
  function tipFor(sc,d){
    if (sc.total>=95) return d.level<5?"거의 흠이 없다. "+LEG.LVN[d.level+1]+" 난이도로 올라갈 때다.":"전문가 난이도를 이 점수로 풀었다.";
    const w=[["time",sc.time/40],["acc",sc.acc/30],["ind",sc.ind/30]].sort((a,b)=>a[1]-b[1])[0][0];
    if (w==="time") return "시간이 가장 아쉬웠다. 숫자 하나를 정해 박스 9개를 차례로 훑는 순서를 지킨다.";
    if (w==="acc") return "오답 하나가 8점이다. 확신이 없으면 숫자 대신 메모로 적어 둔다.";
    if (d.used.contra||d.used.chk) return "실수는 막힌 곳보다 훨씬 앞에서 생긴다. '이 칸이어야 하는 이유'를 한 문장으로 말할 수 있을 때만 넣는다.";
    if (d.used.peek) return "칸 후보 보기를 누르기 전에 그 칸의 행·열·박스를 1부터 9까지 직접 센다.";
    if (d.hints) return "힌트를 누르기 전에 1분만 더 찾는다. 힌트 하나가 6점이다.";
    return "코치 귀띔이 뜨기 전에 다음 수를 찾으면 '혼자 힘으로'도 만점이다.";
  }
  function result(o){
    const d=o.done, sc=o.sc, L=d.level, casual=d.casual;
    const head=casual?"자유 연습":o.voided?"기록하지 않은 판":o.rec&&o.rec.isTop?"최고 점수 경신":o.rec&&o.rec.isBestTime?"최단 기록 경신":"완성";
    const G=!casual&&o.res&&RESULT.gains?RESULT.gains({ev:o.res.ev}):{gifts:"",lines:""};
    const pen=casual?(d.mis?"오답 "+d.mis+"번 −"+d.mis*8:"오답 없이 풀었다"):(d.rev?"앱이 찾아낸 오답 "+d.rev+"개 −"+d.rev*8+(d.mis>d.rev?" · 스스로 고친 오답 "+(d.mis-d.rev)+"개는 감점 없음":""):d.mis?"틀린 숫자 "+d.mis+"개를 스스로 찾아 고쳤다":"오답 없이 풀었다");
    show("fres",'<div class="pad"><div class="fhead"><span class="seal big g-'+sc.grade+'">'+sc.grade+'</span><div><p class="k">'+LEG.LVN[L]+' · '+head+'</p><h1>'+sc.total+'<small>점</small></h1>'+(casual||o.voided?'':'<p class="sm">+'+(sc.total*LEG.MULT[L]).toLocaleString()+' 포인트 (×'+LEG.MULT[L]+')</p>')+'</div></div>'+
      bar("시간",sc.time,40,fmt(d.ms/1000)+" · 기준 "+fmt(sc.par)+" (기준의 60% 안에 풀면 만점)")+bar("정확도",sc.acc,30,pen)+bar("혼자 힘으로",sc.ind,30,sc.cuts.length?esc(sc.cuts.join(" · ")):"도움 기능 없이 풀었다")+
      (casual?'<p class="note">자유 연습이라 레이팅·풀이 기록·내공에 남기지 않았다.</p>':o.voided?'<p class="note">사람이 할 수 없을 만큼 빠르게 채운 판이라 공식 기록·레이팅·내공에 남기지 않았다.</p>':rateLine(o.rec.rt,L)+(G.gifts?'<div class="rewards">'+G.gifts+'</div>':'')+G.lines)+
      '<p class="tip">'+tipFor(sc,d)+'</p></div>'+
      '<div class="btns"><button class="act main" data-again>같은 난이도 새 판</button>'+(L<5?'<button class="act" data-up>'+LEG.LVN[L+1]+' 도전</button>':'<button class="act" data-back>수련으로</button>')+'</div>'+
      '<div class="pad"><button class="lnk" data-rep>코치 분석 · 이번 판 풀이 과정</button>'+(L<5?' <button class="lnk" data-back>수련으로</button>':'')+'</div>',el=>{
      el.querySelector("[data-again]").onclick=()=>start(L,casual);
      const up=el.querySelector("[data-up]"); if (up) up.onclick=()=>start(L+1,casual);
      el.querySelectorAll("[data-back]").forEach(b=>b.onclick=()=>NAV.go("su"));
      el.querySelector("[data-rep]").onclick=()=>REPORT.open(o.R,{back:()=>NAV.go("rec")});
      if (G.gifts||G.lines) RESULT.bind&&RESULT.bind(el,{ev:o.res.ev});
      const kd=e=>{ if (e.key==="Enter"&&document.getElementById("veil").hidden){ e.preventDefault(); start(L,casual); } }; addEventListener("keydown",kd); onLeave(()=>removeEventListener("keydown",kd));
    });
  }

  /* ---- 화면 ---- */
  function render(){
    const lab=LEG.LVN[F.level]+(prac()?" · 자유 연습":" · 실전");
    const html='<div class="top"><button class="x" data-x>그만</button><div class="md">'+lab+'</div><div class="clk" data-clk'+(O().hideTime?' hidden':'')+'>00:00</div><button class="x" data-pause aria-label="잠깐 쉬기">쉼</button></div>'+
      '<div class="bd"><div class="fbar0"><span data-need></span></div><div id="board"></div></div>'+
      '<div class="side"><div class="fcoach" hidden></div><div class="keys" data-keys>'+[1,2,3,4,5,6,7,8,9].map(d=>'<button data-d="'+d+'">'+d+'<small></small></button>').join("")+'</div>'+
      '<div class="tools"><button data-t="memo">메모</button><button data-t="erase">지우기</button><button data-t="undo">되돌리기</button><button data-t="hint">힌트</button></div>'+
      '<div class="tools t2"><button data-t="cand">'+(prac()?"후보 채우기":"칸 후보")+'</button><button data-t="check">점검</button>'+(O().office?'<button data-t="boss">업무 화면</button>':'')+'</div></div>';
    show("play",html,el=>{
      el.classList.add("free");
      const b=el.querySelector("#board"); cells=[];
      for (let i=0;i<81;i++){ const c=document.createElement("div"); c.dataset.i=i; c.onpointerdown=e=>{ e.preventDefault(); select(i); }; b.appendChild(c); cells.push(c); }
      el.querySelectorAll("[data-d]").forEach(k=>k.onclick=()=>press(+k.dataset.d));
      const T=(k,f)=>{ const x=el.querySelector('[data-t="'+k+'"]'); if (x) x.onclick=f; };
      T("memo",toggleNote); T("erase",erase); T("undo",undo); T("hint",hint); T("check",()=>openCheck()); T("cand",()=>prac()?fillCands():peek()); T("boss",()=>OFFICE.toggle());
      el.querySelector("[data-x]").onclick=()=>quit();
      el.querySelector("[data-pause]").onclick=pause;
      const kd=e=>keys(e); addEventListener("keydown",kd);
      const vis=()=>{ if (document.hidden) halt(); else if (F&&!F.over&&!F.paused&&!OFFICE.on) begin(); };
      document.addEventListener("visibilitychange",vis);
      clearInterval(tick); tick=setInterval(()=>{ if (!F||F.over||!F.run) return; clock(); coachTick(); if (sec()%5===0) save(); },1000);
      onLeave(()=>{ clearInterval(tick); removeEventListener("keydown",kd); document.removeEventListener("visibilitychange",vis); clearTimeout(pendT); clearTimeout(aqT); if (F&&!F.over){ halt(); } });
      draw();
    });
  }
  function clock(){ const c=document.querySelector("[data-clk]"); if (c) c.textContent=fmt(sec()); }
  function pause(){
    if (!F||F.over) return; F.paused=true; halt(); draw();
    veil('<h2>잠깐 쉬는 중</h2><p>'+LEG.LVN[F.level]+(O().hideTime?'':' · '+fmt(sec()))+'</p>',[{t:"이어서 푼다",main:1,f:()=>{ F.paused=false; begin(); draw(); }}]);
  }
  function flashCell(i){ const c=cells[i]; if (!c) return; c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); }
  function draw(){
    if (!F||!cells.length) return;
    const P=prac(), s=F.sel, sv=s>=0&&F.val[s]?F.val[s]:F.fd, plan=F.plan, good=F.val.map((v,i)=>v===F.sol[i]?v:0);
    const steps=plan&&plan.steps, one=O().one&&!F.over&&!steps?C.oneMap(F.val):null;
    let pos=null; if (P&&O().pos&&sv&&!steps){ if (!F.over) F.used.pos=true; const c=basicCands(good); pos=i=>!F.val[i]&&(c[i]&(1<<sv)); }
    const bad=P||F.showErr?i=>F.val[i]&&F.val[i]!==F.sol[i]&&!(F.pend&&F.pend.i===i):plan&&plan.wrong?i=>plan.wrong.indexOf(i)>=0:null;
    let area=new Set(), key=new Set(), tgt=new Set(), strike={}, focus=null, notesOver=null;
    if (plan&&plan.contra){ plan.contra.cells.forEach(i=>area.add(i)); plan.contra.hot.forEach(i=>tgt.add(i)); }
    if (steps){ const p=plan.place; steps.forEach(st=>{ (st.cells||st.corners||[]).forEach(i=>key.add(i)); if (st.elims) st.elims.forEach(([i,x])=>(strike[i]=strike[i]||new Set()).add(x)); });
      (p.k==="hidden"?p.unit.cells:PEERS[p.cell]).forEach(i=>area.add(i)); tgt.add(p.cell); focus=p.d; if (steps.length>1) notesOver=basicCands(good); }
    for (let i=0;i<81;i++){
      const c=cells[i], v=F.val[i]; let k="c";
      if (COL(i)%3===2&&COL(i)<8) k+=" br"; if (ROW(i)%3===2&&ROW(i)<8) k+=" bb";
      if ((((ROW(i)/3)|0)+((COL(i)/3)|0))%2) k+=" alt";
      if (F.puz[i]) k+=" gv"; else if (v) k+=" us";
      if (s>=0&&i!==s&&(ROW(i)===ROW(s)||COL(i)===COL(s)||BOX(i)===BOX(s))) k+=" pe";
      if (sv&&v===sv&&i!==s) k+=" sd";
      if (pos&&pos(i)) k+=" ps";
      if (area.has(i)) k+=" ar"; if (key.has(i)) k+=" ky"; if (tgt.has(i)) k+=" tg";
      if (i===s) k+=" sel";
      if (bad&&bad(i)) k+=" bad";
      c.className=k;
      let h="";
      if (v) h=String(v);
      else if (one&&one[i]) h='<span class="one">'+one[i]+'</span>';
      else { const m=notesOver?notesOver[i]&0x3FE:F.notes[i]; if (m){ h='<div class="nt">'; for (let d=1;d<=9;d++){ const on=m&(1<<d); const cl=on&&strike[i]&&strike[i].has(d)?' class="k"':on&&focus===d?' class="f"':''; h+='<span'+cl+'>'+(on?d:"")+'</span>'; } h+='</div>'; } }
      if (c.innerHTML!==h) c.innerHTML=h;
    }
    const cnt=Array(10).fill(0); (P?good:F.val).forEach(v=>cnt[v]++);
    document.querySelectorAll(".free [data-d]").forEach(b=>{ const d=+b.dataset.d, left=9-cnt[d]; b.classList.toggle("dn",P&&left<=0); b.classList.toggle("on",F.fd===d&&s<0); b.querySelector("small").textContent=P&&left>0?left:""; });
    const kk=document.querySelector(".free [data-keys]"); kk&&kk.classList.toggle("memo",F.note);
    const mb=document.querySelector('.free [data-t="memo"]'); mb&&mb.classList.toggle("on",F.note);
    const nd=document.querySelector("[data-need]"); if (nd) nd.textContent=(O().dfirst?(F.fd?"숫자 먼저 · "+F.fd+" 고름 · ":"숫자 먼저 · 숫자를 먼저 고른다 · "):"")+LEG.NEED[F.level];
    const b=document.getElementById("board"); if (b) b.style.visibility=F.paused?"hidden":"";
    clock();
  }
  function keyDigit(e){ const m=/^(Digit|Numpad)([1-9])$/.exec(e.code||""); if (m) return +m[2]; return /^[1-9]$/.test(e.key)?+e.key:0; }
  function keys(e){
    if (!F||OFFICE.on||!document.getElementById("veil").hidden||document.getElementById("sheet")) return;
    const k=e.key, kd=keyDigit(e);
    if (e.metaKey||e.ctrlKey){ if (k==="z"){ e.preventDefault(); undo(); } return; }
    if (kd){ e.preventDefault(); return press(kd); }
    if (k==="Backspace"||k==="Delete"||e.code==="Digit0"||e.code==="Numpad0"){ e.preventDefault(); return erase(); }
    if (e.code==="KeyN"){ e.preventDefault(); return toggleNote(); }
    if (e.code==="KeyH") return hint();
    if (e.code==="KeyR"){ e.preventDefault(); const L=F.level,c=F.casual, moved=F.val.some((v,i)=>v&&!F.puz[i]); if (!moved) return start(L,c); halt(); return veil('<h2>새 판을 시작할까</h2><p>지금 풀던 판은 사라진다.</p>',[{t:"계속 푼다",main:1,f:()=>begin()},{t:LEG.LVN[L]+" 새 판",f:()=>start(L,c)}]); }
    if (k===" "){ e.preventDefault(); return pause(); }
    if (k==="Escape"){ F.sel=-1; F.fd=0; F.plan=null; return draw(); }
    const mv={ArrowUp:-9,ArrowDown:9,ArrowLeft:-1,ArrowRight:1}[k];
    if (mv!==undefined&&!F.over){ e.preventDefault(); let i=F.sel<0?40:F.sel; if (mv===-1&&COL(i)===0) i+=8; else if (mv===1&&COL(i)===8) i-=8; else i=(i+mv+81)%81; F.sel=i; if (F.val[i]) F.fd=F.val[i]; draw(); }
  }

  /* ---- 수련 · 자유 스도쿠 첫 화면 ---- */
  function menu(){
    const g=rd(), R=LEG.rec, casual=LEG.opts.casual;
    const row=L=>{ const r=Object.assign({n:0,best:0,sum:0,top:0},R[L]||{});
      return '<button class="hrow" data-l="'+L+'"><div><b>'+LEG.LVN[L]+'</b><small>'+LEG.TECHSUB[L]+' · 기준 '+fmt(LEG.PAR[L])+'</small></div><span>'+(r.n?r.n+'판 · 최고 '+r.top+' · 최단 '+(r.best?fmt(r.best):'–'):'아직 없음')+'</span></button>'; };
    show("hubs free-menu",'<div class="pad"><button class="back" data-back>수련</button><h1>자유 스도쿠</h1><p class="sm">상대 없이 푼다. 실전은 점수·레이팅·풀이 기록에 남고, 내공은 혼자 풀기와 같은 규칙으로 받는다.</p>'+
      (g&&!g.over?'<button class="hrow cont" data-cont><div><b>풀던 판 이어서</b><small>'+LEG.LVN[g.level]+(g.casual?' · 자유 연습':' · 실전')+' · '+fmt(g.ms/1000)+'까지</small></div><span>이어 푼다</span></button>':'')+
      '<div class="seg" data-mode><button data-m="0" class="'+(casual?'':'on')+'">실전</button><button data-m="1" class="'+(casual?'on':'')+'">자유 연습</button></div>'+
      '<p class="sm mode-note">'+(casual?'자유 연습: 기록에 남지 않는다. 틀린 숫자 바로 표시, 남은 개수, 후보 채우기를 쓸 수 있다.':'실전: 판을 다 채우거나 점검을 누를 때만 맞고 틀림을 알려 준다.')+'</p>'+
      '<div class="hlist">'+[1,2,3,4,5].map(row).join("")+'</div></div>',el=>{
      el.querySelector("[data-back]").onclick=()=>NAV.go("su");
      const c=el.querySelector("[data-cont]"); if (c) c.onclick=()=>resume(g);
      el.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{ LEG.setOpt("casual",b.dataset.m==="1"); menu(); });
      el.querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>{
        const go=()=>start(+b.dataset.l,LEG.opts.casual);
        if (g&&!g.over) veil('<h2>새 판을 시작할까</h2><p>풀던 '+LEG.LVN[g.level]+' 판은 사라진다.</p>',[{t:"새로 시작",main:1,f:go},{t:"풀던 판 이어서",f:()=>resume(g)}]); else go();
      });
    });
  }
  return {menu,start,resume,quit,select,press,erase,undo,hint,applyHint,peek,fillCands,openCheck,doCheck,toggleNote,load:rd,
    halt,begin,save,get F(){ return F; },set forced(p){ forced=p; },sec,draw,KG};
})();
