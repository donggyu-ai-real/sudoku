import test from "node:test"; import assert from "node:assert/strict";
import { legacy, FIX, plain } from "./legacy.mjs";
import * as S from "../src/sudoku/index.js"; import { createRng } from "../src/core/rng.js"; import { manualClock, createStopwatch } from "../src/core/clock.js";
import { TIER4_BANK } from "../src/sudoku/bank.js";
const L = legacy();
const bank = TIER4_BANK.map(s => S.parseGrid(s));
// 대조용 문제: 고정 40 + 시드 생성(단계 1~4) + X-Wing 40
const POOL = [...FIX.map(x => x.puz), ...[1, 2, 3, 4].flatMap(l => [1, 2, 3, 4, 5, 6].map(k => S.generate(l, "pool" + l + k).puz)), ...bank];

test("기본 자료: UNITS·PEERS·후보가 기존과 같다", () => {
  assert.deepEqual(S.UNITS, plain(L.SV.UNITS)); assert.deepEqual(S.PEERS, plain(L.SV.PEERS));
  for (const p of POOL) assert.deepEqual(S.allCandidates(p), plain(L.SV.basicCands(p)));
});
test("유일해 검증: 기존 countSolutions 와 같다 (빈칸을 더 뚫은 문제 포함)", () => {
  const rng = createRng("holes"); let multi = 0;
  for (const p of POOL) for (let k = 0; k < 6; k++) { const g = p.slice(); for (let n = 0; n < k * 2; n++) g[(rng() * 81) | 0] = 0; const a = S.countSolutions(g, 3), b = L.SV.countSolutions(g.slice(), 3); assert.equal(a, b); if (a > 1) multi++; }
  assert.ok(multi > 20, "해가 여럿인 문제도 섞여 있어야 한다: " + multi);
});
test("verifyPuzzle: 겹침·해 없음·여러 해·형식 오류를 구분한다", () => {
  assert.equal(S.verifyPuzzle(FIX[0].puz).ok, true); assert.deepEqual(S.verifyPuzzle(FIX[0].puz).solution, FIX[0].sol);
  assert.equal(S.verifyPuzzle("123").code, "format"); assert.equal(S.verifyPuzzle([1, 1, ...Array(79).fill(0)]).code, "no-solution");
  assert.equal(S.verifyPuzzle(Array(81).fill(0)).code, "multiple-solutions"); assert.equal(S.verifyPuzzle(FIX[0].sol).code, "no-blank");
});
test("논리 풀이: 단계 순서와 내용이 기존 nextStep 과 끝까지 같다", () => {
  const uid = u => L.SV.UNITS.indexOf(u); let n = 0;
  for (const p of POOL) {
    const g = p.slice(), c = S.allCandidates(g), g2 = p.slice(), c2 = L.SV.basicCands(g2);
    while (g.includes(0)) {
      const a = S.nextStep(g, c), b = L.SV.nextStep(g2, c2); if (!a || !b) { assert.equal(!!a, !!b); break; }
      assert.equal(a.k, b.k);
      if (a.k === "hidden") assert.deepEqual([a.unit, a.cell, a.d], [uid(b.unit), b.cell, b.d]); else if (a.k === "naked") assert.deepEqual([a.cell, a.d], [b.cell, b.d]);
      else assert.deepEqual(a.elims, plain(b.elims));
      S.applyStep(g, c, a); L.SV.applyStep(g2, c2, b); assert.deepEqual(c, plain(c2)); n++;
    }
  }
  assert.ok(n > 4000);
});
test("난이도·체감 비용·기준 시간이 기존과 같다", () => {
  for (const p of POOL) {
    const a = S.rate(p), b = plain(L.SV.rateDetail(p)); assert.equal(a.tier, b.lv); assert.deepEqual(a.counts, b.cnt);
    assert.deepEqual(S.effort(p), plain(L.RULES.hEffort(p)));
    for (const l of [1, 2, 3, 4, 5]) assert.equal(S.parTime(p, l), L.RULES.parOf(p, l));
  }
});
test("생성: 같은 난수열을 넣으면 기존 genLevel 과 같은 문제가 나온다", () => {
  for (const l of [1, 2, 3, 4]) for (const seed of [11, 22, 33, 44, 55]) { const X = legacy(createRng(seed)), a = S.generate(l, seed), b = X.RULES.genLevel(l); assert.deepEqual(a.puz, plain(b.puz)); assert.deepEqual(a.sol, plain(b.sol)); }
});
test("생성: 시드 재현 · 비동기판 동일 · 유일해 · 전문가 단계", async () => {
  for (const l of [1, 2, 3, 4, 5]) for (const k of ["a", "b", "c"]) {
    const x = S.generate(l, k + l), y = S.generate(l, k + l); assert.deepEqual(x, y); assert.deepEqual(await S.generateAsync(l, k + l, { budgetMs: 1 }), x);
    const v = S.verifyPuzzle(x.puz); assert.ok(v.ok); assert.deepEqual(v.solution, x.sol); if (x.exact) assert.equal(S.rate(x.puz).tier, S.LEVELS[l].tier);
  }
  const ac = new AbortController(); ac.abort(); await assert.rejects(S.generateAsync(3, "z", { signal: ac.signal }));
});
test("확장 기법: 모든 국면에서 직접 불러도 정답을 지우지 않는다", () => {
  const rng = createRng("ext"), used = {}; let solved = 0;
  for (let n = 0; n < 60; n++) {
    const { puz, sol } = S.makeRaw(24, rng), g = puz.slice(), c = S.allCandidates(g);
    while (g.includes(0)) {
      for (const f of S.EXTENDED) { const s = f(g, c); if (!s) continue; used[s.k] = (used[s.k] || 0) + 1; if (S.isPlacement(s)) assert.equal(sol[s.cell], s.d); else for (const [i, d] of s.elims) assert.notEqual(sol[i], d, s.k); }
      const s = S.nextStep(g, c, S.EXTENDED); if (!s) break; S.applyStep(g, c, s);
    }
    if (!g.includes(0)) { solved++; assert.deepEqual(g, sol); }
  }
  for (const k of ["claiming", "hpair", "triple", "htriple", "pair", "pointing"]) assert.ok(used[k] > 0, k + " 가 한 번도 안 나왔다"); assert.ok(solved > 20);
});
test("풀이 경로·복잡도 자료의 앞뒤가 맞는다", () => {
  for (const p of POOL) { const r = S.solvePath(p), x = S.complexity(p); assert.equal(r.steps.filter(S.isPlacement).length, S.blanksOf(p)); assert.equal(x.eliminations, x.walls.length); assert.equal(x.givens + x.blanks, 81); assert.equal(x.solvable, "standard"); }
});
test("채점: 기존 RULES.score 와 3000건 일치", () => {
  const rng = createRng("score"), ri = n => (rng() * n) | 0;
  for (let k = 0; k < 3000; k++) {
    const used = {}; for (const x of ["fill", "auto", "peek", "pos", "coach", "chk", "contra"]) if (rng() < .2) used[x] = 1 + ri(6);
    const o = { sec: ri(3000), par: 300 + ri(1000), rev: ri(5), mis: ri(5), casual: rng() < .2, hints: rng() < .3 ? ri(7) : 0, used }, a = S.score(o), b = L.RULES.score(o);
    assert.deepEqual([a.time, a.acc, a.ind, a.total, a.grade, a.cuts.length], [b.time, b.acc, b.ind, b.total, b.grade, b.cuts.length]);
    a.cuts.forEach((c, j) => assert.ok(b.cuts[j].endsWith("−" + c.points)));
  }
  for (const p of [40, 35, 20, 5]) assert.equal(S.secForTime(480, p), L.RULES.secForTime(480, p));
  for (let k = 0; k < 400; k++) { let t = 0; const ms = Array.from({ length: 5 + ri(60) }, () => t += rng() * 1200), sec = ri(300); assert.equal(S.implausible(ms, sec, 480), L.RULES.hollow(ms, sec, 480)); }
});
test("입력: 놓기·메모·지우기·되돌리기와 기록 재생", () => {
  const clk = manualClock(), sw = createStopwatch(clk.now); sw.start(); const { puz } = FIX[0], s = S.createSession({ puzzle: puz, time: () => sw.ms() / 1000, peerNotes: true });
  const e = puz.map((v, i) => v ? -1 : i).filter(i => i >= 0), a = e[0], peer = S.PEERS[a].find(p => !puz[p]);
  assert.equal(s.place(puz.findIndex(v => v), 1).code, "given"); assert.equal(s.place(a, 10).code, "input"); assert.equal(s.undo().code, "nothing"); assert.equal(s.erase(a).code, "empty");
  s.note(peer, 5); s.note(peer, 7); s.note(a, 3); clk.advance(1234); s.place(a, 5);
  assert.equal(s.notes[peer], 1 << 7, "같은 줄 메모 정리"); assert.equal(s.notes[a], 0); assert.equal(s.note(a, 1).code, "filled"); assert.equal(s.place(a, 5).code, "same");
  assert.equal(s.log.at(-1).t, 1.234);
  s.undo(); assert.equal(s.board[a], 0); assert.equal(s.notes[a], 1 << 3); assert.equal(s.notes[peer], (1 << 5) | (1 << 7));
  s.undo(); assert.equal(s.notes[a], 0); s.place(a, 6); s.place(a, 8); s.undo(); assert.equal(s.board[a], 6); s.erase(a); assert.equal(s.board[a], 0); s.undo(); assert.equal(s.board[a], 6);
  const b = S.boardAt(puz, s.log); assert.deepEqual(b.g, s.board); assert.deepEqual(b.notes, s.notes);
  assert.deepEqual(S.decodeLog(S.encodeLog(s.log)), s.log);
  const s2 = S.createSession({ puzzle: puz, time: () => 9, peerNotes: true, saved: plain(s.save()) }); assert.deepEqual([s2.board, s2.notes, s2.log], [s.board, s.notes, s.log]); s2.undo(); s.undo(); assert.deepEqual(s2.board, s.board);
  assert.throws(() => S.decodeLog("p1.zz.5")); assert.throws(() => S.decodeLog("q1"));
});
test("입력: 무작위 조작 2000번 뒤에도 기록 재생과 판이 같고, 모두 되돌리면 처음으로 돌아온다", () => {
  const rng = createRng("fuzz"), ri = n => (rng() * n) | 0; let t = 0;
  for (let r = 0; r < 20; r++) { const { puz } = FIX[r], s = S.createSession({ puzzle: puz, time: () => t += .1, peerNotes: r % 2 === 0 });
    for (let k = 0; k < 100; k++) { const i = ri(81), d = 1 + ri(9), x = rng(); x < .4 ? s.place(i, d) : x < .7 ? s.note(i, d) : x < .85 ? s.erase(i) : s.undo(); }
    const b = S.boardAt(puz, s.log); assert.deepEqual([b.g, b.notes], [s.board, s.notes]); assert.deepEqual(S.decodeLog(S.encodeLog(s.log)), s.log);
    while (s.canUndo) s.undo(); assert.deepEqual(s.board, puz); assert.ok(s.notes.every(n => !n)); }
});
test("시간: 멈춘 시간은 세지 않는다", () => { const c = manualClock(), w = createStopwatch(c.now); w.start(); c.advance(1000); w.stop(); c.advance(5000); w.start(); c.advance(500); assert.equal(w.ms(), 1500); const w2 = createStopwatch(c.now, w.ms()); assert.equal(w2.ms(), 1500); });

