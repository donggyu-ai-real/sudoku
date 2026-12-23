/* 경기 진행. 입력을 받고, 시간을 따라 사건을 내보내고, 끝나면 판정한다.
   지키는 것
     - 진행 중에는 정답 여부를 어떤 값으로도 내보내지 않는다. 제출하기 전에는 엔진도 비교하지 않는다.
     - 상대가 놓은 칸과 숫자는 내보내지 않는다. 개수와 구역 주인만 알린다.
     - 화면을 모른다. 문장·색·소리 대신 코드와 값만 준다.
     - 사건의 내용·순서·시각은 tick 을 얼마나 자주 부르든 같다. */
import { formatGrid, parseGrid, blanksOf, BOX } from "../sudoku/grid.js";
import { verifyPuzzle } from "../sudoku/search.js";
import { LEVELS, parTime } from "../sudoku/levels.js";
import { createSession } from "../sudoku/session.js";
import { encodeLog, decodeLog } from "../sudoku/log.js";
import { score, implausible } from "../sudoku/scoring.js";
import { createStopwatch } from "../core/clock.js";
import { createEmitter } from "../core/emitter.js";
import { seedOf } from "../core/rng.js";
import { planRival, planFromLog, validateProfile, RIVAL_REV } from "./rival.js";
import { MODES, judge, zoneOwners } from "./judge.js";
import { KINDS, resolveConstraints, blockReason, constraintStatus } from "./constraints.js";
import { analyzeDuel, stuckMoments } from "./review.js";

export const DUEL_REV = 1;
/** 규칙 기본값
    submissions   제출 기회. 틀린 제출이 이 횟수에 닿으면 진다. 그 전에는 "받아들여지지 않음"만 알린다
    autoSubmit    마지막 칸을 채우면 바로 제출할지
    playOut       질 것이 정해진 뒤에도 끝까지 풀게 할지
    rivalProgress 상대가 채운 개수를 알릴지 (구역전은 기본으로 감춘다)
    rivalZones    상대가 차지한 구역을 알릴지
    timeLimit     제한 시간(초). null 이면 없음
    peerNotes     숫자를 놓을 때 같은 줄·구역의 메모를 정리할지 */
export const DEFAULT_RULES = { submissions: 1, autoSubmit: false, playOut: false, rivalProgress: true, rivalZones: true, timeLimit: null, peerNotes: false };

const planOf = s => s.mode === "solo" ? null : s.ghost ? planFromLog(parseGrid(s.puzzle), decodeLog(s.ghost)) : planRival(parseGrid(s.puzzle), s.rival, s.par, s.constraints.filter(c => c.k === "startRows" || c.k === "digitSeal"));
const planHash = p => p ? seedOf(p.end, ...p.ticks.flatMap(x => [x.t, x.i, x.d])) : 0;

/** 경기 설정을 검사하고 그대로 저장할 수 있는 spec 으로 만든다. 정답은 넣지 않는다.
    → {ok:true, spec} | {ok:false, code} */
