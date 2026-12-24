/* 버전별 변환. 저장 모양을 바꿀 때는 VERSION 을 올리고 {옛 버전: 바꾸는 함수} 한 줄을 더한다.
   함수는 옛 자료를 받아 바로 다음 버전 자료를 돌려준다. 옛 함수는 지우지 않는다. */
export function migrator(version, steps = {}) {
  for (let v = Math.min(version, ...Object.keys(steps).map(Number)); v < version; v++) if (!steps[v]) throw new TypeError("변환이 빠졌습니다: " + v);
  return (data, from) => {
    if (!Number.isInteger(from) || from < 1) return { ok: false, code: "version" }; if (from > version) return { ok: false, code: "future" };
    let d = data; try { for (let v = from; v < version; v++) { if (!steps[v]) return { ok: false, code: "no-step" }; d = steps[v](JSON.parse(JSON.stringify(d))); } } catch (e) { return { ok: false, code: "migrate" }; }
    return { ok: true, code: null, data: d, changed: from !== version };
  };
}
