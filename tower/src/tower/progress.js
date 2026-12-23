/* 진행 상태. 순수 함수만 있다: 상태를 받아 새 상태를 돌려준다.
   여러 기기에서 따로 진행해도 합칠 수 있는 모양이다.
     - 횟수는 기기마다 따로 센다(합칠 때 기기별 큰 값 → 중복해서 더해지지 않는다)
     - 최초 돌파·최초 보상은 층마다 한 칸뿐이라 두 번 받을 수 없다
     - 도전 번호는 기기마다 하나씩 늘고, 정산한 번호를 기억해 같은 도전을 두 번 정산하지 않는다
     - 루미의 마법은 쓴 기록(lumi)만 남긴다. 열쇠가 "도전#판"이라 한 판에 두 번 남지 않는다. 받은 수는 돌파 기록에서 계산한다
     - 백업으로 되돌리면 세대(epoch)를 올린다. 세대가 다르면 섞지 않고 새 세대를 쓴다 */
export const PROGRESS_VERSION = 1;
const HISTORY = 50, clone = x => JSON.parse(JSON.stringify(x));

export const emptyProgress = () => ({ v: PROGRESS_VERSION, epoch: 0, floors: {}, grants: {}, repeat: {}, seq: {}, settled: {}, history: [] });
const floorOf = (S, id) => S.floors[id] || (S.floors[id] = { by: {}, cleared: null, best: null, fast: null });
const countOf = (f, dev) => f.by[dev] || (f.by[dev] = { tries: 0, wins: 0, losses: 0, quits: 0, voids: 0 });

const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
/* 어느 기기에서 비교해도 같은 쪽이 이기도록 끝까지 순서를 정한다 */
const betterBest = (a, b) => !b ? a : !a ? b : (b.score - a.score || a.sec - b.sec || a.at - b.at || cmp(a.id, b.id)) <= 0 ? a : b;
const betterFast = (a, b) => !b ? a : !a ? b : (a.sec - b.sec || b.score - a.score || a.at - b.at || cmp(a.id, b.id)) <= 0 ? a : b;
const byRecent = (a, b) => b.at - a.at || cmp(a.id, b.id);
const earlier = (a, b) => !b ? a : !a ? b : (a.at - b.at || cmp(a.id, b.id)) <= 0 ? a : b;

/* 단독 돌파와 도움받은 돌파. 먼저 한 쪽이 cleared 에 있고, 다른 쪽을 나중에 하면 solo/aided 에 남긴다. 표시가 없는 옛 기록은 단독이다 */
const soloOf = f => f.cleared && !f.cleared.lumi ? f.cleared : f.solo || null, aidedOf = f => f.cleared && f.cleared.lumi ? f.cleared : f.aided || null;
export const lumiKey = (id, round) => id + "#" + round;
export const lumiSpent = S => Object.keys(S.lumi || {}).length;
export const usedLumi = (S, id) => Object.keys(S.lumi || {}).some(k => k.startsWith(id + "#"));
/** 쓴 기록을 모은다. 쓴 것은 어느 쪽에서도 사라지지 않는다 */
export function joinLumi(S, more) { if (more && Object.keys(more).length) { const m = S.lumi || (S.lumi = {}); for (const k in more) m[k] = clone(!m[k] || (more[k].at - m[k].at || more[k].cell - m[k].cell) < 0 ? more[k] : m[k]); } return S; }

export const attemptId = (dev, n) => dev + ":" + n;
export const parseAttempt = id => { const k = id.lastIndexOf(":"); return { dev: id.slice(0, k), n: +id.slice(k + 1) }; };
export const isSettled = (S, id) => { const { dev, n } = parseAttempt(id); return (S.settled[dev] || 0) >= n; };

/** 도전 시작: 횟수를 올리고 번호를 준다 */
export function beginAttempt(S0, floor, dev) { const S = clone(S0), n = (S.seq[dev] || 0) + 1; S.seq[dev] = n; countOf(floorOf(S, floor), dev).tries++; return { S, id: attemptId(dev, n) }; }

/** 도전 정산. 이미 정산한 번호면 아무것도 바꾸지 않는다.
    o: {id, floor, no, outcome:"win"|"loss"|"quit"|"void", at, score, sec, cause, points:[내 승, 상대 승], first:[보상], repeat:[보상]}
    → {S, done, firstClear, granted:[{kind,id,n}], newBest, newFast} */
export function settleAttempt(S0, o) {
  const none = { S: S0, done: false, firstClear: false, granted: [], newBest: false, newFast: false }; if (isSettled(S0, o.id)) return none;
  const S = clone(S0), { dev, n } = parseAttempt(o.id), f = floorOf(S, o.floor), c = countOf(f, dev); S.settled[dev] = n; S.seq[dev] = Math.max(S.seq[dev] || 0, n);
  const r = { S, done: true, firstClear: false, granted: [], newBest: false, newFast: false };
  c[{ win: "wins", loss: "losses", quit: "quits", void: "voids" }[o.outcome]]++;
  const aided = usedLumi(S, o.id); r.aided = aided; if (aided) for (const k of ["aTries", { win: "aWins", loss: "aLosses", quit: "aQuits", void: "aVoids" }[o.outcome]]) c[k] = (c[k] || 0) + 1;
  if (o.outcome === "win") {
    const mark = { at: o.at, id: o.id, ...(aided ? { lumi: 1 } : {}) }; r.firstSolo = !aided && !soloOf(f);
    if (!f.cleared) { r.firstClear = true; f.cleared = mark; } else if (aided && !aidedOf(f)) f.aided = mark; else if (r.firstSolo) f.solo = mark;
    const key = "first:" + o.floor; if (!S.grants[key] && o.first && o.first.length) { S.grants[key] = { at: o.at, id: o.id, items: clone(o.first) }; r.granted.push(...clone(o.first)); }
    if (!r.firstClear && o.repeat && o.repeat.length) { const w = S.repeat[dev] || (S.repeat[dev] = {}); for (const x of o.repeat) w[x.kind + "/" + x.id] = (w[x.kind + "/" + x.id] || 0) + x.n; r.granted.push(...clone(o.repeat)); }
    if (!aided) { const rec = { score: o.score, sec: o.sec, at: o.at, id: o.id }, b = betterBest(rec, f.best), q = betterFast(rec, f.fast); r.newBest = b === rec; r.newFast = q === rec; f.best = b; f.fast = q; }   // 최고 기록은 혼자 한 것만
  }
  S.history = [{ id: o.id, floor: o.floor, no: o.no, at: o.at, outcome: o.outcome, cause: o.cause || null, score: o.score ?? null, sec: o.sec ?? null, points: o.points || null, ...(aided ? { lumi: 1 } : {}) }, ...S.history].sort(byRecent).slice(0, HISTORY); return r;
}

