/* 가상 상대. 기존 RIVAL.plan 과 같은 결과를 낸다.
   정답표를 보지 않고 지금 판에서 확정되는 칸만 놓는다. 문제와 성향이 같으면 언제나 같은 시간표가 나온다.
   ⚠ 시간표(ticks)에는 상대가 놓는 칸과 숫자가 들어 있다. 엔진 안에서만 쓰고 화면으로 내보내지 않는다. */
import { BOX, ROW, COL, allCandidates, blanksOf } from "../sudoku/grid.js";
import { openMoves, applyStep, nextStep, pointing, nakedPair, xwing } from "../sudoku/techniques.js";
import { hash32 } from "../core/rng.js";
import { allowFn } from "./constraints.js";

/** 이 값이 바뀌면 같은 시드라도 상대 기록이 달라진다. 규칙을 고칠 때 올린다(진행 중인 경기 복구에서 확인한다) */
export const RIVAL_REV = 1;
export const STRATEGIES = ["sweep", "digit", "focus", "target", "plain"];
const COST = { box: 1, line: 1.6, naked: 2.3, pointing: 4, pair: 6, xwing: 9 }, RANK = { box: 0, line: 1, naked: 2 };
const DEF_ORDER = [4, 0, 1, 2, 3, 5, 6, 7, 8];

function pick(opts, cost, salt) { let best = null, bc = 1e9, bh = 0; for (const o of opts) { const c = cost(o), h = hash32(salt, o.i, o.d); if (c < bc || (c === bc && h < bh)) { best = o; bc = c; bh = h; } } return best; }
const openBoxes = (order, g) => order.filter(b => g.some((v, i) => !v && BOX(i) === b));
const orderRank = (order, b) => { const r = order.indexOf(b); return r < 0 ? 9 : r; };
const CHOOSE = {
  /* 가까운 칸부터 쓸어 간다 */
  sweep: (o, st, salt) => pick(o, x => ({ box: 0, line: 6, naked: 10 })[x.how] + (st.last < 0 ? 0 : Math.abs(ROW(x.i) - ROW(st.last)) + Math.abs(COL(x.i) - COL(st.last))), salt),
  /* 숫자 하나를 정하고 다 놓을 때까지 따라간다 */
  digit(o, st, salt) { if (!o.some(x => x.d === st.dg)) { const n = {}; o.forEach(x => n[x.d] = (n[x.d] || 0) + 1); st.dg = +Object.keys(n).sort((a, b) => n[b] - n[a] || a - b)[0]; } return pick(o, x => (x.d === st.dg ? 0 : 20) + RANK[x.how], salt); },
  /* 정한 구역 순서대로 끝낸다 */
  focus(o, st, salt, g) { const cur = openBoxes(st.order, g)[0]; return pick(o, x => (BOX(x.i) === cur ? 0 : 10 + orderRank(st.order, BOX(x.i)) * 3) + (x.how === "box" ? 0 : 1), salt); },
  /* 목표 구역 안을 먼저, 없으면 그 구역을 열어 주는 수를 먼저 */
  target(o, st, salt, g) {
    const cur = openBoxes(st.order, g)[0]; if (cur === undefined) return pick(o, () => 0, salt);
    const c = allCandidates(g), em = []; for (let i = 0; i < 81; i++) if (!g[i] && BOX(i) === cur) em.push(i);
    const help = x => em.reduce((n, j) => n + ((ROW(j) === ROW(x.i) || COL(j) === COL(x.i)) && (c[j] & (1 << x.d)) ? 1 : 0), 0);
    return pick(o, x => BOX(x.i) === cur ? (x.how === "box" ? 0 : 1) : (help(x) > 0 ? 4 - Math.min(2, help(x)) : 12 + orderRank(st.order, BOX(x.i)) * 2), salt);
  },
  plain: (o, st, salt) => pick(o, () => 0, salt)
};

/** 속도 곡선. 클수록 느리다.
    숫자 배열이면 같은 간격으로 놓고 직선으로 잇는다([초반,중반,후반]은 기존과 같다). [[진행률,배율],…] 이면 그 지점들을 잇는다 */
export function tempoAt(curve, f) {
  if (!curve || !curve.length) return 1; if (curve.length === 1) return Array.isArray(curve[0]) ? curve[0][1] : curve[0];
  if (Array.isArray(curve[0])) {
    if (f <= curve[0][0]) return curve[0][1];
    for (let k = 1; k < curve.length; k++) if (f <= curve[k][0]) { const [x0, y0] = curve[k - 1], [x1, y1] = curve[k]; return x1 === x0 ? y1 : y0 + (y1 - y0) * ((f - x0) / (x1 - x0)); }
    return curve[curve.length - 1][1];
  }
  const n = curve.length - 1, x = f * n, i = Math.min(n - 1, Math.floor(x)); return curve[i] + (curve[i + 1] - curve[i]) * (x - i);
}

