// 엔진을 node에서 쓰기 위한 공용 로더 (개발·검사용)
import fs from 'fs'; import vm from 'vm'; import path from 'path';
export const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
export function load(files){
  const ctx={console,Math,JSON,Date}; vm.createContext(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(root,'src',f),'utf8').replace(/^if \(typeof module.*$/m,'')+'\n;globalThis.__x=1',ctx);
  return ctx;
}
export const ENGINE=['engine/core.js','engine/rules.js','duel/rival.js','duel/verdict.js','duel/cond.js','world/data.js','duel/bout.js','world/visitors.js'];
