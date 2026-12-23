// 생성 속도 비교: node tower/tools/bench.mjs [단계별 판 수]. 같은 난수열을 넣어 두 엔진이 똑같은 일을 하게 한다.
import { legacy } from "../tests/legacy.mjs"; import { generate } from "../src/sudoku/index.js"; import { createRng } from "../src/core/rng.js";
const N = +process.argv[2] || 60, st = a => { a.sort((x, y) => x - y); return `중앙 ${a[a.length >> 1].toFixed(1)} · 95% ${a[Math.floor(a.length * .95)].toFixed(1)} · 최대 ${a.at(-1).toFixed(1)}`; };
let cur = createRng(1); const X = legacy(() => cur());   // 한 번 불러 계속 쓴다(매번 새로 부르면 기존 쪽이 불리하다)
for (const l of [1, 2, 3, 4]) { cur = createRng(9); X.RULES.genLevel(l); generate(l, 9); const o = [], n = []; for (let s = 1; s <= N; s++) { cur = createRng(s); let t = performance.now(); X.RULES.genLevel(l); o.push(performance.now() - t); t = performance.now(); generate(l, s); n.push(performance.now() - t); }
  console.log(`단계 ${l} | 기존 ${st(o)} | 새 엔진 ${st(n)} (ms)`); }
