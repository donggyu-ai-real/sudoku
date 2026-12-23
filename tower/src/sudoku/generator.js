/* 퍼즐 생성. 시드를 넣으면 같은 문제가 나온다. 결과 식은 기존 SV.makeRaw / RULES.genLevel 과 같다. */
import { candidatesAt, popcount, parseGrid } from "./grid.js";
import { createRng, shuffle } from "../core/rng.js";
import { countSolutions, solve } from "./search.js";
import { rate, effort } from "./complexity.js";
import { LEVELS } from "./levels.js";
import { TIER4_BANK } from "./bank.js";

function fill(g, rng) {
  let best = -1, bm = 0, bc = 10;
  for (let i = 0; i < 81; i++) { if (g[i]) continue; const m = candidatesAt(g, i), n = popcount(m); if (!n) return false; if (n < bc) { best = i; bm = m; bc = n; } }
  if (best < 0) return true;
  for (const d of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng).filter(d => bm & (1 << d))) { g[best] = d; if (fill(g, rng)) return true; }
  g[best] = 0; return false;
}

/** 유일해를 지키며 힌트를 clues 개까지 줄인다. 더 못 줄이면 그보다 많이 남는다 */
export function makeRaw(clues, rng) {
  const sol = new Array(81).fill(0); fill(sol, rng);
  const puz = sol.slice(); let left = 81;
  for (const i of shuffle(Array.from({ length: 81 }, (_, k) => k), rng)) {
    if (left <= clues) break;
    const v = puz[i]; puz[i] = 0;
    if (countSolutions(puz, 2) !== 1) puz[i] = v; else left--;
  }
  return { puz, sol };
}

/** 문제를 모양이 다른 같은 난이도 문제로 바꾼다 (숫자 바꾸기 · 줄 섞기 · 전치) */
export function transform(puz, rng) {
  const g = parseGrid(puz), perm = [0, ...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng)];
  const lines = () => { const o = []; shuffle([0, 1, 2], rng).forEach(b => shuffle([0, 1, 2], rng).forEach(r => o.push(b * 3 + r))); return o; };
  const rs = lines(), cs = lines(), tr = rng() < .5, out = new Array(81);
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) { const v = g[rs[r] * 9 + cs[c]]; out[(tr ? c : r) * 9 + (tr ? r : c)] = v ? perm[v] : 0; }
  return out;
}

/* 한 번 시도할 때마다 멈출 수 있는 생성기. 동기판과 비동기판이 같은 순서를 밟는다 */
function* attempts(level, rng) {
  const L = LEVELS[level]; if (!L) throw new RangeError("없는 난이도: " + level);
  if (L.source === "bank") { const puz = transform(TIER4_BANK[(rng() * TIER4_BANK.length) | 0], rng); return { puz, sol: solve(puz), level, exact: true, tries: 1 }; }
  let best = null, near = null, nd = 1e9, got = 0, t = 0;
  for (; t < 900; t++) {
    const r = makeRaw(L.clues, rng), d = rate(r.puz);
    if (d.tier === L.tier && (!L.maxNaked || d.counts.naked <= L.maxNaked)) {
      if (!L.band) return { ...r, level, exact: true, tries: t + 1 };
      const e = effort(r.puz).cost; got++;
      if (e >= L.band.lo && e <= L.band.hi) return { ...r, level, exact: true, tries: t + 1 };
      if (Math.abs(e - L.band.med) < nd) { nd = Math.abs(e - L.band.med); near = r; }
      if (got >= 12) return { ...near, level, exact: false, tries: t + 1 };
    } else if (d.tier && d.tier <= L.tier && (!best || d.tier > best.lv)) best = { lv: d.tier, r };
    yield t + 1;
  }
  const r = near || (best && best.r); if (!r) throw new Error("문제를 만들지 못했다: 난이도 " + level);
  return { ...r, level, exact: false, tries: t };
}

/** 문제 하나. exact=false 면 조건에 딱 맞는 판을 못 찾아 가장 가까운 판을 준 것 */
export function generate(level, seed) {
  const it = attempts(level, createRng(seed)); let r; do r = it.next(); while (!r.done); return r.value;
}

/** 화면을 멈추지 않는 생성. budgetMs 마다 쉬어 간다. 같은 시드면 generate 와 같은 결과 */
export async function generateAsync(level, seed, { budgetMs = 8, signal, now = () => performance.now(), rest = () => new Promise(r => setTimeout(r, 0)) } = {}) {
  const it = attempts(level, createRng(seed)); let t0 = now();
  for (;;) {
    if (signal && signal.aborted) throw signal.reason || new Error("취소");
    const r = it.next(); if (r.done) return r.value;
    if (now() - t0 >= budgetMs) { await rest(); t0 = now(); }
  }
}
