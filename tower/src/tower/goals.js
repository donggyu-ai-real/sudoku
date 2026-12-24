/* 추가 승리 목표. 경기에서 이기는 것에 더해 층이 요구하는 것. 경기 결과(duel.result())만 본다.
     {k:"score", min} · {k:"grade", min:"A"} · {k:"perfect"} · {k:"under", ratio}(기준 시간의 몇 배 안)
     {k:"zones", min} · {k:"margin", sec}(상대보다 몇 초 이상 먼저) */
const GRADES = ["D", "C", "B", "A", "S"];
const T = {
  score: { ok: g => Number.isInteger(g.min) && g.min >= 0 && g.min <= 100, met: (g, r) => !!r.score && r.score.total >= g.min },
  grade: { ok: g => GRADES.includes(g.min), met: (g, r) => !!r.score && GRADES.indexOf(r.score.grade) >= GRADES.indexOf(g.min) },
  perfect: { ok: () => true, met: (g, r) => r.perfect },
  under: { ok: g => g.ratio > 0 && g.ratio <= 5, met: (g, r, s) => r.sec !== null && r.sec <= s.par * g.ratio },
  zones: { ok: (g, m) => m === "zone" && Number.isInteger(g.min) && g.min >= 1 && g.min <= 9, met: (g, r) => !!r.zones && r.zones.player >= g.min },
  margin: { ok: (g, m) => m === "race" && g.sec > 0, met: (g, r) => r.judge.gap !== undefined && -r.judge.gap >= g.sec }
};
export const GOAL_KINDS = Object.keys(T);
export const validGoal = (g, mode) => !!g && !!T[g.k] && T[g.k].ok(g, mode);
export function checkGoals(goals, result, spec) { const list = (goals || []).map(g => ({ ...g, met: T[g.k].met(g, result, spec) })); return { ok: list.every(g => g.met), list }; }
