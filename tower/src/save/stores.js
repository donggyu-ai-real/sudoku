/* 저장소 어댑터. 모두 {get, set, remove, keys} 이고 실패는 예외가 아니라 {ok, code} 로 알린다.
   새 게임은 "twr1." 로 시작하는 키만 쓴다. 기존 기록(sdk2-, sdk3-, sdk54-, ink-auth)에는 쓰는 길 자체가 없다. */
export const NS = "twr1.";
const codeOf = e => e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014) ? "quota" : "blocked";

/** 브라우저 저장소. storage 를 읽는 것만으로 막히는 브라우저가 있어 함수로 받는다 */
export function browserStore(getStorage = () => globalThis.localStorage) {
  const run = f => { try { const s = getStorage(); if (!s) return { ok: false, code: "blocked" }; return { ok: true, code: null, value: f(s) }; } catch (e) { return { ok: false, code: codeOf(e) }; } };
  return { get: k => run(s => s.getItem(k)), set: (k, v) => run(s => s.setItem(k, v)), remove: k => run(s => s.removeItem(k)), keys: () => { const r = run(s => { const a = []; for (let i = 0; i < s.length; i++) a.push(s.key(i)); return a; }); return r.ok ? r.value : []; } };
}
/** 메모리 저장소(검사·개발 도구용). limit: 글자 수 한도, fail: 다음 쓰기들이 낼 오류 코드 */
export function memoryStore(init = {}, { limit = Infinity } = {}) {
  const m = new Map(Object.entries(init)); const size = () => { let n = 0; for (const [k, v] of m) n += k.length + v.length; return n; };
  return { fail: null, writes: 0, get: k => ({ ok: true, code: null, value: m.has(k) ? m.get(k) : null }), set(k, v) { if (this.fail) return { ok: false, code: this.fail }; const old = m.has(k) ? k.length + m.get(k).length : 0; if (size() - old + k.length + v.length > limit) return { ok: false, code: "quota" }; m.set(k, String(v)); this.writes++; return { ok: true, code: null }; }, remove(k) { m.delete(k); return { ok: true, code: null }; }, keys: () => [...m.keys()], dump: () => Object.fromEntries(m) };
}
/** 이름공간 밖으로는 읽지도 쓰지도 못하게 감싼다. 이름은 NS 없이 쓴다 */
export function scoped(store) {
  const K = n => { if (typeof n !== "string" || !/^[a-zA-Z0-9][\w.@:-]*$/.test(n)) throw new TypeError("저장 이름 형식: " + n); return NS + n; };
  return { get: n => store.get(K(n)), set: (n, v) => store.set(K(n), v), remove: n => store.remove(K(n)), keys: () => store.keys().filter(k => k.startsWith(NS)).map(k => k.slice(NS.length)) };
}
