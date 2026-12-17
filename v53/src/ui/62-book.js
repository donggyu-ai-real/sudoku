/* v52-c 방문록: 손님 여덟 칸.
   미발견: 먹빛 윤곽 · 첫 만남: 이름과 인물 · 첫 승리: 이야기와 인장 · 완승: 인장 테두리 · 재대결: 최고 기록과 전적
   첫 승리 손님 넷·여덟이면 전용 차림. */
var BOOK=(function(){
  "use strict";
  const {esc,fmt,show,st}=UI;
  function state(b){ if (!b||!b.met) return "unknown"; if (b.first==null) return "met"; return b.perfect?"perfect":"won"; }
  function card(id){
    const b=st.S.visit&&st.S.visit.book[id], k=state(b), v=VISIT.V[id];
    const name=k==="unknown"?"아직 오지 않은 손님":v.n;
    const sub=k==="unknown"?"":k==="met"?v.kind+" · "+(b.tries?b.tries+"번 겨룸":"만났다"):(b.wins+"승 "+(b.tries-b.wins)+"패"+(b.best!=null?" · 최고 "+b.best:""));
    return '<button class="bcard '+k+'" data-id="'+id+'"'+(k==="unknown"?' disabled':'')+'><canvas data-av="'+id+'"></canvas>'+
      (k==="won"||k==="perfect"?SEAL.html(id,{small:1,perfect:k==="perfect"}):'')+'<b>'+esc(name)+'</b><small>'+esc(sub)+'</small></button>';
  }
  function open(focus){
    const S=st.S, n=VISIT.firstWins(S);
    const goal=[4,8].map(k=>{ const o=ROBES.find(VISIT.OUTFITS[k]), got=(S.outfits||[]).indexOf(VISIT.OUTFITS[k])>=0;
      return '<span class="'+(got?'got':'')+'">'+k+'명 · '+o.name+' 차림'+(got?' · 받음':'')+'</span>'; }).join('');
    show("book",'<div class="pad"><button class="back" data-back>나루터 객잔</button><h1>방문록 <small>'+n+' / 8</small></h1>'+
      '<p class="sm">객잔에 들른 손님의 기록. 이긴 손님의 이야기와 인장이 남는다. 손님 판은 공식 기록이 아니다.</p>'+
      '<div class="bgoal">'+goal+'</div><div class="bgrid8">'+VISIT.ROSTER.map(card).join('')+'</div></div>',el=>{
      el.querySelector("[data-back]").onclick=REGION.render;
      ART.img("fx/guestbook-paper.webp").then(im=>{ if (im){ const sc=el.closest(".scr")||el; sc.style.backgroundImage="url("+im.src+")"; sc.classList.add("paper"); } });
      el.querySelectorAll("canvas[data-av]").forEach(cv=>ART.avatar(cv,cv.dataset.av));
      SEAL.load(el);
      el.querySelectorAll(".bcard[data-id]").forEach(c=>c.onclick=()=>detail(c.dataset.id));
      if (focus && st.S.visit.book[focus] && st.S.visit.book[focus].met) setTimeout(()=>detail(focus),150);
    });
  }
  function detail(id){
    const b=st.S.visit.book[id], v=VISIT.V[id], k=state(b);
    UI.sheet('<div class="gsheet"><canvas data-av="'+id+'"></canvas><div><h2>'+esc(v.n)+'</h2><p class="sm">'+v.kind+'</p>'+
      (k==="won"||k==="perfect"?SEAL.html(id,{perfect:k==="perfect"}):'')+'</div></div>'+
      (k==="won"||k==="perfect"?'<blockquote class="vstory">'+esc(v.story)+'</blockquote>':'<p class="sm">이기면 이 손님의 이야기가 열린다.</p>')+
      '<dl class="brec"><dt>전적</dt><dd>'+b.wins+'승 '+(b.tries-b.wins)+'패</dd>'+(b.best!=null?'<dt>최고</dt><dd>'+b.best+'점 · '+fmt(b.bestSec)+'</dd>':'')+'<dt>완승</dt><dd>'+(b.perfect?'했다 (틀린 숫자 없이 이김)':b.pmiss?'아직 · 지난 승리에서 틀린 숫자 '+b.pmiss.slips+'번 (직접 고친 것 포함)':'아직 · 이기고 틀린 숫자를 한 번도 놓지 않으면 된다')+'</dd></dl>'+
      (b.puz?'<button class="act main" data-re>그때 그 판으로 다시 겨룬다</button><p class="sm">기록만 남는다. 보상은 첫 승리 한 번뿐이다.</p>':''),el=>{
      ART.avatar(el.querySelector("canvas[data-av]"),id); SEAL.load(el);
      const re=el.querySelector("[data-re]"); if (re) re.onclick=()=>{ UI.sheetOff(); PLACE.visit(id,{rematch:1}); };
    });
  }
  return {open,detail,state};
})();
