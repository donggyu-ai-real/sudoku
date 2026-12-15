  /* ================= 플레이 ================= */
  const P = { used:{fill:0,pos:false,err:false,coach:0}, log:[], last:0, nudge:0, firsts:{}, viaHint:false, level:1, puz:null, sol:null, val:null, notes:null, sel:-1, fd:0, note:false,
              mis:0, hints:0, hist:[], sec:0, over:false, paused:false, plan:null, pop:-1 };
  const cells = makeBoard($("board"), i=>{
    if (P.over||P.paused) return;
    if (opts.dfirst && P.fd && !P.puz[i] && P.val[i]!==P.fd){
      P.sel=i; press(P.fd); if(!P.over){ P.sel=-1; draw(); } return;
    }
    P.sel = i;
    if (P.sel>=0 && P.val[P.sel]) P.fd=P.val[P.sel];
    draw();
  });
  for (let d=1; d<=9; d++){
    const b=document.createElement("button"); b.innerHTML="<b>"+d+"</b><small></small>";
    b.setAttribute("aria-label","숫자 "+d); b.onclick=()=>press(d); $("keys").appendChild(b);
  }

  function transform(s){
    const g=parse(s), perm=[0,...shuffle([1,2,3,4,5,6,7,8,9])];
    const idx=()=>{ const o=[]; shuffle([0,1,2]).forEach(b=>shuffle([0,1,2]).forEach(r=>o.push(b*3+r))); return o; };
    const rs=idx(), cs=idx(), tr=Math.random()<.5, out=new Array(81);
    for (let r=0;r<9;r++) for (let c=0;c<9;c++){ const v=g[rs[r]*9+cs[c]]; out[(tr?c:r)*9+(tr?r:c)]=v?perm[v]:0; }
    return out;
  }
  function solveLogic(p){ const g=p.slice(), c=basicCands(g); for(let n=0;n<700&&g.indexOf(0)>=0;n++){ const s=SV.nextStep(g,c); if(!s) break; SV.applyStep(g,c,s);} return g; }

  function todayStr(){ const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  function seeded(seed,fn){
    let h=1779033703^seed.length;
    for (let k=0;k<seed.length;k++){ h=Math.imul(h^seed.charCodeAt(k),3432918353); h=h<<13|h>>>19; }
    let a=h>>>0;
    const rnd=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    const orig=Math.random; Math.random=rnd;
    try{ return fn(); } finally{ Math.random=orig; }
  }
  function startDaily(){
    const day=todayStr();
    const g=ST.get("game",null);
    if (g && g.daily===day && !g.over){ load(); tab("Play"); draw(); return; }
    P.level=2; P.daily=day;
    const r=seeded("sdk-daily5-"+day,()=>genLevel(2));
    P.puz=r.puz; P.sol=r.sol; P.val=P.puz.slice(); P.notes=Array.from({length:81},()=>new Set());
    Object.assign(P,{sel:-1,fd:0,mis:0,hints:0,hist:[],sec:0,over:false,paused:false,plan:null,used:{fill:0,pos:false,err:false,coach:0},log:[],last:0,nudge:0,firsts:{},casual:!!opts.casual||MRX.free,combo:0,comboT:-99,fx:null,aq:[],pend:null,showErr:false,wn:{},rev:0,gateOk:{},_gpass:0});
    clearTimeout(P.aqT); hideCombo(); coachHide(); hideVeil(); closeResult(); clearPlan(); save(); draw(); tab("Play");
  }
  function streak(){
    const done=(rec.daily||{}); let n=0; const d=new Date();
    if (!done[todayStr()]) d.setDate(d.getDate()-1);
    for (;;){ const k=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); if(!done[k]) break; n++; d.setDate(d.getDate()-1); }
    return n;
  }
  function renderDaily(){
    const day=todayStr(), done=(rec.daily||{})[day], st=streak();
    $("dailyDate").textContent=(+day.slice(5,7))+"월 "+(+day.slice(8))+"일";
    $("dailyCard").classList.toggle("done",!!done);
    $("dailyTx").textContent = done ? "완료 · "+fmt(done.t)+" · "+done.g+" 등급"+(st?" · "+st+"일 연속":"")
                                    : "모두에게 같은 보통 퍼즐이 하루 하나씩 나와요."+(st?" 지금 "+st+"일 연속이에요.":"");
    $("bDaily").textContent = done ? "다시 보기" : (P.daily===day && !P.over ? "이어 풀기" : "풀기");
    $("bDaily").disabled = !!done;
  }
  function newGame(level){
    PM.mood="idle"; PM.prevI=null; PM.line=""; clearTimeout(PM.t);
    if (level) P.level=level;
    P.daily=null;
    const make = () => {
      const r=MRX.pre?MRX.pre():genLevel(P.level); MRX.pre=null; P.puz=r.puz; P.sol=r.sol;
      P.val=P.puz.slice(); P.notes=Array.from({length:81},()=>new Set());
      Object.assign(P,{sel:-1,fd:0,mis:0,hints:0,hist:[],sec:0,over:false,paused:false,plan:null,used:{fill:0,pos:false,err:false,coach:0},log:[],last:0,nudge:0,firsts:{},casual:!!opts.casual||MRX.free,combo:0,comboT:-99,fx:null,aq:[],pend:null,showErr:false,wn:{},rev:0,gateOk:{},_gpass:0});
      clearTimeout(P.aqT); hideCombo();
      coachHide();
      hideVeil(); closeResult(); clearPlan(); save(); draw();
    };
    setTimeout(make,10);
  }
  function save(){
    if (!P.puz) return;
    ST.set("game",{level:P.level,puz:P.puz.join(""),sol:P.sol.join(""),val:P.val.join(""),
      notes:P.notes.map(s=>[...s].join("")),mis:P.mis,hints:P.hints,sec:P.sec,over:P.over,used:P.used,log:P.log,last:P.last,firsts:P.firsts,daily:P.daily||null,foe:MRX.foe?MRX.foe.id:"",free:!!MRX.free,lv5:1,casual:!!P.casual,wn:P.wn||{},rev:P.rev||0});
  }
  function load(){
    const g=ST.get("game",null);
    if (!g || g.over) return false;
    P.level=g.level; P.daily=g.daily||null; MRX.foe=foeById(g.foe)||null; MRX.free=!!g.free; P.casual=!!g.casual; P.puz=parse(g.puz); P.sol=parse(g.sol); P.val=parse(g.val);
    P.notes=g.notes.map(s=>new Set(s.split("").filter(Boolean).map(Number)));
    Object.assign(P,{mis:g.mis,hints:g.hints,sec:g.sec,hist:[],sel:-1,fd:0,over:false,plan:null,used:Object.assign({fill:0,pos:false,err:false,coach:0},g.used||{}),log:g.log||[],last:g.last||g.sec,nudge:0,firsts:g.firsts||{},wn:g.wn||{},rev:g.rev||0,gateOk:{},_gpass:0});
    return true;
  }

  function snap(list){ P.hist.push(list.map(i=>[i,P.val[i],new Set(P.notes[i])])); if(P.hist.length>300) P.hist.shift(); }
  function oneMap(){
    const m=new Array(81).fill(0);
    for (const u of UNITS){
      const em=u.cells.filter(i=>!P.val[i]); if (em.length!==1) continue;
      const miss=[1,2,3,4,5,6,7,8,9].filter(d=>!u.cells.some(i=>P.val[i]===d));
      if (miss.length===1) m[em[0]]=miss[0];
    }
    return m;
  }
  function press(d){
    if (P.over||P.paused) return;
    const i=P.sel;
    if (i<0 || P.puz[i]){ P.fd = P.fd===d ? 0 : d; if(i>=0&&P.puz[i]) P.sel=-1; draw(); return; }
    if (P.note){
      if (P.val[i]) return;
      snap([i]); if (P.notes[i].has(d)){ P.notes[i].delete(d); if(P.notes[i].size===1) flagAuto(i); } else P.notes[i].add(d);
      logEv("note",i,d); SFX.note(); clearPlan(); save(); draw(); return;
    }
    if (P.val[i]===d) return;
    if (P.pend){ if (P.pend.i===i) cancelPend(); else judgeWrong(); }
    const before=goodStr();
    snap([i,...PEERS[i]]);
    P.val[i]=d; P.notes[i].clear(); P.fd=d; P.pop=i;
    P.wn=P.wn||{}; P.wn[i]={d,c:PEERS[i].filter(p=>!P.val[p]&&P.notes[p].has(d))};
    if (d!==P.sol[i]){
      // 오타 유예: 2초 안에 지우거나 바꾸면 실수로 치지 않아요. 그동안은 판정 표시도 없어요.
      P.pend={i,d,before,t:setTimeout(judgeWrong,GRACE)};
      if (P.casual) SFX.write();
      else { PEERS[i].forEach(p=>P.notes[p].delete(d)); logEv("enter",i,d); fxPlaced(i,d); }
    }
    else { PEERS[i].forEach(p=>{ if(P.notes[p].delete(d) && P.notes[p].size===1 && !P.val[p]) flagAuto(p); }); coachPlaced(i,d,before); fxPlaced(i,d); }
    clearPlan(); save(); draw(); P.pop=-1;
    checkEnd();
  }
  /* ---- 오타 유예 ---- */
  const GRACE=2000;
  function judgeWrong(){
    const p=P.pend; if (!p) return;
    clearTimeout(p.t); P.pend=null;
    if (P.over || P.val[p.i]!==p.d) return;
    P.mis++;
    logEv("wrong",p.i,p.d,p.before);
    if (P.casual){ flash(p.i); coachMistake(p.i,p.d,p.before); fxWrong(); }   // 실전에서는 틀린 걸 알려주지 않아요
    save(); draw();
  }
  function cancelPend(){
    if (!P.pend) return;
    clearTimeout(P.pend.t); P.pend=null; P.typo=(P.typo||0)+1;
  }
  /* ---- 점검: 막혔을 때 어디서 꼬였는지 ---- */
  function wrongCells(){ const w=[]; for(let i=0;i<81;i++) if(P.val[i]&&P.val[i]!==P.sol[i]) w.push(i); return w; }
  function sayAlways(html,ms){ const b=$("coach"); b.className="coach"; $("coachTx").innerHTML=html; b.hidden=false; clearTimeout(coachTimer); if(ms) coachTimer=setTimeout(coachHide,ms); }
  function findContra(){
    const g=P.val;
    for (const u of UNITS){
      const seen={};
      for (const i of u.cells) if (g[i]){ if (seen[g[i]]!=null) return {k:"dup",u,d:g[i],cells:[seen[g[i]],i]}; seen[g[i]]=i; }
    }
    const c=basicCands(g);
    for (let i=0;i<81;i++) if (!g[i] && !c[i]) return {k:"empty",i};
    for (const u of UNITS) for (let d=1;d<=9;d++){
      if (u.cells.some(i=>g[i]===d)) continue;
      if (!u.cells.some(i=>!g[i] && (c[i]&(1<<d)))) return {k:"nowhere",u,d};
    }
    return null;
  }
  const CK={chk:2,contra:3,fix:6};
  function openCheck(msg){
    if (P.over||P.paused) return;
    if (P.pend) judgeWrong();
    coachHide(); closeSheet();
    const cost=k=>P.casual?"":"<em>−"+costIf(()=>{ P.used=Object.assign({},P.used); P.used[k]=(P.used[k]||0)+1; })+"</em>";
    showVeil('<div class="ckv"><h2>판 점검</h2>'+(msg?'<p class="chkmsg">'+msg+'</p>':'<p>어디서 꼬였는지 모를 때 써요.</p>')+
      '<div class="chk">'+
      '<button data-a="ck-contra"><b>모순 짚어주기</b>'+cost("contra")+'<small>겹친 숫자나 들어갈 숫자가 없는 칸을 하나 보여줘요. 모순이 아직 없으면 감점 없어요.</small></button>'+
      (msg?'':'<button data-a="ck-chk"><b>틀린 게 있는지만</b>'+cost("chk")+'<small>위치 없이 개수와 언제쯤 넣은 숫자인지만 알려줘요.</small></button>')+
      '<button data-a="ck-fix"><b>틀린 숫자 지우기</b>'+(P.casual?"":"<em>한 개 −8</em>")+(P.casual?"":'<small class="cap">정확 점수가 0점이 되면 더 깎이지 않아요. 몇 개를 지울지는 누르기 전에는 알 수 없어요.</small>')+'<small>틀린 숫자를 지우고, 그 때문에 지워진 메모도 되살려요. 다 채운 뒤 드러나는 것과 같은 감점이에요.</small></button>'+
      '<button class="x" data-a="cancel">닫기</button></div></div>');
  }
  function doCheck(k){
    if (!P._gpass && isMR() && (k==="chk"||k==="contra"||k==="fix")) return mrGate(k, k==="fix"?"틀린 숫자 지우기":k==="chk"?"틀린 게 있는지 확인":"모순 짚어주기", ()=>{ P._gpass=1; doCheck(k); P._gpass=0; });
    hideVeil();
    const w=wrongCells(), ch=n=>{ if(!P.casual){ P.used[n]=(P.used[n]||0)+1; } logEv("check",null,null,null,{k:n}); };
    if (k==="chk"){
      ch("chk");
      if (!w.length) sayAlways("<b>지금까지 넣은 숫자는 모두 맞아요.</b><small>막힌 건 실수 때문이 아니에요. 아직 안 쓴 기법이 필요한 자리일 수 있어요. 힌트로 확인해 보세요.</small>",7000);
      else {
        const ts=(P.log||[]).filter(e=>e.a==="enter"||e.a==="place").filter(e=>w.indexOf(e.i)>=0&&P.val[e.i]===e.d).map(e=>e.t);
        const t0=ts.length?Math.min(...ts):null;
        sayAlways("<b>틀린 숫자가 "+w.length+"개 있어요.</b><small>"+(t0!=null?"가장 먼저 틀린 건 "+fmt(t0)+"쯤 넣은 숫자예요. ":"")+"그 뒤에 그 숫자를 근거로 넣은 수도 의심해 보세요.</small>",9000);
      }
    }
    if (k==="contra"){
      const c=findContra();
      if (!c){
        logEv("check",null,null,null,{k:"contra0"});
        sayAlways(w.length ? "<b>아직 겉으로 드러난 모순은 없어요.</b><small>틀린 숫자는 있지만 아직 충돌이 안 생겼어요. 점수는 그대로예요. 틀린 숫자 지우기를 쓰거나 조금 더 풀어 보세요.</small>"
                           : "<b>모순이 없어요. 넣은 숫자도 다 맞아요.</b><small>점수는 그대로예요. 막힌 건 실수 때문이 아니라 다음 기법이 필요해서예요.</small>",8000);
        return;
      }
      ch("contra");
      let cells, hot=[], msg;
      if (c.k==="dup"){ cells=c.u.cells; hot=c.cells; msg="<b>"+unitN(c.u)+"에 "+c.d+"이(가) 두 번 들어가 있어요.</b><small>둘 중 하나는 틀렸어요. 각각 어떤 근거로 넣었는지 떠올려 보세요.</small>"; }
      else if (c.k==="empty"){ cells=PEERS[c.i]; hot=[c.i]; msg="<b>"+cellN(c.i)+"에는 1~9 중 들어갈 숫자가 없어요.</b><small>이 칸의 행·열·박스에 있는 숫자 중 하나가 틀렸다는 뜻이에요. 직접 넣은 숫자부터 의심해 보세요.</small>"; }
      else { cells=c.u.cells; hot=[]; msg="<b>"+unitN(c.u)+"에 "+c.d+"이(가) 들어갈 자리가 없어요.</b><small>빈칸마다 "+c.d+"이(가) 막혀 있어요. 막고 있는 "+c.d+" 중 하나가 틀렸어요.</small>"; }
      msg=msg.replace(/(\d)이\(가\)/g,(m,d)=>iga(+d));
      P.plan={contra:{cells,hot}}; P.sel=-1; draw();
      sayAlways(msg,0);
    }
    if (k==="fix"){
      if (!w.length){ sayAlways("<b>틀린 숫자가 없어요.</b><small>점수는 그대로예요. 막힌 건 다음 기법이 필요해서예요. 힌트로 확인해 보세요.</small>",7000); logEv("check",null,null,null,{k:"fix0"}); return; }
      logEv("check",null,null,null,{k:"fix"});
      eraseWrong(w);
      sayAlways("<b>틀린 숫자 "+w.length+"개를 지웠어요."+(P.casual?"":" (−"+w.length*8+")")+"</b><small>지운 칸을 잠깐 표시해 둘게요. 그 숫자 때문에 지워진 메모는 되살렸어요.</small>",7000);
    }
    save(); draw();
  }
  // 틀린 숫자를 드러내고 지우기 — 실전에서는 이때만 오답 감점 (한 개 −8)
  function eraseWrong(w){
    if (!P.casual) P.rev=(P.rev||0)+w.length;
    const back=new Set(); w.forEach(i=>{ const r=P.wn&&P.wn[i]; if(r&&r.d===P.val[i]) r.c.forEach(p=>back.add(p)); });
    snap([...w,...back]);
    w.forEach(i=>{ const d=P.val[i]; P.val[i]=0; P.notes[i].clear();
      const r=P.wn&&P.wn[i]; if(r&&r.d===d) r.c.forEach(p=>{ if(!P.val[p] && w.indexOf(p)<0) P.notes[p].add(d); }); if(P.wn) delete P.wn[i]; });
    P.plan={contra:{cells:[],hot:w}}; P.sel=-1;
  }
  /* ---- 메모 하나 남으면 자동 입력 ---- */
  function flagAuto(i){
    if (!opts.autoone || !P.casual || P.over) return;
    P.aq=P.aq||[]; if (P.aq.indexOf(i)<0) P.aq.push(i);
    clearTimeout(P.aqT); P.aqT=setTimeout(runAuto,180);
  }
  function runAuto(){
    if (!opts.autoone || !P.casual || P.over || P.paused){ P.aq=[]; return; }
    while (P.aq && P.aq.length){
      const i=P.aq.shift();
      if (!P.val[i] && !P.puz[i] && P.notes[i].size===1){
        const d=[...P.notes[i]][0], sel=P.sel, fd=P.fd, note=P.note;
        P.sel=i; P.note=false; P.viaAuto=true;
        press(d);
        P.viaAuto=false; P.note=note; P.sel = sel===i ? -1 : sel; P.fd=fd;
        P.used.auto=(P.used.auto||0)+1; save(); draw();
        if (P.aq.length){ clearTimeout(P.aqT); P.aqT=setTimeout(runAuto,180); }
        return;
      }
    }
  }
  function erase(){
    const i=P.sel; if (P.over||P.paused||i<0||P.puz[i]) return;
    if (!P.val[i] && !P.notes[i].size) return;
    if (P.pend && P.pend.i===i) cancelPend();
    const w=P.val[i]&&P.wn&&P.wn[i]&&P.wn[i].d===P.val[i]?P.wn[i].c.filter(p=>!P.val[p]):[];
    snap([i,...w]); const d0=P.val[i]; P.val[i]=0; P.notes[i].clear();
    w.forEach(p=>P.notes[p].add(d0)); if (P.wn) delete P.wn[i];
    logEv("erase",i); clearPlan(); save(); draw();
  }
  function undo(){
    if (P.over||P.paused) return;
    const h=P.hist.pop(); if(!h) return;
    h.forEach(([i,v,n])=>{ P.val[i]=v; P.notes[i]=n; }); logEv("undo");
    if (P.pend && P.val[P.pend.i]!==P.pend.d) cancelPend();
    P.sel=h[0][0]; clearPlan(); save(); draw();
  }
  // 레이팅 판용: 고른 칸 하나의 후보만 메모로 보여주기
  function peekCell(){
    if (P.over||P.paused) return;
    const i=P.sel;
    if (i<0 || P.puz[i] || (P.val[i] && P.val[i]===P.sol[i])){
      coachSay("<b>후보를 볼 빈칸을 먼저 고르세요.</b><small>칸 하나의 후보만 보여줘요. 한 번에 2점이 깎여요. 전체 후보 채우기는 연습 모드에서 쓸 수 있어요.</small>","",4500);
      return;
    }
    const g=P.val.map((v,k)=>v===P.sol[k]?v:0), c=basicCands(g);
    snap([i]); P.val[i]=0; P.notes[i]=new Set(digitsOf(c[i]));
    P.used.peek=(P.used.peek||0)+1; logEv("peek",i);
    SFX.note(); clearPlan(); save(); draw();
  }
  function fillCands(){
    if (P.over||P.paused) return;
    const g=P.val.map((v,i)=>v===P.sol[i]?v:0), c=basicCands(g);
    snap([...Array(81).keys()]); P.used.fill++; logEv("fill");
    for (let i=0;i<81;i++) if(!P.val[i]){ P.notes[i]=new Set(digitsOf(c[i])); if(P.notes[i].size===1) flagAuto(i); }
    save(); draw();
  }
  function flash(i){ const c=cells[i]; c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); setTimeout(()=>c.classList.remove("flash"),1200); }

  /* ---- 힌트 ---- */
  function stepText(s){
    if (s.k==="hidden" && s.unit.t==="box") return {t:"크로스해칭", x:unitN(s.unit)+"에서 "+iga(s.d)+" 들어갈 수 있는 칸은 "+cellN(s.cell)+" 하나뿐이에요."};
    if (s.k==="hidden") return {t:"행·열 찾기", x:unitN(s.unit)+"에서 "+iga(s.d)+" 들어갈 수 있는 칸은 "+cellN(s.cell)+" 하나뿐이에요."};
    if (s.k==="naked") return {t:"하나만 남은 칸", x:cellN(s.cell)+"의 행·열·박스에 "+s.d+" 말고 모든 숫자가 있어요."};
    const cs=[...new Set(s.elims.map(e=>e[0]))].map(cellN).join(", ");
    if (s.k==="pointing") return {t:"포인팅", x:unitN(s.box)+"에서 "+s.d+"의 후보가 모두 "+unitN(s.line)+"에 있어요. 그래서 "+cs+"에서 후보 "+eul(s.d)+" 지울 수 있어요."};
    if (s.k==="pair") return {t:"네이키드 페어", x:cellN(s.cells[0])+"과 "+cellN(s.cells[1])+"은 후보가 "+s.ds.join(", ")+"뿐이에요. 두 숫자를 이 두 칸이 나눠 가지니까 "+cs+"에서 지울 수 있어요."};
    const b=s.base==="row"?"행":"열", o=s.base==="row"?"열":"행";
    return {t:"X-Wing", x:(s.lines[0]+1)+b+"과 "+(s.lines[1]+1)+b+"에서 "+s.d+"의 자리가 각각 두 칸뿐이고 같은 두 "+o+"에 있어요. 그래서 "+cs+"에서 후보 "+eul(s.d)+" 지울 수 있어요."};
  }
  function hint(){
    if (P.over||P.paused) return;
    if (P.pend) judgeWrong();
    const wrong=[]; for(let i=0;i<81;i++) if(P.val[i]&&P.val[i]!==P.sol[i]) wrong.push(i);
    if (wrong.length && !P.casual && !P.showErr){
      P.used.chk=(P.used.chk||0)+1; logEv("check",null,null,null,{k:"hint"}); save();
      openCheck('틀린 숫자가 있어서 다음 수를 계산할 수 없어요. 여기까지 알려준 것으로 −2예요.'); return;
    }
    if (wrong.length){
      P.plan={wrong};
      $("tech").textContent="";
      $("steps").innerHTML='<p class="muted" style="color:var(--red)">틀린 숫자가 '+wrong.length+'개 있어요('+wrong.slice(0,4).map(cellN).join(", ")+(wrong.length>4?" 외":"")+'). 먼저 지우고 다시 눌러 보세요.</p>';
      $("bApply").hidden=true; draw(); openSheet("hint"); return;
    }
    const g=P.val.slice(), c=basicCands(g), steps=[]; let s;
    for (let n=0;n<30;n++){ s=SV.nextStep(g,c); if(!s) break; steps.push(s); if(s.k==="hidden"||s.k==="naked") break; SV.applyStep(g,c,s); }
    if (!s){ $("steps").innerHTML='<p class="muted">이 판은 여기서 다루는 기법으로는 다음 수를 찾지 못했어요.</p>'; return; }
    P.hints++; logEv("hint",s.cell,s.d,P.val.join("")); P.plan={steps,place:s}; P.sel=-1;
    $("tech").textContent=stepText(s).t;
    $("steps").innerHTML=(steps.length>1?'<p class="muted" style="margin-bottom:10px">후보를 먼저 정리해야 다음 수가 보이는 판이에요.</p>':'')+
      '<ol class="steps">'+steps.map(st=>{ const t=stepText(st); return "<li>"+t.x+'<br><span class="tag">'+t.t+"</span></li>"; }).join("")+"</ol>";
    $("bApply").hidden=false; save(); draw(); openSheet("hint");
  }
  function clearPlan(){
    P.plan=null; $("bApply").hidden=true; $("tech").textContent="";
    $("steps").innerHTML='<p class="muted">막히면 힌트를 눌러 보세요. 정답을 바로 넣지 않고, 어느 칸이 어떤 기법으로 풀리는지 먼저 보여줘요.</p>';
  }
  /* ---- 모바일 시트 ---- */
  const mobSheet = () => matchMedia("(max-width:600px), (max-height:520px) and (orientation:landscape)").matches;
  function openSheet(kind){
    if (!mobSheet()) return;
    $("side").dataset.sheet=kind; $("sheetT").textContent = kind==="hint" ? "힌트" : "판 정보 · 도우미";
    document.body.classList.add("sheet-open"); $("sheetBg").hidden=false; $("side").scrollTop=0;
  }
  function closeSheet(){ document.body.classList.remove("sheet-open"); $("sheetBg").hidden=true; }
  $("bMenu").onclick=()=>openSheet("menu");
  $("sheetClose").onclick=closeSheet; $("sheetBg").onclick=closeSheet;
  function applyPlan(){
    closeSheet();
    if (!P.plan||!P.plan.place) return;
    const s=P.plan.place; P.sel=s.cell; const n=P.note; P.note=false; P.viaHint=true; press(s.d); P.viaHint=false; P.note=n; draw();
  }

  /* ---- 끝 ---- */
  function checkEnd(){
    if (P.val.indexOf(0)>=0) return;
    let wrong=0; for(let i=0;i<81;i++) if(P.val[i]!==P.sol[i]) wrong++;
    if (wrong){
      if (!P.casual){
        if (P.pend) judgeWrong();
        const w=wrongCells(); logEv("check",null,null,null,{k:"full"});
        showVeil('<h2>아직 안 끝났어요</h2><p>칸은 다 찼는데 틀린 숫자가 '+w.length+'개 있어요.<br>표시하고 지울게요. 한 개에 −8점이에요.</p><div class="vbtns"><button class="btn ink" data-a="cancel">이어서 풀기</button></div>');
        eraseWrong(w); save(); draw(); try{ mrHit(); }catch(e){}
        sayAlways("<b>빨간 테두리 칸이 틀렸던 자리예요.</b><small>그 숫자 때문에 지워진 메모는 되살렸어요. 같은 근거로 넣은 다른 숫자가 있는지도 떠올려 보세요.</small>",9000);
      }
      return;
    }
    P.over=true; P.sel=-1; P.fd=0;
    const sc=scoreGame();
    coachHide(); hideCombo();
    const rid=Date.now();
    ST.set("lastReport",{rid,level:P.level,sec:P.sec,mis:P.mis,rev:P.rev||0,hints:P.hints,puz:P.puz.join(""),sol:P.sol.join(""),log:P.log,used:P.used,score:sc.total,grade:sc.grade,tm:sc.time,ac:sc.acc,ind:sc.ind,foe:(typeof MRX!=="undefined"&&MRX.foe)?MRX.foe.id:""});
    if (!P.casual) try{ const reps=ST.get("reps",[]); reps.unshift(ST.get("lastReport",null)); ST.set("reps",reps.slice(0,30)); }catch(e){}
    // 완성 연출: 판 전체를 대각선으로 쓸기
    const fx=new Map(); for(let j=0;j<81;j++) fx.set(j,(ROW(j)+COL(j))*28); P.fx=fx; clearTimeout(P.fxT);
    SFX.win(); buzz([20,40,20]); try{ boardDone(); petMood("cheer",3000); }catch(e){}
    if (P.casual){
      save(); draw();
      setTimeout(()=>{ P.fx=null; draw(); showResult(sc,false,false,null,[], true); },950);
      return;
    }
    // 사람이 할 수 없을 만큼 빠르게 채운 판은 기록·격파·레이팅 어디에도 넣지 않아요
    if (hollowGame()){
      P.void=1; save(); draw();
      setTimeout(()=>{ P.fx=null; draw(); if (isMR()) mrShowVoid(sc); else showResult(sc,false,false,null,[], true); },950);
      return;
    }
    const r=Object.assign({n:0,clean:0,best:0,sum:0,top:0,pts:0},rec[P.level]||{});
    const clean = P.hints===0 && (P.casual?P.mis:(P.rev||0))===0;
    const isBestTime = P.hints===0 && sc.ind===30 && (!r.best || P.sec<r.best); // 최단 기록은 도움 기능 없이 푼 판만
    const isTop = sc.total>r.top;
    r.n++; r.sum+=P.sec; r.pts+=sc.points; if(clean) r.clean++; if(isBestTime) r.best=P.sec; if(isTop) r.top=sc.total;
    rec[P.level]=r;
    const hist=rec.hist||[];
    const now=new Date();
    hist.unshift({d:(now.getMonth()+1)+"/"+now.getDate()+" "+String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0"),
      l:P.level,t:P.sec,m:P.mis,h:P.hints,s:sc.total,g:sc.grade,p:sc.points,ts:now.getTime(),tm:sc.time,ac:sc.acc,in:sc.ind});
    rec.hist=hist.slice(0,400);
    if (P.daily){ rec.daily=rec.daily||{}; if(!rec.daily[P.daily]) rec.daily[P.daily]={t:P.sec,g:sc.grade,s:sc.total}; hist[0].daily=1; }
    const cnt=ensureCnt(); if (sc.acc===30&&sc.ind===30) cnt.perfect++; if (sc.grade==="S") cnt.S++;
    const R0=ensureRating(), peak0=R0.peak, tb=R0.hist.length?tierOf(R0.r):null;
    const rt=addRating(P.level,sc.total);
    let pg=null; try{ pg=petAfterGame(sc,ST.get("lastReport",null)); }catch(e){ console.warn(e); }
    PG=pg;
    let mg=null; try{ mg=mrAfterGame(sc,ST.get("lastReport",null)); }catch(e){ console.warn(e); }
    const ta=tierOf(rt.after);
    const newSkins=SKINS.filter(k=>k.req>peak0 && k.req<=ensureRating().peak);
    missionEvent({type:"game",lv:P.level,acc:sc.acc,ind:sc.ind,g:sc.grade,sec:P.sec,daily:!!P.daily});
    const newAch=checkAch(true);
    ST.set("rec",rec); save(); draw(); renderChip();
    const go=()=>showResult(sc, isTop && r.n>1, isBestTime && r.n>1, rt, newAch);
    setTimeout(()=>{
      P.fx=null; draw();
      if (isMR() && mg){ mrEndFlow(sc,mg); return; }
      if (tb && ta.i>tb.i && !opts.office) showPromo(tb,ta,rt.after,newSkins,go);
      else { go(); if (newSkins.length) setTimeout(()=>newSkins.forEach(k=>toast({n:"새 테마 · "+k.n,d:"홈 화면의 테마에서 바꿀 수 있어요",ic:"테마"})),900); }
    },950);
  }

  /* ---- 레이팅 ---- */
  // 판마다 '실력치'를 계산하고, 레이팅이 그쪽으로 조금씩 따라가요 (초반엔 빠르게, 판이 쌓이면 천천히)
  const TIERS=[[0,"입문","#7a7f87"],[800,"초급","#3d7a52"],[950,"중급","#2a9d8f"],[1150,"상급","#2f5d9e"],[1350,"고수","#c8371e"],[1550,"마스터","#1b1d21"]];
  const LBASE={1:800,2:1000,3:1200,4:1450,5:1700};
  const perfOf=(l,s)=>Math.round(LBASE[l]+(s-70)*6);
  function tierOf(r){ let k=0; TIERS.forEach((t,j)=>{ if(r>=t[0]) k=j; }); return {i:k,name:TIERS[k][1],min:TIERS[k][0],col:TIERS[k][2],next:TIERS[k+1]||null}; }
  function rateStep(R,p){ const n=R.hist.length; if(!n) return p; const w=n<3?0.5:n<10?0.3:0.18; return Math.round(R.r+w*(p-R.r)); }
  function ensureRating(){
    if (rec.rating){
      const R=rec.rating, H=(rec.hist||[]).slice().reverse();
      if (!R._ts && R.hist.length===H.length){ R.hist.forEach((x,k)=>{ if(!x.t){ const t=histTs(H[k]); if(t) x.t=t; } }); R._ts=1; }
      return R;
    }
    const R={r:0,peak:0,hist:[]};
    (rec.hist||[]).slice().reverse().forEach(h=>{ const p=perfOf(h.l,h.s); R.r=rateStep(R,p); R.peak=Math.max(R.peak,R.r); R.hist.push({r:R.r,p,l:h.l,d:h.d,t:histTs(h)||undefined}); });
    R._ts=1;
    rec.rating=R; return R;
  }
  function addRating(l,score){
    const R=ensureRating(), before=R.hist.length?R.r:null, p=perfOf(l,score);
    R.r=rateStep(R,p); R.peak=Math.max(R.peak,R.r);
    const now=new Date();
    R.hist.push({r:R.r,p,l,t:now.getTime(),d:(now.getMonth()+1)+"/"+now.getDate()});
    if (R.hist.length>1000) R.hist=R.hist.slice(-1000);
    return {before,after:R.r,p};
  }
  function renderChip(){
    const R=ensureRating(), c=$("rchip");
    if (!R.hist.length){ c.hidden=true; return; }
    const t=tierOf(R.r); c.hidden=false; c.innerHTML='<i style="background:'+t.col+'"></i>'+t.name+'<b>'+R.r+'</b>';
  }
  function weekDelta(R){
    const wk=Date.now()-7*864e5; const idx=R.hist.findIndex(h=>h.t&&h.t>=wk);
    if (idx<0) return null;
    const base = idx>0 ? R.hist[idx-1].r : R.hist[idx].p;
    return R.r-base;
  }

  /* ---- 점수 ---- */
  const PAR={1:360,2:480,3:600,4:900,5:1320};      // 난이도별 기준 시간(초)
  const MULT={1:10,2:12,3:15,4:22,5:30};          // 난이도 배율: 100점 만점 × 배율 = 획득 포인트
  function gradeOf(t){ return t>=95?"S":t>=85?"A":t>=70?"B":t>=55?"C":"D"; }
  // 도움 기능을 한 번 더 쓰면 실제로 몇 점이 깎이는지: 채점 함수로 전후를 비교해요
  function costIf(mut){ const h=P.hints, u=Object.assign({},P.used), r=P.rev; const a=scoreGame().total; mut(); const b=scoreGame().total; P.hints=h; P.used=u; P.rev=r; return a-b; }
  function scoreGame(){
    const par=parNow(), r=P.sec/par;
    const time = r<=0.6 ? 40 : r>=2 ? 5 : Math.round(40-(r-0.6)/1.4*35);
    const guesses=(P.log||[]).filter(e=>e.a==="place"&&e.k==="guess").length;
    const pen = P.casual ? P.mis : (P.rev||0);
    const acc = Math.max(0,30-pen*8);
    const u=P.used, cuts=[];
    let ind=30;
    if (P.hints){ const c=Math.min(30,P.hints*6); ind-=c; cuts.push("힌트 "+P.hints+"번 −"+c); }
    if (u.fill){ ind-=8; cuts.push("후보 채우기 −8"); }
    if (u.auto){ const c=Math.min(10,u.auto); ind-=c; cuts.push("메모 자동 입력 "+u.auto+"번 −"+c); }
    if (u.peek){ const c=Math.min(10,u.peek*2); ind-=c; cuts.push("칸 후보 보기 "+u.peek+"번 −"+c); }
    if (u.pos){ ind-=8; cuts.push("숫자 위치 보기 −8"); }
    if (u.coach){ const c=Math.min(12,u.coach*2); ind-=c; cuts.push("코치 귀띔 "+u.coach+"번 −"+c); }
    if (u.chk){ const c=Math.min(6,u.chk*2); ind-=c; cuts.push("틀린 게 있는지 확인 "+u.chk+"번 −"+c); }
    if (u.contra){ const c=Math.min(9,u.contra*3); ind-=c; cuts.push("모순 짚어주기 "+u.contra+"번 −"+c); }
    ind=Math.max(0,ind);
    const total=time+acc+ind;
    return {time,acc,ind,total,grade:gradeOf(total),points:total*MULT[P.level],par,cuts,guesses};
  }
  function tipFor(sc){
    if (sc.total>=95 && isMR()) return "거의 완벽한 판이었어요.";
    if (sc.total>=95) return P.level<5 ? "거의 완벽해요. "+LVN[P.level+1]+" 난이도로 올라갈 때예요." : "전문가 난이도를 이 점수로 풀었다면 수준급이에요.";
    const parts=[["time",sc.time/40],["acc",sc.acc/30],["ind",sc.ind/30]].sort((a,b)=>a[1]-b[1]);
    const w=parts[0][0];
    if (w==="time") return "시간이 가장 아쉬웠어요. 숫자 하나를 정해서 박스 9개를 차례로 훑는 순서를 지켜 보세요.";
    if (w==="acc") return "오답 한 번이 8점이에요. 확신이 없으면 숫자 대신 메모로 적어 두세요.";
    if (P.used.fix||P.used.contra) return "실수는 막힌 곳이 아니라 훨씬 앞에서 생겨요. 숫자를 넣기 전에 '이 칸이어야 하는 이유'를 한 문장으로 말할 수 있을 때만 넣어 보세요. 애매하면 메모로 두면 나중에 꼬이지 않아요.";
    if (P.used.peek) return "칸 후보 보기를 누르기 전에 그 칸의 행·열·박스를 1부터 9까지 직접 세어 보세요. 그게 바로 '하나만 남은 칸' 연습이에요.";
    if (P.used.fill) return "후보 채우기 대신 두 칸으로 좁혀진 숫자만 메모해 보세요. 점수도 실력도 같이 올라가요.";
    if (P.hints) return "힌트를 누르기 전에 1분만 더 찾아보세요. 힌트 한 번이 6점이에요.";
    if (P.used.pos) return "숫자 위치 보기를 끄고 한 판 해 보세요. 눈으로 훑는 연습이 돼요.";
    return "코치 귀띔이 뜨기 전에 다음 수를 찾으면 '혼자 힘으로'도 만점이에요.";
  }
  function bar(label,val,max,detail){
    return '<div class="sc-row"><div class="sc-top"><span>'+label+'</span><b>'+val+'<small> / '+max+'</small></b></div>'+
      '<div class="sc-bar"><i style="width:'+(val/max*100)+'%"></i></div><div class="sc-d">'+detail+'</div></div>';
  }
  function rateLine(rt){
    if (!rt) return "";
    const t=tierOf(rt.after), tb = rt.before==null ? null : tierOf(rt.before), d = rt.before==null ? null : rt.after-rt.before;
    const up = tb && t.i>tb.i;
    const cap = LBASE[P.level]+180;
    let note = up ? "<b style='font:800 14px Gothic A1,sans-serif'>"+josa(t.name,"으로","로",true)+" 올라갔어요!</b>" :
      t.next && cap < t.next[0] && P.level<5 ? "이 난이도로 낼 수 있는 실력치는 최대 "+cap+"이에요. "+t.next[1]+"("+t.next[0]+")로 가려면 "+LVN[P.level+1]+" 이상을 풀어야 해요." :
      "이번 판 실력치 "+rt.p;
    return '<div class="res-rate'+(up?" lvup":"")+'"><div><span class="tier" style="background:'+t.col+'">'+t.name+'</span> 레이팅 '+
      (rt.before==null ? "<b>"+rt.after+"</b> 첫 측정" : rt.before+" → <b>"+rt.after+"</b> <span class='"+(d>=0?"up":"down")+"'>("+(d>=0?"+":"")+d+")</span>")+
      '<div class="sc-d" style="margin-top:3px">'+note+'</div></div></div>';
  }
  let PG=null;
  function showResult(sc, top, bestTime, rt, newAch, casual){
    const pgx = casual||opts.office ? null : PG; PG=null;
    const title = casual ? "연습 모드" : top ? "최고 점수 갱신" : bestTime ? "최단 기록 갱신" : "완성했어요";
    const now=new Date();
    $("resBody").className="card res sheet";
    $("resBody").innerHTML =
      '<div class="sheet-h"><b>결과</b><span>'+(now.getMonth()+1)+'월 '+now.getDate()+'일 · '+LVN[P.level]+(P.daily?" · 오늘의 퍼즐":"")+'</span></div>'+
      '<div class="res-head"><div class="grade slam g-'+sc.grade+'">'+sc.grade+'</div><div><div class="res-k">'+LVN[P.level]+' · '+title+'</div>'+
      '<div class="res-score"><span id="resNum">0</span><small>점</small></div><div class="res-pts">+'+sc.points.toLocaleString()+' 포인트 <span>(×'+MULT[P.level]+' 난이도 배율)</span></div></div></div>'+
      bar("시간",sc.time,40,fmt(P.sec)+" · 기준 "+fmt(sc.par)+" (기준의 60% 안에 풀면 만점)")+
      bar("정확도",sc.acc,30,P.casual?(P.mis?"오답 "+P.mis+"번 −"+P.mis*8:"오답 없이 풀었어요"):(P.rev?"앱이 찾아낸 오답 "+P.rev+"개 −"+P.rev*8+(P.mis>P.rev?" · 스스로 고친 오답 "+(P.mis-P.rev)+"개는 감점 없음":""):(P.mis?"틀린 숫자 "+P.mis+"개를 스스로 찾아 고쳤어요":"오답 없이 풀었어요")))+
      bar("혼자 힘으로",sc.ind,30,sc.cuts.length?sc.cuts.join(" · "):"도움 기능 없이 풀었어요")+
      (casual?'<p class="casual-note">연습 모드라 레이팅·기록·업적에 반영하지 않았어요.</p>':rateLine(rt))+petResultHtml(pgx)+
      (newAch&&newAch.length?'<div class="res-new">'+newAch.map(a=>'<span>업적 · '+a.n+'</span>').join("")+'</div>':'')+
      '<p class="res-tip">'+tipFor(sc)+'</p>'+
      '<div class="vbtns" style="justify-content:stretch"><button class="btn ink" data-r="new" style="flex:1">새 퍼즐 <small style="opacity:.6">Enter</small></button>'+
      (P.level<5?'<button class="btn" data-r="up" style="flex:1">'+LVN[P.level+1]+' 도전</button>':'')+'</div>'+
      '<button class="btn" data-r="report" style="width:100%;margin-top:8px">코치 리포트 보기 · 이번 판 풀이 과정 분석</button>'+
      '<button class="res-close" data-r="close">판 다시 보기</button>';
    $("result").hidden=false;
    const bars=[...$("resBody").querySelectorAll(".sc-bar i")], ws=bars.map(b=>b.style.width);
    bars.forEach(b=>b.style.width="0%");
    requestAnimationFrame(()=>requestAnimationFrame(()=>bars.forEach((b,k)=>setTimeout(()=>b.style.width=ws[k],k*120))));
    const t0=performance.now(), end=sc.total;
    (function up(){ const p=Math.min(1,(performance.now()-t0)/800); const el=$("resNum"); if(!el) return; el.textContent=Math.round(end*(1-Math.pow(1-p,3))); if(p<1) requestAnimationFrame(up); })();
    setTimeout(()=>{ SFX.stamp(); buzz(25); },700);
    setTimeout(()=>{ const x=$("resBody").querySelector(".res-pet u i"); if(x) x.style.width=x.dataset.w+"%"; },500);
    if (pgx && pgx.evolved) setTimeout(()=>petEvolve(pgx.before.stage,pgx.stage),1900);
    if (newAch && newAch.length) newAch.forEach((a,k)=>setTimeout(()=>toast(a),1300+k*700));
    setTimeout(()=>{ const b=$("result").querySelector("[data-r=new]"); if(b) b.focus(); },50);
  }
  function closeResult(){ $("result").hidden=true; }
  $("evo").addEventListener("click",e=>{ if (e.target.closest("[data-e]")||e.target===$("evo")){ $("evo").hidden=true; petPaint(); } });
  $("petMini").onclick=()=>tab("Home");
  $("result").addEventListener("click",e=>{
    if (e.target===$("result")) return closeResult();
    const a=e.target.closest("[data-r]"); if(!a) return;
    if (a.dataset.r==="new") newGame();
    if (a.dataset.r==="up") newGame(P.level+1);
    if (a.dataset.r==="close") closeResult();
    if (a.dataset.r==="report"){ closeResult(); REPFROM="result"; openReport(ST.get("lastReport",null)); }
  });

  /* ---- 덮개 ---- */
  function showVeil(h){ const v=$("veil"); v.innerHTML=h; v.classList.add("show"); }
  function hideVeil(){ $("veil").classList.remove("show"); }
  $("veil").addEventListener("click",e=>{
    const a=e.target.closest("[data-a]"); if(!a) return;
    const k=a.dataset.a;
    if (k==="new") newGame();
    if (k==="up") newGame(P.level+1);
    if (k==="resume"){ P.paused=false; hideVeil(); draw(); }
    if (k==="cancel") hideVeil();
    if (k==="go") newGame(+a.dataset.l);
    if (k&&k.indexOf("ck-")===0){ doCheck(k.slice(3)); return; }
    if (k==="showerr"){ P.showErr=true; hideVeil(); draw(); }
  });
  function askNew(level){
    const moved = P.val && P.val.some((v,i)=>v&&!P.puz[i]) && !P.over;
    if (!moved) return newGame(level);
    showVeil('<div><h2>새 퍼즐을 시작할까요?</h2><p>지금 풀던 판은 사라져요.</p><div class="vbtns"><button class="btn" data-a="cancel">계속 풀기</button><button class="btn ink" data-a="go" data-l="'+level+'">'+LVN[level]+' 시작</button></div></div>');
  }
  function pause(){
    if (P.over) return;
    P.paused=!P.paused;
    if (P.paused) showVeil('<div><h2>잠깐 쉬는 중</h2><p>'+LVN[P.level]+' · '+fmt(P.sec)+'</p><div class="vbtns"><button class="btn ink" data-a="resume">이어서 풀기</button></div></div>');
    else hideVeil();
    draw();
  }

  /* ---- 그리기 ---- */
  function draw(){
    try{ mrPlayHead(); }catch(e){}
    document.querySelectorAll("#lv button").forEach(b=>b.classList.toggle("on",+b.dataset.l===P.level));
    $("need").innerHTML=(P.casual?"<b>연습 모드</b> · 기록 반영 안 됨 · ":"")+(P.daily?"<b>오늘의 퍼즐</b> · ":"")+NEED[P.level]+effLabel(); renderDaily();
    const cls={}, sel=P.sel, d = sel>=0 && P.val[sel] ? P.val[sel] : P.fd;
    const good = P.val.map((v,i)=>v===P.sol[i]?v:0);
    const prac=!!P.casual;   // 연습 모드에서만 도움 표시
    if (sel>=0 && prac) PEERS[sel].forEach(p=>cls[p]="peer");
    if (d && prac && opts.pos && !(P.plan && P.plan.steps)){
      if (!P.over) P.used.pos=true;
      const c=basicCands(good);
      for (let i=0;i<81;i++) if(!P.val[i] && (c[i]&(1<<d))) cls[i]="pos";
    }
    if (d && prac && !(P.plan && P.plan.steps)) for (let i=0;i<81;i++) if (P.val[i]===d) cls[i]="same";
    if (sel>=0) cls[sel]="sel";
    let notes=P.notes, strike=null, focus = d && prac ? new Set([d]) : null;
    if (P.plan && P.plan.wrong) P.plan.wrong.forEach(i=>cls[i]="tgt");
    if (P.plan && P.plan.contra){ P.plan.contra.cells.forEach(i=>{ if(i!==sel) cls[i]="area"; }); P.plan.contra.hot.forEach(i=>cls[i]="tgt ring"); }
    if (P.plan && P.plan.steps){
      const s=P.plan.place; strike={};
      P.plan.steps.forEach(st=>{
        (st.cells||st.corners||[]).forEach(i=>cls[i]="key");
        if (st.elims) st.elims.forEach(([i,x])=>(strike[i]=strike[i]||new Set()).add(x));
      });
      (s.k==="hidden"?s.unit.cells:PEERS[s.cell]).forEach(i=>{ if(!cls[i]||cls[i]==="peer"||cls[i]==="same") cls[i]="area"; });
      cls[s.cell]="tgt ring"; focus=new Set([s.d]);
      if (P.plan.steps.length>1) notes=basicCands(good);
    }
    const bad = (prac||P.showErr) ? P.val.map((v,i)=>v&&v!==P.sol[i]&&!(P.pend&&P.pend.i===i)) : (P.plan&&P.plan.wrong ? P.val.map((v,i)=>v&&v!==P.sol[i]) : null);
    const one = opts.one && !P.over && !(P.plan && P.plan.steps) ? oneMap() : null;
    drawBoard(cells,{g:P.val,given:P.puz,notes,cls,strike,focus,bad,pop:P.pop,fx:P.fx,one});
    $("board").style.visibility = P.paused ? "hidden" : "";
    const cnt=new Array(10).fill(0); good.forEach(v=>{ if(v) cnt[v]++; });
    [...$("keys").children].forEach((b,k)=>{
      const left=9-cnt[k+1];
      b.classList.toggle("done",prac&&!left); b.classList.toggle("on",P.fd===k+1&&sel<0); b.classList.toggle("stamp",P.keyFx===k+1);
      b.querySelector("small").textContent = prac&&left ? left+"개" : "";
    });
    $("keys").classList.toggle("note",P.note); $("board").classList.toggle("notemode",!!P.note);
    const pb=$("penbar");
    if (opts.dfirst && !P.over){
      pb.hidden=false;
      pb.innerHTML = P.fd ? "숫자 먼저 입력 ·<b>"+P.fd+"</b>선택됨. 빈칸을 누르면 바로 들어가요"+(P.note?" (메모로)":"") : "숫자 먼저 입력 · 아래에서 숫자를 먼저 고르세요";
    } else pb.hidden=true; $("notebar").hidden=!P.note;
    $("bNote").classList.toggle("on",P.note);
    $("bFillT").textContent = P.casual ? "후보 채우기" : "칸 후보";
    $("sMis").textContent = (prac||P.over) ? P.mis : "?"; $("sHint").textContent=P.hints;
    $("sLeft").textContent = prac ? P.val.filter((v,i)=>v!==P.sol[i]).length : P.val.filter(v=>!v).length;
    $("hintN").hidden=!P.hints; $("hintN").textContent=P.hints;
    $("clock").textContent=fmt(P.sec);
    if (opts.office){ const c=P.sel>=0?P.sel:0; $("xref").textContent="ABCDEFGHI"[COL(c)]+(ROW(c)+1); $("xval").textContent=P.val[c]||(P.notes[c]&&P.notes[c].size?[...P.notes[c]].sort().join(", "):""); }
    $("bPause").setAttribute("aria-label",P.paused?"이어서 풀기":"일시정지");
  }

  setInterval(()=>{
    if (!P.puz||P.over||P.paused||document.hidden||$("vPlay").hidden) return;
    P.sec++; $("clock").textContent=fmt(P.sec); if(P.sec%5===0) save(); coachTick(); petTick();
  },1000);

  document.querySelectorAll("#lv button").forEach(b=>b.onclick=()=>askNew(+b.dataset.l));
  $("bUndo").onclick=undo; $("bErase").onclick=erase; $("bFill").onclick=()=>{ if (P.casual) fillCands(); else peekCell(); }; $("bHint").onclick=hint; $("bCheck").onclick=()=>openCheck();
  $("bNote").onclick=()=>{ P.note=!P.note; draw(); }; $("noteOff").onclick=()=>{ P.note=false; draw(); };
  $("bApply").onclick=applyPlan; $("bPause").onclick=pause; $("bNew").onclick=()=>newGame();
  [["oPos","pos"],["oOne","one"],["oCoach","coach"],["oFirst","dfirst"],["oOffice","office"],["oAuto","autoone"],["oSound","sound"],["oCasual","casual"]].forEach(([id,k])=>{
    $(id).checked=opts[k]; $(id).onchange=()=>{ opts[k]=$(id).checked; ST.set("opts",opts); if(k==="office") applyOffice(); draw(); };
  });


