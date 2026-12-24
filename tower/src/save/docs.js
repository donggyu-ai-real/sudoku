/* 문서 하나를 두 자리(A/B)에 번갈아 쓴다. 쓰는 도중 꺼지거나 한쪽이 깨져도 바로 앞 내용이 남는다.
   봉투: {fmt, v, rev, at, sum, data(문자열)} */
import { seedOf } from "../core/rng.js";
const FMT = "twr", sumOf = (rev, v, s) => seedOf(rev, v, s).toString(36) + "." + s.length;

export function docStore(store, now = Date.now) {
  const slot = (n, k) => n + (k ? ".b" : ".a");
  function readSlot(n, k) { const r = store.get(slot(n, k)); if (!r.ok) return { state: "blocked" }; if (r.value === null || r.value === undefined) return { state: "none" }; try { const e = JSON.parse(r.value); if (e.fmt !== FMT || e.sum !== sumOf(e.rev, e.v, e.data)) return { state: "broken" }; return { state: "ok", k, rev: e.rev, v: e.v, at: e.at, data: JSON.parse(e.data) }; } catch (x) { return { state: "broken" }; } }
  /** → {state:"ok"|"none"|"broken"|"blocked", rev, v, at, data, recovered} */
  function read(n) { const s = [readSlot(n, 0), readSlot(n, 1)], ok = s.filter(x => x.state === "ok").sort((a, b) => b.rev - a.rev); if (ok.length) return { ...ok[0], recovered: s.some(x => x.state === "broken") }; if (s.some(x => x.state === "blocked")) return { state: "blocked" }; return { state: s.some(x => x.state === "broken") ? "broken" : "none" }; }
  /** 새 내용은 오래된 자리에 쓰고 다시 읽어 확인한다 */
  function write(n, v, data) { const cur = read(n); if (cur.state === "blocked") return { ok: false, code: "blocked" }; const rev = (cur.rev || 0) + 1, s = JSON.stringify(data), k = cur.state === "ok" ? 1 - cur.k : 0, r = store.set(slot(n, k), JSON.stringify({ fmt: FMT, v, rev, at: now(), sum: sumOf(rev, v, s), data: s })); if (!r.ok) return { ok: false, code: r.code }; const back = readSlot(n, k); return back.state === "ok" && back.rev === rev ? { ok: true, code: null, rev } : { ok: false, code: "verify" }; }
  return { read, write, remove: n => { store.remove(slot(n, 0)); store.remove(slot(n, 1)); }, raw: n => [0, 1].map(k => store.get(slot(n, k)).value ?? null) };
}
