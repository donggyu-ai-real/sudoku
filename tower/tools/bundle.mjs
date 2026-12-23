/* 검증 도구를 파일 하나로 묶는다: node tower/tools/bundle.mjs → tower/dist/tower-dev.html
   외부 도구 없이 이 저장소의 모듈 모양만 다룬다. 운영 빌드가 아니다. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), out = [], ids = new Map();
function add(file, stack = []) {
  if (ids.has(file)) return ids.get(file); if (stack.includes(file)) throw new Error("순환 참조: " + [...stack, file].map(f => path.relative(root, f)).join(" → "));
  let s = fs.readFileSync(file, "utf8"); if (file.endsWith(".json")) { const id = ids.size; ids.set(file, id); out.push(`__m[${id}]={default:${JSON.stringify(JSON.parse(s)).replace(/</g, "\\u003c")}};`); return id; }
  const dep = p => add(path.resolve(path.dirname(file), p), [...stack, file]), ex = [], tail = [], names = t => t.split(",").map(x => x.trim()).filter(Boolean).map(x => x.split(/\s+as\s+/));
  s = s.replace(/^import\s+(.+?)\s+from\s+"([^"]+)"(\s+with\s+\{[^}]*\})?;?/gm, (m, w, p) => { const id = dep(p); if (w.startsWith("{")) return `const {${names(w.slice(1, -1)).map(([a, b]) => b ? a + ":" + b : a).join(",")}}=__m[${id}];`; const ns = w.match(/^\*\s+as\s+(\w+)$/); return ns ? `const ${ns[1]}=__m[${id}];` : `const ${w}=__m[${id}].default;`; });
  s = s.replace(/^export\s+\*\s+from\s+"([^"]+)";?/gm, (m, p) => `Object.assign(__e,__m[${dep(p)}]);`).replace(/^export\s+\{([^}]+)\}\s+from\s+"([^"]+)";?/gm, (m, w, p) => { const id = dep(p); return names(w).map(([a, b]) => `__e.${b || a}=__m[${id}].${a};`).join(""); });
  s = s.replace(/^export\s+\{([^}]+)\};?/gm, (m, w) => { names(w).forEach(([a, b]) => tail.push(`__e.${b || a}=${a};`)); return ""; });
  s = s.replace(/^export\s+((?:async\s+)?function\*?|const|let|class)\s+(\w+)/gm, (m, k, n) => { ex.push(n); return k + " " + n; });
  // 한 줄에 여러 개를 내보내는 const 는 다루지 않는다: 남아 있으면 멈춘다
  const left = s.match(/^.*(?:^|[;}]\s*)(import|export)\s.*/m) || s.match(/^(?:const|let) .*,\s*\w+ = .*\/\*export\*\//m); if (left) throw new Error(path.relative(root, file) + ": 다루지 못한 문장 " + left[0].slice(0, 80));
  const id = ids.size; ids.set(file, id); out.push(`/* ${path.relative(root, file)} */\n__m[${id}]=(()=>{const __e={};\n${s}\n${ex.map(n => `__e.${n}=${n};`).join("")}${tail.join("")}return __e;})();`); return id;
}
/** 모듈 여럿을 코드 하나로. entries 는 tower/ 기준 경로 → {code, ids}: 뒤에 붙는 코드에서 __m[ids[k]] 로 쓴다 */
export function pack(entries) { ids.clear(); out.length = 0; const at = entries.map(f => add(path.join(root, f))); return { code: `"use strict";const __m=[];\n` + out.join("\n"), ids: at }; }
export function bundle() { const js = pack(["dev/harness.js"]).code; if (/<\/script/i.test(js)) throw new Error("script 닫는 태그가 들어 있다"); return fs.readFileSync(path.join(root, "dev/harness.html"), "utf8").replace('<script type="module" src="./harness.js"></script>', () => "<script>\n" + js + "\n</script>"); }
if (process.argv[1] === fileURLToPath(import.meta.url)) { fs.mkdirSync(path.join(root, "dist"), { recursive: true }); const h = bundle(); fs.writeFileSync(path.join(root, "dist/tower-dev.html"), h); console.log("tower/dist/tower-dev.html", (h.length / 1024).toFixed(0) + "KB"); }