/** profile: {pace, tempo, strategy, order, seed}. par: 기준 시간(초). 끝내는 시각 = par × pace
    → {ok, ticks:[{t,i,d,how}], zoneAt:[9], end, unit}. ok=false 면 이 기법들로 못 푸는 문제라 대결에 쓸 수 없다 */
export function planRival(puz, profile, par, constraints = []) {
  const g = puz.slice(), c = allCandidates(g), blanks = blanksOf(puz), tempo = profile.tempo || [1, 1, 1];
  const salt0 = hash32(puz.reduce((a, d, i) => hash32(a, d, i), 7), profile.seed || 1), st = { last: -1, dg: 0, order: (profile.order || DEF_ORDER).slice() };
  const allow = constraints.length ? allowFn(constraints, puz) : null, choose = CHOOSE[profile.strategy] || CHOOSE.plain, raw = []; let placed = 0, n = 0;
  while (g.includes(0) && n++ < 400) {
    const all = openMoves(g, c), opts = allow ? all.filter(o => allow(o.i, o.d, placed, g)) : all, k = tempoAt(tempo, placed / blanks), jit = .85 + .3 * (hash32(salt0, n) / 4294967296);
    if (!opts.length) { const s = allow ? pointing(g, c) || nakedPair(g, c) || xwing(g, c) : nextStep(g, c); if (!s) break; applyStep(g, c, s); raw.push({ cost: (COST[s.k] || 5) * k * jit, i: -1 }); continue; }
    const o = choose(opts, st, hash32(salt0, placed), g), scarce = opts.length <= 2 ? .9 : 0;
    applyStep(g, c, { k: "naked", cell: o.i, d: o.d }); st.last = o.i; placed++; raw.push({ cost: (COST[o.how] + scarce) * k * jit, i: o.i, d: o.d, how: o.how });
  }
  const sum = raw.reduce((a, r) => a + r.cost, 0), end = par * profile.pace, unit = end / sum, ticks = [], zoneAt = Array(9).fill(null), left = Array(9).fill(0); let t = 0;
  puz.forEach((v, i) => { if (!v) left[BOX(i)]++; });
  for (const r of raw) { t += r.cost * unit; if (r.i < 0) continue; const tt = Math.round(t * 1000) / 1000; ticks.push({ t: tt, i: r.i, d: r.d, how: r.how }); const b = BOX(r.i); if (--left[b] === 0) zoneAt[b] = tt; }
  left.forEach((k, b) => { if (k === 0 && zoneAt[b] === null) zoneAt[b] = 0; });
  return { ok: !g.includes(0), ticks, zoneAt, end: Math.round(end * 1000) / 1000, unit };
}

/** 예전에 푼 기록을 상대로 쓴다(추월전 전용). 지웠다 다시 채운 칸은 두 번 세지 않는다 */
export function planFromLog(puz, log) {
  const g = puz.slice(), ticks = []; let n = 0, mx = 0;
  for (const e of log) {
    if (e.a === "p") { if (!g[e.i]) n++; g[e.i] = e.d; } else if (e.a === "e") { if (g[e.i]) n--; g[e.i] = 0; } else if (e.a === "sub") { for (const i of e.bad) { if (g[i]) n--; g[i] = 0; } } else continue;
    if (n > mx) { mx = n; ticks.push({ t: e.t, i: e.i, d: e.d, how: "ghost" }); }
  }
  const e = log.find(x => x.a === "end"); if (!e) return { ok: false, ticks, zoneAt: Array(9).fill(null), end: null, unit: 1 };
  return { ok: mx === blanksOf(puz), ticks, zoneAt: Array(9).fill(null), end: e.t, unit: 1, ghost: true };
}

/** 상대 성향 데이터 검사 → 오류 코드 목록 */
export function validateProfile(p) {
  const e = []; if (!p || typeof p !== "object") return ["profile"];
  if (!(p.pace > 0 && p.pace <= 5)) e.push("pace"); if (p.strategy !== undefined && !STRATEGIES.includes(p.strategy)) e.push("strategy");
  if (p.order !== undefined && !(Array.isArray(p.order) && p.order.length && new Set(p.order).size === p.order.length && p.order.every(b => Number.isInteger(b) && b >= 0 && b < 9))) e.push("order");
  if (p.seed !== undefined && !Number.isInteger(p.seed)) e.push("seed");
  if (p.tempo !== undefined) { const t = p.tempo, pts = Array.isArray(t) && t.length > 0 && Array.isArray(t[0]); if (!Array.isArray(t) || !t.length || !(pts ? t.every((q, k) => Array.isArray(q) && q.length === 2 && q[0] >= 0 && q[0] <= 1 && q[1] > 0 && (!k || q[0] >= t[k - 1][0])) : t.every(x => x > 0))) e.push("tempo"); }
  return e;
}
