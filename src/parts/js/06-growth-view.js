  /* ================= 나의 성장 ================= */
  const GX={lv:0};
  function histTs(h){
    if (h.ts) return h.ts;
    const m=/^(\d+)\/(\d+)(?: (\d+):(\d+))?/.exec(h.d||""); if(!m) return null;
    const now=new Date(); let y=now.getFullYear(); if (+m[1]>now.getMonth()+1) y--;
    return new Date(y,+m[1]-1,+m[2],+(m[3]||12),+(m[4]||0)).getTime();
  }
  const tScore=h=> h.tm!=null ? h.tm : (()=>{ const r=h.t/PAR[h.l]; return r<=.6?40:r>=2?5:Math.round(40-(r-.6)/1.4*35); })();
  const aScore=h=> h.ac!=null ? h.ac : Math.max(0,30-8*(h.m||0));
  const iScore=h=> h.in!=null ? h.in : Math.max(0,30-6*(h.h||0));
  function skillsOf(g){
    if (!g.length) return null;
    const av=f=>g.reduce((a,x)=>a+f(x),0)/g.length;
    const sc=g.map(x=>x.s), mu=av(x=>x.s), sd=Math.sqrt(g.reduce((a,x)=>a+(x.s-mu)*(x.s-mu),0)/g.length);
    return [Math.round(av(tScore)/40*100), Math.round(av(aScore)/30*100), Math.round(av(iScore)/30*100), Math.round(av(x=>x.l)*20), Math.round(Math.max(0,100-sd*3))];
  }
  const SKN=["속도","정확도","혼자 힘","난이도","꾸준함"];
  function radarSvg(cur,prev,col){
    const C=120,Rr=78, ang=k=>(-90+k*72)*Math.PI/180, P2=(k,v)=>[C+Math.cos(ang(k))*Rr*v/100, C+Math.sin(ang(k))*Rr*v/100];
    const poly=v=>v.map((x,k)=>P2(k,Math.max(4,x)).map(n=>n.toFixed(1)).join(",")).join(" ");
    let g='<svg class="radar" viewBox="0 0 240 240" role="img" aria-label="실력 레이더">';
    [25,50,75,100].forEach(t=>g+='<polygon points="'+poly([t,t,t,t,t])+'" fill="none" stroke="var(--rule)" stroke-width="1"/>');
    for (let k=0;k<5;k++){ const p=P2(k,100); g+='<line x1="'+C+'" y1="'+C+'" x2="'+p[0]+'" y2="'+p[1]+'" stroke="var(--rule)"/>'; }
    if (prev) g+='<polygon points="'+poly(prev)+'" fill="none" stroke="var(--faint)" stroke-width="1.6" stroke-dasharray="4 3"/>';
    g+='<polygon points="'+poly(cur)+'" fill="'+col+'" fill-opacity=".22" stroke="'+col+'" stroke-width="2.2"/>';
    cur.forEach((v,k)=>{ const p=P2(k,Math.max(4,v)); g+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3.2" fill="'+col+'"/>'; });
    SKN.forEach((n,k)=>{ const p=P2(k,128); g+='<text x="'+p[0]+'" y="'+(p[1]+4)+'" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)" font-family="Gothic A1,sans-serif">'+n+'</text>'; });
    return g+'</svg>';
  }
  function journey(RT){
    const pts=RT.hist, n=pts.length, t=tierOf(RT.r);
    const rs=pts.map(x=>x.r);
    let lo=Math.min(...rs)-70, hi=Math.max(...rs)+70; lo=Math.max(0,Math.floor(lo/50)*50); hi=Math.ceil(hi/50)*50;
    const W=1000,H=260, X=k=>n<2?50:k/(n-1)*100, Y=v=>(1-(v-lo)/(hi-lo))*100;
    let svg='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none"><defs><linearGradient id="gjg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+t.col+'" stop-opacity=".28"/><stop offset="1" stop-color="'+t.col+'" stop-opacity="0"/></linearGradient></defs>';
    let lab='';
    TIERS.forEach((tt,k)=>{
      const a=tt[0], b=TIERS[k+1]?TIERS[k+1][0]:1e9; const top=Math.min(b,hi), bot=Math.max(a,lo);
      if (top<=bot) return;
      svg+='<rect x="0" y="'+(Y(top)/100*H)+'" width="'+W+'" height="'+((Y(bot)-Y(top))/100*H)+'" fill="'+tt[2]+'" fill-opacity="'+(k%2?.09:.05)+'"/>';
      if (a>lo) svg+='<line x1="0" x2="'+W+'" y1="'+(Y(a)/100*H)+'" y2="'+(Y(a)/100*H)+'" stroke="'+tt[2]+'" stroke-opacity=".45" stroke-dasharray="6 6" vector-effect="non-scaling-stroke"/>';
      lab+='<div class="bl" style="top:'+((Y(top)+Y(bot))/2)+'%;color:'+tt[2]+'">'+tt[1]+(a>lo?' '+a:'')+'</div>';
    });
    const xy=pts.map((x,k)=>[X(k)/100*W, Y(x.r)/100*H]);
    svg+='<path d="M'+xy[0][0]+','+H+' L'+xy.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' L')+' L'+xy[xy.length-1][0]+','+H+' Z" fill="url(#gjg)"/>';
    svg+='<polyline points="'+xy.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')+'" fill="none" stroke="'+t.col+'" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
    let over='';
    if (n<=90) pts.forEach((x,k)=>{ if(k===n-1) return; over+='<i class="pt" title="'+(k+1)+'번째 판 · '+LVN[x.l]+' · 레이팅 '+x.r+'" style="left:'+X(k)+'%;top:'+Y(x.r)+'%;color:'+tierOf(x.r).col+'"></i>'; });
    let best=-1;
    pts.forEach((x,k)=>{ const ti=tierOf(x.r).i; if (k>0 && ti>best && ti>tierOf(pts[0].r).i){ over+='<div class="st" style="left:'+X(k)+'%;top:'+Y(x.r)+'%" title="'+TIERS[ti][1]+' 승급">'+emblem(ti,34)+'</div>'; } best=Math.max(best,ti); });
    const pk=rs.indexOf(Math.max(...rs));
    if (pk!==n-1) over+='<div class="pk" style="left:'+X(pk)+'%;top:'+Y(rs[pk])+'%">최고 '+rs[pk]+'</div>';
    over+='<i class="now" style="left:'+X(n-1)+'%;top:'+Y(RT.r)+'%;background:'+t.col+';color:'+t.col+'" title="지금 '+RT.r+'"></i>';
    return '<div class="journey">'+svg+lab+over+'</div><div class="jax"><span>첫 판 · '+rs[0]+'</span><span>'+n+'판</span><span>지금 · '+RT.r+'</span></div>';
  }
  function stair(H){
    const counts={}; H.forEach(x=>counts[x.l]=(counts[x.l]||0)+1);
    const lvls=[1,2,3,4,5].filter(l=>counts[l]);
    if (!lvls.length) return '<p class="muted">완성한 판이 쌓이면 그려져요.</p>';
    if (!GX.lv || !counts[GX.lv]) GX.lv=lvls.reduce((a,l)=>counts[l]>=(counts[a]||0)?l:a,lvls[0]);
    const g=H.filter(x=>x.l===GX.lv), n=g.length;
    let best=1e9; const bs=g.map(x=>{ if((x.h||0)===0 && (x.in==null||x.in===30) && x.t<best) best=x.t; return best<1e9?best:null; });
    const ts=g.map(x=>x.t), hi=Math.max(...ts)*1.1, lo=0;
    const W=600,Hh=170, X=k=>n<2?50:k/(n-1)*100, Y=v=>(1-(v-lo)/(hi-lo))*100;
    let svg='<svg viewBox="0 0 '+W+' '+Hh+'" preserveAspectRatio="none">';
    svg+='<line x1="0" x2="'+W+'" y1="'+(Y(PAR[GX.lv])/100*Hh)+'" y2="'+(Y(PAR[GX.lv])/100*Hh)+'" stroke="var(--seal)" stroke-opacity=".5" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/>';
    let d='', started=false;
    bs.forEach((b,k)=>{ if(b==null) return; const x=X(k)/100*W, y=Y(b)/100*Hh; if(!started){ d='M'+x+','+y; started=true; } else { d+=' H'+x+' V'+y; } });
    if (started) d+=' H'+W;
    svg+='<path d="'+d+'" fill="none" stroke="var(--ink)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>';
    let over='';
    g.forEach((x,k)=>{ over+='<i class="pt" title="'+fmt(x.t)+(x.h?' · 힌트 '+x.h:'')+'" style="left:'+X(k)+'%;top:'+Y(x.t)+'%;color:'+((x.h||0)?'var(--faint)':'var(--pencil)')+';width:7px;height:7px"></i>'; });
    const fi=bs.findIndex(b=>b!=null);
    if (fi>=0){ over+='<div class="tag2" style="left:'+Math.max(6,X(fi))+'%;top:'+Y(bs[fi])+'%;color:var(--soft)">'+fmt(bs[fi])+'</div>';
      const li=bs.indexOf(bs[n-1]); if (bs[n-1]!==bs[fi]) over+='<div class="tag2" style="left:'+Math.min(92,X(li))+'%;top:'+Y(bs[n-1])+'%">최단 '+fmt(bs[n-1])+'</div>'; }
    const ticks=[0,.5,1].map(f=>lo+(hi-lo)*f);
    const yl=ticks.map(v=>'<div class="yl" style="top:'+Y(v)+'%">'+fmt(Math.round(v))+'</div>').join("")+'<div class="yl" style="top:'+Y(PAR[GX.lv])+'%;color:var(--seal)">기준</div>';
    const firstB=bs.find(b=>b!=null), lastB=bs[n-1];
    return '<div class="seg2">'+lvls.map(l=>'<button data-gx="'+l+'" class="'+(l===GX.lv?"on":"")+'">'+LVN[l]+' '+counts[l]+'</button>').join("")+'</div>'+
      '<div class="stair">'+svg+yl+over+'</div>'+
      '<p class="cap" style="margin:6px 0 0">'+(firstB&&lastB&&lastB<firstB?'최단 기록 '+fmt(firstB)+' → <b style="color:var(--ink)">'+fmt(lastB)+'</b> · '+Math.round((1-lastB/firstB)*100)+'% 단축':'계단이 내려갈 때마다 최단 기록을 깬 거예요')+'</p>';
  }
  function heat(H,col){
    const day=ts=>{ const d=new Date(ts); return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate(); };
    const cnt={}; H.forEach(x=>{ const t=histTs(x); if(t) cnt[day(t)]=(cnt[day(t)]||0)+1; });
    const today=new Date(); today.setHours(0,0,0,0);
    const end=new Date(today); end.setDate(end.getDate()+(6-((end.getDay()+6)%7)));
    const weeks=17, start=new Date(end); start.setDate(start.getDate()-weeks*7+1);
    let cells='', active=0, run=0, bestRun=0;
    for (let d=new Date(start); d<=end; d.setDate(d.getDate()+1)){
      const c=cnt[day(d.getTime())]||0, fut=d>today;
      const bg = fut ? 'transparent' : c===0 ? 'var(--peer)' : 'color-mix(in srgb,'+col+' '+(c===1?40:c===2?65:c===3?85:100)+'%,var(--card))';
      cells+='<i class="'+(d.getTime()===today.getTime()?"today":"")+'" style="background:'+bg+'" title="'+(d.getMonth()+1)+'/'+d.getDate()+' · '+c+'판"></i>';
    }
    const days=Object.keys(cnt).map(k=>{ const [y,m,dd]=k.split("-").map(Number); return new Date(y,m-1,dd).getTime(); }).sort((a,b)=>a-b);
    days.forEach((t,k)=>{ run = k && t-days[k-1]<=864e5*1.5 ? run+1 : 1; bestRun=Math.max(bestRun,run); });
    active=days.length;
    return '<div class="heat">'+cells+'</div><div class="hlg">적게<i style="background:var(--peer)"></i><i style="background:color-mix(in srgb,'+col+' 40%,var(--card))"></i><i style="background:color-mix(in srgb,'+col+' 70%,var(--card))"></i><i style="background:'+col+'"></i>많이</div>'+
      '<p class="cap" style="margin:8px 0 0">퍼즐을 푼 날 <b style="color:var(--ink)">'+active+'일</b> · 가장 길게 이어서 푼 기간 <b style="color:var(--ink)">'+bestRun+'일</b></p>';
  }
  function growthBlock(){
    const RT=ensureRating(), H=(rec.hist||[]).slice().reverse();
    if (!RT.hist.length) return '<div class="card gx"><h3>나의 성장</h3><p class="muted">한 판을 끝까지 풀면 성장 기록이 시작돼요.</p></div>';
    const t=tierOf(RT.r), first=RT.hist[0].r, d=RT.r-first, wd=weekDelta(RT);
    const total=H.reduce((a,x)=>a+(x.t||0),0);
    const promos=[]; let mx=tierOf(first).i; RT.hist.forEach(x=>{ const i=tierOf(x.r).i; if(i>mx){ promos.push(TIERS[i][1]); mx=i; } });
    const cur=skillsOf(H.slice(-10)), prev = H.length>=12 ? skillsOf(H.slice(0,10)) : H.length>=4 ? skillsOf(H.slice(0,H.length>>1)) : null;
    const curLbl = H.length>=12 ? "최근 10판" : "최근", prevLbl = H.length>=12 ? "처음 10판" : "앞쪽 절반";
    const sg=v=>v==null?"–":(v>=0?"+":"")+v;
    let head='<div class="gx-head">'+emblem(t.i,84)+'<div><h2>나의 성장</h2><p>'+
      (d>0 ? '첫 판 레이팅 '+first+'에서 지금 '+RT.r+'까지 <b style="color:var(--ink)">'+d+'점</b> 올랐어요.' : '지금 레이팅은 '+RT.r+'이에요.')+
      (promos.length ? ' 그동안 '+promos.join(" → ")+'으로 승급했어요.' : '')+
      (prev&&cur ? ' 가장 많이 큰 능력은 <b style="color:var(--ink)">'+SKN[cur.map((v,k)=>v-prev[k]).reduce((bi,v,k,a)=>v>a[bi]?k:bi,0)]+'</b>이에요.' : '')+'</p></div></div>';
    let nums='<div class="gx-nums"><div><b style="color:'+t.col+'">'+RT.r+'</b><span>지금 · '+t.name+'</span></div>'+
      '<div><b class="'+(d>=0?"up":"down")+'">'+sg(d)+'</b><span>첫 판 대비</span></div>'+
      '<div><b>'+(wd==null?"–":'<span class="'+(wd>=0?"up":"down")+'">'+sg(wd)+'</span>')+'</b><span>최근 7일</span></div>'+
      '<div><b>'+RT.peak+'</b><span>최고 레이팅</span></div>'+
      '<div><b>'+(total>=3600?Math.floor(total/3600)+'시간 '+Math.floor(total%3600/60)+'분':Math.floor(total/60)+'분')+'</b><span>'+H.length+'판 동안 푼 시간</span></div></div>';
    let rad='<div><h3>실력 레이더 <small>'+(prev?curLbl+' vs '+prevLbl:'판이 더 쌓이면 비교돼요')+'</small></h3>'+radarSvg(cur,prev,t.col)+
      (prev?'<div class="lgd"><span><i style="background:'+t.col+'"></i>'+curLbl+'</span><span><i style="background:var(--faint)"></i>'+prevLbl+'</span></div>':'')+
      '<div class="rlist">'+SKN.map((nm,k)=>'<span>'+nm+'</span><b>'+cur[k]+'</b><b class="'+(prev?(cur[k]-prev[k]>=0?"up":"down"):"")+'">'+(prev?sg(cur[k]-prev[k]):"")+'</b>').join("")+'</div></div>';
    let st='<div><h3>최단 기록 계단 <small>도움 기능 없이 푼 판 기준</small></h3>'+stair(H)+'</div>';
    let ht='<div><h3>플레이 잔디 <small>최근 17주</small></h3>'+heat(H,t.col)+'</div>';
    return '<div class="card gx">'+head+nums+'<h3>레이팅 여정 <small>판마다의 레이팅 · 도장은 승급한 순간</small></h3>'+journey(RT)+'<div class="gx-grid">'+rad+st+ht+'</div></div>';
  }
  function homeGrowth(){
    const RT=ensureRating();
    if (!RT.hist.length) return '<div class="card"><h3>나의 성장</h3><p class="muted">한 판을 끝까지 풀면 성장 기록이 시작돼요.</p></div>';
    const t=tierOf(RT.r), pts=RT.hist.slice(-30), n=pts.length, rs=pts.map(x=>x.r), lo=Math.min(...rs)-20, hi=Math.max(...rs)+20;
    const xy=pts.map((x,k)=>[(n<2?.5:k/(n-1))*300, (1-(x.r-lo)/(hi-lo))*84]);
    const d=RT.r-RT.hist[0].r, H=(rec.hist||[]).slice().reverse();
    const cur=skillsOf(H.slice(-10));
    return '<div class="card"><h3>나의 성장 <small>최근 '+n+'판</small></h3><div class="hg"><div style="width:110px">'+radarSvg(cur,null,t.col).replace('class="radar"','class="radar" style="max-width:110px"').replace(/<text[^>]*>[^<]*<\/text>/g,'')+'</div>'+
      '<div><div class="mini"><svg viewBox="0 0 300 84" preserveAspectRatio="none"><polyline points="'+xy.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(" ")+'" fill="none" stroke="'+t.col+'" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg></div>'+
      '<p class="muted" style="margin-top:8px">첫 판 대비 <b class="'+(d>=0?"up":"down")+'">'+(d>=0?"+":"")+d+'</b> · 최고 '+RT.peak+'</p></div></div>'+
      '<div class="row"><button class="btn" data-h="growth">성장 기록 자세히 보기</button></div></div>';
  }

