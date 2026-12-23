import test from "node:test"; import assert from "node:assert/strict";
import { legacy, FIX, plain } from "./legacy.mjs";
import * as S from "../src/sudoku/index.js"; import * as D from "../src/duel/index.js";
import { planRival, planFromLog, tempoAt } from "../src/duel/rival.js"; import { judge, zoneOwners, replayLog } from "../src/duel/judge.js";
import * as K from "../src/duel/constraints.js"; import { analyzeDuel, stuckMoments } from "../src/duel/review.js";
import { createRng } from "../src/core/rng.js"; import { manualClock } from "../src/core/clock.js";
const L = legacy(), HOW = { hb: "box", hl: "line", nk: "naked" };
const PROFILES = [...Object.values(plain(L.WORLD.FOES)), ...Object.values(plain(L.VISIT.V)).map(v => v.foe), { pace: 1.4, seed: 5 }, { pace: .3, tempo: [2, .2, 3], sel: "focus", order: [8, 7, 6], seed: 77 }].map(f => ({ pace: f.pace, tempo: f.tempo, sel: f.sel, order: f.order, seed: f.seed }));
const mine = f => ({ pace: f.pace, tempo: f.tempo, strategy: f.sel, order: f.order, seed: f.seed });
const conv = c => ({ noMemo: { k: "noNotes" }, fixMax: { k: "maxFixes", n: c.n }, startRows: { k: "startRows", rows: c.rows, n: c.n }, digitSeal: { k: "digitSeal", d: c.d, n: c.n }, keepBoxes: { k: "keepZones", zones: c.boxes, need: c.need }, perfect: { k: "flawless" } })[c.k];
const COND = [[], [{ k: "noMemo" }], [{ k: "fixMax", n: 1 }], [{ k: "fixMax", n: 0 }], [{ k: "startRows", rows: [6, 7, 8], n: 5 }], [{ k: "digitSeal", d: 9, n: 20 }], [{ k: "perfect" }], [{ k: "keepBoxes", boxes: [0, 4, 8], need: 2 }]];

test("상대 시간표: 기존 RIVAL.plan 과 숫자까지 같다 (성향 전부 × 문제 40개, 조건 포함)", () => {
  let n = 0;
  for (const { puz } of FIX) for (const f of PROFILES) for (const c of [[], COND[4], COND[5]]) {
    if (c.length && !L.COND.feasible(puz, c).ok) continue; const a = planRival(puz, mine(f), 480, c.map(conv)), b = plain(L.RIVAL.plan(puz, { ...f, cond: c }, 480));
    assert.deepEqual([a.ok, a.end, a.zoneAt, a.ticks.map(x => [x.t, x.i, x.d, x.how])], [b.ok, b.end, b.boxAt, b.ticks.map(x => [x.t, x.i, x.d, HOW[x.k]])]); n++;
  }
  assert.ok(n > 1000, n);
});
test("속도 곡선: 지점 지정 곡선과 균등 곡선", () => {
  assert.equal(tempoAt([1, 2, 3], .25), 1.5); assert.equal(tempoAt([[0, 1], [.5, 2], [1, 3]], .25), 1.5); assert.equal(tempoAt([[.2, 5], [.8, 1]], 0), 5); assert.equal(tempoAt([[.2, 5], [.8, 1]], 1), 1); assert.equal(tempoAt([1, 2, 3, 4, 5], 1), 5); assert.equal(tempoAt([7], .3), 7);
  const { puz } = FIX[0], fast = planRival(puz, { pace: 1, tempo: [[0, .3], [1, 3]], seed: 1 }, 480), slow = planRival(puz, { pace: 1, tempo: [[0, 3], [1, .3]], seed: 1 }, 480), half = p => p.ticks[p.ticks.length >> 1].t;
  assert.ok(half(fast) < half(slow)); assert.equal(fast.end, slow.end);
});
test("시간표의 수는 모두 정답이고, 못 푸는 문제는 ok=false", () => {
  for (const { puz, sol } of FIX) assert.ok(planRival(puz, { pace: 1 }, 480).ticks.every(x => sol[x.i] === x.d));
  assert.equal(planRival(S.parseGrid("800000000003600000070090200050007000000045700000100030001000068008500010090000400"), { pace: 1 }, 480).ok, false);
});

