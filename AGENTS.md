# 작업 안내서 (AI 에이전트용)

이 저장소는 개인용 스도쿠 실력 향상 웹게임 "숫자 노트"예요. 무협 컨셉으로 상대를 꺾으며 성장하는 구조이고, https://sudokudk.netlify.app 에 배포돼 있어요.
작업을 시작하기 전에 이 문서를 끝까지 읽어 주세요.

## 1. 구조

```
index.html            ← 빌드 결과물 (직접 고치지 말 것)
build.py              ← src/parts/ 를 합쳐 index.html 을 만듦
sw.js                 ← 서비스 워커. CACHE 버전 문자열이 있음
config.js             ← Supabase 주소와 공개(publishable) 키. 비밀 키 아님
vendor/supabase.js    ← supabase-js UMD
manifest.webmanifest, icons/, netlify.toml
src/
  core.js             ← 스도쿠 엔진(SV): 생성, 풀이, 기법 판정. 거의 손대지 않음
  data.js             ← 레슨 예제, X-Wing 퍼즐 은행
  app2.html           ← 빌드 때 자동 생성되는 합본 (직접 고치지 말 것)
  parts/
    shell.html        ← <head>, <body> 마크업 전부. /*@CSS*/, /*@JS*/ 자리에 아래 파일이 들어감
    css/01-base.css   ← 기본 스타일 + 회사 모드(스프레드시트 위장) 스타일
    css/02-murim.css  ← 무협 화면 스타일. 대부분 `html.mr` 아래에만 적용
    js/00-base.js         상수, 난이도, 퍼즐 생성(genLevel), 저장, 보드 그리기
    js/01-play.js         실전 판: 입력, 점수(scoreGame), 끝났을 때(checkEnd), 결과(showResult)
    js/02-coach.js        풀이 로그(P.log), 수 분류(classify), 정체 분석(analyze)
    js/03-coach-deep.js   코치 리포트(openReport), 조언(prescriptions, advice)
    js/04-drill.js        60초 드릴 + 초식 시험(D.test)
    js/05-fx-growth.js    입력 연출(fxPlaced, inkSplash), 레이팅, 업적
    js/06-growth-view.js  옛 "나의 성장" 화면 (무협 모드에서는 안 씀)
    js/07-office-mode.js  회사 모드 켜고 끄기(applyOffice)
    js/08-pet-legacy.js   옛 캐릭터 "잉크 친구". 무협 모드에서는 숨김. petMeasure 는 아직 사용
    js/09-sync.js         Supabase 로그인과 기록 동기화
    js/10-office-sheet.js 업무 화면(스프레드시트 위장)
    js/11-learn.js        기법 배우기 레슨
    js/12-records.js      기록 화면(renderRec)
    js/13-murim-data.js   무협 데이터: 지역, 상대 15명, 장비, 경지, 초식, 판 끝난 뒤 처리(mrAfterGame)
    js/14-murim-draw.js   캔버스 그림: 인물(Fig), 지역 장면(mrScene), 초상(portrait), 대치 연출(mrVersus)
    js/15-murim-ui.js     무협 화면: 홈, 상대 고르기, 설정, 검객, 훈련, 한 수 찾기, 시험, 기록 상단, 실전 상대 띠, 결과
    js/16-tabs-keyboard.js 탭 전환(tab), 키보드, 시작 코드
```

JS 파일들은 하나의 `{ "use strict"; ... }` 블록 안에 순서대로 이어 붙여져요. 파일 번호 순서가 실행 순서예요. 모듈 시스템은 없고 전역 함수·상수를 서로 그대로 써요. 새 파일을 만들면 번호로 순서를 정해 주세요.

## 2. 빌드와 배포

1. `src/parts/` 아래 파일을 고친다.
2. `python3 build.py` 를 실행한다. `src/app2.html` 과 `index.html` 이 새로 만들어진다.
3. 배포할 변경이면 버전을 두 군데 올린다.
   - `sw.js` 의 `CACHE = "numnote-vNN"`
   - `src/parts/shell.html` 의 `<p class="ver">vNN</p>`
   (안 올리면 휴대폰에 새 버전이 안 뜸)
4. `python3 tests/smoke.py` 로 기본 동작을 확인한다 (Playwright 필요: `pip install playwright && playwright install chromium`).
5. main 에 바로 올리지 말고 브랜치에서 작업한 뒤 PR 을 올린다. Netlify 가 PR 마다 미리보기 주소를 만든다. 사람이 확인한 뒤 main 에 합치면 실제 사이트에 반영된다.

`index.html` 과 `src/app2.html` 은 빌드 결과물이라 커밋은 하되 직접 편집하지 않아요.

## 3. 꼭 지켜야 하는 게임 규칙

