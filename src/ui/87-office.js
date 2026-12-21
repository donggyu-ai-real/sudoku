/* 회사 모드 (v41 스프레드시트 위장 이식).
   - ` 키(또는 판 위 '업무 화면' 버튼)로 언제든 업무 화면을 덮는다. 다시 누르면 돌아온다.
   - 덮는 동안 진행 중인 판(자유 스도쿠·비무·사부 수련·60초 드릴)의 시계를 멈추고, 돌아오면 그대로 이어진다. 입력 상태(고른 칸·메모)는 건드리지 않는다.
   - 설정에서 회사 모드를 켜면 창 제목과 아이콘도 시트처럼 바꾸고, 화면을 밝은 업무용 색으로 낮추며 효과음·연출 알림을 끈다. */
var OFFICE=(function(){
  "use strict";
  const $q=s=>document.querySelector(s);
  const ICON_GAME="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='3' y='3' width='26' height='26' rx='4' fill='%230e0f12'/%3E%3Cpath d='M10 9h12M10 16h12M10 23h12M16 7v18' stroke='%23d18471' stroke-width='1.6'/%3E%3C/svg%3E";
  const ICON_SHEET="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='4' y='3' width='24' height='26' rx='3' fill='%232f6b3f'/%3E%3Cpath d='M9 10h14M9 15h14M9 20h14M15 8v16' stroke='white' stroke-width='1.6'/%3E%3C/svg%3E";
  const OFFICE_TITLE="주간 채널 성과 정리 - 시트", GAME_TITLE="강호록 · 나루터 객잔";
  function seeded(seed,fn){
    let h=1779033703^seed.length; for (let k=0;k<seed.length;k++){ h=Math.imul(h^seed.charCodeAt(k),3432918353); h=h<<13|h>>>19; }
    let a=h>>>0; const rnd=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    const orig=Math.random; Math.random=rnd; try{ return fn(); } finally{ Math.random=orig; }
  }
  function fav(href){ let l=$q("link[rel=icon]"); if (!l){ l=document.createElement("link"); l.rel="icon"; document.head.appendChild(l); } l.href=href; }
  function apply(){
    const on=!!LEG.opts.office;
    document.documentElement.classList.toggle("office",on);
    document.title=on||!$q("#boss").hidden?OFFICE_TITLE:GAME_TITLE; fav(on||!$q("#boss").hidden?ICON_SHEET:ICON_GAME);
    const m=$q("meta[name=theme-color]"); if (m) m.content=on?"#f3f3f3":"#0e0f12";
  }
  const BX={sheets:{},cur:"채널별",edit:null,drag:false,built:false};
  const bxL=c=>String.fromCharCode(65+c);
  const bxN=n=>Math.round(n).toLocaleString("ko-KR");
  const bxEsc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");
  function bxWeeks(){
    const now=new Date(), mon=new Date(now); mon.setHours(0,0,0,0); mon.setDate(now.getDate()-(now.getDay()+6)%7);
    const iso=d=>{ const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())); const dn=t.getUTCDay()||7; t.setUTCDate(t.getUTCDate()+4-dn); const y0=new Date(Date.UTC(t.getUTCFullYear(),0,1)); return Math.ceil(((t-y0)/864e5+1)/7); };
    const md=d=>(d.getMonth()+1)+"/"+d.getDate();
    const ws=[]; for(let i=5;i>=1;i--){ const s=new Date(mon); s.setDate(mon.getDate()-7*i); const e=new Date(s); e.setDate(s.getDate()+6); ws.push({w:"W"+iso(s),s,e,lab:md(s)+"~"+md(e)}); }
    return {ws,mon,md};
  }
  function bxSheet(name,ncol,widths){ return {name,ncol,widths,cells:{},nrow:0,charts:[],sel:{r:4,c:3},anc:null}; }
  function bxPut(sh,r,c,o){ sh.cells[r+","+c]=Object.assign({v:"",n:null,f:null,k:"",st:""},o); if(r+1>sh.nrow) sh.nrow=r+1; }
  function bxGet(sh,r,c){ return sh.cells[r+","+c]; }
  function bxBuild(){
    const W=bxWeeks();
    seeded("boss-"+W.ws[4].w,()=>{
      const R=n=>Math.random()*n;
      const ch=["자연 검색","유료 검색","디스플레이","소셜","이메일","직접 유입","추천"];
      const base={"자연 검색":[42000,.021,58000],"유료 검색":[23000,.034,71000],"디스플레이":[15000,.006,52000],"소셜":[18000,.011,46000],"이메일":[6200,.048,64000],"직접 유입":[21000,.029,69000],"추천":[4800,.019,55000]};
      const notes={"유료 검색":"키워드 입찰 조정","소셜":"릴스 소재 교체","이메일":"뉴스레터 발송 2회","디스플레이":"리타겟팅 소재 테스트"};
      /* --- 채널별 --- */
      const A=bxSheet("채널별",16,[18,70,90,92,92,96,80,74,110,82,150,80,80,80,80,80]);
      const hd=["주차","채널","세션","사용자","신규 사용자","전환","전환율","매출(원)","전주 대비","비고"];
      bxPut(A,0,1,{v:"주간 채널 성과 ("+W.ws[0].lab+" ~ "+W.ws[4].lab+")",k:"ttl ov"});
      bxPut(A,1,1,{v:"기준: 세션 시작 채널 · 단위: 원 · 매주 월요일 집계 · 출처: 웹 분석 도구 주간 내보내기",k:"sub ov"});
      hd.forEach((h,i)=>bxPut(A,3,1+i,{v:h,k:"hd"+(i>=2&&i<=8?" r":"")}));
      const rowsByWeek=[], revs={}; let maxRev=0;
      W.ws.forEach((wk,wi)=>{
        const r0=4+wi*8, rows=[];
        ch.forEach((c,ci)=>{
          const b=base[c], s=b[0]*(0.9+R(.25))*(1+wi*.02), u=s*(.71+R(.08)), n=u*(.38+R(.2)), cv=s*b[1]*(.85+R(.3)), rv=cv*b[2]*(.9+R(.2));
          rows.push({c,s,u,n,cv,rv}); maxRev=Math.max(maxRev,rv);
        });
        rowsByWeek.push(rows);
      });
      W.ws.forEach((wk,wi)=>{
        const r0=4+wi*8, rows=rowsByWeek[wi];
        rows.forEach((x,ci)=>{
          const r=r0+ci, rn=r+1, pv=wi?rowsByWeek[wi-1][ci].rv:null, d=pv?(x.rv/pv-1)*100:null;
          bxPut(A,r,1,{v:wk.w}); bxPut(A,r,2,{v:x.c});
          [x.s,x.u,x.n,x.cv].forEach((v,j)=>bxPut(A,r,3+j,{v:bxN(v),n:Math.round(v),k:"r"}));
          bxPut(A,r,7,{v:(x.cv/x.s*100).toFixed(2)+"%",n:+(x.cv/x.s).toFixed(4),f:"=G"+rn+"/D"+rn,k:"r"});
          bxPut(A,r,8,{v:bxN(x.rv),n:Math.round(x.rv),k:"r",st:"background:linear-gradient(90deg,#cfe3c4 "+(x.rv/maxRev*100).toFixed(0)+"%,transparent "+(x.rv/maxRev*100).toFixed(0)+"%)"});
          bxPut(A,r,9,d==null?{v:"-",k:"r"}:{v:(d>=0?"▲ ":"▼ ")+Math.abs(d).toFixed(1)+"%",n:+(d/100).toFixed(4),f:"=I"+rn+"/I"+(rn-8)+"-1",k:"r "+(d>=0?"up":"dn")});
          bxPut(A,r,10,{v:wi===4&&notes[x.c]?notes[x.c]:"",k:wi===4&&x.c==="유료 검색"?"cm":"",tip:wi===4&&x.c==="유료 검색"?"CPC 전주 대비 12% 상승. 입찰가 하향 vs 예산 증액 검토 필요 (주간회의 안건)":""});
        });
        const r=r0+7, rn=r+1, a=r0+1, z=r0+7, sum=k=>rows.reduce((t,x)=>t+x[k],0);
        bxPut(A,r,1,{v:wk.w,k:"st"}); bxPut(A,r,2,{v:"소계",k:"st"});
        ["s","u","n","cv"].forEach((k,j)=>bxPut(A,r,3+j,{v:bxN(sum(k)),n:Math.round(sum(k)),f:"=SUBTOTAL(9,"+bxL(3+j)+a+":"+bxL(3+j)+z+")",k:"r st"}));
        bxPut(A,r,7,{v:(sum("cv")/sum("s")*100).toFixed(2)+"%",n:+(sum("cv")/sum("s")).toFixed(4),f:"=G"+rn+"/D"+rn,k:"r st"});
        bxPut(A,r,8,{v:bxN(sum("rv")),n:Math.round(sum("rv")),f:"=SUBTOTAL(9,I"+a+":I"+z+")",k:"r st"});
        const pv=wi?rowsByWeek[wi-1].reduce((t,x)=>t+x.rv,0):null, d=pv?(sum("rv")/pv-1)*100:null;
        bxPut(A,r,9,d==null?{v:"-",k:"r st"}:{v:(d>=0?"▲ ":"▼ ")+Math.abs(d).toFixed(1)+"%",n:+(d/100).toFixed(4),f:"=I"+rn+"/I"+(rn-8)+"-1",k:"r st "+(d>=0?"up":"dn")});
        bxPut(A,r,10,{v:"",k:"st"});
      });
      for (let r=44;r<70;r++) bxPut(A,r,0,{v:""});
      const ser=k=>rowsByWeek.map(rows=>rows[ch.indexOf(k)].s);
      A.charts.push({c0:12,r0:3,w:420,h:250,kind:"line",title:"채널별 세션 추이",labels:W.ws.map(x=>x.w),series:[["자연 검색",ser("자연 검색")],["유료 검색",ser("유료 검색")],["직접 유입",ser("직접 유입")],["소셜",ser("소셜")]]});
      A.sel={r:43,c:8};

      /* --- 요약 --- */
      const S=bxSheet("요약",14,[18,120,100,100,90,100,100,80,80,80,80,80,80,80]);
      const L4=rowsByWeek[3], L5=rowsByWeek[4], tot=(rows,k)=>rows.reduce((t,x)=>t+x[k],0);
      bxPut(S,0,1,{v:W.ws[4].w+" 주간 리포트 요약",k:"ttl ov"});
      bxPut(S,1,1,{v:"그로스팀 · "+W.md(W.mon)+"(월) 주간회의용 · 수치는 '채널별' 시트 소계 참조",k:"sub ov"});
      ["지표",W.ws[3].w,W.ws[4].w,"전주 대비","월 목표","목표 진척"].forEach((h,i)=>bxPut(S,3,1+i,{v:h,k:"hd"+(i?" r":"")}));
      const kp=[["세션","s","D"],["사용자","u","E"],["신규 사용자","n","F"],["전환","cv","G"],["전환율",null,"H"],["매출(원)","rv","I"],["객단가(원)",null,null]];
      kp.forEach((k,i)=>{
        const r=4+i, rn=r+1;
        let a,b,fa,fb,isPct=false;
        if (k[1]){ a=tot(L4,k[1]); b=tot(L5,k[1]); fa="='채널별'!"+k[2]+"36"; fb="='채널별'!"+k[2]+"44"; }
        else if (k[0]==="전환율"){ a=tot(L4,"cv")/tot(L4,"s"); b=tot(L5,"cv")/tot(L5,"s"); fa="='채널별'!H36"; fb="='채널별'!H44"; isPct=true; }
        else { a=tot(L4,"rv")/tot(L4,"cv"); b=tot(L5,"rv")/tot(L5,"cv"); fa="=C10/C8"; fb="=D10/D8"; }
        const fmt=v=>isPct?(v*100).toFixed(2)+"%":bxN(v);
        bxPut(S,r,1,{v:k[0]});
        bxPut(S,r,2,{v:fmt(a),n:isPct?+a.toFixed(4):Math.round(a),f:fa,k:"r"});
        bxPut(S,r,3,{v:fmt(b),n:isPct?+b.toFixed(4):Math.round(b),f:fb,k:"r"});
        const d=(b/a-1)*100;
        bxPut(S,r,4,{v:(d>=0?"▲ ":"▼ ")+Math.abs(d).toFixed(1)+"%",n:+(d/100).toFixed(4),f:"=D"+rn+"/C"+rn+"-1",k:"r "+(d>=0?"up":"dn")});
        if (k[1]){ const tg=b*4.3*(1.04+R(.12)), done=b*(1.8+R(.5)); bxPut(S,r,5,{v:bxN(tg),n:Math.round(tg),k:"r"}); const p=done/tg*100; bxPut(S,r,6,{v:p.toFixed(1)+"%",n:+(p/100).toFixed(4),f:"=SUMIFS(원본데이터!F:F,원본데이터!A:A,\">=\"&DATE(YEAR(TODAY()),MONTH(TODAY()),1))/F"+rn,k:"r",st:"background:linear-gradient(90deg,#d9e7f5 "+Math.min(100,p).toFixed(0)+"%,transparent "+Math.min(100,p).toFixed(0)+"%)"}); }
        else { bxPut(S,r,5,{v:"-",k:"r"}); bxPut(S,r,6,{v:"-",k:"r"}); }
      });
      bxPut(S,12,1,{v:"■ 주요 이슈",k:"b ov"});
      const best=[...L5].sort((x,y)=>y.rv-x.rv)[0].c;
      ["· 매출 1위 채널은 "+best+" — 전주와 순위 동일","· 유료 검색 CPC 상승세, 입찰가 하향 조정 vs 예산 증액 결정 필요","· 이메일 전환율 양호 → 발송 빈도 주 2회 유지 제안","· 소셜 릴스 소재 교체 후 유입 추이 1주 더 확인 예정"].forEach((t,i)=>bxPut(S,13+i,1,{v:t,k:"ov"}));
      bxPut(S,18,1,{v:"■ 다음 주 할 일",k:"b ov"});
      ["· 랜딩 페이지 A/B 테스트 결과 정리 (목)","· 12월 프로모션 UTM 규칙 공유","· 채널별 대시보드 필터 오류 수정 요청"].forEach((t,i)=>bxPut(S,19+i,1,{v:t,k:"ov"}));
      for (let r=23;r<45;r++) bxPut(S,r,0,{v:""});
      S.charts.push({c0:8,r0:3,w:380,h:240,kind:"bar",title:W.ws[4].w+" 채널별 매출 (백만 원)",labels:L5.map(x=>x.c.replace(" ","\n")),series:[["매출",L5.map(x=>x.rv/1e6)]]});
      S.sel={r:9,c:3};

      /* --- 원본 데이터 --- */
      const D=bxSheet("원본 데이터",12,[90,84,170,60,74,74,60,100,80,80,80,80]);
      ["날짜","채널","캠페인","기기","세션","사용자","전환","매출(원)"].forEach((h,i)=>bxPut(D,0,i,{v:h,k:"hd flt"+(i>=4?" r":"")}));
      const camp={"자연 검색":["(organic)"],"유료 검색":["brand_kw","generic_kw","competitor_kw"],"디스플레이":["retarget_dec","prospect_dec"],"소셜":["reels_v2","feed_carousel"],"이메일":["newsletter_w","cart_remind"],"직접 유입":["(direct)"],"추천":["(referral)"]};
      let r=1;
      for (let dd=0; dd<35; dd++){
        const day=new Date(W.ws[0].s); day.setDate(day.getDate()+dd);
        const ds=day.getFullYear()+"-"+String(day.getMonth()+1).padStart(2,"0")+"-"+String(day.getDate()).padStart(2,"0");
        ch.forEach(c=>{ const b=base[c], cs=camp[c], cp=cs[Math.floor(R(cs.length))], dv=R(1)<.62?"모바일":"PC";
          const s=b[0]/7*(.6+R(.5))*(dv==="PC"?.45:.75), u=s*(.7+R(.1)), cv=Math.max(0,Math.round(s*b[1]*(.7+R(.6)))), rv=cv*b[2]*(.85+R(.3));
          bxPut(D,r,0,{v:ds}); bxPut(D,r,1,{v:c}); bxPut(D,r,2,{v:cp}); bxPut(D,r,3,{v:dv});
          bxPut(D,r,4,{v:bxN(s),n:Math.round(s),k:"r"}); bxPut(D,r,5,{v:bxN(u),n:Math.round(u),k:"r"}); bxPut(D,r,6,{v:String(cv),n:cv,k:"r"}); bxPut(D,r,7,{v:bxN(rv),n:Math.round(rv),k:"r"}); r++; });
      }
      D.sel={r:1,c:0};
      BX.sheets={"요약":S,"채널별":A,"원본 데이터":D};
    });
  }
  function bxChart(ch,sh){
    const left=40+sh.widths.slice(0,ch.c0).reduce((a,b)=>a+b,0)+8, top=22+ch.r0*22+4;
    const W=ch.w,H=ch.h,px=46,py=34,pw=W-px-14,ph=H-py-46, cols=["#4472c4","#ed7d31","#a5a5a5","#ffc000"];
    const all=ch.series.flatMap(s=>s[1]); let mx=Math.max(...all)*1.1, mn=ch.kind==="bar"?0:Math.min(...all)*.85;
    const step=Math.pow(10,Math.floor(Math.log10((mx-mn)/4))); const st=Math.ceil((mx-mn)/4/step)*step; mn=Math.floor(mn/st)*st; mx=mn+st*4;
    const y=v=>py+ph-(v-mn)/(mx-mn)*ph, n=ch.labels.length;
    let g='';
    for (let i=0;i<=4;i++){ const v=mn+st*i, yy=y(v); g+='<line x1="'+px+'" x2="'+(px+pw)+'" y1="'+yy+'" y2="'+yy+'" stroke="#e4e4e4"/><text x="'+(px-6)+'" y="'+(yy+4)+'" text-anchor="end">'+(v>=1000?bxN(v):+v.toFixed(1))+'</text>'; }
    if (ch.kind==="line"){
      const x=i=>px+pw*(i+.5)/n;
      ch.labels.forEach((l,i)=>g+='<text x="'+x(i)+'" y="'+(py+ph+16)+'" text-anchor="middle">'+l+'</text>');
      ch.series.forEach((s,si)=>{ g+='<polyline fill="none" stroke="'+cols[si]+'" stroke-width="2" points="'+s[1].map((v,i)=>x(i)+","+y(v)).join(" ")+'"/>'+s[1].map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="2.6" fill="'+cols[si]+'"/>').join(""); });
    } else {
      const bw=pw/n*.6, x=i=>px+pw*(i+.5)/n;
      ch.series[0][1].forEach((v,i)=>{ g+='<rect x="'+(x(i)-bw/2)+'" y="'+y(v)+'" width="'+bw+'" height="'+(py+ph-y(v))+'" fill="'+cols[0]+'"/>'; });
      ch.labels.forEach((l,i)=>l.split("\n").forEach((p,j)=>g+='<text x="'+x(i)+'" y="'+(py+ph+14+j*12)+'" text-anchor="middle">'+p+'</text>'));
    }
    const lg=ch.series.length>1?'<div class="lg">'+ch.series.map((s,si)=>'<span><i style="background:'+cols[si]+'"></i>'+s[0]+'</span>').join("")+'</div>':'';
    return '<div class="xch" style="left:'+left+'px;top:'+top+'px;width:'+W+'px"><div class="ct">'+ch.title+'</div><svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'">'+g+'</svg>'+lg+'</div>';
  }
  function bxRender(){
    const sh=BX.sheets[BX.cur], nr=Math.max(sh.nrow,40);
    let h='<table style="width:'+(40+sh.widths.reduce((a,b)=>a+b,0))+'px"><colgroup><col style="width:40px">'+sh.widths.map(w=>'<col style="width:'+w+'px">').join("")+'</colgroup><thead><tr><th class="cn"></th>';
    for (let c=0;c<sh.ncol;c++) h+='<th data-c="'+c+'">'+bxL(c)+'</th>';
    h+='</tr></thead><tbody>';
    for (let r=0;r<nr;r++){
      h+='<tr><th class="rh" data-r="'+r+'">'+(r+1)+'</th>';
      for (let c=0;c<sh.ncol;c++){ const x=bxGet(sh,r,c); h+='<td data-r="'+r+'" data-c="'+c+'"'+(x?(x.k?' class="'+x.k+'"':'')+(x.st?' style="'+x.st+'"':'')+(x.tip?' title="'+bxEsc(x.tip)+'"':''):'')+'>'+(x?bxEsc(x.v):'')+'</td>'; }
      h+='</tr>';
    }
    h+='</tbody></table>'+sh.charts.map(c=>bxChart(c,sh)).join("");
    $q("#bxGrid").innerHTML='<div class="bgw">'+h+'<textarea id="bxIn" spellcheck="false"></textarea></div>';
    $q("#bxGrid").scrollTop=0; $q("#bxGrid").scrollLeft=0;
    const ta=$q("#bxIn"); ta.addEventListener("input",()=>{ if(!BX.edit && ta.value) bxStartEdit(null,true); if(BX.edit) $q("#bossVal").textContent=ta.value; });
    document.querySelectorAll("#boss .bs [data-sh]").forEach(t=>t.classList.toggle("on",t.dataset.sh===BX.cur));
    bxPaint(false);
  }
  function bxTd(r,c){ return $q("#bxGrid").querySelector('td[data-r="'+r+'"][data-c="'+c+'"]'); }
  function bxRange(){ const sh=BX.sheets[BX.cur], a=sh.anc||sh.sel, b=sh.sel; return {r0:Math.min(a.r,b.r),r1:Math.max(a.r,b.r),c0:Math.min(a.c,b.c),c1:Math.max(a.c,b.c)}; }
  function bxPaint(scroll){
    const g=$q("#bxGrid"), sh=BX.sheets[BX.cur], q=bxRange();
    g.querySelectorAll(".on,.in,.fh,.hl").forEach(x=>x.classList.remove("on","in","fh","hl"));
    for (let r=q.r0;r<=q.r1;r++) for (let c=q.c0;c<=q.c1;c++){ const t=bxTd(r,c); if(t) t.classList.add("in"); }
    const cur=bxTd(sh.sel.r,sh.sel.c); if (cur){ cur.classList.add("on"); if(scroll) cur.scrollIntoView({block:"nearest",inline:"nearest"}); }
    const lr=bxTd(q.r1,q.c1); if (lr) lr.classList.add("fh");
    for (let c=q.c0;c<=q.c1;c++){ const t=g.querySelector('th[data-c="'+c+'"]'); if(t) t.classList.add("hl"); }
    for (let r=q.r0;r<=q.r1;r++){ const t=g.querySelector('th[data-r="'+r+'"]'); if(t) t.classList.add("hl"); }
    const single=q.r0===q.r1&&q.c0===q.c1;
    $q("#bossRef").textContent = single ? bxL(sh.sel.c)+(sh.sel.r+1) : (q.r1-q.r0+1)+"R x "+(q.c1-q.c0+1)+"C";
    const x=bxGet(sh,sh.sel.r,sh.sel.c); $q("#bossVal").textContent = x ? (x.f || (x.n!=null&&!/%/.test(x.v)?String(x.n):x.v)) : "";
    let cnt=0,num=0,sum=0,pct=false;
    for (let r=q.r0;r<=q.r1;r++) for (let c=q.c0;c<=q.c1;c++){ const y=bxGet(sh,r,c); if(y&&y.v!==""){ cnt++; if(y.n!=null){ num++; sum+=y.n; if(/%/.test(y.v)) pct=true; } } }
    const f=v=>pct?(v*100).toFixed(2)+"%":(Math.abs(v)<1000&&v%1?v.toFixed(2):bxN(v));
    bxPlaceIn();
    $q("#bossStat").innerHTML = (cnt>1||num) ? (num? "평균: "+f(sum/num)+"<i></i>개수: "+cnt+"<i></i>합계: "+f(sum) : "개수: "+cnt) : "";
  }
  function bxMove(dr,dc,ext){
    const sh=BX.sheets[BX.cur];
    if (ext){ if(!sh.anc) sh.anc={...sh.sel}; } else sh.anc=null;
    sh.sel={r:Math.max(0,Math.min(Math.max(sh.nrow,40)-1,sh.sel.r+dr)),c:Math.max(0,Math.min(sh.ncol-1,sh.sel.c+dc))};
    bxPaint(true);
  }
  function bxPlaceIn(){
    const sh=BX.sheets[BX.cur], t=bxTd(sh.sel.r,sh.sel.c), ta=$q("#bxIn"); if(!t||!ta) return;
    ta.style.left=t.offsetLeft+"px"; ta.style.top=t.offsetTop+"px"; ta.style.width=Math.max(t.offsetWidth,120)+"px"; ta.style.height=t.offsetHeight+"px";
    if (document.activeElement!==ta) ta.focus({preventScroll:true});
  }
  function bxStartEdit(init,keep){
    const sh=BX.sheets[BX.cur], t=bxTd(sh.sel.r,sh.sel.c), ta=$q("#bxIn"); if(!t) return;
    if (sh.anc){ sh.anc=null; bxPaint(false); }
    const x=bxGet(sh,sh.sel.r,sh.sel.c);
    BX.edit={t};
    if (!keep) ta.value = init!=null ? init : (x ? (x.f || (x.n!=null&&!/%/.test(x.v)?String(x.n):x.v)) : "");
    ta.classList.add("ed"); t.classList.add("edc"); bxPlaceIn();
    const n=ta.value.length; ta.setSelectionRange(n,n);
    $q("#bossVal").textContent=ta.value;
  }
  function bxEndEdit(save){
    const E=BX.edit; if(!E) return; BX.edit=null;
    const sh=BX.sheets[BX.cur], t=E.t, ta=$q("#bxIn"), txt=ta.value.trim();
    ta.classList.remove("ed"); t.classList.remove("edc"); ta.value="";
    if (save){
      const r=+t.dataset.r, c=+t.dataset.c, prev=bxGet(sh,r,c)||{};
      const num=/^-?[\d,]+(\.\d+)?%?$/.test(txt)?parseFloat(txt.replace(/,/g,""))/(/%$/.test(txt)?100:1):null;
      const v = txt.startsWith("=") ? "0" : (num!=null && !/%$/.test(txt) ? (num%1?num.toLocaleString("ko-KR"):bxN(num)) : txt);
      const k=((prev.k||"").replace(/\b(r|up|dn)\b/g,"")+(num!=null?" r":"")).replace(/\s+/g," ").trim();
      bxPut(sh,r,c,{v,n:num,f:txt.startsWith("=")?txt:null,k,st:prev.st&&num!=null?prev.st:""});
      t.className=k; t.setAttribute("style",bxGet(sh,r,c).st); t.textContent=v;
    }
    bxPaint(false);
  }
  function bossKey(e){
    const k=e.key, ctrl=e.ctrlKey||e.metaKey;
    if (ctrl && (k==="s"||k==="S")){ e.preventDefault(); const sv=$q("#bxSaved"); sv.textContent="· 저장 중…"; setTimeout(()=>sv.textContent="· 저장됨",700); return; }
    if (e.isComposing || k==="Process"){ return; }
    if (BX.edit){
      if (k==="Enter"){ e.preventDefault(); bxEndEdit(true); bxMove(e.shiftKey?-1:1,0); }
      else if (k==="Tab"){ e.preventDefault(); bxEndEdit(true); bxMove(0,e.shiftKey?-1:1); }
      else if (k==="Escape"){ e.preventDefault(); bxEndEdit(false); }
      return;
    }
    const mv={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[k];
    if (mv){ e.preventDefault(); const n=ctrl?8:1; bxMove(mv[0]*n,mv[1]*n,e.shiftKey); return; }
    if (k==="Enter"){ e.preventDefault(); bxMove(e.shiftKey?-1:1,0); return; }
    if (k==="Tab"){ e.preventDefault(); bxMove(0,e.shiftKey?-1:1); return; }
    if (k==="PageDown"||k==="PageUp"){ e.preventDefault(); bxMove(k==="PageDown"?20:-20,0); return; }
    if (k==="F2"){ e.preventDefault(); bxStartEdit(null); return; }
    if (k==="Delete"||k==="Backspace"){
      e.preventDefault(); const sh=BX.sheets[BX.cur], q=bxRange();
      for (let r=q.r0;r<=q.r1;r++) for (let c=q.c0;c<=q.c1;c++){ const x=bxGet(sh,r,c); if(x){ x.v=""; x.n=null; x.f=null; const t=bxTd(r,c); if(t) t.textContent=""; } }
      bxPaint(false); return;
    }
    if (ctrl || e.altKey) { if(k==="a"||k==="A"){ e.preventDefault(); const sh=BX.sheets[BX.cur]; sh.anc={r:0,c:0}; sh.sel={r:sh.nrow-1,c:sh.ncol-1}; bxPaint(false); } return; }
    if (k.length===1){ bxStartEdit(""); }
  }
  function bossHtml(){
    const grp=(name,items)=>'<div class="rg"><div class="ri">'+items+'</div><div class="rn">'+name+'</div></div>';
    const big=(ic,t)=>'<b class="big"><span>'+ic+'</span>'+t+'</b>', sm=t=>'<i>'+t+'</i>';
    return '<div class="bt"><span class="bq">⟲ ↻</span><b>주간 채널 성과 정리</b><span id="bxSaved">· 저장됨</span><span class="bsr">⌕ 검색 (Alt+Q)</span><span class="bav">G</span></div>'+
      '<div class="bm">'+["파일","홈","삽입","그리기","페이지 레이아웃","수식","데이터","검토","보기","도움말"].map((m,i)=>'<span class="'+(i===1?"on":"")+'">'+m+'</span>').join("")+'<span class="bshare">메모</span><span class="bshare pri">공유</span></div>'+
      '<div class="br">'+
        grp("클립보드",big("▣","붙여넣기")+'<div class="col">'+sm("✂ 잘라내기")+sm("⧉ 복사")+sm("✎ 서식 복사")+'</div>')+
        grp("글꼴",'<div class="col"><div class="row"><i class="dd w1">맑은 고딕 ▾</i><i class="dd">11 ▾</i><i>가<sup>+</sup></i><i>가<sup>−</sup></i></div><div class="row"><i><b>가</b></i><i><em>가</em></i><i><u>가</u></i><i>▦ ▾</i><i><span style="border-bottom:3px solid #ffd400">ab</span> ▾</i><i style="color:#c00">가 ▾</i></div></div>')+
        grp("맞춤",'<div class="col"><div class="row"><i>⫠</i><i>≡</i><i>⫟</i><i>⤢ 텍스트 줄 바꿈</i></div><div class="row"><i>☰</i><i>☷</i><i>☰</i><i>⊞ 병합하고 가운데 맞춤 ▾</i></div></div>')+
        grp("표시 형식",'<div class="col"><div class="row"><i class="dd w1">회계 ▾</i></div><div class="row"><i>₩ ▾</i><i>%</i><i>,</i><i>.0←</i><i>.00→</i></div></div>')+
        grp("스타일",big("▤","조건부<br>서식 ▾")+big("▦","표<br>서식 ▾")+big("▧","셀<br>스타일 ▾"))+
        grp("셀",big("⊕","삽입")+big("⊖","삭제")+big("⚙","서식"))+
        grp("편집",'<div class="col">'+sm("Σ 자동 합계 ▾")+sm("⬇ 채우기 ▾")+sm("◇ 지우기 ▾")+'</div>'+big("⇅","정렬 및<br>필터")+big("⌕","찾기 및<br>선택"))+
      '</div>'+
      '<div class="bf"><span class="xr"><span id="bossRef">I44</span><em>▾</em></span><span class="xi">⋮</span><i>✕</i><i>✓</i><i class="fx">fx</i><span class="xv" id="bossVal"></span></div>'+
      '<div class="bg" id="bxGrid"></div>'+
      '<div class="bs"><span class="nav">◀ ▶</span>'+["요약","채널별","원본 데이터"].map(s=>'<span data-sh="'+s+'">'+s+'</span>').join("")+'<span class="add">+</span></div>'+
      '<div class="bb"><span>준비</span><span class="acc">⛭ 접근성: 계속 진행 가능</span><span class="st" id="bossStat"></span><span class="vw">▦ ▤ ▥</span><span class="zm">− <u><b></b></u> + 100%</span></div>';
  }
  function bxInit(){
    const b=$q("#boss"); if (BX.built) return;
    bxBuild(); b.innerHTML=bossHtml(); BX.built=true; bxRender();
    const g=$q("#bxGrid");
    g.addEventListener("mousedown",e=>{
      const td=e.target.closest("td"); if(!td) { const th=e.target.closest("th"); return; }
      if (BX.edit && BX.edit.t===td){ e.preventDefault(); return; }
      if (BX.edit) bxEndEdit(true);
      e.preventDefault();
      const sh=BX.sheets[BX.cur], p={r:+td.dataset.r,c:+td.dataset.c};
      if (e.shiftKey){ if(!sh.anc) sh.anc={...sh.sel}; sh.sel=p; } else { sh.anc=null; sh.sel=p; BX.drag=true; }
      bxPaint(false);
    });
    g.addEventListener("mouseover",e=>{
      if (!BX.drag) return; const td=e.target.closest("td"); if(!td) return;
      const sh=BX.sheets[BX.cur]; if(!sh.anc) sh.anc={...sh.sel}; sh.sel={r:+td.dataset.r,c:+td.dataset.c}; bxPaint(false);
    });
    document.addEventListener("mouseup",()=>{ BX.drag=false; });
    g.addEventListener("dblclick",e=>{ const td=e.target.closest("td"); if(td) bxStartEdit(null); });
    b.querySelector(".bs").addEventListener("click",e=>{ const t=e.target.closest("[data-sh]"); if(!t||t.dataset.sh===BX.cur) return; if(BX.edit) bxEndEdit(true); BX.cur=t.dataset.sh; bxRender(); });
    b.querySelector(".bm").addEventListener("click",e=>{ const t=e.target.closest("span"); if(!t||t.classList.contains("bshare")) return; b.querySelectorAll(".bm span").forEach(x=>x.classList.toggle("on",x===t)); });
  }
  /* 덮기 · 걷기: 진행 중인 판의 시계만 멈추고 상태는 그대로 둔다 */
  let paused=null, on=false;
  function hold(){
    const p={};
    if (window.FREE&&FREE.F&&!FREE.F.over&&FREE.F.run){ FREE.halt(); p.free=1; }
    if (window.PLAY&&PLAY.P&&!PLAY.P.over&&PLAY.P.run){ PLAY.pause(); p.play=1; }
    if (window.TRAINUI&&TRAINUI.T&&TRAINUI.T.run&&!TRAINUI.T.over){ const T=TRAINUI.T; T.ms+=UI.CLK.now()-T.t0; T.run=false; p.train=1; }
    if (window.DRILL&&DRILL.D.on){ p.drill=UI.CLK.now(); }
    return p;
  }
  function release(p){
    if (!p) return;
    if (p.free&&FREE.F) FREE.begin();
    if (p.play&&PLAY.P) PLAY.cont();
    if (p.train&&TRAINUI.T){ TRAINUI.T.t0=UI.CLK.now(); TRAINUI.T.run=true; }
    if (p.drill&&DRILL.D.on) DRILL.D.end+=UI.CLK.now()-p.drill;
  }
  function toggle(){
    let b=$q("#boss"); if (!b){ b=document.createElement("div"); b.id="boss"; b.className="boss"; b.hidden=true; document.body.appendChild(b); }
    if (b.hidden){ bxInit(); setTimeout(()=>{ BX.built&&bxPlaceIn(); },0); paused=hold(); b.hidden=false; on=true; }
    else { if (BX.edit) bxEndEdit(true); b.hidden=true; on=false; release(paused); paused=null; }
    apply();
  }
  document.addEventListener("keydown",e=>{
    if (e.code==="Backquote"&&!e.ctrlKey&&!e.metaKey&&!e.altKey){ e.preventDefault(); e.stopImmediatePropagation(); toggle(); return; }
    if (on){ e.stopImmediatePropagation(); bossKey(e); }
  },true);
  return {apply,toggle,get on(){ return on; },OFFICE_TITLE};
})();
