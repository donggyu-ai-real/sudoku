/* 100층 게임을 파일 하나로 묶는다: node tower/tools/build-app.mjs → tower/dist/sky-tower.html
   더블클릭으로 열리고 바깥 요청이 없다. 운영 빌드(release.py)와는 상관없다. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { pack } from "./bundle.mjs"; import { loadChapter, check } from "./check-ch1.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), read = p => fs.readFileSync(path.join(root, p), "utf8"), json = p => JSON.parse(read("data/ascent/" + p + ".json"));
export function parseStory(md) { return md.split(/^## /m).slice(1).map(ch => { const [name, ...rest] = ch.split("\n"); return [name.startsWith("후일") ? 100 : parseInt(name) || 0, name, rest.join("\n").replaceAll("**", "").replaceAll("### ", "")]; }); }
/** chapter: 1장 데이터 폴더(기본 data/ch1). story:false 면 장면만 빼고 묶는다(검사용) */
export function buildApp({ chapter, story = true } = {}) {
  const ch = loadChapter(chapter), bad = check(ch); if (bad.length) throw new Error("1장 데이터: " + JSON.stringify(bad.slice(0, 5))); if (!story) ch.scenes = { ...ch.scenes, scenes: [] };
  const { code, ids: [floors, stage, duel, log, tale, scene] } = pack(["app/floors.js", "app/stage.js", "src/duel/index.js", "app/log.js", "app/story.js", "app/scene.js"]);
  const art = Object.fromEntries(Object.entries({ ...json("manifest").items, ...ch.art.items }).map(([k, x]) => [k, fs.readFileSync(path.join(root, "app", x.url)).toString("base64")]));
  const { art: _, ...chapterData } = ch, data = { chapter: chapterData, floors: json("floors"), scenes: json("presentation"), cueRules: json("rules"), images: art, chapters: parseStory(read("data/ascent/story.md")) };
  const js = `${code}\nconst {setup,fid}=__m[${floors}],{createSound,createStageView}=__m[${stage}],{createDuel}=__m[${duel}],{entryOf,cleanLog,addEntry,logText}=__m[${log}],{pickScene,canReplay,cleanStory,makeWorld,resolveRoom,layoutOf,changed,MUSIC}=__m[${tale}],{createSprite,playScene}=__m[${scene}];\nconst {${Object.keys(data).join(",")}}=${JSON.stringify(data).replace(/</g, "\\u003c")};\n${read("app/garden.js")}\n${read("app/ch1.js")}\n${read("app/game.js")}`;
  if (/<\/script/i.test(js)) throw new Error("script 닫는 태그가 들어 있다");
  return read("app/index.html").replace("</style>",()=>read("app/garden.css")+read("app/ch1.css")+"</style>").replace('<script src="./game.js"></script>', () => "<script>\n" + js + "\n</script>");
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { fs.mkdirSync(path.join(root, "dist"), { recursive: true }); const h = buildApp(); fs.writeFileSync(path.join(root, "dist/sky-tower.html"), h); console.log("tower/dist/sky-tower.html", (h.length / 1048576).toFixed(1) + "MB"); }
