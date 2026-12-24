/* 장면·전리품·방의 규칙. 화면과 저장소를 모르는 순수 함수다. 형식은 docs/SCENE-INTERFACE.md, COLLECTION-INTERFACE.md.
   장면은 아무것도 지급하지 않는다. 가진 것은 모두 돌파한 층에서 계산하므로 다시 보거나 도중에 꺼져도 달라지지 않는다. */
export const MUSIC = { garden: 1, corridor: 11, library: 21, belfry: 31, archive: 41 };
export const SOUNDS = ["rise", "mew", "start", "key", "zone", "win", "lose", "drill", "on"];
export const TEXT_MAX = 80;
const isObj = x => !!x && typeof x === "object" && !Array.isArray(x), num = (a, b) => x => typeof x === "number" && x >= a && x <= b, int = (a, b) => x => Number.isInteger(x) && x >= a && x <= b, one = (...a) => x => a.includes(x), bool = x => typeof x === "boolean";
const isId = x => typeof x === "string" && /^[A-Za-z0-9][\w.-]{0,63}$/.test(x), txt = n => x => typeof x === "string" && x.trim().length > 0 && [...x].length <= n;

/* ── 언제 나오는가 ── */
const WHEN = { on: one("visit", "win", "loss", "round"), floor: int(1, 100), first: bool, final: bool, by: one("solo", "lumi"), result: one("win", "loss"), score: x => /^\d:\d$/.test(x), cause: one("submit", "slow", "forfeit", "zones"), count: int(1, 999), streak: int(1, 999) };
/** ctx: {on, floor, first, final, by, result, score, cause, count, streak}. count·streak 는 "이상" */
export const matches = (when, ctx) => !!when && Object.entries(when).every(([k, v]) => k === "count" || k === "streak" ? (ctx[k] || 0) >= v : (ctx[k] ?? (k === "first" || k === "final" ? false : null)) === v);
/** 이 상황에 틀 장면 하나. 우선순위 → 조건이 자세한 쪽 → 파일 순서 */
export function pickScene(scenes, ctx, seen = {}) {
  let best = null, rank = null; for (const s of scenes) { if (!matches(s.when, ctx) || (s.once !== false && seen[s.id])) continue; const r = [s.priority || 0, Object.keys(s.when).length]; if (!best || r[0] > rank[0] || (r[0] === rank[0] && r[1] > rank[1])) { best = s; rank = r; } } return best;
}
/** 여행 수첩에서 다시 볼 수 있는가. 본 장면, 그리고 이미 돌파한 층의 방문·승리 장면 */
export function canReplay(s, { cleared, seen }) { if (s.journal === false) return false; if (seen[s.id]) return true; const w = s.when; return !!w && ["visit", "win"].includes(w.on) && !!w.floor && cleared.has(w.floor); }
/** 저장된 이야기 기록을 믿을 수 있는 모양으로 */
export function cleanStory(x) {
  const o = isObj(x) ? x : {}, m = (v, ok) => Object.fromEntries(Object.entries(isObj(v) ? v : {}).filter(([, n]) => ok(n)));
  return { seen: m(o.seen, n => Number.isFinite(n)), visits: m(o.visits, n => Number.isInteger(n) && n > 0), queue: Array.isArray(o.queue) ? o.queue.filter(isId).slice(0, 5) : [], room: Array.isArray(o.room) ? o.room.filter(n => Number.isInteger(n)) : [] };
}

