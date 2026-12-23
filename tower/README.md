# 마탑 스도쿠 엔진 (tower-rebuild)

마탑을 오르는 스도쿠 RPG 의 화면 없는 기술 기반. 기존 게임(`src/`, `index.html`)과 따로 있고, 운영 빌드에 들어가지 않는다.
그림·세계관·층 구성·밸런스는 정하지 않았다. `data/dev/` 는 검증용 임시 데이터다.

| 하려는 일 | 볼 곳 |
|---|---|
| 화면·층 데이터·연출을 만든다 | [docs/INTERFACE.md](docs/INTERFACE.md) |
| 구조와 설계 이유 | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| 기존 게임을 조사한 결과 | [docs/AUDIT.md](docs/AUDIT.md) |
| 저장·동기화, 서버에 적용할 SQL | [docs/SAVE-SYNC.md](docs/SAVE-SYNC.md) |
| DOM·Canvas·PixiJS 비교 | [docs/RENDERING.md](docs/RENDERING.md) |
| 검사와 결과 | [docs/TEST-RESULTS.md](docs/TEST-RESULTS.md) |
| 남은 일과 결정할 것 | [docs/NEXT.md](docs/NEXT.md) |

```sh
node --test tower/tests/*.test.mjs     # 엔진 검사
node tower/tools/quickstart.mjs        # 엔진을 잇는 가장 짧은 예
node tower/tools/bundle.mjs            # 검증 도구 → tower/dist/tower-dev.html (더블클릭으로 열림)
python3 tower/tests/harness.py         # 검증 도구를 브라우저에서 검사 (Playwright 필요)
tower/tools/sql-check.sh               # SQL 을 로컬 PostgreSQL 에서 검사
```

Node 22 에서 확인했다. 설치할 패키지는 없다.
