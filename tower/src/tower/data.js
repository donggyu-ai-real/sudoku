/* 마탑 데이터. 층을 늘리거나 바꿀 때 코드는 고치지 않는다. 형식 설명은 tower/docs/INTERFACE.md.
   불러올 때 전부 검사하고, 문제가 있으면 어디가 잘못됐는지 경로와 코드로 알려 준다. */
import { LEVELS } from "../sudoku/levels.js";
import { verifyPuzzle } from "../sudoku/search.js";
import { MODES } from "../duel/judge.js";
import { KINDS } from "../duel/constraints.js";
import { validateProfile } from "../duel/rival.js";
import { DEFAULT_RULES } from "../duel/duel.js";
import { validGoal } from "./goals.js";

export const DATA_SCHEMA = 1;
const isId = s => typeof s === "string" && /^[a-z0-9][a-z0-9._-]{0,63}$/i.test(s);

/** → {ok, errors:[{path, code}], tower} */
export function loadTower(raw) {
  const errors = [], err = (path, code) => errors.push({ path, code });
  if (!raw || typeof raw !== "object") return { ok: false, errors: [{ path: "", code: "format" }], tower: null };
  if (raw.schema !== DATA_SCHEMA) err("schema", "version"); if (!isId(raw.id)) err("id", "id"); if (!(Number.isInteger(raw.rev) && raw.rev > 0)) err("rev", "rev");
  const rivals = raw.rivals || {}; for (const [k, p] of Object.entries(rivals)) { if (!isId(k)) err("rivals." + k, "id"); validateProfile(p).forEach(c => err(`rivals.${k}.${c}`, "rival")); }
  const floors = [], ids = new Set(), nos = new Set();
  if (!Array.isArray(raw.floors) || !raw.floors.length) err("floors", "empty");
  (Array.isArray(raw.floors) ? raw.floors : []).forEach((f, n) => {
    const P = `floors[${n}]`; if (!f || typeof f !== "object") return err(P, "format");
    if (!isId(f.id)) err(P + ".id", "id"); else if (ids.has(f.id)) err(P + ".id", "duplicate"); ids.add(f.id);
    if (!(Number.isInteger(f.no) && f.no > 0)) err(P + ".no", "no"); else if (nos.has(f.no)) err(P + ".no", "duplicate"); nos.add(f.no);
    const bestOf = f.bestOf === undefined ? 1 : f.bestOf; if (!(Number.isInteger(bestOf) && bestOf % 2 === 1 && bestOf >= 1 && bestOf <= 9)) err(P + ".bestOf", "bestOf");
    if (f.puzzles !== undefined && !["new", "same"].includes(f.puzzles)) err(P + ".puzzles", "policy");
    if (!Array.isArray(f.rounds) || !f.rounds.length) err(P + ".rounds", "empty"); else if (f.rounds.length > bestOf) err(P + ".rounds", "too-many");
    const rounds = (Array.isArray(f.rounds) ? f.rounds : []).map((r, k) => {
      const Q = `${P}.rounds[${k}]`; if (!r || typeof r !== "object") { err(Q, "format"); return null; }
      if (!MODES.includes(r.mode)) err(Q + ".mode", "mode"); const level = r.level === undefined ? 2 : r.level; if (!LEVELS[level]) err(Q + ".level", "level");
      if (r.puzzle !== undefined) { const v = verifyPuzzle(r.puzzle); if (!v.ok) err(Q + ".puzzle", v.code); }
      let rival = null; if (r.mode !== "solo") { const id = r.rival || f.rival; if (!id) err(Q + ".rival", "missing"); else if (!rivals[id]) err(Q + ".rival", "unknown"); else { rival = { ...rivals[id], ...(r.tune || {}), id }; validateProfile(rival).forEach(c => err(`${Q}.tune.${c}`, "rival")); } }
      const cs = r.constraints || []; if (!Array.isArray(cs)) err(Q + ".constraints", "format"); else cs.forEach((c, j) => { const e = badConstraint(c, r.mode); if (e) err(`${Q}.constraints[${j}]`, e); });
      if (r.mid && r.mode !== "race") err(Q + ".mid", "mode"); for (const x of Object.keys(r.rules || {})) if (!(x in DEFAULT_RULES)) err(`${Q}.rules.${x}`, "unknown");
      const goals = r.goals || []; if (!Array.isArray(goals)) err(Q + ".goals", "format"); else goals.forEach((g, j) => { if (!validGoal(g, r.mode)) err(`${Q}.goals[${j}]`, "goal"); });
      return { mode: r.mode, level, puzzle: r.puzzle || null, rival, constraints: cs, mid: !!r.mid, rules: r.rules || {}, goals };
    });
    const rw = f.rewards || {}; for (const k of ["first", "repeat"]) (rw[k] || []).forEach((x, j) => { if (!x || !isId(x.kind) || !isId(x.id) || !(Number.isInteger(x.n) && x.n > 0)) err(`${P}.rewards.${k}[${j}]`, "reward"); });
    floors.push({ id: f.id, no: f.no, rev: f.rev || 1, tags: f.tags || [], rival: f.rival || null, bestOf, puzzles: f.puzzles || "new", rounds, requires: f.requires || null, rewards: { first: rw.first || [], repeat: rw.repeat || [] } });
  });
  floors.sort((a, b) => a.no - b.no);
  floors.forEach((f, k) => { if (!f.requires) f.requires = k ? [floors[k - 1].id] : []; else f.requires.forEach(id => { if (!ids.has(id)) err(`floor ${f.id}.requires`, "unknown"); if (id === f.id) err(`floor ${f.id}.requires`, "self"); }); });
  // 어디서도 열 수 없는 층(순환)을 찾는다
  if (!errors.length) { const open = new Set(); let moved = true; while (moved) { moved = false; for (const f of floors) if (!open.has(f.id) && f.requires.every(r => open.has(r))) { open.add(f.id); moved = true; } } floors.filter(f => !open.has(f.id)).forEach(f => err(`floor ${f.id}.requires`, "unreachable")); }
  if (errors.length) return { ok: false, errors, tower: null };
  const byId = new Map(floors.map(f => [f.id, f])); return { ok: true, errors, tower: { id: raw.id, rev: raw.rev, floors, rivals, floor: id => byId.get(id) || null, top: floors.at(-1).no } };
}
function badConstraint(c, mode) {
  if (!c || !KINDS.includes(c.k)) return "unknown"; const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  if (c.k === "maxFixes" && !int(c.n, 0, 81)) return "value"; if (c.k === "startRows" && !(int(c.n, 1, 81) && Array.isArray(c.rows) && c.rows.length && c.rows.every(r => int(r, 0, 8)))) return "value";
  if (c.k === "digitSeal" && !((c.d === "auto" || int(c.d, 1, 9)) && int(c.n, 1, 80))) return "value";
  if (c.k === "keepZones") { if (mode !== "zone") return "mode"; if (!(["rival", "player"].includes(c.zones) || (Array.isArray(c.zones) && c.zones.length === 3 && c.zones.every(z => int(z, 0, 8)))) || !int(c.need, 1, 3)) return "value"; }
  return null;
}
