// 기존 엔진(src/)을 그대로 불러 새 엔진과 대조하기 위한 도우미. 기존 파일은 읽기만 한다.
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import { fileURLToPath } from "node:url";
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export function legacy(random) {
  const M = {}; for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; if (random) M.random = random;
  const ctx = { console, Math: M, JSON, Date }; vm.createContext(ctx);
  for (const f of ["engine/core.js", "engine/rules.js", "duel/rival.js", "duel/verdict.js", "duel/cond.js", "duel/match.js", "duel/review.js", "duel/ghost.js", "legacy/v41data.js", "world/data.js", "duel/bout.js", "world/visitors.js", "free/coach.js"])
    vm.runInContext(fs.readFileSync(path.join(root, "src", f), "utf8").replace(/^if \(typeof module.*$/m, ""), ctx, { filename: f });
  return ctx;
}
export const FIX = JSON.parse(fs.readFileSync(path.join(root, "tests/fixtures/puzzles-l2.json"), "utf8")).map(x => ({ puz: [...x.puz].map(Number), sol: [...x.sol].map(Number) }));
export const plain = x => JSON.parse(JSON.stringify(x));
