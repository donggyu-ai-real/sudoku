/* 100층 게임을 묶는다.
   node tower/tools/build-app.mjs      → tower/dist/sky-tower.html 파일 하나. 더블클릭으로 열리고 바깥 요청이 없다
   node tower/tools/build-app.mjs web  → tower/dist/web/ index.html + app.해시.js + art/. 그림을 처음 쓸 때만 받는다(서버에 올릴 때)
   운영 빌드(release.py)와는 상관없다. */
import fs from "node:fs"; import { createHash } from "node:crypto"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { pack } from "./bundle.mjs"; import { loadChapter, check } from "./check-ch1.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), read = p => fs.readFileSync(path.join(root, p), "utf8"), json = p => JSON.parse(read("data/ascent/" + p + ".json"));
export function parseStory(md) { return md.split(/^## /m).slice(1).map(ch => { const [name, ...rest] = ch.split("\n"); return [name.startsWith("후일") ? 100 : parseInt(name) || 0, name, rest.join("\n").replaceAll("**", "").replaceAll("### ", "")]; }); }
const hash = b => createHash("sha256").update(b).digest("hex").slice(0, 10);
/** chapter: 1장 데이터 폴더(기본 data/ch1). story:false 면 장면만 빼고 묶는다(검사용).
    web: 그림과 코드를 따로 낸다 → {html, files: {경로: 내용}} */
export function buildApp({ chapter, story = true, web = false } = {}) {
  const ch = loadChapter(chapter), bad = check(ch); if (bad.length) throw new Error("1장 데이터: " + JSON.stringify(bad.slice(0, 5))); if (!story) ch.scenes = { ...ch.scenes, scenes: [] };
  const { code, ids: [floors, stage, duel, log, tale, scene] } = pack(["app/floors.js", "app/stage.js", "src/duel/index.js", "app/log.js", "app/story.js", "app/scene.js"]);
  const files = {}, art = Object.fromEntries(Object.entries({ ...json("manifest").items, ...ch.art.items }).map(([k, x]) => { const b = fs.readFileSync(path.join(root, "app", x.url)); if (!web) return [k, b.toString("base64")]; const to = `art/${path.basename(x.url, ".webp")}.${hash(b)}.webp`; files[to] = b; return [k, to]; }));
  const { art: _, ...chapterData } = ch, data = { chapter: chapterData, floors: json("floors"), scenes: json("presentation"), cueRules: json("rules"), images: art, chapters: parseStory(read("data/ascent/story.md")) };
  const js = `${code}\nconst {setup,fid}=__m[${floors}],{createSound,createStageView}=__m[${stage}],{createDuel}=__m[${duel}],{entryOf,cleanLog,addEntry,logText}=__m[${log}],{pickScene,canReplay,cleanStory,makeWorld,resolveRoom,layoutOf,changed,MUSIC}=__m[${tale}],{createSprite,playScene}=__m[${scene}];\nconst {${Object.keys(data).join(",")}}=${JSON.stringify(data).replace(/</g, "\\u003c")};\n${read("app/garden.js")}\n${read("app/ch1.js")}\n${read("app/input.js")}\n${read("app/game.js")}`;
  if (/<\/script/i.test(js)) throw new Error("script 닫는 태그가 들어 있다");
  const page = s => read("app/index.html").replace("</style>", () => read("app/garden.css") + read("app/ch1.css") + "</style>").replace('<script src="./game.js"></script>', () => s);
  if (!web) return page("<script>\n" + js + "\n</script>"); const name = `app.${hash(js)}.js`; files[name] = js; return { html: page(`<script src="./${name}"></script>`), files };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = path.join(root, "dist"), mb = n => (n / 1048576).toFixed(1) + "MB"; fs.mkdirSync(dist, { recursive: true });
  if (process.argv[2] === "web") { const out = path.join(dist, "web"), { html, files } = buildApp({ web: true }); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, "art"), { recursive: true }); fs.writeFileSync(path.join(out, "index.html"), html); let n = 0; for (const [k, b] of Object.entries(files)) { fs.writeFileSync(path.join(out, k), b); n += b.length; } console.log("tower/dist/web/", Object.keys(files).length + 1 + "개", mb(n + html.length)); }
  else { const h = buildApp(); fs.writeFileSync(path.join(dist, "sky-tower.html"), h); console.log("tower/dist/sky-tower.html", mb(h.length)); }
}
