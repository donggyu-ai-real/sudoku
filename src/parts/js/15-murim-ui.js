  /* ---- 공통 ---- */
  const SEAL=(t,cls)=>'<span class="mseal '+(cls||"")+'"><svg viewBox="0 0 46 46" aria-hidden="true"><rect x="9" y="9" width="28" height="28" transform="rotate(45 23 23)" fill="#5e2b25" stroke="#8d3931"/><rect x="12.5" y="12.5" width="21" height="21" transform="rotate(45 23 23)" fill="none" stroke="#d1847155"/></svg><b>'+t+'</b></span>';
  const SEALI=(lv,sz)=>{ sz=sz||22; const fill=lv>=2?"#6b2c25":lv===1?"#3a3a3f":"none", st=lv>=2?"#a9473c":lv===1?"#77736b":"#3a3b42";
    return '<svg class="sealic" width="'+sz+'" height="'+sz+'" viewBox="0 0 22 22" aria-label="'+SEALN[lv]+'"><rect x="5" y="5" width="12" height="12" transform="rotate(45 11 11)" fill="'+fill+'" stroke="'+st+'" stroke-dasharray="'+(lv?"":"2 2")+'"/>'+(lv>=3?'<rect x="2.2" y="2.2" width="17.6" height="17.6" transform="rotate(45 11 11)" fill="none" stroke="#a9473c"/>':'')+'</svg>'; };
  const ICON={
    fire:'<svg viewBox="0 0 14 14"><path d="M7 1 C9 4 11 5 11 8.5 A4 4 0 0 1 3 8.5 C3 6 5 5 5 3 C6 4 6.5 5 7 5Z" fill="#d18471"/></svg>',
    gear:'<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="10" cy="10" r="2.6"/><path d="M10 2.5v2.2M10 15.3v2.2M2.5 10h2.2M15.3 10h2.2M4.7 4.7l1.6 1.6M13.7 13.7l1.6 1.6M4.7 15.3l1.6-1.6M13.7 6.3l1.6-1.6"/></svg>',
    hat:'<svg viewBox="0 0 24 24"><path d="M2 15 Q12 4 22 15 Q12 17 2 15Z"/></svg>',
    robe:'<svg viewBox="0 0 24 24"><path d="M8 3 L16 3 L19 21 L5 21Z M8 3 L12 9 L16 3"/></svg>',
    sword:'<svg viewBox="0 0 24 24"><path d="M5 19 L19 5 M4 15 L9 20"/></svg>',
    belt:'<svg viewBox="0 0 24 24"><path d="M3 11 H21 V14 H3Z M14 14 L15 21"/></svg>'
  };
  function mrBrush(){
    const r=rng(77); let top="",bot=""; const N=36;
    for(let i=0;i<=N;i++){const x=8+i*284/N,e=Math.sin(i/N*Math.PI);top+=(i?"L":"M")+x.toFixed(1)+" "+(22-e*7+(i<2||i>N-2?r()*6:r()*1.6)).toFixed(1)+" "}
    for(let i=N;i>=0;i--){const x=8+i*284/N,e=Math.sin(i/N*Math.PI);bot+="L"+(x+(r()-.5)*2).toFixed(1)+" "+(62+e*6+(i<3||i>N-3?r()*7:r()*1.4)).toFixed(1)+" "}
    let st=""; for(let k=0;k<4;k++){ const y=30+k*8+r()*3; st+='<path d="M'+(20+r()*30).toFixed(0)+' '+y.toFixed(1)+' Q150 '+(y+(r()-.5)*4).toFixed(1)+' '+(250+r()*35).toFixed(0)+' '+(y+(r()-.5)*3).toFixed(1)+'" stroke="#2a110f" stroke-width="'+(.5+r()*.8).toFixed(1)+'" opacity=".35" fill="none"/>'; }
    return '<svg viewBox="0 0 300 84" aria-hidden="true"><defs><linearGradient id="mrbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a332b"/><stop offset=".6" stop-color="#622820"/><stop offset="1" stop-color="#4a1e1a"/></linearGradient></defs><path d="'+top+bot+'Z" fill="url(#mrbg)"/>'+st+'</svg>';
  }
  const inProgress=()=>P.puz && !P.over && P.val && P.val.some((x,i)=>x&&!P.puz[i]) && !P.casual;
  function sheet(id,html){ const o=$(id); o.innerHTML='<div class="mrsheet">'+html+'</div>'; o.hidden=false; }
  function sheetClose(id){ $(id).hidden=true; }

  /* ---- 홈 ---- */
  function foeRecord(f){
    const st=MR.f[f.id]||{}; if (!st.n) return "";
    const h=st.hist||[], need=f.c.g==="S"?95:85;
    if (!st.s){ const best=st.best||0; return st.n+"전 "+st.n+"패 · 최고 "+best+"점"+(best<need?" · <b>"+(need-best)+"점 부족</b>":""); }
    return (st.winAt?st.winAt+"번째 도전에 격파":"격파")+" · 최고 "+(st.best||0)+"점";
  }
  // 홈 글자가 인물을 덮지 않게, 상대 이름 위쪽을 땅 높이로 넘겨요
  function hubFloor(){ const v=$("vHome"), cv=v.querySelector(".mrsc"), n=v.querySelector(".mfoe .n"); if (!cv||!n||!HUB) return;
    if (document.documentElement.classList.contains("pc")){ HUB.set({floor:0}); return; }
    HUB.set({floor:n.getBoundingClientRect().top-cv.getBoundingClientRect().top}); }
  addEventListener("resize",()=>{ if (isMR()) requestAnimationFrame(hubFloor); });
  function mrHome(){
    const v=$("vHome");
    if (!v.querySelector(".mrhub")){ v.innerHTML='<div class="mrhub"><canvas class="mrsc"></canvas><div class="mrvig"></div><div class="mrhud"></div></div>'; HUB=mrScene(v.querySelector(".mrsc"),"hub"); }
    const ip=inProgress(), f = ip && MRX.foe ? MRX.foe : mrCurFoe(), st=MR.f[f.id]||{}, sl=st.s||0;
    HUB.set({region:f.l,rank:MR.rank,me:lookOfMe(),foe:f.lk}); HUB.start(); requestAnimationFrame(hubFloor);
    mrShieldRefill(); const streak=mrStreak();
    const it=ITEMS[f.it];
    const seals=regFoes(f.l).map(x=>'<i class="'+(x===f?"cur ":"")+(seal(x.id)?"won":"")+'" title="'+x.n+'"></i>').join("");
    const reward = !sl ? '<p class="rw"><span>격파 보상</span><b>'+it.n+'</b></p>'
      : '<p class="rw">'+SEALI(sl,18)+'<span>'+SEALN[sl]+(sl<3?' · 다음 인장: '+(sl===1?"S등급":"S등급 · 실수·도움 없이"):'')+'</span></p>';
    const rcd=foeRecord(f);
    v.querySelector(".mrhud").innerHTML=
      '<div class="mtop"><button class="me" data-m="hero">'+SEAL(MR_RANKS[MR.rank].n)+'<b class="sf">'+bxEsc(MR.name||"이름 없는 검객")+'</b></button>'+
        '<div class="mtr"><button class="pill" data-m="days">'+ICON.fire+(streak?'<b>'+streak+'</b>':'<small>첫날</small>')+'</button><button class="gear" data-m="set" aria-label="설정">'+ICON.gear+'</button></div></div>'+
      '<div class="mreg"><span>'+MR_REG[f.l].n+'</span><span class="rs">'+seals+'</span></div>'+
      '<div class="mpanel"><div class="mfoe"><p class="n sf">'+f.n+'</p><p class="c"><span class="ab">'+f.ab+'</span>'+condText(f)+'</p>'+(sl?vsSelf(f)+(regDone(f.l)?mstLine(f.l):''):f.d&&!(MR.f[f.id]||{}).n?'<p class="fd">'+f.d+'</p>':'')+(rcd?'<button class="rcd" data-m="foerev">'+rcd+'<span class="more">전적 보기 〉</span></button>':'')+reward+'</div>'+
      '<div class="mainb"><button class="brush" data-m="go">'+mrBrush()+'<span class="t"><b>'+(ip?"이어하기":"비무 시작")+'</b>'+(ip?'<small>'+fmt(P.sec)+'</small>':'')+'</span></button></div>'+
      '<div class="msub"><button data-m="map">상대 변경</button><i></i><button data-m="free">자유 연습</button></div></div>';
  }
  function mrStart(f,quick){
    MRX.foe=f; MRX.free=false; MR.sel=f.id; mrSave();
    if (quick==null) quick=(MR.f[f.id]||{}).n>0;
    MRX.pre=()=>genFoe(f);
    mrVersus(f,quick,()=>{ tab("Play"); newGame(f.l); });
  }
  function genFoe(f){
    if (!f.need) return genLevel(f.l);
    let best=null;
    for (let i=0;i<8;i++){ const r=genLevel(f.l); const d=SV.rateDetail(r.puz.slice()); if (f.need(d.cnt)) return r; best=best||r; }
    return best;
  }
  $("vHome").addEventListener("click",e=>{
    if (!isMR()) return;
    const b=e.target.closest("[data-m]"); if(!b) return;
    const k=b.dataset.m;
    if (k==="go"){ if (inProgress()) tab("Play"); else mrStart(mrCurFoe()); }
    if (k==="hero") tab("Hero");
    if (k==="map") mrMap();
    if (k==="free") mrFree();
    if (k==="set") mrSettings();
    if (k==="days") mrDays();
    if (k==="foerev") foeReview(mrCurFoe());
  });
  // 비무 복기: 이 상대와의 기록과 아직 못 꺾은 이유
  function foeReview(f){
    const st=MR.f[f.id]||{}, gs=MR.games.filter(x=>x.foe===f.id), need=f.c.g==="S"?95:85;
    const hist=(st.hist||gs.slice(0,8).map(x=>x.s).reverse()).slice(-8);
    const reps=ST.get("reps",[]).concat(Object.values(ST.get("keep",{})));
    const full=x=>{ if (x.ac!=null) return x; const R=x.rid&&reps.find(r=>r&&String(r.rid)===String(x.rid)); return R&&R.ac!=null?Object.assign({},x,{ac:R.ac,ind:R.ind}):Object.assign({},x,{ac:x.clean?30:null,ind:x.solo?30:null}); };
    const lost=gs.map(full).map(x=>Object.assign(x,{lc:lossCause(f,x)})).filter(x=>x.lc);
    const why={help:0,time:0,wrong:0,mix:0,unknown:0}; lost.forEach(x=>why[x.lc]++);
    const W=[["도움 사용",why.help],["시간 부족",why.time],["제출 오답·정확 감점",why.wrong],["여러 감점이 겹침",why.mix],["예전 판 (점수 구성 기록 없음)",why.unknown]].filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
    const r3=gs.slice(0,3), obs=[];
    { const r3l=r3.map(full).filter(x=>lossCause(f,x)); const nh=r3l.filter(x=>x.ind!=null&&x.ind<30&&lossCause(f,Object.assign({},x,{s:x.s+(30-x.ind),ind:30,solo:true}))===null).length, nt=r3l.filter(x=>x.tm!=null&&x.tm<40&&lossCause(f,Object.assign({},x,{s:x.s+(40-x.tm),tm:40}))===null).length;
      if (nh) obs.push("최근 "+r3.length+"판 중 "+nh+"판은 도움 기능을 쓰지 않았다면 격파할 수 있었어요.");
      if (nt) obs.push("최근 "+r3.length+"판 중 "+nt+"판은 시간 점수가 만점이었다면 격파할 수 있었어요."); }
    if (r3.length===3){ if (r3.every(x=>x.tm===40)) obs.push("최근 3판은 시간 점수가 모두 만점이에요."); if (r3.every(x=>x.clean)) obs.push("최근 3판은 제출 오답이 없었어요."); if (r3.every(x=>x.solo)) obs.push("최근 3판은 도움 없이 풀었어요."); }
    const rids=new Set(gs.map(x=>String(x.rid))), miss=MR.miss.filter(m=>rids.has(String(m.rid))).slice(0,5);
    sheet("mrSheet",'<div class="mrsh-h"><b class="sf">'+f.n+'</b><button data-x>닫기</button></div><div class="frev">'+
      '<p class="fc">'+condText(f)+'</p><p class="fr">'+(st.n?(st.s?(st.winAt?st.winAt+"번째 도전에 격파":"격파"):st.n+"전 "+st.n+"패")+' · 최고 '+(st.best||0)+'점':'아직 도전 기록이 없어요.')+'</p>'+
      (hist.length>1?'<p class="lbl">최근 점수</p><p class="trend2">'+hist.map((x,i)=>'<b'+(x>=need?' class="ok"':'')+'>'+x+'</b>').join('<i>→</i>')+'</p>':'')+
      (W.length&&!st.s?'<p class="lbl">격파를 가로막은 원인 · '+lost.length+'판</p>'+W.map(x=>'<p class="row"><span>'+x[0]+'</span><b>'+x[1]+'회</b></p>').join(""):'')+
      (obs.length?'<p class="obs">'+obs.join(" ")+'</p>':'')+
      '<div class="tb">'+(miss.length?'<button class="btn" data-fr="miss">놓친 수 복습 '+miss.length+'</button>':'')+'<button class="btn ink" data-fr="go">'+(st.n?"다시 비무":"비무 시작")+'</button></div></div>');
    MRX.fr={f,miss};
  }
  $("mrSheet").addEventListener("click",e=>{ const b=e.target.closest("[data-fr]"); if (!b) return; const o=MRX.fr; sheetClose("mrSheet");
    if (b.dataset.fr==="go") mrStart(o.f); else { o.miss.from="Home"; mrQuizMiss(o.miss); } });

  /* ---- 상대 고르기 ---- */
  function mrMap(){
    const cur=mrCurFoe();
    let h='<div class="mrsh-h"><b class="sf">상대 고르기</b><button data-x>닫기</button></div>';
    for (let l=1;l<=5;l++){
      const op=regOpen(l), done=regDone(l), ms=masteryOf(l);
      if (!op){
        if (l===1||regOpen(l-1)) h+='<div class="mrgn next"><canvas class="rth" data-bg="'+MR_REG[l].bg+'" data-st="lock"></canvas><p class="rh"><b class="sf">'+MR_REG[l].n+'</b><span>'+LVN[l]+'</span><em>'+regFoes(l-1)[2].n+'을(를) 꺾으면 열려요</em></p></div>'.replace("을(를)",josa(regFoes(l-1)[2].n,"을","를").slice(-1));
        else h+='<div class="mrgn far"><canvas class="rth" data-bg="'+MR_REG[l].bg+'" data-st="lock"></canvas><p class="rh"><b class="sf">'+MR_REG[l].n+'</b><span>'+LVN[l]+'</span></p></div>';
        continue;
      }
      const openRow=!done || l===cur.l;
      h+='<div class="mrgn'+(openRow?"":" done")+'"><canvas class="rth" data-bg="'+MR_REG[l].bg+'" data-st="'+(done?(isMastered(l)?"mastered":"done"):"open")+'"></canvas><p class="rh"><b class="sf">'+MR_REG[l].n+'</b><span>'+LVN[l]+'</span><em>'+(done?masteryTxt(l):regBeaten(l)+" / 3 격파")+'</em>'+(openRow?'':'<span class="ss">'+regFoes(l).map(x=>SEALI(seal(x.id),16)).join("")+'</span>')+'</p>';
      if (openRow || l===cur.l) regFoes(l).forEach(f=>{ const fo=foeOpen(f), s=seal(f.id);
        h+='<button class="mfo'+(f===cur?" on":"")+(fo?"":" wait")+'" data-f="'+f.id+'"'+(fo?"":" disabled")+'>'+SEALI(s)+'<span><b>'+f.n+'</b><small>'+f.ab+' · '+condText(f,1)+(fo&&foeRecord(f)?' · '+foeRecord(f).replace(/<span.*$/,''):'')+'</small></span><em>'+(s?SEALN[s]:fo?"보상 · "+ITEMS[f.it].n:"차례 대기")+'</em></button>'; });
      else h+='<button class="mrgn-open" data-open="'+l+'">상대 보기</button>';
      h+='</div>';
    }
    sheet("mrSheet",h);
    requestAnimationFrame(()=>$("mrSheet").querySelectorAll("canvas.rth").forEach(c=>regionThumb(c,c.dataset.bg,c.dataset.st)));
  }
  // 재대결: 과거의 나와 비교
  function vsSelf(f,skip){ const gs=MR.games.filter(x=>x.foe===f.id).slice(skip||0,(skip||0)+10); if (!gs.length) return "";
    const avg=Math.round(gs.reduce((a,x)=>a+x.s,0)/gs.length), best=Math.max(...gs.map(x=>x.s)), cl=gs.filter(x=>x.clean).length;
    return '<div class="vself"><p><span>지난 '+gs.length+'판 평균</span><b>'+avg+'점</b></p><p><span>최고</span><b>'+best+'점</b></p><p><span>제출 오답 없이</span><b>'+cl+' / '+gs.length+'</b></p></div>'; }
  function mstLine(l){ const m=masteryOf(l), ok=isMastered(l);
    return '<p class="mst">'+LVN[l]+' 숙달 '+(ok?'완료':'도전')+' · 최근 '+(m.n<10?m.n:10)+'판 중 S <b>'+m.s+'</b>회 / 7회</p>'; }
  function masteryTxt(l){ const m=masteryOf(l); return m.n<10 ? "최근 "+m.n+"판 중 S "+m.s+"회 · 숙달 조건 최근 10판 중 S 7회" : "최근 10판 중 S "+m.s+"회"+(m.s>=7?" · 숙달":" · 숙달까지 "+(7-m.s)+"회"); }
  function mrFree(){
    let h='<div class="mrsh-h"><b class="sf">자유 연습</b><button data-x>닫기</button></div><p class="mrnote">기록·내공·상대에 반영되지 않아요. 도움 기능(틀린 숫자 표시, 후보 채우기 등)을 마음껏 쓸 수 있어요.</p><div class="mlvl">'+
      [1,2,3,4,5].map(l=>'<button data-free="'+l+'">'+LVN[l]+'</button>').join("")+'</div>';
    sheet("mrSheet",h);
  }
  function mrDays(){
    mrShieldRefill();
    let cells=""; for (let i=13;i>=0;i--){ const d=dayAdd(todayStr(),-i), v=MR.days[d]; cells+='<i class="'+(v===2?"sh":v?"on":"")+(i===0?" td":"")+'" title="'+d+'"></i>'; }
    sheet("mrSheet",'<div class="mrsh-h"><b class="sf">수련 일지</b><button data-x>닫기</button></div><p class="dstrk"><b class="sf">'+mrStreak()+'</b>일 연속</p><div class="dgrid">'+cells+'</div>'+
      '<p class="mrnote">실전을 한 판 끝내면 그날이 채워져요. 보호권은 매주 1장 생기고, 하루를 비웠을 때 자동으로 연속 기록을 지켜 줘요. 남은 보호권 <b>'+MR.shield+'</b>장.</p>');
  }
  function mrSettings(){
    const T=(k,n,d)=>'<label class="switch"><span>'+n+(d?'<small>'+d+'</small>':'')+'</span><input type="checkbox" data-o="'+k+'"'+(opts[k]?" checked":"")+'></label>';
    sheet("mrSheet",'<div class="mrsh-h"><b class="sf">설정</b><button data-x>닫기</button></div>'+syCard()+
      '<div class="mset">'+
      T("office","회사 모드","스프레드시트처럼 보이고 무협 연출이 모두 꺼져요. ` 키로 업무 화면 전환")+
      T("hideTime","시계 숨기기","실전에서 시간 압박을 느끼지 않게. 점수 계산은 같아요")+
      T("fxlite","연출 줄이기","대치 장면을 건너뛰고 효과를 최소로")+
      T("sound","효과음·진동")+
      T("one","마지막 한 칸 보기","8칸이 찬 줄의 남은 숫자를 연하게. 감점 없음")+
      T("coach","막혔을 때 코치 귀띔","오래 멈추면 한마디. 한 번에 −2점")+
      T("dfirst","숫자 먼저 입력","숫자를 고른 뒤 칸을 누르면 바로 들어가요")+
      '</div>');
  }
  $("mrSheet").addEventListener("click",e=>{
    if (e.target===$("mrSheet") || e.target.closest("[data-x]")) return sheetClose("mrSheet");
    const f=e.target.closest("[data-f]"); if (f){ MR.sel=f.dataset.f; mrSave(); sheetClose("mrSheet"); mrHome(); return; }
    const op=e.target.closest("[data-open]"); if (op){ const l=+op.dataset.open, f2=regFoes(l).find(x=>foeOpen(x)&&!seal(x.id))||regFoes(l)[0]; MR.sel=f2.id; mrSave(); mrMap(); return; }
    const fr=e.target.closest("[data-free]"); if (fr){ sheetClose("mrSheet"); MRX.free=true; MRX.foe=null; tab("Play"); newGame(+fr.dataset.free); return; }
    const h=e.target.closest("[data-h]"); if (h && h.dataset.h.indexOf("sy")===0) return syClick(h.dataset.h);
  });
  $("mrSheet").addEventListener("change",e=>{
    const i=e.target.closest("[data-o]"); if(!i) return; const k=i.dataset.o; opts[k]=i.checked; ST.set("opts",opts);
    const map={office:"oOffice",sound:"oSound",one:"oOne",coach:"oCoach",dfirst:"oFirst"}; if (map[k]&&$(map[k])) $(map[k]).checked=i.checked;
    if (k==="office"){ sheetClose("mrSheet"); applyOffice(); tab("Home"); }
    if (k==="hideTime") applySkin();
    try{ draw(); }catch(x){}
  });
  $("mrSheet").addEventListener("keydown",e=>{ if (e.target.id==="syEmail"||e.target.id==="syPw"){ e.stopPropagation(); if(e.key==="Enter") syClick("syin"); } });

  /* ---- 검객 ---- */
  let HTAB="me";
  function mrHero(){
    const v=$("vHero");
    if (!v.querySelector(".htabs")){
      v.innerHTML='<div class="htabs"><button data-ht="me">검객</button><button data-ht="tech">초식</button><button data-ht="road">여정</button></div><div class="hbody"></div>';
      v.addEventListener("click",heroClick);
    }
    v.querySelectorAll("[data-ht]").forEach(b=>b.classList.toggle("on",b.dataset.ht===HTAB));
    const b=v.querySelector(".hbody");
    if (HERO && HTAB!=="me"){ HERO.stop(); }
    if (HTAB==="me"){
      if (!b.querySelector(".mstage")){ b.innerHTML='<div class="mstage"><canvas class="mrsc"></canvas><div class="mshd"></div></div><div class="hme"></div>'; HERO=mrScene(b.querySelector(".mrsc"),"hero"); }
      HERO.set({rank:MR.rank,me:lookOfMe()}); HERO.start();
      const tit=[1,2,3,4,5].filter(l=>(MR.chron||[]).some(e=>e.id==="mst-"+l)).map(l=>'<span class="tt">'+LVN[l]+' 숙달</span>').join("");
      b.querySelector(".mshd").innerHTML='<div class="rk">'+SEAL(MR_RANKS[MR.rank].n,"mid")+'<button class="nm sf" data-hm="name">'+bxEsc(MR.name||"이름 없는 검객")+'</button><p>내공 '+mrNg(MR.ng)+' · '+MR.n+'판</p>'+(tit?'<p class="tts">'+tit+'</p>':'')+'</div>';
      const nd=rankNeed();
      const slots=SLOTS.map(([s,n])=>{ const it=ITEMS[MR.eq[s]]; const own=MR.inv.filter(x=>ITEMS[x].s===s).length;
        return '<button class="slot" data-slot="'+s+'"><span class="si">'+ICON[s]+'</span><span><small>'+n+'</small><b>'+it.n+'</b></span><em>'+own+'</em></button>'; }).join("");
      b.querySelector(".hme").innerHTML='<div class="slots">'+slots+'</div>'+
        '<p class="lbl">경지</p><div class="ladder">'+MR_RANKS.map((r,i)=>'<button data-rp="'+i+'" class="'+(i===MR.rank?"on":i<MR.rank?"done":i===MR.rank+1?"nx":"")+'"><i></i>'+r.n+'</button>').join("")+'<u style="width:'+(MR.rank/6*100)+'%"></u></div>'+
        (nd?'<div class="mframe req"><h4>'+MR_RANKS[MR.rank+1].n+'에 오르려면</h4>'+nd.map(c=>'<p><span>'+c.t+'</span><span class="v '+(c.ok?"ok":"no")+'">'+c.v+'</span></p>').join("")+'</div>':'<div class="mframe req"><h4>가장 높은 경지</h4></div>');
    } else if (HTAB==="tech"){
      b.innerHTML='<p class="hint2">기법을 배우고 시험을 통과하면 숙련이 올라요. 실전 결과만으로는 오르지 않아요.</p>'+TECH.map(T=>{ const L=techLv(T.k);
        return '<div class="mframe tch"><div class="th">'+techMark(L,34)+'<p><b class="sf">'+T.n+'</b><span>'+T.r+'</span></p><em>'+TLV[L]+'</em></div><span class="pips">'+[1,2,3,4].map(i=>'<i class="'+(i<=L?"f":"")+'"></i>').join("")+'</span>'+
          '<p class="tn">'+techNext(T.k)+'</p>'+techRealTxt(T.k)+'<div class="tb"><button class="btn" data-les="'+T.les+'">배우기</button><button class="btn'+(L>=1&&L<3?" ink":"")+'" data-test="'+T.k+'"'+(L>=1?"":" disabled")+'>시험</button></div></div>'; }).join("");
    } else {
      const ch=(MR.chron||[]).slice().reverse();
      const dd=e=>{ const p=e.d.split("-"); return (+p[1])+"월 "+(+p[2])+"일"; };
      const card=e=>'<div class="ccard'+(e.fs?" cfs":"")+'"'+(e.fs?' data-cfs="'+e.fs+'"':'')+'><canvas class="cbg" data-bg="'+MR_REG[e.l||1].bg+'"></canvas>'+(e.lk?'<canvas class="cfg" data-ci="'+e.id+'"></canvas>':'')+
        '<div class="ct"><p class="cd">'+dd(e)+'</p><p class="cn sf">'+e.t+'</p>'+(e.sub?'<p class="cs">'+e.sub+'</p>':'')+(e.it?'<p class="ci">얻은 장비 · '+e.it+'</p>':'')+(e.fs?'<p class="cm">다시 보기</p>':'')+'</div></div>';
      const row=e=>'<button class="ce'+(e.fs?" fs":"")+'"'+(e.fs?' data-cfs="'+e.fs+'"':' disabled')+'><span class="cd">'+dd(e)+'</span><b>'+e.t+'</b>'+(e.fs?'<em>다시 보기</em>':'')+'</button>';
      let h='<p class="lbl">연대기</p>', run=[];
      const flush=()=>{ if (run.length){ h+='<div class="mframe chron">'+run.join("")+'</div>'; run=[]; } };
      ch.forEach(e=>{ if (e.big&&e.lk){ flush(); h+=card(e); } else run.push(row(e)); }); flush();
      if (!ch.length) h+='<div class="mframe chron"><p class="muted" style="padding:10px 0">첫 비무를 이기면 여기에 기록돼요.</p></div>';
      h+='<p class="lbl">지역</p>';
      MRX.chronDraw=ch;
      for (let l=1;l<=5;l++){ const op=regOpen(l), ms=masteryOf(l);
        if (!op){ h+='<div class="mframe road lock"><p class="rh"><b class="sf">'+MR_REG[l].n+'</b><span>'+LVN[l]+'</span><em>'+(regOpen(l-1)?regFoes(l-1)[2].n+" 격파 후":"아직 닫힘")+'</em></p></div>'; continue; }
        h+='<div class="mframe road"><p class="rh"><b class="sf">'+MR_REG[l].n+'</b><span>'+LVN[l]+'</span><em>'+(regDone(l)?"정복":regBeaten(l)+" / 3")+'</em></p>';
        regFoes(l).forEach(f=>{ const s=seal(f.id), st=MR.f[f.id]||{}, fo=foeOpen(f);
          h+='<p class="rf">'+SEALI(s,20)+'<span class="'+(fo?"":"dim")+'">'+f.n+'</span><small>'+(s?SEALN[s]+(st.at?' · '+st.at.slice(5).replace("-","/"):''):fo?condText(f,1):'')+'</small><em>'+(st.best?st.best+"점":"")+'</em></p>'; });
        if (regDone(l)) h+='<p class="rm">숙달 · 최근 '+LVN[l]+' 10판 중 S <b>'+ms.s+'</b> / '+ms.n+(ms.s>=7?' · 달성':' · 목표 7')+'</p>';
        h+='</div>';
      }
      b.innerHTML=h;
      requestAnimationFrame(()=>{ b.querySelectorAll(".ccard").forEach(c=>{ const bg=c.querySelector(".cbg"); regionThumb(bg,bg.dataset.bg,"open"); const fg=c.querySelector(".cfg"); if (fg){ const e=MR.chron.find(x=>x.id===fg.dataset.ci); if (e) portrait(fg,e.lk,{full:1,clear:1,rim:"#a9a294"}); } }); });
    }
  }
  function heroClick(e){
    const t=e.target.closest("[data-ht]"); if (t){ HTAB=t.dataset.ht; mrHero(); return; }
    const sl=e.target.closest("[data-slot]"); if (sl){ const s=sl.dataset.slot;
      sheet("mrSheet",'<div class="mrsh-h"><b class="sf">'+SLOTS.find(x=>x[0]===s)[1]+'</b><button data-x>닫기</button></div><div class="items">'+
        Object.keys(ITEMS).filter(k=>ITEMS[k].s===s).map(k=>{ const own=MR.inv.indexOf(k)>=0, on=MR.eq[s]===k, src=FOES.find(f=>f.it===k);
          return '<button class="itm'+(on?" on":"")+'" data-eq="'+k+'"'+(own?"":" disabled")+'><b>'+(own?ITEMS[k].n:"???")+'</b><small>'+(on?"착용 중":own?"착용하기":src?src.n+" 격파 보상":"")+'</small></button>'; }).join("")+'</div>'); return; }
    const nm=e.target.closest("[data-hm=name]"); if (nm){ const inp=document.createElement("input"); inp.className="nmin"; inp.value=MR.name||""; inp.placeholder="이름 없는 검객"; inp.maxLength=10; nm.replaceWith(inp); inp.focus();
      inp.addEventListener("keydown",ev=>{ ev.stopPropagation(); if(ev.key==="Enter") inp.blur(); }); inp.addEventListener("blur",()=>{ MR.name=inp.value.trim(); mrSave(); mrHero(); },{once:true}); return; }
    const le=e.target.closest("[data-les]"); if (le){ tab("Learn"); open(+le.dataset.les); return; }
    const te=e.target.closest("[data-test]"); if (te){ mrTest(te.dataset.test); return; }
    const cf=e.target.closest("[data-cfs]"); if (cf){ const L=+cf.dataset.cfs, fs=(MR.lv&&MR.lv[L]&&MR.lv[L].firstS)||Object.assign({l:L},(MR.firstS||{})[L]); if (fs&&fs.s){ const cb=()=>{}; cb.again=1; mrFirstS(fs,cb); } return; }
  }
  $("mrSheet").addEventListener("click",e=>{ const t=e.target.closest("[data-tgo]"); if (t) mrTest(t.dataset.tgo,true); });
  $("mrSheet").addEventListener("click",e=>{ const q=e.target.closest("[data-eq]"); if(!q) return; const k=q.dataset.eq; MR.eq[ITEMS[k].s]=k; mrSave(); sheetClose("mrSheet"); mrHero(); });

  /* ---- 훈련 ---- */
  function weakKind(){
    const recent=MR.miss.filter(m=>Date.now()-m.ts<14*864e5).slice(0,10);
    if (!recent.length) return null;
    const by={}; recent.forEach(m=>{ const k=m.k==="adv"?"adv":m.k; by[k]=(by[k]||0)+m.dur; });
    const k=Object.keys(by).sort((a,b)=>by[b]-by[a])[0];
    return {k,sec:by[k],n:recent.filter(m=>(m.k==="adv"?"adv":m.k)===k).length,l:recent[0].l};
  }
  function mrTrain(){
    const w=weakKind(), todo=MR.miss.filter(m=>!m.done).length;
    const rec = w ? '<div class="mframe trec"><p class="k">오늘의 추천 훈련</p><p class="n sf">'+KIND(w.k)+'</p><p class="d">최근 판에서 이 유형을 찾느라 '+w.n+'번, 모두 '+Math.round(w.sec)+'초 멈췄어요.</p>'+
        (w.k==="adv"?'<button class="btn ink" data-tr="miss">놓친 수 다시 풀기</button>':'<button class="btn ink" data-tr="drill" data-mode="'+w.k+'">60초 훈련 시작</button>')+'</div>'
      : '<div class="mframe trec"><p class="k">오늘의 추천 훈련</p><p class="d">실전을 몇 판 풀면 약점을 찾아서 여기서 추천해 드려요.</p><button class="btn ink" data-tr="drill" data-mode="mix">60초 훈련 시작</button></div>';
    $("vTrain").innerHTML='<div class="mrtitle"><b>훈련</b></div>'+rec+
      '<div class="tlist">'+
      '<button data-tr="learn"><b>기법 배우기</b><span>기법 설명과 예제</span></button>'+
      '<button data-tr="drill" data-mode="mix"><b>60초 훈련</b><span>한 수씩 빠르게 찾기</span></button>'+
      '<button data-tr="miss"'+(MR.miss.length?"":" disabled")+'><b>약점 복습</b><span>실전에서 놓친 수 '+(todo?todo+"개 남음":MR.miss.length?"모두 풀었어요":"아직 없어요")+'</span></button>'+
      '<button data-tr="free"><b>자유 연습</b><span>기록 없이, 도움 기능 자유롭게</span></button></div>'+
      '<p class="lbl">초식</p><div class="ttech">'+TECH.map(T=>{ const L=techLv(T.k); return '<button data-tk="'+T.k+'" class="l'+L+'">'+techMark(L,28)+'<span><b class="sf">'+T.n+'</b><small>'+T.r+'</small></span><em>'+TLV[L]+'</em></button>'; }).join("")+'</div>';
  }
  $("vTrain").addEventListener("click",e=>{
    const b=e.target.closest("[data-tr]"); const tk=e.target.closest("[data-tk]");
    if (tk){ techSheet(tk.dataset.tk); return; }
    if (!b||b.disabled) return; const k=b.dataset.tr;
    if (k==="learn") tab("Learn");
    if (k==="drill"){ D.test=null; tab("Drill"); const m=b.dataset.mode||"mix"; document.querySelectorAll("#dMode button").forEach(x=>{ if(x.dataset.m===m) x.click(); }); }
    if (k==="miss") mrQuizMiss();
    if (k==="free") mrFree();
  });

  function techSheet(k){
    const T=TECH.find(x=>x.k===k), L=techLv(k);
    const act = L===0 ? '<button class="btn ink" data-tsa="learn">기법 배우기</button>'
      : L<3 ? '<button class="btn ink" data-tsa="test">'+TLV[L+1]+' 시험 도전</button><button class="btn" data-tsa="learn">설명 다시 보기</button>'
      : '<button class="btn ink" data-tsa="drill">다시 훈련하기</button><button class="btn" data-tsa="learn">설명 다시 보기</button>';
    sheet("mrSheet",'<div class="mrsh-h"><b class="sf">'+T.n+'</b><button data-x>닫기</button></div><div class="tsheet">'+techMark(L,46)+'<p class="r">'+T.r+'</p><p class="d">'+TECHD[k]+'</p>'+
      '<p class="row"><span>지금 단계</span><b>'+TLV[L]+'</b></p><p class="row"><span>다음 단계</span><b>'+(L<4?TLV[L+1]:"없음")+'</b></p><p class="tnx">'+techNext(k)+'</p>'+techRealTxt(k)+'<div class="tb">'+act+'</div></div>');
    MRX.tk=k;
  }
  $("mrSheet").addEventListener("click",e=>{ const a=e.target.closest("[data-tsa]"); if(!a) return; const k=MRX.tk, T=TECH.find(x=>x.k===k); sheetClose("mrSheet");
    if (a.dataset.tsa==="learn"){ tab("Learn"); open(T.les); }
    if (a.dataset.tsa==="test") mrTest(k);
    if (a.dataset.tsa==="drill"){ if (T.test==="drill"){ D.test=null; tab("Drill"); document.querySelectorAll("#dMode button").forEach(x=>{ if(x.dataset.m===k) x.click(); }); } else mrTest(k); } });

  /* ---- 한 수 찾기 (약점 복습 · 고급 초식 시험) ---- */
  const qCells=[];
  (function(){ const b=$("qBoard"); for (let i=0;i<81;i++){ const c=document.createElement("div"); c.className="cell"; c.onclick=()=>qClick(i); b.appendChild(c); qCells.push(c); }
    $("qKeys").innerHTML=[1,2,3,4,5,6,7,8,9].map(d=>'<button data-qd="'+d+'"><b>'+d+'</b></button>').join("");
    $("qKeys").addEventListener("click",e=>{ const b=e.target.closest("[data-qd]"); if(b) qDigit(+b.dataset.qd); }); })();
  function qShow(){
    const Q=MRX.quiz, it=Q.items[Q.i]; if (!it){ return; }
    const g=parse(it.g), cls={}; if (Q.sel>=0) cls[Q.sel]="sel";
    if (it.mark!=null && !Q.okAt) cls[it.mark]=(cls[it.mark]?cls[it.mark]+" ":"")+"markx";
    if (Q.reveal){ cls[qTgt(it)[0]]="tgt ring"; }
    const notes = it.adv ? basicCands(g) : null;
    if (Q.okAt!=null){ g[Q.okAt[0]]=Q.okAt[1]; cls[Q.okAt[0]]="tgt"; }
    drawBoard(qCells,{g,given:parse(it.g),notes,cls});
    $("qHead").innerHTML='<button class="mrback2" data-q="back">'+(Q.mode==="test"?"그만하기":Q.from==="Home"?"홈":Q.from==="Rec"?"기록":"훈련")+'</button><b class="sf">'+Q.title+'</b><span>'+(Q.i+1)+' / '+Q.items.length+'</span>';
    let lead;
    if (it.adv) lead='후보가 적혀 있어요. <b>'+it.tech+'</b>'+josa(it.tech,"으로","로",true).slice(it.tech.length)+' 후보를 정리하면 정해지는 칸을 찾아 숫자를 넣어 보세요.';
    else if (it.why==="wrong") lead=(it.at!=null?fmt(it.at)+'에 ':'')+'붉은 테두리 칸('+cellN(it.mark)+')에 '+eul(it.wd)+' 넣었어요. 그때 판으로 돌아왔어요. '+(it.det?'이 칸에 들어갈 숫자를 다시 찾아보세요.':'<small>그때 이 칸은 아직 정할 수 없는 자리였어요. 먼저 확실하게 정해지는 다른 칸을 찾아보세요.</small>');
    else if (it.why==="help") lead=(it.at!=null?fmt(it.at)+'에 ':'')+'힌트를 눌렀던 자리예요. 힌트 없이 다음 수를 찾아보세요.';
    else lead='이 판에서 지금 바로 들어갈 수 있는 숫자를 하나 찾아보세요.'+(it.at!=null?'<small>실전 '+fmt(it.at)+'에 '+it.dur+'초 멈췄던 자리'+(it.memo?' (메모하며 후보를 정리하던 구간)':'')+'</small>':'');
    $("qText").innerHTML=Q.msg || lead;
    const canMore = Q.mode==="miss" && !it.extra && (Q.okAt!=null||Q.reveal) && !(Q.items[Q.i+1]&&Q.items[Q.i+1].extra);
    $("qBtns").innerHTML = Q.okAt!=null||Q.reveal ? (canMore?'<button class="btn" data-q="more">'+(it.why==="help"?"힌트가 알려준 기법으로 한 문제 더":"같은 유형 한 문제 더")+'</button>':'')+'<button class="btn ink" data-q="next">'+(Q.i+1<Q.items.length?"다음":"끝")+'</button>' : '<button class="btn" data-q="show">답 보기</button>';
  }
  function qClick(i){ const Q=MRX.quiz; if(!Q||Q.okAt!=null||Q.reveal) return; const g=parse(Q.items[Q.i].g); if (g[i]) return; Q.sel=i; Q.msg=""; qShow(); }
  // 오답 복습: 그 칸이 그때 정해지는 자리였으면 그 칸을 다시 맞혀야 해요
  const qTgt=it=> it.why==="wrong"&&it.det ? [it.mark,it.right] : [it.cell,it.d];
  function whyAt(gs,i,d){
    const g=parse(gs), c=basicCands(g);
    if (SV.pc(c[i])===1) return cellN(i)+'에 들어갈 수 있는 숫자는 '+d+'뿐이에요. 같은 행·열·박스에 나머지 숫자가 모두 있어요.';
    const U=[[UNITS[ROW(i)],(ROW(i)+1)+'행'],[UNITS[9+COL(i)],(COL(i)+1)+'열'],[UNITS[18+BOX(i)],(BOX(i)+1)+'번 박스']];
    for (const [u,n] of U) if (u.cells.filter(j=>!g[j]&&(c[j]&(1<<d))).length===1) return n+'에서 '+iga(d)+' 들어갈 수 있는 자리는 이 칸뿐이에요.';
    return '';
  }
  function qAns(it){ const [i,d]=qTgt(it); return '정답은 '+cellN(i)+'의 '+josa(String(d),"이에요","예요")+'. '+(it.why==="wrong"&&it.det?whyAt(it.g,i,d):(it.ex||"")); }
  function qGood(it,i,d){
    if (it.sol && +it.sol[i]!==d) return false;
    if (it.why==="wrong" && it.det) return i===it.mark && d===it.right;
    if (i===it.cell && d===it.d) return true;
    if (it.adv) return false;
    const g=parse(it.g), c=basicCands(g); if (!(c[i]&(1<<d))) return false;
    if (SV.pc(c[i])===1) return true;
    return [UNITS[ROW(i)],UNITS[9+COL(i)],UNITS[18+BOX(i)]].some(u=>u.cells.filter(j=>!g[j]&&(c[j]&(1<<d))).length===1);
  }
  function qDigit(d){
    const Q=MRX.quiz; if(!Q||Q.sel<0||Q.okAt!=null||Q.reveal) return; const it=Q.items[Q.i];
    const dt=(performance.now()-Q.t0)/1000;
    if (qGood(it,Q.sel,d)){ Q.okAt=[Q.sel,d]; Q.ok+=(Q.tries?0:1); Q.times.push(dt); Q.msg='<b class="good">맞았어요.</b> '+(it.why==="wrong"&&it.det?whyAt(it.g,it.mark,it.right):(it.ex||"")); SFX.write(); if (it.ref) it.ref.done=1; mrSave(); }
    else { Q.tries++; SFX.wrong(); Q.msg = Q.tries>=2 ? '두 번 틀렸어요. '+qAns(it) : '아니에요. 다시 찾아보세요.'; if (Q.tries>=2){ Q.reveal=true; Q.times.push(dt); } }
    qShow();
  }
  $("vQuiz").addEventListener("click",e=>{
    const b=e.target.closest("[data-q]"); if(!b) return; const Q=MRX.quiz; const k=b.dataset.q;
    if (k==="back"){ MRX.quiz=null; tab(Q&&Q.from||"Train"); return; }
    if (k==="show"){ Q.reveal=true; Q.tries=2; Q.times.push((performance.now()-Q.t0)/1000); Q.msg=qAns(Q.items[Q.i]); qShow(); return; }
    if (k==="more"){ const cur=Q.items[Q.i], kk=cur.why==="wrong"&&cur.det ? (firstMoveKind(cur.g,cur.mark)||cur.k) : cur.k;
      $("qBtns").innerHTML='<button class="btn" disabled>문제를 만드는 중이에요…</button>';
      setTimeout(()=>{ const it2=kk==="adv"?genAdv("pointing"):genBasic(kk); if (it2){ it2.extra=1; it2.tech=KIND(kk); it2.ex=whyOf(it2); Q.items.splice(Q.i+1,0,it2); } else toast({n:"문제를 못 만들었어요",d:"다음으로 넘어갈게요.",kind:"복습",ic:"복습"});
        Q.i++; Q.sel=-1; Q.okAt=null; Q.reveal=false; Q.tries=0; Q.msg=""; Q.t0=performance.now(); if (Q.i>=Q.items.length) return qDone(); qShow(); },30); return; }
    if (k==="next"){ Q.i++; Q.sel=-1; Q.okAt=null; Q.reveal=false; Q.tries=0; Q.msg=""; Q.t0=performance.now();
      if (Q.i>=Q.items.length) return qDone(); qShow(); return; }
    if (k==="drill"){ D.test=null; tab("Drill"); document.querySelectorAll("#dMode button").forEach(x=>{ if(x.dataset.m===b.dataset.mode) x.click(); }); return; }
    if (k==="retry"){ const f=MRX.foe||mrCurFoe(); mrStart(f,true); return; }
    if (k==="train") { tab("Train"); return; }
  });
  function whyOf(it){
    if (it.adv) return it.tech+josa(it.tech,"으로","로",true).slice(it.tech.length)+" 후보를 지우면 "+cellN(it.cell)+"에 "+it.d+"만 남아요.";
    const n=KIND(it.k); return it.k==="naked" ? cellN(it.cell)+"의 행·열·박스에 다른 숫자가 모두 있어서 "+it.d+"만 남아요." : n ? n+josa(n,"으로","로",true).slice(n.length)+" "+cellN(it.cell)+"에 "+it.d+josa(String(it.d),"을","를").slice(-1)+" 찾을 수 있었어요." : "";
  }
  function mrQuiz(o){ MRX.quiz=Object.assign({i:0,sel:-1,okAt:null,reveal:false,tries:0,ok:0,times:[],msg:"",t0:performance.now(),from:"Train"},o); tab("Quiz"); qShow(); }
  function mrQuizMiss(only){
    const list = Array.isArray(only) ? only : only ? [only] : MR.miss.filter(m=>!m.done).slice(0,5).concat(MR.miss.filter(m=>m.done)).slice(0,5);
    if (!list.length) return;
    mrQuiz({mode:"miss",title:(only&&list.length===1&&list[0].why==="wrong"?"오답 복습":only&&list.length===1&&list[0].why==="help"?"힌트 없이 복습":"놓친 수 복습"),from:only?(only.from||"Home"):"Train",items:list.map(m=>{ const it={g:m.g,sol:m.sol,cell:m.cell,d:m.d,k:m.k,adv:m.k==="adv",tech:"후보 정리",at:m.at,dur:m.dur,ref:m,why:m.why,mark:m.mark,wd:m.wd,det:m.det,right:m.right,memo:m.memo}; it.ex=whyOf(it); return it; }),single:!!only});
  }
  function qDone(){
    const Q=MRX.quiz;
    if (Q.mode==="test") return testDone(Q.k,Q.ok,Q.items.length,Q.times);
    const it=Q.items[0], dm = it.k==="adv"||it.why==="wrong"||it.why==="help" ? (it.k&&it.k!=="adv"?it.k:null) : it.k;
    $("qText").innerHTML='<b class="sf">'+Q.ok+' / '+Q.items.length+'</b> 맞혔어요.';
    $("qBtns").innerHTML=(dm?'<button class="btn" data-q="drill" data-mode="'+dm+'">60초 훈련 · '+KIND(dm)+'</button>':'')+(Q.single?'<button class="btn ink" data-q="retry">재도전</button>':'<button class="btn ink" data-q="train">훈련으로</button>');
    if (!MR.trainDay || MR.trainDay!==todayStr()){ MR.trainDay=todayStr(); MR.ng+=1; mrSave(); }
  }

  /* ---- 초식 시험 ---- */
  // 같은 유형 새 문제: 판을 조금 풀어 둔 상태에서 첫 확정 수가 그 유형인 경우를 찾아요
  function genBasic(k){
    for (let t=0;t<160;t++){
      const r=SV.makeRaw(24+((Math.random()*8)|0)), g=r.puz.slice(), c=basicCands(g), skip=4+((Math.random()*18)|0);
      for (let n=0;n<skip;n++){ const s=SV.hiddenSingle(g,c,["box","row","col"])||SV.nakedSingle(g,c); if(!s) break; SV.applyStep(g,c,s); }
      if (g.indexOf(0)<0) continue;
      const m=firstMove(g.slice()); if (!m || m.k!==k) continue;
      return {g:g.join(""),sol:r.sol.join(""),cell:m.step.cell,d:m.step.d,k};
    }
    return null;
  }
  function firstMoveKind(gs,i){ const g=gs.split("").map(Number), c=basicCands(g); if (SV.pc(c[i])===1) return "naked";
    const d=[1,2,3,4,5,6,7,8,9].find(x=>c[i]&(1<<x)); for (const u of [UNITS[18+BOX(i)]]) if (u.cells.filter(j=>!g[j]&&(c[j]&(1<<d))).length===1) return "box"; return "line"; }
  function genAdv(k){
    const want = k==="pointing" ? v=>v.some(x=>x==="pointing"||x==="claim") : k==="pair" ? v=>v.some(x=>x==="pair"||x==="triple"||x==="hpair") : v=>v.indexOf("xwing")>=0;
    for (let t=0;t<220;t++){
      let r;
      if (k==="xwing"){ const p=transform(XWING_BANK[(Math.random()*XWING_BANK.length)|0]); r={puz:p,sol:solveLogic(p)}; }
      else r=SV.makeRaw(22+((Math.random()*6)|0));
      const g=r.puz.slice(); let c=basicCands(g);
      for (let n=0;n<81;n++){ const s=SV.hiddenSingle(g,c,["box","row","col"])||SV.nakedSingle(g,c); if(!s) break; SV.applyStep(g,c,s); }
      if (g.indexOf(0)<0) continue;
      const m=firstMove(g.slice()); if (!m || m.k!=="adv" || !want(m.via||[])) continue;
      const sol=r.sol||solveLogic(r.puz);
      return {g:g.join(""),sol:sol?sol.join(""):"",cell:m.step.cell,d:m.step.d,adv:true,k:"adv"};
    }
    return null;
  }
  function mrTest(k,go){
    const T=TECH.find(x=>x.k===k), L=techLv(k); if (L<1) return;
    if (!go){
      const n=T.test==="drill"?10:5, need=T.test==="drill"?8:4, t=MR.tech[k]||{};
      sheet("mrSheet",'<div class="mrsh-h"><b class="sf">'+T.n+' 시험</b><button data-x>닫기</button></div><div class="tintro"><p class="r">'+T.r+'</p>'+
        '<p><span>문제</span><b>'+n+'문제</b></p><p><span>통과 기준</span><b>'+need+'문제 이상</b></p><p><span>지금 단계</span><b>'+TLV[L]+'</b></p><p><span>다음 단계</span><b>'+(L<4?TLV[L+1]:"없음")+'</b></p>'+
        (L===2?'<p class="tnx">대성은 소성을 딴 날('+(t.p1||"")+')과 다른 날, 평균 '+T.tgt+'초 안에 통과해야 해요.</p>':'')+
        (t.last?'<p class="tnx">지난 시험 '+t.last.ok+' / '+t.last.n+' · 평균 '+t.last.avg+'초 · '+t.last.d.slice(5).replace("-","/")+'</p>':'')+
        '<p class="tnx">시간 제한은 없어요. 틀려도 다음 문제로 넘어가요.</p><button class="btn ink" data-tgo="'+k+'">시험 시작</button></div>');
      return;
    }
    sheetClose("mrSheet");
    if (T.test==="drill"){
      tab("Drill"); document.querySelectorAll("#dMode button").forEach(x=>{ if(x.dataset.m===k) x.click(); });
      D.test={k,n:0,ok:0,times:[]}; document.body.classList.add("dtest"); $("dTitle")&&($("dTitle").textContent=T.n+" 시험"); dStart(); D.end=performance.now()+36e5; return;
    }
    $("qText").textContent="문제를 고르는 중이에요…"; $("qHead").innerHTML=""; $("qBtns").innerHTML=""; tab("Quiz");
    setTimeout(()=>{
      const items=[]; for (let i=0;i<5;i++){ const it=genAdv(k); if (it){ it.tech=T.r; it.ex=whyOf(it); items.push(it); } }
      if (items.length<3){ toast({n:"문제를 못 만들었어요",d:"잠시 뒤 다시 시도해 주세요.",kind:"시험",ic:"시험"}); tab("Train"); return; }
      mrQuiz({mode:"test",k,title:T.n+" 시험",items});
    },40);
  }
  function testDone(k,ok,n,times){
    const T=TECH.find(x=>x.k===k), t=MR.tech[k]=MR.tech[k]||{}, avg=times.length?times.reduce((a,b)=>a+b,0)/times.length:0, need=T.test==="drill"?8:4;
    const pass=ok>=need; let up="";
    if (pass){
      if (!t.p1){ t.p1=todayStr(); up="소성"; }
      else if (!t.p2 && t.p1!==todayStr() && avg<=T.tgt){ t.p2=todayStr(); up="대성"; }
      if (up) chron("tech-"+k+"-"+up,T.n+" "+up);
    }
    t.last={ok,n,avg:+avg.toFixed(1),d:todayStr()}; mrSave();
    const msg='<div class="tres"><p class="k">'+T.n+' 시험</p><p class="s sf">'+ok+' / '+n+'</p><p>평균 '+avg.toFixed(1)+'초 · 통과 기준 '+need+'개'+(t.p1&&!t.p2?' · 대성은 다른 날 평균 '+T.tgt+'초 안':'')+'</p>'+
      (up?'<p class="up">'+T.n+' '+up+'</p>':pass?'<p>통과했어요.</p>':'<p>아직이에요. 기법 배우기에서 예제를 다시 보고 도전해 보세요.</p>')+'</div>';
    if (T.test==="drill"){ $("dVeil").innerHTML='<div>'+msg+'<div class="vbtns"><button class="btn" data-d="tback">훈련으로</button><button class="btn ink" data-d="tagain">다시 시험</button></div></div>'; $("dVeil").classList.add("show"); $("dKeys").hidden=true; $("dQ").textContent=""; }
    else { $("qText").innerHTML=msg; $("qBtns").innerHTML='<button class="btn ink" data-q="train">훈련으로</button>'; }
    if (up) setTimeout(()=>{ SFX.stamp&&SFX.stamp(); },200);
  }
  $("dVeil").addEventListener("click",e=>{ const b=e.target.closest("[data-d]"); if(!b) return;
    if (b.dataset.d==="tback"){ e.stopPropagation(); D.test=null; tab("Train"); }
    if (b.dataset.d==="tagain"){ e.stopPropagation(); const k=D.test&&D.test.k; if(k) mrTest(k); } },true);

  /* ---- 기록 ---- */
  function chartSvg(list){
    const W=320,H=110,p=10, n=list.length; if (!n) return "";
    const x=i=>p+(W-2*p)*(n===1?.5:i/(n-1)), y=v=>H-p-(H-2*p)*Math.max(0,Math.min(100,v-40))/60;
    let s='<svg viewBox="0 0 '+W+' '+H+'" class="rchart" aria-hidden="true"><line x1="'+p+'" x2="'+(W-p)+'" y1="'+y(95)+'" y2="'+y(95)+'" stroke="#8d3931" stroke-dasharray="3 4"/><text x="'+(W-p)+'" y="'+(y(95)-4)+'" text-anchor="end" fill="#d18471" font-size="10">S 95</text>';
    s+='<polyline fill="none" stroke="#aaa59d" stroke-width="1.4" points="'+list.map((g,i)=>x(i)+","+y(g.s)).join(" ")+'"/>';
    list.forEach((g,i)=>s+='<circle cx="'+x(i)+'" cy="'+y(g.s)+'" r="'+(g.g==="S"?3.6:2.4)+'" fill="'+(g.g==="S"?"#d18471":"#e2dbcf")+'"/>');
    return s+'</svg>';
  }
  function peakBox(l){ const pk=MR.lv&&MR.lv[l]&&MR.lv[l].peak; if (!pk) return "";
    const now=gamesOf(l,10); const cur=now.length===10?peakOf(now):null; const d=new Date(pk.to), wk=Math.ceil(d.getDate()/7);
    const row=(k,a,b,fm)=>'<p><span>'+k+'</span><b>'+fm(a)+'</b><b class="nw">'+(b!=null?fm(b):"–")+'</b></p>';
    return '<p class="lbl">나의 전성기 <b>'+LVN[l]+' 연속 10판</b></p><div class="mframe peak"><p class="ph"><span></span><b>최고 상태 · '+(d.getMonth()+1)+'월 '+wk+'째 주</b><b class="nw">지금</b></p>'+
      row("평균 점수",pk.avg,cur&&cur.avg,x=>x+"점")+row("S등급",pk.s,cur&&cur.s,x=>x+" / 10")+(opts.hideTime?'':row("평균 시간",pk.t,cur&&cur.t,x=>fmt(x)))+row("제출 오답 없이",pk.clean,cur&&cur.clean,x=>x+" / 10")+
      (cur&&cur.avg>=pk.avg?'<p class="pn">지금이 전성기예요.</p>':cur?'<p class="pn">평균 '+(pk.avg-cur.avg).toFixed(1)+'점을 더 올리면 전성기를 넘어요.</p>':'')+'</div>'; }
  function mrRecTop(){
    const l=MR.recL||mainLevel(), list=gamesOf(l,10).slice().reverse(), n=list.length;
    const S=list.filter(g=>g.g==="S").length, best=n?Math.max(...list.map(g=>g.s)):0, avg=n?Math.round(list.reduce((a,g)=>a+g.s,0)/n):0;
    const cl=list.filter(g=>g.clean).length, so=list.filter(g=>g.solo).length;
    const sk=skillNow(l), c=sk.cur, pv=sk.prev, fs=(MR.firstS||{})[l];
    const mv=x=>x<.5?"0.5초 미만":x.toFixed(1)+"초";
    const MET=[["eye","안력",c&&("한 수 중앙값 "+mv(c.mv))],["prec","정교",c&&("제출 오답 없이 완주 "+Math.round(c.cl*100)+"%")],["grit","심력",c&&("도움 없이 완주 "+Math.round(c.so*100)+"%")],["chain","연환",c&&("이어서 찾은 비율 "+Math.round(c.ch*100)+"%")]];
    let wk="";
    if (c&&pv){ const d=MET.map(m=>[m[1],c[m[0]]-pv[m[0]]]).sort((a,b)=>b[1]-a[1]); wk='<p class="wk"><span>이번 주 가장 좋아진 것</span><b>'+d[0][0]+' '+(d[0][1]>=0?"+":"")+d[0][1]+'</b></p><p class="wk"><span>아직 부족한 것</span><b>'+d[3][0]+' '+(d[3][1]>=0?"+":"")+d[3][1]+'</b></p>'; }
    const pick='<div class="rlv">'+[1,2,3,4,5].map(x=>'<button data-rl="'+x+'" class="'+(x===l?"on":"")+'">'+LVN[x]+'</button>').join("")+'</div>';
    return '<p class="lbl">최근 실력</p>'+pick+'<div class="mframe rtop"><p class="k">'+LVN[l]+' S등급 '+(fs?'· 첫 S '+fs.at.slice(5).replace("-","/"):'도전')+'</p><p class="big sf">최근 '+n+'판 중 S <b>'+S+'</b>회</p>'+
      (n<10&&n?'<p class="d2">숙달 조건 · 최근 10판 중 S 7회</p>':'')+
      (n?'<div class="rgrid"><p><span>최고 점수</span><b>'+best+'점</b></p><p><span>평균 점수</span><b>'+avg+'점</b></p><p><span>제출 오답 없이</span><b>'+cl+' / '+n+'</b></p><p><span>도움 없이</span><b>'+so+' / '+n+'</b></p></div>'+chartSvg(list):'<p class="d">'+LVN[l]+' 실전을 풀면 여기에 기록이 쌓여요.</p>')+wk+'</div>'+
      peakBox(l)+
      '<p class="lbl">기량 <b>'+LVN[sk.l]+' 기준'+(c?' · 최근 '+c.n+'판':'')+'</b></p><div class="mframe skl">'+
      MET.map(m=>'<p><span class="sf">'+m[1]+'</span><small>'+(m[2]||"측정 중 · "+Math.min(5,gamesOf(sk.l,15).length)+" / 5판")+'</small><b>'+(c?c[m[0]]:"–")+(c&&pv?'<i>'+(c[m[0]]-pv[m[0]]>=0?"+":"")+(c[m[0]]-pv[m[0]])+'</i>':'')+'</b></p>').join("")+'</div>'+
      '<p class="lbl">풀이 기록</p>';
  }
  // 지난 판 상세: 결과 요약, 감점 내역, 코치 분석, 그 판의 복습 문제
  function gameSheet(rid){
    const K=ST.get("keep",{}), ke=K[rid], R=ST.get("reps",[]).find(x=>x&&String(x.rid)===String(rid))||ke, g=MR.games.find(x=>String(x.rid)===String(rid))||(ke&&ke.g); if (!g) return;
    const pinned=!!(ke&&ke.tags.indexOf("고정")>=0), npin=Object.values(K).filter(e=>e.tags.indexOf("고정")>=0).length;
    const f=foeById(g.foe), u=(R&&R.used)||{}, d=new Date(g.ts), miss=MR.miss.filter(m=>String(m.rid)===String(rid));
    const ded=[]; if (R){ if (R.hints) ded.push(["힌트 "+R.hints+"번",-Math.min(30,R.hints*6)]); if (u.peek) ded.push(["칸 후보 "+u.peek+"번",-Math.min(10,u.peek*2)]);
      if (u.fill) ded.push(["후보 채우기",-8]); if (u.chk) ded.push(["점검 "+u.chk+"번",-Math.min(6,u.chk*2)]); if (u.contra) ded.push(["모순 점검 "+u.contra+"번",-Math.min(9,u.contra*3)]); if (R.rev) ded.push(["제출 오답 "+R.rev+"개",-8*R.rev]); }
    let h='<div class="mrsh-h"><b class="sf">'+(f?f.n:LVN[g.l]+" 실전")+'</b><button data-x>닫기</button></div><div class="gsheet">'+
      '<p class="gd">'+(d.getMonth()+1)+'월 '+d.getDate()+'일 · '+LVN[g.l]+(opts.hideTime?'':' · '+fmt(g.t))+'</p>'+
      (ke&&ke.tags.length?'<p class="gtags">'+ke.tags.map(t=>'<span>'+t+'</span>').join("")+'</p>':'')+
      '<p class="gs"><span class="mgrade g-'+g.g+'"><b class="sf">'+g.g+'</b></span><b class="sf">'+g.s+'</b><small>점</small></p>'+
      (R&&R.tm!=null?'<p class="row"><span>시간 · 정확 · 혼자 힘</span><b>'+R.tm+' · '+R.ac+' · '+R.ind+'</b></p>':'')+
      '<p class="lbl">감점 내역</p>'+(ded.length?ded.map(x=>'<p class="row"><span>'+x[0]+'</span><b>'+x[1]+'</b></p>').join(""):'<p class="row"><span>도움·제출 오답</span><b>없음</b></p>')+
      '<div class="tb">'+(R?'<button class="btn" data-gs="rep">코치 분석</button>':'')+(R?'<button class="btn" data-gs="pin"'+(!pinned&&npin>=10?' disabled':'')+'>'+(pinned?"고정 풀기":"이 판 고정")+'</button>':'')+(miss.length?'<button class="btn ink" data-gs="miss">이 판 복습 '+miss.length+'문제</button>':'')+'</div>'+
      '<p class="tnx">'+(R?(pinned||(ke&&ke.tags.length)?'이 판의 상세 기록은 계속 남아요.':'상세 기록은 최근 30판까지 남아요. 고정하면 계속 남아요(최대 10판).'):'이 판은 상세 기록이 남아 있지 않아요. 최근 30판과 첫 S·지역 정복·최고 기록·고정한 판만 남아요.')+'</p></div>';
    sheet("mrSheet",h); MRX.gs=rid;
  }
  $("mrSheet").addEventListener("click",e=>{ const b=e.target.closest("[data-gs]"); if (!b) return; const rid=MRX.gs; sheetClose("mrSheet");
    if (b.dataset.gs==="rep"){ const R=ST.get("reps",[]).find(x=>x&&String(x.rid)===String(rid))||ST.get("keep",{})[rid]; if (R) openReport(R); }
    else if (b.dataset.gs==="pin"){ const ke=ST.get("keep",{})[rid]; keepTag(rid,"고정",!(ke&&ke.tags.indexOf("고정")>=0)); gameSheet(rid); return; }
    else { const l=MR.miss.filter(m=>String(m.rid)===String(rid)); l.from="Rec"; mrQuizMiss(l); } });
  $("vRec").addEventListener("click",e=>{ const r=e.target.closest("[data-rid]"); if (r){ gameSheet(r.dataset.rid); return; }
    const ra=e.target.closest("[data-rall]"); if (ra){ MR.recAll=ra.dataset.rall==="1"; mrSave(); renderRec(); return; }
    const b=e.target.closest("[data-rl]"); if(!b) return; MR.recL=+b.dataset.rl; mrSave(); renderRec(); });

  /* ---- 실전 머리 ---- */
  let PBX={foe:null,pose:0};
  function mrPlayHead(){
    const band=$("mrBand"); if(!band) return;
    if (!isMR()) return;
    const f=MRX.foe, free=P.casual;
    const empties=P.puz?P.puz.filter(v=>!v).length:1, filled=P.puz?P.val.filter((v,i)=>v&&!P.puz[i]).length:0, left=empties-filled;
    const stage = left<=10 ? 2 : filled>=empties/2 ? 1 : 0;
    if (free || !f){ band.className="mrband free"; if (PBX.foe!=="free"){ band.innerHTML='<div class="bt"><b class="sf">자유 연습</b><span>'+LVN[P.level]+' · 기록에 남지 않아요</span></div>'; PBX.foe="free"; } mrCosts(); return; }
    if (PBX.foe!==f.id || PBX.pose!==stage){
      band.className="mrband s"+stage;
      band.innerHTML='<canvas class="bp"></canvas><div class="bt"><b class="sf">'+f.n+'</b><span>'+condText(f)+'</span><div class="bgl"><small>방어선</small><div class="bg"><i></i></div></div></div><div class="bl"><b></b><small>남은 칸</small></div>'+
        '<div class="bx"><p class="ab">'+f.ab+'</p>'+(f.d?'<p>'+f.d+'</p>':'')+((MR.f[f.id]||{}).n?'<p class="rc">'+foeRecord(f).replace(/<[^>]+>/g,"")+'</p>':'')+'<div class="ks"><p><kbd>1</kbd>–<kbd>9</kbd> 숫자</p><p><kbd>←</kbd><kbd>↑</kbd><kbd>→</kbd><kbd>↓</kbd> 칸 이동</p><p><kbd>N</kbd> 메모</p><p><kbd>⌫</kbd> 지우기</p><p><kbd>Ctrl</kbd>+<kbd>Z</kbd> 되돌리기</p><p><kbd>H</kbd> 힌트</p><p><kbd>Space</kbd> 일시정지</p></div></div>';
      requestAnimationFrame(()=>portrait(band.querySelector(".bp"),f.lk,{flip:1,stage,big:document.documentElement.classList.contains("pc"),rim:stage===2?"#c06a5c":stage===1?"#8a857b":"#6f6b63",bg0:stage===2?"#3a2022":"#2a2326"}));
      PBX.foe=f.id; PBX.pose=stage;
    }
    band.querySelector(".bg i").style.width=(left/empties*100).toFixed(1)+"%";
    band.querySelector(".bl b").textContent=left;
    mrCosts();
  }
  // 도구 버튼에 감점 표시 (실전만)
  function mrCosts(){
    const on=isMR()&&!P.casual&&!P.over;
    if (!on){ ["bHint","bFill","bCheck"].forEach(k=>$(k).dataset.cost=""); return; }
    const hc=costIf(()=>{ P.hints=(P.hints||0)+1; }), pc=costIf(()=>{ P.used=Object.assign({},P.used); P.used.peek=(P.used.peek||0)+1; });
    $("bHint").dataset.cost = "−"+hc;
    $("bFill").dataset.cost = "−"+pc;
    $("bCheck").dataset.cost = "감점";
  }
  function mrOnPlace(i,units,last){
    if (!isMR()||opts.office) return;
    const band=$("mrBand"); if (!band||!MRX.foe) return;
    if (last){ document.body.classList.add("mrhush"); setTimeout(()=>document.body.classList.remove("mrhush"),260); return; }
    if (units.length && !opts.fxlite){
      const s=document.createElement("i"); s.className="bslash"+(units.length>1?" x2":""); band.appendChild(s); setTimeout(()=>s.remove(),420);
    }
  }
  function mrHit(){
    if (!isMR()||opts.fxlite) return;
    const h=document.createElement("div"); h.className="mrhit"; document.body.appendChild(h); setTimeout(()=>h.remove(),700); buzz([40,30,40]);
  }

  /* ---- 판 완료: 칼선 ---- */
  function mrSlash(){
    if (!FXOK()) return;
    const L=$("fxl"), r=L.getBoundingClientRect(), W=r.width, H=r.height;
    let drops=""; for(let k=0;k<14;k++){ const f=Math.random(), x=W*f, y=H*(.82-.64*f)+(Math.random()-.5)*14; drops+='<circle class="dp" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+(1+Math.random()*2.2).toFixed(1)+'" style="--x:'+((Math.random()-.3)*30).toFixed(0)+'px;--y:'+((Math.random()-.5)*34).toFixed(0)+'px;animation-delay:'+(120+f*200).toFixed(0)+'ms"/>'; }
    fxAdd('<path class="c2" d="M-20 '+(H*.86)+' L'+(W+20)+' '+(H*.14)+'"/><path class="c1" d="M-20 '+(H*.86)+' L'+(W+20)+' '+(H*.14)+'"/>'+drops,"mrslash",2200);
  }

  /* ---- 결과 ---- */
  // 판이 끝난 뒤 보상 순서: 지역 정복 > 경지 상승 > 첫 S. 가장 큰 하나만 따로 보여주고 나머지는 결과 화면에 한 줄로
  function mrEndFlow(sc,mg){
    const f=mg.f, conq=!!(f && mg.win && mg.first && f===regFoes(f.l)[2]);
    const pick = conq?"conq" : mg.rankUp?"rank" : mg.firstS?"fs" : "";
    mg.quiet={rank:!!mg.rankUp && pick!=="rank", fs:!!mg.firstS && pick!=="fs"}; MRX.fsShown=1;
    const show=()=>mrShowResult(sc,mg);
    const next=()=> pick==="rank" ? mrRankUp(mg.rankUp.from,mg.rankUp.to,show) : pick==="fs" ? mrFirstS(mg.firstS,show) : show();
    if (f) mrVersusEnd(f,!!mg.win,conq,next); else next();
  }
  // 경지 미리보기: 그 경지쯤 갖추게 되는 장비로 그려요. 두 단계 이상 먼 경지는 실루엣만
  function rankLook(r){ const e={hat:"h_torn",robe:"r_short",sword:"s_iron",belt:"b_none"}, slot={hat:"hat",robe:"robe",sword:"sword",belt:"belt"};
    FOES.filter(f=>f.l<=Math.min(5,r)).forEach(f=>{ const it=ITEMS[f.it]; e[it.s]=f.it; });
    return {hat:ITEMS[e.hat].v,robe:ITEMS[e.robe].v,weapon:ITEMS[e.sword].v,belt:ITEMS[e.belt].v,rank:r}; }
  function rankPreview(r){
    const R=MR_RANKS[r], far=r>MR.rank+1, cur=r===MR.rank;
    const lk = cur ? lookOfMe() : rankLook(r);
    const cond = r===0 ? "시작 경지예요." : R.reg ? "내공 "+mrNg(R.ng)+" · "+MR_REG[R.reg].n+" 정복" : "내공 "+mrNg(R.ng)+" · "+LVN[R.master]+" 숙달";
    sheet("mrSheet",'<div class="mrsh-h"><b class="sf">'+R.n+'</b><button data-x>닫기</button></div><div class="rprev">'+
      '<canvas class="rpc'+(far?" far":"")+'"></canvas><p class="rs">'+(cur?"지금 경지":r<MR.rank?"지나온 경지":far?"아직 먼 경지":"다음 경지")+'</p><p class="rc">'+cond+'</p>'+
      (far?'<p class="tnx">두 단계 이상 남은 경지는 윤곽만 보여요.</p>':!cur&&r>MR.rank?'<p class="tnx">그때쯤 얻는 장비를 입힌 모습이에요. 실제 모습은 착용한 장비에 따라 달라요.</p>':'')+'</div>');
    requestAnimationFrame(()=>{ const c=$("mrSheet").querySelector(".rpc"); if (c) portrait(c,lk,far?{big:1,bg0:"#121317",bg1:"#0b0c0e",rim:"#2e2d2b"}:{big:1,bg0:r>=4?"#2a1d1f":"#1f2025",bg1:"#111215",rim:r>=4?"#c9a78f":"#9c968b"}); });
  }
  $("vHero").addEventListener("click",e=>{ const b=e.target.closest("[data-rp]"); if (b) rankPreview(+b.dataset.rp); });
  function mrRankUp(from,to,cb){
    const o=$("evo");
    o.innerHTML='<div class="mrup"><p class="k">경지 상승</p><div class="sealbig">'+SEAL(MR_RANKS[to].n,"big")+'</div><p class="from">'+MR_RANKS[from].n+' → <b class="sf">'+MR_RANKS[to].n+'</b></p>'+
      (MR_RANKS[to+1]?'<p class="nx">다음 경지 · '+MR_RANKS[to+1].n+'</p>':'')+'<button class="btn ink" data-e="ok">확인</button></div>';
    o.className="evo mr"; o.hidden=false;
    setTimeout(()=>{ SFX.stamp&&SFX.stamp(); buzz([30,50,30]); },700);
    const done=e=>{ if(!e.target.closest("[data-e]")) return; e.stopPropagation(); o.removeEventListener("click",done,true); o.hidden=true; o.className="evo"; cb&&cb(); };
    o.addEventListener("click",done,true);
  }
  const CK_I='<svg width="14" height="14" viewBox="0 0 14 14"><path d="M2.5 7.5 5.6 10.4 11.5 3.8" fill="none" stroke="#9cc2a4" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CK_X='<svg width="14" height="14" viewBox="0 0 14 14"><path d="M3.5 3.5 10.5 10.5M10.5 3.5 3.5 10.5" fill="none" stroke="#d18471" stroke-width="1.8" stroke-linecap="round"/></svg>';
  function mrShowResult(sc,g){
    MRX.lastRes={sc,g};
    if (g.firstS && !MRX.fsShown){ MRX.fsShown=1; return mrFirstS(g.firstS,()=>mrShowResult(sc,g)); }
    MRX.fsShown=0;
    const f=g.f, L=g.L;
    const grade='<div class="mr-g sm"><div class="mgrade g-'+sc.grade+'"><b class="sf">'+sc.grade+'</b></div><div><p class="sc"><b class="sf" id="resNum">0</b><small>점</small></p><p class="br">시간 '+sc.time+' · 정확 '+sc.acc+' · 혼자 힘 '+sc.ind+(opts.hideTime?'':' · '+fmt(P.sec))+'</p></div></div>';
    const conds = g.conds ? '<div class="conds">'+g.conds.map(c=>'<p class="'+(c.ok?"ok":"no")+'">'+(c.ok?CK_I:CK_X)+'<span>'+c.t+'</span><em>'+c.v+'</em></p>').join("")+'</div>' : '';
    const ng='<div class="mrow"><span class="k">내공</span><span class="v up">+'+g.gain+'년</span></div><p class="mnote">'+g.parts.map(p=>p[0]+' '+p[1]).join(" · ")+'</p>';
    const rep='<button class="replink" data-r="report">풀이 분석</button>';
    let body="", btns="";
    const seq = g.tries>1 && g.from!=null ? g.tries+'번째 도전 · '+g.from+'점에서 '+sc.total+'점까지' : '첫 도전에 격파';
    if (f && g.win && g.first){
      const it=ITEMS[g.item], before=lookOfMe(), after=Object.assign({},before); after[it.s==="sword"?"weapon":it.s]=it.v;
      body='<p class="verdict win sf">격파</p><p class="vsub">'+f.n+' · '+seq+'</p><p class="wline"><span class="mgrade g-'+sc.grade+'"><b class="sf">'+sc.grade+'</b></span><b class="sf">'+sc.total+'</b><small>점</small><span class="ng">내공 +'+g.gain+'년</span></p>'+
        '<div class="loot2"><p class="k">얻은 장비 · '+SLOTS.find(x=>x[0]===it.s)[1]+'</p><p class="n sf">'+it.n+'</p><canvas class="lkbig" data-lk="x"></canvas><div class="baseg"><button data-ba="b">착용 전</button><button data-ba="a" class="on">착용 후</button></div></div>'+
        (g.opened?'<div class="mev"><span><b class="sf">'+MR_REG[g.opened].n+'</b> 열림</span><small>'+LVN[g.opened]+'</small></div>':'')+quietEv(g)+'<details class="sdet"><summary>점수와 조건</summary>'+grade+conds+ng+'</details>';
      btns='<div class="mbtns one"><button class="btn ink" data-r="wear">착용하고 계속</button></div><div class="mbtns2"><button data-r="report">풀이 분석</button><button data-r="home">나중에 착용</button></div>';
      MRX.preview={before,after};
    } else if (f && !seal(f.id)){
      const k=g.key, why=g.cause;
      const causeT = why==="wrong" ? "제출 오답 "+g.game.rev+"개" : why==="help" ? (sc.ind<30?"도움 기능 −"+(30-sc.ind)+"점":"도움 기능 사용") : "시간";
      let mom="";
      if (k && why==="wrong") mom='<div class="moment"><p class="k">패배 원인 · '+causeT+'</p><p>'+(opts.hideTime?'':fmt(k.at)+'에 ')+cellN(k.mark)+'에 넣은 '+k.wd+josa(String(k.wd),"이","가").slice(-1)+' 틀렸어요. '+(k.det?'그때 이미 정할 수 있었던 칸이에요. 복습에서 다시 찾아보세요.':'그 시점에는 아직 확정되지 않은 칸이었어요.')+'</p></div>';
      else if (k && why==="help") mom='<div class="moment"><p class="k">패배 원인 · '+causeT+'</p><p>'+(opts.hideTime?'':fmt(k.at)+'에 ')+'힌트를 눌렀던 자리를 힌트 없이 다시 풀어 보세요.</p></div>';
      else if (k) mom='<div class="moment"><p class="k">가장 오래 멈춘 구간</p><p>'+(opts.hideTime?'':fmt(k.at)+'부터 ')+k.dur+'초 멈췄어요. '+KIND(k.k)+josa(KIND(k.k),"으로","로",true).slice(KIND(k.k).length)+' 찾을 수 있는 수가 있었어요.</p></div>';
      const ext = g.extra && why!=="stall" ? '<p class="mnote">추가 복습 · '+(opts.hideTime?'':fmt(g.extra.at)+'부터 ')+g.extra.dur+'초 멈춘 구간</p>' : '';
      const rcd=foeRecord(f);
      body='<p class="verdict lose sf">격파 실패</p><p class="vsub">'+f.n+(rcd?' · '+rcd.replace(/<span.*$/,''):'')+'</p>'+grade+conds+(g.game.fixed&&g.game.clean&&f.c.clean?'<p class="mnote">스스로 고친 오답 '+g.game.fixed+'개는 감점도, 조건 위반도 아니에요.</p>':'')+mom+ext+quietEv(g)+ng+rep;
      btns='<div class="mbtns">'+(k?'<button class="btn" data-r="miss">'+(why==="wrong"?"오답 복습":why==="help"?"힌트 없이 복습":"놓친 수 복습")+'</button>':'<button class="btn" data-r="home">홈으로</button>')+'<button class="btn ink" data-r="retry">재도전</button></div>'+(k?'<div class="mbtns2"><button data-r="home">홈으로</button></div>':'');
    } else {
      const st=f?MR.f[f.id]:null, prev=gamesOf(L,11).slice(1), med=prev.length?prev.map(x=>x.s).sort((a,b)=>a-b)[(prev.length/2)|0]:null;
      body='<p class="verdict sf">'+(f?"재대결":"실전")+'</p><p class="vsub">'+(f?f.n:LVN[L])+'</p>'+grade+conds+
        (g.newSeal?'<div class="mev r">'+SEALI(g.newSeal,20)+'<span>인장 · <b class="sf">'+SEALN[g.newSeal]+'</b></span></div>':'')+
        '<div class="cmp">'+(st&&st.best===sc.total&&st.n>1?'<p><span>이 상대 최고 기록</span><b>경신</b></p>':'')+(()=>{ const pv=f?MR.games.filter(x=>x.foe===f.id).slice(1,11):[]; if (!pv.length) return ''; const a=Math.round(pv.reduce((s,x)=>s+x.s,0)/pv.length), cl=pv.filter(x=>x.clean).length; return '<p><span>이 상대 지난 '+pv.length+'판 평균</span><b>'+a+'점 <i>'+(sc.total-a>=0?"+":"")+(sc.total-a)+'</i></b></p><p><span>지난 판 제출 오답 없이</span><b>'+cl+' / '+pv.length+(g.game.clean?' → 이번 판 없음':' → 이번 판 있음')+'</b></p>'; })()+(med!=null?'<p><span>최근 '+LVN[L]+' 중앙값</span><b>'+med+'점 <i>'+(sc.total-med>=0?"+":"")+(sc.total-med)+'</i></b></p>':'')+
        (regDone(L)?'<p><span>숙달</span><b>'+masteryTxt(L)+'</b></p>':'')+'</div>'+quietEv(g)+ng+rep;
      btns='<div class="mbtns"><button class="btn" data-r="home">홈으로</button><button class="btn ink" data-r="retry">다음 판</button></div>';
    }
    $("resBody").className="card res mrres";
    let foot=btns; if (foot.indexOf("mbtns2")>=0) foot=foot.replace(/<\/div>$/,'<button data-r="close">판 다시 보기</button></div>'); else foot+='<div class="mbtns2"><button data-r="close">판 다시 보기</button></div>';
    $("resBody").innerHTML=body+'<div class="rfoot">'+foot+'</div>';
    $("resBody").classList.toggle("winloot",!!(f && g.win && g.first));
    $("result").hidden=false; $("mrResBack").hidden=true;
    if (MRX.preview && g.first) requestAnimationFrame(()=>lkShow("a"));
    const t0=performance.now(), end=sc.total;
    (function up(){ const p=Math.min(1,(performance.now()-t0)/800); const el=$("resNum"); if(!el) return; el.textContent=Math.round(end*(1-Math.pow(1-p,3))); if(p<1) requestAnimationFrame(up); })();
  }
  // 기록에 넣지 않는 판
  function quietEv(g){ const q=g.quiet||{}; let h="";
    if (q.rank) h+='<div class="mev r">'+SEAL(MR_RANKS[g.rankUp.to].n)+'<span>경지 <b class="sf">'+MR_RANKS[g.rankUp.to].n+'</b> 도달</span></div>';
    if (q.fs) h+='<div class="mev r"><span><b class="sf">'+LVN[g.firstS.l]+'</b> 첫 S등급</span><small>연대기에서 다시 보기</small></div>';
    return h; }
  function lkShow(w){ const c=$("resBody").querySelector('[data-lk=x]'); if (!c||!MRX.preview) return;
    portrait(c, w==="a"?MRX.preview.after:MRX.preview.before, {big:1,bg0:w==="a"?"#2a2023":"#1d1e23",bg1:"#141519",rim:w==="a"?"#b8a98e":"#6f6b63"});
    $("resBody").querySelectorAll("[data-ba]").forEach(b=>b.classList.toggle("on",b.dataset.ba===w)); }
  $("resBody").addEventListener("click",e=>{ const b=e.target.closest("[data-ba]"); if (b) lkShow(b.dataset.ba); });
  function mrShowVoid(sc){
    MRX.lastRes={sc,g:{void:1}};
    $("resBody").className="card res mrres";
    $("resBody").innerHTML='<p class="verdict sf">기록 제외</p><p class="vsub">입력이 비정상적으로 빨라서 이번 판은 기록·격파·내공에 넣지 않았어요.</p>'+
      '<div class="mr-g sm"><div class="mgrade g-B"><b class="sf">–</b></div><div><p class="sc"><b class="sf">'+sc.total+'</b><small>점 (참고)</small></p></div></div>'+
      '<button class="replink" data-r="report">풀이 분석</button><div class="mbtns"><button class="btn" data-r="home">홈으로</button><button class="btn ink" data-r="retry">다시 비무</button></div>';
    $("result").hidden=false; $("mrResBack").hidden=true;
  }
  // 난이도별 첫 S
  function mrFirstS(fs,cb){
    const o=$("evo"), d=fs.at.slice(5).split("-"), rows=[];
    if (fs.n>1){ rows.push(["첫 도전 이후",fs.days+"일"]); rows.push(["도전",fs.n+"번째"]); }
    if (fs.best0!=null) rows.push(["최고 기록",fs.best0+"점 → "+fs.s+"점"]);
    if (fs.t0&&fs.t1&&!opts.hideTime) rows.push(["평균 풀이 시간","처음 5판 "+fmt(fs.t0)+" → 최근 5판 "+fmt(fs.t1)]);
    o.innerHTML='<div class="mrup fs2"><div class="fsh"><span class="sm">'+SEAL("S","mid")+'</span><p class="k">'+LVN[fs.l]+' · 첫 S등급</p></div><p class="fsn sf">'+fs.s+'<small>점</small></p><p class="dt">'+(+d[0])+'월 '+(+d[1])+'일</p>'+
      (rows.length?'<div class="fsr2">'+rows.map(r=>'<p><span>'+r[0]+'</span><b>'+r[1]+'</b></p>').join("")+'</div>':'<p class="nx">첫 판에 바로 S등급이에요.</p>')+'<button class="btn ink" data-e="ok">'+(cb&&cb.again?"닫기":"기록 남기기")+'</button></div>';
    o.className="evo mr"; o.hidden=false;
    setTimeout(()=>{ SFX.stamp&&SFX.stamp(); buzz([30,50,30]); },700);
    const done=e=>{ if(!e.target.closest("[data-e]")) return; e.stopPropagation(); o.removeEventListener("click",done,true); o.hidden=true; o.className="evo"; cb&&cb(); };
    o.addEventListener("click",done,true);
  }
  $("result").addEventListener("click",e=>{
    if (!isMR() || !MRX.lastRes || $("resBody").className.indexOf("mrres")<0) return;
    const a=e.target.closest("[data-r]"); if(!a) return; const k=a.dataset.r, g=MRX.lastRes.g;
    if (k==="report") return;   // 기본 동작 (닫으면 결과로 돌아옴)
    if (k==="close"){ setTimeout(()=>{ $("mrResBack").hidden=false; },0); return; }
    e.stopPropagation(); closeResult();
    if (k==="home") tab("Home");
    if (k==="wear"){ const it=ITEMS[g.item]; MR.eq[it.s]=g.item; mrSave(); tab("Home"); }
    if (k==="retry"){ const f=(g&&g.f)||MRX.foe||mrCurFoe(); mrStart(f,true); }
    if (k==="miss" && g.key) mrQuizMiss(g.key);
  },true);
  $("mrResBack").onclick=()=>{ $("mrResBack").hidden=true; $("result").hidden=false; };

  /* ---- 도움 기능 확인: 목표가 불가능해지는 순간에만 ---- */
  function scoreIf(kind){
    const u=JSON.parse(JSON.stringify(P.used)), h=P.hints, rv=P.rev;
    if (kind==="hint") P.hints++; else if (kind==="fix") P.rev=(P.rev||0)+1; /* 정답 여부가 새지 않게 항상 한 개로 가정 */ else P.used[kind]=(P.used[kind]||0)+1;
    const sc=scoreGame(); P.used=u; P.hints=h; P.rev=rv; return sc;
  }
  function meets(f,sc){ return sc.total>=(f.c.g==="S"?95:85) && (!f.c.solo||sc.ind===30) && (!f.c.clean||(P.rev||0)===0); }
  function mrGate(kind,name,go){
    const f=MRX.foe;
    if (!isMR()||P.casual||!f||P.over||(P.gateOk&&P.gateOk[kind])) return go();
    const now=scoreGame(); if (!meets(f,now)) return go();
    const aft=scoreIf(kind);
    const cleanBreak = kind==="fix" && f.c.clean && wrongCells().length;
    if (meets(f,aft) && !cleanBreak) return go();
    let why;
    if (f.c.solo) why=f.n+josa(f.n,"은","는").slice(-1)+" 도움 없이 꺾어야 해요. "+name+"을(를) 쓰면 이번 판은 격파할 수 없어요.";
    else if (cleanBreak) why="틀린 숫자 지우기를 쓰면 제출 오답으로 쳐요. "+f.n+" 조건(제출 오답 없이)을 못 채워요.";
    else why=name+"을(를) 쓰면 이번 판 최고 "+aft.total+"점이에요. "+f.n+josa(f.n,"은","는").slice(-1)+" "+(f.c.g==="S"?"95점(S)":"85점(A)")+"이 필요해요.";
    why=why.replace(/을\(를\)/g,josa(name,"을","를").slice(-1));
    sheet("mrSheet",'<div class="mrsh-h"><b class="sf">'+name+josa(name,"을","를").slice(-1)+' 쓸까요?</b></div><p class="mrnote">'+why+'</p><div class="mbtns"><button class="btn ink" data-gate="no">계속 풀기</button><button class="btn" data-gate="yes">'+name+' 쓰기</button></div>');
    MRX.gate=()=>{ P.gateOk=P.gateOk||{}; P.gateOk[kind]=1; go(); };
  }
  $("mrSheet").addEventListener("click",e=>{ const b=e.target.closest("[data-gate]"); if(!b) return; sheetClose("mrSheet"); if (b.dataset.gate==="yes"&&MRX.gate) MRX.gate(); MRX.gate=null; });
  $("bHint").onclick=()=>mrGate("hint","힌트",hint);
  $("bFill").onclick=()=>{ if (P.casual) fillCands(); else if (P.sel<0||P.puz[P.sel]) peekCell(); else mrGate("peek","칸 후보",peekCell); };

  /* ---- 이름 맞추기 ---- */
  function mrNames(){
    if (!isMR()) return;
    let ch=false; TECH.forEach(T=>{ const les=LESSONS[T.les]; if (les && !les.mr){ les.mr=1; les.name=T.n+" · "+les.name; ch=true; } });
    if (ch){ try{ toc(); $("lTitle").textContent=LESSONS[L.idx].name; }catch(e){} }
    const dm={box:"십자베기",line:"일자베기",naked:"일점돌파"}; document.querySelectorAll("#dMode button").forEach(b=>{ if (dm[b.dataset.m]) b.textContent=dm[b.dataset.m]; });
  }
  $("mrBack").onclick=()=>tab("Home");

