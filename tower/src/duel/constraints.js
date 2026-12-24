/* 특수 조건. 기존 COND 와 판정이 같고, 문장 대신 코드를 준다. 판 도중에는 정답을 보지 않는다.
     {k:"noNotes"}                             메모 금지
     {k:"maxFixes", n}                         고치기(지우기·덮어쓰기·되돌리기로 없애기) n번까지
     {k:"startRows", rows:[6,7,8], n}          처음 n수는 그 행에만
     {k:"digitSeal", d, n}                     숫자 d 는 다른 칸 n개를 채운 뒤에
     {k:"keepZones", zones:[a,b,c], need}      구역전: 그 구역 중 need 곳 이상 차지
     {k:"flawless"}                            틀린 숫자를 한 번도 놓지 않음(끝난 뒤 판정)
   데이터에는 digitSeal 의 d:"auto", keepZones 의 zones:"rival"|"player" 도 쓸 수 있고, resolveConstraints 가 실제 값으로 바꾼다. */
import { ROW, BOX, allCandidates } from "../sudoku/grid.js";
import { openMoves, applyStep, pointing, nakedPair, xwing } from "../sudoku/techniques.js";
import { hash32 } from "../core/rng.js";

export const KINDS = ["noNotes", "maxFixes", "startRows", "digitSeal", "keepZones", "flawless"];
const filledExcept = (puz, g, d) => { let n = 0; for (let i = 0; i < 81; i++) if (!puz[i] && g[i] && g[i] !== d) n++; return n; };

