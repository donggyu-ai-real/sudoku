/* 풀이 경로와 복잡도. */
import { UNITS, allCandidates, popcount, digitsOf, blanksOf } from "./grid.js";
import { STANDARD, EXTENDED, TIER, nextStep, applyStep, isPlacement, openMoves } from "./techniques.js";

/** 가장 쉬운 기법부터 쓸 때의 전체 경로.
    → {solved, steps:[Step + {n, left, open}], counts, tier, grid}
    left 단계 전 빈칸 수, open 그 순간 바로 확정되는 수의 개수(0이면 후보 정리가 필요한 곳) */
export function solvePath(puz, { set = STANDARD, maxSteps = 700 } = {}) {
  const g = puz.slice(), c = allCandidates(g), steps = [], counts = {}; let tier = 0;
  while (g.includes(0) && steps.length < maxSteps) {
    const s = nextStep(g, c, set); if (!s) break;
    steps.push({ ...s, n: steps.length, left: blanksOf(g), open: openMoves(g, c).length });
    counts[s.k] = (counts[s.k] || 0) + 1; tier = Math.max(tier, TIER[s.k]); applyStep(g, c, s);
  }
  return { solved: !g.includes(0), steps, counts, tier, grid: g };
}

/** 필요한 기법 단계 0~4 와 횟수. 0 은 이 기법들로 안 풀림 (기존 SV.rateDetail 과 같음) */
export function rate(puz, set = STANDARD) {
  const g = puz.slice(), c = allCandidates(g), cnt = { hidden: 0, naked: 0, pointing: 0, pair: 0, xwing: 0 }; let lv = 0, n = 0;
  while (g.includes(0)) {
    const s = nextStep(g, c, set); if (!s || ++n > 600) return { tier: 0, counts: cnt };
    cnt[s.k] = (cnt[s.k] || 0) + 1; lv = Math.max(lv, TIER[s.k]); applyStep(g, c, s);
  }
  return { tier: lv, counts: cnt };
}

/** 사람이 느끼는 풀이 비용 (기존 RULES.hEffort 와 같음) */
export function effort(puz) {
  const g = puz.slice(); let cost = 0, hard = 0;
  for (let it = 0; it < 81; it++) {
    if (!g.includes(0)) break;
    const c = allCandidates(g), box = [], line = [], nak = [], uniq = new Set();
    for (const u of UNITS) for (let d = 1; d <= 9; d++) {
      let cell = -1, n = 0, placed = false;
      for (const i of u.cells) { if (g[i] === d) { placed = true; break; } if (!g[i] && (c[i] & (1 << d))) { n++; cell = i; } }
      if (!placed && n === 1) { (u.t === "box" ? box : line).push([cell, d]); uniq.add(cell * 10 + d); }
    }
    for (let i = 0; i < 81; i++) if (!g[i] && popcount(c[i]) === 1) { const d = digitsOf(c[i])[0]; nak.push([i, d]); uniq.add(i * 10 + d); }
    let mv;
    if (box.length) { cost += 1; mv = box[0]; } else if (line.length) { cost += 3; hard++; mv = line[0]; }
    else if (nak.length) { cost += 4; hard++; mv = nak[0]; } else return { cost: cost + 40, hard: hard + 5 };
    if (uniq.size <= 2) cost += 1.5;
    g[mv[0]] = mv[1];
  }
  return { cost, hard };
}

/** 한 문제의 난이도 자료를 모두 모은다 */
export function complexity(puz) {
  const base = rate(puz), std = solvePath(puz), ext = std.solved ? std : solvePath(puz, { set: EXTENDED }), e = effort(puz);
  const pl = ext.steps.filter(isPlacement), open = pl.map(s => s.open);
  const elim = ext.steps.filter(s => !isPlacement(s));
  return {
    givens: 81 - blanksOf(puz), blanks: blanksOf(puz),
    tier: base.tier, solvable: std.solved ? "standard" : ext.solved ? "extended" : "search", counts: ext.counts,
    effort: e.cost, hardMoves: e.hard,
    steps: ext.steps.length, eliminations: elim.length,
    forced: open.filter(n => n === 1).length, narrow: open.filter(n => n > 0 && n <= 2).length,
    avgOpen: open.length ? open.reduce((a, b) => a + b, 0) / open.length : 0,
    walls: elim.map(s => ({ step: s.n, left: s.left, k: s.k }))
  };
}
