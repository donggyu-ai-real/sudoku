/* 사건 전달. 듣는 쪽에서 난 오류가 엔진을 멈추지 않는다. */
export function createEmitter() {
  const subs = new Set();
  return {
    on(fn) { subs.add(fn); return () => subs.delete(fn); },
    emit(ev) { for (const f of [...subs]) { try { f(ev); } catch (e) { if (typeof console !== "undefined") console.error("[tower] 사건을 받는 쪽 오류", e); } } }
  };
}
