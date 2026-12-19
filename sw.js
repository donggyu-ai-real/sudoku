/* v54 서비스 워커.
   - 화면(HTML)·설정·목록(JSON)은 네트워크 먼저: 새 버전과 새 원화 목록이 바로 반영된다. 끊기면 캐시로 연다.
   - 원화는 ?v=내용해시 주소로 받으므로 주소가 같으면 내용도 같다 → 캐시 먼저. 그림을 바꾸면 주소가 바뀐다.
   - 글꼴(CDN)은 캐시 먼저. Supabase 요청은 건드리지 않는다.
   - 설치되면 바로 대기를 건너뛰고(skipWaiting) 이전 캐시(v41 numnote-* 포함)를 지운다. 화면은 "새 버전" 알림을 띄운다. */
const VER = "naru-v54-1";
const CORE = ["./", "index.html", "config.js", "manifest.webmanifest", "vendor/supabase.js", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "assets/index.json"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER).then(c => Promise.allSettled(CORE.map(u => c.add(new Request(u, {cache: "reload"}))))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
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
