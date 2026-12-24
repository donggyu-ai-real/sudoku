/* 판의 기본. Grid = 길이 81 숫자 배열(빈칸 0), 칸 번호 = 행*9+열.
   후보 = 비트마스크(숫자 d → 1<<d). */
export const ROW = i => (i / 9) | 0;
export const COL = i => i % 9;
export const BOX = i => ((ROW(i) / 3) | 0) * 3 + ((COL(i) / 3) | 0);
export const ALL = 0x3FE;

/** 27개 단위. 0~8 행, 9~17 열, 18~26 구역 */
export const UNITS = [];
for (let r = 0; r < 9; r++) UNITS.push({ t: "row", n: r, cells: Array.from({ length: 9 }, (_, c) => r * 9 + c) });
for (let c = 0; c < 9; c++) UNITS.push({ t: "col", n: c, cells: Array.from({ length: 9 }, (_, r) => r * 9 + c) });
for (let b = 0; b < 9; b++) UNITS.push({ t: "box", n: b, cells: Array.from({ length: 81 }, (_, i) => i).filter(i => BOX(i) === b) });

export const PEERS = Array.from({ length: 81 }, (_, i) =>
  Array.from({ length: 81 }, (_, j) => j).filter(j => j !== i && (ROW(j) === ROW(i) || COL(j) === COL(i) || BOX(j) === BOX(i))));

export function popcount(m) { let c = 0; for (; m; m &= m - 1) c++; return c; }
export function digitsOf(m) { const a = []; for (let d = 1; d <= 9; d++) if (m & (1 << d)) a.push(d); return a; }

export function candidatesAt(g, i) { let m = ALL; for (const p of PEERS[i]) if (g[p]) m &= ~(1 << g[p]); return m; }
export function allCandidates(g) { const c = new Array(81).fill(0); for (let i = 0; i < 81; i++) if (!g[i]) c[i] = candidatesAt(g, i); return c; }

/** "530070…" 또는 배열 → Grid. 형식이 틀리면 null. 빈칸은 0 또는 점 */
export function parseGrid(x) {
  if (Array.isArray(x)) return x.length === 81 && x.every(v => Number.isInteger(v) && v >= 0 && v <= 9) ? x.slice() : null;
  if (typeof x !== "string") return null;
  const s = x.replace(/\s/g, "").replace(/\./g, "0");
  return /^[0-9]{81}$/.test(s) ? Array.from(s, Number) : null;
}
export const formatGrid = g => g.join("");
export const blanksOf = g => g.reduce((n, v) => n + (v ? 0 : 1), 0);

/** 같은 단위에 겹친 숫자가 있는 칸 (정답과 상관없는 규칙 위반) */
export function conflicts(g) {
  const bad = new Set();
  for (const u of UNITS) {
    const seen = {};
    for (const i of u.cells) { const v = g[i]; if (!v) continue; if (seen[v] !== undefined) { bad.add(seen[v]); bad.add(i); } else seen[v] = i; }
  }
  return [...bad].sort((a, b) => a - b);
}
