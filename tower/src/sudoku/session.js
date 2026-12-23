/* 한 판의 입력. 숫자·메모·지우기·되돌리기와 기록만 맡는다.
   정답을 받지 않으므로 맞고 틀림을 알 수도, 알려 줄 수도 없다. */
import { PEERS, parseGrid, formatGrid } from "./grid.js";
import { applyEvent, emptyBoard, encodeLog, decodeLog } from "./log.js";

const HIST = 300;

/** puzzle: 문제, time: 경과 초를 주는 함수, peerNotes: 숫자를 놓으면 같은 줄·구역의 그 메모를 지울지,
    guard(act,i,d): 막을 이유 코드 또는 null (특수 조건용) */
export function createSession({ puzzle, time, peerNotes = false, guard = null, saved = null }) {
  const puz = parseGrid(puzzle); if (!puz) throw new TypeError("문제 형식이 아니다");
  let b = emptyBoard(puz), log = [], hist = [];
  const fixed = new Set();   // 루미가 채운 칸: 되돌리기까지 포함해 다시 바꿀 수 없다
  if (saved) { log = decodeLog(saved.log); for (const e of log) { applyEvent(b, e); if (e.h) fixed.add(e.i); } hist = (saved.hist || []).map(h => h.map(x => x.slice())); }

  const no = code => ({ ok: false, code, events: [] });
  const inside = (i, d) => Number.isInteger(i) && i >= 0 && i < 81 && (d === undefined || (Number.isInteger(d) && d >= 1 && d <= 9));
  function commit(evs) { const t = Math.round(time() * 1000) / 1000; const out = evs.map(e => ({ t, ...e })); for (const e of out) { applyEvent(b, e); log.push(e); } return { ok: true, code: null, events: out }; }
  function snap(cells) { hist.push(cells.map(i => [i, b.g[i], b.notes[i]])); if (hist.length > HIST) hist.shift(); }

  return {
    place(i, d) {
      if (!inside(i, d)) return no("input"); if (puz[i]) return no("given"); if (fixed.has(i)) return no("fixed"); if (b.g[i] === d) return no("same");
      const why = guard && guard("place", i, d); if (why) return no(why);
      const peers = peerNotes ? PEERS[i].filter(p => b.notes[p] & (1 << d)) : [];
      snap([i, ...peers]);
      return commit([{ a: "p", i, d }, ...peers.map(p => ({ a: "ns", i: p, m: b.notes[p] & ~(1 << d) }))]);
    },
    erase(i) {
      if (!inside(i)) return no("input"); if (puz[i]) return no("given"); if (fixed.has(i)) return no("fixed");
      if (b.g[i]) { const why = guard && guard("erase", i); if (why) return no(why); snap([i]); return commit([{ a: "e", i }]); }
      if (b.notes[i]) { snap([i]); return commit([{ a: "ns", i, m: 0 }]); }
      return no("empty");
    },
    note(i, d) {
      if (!inside(i, d)) return no("input"); if (puz[i]) return no("given"); if (b.g[i]) return no("filled");
      const why = guard && guard("note", i, d); if (why) return no(why);
      snap([i]); return commit([{ a: "n", i, d }]);
    },
    /** 정답을 받아 칸을 채우고 잠근다. 이 칸으로 돌아갈 수 있는 되돌리기 기록은 지운다 */
    assist(i, d) {
      if (!inside(i, d)) return no("input"); if (puz[i]) return no("given"); if (fixed.has(i)) return no("fixed");
      const why = guard && guard("place", i, d); if (why) return no(why);
      const peers = peerNotes ? PEERS[i].filter(p => b.notes[p] & (1 << d)) : [];
      fixed.add(i); hist = hist.map(h => h.filter(x => x[0] !== i)).filter(h => h.length);
      return commit([{ a: "p", i, d, h: 1 }, ...peers.map(p => ({ a: "ns", i: p, m: b.notes[p] & ~(1 << d) }))]);
    },
    undo() {
      const h = hist[hist.length - 1]; if (!h) return no("nothing");
      const [i0, v0] = h[0]; if (b.g[i0] !== v0) { const why = guard && guard("undo", i0, v0); if (why) return no(why); }
      hist.pop();
      return commit(h.map(([i, v, n]) => v !== b.g[i] ? (v ? { a: "p", i, d: v, u: 1 } : { a: "e", i, ...(n ? { m: n } : {}), u: 1 }) : n !== b.notes[i] ? { a: "ns", i, m: n, u: 1 } : null).filter(Boolean));
    },
    /** 엔진이 남기는 표시(rj·sub·end)와 리플레이 입력 */
    mark(e) { return commit([e]); },
    feed(e) { applyEvent(b, e); log.push(e); if (e.h) fixed.add(e.i); },
    get puzzle() { return puz.slice(); }, get board() { return b.g.slice(); }, get notes() { return b.notes.slice(); }, get log() { return log.map(e => ({ ...e })); },
    get canUndo() { return hist.length > 0; }, get blanks() { let n = 0; for (const v of b.g) if (!v) n++; return n; },
    get full() { return !b.g.includes(0); },
    _log: log, _g: () => b.g,
    save() { return { puzzle: formatGrid(puz), log: encodeLog(log), hist: hist.map(h => h.map(x => x.slice())) }; }
  };
}
