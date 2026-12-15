  /* ================= 탭·키보드 ================= */
  // PC 배치: 넓은 화면 + 마우스. 창을 줄이면 휴대폰 배치로 돌아가요
  const PCQ=matchMedia("(min-width:1100px) and (hover:hover) and (pointer:fine)");
  let CURTAB="Home";
  function applyPC(){ document.documentElement.classList.toggle("pc",PCQ.matches); }
  applyPC();
  PCQ.addEventListener("change",()=>{ applyPC(); if (isMR() && CURTAB!=="Play") tab(CURTAB); window.dispatchEvent(new Event("resize")); });
  // PC에서 홈 밖의 화면 뒤에 지금 지역 풍경을 흐리게 깔아요
  let PCBG=null;
  function pcBg(w){
    const on=isMR() && PCQ.matches && w!=="Home";
    let cv=$("pcbg");
    if (!on){ if (PCBG) PCBG.stop(); if (cv) cv.hidden=true; return; }
    if (!cv){ cv=document.createElement("canvas"); cv.id="pcbg"; document.body.insertBefore(cv,document.body.firstChild); }
    cv.hidden=false; if (!PCBG) PCBG=mrScene(cv,"bg");
    const f=(MRX.foe&&!MRX.free)?MRX.foe:mrCurFoe(); PCBG.set({region:f.l,rank:MR.rank,me:lookOfMe()}); PCBG.start();
  }
  function tab(w){
    CURTAB=w; setTimeout(()=>pcBg(w),0);
    closeSheet();
    if (w!=="Drill"){ D.test=null; document.body.classList.remove("dtest"); if ($("dTitle")) $("dTitle").textContent="60초 훈련"; }
    ["Home","Play","Learn","Drill","Rec","Hero","Train","Quiz"].forEach(k=>{ $("v"+k).hidden = k!==w; $("t"+k).classList.toggle("on",k===w); });
    const nv={Learn:"Train",Drill:"Train",Quiz:"Train"}[w]||w;
    document.querySelectorAll("#mnav button").forEach(b=>b.classList.toggle("on",b.dataset.t===nv));
    if (w==="Train") mrTrain();
    if (w==="Learn"||w==="Drill") mrNames();
    if (w==="Play"||w==="Quiz") $("mnav").dataset.hide=1; else delete $("mnav").dataset.hide;
    if (HUB && w!=="Home") HUB.stop();
    if (HERO && w!=="Hero") HERO.stop();
    if (w==="Hero"){ if (isMR()) mrHero(); else return tab("Home"); }
    if (w==="Play") mrPlayHead();
    if (isMR() && w!=="Home") scrollTo(0,0);
    if (w==="Home") renderHome();
    if (w==="Play") try{ petPaint(); }catch(e){}
    if (w==="Rec") renderRec();
    if (w==="Drill"){ renderDBest(); if(!D.on){ dShow(); dIdle(); } }
  }
  try{ petPaint(); }catch(e){ console.warn(e); }
  syInit().catch(e=>console.warn(e));
  document.querySelectorAll("#mnav button").forEach(b=>b.onclick=()=>tab(b.dataset.t));
  $("tHome").onclick=()=>tab("Home"); $("tTrain").onclick=()=>tab("Train"); $("tQuiz").onclick=()=>tab("Quiz"); $("tHero").onclick=()=>tab("Hero"); $("tPlay").onclick=()=>tab("Play"); $("tLearn").onclick=()=>tab("Learn"); $("tDrill").onclick=()=>tab("Drill"); $("tRec").onclick=()=>tab("Rec");
  $("bDaily").onclick=startDaily;

  // 한글 입력 상태(key="Process")나 숫자패드(NumLock 꺼짐)에서도 숫자를 인식하도록 code 기준으로 판단
  function keyDigit(e){
    const m=/^(Digit|Numpad)([1-9])$/.exec(e.code||"");
    if (m) return +m[2];
    return /^[1-9]$/.test(e.key) ? +e.key : 0;
  }
  function keyZero(e){ return e.code==="Digit0"||e.code==="Numpad0"||e.key==="0"; }
  document.addEventListener("keydown",e=>{
    if (e.code==="Backquote" && !e.ctrlKey && !e.metaKey && !e.altKey){ e.preventDefault(); if (BX.edit) bxEndEdit(true); toggleBoss(); return; }
    if (!$("boss").hidden){ bossKey(e); return; }
    const k=e.key, kd=keyDigit(e);
    if (!$("report").hidden){ if(k==="Escape") closeReport(); return; }
    if (!$("promo").hidden) return;
    if (document.body.classList.contains("sheet-open") && k==="Escape"){ closeSheet(); return; }
    if (!$("vDrill").hidden){
      if (kd){ e.preventDefault(); return dDigit(kd); }
      if (k==="Enter" && !D.on){ e.preventDefault(); return dStart(); }
      return;
    }
    if (!$("vLearn").hidden){ if(kd&&LESSONS[L.idx].id==="naked") lDigit(kd); return; }
    if ($("vPlay").hidden) return;
    if (e.metaKey||e.ctrlKey){ if(k==="z"){ e.preventDefault(); undo(); } return; }
    if (kd){ e.preventDefault(); return press(kd); }
    if (k==="Backspace"||k==="Delete"||e.code==="NumpadDecimal"||keyZero(e)){ e.preventDefault(); return erase(); }
    if (e.code==="KeyN"){ P.note=!P.note; return draw(); }
    if (e.code==="KeyH") return $("bHint").click();
    if (e.code==="KeyR" && !e.metaKey && !e.ctrlKey) return newGame();
    if (k==="Enter" && P.over){ e.preventDefault(); return newGame(); }
    if (k==="Escape" && !$("result").hidden) return closeResult();
    if (k==="Escape" && !$("report").hidden) return closeReport();
    if (k===" "){ e.preventDefault(); return pause(); }
    if (k==="Escape"){ P.sel=-1; P.fd=0; return draw(); }
    const mv={ArrowUp:-9,ArrowDown:9,ArrowLeft:-1,ArrowRight:1}[k];
    if (mv!==undefined && !P.over && !P.paused){
      e.preventDefault(); let i=P.sel<0?40:P.sel;
      if (mv===-1&&COL(i)===0) i+=8; else if (mv===1&&COL(i)===8) i-=8; else i=(i+mv+81)%81;
      P.sel=i; if(P.val[i]) P.fd=P.val[i]; draw();
    }
  });

  ensureRating(); ST.set("rec",rec); renderChip();
  $("rchip").onclick=()=>tab("Home");
  applySkin(); applyOffice(); ensureCnt(); checkAch(true); ST.set("rec",rec);
  if (load()) draw(); else newGame(1);
  tab("Home");
  open(0);
  if (location.hash==="#dev") window.__mr={portrait,Fig,FOES,ITEMS,MR_RANKS,isMastered,mrRankCan,lossCause,masteryOf,regDone,peakOf,costIf};
}
