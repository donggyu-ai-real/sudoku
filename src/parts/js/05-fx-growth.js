  /* ================= 게임 연출 · 성장 ================= */
  /* ---- 효과음 (브라우저에서 직접 합성) ---- */
  const AU={c:null};
  function ac(){
    if (!opts.sound || opts.office) return null;
    try{ AU.c=AU.c||new (window.AudioContext||window.webkitAudioContext)(); if(AU.c.state==="suspended") AU.c.resume(); return AU.c; }catch(e){ return null; }
  }
  function tone(f,dur,type,vol,when){
    const c=ac(); if(!c) return; const t=c.currentTime+(when||0);
    const o=c.createOscillator(), g=c.createGain();
    o.type=type||"sine"; o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol||.12,t+.012); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t+dur+.05);
  }
  function noise(dur,vol,freq,when){
    const c=ac(); if(!c) return; const t=c.currentTime+(when||0);
    const n=Math.max(1,Math.floor(c.sampleRate*dur)), b=c.createBuffer(1,n,c.sampleRate), d=b.getChannelData(0);
    for (let k=0;k<n;k++) d[k]=(Math.random()*2-1)*Math.pow(1-k/n,2);
    const src=c.createBufferSource(); src.buffer=b;
    const f=c.createBiquadFilter(); f.type="bandpass"; f.frequency.value=freq||3000; f.Q.value=.9;
    const g=c.createGain(); g.gain.value=vol||.15;
    src.connect(f); f.connect(g); g.connect(c.destination); src.start(t);
  }
  const SFX={
    write(){ noise(.06,.22,4200); noise(.05,.12,2600,.045); },
    note(){ noise(.035,.12,5600); },
    wrong(){ tone(150,.22,"triangle",.18); tone(118,.28,"triangle",.12,.06); },
    line(){ tone(784,.28,"sine",.07); tone(1175,.38,"sine",.055,.07); },
    digit(){ tone(523,.2,"sine",.07); tone(784,.3,"sine",.06,.08); tone(1047,.4,"sine",.05,.16); },
    combo(n){ tone(520+Math.min(n,10)*55,.1,"square",.025); },
    win(){ [523,659,784,1047,1319].forEach((f,k)=>tone(f,.55,"sine",.07,k*.09)); },
    stamp(){ tone(85,.3,"sine",.32); noise(.14,.3,700); noise(.08,.15,1800,.02); },
    chime(){ tone(988,.3,"sine",.06); tone(1319,.45,"sine",.05,.09); }
  };
  function buzz(p){ if (opts.sound && !opts.office && navigator.vibrate) try{ navigator.vibrate(p); }catch(e){} }

  /* ---- 손맛 ---- */
  function fxPlaced(i,d){
    SFX.write();
    if (!P.viaHint && !P.viaAuto){
      P.combo = (P.sec-(P.comboT==null?-99:P.comboT)<=10) ? (P.combo||0)+1 : 1; P.comboT=P.sec;
      if (P.combo>=3){ showCombo(P.combo); SFX.combo(P.combo); }
    }
    const ok = P.casual ? (j=>P.val[j]===P.sol[j]) : (j=>!!P.val[j]);
    const units=[UNITS[ROW(i)],UNITS[9+COL(i)],UNITS[18+BOX(i)]].filter(u=>u.cells.every(ok));
    const last = P.val.every((v,j)=>ok(j));
    try{ if (!isMR()||!opts.fxlite) inkSplash(i); if (units.length && !last) units.forEach(brushSweep); petOnPlace(i, units.length>0 && !last); mrOnPlace(i,units,last); }catch(e){}
    if (units.length && !last){
      const fx=new Map();
      units.forEach(u=>{ const at=u.cells.indexOf(i); u.cells.forEach((j,k)=>{ const dl=Math.abs(at-k)*45; fx.set(j,Math.min(fx.has(j)?fx.get(j):1e9,dl)); }); });
      P.fx=fx; clearTimeout(P.fxT); P.fxT=setTimeout(()=>{ P.fx=null; if(!P.over) draw(); },1150);
      setTimeout(()=>SFX.line(),60); buzz(10);
    }
    if (!last && P.val.filter((v,j)=>v===d&&(!P.casual||P.sol[j]===d)).length===9){
      P.keyFx=d; clearTimeout(P.keyT); P.keyT=setTimeout(()=>{ P.keyFx=0; draw(); },800);
      setTimeout(()=>SFX.digit(),units.length?260:0);
    }
  }
  function fxWrong(){ SFX.wrong(); buzz(35); P.combo=0; hideCombo(); }
  let comboT=null;
  function showCombo(n){
    const c=$("combo"); c.hidden=false; c.textContent="연속 ×"+n;
    c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");
    clearTimeout(comboT); comboT=setTimeout(hideCombo,11000);
  }
  function hideCombo(){ const c=$("combo"); if(c) c.hidden=true; }

  /* ---- 도장 엠블럼 ---- */
  const SEAL_TX=["입문","초급","중급","상급","고수","명인"];
  const PAPER="#ffffff";
  function emblem(i,size,locked){
    const col=locked?"#c3c7d1":TIERS[i][2], t=SEAL_TX[i];
    const shapes=[
      '<circle cx="50" cy="50" r="42"/>',
      '<rect x="9" y="9" width="82" height="82" rx="26"/>',
      '<rect x="9" y="9" width="82" height="82" rx="14"/>',
      '<path d="M50 6 L88 28 L88 72 L50 94 L12 72 L12 28 Z" stroke-linejoin="round"/>',
      '<path d="M50 5 L61 18 L78 15 L80 32 L95 41 L86 56 L92 72 L76 78 L70 94 L54 88 L40 96 L31 82 L14 80 L16 63 L5 50 L16 37 L14 20 L31 18 L40 4 Z" stroke-linejoin="round"/>',
      '<path d="M50 4 C62 4 66 14 76 16 C86 18 96 28 94 40 C92 50 98 56 96 66 C94 78 82 82 76 88 C68 96 58 96 50 96 C42 96 32 96 24 88 C18 82 6 78 4 66 C2 56 8 50 6 40 C4 28 14 18 24 16 C34 14 38 4 50 4 Z"/>'
    ];
    const sh=shapes[i].replace(/\/?>$/,' fill="'+col+'" stroke="#fff" stroke-width="6" paint-order="stroke"/>');
    const star=i>=4&&!locked?'<path d="M50 14 l3 6 6.6 1 -4.8 4.6 1.2 6.6 -6 -3.2 -6 3.2 1.2 -6.6 -4.8 -4.6 6.6 -1 Z" fill="#ffd84d"/>':'';
    return '<svg class="emb" viewBox="0 0 100 100" width="'+size+'" height="'+size+'" role="img" aria-label="'+TIERS[i][1]+' 배지"><g style="filter:drop-shadow(0 3px 0 rgba(36,38,58,.18))">'+sh+'</g>'+star+
      '<text x="50" y="'+(i>=4?62:59)+'" text-anchor="middle" font-size="25" font-weight="800" fill="#fff" font-family="Gothic A1,sans-serif" letter-spacing="-1">'+t+'</text></svg>';
  }
  function badge(a,locked,size){
    size=size||44; const col=locked?"#c3c7d1":(a.col||"#4f6bff");
    const fs = a.ic.length>=3 ? 15 : a.ic.length===2 ? 18 : 24;
    return '<span class="bseal'+(locked?" lock":"")+'"><svg viewBox="0 0 60 60" width="'+size+'" height="'+size+'" aria-hidden="true"><rect x="5" y="5" width="50" height="50" rx="16" fill="'+col+'" stroke="#fff" stroke-width="4" paint-order="stroke" style="filter:drop-shadow(0 2px 0 rgba(36,38,58,.16))"/><text x="30" y="'+(30+fs*.36)+'" text-anchor="middle" font-size="'+fs+'" font-weight="800" fill="#fff" font-family="Gothic A1,sans-serif" letter-spacing="-.5">'+a.ic+'</text></svg></span>';
  }

  /* ---- 승급 연출 ---- */
  function showPromo(tb,ta,rating,skins,next){
    const p=$("promo");
    p.innerHTML='<div class="promo-in"><div class="promo-k">등급 승급</div><div class="promo-seal">'+emblem(ta.i,190)+'</div>'+
      '<h2>'+ta.name+'</h2><p>레이팅 '+rating+' · '+tb.name+'에서 올라왔어요</p>'+
      (ta.next?'<p>다음 등급 '+ta.next[1]+'까지 '+(ta.next[0]-rating)+'점</p>':'')+
      (skins.length?'<p class="promo-th">새 테마 해금 · '+skins.map(k=>k.n).join(", ")+'</p>':'')+
      '<button class="btn ink" id="promoGo">결과 보기</button></div>';
    p.hidden=false;
    setTimeout(()=>{ SFX.stamp(); buzz([30,30,60]); },520);
    setTimeout(()=>$("promoGo").focus(),100);
    $("promoGo").onclick=()=>{ p.hidden=true; next(); };
  }

  /* ---- 알림 ---- */
  function toast(a){
    if (opts.office) return;
    const el=document.createElement("div"); el.className="toast";
    el.innerHTML=badge(a,false,44)+'<div><small>'+(a.kind||"업적 달성")+'</small><b>'+a.n+'</b><span>'+a.d+'</span></div>';
    $("toasts").appendChild(el); SFX.chime();
    setTimeout(()=>{ el.classList.add("out"); setTimeout(()=>el.remove(),400); },4600);
  }

  /* ---- 업적 ---- */
  const TC=i=>TIERS[i][2];
  const ACH=[
    {id:"first",n:"첫 완성",d:"퍼즐을 처음 끝까지 풀기",ic:"첫판",ok:c=>c.games>=1},
    {id:"games30",n:"서른 판",d:"퍼즐 30판 완성",ic:"30",ok:c=>c.games>=30},
    {id:"perfect",n:"깔끔한 한 판",d:"오답·도움 없이 한 판",ic:"깔끔",ok:c=>c.perfect>=1},
    {id:"perfect10",n:"무결점 열 판",d:"깔끔한 판 10번",ic:"10",ok:c=>c.perfect>=10},
    {id:"s1",n:"첫 S",d:"S 등급 받기",ic:"S",ok:c=>c.S>=1},
    {id:"s10",n:"S 수집가",d:"S 등급 10번",ic:"S10",ok:c=>c.S>=10},
    {id:"easy5",n:"쉬움 5분 컷",d:"쉬움을 힌트 없이 5분 안에",ic:"5분",ok:c=>c.best[1]&&c.best[1]<=300},
    {id:"easy4",n:"쉬움 4분 컷",d:"쉬움을 힌트 없이 4분 안에",ic:"4분",ok:c=>c.best[1]&&c.best[1]<=240},
    {id:"norm8",n:"보통 8분 컷",d:"보통을 힌트 없이 8분 안에",ic:"8분",ok:c=>c.best[2]&&c.best[2]<=480},
    {id:"norm6",n:"보통 6분 컷",d:"보통을 힌트 없이 6분 안에",ic:"6분",ok:c=>c.best[2]&&c.best[2]<=360},
    {id:"hard",n:"어려움 돌파",d:"어려움 한 판 완성",ic:"어려",col:TC(3),ok:c=>c.n[3]>=1},
    {id:"adv",n:"고급 돌파",d:"고급(포인팅·페어) 완성",ic:"고급",col:TC(4),ok:c=>c.n[4]>=1},
    {id:"expert",n:"X-Wing 정복",d:"전문가 한 판 완성",ic:"X",col:TC(5),ok:c=>c.n[5]>=1},
    {id:"daily1",n:"오늘의 퍼즐",d:"오늘의 퍼즐 첫 완성",ic:"오늘",ok:c=>c.daily>=1},
    {id:"streak3",n:"사흘 연속",d:"오늘의 퍼즐 3일 연속",ic:"3일",ok:c=>c.streak>=3},
    {id:"streak7",n:"일주일 연속",d:"오늘의 퍼즐 7일 연속",ic:"7일",ok:c=>c.streak>=7},
    {id:"drill15",n:"눈이 빠르다",d:"60초 드릴에서 15개",ic:"15",ok:c=>c.drill>=15},
    {id:"drill25",n:"번개 손",d:"60초 드릴에서 25개",ic:"25",ok:c=>c.drill>=25},
    {id:"learn",n:"기법 수집가",d:"기법 레슨 6개 모두 익히기",ic:"기법",ok:c=>c.learned>=6},
    {id:"t2",n:"중급 도달",d:"레이팅 950",ic:"중급",col:TC(2),ok:c=>c.peak>=950},
    {id:"t3",n:"상급 도달",d:"레이팅 1150",ic:"상급",col:TC(3),ok:c=>c.peak>=1150},
    {id:"t4",n:"고수 도달",d:"레이팅 1350",ic:"고수",col:TC(4),ok:c=>c.peak>=1350},
    {id:"t5",n:"명인 도달",d:"레이팅 1550",ic:"명인",col:TC(5),ok:c=>c.peak>=1550}
  ];
  function ensureCnt(){
    if (!rec.cnt){ const h=rec.hist||[]; rec.cnt={perfect:h.filter(x=>!x.m&&!x.h).length, S:h.filter(x=>x.g==="S").length}; }
    return rec.cnt;
  }
  function achCtx(){
    const L=l=>Object.assign({n:0,best:0},rec[l]||{}), c=ensureCnt(), dr=rec.drill||{};
    return {games:[1,2,3,4,5].reduce((a,l)=>a+L(l).n,0), perfect:c.perfect||0, S:c.S||0,
      best:{1:L(1).best,2:L(2).best}, n:{3:L(3).n,4:L(4).n,5:L(5).n},
      daily:Object.keys(rec.daily||{}).length, streak:streak(),
      drill:Math.max(0,...Object.values(dr).map(x=>x.best||0)), learned:learned.length,
      peak:ensureRating().peak||0, msDays:Object.keys(rec.msDays||{}).length};
  }
  function checkAch(silent){
    rec.ach=rec.ach||{}; const c=achCtx(), got=[];
    ACH.forEach(a=>{ if(!rec.ach[a.id] && a.ok(c)){ rec.ach[a.id]=todayStr(); got.push(a); } });
    if (got.length){ ST.set("rec",rec); if(!silent) got.forEach((a,k)=>setTimeout(()=>toast(a),k*700)); }
    return got;
  }

  /* ---- 테마 ---- */
  const SKINS=[
    {id:"note",n:"모눈 노트",req:0,pv:["#f6f7f5","#1b1d21","#35558a","#e3e8ee"]},
    {id:"news",n:"신문 퍼즐면",req:800,pv:["#e8e5dc","#141414","#1d3f9a","#cbc6ba"]},
    {id:"washi",n:"크라프트지",req:950,pv:["#efe8da","#1d1a16","#c8371e","#d8cdb9"]},
    {id:"chalk",n:"칠판",req:1150,pv:["#1c2a24","#eeeee6","#ffdf7e","#3d5148"]},
    {id:"blue",n:"청사진",req:1350,pv:["#0f3460","#f1f6ff","#ffe7a3","#2d5b90"]},
    {id:"lacquer",n:"블랙 골드",req:1550,pv:["#1a0f0c","#f3e6c8","#e9bd62","#4a3024"]}
  ];
  function syncThemeColor(){ const m=document.querySelector('meta[name=theme-color]'); if(m) m.content=getComputedStyle(document.body).backgroundColor||"#f6f7f5"; }
  function applySkin(){
    const peak=ensureRating().peak||0;
    const de=document.documentElement;
    de.classList.toggle("mr",!opts.office); de.classList.toggle("hidet",!!opts.hideTime);
    if (!opts.office){ de.dataset.skin="murim"; requestAnimationFrame(syncThemeColor); return; }
    let k=SKINS.find(x=>x.id===opts.skin);
    if (!k || k.req>peak) k=SKINS[0];
    if (k.id==="note"||k.id==="murim") delete de.dataset.skin; else de.dataset.skin=k.id;
    requestAnimationFrame(syncThemeColor);
  }

  /* ---- 오늘의 미션 ---- */
  const MPOOL=[
    {id:"lv2",n:"보통 이상 1판 완성",t:e=>e.type==="game"&&e.lv>=2},
    {id:"lv3",n:"어려움 이상 1판 완성",t:e=>e.type==="game"&&e.lv>=3},
    {id:"clean",n:"오답 없이 1판",t:e=>e.type==="game"&&e.acc===30},
    {id:"nohelp",n:"도움 기능 없이 1판",t:e=>e.type==="game"&&e.ind===30},
    {id:"two",n:"퍼즐 2판 완성",need:2,t:e=>e.type==="game"},
    {id:"grA",n:"A 등급 이상 받기",t:e=>e.type==="game"&&(e.g==="A"||e.g==="S")},
    {id:"par",n:"기준 시간 안에 1판",t:e=>e.type==="game"&&e.sec<=PAR[e.lv]},
    {id:"daily",n:"오늘의 퍼즐 풀기",t:e=>e.type==="game"&&e.daily},
    {id:"drill",n:"60초 드릴 1회",t:e=>e.type==="drill"},
    {id:"drill12",n:"드릴에서 12개 이상",t:e=>e.type==="drill"&&e.score>=12},
    {id:"lesson",n:"기법 레슨 예제 1개 풀기",t:e=>e.type==="lesson"}
  ];
  function todayMs(){
    const day=todayStr(); rec.ms=rec.ms||{};
    if (!rec.ms[day]){
      const ids=seeded("ms-"+day,()=>{ const a=MPOOL.map(m=>m.id); for(let i=a.length-1;i>0;i--){ const j=(Math.random()*(i+1))|0; [a[i],a[j]]=[a[j],a[i]]; } return a.slice(0,3); });
      rec.ms={[day]:{ids,p:{},done:false}}; ST.set("rec",rec);
    }
    return rec.ms[day];
  }
  function missionEvent(e){
    return; // 오늘의 미션 기능은 사용자 요청으로 껐어요
    if (e.type==="game" && P.casual) return;
    const m=todayMs(); let changed=false;
    m.ids.forEach(id=>{ const def=MPOOL.find(x=>x.id===id); if(!def) return; const need=def.need||1;
      if ((m.p[id]||0)<need && def.t(e)){ m.p[id]=(m.p[id]||0)+1; changed=true; } });
    if (changed && !m.done && m.ids.every(id=>(m.p[id]||0)>=((MPOOL.find(x=>x.id===id)||{}).need||1))){
      m.done=true; rec.msDays=rec.msDays||{}; rec.msDays[todayStr()]=1;
      setTimeout(()=>toast({n:"오늘의 미션 완료",d:"세 가지를 모두 해냈어요. 내일 새 미션이 나와요.",ic:"완료",kind:"미션"}),400);
    }
    ST.set("rec",rec);
  }

  /* ---- 홈 ---- */
  function renderHome(){
    if (isMR()) return mrHome();
    const R=ensureRating(), has=R.hist.length, t=tierOf(has?R.r:0);
    const pct = has ? (t.next ? Math.min(100,(R.r-t.min)/(t.next[0]-t.min)*100) : 100) : 0;
    const inProg = P.puz && !P.over && P.val && P.val.some((v,i)=>v&&!P.puz[i]);
    const day=todayStr(), dDone=(rec.daily||{})[day], st=streak();
    const achN=Object.keys(rec.ach||{}).length;
    const recent=ACH.filter(a=>(rec.ach||{})[a.id]).sort((a,b)=>rec.ach[b.id]<rec.ach[a.id]?-1:1).slice(0,5);
    const peak=R.peak||0;
    const heroActs='<div class="acts">'+(inProg?'<button class="btn ink" data-h="resume">이어하기 · '+LVN[P.level]+' '+fmt(P.sec)+'</button>':'')+
      '<button class="btn'+(inProg?'':' ink')+'" data-h="daily"'+(dDone?' disabled':'')+'>'+(dDone?'오늘의 퍼즐 완료 · '+dDone.g:'오늘의 퍼즐')+(st?' · '+st+'일 연속':'')+'</button>'+
      '<button class="btn" data-h="drill">60초 드릴</button></div>'+
      '<div class="lvq">새 퍼즐'+[1,2,3,4,5].map(l=>'<button data-h="lv" data-l="'+l+'">'+LVN[l]+'</button>').join("")+'</div>';
    const tierLine='<div class="tierl">'+emblem(t.i,26,!has)+(has?'<span>등급 <b>'+t.name+' '+R.r+'</b>'+(t.next?' · '+t.next[1]+'까지 '+(t.next[0]-R.r)+'점':'')+'</span>':'<span>한 판을 끝까지 풀면 등급이 생겨요</span>')+'</div>';
    let h = !opts.office ? petHome(heroActs,tierLine) : '<div class="card hero">'+emblem(t.i,132,!has)+'<div><div class="hk">내 등급</div>'+
      '<div class="tn">'+(has?t.name:"아직 측정 전")+(has?'<b>'+R.r+'</b>':'')+'</div>'+
      (has?'<div class="bar"><i style="width:'+pct+'%;background:'+t.col+'"></i></div><div class="sub">'+(t.next?t.next[1]+'('+t.next[0]+')까지 '+(t.next[0]-R.r)+'점 · 최고 '+peak:'최고 등급이에요')+'</div>'
          :'<div class="sub" style="margin-top:8px">한 판을 끝까지 풀면 레이팅과 등급이 생겨요.</div>')+
      '<div class="acts">'+(inProg?'<button class="btn ink" data-h="resume">이어하기 · '+LVN[P.level]+' '+fmt(P.sec)+'</button>':'')+
      '<button class="btn'+(inProg?'':' ink')+'" data-h="daily"'+(dDone?' disabled':'')+'>'+(dDone?'오늘의 퍼즐 완료 · '+dDone.g:'오늘의 퍼즐')+(st?' · '+st+'일 연속':'')+'</button>'+
      '<button class="btn" data-h="drill">60초 드릴</button></div>'+
      '<div class="lvq">새 퍼즐'+[1,2,3,4,5].map(l=>'<button data-h="lv" data-l="'+l+'">'+LVN[l]+'</button>').join("")+'</div></div></div>';
    if (!opts.office) h+=syCard();
    h+=homeGrowth();
    h+='<div class="card"><h3>업적 <small>'+achN+' / '+ACH.length+'</small></h3>'+
      (recent.length?'<div class="achrow">'+recent.map(a=>badge(a,false,46)).join("")+'</div><p class="muted">최근: '+recent[0].n+' · '+recent[0].d+'</p>'
                    :'<p class="muted">아직 모은 업적이 없어요. 첫 판을 끝내면 하나 생겨요.</p>')+'</div>';
    h+='<div class="card"><h3>테마 <small>등급이 오르면 열려요</small></h3><div class="skins">'+
      SKINS.map(k=>{ const open=peak>=k.req, on=(opts.skin||"note")===k.id && open, pv=k.pv;
        return '<button class="skin'+(on?" on":"")+'" data-h="skin" data-k="'+k.id+'"'+(open?'':' disabled')+'><div class="pv" style="background:'+pv[0]+';color:'+pv[1]+';border:1px solid '+pv[3]+'">'+
          (open?'<span>5</span><span style="color:'+pv[2]+';font-family:Gaegu,sans-serif;font-size:20px">3</span><span>8</span>':'')+
          (open?'':'<div class="lk">'+tierOf(k.req).name+' '+k.req+'에 열림</div>')+'</div><b>'+k.n+'</b><small>'+(open?(on?"사용 중":"눌러서 바꾸기"):"잠김")+'</small></button>'; }).join("")+'</div></div>';
    h+='<div class="card full"><h3>업적 도감 <small>'+achN+' / '+ACH.length+'</small></h3><div class="achs">'+
      ACH.map(a=>{ const got=(rec.ach||{})[a.id]; return '<div class="ach'+(got?"":" lock")+'">'+badge(a,!got,40)+'<div><b>'+a.n+'</b><span>'+a.d+(got?' · '+got.slice(5).replace("-","/"):"")+'</span></div></div>'; }).join("")+'</div></div>';
    $("vHome").innerHTML=h;
  }
  $("vHome").addEventListener("keydown",e=>{
    if (e.target.id==="syEmail"||e.target.id==="syPw"){ e.stopPropagation(); if (e.key==="Enter") syClick("syin"); }
  });
  $("vHome").addEventListener("click",e=>{
    const b=e.target.closest("[data-h]"); if(!b||b.disabled) return;
    const k=b.dataset.h;
    if (k==="resume") tab("Play");
    if (k.indexOf("sy")===0) return syClick(k);
    if (k==="pname") return petRename();
    if (k==="poke"){ const sv=b.querySelector(".pet"); if(sv){ b.innerHTML=petSVG(PET.stage,"cheer",150); const n=b.querySelector(".pet"); n.classList.add("hop"); setTimeout(()=>{ b.innerHTML=petSVG(PET.stage,"idle",150); },1400); } return; }
    if (k==="daily") startDaily();
    if (k==="drill") tab("Drill");
    if (k==="growth") tab("Rec");
    if (k==="lv"){ tab("Play"); askNew(+b.dataset.l); }
    if (k==="skin"){ opts.skin=b.dataset.k; ST.set("opts",opts); applySkin(); renderHome(); SFX.note(); }
  });


