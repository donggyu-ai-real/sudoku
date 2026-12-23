/* 끝난 판의 풀이 분석. 기존 COACH 의 계산 부분만 옮겼고, 문장은 만들지 않는다.
   진행 중에는 부르지 않는다(정답이 필요하다). */
import { UNITS, PEERS, ROW, COL, BOX, allCandidates, popcount, digitsOf, blanksOf } from "./grid.js";
import { pointing, claiming, nakedPair, nakedTriple, hiddenSubset, xwing, openMoves, nextStep, applyStep } from "./techniques.js";
import { rate } from "./complexity.js";

const avg = a => a.length ? a.reduce((p, q) => p + q, 0) / a.length : 0;
const subset = (g, c) => nakedPair(g, c) || hiddenSubset(g, c, 2) || nakedTriple(g, c) || hiddenSubset(g, c, 3);

function breaks(g0, c0, i, x) {
  const g = g0.slice(), c = c0.slice(), put = (j, v) => { g[j] = v; c[j] = 0; PEERS[j].forEach(p => c[p] &= ~(1 << v)); };
  put(i, x);
  for (let n = 0; n < 81; n++) {
    let moved = false;
    for (let j = 0; j < 81; j++) if (!g[j]) { if (!c[j]) return true; if (popcount(c[j]) === 1) { put(j, digitsOf(c[j])[0]); moved = true; } }
    for (const u of UNITS) for (let d = 1; d <= 9; d++) {
      if (u.cells.some(j => g[j] === d)) continue;
      const cs = u.cells.filter(j => !g[j] && (c[j] & (1 << d))); if (!cs.length) return true; if (cs.length === 1) { put(cs[0], d); moved = true; }
    }
    for (const u of UNITS) { const s = {}; for (const j of u.cells) if (g[j]) { if (s[g[j]]) return true; s[g[j]] = 1; } }
    if (!moved) return false;
  }
  return false;
}

/** 이 수를 어떤 기법으로 둘 수 있었나: box·line·naked·adv(후보 정리 뒤)·chain·guess */
export function classifyMove(g, i, d) {
  const c = allCandidates(g), bit = 1 << d; if (!(c[i] & bit)) return { k: "guess" };
  const only = u => u.cells.filter(j => !g[j] && (c[j] & bit)).length === 1, B = UNITS[18 + BOX(i)], R = UNITS[ROW(i)], C = UNITS[9 + COL(i)];
  if (only(B)) return { k: "box" }; if (only(R) || only(C)) return { k: "line" }; if (popcount(c[i]) === 1) return { k: "naked" };
  const via = [];
  for (let n = 0; n < 60; n++) {
    const s = pointing(g, c) || claiming(g, c) || subset(g, c) || xwing(g, c); if (!s) break;
    if (!via.includes(s.k)) via.push(s.k); s.elims.forEach(([j, x]) => c[j] &= ~(1 << x));
    if (!(c[i] & bit)) return { k: "guess" };
    if (popcount(c[i]) === 1 || [B, R, C].some(only)) return { k: "adv", via };
  }
  return digitsOf(c[i]).filter(x => x !== d).every(x => breaks(g, c, i, x)) ? { k: "chain" } : { k: "guess" };
}

/** 한 판 분석.
    in  {puz, sol, log, sec, level}
    out {moves, tech, stalls, wrongs, delay{avg,byDigit,byBox,byType}, flow{chain,sameDigit,near,jump,phases}, puzzle{…}, notes} */
