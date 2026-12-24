# 작업 안내서 (AI 에이전트용) · v54

개인용 무협 스도쿠 게임 "강호록 · 나루터 객잔". v53 을 본편으로 두고 v41(숫자 노트)의 자유 스도쿠·기법·드릴·코치·통계·동기화·회사 모드·설정을 옮긴 정식 출시 후보가 v54, 그 최종 손질판이 v54.1 이다 (docs/v54/CHANGES-v54.1.md).
작업 방식(검사 범위, 화면 확인, 결과물, 보고)은 WORKFLOW.md 를 따른다.

## 지켜야 할 것

- main 병합과 운영 배포는 사용자가 요청할 때만 한다.
- v41 저장 키(sdk2-*)는 지우지 않고 형식을 바꾸지 않는다. v41 로 되돌려도 그대로 읽혀야 한다. sdk2-fresh31 은 늘 "1".
- Supabase 비밀 키(service_role, sb_secret_)는 쓰지 않는다. config.js 의 publishable 키만 쓴다. 표·정책 변경은 SQL 을 만들어 사용자에게 요청한다.
- 비무 규칙(도움 없음·정답 비노출·점수 계산 src/engine/rules.js)과 저장 형식은 바꿀 때 관련 검사를 모두 돌린다.

## 마탑 재구축 (tower-rebuild 브랜치)

무협 세계관과 화면은 폐기 예정이고, 마탑을 오르는 스도쿠 RPG 로 다시 만든다. 새 코드는 모두 `tower/` 에 있다. 시작은 tower/README.md, 화면을 만들 때는 tower/docs/INTERFACE.md.

- 저장소가 공개다. 작가용 세계관 기준서·결말·핵심 반전·미공개 인물 설정은 커밋하지 않는다(커밋 글·PR·주석도 같다). 받은 자료는 git 이 무시하는 `tower/private/` 에 둔다.
- 이야기·대사는 사용자가 준 최종 원고로만 넣고 지어내지 않는다. `data/ascent/story.md` 는 옛 이야기라 근거로 쓰지 않는다. 옛것과 새것을 나누는 방법은 tower/docs/CONTENT.md.
- 기존 `src/` 는 고치지 않는다. 새 엔진 검사가 기존 결과와 비교하는 기준이다.
- 새 게임은 저장 키 `twr1.` 만 쓴다. 기존 키와 표(saves, naru_saves)에는 쓰지 않는다. 표 `tower_saves` 는 아직 서버에 없다(tower/docs/SAVE-SYNC.md).
- 경기 중에는 정답 여부와 상대가 놓은 칸·숫자를 화면·사건·저장본에 넣지 않는다.
- 엔진에 문장·화면·Math.random 을 넣지 않는다. `node --test tower/tests/*.test.mjs` 가 확인한다.
- `release.py` 의 목록에 tower/ 를 넣는 것은 새 게임을 공개하기로 한 뒤에 한다.

## 구조

```
src/shell.html         <head>/<body> 틀, 서비스 워커 등록
src/css/app.css        전체 스타일 (v54 부분은 'v54' 주석이 붙은 구획)
src/engine/            스도쿠 엔진(core.js) · 점수(rules.js)
src/save/store.js      강호 진행 저장(sdk3-naru)
src/save/legacy.js     LEG: v41 기록(sdk2-*) 읽기·쓰기, 레이팅, 설정, 백업, 내보내기/가져오기
src/free/coach.js      COACH: v41 풀이 분석·조언(순수 함수), v53 비무 기록 → 분석 변환, 약점 판정
src/legacy/v41data.js  v41 레슨 예제 · X-Wing 문제 은행
src/duel/ world/ draw/ art/   v53 비무·세계·그림
src/ui/
  00-base.js  화면 전환(UI.show), 시트, 토스트
  02-sfx.js   소리
  08-nav.js   하단 메뉴 4칸(강호·수련·행장·기록), 오른쪽 위 설정 버튼, 수련·행장 허브
  10~62       v53 화면(지도·장소·비무·결과·수련·시험·차림·방문록)
  70-free.js  자유 스도쿠(실전·자유 연습)
  72-report.js 코치 분석
  74-learn.js 기법 배우기
  76-drill.js 60초 드릴
  78-weak.js  약점 복습(+복기 비무)
  80-stats.js 기록 허브: 실력 통계·비무 전적·코치 분석·과거의 나·풀이 기록
  85-sync.js  Supabase 동기화(saves: sdk2, naru_saves: sdk3)
  87-office.js 회사 모드(스프레드시트 위장)
  88-settings.js 설정
  90-main.js  시작, 뒤로 가기, 검사용 훅(qa.html 에만)
  95-duelfx.js 비무 연출
sw.js, manifest.webmanifest   설치형 웹앱
build.py → index.html, assets/index.json(그림별 해시)
release.py → release/ (Netlify 가 공개하는 폴더)
qa.py → qa.html(검사용), offline.py → naru-complete.html · naru-gallery.html(독립 실행)
```

## 빌드 · 검사

```sh
python3 build.py && python3 qa.py
node --check <(python3 -c "import re;print('\n'.join(re.findall(r'<script>(.*?)</script>',open('index.html').read(),re.S)))")
python3 tests/v54.py          # v54 이식 기능
python3 tests/v541.py         # v54.1 기록 기준·진행·문구
python3 tests/sync.py         # 동기화(가짜 Supabase)
python3 tests/pwa.py /path/v41 # 설치 앱 갱신·오프라인
```

전체 목록과 마지막 결과는 docs/v54/QA-v54.md.

## 문서

- docs/v54/PORT-TABLE.md  v41 기능 이식표, 설정 충돌, 저장 키
- docs/v54/DEPLOY.md      운영 전환·되돌리기·배포 구조
- docs/v54/BACKUP.md      백업·복구
- docs/v54/SUPABASE-naru_saves.sql  사용자가 한 번 실행할 SQL
- docs/ 의 v50~v53 문서는 원화·연출·데이터 설계 기록
