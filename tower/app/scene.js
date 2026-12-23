/* 장면 재생기. 데이터(docs/SCENE-INTERFACE.md)를 받아 host 안에 그리고, 끝나면 onEnd 를 한 번 부른다.
   저장·보상·대결을 모른다. 배우의 결과 자리는 터치로 앞당겨도 늘 같다. */
const GROUND = .66, ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
/** 배우 하나. 장면과 여행자의 방이 함께 쓴다. set(칸 번호) 로 그림을 바꾸고 발 위치를 맞춘다 */
export function createSprite(def, url) {
  const el = document.createElement("i"), n = def.cols * def.rows; el.className = "actor"; el.style.backgroundImage = `url(${url})`; el.style.backgroundSize = `${def.cols * 100}% ${def.rows * 100}%`; let now = -1; const s = { el, fx: .5, k: 1 };
  const pose = p => def.poses[p] || (p === "walk" && def.poses.run) || (p === "run" && def.poses.walk) || def.poses.idle;
  s.set = i => { if (i === now || i >= n) return; now = i; const [x, k] = Array.isArray(def.foot[0]) ? def.foot[i] : def.foot; s.fx = x / 192; s.k = k; el.dataset.n = i; el.style.backgroundPosition = `${def.cols > 1 ? i % def.cols * 100 / (def.cols - 1) : 0}% ${def.rows > 1 ? Math.floor(i / def.cols) * 100 / (def.rows - 1) : 0}%`; };
  /** ms: 자세를 시작한 뒤 흐른 시간. 움직임을 줄이면 첫 칸에 멈춘다 */
  s.pose = (p, ms = 0) => { const q = pose(p); s.set(q.frames[Math.floor(ms / 1000 * (q.fps || 4)) % q.frames.length]); };
  /** 뒤집기와 크기. 발 가운데를 축으로 한다 */
  s.turn = dir => { const flip = (dir === "left") !== !!def.faces_left ? -1 : 1; el.style.transformOrigin = `${s.fx * 100}% 100%`; return `scale(${flip * s.k},${s.k})`; };
  return s;
}