function randomLog(puz, sol, plan, rng, { slow = 1, wrong = .08, sub = .15 } = {}) {
  const log = []; const order = plan.ticks.slice(); let t = 0; const step = plan.end * slow / order.length, r3 = x => Math.round(x * 1000) / 1000;
  if (rng() < .5) order.sort((a, b) => S.BOX(a.i) - S.BOX(b.i));
  for (const x of order) { t = r3(t + step * (.4 + rng() * 1.2)); if (rng() < .1) log.push({ t, a: "n", i: x.i, d: x.d }); if (rng() < wrong) { log.push({ t, a: "p", i: x.i, d: x.d % 9 + 1 }); if (rng() < .5) log.push({ t, a: "e", i: x.i }); } log.push({ t, a: "p", i: x.i, d: x.d }); }
  if (rng() < sub) { const x = order[3], y = log.filter(e => e.a === "p" && e.i === x.i).at(-1); y.d = x.d % 9 + 1; log.push({ t, a: "sub", bad: [x.i] }); t = r3(t + 3); log.push({ t, a: "p", i: x.i, d: x.d }); }
  if (rng() < .95) log.push({ t, a: "end" }); return log;
}
test("판정·조건·경기 분석·막힌 국면: 무작위 기록 2400건이 기존과 같다", () => {
  const rng = createRng("judge"), seen = new Set(), keyMap = { zone44: "zone-4-4", zone5: "zone-fifth", zone: "zone-score", mid: "mid-lost", submit: "wrong-submit", comeback: "comeback", overtaken: "overtaken", swing: "swing", wire: "wire-to-wire", pass: "pass", close: "photo-finish", behind: "behind" };
  for (let n = 0; n < 800; n++) {
    const { puz, sol } = FIX[n % 40], f = PROFILES[n % PROFILES.length], a = planRival(puz, mine(f), 480), b = L.RIVAL.plan(puz, f, 480), log = randomLog(puz, sol, a, rng, { slow: .7 + rng() * .6 });
    for (const mode of ["race", "clean", "zone"]) {
      const c = COND[(rng() * COND.length) | 0], mid = mode === "race" && rng() < .3, strict = rng() < .5; if (c[0] && c[0].k === "keepBoxes" && mode !== "zone") continue;
      const x = judge(mode, puz, sol, log, a, { constraints: c.map(conv), mid, strict }), y = plain(L.VERDICT.judge(mode, puz, sol, log, b, { cond: c, mid: mid ? 1 : 0, strict }));
      assert.deepEqual([x.win, x.perfect, x.gap, x.limit, x.mine, x.slips.length], [y.win, y.perfect, y.gap, y.limit, y.mine, y.r.slips.length]); assert.equal(x.cause, y.cause === "cond" ? "constraint" : y.cause); seen.add(mode + ":" + x.cause);
      if (x.zones) assert.deepEqual(x.zones.map(z => [z.player, z.rival, z.lost, z.mine]), y.boxes.map(z => [z.me, z.him, z.lost, z.mine])); if (c.length) assert.equal(x.constraints.ok, y.cond.ok);
      const end = x.sec || 0, A = analyzeDuel({ mode, puz, log, plan: a, v: x, end }), B = plain(L.MATCH.analyze({ mode, puz, sol, log, plan: b, v: L.VERDICT.judge(mode, puz, sol, log, b, { cond: c, mid: mid ? 1 : 0, strict }), opt: {}, sec: end })), side = w => w === "me" ? "player" : w === "him" ? "rival" : w;
      if (A.lead) assert.deepEqual([A.lead.first, A.lead.firstAt, A.lead.maxBehind, A.lead.maxAhead, A.lead.changes.map(q => [q.t, q.to])], [side(B.lead.first), B.lead.firstAt, B.lead.maxBehind, B.lead.maxAhead, B.lead.changes.map(q => [q.t, side(q.to)])]);
      if (A.zone) assert.deepEqual([A.zone.tie44, A.zone.final.player, A.zone.fifth && A.zone.fifth.zone], [B.zone.tie44, B.zone.final.me, B.zone.fifth && B.zone.fifth.b]);
      if (mode !== "clean" && x.cause !== "constraint") assert.equal(A.key && A.key.code, B.key ? keyMap[B.key.k] : null);
      for (const T of [30, 200, 400]) { const cut = log.filter(e => e.t <= T); assert.deepEqual(zoneOwners(replayLog(puz, null, cut).zoneAt, a, T), plain(L.VERDICT.zoneLive(L.VERDICT.replay(puz, null, cut).at, b, T, []))); }
    }
    const P = stuckMoments(puz, sol, log), Q = plain(L.REVIEW.find(puz, sol, log)); assert.deepEqual(P.map(q => [q.at, q.gap, q.board, q.options]), Q.map(q => [q.at, q.gap, q.g, q.moves]));
    if (log.at(-1).a === "end") assert.deepEqual(planFromLog(puz, log).ticks.map(q => [q.t, q.i, q.d]), plain(L.GHOST.fromLog(puz, log)).ticks.map(q => [q.t, q.i, q.d]));
  }
  for (const c of ["race:null", "race:slow", "race:submit", "race:mid", "race:constraint", "race:unfinished", "clean:null", "clean:slow", "zone:null", "zone:zones", "zone:submit"]) assert.ok(seen.has(c), "안 나온 경우 " + c);
});
test("조건: 막는 입력과 풀 수 있는지가 기존과 같다", () => {
  const rng = createRng("cond"), ri = n => (rng() * n) | 0, ACT = { place: "place", erase: "erase", undo: "undo", note: "memo" };
  for (const { puz } of FIX) for (const c of COND) {
    assert.equal(K.feasible(puz, c.map(conv)), L.COND.feasible(puz, c).ok); const g = puz.slice(), log = []; let t = 0;
    for (let k = 0; k < 40; k++) { const i = ri(81), d = 1 + ri(9), act = Object.keys(ACT)[ri(4)]; if (puz[i]) continue; const v = act === "undo" && rng() < .5 ? 0 : d;
      assert.equal(!!K.blockReason({ puz, g, log, constraints: c.map(conv) }, act, i, act === "erase" ? undefined : v), !!L.COND.blocks({ puz, g, log, cond: c }, ACT[act], i, act === "erase" ? undefined : v));
      if (rng() < .7) { g[i] = d; log.push({ t: ++t, a: "p", i, d }); } else if (g[i]) { g[i] = 0; log.push({ t: ++t, a: "e", i }); } }
  }
  for (const { puz } of FIX) { assert.deepEqual(K.rivalZones(puz), plain(L.BOUT.hisBoxes(puz))); const r = K.resolveConstraints([{ k: "digitSeal", d: "auto", n: 20 }], puz); const q = L.BOUT.make({ kind: "deep", id: "blackHat", tier: 2 }, { puz, sol: puz }); assert.equal(r && r[0].d, q && q.opt.cond[0].d); }
});

