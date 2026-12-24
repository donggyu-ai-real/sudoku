import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import * as D from "../src/duel/index.js"; import * as S from "../src/sudoku/index.js"; import * as P from "../src/tower/progress.js"; import { createTower, loadTower } from "../src/tower/index.js"; import { createRepo, memoryStore } from "../src/save/index.js"; import { manualClock } from "../src/core/clock.js"; import { setup, fid } from "../app/floors.js"; import { play } from "./helpers.mjs"; import { entryOf, logText } from "../app/log.js"; import { exclusive } from "../app/lock.js"; import { practiceTurn } from "../app/floors.js";
const rows = JSON.parse(fs.readFileSync(new URL("../data/ascent/floors.json", import.meta.url))), J = x => JSON.parse(JSON.stringify(x)), open = store => setup(rows, { store });
const spec = (() => { const store = memoryStore(), g = open(store); g.tower.enter("f001"); return g.tower.prepareRound().then(r => r.spec); })();
const duelOf = async (o = {}) => { const s = await spec, c = manualClock(), d = D.createDuel({ spec: s, now: c.now, ...o }), puz = S.parseGrid(s.puzzle), sol = S.solve(puz); return { s, c, d, puz, sol, blanks: puz.map((v, i) => v ? -1 : i).filter(i => i >= 0) }; };
/** 이번 판을 끝낸다. cell 을 주면 그 칸에 루미를 쓴다 */
async function round(g, win = true, cell = false) {
  const r = await g.tower.prepareRound(), a = g.tower.active(); if (!cell) return g.tower.settleRound({ id: a.id, round: a.round, result: play(r.spec, win) });
  const c = manualClock(), d = D.createDuel({ spec: r.spec, now: c.now }), sol = S.solve(S.parseGrid(r.spec.puzzle)), blanks = S.parseGrid(r.spec.puzzle).map((v, i) => v ? -1 : i).filter(i => i >= 0); d.start(); const u = g.tower.useLumi({ id: a.id, round: a.round, cell: blanks[0] }); assert.equal(u.ok, true, u.code); d.assist(blanks[0]);
  if (win) { for (const i of blanks.slice(1)) { c.advance(r.spec.par * r.spec.rival.pace * 500 / blanks.length); d.place(i, sol[i]); } d.submit(); } else d.forfeit(); return g.tower.settleRound({ id: a.id, round: a.round, result: d.result() });
}
const clearTo = (g, n) => { const st = g.repo.progress; for (let k = 1; k <= n; k++) st.floors[fid(k)] = { by: {}, cleared: { at: k, id: "dold:" + k }, best: null, fast: null }; g.repo.save({ progress: st }); g.tower.adopt(g.repo.progress); };

