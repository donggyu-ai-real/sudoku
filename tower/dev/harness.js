/* 엔진 검증 도구. 디자인이 없는 개발 화면이다. 운영 빌드에 들어가지 않는다.
   여기 있는 화면 코드는 재사용 대상이 아니다. 실제 UI 는 tower/docs/INTERFACE.md 를 보고 새로 만든다. */
import TOWER from "../data/dev/tower.dev.json" with { type: "json" };
import PRESENT from "../data/dev/present.dev.json" with { type: "json" };
import { manualClock } from "../src/core/clock.js";
import * as S from "../src/sudoku/index.js";
import * as D from "../src/duel/index.js";
import * as T from "../src/tower/index.js";
import * as V from "../src/save/index.js";
import * as R from "../src/present/index.js";

const $ = id => document.getElementById(id), clock = manualClock(), J = x => JSON.stringify(x), say = m => { $("msg").textContent = m; };
const loaded = T.loadTower(TOWER); if (!loaded.ok) { say("층 데이터 오류: " + J(loaded.errors)); throw new Error("data"); } const data = loaded.tower;
/* 저장 실패를 흉내 낼 수 있게 한 겹 감싼다. 키는 twr1. 만 쓴다 */
const real = V.browserStore(), store = { ...real, set: (k, v) => $("fail").checked ? { ok: false, code: "quota" } : real.set(k, v) };
const server = V.mockServer(); let repo, tower, sync, duel = null, ctx = null, sel = -1, record = null, replay = null, auto = null, events = [], cues = [], leaks = [], checked = 0, presenter, syncState = "-";

/* 진행 중에 나간 모든 사건과 화면 값에서 정답·상대 자리로 볼 만한 것을 찾는다 */
const OPEN = new Set(["cell"]), FORBID = /^(solution|sol|correct|wrong|bad|slips|digit|d|i|ticks|plan|rivalMoves|rivalCells)$/;
function inspect(where, x, running) { checked++; if (!running) return; const walk = (o, p) => { if (o && typeof o === "object") for (const k in o) { if (FORBID.test(k) || (OPEN.has(k) && where !== "player.input")) leaks.push(where + "." + p + k); if (!p && k === "constraints") continue; walk(o[k], p + k + "."); } }; walk(x, ""); }
function log(e) { events.push(e); if (events.length > 400) events.shift(); inspect(e.type, e, e.type !== "duel.ended" && duel && duel.status !== "ended"); presenter.handle(e); }

function boot() {
  repo = V.createRepo({ store, now: Date.now }); const l = repo.load(); tower = T.createTower({ data, device: l.device, progress: l.progress, active: l.active, save: repo.save, latest: () => { repo.refresh(); return repo.progress; } });
  tower.on(log); repo.on(e => { if (e.type === "progress.merged" || e.type === "progress.replaced") tower.adopt(e.progress); }); sync = V.createSync({ repo, transport: server.transport() }); sync.on(e => { syncState = e.status + (e.code ? " (" + e.code + ")" : ""); });
  duel = null; ctx = null; replay = null; auto = null; presenter = R.createPresenter({ rules: PRESENT.rules, actors: PRESENT.actors, renderer: R.recorderRenderer(), now: clock.now, audio: { play: id => cues.push("소리 " + id), music: id => cues.push("음악 " + id) } });
  say(l.code ? "저장본 상태: " + l.code : l.recovered ? "깨진 저장본이 있어 바로 앞 내용으로 열었다" : l.active ? "진행 중이던 도전이 있다. [이번 판 준비]를 누르면 이어진다" : "준비됨"); draw();
}
function begin(spec, saved, c) { try { duel = D.createDuel({ spec, now: clock.now, saved }); } catch (e) { if (e.code === "engine-mismatch" && c) { tower.voidActive(); return say("엔진 버전이 달라 도전을 무효로 닫았다"); } throw e; } ctx = c; replay = null; auto = null; sel = -1; duel.on(e => { log(e); if (e.type === "duel.ended") queueMicrotask(ended); }); if (saved && saved.started) duel.resume(); else duel.start(); say("경기 시작" + (saved ? " (이어하기)" : "")); draw(); }
function ended() { record = duel.record(); const r = duel.result(); let s = null; if (ctx) { s = tower.settleRound({ id: ctx.id, round: ctx.round, result: r }); ctx = null; } $("result").textContent = J({ 승: r.win, 이유: r.cause, 완벽: r.perfect, 초: r.sec, 점수: r.score && r.score.total, 구역: r.zones, 조건: r.constraints, 비정상: r.implausible, 정산: s }); say(r.win ? "이김" : "짐 (" + r.cause + ")"); draw(); }
async function next() { const a = tower.active(); if (!a) return say("진행 중인 도전이 없다"); if (duel && duel.status !== "ended") return say("이미 경기 중"); say("문제 만드는 중"); let p = await tower.prepareRound(); if (p.code === "need-zones") { const z = D.rivalZones(S.parseGrid(p.puzzle)); p = await tower.prepareRound({ playerZones: z }); say("구역 " + z.map(x => x + 1)); } if (!p.ok) return say("준비 실패: " + p.code + " " + (p.detail || "")); begin(p.spec, p.saved, { id: a.id, round: a.round }); }
const parse = (id, d) => { const t = $(id).value.trim(); return t ? JSON.parse(t) : d; };
async function free() { if (duel && duel.status !== "ended") return say("먼저 지금 경기를 끝낸다"); const mode = $("mode").value, level = +$("level").value; let puzzle = $("puzzle").value.trim(); if (!puzzle) puzzle = (await S.generateAsync(level, $("seed").value)).puz; const pace = $("pace").value; const r = D.prepareDuel({ mode, level, puzzle, rival: mode === "solo" ? null : { ...data.rivals[$("rival").value], id: $("rival").value, ...(pace ? { pace: +pace } : {}) }, constraints: parse("cons", []), rules: parse("rules", {}) }); if (!r.ok) return say("시작할 수 없음: " + r.code + " " + (r.detail || "")); begin(r.spec, null, null); }

