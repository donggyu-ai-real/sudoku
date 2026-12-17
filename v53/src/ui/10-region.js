/* 지역 화면: 지금 있는 곳 + 다음에 할 일 하나 + 행선지 */
var REGION=(function(){
  "use strict";
  const {esc,show,st,look,seal,onLeave}=UI;
  let SC=null;
  function whoLine(id){
    const S=st.S;
    if (id==="table"){ const b=S.solo.best; return '<span>혼자 풀기 <i>일반 실전 · 공식 기록'+(b!=null?' · 최고 '+b:'')+'</i></span>'; }
    if (id==="master"){ const sc=S.school?WORLD.SCHOOLS[S.school]:null; return '<span>객잔의 사부 <i>'+(sc?sc.n+" "+S.sch[S.school].dan+"단":"문파를 정하지 않음")+'</i></span>'; }
    const f=WORLD.FOES[id], fs=S.foes[id];
    const lock=f.boss&&!GROW.bossOpen(S);
    return '<span>'+(fs&&fs.wins?seal("승"):"")+f.n+' <i>'+f.kind+(lock?' · 아직 상대해 주지 않음':fs&&fs.tries?' · '+fs.tries+'번 겨룸':'')+'</i></span>';
  }
  const ACT={meet:"사부에게",school:"사부에게",train:"수련을 시작한다",zone:"연습을 시작한다",review:"복기를 시작한다",foe:"겨루러 간다",boss:"겨루러 간다",cross:"강을 건넌다",dan:"사부에게"};
  function goAct(g){
    if (g.k==="train") return TRAINUI.session();
    if (g.k==="zone") return TRAINUI.zone();
    if (g.k==="review") return TRAINUI.review((st.S.reviews||[]).find(x=>x.id===g.id));
    if (g.k==="foe") return PLACE.prep(g.foe);
    if (g.k==="boss") return PLACE.prep("ferry");
    if (g.k==="cross") return CONQ.fork();
    if (g.k==="meet"||g.k==="school"||g.k==="dan") return TRAINUI.open();
  }
  function status(S){
    const rk=GROW.rankOf(S.ng), sc=S.school?WORLD.SCHOOLS[S.school]:null;
    return '<b>'+WORLD.RANKS[rk].n+'</b>'+SKYFX.badge(S)+'<span>내공 '+WORLD.ngTxt(S.ng)+'</span>'+(sc?'<span>'+sc.n+' '+sc.titles[S.sch[S.school].dan]+'</span>':'');
  }
  // v52-c: 날짜가 바뀌었으면 손님이 온다 (VISIT.arrive 가 하루 한 명·대기 셋 규칙을 지킨다)
  function arrivals(){
    if (typeof DAILY_BANK==="undefined"||!DAILY_BANK) return null;
    const A=VISIT.arrive(st.S,UI.day(),DAILY_BANK); if (!A.ev.length) return null;
    st.set(A.S); return A.ev[0].id;
  }
  const guestsOf=S=>(S.visit&&S.visit.wait)||[];
  function render(){
    const came=arrivals();
    const S=st.S, R=WORLD.REGIONS.naru, g=GROW.goal(S), rk=GROW.rankOf(S.ng), GU=guestsOf(S);
    const order=["hall","back","bank","pier"].map(id=>R.places.find(p=>p.id===id));
    const nodes=order.map(p=>{
      const foes=p.who.filter(w=>WORLD.FOES[w]), done=foes.length&&foes.every(w=>GROW.beaten(S,w));
      const lock=p.id==="pier"&&!GROW.bossOpen(S)&&!S.conq, rec=g.k!=="cross"&&g.place===p.id;
      return '<button class="node'+(rec?" rec":"")+(done?" done":"")+(lock?" lock":"")+'" data-p="'+p.id+'"><h3>'+p.n+(rec?'<span class="tag">지금</span>':'')+(lock?'<span class="tag lk">닫힘</span>':'')+'</h3><div class="who">'+p.who.map(whoLine).join("")+'</div></button>';
    }).join("")+(S.conq?'<button class="node'+(g.k==="cross"?" rec":"")+'" data-p="fork"><h3>강 건너 · 갈림길'+(g.k==="cross"?'<span class="tag">지금</span>':'')+'</h3></button>':'');
    const html='<div class="scene"><canvas></canvas><div class="ttl"><h1>'+R.n+'</h1><p>난이도 '+R.lvN+'<span class="in"> · '+esc(R.intro)+'</span></p></div>'+
      '<div class="me">'+status(S)+'</div></div>'+
      '<div class="side">'+(GU.length?'<button class="guests'+(GU.some(x=>!x.seen)?' new':'')+'" data-guests><b>'+(GU.some(x=>!x.seen)?'객잔에 손님이 들었다':'손님이 기다린다')+'</b><span>'+GU.map(x=>x.seen?esc(VISIT.V[x.id].n):'낯선 손님').join(' · ')+'</span></button>':'')+'<div class="goal"><div class="k">지금</div><h2>'+esc(g.t)+'</h2><p>'+esc(g.s)+'</p>'+(ACT[g.k]?'<button class="act main" data-go>'+ACT[g.k]+'</button>':'')+'</div>'+
      '<details class="places"><summary>장소 '+(order.length+(S.conq?1:0))+'곳</summary><div class="route">'+nodes+'</div></details>'+
      '<div class="bar"><button data-b="gear"><b>행장</b></button><button data-b="book">방문록</button><button data-b="rec">기록</button><button data-b="set">설정</button></div></div>';
    show("reg",html,el=>{
      const cv=el.querySelector("canvas");
      SC=INK.mrScene(cv,"hub"); const foeId=g.foe||(g.k==="boss"?"ferry":null);
      SC.set({region:2,rank:rk,me:look(),foe:foeId?WORLD.FOES[foeId].look:null}); SC.start();
      const mv=e=>{ SC&&SC.tilt(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5); }; addEventListener("pointermove",mv,{passive:true});
      const rs=()=>SC&&SC.redraw(); addEventListener("resize",rs);
      onLeave(()=>{ SC&&SC.stop(); SC=null; removeEventListener("pointermove",mv); removeEventListener("resize",rs); removeEventListener("resize",respot); });
      spots(el,g); addEventListener("resize",respot);
      el.querySelectorAll(".route [data-p]").forEach(b=>b.onclick=()=>go(b.dataset.p));
      const gb=el.querySelector("[data-go]"); if (gb) gb.onclick=()=>goAct(g);
      if (matchMedia("(min-width:1000px)").matches) el.querySelector("details.places").open=true;
      el.querySelector('[data-b="gear"]').onclick=()=>GEAR.open();
      el.querySelector('[data-b="rec"]').onclick=()=>MISC.records();
      el.querySelector('[data-b="book"]').onclick=()=>BOOK.open();
      const gb2=el.querySelector("[data-guests]"); if (gb2) gb2.onclick=()=>{ const W=guestsOf(st.S); if (W.length===1) guest(W[0].id); else guestList(); };
      if (came) UI.toast("객잔에 손님이 들었다");
      el.querySelector('[data-b="set"]').onclick=()=>MISC.settings();
    });
  }
  /* 장면 위 터치 영역 (공간형 지도 준비).
     원화가 있으면 ART_MANIFEST 의 좌표를, 없으면 코드 그림의 객잔 위치(geo)를 기준으로 놓는다. */
  let lastEl=null, lastG=null, rT=0;
  function respot(){ clearTimeout(rT); rT=setTimeout(()=>{ if (lastEl&&document.body.contains(lastEl)) spots(lastEl,lastG); },200); }
  function spotState(id){
    const S=st.S;
    if (id==="pier") return !GROW.bossOpen(S)?"lock":"";
    if (id==="fork") return S.conq?"":"hide";
    return "";
  }
  const SPOTN={hall:"객잔 마루",back:"객잔 뒷방",bank:"강둑",pier:"선착장",fork:"강 건너 · 갈림길"};
  function spots(el,g){
    lastEl=el; lastG=g;
    const sc=el.querySelector(".scene"); let lay=sc.querySelector(".spots"); if (lay) lay.remove();
    lay=document.createElement("div"); lay.className="spots"; sc.appendChild(lay);
    const put=(id,x0,y0,x1,y1,lx,ly)=>{ const stt=spotState(id); if (stt==="hide") return;
      const b=document.createElement("button"); b.className="spot"+((g.k==="cross"?id==="fork":g.place===id)?" rec":"")+(stt?" "+stt:""); b.dataset.p=id;
      b.style.cssText="left:"+x0+"px;top:"+y0+"px;width:"+(x1-x0)+"px;height:"+(y1-y0)+"px";
      b.innerHTML='<span class="lb" style="left:'+(lx-x0)+'px;top:'+(ly-y0)+'px">'+SPOTN[id]+(stt==="lock"?' <i>닫힘</i>':'')+'</span>';
      b.setAttribute("aria-label",SPOTN[id]); b.onclick=()=>go(id); lay.appendChild(b); };
    const fallback=()=>{
      if (!SC) return; const G=SC.geo(); if (!G.inn||!G.W) return setTimeout(()=>spots(el,g),120);
      const {W,H}=G, i=G.inn, k=i.k, gy=G.ground, wide=W/H>1.25; sc.classList.remove("hasart"); lay.innerHTML="";
      put("back",i.x-46*k,i.y-60*k,i.x+46*k,i.y-22*k,wide?i.x:i.x-84*k,wide?i.y-62*k:i.y-30*k);
      put("hall",i.x-62*k,i.y-22*k,i.x+62*k,i.y+10*k,i.x,i.y+12*k);
      if (wide){ put("bank",W*.03,gy-H*.16,W*.15,gy+H*.02,W*.09,gy-H*.17); put("pier",W*.5,gy-H*.12,W*.63,gy+H*.06,W*.565,gy-H*.13); put("fork",W*.46,H*.28,W*.62,H*.42,W*.54,H*.27); }
      else { put("bank",W*.02,gy-H*.2,W*.2,gy+H*.02,W*.11,gy-H*.21); put("pier",W*.78,gy-H*.16,W*.98,gy+H*.05,W*.88,gy-H*.17); put("fork",W*.72,H*.24,W*.98,H*.38,W*.85,H*.23); }
    };
    // 원화가 있으면 원화 기준
    const present=["master"].concat(["oneArm","blackHat","ferry"].filter(id=>!(id==="ferry"&&!GROW.bossOpen(st.S)&&!st.S.conq)));
    const GU=guestsOf(st.S);
    ART.regionLayers(sc,"naru",present,GU).then(A=>{
      if (!A || !document.body.contains(sc)) return fallback();
      const old=sc.querySelector(".art"); if (old) old.remove();
      sc.insertBefore(A.box,sc.querySelector(".ttl")); sc.classList.add("hasart"); SC&&SC.stop(); lay.innerHTML="";
      for (const id in A.spec.spots){ const sp=A.spec.spots[id], p0=A.map(sp.rect[0],sp.rect[1]), p1=A.map(sp.rect[2],sp.rect[3]), lb=A.map(sp.label[0],sp.label[1]); put(id,p0[0],p0[1],p1[0],p1[1],lb[0],lb[1]); }
      // 손님 자리: 인물 위를 누르면 손님 정보창 (장소보다 위에)
      // 이름표는 한 명에게만 (여럿이면 '외 n'). 터치 영역은 그림 폭에 맞추고 최소 44px
      const shown=GU.slice(0,(A.spec.guests||[]).length), lead=Math.max(0,shown.findIndex(x=>!x.seen));
      shown.forEach((gu,k)=>{ const c=A.spec.guests[k], t=A.map(c.foot[0],c.foot[1]-c.h), f=A.map(c.foot[0],c.foot[1]), fh=f[1]-t[1], fw=Math.max(44,fh*.46), hh=Math.max(44,fh);
        const b=document.createElement("button"); b.className="spot gspot"+(gu.seen?"":" new"); b.dataset.v=gu.id;
        b.style.cssText="left:"+(f[0]-fw/2)+"px;top:"+(f[1]-hh)+"px;width:"+fw+"px;height:"+hh+"px";
        const nm=gu.seen?VISIT.V[gu.id].n:"새 손님";
        b.innerHTML=k===lead?'<span class="lb">'+esc(nm)+(shown.length>1?' 외 '+(shown.length-1):'')+'</span>':'';
        b.setAttribute("aria-label",gu.seen?VISIT.V[gu.id].n:"낯선 손님");
        b.onclick=()=>guest(gu.id); lay.appendChild(b); });
    });
    setTimeout(()=>{ if (!sc.classList.contains("hasart") && !lay.children.length) fallback(); },60);
  }
  function go(id){ if (id==="fork") return CONQ.fork(); sheet(id); }
  /* 장소를 누르면 아래에서 올라오는 짧은 정보창 */
  function sheet(pid){
    const S=st.S, p=WORLD.REGIONS.naru.places.find(x=>x.id===pid);
    const row=w=>{
      if (w==="table") return '<div class="prow"><canvas data-av="me"></canvas><div><b>혼자 풀기</b><small>'+(S.solo.n?'최고 '+S.solo.best+'점':'공식 기록')+'</small></div><button class="act" data-solo>혼자 푼다</button></div>';
      if (w==="master") return '<div class="prow"><canvas data-av="master"></canvas><div><b>객잔의 사부</b><small>'+(S.school?WORLD.SCHOOLS[S.school].n+' '+S.sch[S.school].dan+'단':'문파 선택')+'</small></div><button class="act" data-tr>사부에게</button></div>';
      const f=WORLD.FOES[w], fs=S.foes[w], lock=f.boss&&!GROW.bossOpen(S);
      return '<div class="prow'+(lock?' lock':'')+'"><canvas data-av="'+w+'"></canvas><div><b>'+f.n+'</b><small>'+f.kind+(fs&&fs.wins?' · 격파':fs&&fs.tries?' · '+fs.tries+'번 겨룸':'')+'</small></div>'+(lock?'<small class="why">외팔 검객 · 검은 삿갓 격파, 문파 2단 중 둘 ('+GROW.seals(S).filter(Boolean).length+'/2)</small>':'<button class="act main" data-foe="'+w+'">겨룬다</button>')+'</div>';
    };
    UI.sheet('<h2>'+p.n+'</h2><p class="sm">'+esc(p.desc)+'</p>'+p.who.map(row).join("")+'<button class="lnk" data-detail>장소 자세히</button>',el=>{
      el.querySelectorAll("canvas[data-av]").forEach(cv=>ART.avatar(cv,cv.dataset.av));
      el.querySelectorAll("[data-foe]").forEach(b=>b.onclick=()=>{ UI.sheetOff(); PLACE.prep(b.dataset.foe); });
      const so=el.querySelector("[data-solo]"); if (so) so.onclick=()=>{ UI.sheetOff(); PLACE.solo(); };
      const tr=el.querySelector("[data-tr]"); if (tr) tr.onclick=()=>{ UI.sheetOff(); TRAINUI.open(); };
      el.querySelector("[data-detail]").onclick=()=>{ UI.sheetOff(); PLACE.open(pid); };
    });
  }
  /* 손님 정보창: 처음엔 상황 묘사만, 다가가면 이름·방식·조건 */
  function guest(id){
    const S=st.S, w=guestsOf(S).find(x=>x.id===id), v=VISIT.V[id], met=!!(w&&w.seen);
    if (!w) return;
    UI.sheet('<div class="gsheet"><canvas data-av="'+id+'"></canvas><div><h2>'+(met?esc(v.n):'낯선 손님')+'</h2><p class="arr">'+esc(v.arrive)+'</p>'+
      (met?'<p class="sm">'+v.kind+' · '+esc(v.win)+'</p>':'')+'</div></div>'+
      '<div class="gbtn"><button class="act main" data-meet>'+(met?'겨룬다':'다가간다')+'</button><button class="act" data-later>나중에 다시 만난다</button></div>'+
      '<p class="sm gnote">나중에 고르면 이 손님은 다음 차례에 새 판을 들고 다시 온다.</p>',el=>{
      ART.avatar(el.querySelector("canvas[data-av]"),id);
      el.querySelector("[data-meet]").onclick=()=>{ UI.sheetOff(); st.set(VISIT.meet(st.S,id)); PLACE.visit(id); };
      el.querySelector("[data-later]").onclick=()=>{ UI.sheetOff(); st.set(VISIT.later(st.S,id)); UI.toast((met?v.n:"손님")+jo2(met?v.n:"손님")+" 다음에 다시 온다고 했다"); render(); };
    });
  }
  const jo2=w=>{ const c=w.charCodeAt(w.length-1)-0xAC00; return c>=0&&c<11172&&c%28?"은":"는"; };
  function guestList(){
    const W=guestsOf(st.S);
    UI.sheet('<h2>기다리는 손님</h2>'+W.map(w=>'<div class="prow"><canvas data-av="'+w.id+'"></canvas><div><b>'+(w.seen?esc(VISIT.V[w.id].n):'낯선 손님')+'</b><small>'+(w.seen?VISIT.V[w.id].kind:'아직 말을 걸지 않았다')+'</small></div><button class="act" data-g="'+w.id+'">'+(w.seen?'만난다':'다가간다')+'</button></div>').join(''),el=>{
      el.querySelectorAll("canvas[data-av]").forEach(cv=>ART.avatar(cv,cv.dataset.av));
      el.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>{ UI.sheetOff(); guest(b.dataset.g); });
    });
  }
  return {render,sheet,goAct,guest,guestList,arrivals};
})();
