/* 논리 기법. g=판, c=후보 마스크 배열. 각 함수는 단계 하나(Step) 또는 null 을 준다. 판을 바꾸지 않는다.
   확정:   {k:"hidden", unit, cell, d} · {k:"naked", cell, d}
   제거:   {k:"pointing"|"claiming"|"pair"|"triple"|"hpair"|"htriple"|"xwing", …, elims:[[칸,숫자]]}
   unit 은 UNITS 번호(0~26).
   STANDARD 는 기존 게임의 기법 다섯 가지와 순서가 같다. 난이도 판정과 상대 시뮬레이션은 이것만 쓴다.
   EXTENDED 는 분석·새 난이도용으로 더한 것이다(기존 COACH 의 분류 기법을 단계 형태로 옮김). */
import { UNITS, PEERS, ROW, COL, BOX, popcount, digitsOf } from "./grid.js";

export const TIER = { hidden: 1, naked: 2, pointing: 3, pair: 3, claiming: 3, xwing: 4, triple: 4, hpair: 4, htriple: 4 };
export const isPlacement = s => s.k === "hidden" || s.k === "naked";

export function hiddenSingle(g, c, from = 0, to = 27) {
  for (let n = from; n < to; n++) {
    const u = UNITS[n].cells;
    for (let d = 1; d <= 9; d++) {
      let pos = -1, cnt = 0, placed = false;
      for (const i of u) { if (g[i] === d) { placed = true; break; } if (c[i] & (1 << d)) { cnt++; pos = i; } }
      if (!placed && cnt === 1) return { k: "hidden", unit: n, cell: pos, d };
    }
  }
  return null;
}
export const hiddenInBox = (g, c) => hiddenSingle(g, c, 18, 27);
export const hiddenInLine = (g, c) => hiddenSingle(g, c, 0, 18);
export function nakedSingle(g, c) {
  for (let i = 0; i < 81; i++) if (!g[i] && popcount(c[i]) === 1) return { k: "naked", cell: i, d: digitsOf(c[i])[0] };
  return null;
}
export function pointing(g, c) {
  for (let b = 0; b < 9; b++) for (let d = 1; d <= 9; d++) {
    const cells = UNITS[18 + b].cells.filter(i => !g[i] && (c[i] & (1 << d)));
    if (cells.length < 2) continue;
    for (const [f, off] of [[ROW, 0], [COL, 9]]) {
      if (!cells.every(i => f(i) === f(cells[0]))) continue;
      const line = off + f(cells[0]);
      const el = UNITS[line].cells.filter(i => BOX(i) !== b && !g[i] && (c[i] & (1 << d)));
      if (el.length) return { k: "pointing", box: 18 + b, line, d, cells, elims: el.map(i => [i, d]) };
    }
  }
  return null;
}
export function claiming(g, c) {
  for (let n = 0; n < 18; n++) for (let d = 1; d <= 9; d++) {
    const u = UNITS[n].cells; if (u.some(i => g[i] === d)) continue;
    const cells = u.filter(i => !g[i] && (c[i] & (1 << d)));
    if (cells.length < 2 || !cells.every(i => BOX(i) === BOX(cells[0]))) continue;
    const box = 18 + BOX(cells[0]);
    const el = UNITS[box].cells.filter(i => !g[i] && (c[i] & (1 << d)) && !cells.includes(i));
    if (el.length) return { k: "claiming", line: n, box, d, cells, elims: el.map(i => [i, d]) };
  }
  return null;
}
export function nakedPair(g, c) {
  for (let n = 0; n < 27; n++) {
    const u = UNITS[n].cells, two = u.filter(i => !g[i] && popcount(c[i]) === 2);
    for (let a = 0; a < two.length; a++) for (let b = a + 1; b < two.length; b++) {
      if (c[two[a]] !== c[two[b]]) continue;
      const ds = digitsOf(c[two[a]]), el = [];
      for (const i of u) { if (i === two[a] || i === two[b] || g[i]) continue; for (const d of ds) if (c[i] & (1 << d)) el.push([i, d]); }
      if (el.length) return { k: "pair", unit: n, cells: [two[a], two[b]], ds, elims: el };
    }
  }
  return null;
}
function combos(arr, k, f, st = 0, acc = []) {
  if (acc.length === k) return f(acc);
  for (let a = st; a < arr.length; a++) { const r = combos(arr, k, f, a + 1, acc.concat(arr[a])); if (r) return r; }
  return null;
}
export function nakedTriple(g, c) {
  for (let n = 0; n < 27; n++) {
    const em = UNITS[n].cells.filter(i => !g[i]); if (em.length < 4) continue;
    const r = combos(em.filter(i => popcount(c[i]) <= 3), 3, cs => {
      const m = cs.reduce((a, i) => a | c[i], 0); if (popcount(m) !== 3) return null;
      const el = []; em.forEach(i => { if (!cs.includes(i)) digitsOf(c[i] & m).forEach(d => el.push([i, d])); });
      return el.length ? { k: "triple", unit: n, cells: cs, ds: digitsOf(m), elims: el } : null;
    });
    if (r) return r;
  }
  return null;
}
export function hiddenSubset(g, c, size) {
  for (let n = 0; n < 27; n++) {
    const u = UNITS[n].cells, em = u.filter(i => !g[i]); if (em.length <= size) continue;
    const ds = [];
    for (let d = 1; d <= 9; d++) { if (u.some(i => g[i] === d)) continue; const k = em.filter(i => c[i] & (1 << d)).length; if (k >= 1 && k <= size) ds.push(d); }
    const r = combos(ds, size, dd => {
      const m = dd.reduce((a, d) => a | (1 << d), 0), cs = em.filter(i => c[i] & m); if (cs.length !== size) return null;
      const el = []; cs.forEach(i => digitsOf(c[i] & ~m).forEach(d => el.push([i, d])));
      return el.length ? { k: size === 2 ? "hpair" : "htriple", unit: n, cells: cs, ds: dd.slice(), elims: el } : null;
    });
    if (r) return r;
  }
  return null;
}
export function xwing(g, c) {
  for (let d = 1; d <= 9; d++) for (const base of ["row", "col"]) {
    const off = base === "row" ? 0 : 9, cross = base === "row" ? COL : ROW, coff = 9 - off, lines = [];
    for (let n = 0; n < 9; n++) { const cs = UNITS[off + n].cells.filter(i => !g[i] && (c[i] & (1 << d))); if (cs.length === 2) lines.push({ n, cs }); }
    for (let a = 0; a < lines.length; a++) for (let b = a + 1; b < lines.length; b++) {
      const A = lines[a], B = lines[b];
      if (cross(A.cs[0]) !== cross(B.cs[0]) || cross(A.cs[1]) !== cross(B.cs[1])) continue;
      const el = [], corners = [...A.cs, ...B.cs];
      for (const k of [cross(A.cs[0]), cross(A.cs[1])]) for (const i of UNITS[coff + k].cells) if (!corners.includes(i) && !g[i] && (c[i] & (1 << d))) el.push([i, d]);
      if (el.length) return { k: "xwing", base, d, lines: [off + A.n, off + B.n], cells: corners, elims: el };
    }
  }
  return null;
}

