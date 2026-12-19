# v53 (GPT 원화·연출 시안 + Claude 통합)

GPT가 만든 원화 40장과 비무 연출 시안(`naru53.js`, `naru53.css`)을 검토해 넣은 판이다. 고친 점과 검사는 `QA-v53.md`에 있다. 판정·점수·내공·저장 코드는 v52.1과 같다.
- 원화:
  - 손님 8명 승패 전신(상대 자신의 승패 기준)
  - 12명 전용 초상
  - 외팔 검객·검은 삿갓·나루의 주인·사부의 집중·우세·열세 표정
- 판 도중 연출(`src/ui/95-duelfx.js`):
  - 상대 표정은 순간 선두를 따라간다. 0.6초 동안 같은 상태일 때만 바꾼다.
  - 마지막 10칸과 4 대 4부터는 집중 표정으로 고정한다.
  - 시작·마지막 10칸·4 대 4·다섯째 구역에 머리줄 아래 가는 선을 긋는다.
  - 판 위와 숫자판에는 아무것도 올리지 않는다.
- 결과 화면:
  - 판정 → 인장 → 결정적 사건 → 보상 순서로 보인다. 버튼은 바로 누를 수 있고, 한 번 누르면 연출을 건너뛴다.
  - 첫 승리와 완승은 보상 묶음을 강조한다.
- 추월전 승리 제목을 "…를 따라잡았다"에서 "…를 이겼다"로 바꿨다. 실제 추월 여부는 결정적 사건 문장이 말한다.
- 승·패 전용 자세가 있으면 대체 효과(회색·기울임)를 쓰지 않는다.
- 판 도중 알림의 이름 중복("외팔 검객외팔 검객이 앞질렀다")을 고쳤다. v52부터 있던 버그다.

---

# v52.1 (Claude)

v52 원화 통합판을 바탕으로 GPT 검토 4건을 고쳤다. 검사와 재현 결과는 `QA-v52.1.md`에 있다. v53 준비 문서는 `DESIGN-v53.md`, `GAMEPLAY-DATA-v53.md`, `ANIMATION-SPEC-v53.md`, `ART-REQUESTS-v53.md`다.
- 같은 판 반복(방문록 재대결, 진 손님 대기 판 재도전)은 완주·점수·오늘 첫 판 내공을 주지 않는다.
  - 오늘 첫 판 보너스도 소비하지 않는다.
  - 기록과 완승 인장은 남는다.
  - 문파 목표 판 수에 넣지 않는다.
- 결과 화면의 근거 없는 원인 문장을 지웠다.
  - 새 경기 분석 모듈 `MATCH`를 넣었다. 실제 기록으로 선두, 역전, 구역, 결정 시각을 계산한다.
  - 결과 화면에 "결정적 사건" 한 줄을 보인다.
- 완승 정의를 하나로 통일했다: 이기고, 틀린 숫자를 한 번도 놓지 않음(직접 고친 것 포함).
  - 준비 화면은 승리 조건과 완승 조건을 나눠 보인다.
  - 결과 화면은 완승이 아닌 이유를 보인다.
  - 방문록은 모자란 조건을 보인다.
- 설명문을 실제 보상과 맞췄다: 심화·시험 재도전, 손님 재대결.
- `S.games`:
  - 손님·시험 판의 승패를 기록한다(전에는 null).
  - 분석 요약 `m`과 같은 판 표시 `same`을 남긴다.
- v53 준비(화면 변화 없음):
  - 판 도중 사건 알림 `naru:duel`
  - 전용 초상 폴백 `fig/{who}-av[-{mood}].webp`

---

# v52 (Claude)

v51.1을 바탕으로 GPT 검토 8개 항목을 반영해 만든 판. 설계와 구현 결과는 `V52-CONTENT.md`, 검사 결과는 `QA-v52.md`, 원화 경로는 `ART-REQUESTS-v52.md`.

- v52-a: 조건 엔진(메모 없이·고치기·시작 줄·숫자 봉인·구역 지정·완벽), 비무 생성 공통 함수, 외팔 검객 심화 1~3단, 판 저장(별도 키)
- v52-b: 검은 삿갓·나루의 주인 심화 1~3단 (구역 고르기·선포·비공개, 봉인 숫자)
- v52-c: 오늘의 방문객 8명(퍼즐 400판 사전 검증, 대기 규칙), 방문록 8칸, 방문록 차림
- v52-d: 그때의 나와 대결(막혔던 순간 비교)
- v52-e: 문파별 사범 시험(쾌검 추월·정검 완벽·심검 국면 비무)
- 새 비무는 모두 공식 기록 밖. 스도쿠 규칙과 점수는 v41 그대로.

---

# v51.1 (Claude · 게임 코드 변경 없음)