/* ── 가진 것 ── */
/** cleared: 돌파한 층 번호 Set, solo: 혼자 돌파한 층 Set */
export const makeWorld = ({ cleared, solo = new Set(), seen = {}, loot = [] }) => ({ cleared, solo, seen, loot: new Set(loot.filter(l => cleared.has(l.floor)).map(l => l.id)) });
export function met(c, w) {
  if (!c) return true; if (c.all) return c.all.every(x => met(x, w)); if (c.any) return c.any.some(x => met(x, w)); if (c.not) return !met(c.not, w);
  if (c.cleared) return w.cleared.has(c.cleared); if (c.solo) return w.solo.has(c.solo); if (c.loot) return w.loot.has(c.loot); if (c.count) return w.loot.size >= c.count; if (c.seen) return !!w.seen[c.seen]; return false;
}
/** 방의 지금 모습. 물건마다 조건이 맞는 마지막 상태를 쓴다 → 뒤에서 앞 순서의 목록. 이전 모습은 w 에서 층을 빼고 부르면 된다 */
export function resolveRoom(room, w, layout) {
  return room.objects.map((o, n) => { const k = o.states.findLastIndex(s => met(s.when, w)); if (k < 0) return null; const s = o.states[k], at = o.backdrop ? null : (s.at && s.at[layout]) || o.at[layout]; return { id: o.id, label: o.label, z: o.z || 0, n, state: k, backdrop: !!o.backdrop, art: s.art || null, actor: s.actor || null, pose: s.pose || "idle", dir: s.dir || "right", ...at, open: o.open || null }; }).filter(Boolean).sort((a, b) => a.z - b.z || a.n - b.n);
}
export const layoutOf = (w, h) => h / w >= 1.95 ? "tall" : "short";
/** 두 모습에서 달라진 물건 id */
export const changed = (before, after) => { const old = new Map(before.map(o => [o.id, o.state])); return after.filter(o => !o.backdrop && old.get(o.id) !== o.state).map(o => o.id); };

