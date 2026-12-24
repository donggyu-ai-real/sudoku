/* 장면 재생기. 데이터(docs/SCENE-INTERFACE.md)를 받아 host 안에 그리고, 끝나면 onEnd 를 한 번 부른다.
   저장·보상·대결을 모른다. 배우의 결과 자리는 터치로 앞당겨도 늘 같다. */
const GROUND = .66, ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
/** 배우 하나. 장면과 여행자의 방이 함께 쓴다. set(칸 번호) 로 그림을 바꾸고 발 위치를 맞춘다 */
export function createSprite(def, url) {
  const el = document.createElement("i"), n = def.cols * def.rows; el.className = "actor"; el.style.backgroundImage = `url(${url})`; el.style.backgroundSize = `${def.cols * 100}% ${def.rows * 100}%`; let now = -1, own = false; const s = { el, fx: .5, k: 1 };
  const pose = p => def.poses[p] || (p === "walk" && def.poses.run) || (p === "run" && def.poses.walk) || def.poses.idle;
  s.set = i => { if (i === now || i >= n) return; now = i; const [x, k] = Array.isArray(def.foot[0]) ? def.foot[i] : def.foot; s.fx = x / 192; s.k = k; el.dataset.n = i; el.style.backgroundPosition = `${def.cols > 1 ? i % def.cols * 100 / (def.cols - 1) : 0}% ${def.rows > 1 ? Math.floor(i / def.cols) * 100 / (def.rows - 1) : 0}%`; };
  /** ms: 자세를 시작한 뒤 흐른 시간. 움직임을 줄이면 첫 칸에 멈춘다 */
  s.pose = (p, ms = 0, dir = "right") => { const q = pose(p); own = dir === "left" && !!q.left; const f = own ? q.left : q.frames, k = Math.floor(ms / 1000 * (q.fps || 4)), n = f.length; s.set(f[q.loop === false ? Math.min(k, n - 1) : k % n]); };
  /** 자세를 한 번 다 보여 주는 데 걸리는 ms */
  s.length = p => { const q = pose(p); return q.frames.length / (q.fps || 4) * 1000; };
  /** 뒤집기와 크기. 발 가운데를 축으로 한다. 왼쪽 그림(left)이 따로 있는 자세는 뒤집지 않는다 */
  s.turn = dir => { const flip = !own && (dir === "left") !== !!def.faces_left ? -1 : 1; el.style.transformOrigin = `${s.fx * 100}% 100%`; return `scale(${flip * s.k},${s.k})`; };
  return s;
}

