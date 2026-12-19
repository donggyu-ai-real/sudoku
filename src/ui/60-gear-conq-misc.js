/* 행장 · 정복과 갈림길 · 기록과 설정 */
var GEAR=(function(){
  "use strict";
  const {show,st,look,portrait}=UI;
  // 이 지역에서 얻을 수 있는 것과 얻는 방법 (미리 보여준다)
  function source(id){
    for (const k in WORLD.FOES) if (WORLD.FOES[k].reward===id) return WORLD.FOES[k].n+" 첫 승리";
    for (const k in WORLD.SCHOOLS){ const s=WORLD.SCHOOLS[k]; for (const d in s.items) if (s.items[d]===id) return s.n+" "+d+"단"; }
    if (id==="h_black") return "객잔 마루 혼자 풀기 첫 S";
    return null;
  }
  /* 잠긴 차림을 얻는 곳 (바로 갈 수 있으면 함수) */
  function where(id){
    const S=st.S;
    for (const k in WORLD.FOES) if (WORLD.FOES[k].reward===id){ const f=WORLD.FOES[k];
      if (f.boss&&!GROW.bossOpen(S)) return {t:f.n+" 첫 승리 · 선착장은 아직 닫혀 있다 ("+GROW.seals(S).filter(Boolean).length+"/2)"};
      return {t:f.n+" 첫 승리",go:"비무하러 가기",f:()=>PLACE.prep(k)}; }
    for (const k in WORLD.SCHOOLS){ const s=WORLD.SCHOOLS[k]; if (s.items[3]===id) return {t:s.n+" 3단 · 객잔 뒷방의 사부",go:"사부에게",f:()=>TRAINUI.open()}; }
    for (const k in WORLD.EXAMS) if (WORLD.EXAMS[k].outfit===id){ const ok=GROW.examOpen(S,k); return {t:WORLD.EXAMS[k].n+" 통과 · "+(ok?"지금 청할 수 있다":WORLD.SCHOOLS[k].n+" 3단에 오른 뒤"),go:ok?"사부에게":null,f:ok?()=>TRAINUI.open():null}; }
    if (VISIT&&id===VISIT.OUTFITS[4]) return {t:"방문록에 손님 넷의 첫 승리 · 지금 "+VISIT.firstWins(S)+"명",go:"방문록 보기",f:()=>BOOK.open()};
    if (VISIT&&id===VISIT.OUTFITS[8]) return {t:"방문록에 손님 여덟의 첫 승리 · 지금 "+VISIT.firstWins(S)+"명",go:"방문록 보기",f:()=>BOOK.open()};
    if (id==="h_black") return {t:"객잔 마루에서 혼자 풀기 첫 S",go:"혼자 풀러 가기",f:()=>PLACE.solo()};
    if (id.startsWith("rank")){ const r=WORLD.RANKS[+id.slice(4)]; return {t:r.n+" 경지 · 내공 "+WORLD.ngTxt(r.ng)+" (지금 "+WORLD.ngTxt(S.ng)+")"}; }
    return {t:""};
  }
  function open(){
    const S=st.S, owned=ROBES.list.filter(r=>ROBES.has(S,r.id)), active=ROBES.current(S);
    const cards=ROBES.list.map(r=>{
      const ok=ROBES.has(S,r.id);
      return '<button data-id="'+r.id+'" class="'+(ok?'':'lk')+'" aria-pressed="'+(active===r.id)+'"><img data-skin="'+r.id+'" alt=""><b>'+r.name+'</b><small>'+(ok?'보유':'미획득')+'</small></button>';
    }).join('');
    const charm=['b_none','b_sash','b_knot','b_jade'].map(id=>'<button data-belt="'+id+'" '+(S.inv.includes(id)?'':'disabled')+' aria-pressed="'+(S.eq.belt===id)+'">'+WORLD.ITEMS[id].n+'</button>').join('');
    show("gear",'<div><div class="pad"><button class="back" data-back>나루터 객잔</button></div><div class="fig"><canvas></canvas><img class="pv" alt="" hidden></div><div class="who"><b data-outfit></b><p data-sub></p><button class="act main" data-getit hidden></button></div></div>'+
      '<div class="lst"><div class="pad"><h2>행장　<small>'+owned.length+' / '+ROBES.list.length+'</small></h2><div class="fits">'+cards+'</div><h3>명패 장식</h3><div class="charms">'+charm+'</div><p class="sm">장식은 문파 2단에서 얻는다. 옷과 장식은 점수에 영향이 없다.</p>'+(location.protocol.startsWith("http")?'<a class="lnk" href="gallery.html" target="_blank" rel="noopener">차림 도감</a>':'')+'</div></div>',el=>{
      const cv=el.querySelector(".fig canvas"), pv=el.querySelector(".fig .pv"), sub=el.querySelector("[data-sub]"), get=el.querySelector("[data-getit]");
      const base=WORLD.RANKS[GROW.rankOf(st.S.ng)].n+' · 내공 '+WORLD.ngTxt(st.S.ng)+' · '+(st.S.school?WORLD.SCHOOLS[st.S.school].n:'문파 없음');
      const draw=()=>{
        const id=ROBES.current(st.S);
        pv.hidden=true; el.querySelector(".fig").classList.remove("preview"); get.hidden=true;
        portrait(cv,look(),{big:1,who:"me",pose:"idle"});
        el.querySelector('[data-outfit]').innerHTML=ROBES.find(id).name+SKYFX.badge(st.S); sub.textContent=base;
        el.querySelectorAll('[data-id]').forEach(b=>{ const on=id===b.dataset.id; b.setAttribute('aria-pressed',on); if(!b.classList.contains('lk')) b.querySelector('small').textContent=on?'착용 중':'보유'; });
        el.querySelectorAll('[data-belt]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.belt===st.S.eq.belt));
      };
      // 잠긴 차림: 입지 않고 미리 보기 + 얻는 곳
      const preview=id=>{
        const r=ROBES.find(id), w=where(id);
        el.querySelectorAll('[data-id]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id));
        ART.img(r.file).then(im=>{ if (im){ pv.src=im.src; pv.hidden=false; } });
        el.querySelector(".fig").classList.add("preview");
        el.querySelector('[data-outfit]').innerHTML=r.name+' <span class="lkt">미획득</span>'; sub.textContent=w.t;
        get.hidden=!w.f; if (w.f){ get.textContent=w.go; get.onclick=w.f; }
      };
      ROBES.load(el); draw();
      el.querySelector('[data-back]').onclick=NAV.home;
      el.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{ if (b.classList.contains('lk')) return preview(b.dataset.id); st.set(ROBES.wear(st.S,b.dataset.id)); draw(); });
      el.querySelectorAll('[data-belt]').forEach(b=>b.onclick=()=>{ st.set(GROW.equip(st.S,b.dataset.belt)); draw(); });
    });
  }
  return {open,source,where};
})();

function setBackdrop(el,key,sc){
 ART.img(key+".webp").then(im=>{if(!im||!el.isConnected)return;sc.stop();el.querySelector(".bgc").style.visibility="hidden";el.style.backgroundImage="url("+im.src+")";el.classList.add("painted");el.dataset.view=key.split("/").pop()})
}
var CONQ=(function(){
  "use strict";
  const {show,st,esc,onLeave}=UI;
  function scene(el,region,done){ const cv=el.querySelector("canvas.bgc"); const sc=INK.mrScene(cv,"hub"); sc.set({region,rank:GROW.rankOf(st.S.ng),me:UI.look(),foe:null}); sc.start(); onLeave(()=>sc.stop()); return sc; }
  function conquer(){
    show("cq",'<canvas class="bgc"></canvas><div class="ov"><span class="seal big">정복</span><h1>나루터 객잔</h1><div class="lines"><p>“건너가라. 배는 내가 몬다.”</p><p>나루의 주인이 말뚝에서 밧줄을 푼다. 객잔의 등불이 등 뒤로 멀어진다.</p></div><button class="act main" data-next style="margin-top:14px">갈림길로</button></div>',el=>{
      setBackdrop(el,"scene/cross",scene(el,2)); setTimeout(()=>el.firstChild.parentNode.classList.add("on"),200);
      el.querySelectorAll(".lines p").forEach((p,k)=>setTimeout(()=>p.classList.add("on"),900+k*900));
      el.querySelector("[data-next]").onclick=fork;
    });
    document.querySelector("section.cq").classList.add("on");
  }
  function fork(){
    const S=st.S, R=WORLD.REGIONS;
    show("cq",'<canvas class="bgc"></canvas><div class="ov"><h1>갈림길</h1><p>강 건너편에서 길이 둘로 갈린다. 하나를 먼저 가고, 다른 하나는 나중에 돌아와 갈 수 있다.</p><div class="way">'+
      R.naru.next.map(k=>'<button data-w="'+k+'"><canvas data-bg="'+(k==="bamboo"?"bamboo":"snow")+'"></canvas><div><b>'+R[k].n+'</b><p>'+R[k].offer+'</p><p>'+R[k].diff+' · '+R[k].gain+'</p>'+(S.next===k?'<p>지난번에 간 길</p>':'')+'</div></button>').join("")+
      '</div><button class="lnk" data-back>나루터 객잔에 남는다</button></div>',el=>{
      setBackdrop(el,"scene/cross",scene(el,2));
      el.querySelectorAll("canvas[data-bg]").forEach(cv=>{ requestAnimationFrame(()=>INK.regionThumb(cv,cv.dataset.bg,"open"));
        ART.src("fork",{id:cv.closest("[data-w]").dataset.w}).then(im=>{ if (!im) return; const i=document.createElement("img"); i.alt=""; i.src=im.src; cv.classList.add("hide"); cv.after(i); }); });
      el.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>travel(b.dataset.w));
      el.querySelector("[data-back]").onclick=NAV.home;
    });
  }
  function travel(k){
    const S=JSON.parse(JSON.stringify(st.S)); S.next=k; st.set(S);
    const R=WORLD.REGIONS[k];
    const lines=k==="bamboo"?["배에서 내려 강을 따라 걷는다.","바람이 바뀐다. 대나무가 서로 부딪히는 소리가 난다.","숲 입구에 낡은 사당이 보인다."]:["배에서 내려 비탈을 오른다.","길이 좁아지고 발밑에 서리가 밟힌다.","고갯마루에 누군가 먼저 지나간 발자국이 있다."];
    show("cq",'<canvas class="bgc"></canvas><div class="ov"><div class="lines">'+lines.map(t=>'<p>'+t+'</p>').join("")+'</div><h1 style="opacity:0;transition:opacity 1s" data-h>'+R.n+'</h1><button class="act main" data-next style="opacity:0;transition:opacity .6s">도착</button></div>',el=>{
      setBackdrop(el,"fork/"+k,scene(el,R.sc));
      el.querySelectorAll(".lines p").forEach((p,i)=>setTimeout(()=>p.classList.add("on"),300+i*1000));
      setTimeout(()=>{ el.querySelector("[data-h]").style.opacity=1; el.querySelector("[data-next]").style.opacity=1; },300+lines.length*1000);
      el.querySelector("[data-next]").onclick=()=>arrive(k);
    });
  }
  function arrive(k){
    const R=WORLD.REGIONS[k];
    show("arr",'<div class="pad"><button class="back" data-back>나루터 객잔으로 돌아간다</button><h1 class="sf" style="font-size:30px;margin:8px 0 4px">'+R.n+'</h1><p>'+R.offer+'</p><p class="sm">'+R.diff+' · '+R.gain+'</p>'+
      '<div class="places">'+R.places.map(p=>'<div>'+p.n+' <small>· 아직 길이 닫혀 있다</small></div>').join("")+'</div>'+
      '<p class="sm" style="margin-top:18px">이 길은 아직 이어지지 않았다. 고른 길은 기억해 둔다.</p></div>',el=>{
      el.querySelector("[data-back]").onclick=NAV.home;
    });
  }
  return {conquer,fork,travel,arrive};
})();

