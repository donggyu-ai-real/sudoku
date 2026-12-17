/* 장소 화면과 비무 전 화면 */
var PLACE=(function(){
  "use strict";
  const {esc,fmt,show,st,look,seal,portrait,jo}=UI;
  function recLine(id){
    const fs=st.S.foes[id]; if (!fs||!fs.tries) return "처음 보는 상대";
    return fs.tries+"번 겨뤄 "+fs.wins+"번 이김";
  }
  function open(pid){
    const S=st.S, p=WORLD.REGIONS.naru.places.find(x=>x.id===pid);
    const people=p.who.map(w=>{
      if (w==="table") return '<div class="person"><canvas data-lk="me"></canvas><div><h3>혼자 판을 편다</h3><div class="kd">일반 실전</div><p>상대 없이 푼다. 점수는 공식 기록으로 남는다.</p><div class="rec">'+(S.solo.n?S.solo.n+"판 · 최고 "+S.solo.best+"점":"아직 기록 없음")+(S.solo.firstS?"":" · 첫 S를 받으면 객잔 주인이 넓은 삿갓을 건넨다")+'</div><button class="act" data-solo="1">탁자에 앉는다</button></div></div>';
      if (w==="master"){ const M=WORLD.MASTER; return '<div class="person"><canvas data-lk="master"></canvas><div><h3>'+M.n+'</h3><div class="kd">수련 · 문파</div><p>'+esc(S.master.met?(S.school?WORLD.SCHOOLS[S.school].n+"의 길을 걷고 있다. 오늘 수련을 청할 수 있다.":"아직 문파를 정하지 않았다."):M.meet)+'</p><button class="act" data-tr="1">'+(S.school?"수련을 청한다":"사부를 뵙는다")+'</button></div></div>'; }
      const f=WORLD.FOES[w], lock=f.boss&&!GROW.bossOpen(S);
      return '<div class="person"><canvas data-lk="'+w+'"></canvas><div><h3>'+f.n+'</h3><div class="kd">'+f.kind+'</div><p>'+esc(f.rule)+'</p><div class="rec">'+recLine(w)+'</div>'+(lock?'<p class="faint">아직 상대해 주지 않는다. 외팔 검객 격파 · 검은 삿갓 격파 · 어느 문파든 2단 중 둘 ('+GROW.seals(S).filter(Boolean).length+'/2)</p>':'<button class="act" data-foe="'+w+'">마주 앉는다</button>')+'</div></div>';
    }).join("");
    show("place",'<div class="hd"><button class="back" data-back>나루터 객잔</button><h1>'+p.n+'</h1><p class="desc">'+esc(p.desc)+'</p></div><div style="margin-top:16px">'+people+'</div>',el=>{
      el.querySelector("[data-back]").onclick=REGION.render;
      ART.src("place",{id:pid}).then(im=>{ if (!im||!document.body.contains(el)) return; const i=document.createElement("img"); i.className="hero"; i.alt=""; i.src=im.src; el.querySelector(".hd").appendChild(i); });
      el.querySelectorAll("canvas[data-lk]").forEach(cv=>{ const k=cv.dataset.lk; const lk=k==="me"?look():k==="master"?WORLD.MASTER.look:WORLD.FOES[k].look; portrait(cv,lk,{big:1,flip:k==="me"?0:1,who:k,pose:"idle"}); });
      el.querySelectorAll("[data-foe]").forEach(b=>b.onclick=()=>prep(b.dataset.foe));
      const so=el.querySelector("[data-solo]"); if (so) so.onclick=()=>soloPrep();
      const tr=el.querySelector("[data-tr]"); if (tr) tr.onclick=()=>TRAINUI.open();
    });
  }
  // 성장 이야기: 이 상대와의 지난 기록을 한 줄로
  function lastOf(fs){ const h=fs.hist[fs.hist.length-1]; if (!h) return fs.tries+"번 겨룸"; return (h.win?"이겼다":"졌다")+" · "+h.score+"점"; }
  function story(id){
    const fs=st.S.foes[id]; if (!fs||!fs.hist.length) return "";
    const f=WORLD.FOES[id];
    const one=h=>{ const k=h.key||{}; let t;
      if (f.mode==="race") t=fmt(k.sec)+' <i>그 '+fmt(k.him)+'</i>';
      else if (f.mode==="clean") t=(k.sub?"제출 오답":k.perfect?"완승 "+fmt(k.sec):h.win?fmt(k.sec)+" 흔들림 "+k.slips:fmt(k.sec));
      else t="구역 "+(k.mine||0);
      return (h.win?'<span class="w">'+t+' 승</span>':'<span>'+t+'</span>'); };
    return '<div class="story"><dt>'+jo(f.n,"과","와")+'의 기록</dt><div class="ln">'+fs.hist.slice(-6).map(one).join(' <i>→</i> ')+'</div><div class="ln"><i>점수</i> '+fs.hist.slice(-6).map(h=>h.score).join(' <i>→</i> ')+'</div></div>';
  }
  /* 비무 준비: 누구와 · 어떻게 이기나 · 무엇을 얻나 · 시작. 나머지는 펼쳐 보기 */
  let lastTier={};
  // 구역 고르기·보기 3×3 (빈칸 수는 문제에서 보이는 정보)
  const BN=["왼쪽 위","가운데 위","오른쪽 위","왼쪽 가운데","정가운데","오른쪽 가운데","왼쪽 아래","가운데 아래","오른쪽 아래"];
  function grid(puz,on,pickable){
    return '<div class="bgrid'+(pickable?'':' his')+'">'+[0,1,2,3,4,5,6,7,8].map(b=>{ const n=puz.filter((v,i)=>!v&&SV.BOX(i)===b).length;
      return '<'+(pickable?'button data-b="'+b+'"':'span')+' class="'+(on.indexOf(b)>=0?'on':'')+'" aria-label="'+BN[b]+'"><b>'+n+'</b><small>빈칸</small></'+(pickable?'button':'span')+'>'; }).join('')+'</div>';
  }
  /* 준비 화면. tier: 0 기본, 1~3 심화 (기본 상대를 이긴 뒤, WORLD.DEEP_LIVE 에 있는 상대만) */
  function prep(id,tier){
    const S=st.S, f=WORLD.FOES[id], fs=S.foes[id], first=!fs||!fs.met, tried=fs&&fs.tries;
    const live=WORLD.DEEP_LIVE.indexOf(id)>=0&&WORLD.TIERS[id], open=live?GROW.deepOpen(S,id):0;
    if (tier==null) tier=Math.min(lastTier[id]|0,open); lastTier[id]=tier;
    const T=tier?WORLD.TIERS[id][tier]:null, D=S.deep&&S.deep[id];
    const cleared=t=>!!(D&&D.first[t]);
    const tiers=open?'<div class="tiers" role="tablist">'+[0,1,2,3].map(t=>{ const lock=t>open;
        return '<button data-tier="'+t+'" role="tab" aria-selected="'+(t===tier)+'"'+(lock?' disabled':'')+'>'+(t?t+'단':'기본')+(t&&cleared(t)?SEAL.html(t,{small:1}):'')+(t&&!lock&&!cleared(t)?'<i>새</i>':'')+'</button>'; }).join('')+'</div>':'';
    let rw;
    if (T) rw=cleared(tier)?"기록 경신 · 단계 보상은 이미 받음 (판마다 새 판이라 완주·점수 내공은 있다)":"낙관 · 내공 "+GROW.DEEP_NG[tier]+"년"+(tier===3?" · 칭호":"");
    else rw=GROW.beaten(S,id)?(f.mode==="clean"&&!(fs&&fs.perfect)?"완승 기록 도전":"기록 경신"):f.reward1;
    const hide=T&&T.hide;
    const zoneOpt=f.mode==="zone"&&!hide?'<dt>구역 정보 보기</dt><dd><div class="opt" data-o="reveal">'+["다 채운 뒤에만","다음 한 구역","전부"].map((t,k)=>'<button data-v="'+k+'" class="'+(S.opt.reveal===k?"on":"")+'">'+t+'</button>').join("")+'</div><small>많이 볼수록 어느 구역이 쉬운지 알게 된다.</small></dd>'+
      '<dt>제출한 답이 틀렸을 때</dt><dd><div class="opt" data-o="strict"><button data-v="1" class="'+(S.opt.strict?"on":"")+'">그 자리에서 패배</button><button data-v="0" class="'+(!S.opt.strict?"on":"")+'">그 구역만 잃음</button></div></dd>':"";
    const rec=T?'<dt>기록</dt><dd>심화 기록으로만 남는다(공식 기록 아님). '+(D&&D.tries[tier]?D.tries[tier]+"번 겨뤄 "+D.wins[tier]+"번 이김"+(D.best[tier]!=null?" · 최고 "+D.best[tier]+"점":""):"아직 겨루지 않았다")+'</dd>'
      :'<dt>기록</dt><dd>'+(f.mode==="zone"?"연습 기록으로만 남는다(구역 정보를 미리 볼 수 있어서)":"점수는 공식 기록으로 남는다")+'</dd>';
    show("prep",'<div class="pad"><button class="back" data-back>나루터 객잔</button></div>'+
      '<div class="wrap2"><div><div class="vs"><canvas class="l"></canvas><canvas class="r"></canvas><div class="nm"><span>'+(T?"심화 "+tier+"단 · "+T.n:f.kind)+'</span><b>'+f.n+'</b></div></div></div>'+
      '<div class="pad">'+tiers+(first&&!T?'<p class="meet">'+esc(f.meet)+'</p>':'')+(T?'<p class="say">“'+esc(T.line)+'”</p><p class="tabout">'+esc(T.about)+'</p>':(tried?'':'<p class="say">“'+esc(f.line1)+'”</p>'))+
      '<div class="key3"><div><span>이기는 법</span><b>'+esc(T?T.win:f.win)+'</b></div>'+'<div class="perf"><span>완승</span><b>이기고, 틀린 숫자를 한 번도 놓지 않는다 (직접 고친 것 포함) · 점수·등급과 따로</b></div>'+'<div data-condrow hidden><span>조건</span><b></b></div><div><span>시간</span><b data-par>문제를 고르는 중</b></div><div><span>얻는 것</span><b>'+esc(rw)+'</b></div>'+(tried&&!T?'<div class="last"><span>지난 판</span><b>'+lastOf(fs)+'</b></div>':'')+'</div><div data-boxes></div>'+
      '<details class="more"><summary>공략과 기록</summary><dl><dt>규칙</dt><dd>'+esc(f.rule)+'</dd><dt>그에 대해 아는 것</dt><dd>'+esc(f.fact)+'</dd><dt>실마리</dt><dd>'+esc(f.point)+'</dd>'+zoneOpt+rec+'</dl>'+(T?'':story(id))+'</details>'+
      '</div></div><div class="go"><button class="act main" data-start disabled>겨룬다</button></div>',el=>{
      portrait(el.querySelector("canvas.l"),look(),{full:1,bg0:"#1a1b20",bg1:"#0e0f12",rim:"#8a857b",who:"me",pose:"face"});
      portrait(el.querySelector("canvas.r"),f.look,{full:1,flip:1,bg0:"#24191a",bg1:"#0e0f12",rim:"#6b5650",who:id,pose:"face"});
      SEAL.load(el);
      el.querySelector("[data-back]").onclick=REGION.render;
      el.querySelectorAll("[data-tier]").forEach(b=>b.onclick=()=>{ if (+b.dataset.tier!==tier) prep(id,+b.dataset.tier); });
      el.querySelectorAll(".opt").forEach(o=>o.querySelectorAll("button").forEach(b=>b.onclick=()=>{ const S2=JSON.parse(JSON.stringify(st.S)); if(o.dataset.o==="reveal") S2.opt.reveal=+b.dataset.v; else S2.opt.strict=b.dataset.v==="1"; st.set(S2); o.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b)); }));
      setTimeout(()=>{
        const btn=el.querySelector("[data-start]");
        const ready=bt=>{
          if (!bt){ el.querySelector("[data-par]").textContent="맞는 판을 찾지 못했다. 다시 열어 보라."; btn.disabled=true; return; }
          el.querySelector("[data-par]").textContent=timeLine({mode:bt.mode,pace:bt.foe.pace},bt.plan);
          if (T){ const cs=bt.opt.cond.filter(c=>c.k!=="keepBoxes"), row=el.querySelector("[data-condrow]");
            if (cs.length||bt.opt.hide){ row.hidden=false; row.querySelector("b").textContent=cs.map(COND.name).concat(bt.opt.hide?["구역 정보 비공개"]:[]).join(" · "); }
            if (bt.keep&&bt.keep.who==="him") el.querySelector("[data-boxes]").innerHTML='<p class="bhint">그가 선포한 구역 (판에서도 테두리로 보인다)</p>'+grid(bt.puz,bt.keep.boxes,false); }
          btn.disabled=false; btn.onclick=()=>PLAY.bout(bt);
        };
        // 2단 맞수: 판을 먼저 정하고, 내가 먼저 끝낼 구역 셋을 고른다 (그는 그 구역부터 노린다)
        if (T && (T.cond||[]).some(c=>c.k==="keepBoxes"&&c.boxes==="mine")){
          const pz=PLAY.pickPuzzle(2), box=el.querySelector("[data-boxes]"); let pick=[];
          el.querySelector("[data-par]").textContent="구역 셋을 고르면 정해진다";
          const draw=()=>{ box.innerHTML='<p class="bhint">먼저 끝낼 구역 셋을 고른다 · '+pick.length+'/3</p>'+grid(pz.puz,pick,true);
            box.querySelectorAll("[data-b]").forEach(b=>b.onclick=()=>{ const k=+b.dataset.b, j=pick.indexOf(k); if (j>=0) pick.splice(j,1); else if (pick.length<3) pick.push(k); draw();
              if (pick.length===3) ready(BOUT.make({kind:"deep",id,tier,declared:pick.slice()},pz)); else { btn.disabled=true; el.querySelector("[data-par]").textContent="구역 셋을 고르면 정해진다"; } }); };
          draw(); return;
        }
        ready(BOUT.pick(T?{kind:"deep",id,tier}:{kind:"foe",id},()=>PLAY.pickPuzzle(2)));
      },30);
      if (first){ const S2=JSON.parse(JSON.stringify(st.S)); GROW.foeSt(S2,id).met=1; st.set(S2); }
    });
  }
  /* v52-c 손님 준비. 퍼즐은 도착할 때 정해 저장된 것(자정을 넘겨도 같음). rematch: 방문록에서 다시 겨루기(이겼던 판, 기록만) */
  function visit(id,o){
    o=o||{}; const S=st.S, v=VISIT.V[id], Vs=S.visit||VISIT.fresh(), w=(Vs.wait||[]).find(x=>x.id===id), b=Vs.book&&Vs.book[id];
    const src=o.rematch?(b&&b.puz?{puz:b.puz,sol:b.sol}:null):w;
    if (!src) return REGION.render();
    const pz={puz:[...src.puz].map(Number),sol:[...src.sol].map(Number)};
    const bt=BOUT.make({kind:"visit",id,vid:id},pz);
    const first=!(b&&b.first!=null);
    // 보상 문구는 실제 지급과 같게 (v52.1): 같은 판을 다시 풀면 완주·점수 내공이 없다
    const again=!o.rematch&&w&&w.plays>0;
    const rw=o.rematch?"기록만 남는다 · 내공 없음 (완승 인장은 얻을 수 있다)":first?"이야기 · 방문록 인장 · 내공 "+VISIT.FIRST_NG+"년"+(again?" (같은 판이라 완주·점수 내공은 없다)":""):"기록 경신";
    const conds=bt?bt.opt.cond.filter(c=>c.k!=="keepBoxes").map(COND.name).concat(bt.opt.hide?["구역 정보 비공개"]:[]):[];
    show("prep",'<div class="pad"><button class="back" data-back>나루터 객잔</button></div>'+
      '<div class="wrap2"><div><div class="vs"><canvas class="l"></canvas><canvas class="r"></canvas><div class="nm"><span>'+(o.rematch?'다시 겨루기 · ':'손님 · ')+v.kind+'</span><b>'+esc(v.n)+'</b></div></div></div>'+
      '<div class="pad"><p class="say">“'+esc(v.line1)+'”</p><p class="tabout">'+esc(v.about)+'</p>'+
      '<div class="key3"><div><span>이기는 법</span><b>'+esc(v.win)+'</b></div>'+'<div class="perf"><span>완승</span><b>이기고, 틀린 숫자를 한 번도 놓지 않는다 (직접 고친 것 포함) · 점수·등급과 따로</b></div>'+(conds.length?'<div data-condrow><span>조건</span><b>'+esc(conds.join(" · "))+'</b></div>':'')+
      '<div><span>시간</span><b data-par>'+(bt?timeLine({mode:bt.mode,pace:bt.foe.pace},bt.plan):"이 판은 쓸 수 없다")+'</b></div><div><span>얻는 것</span><b>'+esc(rw)+'</b></div>'+
      (b&&b.tries?'<div class="last"><span>전적</span><b>'+b.wins+'승 '+(b.tries-b.wins)+'패'+(b.best!=null?' · 최고 '+b.best+'점':'')+'</b></div>':'')+'</div>'+
      '<div data-boxes>'+(bt&&bt.keep?'<p class="bhint">그들이 지키는 구역 (판에서도 테두리로 보인다)</p>'+grid(bt.puz,bt.keep.boxes,false):'')+'</div>'+
      '<details class="more"><summary>기록</summary><dl><dt>기록</dt><dd>손님 기록으로만 남는다(공식 기록 아님). 점수는 같은 방식으로 매긴다.</dd>'+
      (o.rematch?'':'<dt>이 판</dt><dd>손님이 온 날 정해진 판이다. 지면 같은 판으로 다시 겨룰 수 있다.</dd>')+'</dl></details>'+
      (o.rematch?'':'<button class="lnk" data-later>나중에 다시 만난다</button>')+
      '</div></div><div class="go"><button class="act main" data-start'+(bt?'':' disabled')+'>겨룬다</button></div>',el=>{
      portrait(el.querySelector("canvas.l"),look(),{full:1,bg0:"#1a1b20",bg1:"#0e0f12",rim:"#8a857b",who:"me",pose:"face"});
      portrait(el.querySelector("canvas.r"),v.look,{full:1,flip:1,bg0:"#24191a",bg1:"#0e0f12",rim:"#6b5650",who:id,pose:"face"});
      el.querySelector("[data-back]").onclick=REGION.render;
      const lt=el.querySelector("[data-later]"); if (lt) lt.onclick=()=>{ st.set(VISIT.later(st.S,id)); REGION.render(); };
      if (bt) el.querySelector("[data-start]").onclick=()=>PLAY.bout(bt,{vid:id,rematch:o.rematch?1:0});
    });
  }
  /* v52-d 그때의 나: 저장된 판을 그대로 재생하는 그림자와 추월전. 공식 기록·내공 없음 */
  function ghost(rid){
    const r=REPLAYS.get(rid); if (!r) return MISC.records();
    const puz=r.puzA, sol=GHOST.solve(puz); if (!sol){ UI.toast("이 판은 다시 열 수 없다"); return; }
    const par=RULES.parOf(puz,2), plan=GHOST.fromLog(puz,r.logA); plan.par=par;
    const ST=GHOST.stalls(puz,r.logA), top=ST[0];
    const nm=r.kind==="visit"&&r.vid&&VISIT.V[r.vid]?VISIT.V[r.vid].n:r.foe?WORLD.FOES[r.foe].n:"혼자 풀기";
    const when=new Date(r.when).toLocaleDateString("ko-KR",{month:"long",day:"numeric"});
    show("prep",'<div class="pad"><button class="back" data-back>기록</button></div>'+
      '<div class="wrap2"><div><div class="vs"><canvas class="l"></canvas><canvas class="r ghost"></canvas><div class="nm"><span>'+when+' · '+esc(nm)+'</span><b>그때의 나</b></div></div></div>'+
      '<div class="pad"><p class="tabout">그때 놓고 지운 순서와 시간을 그림자가 그대로 따른다. 같은 판이다.</p>'+
      '<div class="key3"><div><span>이기는 법</span><b>그때의 나보다 먼저, 틀린 칸 없이 끝낸다</b></div><div><span>그때</span><b>'+fmt(plan.end)+'에 끝냄 · '+r.score+'점</b></div>'+
      '<div><span>막혔던 순간</span><b>'+(top?(top.filled+'칸째에서 '+Math.round(top.gap)+'초 멈췄다'+(ST.length>1?' 외 '+(ST.length-1)+'번':'')):'오래 멈춘 순간은 없었다')+'</b></div>'+
      '<div><span>얻는 것</span><b>막혔던 순간 비교 · 보상 없음</b></div></div>'+
      '<details class="more"><summary>왜 공식 기록이 아닌가</summary><p class="sm">같은 판을 다시 풀면 기억이 도움이 된다. 그래서 공식 기록·실력 평가·내공에서 뺀다. 이 판은 다시 저장하지 않는다.</p></details>'+
      '</div></div><div class="go"><button class="act main" data-start>겨룬다</button></div>',el=>{
      portrait(el.querySelector("canvas.l"),look(),{full:1,bg0:"#1a1b20",bg1:"#0e0f12",rim:"#8a857b",who:"me",pose:"face"});
      portrait(el.querySelector("canvas.r"),look(),{full:1,flip:1,bg0:"#18191d",bg1:"#0e0f12",rim:"#5d5a54",who:"me",pose:"idle"});
      el.querySelector("[data-back]").onclick=()=>MISC.records();
      el.querySelector("[data-start]").onclick=()=>PLAY.start({mode:"race",kind:"ghost",foe:null,who:BOUT.who("me"),rid,puz,sol,par,plan,opt:{cond:[],mid:0,hide:0}});
    });
  }
  /* v52-e 사범 시험 준비. 그 문파 3단 뒤에 열린다 */
  function exam(k){
    const S=st.S, E=WORLD.EXAMS[k], T=WORLD.EXAM_TALK, sc=WORLD.SCHOOLS[k], ex=(S.exam||{})[k], first=!(ex&&ex.first!=null);
    if (!GROW.examOpen(S,k)) return TRAINUI.open();
    const rw=first?esc(E.title)+" 칭호 · 사부의 낙관 · "+ROBES.find(E.outfit).name+" 차림 · 내공 "+GROW.EXAM_NG+"년":(E.mode==="steps"?"기록만 남는다 · 통과 보상은 이미 받음":"통과 보상은 이미 받음 (판마다 새 판이라 완주·점수 내공은 있다)");
    show("prep",'<div class="pad"><button class="back" data-back>객잔 뒷방</button></div>'+
      '<div class="wrap2"><div><div class="vs exam"><canvas class="l"></canvas><canvas class="r"></canvas><div class="nm"><span>'+esc(sc.n)+' · 사범 시험</span><b>객잔의 사부</b></div></div></div>'+
      '<div class="pad">'+(ex&&ex.tries?'':'<p class="meet">'+esc(T.meet)+'</p>')+'<p class="say">“'+esc(T.line1)+'”</p><p class="tabout">'+esc(E.about)+'</p>'+
      '<div class="key3"><div><span>이기는 법</span><b>'+esc(E.win)+'</b></div><div><span>시간</span><b data-par>'+(E.mode==="steps"?"국면마다 사부의 가상 시간 (논리 풀이 비용으로 계산)":"문제를 고르는 중")+'</b></div>'+
      '<div><span>얻는 것</span><b>'+rw+'</b></div>'+(ex&&ex.tries?'<div class="last"><span>지난 시험</span><b>'+ex.tries+'번 청함 · '+(ex.pass?'통과 '+ex.pass+'번':'아직 통과 못 함')+'</b></div>':'')+'</div>'+
      '<p class="sm">사범 시험은 공식 기록과 따로다. 져도 다른 진행에는 영향이 없다.</p></div></div><div class="go"><button class="act main" data-start'+(E.mode==="steps"?'':' disabled')+'>청한다</button></div>',el=>{
      portrait(el.querySelector("canvas.l"),look(),{full:1,bg0:"#1a1b20",bg1:"#0e0f12",rim:"#8a857b",who:"me",pose:"face"});
      // 원화가 오면: 사부가 처음 검을 드는 자세(fig/master-duel.webp)와 시험 배경(scene/exam.webp). 없으면 마주봄 그림
      ART.img("fig/master-duel.webp").then(im=>portrait(el.querySelector("canvas.r"),WORLD.MASTER.look,{full:1,flip:1,bg0:"#24191a",bg1:"#0e0f12",rim:"#6b5650",who:"master",pose:im?"duel":"face"}));
      // 시험 장면(scene/exam.webp): 마주 앉은 두 사람이 다 보이게 16:9 폭 맞춤으로 대치 그림 위에
      ART.img("scene/exam.webp").then(im=>{ if (!im) return; const vs=el.querySelector(".vs"), d=document.createElement("div"); d.className="exscene"; d.innerHTML='<img alt="" src="'+im.src+'">'; vs.parentNode.insertBefore(d,vs); vs.classList.add("hasbg"); });
      el.querySelector("[data-back]").onclick=()=>TRAINUI.open();
      const btn=el.querySelector("[data-start]");
      if (E.mode==="steps"){ btn.onclick=()=>EXAM.start(k); return; }
      setTimeout(()=>{ const bt=BOUT.pick({kind:"exam",school:k},()=>PLAY.pickPuzzle(2));
        if (!bt){ el.querySelector("[data-par]").textContent="맞는 판을 찾지 못했다."; return; }
        el.querySelector("[data-par]").textContent=timeLine({mode:bt.mode,pace:bt.foe.pace},bt.plan); btn.disabled=false; btn.onclick=()=>PLAY.bout(bt,{school:k}); },30);
    });
  }
  function soloPrep(){
    const pz=PLAY.pickPuzzle(2), par=RULES.parOf(pz.puz,2);
    PLAY.start({mode:"solo",foe:null,puz:pz.puz,sol:pz.sol,par,plan:null,opt:{}});
  }
  /* 시간 문구 하나로 통일 (준비·실전·결과 모두 plan.end 를 쓴다).
     기준 시간 = 이 판의 채점 기준(par), 상대 기록·제한 = par × pace */
  function timeLine(f,pl){
    if (f.mode==="clean") return "제한 "+fmt(pl.end)+" · 이 판 보통 풀이 "+fmt(pl.par)+"의 "+f.pace+"배";
    return "그는 "+fmt(pl.end)+"에 끝낸다 · 이 판 보통 풀이 "+fmt(pl.par);
  }
  return {open,prep,visit,ghost,exam,story,timeLine,solo:soloPrep};
})();
