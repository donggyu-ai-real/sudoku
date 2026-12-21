/* 설정 (오른쪽 위). v41 편의 설정을 옮기고, 비무 규칙과 부딪히는 것은 어디에 적용되는지 함께 적는다.
   설정은 v41 과 같은 sdk2-opts 에 남는다(이식하지 않은 v41 항목도 지우지 않는다). */
var SETTINGS=(function(){
  "use strict";
  const {show,veil,toast,st}=UI;
  // [키, 이름, 설명, 적용 범위]
  const ITEMS=[
    ["sound","소리","숫자를 넣을 때, 판을 끝낼 때 짧은 소리. 비무와 실전에서는 맞고 틀림과 상관없이 같은 소리다.","모든 판"],
    ["hideTime","시간 숨김","판 위 시계를 감춘다. 시간은 그대로 재고 결과에는 나온다.","모든 판"],
    ["fxlite","움직임 줄이기","선·번짐·등장 효과를 끈다. 기기의 '동작 줄이기'와 같다. 상대 표정 바뀜은 그대로 둔다.","모든 화면"],
    ["dfirst","숫자 먼저 입력","숫자를 먼저 고르고 빈칸을 누르면 바로 들어간다. 입력 방식만 바뀐다.","모든 판"],
    ["coach","코치 귀띔","오래 멈추면 풀리는 곳을 귀띔한다. 실전에서는 한 번에 −2점(최대 −12).","자유 스도쿠"],
    ["one","하나 남은 칸 표시","행·열·박스에 빈칸이 하나만 남으면 들어갈 숫자를 흐리게 보여 준다.","자유 스도쿠"],
    ["autoone","메모 하나 남으면 자동 입력","메모가 하나만 남은 칸을 자동으로 채운다.","자유 연습"],
    ["pos","숫자 위치 보기","고른 숫자가 들어갈 수 있는 칸을 보여 준다.","자유 연습"],
    ["casual","자유 연습으로 시작","자유 스도쿠를 열 때 자유 연습(기록 없음)을 먼저 고른다.","자유 스도쿠"]
  ];
  function applyAll(){
    const o=LEG.opts, h=document.documentElement;
    h.classList.toggle("hidetime",!!o.hideTime);
    h.classList.toggle("fxlite",!!o.fxlite);
    if (window.OFFICE) OFFICE.apply();
  }
  const when=t=>new Date(t).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"});
  function open(){
    const o=LEG.opts, bk=LEG.backups();
    const tg=it=>'<label class="tg"><input type="checkbox" data-o="'+it[0]+'"'+(o[it[0]]?" checked":"")+'><span><b>'+it[1]+'</b><small>'+it[2]+'</small><em>'+it[3]+'</em></span></label>';
    show("set",'<div class="pad"><button class="back" data-back>'+NAV.label()+'</button><h1>설정</h1>'+SYNC.card()+
      '<h3>플레이</h3>'+ITEMS.map(tg).join("")+
      '<details class="more"><summary>비무에서는 쓰지 않는 설정</summary><p class="sm">비무(상대·방문객·심화·사범 시험)는 도움 없이 겨루는 판이라 다음 설정은 적용하지 않는다.</p><ul class="rule"><li>코치 귀띔: 상대와 겨루는 중에 앱이 수를 알려 주면 승부가 달라진다.</li><li>하나 남은 칸 표시: 빈칸 하나 남은 줄의 답을 대신 찾아 주는 도움이라 겨루는 판에는 넣지 않는다.</li><li>메모 자동 입력 · 숫자 위치 보기: 자유 연습 전용 도움이다. 실전 자유 스도쿠에도 쓰지 않는다.</li><li>틀린 숫자 바로 표시: 실전과 비무에서는 정답을 판을 다 채운 뒤에만 알려 준다.</li></ul><p class="sm">소리 · 시간 숨김 · 움직임 줄이기 · 숫자 먼저 입력은 비무에도 그대로 적용한다.</p></details>'+
      '<h3>회사 모드</h3><label class="tg"><input type="checkbox" data-o="office"'+(o.office?" checked":"")+'><span><b>회사 모드</b><small>창 제목과 아이콘을 업무 시트처럼 바꾸고, 화면을 밝은 업무용 색으로 낮춘다. 소리와 연출 알림을 끈다.</small><em>모든 화면</em></span></label>'+
      '<p class="sm">` 키(숫자 1 왼쪽)를 누르면 언제든 업무 화면이 덮이고, 다시 누르면 돌아온다. 판 위에 있으면 시계가 멈추고 고른 칸과 메모는 그대로 남는다. 회사 모드가 켜져 있으면 판 위에 \'업무 화면\' 버튼도 생긴다.</p><button class="act" data-boss>업무 화면 열기</button>'+
      '<h3>기록 백업</h3><p class="sm">다른 기기 기록을 받기 전과 기록을 가져오기 전에 이 기기 기록을 자동으로 남긴다(최근 2개).</p>'+
      (bk.length?bk.map(b=>'<div class="gl"><b>'+when(b.at)+'</b><span class="s">'+UI.esc(b.why)+'</span><button class="act" data-rs="'+b.at+'">이 백업으로 되돌리기</button></div>').join(""):'<p class="sm">아직 자동 백업이 없다.</p>')+
      '<div class="lbtn"><button class="act" data-exp>기록 내보내기</button><button class="act" data-imp>기록 가져오기</button></div><input type="file" accept="application/json,.json" data-file hidden>'+
      '<h3>강호 진행</h3><p class="sm">경지·내공·장비·문파·방문록·비무 기록을 처음으로 되돌린다. 풀이 기록·레이팅·익힌 기법은 그대로 남는다.</p><button class="act" data-reset>강호 진행을 처음부터</button>'+
      '<p class="sm ver">v54.1 · 최종 출시 후보</p></div>',el=>{
      el.querySelector("[data-back]").onclick=()=>NAV.home();
      SYNC.bind(el);
      el.querySelectorAll("[data-o]").forEach(c=>c.onchange=()=>{ LEG.setOpt(c.dataset.o,c.checked); applyAll(); });
      el.querySelector("[data-boss]").onclick=()=>OFFICE.toggle();
      el.querySelectorAll("[data-rs]").forEach(b=>b.onclick=()=>veil('<h2>백업으로 되돌릴까</h2><p>지금 기록은 다시 백업에 남긴 뒤 되돌린다.</p>',[{t:"되돌린다",main:1,f:()=>{ if (LEG.restore(+b.dataset.rs)){ try{ sessionStorage.setItem("sdk54-syncmsg","백업으로 되돌렸다."); }catch(e){} location.reload(); } else toast("저장 공간이 부족해 지금 기록을 백업하지 못했다. 되돌리지 않았다.",4000); }},{t:"그대로 둔다"}]));
      el.querySelector("[data-exp]").onclick=STATS.exportFile;
      const f=el.querySelector("[data-file]"); el.querySelector("[data-imp]").onclick=()=>f.click(); f.onchange=e=>STATS.importFile(e.target.files[0],open);
      el.querySelector("[data-reset]").onclick=()=>veil('<h2>강호 진행을 처음부터</h2><p>내공·장비·문파·방문록·비무 기록이 지워진다. 풀이 기록과 레이팅은 남는다.</p>',[{t:"지운다",main:1,f:()=>{ if (!LEG.backup("강호 진행 초기화 전")){ toast("저장 공간이 부족해 백업을 만들지 못했다. 지우지 않았다.",4000); return; } STORE.reset(); st.set(GROW.fresh()); toast("처음으로 돌아갔다."); INTRO.show(); }},{t:"그대로 둔다"}]);
    });
  }
  return {open,applyAll,ITEMS};
})();
