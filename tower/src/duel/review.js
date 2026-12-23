/* 끝난 경기의 흐름 분석. 기존 MATCH·REVIEW 의 계산을 옮겼다. 문장은 만들지 않고 코드와 값만 준다. */
import { blanksOf, allCandidates } from "../sudoku/grid.js";
import { openMoves } from "../sudoku/techniques.js";

/** 이보다 짧게 앞선 것은 선두 교체로 치지 않는다(초) */
export const HOLD = 3;
const r1 = x => Math.round(x * 10) / 10;

function leadOf(puz, log, plan, end) {
  const g = puz.slice(), M = [{ t: 0, n: 0 }]; let n = 0;
  for (const e of log) { if (e.a === "p") { if (!g[e.i]) n++; g[e.i] = e.d; } else if (e.a === "e") { if (g[e.i]) n--; g[e.i] = 0; } else if (e.a === "sub") { for (const i of e.bad) { if (g[i]) n--; g[i] = 0; } } else continue; M.push({ t: e.t, n }); }
  const H = [{ t: 0, n: 0 }, ...plan.ticks.map((x, k) => ({ t: x.t, n: k + 1 }))], at = (a, t) => { let v = 0; for (const x of a) { if (x.t <= t) v = x.n; else break; } return v; };
  const T = [...new Set([...M.map(x => x.t), ...H.map(x => x.t)].filter(t => t <= end).concat([end]))].sort((a, b) => a - b), S = T.map(t => ({ t, me: at(M, t), him: at(H, t) }));
  const behind = { n: 0, t: null }, ahead = { n: 0, t: null };
  for (const s of S) { const d = s.me - s.him; if (-d > behind.n) { behind.n = -d; behind.t = r1(s.t); } if (d > ahead.n) { ahead.n = d; ahead.t = r1(s.t); } }
  const side = s => s.me > s.him ? "player" : s.me < s.him ? "rival" : null, segs = []; let cur = null;
  for (const s of S) { const w = side(s); if (cur && cur.side !== w) { cur.to = s.t; segs.push(cur); cur = null; } if (!cur && w) cur = { side: w, from: s.t }; }
  if (cur) { cur.to = end; cur.last = true; segs.push(cur); }
  const ch = []; let who = null; for (const s of segs) { if (s.side === who) continue; if (s.to - s.from >= HOLD || s.last) { ch.push({ t: r1(s.from), to: s.side }); who = s.side; } }
  return { first: ch.length ? ch[0].to : null, firstAt: ch.length ? ch[0].t : null, changes: ch.slice(1), maxBehind: behind, maxAhead: ahead, lastFlip: ch.length > 1 ? ch.at(-1) : null, leader: who };
}
function zoneFlow(v, plan) {
  const ev = []; for (let b = 0; b < 9; b++) { const m = v.zoneAt[b], h = plan.zoneAt[b]; if (m !== null && m < h) ev.push({ t: r1(m), zone: b, who: "player" }); else if (h !== null) ev.push({ t: r1(h), zone: b, who: "rival" }); }
  ev.sort((a, b) => a.t - b.t); let p = 0, r = 0, tie44 = null, fifth = null;
  const claims = ev.map(e => { e.who === "player" ? p++ : r++; if (p === 4 && r === 4 && tie44 === null) tie44 = e.t; if (!fifth && (p === 5 || r === 5)) { const m = v.zoneAt[e.zone], h = plan.zoneAt[e.zone]; fifth = { t: e.t, zone: e.zone, who: p === 5 ? "player" : "rival", gap: m !== null && h !== null ? r1(Math.abs(h - m)) : null }; } return { ...e, player: p, rival: r }; });
  return { claims, tie44, fifth, final: { player: p, rival: r } };
}
/* 가장 의미 있는 장면 하나. 화면은 이 코드에 맞는 문장이나 연출을 고른다 */
function keyMoment(A) {
  const L = A.lead, Z = A.zone;
  if (Z) return Z.tie44 !== null && Z.fifth ? { code: "zone-4-4", ...Z.fifth } : Z.fifth ? { code: "zone-fifth", ...Z.fifth } : { code: "zone-score", ...Z.final };
  if (A.cause === "mid") return { code: "mid-lost" }; if (A.cause === "submit") return { code: "wrong-submit" };
  if (A.mode === "race" && L) {
    if (A.win && L.maxBehind.n >= 3 && L.lastFlip && L.lastFlip.to === "player") return { code: "comeback", behind: L.maxBehind.n, t: L.lastFlip.t };
    if (!A.win && L.maxAhead.n >= 3 && L.lastFlip && L.lastFlip.to === "rival") return { code: "overtaken", ahead: L.maxAhead.n, t: L.lastFlip.t };
    if (L.changes.length >= 2) return { code: "swing", changes: L.changes.length, t: L.lastFlip.t };
    if (A.win && L.first === "player" && !L.changes.length) return { code: "wire-to-wire", ahead: L.maxAhead.n };
    if (A.win && L.first === "rival" && L.lastFlip) return { code: "pass", t: L.lastFlip.t };
    if (A.margin !== null && Math.abs(A.margin) < 10) return { code: "photo-finish", margin: A.margin };
    if (!A.win && L.maxBehind.n) return { code: "behind", behind: L.maxBehind.n };
  }
  if (A.mode === "clean" && A.win) return A.perfect ? { code: "margin", margin: A.margin } : { code: "recovered" };
  return null;
}
/** v: judge 결과. end: 경기가 끝난 시각(초) */
export function analyzeDuel({ mode, puz, log, plan, v, end }) {
  const A = { mode, win: v.win, perfect: v.perfect, cause: v.cause, end: r1(end), rivalEnd: plan ? r1(plan.end) : null, margin: plan && plan.end !== null ? r1(plan.end - end) : null };
  A.lead = plan && (mode === "race" || mode === "clean") ? leadOf(puz, log, plan, Math.max(end, 0)) : null; A.zone = mode === "zone" ? zoneFlow(v, plan) : null; A.key = keyMoment(A); return A;
}

/** 오래 막혔던 국면(복습 문제). 그때 놓인 숫자가 모두 맞고 확정되는 수가 있을 때만 고른다. 정답은 담지 않는다 */
export function stuckMoments(puz, sol, log, { min = 25, away = 150 } = {}) {
  const g = puz.slice(), out = []; let last = 0, act = 0;
  for (const e of log) {
    if (e.a === "n" || e.a === "e") { act++; if (e.a === "e") g[e.i] = 0; continue; }
    if (e.a === "sub") { e.bad.forEach(i => g[i] = 0); last = e.t; act = 0; continue; } if (e.a !== "p") continue;
    const gap = e.t - last; if (gap >= min && !(gap > away && !act) && g.every((v, i) => !v || v === sol[i])) { const n = openMoves(g, allCandidates(g)).length; if (n && blanksOf(g)) out.push({ at: last, gap, board: g.slice(), options: n }); }
    g[e.i] = e.d; last = e.t; act = 0;
  }
  return out.sort((a, b) => b.gap - a.gap);
}
