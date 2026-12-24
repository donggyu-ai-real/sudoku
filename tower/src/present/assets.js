/* 자산 관리. 묶음(group) 단위로 미리 부르고, 쓰는 동안 붙잡고, 안 쓰는 것부터 비운다.
   manifest: {items: {id: {url, bytes(풀었을 때 크기), fallback}}, groups: {이름: [id]}}
   load(item, signal) → 자산 · free(asset) 는 밖에서 넣는다(이미지·소리·텍스처 어느 것이든). */
export function checkManifest(m) { const e = []; for (const [k, x] of Object.entries(m.items || {})) { if (!x.url) e.push(`items.${k}.url`); if (!(x.bytes > 0)) e.push(`items.${k}.bytes`); if (x.fallback && !m.items[x.fallback]) e.push(`items.${k}.fallback`); } for (const [g, ids] of Object.entries(m.groups || {})) ids.forEach(id => { if (!m.items[id]) e.push(`groups.${g}.${id}`); }); return e; }
export function createAssets({ manifest, load, free = () => { }, budget = 64 << 20, parallel = 4, retries = 1 }) {
  const bad = checkManifest(manifest); if (bad.length) throw new TypeError("자산 목록 오류: " + bad.join(", ")); const M = new Map(); let tick = 0, active = 0, wait = [];
  const slot = () => active < parallel ? (active++, Promise.resolve()) : new Promise(r => wait.push(r)), done = () => { const w = wait.shift(); if (w) w(); else active--; };
  const used = () => { let n = 0; for (const [k, e] of M) if (e.asset) n += manifest.items[k].bytes; return n; };
  const refs = e => e.holds.size, aborted = () => Object.assign(new Error("aborted"), { name: "AbortError" });
  function trim() { let n = used(); for (const [k, e] of [...M].filter(([, e]) => e.asset && !refs(e)).sort((a, b) => a[1].used - b[1].used)) { if (n <= budget) break; free(e.asset, k); M.delete(k); n -= manifest.items[k].bytes; } }
  async function fetchOne(id) { await slot(); try { let err; for (let k = 0; k <= retries; k++) { try { return await load(manifest.items[id]); } catch (e) { err = e; } } throw err; } finally { done(); } }
  function ensure(id) { let e = M.get(id); if (!e) { e = { asset: null, holds: new Set(), used: ++tick, job: null, failed: false }; M.set(id, e); } if (e.asset || e.job) return e.job || Promise.resolve(true); e.failed = false; e.job = fetchOne(id).then(a => { e.job = null; if (M.get(id) !== e) { free(a, id); return false; } e.asset = a; trim(); return true; }, () => { e.job = null; e.failed = true; return false; }); return e.job; }
  return {
    /** 묶음을 부르고 붙잡는다 → {ok, failed:[id]}. 놓을 때까지 비우지 않는다 */
    async acquire(group, { onProgress, signal } = {}) { const ids = manifest.groups[group]; if (!ids) throw new RangeError("없는 묶음: " + group); let n = 0; const all = new Set(ids); ids.forEach(i => { const f = manifest.items[i].fallback; if (f) all.add(f); }); const jobs = [...all].map(id => { const j = ensure(id), e = M.get(id); e.holds.add(group); e.used = ++tick; return j.then(ok => { if (ids.includes(id)) onProgress && onProgress(++n, ids.length); return [id, ok]; }); }); const work = Promise.all(jobs); let stop; try { const r = signal ? await Promise.race([work, new Promise((_, no) => { stop = () => no(aborted()); if (signal.aborted) stop(); else signal.addEventListener("abort", stop, { once: true }); })]) : await work; const failed = r.filter(([id, ok]) => !ok && ids.includes(id)).map(x => x[0]); return { ok: !failed.length, failed }; } catch (e) { this.release(group); throw e; } finally { if (signal && stop) signal.removeEventListener("abort", stop); } },
    release(group) { for (const [k, e] of M) { e.holds.delete(group); if (!e.asset && !e.job) M.delete(k); } trim(); },
    /** 지금 쓸 수 있는 자산. 없으면 대신 쓸 것, 그것도 없으면 null (그리는 쪽은 기다리지 않는다) */
    get(id) { const e = M.get(id); if (e && e.asset) { e.used = ++tick; return e.asset; } const f = manifest.items[id] && manifest.items[id].fallback; return f ? this.get(f) : null; },
    stats: () => ({ used: used(), budget, loaded: [...M.values()].filter(e => e.asset).length, held: [...M.values()].filter(refs).length }), destroy() { for (const [k, e] of M) if (e.asset) free(e.asset, k); M.clear(); }
  };
}
/** 브라우저용 이미지 부르기. 풀어 둔 상태로 돌려주어 첫 그리기에서 멈추지 않는다 */
export const imageLoader = { load: async item => { const r = await fetch(item.url); if (!r.ok) throw new Error("HTTP " + r.status); return createImageBitmap(await r.blob()); }, free: b => b.close && b.close() };
