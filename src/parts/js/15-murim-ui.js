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
  function mrHome(){
    const v=$("vHome");
    if (!v.querySelector(".mrhub")){ v.innerHTML='<div class="mrhub"><canvas class="mrsc"></canvas><div class="mrvig"></div><div class="mrhud"></div></div>'; HUB=mrScene(v.querySelector(".mrsc"),"hub"); }
    const ip=inProgress(), f = ip && MRX.foe ? MRX.foe : mrCurFoe(), st=MR.f[f.id]||{}, sl=st.s||0, k=regFoes(f.l).indexOf(f)+1;
    HUB.set({region:f.l,rank:MR.rank,me:lookOfMe(),foe:f.lk}); HUB.start();
    mrShieldRefill(); const streak=mrStreak();
    const it=ITEMS[f.it];
    const reward = !sl ? '<p class="rw"><span>격파 보상</span><b>'+it.n+'</b></p>'
      : '<p class="rw">'+SEALI(sl,18)+'<span>'+SEALN[sl]+(sl<3?' · 다음 인장: '+(sl===1?"S등급":"S등급 · 오답·도움 없이"):'')+'</span>'+(st.best?'<span class="bst">최고 '+st.best+'</span>':'')+'</p>';
    v.querySelector(".mrhud").innerHTML=
      '<div class="mtop"><button class="me" data-m="hero">'+SEAL(MR_RANKS[MR.rank].n)+'<b class="sf">'+bxEsc(MR.name||"이름 없는 검객")+'</b></button>'+
        '<div class="mtr"><button class="pill" data-m="days">'+ICON.fire+(streak?'<b>'+streak+'</b>일':'오늘 첫 판')+'</button><button class="gear" data-m="set" aria-label="설정">'+ICON.gear+'</button></div></div>'+
      '<p class="mreg">'+MR_REG[f.l].n+' <span>'+k+' / 3</span></p>'+
      '<div class="mfoe"><p class="n sf">'+f.n+'</p><p class="c">'+condText(f)+'</p>'+reward+'</div>'+
      '<div class="mainb"><button class="brush" data-m="go">'+mrBrush()+'<span class="t"><b>'+(ip?"이어하기":"비무 시작")+'</b>'+(ip?'<small>'+fmt(P.sec)+'</small>':'')+'</span></button></div>'+
      '<div class="msub"><button data-m="map">상대 변경</button><i></i><button data-m="free">자유 연습</button></div>';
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
  });

  /* ---- 상대 고르기 ---- */
  function mrMap(){
    const cur=mrCurFoe();
    let h='<div class="mrsh-h"><b class="sf">상대 고르기</b><button data-x>닫기</button></div>';
    for (let l=1;l<=5;l++){
      const op=regOpen(l), ms=masteryOf(l);
      h+='<div class="mrgn'+(op?"":" lock")+'"><p class="rh"><b class="sf">'+(op?MR_REG[l].n:"닫힌 곳")+'</b><span>'+LVN[l]+'</span>'+(op&&regDone(l)?'<em>숙달 S '+ms.s+' / 10</em>':'')+'</p>';
      regFoes(l).forEach(f=>{ const fo=foeOpen(f), s=seal(f.id), st=MR.f[f.id]||{};
        h+='<button class="mfo'+(f===cur?" on":"")+'" data-f="'+f.id+'"'+(fo?"":" disabled")+'>'+SEALI(s)+'<span><b>'+(fo?f.n:"???")+'</b><small>'+(fo?condText(f,1):"앞 상대를 꺾으면 나와요")+'</small></span><em>'+(s?(st.best?"최고 "+st.best:""):fo?"보상 · "+ITEMS[f.it].n:"")+'</em></button>'; });
      h+='</div>';
    }
    sheet("mrSheet",h);
  }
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
      T("hideTime","시계와 기세 숨기기","실전에서 시간 압박을 느끼지 않게. 점수 계산은 같아요")+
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
      b.querySelector(".mshd").innerHTML='<div class="rk">'+SEAL(MR_RANKS[MR.rank].n,"mid")+'<button class="nm sf" data-hm="name">'+bxEsc(MR.name||"이름 없는 검객")+'</button><p>내공 '+mrNg(MR.ng)+' · '+MR.n+'판</p></div>';
      const nd=rankNeed();
      const slots=SLOTS.map(([s,n])=>{ const it=ITEMS[MR.eq[s]]; const own=MR.inv.filter(x=>ITEMS[x].s===s).length;
        return '<button class="slot" data-slot="'+s+'"><span class="si">'+ICON[s]+'</span><span><small>'+n+'</small><b>'+it.n+'</b></span><em>'+own+'</em></button>'; }).join("");
      b.querySelector(".hme").innerHTML='<div class="slots">'+slots+'</div>'+
        '<p class="lbl">경지</p><div class="ladder">'+MR_RANKS.map((r,i)=>'<div class="'+(i===MR.rank?"on":i<MR.rank?"done":i===MR.rank+1?"nx":"")+'"><i></i>'+r.n+'</div>').join("")+'<u style="width:'+(MR.rank/6*100)+'%"></u></div>'+
        (nd?'<div class="mframe req"><h4>'+MR_RANKS[MR.rank+1].n+'에 오르려면</h4>'+nd.map(c=>'<p><span>'+c.t+'</span><span class="v '+(c.ok?"ok":"no")+'">'+c.v+'</span></p>').join("")+'</div>':'<div class="mframe req"><h4>가장 높은 경지</h4></div>');
    } else if (HTAB==="tech"){
      b.innerHTML='<p class="hint2">기법을 배우고 시험을 통과하면 숙련이 올라요. 실전 결과만으로는 오르지 않아요.</p>'+TECH.map(T=>{ const L=techLv(T.k);
        return '<div class="mframe tch"><div class="th"><p><b class="sf">'+T.n+'</b><span>'+T.r+'</span></p><em>'+TLV[L]+'</em></div><span class="pips">'+[1,2,3,4].map(i=>'<i class="'+(i<=L?"f":"")+'"></i>').join("")+'</span>'+
          '<p class="tn">'+techNext(T.k)+'</p><div class="tb"><button class="btn" data-les="'+T.les+'">배우기</button><button class="btn'+(L>=1&&L<3?" ink":"")+'" data-test="'+T.k+'"'+(L>=1?"":" disabled")+'>시험</button></div></div>'; }).join("");
    } else {
      let h='';
      for (let l=1;l<=5;l++){ const op=regOpen(l), ms=masteryOf(l);
        h+='<div class="mframe road'+(op?"":" lock")+'"><p class="rh"><b class="sf">'+(op?MR_REG[l].n:"닫힌 곳")+'</b><span>'+LVN[l]+'</span><em>'+(regDone(l)?"정복":regBeaten(l)+" / 3")+'</em></p>';
        regFoes(l).forEach(f=>{ const s=seal(f.id), st=MR.f[f.id]||{}, fo=foeOpen(f);
          h+='<p class="rf">'+SEALI(s,20)+'<span class="'+(fo?"":"dim")+'">'+(fo?f.n:"???")+'</span><small>'+(s?SEALN[s]+(st.at?' · '+st.at.slice(5).replace("-","/"):''):fo?condText(f,1):'')+'</small><em>'+(st.best?st.best+"점":"")+'</em></p>'; });
        if (regDone(l)) h+='<p class="rm">숙달 · 최근 '+LVN[l]+' 10판 중 S <b>'+ms.s+'</b> / '+ms.n+(ms.s>=7?' · 달성':' · 목표 7')+'</p>';
        h+='</div>';
      }
      b.innerHTML=h;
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
  }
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
      '<p class="lbl">초식 시험</p><div class="ttech">'+TECH.map(T=>{ const L=techLv(T.k); return '<button data-test="'+T.k+'"'+(L>=1?"":" disabled")+'><b class="sf">'+T.n+'</b><small>'+T.r+'</small><em>'+TLV[L]+'</em></button>'; }).join("")+'</div>';
  }
  $("vTrain").addEventListener("click",e=>{
    const b=e.target.closest("[data-tr]"); const te=e.target.closest("[data-test]");
    if (te){ mrTest(te.dataset.test); return; }
    if (!b||b.disabled) return; const k=b.dataset.tr;
    if (k==="learn") tab("Learn");
    if (k==="drill"){ D.test=null; tab("Drill"); const m=b.dataset.mode||"mix"; document.querySelectorAll("#dMode button").forEach(x=>{ if(x.dataset.m===m) x.click(); }); }
    if (k==="miss") mrQuizMiss();
    if (k==="free") mrFree();
  });

  /* ---- 한 수 찾기 (약점 복습 · 고급 초식 시험) ---- */
  const qCells=[];
  (function(){ const b=$("qBoard"); for (let i=0;i<81;i++){ const c=document.createElement("div"); c.className="cell"; c.onclick=()=>qClick(i); b.appendChild(c); qCells.push(c); }
    $("qKeys").innerHTML=[1,2,3,4,5,6,7,8,9].map(d=>'<button data-qd="'+d+'"><b>'+d+'</b></button>').join("");
    $("qKeys").addEventListener("click",e=>{ const b=e.target.closest("[data-qd]"); if(b) qDigit(+b.dataset.qd); }); })();
  function qShow(){
    const Q=MRX.quiz, it=Q.items[Q.i]; if (!it){ return; }
    const g=parse(it.g), cls={}; if (Q.sel>=0) cls[Q.sel]="sel";
    if (Q.reveal){ cls[it.cell]="tgt ring"; }
    const notes = it.adv ? basicCands(g) : null;
    if (Q.okAt!=null){ g[Q.okAt[0]]=Q.okAt[1]; cls[Q.okAt[0]]="tgt"; }
    drawBoard(qCells,{g,given:parse(it.g),notes,cls});
    $("qHead").innerHTML='<button class="mrback2" data-q="back">'+(Q.mode==="test"?"그만하기":"훈련")+'</button><b class="sf">'+Q.title+'</b><span>'+(Q.i+1)+' / '+Q.items.length+'</span>';
    $("qText").innerHTML=Q.msg || (it.adv?'후보가 적혀 있어요. <b>'+it.tech+'</b>으로 후보를 정리하면 정해지는 칸을 찾아 숫자를 넣어 보세요.':'이 판에서 지금 바로 들어갈 수 있는 숫자를 하나 찾아보세요.'+(it.at!=null?'<small>실전 '+fmt(it.at)+'에 '+it.dur+'초 멈췄던 자리</small>':''));
    $("qBtns").innerHTML = Q.okAt!=null||Q.reveal ? '<button class="btn ink" data-q="next">'+(Q.i+1<Q.items.length?"다음":"끝")+'</button>' : '<button class="btn" data-q="show">답 보기</button>';
  }
  function qClick(i){ const Q=MRX.quiz; if(!Q||Q.okAt!=null||Q.reveal) return; const g=parse(Q.items[Q.i].g); if (g[i]) return; Q.sel=i; Q.msg=""; qShow(); }
  function qGood(it,i,d){
    if (it.sol && +it.sol[i]!==d) return false;
    if (i===it.cell && d===it.d) return true;
    if (it.adv) return false;
    const g=parse(it.g), c=basicCands(g); if (!(c[i]&(1<<d))) return false;
    if (SV.pc(c[i])===1) return true;
    return [UNITS[ROW(i)],UNITS[9+COL(i)],UNITS[18+BOX(i)]].some(u=>u.cells.filter(j=>!g[j]&&(c[j]&(1<<d))).length===1);
  }
  function qDigit(d){
    const Q=MRX.quiz; if(!Q||Q.sel<0||Q.okAt!=null||Q.reveal) return; const it=Q.items[Q.i];
    const dt=(performance.now()-Q.t0)/1000;
    if (qGood(it,Q.sel,d)){ Q.okAt=[Q.sel,d]; Q.ok+=(Q.tries?0:1); Q.times.push(dt); Q.msg='<b class="good">맞았어요.</b> '+(it.why||""); SFX.write(); if (it.ref) it.ref.done=1; mrSave(); }
    else { Q.tries++; SFX.wrong(); Q.msg = Q.tries>=2 ? '두 번 틀렸어요. 답을 표시했어요. '+(it.why||"") : '아니에요. 다시 찾아보세요.'; if (Q.tries>=2){ Q.reveal=true; Q.times.push(dt); } }
    qShow();
  }
  $("vQuiz").addEventListener("click",e=>{
    const b=e.target.closest("[data-q]"); if(!b) return; const Q=MRX.quiz; const k=b.dataset.q;
    if (k==="back"){ MRX.quiz=null; tab(Q&&Q.from||"Train"); return; }
    if (k==="show"){ Q.reveal=true; Q.tries=2; Q.times.push((performance.now()-Q.t0)/1000); Q.msg=Q.items[Q.i].why||""; qShow(); return; }
    if (k==="next"){ Q.i++; Q.sel=-1; Q.okAt=null; Q.reveal=false; Q.tries=0; Q.msg=""; Q.t0=performance.now();
      if (Q.i>=Q.items.length) return qDone(); qShow(); return; }
    if (k==="drill"){ D.test=null; tab("Drill"); document.querySelectorAll("#dMode button").forEach(x=>{ if(x.dataset.m===b.dataset.mode) x.click(); }); return; }
    if (k==="retry"){ const f=MRX.foe||mrCurFoe(); mrStart(f,true); return; }
    if (k==="train") { tab("Train"); return; }
  });
  function whyOf(it){
    if (it.adv) return it.tech+"으로 후보를 지우면 "+cellN(it.cell)+"에 "+it.d+"만 남아요.";
    return it.k==="box"?"박스 크로스해칭으로 찾을 수 있었어요." : it.k==="line"?"행·열 찾기로 찾을 수 있었어요." : it.k==="naked"?"그 칸의 행·열·박스에 다른 숫자가 모두 있어요.":"";
  }
  function mrQuiz(o){ MRX.quiz=Object.assign({i:0,sel:-1,okAt:null,reveal:false,tries:0,ok:0,times:[],msg:"",t0:performance.now(),from:"Train"},o); tab("Quiz"); qShow(); }
  function mrQuizMiss(only){
    const list = only ? [only] : MR.miss.filter(m=>!m.done).slice(0,5).concat(MR.miss.filter(m=>m.done)).slice(0,5);
    if (!list.length) return;
    mrQuiz({mode:"miss",title:"놓친 수 다시 풀기",from:only?"Home":"Train",items:list.map(m=>({g:m.g,sol:m.sol,cell:m.cell,d:m.d,k:m.k,adv:m.k==="adv",tech:"후보 정리",at:m.at,dur:m.dur,ref:m,why:whyOf(m)})),single:!!only});
  }
  function qDone(){
    const Q=MRX.quiz;
    if (Q.mode==="test") return testDone(Q.k,Q.ok,Q.items.length,Q.times);
    const it=Q.items[0], dm = it.k==="adv" ? null : it.k;
    $("qText").innerHTML='<b class="sf">'+Q.ok+' / '+Q.items.length+'</b> 맞혔어요.';
    $("qBtns").innerHTML=(dm?'<button class="btn" data-q="drill" data-mode="'+dm+'">60초 훈련 · '+KIND(dm)+'</button>':'')+(Q.single?'<button class="btn ink" data-q="retry">바로 재도전</button>':'<button class="btn ink" data-q="train">훈련으로</button>');
    if (!MR.trainDay || MR.trainDay!==todayStr()){ MR.trainDay=todayStr(); MR.ng+=2; mrSave(); }
  }

  /* ---- 초식 시험 ---- */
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
  function mrTest(k){
    const T=TECH.find(x=>x.k===k); if (techLv(k)<1) return;
    if (T.test==="drill"){
      tab("Drill"); document.querySelectorAll("#dMode button").forEach(x=>{ if(x.dataset.m===k) x.click(); });
      D.test={k,n:0,ok:0,times:[]}; dStart(); D.end=performance.now()+36e5; return;
    }
    $("qText").textContent="문제를 고르는 중이에요…"; tab("Quiz");
    setTimeout(()=>{
      const items=[]; for (let i=0;i<5;i++){ const it=genAdv(k); if (it){ it.tech=T.r; it.why=whyOf(it); items.push(it); } }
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
  function mrRecTop(){
    const f=mrCurFoe(), l=f.l, list=gamesOf(l,10).slice().reverse(), n=list.length;
    const S=list.filter(g=>g.g==="S").length, best=n?Math.max(...list.map(g=>g.s)):0, avg=n?Math.round(list.reduce((a,g)=>a+g.s,0)/n):0;
    const cl=list.filter(g=>g.clean).length, so=list.filter(g=>g.solo).length;
    const sk=skillNow(), c=sk.cur, pv=sk.prev;
    const MET=[["eye","안력",c&&("한 수 중앙값 "+c.mv.toFixed(1)+"초")],["prec","정교",c&&("오답 없이 완주 "+Math.round(c.cl*100)+"%")],["grit","심력",c&&("도움 없이 완주 "+Math.round(c.so*100)+"%")],["chain","연환",c&&("이어서 찾은 비율 "+Math.round(c.ch*100)+"%")]];
    let wk="";
    if (c&&pv){ const d=MET.map(m=>[m[1],c[m[0]]-pv[m[0]]]).sort((a,b)=>b[1]-a[1]); wk='<p class="wk"><span>이번 주 가장 좋아진 것</span><b>'+d[0][0]+' '+(d[0][1]>=0?"+":"")+d[0][1]+'</b></p><p class="wk"><span>아직 부족한 것</span><b>'+d[3][0]+' '+(d[3][1]>=0?"+":"")+d[3][1]+'</b></p>'; }
    return '<div class="mframe rtop"><p class="k">'+LVN[l]+' S등급 도전</p><p class="big sf">최근 '+n+'판 중 S <b>'+S+'</b>회</p>'+
      (n?'<div class="rgrid"><p><span>최고 점수</span><b>'+best+'점</b></p><p><span>최근 평균</span><b>'+avg+'점</b></p><p><span>오답 없이 완주</span><b>'+cl+' / '+n+'</b></p><p><span>힌트 없이 완주</span><b>'+so+' / '+n+'</b></p></div>'+chartSvg(list):'<p class="d">'+LVN[l]+' 실전을 풀면 여기에 기록이 쌓여요.</p>')+wk+'</div>'+
      '<p class="lbl">실력 분석 <b>'+LVN[sk.l]+' 기준'+(c?' · 최근 '+c.n+'판':'')+'</b></p><div class="mframe skl">'+
      MET.map(m=>'<p><span class="sf">'+m[1]+'</span><small>'+(m[2]||"측정 중 · "+Math.min(5,gamesOf(sk.l,15).length)+" / 5판")+'</small><b>'+(c?c[m[0]]:"–")+(c&&pv?'<i>'+(c[m[0]]-pv[m[0]]>=0?"+":"")+(c[m[0]]-pv[m[0]])+'</i>':'')+'</b></p>').join("")+'</div><p class="lbl">전체 기록</p>';
  }

  /* ---- 실전 머리 ---- */
  let PBX={foe:null,pose:0};
  function mrPlayHead(){
    const band=$("mrBand"); if(!band) return;
    if (!isMR()) return;
    const f=MRX.foe, free=P.casual;
    const empties=P.puz?P.puz.filter(v=>!v).length:1, filled=P.puz?P.val.filter((v,i)=>v&&!P.puz[i]).length:0, left=empties-filled;
    const pose = left<=10 ? 1 : 0;
    if (free || !f){ band.className="mrband free"; if (PBX.foe!=="free"){ band.innerHTML='<div class="bt"><b class="sf">자유 연습</b><span>'+LVN[P.level]+' · 기록에 남지 않아요</span></div>'; PBX.foe="free"; } return; }
    if (PBX.foe!==f.id || PBX.pose!==pose){
      band.className="mrband";
      band.innerHTML='<canvas class="bp"></canvas><div class="bt"><b class="sf">'+f.n+'</b><span>'+condText(f)+'</span><div class="bg"><i></i></div><div class="bk"><i></i></div></div><div class="bl"><b></b><small>남은 칸</small></div>';
      requestAnimationFrame(()=>portrait(band.querySelector(".bp"),f.lk,{flip:1,lean:pose?-.08:0,rim:pose?"#8d3931":"#6f6b63"}));
      PBX.foe=f.id; PBX.pose=pose;
    }
    band.querySelector(".bg i").style.width=(filled/empties*100).toFixed(1)+"%";
    band.querySelector(".bl b").textContent=left;
    const k=Math.min(1,P.sec/parNow()); const bk=band.querySelector(".bk");
    bk.hidden=!!opts.hideTime; bk.querySelector("i").style.width=(k*100).toFixed(1)+"%"; bk.querySelector("i").style.opacity=(.35+k*.5).toFixed(2);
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
  function mrRankUp(from,to,cb){
    const o=$("evo");
    o.innerHTML='<div class="mrup"><p class="k">경지 상승</p><div class="sealbig">'+SEAL(MR_RANKS[to].n,"big")+'</div><p class="from">'+MR_RANKS[from].n+' → <b class="sf">'+MR_RANKS[to].n+'</b></p>'+
      (MR_RANKS[to+1]?'<p class="nx">다음 경지 · '+MR_RANKS[to+1].n+'</p>':'')+'<button class="btn ink" data-e="ok">확인</button></div>';
    o.className="evo mr"; o.hidden=false;
    setTimeout(()=>{ SFX.stamp&&SFX.stamp(); buzz([30,50,30]); },700);
    const done=e=>{ if(!e.target.closest("[data-e]")) return; e.stopPropagation(); o.removeEventListener("click",done,true); o.hidden=true; o.className="evo"; cb&&cb(); };
    o.addEventListener("click",done,true);
  }
  function mrShowResult(sc,g){
    MRX.lastRes={sc,g};
    const f=g.f, L=g.L, reg=MR_REG[L];
    const head='<div class="mr-h"><span class="sf">'+(f?f.n:LVN[L])+'</span><span>'+(opts.hideTime?'':fmt(P.sec)+' <small>/ 기준 '+fmt(sc.par)+'</small>')+'</span></div>';
    const grade='<div class="mr-g"><div class="mgrade g-'+sc.grade+'"><b class="sf">'+sc.grade+'</b></div><div><p class="sc"><b class="sf" id="resNum">0</b><small>점</small></p><p class="br">시간 '+sc.time+' · 정확 '+sc.acc+' · 혼자 힘 '+sc.ind+'</p></div></div>';
    const ng = g.hollow ? '<p class="mnote">숫자를 너무 빠르게 채운 판이라 내공에 넣지 않았어요.</p>' : '<div class="mrow"><span class="k">내공</span><span class="v up">+'+g.gain+'년</span></div><p class="mnote">'+g.parts.map(p=>p[0]+' '+p[1]).join(" · ")+'</p>';
    const rep='<button class="replink" data-r="report">이번 판 분석 보기</button>';
    let body="", btns="";
    if (f && g.win && g.first){
      const it=ITEMS[g.item];
      body='<p class="vict sf">승리</p>'+grade+'<div class="mev r"><span><b class="sf">'+f.n+'</b>'+josa(f.n,"을","를").slice(-1)+' 꺾었다</span></div>'+
        '<div class="loot"><span class="li">'+ICON[it.s]+'</span><div><small>얻은 장비 · '+SLOTS.find(x=>x[0]===it.s)[1]+'</small><b class="sf">'+it.n+'</b></div></div>'+
        (g.opened?'<div class="mev"><span><b class="sf">'+MR_REG[g.opened].n+'</b> 열림</span><small>'+LVN[g.opened]+'</small></div>':'')+ng+rep;
      btns='<div class="mbtns one"><button class="btn ink" data-r="wear">착용하고 다음 상대 보기</button></div><div class="mbtns2"><button data-r="home">착용하지 않고 홈으로</button></div>';
    } else if (f && !seal(f.id)){
      const k=g.key;
      body=head+grade+'<p class="gap">'+condGap(f,sc,g.game)+'</p>'+
        (k?'<div class="moment"><p class="k">이번 판의 결정적인 순간</p><p>'+(opts.hideTime?'':fmt(k.at)+'에 ')+k.dur+'초 멈췄던 자리에 <b>'+KIND(k.k)+'</b>로 찾을 수 있는 수가 있었어요.</p></div>':'')+
        '<p class="res-tip">'+tipFor(sc)+'</p>'+ng+rep;
      btns='<div class="mbtns">'+(k?'<button class="btn" data-r="miss">놓친 한 수 다시 풀기</button>':'<button class="btn" data-r="home">홈으로</button>')+'<button class="btn ink" data-r="retry">바로 재도전</button></div>'+(k?'<div class="mbtns2"><button data-r="home">홈으로</button></div>':'');
    } else {
      const st=f?MR.f[f.id]:null, prev=gamesOf(L,11).slice(1), med=prev.length?prev.map(x=>x.s).sort((a,b)=>a-b)[(prev.length/2)|0]:null;
      body=head+grade+
        (g.newSeal?'<div class="mev r">'+SEALI(g.newSeal,20)+'<span>인장 · <b class="sf">'+SEALN[g.newSeal]+'</b></span></div>':'')+
        '<div class="cmp">'+(st&&st.best===sc.total&&st.n>1?'<p><span>개인 기록</span><b>경신</b></p>':'')+(med!=null?'<p><span>최근 '+LVN[L]+' 중앙값</span><b>'+med+'점 <i>'+(sc.total-med>=0?"+":"")+(sc.total-med)+'</i></b></p>':'')+
        (regDone(L)?'<p><span>숙달</span><b>최근 10판 중 S '+masteryOf(L).s+'</b></p>':'')+'</div>'+
        (g.win?'':'<p class="gap">'+(f?condGap(f,sc,g.game):"")+'</p>')+ng+rep;
      btns='<div class="mbtns"><button class="btn" data-r="home">홈으로</button><button class="btn ink" data-r="retry">다음 판</button></div>';
    }
    $("resBody").className="card res mrres";
    $("resBody").innerHTML=body+btns+'<div class="mbtns2"><button data-r="close">판 다시 보기</button></div>';
    $("result").hidden=false;
    const t0=performance.now(), end=sc.total;
    (function up(){ const p=Math.min(1,(performance.now()-t0)/800); const el=$("resNum"); if(!el) return; el.textContent=Math.round(end*(1-Math.pow(1-p,3))); if(p<1) requestAnimationFrame(up); })();
  }
  $("result").addEventListener("click",e=>{
    if (!isMR() || !MRX.lastRes || $("resBody").className.indexOf("mrres")<0) return;
    const a=e.target.closest("[data-r]"); if(!a) return; const k=a.dataset.r, g=MRX.lastRes.g;
    if (k==="report"||k==="close") return;   // 기본 동작
    e.stopPropagation(); closeResult();
    if (k==="home") tab("Home");
    if (k==="wear"){ const it=ITEMS[g.item]; MR.eq[it.s]=g.item; mrSave(); tab("Home"); }
    if (k==="retry"){ const f=g.f||mrCurFoe(); mrStart(f,true); }
    if (k==="miss" && g.key) mrQuizMiss(g.key);
  },true);

  /* ---- 이름 맞추기 ---- */
  function mrNames(){
    if (!isMR()) return;
    let ch=false; TECH.forEach(T=>{ const les=LESSONS[T.les]; if (les && !les.mr){ les.mr=1; les.name=T.n+" · "+les.name; ch=true; } });
    if (ch){ try{ toc(); $("lTitle").textContent=LESSONS[L.idx].name; }catch(e){} }
    const dm={box:"십자베기",line:"일자베기",naked:"일점돌파"}; document.querySelectorAll("#dMode button").forEach(b=>{ if (dm[b.dataset.m]) b.textContent=dm[b.dataset.m]; });
  }
  $("mrBack").onclick=()=>tab("Home");

