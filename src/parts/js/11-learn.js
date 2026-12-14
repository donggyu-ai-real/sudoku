  /* ================= 배우기 ================= */
  const LESSONS = [
    {id:"box",g:"기본기",name:"박스 크로스해칭",data:"box",
     ex:["박스 하나와 숫자 하나를 정해 놓고 \"이 박스에 이 숫자가 어디 들어가지?\"를 묻는 기법이에요. 스도쿠에서 가장 많이 써요.",
         "판에서 그 숫자를 모두 찾고, 그 숫자가 지나가는 행과 열을 박스 위에 그어서 지워요. 이미 숫자가 있는 칸도 빼고요. 남는 칸이 하나면 거기가 답이에요."],
     core:"옆 박스는 행을 막고, 위아래 박스는 열을 막아요."},
    {id:"line",g:"기본기",name:"행·열 찾기",data:"line",
     ex:["크로스해칭을 박스가 아니라 행이나 열에 쓰는 기법이에요. \"이 행에 아직 없는 숫자가 들어갈 칸은 어디인가?\"를 봐요.",
         "행의 빈칸마다 그 칸의 열과 박스에 그 숫자가 이미 있는지 확인해요. 있으면 탈락이에요. 박스만 보는 사람이 자주 놓치는 수가 여기서 나와요."],
     core:"빈칸이 몇 개 안 남은 행과 열부터 보세요."},
    {id:"naked",g:"기본기",name:"하나만 남은 칸",data:"naked",
     ex:["이번엔 반대로 칸을 정하고 숫자를 찾아요. 한 칸이 속한 행, 열, 박스에 있는 숫자를 모두 모아요.",
         "1부터 9까지 하나씩 \"있나?\"를 체크해서 여덟 개가 이미 있으면, 남은 하나가 그 칸의 답이에요. 보통 난이도에서 막히는 순간은 대부분 이 기법이 필요한 순간이에요."],
     core:"숫자가 많이 찬 행·열·박스가 겹치는 빈칸을 고르세요."},
    {id:"pointing",g:"중급",name:"포인팅",data:"pointing",
     ex:["여기서부터는 후보를 적어 둔 상태에서 풀어요. 이 기법은 숫자를 넣는 게 아니라 다른 칸의 후보를 지워 줘요.",
         "어떤 박스 안에서 숫자 하나의 후보가 전부 한 행(또는 한 열)에 몰려 있으면, 그 숫자는 그 줄 중 이 박스 구간에 반드시 들어가요. 그래서 같은 줄의 다른 박스에서는 그 숫자를 지울 수 있어요."],
     core:"두 자리 메모가 같은 줄에 나란히 적히면 포인팅 신호예요."},
    {id:"pair",g:"중급",name:"네이키드 페어",data:"pair",
     ex:["같은 줄에서 후보가 똑같이 두 개뿐인 칸이 두 개 있는 경우예요. 예를 들어 두 칸 모두 {2, 7}이면 2와 7은 이 두 칸이 나눠 가져요.",
         "어느 쪽이 2인지는 몰라도 괜찮아요. 같은 줄의 다른 칸에는 2도 7도 못 들어가니 지울 수 있어요. 지우고 나면 숫자가 줄줄이 풀리는 경우가 많아요."],
     core:"후보가 두 개뿐인 칸이 보이면 같은 줄에 짝이 있는지 확인하세요."},
    {id:"xwing",g:"고급",name:"X-Wing",data:"xwing",
     ex:["숫자 하나만 놓고 판 전체를 보는 기법이에요. 두 행에서 그 숫자가 들어갈 자리가 각각 딱 두 칸뿐이고, 그 칸들이 같은 두 열에 있는 경우예요.",
         "첫 행이 왼쪽이면 둘째 행은 오른쪽, 그 반대도 마찬가지예요. 어느 쪽이든 두 열에는 이 두 행에서 하나씩 들어가요. 그래서 두 열의 다른 칸에서는 그 숫자를 지울 수 있어요."],
     core:"숫자 하나를 골라 후보가 딱 두 칸인 행을 모아 보세요."}
  ];
  const L={idx:0,ex:null,exI:{},g:null,notes:null,cls:{},strike:{},focus:null,hint:0,done:false};
  const lCells=makeBoard($("lBoard"),lClick);
  for (let d=1; d<=9; d++){ const b=document.createElement("button"); b.textContent=d; b.onclick=()=>lDigit(d); $("lKeys").appendChild(b); }

  function toc(){
    let h='<div class="prog"><i style="width:'+(learned.length/6*100)+'%"></i></div><div class="pt">6개 중 '+learned.length+'개 익힘</div>', g="";
    LESSONS.forEach((l,k)=>{
      if (l.g!==g){ g=l.g; h+='<div class="g">'+g+'</div>'; }
      const dn=learned.indexOf(l.id)>=0;
      h+='<button data-k="'+k+'" class="'+(k===L.idx?"on ":"")+(dn?"done":"")+'"><span class="n">'+(dn?"✓":k+1)+'</span>'+l.name+'</button>';
    });
    $("toc").innerHTML=h;
    $("toc").querySelectorAll("button").forEach(b=>b.onclick=()=>open(+b.dataset.k));
  }
  function open(k,next){
    L.idx=k; const les=LESSONS[k], list=LESSON_DATA[les.data];
    L.exI[les.id] = L.exI[les.id]==null ? 0 : (L.exI[les.id]+(next?1:0))%list.length;
    L.ex=list[L.exI[les.id]];
    $("lMeta").textContent=les.g+" · 예제 "+(L.exI[les.id]+1)+"/"+list.length;
    $("lTitle").textContent=les.name;
    $("lEx").innerHTML=les.ex.map(p=>"<p>"+p+"</p>").join("");
    $("lCore").textContent=les.core;
    L.g=parse(L.ex.g); L.hint=0; L.done=false; L.strike={}; L.focus=null;
    L.notes = ["pointing","pair","xwing"].indexOf(les.id)>=0 ? basicCands(L.g) : null;
    $("lAfter").hidden=true; $("lHint").disabled=false; $("lShow").disabled=false; $("lHint").textContent="힌트 1/2";
    $("lNext").textContent = k<5 ? "다음: "+LESSONS[k+1].name : "플레이하러 가기";
    $("lKeys").hidden = les.id!=="naked";
    task(); toc();
  }
  function task(){
    const id=LESSONS[L.idx].id, x=L.ex; L.cls={}; let q="";
    if (id==="box"){ UNITS[18+x.box].cells.forEach(i=>L.cls[i]="area");
      q='노란 <b>'+BOXN[x.box]+' 박스</b>에 <b>'+x.d+'</b>'+(hasB(x.d)?"이":"가")+' 들어갈 칸을 눌러 보세요.'; }
    if (id==="line"){ UNITS[(x.t==="row"?0:9)+x.n].cells.forEach(i=>L.cls[i]="area");
      q='노란 <b>'+(x.n+1)+(x.t==="row"?"행":"열")+'</b>에서 <b>'+x.d+'</b>'+(hasB(x.d)?"이":"가")+' 들어갈 칸을 눌러 보세요.'; }
    if (id==="naked"){ L.cls[x.cell]="tgt ring"; q='테두리 친 칸(<b>'+cellN(x.cell)+'</b>)에 들어갈 숫자를 골라 보세요.'; }
    if (id==="pointing"){ L.focus=new Set([x.d]); UNITS[18+x.box].cells.forEach(i=>L.cls[i]="area");
      q='파란 후보 <b>'+x.d+'</b>만 보세요. 노란 박스 때문에 후보 '+eul(x.d)+' 지울 수 있는 칸이 있어요. 하나를 눌러 보세요.'; }
    if (id==="pair"){ L.focus=new Set(x.ds); UNITS[x.ut==="row"?x.un:x.ut==="col"?9+x.un:18+x.un].cells.forEach(i=>L.cls[i]="area");
      q='노란 <b>'+unitN({t:x.ut,n:x.un})+'</b>에 후보가 똑같이 두 개뿐인 칸이 두 개 있어요. 그 짝 때문에 후보를 지울 수 있는 칸을 눌러 보세요.'; }
    if (id==="xwing"){ L.focus=new Set([x.d]);
      q='파란 후보 <b>'+x.d+'</b>만 보세요. 직사각형을 이루는 네 칸을 찾고, 그 때문에 후보 '+eul(x.d)+' 지울 수 있는 칸을 눌러 보세요.'; }
    $("lQ").innerHTML=q; say(""); lDraw();
  }
  const lDraw=()=>drawBoard(lCells,{g:L.g,notes:L.notes,cls:L.cls,focus:L.focus,strike:L.strike});
  const say=h=>$("lSay").innerHTML=h;
  function lflash(i){ const c=lCells[i]; c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); }

  function lClick(i){
    if (L.done) return;
    const id=LESSONS[L.idx].id, x=L.ex;
    if (id==="naked") return say('<p>이 레슨은 숫자를 골라요. 판 옆의 숫자 버튼을 눌러 보세요.</p>');
    if (id==="box"||id==="line"){
      if (i===x.cell) return solved();
      const inA = id==="box" ? BOX(i)===x.box : (x.t==="row"?ROW(i):COL(i))===x.n;
      if (!inA) return say('<p class="bad">노란 영역 안에서 찾아보세요.</p>');
      if (L.g[i]) return say('<p class="bad">이미 숫자가 있는 칸이에요.</p>');
      const b=blocker(L.g,i,x.d);
      if (b){ lflash(b.cell); return say('<p class="bad">그 칸은 같은 '+b.w+'('+cellN(b.cell)+')에 이미 '+iga(x.d)+' 있어서 안 돼요. 깜빡이는 칸을 보세요.</p>'); }
      return say('<p class="bad">거기도 가능해 보이지만 아직 확정할 수 없어요. 다른 칸을 더 지워 보세요.</p>');
    }
    const el = id==="pair" ? [...new Set(x.elims.map(e=>e[0]))] : x.elims;
    if (el.indexOf(i)>=0) return solved();
    if (L.g[i]) return say('<p class="bad">이미 숫자가 있는 칸이에요. 후보가 적힌 빈칸에서 골라 보세요.</p>');
    if (id==="pointing"&&BOX(i)===x.box) return say('<p class="bad">박스 안의 후보는 그대로 둬요. 지우는 건 박스 바깥, 같은 줄의 후보예요.</p>');
    if (id==="pair"&&x.cells.indexOf(i)>=0) return say('<p class="bad">그 칸은 짝 자체예요. 짝이 아닌 다른 칸에서 지워져요.</p>');
    if (id==="xwing"&&x.corners.indexOf(i)>=0) return say('<p class="bad">그 칸은 직사각형의 꼭짓점이에요. 꼭짓점이 아닌 칸에서 지워져요.</p>');
    say('<p class="bad">그 칸의 후보는 이 기법으로는 지울 수 없어요.</p>');
  }
  function lDigit(d){
    if (L.done) return;
    if (d===L.ex.d) return solved();
    const b=blocker(L.g,L.ex.cell,d);
    if (b){ lflash(b.cell); say('<p class="bad">'+iga(d)+' 같은 '+b.w+'('+cellN(b.cell)+')에 이미 있어요.</p>'); }
  }
  function lHint(){
    const id=LESSONS[L.idx].id, x=L.ex; L.hint++;
    if (id==="box"||id==="line"){
      const area = id==="box" ? UNITS[18+x.box].cells : UNITS[(x.t==="row"?0:9)+x.n].cells;
      if (L.hint===1){ for(let i=0;i<81;i++) if(L.g[i]===x.d) L.cls[i]="key";
        say('<p class="h">판에 있는 '+eul(x.d)+' 모두 파랗게 칠했어요. 이 숫자들이 지나가는 행과 열을 머릿속으로 그어 보세요.</p>'); }
      else { area.forEach(i=>{ if(!L.g[i]&&i!==x.cell) L.cls[i]="x"; });
        say('<p class="h">빗금 친 칸은 같은 행·열·박스에 '+iga(x.d)+' 있어서 탈락이에요. 남은 칸이 하나뿐이죠?</p>'); }
    } else if (id==="naked"){
      if (L.hint===1){ PEERS[x.cell].forEach(p=>L.cls[p]="area"); L.cls[x.cell]="tgt ring";
        say('<p class="h">이 칸의 행, 열, 박스를 칠했어요. 여기 있는 숫자는 이 칸에 못 들어가요.</p>'); }
      else { const s=new Set(); PEERS[x.cell].forEach(p=>{ if(L.g[p]) s.add(L.g[p]); });
        say('<p class="h">칠한 곳에 있는 숫자는 '+[...s].sort().join(", ")+'예요. 1부터 9 중 빠진 건 하나뿐이에요.</p>'); }
    } else if (id==="pointing"){
      const ln=(x.ln+1)+(x.lt==="row"?"행":"열");
      if (L.hint===1){ x.cells.forEach(i=>L.cls[i]="key"); say('<p class="h">박스 안에서 '+iga(x.d)+' 들어갈 수 있는 칸을 파랗게 칠했어요. 모두 '+ln+'에 있죠?</p>'); }
      else { UNITS[(x.lt==="row"?0:9)+x.ln].cells.forEach(i=>{ if(BOX(i)!==x.box) L.cls[i]="area"; });
        say('<p class="h">그러면 '+ln+'의 '+eun(x.d)+' 이 박스 안에 들어가요. 같은 줄의 박스 바깥 칸(노란 곳)에서 후보 '+eul(x.d)+' 찾아보세요.</p>'); }
    } else if (id==="pair"){
      if (L.hint===1){ x.cells.forEach(i=>L.cls[i]="key"); say('<p class="h">짝은 '+cellN(x.cells[0])+'과 '+cellN(x.cells[1])+'이에요. 두 칸 모두 후보가 '+x.ds.join(", ")+'뿐이에요.</p>'); }
      else say('<p class="h">두 숫자('+x.ds.join(", ")+')는 이 두 칸이 나눠 가져요. 같은 줄의 다른 칸 중 이 숫자가 후보에 있는 칸을 찾아보세요.</p>');
    } else {
      const bn=x.base==="row"?"행":"열", cn=x.base==="row"?"열":"행", cross=x.base==="row"?COL:ROW;
      if (L.hint===1){ x.lines.forEach(n=>UNITS[(x.base==="row"?0:9)+n].cells.forEach(i=>L.cls[i]="area")); x.corners.forEach(i=>L.cls[i]="key");
        say('<p class="h">'+(x.lines[0]+1)+bn+'과 '+(x.lines[1]+1)+bn+'에서 '+iga(x.d)+' 들어갈 자리는 각각 두 칸뿐이에요. 파란 네 칸이 직사각형을 이뤄요.</p>'); }
      else { const cs=[cross(x.corners[0]),cross(x.corners[1])]; L.cls={};
        cs.forEach(n=>UNITS[(x.base==="row"?9:0)+n].cells.forEach(i=>L.cls[i]="area")); x.corners.forEach(i=>L.cls[i]="key");
        say('<p class="h">그러면 '+(cs[0]+1)+cn+'과 '+(cs[1]+1)+cn+'의 '+eun(x.d)+' 꼭짓점 중에 들어가요. 두 '+cn+'의 다른 칸(노란 곳)에서 후보 '+eul(x.d)+' 찾아보세요.</p>'); }
    }
    $("lHint").textContent = L.hint>=2 ? "힌트 끝" : "힌트 2/2"; $("lHint").disabled = L.hint>=2; lDraw();
  }
  function solved(shown){
    const les=LESSONS[L.idx], id=les.id, x=L.ex; L.done=true; let why="";
    if (id==="box"||id==="line"||id==="naked"){
      L.g[x.cell]=x.d; L.cls[x.cell]="tgt ans";
      if (id==="box") why=BOXN[x.box]+' 박스에서 '+iga(x.d)+' 들어갈 수 있는 칸은 '+cellN(x.cell)+' 하나뿐이에요.';
      if (id==="line") why=(x.n+1)+(x.t==="row"?"행":"열")+'의 다른 빈칸은 모두 열이나 박스에 '+iga(x.d)+' 있어서 '+cellN(x.cell)+'만 남아요.';
      if (id==="naked") why=cellN(x.cell)+'의 행·열·박스에 '+x.d+' 말고 모든 숫자가 있어요.';
    } else {
      const el = id==="pair" ? x.elims : x.elims.map(i=>[i,x.d]);
      el.forEach(([i,d])=>{ (L.strike[i]=L.strike[i]||new Set()).add(d); L.cls[i]="tgt"; });
      (id==="pointing"?x.cells:id==="pair"?x.cells:x.corners).forEach(i=>L.cls[i]="key");
      const cs=[...new Set(el.map(e=>e[0]))].map(cellN).join(", ");
      if (id==="pointing") why=BOXN[x.box]+' 박스의 '+eun(x.d)+' '+(x.ln+1)+(x.lt==="row"?"행":"열")+'에 들어가요. 그래서 '+cs+'에서 후보 '+eul(x.d)+' 지웠어요(빨간 줄).';
      if (id==="pair") why=cellN(x.cells[0])+'과 '+cellN(x.cells[1])+'이 두 숫자('+x.ds.join(", ")+')를 나눠 가져요. 그래서 '+cs+'에서 그 후보를 지웠어요.';
      if (id==="xwing") why='네 꼭짓점 때문에 두 '+(x.base==="row"?"열":"행")+'의 '+eun(x.d)+' 이미 정해진 셈이에요. 그래서 '+cs+'에서 후보 '+eul(x.d)+' 지웠어요.';
    }
    say((shown?"<p>":'<p class="good">맞았어요.</p><p>')+why+"</p>");
    $("lHint").disabled=true; $("lShow").disabled=true; $("lAfter").hidden=false;
    if (!shown && learned.indexOf(les.id)<0){ learned.push(les.id); ST.set("learned",learned);
      try{ if (isMR()){ const T=TECH.find(t=>t.les===L.idx); if (T) say((shown?"<p>":'<p class="good">맞았어요.</p><p>')+why+'</p><div class="tlearn"><p class="k">초식 습득</p><p class="n sf">'+T.n+' · 입문</p><p class="m">'+T.r+josa(T.r,"을","를").slice(-1)+' 익혔어요. 시험을 통과하면 소성이에요.</p><div class="tb"><button class="btn ink" data-tl="test" data-k="'+T.k+'">초식 시험 도전</button><button class="btn" data-tl="more">예제 더 풀기</button></div></div>'); } }catch(e){} }
    if (!shown){ SFX.line(); missionEvent({type:"lesson"}); checkAch(); }
    lDraw(); toc();
  }
  $("vLearn").addEventListener("click",e=>{ const b=e.target.closest("[data-tl]"); if(!b) return; if (b.dataset.tl==="test") mrTest(b.dataset.k); else open(L.idx,true); });
  $("lHint").onclick=lHint; $("lShow").onclick=()=>solved(true);
  $("lOther").onclick=()=>open(L.idx,true); $("lAgain").onclick=()=>open(L.idx,true);
  $("lNext").onclick=()=>{ if(L.idx<5) open(L.idx+1); else tab("Play"); };

