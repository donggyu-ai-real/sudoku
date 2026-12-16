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
  function render(){
    const S=st.S, R=WORLD.REGIONS.naru, g=GROW.goal(S), rk=GROW.rankOf(S.ng);
    const school=S.school?WORLD.SCHOOLS[S.school].n+" "+S.sch[S.school].dan+"단":"";
    const order=["bank","hall","back","pier"].map(id=>R.places.find(p=>p.id===id));
    const nodes=order.map(p=>{
      const foes=p.who.filter(w=>WORLD.FOES[w]), done=foes.length&&foes.every(w=>GROW.beaten(S,w));
      const lock=p.id==="pier"&&!GROW.bossOpen(S)&&!S.conq;
      return '<button class="node'+(g.k!=="cross"&&g.place===p.id?" rec":"")+(done?" done":"")+(lock?" lock":"")+'" data-p="'+p.id+'"><h3>'+p.n+(g.k!=="cross"&&g.place===p.id?'<span class="tag">지금 갈 곳</span>':'')+'</h3><p>'+esc(p.desc)+'</p><div class="who">'+p.who.map(whoLine).join("")+'</div>'+(lock?'<p class="faint">나루의 주인은 객잔에서 이름이 난 사람만 상대한다. 외팔 검객 격파 · 검은 삿갓 격파 · 어느 문파든 2단 중 둘을 채우면 문이 열리고, 한 번 열리면 닫히지 않는다. (지금 '+GROW.seals(S).filter(Boolean).length+'/2)</p>':'')+'</button>';
    }).join("");
    const fork=S.conq
      ? '<button class="node rec" data-p="fork"><h3>갈림길'+(S.next?'':'<span class="tag">지금 갈 곳</span>')+'</h3><p>'+(S.next?"지난번엔 "+WORLD.REGIONS[S.next].n+"으로 갔다. 다른 길도 열려 있다.":"강 건너편. 대나무 숲과 산길로 길이 나뉜다.")+'</p></button>'
      : '<div class="node lock"><h3>강 건너 · 갈림길</h3><p>나루의 주인에게 인정받으면 배가 뜬다. 대나무 숲(새 초식)과 산길(새 상대) 중 하나를 고른다.</p></div>';
    const html='<div class="scene"><canvas></canvas><div class="ttl"><h1>'+R.n+'</h1><p>난이도 '+R.lvN+'<span class="in"> · '+esc(R.intro)+'</span></p></div>'+
      '<div class="me"><b>'+WORLD.RANKS[rk].n+'</b>'+SKYFX.badge(S)+'내공 '+WORLD.ngTxt(S.ng)+(school?' · '+school:'')+'</div></div>'+
      '<div class="side"><div class="goal"><div class="k">지금</div><h2>'+esc(g.t)+'</h2><p>'+esc(g.s)+'</p>'+(g.place?'<button class="act main" data-go="'+g.place+'">'+(g.k==="cross"?"선착장으로":"이곳으로 이동")+'</button>':'')+'</div>'+
      '<div class="route">'+nodes+fork+'</div>'+
      '<div class="bar"><button data-b="gear"><b>행장</b></button><button data-b="rec">기록</button><button data-b="set">설정</button></div></div>';
    show("reg",html,el=>{
      const cv=el.querySelector("canvas");
      SC=INK.mrScene(cv,"hub"); const foeId=g.foe||(g.k==="boss"?"ferry":null);
      SC.set({region:2,rank:rk,me:look(),foe:foeId?WORLD.FOES[foeId].look:null}); SC.start();
      const mv=e=>{ SC&&SC.tilt(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5); }; addEventListener("pointermove",mv,{passive:true});
      const rs=()=>SC&&SC.redraw(); addEventListener("resize",rs);
      onLeave(()=>{ SC&&SC.stop(); SC=null; removeEventListener("pointermove",mv); removeEventListener("resize",rs); removeEventListener("resize",respot); });
      spots(el,g); addEventListener("resize",respot);
      el.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>go(b.dataset.p));
      const gb=el.querySelector("[data-go]"); if (gb) gb.onclick=()=>go(g.k==="cross"?"fork":gb.dataset.go);
      el.querySelector('[data-b="gear"]').onclick=()=>GEAR.open();
      el.querySelector('[data-b="rec"]').onclick=()=>MISC.records();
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
    ART.regionLayers(sc,"naru",present).then(A=>{
      if (!A || !document.body.contains(sc)) return fallback();
      const old=sc.querySelector(".art"); if (old) old.remove();
      sc.insertBefore(A.box,sc.querySelector(".ttl")); sc.classList.add("hasart"); SC&&SC.stop(); lay.innerHTML="";
      for (const id in A.spec.spots){ const sp=A.spec.spots[id], p0=A.map(sp.rect[0],sp.rect[1]), p1=A.map(sp.rect[2],sp.rect[3]), lb=A.map(sp.label[0],sp.label[1]); put(id,p0[0],p0[1],p1[0],p1[1],lb[0],lb[1]); }
    });
    setTimeout(()=>{ if (!sc.classList.contains("hasart") && !lay.children.length) fallback(); },60);
  }
  function go(id){ if (id==="fork") return CONQ.fork(); PLACE.open(id); }
  return {render};
})();
