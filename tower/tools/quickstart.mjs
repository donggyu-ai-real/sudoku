/* 엔진을 잇는 가장 짧은 예: node tower/tools/quickstart.mjs
   실제 화면은 manualClock 대신 {now: () => performance.now()} 를 쓰고 requestAnimationFrame 마다 tick 과 frame 을 부른다. */
import fs from "node:fs";
import { manualClock } from "../src/core/clock.js";
import { loadTower, createTower } from "../src/tower/index.js";
import { createDuel, openReplay } from "../src/duel/index.js";
import { createRepo, memoryStore } from "../src/save/index.js";
import { createPresenter, recorderRenderer } from "../src/present/index.js";
import { solve, parseGrid } from "../src/sudoku/index.js";

const json = p => JSON.parse(fs.readFileSync(new URL(p, import.meta.url)));
const { tower: data, errors } = loadTower(json("../data/dev/tower.dev.json")); if (errors.length) throw new Error(JSON.stringify(errors));

// 1. 저장소를 열고 진행을 불러온다 (브라우저에서는 browserStore())
const repo = createRepo({ store: memoryStore() }), saved = repo.load();
const tower = createTower({ data, device: saved.device, progress: saved.progress, active: saved.active, save: repo.save, latest: () => { repo.refresh(); return repo.progress; } });
repo.on(e => { if (e.type === "progress.merged" || e.type === "progress.replaced") tower.adopt(e.progress); });

// 2. 연출을 잇는다. 그림 대신 적기만 하는 렌더러
const clock = manualClock(), stage = createPresenter({ ...json("../data/dev/present.dev.json"), renderer: recorderRenderer(), now: clock.now, audio: { play: id => console.log("  소리", id), music() { } } });
tower.on(stage.handle); tower.on(e => console.log("마탑", e.type));

// 3. 입장 → 준비 → 경기
tower.enter("f001"); const { spec, saved: half } = await tower.prepareRound(), { id, round } = tower.active();
const duel = createDuel({ spec, now: clock.now, saved: half }); duel.on(stage.handle); duel.start();

// 4. 입력. 여기서는 정답을 따로 풀어 넣는다
const answer = solve(parseGrid(spec.puzzle)); duel.view().board.forEach((v, i) => { if (!v) { clock.advance(3000); duel.tick(); duel.place(i, answer[i]); stage.frame(); } });
tower.keep(duel.snapshot());               // 몇 초마다, 그리고 화면을 떠날 때
duel.submit();

// 5. 정산
const r = duel.result(), s = tower.settleRound({ id, round, result: r });
console.log("결과", { win: r.win, sec: r.sec, score: r.score.total }, "정산", { outcome: s.outcome, firstClear: s.firstClear, rewards: s.rewards });
console.log("2층 해금", tower.floor("f002").unlocked, "· 다시 보기", openReplay(duel.record()).duration, "초");
