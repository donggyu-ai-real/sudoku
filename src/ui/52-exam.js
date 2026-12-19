/* v52-e 심검 사범 시험: 국면 비무.
   숨은 싱글이 없는 국면(TRAIN deep) 다섯. 국면마다 사부가 찾는 가상 시간(RIVAL.stepSec, 논리 풀이 비용)이 정해져 있다.
   그보다 먼저 확정되는 수를 찾으면 그 국면을 이긴다. 확정되지 않는 수를 두면 그 국면을 잃는다(국면 연습이라 바로 알려 준다).
   셋을 먼저 이기면 통과, 셋을 잃으면 불합격. 공식 기록·점수와 무관하다. */
var EXAM=(function(){
  "use strict";
  const {esc,fmt,show,st,veil,toast,CLK,onLeave,look,portrait}=UI;
  const {ROW,COL,BOX}=SV;
  let X=null, tick=0;
  function build(k){
    const E=WORLD.EXAMS[k], F=E.foe, pos=[];
    for (let j=0; pos.length<E.n5 && j<E.n5*4; j++){
      const s=TRAIN.start({kind:"deep",count:1},()=>PLAY.pickPuzzle(2),(Date.now()+j*7919)>>>0); if (s.broken) continue;
      const par=RULES.parOf(s.puz,2), pl=RIVAL.plan(s.puz,F,par), emp=s.puz.filter(v=>!v).length;
      pos.push({g:s.g.slice(),puz:s.puz.slice(),msec:RIVAL.stepSec(s.g,F,pl,emp),res:null,sec:null,move:null});
    }
    return pos;
  }
  function start(k){
    X={k,pos:build(k),i:0,sel:-1,t0:0,over:false};
    if (X.pos.length<WORLD.EXAMS[k].n5){ toast("국면을 만들지 못했다. 다시 청해 보라."); return TRAINUI.open(); }
    begin();
  }
  const won=()=>X.pos.filter(p=>p.res==="win").length, lost=()=>X.pos.filter(p=>p.res==="lose").length;
  const el=()=>(CLK.now()-X.t0)/1000;
  function begin(){ X.sel=-1; X.t0=CLK.now(); render(); }
  function render(){
    const P=X.pos[X.i], E=WORLD.EXAMS[X.k], need=E.need;
    show("play exam",'<div class="top"><button class="x" data-x>그만</button><div class="md">'+esc(E.n)+' · 국면 '+(X.i+1)+'/'+X.pos.length+'</div><div class="clk" data-clk>00:00</div></div>'+
      '<div class="bd"><div class="duel"><canvas class="av me"></canvas><div class="hb hud"><div class="exd">'+X.pos.map((p,j)=>'<i class="'+(p.res||"")+(j===X.i?" cur":"")+'"></i>').join("")+'<span>먼저 '+need+'국면</span></div>'+
      '<div class="trk him"><span class="nm">사부</span><span class="ln"><i data-mbar></i></span><span class="n" data-mleft>'+P.msec+'초</span></div><div class="msg" data-msg>확정되는 칸 하나를 찾는다. 숨은 싱글은 구역 안에 없다.</div></div><canvas class="av him"></canvas></div>'+
      '<div id="board"></div></div><div class="side"><div class="keys" data-keys>'+[1,2,3,4,5,6,7,8,9].map(d=>'<button data-d="'+d+'">'+d+'</button>').join("")+'</div></div>',e=>{
      const b=e.querySelector("#board");
      for (let i=0;i<81;i++){ const c=document.createElement("div"); c.dataset.i=i; c.onpointerdown=ev=>{ ev.preventDefault(); if (!X.pos[X.i].g[i]&&!X.over){ X.sel=i; draw(); } }; b.appendChild(c); }
      e.querySelectorAll("[data-d]").forEach(k=>k.onclick=()=>pick(+k.dataset.d));
      e.querySelector("[data-x]").onclick=()=>veil('<h2>시험을 접을까</h2><p>지금 그만두면 이번 시험은 남지 않는다.</p>',[{t:"계속한다",main:1},{t:"그만둔다",f:()=>{ X=null; TRAINUI.open(); }}]);
      ART.avatar(e.querySelector(".av.me"),"me"); ART.avatar(e.querySelector(".av.him"),"master");
      const kd=ev=>{ if (/^[1-9]$/.test(ev.key)) pick(+ev.key); }; addEventListener("keydown",kd);
      clearInterval(tick); tick=setInterval(hud,200);
      onLeave(()=>{ clearInterval(tick); removeEventListener("keydown",kd); });
      draw(); hud();
    });
  }
  function draw(){
    const P=X.pos[X.i]; document.querySelectorAll("#board [data-i]").forEach(c=>{ const i=+c.dataset.i, v=P.g[i]; let k="c";
      if (COL(i)%3===2&&COL(i)<8) k+=" br"; if (ROW(i)%3===2&&ROW(i)<8) k+=" bb"; if ((((ROW(i)/3)|0)+((COL(i)/3)|0))%2) k+=" alt";
      if (P.puz[i]) k+=" gv"; else if (v) k+=" us"; if (i===X.sel) k+=" sel"; if (P.move&&P.move.i===i) k+=P.res==="win"?" ok":" hint";
      c.className=k; c.textContent=v?String(v):(P.move&&P.move.i===i?String(P.move.d):""); });
  }
  function hud(){
    if (!X||!X.pos[X.i]) return; const P=X.pos[X.i], t=P.res?P.sec:el();
    const ck=document.querySelector("[data-clk]"); if (ck) ck.textContent=fmt(t);
    const bar=document.querySelector("[data-mbar]"); if (bar) bar.style.width=Math.min(100,t/P.msec*100)+"%";
    const ml=document.querySelector("[data-mleft]"); if (ml) ml.textContent=P.res?P.msec+"초":Math.max(0,Math.ceil(P.msec-t))+"초";
    if (!P.res && !X.over && t>=P.msec) settle("lose","사부가 먼저 찾았다",TRAIN.moves(P.g)[0]);
  }
  function pick(d){
    if (!X||X.over) return; const P=X.pos[X.i]; if (P.res||X.sel<0||P.g[X.sel]) return;
    const t=el(), ok=TRAIN.moves(P.g).some(m=>m.i===X.sel&&m.d===d);
    if (ok) settle(t<P.msec?"win":"lose",t<P.msec?"사부보다 먼저 찾았다":"찾았지만 사부가 먼저였다",{i:X.sel,d});
    else settle("lose","확정되지 않는 수였다",TRAIN.moves(P.g)[0]);
  }
  function settle(res,msg,mv){
    const P=X.pos[X.i]; P.res=res; P.sec=Math.round(el()*10)/10; P.move=mv||null; X.over=true; draw(); hud();
    const why=mv?TRAIN.why(P.g,mv.i,mv.d):"";
    const done=won()>=WORLD.EXAMS[X.k].need||lost()>WORLD.EXAMS[X.k].n5-WORLD.EXAMS[X.k].need||X.i>=X.pos.length-1;
    veil('<h2>'+msg+'</h2><p>'+(res==="win"?fmt(P.sec)+" · 사부는 "+P.msec+"초":"사부는 "+P.msec+"초")+'</p>'+(why?'<p class="sm">'+esc(why)+'</p>':''),[{t:done?"결과를 본다":"다음 국면",main:1,f:()=>{ if (done) finish(); else { X.i++; X.over=false; begin(); } }}]);
  }
  function finish(){
    const E=WORLD.EXAMS[X.k], pass=won()>=E.need, r=GROW.examSteps(st.S,X.k,{pass,score:won()*20,when:Date.now()});
    st.set(r.S); const rows=X.pos.filter(p=>p.res).map((p,j)=>'<li class="'+p.res+'"><b>국면 '+(j+1)+'</b><span>'+(p.res==="win"?"이김":"짐")+'</span><span>나 '+(p.sec!=null?fmt(p.sec):"—")+' · 사부 '+p.msec+'초</span></li>').join("");
    const T=WORLD.EXAM_TALK, ev=r.ev, gifts=[], lines=[];
    ev.forEach(e=>{ if (e.k==="ng") lines.push("내공 +"+e.n+"년"); if (e.k==="examPass") lines.push(SEAL.html(X.k,{small:1})+"<b>"+esc(e.title)+"</b> · 사부의 낙관을 받았다");
      if (e.k==="outfit"){ const o=ROBES.find(e.id); gifts.push('<div class="gift"><img alt="" data-skin="'+e.id+'"><div><b>'+o.name+'</b><p>'+esc(e.why)+'</p><button class="lnk" data-wear="'+e.id+'">지금 입기</button></div></div>'); }
      if (e.k==="rank") lines.push("<b>"+WORLD.RANKS[e.r].n+"</b>의 경지"); });
    const k=X.k, W=won(), L=lost(); X=null;
    show("res",'<div class="rtop pad"><button class="back" data-home>나루터 객잔</button></div><div class="wrap2"><div><div class="vs '+(pass?"win":"lose")+'"><canvas class="l"></canvas><canvas class="r"></canvas></div></div>'+
      '<div class="pad"><div class="verdict '+(pass?"win":"lose")+'"><span class="vtag">'+(pass?"사범 시험 통과":"불합격")+'</span><span class="vsc">'+W+' : '+L+'</span></div>'+
      '<h1>'+(pass?"사부보다 먼저 보았다":"사부가 더 멀리 보았다")+'</h1><p class="say">“'+esc(pass?T.lineWin:T.lineLose)+'”</p><ul class="exres">'+rows+'</ul>'+
      (ev.some(e=>e.k==="examAll")?'<blockquote class="vstory">'+esc(T.final)+'</blockquote>':'')+(gifts.length?'<div class="rewards">'+gifts.join("")+'</div>':'')+(lines.length?'<ul class="glines">'+lines.map(x=>'<li>'+x+'</li>').join("")+'</ul>':'')+
      '<p class="sm">사범 시험은 공식 기록·점수와 따로다.</p></div></div>'+
      '<div class="btns"><button class="act main" data-n1>'+(pass?"사부에게":"다시 청한다")+'</button><button class="act" data-n2>'+(pass?"나루터 객잔으로":"사부에게")+'</button></div>',e=>{
      portrait(e.querySelector("canvas.l"),look(),{full:1,who:"me",pose:pass?"win":"lose"});
      portrait(e.querySelector("canvas.r"),WORLD.MASTER.look,{full:1,flip:1,who:"master",pose:pass?"lose":"win"});
      e.querySelector("[data-home]").onclick=REGION.render;
      e.querySelector("[data-n1]").onclick=pass?()=>TRAINUI.open():()=>PLACE.exam(k);
      e.querySelector("[data-n2]").onclick=pass?REGION.render:()=>TRAINUI.open();
      ROBES.load(e); SEAL.load(e);
      e.querySelectorAll("[data-wear]").forEach(b=>b.onclick=()=>{ st.set(ROBES.wear(st.S,b.dataset.wear)); b.disabled=true; b.textContent="착용 중"; });
      if (window.MOMENT) MOMENT.after({ev},e);
    });
  }
  return {start,build,pick,select(i){ if (X) { X.sel=i; draw(); } },get X(){ return X; }};
})();
