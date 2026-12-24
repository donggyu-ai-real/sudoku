/* 시간. 엔진은 시각을 직접 읽지 않고 넘겨받은 now()(밀리초)만 쓴다.
   실제 화면은 performance.now, 검사와 개발 화면은 손으로 돌리는 시계를 넣는다. */

/** 손으로 돌리는 시계 */
export function manualClock(start = 0) {
  let t = start;
  return { now: () => t, advance(ms) { t += ms; return t; }, set(ms) { t = ms; } };
}

/** 멈춤을 뺀 경과 시간. 정수 밀리초로 센다 */
export function createStopwatch(now, elapsedMs = 0) {
  let acc = elapsedMs, t0 = null;
  return {
    get running() { return t0 !== null; },
    start() { if (t0 === null) t0 = now(); },
    stop() { if (t0 !== null) { acc += Math.max(0, now() - t0); t0 = null; } },
    ms() { return Math.round(acc + (t0 === null ? 0 : Math.max(0, now() - t0))); }
  };
}
