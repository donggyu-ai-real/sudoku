# 나루터 객잔 · v50 실험판

`dist/naru-v50.html`을 브라우저로 열면 바로 플레이할 수 있다. 서버나 설치는 필요 없다.

- 본편(v41)과 따로 돈다. 저장은 브라우저의 `sdk3-naru`, `sdk3-naru-game` 키만 쓰고 본편 `sdk2-*` 키는 건드리지 않는다.
- 설계와 검증 범위는 `docs/DESIGN-v50.md`.
- 다시 만들기: `python3 build.py` → `dist/naru-v50.html`(한 파일)과 `index.html`(옆의 `assets/`를 읽는 배포용), `assets/index.json`
- 검사: `node tests/pure.mjs [v41의 src/parts/js/01-play.js 경로]` (경로를 주면 v41 원본 채점 함수와 대조한다), `python3 tests/play.py`, `python3 tests/art.py` (Playwright Chromium 필요)
- `tests/shots/`에는 마지막 자동 플레이 스크린샷이 있다. 외부 글꼴 없이 찍어서 글꼴은 대체 글꼴이다.
- `assets/`는 GPT 그림을 받을 자리. 지금은 비어 있고, 모든 그림은 코드로 그린다.

## 원화
그림 규격과 넣는 법은 `docs/ASSETS.md`. 그림이 없으면 코드 그림으로 돈다. `?art=0`이면 그림을 끈다.

## 테스트 훅
`window.__v50` — 자동 검증용. `adv(초)`로 시계를 앞당기고, `fill({total, wrong, sub, count, sel, boxOrder})`로 칸을 채운다. 화면 버튼은 테스트에서 실제로 누른다.

## 데이터 모양 (sdk3-naru)
```
{v:2, ng: 내공(년), eq:{hat,robe,sword,belt}, inv:[장비 id], school: kwae|jeong|sim|null,
 sch:{kwae:{dan,tr,goal}, jeong:{…}, sim:{…}},
 foes:{oneArm|blackHat|ferry: {met,tries,wins,firstWin,firstS,perfect,best,hist:[{t,win,score,grade,key}]}},  // first*·best 는 영구, hist 는 최근 12판
 unlock:{ferry:1},  // 한 번 열린 상대는 영구히
 master:{met}, solo:{n,best,firstS}, conq:0|1, next:null|bamboo|mount,
 games:[{t,mode,foe,sec,score,grade,time,acc,ind,win,cause,key,official}],  // 최근 80판
 day:"YYYY-MM-DD", seen:{intro}, opt:{reveal:0|1|2, strict:bool}}
```
풀던 판(sdk3-naru-game)은 문제·정답·기록(log)·메모·경과 시간을 그대로 담는다.

## v50.3 (원화 통합)
- `gallery.html`: 행장 도감(피팅룸). 모든 장비를 입어 볼 수 있고, 저장소를 쓰지 않아 실제 기록·보상과 무관하다.
- `python3 offline.py`: 원화를 넣은 독립 HTML 두 개(`naru-complete.html`, `naru-gallery.html`)를 만든다. 전달용이라 저장소에는 올리지 않는다.
- 검사: `tests/pure.mjs`, `tests/play.py`, `tests/art.py`, `tests/nav.py`(뒤로 가기), `tests/layout.py`·`tests/gallery.py`·`tests/local.py`(GPT 작성, 독립 HTML 기준).
- 변경과 다음 작업 목록: `docs/CHANGES.md`. 원화 방향: `docs/ART-DIRECTION.md`.