export function analyzePlay({ puz, sol, log, sec, level = 2 }) {
  const g = puz.slice(), good = () => g.map((v, i) => v === sol[i] ? v : 0), moves = []; let prev = 0, notes = 0;
  for (const e of log) {
    if (e.a === "p") {
      const before = good(), right = e.d === sol[e.i], m = { t: e.t, dt: Math.max(0, e.t - prev), i: e.i, d: e.d, right, before };
      if (right) Object.assign(m, classifyMove(before, e.i, e.d));
      else { const p = PEERS[e.i].find(p => before[p] === e.d); m.clash = p === undefined ? null : ROW(p) === ROW(e.i) ? "row" : COL(p) === COL(e.i) ? "col" : "box"; }
      moves.push(m); prev = e.t; g[e.i] = e.d;
    } else if (e.a === "e") g[e.i] = 0; else if (e.a === "sub") e.bad.forEach(i => g[i] = 0); else if (e.a === "n") notes++;
  }
  const places = moves.filter(m => m.right), dts = places.map(m => m.dt).sort((a, b) => a - b), med = dts.length ? dts[(dts.length / 2) | 0] : 0;
  const open = moves.map(m => { const mp = new Map(); openMoves(m.before, allCandidates(m.before)).forEach(o => mp.set(o.i * 10 + o.d, o.how)); return mp; });
  const limit = Math.max(level >= 4 ? 50 : 35, med * 3);
  const stalls = moves.map((m, k) => ({ m, k })).filter(x => x.m.dt >= limit).sort((a, b) => b.m.dt - a.m.dt).slice(0, 4).sort((a, b) => a.k - b.k)
    .map(({ m, k }) => ({ from: m.t - m.dt, to: m.t, dur: m.dt, board: m.before, options: [...open[k]].map(([key, how]) => ({ i: (key / 10) | 0, d: key % 10, how })), kind: open[k].size === 0 ? "advanced" : open[k].size <= 2 ? "narrow" : "missed" }));
  const tech = {}; places.forEach(m => { const t = tech[m.k] = tech[m.k] || { n: 0, sec: 0 }; t.n++; t.sec += m.dt; });

  // 발견 지연: 둘 수 있게 된 순간부터 실제로 둘 때까지
  const startOf = k => k === 0 ? 0 : moves[k - 1].t, found = [];
  moves.forEach((m, k) => { if (!m.right) return; const key = m.i * 10 + m.d; let j = -1; for (let x = 0; x <= k; x++) if (open[x].has(key)) { j = x; break; }
    found.push({ m, delay: j < 0 ? null : Math.max(0, m.t - startOf(j)), how: j < 0 ? null : open[j].get(key), chained: j === k && k > 0 }); });
  const wd = found.filter(x => x.delay !== null), grp = (n, f) => Array.from({ length: n }, (_, q) => { const a = wd.filter(x => f(x) === q); return { n: a.length, avg: avg(a.map(x => x.delay)) }; });
  const byType = {}; wd.forEach(x => { const t = byType[x.how] = byType[x.how] || { n: 0, delay: 0 }; t.n++; t.delay += x.delay; });
  let same = 0, near = 0, jump = 0;
  for (let k = 1; k < places.length; k++) { const a = places[k - 1], b = places[k]; if (a.d === b.d) same++; if (BOX(a.i) === BOX(b.i) || ROW(a.i) === ROW(b.i) || COL(a.i) === COL(b.i)) near++; jump += Math.max(Math.abs(ROW(a.i) - ROW(b.i)), Math.abs(COL(a.i) - COL(b.i))); }
  const pairs = Math.max(1, places.length - 1), third = Math.max(1, Math.ceil(places.length / 3));
  let forced = 0, steps = 0, opts = 0;
  { const q = puz.slice(), c = allCandidates(q); for (let n = 0; n < 200 && q.includes(0); n++) { const o = openMoves(q, allCandidates(q)).length; if (o) { steps++; opts += o; if (o === 1) forced++; } const s = nextStep(q, c); if (!s) break; applyStep(q, c, s); } }
  const wrongs = moves.filter(m => !m.right).map(m => ({ t: m.t, i: m.i, d: m.d, clash: m.clash, rushed: m.dt <= 4 }));
  return {
    sec, level, blanks: blanksOf(puz), moves, tech, stalls, wrongs, notes,
    delay: { avg: avg(wd.map(x => x.delay)), byDigit: grp(10, x => x.m.d), byBox: grp(9, x => BOX(x.m.i)), byType },
    flow: { chain: found.length > 1 ? found.filter(x => x.chained).length / (found.length - 1) : 0, sameDigit: same / pairs, near: near / pairs, jump: jump / pairs,
      phases: [0, 1, 2].map(p => { const a = places.slice(p * third, (p + 1) * third); return { n: a.length, avg: avg(a.map(m => m.dt)) }; }) },
    puzzle: { ...rate(puz), forced, avgOpen: steps ? opts / steps : 0 }
  };
}

/** 여러 판에서 되풀이된 약점. 3판 이상 쌓이고 3판 이상에서 나타난 것만 짚는다. list: analyzePlay 결과들 */
export function weaknesses(list) {
  const rs = list.slice(0, 12), flags = []; if (rs.length < 3) return { games: rs.length, flags };
  const slow = (x, a) => x.n >= 2 && x.avg > a * 1.6 && x.avg >= 20;
  for (let d = 1; d <= 9; d++) { const n = rs.filter(A => slow(A.delay.byDigit[d], A.delay.avg)).length; if (n >= 3) flags.push({ code: "digit", d, games: n }); }
  for (let b = 0; b < 9; b++) { const n = rs.filter(A => slow(A.delay.byBox[b], A.delay.avg)).length; if (n >= 3) flags.push({ code: "box", b, games: n }); }
  const T = {}; rs.forEach(A => Object.entries(A.delay.byType).forEach(([k, t]) => { const o = T[k] = T[k] || { n: 0, delay: 0, games: 0 }; o.n += t.n; o.delay += t.delay; o.games++; }));
  if (T.line && T.box && T.line.games >= 3 && T.line.delay / T.line.n > T.box.delay / T.box.n * 1.6) flags.push({ code: "line", ratio: (T.line.delay / T.line.n) / (T.box.delay / T.box.n), games: T.line.games });
  if (T.naked && T.naked.games >= 3 && T.naked.delay / T.naked.n >= 40) flags.push({ code: "naked", avg: T.naked.delay / T.naked.n, games: T.naked.games });
  const missed = rs.reduce((n, A) => n + A.stalls.filter(s => s.kind === "missed").length, 0); if (missed >= 3) flags.push({ code: "missed", n: missed });
  const dir = { row: 0, col: 0, box: 0 }; rs.forEach(A => A.wrongs.forEach(w => { if (w.clash) dir[w.clash]++; }));
  const top = Object.entries(dir).sort((a, b) => b[1] - a[1])[0]; if (top[1] >= 3) flags.push({ code: "clash", unit: top[0], n: top[1] });
  return { games: rs.length, flags };
}
