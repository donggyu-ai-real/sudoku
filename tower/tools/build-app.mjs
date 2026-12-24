/* 100층 게임을 묶는다.
   node tower/tools/build-app.mjs      → tower/dist/sky-tower.html 파일 하나. 더블클릭으로 열리고 바깥 요청이 없다
   node tower/tools/build-app.mjs web  → tower/dist/web/ index.html + app.해시.js + art/. 그림을 처음 쓸 때만 받는다(서버에 올릴 때)
   --chapter=폴더 를 붙이면 그 1장 데이터로 새 판을 묶고(공개하지 않은 원고 확인용), --out=파일 로 이름을 정한다.
   --content=new 를 붙이면 새 콘텐츠 판으로 묶는다(sky-tower-new.html). 기본은 data/content.json 의 use.
   운영 빌드(release.py)와는 상관없다. */
import fs from "node:fs"; import { createHash } from "node:crypto"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { pack } from "./bundle.mjs"; import { loadChapter, check, artFile } from "./check-ch1.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), read = p => fs.readFileSync(path.join(root, p), "utf8"), json = p => JSON.parse(read("data/ascent/" + p + ".json"));
export function parseStory(md) { return md.split(/^## /m).slice(1).map(ch => { const [name, ...rest] = ch.split("\n"); return [name.startsWith("후일") ? 100 : parseInt(name) || 0, name, rest.join("\n").replaceAll("**", "").replaceAll("### ", "")]; }); }
/** 콘텐츠 판 하나를 고른다(data/content.json, docs/CONTENT.md). 옛 수첩과 새 장면이 한 판에 함께 들어가면 묶지 않는다 */
export function edition(name, all = JSON.parse(read("data/content.json"))) {
  const id = name || all.use, e = all.editions[id]; if (all.schema !== 1 || !e) throw new Error("콘텐츠 판이 없다: " + id); const old = all.editions.old;
  if (e !== old && e.journal && e.journal === old.journal) throw new Error(id + ": 옛 수첩을 새 판에 넣을 수 없다"); if (e === old && e.scenes) throw new Error("옛 판에는 새 장면을 넣을 수 없다");
  if (e !== old && (!/^[a-z0-9]{1,12}$/.test(e.record || "") || Object.values(all.editions).filter(x => x.record === e.record).length > 1)) throw new Error(id + ": record 는 판마다 다른 짧은 이름"); if (e === old && e.record) throw new Error("옛 판의 열람 기록 자리는 바꾸지 않는다");
  for (const k of ["cap", "title", "text"]) if (!e.ending || !e.ending[k]) throw new Error(`${id}: ending.${k} 가 없다`); return { id, ...e };
}
const hash = b => createHash("sha256").update(b).digest("hex").slice(0, 10);
/** content: 콘텐츠 판(기본 content.json 의 use, 다른 장 데이터를 주면 new). chapter: 1장 데이터 폴더(기본 data/ch1). story:false 면 장면만 빼고 묶는다(검사용).
    web: 그림과 코드를 따로 낸다 → {html, files: {경로: 내용}}. frame: 검수 도구용. 데이터를 window.__game 에서 받는다 → {html, js, data} */
export function buildApp({ chapter, content = chapter ? "new" : undefined, story = true, web = false, frame = false } = {}) {
  const ch = loadChapter(chapter), bad = check(ch); if (bad.length) throw new Error("1장 데이터: " + JSON.stringify(bad.slice(0, 5))); const ed = edition(content); if (!story || !ed.scenes) ch.scenes = { ...ch.scenes, scenes: [] };
  const { code, ids: [floors, stage, duel, log, tale, scene] } = pack(["app/floors.js", "app/stage.js", "src/duel/index.js", "app/log.js", "app/story.js", "app/scene.js"]);
  const files = {}, art = Object.fromEntries(Object.entries({ ...json("manifest").items, ...ch.art.items }).map(([k, x]) => { const b = fs.readFileSync(artFile(ch.dir, x.url)); if (!web) return [k, b.toString("base64")]; const to = `art/${path.basename(x.url, ".webp")}.${hash(b)}.webp`; files[to] = b; return [k, to]; }));
  const { art: _, dir: __, ...chapterData } = ch; if (ed.id !== "old" && ch.art.backdrops) chapterData.backdrops = Object.fromEntries(Object.entries(ch.art.backdrops).map(([f, b]) => [f, { ...b, w: ch.art.items[b.art].w, h: ch.art.items[b.art].h }]));
  if (ed.id !== "old" && ch.art.icons) chapterData.icons = ch.art.icons;
  const data = { chapter: chapterData, floors: json("floors"), scenes: json("presentation"), cueRules: json("rules"), images: art, chapters: ed.journal ? parseStory(read(ed.journal)) : [], content: { id: ed.id, record: ed.record || null, ending: ed.ending } };
  const js = `${code}\nconst {setup,fid}=__m[${floors}],{createSound,createStageView}=__m[${stage}],{createDuel}=__m[${duel}],{entryOf,cleanLog,addEntry,logText}=__m[${log}],{pickScene,canReplay,cleanStory,makeWorld,resolveRoom,layoutOf,changed,MUSIC}=__m[${tale}],{createSprite,playScene}=__m[${scene}];\nconst {${Object.keys(data).join(",")}}=${frame ? "window.__game" : JSON.stringify(data).replace(/</g, "\\u003c")};\n${read("app/garden.js")}\n${read("app/ch1.js")}\n${read("app/input.js")}\n${read("app/game.js")}`;
  if (/<\/script/i.test(js)) throw new Error("script 닫는 태그가 들어 있다");
  const page = s => read("app/index.html").replace("</style>", () => read("app/garden.css") + read("app/ch1.css") + "</style>").replace('<script src="./game.js"></script>', () => s);
  if (frame) return { html: page("<!--game-->"), js, data };
  if (!web) return page("<script>\n" + js + "\n</script>"); const name = `app.${hash(js)}.js`; files[name] = js; return { html: page(`<script src="./${name}"></script>`), files };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const opt = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), chapter = opt("chapter") && path.resolve(opt("chapter")), dist = path.join(root, "dist"), content = process.argv.find(a => a.startsWith("--content="))?.slice(10), tail = content ? "-" + content : "", mb = n => (n / 1048576).toFixed(1) + "MB"; fs.mkdirSync(dist, { recursive: true });
  if (process.argv[2] === "web") { const out = path.join(dist, "web" + tail), { html, files } = buildApp({ web: true, content }); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, "art"), { recursive: true }); fs.writeFileSync(path.join(out, "index.html"), html); let n = 0; for (const [k, b] of Object.entries(files)) { fs.writeFileSync(path.join(out, k), b); n += b.length; } console.log(`tower/dist/web${tail}/`, Object.keys(files).length + 1 + "개", mb(n + html.length)); }
  else { const h = buildApp({ chapter, ...(content ? { content } : {}) }), to = opt("out") ? path.resolve(opt("out")) : path.join(dist, `sky-tower${tail || (chapter ? "-new" : "")}.html`); fs.writeFileSync(to, h); console.log(path.relative(path.dirname(root), to), mb(h.length)); }
}