/* 자동 진행: 정답을 따로 풀어서 넣는다. 엔진이 알려 주는 것이 아니다 */
function autoStep(wrong) { const v = duel.view(), sol = S.solve(v.puzzle), seal = v.constraints.find(c => c.k === "digitSeal"), rows = v.constraints.find(c => c.k === "startRows"), kz = v.constraints.find(c => c.k === "keepZones"); const L = v.board.map((x, i) => x ? -1 : i).filter(i => i >= 0); if (!L.length) return false; const w = i => (rows && rows.rows.includes(S.ROW(i)) ? 0 : 200) + (kz && kz.zones && kz.zones.includes(S.BOX(i)) ? 0 : 100) + (seal && sol[i] === seal.d ? 900 : 0) + S.BOX(i); const i = L.sort((a, b) => w(a) - w(b))[0]; return duel.place(i, wrong ? sol[i] % 9 + 1 : sol[i]).ok; }
function pump() { if (!duel || duel.status !== "running") { auto = null; return; } duel.tick(); while (auto && duel.status === "running" && clock.now() >= auto.at) { if (!autoStep(false)) { duel.submit(); auto = null; break; } auto.at += auto.step; } }
/* 시간을 잘게 나눠 흘린다: 배속을 올려도 사건 순서가 같다 */
function flow(ms) { while (ms > 0) { const d = auto ? Math.min(ms, Math.max(1, auto.at - clock.now())) : ms; clock.advance(d); ms -= d; pump(); } if (duel && ctx && duel.status === "running" && clock.now() - (flow.kept || 0) > 5000) { flow.kept = clock.now(); tower.keep(duel.snapshot()); } presenter.frame(); }