/** 두 기기의 진행을 합친다. 순서를 바꾸거나 여러 번 합쳐도 결과가 같다 */
export function mergeProgress(A, B) {
  if (A.epoch !== B.epoch) return clone(A.epoch > B.epoch ? A : B); const S = clone(A);
  const mx = (a, b) => { for (const k in b) a[k] = Math.max(a[k] || 0, b[k]); };
  for (const id in B.floors) { const x = B.floors[id], f = floorOf(S, id); for (const d in x.by) mx(countOf(f, d), x.by[d]); const s = earlier(soloOf(f), soloOf(x)), a = earlier(aidedOf(f), aidedOf(x)); f.cleared = clone(earlier(f.cleared, x.cleared)); delete f.solo; delete f.aided; if (f.cleared && f.cleared.lumi && s) f.solo = clone(s); if (f.cleared && !f.cleared.lumi && a) f.aided = clone(a); f.best = clone(betterBest(f.best, x.best)); f.fast = clone(betterFast(f.fast, x.fast)); }
  for (const k in B.grants) S.grants[k] = clone(earlier(S.grants[k], B.grants[k])); for (const d in B.repeat) mx(S.repeat[d] || (S.repeat[d] = {}), B.repeat[d]); mx(S.seq, B.seq); mx(S.settled, B.settled); joinLumi(S, B.lumi);
  const seen = new Map(); for (const h of [...A.history, ...B.history]) if (!seen.has(h.id)) seen.set(h.id, clone(h)); S.history = [...seen.values()].sort(byRecent).slice(0, HISTORY); return S;
}

/** 지금까지 받은 보상의 합 {"kind/id": n} */
export function wallet(S) { const w = {}; for (const g of Object.values(S.grants)) for (const x of g.items) w[x.kind + "/" + x.id] = (w[x.kind + "/" + x.id] || 0) + x.n; for (const d of Object.values(S.repeat)) for (const k in d) w[k] = (w[k] || 0) + d[k]; return w; }
export const isCleared = (S, id) => !!(S.floors[id] && S.floors[id].cleared);
export const isUnlocked = (S, floor) => floor.requires.every(r => isCleared(S, r));
export function floorStats(S, id) { const f = S.floors[id], t = { tries: 0, wins: 0, losses: 0, quits: 0, voids: 0 }, aided = { ...t }; if (f) for (const c of Object.values(f.by)) for (const k in t) { t[k] += c[k] || 0; aided[k] += c["a" + k[0].toUpperCase() + k.slice(1)] || 0; } return { ...t, aided, solo: !!(f && soloOf(f)), lumi: !!(f && aidedOf(f)), cleared: !!(f && f.cleared), clearedAt: f && f.cleared ? f.cleared.at : null, best: f && f.best ? { ...f.best } : null, fast: f && f.fast ? { ...f.fast } : null }; }
export const highestCleared = (S, tower) => tower.floors.reduce((m, f) => isCleared(S, f.id) ? Math.max(m, f.no) : m, 0);

/** 저장본 모양 검사. 틀리면 이유 코드 */
export function checkProgress(S) {
  const o = x => x && typeof x === "object" && !Array.isArray(x), num = x => typeof x === "number" && Number.isFinite(x) && x >= 0;
  if (!o(S) || S.v !== PROGRESS_VERSION) return "version"; if (!num(S.epoch) || !o(S.floors) || !o(S.grants) || !o(S.repeat) || !o(S.seq) || !o(S.settled) || !Array.isArray(S.history)) return "shape";
  for (const f of Object.values(S.floors)) { if (!o(f) || !o(f.by)) return "floors"; for (const c of Object.values(f.by)) if (!o(c) || !["tries", "wins", "losses", "quits", "voids"].every(k => num(c[k]))) return "floors"; if ([f.cleared, f.solo, f.aided].some(c => c && !num(c.at)) || !Object.values(f.by).every(c => Object.values(c).every(num))) return "floors"; }
  if (S.lumi !== undefined && (!o(S.lumi) || !Object.values(S.lumi).every(x => o(x) && num(x.at) && Number.isInteger(x.cell) && x.cell >= 0 && x.cell < 81))) return "lumi";
  if (![...Object.values(S.seq), ...Object.values(S.settled)].every(num)) return "seq"; for (const g of Object.values(S.grants)) if (!o(g) || !Array.isArray(g.items)) return "grants"; for (const d of Object.values(S.repeat)) if (!o(d) || !Object.values(d).every(num)) return "repeat"; return null;
}
