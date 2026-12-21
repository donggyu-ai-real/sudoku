/* 결과: 승패 → 왜 → 점수 → 얻은 것 → 다음 */
var RESULT=(function(){
  "use strict";
  const {esc,fmt,show,st,look,seal,portrait,jo}=UI;
  const BOXN=["왼쪽 위","가운데 위","오른쪽 위","왼쪽 가운데","정가운데","오른쪽 가운데","왼쪽 아래","가운데 아래","오른쪽 아래"];
  const dur=s=>{ s=Math.max(1,Math.round(s)); return s<60?s+"초":Math.floor(s/60)+"분"+(s%60?" "+s%60+"초":""); };
  const cellN=i=>((i/9|0)+1)+"행 "+(i%9+1)+"열";
  // 상대 표시 정보와 대사 (기본·심화는 FOES, 손님·사부는 각자 표)
  const oppOf=R=>R.who||(R.foe?WORLD.FOES[R.foe]:null);
  function talk(R){
    if (R.kind==="visit"&&WORLD.VISITORS) return WORLD.VISITORS[R.vid];
    if (R.kind==="exam") return WORLD.EXAM_TALK;
    return R.foe?WORLD.FOES[R.foe]:null;
  }
  function why(R){
    const v=R.v, f=oppOf(R);
    if (v && v.cause==="cond") return {h:"조건을 지키지 못했다",p:v.cond.fails.map(x=>COND.name(x.c)+" — 이번 판 "+x.why).join(". ")+". 판은 끝까지 풀었고 점수는 그대로다."};
    if (!f) return {h:"판을 마쳤다",p:fmt(R.sec)+"에 끝냈다. 기준 시간은 "+fmt(R.P.par)+"."};
    if (R.mode==="race"){
      const m=v.rival.marks, me=v.r.markAt;
      const tbl='<div class="split"><span class="h"></span><span class="h">나</span><span class="h">'+f.n+'</span>'+["3분의 1","3분의 2","끝"].map((n,k)=>'<span class="h">'+n+'</span><span class="'+(me[k]!=null&&me[k]<m[k]?"lead":"lag")+'">'+(me[k]!=null?fmt(me[k]):"—")+'</span><span>'+fmt(m[k])+'</span>').join("")+'</div>';
      if (v.win) return {h:jo(f.n,"을","를")+" 이겼다",p:fmt(R.sec)+"에 끝냈다. 그는 "+fmt(v.rival.end)+".",x:tbl};
      if (v.cause==="mid") return {h:"처음 3분의 1을 내줬다",p:"그가 "+fmt(v.mid.him)+"에 3분의 1에 닿았다. 너는 "+(v.mid.me!=null?fmt(v.mid.me):"—")+". 이 비무는 초반과 끝을 모두 앞서야 이긴다."+(R.sec<v.rival.end?" 끝은 네가 먼저였다.":""),x:tbl};
      if (v.cause==="submit") return {h:"제출한 답이 틀렸다",p:"틀린 칸이 있는 채로 판을 채웠다. 추월전은 틀린 칸 없이 먼저 끝내야 이긴다."+(R.sec?" 끝까지 풀어 "+fmt(R.sec)+"에 마쳤다.":""),x:tbl};
      const gap=R.sec-v.rival.end, k=[0,1,2].find(k=>me[k]!=null&&me[k]-m[k]>0)??2;
      // 표의 세 지점(3분의 1·2·끝) 기록만으로 말한다
      const where=k===0?"3분의 1 지점에서 이미 "+dur(me[0]-m[0])+" 늦었다.":k===1?"3분의 1 지점까지는 앞섰고, 3분의 2 지점에서 늦었다.":"3분의 2 지점까지는 앞섰고, 끝에서 늦었다.";
      return {h:dur(gap)+" 늦었다",p:fmt(R.sec)+"에 끝냈다. 그는 "+fmt(v.rival.end)+". "+where,x:tbl};
    }
    if (R.mode==="clean"){
      const sl=v.r.slips;
      const where=sl.slice(0,4).map(s=>cellN(s.i)+"에 "+s.d+" · "+fmt(s.t)).join(", ")+(sl.length>4?" 외 "+(sl.length-4)+"곳":"");
      if (v.win && v.perfect) return {h:"완승. 한 번도 흔들리지 않았다",p:fmt(R.sec)+"에 끝냈다. 제한 "+fmt(v.limit)+" 안, 틀린 숫자를 놓은 적이 없다."};
      if (v.win) return {h:jo(f.n,"을","를")+" 꺾었다",p:fmt(R.sec)+"에 제출 오답 없이 끝냈다. 다만 손이 "+sl.length+"번 흔들렸다("+where+"). 완승은 틀린 숫자를 한 번도 놓지 않아야 한다. 점수에선 스스로 고친 숫자를 깎지 않는다."};
      if (v.cause==="submit") return {h:"제출한 답이 틀렸다",p:"틀린 칸이 남은 채로 판을 채웠다."};
      return {h:"제한 시간을 넘겼다",p:fmt(R.sec)+"에 끝냈다. 제한은 "+fmt(v.limit)+"."+(sl.length?"":" 틀린 숫자는 한 번도 놓지 않았다.")};
    }
    if (R.mode==="zone"){
      const bx=v.boxes||[], grid='<div class="zres">'+bx.map(b=>'<div class="'+(b.mine?"me":"him")+'"><b>'+(b.mine?"내 구역":b.lost?"잃음":"그의 구역")+'</b>나 '+(b.me!=null?fmt(b.me):"—")+'<br>그 '+fmt(b.him)+'</div>').join("")+'</div>';
      const n=bx.filter(b=>b.mine).length;
      if (v.win) return {h:"구역 "+n+"곳을 가졌다",p:"아홉 중 "+n+". 판 전체를 맞게 끝냈다.",x:grid};
      if (v.cause==="submit") return {h:"제출한 답이 틀렸다",p:"구역전은 판 전체를 맞게 끝내야 인정된다.",x:grid};
      const lost=bx.filter(b=>!b.mine&&b.me!=null&&b.me-b.him<40&&!b.lost).map(b=>BOXN[b.b]);
      return {h:"구역 "+n+"곳에 그쳤다",p:"다섯이 필요했다."+(lost.length?" 아깝게 놓친 곳: "+lost.join(", ")+".":"")+(R.kind==="foe"?" 그는 아래 줄부터 노린다.":""),x:grid};
    }
  }
  /* 얻은 것: 차림 카드는 크게, 나머지는 한 줄씩 짧게 */
  function gainsHtml(R){
    const gifts=[], lines=[], minor=[];
    for (const e of R.ev){
      if (e.k==="ng") lines.push('내공 +'+e.n+'년');
      if (e.k==="item"||e.k==="rank"&&ROBES.find('rank'+e.r)){
        const k=e.k==="rank"?'rank'+e.r:e.id, skin=ROBES.find(k);
        if (skin) gifts.push('<div class="gift"><img alt="" data-skin="'+k+'"><div><b>'+skin.name+'</b><p>'+skin.from+'</p><button class="lnk" data-wear="'+k+'">지금 입기</button></div></div>');
        else lines.push(WORLD.ITEMS[k].n+' <button class="lnk" data-wear="'+k+'">명패에 달기</button>');
      }
      if (e.k==="rank") lines.push('<b>'+WORLD.RANKS[e.r].n+'</b>의 경지');
      if (e.k==="dan") lines.push('<b>'+WORLD.SCHOOLS[e.school].n+' '+e.dan+'단</b>');
      if (e.k==="perfect") lines.push('<b>첫 완승</b> · 한 번도 틀리지 않았다');
      if (e.k==="firstS") minor.push('나루터 숙달 '+GROW.mastery(st.S)+'/3 · 세 상대를 모두 S 점수로 이기면 숙달');
      if (e.k==="bossOpen") lines.push('<b>나루의 주인</b>이 상대해 준다');
      if (e.k==="conq") lines.push('<b>나루터 객잔 정복</b>');
      if (e.k==="samePuzzle") minor.push(e.rematch?'그때 그 판으로 다시 겨룬 판이라 내공은 없다. 기록과 완승 인장은 남는다.':'같은 판을 다시 푼 판이라 완주·점수 내공은 없다. 기록은 남는다.');
      if (e.k==="visitFirst") lines.push(SEAL.html(e.id,{small:1})+'방문록에 <b>'+esc(VISIT.V[e.id].n)+'</b> · 이야기가 열렸다');
      if (e.k==="visitPerfect") lines.push(SEAL.html(e.id,{small:1,perfect:1})+'완승 · 인장에 테두리가 둘렸다');
      if (e.k==="outfit"){ const skin=ROBES.find(e.id); if (skin) gifts.push('<div class="gift"><img alt="" data-skin="'+e.id+'"><div><b>'+skin.name+'</b><p>'+esc(e.why)+'</p><button class="lnk" data-wear="'+e.id+'">지금 입기</button></div></div>'); }
      if (e.k==="examPass") lines.push(SEAL.html(e.school,{small:1})+'<b>'+esc(e.title)+'</b> · 사부의 낙관을 받았다');
      if (e.k==="deepClear") lines.push(SEAL.html(e.tier,{small:1})+'<b>심화 '+e.tier+'단</b> 첫 승리 · 낙관을 받았다');
      if (e.k==="title") lines.push('칭호 <b>'+esc(e.n)+'</b>');
    }
    return {gifts:gifts.join(""),lines:lines.length?'<ul class="glines">'+lines.map(x=>'<li>'+x+'</li>').join("")+'</ul>':"",minor:minor.length?'<ul class="glines minor">'+minor.map(x=>'<li>'+x+'</li>').join("")+'</ul>':""};
  }
  /* 현재 문파 목표 한 줄: 비무 승패·점수와 따로 보여준다 */
  function schoolGoal(R){
    const S=st.S; if (!S.school||R.kind==="ghost") return ""; // 그림자 판은 문파 목표에 넣지 않는다
    const sc=WORLD.SCHOOLS[S.school], my=S.sch[S.school], need=WORLD.DAN[my.dan+1];
    if (!need) return "";
    if (sc.goal.exam) return '<div class="sgoal"><b>'+sc.n+' 목표</b><span>사부의 고급 국면 시험 '+Math.min(my.goal,need.goal)+'/'+need.goal+'</span><small>실전 판은 심검 단 조건에 들어가지 않는다</small></div>';
    const hit=R.ev.some(e=>e.k==="goal");
    // v52.1: 같은 판 반복은 목표에 세지 않는다 — 미달처럼 보이지 않게 따로 말한다
    if (R.ev.some(e=>e.k==="samePuzzle")) return '<div class="sgoal"><b>'+sc.n+' 실전 목표 · '+sc.goal.n+'</b><span>같은 판을 다시 푼 판은 목표에 세지 않는다</span><small>다음 단까지 '+Math.min(my.goal,need.goal)+'/'+need.goal+'</small></div>';
    let why;
    if (S.school==="kwae") why="이번 판 시간 점수 "+R.sc.time+"/40"+(hit?"":" · 35 이상이어야 한다");
    else why=hit?"한 번도 고치지 않고 끝냈다":(R.subs?"제출 오답 "+R.subs+"회":"직접 고친 오답 "+R.slips+"회");
    return '<div class="sgoal'+(hit?' hit':'')+'"><b>'+sc.n+' 실전 목표 · '+sc.goal.n+'</b><span>'+why+'</span><small>'+(hit?'달성 · ':'')+'다음 단까지 '+Math.min(my.goal,need.goal)+'/'+need.goal+'</small></div>';
  }
  /* v52-d 그때와 이번: 막혔던 순간 중심 */
  function ghostCmp(R){
    const r=REPLAYS.get(R.rid); if (!r) return "";
    const C=GHOST.compare(R.P.puz,r.logA,R.P.log), a=GHOST.splits(R.P.puz,r.logA), b=GHOST.splits(R.P.puz,R.P.log);
    const rows=C.length?C.map(c=>'<li><span>그때 <b>'+c.filled+'칸째</b>에서 '+dur(c.then.gap)+' 멈췄다</span><span>이번엔 '+(c.now.gap!=null?'<b>'+dur(c.now.gap)+'</b>':'—')+'</span>'+
      '<small>그때 막힘을 푼 칸 '+cellN(c.cell.i)+'의 '+c.cell.d+' · 그때 '+fmt(c.cell.then)+' → 이번 '+(c.cell.now!=null?fmt(c.cell.now):'이번엔 다른 길로 풀었다')+'</small></li>').join(''):'<li><span>그때도 오래 멈춘 순간은 없었다.</span></li>';
    const sp=(x,y)=>x!=null&&y!=null?'<b>'+fmt(x)+'</b> → <b>'+fmt(y)+'</b>':'—';
    return '<div class="gcmp"><h3>막혔던 순간</h3><ul>'+rows+'</ul><div class="gsp"><span>처음 20칸 '+sp(a.first,b.first)+'</span><span>가운데 '+sp(a.mid,b.mid)+'</span><span>마지막 10칸 '+sp(a.last,b.last)+'</span></div>'+
      '<p class="sm">같은 판을 다시 푼 기록이라 공식 기록·실력 평가에 넣지 않는다.</p></div>';
  }
  /* v52.1 결정적 사건 한 줄 (MATCH: 실제 기록과 상대 시간표로 계산) */
  function keyEv(R){ const k=R.match&&R.match.key; return k?'<p class="keyev"><span>결정적 사건</span>'+esc(k.text)+'</p>':''; }
  /* 이겼지만 완승이 아닐 때 그 사유 (끝난 뒤에만 보이는 정보) */
  function pmiss(R,w){
    if (!w||R.v.perfect||R.kind==="exam"||R.mode==="solo") return '';
    const L=R.v.slipList||[], n=L.length; if (!n) return '';
    if (R.mode==="clean") return '';   // 정확성 비무는 위 설명에 이미 있다
    return '<p class="pmiss"><span>완승이 아닌 이유</span>틀린 숫자를 '+n+'번 놓았다(직접 고친 것 포함): '+L.slice(0,3).map(x=>cellN(x.i)+'에 '+x.d+' · '+fmt(x.t)).join(', ')+(n>3?' 외 '+(n-3)+'곳':'')+'. 점수·등급과는 따로 센다.</p>';
  }
  function act(el,n,R){
    const f=R.foe;
    return ()=>{
      if (n.k==="cross") return CONQ.conquer();
      if (n.k==="foe") return PLACE.prep(n.foe);
      if (n.k==="train") return TRAINUI.open();
      if (n.k==="review") return TRAINUI.review((st.S.reviews||[]).find(x=>x.id===n.id));
      if (n.k==="deep") return PLACE.prep(n.foe,n.tier);
      if (n.k==="book") return BOOK.open(n.id);
      if (n.k==="rec") return MISC.records();
      if (n.k==="again" && R.kind==="exam") return PLACE.exam(R.school);
      if (n.k==="again" && R.kind==="ghost") return PLACE.ghost(R.rid);
      if (n.k==="again" && R.kind==="visit") return PLACE.visit(R.vid,{rematch:R.rematch});
      if (n.k==="again" && R.kind==="deep") return PLACE.prep(f,R.tier);
      if (n.k==="again") return f?PLACE.prep(f,0):PLACE.open("hall");
      return NAV.home();
    };
  }
  const attr=n=>n.k==="rec"?" data-rec":n.k==="book"?" data-book":n.k==="deep"?" data-deep":n.k==="again"?" data-again":n.k==="cross"?" data-conq":n.k==="home"?" data-home2":n.k==="review"?" data-review":"";
  function show_(R){
    const f=oppOf(R), t=talk(R), v=R.v, w=f?v.win:null, W=why(R), sc=R.sc;
    const say=f&&t&&t.lineWin?'<p class="say">“'+esc(w?(v.perfect&&t.linePerfect?t.linePerfect:t.lineWin):t.lineLose)+'”</p>':'';
    const off=R.void?'기록 제외':R.kind==="deep"?'심화 기록 · 공식 기록 아님':R.kind==="visit"?(R.rematch?'방문록 재대결 · 내공 없음 · 공식 기록 아님':'손님 기록 · 공식 기록 아님'):R.kind==="exam"?'사범 시험 · 공식 기록 아님':R.kind==="ghost"?'같은 판 다시 풀기 · 공식 기록 아님':R.mode==="zone"?'구역전 전적':'공식 기록';
    const nx=GROW.nextAfter(st.S,R,R.ev), G=gainsHtml(R);
    const boss=R.kind==="foe"&&R.foe&&WORLD.FOES[R.foe].boss;
    const tag=R.void?"기록 제외":R.kind==="exam"?(w?"사범 시험 통과":"불합격"):(R.kind==="deep"?"심화 "+R.tier+"단 ":"")+(f?(w?(boss?"정복":v.perfect?"완승":"승리"):"패배"):"완주");
    const detail='<details class="more"><summary>점수 '+sc.total+' '+sc.grade+' · '+off+(f?' · 상대와 비교':'')+'</summary>'+say+(W.x||"")+
      '<div class="score"><div class="parts"><span>시간 <b>'+sc.time+'</b>/40</span><span>정확도 <b>'+sc.acc+'</b>/30</span><span>혼자 힘 <b>'+sc.ind+'</b>/30</span></div>'+
      '<small>'+(R.P.rev?"제출 때 찾아낸 오답 "+R.P.rev+"개 −"+R.P.rev*8+". ":"")+(R.slips&&R.P.rev<R.slips?"스스로 고친 숫자 "+(R.slips-R.P.rev)+"개는 감점 없음.":"")+'</small></div>'+G.minor+schoolGoal(R)+(R.coachSrc?'<button class="lnk" data-coach>코치 분석 · 이번 판 풀이 과정</button>':'')+(R.kind==="foe"&&R.foe?PLACE.story(R.foe):"")+'</details>';
    show("res",'<div class="rtop pad"><button class="back" data-home>나루터 객잔</button></div><div class="wrap2"><div><div class="vs '+(f?(w?"win":"lose"):"solo")+'"><canvas class="l"></canvas>'+(f?'<canvas class="r"></canvas>':'')+'<div class="st">'+(f?(w?seal(boss?"정복":v.perfect?"완승":"격파","big"):seal("패","big dim")):seal(sc.grade,"big"))+'</div></div></div>'+
      '<div class="pad"><div class="verdict '+(f?(w?"win":"lose"):"solo")+'">'+(R.void||R.kind==="exam"||R.kind==="deep"?'<span class="vtag">'+tag+'</span>':'')+'<span class="vsc">'+sc.total+' '+sc.grade+'</span></div><h1>'+esc(W.h)+'</h1><p class="why">'+W.p+'</p>'+keyEv(R)+pmiss(R,w)+(R.void?'<p class="note">사람이 할 수 없을 만큼 빠르게 채운 판이라 공식 기록·레이팅·내공에 남기지 않았다.</p>':'')+
      (R.kind==="ghost"?ghostCmp(R):'')+(R.ev.some(e=>e.k==="examAll")?'<blockquote class="vstory">'+esc(WORLD.EXAM_TALK.final)+'</blockquote>':'')+
      (R.ev.some(e=>e.k==="visitFirst")?'<blockquote class="vstory">'+esc(VISIT.V[R.vid].story)+'</blockquote>':'')+
      (G.gifts?'<div class="rewards">'+G.gifts+'</div>':'')+G.lines+detail+'</div></div>'+
      '<div class="btns"><button class="act main" data-n1'+attr(nx.main)+'>'+nx.main.t+'</button><button class="act" data-n2'+attr(nx.sub)+'>'+nx.sub.t+'</button></div>',el=>{
      const vs=el.querySelector(".vs"); vs.dataset.style=st.S.school||"jeong";
      portrait(el.querySelector("canvas.l"),look(),{full:1,bg0:w===false?"#16171b":"#22232a",bg1:"#0e0f12",rim:w===false?"#5d5a54":"#b8ad98",who:"me",pose:w===false?"lose":"win"});
      if (f&&f.ghost) el.querySelector("canvas.r").classList.add("ghost");
      if (f) portrait(el.querySelector("canvas.r"),f.ghost?look():f.look,{full:1,flip:1,stage:2,bg0:w?"#1a1416":"#2a1a1b",bg1:"#0e0f12",rim:w?"#4e4643":"#9a5d52",who:f.ghost?"me":(f.id||R.foe),pose:w?"lose":"win"});
      setTimeout(()=>vs.classList.add("on"),350);
      el.querySelector("[data-home]").onclick=NAV.home;
      el.querySelector("[data-n1]").onclick=act(el,nx.main,R);
      el.querySelector("[data-n2]").onclick=act(el,nx.sub,R);
      // 모바일에서 아래 고정 버튼 줄이 펼친 점수표를 가리지 않게: 펼치면 버튼 줄 위까지 스크롤 (scroll-padding-bottom 은 CSS)
      const more=el.querySelector("details.more");
      if (more) more.addEventListener("toggle",()=>{ if (!more.open) return; const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
        requestAnimationFrame(()=>more.scrollIntoView({block:"nearest",behavior:calm?"auto":"smooth"})); });
      ROBES.load(el); SEAL.load(el);
      el.querySelectorAll("[data-wear]").forEach(b=>b.onclick=()=>{
        const id=b.dataset.wear, skin=ROBES.find(id);
        st.set(skin?ROBES.wear(st.S,id):GROW.equip(st.S,id));
        el.querySelectorAll("[data-wear]").forEach(t=>{ const o=ROBES.find(t.dataset.wear); t.disabled=t.dataset.wear===(o?ROBES.current(st.S):st.S.eq.belt); t.textContent=t.disabled?"착용 중":o?"지금 입기":"명패에 달기"; });
        portrait(el.querySelector("canvas.l"),look(),{full:1,who:"me",pose:"win"});
        UI.toast((skin?skin.name:WORLD.ITEMS[id].n)+" · 착용 중");
      });
      const cb=el.querySelector("[data-coach]"); if (cb) cb.onclick=()=>{ const back=()=>show_(Object.assign({},R,{again:1})); const rep=R.rec&&LEG.repById(R.rec.rid); if (rep) REPORT.open(rep,{back,label:"결과"}); else REPORT.fromDuel(R.coachSrc,back); };
      if (R.rec&&R.rec.rt) { const p=el.querySelector(".why"); if (p) p.insertAdjacentHTML("afterend",'<p class="ratel">레이팅 '+(R.rec.rt.before==null?R.rec.rt.after:R.rec.rt.before+' → '+R.rec.rt.after)+(R.rec.rt.prov?' · 측정 중 '+R.rec.rt.n+'/'+LEG.PROV+'판':'')+'</p>'); }
      if (window.MOMENT && !R.again && !LEG.opts.office) MOMENT.after(R,el);
    });
  }
  // v54: 자유 스도쿠 결과도 같은 보상 줄·차림 입기 버튼을 쓴다
  function bind(el,R){
    ROBES.load(el); SEAL.load(el);
    el.querySelectorAll("[data-wear]").forEach(b=>b.onclick=()=>{
      const id=b.dataset.wear, skin=ROBES.find(id);
      st.set(skin?ROBES.wear(st.S,id):GROW.equip(st.S,id));
      el.querySelectorAll("[data-wear]").forEach(t=>{ const o=ROBES.find(t.dataset.wear); t.disabled=t.dataset.wear===(o?ROBES.current(st.S):st.S.eq.belt); t.textContent=t.disabled?"착용 중":o?"지금 입기":"명패에 달기"; });
      UI.toast((skin?skin.name:WORLD.ITEMS[id].n)+" · 착용 중");
    });
    if (window.MOMENT && !LEG.opts.office) MOMENT.after(R,el);
  }
  return {show:show_,gains:gainsHtml,bind};
})();
