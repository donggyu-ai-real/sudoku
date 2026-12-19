/* 수련 · 60초 드릴 (v41 이식). 사부 수련의 한 갈래로 둔다.
   박스 찾기 · 줄 찾기 · 칸 숫자 · 섞기. 틀리면 2초가 줄어든다. 기록은 sdk2-rec.drill (v41 과 같은 자리). */
var DRILL=(function(){
  "use strict";
  const {ROW,COL,BOX,UNITS,basicCands,digitsOf}=SV;
  const {show,CLK}=UI, C=COACH;
  const DM=C.DM, D={mode:"mix",q:null,on:false,end:0,score:0,combo:0,maxCombo:0,wrong:0,qStart:0,times:[],lock:false,raf:0};
  let cells=[];
  const ri=n=>(Math.random()*n)|0;
  function genQ(type){
    if (type==="mix") type=["box","box","line","naked"][ri(4)];
    for (let t=0;t<60;t++){
      const r=SV.makeRaw(30+ri(8)), g=r.puz.slice(); let c=basicCands(g);
      const adv=ri(28);
      for (let k=0;k<adv;k++){ const s=SV.hiddenSingle(g,c,["box","row","col"])||SV.nakedSingle(g,c); if (!s) break; SV.applyStep(g,c,s); }
      c=basicCands(g); const pool=[];
      if (type==="box"||type==="line"){
        for (const u of UNITS){ if ((type==="box")!==(u.t==="box")) continue;
          for (let d=1;d<=9;d++){ if (u.cells.some(i=>g[i]===d)) continue;
            const cs=u.cells.filter(i=>!g[i]&&(c[i]&(1<<d))), empties=u.cells.filter(i=>!g[i]).length;
            if (cs.length===1&&SV.pc(c[cs[0]])>=2&&empties>=3){ if (type==="line"&&UNITS[18+BOX(cs[0])].cells.filter(i=>!g[i]&&(c[i]&(1<<d))).length<2) continue; pool.push({type,g,unit:u,cell:cs[0],d}); } } }
      } else {
        for (let i=0;i<81;i++){ if (g[i]||SV.pc(c[i])!==1) continue; const d=digitsOf(c[i])[0];
          const hid=[ROW(i),9+COL(i),18+BOX(i)].some(k=>UNITS[k].cells.filter(j=>!g[j]&&(c[j]&(1<<d))).length===1); if (!hid) pool.push({type,g,cell:i,d}); }
        if (!pool.length) for (let i=0;i<81;i++) if (!g[i]&&SV.pc(c[i])===1) pool.push({type,g,cell:i,d:digitsOf(c[i])[0]});
      }
      if (pool.length) return pool[ri(pool.length)];
    }
    return null;
  }
  function draw(){
    const q=D.q;
    for (let i=0;i<81;i++){
      const c=cells[i]; let k="c"; if (COL(i)%3===2&&COL(i)<8) k+=" br"; if (ROW(i)%3===2&&ROW(i)<8) k+=" bb";
      const v=q?(q.done&&i===q.cell?q.d:q.g[i]):0; if (v) k+=q&&q.g[i]?" gv":" us";
      if (q){ if (q.unit&&q.unit.cells.indexOf(i)>=0) k+=" ar"; if (!q.unit&&i===q.cell) k+=" tg"; if (q.done&&i===q.cell) k+=" ok"; }
      c.className=k; c.textContent=v||"";
    }
    const kk=document.querySelector(".drill .keys"); if (kk) kk.hidden=!q||q.type!=="naked";
    const qq=document.querySelector("[data-dq]"); if (qq) qq.innerHTML=!q?"":q.type==="naked"?"테두리 칸에 들어갈 숫자는?":"표시한 "+(q.unit.t==="box"?"박스":q.unit.t==="row"?"행":"열")+"에서 <b>"+q.d+"</b>의 자리는?";
  }
  function stats(){
    const s=document.querySelector("[data-ds]"); if (!s) return;
    s.innerHTML='<span>정답 <b>'+D.score+'</b></span><span>콤보 <b>'+D.combo+'</b></span><span>평균 <b>'+(D.times.length?(D.times.reduce((a,b)=>a+b,0)/D.times.length/1000).toFixed(1)+"초":"–")+'</b></span>';
  }
  function next(){ D.q=genQ(D.mode); D.qStart=CLK.now(); D.lock=false; draw(); }
  function startRun(){ Object.assign(D,{on:true,score:0,combo:0,maxCombo:0,wrong:0,times:[],end:CLK.now()+60000}); const v=document.querySelector("[data-dv]"); if (v) v.hidden=true; stats(); next(); loop(); }
  function loop(){
    const left=Math.max(0,D.end-CLK.now()), c=document.querySelector("[data-dc]");
    if (c){ c.textContent=(left/1000).toFixed(1); c.classList.toggle("low",left<10000); }
    if (!D.on) return; if (left<=0) return finish();
    if (!document.querySelector(".drill")){ D.on=false; return; }
    D.raf=requestAnimationFrame(loop);
  }
  function right(){ SFX.write(); D.lock=true; D.q.done=true; D.score++; D.combo++; D.maxCombo=Math.max(D.maxCombo,D.combo); D.times.push(CLK.now()-D.qStart); stats(); draw(); setTimeout(()=>{ if (D.on) next(); },260); }
  function wrong(i,d){
    SFX.wrong(); D.wrong++; D.combo=0; D.end-=2000; stats();
    const q=D.q, b=i!=null?C.blocker(q.g,i,q.d):C.blocker(q.g,q.cell,d), c=cells[b?b.cell:i];
    if (c){ c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); }
  }
  function click(i){ if (!D.on||D.lock||!D.q||D.q.type==="naked") return; if (i===D.q.cell) right(); else if (D.q.unit.cells.indexOf(i)>=0&&!D.q.g[i]) wrong(i); }
  function digit(d){ if (!D.on||D.lock||!D.q||D.q.type!=="naked") return; if (d===D.q.d) right(); else wrong(null,d); }
  function tip(avg){
    if (!D.score) return "처음엔 숫자 하나가 지나가는 행과 열을 손가락으로 따라가듯 천천히 본다.";
    if (D.wrong>=3) return "틀린 게 "+D.wrong+"번이다. 속도보다 확인이 먼저다. 누르기 전에 그 칸의 행·열을 한 번만 더 본다.";
    if (avg>6) return "한 문제에 평균 "+avg.toFixed(1)+"초다. 박스 하나에 영향을 주는 것은 옆 박스 둘과 위아래 박스 둘뿐이다. 그 네 곳만 본다.";
    if (avg>3.5) return "좋은 속도다. 평균 3초 안쪽이 되면 쉬움 판이 5분대로 들어온다.";
    return "아주 빠르다. 이 속도면 실전에서는 '어디를 볼지' 고르는 순서가 시간을 가른다.";
  }
  function finish(){
    D.on=false; cancelAnimationFrame(D.raf);
    const avg=D.times.length?D.times.reduce((a,b)=>a+b,0)/D.times.length/1000:0;
    const r=LEG.drillDone(D.mode,D.score,avg,D.wrong,D.maxCombo), prev=r.prev;
    const cmp=prev?(D.score>prev.s?"지난번보다 "+(D.score-prev.s)+"개 많다.":D.score<prev.s?"지난번("+prev.s+"개)보다 적다.":"지난번과 같다."):"첫 기록이다.";
    const v=document.querySelector("[data-dv]"); D.q=null; draw();
    if (v){ v.hidden=false; v.innerHTML='<h2>'+(r.isBest&&r.r.plays>1?"최고 기록 경신":"끝")+'</h2><p>'+DM[D.mode]+' · '+cmp+'</p><div class="dst"><div><b>'+D.score+'</b><span>정답</span></div><div><b>'+(avg?avg.toFixed(1)+"초":"–")+'</b><span>한 문제 평균</span></div><div><b>'+D.maxCombo+'</b><span>최대 콤보</span></div></div><p class="sm">'+tip(avg)+'</p><button class="act main" data-go>다시 한다</button>';
      v.querySelector("[data-go]").onclick=startRun; }
    SFX.win(); best();
  }
  function best(){
    const dr=LEG.rec.drill||{}, b=document.querySelector("[data-db]"); if (!b) return;
    b.innerHTML=Object.keys(DM).map(k=>{ const r=dr[k], last=r&&r.hist&&r.hist[0]; return '<div><span>'+DM[k]+'</span><b>'+(r?r.best+"개":"–")+'</b><small>'+(last?"최근 "+last.s+"개 · "+last.a+"초":"")+'</small></div>'; }).join("");
  }
  function open(mode){
    if (mode&&DM[mode]) D.mode=mode; D.on=false; cancelAnimationFrame(D.raf); D.q=null;
    show("drill",'<div class="pad"><button class="back" data-back>수련</button><h1>60초 드릴 <small>· 사부 수련</small></h1><p class="sm">짧게 끊어 눈을 단련한다. 틀리면 2초가 줄어든다. 맞고 틀림은 바로 알려 준다(실전이 아니다).</p>'+
      '<div class="seg" data-dm>'+Object.keys(DM).map(k=>'<button data-m="'+k+'" class="'+(k===D.mode?"on":"")+'">'+DM[k]+'</button>').join("")+'</div></div>'+
      '<div class="dtop"><span class="dclk" data-dc>60.0</span><span class="dstat" data-ds></span></div><p class="dq" data-dq></p>'+
      '<div class="dwrap"><div id="board" class="db"></div><div class="dveil" data-dv><h2>60초 드릴</h2><p>'+DM[D.mode]+' · 준비되면 시작한다</p><button class="act main" data-go>시작</button></div></div>'+
      '<div class="keys" hidden>'+[1,2,3,4,5,6,7,8,9].map(d=>'<button data-d="'+d+'">'+d+'</button>').join("")+'</div><div class="pad"><h3>최고 기록</h3><div class="dbest" data-db></div></div>',el=>{
      el.classList.add("drill");
      const b=el.querySelector("#board"); cells=[];
      for (let i=0;i<81;i++){ const c=document.createElement("div"); c.onpointerdown=e=>{ e.preventDefault(); click(i); }; b.appendChild(c); cells.push(c); }
      el.querySelectorAll("[data-d]").forEach(x=>x.onclick=()=>digit(+x.dataset.d));
      el.querySelector("[data-go]").onclick=startRun;
      el.querySelector("[data-back]").onclick=()=>NAV.go("su");
      el.querySelectorAll("[data-m]").forEach(x=>x.onclick=()=>open(x.dataset.m));
      const kd=e=>{ const m=/^(Digit|Numpad)([1-9])$/.exec(e.code||""); if (m){ e.preventDefault(); digit(+m[2]); } else if (e.key==="Enter"&&!D.on){ e.preventDefault(); startRun(); } };
      addEventListener("keydown",kd); UI.onLeave(()=>{ D.on=false; cancelAnimationFrame(D.raf); removeEventListener("keydown",kd); });
      stats(); draw(); best();
    });
  }
  return {open,genQ,get D(){ return D; },click,digit,startRun,finish};
})();
