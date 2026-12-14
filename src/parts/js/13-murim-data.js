  /* ================= 무림 ================= */
  const isMR = () => document.documentElement.classList.contains("mr");
  const MRX = {pre:null, free:false, foe:null, quiz:null, test:null, lastRes:null};
  if (!opts.mr2){ opts.coach=false; opts.mr2=1; ST.set("opts",opts); }
  const MR_REG=[null,
    {n:"뒷산 수련터", bg:"cliff"},
    {n:"나루터 객잔", bg:"river"},
    {n:"대나무 숲", bg:"bamboo"},
    {n:"설산", bg:"snow"},
    {n:"무림맹", bg:"gate"}
  ];
  // 상대: 지역마다 셋, 마지막이 지역 주인
  const FOES=[
    {id:"f1", l:1,n:"수련터 사범",  c:{g:"A"},                  it:"b_sash",  lk:{hat:"topknot",weapon:"staff",robe:"short"}},
    {id:"f2", l:1,n:"떠돌이 검객",  c:{g:"A",clean:1},          it:"r_long",  lk:{hat:"torn",weapon:"sword",robe:"short"}},
    {id:"f3", l:1,n:"은거한 고수",  c:{g:"S"},                  it:"s_long",  lk:{hat:"none",weapon:"none",robe:"long",build:"old"}},
    {id:"f4", l:2,n:"외팔 검객",    c:{g:"A"},                  it:"h_black", lk:{hat:"torn",weapon:"sword",robe:"long",oneArm:1}},
    {id:"f5", l:2,n:"검은 삿갓",    c:{g:"A",clean:1},          it:"b_jade",  lk:{hat:"black",weapon:"sword",robe:"long"}, need:c=>c.naked>=2},
    {id:"f6", l:2,n:"나루의 주인",  c:{g:"S"},                  it:"r_red",   lk:{hat:"none",weapon:"blade",robe:"long",build:"big"}},
    {id:"f7", l:3,n:"추적자",       c:{g:"A"},                  it:"h_bamboo",lk:{hat:"none",weapon:"short",robe:"short"}},
    {id:"f8", l:3,n:"쌍검객",       c:{g:"A",solo:1},           it:"s_twin",  lk:{hat:"torn",weapon:"twin",robe:"long"}, need:c=>c.naked>=5},
    {id:"f9", l:3,n:"죽림의 검객",  c:{g:"S"},                  it:"r_layer", lk:{hat:"bamboo",weapon:"long",robe:"layer"}},
    {id:"f10",l:4,n:"설산의 문지기",c:{g:"A"},                  it:"b_knot",  lk:{hat:"none",weapon:"spear",robe:"long",build:"big"}},
    {id:"f11",l:4,n:"백발 검객",    c:{g:"A",clean:1},          it:"s_dark",  lk:{hat:"none",weapon:"long",robe:"long",build:"old"}, need:c=>c.pair>=1},
    {id:"f12",l:4,n:"설산의 주인",  c:{g:"S"},                  it:"h_veil",  lk:{hat:"veil",weapon:"sword",robe:"layer"}, need:c=>c.pointing>=2},
    {id:"f13",l:5,n:"호위무사",     c:{g:"A"},                  it:"s_plain", lk:{hat:"heuk",weapon:"blade",robe:"long",build:"big"}},
    {id:"f14",l:5,n:"대장로",       c:{g:"A",solo:1},           it:"h_heuk",  lk:{hat:"none",weapon:"staff",robe:"long",build:"old"}},
    {id:"f15",l:5,n:"무림맹주",     c:{g:"S"},                  it:"r_plain", lk:{hat:"crown",weapon:"none",robe:"plain"}}
  ];
  const ITEMS={
    h_torn:{s:"hat",n:"해진 삿갓",v:"torn"},  h_black:{s:"hat",n:"검은 삿갓",v:"black"}, h_bamboo:{s:"hat",n:"죽립",v:"bamboo"}, h_veil:{s:"hat",n:"면사 삿갓",v:"veil"}, h_heuk:{s:"hat",n:"흑립",v:"heuk"},
    r_short:{s:"robe",n:"해진 단의",v:"short"}, r_long:{s:"robe",n:"낡은 장포",v:"long"}, r_red:{s:"robe",n:"붉은 안감 장포",v:"red"}, r_layer:{s:"robe",n:"겹옷",v:"layer"}, r_plain:{s:"robe",n:"무명 장포",v:"plain"},
    s_iron:{s:"sword",n:"낡은 철검",v:"iron"}, s_long:{s:"sword",n:"곧은 장검",v:"long"}, s_twin:{s:"sword",n:"쌍검",v:"twin"}, s_dark:{s:"sword",n:"묵검",v:"dark"}, s_plain:{s:"sword",n:"무명검",v:"plain"},
    b_none:{s:"belt",n:"없음",v:"none"}, b_sash:{s:"belt",n:"무명 허리끈",v:"sash"}, b_jade:{s:"belt",n:"옥패",v:"jade"}, b_knot:{s:"belt",n:"흰 매듭",v:"knot"}
  };
  const SLOTS=[["hat","삿갓"],["robe","장포"],["sword","검"],["belt","허리"]];
  const SEALN=["미격파","격파","S 격파","완승"];
  const MR_RANKS=[
    {n:"삼류"},
    {n:"이류",ng:60, reg:1},
    {n:"일류",ng:180,reg:2},
    {n:"절정",ng:360,reg:3},
    {n:"초절정",ng:600,reg:4},
    {n:"화경",ng:900,reg:5},
    {n:"현경",ng:1200,master:5}
  ];
  const TECH=[ // 무협 이름 · 실제 기법 · 레슨 id · 시험 방식
    {k:"box",n:"십자베기",r:"박스 크로스해칭",les:0,test:"drill",tgt:8},
    {k:"line",n:"일자베기",r:"행·열 찾기",les:1,test:"drill",tgt:11},
    {k:"naked",n:"일점돌파",r:"하나만 남은 칸",les:2,test:"drill",tgt:11},
    {k:"pointing",n:"협공",r:"포인팅·클레이밍",les:3,test:"quiz",tgt:45},
    {k:"pair",n:"쌍검합벽",r:"네이키드 페어",les:4,test:"quiz",tgt:50},
    {k:"xwing",n:"십자진",r:"X-Wing",les:5,test:"quiz",tgt:70}
  ];
  const TLV=["미습득","입문","소성","대성","완성"];
  const KIND=k=>k==="box"?"박스 크로스해칭":k==="line"?"행·열 찾기":k==="naked"?"하나만 남은 칸":"후보 정리 기법";

  function mrLoad(){
    let m=ST.get("mr",null);
    if (!m || m.v!==2){
      const old=m||{};
      m={v:2,name:old.name||"",ng:0,rank:0,f:{},eq:{hat:"h_torn",robe:"r_short",sword:"s_iron",belt:"b_none"},inv:["h_torn","r_short","s_iron","b_none"],
         games:[],miss:[],tech:{},days:{},shield:1,shWeek:"",sel:"",n:0,dayFirst:"",trainDay:""};
      ST.set("mr",m);
    }
    return m;
  }
  let MR=mrLoad();
  const mrSave=()=>ST.set("mr",MR);
  const foeById=id=>FOES.find(f=>f.id===id);
  const seal=id=>((MR.f[id]||{}).s)||0;
  const regFoes=l=>FOES.filter(f=>f.l===l);
  const regOpen=l=>l===1||seal(regFoes(l-1)[2].id)>0;
  const regDone=l=>seal(regFoes(l)[2].id)>0;
  const foeOpen=f=>regOpen(f.l) && (f===regFoes(f.l)[0] || seal(FOES[FOES.indexOf(f)-1].id)>0);
  const regBeaten=l=>regFoes(l).filter(f=>seal(f.id)>0).length;
  function mrCurFoe(){
    const s=foeById(MR.sel); if (s && foeOpen(s)) return s;
    for (const f of FOES) if (foeOpen(f) && !seal(f.id)) return f;
    return FOES[FOES.length-1];
  }
  const condText=(f,short)=>(short?"":LVN[f.l]+" · ")+(f.c.g==="S"?"S등급":"A등급 이상")+(f.c.clean?" · 오답 없이":"")+(f.c.solo?" · 도움 없이":"");
  const mrNg = y => { y=Math.round(y); const g=Math.floor(y/60), r=y%60; return g? g+"갑자"+(r?" "+r+"년":"") : r+"년"; };
  const dayKey=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  const dayAdd=(s,n)=>{ const d=new Date(s+"T12:00:00"); d.setDate(d.getDate()+n); return dayKey(d); };
  function weekId(){ const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7)); return dayKey(d); }
  function mrShieldRefill(){ const w=weekId(); if (MR.shWeek!==w){ MR.shWeek=w; MR.shield=1; } }
  function mrStreak(){ let d=todayStr(); if (!MR.days[d]) d=dayAdd(d,-1); let n=0; while (MR.days[d]){ n++; d=dayAdd(d,-1); } return n; }
  function mrMarkDay(){
    mrShieldRefill(); const today=todayStr(); let used=false;
    if (!MR.days[today]){
      const last=Object.keys(MR.days).sort().pop();
      if (last && last===dayAdd(today,-2) && MR.shield>0){ MR.days[dayAdd(today,-1)]=2; MR.shield--; used=true; }
      MR.days[today]=1;
    }
    return used;
  }
  function condMet(f,sc,g){
    const gOk = f.c.g==="S" ? sc.grade==="S" : (sc.grade==="A"||sc.grade==="S");
    return gOk && (!f.c.clean || g.clean) && (!f.c.solo || sc.ind===30);
  }
  function condGap(f,sc,g){ // 왜 졌는지 한 줄
    const out=[];
    if (f.c.g==="S" && sc.grade!=="S") out.push("S등급까지 "+(95-sc.total)+"점");
    if (f.c.g==="A" && sc.grade!=="A" && sc.grade!=="S") out.push("A등급까지 "+(85-sc.total)+"점");
    if (f.c.clean && !g.clean) out.push("오답 "+(g.mis)+"개");
    if (f.c.solo && sc.ind<30) out.push("도움 기능 사용");
    return out.join(" · ");
  }
  function mrRankCan(){
    let r=0;
    for (let k=1;k<MR_RANKS.length;k++){ const R=MR_RANKS[k];
      const ok = MR.ng>=R.ng && (R.reg ? regDone(R.reg) : masteryOf(R.master).s>=7);
      if (ok) r=k; else break; }
    return r;
  }
  function rankNeed(){
    const R=MR_RANKS[MR.rank+1]; if(!R) return null;
    const a={t:"내공 "+mrNg(R.ng), ok:MR.ng>=R.ng, v:mrNg(MR.ng)};
    const b = R.reg ? {t:MR_REG[R.reg].n+" 정복", ok:regDone(R.reg), v:regBeaten(R.reg)+" / 3"} : (()=>{ const m=masteryOf(R.master); return {t:LVN[R.master]+" 최근 10판 중 S 7회", ok:m.s>=7, v:m.s+" / "+m.n}; })();
    return [b,a];
  }
  // 최근 n판(같은 난이도)
  const gamesOf=(l,n)=>MR.games.filter(g=>g.l===l).slice(0,n||10);
  function masteryOf(l){ const g=gamesOf(l,10); return {n:g.length,s:g.filter(x=>x.g==="S").length}; }
  // 기량: 같은 난이도 최근 판으로 계산
  function mainLevel(){ const c={}; MR.games.slice(0,20).forEach(g=>c[g.l]=(c[g.l]||0)+1); let b=mrCurFoe().l,m=0; Object.entries(c).forEach(([l,n])=>{ if(n>m||(n===m&&+l>b)){m=n;b=+l;} }); return b; }
  function skillOf(list){
    if (list.length<5) return null;
    const med=a=>{ const s=a.slice().sort((x,y)=>x-y); return s.length?s[(s.length/2)|0]:0; };
    const mv=med(list.map(x=>x.mv)), cl=list.filter(x=>x.clean).length/list.length, so=list.filter(x=>x.solo).length/list.length, ch=list.reduce((a,x)=>a+(x.ch||0),0)/list.length;
    const l=list[0].l, ideal=PAR[l]/50, cl01=v=>Math.max(0,Math.min(100,Math.round(v)));
    return {mv,cl,so,ch, eye:cl01((2.6-mv/ideal)/2*100), prec:cl01(cl*100), grit:cl01(so*100), chain:cl01(ch*200), n:list.length};
  }
  function skillNow(){ const l=mainLevel(); return {l, cur:skillOf(gamesOf(l,15)), prev:skillOf(MR.games.filter(g=>g.l===l && g.ts<Date.now()-7*864e5).slice(0,15))}; }

  // 판에서 쓸 수 있었던 기법 (자동 분석)
  function mrMoves(A){
    const out={};
    A.places.forEach(m=>{ let k=m.k||"box";
      if (k==="adv"){ const v=m.via||[]; k = v.indexOf("xwing")>=0?"xwing" : v.some(x=>x==="pair"||x==="triple"||x==="hpair")?"pair" : "pointing"; }
      if (!TECH.find(t=>t.k===k)) return; out[k]=(out[k]||0)+1; });
    return out;
  }
  // 실전 한 판이 끝났을 때
  function mrAfterGame(sc,R){
    const L=P.level, f=MRX.foe && MRX.foe.l===L ? MRX.foe : null;
    const before={ng:MR.ng,rank:MR.rank,seal:f?seal(f.id):0};
    let A=null, D=null; try{ A=analyze(R); D=deepAnalyze(R,A); }catch(e){}
    const places=A?A.places:[], med=(()=>{ const s=places.map(m=>m.dt).sort((a,b)=>a-b); return s.length?s[(s.length/2)|0]:0; })();
    const g={l:L,ts:Date.now(),s:sc.total,g:sc.grade,t:P.sec,mv:+(med||0).toFixed(1),clean:(P.mis||0)===0&&(P.rev||0)===0,solo:sc.ind===30,ch:D?+D.chainRate.toFixed(2):0,mis:Math.max(P.mis||0,P.rev||0),foe:f?f.id:""};
    const hollow = med<1 && P.sec<PAR[L]*.2;   // 숫자만 빠르게 채운 판
    const shieldUsed=mrMarkDay();
    const today=todayStr(), firstToday = MR.dayFirst!==today;
    // 내공
    let gain=0; const parts=[];
    if (!hollow){
      gain+=10; parts.push(["완주",10]);
      const perf=Math.round(sc.total/10); if (perf){ gain+=perf; parts.push(["성과",perf]); }
      if (firstToday){ gain+=5; parts.push(["오늘 첫 완주",5]); MR.dayFirst=today; }
    }
    // 상대
    let win=false, first=false, newSeal=0, item=null, opened=null;
    if (f){
      const st=MR.f[f.id]||{s:0,n:0,best:0};
      st.n++; if (sc.total>st.best) st.best=sc.total;
      win=condMet(f,sc,g);
      if (win){
        newSeal = sc.grade==="S" ? (g.clean&&sc.ind===30?3:2) : 1;
        if (!st.s){ first=true; st.at=today; item=f.it; if (MR.inv.indexOf(f.it)<0) MR.inv.push(f.it); if(!hollow){ gain+=10; parts.push(["첫 격파",10]); }
          const rf=regFoes(f.l); if (f===rf[2] && f.l<5) opened=f.l+1; MR.sel=""; }
        if (newSeal>st.s) st.s=newSeal; else newSeal=0;
      } else st.lose=(st.lose||0)+1;
      MR.f[f.id]=st;
    }
    MR.ng+=gain; MR.n++;
    // 기록
    MR.games.unshift(g); MR.games=MR.games.slice(0,120);
    // 결정적인 순간 (가장 길게 멈춘 곳에서 놓친 수)
    let key=null;
    if (A){
      const st=A.stalls.filter(s=>s.avail&&s.avail.step).sort((a,b)=>b.dur-a.dur);
      st.slice(0,2).forEach((s,k)=>{
        const it={g:s.g.join(""),sol:R.sol,cell:s.avail.step.cell,d:s.avail.step.d,k:s.avail.k,via:s.avail.via||[],l:L,at:s.from,dur:Math.round(s.dur),ts:Date.now(),done:0};
        MR.miss.unshift(it); if(!k) key=it;
      });
      MR.miss=MR.miss.slice(0,30);
      // 완성 단계: 실전에서 도움 없이 그 기법이 필요한 수를 둔 횟수
      if (sc.ind===30){ const mv=mrMoves(A); Object.entries(mv).forEach(([k,n])=>{ const t=MR.tech[k]=MR.tech[k]||{}; t.real=(t.real||0)+n; }); }
    }
    const nr=mrRankCan(), rankUp = nr>MR.rank ? {from:MR.rank,to:nr} : null; if (rankUp) MR.rank=nr;
    mrSave();
    return {L,f,gain,parts,hollow,before,win,first,newSeal,item,opened,rankUp,shieldUsed,key,game:g,A};
  }
  // 초식 단계
  function techLv(k){
    const t=MR.tech[k]||{}, T=TECH.find(x=>x.k===k);
    let L=0;
    if (learned.indexOf(LESSONS[T.les].id)>=0 || t.lesson) L=1;
    if (L>=1 && t.p1) L=2;
    if (L>=2 && t.p2) L=3;
    if (L>=3 && (t.real||0)>=(T.test==="drill"?30:5)) L=4;
    return L;
  }
  function techNext(k){
    const L=techLv(k), T=TECH.find(x=>x.k===k), t=MR.tech[k]||{};
    if (L===0) return "기법 배우기에서 예제를 하나 풀면 입문";
    if (L===1) return (T.test==="drill"?"시험 10문제 중 8개":"시험 5문제 중 4개")+" 맞히면 소성";
    if (L===2) return "다른 날 시험을 다시 통과하고 평균 "+T.tgt+"초 안이면 대성";
    if (L===3) return "실전에서 도움 없이 "+(T.test==="drill"?30:5)+"번 쓰면 완성 ("+(t.real||0)+")";
    return "완성";
  }
