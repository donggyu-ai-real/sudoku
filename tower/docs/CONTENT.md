# 콘텐츠 판 나누기

옛 이야기와 새 이야기가 한 화면에 섞이지 않도록 판을 나눴다. 게임 하나를 묶을 때 판은 **하나만** 들어간다. 다른 판의 글은 파일 안에도 없다.

| | 구버전 `old` | 신규 `new` |
|---|---|---|
| 여행 수첩 이야기(28편) | 있음 | 없음 |
| 장면(`data/ch1/scenes.json`) | 없음 | 있음 |
| 전리품·방·도감·루미의 마법·대결 | 있음 | 있음 |
| 끝 화면의 글 | 옛 글 | 새 글(지금은 "임시") |
| 본 장면 기록 | `settings.story` | `settings.stories.v2` |

지금 기본값은 `old` 다. 최종 원고가 오기 전까지 "(임시)" 장면은 게임에 나오지 않는다.

```sh
node tower/tools/build-app.mjs                 # 기본 판 → dist/sky-tower.html
node tower/tools/build-app.mjs --content=new   # 신규 판 → dist/sky-tower-new.html
node tower/tools/build-app.mjs --chapter=tower/private/폴더 --out=파일.html   # 공개하지 않은 1장 데이터로 묶은 신규 판
```

## 바꾸는 순서

1. 받은 자료를 `tower/private/` 에 둔다. git 이 무시하는 폴더다. `node tower/tools/dev-pages.mjs viewer tower/private/폴더` 로 먼저 본다.
2. 공개해도 되는 최종 장면·그림만 `data/ch1/`, `app/ch1/` 로 옮긴다. 공개 저장소에 넣는 순간 누구나 읽을 수 있다. 아직 숨기고 싶은 층의 원고는 넣지 않는다.
3. `data/content.json` 의 `new.ending` 을 최종 글로 바꾼다.
4. `use` 를 `new` 로 바꾼다. 문제가 있으면 `old` 로 되돌린다.

## 지켜지는 것

- 옛 판의 본 기록·수첩 진행은 지우지도 바꾸지도 않는다. 새 판의 기록은 다른 칸에 쌓이고, 판을 오가도 서로 건드리지 않는다. 층 돌파·전리품·횟수는 두 판이 같이 쓴다.
- 임시 장면을 봤던 사람도 새 판의 같은 이름 장면을 처음부터 본다.
- `old` 에 장면을 켜거나 `new` 에 옛 수첩을 넣으면 묶는 도구가 멈춘다.
- 루미의 도움을 받았는지는 기록에만 남는다. 어느 판에서도 이야기·끝 화면이 달라지지 않는다.
- 최종 원고를 크게 고쳐 모두에게 다시 보여 주고 싶으면 `record` 를 `v3` 처럼 새 이름으로 바꾼다.
