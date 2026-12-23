/* 연출 감독. 엔진 사건을 연출 지시로 바꾼다. 무엇을 보여 줄지는 전부 규칙 데이터에 있다.
   규칙: {on:"사건", if:{필드:값 | [값들] | {min,max}}, cues:[지시], gap:ms(같은 규칙의 최소 간격), sets:"묶음"(같은 묶음에서 먼저 맞은 하나만)}
   지시 안의 "$필드" 는 사건의 값으로 바뀐다. "$who|player=a,rival=b" 처럼 바꿔 쓸 수도 있다. */
import { EVENTS, validCue } from "./contract.js";
import { createEmitter } from "../core/emitter.js";

const hit = (cond, ev) => Object.entries(cond || {}).every(([k, want]) => { const v = ev[k]; if (Array.isArray(want)) return want.includes(v); if (want && typeof want === "object") return typeof v === "number" && (want.min === undefined || v >= want.min) && (want.max === undefined || v <= want.max); return v === want; });
const fill = (x, ev) => { if (typeof x !== "string" || x[0] !== "$") return x; const [name, map] = x.slice(1).split("|"), v = ev[name]; if (!map) return v; const m = Object.fromEntries(map.split(",").map(p => p.split("="))); return m[v] ?? m["*"]; };

/** 규칙 데이터 검사 → [{path, code}] */
export function checkRules(rules) { const e = []; (rules || []).forEach((r, k) => { if (!EVENTS.includes(r.on)) e.push({ path: `rules[${k}].on`, code: "event" }); (r.cues || []).forEach((c, j) => { const dyn = Object.values(c).some(v => typeof v === "string" && v[0] === "$"); if (!dyn && !validCue(c)) e.push({ path: `rules[${k}].cues[${j}]`, code: "cue" }); }); if (!r.cues || !r.cues.length) e.push({ path: `rules[${k}].cues`, code: "empty" }); }); return e; }

/** 시간은 밖에서 준다(tick). 엔진과 같은 시계를 쓰면 배속·다시 보기에서도 맞는다 */
export function createDirector({ rules, now }) {
  const bad = checkRules(rules); if (bad.length) throw new TypeError("연출 규칙 오류: " + bad.map(b => b.path + " " + b.code).join(", ")); const em = createEmitter(), last = new Map(); let queue = [], stats = { sent: 0, dropped: 0, invalid: 0 };
  const send = c => { if (!validCue(c)) { stats.invalid++; return; } stats.sent++; em.emit({ type: "cue", cue: c }); };
  return {
    onCue: f => em.on(e => f(e.cue)), get stats() { return { ...stats, waiting: queue.length }; },
    handle(ev) { const t = now(), done = new Set(); rules.forEach((r, k) => { if (r.on !== ev.type || !hit(r.if, ev) || (r.sets && done.has(r.sets))) return; if (r.sets) done.add(r.sets); if (r.gap && last.has(k) && t - last.get(k) < r.gap) { stats.dropped++; return; } last.set(k, t); let at = t; for (const c0 of r.cues) { const c = Object.fromEntries(Object.entries(c0).map(([q, v]) => [q, fill(v, ev)])); if (c.do === "wait") { at += c.ms; continue; } if (at <= t) send(c); else queue.push({ at, c }); } }); },
    tick() { const t = now(), due = queue.filter(q => q.at <= t).sort((a, b) => a.at - b.at); if (due.length) { queue = queue.filter(q => q.at > t); due.forEach(q => send(q.c)); } }, clear() { queue = []; last.clear(); }
  };
}
