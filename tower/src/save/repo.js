/* 저장 창구. 게임은 이것만 쓴다.
   주인(owner)마다 자리를 나눈다: 로그인 전은 "guest", 로그인하면 사용자 id. 계정이 섞이지 않는다.
     progress@주인  진행(동기화함)      active@주인  진행 중인 경기(이 기기만)
     device@주인    기기 id(내보내지 않음)   backup@주인   자동 백업(최근 3개)   settings     설정(이 기기만) */
import { scoped } from "./stores.js";
import { docStore } from "./docs.js";
import { migrator } from "./migrate.js";
import { createEmitter } from "../core/emitter.js";
import { emptyProgress, mergeProgress, checkProgress, joinLumi, PROGRESS_VERSION } from "../tower/progress.js";

export const FILE_APP = "sudoku-tower";
const FILE_VERSION = 1, BACKUPS = 3;
const migrateProgress = migrator(PROGRESS_VERSION, {}), clone = x => JSON.parse(JSON.stringify(x));
/** 키 순서와 상관없는 비교용 문자열 */
export const canon = x => JSON.stringify(x, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
export function openProgress(data, v) { const m = migrateProgress(data, v); if (!m.ok) return m; const bad = checkProgress(m.data); return bad ? { ok: false, code: "shape" } : m; }

export function createRepo({ store, owner = "guest", now = Date.now, random = () => globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 16) }) {
  if (!/^[A-Za-z0-9-]{1,64}$/.test(owner)) throw new TypeError("주인 id 형식");
  const S = scoped(store), D = docStore(S, now), em = createEmitter(), at = n => n + "@" + owner; let readOnly = null, pending = {}, mem = emptyProgress(), device = null;
  const backups = () => { const r = D.read(at("backup")); return r.state === "ok" ? r.data : []; };
  /** 공간이 모자라면 오래된 백업부터 덜고 한 번 더 쓴다. 가장 최근 백업 하나는 남긴다 */
  function write(n, v, data) { let r = D.write(n, v, data); while (r.code === "quota" && n !== at("backup")) { const b = backups(); if (b.length < 2) break; D.remove(at("backup")); if (!D.write(at("backup"), 1, b.slice(0, b.length - 1)).ok) break; r = D.write(n, v, data); } return r; }

  function load() {
    const id = D.read(at("device")); if (id.state === "ok") device = id.data; else { device = "d" + random(); D.write(at("device"), 1, device); }
    const p = D.read(at("progress")), out = { device, progress: null, active: null, settings: null, code: null, recovered: !!p.recovered };
    if (p.state === "ok") { const o = openProgress(p.data, p.v); if (o.ok) mem = o.data; else { readOnly = out.code = o.code; } }
    else if (p.state === "broken") { const b = backups()[0]; S.set(at("broken"), JSON.stringify(D.raw(at("progress")))); out.code = b ? "restored-backup" : "broken"; out.recovered = !!b; if (b) mem = b.progress; }
    else if (p.state === "blocked") out.code = "blocked";
    const a = D.read(at("active")), s = D.read("settings"); if (!readOnly && a.state === "ok" && a.data) out.active = a.data; if (s.state === "ok") out.settings = s.data; out.progress = clone(mem); return out;
  }
  /** 진행 저장. 다른 탭이 먼저 썼으면 합쳐서 쓴다. strict: 기기에 남지 않으면 메모리도 바꾸지 않는다(나중에 몰래 저장되지 않게) */
  function saveProgress(p, strict = false) {
    if (readOnly) return { ok: false, code: readOnly }; const cur = D.read(at("progress")); let next = p;
    if (cur.state === "ok") { const o = openProgress(cur.data, cur.v); if (o.ok) next = mergeProgress(p, o.data); else { readOnly = o.code; return { ok: false, code: o.code }; } }
    const same = cur.state === "ok" && canon(cur.data) === canon(next), r = same ? { ok: true, code: null } : write(at("progress"), PROGRESS_VERSION, next); if (strict && !r.ok) return { ok: false, code: r.code }; mem = clone(next);
    if (r.ok) delete pending.progress; else pending.progress = true; if (r.ok && !same) em.emit({ type: "progress.saved" }); if (canon(next) !== canon(p)) em.emit({ type: "progress.merged", progress: clone(next) }); return { ok: r.ok, code: r.code };
  }
  function saveActive(a) { if (readOnly) return { ok: false, code: readOnly }; if (a === null) { D.remove(at("active")); delete pending.active; return { ok: true, code: null }; } const r = write(at("active"), 1, a); if (r.ok) delete pending.active; else pending.active = clone(a); return { ok: r.ok, code: r.code }; }
  function backup(why) {
    const old = backups(), one = { at: now(), why, progress: clone(mem) }; let r = D.write(at("backup"), 1, [one, ...old].slice(0, BACKUPS));
    // 공간이 모자라면 새 백업 하나만 남긴다. 그것도 안 되면 있던 백업을 되돌려 놓는다
    if (r.code === "quota") { D.remove(at("backup")); r = D.write(at("backup"), 1, [one]); for (let n = old.length; !r.ok && n; n--) if (D.write(at("backup"), 1, old.slice(0, n)).ok) break; }
    return { ok: r.ok, code: r.code };
  }
  /** 되돌린 진행은 세대를 올려, 다른 기기의 이후 기록과 섞이지 않고 그대로 기준이 되게 한다 */
  function replace(progress, why) { if (readOnly) return { ok: false, code: readOnly }; const b = backup(why); if (!b.ok) return { ok: false, code: "backup-failed" }; const p = clone(progress); if (why !== "before-reset") joinLumi(p, mem.lumi); /* 되돌려도 쓴 사용권은 돌아오지 않는다 */ p.epoch = Math.max(p.epoch, mem.epoch) + 1; const r = write(at("progress"), PROGRESS_VERSION, p); if (!r.ok) return r; mem = p; saveActive(null); em.emit({ type: "progress.replaced", progress: clone(p) }); return { ok: true, code: null, progress: clone(p) }; }

  return {
    on: em.on, owner, load, get device() { return device; }, get progress() { return clone(mem); }, get readOnly() { return readOnly; },
    /** createTower 의 save 자리에 그대로 넣는다 */
    save: o => { let r = { ok: true, code: null }; if ("progress" in o) r = saveProgress(o.progress, o.strict); if ("active" in o) { const q = saveActive(o.active); if (r.ok) r = q; } return r; },
    saveSettings: s => D.write("settings", 1, s),
    pending: () => Object.keys(pending), flush() { let ok = true; if (pending.progress) ok = saveProgress(mem).ok && ok; if ("active" in pending) ok = saveActive(pending.active).ok && ok; return { ok, code: ok ? null : "pending" }; },
    /** 다른 탭이 바꾼 내용을 받아들인다(storage 이벤트에서 부른다) */
    refresh() { return saveProgress(mem); },
    /** 서버에서 받은 진행을 합친다. 서버 쪽 세대가 더 높아 이 기기 기록을 대신하게 되면 먼저 백업한다 */
    absorb(p) { if (readOnly) return { ok: false, code: readOnly }; if (p.epoch > mem.epoch && canon({ ...p, epoch: 0 }) !== canon({ ...mem, epoch: 0 })) { const b = backup("before-sync"); if (!b.ok) return { ok: false, code: "backup-failed" }; } const was = canon(mem), r = saveProgress(mergeProgress(mem, p)); if (canon(mem) !== was) em.emit({ type: "progress.merged", progress: clone(mem) }); return r; },
    backup, backups: () => backups().map(({ at, why, progress }) => ({ at, why, floors: Object.values(progress.floors).filter(f => f.cleared).length })), restore(k) { const b = backups()[k]; return b ? replace(b.progress, "before-restore") : { ok: false, code: "no-backup" }; }, reset: () => replace({ ...emptyProgress(), epoch: mem.epoch }, "before-reset"),
    /** 내보내기에는 진행만 담는다. 기기 id·동기화 상태·로그인 정보는 넣지 않는다 */
    exportFile: () => JSON.stringify({ app: FILE_APP, file: FILE_VERSION, v: PROGRESS_VERSION, at: now(), progress: mem }),
    /** mode "merge": 지금 기록에 더한다 · "replace": 파일로 바꾼다 */
    importFile(text, mode = "merge") { let f; try { f = JSON.parse(text); } catch (e) { return { ok: false, code: "not-json" }; } if (!f || f.app !== FILE_APP) return { ok: false, code: "not-ours" }; if (f.file > FILE_VERSION) return { ok: false, code: "future" }; const o = openProgress(f.progress, f.v); if (!o.ok) return o; if (mode === "replace") return replace(o.data, "before-import"); const b = backup("before-import"); if (!b.ok) return { ok: false, code: "backup-failed" }; const r = saveProgress(mergeProgress(mem, { ...o.data, epoch: mem.epoch })); if (r.ok) em.emit({ type: "progress.replaced", progress: clone(mem) }); return { ...r, progress: clone(mem) }; }
  };
}
/** 로그인 전에 한 진행을 계정으로 옮긴다. 두 번 불러도 결과가 같다. 옮긴 뒤 손님 자리는 백업을 남기고 비운다 */
export function claimGuest({ store, owner, now, random }) {
  const g = createRepo({ store, now, random }), u = createRepo({ store, owner, now, random }), gl = g.load(), ul = u.load(); if (gl.code || ul.code) return { ok: false, code: gl.code || ul.code }; if (!Object.keys(gl.progress.floors).length) return { ok: true, code: null, moved: false };
  const r = u.save({ progress: mergeProgress(ul.progress, { ...gl.progress, epoch: ul.progress.epoch }) }); if (!r.ok) return r; g.backup("moved-to-account"); const D = docStore(scoped(store), now); for (const n of ["progress", "active", "device"]) D.remove(n + "@guest"); return { ok: true, code: null, moved: true };
}
