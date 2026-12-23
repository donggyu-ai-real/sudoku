/* 마탑 진행. 층 입장 → 판 준비 → 경기 → 정산 → 다음 판 또는 돌파.
   경기 자체는 대결 엔진이 맡고, 여기서는 순서·기록·보상·해금만 다룬다. */
import { generateAsync } from "../sudoku/generator.js";
import { prepareDuel } from "../duel/duel.js";
import { createEmitter } from "../core/emitter.js";
import { seedOf } from "../core/rng.js";
import { checkGoals } from "./goals.js";
import * as P from "./progress.js";

const clone = x => JSON.parse(JSON.stringify(x));

/** data: loadTower().tower · device: 기기 id · now: 벽시계(ms)
    save({progress}|{active}) → {ok, code}: 바뀔 때마다 부른다. 실패해도 진행은 메모리에 남는다
    supply(층 id, {tries, practice}) → 이번 도전에 쓸 rounds(loadTower 를 거친 모양). 문제를 미리 골라 둔 층에서 쓴다. 없으면 층 데이터 그대로
    lumi: {start 처음 주는 수, floors 최초 돌파 때 하나씩 더 주는 층 id들}
    latest() → 저장소의 최신 진행. 다른 탭이 그사이 진행했을 수 있어 입장 직전에 한 번 본다 */
