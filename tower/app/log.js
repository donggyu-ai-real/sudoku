/* 최근 대결 기록. 난이도를 맞추려고 사용자가 직접 복사하는 글을 만든다. 화면도 저장소도 모르는 순수 함수다.
   문제·정답·입력 순서·기기 id·날짜는 글에 넣지 않는다. id 와 at 은 겹침을 가리고 줄 세우는 데만 쓰고 기기 안에 남는다. */
export const KEEP = 20;
const CAUSE = { submit: "오답", slow: "상대가 먼저", zones: "구역 부족", forfeit: "기권", implausible: "너무 빠른 입력" };

/** 한 판 → 저장할 항목. turn 은 그 층의 몇 번째 도전(연습은 몇 번째 연습)인지, sec 는 멈춘 시간을 뺀 시각 */
export function entryOf({ id, at, floor, turn, round, bestOf, mode, practice, excluded, result, rivalSec }) {
  const z = mode === "zone" ? result.zones : null;
  return { id, at, f: floor, n: turn, r: round + 1, of: bestOf, m: mode, win: !!result.win && !excluded, why: excluded ? "implausible" : result.win ? null : result.cause, sec: Math.round(result.endedAt * 10) / 10, rival: rivalSec, blanks: result.total, z: z ? [z.player, z.rival] : null, p: !!practice, x: !!excluded, ...(result.assisted ? { h: true } : {}) };
}
export const cleanLog = x => Array.isArray(x) ? x.filter(e => e && typeof e === "object" && Number.isInteger(e.f) && Number.isFinite(e.sec) && Number.isFinite(e.at)).slice(0, KEEP) : [];
export const addEntry = (log, e) => [e, ...log].slice(0, KEEP);

/** 새 기록 20판. 모자라면 예전 정산 기록으로 채우고, 그때 남기지 않은 값은 "-" 로 둔다(짐작하지 않는다).
    history: tower.summary().history → {count, text} */
export function logText(log, history = []) {
  const seen = new Set(log.map(e => e.id)), old = history.filter(h => !seen.has(h.id)), cause = c => CAUSE[c] || "-";
  const rows = [
    ...log.map(e => ({ at: e.at, c: [e.f, e.n, e.of > 1 ? `${e.r}/${e.of}` : 1, e.m === "zone" ? "구역전" : "추월전", e.win ? "승" : e.x ? "제외" : "패", e.why ? cause(e.why) : "-", e.sec, e.rival, e.blanks, e.z ? `${e.z[0]}:${e.z[1]}` : "-", (e.x ? (e.p ? "연습·기록 제외" : "기록 제외") : e.p ? "연습" : "실전") + (e.h ? "·루미 도움" : "")] })),
    ...old.map(h => ({ at: h.at, c: [h.no, "-", "-", "-", { win: "승", loss: "패", quit: "그만둠", void: "제외" }[h.outcome] || "-", h.outcome === "win" ? "-" : cause(h.cause), h.sec === null ? "-" : Math.round(h.sec * 10) / 10, "-", "-", "-", "예전 기록" + (h.points && h.points[0] + h.points[1] > 1 ? ` ${h.points.join(":")}` : "") + (h.lumi ? "·루미 도움" : "")] }))
  ].sort((a, b) => b.at - a.at).slice(0, KEEP);
  const head = ["층", "도전 회차", "판", "유형", "결과", "사유", "내 시간(초)", "상대 시간(초)", "빈칸", "구역(나:상대)", "구분"];
  return { count: rows.length, text: [`마탑의 첫 별 · 최근 대결 ${rows.length}판 (최신순)`, head.join(","), ...rows.map(r => r.c.join(",")), "내 시간: 제출하거나 기권할 때까지, 멈춘 시간 제외. 오답·기권은 완주 시간이 아님. 구분에 '루미 도움'이 없으면 혼자 푼 판. 상대 시간: 상대가 판 전체를 끝내는 시각. '-': 남아 있지 않은 값."].join("\n") };
}
