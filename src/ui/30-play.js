/* 판 풀기: 실전 규칙은 v41과 같다.
   - 판 도중엔 맞고 틀림을 알려주지 않는다. 칸을 다 채웠을 때만 확인하고, 틀린 칸은 지우고 한 칸에 −8 (v41과 동일).
   - 스스로 고친 숫자는 감점 없음. 힌트·자동 입력 없음(혼자 힘 30 그대로).
   - 비무 승패는 VERDICT 가 기록(log)만 보고 따로 정한다. */
var PLAY=(function(){
  "use strict";
  const {BOX,ROW,COL}=SV;
  const {esc,fmt,show,st,veil,toast,CLK,onLeave,jo}=UI;
  let P=null, cells=[], tick=0;
  const MODEN={solo:"혼자 풀기",race:"추월전",clean:"정확성 비무",zone:"구역전"};
  // 문제 고르기: 테스트가 __v50.nextPuzzle 로 정해 줄 수 있다
  let forced=null;
  function pickPuzzle(L){ if (forced){ const f=forced; forced=null; return f; } return RULES.genLevel(L); }
  // 상대 표시 정보: 기본 상대는 FOES, 손님·사부·그림자는 판을 만들 때 넣은 P.who
  const opp=()=>P&&(P.who||(P.foe?{id:P.foe,n:WORLD.FOES[P.foe].n,look:WORLD.FOES[P.foe].look}:null));
  const cond=()=>(P&&P.opt&&P.opt.cond)||[];
  // 조건이 막는 행동이면 이유를 알리고 true
  function blocked(act,i,d){ if (!cond().length||typeof COND==="undefined") return false; const r=COND.blocks({puz:P.puz,g:P.g,log:P.log,cond:cond()},act,i,d); if (r){ toast(r); return true; } return false; }
  function toggleMemo(){ if (!P.memo && blocked("memo")) return; P.memo=!P.memo; draw(); }
  const sec=()=>P?(P.ms+(P.run?CLK.now()-P.t0:0))/1000:0;
  function start(o){
    P=Object.assign({g:o.puz.slice(),notes:Array(81).fill(0),sel:-1,memo:false,log:[],hist:[],rev:0,ms:0,run:false,t0:0,over:false,lost:null,bad:[],badT:0,when:Date.now()},o);
    P.sel=P.g.indexOf(0); begin(); render();
  }
  /* v52: BOUT.make 결과로 판을 연다 (기본 상대·심화·손님·사부·그림자 공통) */
  function bout(b,extra){
    const S=st.S;
    start(Object.assign({mode:b.mode,kind:b.kind,tier:b.tier|0,vid:b.vid||null,foe:b.kind==="foe"||b.kind==="deep"?b.id:null,
      who:b.kind==="foe"||b.kind==="deep"?null:b.who,foeP:b.foe,puz:b.puz,sol:b.sol,par:b.par,plan:b.plan,keep:b.keep||null,
      opt:Object.assign({reveal:S.opt.reveal,strict:S.opt.strict},b.opt)},extra||{}));
  }
  function begin(){ P.run=true; P.t0=CLK.now(); }
  function pause(){ if (P&&P.run){ P.ms+=CLK.now()-P.t0; P.run=false; save(); } }
  function save(){ if (!P||P.over) return; const c=Object.assign({},P,{ms:P.ms+(P.run?CLK.now()-P.t0:0),run:false}); STORE.saveGame(c); }
  function resume(saved){ P=saved; P.run=false; begin(); render(); }
  const ev=(a,i,d,x)=>{ const e=Object.assign({t:Math.round(sec()*1000)/1000,a},i!=null?{i}:{},d!=null?{d}:{},x||{}); P.log.push(e); return e; };
  function render(){
    const f=opp();
    const html='<div class="top"><button class="x" data-x>그만</button><div class="md">'+(f?f.n+" · ":"")+MODEN[P.mode]+'</div><div class="clk" data-clk>00:00</div>'+(LEG.opts.office?'<button class="x" data-boss>업무</button>':'')+'</div>'+
      '<div class="bd">'+(f?'<div class="duel" data-duel><canvas class="av me"></canvas><div class="hb hud" data-hud></div><canvas class="av him"></canvas></div>':'<div class="hud" data-hud></div>')+'<div id="board"></div></div>'+
      '<div class="side">'+(f?'<div class="duel pc" data-duel2><canvas class="av me"></canvas><div class="hb hud" data-hud2></div><canvas class="av him"></canvas></div>':'<div class="hud pc" data-hud2></div>')+'<div class="keys" data-keys>'+[1,2,3,4,5,6,7,8,9].map(d=>'<button data-d="'+d+'">'+d+'</button>').join("")+'</div>'+
      '<div class="tools"><button data-t="memo">메모</button><button data-t="erase">지우기</button><button data-t="undo">되돌리기</button></div></div><div class="foot"></div>';
    show("play",html,el=>{
      const b=el.querySelector("#board"); cells=[];
      for (let i=0;i<81;i++){ const c=document.createElement("div"); c.dataset.i=i; c.onpointerdown=e=>{ e.preventDefault(); if (LEG.opts.dfirst&&P.fd&&!P.puz[i]&&P.g[i]!==P.fd){ P.sel=i; press(P.fd); P.sel=-1; draw(); return; } P.sel=i; draw(); }; b.appendChild(c); cells.push(c); }
      el.querySelectorAll("[data-d]").forEach(k=>k.onclick=()=>press(+k.dataset.d));
      el.querySelector('[data-t="memo"]').onclick=toggleMemo;
      el.querySelector('[data-t="erase"]').onclick=erase;
      el.querySelector('[data-t="undo"]').onclick=undo;
      el.querySelector("[data-x]").onclick=quit;
      const bb=el.querySelector("[data-boss]"); if (bb) bb.onclick=()=>OFFICE.toggle();
      const kd=e=>{ if (!P||P.over||document.getElementById("veil").hidden===false) return;
        const dg=/^(Digit|Numpad)([1-9])$/.exec(e.code||""), dk=dg?+dg[2]:/^[1-9]$/.test(e.key)?+e.key:0;   // 한글 입력 상태에서도 숫자 인식 (v41 과 같음)
        if (dk) press(dk); else if (e.key==="Backspace"||e.key==="Delete"||e.key==="0") erase();
        else if (e.key==="n"||e.key===" "){ toggleMemo(); e.preventDefault(); } else if (e.key==="z"&&(e.ctrlKey||e.metaKey)) undo();
        else if (e.key.startsWith("Arrow")){ const s=P.sel<0?40:P.sel, r=ROW(s), c=COL(s); const m={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key]; P.sel=((r+m[0]+9)%9)*9+(c+m[1]+9)%9; draw(); e.preventDefault(); } };
      addEventListener("keydown",kd);
      const vis=()=>{ if (document.hidden) pause(); else if (P&&!P.over&&!P.run){ begin(); } };
      document.addEventListener("visibilitychange",vis);
      clearInterval(tick); tick=setInterval(()=>{ if(P&&!P.over) hud(); },250);
      onLeave(()=>{ clearInterval(tick); removeEventListener("keydown",kd); document.removeEventListener("visibilitychange",vis); });
      el.querySelectorAll(".duel").forEach(d=>{ ART.avatar(d.querySelector(".av.me"),"me"); ART.avatar(d.querySelector(".av.him"),f&&f.ghost?"ghost":(f?f.id:P.foe)); });
      P.fx={lead:null,live:null,five:false,msg:"",until:0};
      emit("start",{foe:(f&&f.id)||P.foe||null,resumed:P.log.length>0});
      draw(); hud();
    });
  }
  /* 실전 연출: 판 위가 아니라 머리줄(초상·진행)에서만. 정답 여부는 절대 쓰지 않는다 */
  /* v52.1 → v53 준비: 판 도중 사건 알림(연출 없음). 판정은 하지 않고, 지금 화면이 아는 사실만 싣는다.
     document 에 'naru:duel' CustomEvent 로 보낸다. 받는 쪽이 없으면 아무 일도 없다. 자세한 규약은 docs/ANIMATION-SPEC-v53.md */
  function emit(k,d){ try{ document.dispatchEvent(new CustomEvent("naru:duel",{detail:Object.assign({k,t:Math.round(sec()*10)/10,mode:P.mode,kind:P.kind||null},d||{})})); }catch(e){} }
  function flash(side,msg){
    if (!P.fx) return; P.fx.msg=msg; P.fx.until=sec()+2.6;
    document.querySelectorAll(".duel").forEach(d=>{ d.classList.remove("fx-me","fx-him","fx-key"); void d.offsetWidth; d.classList.add(side==="me"?"fx-me":side==="him"?"fx-him":"fx-key"); });
  }
  function draw(){
    if (!cells.length) return;
    const s=P.sel, sv=s>=0?P.g[s]:0, live=P.mode==="zone"?zoneLive():null, now=sec();
    const badOn=P.bad.length&&now-P.badT<6;
    const srC=(P.opt.cond||[]).find(c=>c.k==="startRows"), srOn=srC&&COND.walk(P.puz,P.log).news.length<srC.n;
    for (let i=0;i<81;i++){
      const c=cells[i], v=P.g[i]; let k="c";
      if (COL(i)%3===2&&COL(i)<8) k+=" br"; if (ROW(i)%3===2&&ROW(i)<8) k+=" bb";
      if ((((ROW(i)/3)|0)+((COL(i)/3)|0))%2) k+=" alt";
      if (P.puz[i]) k+=" gv"; else if (v) k+=" us";
      if (s>=0 && i!==s && (ROW(i)===ROW(s)||COL(i)===COL(s)||BOX(i)===BOX(s))) k+=" pe";
      if (sv && v===sv && i!==s) k+=" sd";
      if (i===s) k+=" sel";
      if (live){ const z=live[BOX(i)]; if (z===1) k+=" zm"; else if (z===-1) k+=" zh"; }
      if (P.keep && P.keep.boxes.indexOf(BOX(i))>=0) k+=" kb";
      if (srOn && !v && !P.puz[i] && srC.rows.indexOf(ROW(i))>=0) k+=" sr";
      if (badOn && P.bad.indexOf(i)>=0) k+=" bad";
      c.className=k;
      let h="";
      if (v) h=String(v);
      else if (P.notes[i]){ h='<div class="nt">'; for(let d=1;d<=9;d++) h+="<span>"+(P.notes[i]&(1<<d)?d:"")+"</span>"; h+="</div>"; }
      if (c.innerHTML!==h) c.innerHTML=h;
    }
    const cnt=Array(10).fill(0); P.g.forEach(v=>cnt[v]++);
    document.querySelectorAll("[data-d]").forEach(b=>b.classList.toggle("dn",cnt[+b.dataset.d]>=9));
    const kk=document.querySelector("[data-keys]"); kk&&kk.classList.toggle("memo",P.memo);
    document.querySelectorAll("[data-d]").forEach(b=>b.classList.toggle("on",!!P.fd&&P.fd===+b.dataset.d&&P.sel<0));
    const mb=document.querySelector('[data-t="memo"]'); mb&&mb.classList.toggle("on",P.memo);
    if (cond().length && typeof COND!=="undefined"){
      mb&&mb.classList.toggle("off",cond().some(c=>c.k==="noMemo"));
      cond().filter(c=>c.k==="digitSeal").forEach(c=>{ const k=document.querySelector('[data-d="'+c.d+'"]'); k&&k.classList.toggle("sealed",!COND.sealOpen(P.puz,P.log,c)); });
    }
  }
  function snapCell(i){ P.hist.push({i,v:P.g[i],n:P.notes[i]}); if (P.hist.length>200) P.hist.shift(); }
  function press(d){
    if (!P||P.over) return; const i=P.sel; if (i<0||P.puz[i]){ if (LEG.opts.dfirst){ P.fd=P.fd===d?0:d; draw(); } return; }
    if (P.memo){ if (P.g[i]) return; if (blocked("memo")) return; snapCell(i); P.notes[i]^=1<<d; ev("n",i,d); draw(); save(); return; }
    if (P.g[i]===d) return;
    if (blocked("place",i,d)) return;
    snapCell(i); P.g[i]=d; P.notes[i]=0; ev("p",i,d); SFX.write(); after();
  }
  function erase(){
    if (!P||P.over) return; const i=P.sel; if (i<0||P.puz[i]) return;
    if (P.g[i]){ if (blocked("erase",i)) return; snapCell(i); P.g[i]=0; ev("e",i); after(); } else if (P.notes[i]){ snapCell(i); P.notes[i]=0; draw(); save(); }
  }
  function undo(){
    if (!P||P.over||!P.hist.length) return;
    { const h0=P.hist[P.hist.length-1]; if (P.g[h0.i]!==h0.v && blocked("undo",h0.i,h0.v)) return; }
    const h=P.hist.pop(), was=P.g[h.i];
    P.g[h.i]=h.v; P.notes[h.i]=h.n; P.sel=h.i;
    if (was!==h.v){ if (h.v) ev("p",h.i,h.v); else ev("e",h.i); after(); } else { draw(); save(); }
  }
  function after(){
    draw(); hud(); save();
    if (P.g.indexOf(0)>=0) return;
    const bad=[]; for (let i=0;i<81;i++) if (P.g[i]!==P.sol[i]) bad.push(i);
    if (!bad.length){ ev("end"); return finish(); }
    // v41과 같다: 틀린 칸을 보여주고 지운다. 한 칸에 −8
    P.rev+=bad.length; ev("sub",null,null,{bad}); bad.forEach(i=>{ P.g[i]=0; P.notes[i]=0; }); P.hist=[]; P.bad=bad; P.badT=sec(); P.sel=bad[0];
    draw(); hud(); save();
    const f=opp();
    if (!f){ veil('<h2>아직 끝나지 않았다</h2><p>칸은 다 찼는데 틀린 숫자가 '+bad.length+'개 있었다. 그 칸을 비웠다. 한 칸에 −8점.</p>',[{t:"이어서 푼다",main:1}]); return; }
    const strict=f.mode!=="zone"||P.opt.strict!==false;
    if (strict){
      if (!P.lost) P.lost="submit";
      veil('<h2>이 비무는 졌다</h2><p>제출한 답에 틀린 칸이 '+bad.length+'개 있었다. 붉게 표시한 칸을 비웠다.</p><p>판은 끝까지 풀 수 있고, 점수는 그대로 매긴다(틀린 칸 하나에 −8).</p>',[{t:"끝까지 푼다",main:1},{t:"그만둔다",f:()=>quit(true)}]);
    } else {
      const zs=[...new Set(bad.map(BOX))];
      veil('<h2>구역 '+zs.length+'곳을 잃었다</h2><p>제출한 답에 틀린 칸이 '+bad.length+'개 있었다. 그 칸이 있던 구역은 나루의 주인 몫이 된다. 칸은 비웠다.</p>',[{t:"이어서 푼다",main:1}]);
    }
  }
  function zoneLive(){ const r=VERDICT.replay(P.puz,null,P.log); return VERDICT.zoneLive(r.at,P.plan,sec(),P.opt.strict===false?r.lost:[]); }
  function hud(){
    const t=sec(), ck=document.querySelector("[data-clk]"); if (ck) ck.textContent=fmt(t);
    const el=document.querySelector("[data-hud]"), el2=document.querySelector("[data-hud2]"); if (!el) return;
    let h=""; const f=opp(), emp=P.puz.filter(v=>!v).length, mine=P.g.filter((v,i)=>v&&!P.puz[i]).length;
    if (P.mode==="solo"){ h='<div class="msg">기준 시간 <b>'+fmt(P.par)+'</b> · S를 받으려면 <b>'+fmt(RULES.secForTime(P.par,35))+'</b> 안에, 틀린 칸 없이</div>'; }
    if (P.mode==="race"){
      const n=RIVAL.at(P.plan,t);
      h='<div class="trk"><span class="nm">나</span><span class="ln"><i style="width:'+(mine/emp*100)+'%"></i></span><span class="n">'+mine+'</span></div>'+
        '<div class="trk him"><span class="nm">'+f.n+'</span><span class="ln"><i style="width:'+(n/emp*100)+'%"></i></span><span class="n">'+n+'</span></div>';
      // 중간 다툼(처음 3분의 1): VERDICT 와 같은 기준 — 내가 채운 칸 수, 그의 놓은 수
      if (P.opt.mid){ const fx0=P.fx||{}, km=Math.ceil(emp/3), kh=Math.ceil(P.plan.ticks.length/3), hisAt=P.plan.ticks[kh-1].t;
        const myAt=VERDICT.replay(P.puz,null,P.log).markAt[0];
        const st=myAt!==null&&myAt<hisAt?1:(t>=hisAt?-1:0);
        if (st===-1 && !P.lost) P.lost="mid";
        if (fx0.mid!==undefined && st!==fx0.mid){ emit("mid",{who:st===1?"me":"him"}); if (st===1) flash("me","처음 3분의 1에 먼저 닿았다"); if (st===-1) flash("him",jo(f.n,"이","가")+" 3분의 1에 먼저 닿았다"); }
        fx0.mid=st;
        h+='<div class="midl">3분의 1 지점 · '+(st===1?'<b>먼저 닿았다</b>':st===-1?'<b class="him">그가 먼저 닿았다</b>':'나 '+Math.min(mine,km)+'/'+km+' · 그 '+Math.min(n,kh)+'/'+kh)+'</div>'; }
      const lead=mine>n?1:mine<n?-1:0, fx=P.fx||{};
      if (fx.lead!=null && lead!==fx.lead) emit("lead",{to:lead===1?"me":lead===-1?"him":"tie",me:mine,him:n,lost:!!P.lost});
      if (fx.lead!=null && lead!==fx.lead && !P.lost){ if (lead===1&&fx.lead<=0) flash("me","앞질렀다"); else if (lead===-1&&fx.lead>=0) flash("him",jo(f.n,"이","가")+" 앞질렀다"); }
      fx.lead=lead;
      const last=Math.min(emp-mine,emp-n);
      if (last<=10 && !fx.l10){ fx.l10=true; emit("last10",{me:emp-mine,him:emp-n}); } document.querySelectorAll(".duel").forEach(d=>d.classList.toggle("tense",last<=5&&!P.lost));
      if (t>=P.plan.end && !fx.ended){ fx.ended=true; emit("hisEnd",{me:mine}); flash("him",jo(f.n,"이","가")+" 먼저 검을 거뒀다"); }
      let m;
      if (fx.until>t) m='<b>'+fx.msg+'</b>'+(last<=5&&!P.lost?' · 마지막 '+last+'칸':'');
      else if (t>=P.plan.end){ if (!P.lost) P.lost="slow"; m='<b>'+f.n+'</b>'+jo(f.n,"이","가").slice(f.n.length)+' 먼저 검을 거뒀다. 판은 끝까지 풀 수 있다.'; }
      else if (P.lost==="submit"||P.lost==="mid") m="이 비무는 졌다. 판은 끝까지 풀 수 있다.";
      else m=mine>n?"앞서고 있다. 채운 칸 수일 뿐, 맞았는지는 끝나야 안다.":mine===n?"나란히 가고 있다.":(n-mine)+"칸 뒤져 있다. "+(P.foe==="oneArm"&&!P.tier&&n/emp<.6?"그는 후반에 느려진다.":"");
      h+='<div class="msg">'+m+'</div>';
    }
    if (P.mode==="clean"){
      const lim=P.plan.end;
      h='<div class="trk him"><span class="nm">시간</span><span class="ln"><i style="width:'+Math.min(100,t/lim*100)+'%"></i></span><span class="n">'+fmt(lim)+'</span></div>';
      if (t>lim && !P.lost) P.lost="slow";
      document.querySelectorAll(".duel").forEach(d=>d.classList.toggle("tense",lim-t<60&&t<lim));
      h+='<div class="msg">'+(P.lost==="slow"?"제한 시간을 넘겼다. 이 비무는 졌다. 판은 끝까지 풀 수 있다.":P.lost==="submit"?"이 비무는 졌다. 판은 끝까지 풀 수 있다.":"제출 오답 없이 제한 안에 끝내면 이긴다. 틀린 숫자를 한 번도 놓지 않으면 완승. 맞고 틀림은 끝난 뒤에 알려준다.")+'</div>';
    }
    if (P.mode==="zone"){
      const live=zoneLive(), rv=P.opt.hide?0:P.opt.reveal|0, a=live.filter(x=>x===1).length, b=live.filter(x=>x===-1).length;
      const fx=P.fx||{}, prev=fx.live;
      if (prev){ live.forEach((z,k)=>{ if (z!==prev[k]) emit("zone",{box:k,to:z===1?"me":z===-1?"him":"none",me:a,him:b}); });
        if (a===4&&b===4&&!fx.t44){ fx.t44=true; emit("tie44"); }
        if (a>=5&&!fx.five) emit("five"); }
      if (prev){ live.forEach((z,k)=>{ if (z!==prev[k]){ if (z===1) flash("me",(k+1)+"번 구역 선점 · 잠정"); else if (z===-1) flash("him",jo(f.n,"이","가")+" "+(k+1)+"번 구역을 가져갔다"); } });
        if (a>=5&&!fx.five){ fx.five=true; flash("key","다섯째 구역. 다 맞게 끝내면 이긴다"); } }
      if (prev) fx.chg=live.map((z,k)=>z!==prev[k]&&z!==0?t:(fx.chg?fx.chg[k]:-9));
      fx.live=live.slice();
      const nx=P.plan.boxAt.map((tt,k)=>[tt,k]).filter(x=>x[0]>t&&live[x[1]]===0).sort((p,q)=>p[0]-q[0])[0];
      const g=live.map((z,k)=>{ let lab="", c=z===1?"me":z===-1?"him":"";
        if (!z && rv===2) lab=fmt(P.plan.boxAt[k]-t).slice(1); if (!z && rv===1 && nx && nx[1]===k){ lab=fmt(nx[0]-t).slice(1); c="nx"; }
        return '<span class="'+c+(P.keep&&P.keep.boxes.indexOf(k)>=0?' kp':'')+(fx.chg&&t-fx.chg[k]<1.2?' claim':'')+'">'+lab+'</span>'; }).join("");
      const tie=a===b&&a>=3?' <em>'+a+' 대 '+b+'</em>':'';
      const kc=P.keep&&cond().find(c=>c.k==="keepBoxes"), kown=kc?P.keep.boxes.filter(k=>live[k]===1).length:0;
      const keepTxt=kc?' · '+(P.keep.who==="him"?(P.vid==="v_twins"?"그들이 지키는":"그가 선포한"):"내가 고른")+' 구역 <b>'+kown+'</b>/'+kc.need:'';
      h='<div class="zmap"><div class="g">'+g+'</div><div class="t">나 <b>'+a+'</b> · 그 <b>'+b+'</b>'+tie+keepTxt+'<br>'+(fx.until>t?'<b class="fxm">'+fx.msg+'</b>':a>=5?"다섯을 쥐었다. 다 맞게 끝내야 확정.":"흰 칸은 먼저 채운 구역. 끝까지 맞아야 확정.")+'</div></div>';
      if (P.lost==="submit") h+='<div class="msg">이 비무는 졌다. 판은 끝까지 풀 수 있다.</div>';
      draw();
    }
    if (cond().length && typeof COND!=="undefined") h+='<div class="cst">'+COND.status({puz:P.puz,g:P.g,log:P.log,cond:cond()})+'</div>';
    if (el.innerHTML!==h) el.innerHTML=h;
    if (el2 && el2.innerHTML!==h) el2.innerHTML=h;
  }
  function quit(force){
    const go=()=>{ P.over=true; STORE.clearGame(); P=null; NAV.home(); };
    if (force===true) return go();
    pause();
    veil('<h2>판을 접을까</h2><p>지금 그만두면 이 판은 기록에 남지 않고 내공도 오르지 않는다.</p>',[{t:"계속 푼다",main:1,f:()=>begin()},{t:"그만둔다",f:go}]);
  }
  function stalls(log){ let last=0,n=0; for (const e of log){ if (e.a!=="p") continue; if (e.t-last>20) n++; last=e.t; } return n; }
  /* 복기 후보: 이 판에서 가장 오래 막혔던 국면 하나 (조건은 REVIEW.find) */
  function reviewOf(){
    try{
      const c=REVIEW.find(P.puz,P.sol,P.log)[0]; if (!c) return null;
      const foe=P.foeP||(P.foe?WORLD.FOES[P.foe]:{n:"사부",tempo:[1,1,1],pace:.8,sel:"plain"});
      const pl=P.plan||RIVAL.plan(P.puz,foe,P.par), emp=P.puz.filter(v=>!v).length;
      return {id:REVIEW.idOf(c.g),puz:P.puz.join(""),g:c.g.join(""),at:Math.round(c.at),gap:Math.round(c.gap),foe:P.foe||null,who:(opp()||foe).n,mode:P.mode,rsec:RIVAL.stepSec(c.g,foe,pl,emp),when:P.when,tries:0,best:null,cleared:0};
    }catch(e){ return null; }
  }
  function finish(){
    pause(); P.over=true; STORE.clearGame();
    const t=P.log[P.log.length-1].t;
    const sc=RULES.score({sec:Math.round(t),par:P.par,rev:P.rev,used:{},hints:0});
    const v=P.mode==="solo"?{win:null}:VERDICT.judge(P.mode,P.puz,P.sol,P.log,P.plan,P.opt);
    const r=VERDICT.replay(P.puz,P.sol,P.log);
    const kind=P.kind||(P.foe?"foe":"solo");
    // v52.1 경기 분석: 실제 기록과 상대 시간표로 계산한 사건(결과 화면·다음 비무의 '지난번' 표시에 쓴다)
    let MA=null; if (P.plan && typeof MATCH!=="undefined"){ try{ MA=MATCH.analyze({mode:P.mode,puz:P.puz,sol:P.sol,log:P.log,plan:P.plan,v,opt:P.opt,sec:t}); }catch(e){ MA=null; } }
    const g={match:MA,m:MA?MATCH.brief(MA):null,kind,tier:P.tier|0,vid:P.vid||null,rid:P.rid||null,rematch:P.rematch|0,school:P.school||null,who:opp(),mode:P.mode,foe:P.foe,sc,v,sec:t,stalls:stalls(P.log),slips:r.slips.length,subs:r.subs.length,today:UI.today(),when:P.when};
    // v54.1 기록 인정 기준(자유 스도쿠와 같음): 사람 손으로 보기 어려운 입력이면 공식 기록·레이팅·내공·저장 판에서 모두 뺀다
    if (kind!=="ghost" && RULES.hollow(P.log.filter(e=>e.a==="p").map(e=>e.t*1000),t,P.par)){
      g.void=1; g.review=null; g.coachSrc={puz:P.puz,sol:P.sol,log:P.log,sec:t,sc,rev:P.rev||0,level:2};
      if (kind!=="solo") emit("decided",{win:!!v.win,perfect:!!v.perfect,cause:v.cause||null,key:null,first:false});
      return RESULT.show(Object.assign({P,before:st.S,ev:[]},g));
    }
    g.review=kind==="ghost"?null:reviewOf();
    // 판 저장 (그림자 대결은 저장하지 않는다). 실패해도 진행·보상은 그대로
    if (kind!=="ghost" && typeof REPLAYS!=="undefined"){ try{ const w=REPLAYS.add(REPLAYS.entry(P,{sec:Math.round(t*10)/10,score:sc.total,win:v.win})); g.saved=w.kept; if (!w.kept) toast("저장 공간이 모자라 이번 판의 입력 기록은 남기지 못했다"); }catch(e){ g.saved=false; } }
    const res=GROW.game(st.S,g); const before=st.S; st.set(res.S);
    // v54: 공식 비무는 풀이 기록·레이팅(숫자 노트 기록)에도 남기고, 모든 비무는 결과에서 코치 분석으로 이어진다
    g.coachSrc={puz:P.puz,sol:P.sol,log:P.log,sec:t,sc,rev:P.rev||0,level:2};
    const gl=res.S.games[res.S.games.length-1];
    if (gl&&gl.official){ try{ const R=COACH.fromDuel(g.coachSrc); g.rec=LEG.record({level:2,sec:Math.round(t),mis:R.mis,rev:P.rev||0,hints:0,used:{},sc,puz:R.puz,sol:R.sol,log:R.log,src:"duel",who:(opp()||{}).n||""}); }catch(e){ g.rec=null; } }
    if (kind!=="solo") emit("decided",{win:!!v.win,perfect:!!v.perfect,cause:v.cause||null,key:MA&&MA.key?MA.key.k:null,first:res.ev.some(e=>e.k==="firstWin"||e.k==="visitFirst")});
    RESULT.show(Object.assign({P,before,ev:res.ev},g));
  }
  return {pause,cont:begin,quit,start,bout,resume,pickPuzzle,sec,get P(){return P;},set forced(x){forced=x;},press,erase,undo,select(i){P.sel=i;},draw};
})();