export function createTower({ data, device, now = Date.now, progress = P.emptyProgress(), active = null, save = () => ({ ok: true }), latest = null, supply = null, lumi = { start: 0, floors: [] }, make = generateAsync }) {
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(device || "")) throw new TypeError("기기 id 형식");
  let S = progress, A = active, busy = null; const em = createEmitter(); const no = (code, x) => ({ ok: false, code, ...x });
  const put = o => { const r = save(o); if (r && !r.ok) em.emit({ type: "save.failed", code: r.code }); return !r || r.ok; };
  // 정산까지 끝났는데 진행 중 표시만 남은 경우(정산 직후 꺼짐)를 정리한다
  if (A && !A.practice && P.isSettled(S, A.id)) { A = null; put({ active: null }); }

  const info = f => ({ id: f.id, no: f.no, rival: f.rival, bestOf: f.bestOf, tags: f.tags.slice(), rounds: f.rounds.map(r => ({ mode: r.mode, level: r.level, rival: r.rival && r.rival.id, constraints: clone(r.constraints), goals: clone(r.goals), mid: r.mid })), rewards: clone(f.rewards), unlocked: P.isUnlocked(S, f), ...P.floorStats(S, f.id) });
  const need = a => (a.bestOf + 1) / 2, points = a => [a.results.filter(r => r.win).length, a.results.filter(r => !r.win).length];
  const activeInfo = () => A && ({ id: A.id, floor: A.floor, no: A.no, practice: A.practice, bestOf: A.bestOf, need: need(A), round: A.round, points: points(A), results: clone(A.results), ready: !!A.spec, saved: !!A.duel });

  const fresh = () => { if (latest) S = P.mergeProgress(S, latest()); };
  /** 루미의 마법 사용권. 잔액은 저장하지 않고 늘 계산한다. 합친 뒤 더 쓴 것이 드러나면 빚으로 남고 0 으로 보인다 */
  const purse = () => { const earned = lumi.start + lumi.floors.filter(id => P.isCleared(S, id)).length, used = P.lumiSpent(S); return { earned, used, left: Math.max(0, earned - used) }; };

  function closeAttempt(outcome, last) {
    if (!A.practice) { fresh(); if (!A) return no("stale"); }   // 다른 탭에서 쓴 사용권까지 보고 정산한다
    const a = A, best = a.results.filter(r => r.win && r.score !== null).sort((x, y) => y.score - x.score || x.sec - y.sec)[0] || null, f = data.floor(a.floor), was = new Set(data.floors.filter(x => P.isUnlocked(S, x)).map(x => x.id)), top = P.highestCleared(S, data);
    let r = { firstClear: false, granted: [], newBest: false, newFast: false };
    if (!a.practice) {
      r = P.settleAttempt(S, { id: a.id, floor: a.floor, no: a.no, outcome, at: now(), score: best ? best.score : null, sec: best ? best.sec : null, cause: last && last.cause, points: points(a), first: a.rewards.first, repeat: a.rewards.repeat }); S = r.S;
      put({ progress: S });      // 진행을 먼저 쓴다. 여기서 꺼져도 다시 열 때 두 번 정산되지 않는다
    }
    A = null; put({ active: null });
    const out = { type: "attempt.settled", id: a.id, floor: a.floor, no: a.no, practice: a.practice, outcome, points: points(a), firstClear: r.firstClear, rewards: r.granted, newBest: r.newBest, newFast: r.newFast, aided: a.practice ? a.results.some(x => x.lumi) : !!r.aided, firstSolo: !!r.firstSolo }; em.emit(out);
    if (!a.practice) { data.floors.filter(x => !was.has(x.id) && P.isUnlocked(S, x)).forEach(x => em.emit({ type: "floor.unlocked", floor: x.id, no: x.no })); const t = P.highestCleared(S, data); if (t > top) em.emit({ type: "tower.highest", no: t }); }
    return { ok: true, code: null, done: true, ...out, floorKnown: !!f };
  }

  return {
    on: em.on,
    floors: () => data.floors.map(info), floor: id => { const f = data.floor(id); return f && info(f); },
    summary: () => ({ highest: P.highestCleared(S, data), top: data.top, cleared: data.floors.filter(f => P.isCleared(S, f.id)).length, wallet: P.wallet(S), history: clone(S.history) }),
    active: activeInfo, get progress() { return clone(S); }, get activeState() { return A && clone(A); },
    /** 동기화·복원으로 바뀐 진행을 받아들인다. 합쳐진 것이면 진행 중인 도전은 그대로 두고,
        되돌리거나 초기화한 것(세대가 다름)이면 그 도전도 없던 일이 된다 */
    adopt(p) { const cut = p.epoch !== S.epoch && !!A && !A.practice; S = clone(p); if (cut) { A = null; put({ active: null }); } return { dropped: cut }; },

    /** 층에 들어간다. practice 는 기록과 보상이 없다. force 는 개발 도구 전용(잠긴 층 입장) */
    enter(floorId, { practice = false, force = false } = {}) {
      const f = data.floor(floorId); fresh(); if (!f) return no("no-floor"); if (A) return no("active-exists", { active: activeInfo() }); if (!P.isUnlocked(S, f) && !force) return no("locked");
      const rounds = supply ? supply(f.id, { tries: P.floorStats(S, f.id).tries, practice }) : f.rounds; if (!Array.isArray(rounds) || !rounds.length || rounds.length > f.bestOf) return no("rounds");
      let id; if (practice) id = "practice:" + now(); else { const r = P.beginAttempt(S, f.id, device); S = r.S; id = r.id; }
      A = { v: 1, id, floor: f.id, no: f.no, rev: f.rev, practice, seed: seedOf(data.id, f.id, f.rev, f.puzzles === "same" ? "same" : id), bestOf: f.bestOf, rounds: clone(rounds), rewards: clone(f.rewards), round: 0, results: [], spec: null, duel: null, at: now() };
      if (!practice) put({ progress: S }); put({ active: A });   // 번호를 먼저 남긴다: 같은 번호를 두 번 쓰지 않게
      em.emit({ type: "floor.entered", id, floor: f.id, no: f.no, practice, bestOf: f.bestOf }); return { ok: true, code: null, active: activeInfo() };
    },
    /** 이번 판의 경기 설정을 만든다. 이미 만들었으면 그대로 준다.
        플레이어가 구역을 골라야 하면 code:"need-zones" 와 문제를 준다. 고른 뒤 playerZones 를 넣어 다시 부른다 */
    prepareRound(o = {}) { if (!A) return Promise.resolve(no("no-active")); if (A.spec) return Promise.resolve({ ok: true, code: null, spec: clone(A.spec), saved: A.duel && clone(A.duel) }); return busy || (busy = prepare(o).finally(() => { busy = null; })); },
    /** 진행 중인 경기 저장본을 붙인다 */
    keep(snapshot) { if (!A || !A.spec) return no("no-active"); A.duel = clone(snapshot); return { ok: put({ active: A }), code: null }; },
    /** 한 판 정산. id 와 round 가 지금 것과 다르면(두 번 누름, 늦게 온 결과) 무시한다 */
    settleRound({ id, round, result }) {
      if (!A || A.id !== id || A.round !== round || !A.spec) return no("stale"); if (!result) return no("not-ended");
      const R = A.rounds[round % A.rounds.length], g = checkGoals(R.goals, result, A.spec), win = result.win && g.ok, r = { win, cause: win ? null : result.win ? "goal" : result.cause, score: result.score ? result.score.total : null, sec: result.sec, perfect: result.perfect, goals: g.list, ...(result.assisted ? { lumi: 1 } : {}) };
      if (result.implausible && result.win) { A.results.push({ ...r, win: false, cause: "implausible" }); return closeAttempt("void", { cause: "implausible" }); }
      A.results.push(r); const [p, q] = points(A); em.emit({ type: "round.settled", id, floor: A.floor, round, win, cause: r.cause, points: [p, q], need: need(A) });
      if (p >= need(A)) return closeAttempt("win", r); if (q >= need(A)) return closeAttempt("loss", r);
      A.round++; A.spec = null; A.duel = null; put({ active: A }); return { ok: true, code: null, done: false, win, cause: r.cause, points: [p, q], next: A.round };
    },
    lumi: purse,
    /** 이 판에서 쓴 기록 {at, floor, cell} 또는 null */
    lumiAt(id, round) { const x = (S.lumi || {})[P.lumiKey(id, round)]; return x ? { ...x } : null; },
    /** 사용권 하나를 쓴다. 기록이 저장된 것을 확인한 뒤에만 ok 다. 그다음에 duel.assist(cell) 를 부른다.
        같은 판·같은 칸으로 다시 부르면 또 쓰지 않고 ok, 같은 판 다른 칸이면 "used" */
    useLumi({ id, round, cell }) {
      if (!A || A.id !== id || A.round !== round || !A.spec) return no("stale"); if (!Number.isInteger(cell) || cell < 0 || cell > 80) return no("input"); if (A.practice) return { ok: true, code: null, free: true };
      fresh(); if (!A || P.isSettled(S, id)) return no("stale"); const key = P.lumiKey(id, round), was = (S.lumi || {})[key]; if (was) return was.cell === cell ? { ok: true, code: null, again: true } : no("used", { cell: was.cell });
      if (purse().left < 1) return no("none"); const next = P.joinLumi(clone(S), { [key]: { at: now(), floor: A.floor, cell } }), r = save({ progress: next, strict: true }); if (r && !r.ok) return no("save", { detail: r.code });
      S = next; em.emit({ type: "tower.lumi", id, floor: A.floor, round }); return { ok: true, code: null };
    },
    /** 도전을 그만둔다. 시작한 도전은 횟수에 남는다 */
    abandon() { return A ? closeAttempt("quit", null) : no("no-active"); },
    /** 엔진 버전이 달라 이어 할 수 없을 때: 승패 없이 닫는다 */
    voidActive() { return A ? closeAttempt("void", { cause: "engine-mismatch" }) : no("no-active"); }
  };

  async function prepare({ playerZones = null, signal } = {}) {
    const id = A.id, round = A.round, R = A.rounds[round % A.rounds.length], needZones = R.constraints.some(c => c.k === "keepZones" && c.zones === "player"); let why = "no-puzzle";
    for (let n = 0; n < 40; n++) {
      const puz = R.puzzle || (await make(R.level, seedOf(A.seed, round, n), { signal })).puz; if (!A || A.id !== id || A.round !== round) return no("stale");
      const base = { mode: R.mode, puzzle: puz, level: R.level, rival: R.rival, constraints: R.constraints, mid: R.mid, rules: R.rules };
      // 구역을 고르기 전에도 나머지 조건으로 쓸 수 있는 문제인지 먼저 본다
      const pre = needZones ? prepareDuel({ ...base, constraints: R.constraints.filter(c => c.k !== "keepZones") }) : prepareDuel(base);
      if (!pre.ok) { why = pre.code; if (R.puzzle) break; continue; }
      if (needZones && !playerZones) return no("need-zones", { puzzle: pre.spec.puzzle });
      const r = needZones ? prepareDuel({ ...base, playerZones }) : pre; if (!r.ok) return no(r.code, { detail: r.detail });
      A.spec = r.spec; put({ active: A }); em.emit({ type: "round.ready", id, floor: A.floor, round, mode: R.mode }); return { ok: true, code: null, spec: clone(r.spec), saved: null };
    }
    return no("no-puzzle", { detail: why });
  }
}
