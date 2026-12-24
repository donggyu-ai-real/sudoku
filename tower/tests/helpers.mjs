import assert from "node:assert/strict"; import * as D from "../src/duel/index.js"; import * as S from "../src/sudoku/index.js"; import { manualClock } from "../src/core/clock.js";
/** 경기 하나를 실제 엔진으로 끝낸다. win=true 면 상대보다 빨리 풀고, 아니면 기권한다 */
export function play(spec, win, { rate = .5, wrong = 0, clock = manualClock(), onEvent } = {}) {
  const c = clock, d = D.createDuel({ spec, now: c.now }), sol = S.solve(S.parseGrid(spec.puzzle)); if (onEvent) d.on(onEvent); d.start(); if (!win) { c.advance(3000); d.forfeit(); return d.result(); }
  const seal = spec.constraints.find(x => x.k === "digitSeal"), rows = spec.constraints.find(x => x.k === "startRows"), kz = spec.constraints.find(x => x.k === "keepZones"), P0 = S.parseGrid(spec.puzzle);
  const first = i => (rows && rows.rows.includes(S.ROW(i)) ? 0 : 2) + (kz && kz.zones.includes(S.BOX(i)) ? 0 : 1) + (seal && sol[i] === seal.d ? 9 : 0), cells = P0.map((v, i) => v ? -1 : i).filter(i => i >= 0).map((i, k) => [first(i) * 1000 + S.BOX(i) * 10 + k / 100, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const step = spec.par * rate * 1000 / cells.length; cells.forEach((i, k) => { c.advance(step); d.tick(); if (k < wrong) d.place(i, sol[i] % 9 + 1); d.place(i, sol[i]); }); d.submit(); assert.equal(d.status, "ended"); return d.result();
}
