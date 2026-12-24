/* 채점. 기존 RULES.score 와 숫자가 같다. 문장 대신 코드를 준다. */
export function gradeOf(total) { return total >= 95 ? "S" : total >= 85 ? "A" : total >= 70 ? "B" : total >= 55 ? "C" : "D"; }

const HELP = [ // [코드, 한 번에, 최대, 켜기만 해도 깎이는 고정값]
  ["fill", 8, 8, true], ["auto", 1, 10], ["peek", 2, 10], ["pos", 8, 8, true], ["coach", 2, 12], ["chk", 2, 6], ["contra", 3, 9]
];

/** {sec, par, rev 드러난 오답, mis 놓았던 오답 전체, casual, hints, used} → {time 40, acc 30, ind 30, total, grade, cuts} */
export function score({ sec, par, rev = 0, mis = 0, casual = false, hints = 0, used = {} }) {
  const r = sec / par, time = r <= .6 ? 40 : r >= 2 ? 5 : Math.round(40 - (r - .6) / 1.4 * 35);
  const acc = Math.max(0, 30 - (casual ? mis : rev) * 8), cuts = [];
  let ind = 30;
  if (hints) { const p = Math.min(30, hints * 6); ind -= p; cuts.push({ code: "hint", n: hints, points: p }); }
  for (const [k, each, max, flat] of HELP) if (used[k]) { const p = flat ? each : Math.min(max, used[k] * each); ind -= p; cuts.push({ code: k, n: +used[k], points: p }); }
  ind = Math.max(0, ind); const total = time + acc + ind;
  return { time, acc, ind, total, grade: gradeOf(total), par, cuts };
}

/** 시간 점수 pts 를 받을 수 있는 한계 초 */
export const secForTime = (par, pts) => par * (0.6 + (40 - pts + 0.5) / 35 * 1.4);

/** 사람 손으로 보기 어려운 입력인가 (기록에서 뺄지 정하는 기준). ms: 숫자를 놓은 시각들 */
export function implausible(ms, sec, par) {
  if (!ms || ms.length < 15 || !par) return false;
  let fast = 0; for (let k = 1; k < ms.length; k++) if (ms[k] - ms[k - 1] < 600) fast++;
  return fast / (ms.length - 1) >= .8 && sec < par * .25;
}