export function fakeLog(puz, sol, rng, { wrong = .1, pace = 9 } = {}) {
  const log = [], plan = L.RIVAL.plan(puz, { pace: 1, seed: (rng() * 1e6) | 0, sel: "plain" }, 480); let t = 0;
  for (const x of plan.ticks) { t += 1 + Math.floor(rng() * pace * 2) + (rng() < .06 ? 60 : 0); if (rng() < .2) log.push({ t, a: "n", i: x.i, d: x.d }); if (rng() < wrong) { log.push({ t, a: "p", i: x.i, d: x.d % 9 + 1 }); t += 2; if (rng() < .5) log.push({ t, a: "e", i: x.i }); } log.push({ t, a: "p", i: x.i, d: x.d }); }
  log.push({ t, a: "end" }); return log;
}
test("분석: 기존 COACH 의 숫자와 같다", () => {
  const rng = createRng("ana"), res = [], old = [], pc = { 행: "row", 열: "col", 박스: "box" };
  for (let k = 0; k < 24; k++) {
    const p = k < 12 ? FIX[k] : (x => ({ puz: x.puz, sol: x.sol }))(S.generate(k % 2 ? 4 : 5, "an" + k)), level = k < 12 ? 2 : k % 2 ? 4 : 5, log = fakeLog(p.puz, p.sol, rng), sec = log.at(-1).t;
    const A = S.analyzePlay({ ...p, log, sec, level }), sc = L.RULES.score({ sec, par: 480 });
    const R = L.COACH.fromDuel({ ...p, log, sec, level, sc }), B = L.COACH.analyze(R), D = L.COACH.deepAnalyze(R, B, []); res.push(A); old.push(R);
    assert.deepEqual(Object.fromEntries(Object.entries(A.tech).map(([q, t]) => [q, [t.n, t.sec]])), Object.fromEntries(Object.entries(plain(B.tech)).map(([q, t]) => [q, [t.n, t.sum]])));
    assert.deepEqual(A.stalls.map(s => [s.from, s.to, s.options.length]), plain(B.stalls).map(s => [s.from, s.to, s.opts])); assert.equal(A.wrongs.length, B.wrongs.length);
    assert.deepEqual(A.stalls.map(s => ({ advanced: "고급 기법 구간", narrow: "고비형", missed: "놓침형" })[s.kind]), plain(B.stalls).map(s => s.kind));
    assert.equal(A.delay.avg, D.avgDelay); assert.deepEqual(A.delay.byDigit.map(x => [x.n, x.avg]), plain(D.byDigit).map(x => [x.n, x.av])); assert.deepEqual(A.delay.byBox.map(x => [x.n, x.avg]), plain(D.byBox).map(x => [x.n, x.av]));
    assert.deepEqual([A.flow.chain, A.flow.sameDigit, A.flow.near, A.flow.jump], [D.chainRate, D.same, D.near, D.jump]); assert.deepEqual(A.flow.phases.map(x => x.avg), plain(D.phases).map(x => x.av));
    assert.deepEqual([A.puzzle.forced, A.puzzle.avgOpen], [D.forced, D.optAvg]); const dir = { row: 0, col: 0, box: 0 }; A.wrongs.forEach(w => w.clash && dir[w.clash]++); for (const q in pc) assert.equal(dir[pc[q]], D.dir[q]);
  }
  for (let a = 0; a + 12 <= 24; a += 4) { const W = S.weaknesses(res.slice(a, a + 12)), O = L.COACH.weakness(old.slice(a, a + 12)); assert.deepEqual(W.flags.map(f => f.code), plain(O.flags).map(f => ({ miss: "missed", dir: "clash" })[f.k] || f.k)); }
});