/* ── 진행 엔진 ── */
const rival = { id: "t", pace: .9, tempo: [.8, 1, 1.2], strategy: "sweep", seed: 7 };
const prep = o => { const r = D.prepareDuel({ mode: "race", puzzle: FIX[0].puz, rival, ...o }); assert.ok(r.ok, r.code + " " + r.detail); return r.spec; };
/** 입력 목록 [ms, 이름, …인자] 를 정해진 간격으로 tick 하며 흘려보낸다 */
function run(spec, script, { step = 250, until = null } = {}) {
  const c = manualClock(5000), d = D.createDuel({ spec, now: c.now }), ev = [], out = []; d.on(e => ev.push(e)); d.start(); let t = 0;
  const go = to => { while (t + step < to) { c.advance(step); t += step; d.tick(); } c.advance(to - t); t = to; };
  for (const [ms, fn, ...a] of script) { go(ms); out.push(d[fn](...a)); } if (until) { go(until); d.tick(); } return { d, ev, out, c };
}
const solveAt = (sol, puz, sec, { order, wrong = 0 } = {}) => { const cells = order || puz.map((v, i) => v ? -1 : i).filter(i => i >= 0), n = cells.length; return cells.map((i, k) => [Math.round(sec * 1000 * (k + 1) / n), "place", i, k >= n - wrong ? sol[i] % 9 + 1 : sol[i]]); };
const F = FIX[0], END = planRival(F.puz, rival, S.parTime(F.puz, 2)).end;