export function playScene({ host, scene, actors, backgrounds, art, still = false, sound = () => { }, music = () => { }, onEnd }) {
  host.innerHTML = `<div class="stage"><div class="world"><img class="back" alt=""><div class="troupe"></div><img class="front" alt=""></div><div class="veil"></div></div><div class="talk" hidden><img class="who" alt=""><b></b><p aria-live="polite"></p><i class="more"></i></div><button class="skip">건너뛰기</button>`;
  const $ = q => host.querySelector(q), world = $(".world"), back = $(".back"), front = $(".front"), veil = $(".veil"), talk = $(".talk"), cast = {}, now = () => performance.now();
  let W = 0, H = 0, unit = 0, bg = null, cam = { x: 50, zoom: 1, y: 0 }, moves = [], waiting = null, raf = 0, dead = false, last = 0, clock = 0, tapped = -1e9, shade = 0;

  /* 배치: 배경의 바닥선을 무대의 바닥선(66%)에 맞추고, 어느 쪽도 비지 않을 만큼만 키운다 */
  function layBg() {
    if (!bg || !W) return; const iw = back.naturalWidth || 1, ih = back.naturalHeight || 1, g = bg.ground, span = bg.span || 1, s = Math.max(W * span / iw, H * GROUND / (g * ih), H * (1 - GROUND) / ((1 - g) * ih));
    const w = iw * s, left = (W * span - w) * (bg.focus ?? .5); world.style.width = W * span + "px"; for (const e of [back, front]) { e.style.width = w + "px"; e.style.height = ih * s + "px"; e.style.left = left + "px"; e.style.top = H * GROUND - g * ih * s + "px"; }
  }
  function measure() { W = host.clientWidth; H = host.clientHeight; unit = Math.min(W, H * .6) / 100; layBg(); paint(); }
  function paint() {
    if (!W) return; const z = cam.zoom, span = (bg && bg.span) || 1, x = Math.min(0, Math.max(W - W * span * z, W / 2 - cam.x / 100 * W * z)), y = Math.min(0, Math.max(H - H * z, H * GROUND * (1 - z) + cam.y / 100 * H * z));
    world.style.transform = `translate(${x}px,${y}px) scale(${z})`; for (const a of Object.values(cast)) draw(a); veil.style.opacity = shade;
  }
  function draw(a) {
    a.s.pose(a.act || a.pose, still ? 0 : clock - a.since); const w = a.size * unit, t = a.s.turn(a.dir); a.s.el.style.width = a.s.el.style.height = w + "px"; a.s.el.style.opacity = a.alpha; a.s.el.style.transform = `translate(${a.x / 100 * W - a.s.fx * w}px,${H * GROUND - w - (a.y + a.up) * unit}px) ${t}`;
  }
  function frame(t) { if (dead) return; const dt = Math.min(100, last ? t - last : 16); last = t; clock += dt; for (const m of moves.slice()) { m.t += dt; if (m.t >= m.ms) settle(m); else m.fn(m.t / m.ms); } paint(); raf = requestAnimationFrame(frame); }
  function settle(m) { if (m.done) return; m.done = true; moves = moves.filter(x => x !== m); m.fn(1); m.ok(); }
  const move = (ms, fn) => new Promise(ok => { const m = { ms: still && fn !== null ? 0 : ms, fn: fn || (() => { }), t: 0, ok }; if (dead || !m.ms) { m.done = true; m.fn(1); ok(); } else { moves.push(m); m.fn(0); } });

  async function setBg(id) { bg = backgrounds[id]; back.src = art(bg.art); front.hidden = !bg.front; if (bg.front) front.src = art(bg.front); await ready(back); if (!dead) layBg(); }
  const ready = img => Promise.race([img.decode ? img.decode().catch(() => { }) : null, new Promise(r => setTimeout(r, 1500))]);
  const pose = (a, p) => { if (a.pose !== p) { a.pose = p; a.since = clock; } }, act = (a, p) => { a.act = p; a.since = clock; };
  const edge = side => { const span = (bg && bg.span) || 1, half = 50 / cam.zoom, c = Math.min(span * 100 - half, Math.max(half, cam.x)); return side === "left" ? c - half - 22 : c + half + 22; };
  /** 걷거나 달려서 옮긴다. ms 가 없으면 거리로 정한다 */
  function travel(a, x, gait = "walk", ms) { const from = a.x, d = x - from; if (!d) return Promise.resolve(); a.dir = d > 0 ? "right" : "left"; act(a, gait); return move(ms ?? Math.min(4000, Math.abs(d) / (gait === "run" ? 62 : 28) * 1000), k => { a.x = from + d * k; }).then(() => { act(a, null); }); }
  const fade = (a, to, ms = 350) => { const from = a.alpha; return move(ms, k => { a.alpha = from + (to - from) * k; }); };
  const dim = (to, ms, color) => { if (color) veil.style.background = color; const from = shade; return move(ms, k => { shade = from + (to - from) * k; }); };

  function speak(c, kind) {
    const a = cast[c.who], id = a ? a.id : c.who, def = actors[id], face = def && (def.faces || {})[c.face || "default"]; if (a && c.pose) pose(a, c.pose);
    talk.className = "talk " + kind; talk.hidden = false; $(".talk b").textContent = kind === "tell" ? "" : c.name || def.name; $(".talk p").textContent = c.text; const im = $(".who"); im.hidden = !face; if (face) im.src = art(face); talk.style.animation = "none"; void talk.offsetWidth; talk.style.animation = "";
    return new Promise(ok => { waiting = () => { waiting = null; talk.hidden = true; ok(); }; if (dead) waiting(); });
  }
  const DO = {
    async show(c) { const a = cast[c.who], x = c.x ?? a.x; a.hidden = false; a.s.el.hidden = false; if (c.dir) a.dir = c.dir; if (c.pose) pose(a, c.pose); if (c.from === "left" || c.from === "right") { a.alpha = 1; a.x = edge(c.from); await travel(a, x, c.gait, c.ms); if (c.dir) a.dir = c.dir; } else { a.x = x; if (c.from === "none") a.alpha = 1; else { a.alpha = 0; await fade(a, 1, c.ms); } } },
    async hide(c) { const a = cast[c.who]; if (c.to === "left" || c.to === "right") await travel(a, edge(c.to), c.gait, c.ms); else if (c.to !== "none") await fade(a, 0, c.ms); a.alpha = 0; a.hidden = true; a.s.el.hidden = true; },
    move: c => travel(cast[c.who], c.x, c.gait, c.ms),
    async jump(c) { const a = cast[c.who], h = c.height ?? 12, from = a.x, to = c.x ?? from, n = c.times || 1; if (to !== from) a.dir = to > from ? "right" : "left"; act(a, "jump"); await move((c.ms ?? 420) * n, k => { a.up = 4 * h * (k * n % 1) * (1 - k * n % 1); a.x = from + (to - from) * k; }); a.up = 0; act(a, null); },
    async pose(c) { const a = cast[c.who]; pose(a, c.pose); if (c.dir) a.dir = c.dir; },
    say: c => speak(c, "say"), think: c => speak(c, "think"), tell: c => speak(c, "tell"),
    camera(c) { const a = { ...cam }, b = { ...cam, ...("x" in c ? { x: c.x } : {}), ...("zoom" in c ? { zoom: c.zoom } : {}), ...("y" in c ? { y: c.y } : {}) }; return move(c.ms ?? 600, k => { const e = ease(k); cam = { x: a.x + (b.x - a.x) * e, zoom: a.zoom + (b.zoom - a.zoom) * e, y: a.y + (b.y - a.y) * e }; }); },
    async bg(c) { if (c.via === "cut") return setBg(c.id); const ms = (c.ms ?? 600) / 2; await dim(1, ms, c.via === "white" ? "#fff" : "#05090f"); await setBg(c.id); await dim(0, ms); },
    async music(c) { if (!dead) music(c.id); }, async sound(c) { if (!dead) sound(c.id); },
    fade: c => dim(c.to === "clear" ? 0 : 1, c.ms ?? 500, c.to === "clear" ? null : c.to === "white" ? "#fff" : "#05090f"),
    wait: c => move(c.ms, null), all: c => Promise.all(c.steps.map(step)), async seq(c) { for (const x of c.steps) { if (dead) return; await step(x); } }
  };
  const step = c => dead ? undefined : DO[c.do](c);

  function end(how) { if (dead) return; destroy(); onEnd(how); }
  function destroy() { if (dead) return; dead = true; cancelAnimationFrame(raf); size.disconnect(); for (const m of moves) { m.done = true; m.ok(); } moves = []; if (waiting) waiting(); host.innerHTML = ""; }
  /** 터치: 움직이는 중이면 그 움직임을 끝내고, 아니면 다음 대사로 */
  function next() { const t = now(); if (dead || t - tapped < 160) return; tapped = t; if (moves.length) { moves.slice().forEach(settle); paint(); } else if (waiting) waiting(); }
  host.onclick = e => { e.stopPropagation(); if (e.target.closest(".skip")) end("skip"); else next(); };
  const size = new ResizeObserver(measure); size.observe(host);

  (async () => {
    const S = scene.start; for (const [k, c] of Object.entries(S.cast || {})) { const id = c.actor || k, def = actors[id], s = createSprite(def, art(def.sheet)); cast[k] = { id, s, x: c.x, y: c.y || 0, up: 0, dir: c.dir || "right", pose: c.pose || "idle", act: null, since: 0, size: c.size || def.size || 40, alpha: c.hidden ? 0 : 1, hidden: !!c.hidden }; s.el.hidden = !!c.hidden; s.el.style.zIndex = c.z || 0; s.el.dataset.who = k; $(".troupe").append(s.el); }
    if (S.camera) cam = { ...cam, ...S.camera }; else cam.x = 50; if ("music" in S) music(S.music); await setBg(S.bg); if (dead) return; measure(); raf = requestAnimationFrame(frame);
    for (const c of scene.steps) { await step(c); if (dead) return; } end("done");
  })().catch(e => { console.error(e); end("error"); });
  return { next, skip: () => end("skip"), destroy, get cast() { return Object.fromEntries(Object.entries(cast).map(([k, a]) => [k, { x: a.x, up: a.up, dir: a.dir, pose: a.pose, act: a.act, hidden: a.hidden }])); }, get camera() { return { ...cam }; }, get busy() { return moves.length; } };
}