export function prepareDuel({ mode, puzzle, level = 2, par = null, rival = null, ghost = null, constraints = [], playerZones = null, mid = false, rules = {} }) {
  const no = (code, detail) => ({ ok: false, code, ...(detail ? { detail } : {}) });
  if (!MODES.includes(mode)) return no("mode"); if (!LEVELS[level]) return no("level");
  for (const k of Object.keys(rules)) if (!(k in DEFAULT_RULES)) return no("rules", k);
  const R = { ...DEFAULT_RULES, ...(mode === "zone" ? { rivalProgress: false } : {}), ...rules };
  if (!(Number.isInteger(R.submissions) && R.submissions >= 1) || (R.timeLimit !== null && !(R.timeLimit > 0))) return no("rules");
  if (!Array.isArray(constraints) || constraints.some(c => !c || !KINDS.includes(c.k))) return no("constraints");
  if (constraints.some(c => c.k === "keepZones") && mode !== "zone") return no("constraints", "keepZones");
  if (mid && mode !== "race") return no("mid");
  const v = verifyPuzzle(puzzle); if (!v.ok) return no("puzzle", v.code); const puz = v.puzzle;
  if (mode === "zone" && Array.from({ length: 9 }, (_, b) => b).some(b => puz.every((x, i) => BOX(i) !== b || x))) return no("puzzle", "zone-already-full");
  if (mode !== "solo") {
    if (ghost && mode !== "race") return no("ghost"); if (!ghost) { const e = validateProfile(rival); if (e.length) return no("rival", e.join(",")); }
  }
  const cs = resolveConstraints(constraints, puz, { playerZones }); if (!cs) return no("constraints", "unsolvable");
  let prof = null; if (mode !== "solo" && !ghost) {
    const { pace, tempo = [1, 1, 1], strategy = "plain", order, seed = 1, id = null } = rival; prof = { id, pace, tempo, strategy, seed, ...(order ? { order: order.slice() } : {}) };
    const kz = cs.find(c => c.k === "keepZones"); if (kz) { prof.strategy = "target"; prof.order = kz.zones.concat((order || [4, 0, 1, 2, 3, 5, 6, 7, 8]).filter(b => !kz.zones.includes(b))); }
  }
  const spec = { v: 1, rev: { duel: DUEL_REV, rival: RIVAL_REV }, mode, puzzle: formatGrid(puz), level, par: par || parTime(puz, level), rival: prof, ghost: ghost || null, constraints: cs, mid: !!mid, rules: R };
  let p; try { p = planOf(spec); } catch { return no("ghost"); } if (p && !p.ok) return no(ghost ? "ghost" : "rival", "cannot-finish");
  return { ok: true, spec };
}

/** 경기 하나. now: 밀리초 시계. saved: snapshot() 으로 저장한 것 */
export function createDuel({ spec, now, saved = null }) { return build(spec, now, saved, null); }