test("루미: 고른 빈칸 하나만 채우고, 그 칸은 고치기·지우기·메모·되돌리기가 모두 막힌다", async () => {
  const { d, c, sol, blanks: [a, b, x] } = await duelOf(); assert.equal(d.assist(a).code, "not-running"); d.start(); c.advance(1000); d.note(a, 3); d.place(b, sol[b] % 9 + 1); d.place(a, sol[a] % 9 + 1); assert.equal(d.assist(a).code, "filled", "채운 칸은 틀렸어도 거절"); d.erase(a); assert.equal(d.canAssist(a), null); assert.equal(d.assist(a).ok, true);
  const v = d.view(); assert.equal(v.board[a], sol[a]); assert.deepEqual(v.assist, { used: true, cell: a }); assert.equal(d.assist(x).code, "used"); for (const r of [d.place(a, 1), d.erase(a)]) assert.equal(r.code, "fixed"); assert.equal(d.note(a, 1).ok, false); while (d.undo().ok); assert.equal(d.view().board[a], sol[a]); assert.equal(d.view().board[b], 0, "다른 칸은 되돌아간다"); assert.equal(d.view().assist.used, true);
});
test("루미: 빈칸이 아니면 맞든 틀리든 같은 답, 사건·저장본·view 에 다른 정답이 없다", async () => {
  for (const wrong of [0, 1]) { const { d, c, sol, blanks: [a, b] } = await duelOf(), ev = []; d.on(e => ev.push(e)); d.start(); c.advance(900); d.place(a, wrong ? sol[a] % 9 + 1 : sol[a]); assert.equal(d.canAssist(a), "filled"); d.assist(b); assert.ok(ev.some(e => e.act === "assist" && e.cell === b)); assert.ok(ev.every(e => !("d" in e) && !("digit" in e) && !JSON.stringify(e).includes("solution"))); const snap = JSON.stringify(d.snapshot()); assert.ok(!snap.includes(sol.join(""))); assert.equal(d.report(), null); assert.equal(d.view().board.filter(Boolean).length, d.view().puzzle.filter(Boolean).length + 2); }
});
test("루미: 저장본·리플레이에서도 잠긴 채로 이어지고, 결과에 표시가 남는다", async () => {
  const { s, d, c, sol, blanks } = await duelOf(); d.start(); c.advance(700); d.note(blanks[0], 2); d.assist(blanks[0]); const snap = J(d.snapshot()), c2 = manualClock(), e = D.createDuel({ spec: s, now: c2.now, saved: snap }); e.resume(); assert.equal(e.view().assist.cell, blanks[0]); assert.equal(e.assist(blanks[1]).code, "used"); while (e.undo().ok); assert.equal(e.erase(blanks[0]).code, "fixed");
  for (const i of blanks.slice(1)) { c2.advance(3000); e.place(i, sol[i]); } e.submit(); const r = e.result(); assert.ok(r.win && r.assisted && !r.implausible); assert.deepEqual(J(D.openReplay(J(e.record())).result), J(r)); assert.equal(play(s, true).assisted, false);
});
test("사용권: 처음 1장, 10층 단위 보스 최초 돌파마다 1장, 재도전으로 늘지 않고 예전 돌파도 센다", async () => {
  const g = open(memoryStore()); assert.deepEqual(g.tower.lumi(), { earned: 1, used: 0, left: 1 }); clearTo(g, 9); assert.equal(g.tower.lumi().left, 1); g.tower.enter("f010"); let r; do r = await round(g); while (!r.done); assert.ok(r.firstClear); assert.equal(g.tower.lumi().left, 2); g.tower.enter("f010"); do r = await round(g); while (!r.done); assert.equal(g.tower.lumi().left, 2); clearTo(g, 80); assert.equal(g.tower.lumi().earned, 9, "76층 관문은 세지 않는다");
});
test("루미와 돌파: 해금·전리품은 같고, 최고 기록·단독 승패에서 빠진다. 뒤에 혼자 이기면 단독 기록이 더해진다", async () => {
  const g = open(memoryStore()); g.tower.enter("f001"); let r = await round(g, true, true); assert.deepEqual([r.outcome, r.firstClear, r.aided, r.firstSolo, r.newBest, r.newFast], ["win", true, true, false, false, false]); assert.deepEqual(r.rewards, [{ kind: "seal", id: "f001", n: 1 }]); let f = g.tower.floor("f001"); assert.deepEqual([f.cleared, f.solo, f.lumi, f.best, f.fast, f.wins, f.aided.wins], [true, false, true, null, null, 1, 1]); assert.equal(g.tower.floor("f002").unlocked, true); assert.equal(g.tower.summary().history[0].lumi, 1);
  g.tower.enter("f001"); r = await round(g); assert.deepEqual([r.firstClear, r.firstSolo, r.rewards.length, r.newBest], [false, true, 0, true]); f = g.tower.floor("f001"); assert.deepEqual([f.solo, f.lumi, f.wins, f.aided.wins], [true, true, 2, 1]); assert.ok(f.best); assert.equal(g.tower.lumi().left, 0); assert.equal(P.checkProgress(g.repo.progress), null);
});
test("보스전: 한 판만 써도 세트 전체가 도움받은 돌파, 지거나 그만둬도 돌려주지 않는다", async () => {
  const g = open(memoryStore()); clearTo(g, 9); g.tower.enter("f010"); await round(g, true, true); const r = await round(g); assert.deepEqual([r.done, r.aided, r.firstSolo], [true, true, false]); assert.equal(g.tower.lumi().left, 1); g.tower.enter("f011"); const l = await round(g, false, true); assert.deepEqual([l.outcome, l.aided], ["loss", true]); assert.equal(g.tower.lumi().left, 0); assert.equal(g.tower.floor("f011").aided.losses, 1);
  g.tower.enter("f011"); const q = await g.tower.prepareRound(), a = g.tower.active(); assert.equal(g.tower.useLumi({ id: a.id, round: 0, cell: q.spec.puzzle.indexOf("0") }).code, "none");
});
test("차감은 한 판에 한 번: 두 번 눌러도 같고, 다른 칸·다른 탭·지난 판은 거절한다", async () => {
  const store = memoryStore(), a = open(store); clearTo(a, 10); a.tower.enter("f011"); await a.tower.prepareRound(); const b = open(store); await b.tower.prepareRound(); const k = { id: a.tower.active().id, round: 0, cell: 5 }; assert.equal(a.tower.useLumi(k).ok, true); assert.equal(a.tower.useLumi(k).again, true); assert.equal(a.tower.useLumi({ ...k, cell: 6 }).code, "used"); assert.equal(b.tower.useLumi({ ...k, cell: 6 }).code, "used", "다른 탭"); assert.equal(b.tower.lumiAt(k.id, 0).cell, 5); assert.equal(a.tower.useLumi({ ...k, round: 1 }).code, "stale"); assert.equal(b.tower.lumi().left, 1);
  // 쓴 줄 모르는 탭에서 정산해도 도움받은 돌파로 남는다
  const c = open(store); await c.tower.prepareRound(); const d = open(memoryStore()); clearTo(d, 1); const r = await round(c); assert.equal(r.aided, true); assert.equal(c.tower.floor("f011").solo, false);
});
test("탭 두 개에서 마지막 한 장을 서로 다른 판에 쓰면 뒤쪽이 거절된다", async () => {
  const store = memoryStore(), a = open(store), b = open(store); a.tower.enter("f001"); b.tower.enter("f001"); await a.tower.prepareRound(); await b.tower.prepareRound(); assert.notEqual(a.tower.active().id, b.tower.active().id); assert.ok(a.tower.useLumi({ id: a.tower.active().id, round: 0, cell: 1 }).ok); assert.equal(b.tower.useLumi({ id: b.tower.active().id, round: 0, cell: 1 }).code, "none");
});
test("저장이 안 되면 차감도 없다. 나중에 저장이 풀려도 몰래 차감되지 않는다", async () => {
  for (const code of ["quota", "blocked"]) { const store = memoryStore(), g = open(store); g.tower.enter("f001"); await g.tower.prepareRound(); store.fail = code; assert.deepEqual([g.tower.useLumi({ id: g.tower.active().id, round: 0, cell: 3 }).code, g.tower.lumi().left], ["save", 1]); store.fail = null; g.repo.flush(); g.tower.keep({}); assert.equal(open(store).tower.lumi().left, 1); }
  const none = setup(rows, { store: { get: () => ({ ok: false, code: "blocked" }), set: () => ({ ok: false, code: "blocked" }), remove() { }, keys: () => [] } }); none.tower.enter("f001"); await none.tower.prepareRound(); assert.equal(none.tower.useLumi({ id: none.tower.active().id, round: 0, cell: 3 }).code, "save");
});
test("값을 치른 직후 꺼져도 어느 칸인지 남아 있고, 되살릴 때만 채운 칸을 덮는다", async () => {
  const store = memoryStore(), g = open(store); g.tower.enter("f001"); const r = await g.tower.prepareRound(), i = r.spec.puzzle.indexOf("0"), id = g.tower.active().id; g.tower.useLumi({ id, round: 0, cell: i }); const h = open(store); assert.equal(h.tower.lumiAt(id, 0).cell, i); const { d, sol, blanks } = await duelOf(); d.start(); d.place(blanks[0], sol[blanks[0]] % 9 + 1); assert.equal(d.assist(blanks[0], { force: true }).ok, true); assert.equal(d.view().board[blanks[0]], sol[blanks[0]]); assert.equal(d.assist(blanks[1], { force: true }).code, "used");
});
test("연습은 무료 체험: 잔액·기록이 그대로다", async () => {
  const g = open(memoryStore()); clearTo(g, 1); const was = JSON.stringify(g.repo.progress); g.tower.enter("f001", { practice: true }); await g.tower.prepareRound(); const a = g.tower.active(); assert.equal(g.tower.useLumi({ id: a.id, round: 0, cell: 1 }).free, true); g.tower.abandon(); assert.equal(g.tower.lumi().left, 1); assert.equal(JSON.stringify(g.repo.progress), was);
});
test("합치기: 순서·횟수와 상관없이 같고, 쓴 기록과 단독·도움 돌파를 잃지 않는다. 더 쓴 것은 빚으로 남는다", () => {
  const S0 = P.emptyProgress(), go = (S, dev, floor, cell, at) => { let b = P.beginAttempt(S, floor, dev), x = b.S; if (cell !== null) P.joinLumi(x, { [P.lumiKey(b.id, 0)]: { at, floor, cell } }); return P.settleAttempt(x, { id: b.id, floor, no: 1, outcome: "win", at, score: 90, sec: 100, first: [], repeat: [] }).S; };
  const A = go(S0, "A", "f001", 3, 10), B = go(S0, "B", "f001", null, 20), C = go(S0, "C", "f001", 4, 5), m = P.mergeProgress, all = [m(m(A, B), C), m(m(C, A), B), m(B, m(C, A)), m(m(m(A, B), C), m(B, A))].map(x => JSON.stringify(P.floorStats(x, "f001")) + JSON.stringify(Object.keys(x.lumi).sort()) + JSON.stringify([x.floors.f001.cleared, x.floors.f001.solo, x.floors.f001.aided])); assert.equal(new Set(all).size, 1);
  const M = m(m(A, B), C); assert.deepEqual([M.floors.f001.cleared.at, M.floors.f001.solo.at, P.lumiSpent(M)], [5, 20, 2]); assert.deepEqual(m(M, M), M); assert.equal(P.checkProgress(M), null);
  const store = memoryStore(), g = open(store); g.repo.save({ progress: M }); g.tower.adopt(g.repo.progress); assert.deepEqual(g.tower.lumi(), { earned: 1, used: 2, left: 0 }); clearTo(g, 10); assert.equal(g.tower.lumi().left, 0, "다음 지급이 빚을 갚는다"); clearTo(g, 20); assert.equal(g.tower.lumi().left, 1);
});
test("백업 되돌리기·파일로 바꾸기·합치기로 사용권이 돌아오지 않는다", async () => {
  const store = memoryStore(), repo = createRepo({ store }); repo.load(); const before = repo.exportFile(); repo.backup("t"); repo.save({ progress: P.joinLumi(repo.progress, { "d1:1#0": { at: 1, floor: "f001", cell: 0 } }) }); assert.ok(repo.importFile(before, "merge").ok); assert.equal(P.lumiSpent(repo.progress), 1); assert.ok(repo.importFile(before, "replace").ok); assert.equal(P.lumiSpent(repo.progress), 1); assert.ok(repo.restore(repo.backups().length - 1).ok); assert.equal(P.lumiSpent(repo.progress), 1);
  const bad = JSON.parse(before); bad.progress.lumi = { x: { at: 1, cell: 99 } }; assert.equal(repo.importFile(JSON.stringify(bad)).ok, false);
});
test("이전 버전 저장본: 그대로 열리고 모두 단독 돌파로 읽힌다. 쓰지 않으면 저장 모양이 같다", async () => {
  const g = open(memoryStore()); g.tower.enter("f001"); await round(g); const p = g.repo.progress; assert.ok(!("lumi" in p)); assert.deepEqual(Object.keys(p.floors.f001).sort(), ["best", "by", "cleared", "fast"]); assert.deepEqual(Object.keys(p.floors.f001.cleared).sort(), ["at", "id"]); assert.deepEqual(Object.keys(Object.values(p.floors.f001.by)[0]).sort(), ["losses", "quits", "tries", "voids", "wins"]); const f = g.tower.floor("f001"); assert.deepEqual([f.solo, f.lumi], [true, false]);
});
test("최근 대결 복사에 도움 여부가 들어간다", async () => {
  const { s, d, blanks } = await duelOf(); d.start(); d.assist(blanks[0]); d.forfeit(); const e = entryOf({ id: "d:1", at: 1, floor: 1, turn: 1, round: 0, bestOf: 1, mode: "race", result: d.result(), rivalSec: 200 }); assert.match(logText([e]).text, /,실전·루미 도움\n/); assert.doesNotMatch(logText([entryOf({ id: "d:2", at: 1, floor: 1, turn: 1, round: 0, bestOf: 1, mode: "race", result: play(s, false), rivalSec: 200 })]).text, /실전·루미/);
});

