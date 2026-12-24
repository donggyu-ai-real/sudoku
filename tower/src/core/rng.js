/* 시드가 있는 난수와 해시. 같은 시드면 언제 어디서나 같은 결과가 나온다.
   Math.random 은 이 엔진 어디에서도 쓰지 않는다. */

/** 정수 여러 개 → 32비트 해시 (기존 RIVAL.h32 와 같은 식) */
export function hash32(...xs) {
  let h = 2166136261 >>> 0;
  for (const x of xs) { h ^= (x | 0); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0; h ^= h >>> 16;
  return h >>> 0;
}

/** 숫자·문자열을 섞어 시드 하나를 만든다 */
export function seedOf(...parts) {
  let h = 2166136261 >>> 0;
  for (const p of parts) {
    const s = String(p) + "\u0001";
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  }
  return hash32(h);
}

/** 0 이상 1 미만을 돌려주는 함수를 만든다 (mulberry32) */
export function createRng(seed) {
  let a = (typeof seed === "number" ? seed : seedOf(seed)) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 배열을 제자리에서 섞는다 */
export function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