GPT 구역전 검산(`v51-zone-audit`) 반영.
- `tests/balance.mjs`: 중반 상황을 "각자 완성한 구역 수"가 아니라 게임과 같은 `VERDICT.replay` + `VERDICT.zoneLive` 소유로 계산. 전체 역전·열세 중 역전·5:4/4:5·실제 4:4 도달·4:4 유지·다섯째 구역 시각·결정 구역 시각 차이를 따로 보고. 결과 `docs/qa/balance-fixed40.md`, `balance-new200.md`.
- v51 보고서의 "역전 2%"는 잘못된 집계였다. 다섯 구역 승리 규칙은 유지, 7칸 우세 규칙은 보류.
- `tests/pure.mjs`: 고정 퍼즐 6번(가까운 칸부터) 소유 회귀 사례 추가 — 단순 집계 3:3, 실제 화면 1:2.
- 원화: 검은 삿갓 전신 4장은 있고 쓰이고 있음을 확인. `tests/art.py`(가짜 그림 대체 검사)를 실제 상태로 잘못 읽었던 것. 실제 원화 검사 `tests/art_real.py` 추가.
- 문서: v52 설계·구현 계획(`V52-CONTENT.md`), 원화 현황(`ART-REQUESTS-v51.md`)과 v52 요청(`ART-REQUESTS-v52.md`).

---

# v51 (Claude)

GPT의 v50.4 플레이 검토를 바탕으로 만든 판. 원화·엔진·세계관은 v50.4 그대로다. 자세한 내용과 완료 현황은 `DESIGN-v51.md`.

- A: 연속 수련(반복 답 수법 차단), 알림이 버튼을 가리지 않음, 준비·판·결과 시간 통일, 결과 화면에서 승패·점수·문파 목표 분리, 구역전 회귀 검사와 밸런스 시뮬레이션 분리
- B: 결과의 상황별 다음 행동, 판 위 상반신 초상과 추월·구역 연출, 나루의 주인 목표 구역 성향, 복기 비무
- C: 문파별 첫 경험, 입문 장면, 경지·승급 장면, 잠긴 차림 안내
- D: 지도·준비·결과·문파·행장 화면 재구성, 처음 보이는 글 24~79% 줄임

---

# v50.4 통합 (Claude 검토)

GPT 두 번째 원화판(v50.3 기반)을 src·assets 단위로 합쳤다. 차림 13벌·소급 해금·명패·전용 자세·지도 움직임·행장 개편·보상 카드·공개 빌드의 자동 입력 제거는 그대로 살렸다.

## 고친 것
1. **PC 지도 물결 잔광이 정보 패널 밑에 깔려 안 보이던 문제** (`src/ui/01-inkfx.js`): PC 물결 좌표가 그림 오른쪽 68~91%라 오른쪽 34%를 덮는 패널 아래로 들어갔다. 패널 왼쪽 강줄기(35~46%)와 배 옆 수면(74~86%)으로 옮겼다.
2. **명패 앞 기호 제거** (`src/css/app.css`): 〰 ◇ ◎ 기호가 붙어 있었다. 글자 자체를 꾸미는 기호는 빼고 테두리와 색만 남겼다.
3. **검사 정리**: `tests/art.py`의 평면 장비 겹침 검사를 "겹침은 폐기됨" 검사로 바꿨다. 이전 판과의 저장본 왕복 검사 `tests/compat.py`를 새로 만들었다.

## 그대로 둔 것 (판단 근거)
- 수면 위 갈대는 SVG 선이라 원화가 아니다. 짙은 먹색이고 반투명이라 그림과 크게 다투지 않아 유지했다. 거슬리면 원화 레이어로 바꿀 대상이다.
- 새 차림 12벌은 자세가 한 장뿐이라 대치·승리·패배에서 같은 그림에 명암만 바뀐다(설계대로).

---

# v50.3 통합 (Claude 검토)

GPT 원화판(v50.2 기반)을 src·assets 단위로 합쳤다. 저장소 루트에 덮어쓰지 않았고, 저장 키는 원래 `sdk3-naru`를 유지했다(원화판의 `sdk3-artdemo`는 쓰지 않는다). v41 `sdk2-*`는 건드리지 않는다.

## 받아들인 것
- 원화 46장(인물 5, 장소 4, 문파 3, 갈림길 2, 장면 2, 지역 모바일·PC, 장비 아이콘·겹침 SVG), PC 지도 배치 계산(좁은 창은 모바일 그림을 세로로), 첫 화면·정복·갈림길 그림 배경, 문파 그림, 승리 인장 효과, 패배 시 인물 흑백.
- build.py의 SVG 목록 포함, offline.py(독립 HTML), gallery.html(도감), tests/layout.py·gallery.py·local.py.