test("정보 유출: 다른 칸을 맞게 뒀든 틀리게 뒀든 사건·화면 값이 숫자 말고는 똑같다", async () => {
  for (const row of [rows[0], rows[35], rows[60], rows[99]]) for (const d of row.deck.slice(0, 3)) {
    const g = open(memoryStore()); clearTo(g, row.f - 1); g.tower.enter(fid(row.f)); const spec = { ...(await g.tower.prepareRound()).spec, puzzle: d.z }, sol = S.solve(S.parseGrid(d.z)), B = S.parseGrid(d.z).map((v, i) => v ? -1 : i).filter(i => i >= 0);
    const run = wrong => { const c = manualClock(), x = D.createDuel({ spec, now: c.now }), out = []; x.on(e => out.push(e)); x.start(); B.slice(0, 9).forEach(i => { c.advance(2100); x.place(i, wrong ? sol[i] % 9 + 1 : sol[i]); }); out.push(B.map(i => x.canAssist(i))); x.assist(B[12]); c.advance(9000); x.tick(); const v = x.view(); out.push({ ...v, board: v.board.map(Boolean) }, x.report(), x.result()); assert.equal(v.board[B[12]], sol[B[12]]); return JSON.stringify(out); };
    assert.equal(run(false), run(true));
  }
});
test("자물쇠: 다른 탭이 쥐고 있으면 거절, 쓴 뒤에만 더 쥔다, 없거나 고장 나면 그냥 한다", async () => {
  const held = new Set(), locks = { async request(n, o, f) { if (held.has(n)) return f(null); held.add(n); try { return await f({}); } finally { held.delete(n); } } }, waits = []; const o = { locks, wait: f => waits.push(f) }, seen = [], go = r => exclusive("t", free => { seen.push(free); return free ? r : null; }, o);
  assert.equal(await go(1), 1); assert.equal(await go(1), null); assert.deepEqual([...held], ["twr1.t"]); waits.pop()(); await new Promise(r => setTimeout(r)); assert.equal(await go(null), null); await new Promise(r => setTimeout(r)); assert.equal(await go(1), 1, "안 썼으면 바로 푼다"); assert.deepEqual(seen, [true, false, true, true]);
  for (const bad of [null, {}, { request() { throw new Error("x"); } }, { request: async () => { throw new Error("x"); } }]) { let n = 0; assert.equal(await exclusive("t", free => { n++; return free; }, { locks: bad, wait: f => f() }), true); assert.equal(n, 1); }
});
test("연습은 다음 실전 문제를 건너뛰고, 처음에는 이미 풀어 본 문제를 준다", () => {
  for (const size of [8, 12]) for (let tries = 1; tries < 30; tries++) { const got = Array.from({ length: size - 1 }, (_, n) => practiceTurn(tries, n, size) % size); assert.ok(!got.includes(tries % size)); assert.equal(new Set(got).size, size - 1); assert.equal(got[0], (tries - 1) % size); } assert.equal(practiceTurn(3, 5, 1), 3);
});
