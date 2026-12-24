# 마탑 스도쿠 엔진 (tower-rebuild)

마탑을 오르는 스도쿠 RPG 의 기술 기반(`src/`)과 그 위의 100층 게임(`app/`). 기존 게임(`src/`, `index.html`)과 따로 있고, 운영 빌드에 들어가지 않는다.
`data/ascent/` 가 실제 100층, `data/dev/` 는 검증용 임시 데이터다.

| 하려는 일 | 볼 곳 |
|---|---|
| 콘텐츠 판(옛 이야기·새 이야기) 나누기 / 옛 콘텐츠가 있는 곳 | [CONTENT](docs/CONTENT.md) · [CANON-CONFLICTS](docs/CANON-CONFLICTS.md) |
| 100층 게임의 구성·고친 점·밸런스 | [docs/ASCENT.md](docs/ASCENT.md) |
| 화면·층 데이터·연출을 만든다 | [docs/INTERFACE.md](docs/INTERFACE.md) |
| 구조와 설계 이유 | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| 기존 게임을 조사한 결과 | [docs/AUDIT.md](docs/AUDIT.md) |
| 저장·동기화, 서버에 적용할 SQL | [docs/SAVE-SYNC.md](docs/SAVE-SYNC.md) |
| DOM·Canvas·PixiJS 비교 | [docs/RENDERING.md](docs/RENDERING.md) |
| 1장(1~10층) 장면·원화·전리품과 방·루미의 마법 | [SCENE-INTERFACE](docs/SCENE-INTERFACE.md) · [ART-SPEC-CH1](docs/ART-SPEC-CH1.md) · [COLLECTION-INTERFACE](docs/COLLECTION-INTERFACE.md) · [LUMI-MAGIC](docs/LUMI-MAGIC.md) |
| 난이도 분석 / 성능·배포용 빌드 / 원화·장면 제약 | [difficulty](docs/difficulty/README.md) · [PERFORMANCE](docs/PERFORMANCE.md) · [GPT-NOTES](docs/GPT-NOTES.md) |
| 수직 지도 시제품 / 아트·장면 검수 도구 | [MAP-INTERFACE](docs/MAP-INTERFACE.md) · `tools/dev-pages.mjs` |
| 검사와 결과 | [docs/TEST-RESULTS.md](docs/TEST-RESULTS.md) |
| 남은 일과 결정할 것 | [docs/NEXT.md](docs/NEXT.md) |

```sh
node --test tower/tests/*.test.mjs     # 엔진 검사
node tower/tools/build-app.mjs         # 100층 게임 → tower/dist/sky-tower.html (더블클릭으로 열림)
node tower/tests/app.mjs               # 100층 게임을 브라우저에서 검사 (Playwright 필요)
node tower/tools/dev-pages.mjs          # 지도 시제품·검수 도구 → tower/dist/ (게임에는 들어가지 않는다)
node tower/tests/art.mjs               # 표현·콘텐츠 판·지도·검수 도구를 브라우저에서 검사
node tower/tools/quickstart.mjs        # 엔진을 잇는 가장 짧은 예
node tower/tools/bundle.mjs            # 검증 도구 → tower/dist/tower-dev.html (더블클릭으로 열림)
python3 tower/tests/harness.py         # 검증 도구를 브라우저에서 검사 (Playwright 필요)
tower/tools/sql-check.sh               # SQL 을 로컬 PostgreSQL 에서 검사
```

Node 22 에서 확인했다. 설치할 패키지는 없다.
