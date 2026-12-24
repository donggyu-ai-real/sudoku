/* 100층 문제 전부를 실제 엔진으로 분석한다: node tower/tools/analyze-floors.mjs [폴더]
   → puzzles.csv(문제마다) floors.csv(층마다) summary.json. 층 데이터는 읽기만 한다.
   여기 나오는 값은 모두 문제의 구조와 상대 설정에서 계산한 것이고, 사람이 푼 시간이 아니다. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import * as S from "../src/sudoku/index.js"; import { allCandidates } from "../src/sudoku/grid.js"; import { planRival } from "../src/duel/rival.js"; import { makeData } from "../app/floors.js";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), rows = JSON.parse(fs.readFileSync(path.join(root, "data/ascent/floors.json"), "utf8"));
const avg = a => a.reduce((p, q) => p + q, 0) / a.length, med = a => { const s = [...a].sort((p, q) => p - q), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; }, r1 = x => x === null ? null : Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;
/** 상대와 같은 비용표: 한 수를 찾는 데 드는 상대적인 수고. 초가 아니다 */
export const COST = { box: 1, line: 1.6, naked: 2.3, pointing: 4, pair: 6, xwing: 9 }, TECH = ["", "숨은 싱글", "네이키드 싱글", "포인팅·페어", "엑스윙"];

