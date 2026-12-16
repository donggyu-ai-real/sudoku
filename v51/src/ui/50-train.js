/* 객잔 뒷방: 사부 · 문파 · 한 수 찾기 수련 */
var TRAINUI=(function(){
  "use strict";
  const {BOX,ROW,COL}=SV;
  const {esc,fmt,show,st,veil,toast,CLK,onLeave,portrait,look,jo}=UI;
  let T=null, cells=[], tick=0;
  function schoolHtml(k,cur){
    const s=WORLD.SCHOOLS[k], my=st.S.sch[k], I=WORLD.ITEMS, F=WORLD.FOES[s.foe];
    return '<button class="school'+(cur?" cur":"")+'" data-s="'+k+'"><img data-schoolart="'+k+'" alt=""><h3>'+s.n+'<span>'+s.line+'</span></h3><p>'+s.about+'</p><ul>'+
      '<li><i>수련</i><span>'+s.train.n+' — '+s.train.rule+'</span></li><li><i>'+(s.goal.exam?"시험":"실전 목표")+'</i><span>'+(s.goal.exam?s.goal.exam.rule:s.goal.n)+'</span></li><li><i>권하는 상대</i><span>'+F.n+' ('+F.kind+')</span></li>'+
      '<li><i>단 보상</i><span>2단 '+I[s.items[2]].n+' · 3단 '+I[s.items[3]].n+'</span></li></ul>'+
      (my.dan?'<div class="dan">'+[1,2,3].map(d=>'<i class="'+(my.dan>=d?"on":"")+'"></i>').join("")+'</div>':'')+'</button>';
  }
  function open(){
    const S=st.S, M=WORLD.MASTER;
    if (!S.school){
      show("tr",'<div class="pad"><button class="back" data-back>객잔 뒷방</button><h1>문파를 정한다</h1><p class="sf" style="color:var(--pale)">'+esc(M.meet)+'</p><p class="say sf" style="border-left:2px solid var(--red);padding-left:14px">“세 가지 길이 있다. 어느 길도 판을 쉽게 만들어 주지는 않는다. 무엇을 먼저 기를지만 다르다. 나중에 다른 길도 배울 수 있다.”</p>'+
        Object.keys(WORLD.SCHOOLS).map(k=>schoolHtml(k,false)).join("")+'</div>',el=>{
        el.querySelector("[data-back]").onclick=()=>PLACE.open("back");
        el.querySelectorAll("[data-schoolart]").forEach(i=>ART.img("school/"+i.dataset.schoolart+".webp").then(im=>{if(im)i.src=im.src}));el.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{ const s=WORLD.SCHOOLS[b.dataset.s];
          veil('<h2>'+s.n+'의 길</h2><p>'+s.about+'</p><p>1단 칭호와 함께 수련이 시작된다. 2단에 '+WORLD.ITEMS[s.items[2]].n+', 3단에 '+WORLD.ITEMS[s.items[3]].n+'.</p>',[{t:jo(s.n,"으로","로")+" 정한다",main:1,f:()=>{ const r=GROW.choose(st.S,b.dataset.s); st.set(r.S); toast(s.n+" 1단. 사부가 첫 수련을 준비한다."); menu(); }},{t:"다시 본다"}]); });
      });
      return;
    }
    menu();
  }
  function menu(){
    const S=st.S, s=WORLD.SCHOOLS[S.school], my=S.sch[S.school], need=WORLD.DAN[my.dan+1];
    const gl=s.goal.exam?"고급 국면 시험":"실전 목표";
    const prog=need?'다음 단('+(my.dan+1)+'단)까지: 수련 통과 '+Math.min(my.tr,need.tr)+'/'+need.tr+' · '+gl+' '+Math.min(my.goal,need.goal)+'/'+need.goal+(s.goal.exam?'':' <small>('+s.goal.n+')</small>'):'이 길의 끝(3단)에 닿았다.';
    const others=Object.keys(WORLD.SCHOOLS).filter(k=>k!==S.school);
    show("tr",'<div class="pad"><button class="back" data-back>객잔 뒷방</button><h1>'+s.n+' '+my.dan+'단</h1><p class="sf" style="color:var(--pale)">“'+esc(WORLD.MASTER.line1)+'”</p>'+
      '<div class="school cur" style="border-top:0"><h3>'+s.train.n+'</h3><p>'+s.train.rule+'</p><p>'+prog+'</p></div>'+
      '<button class="act main" data-go>수련을 시작한다</button>'+
      (s.goal.exam?'<div class="school cur" style="border-top:0;margin-top:14px"><h3 style="font-size:17px">'+s.goal.exam.n+'</h3><p>'+s.goal.exam.rule+'</p></div><button class="act" data-exam>시험을 청한다</button>':'')+
      '<button class="act" data-zone style="margin-top:10px">구역 선점 연습</button>'+reviewList()+
      '<hr class="ink"><p class="sm">다른 길도 배울 수 있다. 바꾸면 지금 길의 단계는 그대로 남는다.</p>'+others.map(k=>schoolHtml(k,false)).join("")+'</div>',el=>{
      el.querySelector("[data-back]").onclick=()=>PLACE.open("back");
      el.querySelector("[data-go]").onclick=()=>session();
      const ex=el.querySelector("[data-exam]"); if (ex) ex.onclick=()=>session(true);
      el.querySelector("[data-zone]").onclick=()=>session({zone:true});
      el.querySelectorAll("[data-rv]").forEach(b=>b.onclick=()=>review((st.S.reviews||[]).find(x=>x.id===b.dataset.rv)));
      el.querySelectorAll("[data-schoolart]").forEach(i=>ART.img("school/"+i.dataset.schoolart+".webp").then(im=>{if(im)i.src=im.src}));el.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{ const k=b.dataset.s, n=WORLD.SCHOOLS[k];
        veil('<h2>'+n.n+'의 길로 바꿀까</h2><p>'+n.about+'</p>',[{t:"바꾼다",main:1,f:()=>{ st.set(GROW.choose(st.S,k).S); menu(); }},{t:"그대로 둔다"}]); });
    });
  }
  /* 연속 수련 세션. opts: {exam} | {zone} (구역 선점 연습) */
  const gen=()=>PLAY.pickPuzzle(2);
  const ZONE={n:"구역 선점 연습",rule:"사부가 정한 구역 하나를 끝까지 채운다. 그 구역 안의 확정 칸만 인정한다.",kind:"box",count:9,limit:9999,miss:2};
  function session(opts){
    opts=opts===true?{exam:true}:(opts||{});
    const k=st.S.school, spec=opts.zone?ZONE:opts.exam?WORLD.SCHOOLS[k].goal.exam:WORLD.SCHOOLS[k].train;
    const s=TRAIN.start(spec,gen);
    T={k,spec,exam:!!opts.exam,zone:!!opts.zone,s,miss:0,sel:-1,ms:0,t0:CLK.now(),run:true,over:false,note:""};
    render();
  }
  const sec=()=>T?(T.ms+(T.run?CLK.now()-T.t0:0))/1000:0;
  function render(){
    show("tr scn",'<div class="play" style="min-height:auto"><div class="top"><button class="x" data-x>그만</button><div class="md">'+T.spec.n+'</div><div class="clk" data-clk>00:00</div></div>'+
      '<div class="bd"><div class="ins" data-ins></div><div id="board"></div></div><div class="side"><div class="keys" data-keys>'+[1,2,3,4,5,6,7,8,9].map(d=>'<button data-d="'+d+'">'+d+'</button>').join("")+'</div></div></div>',el=>{
      const b=el.querySelector("#board"); cells=[];
      for (let i=0;i<81;i++){ const c=document.createElement("div"); c.dataset.i=i; c.onpointerdown=e=>{ e.preventDefault(); T.sel=i; draw(); }; b.appendChild(c); cells.push(c); }
      el.querySelectorAll("[data-d]").forEach(x=>x.onclick=()=>pick(+x.dataset.d));
      el.querySelector("[data-x]").onclick=()=>{ T.over=true; menu(); };
      const kd=e=>{ if (/^[1-9]$/.test(e.key)) pick(+e.key); }; addEventListener("keydown",kd);
      clearInterval(tick); tick=setInterval(()=>{ const c=document.querySelector("[data-clk]"); if(c&&T&&!T.over) c.textContent=fmt(sec()); },250);
      onLeave(()=>{ clearInterval(tick); removeEventListener("keydown",kd); });
      draw();
    });
  }
  function draw(){
    const s=T.s; if (!s||!s.g) return;
    for (let i=0;i<81;i++){ const c=cells[i]; let k="c";
      if (COL(i)%3===2&&COL(i)<8) k+=" br"; if (ROW(i)%3===2&&ROW(i)<8) k+=" bb"; if ((((ROW(i)/3)|0)+((COL(i)/3)|0))%2) k+=" alt";
      if (s.puz[i]) k+=" gv"; else if (s.mine.indexOf(i)>=0) k+=" us"; else if (s.g[i]) k+=" gv"+(s.auto.indexOf(i)>=0?" auto":"");
      if (s.kind==="box" && BOX(i)===s.box) k+=" zt";
      if (T.sel>=0&&i!==T.sel&&(ROW(i)===ROW(T.sel)||COL(i)===COL(T.sel)||BOX(i)===BOX(T.sel))) k+=" pe"; if (i===T.sel) k+=" sel";
      c.className=k; const h=s.g[i]?String(s.g[i]):""; if (c.innerHTML!==h) c.innerHTML=h; }
    const ins=document.querySelector("[data-ins]");
    const head=s.kind==="box"?'<b>'+(s.box+1)+'번 구역 · 남은 칸 '+(s.count-s.n)+'</b> 이 구역의 확정 칸을 찾는다.':'<b>'+(s.n+1)+' / '+s.count+'</b> 지금 확정되는 칸 하나. 답은 여럿일 수 있다.';
    if (ins) ins.innerHTML=head+' · 틀림 '+T.miss+(T.spec.miss<9?'/'+T.spec.miss:'')+(T.spec.limit<200?' · 목표 '+fmt(T.spec.limit):'')+(s.auto.length&&!s.fresh?'<br><small>사부가 쉬운 칸 '+s.auto.length+'개를 채웠다.</small>':'')+(T.note?'<br><small>'+T.note+'</small>':'');
  }
  function pick(d){
    if (!T||T.over||T.sel<0) return; const s=T.s; if (s.g[T.sel]) return;
    if (TRAIN.check(s,T.sel,d)){ T.note=TRAIN.why(s.g,T.sel,d); TRAIN.apply(s,T.sel,d,gen); T.sel=-1; if (s.done) return end(!s.broken); draw(); return; }
    T.miss++; T.note="";
    if (T.spec.miss===0){ toast("아직 확정할 근거가 없는 수다. 새 판으로 처음부터."); T.s=TRAIN.start(T.spec,gen); T.sel=-1; draw(); return; }
    toast("아직 확정할 근거가 없는 수다."); draw();
    if (T.miss>T.spec.miss && T.spec.miss<9) return end(false);
  }
  /* ---------- 복기 비무 ----------
     실제로 오래 막혔던 국면 하나. 확정되는 칸 하나를 찾으면 끝. 여러 답 인정. 공식 기록·보상과 무관 */
  let R=null;
  function review(rv){
    if (!rv) return;
    const g=[...rv.g].map(Number), puz=[...rv.puz].map(Number);
    R={rv,g,puz,sel:-1,miss:0,ms:0,t0:CLK.now(),run:true,over:false,peek:null};
    const who=rv.who||(rv.foe?WORLD.FOES[rv.foe].n:"사부");
    show("tr scn",'<div class="play" style="min-height:auto"><div class="top"><button class="x" data-x>그만</button><div class="md">복기 비무</div><div class="clk" data-clk>00:00</div></div>'+
      '<div class="bd"><div class="ins rvhead"><b>'+fmt(rv.at)+'</b> 이곳에서 <b>'+rv.gap+'초</b> 동안 다음 수를 찾지 못했다.'+(rv.rsec?'<br><small>'+who+' 기준 '+rv.rsec+'초 · 논리 풀이로 계산한 가상 기록</small>':'')+(rv.best!=null?'<br><small>내 최고 '+rv.best+'초</small>':'')+'</div><div id="board"></div><div class="ins" data-ins></div></div>'+
      '<div class="side"><div class="keys" data-keys>'+[1,2,3,4,5,6,7,8,9].map(d=>'<button data-d="'+d+'">'+d+'</button>').join("")+'</div><div class="tools"><button data-peek hidden>풀이 근거 보기</button></div></div></div>',el=>{
      const b=el.querySelector("#board"); cells=[];
      for (let i=0;i<81;i++){ const c=document.createElement("div"); c.dataset.i=i; c.onpointerdown=e=>{ e.preventDefault(); R.sel=i; rdraw(); }; b.appendChild(c); cells.push(c); }
      el.querySelectorAll("[data-d]").forEach(x=>x.onclick=()=>rpick(+x.dataset.d));
      el.querySelector("[data-x]").onclick=()=>{ R.over=true; menu(); };
      el.querySelector("[data-peek]").onclick=peek;
      const kd=e=>{ if (/^[1-9]$/.test(e.key)) rpick(+e.key); }; addEventListener("keydown",kd);
      clearInterval(tick); tick=setInterval(()=>{ const c=document.querySelector("[data-clk]"); if(c&&R&&!R.over) c.textContent=fmt((R.ms+(R.run?CLK.now()-R.t0:0))/1000); },250);
      onLeave(()=>{ clearInterval(tick); removeEventListener("keydown",kd); });
      rdraw();
    });
  }
  function rdraw(){
    for (let i=0;i<81;i++){ const c=cells[i]; let k="c";
      if (COL(i)%3===2&&COL(i)<8) k+=" br"; if (ROW(i)%3===2&&ROW(i)<8) k+=" bb"; if ((((ROW(i)/3)|0)+((COL(i)/3)|0))%2) k+=" alt";
      if (R.puz[i]) k+=" gv"; else if (R.g[i]) k+=" us";
      if (R.peek && (ROW(i)===ROW(R.peek.i)&&R.peek.u==="row"||COL(i)===COL(R.peek.i)&&R.peek.u==="col"||BOX(i)===BOX(R.peek.i)&&R.peek.u==="box")) k+=" zt";
      if (R.peek && i===R.peek.i) k+=" sel";
      else if (R.sel>=0&&i!==R.sel&&(ROW(i)===ROW(R.sel)||COL(i)===COL(R.sel)||BOX(i)===BOX(R.sel))) k+=" pe";
      if (i===R.sel) k+=" sel";
      c.className=k; const h=R.g[i]?String(R.g[i]):""; if (c.innerHTML!==h) c.innerHTML=h; }
    const ins=document.querySelector("[data-ins]"); if (ins) ins.innerHTML=R.peek?'<b>풀이 근거</b> '+R.peek.why:'지금 확정되는 칸 하나를 찾는다. 답은 여럿일 수 있다.'+(R.miss?' · 틀림 '+R.miss:'');
    const pb=document.querySelector("[data-peek]"); if (pb) pb.hidden=!(R.miss>0&&!R.peek);
  }
  function peek(){
    const mv=TRAIN.moves(R.g); if (!mv.length) return;
    const m=mv.find(x=>x.k==="hb")||mv.find(x=>x.k==="hl")||mv[0];
    const why=TRAIN.why(R.g,m.i,m.d), u=m.k==="hb"?"box":m.k==="hl"?(why.indexOf("행에서")>=0?"row":"col"):"cell";
    R.peek={i:m.i,d:m.d,why,u}; R.sel=m.i; rdraw();
  }
  function rpick(d){
    if (!R||R.over||R.sel<0||R.g[R.sel]) return;
    if (REVIEW.check(R.g,R.sel,d)){
      R.ms+=CLK.now()-R.t0; R.run=false; R.over=true; const t=R.ms/1000, why=TRAIN.why(R.g,R.sel,d);
      st.set(GROW.reviewDone(st.S,R.rv.id,{ok:true,sec:t,peek:!!R.peek}));
      const rs=R.rv.rsec, cmp=R.peek?"풀이 근거를 보고 찾았다.":rs?(t<=rs?"가상 기록보다 "+Math.max(0,Math.round(rs-t))+"초 빨랐다.":"가상 기록보다 "+Math.round(t-rs)+"초 늦었다."):"";
      const more=(st.S.reviews||[]).filter(x=>!x.cleared&&x.id!==R.rv.id);
      veil('<h2>'+fmt(t)+'에 찾았다</h2><p>'+cmp+'</p><p><small>'+why+'</small></p><p><small>복기는 공식 기록·내공과 따로다.</small></p>',[more.length?{t:"다른 국면",main:1,f:()=>review(more[0])}:{t:"사부에게",main:1,f:menu},{t:"나루터 객잔으로",f:REGION.render}]);
      return;
    }
    R.miss++; toast("아직 확정할 근거가 없는 수다."); rdraw();
  }
  function reviewList(){
    const L=(st.S.reviews||[]); if (!L.length) return '';
    return '<h3 class="rvh">복기 비무</h3>'+L.map(x=>'<button class="rv'+(x.cleared?' done':'')+'" data-rv="'+x.id+'"><b>'+fmt(x.at)+'</b> '+(x.foe?WORLD.FOES[x.foe].n:'혼자 풀기')+' · '+x.gap+'초 막힘'+(x.cleared?' · 풀었다':'')+'</button>').join('');
  }
  function end(done){
    T.ms+=CLK.now()-T.t0; T.run=false; T.over=true;
    const t=T.ms/1000, pass=TRAIN.pass(T.spec,t,T.miss,done);
    const r=GROW.training(st.S,{school:T.zone?null:T.k,pass,sec:t,miss:T.miss,exam:T.exam}); st.set(r.S);
    const evs=r.ev.map(e=>e.k==="ng"?"내공 +"+e.n+"년":e.k==="trPass"?"수련 통과 기록":e.k==="examPass"?"고급 국면 시험 통과 "+e.n+"번째":e.k==="dan"?WORLD.SCHOOLS[e.school].n+" "+e.dan+"단":e.k==="item"?(ROBES.find(e.id)?ROBES.find(e.id).name+" 차림 · 행장에서 착용":WORLD.ITEMS[e.id].n+" · 명패 장식"):e.k==="bossOpen"?"나루의 주인이 상대해 준다":e.k==="rank"?WORLD.RANKS[e.r].n+"의 경지":"").filter(Boolean);
    const why=pass?"통과":(!done?"틀린 수가 허용을 넘었다":t>T.spec.limit?"시간 "+fmt(t)+" · 목표 "+fmt(T.spec.limit)+"을 넘겼다":"허용보다 많이 틀렸다");
    veil('<h2>'+(pass?(T.exam?"시험 통과":T.zone?"구역을 지켰다":"수련 통과"):"이번엔 통과하지 못했다")+'</h2><p>'+fmt(t)+" · 틀림 "+T.miss+" · "+why+'</p><p>'+evs.join(" · ")+'</p>',[{t:"한 번 더",main:!pass,f:()=>session({exam:T.exam,zone:T.zone})},{t:"사부에게 돌아간다",main:pass,f:menu}]);
  }
  return {review,reviewList,get R(){return R;},rpick,rselect(i){ if(R) R.sel=i; },zone:()=>session({zone:true}),open,menu,session,get T(){return T;},pick,select(i){ if(T) T.sel=i; }};
})();
