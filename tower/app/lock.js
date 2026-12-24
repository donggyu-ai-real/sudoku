/* 탭 여러 개가 같은 일을 동시에 하지 못하게 한다(Web Locks). 브라우저 저장소는 다른 탭의 쓰기가 수십 ms 늦게 보일 수 있어
   "읽고 → 확인하고 → 쓰기"만으로는 두 탭이 함께 통과한다. 그래서 쓴 뒤에도 hold 동안 자물쇠를 쥐고 있고, 그사이 온 탭은 기다리지 않고 거절당한다. */
import { NS } from "../src/save/index.js";

/** run(free) 를 한 번 부르고 그 결과를 준다. free 가 false 면 다른 탭이 하는 중이니 아무것도 하지 않아야 한다.
    결과가 참이면(무언가 썼으면) hold ms 동안 자물쇠를 더 쥔다. 자물쇠가 없는 브라우저에서는 예전처럼 바로 한다 */
export function exclusive(name, run, { locks = globalThis.navigator && globalThis.navigator.locks, hold = 1000, wait = setTimeout } = {}) {
  return new Promise((ok, fail) => {
    let ran = false; const go = free => { ran = true; try { const r = run(free); ok(r); return r; } catch (e) { fail(e); return null; } };
    if (!locks || !locks.request) { go(true); return; }
    try { Promise.resolve(locks.request(NS + name, { ifAvailable: true }, lock => { const r = go(!!lock); return lock && r ? new Promise(done => wait(done, hold)) : null; })).catch(() => { if (!ran) go(true); }); }
    catch { if (!ran) go(true); }
  });
}
