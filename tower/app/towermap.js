/* 수직 마탑 지도(시제품). 아래에서 위로 오른다. 저장·기록·대결을 모른다: 상태를 받아 그리고, 누른 층을 onOpen 으로 알린다.
   10층이 한 구간이고 구간마다 그림 한 장이다. 화면 가까이 온 구간만 그림과 층 표시를 만들고 멀어지면 지운다(docs/MAP-INTERFACE.md).
   좌표는 구간 폭 1000 기준이고 y 는 구간 바닥에서 위로 잰다. */
export const SECTION = { w: 1000, h: 2400 };
/** 층 자리의 기본값: 두 줄 지그재그. 관문은 가운데 */
export const spotsFor = (from, to, bosses) => Array.from({ length: to - from + 1 }, (_, i) => bosses.has(from + i) ? [500, 180 + i * 232] : [i % 2 ? 690 : 310, 180 + i * 232]);
/** 데이터 검사 → [{path, code}]. art(이름) → 있는가 */
export function checkMap(d, art) {
  const out = [], err = (path, code) => out.push({ path, code }); if (!d || d.schema !== 1 || !Array.isArray(d.sections)) return [{ path: "map", code: "schema" }]; let next = 1;
  d.sections.forEach((s, n) => {
    const P = `sections[${n}]`; for (const k in s) if (!["floors", "name", "art", "spots"].includes(k)) err(`${P}.${k}`, "unknown"); const [a, b] = s.floors || []; if (a !== next || !(b >= a && b <= 100)) err(P + ".floors", "value"); next = b + 1; if (typeof s.name !== "string" || !s.name.trim() || [...s.name].length > 16) err(P + ".name", "value"); if (!art(s.art)) err(P + ".art", "no-art");
    if (s.spots) { if (s.spots.length !== b - a + 1) err(P + ".spots", "value"); s.spots.forEach((p, i) => { if (!Array.isArray(p) || !(p[0] >= 130 && p[0] <= 870 && p[1] >= 100 && p[1] <= 2340)) err(`${P}.spots[${i}]`, "value"); else if (i && p[1] - s.spots[i - 1][1] < 130) err(`${P}.spots[${i}]`, "too-close"); }); }
  }); if (next !== 101) err("sections", "missing"); return out;
}
/** 층의 모습. known: {번호: {solo, lumi}} 돌파한 층 */
export const stateOf = (no, { known, current }) => ({ cleared: !!known[no], solo: !!(known[no] && known[no].solo), lumi: !!(known[no] && known[no].lumi), current: no === current, locked: !known[no] && no !== current });
const NS = "http://www.w3.org/2000/svg", ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

