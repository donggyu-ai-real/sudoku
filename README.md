# 강호록 · 나루터 객잔 / v54.1 최종 출시 후보

v53 을 본편으로 두고 v41(숫자 노트)의 자유 스도쿠·기법 배우기·60초 드릴·약점 복습·코치 분석·실력 통계·로그인 동기화·회사 모드·설정·PWA 를 옮겼다.
v54.1 수정 내역 docs/v54/CHANGES-v54.1.md, 이식표 docs/v54/PORT-TABLE.md, 전환·되돌리기 docs/v54/DEPLOY.md, 백업 docs/v54/BACKUP.md, 검사 결과 docs/v54/QA-v54.md, 작업 안내 AGENTS.md.

운영 묶음: `python3 release.py` → release/ (Netlify 가 이 폴더만 공개한다).

---

## 이전 판 기록

작업 방식(검사 범위, 화면 확인, 결과물, 보고): WORKFLOW.md

v53: GPT 원화 40장과 비무 연출(src/ui/95-duelfx.js). 검사와 GPT 구현에서 고친 점 docs/QA-v53.md.

v52.1: 같은 판 반복 내공 수정, 경기 분석(MATCH)·결정적 사건, 완승 안내. 검사 docs/QA-v52.1.md. v53 준비 문서 docs/DESIGN-v53.md · GAMEPLAY-DATA-v53.md · ANIMATION-SPEC-v53.md · ART-REQUESTS-v53.md.

v51.1을 바탕으로 한 v52. 설계·구현 결과 docs/V52-CONTENT.md, 검사 docs/QA-v52.md, 원화 경로 docs/ART-REQUESTS-v52.md.

v50.4(두 번째 원화판)를 바탕으로 한 v51. 설계와 완료 현황은 docs/DESIGN-v51.md, v52 설계·구현 계획은 docs/V52-CONTENT.md, 원화 현황과 요청은 docs/ART-REQUESTS-v51.md · docs/ART-REQUESTS-v52.md.

- 게임은 naru-complete.html, 도감은 naru-gallery.html을 브라우저에서 연다. 두 파일은 인터넷 없이 각각 실행할 수 있다. 도감은 소유 여부와 상관없이 복장과 자세를 보며 저장 데이터에 접근하지 않는다.
- Claude용 요청문은 CLAUDE-INSTRUCTIONS.md에 있다. 본편에 적용하기 전에는 별도 실험 브랜치에서만 확인한다.
- 빌드에는 Python 3, 검사에는 Playwright Chromium과 Node가 필요하다. CHROME 환경 변수로 Chromium 경로를 지정할 수 있다.

```sh
python3 build.py
python3 offline.py
python3 -m http.server 8050 --bind 127.0.0.1
```

웹판은 루트 index.html, gallery.html을 사용한다. 도감은 src/world/wardrobe.js도 읽는다. 웹판은 이미지와 글꼴을 별도로 읽는다. dist 안의 HTML은 독립판이 아니다.

다음 검사는 로컬 복사본에서 실행한다. qa.html은 테스트가 끝나면 배포 대상에서 제외한다.

```sh
python3 qa.py
python3 tests/local.py
python3 tests/review.py
node tests/v52.mjs
node tests/v521.mjs          # v52.1 보상·경기 분석·완승
python3 tests/v521.py        # v52.1 화면
python3 tests/v53.py         # v53 원화·비무 연출 (일반 + 움직임 줄이기)
python3 tests/avatar_fallback.py
python3 tests/deep.py
python3 tests/visit.py
python3 tests/ghost.py
python3 tests/exam.py
python3 tests/art_swap.py
python3 tests/touch.py
python3 tests/nav.py
python3 tests/art.py        # 가짜 그림으로 대체 동작 확인
python3 tests/art_real.py   # 실제 원화 사용 확인 (주소를 주면 미리보기도)
python3 tests/compat.py ../v51 .
python3 tests/firstwin.py
python3 tests/wardrobe.py
python3 tests/layout.py
python3 tests/gallery.py
node tests/pure.mjs /path/to/v41/src/parts/js/01-play.js
node tests/balance.mjs [200]   # 구역전 밸런스 보고서(회귀 검사 아님). 숫자를 주면 새 퍼즐
node tools/deep-sim.mjs [200]  # 심화·사범 시험 밸런스 보고서
node tools/daily.mjs --check   # 방문객 퍼즐 묶음 다시 검증 (묶음은 고정, 다시 만들지 않음)
```

v41 파일을 지정하지 않으면 점수 대조만 생략한다. 테스트는 자동 입력과 가상 시간으로 실행하므로 사람의 플레이 기록으로 해석하지 않는다.

## Claude 통합 메모 (v51)
- 저장소 `v51` 브랜치에서는 `v51/` 폴더가 미리보기로 공개된다. `qa.html`, `naru-complete.html`, `naru-gallery.html`은 저장소에 넣지 않는다(전달 ZIP에만 있다).
- 추가 검사: `python3 tests/compat.py 이전판폴더 이번판폴더`(저장본 왕복), `python3 tests/art.py`(원화 연결), `python3 tests/nav.py`(뒤로 가기).
- 변경 내역: `docs/CHANGES.md` 맨 위.