- **정답이 새면 안 돼요.** 실전(rated)에서는 숫자를 넣는 순간 맞았는지 틀렸는지 어떤 방식으로도 드러나면 안 돼요. 연출, 진행 줄, 소리, 진동 모두 "칸을 채웠는지"만 보고 움직여야 해요. 정답 여부는 판을 다 채운 뒤 채점하거나, 사용자가 점검을 눌렀을 때만 알려줘요.
- **스스로 고친 오답은 무료예요.** 판을 다 채웠을 때나 점검으로 드러난 오답(`P.rev`)만 감점해요. `P.mis` 는 풀이 중 넣었던 오답 전체 수라서 감점이나 격파 판정에 쓰면 안 돼요(코치 분석과 "무실수" 인장에만 사용).
- **스도쿠 규칙은 바꾸지 않아요.** 상대나 장비 때문에 퍼즐이 쉬워지거나, 칸이 사라지거나, 시간 제한이 생기는 식의 규칙은 넣지 않아요. 게임 요소는 판 바깥(상대, 보상, 기록, 연출)에서만 만들어요.
- **판 흔들림, 날아다니는 숫자, 매 입력마다 긴 연출은 금지예요.** 일반 연출은 다음 입력을 절대 막지 않아요(입력 연출 120ms 이내).
- **회사 모드는 항상 살아 있어야 해요.** `opts.office` 가 켜지면 `html.mr` 클래스가 빠지고 스프레드시트 위장 화면이 나와요. 무협 연출, 팝업, 토스트가 회사 모드에서 보이면 안 돼요. ` 키로 업무 화면 전환.
- **자유 연습(P.casual)** 판은 기록, 내공, 상대, 레이팅 어디에도 반영하지 않아요.

## 4. 글과 디자인 원칙

- 화면 글은 전부 한국어. **한자는 한 글자도 쓰지 않아요.**
- **오그라드는 대사나 과장된 무협 문구 금지.** 상대 이름, 조건, 숫자처럼 정보 위주로 짧게 써요. "칼을 거뒀다", "강호를 평정했다" 같은 문장은 쓰지 않아요.
- AI가 쓴 티 나는 문장 금지: 과한 감탄, "~해 보세요!" 남발, 이모지 금지.
- 측정한 사실과 해석을 구분해요. 한 판만 보고 "당신은 8이 약하다" 같은 단정은 하지 않아요. 여러 판에서 반복될 때만 약점이라고 불러요.
- 조사는 `josa(단어, "을", "를")` 같은 도우미를 써요. "크로스해칭로" 같은 오류가 나지 않게.
- 색: 바탕 `#0E0F12`, 표면 `#18191D`, 선 `#303036`, 글자 `#E2DBCF`, 보조 글자 `#AAA59D`, 붉은 인장 `#8D3931`, 밝은 붉은색 `#D18471`. 붉은색 하나만 강조로 쓰고 쨍한 색은 쓰지 않아요. 실전 판 안에서는 기능용 저채도 색(선택 칸 청회색 등)을 허용해요.
- 글꼴: 제목·상대 이름·숫자판은 본명조(Noto Serif KR), 나머지는 프리텐다드.
- 무협 화면 스타일은 `html.mr` 아래에만 적용해서 회사 모드를 깨지 않게 해요.

## 5. 데이터

- 모든 저장은 `localStorage` 의 `sdk2-` 접두사 키예요. `ST.get(k)` / `ST.set(k,v)` 로 다뤄요. `ST.set` 은 동기화 예약도 같이 해요.
- 주요 키: `sdk2-opts`(설정), `sdk2-game`(진행 중인 판), `sdk2-rec`(옛 기록·레이팅), `sdk2-mr`(무협 진행), `sdk2-learned`(배운 레슨), `sdk2-lastReport`(마지막 판 로그).
- `sdk2-mr` 구조(v:2): `ng`(내공 년. 무협 기준에 맞춰 이류 15년, 일류 30년, 절정 1갑자, 초절정 2갑자, 화경 3갑자, 현경 5갑자. 판당 대략 3~8년), `rank`(경지 0~6), `f`(상대별 `{s:인장 0~3, n:도전 수, best, at, lose}`), `eq`/`inv`(장비), `games`(최근 판 요약, 최신이 앞), `miss`(놓친 수 복습 목록), `tech`(초식 시험 기록), `days`(수련 일지), `shield`, `sel`, `name`.
- **구조를 바꾸면 `mrLoad()` 에 이전 버전을 옮기는 코드를 꼭 넣어요.** 기록은 Supabase 에도 동기화되기 때문에, 옛 구조의 데이터가 서버에서 내려올 수 있어요.
- `config.js` 의 키는 공개용(publishable) 키예요. 그 외 비밀 키(`service_role`, `sb_secret_`)는 절대 저장소에 넣지 않아요.

## 6. 확인 방법

- `python3 tests/smoke.py`: 홈 표시, 비무 시작, 판 자동 완주, 결과 화면, 회사 모드 전환까지 확인하고 페이지 오류가 있으면 실패해요.
- 화면을 바꿨다면 390×844(휴대폰)와 1280×800(데스크톱) 두 크기에서 스크린샷으로 직접 확인해요.
- 자동 입력 테스트는 "너무 빠른 판"으로 판정될 수 있어요. 그 판정 자체를 테스트할 때가 아니면 입력 사이에 0.8초 이상 간격을 두세요.
