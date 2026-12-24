import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { loadTower, createTower } from "../src/tower/index.js"; import { checkRules, checkManifest } from "../src/present/index.js"; import { prepareDuel } from "../src/duel/index.js"; import { memoryStore } from "../src/save/index.js";
import { setup, makeData, fid } from "../app/floors.js"; import { parseStory } from "../tools/build-app.mjs"; import { play } from "./helpers.mjs"; import { entryOf, addEntry, cleanLog, logText, KEEP } from "../app/log.js";
const T = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), read = p => fs.readFileSync(path.join(T, p), "utf8"), json = p => JSON.parse(read("data/ascent/" + p + ".json")), rows = json("floors");

test("100층: 모든 회차가 층 검사를 통과하고, 문제마다 상대가 정한 시각에 끝낸다", () => {
  const seen = new Set(), byPuzzle = new Map(rows.flatMap(r => r.deck.map(d => [d.z, d])));
  for (let turn = 0; turn < 12; turn++) { const { ok, errors, tower } = loadTower(makeData(rows, turn)); assert.ok(ok, JSON.stringify(errors.slice(0, 3))); assert.equal(tower.floors.length, 100);
    for (const f of tower.floors) { assert.equal(f.rounds.length, f.bestOf); for (const r of f.rounds) { assert.equal(r.rules.submissions, 1); assert.equal(r.rules.rivalProgress, r.mode === "race"); if (seen.has(r.puzzle)) continue; seen.add(r.puzzle); const d = prepareDuel(r); assert.ok(d.ok, f.id + d.code); assert.equal(Math.round(d.spec.par * d.spec.rival.pace), byPuzzle.get(r.puzzle).end); } } }
  assert.equal(seen.size, byPuzzle.size); assert.equal(seen.size, 1348);
});
test("그림·연출·이야기 데이터가 서로 맞는다", () => {
  const m = json("manifest"), s = json("presentation"), rules = json("rules"); assert.deepEqual(checkManifest(m), []); assert.deepEqual(checkRules(rules), []);
  for (const [k, x] of Object.entries(m.items)) assert.ok(fs.existsSync(path.join(T, "app", x.url)), k); assert.equal(fs.readdirSync(path.join(T, "app/img")).length, Object.keys(m.items).length, "쓰지 않는 그림");
  for (const r of rows) { const v = s[fid(r.f)]; assert.equal(v.name, r.name); assert.equal(v.region, r.region); for (const k of ["face", "scene", "win"]) assert.ok(m.items[v[k]], fid(r.f) + k); }
  const stage = read("app/stage.js"); for (const c of rules.flatMap(r => r.cues)) assert.ok(new RegExp(`\\b${c.id}\\b`).test(stage), "그릴 줄 모르는 지시 " + c.id);
  const story = parseStory(read("data/ascent/story.md")); assert.equal(story.length, 28); assert.ok(story.every(c => c[2].trim()));
});
test("문제 공급: 도전마다 다음 문제, 이어 하기는 저장된 문제, 입구에 보인 문제가 그대로 나온다", async () => {
  const store = memoryStore(), practiced = {}, open = () => setup(rows, { store, practiced: f => practiced[f] || 0 }); let g = open(); const used = [];
  for (let n = 0; n < 3; n++) { const want = g.upcoming(1, 0, false).z; assert.ok(g.tower.enter("f001").ok); const r = await g.tower.prepareRound(); assert.equal(r.spec.puzzle, want); used.push(want); g = open(); assert.equal((await g.tower.prepareRound()).spec.puzzle, want); g.tower.abandon(); }
  assert.equal(new Set(used).size, 3);
  g.tower.enter("f001"); const r = await g.tower.prepareRound(), a = g.tower.active(); assert.ok(g.tower.settleRound({ id: a.id, round: a.round, result: play(r.spec, true) }).firstClear);
  const prac = []; for (let n = 0; n < 2; n++) { const want = g.upcoming(1, 0, true).z; g.tower.enter("f001", { practice: true }); practiced[1] = (practiced[1] || 0) + 1; assert.equal((await g.tower.prepareRound()).spec.puzzle, want); prac.push(want); g.tower.abandon(); } assert.notEqual(prac[0], prac[1]);
  assert.equal(g.tower.floor("f001").tries, 4, "연습은 횟수에 남지 않는다"); assert.ok(store.keys().every(k => k.startsWith("twr1.")));
});
test("다른 탭이 먼저 도전했으면 그다음 문제가 나온다", async () => {
  const store = memoryStore(), a = setup(rows, { store }), b = setup(rows, { store }); a.tower.enter("f001"); b.tower.enter("f001"); assert.notEqual((await a.tower.prepareRound()).spec.puzzle, (await b.tower.prepareRound()).spec.puzzle);
});
test("공급이 잘못되면 도전 횟수를 쓰지 않고 거절한다", () => {
  const data = loadTower(makeData(rows.slice(0, 1))).tower; for (const bad of [null, [], [1, 2]]) { const t = createTower({ data, device: "d1", supply: () => bad }); assert.equal(t.enter("f001").code, "rounds"); assert.equal(t.floor("f001").tries, 0); assert.equal(t.active(), null); }
});
test("1층부터 100층까지 엔진으로 오른다", async () => {
  const { tower } = setup(rows, { store: memoryStore() }); let games = 0;
  for (const row of rows) { assert.ok(tower.enter(fid(row.f)).ok); while (tower.active()) { const r = await tower.prepareRound(), a = tower.active(), result = play(r.spec, true, { rate: r.spec.rival.pace * .5 }); assert.ok(result.win && !result.implausible, fid(row.f) + result.cause); assert.ok(tower.settleRound({ id: a.id, round: a.round, result }).ok); assert.equal(tower.settleRound({ id: a.id, round: a.round, result }).code, "stale"); games++; } }
  assert.equal(tower.summary().highest, 100); assert.equal(games, 112); assert.equal(Object.keys(tower.summary().wallet).length, 100);
});
test("최근 대결: 20판만 남기고, 예전 기록의 모르는 값은 짐작하지 않는다", () => {
  const result = { win: false, cause: "zones", endedAt: 301.26, total: 40, zones: { player: 4, rival: 5 } }, one = k => entryOf({ id: "dabc:" + k, at: k, floor: 20, turn: 2, round: 1, bestOf: 3, mode: "zone", result, rivalSec: 340 });
  assert.match(logText([one(1)]).text, /\n20,2,2\/3,구역전,패,구역 부족,301\.3,340,40,4:5,실전\n/); let log = []; for (let k = 0; k < 25; k++) log = addEntry(log, one(k)); assert.equal(log.length, KEEP); assert.equal(log[0].at, 24);
  const history = [{ id: "dabc:1", floor: "f020", no: 20, at: 1, outcome: "loss", cause: "zones", sec: null, points: [1, 2] }, { id: "dabc:0", floor: "f003", no: 3, at: 0, outcome: "loss", cause: "submit", sec: null, points: [0, 1] }], r = logText([one(1)], history); assert.equal(r.count, 2, "같은 도전을 두 번 세지 않는다"); assert.match(r.text, /\n3,-,-,-,패,오답,-,-,-,-,예전 기록\n/); assert.ok(!r.text.includes("dabc"));
  assert.deepEqual(cleanLog("x"), []); assert.deepEqual(cleanLog([null, { f: "1" }]), []);
});

test("난이도 분석: 문제 1,348개가 모두 논리로 풀리고, 표시된 난이도와 엔진 판정이 같다", async () => {
  const { analyzeAll, floorsOf } = await import("../tools/analyze-floors.mjs"), P = analyzeAll(), F = floorsOf(P); assert.equal(P.length, 1348); assert.ok(P.every(p => p.ok && p.plan && p.tier === p.label && p.blanks === p.box + p.line + p.naked)); assert.equal(F.length, 100); assert.ok(F.every(f => f.demand > 0));
});
test("배포용 빌드: 그림을 파일로 나누고, 코드에 그림 내용이 들어가지 않는다", async () => {
  const { buildApp } = await import("../tools/build-app.mjs"), { html, files } = buildApp({ web: true }), js = Object.keys(files).find(k => k.endsWith(".js")); assert.ok(html.includes(js) && html.length < 1e5); assert.ok(files[js].length < 1e6 && !files[js].includes("UklGR")); for (const k of new Set(files[js].match(/art\/[\w.-]+\.webp/g))) assert.ok(files[k], k);
});
