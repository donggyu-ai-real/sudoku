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
    {id:"f1", l:1,n:"수련터 사범",  c:{g:"A"},                  it:"r_long",  lk:{beh:"step",hat:"topknot",weapon:"staff",robe:"short"}},
    {id:"f2", l:1,n:"떠돌이 검객",  c:{g:"A",clean:1},          it:"h_black",  lk:{beh:"sway",hat:"torn",weapon:"sword",robe:"short"}},
    {id:"f3", l:1,n:"은거한 고수",  c:{g:"S"},                  it:"b_sash",  lk:{beh:"still",hat:"none",weapon:"none",robe:"long",build:"old"}},
    {id:"f4", l:2,n:"외팔 검객",    c:{g:"A"},                  it:"r_layer", lk:{beh:"turn",hat:"torn",weapon:"sword",robe:"long",oneArm:1}},
    {id:"f5", l:2,n:"검은 삿갓",    c:{g:"A",clean:1},          it:"h_veil",  lk:{beh:"reveal",hat:"black",weapon:"sword",robe:"long"}, need:c=>c.naked>=2},
    {id:"f6", l:2,n:"나루의 주인",  c:{g:"S"},                  it:"r_red",   lk:{beh:"heavy",hat:"none",weapon:"blade",robe:"long",build:"big"}},
    {id:"f7", l:3,n:"추적자",       c:{g:"A"},                  it:"s_long",lk:{beh:"step",hat:"none",weapon:"short",robe:"short"}},
    {id:"f8", l:3,n:"쌍검객",       c:{g:"A",solo:1},           it:"s_twin",  lk:{beh:"sway",hat:"torn",weapon:"twin",robe:"long"}, need:c=>c.naked>=5},
    {id:"f9", l:3,n:"죽림의 검객",  c:{g:"S"},                  it:"h_bamboo", lk:{beh:"still",hat:"bamboo",weapon:"long",robe:"layer"}},
    {id:"f10",l:4,n:"설산의 문지기",c:{g:"A"},                  it:"b_knot",  lk:{beh:"heavy",hat:"none",weapon:"spear",robe:"long",build:"big"}},
    {id:"f11",l:4,n:"백발 검객",    c:{g:"A",clean:1},          it:"s_dark",  lk:{beh:"still",hat:"none",weapon:"long",robe:"long",build:"old"}, need:c=>c.pair>=1},
    {id:"f12",l:4,n:"설산의 주인",  c:{g:"S"},                  it:"b_jade",  lk:{beh:"reveal",hat:"veil",weapon:"sword",robe:"layer"}, need:c=>c.pointing>=2},
    {id:"f13",l:5,n:"호위무사",     c:{g:"A"},                  it:"s_plain", lk:{beh:"heavy",hat:"heuk",weapon:"blade",robe:"long",build:"big"}},
    {id:"f14",l:5,n:"대장로",       c:{g:"A",solo:1},           it:"h_heuk",  lk:{beh:"still",hat:"none",weapon:"staff",robe:"long",build:"old"}},
    {id:"f15",l:5,n:"무림맹주",     c:{g:"S"},                  it:"r_plain", lk:{beh:"still",hat:"crown",weapon:"none",robe:"plain"}}
  ];
  const FOED={"f1": "크로스해칭만으로 끝까지 풀리는 판이에요.", "f2": "실수 없이 마무리하는 연습이에요. 스스로 고친 오답은 괜찮아요.", "f3": "쉬움을 기준 시간 안에 깔끔하게 끝내야 해요.", "f4": "하나만 남은 칸이 처음 섞여 나와요.", "f5": "하나만 남은 칸이 두 번 이상 필요해요. 넣기 전에 한 번 더 확인하세요.", "f6": "보통 기법을 고르게 써야 하는 종합 시험이에요.", "f7": "단서가 적어 행·열 찾기를 자주 섞어야 해요.", "f8": "하나만 남은 칸이 다섯 번 이상 나와요. 도움 없이 끝내야 해요.", "f9": "어려움을 S로 끝내야 하는 지역 시험이에요.", "f10": "후보 정리 기법이 처음 필요해요.", "f11": "네이키드 페어가 꼭 필요한 판이에요.", "f12": "포인팅이 두 번 이상 필요한 판이에요.", "f13": "X-Wing이 필요한 판이에요.", "f14": "도움 없이 X-Wing까지 직접 찾아야 해요.", "f15": "전문가를 S로 끝내야 해요."};
  const ITEMS={
    h_torn:{s:"hat",n:"해진 삿갓",v:"torn"},  h_black:{s:"hat",n:"넓은 삿갓",v:"black"}, h_bamboo:{s:"hat",n:"죽립",v:"bamboo"}, h_veil:{s:"hat",n:"면사 삿갓",v:"veil"}, h_heuk:{s:"hat",n:"흑립",v:"heuk"},
    r_short:{s:"robe",n:"해진 단의",v:"short"}, r_long:{s:"robe",n:"낡은 장포",v:"long"}, r_red:{s:"robe",n:"붉은 안감 장포",v:"red"}, r_layer:{s:"robe",n:"어깨 겉옷",v:"layer"}, r_plain:{s:"robe",n:"무명 장포",v:"plain"},
    s_iron:{s:"sword",n:"낡은 철검",v:"iron"}, s_long:{s:"sword",n:"곧은 장검",v:"long"}, s_twin:{s:"sword",n:"쌍검",v:"twin"}, s_dark:{s:"sword",n:"묵검",v:"dark"}, s_plain:{s:"sword",n:"무명검",v:"plain"},
    b_none:{s:"belt",n:"없음",v:"none"}, b_sash:{s:"belt",n:"붉은 허리끈",v:"sash"}, b_jade:{s:"belt",n:"옥패",v:"jade"}, b_knot:{s:"belt",n:"흰 매듭",v:"knot"}
  };
  const FOEAB={"f1": "기본기", "f2": "정확성", "f3": "속도", "f4": "기본기", "f5": "정확성", "f6": "종합", "f7": "행·열 찾기", "f8": "혼자 힘", "f9": "속도", "f10": "후보 정리", "f11": "후보 비교", "f12": "후보 정리", "f13": "고급 기법", "f14": "혼자 힘", "f15": "종합"};
  FOES.forEach(f=>{ f.d=FOED[f.id]; f.ab=FOEAB[f.id]; });
  const SLOTS=[["hat","삿갓"],["robe","장포"],["sword","검"],["belt","허리"]];
  const SEALN=["미격파","격파","S 격파","완승"];
  const MR_RANKS=[
    {n:"삼류"},
    {n:"이류",ng:15, reg:1},
    {n:"일류",ng:30, reg:2},
    {n:"절정",ng:60, reg:3},
    {n:"초절정",ng:120,reg:4},
    {n:"화경",ng:180,reg:5},
    {n:"현경",ng:300,master:5}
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
  const TECHD={box:"박스 하나에서 어떤 숫자가 들어갈 자리가 한 곳뿐인지 찾는 기법이에요.",line:"행이나 열 하나에서 어떤 숫자가 들어갈 자리가 한 곳뿐인지 찾는 기법이에요.",
    naked:"한 칸에 들어갈 수 있는 숫자가 하나만 남은 경우를 찾는 기법이에요.",pointing:"박스 안의 후보가 한 줄에만 있으면, 그 줄의 다른 칸에서 그 후보를 지우는 기법이에요.",
    pair:"두 칸에 같은 후보 두 개만 남으면, 같은 줄의 다른 칸에서 그 두 후보를 지우는 기법이에요.",xwing:"두 줄에서 한 숫자의 자리가 네 꼭짓점으로 맞물릴 때 후보를 지우는 기법이에요."};
  // 숙련 표식: 미습득 점선 → 입문 테두리 → 소성 붓선 → 대성 붉은 테두리 → 완성 인장
  function techMark(L,sz){ sz=sz||30; const c=L>=3?"#a9473c":L>=1?"#8a857c":"#3e3f46";
    return '<svg class="tmk l'+L+'" width="'+sz+'" height="'+sz+'" viewBox="0 0 30 30" aria-hidden="true">'+
      (L===4?'<rect x="3" y="3" width="24" height="24" fill="#6b2c25" stroke="#a9473c" stroke-width="1.4"/><rect x="7" y="7" width="16" height="16" fill="none" stroke="#d9a79c" stroke-width="1"/>':
       '<rect x="3" y="3" width="24" height="24" fill="none" stroke="'+c+'" stroke-width="'+(L>=3?1.8:1.2)+'"'+(L===0?' stroke-dasharray="3 3"':'')+'/>')+
      (L>=2&&L<4?'<path d="M8 19 C12 14 16 12 22 10" fill="none" stroke="'+(L>=3?"#d18471":"#c9c2b5")+'" stroke-width="2.2" stroke-linecap="round"/>':'')+
      (L===1?'<path d="M10 18 L20 12" stroke="#8a857c" stroke-width="1" stroke-linecap="round"/>':'')+'</svg>'; }
  const KIND=k=>k==="box"?"박스 크로스해칭":k==="line"?"행·열 찾기":k==="naked"?"하나만 남은 칸":"후보 정리 기법";

  function mrLoad(){
    let m=ST.get("mr",null);
    if (!m || m.v!==2){
      const old=m||{};
      m={v:2,ngs:2,name:old.name||"",ng:0,rank:0,f:{},eq:{hat:"h_torn",robe:"r_short",sword:"s_iron",belt:"b_none"},inv:["h_torn","r_short","s_iron","b_none"],
         games:[],miss:[],tech:{},days:{},shield:1,shWeek:"",sel:"",n:0,dayFirst:"",trainDay:""};
      ST.set("mr",m);
    }
    if (m.ngs!==2){ m.ng=Math.round((m.ng||0)/3.5); m.ngs=2; ST.set("mr",m); } // v34: 내공 단위를 무협 기준(1갑자=절정)으로 맞춤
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
  const condText=(f,short)=>(short?"":LVN[f.l]+" · ")+(f.c.g==="S"?"S등급":"A등급 이상")+(f.c.clean?" · 제출 오답 없이":"")+(f.c.solo?" · 도움 없이":"");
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
  // 조건 항목별 결과 (결과 화면의 ✓/✕)
  function condList(f,sc,g){
    const need=f.c.g==="S"?95:85, out=[];
    out.push({t:f.c.g==="S"?"S등급 (95점 이상)":"A등급 이상 (85점 이상)", ok:sc.total>=need, v:sc.total+"점 "+sc.grade+(sc.total<need?" · "+(need-sc.total)+"점 모자람":"")});
    if (f.c.clean) out.push({t:"제출 오답 없이", ok:g.clean, v:g.clean?(g.fixed?"고친 오답 "+g.fixed+"개는 괜찮아요":"없음"):"제출 오답 "+g.rev+"개"});
    if (f.c.solo) out.push({t:"도움 없이", ok:sc.ind===30, v:sc.ind===30?"없음":sc.cuts.filter(c=>!/^오답/.test(c)).join(", ")});
    return out;
  }
  function condGap(f,sc,g){ return condList(f,sc,g).filter(c=>!c.ok).map(c=>c.t+" · "+c.v).join(" / "); }
  // 입력이 사람이 할 수 없을 만큼 빠른 판 (애매하면 인정)
  function hollowGame(){
    const ms=(P.log||[]).filter(e=>(e.a==="place"||e.a==="enter"||e.a==="wrong")&&e.ms).map(e=>e.ms);
    if (ms.length<15) return false;
    let fast=0; for (let k=1;k<ms.length;k++) if (ms[k]-ms[k-1]<600) fast++;
    return fast/(ms.length-1)>=.8 && P.sec<parNow()*.25;
  }
  function moveMedian(){
    const ms=(P.log||[]).filter(e=>(e.a==="place"||e.a==="enter")&&e.ms).map(e=>e.ms), d=[];
    for (let k=1;k<ms.length;k++) d.push((ms[k]-ms[k-1])/1000);
    d.sort((a,b)=>a-b); return d.length?d[(d.length/2)|0]:0;
  }
  // 그 판 상태에서 i칸의 d가 싱글로 확정되나
  function singleAt(g,i,d){
    const c=basicCands(g); if (g[i]||!(c[i]&(1<<d))) return false;
    if (SV.pc(c[i])===1) return true;
    return [UNITS[ROW(i)],UNITS[9+COL(i)],UNITS[18+BOX(i)]].some(u=>u.cells.filter(j=>!g[j]&&(c[j]&(1<<d))).length===1);
  }
  function mrRankCan(){
    let r=0;
    for (let k=1;k<MR_RANKS.length;k++){ const R=MR_RANKS[k];
      const ok = MR.ng>=R.ng && (R.reg ? regDone(R.reg) : isMastered(R.master));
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
  // 숙달: 최근 10판 중 S 7번. 숙달 표시, 연대기, 현경 조건이 모두 이 함수를 써요
  function isMastered(l){ const m=masteryOf(l); return m.n>=10 && m.s>=7; }
  // 기량: 같은 난이도 최근 판으로 계산
  function mainLevel(){ const c={}; MR.games.slice(0,20).forEach(g=>c[g.l]=(c[g.l]||0)+1); let b=mrCurFoe().l,m=0; Object.entries(c).forEach(([l,n])=>{ if(n>m||(n===m&&+l>b)){m=n;b=+l;} }); return b; }
  function skillOf(list){
    if (list.length<5) return null;
    const med=a=>{ const s=a.slice().sort((x,y)=>x-y); return s.length?s[(s.length/2)|0]:0; };
    const mv=med(list.map(x=>x.mv)), cl=list.filter(x=>x.clean).length/list.length, so=list.filter(x=>x.solo).length/list.length, ch=list.reduce((a,x)=>a+(x.ch||0),0)/list.length;
    const l=list[0].l, ideal=PAR[l]/50, cl01=v=>Math.max(0,Math.min(100,Math.round(v)));
    return {mv,cl,so,ch, eye:cl01((2.6-mv/ideal)/2*100), prec:cl01(cl*100), grit:cl01(so*100), chain:cl01(ch*200), n:list.length};
  }
  function skillNow(lv){ const l=lv||mainLevel(); return {l, cur:skillOf(gamesOf(l,15)), prev:skillOf(MR.games.filter(g=>g.l===l && g.ts<Date.now()-7*864e5).slice(0,15))}; }

  // 판에서 쓸 수 있었던 기법 (자동 분석)
  function mrMoves(A){
    const out={};
    A.places.forEach(m=>{ let k=m.k||"box";
      if (k==="adv"){ const v=m.via||[]; k = v.indexOf("xwing")>=0?"xwing" : v.some(x=>x==="pair"||x==="triple"||x==="hpair")?"pair" : "pointing"; }
      if (!TECH.find(t=>t.k===k)) return; out[k]=(out[k]||0)+1; });
    return out;
  }
  // 연대기: 처음 일어난 일만 남겨요
  function chron(id,t,x){ MR.chron=MR.chron||[]; if (MR.chron.some(e=>e.id===id)) return; MR.chron.push(Object.assign({id,t,d:todayStr(),ts:Date.now()},x||{})); if (MR.chron.length>200) MR.chron=MR.chron.slice(-200); }
  if (!MR.chron){ MR.chron=[]; // 예전 기록에서 채우기
    FOES.forEach(f=>{ const st=MR.f[f.id]; if (st&&st.s&&st.at) MR.chron.push({id:"foe-"+f.id,t:f.n+" 격파",d:st.at,ts:Date.parse(st.at)||0}); });
    Object.keys(MR.firstS||{}).forEach(L=>{ const fs=MR.firstS[L]; if (fs&&fs.at) MR.chron.push({id:"fs-"+L,t:LVN[L]+" 첫 S등급 · "+fs.s+"점",d:fs.at,ts:Date.parse(fs.at)+1,fs:+L}); });
    MR.chron.sort((a,b)=>a.ts-b.ts); mrSave(); }
  // 격파를 가로막은 원인: 감점 하나를 없앴다면 이겼는지로 판단해요
  // x: {s, tm, ac, ind, clean, solo}. 돌려주는 값: wrong(제출 오답) · help(도움) · time(시간) · mix(여러 감점이 겹침) · null(이김)
  function lossCause(f,x){
    const need=f.c.g==="S"?95:85;
    if (f.c.clean && x.clean===false) return "wrong";
    if (f.c.solo && x.solo===false) return "help";
    const gap=need-x.s; if (gap<=0) return null;
    if (x.tm==null||x.ac==null||x.ind==null) return "unknown";
    const L=[["time",x.tm!=null?40-x.tm:null],["wrong",x.ac!=null?30-x.ac:null],["help",x.ind!=null?30-x.ind:null]].filter(a=>a[1]!=null&&a[1]>=gap).sort((a,b)=>b[1]-a[1]);
    return L.length ? L[0][0] : "mix";
  }
  function peakOf(w){ const n=w.length; return {avg:+(w.reduce((a,x)=>a+x.s,0)/n).toFixed(1), s:w.filter(x=>x.g==="S").length, t:Math.round(w.reduce((a,x)=>a+x.t,0)/n), clean:w.filter(x=>x.clean).length, n, from:w[n-1].ts, to:w[0].ts}; }
  function keepTag(rid,tag,on,R,g){ const K=ST.get("keep",{}); let e=K[rid];
    if (on){ if (!e){ if (!R) R=ST.get("reps",[]).find(x=>x&&String(x.rid)===String(rid)); if (!R) return false; e=K[rid]=Object.assign({},R,{g:g||MR.games.find(x=>String(x.rid)===String(rid)),tags:[]}); } if (e.tags.indexOf(tag)<0) e.tags.push(tag); }
    else if (e){ e.tags=e.tags.filter(t=>t!==tag); if (!e.tags.length) delete K[rid]; }
    ST.set("keep",K); return true; }
  // 예전 기록으로 전성기 채우기
  [1,2,3,4,5].forEach(L=>{ MR.lv=MR.lv||{}; if (MR.lv[L]&&MR.lv[L].peak) return; const all=MR.games.filter(x=>x.l===L); let best=null;
    for (let i=0;i+10<=all.length;i++){ const pk=peakOf(all.slice(i,i+10)); if (!best||pk.avg>best.avg||(pk.avg===best.avg&&pk.s>best.s)) best=pk; }
    if (best){ MR.lv[L]=MR.lv[L]||{ts0:all[all.length-1].ts,n:all.length,best:Math.max(...all.map(x=>x.s)),t5:all.slice(-5).reverse().map(x=>x.t)}; MR.lv[L].peak=best; } });
  // 실전 한 판이 끝났을 때
  function mrAfterGame(sc,R){
    const L=P.level, f=MRX.foe && MRX.foe.l===L ? MRX.foe : null;
    const before={ng:MR.ng,rank:MR.rank,seal:f?seal(f.id):0};
    let A=null, D=null; try{ A=analyze(R); D=deepAnalyze(R,A); }catch(e){}
    const rev=P.rev||0, mis=P.mis||0;
    const g={l:L,ts:Date.now(),s:sc.total,g:sc.grade,t:P.sec,mv:+moveMedian().toFixed(1),clean:rev===0,flawless:mis===0,rev,fixed:Math.max(0,mis-rev),solo:sc.ind===30,ch:D?+D.chainRate.toFixed(2):0,foe:f?f.id:"",tm:sc.time,ac:sc.acc,ind:sc.ind};
    // 기법별 한 수 평균 시간 (그 기법으로 풀리는 칸을 채우기까지)
    if (A&&A.tech){ g.tk={}; ["box","line","naked"].forEach(k=>{ const t=A.tech[k]; if (t&&t.n>=2) g.tk[k]=[t.n,+(t.sum/t.n).toFixed(1)]; }); }
    const shieldUsed=mrMarkDay();
    const today=todayStr(), firstToday = MR.dayFirst!==today;
    const base=1+L; let gain=base; const parts=[[LVN[L]+" 완주",base]];
    const perf=Math.round(sc.total/25); if (perf){ gain+=perf; parts.push(["성과",perf]); }
    if (firstToday){ gain+=1; parts.push(["오늘 첫 완주",1]); MR.dayFirst=today; }
    { const LV0=(MR.lv||{})[L]; if (L===mainLevel() && LV0 && LV0.n>=3 && sc.total>LV0.best && MR.bestDay!==today){ gain+=2; parts.push(["최고 기록 경신",2]); MR.bestDay=today; } }
    // 상대
    let win=false, first=false, newSeal=0, item=null, opened=null, tries=0, from=null, conds=null;
    if (f){
      const st=MR.f[f.id]||{s:0,n:0,best:0};
      st.n++; tries=st.n; st.first=st.first||today;
      if (st.s0==null) st.s0=(st.hist&&st.hist.length===st.n-1&&st.hist[0]!=null)?st.hist[0]:sc.total;
      st.hist=(st.hist||[]).concat(sc.total).slice(-10); from=st.s0;
      if (sc.total>st.best) st.best=sc.total;
      conds=condList(f,sc,g); win=conds.every(c=>c.ok);
      if (win){
        newSeal = sc.grade==="S" ? (g.flawless&&sc.ind===30?3:2) : 1;
        if (!st.s){ first=true; st.at=today; st.winAt=st.n; item=f.it; if (MR.inv.indexOf(f.it)<0) MR.inv.push(f.it); gain+=3; parts.push(["첫 격파",3]);
          const rf=regFoes(f.l); if (f===rf[2] && f.l<5) opened=f.l+1; MR.sel=""; }
        if (newSeal>st.s) st.s=newSeal; else newSeal=0;
      } else st.lose=(st.lose||0)+1;
      MR.f[f.id]=st;
    }
    // 난이도별 첫 S
    MR.firstS=MR.firstS||{}; let firstS=null;
    // 난이도별 영구 통계 (최근 120판 기록과 별도)
    MR.lv=MR.lv||{}; const prevL=MR.games.filter(x=>x.l===L);
    const LV=MR.lv[L]=MR.lv[L]||{ts0:prevL.length?prevL[prevL.length-1].ts:Date.now(),n:prevL.length,best:prevL.length?Math.max(...prevL.map(x=>x.s)):0,t5:prevL.slice(-5).reverse().map(x=>x.t)};
    const bestBefore=LV.n?LV.best:null;
    LV.n++; LV.best=Math.max(LV.best||0,sc.total); if (LV.t5.length<5) LV.t5.push(P.sec);
    if (sc.grade==="S" && !MR.firstS[L]){
      const prev=prevL, avg=a=>a.length?Math.round(a.reduce((s,x)=>s+x,0)/a.length):0;
      const rec5=[g].concat(prev.slice(0,4)).map(x=>x.t);
      firstS={l:L,at:today,s:sc.total,n:LV.n,days:Math.round((Date.now()-LV.ts0)/864e5),
        best0:bestBefore,t0:LV.t5.length>=5&&LV.n>5?avg(LV.t5):null,t1:LV.n>5?avg(rec5):null};
      LV.firstS=firstS;
      MR.firstS[L]={at:today,s:sc.total,n:firstS.n};
    }
    MR.ng+=gain; MR.n++;
    g.rid=R&&R.rid; MR.games.unshift(g); MR.games=MR.games.slice(0,120);
    // 나의 전성기: 같은 난이도 연속 10판의 평균이 가장 높았던 때 (기록에서 사라져도 남아요)
    { const w=MR.games.filter(x=>x.l===L).slice(0,10); if (w.length===10){ const pk=peakOf(w); MR.lv=MR.lv||{}; const LVp=MR.lv[L]=MR.lv[L]||{ts0:Date.now(),n:0,best:0,t5:[]};
      if (!LVp.peak || pk.avg>LVp.peak.avg || (pk.avg===LVp.peak.avg && pk.s>LVp.peak.s)) LVp.peak=pk; } }
    // 결정적인 순간: 진 원인에 따라
    let key=null, cause=null, extra=null;
    const log=R.log||[];
    if (f && !win){
      const lc=lossCause(f,{s:sc.total,tm:sc.time,ac:sc.acc,ind:sc.ind,clean:rev===0,solo:sc.ind===30});
      if (lc==="mix"){ const m=[["stall",40-sc.time],["wrong",30-sc.acc],["help",30-sc.ind]].sort((a,b)=>b[1]-a[1]); cause=m[0][0]; }
      else cause = lc==="time" ? "stall" : lc||"stall";
      g.lc=lc;
    }
    const mk=(gs,cell,d,k,via,at,dur,why,mark,wd)=>({g:gs,sol:R.sol,cell,d,k,via:via||[],l:L,at,dur,ts:Date.now(),done:0,why,mark,wd});
    if (cause==="wrong"){
      const revAt=(log.find(e=>e.a==="check"&&(e.k==="full"||e.k==="fix"))||{}).t;
      const ws=log.filter(e=>e.a==="wrong"&&e.g&&(revAt==null||e.t<=revAt)).filter(e=>!log.some(x=>x!==e&&x.i===e.i&&(x.a==="place"||x.a==="enter"||x.a==="erase")&&x.t>=e.t&&(revAt==null||x.t<revAt)&&log.indexOf(x)>log.indexOf(e)));
      const e=ws[0]||log.find(x=>x.a==="wrong"&&x.g);
      if (e){ const gs=parse(e.g), m=firstMove(gs.slice()), right=+R.sol[e.i];
        const det=singleAt(gs,e.i,right);
        key=mk(e.g,m&&m.step?m.step.cell:e.i,m&&m.step?m.step.d:right,m?m.k:"box",m&&m.via,e.t,0,"wrong",e.i,e.d);
        key.det=det; key.right=right; }
    }
    if (cause==="help"){
      const e=log.find(x=>x.a==="hint"&&x.g) ;
      if (e){ const gs=parse(e.g), m=firstMove(gs.slice()); key=mk(e.g.replace(/./g,(ch,k)=>ch!=="0"&&+ch!==+R.sol[k]?"0":ch),e.i!=null?e.i:(m&&m.step.cell),e.d!=null?e.d:(m&&m.step.d),m?m.k:"box",m&&m.via,e.t,0,"help"); }
    }
    if (A){
            const memo=s=>log.filter(e=>e.a==="note"&&e.t>s.from&&e.t<=s.to).length>=3;
      // 메모로 후보를 정리하던 구간은 멈춘 구간으로 치지 않아요
      // 같은 칸을 여러 번 고치던 구간(판단 재검토)과 아무 입력이 없던 긴 구간(자리 비움일 수 있음)도 빼요
      const evIn=s=>log.filter(e=>e.t>s.from&&e.t<=s.to);
      const redo=s=>{ const c={}; evIn(s).forEach(e=>{ if (e.i!=null&&/^(erase|undo|enter|place|wrong)$/.test(e.a)) c[e.i]=(c[e.i]||0)+1; }); return Object.keys(c).some(i=>c[i]>=3); };
      const idle=s=>evIn(s).filter(e=>e.a!=="place").length===0 && s.dur>Math.max(90,(A.med||10)*6);
      const st=A.stalls.filter(s=>s.avail&&s.avail.step&&!memo(s)&&!redo(s)&&!idle(s)).sort((a,b)=>b.dur-a.dur);
      const s0=st[0];
      if (s0){ const it=mk(s0.g.join(""),s0.avail.step.cell,s0.avail.step.d,s0.avail.k,s0.avail.via,s0.from,Math.round(s0.dur),"stall"); it.memo=memo(s0);
        if (!key && (cause==="stall"||!cause)) key=it; else extra=it; }
      if (key){ key.rid=R&&R.rid; MR.miss.unshift(key); } if (extra){ extra.rid=R&&R.rid; MR.miss.unshift(extra); }
      MR.miss=MR.miss.slice(0,30);
      if (sc.ind===30){ const mv=mrMoves(A); Object.entries(mv).forEach(([k,n])=>{ const t=MR.tech[k]=MR.tech[k]||{}; t.real=(t.real||0)+n; }); }
    }
    const nr=mrRankCan(), rankUp = nr>MR.rank ? {from:MR.rank,to:nr} : null; if (rankUp) MR.rank=nr;
    // 연대기
    const snap={lk:lookOfMe(),l:L};
    // 중요한 판은 상세 기록을 따로 계속 남겨요 (일반 판은 최근 30판)
    if (R&&R.rid){ const tags=[]; if (firstS) tags.push("첫 S"); if (win&&first&&f===regFoes(f.l)[2]) tags.push("지역 정복");
      const LV=MR.lv&&MR.lv[L]; if (LV && sc.total>=LV.best && sc.total>(LV.keepBest||0)){ tags.push("최고 기록"); if (LV.bestRid) keepTag(LV.bestRid,"최고 기록",false); LV.bestRid=R.rid; LV.keepBest=sc.total; }
      tags.forEach(t=>keepTag(R.rid,t,true,R,g)); }
    if (win && first){ chron("win1","첫 비무 승리"); chron("foe-"+f.id,f.n+" 격파",Object.assign({big:1,sub:((MR.f[f.id].n||1)>1?MR.f[f.id].n+"번째 도전 · ":"첫 도전 · ")+sc.total+"점",it:ITEMS[f.it].n,flk:f.lk},snap)); if (f===regFoes(f.l)[2]) chron("reg-"+f.l,MR_REG[f.l].n+" 정복",Object.assign({big:1,sub:LVN[f.l]+" 상대 셋을 모두 꺾음"},snap)); }
    if (firstS) chron("fs-"+L,LVN[L]+" 첫 S등급 · "+sc.total+"점",Object.assign({fs:L,big:1,sub:(firstS.n>1?firstS.n+"번째 도전":"첫 판")},snap));
    if (rankUp) chron("rank-"+rankUp.to,MR_RANKS[rankUp.to].n+" 도달",Object.assign({big:1,sub:"내공 "+mrNg(MR.ng)},snap));
    { if (regDone(L) && isMastered(L)) chron("mst-"+L,LVN[L]+" 숙달",Object.assign({big:1,sub:"최근 10판 중 S 7번 이상"},snap)); }
    mrSave();
    return {L,f,gain,parts,before,win,first,newSeal,item,opened,rankUp,shieldUsed,key,extra,cause,conds,tries,from,firstS,game:g,A};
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
  // 실전 변화: 이 기법으로 풀리는 칸을 채우기까지 걸린 평균 시간, 이전 5판 → 최근 5판
  function techReal(k){
    const gs=MR.games.filter(x=>x.tk&&x.tk[k]); if (gs.length<4) return {n:gs.length};
    const av=a=>{ const n=a.reduce((s,x)=>s+x.tk[k][0],0); return n?a.reduce((s,x)=>s+x.tk[k][0]*x.tk[k][1],0)/n:0; };
    const cur=gs.slice(0,5), prev=gs.slice(5,10);
    return {n:gs.length, cur:+av(cur).toFixed(1), prev:prev.length>=2?+av(prev).toFixed(1):null, nc:cur.length, np:prev.length};
  }
  function techRealTxt(k){ if (["box","line","naked"].indexOf(k)<0) return "";
    const r=techReal(k); if (r.cur==null) return '<p class="treal"><span>실전 변화</span><b>측정 중 · '+r.n+' / 4판</b></p>';
    return '<p class="treal"><span>실전에서 이 기법으로 풀 수 있었던 수의 입력 간격 평균</span><b>'+(r.prev!=null?r.prev+'초 → ':'')+r.cur+'초</b>'+(r.prev!=null?'<i class="'+(r.cur<=r.prev?"up":"dn")+'">'+(r.cur<=r.prev?"":"+")+(r.cur-r.prev).toFixed(1)+'초</i>':'')+'</p>'+
      '<p class="tnx">'+(r.prev!=null?'이전 '+r.np+'판과 최근 '+r.nc+'판 비교예요. ':'최근 '+r.nc+'판 기준이에요. ')+'앞 수를 넣은 뒤 이 유형의 수를 넣기까지 걸린 시간이라, 다른 곳을 살펴본 시간도 들어가요.</p>'; }
  function techNext(k){
    const L=techLv(k), T=TECH.find(x=>x.k===k), t=MR.tech[k]||{};
    if (L===0) return "기법 배우기에서 예제를 하나 풀면 입문";
    if (L===1) return (T.test==="drill"?"시험 10문제 중 8개":"시험 5문제 중 4개")+" 맞히면 소성";
    if (L===2) return "다른 날 시험을 다시 통과하고 평균 "+T.tgt+"초 안이면 대성";
    if (L===3) return "도움 없이 푼 실전에서 이 기법으로 풀리는 수를 "+(T.test==="drill"?30:5)+"번 채우면 완성 ("+(t.real||0)+")";
    return "완성";
  }