var MISC=(function(){
  "use strict";
  const {show,st,fmt,veil,toast,esc}=UI;
  const MN={solo:"혼자 풀기",race:"추월전",clean:"정확성 비무",zone:"구역전"};
  const KN={deep:"심화",visit:"손님",ghost:"그때의 나",exam:"사범 시험"};
  function gname(g){ return g.kind==="visit"&&g.vid&&VISIT.V[g.vid]?VISIT.V[g.vid].n:g.kind==="ghost"?"그때의 나":g.kind==="exam"?"객잔의 사부":g.foe?WORLD.FOES[g.foe].n:""; }
  function records(){ return STATS.duels(); }
  function records_v53(){
    const G=st.S.games.slice().reverse(), RP=REPLAYS.load().filter(r=>r.kind!=="ghost");
    const when=t=>new Date(t).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"});
    const rp=RP.length?'<h3>그때의 나와 다시 겨루기</h3><p class="sm">끝까지 둔 판은 입력 기록과 함께 남는다(최근 '+REPLAYS.RECENT+'판과 상대별 최고 판). 같은 판을 다시 푸는 것이라 공식 기록에 들어가지 않는다.</p>'+
      RP.map(r=>{ const nm=r.kind==="visit"&&r.vid&&VISIT.V[r.vid]?VISIT.V[r.vid].n:r.foe?WORLD.FOES[r.foe].n:"혼자 풀기";
        return '<div class="gl rp"><b>'+esc(nm)+(r.kind==="deep"?' 심화 '+r.tier+'단':'')+(r.win===true?' · 승':r.win===false?' · 패':'')+'</b><span class="r">'+UI.fmt(r.sec)+' · '+r.score+'점</span><span class="s">'+when(r.when)+(r.best?' · 최고':'')+'</span><button class="act" data-ghost="'+r.id+'">그때의 나와</button></div>'; }).join(''):
      '<p class="sm">끝까지 둔 판은 입력 기록이 함께 남아, 그때의 나와 다시 겨룰 수 있다. 아직 남은 판이 없다.</p>';
    show("rec",'<div class="pad"><button class="back" data-back>나루터 객잔</button><h1>기록</h1>'+rp+'<h3>지난 판</h3><p class="sm">구역전과 심화·손님·그때의 나·사범 시험은 공식 기록이 아니다.</p>'+
      (G.length?G.map(g=>'<div class="gl"><b>'+(g.kind&&KN[g.kind]?KN[g.kind]+" · ":"")+(gname(g)?esc(gname(g))+" · ":"")+MN[g.mode]+(g.win===true?" · 승":g.win===false?" · 패":"")+'</b><span class="r">'+g.score+' '+g.grade+'</span><span class="s">'+when(g.t)+(g.official?'':' · 공식 기록 아님')+'</span></div>').join(''):'<p class="sm">아직 끝낸 판이 없다.</p>')+'</div>',el=>{
      el.querySelector("[data-back]").onclick=NAV.home;
      el.querySelectorAll("[data-ghost]").forEach(b=>b.onclick=()=>PLACE.ghost(b.dataset.ghost));
    });
  }
  function settings(){ return SETTINGS.open(); }
  function settings_v53(){
    show("rec",'<div class="pad"><button class="back" data-back>나루터 객잔</button><h1>설정</h1><p class="sm">진행은 이 기기의 브라우저에 저장된다.</p><button class="act" data-reset style="margin-top:20px">진행을 처음부터</button><p class="sm" style="margin-top:20px">첫 번째 여정 · 나루터 객잔</p></div>',el=>{
      el.querySelector("[data-back]").onclick=NAV.home;
      el.querySelector("[data-reset]").onclick=()=>veil('<h2>처음부터 다시</h2><p>내공·장비·문파·기록이 모두 지워진다. 되돌릴 수 없다.</p>',[{t:"지운다",main:1,f:()=>{ STORE.reset(); st.set(GROW.fresh()); toast("처음으로 돌아갔다."); INTRO.show(); }},{t:"그대로 둔다"}]);
    });
  }
  return {records,settings};
})();

var INTRO=(function(){
  "use strict";
  const {show,st,onLeave}=UI;
  function show_(){
    show("cq",'<canvas class="bgc"></canvas><div class="ov"><p class="sm" style="letter-spacing:.2em">첫 번째 여정</p><h1>나루터 객잔</h1><div class="lines"><p>강을 건너는 배는 하루 한 번 뜬다.</p><p>뱃사공은 나루의 주인에게 인정받은 사람만 태운다.</p><p>객잔에는 사부가 있고, 손님들이 판을 편다.</p></div><button class="act main" data-go style="margin-top:14px">객잔으로 들어간다</button></div>',el=>{
      const sc=INK.mrScene(el.querySelector("canvas.bgc"),"hub"); sc.set({region:2,rank:0,me:UI.look(),foe:null}); sc.start(); onLeave(()=>sc.stop());setBackdrop(el,"scene/intro",sc);
      el.querySelectorAll(".lines p").forEach((p,k)=>setTimeout(()=>p.classList.add("on"),300+k*700));
      el.querySelector("[data-go]").onclick=()=>{ const S=JSON.parse(JSON.stringify(st.S)); S.seen.intro=1; st.set(S); NAV.home(); };
    });
  }
  return {show:show_};
})();
