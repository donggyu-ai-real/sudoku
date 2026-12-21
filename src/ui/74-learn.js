/* 수련 · 사부의 가르침 (v41 기법 배우기 이식). 무협 이름과 실제 스도쿠 기법을 함께 쓴다.
   익힌 기법은 sdk2-learned 에 남는다(v41 과 같은 키). */
var LEARN=(function(){
  "use strict";
  const {ROW,COL,BOX,UNITS,PEERS,basicCands}=SV;
  const {esc,show}=UI, C=COACH;
  const LESSONS=[
    {id:"box",g:"기본기",m:"십자베기",name:"박스 크로스해칭",data:"box",
     ex:["박스 하나와 숫자 하나를 정해 두고 '이 박스에 이 숫자가 어디 들어가나'를 묻는 기법이다. 스도쿠에서 가장 많이 쓴다.","판에서 그 숫자를 모두 찾고, 그 숫자가 지나가는 행과 열을 박스 위에 그어 지운다. 이미 숫자가 있는 칸도 뺀다. 남는 칸이 하나면 거기가 답이다."],
     core:"옆 박스는 행을 막고, 위아래 박스는 열을 막는다."},
    {id:"line",g:"기본기",m:"일자베기",name:"행·열 찾기",data:"line",
     ex:["크로스해칭을 박스가 아니라 행이나 열에 쓰는 기법이다. '이 행에 아직 없는 숫자가 들어갈 칸은 어디인가'를 본다.","행의 빈칸마다 그 칸의 열과 박스에 그 숫자가 이미 있는지 본다. 있으면 탈락이다. 박스만 보는 사람이 자주 놓치는 수가 여기서 나온다."],
     core:"빈칸이 몇 개 안 남은 행과 열부터 본다."},
    {id:"naked",g:"기본기",m:"일점돌파",name:"하나만 남은 칸",data:"naked",
     ex:["이번엔 반대로 칸을 정하고 숫자를 찾는다. 한 칸이 속한 행, 열, 박스에 있는 숫자를 모두 모은다.","1부터 9까지 하나씩 '있나'를 확인해서 여덟 개가 이미 있으면, 남은 하나가 그 칸의 답이다. 보통 난이도에서 막히는 순간은 대부분 이 기법이 필요한 순간이다."],
     core:"숫자가 많이 찬 행·열·박스가 겹치는 빈칸을 고른다."},
    {id:"pointing",g:"중급",m:"협공",name:"포인팅",data:"pointing",
     ex:["여기서부터는 후보를 적어 둔 상태에서 푼다. 이 기법은 숫자를 넣지 않고 다른 칸의 후보를 지운다.","어떤 박스에서 숫자 하나가 들어갈 수 있는 칸이 모두 한 행(또는 한 열) 위에 있다고 하자. 그 숫자는 이 박스 어딘가에 꼭 들어가므로, 결국 그 줄의 이 박스 구간에 놓인다.","한 줄에 같은 숫자는 하나뿐이다. 그러니 같은 줄에서 이 박스 바깥에 있는 칸에는 그 숫자가 올 수 없다. 거기 적힌 후보를 지운다. 후보 칸이 두 칸이든 세 칸이든 같다."],
     core:"박스 안에서 한 숫자의 후보가 모두 한 줄 위에 있으면, 그 줄의 박스 바깥에서 그 후보를 지운다."},
    {id:"pair",g:"중급",m:"쌍검합벽",name:"네이키드 페어",data:"pair",
     ex:["같은 줄에서 후보가 똑같이 두 개뿐인 칸이 두 개 있는 경우다. 두 칸 모두 {2, 7}이면 2와 7은 이 두 칸이 나눠 가진다.","어느 쪽이 2인지는 몰라도 된다. 같은 줄의 다른 칸에는 2도 7도 못 들어가니 지울 수 있다. 지우고 나면 숫자가 줄줄이 풀리는 경우가 많다."],
     core:"후보가 두 개뿐인 칸이 보이면 같은 줄에 짝이 있는지 본다."},
    {id:"xwing",g:"고급",m:"십자진",name:"X-Wing",data:"xwing",
     ex:["숫자 하나만 놓고 판 전체를 보는 기법이다. 두 행에서 그 숫자가 들어갈 자리가 각각 딱 두 칸뿐이고, 그 칸들이 같은 두 열에 있는 경우다.","첫 행이 왼쪽이면 둘째 행은 오른쪽, 그 반대도 마찬가지다. 어느 쪽이든 두 열에는 이 두 행에서 하나씩 들어간다. 그래서 두 열의 다른 칸에서는 그 숫자를 지울 수 있다."],
     core:"숫자 하나를 골라 후보가 딱 두 칸인 행을 모은다."}
  ];
  const L={idx:0,ex:null,exI:{},g:null,notes:null,cls:{},strike:{},focus:null,hint:0,done:false};
  let cells=[];
  const say=h=>{ const e=document.querySelector("[data-lsay]"); if (e) e.innerHTML=h; };
  function list(){
    const lr=LEG.learned();
    show("hubs learn-menu",'<div class="pad"><button class="back" data-back>수련</button><h1>사부의 가르침</h1><p class="sm">초식 이름 옆에 실제 스도쿠 기법을 함께 적었다. 예제를 풀면 익힌 것으로 남는다. 6개 중 '+lr.length+'개 익힘.</p>'+
      '<div class="hlist">'+LESSONS.map((l,k)=>'<button class="hrow'+(lr.indexOf(l.id)>=0?' done':'')+'" data-k="'+k+'"><div><b>'+l.m+' <i>· '+l.name+'</i></b><small>'+l.g+' · '+esc(l.core)+'</small></div><span>'+(lr.indexOf(l.id)>=0?'익힘':'')+'</span></button>').join("")+'</div></div>',el=>{
      el.querySelector("[data-back]").onclick=()=>NAV.go("su");
      el.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>open(+b.dataset.k));
    });
  }
  function open(k,next){
    L.idx=k; const les=LESSONS[k], arr=LESSON_DATA[les.data];
    L.exI[les.id]=L.exI[les.id]==null?0:(L.exI[les.id]+(next?1:0))%arr.length; L.ex=arr[L.exI[les.id]];
    L.g=L.ex.g.split("").map(Number); L.hint=0; L.done=false; L.strike={}; L.focus=null;
    L.notes=["pointing","pair","xwing"].indexOf(les.id)>=0?basicCands(L.g):null;
    show("learn",'<div class="pad"><button class="back" data-back>사부의 가르침</button><p class="k">'+les.g+' · 예제 '+(L.exI[les.id]+1)+'/'+arr.length+'</p><h1>'+les.m+' <small>· '+les.name+'</small></h1>'+les.ex.map(p=>'<p>'+esc(p)+'</p>').join("")+'<p class="core">'+esc(les.core)+'</p></div>'+
      '<div class="lq" data-lq></div><div id="board" class="lbd"></div>'+(les.id==="naked"?'<div class="keys">'+[1,2,3,4,5,6,7,8,9].map(d=>'<button data-d="'+d+'">'+d+'</button>').join("")+'</div>':'')+
      '<div class="pad"><div class="lsay" data-lsay></div><div class="lbtn" data-lb><button class="act" data-h>힌트 1/2</button><button class="act" data-show>답 보기</button></div>'+
      '<div class="lbtn" data-after hidden><button class="act main" data-next>'+(k<5?'다음: '+LESSONS[k+1].m:'자유 스도쿠로')+'</button><button class="act" data-other>예제 하나 더</button></div></div>',el=>{
      const b=el.querySelector("#board"); cells=[];
      for (let i=0;i<81;i++){ const c=document.createElement("div"); c.onpointerdown=e=>{ e.preventDefault(); click(i); }; b.appendChild(c); cells.push(c); }
      el.querySelectorAll("[data-d]").forEach(x=>x.onclick=()=>digit(+x.dataset.d));
      el.querySelector("[data-back]").onclick=list;
      el.querySelector("[data-h]").onclick=hint; el.querySelector("[data-show]").onclick=()=>solved(true);
      el.querySelector("[data-other]").onclick=()=>open(L.idx,true);
      el.querySelector("[data-next]").onclick=()=>{ if (L.idx<5) open(L.idx+1); else FREE.menu(); };
      const kd=e=>{ const m=/^(Digit|Numpad)([1-9])$/.exec(e.code||""); if (m&&LESSONS[L.idx].id==="naked") digit(+m[2]); };
      addEventListener("keydown",kd); UI.onLeave(()=>removeEventListener("keydown",kd));
      task();
    });
  }
  function task(){
    const id=LESSONS[L.idx].id, x=L.ex; L.cls={}; let q="";
    if (id==="box"){ UNITS[18+x.box].cells.forEach(i=>L.cls[i]="ar"); q='표시한 <b>'+C.BOXN[x.box]+' 박스</b>에 <b>'+C.iga(x.d)+'</b> 들어갈 칸을 누른다.'; }
    if (id==="line"){ UNITS[(x.t==="row"?0:9)+x.n].cells.forEach(i=>L.cls[i]="ar"); q='표시한 <b>'+(x.n+1)+(x.t==="row"?"행":"열")+'</b>에서 <b>'+C.iga(x.d)+'</b> 들어갈 칸을 누른다.'; }
    if (id==="naked"){ L.cls[x.cell]="tg"; q='테두리 친 칸(<b>'+C.cellN(x.cell)+'</b>)에 들어갈 숫자를 고른다.'; }
    if (id==="pointing"){ L.focus=x.d; UNITS[18+x.box].cells.forEach(i=>L.cls[i]="ar"); q='밝은 후보 <b>'+x.d+'</b>만 본다. 표시한 박스 때문에 후보 '+C.eul(x.d)+' 지울 수 있는 칸이 있다. 하나를 누른다.'; }
    if (id==="pair"){ L.focus=x.ds; UNITS[x.ut==="row"?x.un:x.ut==="col"?9+x.un:18+x.un].cells.forEach(i=>L.cls[i]="ar"); q='표시한 <b>'+C.unitN({t:x.ut,n:x.un})+'</b>에 후보가 똑같이 두 개뿐인 칸이 두 개 있다. 그 짝 때문에 후보를 지울 수 있는 칸을 누른다.'; }
    if (id==="xwing"){ L.focus=x.d; q='밝은 후보 <b>'+x.d+'</b>만 본다. 직사각형을 이루는 네 칸을 찾고, 그 때문에 후보 '+C.eul(x.d)+' 지울 수 있는 칸을 누른다.'; }
    const e=document.querySelector("[data-lq]"); if (e) e.innerHTML=q; say(""); draw();
  }
  function draw(){
    const fo=L.focus==null?null:Array.isArray(L.focus)?L.focus:[L.focus];
    for (let i=0;i<81;i++){
      const c=cells[i], v=L.g[i]; let k="c";
      if (COL(i)%3===2&&COL(i)<8) k+=" br"; if (ROW(i)%3===2&&ROW(i)<8) k+=" bb";
      if (v) k+=" gv"; const x=L.cls[i]; if (x) k+=" "+x; c.className=k;
      let h=""; if (v) h=String(v); else if (L.notes&&L.notes[i]){ h='<div class="nt">'; for (let d=1;d<=9;d++){ const on=L.notes[i]&(1<<d), cl=on&&L.strike[i]&&L.strike[i].has(d)?' class="k"':on&&fo&&fo.indexOf(d)>=0?' class="f"':''; h+='<span'+cl+'>'+(on?d:"")+'</span>'; } h+='</div>'; }
      if (c.innerHTML!==h) c.innerHTML=h;
    }
  }
  function flash(i){ const c=cells[i]; if (!c) return; c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); }
  function click(i){
    if (L.done) return;
    const id=LESSONS[L.idx].id, x=L.ex;
    if (id==="naked") return say('<p>이 가르침은 숫자를 고른다. 아래 숫자를 누른다.</p>');
    if (id==="box"||id==="line"){
      if (i===x.cell) return solved();
      const inA=id==="box"?BOX(i)===x.box:(x.t==="row"?ROW(i):COL(i))===x.n;
      if (!inA) return say('<p class="bad">표시한 영역 안에서 찾는다.</p>');
      if (L.g[i]) return say('<p class="bad">이미 숫자가 있는 칸이다.</p>');
      const b=C.blocker(L.g,i,x.d); if (b){ flash(b.cell); return say('<p class="bad">그 칸은 같은 '+b.w+'('+C.cellN(b.cell)+')에 이미 '+C.iga(x.d)+' 있어서 안 된다. 깜빡이는 칸을 본다.</p>'); }
      return say('<p class="bad">거기도 가능해 보이지만 아직 정할 수 없다. 다른 칸을 더 지워 본다.</p>');
    }
    const el=id==="pair"?[...new Set(x.elims.map(e=>e[0]))]:x.elims;
    if (el.indexOf(i)>=0) return solved();
    if (L.g[i]) return say('<p class="bad">이미 숫자가 있는 칸이다. 후보가 적힌 빈칸에서 고른다.</p>');
    if (id==="pointing"&&BOX(i)===x.box) return say('<p class="bad">박스 안의 후보는 그대로 둔다. 지우는 건 박스 바깥, 같은 줄의 후보다.</p>');
    if (id==="pair"&&x.cells.indexOf(i)>=0) return say('<p class="bad">그 칸은 짝 자체다. 짝이 아닌 다른 칸에서 지운다.</p>');
    if (id==="xwing"&&x.corners.indexOf(i)>=0) return say('<p class="bad">그 칸은 직사각형의 꼭짓점이다. 꼭짓점이 아닌 칸에서 지운다.</p>');
    say('<p class="bad">그 칸의 후보는 이 기법으로는 지울 수 없다.</p>');
  }
  function digit(d){ if (L.done) return; if (d===L.ex.d) return solved(); const b=C.blocker(L.g,L.ex.cell,d); if (b){ flash(b.cell); say('<p class="bad">'+C.iga(d)+' 같은 '+b.w+'('+C.cellN(b.cell)+')에 이미 있다.</p>'); } }
  function hint(){
    const id=LESSONS[L.idx].id, x=L.ex; L.hint++;
    if (id==="box"||id==="line"){
      const area=id==="box"?UNITS[18+x.box].cells:UNITS[(x.t==="row"?0:9)+x.n].cells;
      if (L.hint===1){ for (let i=0;i<81;i++) if (L.g[i]===x.d) L.cls[i]="ky"; say('<p>판에 있는 '+C.eul(x.d)+' 모두 표시했다. 이 숫자들이 지나가는 행과 열을 머릿속으로 긋는다.</p>'); }
      else { area.forEach(i=>{ if (!L.g[i]&&i!==x.cell) L.cls[i]="xo"; }); say('<p>빗금 친 칸은 같은 행·열·박스에 '+C.iga(x.d)+' 있어서 탈락이다. 남은 칸은 하나뿐이다.</p>'); }
    } else if (id==="naked"){
      if (L.hint===1){ PEERS[x.cell].forEach(p=>L.cls[p]="ar"); L.cls[x.cell]="tg"; say('<p>이 칸의 행, 열, 박스를 칠했다. 여기 있는 숫자는 이 칸에 못 들어간다.</p>'); }
      else { const s=new Set(); PEERS[x.cell].forEach(p=>{ if (L.g[p]) s.add(L.g[p]); }); say('<p>칠한 곳에 있는 숫자는 '+C.josa([...s].sort().join(", "),"이다","다")+'. 1부터 9 중 빠진 것은 하나뿐이다.</p>'); }
    } else if (id==="pointing"){
      const ln=(x.ln+1)+(x.lt==="row"?"행":"열");
      if (L.hint===1){ x.cells.forEach(i=>L.cls[i]="ky"); say('<p>박스 안에서 '+C.iga(x.d)+' 들어갈 수 있는 칸을 표시했다. 모두 '+ln+'에 있다.</p>'); }
      else { UNITS[(x.lt==="row"?0:9)+x.ln].cells.forEach(i=>{ if (BOX(i)!==x.box) L.cls[i]="ar"; }); say('<p>그러면 '+ln+'의 '+C.eun(x.d)+' 이 박스 안에 들어간다. 같은 줄에서 박스 바깥 칸(표시한 곳)에는 '+C.iga(x.d)+' 올 수 없다. 그 가운데 후보 '+C.eul(x.d)+' 적힌 칸을 누른다.</p>'); }
    } else if (id==="pair"){
      if (L.hint===1){ x.cells.forEach(i=>L.cls[i]="ky"); say('<p>짝은 '+C.cellN(x.cells[0])+'과 '+C.cellN(x.cells[1])+'이다. 두 칸 모두 후보가 '+x.ds.join(", ")+'뿐이다.</p>'); }
      else say('<p>두 숫자('+x.ds.join(", ")+')는 이 두 칸이 나눠 가진다. 같은 줄의 다른 칸 중 이 숫자가 후보에 있는 칸을 찾는다.</p>');
    } else {
      const bn=x.base==="row"?"행":"열", cn=x.base==="row"?"열":"행", cross=x.base==="row"?COL:ROW;
      if (L.hint===1){ x.lines.forEach(n=>UNITS[(x.base==="row"?0:9)+n].cells.forEach(i=>L.cls[i]="ar")); x.corners.forEach(i=>L.cls[i]="ky"); say('<p>'+(x.lines[0]+1)+bn+'과 '+(x.lines[1]+1)+bn+'에서 '+C.iga(x.d)+' 들어갈 자리는 각각 두 칸뿐이다. 표시한 네 칸이 직사각형을 이룬다.</p>'); }
      else { const cs=[cross(x.corners[0]),cross(x.corners[1])]; L.cls={}; cs.forEach(n=>UNITS[(x.base==="row"?9:0)+n].cells.forEach(i=>L.cls[i]="ar")); x.corners.forEach(i=>L.cls[i]="ky"); say('<p>그러면 '+(cs[0]+1)+cn+'과 '+(cs[1]+1)+cn+'의 '+C.eun(x.d)+' 꼭짓점 중에 들어간다. 두 '+cn+'의 다른 칸에서 후보 '+C.eul(x.d)+' 찾는다.</p>'); }
    }
    const hb=document.querySelector("[data-h]"); if (hb){ hb.textContent=L.hint>=2?"힌트 끝":"힌트 2/2"; hb.disabled=L.hint>=2; } draw();
  }
  function solved(shown){
    const les=LESSONS[L.idx], id=les.id, x=L.ex; L.done=true; let why="";
    if (id==="box"||id==="line"||id==="naked"){
      L.g[x.cell]=x.d; L.cls[x.cell]="tg";
      if (id==="box") why=C.BOXN[x.box]+' 박스에서 '+C.iga(x.d)+' 들어갈 수 있는 칸은 '+C.cellN(x.cell)+' 하나뿐이다.';
      if (id==="line") why=(x.n+1)+(x.t==="row"?"행":"열")+'의 다른 빈칸은 모두 열이나 박스에 '+C.iga(x.d)+' 있어서 '+C.cellN(x.cell)+'만 남는다.';
      if (id==="naked") why=C.cellN(x.cell)+'의 행·열·박스에 '+x.d+' 말고 모든 숫자가 있다.';
    } else {
      const el=id==="pair"?x.elims:x.elims.map(i=>[i,x.d]);
      el.forEach(([i,d])=>{ (L.strike[i]=L.strike[i]||new Set()).add(d); L.cls[i]="tg"; });
      (id==="xwing"?x.corners:x.cells).forEach(i=>L.cls[i]="ky");
      const cs=[...new Set(el.map(e=>e[0]))].map(C.cellN).join(", ");
      if (id==="pointing") why=C.BOXN[x.box]+' 박스의 '+C.eun(x.d)+' '+(x.ln+1)+(x.lt==="row"?"행":"열")+'에 들어간다. 그래서 '+cs+'에서 후보 '+C.eul(x.d)+' 지웠다(그은 숫자).';
      if (id==="pair") why=C.cellN(x.cells[0])+'과 '+C.cellN(x.cells[1])+'이 두 숫자('+x.ds.join(", ")+')를 나눠 가진다. 그래서 '+cs+'에서 그 후보를 지웠다.';
      if (id==="xwing") why='네 꼭짓점 때문에 두 '+(x.base==="row"?"열":"행")+'의 '+C.eun(x.d)+' 이미 정해진 셈이다. 그래서 '+cs+'에서 후보 '+C.eul(x.d)+' 지웠다.';
    }
    const first=!shown&&LEG.learn(les.id);
    say((shown?'<p>':'<p class="good">맞았다.</p><p>')+why+'</p>'+(first?'<p class="learned">'+les.m+' · '+les.name+' 익힘</p>':''));
    if (!shown) SFX.line();
    const a=document.querySelector("[data-after]"), lb=document.querySelector("[data-lb]"); if (a) a.hidden=false; if (lb) lb.hidden=true;
    draw();
  }
  return {list,open,LESSONS};
})();