/** 기록을 따라가며 조건에 필요한 값을 센다 */
export function track(puz, log) {
  const g = puz.slice(), st = { fixes: 0, notes: 0, news: [] };
  for (const e of log) {
    if (e.a === "n") { st.notes++; continue; }
    if (e.a === "sub") { for (const i of e.bad) g[i] = 0; continue; }
    if (e.a !== "p" && e.a !== "e") continue;
    const was = g[e.i]; if (was && (e.a === "e" || e.d !== was)) st.fixes++;
    if (e.a === "p") { if (!was) st.news.push({ i: e.i, d: e.d, t: e.t }); g[e.i] = e.d; } else g[e.i] = 0;
  }
  st.g = g; return st;
}
/** 봉인 숫자가 열렸는가. 한 번 열리면 계속 열려 있다 */
export function sealOpen(puz, log, c) {
  const g = puz.slice(); if (filledExcept(puz, g, c.d) >= c.n) return true;
  for (const e of log) { if (e.a === "p") g[e.i] = e.d; else if (e.a === "e") g[e.i] = 0; else if (e.a === "sub") e.bad.forEach(i => g[i] = 0); else continue; if (filledExcept(puz, g, c.d) >= c.n) return true; }
  return false;
}
/** 이 입력을 막아야 하면 코드, 아니면 null. act: place(i,d)·erase(i)·note(i,d)·undo(i, 되돌린 뒤 값) */
export function blockReason({ puz, g, log, constraints }, act, i, d) {
  if (!constraints || !constraints.length) return null; const st = track(puz, log);
  for (const c of constraints) {
    if (c.k === "noNotes" && act === "note") return "c.noNotes";
    if (c.k === "maxFixes" && st.fixes >= c.n && g[i] && (act === "erase" || ((act === "place" || act === "undo") && g[i] !== d))) return "c.maxFixes";
    if (c.k === "startRows" && (act === "place" || act === "undo") && d && !g[i] && st.news.length < c.n && !c.rows.includes(ROW(i))) return "c.startRows";
    if (c.k === "digitSeal" && (act === "place" || act === "undo") && d === c.d && !sealOpen(puz, log, c)) return "c.digitSeal";
  }
  return null;
}
/** 화면에 보일 조건 진행 상황 */
export function constraintStatus({ puz, g, log, constraints }) {
  if (!constraints.length) return []; const st = track(puz, log);
  return constraints.map(c => c.k === "maxFixes" ? { ...c, left: Math.max(0, c.n - st.fixes) } : c.k === "startRows" ? { ...c, left: Math.max(0, c.n - st.news.length) }
    : c.k === "digitSeal" ? { ...c, open: sealOpen(puz, log, c), count: Math.min(c.n, filledExcept(puz, g, c.d)) } : { ...c });
}
/** 끝난 뒤 판정. zones: 구역별 내 것 여부 */
export function checkConstraints(constraints, puz, sol, log, zones) {
  const fails = []; if (!constraints || !constraints.length) return { ok: true, fails }; const st = track(puz, log);
  for (const c of constraints) {
    if (c.k === "noNotes" && st.notes) fails.push({ k: c.k, n: st.notes });
    if (c.k === "maxFixes" && st.fixes > c.n) fails.push({ k: c.k, n: st.fixes });
    if (c.k === "startRows") { const n = st.news.slice(0, c.n).filter(x => !c.rows.includes(ROW(x.i))).length; if (n) fails.push({ k: c.k, n }); }
    if (c.k === "digitSeal") {
      const g = puz.slice(); let open = filledExcept(puz, g, c.d) >= c.n, n = 0;
      for (const e of log) { if (e.a === "p") { if (e.d === c.d && !open) n++; g[e.i] = e.d; } else if (e.a === "e") g[e.i] = 0; else if (e.a === "sub") e.bad.forEach(i => g[i] = 0); else continue; if (filledExcept(puz, g, c.d) >= c.n) open = true; }
      if (n) fails.push({ k: c.k, n });
    }
    if (c.k === "keepZones") { const n = zones ? c.zones.filter(b => zones[b]).length : 0; if (n < c.need) fails.push({ k: c.k, n }); }
    if (c.k === "flawless" && sol) { const n = log.filter(e => e.a === "p" && e.d !== sol[e.i]).length; if (n) fails.push({ k: c.k, n }); }
  }
  return { ok: !fails.length, fails };
}
/** 상대도 지켜야 하는 조건: (칸, 숫자, 지금까지 놓은 수, 판) → 놓아도 되는가 */
export function allowFn(constraints, puz) {
  return (i, d, news, g) => {
    for (const k of constraints) { if (k.k === "startRows" && news < k.n && !k.rows.includes(ROW(i))) return false; if (k.k === "digitSeal" && d === k.d && filledExcept(puz, g, k.d) < k.n) return false; }
    return true;
  };
}
/** 이 조건을 지키면서도 찍기 없이 풀리는 문제인가 */
export function feasible(puz, constraints = []) {
  const g = puz.slice(), c = allCandidates(g), ok = allowFn(constraints, puz); let news = 0;
  for (let n = 0; n < 900 && g.includes(0); n++) {
    const o = openMoves(g, c).find(o => ok(o.i, o.d, news, g));
    if (o) { applyStep(g, c, { k: "naked", cell: o.i, d: o.d }); news++; continue; }
    const s = pointing(g, c) || nakedPair(g, c) || xwing(g, c); if (!s) return false; applyStep(g, c, s);
  }
  return !g.includes(0);
}
const hp = (puz, salt) => puz.reduce((a, d, i) => hash32(a, d, i), salt | 0);
/** 상대가 지킬 구역 셋(빈칸 4개 이상인 구역 중 문제마다 정해진 순서). 셋이 안 되면 null */
export function rivalZones(puz) {
  const blanks = b => puz.filter((v, i) => !v && BOX(i) === b).length, s = hp(puz, 71);
  const z = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(b => blanks(b) >= 4).sort((a, b) => hash32(s, a) - hash32(s, b)); return z.length >= 3 ? z.slice(0, 3) : null;
}
/** 데이터의 조건을 이 문제에 맞는 실제 값으로. 만족할 수 없으면 null */
export function resolveConstraints(constraints, puz, { playerZones = null } = {}) {
  const out = [];
  for (const c of constraints || []) {
    if (c.k === "digitSeal" && c.d === "auto") {
      const giv = Array(10).fill(0); puz.forEach(v => giv[v]++); const s = hp(puz, 5);
      const d = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort((a, b) => giv[a] - giv[b] || hash32(s, a) - hash32(s, b)).find(d => feasible(puz, [{ k: "digitSeal", d, n: c.n }])); if (!d) return null;
      out.push({ k: "digitSeal", d, n: c.n });
    } else if (c.k === "keepZones" && !Array.isArray(c.zones)) { const z = c.zones === "rival" ? rivalZones(puz) : playerZones; if (!z || z.length !== 3) return null; out.push({ k: "keepZones", zones: z.slice(), need: c.need }); }
    else out.push({ ...c });
  }
  return !out.length || feasible(puz, out) ? out : null;
}