const act = {
  erase: () => sel >= 0 && done(duel.erase(sel)), undo: () => done(duel.undo()), submit: () => done(duel.submit()), forfeit: () => done(duel.forfeit()), pause: () => done(duel.status === "paused" ? duel.resume() : duel.pause()),
  "auto-one": () => autoStep(false), "auto-wrong": () => autoStep(true), "auto-all": () => { const v = duel.view(), n = v.board.filter(x => !x).length, step = v.par * +$("rate").value * 1000 / (v.total + 1); auto = { step, at: clock.now() + step }; if (!n) duel.submit(); },
  t10: () => flow(1e4), t60: () => flow(6e4), t600: () => flow(6e5), enter: async () => { const r = tower.enter($("floor").value, { practice: $("practice").checked, force: $("force").checked }); if (!r.ok) return say("입장 불가: " + r.code); await next(); }, next, abandon: () => { if (!tower.active()) return say("진행 중인 도전이 없다"); duel = null; ctx = null; tower.abandon(); say("도전을 그만뒀다"); }, free,
  check: () => { const v = S.verifyPuzzle($("puzzle").value.trim()); say(v.ok ? "문제 정상 · " + J(S.complexity(v.puzzle)) : "문제 오류: " + v.code); },
  replay: () => { if (!record) return say("끝난 경기가 없다"); replay = D.openReplay(record); $("scrub").disabled = false; $("scrub").value = 0; say("다시 보기 " + replay.duration.toFixed(1) + "초"); },
  restart: () => { if (duel && ctx && duel.status !== "ended") tower.keep(duel.snapshot()); boot(); }, flush: () => say("다시 저장: " + J(repo.flush())), backup: () => say("백업: " + J(repo.backup("manual"))), restore: () => say("복원: " + (repo.restore(0).code || "됨")), reset: () => say("초기화: " + (repo.reset().code || "됨 (백업 남김)")), export: () => { $("file").value = repo.exportFile(); }, import: () => say("가져오기: " + (repo.importFile($("file").value, "merge").code || "됨")), import2: () => say("가져오기: " + (repo.importFile($("file").value, "replace").code || "됨")),
  corrupt: () => { const k = store.keys().filter(k => k.startsWith("twr1.progress@")).sort((a, b) => { const r = x => { try { return JSON.parse(store.get(x).value).rev; } catch { return 0; } }; return r(b) - r(a); })[0]; if (k) real.set(k, "{깨짐"); say("최신 저장본을 깨뜨렸다. [껐다 켜기]로 확인한다"); }, wipe: () => { store.keys().filter(k => k.startsWith(V.NS)).forEach(k => real.remove(k)); boot(); },
  sync: async () => { server.fail = $("srv").value || null; await sync.sync(); say("동기화: " + syncState); },
  other: async () => { const st = V.memoryStore(), r = V.createRepo({ store: st, random: () => "other" }); r.load(); const s = V.createSync({ repo: r, transport: server.transport() }); server.fail = null; await s.sync(); const w = T.createTower({ data, device: r.device, progress: r.progress, save: r.save }), f = w.floors().find(x => x.unlocked && !x.cleared); if (!f) return say("남은 층이 없다"); w.enter(f.id); const need = w.active().need; for (let k = 0; k < need; k++) { let p = await w.prepareRound(); if (p.code === "need-zones") p = await w.prepareRound({ playerZones: D.rivalZones(S.parseGrid(p.puzzle)) }); const a = w.active(); w.settleRound({ id: a.id, round: a.round, result: { win: true, perfect: true, cause: "submit", sec: 200, score: { total: 88, grade: "S" }, zones: { player: 9 }, judge: { gap: -99 }, implausible: false } }); } await s.sync(); say("다른 기기가 " + f.no + "층을 돌파해 서버에 올렸다. [동기화]로 받는다"); },
  clearlog: () => { events = []; cues = []; leaks = []; checked = 0; }
};
const done = r => { if (r && !r.ok) say("안 됨: " + r.code); }, NEED = new Set(["erase", "undo", "submit", "forfeit", "pause", "auto-one", "auto-wrong", "auto-all"]);
async function run(a) { try { if (NEED.has(a) && !duel) return say("경기가 없다"); await act[a](); } catch (e) { say("오류: " + e.message); console.error(e); } draw(); }
function input(d) { if (!duel || sel < 0) return; done($("note").checked ? duel.note(sel, d) : duel.place(sel, d)); draw(); }

const cells = Array.from({ length: 81 }, (_, i) => { const b = document.createElement("button"); if (i % 9 === 2 || i % 9 === 5) b.classList.add("r"); if (S.ROW(i) === 2 || S.ROW(i) === 5) b.classList.add("b"); b.setAttribute("aria-label", (S.ROW(i) + 1) + "행 " + (i % 9 + 1) + "열"); b.onclick = () => { sel = i; draw(); }; $("board").append(b); return b; });
for (let d = 1; d <= 9; d++) { const b = document.createElement("button"); b.textContent = d; b.dataset.d = d; b.onclick = () => input(d); $("pad").append(b); }
data.floors.forEach(f => $("floor").add(new Option(`${f.no}층 ${f.id} · ${f.bestOf}판제 · ${f.rounds.map(r => r.mode).join("/")}`, f.id))); Object.keys(data.rivals).forEach(k => $("rival").add(new Option(k, k)));
document.addEventListener("click", e => { const a = e.target.dataset && e.target.dataset.a; if (a) run(a); }); document.addEventListener("keydown", e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (/^[1-9]$/.test(e.key)) input(+e.key); else if (e.key === "Backspace" && duel && sel >= 0) { done(duel.erase(sel)); draw(); } }); $("scrub").oninput = draw;

