  /* ================= 잉크 친구 ================= */
  const PET_STAGES=[
    {n:"방울", d:"책상 위에 떨어진 잉크 한 방울. 아직은 눈만 깜빡여요."},
    {n:"꼬물이", d:"다리가 나고 머리에 잉크 더듬이가 생겼어요."},
    {n:"펜촉이", d:"펜촉 모자를 쓰고 연필을 챙겼어요. 이어서 풀면 신나해요."},
    {n:"형광이", d:"헤드폰을 끼고 형광펜을 들었어요. 판을 읽는 눈이 빨라졌어요."},
    {n:"잉크고래", d:"잉크가 모여 고래가 됐어요. 숨 쉴 때마다 별이 뿜어져 나와요."}
  ];
  const PK="#24263a", PW="#ffffff", PY="#ffd84d", PB="#4f6bff", PP="#ff8fa3";
  function petFace(m,ex1,ex2,ey,s){
    s=s||1;
    const eye=x=>{
      if (m==="happy"||m==="cheer") return '<path d="M'+(x-4.6*s)+' '+(ey+1.6*s)+' Q'+x+' '+(ey-4.4*s)+' '+(x+4.6*s)+' '+(ey+1.6*s)+'" stroke="'+PW+'" stroke-width="'+(2.6*s)+'" fill="none" stroke-linecap="round"/>';
      if (m==="sleep") return '<path d="M'+(x-4.4*s)+' '+ey+' Q'+x+' '+(ey+3*s)+' '+(x+4.4*s)+' '+ey+'" stroke="'+PW+'" stroke-width="'+(2.4*s)+'" fill="none" stroke-linecap="round"/>';
      if (m==="focus") return '<g class="pe"><ellipse cx="'+x+'" cy="'+ey+'" rx="'+(4.4*s)+'" ry="'+(3.4*s)+'" fill="'+PW+'"/><circle cx="'+(x+1*s)+'" cy="'+(ey+.4*s)+'" r="'+(2.2*s)+'" fill="'+PK+'"/></g>';
      return '<g class="pe"><ellipse cx="'+x+'" cy="'+ey+'" rx="'+(4.6*s)+'" ry="'+(5.4*s)+'" fill="'+PW+'"/><circle cx="'+(x+.8*s)+'" cy="'+(ey+.6*s)+'" r="'+(2.9*s)+'" fill="'+PK+'"/><circle cx="'+(x+1.9*s)+'" cy="'+(ey-1*s)+'" r="'+(1.1*s)+'" fill="'+PW+'"/></g>';
    };
    const mx=(ex1+ex2)/2, my=ey+8.5*s;
    let mouth;
    if (m==="cheer") mouth='<path d="M'+(mx-4.4*s)+' '+(my-1.2*s)+' Q'+mx+' '+(my+6.5*s)+' '+(mx+4.4*s)+' '+(my-1.2*s)+' Z" fill="'+PP+'"/>';
    else if (m==="sleep") mouth='<circle cx="'+mx+'" cy="'+(my+.5*s)+'" r="'+(1.5*s)+'" fill="'+PW+'" opacity=".8"/>';
    else if (m==="focus") mouth='<path d="M'+(mx-2.6*s)+' '+my+' h'+(5.2*s)+'" stroke="'+PW+'" stroke-width="'+(1.8*s)+'" stroke-linecap="round"/>';
    else mouth='<path d="M'+(mx-3.2*s)+' '+(my-.8*s)+' Q'+mx+' '+(my+3*s)+' '+(mx+3.2*s)+' '+(my-.8*s)+'" stroke="'+PW+'" stroke-width="'+(1.8*s)+'" fill="none" stroke-linecap="round"/>';
    const blush='<ellipse cx="'+(ex1-5*s)+'" cy="'+(ey+6*s)+'" rx="'+(3*s)+'" ry="'+(1.7*s)+'" fill="'+PP+'" opacity="'+(m==="happy"||m==="cheer"?.9:.45)+'"/><ellipse cx="'+(ex2+5*s)+'" cy="'+(ey+6*s)+'" rx="'+(3*s)+'" ry="'+(1.7*s)+'" fill="'+PP+'" opacity="'+(m==="happy"||m==="cheer"?.9:.45)+'"/>';
    return '<g class="pf">'+blush+eye(ex1)+eye(ex2)+mouth+'</g>';
  }
  const shine=(d)=>'<path d="'+d+'" stroke="'+PW+'" stroke-width="3" fill="none" stroke-linecap="round" opacity=".38"/>';
  const drop=(y,w,h)=>{ // 물방울 몸통: 꼭대기 y, 반너비 w, 높이 h
    const b=y+h; return 'M60 '+y+' C'+(60+w*.3)+' '+(y+h*.22)+' '+(60+w)+' '+(y+h*.45)+' '+(60+w)+' '+(y+h*.68)+' C'+(60+w)+' '+(b-h*.1)+' '+(60+w*.55)+' '+b+' 60 '+b+' C'+(60-w*.55)+' '+b+' '+(60-w)+' '+(b-h*.1)+' '+(60-w)+' '+(y+h*.68)+' C'+(60-w)+' '+(y+h*.45)+' '+(60-w*.3)+' '+(y+h*.22)+' 60 '+y+' Z'; };
  function petSVG(stage,mood,size){
    mood=mood||"idle";
    let body="", face="", extra="";
    const shadow=(w)=>'<ellipse cx="60" cy="104" rx="'+w+'" ry="4.5" fill="'+PK+'" opacity=".12"/>';
    if (stage===0){
      body=shadow(24)+'<path fill="'+PK+'" d="'+drop(26,25,74)+'"/>'+shine("M44 66 C43 59 46 53 51 49");
      face=petFace(mood,51,69,74,1.15);
    } else if (stage===1){
      body=shadow(26)+
        '<path d="M60 26 C58 16 64 10 71 12 C76 14 76 20 72 22" stroke="'+PK+'" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="72" cy="22" r="3.6" fill="'+PB+'"/>'+
        '<rect x="44" y="92" width="10" height="11" rx="5" fill="'+PK+'"/><rect x="66" y="92" width="10" height="11" rx="5" fill="'+PK+'"/>'+
        '<path fill="'+PK+'" d="'+drop(24,27,74)+'"/>'+shine("M42 64 C41 57 44 51 49 47")+
        '<path d="M34 72 C28 72 25 68 24 63" stroke="'+PK+'" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M86 72 C92 71 95 67 96 62" stroke="'+PK+'" stroke-width="5" fill="none" stroke-linecap="round"/>';
      face=petFace(mood,51,69,70,1.15);
    } else if (stage===2){
      body=shadow(28)+
        '<rect x="43" y="92" width="11" height="12" rx="5.5" fill="'+PK+'"/><rect x="66" y="92" width="11" height="12" rx="5.5" fill="'+PK+'"/>'+
        '<path fill="'+PK+'" d="M60 30 C78 30 89 46 89 66 C89 86 77 98 60 98 C43 98 31 86 31 66 C31 46 42 30 60 30 Z"/>'+shine("M40 58 C40 50 44 44 50 40")+
        // 펜촉 모자
        '<path d="M44 34 L60 6 L76 34 C70 38 50 38 44 34 Z" fill="'+PY+'"/><path d="M60 12 V30" stroke="'+PK+'" stroke-width="1.8"/><circle cx="60" cy="27" r="2.6" fill="'+PK+'"/><path d="M44 34 C50 38 70 38 76 34" stroke="#e0b52c" stroke-width="2" fill="none"/>'+
        // 연필
        '<path d="M88 74 C95 72 99 66 100 60" stroke="'+PK+'" stroke-width="5.4" fill="none" stroke-linecap="round"/>'+
        '<g transform="rotate(18 104 48)"><rect x="100" y="26" width="8" height="32" rx="1.5" fill="'+PY+'"/><rect x="100" y="22" width="8" height="6" rx="2" fill="'+PP+'"/><path d="M100 58 L104 66 L108 58 Z" fill="#f2d6b0"/><path d="M103 63 L104 66 L105 63 Z" fill="'+PK+'"/></g>'+
        '<path d="M32 74 C26 74 23 70 22 65" stroke="'+PK+'" stroke-width="5.4" fill="none" stroke-linecap="round"/>';
      face=petFace(mood,51,69,62,1.15);
    } else if (stage===3){
      body=shadow(30)+
        '<rect x="42" y="93" width="12" height="12" rx="6" fill="'+PK+'"/><rect x="66" y="93" width="12" height="12" rx="6" fill="'+PK+'"/>'+
        '<path fill="'+PK+'" d="M60 22 C80 22 92 40 92 62 C92 86 79 99 60 99 C41 99 28 86 28 62 C28 40 40 22 60 22 Z"/>'+shine("M38 54 C38 45 42 38 49 33")+
        // 목도리
        '<path d="M32 76 C46 84 74 84 88 76 L88 84 C74 92 46 92 32 84 Z" fill="'+PY+'"/><rect x="70" y="84" width="9" height="15" rx="3" fill="'+PY+'"/>'+
        // 헤드폰
        '<path d="M30 54 C30 30 90 30 90 54" stroke="'+PB+'" stroke-width="5" fill="none" stroke-linecap="round"/>'+
        '<rect x="22" y="46" width="12" height="20" rx="6" fill="'+PB+'"/><rect x="86" y="46" width="12" height="20" rx="6" fill="'+PB+'"/>'+
        // 형광펜
        '<path d="M90 82 C97 80 101 74 102 68" stroke="'+PK+'" stroke-width="5.6" fill="none" stroke-linecap="round"/>'+
        '<g transform="rotate(-24 104 54)"><rect x="99" y="38" width="11" height="26" rx="3" fill="#b8ff3d"/><rect x="99" y="32" width="11" height="8" rx="2" fill="'+PK+'"/><path d="M100 64 h9 l-2 6 h-5 Z" fill="#9adf1f"/></g>';
      face=petFace(mood,50,70,57,1.1);
    } else {
      body='<ellipse cx="62" cy="106" rx="34" ry="4.5" fill="'+PK+'" opacity=".1"/>'+
        // 물기둥 별
        '<path d="M60 22 C58 14 54 10 48 8 M60 22 C62 14 66 10 72 8 M60 22 V8" stroke="'+PB+'" stroke-width="3.4" fill="none" stroke-linecap="round"/>'+
        '<path d="M60 0 l2.2 4.6 5 .7 -3.6 3.5 .9 5 -4.5 -2.4 -4.5 2.4 .9 -5 -3.6 -3.5 5 -.7 Z" fill="'+PY+'" transform="translate(0 -1) scale(.95) translate(3 0)"/>'+
        // 꼬리
        '<path fill="'+PK+'" d="M94 70 C104 62 110 52 116 50 C116 58 112 64 106 66 C112 68 116 74 116 80 C108 78 102 76 96 80 Z"/>'+
        // 몸
        '<path fill="'+PK+'" d="M10 66 C10 40 34 24 60 24 C86 24 102 44 100 66 C98 88 80 98 56 98 C30 98 10 90 10 66 Z"/>'+
        '<path fill="#dfe4ff" d="M18 74 C28 88 50 92 70 90 C60 96 44 97 32 92 C24 88 19 82 18 74 Z" opacity=".9"/>'+
        '<path d="M26 80 C34 86 46 88 58 88" stroke="'+PK+'" stroke-width="1.2" opacity=".25" fill="none"/>'+
        shine("M22 50 C26 40 34 33 44 30")+
        // 지느러미
        '<path fill="'+PK+'" d="M48 90 C46 100 40 106 32 106 C36 100 38 94 40 90 Z"/>';
      face=petFace(mood,38,62,58,1.2);
    }
    if (mood==="sleep") extra='<g class="zz" fill="'+PK+'" font-family="Gothic A1,sans-serif" font-weight="800"><text x="88" y="20" font-size="12">z</text><text x="98" y="10" font-size="9">z</text></g>';
    if (mood==="cheer") extra='<g class="sp"><path d="M16 30 l2 4.4 4.4 2 -4.4 2 -2 4.4 -2 -4.4 -4.4 -2 4.4 -2 Z" fill="'+PY+'"/><path d="M104 20 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6 Z" fill="'+PB+'"/><circle cx="12" cy="56" r="2.2" fill="'+PP+'"/><circle cx="110" cy="46" r="2.4" fill="'+PY+'"/></g>';
    return '<svg class="pet s'+stage+' m-'+mood+'" viewBox="0 0 120 112" width="'+(size||120)+'" height="'+Math.round((size||120)*112/120)+'" aria-hidden="true"><g class="pb">'+body+face+'</g>'+extra+'</svg>';
  }

  /* ---- 성장: 경험치·능력치·진화 ---- */
  const PSTAT=[["eye","눈썰미","크로스해칭으로 수를 찾는 속도"],["grit","끈기","막혀 있던 시간이 짧을수록"],["prec","정밀","틀린 숫자 없이 끝낼수록"],["chain","연쇄","넣은 숫자 주변을 이어서 풀수록"]];
  const xpAt=L=>Math.round(80*Math.pow(L-1,1.6));
  function petLevel(xp){ let L=1; while (xpAt(L+1)<=xp) L++; return L; }
  const EVO=[
    null,
    {lv:3,  need:[["n2",1,"보통 1판 완성"]]},
    {lv:8,  need:[["a2",3,"보통 A 이상 3판"]]},
    {lv:14, need:[["s2",1,"보통 S 1판"],["avg",50,"능력치 평균 50"]]},
    {lv:25, need:[["a3",3,"어려움 A 이상 3판"],["min",65,"모든 능력치 65"]]}
  ];
  function petLoad(){
    let p=ST.get("pet",null);
    if (!p){
      const hist=rec.hist||[];
      const tot=[1,2,3,4,5].reduce((a,l)=>a+((rec[l]||{}).pts||0),0);
      p={name:"",xp:Math.round(tot/10),n:0,stats:{eye:30,grit:30,prec:30,chain:20},cnt:{n2:(rec[2]||{}).n||0,a2:0,s2:0,a3:0},stage:0,born:Date.now()};
      hist.forEach(h=>{ if(h.l===2&&(h.g==="A"||h.g==="S")) p.cnt.a2++; if(h.l===2&&h.g==="S") p.cnt.s2++; if(h.l===3&&(h.g==="A"||h.g==="S")) p.cnt.a3++; });
      const lr=ST.get("lastReport",null);
      if (lr && lr.log) try{ const s=petMeasure(lr); if(s) p.stats=s; }catch(e){}
      p.stage=petCanStage(p);
      ST.set("pet",p);
    }
    return p;
  }
  let PET=null;
  function petMeasure(R){
    const A=analyze(R), D=deepAnalyze(R,A);
    const bx=A.tech.box, t=bx&&bx.n?bx.sum/bx.n:30;
    const stall=(A.stalls||[]).reduce((a,s)=>a+(s.dur||0),0)/Math.max(1,R.sec);
    const rev=R.rev||0, self=Math.max(0,(R.mis||0)-rev);
    const cl=v=>Math.max(0,Math.min(100,Math.round(v)));
    return {eye:cl((30-t)/24*100), grit:cl((.6-stall)/.6*100), prec:cl(100-rev*40-self*15), chain:cl(D.chainRate*200)};
  }
  function petCond(p,k){ const s=p.stats, v=Object.values(s); return k==="avg"?v.reduce((a,b)=>a+b,0)/v.length : k==="min"?Math.min(...v) : (p.cnt[k]||0); }
  function petCanStage(p){
    let st=0; const L=petLevel(p.xp);
    for (let k=1;k<EVO.length;k++){ const e=EVO[k]; if (L>=e.lv && e.need.every(n=>petCond(p,n[0])>=n[1])) st=k; else break; }
    return st;
  }
  // 실전 한 판이 끝났을 때
  function petAfterGame(sc,R){
    const p=PET=petLoad(), before={xp:p.xp,L:petLevel(p.xp),stage:p.stage,stats:{...p.stats}};
    const gain=Math.round(sc.points/10);
    p.xp+=gain; p.n++;
    if (P.level===2){ p.cnt.n2++; if(sc.grade==="A"||sc.grade==="S") p.cnt.a2++; if(sc.grade==="S") p.cnt.s2++; }
    if (P.level===3 && (sc.grade==="A"||sc.grade==="S")) p.cnt.a3++;
    let m=null; try{ m=petMeasure(R); }catch(e){}
    if (m){ const w=P.level===1?.15:.3; PSTAT.forEach(([k])=>p.stats[k]=Math.round(p.stats[k]*(1-w)+m[k]*w)); }
    const ns=petCanStage(p); const evolved = ns>p.stage; if (evolved) p.stage=ns;
    ST.set("pet",p);
    return {before, gain, L:petLevel(p.xp), evolved, stage:p.stage, stats:{...p.stats}};
  }
  const petName=p=>(p.name||PET_STAGES[p.stage].n);
  function petNext(p){
    const e=EVO[p.stage+1]; if(!e) return null;
    const L=petLevel(p.xp);
    return [{t:"레벨 "+e.lv, ok:L>=e.lv, v:"Lv "+L}].concat(e.need.map(n=>{ const v=petCond(p,n[0]); return {t:n[2], ok:v>=n[1], v:(n[0]==="avg"||n[0]==="min"?Math.round(v):v)+" / "+n[1]}; }));
  }

  /* ---- 방 ---- */
  function roomSVG(stage){
    let g='';
    // 벽 소품
    if (stage>=4){ // 창문
      g+='<rect x="214" y="16" width="86" height="70" rx="8" fill="#2b3170"/><rect x="214" y="16" width="86" height="70" rx="8" fill="none" stroke="#fff" stroke-width="5"/><path d="M257 16 V86 M214 51 H300" stroke="#fff" stroke-width="4"/>';
      g+='<circle cx="282" cy="34" r="8" fill="#ffe9a8"/><circle cx="285" cy="31" r="7" fill="#2b3170"/>';
      [[228,28],[242,40],[232,66],[270,70],[288,62],[248,26]].forEach(([x,y],k)=>g+='<circle cx="'+x+'" cy="'+y+'" r="'+(k%2?1.4:1)+'" fill="#fff"/>');
    }
    if (stage>=2){ // 포스트잇
      g+='<g transform="rotate(-6 56 44)"><rect x="34" y="22" width="40" height="40" rx="3" fill="#ffe36b"/><text x="54" y="52" text-anchor="middle" font-family="Schibsted Grotesk,sans-serif" font-weight="700" font-size="24" fill="#24263a">9</text></g>';
      g+='<g transform="rotate(5 98 56)"><rect x="80" y="36" width="36" height="36" rx="3" fill="#ffb3c1"/><path d="M89 55 l6 6 l12 -13" stroke="#24263a" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>';
      g+='<g transform="rotate(-3 60 92)"><rect x="44" y="74" width="34" height="34" rx="3" fill="#b9c6ff"/><path d="M50 85.3 h22 M50 96.6 h22 M55.3 80 v22 M66.6 80 v22" stroke="#24263a" stroke-width="1.4" opacity=".6"/></g>';
      g+='<circle cx="54" cy="25" r="2.4" fill="#e04b4b"/><circle cx="98" cy="38" r="2.4" fill="#3d5bff"/>';
    }
    if (stage>=3){ // 스탠드 조명
      g+='<path d="M252 150 L228 176 L300 176 Z" fill="#ffe36b" opacity=".0"/>';
      g+='<path d="M246 98 L214 150 L280 150 Z" fill="#fff3b0" opacity=".55"/>';
      g+='<rect x="262" y="142" width="34" height="8" rx="4" fill="#24263a"/><path d="M279 142 L286 112 L262 96" stroke="#24263a" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
      g+='<path d="M236 86 C240 76 258 78 266 90 L248 104 Z" fill="#24263a"/><circle cx="246" cy="98" r="4" fill="#ffe36b"/>';
    }
    if (stage>=1){ // 화분
      g+='<path d="M26 120 C20 104 22 92 30 84 C34 96 34 108 32 120 Z" fill="#36b37e"/><path d="M34 120 C36 100 44 88 56 84 C54 98 46 110 38 120 Z" fill="#4fcf95"/><path d="M30 120 C26 112 18 106 10 106 C14 114 20 120 28 122 Z" fill="#2c9a6a"/>';
      g+='<path d="M18 120 H50 L46 150 H22 Z" fill="#ff8f6b"/><rect x="16" y="118" width="36" height="7" rx="3" fill="#f27a55"/>';
    }
    // 책 더미 (정령 자리)
    g+='<rect x="112" y="128" width="96" height="12" rx="3" fill="#4f6bff"/><rect x="112" y="128" width="96" height="3" rx="1.5" fill="#fff" opacity=".25"/>';
    g+='<rect x="118" y="140" width="88" height="11" rx="3" fill="#ffd84d"/><rect x="194" y="140" width="5" height="11" fill="#24263a" opacity=".15"/>';
    return '<svg class="roomsvg" viewBox="0 0 320 190" preserveAspectRatio="xMidYMax meet" aria-hidden="true">'+g+'</svg>';
  }
  const PET_LINES={
    idle:["숫자 하나, 칸 하나씩.","가장 많이 깔린 숫자부터 볼까요?","천천히 봐도 괜찮아요."],
    sleep:["…쿨.","…(꾸벅)","숫자 1부터 다시 한 바퀴?"],
    happy:["이어서 찾았어요!","그 옆도 열렸을지 몰라요.","좋아요, 그 흐름!"],
    cheer:["한 줄 끝!","박스 하나 완성!","깔끔하다!"],
    focus:["음…","보고 있어요.","…"]
  };
  const PM={mood:"idle",t:null,line:""};
  function petPaint(){
    if (!PET) PET=petLoad();
    const pc=$("petCard"), pm=$("petMini");
    if (pc){
      if (!pc.dataset.on){ pc.innerHTML='<div class="pv"></div><div class="pt"><b></b><small></small><p></p></div>'; pc.dataset.on=1; }
      pc.querySelector(".pv").innerHTML=petSVG(PET.stage,PM.mood,84);
      pc.querySelector("b").textContent=petName(PET);
      pc.querySelector("small").textContent="Lv "+petLevel(PET.xp)+" · "+PET_STAGES[PET.stage].n;
      pc.querySelector("p").textContent=PM.line||PET_LINES.idle[0];
      pc.className="card panel petcard petx m-"+PM.mood;
    }
    if (pm) pm.innerHTML=petSVG(PET.stage,PM.mood,40);
  }
  function petMood(m,ms){
    if (opts.office) return;
    const ch=m!==PM.mood; PM.mood=m;
    if (ch){ const L=PET_LINES[m]; PM.line=L[Math.floor(Math.random()*L.length)]; }
    clearTimeout(PM.t); if (ms) PM.t=setTimeout(()=>{ PM.mood="idle"; petPaint(); },ms);
    petPaint();
    if (m==="cheer"||m==="happy") document.querySelectorAll(".petcard .pet,.petmini .pet").forEach(s=>{ s.classList.remove("hop"); void s.getBoundingClientRect(); s.classList.add("hop"); });
  }
  function petTick(){
    if (opts.office||!P.puz||P.over) return;
    if (PM.mood!=="sleep" && P.sec-(P.last||0)>=40) petMood("sleep");
  }
  function petOnPlace(i,units){
    if (opts.office) return;
    const prev=PM.prevI, near = prev!=null && P.sec-(PM.prevT||-99)<=8 && (ROW(prev)===ROW(i)||COL(prev)===COL(i)||BOX(prev)===BOX(i));
    PM.prevI=i; PM.prevT=P.sec;
    if (units) petMood("cheer",1600);
    else if (near || (P.combo||0)>=3) petMood("happy",1400);
    else petMood("focus",900);
  }

  /* ---- 홈: 정령의 방 ---- */
  function petHome(heroActs, tierLine){
    PET=petLoad();
    const p=PET, L=petLevel(p.xp), a=xpAt(L), b=xpAt(L+1), nx=petNext(p);
    const stats=PSTAT.map(([k,n,d])=>'<div class="pst"><span title="'+d+'">'+n+'</span><u><i style="width:'+p.stats[k]+'%"></i></u><b>'+p.stats[k]+'</b></div>').join("");
    return '<div class="card petroom">'+
      '<div class="room"><div class="roomwall"></div>'+roomSVG(p.stage)+'<div class="roompet" data-h="poke">'+petSVG(p.stage,"idle",150)+'</div></div>'+
      '<div class="pinfo">'+
        '<div class="pk">잉크 친구 · '+(p.stage+1)+'단계'+(p.name?' <span>'+PET_STAGES[p.stage].n+'</span>':'')+'</div>'+
        '<div class="pn"><b id="pName">'+bxEsc(petName(p))+'</b><button class="pren" data-h="pname" aria-label="이름 짓기">이름 짓기</button></div>'+
        '<p class="pd">'+PET_STAGES[p.stage].d+'</p>'+
        '<div class="plv"><b>Lv '+L+'</b><u><i style="width:'+Math.min(100,(p.xp-a)/(b-a)*100)+'%"></i></u><small>'+(p.xp-a).toLocaleString()+' / '+(b-a).toLocaleString()+'</small></div>'+
        '<div class="psts">'+stats+'</div>'+
        (nx?'<div class="pevo"><span>다음 모습 · <b>'+PET_STAGES[p.stage+1].n+'</b></span>'+nx.map(c=>'<i class="'+(c.ok?"ok":"")+'">'+(c.ok?"✓ ":"· ")+c.t+' <em>'+c.v+'</em></i>').join("")+'</div>':'<div class="pevo"><span>마지막 모습이에요. 다 키웠어요.</span></div>')+
        heroActs+tierLine+
      '</div></div>';
  }
  function petRename(){
    const el=$("pName"); if(!el) return;
    const inp=document.createElement("input"); inp.value=PET.name||""; inp.placeholder=PET_STAGES[PET.stage].n; inp.maxLength=10; inp.className="pnin";
    el.replaceWith(inp); inp.focus();
    const done=()=>{ PET.name=inp.value.trim(); ST.set("pet",PET); renderHome(); };
    inp.addEventListener("keydown",e=>{ e.stopPropagation(); if(e.key==="Enter") done(); if(e.key==="Escape") renderHome(); });
    inp.addEventListener("blur",done);
  }

  /* ---- 결과 화면 · 진화 ---- */
  function petResultHtml(g){
    if (!g) return "";
    const ds=PSTAT.map(([k,n])=>{ const d=g.stats[k]-g.before.stats[k]; return d?'<span class="'+(d>0?"up":"dn")+'">'+n+' '+(d>0?"+":"")+d+'</span>':''; }).join("");
    const a=xpAt(g.L), b=xpAt(g.L+1), w0=g.L>g.before.L?0:Math.max(0,(g.before.xp-a)/(b-a)*100), w1=Math.min(100,(PET.xp-a)/(b-a)*100);
    return '<div class="res-pet petx"><div class="rp-v">'+petSVG(PET.stage,"cheer",64)+'</div><div class="rp-t"><div><b>'+bxEsc(petName(PET))+'</b> 경험치 +'+g.gain.toLocaleString()+(g.L>g.before.L?' <em>Lv '+g.before.L+' → '+g.L+'</em>':' <small>Lv '+g.L+'</small>')+'</div>'+
      '<u><i data-w="'+w1.toFixed(1)+'" style="width:'+w0.toFixed(1)+'%"></i></u>'+(ds?'<div class="rp-d">'+ds+'</div>':'')+'</div></div>';
  }
  function petEvolve(from,to){
    if (opts.office) return;
    const o=$("evo");
    o.innerHTML='<div class="evo-in"><div class="evo-k">잉크 친구가 자랐어요</div>'+
      '<div class="evo-stage"><div class="evo-a">'+petSVG(from,"idle",140)+'</div><div class="evo-b">'+petSVG(to,"cheer",170)+'</div><div class="evo-burst"></div></div>'+
      '<div class="evo-n">'+PET_STAGES[from].n+' → <b>'+PET_STAGES[to].n+'</b></div><p>'+PET_STAGES[to].d+'</p>'+
      '<p class="evo-room">방에 새 물건이 생겼어요.</p><button class="btn ink" data-e="ok">좋아요</button></div>';
    o.hidden=false; o.classList.remove("go"); void o.offsetWidth; o.classList.add("go");
    setTimeout(()=>{ SFX.stamp(); buzz([30,50,30]); },1150);
  }

  /* ---- 손맛: 먹 번짐 · 붓질 ---- */
  const FXOK=()=>!opts.office && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  function fxGeo(cells){
    const L=$("fxl"), lr=L.getBoundingClientRect(), bd=$("board").getBoundingClientRect();
    const a=$("board").children[cells[0]].getBoundingClientRect(), z=$("board").children[cells[cells.length-1]].getBoundingClientRect();
    return {x0:a.left-lr.left, y0:a.top-lr.top, x1:z.right-lr.left, y1:z.bottom-lr.top, cw:a.width, W:lr.width, H:lr.height};
  }
  function fxAdd(svgInner,cls,ms){
    const L=$("fxl"); if(!L) return;
    const r=L.getBoundingClientRect();
    const el=document.createElementNS("http://www.w3.org/2000/svg","svg");
    el.setAttribute("class","fxs "+cls); el.setAttribute("viewBox","0 0 "+r.width+" "+r.height); el.innerHTML=svgInner;
    L.appendChild(el); setTimeout(()=>el.remove(),ms);
    return el;
  }
  function inkSplash(i){
    if (!FXOK()) return;
    const g=fxGeo([i]), cx=(g.x0+g.x1)/2, cy=(g.y0+g.y1)/2, c=g.cw;
    let d='<circle class="rg" cx="'+cx+'" cy="'+cy+'" r="'+(c*.36)+'" fill="none" stroke-width="2"/>';
    for (let k=0;k<6;k++){ const an=k/6*Math.PI*2+Math.random()*.5, rr=c*.5; d+='<circle class="dt" cx="'+cx+'" cy="'+cy+'" r="'+(c*.045)+'" style="--dx:'+(Math.cos(an)*rr).toFixed(1)+'px;--dy:'+(Math.sin(an)*rr).toFixed(1)+'px"/>'; }
    fxAdd('<g style="transform-origin:'+cx+'px '+cy+'px">'+d+'</g>',"splash",600);
  }
  function brushSweep(u){
    if (!FXOK()) return;
    const g=fxGeo([u.cells[0],u.cells[8]]), c=g.cw;
    if (u.t==="box"){
      const pad=3;
      fxAdd('<rect x="'+(g.x0-pad)+'" y="'+(g.y0-pad)+'" width="'+(g.x1-g.x0+pad*2)+'" height="'+(g.y1-g.y0+pad*2)+'" rx="12" fill="none" stroke-width="3" style="transform-origin:'+((g.x0+g.x1)/2)+'px '+((g.y0+g.y1)/2)+'px"/>',"boxpop",900);
    } else {
      const h=c*.62;
      const r = u.t==="row" ? {x:g.x0+2, y:(g.y0+g.y1)/2-h/2, w:g.x1-g.x0-4, h, o:"left center"} : {x:(g.x0+g.x1)/2-h/2, y:g.y0+2, w:h, h:g.y1-g.y0-4, o:"center top"};
      fxAdd('<rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.h+'" rx="'+(h*.2)+'" style="transform-origin:'+(u.t==="row"?r.x+'px '+(r.y+r.h/2)+'px':(r.x+r.w/2)+'px '+r.y+'px')+'"/>',"hl "+u.t,1200);
    }
    const bw=document.querySelector("#vPlay .boardwrap"); bw.classList.remove("shk"); void bw.offsetWidth; bw.classList.add("shk");
  }
  function boardDone(){
    if (!FXOK()) return;
    if (isMR()) return mrSlash();
    const g=fxGeo([0,80]), cx=(g.x0+g.x1)/2, cy=(g.y0+g.y1)/2;
    let conf=''; const cols=["#ffd84d","#4f6bff","#ff8fa3","#36b37e"];
    for (let k=0;k<28;k++){ const an=Math.random()*Math.PI*2, rr=60+Math.random()*(g.x1-g.x0)*.45; conf+='<rect class="cf" x="'+(cx-3)+'" y="'+(cy-5)+'" width="6" height="10" rx="1.5" fill="'+cols[k%4]+'" style="--dx:'+(Math.cos(an)*rr).toFixed(0)+'px;--dy:'+(Math.sin(an)*rr).toFixed(0)+'px;--r:'+Math.round(Math.random()*540-270)+'deg;animation-delay:'+Math.round(Math.random()*120)+'ms"/>'; }
    fxAdd(conf,"confetti",1600);
    fxAdd('<g style="transform-origin:'+cx+'px '+cy+'px"><g transform="translate('+cx+' '+cy+') rotate(-7)"><rect x="-74" y="-32" width="148" height="64" rx="16" fill="#ffd84d" stroke="#24263a" stroke-width="4"/><text y="13" text-anchor="middle" font-size="36" font-family="\'Gothic A1\',sans-serif" font-weight="800" fill="#24263a">완료!</text></g></g>',"donestamp",1500);
  }


