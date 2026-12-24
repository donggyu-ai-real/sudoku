/* 기존 게임의 기록과 로그인을 읽기만 한다. 이 파일에는 쓰는 코드가 없다(검사로 확인한다). */
const LEGACY = /^(sdk2-|sdk3-|sdk54-)/;
const read = (store, k) => { const r = store.get(k); if (!r.ok || !r.value) return null; try { return JSON.parse(r.value); } catch (e) { return null; } };
/** 기존 로그인 세션을 확인한다. 토큰은 값이 아니라 있는지만 알린다. 갱신은 supabase-js 가 맡는다 */
export function legacyAuth(store, now = Date.now) { const s = read(store, "ink-auth"); if (!s || !s.user || !s.user.id || !s.access_token) return null; return { user: s.user.id, expired: !!s.expires_at && s.expires_at * 1000 <= now() }; }
/** 기존 스도쿠 기록 요약. 새 게임 첫 화면의 권장 난이도 같은 데 쓸 수 있다 */
export function legacySummary(store) { const rec = read(store, "sdk2-rec"); if (!rec) return null; const levels = {}; for (let l = 1; l <= 5; l++) { const x = rec[l]; if (x && x.n > 0) levels[l] = { n: x.n, best: x.best || null, top: x.top || null }; } return { levels, rating: typeof rec.rating === "number" ? rec.rating : null, learned: read(store, "sdk2-learned") || [] }; }
export const legacyKeys = store => store.keys().filter(k => LEGACY.test(k));
