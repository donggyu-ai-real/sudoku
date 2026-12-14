  /* ---- 그리기 도구 ---- */
  function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  function noise1(seed){const r=rng(seed),g=[];for(let i=0;i<512;i++)g.push(r()*2-1);return x=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);const a=g[i&511],b=g[(i+1)&511];return a+(b-a)*u}}
  function fbm(n,x,o){o=o||5;let s=0,a=1,f=1,m=0;for(let i=0;i<o;i++){s+=n(x*f)*a;m+=a;a*=.5;f*=2.03}return s/m}
  function chain(n){return{n,p:Array.from({length:n},()=>[0,0]),q:Array.from({length:n},()=>[0,0]),init:false}}
  function stepChain(c,ax,ay,seg,wind,grav,T){
    if(!c.init){for(let i=0;i<c.n;i++){c.p[i]=[ax-i*seg*.3,ay+i*seg*.9];c.q[i]=[...c.p[i]]}c.init=true}
    for(let i=1;i<c.n;i++){const p=c.p[i],q=c.q[i];const vx=(p[0]-q[0])*.93,vy=(p[1]-q[1])*.93;c.q[i]=[p[0],p[1]];const fl=Math.sin(T*5.3-i*.9+c.n)*.5+.5;p[0]+=vx-wind*(.25+.5*i/c.n)*(.55+fl*.6);p[1]+=vy+grav+Math.sin(T*6.1-i*1.1)*grav*.6*Math.min(1,Math.abs(wind)*3)}
    c.p[0]=[ax,ay];
    for(let k=0;k<6;k++)for(let i=1;i<c.n;i++){const a=c.p[i-1],b=c.p[i];const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,f=(d-seg)/d;
      if(i===1){b[0]-=dx*f;b[1]-=dy*f}else{a[0]+=dx*f*.5;a[1]+=dy*f*.5;b[0]-=dx*f*.5;b[1]-=dy*f*.5}}
    c.p[0]=[ax,ay];
  }
  function ribbon(g,c,w0,w1){
    const L=[],R=[];for(let i=0;i<c.n;i++){const a=c.p[Math.max(0,i-1)],b=c.p[Math.min(c.n-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;const w=w0+(w1-w0)*i/(c.n-1);L.push([c.p[i][0]-dy*w,c.p[i][1]+dx*w]);R.push([c.p[i][0]+dy*w,c.p[i][1]-dx*w])}
    g.beginPath();g.moveTo(L[0][0],L[0][1]);for(let i=1;i<L.length;i++){g.quadraticCurveTo(L[i-1][0],L[i-1][1],(L[i-1][0]+L[i][0])/2,(L[i-1][1]+L[i][1])/2)}
    g.lineTo(L[L.length-1][0],L[L.length-1][1]);
    for(let i=R.length-1;i>0;i--){g.quadraticCurveTo(R[i][0],R[i][1],(R[i-1][0]+R[i][0])/2,(R[i-1][1]+R[i][1])/2)}
    g.lineTo(R[0][0],R[0][1]);g.closePath();g.fill();
  }

  /* ---- 인물 ----
     발 가운데가 원점, 키 100, 오른쪽을 봄. look: hat, robe, sword|weapon, belt, build, oneArm, rank */
  function lookOfMe(){ const e=MR.eq; return {hat:ITEMS[e.hat].v, robe:ITEMS[e.robe].v, weapon:ITEMS[e.sword].v, belt:ITEMS[e.belt].v, rank:MR.rank}; }
  function Fig(look){
    this.look=look; this.ch={tail:chain(9),t1:chain(10),t2:chain(8),belt:chain(8),belt2:chain(7),v1:chain(6),v2:chain(6),cape:chain(8)};
  }
  Fig.prototype.draw=function(g,x,y,s,T,wind,o){
    o=o||{}; const k=this.look, ch=this.ch, flip=o.flip?-1:1, rank=k.rank||0;
    const big=k.build==="big"?1.18:1, old=k.build==="old";
    const calm = rank>=6 ? .35 : 1+Math.min(rank,4)*.06;
    const W=wind*calm, br=1+Math.sin(T*1.5)*(rank>=6?.003:.006);
    const lean=o.lean||0;
    const P=(px,py)=>[x+flip*px*s*big, y+py*s*br];
    const robe=k.robe||"short";
    const hem = robe==="short"?-28 : robe==="plain"?-5 : -9;
    // 사슬 갱신
    const wpx=-flip*W*s*.55;
    const tailLen = robe==="short"?.0:robe==="plain"?3.4:robe==="layer"?4.6:4.2;
    let a;
    if (tailLen){ a=P(-6,-58); stepChain(ch.tail,a[0],a[1],tailLen*s,wpx*.8,.5*s,T); }
    const hatTie = k.hat==="torn"||k.hat==="black"||k.hat==="bamboo"||k.hat==="veil";
    if (hatTie){ a=P(-3,-88); stepChain(ch.t1,a[0],a[1],(2.6+rank*.12)*s,wpx,.32*s,T); a=P(-1,-88); stepChain(ch.t2,a[0],a[1],2.8*s,wpx*.85,.36*s,T); }
    if (k.belt==="sash"||k.belt==="knot"){ a=P(-7,-50); stepChain(ch.belt,a[0],a[1],(k.belt==="sash"?3.6:3)*s,wpx*.8,.45*s,T); if (k.belt==="sash"){ a=P(-5,-50); stepChain(ch.belt2,a[0],a[1],3*s,wpx*.65,.5*s,T); } }
    if (k.belt==="jade"){ a=P(6,-49); stepChain(ch.belt,a[0],a[1],1.5*s,wpx*.3,.6*s,T); }
    if (k.hat==="veil"){ a=P(-19,-87); stepChain(ch.v1,a[0],a[1],4.6*s,wpx*.6,.55*s,T); a=P(19,-87); stepChain(ch.v2,a[0],a[1],4.6*s,wpx*.6,.55*s,T); }
    if (robe==="layer"||robe==="red"){ a=P(robe==="layer"?-13:-9,-78); stepChain(ch.cape,a[0],a[1],(robe==="layer"?5.4:5)*s,wpx*.9,.5*s,T); }
    const body=(col,ink)=>{
      g.fillStyle=col;
      if (robe==="red"||robe==="layer") ribbon(g,ch.cape,(robe==="layer"?7:6)*s,(robe==="layer"?2.4:1.4)*s);
      if (tailLen) ribbon(g,ch.tail,3.8*s,.8*s);
      if (hatTie){ ribbon(g,ch.t1,.8*s,.35*s); ribbon(g,ch.t2,.7*s,.3*s); }
      if (k.belt==="sash"||k.belt==="knot") ribbon(g,ch.belt,1.6*s,.8*s); if (k.belt==="sash") ribbon(g,ch.belt2,1.3*s,.6*s);
      if (k.belt==="jade") ribbon(g,ch.belt,.4*s,.4*s);
      if (k.hat==="veil"){ const ga=g.globalAlpha; g.globalAlpha=ga*.6; ribbon(g,ch.v1,2.6*s,2.2*s); ribbon(g,ch.v2,2.6*s,2.2*s); g.globalAlpha=ga; }
      g.save(); g.translate(x,y); g.scale(flip*s*big,s*br); if (lean) g.rotate(lean);
      if (old) { g.translate(0,0); g.rotate(.06); }
      g.beginPath();
      // 다리
      g.moveTo(-9,-40);g.bezierCurveTo(-12,-27,-13.5,-13,-12.5,-2);g.lineTo(-14.5,0);g.lineTo(-4,0);g.bezierCurveTo(-3.8,-11,-2.6,-21,-.6,-30);
      g.lineTo(1.6,-30);g.bezierCurveTo(4,-21,6.6,-11,8.4,-2);g.lineTo(8,0);g.lineTo(18.5,0);g.bezierCurveTo(15,-12,12,-27,9,-40);g.closePath();
      // 몸통과 옷 (왼쪽 어깨를 살짝 낮춰 비대칭)
      g.moveTo(-11,-77.5);g.bezierCurveTo(-14,-70,-13,-61,-10.5,-53);
      if (robe==="short"){ g.bezierCurveTo(-13,-46,-15,-38,-16,-30);g.lineTo(-13,-27);g.lineTo(-11,-30.5);g.lineTo(-8,-26.5);g.lineTo(-5,-30);g.lineTo(-2,-33);
        g.lineTo(3,-33);g.lineTo(6,-29);g.lineTo(9,-31);g.lineTo(12,-27);g.lineTo(15,-30);g.bezierCurveTo(13,-38,11,-46,9.5,-53); }
      else { const fl=robe==="plain"?-15:-19; g.bezierCurveTo(-14,-42,fl+1,-26,fl,hem+1);g.lineTo(-6,hem-2);g.lineTo(-2,-36);g.lineTo(3,-36);g.lineTo(8,hem-2);g.lineTo(-fl-2,hem);g.bezierCurveTo(14,-30,11,-44,9.5,-53); }
      g.bezierCurveTo(12,-61,12.5,-71,10.5,-79);g.bezierCurveTo(6,-82.5,-6,-82,-11,-77.5);g.closePath();
      // 목, 머리
      g.moveTo(-3,-80);g.lineTo(-2.5,-84);g.lineTo(3,-84);g.lineTo(3.5,-80);g.closePath();
      const hx=old?3:.5, hy=old?-85:-87;
      g.moveTo(hx+5,hy);g.arc(hx,hy,5,0,Math.PI*2);
      if (k.hat==="topknot"){ g.moveTo(hx+2.6,hy-6);g.arc(hx,hy-6.4,2.6,0,Math.PI*2); }
      // 왼팔 (소매)
      const wide=rank>=1||robe!=="short";
      g.moveTo(-10.5,-77);g.bezierCurveTo(-15.5,-70,-17.5,-60,-16.5,-50);
      if (wide){ g.lineTo(-19,-45);g.lineTo(-11,-46.5);g.bezierCurveTo(-11.5,-56,-10,-66,-8,-72); }
      else { g.lineTo(-12.5,-49);g.bezierCurveTo(-12,-58,-10,-66,-8,-72); }
      g.closePath();
      g.moveTo(-12.4,-45.5);g.arc(-15,-44.6,2.4,0,Math.PI*2);
      // 오른팔
      if (!k.oneArm){
        g.moveTo(9,-78);g.bezierCurveTo(15,-70,19,-61,21,-52);
        if (wide){ g.lineTo(23.5,-48);g.lineTo(16.5,-47.5);g.bezierCurveTo(15,-57,12,-66,7,-72); } else { g.lineTo(17.5,-50);g.bezierCurveTo(15,-58,12,-66,7,-72); }
        g.closePath(); g.moveTo(22,-48);g.arc(19.6,-48,2.6,0,Math.PI*2);
      }
      // 겹옷: 어깨 덮개
      if (robe==="layer"){ g.moveTo(-16,-78);g.quadraticCurveTo(-4,-85,9,-80);g.lineTo(11,-70);g.quadraticCurveTo(-2,-60,-19,-46);g.lineTo(-21,-60);g.closePath(); }
      // 모자
      g.save(); g.translate(hx,hy-1); g.rotate(-.05);
      if (k.hat==="torn"||k.hat==="bamboo"||k.hat==="veil"){
        g.moveTo(-25,.4);g.bezierCurveTo(-17,-2.5,-8,-7,-2.2,-13.4);g.quadraticCurveTo(0,-15,2.2,-13.4);g.bezierCurveTo(8,-7,17,-2.8,25,-.4);
        g.quadraticCurveTo(25.8,.8,24.6,1.4);g.quadraticCurveTo(12,3.6,0,3.8);g.quadraticCurveTo(-12,3.6,-24.6,2.2);g.quadraticCurveTo(-25.8,1.4,-25,.4);g.closePath();
        if (k.hat==="torn"){ g.moveTo(-25,0);g.lineTo(-27,1.4);g.lineTo(-23.5,1);g.closePath(); g.moveTo(21,.8);g.lineTo(23.5,2.6);g.lineTo(19,1.6);g.closePath(); }
      } else if (k.hat==="black"){
        g.moveTo(-35,1.6);g.bezierCurveTo(-24,-.8,-10,-4.5,-3,-10.4);g.quadraticCurveTo(0,-11.8,3,-10.4);g.bezierCurveTo(10,-4.5,24,-1,35,1.2);
        g.quadraticCurveTo(36,2.8,34,3.4);g.quadraticCurveTo(17,5.4,0,5.6);g.quadraticCurveTo(-17,5.4,-34,3.8);g.quadraticCurveTo(-36,3,-35,1.6);g.closePath();
      } else if (k.hat==="heuk"){
        g.moveTo(-24,1);g.quadraticCurveTo(0,-1.6,24,1);g.quadraticCurveTo(0,3.6,-24,1);g.closePath();
        g.moveTo(-6,0);g.lineTo(-5,-10);g.quadraticCurveTo(0,-11.5,5,-10);g.lineTo(6,0);g.closePath();
      } else if (k.hat==="crown"){
        g.moveTo(-4,-4);g.lineTo(-3.4,-10);g.lineTo(3.4,-10);g.lineTo(4,-4);g.closePath();
        g.moveTo(-6,-10.5);g.lineTo(6,-10.5);g.lineTo(6,-9);g.lineTo(-6,-9);g.closePath();
      }
      g.restore();
      // 무기
      const wp=k.weapon||"iron";
      if (wp==="staff"){ g.moveTo(-18,-100);g.lineTo(-16.6,-100);g.lineTo(-13.6,2);g.lineTo(-15,2);g.closePath(); }
      if (wp==="spear"){ g.moveTo(22,-118);g.lineTo(23.4,-118);g.lineTo(21,0);g.lineTo(19.6,0);g.closePath(); g.moveTo(22.7,-128);g.lineTo(24.6,-117);g.lineTo(21,-117);g.closePath(); }
      if (wp==="twin"){ g.moveTo(-12,-83);g.lineTo(-10.5,-84);g.lineTo(9,-40);g.lineTo(7.6,-39.3);g.closePath(); }
      if (wp!=="none"&&wp!=="staff"&&wp!=="spear"){ g.moveTo(15.5,-44.6);g.lineTo(23,-48.4);g.lineTo(23.5,-47);g.lineTo(16,-43.4);g.closePath(); }
      if (k.oneArm){ g.moveTo(9,-78);g.quadraticCurveTo(14,-70,13,-60);g.lineTo(9.6,-60);g.quadraticCurveTo(10,-70,7,-72);g.closePath(); }
      g.fill();
      g.restore();
    };
    const blade=(ink)=>{
      const wp=k.weapon||"iron"; if (wp==="none"||wp==="staff"||wp==="spear") return;
      g.save(); g.translate(x,y); g.scale(flip*s*big,s*br);
      const len = wp==="long"?66 : wp==="short"?26 : wp==="blade"?44 : 52, ex=19+len*.5, ey=-47+len*.86;
      const dark=wp==="dark";
      g.fillStyle=dark?"#3a3a3d":"#7c7b7a";
      g.beginPath(); g.moveTo(19,-47); g.lineTo(ex,ey); g.lineTo(ex-(wp==="blade"?2.4:1),ey+.6); g.lineTo(18.2,-46.4); g.closePath(); g.fill();
      if (!o.flat){
        const sg=g.createLinearGradient(19,-47,ex,ey); sg.addColorStop(0,dark?"#6a6865":"#d9d4c9"); sg.addColorStop(.25+.15*Math.sin(T*.7),dark?"#8d8a85":"#f2ede2"); sg.addColorStop(.6,dark?"#3d3c3b":"#6f6e6c"); sg.addColorStop(1,"#2b2a29");
        g.globalAlpha=.85; g.fillStyle=sg; g.beginPath(); g.moveTo(19.4,-47.2); g.lineTo(ex,ey); g.lineTo(ex-.4,ey-.2); g.lineTo(19,-46.8); g.fill(); g.globalAlpha=1;
      }
      g.fillStyle="#7a3027"; g.beginPath(); g.moveTo(17.5,-52.5); g.lineTo(21,-46); g.lineTo(23,-47); g.lineTo(19.5,-53.5); g.closePath(); g.fill();
      if (wp==="twin"){ g.fillStyle="#7a3027"; g.beginPath(); g.moveTo(-13,-86); g.lineTo(-11,-82); g.lineTo(-9.6,-82.6); g.lineTo(-11.6,-86.6); g.closePath(); g.fill(); }
      if (k.weapon==="plain"||k.weapon==="long") { /* 장식 없음 */ }
      g.restore();
      if (!o.flat && !dark){ const tip=P(ex,ey), gl=.2+.25*Math.max(0,Math.sin(T*.7)); const tg=g.createRadialGradient(tip[0],tip[1],0,tip[0],tip[1],12); tg.addColorStop(0,"rgba(240,232,215,"+gl+")"); tg.addColorStop(1,"rgba(240,232,215,0)"); g.fillStyle=tg; g.fillRect(tip[0]-12,tip[1]-12,24,24); }
    };
    const rimC = o.rim || (rank>=5 ? "#b8a98e" : "#8a857b");
    g.save(); g.translate(1.2*flip,-.9); body(rimC); g.restore();
    g.save(); g.translate(.55*flip,-.4); body("#4a4845"); g.restore();
    body(o.ink||"#07080a");
    // 장식 색
    if (robe==="red"){ g.fillStyle="rgba(138,52,42,.9)"; ribbon(g,ch.cape,3.6*s,.8*s);
      g.save(); g.translate(x,y); g.scale(flip*s*big,s*br); g.fillStyle="rgba(138,52,42,.85)"; g.beginPath(); g.moveTo(-6,hem-2); g.lineTo(-2,-36); g.lineTo(3,-36); g.lineTo(8,hem-2); g.lineTo(6,hem-2); g.lineTo(2.2,-33); g.lineTo(-.6,-33); g.lineTo(-4,hem-2); g.closePath(); g.fill(); g.restore(); }
    if (k.belt==="sash"){ g.fillStyle="#7d2e26"; ribbon(g,ch.belt,1.3*s,.6*s); ribbon(g,ch.belt2,1.1*s,.5*s);
      g.save(); g.translate(x,y); g.scale(flip*s*big,s*br); g.fillRect(-10.5,-52.5,20.5,2.6); g.restore(); }
    if (k.belt==="knot"){ g.fillStyle="#b3ada2"; ribbon(g,ch.belt,1.1*s,.7*s); const e=ch.belt.p[ch.belt.n-1]; g.beginPath(); g.arc(e[0],e[1],1.3*s,0,7); g.fill(); }
    if (k.belt==="jade"){ const e=ch.belt.p[ch.belt.n-1]; g.fillStyle="#86978a"; g.beginPath(); g.ellipse(e[0],e[1]+s,2.4*s,3*s,0,0,7); g.fill(); g.fillStyle="#3c4a40"; g.beginPath(); g.arc(e[0],e[1]+s,.8*s,0,7); g.fill(); }
    if (k.hat==="veil"){ g.save(); g.translate(x,y); g.scale(flip*s*big,s*br); g.fillStyle="rgba(150,146,138,.16)"; g.beginPath(); g.moveTo(-19,-86); g.lineTo(19,-86); g.lineTo(18,-66); g.quadraticCurveTo(0,-63,-18,-66); g.closePath(); g.fill(); g.restore(); }
    if (k.hat==="bamboo"){ g.save(); g.translate(x,y); g.scale(flip*s*big,s*br); g.strokeStyle="rgba(150,145,135,.28)"; g.lineWidth=.35;
      for (let i=-4;i<=4;i++){ g.beginPath(); g.moveTo(.5+i*.4,-101); g.lineTo(.5+i*5.4,-87); g.stroke(); } g.restore(); }
    blade();
  };

  /* ---- 장면 ---- */
  function mrScene(cv,mode){
    const ctx=cv.getContext("2d"), RM=matchMedia("(prefers-reduced-motion:reduce)").matches;
    let INN=null,W=0,H=0,DPR=1,base=null,ground=null,gPts=[],grass=[],leaves=[],motes=[],flakes=[],embers=[],stalks=[],flags=[],run=false,raf=0,t0=performance.now(),ox=0,oy=0,tx=0,ty=0;
    let region=1, me=new Fig(lookOfMe()), foe=null, rank=0;
    function mkCanvas(){ const c=document.createElement("canvas"); c.width=W*DPR; c.height=H*DPR; const g=c.getContext("2d"); g.scale(DPR,DPR); return [c,g]; }
    function ridge(g,seed,baseY,amp,freq,top,bot,fog,sharp,w){
      const n=noise1(seed),pts=[];for(let x=0;x<=w;x+=2){let v=fbm(n,x*freq);if(sharp)v=1-Math.abs(v)*2;pts.push([x,baseY-v*amp])}
      g.beginPath();g.moveTo(0,H);pts.forEach(p=>g.lineTo(p[0],p[1]));g.lineTo(w,H);g.closePath();
      const minY=Math.min(...pts.map(p=>p[1]));const gr=g.createLinearGradient(0,minY,0,baseY+amp*1.4);gr.addColorStop(0,top);gr.addColorStop(.55,bot);gr.addColorStop(1,fog);g.fillStyle=gr;g.fill();
      g.globalAlpha=.16;g.strokeStyle="#8d8a84";g.lineWidth=.6;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.globalAlpha=1;
      return pts;
    }
    function moon(g,mx,my,mr,dim){
      const hg=g.createRadialGradient(mx,my,mr*.8,mx,my,mr*5.5);hg.addColorStop(0,"rgba(189,182,166,"+(.15*dim)+")");hg.addColorStop(.3,"rgba(189,182,166,"+(.05*dim)+")");hg.addColorStop(1,"rgba(189,182,166,0)");g.fillStyle=hg;g.fillRect(0,0,W,H);
      const mg=g.createRadialGradient(mx-mr*.35,my-mr*.35,mr*.1,mx,my,mr);mg.addColorStop(0,"#b9b2a3");mg.addColorStop(1,"#857f73");g.globalAlpha=dim;g.fillStyle=mg;g.beginPath();g.arc(mx,my,mr,0,7);g.fill();
      g.save();g.beginPath();g.arc(mx,my,mr,0,7);g.clip();
      const n=noise1(3);
      for(let i=0;i<16;i++){const a=i*2.39,d=mr*(.15+.7*((i*37)%10)/10),rr=mr*(.06+.12*Math.abs(n(i*1.7)));g.fillStyle="rgba(80,76,68,"+(.025+.03*Math.abs(n(i)))+")";g.beginPath();g.ellipse(mx+Math.cos(a)*d,my+Math.sin(a)*d,rr,rr*.8,a,0,7);g.fill()}
      const sh=g.createLinearGradient(mx-mr,my-mr,mx+mr,my+mr);sh.addColorStop(.55,"rgba(20,21,25,0)");sh.addColorStop(1,"rgba(20,21,25,.35)");g.fillStyle=sh;g.fillRect(mx-mr,my-mr,mr*2,mr*2);
      g.restore();g.globalAlpha=1;
    }
    function stars(g,n,h){ const r=rng(7);g.fillStyle="#d8d4ca";for(let i=0;i<n;i++){const s=r()*1.1+.2;g.globalAlpha=r()*.3+.04;g.fillRect(r()*W,r()*H*h,s,s)}g.globalAlpha=1; }
    function sky(g,c0,c1,c2){ const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,c0);gr.addColorStop(.6,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.fillRect(0,0,W,H); }
    function build(){
      const [c,g]=mkCanvas(); base=c; const w=W; const r=rng(13);
      gPts=[]; stalks=[]; flags=[];
      if (mode==="hero"){
        const gr=g.createRadialGradient(W*.5,H*.75,10,W*.5,H*.6,Math.max(W,H)*.8);gr.addColorStop(0,"#272226");gr.addColorStop(.45,"#17181d");gr.addColorStop(1,"#0e0f12");g.fillStyle=gr;g.fillRect(0,0,W,H);
        stars(g,40,.6); ground=null; return;
      }
      const bg=MR_REG[region].bg;
      if (bg==="cliff"){
        sky(g,"#0d0f14","#1e2128","#141519"); stars(g,90,.36); moon(g,W*.62,H*.24,Math.min(W,H)*.13,1);
        ridge(g,5,H*.42,H*.08,.006,"#2a2d34","#25282f","#2a2c32",true,w);
        ridge(g,9,H*.49,H*.07,.008,"#21242a","#1d1f25","#23252b",true,w);
        ridge(g,13,H*.55,H*.05,.011,"#191b20","#16171c","#1c1e23",false,w);
      } else if (bg==="river"){
        sky(g,"#0e1015","#1c1f26","#15171b"); stars(g,70,.35); moon(g,W*.24,H*.2,Math.min(W,H)*.1,.9);
        ridge(g,21,H*.42,H*.06,.005,"#24272e","#21242a","#24262c",true,w);
        // 먼 객잔
        g.fillStyle="#141519"; const ix=W*.68, iy=H*.47, k=Math.min(W/390,1.4)*1.7;
        g.fillRect(ix-46*k,iy-24*k,92*k,24*k); g.beginPath(); g.moveTo(ix-60*k,iy-22*k); g.quadraticCurveTo(ix,iy-36*k,ix+60*k,iy-22*k); g.lineTo(ix+52*k,iy-18*k); g.lineTo(ix-52*k,iy-18*k); g.closePath(); g.fill();
        g.fillRect(ix-32*k,iy-46*k,64*k,22*k); g.beginPath(); g.moveTo(ix-44*k,iy-44*k); g.quadraticCurveTo(ix,iy-58*k,ix+44*k,iy-44*k); g.lineTo(ix+36*k,iy-40*k); g.lineTo(ix-36*k,iy-40*k); g.closePath(); g.fill();
        g.fillRect(ix-58*k,iy-2*k,4*k,10*k); g.fillRect(ix+54*k,iy-2*k,4*k,10*k);
        g.fillStyle="rgba(170,130,78,.35)"; [[-30,-14],[-12,-14],[12,-14],[30,-14],[-14,-36],[14,-36]].forEach(([dx,dy])=>g.fillRect(ix+dx*k-3*k,iy+dy*k,6*k,5*k));
        INN={x:ix,y:iy,k};
        // 강
        const rv=g.createLinearGradient(0,H*.47,0,H*.62); rv.addColorStop(0,"#1b1e24"); rv.addColorStop(1,"#121418"); g.fillStyle=rv; g.fillRect(0,H*.47,W,H*.16);
      } else if (bg==="bamboo"){
        sky(g,"#0c0e10","#171a1c","#111314");
        const mist=g.createLinearGradient(0,H*.3,0,H*.8); mist.addColorStop(0,"rgba(60,66,64,0)"); mist.addColorStop(.6,"rgba(60,66,64,.18)"); mist.addColorStop(1,"rgba(60,66,64,0)"); g.fillStyle=mist; g.fillRect(0,0,W,H);
        for (let L=0;L<3;L++){ const n=[14,9,5][L]; for (let i=0;i<n;i++){ const fr=L===2&&i<2; stalks.push({x:fr?(i?W*.92:W*.04):r()*W,w:[2+r()*2.5,4+r()*4,8+r()*7][L],L,ph:r()*6,c:["#1d2221","#141817","#0b0d0e"][L],tilt:L===2?(r()-.5)*.35:(r()-.5)*.08}); } }
      } else if (bg==="snow"){
        sky(g,"#14161b","#22252b","#1a1c20"); stars(g,40,.3); moon(g,W*.72,H*.16,Math.min(W,H)*.08,.7);
        ridge(g,31,H*.4,H*.14,.005,"#3a3d44","#2e3137","#2a2c31",true,w);
        ridge(g,37,H*.48,H*.09,.007,"#2c2f35","#25282d","#25272b",true,w);
        ridge(g,41,H*.55,H*.06,.01,"#22242a","#1d1f23","#1e2024",false,w);
      } else if (bg==="gate"){
        sky(g,"#0d0e12","#1b1c22","#131418"); stars(g,60,.35); moon(g,W*.5,H*.2,Math.min(W,H)*.11,.85);
        // 큰 문
        g.fillStyle="#121317"; const gx=W*.5, gy=H*.56;
        g.fillRect(gx-W*.42,gy-H*.04,W*.84,H*.04);
        g.fillRect(gx-W*.3,gy-H*.2,W*.05,H*.2); g.fillRect(gx+W*.25,gy-H*.2,W*.05,H*.2);
        g.fillRect(gx-W*.36,gy-H*.235,W*.72,H*.03);
        g.beginPath(); g.moveTo(gx-W*.46,gy-H*.235); g.quadraticCurveTo(gx,gy-H*.29,gx+W*.46,gy-H*.235); g.lineTo(gx+W*.4,gy-H*.215); g.lineTo(gx-W*.4,gy-H*.215); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(gx-W*.3,gy-H*.29); g.quadraticCurveTo(gx,gy-H*.33,gx+W*.3,gy-H*.29); g.lineTo(gx+W*.26,gy-H*.275); g.lineTo(gx-W*.26,gy-H*.275); g.closePath(); g.fill();
        g.fillRect(gx-W*.2,gy-H*.29,W*.4,H*.02);
        flags.push({x:gx-W*.4,y:gy-H*.33,c:chain(7)},{x:gx+W*.4,y:gy-H*.33,c:chain(7)});
      }
      // 땅
      const n=noise1(41); const gy0 = H*({cliff:.6,river:.62,bamboo:.62,snow:.58,gate:.62}[bg]||.6);
      for(let x=-10;x<=W+10;x+=4){ gPts.push([x, gy0 + (bg==="gate"||bg==="river"?0:fbm(n,x*.02,3)*8) ]); }
      const [gc,gg]=mkCanvas(); ground=gc;
      gg.beginPath(); gg.moveTo(-10,H+10); gPts.forEach(p=>gg.lineTo(p[0],p[1])); gg.lineTo(W+10,H+10); gg.closePath();
      const gr2=gg.createLinearGradient(0,gy0,0,H); gr2.addColorStop(0, bg==="snow"?"#2a2c31":"#0d0e11"); gr2.addColorStop(1,"#08090b"); gg.fillStyle=gr2; gg.fill();
      gg.strokeStyle = bg==="snow"?"#6c6b68":"#4f4d49"; gg.globalAlpha=.5; gg.lineWidth=1; gg.beginPath(); gPts.forEach((p,i)=>i?gg.lineTo(p[0],p[1]):gg.moveTo(p[0],p[1])); gg.stroke(); gg.globalAlpha=1;
      if (bg==="river"){ // 나루 판자
        gg.fillStyle="#0b0c0f"; for(let i=0;i<5;i++) gg.fillRect(W*.06+i*W*.12,gy0,3,H*.1);
        gg.strokeStyle="#ffffff0d"; for(let i=0;i<12;i++){ gg.beginPath(); gg.moveTo(0,gy0+6+i*7); gg.lineTo(W,gy0+6+i*7); gg.stroke(); }
      }
      if (bg==="gate"){ gg.strokeStyle="#ffffff0b"; for(let i=-8;i<=8;i++){ gg.beginPath(); gg.moveTo(W*.5+i*14,gy0); gg.lineTo(W*.5+i*70,H); gg.stroke(); } for(let i=1;i<7;i++){ const yy=gy0+(H-gy0)*Math.pow(i/7,1.6); gg.beginPath(); gg.moveTo(0,yy); gg.lineTo(W,yy); gg.stroke(); } }
      if (bg==="cliff"||bg==="bamboo"){ grass=[]; const r2=rng(11); for(let i=0;i<60;i++) grass.push({x:r2()*W,h:5+r2()*13,ph:r2()*6,lean:r2()*.4-.2}); } else grass=[];
    }
    function drawStalk(st){ const t=(performance.now()-t0)/1000, wind=.55+.3*Math.sin(t*.45); const sw=Math.sin(t*.8+st.ph)*(2+st.L)*wind; const px=st.x+ox*-(st.L+1)*6, top=px+st.tilt*H+sw;
      ctx.strokeStyle=st.c; ctx.lineWidth=st.w; ctx.lineCap="butt"; ctx.beginPath(); ctx.moveTo(px,H+5); ctx.quadraticCurveTo((px+top)/2+sw*.2,H*.5,top,-10); ctx.stroke();
      ctx.strokeStyle="rgba(0,0,0,.4)"; ctx.lineWidth=Math.max(1,st.w*.25); for(let y=H*.08+st.ph*18;y<H;y+=48+st.L*22+st.w*2){ const f=1-y/H, cx=px+(top-px)*f; ctx.beginPath(); ctx.moveTo(cx-st.w*.6,y); ctx.lineTo(cx+st.w*.6,y); ctx.stroke(); }
      if (st.L===2){ ctx.fillStyle=st.c; for (let k=0;k<4;k++){ const y=H*(.08+k*.07), cx=px+(top-px)*(1-y/H); ctx.save(); ctx.translate(cx,y); ctx.rotate(-.6+k*.35+Math.sin(t+k)*.05); ctx.beginPath(); ctx.ellipse(st.w*2,0,st.w*2.2,st.w*.35,0,0,7); ctx.fill(); ctx.restore(); } } }
    const groundY=x=>{ for(let i=1;i<gPts.length;i++) if(gPts[i][0]>=x){ const a=gPts[i-1],b=gPts[i],f=(x-a[0])/(b[0]-a[0]); return a[1]+(b[1]-a[1])*f; } return H*.6; };
    function resize(){
      const r=cv.getBoundingClientRect(); if (!r.width||!r.height) return false;
      if (Math.abs(r.width-W)<1 && Math.abs(r.height-H)<1 && base) return true;
      W=r.width;H=r.height;DPR=Math.min(2,devicePixelRatio||1);cv.width=W*DPR;cv.height=H*DPR;
      build();
      const r3=rng(21);leaves=[];motes=[];flakes=[];embers=[];
      const bg=mode==="hero"?"":MR_REG[region].bg;
      const nl = bg==="snow"||bg==="gate" ? 0 : (mode==="hub"?18:10)+rank*2;
      for(let i=0;i<nl;i++)leaves.push({x:r3()*W,y:r3()*H,s:3+r3()*3.5,rot:r3()*6,vr:(r3()-.5)*.06,fl:r3()*6,vy:.25+r3()*.35,z:.6+r3()*.7,bam:bg==="bamboo"});
      for(let i=0;i<36;i++)motes.push({x:r3()*W,y:r3()*H,s:r3()*1.2+.3,a:r3()*.3,ph:r3()*6,z:r3()});
      if (bg==="snow") for(let i=0;i<120;i++)flakes.push({x:r3()*W,y:r3()*H,s:r3()*1.6+.4,v:.4+r3()*1,z:r3()});
      for(let i=0;i<24;i++)embers.push({x:W*.5+(r3()-.5)*W*.5,y:H*(.5+r3()*.4),v:.3+r3()*.6,ph:r3()*6,s:r3()*1.4+.5});
      return true;
    }
    function frame(now){
      if (!resize()){ if(run) raf=requestAnimationFrame(frame); return; }
      const t=(now-t0)/1000; ox+=(tx-ox)*.05; oy+=(ty-oy)*.05;
      const bg=mode==="hero"?"":MR_REG[region].bg;
      let wind=.55+.3*Math.sin(t*.45)+.15*Math.sin(t*1.9+1)+.1*Math.sin(t*3.7);
      if (rank===4) wind*=1.35;
      ctx.setTransform(DPR,0,0,DPR,0,0);
      ctx.drawImage(base,ox*-5,oy*-3,W,H);
      // 지역별 움직임
      if (bg==="cliff"||bg==="river"){
        for(let i=0;i<3;i++){const y=H*(.14+i*.07),x=((t*(5+i*3)+i*W*.6)%(W*1.8))-W*.4;const gr=ctx.createRadialGradient(x,0,0,x,0,W*.45);gr.addColorStop(0,"rgba(90,92,101,.12)");gr.addColorStop(1,"rgba(90,92,101,0)");ctx.save();ctx.translate(0,y);ctx.scale(1,.16);ctx.fillStyle=gr;ctx.fillRect(x-W*.5,-W*.5,W,W);ctx.restore()}
      }
      if (bg==="river"){
        ctx.strokeStyle="rgba(150,146,136,.16)";ctx.lineWidth=1;
        for(let i=0;i<22;i++){ const y=H*(.49+((i*37)%17)/17*.1), x=((i*97+t*(8+i%5*3))%(W+80))-40, l=14+(i%4)*10; ctx.globalAlpha=.25+.25*Math.sin(t*1.3+i); ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+l,y); ctx.stroke(); }
        ctx.globalAlpha=1;
        const I=INN||{x:W*.68,y:H*.47,k:1.7};
        [[-50,-16],[50,-16],[-36,-38],[36,-38]].forEach(([dx,dy],i)=>{ const x=I.x+dx*I.k+ox*-3,y=I.y+dy*I.k,a=.4+.15*Math.sin(t*2.3+i*2); const lg=ctx.createRadialGradient(x,y,0,x,y,30); lg.addColorStop(0,"rgba(176,136,80,"+a+")"); lg.addColorStop(1,"rgba(176,136,80,0)"); ctx.fillStyle=lg; ctx.fillRect(x-30,y-30,60,60); ctx.fillStyle="rgba(196,154,92,"+(a+.3)+")"; ctx.fillRect(x-2,y-3,4,6);
          // 물에 비친 불빛
          if (dy>-20) for (let r=0;r<7;r++){ const ry=H*.5+r*5+Math.sin(t*2+r+i)*1.2; const w2=(6-r*.5)+Math.sin(t*3+r*1.7+i)*2; ctx.fillStyle="rgba(176,136,80,"+(.22-r*.025)+")"; ctx.fillRect(x-w2/2+Math.sin(t*1.7+r)*2,ry,w2,1.6); } });
      }
      if (bg==="bamboo"){
        stalks.filter(st=>st.L<2).forEach(drawStalk);
      }
      if (bg==="gate"){
        flags.forEach(fl=>{ const px=fl.x+ox*-6; ctx.strokeStyle="#0e0f12"; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(px,fl.y); ctx.lineTo(px,H*.56); ctx.stroke();
          stepChain(fl.c,px,fl.y+2,7,wind*3.4,.08,t); ctx.fillStyle="#3c1d19"; ribbon(ctx,fl.c,6,4); });
      }
      // 땅
      if (ground) ctx.drawImage(ground,ox*-12,oy*-5,W,H);
      // 안개 (절정 이상)
      if (rank>=3 && mode!=="hero"){ const fy=H*.58; const fg=ctx.createLinearGradient(0,fy-40,0,fy+30); fg.addColorStop(0,"rgba(60,63,70,0)"); fg.addColorStop(.5,"rgba(60,63,70,.18)"); fg.addColorStop(1,"rgba(60,63,70,0)"); ctx.fillStyle=fg; ctx.fillRect(0,fy-40,W,70); }
      ctx.strokeStyle="#0b0c0e";ctx.lineWidth=1.1;ctx.lineCap="round";
      grass.forEach(gr=>{const by=groundY(gr.x)+oy*-5;const sw=Math.sin(t*1.8+gr.ph+gr.x*.02)*.25*wind+gr.lean-wind*.35;ctx.beginPath();ctx.moveTo(gr.x+ox*-12,by+1);ctx.quadraticCurveTo(gr.x+ox*-12+sw*gr.h*.4,by-gr.h*.6,gr.x+ox*-12+sw*gr.h,by-gr.h);ctx.stroke()});
      // 인물
      if (mode==="hero"){
        const fx=W*.5, fy=H*.86, s=Math.min(H*.0062,W*.0074);
        const ag=.16+rank*.04+.04*Math.sin(t*1.3);
        const eg=ctx.createRadialGradient(fx,0,0,fx,0,W*.42);eg.addColorStop(0,"rgba(143,67,57,"+ag+")");eg.addColorStop(1,"rgba(143,67,57,0)");
        ctx.save();ctx.translate(0,fy);ctx.scale(1,.22);ctx.fillStyle=eg;ctx.fillRect(fx-W*.5,-W*.5,W,W);ctx.restore();
        ctx.strokeStyle="rgba(143,67,57,.35)";ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(fx,fy,W*.3,W*.05,0,0,7);ctx.stroke();
        if (rank>=5){ const mg=ctx.createRadialGradient(fx,fy-s*60,0,fx,fy-s*60,s*80); mg.addColorStop(0,"rgba(189,182,166,.10)"); mg.addColorStop(1,"rgba(189,182,166,0)"); ctx.fillStyle=mg; ctx.fillRect(0,0,W,H); }
        me.draw(ctx,fx,fy,s,t,rank>=6?wind*.3:wind);
      } else {
        const C={cliff:[.34,.72],river:[.3,.74],bamboo:[.4,.68],snow:[.3,.76],gate:[.36,.66]}[bg]||[.34,.72];
        const mx=W*C[0], s=Math.min(H*.0019,W*.0042), my=groundY(mx)+1+oy*-5;
        const shadow=(x,y,w)=>{ const sg=ctx.createRadialGradient(x,y,0,x,y,w); sg.addColorStop(0,"rgba(0,0,0,.45)"); sg.addColorStop(1,"rgba(0,0,0,0)"); ctx.save(); ctx.translate(0,y); ctx.scale(1,.2); ctx.fillStyle=sg; ctx.fillRect(x-w,-w,w*2,w*2); ctx.restore(); };
        if (foe){ const fx=W*C[1], fy=groundY(fx)-H*.015+oy*-4, fs=s*.74;
          shadow(fx+ox*-8,fy,fs*26);
          ctx.globalAlpha=.92; foe.draw(ctx,fx+ox*-8,fy,fs,t,wind,{flip:1,rim:"#76726b",ink:"#111215",flat:1}); ctx.globalAlpha=1; }
        shadow(mx+ox*-12,my,s*30);
        if (rank>=5){ const mg=ctx.createRadialGradient(mx,my-s*60,0,mx,my-s*60,s*90); mg.addColorStop(0,"rgba(189,182,166,.08)"); mg.addColorStop(1,"rgba(189,182,166,0)"); ctx.fillStyle=mg; ctx.fillRect(0,0,W,H); }
        me.draw(ctx,mx+ox*-12,my,s,t,rank>=6?wind*.3:wind);
      }
      if (bg==="bamboo") stalks.filter(st=>st.L===2).forEach(drawStalk);
      if (bg==="river"||bg==="gate") embers.forEach((e,k)=>{ if (k>14) return; const fl=bg==="river"; e.y-=fl?Math.sin(t*.7+e.ph)*.25:e.v*.6; e.x+=fl?Math.cos(t*.5+e.ph)*.3:-wind*.3; if(e.y<H*.2||e.x<-5){e.y=H*(.5+Math.random()*.3);e.x=Math.random()*W}
        const a=fl?(.25+.25*Math.sin(t*2+e.ph)):.35; ctx.fillStyle=fl?"rgba(214,180,110,"+a+")":"rgba(190,100,80,"+a+")"; ctx.beginPath(); ctx.arc(e.x,e.y,fl?1.3:e.s*.8,0,7); ctx.fill(); });
      if (mode==="hero" && rank>=1) embers.forEach(e=>{e.y-=e.v;e.x+=Math.sin(t*1.5+e.ph)*.3-wind*.15;if(e.y<H*.25){e.y=H*.86-Math.random()*20;e.x=W*.5+(Math.random()-.5)*W*.5}
        const a=Math.max(0,Math.min(1,(e.y-H*.25)/(H*.4)))*(.12+rank*.06);ctx.fillStyle="rgba(196,110,90,"+a+")";ctx.beginPath();ctx.arc(e.x,e.y,e.s,0,7);ctx.fill()});
      leaves.forEach(l=>{ const sp = rank>=6 ? .35 : 1; l.x-=(wind*1.1*l.z+.2)*sp;l.y+=(l.vy*l.z+Math.sin(t*1.3+l.fl)*.3)*sp;l.rot+=(l.vr+wind*.01)*sp;
        if(l.x<-10||l.y>H+10){l.x=W+10+Math.random()*40;l.y=Math.random()*H*.7}
        ctx.save();ctx.translate(l.x,l.y);ctx.rotate(l.rot);ctx.scale(Math.cos(t*2.2+l.fl),1);ctx.globalAlpha=.5+.3*l.z;ctx.fillStyle=l.bam?"#2c3a33":(l.z>1?"#8a3d33":"#6d332c");
        const z=l.s*l.z*(l.bam?1.4:1);ctx.beginPath();ctx.moveTo(-z,0);ctx.quadraticCurveTo(0,-z*(l.bam?.25:.55),z,0);ctx.quadraticCurveTo(0,z*(l.bam?.25:.55),-z,0);ctx.fill();ctx.restore()});
      ctx.globalAlpha=1;
      flakes.forEach(f=>{ f.y+=f.v*(.6+f.z); f.x-=wind*(.6+f.z)*.8; if(f.y>H+4){f.y=-4;f.x=Math.random()*W*1.2} if(f.x<-4) f.x=W+4; ctx.globalAlpha=.25+.45*f.z; ctx.fillStyle="#d7d3ca"; ctx.beginPath(); ctx.arc(f.x,f.y,f.s,0,7); ctx.fill(); });
      ctx.globalAlpha=1;
      motes.forEach(m=>{m.x-=wind*.3;m.y+=Math.sin(t*.8+m.ph)*.12;if(m.x<-5)m.x=W+5;ctx.globalAlpha=m.a;ctx.fillStyle="#d8d1c2";ctx.beginPath();ctx.arc(m.x,m.y,m.s,0,7);ctx.fill()});ctx.globalAlpha=1;
      if (run && !RM) raf=requestAnimationFrame(frame);
    }
    return {
      start(){ if (run) return; run=true; raf=requestAnimationFrame(frame); },
      stop(){ run=false; cancelAnimationFrame(raf); },
      set(o){ let re=false; if (o.region!=null && o.region!==region){ region=o.region; re=true; } if (o.rank!=null && o.rank!==rank){ rank=o.rank; re=true; }
        if (o.me){ me=new Fig(o.me); } if (o.foe!==undefined){ foe=o.foe?new Fig(o.foe):null; } if (re){ W=0; } if (!run) requestAnimationFrame(frame); },
      tilt(x,y){ tx=x; ty=y; },
      redraw(){ W=0; if(!run) requestAnimationFrame(frame); }
    };
  }
  let HUB=null, HERO=null;
  addEventListener("pointermove",e=>{ const x=e.clientX/innerWidth-.5, y=e.clientY/innerHeight-.5; HUB&&HUB.tilt(x,y); HERO&&HERO.tilt(x,y); },{passive:true});
  addEventListener("deviceorientation",e=>{ if(e.gamma==null) return; const x=Math.max(-.5,Math.min(.5,e.gamma/40)), y=Math.max(-.5,Math.min(.5,(e.beta-45)/60)); HUB&&HUB.tilt(x,y); HERO&&HERO.tilt(x,y); });
  addEventListener("resize",()=>{ HUB&&HUB.redraw(); HERO&&HERO.redraw(); });

  // 초상화 (정지 그림)
  function portrait(cv,look,o){
    o=o||{}; const r=cv.getBoundingClientRect(), D=Math.min(2,devicePixelRatio||1), W=r.width||64, H=r.height||72;
    cv.width=W*D; cv.height=H*D; const g=cv.getContext("2d"); g.setTransform(D,0,0,D,0,0); g.clearRect(0,0,W,H);
    const gr=g.createRadialGradient(W*.5,H*.7,2,W*.5,H*.5,W*.9); gr.addColorStop(0,o.bg0||"#2a2326"); gr.addColorStop(1,o.bg1||"#141519"); g.fillStyle=gr; g.fillRect(0,0,W,H);
    const f=new Fig(look); const s=o.full ? Math.min(H*.5/100,W/62) : H/58; const fy=o.full ? H*.7 : H*1.62, fx=o.full ? W*(o.flip?.42:.58) : W*.46;
    const oo={flip:o.flip?1:0,rim:o.rim||"#6f6b63",lean:o.lean||0,flat:!o.full};
    for (let i=0;i<50;i++) f.draw(g,fx,fy,s,i*.05,.3,oo);  // 사슬 자리잡기
    g.clearRect(0,0,W,H); g.fillStyle=gr; g.fillRect(0,0,W,H);
    f.draw(g,fx,fy,s,2.5,.3,oo);
  }

  /* ---- 먹물 전환 · 대치 ---- */
  function mrVersus(f,quick,mid){
    if (!isMR() || opts.fxlite || matchMedia("(prefers-reduced-motion:reduce)").matches){ mid&&mid(); return; }
    const o=$("mrVs"); o.innerHTML='<canvas class="vsl"></canvas><canvas class="vsr"></canvas><div class="vsm"><p class="a">'+MR_REG[f.l].n+'</p><p class="b sf">'+f.n+'</p><p class="c">'+condText(f)+'</p></div><svg class="vss" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M-5 70 L105 30"/></svg>';
    o.className="mrvs"+(quick?" q":""); o.hidden=false;
    requestAnimationFrame(()=>{ portrait(o.querySelector(".vsl"),lookOfMe(),{full:1,bg0:"#1a1b20",bg1:"#0e0f12",rim:"#8a857b"}); portrait(o.querySelector(".vsr"),f.lk,{full:1,flip:1,bg0:"#24191a",bg1:"#0e0f12",rim:"#6b5650"}); o.classList.add("on"); });
    const dur = quick?380:1050;
    setTimeout(()=>{ try{ mid&&mid(); }catch(e){ console.warn(e); } o.classList.add("out"); setTimeout(()=>{ o.hidden=true; o.className="mrvs"; },380); }, dur);
  }
