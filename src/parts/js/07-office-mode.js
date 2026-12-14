  /* ================= 회사 모드 ================= */
  const ICON_GAME=document.getElementById("favicon").href;
  const ICON_SHEET="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='4' y='3' width='24' height='26' rx='3' fill='%232f6b3f'/%3E%3Cpath d='M9 10h14M9 15h14M9 20h14M15 8v16' stroke='white' stroke-width='1.6'/%3E%3C/svg%3E";
  const OFFICE_TITLE="주간 채널 성과 정리 - 시트";
  function applyOffice(){
    if (opts.office) document.documentElement.dataset.office="1"; else delete document.documentElement.dataset.office;
    document.title = opts.office ? OFFICE_TITLE : "작업 노트";
    $("favicon").href = opts.office ? ICON_SHEET : ICON_GAME;
    try{ applySkin(); }catch(e){}
    requestAnimationFrame(syncThemeColor);
  }
  // 업무 화면: 주차별 채널 성과 표 (매번 같은 숫자가 나오도록 고정 시드)