## 고친 것
1. **옷 겹침(wear) 끔**: 1차 장비 SVG는 평면 도형이라 칠한 인물 위에서 화풍이 크게 어긋난다(옷이 앞치마 모양 평면, 매듭이 기호처럼 보이고, 새 삿갓·검 밑에 원래 삿갓·검이 그대로 보임). 칠한 장비 레이어가 오기 전까지 게임 인물에는 입히지 않는다. `manifest.wear.on`(기본 false) 또는 주소 `?wear=1`로 켜서 비교할 수 있다. 도감은 그대로 모든 조합을 보여 주되 "평면 시안"이라고 적었다.
2. 저장 키 `sdk3-artdemo` → `sdk3-naru`로 되돌림(v50.2 진행 유지).
3. 주인공 원화 1024×1536 → 512×768(다른 인물과 같은 크기, 336KB → 84KB).
4. 정복 뒤 오른쪽 목록에서 선착장과 갈림길이 둘 다 "지금 갈 곳"으로 뜨던 것.
5. PC 원화 위 지역 설명 글이 그림과 겹쳐 읽기 어려워 원화가 있을 땐 숨김. 추천 이름표의 ◆ 기호 제거.
6. 휴대폰 뒤로 가기: 지역 화면 위에 한 칸만 쌓아 뒤로 가면 지역 화면으로, 판 중이면 그만둘지 묻는다(tests/nav.py).
7. 행장 화면에 도감 링크(입어 본 것은 기록에 남지 않음). 장비 원화가 아직 없다는 사실을 한 줄로 적음.

## 다음 작업 목록 (그림이 필요해 기존 그림 유지)
- 칠한 장비 레이어: 주인공 기본 원화와 같은 캔버스에 맞춘 삿갓 4·옷 4·검 4·허리 4. 기본 원화에서 삿갓과 검을 뺀 '맨몸' 원화가 함께 필요하다(지금 원화는 해진 삿갓·철검이 그려져 있어 바꿔 입히면 겹친다).
- 대치·승리·패배 전용 자세(지금은 idle 공통 원화를 재사용, 패배는 흑백 처리).
- 강물·등불·앞풀 분리 레이어(지금은 합성 한 장이라 움직임 없음).
- 첫 화면·정복 장면 그림이 768×512라 큰 PC 화면에서 약간 흐림. 1600px 이상 판이 있으면 좋다.

---

# v50.2에서 달라진 파일

웹 배포는 src와 assets를 병합한 뒤 다시 빌드한다. 독립 파일은 전달용으로만 사용한다.

- 추가 CLAUDE-INSTRUCTIONS.md
- 수정 README.md
- 추가 assets/fig/blackHat-idle.webp
- 추가 assets/fig/ferry-idle.webp
- 추가 assets/fig/master-idle.webp
- 추가 assets/fig/me-idle.webp
- 추가 assets/fig/oneArm-idle.webp
- 추가 assets/fork/bamboo.webp
- 추가 assets/fork/mount.webp
- 수정 assets/index.json
- 추가 assets/item/b_jade.svg
- 추가 assets/item/b_knot.svg
- 추가 assets/item/b_none.svg
- 추가 assets/item/b_sash.svg
- 추가 assets/item/h_bamboo.svg
- 추가 assets/item/h_black.svg
- 추가 assets/item/h_torn.svg
- 추가 assets/item/h_veil.svg
- 추가 assets/item/r_layer.svg
- 추가 assets/item/r_long.svg
- 추가 assets/item/r_red.svg
- 추가 assets/item/r_short.svg
- 추가 assets/item/s_dark.svg
- 추가 assets/item/s_iron.svg
- 추가 assets/item/s_long.svg
- 추가 assets/item/s_twin.svg
- 추가 assets/place/back.webp
- 추가 assets/place/bank.webp
- 추가 assets/place/hall.webp
- 추가 assets/place/pier.webp
- 추가 assets/region/naru/w-sky.webp
- 추가 assets/scene/cross.webp
- 추가 assets/scene/intro.webp
- 추가 assets/school/jeong.webp
- 추가 assets/school/kwae.webp
- 추가 assets/school/sim.webp
- 추가 assets/wear/belt-b_jade-idle.svg
- 추가 assets/wear/belt-b_knot-idle.svg
- 추가 assets/wear/belt-b_sash-idle.svg
- 추가 assets/wear/hat-h_bamboo-idle.svg
- 추가 assets/wear/hat-h_black-idle.svg
- 추가 assets/wear/hat-h_veil-idle.svg
- 추가 assets/wear/robe-r_layer-idle.svg
- 추가 assets/wear/robe-r_long-idle.svg
- 추가 assets/wear/robe-r_red-idle.svg
- 추가 assets/wear/sword-s_dark-idle.svg
- 추가 assets/wear/sword-s_long-idle.svg
- 추가 assets/wear/sword-s_twin-idle.svg
- 수정 build.py
- 추가 gallery.html
- 수정 index.html
- 추가 layers.cjs
- 추가 naru-complete.html
- 추가 naru-gallery.html
- 추가 offline.py
- 수정 src/art/art.js
- 수정 src/art/manifest.js
- 수정 src/css/app.css
- 수정 src/save/store.js
- 수정 src/ui/40-result.js
- 수정 src/ui/50-train.js
- 수정 src/ui/60-gear-conq-misc.js
- 추가 tests/gallery.py
- 추가 tests/layout.py
- 추가 tests/local.py
