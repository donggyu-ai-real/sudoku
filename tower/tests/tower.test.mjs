import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import * as T from "../src/tower/index.js"; import * as P from "../src/tower/progress.js"; import * as D from "../src/duel/index.js"; import * as S from "../src/sudoku/index.js";
import { createRng } from "../src/core/rng.js"; import { manualClock } from "../src/core/clock.js";
export const RAW = JSON.parse(fs.readFileSync(new URL("../data/dev/tower.dev.json", import.meta.url)));
const J = x => JSON.parse(JSON.stringify(x)), DATA = T.loadTower(RAW).tower;
/** 경기 하나를 실제 엔진으로 끝낸다. win=true 면 상대보다 빨리, 아니면 기권 */
export function play(spec, win, { rate = .5, wrong = 0 } = {}) {
  const c = manualClock(), d = D.createDuel({ spec, now: c.now }), sol = S.solve(S.parseGrid(spec.puzzle)); d.start(); if (!win) { c.advance(3000); d.forfeit(); return d.result(); }
  const seal = spec.constraints.find(x => x.k === "digitSeal"), rows = spec.constraints.find(x => x.k === "startRows"), kz = spec.constraints.find(x => x.k === "keepZones"), P0 = S.parseGrid(spec.puzzle);
  let cells = P0.map((v, i) => v ? -1 : i).filter(i => i >= 0); const first = i => (rows && rows.rows.includes(S.ROW(i)) ? 0 : 2) + (kz && kz.zones.includes(S.BOX(i)) ? 0 : 1) + (seal && sol[i] === seal.d ? 9 : 0); cells = cells.map((i, k) => [first(i) * 1000 + S.BOX(i) * 10 + k / 100, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const step = spec.par * rate * 1000 / cells.length; cells.forEach((i, k) => { c.advance(step); if (k < wrong) d.place(i, sol[i] % 9 + 1); d.place(i, sol[i]); }); d.submit(); assert.equal(d.status, "ended"); return d.result();
}
const mk = (o = {}) => { const log = [], ev = []; let t = 1000; const w = T.createTower({ data: DATA, device: "A", now: () => ++t, save: x => { log.push(J(x)); return { ok: true }; }, ...o }); w.on(e => ev.push(e)); return { w, log, ev }; };
async function climb(w, floor, wins) { assert.equal(w.enter(floor).ok, true); let r; for (const x of wins) { let p = await w.prepareRound(); if (p.code === "need-zones") p = await w.prepareRound({ playerZones: D.rivalZones(S.parseGrid(p.puzzle)) }); assert.ok(p.ok, p.code); const a = w.active(); r = w.settleRound({ id: a.id, round: a.round, result: play(p.spec, x) }); } return r; }

test("데이터 검사: 임시 데이터는 통과하고, 잘못된 곳은 경로로 알려 준다", () => {
  assert.deepEqual(T.loadTower(RAW).errors, []); const bad = J(RAW); bad.floors[0].rounds[0].mode = "?"; bad.floors[1].id = "f001"; bad.floors[2].rounds[0].goals[0].k = "x"; bad.floors[3].bestOf = 2; bad.floors[5].rival = "none"; bad.floors[6].requires = ["zzz"]; bad.floors[8].rounds[0].rules.foo = 1; bad.rivals["dev.sweep"].pace = -1; bad.floors[9].rewards.first[0].n = 0;
  const e = T.loadTower(bad).errors.map(x => x.path); for (const p of ["floors[0].rounds[0].mode", "floors[1].id", "floors[2].rounds[0].goals[0]", "floors[3].bestOf", "floors[5].rounds[0].rival", "floor f007.requires", "floors[8].rounds[0].rules.foo", "rivals.dev.sweep.pace", "floors[9].rewards.first[0]"]) assert.ok(e.includes(p), p);
  const loop = J(RAW); loop.floors[1].requires = ["f003"]; loop.floors[2].requires = ["f002"]; assert.ok(T.loadTower(loop).errors.some(x => x.code === "unreachable")); assert.equal(T.loadTower(null).ok, false); const pz = J(RAW); pz.floors[0].rounds[0].puzzle = "0".repeat(81); assert.equal(T.loadTower(pz).errors[0].code, "multiple-solutions");
});
test("확장: 300층 데이터를 코드 수정 없이 읽고 끝 층까지 연다", () => {
  const raw = { schema: 1, id: "big", rev: 1, rivals: RAW.rivals, floors: Array.from({ length: 300 }, (_, k) => ({ id: "b" + (k + 1), no: k + 1, rival: "dev.sweep", bestOf: k % 10 === 9 ? 3 : 1, rounds: [{ mode: k % 2 ? "zone" : "race", level: 1 + k % 5 }], rewards: { first: [{ kind: "coin", id: "g", n: 1 }] } })) };
  const t0 = performance.now(), L = T.loadTower(raw); assert.ok(L.ok); let st = P.emptyProgress(); for (const f of L.tower.floors) { assert.ok(P.isUnlocked(st, f)); const b = P.beginAttempt(st, f.id, "A"); st = P.settleAttempt(b.S, { id: b.id, floor: f.id, no: f.no, outcome: "win", at: f.no, score: 80, sec: 300, first: f.rewards.first, repeat: [] }).S; }
  assert.equal(P.highestCleared(st, L.tower), 300); assert.equal(P.wallet(st)["coin/g"], 300); assert.ok(performance.now() - t0 < 4000); assert.ok(JSON.stringify(st).length < 160000, "300층 저장본 크기 " + JSON.stringify(st).length);
});
test("최초 돌파·해금·보상: 처음 한 번만, 재도전은 반복 보상만", async () => {
  const { w, ev } = mk(); assert.equal(w.floor("f001").unlocked, true); assert.equal(w.floor("f002").unlocked, false); assert.equal(w.enter("f002").code, "locked"); assert.equal(w.enter("zz").code, "no-floor");
  let r = await climb(w, "f001", [false]); assert.deepEqual([r.outcome, r.firstClear, r.rewards.length], ["loss", false, 0]); assert.equal(w.floor("f002").unlocked, false);
  r = await climb(w, "f001", [true]); assert.deepEqual([r.outcome, r.firstClear, r.newBest, r.rewards.length], ["win", true, true, 2]); assert.ok(ev.some(e => e.type === "floor.unlocked" && e.floor === "f002")); assert.ok(ev.some(e => e.type === "tower.highest" && e.no === 1));
  r = await climb(w, "f001", [true]); assert.deepEqual([r.firstClear, r.rewards], [false, [{ kind: "coin", id: "dev", n: 1 }]]); const f = w.floor("f001"); assert.deepEqual([f.tries, f.wins, f.losses, f.cleared], [3, 2, 1, true]); assert.ok(f.best.score > 0 && f.fast.sec > 0); assert.deepEqual(w.summary().wallet, { "item/dev.key": 1, "coin/dev": 11 }); assert.equal(w.summary().highest, 1);
});
test("다전제: 먼저 두 번 이기면 끝나고, 판마다 방식이 바뀌고, 문제가 다르다", async () => {
  const st = P.emptyProgress(); for (const f of ["f001", "f002", "f003"]) st.floors[f] = { by: {}, cleared: { at: 1, id: "A:0" }, best: null, fast: null }; const { w } = mk({ progress: st });
  w.enter("f004"); const specs = []; for (const x of [true, false, true]) { const p = await w.prepareRound(), a = w.active(); specs.push(p.spec); const r = w.settleRound({ id: a.id, round: a.round, result: play(p.spec, x) }); if (specs.length < 3) assert.equal(r.done, false); else assert.deepEqual([r.done, r.outcome, r.points], [true, "win", [2, 1]]); }
  assert.deepEqual(specs.map(s => s.mode), ["race", "zone", "race"]); assert.equal(new Set(specs.map(s => s.puzzle)).size, 3); assert.equal(specs[2].rival.pace, .9);
  let r = await climb(w, "f004", [false, false]); assert.deepEqual([r.outcome, r.points], ["loss", [0, 2]]); r = await climb(w, "f004", [true, true]); assert.equal(r.outcome, "win"); assert.equal(r.firstClear, false);
});
test("중복 방지: 같은 판을 두 번 정산하거나 늦게 온 결과를 넣어도 바뀌지 않는다", async () => {
  const { w } = mk(); w.enter("f001"); const p = await w.prepareRound(), a = w.active(), res = play(p.spec, true); assert.equal(w.settleRound({ id: a.id, round: 1, result: res }).code, "stale"); assert.equal(w.settleRound({ id: a.id, round: 0, result: null }).code, "not-ended"); assert.equal(w.settleRound({ id: a.id, round: 0, result: res }).ok, true); const s = w.progress; assert.equal(w.settleRound({ id: a.id, round: 0, result: res }).code, "stale"); assert.deepEqual(w.progress, s);
  const again = P.settleAttempt(s, { id: a.id, floor: "f001", no: 1, outcome: "win", at: 5, score: 100, sec: 1, first: [{ kind: "coin", id: "dev", n: 99 }], repeat: [] }); assert.equal(again.done, false); assert.deepEqual(again.S, s);
});
test("정산 중에 꺼진 경우: 진행만 저장되고 진행 중 표시가 남아도 두 번 받지 않는다", async () => {
  const { w, log } = mk(); await climb(w, "f001", [true]); const pr = log.filter(x => x.progress).at(-1).progress, ac = log.filter(x => x.active).at(-1).active; assert.ok(ac.spec); const w2 = mk({ progress: pr, active: ac }).w; assert.equal(w2.active(), null); assert.deepEqual(w2.progress, pr); assert.equal(w2.summary().wallet["coin/dev"], 10);
  // 반대로 정산 직전에 꺼졌으면 판이 그대로 살아 있다
  const before = log.filter(x => x.progress).at(-2).progress, w3 = mk({ progress: before, active: ac }).w; assert.equal(w3.active().floor, "f001"); const p = await w3.prepareRound(); assert.equal(w3.settleRound({ id: ac.id, round: 0, result: play(p.spec, true) }).firstClear, true);
});
test("이어하기: 경기 도중 저장본을 붙이면 다시 열어 그 자리에서 이어진다 (다전제 둘째 판)", async () => {
  const st = P.emptyProgress(); for (const f of ["f001", "f002", "f003"]) st.floors[f] = { by: {}, cleared: { at: 1, id: "A:0" }, best: null, fast: null }; const { w, log } = mk({ progress: st }); w.enter("f004"); let p = await w.prepareRound(); w.settleRound({ id: w.active().id, round: 0, result: play(p.spec, true) }); p = await w.prepareRound();
  const c = manualClock(), d = D.createDuel({ spec: p.spec, now: c.now }); d.start(); c.advance(20000); const i = S.parseGrid(p.spec.puzzle).indexOf(0); d.place(i, 5); w.keep(d.snapshot());
  const w2 = mk({ progress: w.progress, active: log.filter(x => x.active).at(-1).active }).w; assert.deepEqual([w2.active().round, w2.active().points, w2.active().saved], [1, [1, 0], true]); const q = await w2.prepareRound(); assert.deepEqual(q.spec, p.spec); const d2 = D.createDuel({ spec: q.spec, now: c.now, saved: q.saved }); assert.equal(d2.view().board[i], 5); assert.equal(d2.view().sec, 20);
});
test("목표·연습·기권·비정상 입력", async () => {
  const st = P.emptyProgress(); for (let k = 1; k < 10; k++) st.floors["f00" + k] = { by: {}, cleared: { at: 1, id: "A:0" }, best: null, fast: null }; const { w } = mk({ progress: st });
  w.enter("f008"); let p = await w.prepareRound(), r = w.settleRound({ id: w.active().id, round: 0, result: play(p.spec, true, { wrong: 1 }) }); assert.deepEqual([r.outcome, w.summary().history[0].cause], ["loss", "goal"], "경기는 이겼지만 목표(완벽)를 못 채움"); assert.equal((await climb(w, "f008", [true])).outcome, "win");
  const s0 = w.progress; w.enter("f001", { practice: true }); p = await w.prepareRound(); r = w.settleRound({ id: w.active().id, round: 0, result: play(p.spec, true) }); assert.deepEqual([r.outcome, r.rewards.length, r.practice], ["win", 0, true]); assert.deepEqual(w.progress, s0);
  w.enter("f002"); assert.equal(w.enter("f003").code, "active-exists"); assert.equal(w.abandon().outcome, "quit"); assert.deepEqual([w.floor("f002").tries, w.floor("f002").quits], [1, 1]);
  w.enter("f001"); p = await w.prepareRound(); r = w.settleRound({ id: w.active().id, round: 0, result: play(p.spec, true, { rate: .01 }) }); assert.deepEqual([r.outcome, r.rewards.length], ["void", 0]); assert.equal(w.floor("f001").best, null);
});
test("모든 임시 층을 실제 엔진으로 끝까지 오른다", async () => { const { w } = mk(); for (const f of w.floors()) { const r = await climb(w, f.id, Array((f.bestOf + 1) / 2).fill(true)); assert.equal(r.outcome, "win", f.id + " " + r.cause); assert.equal(r.firstClear, true); } assert.equal(w.summary().highest, 10); assert.deepEqual(w.summary().wallet, { "item/dev.key": 1, "coin/dev": 65, "item/dev.sigil": 1, "item/dev.crown": 1 }); });
test("같은 문제 층(puzzles:same)은 다시 도전해도 같은 문제, 보통 층은 새 문제", async () => { const w = mk().w, seen = {}; for (const f of ["f007", "f001"]) for (let k = 0; k < 2; k++) { w.enter(f, { force: true }); (seen[f] = seen[f] || []).push((await w.prepareRound()).spec.puzzle); w.abandon(); } assert.equal(seen.f007[0], seen.f007[1]); assert.notEqual(seen.f001[0], seen.f001[1]); });
test("준비를 동시에 두 번 눌러도 같은 판이고, 만드는 도중 그만두면 버린다", async () => { const { w } = mk(); w.enter("f001"); const [a, b] = await Promise.all([w.prepareRound(), w.prepareRound()]); assert.deepEqual(a.spec, b.spec); w.abandon(); w.enter("f001"); const p = w.prepareRound(); w.abandon(); assert.equal((await p).code, "stale"); assert.equal(w.active(), null); });

function randomProgress(rng, dev, base, n) { let st = base; for (let k = 0; k < n; k++) { const f = DATA.floors[(rng() * 5) | 0], b = P.beginAttempt(st, f.id, dev); st = b.S; if (rng() < .1) continue; st = P.settleAttempt(st, { id: b.id, floor: f.id, no: f.no, outcome: ["win", "win", "loss", "quit"][(rng() * 4) | 0], at: 1 + ((rng() * 20) | 0), score: 50 + ((rng() * 6) | 0) * 10, sec: 100 + ((rng() * 5) | 0), first: f.rewards.first, repeat: f.rewards.repeat }).S; } return st; }
test("합치기: 순서·반복과 상관없이 같고, 기록이 줄지 않고, 최초 보상이 겹치지 않는다", () => {
  const rng = createRng("merge");
  for (let k = 0; k < 120; k++) {
    const base = randomProgress(rng, "A", P.emptyProgress(), 5), a = randomProgress(rng, "A", base, 12), b = randomProgress(rng, "B", base, 12), c = randomProgress(rng, "C", base, 12), M = T.mergeProgress, norm = x => JSON.stringify(x, (q, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v);
    assert.equal(norm(M(a, b)), norm(M(b, a))); assert.equal(norm(M(a, a)), norm(a)); assert.equal(norm(M(M(a, b), c)), norm(M(a, M(b, c)))); assert.equal(norm(M(M(a, b), b)), norm(M(a, b)));
    const m = M(a, b); assert.equal(T.checkProgress(m), null); for (const f of DATA.floors.slice(0, 5)) { const A = T.floorStats(a, f.id), B = T.floorStats(b, f.id), O = T.floorStats(base, f.id), X = T.floorStats(m, f.id); assert.equal(X.wins, A.wins + B.wins - O.wins); assert.equal(X.cleared, A.cleared || B.cleared); if (X.best) assert.equal(X.best.score, Math.max(A.best ? A.best.score : 0, B.best ? B.best.score : 0)); }
    const w = T.wallet(m); assert.ok((w["item/dev.key"] || 0) <= 1);
  }
  const x = P.emptyProgress(), y = P.emptyProgress(); y.epoch = 1; x.seq.A = 9; assert.equal(T.mergeProgress(x, y).seq.A, undefined, "세대가 다르면 섞지 않는다");
});
