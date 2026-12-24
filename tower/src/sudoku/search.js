/* 해 찾기(전수 탐색). 유일해 검증과 정답 구하기에 쓴다.
   기존 SV.countSolutions 와 결과가 같고, 행·열·구역 마스크를 들고 다녀 더 빠르다. */
import { ROW, COL, BOX, ALL, popcount, parseGrid } from "./grid.js";

const R = Array.from({ length: 81 }, (_, i) => ROW(i)), C = Array.from({ length: 81 }, (_, i) => COL(i)), B = Array.from({ length: 81 }, (_, i) => BOX(i));
const PC = new Uint8Array(1024); for (let m = 0; m < 1024; m++) PC[m] = popcount(m);

function search(g, limit, keep) {
  const r = new Int32Array(9), c = new Int32Array(9), b = new Int32Array(9), cells = [], val = g.slice();
  for (let i = 0; i < 81; i++) {
    const v = g[i]; if (!v) { cells.push(i); continue; }
    const m = 1 << v; if ((r[R[i]] | c[C[i]] | b[B[i]]) & m) return { n: 0, sol: null };
    r[R[i]] |= m; c[C[i]] |= m; b[B[i]] |= m;
  }
  let found = 0, sol = null, left = cells.length;
  (function go() {
    if (!left) { found++; if (keep && !sol) sol = val.slice(); return; }
    let bk = -1, bm = 0, bc = 10;
    for (let k = 0; k < left; k++) {
      const i = cells[k], m = ALL & ~(r[R[i]] | c[C[i]] | b[B[i]]), n = PC[m];
      if (!n) return; if (n < bc) { bc = n; bk = k; bm = m; if (n === 1) break; }
    }
    const i = cells[bk]; left--; cells[bk] = cells[left]; cells[left] = i;
    const ri = R[i], ci = C[i], bi = B[i];
    for (let m = bm; m && found < limit; m &= m - 1) {
      const bit = m & -m; r[ri] |= bit; c[ci] |= bit; b[bi] |= bit; if (keep) val[i] = 31 - Math.clz32(bit);
      go();
      r[ri] ^= bit; c[ci] ^= bit; b[bi] ^= bit;
    }
    if (keep) val[i] = 0;
    cells[left] = cells[bk]; cells[bk] = i; left++;
  })();
  return { n: found, sol };
}

/** 해의 개수. limit 에 닿으면 멈춘다. 주어진 숫자끼리 겹치면 0. g 는 바꾸지 않는다 */
export function countSolutions(g, limit = 2) { return search(g, limit, false).n; }

/** 정답 하나. 없으면 null */
export function solve(g) { return search(g, 1, true).sol; }

/** 문제로 쓸 수 있는가 → {ok, code, solution} */
export function verifyPuzzle(x) {
  const g = parseGrid(x); if (!g) return { ok: false, code: "format" };
  if (!g.includes(0)) return { ok: false, code: "no-blank" };
  const r = search(g, 2, true);
  if (r.n === 0) return { ok: false, code: "no-solution" };
  if (r.n > 1) return { ok: false, code: "multiple-solutions" };
  return { ok: true, code: null, puzzle: g, solution: r.sol };
}
