/* 난이도 단계와 기준 시간. 값은 기존 RULES 와 같다.
   이름은 붙이지 않는다(기획에서 정한다). 층 데이터는 번호로만 부른다. */
import { effort } from "./complexity.js";

export const LEVELS = {
  1: { source: "make", tier: 1, clues: 38, par: 360 },
  2: { source: "make", tier: 2, clues: 34, par: 480, maxNaked: 3, band: { lo: 59, hi: 66, med: 63 } },
  3: { source: "make", tier: 2, clues: 30, par: 600, band: { lo: 67, hi: 74, med: 70.5 } },
  4: { source: "make", tier: 3, clues: 26, par: 900 },
  5: { source: "bank", tier: 4, par: 1320 }
};

/** 기준 시간(초). 체감 비용이 있는 단계는 0.9~1.15배로 조정한다 */
export function parTime(puz, level) {
  const L = LEVELS[level]; if (!L) throw new RangeError("없는 난이도: " + level);
  if (!L.band || !puz) return L.par;
  return Math.round(L.par * Math.max(.9, Math.min(1.15, effort(puz).cost / L.band.med)));
}
