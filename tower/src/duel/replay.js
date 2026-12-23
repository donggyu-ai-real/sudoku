/* 끝난 경기 다시 보기. 기록만으로 판·상대 진행·사건을 그대로 되살린다. */
import { parseGrid } from "../sudoku/grid.js";
import { decodeLog, boardAt } from "../sudoku/log.js";
import { zoneOwners, replayLog } from "./judge.js";
import { build } from "./duel.js";

/** record: duel.record() 값. 엔진 버전이 달라 되살릴 수 없으면 code:"engine-mismatch" 오류를 던진다 */
export function openReplay(record) {
  const d = build(record.spec, null, null, record), puz = parseGrid(record.spec.puzzle), log = decodeLog(record.log), plan = d._plan, end = record.ended.t;
  return {
    duration: end, events: d._events.map(e => ({ ...e })), result: d.result(), report: d.report(),
    /** t 초의 모습. revealRival 을 켜면 상대가 둔 자리도 준다(경기가 끝났으므로 볼 수 있다) */
    at(t, { revealRival = false } = {}) {
      const x = Math.max(0, Math.min(end, t)), cut = log.filter(e => e.t <= x), b = boardAt(puz, cut);
      return { t: x, board: b.g, notes: b.notes, filled: b.g.filter((v, i) => v && !puz[i]).length, rivalFilled: plan ? plan.ticks.filter(q => q.t <= x).length : null,
        zones: record.spec.mode === "zone" ? zoneOwners(replayLog(puz, null, cut).zoneAt, plan, x).map(o => o === 1 ? "player" : o === -1 ? "rival" : null) : null,
        ...(revealRival && plan ? { rivalMoves: plan.ticks.filter(q => q.t <= x).map(q => ({ t: q.t, i: q.i, d: q.d })) } : {}) };
    }
  };
}