export function playScene({ host, scene, actors, backgrounds, art, still = false, sound = () => { }, music = () => { }, onEnd }) {
  host.innerHTML = `<div class="stage"><div class="world"><img class="back" alt=""><div class="troupe"></div><img class="front" alt=""></div></div><div class="stands">${["left", "right"].map(s => `<div class="stand ${s}"><img alt=""><img alt=""></div>`).join("")}</div><div class="marks"></div><div class="veil"></div><div class="talk" hidden><img class="who" alt=""><b></b><p aria-live="polite"></p><i class="more"></i></div><button class="skip">건너뛰기</button>`;
  const $ = q => host.querySelector(q), world = $(".world"), back = $(".back"), front = $(".front"), veil = $(".veil"), talk = $(".talk"), cast = {}, now = () => performance.now();
  const stands = { left: null, right: null }, slots = Object.fromEntries(["left", "right"].map(s => [s, { el: $(".stand." + s), at: 0, n: 0 }])), standBox = $(".stands"), marks = $(".marks"), keep = [];
  const props = {}; let pic = null; let lift = 0, aim = 0, quiet = 0, bubbles = [], W = 0, H = 0, unit = 0, bg = null, cam = { x: 50, zoom: 1, y: 0 }, moves = [], waiting = null, raf = 0, dead = false, last = 0, clock = 0, tapped = -1e9, shade = 0;

  /* 배치: 배경의 바닥선을 무대의 바닥선(66%)에 맞추고, 어느 쪽도 비지 않을 만큼만 키운다 */
  function layBg() {
    if (!bg || !W) return; const iw = back.naturalWidth || 1, ih = back.naturalHeight || 1, g = bg.ground, span = bg.span || 1, s = Math.max(W * span / iw, H * GROUND / (g * ih), H * (1 - GROUND) / ((1 - g) * ih));
    const w = iw * s, left = (W * span - w) * (bg.focus ?? .5); world.style.width = W * span + "px"; for (const e of [back, front]) { e.style.width = w + "px"; e.style.height = ih * s + "px"; e.style.left = left + "px"; e.style.top = H * GROUND - g * ih * s + "px"; }
  }
  function measure() { W = host.clientWidth; H = host.clientHeight; unit = Math.min(W, H * .6) / 100; layBg(); laySt(); if (still) lift = aim; paint(); }
  function paint() {
    if (!W) return; const z = cam.zoom, span = (bg && bg.span) || 1, x = Math.min(0, Math.max(W - W * span * z, W / 2 - cam.x / 100 * W * z)), y = Math.min(0, Math.max(H - H * z, H * GROUND * (1 - z) + cam.y / 100 * H * z)) - lift;
    world.style.transform = `translate(${x}px,${y}px) scale(${z})`; for (const o of Object.values(props)) place(o); for (const a of Object.values(cast)) draw(a); veil.style.opacity = shade;
    for (const b of bubbles) { const a = b.a, w = b.el.offsetWidth, c = x + a.x / 100 * W * z, top = y + (H * GROUND - (a.size * a.s.k * (1 - a.head / 192) + a.y + a.up) * unit) * z, l = Math.max(8, Math.min(W - w - 8, c - w / 2)); b.el.style.transform = `translate(${l}px,${Math.max(60, top - 8) - b.el.offsetHeight}px)`; b.el.style.setProperty("--tail", Math.max(12, Math.min(w - 12, c - l)) + "px"); }
  }
  /** 소품. 크기와 자리는 무대 폭의 %, 축(pivot)이 (x, 바닥선 위 y)에 놓이고 돌리기·높이도 축을 중심으로 한다 */
  function place(o) { const u = W / 100, [px, py] = o.pivot, s = o.el.style; s.width = o.w * u + "px"; s.height = o.h * u + "px"; s.left = (o.x - px * o.w) * u + "px"; s.top = H * GROUND - (o.y + py * o.h) * u + "px"; s.transformOrigin = `${px * 100}% ${py * 100}%`; s.transform = `rotate(${o.rot}deg) scaleY(${o.sy})`; s.opacity = o.alpha; }
  function draw(a) {
    a.s.pose(a.act || a.pose, still ? 0 : clock - a.since, a.dir); const w = a.size * unit, t = a.s.turn(a.dir); a.s.el.style.width = a.s.el.style.height = w + "px"; a.s.el.style.opacity = a.alpha; a.s.el.style.transform = `translate(${a.x / 100 * W - a.s.fx * w}px,${H * GROUND - w - (a.y + a.up) * unit}px) ${t}`;
  }
  function frame(t) { if (dead) return; const dt = Math.min(100, last ? t - last : 16); last = t; clock += dt; if (talk.hidden && !open()) { quiet += dt; if (quiet > 260) aim = 0; } else quiet = 0; lift = still || Math.abs(aim - lift) < .5 ? aim : lift + (aim - lift) * (1 - Math.exp(-dt / 70)); for (const m of moves.slice()) { m.t += dt; if (m.t >= m.ms) settle(m); else m.fn(m.t / m.ms); } paint(); raf = requestAnimationFrame(frame); }
  function settle(m) { if (m.done) return; m.done = true; moves = moves.filter(x => x !== m); m.fn(1); m.ok(); }

  /* 대화용 일러스트. 대사 상자 뒤에 좌우 한 명씩 서고, 필드는 그 위로 올라가 발이 가려지지 않는다 */
  let reserve = 134; const SHOW = .72, open = () => !!(stands.left || stands.right);
  function laySt() {
    if (!W) return; const w = Math.min(W * .58, H * .29); standBox.style.setProperty("--w", w + "px"); standBox.style.setProperty("--floor", reserve - w * 4 / 3 * (1 - SHOW) + "px"); standBox.style.setProperty("--top", H - reserve - w * 4 / 3 * SHOW + "px");
    for (const s of ["left", "right"]) { const q = stands[s]; if (q) { const d = actors[q.id].stand; slots[s].el.style.setProperty("--k", d.size || 1); slots[s].el.style.setProperty("--dx", (d.x || 0) * (s === "left" ? 1 : -1) + "%"); slots[s].el.style.setProperty("--dy", (d.y || 0) + "%"); slots[s].el.style.setProperty("--flip", (s === "right") !== !!d.faces_left ? -1 : 1); } }
    aimLift();
  }
  /** 발바닥 선이 대사 상자·일러스트의 윗선보다 아래면 그만큼 필드를 올린다 */
  function aimLift() { const need = talk.hidden ? reserve : Math.max(134, H - talk.offsetTop); if (need !== reserve) { reserve = need; return laySt(); } let top = H; if (open()) top = H - reserve - Math.min(W * .58, H * .29) * 4 / 3 * SHOW; else if (!talk.hidden) top = talk.offsetTop - ($(".who").hidden ? 0 : 58); aim = Math.max(0, Math.min(H * .3, H * GROUND + 10 - top)); }
  /** 그 자리에 세우거나 표정을 바꾼다. 새 그림이 풀린 뒤에 겹쳐 바꿔 깜빡이지 않는다 */
  function setStand(id, face, side) {
    const d = actors[id].stand, was = ["left", "right"].find(s => stands[s] && stands[s].id === id), a = Object.values(cast).find(c => c.id === id && !c.hidden); if (!side && !was) { side = a ? (a.x < 50 ? "left" : "right") : stands.left ? "right" : "left"; const o = side === "left" ? "right" : "left"; if (stands[side] && !stands[o]) side = o; } side ||= was; if (was && was !== side) clearStand(was);
    const S = slots[side], src = art(d.faces[face] || d.faces.default), fresh = !stands[side] || stands[side].id !== id; stands[side] = { id, face: d.faces[face] ? face : "default" }; S.el.dataset.who = id; S.el.dataset.face = stands[side].face; laySt(); standBox.classList.add("open"); S.el.classList.add("on");
    const ims = S.el.children, n = ++S.n, next = ims[1 - S.at]; if (!fresh && ims[S.at].getAttribute("src") === src) return side; if (fresh) for (const i of ims) i.classList.remove("on"); next.src = src; ready(next).then(() => { if (dead || S.n !== n) return; ims[S.at].classList.remove("on"); next.classList.add("on"); S.at = 1 - S.at; }); return side;
  }
  function clearStand(side) { for (const s of side === "all" ? ["left", "right"] : [side]) { stands[s] = null; slots[s].n++; slots[s].el.classList.remove("on", "speaks"); delete slots[s].el.dataset.who; } if (!open()) standBox.classList.remove("open"); aimLift(); }
  function spot(side) { for (const s of ["left", "right"]) slots[s].el.classList.toggle("speaks", s === side); }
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
    const a = cast[c.who], id = a ? a.id : c.who, def = actors[id], tall = !!def && !!def.stand && scene.talk !== "small", side = tall ? setStand(id, c.face || "default", c.side) : null, face = def && !tall && (def.faces || {})[c.face || "default"]; spot(side); if (a && c.pose) pose(a, c.pose);
    talk.className = `talk ${kind}${side ? " " + side : ""}${open() ? " with" : ""}`; talk.hidden = false; $(".talk b").textContent = kind === "tell" ? "" : c.name || def.name; $(".talk p").textContent = c.text; const im = $(".who"); im.hidden = !face; if (face) im.src = art(face); talk.style.animation = "none"; void talk.offsetWidth; talk.style.animation = ""; aimLift();
    return new Promise(ok => { waiting = () => { waiting = null; talk.hidden = true; ok(); }; if (dead) waiting(); });
  }
  const DO = {
    async show(c) { const a = cast[c.who], x = c.x ?? a.x; a.hidden = false; a.s.el.hidden = false; if (c.dir) a.dir = c.dir; if (c.pose) pose(a, c.pose); if (c.from === "left" || c.from === "right") { a.alpha = 1; a.x = edge(c.from); await travel(a, x, c.gait, c.ms); if (c.dir) a.dir = c.dir; } else { a.x = x; if (c.from === "none") a.alpha = 1; else { a.alpha = 0; await fade(a, 1, c.ms); } } },
    async hide(c) { const a = cast[c.who]; if (c.to === "left" || c.to === "right") await travel(a, edge(c.to), c.gait, c.ms); else if (c.to !== "none") await fade(a, 0, c.ms); a.alpha = 0; a.hidden = true; a.s.el.hidden = true; },
    move: c => travel(cast[c.who], c.x, c.gait, c.ms),
    async jump(c) { const a = cast[c.who], h = c.height ?? 12, from = a.x, to = c.x ?? from, n = c.times || 1; if (to !== from) a.dir = to > from ? "right" : "left"; act(a, "jump"); await move((c.ms ?? 420) * n, k => { a.up = 4 * h * (k * n % 1) * (1 - k * n % 1); a.x = from + (to - from) * k; }); a.up = 0; act(a, null); },
    /** 자세를 정한 만큼 보여 주고 원래 자세로 돌아온다 */
    async act(c) { const a = cast[c.who]; act(a, c.pose); await move(Math.min(5000, c.ms ?? a.s.length(c.pose) * (c.times || 1)), null); if (a.act === c.pose) act(a, null); },
    /** 필드 위 짧은 말. 터치를 기다리지 않고 저절로 사라진다 */
    async bubble(c) { const b = { a: cast[c.who], el: document.createElement("span") }; b.el.className = "bubble " + (c.style || "say"); b.el.textContent = c.text; marks.append(b.el); bubbles.push(b); paint(); await move(c.ms ?? 1400, null); b.el.remove(); bubbles = bubbles.filter(x => x !== b); },
    async stand(c) { if (c.off) clearStand(c.off); else setStand(c.who, c.face || "default", c.side); },
    async pose(c) { const a = cast[c.who]; pose(a, c.pose); if (c.dir) a.dir = c.dir; },
    say: c => speak(c, "say"), think: c => speak(c, "think"), tell: c => speak(c, "tell"),
    camera(c) { const a = { ...cam }, b = { ...cam, ...("x" in c ? { x: c.x } : {}), ...("zoom" in c ? { zoom: c.zoom } : {}), ...("y" in c ? { y: c.y } : {}) }; return move(c.ms ?? 600, k => { const e = ease(k); cam = { x: a.x + (b.x - a.x) * e, zoom: a.zoom + (b.zoom - a.zoom) * e, y: a.y + (b.y - a.y) * e }; }); },
    async bg(c) { if (c.via === "cut") return setBg(c.id); const ms = (c.ms ?? 600) / 2; await dim(1, ms, c.via === "white" ? "#fff" : "#05090f"); await setBg(c.id); await dim(0, ms); },
    /** 소품을 옮기고 돌린다. 적은 칸만 바뀐다 */
    prop(c) { const o = props[c.id], keys = ["x", "y", "rot", "sy", "alpha"].filter(k => k in c), from = keys.map(k => o[k]); return move(c.ms ?? 500, t => keys.forEach((k, i) => { o[k] = from[i] + (c[k] - from[i]) * ease(t); })); },
    /** 필드 위에 삽화 한 장. 대사와 일러스트보다 뒤, 터치를 막지 않는다 */
    async picture(c) {
      const old = pic, el = c.off ? null : document.createElement("div"), ms = c.ms ?? 220; pic = el; if (el) { el.className = "picture" + (c.back ? " back" : ""); el.style.cssText = `--x:${c.x ?? 50}%;--y:${c.y ?? 38}%;--w:${c.w ?? 100}%;opacity:0`; if (c.back) { const b = new Image(); b.alt = ""; b.src = art(c.art); el.append(b); } const i = new Image(); i.className = "main"; i.alt = c.alt; i.src = art(c.art); el.append(i); await ready(i); if (dead) return; standBox.before(el); }
      await move(ms, k => { if (el) el.style.opacity = k; else if (old) old.style.opacity = 1 - k; }); if (old) old.remove();
    },
    async music(c) { if (!dead) music(c.id); }, async sound(c) { if (!dead) sound(c.id); },
    fade: c => dim(c.to === "clear" ? 0 : 1, c.ms ?? 500, c.to === "clear" ? null : c.to === "white" ? "#fff" : "#05090f"),
    wait: c => move(c.ms, null), all: c => Promise.all(c.steps.map(step)), async seq(c) { for (const x of c.steps) { if (dead) return; await step(x); } }
  };
  const step = c => dead ? undefined : DO[c.do](c);

  /** 이 장면에 나올 일러스트와 배경을 미리 풀어 둔다 */
  function preload() { const want = new Set(), look = list => { for (const c of list) { if (c.steps) look(c.steps); if (c.do === "bg") want.add(backgrounds[c.id].art); if (c.do === "picture" && c.art) want.add(c.art); if (["say", "think", "stand"].includes(c.do) && c.who && scene.talk !== "small") { const d = actors[cast[c.who] ? cast[c.who].id : c.who], f = d && d.stand && d.stand.faces; if (f) want.add(f[c.face] || f.default); } } }; look(scene.steps); for (const k of want) { const i = new Image(); i.src = art(k); if (i.decode) i.decode().catch(() => { }); keep.push(i); } }

  function end(how) { if (dead) return; destroy(); onEnd(how); }
  function destroy() { if (dead) return; dead = true; cancelAnimationFrame(raf); size.disconnect(); for (const m of moves) { m.done = true; m.ok(); } moves = []; bubbles = []; keep.length = 0; if (waiting) waiting(); host.innerHTML = ""; }
  /** 터치: 움직이는 중이면 그 움직임을 끝내고, 아니면 다음 대사로 */
  function next() { const t = now(); if (dead || t - tapped < 160) return; tapped = t; if (moves.length) { moves.slice().forEach(settle); paint(); if (waiting) rush(waiting); } else if (waiting) waiting(); }
  /** 대사가 떠 있는 동안의 이어지는 동작(seq)은 한 번의 터치로 끝까지 간다. 대사는 남는다 */
  async function rush(w) { for (let k = 0; k < 400 && !dead && waiting === w; k++) { await null; if (moves.length) { moves.slice().forEach(settle); k = 0; } } if (!dead) paint(); }
  host.onclick = e => { e.stopPropagation(); if (e.target.closest(".skip")) end("skip"); else next(); };
  const size = new ResizeObserver(measure); size.observe(host);

  (async () => {
    const S = scene.start; for (const [k, c] of Object.entries(S.cast || {})) { const id = c.actor || k, def = actors[id], s = createSprite(def, art(def.sheet)); cast[k] = { id, s, head: def.head || 0, x: c.x, y: c.y || 0, up: 0, dir: c.dir || "right", pose: c.pose || "idle", act: null, since: 0, size: c.size || def.size || 40, alpha: c.hidden ? 0 : 1, hidden: !!c.hidden }; s.el.hidden = !!c.hidden; s.el.style.zIndex = c.z || 0; s.el.dataset.who = k; $(".troupe").append(s.el); }
    for (const [k, c] of Object.entries(S.props || {})) { const el = new Image(); el.alt = ""; el.className = "prop"; el.src = art(c.art); el.style.zIndex = c.z ?? -1; props[k] = { el, x: c.x, y: c.y || 0, w: c.w, h: c.h, pivot: c.pivot || [.5, 1], rot: c.rot || 0, sy: c.sy ?? 1, alpha: c.alpha ?? 1 }; $(".troupe").append(el); }
    if (S.camera) cam = { ...cam, ...S.camera }; else cam.x = 50; if ("music" in S) music(S.music); await setBg(S.bg); preload(); if (dead) return; measure(); raf = requestAnimationFrame(frame);
    for (const c of scene.steps) { await step(c); if (dead) return; } end("done");
  })().catch(e => { console.error(e); end("error"); });
  return { next, skip: () => end("skip"), destroy, get cast() { return Object.fromEntries(Object.entries(cast).map(([k, a]) => [k, { x: a.x, up: a.up, dir: a.dir, pose: a.pose, act: a.act, hidden: a.hidden }])); }, get camera() { return { ...cam }; }, get props() { return Object.fromEntries(Object.entries(props).map(([k, o]) => [k, { x: o.x, y: o.y, rot: o.rot, sy: o.sy, alpha: o.alpha }])); }, get picture() { return !!pic; }, get stands() { return { left: stands.left && { ...stands.left }, right: stands.right && { ...stands.right } }; }, get ground() { return H * GROUND - lift; }, get settled() { return lift === aim; }, get busy() { return moves.length; } };
}
