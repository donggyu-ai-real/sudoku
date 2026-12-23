/* 동기화. 서버와 주고받는 길(transport)은 밖에서 넣는다. 여기서 네트워크를 직접 부르지 않는다.
     transport.pull() → {ok, row:{data, v, rev}|null} | {ok:false, code}
     transport.push({data, v, base}) → {ok, rev} | {ok:false, code}   base: 바탕이 된 서버 버전(없으면 null)
   서버 버전이 base 와 다르면 "conflict" → 다시 받아 합치고 올린다. 덮어쓰지 않으므로 사용자가 고를 일이 없다. */
import { createEmitter } from "../core/emitter.js";
import { PROGRESS_VERSION } from "../tower/progress.js";
import { canon, openProgress } from "./repo.js";

/** 상태: idle · syncing · offline(다시 시도) · local-only(표 없음) · auth(다시 로그인) · update(새 버전이 필요) · error */
export function createSync({ repo, transport, tries = 5 }) {
  const em = createEmitter(); let status = "idle", running = null, again = false; const set = (s, code = null) => { status = s; em.emit({ type: "sync.status", status: s, code }); return { ok: s === "idle", status: s, code }; };
  const STATE = { offline: "offline", "no-table": "local-only", auth: "auth", future: "update" }, fail = code => set(STATE[code] || "error", code);
  async function run() {
    set("syncing");
    for (let k = 0; k < tries; k++) {
      const p = await transport.pull(); if (!p.ok) return fail(p.code);
      if (p.row) { const o = openProgress(p.row.data, p.row.v); if (!o.ok) return fail(o.code); const a = repo.absorb(o.data); if (!a.ok) return fail(a.code); if (p.row.v === PROGRESS_VERSION && canon(repo.progress) === canon(p.row.data)) return set("idle"); }
      const r = await transport.push({ data: repo.progress, v: PROGRESS_VERSION, base: p.row ? p.row.rev : null }); if (r.ok) return set("idle"); if (r.code !== "conflict") return fail(r.code);
    }
    return fail("busy");
  }
  return { on: em.on, get status() { return status; }, /** 도는 중에 다시 부르면 끝난 뒤 한 번 더 돈다 */ sync() { if (running) { again = true; return running; } return running = (async () => { let r; do { again = false; r = await run().catch(() => fail("error")); } while (again && r.ok); return r; })().finally(() => { running = null; }); } };
}

/** Supabase REST 용 길. 쓰는 표는 tower_saves 하나뿐이다. getAuth() → {token, user}|null, key 는 공개용 키 */
export function supabaseTransport({ url, key, getAuth, fetch = globalThis.fetch }) {
  if (/service_role|^sb_secret_/.test(key)) throw new TypeError("비밀 키는 쓸 수 없습니다"); try { if (JSON.parse(atob(key.split(".")[1])).role === "service_role") throw 0; } catch (e) { if (e === 0) throw new TypeError("비밀 키는 쓸 수 없습니다"); }
  async function call(method, q, body) {
    const a = await getAuth(); if (!a) return { ok: false, code: "auth" }; let r, j = null; try { r = await fetch(`${url}/rest/v1/tower_saves${q(encodeURIComponent(a.user))}`, { method, headers: { apikey: key, Authorization: "Bearer " + a.token, "Content-Type": "application/json", Prefer: "return=representation" }, ...(body ? { body: JSON.stringify(body(a.user)) } : {}) }); } catch (e) { return { ok: false, code: "offline" }; }
    try { j = await r.json(); } catch (e) { } if (r.ok) return { ok: true, rows: j || [] }; const c = j && j.code; if (c === "PGRST205" || c === "42P01") return { ok: false, code: "no-table" }; if (c === "23505" || c === "40001") return { ok: false, code: "conflict" }; if (r.status === 401 || c === "PGRST301" || c === "PGRST303") return { ok: false, code: "auth" }; if (c === "42501" || r.status === 403) return { ok: false, code: "denied" }; return { ok: false, code: r.status >= 500 || r.status === 429 ? "offline" : "server" };
  }
  return {
    async pull() { const r = await call("GET", u => `?user_id=eq.${u}&select=data,schema_v,rev`); if (!r.ok) return r; const x = r.rows[0]; return { ok: true, row: x ? { data: x.data, v: x.schema_v, rev: x.rev } : null }; },
    async push({ data, v, base }) { const r = base === null ? await call("POST", () => "?select=rev", u => ({ user_id: u, data, schema_v: v })) : await call("PATCH", u => `?user_id=eq.${u}&rev=eq.${base}&select=rev`, () => ({ data, schema_v: v })); if (!r.ok) return r; return r.rows.length ? { ok: true, rev: r.rows[0].rev } : { ok: false, code: "conflict" }; }
  };
}
/** 검사·개발 도구용 서버. 실제 서버와 같은 규칙(버전 확인)으로 움직인다 */
export function mockServer() { let row = null; const s = { fail: null, delay: 0, pushes: 0, get row() { return row && JSON.parse(JSON.stringify(row)); }, set row(r) { row = r; }, transport() { const go = async f => { if (s.delay) await new Promise(r => setTimeout(r, s.delay)); else await null; return s.fail ? { ok: false, code: s.fail } : f(); }; return { pull: () => go(() => ({ ok: true, row: s.row })), push: ({ data, v, base }) => go(() => { if ((row ? row.rev : null) !== base) return { ok: false, code: "conflict" }; s.pushes++; row = { data: JSON.parse(JSON.stringify(data)), v, rev: (base || 0) + 1 }; return { ok: true, rev: row.rev }; }) }; } }; return s; }