/* ── 데이터 검사 ── */
const COND = { cleared: int(1, 100), solo: int(1, 100), count: int(1, 100), loot: isId, seen: isId };
const DIR = one("left", "right"), MS = num(0, 5000), X = num(-60, 260), GAIT = one("walk", "run"), EDGE = one("left", "right", "fade", "none");
const CMD = {
  show: { who: 1, x: X, from: EDGE, gait: GAIT, ms: MS, pose: isId, dir: DIR }, hide: { who: 1, to: EDGE, gait: GAIT, ms: MS }, move: { who: 1, "x!": X, gait: GAIT, ms: MS }, jump: { who: 1, height: num(1, 60), x: X, times: int(1, 5), ms: MS }, pose: { who: 1, "pose!": isId, dir: DIR }, act: { who: 1, "pose!": isId, times: int(1, 10), ms: MS },
  bubble: { who: 1, "text!": txt(24), style: one("say", "shout", "think"), ms: num(300, 5000) }, stand: { who: isId, side: DIR, face: isId, off: one("left", "right", "all") },
  say: { "who!": isId, "text!": txt(TEXT_MAX), face: isId, side: DIR, pose: isId, name: txt(12) }, think: { "who!": isId, "text!": txt(TEXT_MAX), face: isId, side: DIR }, tell: { "text!": txt(TEXT_MAX) },
  prop: { "id!": isId, x: X, y: num(-60, 160), rot: num(-360, 360), sy: num(0, 3), alpha: num(0, 1), ms: MS }, picture: { art: 1, alt: txt(80), x: num(0, 100), y: num(0, 100), w: num(5, 140), back: bool, off: bool, ms: MS },
  camera: { x: num(0, 200), zoom: num(1, 3), y: num(0, 100), ms: MS }, bg: { "id!": isId, via: one("cut", "black", "white"), ms: MS }, music: { "id!": x => x === null || x in MUSIC }, sound: { "id!": x => SOUNDS.includes(x) }, fade: { "to!": one("black", "white", "clear"), ms: MS }, wait: { "ms!": MS }, all: { steps: 1 }, seq: { steps: 1 }
};
/** d: {actors, scenes, collection, room}, art(이름) → 있는가, names: {층: 상대 이름} → [{path, code}] */
export function checkChapter(d, { art, names = {} }) {
  const errors = [], err = (path, code) => errors.push({ path, code });
  const keys = (o, spec, path) => { for (const k in o) if (!(k in spec) && !(k + "!" in spec)) err(path + "." + k, "unknown"); for (const [k0, f] of Object.entries(spec)) { const k = k0.replace("!", ""); if (o[k] === undefined) { if (k0.endsWith("!")) err(path + "." + k, "missing"); } else if (typeof f === "function" && !f(o[k])) err(path + "." + k, typeof o[k] === "string" && k === "text" ? "text-length" : "value"); } };
  const pic = (x, path) => { if (typeof x !== "string" || !art(x)) err(path, "no-art"); };
  for (const k of ["actors", "scenes", "collection", "room"]) if (!isObj(d[k]) || d[k].schema !== 1) { err(k, "schema"); return errors; }
  const actors = d.actors.actors || {}, poseOf = (a, p) => actors[a] && actors[a].poses && (actors[a].poses[p] || ["walk", "run", "jump"].includes(p));
  for (const [id, a] of Object.entries(actors)) {
    const P = "actors." + id; if (!isId(id)) err(P, "id"); keys(a, { "name!": txt(12), sheet: 1, cols: int(1, 12), rows: int(1, 12), size: num(4, 100), foot: 1, head: num(0, 191), poses: 1, faces: 1, stand: isObj, faces_left: bool }, P);
    if (a.sheet !== undefined) { pic(a.sheet, P + ".sheet"); if (!a.cols || !a.rows) err(P + ".cols", "missing"); const n = a.cols * a.rows, pair = f => Array.isArray(f) && f.length === 2 && num(0, 192)(f[0]) && num(.2, 3)(f[1]); if (!(pair(a.foot) || (Array.isArray(a.foot) && a.foot.length === n && a.foot.every(pair)))) err(P + ".foot", "value");
      if (!isObj(a.poses) || !a.poses.idle) err(P + ".poses.idle", "missing"); for (const [k, q] of Object.entries(a.poses || {})) if (!isId(k) || !Array.isArray(q.frames) || !q.frames.length || !q.frames.every(int(0, n - 1)) || (q.left !== undefined && (!Array.isArray(q.left) || q.left.length !== q.frames.length || !q.left.every(int(0, n - 1)))) || (q.fps !== undefined && !num(.2, 30)(q.fps)) || (q.loop !== undefined && !bool(q.loop))) err(`${P}.poses.${k}`, "value"); }
    for (const [k, v] of Object.entries(a.faces || {})) pic(v, `${P}.faces.${k}`);
    if (isObj(a.stand)) { keys(a.stand, { "faces!": isObj, size: num(.4, 1.4), x: num(-40, 40), y: num(-20, 60), faces_left: bool }, P + ".stand"); const f = a.stand.faces || {}; if (!f.default) err(P + ".stand.faces.default", "missing"); for (const [k, v] of Object.entries(f)) pic(v, `${P}.stand.faces.${k}`); }
  }
  const S = d.scenes, bgs = S.backgrounds || {}, sceneIds = new Set((S.scenes || []).map(s => s.id)); if (!isObj(S.chapter) || !Array.isArray(S.chapter.floors) || !S.chapter.floors.every(int(1, 100))) err("scenes.chapter", "value");
  for (const [id, b] of Object.entries(bgs)) { const P = "scenes.backgrounds." + id; keys(b, { "art!": 1, front: 1, "ground!": num(.3, .95), focus: num(0, 1), span: num(1, 2) }, P); pic(b.art, P + ".art"); if (b.front) pic(b.front, P + ".front"); }
  (S.scenes || []).forEach((s, n) => {
    const P = `scenes[${n}]`; keys(s, { "id!": isId, "title!": txt(24), when: isObj, once: bool, journal: bool, talk: one("small"), priority: int(-99, 99), "start!": isObj, "steps!": x => Array.isArray(x) && x.length > 0 }, P); if (S.scenes.findIndex(q => q.id === s.id) !== n) err(P + ".id", "duplicate"); if (s.when) { keys(s.when, WHEN, P + ".when"); if (!s.when.on) err(P + ".when.on", "missing"); }
    const st = s.start || {}, cast = st.cast || {}; keys(st, { "bg!": x => x in bgs, music: x => x === null || x in MUSIC, camera: isObj, cast: isObj, props: isObj }, P + ".start"); const props = st.props || {}; for (const [k, o] of Object.entries(props)) { const Q = `${P}.start.props.${k}`; keys(o, { "art!": 1, "x!": X, y: num(-60, 160), "w!": num(1, 200), "h!": num(1, 200), pivot: x => Array.isArray(x) && x.length === 2 && x.every(num(0, 1)), rot: num(-360, 360), sy: num(0, 3), alpha: num(0, 1), z: int(-99, 99) }, Q); pic(o.art, Q + ".art"); } if (st.camera) keys(st.camera, { x: num(0, 200), zoom: num(1, 3), y: num(0, 100) }, P + ".start.camera");
    for (const [w, c] of Object.entries(cast)) { const Q = `${P}.start.cast.${w}`; keys(c, { actor: isId, "x!": X, y: num(-20, 100), dir: DIR, pose: isId, size: num(4, 100), z: int(-99, 99), hidden: bool }, Q); const a = c.actor || w; if (!actors[a]) err(Q, "no-actor"); else if (!actors[a].sheet) err(Q, "no-sheet"); else if (c.pose && !poseOf(a, c.pose)) err(Q + ".pose", "no-pose"); }
    let words = 0; const walk = (list, at, inAll) => { let texts = 0; if (!Array.isArray(list) || !list.length) { err(at, "empty"); return 0; } list.forEach((c, k) => {
      const Q = `${at}[${k}]`, spec = c && CMD[c.do]; if (!spec) return err(Q + ".do", "unknown"); const { do: _, ...rest } = c; keys(rest, spec, Q);
      const a = cast[c.who] ? cast[c.who].actor || c.who : c.who; if (["show", "hide", "move", "jump", "pose", "act", "bubble"].includes(c.do) && !cast[c.who]) err(Q + ".who", "not-in-cast"); if (["say", "think"].includes(c.do)) { if (!actors[a]) err(Q + ".who", "no-actor"); else if (c.face && !((actors[a].stand && s.talk !== "small" ? actors[a].stand.faces : actors[a].faces) || {})[c.face]) err(Q + ".face", "no-face"); if (c.pose && !cast[c.who]) err(Q + ".pose", "not-in-cast"); }
      if (c.pose && actors[a] && actors[a].sheet && !poseOf(a, c.pose)) err(Q + ".pose", "no-pose"); if (c.do === "stand") { if (!!c.who === !!c.off) err(Q, "stand"); else if (c.who && !actors[a]) err(Q + ".who", "no-actor"); else if (c.who && (!actors[a].stand || s.talk === "small")) err(Q + ".who", "no-stand"); else if (c.who && c.face && !(actors[a].stand.faces || {})[c.face]) err(Q + ".face", "no-face"); } if (c.do === "prop" && !(c.id in props)) err(Q + ".id", "no-prop"); if (c.do === "picture") { if (!!c.art === !!c.off) err(Q, "picture"); else if (c.art) { pic(c.art, Q + ".art"); if (!c.alt) err(Q + ".alt", "missing"); } } if (c.do === "bg" && !(c.id in bgs)) err(Q + ".id", "no-bg");
      if (["say", "think", "tell"].includes(c.do)) { texts++; words++; } if (c.steps) { const m = walk(c.steps, Q + ".steps"); texts += m; if (c.do === "all" && m > 1) err(Q, "two-texts"); } }); return texts; }; if (Array.isArray(s.steps)) walk(s.steps, P + ".steps");
  });
  const C = d.collection, loot = C.loot || [], foes = C.foes || [], L = new Map(loot.map(x => [x.id, x])), F = new Map(foes.map(x => [x.id, x])), sc = (x, P) => { if (x !== undefined && !sceneIds.has(x)) err(P + ".scene", "no-scene"); };
  loot.forEach((x, n) => { const P = `loot[${n}]`; keys(x, { "id!": isId, "floor!": int(1, 100), "kind!": one("normal", "boss"), "icon!": 1, "name!": txt(12), "desc!": txt(120), "how!": txt(40), "foe!": isId, scene: 1 }, P); pic(x.icon, P + ".icon"); sc(x.scene, P); if (loot.findIndex(q => q.id === x.id) !== n || loot.findIndex(q => q.floor === x.floor) !== n) err(P, "duplicate"); if ((x.kind === "boss") !== (x.floor % 10 === 0)) err(P + ".kind", "boss-floor"); const f = F.get(x.foe); if (!f || f.loot !== x.id || f.floor !== x.floor) err(P + ".foe", "link"); });
  foes.forEach((x, n) => { const P = `foes[${n}]`; keys(x, { "id!": isId, "floor!": int(1, 100), "name!": txt(12), "desc!": txt(120), "art!": 1, "loot!": isId, scene: 1 }, P); pic(x.art, P + ".art"); sc(x.scene, P); if (foes.findIndex(q => q.id === x.id) !== n || foes.findIndex(q => q.floor === x.floor) !== n) err(P, "duplicate"); if (!L.has(x.loot)) err(P + ".loot", "link"); if (names[x.floor] && names[x.floor] !== x.name) err(P + ".name", "name-differs"); });
  const cond = (c, P) => { if (!isObj(c) || Object.keys(c).length !== 1) return err(P, "condition"); const [k, v] = Object.entries(c)[0]; if (k === "all" || k === "any") return Array.isArray(v) && v.length ? v.forEach((q, i) => cond(q, `${P}.${k}[${i}]`)) : err(P, "condition"); if (k === "not") return cond(v, P + ".not"); if (!COND[k] || !COND[k](v)) return err(P, "condition"); if (k === "loot" && !L.has(v)) err(P, "no-loot"); if (k === "seen" && !sceneIds.has(v)) err(P, "no-scene"); };
  const place = (at, P, both) => { if (!isObj(at)) return err(P, "missing"); for (const k in at) { if (!["tall", "short"].includes(k)) { err(`${P}.${k}`, "unknown"); continue; } keys(at[k], { "x!": num(0, 1000), "y!": num(0, 2400), "w!": num(20, 1000) }, `${P}.${k}`); if (at[k].y > (k === "tall" ? 1850 : 1500)) err(`${P}.${k}.y`, "too-high"); } if (both) for (const k of ["tall", "short"]) if (!at[k]) err(`${P}.${k}`, "missing"); };
  (d.room.objects || []).forEach((o, n) => { const P = `room[${n}]`; keys(o, { "id!": isId, "label!": txt(20), z: int(0, 99), backdrop: bool, at: 1, "states!": x => Array.isArray(x) && x.length > 0, open: isObj }, P); if (d.room.objects.findIndex(q => q.id === o.id) !== n) err(P + ".id", "duplicate"); if (!o.backdrop) place(o.at, P + ".at", true);
    (o.states || []).forEach((s, k) => { const Q = `${P}.states[${k}]`; keys(s, { when: 1, art: 1, actor: 1, pose: isId, dir: DIR, at: 1 }, Q); if (s.when) cond(s.when, Q + ".when"); if (s.at) place(s.at, Q + ".at"); if (!!s.art === !!s.actor) err(Q, "art-or-actor"); if (s.art) pic(s.art, Q + ".art"); if (s.actor && !(actors[s.actor] && actors[s.actor].sheet)) err(Q + ".actor", "no-actor"); else if (s.actor && s.pose && !poseOf(s.actor, s.pose)) err(Q + ".pose", "no-pose"); });
    if (o.open) { const e = Object.entries(o.open), [k, v] = e[0] || []; if (e.length !== 1 || !["loot", "foe", "scene", "journal"].includes(k)) err(P + ".open", "value"); else if ((k === "loot" && !L.has(v)) || (k === "foe" && !F.has(v)) || (k === "scene" && !sceneIds.has(v))) err(P + ".open", "link"); } });
  return errors;
}