/** 문제 하나. 가장 쉬운 수부터 두는 풀이를 따라가며 센다 */
export function analyze(z) {
  const puz = S.parseGrid(z), v = S.verifyPuzzle(z), path = S.solvePath(puz), g = puz.slice(), c = allCandidates(g), total = g.filter(x => !x).length; let load = 0, box = 0, line = 0, naked = 0, elim = 0, narrow = 0, one = 0, run = 0, worst = 0, firstWall = null; const phase = [0, 0, 0], open = [];
  const mustNaked = [];   // 숨은 싱글이 하나도 없어 칸의 후보를 다 세어야 하는 순간
  for (const s of path.steps) {
    const mv = S.openMoves(g, c), left = g.filter(x => !x).length, part = Math.min(2, Math.floor((total - left) / total * 3));
    if (S.isPlacement(s)) {
      open.push(mv.length); const how = s.k === "naked" ? "naked" : s.unit >= 18 ? "box" : "line"; if (how === "box") box++; else if (how === "line") line++; else naked++; load += COST[how]; if (mv.length <= 2 && left > 3) { narrow++; phase[part]++; } if (mv.length === 1 && left > 3) one++;   /* 마지막 세 칸은 늘 둘 곳이 적어서 뺀다 */ if (how === "naked") mustNaked.push(left); run = 0;
    } else { elim++; load += COST[s.k]; phase[part]++; run++; worst = Math.max(worst, run); if (firstWall === null) firstWall = total - left; }
    S.applyStep(g, c, s);
  }
  return { ok: v.ok && path.solved, blanks: total, tier: path.tier, tech: TECH[path.tier], steps: path.steps.length, box, line, naked, elim, pointing: path.counts.pointing || 0, pair: path.counts.pair || 0, xwing: path.counts.xwing || 0, open0: open[0] ?? 0, open5: r1(avg(open.slice(0, 5))), openAvg: r1(avg(open)), narrow, one, wallRun: worst, firstWall, early: phase[0], mid: phase[1], late: phase[2], load: r1(load), effort: S.effort(puz).cost };
}
export function analyzeAll(data = rows) {
  const puzzles = []; for (const row of data) { const n = {}; for (const d of row.deck) {
    const k = d.k, no = n[k] = (n[k] || 0) + 1, turn = no - 1, spec = makeData([row], turn).floors[0].rounds[k], a = analyze(d.z); if (spec.puzzle !== d.z) throw new Error("문제 순서가 게임과 다르다");
    // 상대 시간표는 게임과 같은 함수로 만든다
    const par = S.parTime(S.parseGrid(d.z), spec.level), plan = planRival(S.parseGrid(d.z), spec.tune, par), fifth = [...plan.zoneAt].sort((p, q) => p - q)[4], zone = spec.mode === "zone", limit = zone ? fifth : plan.end;
    puzzles.push({ floor: row.f, round: k + 1, no, mode: zone ? "구역전" : "추월전", boss: row.seq.length > 1 ? 1 : 0, label: d.l, ...a, rivalEnd: Math.round(plan.end), rivalFifth: zone ? Math.round(fifth) : null, limit: Math.round(limit), perBlank: r2(limit / a.blanks), perLoad: r2(plan.end / a.load), par, pace: r2(plan.end / par), plan: plan.ok });
  } } return puzzles;
}
export function floorsOf(puzzles, data = rows) {
  const out = data.map(row => { const P = puzzles.filter(p => p.floor === row.f), L = P.map(p => p.load), m = k => med(P.map(p => p[k])), sorted = [...L].sort((a, b) => a - b); return {
    floor: row.f, name: row.name, region: row.region, kind: row.seq.length > 1 ? `관문(${Math.ceil(row.seq.length / 2)}승)` : "일반", modes: [...new Set(P.map(p => p.mode))].join("+"), n: P.length, blanks: m("blanks"), tierMin: Math.min(...P.map(p => p.tier)), tierMax: Math.max(...P.map(p => p.tier)), hardShare: r2(P.filter(p => p.tier >= 3).length / P.length), xwingShare: r2(P.filter(p => p.tier === 4).length / P.length),
    steps: m("steps"), open0: m("open0"), open5: r1(m("open5")), narrow: m("narrow"), elim: m("elim"), firstWall: P.some(p => p.firstWall !== null) ? med(P.filter(p => p.firstWall !== null).map(p => p.firstWall)) : null, load: r1(med(L)), loadMin: sorted[0], loadMax: sorted.at(-1), spread: r2(sorted.at(-1) / sorted[0]), retryLoad: r2(avg([...new Set(P.map(p => p.round))].map(k => { const q = P.filter(p => p.round === k); return q.at(-1).load / q[0].load; })) - 1), retryDemand: r2(avg([...new Set(P.map(p => p.round))].map(k => { const q = P.filter(p => p.round === k); return q[0].perLoad / q.at(-1).perLoad; })) - 1), early: r1(avg(P.map(p => p.early))), mid: r1(avg(P.map(p => p.mid))), late: r1(avg(P.map(p => p.late))),
    rivalMin: Math.min(...P.map(p => p.rivalEnd)), rival: m("rivalEnd"), rivalMax: Math.max(...P.map(p => p.rivalEnd)), limit: Math.round(m("limit")), perBlank: r2(m("perBlank")), perLoad: r2(m("perLoad")), pace: r2(m("pace")) }; });
  // 압박 = 수고 ÷ 상대 시간(1분에 해내야 하는 수고). 바로 아래층과, 그리고 아래 다섯 층 중앙값과 비교한다
  out.forEach((f, i) => { f.demand = r1(60 / f.perLoad); const p = out[i - 1], w = out.slice(Math.max(0, i - 5), i); f.loadStep = p ? r2(f.load / p.load - 1) : null; f.demandStep = p ? r2(f.demand / p.demand - 1) : null; f.loadTrend = w.length ? r2(f.load / med(w.map(x => x.load)) - 1) : null; f.demandTrend = w.length ? r2(f.demand / med(w.map(x => x.demand)) - 1) : null;
    // 구역전은 상대 시간이 원래 길어 추월전과 번갈아 오르내린다. 같은 방식의 바로 앞 층과 비교한 값
    const same = out.slice(0, i).reverse().find(x => x.modes === f.modes) || null; f.demandSame = same ? r2(f.demand / same.demand - 1) : null; f.sameFloor = same ? same.floor : null; });
  return out;
}
export const csv = list => { const k = Object.keys(list[0]), q = v => v === null || v === undefined ? "" : /[",\n]/.test(v) ? `"${String(v).replaceAll('"', '""')}"` : v; return "\ufeff" + [k.join(","), ...list.map(x => k.map(c => q(x[c])).join(","))].join("\n") + "\n"; };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(process.argv[2] || path.join(root, "docs/difficulty")), P = analyzeAll(), F = floorsOf(P); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "puzzles.csv"), csv(P)); fs.writeFileSync(path.join(dir, "floors.csv"), csv(F));
  console.log(`문제 ${P.length}개 · 안 풀리는 것 ${P.filter(p => !p.ok || !p.plan).length}개 → ${path.relative(process.cwd(), dir) || "."}`);
}
