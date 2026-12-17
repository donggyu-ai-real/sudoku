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
  function prep(id){
    const S=st.S, f=WORLD.FOES[id], fs=S.foes[id], first=!fs||!fs.met, tried=fs&&fs.tries;
    const rw=GROW.beaten(S,id)?(f.mode==="clean"&&!(fs&&fs.perfect)?"완승 기록 도전":"기록 경신"):f.reward1;
    const zoneOpt=f.mode==="zone"?'<dt>구역 정보 보기</dt><dd><div class="opt" data-o="reveal">'+["다 채운 뒤에만","다음 한 구역","전부"].map((t,k)=>'<button data-v="'+k+'" class="'+(S.opt.reveal===k?"on":"")+'">'+t+'</button>').join("")+'</div><small>많이 볼수록 어느 구역이 쉬운지 알게 된다.</small></dd>'+
      '<dt>제출한 답이 틀렸을 때</dt><dd><div class="opt" data-o="strict"><button data-v="1" class="'+(S.opt.strict?"on":"")+'">그 자리에서 패배</button><button data-v="0" class="'+(!S.opt.strict?"on":"")+'">그 구역만 잃음</button></div></dd>':"";
    show("prep",'<div class="pad"><button class="back" data-back>나루터 객잔</button></div>'+
      '<div class="wrap2"><div><div class="vs"><canvas class="l"></canvas><canvas class="r"></canvas><div class="nm"><span>'+f.kind+'</span><b>'+f.n+'</b></div></div></div>'+
      '<div class="pad">'+(first?'<p class="meet">'+esc(f.meet)+'</p>':'')+(tried?'':'<p class="say">“'+esc(f.line1)+'”</p>')+
      '<div class="key3"><div><span>이기는 법</span><b>'+esc(f.win)+'</b></div><div><span>시간</span><b data-par>문제를 고르는 중</b></div><div><span>얻는 것</span><b>'+esc(rw)+'</b></div>'+(tried?'<div class="last"><span>지난 판</span><b>'+lastOf(fs)+'</b></div>':'')+'</div>'+
      '<details class="more"><summary>공략과 기록</summary><dl><dt>규칙</dt><dd>'+esc(f.rule)+'</dd><dt>그에 대해 아는 것</dt><dd>'+esc(f.fact)+'</dd><dt>실마리</dt><dd>'+esc(f.point)+'</dd>'+zoneOpt+
      '<dt>기록</dt><dd>'+(f.mode==="zone"?"연습 기록으로만 남는다(구역 정보를 미리 볼 수 있어서)":"점수는 공식 기록으로 남는다")+'</dd></dl>'+story(id)+'</details>'+
      '</div></div><div class="go"><button class="act main" data-start disabled>겨룬다</button></div>',el=>{
      portrait(el.querySelector("canvas.l"),look(),{full:1,bg0:"#1a1b20",bg1:"#0e0f12",rim:"#8a857b",who:"me",pose:"face"});
      portrait(el.querySelector("canvas.r"),f.look,{full:1,flip:1,bg0:"#24191a",bg1:"#0e0f12",rim:"#6b5650",who:id,pose:"face"});
      el.querySelector("[data-back]").onclick=REGION.render;
      el.querySelectorAll(".opt").forEach(o=>o.querySelectorAll("button").forEach(b=>b.onclick=()=>{ const S2=JSON.parse(JSON.stringify(st.S)); if(o.dataset.o==="reveal") S2.opt.reveal=+b.dataset.v; else S2.opt.strict=b.dataset.v==="1"; st.set(S2); o.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b)); }));
      setTimeout(()=>{
        const pz=PLAY.pickPuzzle(2), par=RULES.parOf(pz.puz,2), pl=RIVAL.plan(pz.puz,f,par);
        el.querySelector("[data-par]").textContent=timeLine(f,pl); const b=el.querySelector("[data-start]"); b.disabled=false;
        b.onclick=()=>PLAY.start({mode:f.mode,foe:id,puz:pz.puz,sol:pz.sol,par,plan:pl,opt:{reveal:st.S.opt.reveal,strict:st.S.opt.strict}});
      },30);
      if (first){ const S2=JSON.parse(JSON.stringify(st.S)); GROW.foeSt(S2,id).met=1; st.set(S2); }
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
  return {open,prep,story,timeLine,solo:soloPrep};
})();