function draw() {
  const live = duel && !replay ? duel.view() : null, rp = replay ? replay.at(replay.duration * $("scrub").value / 1000, { revealRival: $("reveal").checked }) : null; if (live) inspect("view", live, duel.status !== "ended");
  const g = rp ? rp.board : live ? live.board : Array(81).fill(0), pz = rp ? S.parseGrid(record.spec.puzzle) : live ? live.puzzle : g, nt = rp ? rp.notes : live ? live.notes : null, z = rp ? rp.zones : live ? live.zones : null, rv = rp && rp.rivalMoves ? new Map(rp.rivalMoves.map(m => [m.i, m.d])) : null;
  cells.forEach((c, i) => { const n = nt && !g[i] ? (Array.isArray(nt[i]) ? nt[i] : typeof nt[i] === "number" ? [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => nt[i] >> d & 1) : [...(nt[i] || [])]) : []; const t = rv ? (rv.get(i) ? "상" + rv.get(i) : pz[i] || "") : g[i] || (n.length ? n.join("") : ""); if (c.textContent !== String(t)) c.textContent = t; c.style.fontSize = n.length && !g[i] ? "9px" : ""; c.classList.toggle("g", !!pz[i]); c.classList.toggle("s", i === sel && !rp); const o = z && z[S.BOX(i)]; c.classList.toggle("zp", o === "player"); c.classList.toggle("zr", o === "rival"); });
  $("head").textContent = live ? `${live.mode} · ${live.status} · ${live.sec.toFixed(1)}초 / 기준 ${live.par}초 · 나 ${live.filled}/${live.total}` + (live.rival ? ` · 상대 ${live.rival.filled === null ? "비공개" : live.rival.filled + "/" + live.rival.total}` : "") + (live.leader ? ` · 앞섬 ${live.leader}` : "") + (live.zones ? ` · 구역 나 ${live.zones.filter(x => x === "player").length} 상대 ${live.zones.filter(x => x === "rival").length}` : "") + (live.constraints.length ? " · 조건 " + J(live.constraints) : "") : rp ? "다시 보기" : "경기 없음";
  $("rinfo").textContent = rp ? `${rp.t.toFixed(1)}초 · 나 ${rp.filled} · 상대 ${rp.rivalFilled}` : ""; $("clock").textContent = "가상 시각 " + (clock.now() / 1000).toFixed(1) + "초";
  const a = tower.active(); $("attempt").textContent = a ? `${a.no}층 도전 ${a.id} · ${a.bestOf}판제 · ${a.round + 1}번째 판 · ${a.points[0]}:${a.points[1]}${a.practice ? " · 연습" : ""}${a.saved ? " · 경기 저장본 있음" : ""}` : "진행 중인 도전 없음";
  $("floors").innerHTML = "<tr><th>층<th>해금<th>돌파<th>도전<th>승/패/포기<th>최고점<th>최단</tr>" + tower.floors().map(f => `<tr><td>${f.no}<td>${f.unlocked ? "O" : "-"}<td>${f.cleared ? "O" : "-"}<td>${f.tries}<td>${f.wins}/${f.losses}/${f.quits}<td>${f.best ? f.best.score : "-"}<td>${f.fast ? f.fast.sec.toFixed(0) : "-"}</tr>`).join(""); const s = tower.summary(); $("sum").textContent = `최고 도달 ${s.highest}/${s.top}층 · 보상 ${J(s.wallet)}`;
  $("save").textContent = `기기 ${repo.device}\n밀린 저장: ${repo.pending().join(", ") || "없음"}\n백업 ${J(repo.backups())}\n` + store.keys().filter(k => k.startsWith(V.NS)).sort().map(k => k + " " + store.get(k).value.length + "자").join("\n"); $("syncinfo").textContent = `상태 ${syncState} · 서버 버전 ${server.row ? server.row.rev : "없음"}`;
  $("leak").textContent = `${checked}번 검사 · ${leaks.length ? "노출 발견: " + [...new Set(leaks)].join(", ") : "노출 없음"}`; $("log").textContent = events.slice(-60).reverse().map(e => (e.t !== undefined ? e.t.toFixed(1) + " " : "") + J(Object.fromEntries(Object.entries(e).filter(([k]) => k !== "t" && k !== "seq")))).join("\n"); $("stage").textContent = "무대 " + J(presenter.model.actors) + "\n연출 " + J(presenter.stats) + "\n" + cues.slice(-6).join(" · ");
}
let last = performance.now(), n = 0; (function loop() { const t = performance.now(), d = Math.min(250, t - last) * +$("speed").value; last = t; if (d) flow(d); if (++n % 6 === 0 && duel && duel.status === "running" && !replay) draw(); requestAnimationFrame(loop); })();
window.__tower = { run, flow, get duel() { return duel; }, get tower() { return tower; }, get repo() { return repo; }, get server() { return server; }, get leaks() { return leaks; }, get checked() { return checked; } }; boot();
