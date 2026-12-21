# v54.1 검사 결과

2026-12-21, 최종 전체 회귀 1회. 로컬 qa.html(검사 장치 포함 빌드) 기준. 실제 Supabase·운영 데이터는 쓰지 않았다(모의 서버).

| 검사 | 결과 | 비고 |
|---|---|---|
| tests/v541.py | 40 / 40 | 기록 인정 기준(비무·자유 같은 기준, 빠른 정상 판 보호), 보스 해금·기존 해금 유지, 강 건너 예고, 정복 뒤 추천, 결과·문구, 휴대폰 입력부 |
| tests/sync.py | 44 / 44 | 모의 서버: 동시 수정, 진행 중인 판만 있는 기기, 백업 실패(받기·충돌·가져오기), 올리는/받는 중 입력, 오프라인 재접속, 오프라인 중 다른 기기 올림 |
| tests/pwa.py (v41 폴더) | 15 / 15 | v41 → v54.1: 필수 파일 누락 배포 시 옛 워커·캐시 유지, 정상 갱신, 옛 캐시 삭제, sdk2 기록·로그인 정보(ink-auth) 보존, 오프라인 |
| tests/v54.py | 112 / 112 | v41 이식 기능 |
| tests/compat.py v53→, v51→ | 20 / 20, 20 / 20 | 저장본 왕복 |
| tests/local.py | 94 / 94 | 본편 흐름(새 보스 규칙·정복 뒤 흐름 반영) |
| tests/deep.py · visit.py · ghost.py · exam.py · review.py | 64 · 56 · 34 · 38 · 32 | 실패 0 |
| tests/touch.py · nav.py · v521.py · v53.py | 18 · 6 · 40 · 134 | 실패 0 |
| tests/art.py · art_real.py · art_swap.py · avatar_fallback.py | 30 · 74 · 7 · 6 | 실패 0 |
| tests/wardrobe.py · firstwin.py · gallery.py · layout.py | 390·1280 통과 | |
| tests/pure.mjs · v52.mjs · v521.mjs | 87 · 131 · 36 | 실패 0 |

바뀐 규칙에 맞춰 고친 기존 검사: local(보스 해금·정복 뒤), pure(보스 해금·정복 뒤 목표·버튼 문구), v521·visit(승패 글자 → 낙관), wardrobe·compat(동기화 상태 키 sdk3-sync 허용).