test("추월전: 이김 · 늦음 · 틀린 제출 · 기권", () => {
  let r = run(prep(), [...solveAt(F.sol, F.puz, END - 5), [Math.round((END - 5) * 1000), "submit"]]); assert.deepEqual([r.d.result().win, r.d.result().perfect, r.d.result().cause], [true, true, null]); assert.equal(r.d.result().score.grade !== undefined, true); assert.equal(r.d.report().flow.win, true);
  r = run(prep(), solveAt(F.sol, F.puz, END + 20).filter(x => x[0] < END * 1000), { until: Math.round(END * 1000) }); assert.deepEqual([r.d.status, r.d.result().cause, r.d.result().endedAt], ["ended", "slow", END]); assert.equal(r.d.place(0, 1).code, "ended");
  r = run(prep(), [...solveAt(F.sol, F.puz, 200, { wrong: 1 }), [200000, "submit"]]); assert.deepEqual([r.d.result().win, r.d.result().cause, r.d.result().completed], [false, "submit", false]);
  r = run(prep(), [[1000, "forfeit"]]); assert.equal(r.d.result().cause, "forfeit"); assert.equal(r.d.submit().code, "ended");
  r = run(prep(), [[1000, "submit"]]); assert.equal(r.out[0].code, "not-full");
});
test("추월전: 상대와 같은 시각에 끝내면 진다", () => { const ms = Math.round(END * 1000), s = solveAt(F.sol, F.puz, END - 1); assert.equal(run(prep(), [...s, [ms, "submit"]]).d.result().cause, "slow"); assert.equal(run(prep(), [...s, [ms - 1, "submit"]]).d.result().win, true); });
test("끝까지 풀기(playOut): 질 것이 정해져도 이어서 풀고, 완주해도 진 것은 그대로다", () => {
  const r = run(prep({ rules: { playOut: true } }), [...solveAt(F.sol, F.puz, END + 30), [Math.round((END + 30) * 1000), "submit"]]); assert.ok(r.ev.some(e => e.type === "duel.locked" && e.cause === "slow")); const q = r.d.result(); assert.deepEqual([q.win, q.cause, q.completed], [false, "slow", true]); assert.ok(q.score.total > 0);
});
test("구역전: 다섯 구역으로 이김 · 상대가 다섯을 가져가면 바로 짐 · 감추기", () => {
  const z = { mode: "zone", rival: { ...rival, strategy: "target", pace: 1 } }, order = F.puz.map((v, i) => v ? -1 : i).filter(i => i >= 0).sort((a, b) => S.BOX(a) - S.BOX(b));
  let r = run(prep(z), [...solveAt(F.sol, F.puz, 250, { order }), [250000, "submit"]]); assert.equal(r.d.result().win, true); assert.ok(r.d.result().zones.player >= 5); assert.ok(r.ev.some(e => e.type === "zone.majority")); assert.ok(!r.ev.some(e => e.type === "rival.progress"), "구역전은 상대 개수를 기본으로 감춘다"); assert.equal(r.d.view().rival.filled, null);
  r = run(prep(z), [], { until: 700000 }); assert.equal(r.d.result().cause, "zones"); assert.equal(r.ev.filter(e => e.type === "zone.changed" && e.owner === "rival").length, 5);
  r = run(prep({ ...z, rules: { rivalZones: false } }), [], { until: 150000, step: 1000 }); assert.equal(r.d.status, "running"); assert.ok(!r.ev.some(e => e.type === "zone.changed")); assert.ok(r.d.view().zones.every(x => x === null));
});
test("정확성·혼자 풀기·제한 시간·제출 기회·자동 제출·처음 3분의 1", () => {
  const lim = Math.round(S.parTime(F.puz, 2) * .9 * 1000);
  let r = run(prep({ mode: "clean" }), [...solveAt(F.sol, F.puz, 100), [lim, "submit"]]); assert.equal(r.d.result().win, true, "제한과 같은 시각은 이김"); r = run(prep({ mode: "clean" }), [], { until: lim + 1 }); assert.deepEqual([r.d.result().cause, r.ev.some(e => e.type === "time.over")], ["slow", true]); assert.equal(r.d.view().rival, null);
  r = run(prep({ mode: "solo", rival: null, rules: { timeLimit: 60 } }), [], { until: 60001 }); assert.equal(r.d.result().cause, "time"); r = run(prep({ mode: "solo", rival: null, rules: { autoSubmit: true } }), solveAt(F.sol, F.puz, 100)); assert.equal(r.d.result().win, true);
  const s = solveAt(F.sol, F.puz, 100, { wrong: 1 }), last = s.at(-1); r = run(prep({ rules: { submissions: 2 } }), [...s, [100000, "submit"], [101000, "place", last[2], F.sol[last[2]]], [102000, "submit"]]); assert.equal(r.d.result().win, true); assert.equal(r.d.result().perfect, false); assert.equal(r.d.result().rejected, 1); const rj = r.ev.find(e => e.type === "submit.rejected"); assert.deepEqual(Object.keys(rj).sort(), ["left", "seq", "t", "type"], "어디가 틀렸는지 알리지 않는다"); assert.equal(r.d.result().score.acc, 22);
  r = run(prep({ mid: true }), [], { until: 400000 }); assert.equal(r.d.result().cause, "mid");
});
test("준비 단계 오류 코드", () => {
  const c = o => { const r = D.prepareDuel({ mode: "race", puzzle: F.puz, rival, ...o }); return r.ok ? "ok" : r.code; };
  assert.deepEqual([c({ mode: "x" }), c({ level: 9 }), c({ puzzle: "1" }), c({ rival: { pace: 0 } }), c({ rival: null }), c({ rules: { nope: 1 } }), c({ rules: { submissions: 0 } }), c({ constraints: [{ k: "?" }] }), c({ constraints: [{ k: "keepZones", zones: [0, 1, 2], need: 1 }] }), c({ mode: "zone", mid: true }), c({ puzzle: "800000000003600000070090200050007000000045700000100030001000068008500010090000400" }), c({})],
    ["mode", "level", "puzzle", "rival", "rival", "rules", "rules", "constraints", "constraints", "mid", "rival", "ok"]);
  assert.ok(!JSON.stringify(prep()).includes(F.sol.join("")), "설정에 정답이 없다");
});
test("재현: 같은 설정·같은 입력이면 tick 간격이 달라도 사건이 똑같다", () => {
  const rng = createRng("tick");
  for (const [k, o] of [{}, { mode: "zone", rival: { ...rival, strategy: "target" } }, { mode: "clean" }, { mid: true, rules: { playOut: true } }].entries()) {
    const f = FIX[k + 3], cells = f.puz.map((v, i) => v ? -1 : i).filter(i => i >= 0), sc = []; let t = 0;
    for (const i of cells) { t += 1000 + ((rng() * 9000) | 0); const x = rng(); if (x < .2) sc.push([t, "note", i, 3]); if (x > .9) { sc.push([t, "place", i, f.sol[i] % 9 + 1]); sc.push([t + 300, "undo"]); t += 300; } sc.push([t + 10, "place", i, f.sol[i]]); t += 10; } sc.push([t + 50, "submit"]);
    const spec = prep({ puzzle: f.puz, ...o }), a = run(spec, sc, { step: 16, until: t + 60000 }), b = run(spec, sc, { step: 977, until: t + 60000 }), c = run(spec, sc, { step: 1e9, until: t + 60000 }); assert.ok(a.ev.length > 40); assert.deepEqual(a.ev, b.ev); assert.deepEqual(a.ev, c.ev); assert.deepEqual(a.d.result(), c.d.result()); a.ev.forEach((e, j) => { if (j) assert.ok(e.t >= a.ev[j - 1].t && e.seq === a.ev[j - 1].seq + 1); });
  }
});
test("비노출: 맞게 두든 틀리게 두든 진행 중 사건·화면 값·저장본 크기가 구별되지 않는다", () => {
  for (const mode of ["race", "zone", "clean", "solo"]) for (const rules of [{}, { playOut: true, submissions: 3 }]) {
    const spec = prep({ mode, rules, rival: mode === "solo" ? null : { ...rival, strategy: "target" } }), cells = F.puz.map((v, i) => v ? -1 : i).filter(i => i >= 0), mk = w => cells.map((i, k) => [3000 * (k + 1), "place", i, w && k % 2 ? F.sol[i] % 9 + 1 : F.sol[i]]);
    const a = run(spec, mk(false), { until: 200000 }), b = run(spec, mk(true), { until: 200000 }); assert.notEqual(a.d.status, "ended"); assert.deepEqual(a.ev, b.ev); assert.deepEqual(a.out, b.out);
    const strip = v => { const { board, ...r } = v; return r; }; assert.deepEqual(strip(a.d.view()), strip(b.d.view())); assert.equal(b.d.result(), null); assert.equal(b.d.report(), null); assert.equal(b.d.record(), null);
    const s = JSON.stringify(b.d.snapshot()); assert.ok(!s.includes(F.sol.join(""))); assert.ok(!s.includes("ticks"));
  }
});
test("비노출: 상대가 둔 칸·숫자가 사건·화면 값·저장본 어디에도 없다", () => {
  const { d, ev } = run(prep({ mode: "race" }), [[5000, "place", F.puz.indexOf(0), 1]], { until: 150000 }); const OK = new Set(["seq", "t", "type", "filled", "total", "who", "index", "leader", "gap", "left", "mode", "zone", "owner", "player", "rival", "act", "cell", "cause", "win", "perfect"]);
  for (const e of ev) for (const k of Object.keys(e)) assert.ok(OK.has(k), k); assert.ok(ev.filter(e => "cell" in e).every(e => e.type === "player.input"));
  assert.deepEqual(Object.keys(d.view().rival).sort(), ["filled", "finished", "total"]); assert.deepEqual(Object.keys(d).filter(k => k.startsWith("_")), []);
});
test("저장·복구: 아무 때나 끊었다 이어도 이후 사건과 결과가 같다", () => {
  const rng = createRng("save");
  for (const o of [{}, { mode: "zone", rival: { ...rival, strategy: "focus" } }, { mode: "clean" }, { rules: { playOut: true, submissions: 2, peerNotes: true } }]) for (let q = 0; q < 6; q++) {
    const f = FIX[10 + q], spec = prep({ puzzle: f.puz, ...o }), c = manualClock(), d = D.createDuel({ spec, now: c.now }), cells = f.puz.map((v, i) => v ? -1 : i).filter(i => i >= 0), A = []; d.on(e => A.push(e)); d.start();
    const cut = 1 + ((rng() * (cells.length - 2)) | 0); let e2 = null, c2 = null, B = [];
    cells.forEach((i, k) => {
      if (k === cut) { d.note(i, 4); const snap = JSON.parse(JSON.stringify(d.snapshot())); c2 = manualClock(99999); e2 = D.createDuel({ spec: snap.spec, now: c2.now, saved: snap }); e2.on(e => B.push(e)); assert.equal(e2.status, d.status === "ended" ? "ended" : "paused"); const strip = v => { const { status, canSubmit, ...r } = v; return r; }; assert.deepEqual(strip(e2.view()), strip(d.view())); A.length = 0; if (e2.status === "paused") e2.resume(); B.length = 0; }
      const ms = 500 + ((rng() * 7000) | 0); c.advance(ms); if (c2) c2.advance(ms); d.tick(); if (e2) e2.tick(); for (const x of e2 ? [d, e2] : [d]) { if (k % 9 === 4) { x.place(i, f.sol[i] % 9 + 1); x.undo(); } x.place(i, f.sol[i]); } });
    d.submit(); e2.submit(); const noSeq = a => a.map(({ seq, ...r }) => r); assert.deepEqual(noSeq(A), noSeq(B)); assert.deepEqual(d.result(), e2.result()); assert.equal(d.status, "ended");
    const again = D.createDuel({ spec, now: c.now, saved: JSON.parse(JSON.stringify(d.snapshot())) }); assert.equal(again.status, "ended"); assert.deepEqual(again.result(), d.result());
  }
});
test("저장본의 엔진 버전이나 상대 시간표가 다르면 이어 하지 않고 알린다", () => { const { d } = run(prep(), [], { until: 5000 }), s = d.snapshot(); s.hash++; assert.throws(() => D.createDuel({ spec: s.spec, now: () => 0, saved: s }), e => e.code === "engine-mismatch"); });
test("멈춤: 멈춘 동안은 시간도 상대도 흐르지 않고 입력을 받지 않는다", () => { const c = manualClock(), d = D.createDuel({ spec: prep(), now: c.now }), ev = []; d.on(e => ev.push(e)); assert.equal(d.place(0, 1).code, "not-running"); d.start(); c.advance(20000); d.pause(); const n = ev.length, v = d.view(); c.advance(1e7); d.tick(); assert.equal(ev.length, n); assert.equal(d.view().sec, v.sec); assert.equal(d.place(F.puz.indexOf(0), 1).code, "not-running"); d.resume(); c.advance(1000); d.tick(); assert.equal(d.view().sec, 21); });
test("리플레이: 기록만으로 같은 사건·결과·판을 되살린다", () => {
  for (const [o, sc, until] of [[{}, [...solveAt(F.sol, F.puz, 300), [300000, "submit"]]], [{ mode: "zone" }, [], 900000], [{ mode: "clean" }, [], 900000], [{ mode: "race" }, [[3000, "note", F.puz.indexOf(0), 2], [9000, "forfeit"]]], [{ rules: { timeLimit: 30 } }, [], 60000], [{}, solveAt(F.sol, F.puz, 900).slice(0, 10), 900000], [{ mode: "solo", rival: null }, [...solveAt(F.sol, F.puz, 300, { wrong: 2 }), [300000, "submit"]]]]) {
    const { d, ev } = run(prep(o), sc, { until }), rec = JSON.parse(JSON.stringify(d.record())), R = D.openReplay(rec); assert.deepEqual(R.events, ev.filter(e => !/paused|resumed|input/.test(e.type)).map((e, k) => ({ ...e, seq: R.events[k] && R.events[k].seq }))); assert.deepEqual(R.result, d.result());
    assert.deepEqual(R.at(R.duration).board.filter((v, i) => v !== d.view().board[i]).length <= 2, true); assert.equal(R.at(0).filled, 0); assert.ok(!("rivalMoves" in R.at(5))); if (o.mode !== "solo") assert.equal(R.at(60, { revealRival: true }).rivalMoves.length, R.at(60).rivalFilled);
  }
});
test("과거 기록과 추월전", () => { const { d } = run(prep(), [...solveAt(F.sol, F.puz, 300), [300000, "submit"]]), ghost = d.record().log; const s = prep({ rival: null, ghost }), a = run(s, [...solveAt(F.sol, F.puz, 299), [299000, "submit"]]); assert.equal(a.d.result().win, true); assert.equal(run(s, [], { until: 300000 }).d.result().cause, "slow"); assert.equal(D.prepareDuel({ mode: "zone", puzzle: F.puz, ghost }).code, "ghost"); assert.equal(D.prepareDuel({ mode: "race", puzzle: FIX[1].puz, ghost }).ok, false); });
test("조건이 걸린 경기: 막힌 입력은 코드로 알리고 기록하지 않는다", () => { const i = F.puz.indexOf(0), r = run(prep({ constraints: [{ k: "noNotes" }, { k: "maxFixes", n: 0 }] }), [[10, "note", i, 1], [20, "place", i, 1], [30, "place", i, 2], [40, "undo"], [50, "erase", i]]); assert.deepEqual(r.out.map(x => x.code), ["c.noNotes", null, "c.maxFixes", "c.maxFixes", "c.maxFixes"]); assert.equal(r.d.view().constraints[1].left, 0); });