/** floors: [{no, name, boss}], map: 데이터, state: {current, highest, known}, art(이름) → 주소, marker: 현재 위치에 세울 요소(없으면 표식) */
export function createTowerMap({ host, floors, map, state, art, marker = null, still = false, onOpen = () => { } }) {
  host.classList.add("tmap"); host.innerHTML = `<div class="tm-head"><b class="tm-now"></b><span class="tm-high"></span><i class="tm-area" aria-live="polite"></i></div><div class="tm-view" tabindex="0" aria-label="마탑 지도"><div class="tm-body"></div></div><button class="tm-jump" type="button">현재 층으로</button>`;
  const $ = q => host.querySelector(q), view = $(".tm-view"), body = $(".tm-body"), bosses = new Set(floors.filter(f => f.boss).map(f => f.no)), F = new Map(floors.map(f => [f.no, f])), live = new Map(); let st = state, W = 0, U = 0, dead = false, raf = 0, frame = 0, token = 0, busy = false;
  const secs = map.sections.map((s, n) => ({ ...s, n, spots: s.spots || spotsFor(s.floors[0], s.floors[1], bosses) })), secOf = no => secs.find(s => no >= s.floors[0] && no <= s.floors[1]), H = () => SECTION.h * U, total = () => secs.length * H();
  const spot = no => { const s = secOf(no), p = s.spots[no - s.floors[0]]; return { x: p[0], y: s.n * SECTION.h + p[1] }; }, topOf = no => total() - spot(no).y * U;
  const centre = no => Math.max(0, Math.min(total() - view.clientHeight, topOf(no) - view.clientHeight * .55));

  /* 구간 하나를 만들고 지운다. 길은 이 구간의 첫 층에서 다음 구간의 첫 층까지 */
  function mount(s) {
    const el = document.createElement("section"), im = new Image(); el.className = "tm-sec"; el.style.bottom = s.n * SECTION.h / 10 + "cqw"; im.alt = ""; im.decoding = "async"; im.className = "tm-art"; im.src = art(s.art); im.onload = () => im.classList.add("on"); el.append(im);
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", `0 0 1000 ${SECTION.h}`); svg.setAttribute("class", "tm-path"); const base = s.n * SECTION.h; for (let no = s.floors[0]; no <= s.floors[1] && no < 100; no++) { const a = spot(no), b = spot(no + 1), ya = SECTION.h - (a.y - base), yb = SECTION.h - (b.y - base), m = (ya + yb) / 2, d = `M${a.x} ${ya}C${a.x} ${m} ${b.x} ${m} ${b.x} ${yb}`; for (const c of ["under", "line"]) { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("class", "tm-" + c); p.setAttribute("pathLength", 100); p.dataset.from = no; svg.append(p); } } el.append(svg);
    const tag = document.createElement("span"); tag.className = "tm-tag"; tag.textContent = s.name; el.append(tag);
    for (let no = s.floors[0]; no <= s.floors[1]; no++) { const p = spot(no), b = document.createElement("button"); b.type = "button"; b.dataset.no = no; b.style.left = p.x / 10 + "%"; b.style.bottom = (p.y - base) / SECTION.h * 100 + "%"; el.append(b); }
    body.append(el); live.set(s.n, el); dress(el);
  }
  function unmount(n) { const el = live.get(n), im = el.querySelector("img"); im.onload = null; im.removeAttribute("src"); el.remove(); live.delete(n); }
  function dress(el) {
    for (const b of el.querySelectorAll("button")) { const no = +b.dataset.no, f = F.get(no), q = stateOf(no, st); b.className = `tm-node ${q.cleared ? "cleared" : q.locked ? "locked" : "next"}${f.boss ? " boss" : ""}${q.current ? " here" : ""}`; b.innerHTML = `<b>${no}</b>${q.solo ? '<small class="solo">단독</small>' : q.lumi ? '<small class="lumi">루미</small>' : ""}`; b.setAttribute("aria-label", `${no}층${f.boss ? " 관문" : ""}, ${q.cleared ? (q.solo ? "단독 돌파" : q.lumi ? "루미와 돌파" : "돌파") : q.locked ? "잠김" : "도전할 층"}${q.current ? ", 현재 위치" : ""}`); b.setAttribute("aria-disabled", q.locked); if (q.current) { const m = document.createElement("span"); m.className = "tm-me"; if (marker) m.append(marker); else m.textContent = "▼"; b.append(m); } }
    for (const p of el.querySelectorAll("path")) p.classList.toggle("done", !!st.known[+p.dataset.from]);
  }
  /** 화면 위아래로 한 화면 거리 안의 구간만 남긴다 */
  function cull() { if (!U) return; const h = view.clientHeight, a = view.scrollTop - h, b = view.scrollTop + 2 * h; for (const s of secs) { const top = total() - (s.n + 1) * H(), on = top < b && top + H() > a; if (on && !live.has(s.n)) mount(s); else if (!on && live.has(s.n)) unmount(s.n); } const mid = total() - view.scrollTop - h * .5, s = secs[Math.max(0, Math.min(secs.length - 1, Math.floor(mid / H())))]; if ($(".tm-area").textContent !== s.name) $(".tm-area").textContent = s.name; const y = topOf(st.current), seen = y > view.scrollTop + 60 && y < view.scrollTop + h - 40; $(".tm-jump").classList.toggle("away", !seen); $(".tm-jump").textContent = seen ? "현재 층으로" : (y < view.scrollTop + h / 2 ? "▲ " : "▼ ") + "현재 층으로"; }
  function head() { $(".tm-now").textContent = `현재 ${st.current}층`; $(".tm-high").textContent = `최고 돌파 ${st.highest}층`; }
  function measure() { const keep = U ? (total() - view.scrollTop - view.clientHeight * .5) / U : null; W = view.clientWidth; if (!W) return; U = W / SECTION.w; body.style.height = total() + "px"; view.scrollTop = keep === null ? centre(st.current) : total() - keep * U - view.clientHeight * .5; cull(); }
  /** 카메라를 옮긴다. 멀면 가까이로 먼저 건너뛰어, 지나가는 구간의 그림을 읽지 않는다. 손으로 밀면 그만둔다 */
  function glide(to, ms) {
    cancelAnimationFrame(raf); const my = ++token, far = view.clientHeight * 1.5; if (Math.abs(to - view.scrollTop) > far) view.scrollTop = to + Math.sign(view.scrollTop - to) * far; if (still || !ms) { view.scrollTop = to; cull(); return Promise.resolve(true); }
    const from = view.scrollTop, t0 = performance.now(); return new Promise(ok => { const step = t => { if (dead || my !== token) return ok(false); const k = Math.max(0, Math.min(1, (t - t0) / ms)); view.scrollTop = from + (to - from) * ease(k); if (k < 1) raf = requestAnimationFrame(step); else ok(true); }; raf = requestAnimationFrame(step); });
  }
  const goto = (no, ms = 420) => glide(centre(no), ms), pause = ms => new Promise(r => setTimeout(r, still ? 0 : ms));
  /** 돌파한 층에서 새로 열린 층으로 옮긴다. 길이 차오르고 표시가 켜진 뒤 카메라가 따라간다. 도중에 건너뛰어도 마지막 모습은 같다 */
  async function advance(next) { const from = st.current, to = next.current; if (busy) return; busy = true; await goto(from, 300); if (!dead && !still) { const sec = live.get(secOf(from).n), p = sec && sec.querySelector(`.tm-line[data-from="${from}"]`), n = sec && sec.querySelector(`[data-no="${from}"]`); if (n) n.classList.add("pop"); if (p) p.classList.add("fill"); await pause(350); await Promise.all([goto(to, 900), pause(900)]); } if (dead) return; set(next); busy = false; const el = live.get(secOf(to).n), n = el && el.querySelector(`[data-no="${to}"]`); if (n && !still) n.classList.add("pop"); await goto(to, 0); }
  function set(next) { st = next; head(); for (const el of live.values()) dress(el); cull(); }

  const onScroll = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (!dead) cull(); }); }, stop = () => { if (!busy) token++; };
  view.addEventListener("scroll", onScroll, { passive: true }); for (const e of ["pointerdown", "wheel", "touchstart"]) view.addEventListener(e, stop, { passive: true });
  host.onclick = e => { if (busy) return; if (e.target.closest(".tm-jump")) return void goto(st.current); const b = e.target.closest(".tm-node"); if (b) { const no = +b.dataset.no, q = stateOf(no, st); if (q.locked) { b.classList.remove("no"); void b.offsetWidth; b.classList.add("no"); } else onOpen(no, q); } };
  const size = new ResizeObserver(measure); size.observe(view); head(); measure();
  return { goto, advance, set, get state() { return st; }, get mounted() { return [...live.keys()].sort((a, b) => a - b); }, get busy() { return busy; }, destroy() { dead = true; token++; cancelAnimationFrame(raf); cancelAnimationFrame(frame); size.disconnect(); for (const n of [...live.keys()]) unmount(n); host.innerHTML = ""; host.classList.remove("tmap"); host.onclick = null; } };
}
