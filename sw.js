/* v54.1 서비스 워커.
   - 화면(HTML)·설정·목록(JSON)은 네트워크 먼저: 새 버전과 새 원화 목록이 바로 반영된다. 끊기면 캐시로 연다.
   - 원화는 ?v=내용해시 주소로 받으므로 주소가 같으면 내용도 같다 → 캐시 먼저. 그림을 바꾸면 주소가 바뀐다.
   - 글꼴(CDN)은 캐시 먼저. Supabase 요청은 건드리지 않는다.
   - 필수 파일(REQUIRED)은 하나라도 못 받으면 설치를 실패시킨다. 그러면 새 워커는 자리를 잡지 않고, 쓰던 판(v41 포함)과
     그 캐시가 그대로 남아 오프라인에서도 열린다. 다음 방문 때 다시 설치를 시도한다.
   - 선택 파일(OPTIONAL: 아이콘·로그인 라이브러리·설정)은 실패해도 설치는 계속한다. 쓰일 때 다시 받는다.
   - 활성화할 때 새 캐시에 필수 파일이 모두 있는지 다시 확인한 뒤에만 이전 캐시(v41 numnote-* 포함)를 지운다. */
const VER = "naru-v541-1";
const REQUIRED = ["./", "index.html", "manifest.webmanifest", "assets/index.json"];
const OPTIONAL = ["config.js", "vendor/supabase.js", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
async function fetchOk(u) {
  const r = await fetch(new Request(u, {cache: "reload"}));
  if (!r || !r.ok) throw new Error("필수 파일을 받지 못했다: " + u + " (" + (r && r.status) + ")");
  return r;
}
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    // 필수 파일은 먼저 모두 받아 본 뒤 한꺼번에 넣는다: 일부만 들어간 캐시가 생기지 않게
    const got = await Promise.all(REQUIRED.map(u => fetchOk(u).then(r => [u, r])));
    const c = await caches.open(VER);
    await Promise.all(got.map(([u, r]) => c.put(u, r)));
    await Promise.allSettled(OPTIONAL.map(u => fetchOk(u).then(r => c.put(u, r))));
    await self.skipWaiting();
  })().catch(err => { caches.delete(VER); throw err; }));
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const c = await caches.open(VER);
    const ok = (await Promise.all(REQUIRED.map(u => c.match(u)))).every(Boolean);
    if (ok) { const ks = await caches.keys(); await Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k))); }
    await self.clients.claim();
  })());
});
self.addEventListener("message", e => { if (e.data === "skip") self.skipWaiting(); });
const put = (req, res) => { if (res && (res.ok || res.type === "opaque")) { const c = res.clone(); caches.open(VER).then(x => x.put(req, c)); } return res; };
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.hostname.endsWith("supabase.co")) return;
  const same = u.origin === location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || (u.hostname === "cdn.jsdelivr.net" && u.pathname.indexOf("pretendard") >= 0);
  if (!same && !font) return;
  if (same && (req.mode === "navigate" || /\.(html|json|webmanifest)$/.test(u.pathname) || u.pathname.endsWith("/") || u.pathname.endsWith("config.js") || u.pathname.endsWith("sw.js"))) {
    e.respondWith(fetch(req).then(r => put(req, r)).catch(() => caches.match(req).then(r => r || (req.mode === "navigate" ? caches.match("index.html").then(x => x || caches.match("./")) : undefined))));
    return;
  }
  if (font || (same && u.searchParams.has("v"))) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => put(req, r))));
    return;
  }
  // 나머지 같은 곳 파일(아이콘·라이브러리·해시 없는 그림): 캐시를 바로 주고 뒤에서 새로 받는다
  e.respondWith(caches.match(req).then(hit => { const net = fetch(req).then(r => put(req, r)).catch(() => hit); return hit || net; }));
});
