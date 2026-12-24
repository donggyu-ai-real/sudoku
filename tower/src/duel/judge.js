/* 판정. 화면이 아니라 플레이 기록과 상대 시간표만 본다. 기존 VERDICT 와 결과가 같다. */
import { BOX, blanksOf } from "../sudoku/grid.js";
import { checkConstraints } from "./constraints.js";

export const MODES = ["race", "zone", "clean", "solo"];

/** 기록을 다시 돌려 판정에 필요한 값을 뽑는다. sol 이 null 이면 정답과 비교하지 않는다(진행 중에 쓰는 방식) */
export function replayLog(puz, sol, log) {
  const g = puz.slice(), zoneAt = Array(9).fill(null), blanks = blanksOf(puz), marks = [Math.ceil(blanks / 3), Math.ceil(blanks * 2 / 3), blanks], markAt = [null, null, null], slips = [], subs = [], lost = new Set(); let end = null, n = 0;
  const full = b => g.every((v, i) => BOX(i) !== b || v);
  for (let b = 0; b < 9; b++) if (full(b)) zoneAt[b] = 0;
  for (const e of log) {
    if (e.a === "p" || e.a === "e") {
      const was = g[e.i]; g[e.i] = e.a === "p" ? e.d : 0; if (!was && g[e.i]) n++; if (was && !g[e.i]) n--;
      if (e.a === "p" && sol && e.d !== sol[e.i]) slips.push({ t: e.t, i: e.i, d: e.d });
      const b = BOX(e.i); zoneAt[b] = full(b) ? e.t : null; marks.forEach((m, k) => { if (markAt[k] === null && n >= m) markAt[k] = e.t; });
    } else if (e.a === "sub") { subs.push({ t: e.t, bad: e.bad.slice() }); for (const i of e.bad) { g[i] = 0; n--; lost.add(BOX(i)); zoneAt[BOX(i)] = null; } }
    else if (e.a === "end") end = e.t;
  }
  return { g, filled: n, zoneAt, slips, subs, end, markAt, lost: [...lost] };
}
export const rivalMarks = plan => { const n = plan.ticks.length; return [Math.ceil(n / 3), Math.ceil(n * 2 / 3), n].map(k => k ? plan.ticks[k - 1].t : 0); };

/** 구역 주인: 1 나 · -1 상대 · 0 아직. 같은 시각이면 상대 것 */
export function zoneOwners(zoneAt, plan, sec, lost = []) {
  return zoneAt.map((t, b) => { if (lost.includes(b)) return -1; const h = plan.zoneAt[b]; if (t !== null && t < h) return 1; return h <= sec ? -1 : 0; });
}
const zonesOf = (r, plan) => r.zoneAt.map((t, b) => ({ zone: b, player: t, rival: plan.zoneAt[b], lost: r.lost.includes(b), mine: !r.lost.includes(b) && t !== null && t < plan.zoneAt[b] }));

function base(mode, r, plan, opt) {
  const out = { mode, win: false, cause: null }, sub = r.subs[0];
  if (mode === "solo") { out.win = r.end !== null; if (!out.win) out.cause = sub ? "submit" : "unfinished"; return out; }
  if (mode === "race") {
    if (sub && sub.t < plan.end) { out.cause = "submit"; return out; } if (r.end === null) { out.cause = "unfinished"; return out; }
    out.gap = r.end - plan.end; if (sub) { out.cause = "slow"; return out; } out.win = r.end < plan.end; if (!out.win) out.cause = "slow"; return out;
  }
  if (mode === "clean") {
    out.limit = plan.end; if (sub) { out.cause = "submit"; return out; } if (r.end === null) { out.cause = "unfinished"; return out; }
    if (r.end > plan.end) { out.cause = "slow"; out.gap = r.end - plan.end; return out; } out.win = true; return out;
  }
  if (mode === "zone") {
    if (sub && opt.strict !== false) { out.cause = "submit"; out.zones = zonesOf(r, plan); return out; } if (r.end === null) { out.cause = "unfinished"; return out; }
    out.zones = zonesOf(r, plan); out.mine = out.zones.filter(z => z.mine).length; out.win = out.mine >= 5; if (!out.win) out.cause = "zones"; return out;
  }
  throw new RangeError("없는 방식: " + mode);
}
/** 판정. opt: {strict, constraints, mid}
    → {mode, win, cause, perfect, gap?, limit?, zones?, mine?, mid?, constraints?, slips, sec, markAt, rivalMarks} */
export function judge(mode, puz, sol, log, plan, opt = {}) {
  const r = replayLog(puz, sol, log), out = base(mode, r, plan, opt);
  if (mode === "race" && opt.mid) { const me = r.markAt[0], him = rivalMarks(plan)[0]; out.mid = { player: me, rival: him, ok: me !== null && me < him }; if (out.win && !out.mid.ok) { out.win = false; out.cause = "mid"; } }
  if (opt.constraints && opt.constraints.length) { out.constraints = checkConstraints(opt.constraints, puz, sol, log, out.zones && out.zones.map(z => z.mine)); if (out.win && !out.constraints.ok) { out.win = false; out.cause = "constraint"; } }
  out.perfect = out.win && r.slips.length === 0; out.slips = r.slips; out.sec = r.end; out.markAt = r.markAt; out.rivalMarks = plan ? rivalMarks(plan) : null; out.zoneAt = r.zoneAt;
  return out;
}
