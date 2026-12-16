/* 결과: 승패 → 왜 → 점수 → 얻은 것 → 다음 */
var RESULT=(function(){
  "use strict";
  const {esc,fmt,show,st,look,seal,portrait,jo}=UI;
  const BOXN=["왼쪽 위","가운데 위","오른쪽 위","왼쪽 가운데","정가운데","오른쪽 가운데","왼쪽 아래","가운데 아래","오른쪽 아래"];
  const dur=s=>{ s=Math.max(1,Math.round(s)); return s<60?s+"초":Math.floor(s/60)+"분"+(s%60?" "+s%60+"초":""); };
  const cellN=i=>((i/9|0)+1)+"행 "+(i%9+1)+"열";
  function why(R){
    const v=R.v, f=R.foe?WORLD.FOES[R.foe]:null;
    if (!f) return {h:"판을 마쳤다",p:fmt(R.sec)+"에 끝냈다. 기준 시간은 "+fmt(R.P.par)+"."};
    if (R.mode==="race"){
      const m=v.rival.marks, me=v.r.markAt;
      const tbl='<div class="split"><span class="h"></span><span class="h">나</span><span class="h">'+f.n+'</span>'+["3분의 1","3분의 2","끝"].map((n,k)=>'<span class="h">'+n+'</span><span class="'+(me[k]!=null&&me[k]<m[k]?"lead":"lag")+'">'+(me[k]!=null?fmt(me[k]):"—")+'</span><span>'+fmt(m[k])+'</span>').join("")+'</div>';
      if (v.win) return {h:jo(f.n,"을","를")+" 따라잡았다",p:fmt(R.sec)+"에 끝냈다. 그는 "+fmt(v.rival.end)+". "+(me[0]>m[0]?"초반엔 뒤졌지만 그가 느려지는 후반에 앞질렀다.":"처음부터 앞서 나갔다."),x:tbl};
      if (v.cause==="submit") return {h:"제출한 답이 틀렸다",p:"틀린 칸이 있는 채로 판을 채웠다. 추월전은 틀린 칸 없이 먼저 끝내야 이긴다."+(R.sec?" 끝까지 풀어 "+fmt(R.sec)+"에 마쳤다.":""),x:tbl};
      const gap=R.sec-v.rival.end, k=[0,1,2].find(k=>me[k]!=null&&me[k]-m[k]>0)??2;
      const where=k===0?"초반 3분의 1에서 이미 "+dur(me[0]-m[0])+" 뒤졌다.":k===1?"초반은 대등했지만 중반에 벌어졌다.":"후반에 따라붙었지만 모자랐다.";
      return {h:dur(gap)+" 늦었다",p:fmt(R.sec)+"에 끝냈다. 그는 "+fmt(v.rival.end)+". "+where,x:tbl};
    }
    if (R.mode==="clean"){
      const sl=v.r.slips;
      const where=sl.slice(0,4).map(s=>cellN(s.i)+"에 "+s.d+" · "+fmt(s.t)).join(", ")+(sl.length>4?" 외 "+(sl.length-4)+"곳":"");
      if (v.win && v.perfect) return {h:"완승. 한 번도 흔들리지 않았다",p:fmt(R.sec)+"에 끝냈다. 제한 "+fmt(v.limit)+" 안, 틀린 숫자를 놓은 적이 없다."};
      if (v.win) return {h:"검은 삿갓을 꺾었다",p:fmt(R.sec)+"에 제출 오답 없이 끝냈다. 다만 손이 "+sl.length+"번 흔들렸다("+where+"). 완승은 틀린 숫자를 한 번도 놓지 않아야 한다. 점수에선 스스로 고친 숫자를 깎지 않는다."};
      if (v.cause==="submit") return {h:"제출한 답이 틀렸다",p:"틀린 칸이 남은 채로 판을 채웠다."};
      return {h:"제한 시간을 넘겼다",p:fmt(R.sec)+"에 끝냈다. 제한은 "+fmt(v.limit)+"."+(sl.length?"":" 틀린 숫자는 한 번도 놓지 않았다.")};
    }
    if (R.mode==="zone"){
      const bx=v.boxes||[], grid='<div class="zres">'+bx.map(b=>'<div class="'+(b.mine?"me":"him")+'"><b>'+(b.mine?"내 구역":b.lost?"잃음":"그의 구역")+'</b>나 '+(b.me!=null?fmt(b.me):"—")+'<br>그 '+fmt(b.him)+'</div>').join("")+'</div>';
      const n=bx.filter(b=>b.mine).length;
      if (v.win) return {h:"구역 "+n+"곳을 가졌다",p:"아홉 중 "+n+". 판 전체를 맞게 끝냈다.",x:grid};
      if (v.cause==="submit") return {h:"제출한 답이 틀렸다",p:"구역전은 판 전체를 맞게 끝내야 인정된다.",x:grid};
      const lost=bx.filter(b=>!b.mine&&b.me!=null&&b.me-b.him<40&&!b.lost).map(b=>BOXN[b.b]);
      return {h:"구역 "+n+"곳에 그쳤다",p:"다섯이 필요했다."+(lost.length?" 아깝게 놓친 곳: "+lost.join(", ")+".":"")+" 그는 아래 줄부터 노린다.",x:grid};
    }
  }
  function gainsHtml(R){
    const out=[];
    for (const e of R.ev){
      if (e.k==="ng") out.push(['내공','<b>내공 +'+e.n+'년</b><p>'+e.why+' · 지금 '+WORLD.ngTxt(st.S.ng)+'</p>']);
      if (e.k==="rank") out.push(['경지','<b>'+WORLD.RANKS[e.r].n+'의 경지에 올랐다</b><p>행장에서 경지별 차림을 볼 수 있다.</p>']);
      if (e.k==="item"||e.k==="rank"&&ROBES.find('rank'+e.r)) {
        const k=e.k==="rank"?'rank'+e.r:e.id, skin=ROBES.find(k)
        if(skin)out.push(['차림','<div class="gift"><img alt="" data-skin="'+k+'"><div><b>'+skin.name+'</b><p>'+skin.from+(WORLD.ITEMS[k]?' · '+WORLD.ITEMS[k].n:'')+'</p><button class="lnk" data-wear="'+k+'">지금 입기</button></div></div>'])
        else out.push(['장식','<b>'+WORLD.ITEMS[k].n+'</b><p>'+e.why+'</p><button class="lnk" data-wear="'+k+'">명패에 달기</button>'])
      }
      if (e.k==="goal") out.push(['문파','<b>'+WORLD.SCHOOLS[e.school].n+' 실전 목표 '+e.n+'판째</b><p>'+WORLD.SCHOOLS[e.school].goal.n+'</p>']);
      if (e.k==="perfect") out.push(['완승','<b>'+WORLD.FOES[e.foe].n+'에게 첫 완승</b><p>틀린 숫자를 한 번도 놓지 않았다. 기록에 완승으로 남는다.</p>']);
      if (e.k==="firstS") out.push(['숙달','<b>'+WORLD.FOES[e.foe].n+' S 승리</b><p>나루터 숙달 '+GROW.mastery(st.S)+'/3. 이 기록은 지워지지 않는다.</p>']);
      if (e.k==="dan") out.push(['단','<b>'+WORLD.SCHOOLS[e.school].n+' '+e.dan+'단</b><p>'+WORLD.SCHOOLS[e.school].line+'</p>']);
      if (e.k==="bossOpen") out.push(['길','<b>나루의 주인이 상대해 준다</b><p>선착장으로 가면 구역전을 청할 수 있다.</p>']);
      if (e.k==="conq") out.push(['정복','<b>나루터 객잔 정복</b><p>배가 뜬다. 강 건너 갈림길로 간다.</p>']);
    }
    return out.map(x=>'<div class="gain"><span class="mk">'+x[0].slice(0,2)+'</span><div>'+x[1]+'</div></div>').join("");
  }
  /* 현재 문파 목표 한 줄: 비무 승패·점수와 따로 보여준다 */
  function schoolGoal(R){
    const S=st.S; if (!S.school) return "";
    const sc=WORLD.SCHOOLS[S.school], my=S.sch[S.school], need=WORLD.DAN[my.dan+1];
    if (!need) return "";
    if (sc.goal.exam) return '<div class="sgoal"><b>'+sc.n+' 목표</b><span>사부의 고급 국면 시험 '+Math.min(my.goal,need.goal)+'/'+need.goal+'</span><small>실전 판은 심검 단 조건에 들어가지 않는다</small></div>';
    const hit=R.ev.some(e=>e.k==="goal");
    let why;
    if (S.school==="kwae") why="이번 판 시간 점수 "+R.sc.time+"/40"+(hit?"":" · 35 이상이어야 한다");
    else why=hit?"한 번도 고치지 않고 끝냈다":(R.subs?"제출 오답 "+R.subs+"회":"직접 고친 오답 "+R.slips+"회");
    return '<div class="sgoal'+(hit?' hit':'')+'"><b>'+sc.n+' 실전 목표 · '+sc.goal.n+'</b><span>'+why+'</span><small>'+(hit?'달성 · ':'')+'다음 단까지 '+Math.min(my.goal,need.goal)+'/'+need.goal+'</small></div>';
  }
  function show_(R){
    const f=R.foe?WORLD.FOES[R.foe]:null, v=R.v, w=f?v.win:null, W=why(R), sc=R.sc;
    const conq=R.ev.some(e=>e.k==="conq");
    const say=f?'<p class="say">“'+esc(w?(v.perfect&&f.linePerfect?f.linePerfect:f.lineWin):f.lineLose)+'”</p>':'';
    const off=R.mode==="zone"?'<i>참고 점수 · 공식 기록 아님</i>':'<i>공식 기록</i>';
    const nextBtn=conq?'<button class="act main" data-conq>강을 건넌다</button>':
      f?'<button class="act'+(w?"":" main")+'" data-again>'+(w?"새 판으로 한 번 더":"다시 겨룬다 · 새 판")+'</button>':'<button class="act" data-again>한 판 더</button>';
    show("res",'<div class="wrap2"><div><div class="vs '+(f?(w?"win":"lose"):"")+'"><canvas class="l"></canvas>'+(f?'<canvas class="r"></canvas>':'')+'<div class="st">'+(f?(w?seal(f.boss?"정복":v.perfect?"완승":"격파","big"):seal("패","big dim")):seal(sc.grade,"big"))+'</div></div></div>'+
      '<div class="pad"><h1>'+esc(W.h)+'</h1><p class="why">'+W.p+'</p>'+say+(W.x||"")+
      '<div class="score"><div class="tot"><b>'+sc.total+'</b><span>'+sc.grade+'</span>'+off+'</div><div class="parts"><span>시간 <b>'+sc.time+'</b>/40</span><span>정확도 <b>'+sc.acc+'</b>/30</span><span>혼자 힘 <b>'+sc.ind+'</b>/30</span></div>'+
      '<small>'+(R.P.rev?"제출 때 찾아낸 오답 "+R.P.rev+"개 −"+R.P.rev*8+". ":"")+(R.slips&&R.P.rev<R.slips?"스스로 고친 숫자 "+(R.slips-R.P.rev)+"개는 감점 없음. ":"")+'시간 40점 · 정확도 30점 · 혼자 힘 30점 기준.</small></div>'+
      (f?PLACE.story(R.foe):"")+
      schoolGoal(R)+'<div class="gains">'+gainsHtml(R)+'</div></div></div>'+
      '<div class="btns">'+nextBtn+'<button class="act" data-home>나루터 객잔으로</button></div>',el=>{
      const vs=el.querySelector(".vs"); vs.dataset.style=st.S.school||"jeong";
      portrait(el.querySelector("canvas.l"),look(),{full:1,bg0:w===false?"#16171b":"#22232a",bg1:"#0e0f12",rim:w===false?"#5d5a54":"#b8ad98",who:"me",pose:w===false?"lose":"win"});
      if (f) portrait(el.querySelector("canvas.r"),f.look,{full:1,flip:1,stage:2,bg0:w?"#1a1416":"#2a1a1b",bg1:"#0e0f12",rim:w?"#4e4643":"#9a5d52",who:R.foe,pose:w?"lose":"win"});
      setTimeout(()=>vs.classList.add("on"),350);
      el.querySelector("[data-home]").onclick=REGION.render;
      const ag=el.querySelector("[data-again]"); if (ag) ag.onclick=()=>f?PLACE.prep(R.foe):PLACE.open("hall");
      const cq=el.querySelector("[data-conq]"); if (cq) cq.onclick=()=>CONQ.conquer();
      const gifts=el.querySelectorAll(".gain:has(.gift)")
      if(gifts.length){
        const strip=document.createElement("div");strip.className="rewards"
        el.querySelector(".why").after(strip)
        gifts.forEach(x=>strip.appendChild(x))
      }
      ROBES.load(el)
      el.querySelectorAll("[data-wear]").forEach(b=>b.onclick=()=>{
        const id=b.dataset.wear, skin=ROBES.find(id)
        st.set(skin?ROBES.wear(st.S,id):GROW.equip(st.S,id))
        el.querySelectorAll("[data-wear]").forEach(t=>{
          const outfit=ROBES.find(t.dataset.wear)
          t.disabled=t.dataset.wear===(outfit?ROBES.current(st.S):st.S.eq.belt)
          t.textContent=t.disabled?"착용 중":outfit?"지금 입기":"명패에 달기"
        })
        portrait(el.querySelector("canvas.l"),look(),{full:1,who:"me",pose:"win"})
        UI.toast((skin?skin.name:WORLD.ITEMS[id].n)+" · 착용 중")
      })
    });
  }
  return {show:show_};
})();
