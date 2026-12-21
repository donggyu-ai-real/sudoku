# v54 검사 결과

2026-12-20, 최종 전체 회귀 1회. 로컬 qa.html(검사 장치 포함 빌드) 기준, 화면은 390×844 과 1280×800.

## 전체 회귀

| 검사 | 결과 | 보는 것 |
|---|---|---|
| tests/v54.py | 112 / 112 | 하단 메뉴·허브, 자유 스도쿠 실전/연습, 정답 비노출, 기록·레이팅 이어짐, 코치 분석, 기법·드릴·약점 복습, 통계, 회사 모드 전환·복귀, 설정, 백업·가져오기, v41 데이터 보존 |
| tests/sync.py | 18 / 18 | 가짜 Supabase: 두 표 분리, 로그아웃 플레이, 실패 시 보호, 충돌 선택·백업, 표 없음 안내 |
| tests/pwa.py (v41 폴더 지정) | 12 / 12 | v41 설치 상태 → v54 갱신, 옛 캐시 삭제, v41 기록 보존, 오프라인 실행, 원화 해시 캐시, index.json 반영, 매니페스트 범위 |
| tests/compat.py v53→v54 | 20 / 20 | 저장본 왕복 |
| tests/compat.py v51→v54 | 20 / 20 | 저장본 왕복 |
| tests/local.py | 90 / 90 | v53 본편 흐름 |
| tests/deep.py | 64 / 64 | 심화 비무 |
| tests/visit.py | 56 / 56 | 방문객·방문록 |
| tests/ghost.py | 34 / 34 | 과거의 나 |
| tests/exam.py | 38 / 38 | 사범 시험 |
| tests/review.py | 32 / 32 | 복기 비무 |
| tests/touch.py | 18 / 18 | 터치 입력·알림 |
| tests/nav.py | 6 / 6 | 뒤로 가기·히스토리 |
| tests/v521.py | 40 / 40 | v52.1 규칙 |
| tests/v53.py | 134 / 134 | v53 원화·비무 연출 |
| tests/art.py | 30 / 30 | 그림 대체 동작 |
| tests/art_real.py | 74 / 74 | 실제 원화 사용 |
| tests/art_swap.py | 7 / 7 | 원화 교체 |
| tests/avatar_fallback.py | 6 / 6 | 인물 그림 대체 |
| tests/wardrobe.py | 390·1280 통과 | 차림·잠금·저장 분리 |
| tests/firstwin.py | 390·1280 통과 | 첫 승 해금 흐름 |
| tests/gallery.py | 18 / 18 ×2 | 도감 |
| tests/layout.py | 1280·1440·1920 겹침 없음 | 지도 표지 배치 |
| tests/pure.mjs | 84 / 84 | 엔진·규칙 |
| tests/v52.mjs (+v52-more) | 131 / 131 | v52 데이터·규칙 |
| tests/v521.mjs | 36 / 36 | v52.1 규칙 |
| tests/balance.mjs | 보고서 | 균형 표(합격·불합격 없음) |

마지막 CSS 수정(PC 드릴·레슨 판 크기, 휴대폰 회사 모드 메뉴 줄) 뒤 v54.py 112/112, touch.py 18/18 다시 통과.

## 미리보기 배포(deploy-preview-5)

| 확인 | 결과 |
|---|---|
| Netlify 빌드(`python3 release.py release`) | 성공 |
| 루트 주소에서 v54 실행 | 200, 제목 '강호록 · 나루터 객잔' |
| sw.js · manifest · assets/index.json · config.js | 200 |
| qa.html · tests/ · docs/ · src/ui/ · build.py | 404 (공개 안 됨) |
| 운영 index.html 의 검사 장치(window.__v50) | 없음 |
| tests/art_real.py 미리보기 주소 | 74 / 74 |

## 독립 실행 HTML

naru-complete.html 을 네트워크를 끊은 브라우저에서 열어 첫 화면 원화, 하단 메뉴, 자유 스도쿠·기법·드릴·통계·설정 화면을 오류 없이 확인.

## 확인하지 못한 것

- 실제 휴대폰에 설치한 앱의 갱신(검사는 Chromium 서비스 워커로 같은 흐름을 재현)
- 실제 Supabase naru_saves 표(아직 없음). 동기화는 가짜 Supabase 로 검사했고, 미리보기에서 로그인 뒤 표 없음 안내까지만 볼 수 있다
- iOS Safari 의 저장 공간 정리 정책(오래 안 열면 localStorage 를 지울 수 있음)