export const STANDARD = [hiddenInBox, hiddenInLine, nakedSingle, pointing, nakedPair, xwing];
export const EXTENDED = [hiddenInBox, hiddenInLine, nakedSingle, pointing, claiming, nakedPair, (g, c) => hiddenSubset(g, c, 2), nakedTriple, (g, c) => hiddenSubset(g, c, 3), xwing];

/** 가장 쉬운 다음 단계 하나 */
export function nextStep(g, c, set = STANDARD) { for (const f of set) { const s = f(g, c); if (s) return s; } return null; }

/** 단계를 적용한다. g 와 c 를 바꾼다 */
export function applyStep(g, c, s) {
  if (isPlacement(s)) { g[s.cell] = s.d; c[s.cell] = 0; for (const p of PEERS[s.cell]) c[p] &= ~(1 << s.d); }
  else for (const [i, d] of s.elims) c[i] &= ~(1 << d);
}

/** 지금 확정되는 모든 수. how: box 구역 숨은 싱글 · line 줄 숨은 싱글 · naked 하나만 남은 칸 */
export function openMoves(g, c) {
  const m = new Map();
  for (const u of UNITS) for (let d = 1; d <= 9; d++) {
    let cell = -1, n = 0, placed = false;
    for (const i of u.cells) { if (g[i] === d) { placed = true; break; } if (!g[i] && (c[i] & (1 << d))) { n++; cell = i; } }
    if (placed || n !== 1) continue;
    const key = cell * 10 + d, how = u.t === "box" ? "box" : "line", o = m.get(key);
    if (!o || (o.how !== "box" && how === "box")) m.set(key, { i: cell, d, how });
  }
  for (let i = 0; i < 81; i++) if (!g[i] && popcount(c[i]) === 1) { const d = digitsOf(c[i])[0], key = i * 10 + d; if (!m.has(key)) m.set(key, { i, d, how: "naked" }); }
  return [...m.values()];
}
