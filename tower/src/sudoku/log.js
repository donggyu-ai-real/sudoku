/* 플레이 기록. 판정·분석·리플레이·저장은 모두 이 기록만 본다.
   t 는 시작 뒤 초(소수 3자리), 멈춘 시간은 빠져 있다.
     {t,a:"p",i,d}        숫자 놓기(덮어쓰기 포함)
     {t,a:"p",i,d,h:1}    루미가 채움. 그 칸은 그 뒤로 바꿀 수 없다(저장할 때는 "h" 줄)
     {t,a:"e",i,m?}       숫자 지우기. m 은 지운 뒤 되살아난 메모
     {t,a:"n",i,d}        메모 하나 켜고 끄기
     {t,a:"ns",i,m}       칸의 메모를 통째로 바꿈
     {t,a:"rj"}           제출이 받아들여지지 않음(어디가 틀렸는지는 남기지 않는다)
     {t,a:"sub",bad:[칸]} 틀린 채로 끝난 제출(경기가 끝날 때만)
     {t,a:"end"}          맞게 끝냄
   u:1 이 붙은 p·e·ns 는 되돌리기로 생긴 것이다.
   p·e·n·sub·end 는 기존 대결 기록과 뜻이 같아 기존 판정과 서로 대조할 수 있다. */
import { formatGrid, parseGrid } from "./grid.js";

export function emptyBoard(puz) { return { g: puz.slice(), notes: new Array(81).fill(0) }; }

/** 기록 한 줄을 판에 적용한다 */
export function applyEvent(b, e) {
  switch (e.a) {
    case "p": b.g[e.i] = e.d; b.notes[e.i] = 0; break;
    case "e": b.g[e.i] = 0; b.notes[e.i] = e.m || 0; break;
    case "n": b.notes[e.i] ^= 1 << e.d; break;
    case "ns": b.notes[e.i] = e.m; break;
    case "sub": for (const i of e.bad) b.g[i] = 0; break;
  }
  return b;
}
export function boardAt(puz, log, t = Infinity) { const b = emptyBoard(puz); for (const e of log) { if (e.t > t) break; applyEvent(b, e); } return b; }

const n36 = n => n.toString(36);
/** 기록 → 문자열. 밀리초까지 그대로 보존한다 */
export function encodeLog(log) {
  let last = 0;
  return log.map(e => {
    const ms = Math.round(e.t * 1000), dt = n36(ms - last); last = ms; const u = e.u ? "~" : "";
    switch (e.a) {
      case "p": return (e.h ? "h" : "p") + u + dt + "." + n36(e.i) + "." + e.d;
      case "e": return "e" + u + dt + "." + n36(e.i) + (e.m ? "." + n36(e.m) : "");
      case "n": return "n" + u + dt + "." + n36(e.i) + "." + e.d;
      case "ns": return "m" + u + dt + "." + n36(e.i) + "." + n36(e.m);
      case "rj": return "r" + dt;
      case "sub": return "s" + dt + "." + e.bad.map(n36).join(".");
      case "end": return "x" + dt;
      default: throw new Error("모르는 기록: " + e.a);
    }
  }).join(" ");
}
export function decodeLog(s) {
  if (!s) return []; let last = 0;
  const num = x => { const n = parseInt(x, 36); if (!/^[0-9a-z]+$/.test(x || "") || Number.isNaN(n)) throw new Error("깨진 기록"); return n; };
  const cell = x => { const n = num(x); if (n > 80) throw new Error("깨진 기록"); return n; };
  const dig = x => { if (!/^[1-9]$/.test(x || "")) throw new Error("깨진 기록"); return +x; };
  return s.split(" ").map(w => {
    const k = w[0], u = w[1] === "~", f = w.slice(u ? 2 : 1).split("."); last += num(f[0]); const t = last / 1000, U = u ? { u: 1 } : {};
    switch (k) {
      case "p": return { t, a: "p", i: cell(f[1]), d: dig(f[2]), ...U };
      case "h": return { t, a: "p", i: cell(f[1]), d: dig(f[2]), h: 1 };
      case "e": return { t, a: "e", i: cell(f[1]), ...(f[2] ? { m: num(f[2]) } : {}), ...U };
      case "n": return { t, a: "n", i: cell(f[1]), d: dig(f[2]), ...U };
      case "m": return { t, a: "ns", i: cell(f[1]), m: num(f[2]), ...U };
      case "r": return { t, a: "rj" };
      case "s": return { t, a: "sub", bad: f.slice(1).map(cell) };
      case "x": return { t, a: "end" };
      default: throw new Error("깨진 기록");
    }
  });
}
export { formatGrid, parseGrid };