/** 리플레이·복구가 함께 쓰는 내부 함수. script 가 있으면 기록을 그대로 흘려보내고 사건을 모은다 */
export function build(spec, now, saved, script) {
  const v0 = verifyPuzzle(spec.puzzle); if (!v0.ok) throw new Error("문제가 잘못됐다: " + v0.code);
  const puz = v0.puzzle, sol = v0.solution, plan = planOf(spec), hash = planHash(plan), rules = spec.rules, blanks = blanksOf(puz), mode = spec.mode;
  const src = saved || script;
  if (src && (src.hash !== hash || spec.rev.duel !== DUEL_REV)) { const e = new Error("다른 버전의 엔진에서 저장한 경기다"); e.code = "engine-mismatch"; throw e; }

  const em = createEmitter(), collected = []; let mute = !!saved, seq = 0;
  let status = "ready", sw = createStopwatch(now || (() => 0), saved ? saved.ms : 0), nowMs = 0;
  let filled = 0, lead = null, locked = null, rejected = 0, result = null, rivalCount = 0, rivalDone = false, k = 0; const marks = { player: 0, rival: 0 }, stretch = { player: false, rival: false };
  let owners = Array(9).fill(0);
  const S = createSession({ puzzle: puz, time: () => nowMs / 1000, peerNotes: rules.peerNotes, guard: (a, i, d) => blockReason({ puz, g: S._g(), log: S._log, constraints: spec.constraints }, a, i, d), saved: src ? { log: "", hist: (saved && saved.session.hist) || [] } : null });

  const emit = (type, t, data) => { const e = { seq: ++seq, t, type, ...data }; if (script) collected.push(e); if (!mute) em.emit(e); };
  const need = [Math.ceil(blanks / 3), Math.ceil(blanks * 2 / 3), blanks];

  // 상대와 시간 쪽에서 일어날 일을 시각 순서로 늘어놓는다
  const line = [];
  if (plan) { plan.ticks.forEach((x, n) => line.push({ ms: Math.round(x.t * 1000), o: 0, k: "count", n: n + 1 })); if (mode === "zone") plan.zoneAt.forEach((t, b) => line.push({ ms: Math.round(t * 1000), o: 1, k: "zone", b })); line.push({ ms: Math.round(plan.end * 1000), o: 2, k: "end" }); }
  if (rules.timeLimit) line.push({ ms: Math.round(rules.timeLimit * 1000), o: 3, k: "limit", after: true });
  if (mode === "clean") { line.length = 0; line.push({ ms: Math.round(plan.end * 1000), o: 2, k: "limit", after: true, clean: true }); if (rules.timeLimit) line.push({ ms: Math.round(rules.timeLimit * 1000), o: 3, k: "limit", after: true }); }
  line.sort((a, b) => a.ms - b.ms || a.o - b.o);

  function advance(ms) {
    while (k < line.length && status !== "ended") {
      const x = line[k]; if (x.after ? ms <= x.ms : ms < x.ms) break; k++; const t = x.ms / 1000;
      if (x.k === "count") {
        rivalCount = x.n;
        if (rules.rivalProgress && mode !== "solo") emit("rival.progress", t, { filled: x.n, total: plan.ticks.length });
        if (mode === "race") { while (marks.rival < 3 && x.n >= Math.ceil(plan.ticks.length * (marks.rival + 1) / 3)) { marks.rival++; if (rules.rivalProgress || spec.mid) emit("checkpoint", t, { who: "rival", index: marks.rival }); if (spec.mid && marks.rival === 1 && marks.player < 1) lock("mid", t); if (status === "ended") return; } if (rules.rivalProgress) { near("rival", plan.ticks.length - x.n, t); leader(t); } }
      } else if (x.k === "zone") zones(t);
      else if (x.k === "end") { rivalDone = true; if (mode === "race" || rules.rivalProgress) emit("rival.finished", t, {}); if (mode === "race") lock("slow", t); }
      else if (x.k === "limit") { emit("time.over", t, {}); lock(x.clean ? "slow" : "time", t); }
    }
  }
  function near(who, left, t) { if (!stretch[who] && left <= 10) { stretch[who] = true; emit("final.stretch", t, { who, left }); } }
  function leader(t) { const w = filled > rivalCount ? "player" : filled < rivalCount ? "rival" : null; if (w !== lead) { lead = w; emit("lead.changed", t, { leader: w, gap: Math.abs(filled - rivalCount) }); } }
  function zones(t) {
    const r = zoneAtNow(), nw = zoneOwners(r, plan, t), cnt = () => ({ player: nw.filter(x => x === 1).length, rival: rules.rivalZones ? nw.filter(x => x === -1).length : null });
    nw.forEach((w, b) => { if (w === owners[b]) return; const was = owners[b]; owners[b] = w; if (w === -1 && !rules.rivalZones && was !== 1) return; emit("zone.changed", t, { zone: b, owner: w === 1 ? "player" : w === -1 && rules.rivalZones ? "rival" : null, ...cnt() }); });
    const p = nw.filter(x => x === 1).length, q = nw.filter(x => x === -1).length;
    if (p === 4 && q === 4 && rules.rivalZones && !zones.tie) { zones.tie = true; emit("zone.tie", t, {}); }
    if (p >= 5 && !zones.five) { zones.five = true; emit("zone.majority", t, { who: "player" }); }
    if (q >= 5) lock("zones", t);
  }
  // 구역을 마지막으로 다 채운 시각. 맞고 틀림은 보지 않는다
  const zAt = Array(9).fill(null);
  const zoneAtNow = () => zAt;

  function lock(cause, t) { if (locked || status === "ended") return; locked = cause; if (rules.playOut) emit("duel.locked", t, { cause }); else finish(cause, t); }

  function onPlayer(e) {
    if (e.a === "rj") { rejected++; emit("submit.rejected", e.t, { left: rules.submissions - rejected }); return; }
    if (e.a === "sub") { finish("submit", e.t); return; } if (e.a === "end") { finish(null, e.t); return; }
    if (e.a !== "p" && e.a !== "e") return;
    const g = S._g(); let n = 0; for (let i = 0; i < 81; i++) if (g[i] && !puz[i]) n++;
    if (mode === "zone") { const b = BOX(e.i); let full = true; for (let i = 0; i < 81; i++) if (BOX(i) === b && !g[i]) { full = false; break; } zAt[b] = full ? e.t : null; }
    if (n !== filled) {
      filled = n; emit("player.progress", e.t, { filled, total: blanks });
      while (marks.player < 3 && filled >= need[marks.player]) { marks.player++; emit("checkpoint", e.t, { who: "player", index: marks.player }); }
      if (mode === "race") { near("player", blanks - filled, e.t); if (rules.rivalProgress) leader(e.t); }
    }
    if (mode === "zone") zones(e.t);
    if (filled === blanks) emit("board.full", e.t, {});
  }

  function finish(cause, t) {
    if (status === "ended") return; status = "ended"; sw.stop(); const log = S._log.map(e => ({ ...e }));
    const v = judge(mode, puz, sol, log, plan, { constraints: spec.constraints, mid: spec.mid });
    if (cause && !v.win && v.cause === "unfinished") v.cause = cause; if (cause === "forfeit") { v.win = false; v.cause = "forfeit"; v.perfect = false; }
    if (v.win && locked) { v.win = false; v.cause = locked; v.perfect = false; }
    const done = v.sec !== null, ms = log.filter(e => e.a === "p" && !e.h).map(e => e.t * 1000);
    result = { win: v.win, cause: v.cause, perfect: v.perfect, completed: done, endedAt: t, sec: v.sec, slips: v.slips.length, rejected, filled, total: blanks,
      zones: v.zones ? { player: v.zones.filter(z => z.mine).length, rival: v.zones.filter(z => !z.mine && z.rival !== null && z.rival <= t).length } : null,
      constraints: v.constraints || null, score: done ? score({ sec: Math.round(v.sec), par: spec.par, rev: rejected }) : null, implausible: implausible(ms, t, spec.par), assisted: !!aid(), judge: v };
    emit("duel.ended", t, { win: v.win, cause: v.cause, perfect: v.perfect });
  }

  const no = code => ({ ok: false, code });
  // 루미의 마법: 고른 빈칸 하나만, 한 판에 한 번. 칸이 비어 있지 않으면 맞고 틀림과 상관없이 거절한다
  const aid = () => S._log.find(e => e.h) || null;
  const cannotAssist = i => status === "ended" ? "ended" : aid() ? "used" : !Number.isInteger(i) || i < 0 || i > 80 ? "input" : puz[i] ? "given" : S._g()[i] ? "filled" : null;
  function op(act, i, fn) {
    if (status === "ended") return no("ended"); if (status !== "running") return no("not-running");
    nowMs = sw.ms(); advance(nowMs); if (status === "ended") return no("ended");
    const r = fn(); if (!r.ok) return no(r.code);
    emit("player.input", nowMs / 1000, { act, cell: i }); r.events.forEach(onPlayer);
    if (rules.autoSubmit && status !== "ended" && S.full && act !== "note") submit();
    return { ok: true, code: null };
  }
  function submit() {
    if (status === "ended") return no("ended"); if (status !== "running") return no("not-running");
    nowMs = sw.ms(); advance(nowMs); if (status === "ended") return no("ended"); if (!S.full) return no("not-full");
    const g = S._g(), bad = []; for (let i = 0; i < 81; i++) if (g[i] !== sol[i]) bad.push(i);
    const e = !bad.length ? { a: "end" } : rejected + 1 < rules.submissions ? { a: "rj" } : { a: "sub", bad };
    S.mark(e).events.forEach(onPlayer); return { ok: true, code: null };
  }

  const duel = {
    on: em.on,
    get status() { return status; },
    start() { if (status !== "ready") return no("already"); status = "running"; sw.start(); emit("duel.started", 0, { mode }); nowMs = 0; advance(0); return { ok: true, code: null }; },
    pause() { if (status !== "running") return no("not-running"); nowMs = sw.ms(); advance(nowMs); if (status === "ended") return no("ended"); sw.stop(); status = "paused"; emit("duel.paused", nowMs / 1000, {}); return { ok: true, code: null }; },
    resume() { if (status !== "paused") return no("not-paused"); status = "running"; sw.start(); emit("duel.resumed", nowMs / 1000, {}); return { ok: true, code: null }; },
    /** 화면이 틈틈이 부른다. 지난 시간만큼의 사건을 순서대로 내보낸다 */
    tick() { if (status === "running") { nowMs = sw.ms(); advance(nowMs); } return status; },
    place: (i, d) => op("place", i, () => S.place(i, d)), erase: i => op("erase", i, () => S.erase(i)), note: (i, d) => op("note", i, () => S.note(i, d)), undo: () => op("undo", null, () => S.undo()),
    /** 정답을 알려 주는 단 하나의 길. 사용권을 셈한 뒤에만 부른다(tower.useLumi). canAssist 는 안 되는 까닭 또는 null.
        force: 값을 치렀는데 채우기 전에 꺼진 판을 되살릴 때만 쓴다(그 칸에 넣어 둔 숫자를 덮는다) */
    canAssist: cannotAssist,
    assist(i, { force = false } = {}) { const why = cannotAssist(i); return why && !(force && why === "filled") ? no(why) : op("assist", i, () => S.assist(i, sol[i])); },
    submit,
    forfeit() { if (status === "ended") return no("ended"); if (status === "running") { nowMs = sw.ms(); advance(nowMs); if (status === "ended") return no("ended"); } finish("forfeit", nowMs / 1000); return { ok: true, code: null }; },
    /** 지금 화면에 보여도 되는 것 전부. 정답 여부와 상대가 둔 자리는 들어 있지 않다 */
    view() {
      const g = S.board, hide = !rules.rivalProgress, end = status === "ended";
      return { status, mode, sec: (status === "running" ? sw.ms() : nowMs) / 1000, par: spec.par, limit: mode === "clean" ? plan.end : rules.timeLimit, puzzle: puz.slice(), board: g, notes: S.notes,
        filled, total: blanks, canUndo: S.canUndo, canSubmit: status === "running" && S.full, submissionsLeft: rules.submissions - rejected, locked, assist: { used: !!aid(), cell: aid() ? aid().i : null },
        rival: mode === "solo" || mode === "clean" ? null : { filled: hide ? null : rivalCount, total: hide ? null : plan.ticks.length, finished: hide && mode !== "race" ? null : rivalDone }, leader: mode === "race" && !hide ? lead : null,
        zones: mode === "zone" ? owners.map(o => o === 1 ? "player" : o === -1 && (rules.rivalZones || end) ? "rival" : null) : null, constraints: constraintStatus({ puz, g, log: S._log, constraints: spec.constraints }) };
    },
    /** 끝난 뒤에만 값이 있다 */
    result() { return result ? structuredClone(result) : null; },
    /** 끝난 뒤의 자세한 분석. 정답이 들어 있다 */
    report() { if (status !== "ended") return null; const log = S.log; return { solution: sol.slice(), flow: analyzeDuel({ mode, puz, log, plan, v: result.judge, end: result.endedAt }), stuck: stuckMoments(puz, sol, log) }; },
    /** 저장본. 정답과 상대 시간표는 넣지 않는다 */
    snapshot() { if (status === "running") { nowMs = sw.ms(); advance(nowMs); } const s = S.save(); return { v: 1, spec: structuredClone(spec), hash, ms: status === "running" ? sw.ms() : nowMs, started: status !== "ready", session: { log: s.log, hist: s.hist }, ended: status === "ended" ? { cause: result.cause, t: result.endedAt } : null }; },
    /** 리플레이용 기록 */
    record() { return status !== "ended" ? null : { v: 1, spec: structuredClone(spec), hash, log: encodeLog(S._log), ended: { cause: result.cause, t: result.endedAt }, summary: { win: result.win, cause: result.cause, perfect: result.perfect, sec: result.sec, score: result.score && result.score.total } }; }
  };

  if (src) {   // 복구·리플레이: 같은 길을 다시 밟는다
    const started = script || saved.started, endT = src.ended ? src.ended.t : null, log = decodeLog(script ? script.log : saved.session.log);
    if (started) {
      status = "running"; emit("duel.started", 0, { mode }); advance(0);
      for (const e of log) { if (status === "ended") break; nowMs = Math.round(e.t * 1000); advance(nowMs); if (status === "ended") break; S.feed(e); onPlayer(e); }
      const last = script ? Math.round(endT * 1000) : saved.ms;
      if (status !== "ended") { nowMs = last; advance(last + (src.ended && ["time", "slow"].includes(src.ended.cause) ? 1 : 0)); }
      if (status !== "ended") { if (src.ended) finish(src.ended.cause, endT); else { status = "paused"; nowMs = last; } }
    }
    mute = false;
  }
  if (script) { duel._events = collected; duel._plan = plan; }
  return duel;
}
